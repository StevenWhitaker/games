/*
 * Mancala rules (Kalah) + computer opponent.
 *
 * Loaded three ways:
 *   - as a plain <script> on the page (the app uses it for the rules);
 *   - as a Web Worker (new Worker('engine.js')) for the computer's thinking;
 *   - from Node, for the tests in tools/test_engine.js.
 *
 * Board: 14 places, counterclockwise as seen on screen.
 *   0-5   Blue's pits (bottom row, left to right)
 *   6     Blue's store (right end)
 *   7-12  Orange's pits (top row, right to left)
 *   13    Orange's store (left end)
 * Pit i faces pit 12 - i.
 *
 * Rules: pick one of your pits that has stones; they are dropped one at a time
 * into the following places, skipping the other player's store. Last stone in
 * your store: you go again. Last stone in an empty pit of yours: it goes to
 * your store, with any stones in the pit across. When either row is empty the game
 * ends, and the stones left in the other row go to that row's owner. Most stones
 * in their store wins (equal is a tie).
 *
 * A move is the index of the pit played (0-5 or 7-12). Who moves first is part
 * of the game (chosen at random by the app).
 */
'use strict';

var Mancala = (function () {
  var P1 = 1, P2 = 2; // Blue, Orange
  var STORE = [-1, 6, 13];

  function storeOf(p) { return STORE[p]; }
  function sideOf(i) { return i < 7 ? P1 : P2; }
  function isPit(i) { return i >= 0 && i < 14 && i !== 6 && i !== 13; }
  function opposite(i) { return 12 - i; }
  function pitsOf(p) {
    var s = p === P1 ? 0 : 7, out = [];
    for (var i = 0; i < 6; i++) out.push(s + i);
    return out;
  }

  function Position(stones, first) {
    this.stones = stones > 0 ? stones : 4;
    this.first = first === P2 ? P2 : P1;
    this.board = [];
    for (var i = 0; i < 14; i++) this.board.push(isPit(i) ? this.stones : 0);
    this.turn = this.first;
    this.over = false;
    this.stack = []; // one record per move (see make)
  }

  Position.prototype.rowTotal = function (p) {
    var s = p === P1 ? 0 : 7, n = 0;
    for (var i = s; i < s + 6; i++) n += this.board[i];
    return n;
  };

  Position.prototype.legalMoves = function () {
    if (this.over) return [];
    var b = this.board;
    return pitsOf(this.turn).filter(function (i) { return b[i] > 0; });
  };

  Position.prototype.isLegal = function (pit) {
    return !this.over && isPit(pit) && sideOf(pit) === this.turn && this.board[pit] > 0;
  };

  // Plays pit (which must be legal) and returns what happened:
  //   { pit, mover, before: board before, drops: [places a stone went, in order],
  //     last: where the last stone went, capture: null | { pit, from, stones },
  //     sweep: null | { 1: stones, 2: stones } (end of game: rows emptied into stores),
  //     extra: the mover goes again }
  Position.prototype.make = function (pit) {
    var b = this.board, me = this.turn, skip = storeOf(3 - me);
    var rec = { pit: pit, mover: me, before: b.slice(), drops: [], last: pit, capture: null, sweep: null, extra: false };
    var n = b[pit], i = pit;
    b[pit] = 0;
    while (n > 0) {
      i = (i + 1) % 14;
      if (i === skip) continue;
      b[i]++;
      n--;
      rec.drops.push(i);
    }
    rec.last = i;
    if (isPit(i) && sideOf(i) === me && b[i] === 1) {
      var o = opposite(i), got = b[o] + 1;
      rec.capture = { pit: i, from: o, stones: got };
      b[storeOf(me)] += got;
      b[i] = 0;
      b[o] = 0;
    }
    if (this.rowTotal(P1) === 0 || this.rowTotal(P2) === 0) {
      rec.sweep = {};
      [P1, P2].forEach(function (p) {
        var s = p === P1 ? 0 : 7, t = 0;
        for (var k = s; k < s + 6; k++) { t += b[k]; b[k] = 0; }
        b[storeOf(p)] += t;
        rec.sweep[p] = t;
      });
      this.over = true;
    }
    rec.extra = !this.over && i === storeOf(me);
    // When the game ends the turn stays with the mover (the search relies on it).
    this.turn = this.over || rec.extra ? me : 3 - me;
    this.stack.push(rec);
    return rec;
  };

  Position.prototype.unmake = function () {
    var rec = this.stack.pop();
    if (!rec) return null;
    for (var i = 0; i < 14; i++) this.board[i] = rec.before[i];
    this.turn = rec.mover;
    this.over = false;
    return rec;
  };

  // Plays pit if it is legal. Returns true if played.
  Position.prototype.play = function (pit) {
    if (!this.isLegal(pit)) return false;
    this.make(pit);
    return true;
  };

  Position.prototype.lastRecord = function () { return this.stack[this.stack.length - 1] || null; };

  Position.prototype.score = function (p) { return this.board[storeOf(p)]; };

  // null while playing; then P1, P2 or 0 for a tie.
  Position.prototype.winner = function () {
    if (!this.over) return null;
    var a = this.score(P1), b = this.score(P2);
    return a > b ? P1 : b > a ? P2 : 0;
  };

  // Where the last stone from pit would go (for ordering moves in the search).
  function landing(b, pit, me) {
    var n = b[pit], i = pit, skip = storeOf(3 - me);
    n = n % 13 || 13; // a full lap of 13 places comes back round
    while (n > 0) { i = (i + 1) % 14; if (i !== skip) n--; }
    return i;
  }

  // ---------- Computer opponent ----------

  var INF = 1e9, WIN = 1000;
  var deadline = 0, timedOut = false, nodes = 0;

  // Score for the side to move: stones in their store minus the other's.
  // At the end, a win outranks any lead.
  function evaluate(pos) {
    var me = pos.turn, d = pos.score(me) - pos.score(3 - me);
    if (pos.over) return d > 0 ? WIN + d : d < 0 ? -WIN + d : 0;
    return d;
  }

  function ordered(pos) {
    var me = pos.turn, b = pos.board, moves = pos.legalMoves();
    // Moves that earn another turn first, they tend to be best.
    return moves.filter(function (m) { return landing(b, m, me) === storeOf(me); })
      .concat(moves.filter(function (m) { return landing(b, m, me) !== storeOf(me); }));
  }

  function search(pos, depth, alpha, beta) {
    if (pos.over || depth <= 0) return evaluate(pos);
    if ((++nodes & 1023) === 0 && Date.now() > deadline) timedOut = true;
    if (timedOut) return 0;
    var moves = ordered(pos), best = -INF;
    for (var i = 0; i < moves.length; i++) {
      var me = pos.turn;
      pos.make(moves[i]);
      // Still my turn (another go, or the game ended on my move): no sign change.
      var sc = pos.turn === me ? search(pos, depth - 1, alpha, beta) : -search(pos, depth - 1, -beta, -alpha);
      pos.unmake();
      if (timedOut) return 0;
      if (sc > best) best = sc;
      if (sc > alpha) alpha = sc;
      if (alpha >= beta) break;
    }
    return best;
  }

  // Difficulty.
  //   depth: moves looked ahead (each go counts, extra turns included).
  //   noise: random stones added to each move's score, so weaker levels
  //     sometimes prefer a worse move.
  //   time: ms budget.
  var LEVELS = {
    easy: { depth: 1, noise: 6, time: 600 },
    medium: { depth: 3, noise: 2, time: 800 },
    hard: { depth: 30, noise: 0, time: 900 }
  };

  function chooseMoveFromPosition(pos, level, rand) {
    var L = LEVELS[level] || LEVELS.medium;
    rand = rand || Math.random;
    var legal = pos.legalMoves();
    if (legal.length <= 1) return legal.length ? legal[0] : null;

    deadline = Date.now() + L.time; timedOut = false; nodes = 0;

    var order = ordered(pos), results = null, me = pos.turn;
    for (var d = 1; d <= L.depth; d++) {
      var scores = [], bestSoFar = -INF;
      for (var i = 0; i < order.length; i++) {
        pos.make(order[i]);
        // Moves scoring more than `noise` below the best can never be picked,
        // so they only need to be proven that bad (a narrower, faster search).
        var floor = bestSoFar === -INF ? -INF : bestSoFar - L.noise - 1;
        var sc = pos.turn === me ? search(pos, d - 1, floor, INF) : -search(pos, d - 1, -INF, -floor);
        pos.unmake();
        if (timedOut) break;
        scores.push({ m: order[i], score: sc });
        if (sc > bestSoFar) bestSoFar = sc;
      }
      if (timedOut) break;
      scores.sort(function (a, b) { return b.score - a.score; });
      results = scores;
      order = scores.map(function (x) { return x.m; });
      if (Math.abs(scores[0].score) >= WIN) break; // the result is already certain
    }
    if (!results) return order[0];

    var best = results[0].score;
    if (best >= WIN || L.noise <= 0) return results[0].m;
    var pick = results[0].m, pickScore = -INF;
    for (var j = 0; j < results.length; j++) {
      if (results[j].score < best - L.noise) break;
      var noisy = results[j].score + rand() * L.noise;
      if (noisy > pickScore) { pickScore = noisy; pick = results[j].m; }
    }
    return pick;
  }

  // moves: pits played from the start of a game. Returns a pit, or null.
  function chooseMove(moves, level, stones, first) {
    var pos = new Position(stones, first);
    for (var i = 0; i < moves.length; i++) if (!pos.play(moves[i])) break;
    return chooseMoveFromPosition(pos, level);
  }

  return {
    P1: P1, P2: P2, LEVELS: LEVELS,
    Position: Position, storeOf: storeOf, sideOf: sideOf, isPit: isPit, opposite: opposite, pitsOf: pitsOf,
    chooseMove: chooseMove, chooseMoveFromPosition: chooseMoveFromPosition
  };
})();

// Web Worker entry point.
if (typeof importScripts === 'function' && typeof document === 'undefined') {
  self.onmessage = function (e) {
    var d = e.data;
    self.postMessage({ id: d.id, move: Mancala.chooseMove(d.moves, d.level, d.stones, d.first) });
  };
}

if (typeof module !== 'undefined' && module.exports) module.exports = Mancala;
