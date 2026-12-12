// Prototype sweet drawing for Sugar Shift review sheets.
// Every sweet is drawn around (0,0) with r = half the cell size.
'use strict';

function hex(c) { c = c.replace('#', ''); return [0, 2, 4].map(function (i) { return parseInt(c.substr(i, 2), 16); }); }
function rgb(a) { return 'rgb(' + a.map(function (v) { return Math.round(Math.max(0, Math.min(255, v))); }).join(',') + ')'; }
function mix(c, d, t) { var a = hex(c), b = hex(d); return rgb(a.map(function (v, i) { return v + (b[i] - v) * t; })); }
function light(c, t) { return mix(c, '#ffffff', t); }
function dark(c, t) { return mix(c, '#2a1408', t); }

// Matte 3D shading: soft light from the top-left, darker toward the lower-right edge. No highlight spot.
function grad(ctx, r, base, cx, cy, rad) {
  cx = cx || 0; cy = cy || 0; rad = rad || r;
  var g = ctx.createRadialGradient(cx - rad * 0.38, cy - rad * 0.42, rad * 0.05, cx, cy, rad * 1.25);
  g.addColorStop(0, light(base, 0.28));
  g.addColorStop(0.5, base);
  g.addColorStop(1, dark(base, 0.38));
  return g;
}
// Shade overlay for pieces painted in several colors (swirls): clip to the shape first.
function overlay(ctx, r, cx, cy, rad) {
  cx = cx || 0; cy = cy || 0; rad = rad || r;
  var g = ctx.createRadialGradient(cx - rad * 0.38, cy - rad * 0.42, rad * 0.05, cx, cy, rad * 1.2);
  g.addColorStop(0, 'rgba(255,255,255,0.28)');
  g.addColorStop(0.45, 'rgba(255,255,255,0)');
  g.addColorStop(0.8, 'rgba(40,15,0,0.12)');
  g.addColorStop(1, 'rgba(40,15,0,0.38)');
  ctx.fillStyle = g;
  ctx.fillRect(cx - rad * 1.3, cy - rad * 1.3, rad * 2.6, rad * 2.6);
}
function gloss(ctx, x, y, rx, ry, rot, a) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0);
  var g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, 'rgba(255,255,255,' + (a || 0.85) + ')'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.scale(1, ry / rx); ctx.beginPath(); ctx.arc(0, 0, rx, 0, 7); ctx.fillStyle = g; ctx.fill(); ctx.restore();
}
function rand(seed) { return function () { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; }
function sprinkle(ctx, x, y, len, w, ang, col) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  ctx.lineCap = 'round';
  ctx.strokeStyle = dark(col, 0.35); ctx.lineWidth = w * 1.25;
  ctx.beginPath(); ctx.moveTo(-len / 2, w * 0.15); ctx.lineTo(len / 2, w * 0.15); ctx.stroke();
  ctx.strokeStyle = col; ctx.lineWidth = w;
  ctx.beginPath(); ctx.moveTo(-len / 2, 0); ctx.lineTo(len / 2, 0); ctx.stroke();
  ctx.restore();
}
function starPath(ctx, R, ri) {
  ctx.beginPath();
  for (var i = 0; i < 10; i++) {
    var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? ri : R;
    ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
}
function fillRound(ctx, style, lw) { ctx.fillStyle = style; ctx.strokeStyle = style; ctx.lineJoin = 'round'; ctx.lineWidth = lw; ctx.fill(); ctx.stroke(); }

var RAINBOW = ['#ef5b7a', '#f7c64a', '#5bb8ef', '#7fd36b', '#ffffff', '#b07fe0'];

var SWEETS = {
  cookie: { name: 'Star cookie', col: '#f2c94c', draw: function (ctx, r) {
    var beige = '#d6a466';
    ctx.save(); ctx.translate(0, r * 0.08); starPath(ctx, r * 0.86, r * 0.47); fillRound(ctx, dark(beige, 0.35), r * 0.2); ctx.restore();
    starPath(ctx, r * 0.86, r * 0.47); fillRound(ctx, grad(ctx, r, beige), r * 0.2);
    ctx.save(); ctx.translate(0, -r * 0.02);
    starPath(ctx, r * 0.64, r * 0.36); fillRound(ctx, grad(ctx, r * 0.8, '#f7f1e6'), r * 0.14);
    ctx.save(); starPath(ctx, r * 0.64, r * 0.36); ctx.clip();
    var R = rand(5), gl = ['#f5c518', '#f9d94a', '#e8a910', '#fff3a0'];
    for (var i = 0; i < 110; i++) {
      var x = (R() * 2 - 1) * r * 0.62, y = (R() * 2 - 1) * r * 0.62, d = r * (0.022 + R() * 0.03);
      ctx.fillStyle = gl[i % 4]; ctx.beginPath(); ctx.arc(x, y, d, 0, 7); ctx.fill();
    }
    [[-0.2, -0.15], [0.22, 0.05], [0.02, -0.4], [-0.1, 0.28]].forEach(function (q) { // glints
      ctx.save(); ctx.translate(q[0] * r, q[1] * r); ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.moveTo(0, -r * 0.1); ctx.lineTo(r * 0.025, 0); ctx.lineTo(0, r * 0.1); ctx.lineTo(-r * 0.025, 0); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-r * 0.07, 0); ctx.lineTo(0, r * 0.02); ctx.lineTo(r * 0.07, 0); ctx.lineTo(0, -r * 0.02); ctx.closePath(); ctx.fill(); ctx.restore();
    });
    ctx.restore();
    ctx.restore();
  } },
  donut: { name: 'Donut', col: '#6b3b22', draw: function (ctx, r) {
    var dough = '#d99a58', k = 0.74, cy = -r * 0.1;
    function ring(R1, R2, wav, drip) {
      ctx.beginPath();
      for (var i = 0; i <= 96; i++) {
        var a = i / 96 * Math.PI * 2, w = R2 * (1 + (wav ? 0.045 * Math.sin(a * 7) + 0.025 * Math.sin(a * 3 + 1) : 0));
        var d = drip && Math.sin(a) > 0.2 ? Math.max(0, Math.sin(a * 5 + 0.6)) * r * 0.22 : 0;
        ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * w, Math.sin(a) * w + d);
      }
      ctx.closePath();
      for (i = 0; i <= 64; i++) { a = -i / 64 * Math.PI * 2; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * R1, Math.sin(a) * R1); }
      ctx.closePath();
    }
    function tube(R1, R2, base) { // radial shading across the tube: dark at both edges, lit on the crown
      var g = ctx.createRadialGradient(0, 0, R1, 0, 0, R2);
      g.addColorStop(0, dark(base, 0.5)); g.addColorStop(0.42, light(base, 0.18)); g.addColorStop(0.7, base); g.addColorStop(1, dark(base, 0.45));
      return g;
    }
    for (var t = 0.22; t > 0; t -= 0.03) { ctx.save(); ctx.translate(0, cy + r * t); ctx.scale(1, k); ring(r * 0.3, r * 0.9); ctx.fillStyle = mix(dough, '#2a1408', 0.25 + t); ctx.fill('evenodd'); ctx.restore(); }
    ctx.save(); ctx.translate(0, cy + r * 0.22); ctx.scale(1, k); ring(r * 0.3, r * 0.9); ctx.fillStyle = dark(dough, 0.35); ctx.fill('evenodd'); ctx.restore();
    ctx.save(); ctx.translate(0, cy); ctx.scale(1, k);
    ring(r * 0.3, r * 0.9); ctx.fillStyle = tube(r * 0.3, r * 0.9, dough); ctx.fill('evenodd');
    ring(r * 0.36, r * 0.78, true, true); ctx.fillStyle = tube(r * 0.36, r * 0.84, '#6b3b22'); ctx.fill('evenodd');
    ctx.save(); ctx.translate(-r * 0.1, -r * 0.14); ctx.beginPath(); ctx.ellipse(0, 0, r * 0.38, r * 0.12, -0.5, 0, 7); ctx.fillStyle = 'rgba(255,230,200,0.12)'; ctx.fill(); ctx.restore();
    var R = rand(7);
    for (var i = 0; i < 16; i++) {
      var a = i / 16 * Math.PI * 2 + R() * 0.3, rr = r * (i % 2 ? 0.48 : 0.64);
      sprinkle(ctx, Math.cos(a) * rr, Math.sin(a) * rr, r * 0.16, r * 0.085, R() * 3, RAINBOW[i % 6]);
    }
    ctx.restore();
  } },
  macaron: { name: 'Macaron', col: '#f294b4', draw: function (ctx, r) {
    var pink = '#f08fb0';
    // bottom shell
    ctx.beginPath(); ctx.ellipse(0, r * 0.24, r * 0.86, r * 0.52, 0, 0, Math.PI); ctx.quadraticCurveTo(0, r * 0.18, r * 0.86, r * 0.24); ctx.closePath();
    ctx.fillStyle = grad(ctx, r, pink, 0, r * 0.4, r * 0.9); ctx.fill();
    // filling
    ctx.beginPath(); ctx.ellipse(0, r * 0.08, r * 0.8, r * 0.17, 0, 0, Math.PI * 2);
    ctx.fillStyle = grad(ctx, r, '#fbf1e2', 0, r * 0.08, r * 0.8); ctx.fill();
    // feet (ruffled edge under the top shell)
    for (var i = -7; i <= 7; i++) {
      ctx.beginPath(); ctx.arc(i * r * 0.11, -r * 0.06 + Math.abs(i) * Math.abs(i) * r * 0.0016, r * 0.075, 0, Math.PI * 2);
      ctx.fillStyle = dark(pink, 0.12); ctx.fill();
    }
    // top shell
    ctx.beginPath(); ctx.ellipse(0, -r * 0.1, r * 0.88, r * 0.66, 0, Math.PI, Math.PI * 2); ctx.quadraticCurveTo(0, -r * 0.0, -r * 0.88, -r * 0.1); ctx.closePath();
    ctx.fillStyle = grad(ctx, r, pink, 0, -r * 0.3, r * 0.9); ctx.fill();
  } },
  mint: { name: 'Peppermint', col: '#d8323c', draw: function (ctx, r) {
    swirlDisc(ctx, r * 0.88, ['#d8323c', '#f8f4ee'], 8, 1.1);
    ctx.beginPath(); ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(120,20,20,0.35)'; ctx.lineWidth = r * 0.05; ctx.stroke();
  } },
  gumdrop: { name: 'Gumdrop', col: '#8f52c8', draw: function (ctx, r) {
    var g = '#8f52c8';
    function shape() {
      ctx.beginPath(); ctx.moveTo(-r * 0.62, r * 0.74); ctx.lineTo(r * 0.62, r * 0.74);
      ctx.quadraticCurveTo(r * 0.9, r * 0.74, r * 0.84, r * 0.46);
      ctx.bezierCurveTo(r * 0.72, -r * 0.2, r * 0.48, -r * 0.8, 0, -r * 0.8);
      ctx.bezierCurveTo(-r * 0.48, -r * 0.8, -r * 0.72, -r * 0.2, -r * 0.84, r * 0.46);
      ctx.quadraticCurveTo(-r * 0.9, r * 0.74, -r * 0.62, r * 0.74); ctx.closePath();
    }
    shape(); ctx.fillStyle = grad(ctx, r, g, 0, -r * 0.05, r * 0.95); ctx.fill();
    ctx.save(); shape(); ctx.clip();
    var R = rand(3);
    for (var i = 0; i < 40; i++) {
      var x = (R() * 2 - 1) * r * 0.85, y = (R() * 1.6 - 0.8) * r, s = r * (0.035 + R() * 0.04);
      ctx.fillStyle = 'rgba(255,255,255,' + (0.45 + R() * 0.4) + ')';
      ctx.save(); ctx.translate(x, y); ctx.rotate(R() * 2); ctx.fillRect(-s / 2, -s / 2, s, s); ctx.restore();
    }
    ctx.restore();
  } },
  cupcake: { name: 'Cupcake', col: '#4f8fe0', draw: function (ctx, r) {
    // cup with pleats
    ctx.beginPath(); ctx.moveTo(-r * 0.72, r * 0.12); ctx.lineTo(r * 0.72, r * 0.12); ctx.lineTo(r * 0.52, r * 0.86); ctx.lineTo(-r * 0.52, r * 0.86); ctx.closePath();
    ctx.fillStyle = grad(ctx, r, '#eee6da', 0, r * 0.5, r * 0.8); ctx.fill();
    ctx.save(); ctx.clip();
    ctx.strokeStyle = 'rgba(120,95,70,0.3)'; ctx.lineWidth = r * 0.04;
    for (var i = -4; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(i * r * 0.17, r * 0.12); ctx.lineTo(i * r * 0.125, r * 0.86); ctx.stroke(); }
    ctx.restore();
    var p = '#4f8fe0';
    [[0, r * 0.1, r * 0.86, r * 0.27], [0, -r * 0.22, r * 0.66, r * 0.24], [0, -r * 0.5, r * 0.44, r * 0.2]].forEach(function (e) {
      ctx.beginPath(); ctx.ellipse(e[0], e[1] + r * 0.05, e[2], e[3], 0, 0, Math.PI * 2); ctx.fillStyle = dark(p, 0.3); ctx.fill();
      ctx.beginPath(); ctx.ellipse(e[0], e[1], e[2], e[3], 0, 0, Math.PI * 2); ctx.fillStyle = grad(ctx, r, p, e[0], e[1], e[2]); ctx.fill();
    });
    ctx.beginPath(); ctx.moveTo(-r * 0.2, -r * 0.6); ctx.quadraticCurveTo(0, -r * 0.95, r * 0.12, -r * 0.88); ctx.quadraticCurveTo(r * 0.05, -r * 0.7, r * 0.22, -r * 0.6); ctx.closePath();
    ctx.fillStyle = grad(ctx, r, p, 0, -r * 0.7, r * 0.3); ctx.fill();
  } },
  cotton: { name: 'Cotton candy', col: '#f283b6', draw: function (ctx, r) {
    ctx.beginPath(); ctx.moveTo(-r * 0.3, r * 0.15); ctx.lineTo(r * 0.3, r * 0.15); ctx.lineTo(0, r * 0.95); ctx.closePath();
    ctx.fillStyle = grad(ctx, r, '#f1ebe0', 0, r * 0.5, r * 0.5); ctx.fill();
    ctx.save(); ctx.clip(); ctx.strokeStyle = 'rgba(242,131,182,0.6)'; ctx.lineWidth = r * 0.07;
    for (var i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-r * 0.4, r * (0.2 + i * 0.2)); ctx.lineTo(r * 0.4, r * (0.05 + i * 0.2)); ctx.stroke(); }
    ctx.restore();
    var b = '#f283b6';
    [[-0.24, -0.62, 0.3], [0.24, -0.62, 0.3], [-0.5, -0.28, 0.32], [0.5, -0.28, 0.32], [0, -0.38, 0.42], [-0.26, 0.04, 0.3], [0.26, 0.04, 0.3], [0, -0.76, 0.22]].forEach(function (c) {
      ctx.beginPath(); ctx.arc(c[0] * r, c[1] * r, c[2] * r, 0, Math.PI * 2); ctx.fillStyle = grad(ctx, r, b, c[0] * r, c[1] * r, c[2] * r * 1.4); ctx.fill();
    });
  } },
  bear: { name: 'Gummy bear', col: '#3cb44a', draw: function (ctx, r) {
    var o = '#3cb44a';
    function shape() {
      ctx.beginPath();
      function c(x, y, rr) { ctx.moveTo(x * r + rr * r, y * r); ctx.arc(x * r, y * r, rr * r, 0, Math.PI * 2); }
      function e(x, y, rx, ry, rot) { ctx.moveTo(x * r + rx * r * Math.cos(rot), y * r + rx * r * Math.sin(rot)); ctx.ellipse(x * r, y * r, rx * r, ry * r, rot, 0, Math.PI * 2); }
      c(-0.3, -0.66, 0.15); c(0.3, -0.66, 0.15); e(0, -0.36, 0.4, 0.33, 0);
      e(0, 0.24, 0.52, 0.42, 0); e(-0.5, 0.08, 0.17, 0.22, 0.7); e(0.5, 0.08, 0.17, 0.22, -0.7);
      e(-0.32, 0.64, 0.22, 0.17, 0); e(0.32, 0.64, 0.22, 0.17, 0);
    }
    // translucent jelly: darker rim, glowing core
    shape(); var g = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r * 0.95);
    g.addColorStop(0, light(o, 0.35)); g.addColorStop(0.6, o); g.addColorStop(1, dark(o, 0.35));
    ctx.globalAlpha = 0.92; ctx.fillStyle = g; ctx.fill(); ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(20,70,20,0.25)';
    ctx.beginPath(); ctx.arc(-r * 0.14, -r * 0.4, r * 0.045, 0, 7); ctx.arc(r * 0.14, -r * 0.4, r * 0.045, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, -r * 0.27, r * 0.08, r * 0.055, 0, 0, 7); ctx.fill();
    gloss(ctx, -r * 0.18, -r * 0.55, r * 0.14, r * 0.07, -0.5);
    gloss(ctx, -r * 0.24, r * 0.08, r * 0.13, r * 0.06, -0.8);
    gloss(ctx, -r * 0.33, -r * 0.74, r * 0.05, r * 0.03, -0.6);
  } },
  popsicle: { name: 'Ice pop', col: '#f39232', candidate: true, draw: function (ctx, r) {
    ctx.beginPath(); ctx.moveTo(-r * 0.11, r * 0.4); ctx.lineTo(r * 0.11, r * 0.4); ctx.lineTo(r * 0.11, r * 0.86); ctx.arc(0, r * 0.86, r * 0.11, 0, Math.PI); ctx.closePath();
    ctx.fillStyle = grad(ctx, r, '#e3c088', 0, r * 0.7, r * 0.4); ctx.fill();
    var o = '#f39232';
    ctx.beginPath(); ctx.moveTo(-r * 0.46, r * 0.5); ctx.lineTo(-r * 0.46, -r * 0.4); ctx.arc(0, -r * 0.4, r * 0.46, Math.PI, 0); ctx.lineTo(r * 0.46, r * 0.5);
    ctx.quadraticCurveTo(r * 0.46, r * 0.6, r * 0.36, r * 0.6); ctx.lineTo(-r * 0.36, r * 0.6); ctx.quadraticCurveTo(-r * 0.46, r * 0.6, -r * 0.46, r * 0.5); ctx.closePath();
    ctx.fillStyle = grad(ctx, r, o, 0, -r * 0.1, r * 0.8); ctx.fill();
    ctx.strokeStyle = 'rgba(150,60,0,0.3)'; ctx.lineWidth = r * 0.05; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-r * 0.16, -r * 0.55); ctx.lineTo(-r * 0.16, r * 0.42); ctx.moveTo(r * 0.16, -r * 0.55); ctx.lineTo(r * 0.16, r * 0.42); ctx.stroke();
  } }
};

