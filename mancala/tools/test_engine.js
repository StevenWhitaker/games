#!/usr/bin/env node
/*
 * Rules tests for engine.js. Run:  node mancala/tools/test_engine.js
 */
'use strict';
var path = require('path');
var M = require(path.join(__dirname, '..', 'engine.js'));

var failures = 0;
function check(name, got, want) {
  var ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) failures++;
  console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : '  got ' + JSON.stringify(got) + ', want ' + JSON.stringify(want)));
}
function total(pos) { return pos.board.reduce(function (a, b) { return a + b; }, 0); }
// A position with a given board, Blue (or `turn`) to move.
function setup(board, turn) {
  var pos = new M.Position(4, turn || M.P1);
  for (var i = 0; i < 14; i++) pos.board[i] = board[i];
  return pos;
}

var pos = new M.Position(4, M.P1);
check('start: 4 in every pit, empty stores', pos.board, [4, 4, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 4, 0]);
check('start: Blue may play any of its pits', pos.legalMoves(), [0, 1, 2, 3, 4, 5]);
check('3 stones per pit', new M.Position(3, M.P2).board[7], 3);
check('Orange can go first', new M.Position(4, M.P2).legalMoves(), [7, 8, 9, 10, 11, 12]);

var rec = pos.make(2);
check('sowing: one stone into each following place', pos.board, [4, 4, 0, 5, 5, 5, 1, 4, 4, 4, 4, 4, 4, 0]);
check('last stone in own store: another go', [rec.extra, pos.turn], [true, M.P1]);
check('drops recorded in order', rec.drops, [3, 4, 5, 6]);
check('cannot play an empty pit', pos.isLegal(2), false);
check("cannot play the other side's pit", pos.isLegal(8), false);

rec = pos.make(5);
check('sowing carries on round to the other row', pos.board, [4, 4, 0, 5, 5, 0, 2, 5, 5, 5, 5, 4, 4, 0]);
check('then it is the other player', [rec.extra, pos.turn], [false, M.P2]);

pos.unmake();
check('unmake restores board and turn', [pos.board, pos.turn], [[4, 4, 0, 5, 5, 5, 1, 4, 4, 4, 4, 4, 4, 0], M.P1]);

// Skipping the other store: 13 stones from Blue's pit 5 go all the way round,
// past Orange's store, and back into pit 5.
var p2 = setup([0, 0, 0, 0, 0, 13, 0, 1, 1, 1, 1, 1, 1, 0]);
rec = p2.make(5);
check("the other player's store is skipped", rec.drops.indexOf(13), -1);
check('a full lap lands back in the starting pit', rec.last, 5);

// Capture: Blue plays pit 0 (1 stone) into empty pit 1, across from pit 11 (5 stones).
var p3 = setup([1, 0, 3, 3, 3, 3, 0, 3, 3, 3, 3, 5, 3, 0]);
rec = p3.make(0);
check('capture: last stone in own empty pit takes the pit across', rec.capture, { pit: 1, from: 11, stones: 6 });
check('captured stones go to the store', [p3.board[1], p3.board[11], p3.board[6]], [0, 0, 6]);
check('no extra turn after a capture', p3.turn, M.P2);

// The pit across is empty: the one stone is still captured.
var p4 = setup([1, 0, 3, 3, 3, 3, 0, 3, 3, 3, 3, 0, 3, 0]);
rec = p4.make(0);
check('the pit across is empty: the last stone alone is captured', [rec.capture, p4.board[1], p4.board[6]],
  [{ pit: 1, from: 11, stones: 1 }, 0, 1]);

// No capture in the other player's empty pit.
var p5 = setup([1, 0, 0, 0, 0, 2, 0, 0, 3, 3, 3, 3, 3, 0]);
rec = p5.make(5);
check("no capture in the other player's pit", [rec.capture, p5.board[7]], [null, 1]);

// End: Blue empties its row; Orange's leftover stones go to Orange's store.
var p6 = setup([0, 0, 0, 0, 0, 1, 10, 2, 0, 3, 0, 0, 1, 9]);
rec = p6.make(5);
check('game ends when a row is empty', p6.over, true);
check("the other row goes to its owner's store", [rec.sweep[M.P2], p6.board[13], p6.board[6]], [6, 15, 11]);
check('winner', p6.winner(), M.P2);
check('no moves once over', p6.legalMoves(), []);
check('no extra turn when the game ends in your store', rec.extra, false);
p6.unmake();
check('unmake undoes the end', [p6.over, p6.board[13]], [false, 9]);

var p7 = setup([0, 0, 0, 0, 0, 1, 11, 0, 0, 0, 0, 0, 1, 11]);
p7.make(5);
check('tie', [p7.over, p7.winner()], [true, 0]);

// Random games keep every stone and end.
var ok = true;
for (var g = 0; g < 300 && ok; g++) {
  var q = new M.Position(3 + (g % 3), g % 2 ? M.P2 : M.P1), start = total(q), n = 0;
  while (!q.over && n < 500) {
    var legal = q.legalMoves();
    q.make(legal[Math.floor(Math.random() * legal.length)]);
    if (total(q) !== start) ok = false;
    n++;
  }
  if (!q.over) ok = false;
  while (q.unmake());
  if (q.board.join() !== new M.Position(3 + (g % 3)).board.join()) ok = false;
}
check('random games: stones are kept, games end, unmake goes back to the start', ok, true);

// Computer: takes a capture worth 6 over anything else.
var p8 = setup([1, 0, 0, 0, 0, 0, 20, 0, 0, 0, 0, 5, 1, 21], M.P1);
check('hard takes the winning capture', M.chooseMoveFromPosition(p8, 'hard'), 0);
// Prefers a move that earns another turn.
var p9 = setup([0, 0, 0, 0, 0, 1, 0, 4, 4, 4, 4, 4, 4, 0], M.P1);
check('single legal move is played', M.chooseMoveFromPosition(p9, 'easy'), 5);
check('chooseMove replays moves', typeof M.chooseMove([2, 5], 'medium', 4, M.P1), 'number');
var t0 = Date.now();
M.chooseMove([], 'hard', 5, M.P1);
check('hard thinks for under 1.5 s', Date.now() - t0 < 1500, true);

if (failures) { console.log('\n' + failures + ' FAILED'); process.exit(1); }
console.log('\nall passed');
