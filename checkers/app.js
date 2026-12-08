(function () {
  'use strict';

  var APP_VERSION = '1.0.0';
  var C = Checkers, BLACK = C.BLACK, RED = C.RED, KING = C.KING;
  var NAMES = {}; NAMES[BLACK] = 'Black'; NAMES[RED] = 'Red';
  var LEVEL_NAMES = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
  var SAVE_KEY = 'ck.game.v1';
  var SETTINGS_KEY = 'ck.settings.v1';
  var MIN_THINK_MS = 400;
  var DRAG_LIFT = 0.6; // dragged piece floats this many squares above the finger
  var DRAW_REASONS = {
    repetition: 'Same position three times',
    quiet: '40 moves each without a capture or a man moving'
  };

  function $(id) { return document.getElementById(id); }

  var el = {
    home: $('home'), game: $('game'), board: $('board'), squares: $('squares'), marks: $('marks'),
    pieces: $('pieces'), dots: $('dots'), arrows: $('arrows'), drag: $('drag'),
    trayTop: $('tray-top'), trayBottom: $('tray-bottom'),
    statusDot: $('status-dot'), statusText: $('status-text'), statusSub: $('status-sub'),
    undo: $('btn-undo'), quit: $('btn-quit'), last: $('btn-last'), again: $('btn-again'),
    modal: $('modal'), modalOk: $('modal-ok'), modalCancel: $('modal-cancel')
  };

  // ---------- Storage ----------

  function load(key) {
    try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; }
  }
  function store(key, value) {
    try {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify(value));
    } catch (e) { /* storage unavailable: play on without saving */ }
  }

  var settings = load(SETTINGS_KEY) || {};
  if (!LEVEL_NAMES[settings.level]) settings.level = 'medium';
  if (settings.human !== BLACK && settings.human !== RED) settings.human = BLACK;
  if (typeof settings.showLast !== 'boolean') settings.showLast = false;

  // ---------- Game state ----------

  // game = { mode: '2p' | 'cpu', level, human: BLACK | RED, moves: [text], undoCount }
  // undoCount = how many moves the Undo button takes back (0 = unavailable).
  var game = null;
  var pos = null;            // Checkers.Position for the current game
  var over = null;           // null, or { kind, winner: BLACK | RED | null }
  var busy = false;          // a move is animating or the computer is thinking
  var thinking = false;
  var gameToken = 0;         // bumped whenever the game changes so stale callbacks bail out
  var legalCache = null;
  var selected = -1;         // square of the selected piece (where it started), or -1
  var partial = null;        // squares landed on so far in an unfinished multi-jump, starting square first
  var pieceEls = {};         // shown square -> piece element

  function legal() {
    if (!legalCache) legalCache = pos.legalMoves();
    return legalCache;
  }

  function humanCanMove() {
    return game && !over && !busy && !resumePending && (game.mode === '2p' || pos.turn === game.human);
  }

  function flipped() { return !!game && game.mode === 'cpu' && game.human === RED; }

  // True while the Resume dialog is up: the restored game waits, computer included.
  var resumePending = false;

  function saveGame() { store(SAVE_KEY, game); }

  function resultOf(status) {
    if (!status) return null;
    // A side with no pieces or no moves has lost; it is that side's turn.
    var lost = status === 'nopieces' || status === 'blocked';
    return { kind: status, winner: lost ? 3 - pos.turn : null };
  }

  function clearSelection() { selected = -1; partial = null; }

  function startGame(g) {
    resumePending = false;
    cancelComputer();
    gameToken++;
    game = g;
    pos = new C.Position();
    legalCache = null;
    over = null; busy = false; thinking = false; clearSelection();
    buildSquares();
    showScreen('game');
    saveGame();
    renderAll();
    maybeComputerTurn();
  }

  function newGame(mode) {
    startGame({ mode: mode, level: settings.level, human: settings.human, moves: [], undoCount: 0 });
  }

  // Rebuild a saved game. Returns false if the save is unusable.
  function restoreGame(saved) {
    if (!saved || !Array.isArray(saved.moves)) return false;
    if (saved.mode !== '2p' && saved.mode !== 'cpu') return false;
    cancelComputer();
    gameToken++;
    game = {
      mode: saved.mode,
      level: LEVEL_NAMES[saved.level] ? saved.level : 'medium',
      human: saved.human === RED ? RED : BLACK,
      moves: [],
      undoCount: 0
    };
    pos = new C.Position();
    over = null; busy = false; thinking = false; clearSelection();
    for (var i = 0; i < saved.moves.length && !over; i++) {
      if (typeof saved.moves[i] !== 'string' || !pos.playText(saved.moves[i])) break;
      game.moves.push(saved.moves[i]);
      over = resultOf(pos.status());
    }
    legalCache = null;
    var u = saved.undoCount | 0;
    game.undoCount = u >= 0 && u <= 2 && u <= game.moves.length ? u : 0;
    buildSquares();
    showScreen('game');
    saveGame();
    renderAll();
    // A finished game, or one with nothing played yet, isn't worth resuming: start on the home screen.
    if (over || !game.moves.length) { game = null; return false; }
    resumePending = true;
    $('resume').classList.remove('hidden');
    return true;
  }

  function goHome() {
    resumePending = false;
    $('resume').classList.add('hidden');
    cancelComputer();
    gameToken++;
    game = null;
    store(SAVE_KEY, null);
    showScreen('home');
  }

  // ---------- Making moves ----------

  // shownFrom: index in m.path where the piece is drawn now (a multi-jump the
  // player has partly made); the animation starts there.
  function commit(m, animate, shownFrom) {
    var mover = pos.turn;
    var byHuman = game.mode === '2p' || mover === game.human;
    var prevBoard = pos.board.slice();
    pos.make(m);
    legalCache = null;
    game.moves.push(C.moveToText(m));
    if (byHuman) game.undoCount = 1;
    else if (game.undoCount > 0) game.undoCount = 2; // undo takes back the reply too
    var result = resultOf(pos.status());
    clearSelection();
    saveGame();

    busy = true;
    renderAll();
    var token = gameToken;
    function done() {
      if (token !== gameToken) return;
      busy = false;
      over = result;
      renderAll();
      maybeComputerTurn();
    }
    if (animate) animateMove(m, shownFrom || 0, prevBoard, byHuman ? 170 : 240, done);
    else done();
  }

  // The squares landed on so far by the selected piece.
  function prefix() { return partial || (selected >= 0 ? [selected] : []); }
  function shownSquare() { var p = prefix(); return p.length ? p[p.length - 1] : -1; }

  function startsWith(path, pre) {
    if (path.length <= pre.length) return false;
    for (var i = 0; i < pre.length; i++) if (path[i] !== pre[i]) return false;
    return true;
  }

  function continuations() {
    var pre = prefix();
    if (!pre.length) return [];
    return legal().filter(function (m) { return startsWith(m.path, pre); });
  }

  function finalSquare(m) { return m.path[m.path.length - 1]; }

  // Where the selected piece can be sent:
  //   { sq, move }: where a move ends (a dot); picking it plays the whole move.
  //   { sq, via: true }: the next square of a multi-jump (a ring); picking it
  //     moves the piece there and waits for the rest of the jump.
  // When two different jumps end on the same square (taking different pieces),
  // that square can't say which, so it gets no dot: the player goes through
  // the rings instead.
  function targets() {
    var cands = continuations(), n = prefix().length, ends = {}, out = [], seen = {};
    cands.forEach(function (m) { var f = finalSquare(m); ends[f] = (ends[f] || 0) + 1; });
    cands.forEach(function (m) {
      if (ends[finalSquare(m)] === 1) out.push({ sq: finalSquare(m), move: m });
    });
    cands.forEach(function (m) {
      var s2 = m.path[n];
      if (m.path.length > n + 1 && !seen[s2] && !ends[s2]) { seen[s2] = true; out.push({ sq: s2, via: true }); }
    });
    return out;
  }

  // The target on sq (see targets), or null if the selected piece can't go there.
  function stepTo(sq) {
    var t = targets();
    for (var i = 0; i < t.length; i++) if (t[i].sq === sq) return t[i];
    return null;
  }

  function attemptStep(sq, animate) {
    var st = stepTo(sq);
    if (!st) return;
    var pre = prefix();
    if (st.move) { commit(st.move, animate, pre.length - 1); return; }
    // Partway along a multi-jump: wait for the rest of it.
    var from = pre[pre.length - 1];
    partial = pre.concat([sq]);
    renderBoard();
    if (animate) slide(pieceEls[sq], [from, sq], 170, function () {});
  }

  function undo() {
    if (!game || busy || game.undoCount === 0) return;
    for (var i = 0; i < game.undoCount && game.moves.length; i++) {
      pos.unmake();
      game.moves.pop();
    }
    legalCache = null;
    game.undoCount = 0;
    over = null;
    clearSelection();
    saveGame();
    renderAll();
    maybeComputerTurn();
  }

  // ---------- Geometry ----------

  function viewOf(sq) {
    var f = sq & 7, r = sq >> 3;
    return flipped() ? { col: 7 - f, row: r } : { col: f, row: 7 - r };
  }

  function place(node, sq) {
    var v = viewOf(sq);
    node.style.left = (v.col * 12.5) + '%';
    node.style.top = (v.row * 12.5) + '%';
  }

  function squareAt(x, y) {
    var rect = el.board.getBoundingClientRect();
    var col = Math.floor((x - rect.left) / rect.width * 8);
    var row = Math.floor((y - rect.top) / rect.height * 8);
    if (col < 0 || col > 7 || row < 0 || row > 7) return -1;
    var f = flipped() ? 7 - col : col, r = flipped() ? row : 7 - row;
    return r * 8 + f;
  }

  function pieceClass(p) {
    return 'pc-' + ((p & 3) === BLACK ? 'b' : 'r') + ((p & KING) ? 'K' : 'M');
  }

  function midpoint(a, b) { return (a + b) >> 1; }

  // ---------- Rendering ----------

  function buildSquares() {
    el.squares.innerHTML = '';
    for (var sq = 0; sq < 64; sq++) {
      var d = document.createElement('div');
      d.className = 'sq ' + (C.isDark(sq) ? 'dark' : 'light');
      place(d, sq);
      el.squares.appendChild(d);
    }
  }

  // The board as shown: during an unfinished multi-jump the piece is drawn where
  // it has got to, and the pieces it has jumped are faded (they leave the board
  // when the move is finished).
  function renderPieces() {
    el.pieces.innerHTML = '';
    pieceEls = {};
    var shown = pos.board.slice(), taken = {};
    if (partial) {
      var p = shown[partial[0]];
      shown[partial[0]] = 0;
      shown[partial[partial.length - 1]] = p;
      for (var i = 1; i < partial.length; i++) taken[midpoint(partial[i - 1], partial[i])] = true;
    }
    for (var sq = 0; sq < 64; sq++) {
      if (!shown[sq]) continue;
      var d = document.createElement('div');
      d.className = 'piece ' + pieceClass(shown[sq]) + (taken[sq] ? ' taken' : '');
      place(d, sq);
      el.pieces.appendChild(d);
      pieceEls[sq] = d;
    }
  }

  function lastRecord() { return pos.lastRecord(); }

  function addMark(cls, sq) {
    var d = document.createElement('div');
    d.className = 'mark ' + cls;
    place(d, sq);
    el.marks.appendChild(d);
    return d;
  }

  // When a jump is compulsory, on the player's turn: the pieces that can jump
  // (blue) and the pieces they would take (orange). With a jumping piece
  // selected, only that piece's jumps from where it has got to.
  function forcedJumps() {
    var out = { jumpers: [], victims: [] };
    if (!humanCanMove() || !legal().length || !legal()[0].caps.length) return out;
    var seen = {}, moves = continuations(), done = prefix().length - 1;
    if (!moves.length) { moves = legal(); done = 0; }
    moves.forEach(function (m) {
      if (!seen['j' + m.path[0]]) { seen['j' + m.path[0]] = true; out.jumpers.push(m.path[0]); }
      for (var i = done; i < m.caps.length; i++) {
        if (!seen['v' + m.caps[i]]) { seen['v' + m.caps[i]] = true; out.victims.push(m.caps[i]); }
      }
    });
    return out;
  }

  function renderMarks() {
    el.marks.innerHTML = '';
    var rec = lastRecord();
    if (settings.showLast && rec) rec.m.path.forEach(function (sq) { addMark('last', sq); });
    var forced = forcedJumps();
    forced.jumpers.forEach(function (sq) { if (sq !== selected) addMark('must', sq); });
    forced.victims.forEach(function (sq) { addMark('victim', sq); });
    if (partial) for (var i = 0; i < partial.length - 1; i++) addMark('trail', partial[i]);
    if (selected >= 0) addMark('selected', shownSquare());
  }

  function renderDots() {
    el.dots.innerHTML = '';
    if (selected < 0) return;
    targets().forEach(function (t) {
      var d = document.createElement('div');
      d.className = 'dot-mark ' + (t.via ? 'via' : 'move');
      place(d, t.sq);
      el.dots.appendChild(d);
    });
  }

  // ---- Last-move arrows (SVG, 100 units per square).

  var SVGNS = 'http://www.w3.org/2000/svg';
  var ARROW_COLOR = '#1f6fe0';

  function center(sq) {
    var v = viewOf(sq);
    return { x: v.col * 100 + 50, y: v.row * 100 + 50 };
  }

  function svg(tag, attrs) {
    var n = document.createElementNS(SVGNS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }

  // points: path in board units.
  function drawArrow(points) {
    var pts = points.map(function (p) { return { x: p.x, y: p.y }; });
    var a = pts[pts.length - 2], b = pts[pts.length - 1];
    var len = Math.hypot(b.x - a.x, b.y - a.y), ux = (b.x - a.x) / len, uy = (b.y - a.y) / len;
    // Stop short of the destination's center so the piece stays visible.
    var tip = { x: b.x - ux * 26, y: b.y - uy * 26 };
    var head = 34, halfW = 24;
    var base = { x: tip.x - ux * head, y: tip.y - uy * head };
    pts[pts.length - 1] = base;
    var g = svg('g', { opacity: '0.72' });
    g.appendChild(svg('path', {
      d: 'M' + pts.map(function (p) { return p.x + ' ' + p.y; }).join(' L'),
      fill: 'none', stroke: ARROW_COLOR, 'stroke-width': 15,
      'stroke-linecap': 'round', 'stroke-linejoin': 'round'
    }));
    g.appendChild(svg('polygon', {
      points: [tip.x, tip.y, base.x - uy * halfW, base.y + ux * halfW, base.x + uy * halfW, base.y - ux * halfW].join(' '),
      fill: ARROW_COLOR
    }));
    el.arrows.appendChild(g);
  }

  function drawCross(sq) {
    var c = center(sq), s = 18;
    var g = svg('g', { opacity: '0.72', stroke: ARROW_COLOR, 'stroke-width': 10, 'stroke-linecap': 'round' });
    g.appendChild(svg('line', { x1: c.x - s, y1: c.y - s, x2: c.x + s, y2: c.y + s }));
    g.appendChild(svg('line', { x1: c.x - s, y1: c.y + s, x2: c.x + s, y2: c.y - s }));
    el.arrows.appendChild(g);
  }

  // One arrow along every square the piece landed on, and an × on each piece it took.
  function renderArrows() {
    while (el.arrows.firstChild) el.arrows.removeChild(el.arrows.firstChild);
    var rec = lastRecord();
    if (!settings.showLast || !rec) return;
    drawArrow(rec.m.path.map(center));
    rec.m.caps.forEach(drawCross);
  }

  // ---- Captured pieces beside the board.

  function renderTrays() {
    var taken = {}; taken[BLACK] = []; taken[RED] = []; // pieces captured BY each side
    pos.stack.forEach(function (rec) {
      rec.capped.forEach(function (p) { taken[3 - (p & 3)].push(p); });
    });
    var bottom = flipped() ? RED : BLACK;
    fillTray(el.trayBottom, taken[bottom]);
    fillTray(el.trayTop, taken[3 - bottom]);
  }

  function fillTray(tray, pieces) {
    tray.innerHTML = '';
    pieces.sort(function (a, b) { return (b & KING) - (a & KING); }); // kings first
    var prev = 0;
    pieces.forEach(function (p) {
      var img = document.createElement('img');
      img.src = 'pieces/' + ((p & 3) === BLACK ? 'b' : 'r') + ((p & KING) ? 'K' : 'M') + '.svg';
      img.alt = '';
      if (prev && (prev & KING) !== (p & KING)) img.className = 'gap'; // small gap between kinds
      tray.appendChild(img);
      prev = p;
    });
  }

  function whoLost(loser) {
    if (game.mode !== 'cpu') return NAMES[loser] + (over.kind === 'nopieces' ? ' has no pieces left' : " can't move");
    var you = loser === game.human;
    if (over.kind === 'nopieces') return (you ? 'You have' : 'The computer has') + ' no pieces left';
    return (you ? 'You' : 'The computer') + " can't move";
  }

  function renderStatus() {
    if (!game) return;
    var text, sub, dot = pos.turn, label = null;
    if (over) {
      if (over.winner) {
        dot = over.winner;
        if (game.mode === 'cpu') text = over.winner === game.human ? 'You win' : 'Computer wins';
        else text = NAMES[over.winner] + ' wins';
        sub = whoLost(3 - over.winner);
      } else {
        dot = null;
        text = 'Draw';
        sub = DRAW_REASONS[over.kind];
      }
    } else {
      if (game.mode === 'cpu') {
        if (pos.turn !== game.human) text = game.moves.length === 0 ? 'Computer goes first…' : 'Computer is thinking…';
        else text = 'Your turn';
        sub = 'You are ' + NAMES[game.human] + ' · ' + LEVEL_NAMES[game.level];
      } else {
        text = NAMES[pos.turn] + (game.moves.length === 0 ? ' goes first' : "'s turn");
        sub = '2 Players';
      }
      if (!thinking && (game.mode === '2p' || pos.turn === game.human) &&
          legal().length && legal()[0].caps.length) label = 'jump';
    }
    setStatusText(text, label);
    el.statusSub.textContent = sub;
    el.statusDot.className = 'dot' + (dot === BLACK ? ' black' : dot === RED ? ' red' : '') +
      (thinking ? ' thinking' : '');
    el.statusDot.style.visibility = dot === null ? 'hidden' : '';
    el.undo.disabled = busy || game.undoCount === 0;
    el.last.classList.toggle('on', settings.showLast);
    el.last.setAttribute('aria-pressed', String(settings.showLast));
    el.again.classList.toggle('hidden', !over);
  }

  // Status line with an optional colored label: "Your turn · Must jump!".
  function setStatusText(text, label) {
    el.statusText.textContent = '';
    function span(t, cls) {
      var s = document.createElement('span');
      if (cls) s.className = cls;
      s.textContent = t;
      el.statusText.appendChild(s);
    }
    span(text);
    if (label === 'jump') { span(' · '); span('Must jump!', 'label-jump'); }
  }

  function renderBoard() {
    renderPieces();
    renderMarks();
    renderDots();
  }

  function renderAll() {
    renderBoard();
    renderArrows();
    renderTrays();
    renderStatus();
  }

  // Move node (already drawn on the last of squares) through each of squares in turn.
  function slide(node, squares, perHop, done) {
    if (!node || !node.animate || squares.length < 2) { done(); return; }
    var end = viewOf(squares[squares.length - 1]);
    var frames = squares.map(function (sq) {
      var v = viewOf(sq);
      return { transform: 'translate(' + (v.col - end.col) * 100 + '%, ' + (v.row - end.row) * 100 + '%)' };
    });
    var anim = node.animate(frames, { duration: perHop * (squares.length - 1), easing: squares.length > 2 ? 'linear' : 'ease-out' });
    var finished = false;
    anim.onfinish = anim.oncancel = function () { if (!finished) { finished = true; done(); } };
  }

  // Slide the moved piece along its path from index start; each jumped piece
  // fades as the mover passes it. prevBoard: the board before the move.
  function animateMove(m, start, prevBoard, perHop, done) {
    var to = m.path[m.path.length - 1], node = pieceEls[to];
    if (node && m.crown) node.className = 'piece ' + pieceClass(prevBoard[m.path[0]]); // crowned on arrival
    var hops = m.path.length - 1 - start;
    for (var i = start; i < m.caps.length; i++) {
      var ghost = document.createElement('div');
      ghost.className = 'piece ' + pieceClass(prevBoard[m.caps[i]]);
      place(ghost, m.caps[i]);
      el.pieces.appendChild(ghost);
      if (ghost.animate) {
        var t = (i - start + 0.5) / hops; // fraction of the slide when the mover passes it
        ghost.animate([{ opacity: 1 }, { opacity: 1, offset: t }, { opacity: 0 }],
          { duration: perHop * hops, fill: 'forwards' });
      }
    }
    slide(node, m.path.slice(start), perHop, done);
  }

  // ---------- Selecting and moving pieces (tap or drag) ----------

  var press = null; // { id, sq, x, y, mode: 'piece' | 'target' | 'none', dragging, wasSelected }
  var dropMarks = []; // white borders where a dragged piece would land

  function select(sq) {
    selected = sq;
    partial = null;
    renderBoard();
  }

  // Also cancels a multi-jump that isn't finished.
  function deselect() {
    if (selected < 0) return;
    clearSelection();
    renderBoard();
  }

  function dragSquare(e) {
    var size = el.board.getBoundingClientRect().width / 8;
    return squareAt(e.clientX, e.clientY - size * DRAG_LIFT);
  }

  function moveDragPiece(e) {
    var rect = el.board.getBoundingClientRect(), size = rect.width / 8;
    var w = size * 1.2;
    el.drag.style.left = (e.clientX - rect.left - w / 2) + 'px';
    el.drag.style.top = (e.clientY - rect.top - size * DRAG_LIFT - w / 2) + 'px';
    var sq = dragSquare(e);
    var t = sq >= 0 && sq !== press.sq ? stepTo(sq) : null;
    clearDropMarks();
    if (!t) return;
    dropMarks.push(addMark('drop', sq));
    // Over the end of a multi-jump: also mark the squares it lands on along the way.
    if (t.move) {
      var path = t.move.path;
      for (var i = prefix().length; i < path.length - 1; i++) dropMarks.push(addMark('drop', path[i]));
    }
  }

  function clearDropMarks() {
    dropMarks.forEach(function (m) { if (m.parentNode) m.parentNode.removeChild(m); });
    dropMarks = [];
  }

  function startDrag(e) {
    press.dragging = true;
    var src = pieceEls[press.sq];
    el.drag.className = 'piece ' + (src ? src.className.replace(/\bpiece\b/, '').trim() : '');
    if (src) src.classList.add('lifted');
    moveDragPiece(e);
  }

  function endDrag() {
    el.drag.className = 'piece hidden';
    clearDropMarks();
    var src = press && pieceEls[press.sq];
    if (src) src.classList.remove('lifted');
  }

  // Whether sq shows one of the moving side's pieces (not one already jumped).
  function ownPieceAt(sq) {
    var node = pieceEls[sq];
    if (!node || node.classList.contains('taken')) return false;
    var p = sq === shownSquare() ? pos.board[selected] : pos.board[sq];
    return !!p && (p & 3) === pos.turn;
  }

  el.board.addEventListener('pointerdown', function (e) {
    if (!humanCanMove() || press) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    var sq = squareAt(e.clientX, e.clientY);
    if (sq < 0) return;
    e.preventDefault();
    try { el.board.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    press = { id: e.pointerId, sq: sq, x: e.clientX, y: e.clientY, mode: 'none', dragging: false };
    if (selected >= 0 && stepTo(sq)) {
      press.mode = 'target';
    } else if (selected >= 0 && sq === shownSquare()) {
      press.mode = 'piece';
      press.wasSelected = true;
    } else if (ownPieceAt(sq)) {
      press.mode = 'piece';
      press.wasSelected = false;
      select(sq);
    }
  });

  el.board.addEventListener('pointermove', function (e) {
    if (!press || press.id !== e.pointerId || press.mode !== 'piece') return;
    if (!press.dragging) {
      if (Math.hypot(e.clientX - press.x, e.clientY - press.y) < 6) return;
      startDrag(e);
    } else {
      moveDragPiece(e);
    }
  });

  el.board.addEventListener('pointerup', function (e) {
    if (!press || press.id !== e.pointerId) return;
    var p = press;
    if (p.dragging) {
      var to = dragSquare(e);
      endDrag();
      press = null;
      if (to >= 0 && to !== p.sq && stepTo(to)) attemptStep(to, false);
      else deselect(); // dropped off the board or on an invalid square: cancel
      return;
    }
    press = null;
    if (p.mode === 'target') attemptStep(p.sq, true);
    else if (p.mode === 'piece') { if (p.wasSelected) deselect(); }
    else deselect();
  });

  el.board.addEventListener('pointercancel', function (e) {
    if (!press || press.id !== e.pointerId) return;
    endDrag();
    press = null;
  });

  // Tapping anywhere off the board cancels a selected move.
  el.game.addEventListener('pointerdown', function (e) {
    if (press || squareAt(e.clientX, e.clientY) >= 0) return;
    deselect();
  });

  // Stop iOS from treating a long press on the board as a text/selection gesture.
  el.board.addEventListener('touchstart', function (e) { e.preventDefault(); }, { passive: false });

  // ---------- Computer opponent ----------

  var worker = null; // Worker, null (not started yet) or false (unavailable)
  var workerJob = null;
  var jobSeq = 0;

  function getWorker() {
    if (worker === false) return null;
    if (worker) return worker;
    try {
      worker = new Worker('engine.js');
    } catch (e) {
      worker = false;
      return null;
    }
    worker.onmessage = function (e) {
      if (workerJob && e.data && e.data.id === workerJob.id) {
        var cb = workerJob.cb;
        workerJob = null;
        cb(e.data.move);
      }
    };
    worker.onerror = function () {
      // Fall back to thinking on the main thread.
      try { worker.terminate(); } catch (e) { /* ignore */ }
      worker = false;
      if (workerJob) {
        var job = workerJob;
        workerJob = null;
        askComputer(job.moves, job.level, job.cb);
      }
    };
    return worker;
  }

  function askComputer(moves, level, cb) {
    var w = getWorker();
    if (w) {
      workerJob = { id: ++jobSeq, moves: moves, level: level, cb: cb };
      w.postMessage({ id: workerJob.id, moves: moves, level: level });
    } else {
      setTimeout(function () { cb(C.chooseMove(moves, level)); }, 30);
    }
  }

  function maybeComputerTurn() {
    if (!game || resumePending || over || busy || game.mode !== 'cpu' || pos.turn === game.human) return;
    busy = true;
    thinking = true;
    renderStatus();
    var token = gameToken, started = Date.now();
    askComputer(game.moves.slice(), game.level, function (text) {
      if (token !== gameToken) return;
      var wait = Math.max(0, MIN_THINK_MS - (Date.now() - started));
      setTimeout(function () {
        if (token !== gameToken) return;
        thinking = false;
        busy = false;
        var m = text && pos.findText(text);
        if (m) commit(m, true, 0);
        else renderAll();
      }, wait);
    });
  }

  function cancelComputer() {
    if (workerJob && worker) {
      // Stop a long think right away; a fresh worker starts on the next turn.
      try { worker.terminate(); } catch (e) { /* ignore */ }
      worker = null;
    }
    workerJob = null;
    thinking = false;
  }

  // ---------- Screens and buttons ----------

  function showScreen(name) {
    el.home.classList.toggle('hidden', name !== 'home');
    el.game.classList.toggle('hidden', name !== 'game');
    if (name === 'home') refreshHome();
  }

  function refreshHome() {
    setSeg('seg-level', settings.level);
    setSeg('seg-color', String(settings.human));
  }

  function setSeg(id, value) {
    var buttons = $(id).querySelectorAll('button');
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].classList.toggle('active', buttons[i].getAttribute('data-value') === value);
    }
  }

  function bindSeg(id, onPick) {
    $(id).addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      onPick(b.getAttribute('data-value'));
      store(SETTINGS_KEY, settings);
      refreshHome();
    });
  }

  bindSeg('seg-level', function (v) { settings.level = v; });
  bindSeg('seg-color', function (v) { settings.human = Number(v) === RED ? RED : BLACK; });

  $('btn-2p').addEventListener('click', function () { newGame('2p'); });
  $('btn-cpu').addEventListener('click', function () { newGame('cpu'); });

  el.undo.addEventListener('click', undo);

  el.last.addEventListener('click', function () {
    settings.showLast = !settings.showLast;
    store(SETTINGS_KEY, settings);
    renderMarks();
    renderArrows();
    renderStatus();
  });

  el.again.addEventListener('click', function () {
    if (!game) return;
    startGame({ mode: game.mode, level: game.level, human: game.human, moves: [], undoCount: 0 });
  });

  el.quit.addEventListener('click', function () {
    if (!game) return;
    if (over || game.moves.length === 0) goHome(); // nothing to lose
    else el.modal.classList.remove('hidden');
  });
  el.modalCancel.addEventListener('click', function () { el.modal.classList.add('hidden'); });
  el.modalOk.addEventListener('click', function () {
    el.modal.classList.add('hidden');
    goHome();
  });

  // Resume dialog (shown at start-up when a game was left unfinished).
  $('resume-ok').addEventListener('click', function () {
    $('resume').classList.add('hidden');
    resumePending = false;
    renderAll();
    maybeComputerTurn();
  });
  $('resume-new').addEventListener('click', goHome);

  // Block pinch-zoom on iOS.
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); });

  // ---------- Start up ----------

  $('version').textContent = 'v' + APP_VERSION;

  if (!restoreGame(load(SAVE_KEY))) { store(SAVE_KEY, null); showScreen('home'); }

  // Offline caching. Skipped on this computer (localhost) so edits show up on a
  // normal reload instead of being hidden behind the cache.
  var isLocal = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    if (isLocal) {
      // Only this game's own service worker (its scope is this folder).
      var ownScope = new URL('./', location.href).href;
      navigator.serviceWorker.getRegistrations().then(function (regs) {
        regs.forEach(function (r) { if (r.scope === ownScope) r.unregister(); });
      }).catch(function () {});
      if (window.caches) {
        caches.keys().then(function (keys) {
          keys.forEach(function (k) { if (k.indexOf('ck-') === 0) caches.delete(k); });
        }).catch(function () {});
      }
    } else {
      navigator.serviceWorker.register('sw.js').catch(function () { /* offline support unavailable */ });
    }
  }
})();
