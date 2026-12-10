/*
 * Snake rules: the board, turning, moving, eating, growing and crashing.
 * No drawing or input here.
 * Works in the browser (window.SNEngine) and in Node (require) for the tests.
 */
(function (root) {
  'use strict';

  var COLS = 15, ROWS = 20;
  var MAX_LENGTH = COLS * ROWS;   // a snake this long fills the whole board
  var START_LEN = 3;
  var MAX_QUEUE = 2;              // turns that can wait for the next moves
  var SPEEDS = { slow: 300, normal: 125, fast: 50 }; // ms per move
  var DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  var OPPOSITE = { up: 'down', down: 'up', left: 'right', right: 'left' };

  // A new game: the snake sits in the middle, lower half, facing up, and waits
  // for the first swipe. opts: { speed, color, rand }.
  function create(opts) {
    opts = opts || {};
    var x = Math.floor(COLS / 2), y = Math.floor(ROWS * 0.6);
    var snake = [];
    for (var i = 0; i < START_LEN; i++) snake.push([x, y + i]);
    var s = {
      speed: SPEEDS[opts.speed] ? opts.speed : 'normal',
      color: opts.color || null,
      snake: snake,        // cells [x, y], head first
      dir: 'up',           // the way the snake last moved (the head faces this way)
      queue: [],           // turns waiting for the next moves
      food: null,
      acc: 0,              // ms toward the next move
      started: false,      // false: a new game waiting for its first swipe
      moves: 0,
      over: false,
      won: false,
      crash: null          // { x, y, what: 'wall' | 'self' } once the snake crashes
    };
    s.rand = opts.rand; // not saved (functions don't survive JSON); Math.random after a restore
    s.food = placeFood(s);
    return s;
  }

  function stepMs(s) { return SPEEDS[s.speed]; }

  // A random empty cell, or null if the snake fills the board.
  function placeFood(s) {
    var taken = {};
    s.snake.forEach(function (c) { taken[c[0] + ',' + c[1]] = true; });
    var empty = [];
    for (var y = 0; y < ROWS; y++) {
      for (var x = 0; x < COLS; x++) if (!taken[x + ',' + y]) empty.push([x, y]);
    }
    if (!empty.length) return null;
    var r = (s.rand || Math.random)();
    return empty[Math.min(empty.length - 1, Math.floor(r * empty.length))];
  }

  // A swipe. While waiting, any way but straight back into the neck starts the
  // snake (immediately). While moving, a turn joins the queue unless it's the
  // way the snake will already be going, straight back, or the queue is full.
  function turn(s, dir) {
    if (s.over || !DIRS[dir]) return false;
    if (!s.started) {
      if (dir === OPPOSITE[s.dir]) return false;
      s.started = true;
      s.queue = dir === s.dir ? [] : [dir];
      s.acc = stepMs(s); // the first move happens on the next tick
      return true;
    }
    var last = s.queue.length ? s.queue[s.queue.length - 1] : s.dir;
    if (dir === last || dir === OPPOSITE[last] || s.queue.length >= MAX_QUEUE) return false;
    s.queue.push(dir);
    return true;
  }

  // One move. Returns 'move', 'eat', 'over' (crashed) or 'win' (filled the board).
  function step(s) {
    var dir = s.queue.length ? s.queue.shift() : s.dir;
    s.dir = dir;
    var head = s.snake[0], d = DIRS[dir];
    var nx = head[0] + d[0], ny = head[1] + d[1];
    if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) {
      s.over = true;
      s.crash = { x: nx, y: ny, what: 'wall' };
      return 'over';
    }
    var eats = !!s.food && s.food[0] === nx && s.food[1] === ny;
    // The tail moves out of the way this move, unless the snake grows.
    var solid = eats ? s.snake.length : s.snake.length - 1;
    for (var i = 0; i < solid; i++) {
      if (s.snake[i][0] === nx && s.snake[i][1] === ny) {
        s.over = true;
        s.crash = { x: nx, y: ny, what: 'self' };
        return 'over';
      }
    }
    s.snake.unshift([nx, ny]);
    if (!eats) s.snake.pop();
    s.moves++;
    if (!eats) return 'move';
    if (s.snake.length >= MAX_LENGTH) {
      s.over = true;
      s.won = true;
      s.food = null;
      return 'win';
    }
    s.food = placeFood(s);
    return 'eat';
  }

  // Let `ms` of time pass. Returns the events other than plain moves, in order.
  function tick(s, ms) {
    if (!s.started || s.over) return [];
    s.acc += ms;
    var events = [], every = stepMs(s);
    while (s.acc >= every && !s.over) {
      s.acc -= every;
      var e = step(s);
      if (e !== 'move') events.push(e);
    }
    return events;
  }

  function score(s) { return s.snake.length; }

  function inBoard(c) {
    return Array.isArray(c) && c.length === 2 && c.every(function (v) { return v === (v | 0); }) &&
      c[0] >= 0 && c[1] >= 0 && c[0] < COLS && c[1] < ROWS;
  }

  // A saved game (parsed JSON) back to a game, or null if it doesn't make sense.
  // A snake that had moved carries on the way it was going; one that hadn't
  // still waits for the first swipe.
  function restore(o) {
    if (!o || typeof o !== 'object' || !SPEEDS[o.speed] || !DIRS[o.dir]) return null;
    if (!Array.isArray(o.snake) || o.snake.length < 2 || o.snake.length > MAX_LENGTH) return null;
    var seen = {};
    for (var i = 0; i < o.snake.length; i++) {
      var c = o.snake[i];
      if (!inBoard(c) || seen[c[0] + ',' + c[1]]) return null;
      seen[c[0] + ',' + c[1]] = true;
      if (i && Math.abs(c[0] - o.snake[i - 1][0]) + Math.abs(c[1] - o.snake[i - 1][1]) !== 1) return null;
    }
    var food = o.food === null ? null : o.food;
    if (food !== null && (!inBoard(food) || seen[food[0] + ',' + food[1]])) return null;
    if (food === null && !o.won) return null;
    return {
      speed: o.speed,
      color: typeof o.color === 'string' ? o.color : null,
      snake: o.snake.map(function (c) { return [c[0], c[1]]; }),
      dir: o.dir,
      queue: [],
      food: food && [food[0], food[1]],
      acc: 0,
      started: typeof o.moves === 'number' && o.moves > 0,
      moves: typeof o.moves === 'number' ? o.moves : 0,
      over: !!o.over,
      won: !!o.won,
      crash: o.crash && typeof o.crash === 'object' ? o.crash : null
    };
  }

  var api = {
    COLS: COLS, ROWS: ROWS, MAX_LENGTH: MAX_LENGTH, START_LEN: START_LEN, MAX_QUEUE: MAX_QUEUE,
    SPEEDS: SPEEDS, DIRS: DIRS, OPPOSITE: OPPOSITE,
    create: create, turn: turn, step: step, tick: tick, score: score,
    placeFood: placeFood, restore: restore
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SNEngine = api;
})(this);
