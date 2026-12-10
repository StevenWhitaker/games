#!/usr/bin/env node
/*
 * Smoke test for app.js without a browser: a minimal fake DOM, then simulated
 * taps. Run:  node meltingsnowman/tools/test_app.js
 * Checks game flow (guessing, winning, losing, stats, 2 players, save/restore),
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
  this.children = []; this.style = { setProperty: function () {} }; this.attrs = {}; this.listeners = {};
  this.cls = new Set(); this.parentNode = null; this.text = ''; this.value = ''; this.disabled = false;
  this.html = '';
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
    // Bubble, so clicks on keys reach the keyboard's listener.
    while (n) { (n.listeners[t] || []).forEach(function (fn) { fn(ev); }); n = n.parentNode; }
  },
  click: function () { this.dispatch('click'); },
  focus: function () {}, blur: function () {},
  setAttribute: function (k, v) { this.attrs[k] = String(v); },
  getAttribute: function (k) { return this.attrs[k] === undefined ? null : this.attrs[k]; },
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
function bootApp() {
  byId = {}; docListeners = {};
  global.document = {
    getElementById: function (id) { return byId[id] || (byId[id] = new El('div')); },
    createElement: function (t) { return new El(t); },
    addEventListener: function (t, fn) { (docListeners[t] = docListeners[t] || []).push(fn); }
  };
  global.window = global;
  // Hidden in index.html to start with.
  ['setup', 'game', 'resume', 'modal', 'result'].forEach(function (id) { document.getElementById(id).cls.add('hidden'); });
  global.innerWidth = 390;
  global.addEventListener = function () {};
  global.localStorage = {
    getItem: function (k) { return k in store ? store[k] : null; },
    setItem: function (k, v) { store[k] = String(v); },
    removeItem: function (k) { delete store[k]; }
  };
  global.location = { hostname: 'localhost', protocol: 'http:' };
  ['engine.js', 'words.js', 'snowman.js', 'app.js'].forEach(function (f) {
    // Run as browser scripts, so they attach to window instead of module.exports.
    var code = fs.readFileSync(path.join(ROOT, f), 'utf8');
    vm.runInThisContext('(function (module) {' + code + '\n}).call(window, undefined);', { filename: f });
  });
}

function $(id) { return byId[id]; }
function saved() { return JSON.parse(store['ms.game.v1'] || 'null'); }
function key(l) {
  var k = $('keys').querySelectorAll('button').filter(function (b) { return b.getAttribute('data-letter') === l; })[0];
  k.click();
  return k;
}
function wordText() {
  return $('word').children.map(function (part) {
    return part.children.map(function (s) { return s.textContent || '_'; }).join('');
  }).join(' ');
}
function typeKey(k) { (docListeners.keydown || []).forEach(function (fn) { fn({ key: k }); }); }
function setWord(w) {
  var g = saved(); g.word = w; g.guesses = [];
  store['ms.game.v1'] = JSON.stringify(g);
}

bootApp();
check('starts on the home screen', [$('home').cls.has('hidden'), $('game').cls.has('hidden')], [false, true]);
function chip(name) { return $('cat-chips').children.filter(function (c) { return c.getAttribute('data-value') === name; })[0]; }
function chipsOn() { return $('cat-chips').children.filter(function (c) { return c.cls.has('active'); }).length; }
check('a chip for each category', $('cat-chips').children.length, 14);
check('all on to start', chipsOn(), 14);
check('...so the button offers Deselect All', $('cat-all').textContent, 'Deselect All');
$('cat-all').click();
check('Deselect All turns them all off', chipsOn(), 0);
check("can't play with none", [$('btn-1p').disabled, $('btn-1p').textContent], [true, 'Pick at least one category']);
$('cat-all').click();
check('Select All turns them all on', [chipsOn(), $('btn-1p').disabled], [14, false]);
$('cat-all').click();
chip('Music').click(); chip('Animals').click();
check('tapping chips turns them on', chipsOn(), 2);
check('...saved in list order', JSON.parse(store['ms.settings.v1']).categories, ['Animals', 'Music']);
check('...and can play', $('btn-1p').disabled, false);
chip('Music').click();
check('tapping again turns one off', JSON.parse(store['ms.settings.v1']).categories, ['Animals']);
bootApp();
check('choices kept after reopening', chipsOn(), 1);
check('version shown', $('version').textContent, 'v1.0.0');

// ----- 1 player -----
// The level buttons are in the page's HTML, which the fake DOM doesn't have: fake the tapped button.
function tapLevel(v) {
  $('seg-level').dispatch('click', { target: { closest: function () { return { getAttribute: function () { return v; } }; } } });
}
function levels() { return JSON.parse(store['ms.settings.v1']).levels; }
tapLevel('hard');
check('tapping a difficulty adds it', levels(), ['easy', 'hard']);
tapLevel('medium');
check('...kept in order', levels(), ['easy', 'medium', 'hard']);
tapLevel('easy'); tapLevel('hard');
check('tapping again removes it', levels(), ['medium']);
tapLevel('medium');
check("can't play with no difficulty", [$('btn-1p').disabled, $('btn-1p').textContent], [true, 'Pick at least one difficulty']);
chip('Animals').click(); // the only category on
check('...or with neither', $('btn-1p').textContent, 'Pick a difficulty and a category');
chip('Animals').click();
tapLevel('medium');
check('playable again', $('btn-1p').disabled, false);

$('btn-1p').click();
check('game screen shown', $('home').cls.has('hidden'), true);
var g = saved();
check('a medium animal was picked', [g.level, g.category], ['medium', 'Animals']);
check('the word is remembered as played', JSON.parse(store['ms.recent.v1']), [g.word]);
check('info line', $('game-info').textContent, 'Animals · Medium');
check('scene drawn', $('scene').innerHTML.indexOf('<ellipse') >= 0, true);

// Play a known word: reopen with it set, and resume.
setWord('GIRAFFE');
store['ms.game.v1'] = JSON.stringify(Object.assign(saved(), { guesses: ['Z'] }));
bootApp();
check('reopening mid-game asks to resume', $('resume').cls.has('hidden'), false);
key('G');
check('no guessing until Resume', saved().guesses, ['Z']);
$('resume-ok').click();
check('word shown with blanks', wordText(), '_______');
var k = key('F');
check('a hit fills every copy', wordText(), '____FF_');
check('hit key turns green', [k.cls.has('hit'), k.disabled], [true, true]);
key('F');
check('a used key does nothing', saved().guesses, ['Z', 'F']);
k = key('Q');
check('a miss is marked', [k.cls.has('miss'), k.disabled], [true, true]);
check('wrong guesses left', $('miss-text').textContent, '5 wrong guesses left');
check('snowflakes melt into puddles from the left', $('miss-icons').children.map(function (c) { return c.className; }),
  ['puddle', 'puddle new', 'flake-icon', 'flake-icon', 'flake-icon', 'flake-icon', 'flake-icon']);
typeKey('g'); typeKey('i'); typeKey('r'); typeKey('a');
check('computer keyboard guesses', wordText(), 'GIRAFF_');
typeKey('e');
check('won', $('result-text').textContent, 'You saved the snowman!');
check('...with the count', $('result-sub').textContent, '2 wrong guesses');
check('keyboard hidden, result shown', [$('keys').cls.has('hidden'), $('result').cls.has('hidden')], [true, false]);
check('it snows', $('flakes').children.length > 0, true);
check('snowman waves', /wave/.test($('scene').innerHTML), true);
var stats = JSON.parse(store['ms.stats.v1']);
check('win counted', [stats.dayWon, stats.dayPlayed, stats.streak, stats.best], [1, 1, 1, 1]);
check('...for today', stats.day.length, 10);
typeKey('z');
check('no guessing after the end', saved().guesses.length, 8);

// Next game: lose it.
typeKey('Enter');
check('Enter plays again', saved().guesses, []);
check('the snow stops', $('flakes').children.length, 0);
check('a different word', JSON.parse(store['ms.recent.v1']).length, 2);
setWord('CAT');
bootApp();
check('a game with no guesses opens on the home screen', $('game').cls.has('hidden'), true);
$('btn-1p').click();
setWord('CAT');
store['ms.game.v1'] = JSON.stringify(Object.assign(saved(), { guesses: ['C'] }));
bootApp();
$('resume-ok').click();
['B', 'D', 'E', 'F', 'G', 'H'].forEach(key);
check('one left', $('miss-text').textContent, '1 wrong guess left');
check('the hat, arms, nose and scarf are down', /class="wave/.test($('scene').innerHTML), false);
key('I');
check('lost', $('result-text').textContent, 'The snowman melted!');
check('no sentence under it (the word is shown above)', $('result-sub').textContent, '');
check('missing letters shown in red', $('word').children[0].children.map(function (s) { return s.cls.has('missed'); }), [false, true, true]);
stats = JSON.parse(store['ms.stats.v1']);
check('loss counted, streak reset', [stats.dayWon, stats.dayPlayed, stats.streak, stats.best], [1, 2, 0, 1]);
check('home shows the stats', (function () { $('btn-home').click(); return $('stats').textContent; })(), 'Today: won 1 of 2 · Streak 0 (best 1)');
// A new day: today's count starts over, the streaks stay.
var old = JSON.parse(store['ms.stats.v1']); old.day = '2000-01-01'; store['ms.stats.v1'] = JSON.stringify(old);
bootApp();
check('a new day starts a new count', $('stats').textContent, 'Today: won 0 of 0 · Streak 0 (best 1)');
check('Home clears the game', saved(), null);

bootApp();
check('a finished game is not reopened', $('game').cls.has('hidden'), true);

// ----- Quitting -----
$('btn-1p').click();
$('btn-quit').click();
check('quit before any guess needs no confirmation', $('game').cls.has('hidden'), true);
check('...and is not counted', JSON.parse(store['ms.stats.v1']).dayPlayed, 0);
$('btn-1p').click();
setWord('DOG');
bootApp(); // no guesses: home
$('btn-1p').click();
var w = saved().word;
var miss = 'QXZJVKWYBP'.split('').filter(function (l) { return w.indexOf(l) < 0; })[0];
key(miss);
$('btn-quit').click();
check('quit mid-game asks first', $('modal').cls.has('hidden'), false);
$('modal-cancel').click();
check('cancel keeps the game', saved().guesses, [miss]);
$('btn-quit').click();
$('modal-ok').click();
check('quit goes home', $('game').cls.has('hidden'), true);
check('quitting after a guess counts', JSON.parse(store['ms.stats.v1']).dayPlayed, 1);
var st0 = JSON.parse(store['ms.stats.v1']);
st0.streak = 3; st0.best = 3; store['ms.stats.v1'] = JSON.stringify(st0);
bootApp();
$('btn-1p').click();
w = saved().word;
miss = 'QXZJVKWYBP'.split('').filter(function (l) { return w.indexOf(l) < 0; })[0];
key(miss);
$('btn-quit').click();
$('modal-ok').click();
st0 = JSON.parse(store['ms.stats.v1']);
check('quitting after a guess counts as a loss', [st0.dayWon, st0.dayPlayed, st0.streak, st0.best], [0, 2, 0, 3]);
// So does choosing New Game when asked to resume.
$('btn-1p').click();
w = saved().word;
miss = 'QXZJVKWYBP'.split('').filter(function (l) { return w.indexOf(l) < 0; })[0];
key(miss);
bootApp();
$('resume-new').click();
check('New Game instead of Resume counts as a loss', JSON.parse(store['ms.stats.v1']).dayPlayed, 3);
$('resume-new').click();
check('...only once', JSON.parse(store['ms.stats.v1']).dayPlayed, 3);

// ----- 2 players -----
$('btn-2p').click();
check('word entry screen', $('setup').cls.has('hidden'), false);
check('the word is hidden as it is typed', $('word-input').cls.has('masked'), true);
$('word-eye').click();
check('Show reveals it', $('word-input').cls.has('masked'), false);
$('word-input').value = 'a';
$('setup-go').click();
check('too short refused', $('setup-error').textContent, 'Use at least 2 letters.');
$('word-input').value = 'Hot  dog!';
$('setup-go').click();
check('symbols refused', $('setup-error').textContent, "Use only letters (plus spaces, - or ').");
$('word-input').value = "jack-o'-lantern";
$('hint-input').value = '  Halloween  ';
$('setup-go').click();
check('2-player game starts', $('game').cls.has('hidden'), false);
check('hint shown', $('game-info').textContent, 'Hint: Halloween');
check('punctuation shown from the start', wordText(), "____-_'-_______");
'JACKOLNTER'.split('').forEach(key);
check('guesser wins', $('result-text').textContent, 'Guessed it! The snowman is saved.');
check('2-player games are not in the stats', JSON.parse(store['ms.stats.v1']).dayPlayed, 3);
check('button offers a new word', $('btn-again').textContent, 'New Word');
$('btn-again').click();
check('New Word goes back to word entry', [$('setup').cls.has('hidden'), $('word-input').value], [false, '']);
$('setup-back').click();
check('Back goes home', $('home').cls.has('hidden'), false);

// A damaged save is ignored.
store['ms.game.v1'] = JSON.stringify({ mode: '1p', word: '12', guesses: ['A'] });
bootApp();
check('bad save: home screen', $('game').cls.has('hidden'), true);
check('bad save cleared', saved(), null);

console.log(failures ? failures + ' failed' : 'all passed');
process.exit(failures ? 1 : 0);
