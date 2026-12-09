#!/usr/bin/env node
/*
 * Engine and generator tests. Run:  node colorbynumber/tools/test_engine.js
 * Checks every generator at every detail level over many seeds: it builds, the same
 * seed gives the same picture, there's something to color, palettes stay small,
 * most of the picture isn't left as free slivers; and that progress round-trips.
 */
'use strict';
var path = require('path');
var CBN = require('../engine.js');
var GEN = require('../generators.js');
var SETS = require('./pixel_sets.js');
var ART = [].concat.apply([], SETS.map(function (s) { return s.art; }));

var failures = 0;
function check(name, ok, info) {
  if (!ok) failures++;
  if (!ok || process.env.VERBOSE) console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : '  ' + (info || '')));
}
function freeShare(pic) {
  var a = 0, all = 0;
  for (var r = 0; r < pic.count; r++) { var n = pic.start[r + 1] - pic.start[r]; all += n; if (pic.free[r]) a += n; }
  return a / all;
}

// Pixel art.
ART.forEach(function (art) {
  var pic = CBN.fromLetters(art);
  check('pixel art ' + art.id + ' builds', pic.workTotal > 0 && pic.numbered > 1 && pic.numbered <= 16);
});
var ids = ART.map(function (a) { return a.id; });
check('all pixelart files are loaded by index.html', SETS.length === require('fs').readdirSync(path.join(__dirname, '..', 'pixelart')).length);
var swText = require('fs').readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');
check('sw.js caches every pixelart file', SETS.files.every(function (f) { return swText.indexOf("'./" + f + "'") >= 0; }));
check('pixel art ids are unique', new Set(ids).size === ids.length);

// Generators.
var SEEDS = Number(process.env.SEEDS || 25), slowest = 0;
Object.keys(GEN.GENERATORS).forEach(function (gen) {
  [0, 1, 2].forEach(function (detail) {
    var bad = [];
    for (var seed = 1; seed <= SEEDS; seed++) {
      var t0 = Date.now(), pic;
      try { pic = GEN.build(gen, seed, detail); } catch (e) { bad.push(seed + ' threw ' + e.message); continue; }
      slowest = Math.max(slowest, Date.now() - t0);
      if (pic.workTotal < 8) bad.push(seed + ' only ' + pic.workTotal + ' to color');
      if (pic.workTotal > 900) bad.push(seed + ' has ' + pic.workTotal + ' to color');
      if (pic.numbered < 2 || pic.numbered > 20) bad.push(seed + ' has ' + pic.numbered + ' colors');
      if (freeShare(pic) > 0.02) bad.push(seed + ' leaves ' + (freeShare(pic) * 100).toFixed(1) + '% as free slivers');
      var colors = 0; for (var c = 0; c < pic.numbered; c++) if (pic.colorTotal[c] > 0) colors++;
      if (colors !== pic.numbered) bad.push(seed + ' has a numbered color with nothing to fill');
    }
    check(gen + ' detail ' + detail + ' over ' + SEEDS + ' seeds', !bad.length, bad.slice(0, 5).join('; '));
    var a = GEN.build(gen, 7, detail), b = GEN.build(gen, 7, detail);
    check(gen + ' detail ' + detail + ' is repeatable', a.count === b.count && a.ids.every(function (v, i) { return v === b.ids[i]; }) &&
      a.palette.join() === b.palette.join());
  });
});
console.log('slowest build: ' + slowest + ' ms');

// Progress encoding.
var pic = GEN.build('mandala', 3, 1), f = CBN.emptyFilled(pic);
for (var r = 0; r < pic.count; r += 3) f[r] = 1;
var back = CBN.decodeFilled(pic, CBN.encodeFilled(f));
check('progress round-trips', back.every(function (v, i) { return v === f[i] || (pic.free[i] && v === 1); }));
check('bad progress text gives an empty picture', CBN.decodeFilled(pic, '%%%').every(function (v, i) { return v === pic.free[i]; }));
check('free regions start filled', CBN.emptyFilled(pic).every(function (v, i) { return v === pic.free[i]; }));

// Every pixel of a region is that region, and labels sit inside their region.
var inside = true;
for (r = 0; r < pic.count; r++) {
  if (pic.free[r]) continue;
  if (pic.ids[Math.floor(pic.ly[r]) * pic.w + Math.floor(pic.lx[r])] !== r) inside = false;
  for (var k = pic.start[r]; k < pic.start[r + 1]; k++) if (pic.ids[pic.pix[k]] !== r) inside = false;
}
check('numbers sit inside their regions', inside);

void path;
console.log(failures ? failures + ' FAILED' : 'all passed');
process.exit(failures ? 1 : 0);
