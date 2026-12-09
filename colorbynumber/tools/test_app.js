#!/usr/bin/env node
/*
 * Smoke test for app.js without a browser: a minimal fake DOM and canvas, then
 * simulated taps, drags and pinches. Run:  node colorbynumber/tools/test_app.js
 * Checks the flow (home rows, coloring, wrong numbers, finishing, saving and
 * restoring, generating, deleting, restarting, zooming), not looks: test those
 * in a real browser.
 */
'use strict';
var fs = require('fs');
var path = require('path');
var vm = require('vm');

var ROOT = path.join(__dirname, '..');
var SETS = require('./pixel_sets.js');
var failures = 0;
function check(name, got, want) {
  var ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) failures++;
  console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : '  got ' + JSON.stringify(got) + ', want ' + JSON.stringify(want)));
}

// ---------- Fake DOM ----------
var STAGE = { width: 400, height: 600 };
function Ctx2D() {
  var noop = function () {};
  var self = this;
  ['setTransform', 'fillRect', 'clearRect', 'drawImage', 'beginPath', 'moveTo', 'lineTo', 'closePath', 'fill',
    'stroke', 'fillText', 'save', 'restore', 'putImageData', 'rect', 'clip'].forEach(function (m) { self[m] = noop; });
  this.createPattern = function () { return {}; };
  this.createImageData = function (w, h) { return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; };
}
function El(tag) {
  this.tagName = (tag || 'div').toUpperCase();
  this.children = []; this.style = { setProperty: function (k, v) { this[k] = v; } };
  this.attrs = {}; this.listeners = {}; this.cls = new Set(); this.parentNode = null; this.text = '';
  this.scrollLeft = 0; this.offsetWidth = 100;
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
  if (this.tagName === 'CANVAS') {
    this.width = 300; this.height = 150;
    this._ctx = new Ctx2D();
  }
}
El.prototype = {
  get className() { return Array.from(this.cls).join(' '); },
  set className(v) { this.cls = new Set(String(v).split(/\s+/).filter(Boolean)); },
  get innerHTML() { return this.html || ''; },
  set innerHTML(v) { this.children.forEach(function (c) { c.parentNode = null; }); this.children = []; this.html = v; },
  get textContent() { return this.text + this.children.map(function (c) { return c.textContent; }).join(''); },
  set textContent(v) { this.children = []; this.text = String(v); },
  appendChild: function (c) { c.parentNode = this; this.children.push(c); return c; },
  insertBefore: function (c, ref) {
    var i = ref ? this.children.indexOf(ref) : -1;
    c.parentNode = this;
    if (i < 0) this.children.push(c); else this.children.splice(i, 0, c);
    return c;
  },
  removeChild: function (c) { this.children.splice(this.children.indexOf(c), 1); c.parentNode = null; return c; },
  addEventListener: function (t, fn) { (this.listeners[t] = this.listeners[t] || []).push(fn); },
  dispatch: function (t, ev) {
    ev = ev || {};
    ev.type = t;
    ev.target = ev.target || this;
    ev.preventDefault = function () {};
    (this.listeners[t] || []).forEach(function (fn) { fn(ev); });
  },
  click: function () { this.dispatch('click', { target: this }); },
  setAttribute: function (k, v) { this.attrs[k] = String(v); },
  getAttribute: function (k) { return this.attrs[k] === undefined ? null : this.attrs[k]; },
  getBoundingClientRect: function () { return { left: 0, top: 0, width: STAGE.width, height: STAGE.height, right: STAGE.width, bottom: STAGE.height }; },
  setPointerCapture: function () {},
  scrollIntoView: function () {},
  getContext: function () { return this._ctx; },
  toDataURL: function (type) { return 'data:' + (type || 'image/png') + ';base64,AAAA'; },
  matches: function (sel) {
    if (sel === 'button') return this.tagName === 'BUTTON';
    if (sel === 'canvas') return this.tagName === 'CANVAS';
    var m = /^\.(\w+)\[([\w-]+)="([^"]*)"\]$/.exec(sel);
    if (m) return this.cls.has(m[1]) && this.attrs[m[2]] === m[3];
    if (sel[0] === '.') return this.cls.has(sel.slice(1));
    return false;
  },
  closest: function (sel) {
    for (var e = this; e; e = e.parentNode) if (e.matches && e.matches(sel)) return e;
    return null;
  },
  querySelectorAll: function (sel) {
    var out = [];
    (function walk(e) { e.children.forEach(function (c) { if (c.matches(sel)) out.push(c); walk(c); }); })(this);
    return out;
  },
  querySelector: function (sel) { return this.querySelectorAll(sel)[0] || null; }
};

