/*
 * A tiny rasterizer for the shapes snowman.js makes, so pictures can be made
 * without a browser: used by make_icons.js and preview.js.
 * render(shapes, view {x, y, w, h}, outW, outH) -> RGB bytes; writePNG(path, w, h, rgb).
 */
'use strict';
var fs = require('fs');
var zlib = require('zlib');
var Snowman = require('../snowman.js');

var SS = 3; // samples per pixel, each way

function rgb(c) { return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }
function lerp3(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }

function segDist(px, py, a, b) {
  var dx = b[0] - a[0], dy = b[1] - a[1], len = dx * dx + dy * dy;
  var t = len ? Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / len)) : 0;
  var x = a[0] + t * dx - px, y = a[1] + t * dy - py;
  return Math.sqrt(x * x + y * y);
}

function inPoly(px, py, pts) {
  var inside = false;
  for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    var a = pts[i], b = pts[j];
    if ((a[1] > py) !== (b[1] > py) && px < (b[0] - a[0]) * (py - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}

function render(shapes, view, outW, outH) {
  var w = outW * SS, h = outH * SS;
  var buf = new Float32Array(w * h * 3);
  var sx = view.w / w, sy = view.h / h;
  var sky = shapes[0].sky.map(rgb);
  var snowA = rgb('#ffffff'), snowB = rgb('#cfdeee');

  // Paints every sample inside the box (scene units) for which test(x, y) gives a color.
  function paint(x0, y0, x1, y1, op, test) {
    var i0 = Math.max(0, Math.floor((x0 - view.x) / sx)), i1 = Math.min(w - 1, Math.ceil((x1 - view.x) / sx));
    var j0 = Math.max(0, Math.floor((y0 - view.y) / sy)), j1 = Math.min(h - 1, Math.ceil((y1 - view.y) / sy));
    for (var j = j0; j <= j1; j++) {
      var y = view.y + (j + 0.5) * sy;
      for (var i = i0; i <= i1; i++) {
        var x = view.x + (i + 0.5) * sx;
        var c = test(x, y);
        if (!c) continue;
        var k = (j * w + i) * 3;
        buf[k] += (c[0] - buf[k]) * op; buf[k + 1] += (c[1] - buf[k + 1]) * op; buf[k + 2] += (c[2] - buf[k + 2]) * op;
      }
    }
  }

  function fillOf(s, x, y) {
    if (s.fill === 'sky') return lerp3(sky[0], sky[1], Math.max(0, Math.min(1, y / Snowman.G)));
    if (s.fill === 'snow') {
      var hx = s.cx - s.rx * 0.24, hy = s.cy - s.ry * 0.36;
      var d = Math.sqrt(Math.pow((x - hx) / (s.rx * 1.5), 2) + Math.pow((y - hy) / (s.ry * 1.5), 2));
      return lerp3(snowA, snowB, Math.max(0, Math.min(1, (d - 0.35) / 0.65)));
    }
    return rgb(s.fill);
  }

  function draw(s) {
    var op = s.op === undefined ? 1 : s.op;
    var hw = (s.sw || 0) / 2;
    if (s.t === 'group') { s.items.forEach(draw); return; }
    if (s.t === 'rect') {
      paint(s.x, s.y, s.x + s.w, s.y + s.h, op, function (x, y) {
        return x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h ? fillOf(s, x, y) : null;
      });
    } else if (s.t === 'ellipse') {
      var stroke = s.stroke && rgb(s.stroke), m = Math.min(s.rx, s.ry);
      paint(s.cx - s.rx - hw, s.cy - s.ry - hw, s.cx + s.rx + hw, s.cy + s.ry + hw, op, function (x, y) {
        var d = Math.sqrt(Math.pow((x - s.cx) / s.rx, 2) + Math.pow((y - s.cy) / s.ry, 2));
        if (stroke && Math.abs(d - 1) * m <= hw) return stroke;
        return d <= 1 ? fillOf(s, x, y) : null;
      });
    } else if (s.t === 'poly' || s.t === 'line') {
      var xs = s.pts.map(function (p) { return p[0]; }), ys = s.pts.map(function (p) { return p[1]; });
      var st = s.stroke && rgb(s.stroke);
      var closed = s.t === 'poly';
      paint(Math.min.apply(null, xs) - hw, Math.min.apply(null, ys) - hw, Math.max.apply(null, xs) + hw, Math.max.apply(null, ys) + hw, op, function (x, y) {
        if (st) {
          for (var i = 0; i < s.pts.length - (closed ? 0 : 1); i++) {
            if (segDist(x, y, s.pts[i], s.pts[(i + 1) % s.pts.length]) <= hw) return st;
          }
        }
        return closed && inPoly(x, y, s.pts) ? fillOf(s, x, y) : null;
      });
    } else if (s.t === 'drop') {
      var c = rgb('#7fb8ea');
      paint(s.x - 3, s.y - 4, s.x + 3, s.y + 4, 1, function (x, y) {
        return Math.pow(x - s.x, 2) + Math.pow(y - s.y - 1.2, 2) <= 6.8 || (y < s.y && y > s.y - 4 && Math.abs(x - s.x) < (y - s.y + 4) * 0.6) ? c : null;
      });
    }
  }
  shapes.forEach(draw);

  var out = Buffer.alloc(outW * outH * 3);
  for (var y = 0; y < outH; y++) {
    for (var x = 0; x < outW; x++) {
      for (var ch = 0; ch < 3; ch++) {
        var sum = 0;
        for (var a = 0; a < SS; a++) for (var b = 0; b < SS; b++) sum += buf[((y * SS + a) * w + x * SS + b) * 3 + ch];
        out[(y * outW + x) * 3 + ch] = Math.round(sum / (SS * SS));
      }
    }
  }
  return out;
}

function writePNG(path, w, h, rgbBytes) {
  var raw = Buffer.alloc((w * 3 + 1) * h);
  for (var y = 0; y < h; y++) {
    raw[y * (w * 3 + 1)] = 0;
    rgbBytes.copy(raw, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3);
  }
  var crcTable = [];
  for (var n = 0; n < 256; n++) {
    var c = n;
    for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
    crcTable[n] = c >>> 0;
  }
  function crc(bytes) {
    var c = 0xFFFFFFFF;
    for (var i = 0; i < bytes.length; i++) c = crcTable[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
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
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  fs.writeFileSync(path, Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]),
    chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))
  ]));
}

module.exports = { render: render, writePNG: writePNG };
