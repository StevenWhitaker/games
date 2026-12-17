/*
 * The level tuner, shared by tune_levels.js (the Trail and Beta) and make_fresh.js (Fresh Batch).
 * tune(lv, pass, seed, skill) plays a level many times with the player bot (tools/player.js) and sets
 * its moves, goal counts or score targets, and star thresholds, so the bot's first-try chances of
 * 1, 2 and 3 stars come out at pass. See tune_levels.js for what it does with each kind of level.
 */
'use strict';
var E = require('../engine.js');
var P = require('./player.js'), optsFor = P.optsFor;
var GAMES = 400;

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

function playMany(lv, moves, seed, n, rand, goals, skill) {
  var out = [];
  for (var g = 0; g < n; g++) {
    var st = E.newGame(optsFor(lv, moves, seed, goals));
    st = P.playOut(st, rand, skill);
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

// Tunes one level (see tune_levels.js for what it sets) for first-try chances pass = [1, 2, 3 stars],
// with the player bot at the given skill, looking for a starting board from seed on.
function tune(lv, pass, seed, skill) {
  var seq = 1; function rand() { seq = (seq * 1664525 + 1013904223) >>> 0; return seq / 4294967296; }
  var out = { id: lv.id };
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
    var otherRate = function (M) { if (cache[M] === undefined) cache[M] = playMany(lv, M, seed, GAMES / 2, rand, undefined, skill).filter(function (r) { return r.others; }).length / (GAMES / 2); return cache[M]; };
    lo = 3; hi = 80;
    while (lo < hi) { var midM = (lo + hi) >> 1; if (otherRate(midM) >= need) hi = midM; else lo = midM + 1; }
    lv = Object.assign({}, lv, { moves: lo });
  }
  if (score) {
    out.moves = lv.moves;
    res = playMany(lv, lv.moves, seed, GAMES, rand, undefined, skill);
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
      var rateF = function (i) { if (cache[i] === undefined) cache[i] = winRate(playMany(lv, lv.moves, seed, GAMES / 2, rand, scaled(lv.goals, i * 0.05), skill)); return cache[i]; };
      lo = 2; hi = 80;
      while (lo < hi) { var midF = (lo + hi + 1) >> 1; if (rateF(midF) >= pass[0]) lo = midF; else hi = midF - 1; }
      goals = scaled(lv.goals, lo * 0.05);
    } else {
      // Fewest moves where the bot wins often enough
      var rate = function (M) { if (cache[M] === undefined) cache[M] = winRate(playMany(lv, M, seed, GAMES / 2, rand, undefined, skill)); return cache[M]; };
      lo = 3; hi = 80;
      while (lo < hi) { var mid = (lo + hi) >> 1; if (rate(mid) >= pass[0]) hi = mid; else lo = mid + 1; }
      out.moves = lo;
    }
    res = playMany(lv, out.moves, seed, GAMES, rand, goals, skill);
    // Moves left at the finish; a loss counts as -1
    var left = res.map(function (r) { return r.won ? r.left : -1; });
    var two = closest(left, pass[1], 1), three = closest(left, pass[2], two + 1);
    out.stars = [0, two, three];
    out.got = [0, two, three].map(function (t) { return left.filter(function (v) { return v >= t; }).length / left.length; });
  }
  out.goals = goals;
  return out;
}

module.exports = { tune: tune, GAMES: GAMES };
