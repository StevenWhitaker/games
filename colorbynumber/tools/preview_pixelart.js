#!/usr/bin/env node
/*
 * Render hand-made pixel art (pixelart/*.js) to PNG files so it can be checked by eye.
 *   node tools/preview_pixelart.js OUTDIR [set|id ...]
 * Writes OUTDIR/<id>.png for each picture (all if none named; a set name like 'animals'
 * picks that whole file), drawn finished, with blank cells as a light checkerboard.
 * Also writes OUTDIR/_sheet.png with every picture listed.
 * Also checks each picture: rows all the same width, every letter in the palette, every
 * palette letter used, size limits, and ids unique across all the files.
 */
'use strict';
var path = require('path');
var fs = require('fs');
var png = require('./png');
var dir = path.join(__dirname, '..', 'pixelart');
var ART = [], seen = {}, dupes = [];
fs.readdirSync(dir).filter(function (f) { return /\.js$/.test(f); }).sort().forEach(function (f) {
  var set = require(path.join(dir, f));
  set.art.forEach(function (p) {
    p.set = set.key;
    if (seen[p.id]) dupes.push(p.id + ' (in ' + seen[p.id] + ' and ' + set.key + ')');
    seen[p.id] = set.key;
    ART.push(p);
  });
});
if (dupes.length) console.log('DUPLICATE IDS: ' + dupes.join(', '));

var out = process.argv[2];
if (!out) { console.error('usage: preview_pixelart.js OUTDIR [id ...]'); process.exit(1); }
fs.mkdirSync(out, { recursive: true });
var want = process.argv.slice(3);

function check(p) {
  var errs = [];
  var w = p.rows[0].length;
  p.rows.forEach(function (r, y) {
    if (r.length !== w) errs.push('row ' + y + ' is ' + r.length + ' wide, not ' + w);
    for (var x = 0; x < r.length; x++) {
      if (!(r[x] in p.palette)) errs.push('row ' + y + ' col ' + x + ": '" + r[x] + "' not in palette");
    }
  });
  var used = {};
  p.rows.join('').split('').forEach(function (c) { used[c] = 1; });
  Object.keys(p.palette).forEach(function (k) { if (!used[k]) errs.push("palette letter '" + k + "' unused"); });
  var colors = Object.keys(p.palette).filter(function (k) { return p.palette[k]; }).length;
  if (!/^[a-z0-9-]+$/.test(p.id)) errs.push('id should be lowercase letters, digits and dashes');
  if (w < 12 || w > 64 || p.rows.length < 12 || p.rows.length > 64) errs.push('size should be 12..64 each way');
  if (colors < 3 || colors > 16) errs.push(colors + ' colors; should be 3..16');
  Object.keys(p.palette).forEach(function (k) {
    if (p.palette[k] && !/^#[0-9a-f]{6}$/.test(p.palette[k])) errs.push("palette '" + k + "' should be lowercase #rrggbb");
  });
  return { errs: errs, w: w, h: p.rows.length, colors: colors };
}

function draw(p, cell) {
  var w = p.rows[0].length, h = p.rows.length;
  var W = w * cell, H = h * cell, px = new Uint8Array(W * H * 4);
  for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
    var cx = Math.floor(x / cell), cy = Math.floor(y / cell);
    var hex = p.palette[(p.rows[cy] || '')[cx]];
    var c = hex ? png.hexToRgb(hex) : ((((x >> 3) + (y >> 3)) & 1) ? [236, 236, 236] : [250, 250, 250]);
    var i = (y * W + x) * 4;
    px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = 255;
  }
  return { W: W, H: H, px: px };
}

var list = ART.filter(function (p) { return !want.length || want.indexOf(p.id) >= 0 || want.indexOf(p.set) >= 0; });
var bad = 0;
list.forEach(function (p) {
  var c = check(p);
  console.log(p.id + ': ' + c.w + 'x' + c.h + ', ' + c.colors + ' colors' + (c.errs.length ? '\n  ' + c.errs.join('\n  ') : ''));
  if (c.errs.length) bad++;
  var cell = Math.max(6, Math.floor(480 / Math.max(c.w, c.h)));
  var img = draw(p, cell);
  png.writePNG(path.join(out, p.id + '.png'), img.W, img.H, img.px);
});
// Contact sheet: every picture fitted into a 160 px tile, 6 per row.
var T = 160, PAD = 8, COLS = 6, n = list.length;
var SW = COLS * (T + PAD) + PAD, SH = Math.ceil(n / COLS) * (T + PAD) + PAD;
var sheet = new Uint8Array(SW * SH * 4).fill(255);
list.forEach(function (p, k) {
  var w = p.rows[0].length, h = p.rows.length;
  var cell = Math.max(1, Math.floor(T / Math.max(w, h)));
  var img = draw(p, cell);
  var ox = PAD + (k % COLS) * (T + PAD), oy = PAD + Math.floor(k / COLS) * (T + PAD);
  for (var y = 0; y < img.H; y++) for (var x = 0; x < img.W; x++) {
    var si = ((oy + y) * SW + ox + x) * 4, ii = (y * img.W + x) * 4;
    sheet[si] = img.px[ii]; sheet[si + 1] = img.px[ii + 1]; sheet[si + 2] = img.px[ii + 2];
  }
});
if (n) png.writePNG(path.join(out, '_sheet.png'), SW, SH, sheet);
console.log(list.length + ' pictures, ' + bad + ' with problems');
process.exit(bad || dupes.length ? 1 : 0);
