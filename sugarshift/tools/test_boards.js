#!/usr/bin/env node
/*
 * Checks Clear-out's monthly boards (boards.js): 24 months x 30, and Daily boards (dailies.js), each with the right number
 * of kinds of sweets, no repeats, and each still cleared to 0 by its saved solution
 * (tools/boards-solutions.json). Fails if a change to the rules or the board maker breaks a
 * board; then run make_boards.js again.  Run:  node sugarshift/tools/test_boards.js
 */
'use strict';
var E = require('../engine.js'), B = require('../boards.js'), S = require('./solver.js');
var sols = require('./boards-solutions.json');
var fails = 0;
function check(name, ok) { if (!ok) { fails++; console.log('FAIL ' + name); } }

check('24 months', B.list.length === 24);
var seen = {}, n = 0;
B.list.forEach(function (month, m) {
  check('month ' + m + ' has 30 boards', month.length === B.per * B.kinds.length);
  month.forEach(function (seed, i) {
    check('board ' + seed + ' is not repeated', !seen[seed]); seen[seed] = true;
    var kinds = B.kinds[Math.floor(i / B.per)];
    var st = E.newGame({ mode: 'clear', moves: 0, kinds: kinds, seed: seed, refill: false });
    check('board ' + seed + ' has ' + kinds + ' kinds', st.kindSet.length === kinds);
    var code = sols[seed] || '', path = [];
    for (var j = 0; j < code.length; j += 2) { var v = parseInt(code.substr(j, 2), 16), a = v >> 1; path.push({ a: a, b: v & 1 ? a + st.w : a + 1 }); }
    check('month ' + m + ' board ' + (i + 1) + ' (seed ' + seed + ') clears to 0', path.length > 0 && S.replay(st, path) === 0);
    n++;
  });
});
// The Daily boards (dailies.js): 730 days x 4, 5 and 6 kinds, each cleared by its saved solution
var D = require('../dailies.js'), dsols = require('./dailies-solutions.json');
check('730 days', D.list.length === 730);
D.list.forEach(function (day, d) {
  day.forEach(function (seed, i) {
    check('daily board ' + seed + ' is not repeated', !seen[seed]); seen[seed] = true;
    var kinds = D.kinds[i], st = E.newGame({ mode: 'clear', moves: 0, kinds: kinds, seed: seed, refill: false });
    check('daily board ' + seed + ' has ' + kinds + ' kinds', st.kindSet.length === kinds);
    var code = dsols[seed] || '', path = [];
    for (var j = 0; j < code.length; j += 2) { var v = parseInt(code.substr(j, 2), 16), a = v >> 1; path.push({ a: a, b: v & 1 ? a + st.w : a + 1 }); }
    check('day ' + d + ' (' + kinds + ' kinds, seed ' + seed + ') clears to 0', path.length > 0 && S.replay(st, path) === 0);
    n++;
  });
});
console.log(fails ? fails + ' failed' : 'all passed (' + n + ' boards each cleared to 0)');
process.exit(fails ? 1 : 0);
