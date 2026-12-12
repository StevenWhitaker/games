#!/usr/bin/env node
/*
 * Tunes the levels in tools/levels_design.js and writes levels.js (what the game loads).
 * For each level it plays a few hundred games with two bots and sets:
 *   - moves (or a score level's target) so a casual bot wins about as often as the design asks.
 *     The casual bot makes a random move half the time, otherwise Engine.botMove's; people
 *     new to the game play about like it, or a bit better.
 *   - stars: [one, two, three]: points for score levels, otherwise moves left at the finish,
 *     from the casual bot too: 2 stars about its typical win, 3 about its best 15%
 *   - levels marked bot: 'random' (the first stage): moves, targets and goal counts from a bot that only
 *     makes random moves instead (stars too)
 *   - collect/make levels with fixed moves: the goal counts, scaled so the casual bot wins as often as asked
 *   - teach levels: a starting board (seed) where the taught move exists, and that move
 * Run from the repository folder:  node sugarshift/tools/tune_levels.js   (about a minute)
 */
'use strict';
var path = require('path'), fs = require('fs'), os = require('os');
var W = require('worker_threads');
var E = require('../engine.js');
var DESIGN = require('./levels_design.js');
var GAMES = 240;

function optsFor(lv, moves, seed, goals) {
  goals = goals || lv.goals;
  var kinds = lv.sweets.split(' ').map(function (n) { return E.KINDS.indexOf(n); }).sort(function (a, b) { return a - b; });
  return {
    mode: 'level', moves: moves, seed: seed, kindSet: kinds, rows: lv.shape, dustRows: lv.dust, specials: lv.specials,
    goals: goals.map(function (g) { return { t: g.t, n: g.t === 'score' ? 1e9 : g.n, k: g.k ? E.KINDS.indexOf(g.k) : undefined, s: g.s }; })
  };
}

// Goal counts scaled by f: collect counts to a multiple of 5, make counts at least 1.
function scaled(goals, f) {
  return goals.map(function (g) {
    var x = Object.assign({}, g);
    if (g.t === 'collect') x.n = Math.max(5, Math.round(g.n * f / 5) * 5);
    if (g.t === 'make') x.n = Math.max(1, Math.round(g.n * f));
    return x;
  });
}

// The move a teach level shows at once, if this board has one.
function teachMove(st, what) {
  var moves = E.findMoves(st);
  for (var i = 0; i < moves.length; i++) {
    var m = moves[i];
    if (what === 'match') return m;
    if (what === 'combo') { if (st.cells[m.a].s && st.cells[m.b].s) return m; continue; }
    var r = E.move(st, m.a, m.b, true), clear = r && r.steps.filter(function (s) { return s.t === 'clear'; })[0];
    if (clear && clear.made.some(function (x) { return (x.s === 'row' || x.s === 'col' ? 'stick' : x.s) === what; })) return m;
  }
  return null;
}

// A casual player: half the time any move that works, otherwise the bot's.
function casualMove(st, rand) {
  if (rand() < 0.5) { var ms = E.findMoves(st); return ms.length ? ms[Math.floor(rand() * ms.length)] : null; }
  return E.botMove(st, rand);
}
function randomMove(st, rand) { var ms = E.findMoves(st); return ms.length ? ms[Math.floor(rand() * ms.length)] : null; }
function playMany(lv, moves, seed, n, rand, goals) {
  var out = [], bot = lv.bot === 'random' ? randomMove : casualMove;
  for (var g = 0; g < n; g++) {
    var st = E.newGame(optsFor(lv, moves, seed, goals));
    while (!st.over) { var m = bot(st, rand); if (!m) break; st = E.move(st, m.a, m.b, true).state; }
    out.push({ won: !!st.won, left: st.movesLeft, score: st.score });
  }
  return out;
}
function pct(sorted, p) { return sorted[Math.min(sorted.length - 1, Math.max(0, Math.floor(p * sorted.length)))]; }

