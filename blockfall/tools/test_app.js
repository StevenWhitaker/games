#!/usr/bin/env node
/*
 * Smoke test for app.js without a browser: a minimal fake DOM, a hand-cranked
 * animation clock, and simulated touches. The play area is 800x800, so the well's
 * cells are 36px and its middle is at x = 400. Run:  node blockfall/tools/test_app.js
 * Checks game flow (gestures, pausing, game over, high scores, save/resume),
 * not looks: test those in a real browser.
 */
'use strict';
var fs = require('fs');
var path = require('path');
var vm = require('vm');

var ROOT = path.join(__dirname, '..');
var failures = 0;
function check(name, got, want) {
  var ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) failures++;
  console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : '  got ' + JSON.stringify(got) + ', want ' + JSON.stringify(want)));
}

// ---------- Fake DOM ----------

function El(tag) {
  this.tagName = (tag || 'div').toUpperCase();
  this.children = []; this.style = {}; this.attrs = {}; this.listeners = {};
  this.cls = new Set(); this.parentNode = null; this.text = '';
  this.disabled = false; this.width = 0; this.height = 0;
  var self = this;
  this.classList = {
    add: function (c) { self.cls.add(c); },
    remove: function (c) { self.cls.delete(c); },
    contains: function (c) { return self.cls.has(c); },
    toggle: function (c, force) {
      var on = force === undefined ? !self.cls.has(c) : !!force;
      if (on) self.cls.add(c); else self.cls.delete(c);
      return on;
    }
  };
}
var ctxStub = new Proxy({}, { get: function () { return function () {}; }, set: function () { return true; } });
El.prototype = {
  get className() { return Array.from(this.cls).join(' '); },
  set className(v) { this.cls = new Set(String(v).split(/\s+/).filter(Boolean)); },
  get innerHTML() { return ''; },
  set innerHTML(v) { this.children.forEach(function (c) { c.parentNode = null; }); this.children = []; },
  get textContent() { return this.text + this.children.map(function (c) { return c.textContent; }).join(''); },
  set textContent(v) { this.children = []; this.text = String(v); },
  appendChild: function (c) { c.parentNode = this; this.children.push(c); return c; },
  addEventListener: function (t, fn) { (this.listeners[t] = this.listeners[t] || []).push(fn); },
  dispatch: function (t, ev) {
    ev = ev || {};
    ev.target = ev.target || this;
    ev.preventDefault = function () {};
    (this.listeners[t] || []).forEach(function (fn) { fn(ev); });
  },
  setAttribute: function (k, v) { this.attrs[k] = String(v); },
  getAttribute: function (k) { return this.attrs[k] === undefined ? null : this.attrs[k]; },
  getBoundingClientRect: function () { return { left: 0, top: 0, width: 800, height: 800, right: 800, bottom: 800 }; },
  setPointerCapture: function () {},
  querySelectorAll: function () { return []; },
  closest: function () { return this; },
  getContext: function () { return ctxStub; }
};

var store = {};
var byId = {};
var winListeners = {}, docListeners = {};
var rafQueue = [], clock = 1000, now = 0;

// Elements that start hidden in index.html start hidden here too.
var HTML = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
function bootApp() {
  byId = {}; winListeners = {}; docListeners = {}; rafQueue = [];
  HTML.replace(/<\w+[^>]*\bid="([^"]+)"[^>]*>/g, function (tag, id) {
    var m = /class="([^"]*)"/.exec(tag);
    var e = byId[id] = new El('div');
    if (m) e.className = m[1];
    return tag;
  });
  global.document = {
    hidden: false,
    getElementById: function (id) { return byId[id] || (byId[id] = new El('div')); },
    createElement: function (t) { return new El(t); },
    addEventListener: function (t, fn) { (docListeners[t] = docListeners[t] || []).push(fn); }
  };
  global.window = global;
  global.addEventListener = function (t, fn) { (winListeners[t] = winListeners[t] || []).push(fn); };
  global.devicePixelRatio = 1;
  global.requestAnimationFrame = function (fn) { rafQueue.push(fn); return rafQueue.length; };
  global.cancelAnimationFrame = function () { rafQueue = []; };
  global.localStorage = {
    getItem: function (k) { return k in store ? store[k] : null; },
    setItem: function (k, v) { store[k] = String(v); },
    removeItem: function (k) { delete store[k]; }
  };
  global.location = { hostname: 'localhost', protocol: 'http:' };
  delete global.BFEngine;
  vm.runInThisContext(fs.readFileSync(path.join(ROOT, 'engine.js'), 'utf8'), { filename: 'engine.js' });
  vm.runInThisContext(fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8'), { filename: 'app.js' });
}

