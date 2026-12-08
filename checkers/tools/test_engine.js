#!/usr/bin/env node
/*
 * Engine tests. Run:  node checkers/tools/test_engine.js
 *
 * "Perft" counts every legal move sequence to a fixed depth from the start
 * and compares with the published totals for American checkers. Any rules bug
 * (compulsory jumps, multi-jumps, crowning) shows up as a wrong count. Then a
 * few hand-made positions check the rules one at a time.
 */
'use strict';
var path = require('path');
var K = require(path.join(__dirname, '..', 'engine.js'));
var BLACK = K.BLACK, RED = K.RED;

var failures = 0;
function check(name, got, want) {
  var ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) failures++;
  console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : '  got ' + JSON.stringify(got) + ', want ' + JSON.stringify(want)));
}
function texts(pos) { return pos.legalMoves().map(K.moveToText).sort(); }
function at(o) { var p = new K.Position(); p.setup(o); return p; }

console.log('# Perft');
var PERFT = [7, 49, 302, 1469, 7361, 36768, 179740, 845931];
var pos = new K.Position(), h1 = pos.h1, h2 = pos.h2;
PERFT.forEach(function (n, i) { check('start depth ' + (i + 1), pos.perft(i + 1), n); });
check('hash restored after perft', pos.h1 === h1 && pos.h2 === h2, true);

console.log('# Rules');
check('opening moves', texts(new K.Position()), ['a3-b4', 'c3-b4', 'c3-d4', 'e3-d4', 'e3-f4', 'g3-f4', 'g3-h4']);

check('a jump must be taken',
  texts(at({ black: ['c3', 'g3'], red: ['d4'] })), ['c3xe5']);

check('men capture only forwards',
  texts(at({ black: ['e5'], red: ['d4'], turn: BLACK })), ['e5-d6', 'e5-f6']);

check('a king captures backwards',
  texts(at({ black: ['Ke5'], red: ['d4'] })), ['e5xc3']);

check('a multi-jump must be finished',
  texts(at({ black: ['a1'], red: ['b2', 'd4'] })), ['a1xc3xe5']);

check('branching multi-jump gives each route',
  texts(at({ black: ['c1'], red: ['d2', 'd4', 'f4'] })), ['c1xe3xc5', 'c1xe3xg5']);

check('any capture may be chosen, not just the longest',
  texts(at({ black: ['a1', 'h2'], red: ['b2', 'd4', 'g3'] })), ['a1xc3xe5', 'h2xf4']);

check('a man that is crowned stops jumping',
  texts(at({ black: ['d6'], red: ['e7', 'g7'] })), ['d6xf8']);
check('...and becomes a king', at({ black: ['d6'], red: ['e7', 'g7'] }).legalMoves()[0].crown, true);
check('a king jumps on where a man could not',
  texts(at({ black: ['Kd6'], red: ['e7', 'g7'] })), ['d6xf8xh6']);

check('a piece cannot be jumped twice',
  texts(at({ black: ['Ka1'], red: ['b2', 'd2', 'b4', 'd4'] })).length > 0, true);
var ring = at({ black: ['Ka1'], red: ['b2', 'd2', 'b4', 'd4'] }).legalMoves();
check('...each capture in a loop is different',
  ring.every(function (m) { return new Set(m.caps).size === m.caps.length; }), true);

var p = at({ black: ['c3'], red: ['e7'] });
p.playText('c3-d4');
check('turn passes to Red', p.turn, RED);
p.unmake();
check('unmake restores the board', texts(p), ['c3-b4', 'c3-d4']);

check('no pieces left loses', at({ black: ['c3'], red: [], turn: RED }).status(), 'nopieces');
check('no moves left loses', at({ black: ['a1'], red: ['b2', 'c3'], turn: BLACK }).status(), 'blocked');

var rep = at({ black: ['Ka1'], red: ['Kh8'] });
['a1-b2', 'h8-g7', 'b2-a1', 'g7-h8', 'a1-b2', 'h8-g7', 'b2-a1', 'g7-h8'].forEach(function (t) { rep.playText(t); });
check('same position three times is a draw', rep.status(), 'repetition');

var q2 = at({ black: ['Ka1'], red: ['Kh8'] });
q2.quiet = K.QUIET_LIMIT - 1;
q2.playText('a1-b2');
check('the 40-move count reaches the limit', q2.status(), 'quiet');

console.log('# Computer');
check('takes a free piece (hard)', K.moveToText(K.chooseMoveFromPosition(
  at({ black: ['c3', 'g1'], red: ['d4', 'h8'] }), 'hard')), 'c3xe5');
var safe = at({ black: ['e3', 'a1'], red: ['g5', 'h6', 'b8'], turn: BLACK });
var choice = K.moveToText(K.chooseMoveFromPosition(safe, 'hard'));
check('does not walk into a capture (hard)', choice !== 'e3-f4', true);
var t0 = Date.now();
K.chooseMove([], 'hard');
check('hard answers within 2 seconds', Date.now() - t0 < 2000, true);
['easy', 'medium', 'hard'].forEach(function (lv) {
  var mv = K.chooseMove(['c3-d4', 'f6-e5'], lv);
  var q = new K.Position(); q.playText('c3-d4'); q.playText('f6-e5');
  check(lv + ' returns a legal move', !!q.findText(mv), true);
});

if (failures) { console.log('\n' + failures + ' FAILED'); process.exit(1); }
console.log('\nall passed');
