#!/usr/bin/env node
/*
 * Makes Fresh Batch's levels (fresh.js): a two-year cycle of 122 batches and 61 baker's dozens.
 *
 * A batch is 6 levels: 5 regular ones and a challenge (the 6th). In the game, a new batch comes every
 * 6 days and its levels open one a day; two batches are out at a time. A baker's dozen (an extra-hard
 * 13th level) comes every 12 days.
 *
 * Each level is made at random within these rules, then tuned (tune_core.js) with the player bot at
 * 30% skill (a player who has finished World 1; the Trail uses 15%):
 *   - Goals: score, collect sweets, make specials, clear sugar dust. Each batch's 5 regular levels have
 *     one of each as their main goal (the 5th is any of them), and at least one regular level has two goals.
 *     A challenge has 1 to 3 goals; a baker's dozen 3 or 4. Any mix, collects of different sweets included.
 *   - First-try chances of 1, 2 and 3 stars: each batch has one easier regular level (75/50/30%), three
 *     standard (65/40/20%) and one harder (55/30/15%); the challenge 40/20/5%; a baker's dozen 30/12/3%.
 *   - Sweets: 4 to 6 kinds (a baker's dozen 5 or 6).
 *   - Boards: each batch has at least 3 full boards and at least 1 shaped one (a shape from the set
 *     below, maybe flipped). Sugar dust (only with a dust goal) is made of a piece or two that look
 *     placed on purpose (a corner block, a band, a frame, a patch in the middle...), not always even.
 *   - Some levels start with specials on the board, and some score levels have specials that score double.
 * A level that tunes badly (too few or too many moves, goal counts out of range, a goal it can't set)
 * is made again (same plan for its slot, new details). After RELAX tries it's made easier to fit (the
 * fewest kinds of sweets, smaller fixed goal counts), and a baker's dozen gets a new plan; after ATTEMPTS,
 * the run gives up on it and doesn't write fresh.js (the finished levels are kept for the next run).
 *
 * Run from the repository folder:  node sugarshift/tools/make_fresh.js [batches | dozens]
 *   (all 122 by default, about 45 minutes on 32 cores; a smaller number makes that many batches and as many
 *   baker's dozens as they need, to try changes out; `dozens` remakes some baker's dozens with 6 kinds of
 *   sweets, keeping everything else)
 */
'use strict';
var path = require('path'), fs = require('fs'), os = require('os');
var W = require('worker_threads');
var E = require('../engine.js');
var P = require('./player.js');
var tune = require('./tune_core.js').tune;

var START = '2026-12-16';           // the cycle's day 0 (the day Fresh Batch shipped)
var BATCHES = 122, DOZENS = 61, SKILL = 0.3, ATTEMPTS = 16;
// After RELAX tries, a level is made easier to fit (see design); a baker's dozen also gets a new plan
var RELAX = 6;
// Finished levels are kept here as they come, so a run that stops partway picks up where it left off;
// removed once fresh.js is written
var CACHE = path.join(__dirname, 'fresh-cache.json');
var PASS = { easy: [0.75, 0.5, 0.3], std: [0.65, 0.4, 0.2], hard: [0.55, 0.3, 0.15], challenge: [0.4, 0.2, 0.05], dozen: [0.3, 0.12, 0.03] };
var SWEETS = ['cookie', 'donut', 'mint', 'gumdrop', 'cupcake', 'cotton', 'bear'];
var TYPES = ['score', 'collect', 'make', 'dust'];

// ---------- Boards ----------

