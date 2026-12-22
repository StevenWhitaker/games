/*
 * Sugar Shift app: screens, the board (drawing, animation, swipes), saving and high scores.
 * The rules live in engine.js; the drawing of sweets and scenery in art.js.
 */
(function () {
  'use strict';

  var APP_VERSION = '0.3.4';
  var E = window.Engine, A = window.Art;
  function $(id) { return document.getElementById(id); }

  // ---------- Storage ----------

  var KEY = { setup: 'sugarshift.rush.setup', scores: 'sugarshift.rush.scores', save: 'sugarshift.rush.save',
    clearKinds: 'sugarshift.clear.kinds', clearDay: 'sugarshift.clear.day', clearMonth: 'sugarshift.clear.month', clearSave: 'sugarshift.clear.save',
    trailSave: 'sugarshift.trail.save', betaSave: 'sugarshift.beta.save', trailProgress: 'sugarshift.trail.progress', betaProgress: 'sugarshift.beta.progress',
    trailTries: 'sugarshift.trail.tries', trailHints: 'sugarshift.trail.hints', betaHints: 'sugarshift.beta.hints',
    trailEpoch: 'sugarshift.trail.epoch', trailScroll: 'sugarshift.trail.scroll',
    freshProgress: 'sugarshift.fresh.progress', freshSave: 'sugarshift.fresh.save', freshAnnounced: 'sugarshift.fresh.announced' };
  function load(key) { try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; } }
  function store(key, value) {
    try {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify(value));
    } catch (e) { /* storage full or blocked: play on without saving */ }
  }

  var setup = load(KEY.setup) || {};
  if ([20, 30, 40].indexOf(setup.moves) < 0) setup.moves = 20;
  if ([4, 5, 6].indexOf(setup.kinds) < 0) setup.kinds = 5;
  setup.shaped = !!setup.shaped; setup.dust = !!setup.dust;

  // A setup: moves, kinds of sweets (Easy 4 / Medium 5 / Hard 6) and gimmicks. Each keeps its own top 10.
  function setupKey(s) { return 'm' + s.moves + '-k' + s.kinds + (s.shaped ? '-shaped' : '') + (s.dust ? '-dust' : ''); }
  // Scores from before difficulties were all with 6 kinds of sweets: they become Hard. 10-move games are gone.
  (function () {
    var all = load(KEY.scores), changed = false;
    if (!all) return;
    Object.keys(all).forEach(function (k) {
      if (k.indexOf('-k') >= 0) return;
      var m = /^m(\d+)(.*)$/.exec(k);
      if (m && m[1] !== '10') all['m' + m[1] + '-k6' + m[2]] = all[k];
      delete all[k]; changed = true;
    });
    if (changed) store(KEY.scores, all);
  })();
  function allScores() { return load(KEY.scores) || {}; }
  function scoresFor(s) { return allScores()[setupKey(s)] || []; }

  function today() {
    var d = new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function monthKey(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2); }
  var MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function shortDate(iso) { var p = iso.split('-'); return MONTHS[+p[1] - 1] + ' ' + (+p[2]); }
  function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  // Adds a finished game's score; returns its place (1-10) or 0 if it didn't make the list.
  function addScore(s, score) {
    var all = allScores(), key = setupKey(s), list = all[key] || [];
    var entry = { score: score, date: today(), at: Date.now() };
    list.push(entry);
    list.sort(function (a, b) { return b.score - a.score || a.at - b.at; });
    list = list.slice(0, 10);
    all[key] = list;
    store(KEY.scores, all);
    var place = list.indexOf(entry);
    return place < 0 ? 0 : place + 1;
  }

  // ---------- Clear-out results ----------
  // A result is { left, turns, stars }: fewer sweets left is better, then fewer moves (shown as moves; saved as turns).
  // (Results from before stars were added have no stars.)
  function better(a, b) { return !b || a.left < b.left || (a.left === b.left && a.turns < b.turns); }
  // Daily and Random keep today's best for each kind count; older days are dropped.
  function dayBests(date) { var d = load(KEY.clearDay); return d && d.date === date ? d.best : {}; }
  // The month's boards keep each board's best until the month changes.
  function monthBests(month) { var m = load(KEY.clearMonth); return m && m.month === month ? m.best : {}; }
  function recordClear(ctx, res) {
    var old, rec;
    if (ctx.type === 'month') {
      rec = { month: ctx.month, best: monthBests(ctx.month) };
      old = rec.best[ctx.index]; if (better(res, old)) rec.best[ctx.index] = res;
      store(KEY.clearMonth, rec);
    } else {
      rec = { date: ctx.date, best: dayBests(ctx.date) };
      var k = ctx.type + ctx.kinds;
      old = rec.best[k]; if (better(res, old)) rec.best[k] = res;
      if (ctx.date === today()) store(KEY.clearDay, rec); // a Daily dealt yesterday counts for yesterday: gone now
    }
    return { old: old, isBest: better(res, old) };
  }
  function bestFor(ctx) {
    if (ctx.type === 'month') return monthBests(ctx.month)[ctx.index];
    return dayBests(ctx.date)[ctx.type + ctx.kinds];
  }
  function starsOf(r) { return r.stars !== undefined ? r.stars : r.left === 0 ? 3 : undefined; }
  function plural(n, word) { return n + ' ' + word + (n === 1 ? '' : 's'); }
  function describe(r) { return r.left === 0 ? 'Cleared in ' + plural(r.turns, 'move') : r.left + ' left in ' + plural(r.turns, 'move'); }

  function monthSlot(d) { return (d.getFullYear() * 12 + d.getMonth()) % window.Boards.list.length; }
  var DIFF = { 4: ['Easy', '#5cb85c'], 5: ['Medium', '#f2a71b'], 6: ['Hard', '#e2574c'] };

  // ---------- Screens ----------

  var dpr = window.devicePixelRatio || 1;
  var current = 'home';
  function show(name) {
    ['home', 'rush', 'clear', 'trail', 'fresh', 'beta', 'game'].forEach(function (s) { $(s).classList.toggle('hidden', s !== name); });
    current = name;
    if (name === 'rush') renderRush();
    if (name === 'clear') renderClear();
    if (name === 'beta') renderBeta();
    if (name === 'fresh') renderFresh();
    if (name === 'trail') renderTrail();
    if (name === 'home') { freshButton(); fitHome(); announceFresh(); }
    if (name === 'game') { layout(); drawScene(); }
  }

  function toast(text, ms) { // shows for ms (1.6 s by default)
    var t = $('toast');
    t.textContent = text; t.classList.remove('hidden');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(function () { t.classList.add('hidden'); }, ms || 1600);
  }

  var confirmOk = null;
  // opts (optional): { cancel: label, onCancel: fn, safe: true for a friendly OK button instead of red,
  //   stack: true to put the buttons one above the other, OK on top }
  var confirmCancel = null, confirmAlt = null;
  function confirmBox(title, text, okLabel, onOk, opts) {
    opts = opts || {};
    $('confirm-title').textContent = title; $('confirm-text').textContent = text;
    $('confirm-text').classList.toggle('hidden', !text);
    $('confirm-ok').textContent = okLabel; confirmOk = onOk;
    $('confirm-ok').className = 'pill-btn ' + (opts.safe ? 'go' : 'danger');
    $('confirm-cancel').textContent = opts.cancel || 'Cancel'; confirmCancel = opts.onCancel || null;
    // A third choice (opts.alt = { label, fn }), shown between the two
    confirmAlt = opts.alt ? opts.alt.fn : null;
    $('confirm-alt').classList.toggle('hidden', !opts.alt);
    if (opts.alt) $('confirm-alt').textContent = opts.alt.label;
    $('confirm-buttons').classList.toggle('stack', !!opts.stack);
    $('confirm').classList.remove('hidden');
  }
  $('confirm-cancel').addEventListener('click', function () {
    $('confirm').classList.add('hidden');
    var f = confirmCancel; confirmOk = confirmCancel = confirmAlt = null; if (f) f();
  });
  $('confirm-alt').addEventListener('click', function () {
    $('confirm').classList.add('hidden');
    var f = confirmAlt; confirmOk = confirmCancel = confirmAlt = null; if (f) f();
  });
  $('confirm-ok').addEventListener('click', function () {
    $('confirm').classList.add('hidden');
    var f = confirmOk; confirmOk = confirmCancel = confirmAlt = null; if (f) f();
  });

  // Icing drips under each header, in its color.
  function drips(head) {
    var col = head.getAttribute('data-color'), R = A.rand(col.length * 7 + 3), W = 375;
    head.style.background = col;
    var d = 'M0 0 H375 V6';
    for (var x0 = W; x0 > 0;) {
      var w = 22 + R() * 26, dep = 6 + R() * 16, m = x0 - w / 2;
      d += ' C' + (x0 - 3) + ' 6 ' + (m + 7) + ' ' + (dep - 2) + ' ' + m + ' ' + dep + ' C' + (m - 7) + ' ' + (dep - 2) + ' ' + (x0 - w + 3) + ' 6 ' + Math.max(0, x0 - w) + ' 6';
      x0 -= w;
    }
    head.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 375 26" preserveAspectRatio="none"><path d="' + d + ' V0 Z" fill="' + col + '"/></svg>');
  }

  // ---------- Home ----------

  // The logo's sweets, perched around the icing plaque: [sweet, size, x and y of its
  // middle from the logo's middle, tilt].
  var LOGO = [['crystal', 48, -155, -39, -16], ['gumdrop', 28, -48, -58, -10], ['bear', 36, 95, -49, 6], ['cookie', 32, 161, -63, 14],
    ['mint', 34, -150, 42, 0], ['donut', 46, 148, 40, 12], ['cupcake', 28, -22, 48, -8]];
  function buildLogo() {
    var logo = $('logo');
    LOGO.forEach(function (s) {
      var c = A.icon(s[0], s[1]), half = s[1] * 0.75;
      c.style.left = 'calc(50% + ' + (s[2] - half) + 'px)';
      c.style.top = 'calc(50% + ' + (s[3] - half) + 'px)';
      c.style.transform = 'rotate(' + s[4] + 'deg)';
      logo.appendChild(c);
    });
  }
  function plateIcons() {
    document.querySelectorAll('.mode[data-icon]').forEach(function (b) {
      b.querySelector('.plate').appendChild(A.icon(b.getAttribute('data-icon'), +b.getAttribute('data-size')));
    });
  }

  $('go-rush').addEventListener('click', function () { show('rush'); });
  $('go-clear').addEventListener('click', function () { show('clear'); });
  $('go-trail').addEventListener('click', function () { show('trail'); });
  $('go-beta').addEventListener('click', function () { show('beta'); });
  $('go-fresh').addEventListener('click', function () {
    if (freshOpen()) show('fresh'); else toast('Beat World 1 of Sweet Tooth Trail to open Fresh Batch!', 3600);
  });

  // The modes below the Trail are all as tall as the tallest of them; when they don't all fit on the
  // screen (like the iPhone 7 with Beta showing), they get a little shorter and closer (#home.tight).
  function fitHome() {
    var home = $('home'), page = home.querySelector('.page'), bs = [].slice.call(page.querySelectorAll('.mode:not(.big)'));
    if (!page.clientHeight) return; // (not measurable while hidden)
    function even() {
      bs.forEach(function (b) { b.style.minHeight = ''; });
      var h = Math.max.apply(null, bs.map(function (b) { return b.offsetHeight; }));
      bs.forEach(function (b) { b.style.minHeight = h + 'px'; });
    }
    home.classList.remove('tight'); even();
    if (page.scrollHeight > page.clientHeight) { home.classList.add('tight'); even(); }
  }

  // ---------- Score Rush setup ----------

  function gimmickIcons() {
    function ctxOf(c) { c.width = c.height = 34 * dpr; var x = c.getContext('2d'); x.scale(dpr, dpr); return x; }
    // Shaped Boards: a tiny board with its corners and middle cut out
    var x = ctxOf($('icon-shaped')), m = ['.###.', '#####', '##.##', '#####', '.###.'], c = 6.4;
    m.forEach(function (row, j) { row.split('').forEach(function (ch, i) { if (ch === '#') { x.fillStyle = '#9a6a3c'; x.fillRect(1 + i * c - 0.6, 1 + j * c - 0.6, c + 1.2, c + 1.2); } }); });
    m.forEach(function (row, j) { row.split('').forEach(function (ch, i) { if (ch === '#') { x.fillStyle = (i + j) % 2 ? '#fbeedd' : '#e9cfa8'; x.fillRect(1 + i * c + 0.5, 1 + j * c + 0.5, c - 1, c - 1); } }); });
    // Sugar Dust: a 2 x 2 patch of board with dust, and a gumdrop on one spot
    var y = ctxOf($('icon-dust')), C = 16;
    y.fillStyle = '#d9bf9a'; y.fillRect(0, 0, 34, 34);
    for (var j = 0; j < 2; j++) for (var i = 0; i < 2; i++) { y.fillStyle = (i + j) % 2 ? '#f3e4d0' : '#ecd9c0'; y.fillRect(1 + i * C, 1 + j * C, C, C); }
    A.dust(y, 1, 1, C, 2, 3); A.dust(y, 1 + C, 1, C, 1, 4); A.dust(y, 1, 1 + C, C, 1, 5); A.dust(y, 1 + C, 1 + C, C, 2, 6);
    var g = A.baked('gumdrop', C * 0.9, dpr);
    y.drawImage(g, 1 + C * 1.5 - C * 0.675, 1 + C * 1.5 - C * 0.675, C * 1.35, C * 1.35);
  }

  function renderRush() {
    document.querySelectorAll('#seg-moves button').forEach(function (b) { b.classList.toggle('on', +b.getAttribute('data-value') === setup.moves); });
    document.querySelectorAll('#seg-rush-kinds button').forEach(function (b) { b.classList.toggle('on', +b.getAttribute('data-value') === setup.kinds); });
    $('tog-shaped').classList.toggle('on', setup.shaped);
    $('tog-dust').classList.toggle('on', setup.dust);
    var list = scoresFor(setup), t = $('rush-scores');
    if (!list.length) t.innerHTML = '<tr><td class="empty" colspan="3">No scores yet. Play a game!</td></tr>';
    else t.innerHTML = list.map(function (e, n) {
      return '<tr' + (e.at === lastAt ? ' class="new"' : '') + '><td><span class="rank' + (n < 3 ? ' r' + (n + 1) : '') + '">' + (n + 1) + '</span></td><td>' +
        fmt(e.score) + '</td><td>' + shortDate(e.date) + '</td></tr>';
    }).join('');
    var save = load(KEY.save);
    $('rush-resume').classList.toggle('hidden', !save);
    if (save) {
      var s = save.state, bits = [DIFF[s.kindSet.length] ? DIFF[s.kindSet.length][0] : '', s.moves + ' moves'].filter(Boolean);
      if (s.shaped) bits.push('Shaped'); if (s.dustOn) bits.push('Dust');
      $('rush-resume-info').textContent = bits.join(' · ') + ' — ' + s.movesLeft + ' left, ' + fmt(s.score) + ' pts';
    }
  }
  var lastAt = 0;

  document.querySelectorAll('#seg-moves button').forEach(function (b) {
    b.addEventListener('click', function () { setup.moves = +b.getAttribute('data-value'); store(KEY.setup, setup); renderRush(); });
  });
  document.querySelectorAll('#seg-rush-kinds button').forEach(function (b) {
    b.addEventListener('click', function () { setup.kinds = +b.getAttribute('data-value'); store(KEY.setup, setup); renderRush(); });
  });
  $('tog-shaped').addEventListener('click', function () { setup.shaped = !setup.shaped; store(KEY.setup, setup); renderRush(); });
  $('tog-dust').addEventListener('click', function () { setup.dust = !setup.dust; store(KEY.setup, setup); renderRush(); });
  $('rush-back').addEventListener('click', function () { show('home'); });
  $('rush-resume-btn').addEventListener('click', function () {
    var save = load(KEY.save);
    if (save) startGame(save.state, { mode: 'rush' });
  });
  $('rush-play').addEventListener('click', function () {
    if (load(KEY.save)) {
      confirmBox('Start a new game?', 'The game in progress will be lost.', 'New Game', function () { store(KEY.save, null); newRush(); });
    } else newRush();
  });

  function newRush() {
    // A random set of that many sweets each game
    startGame(E.newGame({ mode: 'rush', moves: setup.moves, shaped: setup.shaped, dust: setup.dust, kinds: setup.kinds }), { mode: 'rush' });
  }

  // ---------- Clear-out screen ----------

  var clearKinds = load(KEY.clearKinds);
  if ([4, 5, 6].indexOf(clearKinds) < 0) clearKinds = 5;

  function ttlIcons() {
    document.querySelectorAll('[data-ttl-icon]').forEach(function (b) {
      var t = b.querySelector('.ttl'); t.insertBefore(A.icon(b.getAttribute('data-ttl-icon'), 26), t.firstChild);
    });
  }

  function renderClear() {
    var now = new Date(), date = today(), month = monthKey(now);
    document.querySelectorAll('#seg-kinds button').forEach(function (b) { b.classList.toggle('on', +b.getAttribute('data-value') === clearKinds); });
    var day = dayBests(date);
    [['daily', 'daily-best'], ['random', 'random-best']].forEach(function (d) {
      var r = day[d[0] + clearKinds];
      var s = r && starsOf(r), tile = $('clear-' + d[0]), chk = tile.querySelector('.chk');
      // 3 stars or an all clear today: beaten, with a check like the monthly boards
      if (s === 3 && !chk) { chk = document.createElement('span'); chk.className = 'chk'; chk.textContent = '✓'; tile.appendChild(chk); }
      if (s !== 3 && chk) chk.remove();
      // Before playing: what the board is. After: a shorter reminder, then today's best (moves are in the end dialog).
      // All three difficulties' captions sit in the same spot with only this one shown, so the tile keeps the
      // height of the longest and the screen doesn't jump when switching difficulty.
      $(d[1]).innerHTML = window.Boards.kinds.map(function (k) {
        var r = day[d[0] + k], s = r && starsOf(r);
        var cap = !r ? (d[0] === 'daily' ? 'Today\'s board, guaranteed to be clearable' : 'A new board every time, not always clearable') :
          (d[0] === 'daily' ? 'Always clearable' : 'Maybe clearable') + '<br>Best: ' +
          (r.left === 0 ? '<span class="clear-badge">✦ All clear</span>' : r.left + ' left' + (s !== undefined ? ' <span class="stars">' + starText(s) + '</span>' : ''));
        return '<span class="cap' + (k === clearKinds ? '' : ' off') + '"' + (k === clearKinds ? '' : ' aria-hidden="true"') + '>' + cap + '</span>';
      }).join('');
    });
    // This month's boards
    var bests = monthBests(month), seeds = window.Boards.list[monthSlot(now)], per = window.Boards.per;
    var next = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    $('month-name').textContent = MONTH_NAMES[now.getMonth()] + ' boards';
    $('month-note').innerHTML = 'Every board can be cleared to 0. New set ' + MONTHS[next.getMonth()] + '&nbsp;1.';
    var html = '', total = 0, totalClears = 0;
    window.Boards.kinds.forEach(function (k, g) {
      var cells = '', got = 0, clears = 0;
      for (var i = g * per; i < (g + 1) * per && i < seeds.length; i++) {
        var b = bests[i], cleared = b && b.left === 0, s = b && starsOf(b);
        got += s || 0; if (cleared) clears++;
        cells += '<button type="button" class="fb' + (cleared ? ' clear' : s === 3 ? ' three' : '') + '" data-index="' + i + '">' + (i + 1) +
          (!b ? '<small></small>' : s !== undefined ? '<span class="stars">' + starText(s) + '</span>' : '<small>' + b.left + ' left</small>') +
          (s === 3 ? '<span class="chk">✓</span>' : '') + '</button>'; // 3 stars or an all clear: beaten, like a level
      }
      total += got; totalClears += clears;
      html += '<div class="diff"><b style="background:' + DIFF[k][1] + '">' + DIFF[k][0].toUpperCase() + '</b>' + k + ' kinds of sweets<span class="n">' + got + ' / ' + per * 3 + ' ★' + (clears ? ' · ' + clears + ' ✦' : '') + '</span></div>' +
        '<div class="boards">' + cells + '</div>';
    });
    $('month-boards').innerHTML = html;
    $('clear').style.setProperty('--sync', -Math.round(performance.now()) + 'ms');
    $('month-count').textContent = total + ' / ' + seeds.length * 3 + ' ★' + (totalClears ? ' · ' + totalClears + ' ✦' : '');
    // Resume
    var save = load(KEY.clearSave);
    $('clear-resume').classList.toggle('hidden', !save);
    if (save) $('clear-resume-info').textContent = titleFor(save.ctx) + ' — ' + E.piecesLeft(save.state) + ' left, ' + plural(save.state.movesUsed, 'move');
  }

  function titleFor(ctx) {
    if (ctx.type === 'month') { var p = ctx.month.split('-'); return MONTH_NAMES[+p[1] - 1] + ' #' + (ctx.index + 1); }
    return (ctx.type === 'daily' ? 'Daily' : 'Random') + ' · ' + DIFF[ctx.kinds][0];
  }

  // The board's star targets (most sweets left for 1, 2, 3 stars), worked out once and kept in ctx.
  function clearTargets(ctx) {
    if (!ctx.stars) ctx.stars = E.clearStars(clearGame(ctx));
    return ctx.stars;
  }
  function clearGame(ctx) {
    var opts = { mode: 'clear', moves: 0, kinds: ctx.kinds, seed: ctx.seed, refill: false };
    return E.newGame(opts);
  }
  // Starts a Clear-out board, after asking if it would replace a game in progress.
  function playClear(ctx) {
    function go() { store(KEY.clearSave, null); startGame(clearGame(ctx), { mode: 'clear', ctx: ctx }); }
    if (load(KEY.clearSave)) confirmBox('Start a new board?', 'The board in progress will be lost.', 'New Board', go);
    else go();
  }
  // Today's Daily: from dailies.js (each proven clearable), the same for everyone on a given day.
  function dailySeed(date, kinds) {
    var D = window.Dailies, p = date.split('-'), s = D.start.split('-');
    var n = Math.round((Date.UTC(+p[0], +p[1] - 1, +p[2]) - Date.UTC(+s[0], +s[1] - 1, +s[2])) / 86400000);
    return D.list[((n % D.list.length) + D.list.length) % D.list.length][D.kinds.indexOf(kinds)];
  }
  function dailyCtx() { var d = today(); return { type: 'daily', kinds: clearKinds, date: d, seed: dailySeed(d, clearKinds) }; }
  function randomCtx() { return { type: 'random', kinds: clearKinds, date: today(), seed: Math.floor(Math.random() * 4294967296) }; }
  function monthCtx(i) {
    var now = new Date(), B = window.Boards;
    return { type: 'month', kinds: B.kinds[Math.floor(i / B.per)], month: monthKey(now), index: i, seed: B.list[monthSlot(now)][i] };
  }

  document.querySelectorAll('#seg-kinds button').forEach(function (b) {
    b.addEventListener('click', function () { clearKinds = +b.getAttribute('data-value'); store(KEY.clearKinds, clearKinds); renderClear(); });
  });
  $('clear-back').addEventListener('click', function () { show('home'); });
  $('clear-daily').addEventListener('click', function () { playClear(dailyCtx()); });
  $('clear-random').addEventListener('click', function () { playClear(randomCtx()); });
  $('month-boards').addEventListener('click', function (ev) {
    var b = ev.target.closest('.fb');
    if (b) playClear(monthCtx(+b.getAttribute('data-index')));
  });
  $('clear-resume-btn').addEventListener('click', function () {
    var save = load(KEY.clearSave);
    if (save) startGame(save.state, { mode: 'clear', ctx: save.ctx });
  });

  // ---------- Sweet Tooth levels (the Trail and Beta) ----------

  var LV = window.Levels, LEVELS = [], BY_ID = {};
  LV.stages.forEach(function (stg, s) {
    stg.levels.forEach(function (lv, l) {
      var e = { lv: lv, s: s, l: l, n: s * 5 + l + 1, ch: l === 4, stage: stg };
      LEVELS.push(e); BY_ID[lv.id] = e;
    });
  });
  // ?trail=all shows every level on the Trail (to preview the map before levels move there).
  var previewTrail = /[?&]trail=all(&|$)/.test(location.search);
  function trailIds() { return previewTrail ? LEVELS.map(function (e) { return e.lv.id; }) : LV.trail.filter(function (id) { return BY_ID[id]; }); }
  // Beta: the levels not yet on the Trail
  // A world is 10 stages; its last level is the world's finale
  function lastStage(e) { return e.s >= 0 && e.s % 10 === 9; }
  function isFinale(e) { return lastStage(e) && e.l === 4; }
  function betaIds() { return LEVELS.map(function (e) { return e.lv.id; }).filter(function (id) { return LV.trail.indexOf(id) < 0; }); }
  // A level's fingerprint: any change to it (moves, goals, stars, board...) changes this
  function levelHash(lv) {
    var t = JSON.stringify(lv, function (k, v) { return k === 'firstTry' ? undefined : v; }), h = 5381;
    for (var i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0;
    return h.toString(36);
  }
  // When levels move to the Trail, it starts over, fresh: no stars, tries, level in progress or tip
  // cards seen from before. (TRAIL_EPOCH goes up each time levels join the Trail with a reset.)
  var TRAIL_EPOCH = 1;
  if (load(KEY.trailEpoch) !== TRAIL_EPOCH) {
    [KEY.trailProgress, KEY.trailTries, KEY.trailSave, KEY.trailHints, KEY.trailScroll].forEach(function (k) { store(k, null); });
    store(KEY.trailEpoch, TRAIL_EPOCH);
  }
  // A Beta level's stars (and a Beta game in progress) last only while the level stays the same: once
  // it changes in any way, or moves to the Trail, they're dropped.
  (function () {
    var prog = load(KEY.betaProgress), beta = betaIds(), changed = false;
    function current(id, h) { return beta.indexOf(id) >= 0 && h === levelHash(BY_ID[id].lv); }
    if (prog) Object.keys(prog).forEach(function (id) { if (!current(id, prog[id].h)) { delete prog[id]; changed = true; } });
    if (changed) store(KEY.betaProgress, prog);
    var save = load(KEY.betaSave);
    if (save && !current(save.ctx.id, save.h)) store(KEY.betaSave, null);
  })();
  var WORLDS = ['The Bakery', 'Chocolate River', 'Candy Cane Forest', 'Frosty Parlor'];
  function starText(n) { return '★★★'.slice(0, n) + '<span class="off">' + '★★★'.slice(n) + '</span>'; }

  function progressKey(list) { return { trail: KEY.trailProgress, beta: KEY.betaProgress, fresh: KEY.freshProgress }[list]; }
  function progress(list) { return load(progressKey(list)) || {}; }
  function levelNumber(ctx) { return ctx.list === 'trail' ? trailIds().indexOf(ctx.id) + 1 : BY_ID[ctx.id].n; }
  // A level's name: "Level 12", "Beta Level 34", "Batch 7 · Level 3" or "Baker's Dozen Challenge"
  function levelTitle(ctx) {
    var e = BY_ID[ctx.id];
    if (ctx.list === 'fresh') return e.dozen ? 'Baker\'s Dozen Challenge' : freshName(e);
    return (ctx.list === 'beta' ? 'Beta Level ' : 'Level ') + levelNumber(ctx);
  }
  // Each list's color for its Play and Next buttons
  function listColor(list) { return { trail: 'm-pink', beta: 'm-slate', fresh: 'm-grape' }[list]; }
  function kindIdx(name) { return E.KINDS.indexOf(name); }
  function levelGame(lv) {
    return E.newGame({
      mode: 'level', moves: lv.moves, seed: lv.seed, rows: lv.shape, dustRows: lv.dust, specials: lv.specials, place: lv.place,
      start: lv.start, boost: lv.boost, dustPoints: lv.dustPoints,
      kindSet: lv.sweets.split(' ').map(kindIdx).sort(function (a, b) { return a - b; }),
      goals: lv.goals.map(function (g) { return { t: g.t, n: g.n, k: g.k ? kindIdx(g.k) : undefined, s: g.s }; })
    });
  }
  // ---------- Skipping a Trail level after many losses ----------
  // Losses in a row on each Trail level not yet beaten: { id: { n, asked } }. Cleared on a win or a skip.
  var MERCY = { normal: 10, challenge: 15 };
  function tries() { return load(KEY.trailTries) || {}; }
  function triesFor(id) { return tries()[id] || { n: 0, asked: false }; }
  function setTries(id, t) { var all = tries(); if (t) all[id] = t; else delete all[id]; store(KEY.trailTries, all); }
  // Whether the player may skip this level: a Trail level not yet beaten or skipped, not the last
  // one out, after enough losses.
  function canSkip(ctx) {
    if (ctx.list !== 'trail' || progress('trail')[ctx.id] || !nextCtx(ctx)) return false;
    return triesFor(ctx.id).n >= (BY_ID[ctx.id].ch ? MERCY.challenge : MERCY.normal);
  }
  // The one-time offer; after that, a Skip Level button stays on the intro and the loss screen.
  function offerSkip(ctx, onKeep) {
    var t = triesFor(ctx.id); t.asked = true; setTries(ctx.id, t);
    confirmBox('Stuck on this one?', 'You\'ve tried Level ' + levelNumber(ctx) + ' ' + t.n + ' times. Want to skip ahead to Level ' +
      levelNumber(nextCtx(ctx)) + '? You can come back anytime.', 'Skip Level', function () { skipLevel(ctx); },
      { cancel: 'Keep Trying', onCancel: onKeep, safe: true, stack: true });
  }
  function skipLevel(ctx) {
    var all = progress('trail'); all[ctx.id] = { stars: 0, score: 0, skipped: true }; store(KEY.trailProgress, all);
    setTries(ctx.id, null);
    var save = load(KEY.trailSave); if (save && save.ctx.id === ctx.id) store(KEY.trailSave, null);
    $('end').classList.add('hidden'); $('intro').classList.add('hidden');
    game = null; show('trail');
    openIntro(nextCtx(ctx));
  }

  // The level after this one in the same list, if any.
  function nextCtx(ctx) {
    var ids = ctx.list === 'trail' ? trailIds() : ctx.list === 'fresh' ? freshOpenIds() : betaIds();
    var i = ids.indexOf(ctx.id);
    return i >= 0 && i + 1 < ids.length ? { list: ctx.list, id: ids[i + 1] } : null;
  }

  // Goal pictures: a sweet, a special, or a patch of sugar dust.
  function dustIcon(size) {
    var c = document.createElement('canvas'); c.width = c.height = Math.round(size * dpr);
    c.style.width = c.style.height = size + 'px';
    var x = c.getContext('2d'); x.scale(dpr, dpr);
    x.fillStyle = '#ecd9c0'; A.rr(x, 0, 0, size, size, size * 0.22); x.fill();
    x.save(); A.rr(x, 0, 0, size, size, size * 0.22); x.clip(); A.dust(x, 0, 0, size, 2, 7); x.restore();
    return c;
  }
  function goalIcon(g, size, lv) {
    if (g.t === 'collect') return A.icon(g.k, size);
    if (g.t === 'dust') return dustIcon(size * 0.95);
    if (g.t === 'make' || g.t === 'use') {
      var k = lv.sweets.split(' ')[1];
      return A.icon(g.s === 'crystal' ? 'crystal' : (g.s === 'stick' ? 'row' : 'bomb') + ':' + k, size);
    }
    return null;
  }
  var SWEET_NAMES = { cookie: ['Cookie', 'Cookies'], donut: ['Donut', 'Donuts'], mint: ['Peppermint', 'Peppermints'],
    gumdrop: ['Gumdrop', 'Gumdrops'], cupcake: ['Cupcake', 'Cupcakes'], cotton: ['Cotton Candy', 'Cotton Candy'], bear: ['Gummy Bear', 'Gummy Bears'] };
  var MAKE_NAMES = { stick: ['Zip Drop', 'Zip Drops'], bomb: ['Flame Drop', 'Flame Drops'], crystal: ['Sugar Crystal', 'Sugar Crystals'] };
  function goalText(g) {
    if (g.t === 'score') return 'Score ' + fmt(g.n) + ' points';
    if (g.t === 'collect') return 'Collect ' + g.n + ' ' + SWEET_NAMES[g.k][g.n === 1 ? 0 : 1];
    if (g.t === 'dust') return 'Clear all the sugar dust';
    return (g.t === 'use' ? 'Set off ' : 'Make ') + g.n + ' ' + MAKE_NAMES[g.s][g.n === 1 ? 0 : 1];
  }

  // A level where some specials score double says so: "Zip Drops score double points here!"
  function boostNote(lv) {
    if (!lv.boost) return null;
    var names = lv.boost.map(function (s) { return MAKE_NAMES[s][1]; });
    var el = document.createElement('div'); el.className = 'boost-note';
    el.innerHTML = '<span class="boost-x">×2</span><span></span>';
    el.lastChild.textContent = names.length >= 3 ? 'Every special scores double points here!' : names.join(' and ') + ' score double points here!';
    return el;
  }

  // ---------- Before a level ----------

  // If any goal is too long for one line (like "Collect 100 Cotton Candy" on a small phone), every goal in the
  // list gets the same slightly smaller text, so they still match
  function fitGoals(box) {
    var texts = [].slice.call(box.querySelectorAll('.gl-text'));
    if (!texts.length) return;
    texts.forEach(function (t) { t.style.fontSize = ''; t.style.whiteSpace = 'nowrap'; });
    var fs = parseFloat(getComputedStyle(texts[0]).fontSize), room = box.clientWidth;
    function tooWide() { return texts.some(function (t) { return t.parentNode.offsetWidth > room; }); }
    while (tooWide() && fs > 13) { fs -= 0.5; texts.forEach(function (t) { t.style.fontSize = fs + 'px'; }); }
    texts.forEach(function (t) { t.style.whiteSpace = ''; });
  }

  var introCtx = null;
  function openIntro(ctx) {
    if (canSkip(ctx) && !triesFor(ctx.id).asked) { offerSkip(ctx, function () { openIntro(ctx); }); return; }
    var e = BY_ID[ctx.id], lv = e.lv;
    introCtx = ctx;
    $('intro-title').textContent = levelTitle(ctx);
    $('intro-ch').classList.toggle('hidden', !e.ch);
    var finale = ctx.list === 'trail' && isFinale(e);
    $('intro-ch').textContent = finale ? 'Finale' : 'Challenge'; $('intro-ch').classList.toggle('fin', finale);
    $('intro-stage').textContent = ctx.list === 'fresh' ? freshWhen(e) : finale ? 'World ' + (Math.floor(e.s / 10) + 1) + ' Finale' : 'Stage ' + (e.s + 1) + ' · ' + e.stage.name;
    var box = $('intro-goals'); box.innerHTML = '';
    lv.goals.forEach(function (g) {
      var line = document.createElement('div'); line.className = 'goal-line';
      var tx = document.createElement('span'); tx.className = 'gl-text'; tx.textContent = goalText(g); line.appendChild(tx);
      var ic = goalIcon(g, 26, lv); if (ic) line.appendChild(ic);
      box.appendChild(line);
    });
    $('intro-moves').textContent = 'in ' + lv.moves + ' moves';
    var bn = boostNote(lv); $('intro-boost').innerHTML = ''; if (bn) $('intro-boost').appendChild(bn);
    $('intro-boost').classList.toggle('hidden', !bn);
    var best = progress(ctx.list)[ctx.id];
    $('intro-best').innerHTML = starText(best ? best.stars : 0);
    var save = load(saveKeyOf(ctx.list)), same = save && save.ctx.id === ctx.id;
    $('intro-play').textContent = same ? 'Resume' : 'Play';
    $('intro-play').className = 'mode center-label ' + listColor(ctx.list);
    $('intro-restart').classList.toggle('hidden', !same);
    $('intro-skip').classList.toggle('hidden', !canSkip(ctx));
    $('intro').classList.remove('hidden');
    fitGoals($('intro-goals'));
  }
  $('intro-cancel').addEventListener('click', function () { $('intro').classList.add('hidden'); });
  $('intro-play').addEventListener('click', function () {
    var ctx = introCtx, save = load(saveKeyOf(ctx.list));
    $('intro').classList.add('hidden');
    if (save && save.ctx.id === ctx.id) { startLevel(ctx, save.state); return; }
    if (save) {
      confirmBox('Start this level?', 'Your game on ' + levelTitle(save.ctx) + ' will be lost.', 'Start', function () { startLevel(ctx); });
    } else startLevel(ctx);
  });
  $('intro-skip').addEventListener('click', function () { skipLevel(introCtx); });
  $('intro-restart').addEventListener('click', function () {
    var ctx = introCtx;
    $('intro').classList.add('hidden');
    confirmBox('Start over?', 'Your moves so far on this level will be lost.', 'Start Over', function () { startLevel(ctx); });
  });

  // Tip cards seen, kept apart for the Trail and Beta: { name: true }. They used to be shared (before
  // v0.1.11), when only Beta had levels, so those go to Beta.
  function hintsKey(list) { return list === 'trail' ? KEY.trailHints : KEY.betaHints; }
  (function () {
    var old = load('sugarshift.hints');
    if (old) { if (!load(KEY.betaHints)) store(KEY.betaHints, old); store('sugarshift.hints', null); }
  })();
  function startLevel(ctx, state) {
    var e = BY_ID[ctx.id];
    centerTrailOn(ctx);
    startGame(state || levelGame(e.lv), { mode: ctx.list, ctx: ctx });
    if (game.movesUsed === 0 && e.lv.teachMove) { hint = e.lv.teachMove; hintKeep = true; kick(); }
    var seen = load(hintsKey(ctx.list)) || {};
    // A level's own hint card (like combos), or the stage's on its first level
    var hk = e.lv.hint || (e.l === 0 ? e.stage.hint : null);
    if (hk && !seen[hk] && HINTS[hk]) showHint(hk, ctx.list);
  }

  // ---------- Hint cards (once, at the start of each stage) ----------

  var HINTS = {
    swap: { title: 'How to play', pics: ['cookie', 'cookie', 'cookie'],
      text: 'Swap two adjacent sweets to line up 3 or more of a kind. Meet the level\'s goals before moves run out!' },
    stick: { title: 'Zip Drops', pics: ['row:donut', 'col:mint'],
      text: 'Match 4 in a row to make a Zip Drop. Match it to set it off: it zips across its whole row (lime) or column (teal).' },
    bomb: { title: 'Flame Drops & Crystals', pics: ['bomb:cookie', 'crystal'],
      text: 'Match in an L or T shape for a Flame Drop, which clears the sweets around it. Match 5 in a row for a Sugar Crystal: swap it with a sweet to clear every one of that sweet.' },
    shape: { title: 'Shaped Boards', pics: ['@shape'],
      text: 'Some boards have holes. Sweets fall straight past a hole, and no match can cross one.' },
    dust: { title: 'Sugar Dust', pics: ['@dust'],
      text: 'Sugar dust sits under the sweets. A match on top of it (or a blast) clears a layer. Thick patches take two.' },
    combo: { title: 'Combos', pics: ['row:donut', '@plus', 'col:donut'],
      text: 'Swap two specials together for a combo! Two Zip Drops fire a whole row and a whole column at once.' },
    combo2: { title: 'More Combos', pics: ['row:cupcake', '@plus', 'bomb:bear'],
      text: 'A Zip Drop and a Flame Drop fire three rows and three columns at once. There are other combos as well; tap ? at the bottom of the screen for the full list.' },
    combo3: { title: 'Big Combos', pics: ['bomb:cookie', '@plus', 'bomb:donut'],
      text: 'Swap two Flame Drops together to clear the whole 5 × 5 around them, sugar dust and all!' },
    sweep: { title: 'Sugar Sweep', pics: ['col:cupcake', '@dust', 'bomb:cookie'],
      text: 'Specials make short work of thick dust: a Zip Drop clears a layer on every spot along its line, and a Flame Drop on every spot around it. Two Flame Drops together clear all of it in their 5 × 5!' },
    combo4: { title: 'Crystal Combos', pics: ['crystal', '@plus', 'row:bear'],
      text: 'Swap a Sugar Crystal with a Zip Drop or Flame Drop: every sweet of that kind turns into that special, and they all go off. Two Crystals together clear the whole board!' }
  };
  function showHint(name, list) {
    var h = HINTS[name], pics = $('hint-pics');
    $('hint-title').textContent = h.title; $('hint-text').textContent = h.text;
    pics.innerHTML = '';
    h.pics.forEach(function (p) {
      if (p === '@plus') { var s = document.createElement('b'); s.textContent = '+'; s.style.fontSize = '26px'; pics.appendChild(s); }
      else if (p === '@dust') pics.appendChild(dustIcon(48));
      else if (p === '@shape') { var c = $('icon-shaped').cloneNode(); c.getContext('2d').drawImage($('icon-shaped'), 0, 0); c.style.width = c.style.height = '48px'; pics.appendChild(c); }
      else pics.appendChild(A.icon(p, 40));
    });
    $('hint').classList.remove('hidden');
    $('hint-ok').onclick = function () {
      $('hint').classList.add('hidden');
      var seen = load(hintsKey(list)) || {}; seen[name] = true; store(hintsKey(list), seen);
    };
  }

  // ---------- Specials guide: the ? button while playing ----------

  var GUIDE = [
    ['Making them'],
    [['donut', 'donut', 'donut', 'donut'], '<strong>4 in a row</strong> makes a <strong>Zip Drop</strong>, pointing the way the match ran.'],
    [['row:donut', 'col:donut'], 'Match a Zip Drop to set it off: a lime one clears its whole <strong>row</strong>, a teal one its whole <strong>column</strong>.'],
    [['bomb:cookie'], 'An <strong>L or T</strong> shape makes a <strong>Flame Drop</strong>. Set off, it clears the 3 × 3 around it.'],
    [['crystal'], '<strong>5 in a row</strong> makes a <strong>Sugar Crystal</strong>. Swap it with a sweet to clear every one of that sweet.'],
    [['@blast'], 'A special caught in a blast goes off too. A crystal set off that way clears the sweet there\'s the most of.'],
    ['Combos: swap two specials'],
    [['row:cookie', '+', 'col:donut'], 'Zip + Zip: a whole row <strong>and</strong> a whole column.'],
    [['row:cookie', '+', 'bomb:donut'], 'Zip + Flame: <strong>3 rows and 3 columns</strong> at once.'],
    [['bomb:cookie', '+', 'bomb:donut'], 'Flame + Flame: clears the <strong>5 × 5</strong> around it, sugar dust and all.'],
    [['crystal', '+', 'row:donut'], 'Crystal + Zip or Flame: every sweet of that kind <strong>turns into that special</strong>, and they all go off.'],
    [['crystal', '+', 'crystal'], 'Crystal + Crystal: clears the <strong>whole board</strong>.']
  ];
  function buildGuide() {
    var list = $('guide-list');
    if (list.firstChild) return;
    GUIDE.forEach(function (g) {
      if (g.length === 1) { var h = document.createElement('h4'); h.textContent = g[0]; list.appendChild(h); return; }
      var row = document.createElement('div'), pics = document.createElement('div'), text = document.createElement('div');
      var n = g[0].filter(function (p) { return p !== '+'; }).length, size = n >= 4 ? 20 : n === 3 ? 24 : 28;
      row.className = 'guide-row'; pics.className = 'guide-pics' + (n >= 4 ? ' four' : '');
      g[0].forEach(function (p) {
        if (p === '+') { var b = document.createElement('b'); b.textContent = '+'; pics.appendChild(b); }
        else if (p === '@blast') { ['bomb:mint', 'col:cupcake'].forEach(function (q) { pics.appendChild(A.icon(q, 28)); }); }
        else pics.appendChild(A.icon(p, size));
      });
      text.innerHTML = g[1];
      row.appendChild(pics); row.appendChild(text); list.appendChild(row);
    });
  }
  $('help').addEventListener('click', function () {
    if (!game) return;
    buildGuide(); clearTimeout(idle.timer);
    $('guide').classList.remove('hidden');
  });
  $('guide-ok').addEventListener('click', function () { $('guide').classList.add('hidden'); idle(); });

  // Tapping the middle box of the top bar shows more: a level's goals, a Clear-out board's star targets,
  // or Score Rush's top 10 with this game's score placed among them.
  function openInfo() {
    if (!game || game.over) return;
    renderInfo();
    clearTimeout(idle.timer);
    $('goals-dlg').classList.remove('hidden');
    fitGoals($('goals-list'));
  }
  // Fills the Goals box; also called while it's open, so points and goals keep up with a chain reaction
  function renderInfo() {
    var box = $('goals-list'), table = $('goals-scores'), foot;
    box.innerHTML = ''; table.innerHTML = '';
    box.classList.toggle('hidden', meta.mode === 'rush'); table.classList.toggle('hidden', meta.mode !== 'rush');
    // A goal: a row of [lead] text [picture] (long text wraps beside the picture), then how far there is to go
    function line(text, icon, prog, met, lead) {
      var el = document.createElement('div'); el.className = 'goal-item' + (met ? ' met' : '') + (icon ? ' pic' : '');
      var row = document.createElement('div'); row.className = 'goal-line'; el.appendChild(row);
      if (lead) row.appendChild(lead);
      var tx = document.createElement('span'); tx.className = 'gl-text'; tx.textContent = text; row.appendChild(tx);
      if (icon) row.appendChild(icon);
      if (prog !== null) { var p = document.createElement('span'); p.className = 'goal-prog'; p.textContent = met ? '✓ Done' : prog; el.appendChild(p); }
      box.appendChild(el);
    }
    if (isLevel()) {
      var lv = BY_ID[meta.ctx.id].lv;
      $('goals-title').textContent = 'Goals';
      game.goals.forEach(function (g, i) {
        // Counted the way the goal box counts: how many are still needed
        if (g.t === 'score') line(goalText(lv.goals[i]), null, fmt(g.n - shownScore) + ' more points', shownScore >= g.n);
        else line(goalText(lv.goals[i]), goalIcon(lv.goals[i], 26, lv), (g.n - shownGot[i]) + ' to go', shownGot[i] >= g.n);
      });
      var bnote = boostNote(lv); if (bnote) box.appendChild(bnote);
      // What each star takes: points on a score level, otherwise moves to spare when the goals are met
      var h = document.createElement('h4'); h.className = 'info-head'; h.textContent = 'Stars'; box.appendChild(h);
      var scored = game.goals.some(function (g) { return g.t === 'score'; });
      [0, 1, 2].forEach(function (n) {
        var star = document.createElement('span'); star.className = 'info-star'; star.textContent = '★★★'.slice(0, n + 1);
        var need = lv.stars[n];
        if (scored) { line(fmt(need) + ' points', null, fmt(need - shownScore) + ' more points', shownScore >= need, star); return; }
        // Meet the goals within a fixed number of moves; underneath, how many of those are left
        var within = game.moves - need, left = within - game.movesUsed;
        line('Within ' + plural(within, 'move'), null, left > 0 ? plural(left, 'move') + ' left' : 'No moves left', false, star);
        if (left <= 0) box.lastChild.classList.add('off');
      });
      // Same units as the star lines: moves used against "within", moves left against points
      foot = scored ? plural(game.movesLeft, 'move') + ' left' : plural(game.movesUsed, 'move') + ' used';
    } else if (meta.mode === 'clear') {
      var t = meta.ctx.stars;
      $('goals-title').textContent = 'Stars';
      [0, 1, 2].forEach(function (n) {
        var star = document.createElement('span'); star.className = 'info-star'; star.textContent = '★★★'.slice(0, n + 1);
        line(t[n] + ' or fewer left', null, (shownLeft - t[n]) + ' more to clear', shownLeft <= t[n], star);
      });
      foot = plural(shownLeft, 'sweet') + ' left'; // moves used don't count toward stars (they're in the top bar)
    } else {
      // This game's score goes where it would place if the game ended now; up to 11 rows
      var list = scoresFor(gameSetup).slice(0, 10), rows = [], placed = false;
      list.forEach(function (e) {
        if (!placed && shownScore > e.score) { rows.push(null); placed = true; }
        rows.push(e);
      });
      if (!placed) rows.push(null);
      $('goals-title').textContent = 'High Scores';
      table.innerHTML = rows.map(function (e, n) {
        var rank = '<span class="rank' + (n < 3 ? ' r' + (n + 1) : '') + '">' + (n + 1) + '</span>';
        return e ? '<tr><td>' + rank + '</td><td>' + fmt(e.score) + '</td><td>' + shortDate(e.date) + '</td></tr>' :
          '<tr class="now"><td>' + rank + '</td><td>' + fmt(shownScore) + '</td><td>This game</td></tr>';
      }).join('');
      foot = 'Top 10 for ' + (DIFF[gameSetup.kinds] ? DIFF[gameSetup.kinds][0] + ' · ' : '') + gameSetup.moves + ' moves' +
        (gameSetup.shaped ? ' · Shaped' : '') + (gameSetup.dust ? ' · Dust' : '');
    }
    $('goals-moves').textContent = foot;
  }
  ['hud-goal-box', 'hud-best-box'].forEach(function (id) {
    $(id).addEventListener('click', openInfo);
    $(id).addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openInfo(); } });
  });
  $('goals-ok').addEventListener('click', function () { $('goals-dlg').classList.add('hidden'); idle(); });

  // ---------- Sweet Tooth Beta: every level, all open ----------

  function renderBeta() {
    var prog = progress('beta'), html = '', beta = betaIds();
    LV.stages.forEach(function (stg, s) {
      var lvs = stg.levels.filter(function (lv) { return beta.indexOf(lv.id) >= 0; });
      if (!lvs.length) return;
      html += '<div class="stg">' + (s + 1) + '. ' + stg.name + '</div><div class="lv-row">';
      lvs.forEach(function (lv) {
        var e = BY_ID[lv.id], b = prog[lv.id];
        html += '<button type="button" class="lv' + (e.ch ? ' ch' : '') + (b ? ' done' : '') + '" data-id="' + lv.id + '">' + (e.ch ? CH_STAR : '') + e.n +
          (b ? '<span class="stars">' + starText(b.stars) + '</span><span class="chk">✓</span>' : '') + '</button>';
      });
      html += '</div>';
    });
    $('beta-grid').innerHTML = html;
    var save = load(KEY.betaSave);
    $('beta-resume').classList.toggle('hidden', !save);
    if (save) $('beta-resume-info').textContent = 'Beta Level ' + BY_ID[save.ctx.id].n + ' — ' + save.state.movesLeft + ' moves left';
  }
  $('beta-grid').addEventListener('click', function (ev) {
    var b = ev.target.closest('.lv'); if (b) openIntro({ list: 'beta', id: b.getAttribute('data-id') });
  });
  $('beta-back').addEventListener('click', function () { show('home'); });
  // Tucked away: Options, then Reset Beta Progress, then a confirm. The Beta stars and save go, and the tip cards show again.
  $('beta-options').addEventListener('click', function () {
    confirmBox('Beta Options', 'Your Beta stars are kept apart from the Trail.', 'Reset Beta Progress', function () {
      confirmBox('Reset Beta progress?', 'This clears your stars on every Beta level and any Beta level in progress.', 'Reset', function () {
        store(KEY.betaProgress, null); store(KEY.betaSave, null); store(KEY.betaHints, null);
        renderBeta(); toast('Beta progress reset');
      });
    }, { cancel: 'Done', stack: true });
  });
  $('beta-resume-btn').addEventListener('click', function () {
    var save = load(KEY.betaSave); if (save) startLevel(save.ctx, save.state);
  });

  // ---------- Fresh Batch: a new level every day ----------

  // Day 0 is Fresh.start; days change at local midnight. Batch k comes on day 6k with one level open,
  // and one more opens each day; it leaves when batch k + 2 comes, so two batches are out at a time (the
  // older one all open). A baker's dozen (the 13th level) comes every 12 days, open the whole time.
  // The levels repeat on a cycle (fresh.js), but each time around has its own ids, so stars don't carry over.
  var FR = window.Fresh, WORLD1 = 50; // World 1 is the first 50 levels
  function freshDay() {
    var s = FR.start.split('-'), d = new Date();
    return Math.max(0, Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(+s[0], +s[1] - 1, +s[2])) / 86400000));
  }
  function wrap(a, n) { return ((a % n) + n) % n; }
  // The date of the cycle's day d, as "Dec 16"
  function freshDate(d) {
    var s = FR.start.split('-');
    return new Date(+s[0], +s[1] - 1, +s[2] + d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }
  function dateSpan(from) { return freshDate(from) + ' – ' + freshDate(from + 11); }
  // Numbered by place, not for good: the older batch out is Batch 1 (levels 1-6), the newer Batch 2 (levels
  // 7-12), and the Baker's Dozen Challenge is 13. So when a new batch comes, Batch 2 becomes Batch 1 (its
  // levels 1-6), keeping its stars. "Batch 2 · Level 9" (a batch no longer out keeps its last place)
  function freshName(e) {
    var p = Math.max(0, Math.min(1, e.batch - Math.floor(freshDay() / 6) + 1));
    return 'Batch ' + (p + 1) + ' · Level ' + (p * 6 + e.l + 1);
  }
  // A level's entry (made the first time it's needed, then kept): like the Trail's, plus where it's from
  function freshEntry(id, lv, batch, slot) {
    if (!BY_ID[id]) {
      var dozen = batch === null;
      BY_ID[id] = { lv: Object.assign({ id: id }, lv), s: -1, l: slot, n: dozen ? 13 : slot + 1, ch: dozen || slot === 5, dozen: dozen,
        stage: { name: 'Fresh Batch' }, batch: batch };
    }
    return BY_ID[id];
  }
  // What's out today: the baker's dozen, then the two batches (the one leaving first), each with how many
  // of its levels are open and how many days it has left
  function freshNow() {
    var day = freshDay(), k = Math.floor(day / 6), into = day % 6, dz = Math.floor(day / 12);
    var now = { day: day, into: into, dozen: freshEntry('fd' + dz, FR.dozens[wrap(dz, FR.dozens.length)], null, 12), dozenLeft: 12 - day % 12, batches: [] };
    [k - 1, k].forEach(function (b) {
      var list = FR.batches[wrap(b, FR.batches.length)].map(function (lv, i) { return freshEntry('fb' + b + '.' + i, lv, b, i); });
      now.batches.push({ k: b, list: list, open: b < k ? 6 : into + 1, left: b < k ? 6 - into : 12 - into });
    });
    return now;
  }
  // The open levels, in the page's order
  function freshOpenIds() {
    var now = freshNow(), ids = [now.dozen.lv.id];
    now.batches.forEach(function (bt) { bt.list.slice(0, bt.open).forEach(function (e) { ids.push(e.lv.id); }); });
    return ids;
  }
  function days(n) { return n === 1 ? 'tomorrow' : 'in ' + n + ' days'; }
  // Under a level's name on its intro: how long it's out for
  // The intro's line under the title: when the level is out, as the Fresh Batch page shows it
  function freshWhen(e) {
    var now = freshNow();
    return 'Fresh Batch · ' + dateSpan(e.dozen ? now.day - now.day % 12 : e.batch * 6);
  }

  // Stars and a level in progress last only while the level is out (and unchanged)
  function freshTidy() {
    var ids = freshOpenIds(), prog = load(KEY.freshProgress), changed = false;
    function current(id, h) { return ids.indexOf(id) >= 0 && h === levelHash(BY_ID[id].lv); }
    if (prog) Object.keys(prog).forEach(function (id) { if (!current(id, prog[id].h)) { delete prog[id]; changed = true; } });
    if (changed) store(KEY.freshProgress, prog);
    var save = load(KEY.freshSave);
    if (save && !current(save.ctx.id, save.h)) store(KEY.freshSave, null);
  }
  // Opens once World 1 of the Trail is beaten
  function world1Done() {
    var last = LEVELS[WORLD1 - 1], p = last && progress('trail')[last.lv.id];
    return !!(p && !p.skipped && LV.trail.indexOf(last.lv.id) >= 0);
  }
  function freshOpen() { return world1Done(); }
  // Once, on the home page after World 1 is beaten: Fresh Batch is open
  function announceFresh() {
    if (!world1Done() || load(KEY.freshAnnounced)) return;
    store(KEY.freshAnnounced, true);
    confirmBox('World 1 complete!', 'You\'ve finished World 1 of the Sweet Tooth Trail. Congratulations! Fresh Batch is now open!',
      'Go to Fresh Batch', function () { show('fresh'); }, { safe: true, cancel: 'Not Now', stack: true });
  }
  function freshButton() {
    $('go-fresh').querySelector('.sub').textContent = freshOpen() ? 'New levels baked fresh daily' : 'Opens once you beat World 1 of Sweet Tooth Trail';
    $('go-fresh').classList.toggle('locked', !freshOpen()); // grayed out until then
    $('go-fresh').classList.remove('pending'); // hidden until the code knows whether it's open
  }
  function renderFresh() {
    freshTidy();
    var now = freshNow(), prog = progress('fresh'), html = '', got = 0;
    function stop(e, open, num) {
      var b = open && prog[e.lv.id], perfect = e.dozen && b && b.stars === 3;
      if (b) got += b.stars;
      return '<button type="button" class="lv' + (e.ch ? ' ch' : '') + (e.dozen ? ' bd' : '') + (b ? ' done' : '') + (perfect ? ' perfect' : '') + (open ? '' : ' lock') + '" data-id="' + e.lv.id + '">' +
        (e.ch ? CH_STAR : '') + (perfect ? BD_SHINE : '') + num + (b ? '<span class="stars">' + (perfect ? '<b>★★★</b>' : starText(b.stars)) + '</span><span class="chk">✓</span>' : '') + '</button>';
    }
    now.batches.forEach(function (bt, i) {
      html += '<div class="stg">Batch ' + (i + 1) + ' <span class="when">· ' + dateSpan(bt.k * 6) + '</span></div><div class="lv-row">' +
        bt.list.map(function (e, j) { return stop(e, j < bt.open, i * 6 + j + 1); }).join('') + '</div>';
    });
    html += '<div class="bdc"><div class="stg">Baker\'s Dozen Challenge</div><div class="when">' + dateSpan(now.day - now.day % 12) + '</div>' +
      '<div class="lv-row">' + stop(now.dozen, true, 13) + '</div></div>';
    $('fresh-grid').innerHTML = html;
    var batchLeft = 6 - now.into;
    $('fresh-times').innerHTML = [['Next level', untilMidnight()], ['Next batch', batchLeft === 1 ? untilMidnight() : 'in ' + batchLeft + ' days'],
      ['Next Baker\'s Dozen Challenge', now.dozenLeft === 1 ? untilMidnight() : 'in ' + now.dozenLeft + ' days']]
      .map(function (r) { return '<div><span>' + r[0] + '</span><b>' + r[1] + '</b></div>'; }).join('');
    $('fresh-total').textContent = '★ ' + got + ' / 39';
    var save = load(KEY.freshSave);
    $('fresh-resume').classList.toggle('hidden', !save);
    if (save) $('fresh-resume-info').textContent = levelTitle(save.ctx) + ' — ' + save.state.movesLeft + ' moves left';
  }
  // "in 9 h" or "in 40 min": till the next level opens
  function untilMidnight() {
    var d = new Date(), m = Math.ceil((new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1) - d) / 60000);
    return m >= 120 ? 'in ' + Math.round(m / 60) + ' h' : 'in ' + m + ' min';
  }
  $('fresh-grid').addEventListener('click', function (ev) {
    var b = ev.target.closest('.lv'); if (!b) return;
    var e = BY_ID[b.getAttribute('data-id')];
    if (b.classList.contains('lock')) { toast('Opens ' + days(e.batch * 6 + e.l - freshDay()) + '!'); return; }
    openIntro({ list: 'fresh', id: e.lv.id });
  });
  $('fresh-resume-btn').addEventListener('click', function () {
    var save = load(KEY.freshSave); if (save) startLevel(save.ctx, save.state);
  });
  $('fresh-back').addEventListener('click', function () { show('home'); });
  // Back to the app the next day: today's levels
  document.addEventListener('visibilitychange', function () { if (!document.hidden && current === 'fresh') renderFresh(); });

  // ---------- Sweet Tooth Trail: the map ----------

  // A challenge level: a star, colored by its state in the CSS (the gold is #ch-gold in index.html). On the
  // Trail it also gets a CHALLENGE sash below it.
  var STAR_D = (function () {
    var d = '';
    for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 23 : 40; d += (i ? 'L' : 'M') + (r * Math.cos(a)).toFixed(2) + ' ' + (r * Math.sin(a)).toFixed(2); }
    return d + 'Z';
  })();
  var CH_STAR = (function () {
    var d = STAR_D;
    return '<svg class="ch-star" viewBox="-42 -42 84 84" aria-hidden="true">' +
      '<path class="glow" d="' + d + '"/><path class="sh" d="' + d + '" transform="translate(0 4)"/><path class="fill" d="' + d + '"/><path class="ring" d="' + d + '" transform="scale(0.9)"/></svg>';
  })();
  // A 3-star Baker's Dozen Challenge: a streak of light sweeps across the crystal now and then, and
  // sparkles twinkle around it
  var BD_SHINE = '<svg class="ch-star shine" viewBox="-42 -42 84 84" aria-hidden="true"><clipPath id="bd-clip"><path d="' + STAR_D + '"/></clipPath>' +
    '<g clip-path="url(#bd-clip)"><g transform="rotate(25)"><rect class="streak" x="-8" y="-70" width="12" height="140"/></g></g></svg>' +
    '<i class="tw t1">✦</i><i class="tw t2">✦</i><i class="tw t3">✦</i>';
  // A world's last level, its finale: a bigger star with a pink FINALE sash
  var FIN_SASH = '<span class="sash fin"><i class="l"></i><i class="r"></i><b>FINALE</b></span>';
  var CH_SASH = '<span class="sash"><i class="l"></i><i class="r"></i><b>CHALLENGE</b></span>';

  function renderTrail() {
    var ids = trailIds(), prog = progress('trail'), map = $('map');
    $('trail-empty').classList.toggle('hidden', ids.length > 0);
    var got = ids.reduce(function (a, id) { return a + (prog[id] ? prog[id].stars : 0); }, 0);
    $('world-sign').innerHTML = 'World 1 · ' + WORLDS[0] + (ids.length ? '<small>★ ' + got + ' / ' + ids.length * 3 + '</small>' : '');
    map.innerHTML = '';
    // The map runs down under the home bar (the page has no bottom padding), so the path can leave
    // through the bottom of the screen. BOTTOM leaves room under level 1 for the pinned Back button.
    var probe = document.createElement('div'); probe.style.height = 'env(safe-area-inset-bottom)'; map.appendChild(probe);
    var safeB = probe.offsetHeight; map.removeChild(probe);
    var W = Math.min(window.innerWidth, 480), STEP = 70, GAP = 44, TOP = 150, BOTTOM = 130 + safeB, xs = [0.28, 0.5, 0.72, 0.5];
    // Where each stop goes, bottom to top; a little extra room where a stage starts.
    var pts = [], y = 0, stagesAt = [];
    ids.forEach(function (id, k) {
      var e = BY_ID[id];
      if (k > 0 && e.l === 0) y += GAP;
      if (k === 0 || e.l === 0) stagesAt.push(k);
      // A world's last stage climbs straight up the middle, spaced out, to its finale's bigger star
      var last = lastStage(e);
      if (isFinale(e)) y += 28;
      pts.push({ x: last ? W / 2 : W * xs[k % 4], dy: y, straight: last }); y += last ? STEP + 14 : STEP;
    });
    // A finale at the very top has its banner above it, so the world sign needs to sit higher
    if (isFinale(BY_ID[ids[ids.length - 1]])) TOP += 46;
    var H = Math.max($('map-scroll').clientHeight || 600, TOP + y + BOTTOM - STEP);
    pts.forEach(function (p) { p.y = H - BOTTOM - p.dy; });
    map.style.height = H + 'px';
    // Behind the map, seen when pulling past either end: its wood carrying straight on (the top half from
    // the map's top edge, the bottom half from its bottom edge)
    var page = $('trail'), PH = page.clientHeight, key = W + ' ' + PH + ' ' + H;
    if (PH && page.woodKey !== key) {
      var half = Math.round(PH / 2), t = document.createElement('canvas'); t.width = Math.round(W * dpr); t.height = Math.round(PH * dpr);
      var tx = t.getContext('2d'); tx.scale(dpr, dpr);
      A.bakery(tx, W, half, 21, { straightAt: 0 });
      tx.save(); tx.translate(0, half); tx.beginPath(); tx.rect(0, 0, W, PH - half); tx.clip();
      A.bakery(tx, W, PH - half, 21, { straightAt: H });
      tx.restore();
      page.style.backgroundImage = 'url(' + t.toDataURL('image/jpeg', 0.9) + ')';
      page.style.backgroundSize = W + 'px ' + PH + 'px';
      page.woodKey = key;
    }
    var c = document.createElement('canvas'); c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
    c.style.width = W + 'px'; c.style.height = H + 'px'; map.appendChild(c);
    var x = c.getContext('2d'); x.scale(dpr, dpr);
    A.bakery(x, W, H, 21, { inside: true }); // so its edges meet the wood behind it cleanly
    // Props along the edges, clear of the path
    var R = A.rand(5), props = ['cookie', 'donut', 'cupcake', 'mint', 'gumdrop', 'cotton', 'bear'];
    for (var py = H - 110, n = 0; py > 40; py -= 150 + R() * 60, n++) {
      var left = n % 2 === 0, px = left ? 14 + R() * 24 : W - 14 - R() * 24;
      if (n % 5 === 2) A.towel(x, left ? -10 : W + 10, py, left ? 0.3 : -0.3, 110, 140);
      else if (n % 5 === 4) A.rollingPin(x, left ? 20 : W - 20, py, left ? 1.2 : -1.2, 110);
      else { var sz = 38 + R() * 10, img = A.baked(props[n % props.length], sz, dpr); x.save(); x.translate(px, py); x.rotate((R() - 0.5) * 0.6); x.drawImage(img, -sz * 0.75, -sz * 0.75, sz * 1.5, sz * 1.5); x.restore(); }
    }
    // The path starts at level 1 and ends at the last level on the Trail
    if (pts.length > 1) A.icingPath(x, pts.map(function (p) { return [p.x, p.y, p.straight]; }));
    // The stops
    var cur = -1;
    ids.forEach(function (id, k) { if (cur < 0 && !prog[id]) cur = k; });
    ids.forEach(function (id, k) {
      var e = BY_ID[id], p = pts[k], b = prog[id], st = b ? (b.skipped ? 'skip' : 'done') : k === cur ? 'cur' : 'lock';
      var fin = isFinale(e), sz = fin ? 80 : e.ch ? 58 : st === 'cur' ? 54 : 46, el = document.createElement('button');
      el.type = 'button'; el.className = 'stop ' + st + (e.ch ? ' ch' : '') + (fin ? ' fin' : ''); el.setAttribute('data-k', k);
      el.style.left = (p.x - sz / 2) + 'px'; el.style.top = (p.y - sz / 2) + 'px';
      el.innerHTML = (k + 1) + (e.ch ? CH_STAR + (fin ? FIN_SASH : CH_SASH) : '') + (b ? (b.skipped ? '<span class="chk skipped">»</span>' : '<span class="chk">✓</span>') + '<span class="stars">' + starText(b.stars) + '</span>' : '');
      map.appendChild(el);
    });
    // Stage labels: in the gap below each stage's first stop, on the side away from the path.
    stagesAt.forEach(function (k) {
      var e = BY_ID[ids[k]], p = pts[k], r = document.createElement('div');
      r.className = 'ribbon stage'; r.textContent = 'Stage ' + (e.s + 1) + ' · ' + e.stage.name;
      var below = k > 0 ? pts[k - 1] : { x: p.x, y: p.y + 70 }, midX = (p.x + below.x) / 2;
      r.style.top = ((p.y + below.y) / 2 - 11) + 'px';
      if (midX < W / 2) r.style.right = '12px'; else r.style.left = '12px';
      map.appendChild(r);
    });
    // Back where it was last (kept as the distance from the map's bottom, which stays put as levels join),
    // or the first time, with the current stop in the middle
    trailMap = { pts: pts, cur: cur, H: H };
    var sc = $('map-scroll'), saved = load(KEY.trailScroll);
    var go = saved && saved.id ? ids.indexOf(saved.id) : -1;
    sc.scrollTop = go >= 0 ? stopTop(go) : typeof saved === 'number' ? H - saved : stopTop(cur < 0 ? pts.length - 1 : cur);
    trailScrolled();
  }
  var trailMap = null, trailSaveTimer = 0;
  // A Trail level chosen to play: the map comes back with it in the middle (not wherever it was left)
  function centerTrailOn(ctx) {
    if (ctx.list !== 'trail') return;
    clearTimeout(trailSaveTimer); store(KEY.trailScroll, { id: ctx.id });
  }
  // The scroll that puts stop k in the middle of what shows of the map (it runs 26px up under the header);
  // near either end of the map it can't, and stops there
  function stopTop(k) {
    var sc = $('map-scroll'), p = trailMap && trailMap.pts[k];
    return p ? p.y - 13 - sc.clientHeight / 2 : 0;
  }
  function goToStop(k) { $('map-scroll').scrollTo({ top: stopTop(k), behavior: 'smooth' }); }
  // After any scroll: remember it, and offer a way back to the current stop while it isn't all on screen
  function trailScrolled() {
    var sc = $('map-scroll'), btn = $('go-cur'), m = trailMap;
    // Only while the map is showing: hidden, it reads as scrolled to the top, and Safari can still send
    // a late scroll event after leaving (that once saved the top as the place). The place is taken now,
    // not when the save runs, for the same reason.
    if (!m || current !== 'trail' || !sc.clientHeight) return;
    var at = m.H - sc.scrollTop;
    clearTimeout(trailSaveTimer);
    trailSaveTimer = setTimeout(function () { store(KEY.trailScroll, at); }, 150);
    if (!m || m.cur < 0) { btn.classList.add('hidden'); return; }
    var p = m.pts[m.cur], top = sc.scrollTop + 26, bottom = sc.scrollTop + sc.clientHeight - 8;
    var r = isFinale(BY_ID[trailIds()[m.cur]]) ? 62 : BY_ID[trailIds()[m.cur]].ch ? 46 : 36, above = p.y - r < top, below = p.y + r > bottom;
    btn.classList.toggle('hidden', !above && !below);
    var ch = !!BY_ID[trailIds()[m.cur]].ch, html = (m.cur + 1) + (ch ? CH_STAR : '') + '<span class="gc-arrow">' + (above ? '↑' : '↓') + '</span>';
    btn.classList.toggle('ch', ch);
    if ((above || below) && btn.getAttribute('data-h') !== html) { btn.innerHTML = html; btn.setAttribute('data-h', html); }
  }
  $('map-scroll').addEventListener('scroll', trailScrolled, { passive: true });
  $('go-cur').addEventListener('click', function () { if (trailMap && trailMap.cur >= 0) goToStop(trailMap.cur); });
  $('map').addEventListener('click', function (ev) {
    var b = ev.target.closest('.stop'); if (!b) return;
    var k = +b.getAttribute('data-k'), ids = trailIds();
    if (b.classList.contains('lock')) { toast('Beat level ' + k + ' first!'); return; }
    openIntro({ list: 'trail', id: ids[k] });
  });

  // The world sign opens a list of its levels by stage; a playable one takes the map there. The filter
  // keeps only the playable levels short of 3 stars (skipped ones included).
  var worldFilter = false;
  function renderWorld() {
    var ids = trailIds(), prog = progress('trail'), cur = trailMap ? trailMap.cur : -1, html = '', any = false;
    var got = ids.reduce(function (a, id) { return a + (prog[id] ? prog[id].stars : 0); }, 0);
    $('world-title').textContent = 'World 1 · ' + WORLDS[0];
    $('world-sub').innerHTML = '★ ' + got + ' / ' + ids.length * 3;
    [].forEach.call($('world-filter').children, function (b) {
      var on = (b.getAttribute('data-f') === '1') === worldFilter;
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var s = -1, row = '';
    function flush() { if (row) html += '<div class="wl-stage">' + (s + 1) + '. ' + LV.stages[s].name + '</div><div class="wl-row">' + row + '</div>'; row = ''; }
    ids.forEach(function (id, k) {
      var e = BY_ID[id], b = prog[id], st = b ? (b.skipped ? 'skip' : 'done') : k === cur ? 'cur' : 'lock';
      if (e.s !== s) { flush(); s = e.s; }
      if (worldFilter && (st === 'lock' || (b && b.stars >= 3))) return;
      any = true;
      row += '<button type="button" class="stop ' + st + (e.ch ? ' ch' : '') + '" data-k="' + k + '">' + (k + 1) + (e.ch ? CH_STAR : '') +
        (b ? (b.skipped ? '<span class="chk skipped">»</span>' : '<span class="chk">✓</span>') + '<span class="stars">' + starText(b.stars) + '</span>' : '') + '</button>';
    });
    flush();
    $('world-list').innerHTML = html;
    $('world-none').classList.toggle('hidden', any || !worldFilter);
    $('world-list').classList.toggle('hidden', !any);
  }
  // The box keeps the height of the full list, whichever list shows, so the switch and Close don't move
  // as it changes (the shorter list leaves room below it)
  $('world-sign').addEventListener('click', function () {
    var box = $('world-dlg').querySelector('.world-box'), f = worldFilter;
    box.style.height = ''; worldFilter = false; renderWorld();
    $('world-dlg').classList.remove('hidden');
    var h = box.offsetHeight;
    worldFilter = f; if (f) renderWorld();
    box.style.height = h + 'px'; $('world-list').scrollTop = 0;
  });
  $('world-filter').addEventListener('click', function (ev) {
    var b = ev.target.closest('button'); if (!b) return;
    worldFilter = b.getAttribute('data-f') === '1'; renderWorld(); $('world-list').scrollTop = 0;
  });
  $('world-ok').addEventListener('click', function () { $('world-dlg').classList.add('hidden'); });
  $('world-list').addEventListener('click', function (ev) {
    var b = ev.target.closest('.stop'); if (!b) return;
    var k = +b.getAttribute('data-k');
    if (b.classList.contains('lock')) { toast('Beat level ' + k + ' first!'); return; }
    $('world-dlg').classList.add('hidden'); goToStop(k);
  });
  $('trail-back').addEventListener('click', function () { show('home'); });

  // ---------- The game ----------

  var game = null;        // the engine state, always settled (animations play behind it)
  var meta = null;        // { mode: 'rush' } or { mode: 'clear', ctx: which board }
  var gameSetup = null;   // Score Rush: the setup it counts toward
  var busy = false;       // animating: input waits
  var shownScore = 0;

  function setupOf(st) { return { moves: st.moves, kinds: st.kindSet.length, shaped: st.shaped, dust: st.dustOn }; }

  function saveKeyOf(mode) { return { rush: KEY.save, clear: KEY.clearSave, trail: KEY.trailSave, beta: KEY.betaSave, fresh: KEY.freshSave }[mode]; }
  function saveKey() { return saveKeyOf(meta.mode); }
  function isLevel() { return meta.mode === 'trail' || meta.mode === 'beta' || meta.mode === 'fresh'; }
  // Saved after every move; a game with no move made yet isn't kept (nothing to resume)
  function saveGame() {
    store(saveKey(), game.over || !game.movesUsed ? null : { state: game, ctx: meta.ctx, h: isLevel() ? levelHash(BY_ID[meta.ctx.id].lv) : undefined });
  }

  function startGame(st, m) {
    game = st; meta = m;
    gameSetup = setupOf(st);
    if (m.mode === 'clear') clearTargets(m.ctx);
    busy = false; selected = -1; hint = null; hintKeep = false;
    shownScore = st.score; shownLeft = E.piecesLeft(st);
    saveGame();
    var clear = meta.mode === 'clear', level = isLevel();
    $('game-title').textContent = clear ? titleFor(meta.ctx) : level ? levelTitle(meta.ctx) : 'Score Rush' + (DIFF[gameSetup.kinds] ? ' · ' + DIFF[gameSetup.kinds][0] : '');
    $('hud-best-box').classList.toggle('hidden', level || clear);
    $('hud-goal-box').classList.toggle('hidden', !level && !clear);
    $('hud-goal-lbl').textContent = 'Goal';
    if (level) buildGoals();
    if (clear) buildClearGoal();
    $('hud-moves-lbl').textContent = clear ? 'Left' : 'Moves';
    $('hud-score-lbl').textContent = clear ? 'Moves' : 'Score';
    $('hud-best-lbl').textContent = 'Best'; $('hud-best-lbl').style.fontSize = ''; $('hud-best').classList.remove('met');
    starsShown = -1; rushRank = -1; shownMoves = st.movesLeft; lastMoveWarned = -1;
    // A new game: the star pill and note start still (no leftover pop or shake from the last level)
    $('hud-stars').classList.remove('pop', 'drop'); clearTimeout(starNoteTimer); $('star-note').className = 'star-note';
    // Points can get big, so the score is in smaller digits; Clear-out's moves don't, so they match LEFT
    $('hud-score').classList.toggle('small-num', !clear);
    if (!clear) { var best = scoresFor(gameSetup)[0]; $('hud-best').textContent = best ? fmt(best.score) : '–'; }
    show('game');
    setBoard({ cells: st.cells, dust: st.dust });
    updateHud();
    draw();
    idle();
  }

  // Level goals in the top bar: a picture and how many are still needed (a check once met).
  var shownGot = [];
  function buildGoals() {
    var lv = BY_ID[meta.ctx.id].lv, box = $('hud-goals');
    box.innerHTML = '';
    shownGot = game.goals.map(function (g) { return g.got; });
    game.goals.forEach(function (g, i) {
      var el = document.createElement('span');
      if (g.t === 'score') { el.className = 'goal-target'; }
      else { el.className = 'goal'; var ic = goalIcon(lv.goals[i], 20, lv); if (ic) el.appendChild(ic); el.appendChild(document.createElement('b')); }
      box.appendChild(el);
    });
  }
  function updateGoals() {
    var els = $('hud-goals').children;
    game.goals.forEach(function (g, i) {
      var el = els[i]; if (!el) return;
      if (g.t === 'score') {
        // The next star's score to shoot for (FOR ★★), green with a check once all three are in
        var st3 = BY_ID[meta.ctx.id].lv.stars, k = 0;
        while (k < 3 && shownScore >= st3[k]) k++;
        el.innerHTML = (k === 3 ? '<span class="goal-chk">✓</span>' : '') + fmt(st3[Math.min(k, 2)]);
        el.classList.toggle('met', k === 3);
        var lbl = k === 0 ? 'Goal' : k < 3 ? 'For <span class="hud-star">' + '★★★'.slice(0, k + 1) + '</span>' : '<span class="hud-star">★★★</span>';
        if ($('hud-goal-lbl').innerHTML !== lbl) $('hud-goal-lbl').innerHTML = lbl;
        return;
      }
      var left = Math.max(0, g.n - shownGot[i]);
      el.lastChild.textContent = left ? left : '✓';
      el.classList.toggle('met', !left);
    });
    if (!hasScoreGoal()) { var lbl = movesLabel(game.won && !busy ? wonTarget() : movesTarget(shownMoves)); if ($('hud-goal-lbl').innerHTML !== lbl) $('hud-goal-lbl').innerHTML = lbl; }
  }
  function hasScoreGoal() { return game.goals.some(function (g) { return g.t === 'score'; }); }
  // A level whose stars go by moves left: the most stars still in reach (k = 0-2) and how many moves there
  // are to finish in for them (finishing within m moves earns them), or null
  function movesTarget(L) {
    var t = BY_ID[meta.ctx.id].lv.stars;
    for (var k = 2; k >= 0; k--) if (L - t[k] >= 1) return { k: k, m: L - t[k] };
    return null;
  }
  // The label: when the rating drops and to what ("★★ in 3 moves": 3 stars now, 2 once 3 more moves are used
  // without finishing); just "Goal" once only the last star is left
  // Once won, the countdown stops where it ended: the stars earned, with the moves to spare for them
  // ("★★ in 0 moves" on a win with no move to spare for 3 stars)
  function wonTarget() {
    var n = levelStarsNow().n, t = BY_ID[meta.ctx.id].lv.stars;
    return n > 1 ? { k: n - 1, m: shownMoves - t[n - 1] } : null;
  }
  function movesLabel(mt) { return mt && mt.k > 0 ? '<span class="hud-star">' + '★★★'.slice(0, mt.k) + '</span> in ' + plural(mt.m, 'move') : 'Goal'; }
  // Many goals (like four) can be wider than the Goal box: then the Goal box takes just the room its goals
  // need, Moves and Score share the rest (never narrower than 2 digits and 5 digits, so they don't change
  // size during play), and if that's still not enough, the goals are drawn a little smaller to fit.
  // The fit is worked out once, when the board is laid out, with each goal at the widest it can ever be
  // (its starting count; for a score goal, a check and the 3-star target), so nothing changes size in play.
  function fitHudGoals() {
    var box = $('hud-goal-box'), g = $('hud-goals'), hud = box.parentNode;
    g.style.transform = ''; box.style.flex = ''; hud.classList.remove('tight');
    if (!isLevel()) return; // Score Rush and Clear-out: just cleared
    var lv = BY_ID[meta.ctx.id].lv, els = g.children;
    game.goals.forEach(function (goal, i) {
      var el = els[i]; if (!el) return;
      if (goal.t === 'score') el.innerHTML = '<span class="goal-chk">✓</span>' + fmt(Math.max.apply(null, lv.stars));
      else if (el.lastChild) el.lastChild.textContent = String(goal.n);
    });
    var room = box.clientWidth - 16, need = g.offsetWidth;
    // ...and on a level whose stars go by moves, the label at its widest (as the game starts)
    if (!hasScoreGoal()) {
      var lb = $('hud-goal-lbl'), st = lv.stars;
      [0, 1, 2].forEach(function (k) {
        if (game.movesLeft - st[k] < 1) return;
        lb.innerHTML = '<span>' + movesLabel({ k: k, m: game.movesLeft - st[k] }) + '</span>';
        need = Math.max(need, lb.firstChild.offsetWidth + 12); // + the chevron
      });
    }
    if (box.clientWidth && need > room) { // (not measurable while the game screen is hidden)
      hud.classList.add('tight');
      room = box.clientWidth - 16;
      if (need > room) g.style.transform = 'translateX(-50%) scale(' + (room / need).toFixed(3) + ')';
      box.style.flex = '0 0 ' + box.offsetWidth + 'px'; // the Goal box keeps this width
    }
    updateGoals(); // the real counts back
  }

  // Clear-out's Goal box: a pile of sweets and how many more to clear for the next star (FOR ★★); a ✓
  // once all three are in
  function buildClearGoal() {
    var el = document.createElement('span'); el.className = 'goal';
    el.appendChild(pileIcon(22)); el.appendChild(document.createElement('b'));
    $('hud-goals').innerHTML = ''; $('hud-goals').appendChild(el);
  }
  function updateClearGoal() {
    var t = meta.ctx.stars, n = E.clearStarsFor(shownLeft, t), el = $('hud-goals').firstChild;
    if (el) { el.lastChild.textContent = n < 3 ? shownLeft - t[n] : '✓'; el.classList.toggle('met', n >= 3); }
    var lbl = 'For <span class="hud-star">' + '★★★'.slice(0, Math.min(n, 2) + 1) + '</span>';
    if ($('hud-goal-lbl').innerHTML !== lbl) $('hud-goal-lbl').innerHTML = lbl;
  }
  // A pile of sweets: a big Crystal (they must be cleared too) with a star cookie and a small cupcake
  function pileIcon(size) {
    var c = document.createElement('canvas'), S = size * 1.4;
    c.width = c.height = Math.round(S * dpr); c.style.width = c.style.height = S + 'px'; c.style.margin = '-4px -2px';
    var x = c.getContext('2d'); x.scale(dpr, dpr);
    function put(name, cx, cy, d) { var img = A.baked(name, d, dpr), f = d * 1.5; x.drawImage(img, cx - f / 2, cy - f / 2, f, f); }
    put('crystal', S * 0.62, S * 0.4, S * 0.52); put('cookie', S * 0.36, S * 0.64, S * 0.52); put('cupcake', S * 0.7, S * 0.72, S * 0.36);
    return c;
  }

  // A level's stars while playing, in a pill under the Goal box: on a score level the stars earned so far;
  // otherwise the stars still in reach. When one is earned or slips out of reach, the pill pops or shakes,
  // and a note in its own space under the board shows that star's line (as the Goals box words it) being
  // checked off or crossed out.
  var starsShown = -1, starNoteTimer = 0, shownMoves = 0, rushRank = -1;
  function levelStarsNow() {
    if (meta.mode === 'clear') return { n: E.clearStarsFor(shownLeft, meta.ctx.stars), scored: true };
    var stars = BY_ID[meta.ctx.id].lv.stars, n = 0;
    if (game.goals.some(function (g) { return g.t === 'score'; })) {
      stars.forEach(function (t) { if (shownScore >= t) n++; });
      return { n: n, scored: true };
    }
    // Star k needs the goals met with stars[k] moves to spare: in reach while more than that are left
    // (counted once a move's chain reaction has settled, so a star slips away after the move plays out)
    stars.forEach(function (t) { if (shownMoves > t || (!busy && game.won && shownMoves >= t)) n++; });
    return { n: n, scored: false };
  }
  function updateStars() {
    var pill = $('hud-stars');
    if (meta.mode === 'rush') { pill.classList.add('hidden'); rushPassed(); return; }
    var now = levelStarsNow(), box = $('hud-goal-box');
    if (pill.parentNode !== box) box.appendChild(pill);
    pill.classList.remove('hidden');
    if (now.n === starsShown) { lastMoveCheck(now, false); return; }
    pill.innerHTML = starText(now.n);
    if (starsShown >= 0) {
      var good = now.scored && now.n > starsShown, bad = !now.scored && now.n < starsShown && now.n > 0;
      if ((good || bad) && !game.over) { // not on the game's last move: its end box says it all
        pill.classList.remove('pop', 'drop'); void pill.offsetWidth; pill.classList.add(good ? 'pop' : 'drop');
        starNote(good ? now.n - 1 : starsShown - 1, good);
      }
    }
    var lost = starsShown >= 0 && now.n < starsShown;
    starsShown = now.n;
    lastMoveCheck(now, lost);
  }
  // A star by moves left with one move to go: a heads-up (not just as another star slips away)
  function lastMoveCheck(now, lost) {
    if (now.scored || game.over || busy || lost) return;
    var mt = movesTarget(shownMoves);
    if (mt && mt.m === 1 && lastMoveWarned !== mt.k) { lastMoveWarned = mt.k; lastMoveNote(mt.k); }
  }
  var lastMoveWarned = -1;
  function lastMoveNote(k) {
    showNote('<div class="sn-card"><span class="sn-text">Last move for</span><span class="sn-stars">' + '★★★'.slice(0, k + 1) + '</span></div>', 'warn');
  }
  // The note for star k (0-2): its line from the Goals box, then a check or a cross
  // A new note replaces one still showing.
  function starNote(k, good) {
    var text;
    if (meta.mode === 'clear') text = meta.ctx.stars[k] + ' or fewer left';
    else {
      var need = BY_ID[meta.ctx.id].lv.stars[k];
      text = game.goals.some(function (g) { return g.t === 'score'; }) ? fmt(need) + ' points' : 'Within ' + plural(game.moves - need, 'move');
    }
    showNote('<div class="sn-card"><span class="sn-stars">' + '★★★'.slice(0, k + 1) + '</span><span class="sn-text">' + text +
      '</span><span class="sn-mark">' + (good ? '✓' : '✕') + '</span></div>', good ? 'good' : 'bad');
  }
  function showNote(html, cls) {
    var el = $('star-note');
    el.innerHTML = html;
    el.className = 'star-note';
    void el.offsetWidth;
    el.className = 'star-note show ' + cls;
    clearTimeout(starNoteTimer);
    starNoteTimer = setTimeout(function () { el.classList.remove('show'); }, 3100);
  }
  // Score Rush: passing a score on the top 10 shows the two rows (as in the high scores) trading places,
  // this game's moving up. Several passed at once: only the highest.
  function rankBadge(n) { return '<span class="rank' + (n < 4 ? ' r' + n : '') + '">' + n + '</span>'; }
  function rushPassed() {
    var list = scoresFor(gameSetup).slice(0, 10);
    var rank = 1 + list.filter(function (e) { return e.score >= shownScore; }).length;
    if (rushRank > 0 && rank < rushRank && !game.over) {
      var e = list[rank - 1];
      // This game's row starts at its old place (passing several at once jumps it more than one)
      showNote('<div class="sn-card sn-rush"><div class="sn-rows">' +
        '<div class="sn-row now"><i data-r="' + rank + '">' + rankBadge(rushRank) + '</i><b>' + fmt(shownScore) + '</b><small>This game</small></div>' +
        '<div class="sn-row"><i data-r="' + (rank + 1) + '">' + rankBadge(rank) + '</i><b>' + fmt(e.score) + '</b><small>' + shortDate(e.date) + '</small></div>' +
        '</div></div>', 'rush');
      // Halfway through the swap, each row takes its new place number
      setTimeout(function () {
        [].forEach.call($('star-note').querySelectorAll('.sn-row i'), function (r) { r.innerHTML = rankBadge(+r.getAttribute('data-r')); });
      }, 750);
    }
    rushRank = rank;
  }

  var shownLeft = 0;
  function updateHud() {
    updateStars();
    if (game && !$('goals-dlg').classList.contains('hidden')) { renderInfo(); fitGoals($('goals-list')); }
    if (isLevel()) updateGoals();
    if (meta.mode === 'clear') {
      $('hud-moves').textContent = shownLeft;
      $('hud-moves').parentNode.classList.remove('low');
      $('hud-score').textContent = game.movesUsed;
      updateClearGoal();
      return;
    }
    $('hud-moves').textContent = game.movesLeft;
    $('hud-moves').parentNode.classList.toggle('low', game.movesLeft <= 3);
    $('hud-score').textContent = fmt(shownScore);
  }

  // ---------- Board geometry ----------

  var boardC = $('board'), bctx = boardC.getContext('2d');
  var G = { cell: 44, F: 9, W: 8, H: 8, piece: 38 };

  var NOTE_ROOM = 54;
  var SHADOW = 4; // room under the tray for its shadow
  function layout() {
    if (!game) return;
    var wrap = $('board-wrap'), maxW = Math.min(window.innerWidth, 480) - 20;
    // Room under the board for the notes (stars, passing a high score), so they never cover the board
    wrap.classList.add('notes'); wrap.classList.toggle('rush-notes', meta.mode === 'rush');
    var maxH = wrap.clientHeight - 24 - (meta.mode === 'rush' ? NOTE_ROOM + 24 : NOTE_ROOM);
    G.W = game.w; G.H = game.h; G.F = 9;
    G.cell = Math.max(24, Math.min(56, Math.floor(Math.min((maxW - 2 * G.F) / G.W, (maxH - 2 * G.F - SHADOW) / G.H))));
    G.piece = Math.round(G.cell * 0.86);
    var w = G.W * G.cell + 2 * G.F, h = G.H * G.cell + 2 * G.F + SHADOW;
    boardC.width = Math.round(w * dpr); boardC.height = Math.round(h * dpr);
    boardC.style.width = w + 'px'; boardC.style.height = h + 'px';
    bgDirty = true;
    draw();
    fitHudGoals();
  }
  window.addEventListener('resize', function () { if (current === 'game') { layout(); drawScene(); } if (current === 'home') fitHome(); });

  function drawScene() {
    var c = $('scene'), w = c.clientWidth, h = c.clientHeight;
    c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    var x = c.getContext('2d'); x.scale(dpr, dpr);
    A.bakery(x, w, h, 33);
    A.towel(x, w - 45, h - 37, -0.2, 130, 90);
  }

  // The tray, the spots and the dust: drawn once, then copied each frame.
  var bgC = document.createElement('canvas'), bgDirty = true;
  function drawBackground() {
    // The tray is centered on the grid (inset 1px at the sides), so its rounded corners clear the grid's
    // corners; its shadow falls into the SHADOW strip below.
    var w = G.W * G.cell + 2 * G.F, h = G.H * G.cell + 2 * G.F, C = G.cell, F = G.F;
    bgC.width = boardC.width; bgC.height = boardC.height;
    var x = bgC.getContext('2d'); x.scale(dpr, dpr);
    x.fillStyle = 'rgba(60,30,10,0.35)'; A.rr(x, 3, 5, w - 4, h - 1, 16); x.fill();
    var tg = x.createLinearGradient(0, 0, 0, h); tg.addColorStop(0, '#f1ece6'); tg.addColorStop(1, '#b9b0a8');
    x.fillStyle = tg; A.rr(x, 1, 0, w - 2, h, 16); x.fill();
    var i, r, c;
    x.fillStyle = '#e2cdb0';
    for (i = 0; i < game.mask.length; i++) if (game.mask[i]) { r = Math.floor(i / G.W); c = i % G.W; x.fillRect(F + c * C - 3, F + r * C - 3, C + 6, C + 6); }
    for (i = 0; i < game.mask.length; i++) {
      if (!game.mask[i]) continue;
      r = Math.floor(i / G.W); c = i % G.W;
      x.fillStyle = (r + c) % 2 ? '#f3e4d0' : '#ecd9c0'; x.fillRect(F + c * C, F + r * C, C, C);
      if (view.dust[i]) A.dust(x, F + c * C, F + r * C, C, view.dust[i], i + 1);
    }
    bgDirty = false;
  }

  // ---------- What's on screen ----------

  // view.pieces: id -> { r, c (may be fractional while moving), name, scale, alpha }
  var view = { pieces: {}, dust: [], effects: [], popups: [] };
  var selected = -1, hint = null;
  var hintKeep = false; // a level's opening hint: shown until the first move is made

  function setBoard(b) {
    var pieces = {};
    b.cells.forEach(function (p, i) {
      if (!p) return;
      pieces[p.id] = { r: Math.floor(i / game.w), c: i % game.w, name: A.pieceName(p), scale: 1, alpha: 1 };
    });
    view.pieces = pieces;
    setDust(b.dust);
  }
  function setDust(d) {
    if (view.dust.join() !== d.join()) { view.dust = d.slice(); bgDirty = true; }
  }

  var EFFECT_COLORS = { row: '242,192,64', col: '44,201,184', bomb: '255,138,42', crystal: '197,140,255', all: '255,255,255' };

  function draw(now) {
    now = now || performance.now();
    if (!game) return;
    if (bgDirty) drawBackground();
    var x = bctx, C = G.cell, F = G.F;
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.clearRect(0, 0, boardC.width, boardC.height);
    x.drawImage(bgC, 0, 0);
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    x.save();
    x.beginPath(); x.rect(F - 3, F - 3, G.W * C + 6, G.H * C + 6); x.clip(); // new pieces slide in from behind the tray's edge
    if (selected >= 0) {
      var sr = Math.floor(selected / G.W), sc = selected % G.W;
      x.fillStyle = 'rgba(255,255,255,0.75)'; A.rr(x, F + sc * C + 2, F + sr * C + 2, C - 4, C - 4, C * 0.22); x.fill();
      x.strokeStyle = '#e8578a'; x.lineWidth = 2.5; x.stroke();
    }
    var hintIds = {};
    if (hint && !busy) {
      [hint.a, hint.b].forEach(function (i) { var p = game.cells[i]; if (p) hintIds[p.id] = true; });
    }
    var pulse = 1 + 0.07 * Math.sin(now / 140);
    if (hint && !busy) {
      var glowA = 0.45 + 0.35 * Math.sin(now / 180);
      [hint.a, hint.b].forEach(function (i) {
        var hr = Math.floor(i / G.W), hc = i % G.W;
        x.fillStyle = 'rgba(255,255,255,' + glowA + ')'; A.rr(x, F + hc * C + 2, F + hr * C + 2, C - 4, C - 4, C * 0.22); x.fill();
        x.strokeStyle = 'rgba(232,87,138,' + (glowA + 0.15) + ')'; x.lineWidth = 2.5; x.stroke();
      });
    }
    var size = G.piece;
    for (var id in view.pieces) {
      var p = view.pieces[id];
      if (p.alpha <= 0 || p.scale <= 0) continue;
      var img = A.baked(p.name, size, dpr), full = size * 1.5 * p.scale * (hintIds[id] ? pulse : 1);
      var cx = F + (p.c + 0.5) * C, cy = F + (p.r + 0.5) * C;
      x.globalAlpha = p.alpha;
      x.drawImage(img, cx - full / 2, cy - full / 2, full, full);
    }
    x.globalAlpha = 1;
    // Blasts
    view.effects = view.effects.filter(function (e) { return now - e.t0 < e.dur; });
    view.effects.forEach(function (e) {
      var t = (now - e.t0) / e.dur, a = 1 - t, col = EFFECT_COLORS[e.t] || '255,255,255', g;
      var er = Math.floor(e.i / G.W), ec = e.i % G.W, ex = F + (ec + 0.5) * C, ey = F + (er + 0.5) * C;
      if (e.t === 'row') {
        var ry = F + (e.r + 0.5) * C;
        g = x.createLinearGradient(0, ry - C * 0.5, 0, ry + C * 0.5);
        g.addColorStop(0, 'rgba(' + col + ',0)'); g.addColorStop(0.5, 'rgba(255,255,255,' + 0.95 * a + ')'); g.addColorStop(1, 'rgba(' + col + ',0)');
        x.fillStyle = g; x.fillRect(F, ry - C * 0.5, G.W * C, C);
      } else if (e.t === 'col') {
        var cxx = F + (e.c + 0.5) * C;
        g = x.createLinearGradient(cxx - C * 0.5, 0, cxx + C * 0.5, 0);
        g.addColorStop(0, 'rgba(' + col + ',0)'); g.addColorStop(0.5, 'rgba(255,255,255,' + 0.95 * a + ')'); g.addColorStop(1, 'rgba(' + col + ',0)');
        x.fillStyle = g; x.fillRect(cxx - C * 0.5, F, C, G.H * C);
      } else if (e.t === 'bomb') {
        var rad = C * (e.size / 2 + 0.3) * (0.5 + 0.5 * t);
        g = x.createRadialGradient(ex, ey, 0, ex, ey, rad);
        g.addColorStop(0, 'rgba(255,255,220,' + a + ')'); g.addColorStop(0.5, 'rgba(' + col + ',' + 0.8 * a + ')'); g.addColorStop(1, 'rgba(' + col + ',0)');
        x.fillStyle = g; x.beginPath(); x.arc(ex, ey, rad, 0, 7); x.fill();
      } else if (e.t === 'crystal') {
        x.strokeStyle = 'rgba(' + col + ',' + a + ')'; x.lineWidth = 3; x.lineCap = 'round';
        (e.targets || []).forEach(function (j) {
          var tr = Math.floor(j / G.W), tc = j % G.W;
          x.beginPath(); x.moveTo(ex, ey); x.lineTo(F + (tc + 0.5) * C, F + (tr + 0.5) * C); x.stroke();
        });
      } else if (e.t === 'all') {
        x.fillStyle = 'rgba(255,255,255,' + 0.85 * a + ')'; x.fillRect(F, F, G.W * C, G.H * C);
      }
    });
    x.restore();
    // Points
    view.popups = view.popups.filter(function (p) { return now - p.t0 < 900; });
    view.popups.forEach(function (p) {
      var t = (now - p.t0) / 900;
      x.globalAlpha = t < 0.7 ? 1 : (1 - t) / 0.3;
      x.font = '900 ' + Math.round(C * 0.5) + 'px ' + getComputedStyle(document.body).fontFamily;
      x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
      var py = p.y - t * C * 0.8;
      x.lineWidth = 5; x.strokeStyle = '#fff'; x.strokeText(p.text, p.x, py);
      x.fillStyle = p.color; x.fillText(p.text, p.x, py);
    });
    x.globalAlpha = 1;
  }

  // Keeps redrawing while anything moves, glows or floats.
  var loopOn = false;
  function kick() {
    if (loopOn) return;
    loopOn = true;
    requestAnimationFrame(function frame(now) {
      draw(now);
      if (busy || view.effects.length || view.popups.length || (hint && current === 'game')) requestAnimationFrame(frame);
      else loopOn = false;
    });
  }

  // ---------- Animation ----------

  function tween(dur, update, done) {
    var t0 = performance.now();
    requestAnimationFrame(function f(now) {
      var t = Math.min(1, (now - t0) / dur);
      update(t);
      if (t < 1) requestAnimationFrame(f); else done();
    });
    kick();
  }
  function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

  function cellRC(i) { return { r: Math.floor(i / game.w), c: i % game.w }; }
  function pieceAt(i) { var b = prevBoard.cells[i]; return b ? view.pieces[b.id] : null; }
  var prevBoard = null;

  function playSteps(steps, done) {
    var k = 0;
    function next() {
      if (k >= steps.length) { done(); return; }
      var s = steps[k++];
      ({ swap: animSwap, clear: animClear, fall: animFall, shuffle: animShuffle })[s.t](s, function () { prevBoard = s.board; next(); });
    }
    next();
  }

  function animSwap(s, done) {
    var pa = pieceAt(s.a), pb = pieceAt(s.b), A0 = cellRC(s.a), B0 = cellRC(s.b);
    tween(150, function (t) {
      var e = ease(t);
      if (pa) { pa.r = A0.r + (B0.r - A0.r) * e; pa.c = A0.c + (B0.c - A0.c) * e; }
      if (pb) { pb.r = B0.r + (A0.r - B0.r) * e; pb.c = B0.c + (A0.c - B0.c) * e; }
    }, function () { setBoard(s.board); done(); });
  }

  function animBadSwap(a, b, done) {
    var pa = pieceAt(a), pb = pieceAt(b), A0 = cellRC(a), B0 = cellRC(b);
    tween(260, function (t) {
      var e = t < 0.5 ? ease(t * 2) * 0.55 : ease((1 - t) * 2) * 0.55;
      if (pa) { pa.r = A0.r + (B0.r - A0.r) * e; pa.c = A0.c + (B0.c - A0.c) * e; }
      if (pb) { pb.r = B0.r + (A0.r - B0.r) * e; pb.c = B0.c + (A0.c - B0.c) * e; }
    }, done);
  }

  function animClear(s, done) {
    var now = performance.now();
    s.effects.forEach(function (e, n) { view.effects.push({ t: e.t, r: e.r, c: e.c, i: e.i !== undefined ? e.i : 0, size: e.size, targets: e.targets, t0: now, dur: e.t === 'all' ? 500 : 380 }); });
    // New specials take their new look right away.
    s.made.forEach(function (m) {
      var p = s.board.cells[m.i];
      if (p && view.pieces[p.id]) view.pieces[p.id].name = A.pieceName(p);
    });
    shownLeft -= s.cleared.length;
    if (isLevel()) {
      var dustNow = s.board.dust.reduce(function (a, d) { return a + d; }, 0), dustBefore = view.dust.reduce(function (a, d) { return a + d; }, 0);
      game.goals.forEach(function (g, i) {
        if (g.t === 'collect') s.cleared.forEach(function (q) { if (q.k === g.k) shownGot[i]++; });
        else if (g.t === 'dust') shownGot[i] += Math.max(0, dustBefore - dustNow);
        else if (g.t === 'make') s.made.forEach(function (m) { if (E.specialKind(m.s) === g.s) shownGot[i]++; });
        else if (g.t === 'use') s.cleared.forEach(function (q) { if (q.s && E.specialKind(q.s) === g.s) shownGot[i]++; });
      });
    }
    if (s.cleared.length && meta.mode !== 'clear') {
      var sx = 0, sy = 0;
      s.cleared.forEach(function (q) { sx += q.i % game.w; sy += Math.floor(q.i / game.w); });
      var n = s.cleared.length;
      view.popups.push({ text: '+' + fmt(s.points), x: G.F + (sx / n + 0.5) * G.cell, y: G.F + (sy / n + 0.5) * G.cell, t0: now,
        color: s.wave > 1 ? '#9a5bd0' : '#e8578a' });
    }
    setDust(s.board.dust);
    shownScore += s.points; updateHud();
    var gone = s.cleared.map(function (q) { return view.pieces[q.id]; }).filter(Boolean);
    // A special made where a fired one was (a Zip Drop moved into a match of 4) is a new piece: it grows in.
    var made = s.made.map(function (m) {
      var p = s.board.cells[m.i]; if (!p) return null;
      if (!view.pieces[p.id]) view.pieces[p.id] = { r: Math.floor(m.i / game.w), c: m.i % game.w, name: A.pieceName(p), scale: 0, alpha: 1, fresh: true };
      return view.pieces[p.id];
    }).filter(Boolean);
    tween(240, function (t) {
      gone.forEach(function (p) { p.scale = t < 0.3 ? 1 + t * 0.5 : 1.15 * (1 - (t - 0.3) / 0.7); p.alpha = 1 - Math.max(0, t - 0.5) * 2; });
      made.forEach(function (p) { p.scale = (p.fresh ? Math.min(1, t * 1.6) : 1) * (1 + 0.25 * Math.sin(t * Math.PI)); });
    }, function () { setBoard(s.board); done(); });
  }

  function animFall(s, done) {
    var from = {}, moves = [], longest = 0;
    s.board.cells.forEach(function (p, i) {
      if (!p) return;
      var to = cellRC(i), start;
      if (s.spawn[p.id] !== undefined) start = { r: s.spawn[p.id], c: to.c };
      else { var v = view.pieces[p.id]; start = v ? { r: v.r, c: v.c } : to; }
      from[p.id] = start;
      var dist = to.r - start.r;
      if (dist > 0) { var dur = 90 + 70 * Math.sqrt(dist); longest = Math.max(longest, dur); moves.push({ id: p.id, from: start, to: to, dur: dur }); }
    });
    setBoard(s.board);
    moves.forEach(function (m) { view.pieces[m.id].r = m.from.r; });
    if (!moves.length) { done(); return; }
    tween(longest, function (t) {
      var el = t * longest;
      moves.forEach(function (m) {
        var u = Math.min(1, el / m.dur);
        view.pieces[m.id].r = m.from.r + (m.to.r - m.from.r) * u * u; // speeds up as it falls
      });
    }, done);
  }

  function animShuffle(s, done) {
    var starts = {};
    for (var id in view.pieces) starts[id] = { r: view.pieces[id].r, c: view.pieces[id].c };
    setBoard(s.board);
    var moves = [];
    for (id in view.pieces) if (starts[id]) moves.push({ p: view.pieces[id], a: starts[id], b: { r: view.pieces[id].r, c: view.pieces[id].c } });
    toast('No moves left: shuffling!');
    tween(420, function (t) {
      var e = ease(t);
      moves.forEach(function (m) { m.p.r = m.a.r + (m.b.r - m.a.r) * e; m.p.c = m.a.c + (m.b.c - m.a.c) * e; });
    }, done);
  }

  // ---------- Moves ----------

  function tryMove(a, b) {
    if (busy || !game || game.over) return;
    if (b < 0 || b >= game.cells.length || !game.mask[b] || !E.adjacent(game, a, b)) return;
    selected = -1; if (!hintKeep) hint = null; clearTimeout(idle.timer);
    prevBoard = { cells: game.cells, dust: game.dust };
    var res = E.move(game, a, b);
    busy = true;
    if (!res) { animBadSwap(a, b, function () { busy = false; draw(); idle(); }); return; }
    hint = null; hintKeep = false;
    game = res.state;
    updateHud(); // moves left
    saveGame();
    var mine = game;
    playSteps(res.steps, function () {
      // Left or ended while the move played out: nothing more to do for it
      if (game !== mine || mine.endedEarly) return;
      busy = false;
      shownScore = game.score; shownLeft = E.piecesLeft(game); shownMoves = game.movesLeft;
      if (game.goals) shownGot = game.goals.map(function (g) { return g.got; });
      updateHud();
      draw();
      if (game.over) finish();
      else idle();
    });
  }

  function finish() {
    store(saveKey(), null);
    $('end').classList.remove('all-clear', 'finale', 'gold'); $('end-fin').classList.add('hidden');
    $('end-replay').classList.add('hidden'); $('end-skip').classList.add('hidden'); // only levels show these
    $('end-again').classList.remove('hidden');
    if (meta.mode === 'clear') return finishClear();
    if (isLevel()) return finishLevel();
    $('end-stars').classList.add('hidden');
    $('end-again').textContent = 'Play Again';
    $('end-again').className = 'mode m-sky center-label';
    var place = addScore(gameSetup, game.score);
    lastAt = place ? scoresFor(gameSetup)[place - 1].at : 0;
    $('end-score').textContent = fmt(game.score);
    $('end-title').textContent = game.endedEarly ? 'Game ended' : 'Out of moves!';
    $('end-note').textContent = place === 1 ? 'New best score!' : place ? 'That\'s #' + place + ' on your high scores!' : 'Not in your top 10 this time.';
    setTimeout(function () { $('end').classList.remove('hidden'); }, 500);
  }
  // Why a level was lost: on a score level with another goal, the score may have been reached
  function lostNote() {
    var sg = game.goals.filter(function (g) { return g.t === 'score'; })[0];
    if (sg && game.score >= sg.n) {
      var miss = game.goals.filter(function (g) { return !E.goalDone(game, g); })[0];
      if (miss && miss.t === 'dust') return 'You reached the score, but some sugar dust was left. Clear it all to win!';
      if (miss) return 'You reached the score, but not every goal was met.';
    }
    return game.endedEarly ? 'Not every goal was met.' : 'So close! Give it another try.';
  }
  function finishLevel() {
    var ctx = meta.ctx, e = BY_ID[ctx.id], won = !!game.won, stars = E.starsFor(game, e.lv.stars);
    var all = progress(ctx.list), old = all[ctx.id];
    if (won && (!old || stars > old.stars || (stars === old.stars && game.score > old.score))) {
      all[ctx.id] = { stars: Math.max(stars, old ? old.stars : 0), score: Math.max(game.score, old ? old.score : 0), h: levelHash(e.lv) };
      store(progressKey(ctx.list), all);
    }
    // Count losses toward the offer to skip; a win clears them.
    var mercy = false;
    if (ctx.list === 'trail' && won) setTries(ctx.id, null);
    else if (ctx.list === 'trail' && !old && !game.endedEarly) { // ending a level early isn't a try
      var t = triesFor(ctx.id); t.n++; setTries(ctx.id, t);
      mercy = canSkip(ctx) && !t.asked;
    }
    $('end-skip').classList.toggle('hidden', won || !canSkip(ctx));
    // 3 stars on a Baker's Dozen Challenge shines like a Clear-out all clear
    var perfect = !!(won && e.dozen && stars === 3); // a real true or false: toggle() with undefined flips the class instead
    $('end').classList.toggle('all-clear', perfect);
    $('end-title').classList.toggle('long', perfect);
    // Winning a world's finale: its FINALE tag and a pink ring, turning gold and glowing for 3 stars
    var finale = won && ctx.list === 'trail' && isFinale(e);
    $('end').classList.toggle('finale', finale); $('end').classList.toggle('gold', finale && stars === 3);
    $('end-fin').classList.toggle('hidden', !finale);
    $('end-title').textContent = perfect ? 'Perfect clear!' : finale ? 'World ' + (Math.floor(e.s / 10) + 1) + ' complete!' : won ? (e.ch ? 'Challenge beaten!' : 'Level complete!') : game.endedEarly ? 'Game ended' : 'Out of moves';
    $('end-stars').innerHTML = starText(stars);
    $('end-stars').classList.toggle('hidden', !won);
    $('end-score').textContent = fmt(game.score);
    $('end-note').textContent = perfect ? '' : won ? (game.bonus ? 'Includes ' + fmt(game.bonus) + ' bonus points for ' + game.movesLeft + ' move' + (game.movesLeft === 1 ? '' : 's') + ' left.' : '') +
      (old && !old.skipped && stars > old.stars ? ' More stars than before!' : '') : lostNote();
    var next = won && nextCtx(ctx);
    // Won with fewer than 3 stars this time (even if an earlier play got 3): Next Level comes first,
    // with a way to replay this one
    $('end-replay').classList.toggle('hidden', !next || stars >= 3);
    $('end-again').textContent = next ? 'Next Level' : won ? 'Play Again' : 'Try Again';
    $('end-again').className = 'mode center-label ' + listColor(ctx.list);
    // 3 stars on the last level there is: nothing left to earn, so just Done
    $('end-again').classList.toggle('hidden', won && !next && stars >= 3);
    setTimeout(function () {
      $('end').classList.remove('hidden');
      if (mercy) offerSkip(ctx);
    }, won ? 900 : 500);
  }

  function finishClear() {
    var t = clearTargets(meta.ctx), left = E.piecesLeft(game);
    var res = { left: left, turns: game.movesUsed, stars: E.clearStarsFor(left, t) }, r = recordClear(meta.ctx, res);
    $('end-stars').innerHTML = starText(res.stars);
    $('end-stars').classList.remove('hidden');
    // A full clear is the real prize: rainbow stars and a shining dialog
    $('end').classList.toggle('all-clear', left === 0);
    $('end-title').classList.remove('long');
    $('end-title').textContent = res.left === 0 ? 'All clear!' : game.endedEarly ? 'Game ended' : 'No moves left';
    $('end-score').textContent = res.left === 0 ? plural(res.turns, 'move') : res.left + ' left';
    $('end-note').textContent = (res.left === 0 ? 'Every sweet cleared. ' : 'in ' + plural(res.turns, 'move') + '. ') +
      (!r.old ? '' : r.isBest ? 'A new best!' : 'Your best: ' + describe(r.old) + '.') +
      (res.stars < 3 ? ' Next star: ' + t[res.stars] + ' or fewer left.' : left ? ' Clear every sweet for an All clear!' : '');
    $('end-again').textContent = meta.ctx.type === 'random' ? 'New Board' : 'Try Again';
    $('end-again').className = 'mode m-teal center-label';
    setTimeout(function () { $('end').classList.remove('hidden'); }, res.left === 0 ? 900 : 500);
  }

  $('end-again').addEventListener('click', function () {
    $('end').classList.add('hidden');
    if (isLevel()) {
      var next = game && game.won && nextCtx(meta.ctx);
      if (next) { centerTrailOn(next); show(meta.mode); openIntro(next); } else startLevel(meta.ctx);
      return;
    }
    if (meta.mode !== 'clear') { newRushSame(); return; }
    var c = meta.ctx;
    var ctx = c.type === 'random' ? { type: 'random', kinds: c.kinds, date: today(), seed: Math.floor(Math.random() * 4294967296) } : c;
    startGame(clearGame(ctx), { mode: 'clear', ctx: ctx });
  });
  $('end-skip').addEventListener('click', function () { skipLevel(meta.ctx); });
  $('end-replay').addEventListener('click', function () { $('end').classList.add('hidden'); startLevel(meta.ctx); });
  $('end-done').addEventListener('click', function () { $('end').classList.add('hidden'); game = null; show(meta.mode); });
  function newRushSame() { setup = { moves: gameSetup.moves, kinds: gameSetup.kinds, shaped: gameSetup.shaped, dust: gameSetup.dust }; store(KEY.setup, setup); newRush(); }

  // A hint after a while with no move: after 8 seconds a move pulses for 16 seconds, then nothing for 8
  // seconds, then another for 16, and so on. Each possible move is shown once, in a random order, before
  // any is shown again; the order carries on until a move changes the board (or a new game starts).
  // A level's opening hint stays instead until the first move.
  function idle() {
    clearTimeout(idle.timer);
    if (hintKeep) return;
    idle.timer = setTimeout(function next() {
      if (!game || busy || game.over || current !== 'game' || hintKeep) return;
      if (idle.game !== game || idle.at !== game.movesUsed) { idle.game = game; idle.at = game.movesUsed; idle.bag = []; idle.last = null; }
      if (!idle.bag.length) {
        var moves = E.findMoves(game); if (!moves.length) return;
        for (var i = moves.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = moves[i]; moves[i] = moves[j]; moves[j] = t; }
        // A new round doesn't start with the move just shown
        var L = idle.last, end = moves.length - 1;
        if (L && end > 0 && moves[end].a === L.a && moves[end].b === L.b) { t = moves[end]; moves[end] = moves[0]; moves[0] = t; }
        idle.bag = moves;
      }
      hint = idle.last = idle.bag.pop(); kick();
      idle.timer = setTimeout(function () {
        if (hint === idle.last) { hint = null; draw(); }
        idle.timer = setTimeout(next, 8000);
      }, 16000);
    }, 8000);
  }

  // ---------- Touch: swipe a piece, or tap one then a neighbor ----------

  var press = null;
  function spotAt(ev) {
    var rect = boardC.getBoundingClientRect();
    var x = ev.clientX - rect.left - G.F, y = ev.clientY - rect.top - G.F;
    var c = Math.floor(x / G.cell), r = Math.floor(y / G.cell);
    if (r < 0 || c < 0 || r >= G.H || c >= G.W) return -1;
    var i = r * G.W + c;
    return game.mask[i] ? i : -1;
  }
  boardC.addEventListener('pointerdown', function (ev) {
    if (!game || busy || game.over) return;
    ev.preventDefault();
    var i = spotAt(ev);
    if (i < 0) { selected = -1; draw(); return; }
    press = { i: i, x: ev.clientX, y: ev.clientY, id: ev.pointerId, moved: false };
    if (hint && !hintKeep) { hint = null; draw(); }
  });
  boardC.addEventListener('pointermove', function (ev) {
    if (!press || press.id !== ev.pointerId || press.moved) return;
    var dx = ev.clientX - press.x, dy = ev.clientY - press.y, lim = G.cell * 0.3;
    if (Math.abs(dx) < lim && Math.abs(dy) < lim) return;
    press.moved = true;
    var r = Math.floor(press.i / G.W), c = press.i % G.W;
    if (Math.abs(dx) > Math.abs(dy)) c += dx > 0 ? 1 : -1; else r += dy > 0 ? 1 : -1;
    if (r >= 0 && c >= 0 && r < G.H && c < G.W) tryMove(press.i, r * G.W + c);
  });
  function release(ev) {
    if (!press || press.id !== ev.pointerId) return;
    var p = press; press = null;
    if (p.moved) return;
    if (selected >= 0 && selected !== p.i && E.adjacent(game, selected, p.i)) { var a = selected; selected = -1; tryMove(a, p.i); return; }
    selected = selected === p.i ? -1 : p.i;
    draw(); idle();
  }
  boardC.addEventListener('pointerup', release);
  // A tap anywhere off the board drops the selected sweet.
  $('game').addEventListener('pointerdown', function (ev) {
    if (selected >= 0 && !boardC.contains(ev.target)) { selected = -1; draw(); }
  });
  boardC.addEventListener('pointercancel', function () { press = null; });

  // ---------- Back and quit ----------

  // There's nothing to pause (no timers), so Back leaves at once, asking first only once a move has been made
  // The End Game confirmation: what ending now gives (keeps: whether it counts). Score Rush's score and
  // Clear-out's sweets left always count; a level counts as won only once every goal is met, otherwise
  // ending it is a loss.
  function endWording() {
    if (meta.mode === 'clear') {
      var left = E.piecesLeft(game);
      return { keeps: true, text: 'You have ' + left + (left === 1 ? ' sweet' : ' sweets') + ' left.' };
    }
    if (!isLevel() || E.goalsMet(game) && E.hasScoreGoal(game)) return { keeps: true, text: 'Your score is ' + fmt(game.score) + '.' };
    var sg = game.goals.filter(function (g) { return g.t === 'score'; })[0];
    if (sg && game.score >= sg.n) return { keeps: false, text: 'Your score is ' + fmt(game.score) + ', but some sugar dust is left.' };
    return { keeps: false, text: 'The level\'s goals aren\'t met yet.' };
  }
  // Ends the game where it stands (no bonus for moves left) and shows its end box
  function endEarly() {
    game.over = true; game.endedEarly = true;
    if (game.goals) game.won = E.goalsMet(game);
    busy = false; selected = -1; hint = null;
    finish();
  }
  $('game-back').addEventListener('click', function () {
    if (!game) return;
    function quit() { store(saveKey(), null); game = null; show(meta.mode); }
    if (!game.movesUsed || game.over) { quit(); return; } // nothing to lose
    // Continue Later leaves the game saved (it's saved after every move), to resume from its mode's page.
    // A game with something to keep (Score Rush's score, a Clear-out result, a won score level) can be
    // ended now, keeping it; otherwise Quit Game. Either asks once more.
    function later() { game = null; show(meta.mode); }
    function askEnd() { var w = endWording(); confirmBox('End this game?', w.text, 'End Game', endEarly, { safe: w.keeps }); }
    confirmBox('Leave this game?', '', 'Continue Later', later, { safe: true, stack: true, cancel: 'Keep Playing',
      alt: { label: 'End Game', fn: askEnd } });
  });

  // Block pinch-zoom on iOS.
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); });

  // ---------- Start up ----------

  document.querySelectorAll('.head[data-color]').forEach(drips);
  $('home').style.backgroundImage = A.sprinkles('#fff1f4', 0.35, 4);
  $('rush').style.backgroundImage = A.sprinkles('#eaf5fd', 0.3, 5);
  $('clear').style.backgroundImage = A.sprinkles('#eaf8f5', 0.3, 6);
  $('beta').style.backgroundImage = A.sprinkles('#eef1f5', 0.3, 7);
  $('fresh').style.backgroundImage = A.sprinkles('#f5effb', 0.3, 8);
  buildLogo();
  plateIcons();
  gimmickIcons();
  ttlIcons();
  $('go-beta').classList.toggle('hidden', !betaIds().length); // only while there are levels to try out
  $('version').textContent = 'v' + APP_VERSION;
  show('home');

  // Offline caching. Skipped on this computer (localhost) so edits show up on a
  // normal reload instead of being hidden behind the cache.
  var isLocal = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    if (isLocal) {
      var ownScope = new URL('./', location.href).href;
      navigator.serviceWorker.getRegistrations().then(function (regs) {
        regs.forEach(function (r) { if (r.scope === ownScope) r.unregister(); });
      }).catch(function () {});
      if (window.caches) {
        caches.keys().then(function (keys) {
          keys.forEach(function (k) { if (k.indexOf('ss-') === 0) caches.delete(k); });
        }).catch(function () {});
      }
    } else {
      navigator.serviceWorker.register('sw.js').catch(function () { /* offline support unavailable */ });
    }
  }

  // For the screenshot and flow tests.
  window.SugarShift = { tryMove: tryMove, state: function () { return game; }, busy: function () { return busy; }, levelOf: function () { return meta && meta.ctx && BY_ID[meta.ctx.id] && BY_ID[meta.ctx.id].lv; } };
})();
