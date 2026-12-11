#!/usr/bin/env node
/*
 * Generates the app icons (icons/icon-*.png): a ship on a grid of night sea, with a hit
 * and two misses. Run from the repository folder:  node seabattle/tools/make_icons.js
 */
'use strict';
var fs = require('fs');
var path = require('path');
var zlib = require('zlib');

var SS = 4; // samples per pixel, each way

function rgb(c) { return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }
function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }

// The picture, in units of a 100 x 100 square: a list of shapes drawn in order.
// The sea is a 5 x 5 grid of squares 19 units wide, starting at 2.5.
var G0 = 2.5, CELL = 19;
function cx(c) { return G0 + CELL * (c + 0.5); }
function picture() {
  var shapes = [];
  shapes.push({ t: 'bg', top: rgb('#1b65b5'), bottom: rgb('#0a2f63') });
  shapes.push({ t: 'grid' });
  // A ship across three squares (the middle row, columns 1-3), seen from above.
  var hh = CELL - 5;
  shapes.push({ t: 'hull', x: G0 + CELL + 1.2, y: cx(2) - hh / 2, w: CELL * 3 - 2.4, h: hh, bow: 12,
    fill: rgb('#b4bfcf'), fill2: rgb('#7c899f'), edge: rgb('#3f4a5d') });
  shapes.push({ t: 'circle', cx: cx(1) + 1.5, cy: cx(2), r: 3.2, fill: rgb('#5b6880') });
  // Two hits on it, the last one with the yellow ring.
  shapes.push({ t: 'peg', cx: cx(2), cy: cx(2), r: 6.2, fill: rgb('#e8431c') });
  shapes.push({ t: 'peg', cx: cx(3), cy: cx(2), r: 6.2, fill: rgb('#e8431c') });
  shapes.push({ t: 'ring', cx: cx(3), cy: cx(2), r: 8.6, w: 1.6, fill: rgb('#ffd54f') });
  // Misses.
  shapes.push({ t: 'circle', cx: cx(1), cy: cx(0), r: 3, fill: rgb('#f2f6fc') });
  shapes.push({ t: 'circle', cx: cx(3), cy: cx(4), r: 3, fill: rgb('#f2f6fc') });
  shapes.push({ t: 'circle', cx: cx(0), cy: cx(3), r: 3, fill: rgb('#f2f6fc') });
  return shapes;
}

function colorAt(shapes, x, y) {
  var c = null;
  shapes.forEach(function (s) {
    if (s.t === 'bg') c = mix(s.top, s.bottom, (x + y) / 200);
    else if (s.t === 'grid') {
      var gx = ((x - G0) % CELL + CELL) % CELL, gy = ((y - G0) % CELL + CELL) % CELL;
      if (gx < 0.7 || gy < 0.7) c = mix(c, [255, 255, 255], 0.2);
    } else if (s.t === 'rrect') {
      var dx = Math.max(s.x + s.r - x, 0, x - (s.x + s.w - s.r)), dy = Math.max(s.y + s.r - y, 0, y - (s.y + s.h - s.r));
      var d = Math.sqrt(dx * dx + dy * dy);
      if (x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h && d <= s.r) {
        c = mix(s.fill, s.fill2, (y - s.y) / s.h);
        if (d > s.r - 0.7) c = s.edge;
      }
    } else if (s.t === 'hull') {
      // A ship's hull, pointed at the bow (left) and square at the stern.
      var half = s.h / 2 * Math.min(1, Math.sqrt(Math.max(0, x - s.x) / s.bow)), dy2 = Math.abs(y - (s.y + s.h / 2));
      if (x >= s.x && x <= s.x + s.w && dy2 <= half) {
        c = mix(s.fill, s.fill2, (y - s.y) / s.h);
        if (dy2 > half - 0.9 || x > s.x + s.w - 0.9) c = s.edge;
      }
    } else if (s.t === 'circle') {
      if ((x - s.cx) * (x - s.cx) + (y - s.cy) * (y - s.cy) <= s.r * s.r) c = s.fill;
    } else if (s.t === 'ring') {
      var e2 = Math.sqrt((x - s.cx) * (x - s.cx) + (y - s.cy) * (y - s.cy));
      if (e2 <= s.r && e2 >= s.r - s.w) c = s.fill;
    } else if (s.t === 'peg') {
      var e = Math.sqrt((x - s.cx) * (x - s.cx) + (y - s.cy) * (y - s.cy));
      if (e > s.r) return;
      if (e > s.r - 0.8) { c = [255, 255, 255]; return; }
      // A shiny highlight up and to the left, darker toward the bottom edge.
      var hx = s.cx - s.r * 0.34, hy = s.cy - s.r * 0.44;
      var h = Math.sqrt((x - hx) * (x - hx) + (y - hy) * (y - hy)) / s.r;
      var col = mix(s.fill, [255, 255, 255], Math.max(0, 0.6 * (1 - h / 0.46)));
      var low = Math.max(0, (y - s.cy) / s.r);
      col = mix(col, [0, 0, 0], 0.3 * low * low);
      c = col;
    }
  });
  return c;
}

function render(size) {
  var shapes = picture();
  var out = Buffer.alloc(size * size * 3);
  for (var py = 0; py < size; py++) {
    for (var px = 0; px < size; px++) {
      var sum = [0, 0, 0];
      for (var a = 0; a < SS; a++) {
        for (var b = 0; b < SS; b++) {
          var c = colorAt(shapes, (px + (b + 0.5) / SS) * 100 / size, (py + (a + 0.5) / SS) * 100 / size);
          sum[0] += c[0]; sum[1] += c[1]; sum[2] += c[2];
        }
      }
      for (var ch = 0; ch < 3; ch++) out[(py * size + px) * 3 + ch] = Math.round(sum[ch] / (SS * SS));
    }
  }
  return out;
}

function writePNG(file, w, h, rgbBytes) {
  var raw = Buffer.alloc((w * 3 + 1) * h);
  for (var y = 0; y < h; y++) {
    raw[y * (w * 3 + 1)] = 0;
    rgbBytes.copy(raw, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3);
  }
  var table = [];
  for (var n = 0; n < 256; n++) {
    var c = n;
    for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  function crc(bytes) {
    var c = 0xFFFFFFFF;
    for (var i = 0; i < bytes.length; i++) c = table[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }
  function chunk(type, data) {
    var len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    var td = Buffer.concat([Buffer.from(type), data]);
    var cr = Buffer.alloc(4); cr.writeUInt32BE(crc(td));
    return Buffer.concat([len, td, cr]);
  }
  var ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 2;
  fs.writeFileSync(file, Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]),
    chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))
  ]));
}

var out = path.join(__dirname, '..', 'icons');
fs.mkdirSync(out, { recursive: true });
[180, 192, 512].forEach(function (s) {
  writePNG(path.join(out, 'icon-' + s + '.png'), s, s, render(s));
  console.log('icons/icon-' + s + '.png');
});