function swirlDisc(ctx, R, cols, n, twist) {
  for (var k = 0; k < n; k++) {
    var a0 = k / n * Math.PI * 2, a1 = (k + 1) / n * Math.PI * 2;
    ctx.beginPath(); ctx.moveTo(0, 0);
    for (var t = 0; t <= 1.0001; t += 0.05) ctx.lineTo(Math.cos(a0 + t * twist) * t * R, Math.sin(a0 + t * twist) * t * R);
    ctx.arc(0, 0, R, a0 + twist, a1 + twist);
    for (t = 1; t >= -0.0001; t -= 0.05) ctx.lineTo(Math.cos(a1 + t * twist) * t * R, Math.sin(a1 + t * twist) * t * R);
    ctx.closePath(); ctx.fillStyle = cols[k % cols.length]; ctx.fill();
  }
  ctx.save(); ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.clip(); overlay(ctx, R); ctx.restore();
}

var COLOR_CLEAR = {
  lollipop: { name: 'Rainbow lollipop', draw: function (ctx, r) {
    ctx.beginPath(); ctx.moveTo(-r * 0.07, 0); ctx.lineTo(r * 0.07, 0); ctx.lineTo(r * 0.07, r * 0.92); ctx.arc(0, r * 0.92, r * 0.07, 0, Math.PI); ctx.closePath();
    ctx.fillStyle = grad(ctx, r, '#f2eee8', 0, r * 0.5, r * 0.3); ctx.fill();
    ctx.save(); ctx.translate(0, -r * 0.16);
    swirlDisc(ctx, r * 0.72, ['#e9455a', '#f39a2e', '#f4cf3a', '#56b85a', '#3e8fe0', '#8a5cd0'], 6, 2.4);
    ctx.beginPath(); ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2); ctx.strokeStyle = '#fbf7f0'; ctx.lineWidth = r * 0.08; ctx.stroke();
    ctx.restore();
  } },
  crystal: { name: 'Sugar crystal', draw: function (ctx, r) {
    var cols = ['#f07a8e', '#f6ad5a', '#f6dc6a', '#7ccb78', '#6aaef0', '#a585e0'];
    var outer = [], inner = [];
    for (var i = 0; i < 6; i++) {
      var a = -Math.PI / 2 + i * Math.PI / 3;
      outer.push([Math.cos(a) * r * 0.86, Math.sin(a) * r * 0.86]); inner.push([Math.cos(a) * r * 0.44, Math.sin(a) * r * 0.44 - r * 0.04]);
    }
    for (i = 0; i < 6; i++) {
      var j = (i + 1) % 6;
      ctx.beginPath(); ctx.moveTo(outer[i][0], outer[i][1]); ctx.lineTo(outer[j][0], outer[j][1]); ctx.lineTo(inner[j][0], inner[j][1]); ctx.lineTo(inner[i][0], inner[i][1]); ctx.closePath();
      var sh = [0.2, 0.05, -0.12, -0.25, -0.12, 0.08][i];
      ctx.fillStyle = sh > 0 ? light(cols[i], sh) : dark(cols[i], -sh); ctx.fill();
    }
    ctx.beginPath(); inner.forEach(function (p, k) { ctx[k ? 'lineTo' : 'moveTo'](p[0], p[1]); }); ctx.closePath();
    var g = ctx.createLinearGradient(-r * 0.4, -r * 0.4, r * 0.4, r * 0.4);
    cols.forEach(function (c, k) { g.addColorStop(k / 5, light(c, 0.35)); });
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = r * 0.03; ctx.lineJoin = 'round';
    for (i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(outer[i][0], outer[i][1]); ctx.lineTo(inner[i][0], inner[i][1]); ctx.stroke(); }
  } }
};

