/*
 * Clear-out solver: looks for a way to clear a no-refill board down to 0 sweets.
 * A beam search: after each move it keeps only the most promising boards (fewest
 * sweets left, few stranded sweets, specials in hand) and carries on from those.
 * Finding a clear proves the board can be cleared; failing proves nothing.
 * Used by make_boards.js (to choose the monthly boards) and test_boards.js.
 */
'use strict';
var E = require('../engine.js');

// Same board, same position: skip it (sweet ids don't matter, only kinds and specials).
var SPECIAL = { '': 0, row: 1, col: 2, bomb: 3, crystal: 4 };
function key(st) {
  var s = '';
  for (var i = 0; i < st.cells.length; i++) { var p = st.cells[i]; s += p ? String.fromCharCode(65 + (p.k + 1) * 5 + SPECIAL[p.s || '']) : '.'; }
  return s;
}

// Lower is better.
function rate(st) {
  var left = 0, count = {}, specials = 0, crystals = 0;
  for (var i = 0; i < st.cells.length; i++) {
    var p = st.cells[i];
    if (!p) continue;
    left++;
    if (p.s) { specials++; if (p.s === 'crystal') crystals++; }
    if (p.k >= 0) count[p.k] = (count[p.k] || 0) + 1;
  }
  var stranded = 0; // a kind with only 1 or 2 left can't be matched away
  for (var k in count) if (count[k] < 3) stranded += count[k];
  return left + 1.5 * stranded - 2 * specials - 4 * crystals;
}

// opts: { width (boards kept per move, default 1000), ms (time limit, default 60000) }
// Returns { left: fewest sweets left found, path: [{a, b}, ...] to get there, ms }.
function solve(start, opts) {
  opts = opts || {};
  var width = opts.width || 1000, limit = opts.ms || 60000, t0 = Date.now();
  var beam = [{ st: start, path: [] }], seen = {};
  var best = { left: E.piecesLeft(start), path: [] };
  while (beam.length && Date.now() - t0 < limit) {
    var next = [];
    for (var b = 0; b < beam.length; b++) {
      var node = beam[b], moves = E.findMoves(node.st);
      for (var m = 0; m < moves.length; m++) {
        var res = E.move(node.st, moves[m].a, moves[m].b, true);
        if (!res) continue;
        var k = key(res.state);
        if (seen[k]) continue;
        seen[k] = true;
        var path = node.path.concat([moves[m]]), left = E.piecesLeft(res.state);
        if (left < best.left) best = { left: left, path: path };
        if (left === 0) return { left: 0, path: path, ms: Date.now() - t0 };
        next.push({ st: res.state, path: path, h: rate(res.state) });
      }
    }
    next.sort(function (x, y) { return x.h - y.h; });
    beam = next.slice(0, width);
  }
  best.ms = Date.now() - t0;
  return best;
}

// Plays a path from the start; returns the sweets left (or -1 if a move doesn't work).
function replay(start, path) {
  var st = start;
  for (var i = 0; i < path.length; i++) {
    var res = E.move(st, path[i].a, path[i].b, true);
    if (!res) return -1;
    st = res.state;
  }
  return E.piecesLeft(st);
}

module.exports = { solve: solve, replay: replay };
