/*
 * The "player bot": plays like a casual person on a first try. Used by tune_levels.js (to set
 * each level's moves, goals and stars) and crucial.js (to find must-make moves).
 * It judges each move only by what it can see on the board: the match, the cascade from sweets
 * already there, specials made and goal progress, never the new sweets that will fall in.
 * It takes the best-looking move SKILL of the time, otherwise any move that works.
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
    mode: 'level', moves: moves, seed: seed, kindSet: kinds, rows: lv.shape, dustRows: lv.dust, specials: lv.specials,
    goals: goals.map(function (g) { return { t: g.t, n: g.t === 'score' && !g.n ? 1e9 : g.n, k: g.k ? E.KINDS.indexOf(g.k) : undefined, s: g.s }; })
  };
}

// How good a move looks from what's on the board: played with no refills, so only sweets
// already there can cascade. Points for score levels; otherwise goal progress (specials count more).
function looks(st, m) {
  var v = E.clone(st); v.refill = false; v.moves = 0; v.movesLeft = 99;
  var r = E.move(v, m.a, m.b, true);
  if (!r) return -1;
  if (!st.goals || E.hasScoreGoal(st)) return r.points;
  var val = r.points / 100;
  st.goals.forEach(function (g, i) { val += (Math.min(r.state.goals[i].got, g.n) - Math.min(g.got, g.n)) * (g.t === 'make' ? 40 : 10); });
  return val;
}
function playerMove(st, rand, skill) {
  var ms = E.findMoves(st);
  if (!ms.length) return null;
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

module.exports = { SKILL: SKILL, optsFor: optsFor, looks: looks, playerMove: playerMove, playOut: playOut };
