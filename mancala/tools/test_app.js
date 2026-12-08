#!/usr/bin/env node
/*
 * Smoke test for app.js without a browser: a minimal fake DOM, then simulated
 * presses on an 800x480 board. Run:  node mancala/tools/test_app.js
 * Checks game flow (moves, extra turns, captures, undo, winning, computer,
 * save/restore), not looks: test those in a real browser.
 * Timers run 40x faster so the stone animations don't slow the test down.
 */
'use strict';
var fs = require('fs');
var path = require('path');
var vm = require('vm');

var ROOT = path.join(__dirname, '..');
var realSetTimeout = setTimeout;
global.setTimeout = function (fn, ms) { return realSetTimeout(fn, (ms || 0) / 40); };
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
  getBoundingClientRect: function () { return { left: 0, top: 0, width: 800, height: 480, right: 800, bottom: 480 }; },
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
  global.Mancala = require(path.join(ROOT, 'engine.js'));
  // The stones-per-pit buttons' little pit pictures.
  var seg = document.getElementById('seg-stones');
  seg.minis = [3, 4, 5].map(function (n) { var m = new El('span'); m.setAttribute('data-stones', String(n)); return m; });
  seg.querySelectorAll = function (sel) { return sel === '.mini-pit' ? seg.minis : []; };
}

