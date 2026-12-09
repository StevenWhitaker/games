/*
 * Four Fall computer opponent.
 *
 * Loaded two ways:
 *   - as a Web Worker (new Worker('ai.js')) so thinking never freezes the UI;
 *   - as a plain <script> on the page, as a fallback if the worker can't start.
 *
 * Players: 1 = whoever moves first, 2 = the other side (colors don't matter here).
 * Board cells are indexed col * ROWS + row, with row 0 at the bottom.
 */
'use strict';

var C4AI = (function () {
  var COLS = 7, ROWS = 6, CELLS = COLS * ROWS;
  var ORDER = [3, 2, 4, 1, 5, 0, 6]; // try center columns first
  var WIN = 1000000;
  var MATE = WIN - 1000; // scores above this are forced wins

  // Easy and Medium don't look ahead (see simpleMove). Hard searches:
  // depth = moves looked ahead, time = ms budget, margin = how far below the
  // best score a move may be and still get picked at random (adds variety).
  var LEVELS = {
    hard: { depth: 4, time: 1500, margin: 8 }
  };

  // ---- All 69 possible lines of four, and which lines pass through each cell.
  var WINDOWS = [];
  (function () {
    var dirs = [[1, 0], [0, 1], [1, 1], [1, -1]];
    for (var c = 0; c < COLS; c++) {
      for (var r = 0; r < ROWS; r++) {
        for (var d = 0; d < 4; d++) {
          var dc = dirs[d][0], dr = dirs[d][1];
          var ec = c + 3 * dc, er = r + 3 * dr;
          if (ec < 0 || ec >= COLS || er < 0 || er >= ROWS) continue;
          var w = [];
          for (var k = 0; k < 4; k++) w.push((c + k * dc) * ROWS + (r + k * dr));
          WINDOWS.push(w);
        }
      }
    }
  })();
  var NW = WINDOWS.length;

  var CW_START = new Int16Array(CELLS + 1);
  var CW_LIST;
  (function () {
    var lists = [];
    for (var i = 0; i < CELLS; i++) lists.push([]);
    WINDOWS.forEach(function (w, wi) {
      w.forEach(function (cell) { lists[cell].push(wi); });
    });
    var flat = [];
    for (var j = 0; j < CELLS; j++) {
      CW_START[j] = flat.length;
      flat = flat.concat(lists[j]);
    }
    CW_START[CELLS] = flat.length;
    CW_LIST = new Int16Array(flat);
  })();

  // ---- Zobrist hashing for the transposition table (fixed seed: deterministic).
  var seed = 0x2545f491;
  function rnd32() {
    seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
    return seed | 0;
  }
  var Z1 = new Int32Array(3 * CELLS), Z2 = new Int32Array(3 * CELLS);
  for (var zi = 0; zi < Z1.length; zi++) { Z1[zi] = rnd32(); Z2[zi] = rnd32(); }

  var TT_SIZE = 1 << 19, TT_MASK = TT_SIZE - 1;
  var ttKey = new Int32Array(TT_SIZE);
  var ttScore = new Int32Array(TT_SIZE);
  var ttDepth = new Int8Array(TT_SIZE);
  var ttFlag = new Int8Array(TT_SIZE); // 0 empty, 1 exact, 2 lower bound, 3 upper bound
  var ttMove = new Int8Array(TT_SIZE);

  // ---- Position state.
  var board = new Int8Array(CELLS);
  var heights = new Int8Array(COLS);
  var cnt1 = new Int8Array(NW), cnt2 = new Int8Array(NW);
  var cnts = [null, cnt1, cnt2];
  var nMoves = 0, h1 = 0, h2 = 0;
  var nodes = 0, deadline = 0, timedOut = false;

  function reset() {
    board.fill(0); heights.fill(0); cnt1.fill(0); cnt2.fill(0);
    nMoves = 0; h1 = 0; h2 = 0;
  }

  function play(col, p) {
    var cell = col * ROWS + heights[col];
    board[cell] = p; heights[col]++; nMoves++;
    h1 ^= Z1[p * CELLS + cell]; h2 ^= Z2[p * CELLS + cell];
    var cnt = cnts[p], won = false;
    for (var i = CW_START[cell], e = CW_START[cell + 1]; i < e; i++) {
      if (++cnt[CW_LIST[i]] === 4) won = true;
    }
    return won;
  }

  function unplay(col, p) {
    heights[col]--;
    var cell = col * ROWS + heights[col];
    board[cell] = 0; nMoves--;
    h1 ^= Z1[p * CELLS + cell]; h2 ^= Z2[p * CELLS + cell];
    var cnt = cnts[p];
    for (var i = CW_START[cell], e = CW_START[cell + 1]; i < e; i++) cnt[CW_LIST[i]]--;
  }

  // Would player p win immediately by playing in col?
  function winsAt(col, p) {
    if (heights[col] >= ROWS) return false;
    var cell = col * ROWS + heights[col], cnt = cnts[p];
    for (var i = CW_START[cell], e = CW_START[cell + 1]; i < e; i++) {
      if (cnt[CW_LIST[i]] === 3) return true;
    }
    return false;
  }

  // ---- Static evaluation, from the point of view of player p.
  function threatValue(w, p) {
    var cells = WINDOWS[w], cell = cells[0];
    for (var k = 0; k < 4; k++) if (board[cells[k]] === 0) { cell = cells[k]; break; }
    var row = cell % ROWS;
    // Parity: the first player profits from threats on odd rows (1st, 3rd, 5th
    // from the bottom), the second player from threats on even rows.
    return ((p === 1) === (row % 2 === 0)) ? 24 : 16;
  }

  function evaluate(p) {
    var s = 0;
    for (var w = 0; w < NW; w++) {
      var a = cnt1[w], b = cnt2[w];
      if (a && b) continue;
      if (a) s += a === 3 ? threatValue(w, 1) : (a === 2 ? 4 : 1);
      else if (b) s -= b === 3 ? threatValue(w, 2) : (b === 2 ? 4 : 1);
    }
    for (var r = 0; r < heights[3]; r++) s += board[3 * ROWS + r] === 1 ? 3 : -3;
    return p === 1 ? s : -s;
  }

  function toTT(s, ply) { return s > MATE ? s + ply : (s < -MATE ? s - ply : s); }
  function fromTT(s, ply) { return s > MATE ? s - ply : (s < -MATE ? s + ply : s); }

  // ---- Negamax with alpha-beta pruning and a transposition table.
  function negamax(p, depth, alpha, beta, ply) {
    if ((++nodes & 2047) === 0 && Date.now() > deadline) timedOut = true;
    if (timedOut) return 0;

    var o = 3 - p, c, i;
    for (c = 0; c < COLS; c++) if (winsAt(c, p)) return WIN - ply - 1;
    if (nMoves >= CELLS - 1) return 0; // last move can't win (checked above): draw

    var forced = -1, threats = 0;
    for (c = 0; c < COLS; c++) if (winsAt(c, o)) { threats++; forced = c; }
    if (threats > 1) return -(WIN - ply - 2); // can't block two threats

    if (depth <= 0) return evaluate(p);

    var alphaOrig = alpha;
    var idx = h1 & TT_MASK, ttBest = -1;
    if (ttFlag[idx] !== 0 && ttKey[idx] === h2) {
      ttBest = ttMove[idx];
      if (ttDepth[idx] >= depth) {
        var ts = fromTT(ttScore[idx], ply), f = ttFlag[idx];
        if (f === 1) return ts;
        if (f === 2) { if (ts > alpha) alpha = ts; }
        else if (ts < beta) beta = ts;
        if (alpha >= beta) return ts;
      }
    }

    var best = -2 * WIN, bestMove = -1;
    for (i = -1; i < COLS; i++) {
      c = i < 0 ? ttBest : ORDER[i];
      if (c < 0 || (i >= 0 && c === ttBest)) continue;
      if (heights[c] >= ROWS) continue;
      if (forced >= 0 && c !== forced) continue;
      play(c, p);
      var sc = -negamax(o, depth - 1, -beta, -alpha, ply + 1);
      unplay(c, p);
      if (timedOut) return 0;
      if (sc > best) { best = sc; bestMove = c; }
      if (sc > alpha) alpha = sc;
      if (alpha >= beta) break;
    }

    ttKey[idx] = h2;
    ttScore[idx] = toTT(best, ply);
    ttDepth[idx] = depth > 127 ? 127 : depth;
    ttFlag[idx] = best <= alphaOrig ? 3 : (best >= beta ? 2 : 1);
    ttMove[idx] = bestMove;
    return best;
  }

  function legalMoves() {
    var out = [];
    for (var i = 0; i < COLS; i++) if (heights[ORDER[i]] < ROWS) out.push(ORDER[i]);
    return out;
  }

  function pickRandom(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  // ---- Easy / Medium: no look-ahead. Takes a winning move with chance winP,
  // blocks the opponent's winning move with chance blockP, else plays a
  // random column (center columns more likely).
  function simpleMove(p, winP, blockP) {
    var legal = legalMoves(), o = 3 - p;
    var wins = legal.filter(function (c) { return winsAt(c, p); });
    if (wins.length && Math.random() < winP) return wins[0];
    var blocks = legal.filter(function (c) { return winsAt(c, o); });
    if (blocks.length && Math.random() < blockP) return blocks[0];
    var weights = [1, 2, 3, 4, 3, 2, 1], total = 0;
    legal.forEach(function (c) { total += weights[c]; });
    var x = Math.random() * total;
    for (var i = 0; i < legal.length; i++) {
      x -= weights[legal[i]];
      if (x < 0) return legal[i];
    }
    return legal[legal.length - 1];
  }

  // ---- Hard: iterative-deepening search.
  function searchMove(p, maxDepth, timeMs, margin) {
    var legal = legalMoves(), o = 3 - p, i;
    for (i = 0; i < legal.length; i++) if (winsAt(legal[i], p)) return legal[i];
    for (i = 0; i < legal.length; i++) if (winsAt(legal[i], o)) return legal[i];
    if (legal.length === 1) return legal[0];

    deadline = Date.now() + timeMs; timedOut = false; nodes = 0;
    var order = legal.slice(), results = null;
    var maxUseful = CELLS - nMoves;

    for (var d = 1; d <= maxDepth && d <= maxUseful; d++) {
      var scores = [], alpha = -2 * WIN;
      for (i = 0; i < order.length; i++) {
        var c = order[i];
        play(c, p);
        // With a margin we need every move's true score, so use a full window.
        var sc = -negamax(o, d - 1, -2 * WIN, margin > 0 ? 2 * WIN : -alpha, 1);
        unplay(c, p);
        if (timedOut) break;
        scores.push({ col: c, score: sc });
        if (sc > alpha) alpha = sc;
      }
      if (timedOut) break;
      // Stable sort: ties keep the center-first order.
      scores.sort(function (a, b) { return b.score - a.score || order.indexOf(a.col) - order.indexOf(b.col); });
      results = scores;
      order = scores.map(function (s) { return s.col; });
      if (scores[0].score > MATE) break; // found a forced win
      if (scores[0].score < -MATE) break; // every move loses: take the slowest loss
    }

    if (!results) return legal[0];
    var best = results[0].score;
    if (margin <= 0 || best > MATE) return results[0].col;
    var candidates = results.filter(function (s) { return s.score >= best - margin; });
    return pickRandom(candidates).col;
  }

  // moves: list of column numbers played so far (first mover first). Returns a column.
  function chooseMove(moves, level) {
    reset();
    for (var i = 0; i < moves.length; i++) play(moves[i], i % 2 === 0 ? 1 : 2);
    var p = moves.length % 2 === 0 ? 1 : 2;
    if (level === 'easy') return simpleMove(p, 0.8, 0.5);
    if (level === 'medium') return simpleMove(p, 1, 1);
    var L = LEVELS[level] || LEVELS.hard;
    return searchMove(p, L.depth, L.time, L.margin);
  }

  return { chooseMove: chooseMove, LEVELS: LEVELS };
})();

// Web Worker entry point.
if (typeof importScripts === 'function' && typeof document === 'undefined') {
  self.onmessage = function (e) {
    var d = e.data;
    self.postMessage({ id: d.id, col: C4AI.chooseMove(d.moves, d.level) });
  };
}

if (typeof module !== 'undefined' && module.exports) module.exports = C4AI;