var store = {};
var byId, body, hook;
function setupGlobals() {
  byId = {};
  body = new El('body');
  // Buttons that the app looks up by tag.
  global.document = {
    getElementById: function (id) {
      if (!byId[id]) {
        byId[id] = new El(/canvas/.test(id) ? 'canvas' : 'div');
        body.appendChild(byId[id]);
      }
      return byId[id];
    },
    createElement: function (t) { return new El(t); },
    createElementNS: function (ns, t) { return new El(t); },
    querySelector: function (sel) { return body.querySelector(sel); },
    addEventListener: function () {},
    visibilityState: 'visible'
  };
  global.window = global;
  global.devicePixelRatio = 2;
  global.requestAnimationFrame = function (fn) { return setTimeout(function () { fn(performance.now()); }, 0); };
  global.localStorage = {
    getItem: function (k) { return k in store ? store[k] : null; },
    setItem: function (k, v) { store[k] = String(v); },
    removeItem: function (k) { delete store[k]; }
  };
  global.location = { hostname: 'localhost', protocol: 'http:', href: 'http://localhost/colorbynumber/' };
  global.addEventListener = function () {};
  global.CBN_TEST_HOOK = function (h) { hook = h; };
  // The detail buttons in the Generate sheet.
  var seg = document.getElementById('seg-detail');
  ['0', '1', '2'].forEach(function (v) { var b = new El('button'); b.setAttribute('data-value', v); seg.appendChild(b); });
  ['canvas', 'gen-canvas'].forEach(function (id) { document.getElementById(id); });
  var gp = new El('div');
  gp.appendChild(document.getElementById('gen-canvas'));
}

function bootApp() {
  setupGlobals();
  ['engine.js', 'generators.js'].concat(SETS.files, ['app.js']).forEach(function (f) {
    vm.runInThisContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), { filename: f });
  });
}
function $(id) { return byId[id]; }
function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
function hidden(id) { return $(id).cls.has('hidden'); }

// Screen point of region r in the current view.
function pointOf(r) {
  var cur = hook.cur(), v = hook.view;
  return { clientX: v.ox + cur.pic.lx[r] * v.s, clientY: v.oy + cur.pic.ly[r] * v.s };
}
var T = 1000;
function ev(p, id, extra) {
  T += 200;
  return Object.assign({ pointerId: id || 1, pointerType: 'touch', button: 0, timeStamp: T, clientX: p.clientX, clientY: p.clientY }, extra || {});
}
function tapRegion(r) {
  var p = pointOf(r), cv = $('canvas');
  cv.dispatch('pointerdown', ev(p));
  T -= 150; // lift quickly: a tap
  cv.dispatch('pointerup', ev(p));
}
function selectColor(c) {
  var sw = $('palette').children[c];
  $('palette').dispatch('click', { target: sw });
}
function rowOf(key) { return body.querySelector('.row[data-section="' + key + '"]'); }

