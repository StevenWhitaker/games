#!/usr/bin/env node
/*
 * Smoke test for app.js without a browser: a minimal fake DOM, then simulated
 * taps and drags on an 800x800 board. Run:  node checkers/tools/test_app.js
 * Checks game flow (moves, compulsory and multi-jumps, undo, winning, computer,
 * save/restore), not looks: test those in a real browser.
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
  global.Checkers = require(path.join(ROOT, 'engine.js'));
}

function bootApp() {
  setupGlobals();
  vm.runInThisContext(fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8'), { filename: 'app.js' });
}

function $(id) { return byId[id]; }
function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

// Board is 800x800 with 100px squares; Black at the bottom unless flipped.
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
// Is a move dot shown on the named square?
function dotAt(name, flipped) {
  var f = name.charCodeAt(0) - 97, r = +name[1] - 1;
  var col = flipped ? 7 - f : f, row = flipped ? r : 7 - r;
  return $('dots').children.some(function (d) {
    return d.style.left === (col * 12.5) + '%' && d.style.top === (row * 12.5) + '%';
  });
}
// Play a whole move given as text, e.g. "c3-d4" or "a1xc3xe5": tap the piece,
// then each square along the way that has a dot (normally just the last).
async function play(text, flipped) {
  var sqs = text.split(/[-x]/);
  await tap(sqs[0], flipped);
  for (var i = 1; i < sqs.length; i++) if (dotAt(sqs[i], flipped)) await tap(sqs[i], flipped);
  await wait(5);
}
async function drag(from, to, flipped) {
  var a = point(from, flipped), b = point(to, flipped);
  var lifted = { clientX: b.clientX, clientY: b.clientY + 60 }; // piece floats 0.6 square above the finger
  $('board').dispatch('pointerdown', ev(a));
  $('board').dispatch('pointermove', ev({ clientX: a.clientX + 20, clientY: a.clientY + 20 }));
  $('board').dispatch('pointermove', ev(lifted));
  $('board').dispatch('pointerup', ev(lifted));
  await wait(5);
}
function saved() { return JSON.parse(store['ck.game.v1'] || 'null'); }
function status() { return $('status-text').textContent; }
function labelClass() {
  var s = $('status-text').children.filter(function (c) { return c.className; })[0];
  return s ? s.className : null;
}
function marks(cls) { return $('marks').children.filter(function (c) { return c.cls.has(cls); }).length; }
function fadedPieces() { return $('pieces').children.filter(function (c) { return c.cls.has('taken'); }).length; }
function resumeWith(moves) {
  store['ck.game.v1'] = JSON.stringify({ mode: '2p', level: 'medium', human: 1, moves: moves, undoCount: 1 });
  bootApp();
  $('resume-ok').dispatch('click');
}

// Moves leading to positions the tests need (found by a random search).
var OPENING = ['a3-b4', 'b6-c5', 'g3-f4', 'c5xa3', 'c3-b4', 'd6-c5', 'b4xd6', 'e7xc5', 'e3-d4', 'c5xe3',
  'f2xd4', 'c7-d6', 'f4-g5', 'f6xh4', 'e1-f2', 'g7-f6', 'h2-g3', 'd6-e5', 'd2-e3', 'e5xc3', 'b2xd4',
  'd8-c7', 'e3-f4', 'h8-g7', 'f4-g5'];
// Red to move, with one double jump: h6xf4xh2.
var TO_DOUBLE = OPENING;
// Red to move, with two double jumps that start the same way: f6xd4xf2 or f6xd4xb2.
var TO_BRANCH = OPENING.concat(['h6xf4xh2', 'a1-b2', 'c7-b6', 'f2-g3', 'h4xf2', 'g1xe3', 'b8-c7', 'b2-c3',
  'h2-g1', 'd4-e5']);
// Red to move, with two jumps from f6 that both end on f2: f6xh4xf2 or f6xd4xf2.
var TO_SAME_END = ['e3-f4', 'f6-e5', 'f2-e3', 'e5-d4', 'c3xe5', 'e7-f6', 'f4-g5'];

(async function () {
  bootApp();
  check('starts on home screen', $('home').cls.has('hidden'), false);

  // ---- Two players
  $('btn-2p').dispatch('click');
  check('2p: game screen shown', $('game').cls.has('hidden'), false);
  check('2p: status at start', status(), 'Black goes first');
  check('2p: undo disabled at start', $('btn-undo').disabled, true);
  check('24 pieces on the board', $('pieces').children.length, 24);

  await tap('c3');
  check('selecting a piece shows its moves', $('dots').children.length, 2);
  await tap('d4');
  check('tap-tap move', saved().moves, ['c3-d4']);
  check('status after move', status(), "Red's turn");
  check('last move hidden by default', $('arrows').children.length, 0);
  $('btn-last').dispatch('click');
  check('last-move toggle on draws arrow', $('arrows').children.length, 1);

  await drag('f6', 'e5');
  check('drag move', saved().moves, ['c3-d4', 'f6-e5']);
  check('a jump is compulsory', status(), "Black's turn · Must jump!");
  check('must-jump label is orange', labelClass(), 'label-jump');
  check('the piece that must jump is marked', marks('must'), 1);
  check('the piece it must take is marked', marks('victim'), 1);

  await tapMove('b2', 'c3');
  check('a plain move is refused when a jump is on', saved().moves, ['c3-d4', 'f6-e5']);
  await tap('a3');
  check('a piece that cannot jump has no moves', $('dots').children.length, 0);

  await tap('d4');
  check('the jumping piece shows its landing square', $('dots').children.length, 1);
  $('game').dispatch('pointerdown', ev({ clientX: 400, clientY: 900 })); // below the board
  check('tapping off the board cancels the selection', $('dots').children.length, 0);
  await tap('f6');
  check('no move after cancelling', saved().moves.length, 2);

  await drag('d4', 'd6'); // invalid destination
  check('drag to an invalid square cancels the selection', $('dots').children.length, 0);
  var d4 = point('d4');
  $('board').dispatch('pointerdown', ev(d4));
  $('board').dispatch('pointermove', ev({ clientX: d4.clientX + 20, clientY: d4.clientY + 20 }));
  $('board').dispatch('pointerup', ev({ clientX: 400, clientY: 1000 })); // off the board
  await wait(5);
  check('drag off the board cancels the selection', $('dots').children.length, 0);
  check('no move after cancelled drags', saved().moves.length, 2);

  await tapMove('d4', 'f6');
  check('jump played', saved().moves[2], 'd4xf6');
  check("then Red's two forced recaptures are marked", [marks('must'), marks('victim')], [2, 1]);
  check('jumped piece removed', $('pieces').children.length, 23);
  check('captured piece shown beside the board', $('tray-bottom').children.length, 1);
  check('last move: arrow and a cross on the taken piece', $('arrows').children.length, 2);

  $('btn-undo').dispatch('click');
  check('undo one move', saved().moves, ['c3-d4', 'f6-e5']);
  check('undo disabled after use', $('btn-undo').disabled, true);
  check('undo puts the piece back', $('pieces').children.length, 24);

  $('btn-last').dispatch('click');
  check('last-move toggle off clears arrow', $('arrows').children.length, 0);

  // ---- Multi-jumps
  $('btn-quit').dispatch('click');
  check('quit asks to confirm mid-game', $('modal').cls.has('hidden'), false);
  $('modal-ok').dispatch('click');
  check('quit returns home', $('home').cls.has('hidden'), false);

  resumeWith(TO_DOUBLE);
  check('resumed position', status(), "Red's turn · Must jump!");
  check('a forced double jump marks both pieces it takes', [marks('must'), marks('victim')], [1, 2]);
  await tap('h6');
  check('a multi-jump: a ring on the next square, a dot where it ends', [dotAt('f4'), dotAt('h2')], [true, true]);
  check('...the ring is a ring', $('dots').children.map(function (d) { return d.cls.has('via'); }).sort(), [false, true]);
  await tap('f4');
  check('tapping the middle square stops there', saved().moves.length, TO_DOUBLE.length);
  check('...with the jumped piece faded', fadedPieces(), 1);
  check('...and only the end left to pick', [dotAt('h2'), $('dots').children.length], [true, 1]);
  await tap('h2');
  check('then tapping the end finishes the jump', saved().moves.slice(-1), ['h6xf4xh2']);
  $('btn-undo').dispatch('click');
  await tapMove('h6', 'f4');
  $('game').dispatch('pointerdown', ev({ clientX: 400, clientY: 900 }));
  check('tapping off the board after stopping partway takes it back', [fadedPieces(), $('dots').children.length], [0, 0]);
  await tapMove('h6', 'h2');
  check('tapping where the jump ends plays it', saved().moves.slice(-1), ['h6xf4xh2']);
  $('btn-undo').dispatch('click');
  var h6 = point('h6'), h2 = point('h2'), f4 = point('f4');
  $('board').dispatch('pointerdown', ev(h6));
  $('board').dispatch('pointermove', ev({ clientX: h6.clientX + 20, clientY: h6.clientY + 20 }));
  $('board').dispatch('pointermove', ev({ clientX: h2.clientX, clientY: h2.clientY + 60 }));
  check('dragging over the end also marks the square on the way', marks('drop'), 2);
  $('board').dispatch('pointermove', ev({ clientX: f4.clientX, clientY: f4.clientY + 60 }));
  check('over the ring, just that square', marks('drop'), 1);
  $('board').dispatch('pointercancel', ev(f4));
  check('marks cleared when the drag ends', marks('drop'), 0);
  await drag('h6', 'h2');
  check('dragging to where the jump ends plays it', saved().moves.slice(-1), ['h6xf4xh2']);

  resumeWith(TO_BRANCH);
  check('both forced double jumps marked in full', [marks('must'), marks('victim')], [1, 3]);
  await tap('f6');
  check('jumps that split show both ends and the shared square', [dotAt('d4'), dotAt('f2'), dotAt('b2')], [true, true, true]);
  var piecesBefore = $('pieces').children.length;
  await tap('b2');
  check('the chosen end is played', saved().moves.slice(-1), ['f6xd4xb2']);
  check('both jumped pieces removed', $('pieces').children.length, piecesBefore - 2);
  $('btn-undo').dispatch('click');
  await drag('f6', 'f2');
  check('the other end by dragging', saved().moves.slice(-1), ['f6xd4xf2']);

  resumeWith(TO_SAME_END);
  await tap('f6');
  check('two routes to one square: their first squares are offered instead',
    [dotAt('h4'), dotAt('d4'), dotAt('f2')], [true, true, false]);
  check('...marked as squares to jump through', $('dots').children.every(function (d) { return d.cls.has('via'); }), true);
  await tap('d4');
  check('the piece stops on the square chosen', saved().moves.length, TO_SAME_END.length);
  check('...and is shown there', $('pieces').children.some(function (c) {
    return c.style.left === '37.5%' && c.style.top === '50%' && c.cls.has('pc-rM');
  }), true);
  check('...the jumped piece faded', fadedPieces(), 1);
  check('...and the end of that route offered', [dotAt('f2'), $('dots').children.length], [true, 1]);
  $('game').dispatch('pointerdown', ev({ clientX: 400, clientY: 900 }));
  check('tapping off the board takes the half-made jump back', [fadedPieces(), $('dots').children.length], [0, 0]);
  await play('f6xd4xf2');
  check('route chosen by tapping through it', saved().moves.slice(-1), ['f6xd4xf2']);
  $('btn-undo').dispatch('click');
  await drag('f6', 'h4');
  await drag('h4', 'f2');
  check('route chosen by dragging through it', saved().moves.slice(-1), ['f6xh4xf2']);

  // ---- Winning: replay a finished game up to its last move, then play that.
  var game = null;
  while (!game) {
    var pos = new Checkers.Position(), list = [];
    for (var n = 0; n < 400 && !pos.status(); n++) {
      var m = Checkers.chooseMoveFromPosition(pos, n % 2 ? 'easy' : 'medium');
      list.push(Checkers.moveToText(m));
      pos.make(m);
    }
    var st = pos.status();
    if (st === 'nopieces' || st === 'blocked') game = { moves: list, winner: pos.turn === 1 ? 'Red' : 'Black' };
  }
  resumeWith(game.moves.slice(0, -1));
  await play(game.moves[game.moves.length - 1]);
  check('game won', status(), game.winner + ' wins');
  check('reason shown', /has no pieces left|can't move/.test($('status-sub').textContent), true);
  check('play again shown', $('btn-again').cls.has('hidden'), false);
  check('no moves after game over', saved().moves.length, game.moves.length);

  // ---- Save / restore
  $('btn-again').dispatch('click');
  await play('c3-d4');
  await play('f6-e5');
  var before = saved();
  bootApp();
  check('restores saved game', saved().moves, before.moves);
  check('restored to game screen', $('game').cls.has('hidden'), false);
  check('reopening asks to resume', $('resume').cls.has('hidden'), false);
  await play('d4xf6');
  check('board locked until you choose', saved().moves, before.moves);
  $('resume-ok').dispatch('click');
  check('Resume closes the dialog', $('resume').cls.has('hidden'), true);
  await play('d4xf6');
  check('play continues after resuming', saved().moves.length, before.moves.length + 1);

  bootApp();
  $('resume-new').dispatch('click');
  check('New Game goes to the home screen', $('game').cls.has('hidden'), true);
  check('...and drops the old game', saved(), null);

  // A finished game is not reopened.
  resumeWith(game.moves.slice(0, -1));
  await play(game.moves[game.moves.length - 1]);
  bootApp();
  check('a finished game reopens on the home screen', $('game').cls.has('hidden'), true);
  check('...without asking to resume', !byId.resume || byId.resume.cls.has('hidden'), true);
  check('...and its save is cleared', saved(), null);

  // ---- Versus computer as Red (board flipped, computer moves first)
  var redBtn = new El('button'); redBtn.setAttribute('data-value', '2');
  $('seg-color').dispatch('click', { target: redBtn });
  $('btn-cpu').dispatch('click');
  check('computer to move first', status(), 'Computer goes first…');
  await wait(900);
  check('computer made first move', saved().moves.length, 1);
  check('no jump marks while the computer moves', [marks('must'), marks('victim')], [0, 0]);
  check('then my turn', status().indexOf('Your turn'), 0);
  var p2 = new Checkers.Position(); p2.playText(saved().moves[0]);
  var reply = Checkers.moveToText(p2.legalMoves()[0]);
  await play(reply, true);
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