function tune(lv, n) {
  var seq = 1; function rand() { seq = (seq * 1664525 + 1013904223) >>> 0; return seq / 4294967296; }
  var out = { id: lv.id };
  // Starting board
  var seed = 1000 + n * 97;
  if (lv.teach === 'combo' && !lv.specials) {
    // Two specials side by side in the middle: a stick and a flame.
    lv.specials = [{ i: 4 * 8 + 3, s: 'row' }, { i: 4 * 8 + 4, s: 'bomb' }];
  }
  if (lv.teach) {
    for (var tries = 0; tries < 20000; tries++, seed++) {
      var m = teachMove(E.newGame(optsFor(lv, 30, seed)), lv.teach);
      if (m) { out.teachMove = m; break; }
    }
    if (!out.teachMove) throw new Error(lv.id + ': no board with a ' + lv.teach + ' move');
  }
  out.seed = seed;
  var score = lv.goals.some(function (g) { return g.t === 'score'; });
  var sized = !score && lv.moves && !lv.teach && lv.goals.every(function (g) { return g.t === 'collect' || g.t === 'make'; });
  var res, goals = lv.goals;
  if (score) {
    out.moves = lv.moves;
    res = playMany(lv, lv.moves, seed, GAMES, rand);
    var pts = res.map(function (r) { return r.score; }).sort(function (a, b) { return a - b; });
    var target = Math.round(pct(pts, 1 - lv.win) / 100) * 100;
    out.target = target;
    out.stars = [target, Math.round(pct(pts, 0.6) / 100) * 100, Math.round(pct(pts, 0.9) / 100) * 100];
    if (out.stars[1] <= target) out.stars[1] = target + 500;
    if (out.stars[2] <= out.stars[1]) out.stars[2] = out.stars[1] + 1000;
    out.botWin = res.filter(function (r) { return r.score >= target; }).length / res.length;
  } else {
    var lo, hi, cache = {};
    if (sized) {
      // Biggest goal counts (scale 0.2 to 4, in steps of 0.05) where the bot wins often enough
      out.moves = lv.moves;
      var rateF = function (i) { if (cache[i] === undefined) { var r = playMany(lv, lv.moves, seed, Math.round(GAMES / 2), rand, scaled(lv.goals, i * 0.05)); cache[i] = r.filter(function (x) { return x.won; }).length / r.length; } return cache[i]; };
      lo = 4; hi = 80;
      while (lo < hi) { var midF = (lo + hi + 1) >> 1; if (rateF(midF) >= lv.win) lo = midF; else hi = midF - 1; }
      goals = scaled(lv.goals, lo * 0.05);
    } else {
      // Fewest moves where the bot wins often enough (binary search)
      var rate = function (M) { if (cache[M] === undefined) { var r = playMany(lv, M, seed, Math.round(GAMES / 2), rand); cache[M] = r.filter(function (x) { return x.won; }).length / r.length; } return cache[M]; };
      lo = 5; hi = 80;
      while (lo < hi) { var mid = (lo + hi) >> 1; if (rate(mid) >= lv.win) hi = mid; else lo = mid + 1; }
      out.moves = lo;
    }
    res = playMany(lv, out.moves, seed, GAMES, rand, goals);
    out.botWin = res.filter(function (r) { return r.won; }).length / res.length;
    var wins = res.filter(function (r) { return r.won; }).map(function (r) { return r.left; }).sort(function (a, b) { return a - b; });
    var two = Math.max(1, pct(wins, 0.5)), three = Math.max(two + 1, pct(wins, 0.85));
    out.stars = [0, two, three];
  }
  out.goals = goals;
  out.botWin = Math.round(out.botWin * 100) / 100;
  return out;
}

