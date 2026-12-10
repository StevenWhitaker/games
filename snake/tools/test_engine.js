#!/usr/bin/env node
/*
 * Rules tests for engine.js. Run:  node snake/tools/test_engine.js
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

// A game with the given snake (head first), facing `dir`, food at `food`.
function gameWith(snake, dir, food) {
  var g = E.create({ rand: seeded(1) });
  g.snake = snake;
  g.dir = dir;
  g.food = food;
  return g;
}
function onSnake(g, c) { return g.snake.some(function (s) { return s[0] === c[0] && s[1] === c[1]; }); }

// ----- a new game -----
var g = E.create({ speed: 'fast', color: 'blue', rand: seeded(2) });
check('board is 15 x 20', [E.COLS, E.ROWS, E.MAX_LENGTH], [15, 20, 300]);
check('starts 3 long, facing up, waiting', [g.snake.length, g.dir, g.started], [3, 'up', false]);
check('keeps the speed and color', [g.speed, g.color], ['fast', 'blue']);
check('an unknown speed means normal', E.create({ speed: 'warp' }).speed, 'normal');
check('food is on the board, off the snake', !!g.food && !onSnake(g, g.food), true);
check('score is the length', E.score(g), 3);
check('waiting: time passes, nothing moves', (E.tick(g, 5000), [g.snake[0], g.moves]), [[7, 12], 0]);

// ----- starting -----
check('swiping back into the neck does not start it', [E.turn(g, 'down'), g.started], [false, false]);
check('a sideways swipe starts it', [E.turn(g, 'left'), g.started], [true, true]);
E.tick(g, 1);
check('...and it moves that way at once', [g.snake[0], g.dir, g.moves], [[6, 12], 'left', 1]);
E.tick(g, E.SPEEDS.fast - 2);
check('the next move waits a full step', g.moves, 1);
E.tick(g, 1);
check('...then comes', [g.snake[0], g.moves], [[5, 12], 2]);
check('the body follows', g.snake, [[5, 12], [6, 12], [7, 12]]);

var h = E.create({ rand: seeded(3) });
E.turn(h, 'up');
E.tick(h, 1);
check('swiping the way it faces starts it straight on', h.snake[0], [7, 11]);

// ----- turning -----
g = gameWith([[5, 5], [5, 6], [5, 7]], 'up', [0, 0]);
g.started = true;
check('turning the way it already goes is ignored', E.turn(g, 'up'), false);
check('turning straight back is ignored', E.turn(g, 'down'), false);
check('a quarter turn is queued', [E.turn(g, 'left'), g.queue], [true, ['left']]);
check('a second turn queues after it (a quick U-turn)', [E.turn(g, 'down'), g.queue], [true, ['left', 'down']]);
check('a third waits no more', [E.turn(g, 'right'), g.queue], [false, ['left', 'down']]);
E.tick(g, E.SPEEDS.normal);
E.tick(g, E.SPEEDS.normal);
check('the queued turns happen one move each', [g.snake[0], g.snake[1], g.dir], [[4, 6], [4, 5], 'down']);
g.queue = ['left'];
check('turns are checked against the last queued one', E.turn(g, 'right'), false);

// ----- eating -----
g = gameWith([[5, 5], [5, 6], [5, 7]], 'up', [5, 4]);
check('moving onto the apple eats it', E.step(g), 'eat');
check('...growing by one (the tail stays)', g.snake, [[5, 4], [5, 5], [5, 6], [5, 7]]);
check('...and new food appears off the snake', !!g.food && !onSnake(g, g.food), true);

// ----- crashing -----
g = gameWith([[0, 3], [1, 3], [2, 3]], 'left', [9, 9]);
check('into a wall', [E.step(g), g.over, g.won, g.crash], ['over', true, false, { x: -1, y: 3, what: 'wall' }]);
check('the snake stays where it was', g.snake[0], [0, 3]);
check('no moves after a crash', (g.started = true, E.tick(g, 1000)), []);
g = gameWith([[14, 19], [13, 19], [12, 19]], 'right', [0, 0]);
check('into the bottom-right walls', E.step(g), 'over');
g = gameWith([[5, 19], [5, 18]], 'down', [0, 0]);
check('off the bottom', E.step(g), 'over');

// A 2x3 loop: the head (2,5) beside its own body.
g = gameWith([[2, 5], [3, 5], [3, 6], [2, 6], [1, 6], [1, 5]], 'left', [9, 9]);
g.queue = ['down'];
check('into its own body', [E.step(g), g.crash && g.crash.what], ['over', 'self']);

// Following its own tail: the tail moves out of the way in time.
g = gameWith([[1, 1], [2, 1], [2, 2], [1, 2]], 'left', [9, 9]);
g.queue = ['down'];
check('moving into the cell the tail is leaving is fine', [E.step(g), g.snake[0]], ['move', [1, 2]]);
// ...but not when the snake grows on that move (the tail stays).
// (Food can't really be under the tail; this checks the tail counts as solid then.)
g = gameWith([[1, 1], [2, 1], [2, 2], [1, 2]], 'left', [1, 2]);
g.queue = ['down'];
check('...the tail stays solid if it would grow', E.step(g), 'over');

// ----- filling the board -----
// A snake that zigzags over every row, all but the last cell, which has the apple.
var path = [];
for (var y = 0; y < E.ROWS; y++) {
  for (var i = 0; i < E.COLS; i++) path.push([y % 2 ? E.COLS - 1 - i : i, y]);
}
var last = path.pop();
var almost = path.slice().reverse();
var wdir = last[0] > almost[0][0] ? 'right' : 'left';
g = gameWith(almost, wdir, last);
check('a snake one short of full', g.snake.length, E.MAX_LENGTH - 1);
check('placeFood finds the only empty cell', E.placeFood(g), last);
check('eating the last apple wins', [E.step(g), g.over, g.won, g.food, E.score(g)], ['win', true, true, null, 300]);

// ----- food is spread over all the empty cells -----
var counts = {};
g = gameWith([[0, 0], [1, 0], [2, 0]], 'left', null);
g.rand = seeded(7);
for (var n = 0; n < 6000; n++) {
  var f = E.placeFood(g);
  counts[f] = (counts[f] || 0) + 1;
}
check('food lands on every empty cell, never the snake', [Object.keys(counts).length, !!counts['0,0'] || !!counts['1,0']], [E.MAX_LENGTH - 3, false]);

// ----- tick returns events -----
g = gameWith([[5, 5], [5, 6], [5, 7]], 'up', [5, 3]);
g.started = true;
var evs = E.tick(g, E.SPEEDS.normal * 3);
check('tick moves once per step and reports eating', [evs, g.moves, g.snake.length], [['eat'], 3, 4]);

// ----- save and restore -----
g = E.create({ speed: 'slow', color: 'pink', rand: seeded(4) });
E.turn(g, 'right');
E.tick(g, 1);
var back = E.restore(JSON.parse(JSON.stringify(g)));
check('restore keeps the game', [back.speed, back.color, back.snake, back.dir, back.food, back.moves],
  [g.speed, g.color, g.snake, g.dir, g.food, g.moves]);
check('...and carries on the way it was going', [back.started, back.queue, back.acc], [true, [], 0]);
var fresh = E.restore(JSON.parse(JSON.stringify(E.create({ rand: seeded(5) }))));
check('a restored game that never moved still waits for a swipe', fresh.started, false);
check('restore: junk', [E.restore(null), E.restore('x'), E.restore({})], [null, null, null]);
var bad = JSON.parse(JSON.stringify(g));
bad.snake = [[0, 0], [2, 0]];
check('restore: a broken snake', E.restore(bad), null);
bad = JSON.parse(JSON.stringify(g));
bad.snake = [[0, 0], [0, -1]];
check('restore: a snake off the board', E.restore(bad), null);
bad = JSON.parse(JSON.stringify(g));
bad.food = g.snake[1];
check('restore: food under the snake', E.restore(bad), null);
bad = JSON.parse(JSON.stringify(g));
bad.speed = 'warp';
check('restore: unknown speed', E.restore(bad), null);

console.log(failures ? '\n' + failures + ' FAILED' : '\nall passed');
process.exit(failures ? 1 : 0);
