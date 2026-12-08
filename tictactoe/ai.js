/*
 * Tic-Tac-Toe rules and computer opponent. Board: array of 9 cells (0 empty,
 * 1 = X, 2 = O), index = row * 3 + col. Works in the page and in Node.
 */
(function (root) {
  'use strict';

  var LINES = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
    [0, 3, 6], [1, 4, 7], [2, 5, 8], // columns
    [0, 4, 8], [2, 4, 6]             // diagonals
  ];

  // null while the game goes on; otherwise { winner: 0 (draw) | 1 | 2, lines: [[a, b, c], ...] }.
  // One move can complete two lines at once, so every completed line is returned.
  function result(board) {
    var lines = [], w = 0;
    LINES.forEach(function (l) {
      var p = board[l[0]];
      if (p && p === board[l[1]] && p === board[l[2]]) { w = p; lines.push(l.slice()); }
    });
    if (w) return { winner: w, lines: lines };
    for (var i = 0; i < 9; i++) if (!board[i]) return null;
    return { winner: 0, lines: [] };
  }

  function empties(board) {
    var out = [];
    for (var i = 0; i < 9; i++) if (!board[i]) out.push(i);
    return out;
  }

  // Score for `me` with `toMove` to play: >0 win (sooner is higher), <0 loss (later is higher), 0 draw.
  function minimax(board, toMove, me, depth) {
    var r = result(board);
    if (r) return r.winner === 0 ? 0 : (r.winner === me ? 10 - depth : depth - 10);
    var best = toMove === me ? -Infinity : Infinity;
    for (var i = 0; i < 9; i++) {
      if (board[i]) continue;
      board[i] = toMove;
      var s = minimax(board, 3 - toMove, me, depth + 1);
      board[i] = 0;
      best = toMove === me ? Math.max(best, s) : Math.min(best, s);
    }
    return best;
  }

  // Every move that keeps the best result (perfect play).
  function bestMoves(board, me) {
    var best = -Infinity, moves = [];
    empties(board).forEach(function (i) {
      board[i] = me;
      var s = minimax(board, 3 - me, me, 1);
      board[i] = 0;
      if (s > best) { best = s; moves = [i]; } else if (s === best) moves.push(i);
    });
    return moves;
  }

  // A cell that completes a line for player p, or -1.
  function finishingMove(board, p) {
    var open = empties(board);
    for (var k = 0; k < open.length; k++) {
      board[open[k]] = p;
      var won = result(board);
      board[open[k]] = 0;
      if (won && won.winner === p) return open[k];
    }
    return -1;
  }

  function pick(list, rnd) { return list[Math.floor(rnd() * list.length)]; }

  // level: 'easy' (makes mistakes) or 'hard' (never loses).
  function chooseMove(board, me, level, rnd) {
    rnd = rnd || Math.random;
    board = board.slice();
    var open = empties(board);
    if (!open.length) return -1;
    if (level === 'easy') {
      var win = finishingMove(board, me);
      if (win >= 0 && rnd() < 0.6) return win;          // often spots its own win
      var block = finishingMove(board, 3 - me);
      if (block >= 0 && rnd() < 0.4) return block;      // sometimes blocks yours
      return pick(open, rnd);
    }
    return pick(bestMoves(board, me), rnd);
  }

  var api = { LINES: LINES, result: result, empties: empties, chooseMove: chooseMove, bestMoves: bestMoves };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.TTTAI = api;
})(this);
