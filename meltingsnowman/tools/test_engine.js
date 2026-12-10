#!/usr/bin/env node
/*
 * Rules and word-list tests. Run:  node meltingsnowman/tools/test_engine.js
 */
'use strict';
var path = require('path');
var E = require(path.join(__dirname, '..', 'engine.js'));
var WORDS = require(path.join(__dirname, '..', 'words.js'));
var Snowman = require(path.join(__dirname, '..', 'snowman.js'));

var failures = 0;
function check(name, got, want) {
  var ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) failures++;
  console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : '  got ' + JSON.stringify(got) + ', want ' + JSON.stringify(want)));
}

// ----- Typed-in words -----
check('normalizes case and spaces', E.validateWord('  ice   cream '), { ok: true, word: 'ICE CREAM' });
check('curly apostrophe made straight', E.validateWord('Rock ’n’ roll').word, "ROCK 'N' ROLL");
check('empty refused', E.validateWord('   ').ok, false);
check('digits refused', E.validateWord('abc1').ok, false);
check('one letter refused', E.validateWord('a').ok, false);
check('two letters allowed', E.validateWord('ox').ok, true);
check('17-letter word refused', E.validateWord('abcdefghijklmnopq').ok, false);
check('16-letter word allowed', E.validateWord('abcdefghijklmnop').ok, true);
check('over 30 characters refused', E.validateWord('aaaa bbbb cccc dddd eeee ffff gg').ok, false);
check('hyphen allowed', E.validateWord('jack-in-the-box').word, 'JACK-IN-THE-BOX');

// ----- Guessing -----
var st = E.evaluate('ICE CREAM', ['E', 'Z']);
check('hits', st.hits, ['E']);
check('misses', st.misses, ['Z']);
check('shown letters and blanks (space always shown)', st.shown, ['', '', 'E', ' ', '', '', 'E', '', '']);
check('left', st.left, E.MAX_MISSES - 1);
check('not over', st.over, false);
check('won when every letter guessed', E.evaluate('ICE CREAM', ['I', 'C', 'E', 'R', 'A', 'M']).won, true);
check("punctuation needn't be guessed", E.evaluate("JACK-O'", ['J', 'A', 'C', 'K', 'O']).won, true);
var lost = E.evaluate('CAT', ['B', 'D', 'E', 'F', 'G', 'H', 'I']);
check('7 misses loses', [lost.lost, lost.over, lost.left], [true, true, 0]);
check('6 misses still playing', E.evaluate('CAT', ['B', 'D', 'E', 'F', 'G', 'H']).over, false);
check('no guessing after a loss', E.canGuess('CAT', ['B', 'D', 'E', 'F', 'G', 'H', 'I'], 'C'), false);
check('no guessing a letter twice', E.canGuess('CAT', ['C'], 'C'), false);
check('no guessing a non-letter', E.canGuess('CAT', [], '-'), false);
check('a new letter can be guessed', E.canGuess('CAT', ['C'], 'A'), true);

// ----- Word lists -----
var entries = E.wordEntries(WORDS);
var seen = {}, dupes = [], bad = [];
entries.forEach(function (e) {
  if (seen[e.word]) dupes.push(e.word);
  seen[e.word] = true;
  var v = E.validateWord(e.word);
  if (!v.ok || v.word !== e.word) bad.push(e.word);
});
check('no word appears twice', dupes, []);
check('every word is valid', bad, []);
var thin = [];
Object.keys(WORDS).forEach(function (c) {
  E.LEVELS.forEach(function (l) {
    var n = entries.filter(function (e) { return e.category === c && e.level === l; }).length;
    if (n < 12) thin.push(c + '/' + l + ': ' + n);
  });
});
check('every category has at least 12 words per level', thin, []);
console.log('     ' + entries.length + ' words in ' + Object.keys(WORDS).length + ' categories');

// ----- Picking words -----
var seq = 0;
function fakeRand() { seq = (seq * 9301 + 49297) % 233280; return seq / 233280; }
var animalsEasy = entries.filter(function (e) { return e.category === 'Animals' && e.level === 'easy'; });
var recent = [], repeats = 0;
for (var i = 0; i < animalsEasy.length; i++) {
  var p = E.pickWord(entries, ['easy'], ['Animals'], recent, fakeRand);
  if (recent.indexOf(p.word) >= 0) repeats++;
  if (p.category !== 'Animals' || p.level !== 'easy') repeats += 100;
  recent.push(p.word);
}
check('no repeats until the whole list has been played', repeats, 0);
var next = E.pickWord(entries, ['easy'], ['Animals'], recent, fakeRand);
check('then starts over, but not with the last word', next.word !== recent[recent.length - 1], true);
var any = {};
for (i = 0; i < 300; i++) any[E.pickWord(entries, ['hard'], 'any', [], Math.random).category] = true;
check('"any" picks from every category', Object.keys(any).length, Object.keys(WORDS).length);
var two = {};
for (i = 0; i < 200; i++) two[E.pickWord(entries, ['medium'], ['Music', 'School'], [], Math.random).category] = true;
check('several categories: picks from just those', Object.keys(two).sort(), ['Music', 'School']);
check('no categories: nothing to pick', E.pickWord(entries, ['easy'], [], []), null);
check('no levels: nothing to pick', E.pickWord(entries, [], 'any', []), null);
var lv = {};
for (i = 0; i < 200; i++) lv[E.pickWord(entries, ['easy', 'hard'], 'any', [], Math.random).level] = true;
check('several levels: picks from just those', Object.keys(lv).sort(), ['easy', 'hard']);

// ----- Snowman drawing -----
function count(shapes, pred) {
  var n = 0;
  shapes.forEach(function walk(s) { if (s.t === 'group') s.items.forEach(walk); else if (pred(s)) n++; });
  return n;
}
var full = Snowman.scene(Snowman.settled(0));
var melted = Snowman.scene(Snowman.settled(7));
var snowballs = function (s) { return s.t === 'ellipse' && s.fill === 'snow' && s.stroke; };
check('three snowballs at the start', count(full, snowballs), 3);
check('none left after the last wrong guess', count(melted, snowballs), 0);
check('every part is still drawn (on the ground) at the end', count(melted, function (s) { return s.fill === '#2b2b33'; }), 10);
var svg = Snowman.toSVG(Snowman.scene(Snowman.settled(3, 7, { happy: true, sunset: 1, mood: 1.3 })));
check('SVG has no NaN', /NaN|undefined/.test(svg), false);
check('a win waves the arm still on', /wave-r/.test(svg) && !/wave-l/.test(svg), true);

console.log(failures ? failures + ' failed' : 'all passed');
process.exit(failures ? 1 : 0);
