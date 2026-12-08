(function () {
  'use strict';

  var APP_VERSION = '1.0.0';
  var M = Mancala, P1 = M.P1, P2 = M.P2;
  var NAMES = {}; NAMES[P1] = 'Blue'; NAMES[P2] = 'Orange';
  var LEVEL_NAMES = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
  var SAVE_KEY = 'mc.game.v1';
  var SETTINGS_KEY = 'mc.settings.v1';
  var MIN_THINK_MS = 500;
  var STEP_MS = 240;       // between stones while sowing
  // Bead colors. Each pit starts with one color: from each player's own left,
  // red, orange, yellow, green, blue, purple (the order the stones go round).
  var BEAD_COLORS = ['#e53935', '#fb8c00', '#fdd835', '#43a047', '#1e88e5', '#8e24aa'];

  function $(id) { return document.getElementById(id); }

  var el = {
    home: $('home'), game: $('game'), board: $('board'),
    countsTop: $('counts-top'), countsBottom: $('counts-bottom'),
    statusDot: $('status-dot'), statusText: $('status-text'), statusSub: $('status-sub'),
    undo: $('btn-undo'), quit: $('btn-quit'), last: $('btn-last'), again: $('btn-again'),
    modal: $('modal'), modalOk: $('modal-ok'), modalCancel: $('modal-cancel'), rules: $('rules')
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

  function validStones(n) { return n === 3 || n === 4 || n === 5; }

  var settings = load(SETTINGS_KEY) || {};
  if (!LEVEL_NAMES[settings.level]) settings.level = 'medium';
  if (!validStones(settings.stones)) settings.stones = 4;
  if (typeof settings.showLast !== 'boolean') settings.showLast = false;

  // ---------- Game state ----------

  // game = { mode: '2p' | 'cpu', level, stones, first: P1 | P2, moves: [pits], undoCount }
  // Against the computer you are always Blue (P1). first = who moved first
  // (chosen at random for each game). undoCount = how many moves the Undo
  // button takes back (0 = unavailable).
  var game = null;
  var pos = null;            // Mancala.Position for the current game
  var over = null;           // null, or { winner: P1 | P2 | 0 }
  var busy = false;          // stones are moving or the computer is thinking
  var thinking = false;
  var gameToken = 0;         // bumped whenever the game changes so stale callbacks bail out
  var resumePending = false; // the Resume dialog is up: the restored game waits, computer included
  var preview = -1;          // pit being pressed (shows where its stones would go), or -1
  var cells = [], holes = [], counts = [], arrows = null;

  function humanCanMove() {
    return game && !over && !busy && !resumePending && (game.mode === '2p' || pos.turn === P1);
  }

  function randomFirst() { return Math.random() < 0.5 ? P1 : P2; }

  function saveGame() { store(SAVE_KEY, game); }

  function resultOf() { return pos.over ? { winner: pos.winner() } : null; }

  function startGame(g) {
    resumePending = false;
    cancelComputer();
    gameToken++;
    game = g;
    pos = new M.Position(g.stones, g.first);
    over = null; busy = false; thinking = false; preview = -1;
    showScreen('game');
    saveGame();
    renderAll();
    maybeComputerTurn();
  }

  function newGame(mode) {
    startGame({ mode: mode, level: settings.level, stones: settings.stones, first: randomFirst(), moves: [], undoCount: 0 });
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
      stones: validStones(saved.stones) ? saved.stones : 4,
      first: saved.first === P2 ? P2 : P1,
      moves: [],
      undoCount: 0
    };
    pos = new M.Position(game.stones, game.first);
    over = null; busy = false; thinking = false; preview = -1;
    for (var i = 0; i < saved.moves.length && !pos.over; i++) {
      if (!pos.play(saved.moves[i])) break;
      game.moves.push(saved.moves[i]);
    }
    over = resultOf();
    var u = saved.undoCount | 0;
    game.undoCount = u >= 0 && u <= game.moves.length ? u : 0;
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

  function commit(pit) {
    var byHuman = game.mode === '2p' || pos.turn === P1;
    pos.make(pit);
    game.moves.push(pit);
    if (byHuman) game.undoCount = 1;
    else if (game.undoCount > 0) game.undoCount++; // undo takes back the computer's goes too
    preview = -1;
    saveGame();

    busy = true;
    el.undo.disabled = true;
    renderMarks();
    var token = gameToken;
    playFrames(framesForLast(), token, function () {
      busy = false;
      over = resultOf();
      renderAll();
      maybeComputerTurn();
    });
  }

  function undo() {
    if (!game || busy || game.undoCount === 0) return;
    for (var i = 0; i < game.undoCount && game.moves.length; i++) {
      pos.unmake();
      game.moves.pop();
    }
    game.undoCount = 0;
    over = null;
    preview = -1;
    saveGame();
    renderAll();
    maybeComputerTurn();
  }

  // ---------- Board layout ----------

  // Which column (0-7) and row (0 top, 1 bottom) each place is drawn in.
  function cellOf(i) {
    if (i === 13) return { col: 0, row: 0 };
    if (i === 6) return { col: 7, row: 0 };
    if (i < 6) return { col: i + 1, row: 1 };
    return { col: 13 - i, row: 0 };
  }

  // The pit under a point, or -1 (stores and off the board).
  function pitAt(x, y) {
    var rect = el.board.getBoundingClientRect();
    var col = Math.floor((x - rect.left) / rect.width * 8);
    var row = Math.floor((y - rect.top) / rect.height * 2);
    if (col < 1 || col > 6 || row < 0 || row > 1) return -1;
    return row === 1 ? col - 1 : 13 - col;
  }

  // Where stones sit in a hole: a fixed list of spots for each shape, nearest
  // the middle first, so a stone dropped in appears and the rest stay put.
  // aspect = the hole's height / width; sizes are fractions of the width.
  function makeSpots(aspect, d) {
    var r = d / 2, a = 0.5 - 0.05 - r, b = aspect / 2 - 0.05 - r;
    var dx = d * 0.95, dy = d * 0.85, out = [];
    for (var row = -40; row <= 40; row++) {
      var y = row * dy;
      if (Math.abs(y) > b) continue;
      var off = (row & 1) ? dx / 2 : 0;
      for (var c = -10; c <= 10; c++) {
        var x = c * dx + off;
        if ((x * x) / (a * a) + (y * y) / (b * b) <= 1.0001) out.push({ x: x, y: y });
      }
    }
    // A little fixed wobble so the stones don't look machine-stacked.
    out.forEach(function (p, k) {
      p.x += (((k * 37) % 7) - 3) * d * 0.03;
      p.y += (((k * 53) % 7) - 3) * d * 0.03;
      p.dist = Math.hypot(p.x, p.y * 0.75);
    });
    out.sort(function (p, q) { return p.dist - q.dist; });
    return out.map(function (p) {
      return {
        left: ((0.5 + p.x - r) * 100) + '%',
        top: (((aspect / 2 + p.y - r) / aspect) * 100) + '%',
        w: (d * 100) + '%',
        h: ((d / aspect) * 100) + '%'
      };
    });
  }

  // Hole proportions follow the CSS: cell 1/8 of the board wide, a pit half the
  // board's height (0.6 x width), less the hole's insets.
  var PIT_SPOTS = makeSpots((0.6 * 0.5 * 8 * 0.86) / 0.82, 0.3);
  var STORE_SPOTS = makeSpots((0.6 * 8 * 0.92) / 0.82, 0.3);

  function buildBoard() {
    if (cells.length) return;
    el.countsTop.innerHTML = '';
    el.countsBottom.innerHTML = '';
    for (var i = 0; i < 14; i++) {
      var c = cellOf(i), isStore = !M.isPit(i);
      var cell = document.createElement('div');
      cell.className = 'cell' + (isStore ? ' store s' + M.sideOf(i) : '');
      cell.style.left = (c.col * 12.5) + '%';
      cell.style.top = (c.row * 50) + '%';
      var hole = document.createElement('div');
      hole.className = 'hole';
      cell.appendChild(hole);
      el.board.appendChild(cell);
      cells.push(cell);
      holes.push(hole);

      // Each player's numbers are on their own edge of the board.
      var count = document.createElement('div');
      count.className = 'count' + (isStore ? ' store' : '');
      count.style.left = (c.col * 12.5) + '%';
      var text = count;
      if (isStore) { text = document.createElement('span'); count.appendChild(text); }
      (M.sideOf(i) === P1 ? el.countsBottom : el.countsTop).appendChild(count);
      counts.push(text);
    }
    // Last-move arrow, over the pits (800 x 480 units, 100 per column).
    arrows = svg('svg', { id: 'arrows', viewBox: '0 0 800 480', 'aria-hidden': 'true' });
    el.board.appendChild(arrows);
  }

  // ---------- Rendering ----------

  // beads: the stones to show, a list of colors for each place (the real
  // board, or a step of a move being animated); pop: the place whose newest
  // stone was just dropped in.
  function renderStones(beads, pop) {
    for (var i = 0; i < 14; i++) {
      var hole = holes[i], n = beads[i].length, spots = M.isPit(i) ? PIT_SPOTS : STORE_SPOTS;
      hole.innerHTML = '';
      for (var k = 0; k < n; k++) {
        // Past the last spot, pile stones on top of the others, slightly offset.
        var s = spots[k % spots.length], layer = Math.floor(k / spots.length);
        var st = document.createElement('div');
        st.className = 'stone' + (pop === i && k === n - 1 ? ' pop' : '');
        st.style.left = layer ? 'calc(' + s.left + ' + ' + (layer * 6) + '%)' : s.left;
        st.style.top = layer ? 'calc(' + s.top + ' - ' + (layer * 2) + '%)' : s.top;
        st.style.width = s.w;
        st.style.height = s.h;
        st.style.backgroundColor = BEAD_COLORS[beads[i][k]];
        hole.appendChild(st);
      }
      counts[i].textContent = String(n);
    }
  }

  // Highlights: classes on each place. extra: { index: class } for a step of a move.
  function renderMarks(extra) {
    var cls = [];
    for (var i = 0; i < 14; i++) cls.push([]);
    var rec = pos.lastRecord();
    if (!busy) {
      if (settings.showLast && rec) { cls[rec.pit].push('last'); cls[rec.last].push('last'); }
      if (humanCanMove()) {
        if (preview >= 0) {
          // Where the pressed pit's stones would go: try the move and take it back.
          var r = pos.make(preview);
          pos.unmake();
          r.drops.forEach(function (d) { if (cls[d].indexOf('gets') < 0) cls[d].push('gets'); });
          cls[preview].push('selected');
          cls[r.last].push('land');
        } else {
          pos.legalMoves().forEach(function (p) { cls[p].push('playable'); });
        }
      }
    }
    renderArrow(!busy && settings.showLast ? rec : null);
    if (extra) for (var k in extra) cls[k].push(extra[k]);
    for (var j = 0; j < 14; j++) {
      cells[j].className = 'cell' + (M.isPit(j) ? '' : ' store s' + M.sideOf(j)) +
        (cls[j].length ? ' ' + cls[j].join(' ') : '');
    }
  }

  // ---- Last-move arrow: from the pit played, through every place a stone was
  // dropped in, to where the last one went. It spirals: it starts near the
  // board's edge, and each time the line comes back into the row it started
  // on, it moves further inside and stays there, so it never runs over itself.

  var SVGNS = 'http://www.w3.org/2000/svg';
  var ARROW_COLOR = '#1f6fe0';

  function svg(tag, attrs) {
    var n = document.createElementNS(SVGNS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }

  // How far each turn of the spiral is from the next, in board units: up or
  // down across a row of pits, sideways across a store (they are narrower).
  var SPIRAL_PIT = 45, SPIRAL_STORE = 22;

  // Where the arrow crosses place i on turn `turn` of the spiral: turn 0 near
  // the board's outer edge, turn 1 through the middle of the place, turn 2
  // nearer the middle of the board.
  function arrowPoint(i, turn) {
    var c = cellOf(i), x = c.col * 100 + 50, y = M.isPit(i) ? c.row * 240 + 120 : 240, k = turn - 1;
    if (!M.isPit(i)) x += (x < 400 ? 1 : -1) * k * SPIRAL_STORE;
    else y += (y < 240 ? 1 : -1) * k * SPIRAL_PIT;
    return { x: x, y: y };
  }

  function renderArrow(rec) {
    while (arrows.firstChild) arrows.removeChild(arrows.firstChild);
    if (!rec) return;
    var row = M.sideOf(rec.pit), turn = 0, inRow = true;
    var pts = [rec.pit].concat(rec.drops).map(function (place) {
      var nowIn = M.isPit(place) && M.sideOf(place) === row;
      if (nowIn && !inRow) turn++; // back into the starting row: one turn further in
      inRow = nowIn;
      return arrowPoint(place, Math.min(turn, 2));
    });
    var a = pts[pts.length - 2], b = pts[pts.length - 1];
    var len = Math.hypot(b.x - a.x, b.y - a.y), ux = (b.x - a.x) / len, uy = (b.y - a.y) / len;
    // Stop short of the last place's centre so its stones stay visible.
    var tip = { x: b.x - ux * 22, y: b.y - uy * 22 }, head = 30, halfW = 21;
    var base = { x: tip.x - ux * head, y: tip.y - uy * head };
    pts[pts.length - 1] = base;
    var g = svg('g', { opacity: '0.75' });
    g.appendChild(svg('path', {
      d: 'M' + pts.map(function (p) { return p.x + ' ' + p.y; }).join(' L'),
      fill: 'none', stroke: ARROW_COLOR, 'stroke-width': 12,
      'stroke-linecap': 'round', 'stroke-linejoin': 'round'
    }));
    g.appendChild(svg('polygon', {
      points: [tip.x, tip.y, base.x - uy * halfW, base.y + ux * halfW, base.x + uy * halfW, base.y - ux * halfW].join(' '),
      fill: ARROW_COLOR
    }));
    arrows.appendChild(g);
  }

  function scoreLine() {
    return NAMES[P1] + ' ' + pos.score(P1) + ' · ' + NAMES[P2] + ' ' + pos.score(P2);
  }

  function renderStatus() {
    if (!game) return;
    var text, sub, dot = pos.turn, label = null;
    var rec = pos.lastRecord(), again = !over && rec && rec.extra;
    if (over) {
      if (over.winner) {
        dot = over.winner;
        if (game.mode === 'cpu') text = over.winner === P1 ? 'You win!' : 'Computer wins';
        else text = NAMES[over.winner] + ' wins!';
      } else {
        dot = null;
        text = "It's a tie!";
      }
      sub = scoreLine();
    } else {
      var first = game.moves.length === 0;
      if (game.mode === 'cpu') {
        if (pos.turn !== P1) text = first ? 'Computer goes first…' : again ? 'Computer goes again…' : 'Computer is thinking…';
        else text = first ? 'You go first' : 'Your turn';
        sub = 'You are ' + NAMES[P1] + ' · ' + LEVEL_NAMES[game.level];
      } else {
        text = NAMES[pos.turn] + (first ? ' goes first' : "'s turn");
        sub = '2 Players';
      }
      if (again && (game.mode === '2p' || pos.turn === P1)) label = 'again';
    }
    setStatusText(text, label);
    el.statusSub.textContent = sub;
    el.statusDot.className = 'dot' + (dot === P1 ? ' p1' : dot === P2 ? ' p2' : '') + (thinking ? ' thinking' : '');
    el.statusDot.style.visibility = dot === null ? 'hidden' : '';
    el.undo.disabled = busy || game.undoCount === 0;
    el.last.classList.toggle('on', settings.showLast);
    el.last.setAttribute('aria-pressed', String(settings.showLast));
    el.again.classList.toggle('hidden', !over);
  }

  // Status line with an optional colored label: "Your turn · Go again!".
  function setStatusText(text, label) {
    el.statusText.textContent = '';
    function span(t, cls) {
      var s = document.createElement('span');
      if (cls) s.className = cls;
      s.textContent = t;
      el.statusText.appendChild(s);
    }
    span(text);
    if (label === 'again') { span(' · '); span('Go again!', 'label-again'); }
  }

  function renderAll() {
    buildBoard();
    renderStones(currentBeads(), -1);
    renderMarks();
    renderStatus();
  }

  // ---------- Animating a move ----------

  // ---- Which bead is where. The rules only count stones, so the colors are
  // worked out here by replaying the game's moves.

  function startBeads(stones) {
    var beads = [];
    for (var i = 0; i < 14; i++) {
      var list = [];
      if (M.isPit(i)) for (var k = 0; k < stones; k++) list.push(i < 7 ? i : i - 7);
      beads.push(list);
    }
    return beads;
  }

  function copyBeads(beads) { return beads.map(function (l) { return l.slice(); }); }

  // Moves the beads for one move (rec, from Position.make). step(pop, marks, ms)
  // is called at each step worth showing, with beads as they are then:
  // scoop up the stones, drop them one by one, then any capture, then (at the
  // end of the game) the rows emptied into the stores.
  function sow(beads, rec, step) {
    var mine = M.storeOf(rec.mover), hand = beads[rec.pit];
    var picked = {}; picked[rec.pit] = 'selected';
    beads[rec.pit] = [];
    step(-1, picked, STEP_MS);
    rec.drops.forEach(function (d, k) {
      beads[d].push(hand[k]);
      var m = {}; m[d] = 'flash';
      step(d, m, STEP_MS);
    });
    if (rec.capture) {
      var c = rec.capture, cm = {};
      cm[c.pit] = 'capture';
      if (beads[c.from].length) cm[c.from] = 'capture';
      step(-1, cm, 600);
      beads[mine] = beads[mine].concat(beads[c.pit], beads[c.from]);
      beads[c.pit] = []; beads[c.from] = [];
      var sm = {}; sm[mine] = 'flash';
      step(mine, sm, 450);
    }
    if (rec.sweep) {
      var left = {};
      for (var i = 0; i < 14; i++) if (M.isPit(i) && beads[i].length) left[i] = 'flash';
      step(-1, left, 600);
      [P1, P2].forEach(function (p) {
        var st = M.storeOf(p);
        M.pitsOf(p).forEach(function (k) { beads[st] = beads[st].concat(beads[k]); beads[k] = []; });
      });
      var both = {}; both[6] = 'flash'; both[13] = 'flash';
      step(-1, both, 500);
    }
  }

  function noStep() {}

  // Beads before the last `skip` moves (0 = now).
  function currentBeads(skip) {
    var beads = startBeads(pos.stones), recs = pos.stack;
    for (var i = 0; i < recs.length - (skip || 0); i++) sow(beads, recs[i], noStep);
    return beads;
  }

  // The steps of the last move, each { beads, pop, marks, ms }; ms = how long
  // the step stays on screen.
  function framesForLast() {
    var beads = currentBeads(1), out = [];
    sow(beads, pos.lastRecord(), function (pop, marks, ms) {
      out.push({ beads: copyBeads(beads), pop: pop, marks: marks, ms: ms });
    });
    return out;
  }

  function playFrames(frames, token, done) {
    var i = 0;
    (function next() {
      if (token !== gameToken) return;
      if (i >= frames.length) { done(); return; }
      var f = frames[i++];
      renderStones(f.beads, f.pop);
      renderMarks(f.marks);
      setTimeout(next, f.ms);
    })();
  }

  // ---------- Picking a pit ----------

  // Press a pit to see where its stones would go (slide to another pit to
  // change it); let go to play it. Let go anywhere else to cancel.
  var press = null; // pointer id

  function setPreview(pit) {
    var p = pit >= 0 && pos.isLegal(pit) ? pit : -1;
    if (p === preview) return;
    preview = p;
    renderMarks();
  }

  el.board.addEventListener('pointerdown', function (e) {
    if (!humanCanMove() || press !== null) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    try { el.board.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    press = e.pointerId;
    setPreview(pitAt(e.clientX, e.clientY));
  });

  el.board.addEventListener('pointermove', function (e) {
    if (press !== e.pointerId) return;
    setPreview(pitAt(e.clientX, e.clientY));
  });

  el.board.addEventListener('pointerup', function (e) {
    if (press !== e.pointerId) return;
    press = null;
    var pit = pitAt(e.clientX, e.clientY);
    if (humanCanMove() && pit >= 0 && pos.isLegal(pit)) commit(pit);
    else setPreview(-1);
  });

  el.board.addEventListener('pointercancel', function (e) {
    if (press !== e.pointerId) return;
    press = null;
    setPreview(-1);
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
        askComputer(job.msg, job.cb);
      }
    };
    return worker;
  }

  // msg: { moves, level, stones, first }
  function askComputer(msg, cb) {
    var w = getWorker();
    if (w) {
      workerJob = { id: ++jobSeq, msg: msg, cb: cb };
      w.postMessage({ id: workerJob.id, moves: msg.moves, level: msg.level, stones: msg.stones, first: msg.first });
    } else {
      setTimeout(function () { cb(M.chooseMove(msg.moves, msg.level, msg.stones, msg.first)); }, 30);
    }
  }

  function maybeComputerTurn() {
    if (!game || resumePending || over || busy || game.mode !== 'cpu' || pos.turn === P1) return;
    busy = true;
    thinking = true;
    renderMarks();
    renderStatus();
    var token = gameToken, started = Date.now();
    var msg = { moves: game.moves.slice(), level: game.level, stones: game.stones, first: game.first };
    askComputer(msg, function (pit) {
      if (token !== gameToken) return;
      var wait = Math.max(0, MIN_THINK_MS - (Date.now() - started));
      setTimeout(function () {
        if (token !== gameToken) return;
        thinking = false;
        busy = false;
        if (typeof pit === 'number' && pos.isLegal(pit)) commit(pit);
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
    setSeg('seg-stones', String(settings.stones));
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

  bindSeg('seg-level', function (v) { if (LEVEL_NAMES[v]) settings.level = v; });
  // Little pictures of a pit with 3, 4 or 5 stones on the stones-per-pit buttons.
  // Stone centres in a 22 x 36 pit, in pixels; one bead color per picture.
  var MINI_PITS = {
    3: { color: 0, at: [[8, 13], [14, 15], [10.5, 22]] },
    4: { color: 3, at: [[8, 12], [14, 13], [8, 21], [14, 22]] },
    5: { color: 4, at: [[8, 10], [14, 11], [11, 17.5], [8, 25], [14, 26]] }
  };
  var minis = $('seg-stones').querySelectorAll('.mini-pit');
  for (var mi = 0; mi < minis.length; mi++) {
    var spec = MINI_PITS[minis[mi].getAttribute('data-stones')];
    if (!spec) continue;
    spec.at.forEach(function (c) {
      var st = document.createElement('span');
      st.className = 'stone';
      st.style.left = (c[0] - 4.5) + 'px';
      st.style.top = (c[1] - 4.5) + 'px';
      st.style.backgroundColor = BEAD_COLORS[spec.color];
      minis[mi].appendChild(st);
    });
  }

  bindSeg('seg-stones', function (v) { if (validStones(Number(v))) settings.stones = Number(v); });

  $('btn-2p').addEventListener('click', function () { newGame('2p'); });
  $('btn-cpu').addEventListener('click', function () { newGame('cpu'); });

  $('btn-settings').addEventListener('click', function () { $('settings').classList.remove('hidden'); });
  $('settings-ok').addEventListener('click', function () { $('settings').classList.add('hidden'); });
  $('btn-rules').addEventListener('click', function () { el.rules.classList.remove('hidden'); });
  $('rules-ok').addEventListener('click', function () { el.rules.classList.add('hidden'); });

  el.undo.addEventListener('click', undo);

  el.last.addEventListener('click', function () {
    settings.showLast = !settings.showLast;
    store(SETTINGS_KEY, settings);
    if (!busy) renderMarks();
    renderStatus();
  });

  el.again.addEventListener('click', function () {
    if (!game) return;
    startGame({ mode: game.mode, level: game.level, stones: game.stones, first: randomFirst(), moves: [], undoCount: 0 });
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
    if (!game) return;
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
          keys.forEach(function (k) { if (k.indexOf('mc-') === 0) caches.delete(k); });
        }).catch(function () {});
      }
    } else {
      navigator.serviceWorker.register('sw.js').catch(function () { /* offline support unavailable */ });
    }
  }
})();
