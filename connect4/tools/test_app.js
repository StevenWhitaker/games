#!/usr/bin/env node
/*
 * Smoke test for app.js without a browser: a minimal fake DOM, then simulated
 * presses on an 800x800 board (7 columns of ~114px). Run:  node connect4/tools/test_app.js
 * Checks game flow (drops, cancelling, wins, draws, undo, computer, save/resume),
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
  insertBefore: function (c, ref) {
    var i = this.children.indexOf(ref);
    c.parentNode = this;
    if (i < 0) this.children.push(c); else this.children.splice(i, 0, c);
    return c;
  },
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
  closest: function () { return this; },
  animate: function () {
    var a = {};
    setTimeout(function () { if (a.onfinish) a.onfinish(); }, 0);
    return a;
  }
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
  global.C4AI = require(path.join(ROOT, 'ai.js'));
  // No Worker in Node: the app falls back to thinking on the main thread.
  vm.runInThisContext(fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8'), { filename: 'app.js' });
}

function $(id) { return byId[id]; }
function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
function saved() { return JSON.parse(store['c4.game.v1'] || 'null'); }
function status() { return $('status-text').textContent; }
function shown(id) { return !!byId[id] && !byId[id].cls.has('hidden'); }

var COL_W = 800 / 7;
function point(col) { return { clientX: col * COL_W + COL_W / 2, clientY: 400 }; }
var OFF = { clientX: 400, clientY: 900 }; // below the shaded touch area
function ev(p) { return { pointerId: 1, pointerType: 'touch', button: 0, clientX: p.clientX, clientY: p.clientY }; }
async function drop(col) {
  $('zone').dispatch('pointerdown', ev(point(col)));
  $('zone').dispatch('pointerup', ev(point(col)));
  await wait(10); // let the falling animation finish
}
async function dropAll(cols) { for (var i = 0; i < cols.length; i++) await drop(cols[i]); }
function pieceCount() {
  return $('pieces').children.filter(function (p) { return p.cls.has('p1') || p.cls.has('p2'); })
    .filter(function (p) { return !p.cls.has('hover') && !p.cls.has('ghost'); }).length;
}
function pick(segId, value) {
  var b = new El('button'); b.setAttribute('data-value', value);
  $(segId).dispatch('click', { target: b });
}

// Math.random < 0.5 makes Red go first.
var realRandom = Math.random;
function firstIs(p) { Math.random = function () { Math.random = realRandom; return p === 1 ? 0.1 : 0.9; }; }

// 42 moves that fill the board without anyone making four.
var DRAW = [3, 6, 0, 1, 2, 4, 0, 4, 4, 5, 1, 3, 2, 1, 0, 6, 3, 0, 6, 2, 0, 6, 0, 2, 1, 2, 2, 1, 5, 4, 3, 4, 6, 6, 3, 1, 4, 5, 5, 5, 5, 3];

(async function () {
  bootApp();
  check('starts on the home screen', shown('home') && !shown('game'), true);

  // ----- 2 players -----
  firstIs(1);
  $('btn-2p').dispatch('click');
  check('game screen shown', shown('game'), true);
  check('Red goes first', status(), 'Red goes first');

  await drop(3);
  check('a press and release drops a piece', saved().moves, [3]);
  check('piece drawn', pieceCount(), 1);
  check("then Yellow's turn", status(), "Yellow's turn");

  $('zone').dispatch('pointerdown', ev(point(2)));
  $('zone').dispatch('pointermove', ev(OFF));
  check('dragging out of the area warns', $('hint').textContent, 'Release to cancel');
  $('zone').dispatch('pointerup', ev(OFF));
  await wait(10);
  check('releasing outside cancels', saved().moves, [3]);

  $('zone').dispatch('pointerdown', ev(point(2)));
  $('zone').dispatch('pointermove', ev(point(5)));
  $('zone').dispatch('pointerup', ev(point(5)));
  await wait(10);
  check('dragging to another column drops there', saved().moves, [3, 5]);

  await dropAll([3, 5, 3, 5, 3]);
  check('four in a column wins', status(), 'Red wins!');
  check('winning four ringed', $('rings').children.length, 4);
  check('Play Again shown', shown('btn-again'), true);
  await drop(0);
  check('no drops after the game ends', saved().moves.length, 7);

  $('btn-undo').dispatch('click');
  check('undo takes back one move', saved().moves, [3, 5, 3, 5, 3, 5]);
  check('...and the win', $('rings').children.length, 0);
  check('undo only once', $('btn-undo').disabled, true);

  await dropAll([0, 5]);
  check('Yellow can win too', status(), 'Yellow wins!');

  // A full column ignores further drops.
  firstIs(1);
  $('btn-again').dispatch('click');
  check('Play Again starts fresh', saved().moves, []);
  await dropAll([0, 0, 0, 0, 0, 0]);
  await drop(0);
  check('a full column takes no more pieces', saved().moves.length, 6);

  firstIs(2);
  $('btn-again').dispatch('click');
  check('Yellow can go first', status(), 'Yellow goes first');
  await dropAll(DRAW);
  check('a full board with no four is a draw', status(), "It's a draw!");
  check('all 42 pieces drawn', pieceCount(), 42);

  $('btn-quit').dispatch('click');
  check('quit after a finished game needs no confirmation', shown('home'), true);

  // ----- vs computer -----
  pick('seg-level', 'easy');
  firstIs(1); // you are Red by default
  $('btn-cpu').dispatch('click');
  check('you go first', status(), 'You go first');
  check('color and level shown', $('status-sub').textContent, 'You are Red · Easy');
  await drop(3);
  check('computer is thinking', status(), 'Computer is thinking…');
  await drop(0);
  check('no drops while it thinks', saved().moves, [3]);
  await wait(700);
  check('computer replied', saved().moves.length, 2);
  check('your turn again', status(), 'Your turn');
  $('btn-undo').dispatch('click');
  check('undo takes back your move and the reply', saved().moves, []);

  await drop(3);
  await wait(700);
  var before = saved().moves;
  $('btn-quit').dispatch('click');
  check('quit mid-game asks first', shown('modal'), true);
  $('modal-cancel').dispatch('click');
  check('cancel keeps the game', saved().moves, before);

  // ----- reopening: resume -----
  bootApp();
  check('an unfinished game reopens on the game screen', shown('game'), true);
  check('...with its pieces', pieceCount(), 2);
  check('...asking to resume', shown('resume'), true);
  await drop(4);
  check('board locked until you choose', saved().moves, before);
  $('resume-ok').dispatch('click');
  check('Resume closes the dialog', shown('resume'), false);
  await drop(4);
  check('play continues after resuming', saved().moves.length, 3);
  await wait(700);

  // Closed while the computer was to move: it waits for Resume.
  store['c4.game.v1'] = JSON.stringify({ mode: 'cpu', level: 'easy', human: 1, first: 1, moves: [3], undoCount: 1 });
  bootApp();
  await wait(700);
  check('computer waits while the dialog is up', saved().moves, [3]);
  $('resume-ok').dispatch('click');
  await wait(700);
  check('computer moves after Resume', saved().moves.length, 2);

  bootApp();
  $('resume-new').dispatch('click');
  check('New Game goes to the home screen', shown('home') && !shown('game'), true);
  check('...and drops the old game', saved(), null);

  // ----- reopening: no resume -----
  firstIs(1);
  $('btn-2p').dispatch('click');
  await dropAll([0, 1, 0, 1, 0, 1, 0]);
  check('game finished', status(), 'Red wins!');
  bootApp();
  check('a finished game reopens on the home screen', shown('home') && !shown('game'), true);
  check('...without asking to resume', shown('resume'), false);
  check('...and its save is cleared', saved(), null);

  $('btn-2p').dispatch('click');
  bootApp();
  check('a game with no moves reopens on the home screen', shown('home') && !shown('game'), true);

  store['c4.game.v1'] = '{"mode":"nonsense"';
  bootApp();
  check('a damaged save is ignored', shown('home') && !shown('resume'), true);

  console.log(failures ? failures + ' failed' : 'all passed');
  process.exit(failures ? 1 : 0);
})();