(async function main() {
  bootApp();

  // ---------- Home ----------
  var rows = $('sections').querySelectorAll('.section').length;
  check('home shows a row per pixel art set and 6 generated sections', rows, SETS.length + 6);
  check('one "Pixel Art" heading over the pixel art rows', $('sections').querySelectorAll('.group').length, 1);
  var ART = SETS[0].art, PXROW = 'px-' + SETS[0].key;
  SETS.forEach(function (set) {
    check('pixel art row ' + set.key + ' has every picture', rowOf('px-' + set.key).children.length, set.art.length);
  });
  check('a generated row has Generate New and 8 pictures', rowOf('glass').children.length, 9);
  check('first tile of a generated row is Generate New', rowOf('glass').children[0].cls.has('new'), true);

  // ---------- Coloring pixel art ----------
  rowOf(PXROW).children[0].click();
  var cur = hook.cur();
  check('opening a tile shows the coloring screen', [hidden('home'), hidden('paint')], [true, false]);
  check('it opened the first picture', cur.id, 'px.' + ART[0].id);
  check('its name is shown at the top', $('paint-name').textContent, ART[0].name);
  check('the first color is selected', cur.selected, 0);
  var pic = cur.pic;
  var r0 = -1, rWrong = -1;
  for (var r = 0; r < pic.count; r++) {
    if (pic.color[r] === 0 && r0 < 0) r0 = r;
    if (pic.color[r] !== 0 && rWrong < 0) rWrong = r;
  }
  var sw0 = $('palette').children[0], left0 = pic.colorTotal[0] - cur.colorDone[0];
  check('each color says how many are left', sw0.left.textContent, left0 + ' left');
  check('the selected color is marked', sw0.cls.has('selected'), true);
  function striped(r) { return cur.mask32[pic.pix[pic.start[r]]] !== 0; }
  check('the spaces left in the selected color are striped', striped(r0), true);
  tapRegion(r0);
  check('...and a colored one is not', striped(r0), false);
  check('tapping a space of the selected color fills it', cur.filled[r0], 1);
  check('...and counts down what is left', sw0.left.textContent, (left0 - 1) + ' left');
  tapRegion(rWrong);
  check('tapping a space of another color does not', cur.filled[rWrong], 0);
  check('other colors\' spaces are not striped', striped(rWrong), false);
  check('...and points out its color', $('palette').children[pic.color[rWrong]].cls.has('pulse'), true);
  tapRegion(r0);
  check('tapping a filled space changes nothing', cur.filledCount, 1);
  check('the progress bar moves as you color', $('progress-fill').style.width, (100 / pic.workTotal).toFixed(2) + '%');

  // Drag along a row of cells: fills the selected color's cells it crosses.
  selectColor(pic.color[rWrong]);
  var c = pic.color[rWrong], y = Math.floor(pic.ly[rWrong]), xs = [];
  for (var x = 0; x < pic.w; x++) { var id = pic.ids[y * pic.w + x]; if (id >= 0 && pic.color[id] === c && !cur.filled[id]) xs.push(id); }
  var a = pointOf(xs[0]), b = pointOf(xs[xs.length - 1]), cv = $('canvas');
  cv.dispatch('pointerdown', ev(a));
  cv.dispatch('pointermove', ev({ clientX: (a.clientX + b.clientX) / 2, clientY: a.clientY }));
  cv.dispatch('pointermove', ev(b));
  cv.dispatch('pointerup', ev(b));
  var dragFilled = xs.filter(function (q) { return cur.filled[q]; }).length;
  check('dragging fills every cell of that color it crosses', dragFilled, xs.length);

  // Pinch: two fingers zoom without coloring anything.
  var before = cur.filledCount, s0 = hook.view.s;
  cv.dispatch('pointerdown', ev({ clientX: 150, clientY: 300 }, 1));
  cv.dispatch('pointerdown', ev({ clientX: 250, clientY: 300 }, 2));
  cv.dispatch('pointermove', ev({ clientX: 100, clientY: 300 }, 1));
  cv.dispatch('pointermove', ev({ clientX: 300, clientY: 300 }, 2));
  cv.dispatch('pointerup', ev({ clientX: 100, clientY: 300 }, 1));
  cv.dispatch('pointerup', ev({ clientX: 300, clientY: 300 }, 2));
  check('pinching apart zooms in', hook.view.s > s0 * 1.5, true);
  check('pinching colors nothing', cur.filledCount, before);
  $('btn-fit').click();
  await wait(400);
  check('the fit button zooms back out', Math.abs(hook.view.s - s0) < 1e-6, true);
  // Zoomed in at the bottom-right corner, Fit must head straight back: the middle of the
  // screen stays over the picture the whole way (it used to swing far past the corner).
  hook.view.s = s0 * 8;
  hook.view.ox = STAGE.width / 2 - pic.w * 0.95 * hook.view.s;
  hook.view.oy = STAGE.height / 2 - pic.h * 0.95 * hook.view.s;
  var worst = 0, poll = setInterval(function () {
    var v = hook.view, px = (STAGE.width / 2 - v.ox) / v.s, py = (STAGE.height / 2 - v.oy) / v.s;
    worst = Math.max(worst, px / pic.w, py / pic.h);
  }, 2);
  $('btn-fit').click();
  await wait(420);
  clearInterval(poll);
  check('zooming out from a corner doesn\'t swing past it', worst <= 0.951, true);
  check('...and ends fitted', Math.abs(hook.view.s - s0) < 1e-6, true);
  // Tapping "N left" on a color picks it and zooms to one of its spaces.
  var cLeft = pic.color[rWrong] === 0 ? 1 : 0, swL = $('palette').children[cLeft];
  $('palette').dispatch('click', { target: swL.left });
  await wait(450);
  check('tapping "left" picks that color', cur.selected, cLeft);
  check('...and zooms in to one', hook.view.s > s0, true);
  $('btn-fit').click();
  await wait(400);

  // Finish it: every color, every space.
  for (c = 0; c < pic.numbered; c++) {
    selectColor(c);
    for (r = 0; r < pic.count; r++) if (pic.color[r] === c && !cur.filled[r]) tapRegion(r);
  }
  check('coloring everything finishes the picture', cur.done, true);
  check('progress says Finished!', $('paint-progress').textContent, 'Finished!');
  check('the progress bar is full and green', [$('progress-fill').style.width, $('progress-bar').cls.has('finished')], ['100.00%', true]);
  await wait(800);
  check('the Finished! sheet shows', hidden('done'), false);
  var saved = JSON.parse(store['cbn.p.px.' + ART[0].id]);
  check('a finished picture is saved as done', saved.done, true);
  $('done-home').click();
  check('More Pictures goes home', hidden('home'), false);
  check('its tile has a check mark', !!rowOf(PXROW).children[0].querySelector('.check'), true);

  // ---------- Saving and restoring part-way ----------
  rowOf('mandala').children[1].click();
  cur = hook.cur();
  var mid = cur.id, filledIds = [];
  for (r = 0; r < cur.pic.count && filledIds.length < 5; r++) {
    if (cur.pic.color[r] === cur.selected && !cur.pic.free[r]) { tapRegion(r); if (cur.filled[r]) filledIds.push(r); }
  }
  check('shapes pictures color by tapping too', filledIds.length, 5);
  $('btn-back').click();
  check('progress is saved on the way home', JSON.parse(store['cbn.p.' + mid]).n, 5);
  check('no thumbnail image is saved (tiles are drawn from the progress)', store['cbn.t.' + mid], undefined);
  check('the tile shows a progress bar', !!rowOf('mandala').children[1].querySelector('.bar-fill'), true);

  bootApp(); // reopen the app
  rowOf('mandala').children[1].click();
  cur = hook.cur();
  check('reopening restores the coloring', filledIds.every(function (q) { return cur.filled[q] === 1; }) && cur.filledCount === 5, true);

  // Tapping outside the menu closes it.
  $('btn-menu').click();
  check('the menu opens', hidden('menu'), false);
  $('menu').dispatch('pointerdown', { target: $('menu') });
  $('menu').dispatch('click', { target: $('menu') });
  check('tapping outside the menu closes it', hidden('menu'), true);
  $('btn-menu').click();
  $('menu').dispatch('pointerdown', { target: $('menu-restart') });
  $('menu').dispatch('click', { target: $('menu') });
  check('...but not a drag that started inside it', hidden('menu'), false);
  $('menu-cancel').click();

  // Restart.
  $('btn-menu').click();
  check('Delete is not offered for built-in pictures', hidden('menu-delete'), true);
  $('menu-restart').click();
  $('confirm-ok').click();
  check('Restart clears it', cur.filledCount, 0);
  $('btn-back').click();
  check('a restarted picture keeps no progress', store['cbn.p.' + mid], undefined);

  // ---------- Generate New ----------
  rowOf('quilts').children[0].click();
  check('Generate New opens its sheet', hidden('gen'), false);
  check('it starts at Simple', $('seg-detail').children[0].cls.has('active'), true);
  await wait(400);
  check('each detail level shows how many spaces it has', [0, 1, 2].map(function (d) { return /^\d+ spaces$/.test($('count-' + d).textContent); }), [true, true, true]);
  check('the title is the name box, inviting a name', $('gen-name').getAttribute('placeholder'), 'New Quilt \u270E');
  var segD = $('seg-detail');
  segD.dispatch('click', { target: segD.children[2] });
  check('the detail choice is not remembered', store['cbn.settings'], undefined);
  $('gen-another').click();
  // Colors: a color set, then one color changed by itself.
  var chips = $('gen-schemes').querySelectorAll('.scheme');
  check('color sets are offered, with Original first', [chips.length > 5, chips[0].getAttribute('data-scheme')], [true, '']);
  check('Original is chosen to start with', chips[0].cls.has('active'), true);
  check('New Picks is off for the original colors', $('gen-repick').disabled, true);
  var ocean = chips.filter(function (b) { return b.getAttribute('data-scheme') === 'ocean'; })[0];
  $('gen-schemes').dispatch('click', { target: ocean });
  check('choosing a color set marks it', ocean.cls.has('active'), true);
  check('...and is not remembered', store['cbn.settings'], undefined);
  function dotColors() { return $('gen-colors').querySelectorAll('.pick-dot').map(function (d) { return d.style.background; }); }
  check('New Picks is on with a color set', $('gen-repick').disabled, false);
  var oceanColors = dotColors();
  $('gen-repick').click();
  check('New Picks can choose other colors from the set', dotColors().length, oceanColors.length);
  var dots = $('gen-colors').querySelectorAll('.pick-dot');
  check('the picture\'s colors are shown to change one by one', dots.length > 1, true);
  var firstOrig = dots[0].getAttribute('data-orig');
  $('gen-colors').dispatch('click', { target: dots[0] });
  check('tapping one opens the color picker', hidden('pick'), false);
  var pinkDot = $('pick-grid').children.filter(function (b) { return b.getAttribute('data-hex') === '#ec4899'; })[0];
  $('pick-grid').dispatch('click', { target: pinkDot });
  check('picking a color closes the picker', hidden('pick'), true);
  $('gen-name').value = '   My   Lovely Quilt for Grandma Rose!!   ';
  check('the picked color is used', dotColors()[0], '#ec4899');
  $('gen-colors').dispatch('click', { target: $('gen-colors').querySelectorAll('.pick-dot')[0] });
  check('the picker offers the color it had before', hidden('pick-original'), false);
  var autoColor = $('pick-original').getAttribute('data-hex');
  $('pick-original').click();
  check('Back to Original restores it', dotColors()[0], autoColor);
  $('gen-colors').dispatch('click', { target: $('gen-colors').querySelectorAll('.pick-dot')[0] });
  check('...and is not offered when it already has it', hidden('pick-original'), true);
  $('pick-grid').dispatch('click', { target: pinkDot });
  var beforeShuffle = dotColors();
  $('gen-shuffle').click();
  check('Shuffle keeps the same colors, yours included', dotColors().slice().sort(), beforeShuffle.slice().sort());
  check('...in a different order', dotColors().join() !== beforeShuffle.join(), true);
  var pinkDotNow = $('gen-colors').querySelectorAll('.pick-dot')[dotColors().indexOf('#ec4899')];
  $('gen-colors').dispatch('click', { target: pinkDotNow });
  check('a hand-picked color keeps its original when shuffled', $('pick-original').getAttribute('data-hex'), autoColor);
  $('pick-cancel').click();
  // Where the picked color went, for the checks below.
  firstOrig = $('gen-colors').querySelectorAll('.pick-dot')[dotColors().indexOf('#ec4899')].getAttribute('data-orig');
  $('gen-ok').click();
  cur = hook.cur();
  check('Color It! opens the new picture', /^g\.quilts\.2\.\d+$/.test(cur.id), true);
  var cmap = JSON.parse(store['cbn.c.' + cur.id]);
  check('your colors are saved with it', cmap[firstOrig], '#ec4899');
  check('...and used', cur.pic.palette.indexOf('#ec4899') >= 0, true);
  check('the rest come from the color set', Object.keys(cmap).length > 1, true);
  var newId = cur.id;
  check('the name you gave it is saved, tidied and cut to 24 letters', JSON.parse(store['cbn.n.' + newId]), 'My Lovely Quilt for Gran');
  check('...and shown while coloring', $('paint-name').textContent, 'My Lovely Quilt for Gran');
  $('btn-menu').click();
  $('menu-rename').click();
  $('rename-input').value = '';
  $('rename-ok').click();
  check('renaming to nothing goes back to its kind', $('paint-name').textContent, 'Quilt');
  check('...and forgets the name', store['cbn.n.' + newId], undefined);
  check('it is added to your pictures', JSON.parse(store['cbn.mine']).quilts, [newId]);
  check('its tile goes first in the row', rowOf('quilts').children[1].getAttribute('data-id'), newId);
  check('with no name, its tile shows the detail level', rowOf('quilts').children[1].querySelector('.name').textContent, 'Detailed');
  check('a divider separates your pictures from the built-in ones', rowOf('quilts').children[2].cls.has('divider'), true);
  tapRegion((function () { for (var q = 0; q < cur.pic.count; q++) if (cur.pic.color[q] === cur.selected && !cur.pic.free[q]) return q; })());
  $('btn-menu').click();
  check('Delete is offered for your own pictures', hidden('menu-delete'), false);
  $('menu-delete').click();
  $('confirm-ok').click();
  check('Delete removes it from your pictures', JSON.parse(store['cbn.mine']).quilts, []);
  check('...and its progress', store['cbn.p.' + newId], undefined);
  check('...and its colors', store['cbn.c.' + newId], undefined);
  check('...and its name', store['cbn.n.' + newId], undefined);
  check('...and its tile', rowOf('quilts').children.length, 9);
  check('...and the divider, with none of yours left', !!rowOf('quilts').querySelector('.divider'), false);
  check('...and goes home', hidden('home'), false);

  // ---------- Long press on a tile at home ----------
  rowOf('quilts').children[0].click();
  $('gen-ok').click();
  cur = hook.cur();
  var id2 = cur.id;
  tapRegion((function () { for (var q = 0; q < cur.pic.count; q++) if (cur.pic.color[q] === cur.selected && !cur.pic.free[q]) return q; })());
  $('btn-back').click();
  async function longPress(tile) {
    tile.dispatch('pointerdown', { pointerType: 'touch', button: 0, clientX: 10, clientY: 10 });
    await wait(650);
    tile.dispatch('pointerup', { pointerType: 'touch', clientX: 10, clientY: 10 });
    tile.click(); // the click after a long press must not open the picture
  }
  var t2 = rowOf('quilts').children[1];
  await longPress(t2);
  check('long-pressing your picture opens its menu', hidden('menu'), false);
  check('...without opening the picture', hidden('home'), false);
  check('...offering Rename, Restart and Delete', [hidden('menu-rename'), $('menu-restart').disabled, hidden('menu-delete')], [false, false, false]);
  $('menu-rename').click();
  check('Rename opens with the current name', [hidden('rename'), $('rename-input').value], [false, '']);
  $('rename-input').value = '  Sunny  Day ';
  $('rename-ok').click();
  check('Rename saves the new name', [hidden('rename'), JSON.parse(store['cbn.n.' + id2])], [true, 'Sunny Day']);
  check('...and shows it on the tile', rowOf('quilts').children[1].querySelector('.name').textContent, 'Sunny Day');
  await longPress(rowOf('quilts').children[1]);
  $('menu-restart').click();
  $('confirm-ok').click();
  check('Restart from home clears its progress', store['cbn.p.' + id2], undefined);
  check('...and keeps the picture', rowOf('quilts').children[1].getAttribute('data-id'), id2);
  await longPress(rowOf('quilts').children[1]);
  check('Restart is off for a picture not started', $('menu-restart').disabled, true);
  $('menu-delete').click();
  $('confirm-ok').click();
  check('Delete from home removes the tile and divider', [rowOf('quilts').children.length, !!rowOf('quilts').querySelector('.divider')], [9, false]);
  await longPress(rowOf('glass').children[1]);
  check('a built-in picture\'s menu has no Delete or Rename', [hidden('menu-delete'), hidden('menu-rename')], [true, true]);
  $('menu-cancel').click();
  rowOf('glass').children[1].click();
  check('a normal tap after a long press still opens', hidden('paint'), false);
  $('btn-back').click();

  // ---------- Every section's pictures open ----------
  var opened = 0, bad = [];
  ['creatures', 'glass', 'flowers', 'landscapes'].forEach(function (k) {
    var row = rowOf(k);
    row.children[1].click();
    var cc = hook.cur();
    if (cc && cc.pic.workTotal > 0) opened++; else bad.push(k);
    $('btn-back').click();
  });
  check('a picture from each other section opens', bad, []);

  console.log(failures ? failures + ' FAILED' : 'all passed');
  process.exit(failures ? 1 : 0);
})().catch(function (e) { console.error(e); process.exit(1); });
