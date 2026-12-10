#!/usr/bin/env node
/*
 * Generates the app icons (icons/icon-*.png): a little board with three guesses
 * and their marks. Run from the repository folder:  node codebreaker/tools/make_icons.js
 */
'use strict';
var fs = require('fs');
var path = require('path');
var zlib = require('zlib');

var SS = 4; // samples per pixel, each way

var COLORS = {
  red: '#e53935', orange: '#fb8c00', yellow: '#fdd835', green: '#43a047', blue: '#1e88e5', purple: '#8e24aa'
};
function rgb(c) { return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }
function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }

// The picture, in units of a 100 x 100 square: a list of shapes drawn in order.
function picture() {
  var shapes = [];
  // Background: blue, lighter at the top.
  shapes.push({ t: 'bg', top: rgb('#3a7be6'), bottom: rgb('#174aa6') });
  // The board.
  shapes.push({ t: 'rrect', x: 11, y: 13, w: 78, h: 74, r: 11, fill: rgb('#ffffff') });
  var rows = [
    { pegs: ['red', 'green', 'yellow', 'orange'], marks: ['exact', 'exact', 'exact', 'exact'] },
    { pegs: ['red', 'green', 'purple', 'yellow'], marks: ['exact', 'exact', 'near', null] },
    { pegs: ['red', 'yellow', 'green', 'blue'], marks: ['exact', 'near', 'near', null] }
  ];
  var WIN = 0; // the winning row (highlighted), at the top like the latest guess on the board
  rows.forEach(function (row, r) {
    var cy = 28 + r * 22;
    if (r === WIN) shapes.push({ t: 'rrect', x: 15, y: cy - 10, w: 70, h: 20, r: 8, fill: rgb('#fff4c2') });
    row.pegs.forEach(function (c, i) {
      shapes.push({ t: 'circle', cx: 22 + i * 14, cy: cy + 0.8, r: 6.2, fill: rgb(r === WIN ? '#e8d9a0' : '#d3dbe7') });
      shapes.push({ t: 'peg', cx: 22 + i * 14, cy: cy, r: 6, fill: rgb(COLORS[c]) });
    });
    row.marks.forEach(function (m, k) {
      var mx = 74.5 + (k % 2) * 6, my = cy - 3 + Math.floor(k / 2) * 6;
      if (!m) shapes.push({ t: 'circle', cx: mx, cy: my, r: 2.1, fill: rgb('#dfe6f1') });
      else if (m === 'exact') shapes.push({ t: 'circle', cx: mx, cy: my, r: 2.3, fill: rgb('#1b2a41') });
      else shapes.push({ t: 'circle', cx: mx, cy: my, r: 2.3, fill: rgb('#ffffff'), ring: rgb('#6d7a90'), rw: 0.7 });
    });
  });
  return shapes;
}

function colorAt(shapes, x, y) {
  var c = null;
  shapes.forEach(function (s) {
    if (s.t === 'bg') c = mix(s.top, s.bottom, y / 100);
    else if (s.t === 'rrect') {
      var dx = Math.max(s.x + s.r - x, 0, x - (s.x + s.w - s.r)), dy = Math.max(s.y + s.r - y, 0, y - (s.y + s.h - s.r));
      if (x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h && dx * dx + dy * dy <= s.r * s.r) c = s.fill;
    } else if (s.t === 'circle') {
      var d = Math.sqrt((x - s.cx) * (x - s.cx) + (y - s.cy) * (y - s.cy));
      if (d <= s.r) c = s.ring && d > s.r - s.rw ? s.ring : s.fill;
    } else if (s.t === 'peg') {
      var e = Math.sqrt((x - s.cx) * (x - s.cx) + (y - s.cy) * (y - s.cy));
      if (e > s.r) return;
      // A shiny highlight up and to the left, darker toward the bottom edge.
      var hx = s.cx - s.r * 0.34, hy = s.cy - s.r * 0.44;
      var h = Math.sqrt((x - hx) * (x - hx) + (y - hy) * (y - hy)) / s.r;
      var col = mix(s.fill, [255, 255, 255], Math.max(0, 0.6 * (1 - h / 0.46)));
      var low = Math.max(0, (y - s.cy) / s.r);
      col = mix(col, [0, 0, 0], 0.22 * low * low);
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