var SHAPES = {
  ring: ['########', '########', '##....##', '##.##.##', '##.##.##', '##....##', '########', '########'],
  hourglass: ['########', '.######.', '..####..', '...##...', '...##...', '..####..', '.######.', '########'],
  twin: ['###..###', '###..###', '###..###', '########', '########', '###..###', '###..###', '###..###'],
  cross: ['..####..', '..####..', '########', '########', '########', '########', '..####..', '..####..'],
  steps: ['####....', '#####...', '######..', '#######.', '########', '########', '########', '########'],
  diamond: ['...##...', '..####..', '.######.', '########', '########', '.######.', '..####..', '...##...'],
  arch: ['########', '########', '########', '###..###', '##....##', '##....##', '##....##', '##....##'],
  windows: ['########', '#..##..#', '#..##..#', '########', '########', '#..##..#', '#..##..#', '########'],
  pillars: ['########', '##.##.##', '##.##.##', '########', '########', '##.##.##', '##.##.##', '########'],
  funnel: ['########', '########', '.######.', '.######.', '..####..', '..####..', '..####..', '..####..'],
  bowtie: ['##....##', '###..###', '########', '########', '########', '########', '###..###', '##....##'],
  octagon: ['..####..', '.######.', '########', '########', '########', '########', '.######.', '..####..'],
  window: ['########', '########', '########', '###..###', '###..###', '########', '########', '########'],
  tee: ['########', '########', '########', '..####..', '..####..', '..####..', '..####..', '..####..'],
  notches: ['########', '########', '.######.', '########', '########', '.######.', '########', '########'],
  zigzag: ['#####...', '######..', '.######.', '..######', '..######', '.######.', '######..', '#####...']
};
var SHAPE_NAMES = Object.keys(SHAPES);
function flipped(rows, h, v) {
  var r = rows.map(function (s) { return h ? s.split('').reverse().join('') : s; });
  return v ? r.reverse() : r;
}

// Sugar dust: a piece or two, each a group of spots that looks placed on purpose.
function dustPieces(R) {
  function rect(r0, c0, h, w) { var out = []; for (var r = r0; r < r0 + h; r++) for (var c = c0; c < c0 + w; c++) out.push([r, c]); return out; }
  var n = R.int(2, 3), m = R.int(2, 4);
  return [
    function corner() { var r = R.pick([0, 8 - n]), c = R.pick([0, 8 - n]); return rect(r, c, n, n); },
    function twoCorners() { var top = R.pick([true, false]), side = R.pick([true, false]), a = rect(0, 0, 2, 2), b;
      if (side) b = top ? rect(0, 6, 2, 2) : rect(6, 6, 2, 2); else b = top ? rect(6, 0, 2, 2) : rect(6, 6, 2, 2);
      return a.concat(b); },
    function band() { var at = R.pick([0, 1, 5, 6]); return R.pick([true, false]) ? rect(at, 0, 2, 8) : rect(0, at, 8, 2); },
    function midBand() { var at = R.int(2, 4); return R.pick([true, false]) ? rect(at, 0, 2, 8) : rect(0, at, 8, 2); },
    function frame() { var out = []; for (var i = 0; i < 8; i++) out.push([0, i], [7, i], [i, 0], [i, 7]); return out; },
    function patch() { var s = 4 - Math.floor(m / 2); return rect(s, s, m, m); },
    function offPatch() { return rect(R.int(1, 8 - m - 1), R.int(1, 8 - m - 1), m, m); },
    function diagonal() { var out = [], anti = R.pick([true, false]); for (var i = 0; i < 8; i++) out.push([i, anti ? 7 - i : i]); return out; },
    function ell() { var len = R.int(4, 6), down = R.pick([true, false]), right = R.pick([true, false]), out = [];
      var r0 = down ? 7 : 0, c0 = right ? 7 : 0;
      for (var i = 0; i < len; i++) { out.push([r0, right ? 7 - i : i]); if (i) out.push([down ? 7 - i : i, c0]); }
      return out; },
    function stripes() { var cols = R.pick([[1, 4, 7], [0, 3, 6], [2, 5], [1, 6]]), r0 = R.int(1, 3), out = [];
      cols.forEach(function (c) { for (var r = r0; r < r0 + 4; r++) out.push([r, c]); }); return out; },
    function pairs() { var out = [], k = R.int(3, 4);
      for (var i = 0; i < k; i++) { var r = R.int(0, 7), c = R.int(0, 6); out.push([r, c], [r, c + 1]); } return out; }
  ];
}
// Rows of '0', '1', '2' (layers), only on the board's spots; null if it comes out too small or too big
function makeDust(R, shape, thick) {
  var g = []; for (var r = 0; r < 8; r++) g.push([0, 0, 0, 0, 0, 0, 0, 0]);
  var pieces = dustPieces(R), count = R.chance(0.35) ? 2 : 1;
  for (var p = 0; p < count; p++) {
    var layer = thick === 'all' ? 2 : thick === 'some' && (p === 0 || R.chance(0.5)) ? 2 : 1;
    R.pick(pieces)().forEach(function (rc) { g[rc[0]][rc[1]] = Math.max(g[rc[0]][rc[1]], layer); });
  }
  var spots = 0;
  for (r = 0; r < 8; r++) for (var c = 0; c < 8; c++) {
    if (shape && shape[r][c] === '.') g[r][c] = 0;
    if (g[r][c]) spots++;
  }
  if (spots < 6 || spots > 30) return null;
  return g.map(function (row) { return row.join(''); });
}