if (!W.isMainThread) {
  W.parentPort.on('message', function (job) {
    var lv = DESIGN[job.s].levels[job.l];
    try { W.parentPort.postMessage({ job: job, out: tune(lv, job.s * 5 + job.l), lv: lv }); }
    catch (e) { W.parentPort.postMessage({ job: job, error: String(e.stack || e) }); }
  });
} else {
  var jobs = [];
  DESIGN.forEach(function (st, s) { st.levels.forEach(function (lv, l) { jobs.push({ s: s, l: l }); }); });
  var results = {}, left = jobs.length, threads = Math.min(jobs.length, Math.max(1, os.cpus().length - 2)), t0 = Date.now();
  var workers = [];
  for (var i = 0; i < threads; i++) {
    var w = new W.Worker(__filename);
    w.on('message', function (msg) {
      if (msg.error) { console.error(msg.error); process.exit(1); }
      results[msg.job.s + ':' + msg.job.l] = msg;
      if (--left === 0) finish(); else next(this);
    });
    workers.push(w);
  }
  function next(w) { var j = jobs.shift(); if (j) w.postMessage(j); }
  workers.forEach(next);

  function finish() {
    workers.forEach(function (w) { w.terminate(); });
    var stages = DESIGN.map(function (st, s) {
      return { name: st.name, hint: st.hint, levels: st.levels.map(function (lv0, l) {
        var r = results[s + ':' + l], lv = r.lv, o = r.out;
        var goals = o.goals.map(function (g) { var x = { t: g.t }; if (g.k) x.k = g.k; if (g.s) x.s = g.s; if (g.n) x.n = g.n; if (g.t === 'score') x.n = o.target; return x; });
        var L = { id: lv.id, sweets: lv.sweets, moves: o.moves, seed: o.seed, goals: goals, stars: o.stars };
        if (lv.shape) L.shape = lv.shape;
        if (lv.dust) L.dust = lv.dust;
        if (lv.specials) L.specials = lv.specials;
        if (o.teachMove) { L.teach = lv.teach; L.teachMove = o.teachMove; }
        L.botWin = o.botWin;
        console.log(('     ' + (s * 5 + l + 1)).slice(-3) + ' ' + lv.id + ': ' + o.moves + ' moves, ' + goals.map(function (g) { return g.t + (g.k || g.s ? ' ' + (g.k || g.s) : '') + (g.n ? ' ' + g.n : ''); }).join(', ') + ', ' + (lv.bot || 'casual') + ' bot wins ' + Math.round(o.botWin * 100) + '% (aim ' + Math.round(lv.win * 100) + '%), stars ' + o.stars.join('/'));
        return L;
      }) };
    });
    var body = stages.map(function (st) {
      return '    { name: ' + JSON.stringify(st.name) + ', hint: ' + JSON.stringify(st.hint) + ', levels: [\n' +
        st.levels.map(function (L) { return '      ' + JSON.stringify(L); }).join(',\n') + '\n    ] }';
    }).join(',\n');
    var js = '/*\n * Sweet Tooth levels, written by tools/tune_levels.js from tools/levels_design.js (edit that, not this).\n' +
      ' * STAGES: 5 levels each; the 5th is the challenge. TRAIL lists the level ids on Sweet Tooth Trail,\n' +
      ' * in order; every level is in Sweet Tooth Beta. botWin: how often the casual tuning bot won.\n */\n' +
      '(function (root) {\n  var STAGES = [\n' + body + '\n  ];\n' +
      '  var TRAIL = ' + JSON.stringify(TRAIL) + ';\n' +
      '  var Levels = { stages: STAGES, trail: TRAIL };\n' +
      '  if (typeof module !== \'undefined\' && module.exports) module.exports = Levels; else root.Levels = Levels;\n})(this);\n';
    fs.writeFileSync(path.join(__dirname, '..', 'levels.js'), js);
    console.log('Wrote levels.js in ' + Math.round((Date.now() - t0) / 1000) + ' s');
  }
}

// Levels on Sweet Tooth Trail (moved there once tested in Beta). Kept from the current levels.js.
var TRAIL = [];
try { TRAIL = require('../levels.js').trail || []; } catch (e) { /* first run */ }
