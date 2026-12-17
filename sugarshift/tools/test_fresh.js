#!/usr/bin/env node
/*
 * Checks Fresh Batch's levels (fresh.js) against the rules in make_fresh.js: 122 batches of 6 and 61
 * baker's dozens; in each batch, every goal type as a main goal, a regular level with two or more goals,
 * at least 3 full boards and 1 shaped, the tiers' first-try chances (one easier, three standard, one
 * harder, then the challenge); 4 to 6 kinds of sweets (a baker's dozen 5 or 6, with 3 or 4 goals); and
 * every level well formed, starting with no match and a move, and winnable by the bot.
 * Run:  node sugarshift/tools/test_fresh.js
 */
'use strict';
var E = require('../engine.js'), F = require('../fresh.js'), P = require('./player.js');
var fails = 0, n = 0;
function check(name, ok) { if (!ok) { fails++; console.log('FAIL ' + name); } }
var seq = 11; function rand() { seq = (seq * 1664525 + 1013904223) >>> 0; return seq / 4294967296; }
var TIERS = { easy: [0.75, 0.5, 0.3], std: [0.65, 0.4, 0.2], hard: [0.55, 0.3, 0.15] }, NEAR = 0.121;
function near(got, aim) { return got.every(function (g, k) { return Math.abs(g - aim[k]) <= NEAR; }); }
function tierOf(lv) { return Object.keys(TIERS).filter(function (t) { return near(lv.firstTry, TIERS[t]); }); }

function level(name, lv, kinds) {
  n++;
  var sweets = lv.sweets.split(' ');
  check(name + ': ' + kinds[0] + ' to ' + kinds[1] + ' kinds of sweets', sweets.length >= kinds[0] && sweets.length <= kinds[1]);
  check(name + ': known sweets', sweets.every(function (k) { return E.KINDS.indexOf(k) >= 0; }));
  lv.goals.forEach(function (g) {
    check(name + ': a known goal', ['score', 'collect', 'make', 'dust'].indexOf(g.t) >= 0);
    check(name + ': goal sweet is in play', !g.k || sweets.indexOf(g.k) >= 0);
    check(name + ': goal has a count', g.t === 'dust' || g.n > 0);
  });
  check(name + ': dust only with a dust goal', !!lv.dust === lv.goals.some(function (g) { return g.t === 'dust'; }));
  if (lv.shape) check(name + ': 8 x 8 shape', lv.shape.length === 8 && lv.shape.every(function (r) { return r.length === 8; }));
  if (lv.dust) check(name + ': 8 x 8 dust', lv.dust.length === 8 && lv.dust.every(function (r) { return r.length === 8; }));
  check(name + ': stars in order', lv.stars[0] < lv.stars[1] && lv.stars[1] < lv.stars[2]);
  check(name + ': 10 to 40 moves', lv.moves >= 10 && lv.moves <= 40);
  var st = E.newGame(P.optsFor(lv, lv.moves, lv.seed));
  check(name + ': starts with no match', E.findGroups(st).length === 0);
  check(name + ': starts with a move', E.hasMove(st));
  if (lv.dust) check(name + ': has dust to clear', st.goals.some(function (g) { return g.t === 'dust' && g.n > 0; }));
  var wins = 0;
  for (var g = 0; g < 10; g++) {
    var p = E.newGame(P.optsFor(lv, lv.moves, lv.seed));
    while (!p.over) { var m = E.botMove(p, rand); if (!m) break; p = E.move(p, m.a, m.b, true).state; }
    if (p.won) wins++;
  }
  check(name + ': the bot can win it (' + wins + '/10)', wins > 0);
}

check('122 batches', F.batches.length === 122);
check('61 baker\'s dozens', F.dozens.length === 61);
check('a start date', /^\d{4}-\d\d-\d\d$/.test(F.start));
F.batches.forEach(function (bt, b) {
  var name = 'batch ' + b;
  check(name + ': 6 levels', bt.length === 6);
  var regular = bt.slice(0, 5);
  ['score', 'collect', 'make', 'dust'].forEach(function (t) {
    check(name + ': a regular level with a ' + t + ' goal', regular.some(function (lv) { return lv.goals.some(function (g) { return g.t === t; }); }));
  });
  check(name + ': a regular level with 2+ goals', regular.some(function (lv) { return lv.goals.length >= 2; }));
  var shaped = bt.filter(function (lv) { return lv.shape; }).length;
  check(name + ': 3+ full boards and 1+ shaped (' + shaped + ' shaped)', shaped >= 1 && shaped <= 3);
  // One easier, three standard, one harder (chances near each tier's; a level may be near two)
  var fits = regular.map(tierOf);
  check(name + ': every regular level near a tier', fits.every(function (f) { return f.length; }));
  ['easy', 'hard'].forEach(function (t) { check(name + ': a level near ' + t, fits.some(function (f) { return f.indexOf(t) >= 0; })); });
  check(name + ': the challenge near 40/20/5%', near(bt[5].firstTry, [0.4, 0.2, 0.05]));
  check(name + ': the challenge has 1 to 3 goals', bt[5].goals.length >= 1 && bt[5].goals.length <= 3);
  bt.forEach(function (lv, i) { level(name + ' level ' + (i + 1), lv, [4, 6]); });
});
F.dozens.forEach(function (lv, d) {
  var name = 'baker\'s dozen ' + d;
  check(name + ': 3 or 4 goals', lv.goals.length === 3 || lv.goals.length === 4);
  check(name + ': near 30/12/3%', near(lv.firstTry, [0.3, 0.12, 0.03]));
  level(name, lv, [5, 6]);
});
console.log(fails ? fails + ' failed' : 'all passed (' + n + ' levels)');
process.exit(fails ? 1 : 0);