function bootApp() {
  setupGlobals();
  vm.runInThisContext(fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8'), { filename: 'app.js' });
}

function $(id) { return byId[id]; }
function wait(ms) { return new Promise(function (r) { realSetTimeout(r, ms); }); }

var M = require(path.join(ROOT, 'engine.js'));
// Centre of a place on the 800x480 board (columns of 100, rows of 240).
function point(i) {
  var col = i === 13 ? 0 : i === 6 ? 7 : i < 6 ? i + 1 : 13 - i, row = i < 7 && i !== 6 ? 1 : 0;
  return { clientX: col * 100 + 50, clientY: row * 240 + 120 };
}
function ev(p, extra) {
  return Object.assign({ pointerId: 1, pointerType: 'touch', button: 0, clientX: p.clientX, clientY: p.clientY }, extra || {});
}
// Wait until nothing is moving (the board accepts input or the game is over).
async function settle() {
  for (var n = 0; n < 400; n++) {
    await wait(10);
    var busy = $('btn-undo').disabled && $('btn-again').cls.has('hidden') && !playable().length;
    if (!busy) return;
  }
}
async function tap(i) {
  var p = point(i);
  $('board').dispatch('pointerdown', ev(p));
  $('board').dispatch('pointerup', ev(p));
  await settle();
}
function cells() { return $('board').children.filter(function (c) { return c.cls.has('cell'); }); }
function cell(i) { return cells()[i]; }
// Bead colors in a place, as indexes: 0 red, 1 orange, 2 yellow, 3 green, 4 blue, 5 purple.
var COLORS = ['#e53935', '#fb8c00', '#fdd835', '#43a047', '#1e88e5', '#8e24aa'];
function colorsIn(i) { return cell(i).children[0].children.map(function (st) { return COLORS.indexOf(st.style.backgroundColor); }); }
function arrow() { return $('board').children.filter(function (c) { return c.attrs.id === 'arrows'; })[0]; }
// Number of points along the arrow's line (0 if there is no arrow).
function arrowPoints() {
  var g = arrow().children[0];
  return g ? g.children[0].attrs.d.split('L').length : 0;
}
function cellsWith(cls) {
  var out = [];
  cells().forEach(function (c, i) { if (c.cls.has(cls)) out.push(i); });
  return out;
}
function playable() { return cellsWith('playable'); }
function stonesIn(i) { return cell(i).children[0].children.length; }
function countOf(i) { return +([$('counts-bottom'), $('counts-top')].map(function (r) { return r.children; })
  .reduce(function (a, b) { return a.concat(b); })
  .filter(function (c) { return c.style.left === (point(i).clientX - 50) / 8 + '%' && (i < 7) === (c.parentNode === $('counts-bottom')); })[0].textContent); }
function saved() { return JSON.parse(store['mc.game.v1'] || 'null'); }
function status() { return $('status-text').textContent; }
function boardOf(moves, first, stones) {
  var p = new M.Position(stones || 4, first);
  moves.forEach(function (m) { p.play(m); });
  return p;
}
function resumeWith(g) {
  store['mc.game.v1'] = JSON.stringify(Object.assign({ mode: '2p', level: 'medium', stones: 4, first: 1, undoCount: 1 }, g));
  bootApp();
  $('resume-ok').dispatch('click');
}
// A finished game: random moves, Blue first.
function randomGame() {
  var p = new M.Position(3, 1), list = [];
  while (!p.over) {
    var legal = p.legalMoves(), m = legal[Math.floor(Math.random() * legal.length)];
    list.push(m); p.make(m);
  }
  return { moves: list, winner: p.winner() };
}

(async function () {
  bootApp();
  check('starts on home screen', $('home').cls.has('hidden'), false);
  check('stones-per-pit buttons show a pit with 3, 4 and 5 stones',
    $('seg-stones').minis.map(function (m) { return m.children.length; }), [3, 4, 5]);

  // ---- Two players (who goes first is random: force Blue by resuming)
  $('btn-2p').dispatch('click');
  check('2p: game screen shown', $('game').cls.has('hidden'), false);
  check('2p: someone goes first', /^(Blue|Orange) goes first$/.test(status()), true);
  check('2p: undo disabled at start', $('btn-undo').disabled, true);
  check('14 places on the board', cells().length, 14);
  check('each pit starts with one color, red to purple from its owner\'s left',
    [0, 1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 12].map(function (i) { var c = colorsIn(i); return c.every(function (x) { return x === c[0]; }) ? c[0] : -1; }),
    [0, 1, 2, 3, 4, 5, 0, 1, 2, 3, 4, 5]);
  check('4 stones drawn in a pit', stonesIn(0), 4);
  check('counts shown', [countOf(0), countOf(6), countOf(12)], [4, 0, 4]);
  var first = saved().first;
  check('first player can play their six pits', playable(), first === 1 ? [0, 1, 2, 3, 4, 5] : [7, 8, 9, 10, 11, 12]);

  resumeWith({ moves: [] });
  check('a new game with no moves is not resumed', $('home').cls.has('hidden'), false);

  // Blue first from here.
  resumeWith({ moves: [0] });
  check('resumed a game', status(), "Orange's turn");
  check('stones sown on resume', [countOf(0), countOf(1), countOf(4)], [0, 5, 5]);
  check('beads keep their color when sown', [colorsIn(1), colorsIn(4)], [[1, 1, 1, 1, 0], [4, 4, 4, 4, 0]]);

  // Pressing previews where the stones would go; releasing off the board cancels.
  var p9 = point(9);
  $('board').dispatch('pointerdown', ev(p9));
  check('press: the pit is selected', cellsWith('selected'), [9]);
  check('press: the places that get a stone', cellsWith('gets'), [10, 11, 12, 13]);
  check('press: the last stone is ringed', cellsWith('land'), [13]);
  $('board').dispatch('pointermove', ev(point(8)));
  check('sliding to another pit changes the preview', [cellsWith('selected'), cellsWith('land')], [[8], [12]]);
  $('board').dispatch('pointermove', ev(point(3)));
  check("sliding onto the other side's pit: nothing", cellsWith('selected'), []);
  $('board').dispatch('pointerup', ev({ clientX: 400, clientY: 700 }));
  await settle();
  check('releasing off the board cancels', saved().moves, [0]);
  await tap(2);
  check("tapping the other side's pit does nothing", saved().moves, [0]);

  await tap(9);
  check('last stone in own store: go again', status(), "Orange's turn · Go again!");
  check('go-again label is orange', $('status-text').children[2].className, 'label-again');
  check('store count', countOf(13), 1);
  check('stones drawn in the store', stonesIn(13), 1);
  await tap(9);
  check('an empty pit cannot be played', saved().moves, [0, 9]);
  await tap(12);
  check("then Blue's turn", status(), "Blue's turn");

  check('last move hidden by default', [cellsWith('last'), arrowPoints()], [[], 0]);
  $('btn-last').dispatch('click');
  check('last move: the pit played and where it ended', cellsWith('last'), [3, 12]);
  check('last move: an arrow from the pit through each of its 5 drops', arrowPoints(), 6);
  $('btn-last').dispatch('click');
  check('last move off: no arrow', arrowPoints(), 0);

  $('btn-undo').dispatch('click');
  check('undo one move', saved().moves, [0, 9]);
  check('undo disabled after use', $('btn-undo').disabled, true);
  check('undo puts the stones back', countOf(12), 5);

  // ---- Refreshing during an extra turn keeps the extra turn.
  resumeWith({ moves: [0, 9] }); // Orange's 9 ended in its store
  check('2p: an extra turn survives a reload', status(), "Orange's turn · Go again!");
  check('...and it is still Orange who can play', playable(), [7, 8, 10, 11, 12]);
  // Against the computer: Blue's 2 ends in the store, so it's still my go.
  store['mc.game.v1'] = JSON.stringify({ mode: 'cpu', level: 'easy', stones: 4, first: 1, moves: [2], undoCount: 1 });
  bootApp();
  check('cpu: resume shows my extra turn', status(), 'Your turn · Go again!');
  $('resume-ok').dispatch('click');
  await wait(100);
  check('cpu: the computer does not move after resuming', saved().moves, [2]);
  check('cpu: still my turn', [status(), playable()], ['Your turn · Go again!', [0, 1, 3, 4, 5]]);
  // Reload in the middle of the animation of a move that earns another go.
  store['mc.game.v1'] = JSON.stringify({ mode: 'cpu', level: 'easy', stones: 4, first: 1, moves: [], undoCount: 0 });
  bootApp();
  $('btn-cpu').dispatch('click');
  var g0 = saved(); g0.first = 1; g0.moves = [2]; g0.undoCount = 1;
  store['mc.game.v1'] = JSON.stringify(g0);
  bootApp();
  $('resume-ok').dispatch('click');
  $('board').dispatch('pointerdown', ev(point(5)));
  $('board').dispatch('pointerup', ev(point(5))); // 5 stones from pit 5 do not earn another go
  check('the move is saved at once', saved().moves, [2, 5]);
  bootApp(); // reload before the stones have finished moving
  check('reloaded mid-move: the move counts, and it is the computer\'s go', status(), 'Computer is thinking…');
  $('resume-new').dispatch('click');
  // The page from before the reload is still running here (a real reload
  // would have stopped it): let it finish its move so it can't overwrite saves.
  await wait(400);
  delete store['mc.game.v1'];

  // ---- Stones that go all the way round (sequences found by a search).
  // The y coordinates along the arrow's line.
  function arrowYs() {
    var g = arrow().children[0];
    return g ? g.children[0].attrs.d.slice(1).split(' L').map(function (pt) { return +pt.split(' ')[1]; }) : [];
  }
  async function lapCase(moves, pit, want) {
    resumeWith({ moves: moves });
    var n = countOf(pit);
    await tap(pit);
    var p = boardOf(moves.concat([pit]), 1), r = p.lastRecord();
    check(want + ': ' + n + ' stones from pit ' + pit + ', last in ' + r.last, [saved().moves.length, r.last], [moves.length + 1, want === 'back in the same pit' ? pit : want === 'one past it' ? (pit + 1) % 14 : (pit + 13) % 14]);
    check('...the board matches the rules', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map(countOf), p.board);
    check('...beads match the counts', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map(function (i) { return colorsIn(i).length; }), p.board.map(function (n) { return Math.min(n, 999); }));
  }
  await lapCase([0, 12, 0, 11, 0, 9, 10, 0, 12], 1, 'one before it');
  await lapCase([5, 7, 4, 7, 1, 11, 2, 7, 5, 7, 3], 8, 'back in the same pit');
  await lapCase([0, 7, 3, 7, 5, 11, 0, 7, 4, 7, 1, 7, 2], 8, 'one past it');
  // Last Move on: the arrow spirals in once it comes back into the starting row.
  // The first time round the arrow runs near the board's edge (pits at y 75 and
  // 405, stores at 240); after that through the middle of the pits (120, 360).
  function onOuter(ys) { return ys.every(function (y) { return y === 75 || y === 240 || y === 405; }); }
  $('btn-last').dispatch('click');
  // 14 stones from Orange's pit 8: along the top, round Orange's store, along
  // the bottom, then back into the top row at pit 7 (the 13th point).
  var ys = arrowYs();
  check('the first time round, the arrow runs near the edge', onOuter(ys.slice(0, 12)), true);
  check('back in the starting row it runs through the middle of the pits', [ys[12], ys[13]], [120, 120]);
  await lapCase([5, 7, 4, 7, 1, 11, 2, 7, 5, 7, 3], 8, 'back in the same pit');
  ys = arrowYs();
  check('13 stones: inside from the return to the row, ending in the pit played',
    [onOuter(ys.slice(0, 12)), ys[12]], [true, 120]);
  await lapCase([0, 12, 0, 11, 0, 9, 10, 0, 12], 1, 'one before it');
  ys = arrowYs();
  check('12 stones: only the last step is back in the row, and it is inside',
    [onOuter(ys.slice(0, -1)), ys[ys.length - 1] < 405 && ys[ys.length - 1] > 240], [true, true]);
  resumeWith({ moves: [0, 12] }); // an ordinary move, for contrast
  await tap(3);
  check('a move that stays on one lap stays near the edge', onOuter(arrowYs().slice(0, -1)), true);
  $('btn-last').dispatch('click');

  // ---- Capture
  // Find a Blue move that captures, from a random search, so the test doesn't
  // depend on a hand-made line.
  var capLine = null;
  for (var tries = 0; tries < 5000 && !capLine; tries++) {
    var q = new M.Position(4, 1), line = [];
    for (var n = 0; n < 12 && !q.over; n++) {
      var legal = q.legalMoves(), m = legal[Math.floor(Math.random() * legal.length)];
      var r = q.make(m); line.push(m);
      if (r.capture && r.mover === 1 && !q.over) { capLine = { moves: line, cap: r.capture }; break; }
    }
  }
  resumeWith({ moves: capLine.moves.slice(0, -1) });
  var storeBefore = countOf(6);
  await tap(capLine.moves[capLine.moves.length - 1]);
  check('capture: both pits emptied', [countOf(capLine.cap.pit), countOf(capLine.cap.from)], [0, 0]);
  check('capture: stones in the store', countOf(6) - storeBefore >= capLine.cap.stones, true);

  // ---- Winning
  var g = randomGame();
  resumeWith({ moves: g.moves.slice(0, -1), stones: 3 });
  await tap(g.moves[g.moves.length - 1]);
  var names = { 1: 'Blue wins!', 2: 'Orange wins!', 0: "It's a tie!" };
  check('game over', status(), names[g.winner]);
  check('score shown', /^Blue \d+ · Orange \d+$/.test($('status-sub').textContent), true);
  check('play again shown', $('btn-again').cls.has('hidden'), false);
  check('all stones in the stores', countOf(6) + countOf(13), 36);
  await tap(0);
  check('no moves after game over', saved().moves.length, g.moves.length);

  // ---- Save / restore
  $('btn-again').dispatch('click');
  check('play again keeps the stones per pit', stonesIn(0), 3);
  var turnPit = saved().first === 1 ? 2 : 9;
  await tap(turnPit);
  var before = saved();
  bootApp();
  check('restores saved game', saved().moves, before.moves);
  check('reopening asks to resume', $('resume').cls.has('hidden'), false);
  var anyPit = boardOf(before.moves, before.first, 3).legalMoves()[0];
  await tap(anyPit);
  check('board locked until you choose', saved().moves, before.moves);
  $('resume-ok').dispatch('click');
  await tap(anyPit);
  check('play continues after resuming', saved().moves.length, before.moves.length + 1);

  bootApp();
  $('resume-new').dispatch('click');
  check('New Game goes to the home screen', $('game').cls.has('hidden'), true);
  check('...and drops the old game', saved(), null);

  // A finished game is not reopened.
  resumeWith({ moves: g.moves.slice(0, -1), stones: 3 });
  await tap(g.moves[g.moves.length - 1]);
  bootApp();
  check('a finished game reopens on the home screen', $('game').cls.has('hidden'), true);
  check('...and its save is cleared', saved(), null);

  // ---- Quit
  resumeWith({ moves: [0] });
  $('btn-quit').dispatch('click');
  check('quit asks to confirm mid-game', $('modal').cls.has('hidden'), false);
  $('modal-ok').dispatch('click');
  check('quit returns home', $('home').cls.has('hidden'), false);

  // ---- Versus computer, computer first
  store['mc.game.v1'] = JSON.stringify({ mode: 'cpu', level: 'easy', stones: 4, first: 2, moves: [12], undoCount: 0 });
  bootApp();
  $('resume-ok').dispatch('click');
  await settle();
  var s = saved();
  var p = boardOf(s.moves, 2);
  check('computer keeps going until it is my turn', p.turn, 1);
  check('then my turn', status().indexOf('Your turn'), 0);
  check('undo unavailable before my first move', $('btn-undo').disabled, true);
  var mine = p.legalMoves().filter(function (m) { var t = boardOf(s.moves, 2); return t.make(m) && t.turn === 2; })[0];
  await tap(mine);
  await settle();
  var after = saved();
  check('computer replied', after.moves.length > s.moves.length + 1, true);
  check('my turn again', boardOf(after.moves, 2).turn, 1);
  check('undo available', $('btn-undo').disabled, false);
  $('btn-undo').dispatch('click');
  check('undo takes back my move and all the replies', saved().moves, s.moves);

  // Settings dialog.
  $('btn-settings').dispatch('click');
  check('settings opens', $('settings').cls.has('hidden'), false);
  var five = new El('button'); five.setAttribute('data-value', '5');
  $('seg-stones').dispatch('click', { target: five });
  $('settings-ok').dispatch('click');
  check('...and closes', $('settings').cls.has('hidden'), true);
  $('btn-2p').dispatch('click');
  check('the stones setting is used for the next game', countOf(0), 5);
  $('btn-quit').dispatch('click');

  // Rules dialog.
  $('btn-quit').dispatch('click'); $('modal-ok').dispatch('click');
  $('btn-rules').dispatch('click');
  check('how to play opens', $('rules').cls.has('hidden'), false);
  $('rules-ok').dispatch('click');
  check('...and closes', $('rules').cls.has('hidden'), true);

  if (failures) { console.log('\n' + failures + ' FAILED'); process.exit(1); }
  console.log('\nall passed');
  process.exit(0);
})().catch(function (e) { console.error(e); process.exit(1); });
