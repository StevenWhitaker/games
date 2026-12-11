#!/usr/bin/env node
/*
 * Smoke test for app.js without a browser: a minimal fake DOM, then simulated taps and drags.
 * The big boards are 400 x 400 px with their top-left corner at (0, 100), so square (r, c) is
 * centered at (40c + 20, 100 + 40r + 20). Run:  node seabattle/tools/test_app.js
 * Checks game flow (placing ships, firing, the computer, 2 players handing over, winning,
 * save/restore), not looks: test those in a real browser.
 */
'use strict';
var fs = require('fs');
var path = require('path');
var vm = require('vm');

var ROOT = path.join(__dirname, '..');
var E = require(path.join(ROOT, 'engine.js'));
var failures = 0;
function check(name, got, want) {
  var ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) failures++;
  console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : '  got ' + JSON.stringify(got) + ', want ' + JSON.stringify(want)));
}

// A repeatable Math.random, so fleets and who goes first are the same every run.
var seed = 7;
Math.random = function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };

// ---------- Fake DOM ----------

function El(tag) {
  this.tagName = (tag || 'div').toUpperCase();
  this.children = []; this.attrs = {}; this.listeners = {};
  this.cls = new Set(); this.parentNode = null; this.text = ''; this.rect = null;
  var props = {};
  this.style = { setProperty: function (k, v) { props[k] = v; }, props: props };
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
  get innerHTML() { return this.html || ''; },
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
  setAttribute: function (k, v) { this.attrs[k] = String(v); },
  getAttribute: function (k) { return this.attrs[k] === undefined ? null : this.attrs[k]; },
  getBoundingClientRect: function () { return this.rect || { left: 0, top: 0, width: 0, height: 0 }; },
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
var byId = {};
var docListeners = {};
var timers = [];

function bootApp() {
  byId = {}; docListeners = {}; timers = [];
  global.document = {
    getElementById: function (id) { return byId[id] || (byId[id] = new El('div')); },
    createElement: function (t) { return new El(t); },
    addEventListener: function (t, fn) { (docListeners[t] = docListeners[t] || []).push(fn); }
  };
  global.window = global;
  // Hidden in index.html to start with.
  ['place', 'game', 'handoff', 'resume', 'modal', 'btn-done', 'end'].forEach(function (id) {
    document.getElementById(id).cls.add('hidden');
  });
  ['easy', 'medium', 'hard'].forEach(function (v) {
    var b = new El('button'); b.setAttribute('data-value', v); document.getElementById('seg-level').appendChild(b);
  });
  ['place-board', 'target'].forEach(function (id) {
    document.getElementById(id).rect = { left: 0, top: 100, width: 400, height: 400 };
  });
  global.addEventListener = function () {};
  global.setTimeout = function (fn) { timers.push(fn); return timers.length; };
  global.clearTimeout = function (id) { if (id) timers[id - 1] = null; };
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

// Runs the computer's pending move (and anything else waiting on a timer).
function runTimers() {
  var t = timers; timers = [];
  t.forEach(function (fn) { if (fn) fn(); });
}

function $(id) { return byId[id]; }
function hidden(id) { return $(id).cls.has('hidden'); }
function saved() { return JSON.parse(store['sb.game.v1'] || 'null'); }
function sq(r, c) { return r * 10 + c; }
function xy(q) { return [Math.floor(q % 10) * 40 + 20, 100 + Math.floor(q / 10) * 40 + 20]; }

function down(target, q, id) {
  var p = xy(q);
  target.dispatch('pointerdown', { clientX: p[0], clientY: p[1], pointerId: id || 1, pointerType: 'touch' });
}
function docEvent(t, x, y, id) {
  (docListeners[t] || []).forEach(function (fn) { fn({ clientX: x, clientY: y, pointerId: id || 1 }); });
}
function moveTo(q) { var p = xy(q); docEvent('pointermove', p[0], p[1]); }
function upAt(q) { var p = xy(q); docEvent('pointerup', p[0], p[1]); }
function tap(board, q) { down(board, q); upAt(q); }
function fireAt(q) { tap($('target'), q); }

// The ships drawn on a board, read back from their positions.
function shipsOn(board) {
  var out = [];
  board.children.forEach(function (d) {
    if (!d.cls.has('ship')) return;
    out[Number(d.getAttribute('data-ship'))] = {
      r: Math.round(parseFloat(d.style.top) / 10), c: Math.round(parseFloat(d.style.left) / 10), h: d.cls.has('across')
    };
  });
  return out;
}
function shipEls(board) { return board.children.filter(function (d) { return d.cls.has('ship'); }); }
function marksOn(board) {
  return board.children.filter(function (d) { return d.cls.has('mark'); }).map(function (d) {
    return Number(d.getAttribute('data-square')) + (d.cls.has('hit') ? 'H' : 'M');
  });
}
// The end dialog's two columns, read back.
function endCols() {
  return [$('end-col-0'), $('end-col-1')].map(function (col) {
    var find = function (cls) { return col.children.filter(function (c) { return c.cls.has(cls); })[0]; };
    var board = find('end-board');
    return {
      name: find('end-name').textContent, cap: find('end-cap').textContent, won: col.cls.has('won'),
      medal: /class="medal"/.test(find('end-top').innerHTML),
      ships: shipEls(board).length, marks: marksOn(board).length,
      stats: find('end-stats').children.map(function (l) { return [l.children[0].textContent, l.children[1].textContent]; })
    };
  });
}
// A square in the sea away from every ship of a fleet.
function emptySquare(fleet, not) {
  var res = E.results(fleet, []);
  for (var q = 0; q < 100; q++) if (res.shipAt[q] < 0 && (not || []).indexOf(q) < 0) return q;
}
function shipSquares(fleet) {
  var out = [];
  fleet.forEach(function (s, k) { out = out.concat(E.shipCells(s, E.FLEET[k].len)); });
  return out;
}

// ----- Home -----
bootApp();
check('starts on the home screen', [hidden('home'), hidden('place'), hidden('game')], [false, true, true]);
check('Medium to start', $('seg-level').children.map(function (b) { return b.cls.has('active'); }), [false, true, false]);
check('Medium is described', /pattern/.test($('level-desc').textContent), true);
$('seg-level').children[2].click();
check('Hard picked and saved', JSON.parse(store['sb.settings.v1']).level, 'hard');
check('version shown', $('version').textContent, 'v1.0.0');

// ----- Placing ships -----
$('btn-cpu').click();
check('placing screen', [hidden('home'), hidden('place')], [true, false]);
check('placing title', $('place-title').textContent, 'Place your ships');
check('placing info', $('place-info').textContent, 'vs Computer · Hard');
var fleet = shipsOn($('place-board'));
check('five ships, in a valid fleet', [fleet.length, E.isFleet(fleet)], [5, true]);

// Drag the patrol boat (ship 4) by its bow to a free spot.
var pb = fleet[4], spot = null;
for (var q = 0; q < 100 && !spot; q++) {
  var cand = { r: Math.floor(q / 10), c: q % 10, h: pb.h };
  if ((cand.r !== pb.r || cand.c !== pb.c) && E.canPlace(fleet, 4, cand)) spot = cand;
}
down($('place-board'), sq(pb.r, pb.c));
moveTo(sq(pb.r, pb.c) + (pb.h ? 10 : 1) % 100);
moveTo(sq(spot.r, spot.c));
check('a dragged ship follows the finger', shipsOn($('place-board'))[4], spot);
check('...and is lifted', shipEls($('place-board'))[4].cls.has('held'), true);
upAt(sq(spot.r, spot.c));
fleet = shipsOn($('place-board'));
check('a dragged ship stays where it was dropped', fleet[4], spot);

// Drag it onto the carrier: not allowed, so it goes back.
var carrierBow = sq(fleet[0].r, fleet[0].c);
down($('place-board'), sq(spot.r, spot.c));
moveTo(sq(spot.r, spot.c) + 1);
moveTo(carrierBow);
check('a ship over another shows it can\'t go there', shipEls($('place-board'))[4].cls.has('bad'), true);
upAt(carrierBow);
check('...and goes back when dropped', shipsOn($('place-board'))[4], spot);

// Dragging off the edge keeps the ship on the board.
down($('place-board'), sq(spot.r, spot.c));
docEvent('pointermove', 900, 900);
var edge = shipsOn($('place-board'))[4];
check('a ship dragged off the board stays on it', E.inBounds(edge, 2), true);
docEvent('pointercancel', 900, 900);
check('a cancelled drag puts it back', shipsOn($('place-board'))[4], spot);

// Tap to turn: find a ship that can turn about its bow, or one that can't.
fleet = shipsOn($('place-board'));
var turned = false;
for (var k = 0; k < 5 && !turned; k++) {
  var before = fleet[k];
  tap($('place-board'), sq(before.r, before.c));
  var after = shipsOn($('place-board'))[k];
  if (after.h !== before.h) {
    turned = true;
    check('a tapped ship turns, keeping the tapped square', E.shipCells(after, E.FLEET[k].len).indexOf(sq(before.r, before.c)) >= 0, true);
    check('...still a valid fleet', E.isFleet(shipsOn($('place-board'))), true);
  } else {
    check('a ship with no room to turn wiggles', shipEls($('place-board'))[k].cls.has('shake'), true);
  }
  fleet = shipsOn($('place-board'));
}
check('some ship could turn', turned, true);

$('place-shuffle').click();
check('Shuffle gives a new valid fleet', E.isFleet(shipsOn($('place-board'))) &&
  JSON.stringify(shipsOn($('place-board'))) !== JSON.stringify(fleet), true);
fleet = shipsOn($('place-board'));

// ----- 1 player -----
$('place-ready').click();
check('game screen', [hidden('place'), hidden('game')], [true, false]);
var g = saved();
check('saved: 1 player, Hard, my fleet as placed', [g.mode, g.level, g.fleets[0]], ['1p', 'hard', fleet]);
check('the computer has a fleet', E.isFleet(g.fleets[1]), true);
check('info line', $('game-info').textContent, 'vs Computer · Hard');
check('my ships on my map', shipsOn($('mini')), fleet);
check("the computer's ships are hidden", shipsOn($('target')).length, 0);
check('fleet trackers', [$('enemy-fleet').children.length, $('my-fleet').children.length], [5, 5]);
if (g.turn === 1) {
  check('computer goes first', [$('status-main').textContent, $('status-sub').textContent], ["Computer's turn", 'The computer goes first…']);
  fireAt(0);
  check("can't fire on the computer's turn", saved().shots[0].length, 0);
  runTimers();
  check('the computer fired', saved().shots[1].length, 1);
} else {
  check('you go first', $('status-sub').textContent, 'You go first. Tap a square to fire.');
}
check('my turn', $('status-main').textContent, 'Your turn');
check('the board is live', $('target').cls.has('live'), true);

var enemy = saved().fleets[1];
var water = emptySquare(enemy);
// Aiming: press, slide to another square, lift there.
down($('target'), sq(9, 9));
moveTo(water);
var ret = $('target').children.filter(function (d) { return d.cls.has('reticle'); })[0];
check('aiming shows a sight', ret.cls.has('hidden'), false);
upAt(water);
check('lifting fires where the finger is', saved().shots[0], [water]);
check('a miss', $('status-main').textContent, 'Miss.');
check('the computer is aiming', $('status-sub').textContent, 'The computer is aiming…');
check('...and the board is not live', $('target').cls.has('live'), false);
check('the miss is drawn', marksOn($('target')), [water + 'M']);
var missEl = $('target').children.filter(function (d) { return d.cls.has('mark'); })[0];
check('...as the last shot, landing now', [missEl.cls.has('last'), missEl.cls.has('new')], [true, true]);
var cpuBefore = saved().shots[1].length;
runTimers();
var g2 = saved();
check('the computer replies', [g2.shots[1].length, g2.turn], [cpuBefore + 1, 0]);
var cpuLast = g2.shots[1][g2.shots[1].length - 1];
var cpuRes = E.fire(g2.fleets[0], g2.shots[1].slice(0, -1), cpuLast);
check('...and says what it did', $('status-sub').textContent,
  !cpuRes.hit ? 'The computer missed.' : cpuRes.sunk >= 0 ? 'The computer sank your ' + E.FLEET[cpuRes.sunk].name + '!' :
    'The computer hit your ' + E.FLEET[E.results(g2.fleets[0], []).shipAt[cpuLast]].name + '.');
check('...its shot is on my map', marksOn($('mini')).length, g2.shots[1].length);

fireAt(water);
check('the same square twice does nothing', saved().shots[0].length, 1);
down($('target'), sq(4, 4));
docEvent('pointermove', 900, 300);
docEvent('pointerup', 900, 300);
check('sliding off the board and lifting does nothing', saved().shots[0].length, 1);

var shipSq = E.shipCells(enemy[4], 2);
fireAt(shipSq[0]);
check('a hit', $('status-main').textContent, 'Hit!');
runTimers();
fireAt(shipSq[1]);
check('sinking names the ship', $('status-main').textContent, 'You sank its Patrol Boat!');
check('...the sunk ship is shown', shipsOn($('target'))[4], enemy[4]);
check('...and crossed off', $('enemy-fleet').children[4].cls.has('sunk'), true);
runTimers();

// Quitting asks first.
$('btn-quit').click();
check('quit asks', hidden('modal'), false);
$('modal-cancel').click();
check('...cancel keeps playing', [hidden('modal'), hidden('game')], [true, false]);

// ----- Resume -----
var mid = saved();
bootApp();
check('reopening asks to resume', [hidden('resume'), hidden('game')], [false, false]);
check('...the board is shown behind it', marksOn($('target')).length, mid.shots[0].length);
fireAt(emptySquare(enemy, mid.shots[0]));
check("...and can't be played until answered", saved().shots[0].length, mid.shots[0].length);
$('resume-ok').click();
check('resumed', [hidden('resume'), $('status-main').textContent], [true, 'Your turn']);

// The computer's turn when the app closed: it fires after resuming.
store['sb.game.v1'] = JSON.stringify(Object.assign(saved(), { turn: 1, shots: [mid.shots[0].concat([emptySquare(enemy, mid.shots[0])]), mid.shots[1]] }));
bootApp();
check('nothing fires before Resume', timers.length, 0);
$('resume-ok').click();
runTimers();
check("the computer's turn goes on after resuming", [saved().turn, saved().shots[1].length], [0, mid.shots[1].length + 1]);

// ----- Winning and losing -----
var all = shipSquares(enemy), lastSq = all.pop();
var winning = { mode: '1p', level: 'hard', fleets: [fleet, enemy], shots: [all, [emptySquare(fleet)]], first: 0, turn: 0, done: false };
store['sb.game.v1'] = JSON.stringify(winning);
bootApp();
$('resume-ok').click();
fireAt(lastSq);
check('you win', [$('status-main').textContent, $('status-sub').textContent],
  ['You win!', '']);
check('...the end dialog waits a moment', hidden('end'), true);
runTimers();
check('...then shows', [hidden('end'), $('end-title').textContent], [false, 'You win!']);
check('...with a column for each, mine first', endCols().map(function (c) { return c.name; }), ['You', 'Computer']);
check('...the winner gets the medal', endCols().map(function (c) { return [c.won, c.medal]; }), [[true, true], [false, false]]);
check('...each fleet, labeled', endCols().map(function (c) { return [c.cap, c.ships]; }), [['Your fleet', 5], ["Computer's fleet", 5]]);
check('...my stats', endCols()[0].stats, [['Shots', '17'], ['Hits', '17 (100%)'], ['Ships left', '5 of 5']]);
check("...the computer's stats", endCols()[1].stats, [['Shots', '1'], ['Hits', '0 (0%)'], ['Ships left', '0 of 5']]);
check('...the computer\'s fleet shows my shots', endCols()[1].marks, 17);
check('...confetti', $('confetti').children.length > 0, true);
check('...a finished game is not kept', saved(), null);
check('...no more firing', $('target').cls.has('live'), false);

var mineAll = shipSquares(fleet), myLast = mineAll.pop();
var origChoose = E.chooseShot;
store['sb.game.v1'] = JSON.stringify({ mode: '1p', level: 'easy', fleets: [fleet, enemy], shots: [[shipSquares(enemy)[0]], mineAll], first: 1, turn: 1, done: false });
bootApp();
window.SBEngine.chooseShot = function () { return myLast; };
$('resume-ok').click();
runTimers();
window.SBEngine.chooseShot = origChoose;
check('the computer wins', $('status-main').textContent, 'The computer wins');
runTimers();
check('...the end dialog', [hidden('end'), $('end-title').textContent, $('end-title').cls.has('lose')], [false, 'The computer wins', true]);
check('...the medal goes to the computer', endCols().map(function (c) { return c.medal; }), [false, true]);
check('...no confetti', $('confetti').children.length, 0);
check("...its ships still afloat are shown", shipEls($('target')).filter(function (d) { return d.cls.has('afloat'); }).length, 5);

$('btn-again').click();
check('Play Again: placing ships again', [hidden('game'), hidden('place'), $('place-title').textContent, hidden('end')],
  [true, false, 'Place your ships', true]);
$('place-back').click();
check('Back goes home', hidden('home'), false);

// ----- 2 players -----
$('btn-2p').click();
check('2 players: Player 1 places first', [$('place-title').textContent, hidden('handoff')], ['Player 1: place your ships', true]);
var f1 = shipsOn($('place-board'));
$('place-ready').click();
check('then the game goes to Player 2', [hidden('handoff'), $('handoff-title').textContent], [false, 'Player 2: place your ships']);
$('handoff-ok').click();
check('Player 2 places', [hidden('handoff'), $('place-title').textContent], [true, 'Player 2: place your ships']);
var f2 = shipsOn($('place-board'));
$('place-ready').click();
g = saved();
check('saved: both fleets', [g.mode, g.fleets[0], g.fleets[1]], ['2p', f1, f2]);
var first = g.turn, second = 1 - first;
check('the first player is announced', [hidden('handoff'), $('handoff-title').textContent],
  [false, 'Player ' + (first + 1) + ' goes first']);
check("...can't fire behind the handoff", (fireAt(0), saved().shots[first].length), 0);
$('handoff-ok').click();
check("first player's turn", [$('status-main').textContent, $('status-sub').textContent],
  ['Player ' + (first + 1) + "'s turn", 'Tap a square to fire.']);
check('...my own ships on my map', shipsOn($('mini')), g.fleets[first]);
var shot1 = E.shipCells(g.fleets[second][0], 5)[0];
fireAt(shot1);
check('a hit, then Done', [$('status-main').textContent, $('status-sub').textContent, hidden('btn-done')],
  ['Hit!', 'Tap Done, then pass the game.', false]);
fireAt(emptySquare(g.fleets[second]));
check('only one shot a turn', saved().shots[first].length, 1);

// Closing the app while looking at the result: reopening hands the game on.
bootApp();
check('reopening a 2-player game hides the boards', [hidden('handoff'), hidden('resume'), $('handoff-title').textContent],
  [false, false, 'Player ' + (second + 1) + "'s turn"]);
$('handoff-ok').click();
check("...Ready waits for Resume", hidden('handoff'), false);
$('resume-ok').click();
$('handoff-ok').click();
check("second player's turn", $('status-main').textContent, 'Player ' + (second + 1) + "'s turn");
check('...told what happened', $('status-sub').textContent, 'Player ' + (first + 1) + ' hit your Carrier.');
check('...in red', $('status-sub').className, 'status-sub hit');
check('...my own ships on my map', shipsOn($('mini')), g.fleets[second]);
check('...with the hit on it', marksOn($('mini')), [shot1 + 'H']);
var miss2 = emptySquare(g.fleets[first]);
fireAt(miss2);
check('a miss', [$('status-main').textContent, hidden('btn-done')], ['Miss.', false]);
$('btn-done').click();
check('Done hides the boards', [hidden('handoff'), $('handoff-title').textContent, $('handoff-text').textContent],
  [false, 'Player ' + (first + 1) + "'s turn", 'Pass the game to Player ' + (first + 1) + ', then tap Ready.']);
$('handoff-ok').click();
check('back to the first player', [$('status-main').textContent, $('status-sub').textContent],
  ['Player ' + (first + 1) + "'s turn", 'Player ' + (second + 1) + ' missed.']);
check('...a miss in the usual small print', $('status-sub').className, 'status-sub');

// The other player sinks one of my ships: that line stands out.
g = saved();
var patrol = E.shipCells(g.fleets[first][4], 2).filter(function (q) { return g.shots[second].indexOf(q) < 0; });
g.shots[second] = g.shots[second].concat(patrol);
store['sb.game.v1'] = JSON.stringify(g);
bootApp();
$('handoff-ok').click();
$('resume-ok').click();
$('handoff-ok').click();
check('a sinking of my ship', [$('status-main').textContent, $('status-sub').textContent, $('status-sub').className],
  ['Player ' + (first + 1) + "'s turn", 'Player ' + (second + 1) + ' sank your Patrol Boat!', 'status-sub sunk']);

// Win as the first player.
g = saved();
var rest = shipSquares(g.fleets[second]).filter(function (q) { return g.shots[first].indexOf(q) < 0; });
var finalSq = rest.pop();
g.shots[first] = g.shots[first].concat(rest);
store['sb.game.v1'] = JSON.stringify(g);
bootApp();
$('resume-ok').click();
$('handoff-ok').click();
fireAt(finalSq);
runTimers();
check('Player wins', [$('status-main').textContent, hidden('btn-done'), hidden('end'), $('end-title').textContent],
  ['Player ' + (first + 1) + ' wins!', true, false, 'Player ' + (first + 1) + ' wins!']);
check('...Player 1 on the left, the winner gets the medal', endCols().map(function (c) { return [c.name, c.medal]; }),
  [['Player 1', first === 0], ['Player 2', first === 1]]);
$('btn-again').click();
check('2-player Play Again: Player 1 places, after a handoff',
  [$('place-title').textContent, hidden('handoff'), $('handoff-title').textContent],
  ['Player 1: place your ships', false, 'Player 1: place your ships']);
$('handoff-quit').click();
check('quitting while placing needs no confirmation', [hidden('home'), hidden('handoff')], [false, true]);

// A game with no shots isn't resumed.
store['sb.game.v1'] = JSON.stringify({ mode: '1p', level: 'easy', fleets: [fleet, enemy], shots: [[], []], first: 0, turn: 0, done: false });
bootApp();
check('a game with no shots opens on the home screen', [hidden('home'), hidden('resume'), saved()], [false, true, null]);
store['sb.game.v1'] = '{"mode":"1p","fleets":"junk"}';
bootApp();
check('a broken save opens on the home screen', [hidden('home'), saved()], [false, null]);

console.log(failures ? failures + ' FAILED' : 'all passed');
process.exit(failures ? 1 : 0);
