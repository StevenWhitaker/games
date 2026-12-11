(function () {
  'use strict';

  var APP_VERSION = '1.0.0';
  var E = window.SBEngine;
  var SIZE = E.SIZE;
  var LEVEL_NAMES = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
  var LEVEL_DESC = {
    easy: 'Fires mostly at random, and only sometimes chases a ship it has hit.',
    medium: 'Searches in a pattern, and chases down every ship it hits.',
    hard: 'Works out where your ships are most likely to be. Tough to beat!'
  };
  var SAVE_KEY = 'sb.game.v1';
  var SETTINGS_KEY = 'sb.settings.v1';
  var END_POP_MS = 600;     // style.css .end-box pop animation, plus a little
  var END_DELAY = 1000;    // ms from the last shot to the end-of-game dialog, so the sinking can be seen
  var CONFETTI = ['#ffd54f', '#e8431c', '#1f5fd1', '#43a047', '#ffffff', '#8e24aa'];
  var DRAG_START = 6;      // px a finger moves before a press on a ship becomes a drag
  var CPU_DELAY = 1000;    // ms before the computer fires
  var CPU_SINK_DELAY = 1600; // ...a little longer after you sink a ship, to enjoy it
  var MAX_BOARD = 520;     // px

  function $(id) { return document.getElementById(id); }

  var el = {
    home: $('home'), place: $('place'), game: $('game'),
    placeArea: $('place-area'), placeBoard: $('place-board'), placeTitle: $('place-title'), placeInfo: $('place-info'),
    targetArea: $('target-area'), target: $('target'), mini: $('mini'),
    enemyLabel: $('enemy-label'), enemyFleet: $('enemy-fleet'), myFleet: $('my-fleet'), info: $('game-info'),
    statusMain: $('status-main'), statusSub: $('status-sub'), done: $('btn-done'),
    end: $('end'), endTitle: $('end-title'), endCols: [$('end-col-0'), $('end-col-1')], confetti: $('confetti'),
    handoff: $('handoff'), handoffTitle: $('handoff-title'), handoffText: $('handoff-text'),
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
  if (!LEVEL_NAMES[settings.level]) settings.level = 'medium';

  // ---------- Game state ----------

  // game = { mode: '1p' | '2p', level, fleets: [fleet, fleet], shots: [[squares], [squares]],
  //          first, turn: 0 | 1, done }
  // Player 0 is you (1 player) or Player 1; player 1 is the computer or Player 2. shots[p] are the
  // squares player p has fired at, in the other player's sea. done (2 players): the player whose
  // turn it is has fired and is looking at the result before tapping Done.
  var game = null;
  var resumePending = false; // the Resume dialog is up: no playing until it's answered
  var cpuTimer = null;
  var endTimer = null;
  var fresh = null;          // the shot just fired, { p (shooter), q }: its mark animates in

  function saveGame() { store(SAVE_KEY, game); }
  function other(p) { return 1 - p; }
  function playerName(p) { return 'Player ' + (p + 1); }

  // The player who has sunk the other's whole fleet, or -1.
  function winner() {
    if (!game) return -1;
    for (var p = 0; p < 2; p++) if (E.results(game.fleets[other(p)], game.shots[p]).over) return p;
    return -1;
  }
  function anyShots() { return !!game && game.shots[0].length + game.shots[1].length > 0; }

  // Whose boards are on the screen: you against the computer; with 2 players, whoever's turn it is.
  function viewer() { return game.mode === '1p' ? 0 : game.turn; }

  // What player p's last shot did: { q, hit, sunk (ship or -1) }, or null if p hasn't fired.
  function lastShot(p) {
    var s = game.shots[p];
    if (!s.length) return null;
    var q = s[s.length - 1];
    var r = E.fire(game.fleets[other(p)], s.slice(0, -1), q);
    return { q: q, hit: r.hit, sunk: r.sunk };
  }

  // Stops the computer's pending shot and the end-of-game dialog (pending or shown).
  function stopCpu() {
    if (cpuTimer !== null) { clearTimeout(cpuTimer); cpuTimer = null; }
    if (endTimer !== null) { clearTimeout(endTimer); endTimer = null; }
    el.end.classList.add('hidden');
    el.confetti.innerHTML = '';
  }

  function startGame(mode, fleets) {
    stopCpu();
    resumePending = false;
    var first = Math.random() < 0.5 ? 0 : 1;
    game = {
      mode: mode, level: settings.level, fleets: fleets, shots: [[], []],
      first: first, turn: first, done: false
    };
    saveGame();
    showScreen('game');
    render();
    if (mode === '2p') {
      showHandoff(playerName(first) + ' goes first',
        first === 1 ? 'Tap Ready to start.' : 'Pass the game to Player 1, then tap Ready.');
    } else if (game.turn === 1) {
      scheduleCpu(CPU_DELAY);
    }
  }

  // Rebuilds a saved game. Returns false if there's nothing worth resuming.
  function restoreGame(saved) {
    if (!saved || (saved.mode !== '1p' && saved.mode !== '2p')) return false;
    if (saved.mode === '1p' && !LEVEL_NAMES[saved.level]) return false;
    if (!Array.isArray(saved.fleets) || !E.isFleet(saved.fleets[0]) || !E.isFleet(saved.fleets[1])) return false;
    if (!Array.isArray(saved.shots) || !E.isShots(saved.shots[0]) || !E.isShots(saved.shots[1])) return false;
    if ((saved.turn !== 0 && saved.turn !== 1) || (saved.first !== 0 && saved.first !== 1)) return false;
    game = {
      mode: saved.mode, level: saved.level, fleets: [E.copyFleet(saved.fleets[0]), E.copyFleet(saved.fleets[1])],
      shots: [saved.shots[0].slice(), saved.shots[1].slice()],
      first: saved.first, turn: saved.turn, done: !!saved.done && saved.mode === '2p'
    };
    // A finished game, or one with no shots yet, isn't worth resuming: start on the home screen.
    if (winner() >= 0 || !anyShots()) { game = null; return false; }
    // 2 players: a shot whose result was being looked at counts as done; the next player is up.
    if (game.done) { game.done = false; game.turn = other(game.turn); }
    saveGame();
    showScreen('game');
    resumePending = true;
    render();
    // 2 players: the boards stay hidden until the right player has the game.
    if (game.mode === '2p') turnHandoff();
    el.resume.classList.remove('hidden');
    return true;
  }

  function goHome() {
    stopCpu();
    cancelPointer();
    resumePending = false;
    el.resume.classList.add('hidden');
    el.modal.classList.add('hidden');
    hideHandoff();
    game = null;
    placing = null;
    store(SAVE_KEY, null);
    showScreen('home');
  }

  function askQuit() {
    if (!game || winner() >= 0 || !anyShots()) goHome(); // nothing to lose
    else el.modal.classList.remove('hidden');
  }

  // A person can fire now (not the computer's turn, not after a shot waiting for Done).
  function canAim() {
    return !!game && !resumePending && winner() < 0 && !game.done &&
      (game.mode === '2p' || game.turn === 0) &&
      el.handoff.classList.contains('hidden') && !el.game.classList.contains('hidden');
  }

  function humanFire(q) {
    if (!canAim() || game.shots[game.turn].indexOf(q) >= 0) return;
    var p = game.turn;
    var r = E.fire(game.fleets[other(p)], game.shots[p], q);
    game.shots[p].push(q);
    fresh = { p: p, q: q };
    if (r.over) {
      store(SAVE_KEY, null); // a finished game isn't kept
      scheduleEnd();
    } else if (game.mode === '2p') {
      game.done = true;
      saveGame();
    } else {
      game.turn = 1;
      saveGame();
      scheduleCpu(r.sunk >= 0 ? CPU_SINK_DELAY : CPU_DELAY);
    }
    render();
    fresh = null;
  }

  function scheduleCpu(ms) {
    stopCpu();
    cpuTimer = setTimeout(function () {
      cpuTimer = null;
      cpuFire();
    }, ms);
  }

  function cpuFire() {
    if (!game || game.mode !== '1p' || game.turn !== 1 || resumePending || winner() >= 0) return;
    var q = E.chooseShot(game.fleets[0], game.shots[1], game.level);
    var r = E.fire(game.fleets[0], game.shots[1], q);
    game.shots[1].push(q);
    fresh = { p: 1, q: q };
    if (r.over) { store(SAVE_KEY, null); scheduleEnd(); }
    else { game.turn = 0; saveGame(); }
    render();
    fresh = null;
  }

  // 2 players: the shooter has seen the result; hide the boards and pass the game.
  function finishTurn() {
    if (!game || game.mode !== '2p' || !game.done || resumePending) return;
    game.done = false;
    game.turn = other(game.turn);
    saveGame();
    render();
    turnHandoff();
  }

  function turnHandoff() {
    var name = playerName(game.turn);
    showHandoff(name + "'s turn", 'Pass the game to ' + name + ', then tap Ready.');
  }

  // ---------- Handing the game over ----------

  var handoffDone = null;

  function showHandoff(title, text, then) {
    cancelPointer();
    el.handoffTitle.textContent = title;
    el.handoffText.textContent = text;
    handoffDone = then || null;
    el.handoff.classList.remove('hidden');
  }
  function hideHandoff() {
    el.handoff.classList.add('hidden');
    handoffDone = null;
  }

  // ---------- Drawing ----------

  function pct(n) { return (n * 100 / SIZE) + '%'; }

  function place(d, r, c, w, h) {
    d.style.left = pct(c);
    d.style.top = pct(r);
    d.style.width = pct(w);
    d.style.height = pct(h);
  }

  // A ship seen from above, drawn lying across with the bow on the left (10 units a square);
  // `down` turns it to lie down with the bow at the top. Each kind has its own deck.
  function shipSvg(k, down) {
    var L = E.FLEET[k].len, W = L * 10, n = function (v) { return +v.toFixed(2); };
    var hull, deck = '';
    function rect(x, y, w, h, r) {
      return '<rect class="d" x="' + n(x) + '" y="' + n(y) + '" width="' + n(w) + '" height="' + n(h) + '" rx="' + (r || 0.8) + '"/>';
    }
    // A gun turret, its barrel pointing toward the bow (dir -1) or the stern (dir 1).
    function turret(x, dir) {
      return '<line class="dl" x1="' + x + '" y1="5" x2="' + (x + dir * 4.6) + '" y2="5"/><circle class="d" cx="' + x + '" cy="5" r="2.1"/>';
    }
    function dot(x, r) { return '<circle class="d" cx="' + n(x) + '" cy="5" r="' + r + '"/>'; }
    if (k === 3) {
      // Submarine: a rounded hull, a conning tower and a periscope.
      hull = 'M1.2 5 Q1.2 2.4 6 2.4 H' + (W - 7) + ' Q' + (W - 1.2) + ' 2.4 ' + (W - 1.2) + ' 5 Q' + (W - 1.2) + ' 7.6 ' +
        (W - 7) + ' 7.6 H6 Q1.2 7.6 1.2 5Z';
      deck = rect(W * 0.36, 3.6, 7, 2.8, 1.4) + dot(W * 0.36 + 2, 0.7) +
        '<line class="dl" x1="' + (W - 8) + '" y1="5" x2="' + (W - 3) + '" y2="5"/>';
    } else {
      var t = k === 0 ? 1.2 : 1.7, b = 10 - t;
      // The bow tapers over most of its square only, so the hull still fills the square.
      var bx = k === 0 ? 2.4 : 3, be = k === 0 ? 6 : 7.5;
      hull = 'M0.6 5 Q' + bx + ' ' + t + ' ' + be + ' ' + t + ' H' + (W - 1.8) + ' Q' + (W - 0.8) + ' ' + t + ' ' +
        (W - 0.8) + ' ' + (t + 1) + ' V' + (b - 1) + ' Q' + (W - 0.8) + ' ' + b + ' ' + (W - 1.8) + ' ' + b + ' H' + be + ' Q' +
        bx + ' ' + b + ' 0.6 5Z';
      if (k === 0) {
        // Carrier: a flight deck with a dashed runway and the island on one side.
        deck = '<line class="dl dash" x1="7" y1="5" x2="' + (W - 4) + '" y2="5"/>' + rect(W * 0.58, 1.6, 8, 2.4, 0.6);
      } else if (k === 1) {
        // Cruiser: guns fore and aft, a bridge and a funnel.
        deck = turret(9, -1) + rect(14, 3.3, 9, 3.4) + dot(26.5, 1.4) + turret(W - 8, 1);
      } else if (k === 2) {
        // Destroyer: a gun forward, a bridge and a funnel.
        deck = turret(8.5, -1) + rect(13.5, 3.4, 7, 3.2) + dot(24, 1.4);
      } else {
        // Patrol boat: a cabin and a mast.
        deck = rect(7, 3.3, 6.5, 3.4) + dot(15.5, 0.9);
      }
    }
    var body = '<path class="h" d="' + hull + '"/>' + deck;
    if (down) return '<svg viewBox="0 0 10 ' + W + '" aria-hidden="true"><g transform="matrix(0 1 -1 0 10 0)">' + body + '</g></svg>';
    return '<svg viewBox="0 0 ' + W + ' 10" aria-hidden="true">' + body + '</svg>';
  }

  function shipEl(ship, k, cls) {
    var len = E.FLEET[k].len;
    var d = document.createElement('div');
    d.className = 'ship ' + (ship.h ? 'across' : 'down') + (cls ? ' ' + cls : '');
    place(d, ship.r, ship.c, ship.h ? len : 1, ship.h ? 1 : len);
    d.style.setProperty('--len', String(len));
    d.setAttribute('data-ship', String(k));
    d.innerHTML = shipSvg(k, !ship.h);
    return d;
  }

  function markEl(q, hit, cls) {
    var d = document.createElement('div');
    d.className = 'mark ' + (hit ? 'hit' : 'miss') + (cls ? ' ' + cls : '');
    place(d, Math.floor(q / SIZE), q % SIZE, 1, 1);
    d.setAttribute('data-square', String(q));
    d.appendChild(document.createElement('span'));
    return d;
  }

  // A sea: player `shooter`'s shots into `fleet`. shipClass(k, results) gives each ship's class,
  // or null to leave it out (not found yet). Returns the results of the shots.
  function drawSea(board, fleet, shooter, shipClass, noRing) {
    board.innerHTML = '';
    var shots = game.shots[shooter];
    var res = E.results(fleet, shots);
    var justNow = fresh && fresh.p === shooter ? fresh.q : -1;
    fleet.forEach(function (ship, k) {
      var cls = shipClass(k, res);
      if (cls === null) return;
      if (res.sunk[k] && justNow >= 0 && res.shipAt[justNow] === k) cls += ' new'; // just sunk: fades in
      board.appendChild(shipEl(ship, k, cls));
    });
    shots.forEach(function (q, i) {
      var cls = [];
      if (i === shots.length - 1 && !noRing) cls.push('last');
      if (q === justNow) cls.push('new');
      board.appendChild(markEl(q, res.marks[q] === 2, cls.join(' ')));
    });
    return res;
  }

  function drawFleetLine(box, sunk) {
    box.innerHTML = '';
    E.FLEET.forEach(function (f, k) {
      var s = document.createElement('span');
      s.className = 'tship' + (sunk[k] ? ' sunk' : '');
      s.style.setProperty('--len', String(f.len));
      s.innerHTML = shipSvg(k, false);
      s.setAttribute('title', f.name + (sunk[k] ? ' (sunk)' : ''));
      box.appendChild(s);
    });
  }

  // Crosshairs while aiming (created by render, moved by drawAim).
  var aimEls = null;

  function render() {
    if (!game) return;
    var me = viewer(), them = other(me), win = winner();
    var vsCpu = game.mode === '1p';

    el.info.textContent = vsCpu ? 'vs Computer · ' + LEVEL_NAMES[game.level] : '2 Players';
    el.enemyLabel.textContent = vsCpu ? "Computer's fleet" : playerName(them) + "'s fleet";

    // The sea I fire into: sunk ships are shown, and at the end the ones still afloat too.
    var tres = drawSea(el.target, game.fleets[them], me, function (k, res) {
      if (res.sunk[k]) return 'sunk';
      return win >= 0 ? 'afloat' : null;
    });
    // My own sea: my ships and the other player's shots.
    var mres = drawSea(el.mini, game.fleets[me], them, function (k, res) {
      return res.sunk[k] ? 'mine sunk' : 'mine';
    });
    drawFleetLine(el.enemyFleet, tres.sunk);
    drawFleetLine(el.myFleet, mres.sunk);

    aimEls = { row: document.createElement('div'), col: document.createElement('div'), dot: document.createElement('div') };
    aimEls.row.className = 'aim-row hidden';
    aimEls.col.className = 'aim-col hidden';
    aimEls.dot.className = 'reticle hidden';
    el.target.appendChild(aimEls.row);
    el.target.appendChild(aimEls.col);
    el.target.appendChild(aimEls.dot);

    var st = statusText(win);
    el.statusMain.textContent = st.main;
    el.statusSub.textContent = st.sub;
    el.statusSub.className = 'status-sub' + (st.subCls ? ' ' + st.subCls : '');
    el.statusMain.className = 'status-main' + (st.cls ? ' ' + st.cls : '');
    el.target.classList.toggle('live', canAim());
    el.done.classList.toggle('hidden', !(game.mode === '2p' && game.done && win < 0));
    fit();
  }

  function shotWord(r, sunkWhat) {
    if (!r.hit) return 'Miss.';
    return r.sunk >= 0 ? 'You sank ' + sunkWhat + E.FLEET[r.sunk].name + '!' : 'Hit!';
  }

  function statusText(win) {
    var me = viewer(), them = other(me);
    // The end: just who won here; the stats are in the end-of-game dialog.
    if (win >= 0) {
      if (game.mode === '2p') return { main: playerName(win) + ' wins!', sub: '', cls: 'win' };
      if (win === 0) return { main: 'You win!', sub: '', cls: 'win' };
      return { main: 'The computer wins', sub: '', cls: 'lose' };
    }
    var mine = lastShot(me), theirs = lastShot(them);
    if (game.mode === '1p') {
      if (game.turn === 1) {
        if (!mine) return { main: "Computer's turn", sub: 'The computer goes first…' };
        return { main: shotWord(mine, 'its '), sub: 'The computer is aiming…', cls: mine.hit ? 'hit' : '' };
      }
      return { main: 'Your turn', sub: theirs ? theyDid('The computer', theirs) : 'You go first. Tap a square to fire.', subCls: hitMine(theirs) };
    }
    if (game.done) {
      return { main: shotWord(mine, playerName(them) + "'s "), sub: 'Tap Done, then pass the game.', cls: mine.hit ? 'hit' : '' };
    }
    return { main: playerName(me) + "'s turn", sub: theirs ? theyDid(playerName(them), theirs) : 'Tap a square to fire.', subCls: hitMine(theirs) };
  }

  // The other side's last shot hit one of my ships: that line is in red, and bigger if it sank it.
  function hitMine(r) { return !r || !r.hit ? '' : r.sunk >= 0 ? 'sunk' : 'hit'; }

  function theyDid(who, r) {
    if (!r.hit) return who + ' missed.';
    return r.sunk >= 0 ? who + ' sank your ' + E.FLEET[r.sunk].name + '!' : who + ' hit your ' + shipHitAt(r.q) + '.';
  }

  // The name of my ship at square q.
  function shipHitAt(q) {
    var res = E.results(game.fleets[viewer()], []);
    var k = res.shipAt[q];
    return k >= 0 ? E.FLEET[k].name : 'ship';
  }

  // ---------- The end of the game ----------

  function scheduleEnd() {
    if (endTimer !== null) clearTimeout(endTimer);
    endTimer = setTimeout(function () { endTimer = null; showEnd(); }, END_DELAY);
  }

  // A medal: a striped ribbon from a gold bar, holding a gold disc with a laurel ring
  // and a star in the middle.
  function medalSvg() {
    var out = '', cx = 50, cy = 69;
    // The ribbon: navy, white and red stripes, under a gold bar.
    [['#1a3d7c', 33, 9], ['#ffffff', 42, 4], ['#c62828', 46, 8], ['#ffffff', 54, 4], ['#1a3d7c', 58, 9]].forEach(function (st) {
      out += '<rect x="' + st[1] + '" y="1" width="' + st[2] + '" height="35" fill="' + st[0] + '"/>';
    });
    out += '<rect x="33" y="1" width="34" height="35" fill="none" stroke="#10295a" stroke-width="1"/>' +
      '<rect x="31" y="33" width="38" height="6" rx="2" fill="#ffc107" stroke="#c98a00" stroke-width="1.2"/>' +
      '<circle cx="50" cy="41.5" r="3" fill="none" stroke="#c98a00" stroke-width="2"/>';
    // The disc: a darker rim and a bright face.
    out += '<circle cx="' + cx + '" cy="' + cy + '" r="25" fill="#e0a000" stroke="#b07800" stroke-width="1.2"/>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="21.5" fill="#ffc94a"/>';
    // The laurel: two sprigs of leaves curving up each side from the bottom of the face.
    [-1, 1].forEach(function (side) {
      for (var i = 0; i < 6; i++) {
        var a = (100 + i * 24) * Math.PI / 180, r = 17.5;
        var x = cx + side * -r * Math.cos(a), y = cy + r * Math.sin(a);
        var deg = side < 0 ? a * 180 / Math.PI + 90 + 25 : 90 - a * 180 / Math.PI - 25;
        out += '<ellipse cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" rx="3.6" ry="1.7" transform="rotate(' +
          deg.toFixed(1) + ' ' + x.toFixed(1) + ' ' + y.toFixed(1) + ')" fill="#b07800"/>';
      }
    });
    // The star.
    var pts = [];
    for (var k = 0; k < 10; k++) {
      var rr = k % 2 ? 5.6 : 12.5, ang = Math.PI * (k / 5 - 0.5);
      pts.push((cx + rr * Math.cos(ang)).toFixed(1) + ' ' + (cy + 1 + rr * Math.sin(ang)).toFixed(1));
    }
    out += '<path d="M' + pts.join(' L') + 'Z" fill="#fff3c4" stroke="#b07800" stroke-width="1.3" stroke-linejoin="round"/>';
    return '<svg class="medal" viewBox="0 0 100 100" aria-hidden="true">' + out + '</svg>';
  }

  function endName(p) {
    if (game.mode === '2p') return playerName(p);
    return p === 0 ? 'You' : 'Computer';
  }

  // One player's column: the medal if they won, their name, their fleet with the other
  // side's shots in it, and how they did.
  function fillEndColumn(col, p, win) {
    col.innerHTML = '';
    col.className = 'end-col' + (p === win ? ' won' : '');
    var top = document.createElement('div');
    top.className = 'end-top';
    if (p === win) top.innerHTML = medalSvg();
    col.appendChild(top);

    var name = document.createElement('div');
    name.className = 'end-name';
    name.textContent = endName(p);
    col.appendChild(name);

    var board = document.createElement('div');
    board.className = 'board sea end-board';
    endBoards[p] = board;
    var res = drawSea(board, game.fleets[p], other(p), function (k, r) { return r.sunk[k] ? 'sunk' : 'mine'; }, p === win);
    col.appendChild(board);

    var cap = document.createElement('div');
    cap.className = 'end-cap';
    cap.textContent = game.mode === '1p' ? (p === 0 ? 'Your fleet' : "Computer's fleet") : playerName(p) + "'s fleet";
    col.appendChild(cap);

    var shots = game.shots[p].length, hits = E.results(game.fleets[other(p)], game.shots[p]).hits;
    var left = res.sunk.filter(function (x) { return !x; }).length;
    var stats = document.createElement('div');
    stats.className = 'end-stats';
    [
      ['Shots', String(shots)],
      ['Hits', hits + (shots ? ' (' + Math.round(100 * hits / shots) + '%)' : '')],
      ['Ships left', left + ' of ' + E.FLEET.length]
    ].forEach(function (row) {
      var line = document.createElement('div');
      var k = document.createElement('span');
      k.textContent = row[0];
      var v = document.createElement('b');
      v.textContent = row[1];
      line.appendChild(k);
      line.appendChild(v);
      stats.appendChild(line);
    });
    col.appendChild(stats);
  }

  function showEnd() {
    var win = winner();
    if (!game || win < 0) return;
    var cpuWon = game.mode === '1p' && win === 1;
    el.endTitle.textContent = game.mode === '2p' ? playerName(win) + ' wins!' : cpuWon ? 'The computer wins' : 'You win!';
    el.endTitle.classList.toggle('lose', cpuWon);
    fillEndColumn(el.endCols[0], 0, win);
    fillEndColumn(el.endCols[1], 1, win);
    // Confetti when a person wins.
    el.confetti.innerHTML = '';
    if (!cpuWon) {
      for (var i = 0; i < 60; i++) {
        var c = document.createElement('i');
        c.style.left = (Math.random() * 100).toFixed(1) + '%';
        c.style.background = CONFETTI[i % CONFETTI.length];
        c.style.animationDuration = (2.2 + Math.random() * 2.4).toFixed(2) + 's';
        c.style.animationDelay = (-Math.random() * 4).toFixed(2) + 's';
        el.confetti.appendChild(c);
      }
    }
    el.end.classList.remove('hidden');
    fitEnd();
    // It pops in scaled, so line the boards up with the pixels again once it's full size.
    endTimer = setTimeout(function () { endTimer = null; fitEnd(); }, END_POP_MS);
  }

  // ---------- Sizing ----------

  // The boards are as big as fits inside the area's padding, in whole pixels per square.
  var AREA_PAD_X = 20, AREA_PAD_Y = 8; // style.css .board-area
  var LABELS = 16;                      // style.css .chart: the A-J and 1-10 down the side and along the top
  function fitBoard(area, board) {
    var w = area.clientWidth - AREA_PAD_X - LABELS, h = area.clientHeight - AREA_PAD_Y - LABELS;
    if (!(w > 0 && h > 0)) return;
    var s = Math.floor(Math.min(w, h, MAX_BOARD) / SIZE) * SIZE;
    board.style.width = s + 'px';
    board.style.height = s + 'px';
    snapBoard(board);
  }
  // Centering can leave a board a fraction of a pixel off the screen's pixels, so that its
  // ships (drawn exactly) and shot marks (rounded to pixels) drift apart: nudge it onto them.
  function snapBoard(board) {
    if (!board.getBoundingClientRect) return;
    board.style.left = '0px';
    board.style.top = '0px';
    var r = board.getBoundingClientRect();
    if (!(r.width > 0)) return;
    board.style.left = (Math.round(r.left) - r.left).toFixed(3) + 'px';
    board.style.top = (Math.round(r.top) - r.top).toFixed(3) + 'px';
  }
  // The end-of-game boards fill their column, also in whole pixels per square (with a
  // fraction of a pixel, ships and shot marks round to the screen's pixels differently).
  var endBoards = [null, null];
  var END_COL_PAD = 16; // style.css .end-col
  function fitEnd() {
    endBoards.forEach(function (board, p) {
      var w = el.endCols[p].clientWidth - END_COL_PAD;
      if (!board || !(w > 0)) return;
      var s = Math.floor(w / SIZE) * SIZE;
      board.style.width = s + 'px';
      board.style.height = s + 'px';
      snapBoard(board);
    });
  }
  function fit() {
    if (!el.end.classList.contains('hidden')) fitEnd();
    if (!el.place.classList.contains('hidden')) fitBoard(el.placeArea, el.placeBoard);
    if (!el.game.classList.contains('hidden')) {
      fitBoard(el.targetArea, el.target);
      snapBoard(el.mini);
    }
  }

  // ---------- Screens ----------

  function refreshHome() {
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
    el.place.classList.toggle('hidden', name !== 'place');
    el.game.classList.toggle('hidden', name !== 'game');
    if (name === 'home') refreshHome();
    fit();
  }

  // ---------- Placing ships ----------

  // placing = { mode, player, fleet, firstFleet (2 players: Player 1's, while Player 2 places) }
  var placing = null;
  var shake = -1; // a ship that couldn't turn: it wiggles

  function openPlacement(mode, player, firstFleet) {
    stopCpu();
    game = null;
    store(SAVE_KEY, null);
    placing = { mode: mode, player: player, fleet: E.randomFleet(), firstFleet: firstFleet || null };
    showScreen('place');
    renderPlace();
  }

  function renderPlace() {
    if (!placing) return;
    el.placeTitle.textContent = placing.mode === '1p' ? 'Place your ships' : playerName(placing.player) + ': place your ships';
    el.placeInfo.textContent = placing.mode === '1p' ? 'vs Computer · ' + LEVEL_NAMES[settings.level] : '2 Players';
    el.placeBoard.innerHTML = '';
    placing.fleet.forEach(function (ship, k) {
      var cls = 'mine';
      if (drag && drag.k === k && drag.moved) {
        ship = drag.pos;
        cls += ' held' + (drag.ok ? '' : ' bad');
      }
      if (k === shake) cls += ' shake';
      el.placeBoard.appendChild(shipEl(ship, k, cls));
    });
    shake = -1;
    fit();
  }

  function clampShip(ship, len) {
    var maxR = ship.h ? SIZE - 1 : SIZE - len, maxC = ship.h ? SIZE - len : SIZE - 1;
    return { r: Math.max(0, Math.min(maxR, ship.r)), c: Math.max(0, Math.min(maxC, ship.c)), h: ship.h };
  }

  // Turns ship k a quarter turn about square `at` (one of its squares, `off` from its bow);
  // failing that, about its bow. Wiggles if there's no room either way.
  function turnShip(k, off) {
    var s = placing.fleet[k], len = E.FLEET[k].len;
    var r = s.r + (s.h ? 0 : off), c = s.c + (s.h ? off : 0);
    var tries = [
      clampShip(s.h ? { r: r - off, c: c, h: false } : { r: r, c: c - off, h: true }, len),
      clampShip({ r: s.r, c: s.c, h: !s.h }, len)
    ];
    for (var i = 0; i < tries.length; i++) {
      if (E.canPlace(placing.fleet, k, tries[i])) { placing.fleet[k] = tries[i]; return; }
    }
    shake = k;
  }

  // The square under a point on a board: { r, c } (clamped to the board when `clamp`), or null.
  function squareAt(board, x, y, clamp) {
    var b = board.getBoundingClientRect();
    if (!(b.width > 0)) return null;
    var c = Math.floor((x - b.left) / b.width * SIZE), r = Math.floor((y - b.top) / b.height * SIZE);
    if (clamp) return { r: Math.max(0, Math.min(SIZE - 1, r)), c: Math.max(0, Math.min(SIZE - 1, c)) };
    if (r < 0 || r >= SIZE || c < 0 || c >= SIZE) return null;
    return { r: r, c: c };
  }

  // ---------- Pointer: dragging ships, aiming ----------

  // drag = { id (pointer), k (ship), off (which of its squares was grabbed), x0, y0, moved, pos, ok }
  var drag = null;
  // aim = { id (pointer), q (square, or -1 off the board) }
  var aim = null;

  function mine(o, e) { return o && (o.id === undefined || e.pointerId === undefined || e.pointerId === o.id); }

  el.placeBoard.addEventListener('pointerdown', function (e) {
    if (drag || aim || !placing || (e.button !== undefined && e.button > 0)) return;
    var sq = squareAt(el.placeBoard, e.clientX, e.clientY, false);
    if (!sq) return;
    var q = sq.r * SIZE + sq.c;
    for (var k = 0; k < placing.fleet.length; k++) {
      var off = E.shipCells(placing.fleet[k], E.FLEET[k].len).indexOf(q);
      if (off < 0) continue;
      if (e.preventDefault) e.preventDefault();
      drag = { id: e.pointerId, k: k, off: off, x0: e.clientX, y0: e.clientY, moved: false, pos: placing.fleet[k], ok: true };
      return;
    }
  });

  el.target.addEventListener('pointerdown', function (e) {
    if (drag || aim || !canAim() || (e.button !== undefined && e.button > 0)) return;
    if (e.preventDefault) e.preventDefault();
    aim = { id: e.pointerId, q: -1 };
    moveAim(e);
  });

  function moveAim(e) {
    var sq = squareAt(el.target, e.clientX, e.clientY, false);
    aim.q = sq ? sq.r * SIZE + sq.c : -1;
    drawAim();
  }

  function drawAim() {
    if (!aimEls) return;
    var q = aim ? aim.q : -1;
    [aimEls.row, aimEls.col, aimEls.dot].forEach(function (d) { d.classList.toggle('hidden', q < 0); });
    if (q < 0) return;
    var r = Math.floor(q / SIZE), c = q % SIZE;
    place(aimEls.row, r, 0, SIZE, 1);
    place(aimEls.col, 0, c, 1, SIZE);
    place(aimEls.dot, r, c, 1, 1);
    aimEls.dot.classList.toggle('taken', game.shots[game.turn].indexOf(q) >= 0);
  }

  document.addEventListener('pointermove', function (e) {
    if (aim && mine(aim, e)) { moveAim(e); return; }
    if (!drag || !mine(drag, e)) return;
    if (!drag.moved) {
      if (Math.abs(e.clientX - drag.x0) < DRAG_START && Math.abs(e.clientY - drag.y0) < DRAG_START) return;
      drag.moved = true;
    }
    var len = E.FLEET[drag.k].len, h = placing.fleet[drag.k].h;
    var sq = squareAt(el.placeBoard, e.clientX, e.clientY, true);
    if (!sq) return;
    drag.pos = clampShip(h ? { r: sq.r, c: sq.c - drag.off, h: true } : { r: sq.r - drag.off, c: sq.c, h: false }, len);
    drag.ok = E.canPlace(placing.fleet, drag.k, drag.pos);
    renderPlace();
  });

  document.addEventListener('pointerup', function (e) {
    if (aim && mine(aim, e)) {
      moveAim(e);
      var q = aim.q;
      aim = null;
      drawAim();
      if (q >= 0) humanFire(q);
      return;
    }
    if (!drag || !mine(drag, e)) return;
    var d = drag;
    drag = null;
    if (!d.moved) turnShip(d.k, d.off);
    else if (d.ok) placing.fleet[d.k] = d.pos;
    renderPlace();
  });

  document.addEventListener('pointercancel', function (e) {
    if ((aim && mine(aim, e)) || (drag && mine(drag, e))) cancelPointer();
  });

  function cancelPointer() {
    var hadDrag = !!drag;
    drag = null;
    aim = null;
    drawAim();
    if (hadDrag) renderPlace();
  }

  // ---------- Controls ----------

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

  $('btn-cpu').addEventListener('click', function () { openPlacement('1p', 0); });
  $('btn-2p').addEventListener('click', function () { openPlacement('2p', 0); });

  $('place-shuffle').addEventListener('click', function () {
    if (!placing) return;
    cancelPointer();
    placing.fleet = E.randomFleet();
    renderPlace();
  });
  $('place-ready').addEventListener('click', function () {
    if (!placing || !E.isFleet(placing.fleet)) return;
    cancelPointer();
    var p = placing;
    if (p.mode === '1p') {
      placing = null;
      startGame('1p', [p.fleet, E.randomFleet()]);
    } else if (p.player === 0) {
      // Player 2 places next; Player 1's ships are hidden first.
      openPlacement('2p', 1, p.fleet);
      showHandoff('Player 2: place your ships', 'Pass the game to Player 2, then tap Ready.');
    } else {
      placing = null;
      startGame('2p', [p.firstFleet, p.fleet]);
    }
  });
  $('place-back').addEventListener('click', goHome);

  el.done.addEventListener('click', finishTurn);

  $('handoff-ok').addEventListener('click', function () {
    if (resumePending) return;
    var then = handoffDone;
    hideHandoff();
    if (then) then();
    render();
  });
  $('handoff-quit').addEventListener('click', askQuit);

  $('btn-again').addEventListener('click', function () {
    if (!game) return;
    var mode = game.mode;
    openPlacement(mode, 0);
    if (mode === '2p') showHandoff('Player 1: place your ships', 'Pass the game to Player 1, then tap Ready.');
  });
  $('btn-home').addEventListener('click', goHome);

  $('btn-quit').addEventListener('click', askQuit);
  $('modal-cancel').addEventListener('click', function () { el.modal.classList.add('hidden'); });
  $('modal-ok').addEventListener('click', goHome);

  $('resume-ok').addEventListener('click', function () {
    el.resume.classList.add('hidden');
    resumePending = false;
    if (game && game.mode === '1p' && game.turn === 1) scheduleCpu(CPU_DELAY);
    render();
  });
  $('resume-new').addEventListener('click', goHome);

  window.addEventListener('resize', fit);

  // The chart labels round the big boards: 1-10 along the top, A-J down the side.
  ['place', 'target'].forEach(function (id) {
    var cols = '', rows = '';
    for (var i = 0; i < SIZE; i++) {
      cols += '<span>' + (i + 1) + '</span>';
      rows += '<span>' + 'ABCDEFGHIJ'.charAt(i) + '</span>';
    }
    $(id + '-cols').innerHTML = cols;
    $(id + '-rows').innerHTML = rows;
  });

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
          keys.forEach(function (k) { if (k.indexOf('sb-') === 0) caches.delete(k); });
        }).catch(function () {});
      }
    } else {
      navigator.serviceWorker.register('sw.js').catch(function () { /* offline support unavailable */ });
    }
  }
})();
