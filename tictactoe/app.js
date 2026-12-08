(function () {
  'use strict';

  var APP_VERSION = '1.1.0';
  var AI = window.TTTAI;
  var NAMES = { 1: 'X', 2: 'O' };
  var LEVEL_NAMES = { easy: 'Easy', hard: 'Hard' };
  var SAVE_KEY = 'ttt.game.v1';
  var SETTINGS_KEY = 'ttt.settings.v1';
  var THINK_MS = 550; // the computer pauses briefly so its move is easy to follow
  var SVG_NS = 'http://www.w3.org/2000/svg';

  function $(id) { return document.getElementById(id); }

  var el = {
    home: $('home'), game: $('game'), board: $('board'), cells: $('cells'), winLines: $('win-lines'),
    hint: $('hint'), statusMark: $('status-mark'), statusText: $('status-text'), statusSub: $('status-sub'),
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
  if (!LEVEL_NAMES[settings.level]) settings.level = 'hard';
  if (settings.human !== 1 && settings.human !== 2) settings.human = 1;

  // ---------- Game state ----------

  // game = { mode: '2p' | 'cpu', level, human: 1|2, first: 1|2, moves: [cell], undoCount }
  // first = who moves first (chosen at random for each game).
  // undoCount = how many moves the Undo button removes (0 = unavailable).
  var game = null;
  var board = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  var cellEls = [];
  var over = null; // null, or AI.result(): { winner: 0 (draw) | 1 | 2, lines }
  var thinking = false;
  var thinkTimer = null;

  function currentPlayer() { return game.moves.length % 2 === 0 ? game.first : 3 - game.first; }

  function randomFirst() { return Math.random() < 0.5 ? 1 : 2; }

  function humanCanMove() {
    return !!game && !over && !thinking && !resumePending && (game.mode === '2p' || currentPlayer() === game.human);
  }

  // True while the Resume dialog is up: the restored game waits, computer included.
  var resumePending = false;

  function saveGame() { store(SAVE_KEY, game); }

  function resetBoard() {
    board = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    over = null;
    cancelComputer();
    endPress();
    for (var i = 0; i < 9; i++) cellEls[i].innerHTML = '';
    clearWin();
  }

  function startGame(g) {
    resumePending = false;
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
    game = {
      mode: saved.mode,
      level: LEVEL_NAMES[saved.level] ? saved.level : 'hard',
      human: saved.human === 2 ? 2 : 1,
      first: saved.first === 2 ? 2 : 1,
      moves: [],
      undoCount: 0
    };
    resetBoard();
    for (var i = 0; i < saved.moves.length && !over; i++) {
      var cell = saved.moves[i];
      if (typeof cell !== 'number' || cell < 0 || cell > 8 || board[cell]) break;
      var p = currentPlayer();
      board[cell] = p; game.moves.push(cell);
      drawMark(cell, p, false);
      over = AI.result(board);
    }
    var u = saved.undoCount | 0;
    game.undoCount = u >= 0 && u <= 2 && u <= game.moves.length ? u : 0;
    if (over) showWin(false);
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
    endPress();
    game = null;
    store(SAVE_KEY, null);
    showScreen('home');
  }

  // ---------- Moves ----------

  function doMove(cell) {
    if (!game || over || board[cell]) return;
    var p = currentPlayer();
    board[cell] = p; game.moves.push(cell);

    var byHuman = game.mode === '2p' || p === game.human;
    if (byHuman) game.undoCount = 1;
    else if (game.undoCount > 0) game.undoCount = 2; // undo takes back the reply too

    drawMark(cell, p, true);
    over = AI.result(board);
    if (over) showWin(true);
    saveGame();
    updateUI();
    maybeComputerTurn();
  }

  function undo() {
    if (!game || thinking || game.undoCount === 0) return;
    for (var i = 0; i < game.undoCount && game.moves.length; i++) {
      var cell = game.moves.pop();
      board[cell] = 0;
      cellEls[cell].innerHTML = '';
    }
    game.undoCount = 0;
    over = null;
    clearWin();
    saveGame();
    updateUI();
    maybeComputerTurn(); // only matters if the computer is somehow to move
  }

  // ---------- Drawing ----------

  function svg(tag, attrs) {
    var n = document.createElementNS(SVG_NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }

  // An X or O drawn in a 100x100 box. Each stroke has pathLength 1 so CSS can animate it.
  function makeMark(p, extraClass) {
    var s = svg('svg', { viewBox: '0 0 100 100', 'class': 'mark p' + p + (extraClass ? ' ' + extraClass : '') });
    if (p === 1) {
      s.appendChild(svg('path', { 'class': 'stroke', d: 'M12 12L88 88', pathLength: 1 }));
      s.appendChild(svg('path', { 'class': 'stroke', d: 'M88 12L12 88', pathLength: 1 }));
    } else {
      // Starts at the top and runs clockwise, like drawing it by hand.
      s.appendChild(svg('path', { 'class': 'stroke', d: 'M50 10A40 40 0 1 1 49.99 10', pathLength: 1 }));
    }
    return s;
  }

  function drawMark(cell, p, animate) {
    cellEls[cell].innerHTML = '';
    cellEls[cell].appendChild(makeMark(p, animate ? 'new' : ''));
  }

  function cellCenter(i) { return [50 + (i % 3) * 100, 50 + Math.floor(i / 3) * 100]; }

  function showWin(animate) {
    el.winLines.innerHTML = '';
    el.winLines.classList.toggle('static', !animate);
    if (!over || !over.winner) return;
    el.cells.classList.add('over');
    over.lines.forEach(function (l) {
      l.forEach(function (i) {
        var m = cellEls[i].firstChild;
        if (m) m.classList.add('win');
      });
      // Run the line a little past the outer marks.
      var a = cellCenter(l[0]), b = cellCenter(l[2]);
      var dx = (b[0] - a[0]) * 0.2, dy = (b[1] - a[1]) * 0.2;
      el.winLines.appendChild(svg('path', {
        d: 'M' + (a[0] - dx) + ' ' + (a[1] - dy) + 'L' + (b[0] + dx) + ' ' + (b[1] + dy), pathLength: 1
      }));
    });
  }

  function clearWin() {
    el.cells.classList.remove('over');
    el.winLines.innerHTML = '';
  }

  // ---------- Touch: press a square, slide to change it, release to play ----------

  var press = { pointer: null, cell: -1, ghost: null };

  // The empty square under the pointer, -1 for a taken square, or -2 off the board.
  function cellFromEvent(e) {
    var r = el.board.getBoundingClientRect();
    var x = e.clientX - r.left, y = e.clientY - r.top;
    if (x < 0 || y < 0 || x > r.width || y > r.height) return -2;
    var col = Math.min(2, Math.floor(x / (r.width / 3)));
    var row = Math.min(2, Math.floor(y / (r.height / 3)));
    var i = row * 3 + col;
    return board[i] ? -1 : i;
  }

  // Shows a faint mark where the move would go (or nothing).
  function setGhost(cell) {
    if (cell === press.cell) return;
    if (press.ghost && press.ghost.parentNode) press.ghost.parentNode.removeChild(press.ghost);
    press.ghost = null;
    press.cell = cell;
    if (cell < 0 || !game) return;
    press.ghost = makeMark(currentPlayer(), 'ghost');
    cellEls[cell].appendChild(press.ghost);
  }

  function setPressState() {
    var pressed = press.pointer !== null;
    el.board.classList.toggle('pressed', pressed && press.cell >= 0);
    el.board.classList.toggle('cancel', pressed && press.cell < 0);
    if (game && !over) {
      el.hint.textContent = pressed && press.cell < 0
        ? 'Release to cancel'
        : 'Tap a square. Slide off it before releasing to cancel.';
    }
  }

  function endPress() {
    press.pointer = null;
    setGhost(-1);
    setPressState();
  }

  el.board.addEventListener('pointerdown', function (e) {
    if (!humanCanMove() || press.pointer !== null) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    press.pointer = e.pointerId;
    try { el.board.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    press.cell = -3; // force a redraw
    setGhost(cellFromEvent(e));
    setPressState();
  });

  el.board.addEventListener('pointermove', function (e) {
    if (press.pointer === e.pointerId) {
      setGhost(cellFromEvent(e));
      setPressState();
    } else if (press.pointer === null && e.pointerType === 'mouse') {
      setGhost(humanCanMove() ? cellFromEvent(e) : -1); // desktop hover preview
    }
  });

  el.board.addEventListener('pointerup', function (e) {
    if (press.pointer !== e.pointerId) return;
    var cell = cellFromEvent(e);
    endPress();
    if (cell >= 0 && humanCanMove()) doMove(cell);
  });

  el.board.addEventListener('pointercancel', function (e) {
    if (press.pointer === e.pointerId) endPress();
  });

  el.board.addEventListener('pointerleave', function (e) {
    if (press.pointer === null && e.pointerType === 'mouse') setGhost(-1);
  });

  // Stop iOS from treating a long press on the board as a text/selection gesture.
  el.board.addEventListener('touchstart', function (e) { e.preventDefault(); }, { passive: false });

  // ---------- Computer opponent ----------

  function maybeComputerTurn() {
    if (!game || resumePending || over || thinking || game.mode !== 'cpu' || currentPlayer() === game.human) return;
    thinking = true;
    updateUI();
    thinkTimer = setTimeout(function () {
      thinkTimer = null;
      thinking = false;
      doMove(AI.chooseMove(board, currentPlayer(), game.level));
    }, THINK_MS);
  }

  function cancelComputer() {
    if (thinkTimer) clearTimeout(thinkTimer);
    thinkTimer = null;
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
    var p = currentPlayer(), text, mark, sub;
    if (over) {
      mark = over.winner;
      if (over.winner === 0) text = "Cat's game!";
      else if (game.mode === 'cpu') text = over.winner === game.human ? 'You win!' : 'Computer wins';
      else text = NAMES[over.winner] + ' wins!';
    } else {
      mark = p;
      if (game.mode === 'cpu') {
        if (p !== game.human) text = game.moves.length === 0 ? 'Computer goes first…' : 'Computer is thinking…';
        else text = game.moves.length === 0 ? 'You go first' : 'Your turn';
      }
      else text = NAMES[p] + (game.moves.length === 0 ? ' goes first' : "'s turn");
    }
    sub = game.mode === 'cpu' ? 'You are ' + NAMES[game.human] + ' · ' + LEVEL_NAMES[game.level] : '2 Players';

    el.statusText.textContent = text;
    if (over && over.winner === 0) {
      // Separate element so CSS can mirror the cat to face away from the text.
      var cat = document.createElement('span');
      cat.className = 'cat';
      cat.textContent = '🐈';
      el.statusText.appendChild(cat);
    }
    el.statusSub.textContent = sub;
    el.statusMark.className = 'mark-icon' + (mark ? ' p' + mark : '') + (thinking ? ' thinking' : '');
    el.statusMark.style.display = mark ? '' : 'none';
    el.undo.disabled = thinking || game.undoCount === 0;
    el.again.classList.toggle('hidden', !over);
    el.hint.classList.toggle('hidden', !!over);
    setPressState();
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

  // ---------- Start up ----------

  for (var i = 0; i < 9; i++) {
    var c = document.createElement('div');
    c.className = 'cell';
    el.cells.appendChild(c);
    cellEls.push(c);
  }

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
          keys.forEach(function (k) { if (k.indexOf('ttt-') === 0) caches.delete(k); });
        }).catch(function () {});
      }
    } else {
      navigator.serviceWorker.register('sw.js').catch(function () { /* offline support unavailable */ });
    }
  }
})();
