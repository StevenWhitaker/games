#!/usr/bin/env node
/*
 * Generates the app icons (icons/icon-*.png) from the game's own snowman drawing.
 * Run from the repository folder:  node meltingsnowman/tools/make_icons.js
 */
'use strict';
var fs = require('fs');
var path = require('path');
var Snowman = require('../snowman.js');
var raster = require('./raster.js');

var out = path.join(__dirname, '..', 'icons');
fs.mkdirSync(out, { recursive: true });

// One wrong guess in: the sun is out and it has started to drip.
var shapes = Snowman.scene(Snowman.settled(1, 7));
// A square around the snowman (scene units).
var view = { x: 64, y: 14, w: 220, h: 220 };
[180, 192, 512].forEach(function (s) {
  raster.writePNG(path.join(out, 'icon-' + s + '.png'), s, s, raster.render(shapes, view, s, s));
  console.log('icons/icon-' + s + '.png');
});
