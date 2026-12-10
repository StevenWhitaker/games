#!/usr/bin/env node
/*
 * Smoke test for app.js without a browser: a minimal fake DOM, then simulated
 * taps and drags. Run:  node codebreaker/tools/test_app.js
 * Checks game flow (placing pegs, checking, winning, losing, 2 players,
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
  this.children = []; this.style = { setProperty: function () {} }; this.attrs = {}; this.listeners = {};
  this.cls = new Set(); this.parentNode = null; this.text = ''; this.disabled = false;
  this.html = ''; this.rect = null;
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
  get innerHTML() { return this.html; },
  set innerHTML(v) { this.children.forEach(function (c) { c.parentNode = null; }); this.children = []; this.html = String(v); },
  get textContent() { return this.text + this.children.map(function (c) { return c.textContent; }).join(''); },
  set textContent(v) { this.children = []; this.text = String(v); },
  appendChild: function (c) { c.parentNode = this; this.children.push(c); return c; },
  addEventListener: function (t, fn) { (this.listeners[t] = this.listeners[t] || []).push(fn); },
  dispatch: function (t, ev) {
    ev = ev || {};
    ev.target = ev.target || this;
    ev.preventDefault = function () {};
    var n = this;
    while (n) { (n.listeners[t] || []).forEach(function (fn) { fn(ev); }); n = n.parentNode; }
  },
  click: function () { this.dispatch('click'); },
  focus: function () {}, blur: function () {},
  scrollIntoView: function (opts) { scrolled = { el: this, smooth: opts.behavior === 'smooth' }; },
  setAttribute: function (k, v) { this.attrs[k] = String(v); },
  getAttribute: function (k) { return this.attrs[k] === undefined ? null : this.attrs[k]; },
  getBoundingClientRect: function () {
    return this.rect || { left: 0, right: 0, top: 0, bottom: 0, width: 0, height: 0 };
  },
  querySelectorAll: function (sel) {
    var tag = sel.toUpperCase(), out = [];
    (function walk(n) { n.children.forEach(function (c) { if (c.tagName === tag) out.push(c); walk(c); }); })(this);
    return out;
  },
  closest: function (sel) {
    var n = this;
    while (n && n.tagName !== sel.toUpperCase()) n = n.parentNode;
    return n;
  }
};

var store = {};
var scrolled = null; // the last element scrolled into view
var byId = {};
var docListeners = {};
function bootApp() {
  byId = {}; docListeners = {};
  global.document = {
    getElementById: function (id) { return byId[id] || (byId[id] = new El('div')); },
    createElement: function (t) { return new El(t); },
    addEventListener: function (t, fn) { (docListeners[t] = docListeners[t] || []).push(fn); }
  };
  global.window = global;
  // Hidden in index.html to start with.
  ['setup', 'game', 'resume', 'modal', 'result', 'ghost'].forEach(function (id) { document.getElementById(id).cls.add('hidden'); });
  // The option buttons are in index.html.
  [['seg-slots', ['4', '5', '6']], ['seg-level', ['easy', 'hard']]].forEach(function (s) {
    s[1].forEach(function (v) {
      var b = new El('button'); b.setAttribute('data-value', v); document.getElementById(s[0]).appendChild(b);
    });
  });
  global.innerWidth = 390;
  global.addEventListener = function () {};
  global.localStorage = {
    getItem: function (k) { return k in store ? store[k] : null; },
    setItem: function (k, v) { store[k] = String(v); },
    removeItem: function (k) { delete store[k]; }
  };
  global.location = { hostname: 'localhost', protocol: 'http:' };
  ['engine.js', 'app.js'].forEach(function (f) {
    var code = fs.readFileSync(path.join(ROOT, f), 'utf8');
    vm.runInThisContext('(function (module) {' + code + '\n}).call(window, undefined);', { filename: f });
  });
}

function $(id) { return byId[id]; }
function saved() { return JSON.parse(store['cb.game.v1'] || 'null'); }
function seg(id, v) { $(id).children.filter(function (b) { return b.getAttribute('data-value') === v; })[0].click(); }
function walk(n, fn) { n.children.forEach(function (c) { fn(c); walk(c, fn); }); }

// The fillable slots in a box, laid out in a line: slot i spans x 100+50i .. 140+50i, y 500..540.
function slots(box) {
  var out = [];
  walk(box, function (c) { if (c.getAttribute('data-slot') !== null) out[Number(c.getAttribute('data-slot'))] = c; });
  out.forEach(function (s, i) { s.rect = { left: 100 + 50 * i, right: 140 + 50 * i, top: 500, bottom: 540, width: 40, height: 40 }; });
  return out;
}
function slotColors(box) {
  return slots(box).map(function (s) {
    var p = s.children.filter(function (c) { return c.cls.has('peg'); })[0];
    return !p ? null : p.cls.has('covered') ? '?' : Number(p.getAttribute('data-color'));
  });
}
function paletteEl(box, c) { return box.children[c]; }

// Pointer events. A finger's peg floats 38px above it, so a finger drops 38px below the target.
function down(target, x, y, type) { target.dispatch('pointerdown', { clientX: x, clientY: y, pointerType: type || 'touch' }); }
function docEvent(t, x, y) { (docListeners[t] || []).forEach(function (fn) { fn({ clientX: x, clientY: y }); }); }
function slotX(i) { return 120 + 50 * i; }
// Drags a palette color (by finger) to slot i, or to (x, y) on the screen when i is null.
function dragColor(box, palette, c, i, x, y) {
  slots(box);
  down(paletteEl(palette, c), 120, 700);
  docEvent('pointermove', 130, 650);
  if (i !== null) { x = slotX(i); y = 520; }
  docEvent('pointermove', x, y + 38);
  docEvent('pointerup', x, y + 38);
}
function dragSlot(box, from, to, x, y) {
  var s = slots(box)[from];
  down(s.children[0], slotX(from), 520);
  docEvent('pointermove', slotX(from) + 10, 540);
  if (to !== null) { x = slotX(to); y = 520; }
  docEvent('pointermove', x, y + 38);
  docEvent('pointerup', x, y + 38);
}
function tapColor(palette, c) { down(paletteEl(palette, c), 120, 700); docEvent('pointerup', 121, 701); }
function rowsOf() { return $('rows').children; }
function marksOf(row) {
  var out = [];
  walk(row, function (c) { if (c.cls.has('mark')) out.push(Array.from(c.cls).filter(function (k) { return k !== 'mark'; })[0]); });
  return out;
}
function secret() {
  var out = [];
  walk($('secret'), function (c) { if (c.cls.has('peg')) out.push(c.cls.has('covered') ? '?' : Number(c.getAttribute('data-color'))); });
  return out;
}
function setCode(code) { var g = saved(); g.code = code; store['cb.game.v1'] = JSON.stringify(g); }

var R = 0, O = 1, Y = 2, G = 3, B = 4, P = 5;

bootApp();
check('starts on the home screen', [$('home').cls.has('hidden'), $('game').cls.has('hidden')], [false, true]);
check('4 slots and Easy to start', [$('seg-slots').children[0].cls.has('active'), $('seg-level').children[0].cls.has('active')], [true, true]);
check('Easy is described', /^10 guesses\. Each peg/.test($('level-desc').textContent), true);
seg('seg-level', 'hard');
check('Hard is described', /^12 guesses\. You're told how many/.test($('level-desc').textContent), true);
seg('seg-slots', '5');
check('options saved', JSON.parse(store['cb.settings.v1']), { slots: 5, level: 'hard' });
bootApp();
check('options kept after reopening', [$('seg-slots').children[1].cls.has('active'), $('seg-level').children[1].cls.has('active')], [true, true]);
check('version shown', $('version').textContent, 'v1.0.1');
check('a palette of six', [$('palette').children.length, $('setup-palette').children.length], [6, 6]);
check('each color has its symbol', $('palette').children.every(function (p) { return /<svg/.test(p.innerHTML); }), true);

// ----- 1 player, Easy, 4 slots -----
seg('seg-level', 'easy');
seg('seg-slots', '4');
$('btn-1p').click();
check('game screen shown', $('home').cls.has('hidden'), true);
var g = saved();
check('a 4-peg code was picked', [g.mode, g.slots, g.level, g.code.length], ['1p', 4, 'easy', 4]);
check('10 rows', rowsOf().length, 10);
check('the code is covered', secret(), ['?', '?', '?', '?']);
check('info line', $('game-info').textContent, 'Easy · Guess 1 of 10');
check('the first row is active', [rowsOf()[0].cls.has('active'), rowsOf()[1].cls.has('active')], [true, false]);
check('Check and Clear start off', [$('btn-check').disabled, $('btn-clear').disabled], [true, true]);

// Play a known code: R B G Y.
setCode([R, B, G, Y]);
store['cb.game.v1'] = JSON.stringify(Object.assign(saved(), { guesses: [[P, P, P, P]] }));
bootApp();
check('reopening mid-game asks to resume', $('resume').cls.has('hidden'), false);
check('...with its current row scrolled into view right away', [scrolled.el === rowsOf()[1], scrolled.smooth], [true, false]);
dragColor($('rows'), $('palette'), R, 0);
check('no playing until Resume', saved().current, [null, null, null, null]);
$('resume-ok').click();
check('the second row is active', rowsOf()[1].cls.has('active'), true);
dragColor($('rows'), $('palette'), R, 2);
check('placing a peg scrolls smoothly to its row', [scrolled.el === rowsOf()[1], scrolled.smooth], [true, true]);
check('drag a color into a slot', slotColors($('rows')), [null, null, R, null]);
check('the dragged peg is shown, then put away', $('ghost').cls.has('hidden'), true);
check('the row is saved as it is filled in', saved().current, [null, null, R, null]);
check('Clear turns on', $('btn-clear').disabled, false);
dragColor($('rows'), $('palette'), B, 2);
check('dropping on a filled slot replaces it', slotColors($('rows')), [null, null, B, null]);
dragColor($('rows'), $('palette'), Y, null, 300, 200);
check('dropping a color away from the row does nothing', slotColors($('rows')), [null, null, B, null]);
dragColor($('rows'), $('palette'), G, 0);
dragColor($('rows'), $('palette'), O, null, slotX(1) + 8, 520 + 30);
check('a near miss still lands in the nearest slot', slotColors($('rows')), [G, O, B, null]);
dragSlot($('rows'), 2, 0);
check('dragging a placed peg onto another swaps them', slotColors($('rows')), [B, O, G, null]);
dragSlot($('rows'), 1, 3);
check('...or moves it to an empty slot', slotColors($('rows')), [B, null, G, O]);
dragSlot($('rows'), 3, null, 200, 150);
check('dragging a peg off the row takes it out', slotColors($('rows')), [B, null, G, null]);
var s0 = slots($('rows'))[0];
down(s0.children[0], slotX(0), 520); docEvent('pointerup', slotX(0) + 1, 521);
check('tapping a placed peg takes it out', slotColors($('rows')), [null, null, G, null]);
tapColor($('palette'), B);
check('...and a tapped color fills that gap', slotColors($('rows')), [B, null, G, null]);
tapColor($('palette'), Y);
check('tapping a color fills the first empty slot', slotColors($('rows')), [B, Y, G, null]);
check("Check waits for a full row", $('btn-check').disabled, true);
tapColor($('palette'), R);
check('...then turns on', $('btn-check').disabled, false);
tapColor($('palette'), P);
check('a tap with the row full does nothing', slotColors($('rows')), [B, Y, G, R]);
$('btn-clear').click();
check('Clear empties the row', slotColors($('rows')), [null, null, null, null]);
[R, G, P, B].forEach(function (c) { tapColor($('palette'), c); });
$('btn-check').click();
check('the guess is kept', saved().guesses[1], [R, G, P, B]);
check('Easy: a mark on each peg (none for no match)', marksOf(rowsOf()[1]), ['exact', 'near', 'near']);
check('the marks are on the right pegs', rowsOf()[1].children[1].children.map(function (h) { return h.children.length; }), [2, 2, 1, 2]);
check('the new row pops in', rowsOf()[1].cls.has('new'), true);
check('after a guess, scrolls smoothly to the next row', [scrolled.el === rowsOf()[2], scrolled.smooth], [true, true]);
check('the next row is active and empty', [rowsOf()[2].cls.has('active'), slotColors($('rows'))], [true, [null, null, null, null]]);
check('info counts up', $('game-info').textContent, 'Easy · Guess 3 of 10');
check('the legend', /Right spot.*Right color, wrong spot/.test($('legend').innerHTML), true);

// The keyboard: 1-6 add colors, Backspace takes the last out, Enter checks.
function typeKey(k) { (docListeners.keydown || []).forEach(function (fn) { fn({ key: k }); }); }
typeKey('1'); typeKey('6'); typeKey('Backspace'); typeKey('5'); typeKey('4'); typeKey('3');
check('computer keyboard places colors', slotColors($('rows')), [R, B, G, Y]);
typeKey('Enter');
check('won', $('result-text').textContent, 'You cracked the code!');
check('...in 3 guesses', $('result-sub').textContent, 'In 3 guesses');
check('code shown', secret(), [R, B, G, Y]);
check('at the end, the last guess is scrolled into view', scrolled.el === rowsOf()[2], true);
check('palette hidden, result shown', [$('controls').cls.has('hidden'), $('result').cls.has('hidden')], [true, false]);
check('no active row', rowsOf().some(function (r) { return r.cls.has('active'); }), false);
tapColor($('palette'), R);
check('no placing pegs after the end', saved().current, [null, null, null, null]);
bootApp();
check('a finished game is not reopened', $('game').cls.has('hidden'), true);

// ----- Winning on the 8th guess: the winning row is scrolled to -----
seg('seg-level', 'easy');
$('btn-1p').click();
setCode([R, B, G, Y]);
store['cb.game.v1'] = JSON.stringify(Object.assign(saved(), { guesses: [[P, P, P, P]] }));
bootApp();
$('resume-ok').click();
for (var n8 = 0; n8 < 6; n8++) ['6', '6', '6', '6', 'Enter'].forEach(typeKey);
check('row 8 is scrolled to', [scrolled.el === rowsOf()[7], scrolled.smooth], [true, true]);
['1', '5', '4', '3'].forEach(typeKey);
$('btn-check').click();
check('won on the 8th guess', $('result-sub').textContent, 'In 8 guesses');
check('...and the winning row is scrolled to', [scrolled.el === rowsOf()[7], scrolled.smooth], [true, true]);
$('btn-home').click();

// ----- Losing, on Hard with 6 slots -----
seg('seg-level', 'hard');
seg('seg-slots', '6');
$('btn-1p').click();
check('12 rows', rowsOf().length, 12);
check('info for Hard', $('game-info').textContent, 'Hard · Guess 1 of 12');
setCode([R, R, O, Y, G, B]);
store['cb.game.v1'] = JSON.stringify(Object.assign(saved(), { guesses: [[P, P, P, P, P, P]] }));
bootApp();
$('resume-ok').click();
[R, O, R, P, P, Y].forEach(function (c) { tapColor($('palette'), c); });
$('btn-check').click();
// R O R P P Y vs R R O Y G B: 1 right spot; O, R, Y in the wrong spots.
var hard = marksOf(rowsOf()[1]);
check('Hard: blacks first, then whites, in a box', hard, ['exact', 'near', 'near', 'near', 'blank', 'blank']);
check('...not on the pegs', rowsOf()[1].children[1].children.every(function (h) { return h.children.length === 1; }), true);
for (var i = 0; i < 10; i++) {
  [P, P, P, P, P, O].forEach(function (c) { tapColor($('palette'), c); });
  $('btn-check').click();
}
check('lost after 12', $('result-text').textContent, 'Out of guesses!');
check('code revealed', secret(), [R, R, O, Y, G, B]);
check('...and said so', $('result-sub').textContent, 'The secret code is shown at the top.');
check('info line at the end', $('game-info').textContent, 'Hard');
$('btn-again').click();
check('Play Again: a new game', [saved().guesses.length, rowsOf().length], [0, 12]);

// ----- Quitting -----
$('btn-quit').click();
check('quit before any guess needs no confirmation', $('game').cls.has('hidden'), true);
$('btn-1p').click();
[R, R, R, R, R, R].forEach(function (c) { tapColor($('palette'), c); });
$('btn-check').click();
$('btn-quit').click();
check('quit mid-game asks first', $('modal').cls.has('hidden'), false);
$('modal-cancel').click();
check('cancel keeps the game', saved().guesses.length, 1);
$('btn-quit').click();
$('modal-ok').click();
check('quit goes home', [$('game').cls.has('hidden'), saved()], [true, null]);

// ----- 2 players -----
seg('seg-level', 'easy');
seg('seg-slots', '4');
$('btn-2p').click();
check('code screen', $('setup').cls.has('hidden'), false);
check('info on the code screen', $('setup-info').textContent, 'Easy · 4 slots');
check('Start waits for a full code', $('setup-go').disabled, true);
dragColor($('setup-row'), $('setup-palette'), G, 1);
check('placed pegs are hidden', slotColors($('setup-row')), [null, '?', null, null]);
$('setup-eye').click();
check('Show reveals them', [slotColors($('setup-row')), $('setup-eye').textContent], [[null, G, null, null], 'Hide']);
tapColor($('setup-palette'), Y); tapColor($('setup-palette'), Y); tapColor($('setup-palette'), P);
dragSlot($('setup-row'), 3, 0);
check('drag and swap on the code screen too', slotColors($('setup-row')), [P, G, Y, Y]);
$('setup-clear').click();
check('Clear empties it', slotColors($('setup-row')), [null, null, null, null]);
[P, G, Y, Y].forEach(function (c) { tapColor($('setup-palette'), c); });
check('repeats allowed', $('setup-go').disabled, false);
$('setup-go').click();
check('2-player game starts', [$('game').cls.has('hidden'), saved().mode, saved().code], [false, '2p', [P, G, Y, Y]]);
check('the code is covered', secret(), ['?', '?', '?', '?']);
[P, G, Y, Y].forEach(function (c) { tapColor($('palette'), c); });
$('btn-check').click();
check('guesser wins', [$('result-text').textContent, $('result-sub').textContent], ['Code cracked!', 'In 1 guess. Amazing!']);
check('button offers a new code', $('btn-again').textContent, 'New Code');
$('btn-again').click();
check('New Code goes back to the code screen, empty', [$('setup').cls.has('hidden'), slotColors($('setup-row'))], [false, [null, null, null, null]]);
$('setup-back').click();
check('Back goes home', $('home').cls.has('hidden'), false);

// A damaged save is ignored.
store['cb.game.v1'] = JSON.stringify({ mode: '1p', slots: 4, level: 'easy', code: [1, 2, 9, 1], guesses: [[1, 1, 1, 1]] });
bootApp();
check('bad save: home screen', $('game').cls.has('hidden'), true);
check('bad save cleared', saved(), null);

console.log(failures ? failures + ' failed' : 'all passed');
process.exit(failures ? 1 : 0);
