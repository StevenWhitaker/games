#!/usr/bin/env node
/*
 * Chooses Clear-out's monthly boards: 24 months (a two-year cycle) x 30 boards, 10 each
 * with 4, 5 and 6 kinds of sweets. A board is kept only if the solver clears it to 0, and
 * each group of 10 is sorted easiest first (by how hard the solver had to look).
 * Writes boards.js (the seeds, shipped with the game) and tools/boards-solutions.json
 * (a clearing path for every board, used by test_boards.js; not shipped).
 * Run from the repository folder:  node sugarshift/tools/make_boards.js
 * Takes about 12 minutes; uses most of the computer's cores.
 *
 * With "daily" (node sugarshift/tools/make_boards.js daily) it makes the Daily boards instead:
 * 730 days (a two-year cycle) x one board each with 4, 5 and 6 kinds, every one proven
 * clearable. Writes dailies.js and tools/dailies-solutions.json. Takes about 40 minutes.
 *
 * With "fix" (node sugarshift/tools/make_boards.js fix), after a rule change: for every monthly and
 * Daily board whose saved solution no longer clears it, finds a new solution for the same board
 * (so players see no change). A board that can't be cleared anymore gets a new clearable seed in its
 * place. Updates the solutions (and the seeds, if any changed). Takes a few minutes.
 */
'use strict';
var path = require('path');
var fs = require('fs');
var os = require('os');
var W = require('worker_threads');

var DAILY = process.argv[2] === 'daily', FIX = process.argv[2] === 'fix';
var MONTHS = DAILY ? 730 : 24, PER = DAILY ? 1 : 10, KINDS = [4, 5, 6];   // for Daily, a "month" is a day
var WIDTHS = [100, 400, 1500, 5000];   // tried in turn; a board that needs a wider look is harder
var ROOT = path.join(__dirname, '..');

function seedFor(month, kinds, n) {
  return DAILY ? 500000000 + 1000003 * (month + 1) + 7919 * kinds + 31 * n + 23 : 1000003 * (month + 1) + 7919 * kinds + 31 * n + 17;
}
function boardFor(E, seed, kinds) { return E.newGame({ mode: 'clear', moves: 0, kinds: kinds, seed: seed, refill: false }); }

