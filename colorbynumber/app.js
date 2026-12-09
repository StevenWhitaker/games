(function () {
  'use strict';

  var APP_VERSION = '1.0.2';
  var KEY = 'cbn.';                 // localStorage prefix (shared site storage)
  var THUMB = 240;                  // thumbnail size, device pixels

  // The home screen's rows, top to bottom: a row for each set of pixel art (pixelart/*.js,
  // under one "Pixel Art" heading), then the generated sections. Generated sections list
  // their built-in pictures as [detail, seed] (detail 0 = Simple, 1 = Medium, 2 = Detailed).
  var PIXEL_SETS = window.PIXEL_SETS || [];
  var SECTIONS = PIXEL_SETS.map(function (set, i) {
    return { key: 'px-' + set.key, title: set.title, pixel: true, art: set.art, group: i === 0 ? 'Pixel Art' : '', sub: true };
  }).concat([
    { key: 'creatures', title: 'Pixel Creatures', gen: 'creatures', pixel: true,
      builtin: [[0, 1], [0, 7], [1, 2], [1, 4], [1, 6], [2, 1], [2, 4], [2, 9]] },
    { key: 'glass', title: 'Stained Glass', gen: 'glass',
      builtin: [[0, 2], [0, 5], [1, 3], [1, 9], [1, 4], [2, 7], [2, 5], [2, 8]] },
    { key: 'mandala', title: 'Mandalas', gen: 'mandala',
      builtin: [[0, 4], [0, 8], [1, 7], [1, 9], [1, 3], [2, 5], [2, 2], [2, 10]] },
    { key: 'flowers', title: 'Flowers', gen: 'flowers',
      builtin: [[0, 1], [0, 10], [1, 13], [1, 18], [1, 15], [2, 4], [2, 6], [2, 2]] },
    { key: 'quilts', title: 'Quilts', gen: 'quilts',
      builtin: [[0, 1], [0, 3], [1, 5], [1, 8], [1, 9], [2, 6], [2, 7], [2, 3]] },
    { key: 'landscapes', title: 'Landscapes', gen: 'landscapes',
      builtin: [[0, 4], [0, 8], [1, 1], [1, 5], [1, 7], [2, 6], [2, 2], [2, 10]] }
  ]);
  var DETAIL_NAMES = ['Simple', 'Medium', 'Detailed'];
  var GEN_TITLES = {
    creatures: 'Pixel Creature', glass: 'Stained Glass', mandala: 'Mandala',
    flowers: 'Flowers', quilts: 'Quilt', landscapes: 'Landscape'
  };

  function $(id) { return document.getElementById(id); }

  // ---------- Storage ----------

  function load(key) {
    try { return JSON.parse(localStorage.getItem(KEY + key)); } catch (e) { return null; }
  }
  function store(key, value) {
    try {
      if (value === null) localStorage.removeItem(KEY + key);
      else localStorage.setItem(KEY + key, JSON.stringify(value));
      return true;
    } catch (e) { return false; /* storage full or unavailable: carry on without saving */ }
  }

  var mine = load('mine') || {};      // generated pictures you made: { gen: [ids, newest first] }

  // ---------- Pictures ----------
  // Ids: 'px.<art id>' for pixel art, 'g.<gen>.<detail>.<seed>' for generated ones.

  var artById = {};
  PIXEL_SETS.forEach(function (set) { set.art.forEach(function (a) { artById[a.id] = a; }); });

  function genId(gen, detail, seed) { return 'g.' + gen + '.' + detail + '.' + seed; }
  function parseId(id) {
    var p = String(id).split('.');
    if (p[0] === 'px' && artById[p[1]]) return { px: artById[p[1]] };
    if (p[0] === 'g' && GEN.GENERATORS[p[1]] && /^[012]$/.test(p[2]) && /^\d+$/.test(p[3])) {
      return { gen: p[1], detail: Number(p[2]), seed: Number(p[3]) };
    }
    return null;
  }
  // Build a picture. res: id-map size for shapes pictures (smaller is faster, for thumbnails).
  function buildPicture(id, res) {
    var info = parseId(id);
    if (!info) return null;
    if (info.px) return CBN.fromLetters(info.px);
    var spec = GEN.GENERATORS[info.gen](info.seed, info.detail);
    var pic;
    if (spec.kind === 'grid') pic = CBN.fromGrid(spec);
    else { if (res) spec.res = res; pic = CBN.fromShapes(spec); }
    recolor(pic, load('c.' + id));
    return pic;
  }
  // Your own colors for a generated picture: { original '#rrggbb': yours }.
  function recolor(pic, map) {
    if (!map || typeof map !== 'object') return;
    pic.palette = pic.palette.map(function (hex) {
      return typeof map[hex] === 'string' && /^#[0-9a-f]{6}$/.test(map[hex]) ? map[hex] : hex;
    });
  }
  function isMine(id) {
    var info = parseId(id);
    return !!(info && info.gen && mine[info.gen] && mine[info.gen].indexOf(id) >= 0);
  }

  // Progress: { f: filled bitset (base64), n: filled, t: to fill, done }
  function progressOf(id) {
    var p = load('p.' + id);
    return p && typeof p.f === 'string' ? p : null;
  }

  // ---------- Drawing pictures ----------

  function pack(r, g, b) { return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0; }
  var WHITE = pack(255, 255, 255);
  var HIGHLIGHT = pack(172, 196, 246);

  // Colors for each palette entry: filled, and the pale hint shown before it's filled.
  function colorTables(pic) {
    var full = new Uint32Array(pic.palette.length), hint = new Uint32Array(pic.palette.length);
    pic.palette.forEach(function (hex, i) {
      var c = CBN.hexToRgb(hex), lum = CBN.luminance(hex);
      full[i] = pack(c[0], c[1], c[2]);
      var v = pic.kind === 'grid' ? Math.round(192 + (lum / 255) * 56) : Math.round(234 + (lum / 255) * 19);
      hint[i] = pack(v, v, v);
    });
    return { full: full, hint: hint };
  }

  // Paint every region into a Uint32 pixel array the size of the id map.
  // filled: Uint8Array per region, or 'all' to show it finished.
  function paintAll(pic, px32, tables, filled, selected) {
    px32.fill(WHITE);
    for (var r = 0; r < pic.count; r++) {
      var c = pic.color[r], on = filled === 'all' || filled[r];
      var v = on ? tables.full[c] : c === selected ? HIGHLIGHT : tables.hint[c];
      for (var k = pic.start[r], e = pic.start[r + 1]; k < e; k++) px32[pic.pix[k]] = v;
    }
  }

  // Draw a whole picture into a canvas (for thumbnails and the preview).
  function renderInto(canvas, pic, filled, maxSize) {
    var src = document.createElement('canvas');
    src.width = pic.w; src.height = pic.h;
    var sctx = src.getContext('2d'), img = sctx.createImageData(pic.w, pic.h);
    paintAll(pic, new Uint32Array(img.data.buffer), colorTables(pic), filled, -1);
    sctx.putImageData(img, 0, 0);
    if (pic.kind === 'grid') {
      // Pixel art stays at one canvas pixel per cell; CSS scales it up crisply.
      canvas.width = pic.w; canvas.height = pic.h;
      canvas.getContext('2d').drawImage(src, 0, 0);
      return;
    }
    var k = maxSize / Math.max(pic.w, pic.h);
    canvas.width = Math.round(pic.w * k); canvas.height = Math.round(pic.h * k);
    var ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(src, 0, 0, canvas.width, canvas.height);
    var lines = document.createElement('canvas');
    lines.width = canvas.width; lines.height = canvas.height;
    var lctx = lines.getContext('2d');
    lctx.setTransform(k, 0, 0, k, 0, 0);
    CBN.drawLines(lctx, pic);
    ctx.drawImage(lines, 0, 0);
  }

  // ---------- Home screen ----------

  var tiles = {};          // id -> tile element
  var observer = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      observer.unobserve(en.target);
      drawTileThumb(en.target);
    });
  }, { rootMargin: '200px' }) : null;

  function sectionOf(key) {
    for (var i = 0; i < SECTIONS.length; i++) if (SECTIONS[i].key === key) return SECTIONS[i];
    return null;
  }
  function sectionIds(sec) {
    if (sec.art) return sec.art.map(function (a) { return 'px.' + a.id; });
    var ids = (mine[sec.gen] || []).slice();
    sec.builtin.forEach(function (b) {
      var id = genId(sec.gen, b[0], b[1]);
      if (ids.indexOf(id) < 0) ids.push(id);
    });
    return ids;
  }

  function renderHome() {
    var root = $('sections');
    root.innerHTML = '';
    tiles = {};
    SECTIONS.forEach(function (sec) {
      if (sec.group) {
        var g = document.createElement('h2');
        g.className = 'group';
        g.textContent = sec.group;
        root.appendChild(g);
      }
      var box = document.createElement('div');
      box.className = 'section' + (sec.sub ? ' sub' : '');
      var h = document.createElement(sec.sub ? 'h3' : 'h2');
      h.textContent = sec.title + ' ';
      if (sec.art) {
        var count = document.createElement('small');
        count.textContent = sec.art.length;
        h.appendChild(count);
      }
      box.appendChild(h);
      var row = document.createElement('div');
      row.className = 'row';
      row.setAttribute('data-section', sec.key);
      if (sec.gen) {
        var nb = document.createElement('button');
        nb.type = 'button';
        nb.className = 'tile new';
        nb.innerHTML = '<span class="frame"><span class="plus">+</span>Generate New</span>';
        nb.addEventListener('click', function () { openGenerate(sec); });
        row.appendChild(nb);
      }
      sectionIds(sec).forEach(function (id) { row.appendChild(makeTile(id, sec)); });
      if (sec.gen) placeDivider(row, sec);
      box.appendChild(row);
      root.appendChild(box);
    });
  }

  // In a generated row: a thin line between your pictures and the built-in ones (only
  // once you have some of your own).
  function placeDivider(row, sec) {
    var old = row.querySelector('.divider');
    if (old) row.removeChild(old);
    var list = mine[sec.gen] || [];
    if (!list.length) return;
    for (var i = 1; i < row.children.length; i++) {
      var id = row.children[i].getAttribute('data-id');
      if (id && list.indexOf(id) < 0) {
        var d = document.createElement('span');
        d.className = 'divider';
        d.setAttribute('aria-hidden', 'true');
        row.insertBefore(d, row.children[i]);
        return;
      }
    }
  }

  function makeTile(id, sec) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'tile' + (sec.pixel ? ' pixel' : '');
    b.setAttribute('data-id', id);
    b.addEventListener('click', function () {
      if (b.longPressed) { b.longPressed = false; return; }  // that was a long press
      openPicture(id);
    });
    addLongPress(b, function () { openMenu(id); });
    tiles[id] = b;
    fillTile(b);
    return b;
  }

  // (Re)build a tile's contents: thumbnail, progress bar or check mark, name.
  function fillTile(b) {
    var id = b.getAttribute('data-id'), info = parseId(id), prog = progressOf(id);
    b.innerHTML = '';
    var frame = document.createElement('span');
    frame.className = 'frame';
    var cv = document.createElement('canvas');
    frame.appendChild(cv);
    b.thumbPending = true;
    if (observer) observer.observe(b); else drawTileThumb(b);
    if (prog && prog.done) {
      var ck = document.createElement('span');
      ck.className = 'check';
      ck.textContent = '✓';
      frame.appendChild(ck);
    } else if (prog && prog.n > 0 && prog.t > 0) {
      var bg = document.createElement('span'), fill = document.createElement('span');
      bg.className = 'bar-bg'; fill.className = 'bar-fill';
      fill.style.width = Math.min(100, Math.round((prog.n / prog.t) * 100)) + '%';
      bg.appendChild(fill);
      frame.appendChild(bg);
    }
    b.appendChild(frame);
    if (info && info.px) {
      var nm = document.createElement('span');
      nm.className = 'name';
      nm.textContent = info.px.name;
      b.appendChild(nm);
    } else if (info) {
      var dn = document.createElement('span');
      dn.className = 'name';
      dn.textContent = givenName(id) || DETAIL_NAMES[info.detail];
      b.appendChild(dn);
    }
  }

  // Names you gave your generated pictures.
  var NAME_MAX = 24;
  function cleanName(text) { return String(text || '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX); }
  function givenName(id) { var n = load('n.' + id); return typeof n === 'string' ? cleanName(n) : ''; }
  // What a picture is called: its own name, or the kind of picture it is.
  function pictureName(id) {
    var info = parseId(id);
    if (!info) return '';
    return info.px ? info.px.name : givenName(id) || GEN_TITLES[info.gen];
  }

  function drawTileThumb(b) {
    if (!b.thumbPending) return;
    b.thumbPending = false;
    var cv = b.querySelector('canvas');
    if (!cv) return;
    // Drawn from the saved progress (nothing else is stored). A picture you've started
    // needs its full-size build, since progress is saved per space of that build; one you
    // haven't can use a quicker, smaller build.
    var id = b.getAttribute('data-id'), prog = progressOf(id), started = prog && !prog.done && prog.n > 0;
    var pic = buildPicture(id, started ? 0 : 220);
    if (!pic) return;
    // Not started: nothing colored. (Not emptyFilled: at thumbnail size many more spaces
    // count as too small to tap, and those would show up already colored.)
    var filled = prog && prog.done ? 'all' : started ? CBN.decodeFilled(pic, prog.f) : new Uint8Array(pic.count);
    renderInto(cv, pic, filled, THUMB);
  }

  // Press and hold (or right-click) a tile for its menu.
  function addLongPress(el, fn) {
    var timer = 0, start = null;
    function cancel() { clearTimeout(timer); timer = 0; }
    el.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      start = { x: e.clientX, y: e.clientY };
      el.longPressed = false;
      cancel();
      timer = setTimeout(function () { timer = 0; el.longPressed = true; fn(); }, 550);
    });
    el.addEventListener('pointermove', function (e) {
      if (timer && start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 10) cancel();
    });
    el.addEventListener('pointerup', cancel);
    el.addEventListener('pointercancel', cancel);
    el.addEventListener('contextmenu', function (e) { e.preventDefault(); cancel(); el.longPressed = false; fn(); });
  }

  function updateTile(id) {
    var b = tiles[id];
    if (b) fillTile(b);
  }

  // ---------- Generate New ----------

  // Color sets you can switch a new picture to. The picture's colors are matched to the
  // set from darkest to lightest, so light and dark parts stay light and dark.
  var SCHEMES = [
    { key: 'pastel', name: 'Pastel', colors: ['#ffd6e0', '#ffefb5', '#c1f0d0', '#bde0fe', '#e2cffc', '#ffc8a2', '#a0e7e5', '#fdf6ec', '#b5c99a', '#f7a8b8', '#8fa6cb'] },
    { key: 'sunset', name: 'Sunset', colors: ['#2d1e2f', '#5c2a4d', '#9c3d54', '#c94c4c', '#e2703a', '#ff8c61', '#eeb76b', '#f9d56e', '#fbe7c6'] },
    { key: 'ocean', name: 'Ocean', colors: ['#03045e', '#023e8a', '#0077b6', '#2a9d8f', '#0096c7', '#48cae4', '#90e0ef', '#caf0f8', '#f1fafc'] },
    { key: 'forest', name: 'Forest', colors: ['#1b3a2b', '#2d6a4f', '#7f5539', '#40916c', '#b08968', '#74c69d', '#ddb892', '#b7e4c7', '#eef7e8'] },
    { key: 'berry', name: 'Berry', colors: ['#3c096c', '#800f2f', '#5a189a', '#9d4edd', '#ff4d6d', '#c77dff', '#ff8fa3', '#e0aaff', '#ffe0e7'] },
    { key: 'candy', name: 'Candy', colors: ['#5e60ce', '#ff5d8f', '#a685e2', '#ff70a6', '#4cc9f0', '#ff9770', '#70d6ff', '#ffd670', '#e9ff70', '#fff7fb'] },
    { key: 'autumn', name: 'Autumn', colors: ['#3d2b1f', '#6f1d1b', '#606c38', '#99582a', '#bb4d00', '#e85d04', '#f48c06', '#ffba08', '#f6e7cb'] },
    { key: 'jewel', name: 'Jewel', colors: ['#0b132b', '#1c2541', '#9b2226', '#3a506b', '#ca6702', '#5bc0be', '#ee9b00', '#6fffe9', '#e9d8a6'] },
    { key: 'earth', name: 'Earth', colors: ['#414833', '#582f0e', '#656d4a', '#7f4f24', '#936639', '#a4ac86', '#a68a64', '#b6ad90', '#e6e2cf'] },
    { key: 'rainbow', name: 'Rainbow', colors: ['#212529', '#6a4c93', '#e63946', '#277da1', '#43aa8b', '#f3722c', '#90be6d', '#f9c74f', '#f8f9fa'] },
    { key: 'retro', name: 'Retro', colors: ['#264653', '#2a9d8f', '#e76f51', '#f4a261', '#e9c46a', '#fefae0'] },
    { key: 'winter', name: 'Winter', colors: ['#253237', '#5c6b73', '#7b6d8d', '#9db4c0', '#a2d2ff', '#cdb4db', '#c2dfe3', '#e0fbfc', '#ffffff'] }
  ];
  // Colors offered when you change one color by itself.
  var PICK_COLORS = [
    '#000000', '#3a3f4b', '#6b7280', '#a3a9b5', '#d9dde4', '#ffffff',
    '#7f1d1d', '#c62828', '#e53935', '#ff6b6b', '#ff9e9e', '#ffd6d6',
    '#7c2d12', '#c2410c', '#f97316', '#fb923c', '#fdba74', '#ffe4cc',
    '#78350f', '#b45309', '#f59e0b', '#fcd34d', '#fde68a', '#fff7cc',
    '#14532d', '#15803d', '#22c55e', '#86efac', '#a3b18a', '#dcfce7',
    '#134e4a', '#0f766e', '#14b8a6', '#5eead4', '#99f6e4', '#d5f7f0',
    '#1e3a8a', '#1d4ed8', '#3b82f6', '#60a5fa', '#93c5fd', '#dbeafe',
    '#4c1d95', '#6d28d9', '#8b5cf6', '#a78bfa', '#c4b5fd', '#ede9fe',
    '#831843', '#be185d', '#ec4899', '#f472b6', '#f9a8d4', '#fce7f3',
    '#3f2a1d', '#6f4e37', '#9c6b4e', '#c49a6c', '#e0c3a0', '#f5e6d3'
  ];

  function rgbHex(c) {
    return '#' + c.map(function (v) { var s = Math.max(0, Math.min(255, Math.round(v))).toString(16); return s.length < 2 ? '0' + s : s; }).join('');
  }
  // Map each of the picture's colors to one from the set, darkest to darkest, so light and
  // dark parts stay light and dark. With more picture colors than set colors, blend between
  // neighbouring set colors. random: pick a different spread of the set's colors (still in
  // dark-to-light order) instead of spacing them evenly.
  function schemeMap(hexes, scheme, random) {
    var src = hexes.filter(function (h, i) { return hexes.indexOf(h) === i; });
    var order = src.slice().sort(function (a, b) { return CBN.luminance(a) - CBN.luminance(b); });
    var set = scheme.colors.slice().sort(function (a, b) { return CBN.luminance(a) - CBN.luminance(b); });
    var n = order.length, m = set.length, pos = [], j;
    if (!random) {
      for (j = 0; j < n; j++) pos.push(n > 1 ? (j * (m - 1)) / (n - 1) : (m - 1) / 2);
      if (n <= m) pos = pos.map(Math.round);
    } else if (n <= m) {
      // A random n of the set's colors.
      var idx = set.map(function (h, i) { return i; });
      for (j = idx.length - 1; j > 0; j--) { var k = Math.floor(Math.random() * (j + 1)), t = idx[j]; idx[j] = idx[k]; idx[k] = t; }
      pos = idx.slice(0, n).sort(function (a, b) { return a - b; });
    } else {
      // Random blend points along the set, kept in order.
      for (j = 0; j < n; j++) pos.push(Math.random() * (m - 1));
      pos.sort(function (a, b) { return a - b; });
    }
    var map = {};
    order.forEach(function (h, i) {
      var t = pos[i], lo = Math.floor(t), hi = Math.min(m - 1, lo + 1), f = t - lo;
      var a = CBN.hexToRgb(set[lo]), b = CBN.hexToRgb(set[hi]);
      map[h] = f < 0.001 ? set[lo] : rgbHex([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]);
    });
    return map;
  }

  // genState: { sec, seed, detail, scheme, base, pic, orig,
  //             colors: { picture's own hex: color now },
  //             auto: { picture's own hex: color before you changed it by hand } }
  var genState = null;

  function randomSeed() { return 1000 + Math.floor(Math.random() * 2000000000); }

  function openGenerate(sec) {
    genState = {
      // Always starts at Simple with the picture's own colors.
      sec: sec, seed: randomSeed(), detail: 0, scheme: '', colors: {}, auto: {}
    };
    $('gen-name').value = '';
    $('gen-name').setAttribute('placeholder', 'New ' + GEN_TITLES[sec.gen] + ' \u270E');
    $('gen').classList.remove('hidden');
    renderSchemes();
    newGenPicture();
  }
  function schemeByKey(k) {
    for (var i = 0; i < SCHEMES.length; i++) if (SCHEMES[i].key === k) return SCHEMES[i];
    return null;
  }
  // Start the colors over from the chosen color set (or the picture's own colors).
  function resetColors(random) {
    var s = schemeByKey(genState.scheme);
    genState.colors = s ? schemeMap(genState.base, s, random) : {};
    genState.auto = {};
    genState.base.forEach(function (h) { genState.auto[h] = genState.colors[h] || h; });
  }
  function genColorMap() {
    var map = {};
    genState.base.forEach(function (h) { map[h] = genState.colors[h] || h; });
    return map;
  }
  // Exactly how many spaces each detail level of this picture has, shown under Simple / Medium /
  // Detailed. Worked out one at a time after the preview is drawn (each is a full build).
  var countTimer = 0;
  function showCounts() {
    clearTimeout(countTimer);
    var st = genState;
    if (!st.counts || st.counts.seed !== st.seed) st.counts = { seed: st.seed };
    [0, 1, 2].forEach(function (d) {
      var n = st.counts[d];
      $('count-' + d).textContent = n === undefined ? '\u00A0' : n + ' spaces';
    });
    var next = [st.detail, 0, 1, 2].filter(function (d) { return st.counts[d] === undefined; })[0];
    if (next === undefined) return;
    countTimer = setTimeout(function () {
      if (genState !== st || st.counts.seed !== st.seed) return;
      st.counts[next] = GEN.build(st.sec.gen, st.seed, next).workTotal;
      showCounts();
    }, 30);
  }

  // A new picture (new seed or detail): your color set stays, single-color changes don't.
  function newGenPicture() {
    var spec = GEN.GENERATORS[genState.sec.gen](genState.seed, genState.detail);
    genState.base = spec.palette.filter(function (h, i) { return spec.palette.indexOf(h) === i; });
    genState.pic = null;
    resetColors(false);
    renderGenPreview();
  }
  function renderGenPreview() {
    setSeg('seg-detail', String(genState.detail));
    var cv = $('gen-canvas');
    cv.style.imageRendering = genState.sec.pixel ? 'pixelated' : 'auto';
    var id = genId(genState.sec.gen, genState.detail, genState.seed);
    if (!genState.pic) {
      var info = parseId(id), spec = GEN.GENERATORS[info.gen](info.seed, info.detail);
      if (spec.kind === 'grid') genState.pic = CBN.fromGrid(spec);
      else { spec.res = 360; genState.pic = CBN.fromShapes(spec); }
      genState.orig = genState.pic.palette.slice();
    }
    var pic = genState.pic, map = genColorMap();
    pic.palette = genState.orig.map(function (h) { return map[h] || h; });
    renderInto(cv, pic, 'all', 600);
    // Its on-screen size comes from the CSS (fitted into the preview box), not from
    // measuring the box, which isn't laid out yet the first time the dialog opens.
    showCounts();
    renderGenColors();
  }
  // The color sets, as a row of chips.
  function renderSchemes() {
    var row = $('gen-schemes');
    row.innerHTML = '';
    [{ key: '', name: 'Original', colors: null }].concat(SCHEMES).forEach(function (s) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'scheme';
      b.setAttribute('data-scheme', s.key);
      var strip = document.createElement('span');
      strip.className = 'strip';
      if (s.colors) {
        s.colors.slice().sort(function (a, c) { return CBN.luminance(a) - CBN.luminance(c); }).forEach(function (h) {
          var seg = document.createElement('i');
          seg.style.background = h;
          strip.appendChild(seg);
        });
      } else strip.classList.add('original');
      var nm = document.createElement('span');
      nm.textContent = s.name;
      b.appendChild(strip);
      b.appendChild(nm);
      row.appendChild(b);
    });
  }
  // The picture's own colors: tap one to change just that color.
  function renderGenColors() {
    var chips = $('gen-schemes').querySelectorAll('.scheme');
    for (var i = 0; i < chips.length; i++) chips[i].classList.toggle('active', chips[i].getAttribute('data-scheme') === genState.scheme);
    var row = $('gen-colors'), pic = genState.pic;
    row.innerHTML = '';
    for (var c = 0; c < pic.numbered; c++) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'pick-dot';
      b.style.background = pic.palette[c];
      b.setAttribute('data-orig', genState.orig[c]);
      b.setAttribute('aria-label', 'Change color ' + (c + 1));
      if (genState.auto[genState.orig[c]] !== pic.palette[c]) b.classList.add('edited');
      row.appendChild(b);
    }
    $('gen-repick').disabled = !schemeByKey(genState.scheme);
  }
  $('gen-schemes').addEventListener('click', function (e) {
    var b = e.target.closest('.scheme');
    if (!b || !genState) return;
    genState.scheme = b.getAttribute('data-scheme');
    resetColors(false);
    renderGenPreview();
  });
  // Shuffle: the same colors (yours included), moved to different places. A color you
  // picked by hand takes the one it replaced along with it.
  $('gen-shuffle').addEventListener('click', function () {
    if (!genState) return;
    var keys = genState.orig.slice(0, genState.pic.numbered), map = genColorMap();
    var order = keys.map(function (h, i) { return i; }), before = order.join(), tries = 0;
    var now = keys.map(function (h) { return map[h]; }), auto = keys.map(function (h) { return genState.auto[h]; });
    do {
      for (var j = order.length - 1; j > 0; j--) { var k = Math.floor(Math.random() * (j + 1)), t = order[j]; order[j] = order[k]; order[k] = t; }
    } while ((order.join() === before || order.map(function (i) { return now[i]; }).join() === now.join()) && ++tries < 20);
    keys.forEach(function (h, i) { genState.colors[h] = now[order[i]]; genState.auto[h] = auto[order[i]]; });
    renderGenPreview();
  });
  // Remix: a different choice of colors from the color set, still dark to dark.
  $('gen-repick').addEventListener('click', function () {
    if (!genState || !schemeByKey(genState.scheme)) return;
    resetColors(true);
    renderGenPreview();
  });
  $('gen-colors').addEventListener('click', function (e) {
    if (!genState) return;
    var b = e.target.closest('.pick-dot');
    if (!b) return;
    var orig = b.getAttribute('data-orig');
    openPicker(genColorMap()[orig], genState.auto[orig], function (hex) {
      if (!genState) return;
      genState.colors[orig] = hex;
      renderGenPreview();
    });
  });

  // Pick one color: a grid of colors, or any color with the system color picker.
  var pickDone = null;
  // original: the color before it was changed by hand, offered to go back to.
  function openPicker(current, original, done) {
    pickDone = done;
    var ob = $('pick-original');
    ob.classList.toggle('hidden', !original || original === current);
    ob.setAttribute('data-hex', original || '');
    $('pick-original-dot').style.background = original || '';
    var grid = $('pick-grid');
    if (!grid.children.length) {
      PICK_COLORS.forEach(function (h) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'pick-dot';
        b.style.background = h;
        b.setAttribute('data-hex', h);
        grid.appendChild(b);
      });
    }
    var bs = grid.children;
    for (var i = 0; i < bs.length; i++) bs[i].classList.toggle('active', bs[i].getAttribute('data-hex') === current);
    $('pick-custom').value = /^#[0-9a-f]{6}$/.test(current) ? current : '#888888';
    $('pick').classList.remove('hidden');
  }
  function closePicker(hex) {
    $('pick').classList.add('hidden');
    var d = pickDone;
    pickDone = null;
    if (d && hex) d(hex);
  }
  $('pick-grid').addEventListener('click', function (e) {
    var b = e.target.closest('.pick-dot');
    if (b) closePicker(b.getAttribute('data-hex'));
  });
  $('pick-custom').addEventListener('change', function () {
    var v = String($('pick-custom').value).toLowerCase();
    if (/^#[0-9a-f]{6}$/.test(v)) closePicker(v);
  });
  $('pick-cancel').addEventListener('click', function () { closePicker(null); });
  $('pick-original').addEventListener('click', function () { closePicker($('pick-original').getAttribute('data-hex')); });

  $('seg-detail').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b || !genState) return;
    genState.detail = Number(b.getAttribute('data-value'));
    newGenPicture();
  });
  $('gen-another').addEventListener('click', function () {
    if (!genState) return;
    genState.seed = randomSeed();
    newGenPicture();
  });
  $('gen-name').addEventListener('keydown', function (e) { if (e.key === 'Enter') $('gen-name').blur(); });
  function closeGenerate() { $('gen').classList.add('hidden'); genState = null; }
  $('gen-cancel').addEventListener('click', closeGenerate);
  $('gen-ok').addEventListener('click', function () {
    if (!genState) return;
    var sec = genState.sec, id = genId(sec.gen, genState.detail, genState.seed);
    var map = genColorMap(), changed = {};
    Object.keys(map).forEach(function (h) { if (map[h] !== h) changed[h] = map[h]; });
    store('c.' + id, Object.keys(changed).length ? changed : null);
    store('n.' + id, cleanName($('gen-name').value) || null);
    var list = mine[sec.gen] || (mine[sec.gen] = []);
    if (list.indexOf(id) < 0) list.unshift(id);
    store('mine', mine);
    $('gen').classList.add('hidden');
    genState = null;
    // Put its tile at the front of the row, just after the Generate New tile.
    var row = document.querySelector('.row[data-section="' + sec.key + '"]');
    if (row && !tiles[id]) row.insertBefore(makeTile(id, sec), row.children[1] || null);
    if (row) placeDivider(row, sec);
    if (row) row.scrollLeft = 0;
    openPicture(id);
  });

  function setSeg(id, value) {
    var buttons = $(id).querySelectorAll('button');
    for (var i = 0; i < buttons.length; i++) buttons[i].classList.toggle('active', buttons[i].getAttribute('data-value') === value);
  }

  // ---------- Coloring screen ----------

  var stage = $('stage'), canvas = $('canvas'), ctx = canvas.getContext('2d');
  var cur = null;     // the picture being colored
  var view = { s: 1, ox: 0, oy: 0 };  // CSS px per id-map px, and where the picture's corner is
  var dpr = 1, stageW = 1, stageH = 1;
  var drawQueued = false;

  function showScreen(name) {
    $('home').classList.toggle('hidden', name !== 'home');
    $('paint').classList.toggle('hidden', name !== 'paint');
  }

  function openPicture(id) {
    var pic = buildPicture(id);
    if (!pic) return;
    var prog = progressOf(id);
    var filled = prog ? CBN.decodeFilled(pic, prog.f) : CBN.emptyFilled(pic);
    cur = {
      id: id, pic: pic, filled: filled, tables: colorTables(pic),
      colorDone: new Int32Array(pic.palette.length), filledCount: 0,
      selected: -1, done: false, dirty: true, saveTimer: 0, pendingAdvance: false
    };
    for (var r = 0; r < pic.count; r++) {
      if (filled[r] && !pic.free[r]) { cur.colorDone[pic.color[r]]++; cur.filledCount++; }
    }
    cur.done = cur.filledCount >= pic.workTotal;
    // The colored picture lives in an offscreen canvas, one pixel per id-map pixel.
    cur.fillCv = document.createElement('canvas');
    cur.fillCv.width = pic.w; cur.fillCv.height = pic.h;
    cur.fillCtx = cur.fillCv.getContext('2d');
    cur.fillImg = cur.fillCtx.createImageData(pic.w, pic.h);
    cur.px32 = new Uint32Array(cur.fillImg.data.buffer);
    // The outlines (shapes pictures), drawn once at up to twice the id-map size.
    if (pic.kind === 'shapes') {
      cur.lineScale = Math.min(2, 2048 / Math.max(pic.w, pic.h));
      cur.linesCv = document.createElement('canvas');
      cur.linesCv.width = Math.round(pic.w * cur.lineScale);
      cur.linesCv.height = Math.round(pic.h * cur.lineScale);
      var lctx = cur.linesCv.getContext('2d');
      lctx.setTransform(cur.lineScale, 0, 0, cur.lineScale, 0, 0);
      CBN.drawLines(lctx, pic);
      cur.sharpCv = document.createElement('canvas');
      cur.sharpKey = '';
    }
    buildPalette();
    selectColor(firstUnfinished(0), true);
    paintAll(pic, cur.px32, cur.tables, cur.done ? 'all' : filled, cur.selected);
    $('done').classList.add('hidden');
    showScreen('paint');
    resizeStage();
    fitView();
    $('paint-name').textContent = pictureName(id);
    updateProgress(true);
    if (!prog) {
      showHint(pic.kind === 'grid' ? 'Tap or drag to color. Pinch with two fingers to zoom.'
                                   : 'Tap a space to color it. Pinch with two fingers to zoom.');
    }
    requestDraw();
  }

  function closePicture() {
    if (!cur) return;
    saveNow();
    var id = cur.id;
    cur = null;
    $('done').classList.add('hidden');
    $('menu').classList.add('hidden');
    showScreen('home');
    updateTile(id);
  }

  // ---------- Saving ----------

  function saveNow() {
    if (!cur) return;
    clearTimeout(cur.saveTimer);
    cur.saveTimer = 0;
    if (!cur.filledCount && !cur.done) { store('p.' + cur.id, null); return; }
    store('p.' + cur.id, { f: CBN.encodeFilled(cur.filled), n: cur.filledCount, t: cur.pic.workTotal, done: cur.done });
  }
  function saveSoon() {
    if (!cur) return;
    clearTimeout(cur.saveTimer);
    cur.saveTimer = setTimeout(saveNow, 400);
  }
  // ---------- Palette ----------

  function buildPalette() {
    var bar = $('palette');
    bar.innerHTML = '';
    cur.swatches = [];
    for (var c = 0; c < cur.pic.numbered; c++) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'swatch';
      b.setAttribute('data-color', String(c));
      // Progress ring (an SVG arc, so an empty or full ring has no seam), the color, and
      // how many spaces of it are left.
      var disc = document.createElement('span'), dot = document.createElement('span'), tick = document.createElement('span');
      disc.className = 'disc';
      var svg = svgEl('svg', { 'class': 'ring', viewBox: '0 0 56 56', 'aria-hidden': 'true' });
      svg.appendChild(svgEl('circle', { 'class': 'track', cx: 28, cy: 28, r: RING_R }));
      b.prog = svg.appendChild(svgEl('circle', { 'class': 'prog', cx: 28, cy: 28, r: RING_R, transform: 'rotate(-90 28 28)' }));
      dot.className = 'dot';
      tick.className = 'tick';
      disc.appendChild(svg);
      disc.appendChild(dot);
      disc.appendChild(tick);
      b.appendChild(disc);
      b.left = b.appendChild(document.createElement('span'));
      b.left.className = 'left';
      dot.style.background = cur.pic.palette[c];
      dot.style.color = CBN.luminance(cur.pic.palette[c]) > 150 ? '#1b2a41' : '#ffffff';
      dot.textContent = String(c + 1);
      bar.appendChild(b);
      cur.swatches.push(b);
      updateSwatch(c);
    }
  }
  var RING_R = 25.5, RING_LEN = 2 * Math.PI * RING_R;
  function svgEl(tag, attrs) {
    var e = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.keys(attrs).forEach(function (k) { e.setAttribute(k, String(attrs[k])); });
    return e;
  }
  $('palette').addEventListener('click', function (e) {
    var b = e.target.closest('.swatch');
    if (!b || !cur) return;
    var c = Number(b.getAttribute('data-color'));
    if (c !== cur.selected) selectColor(c);
    // Tapping "12 left" also zooms to one of them, like the magnifier.
    if (e.target.closest('.left') && cur.colorDone[c] < cur.pic.colorTotal[c]) findOne();
  });

  function updateSwatch(c) {
    var total = cur.pic.colorTotal[c], done = cur.colorDone[c], b = cur.swatches[c];
    if (!b) return;
    var f = total ? Math.min(1, done / total) : 1, prog = b.prog;
    prog.style.display = f > 0 ? '' : 'none';
    prog.setAttribute('stroke-dasharray', f >= 1 ? RING_LEN + ' 0' : (f * RING_LEN).toFixed(2) + ' ' + RING_LEN.toFixed(2));
    b.classList.toggle('done', done >= total);
    var left = total - done;
    b.left.textContent = left > 0 ? left + ' left' : '';
    b.setAttribute('aria-label', 'Color ' + (c + 1) + (left > 0 ? ', ' + left + ' left' : ', done'));
  }

  function firstUnfinished(from) {
    var n = cur.pic.numbered;
    for (var i = 0; i < n; i++) {
      var c = (from + i) % n;
      if (cur.colorDone[c] < cur.pic.colorTotal[c]) return c;
    }
    return n ? 0 : -1;
  }

  function selectColor(c, quiet) {
    if (!cur) return;
    var old = cur.selected;
    cur.selected = c;
    cur.swatches.forEach(function (b, i) { b.classList.toggle('selected', i === c); });
    if (cur.swatches[c] && !quiet) cur.swatches[c].scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
    if (!cur.done) buildSelMask();
    if (quiet || cur.done) return;
    // Re-shade the old and new color's empty spaces (the selected color is highlighted).
    for (var r = 0; r < cur.pic.count; r++) {
      var rc = cur.pic.color[r];
      if ((rc === old || rc === c) && !cur.filled[r]) paintRegion(r);
    }
    requestDraw();
  }

  function pulseSwatch(c) {
    var b = cur && cur.swatches[c];
    if (!b) return;
    b.classList.remove('pulse');
    void b.offsetWidth;
    b.classList.add('pulse');
  }

  // ---------- Coloring in ----------

  function paintRegion(r) {
    var pic = cur.pic, c = pic.color[r];
    var v = cur.filled[r] ? cur.tables.full[c] : c === cur.selected ? HIGHLIGHT : cur.tables.hint[c];
    for (var k = pic.start[r], e = pic.start[r + 1]; k < e; k++) cur.px32[pic.pix[k]] = v;
    cur.dirty = true;
  }

  // Fill region r with color c. Returns true if it was filled.
  function fillRegion(r, c) {
    if (!cur || cur.done || r < 0 || cur.filled[r] || cur.pic.free[r] || cur.pic.color[r] !== c) return false;
    cur.filled[r] = 1;
    cur.filledCount++;
    cur.colorDone[c]++;
    paintRegion(r);
    updateSwatch(c);
    updateProgress();
    saveSoon();
    if (c === cur.selected) setMaskRegion(r, false);
    if (cur.filledCount >= cur.pic.workTotal) finishPicture();
    else if (cur.colorDone[c] >= cur.pic.colorTotal[c]) {
      // That color is finished: move on to the next one (after a drag ends).
      if (gesture.mode === 'paint') cur.pendingAdvance = true;
      else selectColor(firstUnfinished(c + 1));
    }
    requestDraw();
    return true;
  }

  // The percentage, and a bar under it for anyone who doesn't read percentages yet.
  // instant: jump straight there (opening a picture), instead of sliding.
  function updateProgress(instant) {
    if (!cur) return;
    var t = cur.pic.workTotal, f = cur.done ? 1 : t ? cur.filledCount / t : 1;
    $('paint-progress').textContent = cur.done ? 'Finished!' : Math.floor(f * 100) + '%';
    var bar = $('progress-bar'), fill = $('progress-fill');
    bar.classList.toggle('instant', !!instant);
    bar.classList.toggle('finished', cur.done);
    fill.style.width = (f * 100).toFixed(2) + '%';
    bar.setAttribute('aria-valuenow', String(Math.floor(f * 100)));
    if (instant) void fill.offsetWidth;  // apply the jump before sliding is turned back on
    bar.classList.remove('instant');
  }

  function finishPicture() {
    cur.done = true;
    saveNow();
    updateProgress();
    paintAll(cur.pic, cur.px32, cur.tables, 'all', -1);
    cur.dirty = true;
    animateView(fitTarget(), 450);
    setTimeout(function () { if (cur && cur.done) $('done').classList.remove('hidden'); }, 650);
  }
  $('done-stay').addEventListener('click', function () { $('done').classList.add('hidden'); });
  $('done-home').addEventListener('click', closePicture);

  // ---------- View (zoom and pan) ----------

  function resizeStage() {
    var r = stage.getBoundingClientRect();
    stageW = Math.max(1, r.width); stageH = Math.max(1, r.height);
    dpr = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = Math.round(stageW * dpr);
    canvas.height = Math.round(stageH * dpr);
    if (cur && cur.sharpCv) { cur.sharpCv.width = canvas.width; cur.sharpCv.height = canvas.height; cur.sharpKey = ''; }
  }
  function fitTarget() {
    var pic = cur.pic, pad = 14;
    var s = Math.min((stageW - pad * 2) / pic.w, (stageH - pad * 2) / pic.h);
    return { s: s, ox: (stageW - pic.w * s) / 2, oy: (stageH - pic.h * s) / 2 };
  }
  function fitView() { var t = fitTarget(); view.s = t.s; view.ox = t.ox; view.oy = t.oy; viewChanged(); }
  function minScale() { return fitTarget().s * 0.8; }
  function maxScale() {
    var fit = fitTarget().s;
    return cur.pic.kind === 'grid' ? Math.max(fit * 2, 64) : Math.max(fit * 14, 3);
  }
  // Keep at least part of the picture across the middle of the screen.
  function clampView() {
    var pw = cur.pic.w * view.s, ph = cur.pic.h * view.s;
    view.ox = Math.min(stageW * 0.5, Math.max(stageW * 0.5 - pw, view.ox));
    view.oy = Math.min(stageH * 0.5, Math.max(stageH * 0.5 - ph, view.oy));
  }
  // Zoom by factor k about screen point (x, y).
  function zoomAt(k, x, y) {
    var s = Math.max(minScale(), Math.min(maxScale(), view.s * k));
    view.ox = x - ((x - view.ox) * s) / view.s;
    view.oy = y - ((y - view.oy) * s) / view.s;
    view.s = s;
    clampView();
    viewChanged();
  }

  var anim = null;
  function animateView(target, ms) {
    // Move the picture point at the middle of the screen in a straight line while the
    // zoom changes smoothly. (Sliding the picture's corner in a straight line instead
    // swings the picture far off to one side when zooming a long way out.)
    var cx = stageW / 2, cy = stageH / 2, t0 = performance.now();
    var fromS = view.s, fromPx = (cx - view.ox) / view.s, fromPy = (cy - view.oy) / view.s;
    var toPx = (cx - target.ox) / target.s, toPy = (cy - target.oy) / target.s;
    anim = { cancel: false };
    var me = anim;
    (function step(now) {
      if (me.cancel || !cur) return;
      var t = Math.min(1, (now - t0) / ms), e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      view.s = fromS * Math.pow(target.s / fromS, e);
      view.ox = cx - (fromPx + (toPx - fromPx) * e) * view.s;
      view.oy = cy - (fromPy + (toPy - fromPy) * e) * view.s;
      if (t >= 1) { view.s = target.s; view.ox = target.ox; view.oy = target.oy; }
      viewChanged();
      if (t < 1) requestAnimationFrame(step);
    })(t0);
  }
  function stopAnim() { if (anim) anim.cancel = true; anim = null; }

  var sharpTimer = 0;
  function viewChanged() {
    requestDraw();
    if (cur && cur.sharpCv) {
      clearTimeout(sharpTimer);
      sharpTimer = setTimeout(renderSharp, 150);
    }
  }
  function viewKey() { return view.s.toFixed(5) + ',' + view.ox.toFixed(2) + ',' + view.oy.toFixed(2) + ',' + canvas.width + 'x' + canvas.height; }
  function needSharp() { return cur && cur.sharpCv && view.s * dpr > cur.lineScale * 1.05; }
  // Crisp outlines for the current view, drawn once the view stops moving.
  function renderSharp() {
    if (!needSharp()) return;
    var sc = cur.sharpCv;
    if (sc.width !== canvas.width || sc.height !== canvas.height) { sc.width = canvas.width; sc.height = canvas.height; }
    var sctx = sc.getContext('2d');
    sctx.setTransform(1, 0, 0, 1, 0, 0);
    sctx.clearRect(0, 0, sc.width, sc.height);
    sctx.setTransform(dpr * view.s, 0, 0, dpr * view.s, dpr * view.ox, dpr * view.oy);
    CBN.drawLines(sctx, cur.pic);
    cur.sharpKey = viewKey();
    requestDraw();
  }

  // ---------- Stripes on the spaces left in the selected color ----------
  // A mask of those spaces (one pixel per id-map pixel) is kept up to date as you color.
  // Each frame, stripes are drawn at screen size (so they look the same at any zoom) and
  // cut to the mask. They're inside the spaces, so they can't point at a neighbour.

  var STRIPE_PX = 9;     // stripe spacing, CSS px
  var MASK_ON = pack(255, 255, 255);

  function buildSelMask() {
    var pic = cur.pic;
    if (!cur.maskCv) {
      cur.maskCv = document.createElement('canvas');
      cur.maskCv.width = pic.w; cur.maskCv.height = pic.h;
      cur.maskCtx = cur.maskCv.getContext('2d');
      cur.maskImg = cur.maskCtx.createImageData(pic.w, pic.h);
      cur.mask32 = new Uint32Array(cur.maskImg.data.buffer);
    }
    cur.mask32.fill(0);
    for (var r = 0; r < pic.count; r++) {
      if (pic.color[r] === cur.selected && !cur.filled[r] && !pic.free[r]) setMaskRegion(r, true);
    }
    cur.maskDirty = true;
    cur.maskVersion = (cur.maskVersion || 0) + 1;
  }
  function setMaskRegion(r, on) {
    var pic = cur.pic, v = on ? MASK_ON : 0;
    for (var k = pic.start[r], e = pic.start[r + 1]; k < e; k++) cur.mask32[pic.pix[k]] = v;
    cur.maskDirty = true;
    cur.maskVersion = (cur.maskVersion || 0) + 1;
  }

  var stripeTile = null, stripeTileDpr = 0;
  function stripePattern(sctx) {
    if (!stripeTile || stripeTileDpr !== dpr) {
      var T = Math.max(4, Math.round(STRIPE_PX * dpr));
      stripeTile = document.createElement('canvas');
      stripeTile.width = T; stripeTile.height = T;
      var t = stripeTile.getContext('2d');
      t.strokeStyle = 'rgba(31, 95, 209, 0.45)';
      t.lineWidth = 2.4 * dpr;
      t.beginPath();
      for (var i = -1; i <= 1; i++) { t.moveTo(i * T, T); t.lineTo(i * T + T, 0); }
      t.stroke();
      stripeTileDpr = dpr;
    }
    return sctx.createPattern(stripeTile, 'repeat');
  }

  function drawStripes() {
    if (cur.pic.kind === 'grid') { drawGridStripes(); return; }
    if (cur.maskDirty) { cur.maskCtx.putImageData(cur.maskImg, 0, 0); cur.maskDirty = false; }
    if (!cur.stripeCv) cur.stripeCv = document.createElement('canvas');
    var sc = cur.stripeCv, key = viewKey() + '|' + cur.maskVersion;
    if (sc.width !== canvas.width || sc.height !== canvas.height) { sc.width = canvas.width; sc.height = canvas.height; cur.stripeKey = ''; }
    if (cur.stripeKey !== key) {
      var sctx = sc.getContext('2d'), k = dpr * view.s, T = Math.max(4, Math.round(STRIPE_PX * dpr));
      sctx.setTransform(1, 0, 0, 1, 0, 0);
      sctx.globalCompositeOperation = 'source-over';
      sctx.clearRect(0, 0, sc.width, sc.height);
      // Stripes fixed to the picture, so they move with it when you pan.
      var tx = ((dpr * view.ox) % T + T) % T, ty = ((dpr * view.oy) % T + T) % T;
      sctx.setTransform(1, 0, 0, 1, tx, ty);
      sctx.fillStyle = stripePattern(sctx);
      sctx.fillRect(-T, -T, sc.width + 2 * T, sc.height + 2 * T);
      // Keep them only on the spaces.
      sctx.globalCompositeOperation = 'destination-in';
      sctx.setTransform(k, 0, 0, k, dpr * view.ox, dpr * view.oy);
      sctx.imageSmoothingEnabled = cur.pic.kind !== 'grid';
      sctx.drawImage(cur.maskCv, 0, 0);
      sctx.globalCompositeOperation = 'source-over';
      cur.stripeKey = key;
    }
    // Screen-size layer, then back to picture coordinates for the outlines.
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(sc, 0, 0);
    ctx.setTransform(dpr * view.s, 0, 0, dpr * view.s, dpr * view.ox, dpr * view.oy);
  }

  // Pixel art: stripes clipped to the exact squares of the cells left in the selected
  // color, instead of a stretched mask image. Stretching a tiny image that far, Safari
  // could put it a fraction of a cell off (depending on where you'd panned), so the
  // stripes spilled into neighbouring cells.
  function drawGridStripes() {
    var pic = cur.pic, v = visibleCells(), s = view.s, T = Math.max(4, Math.round(STRIPE_PX * dpr));
    function X(x) { return Math.round((view.ox + x * s) * dpr); }
    function Y(y) { return Math.round((view.oy + y * s) * dpr); }
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.beginPath();
    var any = false;
    for (var y = v.y0; y < v.y1; y++) {
      // One rectangle per run of side-by-side cells.
      for (var x = v.x0; x < v.x1; x++) {
        if (!stripeCell(pic, pic.ids[y * pic.w + x])) continue;
        var x2 = x + 1;
        while (x2 < v.x1 && stripeCell(pic, pic.ids[y * pic.w + x2])) x2++;
        ctx.rect(X(x), Y(y), X(x2) - X(x), Y(y + 1) - Y(y));
        any = true;
        x = x2 - 1;
      }
    }
    if (any) {
      ctx.clip();
      // Stripes fixed to the picture, so they move with it when you pan.
      var tx = ((dpr * view.ox) % T + T) % T, ty = ((dpr * view.oy) % T + T) % T;
      ctx.setTransform(1, 0, 0, 1, tx, ty);
      ctx.fillStyle = stripePattern(ctx);
      ctx.fillRect(-tx, -ty, canvas.width + T, canvas.height + T);
    }
    ctx.restore();
  }
  function stripeCell(pic, r) {
    return r >= 0 && pic.color[r] === cur.selected && !cur.filled[r] && !pic.free[r];
  }

  // ---------- Drawing the screen ----------

  function requestDraw() {
    if (drawQueued) return;
    drawQueued = true;
    requestAnimationFrame(draw);
  }

  function draw() {
    drawQueued = false;
    if (!cur) return;
    var pic = cur.pic;
    if (cur.dirty) { cur.fillCtx.putImageData(cur.fillImg, 0, 0); cur.dirty = false; }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#f4f6fa';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    var s = view.s, k = dpr * s;
    // The page's shadow, then the picture.
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.shadowColor = 'rgba(20, 40, 80, 0.18)';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(view.ox, view.oy, pic.w * s, pic.h * s);
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.setTransform(k, 0, 0, k, dpr * view.ox, dpr * view.oy);
    ctx.imageSmoothingEnabled = pic.kind !== 'grid' && k < 4;
    ctx.drawImage(cur.fillCv, 0, 0);
    ctx.imageSmoothingEnabled = true;
    if (!cur.done && cur.maskCv) drawStripes();
    if (pic.kind === 'shapes') {
      if (needSharp() && cur.sharpKey === viewKey()) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(cur.sharpCv, 0, 0);
      } else {
        ctx.drawImage(cur.linesCv, 0, 0, cur.linesCv.width, cur.linesCv.height, 0, 0, pic.w, pic.h);
      }
    } else if (s >= 7 && !cur.done) {
      drawGridLines();
    }
    if (!cur.done) drawNumbers();
  }

  function visibleCells() {
    var s = view.s, pic = cur.pic;
    return {
      x0: Math.max(0, Math.floor(-view.ox / s)), y0: Math.max(0, Math.floor(-view.oy / s)),
      x1: Math.min(pic.w, Math.ceil((stageW - view.ox) / s)), y1: Math.min(pic.h, Math.ceil((stageH - view.oy) / s))
    };
  }

  function drawGridLines() {
    var v = visibleCells(), s = view.s, pic = cur.pic;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.beginPath();
    for (var x = v.x0; x <= v.x1; x++) {
      var X = Math.round((view.ox + x * s) * dpr) / dpr + 0.5 / dpr;
      ctx.moveTo(X, view.oy + v.y0 * s); ctx.lineTo(X, view.oy + v.y1 * s);
    }
    for (var y = v.y0; y <= v.y1; y++) {
      var Y = Math.round((view.oy + y * s) * dpr) / dpr + 0.5 / dpr;
      ctx.moveTo(view.ox + v.x0 * s, Y); ctx.lineTo(view.ox + v.x1 * s, Y);
    }
    ctx.lineWidth = 1 / dpr;
    ctx.strokeStyle = 'rgba(40, 55, 80, 0.22)';
    ctx.stroke();
    void pic;
  }

  function drawNumbers() {
    var pic = cur.pic, s = view.s;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    var lastFont = '', r, fs;
    function put(r, size) {
      var f = (pic.color[r] === cur.selected ? '800 ' : '600 ') + size + 'px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      if (f !== lastFont) { ctx.font = f; lastFont = f; }
      ctx.fillStyle = pic.color[r] === cur.selected ? '#13234d' : '#5b6478';
      ctx.fillText(String(pic.color[r] + 1), view.ox + pic.lx[r] * s, view.oy + pic.ly[r] * s + size * 0.04);
    }
    if (pic.kind === 'grid') {
      if (s < 11) return;
      fs = Math.round(Math.min(s * 0.52, 30));
      var v = visibleCells();
      for (var y = v.y0; y < v.y1; y++) for (var x = v.x0; x < v.x1; x++) {
        r = pic.ids[y * pic.w + x];
        if (r >= 0 && !cur.filled[r]) put(r, fs);
      }
      return;
    }
    var xMin = -view.ox / s, yMin = -view.oy / s, xMax = (stageW - view.ox) / s, yMax = (stageH - view.oy) / s;
    for (r = 0; r < pic.count; r++) {
      if (cur.filled[r]) continue;
      var room = pic.lr[r] * s;
      if (room < 6.5) continue;
      var lx = pic.lx[r], ly = pic.ly[r];
      if (lx < xMin || lx > xMax || ly < yMin || ly > yMax) continue;
      fs = Math.round(Math.min(room * (pic.color[r] >= 9 ? 0.9 : 1.1), 22));
      put(r, fs);
    }
  }

  // ---------- Touch: tap or drag to color, two fingers to move and zoom ----------

  var pointers = {};   // id -> { x, y }
  var gesture = { mode: 'none' };

  function local(e) {
    var r = stage.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  function regionAt(p) {
    var pic = cur.pic, x = Math.floor((p.x - view.ox) / view.s), y = Math.floor((p.y - view.oy) / view.s);
    if (x < 0 || y < 0 || x >= pic.w || y >= pic.h) return -1;
    return pic.ids[y * pic.w + x];
  }
  function countPointers() { return Object.keys(pointers).length; }
  function twoPointers() { var ks = Object.keys(pointers); return [pointers[ks[0]], pointers[ks[1]]]; }

  function startPinch() {
    var p = twoPointers();
    gesture = {
      mode: 'pinch',
      d0: Math.max(1, Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y)),
      m0: { x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2 },
      s0: view.s, ox0: view.ox, oy0: view.oy
    };
  }

  function paintAlong(a, b) {
    var steps = Math.min(400, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / Math.max(0.5, Math.min(view.s * 0.5, 4))));
    for (var i = 1; i <= steps; i++) {
      var t = i / steps;
      fillRegion(regionAt({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }), gesture.color);
    }
  }

  function tapAt(p) {
    var r = regionAt(p);
    if (r < 0 || cur.done) return;
    if (cur.filled[r]) return;
    var c = cur.pic.color[r];
    if (c !== cur.selected) {
      pulseSwatch(c);
      showHint('That space is number ' + (c + 1) + '.');
      return;
    }
    fillRegion(r, c);
  }

  canvas.addEventListener('pointerdown', function (e) {
    if (!cur) return;
    e.preventDefault();
    stopAnim();
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    var p = local(e);
    pointers[e.pointerId] = p;
    hideHint();
    if (e.pointerType === 'mouse' && (e.button === 1 || e.button === 2 || e.shiftKey)) {
      gesture = { mode: 'pan', last: p };
      return;
    }
    var n = countPointers();
    if (n === 1) {
      // Wait a moment: a second finger means zoom, not color.
      gesture = { mode: 'pending', start: p, t: e.timeStamp, color: cur.selected };
    } else if (n === 2) {
      if (gesture.mode === 'paint') finishPaintGesture();
      startPinch();
    }
  });

  canvas.addEventListener('pointermove', function (e) {
    if (!cur || !pointers[e.pointerId]) return;
    e.preventDefault();
    var p = local(e), prev = pointers[e.pointerId];
    pointers[e.pointerId] = p;
    if (gesture.mode === 'pending') {
      if (Math.hypot(p.x - gesture.start.x, p.y - gesture.start.y) > 8 || e.timeStamp - gesture.t > 120) {
        gesture.mode = 'paint';
        gesture.moved = false;
        fillRegion(regionAt(gesture.start), gesture.color);
        paintAlong(gesture.start, p);
        gesture.moved = true;
      }
    } else if (gesture.mode === 'paint') {
      paintAlong(prev, p);
    } else if (gesture.mode === 'pinch' && countPointers() >= 2) {
      var q = twoPointers();
      var d = Math.max(1, Math.hypot(q[0].x - q[1].x, q[0].y - q[1].y));
      var m = { x: (q[0].x + q[1].x) / 2, y: (q[0].y + q[1].y) / 2 };
      var s = Math.max(minScale(), Math.min(maxScale(), gesture.s0 * (d / gesture.d0)));
      view.ox = m.x - ((gesture.m0.x - gesture.ox0) * s) / gesture.s0;
      view.oy = m.y - ((gesture.m0.y - gesture.oy0) * s) / gesture.s0;
      view.s = s;
      clampView();
      viewChanged();
    } else if (gesture.mode === 'pan') {
      view.ox += p.x - gesture.last.x;
      view.oy += p.y - gesture.last.y;
      gesture.last = p;
      clampView();
      viewChanged();
    }
  });

  function finishPaintGesture() {
    if (cur && cur.pendingAdvance) {
      cur.pendingAdvance = false;
      if (!cur.done) selectColor(firstUnfinished(cur.selected + 1));
    }
  }

  function pointerEnd(e) {
    if (!pointers[e.pointerId]) return;
    delete pointers[e.pointerId];
    if (!cur) { gesture = { mode: 'none' }; return; }
    var n = countPointers();
    if (gesture.mode === 'pending' && n === 0 && e.type === 'pointerup') {
      tapAt(gesture.start);
      gesture = { mode: 'none' };
    } else if (gesture.mode === 'paint' && n === 0) {
      gesture = { mode: 'none' };
      finishPaintGesture();
    } else if (gesture.mode === 'pinch' && n === 1) {
      // One finger left after zooming: it only moves the picture until lifted.
      var ks = Object.keys(pointers);
      gesture = { mode: 'pan', last: pointers[ks[0]] };
    } else if (n === 0) {
      gesture = { mode: 'none' };
    }
  }
  canvas.addEventListener('pointerup', pointerEnd);
  canvas.addEventListener('pointercancel', pointerEnd);
  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  // Mouse wheel / trackpad zoom (on a computer).
  canvas.addEventListener('wheel', function (e) {
    if (!cur) return;
    e.preventDefault();
    stopAnim();
    var p = local(e);
    if (e.ctrlKey || Math.abs(e.deltaY) >= Math.abs(e.deltaX)) zoomAt(Math.exp(-e.deltaY * 0.0025), p.x, p.y);
  }, { passive: false });

  // ---------- Buttons ----------

  // Zoom to the nearest empty space of the selected color.
  $('btn-find').addEventListener('click', findOne);
  function findOne() {
    if (!cur || cur.done) return;
    var pic = cur.pic, c = cur.selected;
    if (c < 0 || cur.colorDone[c] >= pic.colorTotal[c]) { c = firstUnfinished(0); selectColor(c); }
    var cx = (stageW / 2 - view.ox) / view.s, cy = (stageH / 2 - view.oy) / view.s, best = -1, bestD = Infinity;
    for (var r = 0; r < pic.count; r++) {
      if (cur.filled[r] || pic.free[r] || pic.color[r] !== c) continue;
      var d = Math.hypot(pic.lx[r] - cx, pic.ly[r] - cy);
      if (d < bestD) { bestD = d; best = r; }
    }
    if (best < 0) return;
    var want = pic.kind === 'grid' ? 26 : 16 / Math.max(0.5, pic.lr[best]);
    var s = Math.max(minScale(), Math.min(maxScale(), Math.max(view.s, want)));
    animateView({ s: s, ox: stageW / 2 - pic.lx[best] * s, oy: stageH / 2 - pic.ly[best] * s }, 380);
  }
  $('btn-fit').addEventListener('click', function () { if (cur) animateView(fitTarget(), 320); });
  $('btn-back').addEventListener('click', closePicture);

  // The picture menu: from ••• while coloring, or a long press on a tile at home.
  var menuId = null;
  function openMenu(id) {
    menuId = id;
    var info = parseId(id), prog = progressOf(id), open = cur && cur.id === id;
    $('menu-title').textContent = !info ? '' : pictureName(id) + (info.px ? '' : ' · ' + DETAIL_NAMES[info.detail]);
    $('menu-restart').disabled = !(open ? cur.filledCount > 0 || cur.done : prog);
    $('menu-delete').classList.toggle('hidden', !isMine(id));
    $('menu-rename').classList.toggle('hidden', !isMine(id));
    $('menu').classList.remove('hidden');
  }
  // Rename one of your generated pictures. Left empty, it goes back to its kind ("Mandala").
  var renameId = null;
  $('menu-rename').addEventListener('click', function () {
    $('menu').classList.add('hidden');
    renameId = menuId;
    $('rename-input').value = givenName(renameId);
    $('rename').classList.remove('hidden');
    try { $('rename-input').focus(); } catch (e) { /* ignore */ }
  });
  function closeRename() { $('rename').classList.add('hidden'); renameId = null; try { $('rename-input').blur(); } catch (e) { /* ignore */ } }
  function saveRename() {
    var id = renameId;
    if (!id) return;
    store('n.' + id, cleanName($('rename-input').value) || null);
    closeRename();
    updateTile(id);
    if (cur && cur.id === id) $('paint-name').textContent = pictureName(id);
  }
  $('rename-cancel').addEventListener('click', closeRename);
  $('rename-ok').addEventListener('click', saveRename);
  $('rename-input').addEventListener('keydown', function (e) { if (e.key === 'Enter') saveRename(); });
  $('btn-menu').addEventListener('click', function () { if (cur) openMenu(cur.id); });
  $('menu-cancel').addEventListener('click', function () { $('menu').classList.add('hidden'); });
  $('menu-restart').addEventListener('click', function () {
    $('menu').classList.add('hidden');
    var id = menuId;
    confirmAsk('Restart picture?', 'All the coloring in this picture will be cleared.', 'Restart', function () {
      store('p.' + id, null);
      if (!cur || cur.id !== id) { updateTile(id); return; }
      cur.filled = CBN.emptyFilled(cur.pic);
      cur.colorDone.fill(0);
      cur.filledCount = 0;
      cur.done = false;
      clearTimeout(cur.saveTimer);
      for (var c = 0; c < cur.pic.numbered; c++) updateSwatch(c);
      selectColor(firstUnfinished(0), true);
      paintAll(cur.pic, cur.px32, cur.tables, cur.filled, cur.selected);
      cur.dirty = true;
      updateProgress();
      fitView();
    });
  });
  $('menu-delete').addEventListener('click', function () {
    $('menu').classList.add('hidden');
    var id = menuId;
    confirmAsk('Delete picture?', 'It will be removed from your pictures.', 'Delete', function () {
      var info = parseId(id);
      if (cur && cur.id === id) {
        clearTimeout(cur.saveTimer);
        cur = null;
        showScreen('home');
      }
      store('p.' + id, null);
      store('c.' + id, null);
      store('n.' + id, null);
      if (info && mine[info.gen]) {
        mine[info.gen] = mine[info.gen].filter(function (x) { return x !== id; });
        store('mine', mine);
      }
      var b = tiles[id], row = b && b.parentNode;
      if (row) row.removeChild(b);
      delete tiles[id];
      var sec = info && sectionOf(info.gen);  // generated sections are keyed by generator
      if (row && sec) placeDivider(row, sec);
    });
  });

  var confirmAction = null;
  function confirmAsk(title, text, okLabel, action) {
    $('confirm-title').textContent = title;
    $('confirm-text').textContent = text;
    $('confirm-ok').textContent = okLabel;
    confirmAction = action;
    $('confirm').classList.remove('hidden');
  }
  $('confirm-cancel').addEventListener('click', function () { $('confirm').classList.add('hidden'); confirmAction = null; });
  $('confirm-ok').addEventListener('click', function () {
    $('confirm').classList.add('hidden');
    var a = confirmAction;
    confirmAction = null;
    if (a) a();
  });

  // Tapping outside a dialog (on the dimmed backdrop) is the same as Cancel.
  var BACKDROP_CLOSE = {
    menu: function () { $('menu').classList.add('hidden'); },
    gen: closeGenerate,
    pick: function () { closePicker(null); },
    rename: function () { closeRename(); },
    confirm: function () { $('confirm').classList.add('hidden'); confirmAction = null; },
    done: function () { $('done').classList.add('hidden'); }
  };
  Object.keys(BACKDROP_CLOSE).forEach(function (id) {
    var m = $(id), downOnBackdrop = false;
    // Only when the tap both starts and ends on the backdrop (not a drag out of the box).
    m.addEventListener('pointerdown', function (e) { downOnBackdrop = e.target === m; });
    m.addEventListener('click', function (e) {
      if (e.target === m && downOnBackdrop) BACKDROP_CLOSE[id]();
      downOnBackdrop = false;
    });
  });

  var hintTimer = 0;
  function showHint(text) {
    var h = $('hint');
    h.textContent = text;
    h.classList.remove('hidden');
    clearTimeout(hintTimer);
    hintTimer = setTimeout(hideHint, 2600);
  }
  function hideHint() { $('hint').classList.add('hidden'); }

  // ---------- Start up ----------

  window.addEventListener('resize', function () {
    if (!cur) return;
    var wasFit = Math.abs(view.s - fitTarget().s) < 1e-6;
    resizeStage();
    if (wasFit) fitView(); else { clampView(); viewChanged(); }
  });
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden' && cur) saveNow();
  });
  window.addEventListener('pagehide', function () { if (cur) saveNow(); });
  // Block the page's own pinch-zoom on iOS (the picture has its own).
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); });

  // For tools/test_app.js only: a look at the internals.
  if (window.CBN_TEST_HOOK) window.CBN_TEST_HOOK({ cur: function () { return cur; }, view: view });

  // Not used any more: Generate New's remembered choices.
  store('settings', null);
  // Thumbnails used to be saved; they're drawn from the progress now.
  try {
    for (var i = localStorage.length - 1; i >= 0; i--) {
      var k = localStorage.key(i);
      if (k && k.indexOf(KEY + 't.') === 0) localStorage.removeItem(k);
    }
  } catch (e) { /* storage unavailable */ }

  $('version').textContent = 'v' + APP_VERSION;
  renderHome();
  showScreen('home');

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
          keys.forEach(function (k) { if (k.indexOf('cbn-') === 0) caches.delete(k); });
        }).catch(function () {});
      }
    } else {
      navigator.serviceWorker.register('sw.js').catch(function () { /* offline support unavailable */ });
    }
  }
})();