// ---------- Random numbers (the same every run) ----------

function rng(seed) {
  var s = seed >>> 0;
  function next() { s = (s + 0x6d2b79f5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  return {
    next: next,
    int: function (a, b) { return a + Math.floor(next() * (b - a + 1)); },
    pick: function (arr) { return arr[Math.floor(next() * arr.length)]; },
    chance: function (p) { return next() < p; },
    shuffle: function (arr) { arr = arr.slice(); for (var i = arr.length - 1; i > 0; i--) { var j = Math.floor(next() * (i + 1)), t = arr[i]; arr[i] = arr[j]; arr[j] = t; } return arr; }
  };
}

// ---------- Plans: what each slot of a batch gets ----------

// The fixed part of each level, decided per batch: its goal types, its tier and whether it's shaped.
function planBatch(b) {
  var R = rng(9000 + b * 31);
  var main = R.shuffle(TYPES.concat([R.pick(TYPES)])); // one of each, and one more of any
  var tiers = R.shuffle(['easy', 'std', 'std', 'std', 'hard']);
  var multi = R.int(0, 4);
  var shapedCount = R.int(1, 3), shapedSlots = R.shuffle([0, 1, 2, 3, 4, 5]).slice(0, shapedCount);
  var plans = [];
  for (var i = 0; i < 5; i++) {
    var types = [main[i]];
    if (i === multi || R.chance(0.25)) types.push(secondType(R, main[i]));
    plans.push({ kind: 'regular', tier: tiers[i], types: types, shaped: shapedSlots.indexOf(i) >= 0 });
  }
  var n = R.pick([1, 2, 2, 3]), ct = [R.pick(TYPES)];
  while (ct.length < n) ct.push(secondType(R, ct[0], ct));
  plans.push({ kind: 'challenge', tier: 'challenge', types: ct, shaped: shapedSlots.indexOf(5) >= 0 });
  return plans;
}
// Another goal for a level that has these: a different type, or another collect (of a different sweet)
function secondType(R, first, have) {
  have = have || [first];
  var options = TYPES.filter(function (t) { return t === 'collect' || have.indexOf(t) < 0; });
  return R.pick(options);
}
// kinds: 6 to fix the kinds of sweets (see `dozens` below); otherwise the level picks 5 or 6
function planDozen(d, redo, kinds) {
  var R = rng(7000 + d * 37 + (redo || 0) * 7919), n = R.pick([3, 4]), types = [R.pick(TYPES)];
  while (types.length < n) types.push(secondType(R, types[0], types));
  var plan = { kind: 'dozen', tier: 'dozen', types: types, shaped: R.chance(0.4) };
  if (kinds) plan.kinds = kinds;
  return plan;
}

// ---------- A level from its plan ----------

// relaxed (after many tries): the fewest kinds of sweets allowed (unless the plan fixes them), and smaller
// fixed goal counts
function design(plan, seed, relaxed) {
  var R = rng(seed);
  var dozen = plan.kind === 'dozen', hard = dozen || plan.kind === 'challenge';
  var kinds = plan.kinds || (relaxed ? (dozen ? 5 : 4) : dozen ? R.int(5, 6) : R.int(4, 6));
  var sweets = R.shuffle(SWEETS).slice(0, kinds);
  var lv = { sweets: SWEETS.filter(function (s) { return sweets.indexOf(s) >= 0; }).join(' ') };
  if (plan.shaped) { var nm = R.pick(SHAPE_NAMES); lv.shape = flipped(SHAPES[nm], R.chance(0.5), R.chance(0.3)); }
  var types = plan.types, score = types.indexOf('score') >= 0, dust = types.indexOf('dust') >= 0;
  var others = types.filter(function (t) { return t === 'collect' || t === 'make'; });
  // Collect/make levels with no score or dust get fixed moves and their counts scaled by the tuner;
  // otherwise the counts are fixed here and the tuner finds the moves.
  var sized = !score && !dust;
  var used = [], goals = [];
  types.forEach(function (t) {
    if (t === 'score') goals.push({ t: 'score' });
    else if (t === 'dust') goals.push({ t: 'dust' });
    else if (t === 'collect') {
      var k = R.pick(sweets.filter(function (s) { return used.indexOf(s) < 0; })); used.push(k);
      var n = sized ? 40 : R.int(4, relaxed ? 5 : 7) * 5;
      goals.push({ t: 'collect', k: k, n: n });
    } else {
      var s = R.pick(['stick', 'stick', 'bomb', 'bomb', 'crystal']);
      if (goals.some(function (g) { return g.t === 'make' && g.s === s; })) s = s === 'bomb' ? 'stick' : 'bomb';
      var base = { stick: [4, 6], bomb: [3, 4], crystal: [1, 2] }[s];
      goals.push({ t: 'make', s: s, n: sized ? base[1] : R.int(base[0] - (s === 'crystal' ? 0 : 1), base[1] - 1) });
    }
  });
  // Score first, then the others in the order they came
  goals.sort(function (a, b) { return (a.t === 'score' ? 0 : 1) - (b.t === 'score' ? 0 : 1); });
  lv.goals = goals;
  if (score && !dust && others.length === 0) lv.moves = R.int(16, 22) + (hard ? 2 : 0);
  else if (sized) lv.moves = R.int(16, 22) + (types.length - 1) * 2 + (hard ? 2 : 0);
  if (dust) {
    var thick = dozen ? R.pick(['none', 'some', 'all']) : R.pick(['none', 'none', 'some', 'all']);
    for (var tries = 0; tries < 50 && !lv.dust; tries++) lv.dust = makeDust(R, lv.shape, thick === 'none' ? null : thick);
    if (!lv.dust) return null;
  }
  // Specials on the board at the start, and specials that score double (on score levels)
  if (R.chance(hard ? 0.45 : 0.3)) {
    var pool = ['stick', 'stick', 'bomb', 'bomb', 'crystal'], start = [];
    for (var i = R.int(1, hard ? 3 : 2); i > 0; i--) start.push(R.pick(pool));
    lv.start = start;
  }
  if (score && R.chance(0.25)) lv.boost = R.pick([['stick'], ['bomb'], ['crystal'], ['stick', 'bomb'], ['stick', 'bomb', 'crystal']]);
  return lv;
}

// Whether a tuned level is fit to keep: null if so, else why not
function verdict(lv, pass) {
  if (lv.moves < 10 || lv.moves > 40) return 'moves';
  // The chances came out near the aim (star thresholds and goal counts go in steps, so not exactly)
  for (var k = 0; k < 3; k++) if (Math.abs(lv.firstTry[k] - pass[k]) > 0.12) return 'chances off';
  for (var i = 0; i < lv.goals.length; i++) {
    var g = lv.goals[i];
    if (g.t === 'collect' && (g.n < 10 || g.n > 150)) return 'collect count';
    if (g.t === 'make' && (g.n < (g.s === 'crystal' ? 1 : 2) || g.n > (g.s === 'crystal' ? 3 : 12))) return 'make count';
  }
  if (!(lv.stars[0] < lv.stars[1] && lv.stars[1] < lv.stars[2])) return 'stars';
  var st = E.newGame(P.optsFor(lv, lv.moves, lv.seed));
  if (E.findGroups(st).length || !E.hasMove(st)) return 'starting board';
  return null;
}

// ---------- Workers: tune one level ----------

if (!W.isMainThread) {
  W.parentPort.on('message', function (job) {
    var lv = design(job.plan, job.seed, job.attempt >= RELAX);
    if (!lv) { W.parentPort.postMessage({ job: job, bad: 'no dust' }); return; }
    lv.id = job.key;
    try {
      var o = tune(lv, PASS[job.plan.tier], job.seed, SKILL);
      var goals = o.goals.map(function (g) { var x = { t: g.t }; if (g.k) x.k = g.k; if (g.s) x.s = g.s; if (g.n) x.n = g.n; if (g.t === 'score') x.n = o.target; return x; });
      var L = { sweets: lv.sweets, moves: o.moves, seed: o.seed, goals: goals, stars: o.stars };
      ['shape', 'dust', 'start', 'boost'].forEach(function (k) { if (lv[k]) L[k] = lv[k]; });
      L.firstTry = o.got.map(function (g) { return Math.round(g * 100) / 100; });
      var bad = verdict(L, PASS[job.plan.tier]);
      W.parentPort.postMessage({ job: job, bad: bad, level: bad ? null : L });
    } catch (e) { W.parentPort.postMessage({ job: job, bad: String(e.message || e).split('\n')[0] }); }
  });
  return;
}

// ---------- Main: plan everything, tune in parallel, write fresh.js ----------

// `dozens`: keep fresh.js's batches and remake its odd-numbered 5-sweet baker's dozens with 6 kinds of
// sweets (about half then have 6); one that can't be made keeps its old level
var dozensOnly = process.argv[2] === 'dozens', old = dozensOnly ? require('../fresh.js') : null;
var nBatches = dozensOnly ? 0 : +process.argv[2] || BATCHES, nDozens = dozensOnly ? DOZENS : Math.min(DOZENS, Math.ceil(nBatches / 2));
var jobs = [], t0 = Date.now(), out = { batches: dozensOnly ? old.batches : [], dozens: [] }, rerolls = 0, why = {};
for (var b = 0; b < nBatches; b++) {
  out.batches.push([]);
  planBatch(b).forEach(function (plan, i) { jobs.push({ key: 'b' + b + '.' + i, where: ['batches', b, i], plan: plan, attempt: 0 }); });
}
for (var d = 0; d < nDozens; d++) {
  if (dozensOnly && (d % 2 === 0 || old.dozens[d].sweets.split(' ').length === 6)) { out.dozens[d] = old.dozens[d]; continue; }
  jobs.push({ key: 'd' + d, where: ['dozens', d], plan: planDozen(d, 0, dozensOnly ? 6 : 0), attempt: 0 });
}
jobs.forEach(function (j, n) { j.n = n; j.seed = 200000 + n * 1009; j.planned = JSON.stringify(j.plan); });
var total = jobs.length, done = 0, gaveUp = [], kept = [], cache = {};
try { cache = JSON.parse(fs.readFileSync(CACHE, 'utf8')); } catch (e) { /* none yet */ }
function place(job, level) { if (job.where[0] === 'batches') out.batches[job.where[1]][job.where[2]] = level; else out.dozens[job.where[1]] = level; }
jobs = jobs.filter(function (j) {
  var c = cache[j.key];
  if (c && c.plan === j.planned) { place(j, c.level); done++; return false; }
  return true;
});
if (done) console.log(done + ' levels from the last run (' + path.basename(CACHE) + ')');
var threads = Math.min(jobs.length, Math.max(1, os.cpus().length - 2)), workers = [];
for (var i = 0; i < threads; i++) {
  var w = new W.Worker(__filename);
  w.on('message', function (msg) {
    var job = msg.job;
    if (msg.bad) {
      rerolls++; var k = msg.bad.replace(job.key + ': ', ''); why[k] = (why[k] || 0) + 1; // (the tuner's own errors start with the level's id)
      if (++job.attempt >= ATTEMPTS && dozensOnly) { place(job, old.dozens[job.where[1]]); kept.push(job.key); done++; }
      else if (job.attempt >= ATTEMPTS) { console.error('Gave up on ' + job.key + ' (' + JSON.stringify(job.plan) + '): ' + msg.bad); gaveUp.push(job.key); done++; }
      else {
        job.seed = 200000 + job.n * 1009 + job.attempt * 104729;
        if (job.plan.kind === 'dozen' && job.attempt >= RELAX) job.plan = planDozen(job.where[1], job.attempt, job.plan.kinds);
        jobs.push(job);
      }
    } else {
      place(job, msg.level);
      cache[job.key] = { plan: job.planned, level: msg.level };
      fs.writeFileSync(CACHE, JSON.stringify(cache));
      done++;
      if (done % 25 === 0 || done === total) console.log(done + ' / ' + total + ' levels, ' + rerolls + ' made again, ' + Math.round((Date.now() - t0) / 1000) + ' s');
    }
    if (done === total) finish(); else next(this);
  });
  workers.push(w);
}
function next(w) { var j = jobs.shift(); if (j) w.postMessage(j); else w.idle = true; workers.forEach(function (x) { if (x.idle && jobs.length) { x.idle = false; x.postMessage(jobs.shift()); } }); }
if (done === total) finish(); // all from the last run
else workers.forEach(function (w) { next(w); });

function finish() {
  workers.forEach(function (w) { w.terminate(); });
  if (gaveUp.length) { console.error('Not written: gave up on ' + gaveUp.join(', ') + '. Finished levels are kept in ' + path.basename(CACHE) + ' for the next run.'); process.exit(1); }
  function list(levels) { return levels.map(function (L) { return JSON.stringify(L); }); }
  var js = '/*\n * Fresh Batch levels, written by tools/make_fresh.js (made at random and tuned; run that to change them).\n' +
    ' * BATCHES: ' + out.batches.length + ' batches of 6 (5 regular levels and a challenge), DOZENS: ' + out.dozens.length + ' baker\'s dozens, a two-year cycle\n' +
    ' * counted from START (day 0). firstTry: the player bot\'s chance of 1, 2 and 3 stars on a first try (at 30% skill).\n */\n' +
    '(function (root) {\n  var BATCHES = [\n' +
    out.batches.map(function (bt) { return '    [\n      ' + list(bt).join(',\n      ') + '\n    ]'; }).join(',\n') + '\n  ];\n' +
    '  var DOZENS = [\n    ' + list(out.dozens).join(',\n    ') + '\n  ];\n' +
    '  var Fresh = { start: ' + JSON.stringify(START) + ', batches: BATCHES, dozens: DOZENS };\n' +
    '  if (typeof module !== \'undefined\' && module.exports) module.exports = Fresh; else root.Fresh = Fresh;\n})(this);\n';
  fs.writeFileSync(path.join(__dirname, '..', 'fresh.js'), js);
  try { fs.unlinkSync(CACHE); } catch (e) { /* none */ }
  if (kept.length) console.log('Kept the old level for ' + kept.join(', '));
  console.log('Wrote fresh.js (' + Math.round(js.length / 1024) + ' KB) in ' + Math.round((Date.now() - t0) / 1000) + ' s, ' + rerolls + ' levels made again ' + JSON.stringify(why));
}