if (!W.isMainThread) {
  var E = require('../engine.js'), S = require('./solver.js');
  W.parentPort.on('message', function (job) {
    var st = boardFor(E, job.seed, job.kinds), out = { id: job.id, seed: job.seed, ok: false };
    for (var w = 0; w < WIDTHS.length; w++) {
      var r = S.solve(st, { width: WIDTHS[w], ms: 30000 });
      if (r.left === 0) { out.ok = true; out.level = w; out.path = r.path; break; }
    }
    W.parentPort.postMessage(out);
  });
} else if (FIX) {
  fixBoards();
} else {
  // One group = a month and a kind count; keep trying seeds until it has 10 clearable boards.
  var groups = [];
  for (var m = 0; m < MONTHS; m++) KINDS.forEach(function (k) { groups.push({ month: m, kinds: k, found: [], next: 0, out: 0 }); });
  var threads = Math.max(1, Math.min(os.cpus().length - 2, 28)), busy = 0, tried = 0, t0 = Date.now();
  var workers = [];

  function nextJob() {
    for (var g = 0; g < groups.length; g++) {
      var G = groups[g];
      if (G.found.length + G.out < PER) { G.out++; return { id: g, seed: seedFor(G.month, G.kinds, G.next++), kinds: G.kinds }; }
    }
    return null;
  }
  function feed(w) {
    var job = nextJob();
    if (job) { busy++; w.postMessage(job); } else if (busy === 0) finish();
  }
  function encode(p) { return p.map(function (mv) { var v = mv.a * 2 + (mv.b === mv.a + 1 ? 0 : 1); return ('0' + v.toString(16)).slice(-2); }).join(''); }

  for (var i = 0; i < threads; i++) {
    var w = new W.Worker(__filename);
    w.on('message', (function (w) {
      return function (res) {
        busy--; tried++;
        var G = groups[res.id]; G.out--;
        if (res.ok && G.found.length < PER) G.found.push({ seed: res.seed, level: res.level, len: res.path.length, path: encode(res.path) });
        if (tried % 50 === 0) {
          var done = groups.reduce(function (a, g) { return a + g.found.length; }, 0);
          process.stdout.write('\r' + done + ' / ' + MONTHS * PER * KINDS.length + ' boards found, ' + tried + ' tried, ' + Math.round((Date.now() - t0) / 1000) + ' s   ');
        }
        feed(w);
      };
    })(w));
    workers.push(w);
  }
  workers.forEach(feed);

  var finished = false;
  function finish() {
    if (finished) return;
    finished = true;
    workers.forEach(function (w) { w.terminate(); });
    var months = [], sols = {};
    for (var m = 0; m < MONTHS; m++) {
      var seeds = [];
      KINDS.forEach(function (k) {
        var G = groups.filter(function (g) { return g.month === m && g.kinds === k; })[0];
        G.found.sort(function (a, b) { return a.level - b.level || a.len - b.len || a.seed - b.seed; });
        G.found.forEach(function (f) { seeds.push(f.seed); sols[f.seed] = f.path; });
      });
      months.push(seeds);
    }
    if (DAILY) {
      var days = [], dsols = {};
      for (var d = 0; d < MONTHS; d++) {
        days.push(KINDS.map(function (k) {
          var f = groups.filter(function (g) { return g.month === d && g.kinds === k; })[0].found[0];
          dsols[f.seed] = f.path; return f.seed;
        }));
      }
      var djs = '/*\n * Clear-out\'s Daily boards, made by tools/make_boards.js daily: each is proven clearable to 0.\n' +
        ' * DAYS[n] is day n of a two-year cycle (n = days since 2026-01-01, mod 730): the seeds for\n' +
        ' * 4, 5 and 6 kinds of sweets. A seed makes the same board every time (Engine.newGame).\n */\n' +
        '(function (root) {\n  var DAYS = [' + days.map(function (s) { return '[' + s.join(',') + ']'; }).join(',') + '];\n' +
        '  var Dailies = { list: DAYS, kinds: [4, 5, 6], start: \'2026-01-01\' };\n' +
        '  if (typeof module !== \'undefined\' && module.exports) module.exports = Dailies; else root.Dailies = Dailies;\n})(this);\n';
      fs.writeFileSync(path.join(ROOT, 'dailies.js'), djs);
      fs.writeFileSync(path.join(__dirname, 'dailies-solutions.json'), JSON.stringify(dsols));
      console.log('\nDone: ' + tried + ' boards tried in ' + Math.round((Date.now() - t0) / 1000) + ' s');
      return;
    }
    var js = '/*\n * Clear-out\'s monthly boards, made by tools/make_boards.js: each is proven clearable to 0.\n' +
      ' * BOARDS[n] is month n of a two-year cycle (n = (year * 12 + month) % 24): 30 seeds, 10 each with\n' +
      ' * 4, 5 and 6 kinds of sweets, easiest first. A seed makes the same board every time (Engine.newGame).\n */\n' +
      '(function (root) {\n  var BOARDS = [\n' + months.map(function (s) { return '    [' + s.join(',') + ']'; }).join(',\n') +
      '\n  ];\n  var Boards = { list: BOARDS, kinds: [4, 5, 6], per: 10 };\n' +
      '  if (typeof module !== \'undefined\' && module.exports) module.exports = Boards; else root.Boards = Boards;\n})(this);\n';
    fs.writeFileSync(path.join(ROOT, 'boards.js'), js);
    fs.writeFileSync(path.join(__dirname, 'boards-solutions.json'), JSON.stringify(sols));
    var lv = [0, 0, 0, 0];
    groups.forEach(function (g) { g.found.forEach(function (f) { lv[f.level]++; }); });
    console.log('\nDone: ' + tried + ' boards tried in ' + Math.round((Date.now() - t0) / 1000) + ' s. Search width needed: ' +
      WIDTHS.map(function (w, i) { return w + ': ' + lv[i]; }).join(', '));
  }
}

