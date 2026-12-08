#!/usr/bin/env node
/*
 * Smoke test for app.js without a browser: a minimal fake DOM, then simulated
 * taps on an 800x800 board. Run:  node tictactoe/tools/test_app.js
 * Checks game flow (moves, cancelling, wins, undo, computer, save/restore),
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
El.prototype = {
  get className() { return Array.from(this.cls).join(' '); },
  set className(v) { this.cls = new Set(String(v).split(/\s+/).filter(Boolean)); },
  get innerHTML() { return ''; },
  set innerHTML(v) { this.children.forEach(function (c) { c.parentNode = null; }); this.children = []; },
  get textContent() { return this.text + this.children.map(function (c) { return c.textContent; }).join(''); },
  set textContent(v) { this.children = []; this.text = String(v); },
  get firstChild() { return this.children[0] || null; },
  appendChild: function (c) { c.parentNode = this; this.children.push(c); return c; },
  removeChild: function (c) { this.children.splice(this.children.indexOf(c), 1); c.parentNode = null; return c; },
  addEventListener: function (t, fn) { (this.listeners[t] = this.listeners[t] || []).push(fn); },
  dispatch: function (t, ev) {
    ev = ev || {};
    ev.target = ev.target || this;
    ev.preventDefault = function () {};
    (this.listeners[t] || []).forEach(function (fn) { fn(ev); });
  },
  setAttribute: function (k, v) {
    this.attrs[k] = String(v);
    if (k === 'class') this.className = v;
  },
  getAttribute: function (k) { return this.attrs[k] === undefined ? null : this.attrs[k]; },
  getBoundingClientRect: function () { return { left: 0, top: 0, width: 800, height: 800, right: 800, bottom: 800 }; },
  setPointerCapture: function () {},
  querySelectorAll: function () { return []; },
  closest: function () { return this; }
};

var store = {};
var byId = {};
function bootApp() {
  byId = {};
  global.document = {
    getElementById: function (id) { return byId[id] || (byId[id] = new El('div')); },
    createElement: function (t) { return new El(t); },
    createElementNS: function (ns, t) { return new El(t); },
    addEventListener: function () {}
  };
  global.window = global;
  global.localStorage = {
    getItem: function (k) { return k in store ? store[k] : null; },
    setItem: function (k, v) { store[k] = String(v); },
    removeItem: function (k) { delete store[k]; }
  };
  global.location = { hostname: 'localhost', protocol: 'http:' };
  global.TTTAI = require(path.join(ROOT, 'ai.js'));
  vm.runInThisContext(fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8'), { filename: 'app.js' });
}

function $(id) { return byId[id]; }
function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
function saved() { return JSON.parse(store['ttt.game.v1'] || 'null'); }
function status() { return $('status-text').textContent; }

function point(cell) { return { clientX: (cell % 3) * 266 + 133, clientY: Math.floor(cell / 3) * 266 + 133 }; }
function ev(p) { return { pointerId: 1, pointerType: 'touch', button: 0, clientX: p.clientX, clientY: p.clientY }; }
function tap(cell) {
  $('board').dispatch('pointerdown', ev(point(cell)));
  $('board').dispatch('pointerup', ev(point(cell)));
}
function ghosts() {
  var n = 0;
  $('cells').children.forEach(function (c) { c.children.forEach(function (m) { if (m.cls.has('ghost')) n++; }); });
  return n;
}

// Math.random < 0.5 makes X go first.
var realRandom = Math.random;
function firstIs(p) { Math.random = function () { Math.random = realRandom; return p === 1 ? 0.1 : 0.9; }; }

(async function () {
  bootApp();
  check('starts on the home screen', $('game').cls.has('hidden'), true);

  // ----- 2 players -----
  firstIs(1);
  $('btn-2p').dispatch('click');
  check('game screen shown', $('home').cls.has('hidden'), true);
  check('X goes first', status(), 'X goes first');

  tap(0);
  check('tap places a mark', saved().moves, [0]);
  check("then O's turn", status(), "O's turn");

  $('board').dispatch('pointerdown', ev(point(4)));
  check('pressing shows a ghost mark', ghosts(), 1);
  $('board').dispatch('pointermove', ev({ clientX: 400, clientY: 900 }));
  check('sliding off the board hides it', ghosts(), 0);
  check('...and warns', $('hint').textContent, 'Release to cancel');
  $('board').dispatch('pointerup', ev({ clientX: 400, clientY: 900 }));
  check('release off the board cancels', saved().moves, [0]);

  $('board').dispatch('pointerdown', ev(point(4)));
  $('board').dispatch('pointermove', ev(point(0)));
  $('board').dispatch('pointerup', ev(point(0)));
  check('release on a taken square cancels', saved().moves, [0]);

  $('board').dispatch('pointerdown', ev(point(4)));
  $('board').dispatch('pointermove', ev(point(5)));
  $('board').dispatch('pointerup', ev(point(5)));
  check('sliding to another square plays there', saved().moves, [0, 5]);

  tap(1); tap(7); tap(2);
  check('X wins on the top row', status(), 'X wins!');
  check('Play Again shown', $('btn-again').cls.has('hidden'), false);
  tap(8);
  check('no moves after the game ends', saved().moves, [0, 5, 1, 7, 2]);
  check('winning line drawn', $('win-lines').children.length, 1);

  $('btn-undo').dispatch('click');
  check('undo takes back one move', saved().moves, [0, 5, 1, 7]);
  check('...and the win', $('win-lines').children.length, 0);
  check('undo only once', $('btn-undo').disabled, true);

  tap(3); tap(4); tap(6); tap(8);
  check('X wins on the left column', status(), 'X wins!');

  firstIs(2);
  $('btn-again').dispatch('click');
  check('Play Again starts fresh', saved().moves, []);
  check('O can go first', status(), 'O goes first');
  [4, 0, 8, 2, 1, 7, 6, 3, 5].forEach(tap);
  check('a full board with no line is a draw', status(), "Cat's game!🐈"); // the gap is CSS margin
  check('the cat is in its own (mirrored) element', $('status-text').children[0].className, 'cat');

  // ----- vs computer -----
  $('btn-quit').dispatch('click');
  check('quit after a finished game needs no confirmation', $('game').cls.has('hidden'), true);

  firstIs(1); // human is X by default
  $('btn-cpu').dispatch('click');
  check('you go first', status(), 'You go first');
  check('level shown', $('status-sub').textContent, 'You are X · Hard');
  tap(4);
  check('computer is thinking', status(), 'Computer is thinking…');
  tap(0);
  check('no tapping while it thinks', saved().moves, [4]);
  await wait(700);
  check('computer replied', saved().moves.length, 2);
  check('hard answers a center opening with a corner', [0, 2, 6, 8].indexOf(saved().moves[1]) >= 0, true);
  $('btn-undo').dispatch('click');
  check('undo takes back your move and the reply', saved().moves, []);

  tap(0);
  await wait(700);
  var before = saved().moves;
  $('btn-quit').dispatch('click');
  check('quit mid-game asks first', $('modal').cls.has('hidden'), false);
  $('modal-cancel').dispatch('click');
  check('cancel keeps the game', saved().moves, before);

  // ----- save / restore -----
  bootApp();
  check('game restored after reopening', saved().moves, before);
  check('restored on the game screen', $('home').cls.has('hidden'), true);
  check('restored marks drawn', $('cells').children.filter(function (c) { return c.children.length; }).length, 2);
  check('reopening asks to resume', $('resume').cls.has('hidden'), false);
  tap(8);
  check('board locked until you choose', saved().moves, before);
  $('resume-ok').dispatch('click');
  check('Resume closes the dialog', $('resume').cls.has('hidden'), true);
  check('your turn after resuming', status(), 'Your turn');
  var free = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter(function (i) { return before.indexOf(i) < 0; })[0];
  tap(free);
  check('play continues after resuming', saved().moves.length, 3);
  await wait(700);

  // Closed while it was the computer's turn: it waits for Resume.
  var mid = saved();
  mid.moves = mid.moves.slice(0, 3); mid.undoCount = 0;
  store['ttt.game.v1'] = JSON.stringify(mid);
  bootApp();
  await wait(700);
  check("computer waits while the dialog is up", saved().moves.length, 3);
  $('resume-ok').dispatch('click');
  await wait(700);
  check('computer moves after Resume', saved().moves.length, 4);

  // New Game from the dialog goes to the home screen.
  bootApp();
  $('resume-new').dispatch('click');
  check('New Game goes to the home screen', $('game').cls.has('hidden'), true);
  check('...and drops the old game', saved(), null);

  // A finished game is not reopened.
  firstIs(1);
  $('btn-2p').dispatch('click');
  [0, 3, 1, 4, 2].forEach(tap);
  check('game finished', status(), 'X wins!');
  bootApp();
  check('a finished game reopens on the home screen', $('game').cls.has('hidden'), true);
  check('...without asking to resume', !byId.resume || byId.resume.cls.has('hidden'), true);
  check('...and its save is cleared', saved(), null);

  // An unstarted game is not reopened either.
  $('btn-2p').dispatch('click');
  bootApp();
  check('a game with no moves reopens on the home screen', $('game').cls.has('hidden'), true);

  firstIs(2);
  $('btn-cpu').dispatch('click');
  check('computer can go first', status(), 'Computer goes first…');
  await wait(700);
  check('computer opened', saved().moves.length, 1);
  check('undo unavailable before your first move', $('btn-undo').disabled, true);

  console.log(failures ? failures + ' failed' : 'all passed');
  process.exit(failures ? 1 : 0);
})();
