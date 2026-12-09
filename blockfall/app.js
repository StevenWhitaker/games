(function () {
  'use strict';

  var APP_VERSION = '1.0.0';
  var E = window.BFEngine;
  var SAVE_KEY = 'bf.game.v1';
  var SCORES_KEY = 'bf.scores.v1';
  var MAX_SCORES = 10;
  var TAP_SLOP = 10;           // px a finger can wander and still count as a tap
  var TAP_MS = 350;            // longer presses aren't taps
  var DOWN_RATE = 1.5;         // rows the piece moves down per cell height dragged
  // Sideways speed depends on how fast the finger moves: slow drags move half a
  // column per cell width (precise), fast swipes up to 1.25, blended in between.
  var SIDE_SLOW_RATE = 0.75;   // columns per cell width dragged, at or below SIDE_SLOW_SPEED
  var SIDE_FAST_RATE = 1.25;   // columns per cell width dragged, at or above SIDE_FAST_SPEED
  var SIDE_SLOW_SPEED = 0.3;   // finger speed, px per ms
  var SIDE_FAST_SPEED = 1.0;   // finger speed, px per ms
  var SPEED_SMOOTH_MS = 60;    // finger speed is averaged over about this long
  var MAX_STEP_MS = 16;        // engine steps per frame stay short

  var WELL = '#1b1838';
  // Our own palette (one color per piece).
  var COLORS = {
    I: '#ef5a5a', O: '#3d8ef0', T: '#f2a531', S: '#9a5bd6',
    Z: '#31b57a', J: '#ec6aa8', L: '#20b3c2'
  };

  function $(id) { return document.getElementById(id); }

  var el = {
    home: $('home'), game: $('game'), play: $('play'), well: $('well'), next: $('next'),
    score: $('stat-score'), lines: $('stat-lines'), level: $('stat-level'),
    pause: $('btn-pause'), pausePanel: $('pause-panel'), overPanel: $('over-panel'),
    modal: $('modal'), resume: $('resume')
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

  // High scores: the top MAX_SCORES games, best first.
  function loadScores() {
    var list = load(SCORES_KEY);
    if (list && Array.isArray(list.on)) list = list.on; // early test builds kept two lists
    if (!Array.isArray(list)) return [];
    return list.filter(function (e) {
      return e && typeof e.score === 'number' && typeof e.lines === 'number';
    }).slice(0, MAX_SCORES);
  }
  var scores = loadScores();
  var latestEntry = null; // the entry the last game made, highlighted on the home screen

  // Add a finished game; returns its place (1 = best) or 0 if it didn't make the list.
  function recordScore(state) {
    if (state.score <= 0) return 0;
    var list = scores;
    var d = new Date();
    var entry = {
      score: state.score, lines: state.lines, level: E.level(state),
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

  function playing() { return !!state && !state.over && !paused && !resumePending; }

  function saveGame() {
    if (state && !state.over) store(SAVE_KEY, state);
  }

  function newGame() {
    latestEntry = null;
    state = E.create();
    paused = false; resumePending = false;
    endDrag();
    showScreen('game');
    showPanels();
    saveGame();
    updateStats();
    startLoop();
  }

  function goHome() {
    state = null;
    paused = false; resumePending = false;
    endDrag();
    store(SAVE_KEY, null);
    el.resume.classList.add('hidden');
    el.modal.classList.add('hidden');
    stopLoop();
    showScreen('home');
  }

  function pause() {
    if (!playing()) return;
    paused = true;
    endDrag();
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
    endDrag();
    store(SAVE_KEY, null);
    var place = recordScore(state);
    $('final-score').textContent = state.score.toLocaleString();
    $('final-sub').textContent = state.lines + (state.lines === 1 ? ' line' : ' lines') +
      ' · level ' + E.level(state);
    $('final-rank').textContent = place === 1 ? 'New high score!' : place ? '#' + place + ' on the high scores' : '';
    showPanels();
  }

  // ---------- Game loop ----------

  var rafId = null, lastTime = 0;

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
    if (!state) return;
    if (playing()) step(dt);
    draw();
  }

  function step(ms) {
    while (ms > 0 && playing()) {
      var d = Math.min(ms, MAX_STEP_MS);
      ms -= d;
      var events = E.tick(state, d);
      for (var i = 0; i < events.length; i++) {
        if (events[i] === 'spawn') onSpawn();
        else if (events[i] === 'over') { gameOver(); break; }
      }
    }
    updateStats();
  }

  // A new piece: save, and make the finger on the screen start fresh. A finger
  // that was dragging the last piece down can't drag this one down until it's
  // lifted, so a drag can never carry on into the next piece by accident (it
  // can still move the new piece sideways).
  function onSpawn() {
    saveGame();
    if (drag) {
      drag.ay = drag.y;
      drag.cols = 0;
      drag.axis = 'side';
    }
  }

  // ---------- Gestures ----------
  // One finger drags: the piece follows it sideways from 0.75 columns per cell
  // width (slow, precise) up to 1.25 (fast swipe), and 1.5 rows per cell height
  // downward (only while the finger moves, and never up). Each drag goes one
  // way only, set by where the finger first heads: mostly down moves the piece
  // down only, otherwise sideways only. A quick touch that barely moves is a
  // tap, anywhere: it turns the piece clockwise. A second finger can tap to turn
  // while the first one drags.

  // drag: { id, x, y, x0, y0, t0, ay, moved, axis: null | 'side' | 'down',
  //         t (time of the last move), speed (smoothed px/ms), cols (columns owed) }
  var drag = null;
  var taps = {};     // other fingers: id -> { x0, y0, t0, moved }

  function cellPx() { return wellLayout.cell || 30; }

  function endDrag() {
    drag = null;
    taps = {};
  }

  function tapTurn() { E.rotate(state, 1); }

  function isTap(t, x, y) {
    return !t.moved && Math.abs(x - t.x0) <= TAP_SLOP && Math.abs(y - t.y0) <= TAP_SLOP &&
      Date.now() - t.t0 <= TAP_MS;
  }

  el.play.addEventListener('pointerdown', function (e) {
    if (!playing()) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    try { el.play.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    if (!drag) {
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t0: Date.now(),
        ay: e.clientY, moved: false, axis: null, t: Date.now(), speed: 0, cols: 0 };
    } else {
      taps[e.pointerId] = { x0: e.clientX, y0: e.clientY, t0: Date.now(), moved: false };
    }
  });

  el.play.addEventListener('pointermove', function (e) {
    var t = taps[e.pointerId];
    if (t) {
      if (Math.abs(e.clientX - t.x0) > TAP_SLOP || Math.abs(e.clientY - t.y0) > TAP_SLOP) t.moved = true;
      return;
    }
    if (!drag || drag.id !== e.pointerId || !playing()) return;
    var now = Date.now(), moveX = e.clientX - drag.x;
    var ms = Math.max(1, now - drag.t);
    drag.x = e.clientX; drag.y = e.clientY; drag.t = now;
    // Smoothed sideways speed, so one jittery event doesn't count as a swipe.
    var blend = 1 - Math.exp(-ms / SPEED_SMOOTH_MS);
    drag.speed += (Math.abs(moveX) / ms - drag.speed) * blend;
    var dx = drag.x - drag.x0, dy = drag.y - drag.y0;
    if (!drag.moved && (Math.abs(dx) > TAP_SLOP || Math.abs(dy) > TAP_SLOP)) {
      drag.moved = true;
      // The way the finger first heads decides what this drag does.
      drag.axis = dy > Math.abs(dx) ? 'down' : 'side';
      if (drag.axis === 'side') moveX = dx; // count the movement before the decision too
    }

    // Sideways: each bit of finger movement adds columns at a rate set by the
    // finger's speed; whole columns are moved as they add up. Against a wall the
    // leftover is dropped, so dragging back moves the piece back straight away.
    if (drag.axis === 'side') {
      var t = (drag.speed - SIDE_SLOW_SPEED) / (SIDE_FAST_SPEED - SIDE_SLOW_SPEED);
      t = Math.max(0, Math.min(1, t));
      var rate = SIDE_SLOW_RATE + (SIDE_FAST_RATE - SIDE_SLOW_RATE) * t;
      drag.cols += moveX / cellPx() * rate;
      while (Math.abs(drag.cols) >= 1) {
        var dir = drag.cols > 0 ? 1 : -1;
        if (E.move(state, dir)) drag.cols -= dir;
        else { drag.cols = 0; break; }
      }
      // Nothing builds up against a wall (or the stack).
      var p = state.cur;
      if (drag.cols && p && !E.fits(state.board, p.t, p.r, p.x + (drag.cols > 0 ? 1 : -1), p.y)) drag.cols = 0;
    }

    // Down: DOWN_RATE rows per cell height. The anchor follows the finger when
    // it goes up or the piece can't go lower, so only fresh downward movement counts.
    var stepY = cellPx() / DOWN_RATE;
    if (drag.y < drag.ay) drag.ay = drag.y;
    if (drag.axis !== 'down') drag.ay = drag.y;
    while (drag.y - drag.ay >= stepY) {
      if (E.moveDown(state)) drag.ay += stepY;
      else { drag.ay = drag.y; break; }
    }
  });

  function pointerEnd(e, cancelled) {
    var t = taps[e.pointerId];
    if (t) {
      delete taps[e.pointerId];
      if (!cancelled && playing() && isTap(t, e.clientX, e.clientY)) tapTurn();
      return;
    }
    if (!drag || drag.id !== e.pointerId) return;
    var wasTap = !cancelled && isTap(drag, e.clientX, e.clientY);
    drag = null;
    if (wasTap && playing()) tapTurn();
  }
  el.play.addEventListener('pointerup', function (e) { pointerEnd(e, false); });
  el.play.addEventListener('pointercancel', function (e) { pointerEnd(e, true); });

  // Stop iOS from treating touches on the play area as scrolling or selection.
  el.play.addEventListener('touchstart', function (e) { e.preventDefault(); }, { passive: false });

  // ---------- Drawing ----------

  var wellLayout = { cell: 0, dpr: 1 };

  function layout() {
    var r = el.play.getBoundingClientRect();
    if (!r.width || !r.height) return;
    var cell = Math.floor(Math.min((r.width - 16) / E.COLS, (r.height - 16) / E.ROWS));
    cell = Math.max(8, cell);
    var dpr = window.devicePixelRatio || 1;
    if (cell === wellLayout.cell && dpr === wellLayout.dpr) return;
    wellLayout = { cell: cell, dpr: dpr };
    var w = cell * E.COLS, h = cell * E.ROWS;
    el.well.style.width = w + 'px';
    el.well.style.height = h + 'px';
    el.well.width = Math.round(w * dpr);
    el.well.height = Math.round(h * dpr);
    el.next.width = Math.round(64 * dpr);
    el.next.height = Math.round(32 * dpr);
  }

  function shade(hex, amt) {
    // amt > 0 lightens toward white, < 0 darkens toward black.
    var n = parseInt(hex.slice(1), 16);
    var rgb = [n >> 16, (n >> 8) & 255, n & 255].map(function (v) {
      return Math.round(amt >= 0 ? v + (255 - v) * amt : v * (1 + amt));
    });
    return 'rgb(' + rgb.join(',') + ')';
  }

  // Rectangle path from (x0, y0) to (x1, y1) with its own radius per corner.
  function roundRect(ctx, x0, y0, x1, y1, tl, tr, br, bl) {
    ctx.beginPath();
    ctx.moveTo(x0 + tl, y0);
    ctx.lineTo(x1 - tr, y0);
    if (tr) ctx.arcTo(x1, y0, x1, y0 + tr, tr);
    ctx.lineTo(x1, y1 - br);
    if (br) ctx.arcTo(x1, y1, x1 - br, y1, br);
    ctx.lineTo(x0 + bl, y1);
    if (bl) ctx.arcTo(x0, y1, x0, y1 - bl, bl);
    ctx.lineTo(x0, y0 + tl);
    if (tl) ctx.arcTo(x0, y0, x0 + tl, y0, tl);
    ctx.closePath();
  }

  // ----- Pieces as single shapes -----
  // A piece (or what's left of one after clears) is drawn as one shape: the
  // union of its cells with a small gap around the outside only. Each cell adds
  // its part of the outline to one path: open sides are pulled in by the gap,
  // outside corners are rounded, and an inside corner (two joined sides with the
  // diagonal cell missing) gets a gap-sized notch so the gap runs evenly round
  // it. Filling the whole path at once leaves no seams between cells.

  // Add the outline of `cells` ([[x, y], ...] in cell units) to the current path.
  // g = gap, r = outside corner radius, oy = extra vertical offset (px).
  function addShape(ctx, cells, ox, oy, s, g, r) {
    var at = {};
    cells.forEach(function (c) { at[c[0] + ',' + c[1]] = true; });
    cells.forEach(function (c) {
      function has(dx, dy) { return !!at[(c[0] + dx) + ',' + (c[1] + dy)]; }
      var u = has(0, -1), rt = has(1, 0), d = has(0, 1), l = has(-1, 0);
      var X = ox + c[0] * s, Y = oy + c[1] * s;
      var x0 = X + (l ? 0 : g), x1 = X + s - (rt ? 0 : g);
      var y0 = Y + (u ? 0 : g), y1 = Y + s - (d ? 0 : g);
      // Each corner: 'round' (outside), 'notch' (inside) or 'square'.
      function kind(a, b, diag) { return !a && !b ? 'round' : a && b && !diag ? 'notch' : 'square'; }
      var tl = kind(u, l, has(-1, -1)), tr = kind(u, rt, has(1, -1));
      var br = kind(d, rt, has(1, 1)), bl = kind(d, l, has(-1, 1));
      // Clockwise from the top-left corner.
      if (tl === 'round') { ctx.moveTo(x0, y0 + r); ctx.arcTo(x0, y0, x0 + r, y0, r); }
      else if (tl === 'notch') { ctx.moveTo(x0, y0 + g); ctx.lineTo(x0 + g, y0 + g); ctx.lineTo(x0 + g, y0); }
      else ctx.moveTo(x0, y0);
      if (tr === 'round') { ctx.lineTo(x1 - r, y0); ctx.arcTo(x1, y0, x1, y0 + r, r); }
      else if (tr === 'notch') { ctx.lineTo(x1 - g, y0); ctx.lineTo(x1 - g, y0 + g); ctx.lineTo(x1, y0 + g); }
      else ctx.lineTo(x1, y0);
      if (br === 'round') { ctx.lineTo(x1, y1 - r); ctx.arcTo(x1, y1, x1 - r, y1, r); }
      else if (br === 'notch') { ctx.lineTo(x1, y1 - g); ctx.lineTo(x1 - g, y1 - g); ctx.lineTo(x1 - g, y1); }
      else ctx.lineTo(x1, y1);
      if (bl === 'round') { ctx.lineTo(x0 + r, y1); ctx.arcTo(x0, y1, x0, y1 - r, r); }
      else if (bl === 'notch') { ctx.lineTo(x0 + g, y1); ctx.lineTo(x0 + g, y1 - g); ctx.lineTo(x0, y1 - g); }
      else ctx.lineTo(x0, y1);
      ctx.closePath();
    });
  }

  function shapePath(ctx, cells, ox, oy, s, g, r) {
    ctx.beginPath();
    addShape(ctx, cells, ox, oy, s, g, r);
  }

  // A solid piece: darker lip along every bottom edge, light bevel along every
  // top edge. Both come from the shape itself shifted up or down, so they follow
  // every step of the outline.
  function drawPiece(ctx, cells, ox, oy, s, color) {
    var g = Math.max(1, s * 0.06), r = s * 0.2, lip = s * 0.1, bevel = s * 0.09;
    var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    cells.forEach(function (c) {
      minX = Math.min(minX, c[0]); maxX = Math.max(maxX, c[0]);
      minY = Math.min(minY, c[1]); maxY = Math.max(maxY, c[1]);
    });
    var bx = ox + minX * s, by = oy + minY * s, bw = (maxX - minX + 1) * s, bh = (maxY - minY + 1) * s;

    shapePath(ctx, cells, ox, oy, s, g, r);
    ctx.fillStyle = shade(color, -0.32);
    ctx.fill();
    ctx.save();
    ctx.clip();                                        // inside the piece...
    shapePath(ctx, cells, ox, oy - lip, s, g, r);
    ctx.clip();                                        // ...but not its bottom lip
    ctx.fillStyle = shade(color, 0.28);
    ctx.fillRect(bx, by, bw, bh);                      // bevel color...
    shapePath(ctx, cells, ox, oy + bevel, s, g, r);
    ctx.fillStyle = color;
    ctx.fill();                                        // ...left showing only along the top
    ctx.restore();
  }

  // Where the piece will land: a faint fill and one unbroken outline, made as
  // the shape minus the same shape pulled in by the line width.
  function drawGhost(ctx, cells, s, color) {
    var g = Math.max(1, s * 0.06), r = s * 0.2, w = Math.max(1.5, s * 0.07);
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.15;
    shapePath(ctx, cells, 0, 0, s, g, r);
    ctx.fill();
    ctx.globalAlpha = 0.75;
    ctx.beginPath();
    addShape(ctx, cells, 0, 0, s, g, r);
    addShape(ctx, cells, 0, 0, s, g + w, Math.max(0, r - w));
    ctx.fill('evenodd');
    ctx.globalAlpha = 1;
  }

  // The landed blocks, grouped back into pieces by their links.
  function boardPieces() {
    var seen = {}, groups = [];
    var steps = [[E.UP, 0, -1], [E.RIGHT, 1, 0], [E.DOWN, 0, 1], [E.LEFT, -1, 0]];
    for (var r = 0; r < E.ROWS; r++) {
      for (var c = 0; c < E.COLS; c++) {
        if (!state.board[r][c] || seen[c + ',' + r]) continue;
        var cells = [], stack = [[c, r]];
        seen[c + ',' + r] = true;
        while (stack.length) {
          var cur = stack.pop(), v = state.board[cur[1]][cur[0]], links = E.cellLinks(v);
          cells.push(cur);
          steps.forEach(function (st) {
            var nx = cur[0] + st[1], ny = cur[1] + st[2];
            if (!(links & st[0]) || seen[nx + ',' + ny] || ny < 0 || ny >= E.ROWS || !state.board[ny][nx]) return;
            seen[nx + ',' + ny] = true;
            stack.push([nx, ny]);
          });
        }
        groups.push({ type: E.cellType(state.board[r][c]), cells: cells });
      }
    }
    return groups;
  }

  function draw() {
    layout();
    var ctx = el.well.getContext('2d');
    if (!ctx) return;
    var s = wellLayout.cell, dpr = wellLayout.dpr, top = E.HIDDEN * s;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, s * E.COLS, s * E.ROWS);

    // The well, with a faint grid.
    ctx.fillStyle = WELL;
    var wr = Math.min(10, s * 0.35);
    roundRect(ctx, 0, top, s * E.COLS, s * E.ROWS, wr, wr, wr, wr);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.045)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (var c = 1; c < E.COLS; c++) { ctx.moveTo(c * s + 0.5, top); ctx.lineTo(c * s + 0.5, s * E.ROWS); }
    for (var r = E.HIDDEN + 1; r < E.ROWS; r++) { ctx.moveTo(0, r * s + 0.5); ctx.lineTo(s * E.COLS, r * s + 0.5); }
    ctx.stroke();

    var hidden = !state || paused || resumePending;
    drawNext(hidden);
    if (hidden) return; // paused: nothing to plan with

    var dim = state.over;
    boardPieces().forEach(function (p) { drawPiece(ctx, p.cells, 0, 0, s, dim ? '#7a7895' : COLORS[p.type]); });
    if (state.clearing) {
      var left = state.clearing.left / E.CLEAR_MS; // 1 -> 0
      ctx.fillStyle = 'rgba(255,255,255,' + (0.35 + 0.6 * Math.abs(Math.sin(left * Math.PI * 2))) + ')';
      state.clearing.rows.forEach(function (row) { ctx.fillRect(0, row * s, s * E.COLS, s); });
    }
    if (state.cur && !state.over) {
      var color = COLORS[state.cur.t];
      var gy = E.ghostY(state);
      if (gy !== state.cur.y) {
        drawGhost(ctx, E.pieceCells({ t: state.cur.t, r: state.cur.r, x: state.cur.x, y: gy }), s, color);
      }
      drawPiece(ctx, E.pieceCells(state.cur), 0, 0, s, color);
    }
  }

  function drawNext(hidden) {
    var ctx = el.next.getContext('2d');
    if (!ctx) return;
    var dpr = wellLayout.dpr || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, 64, 32);
    if (hidden || !state || state.over) return;
    var cells = E.CELLS[state.next][0];
    var minX = 9, maxX = -1, minY = 9, maxY = -1;
    cells.forEach(function (c) {
      minX = Math.min(minX, c[0]); maxX = Math.max(maxX, c[0]);
      minY = Math.min(minY, c[1]); maxY = Math.max(maxY, c[1]);
    });
    var s = 15, w = (maxX - minX + 1) * s, h = (maxY - minY + 1) * s;
    drawPiece(ctx, cells, (64 - w) / 2 - minX * s, (32 - h) / 2 - minY * s, s, COLORS[state.next]);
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
    el.overPanel.classList.toggle('hidden', !(state && state.over));
    el.pause.disabled = !state || state.over || paused || resumePending;
  }

  function updateStats() {
    if (!state) return;
    el.score.textContent = state.score.toLocaleString();
    el.lines.textContent = String(state.lines);
    el.level.textContent = String(E.level(state));
  }

  function refreshHome() {
    var ol = $('scores');
    ol.innerHTML = '';
    scores.forEach(function (e) {
      var li = document.createElement('li');
      if (e === latestEntry) li.className = 'latest';
      li.appendChild(span('s-score', e.score.toLocaleString()));
      li.appendChild(span('s-lines', e.lines + (e.lines === 1 ? ' line' : ' lines') +
        (e.level ? ' · lvl ' + e.level : '')));
      li.appendChild(span('s-date', formatDate(e.date)));
      ol.appendChild(li);
    });
    $('scores-empty').classList.toggle('hidden', scores.length > 0);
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

  $('btn-play').addEventListener('click', newGame);
  $('btn-again').addEventListener('click', newGame);
  $('btn-home').addEventListener('click', goHome);
  el.pause.addEventListener('click', pause);
  $('btn-resume').addEventListener('click', resumePlay);
  $('btn-quit').addEventListener('click', function () { el.modal.classList.remove('hidden'); });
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
    // A finished game, or one where no piece has landed yet, isn't worth resuming.
    if (!saved || saved.over || saved.pieces === 0) {
      store(SAVE_KEY, null);
      showScreen('home');
      return;
    }
    state = saved;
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
          keys.forEach(function (k) { if (k.indexOf('bf-') === 0) caches.delete(k); });
        }).catch(function () {});
      }
    } else {
      navigator.serviceWorker.register('sw.js').catch(function () { /* offline support unavailable */ });
    }
  }
})();