// ---------- fix: new solutions for boards a rule change broke ----------
function fixBoards() {
  var E = require('../engine.js'), S = require('./solver.js');
  var sets = [
    { name: 'monthly', file: 'boards.js', sols: 'boards-solutions.json', seedFor: function (m, k, n) { return 1000003 * (m + 1) + 7919 * k + 31 * n + 17; } },
    { name: 'daily', file: 'dailies.js', sols: 'dailies-solutions.json', seedFor: function (m, k, n) { return 500000000 + 1000003 * (m + 1) + 7919 * k + 31 * n + 23; } }
  ];
  function decode(code, w) {
    var p = [];
    for (var j = 0; j < code.length; j += 2) { var v = parseInt(code.substr(j, 2), 16), a = v >> 1; p.push({ a: a, b: v & 1 ? a + w : a + 1 }); }
    return p;
  }
  function encode(p) { return p.map(function (mv) { var v = mv.a * 2 + (mv.b === mv.a + 1 ? 0 : 1); return ('0' + v.toString(16)).slice(-2); }).join(''); }
  // Every board whose saved solution no longer clears it
  var broken = [], used = {};
  sets.forEach(function (set) {
    set.data = require(path.join(ROOT, set.file));
    set.solved = JSON.parse(fs.readFileSync(path.join(__dirname, set.sols), 'utf8'));
    set.changed = false;
    set.data.list.forEach(function (row, m) {
      row.forEach(function (seed, i) {
        used[seed] = true;
        var kinds = set.name === 'daily' ? set.data.kinds[i] : set.data.kinds[Math.floor(i / set.data.per)];
        var st = boardFor(E, seed, kinds);
        if (S.replay(st, decode(set.solved[seed] || '', st.w)) !== 0) broken.push({ set: set, m: m, i: i, seed: seed, orig: seed, kinds: kinds, n: 1000 });
      });
    });
  });
  console.log(broken.length + ' boards to fix: ' + sets.map(function (set) { return broken.filter(function (b) { return b.set === set; }).length + ' ' + set.name; }).join(', '));
  if (!broken.length) return;
  var queue = broken.slice(), busy = 0, t0 = Date.now(), resolved = 0, replaced = 0;
  var threads = Math.max(1, Math.min(os.cpus().length - 2, 28)), workers = [];
  function feed(w) {
    var b = queue.shift();
    if (!b) { if (busy === 0) done(); return; }
    busy++; w.job = b; w.postMessage({ id: 0, seed: b.seed, kinds: b.kinds });
  }
  for (var t = 0; t < threads; t++) {
    var w = new W.Worker(__filename);
    w.on('message', (function (w) {
      return function (res) {
        busy--;
        var b = w.job;
        if (res.ok) {
          b.set.solved[res.seed] = encode(res.path); b.set.changed = true;
          if (res.seed === b.orig) resolved++;
          else { // a new seed in the old one's place
            delete b.set.solved[b.orig];
            b.set.data.list[b.m][b.i] = res.seed; b.set.seedsChanged = true; replaced++;
            console.log('\n' + b.set.name + ' ' + b.m + ' #' + (b.i + 1) + ': ' + b.orig + ' -> ' + res.seed);
          }
        } else {
          // This board can't be cleared now: try new seeds for its group until one clears
          var s2; do { s2 = b.set.seedFor(b.m, b.kinds, b.n++); } while (used[s2]);
          used[s2] = true; queue.push(Object.assign({}, b, { seed: s2 })); // .orig stays: the spot it goes in
        }
        process.stdout.write('\r' + resolved + ' re-solved, ' + replaced + ' replaced, ' + queue.length + ' to go, ' + Math.round((Date.now() - t0) / 1000) + ' s   ');
        feed(w);
      };
    })(w));
    workers.push(w);
  }
  workers.forEach(feed);
  function done() {
    workers.forEach(function (w) { w.terminate(); });
    sets.forEach(function (set) {
      if (!set.changed) return;
      fs.writeFileSync(path.join(__dirname, set.sols), JSON.stringify(set.solved));
      if (set.seedsChanged) {
        var src = fs.readFileSync(path.join(ROOT, set.file), 'utf8');
        var list = set.name === 'daily'
          ? '[' + set.data.list.map(function (s) { return '[' + s.join(',') + ']'; }).join(',') + ']'
          : '[\n' + set.data.list.map(function (s) { return '    [' + s.join(',') + ']'; }).join(',\n') + '\n  ]';
        src = src.replace(set.name === 'daily' ? /var DAYS = \[[\s\S]*?\]\];/ : /var BOARDS = \[[\s\S]*?\n  \];/, (set.name === 'daily' ? 'var DAYS = ' : 'var BOARDS = ') + list + ';');
        fs.writeFileSync(path.join(ROOT, set.file), src);
      }
    });
    console.log('\nDone in ' + Math.round((Date.now() - t0) / 1000) + ' s: ' + resolved + ' re-solved (same board), ' + replaced + ' replaced with a new board');
  }
}
