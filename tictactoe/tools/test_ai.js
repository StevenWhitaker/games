#!/usr/bin/env node
/*
 * Checks the computer opponent. Run:  node tictactoe/tools/test_ai.js
 * Hard: explores every game against every possible opponent, with Hard trying
 * each of its equally good choices, and fails if it can ever lose.
 */
'use strict';
var AI = require('../ai.js');
var failures = 0;
function check(name, ok, detail) {
  if (!ok) failures++;
  console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok || !detail ? '' : '  ' + detail));
}

// Returns the number of games explored; throws on a loss.
function explore(board, toMove, cpu, history) {
  var r = AI.result(board);
  if (r) {
    if (r.winner === 3 - cpu) throw new Error('Hard lost: ' + history.join(','));
    return 1;
  }
  var moves = toMove === cpu ? AI.bestMoves(board, cpu) : AI.empties(board);
  var n = 0;
  moves.forEach(function (i) {
    board[i] = toMove;
    n += explore(board, 3 - toMove, cpu, history.concat(i));
    board[i] = 0;
  });
  return n;
}

[1, 2].forEach(function (cpu) {
  [cpu, 3 - cpu].forEach(function (first) {
    var label = 'Hard as ' + (cpu === 1 ? 'X' : 'O') + (first === cpu ? ', moving first' : ', moving second');
    try {
      var games = explore([0, 0, 0, 0, 0, 0, 0, 0, 0], first, cpu, []);
      check(label + ' never loses (' + games + ' games)', true);
    } catch (e) { check(label + ' never loses', false, e.message); }
  });
});

// Hard takes a win immediately rather than a slower one.
var b = [1, 1, 0, 2, 2, 0, 0, 0, 0];
check('Hard wins at once when it can', AI.chooseMove(b, 2, 'hard') === 5);
check('Hard blocks', AI.chooseMove([1, 1, 0, 0, 2, 0, 0, 0, 0], 2, 'hard') === 2);

// Results.
check('row win found', JSON.stringify(AI.result([1, 1, 1, 2, 2, 0, 0, 0, 0])) === JSON.stringify({ winner: 1, lines: [[0, 1, 2]] }));
check('double line found', AI.result([1, 2, 1, 2, 1, 2, 1, 2, 1]).lines.length === 2);
check('draw found', AI.result([1, 2, 1, 1, 2, 2, 2, 1, 1]).winner === 0);
check('game goes on', AI.result([1, 0, 0, 0, 0, 0, 0, 0, 0]) === null);

// Easy is beatable: play Hard (as X, first) against Easy (as O) many times.
var wins = 0, losses = 0, games = 200;
for (var g = 0; g < games; g++) {
  var bd = [0, 0, 0, 0, 0, 0, 0, 0, 0], p = 1, r;
  while (!(r = AI.result(bd))) { bd[AI.chooseMove(bd, p, p === 1 ? 'hard' : 'easy')] = p; p = 3 - p; }
  if (r.winner === 1) wins++; else if (r.winner === 2) losses++;
}
check('Easy loses often to perfect play (' + wins + '/' + games + ')', wins > games * 0.4);
check('Easy never beats Hard', losses === 0);

// Easy always returns a legal move.
var legal = true;
for (var t = 0; t < 500; t++) {
  var bb = [0, 0, 0, 0, 0, 0, 0, 0, 0], q = 1;
  while (!AI.result(bb)) {
    var m = AI.chooseMove(bb, q, 'easy');
    if (bb[m] !== 0) { legal = false; break; }
    bb[m] = q; q = 3 - q;
  }
}
check('Easy only plays empty cells', legal);

console.log(failures ? failures + ' failed' : 'all passed');
process.exit(failures ? 1 : 0);
