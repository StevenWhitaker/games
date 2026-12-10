/*
 * Color Land rules and board layout. No DOM here, so Node tests can load it.
 *
 * The path: a start pad, then 6 regions of 18 colored squares each (colors cycle
 * red, orange, yellow, green, blue, purple all the way along), with one picture
 * square (a landmark) in the middle of each region, then the finish.
 * Two rainbow bridges jump ahead (land exactly on the bottom end to climb them);
 * three snail squares hold you until you draw one of that snail's two colors.
 *
 * Layout units: the board is 400 wide; the path snakes up from the bottom in
 * straight runs joined by half circles, and the finish sits at the top.
 */
(function (root) {
  'use strict';

  var COLORS = [
    { id: 'red', hex: '#e53935', dark: '#a91b1b', shape: 'heart' },
    { id: 'orange', hex: '#fb8c00', dark: '#b85f00', shape: 'circle' },
    { id: 'yellow', hex: '#fdd835', dark: '#b89a00', shape: 'star' },
    { id: 'green', hex: '#43a047', dark: '#2a6b2d', shape: 'leaf' },
    { id: 'blue', hex: '#1e88e5', dark: '#1259a3', shape: 'drop' },
    { id: 'purple', hex: '#8e24aa', dark: '#5e1675', shape: 'diamond' }
  ];

  // One per region, in path order; region i is tinted like COLORS[i].
  var LANDMARKS = [
    { id: 'strawberry', emoji: '\u{1F353}' },
    { id: 'pumpkin', emoji: '\u{1F383}' },
    { id: 'sunflower', emoji: '\u{1F33B}' },
    { id: 'pine', emoji: '\u{1F332}' },
    { id: 'whale', emoji: '\u{1F433}' },
    { id: 'grapes', emoji: '\u{1F347}' }
  ];

  var REGIONS = 6, REGION_LEN = 18, LANDMARK_AFTER = 9;
  var SNAIL_AT = [40, 68, 95];    // colored squares (counted from 0) that get a snail
  // The two colors that free you from each snail (between them, every color once).
  var SNAIL_PAIRS = [[0, 2], [3, 5], [1, 4]];
  var BRIDGE_ROWS = [2, 9];        // rows where a rainbow bridge starts

  // Geometry.
  var W = 400, XL = 70, XR = 330, D = 90, GAP = 9;
  var RUN = XR - XL, TURN = Math.PI * D / 2, PER = RUN + TURN;
  var HALF = { start: 34, color: 20, landmark: 28, finish: 36 };
  var TOP = 150, BOTTOM = 62; // room above the finish (rainbow) and below the start

  // Point at distance s along the path, in "up" coordinates (y grows upward).
  function pointAt(s) {
    var row = Math.floor(s / PER), t = s - row * PER, right = row % 2 === 0;
    var y0 = row * D;
    if (t <= RUN) return { x: right ? XL + t : XR - t, y: y0, row: row, onRun: true };
    var a = (t - RUN) / (D / 2) - Math.PI / 2; // -90° (bottom of the turn) to +90° (top)
    var cx = right ? XR : XL, cy = y0 + D / 2;
    return { x: cx + (right ? 1 : -1) * (D / 2) * Math.cos(a), y: cy + (D / 2) * Math.sin(a), row: row, onRun: false };
  }

  function buildBoard() {
    var squares = [{ type: 'start', region: 0 }];
    var k = 0, landmarks = [];
    for (var r = 0; r < REGIONS; r++) {
      for (var j = 0; j < REGION_LEN; j++) {
        if (j === LANDMARK_AFTER) {
          landmarks.push(squares.length);
          squares.push({ type: 'landmark', landmark: r, region: r });
        }
        squares.push({ type: 'color', color: k % COLORS.length, region: r, k: k });
        k++;
      }
    }
    squares.push({ type: 'finish', region: REGIONS - 1 });
    var finish = squares.length - 1;

    // Place everything along the path.
    var s = 0, ups = [];
    for (var i = 0; i < finish; i++) {
      var sq = squares[i];
      sq.half = HALF[sq.type];
      if (i > 0) s += squares[i - 1].half + sq.half + GAP;
      sq.s = s;
      var p = pointAt(s);
      ups.push(p);
      sq.row = p.row; sq.onRun = p.onRun;
    }
    // The finish sits centered above the last row; a short road leads up to it.
    var last = ups[finish - 1];
    var fin = { x: W / 2, y: (last.row + 1) * D + 20 };
    squares[finish].half = HALF.finish;
    ups.push(fin);

    var maxY = fin.y, height = TOP + maxY + BOTTOM;
    for (i = 0; i <= finish; i++) {
      squares[i].x = Math.round(ups[i].x * 10) / 10;
      squares[i].y = Math.round((TOP + maxY - ups[i].y) * 10) / 10;
      // Tilt along the path (screen degrees): sample a little either side.
      if (squares[i].type === 'color') {
        var a = pointAt(squares[i].s - 4), b = pointAt(squares[i].s + 4);
        squares[i].rot = Math.round(Math.atan2(-(b.y - a.y), b.x - a.x) * 180 / Math.PI);
      } else squares[i].rot = 0;
    }

    // Rainbow bridges: from early in a run straight up to the row above.
    var bridges = {}, bridgeList = [];
    BRIDGE_ROWS.forEach(function (row) {
      var goingRight = row % 2 === 0;
      var wantX = goingRight ? XL + 45 : XR - 45;
      var from = nearestInRow(squares, row, wantX, bridges);
      if (from < 0) return;
      var to = nearestInRow(squares, row + 1, squares[from].x, bridges);
      if (to < 0 || to <= from) return;
      bridges[from] = to;
      bridgeList.push({ from: from, to: to });
    });

    // Snails: never on or next to a bridge end.
    var snails = {};
    SNAIL_AT.forEach(function (want, n) {
      for (var idx = 0; idx < squares.length; idx++) {
        var q = squares[idx];
        // On a straight run, so its sign (the two colors) has room under it.
        if (q.type !== 'color' || q.k < want || !q.onRun) continue;
        if (nearBridge(idx, bridgeList)) continue;
        snails[idx] = SNAIL_PAIRS[n];
        q.snail = SNAIL_PAIRS[n];
        return;
      }
    });

    return {
      squares: squares, finish: finish, landmarks: landmarks,
      bridges: bridges, bridgeList: bridgeList, snails: snails,
      width: W, height: height
    };
  }

  function nearestInRow(squares, row, x, taken) {
    var best = -1, bestD = Infinity;
    for (var i = 0; i < squares.length; i++) {
      var q = squares[i];
      if (q.type !== 'color' || q.row !== row || !q.onRun || taken[i] !== undefined) continue;
      var d = Math.abs(q.x - x);
      if (d < bestD) { bestD = d; best = i; }
    }
    return best;
  }

  function nearBridge(idx, list) {
    for (var i = 0; i < list.length; i++) {
      var b = list[i];
      if (Math.abs(idx - b.from) <= 1 || Math.abs(idx - b.to) <= 1) return true;
    }
    return false;
  }

  // ---------- Cards ----------
  // Cards are short strings so saves stay simple:
  //   's3' = one color 3 square, 'd3' = two color 3 squares, 'l2' = landmark 2.

  function makeDeck() {
    var deck = [];
    for (var c = 0; c < COLORS.length; c++) {
      for (var n = 0; n < 7; n++) deck.push('s' + c);
      deck.push('d' + c, 'd' + c);
    }
    for (var l = 0; l < LANDMARKS.length; l++) deck.push('l' + l);
    return deck;
  }

  function parseCard(card) {
    if (typeof card !== 'string' || !/^[sdl][0-5]$/.test(card)) return null;
    var kind = card.charAt(0), v = Number(card.charAt(1));
    if (kind === 'l') return { landmark: v };
    return { color: v, count: kind === 'd' ? 2 : 1 };
  }

  function shuffle(arr, rng) {
    rng = rng || Math.random;
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }

  // Where a card sends a pawn standing on square pos (before bridges).
  function cardTarget(board, pos, card) {
    var c = parseCard(card);
    if (c.landmark !== undefined) return board.landmarks[c.landmark];
    var seen = 0;
    for (var i = pos + 1; i < board.finish; i++) {
      var q = board.squares[i];
      if (q.type === 'color' && q.color === c.color && ++seen === c.count) return i;
    }
    return board.finish; // no such square left: the finish counts as every color
  }

  // kind: 'move' (go to target), 'stay' (already there), 'redraw'
  // ("no going back" is on and a picture card points behind you), or 'blocked'
  // (stuck on a snail and the card isn't one of its two colors: the turn ends).
  // With "no going back", a picture behind you is always thrown away and redrawn,
  // even when stuck (it doesn't count against you).
  function outcome(board, pos, card, noBack, stuck) {
    var target = cardTarget(board, pos, card);
    if (noBack && target < pos) return { kind: 'redraw', target: target };
    if (stuck && !freesFrom(board, pos, card)) return { kind: 'blocked', target: pos };
    if (target === pos) return { kind: 'stay', target: target };
    return { kind: 'move', target: target };
  }

  // True if the card frees a player stuck on the snail at pos (pictures never do).
  function freesFrom(board, pos, card) {
    var pair = board.snails[pos], c = parseCard(card);
    return !pair || (c.color !== undefined && pair.indexOf(c.color) >= 0);
  }

  // What happens on arriving at square idx.
  function landing(board, idx) {
    var to = board.bridges[idx];
    var end = to === undefined ? idx : to;
    return { bridge: to === undefined ? null : to, final: end, snail: !!board.snails[end], win: end === board.finish };
  }

  // ---------- Game state ----------

  // players: [{ animal, cpu }] in turn order.
  function newGame(players, noBack, rng) {
    return {
      players: players.map(function (p) { return { animal: p.animal, cpu: !!p.cpu, pos: 0, stuck: false }; }),
      deck: shuffle(makeDeck(), rng),
      discard: [],
      turn: 0,
      card: null,   // the card drawn this turn, until the turn ends
      misses: 0,    // wrong squares tried this turn
      noBack: !!noBack,
      winner: -1
    };
  }

  function drawCard(state, rng) {
    if (!state.deck.length) {
      state.deck = shuffle(state.discard, rng);
      state.discard = [];
    }
    state.card = state.deck.pop();
    state.misses = 0;
    return state.card;
  }

  // Put back a card that couldn't be used ("no going back"): same player draws again.
  function discardCard(state) {
    if (state.card) state.discard.push(state.card);
    state.card = null;
    state.misses = 0;
  }

  // Move the current player to target and apply bridges, snails and the finish.
  function arrive(board, state, target) {
    var p = state.players[state.turn], land = landing(board, target);
    p.pos = land.final;
    p.stuck = land.snail; // moving at all means you got free
    if (land.win) state.winner = state.turn;
    return land;
  }

  // End the turn and pass to the next player (stuck players still draw: they may get free).
  function nextTurn(state) {
    discardCard(state);
    state.turn = (state.turn + 1) % state.players.length;
  }

  // Check a saved game; returns a clean copy or null.
  function validState(board, s, animalOk) {
    if (!s || !Array.isArray(s.players) || s.players.length < 2 || s.players.length > 4) return null;
    if (!Array.isArray(s.deck) || !Array.isArray(s.discard)) return null;
    var seen = {};
    for (var i = 0; i < s.players.length; i++) {
      var p = s.players[i];
      if (!p || !animalOk(p.animal) || seen[p.animal]) return null;
      seen[p.animal] = true;
      if (typeof p.pos !== 'number' || p.pos !== Math.floor(p.pos) || p.pos < 0 || p.pos > board.finish) return null;
    }
    var cards = s.deck.concat(s.discard, s.card ? [s.card] : []);
    var counts = {};
    makeDeck().forEach(function (c) { counts[c] = (counts[c] || 0) + 1; });
    for (i = 0; i < cards.length; i++) {
      if (!parseCard(cards[i]) || !counts[cards[i]]) return null;
      counts[cards[i]]--;
    }
    for (var c in counts) if (counts[c]) return null;
    if (typeof s.turn !== 'number' || s.turn < 0 || s.turn >= s.players.length || s.turn !== Math.floor(s.turn)) return null;
    return {
      players: s.players.map(function (p) { return { animal: p.animal, cpu: !!p.cpu, pos: p.pos, stuck: !!p.stuck && !!board.snails[p.pos] }; }),
      deck: s.deck.slice(), discard: s.discard.slice(), turn: s.turn,
      card: s.card || null, misses: Math.max(0, Math.min(9, s.misses | 0)),
      noBack: !!s.noBack, winner: -1
    };
  }

  var api = {
    COLORS: COLORS, LANDMARKS: LANDMARKS,
    buildBoard: buildBoard, pointAt: pointAt,
    makeDeck: makeDeck, parseCard: parseCard, shuffle: shuffle,
    cardTarget: cardTarget, outcome: outcome, freesFrom: freesFrom, landing: landing,
    newGame: newGame, drawCard: drawCard, discardCard: discardCard,
    arrive: arrive, nextTurn: nextTurn, validState: validState
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ColorLand = api;
})(this);