// Special marks drawn over/around a sweet.
function lineMarks(ctx, r, vertical) {
  ctx.save(); if (vertical) ctx.rotate(Math.PI / 2);
  [-1, 1].forEach(function (s) {
    [0.0, 0.2].forEach(function (off, k) {
      var x = s * r * (0.7 + off);
      ctx.beginPath(); ctx.moveTo(x - s * r * 0.13, -r * 0.2); ctx.lineTo(x + s * r * 0.05, 0); ctx.lineTo(x - s * r * 0.13, r * 0.2);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(60,25,5,0.75)'; ctx.lineWidth = r * 0.17; ctx.stroke();
      ctx.strokeStyle = k ? '#fff1b8' : '#ffffff'; ctx.lineWidth = r * 0.09; ctx.stroke();
    });
  });
  ctx.restore();
}
function fuse(ctx, r) {
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(r * 0.38, -r * 0.5); ctx.quadraticCurveTo(r * 0.52, -r * 0.88, r * 0.78, -r * 0.8);
  ctx.strokeStyle = '#3b2414'; ctx.lineWidth = r * 0.12; ctx.stroke();
  ctx.strokeStyle = '#8a6a4a'; ctx.lineWidth = r * 0.05; ctx.stroke();
  // spark
  ctx.save(); ctx.translate(r * 0.8, -r * 0.8);
  for (var i = 0; i < 8; i++) {
    var a = i * Math.PI / 4 + 0.2, l = r * (i % 2 ? 0.17 : 0.26);
    ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * 0.06, Math.sin(a) * r * 0.06); ctx.lineTo(Math.cos(a) * l, Math.sin(a) * l);
    ctx.strokeStyle = i % 2 ? '#ffb02e' : '#ffe066'; ctx.lineWidth = r * 0.06; ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(0, 0, r * 0.08, 0, 7); ctx.fillStyle = '#fff6c8'; ctx.fill();
  ctx.restore();
}


