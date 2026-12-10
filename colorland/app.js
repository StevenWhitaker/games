(function () {
  'use strict';

  var APP_VERSION = '1.0.0';
  var CL = window.ColorLand;
  var SAVE_KEY = 'cl.game.v1';
  var SETTINGS_KEY = 'cl.settings.v1';
  // Tests set window.__clSpeed = 0 to skip every pause and animation.
  var SPEED = typeof window.__clSpeed === 'number' ? window.__clSpeed : 1;

  var ANIMALS = [
    { id: 'fox', e: '🦊' }, { id: 'frog', e: '🐸' }, { id: 'bunny', e: '🐰' }, { id: 'owl', e: '🦉' },
    { id: 'bear', e: '🐻' }, { id: 'panda', e: '🐼' }, { id: 'cat', e: '🐱' }, { id: 'dog', e: '🐶' },
    { id: 'pig', e: '🐷' }, { id: 'tiger', e: '🐯' }
  ];
  var ANIMAL = {};
  ANIMALS.forEach(function (a) { ANIMAL[a.id] = a; });
  var ROBOT = '🤖', SNAIL = '🐌';

  // White symbols on the colored squares and cards (24x24 box), so colors never rely on hue alone.
  var SHAPES = {
    heart: 'M12 20.5C12 20.5 3.5 14.6 3.5 8.9 3.5 6.2 5.6 4 8.2 4 9.8 4 11.2 4.9 12 6.2 12.8 4.9 14.2 4 15.8 4 18.4 4 20.5 6.2 20.5 8.9 20.5 14.6 12 20.5 12 20.5Z',
    circle: 'M4 12a8 8 0 1 0 16 0a8 8 0 1 0 -16 0Z',
    star: starPath(12, 12.8, 9.5, 4),
    leaf: 'M4 20C4 10.5 9.5 4 20 4 20 14.5 13.5 20 4 20Z',
    drop: 'M12 2.8C12 2.8 5.2 10.6 5.2 14.6A6.8 6.8 0 0 0 18.8 14.6C18.8 10.6 12 2.8 12 2.8Z',
    diamond: 'M12 2.5L20.5 12 12 21.5 3.5 12Z'
  };
  // Light ground color for each region (same order as the colors / landmarks).
  var TINTS = ['#fde2df', '#ffe7cc', '#fff3bf', '#dcf1d6', '#d6eafb', '#ebdcf5'];
  var DECOR = [
    ['🍓', '🌷', '🍄'], ['🎃', '🍂', '🍁'], ['🌻', '🐝', '🌼'],
    ['🌲', '🌳', '🦔'], ['🐚', '🐟', '🌊'], ['🍇', '🦋', '🫐']
  ];
  var CONFETTI = ['#e53935', '#fb8c00', '#fdd835', '#43a047', '#1e88e5', '#8e24aa', '#ffffff'];

  function starPath(cx, cy, ro, ri) {
    var d = '';
    for (var i = 0; i < 10; i++) {
      var r = i % 2 ? ri : ro, a = -Math.PI / 2 + i * Math.PI / 5;
      d += (i ? 'L' : 'M') + (cx + r * Math.cos(a)).toFixed(2) + ' ' + (cy + r * Math.sin(a)).toFixed(2);
    }
    return d + 'Z';
  }

  function $(id) { return document.getElementById(id); }

  var el = {
    home: $('home'), game: $('game'), board: $('board'), svg: $('board-svg'),
    art: $('art'), fx: $('fx'), pawns: $('pawns'), strip: $('strip'),
    trayAnimal: $('tray-animal'), card: $('card'), deck: $('deck'),
    banner: $('banner'), bannerAnimal: $('banner-animal'), bannerExtra: $('banner-extra'),
    win: $('win'), confetti: $('confetti'), winAnimal: $('win-animal'),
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

  var settings = load(SETTINGS_KEY) || {};
  if (['cpu', '2', '3', '4'].indexOf(settings.players) < 0) settings.players = 'cpu';
  settings.picks = (Array.isArray(settings.picks) ? settings.picks : []).filter(function (a, i, arr) {
    return ANIMAL[a] && arr.indexOf(a) === i;
  });
  settings.noBack = settings.noBack !== false; // on unless turned off

  function needed() { return settings.players === 'cpu' ? 1 : Number(settings.players); }

  // Keep exactly as many picks as there are human players, filling in unused animals.
  function fillPicks() {
    settings.picks = settings.picks.slice(0, needed());
    for (var i = 0; settings.picks.length < needed() && i < ANIMALS.length; i++) {
      if (settings.picks.indexOf(ANIMALS[i].id) < 0) settings.picks.push(ANIMALS[i].id);
    }
  }
  fillPicks();

  // ---------- Board ----------

  var board = CL.buildBoard();
  var SQ = board.squares;

  function regionTint(r) { return TINTS[r]; }

  function buildArt() {
    var W = board.width, H = board.height, out = [];
    var base = SQ[0].y; // screen y of path height 0

    // Ground: each region's tint, blending into the next, with sky at the top.
    var stops = [{ o: 0, c: '#e6f3ff' }, { o: (SQ[board.finish].y - 60) / H, c: '#e6f3ff' }];
    for (var r = 0; r < TINTS.length; r++) {
      var sum = 0, n = 0;
      SQ.forEach(function (q) { if (q.type === 'color' && q.region === r) { sum += q.y; n++; } });
      stops.push({ o: sum / n / H, c: TINTS[r] });
    }
    stops.sort(function (a, b) { return a.o - b.o; });
    out.push('<defs><linearGradient id="ground" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="' + H + '">');
    stops.forEach(function (s) { out.push('<stop offset="' + s.o.toFixed(4) + '" stop-color="' + s.c + '"/>'); });
    out.push('</linearGradient></defs>');
    out.push('<rect width="' + W + '" height="' + H + '" fill="url(#ground)"/>');

    // Rainbow over the finish.
    var f = SQ[board.finish];
    for (var i = 0; i < 6; i++) {
      var rad = 104 - i * 8;
      out.push('<path d="M' + (f.x - rad) + ' ' + (f.y + 12) + 'A' + rad + ' ' + rad + ' 0 0 1 ' + (f.x + rad) + ' ' + (f.y + 12) +
        '" fill="none" stroke="' + CL.COLORS[i].hex + '" stroke-width="8.5"/>');
    }
    [-1, 1].forEach(function (side) {
      var cx = f.x + side * 96, cy = f.y + 14;
      out.push('<g fill="#fff"><ellipse cx="' + cx + '" cy="' + cy + '" rx="30" ry="15"/><ellipse cx="' + (cx - side * 10) +
        '" cy="' + (cy - 12) + '" rx="17" ry="14"/><ellipse cx="' + (cx + side * 13) + '" cy="' + (cy - 6) + '" rx="13" ry="11"/></g>');
    });

    // Road along the path.
    var pts = roadPoints(base);
    var d = 'M' + pts.map(function (p) { return p.x.toFixed(1) + ' ' + p.y.toFixed(1); }).join('L');
    out.push('<path d="' + d + '" fill="none" stroke="#e5d2ae" stroke-width="58" stroke-linecap="round" stroke-linejoin="round"/>');
    out.push('<path d="' + d + '" fill="none" stroke="#fffaf0" stroke-width="50" stroke-linecap="round" stroke-linejoin="round"/>');

    // Decorations in the open ground between the rows.
    decorations(pts).forEach(function (dd) {
      out.push('<text x="' + dd.x + '" y="' + dd.y + '" font-size="' + dd.size + '" text-anchor="middle" dy="0.35em" opacity="0.9">' + dd.e + '</text>');
    });

    // Rainbow bridges.
    board.bridgeList.forEach(function (b) {
      var a = SQ[b.from], c = SQ[b.to];
      var len = Math.hypot(c.x - a.x, c.y - a.y), nx = -(c.y - a.y) / len, ny = (c.x - a.x) / len;
      out.push('<line x1="' + a.x + '" y1="' + a.y + '" x2="' + c.x + '" y2="' + c.y + '" stroke="#fff" stroke-width="34" stroke-linecap="round"/>');
      for (var k = 0; k < 6; k++) {
        var off = (k - 2.5) * 4.6;
        out.push('<line x1="' + (a.x + nx * off).toFixed(1) + '" y1="' + (a.y + ny * off).toFixed(1) + '" x2="' + (c.x + nx * off).toFixed(1) +
          '" y2="' + (c.y + ny * off).toFixed(1) + '" stroke="' + CL.COLORS[k].hex + '" stroke-width="4.8"/>');
      }
    });

    // Squares.
    SQ.forEach(function (q) {
      out.push('<g transform="translate(' + q.x + ' ' + q.y + ')">');
      if (q.type === 'color') {
        var col = CL.COLORS[q.color];
        out.push('<rect transform="rotate(' + q.rot + ')" x="-20" y="-20" width="40" height="40" rx="9" fill="' + col.hex +
          '" stroke="' + col.dark + '" stroke-width="2.5"/>');
        out.push('<path transform="translate(-10.5 -10.5) scale(0.875)" d="' + SHAPES[col.shape] + '" fill="#fff" fill-opacity="0.92"/>');
        if (q.snail) {
          // A sign hanging under the square: the two colors that get you free.
          out.push('<rect x="-25" y="22" width="50" height="25" rx="8" fill="#fff" stroke="#8d6e4a" stroke-width="2"/>');
          q.snail.forEach(function (c, n) {
            var sc = CL.COLORS[c], x = n ? 12 : -12;
            out.push('<rect x="' + (x - 9.5) + '" y="25.5" width="19" height="18" rx="5" fill="' + sc.hex + '" stroke="' + sc.dark + '" stroke-width="1.5"/>');
            out.push('<path transform="translate(' + (x - 6.5) + ' 28) scale(0.54)" d="' + SHAPES[sc.shape] + '" fill="#fff"/>');
          });
          out.push('<text x="14" y="-14" font-size="19" text-anchor="middle" dy="0.35em">' + SNAIL + '</text>');
        }
      } else if (q.type === 'landmark') {
        out.push('<circle r="28" fill="' + regionTint(q.region) + '" stroke="' + CL.COLORS[q.region].hex + '" stroke-width="4.5"/>');
        out.push('<text font-size="32" text-anchor="middle" dy="0.35em">' + CL.LANDMARKS[q.landmark].emoji + '</text>');
      } else if (q.type === 'start') {
        out.push('<circle r="34" fill="#fff" stroke="#c9b28c" stroke-width="3" stroke-dasharray="7 5"/>');
      } else {
        out.push('<circle r="36" fill="#ffe27a" stroke="#f5b400" stroke-width="4.5"/>');
        out.push('<text font-size="38" text-anchor="middle" dy="0.35em">⭐</text>');
      }
      out.push('</g>');
    });
    return out.join('');
  }

  // Points along the road, in screen coordinates.
  function roadPoints(base) {
    var pts = [], last = SQ[board.finish - 1];
    for (var s = 0; s < last.s; s += 8) {
      var p = CL.pointAt(s);
      pts.push({ x: p.x, y: base - p.y });
    }
    pts.push({ x: last.x, y: last.y });
    pts.push({ x: SQ[board.finish].x, y: SQ[board.finish].y });
    return pts;
  }

  function decorations(road) {
    var list = [], seed = 7;
    function rand() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    var f = SQ[board.finish];
    for (var y = 30; y < board.height - 20; y += 44) {
      for (var x = 34; x < board.width - 20; x += 50) {
        var px = x + (rand() - 0.5) * 18, py = y + (rand() - 0.5) * 16, pick = rand(), size = 19 + rand() * 6;
        if (pick < 0.35) continue;
        if (Math.hypot(px - f.x, py - (f.y - 40)) < 125) continue; // the rainbow
        var ok = true, near = 0, nearD = Infinity;
        for (var i = 0; i < road.length && ok; i++) if (Math.hypot(road[i].x - px, road[i].y - py) < 40) ok = false;
        for (i = 0; i < SQ.length && ok; i++) {
          var dd = Math.hypot(SQ[i].x - px, SQ[i].y - py);
          if (dd < SQ[i].half + (SQ[i].snail ? 36 : 18)) ok = false;
          if (dd < nearD) { nearD = dd; near = i; }
        }
        board.bridgeList.forEach(function (b) {
          var a = SQ[b.from], c = SQ[b.to];
          if (py > c.y - 10 && py < a.y + 10 && Math.abs(px - (a.x + c.x) / 2) < 34) ok = false;
        });
        if (!ok) continue;
        var set = DECOR[SQ[near].region];
        list.push({ x: px.toFixed(1), y: py.toFixed(1), size: size.toFixed(0), e: set[Math.floor(rand() * set.length)] });
      }
    }
    return list;
  }

  el.svg.setAttribute('viewBox', '0 0 ' + board.width + ' ' + board.height);
  el.art.innerHTML = buildArt();

  function scale() { return (el.board.clientWidth || board.width) / board.width; }

  function sizeBoard() {
    el.svg.style.height = Math.round((el.board.clientWidth || board.width) * board.height / board.width) + 'px';
  }
  window.addEventListener('resize', sizeBoard);

  // ---------- Game state ----------

  var state = null;    // engine state (saved as is)
  var phase = 'idle';  // draw | flip | move | anim | wait | over | idle
  var target = -1;     // where the drawn card sends the current player
  var token = 0;       // bumped whenever a game ends or changes, so stale callbacks bail out
  var resumePending = false;
  var pawnEls = [], chipEls = [];
  var glowEl = null;

  function later(ms, fn) {
    var t = token;
    setTimeout(function () { if (t === token) fn(); }, ms * SPEED);
  }

  var raf = window.requestAnimationFrame ? window.requestAnimationFrame.bind(window)
    : function (f) { return setTimeout(function () { f(Date.now()); }, 16); };

  function animate(ms, step, done) {
    var t0 = null, t = token;
    ms *= SPEED;
    if (ms <= 0) { step(1); done(); return; }
    raf(function frame(now) {
      if (t !== token) return;
      if (t0 === null) t0 = now;
      var k = Math.min(1, (now - t0) / ms);
      step(k);
      if (k < 1) raf(frame); else done();
    });
  }

  function save() { if (state && state.winner < 0) store(SAVE_KEY, state); }
  function cur() { return state.players[state.turn]; }
  function humanTurn() { return state && !cur().cpu; }

  function startState(s, fresh) {
    token++;
    state = s;
    phase = 'idle';
    target = -1;
    resumePending = false;
    animating = -1;
    dragging = null;
    el.win.classList.add('hidden');
    el.confetti.innerHTML = '';
    el.banner.classList.add('hidden');
    buildPawns();
    buildStrip();
    showScreen('game');
    sizeBoard();
    placePawns();
    showCard(state.card, false, false);
    updateUI();
    scrollToSquare(cur().pos, false);
    if (fresh) { save(); beginTurn(); }
  }

  function newGame() {
    fillPicks();
    var players = settings.picks.map(function (a) { return { animal: a }; });
    if (settings.players === 'cpu') {
      var free = ANIMALS.filter(function (a) { return settings.picks.indexOf(a.id) < 0; });
      players.push({ animal: free[Math.floor(Math.random() * free.length)].id, cpu: true });
    }
    startState(freshGame(players, settings.noBack), true);
  }

  function playAgain() {
    var players = state.players.map(function (p) { return { animal: p.animal, cpu: p.cpu }; });
    startState(freshGame(players, state.noBack), true);
  }

  // Against the computer you always go first; with only people, a random player starts
  // (turns then go on in the order the animals were picked).
  function freshGame(players, noBack) {
    var s = CL.newGame(players, noBack);
    var vsCpu = players.some(function (p) { return p.cpu; });
    if (!vsCpu) s.turn = Math.floor(Math.random() * players.length);
    return s;
  }

  function restoreGame(saved) {
    var s = CL.validState(board, saved, function (a) { return !!ANIMAL[a]; });
    if (!s) return false;
    var started = s.card || s.discard.length || s.players.some(function (p) { return p.pos > 0; });
    if (!started) return false;
    startState(s, false);
    resumePending = true;
    el.resume.classList.remove('hidden');
    updateUI();
    return true;
  }

  function continueGame() {
    resumePending = false;
    el.resume.classList.add('hidden');
    if (state.card) { phase = 'flip'; handleCard(); } else beginTurn();
  }

  function goHome() {
    token++;
    resumePending = false;
    el.resume.classList.add('hidden');
    el.win.classList.add('hidden');
    el.confetti.innerHTML = '';
    state = null;
    phase = 'idle';
    store(SAVE_KEY, null);
    showScreen('home');
  }

  // ---------- Turns ----------

  function beginTurn() {
    phase = 'draw';
    target = -1;
    showCard(null, false, false);
    updateUI();
    scrollToSquare(cur().pos, true);
    showBanner(state.turn);
    if (cur().cpu) later(cur().stuck ? 1800 : 1300, drawCard);
  }

  function drawCard() {
    if (!state || phase !== 'draw' || resumePending) return;
    CL.drawCard(state);
    save();
    phase = 'flip';
    hideBanner();
    showCard(state.card, true, false);
    updateUI();
    later(550, handleCard);
  }

  function handleCard() {
    var p = cur(), o = CL.outcome(board, p.pos, state.card, state.noBack, p.stuck);
    target = o.target;
    if (o.kind === 'blocked') {
      // Stuck on a snail and this isn't one of its colors: still stuck, turn over.
      phase = 'wait';
      showCard(state.card, false, true);
      shakePawn(state.turn);
      updateUI();
      later(1500, endTurn);
    } else if (o.kind === 'redraw') {
      // "No going back": this picture is behind us. Throw it away and draw again.
      phase = 'wait';
      showCard(state.card, false, true);
      shakePawn(state.turn);
      updateUI();
      later(1500, function () {
        CL.discardCard(state);
        save();
        phase = 'draw';
        showCard(null, false, false);
        updateUI();
        if (cur().cpu) later(700, drawCard);
      });
    } else if (o.kind === 'stay') {
      phase = 'wait';
      updateUI();
      scrollToSquare(p.pos, true);
      hopInPlace(state.turn);
      later(1300, endTurn);
    } else {
      phase = 'move';
      updateUI();
      ensureVisible(p.pos, target);
      if (state.misses >= 2) showGlow();
      if (p.cpu) later(900, function () { moveTo(false); });
    }
  }

  // A tap on a square (or a dragged pawn let go over one).
  function attempt(idx, dropped) {
    if (!canMove() || idx < 0) return;
    if (idx === target) { moveTo(dropped); return; }
    if (idx === cur().pos) { placePawns(); return; }
    placePawns();
    state.misses++;
    save();
    showMiss(idx);
    shakePawn(state.turn);
    if (state.misses >= 2) {
      showGlow();
      ensureVisible(cur().pos, target);
    }
  }

  function canMove() { return state && phase === 'move' && !resumePending && humanTurn(); }

  function moveTo(dropped) {
    if (phase !== 'move') return;
    phase = 'anim';
    hideGlow();
    updateUI();
    var who = state.turn, from = cur().pos, to = target, land = CL.landing(board, to);
    var picture = CL.parseCard(state.card).landmark !== undefined;
    walk(who, from, to, dropped, picture, function () {
      if (land.bridge === null) { finishMove(); return; }
      later(250, function () {
        scrollToSquare(land.bridge, true);
        glide(who, to, land.bridge, 700, finishMove);
      });
    });
    function finishMove() {
      CL.arrive(board, state, to);
      placePawns();
      updateUI();
      if (state.winner >= 0) { celebrate(); return; }
      later(land.snail ? 700 : 350, endTurn);
    }
  }

  function endTurn() {
    CL.nextTurn(state);
    save();
    beginTurn();
  }

  function celebrate() {
    phase = 'over';
    store(SAVE_KEY, null);
    updateUI();
    var w = state.players[state.winner];
    el.winAnimal.textContent = ANIMAL[w.animal].e;
    el.confetti.innerHTML = '';
    for (var i = 0; i < 70; i++) {
      var c = document.createElement('i');
      c.style.left = (Math.random() * 100).toFixed(1) + '%';
      c.style.background = CONFETTI[i % CONFETTI.length];
      c.style.animationDuration = (2.2 + Math.random() * 2.4).toFixed(2) + 's';
      c.style.animationDelay = (-Math.random() * 4).toFixed(2) + 's';
      el.confetti.appendChild(c);
    }
    later(500, function () { el.win.classList.remove('hidden'); });
  }

  // ---------- Pawns ----------

  var SVGNS = 'http://www.w3.org/2000/svg';
  var swallowClick = false; // the click a mouse sends after a drag is not a tap
  var dragging = null; // { player, dx, dy, startX, startY, moved, clientX, clientY }
  var animating = -1;  // the pawn being animated (placePawns leaves it alone)

  function buildPawns() {
    el.pawns.innerHTML = '';
    pawnEls = state.players.map(function (p) {
      var g = document.createElementNS(SVGNS, 'g');
      g.setAttribute('class', 'pawn');
      g.innerHTML = '<g class="pawn-body"><ellipse cx="0" cy="16" rx="13" ry="4" fill="rgba(0,0,0,0.22)"/>' +
        '<circle class="pawn-ring" r="17"/><text font-size="23" text-anchor="middle" dy="0.35em">' + ANIMAL[p.animal].e + '</text>' +
        '<text class="pawn-snail" x="13" y="12" font-size="15" text-anchor="middle" dy="0.35em">' + SNAIL + '</text></g>';
      el.pawns.appendChild(g);
      return g;
    });
  }

  var OFFSETS = {
    1: [[0, 0]],
    2: [[-9, 0], [9, 0]],
    3: [[-10, 6], [10, 6], [0, -9]],
    4: [[-9, -9], [9, -9], [-9, 9], [9, 9]]
  };
  var START_OFFSETS = [[-14, -14], [14, -14], [-14, 14], [14, 14]];

  // Where pawn i sits when at rest (pawns sharing a square spread out a little).
  function restPoint(i) {
    var pos = state.players[i].pos, q = SQ[pos];
    if (pos === 0) {
      var o0 = START_OFFSETS[i];
      return { x: q.x + o0[0], y: q.y + o0[1], s: 1 };
    }
    var same = [];
    state.players.forEach(function (p, j) { if (p.pos === pos) same.push(j); });
    var o = OFFSETS[same.length][same.indexOf(i)];
    return { x: q.x + o[0], y: q.y + o[1], s: same.length > 1 ? 0.85 : 1 };
  }

  function setPawn(i, x, y, s) {
    pawnEls[i].setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')' + (s && s !== 1 ? ' scale(' + s.toFixed(3) + ')' : ''));
  }

  function placePawns() {
    if (!state) return;
    state.players.forEach(function (p, i) {
      if (i === animating || (dragging && dragging.player === i)) return;
      var r = restPoint(i);
      setPawn(i, r.x, r.y, r.s);
    });
    // The current player's pawn on top.
    var top = pawnEls[state.turn];
    if (top && top.parentNode === el.pawns && el.pawns.lastElementChild !== top) el.pawns.appendChild(top);
  }

  // Color cards hop square by square; picture cards (and long moves) fly there in one jump.
  function walk(i, from, to, dropped, fly, done) {
    animating = i;
    var a = SQ[from], b = SQ[to];
    if (dropped) { setPawn(i, b.x, b.y, 1); animating = -1; done(); return; }
    var steps = to - from;
    if (!fly && steps > 0 && steps <= 14) {
      var k = from;
      (function hop() {
        if (k === to) { animating = -1; done(); return; }
        var p = SQ[k], q = SQ[k + 1];
        k++;
        animate(170, function (t) {
          var lift = Math.sin(Math.PI * t);
          setPawn(i, p.x + (q.x - p.x) * t, p.y + (q.y - p.y) * t - 14 * lift, 1 + 0.15 * lift);
        }, hop);
      })();
    } else {
      // Long jumps (pictures, either way): fly in one arc.
      var dist = Math.hypot(b.x - a.x, b.y - a.y), ms = Math.min(1400, 500 + dist * 0.8);
      scrollToSquare(to, true);
      animate(ms, function (t) {
        var e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2, lift = Math.sin(Math.PI * t);
        setPawn(i, a.x + (b.x - a.x) * e, a.y + (b.y - a.y) * e - Math.min(80, dist * 0.25) * lift, 1 + 0.35 * lift);
      }, function () { animating = -1; done(); });
    }
  }

  function glide(i, from, to, ms, done) {
    animating = i;
    var a = SQ[from], b = SQ[to];
    animate(ms, function (t) {
      var e = t * t * (3 - 2 * t);
      setPawn(i, a.x + (b.x - a.x) * e, a.y + (b.y - a.y) * e, 1 + 0.1 * Math.sin(Math.PI * t));
    }, function () { animating = -1; done(); });
  }

  function hopInPlace(i) {
    var r = restPoint(i);
    animating = i;
    animate(500, function (t) {
      var lift = Math.sin(Math.PI * t);
      setPawn(i, r.x, r.y - 20 * lift, r.s * (1 + 0.2 * lift));
    }, function () { animating = -1; placePawns(); });
  }

  function shakePawn(i) {
    var g = pawnEls[i];
    if (!g) return;
    g.classList.remove('shake');
    if (g.getBoundingClientRect) g.getBoundingClientRect(); // restart the animation
    g.classList.add('shake');
    later(460, function () { g.classList.remove('shake'); });
  }

  // ---------- Effects ----------

  function showGlow() {
    hideGlow();
    if (target < 0) return;
    var q = SQ[target];
    // Dim the whole board except the right square, ring it in gold and point at it.
    // (Pawns are drawn above this layer, so they stay bright.)
    var r = q.half + 10, W = board.width, H = board.height;
    glowEl = document.createElementNS(SVGNS, 'g');
    glowEl.setAttribute('class', 'glow');
    glowEl.innerHTML =
      '<path class="glow-dim" fill-rule="evenodd" d="M0 0H' + W + 'V' + H + 'H0Z' +
        'M' + (q.x - r) + ' ' + q.y + 'a' + r + ' ' + r + ' 0 1 0 ' + 2 * r + ' 0a' + r + ' ' + r + ' 0 1 0 ' + -2 * r + ' 0Z"/>' +
      '<g transform="translate(' + q.x + ' ' + q.y + ')"><g class="glow-ring">' +
        '<circle r="' + r + '" fill="none" stroke="#2d2340" stroke-width="11"/>' +
        '<circle r="' + r + '" fill="none" stroke="#ffd400" stroke-width="6"/></g></g>' +
      '<g transform="translate(' + q.x + ' ' + (q.y - r - 24) + ')"><text class="glow-hand" font-size="40" text-anchor="middle" dy="0.35em">👇</text></g>';
    el.fx.appendChild(glowEl);
  }

  function hideGlow() {
    if (glowEl && glowEl.parentNode) glowEl.parentNode.removeChild(glowEl);
    glowEl = null;
  }

  function showMiss(idx) {
    var q = SQ[idx], g = document.createElementNS(SVGNS, 'g');
    g.setAttribute('class', 'miss');
    g.setAttribute('transform', 'translate(' + q.x + ' ' + q.y + ')');
    g.innerHTML = '<circle r="17" fill="#fff" stroke="#e53935" stroke-width="3"/>' +
      '<path d="M-7 -7L7 7M7 -7L-7 7" stroke="#e53935" stroke-width="4" stroke-linecap="round"/>';
    el.fx.appendChild(g);
    setTimeout(function () { if (g.parentNode) g.parentNode.removeChild(g); }, 850);
  }

  // Whose turn it is; a player stuck on a snail also sees the two colors that free them.
  function showBanner(i) {
    var p = state.players[i], stuck = p.stuck && board.snails[p.pos];
    el.bannerAnimal.textContent = ANIMAL[p.animal].e;
    el.bannerExtra.innerHTML = stuck ? '<span class="banner-snail">' + SNAIL + '</span>' +
      stuck.map(function (c) { return blobHTML(c, 'mini-blob'); }).join('') : '';
    el.banner.classList.remove('hidden', 'show', 'long');
    void el.banner.offsetWidth; // restart the animation
    el.banner.classList.add('show');
    if (stuck) el.banner.classList.add('long');
    var t = token;
    setTimeout(function () { if (t === token) hideBanner(); }, (stuck ? 1600 : 1000) * Math.max(SPEED, 0.01));
  }
  function hideBanner() { el.banner.classList.add('hidden'); el.banner.classList.remove('show', 'long'); }

  // ---------- Cards ----------

  function cardHTML(card) {
    var c = CL.parseCard(card);
    if (c.landmark !== undefined) {
      return '<div class="face pic" style="background:' + TINTS[c.landmark] + '">' + CL.LANDMARKS[c.landmark].emoji + '</div>';
    }
    var blob = blobHTML(c.color, 'blob');
    return '<div class="face">' + blob + (c.count === 2 ? blob : '') + '</div>';
  }

  function blobHTML(color, cls) {
    var col = CL.COLORS[color];
    return '<div class="' + cls + '" style="background:' + col.hex + ';border-color:' + col.dark + '">' +
      '<svg viewBox="0 0 24 24"><path d="' + SHAPES[col.shape] + '" fill="#fff"/></svg></div>';
  }

  // With no card out, a stuck player's empty card space shows the two colors they need.
  function showCard(card, flip, nope) {
    var pair = !card && state && cur().stuck && board.snails[cur().pos];
    el.card.className = 'play-card' + (card ? '' : ' empty') + (nope ? ' nope' : '');
    el.card.innerHTML = card ? cardHTML(card) : pair ? '<div class="face want">' + pair.map(function (c) {
      return blobHTML(c, 'blob');
    }).join('') + '</div>' : '';
    if (flip) {
      void el.card.offsetWidth;
      el.card.classList.add('flip');
    }
  }

  // ---------- Scrolling ----------

  function scrollTo(top, smooth) {
    var max = Math.max(0, (el.board.scrollHeight || 0) - (el.board.clientHeight || 0));
    top = Math.max(0, Math.min(max, top));
    if (el.board.scrollTo) {
      try { el.board.scrollTo({ top: top, behavior: smooth ? 'smooth' : 'auto' }); return; } catch (e) { /* old browser */ }
    }
    el.board.scrollTop = top;
  }

  function scrollToSquare(idx, smooth) {
    scrollTo(SQ[idx].y * scale() - (el.board.clientHeight || 0) / 2, smooth);
  }

  // Show both squares if they fit; otherwise the second one.
  function ensureVisible(a, b) {
    var s = scale(), h = el.board.clientHeight || 0, top = el.board.scrollTop || 0;
    var lo = Math.min(SQ[a].y, SQ[b].y) * s - 50, hi = Math.max(SQ[a].y, SQ[b].y) * s + 50;
    if (lo >= top && hi <= top + h) return;
    if (hi - lo <= h) scrollTo((lo + hi) / 2 - h / 2, true);
    else scrollToSquare(b, true);
  }

  // ---------- Touch: tap a square, or drag your pawn ----------

  function toBoard(clientX, clientY) {
    var r = el.svg.getBoundingClientRect(), s = (r.width || board.width) / board.width;
    return { x: (clientX - r.left) / s, y: (clientY - r.top) / s };
  }

  function nearestSquare(p, slack) {
    var best = -1, bestD = Infinity;
    for (var i = 0; i < SQ.length; i++) {
      var d = Math.hypot(SQ[i].x - p.x, SQ[i].y - p.y);
      if (d <= SQ[i].half + slack && d < bestD) { bestD = d; best = i; }
    }
    return best;
  }

  function onMyPawn(clientX, clientY) {
    if (!canMove()) return false;
    var p = toBoard(clientX, clientY), r = restPoint(state.turn);
    return Math.hypot(p.x - r.x, p.y - r.y) <= 24;
  }

  el.svg.addEventListener('click', function (e) {
    if (!canMove() || dragging || swallowClick) return;
    if (onMyPawn(e.clientX, e.clientY)) return; // a tap on your own pawn is not a guess
    attempt(nearestSquare(toBoard(e.clientX, e.clientY), 8), false);
  });

  // Pressing on your own pawn must not scroll the board.
  el.svg.addEventListener('touchstart', function (e) {
    var t = e.touches && e.touches[0];
    if (t && e.touches.length === 1 && onMyPawn(t.clientX, t.clientY)) e.preventDefault();
  }, { passive: false });

  el.svg.addEventListener('pointerdown', function (e) {
    if (dragging || !onMyPawn(e.clientX, e.clientY)) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    var p = toBoard(e.clientX, e.clientY), r = restPoint(state.turn);
    dragging = {
      player: state.turn, id: e.pointerId, dx: r.x - p.x, dy: r.y - p.y,
      startX: e.clientX, startY: e.clientY, clientX: e.clientX, clientY: e.clientY, moved: false
    };
    pawnEls[state.turn].classList.add('drag');
    autoScroll();
  });

  function dragTo(clientX, clientY) {
    var p = toBoard(clientX, clientY);
    setPawn(dragging.player, p.x + dragging.dx, p.y + dragging.dy, 1.2);
  }

  window.addEventListener('pointermove', function (e) {
    if (!dragging || e.pointerId !== dragging.id) return;
    dragging.clientX = e.clientX; dragging.clientY = e.clientY;
    if (Math.hypot(e.clientX - dragging.startX, e.clientY - dragging.startY) > 6) dragging.moved = true;
    if (dragging.moved) dragTo(e.clientX, e.clientY);
  });

  function endDrag(e, cancelled) {
    if (!dragging || e.pointerId !== dragging.id) return;
    var d = dragging;
    dragging = null;
    if (pawnEls[d.player]) pawnEls[d.player].classList.remove('drag');
    if (!d.moved || cancelled || !canMove()) { placePawns(); return; }
    var p = toBoard(e.clientX, e.clientY);
    var idx = nearestSquare({ x: p.x + d.dx, y: p.y + d.dy }, 14);
    if (idx < 0) { placePawns(); return; }
    attempt(idx, true);
    // The click that follows a drag is not a tap.
    swallowClick = true;
    setTimeout(function () { swallowClick = false; }, 50);
  }

  window.addEventListener('pointerup', function (e) { endDrag(e, false); });
  window.addEventListener('pointercancel', function (e) { endDrag(e, true); });

  // While dragging near the top or bottom edge, scroll the board along.
  function autoScroll() {
    if (!dragging || !el.board.getBoundingClientRect) return;
    raf(function () {
      if (!dragging) return;
      var r = el.board.getBoundingClientRect(), y = dragging.clientY, step = 0;
      if (y < r.top + 60) step = -Math.min(14, (r.top + 60 - y) / 4 + 3);
      else if (y > r.bottom - 60) step = Math.min(14, (y - (r.bottom - 60)) / 4 + 3);
      if (step && dragging.moved) {
        el.board.scrollTop += step;
        dragTo(dragging.clientX, dragging.clientY);
      }
      autoScroll();
    });
  }

  // ---------- UI ----------

  function buildStrip() {
    el.strip.innerHTML = '';
    chipEls = state.players.map(function (p, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.textContent = ANIMAL[p.animal].e;
      var mini = document.createElement('span');
      mini.className = 'mini';
      b.appendChild(mini);
      b.addEventListener('click', function () { if (state) scrollToSquare(state.players[i].pos, true); });
      el.strip.appendChild(b);
      return { btn: b, mini: mini };
    });
  }

  function updateUI() {
    if (!state) return;
    var me = cur();
    chipEls.forEach(function (c, i) {
      var p = state.players[i];
      c.btn.classList.toggle('active', i === state.turn && phase !== 'over');
      c.mini.textContent = p.stuck ? SNAIL : (p.cpu ? ROBOT : '');
    });
    pawnEls.forEach(function (g, i) {
      g.classList.toggle('current', i === state.turn);
      g.classList.toggle('mover', i === state.turn && phase === 'move' && !me.cpu && !resumePending);
      g.classList.toggle('stuck', state.players[i].stuck);
    });
    el.trayAnimal.textContent = ANIMAL[me.animal].e;
    var ready = phase === 'draw' && !me.cpu && !resumePending;
    el.deck.classList.toggle('ready', ready);
    el.deck.disabled = !ready;
    placePawns();
  }

  function showScreen(name) {
    el.home.classList.toggle('hidden', name !== 'home');
    el.game.classList.toggle('hidden', name !== 'game');
    if (name === 'home') refreshHome();
  }

  // ---------- Home ----------

  var animalBtns = {};
  ANIMALS.forEach(function (a) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'animal';
    b.setAttribute('data-value', a.id);
    b.setAttribute('aria-label', a.id);
    b.textContent = a.e;
    var badge = document.createElement('span');
    badge.className = 'badge';
    b.appendChild(badge);
    b.addEventListener('click', function () { pickAnimal(a.id); });
    $('animals').appendChild(b);
    animalBtns[a.id] = { btn: b, badge: badge };
  });

  function pickAnimal(id) {
    var i = settings.picks.indexOf(id);
    if (i >= 0) settings.picks.splice(i, 1);
    else if (settings.picks.length < needed()) settings.picks.push(id);
    else settings.picks[settings.picks.length - 1] = id;
    store(SETTINGS_KEY, settings);
    refreshHome();
  }

  function refreshHome() {
    var segs = $('seg-players').querySelectorAll('button');
    for (var i = 0; i < segs.length; i++) segs[i].classList.toggle('active', segs[i].getAttribute('data-value') === settings.players);
    var n = needed(), many = n > 1;
    ANIMALS.forEach(function (a) {
      var k = settings.picks.indexOf(a.id), ab = animalBtns[a.id];
      ab.btn.classList.toggle('picked', k >= 0);
      ab.badge.textContent = k >= 0 ? String(k + 1) : '';
      ab.badge.classList.toggle('on', many);
    });
    $('pick-label').textContent = many ? 'Player Animals' : 'Your animal';
    var left = n - settings.picks.length;
    $('pick-hint').textContent = left > 0 ? 'Pick ' + left + ' more' : (many ? 'Tap a picked animal to remove it.' : 'The computer gets one of the other animals.');
    $('btn-play').disabled = left > 0;
    $('opt-noback').checked = settings.noBack;
    showNoBackText();
  }

  function showNoBackText() {
    $('noback-text').textContent = settings.noBack
      ? 'Picture cards never send anyone backward' : 'Picture cards can send players backward';
  }

  $('seg-players').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    settings.players = b.getAttribute('data-value');
    fillPicks();
    store(SETTINGS_KEY, settings);
    refreshHome();
  });

  $('opt-noback').addEventListener('change', function () {
    settings.noBack = !!$('opt-noback').checked;
    store(SETTINGS_KEY, settings);
    showNoBackText();
  });

  $('btn-play').addEventListener('click', function () {
    if (settings.picks.length === needed()) newGame();
  });

  el.deck.addEventListener('click', function () {
    if (state && humanTurn() && phase === 'draw') drawCard();
  });

  $('btn-again').addEventListener('click', function () { if (state) playAgain(); });
  $('btn-home').addEventListener('click', goHome);

  $('btn-quit').addEventListener('click', function () {
    if (!state) return;
    if (phase === 'over') goHome();
    else el.modal.classList.remove('hidden');
  });
  $('modal-cancel').addEventListener('click', function () { el.modal.classList.add('hidden'); });
  $('modal-ok').addEventListener('click', function () {
    el.modal.classList.add('hidden');
    goHome();
  });

  $('resume-ok').addEventListener('click', continueGame);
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
      var ownScope = new URL('./', location.href).href;
      navigator.serviceWorker.getRegistrations().then(function (regs) {
        regs.forEach(function (r) { if (r.scope === ownScope) r.unregister(); });
      }).catch(function () {});
      if (window.caches) {
        caches.keys().then(function (keys) {
          keys.forEach(function (k) { if (k.indexOf('cl-') === 0) caches.delete(k); });
        }).catch(function () {});
      }
    } else {
      navigator.serviceWorker.register('sw.js').catch(function () { /* offline support unavailable */ });
    }
  }
})();
