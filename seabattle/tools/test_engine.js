#!/usr/bin/env node
/*
 * Rules and computer-opponent tests. Run:  node seabattle/tools/test_engine.js
 */
'use strict';
var path = require('path');
var E = require(path.join(__dirname, '..', 'engine.js'));

var failures = 0;
function check(name, got, want) {
  var ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) failures++;
  console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : '  got ' + JSON.stringify(got) + ', want ' + JSON.stringify(want)));
}
function sq(r, c) { return r * 10 + c; }

var seq = 1;
function fakeRand() { seq = (seq * 9301 + 49297) % 233280; return seq / 233280; }

// ----- The fleet -----
check('five ships, 17 squares', [E.FLEET.length, E.FLEET.reduce(function (a, f) { return a + f.len; }, 0)], [5, 17]);
check('ship squares across', E.shipCells({ r: 2, c: 3, h: true }, 3), [23, 24, 25]);
check('ship squares down', E.shipCells({ r: 2, c: 3, h: false }, 3), [23, 33, 43]);
check('fits at the right edge', E.inBounds({ r: 0, c: 5, h: true }, 5), true);
check('off the right edge', E.inBounds({ r: 0, c: 6, h: true }, 5), false);
check('off the bottom', E.inBounds({ r: 8, c: 0, h: false }, 3), false);
check('no half squares', E.inBounds({ r: 0.5, c: 0, h: true }, 2), false);
check('no missing direction', E.inBounds({ r: 0, c: 0 }, 2), false);

// Rows 0-4, all lying across from the left edge: touching, which is allowed.
var stacked = [{ r: 0, c: 0, h: true }, { r: 1, c: 0, h: true }, { r: 2, c: 0, h: true }, { r: 3, c: 0, h: true }, { r: 4, c: 0, h: true }];
check('ships may touch', E.isFleet(stacked), true);
var overlap = E.copyFleet(stacked);
overlap[4] = { r: 0, c: 3, h: false };
check('ships may not overlap', E.isFleet(overlap), false);
check('canPlace ignores the ship itself', E.canPlace(stacked, 0, { r: 0, c: 1, h: true }), true);
check('canPlace sees the others', E.canPlace(stacked, 0, { r: 0, c: 1, h: false }), false);
check('a short fleet is no fleet', E.isFleet(stacked.slice(0, 4)), false);

var allOk = true, across = 0;
for (var i = 0; i < 300; i++) {
  var f = E.randomFleet(fakeRand);
  if (!E.isFleet(f)) allOk = false;
  f.forEach(function (s) { if (s.h) across++; });
}
check('random fleets are valid', allOk, true);
check('...lying both ways', across > 600 && across < 900, true);

// ----- Shots -----
check('shots: squares, no repeats', [E.isShots([1, 2, 99]), E.isShots([1, 1]), E.isShots([100]), E.isShots([1.5])], [true, false, false, false]);

var res = E.results(stacked, [0, 1, 50, 40, 41]);
check('hits and misses', [res.marks[0], res.marks[1], res.marks[50], res.marks[2], res.hits], [2, 2, 1, 0, 4]);
check('the patrol boat sank', res.sunk, [false, false, false, false, true]);
check('not over yet', res.over, false);

check('a miss', E.fire(stacked, [], 55), { hit: false, sunk: -1, over: false });
check('a hit', E.fire(stacked, [], 20), { hit: true, sunk: -1, over: false });
check('a sinking', E.fire(stacked, [40], 41), { hit: true, sunk: 4, over: false });
var allButOne = [];
stacked.forEach(function (s, k) { allButOne = allButOne.concat(E.shipCells(s, E.FLEET[k].len)); });
var lastOne = allButOne.pop();
check('the last ship', E.fire(stacked, allButOne, lastOne), { hit: true, sunk: 4, over: true });

// ----- What the computer knows -----
var v = E.view(stacked, [0, 1, 50, 40, 41]);
check('view: live hits, a miss, a sunk ship', [v.state[0], v.state[50], v.state[40], v.state[41], v.state[2]], [2, 1, 3, 3, 0]);
check('view: ships left', v.left, [5, 4, 3, 3]);

// ----- The computer -----
['easy', 'medium', 'hard'].forEach(function (level) {
  var fleet = E.randomFleet(fakeRand), shots = [], legal = true;
  while (!E.results(fleet, shots).over && shots.length < 100) {
    var q = E.chooseShot(fleet, shots, level, fakeRand);
    if (!E.isSquare(q) || shots.indexOf(q) >= 0) legal = false;
    shots.push(q);
  }
  check(level + ': only new squares, and it finishes', [legal, E.results(fleet, shots).over], [true, true]);
});

// Medium and Hard chase a hit: the next shot is next to it.
var lone = [{ r: 0, c: 0, h: true }, { r: 9, c: 0, h: true }, { r: 9, c: 5, h: true }, { r: 0, c: 7, h: true }, { r: 5, c: 4, h: true }];
check('test fleet is valid', E.isFleet(lone), true);
['medium', 'hard'].forEach(function (level) {
  var next = E.chooseShot(lone, [sq(5, 4)], level, fakeRand);
  check(level + ': fires next to a hit', [sq(4, 4), sq(6, 4), sq(5, 3), sq(5, 5)].indexOf(next) >= 0, true);
});
// Two hits in a line: Medium fires at one of its ends.
var two = E.chooseShot(lone, [sq(9, 1), sq(9, 2)], 'medium', fakeRand);
check('medium: follows a line of hits', [sq(9, 0), sq(9, 3)].indexOf(two) >= 0, true);
// Hard after two hits across: keeps going across, not up or down.
var hardTwo = E.chooseShot(lone, [sq(9, 6), sq(9, 7)], 'hard', fakeRand);
check('hard: follows a line of hits', [sq(9, 5), sq(9, 8)].indexOf(hardTwo) >= 0, true);
// No peeking: with nothing found, Hard's first shot doesn't depend on where the ships are.
var a = E.chooseShot(lone, [], 'hard', function () { return 0; });
var b = E.chooseShot(stacked, [], 'hard', function () { return 0; });
check("hard doesn't peek", a, b);

console.log(failures ? failures + ' FAILED' : 'all passed');
process.exit(failures ? 1 : 0);
