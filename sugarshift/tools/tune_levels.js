#!/usr/bin/env node
/*
 * Tunes the levels in tools/levels_design.js and writes levels.js (what the game loads).
 *
 * The yardstick is the "player bot" (tools/player.js), which plays like a casual person on a
 * first try: it judges moves only by what's on the board, and picks the best-looking one 15% of
 * the time (otherwise any move that works).
 *
 * Each level's first-try chances for 1, 2 and 3 stars (PASS, by its place in the stage):
 *   first level of a stage 95% / 80% / 60%, other levels 70% / 50% / 30%, challenge 40% / 20% / 5%
 *   (a level's own pass, if it has one, instead).
 * For each level it plays a few hundred games and sets:
 *   - score levels (moves fixed): the 1-, 2- and 3-star scores at those chances
 *   - score levels with another goal too (like clearing the dust, needed to win): the fewest moves
 *     where the bot meets that goal most of the time (halfway from the 1-star chance to always),
 *     then the 1-, 2- and 3-star scores among those games
 *   - collect/make levels with fixed moves: the goal counts, scaled so the bot wins at the 1-star
 *     chance; then the moves left for 2 and 3 stars
 *   - other levels (dust, or teaching a move): the fewest moves where the bot wins at the 1-star
 *     chance; then the moves left for 2 and 3 stars
 *   - teach levels: a starting board (seed) where the taught move exists, and that move
 * Trail levels (DESIGN.trail) are never retuned: they're kept exactly as they are in levels.js.
 * Run from the repository folder:  node sugarshift/tools/tune_levels.js   (a minute or two)
 */
'use strict';
var path = require('path'), fs = require('fs'), os = require('os');
var W = require('worker_threads');
var E = require('../engine.js');
var DESIGN = require('./levels_design.js');
// Levels on Sweet Tooth Trail (moved there once tested in Beta), from levels_design.js, and the
// current levels.js (Trail levels are copied from it as they are).
var TRAIL = DESIGN.trail || [], OLD = {};
try { require('../levels.js').stages.forEach(function (st) { st.levels.forEach(function (L) { OLD[L.id] = L; }); }); } catch (e) { /* first run */ }
var GAMES = 400;
var P = require('./player.js'), optsFor = P.optsFor;
var PASS = { first: [0.95, 0.8, 0.6], normal: [0.7, 0.5, 0.3], challenge: [0.4, 0.2, 0.05] };
function passFor(l) { return l === 0 ? PASS.first : l === 4 ? PASS.challenge : PASS.normal; }

