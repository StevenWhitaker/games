/*
 * Color by Number engine: turns a picture description into numbered regions.
 *
 * Two kinds of picture:
 *   - grid: pixel art. Every colored cell is its own region.
 *   - shapes: polygons in picture units, rasterized onto an id map (about 1024 px
 *     across). Regions are the connected pieces of that map:
 *       mode 'paint':   shapes are painted in order, later ones on top, so each region
 *                       is the visible part of one shape and takes that shape's color.
 *       mode 'overlap': every outline stays visible; regions are the pieces made by the
 *                       overlapping shapes, colored by spec.colorOf({ count, x, y }).
 *     Regions too small to tap are "free": they start filled in.
 *
 * Works in the browser (global CBN) and in Node (module.exports) for the tools.
 */
(function (root) {
  'use strict';

  // ---------- Random numbers (seeded, so a seed always rebuilds the same picture) ----------

  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---------- Colors ----------

  function hexToRgb(hex) {
    var n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function luminance(hex) {
    var c = hexToRgb(hex);
    return 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
  }

  // ---------- Pictures ----------

  // Shared finishing step: per-region pixel lists, palette compaction and numbering.
  function finish(pic, rawPalette, rawColor) {
    var n = pic.count;
    // Keep only the colors in use. Colors with something to fill get numbers 1..k in
    // palette order; colors only on free regions come after them, without a number.
    var work = {}, any = {};
    for (var r = 0; r < n; r++) {
      any[rawColor[r]] = 1;
      if (!pic.free[r]) work[rawColor[r]] = 1;
    }
    var remap = {}, palette = [];
    rawPalette.forEach(function (hex, i) { if (work[i]) { remap[i] = palette.length; palette.push(hex); } });
    var numbered = palette.length;
    rawPalette.forEach(function (hex, i) { if (any[i] && !work[i]) { remap[i] = palette.length; palette.push(hex); } });
    pic.palette = palette;
    pic.numbered = numbered;
    pic.color = new Int16Array(n);
    pic.colorTotal = new Int32Array(palette.length);  // regions to fill per color
    pic.workTotal = 0;
    for (r = 0; r < n; r++) {
      var c = remap[rawColor[r]];
      pic.color[r] = c;
      if (!pic.free[r]) { pic.colorTotal[c]++; pic.workTotal++; }
    }
    // Pixels of each region, grouped (counting sort), so one region can be redrawn alone.
    var ids = pic.ids, start = new Int32Array(n + 1);
    for (var p = 0; p < ids.length; p++) if (ids[p] >= 0) start[ids[p] + 1]++;
    for (r = 0; r < n; r++) start[r + 1] += start[r];
    var fillAt = start.slice(0, n), pix = new Int32Array(start[n]);
    for (p = 0; p < ids.length; p++) if (ids[p] >= 0) pix[fillAt[ids[p]]++] = p;
    pic.start = start;
    pic.pix = pix;
    return pic;
  }

  // Pixel art: { cols, rows, cells: palette index per cell (-1 = blank), palette: [hex] }
  function fromGrid(spec) {
    var w = spec.cols, h = spec.rows, ids = new Int32Array(w * h).fill(-1);
    var rawColor = [], lx = [], ly = [];
    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++) {
        var c = spec.cells[y * w + x];
        if (c < 0 || c == null) continue;
        ids[y * w + x] = rawColor.length;
        rawColor.push(c);
        lx.push(x + 0.5);
        ly.push(y + 0.5);
      }
    }
    var n = rawColor.length;
    var pic = {
      kind: 'grid', w: w, h: h, ids: ids, count: n,
      lx: Float32Array.from(lx), ly: Float32Array.from(ly),
      lr: new Float32Array(n).fill(0.5),
      free: new Uint8Array(n)
    };
    return finish(pic, spec.palette, rawColor);
  }

  // Pixel art written as letters: { palette: { letter: hex | null }, rows: [strings] }
  function fromLetters(art) {
    var letters = Object.keys(art.palette).filter(function (k) { return art.palette[k]; });
    var index = {};
    letters.forEach(function (k, i) { index[k] = i; });
    var w = art.rows[0].length, h = art.rows.length, cells = new Int16Array(w * h);
    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++) {
        var k = art.rows[y][x];
        cells[y * w + x] = k in index ? index[k] : -1;
      }
    }
    return fromGrid({ cols: w, rows: h, cells: cells, palette: letters.map(function (k) { return art.palette[k]; }) });
  }

  // Scanline fill of a shape (several rings, even-odd) at pixel centres.
  // calls span(y, x0, x1) for pixels x0 <= x < x1 on row y.
  function rasterize(rings, s, W, H, span) {
    var edges = [];
    for (var ri = 0; ri < rings.length; ri++) {
      var pts = rings[ri], m = pts.length >> 1;
      for (var i = 0; i < m; i++) {
        var j = (i + 1) % m;
        var x1 = pts[2 * i] * s, y1 = pts[2 * i + 1] * s, x2 = pts[2 * j] * s, y2 = pts[2 * j + 1] * s;
        if (y1 === y2) continue;
        if (y1 > y2) { var t = x1; x1 = x2; x2 = t; t = y1; y1 = y2; y2 = t; }
        var ys = Math.max(0, Math.ceil(y1 - 0.5)), ye = Math.min(H, Math.ceil(y2 - 0.5));
        if (ys >= ye) continue;
        var dx = (x2 - x1) / (y2 - y1);
        edges.push({ ys: ys, ye: ye, x: x1 + (ys + 0.5 - y1) * dx, dx: dx });
      }
    }
    if (!edges.length) return;
    edges.sort(function (a, b) { return a.ys - b.ys; });
    var active = [], next = 0, y = edges[0].ys, xs = [];
    while (next < edges.length || active.length) {
      if (!active.length && edges[next].ys > y) y = edges[next].ys;
      while (next < edges.length && edges[next].ys === y) active.push(edges[next++]);
      xs.length = 0;
      for (var k = 0; k < active.length; k++) xs.push(active[k].x);
      xs.sort(function (a, b) { return a - b; });
      for (k = 0; k + 1 < xs.length; k += 2) {
        var a = Math.max(0, Math.ceil(xs[k] - 0.5)), b = Math.min(W, Math.ceil(xs[k + 1] - 0.5));
        if (b > a) span(y, a, b);
      }
      y++;
      var keep = [];
      for (k = 0; k < active.length; k++) {
        var e = active[k];
        if (e.ye > y) { e.x += e.dx; keep.push(e); }
      }
      active = keep;
      if (y >= H) break;
    }
  }

  // Shapes: { width, height, palette, shapes: [{ rings: [[x, y, x, y, ...]], color }],
  //           mode: 'paint' | 'overlap', colorOf (overlap only), line (outline width,
  //           picture units), lineColor, res (id map size across, default 1024) }
  // In paint mode a shape with color -1 cuts a blank hole.
  function fromShapes(spec) {
    var res = spec.res || 1024;
    var s = res / Math.max(spec.width, spec.height);
    var W = Math.round(spec.width * s), H = Math.round(spec.height * s), N = W * H;
    var overlap = spec.mode === 'overlap';
    var key = new Int32Array(N).fill(overlap ? 0 : -1);
    var cnt = overlap ? new Uint8Array(N) : null;
    var shapes = spec.shapes, hr = rng(12345);
    shapes.forEach(function (sh, si) {
      var h = overlap ? ((hr() * 4294967296) | 0) || 1 : si;
      rasterize(sh.rings, s, W, H, overlap ? function (y, a, b) {
        for (var p = y * W + a, e = y * W + b; p < e; p++) { key[p] ^= h; cnt[p]++; }
      } : function (y, a, b) {
        key.fill(si, y * W + a, y * W + b);
      });
    });
    // Background: no shape (paint), shape colored -1 (paint), or not covered (overlap).
    function isBg(p) {
      if (overlap) return cnt[p] === 0;
      return key[p] < 0 || shapes[key[p]].color < 0;
    }

    // Connected pieces (4-neighbour flood fill).
    var ids = new Int32Array(N).fill(-1), stack = new Int32Array(N);
    var area = [], sx = [], sy = [], rep = [];
    var count = 0;
    for (var p0 = 0; p0 < N; p0++) {
      if (ids[p0] >= 0 || isBg(p0)) continue;
      var k = key[p0], top = 0, a = 0, ax = 0, ay = 0;
      stack[top++] = p0; ids[p0] = count;
      while (top) {
        var p = stack[--top], x = p % W, y = (p - x) / W;
        a++; ax += x; ay += y;
        if (x > 0 && ids[p - 1] < 0 && key[p - 1] === k && !isBg(p - 1)) { ids[p - 1] = count; stack[top++] = p - 1; }
        if (x < W - 1 && ids[p + 1] < 0 && key[p + 1] === k && !isBg(p + 1)) { ids[p + 1] = count; stack[top++] = p + 1; }
        if (y > 0 && ids[p - W] < 0 && key[p - W] === k && !isBg(p - W)) { ids[p - W] = count; stack[top++] = p - W; }
        if (y < H - 1 && ids[p + W] < 0 && key[p + W] === k && !isBg(p + W)) { ids[p + W] = count; stack[top++] = p + W; }
      }
      area.push(a); sx.push(ax / a + 0.5); sy.push(ay / a + 0.5); rep.push(p0);
      count++;
    }

    // Distance from each pixel to its region's edge (chamfer), for placing numbers.
    var d = new Float32Array(N), BIG = 1e9, D2 = Math.SQRT2;
    for (var q = 0; q < N; q++) {
      var id = ids[q];
      if (id < 0) { d[q] = 0; continue; }
      var qx = q % W, qy = (q - qx) / W;
      var edge = qx === 0 || qy === 0 || qx === W - 1 || qy === H - 1 ||
        ids[q - 1] !== id || ids[q + 1] !== id || ids[q - W] !== id || ids[q + W] !== id;
      d[q] = edge ? 1 : BIG;
    }
    var y2, x2, v;
    for (y2 = 1; y2 < H; y2++) {
      for (x2 = 1; x2 < W - 1; x2++) {
        q = y2 * W + x2;
        if (d[q] <= 1) continue;
        v = d[q];
        if (d[q - 1] + 1 < v) v = d[q - 1] + 1;
        if (d[q - W] + 1 < v) v = d[q - W] + 1;
        if (d[q - W - 1] + D2 < v) v = d[q - W - 1] + D2;
        if (d[q - W + 1] + D2 < v) v = d[q - W + 1] + D2;
        d[q] = v;
      }
    }
    for (y2 = H - 2; y2 >= 0; y2--) {
      for (x2 = W - 2; x2 >= 1; x2--) {
        q = y2 * W + x2;
        if (d[q] <= 1) continue;
        v = d[q];
        if (d[q + 1] + 1 < v) v = d[q + 1] + 1;
        if (d[q + W] + 1 < v) v = d[q + W] + 1;
        if (d[q + W + 1] + D2 < v) v = d[q + W + 1] + D2;
        if (d[q + W - 1] + D2 < v) v = d[q + W - 1] + D2;
        d[q] = v;
      }
    }
    var maxD = new Float32Array(count);
    for (q = 0; q < N; q++) if (ids[q] >= 0 && d[q] > maxD[ids[q]]) maxD[ids[q]] = d[q];
    // The number goes at the roomiest spot nearest the region's middle.
    var lx = new Float32Array(count), ly = new Float32Array(count), best = new Float32Array(count).fill(Infinity);
    for (q = 0; q < N; q++) {
      id = ids[q];
      if (id < 0 || d[q] < maxD[id] * 0.85) continue;
      var px = q % W + 0.5, py = (q - (q % W)) / W + 0.5;
      var dd = (px - sx[id]) * (px - sx[id]) + (py - sy[id]) * (py - sy[id]) - d[q] * d[q] * 4;
      if (dd < best[id]) { best[id] = dd; lx[id] = px; ly[id] = py; }
    }
    // Room for the number: distance to the edge, less half the outline.
    var halfLine = (spec.line || 0) * s / 2;
    var lr = new Float32Array(count), free = new Uint8Array(count);
    var minR = spec.minR || 2.5, minArea = spec.minArea || 40;
    var rawColor = new Array(count);
    for (var r = 0; r < count; r++) {
      lr[r] = Math.max(0, maxD[r] - halfLine);
      free[r] = lr[r] < minR || area[r] < minArea ? 1 : 0;
      if (overlap) {
        var rp = rep[r];
        rawColor[r] = spec.colorOf({ count: cnt[rp], x: sx[r] / s, y: sy[r] / s, area: area[r] / (s * s) });
      } else {
        rawColor[r] = shapes[key[rep[r]]].color;
      }
    }
    var pic = {
      kind: 'shapes', w: W, h: H, ids: ids, count: count,
      lx: lx, ly: ly, lr: lr, free: free,
      scale: s, mode: overlap ? 'overlap' : 'paint', shapes: shapes,
      line: (spec.line || 2) * s, lineColor: spec.lineColor || '#3a3f4b'
    };
    return finish(pic, spec.palette, rawColor);
  }

  // Draw the outlines of a shapes picture onto a 2D canvas context whose transform
  // maps id-map pixels to the canvas. The context should be clear (transparent):
  // in paint mode each shape erases the outlines it covers before drawing its own.
  function drawLines(ctx, pic) {
    if (pic.kind !== 'shapes') return;
    var s = pic.scale;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.lineWidth = pic.line;
    ctx.strokeStyle = pic.lineColor;
    ctx.fillStyle = '#000';
    for (var i = 0; i < pic.shapes.length; i++) {
      var rings = pic.shapes[i].rings;
      ctx.beginPath();
      for (var r = 0; r < rings.length; r++) {
        var pts = rings[r];
        ctx.moveTo(pts[0] * s, pts[1] * s);
        for (var k = 2; k < pts.length; k += 2) ctx.lineTo(pts[k] * s, pts[k + 1] * s);
        ctx.closePath();
      }
      if (pic.mode === 'paint') {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.fill('evenodd');
        ctx.globalCompositeOperation = 'source-over';
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  // ---------- Progress ----------
  // Which regions are filled: a bitset, stored as base64 text.

  function emptyFilled(pic) {
    var f = new Uint8Array(pic.count);
    for (var r = 0; r < pic.count; r++) if (pic.free[r]) f[r] = 1;
    return f;
  }
  function encodeFilled(filled) {
    var bytes = new Uint8Array((filled.length + 7) >> 3);
    for (var i = 0; i < filled.length; i++) if (filled[i]) bytes[i >> 3] |= 1 << (i & 7);
    var s = '';
    for (i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return typeof btoa === 'function' ? btoa(s) : Buffer.from(s, 'binary').toString('base64');
  }
  function decodeFilled(pic, text) {
    var f = emptyFilled(pic);
    if (typeof text !== 'string') return f;
    var s;
    try { s = typeof atob === 'function' ? atob(text) : Buffer.from(text, 'base64').toString('binary'); } catch (e) { return f; }
    for (var i = 0; i < pic.count; i++) {
      var b = s.charCodeAt(i >> 3);
      if (b === b && (b >> (i & 7)) & 1) f[i] = 1;
    }
    return f;
  }

  var CBN = {
    rng: rng,
    hexToRgb: hexToRgb,
    luminance: luminance,
    fromGrid: fromGrid,
    fromLetters: fromLetters,
    fromShapes: fromShapes,
    drawLines: drawLines,
    emptyFilled: emptyFilled,
    encodeFilled: encodeFilled,
    decodeFilled: decodeFilled
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = CBN;
  else root.CBN = CBN;
})(this);
