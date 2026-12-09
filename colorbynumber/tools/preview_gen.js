#!/usr/bin/env node
/*
 * Render generated pictures to PNG so they can be checked by eye.
 *   node colorbynumber/tools/preview_gen.js OUTDIR GENERATOR DETAIL SEED [SEED ...]
 *   node colorbynumber/tools/preview_gen.js OUTDIR GENERATOR DETAIL from-to
 * Writes OUTDIR/<gen>-<detail>-<seed>.png (finished colors, outlines where regions meet,
 * free regions marked with a dot) and OUTDIR/_<gen>-<detail>.png, a contact sheet.
 * Prints region counts, numbered colors, free regions and build time.
 */
'use strict';
var path = require('path');
var fs = require('fs');
var png = require('./png');
var CBN = require('../engine.js');
var GEN = require('../generators.js');

var a = process.argv.slice(2);
if (a.length < 4) { console.error('usage: preview_gen.js OUTDIR GENERATOR DETAIL SEED...'); process.exit(1); }
var out = a[0], gen = a[1], detail = Number(a[2]), seeds = [];
a.slice(3).forEach(function (s) {
  var m = /^(\d+)-(\d+)$/.exec(s);
  if (m) for (var i = +m[1]; i <= +m[2]; i++) seeds.push(i); else seeds.push(Number(s));
});
fs.mkdirSync(out, { recursive: true });

function render(pic, size) {
  var k = size / Math.max(pic.w, pic.h), W = Math.round(pic.w * k), H = Math.round(pic.h * k);
  var px = new Uint8Array(W * H * 4).fill(255);
  var rgb = pic.palette.map(png.hexToRgb);
  for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
    var sx = Math.min(pic.w - 1, Math.floor(x / k)), sy = Math.min(pic.h - 1, Math.floor(y / k));
    var id = pic.ids[sy * pic.w + sx], i = (y * W + x) * 4;
    var line = false;
    if (pic.kind === 'shapes') {
      var sx2 = Math.min(pic.w - 1, Math.floor((x + 1) / k)), sy2 = Math.min(pic.h - 1, Math.floor((y + 1) / k));
      line = pic.ids[sy * pic.w + sx2] !== id || pic.ids[sy2 * pic.w + sx] !== id;
    }
    var c = line ? [40, 40, 48] : id < 0 ? [255, 255, 255] : rgb[pic.color[id]];
    px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2];
  }
  // Mark free (pre-filled) regions with a magenta dot.
  for (var r = 0; r < pic.count; r++) {
    if (!pic.free[r]) continue;
    var cx = Math.round(pic.lx[r] * k), cy = Math.round(pic.ly[r] * k);
    for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
      var xx = cx + dx, yy = cy + dy;
      if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
      var j = (yy * W + xx) * 4; px[j] = 255; px[j + 1] = 0; px[j + 2] = 255;
    }
  }
  return { W: W, H: H, px: px };
}

var tiles = [];
seeds.forEach(function (seed) {
  var t0 = Date.now();
  var pic = GEN.build(gen, seed, detail);
  var ms = Date.now() - t0;
  var free = 0; for (var r = 0; r < pic.count; r++) free += pic.free[r];
  console.log(gen + ' d' + detail + ' seed ' + seed + ': ' + (pic.count - free) + ' regions to fill, ' +
    free + ' free, ' + pic.numbered + ' colors, ' + ms + ' ms');
  var img = render(pic, 600);
  png.writePNG(path.join(out, gen + '-' + detail + '-' + seed + '.png'), img.W, img.H, img.px);
  tiles.push(render(pic, 240));
});
var T = 240, P = 8, COLS = 4, rows = Math.ceil(tiles.length / COLS);
var SW = COLS * (T + P) + P, SH = rows * (T + P) + P, sheet = new Uint8Array(SW * SH * 4).fill(230);
tiles.forEach(function (img, n) {
  var ox = P + (n % COLS) * (T + P), oy = P + Math.floor(n / COLS) * (T + P);
  for (var y = 0; y < img.H; y++) for (var x = 0; x < img.W; x++) {
    var si = ((oy + y) * SW + ox + x) * 4, ii = (y * img.W + x) * 4;
    sheet[si] = img.px[ii]; sheet[si + 1] = img.px[ii + 1]; sheet[si + 2] = img.px[ii + 2]; sheet[si + 3] = 255;
  }
});
for (var q = 3; q < sheet.length; q += 4) sheet[q] = 255;
png.writePNG(path.join(out, '_' + gen + '-' + detail + '.png'), SW, SH, sheet);
