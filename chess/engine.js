/*
 * Chess rules + computer opponent.
 *
 * Loaded three ways:
 *   - as a plain <script> on the page (the app uses it for the rules);
 *   - as a Web Worker (new Worker('engine.js')) for the computer's thinking;
 *   - from Node, for the tests in tools/test_engine.js.
 *
 * Board: "0x88" layout, square = rank * 16 + file (rank 0 = White's back rank).
 * Pieces: type | color, with types 1-6 = P N B R Q K and color 0 = White, 8 = Black.
 * Moves are packed integers (see mk); outside this file they travel as UCI
 * strings such as "e2e4" or "e7e8q".
 */
'use strict';

var Chess = (function () {
  var WHITE = 0, BLACK = 8;
  var PAWN = 1, KNIGHT = 2, BISHOP = 3, ROOK = 4, QUEEN = 5, KING = 6;
  var START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

  var N_OFFS = [33, 31, 18, 14, -33, -31, -18, -14];
  var B_OFFS = [17, 15, -17, -15];
  var R_OFFS = [16, -16, 1, -1];
  var K_OFFS = [17, 15, -17, -15, 16, -16, 1, -1];

  var F_CAPTURE = 1, F_EP = 2, F_CASTLE = 4, F_DOUBLE = 8;

  function mk(from, to, flags, promo) { return from | (to << 7) | (promo << 14) | (flags << 17); }
  function mFrom(m) { return m & 127; }
  function mTo(m) { return (m >> 7) & 127; }
  function mPromo(m) { return (m >> 14) & 7; }
  function mFlags(m) { return (m >> 17) & 31; }

  // Castling rights: 1 = White short, 2 = White long, 4 = Black short, 8 = Black long.
  // Moving from or to one of these squares removes the matching rights.
  var CASTLE_MASK = new Int8Array(128).fill(15);
  CASTLE_MASK[4] = 12; CASTLE_MASK[7] = 14; CASTLE_MASK[0] = 13;
  CASTLE_MASK[116] = 3; CASTLE_MASK[119] = 11; CASTLE_MASK[112] = 7;

  // ---- Zobrist hashing (fixed seed), two 32-bit halves.
  var seed = 0x1f2e3d4c;
  function rnd32() { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed | 0; }
  var ZP1 = new Int32Array(16 * 128), ZP2 = new Int32Array(16 * 128);
  var ZC1 = new Int32Array(16), ZC2 = new Int32Array(16);
  var ZE1 = new Int32Array(8), ZE2 = new Int32Array(8);
  var i0;
  for (i0 = 0; i0 < ZP1.length; i0++) { ZP1[i0] = rnd32(); ZP2[i0] = rnd32(); }
  for (i0 = 0; i0 < 16; i0++) { ZC1[i0] = rnd32(); ZC2[i0] = rnd32(); }
  for (i0 = 0; i0 < 8; i0++) { ZE1[i0] = rnd32(); ZE2[i0] = rnd32(); }
  var ZS1 = rnd32(), ZS2 = rnd32();

  var MAX_PLY = 1024;

  function Position() {
    this.board = new Int8Array(128);
    this.turn = WHITE;
    this.castle = 0;
    this.ep = -1;
    this.half = 0;
    this.full = 1;
    this.kings = [4, 116];
    this.h1 = 0; this.h2 = 0;
    this.ply = 0;
    // Undo information and hash history, indexed by ply.
    this.uMove = new Int32Array(MAX_PLY); this.uCap = new Int8Array(MAX_PLY);
    this.uCastle = new Int8Array(MAX_PLY); this.uEp = new Int16Array(MAX_PLY);
    this.uHalf = new Int16Array(MAX_PLY);
    this.uH1 = new Int32Array(MAX_PLY); this.uH2 = new Int32Array(MAX_PLY);
    this.hist1 = new Int32Array(MAX_PLY + 1); this.hist2 = new Int32Array(MAX_PLY + 1);
    this.setFEN(START_FEN);
  }

  var FEN_PIECES = { p: PAWN, n: KNIGHT, b: BISHOP, r: ROOK, q: QUEEN, k: KING };

  Position.prototype.setFEN = function (fen) {
    var parts = fen.trim().split(/\s+/), b = this.board;
    b.fill(0);
    var rank = 7, file = 0, rows = parts[0];
    for (var i = 0; i < rows.length; i++) {
      var ch = rows[i];
      if (ch === '/') { rank--; file = 0; continue; }
      if (ch >= '1' && ch <= '8') { file += +ch; continue; }
      var lower = ch.toLowerCase(), color = ch === lower ? BLACK : WHITE;
      var sq = rank * 16 + file;
      b[sq] = FEN_PIECES[lower] | color;
      if (FEN_PIECES[lower] === KING) this.kings[color >> 3] = sq;
      file++;
    }
    this.turn = parts[1] === 'b' ? BLACK : WHITE;
    var c = parts[2] || '-';
    this.castle = (c.indexOf('K') >= 0 ? 1 : 0) | (c.indexOf('Q') >= 0 ? 2 : 0) |
      (c.indexOf('k') >= 0 ? 4 : 0) | (c.indexOf('q') >= 0 ? 8 : 0);
    this.ep = parts[3] && parts[3] !== '-' ? squareFromName(parts[3]) : -1;
    this.half = parseInt(parts[4], 10) || 0;
    this.full = parseInt(parts[5], 10) || 1;
    this.ply = 0;
    this.computeHash();
    this.hist1[0] = this.h1; this.hist2[0] = this.h2;
  };

  Position.prototype.computeHash = function () {
    var h1 = 0, h2 = 0;
    for (var sq = 0; sq < 128; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      var p = this.board[sq];
      if (p) { h1 ^= ZP1[p * 128 + sq]; h2 ^= ZP2[p * 128 + sq]; }
    }
    h1 ^= ZC1[this.castle]; h2 ^= ZC2[this.castle];
    if (this.ep >= 0) { h1 ^= ZE1[this.ep & 7]; h2 ^= ZE2[this.ep & 7]; }
    if (this.turn === BLACK) { h1 ^= ZS1; h2 ^= ZS2; }
    this.h1 = h1; this.h2 = h2;
  };

  // Is square sq attacked by side `by`?
  Position.prototype.attacked = function (sq, by) {
    var b = this.board, a, i, o;
    if (by === WHITE) {
      a = sq - 15; if (!(a & 0x88) && b[a] === PAWN) return true;
      a = sq - 17; if (!(a & 0x88) && b[a] === PAWN) return true;
    } else {
      a = sq + 15; if (!(a & 0x88) && b[a] === (PAWN | BLACK)) return true;
      a = sq + 17; if (!(a & 0x88) && b[a] === (PAWN | BLACK)) return true;
    }
    var kn = KNIGHT | by, kg = KING | by;
    for (i = 0; i < 8; i++) {
      a = sq + N_OFFS[i]; if (!(a & 0x88) && b[a] === kn) return true;
      a = sq + K_OFFS[i]; if (!(a & 0x88) && b[a] === kg) return true;
    }
    var bi = BISHOP | by, ro = ROOK | by, qu = QUEEN | by;
    for (i = 0; i < 4; i++) {
      o = B_OFFS[i]; a = sq + o;
      while (!(a & 0x88)) {
        if (b[a]) { if (b[a] === bi || b[a] === qu) return true; break; }
        a += o;
      }
      o = R_OFFS[i]; a = sq + o;
      while (!(a & 0x88)) {
        if (b[a]) { if (b[a] === ro || b[a] === qu) return true; break; }
        a += o;
      }
    }
    return false;
  };

  Position.prototype.inCheck = function () {
    return this.attacked(this.kings[this.turn >> 3], this.turn ^ 8);
  };

  function addPromos(list, from, to, flags, queenOnly) {
    list.push(mk(from, to, flags, QUEEN));
    if (queenOnly) return;
    list.push(mk(from, to, flags, ROOK));
    list.push(mk(from, to, flags, BISHOP));
    list.push(mk(from, to, flags, KNIGHT));
  }

  // Pseudo-legal moves (may leave own king in check). With capturesOnly,
  // only captures and queen promotions (for the quiescence search).
  Position.prototype.genPseudo = function (list, capturesOnly) {
    var b = this.board, us = this.turn, them = us ^ 8, sq, to, q, i, o;
    for (sq = 0; sq < 128; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      var p = b[sq];
      if (!p || (p & 8) !== us) continue;
      var t = p & 7;
      if (t === PAWN) {
        var dir = us === WHITE ? 16 : -16, rank = sq >> 4;
        var startRank = us === WHITE ? 1 : 6, promoRank = us === WHITE ? 6 : 1;
        to = sq + dir;
        if (!b[to]) {
          if (rank === promoRank) addPromos(list, sq, to, 0, capturesOnly);
          else if (!capturesOnly) {
            list.push(mk(sq, to, 0, 0));
            if (rank === startRank && !b[to + dir]) list.push(mk(sq, to + dir, F_DOUBLE, 0));
          }
        }
        for (i = -1; i <= 1; i += 2) {
          to = sq + dir + i;
          if (to & 0x88) continue;
          q = b[to];
          if (q && (q & 8) === them) {
            if (rank === promoRank) addPromos(list, sq, to, F_CAPTURE, capturesOnly);
            else list.push(mk(sq, to, F_CAPTURE, 0));
          } else if (to === this.ep && !q) {
            list.push(mk(sq, to, F_CAPTURE | F_EP, 0));
          }
        }
      } else if (t === KNIGHT || t === KING) {
        var offs = t === KNIGHT ? N_OFFS : K_OFFS;
        for (i = 0; i < 8; i++) {
          to = sq + offs[i];
          if (to & 0x88) continue;
          q = b[to];
          if (!q) { if (!capturesOnly) list.push(mk(sq, to, 0, 0)); }
          else if ((q & 8) === them) list.push(mk(sq, to, F_CAPTURE, 0));
        }
        if (t === KING && !capturesOnly) this.genCastles(list, sq);
      } else {
        var dirs = t === BISHOP ? B_OFFS : (t === ROOK ? R_OFFS : K_OFFS);
        for (i = 0; i < dirs.length; i++) {
          o = dirs[i]; to = sq + o;
          while (!(to & 0x88)) {
            q = b[to];
            if (!q) { if (!capturesOnly) list.push(mk(sq, to, 0, 0)); }
            else { if ((q & 8) === them) list.push(mk(sq, to, F_CAPTURE, 0)); break; }
            to += o;
          }
        }
      }
    }
    return list;
  };

  Position.prototype.genCastles = function (list, ksq) {
    var b = this.board, us = this.turn, them = us ^ 8;
    var base = us === WHITE ? 0 : 112, shortR = us === WHITE ? 1 : 4, longR = us === WHITE ? 2 : 8;
    if (ksq !== base + 4 || b[ksq] !== (KING | us)) return;
    if ((this.castle & shortR) && !b[base + 5] && !b[base + 6] && b[base + 7] === (ROOK | us) &&
        !this.attacked(base + 4, them) && !this.attacked(base + 5, them) && !this.attacked(base + 6, them)) {
      list.push(mk(base + 4, base + 6, F_CASTLE, 0));
    }
    if ((this.castle & longR) && !b[base + 3] && !b[base + 2] && !b[base + 1] && b[base] === (ROOK | us) &&
        !this.attacked(base + 4, them) && !this.attacked(base + 3, them) && !this.attacked(base + 2, them)) {
      list.push(mk(base + 4, base + 2, F_CASTLE, 0));
    }
  };

  Position.prototype.make = function (m) {
    var b = this.board, from = m & 127, to = (m >> 7) & 127, promo = (m >> 14) & 7, flags = (m >> 17) & 31;
    var piece = b[from], us = this.turn, i = this.ply;
    var h1 = this.h1, h2 = this.h2, captured, capSq = to, k;
    this.uMove[i] = m; this.uCastle[i] = this.castle; this.uEp[i] = this.ep;
    this.uHalf[i] = this.half; this.uH1[i] = h1; this.uH2[i] = h2;

    if (flags & F_EP) capSq = us === WHITE ? to - 16 : to + 16;
    captured = b[capSq];
    if (captured) { b[capSq] = 0; k = captured * 128 + capSq; h1 ^= ZP1[k]; h2 ^= ZP2[k]; }
    this.uCap[i] = captured;

    b[from] = 0; k = piece * 128 + from; h1 ^= ZP1[k]; h2 ^= ZP2[k];
    var placed = promo ? (promo | us) : piece;
    b[to] = placed; k = placed * 128 + to; h1 ^= ZP1[k]; h2 ^= ZP2[k];

    if ((piece & 7) === KING) {
      this.kings[us >> 3] = to;
      if (flags & F_CASTLE) {
        var rFrom = to > from ? from + 3 : from - 4, rTo = to > from ? from + 1 : from - 1;
        var rook = b[rFrom];
        b[rFrom] = 0; k = rook * 128 + rFrom; h1 ^= ZP1[k]; h2 ^= ZP2[k];
        b[rTo] = rook; k = rook * 128 + rTo; h1 ^= ZP1[k]; h2 ^= ZP2[k];
      }
    }

    h1 ^= ZC1[this.castle]; h2 ^= ZC2[this.castle];
    this.castle &= CASTLE_MASK[from] & CASTLE_MASK[to];
    h1 ^= ZC1[this.castle]; h2 ^= ZC2[this.castle];

    if (this.ep >= 0) { h1 ^= ZE1[this.ep & 7]; h2 ^= ZE2[this.ep & 7]; }
    this.ep = (flags & F_DOUBLE) ? (from + to) >> 1 : -1;
    if (this.ep >= 0) { h1 ^= ZE1[this.ep & 7]; h2 ^= ZE2[this.ep & 7]; }

    this.half = ((piece & 7) === PAWN || captured) ? 0 : this.half + 1;
    if (us === BLACK) this.full++;
    this.turn = us ^ 8;
    h1 ^= ZS1; h2 ^= ZS2;
    this.h1 = h1; this.h2 = h2;
    this.ply = i + 1;
    this.hist1[i + 1] = h1; this.hist2[i + 1] = h2;
  };

  Position.prototype.unmake = function () {
    var i = --this.ply, m = this.uMove[i], b = this.board;
    var from = m & 127, to = (m >> 7) & 127, promo = (m >> 14) & 7, flags = (m >> 17) & 31;
    this.turn ^= 8;
    var us = this.turn, placed = b[to];
    var piece = promo ? (PAWN | us) : placed;
    b[from] = piece; b[to] = 0;
    if ((piece & 7) === KING) {
      this.kings[us >> 3] = from;
      if (flags & F_CASTLE) {
        var rFrom = to > from ? from + 3 : from - 4, rTo = to > from ? from + 1 : from - 1;
        b[rFrom] = b[rTo]; b[rTo] = 0;
      }
    }
    var cap = this.uCap[i];
    if (flags & F_EP) b[us === WHITE ? to - 16 : to + 16] = cap;
    else b[to] = cap;
    this.castle = this.uCastle[i]; this.ep = this.uEp[i]; this.half = this.uHalf[i];
    this.h1 = this.uH1[i]; this.h2 = this.uH2[i];
    if (us === BLACK) this.full--;
  };

  // Did the side that just moved leave its own king in check?
  Position.prototype.leftInCheck = function () {
    var mover = this.turn ^ 8;
    return this.attacked(this.kings[mover >> 3], this.turn);
  };

  Position.prototype.legalMoves = function () {
    var list = this.genPseudo([], false), out = [];
    for (var i = 0; i < list.length; i++) {
      this.make(list[i]);
      if (!this.leftInCheck()) out.push(list[i]);
      this.unmake();
    }
    return out;
  };

  Position.prototype.perft = function (depth) {
    if (depth === 0) return 1;
    var list = this.genPseudo([], false), n = 0;
    for (var i = 0; i < list.length; i++) {
      this.make(list[i]);
      if (!this.leftInCheck()) n += depth === 1 ? 1 : this.perft(depth - 1);
      this.unmake();
    }
    return n;
  };

  // How many times the current position has occurred (same side to move,
  // castling rights and en passant square), looking back only as far as the
  // last capture or pawn move, since nothing before that can repeat.
  Position.prototype.repetitions = function () {
    var n = 1, h1 = this.h1, h2 = this.h2;
    var stop = Math.max(0, this.ply - this.half);
    for (var i = this.ply - 2; i >= stop; i -= 2) {
      if (this.hist1[i] === h1 && this.hist2[i] === h2) n++;
    }
    return n;
  };

  Position.prototype.insufficientMaterial = function () {
    var b = this.board, minors = 0, bishopColors = 0, others = 0;
    for (var sq = 0; sq < 128; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      var t = b[sq] & 7;
      if (!t || t === KING) continue;
      if (t === KNIGHT) minors++;
      else if (t === BISHOP) { minors++; bishopColors |= ((sq >> 4) + (sq & 7)) % 2 ? 1 : 2; }
      else others++;
    }
    if (others) return false;
    if (minors <= 1) return true; // K v K, K+minor v K
    // Only bishops, all on squares of one color.
    var knights = false;
    for (sq = 0; sq < 128; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      if ((b[sq] & 7) === KNIGHT) knights = true;
    }
    return !knights && bishopColors !== 3;
  };

  // null while the game goes on, otherwise
  // 'checkmate' | 'stalemate' | 'fifty' | 'repetition' | 'material'.
  Position.prototype.status = function () {
    if (!this.legalMoves().length) return this.inCheck() ? 'checkmate' : 'stalemate';
    if (this.half >= 100) return 'fifty';
    if (this.repetitions() >= 3) return 'repetition';
    if (this.insufficientMaterial()) return 'material';
    return null;
  };

  // ---- UCI move strings.
  var FILES = 'abcdefgh', PROMO_CH = { 2: 'n', 3: 'b', 4: 'r', 5: 'q' };
  function squareName(sq) { return FILES[sq & 7] + ((sq >> 4) + 1); }
  function squareFromName(s) { return (s.charCodeAt(1) - 49) * 16 + (s.charCodeAt(0) - 97); }
  function moveToUci(m) {
    var s = squareName(mFrom(m)) + squareName(mTo(m));
    return mPromo(m) ? s + PROMO_CH[mPromo(m)] : s;
  }

  Position.prototype.findUci = function (uci) {
    var legal = this.legalMoves();
    for (var i = 0; i < legal.length; i++) if (moveToUci(legal[i]) === uci) return legal[i];
    return 0;
  };

  Position.prototype.playUci = function (uci) {
    var m = this.findUci(uci);
    if (!m) return false;
    this.make(m);
    return true;
  };

  // ================= Computer opponent =================

  var VALUE = [0, 100, 320, 330, 500, 900, 0];
  var MATE = 100000, INF = 1000000;

  // Piece-square tables, written from White's view with rank 8 on top.
  var PST = [null,
    [0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 10, 10, 20, 30, 30, 20, 10, 10,
      5, 5, 10, 25, 25, 10, 5, 5, 0, 0, 0, 20, 20, 0, 0, 0, 5, -5, -10, 0, 0, -10, -5, 5,
      5, 10, 10, -20, -20, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0],
    [-50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30, 0, 10, 15, 15, 10, 0, -30,
      -30, 5, 15, 20, 20, 15, 5, -30, -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 10, 15, 15, 10, 5, -30,
      -40, -20, 0, 5, 5, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50],
    [-20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 10, 10, 5, 0, -10,
      -10, 5, 5, 10, 10, 5, 5, -10, -10, 0, 10, 10, 10, 10, 0, -10, -10, 10, 10, 10, 10, 10, 10, -10,
      -10, 5, 0, 0, 0, 0, 5, -10, -20, -10, -10, -10, -10, -10, -10, -20],
    [0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, 10, 10, 10, 10, 5, -5, 0, 0, 0, 0, 0, 0, -5,
      -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5,
      -5, 0, 0, 0, 0, 0, 0, -5, 0, 0, 0, 5, 5, 0, 0, 0],
    [-20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 5, 5, 5, 0, -10,
      -5, 0, 5, 5, 5, 5, 0, -5, 0, 0, 5, 5, 5, 5, 0, -5, -10, 5, 5, 5, 5, 5, 0, -10,
      -10, 0, 5, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20],
    [-30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30,
      -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30,
      -20, -30, -30, -40, -40, -30, -30, -20, -10, -20, -20, -20, -20, -20, -20, -10,
      20, 20, 0, 0, 0, 0, 20, 20, 20, 30, 10, 0, 0, 10, 30, 20]
  ];
  var KING_END = [-50, -40, -30, -20, -20, -30, -40, -50, -30, -20, -10, 0, 0, -10, -20, -30,
    -30, -10, 20, 30, 30, 20, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30,
    -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 20, 30, 30, 20, -10, -30,
    -30, -30, 0, 0, 0, 0, -30, -30, -50, -30, -30, -30, -30, -30, -30, -50];
  var PHASE = [0, 0, 1, 1, 2, 4, 0];

  function pstIndex(sq, color) {
    var rank = sq >> 4, file = sq & 7;
    return color === WHITE ? (7 - rank) * 8 + file : rank * 8 + file;
  }

  // Static evaluation in centipawns from the side to move's point of view.
  Position.prototype.evaluate = function () {
    var b = this.board, mg = [0, 0], kingMid = [0, 0], kingEnd = [0, 0], mat = [0, 0];
    var phase = 0, pawns = [0, 0];
    for (var sq = 0; sq < 128; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      var p = b[sq];
      if (!p) continue;
      var t = p & 7, c = p & 8, s = c >> 3, idx = pstIndex(sq, c);
      if (t === KING) { kingMid[s] = PST[KING][idx]; kingEnd[s] = KING_END[idx]; continue; }
      mg[s] += VALUE[t] + PST[t][idx];
      mat[s] += VALUE[t];
      phase += PHASE[t];
      if (t === PAWN) pawns[s]++;
    }
    if (phase > 24) phase = 24;
    var score = mg[0] - mg[1];
    score += ((kingMid[0] - kingMid[1]) * phase + (kingEnd[0] - kingEnd[1]) * (24 - phase)) / 24 | 0;

    // Mop-up: when one side is well ahead in a simplified ending, drive the
    // losing king to the edge and bring the winning king close, so it mates.
    var diff = mat[0] - mat[1];
    if (phase <= 8 && Math.abs(diff) >= 300) {
      var win = diff > 0 ? 0 : 1, lose = 1 - win;
      var lk = this.kings[lose], wk = this.kings[win];
      var lr = lk >> 4, lf = lk & 7;
      var centerDist = Math.max(3 - lr, lr - 4) + Math.max(3 - lf, lf - 4);
      var kingDist = Math.abs(lr - (wk >> 4)) + Math.abs(lf - (wk & 7));
      var bonus = centerDist * 10 + (14 - kingDist) * 4;
      score += win === 0 ? bonus : -bonus;
    }
    return this.turn === WHITE ? score : -score;
  };

  // ---- Search state (one search at a time).
  var TT_SIZE = 1 << 18, TT_MASK = TT_SIZE - 1;
  var ttKey = new Int32Array(TT_SIZE), ttMove = new Int32Array(TT_SIZE), ttScore = new Int32Array(TT_SIZE);
  var ttDepth = new Int8Array(TT_SIZE), ttFlag = new Int8Array(TT_SIZE);
  var killers = new Int32Array(128 * 2);
  var history = new Int32Array(16 * 128);
  var nodes = 0, deadline = 0, timedOut = false, useQuiesce = true;

  function toTT(s, ply) { return s > MATE - 1000 ? s + ply : (s < -MATE + 1000 ? s - ply : s); }
  function fromTT(s, ply) { return s > MATE - 1000 ? s - ply : (s < -MATE + 1000 ? s + ply : s); }

  function scoreMoves(pos, list, ttBest, ply) {
    var scores = new Int32Array(list.length), b = pos.board;
    for (var i = 0; i < list.length; i++) {
      var m = list[i], s;
      if (m === ttBest) s = 10000000;
      else if (mFlags(m) & F_CAPTURE) {
        var victim = (mFlags(m) & F_EP) ? PAWN : b[mTo(m)] & 7;
        s = 1000000 + VALUE[victim] * 10 - VALUE[b[mFrom(m)] & 7] / 10;
      } else if (mPromo(m)) s = 900000 + VALUE[mPromo(m)];
      else if (m === killers[ply * 2]) s = 800000;
      else if (m === killers[ply * 2 + 1]) s = 790000;
      else s = history[b[mFrom(m)] * 128 + mTo(m)];
      scores[i] = s;
    }
    return scores;
  }

  // Selection sort step: bring the best remaining move to position i.
  function pickNext(list, scores, i) {
    var best = i;
    for (var j = i + 1; j < list.length; j++) if (scores[j] > scores[best]) best = j;
    if (best !== i) {
      var tm = list[i]; list[i] = list[best]; list[best] = tm;
      var ts = scores[i]; scores[i] = scores[best]; scores[best] = ts;
    }
    return list[i];
  }

  function checkTime() {
    if ((++nodes & 1023) === 0 && Date.now() > deadline) timedOut = true;
    return timedOut;
  }

  function quiesce(pos, alpha, beta, ply) {
    if (checkTime()) return 0;
    var stand = pos.evaluate();
    if (ply >= 60) return stand;
    if (stand >= beta) return stand;
    if (stand > alpha) alpha = stand;
    var list = pos.genPseudo([], true), scores = scoreMoves(pos, list, 0, Math.min(ply, 127));
    for (var i = 0; i < list.length; i++) {
      var m = pickNext(list, scores, i);
      pos.make(m);
      if (pos.leftInCheck()) { pos.unmake(); continue; }
      var sc = -quiesce(pos, -beta, -alpha, ply + 1);
      pos.unmake();
      if (timedOut) return 0;
      if (sc >= beta) return sc;
      if (sc > alpha) alpha = sc;
    }
    return alpha;
  }

  function search(pos, depth, alpha, beta, ply) {
    if (checkTime()) return 0;
    if (pos.half >= 100 || pos.repetitions() >= 2) return 0; // treat any repeat as a draw
    var inCheck = pos.inCheck();
    if (inCheck && ply < 60) depth++; // look further when in check
    if (depth <= 0) return useQuiesce ? quiesce(pos, alpha, beta, ply) : pos.evaluate();

    var alphaOrig = alpha, idx = pos.h1 & TT_MASK, ttBest = 0;
    if (ttFlag[idx] && ttKey[idx] === pos.h2) {
      ttBest = ttMove[idx];
      if (ttDepth[idx] >= depth) {
        var ts = fromTT(ttScore[idx], ply), fl = ttFlag[idx];
        if (fl === 1) return ts;
        if (fl === 2 && ts > alpha) alpha = ts;
        else if (fl === 3 && ts < beta) beta = ts;
        if (alpha >= beta) return ts;
      }
    }

    var list = pos.genPseudo([], false), kp = Math.min(ply, 127);
    var scores = scoreMoves(pos, list, ttBest, kp);
    var best = -INF, bestMove = 0, legal = 0;
    for (var i = 0; i < list.length; i++) {
      var m = pickNext(list, scores, i);
      pos.make(m);
      if (pos.leftInCheck()) { pos.unmake(); continue; }
      legal++;
      var sc = -search(pos, depth - 1, -beta, -alpha, ply + 1);
      pos.unmake();
      if (timedOut) return 0;
      if (sc > best) { best = sc; bestMove = m; }
      if (sc > alpha) alpha = sc;
      if (alpha >= beta) {
        if (!(mFlags(m) & F_CAPTURE)) {
          if (killers[kp * 2] !== m) { killers[kp * 2 + 1] = killers[kp * 2]; killers[kp * 2] = m; }
          history[pos.board[mFrom(m)] * 128 + mTo(m)] += depth * depth;
        }
        break;
      }
    }
    if (!legal) return inCheck ? -MATE + ply : 0;

    ttKey[idx] = pos.h2; ttMove[idx] = bestMove; ttScore[idx] = toTT(best, ply);
    ttDepth[idx] = depth > 127 ? 127 : depth;
    ttFlag[idx] = best <= alphaOrig ? 3 : (best >= beta ? 2 : 1);
    return best;
  }

  // Difficulty. All levels look one move ahead (depth = plies searched).
  //   quiesce: after that, follow captures and recaptures to the end, so the
  //     computer knows when a capture just loses the piece back. Off for Easy
  //     and Medium, which grab material greedily like beginners.
  //   noise: random centipawns added to each move's score (100 = a pawn), so
  //     weaker levels sometimes prefer a worse move.
  //   overlook: chance per turn of not considering captures at all (Easy).
  //   missMate: chance per turn of not seeing a move that checkmates (Easy).
  //   time: ms budget.
  var LEVELS = {
    easy: { depth: 1, noise: 300, time: 1000, quiesce: false, overlook: 0.55, missMate: 0.5 },
    medium: { depth: 1, noise: 200, time: 1000, quiesce: false },
    hard: { depth: 1, noise: 250, time: 1000 }
  };

  function chooseMoveFromPosition(pos, level, rand) {
    var L = LEVELS[level] || LEVELS.medium;
    rand = rand || Math.random;
    var legal = pos.legalMoves();
    if (legal.length === 0) return 0;
    if (legal.length === 1) return legal[0];

    // Sometimes "don't notice" captures this turn (Easy), unless in check.
    if (L.overlook && rand() < L.overlook && !pos.inCheck()) {
      var quiet = legal.filter(function (m) { return !(mFlags(m) & F_CAPTURE); });
      if (quiet.length) legal = quiet;
    }

    deadline = Date.now() + L.time; timedOut = false; nodes = 0;
    useQuiesce = L.quiesce !== false;
    killers.fill(0); history.fill(0);

    var order = legal.slice(), results = null;
    for (var d = 1; d <= L.depth; d++) {
      var scores = [], bestSoFar = -INF;
      for (var i = 0; i < order.length; i++) {
        var m = order[i];
        pos.make(m);
        // Moves scoring more than `noise` below the best can never be picked,
        // so they only need to be proven that bad (a narrower, faster search).
        var floor = bestSoFar === -INF ? -INF : bestSoFar - L.noise - 1;
        var sc = -search(pos, d - 1, -INF, -floor, 1);
        pos.unmake();
        if (timedOut) break;
        scores.push({ m: m, score: sc });
        if (sc > bestSoFar) bestSoFar = sc;
      }
      if (timedOut) break;
      scores.sort(function (a, b) { return b.score - a.score; });
      results = scores;
      order = scores.map(function (s) { return s.m; });
      if (scores[0].score > MATE - 1000) break; // found a forced mate
    }
    if (!results) return order[0];

    // Sometimes don't see a checkmate (Easy).
    if (L.missMate && rand() < L.missMate) {
      var nonMating = results.filter(function (r) { return r.score <= MATE - 1000; });
      if (nonMating.length) results = nonMating;
    }

    var best = results[0].score;
    if (best > MATE - 1000 || L.noise <= 0) return results[0].m;
    var pick = results[0].m, pickScore = -INF;
    for (var j = 0; j < results.length; j++) {
      if (results[j].score < best - L.noise) break;
      var noisy = results[j].score + rand() * L.noise;
      if (noisy > pickScore) { pickScore = noisy; pick = results[j].m; }
    }
    return pick;
  }

  // moves: UCI strings from the starting position. Returns a UCI string.
  function chooseMove(moves, level) {
    var pos = new Position();
    for (var i = 0; i < moves.length; i++) if (!pos.playUci(moves[i])) break;
    var m = chooseMoveFromPosition(pos, level);
    return m ? moveToUci(m) : null;
  }

  return {
    WHITE: WHITE, BLACK: BLACK,
    PAWN: PAWN, KNIGHT: KNIGHT, BISHOP: BISHOP, ROOK: ROOK, QUEEN: QUEEN, KING: KING,
    F_CAPTURE: F_CAPTURE, F_EP: F_EP, F_CASTLE: F_CASTLE,
    START_FEN: START_FEN, LEVELS: LEVELS,
    Position: Position,
    mFrom: mFrom, mTo: mTo, mPromo: mPromo, mFlags: mFlags,
    moveToUci: moveToUci, squareName: squareName, squareFromName: squareFromName,
    chooseMove: chooseMove, chooseMoveFromPosition: chooseMoveFromPosition
  };
})();

// Web Worker entry point.
if (typeof importScripts === 'function' && typeof document === 'undefined') {
  self.onmessage = function (e) {
    var d = e.data;
    self.postMessage({ id: d.id, move: Chess.chooseMove(d.moves, d.level) });
  };
}

if (typeof module !== 'undefined' && module.exports) module.exports = Chess;
