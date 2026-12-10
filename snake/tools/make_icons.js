#!/usr/bin/env node
/*
 * Generates the app icons (icons/icon-*.png): a green snake winding over a dark
 * checkerboard toward a red apple. Run from the repository folder:  node snake/tools/make_icons.js
 */
'use strict';
var fs = require('fs');
var path = require('path');
var zlib = require('zlib');

var SS = 4; // samples per pixel, each way

function rgb(c) { return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }
function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }

// Distance from (x, y) to the segment a-b.
function segDist(x, y, a, b) {
  var dx = b[0] - a[0], dy = b[1] - a[1];
  var t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)));
  var px = a[0] + dx * t - x, py = a[1] + dy * t - y;
  return Math.sqrt(px * px + py * py);
}

// The apple's outline as a polygon (the same curves the game draws with), centered
// on (cx, cy), r = half its width.
function applePoly(cx, cy, r) {
  var curves = [
    [[0, -0.62], [0.3, -1.0], [1.02, -0.92], [1.0, -0.15]],
    [[1.0, -0.15], [0.98, 0.5], [0.62, 0.95], [0.3, 0.92]],
    [[0.3, 0.92], [0.16, 0.9], [0.1, 0.82], [0, 0.82]],
    [[0, 0.82], [-0.1, 0.82], [-0.16, 0.9], [-0.3, 0.92]],
    [[-0.3, 0.92], [-0.62, 0.95], [-0.98, 0.5], [-1.0, -0.15]],
    [[-1.0, -0.15], [-1.02, -0.92], [-0.3, -1.0], [0, -0.62]]
  ];
  var pts = [];
  curves.forEach(function (c) {
    for (var i = 0; i < 24; i++) {
      var t = i / 24, u = 1 - t;
      var w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
      pts.push([cx + r * (w[0] * c[0][0] + w[1] * c[1][0] + w[2] * c[2][0] + w[3] * c[3][0]),
        cy + r * (w[0] * c[0][1] + w[1] * c[1][1] + w[2] * c[2][1] + w[3] * c[3][1])]);
    }
  });
  return pts;
}

function insidePoly(pts, x, y) {
  var inside = false;
  for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    var a = pts[i], b = pts[j];
    if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}

// The picture, in units of a 100 x 100 square: a list of shapes drawn in order.
function picture() {
  var shapes = [];
  shapes.push({ t: 'bg', a: rgb('#223041'), b: rgb('#283850'), top: rgb('#2c3d55'), bottom: rgb('#18212e') });
  var body = [[18, 80], [18, 24], [44, 24], [44, 58], [60, 58]];
  shapes.push({ t: 'line', pts: body, w: 17, fill: rgb('#2a7d45') });
  shapes.push({ t: 'line', pts: body, w: 13, fill: rgb('#4cc96a') });
  shapes.push({ t: 'circle', cx: 60, cy: 58, r: 10, fill: rgb('#2a7d45') });
  shapes.push({ t: 'circle', cx: 60, cy: 58, r: 8, fill: rgb('#4cc96a') });
  [54, 62].forEach(function (ey) {
    shapes.push({ t: 'circle', cx: 62, cy: ey, r: 2.6, fill: rgb('#ffffff') });
    shapes.push({ t: 'circle', cx: 63, cy: ey, r: 1.4, fill: rgb('#1a1a1a') });
  });
  // The apple.
  shapes.push({ t: 'line', pts: [[82, 54], [82.4, 50.5], [83.6, 48.6]], w: 1.8, fill: rgb('#7a4a2a') });
  shapes.push({ t: 'poly', pts: applePoly(82, 59.5, 9), fill: rgb('#ef4b4b') });
  shapes.push({ t: 'ellipse', cx: 78, cy: 56.8, rx: 1.5, ry: 2.7, rot: 0.5, fill: mix(rgb('#ef4b4b'), [255, 255, 255], 0.4) });
  shapes.push({ t: 'ellipse', cx: 85.8, cy: 51, rx: 3.3, ry: 1.5, rot: -0.45, fill: rgb('#5bc25b') });
  return shapes;
}

function colorAt(shapes, x, y) {
  var c = null;
  shapes.forEach(function (s) {
    if (s.t === 'bg') {
      // A soft checkerboard (10 squares across), lit from the top.
      var sq = (Math.floor(x / 10) + Math.floor(y / 10)) % 2 ? s.b : s.a;
      c = mix(sq, y < 50 ? s.top : s.bottom, Math.abs(y - 50) / 50 * 0.35);
    } else if (s.t === 'circle') {
      if ((x - s.cx) * (x - s.cx) + (y - s.cy) * (y - s.cy) <= s.r * s.r) c = s.fill;
    } else if (s.t === 'line') {
      for (var i = 1; i < s.pts.length; i++) {
        if (segDist(x, y, s.pts[i - 1], s.pts[i]) <= s.w / 2) { c = s.fill; break; }
      }
    } else if (s.t === 'poly') {
      if (insidePoly(s.pts, x, y)) c = s.fill;
    } else if (s.t === 'ellipse') {
      var dx = x - s.cx, dy = y - s.cy, co = Math.cos(-s.rot), si = Math.sin(-s.rot);
      var u = dx * co - dy * si, v = dx * si + dy * co;
      if ((u * u) / (s.rx * s.rx) + (v * v) / (s.ry * s.ry) <= 1) c = s.fill;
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
