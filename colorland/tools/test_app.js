#!/usr/bin/env node
/*
 * Game-flow test for app.js without a browser: a minimal fake DOM, with the
 * board drawn at 1 screen pixel per board unit, so a square's x/y is where to tap.
 * Run:  node colorland/tools/test_app.js
 * Checks the flow (drawing, tapping and dragging, misses and the glow, bridges,
 * snails and their colors, no going back, winning, the computer, save/resume), not looks:
 * test those in a real browser.
 */
'use strict';
var fs = require('fs');
var path = require('path');
var vm = require('vm');

var ROOT = path.join(__dirname, '..');
var CL = require(path.join(ROOT, 'engine.js'));
var B = CL.buildBoard(), SQ = B.squares;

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
  this.cls = new Set(); this.parentNode = null; this.text = ''; this.html = '';
  this.scrollTop = 0; this.disabled = false; this.checked = false;
  var self = this;
  this.classList = {
    add: function () { for (var i = 0; i < arguments.length; i++) self.cls.add(arguments[i]); },
    remove: function () { for (var i = 0; i < arguments.length; i++) self.cls.delete(arguments[i]); },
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
  get innerHTML() { return this.html; },
  set innerHTML(v) { this.children.forEach(function (c) { c.parentNode = null; }); this.children = []; this.html = String(v); },
  get textContent() { return this.text + this.children.map(function (c) { return c.textContent; }).join(''); },
  set textContent(v) { this.children = []; this.text = String(v); },
  get lastElementChild() { return this.children[this.children.length - 1] || null; },
  get offsetWidth() { return 100; },
  appendChild: function (c) {
    if (c.parentNode) c.parentNode.removeChild(c);
    c.parentNode = this; this.children.push(c); return c;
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
  getBoundingClientRect: function () { return { left: 0, top: 0, width: 400, height: 600, right: 400, bottom: 600 }; },
  querySelectorAll: function () { return []; },
  closest: function () { return this; }
};

var store = {}, byId = {}, winListeners = {};
function bootApp() {
  byId = {}; winListeners = {};
  ['resume', 'modal', 'win', 'banner', 'game'].forEach(function (id) { byId[id] = new El('div'); byId[id].cls.add('hidden'); });
  global.document = {
    getElementById: function (id) { return byId[id] || (byId[id] = new El('div')); },
    createElement: function (t) { return new El(t); },
    createElementNS: function (ns, t) { return new El(t); },
    addEventListener: function () {}
  };
  global.window = global;
  global.__clSpeed = 0;
  global.addEventListener = function (t, fn) { (winListeners[t] = winListeners[t] || []).push(fn); };
  global.localStorage = {
    getItem: function (k) { return k in store ? store[k] : null; },
    setItem: function (k, v) { store[k] = String(v); },
    removeItem: function (k) { delete store[k]; }
  };
  global.location = { hostname: 'localhost', protocol: 'http:' };
  global.ColorLand = CL;
  vm.runInThisContext(fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8'), { filename: 'app.js' });
}

function $(id) { return byId[id]; }
function wait(ms) { return new Promise(function (r) { setTimeout(r, ms === undefined ? 40 : ms); }); }
function saved() { return JSON.parse(store['cl.game.v1'] || 'null'); }
function shown(id) { return !!byId[id] && !byId[id].cls.has('hidden'); }
function deckReady() { return $('deck').cls.has('ready') && !$('deck').disabled; }
function glowing() { return $('fx').children.some(function (c) { return c.cls.has('glow'); }); }
function tap(idx) { $('board-svg').dispatch('click', { clientX: SQ[idx].x, clientY: SQ[idx].y }); }
function winEv(t, x, y) { (winListeners[t] || []).forEach(function (fn) { fn({ pointerId: 1, clientX: x, clientY: y }); }); }
// Pawns are found by their animal (the app reorders them so the current one is on top).
var EMOJI = { fox: '🦊', frog: '🐸' };
function pawnEl(i) {
  var e = EMOJI[saved().players[i].animal];
  return $('pawns').children.filter(function (c) { return c.html.indexOf(e) >= 0; })[0];
}
function rememberPawns() {}
function target() { var s = saved(); return CL.outcome(B, s.players[s.turn].pos, s.card, s.noBack).target; }
function wrongSquare(not) { for (var i = 1; i < SQ.length; i++) if (i !== not && SQ[i].type === 'color' && i !== saved().players[saved().turn].pos) return i; }

// A saved game: players [animal, pos, cpu?], with `card` on top of the deck or already drawn.
function makeSave(players, opts) {
  opts = opts || {};
  var deck = CL.makeDeck(), take = function (c) { deck.splice(deck.indexOf(c), 1); return c; };
  var s = {
    players: players.map(function (p) { return { animal: p[0], pos: p[1], cpu: !!p[2], stuck: !!p[3] }; }),
    deck: [], discard: [], turn: opts.turn || 0, card: null, misses: opts.misses || 0, noBack: !!opts.noBack, winner: -1
  };
  if (opts.drawn) s.card = take(opts.drawn);
  var top = (opts.next || []).map(take);
  if (!opts.drawn && !top.length) s.discard.push(take('s0')); // so the game counts as started
  s.deck = deck.concat(top.reverse()); // the last card is drawn first
  return s;
}
function goHomeNow() { $('btn-quit').dispatch('click'); $('modal-ok').dispatch('click'); }
function bootWith(s) { store['cl.game.v1'] = JSON.stringify(s); bootApp(); rememberPawns(); }

(async function () {
  bootApp();
  check('starts on the home screen', shown('home') && !shown('game'), true);
  check('no settings saved until something changes', JSON.parse(store['cl.settings.v1'] || 'null'), null);

  // ----- Home: picking animals -----
  var setPlayers = function (v) { var b = new El('button'); b.setAttribute('data-value', v); $('seg-players').dispatch('click', { target: b }); };
  setPlayers('3');
  var st = JSON.parse(store['cl.settings.v1']);
  check('3 players: picks filled in', st.picks, ['fox', 'frog', 'bunny']);
  $('animals').children[1].dispatch('click'); // frog off
  check('tapping a picked animal removes it', JSON.parse(store['cl.settings.v1']).picks, ['fox', 'bunny']);
  check('Play needs enough animals', $('btn-play').disabled, true);
  $('animals').children[9].dispatch('click'); // tiger
  check('tapping another adds it', JSON.parse(store['cl.settings.v1']).picks, ['fox', 'bunny', 'tiger']);
  $('animals').children[4].dispatch('click'); // bear replaces the last
  check('when full, a new animal replaces the last pick', JSON.parse(store['cl.settings.v1']).picks, ['fox', 'bunny', 'bear']);
  check('Play enabled', $('btn-play').disabled, false);
  check('no going back is on by default', [$('opt-noback').checked, $('noback-text').textContent],
    [true, 'Picture cards never send anyone backward']);
  $('opt-noback').checked = false;
  $('opt-noback').dispatch('change');
  check('no going back off: text follows', $('noback-text').textContent, 'Picture cards can send players backward');
  check('...and off is remembered', JSON.parse(store['cl.settings.v1']).noBack, false);
  $('opt-noback').checked = true;
  $('opt-noback').dispatch('change');
  check('...and back on', $('noback-text').textContent, 'Picture cards never send anyone backward');
  // The rest of these games run with it off, so a backward picture moves you back.
  $('opt-noback').checked = false;
  $('opt-noback').dispatch('change');
  setPlayers('cpu');
  check('vs computer keeps the first pick', JSON.parse(store['cl.settings.v1']).picks, ['fox']);

  // ----- vs computer -----
  $('btn-play').dispatch('click');
  rememberPawns();
  check('game screen shown', shown('game'), true);
  var s = saved();
  check('you and the computer', [s.players.length, s.players[0].animal, s.players[0].cpu, s.players[1].cpu], [2, 'fox', false, true]);
  check('computer has another animal', s.players[1].animal !== 'fox', true);
  check('you go first: the deck is waiting', deckReady(), true);
  check('two chips', $('strip').children.length, 2);
  tap(5);
  check('tapping squares before drawing does nothing', saved().players[0].pos, 0);

  $('deck').dispatch('click');
  check('drawing takes a card', saved().card !== null, true);
  await wait();
  var t = target();
  check('deck stops waiting once drawn', deckReady(), false);
  check('your pawn bounces', pawnEl(0).cls.has('mover'), true);

  var w = wrongSquare(t);
  tap(w);
  check('a wrong square is a miss', [saved().misses, saved().players[0].pos], [1, 0]);
  check('no glow after one miss', glowing(), false);
  tap(w);
  check('second miss: the right square glows', [saved().misses, glowing()], [2, true]);
  tap(0);
  check('tapping your own square is not a miss', saved().misses, 2);

  tap(t);
  await wait();
  s = saved();
  check('the right square moves you', s.players[0].pos, CL.landing(B, t).final);
  check('glow gone', glowing(), false);
  check('computer took its turn, back to you', [s.turn, s.players[1].pos > 0 || s.discard.length === 2, deckReady()], [0, true, true]);

  // Dragging your pawn.
  $('deck').dispatch('click');
  await wait();
  t = target();
  var from = SQ[saved().players[0].pos];
  $('board-svg').dispatch('pointerdown', { pointerId: 1, pointerType: 'touch', button: 0, clientX: from.x, clientY: from.y });
  winEv('pointermove', SQ[t].x, SQ[t].y);
  winEv('pointerup', SQ[t].x, SQ[t].y);
  await wait();
  check('dragging your pawn to the right square moves it', saved().players[0].pos, CL.landing(B, t).final);

  // Quit asks first.
  $('btn-quit').dispatch('click');
  check('quit asks first', shown('modal'), true);
  $('modal-cancel').dispatch('click');
  check('cancel keeps the game', !!saved(), true);

  // ----- Reopening: resume -----
  var before = saved();
  bootApp();
  check('unfinished game reopens asking to resume', [shown('game'), shown('resume')], [true, true]);
  check('deck locked until you choose', deckReady(), false);
  $('resume-ok').dispatch('click');
  check('Resume: play on', [shown('resume'), deckReady(), saved().players[0].pos], [false, true, before.players[0].pos]);

  // ----- Bridge -----
  var br = B.bridgeList[0], c = 's' + SQ[br.from].color, posBefore = br.from - 1;
  while (CL.cardTarget(B, posBefore, c) !== br.from) posBefore--;
  bootWith(makeSave([['fox', posBefore], ['frog', 0]], { drawn: c }));
  $('resume-ok').dispatch('click');
  await wait();
  tap(br.from);
  await wait();
  check('landing on a bridge climbs it', saved().players[0].pos, br.to);
  check("frog's turn next", saved().turn, 1);

  // ----- Snail: stuck until one of its two colors -----
  var sn = Number(Object.keys(B.snails)[0]), pair = B.snails[sn];
  var notPair = [0, 1, 2, 3, 4, 5].filter(function (x) { return pair.indexOf(x) < 0; })[0];
  c = 's' + SQ[sn].color;
  var frogCard = 's' + notPair;
  bootWith(makeSave([['fox', sn - 1], ['frog', 0]], { drawn: c, next: [frogCard, 's' + notPair, frogCard, 's' + pair[1]] }));
  $('resume-ok').dispatch('click');
  await wait();
  tap(sn);
  await wait();
  s = saved();
  check('landing on a snail: stuck', [s.players[0].pos, s.players[0].stuck, s.turn], [sn, true, 1]);
  check('snail shown on the pawn', pawnEl(0).cls.has('stuck'), true);
  async function frogPlays() { $('deck').dispatch('click'); await wait(); tap(target()); await wait(); }
  await frogPlays();
  check("fox's turn: its card space shows the two colors", [saved().turn, $('card').innerHTML.indexOf('want') >= 0], [0, true]);
  $('deck').dispatch('click');
  await wait(60);
  s = saved();
  check('another color: still stuck, turn over', [s.players[0].pos, s.players[0].stuck, s.turn], [sn, true, 1]);
  await frogPlays();
  $('deck').dispatch('click');
  await wait();
  t = target();
  check('one of its colors: free to move', t, CL.cardTarget(B, sn, 's' + pair[1]));
  tap(t);
  await wait();
  s = saved();
  check('...moves off the snail, not stuck any more', [s.players[0].pos, s.players[0].stuck], [CL.landing(B, t).final, false]);

  // ----- No going back -----
  // Stuck on a snail: a picture behind you is thrown away and you draw again (no miss).
  bootWith(makeSave([['fox', sn, false, true], ['frog', 0]], { drawn: 'l0', noBack: true }));
  $('resume-ok').dispatch('click');
  await wait(60);
  s = saved();
  check('stuck + no going back: backward picture redrawn, still your turn', [s.card, s.turn, s.players[0].stuck, deckReady()], [null, 0, true, true]);

  bootWith(makeSave([['fox', 60], ['frog', 0]], { drawn: 'l0', noBack: true }));
  $('resume-ok').dispatch('click');
  await wait(60);
  s = saved();
  check('no going back: a backward picture is thrown away', [s.card, s.players[0].pos, s.turn, s.discard.indexOf('l0') >= 0], [null, 60, 0, true]);
  check('...and you draw again', deckReady(), true);

  // Without the setting it sends you back.
  bootWith(makeSave([['fox', 60], ['frog', 0]], { drawn: 'l0' }));
  $('resume-ok').dispatch('click');
  await wait();
  tap(B.landmarks[0]);
  await wait();
  check('a backward picture moves you back', saved().players[0].pos, B.landmarks[0]);

  // A forward picture.
  bootWith(makeSave([['fox', 60], ['frog', 0]], { drawn: 'l5', noBack: true }));
  $('resume-ok').dispatch('click');
  await wait();
  tap(B.landmarks[5]);
  await wait();
  check('a forward picture card', saved().players[0].pos, B.landmarks[5]);

  // ----- Winning -----
  var near = B.finish - 1;
  bootWith(makeSave([['fox', near], ['frog', 3]], { drawn: 's' + SQ[near].color }));
  $('resume-ok').dispatch('click');
  await wait();
  check('one square from the end: the card goes to the star', target(), B.finish);
  tap(B.finish);
  await wait(600);
  check('reaching the star: celebration', shown('win'), true);
  check('winner shown', $('win-animal').textContent, '🦊');
  check('confetti', $('confetti').children.length > 0, true);
  check('finished game not saved', saved(), null);
  $('btn-again').dispatch('click');
  s = saved();
  check('Play Again: same players, fresh start', [s.players.map(function (p) { return [p.animal, p.pos]; }), shown('win')], [[['fox', 0], ['frog', 0]], false]);

  // ----- Computer finishing the game -----
  bootWith(makeSave([['fox', 3], ['frog', near, true]], { turn: 1, drawn: 's' + SQ[near].color }));
  $('resume-ok').dispatch('click');
  await wait(600);
  check('computer can win too', [shown('win'), $('win-animal').textContent], [true, '🐸']);
  $('btn-home').dispatch('click');
  check('Home from the celebration', shown('home'), true);

  // Computer waits for the Resume dialog.
  bootWith(makeSave([['fox', 3], ['frog', 5, true]], { turn: 1 }));
  await wait();
  check('computer waits while the dialog is up', saved().players[1].pos, 5);
  $('resume-ok').dispatch('click');
  await wait();
  check('computer plays after Resume', [saved().turn, deckReady()], [0, true]);

  bootApp();
  $('resume-new').dispatch('click');
  check('New Game goes home and drops the save', [shown('home'), saved()], [true, null]);

  // Who starts: random with only people, always you against the computer.
  setPlayers('3');
  var firsts = {}, realRandom = Math.random;
  [0.1, 0.5, 0.9].forEach(function (r) {
    Math.random = function () { return r; };
    $('btn-play').dispatch('click');
    Math.random = realRandom;
    firsts[saved().turn] = true;
    goHomeNow();
  });
  check('people only: any player can start', Object.keys(firsts).sort(), ['0', '1', '2']);
  Math.random = function () { return 0.9; };
  setPlayers('cpu');
  $('btn-play').dispatch('click');
  Math.random = realRandom;
  check('vs computer: you always start', [saved().turn, saved().players[0].cpu], [0, false]);
  goHomeNow();

  setPlayers('2');
  $('btn-play').dispatch('click');
  bootApp();
  check('a game with nothing played reopens on the home screen', [shown('home'), shown('resume')], [true, false]);

  store['cl.game.v1'] = '{"players":';
  bootApp();
  check('a damaged save is ignored', [shown('home'), shown('resume')], [true, false]);

  console.log(failures ? failures + ' failed' : 'all passed');
  process.exit(failures ? 1 : 0);
})().catch(function (e) { console.error(e); process.exit(1); });