// Run animation frames for `ms` of time (16 ms apart).
function run(ms) {
  var end = clock + ms;
  while (clock < end) {
    clock += 16;
    var q = rafQueue; rafQueue = [];
    q.forEach(function (fn) { fn(clock); });
  }
}

// Date.now() drives tap timing and finger speed: the test controls it fully.
var BASE_TIME = Date.now();
Date.now = function () { return BASE_TIME + now; };

function $(id) { return byId[id]; }
function shown(id) { return !!byId[id] && !byId[id].cls.has('hidden'); }
function saved() { return JSON.parse(store['bf.game.v1'] || 'null'); }
function scores() { return JSON.parse(store['bf.scores.v1'] || 'null'); }
function cur() { return saved() && saved().cur; }

var CELL = 36;
var ROW = CELL / 1.5; // dragging down moves 1.5 rows per cell height
var COL = CELL / 0.75; // a slow sideways drag moves 0.75 columns per cell width
function ev(id, x, y) { return { pointerId: id, pointerType: 'touch', button: 0, clientX: x, clientY: y }; }
var fingers = {}; // id -> last [x, y]
function down(id, x, y) { fingers[id] = [x, y]; $('play').dispatch('pointerdown', ev(id, x, y)); }
function moveTo(id, x, y) { fingers[id] = [x, y]; $('play').dispatch('pointermove', ev(id, x, y)); }
// Move a finger to (x, y) at `speed` px/ms, one event every 16 ms like a real screen.
function slide(id, x, y, speed) {
  var from = fingers[id], dist = Math.hypot(x - from[0], y - from[1]);
  var steps = Math.max(1, Math.ceil(dist / speed / 16));
  for (var i = 1; i <= steps; i++) {
    now += dist / speed / steps;
    moveTo(id, from[0] + (x - from[0]) * i / steps, from[1] + (y - from[1]) * i / steps);
  }
}
var SLOW = 0.1, FAST = 2.25; // px/ms: a careful drag, a quick swipe
function slowTo(id, x, y) { slide(id, x, y, SLOW); }
function up(id, x, y) { $('play').dispatch('pointerup', ev(id, x, y)); }
function tap(x) { down(1, x, 400); up(1, x, 400); }

// The app saves on each new piece and on pause: pause/resume to read the live state.
function live() {
  $('btn-pause').dispatch('click');
  var s = saved();
  $('btn-resume').dispatch('click');
  return s;
}

