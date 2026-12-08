/*
 * Checkers rules (American / English draughts) + computer opponent.
 *
 * Loaded three ways:
 *   - as a plain <script> on the page (the app uses it for the rules);
 *   - as a Web Worker (new Worker('engine.js')) for the computer's thinking;
 *   - from Node, for the tests in tools/test_engine.js.
 *
 * Board: square = rank * 8 + file, rank 0 = Black's back row (a1 is a playing
 * square, as in chess). Only squares with (rank + file) even are used.
 * Pieces: color | KING, with BLACK = 1, RED = 2, KING = 4.
 * Black men move up the board (rank + 1), Red men down. Black moves first.
 *
 * Rules: men move one square diagonally forward and capture forward; kings move
 * and capture one square diagonally in any direction. Capturing is compulsory
 * (any capture may be chosen, not necessarily the longest), and a capture must
 * continue while the piece can keep jumping. A man reaching the far row is
 * crowned and its move ends there. A side with no legal moves loses.
 * Draws: the same position three times, or 40 moves each with no capture and
 * no man moving.
 *
 * A move is { path: [squares landed on, starting square first], caps: [captured
 * squares], crown: bool }. Outside this file moves travel as text such as
 * "c3-d4" or "c3xe5xg7".
 */
'use strict';

var Checkers = (function () {
  var BLACK = 1, RED = 2, KING = 4;
  var QUIET_LIMIT = 80; // plies (40 moves each)

  // Neighbours: STEP[sq * 4 + d] is the square one step in direction d (or -1),
  // JUMP the square two steps away. d: 0 = up-right, 1 = up-left, 2 = down-right, 3 = down-left.
  var STEP = new Int8Array(256).fill(-1), JUMP = new Int8Array(256).fill(-1);
  var DR = [1, 1, -1, -1], DF = [1, -1, 1, -1];
  (function () {
    for (var s = 0; s < 64; s++) {
      var r = s >> 3, f = s & 7;
      for (var d = 0; d < 4; d++) {
        var r1 = r + DR[d], f1 = f + DF[d], r2 = r + 2 * DR[d], f2 = f + 2 * DF[d];
        if (r1 >= 0 && r1 < 8 && f1 >= 0 && f1 < 8) STEP[s * 4 + d] = r1 * 8 + f1;
        if (r2 >= 0 && r2 < 8 && f2 >= 0 && f2 < 8) JUMP[s * 4 + d] = r2 * 8 + f2;
      }
    }
  })();
  var DIRS = {}; // piece -> directions it may move in
  DIRS[BLACK] = [0, 1]; DIRS[RED] = [2, 3];
  DIRS[BLACK | KING] = DIRS[RED | KING] = [0, 1, 2, 3];

  function isDark(sq) { return (((sq >> 3) + (sq & 7)) & 1) === 0; }
  function crownRank(color) { return color === BLACK ? 7 : 0; }

  // ---- Zobrist hashing (fixed seed), two 32-bit halves.
  var seed = 0x2a6b9e13;
  function rnd32() { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed | 0; }
  var Z1 = new Int32Array(8 * 64), Z2 = new Int32Array(8 * 64);
  for (var i0 = 0; i0 < Z1.length; i0++) { Z1[i0] = rnd32(); Z2[i0] = rnd32(); }
  var ZS1 = rnd32(), ZS2 = rnd32();

  function Position() {
    this.board = new Int8Array(64);
    this.turn = BLACK;
    this.quiet = 0;            // plies since a capture or a man moved
    this.h1 = 0; this.h2 = 0;
    this.ply = 0;
    this.stack = [];           // undo records, one per ply
    this.hist1 = []; this.hist2 = [];
    this.reset();
  }

  Position.prototype.reset = function () {
    this.board.fill(0);
    for (var s = 0; s < 64; s++) {
      if (!isDark(s)) continue;
      var r = s >> 3;
      if (r <= 2) this.board[s] = BLACK;
      else if (r >= 5) this.board[s] = RED;
    }
    this.turn = BLACK;
    this.quiet = 0; this.ply = 0; this.stack = [];
    this.rehash();
  };

  // Set up a position for tests: { black: ['c3', 'Kd4'], red: [...], turn: RED }.
  Position.prototype.setup = function (o) {
    this.board.fill(0);
    var b = this.board;
    [[BLACK, o.black || []], [RED, o.red || []]].forEach(function (pair) {
      pair[1].forEach(function (n) {
        var king = n[0] === 'K';
        b[squareFromName(king ? n.slice(1) : n)] = pair[0] | (king ? KING : 0);
      });
    });
    this.turn = o.turn || BLACK;
    this.quiet = 0; this.ply = 0; this.stack = [];
    this.rehash();
  };

  Position.prototype.rehash = function () {
    var h1 = 0, h2 = 0;
    for (var s = 0; s < 64; s++) {
      var p = this.board[s];
      if (p) { h1 ^= Z1[p * 64 + s]; h2 ^= Z2[p * 64 + s]; }
    }
    if (this.turn === RED) { h1 ^= ZS1; h2 ^= ZS2; }
    this.h1 = h1; this.h2 = h2;
    this.hist1 = [h1]; this.hist2 = [h2];
  };

  // ---- Move generation

  // All capture sequences for the piece on `from`, appended to out.
  Position.prototype.genJumps = function (from, out) {
    var b = this.board, p = b[from], color = p & 3, enemy = 3 - color;
    b[from] = 0; // the jumping piece has left its square (a king may pass back over it)
    var path = [from], caps = [];
    var taken = {};
    function dfs(sq, piece) {
      var dirs = DIRS[piece], found = false;
      for (var k = 0; k < dirs.length; k++) {
        var d = dirs[k], mid = STEP[sq * 4 + d], to = JUMP[sq * 4 + d];
        if (to < 0 || b[to] || (b[mid] & 3) !== enemy || taken[mid]) continue;
        found = true;
        taken[mid] = true;
        path.push(to); caps.push(mid);
        var crowns = !(piece & KING) && (to >> 3) === crownRank(color);
        if (crowns || !dfs(to, piece)) {
          out.push({ path: path.slice(), caps: caps.slice(), crown: crowns });
        }
        path.pop(); caps.pop();
        taken[mid] = false;
      }
      return found;
    }
    dfs(from, p);
    b[from] = p;
    return out;
  };

  Position.prototype.hasJump = function (from) {
    var b = this.board, p = b[from], enemy = 3 - (p & 3), dirs = DIRS[p];
    for (var k = 0; k < dirs.length; k++) {
      var d = dirs[k], mid = STEP[from * 4 + d], to = JUMP[from * 4 + d];
      if (to >= 0 && !b[to] && (b[mid] & 3) === enemy) return true;
    }
    return false;
  };

  Position.prototype.legalMoves = function () {
    var b = this.board, turn = this.turn, out = [], s;
    for (s = 0; s < 64; s++) {
      if (b[s] && (b[s] & 3) === turn && this.hasJump(s)) this.genJumps(s, out);
    }
    if (out.length) return out;
    for (s = 0; s < 64; s++) {
      var p = b[s];
      if (!p || (p & 3) !== turn) continue;
      var dirs = DIRS[p];
      for (var k = 0; k < dirs.length; k++) {
        var to = STEP[s * 4 + dirs[k]];
        if (to >= 0 && !b[to]) {
          out.push({ path: [s, to], caps: [], crown: !(p & KING) && (to >> 3) === crownRank(turn) });
        }
      }
    }
    return out;
  };

  // ---- Making and unmaking moves

  Position.prototype.make = function (m) {
    var b = this.board, from = m.path[0], to = m.path[m.path.length - 1];
    var p = b[from], h1 = this.h1, h2 = this.h2;
    var rec = { m: m, p: p, capped: [], quiet: this.quiet };
    h1 ^= Z1[p * 64 + from]; h2 ^= Z2[p * 64 + from];
    b[from] = 0;
    for (var i = 0; i < m.caps.length; i++) {
      var c = m.caps[i], cp = b[c];
      rec.capped.push(cp);
      h1 ^= Z1[cp * 64 + c]; h2 ^= Z2[cp * 64 + c];
      b[c] = 0;
    }
    var np = m.crown ? p | KING : p;
    b[to] = np;
    h1 ^= Z1[np * 64 + to] ^ ZS1; h2 ^= Z2[np * 64 + to] ^ ZS2;
    this.quiet = (m.caps.length || !(p & KING)) ? 0 : this.quiet + 1;
    this.turn = 3 - this.turn;
    this.h1 = h1; this.h2 = h2;
    this.stack.push(rec);
    this.ply++;
    this.hist1[this.ply] = h1; this.hist2[this.ply] = h2;
  };

  Position.prototype.unmake = function () {
    var rec = this.stack.pop();
    if (!rec) return;
    var b = this.board, m = rec.m;
    b[m.path[m.path.length - 1]] = 0;
    for (var i = 0; i < m.caps.length; i++) b[m.caps[i]] = rec.capped[i];
    b[m.path[0]] = rec.p;
    this.turn = 3 - this.turn;
    this.quiet = rec.quiet;
    this.ply--;
    this.h1 = this.hist1[this.ply]; this.h2 = this.hist2[this.ply];
  };

  Position.prototype.lastRecord = function () { return this.stack[this.stack.length - 1] || null; };

  // How many times the current position has occurred (same side to move),
  // looking back only to the last capture or man move.
  Position.prototype.repetitions = function () {
    var n = 1, h1 = this.h1, h2 = this.h2;
    var stop = Math.max(0, this.ply - this.quiet);
    for (var i = this.ply - 2; i >= stop; i -= 2) {
      if (this.hist1[i] === h1 && this.hist2[i] === h2) n++;
    }
    return n;
  };

  Position.prototype.count = function (color) {
    var n = 0;
    for (var s = 0; s < 64; s++) if (this.board[s] && (this.board[s] & 3) === color) n++;
    return n;
  };

  // null while the game goes on; otherwise 'nopieces' / 'blocked' (the side to
  // move has lost) or 'repetition' / 'quiet' (draw).
  Position.prototype.status = function () {
    if (!this.legalMoves().length) return this.count(this.turn) ? 'blocked' : 'nopieces';
    if (this.repetitions() >= 3) return 'repetition';
    if (this.quiet >= QUIET_LIMIT) return 'quiet';
    return null;
  };

  // ---- Move text: "c3-d4", "c3xe5xg7".
  var FILES = 'abcdefgh';
  function squareName(sq) { return FILES[sq & 7] + ((sq >> 3) + 1); }
  function squareFromName(s) { return (s.charCodeAt(1) - 49) * 8 + (s.charCodeAt(0) - 97); }
  function moveToText(m) { return m.path.map(squareName).join(m.caps.length ? 'x' : '-'); }

  Position.prototype.findText = function (text) {
    var legal = this.legalMoves();
    for (var i = 0; i < legal.length; i++) if (moveToText(legal[i]) === text) return legal[i];
    return null;
  };

  Position.prototype.playText = function (text) {
    var m = this.findText(text);
    if (!m) return false;
    this.make(m);
    return true;
  };

  Position.prototype.perft = function (depth) {
    var legal = this.legalMoves();
    if (depth === 1) return legal.length;
    var n = 0;
    for (var i = 0; i < legal.length; i++) {
      this.make(legal[i]);
      n += this.perft(depth - 1);
      this.unmake();
    }
    return n;
  };

  // ---- Evaluation, from the side to move's point of view (100 = one man).

  var MAN = 100, KING_VAL = 150;
  // Kings like the middle of the board; men like to advance, and a few back-row
  // men stop the other side from crowning.
  var CENTER = new Int8Array(64);
  for (var s0 = 0; s0 < 64; s0++) {
    var cr = Math.abs((s0 >> 3) - 3.5), cf = Math.abs((s0 & 7) - 3.5);
    CENTER[s0] = Math.round(12 - 3 * Math.max(cr, cf));
  }

  Position.prototype.evaluate = function () {
    var b = this.board, score = [0, 0, 0], pieces = [0, 0, 0], kings = [];
    for (var s = 0; s < 64; s++) {
      var p = b[s];
      if (!p) continue;
      var c = p & 3, r = s >> 3;
      pieces[c]++;
      if (p & KING) {
        score[c] += KING_VAL + CENTER[s];
        kings.push(s);
      } else {
        var adv = c === BLACK ? r : 7 - r;
        score[c] += MAN + adv * 4 + (adv === 0 ? 8 : 0) + (CENTER[s] >> 2);
      }
    }
    var me = this.turn, them = 3 - me;
    var diff = score[me] - score[them];
    // When ahead, trading down helps: the same lead counts for more with fewer pieces on the board.
    var total = pieces[1] + pieces[2];
    diff += Math.round(diff * (24 - total) / 48);
    // When ahead, bring kings towards the enemy so the game makes progress.
    if (pieces[me] > pieces[them] && kings.length) {
      for (var k = 0; k < kings.length; k++) {
        var ks = kings[k];
        if ((b[ks] & 3) !== me) continue;
        var near = 99;
        for (var t = 0; t < 64; t++) {
          if (b[t] && (b[t] & 3) === them) {
            var dist = Math.max(Math.abs((t >> 3) - (ks >> 3)), Math.abs((t & 7) - (ks & 7)));
            if (dist < near) near = dist;
          }
        }
        diff -= near * 3;
      }
    }
    return diff;
  };

  // ---- Search: alpha-beta, iterative deepening, with a time budget.

  var INF = 1000000, WIN = 100000;
  var deadline = 0, timedOut = false, nodes = 0;
  var useQuiesce = true;

  function checkTime() {
    if ((++nodes & 1023) === 0 && Date.now() > deadline) timedOut = true;
    return timedOut;
  }

  function search(pos, depth, alpha, beta, ply) {
    if (checkTime()) return 0;
    if (pos.quiet >= QUIET_LIMIT || (ply > 0 && pos.repetitions() >= 2)) return 0; // treat any repeat as a draw
    var legal = pos.legalMoves();
    if (!legal.length) return -WIN + ply;
    // Captures are forced: keep following them past the depth limit so the
    // computer sees exchanges through to the end.
    var forcing = legal[0].caps.length > 0 || legal.length === 1;
    if (depth <= 0 && (!useQuiesce || !forcing || ply >= 60)) return pos.evaluate();
    var best = -INF;
    for (var i = 0; i < legal.length; i++) {
      pos.make(legal[i]);
      var sc = -search(pos, depth - 1, -beta, -alpha, ply + 1);
      pos.unmake();
      if (timedOut) return 0;
      if (sc > best) best = sc;
      if (sc > alpha) alpha = sc;
      if (alpha >= beta) break;
    }
    return best;
  }

  // Difficulty.
  //   depth: moves (plies) looked ahead.
  //   quiesce: follow forced captures past that depth (off for Easy and
  //     Medium, so they walk into simple traps).
  //   noise: random points added to each move's score (100 = a man), so weaker
  //     levels sometimes prefer a worse move.
  //   time: ms budget.
  // (A much stronger setting, if ever wanted: { depth: 10, noise: 6, time: 1200 }.)
  var LEVELS = {
    easy: { depth: 1, noise: 60, time: 1000, quiesce: false },
    medium: { depth: 2, noise: 100, time: 1000, quiesce: false },
    hard: { depth: 3, noise: 40, time: 1000 }
  };

  function chooseMoveFromPosition(pos, level, rand) {
    var L = LEVELS[level] || LEVELS.medium;
    rand = rand || Math.random;
    var legal = pos.legalMoves();
    if (legal.length <= 1) return legal[0] || null;

    deadline = Date.now() + L.time; timedOut = false; nodes = 0;
    useQuiesce = L.quiesce !== false;

    var order = legal.slice(), results = null;
    for (var d = 1; d <= L.depth; d++) {
      var scores = [], bestSoFar = -INF;
      for (var i = 0; i < order.length; i++) {
        pos.make(order[i]);
        // Moves scoring more than `noise` below the best can never be picked,
        // so they only need to be proven that bad (a narrower, faster search).
        var floor = bestSoFar === -INF ? -INF : bestSoFar - L.noise - 1;
        var sc = -search(pos, d - 1, -INF, -floor, 1);
        pos.unmake();
        if (timedOut) break;
        scores.push({ m: order[i], score: sc });
        if (sc > bestSoFar) bestSoFar = sc;
      }
      if (timedOut) break;
      scores.sort(function (a, b) { return b.score - a.score; });
      results = scores;
      order = scores.map(function (x) { return x.m; });
      if (Math.abs(scores[0].score) > WIN - 1000) break; // the result is already certain
    }
    if (!results) return order[0];

    var best = results[0].score;
    if (best > WIN - 1000 || L.noise <= 0) return results[0].m;
    var pick = results[0].m, pickScore = -INF;
    for (var j = 0; j < results.length; j++) {
      if (results[j].score < best - L.noise) break;
      var noisy = results[j].score + rand() * L.noise;
      if (noisy > pickScore) { pickScore = noisy; pick = results[j].m; }
    }
    return pick;
  }

  // moves: move texts from the starting position. Returns a move text.
  function chooseMove(moves, level) {
    var pos = new Position();
    for (var i = 0; i < moves.length; i++) if (!pos.playText(moves[i])) break;
    var m = chooseMoveFromPosition(pos, level);
    return m ? moveToText(m) : null;
  }

  return {
    BLACK: BLACK, RED: RED, KING: KING, QUIET_LIMIT: QUIET_LIMIT, LEVELS: LEVELS,
    Position: Position, isDark: isDark,
    moveToText: moveToText, squareName: squareName, squareFromName: squareFromName,
    chooseMove: chooseMove, chooseMoveFromPosition: chooseMoveFromPosition
  };
})();

// Web Worker entry point.
if (typeof importScripts === 'function' && typeof document === 'undefined') {
  self.onmessage = function (e) {
    var d = e.data;
    self.postMessage({ id: d.id, move: Checkers.chooseMove(d.moves, d.level) });
  };
}

if (typeof module !== 'undefined' && module.exports) module.exports = Checkers;
