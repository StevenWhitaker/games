#!/usr/bin/env node
/*
 * Smoke test for app.js without a browser: a minimal fake DOM, a hand-cranked
 * animation clock, and simulated swipes. Run:  node snake/tools/test_app.js
 * Checks game flow (options, swipes, pausing, crashing, winning, high scores,
 * save/resume), not looks: test those in a real browser.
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
  delete global.SNEngine;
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
function saved() { return JSON.parse(store['sn.game.v1'] || 'null'); }
function scores() { return JSON.parse(store['sn.scores.v1'] || 'null'); }
function prefs() { return JSON.parse(store['sn.prefs.v1'] || 'null'); }
function text(id) { return $(id).textContent; }

// One finger swiping from (x, y) through the given offsets, then lifting.
function ev(x, y) { return { pointerId: 1, pointerType: 'touch', button: 0, clientX: x, clientY: y }; }
function swipe(moves) {
  var x = 400, y = 400;
  $('play').dispatch('pointerdown', ev(x, y));
  moves.forEach(function (m) { x += m[0]; y += m[1]; $('play').dispatch('pointermove', ev(x, y)); });
  $('play').dispatch('pointerup', ev(x, y));
}
var SW = 30; // px: comfortably past the swipe distance
var LEFT = [-SW, 0], RIGHT = [SW, 0], UP = [0, -SW], DOWN = [0, SW];

function pause() { $('btn-pause').dispatch('click'); }
function resume() { $('btn-resume').dispatch('click'); }
function key(k) { (docListeners.keydown || []).forEach(function (fn) { fn({ key: k, preventDefault: function () {} }); }); }
function seg(id, v) { var t = new El('button'); t.setAttribute('data-value', v); $(id).dispatch('click', { target: t }); }
function swatch(i) { return $('swatches').children[i]; }
function COLORS_SHOWN() { return $('swatches').children.map(function (b) { return b.getAttribute('data-value'); }); }

// New apples always go in the last empty cell (the bottom-right corner, far from
// where the tests steer), so a snake never eats one by chance.
Math.random = function () { return 0.999999; };

(function main() {
  bootApp();
  check('starts on the home screen', shown('home') && !shown('game'), true);
  check('no high scores yet', shown('scores-empty'), true);
  check('normal speed and green by default', [text('scores-title'), swatch(3).cls.has('active')], ['High Scores · Normal', true]);
  check('red first, white gone', COLORS_SHOWN(), ['red', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple', 'pink']);
  check('each color shows a little snake in that color', swatch(0).children.map(function (c) { return [c.className, c.getAttribute('data-color')]; }),
    [['mini-snake', 'red']]);
  check('8 snake colors to pick from', $('swatches').children.length, 8);

  // ----- options -----
  seg('seg-speed', 'fast');
  check('picking Fast shows its high scores', text('scores-title'), 'High Scores · Fast');
  swatch(5).dispatch('click');
  check('picking a color marks it', [swatch(5).cls.has('active'), swatch(3).cls.has('active')], [true, false]);
  check('options are kept', prefs(), { speed: 'fast', color: 'blue' });
  bootApp();
  check('...and still there after reopening', [text('scores-title'), swatch(5).cls.has('active')], ['High Scores · Fast', true]);

  // ----- starting -----
  $('btn-play').dispatch('click');
  check('Play opens the game', shown('game') && !shown('home'), true);
  check('the bar shows length, best and speed', [text('stat-length'), text('stat-best'), text('stat-speed')], ['3', '–', 'Fast']);
  check('it asks for a swipe', shown('start-hint'), true);
  check('a fresh game is saved with its speed and color', [saved().speed, saved().color, saved().moves], ['fast', 'blue', 0]);
  run(1000);
  pause();
  check('the snake waits for the first swipe', saved().moves, 0);
  check('pausing shows the pause panel, not the hint', [shown('pause-panel'), shown('start-hint'), $('btn-pause').disabled], [true, false, true]);
  resume();
  check('resume: still waiting to start', [shown('pause-panel'), shown('start-hint')], [false, true]);
  swipe([DOWN]);
  check('a swipe straight back does not start it', shown('start-hint'), true);
  swipe([RIGHT]);
  check('a swipe right starts it', shown('start-hint'), false);
  run(16);
  pause();
  var s = saved();
  check('it moved right at once', [s.snake[0], s.dir, s.moves], [[8, 12], 'right', 1]);
  run(2000);
  check('nothing moves while paused', saved().moves, 1);
  resume();
  check('after a pause there is no hint', shown('start-hint'), false);
  run(200);
  pause();
  s = saved();
  check('...and it carries on the same way', [s.snake[0][0] > 8, s.snake[0][1], s.dir], [true, 12, 'right']);
  resume();

  // One drag that turns twice without lifting: up, then left.
  swipe([UP, LEFT]);
  var before = s.snake[0];
  run(130); // 2 moves: the corner is still on the 3-long snake
  pause();
  s = saved();
  var corner = s.snake.some(function (c) { return c[0] === before[0] && c[1] === before[1] - 1; });
  check('one drag can make two turns (up one, then left)', [s.snake[0][1], corner, s.dir], [before[1] - 1, true, 'left']);
  resume();
  swipe([[3, -SW]]);
  check('a slightly slanted swipe counts as straight', (run(100), pause(), saved().dir), 'up');
  resume();
  key('ArrowLeft');
  check('arrow keys work too', (run(100), pause(), saved().dir), 'left');
  resume();

  // ----- crashing -----
  run(1000); // on left into the wall
  check('the crash flashes before the panel', [shown('over-panel'), $('btn-pause').disabled], [false, true]);
  run(1000);
  check('then Game Over', [shown('over-panel'), text('over-title'), text('final-score')], [true, 'Game Over', '3']);
  check('a game that never ate is not a high score', [text('final-rank'), scores()], ['', null]);
  check('a finished game is not kept', saved(), null);
  swipe([UP]);
  check('swipes do nothing after the game', saved(), null);
  $('btn-home').dispatch('click');
  check('Home goes home', shown('home'), true);

  // ----- eating, resuming, high scores -----
  store['sn.game.v1'] = JSON.stringify({ speed: 'fast', color: 'blue', snake: [[5, 5], [5, 6], [5, 7]], dir: 'up',
    queue: [], food: [5, 4], moves: 4, over: false, won: false, crash: null, started: true, acc: 0 });
  bootApp();
  check('reopening mid-game asks to resume', [shown('resume'), shown('game')], [true, true]);
  check('...with no hint', shown('start-hint'), false);
  run(1000);
  check('...and the snake waits behind it', saved().moves, 4);
  $('resume-ok').dispatch('click');
  check('Resume carries straight on', [shown('resume'), shown('start-hint')], [false, false]);
  run(150);
  check('eating the apple grows the snake', text('stat-length'), '4');
  check('...saves the game', saved().snake.length, 4);
  check('...and puts a new apple off the snake', saved().food[0] !== 5 || saved().food[1] > 7, true);
  check('the best so far is this game', text('stat-best'), '4');
  run(3000); // on up into the top wall
  check('Game Over with length 4', [shown('over-panel'), text('final-score'), text('final-sub')], [true, '4', 'Fast speed']);
  check('...a new high score', text('final-rank'), 'New high score!');
  check('...recorded for Fast with its color', [scores().fast.length, scores().fast[0].score, scores().fast[0].color, scores().normal],
    [1, 4, 'blue', []]);
  $('btn-home').dispatch('click');
  var li = $('scores').children;
  check('home lists it, highlighted, with the snake color', [li.length, li[0].className, li[0].children[0].className, li[0].children[0].getAttribute('data-color'), li[0].children[1].textContent],
    [1, 'latest', 'mini-snake', 'blue', '4']);
  check('...not marked as a full board', li[0].children.some(function (c) { return c.className === 's-full'; }), false);
  seg('seg-speed', 'normal');
  check('Normal has its own (empty) high scores', [shown('scores-empty'), $('scores').children.length], [true, 0]);

  // ----- filling the board -----
  var path = [];
  for (var y = 0; y < 20; y++) for (var i = 0; i < 15; i++) path.push([y % 2 ? 14 - i : i, y]);
  var last = path.pop();
  store['sn.game.v1'] = JSON.stringify({ speed: 'normal', color: 'pink', snake: path.slice().reverse(), dir: 'left',
    food: last, moves: 500, over: false, won: false, crash: null });
  bootApp();
  $('resume-ok').dispatch('click');
  run(150);
  check('eating the last apple fills the board', text('stat-length'), '300');
  run(500);
  check('the win shines before the panel', shown('over-panel'), false);
  run(1000);
  check('You Win!', [shown('over-panel'), text('over-title'), $('over-title').cls.has('win'), text('final-score')], [true, 'You Win!', true, '300']);
  check('...says it is a full board', text('final-sub'), 'Full board! The snake filled all 300 squares.');
  $('btn-home').dispatch('click');
  li = $('scores').children;
  check('the high scores mark a full board', [li[0].children[1].textContent, li[0].children[2].className, li[0].children[2].textContent],
    ['300', 's-full', 'Full board!']);
  check('...with the pink snake', li[0].children[0].getAttribute('data-color'), 'pink');

  // ----- quitting -----
  $('btn-play').dispatch('click');
  swipe([LEFT]);
  run(300);
  pause();
  $('btn-quit').dispatch('click');
  check('Quit before any apple goes straight home', [shown('modal'), shown('home'), saved()], [false, true, null]);

  store['sn.game.v1'] = JSON.stringify({ speed: 'normal', color: 'pink', snake: [[5, 5], [5, 6], [5, 7], [5, 8]], dir: 'up',
    food: [14, 19], moves: 9, over: false, won: false, crash: null });
  bootApp();
  $('resume-ok').dispatch('click');
  pause();
  $('btn-quit').dispatch('click');
  check('Quit asks first', shown('modal'), true);
  $('modal-cancel').dispatch('click');
  check('...Cancel keeps playing', [shown('modal'), shown('pause-panel')], [false, true]);
  $('btn-quit').dispatch('click');
  $('modal-ok').dispatch('click');
  check('...Quit goes home and drops the game', [shown('home'), saved()], [true, null]);
  check('a quit game is not scored', scores().normal.length, 1);

  // ----- leaving the app -----
  $('btn-play').dispatch('click');
  swipe([RIGHT]);
  run(300);
  document.hidden = true;
  (docListeners.visibilitychange || []).forEach(function (fn) { fn({}); });
  document.hidden = false;
  check('leaving the app pauses and saves', [shown('pause-panel'), saved().moves > 0], [true, true]);
  bootApp();
  $('resume-new').dispatch('click');
  check('New Game on the resume sheet goes home and drops it', [shown('home'), saved()], [true, null]);

  store['sn.game.v1'] = JSON.stringify({ speed: 'normal', color: 'pink', snake: [[7, 12], [7, 13], [7, 14]], dir: 'up',
    food: [1, 1], moves: 0, over: false, won: false, crash: null });
  bootApp();
  check('a game that never moved opens on the home screen', [shown('home'), shown('resume'), saved()], [true, false, null]);
  store['sn.game.v1'] = '{not json';
  bootApp();
  check('a broken save opens on the home screen', shown('home'), true);

  console.log(failures ? '\n' + failures + ' FAILED' : '\nall passed');
  process.exit(failures ? 1 : 0);
})();
