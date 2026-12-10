#!/usr/bin/env node
/*
 * Renders the snowman after 0..7 wrong guesses (plus a win) to PNG files, to check by eye.
 * Run:  node meltingsnowman/tools/preview.js OUTDIR
 * Writes stage-0.png .. stage-7.png, won.png, and all.png (every stage side by side).
 */
'use strict';
var fs = require('fs');
var path = require('path');
var Snowman = require('../snowman.js');
var raster = require('./raster.js');

var out = process.argv[2];
if (!out) { console.error('usage: node preview.js OUTDIR'); process.exit(1); }
fs.mkdirSync(out, { recursive: true });

var W = Snowman.W * 2, H = Snowman.H * 2;
var view = { x: 0, y: 0, w: Snowman.W, h: Snowman.H };
var frames = [];
for (var m = 0; m <= 7; m++) frames.push(['stage-' + m, Snowman.settled(m)]);
frames.push(['won', Snowman.settled(3, 7, { sunset: 1, mood: 1.3, happy: true })]);

var all = Buffer.alloc(W * frames.length * H * 3);
frames.forEach(function (f, n) {
  var px = raster.render(Snowman.scene(f[1]), view, W, H);
  raster.writePNG(path.join(out, f[0] + '.png'), W, H, px);
  for (var y = 0; y < H; y++) px.copy(all, (y * W * frames.length + n * W) * 3, y * W * 3, (y + 1) * W * 3);
  console.log(path.join(out, f[0] + '.png'));
});
raster.writePNG(path.join(out, 'all.png'), W * frames.length, H, all);
console.log(path.join(out, 'all.png'));