(function main() {
  bootApp();
  check('starts on the home screen', shown('home') && !shown('game'), true);
  check('no high scores yet', shown('scores-empty'), true);

  $('btn-play').dispatch('click');
  check('Play opens the game', shown('game') && !shown('home'), true);
  check('a fresh game is saved', !!saved(), true);
  run(50);

  // ----- gestures -----
  var start = live();
  down(1, 300, 400);
  slowTo(1, 300 - COL - 2, 400);
  var s = live();
  check('a slow drag left of one column moves the piece one column', s.cur.x, start.cur.x - 1);

  down(1, 300, 400);
  slowTo(1, 300 + 2 * COL + 2, 405);
  up(1, 300 + 2 * COL + 2, 405);
  s = live();
  check('a slow drag right of two columns moves it two columns', s.cur.x, start.cur.x + 1);

  down(1, 300, 400);
  slowTo(1, 300 - 20 * COL, 400);
  slowTo(1, 300 - 20 * COL + COL + 1, 400);
  up(1, 300 - 20 * COL + COL + 1, 400);
  s = live();
  var leftmost = Math.min.apply(null, BFEngine.pieceCells(s.cur).map(function (c) { return c[0]; }));
  check('past the wall, dragging back moves it back at once', leftmost, 1);

  var r0 = s.cur.r;
  tap(600);
  s = live();
  check('a tap on the right turns clockwise', s.cur.t === 'O' ? true : s.cur.r === (r0 + 1) % 4, true);
  tap(200);
  s = live();
  check('a tap on the left turns clockwise too', s.cur.t === 'O' ? true : s.cur.r === (r0 + 2) % 4, true);

  down(1, 300, 400);
  moveTo(1, 300, 400 + 30);
  now += 2000; // a long press is not a tap
  up(1, 300, 400 + 30);
  s = live();
  check('a long or moving press does not turn', s.cur.t === 'O' ? true : s.cur.r === (r0 + 2) % 4, true);

  // Second finger taps while the first drags.
  down(1, 300, 400);
  down(2, 600, 400);
  up(2, 600, 400);
  slowTo(1, 300 - COL - 2, 400);
  up(1, 300 - COL - 2, 400);
  var s2 = live();
  check('a second finger can tap to turn mid-drag', s2.cur.t === 'O' ? true : s2.cur.r === (r0 + 3) % 4, true);
  check('...while the first finger still moves it', s2.cur.x, s.cur.x - 1);

  // Dragging down: the piece follows the finger, 1.5 rows per cell height.
  var p0 = live();
  down(1, 400, 100);
  moveTo(1, 400, 100 + 2 * CELL + 2);
  $('btn-pause').dispatch('click');
  var p1 = saved();
  check('dragging down 2 cells moves the piece down 3 rows', p1.cur.y - p0.cur.y, 3);
  check('...scoring a point a row', p1.score - p0.score, 3);
  check('pausing shows the pause panel', shown('pause-panel'), true);
  check('...and the pause button is off', $('btn-pause').disabled, true);
  run(3000);
  check('nothing moves while paused', saved().cur.y, p1.cur.y);
  $('btn-resume').dispatch('click');
  check('resume goes straight back to play (no countdown)', [shown('pause-panel'), $('btn-pause').disabled], [false, false]);
  check('pausing let go of the drag', (moveTo(1, 400, 100 + 6 * CELL), live().cur.y), p1.cur.y);

  // (Reading the state pauses the game, which ends a drag: so one read per drag.)
  down(1, 400, 100);
  run(300);
  moveTo(1, 400, 100 + ROW + 2);
  moveTo(1, 400, 50);
  moveTo(1, 400, 50 + ROW - 2);
  check('holding still does nothing; up then down under a row does nothing', live().cur.y, p1.cur.y + 1);

  // Dragging past the floor lands the piece; the held finger can't drag the next one down.
  var pieces0 = live().pieces;
  down(1, 400, 50);
  moveTo(1, 400, 50 + 30 * CELL);
  run(600); // landed: locks, and the next piece comes in under the held finger
  moveTo(1, 400, 50 + 40 * CELL);
  s = live();
  check('the dragged piece landed', s.pieces, pieces0 + 1);
  check('the same finger does not drag the next piece down', s.cur.y <= 2, true);
  up(1, 400, 50 + 40 * CELL);
  down(1, 400, 100);
  moveTo(1, 400, 100 + 2 * ROW + 2);
  check('a new drag does', live().cur.y - s.cur.y, 2);

  // A downward drag can't move the piece sideways.
  var q0 = live();
  down(1, 400, 100);
  moveTo(1, 405, 100 + 2 * ROW + 2);            // heads down: a downward drag
  moveTo(1, 400 + 3 * CELL, 100 + 2 * ROW + 2);
  var q1 = live();
  check('a drag that starts downward does not move sideways', [q1.cur.y - q0.cur.y, q1.cur.x], [2, q0.cur.x]);
  down(1, 400, 100);
  slowTo(1, 400 + COL + 2, 102);               // heads sideways: a sideways drag
  moveTo(1, 400 + COL + 2, 100 + 3 * CELL + 2);
  slowTo(1, 400 - COL - 2, 100 + 3 * CELL + 2);
  var q2 = live();
  check('a drag that starts sideways does not move down', [q2.cur.y, q2.cur.x - q1.cur.x], [q1.cur.y, -1]);

  // Finger speed: slow drags are precise, quick swipes go further.
  function roomSide(st) { // the side with more room, and how much
    var xs = BFEngine.pieceCells(st.cur).map(function (c) { return c[0]; });
    var l = Math.min.apply(null, xs), r = E_COLS - 1 - Math.max.apply(null, xs);
    return l > r ? [-1, l] : [1, r];
  }
  var E_COLS = BFEngine.COLS;
  var f0 = live(), side = roomSide(f0);
  check('setup: room for 3 columns', side[1] >= 3, true);
  down(1, 400, 400);
  slowTo(1, 400 + side[0] * 3 * CELL, 400);
  up(1, 400 + side[0] * 3 * CELL, 400);
  var f1 = live();
  check('a slow drag of 3 cells moves 2 columns (0.75 a cell)', (f1.cur.x - f0.cur.x) * side[0], 2);
  down(1, 400, 400);
  slowTo(1, 400 - side[0] * 3 * CELL, 400);
  up(1, 400 - side[0] * 3 * CELL, 400);
  var f2 = live();
  check('...and 3 cells back moves it back 2', f2.cur.x, f0.cur.x);
  down(1, 400, 400);
  slide(1, 400 + side[0] * 3 * CELL, 400, FAST);
  up(1, 400 + side[0] * 3 * CELL, 400);
  var f3 = live();
  check('a quick swipe of the same 3 cells moves 3 columns', (f3.cur.x - f2.cur.x) * side[0], 3);
  down(1, 400, 400);
  slowTo(1, 400 - side[0] * 2 * CELL, 400);     // careful first...
  slide(1, 400 - side[0] * 4 * CELL, 400, FAST); // ...then quick
  up(1, 400 - side[0] * 4 * CELL, 400);
  var f4 = live();
  check('slow then quick in one drag: slow part precise, quick part further', (f3.cur.x - f4.cur.x) * side[0], 3);

  // ----- quit -----
  $('btn-pause').dispatch('click');
  $('btn-quit').dispatch('click');
  check('quitting asks first', shown('modal'), true);
  $('modal-cancel').dispatch('click');
  check('cancel stays paused', shown('pause-panel') && !shown('modal'), true);
  $('btn-quit').dispatch('click');
  $('modal-ok').dispatch('click');
  check('quit goes home', shown('home'), true);
  check('...drops the save', saved(), null);
  check('...and records no score', scores(), null);

  // ----- game over and high scores -----
  $('btn-play').dispatch('click');
  run(600000); // nobody touches it: the stack reaches the top
  check('the game ends on its own', shown('over-panel'), true);
  check('no save is kept after game over', saved(), null);
  var sc = scores();
  check('a game with no points makes no high score', sc === null || sc.length === 0, true);

  // A game with a score.
  var t0 = clock;
  $('btn-again').dispatch('click');
  check('Play Again starts a new game', shown('over-panel'), false);
  while (shown('game') && !shown('over-panel') && clock - t0 < 300000) {
    down(1, 400, 0);
    moveTo(1, 400, 25 * CELL);
    up(1, 400, 25 * CELL);
    run(600);
  }
  sc = scores();
  check('dragging pieces down to the end gives a scored game', !!sc && sc.length === 1 && sc[0].score > 0, true);
  check('...shown as the new high score', $('final-rank').textContent, 'New high score!');
  $('btn-home').dispatch('click');
  check('home shows the list', [shown('scores-empty'), $('scores').children.length], [false, 1]);

  $('btn-play').dispatch('click');
  check('level shown in the game', $('stat-level').textContent, '1');

  // ----- reopening -----
  run(3000);
  down(1, 400, 0); moveTo(1, 400, 25 * CELL); up(1, 400, 25 * CELL); run(600);
  run(100);
  check('setup: a piece has landed', saved().pieces >= 1, true);
  global.document.hidden = true;
  docListeners.visibilitychange.forEach(function (fn) { fn(); });
  check('leaving the app pauses the game', shown('pause-panel'), true);
  var before = saved();

  bootApp();
  check('an unfinished game reopens on the game screen', shown('game'), true);
  check('...asking to resume', shown('resume'), true);
  run(5000);
  check('...and waits while asking', saved(), before);
  $('resume-ok').dispatch('click');
  check('Resume closes the prompt', shown('resume'), false);
  var y1 = saved().cur.y;
  run(1100);
  check('...and play continues at once', live().cur.y > y1, true);

  bootApp();
  $('resume-new').dispatch('click');
  check('New Game goes to the home screen', shown('home'), true);
  check('...and drops the old game', saved(), null);

  $('btn-play').dispatch('click');
  bootApp();
  check('a game where nothing has landed reopens on the home screen', shown('home') && !shown('resume'), true);

  store['bf.scores.v1'] = JSON.stringify({ on: [{ score: 500, lines: 4, level: 1, date: '2026-12-01' }], off: [] });
  bootApp();
  check('scores from early test builds still show', $('scores').children.length, 1);

  store['bf.game.v1'] = '{"board":"nonsense"';
  bootApp();
  check('a damaged save is ignored', shown('home') && !shown('resume'), true);

  console.log(failures ? failures + ' failed' : 'all passed');
  process.exit(failures ? 1 : 0);
})();
