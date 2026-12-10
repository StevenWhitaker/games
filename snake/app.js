(function () {
  'use strict';

  var APP_VERSION = '1.1.0';
  var E = window.SNEngine;
  var SAVE_KEY = 'sn.game.v1';
  var SCORES_KEY = 'sn.scores.v1';
  var PREFS_KEY = 'sn.prefs.v1';
  var MAX_SCORES = 10;
  var SWIPE_PX = 18;       // px a finger moves before it counts as a swipe
  var BOARD_TOP = 4;       // px from the top of the play area to the board (keep in step with #play's padding-top)
  var THUMB_ROOM = 170;    // px always left free under the board for swiping
  var CRASH_MS = 900;      // the crash flashes this long before the Game Over panel
  var WIN_MS = 1200;       // the full board shines this long before the panel

  // Our own palette for the snake. A red snake gets golden apples.
  var COLORS = [
    { id: 'red', name: 'Red', hex: '#e8463f' },
    { id: 'orange', name: 'Orange', hex: '#f5923e' },
    { id: 'yellow', name: 'Yellow', hex: '#f2cf3a' },
    { id: 'green', name: 'Green', hex: '#4cc96a' },
    { id: 'teal', name: 'Teal', hex: '#2ec4b6' },
    { id: 'blue', name: 'Blue', hex: '#4f8ff7' },
    { id: 'purple', name: 'Purple', hex: '#9b6cf0' },
    { id: 'pink', name: 'Pink', hex: '#f06aa8' }
  ];
  var DEFAULT_COLOR = 'green';
  // The little snake shown in the color picker and the high scores: a short
  // wiggle, head on the right (cells head first).
  var MINI_SNAKE = [[4, 0], [3, 0], [2, 0], [2, 1], [1, 1], [0, 1]];
  var SPEED_NAMES = { slow: 'Slow', normal: 'Normal', fast: 'Fast' };
  var BOARD_A = '#202c3b', BOARD_B = '#26344a';
  var WALL = '#6b7f97', WALL_LIGHT = '#8a9db3', WALL_DARK = '#4a5a6e';
  var APPLE = '#ef4b4b', GOLDEN_APPLE = '#f3b62c', LEAF = '#5bc25b', STEM = '#7a4a2a';

  function $(id) { return document.getElementById(id); }

  var el = {
    home: $('home'), game: $('game'), play: $('play'), board: $('board'),
    length: $('stat-length'), best: $('stat-best'), speed: $('stat-speed'),
    pause: $('btn-pause'), pausePanel: $('pause-panel'), overPanel: $('over-panel'),
    hint: $('start-hint'), modal: $('modal'), resume: $('resume')
  };

  function colorHex(id) {
    for (var i = 0; i < COLORS.length; i++) if (COLORS[i].id === id) return COLORS[i].hex;
    return colorHex(DEFAULT_COLOR);
  }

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

  // Speed and snake color, kept for next time.
  var prefs = (function () {
    var p = load(PREFS_KEY) || {};
    return {
      speed: SPEED_NAMES[p.speed] ? p.speed : 'normal',
      color: COLORS.some(function (c) { return c.id === p.color; }) ? p.color : DEFAULT_COLOR
    };
  })();
  function savePrefs() { store(PREFS_KEY, prefs); }

  // High scores: one top-MAX_SCORES list per speed, best first.
  function loadScores() {
    var o = load(SCORES_KEY) || {}, out = {};
    Object.keys(SPEED_NAMES).forEach(function (sp) {
      out[sp] = (Array.isArray(o[sp]) ? o[sp] : []).filter(function (e) {
        return e && typeof e.score === 'number';
      }).slice(0, MAX_SCORES);
    });
    return out;
  }
  var scores = loadScores();
  var latestEntry = null; // the entry the last game made, highlighted on the home screen

  // Add a finished game; returns its place (1 = best) or 0 if it didn't make the list.
  // A game where the snake never ate isn't recorded.
  function recordScore(st) {
    var len = E.score(st);
    if (len <= E.START_LEN) return 0;
    var list = scores[st.speed];
    var d = new Date();
    var entry = {
      score: len, color: st.color,
      date: d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())
    };
    var i = 0;
    while (i < list.length && list[i].score >= entry.score) i++; // ties: earlier game ranks first
    if (i >= MAX_SCORES) return 0;
    list.splice(i, 0, entry);
    list.length = Math.min(list.length, MAX_SCORES);
    store(SCORES_KEY, scores);
    latestEntry = entry;
    return i + 1;
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  // ---------- Game state ----------

  var state = null;          // engine state, or null on the home screen
  var paused = false;
  var resumePending = false; // the "Resume game?" sheet is up
  var endLeft = 0;           // ms of crash flash (or win shine) left before the panel shows
  var bestBefore = 0;        // the best length at this speed when the game started

  function playing() { return !!state && !state.over && !paused && !resumePending; }

  function saveGame() {
    if (state && !state.over) store(SAVE_KEY, state);
  }

  function bestFor(speed) { var l = scores[speed]; return l.length ? l[0].score : 0; }

  function newGame() {
    latestEntry = null;
    state = E.create({ speed: prefs.speed, color: prefs.color });
    paused = false; resumePending = false; endLeft = 0;
    bestBefore = bestFor(state.speed);
    swipes = {};
    showScreen('game');
    showPanels();
    saveGame();
    updateStats();
    startLoop();
  }

  function goHome() {
    state = null;
    paused = false; resumePending = false; endLeft = 0;
    swipes = {};
    store(SAVE_KEY, null);
    el.resume.classList.add('hidden');
    el.modal.classList.add('hidden');
    stopLoop();
    showScreen('home');
  }

  // Pausing freezes the snake; Resume carries on the way it was going.
  function pause() {
    if (!playing()) return;
    paused = true;
    swipes = {};
    saveGame();
    showPanels();
  }

  function resumePlay() {
    paused = false;
    resumePending = false;
    lastTime = 0; // no catching up on the time spent paused
    el.resume.classList.add('hidden');
    showPanels();
  }

  function gameOver() {
    swipes = {};
    store(SAVE_KEY, null);
    var place = recordScore(state);
    var len = E.score(state), full = len >= E.MAX_LENGTH;
    var title = $('over-title');
    title.textContent = full ? 'You Win!' : 'Game Over';
    title.classList.toggle('win', full);
    $('final-score').textContent = String(len);
    $('final-sub').textContent = full
      ? 'Full board! The snake filled all ' + E.MAX_LENGTH + ' squares.'
      : SPEED_NAMES[state.speed] + ' speed';
    $('final-rank').textContent = place === 1 ? 'New high score!' : place ? '#' + place + ' on the high scores' : '';
    endLeft = full ? WIN_MS : CRASH_MS;
    updateStats();
    showPanels();
  }

  // ---------- Game loop ----------

  var rafId = null, lastTime = 0, clockMs = 0;

  function startLoop() {
    if (rafId !== null) return;
    lastTime = 0;
    rafId = requestAnimationFrame(frame);
  }
  function stopLoop() {
    if (rafId !== null) cancelAnimationFrame(rafId);
    rafId = null;
  }

  function frame(now) {
    rafId = requestAnimationFrame(frame);
    var dt = lastTime ? Math.min(now - lastTime, 100) : 0;
    lastTime = now;
    clockMs = now;
    if (!state) return;
    if (playing()) step(dt);
    if (endLeft > 0) {
      endLeft -= dt;
      if (endLeft <= 0) { endLeft = 0; showPanels(); }
    }
    draw();
  }

  function step(ms) {
    var events = E.tick(state, ms);
    for (var i = 0; i < events.length; i++) {
      if (events[i] === 'eat') { saveGame(); updateStats(); }
      else { gameOver(); break; } // 'over' or 'win'
    }
  }

  // ---------- Swipes ----------
  // A finger that moves SWIPE_PX one way, anywhere on the play area, turns the
  // snake that way. The swipe then starts over from where the finger is, so one
  // drag can make several turns (up, then left...) without lifting.

  var swipes = {}; // pointer id -> { x, y } where its current swipe started

  function turn(dir) {
    if (!playing()) return;
    var waiting = !state.started;
    if (E.turn(state, dir) && waiting) showPanels();
  }

  el.play.addEventListener('pointerdown', function (e) {
    if (!playing()) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    try { el.play.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    swipes[e.pointerId] = { x: e.clientX, y: e.clientY };
  });

  el.play.addEventListener('pointermove', function (e) {
    var sw = swipes[e.pointerId];
    if (!sw || !playing()) return;
    var dx = e.clientX - sw.x, dy = e.clientY - sw.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_PX) return;
    turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
    sw.x = e.clientX; sw.y = e.clientY;
  });

  function pointerEnd(e) { delete swipes[e.pointerId]; }
  el.play.addEventListener('pointerup', pointerEnd);
  el.play.addEventListener('pointercancel', pointerEnd);

  // Stop iOS from treating touches on the play area as scrolling or selection.
  el.play.addEventListener('touchstart', function (e) { e.preventDefault(); }, { passive: false });

  // A computer keyboard works too: arrow keys or WASD, P or Escape to pause.
  var KEYS = {
    ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
    w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right'
  };
  document.addEventListener('keydown', function (e) {
    if (!state) return;
    if (KEYS[e.key]) { e.preventDefault(); turn(KEYS[e.key]); }
    else if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') pause();
  });

  // ---------- Drawing ----------

  // The canvas holds the grid plus a solid wall `wall` px thick all round.
  var boardLayout = { cell: 0, wall: 0, dpr: 1 };

  function wallFor(cell) { return Math.max(4, Math.round(cell * 0.3)); }

  function layout() {
    var r = el.play.getBoundingClientRect();
    if (!r.width || !r.height) return;
    // The board sits at the top; below it stays free for the thumb. Room for
    // the grid and its walls (each wall about 0.3 of a cell).
    var cell = Math.floor(Math.min((r.width - 16) / (E.COLS + 0.6),
      (r.height - BOARD_TOP - THUMB_ROOM) / (E.ROWS + 0.6)));
    cell = Math.max(8, cell);
    var dpr = window.devicePixelRatio || 1;
    if (cell === boardLayout.cell && dpr === boardLayout.dpr) return;
    var wall = wallFor(cell);
    boardLayout = { cell: cell, wall: wall, dpr: dpr };
    var w = cell * E.COLS + 2 * wall, h = cell * E.ROWS + 2 * wall;
    el.board.style.width = w + 'px';
    el.board.style.height = h + 'px';
    el.board.width = Math.round(w * dpr);
    el.board.height = Math.round(h * dpr);
    // Panels sit over the middle of the board, the hint over its upper part.
    el.pausePanel.style.top = el.overPanel.style.top = (BOARD_TOP + h / 2) + 'px';
    el.hint.style.top = (BOARD_TOP + h * 0.3) + 'px';
  }

  function shade(hex, amt) {
    // amt > 0 lightens toward white, < 0 darkens toward black.
    var n = parseInt(hex.slice(1), 16);
    var rgb = [n >> 16, (n >> 8) & 255, n & 255].map(function (v) {
      return Math.round(amt >= 0 ? v + (255 - v) * amt : v * (1 + amt));
    });
    return '#' + rgb.map(function (v) { return (v < 16 ? '0' : '') + v.toString(16); }).join('');
  }

  // Halfway (t = 0.5) between two colors, or any other blend.
  function mix(a, b, t) {
    var x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16);
    var rgb = [16, 8, 0].map(function (sh) {
      var u = (x >> sh) & 255, v = (y >> sh) & 255;
      return Math.round(u + (v - u) * t);
    });
    return '#' + rgb.map(function (v) { return (v < 16 ? '0' : '') + v.toString(16); }).join('');
  }

  function roundRect(ctx, x0, y0, x1, y1, r) {
    ctx.beginPath();
    ctx.moveTo(x0 + r, y0);
    ctx.arcTo(x1, y0, x1, y0 + r, r);
    ctx.arcTo(x1, y1, x1 - r, y1, r);
    ctx.arcTo(x0, y1, x0, y1 - r, r);
    ctx.arcTo(x0, y0, x0 + r, y0, r);
    ctx.closePath();
  }

  function circle(ctx, x, y, r, color) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function draw() {
    layout();
    var ctx = el.board.getContext('2d');
    if (!ctx) return;
    var s = boardLayout.cell, b = boardLayout.wall, dpr = boardLayout.dpr, W = s * E.COLS, H = s * E.ROWS;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W + 2 * b, H + 2 * b);

    // The walls: a solid frame, lit from the top-left, with square inside
    // corners so the corner squares plainly belong to the board.
    roundRect(ctx, 0, 0, W + 2 * b, H + 2 * b, Math.min(6, b));
    ctx.fillStyle = WALL;
    ctx.fill();
    ctx.fillStyle = WALL_LIGHT;
    ctx.fillRect(Math.min(6, b), 1, W + 2 * b - 2 * Math.min(6, b), Math.max(1, b * 0.25));
    ctx.fillStyle = WALL_DARK;
    ctx.fillRect(b - 1, b - 1, W + 2, H + 2);

    // The board: a soft checkerboard, so distances are easy to judge.
    ctx.translate(b, b);
    ctx.fillStyle = BOARD_A;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = BOARD_B;
    for (var y = 0; y < E.ROWS; y++) {
      for (var x = (y % 2); x < E.COLS; x += 2) ctx.fillRect(x * s, y * s, s, s);
    }

    if (!state) return;
    if (state.food) drawApple(ctx, state.food, s);
    drawSnake(ctx, s);
  }

  // The outline of an apple centered on (cx, cy), r = half its width: two
  // rounded shoulders with a dip at the top for the stem, sides narrowing to a
  // flatter bottom with a small dimple.
  function applePath(ctx, cx, cy, r) {
    function P(x, y) { return [cx + x * r, cy + y * r]; }
    function curve(a, b, c) { ctx.bezierCurveTo(a[0], a[1], b[0], b[1], c[0], c[1]); }
    ctx.beginPath();
    var top = P(0, -0.62);
    ctx.moveTo(top[0], top[1]);
    curve(P(0.3, -1.0), P(1.02, -0.92), P(1.0, -0.15));       // right shoulder
    curve(P(0.98, 0.5), P(0.62, 0.95), P(0.3, 0.92));         // right side, down to the bottom
    curve(P(0.16, 0.9), P(0.1, 0.82), P(0, 0.82));            // bottom dimple
    curve(P(-0.1, 0.82), P(-0.16, 0.9), P(-0.3, 0.92));
    curve(P(-0.62, 0.95), P(-0.98, 0.5), P(-1.0, -0.15));     // left side
    curve(P(-1.02, -0.92), P(-0.3, -1.0), top);               // left shoulder
    ctx.closePath();
  }

  // A red apple with a stem and a leaf, gently pulsing.
  function drawApple(ctx, f, s) {
    var pulse = 1 + 0.05 * Math.sin(clockMs / 220);
    var r = s * 0.36 * pulse;
    var cx = (f[0] + 0.5) * s, cy = (f[1] + 0.5) * s + s * 0.06;
    ctx.strokeStyle = STEM;
    ctx.lineWidth = Math.max(1, s * 0.07);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, cy - r * 0.55);
    ctx.quadraticCurveTo(cx, cy - r * 0.95, cx + r * 0.18, cy - r * 1.12);
    ctx.stroke();
    applePath(ctx, cx, cy, r);
    ctx.fillStyle = state.color === 'red' ? GOLDEN_APPLE : APPLE;
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx - r * 0.45, cy - r * 0.3, r * 0.17, r * 0.3, 0.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx + r * 0.42, cy - r * 0.95, r * 0.36, r * 0.16, -0.45, 0, Math.PI * 2);
    ctx.fillStyle = LEAF;
    ctx.fill();
  }

  // The snake as one joined body: a thick rounded line through the middle of its
  // cells (a darker rim, then the color), and a round head with eyes that look
  // the way it's going. Cells side by side that aren't joined keep a gap.
  function drawSnake(ctx, s) {
    var base = colorHex(state.color), color = base;
    var crashed = state.over && !state.won;
    if (crashed) {
      if (endLeft > 0) {
        var flashOn = Math.floor((CRASH_MS - endLeft) / 150) % 2 === 0;
        color = flashOn ? '#ffffff' : base;
      } else {
        color = mix(base, '#6b7480', 0.6); // dimmed once the panel is up
      }
    } else if (state.won && endLeft > 0) {
      color = mix(base, '#ffffff', 0.35 + 0.35 * Math.sin(clockMs / 90));
    }
    drawSnakeShape(ctx, state.snake, state.dir, color, s, crashed);
  }

  // Any snake (cells head first, cell size s px, from the canvas's origin):
  // used for the game, the color picker and the high scores.
  function drawSnakeShape(ctx, cells, dir, color, s, crashed) {
    var rim = shade(color, -0.4);
    var pts = cells.map(function (c) { return [(c[0] + 0.5) * s, (c[1] + 0.5) * s]; });

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
    for (var i = pts.length - 2; i >= 0; i--) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.strokeStyle = rim;
    ctx.lineWidth = s * 0.78;
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = s * 0.6;
    ctx.stroke();

    // Head.
    var hx = pts[0][0], hy = pts[0][1];
    circle(ctx, hx, hy, s * 0.44, rim);
    circle(ctx, hx, hy, s * 0.35, color);

    // Eyes: side by side across the way it's facing.
    var d = E.DIRS[dir], px = -d[1], py = d[0];
    for (var k = -1; k <= 1; k += 2) {
      var ex = hx + d[0] * s * 0.1 + px * s * 0.17 * k;
      var ey = hy + d[1] * s * 0.1 + py * s * 0.17 * k;
      if (crashed) {
        var a = s * 0.08;
        ctx.strokeStyle = '#1a1a1a';
        ctx.lineWidth = Math.max(1, s * 0.05);
        ctx.beginPath();
        ctx.moveTo(ex - a, ey - a); ctx.lineTo(ex + a, ey + a);
        ctx.moveTo(ex + a, ey - a); ctx.lineTo(ex - a, ey + a);
        ctx.stroke();
      } else {
        circle(ctx, ex, ey, s * 0.11, '#ffffff');
        circle(ctx, ex + d[0] * s * 0.04, ey + d[1] * s * 0.04, s * 0.06, '#1a1a1a');
      }
    }
  }

  // A small canvas showing a snake of the given color, as it looks in the game.
  function miniSnake(colorId, cell) {
    var c = document.createElement('canvas');
    var pad = Math.ceil(cell * 0.1), w = 5 * cell + 2 * pad, h = 2 * cell + 2 * pad;
    var dpr = window.devicePixelRatio || 1;
    c.className = 'mini-snake';
    c.width = Math.round(w * dpr);
    c.height = Math.round(h * dpr);
    c.style.width = w + 'px';
    c.style.height = h + 'px';
    c.setAttribute('data-color', colorId);
    var ctx = c.getContext('2d');
    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, pad * dpr, pad * dpr);
      drawSnakeShape(ctx, MINI_SNAKE, 'right', colorHex(colorId), cell, false);
    }
    return c;
  }

  // ---------- UI ----------

  function showScreen(name) {
    el.home.classList.toggle('hidden', name !== 'home');
    el.game.classList.toggle('hidden', name !== 'game');
    if (name === 'home') refreshHome();
    else { layout(); draw(); }
  }

  function showPanels() {
    el.pausePanel.classList.toggle('hidden', !(state && paused));
    el.overPanel.classList.toggle('hidden', !(state && state.over && endLeft <= 0));
    el.pause.disabled = !state || state.over || paused || resumePending;
    var waiting = playing() && !state.started;
    el.hint.classList.toggle('hidden', !waiting);
  }

  function updateStats() {
    if (!state) return;
    var len = E.score(state);
    el.length.textContent = String(len);
    var best = Math.max(bestBefore, len > E.START_LEN ? len : 0);
    el.best.textContent = best ? String(best) : '–';
    el.speed.textContent = SPEED_NAMES[state.speed];
  }

  function refreshHome() {
    // Options.
    setSeg('seg-speed', prefs.speed);
    var sw = $('swatches');
    sw.innerHTML = '';
    COLORS.forEach(function (c) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'swatch' + (c.id === prefs.color ? ' active' : '');
      b.setAttribute('aria-label', c.name);
      b.appendChild(miniSnake(c.id, 13));
      b.setAttribute('data-value', c.id);
      b.addEventListener('click', function () {
        prefs.color = c.id;
        savePrefs();
        refreshHome();
      });
      sw.appendChild(b);
    });

    // High scores for the chosen speed.
    $('scores-title').textContent = 'High Scores · ' + SPEED_NAMES[prefs.speed];
    var list = scores[prefs.speed];
    var ol = $('scores');
    ol.innerHTML = '';
    list.forEach(function (e) {
      var li = document.createElement('li');
      if (e === latestEntry) li.className = 'latest';
      li.appendChild(miniSnake(e.color, 7));
      li.appendChild(span('s-score', String(e.score)));
      if (e.score >= E.MAX_LENGTH) li.appendChild(span('s-full', 'Full board!'));
      li.appendChild(span('s-date', formatDate(e.date)));
      ol.appendChild(li);
    });
    $('scores-empty').classList.toggle('hidden', list.length > 0);
  }

  function setSeg(id, value) {
    $(id).querySelectorAll('button').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-value') === value);
    });
  }

  function span(cls, text) {
    var s = document.createElement('span');
    s.className = cls;
    s.textContent = text;
    return s;
  }

  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function formatDate(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    if (!m) return '';
    var label = MONTHS[+m[2] - 1] + ' ' + (+m[3]);
    return +m[1] === new Date().getFullYear() ? label : label + ', ' + m[1];
  }

  $('seg-speed').addEventListener('click', function (e) {
    var v = e.target && e.target.getAttribute && e.target.getAttribute('data-value');
    if (!SPEED_NAMES[v]) return;
    prefs.speed = v;
    savePrefs();
    refreshHome();
  });
  $('btn-play').addEventListener('click', newGame);
  $('btn-again').addEventListener('click', newGame);
  $('btn-home').addEventListener('click', goHome);
  el.pause.addEventListener('click', pause);
  $('btn-resume').addEventListener('click', resumePlay);
  // Quitting asks first only once an apple has been eaten: before that there's nothing to lose.
  $('btn-quit').addEventListener('click', function () {
    if (state && E.score(state) > E.START_LEN) el.modal.classList.remove('hidden');
    else goHome();
  });
  $('modal-cancel').addEventListener('click', function () { el.modal.classList.add('hidden'); });
  $('modal-ok').addEventListener('click', goHome);
  $('resume-ok').addEventListener('click', resumePlay);
  $('resume-new').addEventListener('click', goHome);

  // Leaving the app pauses the game (and saves it).
  document.addEventListener('visibilitychange', function () { if (document.hidden) pause(); });
  window.addEventListener('pagehide', function () { pause(); saveGame(); });
  window.addEventListener('blur', function () { pause(); });
  window.addEventListener('resize', function () { if (state) { layout(); draw(); } });

  // Block pinch-zoom on iOS.
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); });

  // ---------- Start up ----------

  $('version').textContent = 'v' + APP_VERSION;

  (function startUp() {
    var saved = E.restore(load(SAVE_KEY));
    // A finished game, or one where the snake never moved, isn't worth resuming.
    if (!saved || saved.over || saved.moves === 0) {
      store(SAVE_KEY, null);
      showScreen('home');
      return;
    }
    state = saved;
    bestBefore = bestFor(state.speed);
    resumePending = true;
    showScreen('game');
    showPanels();
    updateStats();
    el.resume.classList.remove('hidden');
    startLoop();
  })();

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
          keys.forEach(function (k) { if (k.indexOf('sn-') === 0) caches.delete(k); });
        }).catch(function () {});
      }
    } else {
      navigator.serviceWorker.register('sw.js').catch(function () { /* offline support unavailable */ });
    }
  }
})();
