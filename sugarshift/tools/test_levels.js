#!/usr/bin/env node
/*
 * Checks the Sweet Tooth levels (levels.js): well formed, starting boards with no match and
 * at least one move, teach moves that work, star thresholds in order, Trail ids that exist,
 * and that the bot can win each level. Run:  node sugarshift/tools/test_levels.js
 */
'use strict';
var E = require('../engine.js'), L = require('../levels.js');
var fails = 0, n = 0, ids = {};
function check(name, ok) { if (!ok) { fails++; console.log('FAIL ' + name); } }
function kindIdx(k) { return E.KINDS.indexOf(k); }
function game(lv) {
  return E.newGame({ mode: 'level', moves: lv.moves, seed: lv.seed, rows: lv.shape, dustRows: lv.dust, specials: lv.specials, place: lv.place,
    start: lv.start, boost: lv.boost, dustPoints: lv.dustPoints,
    kindSet: lv.sweets.split(' ').map(kindIdx).sort(function (a, b) { return a - b; }),
    goals: lv.goals.map(function (g) { return { t: g.t, n: g.n, k: g.k ? kindIdx(g.k) : undefined, s: g.s }; }) });
}
var seq = 7; function rand() { seq = (seq * 1664525 + 1013904223) >>> 0; return seq / 4294967296; }

L.stages.forEach(function (stg, s) {
  check(stg.name + ' has 5 levels', stg.levels.length === 5);
  stg.levels.forEach(function (lv) {
    n++;
    var name = (n) + ' ' + lv.id;
    check(name + ': unique id', !ids[lv.id]); ids[lv.id] = true;
    var sweets = lv.sweets.split(' ');
    check(name + ': known sweets', sweets.every(function (k) { return kindIdx(k) >= 0; }));
    lv.goals.forEach(function (g) {
      check(name + ': goal sweet is in play', !g.k || sweets.indexOf(g.k) >= 0);
      check(name + ': goal has a count', g.t === 'dust' || g.n > 0);
    });
    if (lv.shape) check(name + ': 8 x 8 shape', lv.shape.length === 8 && lv.shape.every(function (r) { return r.length === 8; }));
    if (lv.dust) check(name + ': 8 x 8 dust', lv.dust.length === 8 && lv.dust.every(function (r) { return r.length === 8; }));
    check(name + ': stars in order', lv.stars[0] < lv.stars[1] && lv.stars[1] < lv.stars[2]);
    var st = game(lv);
    check(name + ': starts with no match', E.findGroups(st).length === 0);
    check(name + ': starts with a move', E.hasMove(st));
    if (lv.goals.some(function (g) { return g.t === 'dust'; })) check(name + ': has dust to clear', st.goals.some(function (g) { return g.t === 'dust' && g.n > 0; }));
    if (lv.teachMove) {
      var r = E.move(st, lv.teachMove.a, lv.teachMove.b);
      check(name + ': teach move works', !!r);
    }
    var wins = 0;
    for (var g = 0; g < 20; g++) {
      var p = game(lv);
      while (!p.over) { var m = E.botMove(p, rand); if (!m) break; p = E.move(p, m.a, m.b, true).state; }
      if (p.won) wins++;
      if (p.won && E.starsFor(p, lv.stars) < 1) check(name + ': a win earns a star', false);
    }
    check(name + ': the bot can win it (' + wins + '/20)', wins > 0);
  });
});
L.trail.forEach(function (id) { check('Trail level ' + id + ' exists', !!ids[id]); });
console.log(fails ? fails + ' failed' : 'all passed (' + n + ' levels)');
process.exit(fails ? 1 : 0);
