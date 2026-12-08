(function () {
  'use strict';

  var APP_VERSION = '1.1.0';
  var COLS = 7, ROWS = 6;
  var NAMES = { 1: 'Red', 2: 'Yellow' };
  var LEVEL_NAMES = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
  var SAVE_KEY = 'c4.game.v1';
  var SETTINGS_KEY = 'c4.settings.v1';
  var MIN_THINK_MS = 450; // so the computer never answers unnaturally fast

  function $(id) { return document.getElementById(id); }

  var el = {
    home: $('home'), game: $('game'), zone: $('zone'), stage: $('stage'),
    pieces: $('pieces'), rings: $('rings'), hint: $('hint'),
    statusDot: $('status-dot'), statusText: $('status-text'), statusSub: $('status-sub'),
    undo: $('btn-undo'), quit: $('btn-quit'), again: $('btn-again'),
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
  if (settings.human !== 1 && settings.human !== 2) settings.human = 1;

  // ---------- Game state ----------

  // game = { mode: '2p' | 'cpu', level, human: 1|2, first: 1|2, moves: [cols], undoCount }
  // first = which color moves first (chosen at random for each game).
  // undoCount = how many moves the Undo button removes (0 = unavailable).
  var game = null;
  var board, heights, pieceEls;
  var over = null; // null, or { winner: 0 (draw) | 1 | 2, cells: [[c, r], ...] }
  var busy = false; // a piece is falling or the computer is thinking
  var thinking = false;
  var gameToken = 0; // bumped whenever a game ends/changes so stale callbacks bail out

  function currentPlayer() { return game.moves.length % 2 === 0 ? game.first : 3 - game.first; }

  function randomFirst() { return Math.random() < 0.5 ? 1 : 2; }

  function humanCanMove() {
    return game && !over && !busy && !resumePending && (game.mode === '2p' || currentPlayer() === game.human);
  }

  // True while the Resume dialog is up: the restored game waits, computer included.
  var resumePending = false;

  function saveGame() { store(SAVE_KEY, game); }

  function resetBoard() {
    gameToken++;
    board = []; heights = []; pieceEls = [];
    for (var c = 0; c < COLS; c++) {
      board.push([0, 0, 0, 0, 0, 0]);
      pieceEls.push([null, null, null, null, null, null]);
      heights.push(0);
    }
    over = null; busy = false; thinking = false;
    el.pieces.innerHTML = '';
    clearWin();
    aim.hover = makePiece('hover');
    aim.ghost = makePiece('ghost');
    aim.hover.style.display = aim.ghost.style.display = 'none';
    el.pieces.appendChild(aim.ghost);
    el.pieces.appendChild(aim.hover);
    aim.col = -1;
  }

  function startGame(g) {
    resumePending = false;
    cancelComputer();
    game = g;
    resetBoard();
    showScreen('game');
    saveGame();
    updateUI();
    maybeComputerTurn();
  }

  function newGame(mode) {
    startGame({ mode: mode, level: settings.level, human: settings.human, first: randomFirst(), moves: [], undoCount: 0 });
  }

  // Rebuild a saved game (no animations). Returns false if the save is unusable.
  function restoreGame(saved) {
    if (!saved || !Array.isArray(saved.moves)) return false;
    if (saved.mode !== '2p' && saved.mode !== 'cpu') return false;
    cancelComputer();
    game = {
      mode: saved.mode,
      level: LEVEL_NAMES[saved.level] ? saved.level : 'medium',
      human: saved.human === 2 ? 2 : 1,
      first: saved.first === 2 ? 2 : 1,
      moves: [],
      undoCount: 0
    };
    resetBoard();
    for (var i = 0; i < saved.moves.length && !over; i++) {
      var col = saved.moves[i];
      if (typeof col !== 'number' || col < 0 || col >= COLS || heights[col] >= ROWS) break;
      var p = currentPlayer(), r = heights[col];
      board[col][r] = p; heights[col]++; game.moves.push(col);
      addPiece(col, r, p);
      over = findResult(col, r, p);
    }
    var u = saved.undoCount | 0;
    game.undoCount = u >= 0 && u <= 2 && u <= game.moves.length ? u : 0;
    if (over) showWin();
    showScreen('game');
    saveGame();
    updateUI();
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

  // ---------- Moves ----------

  function doMove(col) {
    if (!game || over || heights[col] >= ROWS) return;
    var p = currentPlayer(), r = heights[col];
    board[col][r] = p; heights[col]++; game.moves.push(col);

    var byHuman = game.mode === '2p' || p === game.human;
    if (byHuman) game.undoCount = 1;
    else if (game.undoCount > 0) game.undoCount = 2; // undo takes back the reply too

    var result = findResult(col, r, p);
    saveGame();
    busy = true;
    clearAim();
    updateUI();

    var token = gameToken;
    var piece = addPiece(col, r, p);
    dropAnimation(piece, ROWS - r, function () {
      if (token !== gameToken) return;
      busy = false;
      over = result;
      if (over) showWin();
      updateUI();
      maybeComputerTurn();
    });
  }

  function undo() {
    if (!game || busy || game.undoCount === 0) return;
    for (var i = 0; i < game.undoCount && game.moves.length; i++) {
      var col = game.moves.pop();
      heights[col]--;
      var r = heights[col];
      board[col][r] = 0;
      var pe = pieceEls[col][r];
      if (pe) pe.parentNode.removeChild(pe);
      pieceEls[col][r] = null;
    }
    game.undoCount = 0;
    over = null;
    clearWin();
    saveGame();
    updateUI();
    maybeComputerTurn(); // only matters if the computer is somehow to move
  }

  // All lines of 4+ through the last move (there can be several at once).
  function findResult(col, r, p) {
    var dirs = [[1, 0], [0, 1], [1, 1], [1, -1]], cells = [];
    dirs.forEach(function (d) {
      var line = [[col, r]];
      [1, -1].forEach(function (s) {
        var c = col + d[0] * s, rr = r + d[1] * s;
        while (c >= 0 && c < COLS && rr >= 0 && rr < ROWS && board[c][rr] === p) {
          line.push([c, rr]);
          c += d[0] * s; rr += d[1] * s;
        }
      });
      if (line.length >= 4) cells = cells.concat(line);
    });
    if (cells.length) return { winner: p, cells: cells };
    if (game.moves.length === COLS * ROWS) return { winner: 0, cells: [] };
    return null;
  }

  // ---------- Pieces & animation ----------

  function makePiece(extraClass) {
    var d = document.createElement('div');
    d.className = 'piece' + (extraClass ? ' ' + extraClass : '');
    return d;
  }

  function positionPiece(d, col, visualRow) {
    d.style.left = (col * 100 / 7) + '%';
    d.style.top = (visualRow * 100 / 7) + '%';
  }

  function addPiece(col, r, p) {
    var d = makePiece('p' + p);
    positionPiece(d, col, ROWS - r); // visual row 0 is the aiming row above the board
    el.pieces.insertBefore(d, aim.ghost);
    pieceEls[col][r] = d;
    return d;
  }

  function dropAnimation(d, cellsToFall, done) {
    if (!d.animate) { done(); return; }
    var dist = cellsToFall * 100; // translateY % is relative to the piece's own height
    var bounce = Math.min(14, 4 + cellsToFall * 2);
    var anim = d.animate([
      { transform: 'translateY(-' + dist + '%)', easing: 'cubic-bezier(0.55, 0, 1, 0.45)' },
      { transform: 'translateY(0)', offset: 0.72, easing: 'cubic-bezier(0, 0.55, 0.45, 1)' },
      { transform: 'translateY(-' + bounce + '%)', offset: 0.86, easing: 'cubic-bezier(0.55, 0, 1, 0.45)' },
      { transform: 'translateY(0)' }
    ], { duration: 260 + 85 * Math.sqrt(cellsToFall) * 1.6 });
    var finished = false;
    function finish() { if (!finished) { finished = true; done(); } }
    anim.onfinish = finish;
    anim.oncancel = finish;
  }

  function showWin() {
    if (!over || !over.winner) return;
    el.pieces.classList.add('over');
    var seen = {};
    over.cells.forEach(function (cr) {
      var key = cr[0] + ',' + cr[1];
      if (seen[key]) return; // a piece can be in two winning lines
      seen[key] = true;
      var pe = pieceEls[cr[0]][cr[1]];
      if (pe) pe.classList.add('win');
      // Rings sit in a layer above the board so they can circle the whole piece.
      var ring = document.createElement('div');
      ring.className = 'win-ring';
      positionPiece(ring, cr[0], ROWS - cr[1]);
      el.rings.appendChild(ring);
    });
  }

  function clearWin() {
    el.pieces.classList.remove('over');
    el.rings.innerHTML = '';
    var wins = el.pieces.querySelectorAll('.win');
    for (var i = 0; i < wins.length; i++) wins[i].classList.remove('win');
  }

  // ---------- Aiming (press, drag, release) ----------

  var aim = { col: -1, pointer: null, hover: null, ghost: null };

  // The shaded zone around the board is the touch area: press anywhere in it to
  // aim, and release outside it to cancel.
  function colFromEvent(e) {
    var z = el.zone.getBoundingClientRect();
    if (e.clientX < z.left || e.clientX > z.right || e.clientY < z.top || e.clientY > z.bottom) return -1;
    var s = el.stage.getBoundingClientRect();
    var col = Math.floor((e.clientX - s.left) / (s.width / COLS));
    return Math.max(0, Math.min(COLS - 1, col));
  }

  function setZoneState() {
    var pressed = aim.pointer !== null;
    el.zone.classList.toggle('pressed', pressed && aim.col >= 0);
    el.zone.classList.toggle('cancel', pressed && aim.col < 0);
    if (game && !over) {
      el.hint.textContent = pressed && aim.col < 0
        ? 'Release to cancel'
        : 'Tap or drag in the shaded area. Drag outside it to cancel.';
    }
  }

  function setAim(col) {
    if (col === aim.col) return;
    aim.col = col;
    if (col < 0 || !game) { aim.hover.style.display = aim.ghost.style.display = 'none'; return; }
    var p = 'p' + currentPlayer(), full = heights[col] >= ROWS;
    aim.hover.className = 'piece hover ' + p + (full ? ' blocked' : '');
    positionPiece(aim.hover, col, 0);
    aim.hover.style.display = '';
    if (full) {
      aim.ghost.style.display = 'none';
    } else {
      aim.ghost.className = 'piece ghost ' + p;
      positionPiece(aim.ghost, col, ROWS - heights[col]);
      aim.ghost.style.display = '';
    }
  }

  function clearAim() { if (aim.hover) setAim(-1); }

  el.zone.addEventListener('pointerdown', function (e) {
    if (!humanCanMove() || aim.pointer !== null) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    aim.pointer = e.pointerId;
    try { el.zone.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    aim.col = -2; // force a redraw
    setAim(colFromEvent(e));
    setZoneState();
  });

  el.zone.addEventListener('pointermove', function (e) {
    if (aim.pointer === e.pointerId) {
      setAim(colFromEvent(e));
      setZoneState();
    } else if (aim.pointer === null && e.pointerType === 'mouse') {
      setAim(humanCanMove() ? colFromEvent(e) : -1); // desktop hover preview
    }
  });

  el.zone.addEventListener('pointerup', function (e) {
    if (aim.pointer !== e.pointerId) return;
    aim.pointer = null;
    var col = colFromEvent(e);
    clearAim();
    setZoneState();
    if (col >= 0 && humanCanMove() && heights[col] < ROWS) doMove(col);
    else if (e.pointerType === 'mouse' && humanCanMove()) setAim(col);
  });

  el.zone.addEventListener('pointercancel', function (e) {
    if (aim.pointer !== e.pointerId) return;
    aim.pointer = null;
    clearAim();
    setZoneState();
  });

  el.zone.addEventListener('pointerleave', function (e) {
    if (aim.pointer === null && e.pointerType === 'mouse') clearAim();
  });

  // Stop iOS from treating a long press on the board as a text/selection gesture.
  el.zone.addEventListener('touchstart', function (e) { e.preventDefault(); }, { passive: false });

  // ---------- Computer opponent ----------

  var worker = null; // Worker, null (not started yet) or false (unavailable)
  var workerJob = null;
  var jobSeq = 0;

  function getWorker() {
    if (worker === false) return null;
    if (worker) return worker;
    try {
      worker = new Worker('ai.js');
    } catch (e) {
      worker = false;
      return null;
    }
    worker.onmessage = function (e) {
      if (workerJob && e.data && e.data.id === workerJob.id) {
        var cb = workerJob.cb;
        workerJob = null;
        cb(e.data.col);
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
      setTimeout(function () { cb(C4AI.chooseMove(moves, level)); }, 30);
    }
  }

  function maybeComputerTurn() {
    if (!game || resumePending || over || busy || game.mode !== 'cpu' || currentPlayer() === game.human) return;
    busy = true;
    thinking = true;
    updateUI();
    var token = gameToken, started = Date.now();
    askComputer(game.moves.slice(), game.level, function (col) {
      if (token !== gameToken) return;
      var wait = Math.max(0, MIN_THINK_MS - (Date.now() - started));
      setTimeout(function () {
        if (token !== gameToken) return;
        thinking = false;
        busy = false;
        doMove(col);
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

  // ---------- UI ----------

  function showScreen(name) {
    el.home.classList.toggle('hidden', name !== 'home');
    el.game.classList.toggle('hidden', name !== 'game');
    if (name === 'home') refreshHome();
  }

  function updateUI() {
    if (!game) return;
    var p = currentPlayer(), text, dot, sub = '';
    if (over) {
      dot = over.winner;
      if (over.winner === 0) text = "It's a draw!";
      else if (game.mode === 'cpu') text = over.winner === game.human ? 'You win!' : 'Computer wins';
      else text = NAMES[over.winner] + ' wins!';
    } else {
      dot = p;
      if (game.mode === 'cpu') {
        if (p !== game.human) text = game.moves.length === 0 ? 'Computer goes first…' : 'Computer is thinking…';
        else text = game.moves.length === 0 ? 'You go first' : 'Your turn';
      }
      else text = NAMES[p] + (game.moves.length === 0 ? ' goes first' : "'s turn");
    }
    if (game.mode === 'cpu') sub = 'You are ' + NAMES[game.human] + ' · ' + LEVEL_NAMES[game.level];
    else sub = '2 Players';

    el.statusText.textContent = text;
    el.statusSub.textContent = sub;
    el.statusDot.className = 'dot' + (dot ? ' p' + dot : '') + (thinking ? ' thinking' : '');
    el.statusDot.style.visibility = dot ? '' : 'hidden';
    el.undo.disabled = busy || game.undoCount === 0;
    el.again.classList.toggle('hidden', !over);
    el.hint.classList.toggle('hidden', !!over);
    // Fade the touch zone while it isn't the player's turn.
    el.zone.classList.toggle('idle', !!over || (game.mode === 'cpu' && p !== game.human));
    setZoneState();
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
  bindSeg('seg-color', function (v) { settings.human = Number(v); });

  $('btn-2p').addEventListener('click', function () { newGame('2p'); });
  $('btn-cpu').addEventListener('click', function () { newGame('cpu'); });

  el.undo.addEventListener('click', undo);

  el.again.addEventListener('click', function () {
    if (!game) return;
    startGame({ mode: game.mode, level: game.level, human: game.human, first: randomFirst(), moves: [], undoCount: 0 });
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
    updateUI();
    maybeComputerTurn();
  });
  $('resume-new').addEventListener('click', goHome);

  // Block pinch-zoom on iOS.
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); });

  // ---------- Board drawing ----------

  (function drawHoles() {
    var ns = 'http://www.w3.org/2000/svg';
    var mask = $('hole-mask'), rims = $('hole-rims');
    for (var c = 0; c < COLS; c++) {
      for (var r = 0; r < ROWS; r++) {
        var cx = 50 + c * 100, cy = 50 + r * 100;
        var hole = document.createElementNS(ns, 'circle');
        hole.setAttribute('cx', cx); hole.setAttribute('cy', cy); hole.setAttribute('r', 40);
        mask.appendChild(hole);
        var rim = document.createElementNS(ns, 'circle');
        rim.setAttribute('cx', cx); rim.setAttribute('cy', cy); rim.setAttribute('r', 41);
        rims.appendChild(rim);
      }
    }
  })();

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
          keys.forEach(function (k) { if (k.indexOf('c4-') === 0) caches.delete(k); });
        }).catch(function () {});
      }
    } else {
      navigator.serviceWorker.register('sw.js').catch(function () { /* offline support unavailable */ });
    }
  }
})();