// Goal counts scaled by f: collect counts to a multiple of 5, make counts at least 1.
function scaled(goals, f) {
  return goals.map(function (g) {
    var x = Object.assign({}, g);
    if (g.t === 'collect') x.n = Math.max(5, Math.round(g.n * f / 5) * 5);
    if (g.t === 'make' || g.t === 'use') x.n = Math.max(1, Math.round(g.n * f));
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

function playMany(lv, moves, seed, n, rand, goals) {
  var out = [];
  for (var g = 0; g < n; g++) {
    var st = E.newGame(optsFor(lv, moves, seed, goals));
    st = P.playOut(st, rand);
    out.push({ won: !!st.won, left: st.movesLeft, score: st.score,
      others: st.goals.every(function (q) { return q.t === 'score' || q.got >= q.n; }) });
  }
  return out;
}
function winRate(res) { return res.filter(function (r) { return r.won; }).length / res.length; }
function pct(sorted, p) { return sorted[Math.min(sorted.length - 1, Math.max(0, Math.floor(p * sorted.length)))]; }
// The threshold t (at least `min`) whose share of games with value >= t is closest to `rate`.
function closest(values, rate, min) {
  var best = min, err = Infinity, max = Math.max.apply(null, values);
  for (var t = min; t <= Math.max(min, max); t++) {
    var r = values.filter(function (v) { return v >= t; }).length / values.length, e = Math.abs(r - rate);
    if (e < err) { err = e; best = t; }
  }
  return best;
}

function tune(lv, n) {
  var seq = 1; function rand() { seq = (seq * 1664525 + 1013904223) >>> 0; return seq / 4294967296; }
  var out = { id: lv.id }, pass = lv.pass || passFor(n % 5); // a level may set its own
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
  var sized = !score && lv.moves && lv.goals.every(function (g) { return g.t === 'collect' || g.t === 'make' || g.t === 'use'; });
  var res, goals = lv.goals, cache = {}, lo, hi;
  var mixed = score && lv.goals.length > 1;
  if (mixed) {
    var need = (1 + pass[0]) / 2;
    var otherRate = function (M) { if (cache[M] === undefined) cache[M] = playMany(lv, M, seed, GAMES / 2, rand).filter(function (r) { return r.others; }).length / (GAMES / 2); return cache[M]; };
    lo = 3; hi = 80;
    while (lo < hi) { var midM = (lo + hi) >> 1; if (otherRate(midM) >= need) hi = midM; else lo = midM + 1; }
    lv = Object.assign({}, lv, { moves: lo });
  }
  if (score) {
    out.moves = lv.moves;
    res = playMany(lv, lv.moves, seed, GAMES, rand);
    // A game that misses the other goal doesn't count, whatever its score
    var pts = res.map(function (r) { return r.others ? r.score : -1; }).sort(function (a, b) { return a - b; });
    var at = function (p) { return Math.floor(pct(pts, 1 - p) / 100) * 100; };
    out.stars = [at(pass[0]), at(pass[1]), at(pass[2])];
    if (out.stars[1] <= out.stars[0]) out.stars[1] = out.stars[0] + 100;
    if (out.stars[2] <= out.stars[1]) out.stars[2] = out.stars[1] + 100;
    out.target = out.stars[0];
    if (out.stars[0] < 100) throw new Error(lv.id + ': the other goal is met too rarely to set a score');
    out.got = out.stars.map(function (t) { return res.filter(function (r) { return r.others && r.score >= t; }).length / res.length; });
  } else {
    if (sized) {
      // Biggest goal counts (scale 0.1 to 4, in steps of 0.05) where the bot wins often enough
      out.moves = lv.moves;
      var rateF = function (i) { if (cache[i] === undefined) cache[i] = winRate(playMany(lv, lv.moves, seed, GAMES / 2, rand, scaled(lv.goals, i * 0.05))); return cache[i]; };
      lo = 2; hi = 80;
      while (lo < hi) { var midF = (lo + hi + 1) >> 1; if (rateF(midF) >= pass[0]) lo = midF; else hi = midF - 1; }
      goals = scaled(lv.goals, lo * 0.05);
    } else {
      // Fewest moves where the bot wins often enough
      var rate = function (M) { if (cache[M] === undefined) cache[M] = winRate(playMany(lv, M, seed, GAMES / 2, rand)); return cache[M]; };
      lo = 3; hi = 80;
      while (lo < hi) { var mid = (lo + hi) >> 1; if (rate(mid) >= pass[0]) hi = mid; else lo = mid + 1; }
      out.moves = lo;
    }
    res = playMany(lv, out.moves, seed, GAMES, rand, goals);
    // Moves left at the finish; a loss counts as -1
    var left = res.map(function (r) { return r.won ? r.left : -1; });
    var two = closest(left, pass[1], 1), three = closest(left, pass[2], two + 1);
    out.stars = [0, two, three];
    out.got = [0, two, three].map(function (t) { return left.filter(function (v) { return v >= t; }).length / left.length; });
  }
  out.goals = goals;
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
  // Trail levels are frozen: kept as they are in levels.js, never retuned
  DESIGN.forEach(function (st, s) { st.levels.forEach(function (lv, l) { if (!OLD[lv.id] || TRAIL.indexOf(lv.id) < 0) jobs.push({ s: s, l: l }); }); });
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
        if (!results[s + ':' + l]) { console.log(('     ' + (s * 5 + l + 1)).slice(-3) + ' ' + lv0.id + ': on the Trail, kept as is'); return OLD[lv0.id]; }
        var r = results[s + ':' + l], lv = r.lv, o = r.out;
        var goals = o.goals.map(function (g) { var x = { t: g.t }; if (g.k) x.k = g.k; if (g.s) x.s = g.s; if (g.n) x.n = g.n; if (g.t === 'score') x.n = o.target; return x; });
        var L = { id: lv.id, sweets: lv.sweets, moves: o.moves, seed: o.seed, goals: goals, stars: o.stars };
        if (lv.shape) L.shape = lv.shape;
        if (lv.dust) L.dust = lv.dust;
        if (lv.specials) L.specials = lv.specials;
        if (lv.place) L.place = lv.place;
        if (lv.start) L.start = lv.start;
        if (lv.hint) L.hint = lv.hint;
        if (lv.boost) L.boost = lv.boost;
        if (lv.dustPoints) L.dustPoints = lv.dustPoints;
        if (o.teachMove) { L.teach = lv.teach; L.teachMove = o.teachMove; }
        L.firstTry = o.got.map(function (g) { return Math.round(g * 100) / 100; });
        console.log(('     ' + (s * 5 + l + 1)).slice(-3) + ' ' + lv.id + ': ' + o.moves + ' moves, ' + goals.map(function (g) { return g.t + (g.k || g.s ? ' ' + (g.k || g.s) : '') + (g.n ? ' ' + g.n : ''); }).join(', ') + ', stars ' + o.stars.join('/') + ', first try ' + o.got.map(function (g) { return Math.round(g * 100) + '%'; }).join(' / ') + ' (aim ' + passFor(l).map(function (g) { return Math.round(g * 100) + '%'; }).join(' / ') + ')');
        return L;
      }) };
    });
    var body = stages.map(function (st) {
      return '    { name: ' + JSON.stringify(st.name) + (st.hint ? ', hint: ' + JSON.stringify(st.hint) : '') + ', levels: [\n' +
        st.levels.map(function (L) { return '      ' + JSON.stringify(L); }).join(',\n') + '\n    ] }';
    }).join(',\n');
    var js = '/*\n * Sweet Tooth levels, written by tools/tune_levels.js from tools/levels_design.js (edit that, not this).\n' +
      ' * STAGES: 5 levels each; the 5th is the challenge. TRAIL lists the level ids on Sweet Tooth Trail,\n' +
      ' * in order; Sweet Tooth Beta has the rest. firstTry: the player bot\'s chance of 1, 2 and 3 stars on a first try.\n */\n' +
      '(function (root) {\n  var STAGES = [\n' + body + '\n  ];\n' +
      '  var TRAIL = ' + JSON.stringify(TRAIL) + ';\n' +
      '  var Levels = { stages: STAGES, trail: TRAIL };\n' +
      '  if (typeof module !== \'undefined\' && module.exports) module.exports = Levels; else root.Levels = Levels;\n})(this);\n';
    fs.writeFileSync(path.join(__dirname, '..', 'levels.js'), js);
    console.log('Wrote levels.js in ' + Math.round((Date.now() - t0) / 1000) + ' s');
  }
}

