/*
 * Sugar Shift rules. No DOM here, so the Node tests and the bot can load it too.
 *
 * The board is a grid of W x H spots; a spot is a number (row * W + column). Shaped boards
 * have holes: spots that aren't part of the board (mask[i] false). A piece is
 * { id, k, s }: k is the kind of sweet (0..kinds-1; -1 for the crystal), s is '' for a plain
 * sweet, or 'row', 'col', 'bomb' or 'crystal'. ids are unique within a game, so the app can
 * follow each piece as it moves.
 *
 * A move swaps two side-by-side pieces. It works if it makes a match (3+ in a line of one
 * kind), or if it swaps two specials, or a crystal with anything. Matches clear, specials
 * fire, pieces fall, new ones drop in, and any new matches clear too (each round is a "wave";
 * wave n scores n times). Everything is worked out at once: the app just plays back the steps.
 */
(function (root) {
  'use strict';

  var KINDS = ['cookie', 'donut', 'mint', 'gumdrop', 'cupcake', 'cotton', 'bear'];
  var POINTS = { 3: 60, 4: 120, 5: 200 }; // a match of n pieces (5 or more: 200)
  var BLAST_POINTS = 20;                  // each piece a special clears
  var DUST_POINTS = 50;                   // each layer of sugar dust cleared (Score Rush; a level can set its own)
  var LEFTOVER_POINTS = 300;              // each move left when a level is won

  // Shaped boards for Score Rush. '#' is a spot, '.' a hole. Every column has spots,
  // and every row is reachable, so pieces always have somewhere to go.
  var SHAPES = [
    ['.######.', '########', '########', '###..###', '###..###', '########', '########', '.######.'],
    ['..####..', '.######.', '########', '########', '########', '########', '.######.', '..####..'],
    ['###..###', '###..###', '########', '########', '########', '########', '###..###', '###..###'],
    ['########', '########', '##.##.##', '########', '########', '##.##.##', '########', '########'],
    ['.##..##.', '########', '########', '########', '########', '.######.', '..####..', '...##...'],
    ['########', '#.####.#', '########', '##.##.##', '##.##.##', '########', '#.####.#', '########']
  ];

  // ---------- Random numbers (seeded, so a saved game continues the same way) ----------

  function rnd(st) {
    var t = (st.seed = (st.seed + 0x6D2B79F5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function rndInt(st, n) { return Math.floor(rnd(st) * n); }
  // Levels refill each column from its own stream, so a column's new sweets are the same
  // whatever happens in the other columns.
  function colRnd(st, c) { var h = { seed: st.colSeeds[c] }, v = rnd(h); st.colSeeds[c] = h.seed; return v; }

  // ---------- Board basics ----------

  function maskFrom(rows) {
    var m = [];
    rows.forEach(function (row) { for (var c = 0; c < row.length; c++) m.push(row[c] === '#'); });
    return m;
  }

  function newPiece(st, k, s) { return { id: st.nextId++, k: k, s: s || '' }; }
  // A random sweet from this game's set (st.kindSet: which of KINDS are in play).
  function randomKind(st) { var set = st.kindSet || null; return set ? set[rndInt(st, set.length)] : rndInt(st, st.kinds); }
  function randomPiece(st, c) {
    if (st.colSeeds && c !== undefined) return newPiece(st, st.kindSet[Math.floor(colRnd(st, c) * st.kindSet.length)]);
    return newPiece(st, randomKind(st));
  }
  function copyPiece(p) { return p ? { id: p.id, k: p.k, s: p.s } : null; }

  function clone(st) {
    var c = {};
    for (var key in st) c[key] = st[key];
    c.cells = st.cells.map(copyPiece);
    c.mask = st.mask.slice();
    c.dust = st.dust.slice();
    if (st.kindSet) c.kindSet = st.kindSet.slice();
    if (st.colSeeds) c.colSeeds = st.colSeeds.slice();
    if (st.goals) c.goals = st.goals.map(function (g) { var o = {}; for (var k in g) o[k] = g[k]; return o; });
    return c;
  }

  function real(st, r, c) { return r >= 0 && c >= 0 && r < st.h && c < st.w && st.mask[r * st.w + c]; }
  function kindAt(st, r, c) {
    if (!real(st, r, c)) return -2;
    var p = st.cells[r * st.w + c];
    return p && p.k >= 0 ? p.k : -2;
  }
  function adjacent(st, a, b) {
    var ra = Math.floor(a / st.w), ca = a % st.w, rb = Math.floor(b / st.w), cb = b % st.w;
    return Math.abs(ra - rb) + Math.abs(ca - cb) === 1;
  }

  // ---------- Finding matches ----------

  // Every line of 3+ of one kind, grouped: lines that share a piece are one group (L and T shapes).
  function findGroups(st) {
    var W = st.w, H = st.h, runs = [], r, c, n;
    for (r = 0; r < H; r++) {
      for (c = 0; c < W; c = c + n) {
        var k = kindAt(st, r, c); n = 1;
        if (k < 0) continue;
        while (kindAt(st, r, c + n) === k) n++;
        if (n >= 3) { var cells = []; for (var j = 0; j < n; j++) cells.push(r * W + c + j); runs.push({ dir: 'h', cells: cells }); }
      }
    }
    for (c = 0; c < W; c++) {
      for (r = 0; r < H; r = r + n) {
        var k2 = kindAt(st, r, c); n = 1;
        if (k2 < 0) continue;
        while (kindAt(st, r + n, c) === k2) n++;
        if (n >= 3) { var cells2 = []; for (var j2 = 0; j2 < n; j2++) cells2.push((r + j2) * W + c); runs.push({ dir: 'v', cells: cells2 }); }
      }
    }
    // Join runs that share a spot.
    var groups = [], owner = {};
    runs.forEach(function (run) {
      var hit = [];
      run.cells.forEach(function (i) { if (owner[i] !== undefined && hit.indexOf(owner[i]) < 0) hit.push(owner[i]); });
      var g;
      if (!hit.length) { g = { runs: [], cells: [] }; groups.push(g); }
      else {
        g = groups[hit[0]];
        for (var h = 1; h < hit.length; h++) { var o = groups[hit[h]]; o.runs.forEach(function (x) { g.runs.push(x); }); o.cells.forEach(function (i) { if (g.cells.indexOf(i) < 0) g.cells.push(i); }); o.dead = true; }
      }
      g.runs.push(run);
      run.cells.forEach(function (i) { if (g.cells.indexOf(i) < 0) g.cells.push(i); });
      var gi = groups.indexOf(g);
      g.cells.forEach(function (i) { owner[i] = gi; });
    });
    return groups.filter(function (g) { return !g.dead; });
  }

  // What special a match makes, and where. prefer: the spots the player moved, best first.
  function specialFor(st, g, prefer) {
    var longest = g.runs.reduce(function (a, r) { return r.cells.length > a.cells.length ? r : a; });
    var hasH = g.runs.some(function (r) { return r.dir === 'h'; }), hasV = g.runs.some(function (r) { return r.dir === 'v'; });
    var s = '', at;
    if (longest.cells.length >= 5) { s = 'crystal'; at = longest.cells[Math.floor((longest.cells.length - 1) / 2)]; }
    else if (hasH && hasV) {
      s = 'bomb';
      var hs = [], vs = [];
      g.runs.forEach(function (r) { r.cells.forEach(function (i) { (r.dir === 'h' ? hs : vs).push(i); }); });
      at = hs.filter(function (i) { return vs.indexOf(i) >= 0; })[0];
    } else if (longest.cells.length === 4) {
      s = longest.dir === 'h' ? 'row' : 'col';
      at = longest.dir === 'h' ? longest.cells[1] : longest.cells[2]; // left middle / lower middle
    }
    if (!s) return null;
    for (var p = 0; p < (prefer || []).length; p++) if (g.cells.indexOf(prefer[p]) >= 0) { at = prefer[p]; break; }
    // A spot whose piece is a special (like a Zip Drop the player moved into the match): that
    // special fires, and the new one appears in its spot once it's gone (fresh).
    var k = st.cells[at].k;
    return { at: at, s: s, k: s === 'crystal' ? -1 : k, fresh: !!st.cells[at].s };
  }

  function groupPoints(g) { return POINTS[Math.min(5, g.cells.length)]; }
  // 'row' and 'col' are both Zip Drops ('stick').
  function specialKind(s) { return s === 'row' || s === 'col' ? 'stick' : s; }
  // Whether pieces cleared by these specials score double (a level's boost).
  function boosted(st, src) { return !!(st.boost && src && src.some(function (k) { return st.boost.indexOf(k) >= 0; })); }

  // ---------- Clearing a wave ----------

  // Clears spots, fires every special they hit (and the ones those hit...), and returns what
  // happened. start: { hits: [spots], blast: [spots], outright: [spots], fire: [effects], keep: [spots] }.
  //   hits: spots in matches; blast: spots a special or combo clears (they score per piece)
  //   keep: spots whose piece becomes a new special this wave (safe this wave)
  //   outright: spots cleared all the way (all their sugar dust too)
  //   src: which specials the move set off (for a level where some score double)
  function clearWave(st, start, wave) {
    var W = st.w, H = st.h, hitSet = {}, cleared = [], effects = [], dustCleared = 0, blastPoints = 0;
    var src = start.src || null;
    var keep = {};
    (start.keep || []).forEach(function (i) { keep[i] = true; });
    var queue = [];

    function hit(i, fromBlast, outright) {
      if (i < 0 || i >= W * H || !st.mask[i]) return;
      if (outright && st.dust[i]) { dustCleared += st.dust[i]; st.dust[i] = 0; }
      if (hitSet[i]) return;
      hitSet[i] = true;
      if (st.dust[i] > 0) { st.dust[i]--; dustCleared++; }
      var p = st.cells[i];
      if (!p || keep[i]) return;
      st.cells[i] = null;
      cleared.push({ id: p.id, i: i, k: p.k, s: p.s });
      if (fromBlast) blastPoints += BLAST_POINTS * (boosted(st, src) ? 2 : 1);
      if (p.s && !p.spent) queue.push({ i: i, p: p });
    }

    function fire(i, p) {
      var r = Math.floor(i / W), c = i % W, x, y;
      src = [specialKind(p.s)];
      if (p.s === 'row') { effects.push({ t: 'row', r: r, i: i }); for (x = 0; x < W; x++) hit(r * W + x, true); }
      else if (p.s === 'col') { effects.push({ t: 'col', c: c, i: i }); for (y = 0; y < H; y++) hit(y * W + c, true); }
      else if (p.s === 'bomb') {
        effects.push({ t: 'bomb', i: i, size: 3 });
        for (y = r - 1; y <= r + 1; y++) for (x = c - 1; x <= c + 1; x++) if (y >= 0 && x >= 0 && y < H && x < W) hit(y * W + x, true);
      } else if (p.s === 'crystal') {
        // Set off by a blast: it clears the kind of sweet there's most of.
        var count = {}, best = -1, bestN = 0;
        st.cells.forEach(function (q) { if (q && q.k >= 0) count[q.k] = (count[q.k] || 0) + 1; });
        for (var kk in count) if (count[kk] > bestN) { bestN = count[kk]; best = +kk; }
        var targets = [];
        st.cells.forEach(function (q, j) { if (q && q.k === best) targets.push(j); });
        effects.push({ t: 'crystal', i: i, targets: targets });
        targets.forEach(function (j) { hit(j, true); });
      }
    }

    (start.fire || []).forEach(function (f) { applyEffect(f); });
    (start.hits || []).forEach(function (i) { hit(i, false); });
    (start.blast || []).forEach(function (i) { hit(i, true); });
    (start.outright || []).forEach(function (i) { hit(i, true, true); });
    while (queue.length) { var q = queue.shift(); fire(q.i, q.p); }

    function applyEffect(f) {
      var x, y;
      effects.push(f);
      if (f.t === 'row') for (x = 0; x < W; x++) hit(f.r * W + x, true);
      else if (f.t === 'col') for (y = 0; y < H; y++) hit(y * W + f.c, true);
      else if (f.t === 'all') st.mask.forEach(function (m, j) { if (m) hit(j, true); });
    }

    var points = blastPoints + (st.dustScore ? dustCleared * (st.dustPoints || DUST_POINTS) : 0);
    return { cleared: cleared, effects: effects, dustCleared: dustCleared, points: points * wave, basePoints: points };
  }

  // ---------- Gravity and refills ----------

  // Pieces fall straight down (through holes) to the lowest free spots; new ones fill the top.
  // Returns where each new piece starts (a row above the board) for the drop-in animation.
  function settle(st) {
    var W = st.w, H = st.h, spawn = {}, moved = false;
    for (var c = 0; c < W; c++) {
      var spots = [];
      for (var r = 0; r < H; r++) if (st.mask[r * W + c]) spots.push(r * W + c);
      if (!spots.length) continue;
      var pieces = [];
      spots.forEach(function (i) { if (st.cells[i]) pieces.push(st.cells[i]); });
      var empty = spots.length - pieces.length;
      if (!empty) continue;
      moved = true;
      for (var j = spots.length - 1, p = pieces.length - 1; j >= 0; j--, p--) st.cells[spots[j]] = p >= 0 ? pieces[p] : null;
      if (st.refill) {
        var top = Math.floor(spots[0] / W);
        for (j = 0; j < empty; j++) {
          var np = randomPiece(st, c);
          st.cells[spots[j]] = np;
          spawn[np.id] = top - empty + j; // stacked above the top spot, in order
        }
      }
    }
    return moved ? { spawn: spawn } : null;
  }

  // ---------- Possible moves ----------

  function swapMatches(st, a, b) {
    var pa = st.cells[a], pb = st.cells[b];
    st.cells[a] = pb; st.cells[b] = pa;
    var ok = lineAt(st, a) || lineAt(st, b);
    st.cells[a] = pa; st.cells[b] = pb;
    return ok;
  }
  function lineAt(st, i) {
    var W = st.w, r = Math.floor(i / W), c = i % W, k = kindAt(st, r, c);
    if (k < 0) return false;
    var h = 1, v = 1, d;
    for (d = 1; kindAt(st, r, c - d) === k; d++) h++;
    for (d = 1; kindAt(st, r, c + d) === k; d++) h++;
    for (d = 1; kindAt(st, r - d, c) === k; d++) v++;
    for (d = 1; kindAt(st, r + d, c) === k; d++) v++;
    return h >= 3 || v >= 3;
  }

  function moveWorks(st, a, b) {
    if (!st.mask[a] || !st.mask[b] || !adjacent(st, a, b)) return false;
    var pa = st.cells[a], pb = st.cells[b];
    if (!pa || !pb) return false;
    if (pa.s === 'crystal' || pb.s === 'crystal') return true;
    if (pa.s && pb.s) return true;
    return swapMatches(st, a, b);
  }

  function findMoves(st) {
    var out = [], W = st.w;
    for (var i = 0; i < st.cells.length; i++) {
      if (!st.mask[i]) continue;
      if (i % W < W - 1 && moveWorks(st, i, i + 1)) out.push({ a: i, b: i + 1 });
      if (i + W < st.cells.length && moveWorks(st, i, i + W)) out.push({ a: i, b: i + W });
    }
    return out;
  }
  function hasMove(st) { return findMoves(st).length > 0; }

  // ---------- New boards and shuffles ----------

  function fillFresh(st) {
    for (var tries = 0; tries < 200; tries++) {
      for (var i = 0; i < st.cells.length; i++) {
        st.cells[i] = null;
        if (!st.mask[i]) continue;
        var r = Math.floor(i / st.w), c = i % st.w, k;
        do { k = randomKind(st); }
        while ((kindAt(st, r, c - 1) === k && kindAt(st, r, c - 2) === k) || (kindAt(st, r - 1, c) === k && kindAt(st, r - 2, c) === k));
        st.cells[i] = newPiece(st, k);
      }
      if (hasMove(st)) return;
    }
  }

  // No moves left: mix the same pieces up until there's no match and at least one move.
  function shuffle(st) {
    var spots = [], pieces = [];
    st.cells.forEach(function (p, i) { if (p) { spots.push(i); pieces.push(p); } });
    for (var tries = 0; tries < 100; tries++) {
      for (var j = pieces.length - 1; j > 0; j--) { var x = rndInt(st, j + 1), t = pieces[j]; pieces[j] = pieces[x]; pieces[x] = t; }
      spots.forEach(function (s, n) { st.cells[s] = pieces[n]; });
      if (!findGroups(st).length && hasMove(st)) return true;
    }
    // Rare: start the board over (same spots, fresh sweets).
    fillFresh(st);
    return true;
  }

  function snap(st) { return { cells: st.cells.map(copyPiece), dust: st.dust.slice() }; }
  function piecesLeft(st) { var n = 0; for (var i = 0; i < st.cells.length; i++) if (st.cells[i]) n++; return n; }

  // ---------- Setting up a game ----------

  // opts: { mode: 'rush', moves: 20|30|40, kinds: 6, shaped: bool, dust: bool, seed, kindSet }
  // kinds: how many sweets are in play, picked at random from all seven (or kindSet: exactly which).
  // Levels (mode 'level') also give: rows (the board's shape), dustRows ('0'/'1'/'2' per spot),
  // goals (see GOALS below), and their refills come one stream per column. Also, optionally:
  //   specials: [{ i, s }] placed on the first board; start: ['stick'|'bomb'|'crystal', ...] placed
  //   at spots picked from the seed; boost: specials whose blasts score double, like ['stick'];
  //   dustPoints: points for each layer of sugar dust cleared; place: [{ i, k }] plain sweets at
  //   fixed spots on the first board (k a sweet's index or name, like 'mint').
  function newGame(opts) {
    var seed = (opts.seed === undefined ? Math.floor(Math.random() * 4294967296) : opts.seed) >>> 0;
    var st = {
      mode: opts.mode || 'rush', kinds: opts.kinds || 6, seed: seed, nextId: 1,
      score: 0, movesLeft: opts.moves === 0 ? 0 : opts.moves || 20, moves: opts.moves === 0 ? 0 : opts.moves || 20, movesUsed: 0,
      shaped: !!opts.shaped, dustOn: !!opts.dust, dustScore: !!opts.dust || !!opts.dustPoints,
      refill: opts.refill !== false, over: false, shape: -1
    };
    if (opts.dustPoints) st.dustPoints = opts.dustPoints;
    if (opts.boost) st.boost = opts.boost.slice();
    if (opts.kindSet) st.kindSet = opts.kindSet.slice();
    else {
      var all = KINDS.map(function (k, i) { return i; });
      for (var j = all.length - 1; j > 0; j--) { var x = rndInt(st, j + 1), t = all[j]; all[j] = all[x]; all[x] = t; }
      st.kindSet = all.slice(0, Math.min(st.kinds, KINDS.length)).sort(function (a, b) { return a - b; });
    }
    st.kinds = st.kindSet.length;
    var rows;
    if (opts.rows) rows = opts.rows;
    else if (st.shaped) { st.shape = rndInt(st, SHAPES.length); rows = SHAPES[st.shape]; }
    else rows = ['########', '########', '########', '########', '########', '########', '########', '########'];
    st.w = rows[0].length; st.h = rows.length;
    st.mask = maskFrom(rows);
    st.cells = st.mask.map(function () { return null; });
    st.dust = st.mask.map(function () { return 0; });
    if (opts.dustRows) opts.dustRows.forEach(function (row, r) { for (var c = 0; c < row.length; c++) if (st.mask[r * st.w + c]) st.dust[r * st.w + c] = +row[c] || 0; });
    if (opts.goals) {
      st.goals = opts.goals.map(function (g) {
        var o = { t: g.t, n: g.n, k: g.k, s: g.s, got: 0 };
        if (g.t === 'dust') o.n = st.dust.reduce(function (a, d) { return a + d; }, 0);
        return o;
      });
      st.colSeeds = [];
      for (var cs = 0; cs < st.w; cs++) st.colSeeds.push((seed * 31 + cs * 7919 + 12345) >>> 0);
    }
    fillFresh(st);
    if (opts.place) opts.place.forEach(function (q) { var p = st.cells[q.i]; if (p) p.k = typeof q.k === 'string' ? KINDS.indexOf(q.k) : q.k; });
    if (opts.specials) opts.specials.forEach(function (sp) { var p = st.cells[sp.i]; if (p) { p.s = sp.s; if (sp.s === 'crystal') p.k = -1; } });
    if (opts.start) placeSpecials(st, opts.start);
    if (st.dustOn) placeDust(st);
    return st;
  }

  // ---------- Level goals ----------
  // { t: 'score', n }            reach n points (the level plays all its moves)
  // { t: 'collect', k, n }       clear n of sweet k (specials of that sweet count too)
  // { t: 'dust' }                clear every layer of sugar dust (n is set to the layers there are)
  // { t: 'make', s, n }          make n specials: s is 'stick', 'bomb' or 'crystal'
  // { t: 'use', s, n }           set off n specials of that kind (in a combo too)
  // A level without a score goal ends as soon as every goal is met. A score level plays all its
  // moves, and is won only if its other goals (like clearing the dust) are met too.
  function track(st, step) {
    if (!st.goals) return;
    st.goals.forEach(function (g) {
      if (g.t === 'collect') step.cleared.forEach(function (q) { if (q.k === g.k) g.got++; });
      else if (g.t === 'dust') g.got += step.dustCleared;
      else if (g.t === 'make') step.made.forEach(function (m) { if (specialKind(m.s) === g.s) g.got++; });
      else if (g.t === 'use') step.cleared.forEach(function (q) { if (q.s && specialKind(q.s) === g.s) g.got++; });
    });
  }
  function goalDone(st, g) { return g.t === 'score' ? st.score >= g.n : g.got >= g.n; }
  function goalsMet(st) { return !!st.goals && st.goals.every(function (g) { return goalDone(st, g); }); }
  function hasScoreGoal(st) { return !!st.goals && st.goals.some(function (g) { return g.t === 'score'; }); }
  // Stars (0-3) for a finished level. stars: [one, two, three]: points for a score level,
  // otherwise moves left at the finish.
  function starsFor(st, stars) {
    if (!st.won) return 0;
    var v = hasScoreGoal(st) ? st.score : st.movesLeft, n = 1;
    if (stars && v >= stars[1]) n = 2;
    if (stars && v >= stars[2]) n = 3;
    return n;
  }

  // Turns plain sweets into specials at spots picked from the seed, none touching another (even
  // corner to corner) and none on the edge, so each has room to fire. A Zip Drop goes either way.
  function placeSpecials(st, list) {
    var W = st.w, H = st.h, taken = [];
    st.cells.forEach(function (p, i) { if (p && p.s) taken.push(i); }); // specials already placed by the level
    list.forEach(function (s) {
      for (var tries = 0; tries < 500; tries++) {
        var r = 1 + rndInt(st, H - 2), c = 1 + rndInt(st, W - 2), i = r * W + c, p = st.cells[i];
        if (!p || p.s) continue;
        if (taken.some(function (j) { return Math.abs(Math.floor(j / W) - r) <= 1 && Math.abs(j % W - c) <= 1; })) continue;
        p.s = s === 'stick' ? (rnd(st) < 0.5 ? 'row' : 'col') : s;
        if (s === 'crystal') p.k = -1;
        taken.push(i);
        return;
      }
    });
  }

  // Score Rush's sugar dust: a few patches, some two layers thick.
  function placeDust(st) {
    var W = st.w, H = st.h, n = 3 + rndInt(st, 2);
    for (var p = 0; p < n; p++) {
      var r0 = rndInt(st, H), c0 = rndInt(st, W), size = 3 + rndInt(st, 4), r = r0, c = c0;
      for (var s = 0; s < size * 2 && size > 0; s++) {
        if (real(st, r, c) && !st.dust[r * W + c]) { st.dust[r * W + c] = rnd(st) < 0.3 ? 2 : 1; size--; }
        var d = rndInt(st, 4);
        r += d === 0 ? -1 : d === 1 ? 1 : 0; c += d === 2 ? -1 : d === 3 ? 1 : 0;
        r = Math.max(0, Math.min(H - 1, r)); c = Math.max(0, Math.min(W - 1, c));
      }
    }
  }

  // ---------- Making a move ----------

  // Swap spots a and b (a is the piece the player moved). Returns null if the move doesn't
  // work, otherwise { state, steps, points }: the new state (the old one is left alone) and
  // the steps for the app to animate:
  //   { t: 'swap', a, b, board }
  //   { t: 'clear', wave, cleared: [{id,i,k,s}], effects, made: [{i,s}], points, board }
  //   { t: 'fall', spawn: {id: startRow}, board }
  //   { t: 'shuffle', board }
  // board is { cells, dust } after the step.
  // quick: skip the step snapshots (for the bot and the solver).
  function move(st0, a, b, quick) {
    if (st0.over || !moveWorks(st0, a, b)) return null;
    var st = clone(st0), steps = [], total = 0;
    var pa = st.cells[a], pb = st.cells[b];
    st.cells[a] = pb; st.cells[b] = pa; // the moved piece is now at b
    steps.push({ t: 'swap', a: a, b: b, board: quick ? null : snap(st) });

    var W = st.w, H = st.h, wave = 1, res, start = null, made = [];
    var rb = Math.floor(b / W), cb = b % W, x, y;

    if (pa.s === 'crystal' || pb.s === 'crystal') {
      var crys = pa.s === 'crystal' ? b : a, other = pa.s === 'crystal' ? pb : pa;
      var otherAt = crys === b ? a : b;
      st.cells[crys].spent = true;
      if (other.s === 'crystal') {
        st.cells[otherAt].spent = true;
        start = { fire: [{ t: 'all', i: b }], blast: [], src: ['crystal'] };
      } else {
        var targets = [];
        st.cells.forEach(function (q, j) { if (q && q.k === other.k) targets.push(j); });
        if (other.s) targets.forEach(function (j) { st.cells[j].s = other.s; }); // all become that special, then fire
        start = { fire: [{ t: 'crystal', i: crys, targets: targets }], blast: [crys].concat(targets), src: ['crystal'] };
      }
    } else if (pa.s && pb.s) {
      st.cells[a].spent = true; st.cells[b].spent = true;
      var lines = (pa.s === 'bomb') + (pb.s === 'bomb'), both = [specialKind(pa.s), specialKind(pb.s)];
      if (lines === 0) start = { fire: [{ t: 'row', r: rb, i: b }, { t: 'col', c: cb, i: b }], blast: [a, b], src: both };
      else if (lines === 1) {
        var f = [];
        for (y = rb - 1; y <= rb + 1; y++) if (y >= 0 && y < H) f.push({ t: 'row', r: y, i: b });
        for (x = cb - 1; x <= cb + 1; x++) if (x >= 0 && x < W) f.push({ t: 'col', c: x, i: b });
        start = { fire: f, blast: [a, b], src: both };
      } else {
        var box = [];
        for (y = rb - 2; y <= rb + 2; y++) for (x = cb - 2; x <= cb + 2; x++) if (y >= 0 && x >= 0 && y < H && x < W) box.push(y * W + x);
        start = { fire: [{ t: 'bomb', i: b, size: 5 }], blast: [a, b], outright: box, src: both };
      }
    }

    var prefer = [b, a];
    for (;;) {
      var groups = start ? [] : findGroups(st);
      if (!start && !groups.length) break;
      var matchPoints = 0, keep = [], hits = [];
      made = [];
      groups.forEach(function (g) {
        matchPoints += groupPoints(g);
        var sp = specialFor(st, g, prefer);
        if (sp) { if (!sp.fresh) keep.push(sp.at); made.push(sp); }
        g.cells.forEach(function (i) { hits.push(i); });
      });
      var s0 = start || {};
      res = clearWave(st, { fire: s0.fire, hits: hits, blast: s0.blast, outright: s0.outright, keep: keep, src: s0.src }, wave);
      made.forEach(function (sp) {
        if (sp.fresh) { if (!st.cells[sp.at]) st.cells[sp.at] = newPiece(st, sp.k, sp.s); return; }
        var p = st.cells[sp.at]; if (p) { p.s = sp.s; p.k = sp.k; }
      });
      track(st, { cleared: res.cleared, dustCleared: res.dustCleared, made: made });
      var pts = res.points + matchPoints * wave;
      total += pts;
      st.score += pts;
      steps.push({ t: 'clear', wave: wave, cleared: res.cleared, effects: res.effects,
        made: made.map(function (sp) { return { i: sp.at, s: sp.s }; }), points: pts, board: quick ? null : snap(st) });
      var fell = settle(st);
      if (fell) steps.push({ t: 'fall', spawn: fell.spawn, board: quick ? null : snap(st) });
      start = null; prefer = []; wave++;
      if (wave > 60) break; // can't happen in practice; a guard against an endless loop
    }

    st.movesLeft--; st.movesUsed++;
    if (st.goals) {
      var met = goalsMet(st);
      if ((met && !hasScoreGoal(st)) || st.movesLeft <= 0) {
        st.over = true; st.won = met;
        if (met && st.movesLeft > 0) { st.bonus = st.movesLeft * LEFTOVER_POINTS; st.score += st.bonus; }
        return { state: st, steps: steps, points: total };
      }
    }
    if (st.refill && !hasMove(st)) { shuffle(st); steps.push({ t: 'shuffle', board: quick ? null : snap(st) }); }
    if ((st.moves && st.movesLeft <= 0) || (!st.refill && !hasMove(st))) st.over = true;
    return { state: st, steps: steps, points: total };
  }

  // ---------- A simple bot (for tests and level tuning) ----------

  // How good a move's result is: points, or in a level, progress on the goals still open (a score
  // level with other goals too, like clearing the dust: points, plus progress on those).
  function value(st, r) {
    if (!st.goals) return r.points;
    if (hasScoreGoal(st)) return r.points + st.goals.reduce(function (a, g, i) { return g.t === 'score' ? a : a + 1000 * (Math.min(r.state.goals[i].got, g.n) - Math.min(g.got, g.n)); }, 0);
    var v = r.points / 100, after = r.state;
    if (after.won) return 1e6 + after.movesLeft;
    st.goals.forEach(function (g, i) {
      var gain = Math.min(after.goals[i].got, g.n) - Math.min(g.got, g.n);
      v += gain * (g.t === 'make' || g.t === 'use' ? 40 : 10);
    });
    // Specials in hand help later.
    after.cells.forEach(function (p) { if (p && p.s) v += 3; });
    return v;
  }

  // Clear-out stars for a board, measured against random play (which is about how a casual first
  // try goes: making the biggest move each turn does no better). Plays `games` games of random moves
  // (the same games every time, from the board's seed) and returns the most sweets left for
  // [1 star, 2 stars, 3 stars], set so a first try earns them about CLEAR_PASS of the time
  // (higher for Easy). Clearing the board always earns 3 stars, and its own highlight.
  var CLEAR_PASS = { 4: [0.85, 0.6, 0.3], 5: [0.75, 0.5, 0.2], 6: [0.65, 0.4, 0.1] };
  function clearStars(st, games) {
    games = games || 100;
    var seq = st.seed >>> 0, left = [];
    function rnd() { seq = (Math.imul(seq, 1664525) + 1013904223) >>> 0; return seq / 4294967296; }
    for (var g = 0; g < games; g++) {
      var p = st;
      while (!p.over) {
        var ms = findMoves(p); if (!ms.length) break;
        var m = ms[Math.floor(rnd() * ms.length)];
        p = move(p, m.a, m.b, true).state;
      }
      left.push(piecesLeft(p));
    }
    left.sort(function (a, b) { return a - b; });
    var pass = CLEAR_PASS[st.kindSet.length] || CLEAR_PASS[5];
    // The most left that a share `r` of games reach (left <= it)
    function at(r) { return left[Math.max(0, Math.ceil(r * games) - 1)]; }
    var one = Math.max(2, at(pass[0])), two = Math.max(1, Math.min(one - 1, at(pass[1]))), three = Math.max(0, Math.min(two - 1, at(pass[2])));
    return [one, two, three];
  }
  function clearStarsFor(left, t) { return left <= t[2] ? 3 : left <= t[1] ? 2 : left <= t[0] ? 1 : 0; }

  // Looks one move ahead and usually picks the best; sometimes a random good move instead.
  // random: a function like Math.random.
  function botMove(st, random) {
    random = random || Math.random;
    var moves = findMoves(st);
    if (!moves.length) return null;
    var scored = moves.map(function (m) {
      var r = move(st, m.a, m.b, true);
      return { m: m, pts: r ? value(st, r) : 0 };
    }).sort(function (x, y) { return y.pts - x.pts; });
    if (random() < 0.7) return scored[0].m;
    return scored[Math.floor(random() * Math.min(4, scored.length))].m;
  }

  var api = {
    KINDS: KINDS, SHAPES: SHAPES, POINTS: POINTS, BLAST_POINTS: BLAST_POINTS, DUST_POINTS: DUST_POINTS, LEFTOVER_POINTS: LEFTOVER_POINTS,
    specialKind: specialKind, goalDone: goalDone, goalsMet: goalsMet, starsFor: starsFor, hasScoreGoal: hasScoreGoal,
    newGame: newGame, move: move, moveWorks: moveWorks, findMoves: findMoves, hasMove: hasMove,
    findGroups: findGroups, settle: settle, piecesLeft: piecesLeft, shuffle: shuffle, clone: clone, botMove: botMove, adjacent: adjacent,
    clearStars: clearStars, clearStarsFor: clearStarsFor, CLEAR_PASS: CLEAR_PASS
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Engine = api;
})(this);
