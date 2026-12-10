(function () {
  'use strict';

  var APP_VERSION = '1.0.1';
  var E = window.CBEngine;
  var LEVEL_NAMES = { easy: 'Easy', hard: 'Hard' };
  var LEVEL_DESC = {
    easy: E.GUESSES.easy + ' guesses. Each peg of a guess gets its own mark: the right color in the right spot, ' +
      'the right color in the wrong spot, or no match.',
    hard: E.GUESSES.hard + " guesses. You're told how many pegs are the right color in the right spot and how many " +
      "are the right color in the wrong spot, but not which ones."
  };
  var SAVE_KEY = 'cb.game.v1';
  var SETTINGS_KEY = 'cb.settings.v1';
  var DRAG_START = 6;   // px a finger moves before a press becomes a drag
  var TOUCH_LIFT = 38;  // px the dragged peg floats above a finger, so it isn't hidden under it

  function $(id) { return document.getElementById(id); }

  var el = {
    home: $('home'), setup: $('setup'), game: $('game'), board: $('board'),
    secret: $('secret'), rows: $('rows'), legend: $('legend'), info: $('game-info'),
    controls: $('controls'), palette: $('palette'), clear: $('btn-clear'), check: $('btn-check'),
    result: $('result'), resultText: $('result-text'), resultSub: $('result-sub'), again: $('btn-again'),
    modal: $('modal'), resume: $('resume'), ghost: $('ghost'),
    setupRow: $('setup-row'), setupPalette: $('setup-palette'), setupInfo: $('setup-info'),
    setupGo: $('setup-go'), setupClear: $('setup-clear'), eye: $('setup-eye')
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
  if (E.SLOT_CHOICES.indexOf(settings.slots) < 0) settings.slots = 4;
  if (!LEVEL_NAMES[settings.level]) settings.level = 'easy';

  // ---------- Pegs ----------

  // A symbol on each color, so they can be told apart without seeing color.
  function star() {
    var pts = [];
    for (var i = 0; i < 10; i++) {
      var r = i % 2 ? 2.7 : 6.4, a = Math.PI * (i / 5 - 0.5);
      pts.push((10 + r * Math.cos(a)).toFixed(2) + ' ' + (10.6 + r * Math.sin(a)).toFixed(2));
    }
    return '<path d="M' + pts.join(' L') + 'Z"/>';
  }
  var SYMBOLS = [
    '<circle cx="10" cy="10" r="4.3"/>',                       // red: dot
    '<path d="M10 4.4 L15.8 14.6 H4.2Z"/>',                    // orange: triangle
    '<rect x="5.6" y="5.6" width="8.8" height="8.8" rx="0.6"/>', // yellow: square
    '<path d="M10 3.6 L16.4 10 L10 16.4 L3.6 10Z"/>',          // green: diamond
    star(),                                                    // blue: star
    '<path d="M8.2 4.2h3.6v4h4v3.6h-4v4H8.2v-4h-4V8.2h4z"/>'   // purple: plus
  ];

  // A colored peg (or a covered one, for a hidden code).
  function makePeg(color, covered) {
    var p = document.createElement('span');
    if (covered) {
      p.className = 'peg covered';
      p.textContent = '?';
    } else {
      p.className = 'peg c-' + E.COLORS[color];
      p.setAttribute('data-color', String(color));
      p.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true">' + SYMBOLS[color] + '</svg>';
    }
    return p;
  }

  function makeHole(extra) {
    var h = document.createElement('span');
    h.className = 'hole' + (extra ? ' ' + extra : '');
    return h;
  }

  function buildPalette(box) {
    box.innerHTML = '';
    E.COLORS.forEach(function (name, c) {
      var p = makePeg(c);
      p.setAttribute('aria-label', name);
      box.appendChild(p);
    });
  }

  // ---------- Game state ----------

  // game = { mode: '1p' | '2p', slots, level, code: [colors], guesses: [[colors]],
  //          current: [color or null] (the row being filled in) }
  var game = null;
  var resumePending = false; // the Resume dialog is up: no playing until it's answered
  var fresh = false;         // the last guess was just checked: its marks pop in

  function saveGame() { store(SAVE_KEY, game); }
  function status() { return E.evaluate(game); }
  function emptyRow(n) { var r = []; for (var i = 0; i < n; i++) r.push(null); return r; }

  function startGame(mode, code) {
    resumePending = false;
    game = {
      mode: mode, slots: settings.slots, level: settings.level,
      code: code, guesses: [], current: emptyRow(settings.slots)
    };
    showScreen('game');
    saveGame();
    render(true);
  }

  function newOnePlayerGame() { startGame('1p', E.randomCode(settings.slots)); }

  // Rebuilds a saved game. Returns false if there's nothing worth resuming.
  function restoreGame(saved) {
    if (!saved || (saved.mode !== '1p' && saved.mode !== '2p') || !LEVEL_NAMES[saved.level]) return false;
    if (E.SLOT_CHOICES.indexOf(saved.slots) < 0 || !E.isCode(saved.code, saved.slots)) return false;
    if (!Array.isArray(saved.guesses)) return false;
    game = { mode: saved.mode, slots: saved.slots, level: saved.level, code: saved.code, guesses: [], current: null };
    for (var i = 0; i < saved.guesses.length; i++) {
      if (!E.canGuess(game, saved.guesses[i])) break;
      game.guesses.push(saved.guesses[i]);
    }
    var cur = Array.isArray(saved.current) ? saved.current : [];
    game.current = emptyRow(game.slots).map(function (x, k) { return E.isColor(cur[k]) ? cur[k] : null; });
    // A finished game, or one with no guesses yet, isn't worth resuming: start on the home screen.
    if (status().over || !game.guesses.length) { game = null; return false; }
    showScreen('game');
    saveGame();
    resumePending = true;
    render(true);
    el.resume.classList.remove('hidden');
    return true;
  }

  function goHome() {
    cancelDrag();
    resumePending = false;
    el.resume.classList.add('hidden');
    el.modal.classList.add('hidden');
    game = null;
    store(SAVE_KEY, null);
    showScreen('home');
  }

  function canPlay() { return !!game && !resumePending && !status().over; }

  function checkGuess() {
    if (!canPlay() || !E.canGuess(game, game.current)) return;
    game.guesses.push(game.current.slice());
    game.current = emptyRow(game.slots);
    fresh = true;
    saveGame();
    render();
    fresh = false;
  }

  function clearRow() {
    if (!canPlay()) return;
    game.current = emptyRow(game.slots);
    saveGame();
    render();
  }

  // ---------- Drawing ----------

  // Sizes the pegs so the code and every row fit on the screen without scrolling.
  var MAX_PEG = 52;
  var SETUP_PEG = 48;  // the code screen's pegs (style.css .setup-inner)
  var pegSize = 30;    // the game's pegs now, in px

  // Sizes the pegs to the screen's width (up to MAX_PEG); if the rows are then too tall
  // for the screen, they scroll.
  function fit() {
    if (!game) return;
    var w = el.board.clientWidth, hard = game.level === 'hard';
    // Across: the board's and row's padding, the row number, the pegs with the gaps
    // between them, and on Hard the box of marks beside them.
    var fixed = 12 + 8 + 16 + 8 + (hard ? (Math.ceil(game.slots / 2) * 15 + 3) + 8 : 0);
    var gap = 8;
    var peg = Math.floor((w - fixed - (game.slots - 1) * gap) / game.slots);
    if (peg < 36) { gap = 6; peg = Math.floor((w - fixed - (game.slots - 1) * gap) / game.slots); }
    // The colors to pick from are the same size, so all six must fit across too
    // (the palette is 4px narrower than the board, with 8px gaps).
    peg = Math.min(peg, Math.floor((w - 4 - 5 * 8) / 6));
    if (!(peg > 0)) peg = 30; // not laid out (yet)
    pegSize = Math.max(16, Math.min(MAX_PEG, peg));
    el.game.style.setProperty('--peg', pegSize + 'px');
    el.game.style.setProperty('--gap', gap + 'px');
  }

  // Scrolls the rows so the one being filled in (or, at the end, the last guess) is in view.
  function scrollToCurrent(smooth) {
    var st = status();
    var row = el.rows.children[st.over ? game.guesses.length - 1 : game.guesses.length];
    if (row && row.scrollIntoView) row.scrollIntoView({ block: 'nearest', behavior: smooth ? 'smooth' : 'auto' });
  }

  // A small black or white peg (or an empty hole) for the marks.
  function makeMark(kind) {
    var m = document.createElement('span');
    m.className = 'mark ' + kind;
    return m;
  }

  // One line of the board: the row number, the pegs, and on Hard the box of marks.
  // pegs: [color or null]; marks: the score, or null if not checked; active: the row being filled in.
  function makeLine(num, pegs, res, active, covered) {
    var row = document.createElement('div');
    row.className = 'row';
    var n = document.createElement('span');
    n.className = 'row-num';
    n.textContent = num;
    row.appendChild(n);

    var easy = game.level === 'easy';
    var box = document.createElement('div');
    box.className = 'pegs';
    for (var i = 0; i < game.slots; i++) {
      var hole = makeHole(active ? 'slot' : '');
      if (active) hole.setAttribute('data-slot', String(i));
      if (pegs[i] !== null && pegs[i] !== undefined) hole.appendChild(makePeg(pegs[i], covered));
      // Easy: each peg gets its own mark, as a badge on its corner (none for no match).
      if (easy && res && res.marks[i] !== 'none') hole.appendChild(makeMark(res.marks[i]));
      box.appendChild(hole);
    }
    row.appendChild(box);

    if (!easy) {
      // Hard: black for each right spot, then white for each right color in the wrong spot, in no particular order.
      var fb = document.createElement('div');
      fb.className = 'fb cols-' + Math.ceil(game.slots / 2);
      for (var k = 0; k < game.slots; k++) {
        fb.appendChild(makeMark(!res ? 'blank' : k < res.exact ? 'exact' : k < res.exact + res.near ? 'near' : 'blank'));
      }
      row.appendChild(fb);
    }
    return row;
  }

  function renderRow(r, st) {
    var done = r < game.guesses.length;
    var active = !done && r === game.guesses.length && !st.over;
    var pegs = done ? game.guesses[r] : active ? game.current : [];
    var row = makeLine(String(r + 1), pegs, done ? st.results[r] : null, active, false);
    if (active) row.classList.add('active');
    if (done && fresh && r === game.guesses.length - 1) row.classList.add('new');
    return row;
  }

  // jump: a game just shown, so scroll straight to its current row; otherwise scroll there smoothly.
  function render(jump) {
    if (!game) return;
    var st = status();
    var n = game.guesses.length;
    el.info.textContent = LEVEL_NAMES[game.level] + (st.over ? '' : ' · Guess ' + (n + 1) + ' of ' + st.max);

    // The secret code: covered until the game ends.
    el.secret.innerHTML = '';
    var line = makeLine('', game.code, null, false, !st.over);
    if (st.over) line.classList.add('open');
    el.secret.appendChild(line);

    // Where the row being filled in was on the screen, to keep it still (below).
    var anchor = -1, anchorTop = 0;
    if (!jump) {
      for (var a = 0; a < el.rows.children.length; a++) {
        if (el.rows.children[a].classList.contains('active')) {
          anchor = a;
          anchorTop = el.rows.children[a].getBoundingClientRect().top;
        }
      }
    }

    el.rows.className = 'rows ' + game.level;
    el.rows.innerHTML = '';
    for (var r = 0; r < st.max; r++) el.rows.appendChild(renderRow(r, st));

    el.legend.innerHTML = '<span class="mark exact"></span> Right spot <span class="sep"></span>' +
      '<span class="mark near"></span> Right color, wrong spot';

    var full = E.isCode(game.current, game.slots);
    var any = game.current.some(function (c) { return c !== null; });
    el.check.disabled = !full || resumePending;
    el.clear.disabled = !any || resumePending;

    el.controls.classList.toggle('hidden', st.over);
    el.result.classList.toggle('hidden', !st.over);
    if (st.won) {
      el.resultText.textContent = game.mode === '1p' ? 'You cracked the code!' : 'Code cracked!';
      el.resultSub.textContent = n === 1 ? 'In 1 guess. Amazing!' : 'In ' + n + ' guesses';
    } else if (st.lost) {
      el.resultText.textContent = 'Out of guesses!';
      el.resultSub.textContent = 'The secret code is shown at the top.';
    }
    el.again.textContent = game.mode === '2p' ? 'New Code' : 'Play Again';
    fit();
    // The board changes height when the result replaces the colors at the end. The rows are
    // anchored at the bottom, so that would shift them: keep the row just played where it was.
    if (anchor >= 0) {
      var moved = el.rows.children[anchor].getBoundingClientRect().top - anchorTop;
      if (moved) el.rows.scrollTop += moved;
    }
    scrollToCurrent(!jump);
  }

  function refreshHome() {
    setSeg('seg-slots', String(settings.slots));
    setSeg('seg-level', settings.level);
    $('level-desc').textContent = LEVEL_DESC[settings.level];
  }

  function setSeg(id, value) {
    var buttons = $(id).querySelectorAll('button');
    for (var i = 0; i < buttons.length; i++) {
      var on = buttons[i].getAttribute('data-value') === value;
      buttons[i].classList.toggle('active', on);
      buttons[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
  }

  function showScreen(name) {
    el.home.classList.toggle('hidden', name !== 'home');
    el.setup.classList.toggle('hidden', name !== 'setup');
    el.game.classList.toggle('hidden', name !== 'game');
    if (name === 'home') refreshHome();
  }

  // ---------- 2 players: the secret code ----------

  var setupCode = null; // [color or null]
  var masked = true;

  function openSetup() {
    setupCode = emptyRow(settings.slots);
    masked = true;
    el.setupInfo.textContent = LEVEL_NAMES[settings.level] + ' · ' + settings.slots + ' slots';
    showScreen('setup');
    renderSetup();
  }

  function renderSetup() {
    el.setupRow.innerHTML = '';
    setupCode.forEach(function (c, i) {
      var hole = makeHole('slot big');
      hole.setAttribute('data-slot', String(i));
      if (c !== null) hole.appendChild(makePeg(c, masked));
      el.setupRow.appendChild(hole);
    });
    el.eye.textContent = masked ? 'Show' : 'Hide';
    el.setupGo.disabled = !E.isCode(setupCode, settings.slots);
    el.setupClear.disabled = !setupCode.some(function (c) { return c !== null; });
  }

  el.eye.addEventListener('click', function () { masked = !masked; renderSetup(); });
  el.setupClear.addEventListener('click', function () { setupCode = emptyRow(settings.slots); renderSetup(); });
  el.setupGo.addEventListener('click', function () {
    if (!E.isCode(setupCode, settings.slots)) return;
    var code = setupCode.slice();
    setupCode = null;
    startGame('2p', code);
  });
  $('setup-back').addEventListener('click', function () { cancelDrag(); setupCode = null; showScreen('home'); });

  // ---------- Dragging pegs ----------

  // The row being filled in now: on the code screen, or the game's current guess.
  function editor() {
    if (setupCode && !el.setup.classList.contains('hidden')) {
      return { values: setupCode, box: el.setupRow, palette: el.setupPalette, changed: renderSetup };
    }
    if (canPlay() && !el.game.classList.contains('hidden')) {
      return { values: game.current, box: el.rows, palette: el.palette, changed: function () { saveGame(); render(); } };
    }
    return null;
  }

  function slotEls(ed) {
    var out = [];
    (function walk(n) {
      Array.prototype.forEach.call(n.children || [], function (c) {
        if (c.getAttribute && c.getAttribute('data-slot') !== null) out[Number(c.getAttribute('data-slot'))] = c;
        else walk(c);
      });
    })(ed.box);
    return out;
  }

  // The slot a dropped peg lands in (generously: near misses count), or -1.
  function slotAt(ed, x, y) {
    var best = -1, bestD = Infinity;
    slotEls(ed).forEach(function (s, i) {
      var b = s.getBoundingClientRect();
      var cx = (b.left + b.right) / 2, cy = (b.top + b.bottom) / 2;
      var padX = b.width * 0.15 + 4, padY = Math.max(14, b.height * 0.6);
      if (x < b.left - padX || x > b.right + padX || y < b.top - padY || y > b.bottom + padY) return;
      var d = (x - cx) * (x - cx) + (y - cy) * (y - cy);
      if (d < bestD) { bestD = d; best = i; }
    });
    return best;
  }

  // drag = { id (pointer), ed, color, from (slot it came from, or -1 for the palette), x0, y0, lift, moved, target }
  var drag = null;

  function startDrag(e) {
    if (drag || (e.button !== undefined && e.button > 0)) return;
    var ed = editor();
    if (!ed) return;
    var t = e.target;
    var from = -1, color = null;
    var slots = slotEls(ed);
    for (var n = t; n; n = n.parentNode) {
      var i = slots.indexOf(n);
      if (i >= 0) { if (ed.values[i] === null) return; from = i; color = ed.values[i]; break; }
      if (n.getAttribute && n.getAttribute('data-color') !== null && n.parentNode === ed.palette) {
        color = Number(n.getAttribute('data-color'));
        break;
      }
      if (n === ed.box || n === ed.palette) break;
    }
    if (color === null) return;
    if (e.preventDefault) e.preventDefault();
    drag = {
      id: e.pointerId, ed: ed, color: color, from: from, x0: e.clientX, y0: e.clientY,
      lift: e.pointerType === 'touch' ? TOUCH_LIFT : 0, moved: false, target: -1
    };
  }

  function setTarget(i) {
    var slots = slotEls(drag.ed);
    slots.forEach(function (s, k) { s.classList.toggle('target', k === i); });
    drag.target = i;
  }

  // Only the finger that picked the peg up moves it.
  function mine(e) { return drag && (drag.id === undefined || e.pointerId === undefined || e.pointerId === drag.id); }

  function moveDrag(e) {
    if (!mine(e)) return;
    var x = e.clientX, y = e.clientY;
    if (!drag.moved) {
      if (Math.abs(x - drag.x0) < DRAG_START && Math.abs(y - drag.y0) < DRAG_START) return;
      drag.moved = true;
      el.ghost.innerHTML = '';
      el.ghost.appendChild(makePeg(drag.color));
      el.ghost.style.setProperty('--peg', (drag.ed.box === el.setupRow ? SETUP_PEG : pegSize) + 'px');
      el.ghost.classList.remove('hidden');
      if (drag.from >= 0) slotEls(drag.ed)[drag.from].classList.add('lifted');
    }
    var gy = y - drag.lift;
    el.ghost.style.transform = 'translate(' + x + 'px, ' + gy + 'px) translate(-50%, -50%)';
    setTarget(slotAt(drag.ed, x, gy));
  }

  function endDrag(e) {
    if (!mine(e)) return;
    var d = drag, v = d.ed.values;
    if (!d.moved) {
      // A tap on a color puts it in the first empty slot; a tap on a placed peg takes it out.
      if (d.from < 0) {
        var empty = v.indexOf(null);
        if (empty >= 0) v[empty] = d.color;
      } else {
        v[d.from] = null;
      }
    } else {
      var to = slotAt(d.ed, e.clientX, e.clientY - d.lift);
      if (d.from < 0) {
        if (to >= 0) v[to] = d.color;
      } else if (to < 0) {
        v[d.from] = null;              // dragged off the row: taken out
      } else if (to !== d.from) {
        var other = v[to];             // onto another slot: they swap (or it just moves)
        v[to] = d.color;
        v[d.from] = other;
      }
    }
    cancelDrag();
    d.ed.changed();
  }

  function cancelDrag() {
    if (!drag) return;
    var slots = slotEls(drag.ed);
    slots.forEach(function (s) { s.classList.remove('target'); s.classList.remove('lifted'); });
    drag = null;
    el.ghost.classList.add('hidden');
    el.ghost.innerHTML = '';
  }

  [el.palette, el.setupPalette, el.rows, el.setupRow].forEach(function (box) {
    box.addEventListener('pointerdown', startDrag);
  });
  document.addEventListener('pointermove', moveDrag);
  document.addEventListener('pointerup', endDrag);
  document.addEventListener('pointercancel', function (e) {
    if (!mine(e)) return;
    var ed = drag.ed;
    cancelDrag();
    if (ed) ed.changed();
  });

  // ---------- Controls ----------

  buildPalette(el.palette);
  buildPalette(el.setupPalette);

  el.check.addEventListener('click', checkGuess);
  el.clear.addEventListener('click', clearRow);

  // A computer keyboard works too: 1-6 add a color, Backspace takes the last one out, Enter checks.
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || drag) return;
    if (!el.modal.classList.contains('hidden') || !el.resume.classList.contains('hidden')) return;
    var ed = editor();
    var k = String(e.key || '');
    if (ed && /^[1-6]$/.test(k)) {
      var empty = ed.values.indexOf(null);
      if (empty >= 0) { ed.values[empty] = Number(k) - 1; ed.changed(); }
    } else if (ed && k === 'Backspace') {
      for (var i = ed.values.length - 1; i >= 0; i--) if (ed.values[i] !== null) { ed.values[i] = null; ed.changed(); break; }
    } else if (k === 'Enter') {
      if (game && !el.game.classList.contains('hidden')) {
        if (status().over) el.again.click(); else checkGuess();
      } else if (ed) el.setupGo.click();
    }
  });

  function bindSeg(id, onPick) {
    $(id).addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      onPick(b.getAttribute('data-value'));
      store(SETTINGS_KEY, settings);
      refreshHome();
    });
  }
  bindSeg('seg-slots', function (v) { if (E.SLOT_CHOICES.indexOf(Number(v)) >= 0) settings.slots = Number(v); });
  bindSeg('seg-level', function (v) { if (LEVEL_NAMES[v]) settings.level = v; });

  $('btn-1p').addEventListener('click', newOnePlayerGame);
  $('btn-2p').addEventListener('click', openSetup);

  el.again.addEventListener('click', function () {
    if (!game) return;
    if (game.mode === '2p') { game = null; store(SAVE_KEY, null); openSetup(); }
    else newOnePlayerGame();
  });
  $('btn-home').addEventListener('click', goHome);

  $('btn-quit').addEventListener('click', function () {
    if (!game) return;
    if (status().over || !game.guesses.length) goHome(); // nothing to lose
    else el.modal.classList.remove('hidden');
  });
  $('modal-cancel').addEventListener('click', function () { el.modal.classList.add('hidden'); });
  $('modal-ok').addEventListener('click', goHome);

  $('resume-ok').addEventListener('click', function () {
    el.resume.classList.add('hidden');
    resumePending = false;
    render();
  });
  $('resume-new').addEventListener('click', goHome);

  window.addEventListener('resize', fit);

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
          keys.forEach(function (k) { if (k.indexOf('cb-') === 0) caches.delete(k); });
        }).catch(function () {});
      }
    } else {
      navigator.serviceWorker.register('sw.js').catch(function () { /* offline support unavailable */ });
    }
  }
})();
