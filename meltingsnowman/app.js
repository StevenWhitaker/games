(function () {
  'use strict';

  var APP_VERSION = '1.0.0';
  var E = window.MSEngine;
  var Snowman = window.MSSnowman;
  var ENTRIES = E.wordEntries(window.MSWords);
  var CATEGORIES = Object.keys(window.MSWords);
  var LEVEL_NAMES = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
  var SAVE_KEY = 'ms.game.v1';
  var SETTINGS_KEY = 'ms.settings.v1';
  var STATS_KEY = 'ms.stats.v1';
  var RECENT_KEY = 'ms.recent.v1';
  var RECENT_MAX = 150;
  var ANIM_MS = 900;
  var KEY_ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];

  function $(id) { return document.getElementById(id); }

  var el = {
    home: $('home'), setup: $('setup'), game: $('game'),
    scene: $('scene'), flakes: $('flakes'), word: $('word'), keys: $('keys'),
    missIcons: $('miss-icons'), missText: $('miss-text'), info: $('game-info'),
    result: $('result'), resultText: $('result-text'), resultSub: $('result-sub'), again: $('btn-again'),
    modal: $('modal'), resume: $('resume'),
    wordInput: $('word-input'), hintInput: $('hint-input'), eye: $('word-eye'), setupError: $('setup-error')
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
  // The difficulties to pick words from (at least one is needed to play). Starts with Easy.
  if (!Array.isArray(settings.levels)) settings.levels = LEVEL_NAMES[settings.level] ? [settings.level] : ['easy'];
  settings.levels = E.LEVELS.filter(function (l) { return settings.levels.indexOf(l) >= 0; });
  delete settings.level; // from before several could be chosen
  // The categories to pick words from (at least one is needed to play). Starts with all of them.
  if (!Array.isArray(settings.categories)) settings.categories = CATEGORIES.slice();
  settings.categories = CATEGORIES.filter(function (c) { return settings.categories.indexOf(c) >= 0; });
  delete settings.category; // from before several could be chosen

  // 1-player stats: the current and best winning streaks, and today's wins out of games played.
  var stats = load(STATS_KEY) || {};
  ['streak', 'best', 'dayWon', 'dayPlayed'].forEach(function (k) {
    stats[k] = Math.max(0, Math.floor(Number(stats[k]) || 0));
  });
  if (typeof stats.day !== 'string') stats.day = '';

  // Today's date on this phone, e.g. '2026-12-10'.
  function today() {
    var d = new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  // Starts a new day's count when the date has changed.
  function rollDay() {
    if (stats.day === today()) return;
    stats.day = today();
    stats.dayWon = 0;
    stats.dayPlayed = 0;
    store(STATS_KEY, stats);
  }

  function loadRecent() {
    var r = load(RECENT_KEY);
    return Array.isArray(r) ? r.filter(function (w) { return typeof w === 'string'; }) : [];
  }

  // ---------- Game state ----------

  // game = { mode: '1p' | '2p', word, level (1p), category (1p), hint (2p), guesses: [letters], recorded }
  // recorded = this game is already in the 1-player stats.
  var game = null;
  var resumePending = false; // the Resume dialog is up: no guessing until it's answered

  function saveGame() { store(SAVE_KEY, game); }
  function status() { return E.evaluate(game.word, game.guesses); }

  function startGame(g) {
    resumePending = false;
    game = g;
    clearFlakes();
    setScene(Snowman.settled(0), false);
    showScreen('game');
    saveGame();
    render(false);
  }

  function newOnePlayerGame() {
    var recent = loadRecent();
    var pick = E.pickWord(ENTRIES, settings.levels, settings.categories, recent);
    if (!pick) return;
    recent.push(pick.word);
    store(RECENT_KEY, recent.slice(-RECENT_MAX));
    startGame({ mode: '1p', word: pick.word, level: pick.level, category: pick.category, guesses: [], recorded: false });
  }

  // Rebuilds a saved game. Returns false if there's nothing worth resuming.
  function restoreGame(saved) {
    if (!saved || (saved.mode !== '1p' && saved.mode !== '2p') || !Array.isArray(saved.guesses)) return false;
    var v = E.validateWord(saved.word);
    if (!v.ok) return false;
    var guesses = [];
    for (var i = 0; i < saved.guesses.length; i++) {
      if (!E.canGuess(v.word, guesses, saved.guesses[i])) break;
      guesses.push(saved.guesses[i]);
    }
    game = {
      mode: saved.mode,
      word: v.word,
      guesses: guesses,
      recorded: !!saved.recorded
    };
    if (saved.mode === '1p') {
      game.level = LEVEL_NAMES[saved.level] ? saved.level : 'easy';
      game.category = CATEGORIES.indexOf(saved.category) >= 0 ? saved.category : '';
    } else {
      game.hint = typeof saved.hint === 'string' ? saved.hint.slice(0, 24) : '';
    }
    // A finished game, or one with no guesses yet, isn't worth resuming: start on the home screen.
    if (status().over || !guesses.length) { game = null; return false; }
    setScene(sceneFor(status()), false);
    showScreen('game');
    saveGame();
    resumePending = true;
    render(false);
    el.resume.classList.remove('hidden');
    return true;
  }

  // Adds a 1-player game to the stats (once): won, or lost (which includes quitting after a guess).
  function record(won) {
    if (!game || game.mode !== '1p' || game.recorded) return;
    game.recorded = true;
    rollDay();
    stats.dayPlayed++;
    if (won) {
      stats.dayWon++;
      stats.streak++;
      stats.best = Math.max(stats.best, stats.streak);
    } else {
      stats.streak = 0;
    }
    store(STATS_KEY, stats);
  }

  // Leaves the game. A 1-player game given up after a guess counts as a loss.
  function goHome() {
    if (game && game.guesses.length && !status().over) record(false);
    resumePending = false;
    el.resume.classList.add('hidden');
    el.modal.classList.add('hidden');
    game = null;
    clearFlakes();
    store(SAVE_KEY, null);
    showScreen('home');
  }

  function canPlay() { return !!game && !resumePending && !status().over; }

  function guess(letter) {
    if (!canPlay() || !E.canGuess(game.word, game.guesses, letter)) return;
    game.guesses.push(letter);
    var st = status();
    if (st.over) record(st.won);
    saveGame();
    render(true);
  }

  // ---------- The snowman ----------

  var shown = null;     // the scene settings drawn now
  var target = null;    // where it's heading
  var anim = null;      // { from, start }

  function sceneFor(st) {
    if (st.won) return Snowman.settled(st.misses.length, E.MAX_MISSES, { sunset: 1, mood: 1.3, happy: true });
    return Snowman.settled(st.misses.length, E.MAX_MISSES);
  }

  function drawScene(p) {
    shown = p;
    el.scene.innerHTML = Snowman.toSVG(Snowman.scene(p));
  }

  function between(a, b, t) {
    var p = { stages: b.stages, melt: a.melt + (b.melt - a.melt) * t, fall: {}, happy: false };
    Object.keys(b.fall).forEach(function (k) {
      var x = a.fall[k] || 0;
      p.fall[k] = x + (b.fall[k] - x) * t;
    });
    ['sunset', 'mood'].forEach(function (k) {
      if (a[k] === undefined && b[k] === undefined) return;
      var from = a[k] === undefined ? (k === 'mood' ? 1 - 1.8 * Math.min(1, a.melt * b.stages / (b.stages - 1)) : 0) : a[k];
      var to = b[k] === undefined ? from : b[k];
      p[k] = from + (to - from) * t;
    });
    return p;
  }

  // Moves the snowman to p: animated, or straight there.
  function setScene(p, animate) {
    if (target && JSON.stringify(target) === JSON.stringify(p)) return;
    target = p;
    var raf = window.requestAnimationFrame;
    if (!animate || !shown || !raf) { anim = null; drawScene(p); return; }
    anim = { from: shown, start: null };
    var mine = anim;
    raf(function step(now) {
      if (anim !== mine) return;
      if (mine.start === null) mine.start = now;
      var t = Math.min(1, (now - mine.start) / ANIM_MS);
      if (t >= 1) { anim = null; drawScene(target); return; }
      var e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      drawScene(between(mine.from, target, e));
      raf(step);
    });
  }

  function clearFlakes() { el.flakes.innerHTML = ''; }

  function letItSnow() {
    clearFlakes();
    for (var i = 0; i < 28; i++) {
      var f = document.createElement('span');
      f.className = 'flake';
      f.textContent = '❄';
      f.style.left = (Math.random() * 100).toFixed(1) + '%';
      f.style.fontSize = (10 + Math.random() * 14).toFixed(0) + 'px';
      f.style.animationDuration = (4 + Math.random() * 4).toFixed(2) + 's';
      f.style.animationDelay = (-Math.random() * 6).toFixed(2) + 's';
      el.flakes.appendChild(f);
    }
  }

  // ---------- Drawing the rest ----------

  function renderWord(st, fresh) {
    el.word.innerHTML = '';
    var parts = game.word.split(' ');
    var longest = Math.max.apply(null, parts.map(function (w) { return w.length; }));
    var avail = Math.min(window.innerWidth || 375, 520) - 28;
    var slot = Math.max(16, Math.min(38, Math.floor(avail / longest) - 4));
    el.word.style.setProperty('--slot', slot + 'px');
    var i = 0;
    parts.forEach(function (w) {
      var group = document.createElement('span');
      group.className = 'word-part';
      for (var k = 0; k < w.length; k++, i++) {
        var ch = w[k], s = document.createElement('span');
        if (!E.isLetter(ch)) {
          s.className = 'slot punct';
          s.textContent = ch;
        } else if (st.shown[i]) {
          s.className = 'slot' + (ch === fresh ? ' new' : '');
          s.textContent = ch;
        } else if (st.lost) {
          s.className = 'slot missed';
          s.textContent = ch;
        } else {
          s.className = 'slot blank';
        }
        group.appendChild(s);
      }
      i++; // the space
      el.word.appendChild(group);
    });
  }

  function renderKeys(st) {
    var buttons = el.keys.querySelectorAll('button');
    for (var i = 0; i < buttons.length; i++) {
      var b = buttons[i], l = b.getAttribute('data-letter');
      var tried = game.guesses.indexOf(l) >= 0;
      b.classList.toggle('hit', tried && st.hits.indexOf(l) >= 0);
      b.classList.toggle('miss', tried && st.misses.indexOf(l) >= 0);
      b.disabled = tried || st.over;
    }
  }

  function render(animate) {
    if (!game) return;
    var st = status();
    if (game.mode === '1p') el.info.textContent = (game.category ? game.category + ' · ' : '') + LEVEL_NAMES[game.level];
    else el.info.textContent = game.hint ? 'Hint: ' + game.hint : '2 Players';

    renderWord(st, animate ? game.guesses[game.guesses.length - 1] : '');
    renderKeys(st);

    // One snowflake per wrong guess allowed; they melt into puddles from the left.
    el.missIcons.innerHTML = '';
    var used = st.misses.length;
    for (var i = 0; i < E.MAX_MISSES; i++) {
      var icon = document.createElement('span');
      if (i < used) {
        icon.className = 'puddle' + (animate && i === used - 1 && game.guesses[game.guesses.length - 1] === st.misses[used - 1] ? ' new' : '');
      } else {
        icon.className = 'flake-icon';
        icon.textContent = '❄️';
      }
      el.missIcons.appendChild(icon);
    }
    el.missText.textContent = st.over ? '' : st.left === 1 ? '1 wrong guess left' : st.left + ' wrong guesses left';

    el.keys.classList.toggle('hidden', st.over);
    el.result.classList.toggle('hidden', !st.over);
    if (st.won) {
      el.resultText.textContent = game.mode === '1p' ? 'You saved the snowman!' : 'Guessed it! The snowman is saved.';
      var wrong = st.misses.length === 0 ? 'No wrong guesses!' : st.misses.length === 1 ? '1 wrong guess' : st.misses.length + ' wrong guesses';
      el.resultSub.textContent = wrong + (game.mode === '1p' && stats.streak > 1 ? ' · ' + stats.streak + ' wins in a row' : '');
    } else if (st.lost) {
      el.resultText.textContent = 'The snowman melted!';
      el.resultSub.textContent = ''; // the missing letters are shown in red above
    }
    el.again.textContent = game.mode === '2p' ? 'New Word' : 'Play Again';

    setScene(sceneFor(st), animate);
    if (st.won && !el.flakes.children.length) letItSnow();
  }

  function refreshHome() {
    var buttons = $('seg-level').querySelectorAll('button');
    for (var i = 0; i < buttons.length; i++) {
      var lv = settings.levels.indexOf(buttons[i].getAttribute('data-value')) >= 0;
      buttons[i].classList.toggle('active', lv);
      buttons[i].setAttribute('aria-pressed', lv ? 'true' : 'false');
    }
    var chips = $('cat-chips').querySelectorAll('button');
    for (var j = 0; j < chips.length; j++) {
      var on = settings.categories.indexOf(chips[j].getAttribute('data-value')) >= 0;
      chips[j].classList.toggle('active', on);
      chips[j].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    $('cat-all').textContent = settings.categories.length === CATEGORIES.length ? 'Deselect All' : 'Select All';
    var noLevel = !settings.levels.length, noCat = !settings.categories.length;
    $('btn-1p').disabled = noLevel || noCat;
    $('btn-1p').textContent = noLevel && noCat ? 'Pick a difficulty and a category'
      : noLevel ? 'Pick at least one difficulty' : noCat ? 'Pick at least one category' : 'Play';
    rollDay();
    $('stats').textContent = stats.dayPlayed || stats.best
      ? 'Today: won ' + stats.dayWon + ' of ' + stats.dayPlayed + ' · Streak ' + stats.streak + ' (best ' + stats.best + ')'
      : 'Guess letters to find the word. ' + E.MAX_MISSES + ' wrong guesses and the snowman is gone!';
  }

  function showScreen(name) {
    el.home.classList.toggle('hidden', name !== 'home');
    el.setup.classList.toggle('hidden', name !== 'setup');
    el.game.classList.toggle('hidden', name !== 'game');
    if (name === 'home') refreshHome();
  }

  // ---------- 2 players: the secret word ----------

  function openSetup() {
    el.wordInput.value = '';
    el.hintInput.value = '';
    el.setupError.textContent = '';
    setMasked(true);
    showScreen('setup');
    try { el.wordInput.focus(); } catch (e) { /* ignore */ }
  }

  function setMasked(on) {
    el.wordInput.classList.toggle('masked', on);
    el.eye.textContent = on ? 'Show' : 'Hide';
    el.eye.setAttribute('aria-label', on ? 'Show the word' : 'Hide the word');
  }

  function submitSetup() {
    var v = E.validateWord(el.wordInput.value);
    if (!v.ok) { el.setupError.textContent = v.error; return; }
    var hint = String(el.hintInput.value || '').replace(/\s+/g, ' ').trim().slice(0, 24);
    try { el.wordInput.blur(); el.hintInput.blur(); } catch (e) { /* ignore */ }
    startGame({ mode: '2p', word: v.word, hint: hint, guesses: [], recorded: false });
  }

  el.eye.addEventListener('click', function () { setMasked(!el.wordInput.classList.contains('masked')); });
  el.wordInput.addEventListener('input', function () { el.setupError.textContent = ''; });
  el.wordInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); el.hintInput.focus(); }
  });
  el.hintInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); submitSetup(); }
  });
  $('setup-go').addEventListener('click', submitSetup);
  $('setup-back').addEventListener('click', function () { showScreen('home'); });

  // ---------- Controls ----------

  KEY_ROWS.forEach(function (row) {
    var r = document.createElement('div');
    r.className = 'key-row';
    row.split('').forEach(function (l) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'key';
      b.textContent = l;
      b.setAttribute('data-letter', l);
      r.appendChild(b);
    });
    el.keys.appendChild(r);
  });

  el.keys.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (b && !b.disabled) guess(b.getAttribute('data-letter'));
  });

  // A computer keyboard works too.
  document.addEventListener('keydown', function (e) {
    if (!game || el.game.classList.contains('hidden') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (!el.modal.classList.contains('hidden') || !el.resume.classList.contains('hidden')) return;
    var k = String(e.key || '').toUpperCase();
    if (k.length === 1 && E.isLetter(k)) guess(k);
    else if (k === 'ENTER' && status().over) el.again.click();
  });

  $('seg-level').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    // Tap to turn each difficulty on or off.
    var l = b.getAttribute('data-value'), i = settings.levels.indexOf(l);
    if (i >= 0) settings.levels.splice(i, 1);
    else settings.levels = E.LEVELS.filter(function (x) { return x === l || settings.levels.indexOf(x) >= 0; });
    store(SETTINGS_KEY, settings);
    refreshHome();
  });

  // Category chips: tap to turn each on or off.
  CATEGORIES.forEach(function (c) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.textContent = c;
    b.setAttribute('data-value', c);
    $('cat-chips').appendChild(b);
  });
  $('cat-chips').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    var c = b.getAttribute('data-value'), i = settings.categories.indexOf(c);
    if (i >= 0) settings.categories.splice(i, 1);
    else settings.categories = CATEGORIES.filter(function (x) { return x === c || settings.categories.indexOf(x) >= 0; });
    store(SETTINGS_KEY, settings);
    refreshHome();
  });
  $('cat-all').addEventListener('click', function () {
    settings.categories = settings.categories.length === CATEGORIES.length ? [] : CATEGORIES.slice();
    store(SETTINGS_KEY, settings);
    refreshHome();
  });

  $('btn-1p').addEventListener('click', newOnePlayerGame);
  $('btn-2p').addEventListener('click', openSetup);

  el.again.addEventListener('click', function () {
    if (!game) return;
    if (game.mode === '2p') { game = null; store(SAVE_KEY, null); clearFlakes(); openSetup(); }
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
    render(false);
  });
  $('resume-new').addEventListener('click', goHome);

  window.addEventListener('resize', function () { if (game) renderWord(status()); });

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
          keys.forEach(function (k) { if (k.indexOf('ms-') === 0) caches.delete(k); });
        }).catch(function () {});
      }
    } else {
      navigator.serviceWorker.register('sw.js').catch(function () { /* offline support unavailable */ });
    }
  }
})();
