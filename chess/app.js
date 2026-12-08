(function () {
  'use strict';

  var APP_VERSION = '1.1.0';
  var C = Chess, WHITE = C.WHITE, BLACK = C.BLACK;
  var NAMES = {}; NAMES[WHITE] = 'White'; NAMES[BLACK] = 'Black';
  var LEVEL_NAMES = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
  var SAVE_KEY = 'ch.game.v1';
  var SETTINGS_KEY = 'ch.settings.v1';
  var MIN_THINK_MS = 400;
  var LETTER = ['', 'P', 'N', 'B', 'R', 'Q', 'K'];
  var POINTS = [0, 1, 3, 3, 5, 9, 0];
  var DRAG_LIFT = 0.6; // dragged piece floats this many squares above the finger
  var DRAW_REASONS = {
    stalemate: 'Stalemate',
    repetition: 'Same position three times',
    fifty: '50 moves without a capture or pawn move',
    material: 'Not enough pieces left to checkmate'
  };

  function $(id) { return document.getElementById(id); }

  var el = {
    home: $('home'), game: $('game'), board: $('board'), squares: $('squares'), marks: $('marks'),
    pieces: $('pieces'), dots: $('dots'), arrows: $('arrows'), drag: $('drag'),
    trayTop: $('tray-top'), trayBottom: $('tray-bottom'),
    statusDot: $('status-dot'), statusText: $('status-text'), statusSub: $('status-sub'),
    undo: $('btn-undo'), quit: $('btn-quit'), last: $('btn-last'), again: $('btn-again'),
    modal: $('modal'), modalOk: $('modal-ok'), modalCancel: $('modal-cancel'),
    promo: $('promo'), promoChoices: $('promo-choices'), promoCancel: $('promo-cancel')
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
  if (settings.human !== WHITE && settings.human !== BLACK) settings.human = WHITE;
  if (typeof settings.showLast !== 'boolean') settings.showLast = false;

  // ---------- Game state ----------

  // game = { mode: '2p' | 'cpu', level, human: WHITE | BLACK, moves: [uci], undoCount }
  // undoCount = how many moves the Undo button takes back (0 = unavailable).
  var game = null;
  var pos = null;            // Chess.Position for the current game
  var over = null;           // null, or { kind, winner: WHITE | BLACK | null }
  var busy = false;          // a move is animating or the computer is thinking
  var thinking = false;
  var gameToken = 0;         // bumped whenever the game changes so stale callbacks bail out
  var legalCache = null;
  var selected = -1;         // selected square (0x88), or -1
  var pieceEls = {};         // square -> piece element

  function legal() {
    if (!legalCache) legalCache = pos.legalMoves();
    return legalCache;
  }

  function movesBetween(from, to) {
    return legal().filter(function (m) { return C.mFrom(m) === from && C.mTo(m) === to; });
  }

  function humanCanMove() {
    return game && !over && !busy && !resumePending && (game.mode === '2p' || pos.turn === game.human);
  }

  function flipped() { return !!game && game.mode === 'cpu' && game.human === BLACK; }

  // True while the Resume dialog is up: the restored game waits, computer included.
  var resumePending = false;

  function saveGame() { store(SAVE_KEY, game); }

  function resultOf(status) {
    if (!status) return null;
    // After checkmate it is the loser's turn.
    return { kind: status, winner: status === 'checkmate' ? pos.turn ^ 8 : null };
  }

  function startGame(g) {
    resumePending = false;
    cancelComputer();
    gameToken++;
    game = g;
    pos = new C.Position();
    legalCache = null;
    over = null; busy = false; thinking = false; selected = -1;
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
      human: saved.human === BLACK ? BLACK : WHITE,
      moves: [],
      undoCount: 0
    };
    pos = new C.Position();
    over = null; busy = false; thinking = false; selected = -1;
    for (var i = 0; i < saved.moves.length && !over; i++) {
      if (typeof saved.moves[i] !== 'string' || !pos.playUci(saved.moves[i])) break;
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

  function commit(m, animate) {
    var mover = pos.turn;
    var byHuman = game.mode === '2p' || mover === game.human;
    pos.make(m);
    legalCache = null;
    game.moves.push(C.moveToUci(m));
    if (byHuman) game.undoCount = 1;
    else if (game.undoCount > 0) game.undoCount = 2; // undo takes back the reply too
    var result = resultOf(pos.status());
    selected = -1;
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
    if (animate) animateMove(m, byHuman ? 170 : 260, done);
    else done();
  }

  // Try to move from -> to; asks which piece to promote to when needed.
  function attemptMove(from, to, animate) {
    var ms = movesBetween(from, to);
    if (!ms.length) return;
    if (ms.length === 1) { commit(ms[0], animate); return; }
    askPromotion(pos.turn, function (type) {
      for (var i = 0; i < ms.length; i++) {
        if (C.mPromo(ms[i]) === type) { commit(ms[i], animate); return; }
      }
    });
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
    selected = -1;
    saveGame();
    renderAll();
    maybeComputerTurn();
  }

  // ---------- Promotion dialog ----------

  var promoCallback = null;

  function askPromotion(color, cb) {
    promoCallback = cb;
    var c = color === WHITE ? 'w' : 'b';
    el.promoChoices.innerHTML = '';
    [C.QUEEN, C.ROOK, C.BISHOP, C.KNIGHT].forEach(function (type) {
      var b = document.createElement('button');
      b.type = 'button';
      b.innerHTML = '<img src="pieces/' + c + LETTER[type] + '.svg" alt="">';
      b.addEventListener('click', function () {
        el.promo.classList.add('hidden');
        var cb2 = promoCallback;
        promoCallback = null;
        if (cb2) cb2(type);
      });
      el.promoChoices.appendChild(b);
    });
    el.promo.classList.remove('hidden');
  }

  el.promoCancel.addEventListener('click', function () {
    el.promo.classList.add('hidden');
    promoCallback = null;
    renderAll();
  });

  // ---------- Geometry ----------

  function viewOf(sq) {
    var f = sq & 7, r = sq >> 4;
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
    return r * 16 + f;
  }

  function pieceClass(p) {
    return 'pc-' + ((p & 8) ? 'b' : 'w') + LETTER[p & 7];
  }

  // ---------- Rendering ----------

  function buildSquares() {
    el.squares.innerHTML = '';
    for (var r = 0; r < 8; r++) {
      for (var f = 0; f < 8; f++) {
        var sq = r * 16 + f, d = document.createElement('div');
        d.className = 'sq ' + ((r + f) % 2 === 0 ? 'dark' : 'light');
        place(d, sq);
        var v = viewOf(sq);
        if (v.col === 0) d.innerHTML += '<span class="coord rank">' + (r + 1) + '</span>';
        if (v.row === 7) d.innerHTML += '<span class="coord file">' + 'abcdefgh'[f] + '</span>';
        el.squares.appendChild(d);
      }
    }
  }

  function renderPieces() {
    el.pieces.innerHTML = '';
    pieceEls = {};
    for (var sq = 0; sq < 128; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      var p = pos.board[sq];
      if (!p) continue;
      var d = document.createElement('div');
      d.className = 'piece ' + pieceClass(p);
      place(d, sq);
      el.pieces.appendChild(d);
      pieceEls[sq] = d;
    }
  }

  function lastMove() { return pos.ply > 0 ? pos.uMove[pos.ply - 1] : 0; }

  // The rook's squares when the last move was castling, else null.
  function castleRook(m) {
    if (!(C.mFlags(m) & C.F_CASTLE)) return null;
    var from = C.mFrom(m), to = C.mTo(m);
    return to > from ? { from: from + 3, to: from + 1 } : { from: from - 4, to: from - 1 };
  }

  function epCaptureSquare(m) {
    if (!(C.mFlags(m) & C.F_EP)) return -1;
    return pos.turn === BLACK ? C.mTo(m) - 16 : C.mTo(m) + 16; // the mover was the other side
  }

  function addMark(cls, sq) {
    var d = document.createElement('div');
    d.className = 'mark ' + cls;
    place(d, sq);
    el.marks.appendChild(d);
    return d;
  }

  function renderMarks() {
    el.marks.innerHTML = '';
    var m = lastMove();
    if (settings.showLast && m) {
      addMark('last', C.mFrom(m));
      addMark('last', C.mTo(m));
      var rook = castleRook(m);
      if (rook) { addMark('last', rook.from); addMark('last', rook.to); }
    }
    if (pos.inCheck()) addMark('check', pos.kings[pos.turn >> 3]);
    if (selected >= 0) addMark('selected', selected);
  }

  function renderDots() {
    el.dots.innerHTML = '';
    if (selected < 0) return;
    var seen = {};
    legal().forEach(function (m) {
      if (C.mFrom(m) !== selected || seen[C.mTo(m)]) return;
      seen[C.mTo(m)] = true;
      var d = document.createElement('div');
      d.className = 'dot-mark ' + ((C.mFlags(m) & C.F_CAPTURE) ? 'capture' : 'move');
      place(d, C.mTo(m));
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

  // points: path in board units. dy shifts the whole arrow sideways (castling).
  function drawArrow(points, dy) {
    var pts = points.map(function (p) { return { x: p.x, y: p.y + (dy || 0) }; });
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

  function renderArrows() {
    while (el.arrows.firstChild) el.arrows.removeChild(el.arrows.firstChild);
    var m = lastMove();
    if (!settings.showLast || !m) return;
    var from = C.mFrom(m), to = C.mTo(m), a = center(from), b = center(to);
    var rook = castleRook(m);
    if (rook) {
      // King and rook travel along the same rank: draw them side by side.
      drawArrow([a, b], -17);
      drawArrow([center(rook.from), center(rook.to)], 17);
      return;
    }
    var dx = b.x - a.x, dy = b.y - a.y;
    var isKnight = (pos.board[to] & 7) === C.KNIGHT && Math.abs(dx) !== Math.abs(dy) &&
      Math.abs(dx) > 0 && Math.abs(dy) > 0;
    if (isKnight) {
      // Two squares along the long side, then one square across.
      var corner = Math.abs(dx) > Math.abs(dy) ? { x: b.x, y: a.y } : { x: a.x, y: b.y };
      drawArrow([a, corner, b]);
    } else {
      drawArrow([a, b]);
    }
    var ep = epCaptureSquare(m);
    if (ep >= 0) drawCross(ep);
  }

  // ---- Captured pieces beside the board.

  function renderTrays() {
    var taken = {}; taken[WHITE] = []; taken[BLACK] = []; // pieces captured BY each side
    for (var i = 0; i < pos.ply; i++) {
      var cap = pos.uCap[i];
      if (cap) taken[(cap & 8) ^ 8].push(cap);
    }
    var bottom = flipped() ? BLACK : WHITE;
    fillTray(el.trayBottom, taken[bottom]);
    fillTray(el.trayTop, taken[bottom ^ 8]);
  }

  function fillTray(tray, pieces) {
    tray.innerHTML = '';
    pieces.sort(function (a, b) { return POINTS[b & 7] - POINTS[a & 7] || (b & 7) - (a & 7); });
    var prev = 0;
    pieces.forEach(function (p) {
      var img = document.createElement('img');
      img.src = 'pieces/' + ((p & 8) ? 'b' : 'w') + LETTER[p & 7] + '.svg';
      img.alt = '';
      if (prev && (prev & 7) !== (p & 7)) img.className = 'gap'; // small gap between kinds
      tray.appendChild(img);
      prev = p;
    });
  }

  function renderStatus() {
    if (!game) return;
    var text, sub, dot = pos.turn, label = null;
    if (over) {
      if (over.kind === 'checkmate') {
        dot = over.winner;
        label = 'mate';
        if (game.mode === 'cpu') text = over.winner === game.human ? 'You win' : 'Computer wins';
        else text = NAMES[over.winner] + ' wins';
        sub = game.mode === 'cpu' ? 'You are ' + NAMES[game.human] + ' · ' + LEVEL_NAMES[game.level] : '2 Players';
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
      if (pos.inCheck() && !thinking) label = 'check';
    }
    setStatusText(text, label);
    el.statusSub.textContent = sub;
    el.statusDot.className = 'dot' + (dot === WHITE ? ' white' : dot === BLACK ? ' black' : '') +
      (thinking ? ' thinking' : '');
    el.statusDot.style.visibility = dot === null ? 'hidden' : '';
    el.undo.disabled = busy || game.undoCount === 0;
    el.last.classList.toggle('on', settings.showLast);
    el.last.setAttribute('aria-pressed', String(settings.showLast));
    el.again.classList.toggle('hidden', !over);
  }

  // Status line with an optional colored label: "Checkmate! You win" or
  // "Your turn · Check!" (only the label is colored).
  function setStatusText(text, label) {
    el.statusText.textContent = '';
    function span(t, cls) {
      var s = document.createElement('span');
      if (cls) s.className = cls;
      s.textContent = t;
      el.statusText.appendChild(s);
    }
    if (label === 'mate') span('Checkmate! ', 'label-mate');
    span(text);
    if (label === 'check') { span(' · '); span('Check!', 'label-check'); }
  }

  function renderAll() {
    renderPieces();
    renderMarks();
    renderDots();
    renderArrows();
    renderTrays();
    renderStatus();
  }

  // Slide the moved piece (and the rook when castling) from its old square.
  function animateMove(m, duration, done) {
    var parts = [{ from: C.mFrom(m), to: C.mTo(m) }];
    var rook = castleRook(m);
    if (rook) parts.push(rook);
    var remaining = parts.length, finished = false;
    function one() { if (--remaining === 0 && !finished) { finished = true; done(); } }
    parts.forEach(function (pt) {
      var node = pieceEls[pt.to];
      if (!node || !node.animate) { one(); return; }
      var a = viewOf(pt.from), b = viewOf(pt.to);
      var anim = node.animate([
        { transform: 'translate(' + (a.col - b.col) * 100 + '%, ' + (a.row - b.row) * 100 + '%)' },
        { transform: 'translate(0, 0)' }
      ], { duration: duration, easing: 'ease-out' });
      anim.onfinish = one;
      anim.oncancel = one;
    });
  }

  // ---------- Selecting and moving pieces (tap or drag) ----------

  var press = null; // { id, sq, x, y, mode: 'piece' | 'target' | 'none', dragging, wasSelected }
  var dropMark = null;

  function select(sq) {
    selected = sq;
    renderMarks();
    renderDots();
  }

  function deselect() {
    if (selected < 0) return;
    selected = -1;
    renderMarks();
    renderDots();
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
    var ok = sq >= 0 && sq !== press.sq && movesBetween(press.sq, sq).length > 0;
    if (dropMark) { dropMark.parentNode.removeChild(dropMark); dropMark = null; }
    if (ok) dropMark = addMark('drop', sq);
  }

  function startDrag(e) {
    press.dragging = true;
    el.drag.className = 'piece ' + pieceClass(pos.board[press.sq]);
    var src = pieceEls[press.sq];
    if (src) src.classList.add('lifted');
    moveDragPiece(e);
  }

  function endDrag() {
    el.drag.className = 'piece hidden';
    if (dropMark) { dropMark.parentNode.removeChild(dropMark); dropMark = null; }
    var src = press && pieceEls[press.sq];
    if (src) src.classList.remove('lifted');
  }

  el.board.addEventListener('pointerdown', function (e) {
    if (!humanCanMove() || press) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    var sq = squareAt(e.clientX, e.clientY);
    if (sq < 0) return;
    e.preventDefault();
    try { el.board.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    press = { id: e.pointerId, sq: sq, x: e.clientX, y: e.clientY, mode: 'none', dragging: false };
    var p = pos.board[sq];
    if (selected >= 0 && movesBetween(selected, sq).length) {
      press.mode = 'target';
    } else if (p && (p & 8) === pos.turn) {
      press.mode = 'piece';
      press.wasSelected = selected === sq;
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
      if (to >= 0 && to !== p.sq && movesBetween(p.sq, to).length) attemptMove(p.sq, to, false);
      else deselect(); // dropped off the board or on an invalid square: cancel
      return;
    }
    press = null;
    if (p.mode === 'target') attemptMove(selected, p.sq, true);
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
    askComputer(game.moves.slice(), game.level, function (uci) {
      if (token !== gameToken) return;
      var wait = Math.max(0, MIN_THINK_MS - (Date.now() - started));
      setTimeout(function () {
        if (token !== gameToken) return;
        thinking = false;
        busy = false;
        var m = uci && pos.findUci(uci);
        if (m) commit(m, true);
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
  bindSeg('seg-color', function (v) { settings.human = Number(v) === BLACK ? BLACK : WHITE; });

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
          keys.forEach(function (k) { if (k.indexOf('ch-') === 0) caches.delete(k); });
        }).catch(function () {});
      }
    } else {
      navigator.serviceWorker.register('sw.js').catch(function () { /* offline support unavailable */ });
    }
  }
})();