// Hard-candy specials: glassy, shiny, colorless (not tied to any sweet).
function capsule(ctx, hl, hw) {
  ctx.beginPath(); ctx.moveTo(-hl, -hw); ctx.lineTo(hl, -hw); ctx.arc(hl, 0, hw, -Math.PI / 2, Math.PI / 2); ctx.lineTo(-hl, hw); ctx.arc(-hl, 0, hw, Math.PI / 2, Math.PI * 1.5); ctx.closePath();
}
function twistStick(ctx, r, vertical) {
  ctx.save(); if (vertical) ctx.rotate(Math.PI / 2);
  var hl = r * 0.56, hw = r * 0.34, base = vertical ? '#22b3a6' : '#e8b030';
  capsule(ctx, hl, hw);
  var g = ctx.createLinearGradient(0, -hw, 0, hw);
  g.addColorStop(0, light(base, 0.35)); g.addColorStop(0.45, base); g.addColorStop(1, dark(base, 0.35));
  ctx.fillStyle = g; ctx.fill();
  ctx.save(); capsule(ctx, hl, hw); ctx.clip();
  ctx.lineCap = 'round';
  [-0.5, 0, 0.5].forEach(function (f, k) {
    ctx.strokeStyle = k === 1 ? 'rgba(255,255,255,0.75)' : 'rgba(255,245,215,0.5)'; ctx.lineWidth = r * (k === 1 ? 0.09 : 0.06);
    ctx.beginPath(); ctx.moveTo(-hl - hw * 0.6, f * hw); ctx.lineTo(hl + hw * 0.6, f * hw); ctx.stroke();
  });
  ctx.restore();
  // pointed caps show the firing direction
  [-1, 1].forEach(function (sg) {
    ctx.beginPath(); ctx.moveTo(sg * (hl + hw * 0.55), -hw * 0.38); ctx.lineTo(sg * (hl + hw * 0.95), 0); ctx.lineTo(sg * (hl + hw * 0.55), hw * 0.38);
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = r * 0.06; ctx.lineJoin = 'round'; ctx.stroke();
  });
  capsule(ctx, hl, hw); ctx.strokeStyle = dark(base, 0.3); ctx.lineWidth = r * 0.035; ctx.stroke();
  gloss(ctx, -r * 0.1, -hw * 0.55, hl * 0.9, hw * 0.18, 0, 0.9);
  ctx.restore();
}
function drop(ctx, r, base, rad) {
  ctx.beginPath(); ctx.arc(0, 0, rad, 0, 7);
  var g = ctx.createRadialGradient(-rad * 0.3, -rad * 0.35, rad * 0.1, 0, 0, rad);
  g.addColorStop(0, light(base, 0.3)); g.addColorStop(0.65, base); g.addColorStop(1, dark(base, 0.4));
  ctx.fillStyle = g; ctx.fill();
}
Object.assign(COLOR_CLEAR, {
  stickH: { name: 'Twist stick (row)', draw: function (ctx, r) { twistStick(ctx, r, false); } },
  stickV: { name: 'Twist stick (column)', draw: function (ctx, r) { twistStick(ctx, r, true); } },
  cinnamon: { name: 'Orange drop', draw: function (ctx, r) {
    drop(ctx, r, '#f07a1a', r * 0.84);
    var R = rand(11); ctx.fillStyle = 'rgba(140,50,0,0.3)';
    for (var i = 0; i < 14; i++) { var a = R() * 7, d = R() * r * 0.6; ctx.beginPath(); ctx.arc(Math.cos(a) * d, Math.sin(a) * d, r * 0.03, 0, 7); ctx.fill(); }
    gloss(ctx, -r * 0.26, -r * 0.34, r * 0.24, r * 0.12, -0.6, 0.9); gloss(ctx, r * 0.3, r * 0.36, r * 0.08, r * 0.04, -0.6, 0.5);
  } },
  jawbreaker: { name: 'Jawbreaker', draw: function (ctx, r) {
    var cols = ['#fbe9cf', '#f4a340', '#fff6e6', '#e8661a', '#fde3b8'];
    drop(ctx, r, '#f07a1a', r * 0.84);
    ctx.save(); ctx.beginPath(); ctx.arc(0, 0, r * 0.84, 0, 7); ctx.clip();
    cols.forEach(function (c, k) { var rr = r * (0.7 - k * 0.13); ctx.beginPath(); ctx.arc(r * 0.06 * (k + 1) * 0.5, r * 0.06 * (k + 1) * 0.5, rr, 0, 7); ctx.fillStyle = c; ctx.fill(); });
    overlay(ctx, r * 0.84);
    ctx.restore();
    gloss(ctx, -r * 0.26, -r * 0.36, r * 0.22, r * 0.1, -0.6, 0.85);
  } },
  cherrybomb: { name: 'Fuse drop', draw: function (ctx, r) {
    ctx.save(); ctx.translate(-r * 0.06, r * 0.08); COLOR_CLEAR.cinnamon.draw(ctx, r * 0.88); ctx.restore(); fuse(ctx, r);
  } }
});
function shapedDrop(ctx, r, path, base) {
  path(); var g = ctx.createRadialGradient(-r * 0.25, -r * 0.3, r * 0.1, 0, 0, r * 0.95);
  g.addColorStop(0, light(base, 0.32)); g.addColorStop(0.6, base); g.addColorStop(1, dark(base, 0.4));
  ctx.fillStyle = g; ctx.fill();
  path(); ctx.strokeStyle = dark(base, 0.3); ctx.lineWidth = r * 0.035; ctx.stroke();
}
function cushionPath(ctx, r) { return function () {
  var h = r * 0.66, c = r * 0.3; ctx.beginPath();
  ctx.moveTo(-h + c, -h); ctx.quadraticCurveTo(0, -h - r * 0.08, h - c, -h); ctx.quadraticCurveTo(h, -h, h, -h + c);
  ctx.quadraticCurveTo(h + r * 0.08, 0, h, h - c); ctx.quadraticCurveTo(h, h, h - c, h);
  ctx.quadraticCurveTo(0, h + r * 0.08, -h + c, h); ctx.quadraticCurveTo(-h, h, -h, h - c);
  ctx.quadraticCurveTo(-h - r * 0.08, 0, -h, -h + c); ctx.quadraticCurveTo(-h, -h, -h + c, -h); ctx.closePath();
}; }
function flamePath(ctx, r) { return function () {
  ctx.beginPath(); ctx.moveTo(0, -r * 0.9);
  ctx.bezierCurveTo(r * 0.25, -r * 0.5, r * 0.78, -r * 0.15, r * 0.7, r * 0.3);
  ctx.bezierCurveTo(r * 0.62, r * 0.78, -r * 0.62, r * 0.78, -r * 0.7, r * 0.3);
  ctx.bezierCurveTo(-r * 0.78, -r * 0.15, -r * 0.25, -r * 0.5, 0, -r * 0.9); ctx.closePath();
}; }
function heartPath(ctx, r) { return function () {
  ctx.beginPath(); ctx.moveTo(0, r * 0.8);
  ctx.bezierCurveTo(-r * 0.3, r * 0.55, -r * 0.88, r * 0.2, -r * 0.82, -r * 0.25);
  ctx.bezierCurveTo(-r * 0.76, -r * 0.72, -r * 0.18, -r * 0.78, 0, -r * 0.36);
  ctx.bezierCurveTo(r * 0.18, -r * 0.78, r * 0.76, -r * 0.72, r * 0.82, -r * 0.25);
  ctx.bezierCurveTo(r * 0.88, r * 0.2, r * 0.3, r * 0.55, 0, r * 0.8); ctx.closePath();
}; }
function sparkAt(ctx, r, x, y) {
  ctx.save(); ctx.translate(x, y); ctx.lineCap = 'round';
  for (var i = 0; i < 8; i++) {
    var a = i * Math.PI / 4 + 0.2, l = r * (i % 2 ? 0.17 : 0.26);
    ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * 0.06, Math.sin(a) * r * 0.06); ctx.lineTo(Math.cos(a) * l, Math.sin(a) * l);
    ctx.strokeStyle = i % 2 ? '#ffb02e' : '#ffe066'; ctx.lineWidth = r * 0.06; ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(0, 0, r * 0.08, 0, 7); ctx.fillStyle = '#fff6c8'; ctx.fill(); ctx.restore();
}
Object.assign(COLOR_CLEAR, {
  bombCushion: { draw: function (ctx, r) {
    ctx.save(); ctx.translate(-r * 0.06, r * 0.1); shapedDrop(ctx, r, cushionPath(ctx, r * 0.95), '#f07a1a');
    ctx.strokeStyle = 'rgba(255,240,210,0.6)'; ctx.lineWidth = r * 0.05; ctx.beginPath(); ctx.moveTo(-r * 0.4, -r * 0.4); ctx.lineTo(r * 0.4, r * 0.4); ctx.moveTo(r * 0.4, -r * 0.4); ctx.lineTo(-r * 0.4, r * 0.4); ctx.stroke();
    gloss(ctx, -r * 0.28, -r * 0.36, r * 0.22, r * 0.08, -0.4, 0.85); ctx.restore(); fuse(ctx, r);
  } },
  bombFlame: { draw: function (ctx, r) {
    ctx.save(); ctx.translate(0, r * 0.08); shapedDrop(ctx, r, flamePath(ctx, r * 0.95), '#f07a1a');
    gloss(ctx, -r * 0.22, -r * 0.05, r * 0.2, r * 0.08, -1.0, 0.85); ctx.restore();
    sparkAt(ctx, r, 0, -r * 0.82);
  } },
  bombHeart: { draw: function (ctx, r) {
    ctx.save(); ctx.translate(-r * 0.06, r * 0.08); shapedDrop(ctx, r, heartPath(ctx, r * 0.95), '#f07a1a');
    gloss(ctx, -r * 0.4, -r * 0.3, r * 0.18, r * 0.08, -0.6, 0.85); ctx.restore(); fuse(ctx, r);
  } }
});
// "Sweet inside the candy": glass candy with a small sweet inside (keeps the sweet's color).
function inside(kind, shape) { return { draw: function (ctx, r) {
  if (shape === 'stick') {
    ctx.save(); capsule(ctx, r * 0.56, r * 0.4); ctx.fillStyle = 'rgba(255,215,120,0.35)'; ctx.fill(); ctx.restore();
    ctx.save(); ctx.scale(0.5, 0.5); SWEETS[kind].draw(ctx, r); ctx.restore();
    ctx.save(); capsule(ctx, r * 0.56, r * 0.4); ctx.clip();
    ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = r * 0.06; [-0.75, 0.75].forEach(function (f) { ctx.beginPath(); ctx.moveTo(-r, f * r * 0.4); ctx.lineTo(r, f * r * 0.4); ctx.stroke(); });
    ctx.restore();
    capsule(ctx, r * 0.56, r * 0.4); ctx.strokeStyle = '#c08a20'; ctx.lineWidth = r * 0.06; ctx.stroke();
    gloss(ctx, -r * 0.1, -r * 0.28, r * 0.5, r * 0.06, 0, 0.9);
  } else {
    ctx.save(); ctx.translate(-r * 0.06, r * 0.1);
    ctx.beginPath(); ctx.arc(0, 0, r * 0.8, 0, 7); ctx.fillStyle = 'rgba(240,122,26,0.3)'; ctx.fill();
    ctx.save(); ctx.scale(0.55, 0.55); SWEETS[kind].draw(ctx, r); ctx.restore();
    ctx.beginPath(); ctx.arc(0, 0, r * 0.8, 0, 7); ctx.strokeStyle = '#e06a10'; ctx.lineWidth = r * 0.09; ctx.stroke();
    gloss(ctx, -r * 0.3, -r * 0.4, r * 0.24, r * 0.08, -0.6, 0.85); ctx.restore(); fuse(ctx, r);
  }
} }; }
COLOR_CLEAR.inStickCup = inside('cupcake', 'stick');
COLOR_CLEAR.inBombBear = inside('bear', 'bomb');
COLOR_CLEAR.inStickMint = inside('mint', 'stick');
COLOR_CLEAR.inBombCookie = inside('cookie', 'bomb');
var crystalDraw = COLOR_CLEAR.crystal.draw;
COLOR_CLEAR.crystal.draw = function (ctx, r) { crystalDraw(ctx, r); gloss(ctx, -r * 0.3, -r * 0.42, r * 0.2, r * 0.07, -0.5, 0.8); };
var HARD = { stickH: '#f2c040', stickV: '#2cc9b8', cinnamon: '#ff8a2a', jawbreaker: '#ff8a2a', cherrybomb: '#ff8a2a', bombCushion: '#ff8a2a', bombFlame: '#ff8a2a', bombHeart: '#ff8a2a', crystal: '#c58cff', inStickCup: '#f2c040', inBombBear: '#ff8a2a', inStickMint: '#f2c040', inBombCookie: '#ff8a2a' };


