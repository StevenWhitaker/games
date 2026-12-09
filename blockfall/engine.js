/*
 * Blockfall rules: the well, the pieces, rotation, gravity, lock delay, line
 * clears, scoring and the piece randomizer. No DOM: app.js drives it with
 * tick() and the move/moveDown/rotate calls, and draws the state it keeps.
 * Works in the browser (window.BFEngine) and in Node (require) for the tests.
 */
(function (root) {
  'use strict';

  var COLS = 10;
  var HIDDEN = 2;              // rows above the well where pieces appear
  var ROWS = 20 + HIDDEN;      // row 0 is the top; rows 2..21 are the visible well
  var TYPES = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];
  var LOCK_MS = 500;           // time a landed piece can still slide or turn
  var MAX_RESETS = 15;         // moves/turns that restart the lock timer, per lowest row reached
  var CLEAR_MS = 220;          // full rows flash this long before they disappear
  var LINES_PER_LEVEL = 10;
  var LINE_POINTS = [0, 100, 300, 500, 800];

  // Each piece in its starting orientation, in a square box (y down).
  var SHAPES = {
    I: { n: 4, cells: [[0, 1], [1, 1], [2, 1], [3, 1]] },
    O: { n: 2, cells: [[0, 0], [1, 0], [0, 1], [1, 1]] },
    T: { n: 3, cells: [[1, 0], [0, 1], [1, 1], [2, 1]] },
    S: { n: 3, cells: [[1, 0], [2, 0], [0, 1], [1, 1]] },
    Z: { n: 3, cells: [[0, 0], [1, 0], [1, 1], [2, 1]] },
    J: { n: 3, cells: [[0, 0], [0, 1], [1, 1], [2, 1]] },
    L: { n: 3, cells: [[2, 0], [0, 1], [1, 1], [2, 1]] }
  };

  // CELLS[type][rotation] = [[x, y], ...]; rotation 0..3 goes clockwise.
  var CELLS = {};
  TYPES.forEach(function (t) {
    var s = SHAPES[t], rots = [s.cells];
    for (var r = 1; r < 4; r++) {
      rots.push(rots[r - 1].map(function (c) { return [s.n - 1 - c[1], c[0]]; }));
    }
    CELLS[t] = rots;
  });

  // Wall kicks: positions to try, in order, when a turn is blocked where it is.
  // Written with y up (as usually tabulated) and flipped when used.
  var KICKS = {
    '0>1': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
    '1>0': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
    '1>2': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
    '2>1': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
    '2>3': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
    '3>2': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
    '3>0': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
    '0>3': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]]
  };
  var KICKS_I = {
    '0>1': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
    '1>0': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
    '1>2': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
    '2>1': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
    '2>3': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
    '3>2': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
    '3>0': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
    '0>3': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]]
  };

  // ---------- Randomizer ----------
  // Every piece can come next, but the longer one has been away the likelier it
  // is: its weight is (pieces since it last came + 1) squared. Repeats happen
  // now and then; long waits for one piece practically never do.

  function weight(gap) { return (gap + 1) * (gap + 1); }

  function drawPiece(state, rand) {
    var total = 0, i;
    for (i = 0; i < TYPES.length; i++) total += weight(state.gaps[TYPES[i]]);
    var r = rand() * total, pick = TYPES[TYPES.length - 1];
    for (i = 0; i < TYPES.length; i++) {
      r -= weight(state.gaps[TYPES[i]]);
      if (r < 0) { pick = TYPES[i]; break; }
    }
    TYPES.forEach(function (t) { state.gaps[t]++; });
    state.gaps[pick] = 0;
    return pick;
  }

  // ---------- Board helpers ----------
  // A board cell is 0 (empty) or a string: the piece's letter, then which
  // neighbors belong to the same piece, as a number: 1 up, 2 right, 4 down,
  // 8 left (e.g. 'T6' = a T cell joined to the cells right of and below it).
  // The links let the app draw each piece as one joined shape.

  var UP = 1, RIGHT = 2, DOWN = 4, LEFT = 8;
  var CELL_RE = /^[IOTSZJL](\d|1[0-5])$/;

  function cellType(v) { return v ? v.charAt(0) : 0; }
  function cellLinks(v) { return v ? +v.slice(1) : 0; }

  // Links between a set of [x, y] cells (one piece): array of masks, same order.
  function linksOf(cells) {
    var at = {};
    cells.forEach(function (c) { at[c[0] + ',' + c[1]] = true; });
    return cells.map(function (c) {
      var x = c[0], y = c[1];
      return (at[x + ',' + (y - 1)] ? UP : 0) | (at[(x + 1) + ',' + y] ? RIGHT : 0) |
        (at[x + ',' + (y + 1)] ? DOWN : 0) | (at[(x - 1) + ',' + y] ? LEFT : 0);
    });
  }

  function emptyRow() { var r = []; for (var c = 0; c < COLS; c++) r.push(0); return r; }

  function pieceCells(p) {
    return CELLS[p.t][p.r].map(function (c) { return [p.x + c[0], p.y + c[1]]; });
  }

  function fits(board, t, r, x, y) {
    var cells = CELLS[t][r];
    for (var i = 0; i < cells.length; i++) {
      var cx = x + cells[i][0], cy = y + cells[i][1];
      if (cx < 0 || cx >= COLS || cy < 0 || cy >= ROWS) return false;
      if (board[cy][cx]) return false;
    }
    return true;
  }

  function onGround(state) {
    var p = state.cur;
    return !!p && !fits(state.board, p.t, p.r, p.x, p.y + 1);
  }

  // Row where the current piece would land (for the ghost).
  function ghostY(state) {
    var p = state.cur;
    if (!p) return -1;
    var y = p.y;
    while (fits(state.board, p.t, p.r, p.x, y + 1)) y++;
    return y;
  }

  function level(state) {
    return 1 + Math.floor(state.lines / LINES_PER_LEVEL);
  }

  // Rows a piece falls per second at a level: 1, 3, 5, 7, ... (2 more each
  // level) up to the top speed, 40, from level 21 (200 lines) on.
  var MAX_ROWS_PER_SEC = 40;
  function rowsPerSecond(lvl) {
    return Math.min(MAX_ROWS_PER_SEC, 2 * Math.max(1, lvl) - 1);
  }

  // Milliseconds per row of falling at a level.
  function gravityMs(lvl) { return 1000 / rowsPerSecond(lvl); }

  // ---------- Game ----------

  function create(opts) {
    opts = opts || {};
    var rand = opts.rand || Math.random;
    var state = {
      board: [], score: 0, lines: 0, pieces: 0,
      gaps: {}, cur: null, next: null,
      fall: 0, lock: 0, resets: 0, lowest: 0,
      clearing: null, over: false
    };
    for (var r = 0; r < ROWS; r++) state.board.push(emptyRow());
    TYPES.forEach(function (t) { state.gaps[t] = 6; }); // all equally likely to start
    state.next = drawPiece(state, rand);
    spawn(state, rand);
    return state;
  }

  // Bring in the next piece in the rows above the well, then drop it one row so
  // its bottom shows in the top row of the well. Blocked = game over.
  function spawn(state, rand) {
    var t = state.next;
    state.next = drawPiece(state, rand);
    var x = t === 'O' ? 4 : 3, y = 0;
    state.cur = { t: t, r: 0, x: x, y: y };
    state.fall = 0; state.lock = 0; state.resets = 0;
    if (!fits(state.board, t, 0, x, y)) {
      state.over = true;
      return;
    }
    if (fits(state.board, t, 0, x, y + 1)) state.cur.y++;
    state.lowest = state.cur.y;
  }

  // A successful move or turn while landed restarts the lock timer, up to
  // MAX_RESETS times (counted again each time the piece reaches a new low).
  function afterShift(state) {
    var p = state.cur;
    if (p.y > state.lowest) { state.lowest = p.y; state.resets = 0; }
    if (state.resets < MAX_RESETS) {
      state.lock = 0;
      state.resets++;
    }
  }

  function active(state) { return !state.over && !state.clearing && !!state.cur; }

  function move(state, dx) {
    if (!active(state)) return false;
    var p = state.cur;
    if (!fits(state.board, p.t, p.r, p.x + dx, p.y)) return false;
    p.x += dx;
    afterShift(state);
    return true;
  }

  // dir: 1 = clockwise, -1 = counter-clockwise.
  function rotate(state, dir) {
    if (!active(state)) return false;
    var p = state.cur;
    if (p.t === 'O') return false;
    var to = (p.r + (dir > 0 ? 1 : 3)) % 4;
    var kicks = (p.t === 'I' ? KICKS_I : KICKS)[p.r + '>' + to];
    for (var i = 0; i < kicks.length; i++) {
      var x = p.x + kicks[i][0], y = p.y - kicks[i][1];
      if (fits(state.board, p.t, to, x, y)) {
        p.x = x; p.y = y; p.r = to;
        afterShift(state);
        return true;
      }
    }
    return false;
  }

  // Move the piece down one row (the player dragging it down): 1 point a row.
  function moveDown(state) {
    if (!active(state)) return false;
    var p = state.cur;
    if (!fits(state.board, p.t, p.r, p.x, p.y + 1)) return false;
    p.y++;
    state.fall = 0;
    state.score += 1;
    afterShift(state);
    return true;
  }

  // Put the piece into the board. Returns the events that happened.
  function lockPiece(state, rand, events) {
    var p = state.cur, allHidden = true;
    var cells = pieceCells(p), links = linksOf(cells);
    cells.forEach(function (c, i) {
      state.board[c[1]][c[0]] = p.t + links[i];
      if (c[1] >= HIDDEN) allHidden = false;
    });
    state.cur = null;
    state.pieces++;
    events.push('lock');
    if (allHidden) { state.over = true; events.push('over'); return; }

    var full = [];
    for (var r = 0; r < ROWS; r++) {
      if (state.board[r].every(function (v) { return !!v; })) full.push(r);
    }
    if (full.length) {
      state.clearing = { rows: full, left: CLEAR_MS };
      return;
    }
    spawn(state, rand);
    events.push(state.over ? 'over' : 'spawn');
  }

  function finishClear(state, rand, events) {
    var rows = state.clearing.rows, n = rows.length;
    var lvl = level(state);
    // Cut the links into the cleared rows from the rows next to them.
    rows.forEach(function (r) {
      [[r - 1, DOWN], [r + 1, UP]].forEach(function (nb) {
        var row = state.board[nb[0]];
        if (!row || rows.indexOf(nb[0]) >= 0) return;
        for (var c = 0; c < COLS; c++) {
          if (row[c]) row[c] = cellType(row[c]) + (cellLinks(row[c]) & ~nb[1]);
        }
      });
    });
    state.board = state.board.filter(function (row, i) { return rows.indexOf(i) < 0; });
    for (var i = 0; i < n; i++) state.board.unshift(emptyRow());
    state.score += LINE_POINTS[n] * lvl;
    state.lines += n;
    state.clearing = null;
    events.push('clear');
    spawn(state, rand);
    events.push(state.over ? 'over' : 'spawn');
  }

  // Advance time by ms (the app keeps each step short). Returns a list of
  // events: 'lock', 'clear', 'spawn', 'over'.
  function tick(state, ms, rand) {
    rand = rand || Math.random;
    var events = [];
    if (state.over) return events;
    if (state.clearing) {
      state.clearing.left -= ms;
      if (state.clearing.left <= 0) finishClear(state, rand, events);
      return events;
    }
    if (!state.cur) return events;

    if (onGround(state)) {
      state.fall = 0;
      state.lock += ms;
      if (state.lock >= LOCK_MS) lockPiece(state, rand, events);
      return events;
    }

    var p = state.cur;
    var interval = gravityMs(level(state));
    state.fall += ms;
    while (state.fall >= interval) {
      if (!fits(state.board, p.t, p.r, p.x, p.y + 1)) { state.fall = 0; break; }
      p.y++;
      state.fall -= interval;
      if (p.y > state.lowest) { state.lowest = p.y; state.resets = 0; }
    }
    if (onGround(state)) state.fall = 0;
    return events;
  }

  // ---------- Saving ----------

  // Check a saved state (from localStorage) and return a clean copy, or null.
  function restore(s) {
    if (!s || typeof s !== 'object') return null;
    if (!Array.isArray(s.board) || s.board.length !== ROWS) return null;
    var board = [];
    for (var r = 0; r < ROWS; r++) {
      var row = s.board[r];
      if (!Array.isArray(row) || row.length !== COLS) return null;
      var clean = [];
      for (var c = 0; c < COLS; c++) {
        var v = row[c];
        if (v !== 0 && !(typeof v === 'string' && CELL_RE.test(v))) return null;
        clean.push(v);
      }
      board.push(clean);
    }
    if (TYPES.indexOf(s.next) < 0 || !s.gaps) return null;
    var gaps = {};
    for (var i = 0; i < TYPES.length; i++) {
      var g = s.gaps[TYPES[i]];
      if (typeof g !== 'number' || !(g >= 0) || g > 1e6) return null;
      gaps[TYPES[i]] = Math.floor(g);
    }
    function num(v) { return typeof v === 'number' && v >= 0 && v < 1e12 ? Math.floor(v) : null; }
    var score = num(s.score), lines = num(s.lines), pieces = num(s.pieces);
    if (score === null || lines === null || pieces === null) return null;

    var state = {
      board: board, score: score, lines: lines, pieces: pieces,
      gaps: gaps, cur: null, next: s.next,
      fall: 0, lock: 0, resets: 0, lowest: 0,
      clearing: null, over: !!s.over
    };
    if (s.clearing) {
      var rows = s.clearing.rows;
      if (!Array.isArray(rows) || !rows.length || !rows.every(function (rr) {
        return typeof rr === 'number' && rr >= 0 && rr < ROWS && board[rr].every(function (v) { return !!v; });
      })) return null;
      state.clearing = { rows: rows.slice(), left: CLEAR_MS };
    } else if (!state.over) {
      var p = s.cur;
      if (!p || TYPES.indexOf(p.t) < 0 || [0, 1, 2, 3].indexOf(p.r) < 0) return null;
      if (typeof p.x !== 'number' || typeof p.y !== 'number') return null;
      if (!fits(board, p.t, p.r, p.x, p.y)) return null;
      state.cur = { t: p.t, r: p.r, x: p.x, y: p.y };
      state.lowest = p.y;
    }
    return state;
  }

  var api = {
    COLS: COLS, ROWS: ROWS, HIDDEN: HIDDEN, TYPES: TYPES, CELLS: CELLS,
    LOCK_MS: LOCK_MS, CLEAR_MS: CLEAR_MS, MAX_RESETS: MAX_RESETS,
    UP: UP, RIGHT: RIGHT, DOWN: DOWN, LEFT: LEFT,
    create: create, tick: tick, move: move, moveDown: moveDown, rotate: rotate,
    ghostY: ghostY, onGround: onGround, level: level, gravityMs: gravityMs, rowsPerSecond: rowsPerSecond,
    pieceCells: pieceCells, linksOf: linksOf, cellType: cellType, cellLinks: cellLinks,
    fits: fits, restore: restore, weight: weight
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.BFEngine = api;
})(this);
