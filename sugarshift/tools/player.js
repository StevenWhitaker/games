/*
 * The "player bot": plays like a casual person on a first try. Used by tune_levels.js (to set
 * each level's moves, goals and stars) and crucial.js (to find must-make moves).
 * It judges each move only by what it can see on the board: the match, the cascade from sweets
 * already there, specials made and goal progress, never the new sweets that will fall in.
 * It takes the best-looking move SKILL of the time, otherwise any move that works; with a Sugar Crystal
 * on the board it sets it off half the time first (CRYSTAL).
 * World 1: 15% (30% matched the user's scores on earlier versions of levels 9, 10 and 14 after
 * a dozen tries each; a first try by a casual player is weaker).
 */
'use strict';
var E = require('../engine.js');
var SKILL = 0.15;

// Engine options for a level as designed (lv from levels_design.js) or tuned (from levels.js).
function optsFor(lv, moves, seed, goals) {
  goals = goals || lv.goals;
  var kinds = lv.sweets.split(' ').map(function (n) { return E.KINDS.indexOf(n); }).sort(function (a, b) { return a - b; });
  return {
    mode: 'level', moves: moves, seed: seed, kindSet: kinds, rows: lv.shape, dustRows: lv.dust, specials: lv.specials, place: lv.place,
    start: lv.start, boost: lv.boost, dustPoints: lv.dustPoints,
    goals: goals.map(function (g) { return { t: g.t, n: g.t === 'score' && !g.n ? 1e9 : g.n, k: g.k ? E.KINDS.indexOf(g.k) : undefined, s: g.s }; })
  };
}

// How good a move looks from what's on the board: played with no refills, so only sweets
// already there can cascade. Points for score levels; otherwise goal progress (specials count more).
function looks(st, m) {
  var v = E.clone(st); v.refill = false; v.moves = 0; v.movesLeft = 99;
  var r = E.move(v, m.a, m.b, true);
  if (!r) return -1;
  if (!st.goals) return r.points;
  // A score level with another goal (like clearing the dust): points, and a layer of dust looks worth 1,000
  if (E.hasScoreGoal(st)) return r.points + st.goals.reduce(function (a, g, i) { return g.t === 'score' ? a : a + 1000 * (Math.min(r.state.goals[i].got, g.n) - Math.min(g.got, g.n)); }, 0);
  var val = r.points / 100;
  st.goals.forEach(function (g, i) {
    val += (Math.min(r.state.goals[i].got, g.n) - Math.min(g.got, g.n)) * (g.t === 'make' || g.t === 'use' ? 40 : 10);
    // To set off a special you first make one: that counts half
    if (g.t === 'use' && r.state.goals[i].got < g.n) r.steps.forEach(function (s) { if (s.made) s.made.forEach(function (x) { if (E.specialKind(x.s) === g.s) val += 20; }); });
  });
  return val;
}
// A Sugar Crystal is hard to miss: half the time it's on the board, the player sets it off (the other
// half they hold it, maybe for a combo, or don't notice it yet).
var CRYSTAL = 0.5;
function playerMove(st, rand, skill) {
  var ms = E.findMoves(st);
  if (!ms.length) return null;
  var crys = ms.filter(function (m) { return st.cells[m.a].s === 'crystal' || st.cells[m.b].s === 'crystal'; });
  if (crys.length && rand() < CRYSTAL) return crys[Math.floor(rand() * crys.length)];
  if (rand() >= (skill === undefined ? SKILL : skill)) return ms[Math.floor(rand() * ms.length)];
  var best = -Infinity, pick = [];
  ms.forEach(function (m) { var v = looks(st, m); if (v > best) { best = v; pick = [m]; } else if (v === best) pick.push(m); });
  return pick[Math.floor(rand() * pick.length)];
}
// Plays st out with the player bot; returns the final state.
function playOut(st, rand, skill) {
  while (!st.over) { var m = playerMove(st, rand, skill); if (!m) break; st = E.move(st, m.a, m.b, true).state; }
  return st;
}

module.exports = { SKILL: SKILL, CRYSTAL: CRYSTAL, optsFor: optsFor, looks: looks, playerMove: playerMove, playOut: playOut };