function halo(ctx, x, y, rad, rgbStr) {
  var g = ctx.createRadialGradient(x, y, 0, x, y, rad);
  g.addColorStop(0, 'rgba(' + rgbStr + ',0.9)'); g.addColorStop(0.6, 'rgba(' + rgbStr + ',0.6)'); g.addColorStop(1, 'rgba(' + rgbStr + ',0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rad, 0, 7); ctx.fill();
}
function flame(ctx, r) {
  ctx.beginPath(); ctx.moveTo(0, 0.85 * r);
  var P = [[0.45, 0.85, 0.75, 0.6, 0.72, 0.25], [0.7, -0.05, 0.62, -0.22, 0.6, -0.46], [0.47, -0.32, 0.4, -0.26, 0.34, -0.2],
    [0.36, -0.52, 0.26, -0.76, 0.06, -0.99], [-0.04, -0.72, -0.2, -0.56, -0.27, -0.46], [-0.34, -0.56, -0.46, -0.64, -0.58, -0.68],
    [-0.5, -0.4, -0.76, -0.1, -0.72, 0.25], [-0.75, 0.6, -0.45, 0.85, 0, 0.85]];
  P.forEach(function (q) { ctx.bezierCurveTo(q[0] * r, q[1] * r, q[2] * r, q[3] * r, q[4] * r, q[5] * r); });
  ctx.closePath();
}
function flameBody(ctx, r, alpha) {
  flame(ctx, r);
  var g = ctx.createRadialGradient(0, r * 0.35, r * 0.05, 0, r * 0.1, r * 1.0);
  g.addColorStop(0, 'rgba(255,222,80,' + alpha + ')'); g.addColorStop(0.45, 'rgba(255,132,24,' + alpha + ')'); g.addColorStop(1, 'rgba(232,52,22,' + alpha + ')');
  ctx.fillStyle = g; ctx.fill();
}
// Size of the sweet inside a stick (default 0.5). Cotton candy is tall, so it's a bit smaller to stay inside the glass.
var STICK_INNER = { cotton: 0.45 };
var SPECIAL_LOOK = { row: { base: '#e8b030', glow: '#f2c040' }, col: { base: '#22b3a6', glow: '#2cc9b8' }, bomb: { base: '#f07a1a', glow: '#ff8a2a' } };
function specialPiece(type, kind) { return { draw: function (ctx, r) {
  if (type === 'bomb') {
    ctx.save(); ctx.translate(0, -r * 0.02);
    flameBody(ctx, r, 0.88);
    halo(ctx, 0, r * 0.24, r * 0.5, '255,244,200');
    ctx.save(); ctx.translate(0, r * 0.24); ctx.scale(0.6, 0.6); SWEETS[kind].draw(ctx, r); ctx.restore();
    flameBody(ctx, r, 0.14);
    flame(ctx, r); ctx.strokeStyle = '#d63a14'; ctx.lineWidth = r * 0.05; ctx.lineJoin = 'round'; ctx.stroke();
    gloss(ctx, -r * 0.34, r * 0.05, r * 0.2, r * 0.07, -1.2, 0.8);
    ctx.restore();
    return;
  }
  var L = SPECIAL_LOOK[type];
  ctx.save(); if (type === 'col') ctx.rotate(Math.PI / 2);
  var hl = r * 0.5, hw = r * 0.44;
  capsule(ctx, hl, hw); var g = ctx.createLinearGradient(0, -hw, 0, hw);
  g.addColorStop(0, light(L.base, 0.1)); g.addColorStop(0.3, light(L.base, 0.78)); g.addColorStop(0.7, light(L.base, 0.78)); g.addColorStop(1, dark(L.base, 0.1));
  ctx.fillStyle = g; ctx.fill();
  ctx.save(); capsule(ctx, hl, hw); ctx.clip();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = r * 0.07; ctx.lineCap = 'round';
  [-0.78, 0.78].forEach(function (f) { ctx.beginPath(); ctx.moveTo(-hl - hw, f * hw); ctx.lineTo(hl + hw, f * hw); ctx.stroke(); });
  ctx.restore();
  ctx.restore();
  halo(ctx, 0, 0, r * 0.4, '255,255,255');
  var si = STICK_INNER[kind] || 0.5; ctx.save(); ctx.scale(si, si); SWEETS[kind].draw(ctx, r); ctx.restore();
  ctx.save(); if (type === 'col') ctx.rotate(Math.PI / 2);
  capsule(ctx, hl, hw); ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fill();
  [-1, 1].forEach(function (sg) {
    ctx.beginPath(); ctx.moveTo(sg * (hl + hw * 0.5), -hw * 0.3); ctx.lineTo(sg * (hl + hw * 0.82), 0); ctx.lineTo(sg * (hl + hw * 0.5), hw * 0.3);
    ctx.strokeStyle = dark(L.base, 0.15); ctx.lineWidth = r * 0.08; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke();
  });
  capsule(ctx, hl, hw); ctx.strokeStyle = dark(L.base, 0.25); ctx.lineWidth = r * 0.06; ctx.stroke();
  gloss(ctx, -r * 0.15, -hw * 0.6, hl * 0.9, hw * 0.14, 0, 0.9);
  ctx.restore();
} }; }
['cookie', 'donut', 'mint', 'gumdrop', 'cupcake', 'cotton', 'bear'].forEach(function (k) {
  ['row', 'col', 'bomb'].forEach(function (t) { COLOR_CLEAR[t + ':' + k] = specialPiece(t, k); HARD[t + ':' + k] = SPECIAL_LOOK[t].glow; });
});

// Render one piece into an offscreen sprite (with outline style if asked), then stamp it with a soft shadow.
function sprite(kind, size, opts) {
  opts = opts || {};
  var dpr = window.devicePixelRatio || 1, pad = Math.ceil(size * 0.15), full = size + pad * 2;
  var c = document.createElement('canvas'); c.width = c.height = full * dpr;
  var ctx = c.getContext('2d'); ctx.scale(dpr, dpr); ctx.translate(full / 2, full / 2);
  var r = size / 2, sp = opts.special;
  var body = function () {
    if (COLOR_CLEAR[kind]) { COLOR_CLEAR[kind].draw(ctx, r); return; }
    var sc = sp ? 0.8 : 1;
    ctx.save();
    if (sp === 'bomb') ctx.translate(-r * 0.06, r * 0.06);
    ctx.scale(sc, sc); SWEETS[kind].draw(ctx, r); ctx.restore();
    if (sp === 'lineH') lineMarks(ctx, r, false);
    if (sp === 'lineV') lineMarks(ctx, r, true);
    if (sp === 'bomb') fuse(ctx, r);
  };
  body();
  var out = document.createElement('canvas'); out.width = out.height = full * dpr;
  var o = out.getContext('2d');
  if (sp === 'bomb') { // glow ring sits under the outline
    o.save(); o.scale(dpr, dpr); o.translate(full / 2 - r * 0.06, full / 2 + r * 0.06);
    o.beginPath(); o.arc(0, 0, r * 0.93, 0, 7); o.fillStyle = 'rgba(255,150,40,0.3)'; o.fill();
    o.setLineDash([r * 0.16, r * 0.1]); o.strokeStyle = '#e8641c'; o.lineWidth = r * 0.07; o.stroke();
    o.restore();
  }
  if (opts.outline) {
    var t = document.createElement('canvas'); t.width = t.height = full * dpr;
    var tc = t.getContext('2d'); tc.drawImage(c, 0, 0); tc.globalCompositeOperation = 'source-in'; tc.fillStyle = opts.outline === 'muted' ? 'rgba(110,75,50,0.5)' : '#3a2314'; tc.fillRect(0, 0, t.width, t.height);
    var w = (opts.outline === 'muted' ? Math.max(1, size * 0.026) : Math.max(1.2, size * 0.035)) * dpr;
    for (var i = 0; i < 12; i++) { var a = i / 12 * Math.PI * 2; o.drawImage(t, Math.cos(a) * w, Math.sin(a) * w); }
  }
  o.drawImage(c, 0, 0);
  return { canvas: out, pad: pad, full: full };
}
function stamp(ctx, kind, x, y, size, opts) {
  var s = sprite(kind, size, opts);
  if (HARD[kind]) {
    var hc = hex(HARD[kind]);
    var hg = ctx.createRadialGradient(x, y, size * 0.15, x, y, size * 0.6);
    hg.addColorStop(0, 'rgba(' + hc + ',0.75)'); hg.addColorStop(0.6, 'rgba(' + hc + ',0.35)'); hg.addColorStop(1, 'rgba(' + hc + ',0)');
    ctx.fillStyle = hg; ctx.fillRect(x - size * 0.6, y - size * 0.6, size * 1.2, size * 1.2);
  }
  ctx.save();
  ctx.shadowColor = 'rgba(70,35,10,0.32)'; ctx.shadowBlur = size * 0.08; ctx.shadowOffsetY = size * 0.05;
  ctx.drawImage(s.canvas, x - s.full / 2, y - s.full / 2, s.full, s.full);
  ctx.restore();
}
