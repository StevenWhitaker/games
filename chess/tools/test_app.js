#!/usr/bin/env node
/*
 * Smoke test for app.js without a browser: a minimal fake DOM, then simulated
 * taps and drags on an 800x800 board. Run:  node chess/tools/test_app.js
 * Checks game flow (moves, undo, promotion, checkmate, computer, save/restore),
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
  set innerHTML(v) { this.children.forEach(function (c) { c.parentNode = null; }); this.children = []; this.html = v; },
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
  setAttribute: function (k, v) { this.attrs[k] = String(v); },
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
function setupGlobals() {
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
  global.Chess = require(path.join(ROOT, 'engine.js'));
}

function bootApp() {
  setupGlobals();
  vm.runInThisContext(fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8'), { filename: 'app.js' });
}

function $(id) { return byId[id]; }
function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

// Board is 800x800 with 100px squares; White at the bottom unless flipped.
function point(name, flipped) {
  var f = name.charCodeAt(0) - 97, r = +name[1] - 1;
  var col = flipped ? 7 - f : f, row = flipped ? r : 7 - r;
  return { clientX: col * 100 + 50, clientY: row * 100 + 50 };
}
function ev(p, extra) {
  return Object.assign({ pointerId: 1, pointerType: 'touch', button: 0, clientX: p.clientX, clientY: p.clientY }, extra || {});
}
async function tap(sq, flipped) {
  var p = point(sq, flipped);
  $('board').dispatch('pointerdown', ev(p));
  $('board').dispatch('pointerup', ev(p));
  await wait(5);
}
async function tapMove(from, to, flipped) { await tap(from, flipped); await tap(to, flipped); await wait(5); }
async function drag(from, to, flipped) {
  var a = point(from, flipped), b = point(to, flipped);
  var lifted = { clientX: b.clientX, clientY: b.clientY + 60 }; // piece floats 0.6 square above the finger
  $('board').dispatch('pointerdown', ev(a));
  $('board').dispatch('pointermove', ev({ clientX: a.clientX + 20, clientY: a.clientY + 20 }));
  $('board').dispatch('pointermove', ev(lifted));
  $('board').dispatch('pointerup', ev(lifted));
  await wait(5);
}
function saved() { return JSON.parse(store['ch.game.v1'] || 'null'); }
function status() { return $('status-text').textContent; }
function labelClass() {
  var s = $('status-text').children.filter(function (c) { return c.className; })[0];
  return s ? s.className : null;
}

(async function () {
  bootApp();
  check('starts on home screen', $('home').cls.has('hidden'), false);

  // ---- Two players
  $('btn-2p').dispatch('click');
  check('2p: game screen shown', $('game').cls.has('hidden'), false);
  check('2p: status at start', status(), 'White goes first');
  check('2p: undo disabled at start', $('btn-undo').disabled, true);

  await tapMove('e2', 'e4');
  check('tap-tap move', saved().moves, ['e2e4']);
  check('status after move', status(), "Black's turn");
  check('last move hidden by default', $('arrows').children.length, 0);
  $('btn-last').dispatch('click');
  check('last-move toggle on draws arrow', $('arrows').children.length, 1);

  await drag('g8', 'f6');
  check('drag move', saved().moves, ['e2e4', 'g8f6']);
  var knightPath = $('arrows').children[0].children[0].getAttribute('d');
  check('knight arrow turns a corner', knightPath.split('L').length, 3);

  await tapMove('e1', 'e3'); // illegal: king can't jump

  await tap('d2');
  check('selecting a piece shows its moves', $('dots').children.length, 2);
  $('game').dispatch('pointerdown', ev({ clientX: 400, clientY: 900 })); // below the board
  check('tapping off the board cancels the selection', $('dots').children.length, 0);
  await tap('d4');
  check('no move after cancelling', saved().moves, ['e2e4', 'g8f6']);

  await drag('d2', 'd6'); // invalid destination
  check('drag to an invalid square cancels the selection', $('dots').children.length, 0);
  await tap('d4');
  check('no move after a cancelled drag', saved().moves, ['e2e4', 'g8f6']);
  var d2 = point('d2');
  $('board').dispatch('pointerdown', ev(d2));
  $('board').dispatch('pointermove', ev({ clientX: d2.clientX + 20, clientY: d2.clientY + 20 }));
  $('board').dispatch('pointerup', ev({ clientX: 400, clientY: 1000 })); // off the board
  await wait(5);
  check('drag off the board cancels the selection', $('dots').children.length, 0);
  check('illegal move ignored', saved().moves, ['e2e4', 'g8f6']);

  $('btn-undo').dispatch('click');
  check('undo one move', saved().moves, ['e2e4']);
  check('undo disabled after use', $('btn-undo').disabled, true);

  $('btn-last').dispatch('click');
  check('last-move toggle off clears arrow', $('arrows').children.length, 0);
  $('btn-last').dispatch('click');
  check('last-move toggle on', $('arrows').children.length, 1);

  // ---- Fool's mate
  $('btn-quit').dispatch('click');
  check('quit asks to confirm mid-game', $('modal').cls.has('hidden'), false);
  $('modal-ok').dispatch('click');
  check('quit returns home', $('home').cls.has('hidden'), false);
  $('btn-2p').dispatch('click');
  await tapMove('f2', 'f3'); await tapMove('e7', 'e5'); await tapMove('g2', 'g4'); await tapMove('d8', 'h4');
  check('checkmate detected', status(), 'Checkmate! Black wins');
  check('checkmate label is red', labelClass(), 'label-mate');
  check('play again shown', $('btn-again').cls.has('hidden'), false);
  await tapMove('a2', 'a3');
  check('no moves after game over', saved().moves.length, 4);

  // ---- Check label
  $('btn-again').dispatch('click');
  await tapMove('e2', 'e4'); await tapMove('f7', 'f6'); await tapMove('d1', 'h5');
  check('check shown after whose turn', status(), "Black's turn · Check!");
  check('check label is orange', labelClass(), 'label-check');

  // ---- Castling shows two arrows
  $('btn-quit').dispatch('click'); $('modal-ok').dispatch('click');
  $('btn-2p').dispatch('click');
  for (var mv of [['e2', 'e4'], ['e7', 'e5'], ['g1', 'f3'], ['b8', 'c6'], ['f1', 'c4'], ['g8', 'f6'], ['e1', 'g1']]) {
    await tapMove(mv[0], mv[1]);
  }
  check('castling played', saved().moves[6], 'e1g1');
  check('castling draws king + rook arrows', $('arrows').children.length, 2);

  // ---- Promotion with choice
  $('btn-quit').dispatch('click'); $('modal-ok').dispatch('click');
  $('btn-2p').dispatch('click');
  for (var mv2 of [['a2', 'a4'], ['b7', 'b5'], ['a4', 'b5'], ['a7', 'a6'], ['b5', 'a6'], ['c8', 'b7'], ['a6', 'b7'], ['b8', 'c6']]) {
    await tapMove(mv2[0], mv2[1]);
  }
  await tapMove('b7', 'a8');
  check('promotion asks for a piece', $('promo').cls.has('hidden'), false);
  $('promo-choices').children[3].dispatch('click'); // 4th choice = knight
  await wait(5);
  check('promotion to chosen piece', saved().moves[8], 'b7a8n');

  // ---- Save / restore
  var before = saved();
  bootApp();
  check('restores saved game', saved().moves, before.moves);
  check('restored to game screen', $('game').cls.has('hidden'), false);
  check('reopening asks to resume', $('resume').cls.has('hidden'), false);
  await tapMove('h7', 'h6'); // Black to move
  check('board locked until you choose', saved().moves, before.moves);
  $('resume-ok').dispatch('click');
  check('Resume closes the dialog', $('resume').cls.has('hidden'), true);
  await tapMove('h7', 'h6');
  check('play continues after resuming', saved().moves.length, before.moves.length + 1);

  bootApp();
  $('resume-new').dispatch('click');
  check('New Game goes to the home screen', $('game').cls.has('hidden'), true);
  check('...and drops the old game', saved(), null);

  // A finished game (fool's mate) is not reopened.
  $('btn-2p').dispatch('click');
  for (var mv3 of [['f2', 'f3'], ['e7', 'e5'], ['g2', 'g4'], ['d8', 'h4']]) await tapMove(mv3[0], mv3[1]);
  check('checkmate reached', status(), 'Checkmate! Black wins');
  bootApp();
  check('a finished game reopens on the home screen', $('game').cls.has('hidden'), true);
  check('...without asking to resume', !byId.resume || byId.resume.cls.has('hidden'), true);
  check('...and its save is cleared', saved(), null);
  $('btn-2p').dispatch('click'); // the next section quits a game first

  // ---- Versus computer as Black (board flipped, computer moves first)
  $('btn-quit').dispatch('click'); $('modal-ok').dispatch('click');
  var blackBtn = new El('button'); blackBtn.setAttribute('data-value', '8');
  $('seg-color').dispatch('click', { target: blackBtn });
  $('btn-cpu').dispatch('click');
  check('computer to move first', status(), 'Computer goes first…');
  await wait(900);
  check('computer made first move', saved().moves.length, 1);
  check('then my turn', status(), 'Your turn');
  var pos = new Chess.Position(); pos.playUci(saved().moves[0]);
  var reply = Chess.moveToUci(pos.legalMoves()[0]);
  await tapMove(reply.slice(0, 2), reply.slice(2, 4), true);
  check('my move on flipped board', saved().moves[1], reply);
  await wait(900);
  check('computer replied', saved().moves.length, 3);
  check('undo available (takes back 2)', $('btn-undo').disabled, false);
  $('btn-undo').dispatch('click');
  check('undo takes back my move and the reply', saved().moves.length, 1);

  if (failures) { console.log('\n' + failures + ' FAILED'); process.exit(1); }
  console.log('\nall passed');
  process.exit(0);
})().catch(function (e) { console.error(e); process.exit(1); });
