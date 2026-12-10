#!/usr/bin/env node
/*
 * Rules tests. Run:  node codebreaker/tools/test_engine.js
 */
'use strict';
var path = require('path');
var E = require(path.join(__dirname, '..', 'engine.js'));

var failures = 0;
function check(name, got, want) {
  var ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) failures++;
  console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : '  got ' + JSON.stringify(got) + ', want ' + JSON.stringify(want)));
}

var R = 0, O = 1, Y = 2, G = 3, B = 4, P = 5;

// ----- Codes -----
check('six colors', E.COLORS, ['red', 'orange', 'yellow', 'green', 'blue', 'purple']);
check('a full code', E.isCode([R, R, B, G], 4), true);
check('wrong length', E.isCode([R, R, B], 4), false);
check('no blanks', E.isCode([R, null, B, G], 4), false);
check('no made-up colors', E.isCode([R, 6, B, G], 4), false);
var seq = 0;
function fakeRand() { seq = (seq * 9301 + 49297) % 233280; return seq / 233280; }
var counts = [0, 0, 0, 0, 0, 0], allOk = true;
for (var i = 0; i < 600; i++) {
  var c = E.randomCode(6, fakeRand);
  if (!E.isCode(c, 6)) allOk = false;
  c.forEach(function (x) { counts[x]++; });
}
check('random codes are full codes', allOk, true);
check('...using every color', counts.every(function (n) { return n > 400; }), true);
check('random code length', [4, 5, 6].map(function (n) { return E.randomCode(n).length; }), [4, 5, 6]);

// ----- Scoring -----
function sc(code, guess) { var s = E.score(code, guess); return [s.exact, s.near, s.marks.join(' ')]; }
check('all right', sc([R, B, G, Y], [R, B, G, Y]), [4, 0, 'exact exact exact exact']);
check('nothing right', sc([R, B, G, Y], [O, O, P, P]), [0, 0, 'none none none none']);
check('the example', sc([R, B, G, Y], [R, G, P, B]), [1, 2, 'exact near none near']);
check('all the right colors, all moved', sc([R, B, G, Y], [Y, G, B, R]), [0, 4, 'near near near near']);
// Repeats: each peg of the code earns one mark at most.
check('one red in the code, four guessed', sc([B, R, G, Y], [R, R, R, R]), [1, 0, 'none exact none none']);
check('one red, guessed twice in wrong spots: only the first is marked', sc([B, G, R, Y], [R, R, B, B]), [0, 2, 'near none near none']);
check('right spots come first', sc([R, B, B, G], [B, B, R, R]), [1, 2, 'near exact near none']);
check('two reds in the code, three guessed', sc([R, R, G, B], [G, R, R, R]), [1, 2, 'near exact near none']);
check('two in the code, one guessed: one mark', sc([R, R, G, B], [P, P, P, R]), [0, 1, 'none none none near']);
check('repeats in the code all right', sc([Y, Y, Y, Y, Y, Y], [Y, Y, Y, Y, Y, Y]), [6, 0, 'exact exact exact exact exact exact']);
check('5 slots', sc([R, O, Y, G, B], [O, R, Y, P, P]), [1, 2, 'near near exact none none']);

// ----- Games -----
var game = { slots: 4, level: 'easy', code: [R, B, G, Y], guesses: [] };
var st = E.evaluate(game);
check('easy: 10 guesses', [st.max, st.left, st.over], [10, 10, false]);
check('hard: 12 guesses', E.evaluate({ slots: 4, level: 'hard', code: [R, B, G, Y], guesses: [] }).max, 12);
check('can guess a full code', E.canGuess(game, [R, R, R, R]), true);
check("can't guess a part code", E.canGuess(game, [R, R, R, null]), false);
check("can't guess the wrong length", E.canGuess(game, [R, R, R, R, R]), false);
for (i = 0; i < 9; i++) game.guesses.push([P, P, P, P]);
st = E.evaluate(game);
check('9 wrong: still playing', [st.left, st.over], [1, false]);
game.guesses.push([R, B, G, Y]);
st = E.evaluate(game);
check('right on the last guess wins', [st.won, st.lost, st.over], [true, false, true]);
check('no guessing after a win', E.canGuess(game, [R, R, R, R]), false);
game.guesses[9] = [P, P, P, O];
st = E.evaluate(game);
check('10 wrong loses on Easy', [st.won, st.lost, st.left], [false, true, 0]);
game.level = 'hard';
st = E.evaluate(game);
check('...but not on Hard', [st.over, st.left], [false, 2]);
check('results for each guess', st.results.length, 10);

console.log(failures ? failures + ' failed' : 'all passed');
process.exit(failures ? 1 : 0);
