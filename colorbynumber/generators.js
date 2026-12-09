/*
 * Picture generators for the generated sections. Each generator takes (seed, detail)
 * (detail 0 = Simple, 1 = Medium, 2 = Detailed) and returns a picture description
 * for the engine: { kind: 'shapes', ... } for CBN.fromShapes or { kind: 'grid', ... }
 * for CBN.fromGrid. The same seed and detail always give the same picture.
 * Needs engine.js (CBN) loaded first.
 */
(function (root) {
  'use strict';
  var CBN = typeof module !== 'undefined' && module.exports ? require('./engine.js') : root.CBN;
  var PI = Math.PI, TAU = 2 * Math.PI;

  // ---------- Helpers ----------

  function pick(R, arr) { return arr[Math.floor(R() * arr.length)]; }
  function range(R, a, b) { return a + (b - a) * R(); }
  function shuffle(R, arr) {
    arr = arr.slice();
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(R() * (i + 1)), t = arr[i];
      arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }
  function shape(rings, color) { return { rings: Array.isArray(rings[0]) ? rings : [rings], color: color }; }

  function circle(cx, cy, r, n) {
    n = n || Math.max(16, Math.min(160, Math.ceil(r * 0.9)));
    var pts = [];
    for (var i = 0; i < n; i++) {
      var a = (i / n) * TAU;
      pts.push(cx + r * Math.cos(a), cy + r * Math.sin(a));
    }
    return pts;
  }
  // A closed outline given as radius as a function of angle.
  function radial(cx, cy, rOf, n) {
    var pts = [];
    for (var i = 0; i < n; i++) {
      var a = (i / n) * TAU, r = rOf(a);
      pts.push(cx + r * Math.cos(a), cy + r * Math.sin(a));
    }
    return pts;
  }
  // A petal-like shape in polar coordinates around (cx, cy): from radius r0 out to r1
  // along angle a, half as wide as hw (radians) times prof(t) at fraction t of the way.
  function petal(cx, cy, r0, r1, a, hw, prof, steps) {
    steps = steps || 24;
    var side = [], i, t, rr, w;
    for (i = 0; i <= steps; i++) {
      t = i / steps;
      side.push([r0 + (r1 - r0) * t, hw * prof(t)]);
    }
    var pts = [];
    for (i = 0; i <= steps; i++) {
      rr = side[i][0]; w = side[i][1];
      pts.push(cx + rr * Math.cos(a + w), cy + rr * Math.sin(a + w));
    }
    for (i = steps; i >= 0; i--) {
      rr = side[i][0]; w = side[i][1];
      if (w === 0 && (i === 0 || i === steps)) continue; // tip already there
      pts.push(cx + rr * Math.cos(a - w), cy + rr * Math.sin(a - w));
    }
    return pts;
  }
  var PROFILES = {
    pointed: function (t) { return Math.sin(PI * t); },
    oval: function (t) { return Math.sqrt(Math.max(0, 1 - (2 * t - 1) * (2 * t - 1))); },
    tear: function (t) {
      return t < 0.4 ? Math.sqrt(Math.max(0, 1 - Math.pow((0.4 - t) / 0.4, 2))) : Math.pow((1 - t) / 0.6, 1.2);
    },
    drop: function (t) { // pointed at the centre, round at the outside
      return t > 0.6 ? Math.sqrt(Math.max(0, 1 - Math.pow((t - 0.6) / 0.4, 2))) : Math.pow(t / 0.6, 1.2);
    },
    arch: function (t) { return t < 0.6 ? 1 : Math.sqrt(Math.max(0, 1 - Math.pow((t - 0.6) / 0.4, 2))); },
    spike: function (t) { return 1 - t; },
    bulb: function (t) { return Math.pow(Math.sin(PI * Math.pow(t, 0.8)), 0.7) * (1 - 0.4 * t); }
  };

  function polyArea(p) {
    var a = 0, n = p.length >> 1;
    for (var i = 0; i < n; i++) {
      var j = (i + 1) % n;
      a += p[2 * i] * p[2 * j + 1] - p[2 * j] * p[2 * i + 1];
    }
    return a / 2;
  }
  function polyCentroid(p) {
    var a = 0, cx = 0, cy = 0, n = p.length >> 1;
    for (var i = 0; i < n; i++) {
      var j = (i + 1) % n, cr = p[2 * i] * p[2 * j + 1] - p[2 * j] * p[2 * i + 1];
      a += cr; cx += (p[2 * i] + p[2 * j]) * cr; cy += (p[2 * i + 1] + p[2 * j + 1]) * cr;
    }
    return a ? [cx / (3 * a), cy / (3 * a)] : [p[0], p[1]];
  }

  // Shortest distance from (x, y) to a polygon's outline.
  function distToPoly(x, y, p) {
    var best = Infinity, n = p.length >> 1;
    for (var i = 0; i < n; i++) {
      var j = (i + 1) % n, ax = p[2 * i], ay = p[2 * i + 1], bx = p[2 * j], by = p[2 * j + 1];
      var dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy;
      var t = L ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L)) : 0;
      var ex = ax + t * dx - x, ey = ay + t * dy - y, d = ex * ex + ey * ey;
      if (d < best) best = d;
    }
    return Math.sqrt(best);
  }
  // Is polygon a inside polygon b, at least margin from its outline?
  function insideWith(a, b, margin) {
    for (var i = 0; i < a.length; i += 2) {
      if (!pointInPoly(a[i], a[i + 1], b) || distToPoly(a[i], a[i + 1], b) < margin) return false;
    }
    return true;
  }
  // Is polygon a outside polygon b, at least margin from its outline (and b not inside a)?
  function apartWith(a, b, margin) {
    for (var i = 0; i < a.length; i += 2) {
      if (pointInPoly(a[i], a[i + 1], b) || distToPoly(a[i], a[i + 1], b) < margin) return false;
    }
    return !pointInPoly(b[0], b[1], a);
  }
  // Clip a polygon to a convex outline.
  function clipConvex(pts, outline) {
    var n = outline.length >> 1, c = polyCentroid(outline), tags = [];
    for (var k = 0; k < pts.length / 2; k++) tags.push(0);
    var cur = { pts: pts, tags: tags };
    for (var i = 0; i < n && cur.pts.length; i++) {
      var j = (i + 1) % n, ax = outline[2 * i], ay = outline[2 * i + 1];
      var nx = outline[2 * j + 1] - ay, ny = -(outline[2 * j] - ax);
      if ((c[0] - ax) * nx + (c[1] - ay) * ny > 0) { nx = -nx; ny = -ny; }
      cur = clipHalf(cur.pts, cur.tags, ax, ay, nx, ny, 0);
    }
    return cur.pts;
  }

  // Clip a convex-or-not polygon (flat points, with a tag per edge) to the half-plane
  // (p - m) . nrm <= 0. Edges made along the cut get tag cutTag.
  function clipHalf(pts, tags, mx, my, nx, ny, cutTag) {
    var out = [], otags = [], n = pts.length >> 1;
    for (var i = 0; i < n; i++) {
      var j = (i + 1) % n;
      var px = pts[2 * i], py = pts[2 * i + 1], qx = pts[2 * j], qy = pts[2 * j + 1];
      var dp = (px - mx) * nx + (py - my) * ny, dq = (qx - mx) * nx + (qy - my) * ny;
      if (dp <= 0) {
        out.push(px, py); otags.push(tags[i]);
        if (dq > 0) {
          var t = dp / (dp - dq);
          out.push(px + (qx - px) * t, py + (qy - py) * t); otags.push(cutTag);
        }
      } else if (dq <= 0) {
        var t2 = dp / (dp - dq);
        out.push(px + (qx - px) * t2, py + (qy - py) * t2); otags.push(tags[i]);
      }
    }
    return { pts: out, tags: otags };
  }

  // Voronoi cells of sites inside a convex outline. Returns [{ pts, nb: [site indices] }].
  function voronoi(sites, outline) {
    var n = sites.length, cells = [];
    var baseTags = [];
    for (var k = 0; k < outline.length / 2; k++) baseTags.push(-1);
    for (var i = 0; i < n; i++) {
      var sx = sites[i][0], sy = sites[i][1];
      var order = [];
      for (var j = 0; j < n; j++) if (j !== i) order.push([j, (sites[j][0] - sx) * (sites[j][0] - sx) + (sites[j][1] - sy) * (sites[j][1] - sy)]);
      order.sort(function (a, b) { return a[1] - b[1]; });
      var c = { pts: outline.slice(), tags: baseTags.slice() };
      for (var o = 0; o < order.length && c.pts.length; o++) {
        // Stop once no vertex is far enough away for the remaining sites to matter.
        var far = 0;
        for (var v = 0; v < c.pts.length; v += 2) {
          var dd = (c.pts[v] - sx) * (c.pts[v] - sx) + (c.pts[v + 1] - sy) * (c.pts[v + 1] - sy);
          if (dd > far) far = dd;
        }
        if (order[o][1] > 4 * far) break;
        var s = sites[order[o][0]];
        c = clipHalf(c.pts, c.tags, (sx + s[0]) / 2, (sy + s[1]) / 2, s[0] - sx, s[1] - sy, order[o][0]);
      }
      var nb = [];
      c.tags.forEach(function (t) { if (t >= 0 && nb.indexOf(t) < 0) nb.push(t); });
      cells.push({ pts: c.pts, nb: nb });
    }
    return cells;
  }

  // Random points inside a polygon, spread out by a few rounds of Lloyd relaxation.
  function spreadSites(R, outline, n, rounds, inside) {
    var xs = [], ys = [];
    for (var i = 0; i < outline.length; i += 2) { xs.push(outline[i]); ys.push(outline[i + 1]); }
    var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs);
    var y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    var sites = [];
    while (sites.length < n) {
      var p = [range(R, x0, x1), range(R, y0, y1)];
      if (inside(p[0], p[1])) sites.push(p);
    }
    for (var r = 0; r < rounds; r++) {
      sites = voronoi(sites, outline).map(function (c, k) {
        return c.pts.length >= 6 ? polyCentroid(c.pts) : sites[k];
      });
    }
    return sites;
  }

  function pointInPoly(x, y, p) {
    var inside = false, n = p.length >> 1;
    for (var i = 0, j = n - 1; i < n; j = i++) {
      var xi = p[2 * i], yi = p[2 * i + 1], xj = p[2 * j], yj = p[2 * j + 1];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }

  // Give each cell a color: the wanted one if no neighbour has it yet, else the
  // nearest choice in the palette order that no neighbour has.
  function colorCells(cells, want, k) {
    var col = new Array(cells.length).fill(-1);
    for (var i = 0; i < cells.length; i++) {
      var taken = {};
      cells[i].nb.forEach(function (j) { if (col[j] >= 0) taken[col[j]] = 1; });
      var w = want(i), c = w;
      for (var step = 0; step < k; step++) {
        var tryA = (w + step) % k, tryB = (w - step + k * 2) % k;
        if (!taken[tryA]) { c = tryA; break; }
        if (!taken[tryB]) { c = tryB; break; }
      }
      col[i] = c;
    }
    return col;
  }

  // ---------- Stained glass ----------

  var GLASS_PALETTES = [
    ['#1b3a6b', '#2f6db5', '#5fa8d3', '#a8dadc', '#f2c14e', '#f78154', '#b33f62', '#5d2e8c'],
    ['#0b6e4f', '#4caf50', '#a7d676', '#f1e3a0', '#e9a23b', '#d1495b', '#3d405b', '#81b1d4'],
    ['#ffbe0b', '#fb5607', '#ff006e', '#8338ec', '#3a86ff', '#06d6a0', '#0b4f6c', '#fff3b0'],
    ['#264653', '#2a9d8f', '#8ab17d', '#e9c46a', '#f4a261', '#e76f51', '#b5838d', '#6d597a'],
    ['#7b2cbf', '#c77dff', '#e0aaff', '#3c096c', '#ffd166', '#ef476f', '#118ab2', '#06d6a0'],
    ['#9b2226', '#ae2012', '#ca6702', '#ee9b00', '#e9d8a6', '#94d2bd', '#0a9396', '#005f73']
  ];

  function windowOutline(kind, W, H) {
    var pts = [], i, n = 48, m = 18;
    if (kind === 'round') return circle(W / 2, H / 2, W / 2 - m, 120);
    if (kind === 'arch') {
      var r = W / 2 - m, cy = m + r;
      pts.push(m, H - m, W - m, H - m);
      for (i = 0; i <= n; i++) {
        var a = (i / n) * PI;
        pts.push(W / 2 + r * Math.cos(a), cy - r * Math.sin(a));
      }
      return pts;
    }
    // Pointed (Gothic) arch: each side is an arc of a circle centred across the window.
    var half = W / 2 - m, rad = half * 1.6;
    var tip = Math.acos((rad - half) / rad), baseY = m + rad * Math.sin(tip);
    pts.push(m, H - m, W - m, H - m);
    for (i = 0; i <= n; i++) { // right side, from the bottom of the arc up to the tip
      var a1 = (i / n) * tip;
      pts.push(W - m - rad + rad * Math.cos(a1), baseY - rad * Math.sin(a1));
    }
    for (i = n - 1; i >= 0; i--) { // left side, from the tip down
      var a2 = PI - (i / n) * tip;
      pts.push(m + rad + rad * Math.cos(a2), baseY - rad * Math.sin(a2));
    }
    return pts;
  }
  // Rings of wedges spreading from a centre: the middle of a round window, or the
  // bottom of an arched one, like a sunrise.
  function sunburst(R, pal, kind, W, H, outline, detail) {
    var K = pal.length, shapes = [];
    var ox = W / 2, oy = kind === 'round' ? H / 2 : H - 18;
    var reach = 0;
    for (var i = 0; i < outline.length; i += 2) reach = Math.max(reach, Math.hypot(outline[i] - ox, outline[i + 1] - oy));
    var rings = [3, 4, 6][detail];
    var r0 = reach * (kind === 'round' ? 0.16 : 0.2);
    var radii = [r0];
    for (var k = 1; k <= rings; k++) radii.push(r0 + (reach - r0) * Math.pow(k / rings, 0.85) * range(R, 0.97, 1.03));
    radii[rings] = reach + 10;
    var full = kind === 'round';
    var a0 = full ? 0 : PI, span = full ? TAU : PI;
    var base = (full ? 8 : 5) + detail * 2, shift = Math.floor(R() * K);
    var sun = (shift + 4) % K;
    shapes.push(shape(clipConvex(circle(ox, oy, r0, 90), outline), sun));
    var prevCount = 0;
    for (k = 1; k <= rings; k++) {
      var cnt = base + Math.round((k - 1) * base * range(R, 0.6, 0.9));
      if (cnt === prevCount) cnt++;
      prevCount = cnt;
      if (full && cnt % 2) cnt++;
      var off = R() * (span / cnt), ra = radii[k - 1], rb = radii[k];
      var c1 = (shift + k * 2) % K, c2 = (c1 + 1 + Math.floor(R() * (K - 2))) % K;
      if (c1 === sun) c1 = (c1 + 3) % K;
      if (c2 === sun || c2 === c1) c2 = (c1 + 5) % K;
      for (var j = 0; j < cnt; j++) {
        var b0 = a0 + off + (j / cnt) * span, b1 = a0 + off + ((j + 1) / cnt) * span;
        if (!full && j === cnt - 1) b1 = a0 + span; // half fan: stop at the bottom edge
        if (!full && j === 0) b0 = a0;
        var pts = [], steps = Math.max(3, Math.ceil((b1 - b0) * rb / 10));
        for (var t = 0; t <= steps; t++) { var aa = b0 + (b1 - b0) * t / steps; pts.push(ox + ra * Math.cos(aa), oy + ra * Math.sin(aa)); }
        for (t = steps; t >= 0; t--) { var ab = b0 + (b1 - b0) * t / steps; pts.push(ox + rb * Math.cos(ab), oy + rb * Math.sin(ab)); }
        var clipped = clipConvex(pts, outline);
        if (clipped.length >= 6 && Math.abs(polyArea(clipped)) > 50) shapes.push(shape(clipped, j % 2 ? c2 : c1));
      }
    }
    return { kind: 'shapes', width: W, height: H, palette: pal, shapes: shapes, line: 7, lineColor: '#26262e' };
  }

  function stainedGlass(seed, detail) {
    var R = CBN.rng(seed * 7919 + 1);
    var pal = shuffle(R, pick(R, GLASS_PALETTES));
    var K = pal.length;
    var kind = pick(R, ['arch', 'gothic', 'round', 'arch']);
    var W = 800, H = kind === 'round' ? 800 : 1000;
    var outline = windowOutline(kind, W, H);
    var layout = pick(R, ['shards', 'medallion', 'rays']);
    var n = [28, 55, 100][detail];
    var cx = W / 2, cy = kind === 'round' ? H / 2 : H * 0.45;
    var sites;
    if (layout === 'rays') return sunburst(R, pal, kind, W, H, outline, detail);
    sites = spreadSites(R, outline, n, 2, function (x, y) { return pointInPoly(x, y, outline); });
    var cells = voronoi(sites, outline).filter(function (c) { return c.pts.length >= 6; });
    // Colors follow a smooth pattern (distance from the centre, or height), with some jumble.
    var bandBy = pick(R, ['radius', 'height', 'angle']);
    var bands = 3 + Math.floor(R() * 3), shift = Math.floor(R() * K);
    var maxDist = Math.hypot(W, H) / 2;
    var cols = colorCells(cells, function (i) {
      var c = polyCentroid(cells[i].pts), t;
      if (bandBy === 'radius') t = Math.hypot(c[0] - cx, c[1] - cy) / maxDist;
      else if (bandBy === 'height') t = c[1] / H;
      else t = (Math.atan2(c[1] - cy, c[0] - cx) + PI) / TAU;
      var b = Math.min(bands - 1, Math.floor(t * bands * (bandBy === 'angle' ? 1 : 1.3)));
      return (shift + b * 2 + (R() < 0.3 ? 1 : 0)) % K;
    }, K);
    var shapes = cells.map(function (c, i) { return shape(c.pts, cols[i]); });

    if (layout === 'medallion') {
      // A round medallion on top: a ring of segments, petals, and a centre.
      var mr = W * range(R, 0.22, 0.3), mcx = W / 2, mcy = kind === 'round' ? H / 2 : H * 0.42;
      var seg = [6, 8, 12][detail] + (R() < 0.5 ? 0 : 2);
      var ringW = mr * 0.22, c1 = Math.floor(R() * K), c2 = (c1 + 3) % K, c3 = (c1 + 5) % K, c4 = (c1 + 2) % K;
      for (var s = 0; s < seg; s++) {
        var a0 = (s / seg) * TAU, a1 = ((s + 1) / seg) * TAU, pts = [];
        for (var t = 0; t <= 8; t++) { var aa = a0 + (a1 - a0) * t / 8; pts.push(mcx + mr * Math.cos(aa), mcy + mr * Math.sin(aa)); }
        for (t = 8; t >= 0; t--) { var ab = a0 + (a1 - a0) * t / 8; pts.push(mcx + (mr - ringW) * Math.cos(ab), mcy + (mr - ringW) * Math.sin(ab)); }
        shapes.push(shape(pts, s % 2 ? c1 : c4));
      }
      shapes.push(shape(circle(mcx, mcy, mr - ringW), c2));
      var pn = [5, 6, 8][detail];
      var prof = PROFILES[pick(R, ['pointed', 'tear', 'oval'])];
      for (s = 0; s < pn; s++) shapes.push(shape(petal(mcx, mcy, (mr - ringW) * 0.22, (mr - ringW) * 0.92, (s / pn) * TAU - PI / 2, PI / pn * 0.85, prof), c3));
      shapes.push(shape(circle(mcx, mcy, (mr - ringW) * 0.28), c1));
    }
    return {
      kind: 'shapes', width: W, height: H, palette: pal, shapes: shapes,
      line: 7, lineColor: '#26262e'
    };
  }

  // ---------- Mandalas ----------

  var MANDALA_PALETTES = [
    ['#355070', '#6d597a', '#b56576', '#e56b6f', '#eaac8b', '#f6d6ad', '#88b7b5', '#2f4858'],
    ['#03045e', '#0077b6', '#00b4d8', '#90e0ef', '#caf0f8', '#ffb703', '#fb8500', '#e63946'],
    ['#2d6a4f', '#52b788', '#b7e4c7', '#fefae0', '#dda15e', '#bc6c25', '#9d0208', '#6a040f'],
    ['#5f0f40', '#9a031e', '#fb8b24', '#e36414', '#0f4c5c', '#f2e8cf', '#a7c957', '#386641'],
    ['#22223b', '#4a4e69', '#9a8c98', '#c9ada7', '#f2e9e4', '#e0afa0', '#bc4749', '#f4d35e'],
    ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93', '#f7ede2', '#ff924c', '#52a675'],
    ['#10002b', '#3c096c', '#7b2cbf', '#c77dff', '#e0aaff', '#ffd6a5', '#ff8fa3', '#48cae4']
  ];

  function mandala(seed, detail) {
    var R = CBN.rng(seed * 104729 + 3);
    var pal = shuffle(R, pick(R, MANDALA_PALETTES)), K = pal.length;
    var C = 500, shapes = [];
    var n = pick(R, [[4, 6, 8], [4, 6, 8], [4, 6, 8]][detail]);
    var motifW = [190, 130, 95][detail]; // rough width of one motif around its ring
    var lotus = R() < 0.5;
    var centerR = lotus ? range(R, 140, 190) : range(R, 60, 95);
    var bandW = [140, 115, 95][detail] * range(R, 0.9, 1.1);
    var rings = Math.max(2, Math.round((485 - centerR) / bandW));
    var r = 485, band = (r - centerR) / rings, prevBand = -1;
    function other() {
      var avoid = Array.prototype.slice.call(arguments), c;
      do { c = Math.floor(R() * K); } while (avoid.indexOf(c) >= 0);
      return c;
    }
    var motifs = Object.keys(PROFILES);
    var GAP = 14; // narrowest space allowed between two shapes
    // Widest half-angle (up to want) for m petals that keeps neighbours GAP apart,
    // or exactly touching for shapes with a full-width base.
    function fitHw(r0, r1, prof, m, want) {
      if (prof(0) > 0.9) return Math.min(want, PI / m) >= (PI / m) * 0.8 ? PI / m : want * 0.75;
      var lim = want;
      for (var t = 0; t <= 1; t += 0.02) {
        var p = prof(t), rr = r0 + (r1 - r0) * t;
        if (p > 0.02) lim = Math.min(lim, (PI / m - GAP / (2 * rr)) / p);
      }
      return lim;
    }
    for (var k = 0; k < rings; k++) {
      var r0 = k === rings - 1 ? centerR : r - band * range(R, 0.85, 1.15);
      var bw = r - r0;
      var bandColor = other(prevBand);
      var m = n * Math.max(1, Math.round((PI * (r + r0)) / (motifW * n)));
      var off = (k % 2) * (PI / m) - PI / 2;
      var edge = k === 0 ? pick(R, ['scallop', 'circle', 'scallop', 'zigzag']) : pick(R, ['circle', 'scallop', 'zigzag', 'circle']);
      var bump = Math.min(bw * 0.2, 26);
      var outer;
      if (edge === 'scallop') outer = radial(C, C, function (a) { return r - bump + bump * Math.abs(Math.cos(((a - off) * m) / 2)); }, m * 24);
      else if (edge === 'zigzag') outer = radial(C, C, function (a) { var f = ((((a - off) * m) / TAU) % 1 + 1) % 1; return r - bump * 2 * Math.abs(f - 0.5); }, m * 2);
      else outer = circle(C, C, r, 180);
      shapes.push(shape(outer, bandColor));
      var inner = edge === 'circle' ? r : r - bump;
      var motifColor = other(bandColor);
      var gap = Math.max(10, bw * 0.06);
      var mr0 = r0 + gap, mr1 = inner - gap;
      if (mr1 - mr0 < 24) { prevBand = bandColor; r = r0; continue; }
      // Try the motifs in a random order (then fewer repeats) until one is wide enough.
      var prof = null, hw = 0, tries = shuffle(R, motifs);
      for (var mm = 0; mm < 2 && !prof; mm++) {
        if (mm === 1) { if (m <= n) break; m = Math.max(n, m / 2); off = (k % 2) * (PI / m) - PI / 2; }
        for (var ti = 0; ti < tries.length; ti++) {
          var h = fitHw(mr0, mr1, PROFILES[tries[ti]], m, (PI / m) * range(R, 0.6, 0.95));
          if (h >= (PI / m) * 0.4) { prof = PROFILES[tries[ti]]; hw = h; break; }
        }
      }
      if (!prof) { prevBand = bandColor; r = r0; continue; }
      var petals = [], obstacles = [];
      for (var i = 0; i < m; i++) {
        petals.push(petal(C, C, mr0, mr1, off + (i / m) * TAU, hw, prof, 28));
        shapes.push(shape(petals[i], motifColor));
      }
      obstacles.push(petals[0], petals[1 % m]);
      if (R() < 0.5) {
        // Smaller motifs in between, reaching in from the outer edge.
        var secColor = other(bandColor, motifColor), sp = PROFILES[pick(R, ['pointed', 'drop', 'spike', 'oval'])];
        var secDone = false;
        for (var depth = 0.55; depth >= 0.25 && !secDone; depth -= 0.1) {
          var s0 = mr1 - (mr1 - mr0) * depth;
          for (var sf = 0.8; sf >= 0.3; sf -= 0.1) {
            var shw = (PI / m) * sf, sec = petal(C, C, s0, mr1, off + (0.5 / m) * TAU, shw, sp, 20);
            if (apartWith(sec, petals[0], GAP) && apartWith(sec, petals[1 % m], GAP)) {
              for (i = 0; i < m; i++) shapes.push(shape(petal(C, C, s0, mr1, off + ((i + 0.5) / m) * TAU, shw, sp, 20), secColor));
              obstacles.push(sec);
              secDone = true;
              break;
            }
          }
        }
      }
      if (bw > 60 && R() < 0.65) {
        // A smaller motif nested inside each one, if it fits with room to spare.
        var nestColor = other(motifColor, bandColor), np = PROFILES[pick(R, motifs)];
        var nr0 = mr0 + (mr1 - mr0) * 0.18, nr1 = mr1 - (mr1 - mr0) * 0.25;
        for (var f = 0.6; f >= 0.25; f -= 0.07) {
          var test = petal(C, C, nr0, nr1, off, hw * f, np, 22);
          if (insideWith(test, petals[0], GAP)) {
            for (i = 0; i < m; i++) shapes.push(shape(petal(C, C, nr0, nr1, off + (i / m) * TAU, hw * f, np, 22), nestColor));
            break;
          }
        }
      }
      if (R() < 0.6) {
        // Dots between the motifs, if they fit clear of everything.
        var dotColor = other(bandColor, motifColor);
        for (var dr = Math.min(bw * 0.14, 20); dr >= 7; dr -= 2) {
          var placed = false;
          for (var rd = inner - GAP - dr; rd >= r0 + GAP + dr; rd -= 6) {
            var ad = off + (0.5 / m) * TAU, dot = circle(C + rd * Math.cos(ad), C + rd * Math.sin(ad), dr, 20);
            var annulus = circle(C, C, inner, 180);
            if (insideWith(dot, annulus, GAP) && obstacles.every(function (o) { return apartWith(dot, o, GAP); }) &&
                Math.hypot(C - (C + rd * Math.cos(ad)), C - (C + rd * Math.sin(ad))) - dr - r0 >= GAP) {
              for (i = 0; i < m; i++) {
                var ai = off + ((i + 0.5) / m) * TAU;
                shapes.push(shape(circle(C + rd * Math.cos(ai), C + rd * Math.sin(ai), dr, 20), dotColor));
              }
              placed = true;
              break;
            }
          }
          if (placed) break;
        }
      }
      prevBand = bandColor;
      r = r0;
    }
    var cc = other(prevBand), pc = other(cc, prevBand);
    shapes.push(shape(circle(C, C, centerR, 120), cc));
    if (lotus) {
      // Layers of petals, each layer smaller and turned half a step, then a centre.
      var layers = detail === 0 ? 2 : 3, lc = prevBand, lm = n === 4 ? 8 : n;
      var hub = centerR * 0.24, layerSpecs = [];
      for (var L = 0; L < layers; L++) {
        var lr1 = centerR - GAP - L * ((centerR - hub) * 0.8 / layers), lr0 = hub * 0.6;
        var lp = PROFILES[pick(R, ['pointed', 'drop', 'tear', 'oval'])];
        var lhw = fitHw(lr0, lr1, lp, lm, (PI / lm) * 0.95);
        if (lhw < (PI / lm) * 0.3) lhw = fitHw(lr0, lr1, PROFILES.drop, lm, (PI / lm) * 0.95);
        var lcol = other(lc, cc);
        var loff = -PI / 2 + (L % 2) * (PI / lm);
        var first = null;
        layerSpecs.push({ r0: lr0, r1: lr1, hw: lhw, prof: lp, off: loff });
        for (var q = 0; q < lm; q++) {
          var pp = petal(C, C, lr0, lr1, loff + (q / lm) * TAU, lhw, lp, 24);
          if (!first) first = pp;
          shapes.push(shape(pp, lcol));
        }
        if (L === 0 && detail > 0) {
          var vc = other(lcol, cc);
          for (var f2 = 0.5; f2 >= 0.25; f2 -= 0.08) {
            var vt = petal(C, C, lr0 + (lr1 - lr0) * 0.55, lr1 - (lr1 - lr0) * 0.12, loff, lhw * f2, PROFILES.pointed, 16);
            if (insideWith(vt, first, GAP)) {
              for (q = 0; q < lm; q++) shapes.push(shape(petal(C, C, lr0 + (lr1 - lr0) * 0.55, lr1 - (lr1 - lr0) * 0.12, loff + (q / lm) * TAU, lhw * f2, PROFILES.pointed, 16), vc));
              break;
            }
          }
        }
        lc = lcol;
      }
      // Grow the centre disc over any place where the layers' edges come closer than GAP.
      var SAMPLES = 1440, owner = new Int16Array(SAMPLES);
      for (var rr = centerR * 0.7; rr > hub; rr -= 2) {
        owner.fill(-1);
        layerSpecs.forEach(function (ls, li) {
          if (rr < ls.r0 || rr > ls.r1) return;
          var w = ls.hw * ls.prof((rr - ls.r0) / (ls.r1 - ls.r0));
          for (var qq = 0; qq < lm; qq++) {
            var c0 = ls.off + (qq / lm) * TAU;
            var i0 = Math.round(((c0 - w) / TAU) * SAMPLES), i1 = Math.round(((c0 + w) / TAU) * SAMPLES);
            for (var ii = i0; ii < i1; ii++) owner[((ii % SAMPLES) + SAMPLES) % SAMPLES] = li * 100 + qq;
          }
        });
        var start = 0;
        while (start < SAMPLES && owner[start] === owner[0]) start++;
        if (start >= SAMPLES) continue;
        var bad = false, run = 0;
        for (var st = 0; st <= SAMPLES; st++) {
          var o = owner[(start + st) % SAMPLES], prevO = owner[(start + st - 1 + SAMPLES) % SAMPLES];
          if (st > 0 && o !== prevO) {
            if ((run / SAMPLES) * TAU * rr < GAP) { bad = true; break; }
            run = 0;
          }
          run++;
        }
        if (bad) { hub = rr + 4; break; }
      }
      shapes.push(shape(circle(C, C, hub, 60), other(lc)));
    } else {
      // A small flower.
      var cn = n === 4 ? 8 : n;
      var chw = fitHw(centerR * 0.36, centerR - GAP, PROFILES.pointed, cn, (PI / cn) * 0.8);
      for (var j = 0; j < cn; j++) shapes.push(shape(petal(C, C, centerR * 0.36, centerR - GAP, (j / cn) * TAU - PI / 2, chw, PROFILES.pointed, 16), pc));
      shapes.push(shape(circle(C, C, centerR * 0.36 - GAP, 40), other(pc)));
    }
    return { kind: 'shapes', width: 1000, height: 1000, palette: pal, shapes: shapes, line: 2.5, lineColor: '#3a3f4b' };
  }

  // ---------- Flowers ----------
  // Geometric flowers made of overlapping outlines: every outline stays visible, and each
  // piece is colored by how many shapes cover it and how far it is from the middle.

  var FLOWER_PALETTES = [
    ['#ff6b6b', '#ffd93d', '#6bcb77', '#4d96ff', '#ffb4b4', '#2f5d50', '#fff6e0', '#c27ba0', '#a5d8ff'],
    ['#e63946', '#f1faee', '#a8dadc', '#457b9d', '#1d3557', '#f4a261', '#90be6d', '#ffcad4', '#6a994e'],
    ['#ff8fab', '#fb6f92', '#ffe5ec', '#c9e4de', '#3a5a40', '#a3b18a', '#ffd166', '#7b2cbf', '#e0aaff'],
    ['#f94144', '#f3722c', '#f9c74f', '#90be6d', '#43aa8b', '#577590', '#fefae0', '#9d4edd', '#277da1'],
    ['#264653', '#2a9d8f', '#e9c46a', '#f4a261', '#e76f51', '#fefae0', '#8ab17d', '#b56576', '#a8dadc'],
    ['#5f0f40', '#9a031e', '#fb8b24', '#e36414', '#0f4c5c', '#fde4cf', '#ffcfd2', '#98f5e1', '#cfbaf0']
  ];

  // A regular polygon with p corners, radius r, turned by a.
  function polygon(cx, cy, r, p, a) {
    var pts = [];
    for (var i = 0; i < p; i++) {
      var t = a + (i / p) * TAU;
      pts.push(cx + r * Math.cos(t), cy + r * Math.sin(t));
    }
    return pts;
  }

  function flowers(seed, detail) {
    var R = CBN.rng(seed * 15485863 + 5);
    var pal = shuffle(R, pick(R, FLOWER_PALETTES)), C = 500, shapes = [], K = pal.length;
    var style = pick(R, ['life', 'rosette', 'rosette', 'petals', 'petals', 'stars']);
    var outerR, i, ang;
    function ring(r, n) { shapes.push(shape(circle(C, C, r, n || 200), 0)); }

    if (style === 'life') {
      // Circles on a hexagonal lattice, each passing through its neighbours' centres.
      var k = [1, pick(R, [1, 2]), 2][detail], rho = 470 / (k + 1);
      for (var q = -k; q <= k; q++) for (var r = -k; r <= k; r++) {
        var s = -q - r;
        if (Math.max(Math.abs(q), Math.abs(r), Math.abs(s)) > k) continue;
        shapes.push(shape(circle(C + rho * (q + r / 2), C + rho * (r * Math.sqrt(3) / 2), rho, 120), 0));
      }
      outerR = rho * (k + 1);
      ring(outerR);
      if (detail === 2 || (k === 1 && R() < 0.5)) ring(rho * k * (k === 1 ? 0.9 : 1));
      if (k === 1 && detail > 0) ring(rho * 0.5, 90);
    } else if (style === 'rosette') {
      // Rings of circles that all pass near the centre, like a spirograph.
      var m = pick(R, [[6, 8], [8, 10, 12], [12, 16]][detail]);
      var a = range(R, 120, 170), pull = pick(R, [1, 1, range(R, 0.7, 0.9)]);
      for (i = 0; i < m; i++) {
        ang = (i / m) * TAU;
        shapes.push(shape(circle(C + a * pull * Math.cos(ang), C + a * pull * Math.sin(ang), a, 120), 0));
      }
      var reach = a * (1 + pull);
      if (detail > 0) {
        var b = range(R, 0.45, 0.6) * a, d = reach + b * range(R, 0.0, 0.5);
        for (i = 0; i < m; i++) {
          ang = ((i + 0.5) / m) * TAU;
          shapes.push(shape(circle(C + d * Math.cos(ang), C + d * Math.sin(ang), b, 90), 0));
        }
        reach = Math.max(reach, d + b);
      }
      outerR = Math.min(480, reach + range(R, 15, 40));
      ring(outerR);
      if (detail === 2) ring(a * range(R, 0.35, 0.5), 90);
    } else if (style === 'petals') {
      // Layers of wide petals, each layer turned half a step, overlapping their neighbours.
      var layers = [2, pick(R, [2, 3]), 3][detail], n = pick(R, [[5, 6], [6, 8], [8, 10]][detail]);
      var prof = pick(R, [PROFILES.oval, PROFILES.pointed, PROFILES.drop, PROFILES.bulb]);
      var spread = range(R, 1.25, 1.6), r1 = 470, core = 470 * range(R, 0.12, 0.18);
      for (var L = 0; L < layers; L++) {
        var rr1 = r1 * (1 - L * (0.8 / (layers + 0.6))), turn = (L % 2) * (PI / n);
        for (i = 0; i < n; i++) {
          shapes.push(shape(petal(C, C, core, rr1, turn + (i / n) * TAU, (PI / n) * spread, prof, 36), 0));
        }
      }
      ring(core, 80);
      if (detail === 2) ring(470 * 0.62);
      outerR = 470;
    } else {
      // Turned squares or triangles inside circles: a pointed star flower.
      var p = pick(R, [3, 4, 4]), copies = [2, 2, 3][detail];
      if (p === 3 && detail === 2) copies = 4;
      var big = 450;
      for (i = 0; i < copies; i++) shapes.push(shape(polygon(C, C, big, p, -PI / 2 + (i / copies) * (TAU / p)), 0));
      var inner = big * Math.cos(PI / p);
      ring(inner * range(R, 0.84, 0.9));
      if (detail > 0) {
        var small = inner * range(R, 0.55, 0.7);
        for (i = 0; i < copies; i++) shapes.push(shape(polygon(C, C, small, p, -PI / 2 + PI / p + (i / copies) * (TAU / p)), 0));
        ring(small * Math.cos(PI / p) * range(R, 0.6, 0.95), 120);
      } else ring(inner * 0.45, 120);
      ring(470);
      outerR = 470;
    }
    var scale = 470 / outerR;
    shapes.forEach(function (sh) {
      sh.rings = sh.rings.map(function (ring) { return ring.map(function (v) { return C + (v - C) * scale; }); });
    });
    // Neighbouring pieces differ by one in count or in band, so give each step its own color.
    var bands = pick(R, [2, 3, 4]), shift = Math.floor(R() * K), bmul = pick(R, [1, 2]);
    return {
      kind: 'shapes', width: 1000, height: 1000, palette: pal, shapes: shapes, mode: 'overlap',
      line: 2.5, lineColor: '#3a3f4b',
      colorOf: function (info) {
        var band = Math.min(bands - 1, Math.floor((Math.hypot(info.x - C, info.y - C) / 470) * bands));
        return (shift + info.count * (bands === 4 && bmul === 2 ? 3 : bands) + band * bmul) % K;
      }
    };
  }

  // ---------- Quilts ----------

  var QUILT_PALETTES = [
    ['#f4f1de', '#e07a5f', '#3d405b', '#81b29a', '#f2cc8f', '#9c6644', '#6d9dc5'],
    ['#fffcf2', '#d62828', '#003049', '#f77f00', '#fcbf49', '#669bbc', '#8d99ae'],
    ['#fefae0', '#bc6c25', '#606c38', '#283618', '#dda15e', '#e9c46a', '#b5838d'],
    ['#ffffff', '#ff99c8', '#a9def9', '#d0f4de', '#fcf6bd', '#e4c1f9', '#6c757d'],
    ['#f8f9fa', '#264653', '#2a9d8f', '#e9c46a', '#f4a261', '#e76f51', '#8ab17d']
  ];

  // Block patterns on a unit square: lists of [polygon, role]. Role 0 is the light
  // background, 1 the main color, 2 the accent, 3 a second color.
  function sq(x0, y0, x1, y1) { return [x0, y0, x1, y0, x1, y1, x0, y1]; }
  function hst(x0, y0, s, dir, ra, rb) { // a square split corner to corner
    var A = [x0, y0], B = [x0 + s, y0], Cc = [x0 + s, y0 + s], D = [x0, y0 + s];
    var t = dir % 2 === 0 ? [[A, B, Cc], [A, Cc, D]] : [[A, B, D], [B, Cc, D]];
    if (dir >= 2) t.reverse();
    return [[[].concat.apply([], t[0]), ra], [[].concat.apply([], t[1]), rb]];
  }
  function qst(x0, y0, s, roles) { // a square split into four triangles: top, right, bottom, left
    var m = [x0 + s / 2, y0 + s / 2], A = [x0, y0], B = [x0 + s, y0], Cc = [x0 + s, y0 + s], D = [x0, y0 + s];
    return [[A, B], [B, Cc], [Cc, D], [D, A]].map(function (e, i) { return [[].concat(e[0], e[1], m), roles[i]]; });
  }
  var BLOCKS = {
    ninePatch: function () {
      var out = [];
      for (var y = 0; y < 3; y++) for (var x = 0; x < 3; x++) out.push([sq(x / 3, y / 3, (x + 1) / 3, (y + 1) / 3), x === 1 && y === 1 ? 2 : (x + y) % 2 ? 0 : 1]);
      return out;
    },
    pinwheel: function () {
      return [].concat(hst(0, 0, 0.5, 1, 1, 0), hst(0.5, 0, 0.5, 0, 0, 1), hst(0, 0.5, 0.5, 0, 1, 0), hst(0.5, 0.5, 0.5, 1, 0, 1));
    },
    ohioStar: function () {
      var t = 1 / 3, out = [];
      [[0, 0], [2, 0], [0, 2], [2, 2]].forEach(function (p) { out.push([sq(p[0] * t, p[1] * t, (p[0] + 1) * t, (p[1] + 1) * t), 0]); });
      out.push([sq(t, t, 2 * t, 2 * t), 2]);
      out = out.concat(qst(t, 0, t, [0, 1, 3, 1]), qst(2 * t, t, t, [1, 0, 1, 3]), qst(t, 2 * t, t, [3, 1, 0, 1]), qst(0, t, t, [1, 3, 1, 0]));
      return out;
    },
    sawtooth: function () {
      var q = 0.25, out = [];
      [[0, 0], [3, 0], [0, 3], [3, 3]].forEach(function (p) { out.push([sq(p[0] * q, p[1] * q, (p[0] + 1) * q, (p[1] + 1) * q), 0]); });
      out.push([sq(q, q, 3 * q, 3 * q), 2]);
      // Flying geese on each side: a background triangle with star points either side.
      function geese(ax, ay, bx, by, tx, ty) { // base a-b on the outer edge, tip t inwards
        return [[[ax, ay, bx, by, tx, ty], 0]];
      }
      out.push([[q, 0, 2 * q, 0, 2 * q, q], 1], [[2 * q, 0, 3 * q, 0, 2 * q, q], 1], [[q, 0, 2 * q, q, q, q], 0], [[3 * q, 0, 3 * q, q, 2 * q, q], 0]);
      out.push([[q, 1, 2 * q, 1, 2 * q, 3 * q], 1], [[2 * q, 1, 3 * q, 1, 2 * q, 3 * q], 1], [[q, 1, q, 3 * q, 2 * q, 3 * q], 0], [[3 * q, 1, 3 * q, 3 * q, 2 * q, 3 * q], 0]);
      out.push([[0, q, 0, 2 * q, q, 2 * q], 1], [[0, 2 * q, 0, 3 * q, q, 2 * q], 1], [[0, q, q, q, q, 2 * q], 0], [[0, 3 * q, q, 3 * q, q, 2 * q], 0]);
      out.push([[1, q, 1, 2 * q, 3 * q, 2 * q], 1], [[1, 2 * q, 1, 3 * q, 3 * q, 2 * q], 1], [[1, q, 3 * q, q, 3 * q, 2 * q], 0], [[1, 3 * q, 3 * q, 3 * q, 3 * q, 2 * q], 0]);
      void geese;
      return out;
    },
    logCabin: function () {
      // Strips round a centre square: light on two sides, dark on the other two.
      var out = [[sq(0.4, 0.4, 0.6, 0.6), 2]], x0 = 0.4, y0 = 0.4, x1 = 0.6, y1 = 0.6, w = 0.1, k = 0;
      while (x0 > 0.001) {
        out.push([sq(x0 - w, y0, x0, y1), k % 2 ? 1 : 0]);       // left (light)
        out.push([sq(x0 - w, y0 - w, x1, y0), k % 2 ? 1 : 0]);   // top (light)
        out.push([sq(x1, y0 - w, x1 + w, y1), k % 2 ? 0 : 1]);   // right (dark)
        out.push([sq(x0 - w, y1, x1 + w, y1 + w), k % 2 ? 0 : 1]); // bottom (dark)
        x0 -= w; y0 -= w; x1 += w; y1 += w; k++;
      }
      return out.map(function (p) { return [p[0], p[1] === 0 ? 0 : (p[1] === 1 ? 1 : 2)]; });
    },
    churnDash: function () {
      var t = 1 / 3, out = [];
      out = out.concat(hst(0, 0, t, 0, 0, 1), hst(2 * t, 0, t, 1, 0, 1), hst(0, 2 * t, t, 1, 1, 0), hst(2 * t, 2 * t, t, 0, 1, 0));
      out.push([sq(t, 0, 2 * t, t / 2), 0], [sq(t, t / 2, 2 * t, t), 1]);
      out.push([sq(t, 2 * t, 2 * t, 2.5 * t), 1], [sq(t, 2.5 * t, 2 * t, 1), 0]);
      out.push([sq(0, t, t / 2, 2 * t), 0], [sq(t / 2, t, t, 2 * t), 1]);
      out.push([sq(2 * t, t, 2.5 * t, 2 * t), 1], [sq(2.5 * t, t, 1, 2 * t), 0]);
      out.push([sq(t, t, 2 * t, 2 * t), 2]);
      return out;
    },
    brokenDishes: function () {
      return [].concat(hst(0, 0, 0.5, 0, 1, 0), hst(0.5, 0, 0.5, 1, 0, 3), hst(0, 0.5, 0.5, 1, 3, 0), hst(0.5, 0.5, 0.5, 0, 0, 1));
    }
  };

  function quilt(seed, detail) {
    var R = CBN.rng(seed * 32452843 + 7);
    var pal = pick(R, QUILT_PALETTES), K = pal.length;
    var names = Object.keys(BLOCKS);
    var main = pick(R, names), alt = R() < 0.35 ? pick(R, names) : main;
    var B = [2, 3, 4][detail] + (detail === 2 && R() < 0.4 ? 1 : 0);
    var sash = R() < 0.5, border = 40, sw = sash ? 22 : 0;
    var size = 1000, inner = size - 2 * border, bs = (inner - sw * (B + 1)) / B;
    var shapes = [];
    // Background colors: role 0 stays the light one; the others are drawn from the rest.
    var light = 0, others = shuffle(R, pal.map(function (_, i) { return i; }).slice(1));
    var scrappy = R() < 0.4;
    shapes.push(shape(sq(0, 0, size, size), others[3 % others.length]));
    if (sash) shapes.push(shape(sq(border, border, size - border, size - border), others[4 % others.length]));
    for (var by = 0; by < B; by++) for (var bx = 0; bx < B; bx++) {
      var which = (bx + by) % 2 ? alt : main;
      var x0 = border + sw + bx * (bs + sw), y0 = border + sw + by * (bs + sw);
      var rot = which === 'logCabin' ? (bx % 2) + (by % 2) * 2 : 0; // barn-raising style turns
      var roles = scrappy ? [light, others[(bx + by * 2) % 3], others[3 + ((bx + by) % 2)] || others[0], others[(bx * 2 + by + 1) % 3]]
                          : [light, others[0], others[1], others[2]];
      if (which !== main && !scrappy) roles = [light, others[1], others[0], others[2]];
      BLOCKS[which]().forEach(function (piece) {
        var pts = piece[0].slice();
        for (var i = 0; i < pts.length; i += 2) {
          var u = pts[i], v = pts[i + 1];
          for (var r = 0; r < rot; r++) { var t = u; u = 1 - v; v = t; }
          pts[i] = x0 + u * bs; pts[i + 1] = y0 + v * bs;
        }
        shapes.push(shape(pts, roles[piece[1]]));
      });
    }
    if (sash && R() < 0.7) {
      // Little squares where the sashing strips cross.
      var cs = others[2];
      for (var j = 0; j <= B; j++) for (var i2 = 0; i2 <= B; i2++) {
        var cx = border + i2 * (bs + sw), cy = border + j * (bs + sw);
        shapes.push(shape(sq(cx, cy, cx + sw, cy + sw), cs));
      }
    }
    void K;
    return { kind: 'shapes', width: size, height: size, palette: pal, shapes: shapes, line: 2.5, lineColor: '#4a4e5a' };
  }

  // ---------- Low-poly landscapes ----------

  var SCENES = [
    { name: 'day', sky: ['#8ecae6', '#a9d6ec', '#c6e6f3'], sun: '#ffd166', far: ['#6c8ead', '#7d9bb8'], near: ['#4a6f8a', '#5b7f99'], hill: ['#6a994e', '#7cab5c', '#5a8442'], ground: ['#a7c957', '#93b748'], water: ['#219ebc', '#3aafc9'], tree: ['#2d6a4f', '#1b4332'], snow: '#ffffff' },
    { name: 'sunset', sky: ['#ff9e7d', '#ffb88c', '#ffd6a5'], sun: '#ffe66d', far: ['#9b5f7a', '#aa6d86'], near: ['#6d4c74', '#7c5a82'], hill: ['#4a3f5c', '#574a69', '#3c3350'], ground: ['#2e2a40', '#383350'], water: ['#e07a5f', '#f08a6c'], tree: ['#1f1b2e', '#2a2540'], snow: '#ffd6e0' },
    { name: 'dusk', sky: ['#3d5a99', '#5b74b0', '#8a9cd0'], sun: '#fdf0d5', far: ['#7d86b8', '#8f98c7'], near: ['#55608f', '#646fa0'], hill: ['#3f6b6b', '#4c7a78', '#365e5e'], ground: ['#5a8a6a', '#4e7c5e'], water: ['#6c8fd0', '#7fa0dc'], tree: ['#1f4a3f', '#2c5e50'], snow: '#e8ecf8' },
    { name: 'autumn', sky: ['#cfe8ef', '#e0f0f3', '#f1f7f8'], sun: '#ffd166', far: ['#8d99ae', '#9ba7bb'], near: ['#6b705c', '#7a7f6b'], hill: ['#bc6c25', '#dda15e', '#a35d1f'], ground: ['#e9c46a', '#d4b05a'], water: ['#457b9d', '#5a8fb0'], tree: ['#9d0208', '#d00000'], snow: '#ffffff' }
  ];

  function lowPoly(seed, detail) {
    var R = CBN.rng(seed * 49979687 + 11);
    var sc = pick(R, SCENES), W = 1000, H = 800;
    var palette = [];
    function c(hex) { var i = palette.indexOf(hex); if (i < 0) { palette.push(hex); i = palette.length - 1; } return i; }
    var cols = [6, 9, 12][detail], dx = W / cols;
    // Layer boundaries (top to bottom), as heights at each column line.
    function ridge(base, amp, peaks) {
      var ph = R() * TAU, ys = [];
      for (var i = 0; i <= cols; i++) {
        var x = i / cols, y = base;
        for (var k = 0; k < peaks.length; k++) y -= amp * peaks[k][1] * Math.max(0, 1 - Math.abs(x - peaks[k][0]) / peaks[k][2]);
        ys.push(y + Math.sin(x * 7 + ph) * amp * 0.06);
      }
      return ys;
    }
    function peaksList(n) { var p = []; for (var i = 0; i < n; i++) p.push([range(R, 0.05, 0.95), range(R, 0.5, 1), range(R, 0.18, 0.35)]); return p; }
    var hasWater = R() < 0.45, i;
    var lines = [
      ridge(H * 0.5, H * 0.32, peaksList(2 + detail)),   // far mountains
      ridge(H * 0.6, H * 0.24, peaksList(2 + detail)),   // near mountains
      ridge(H * 0.72, H * 0.06, peaksList(2)),           // hills
      ridge(H * 0.84, H * 0.02, peaksList(1))            // foreground
    ];
    for (i = 0; i <= cols; i++) lines[0][i] = Math.max(lines[0][i], H * 0.14);
    for (var L = 1; L < lines.length; L++) for (i = 0; i <= cols; i++) lines[L][i] = Math.max(lines[L][i], lines[L - 1][i] + 40);
    var bandsFill = [sc.sky, sc.far, sc.near, sc.hill, hasWater ? sc.water : sc.ground];
    // Points down each column line: the boundaries plus a few in between.
    var per = [1, 2, 2][detail];
    var colsPts = [];
    for (i = 0; i <= cols; i++) {
      var x = i * dx + (i > 0 && i < cols ? range(R, -dx * 0.15, dx * 0.15) : 0);
      var jit = i > 0 && i < cols ? dx * 0.28 : 0;
      var bounds = [0].concat(lines.map(function (l) { return l[i]; }), [H]);
      var bandPts = [];
      for (var b = 0; b < bounds.length - 1; b++) {
        var y0 = bounds[b], y1 = bounds[b + 1], pts = [[x, y0]];
        var nIn = b === 0 ? [1, 1, 2][detail] : Math.max(0, Math.round(per * (y1 - y0) / (H * 0.18)));
        for (var k = 1; k <= nIn; k++) pts.push([x + range(R, -jit, jit), y0 + (y1 - y0) * (k + range(R, -0.2, 0.2)) / (nIn + 1)]);
        pts.push([x, y1]);
        bandPts.push(pts);
      }
      colsPts.push(bandPts);
    }
    var shapes = [];
    // Light falls from one side: faces on that side of a peak are lighter.
    var lightLeft = R() < 0.5;
    for (i = 0; i < cols; i++) {
      for (b = 0; b < bandsFill.length; b++) {
        var A = colsPts[i][b], Bp = colsPts[i + 1][b], fill = bandsFill[b];
        var ia = 0, ib = 0;
        while (ia < A.length - 1 || ib < Bp.length - 1) {
          var tri;
          var advA = ib >= Bp.length - 1 || (ia < A.length - 1 && A[ia + 1][1] <= Bp[ib + 1][1]);
          if (advA) { tri = [A[ia], A[ia + 1], Bp[ib]]; ia++; } else { tri = [A[ia], Bp[ib + 1], Bp[ib]]; ib++; }
          var cy = (tri[0][1] + tri[1][1] + tri[2][1]) / 3, ci;
          if (b === 0) ci = Math.min(fill.length - 1, Math.floor((cy / (lines[0][i] + 1)) * fill.length * 0.999 + range(R, -0.4, 0.4)));
          else if (b === 1 || b === 2) {
            var slope = (lines[b - 1][i + 1] - lines[b - 1][i]) * (lightLeft ? 1 : -1);
            ci = slope > 0 ? 0 : 1;
            if (R() < 0.15) ci = 1 - ci;
          } else ci = Math.floor(R() * fill.length);
          ci = Math.max(0, Math.min(fill.length - 1, ci));
          shapes.push(shape([tri[0][0], tri[0][1], tri[1][0], tri[1][1], tri[2][0], tri[2][1]], c(fill[ci])));
        }
      }
    }
    // Snow caps on the tallest far peaks.
    if (sc.name !== 'sunset' && R() < 0.7) {
      // nothing extra: the light far faces read as snow on night/day scenes
    }
    // Sun or moon, as a low-poly disc.
    var sunX = range(R, 120, 880), sunY = range(R, 90, Math.min(220, Math.min.apply(null, lines[0]) - 60));
    if (sunY > 60) shapes.push(shape(circle(sunX, sunY, [70, 60, 55][detail], 9), c(sc.sun)));
    // Pine trees on the hills and foreground, spaced apart: tiers stacked without
    // overlapping, each split into a lit and a shaded half.
    var nt = [2, 3, 5][detail], trees = [];
    for (var t = 0; t < 60 && trees.length < nt; t++) {
      var tx = range(R, 60, 940), col = Math.min(cols - 1, Math.floor(tx / dx));
      if (!trees.every(function (o) { return Math.abs(o - tx) > 110; })) continue;
      var front = !hasWater && R() < 0.5;
      var groundY = front ? lines[3][col] + range(R, 40, 90) : (lines[2][col] + lines[3][col]) / 2 + 10;
      var th = range(R, 110, 150) * (front ? 1.15 : 0.85), tw = th * 0.5;
      if (groundY - th < 20 || groundY > H - 10) continue;
      trees.push(tx);
      var trunkTop = groundY - th * 0.18;
      shapes.push(shape([tx - tw * 0.1, groundY, tx + tw * 0.1, groundY, tx + tw * 0.1, trunkTop, tx - tw * 0.1, trunkTop], c('#5c4033')));
      var tiers = 3, tierH = (th * 0.82) / tiers;
      for (var lvl = 0; lvl < tiers; lvl++) {
        var yb = trunkTop - lvl * tierH, yt = yb - tierH, wb = tw * (1 - lvl * 0.28) / 2, wt = lvl === tiers - 1 ? 0 : tw * (1 - (lvl + 1) * 0.28) / 2 * 0.45;
        var dark = lightLeft ? 1 : 0;
        shapes.push(shape([tx - wb, yb, tx, yb, tx, yt, tx - wt, yt].slice(0, wt ? 8 : 6), c(sc.tree[dark])));
        shapes.push(shape([tx, yb, tx + wb, yb, tx + wt, yt, tx, yt].filter(function (_, q) { return wt || q < 4 || q > 5; }), c(sc.tree[1 - dark])));
      }
    }
    return { kind: 'shapes', width: W, height: H, palette: palette, shapes: shapes, line: 2, lineColor: '#3a3f4b' };
  }

  // ---------- Pixel creatures ----------

  function hsl(h, s, l) {
    h = ((h % 360) + 360) % 360; s /= 100; l /= 100;
    var k = function (n) { return (n + h / 30) % 12; }, a = s * Math.min(l, 1 - l);
    var f = function (n) { return l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))); };
    var hex = function (x) { return ('0' + Math.round(x * 255).toString(16)).slice(-2); };
    return '#' + hex(f(0)) + hex(f(8)) + hex(f(4));
  }

  function creature(seed, detail) {
    var R = CBN.rng(seed * 86028121 + 13);
    var size = [12, 16, 20][detail], half = Math.ceil(size / 2), G = size + 2;
    var body, tries = 0, filled;
    do {
      // Random half, denser near the middle, smoothed, then mirrored.
      body = [];
      for (var y = 0; y < size; y++) {
        var row = [];
        for (var x = 0; x < half; x++) {
          var dx = (half - x) / half, dy = Math.abs(y - size * 0.5) / (size * 0.5);
          row.push(R() < 0.75 - 0.55 * (dx * dx + dy * dy) + (dx < 0.25 ? 0.15 : 0) ? 1 : 0);
        }
        body.push(row);
      }
      for (var it = 0; it < 2; it++) {
        var nb = body.map(function (r) { return r.slice(); });
        for (y = 0; y < size; y++) for (x = 0; x < half; x++) {
          var n = 0;
          for (var yy = -1; yy <= 1; yy++) for (var xx = -1; xx <= 1; xx++) {
            if (!yy && !xx) continue;
            var X = x + xx, Y = y + yy;
            if (X >= half) X = 2 * half - 1 - X - (size % 2); // mirror edge
            if (Y >= 0 && Y < size && X >= 0 && X < half && body[Y][X]) n++;
          }
          nb[y][x] = n >= 5 || (body[y][x] && n >= 3) ? 1 : 0;
        }
        body = nb;
      }
      // Mirror into a full grid with a 1-cell margin.
      filled = [];
      for (y = 0; y < G; y++) filled.push(new Array(G).fill(0));
      for (y = 0; y < size; y++) for (x = 0; x < half; x++) {
        if (!body[y][x]) continue;
        filled[y + 1][x + 1] = 1;
        filled[y + 1][size - x] = 1;
      }
      // Keep the biggest connected piece.
      var seen = filled.map(function (r) { return r.map(function () { return 0; }); }), bestPiece = [];
      for (y = 0; y < G; y++) for (x = 0; x < G; x++) {
        if (!filled[y][x] || seen[y][x]) continue;
        var stack = [[x, y]], piece = [];
        seen[y][x] = 1;
        while (stack.length) {
          var p = stack.pop();
          piece.push(p);
          [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
            var px = p[0] + d[0], py = p[1] + d[1];
            if (px >= 0 && py >= 0 && px < G && py < G && filled[py][px] && !seen[py][px]) { seen[py][px] = 1; stack.push([px, py]); }
          });
        }
        if (piece.length > bestPiece.length) bestPiece = piece;
      }
      filled = filled.map(function (r) { return r.map(function () { return 0; }); });
      bestPiece.forEach(function (p) { filled[p[1]][p[0]] = 1; });
      tries++;
    } while (bestPiece.length < size * size * 0.3 && tries < 30);

    var hue = R() * 360, sat = range(R, 45, 75);
    var palette = [
      hsl(hue, sat, 25),               // 0 outline
      hsl(hue, sat, 52),               // 1 body
      hsl(hue, sat, 40),               // 2 shade
      hsl(hue, sat, 68),               // 3 highlight
      hsl(hue + range(R, 120, 220), 70, 58), // 4 accent
      '#ffffff',                       // 5 eye white
      '#1d1d28'                        // 6 pupil
    ];
    var cells = new Int16Array(G * G).fill(-1);
    function at(x, y) { return x >= 0 && y >= 0 && x < G && y < G && filled[y][x]; }
    for (y = 0; y < G; y++) for (x = 0; x < G; x++) {
      if (at(x, y)) {
        var c = 1;
        if (!at(x, y + 1) || !at(x, y + 2) && y > G * 0.6) c = 2;     // shade along the bottom
        else if (!at(x, y - 1) || !at(x - 1, y) && x < G / 2) c = 3;  // light along the top / left
        cells[y * G + x] = c;
      } else if (at(x + 1, y) || at(x - 1, y) || at(x, y + 1) || at(x, y - 1)) {
        cells[y * G + x] = 0;
      }
    }
    // Spots in the accent color, mirrored.
    var spots = Math.floor(range(R, 1, 3 + detail));
    for (var s = 0; s < spots; s++) {
      var sx = 1 + Math.floor(R() * half), sy = 1 + Math.floor(R() * size);
      if (at(sx, sy) && at(sx - 1, sy) && at(sx + 1, sy) && at(sx, sy - 1) && at(sx, sy + 1)) {
        cells[sy * G + sx] = 4; cells[sy * G + (G - 1 - sx)] = 4;
      }
    }
    // Eyes: the highest row with room for a symmetric pair.
    for (y = 2; y < G * 0.6; y++) {
      var placed = false;
      for (x = Math.floor(G / 2) - 2; x >= 2; x--) {
        var mx = G - 1 - x;
        if (mx - x < 2) continue;
        if (at(x, y) && at(x - 1, y) && at(x, y - 1) && at(x, y + 1) && at(x + 1, y)) {
          cells[y * G + x] = 5; cells[y * G + mx] = 5;
          if (detail > 0 && at(x, y + 1) && at(mx, y + 1)) { cells[(y + 1) * G + x] = 6; cells[(y + 1) * G + mx] = 6; }
          else { cells[y * G + x] = 6; cells[y * G + mx] = 6; }
          placed = true;
          break;
        }
      }
      if (placed) break;
    }
    return { kind: 'grid', cols: G, rows: G, cells: cells, palette: palette };
  }

  // ---------- Sections ----------

  var GENERATORS = {
    creatures: creature,
    glass: stainedGlass,
    mandala: mandala,
    flowers: flowers,
    quilts: quilt,
    landscapes: lowPoly
  };

  function build(gen, seed, detail) {
    var spec = GENERATORS[gen](seed, detail);
    return spec.kind === 'grid' ? CBN.fromGrid(spec) : CBN.fromShapes(spec);
  }

  var GEN = {
    GENERATORS: GENERATORS,
    build: build,
    helpers: { circle: circle, petal: petal, PROFILES: PROFILES, voronoi: voronoi, polyArea: polyArea }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = GEN;
  else root.GEN = GEN;
})(this);
