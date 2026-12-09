#!/usr/bin/env node
/*
 * Rules tests for engine.js. Run:  node blockfall/tools/test_engine.js
 */
'use strict';
var E = require('../engine.js');

var failures = 0;
function check(name, got, want) {
  var ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) failures++;
  console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : '  got ' + JSON.stringify(got) + ', want ' + JSON.stringify(want)));
}

// Small seeded random number generator, so runs are repeatable.
function seeded(seed) {
  return function () {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

// A game whose current piece is `t` (and next piece `next`), on an empty board.
function gameWith(t, next) {
  var g = E.create({ rand: seeded(1) });
  g.cur = { t: t, r: 0, x: t === 'O' ? 4 : 3, y: 1 };
  g.lowest = 1;
  g.next = next || 'T';
  return g;
}

function cells(s) {
  return E.pieceCells(s.cur).map(function (c) { return c.join(','); }).sort();
}

// Drop the current piece straight down and let it lock.
function drop(s, rand) {
  s.cur.y = E.ghostY(s);
  return E.tick(s, E.LOCK_MS, rand || seeded(3));
}

function fillRow(s, row, holeFrom, holeTo) {
  for (var c = 0; c < E.COLS; c++) s.board[row][c] = (c >= holeFrom && c <= holeTo) ? 0 : 'Z0';
}

// ---------- Shapes ----------

E.TYPES.forEach(function (t) {
  var rots = E.CELLS[t];
  check(t + ' has 4 cells in every rotation', rots.map(function (r) { return r.length; }), [4, 4, 4, 4]);
});
check('T turned clockwise points right', E.CELLS.T[1].map(String).sort(), ['1,0', '1,1', '1,2', '2,1']);

// ---------- Spawning ----------

var s = E.create({ rand: seeded(7) });
check('new game: one piece in play and one next', [!!s.cur, E.TYPES.indexOf(s.next) >= 0], [true, true]);
check('starts at score 0, level 1', [s.score, s.lines, E.level(s)], [0, 0, 1]);

var g = gameWith('T');
check('T sits with its flat side in the top row of the well', cells(g), ['3,2', '4,1', '4,2', '5,2']);
g = gameWith('I');
check('I lies in the top row of the well, middle columns', cells(g), ['3,2', '4,2', '5,2', '6,2']);
g = gameWith('O');
check('O is in the middle two columns', cells(g), ['4,1', '4,2', '5,1', '5,2']);

// ---------- Moving and turning ----------

g = gameWith('T');
var moves = 0;
while (E.move(g, -1)) moves++;
check('T moves left 3 columns to the wall', moves, 3);
moves = 0;
while (E.move(g, 1)) moves++;
check('...and 7 to the right wall', moves, 7);

g = gameWith('T');
check('T turns clockwise', [E.rotate(g, 1), g.cur.r], [true, 1]);
check('...and back counter-clockwise', [E.rotate(g, -1), g.cur.r], [true, 0]);
check('counter-clockwise from the start', [E.rotate(g, -1), g.cur.r], [true, 3]);
g = gameWith('O');
check('O does not turn', E.rotate(g, 1), false);

// Wall kick: a vertical I against the left wall turns by stepping right.
g = gameWith('I');
E.rotate(g, 1); // vertical, column 5
while (E.move(g, -1)) { /* to the wall */ }
check('vertical I at the left wall', cells(g).map(function (c) { return c.split(',')[0]; }), ['0', '0', '0', '0']);
check('turning it at the wall kicks it into the well', E.rotate(g, 1), true);
check('...lying flat from column 0', cells(g).map(function (c) { return +c.split(',')[0]; }).sort(), [0, 1, 2, 3]);

// A turn with no room anywhere fails and leaves the piece alone.
g = gameWith('I');
for (var r = 0; r < E.ROWS; r++) fillRow(g, r, r === 2 ? 3 : -1, r === 2 ? 6 : -1); // full except the I itself
var before = JSON.stringify(g.cur);
check('a turn with no room fails', E.rotate(g, 1), false);
check('...and leaves the piece as it was', JSON.stringify(g.cur), before);

// A turn blocked where it is steps sideways (second kick: one column left).
g = gameWith('T');
g.cur = { t: 'T', r: 0, x: 7, y: 10 };
g.board[12][8] = 'Z0';
check('a blocked turn kicks one column over', E.rotate(g, 1), true);
check('...to the first spot that fits', cells(g), ['7,10', '7,11', '7,12', '8,11']);

// ---------- Gravity and dragging down ----------

g = gameWith('T');
E.tick(g, 999);
check('nothing falls in the first 999 ms', g.cur.y, 1);
E.tick(g, 1);
check('one row a second at level 1', g.cur.y, 2);
E.tick(g, 600);
check('moving down a row', [E.moveDown(g), g.cur.y], [true, 3]);
check('...scores a point', g.score, 1);
E.tick(g, 999);
check('...and the next row waits a full second', g.cur.y, 3);
g.cur.y = E.ghostY(g);
var sc = g.score;
check('it cannot go below the floor', [E.moveDown(g), g.score], [false, sc]);

check('level 1 falls a row a second', Math.round(E.gravityMs(1)), 1000);
check('rows per second: 1, 3, 5, ... +2 a level, up to 40',
  [1, 2, 3, 4, 5, 10, 20, 21, 22, 60].map(E.rowsPerSecond), [1, 3, 5, 7, 9, 19, 39, 40, 40, 40]);
check('...which sets the fall time per row', [E.gravityMs(1), E.gravityMs(2), E.gravityMs(21)].map(Math.round), [1000, 333, 25]);
check('each level is faster up to 21, then it stays at top speed', [2, 5, 21, 22, 50].map(function (l) { return E.gravityMs(l) < E.gravityMs(l - 1); }), [true, true, true, false, false]);

// ---------- Locking ----------

g = gameWith('T');
g.cur.y = E.ghostY(g);
check('landed T rests on the floor', Math.max.apply(null, E.pieceCells(g.cur).map(function (c) { return c[1]; })), 21);
E.tick(g, 499);
check('a landed piece waits before locking', !!g.cur && g.pieces === 0, true);
E.move(g, 1);
E.tick(g, 499);
check('sliding it restarts the wait', g.pieces, 0);
var ev = E.tick(g, 1);
check('then it locks and the next piece comes in', [g.pieces, ev], [1, ['lock', 'spawn']]);
check('locked cells stay in the well', g.board[21].filter(Boolean).length, 3);

g = gameWith('T');
g.cur.y = E.ghostY(g);
for (var i = 0; i < 30; i++) { E.rotate(g, 1); E.tick(g, 100); }
check('the wait can only be restarted 15 times', g.pieces, 1);

// ---------- Clearing lines and scoring ----------

g = gameWith('I');
fillRow(g, 21, 3, 6);
ev = drop(g);
check('a full row flashes before it clears', [ev, !!g.clearing, g.clearing.rows], [['lock'], true, [21]]);
ev = E.tick(g, E.CLEAR_MS);
check('then it clears', [ev, g.lines, g.score], [['clear', 'spawn'], 1, 100]);
check('the well is empty again', g.board.every(function (row) { return row.every(function (v) { return !v; }); }), true);

function clearN(n, lines) {
  var x = gameWith('I');
  x.lines = lines || 0;
  E.rotate(x, 1);                 // vertical
  for (var row = 21; row > 21 - n; row--) fillRow(x, row, 5, 5);
  drop(x); E.tick(x, E.CLEAR_MS);
  return x;
}
check('2 lines score 300', clearN(2).score, 300);
check('3 lines score 500', clearN(3).score, 500);
check('4 lines score 800', clearN(4).score, 800);
check('points are times the level', clearN(4, 10).score, 1600);
check('a level every 10 lines', [E.level(clearN(1, 8)), E.level(clearN(1, 9))], [1, 2]);

g = gameWith('O');
fillRow(g, 21, 4, 5);
fillRow(g, 19, 0, 9); // empty row in between stays
g.board[19][0] = 'Z0';
g.board[20] = g.board[21].slice(); g.board[20][4] = 0; g.board[20][5] = 0;
drop(g); E.tick(g, E.CLEAR_MS);
check('rows above a clear move down', [g.lines, g.board[21][0]], [2, 'Z0']);

// ---------- Joined cells ----------

g = gameWith('T');
drop(g);
check('a locked T remembers which cells are joined',
  [g.board[20][4], g.board[21][3], g.board[21][4], g.board[21][5]], ['T4', 'T2', 'T11', 'T8']);

// Clearing the bottom row of a vertical I cuts the I's link into it.
g = gameWith('I');
E.rotate(g, 1);
fillRow(g, 21, 5, 5);
drop(g); E.tick(g, E.CLEAR_MS);
// The I's top three cells are left, one row lower: top joined down, middle both ways, bottom up only.
check('a clear cuts links into the cleared row', [g.board[19][5], g.board[20][5], g.board[21][5]], ['I4', 'I5', 'I1']);

g = gameWith('I');
E.rotate(g, 1);
fillRow(g, 20, 5, 5);
drop(g); E.tick(g, E.CLEAR_MS);
// Clearing the I's third cell splits it: a joined pair above, a lone cell below.
check('...from above and below', [g.board[19][5], g.board[20][5], g.board[21][5]], ['I4', 'I1', 'I0']);

// ---------- Game over ----------

g = gameWith('T', 'O');
for (r = 2; r < E.ROWS; r++) fillRow(g, r, 0, 0); // only column 0 open: no full rows
g.cur = { t: 'T', r: 0, x: 3, y: 0 };
ev = drop(g);
check('a piece locked entirely above the well ends the game', [g.over, ev], [true, ['lock', 'over']]);
check('nothing moves after game over', [E.move(g, 1), E.rotate(g, 1), E.tick(g, 5000)], [false, false, []]);

g = gameWith('T', 'O');
g.board[1][4] = 'Z0'; // above the well, where the O would appear
ev = drop(g);
check('the game ends when the next piece has no room', [g.over, ev], [true, ['lock', 'over']]);

// ---------- Randomizer ----------

var rand = seeded(42);
var counts = {}, last = {}, longest = 0, repeats = 0, prev = null, N = 200000;
E.TYPES.forEach(function (t) { counts[t] = 0; last[t] = 0; });
var s2 = E.create({ rand: rand });
for (i = 0; i < N; i++) {
  // Draw by spawning: lock the current piece out of the way each time.
  var t = s2.next;
  s2.board.forEach(function (row) { for (var c = 0; c < E.COLS; c++) row[c] = 0; });
  s2.cur = { t: 'O', r: 0, x: 4, y: 20 };
  s2.lock = E.LOCK_MS;
  E.tick(s2, 1, rand);
  counts[t]++;
  if (i - last[t] > longest && i > 50) longest = i - last[t];
  last[t] = i;
  if (t === prev) repeats++;
  prev = t;
}
var even = E.TYPES.every(function (t2) { return Math.abs(counts[t2] / N - 1 / 7) < 0.005; });
check('every piece comes up equally often in the long run', even, true);
check('the same piece twice in a row happens, but rarely', repeats > 0 && repeats / N < 0.015, true);
check('no piece is away for more than 25 pieces', longest <= 25, true);
console.log('     (repeats ' + (100 * repeats / N).toFixed(2) + '%, longest wait ' + longest + ')');

// ---------- Saving ----------

g = gameWith('T');
E.tick(g, 1500); E.move(g, -1);
var copy = E.restore(JSON.parse(JSON.stringify(g)));
check('a saved game restores', [copy.cur, copy.next, copy.score], [g.cur, g.next, g.score]);
g = gameWith('I');
fillRow(g, 21, 3, 6);
drop(g);
copy = E.restore(JSON.parse(JSON.stringify(g)));
check('a save taken mid-clear finishes the clear', [!!copy.clearing, E.tick(copy, E.CLEAR_MS), copy.lines], [true, ['clear', 'spawn'], 1]);
check('junk is refused', [E.restore(null), E.restore({}), E.restore({ board: 'x' })], [null, null, null]);
var bad = JSON.parse(JSON.stringify(gameWith('T')));
bad.cur.x = 9;
check('a piece outside the well is refused', E.restore(bad), null);
bad = JSON.parse(JSON.stringify(gameWith('T')));
bad.board[5][5] = 'T';
check('an unknown cell is refused', E.restore(bad), null);

console.log(failures ? failures + ' failed' : 'all passed');
process.exit(failures ? 1 : 0);
