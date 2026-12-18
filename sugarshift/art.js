/*
 * Sugar Shift drawing: the sweets, the special candies, sugar dust and the bakery scenery.
 * Everything is drawn with the 2D canvas API (no image files). Each sweet is drawn around
 * (0, 0) with r = half its size. Pieces are drawn once into ready-made sprites ("baked"),
 * so the board only copies images while it animates.
 */
(function (root) {
  'use strict';

  // ---------- Color helpers ----------

  function hex(c) { c = c.replace('#', ''); return [0, 2, 4].map(function (i) { return parseInt(c.substr(i, 2), 16); }); }
  function rgb(a) { return 'rgb(' + a.map(function (v) { return Math.round(Math.max(0, Math.min(255, v))); }).join(',') + ')'; }
  function mix(c, d, t) { var a = hex(c), b = hex(d); return rgb(a.map(function (v, i) { return v + (b[i] - v) * t; })); }
  function light(c, t) { return mix(c, '#ffffff', t); }
  function dark(c, t) { return mix(c, '#2a1408', t); }
  function rand(seed) { return function () { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; }

  // Matte 3D shading: soft light from the top-left, darker toward the lower-right edge.
  function grad(ctx, r, base, cx, cy, rad) {
    cx = cx || 0; cy = cy || 0; rad = rad || r;
    var g = ctx.createRadialGradient(cx - rad * 0.38, cy - rad * 0.42, rad * 0.05, cx, cy, rad * 1.25);
    g.addColorStop(0, light(base, 0.28)); g.addColorStop(0.5, base); g.addColorStop(1, dark(base, 0.38));
    return g;
  }
  // Shade overlay for pieces painted in several colors (swirls): clip to the shape first.
  function overlay(ctx, r) {
    var g = ctx.createRadialGradient(-r * 0.38, -r * 0.42, r * 0.05, 0, 0, r * 1.2);
    g.addColorStop(0, 'rgba(255,255,255,0.28)'); g.addColorStop(0.45, 'rgba(255,255,255,0)');
    g.addColorStop(0.8, 'rgba(40,15,0,0.12)'); g.addColorStop(1, 'rgba(40,15,0,0.38)');
    ctx.fillStyle = g; ctx.fillRect(-r * 1.3, -r * 1.3, r * 2.6, r * 2.6);
  }
  function gloss(ctx, x, y, rx, ry, rot, a) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0);
    var g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, 'rgba(255,255,255,' + (a || 0.85) + ')'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.scale(1, ry / rx); ctx.beginPath(); ctx.arc(0, 0, rx, 0, 7); ctx.fillStyle = g; ctx.fill(); ctx.restore();
  }
  function sprinkle(ctx, x, y, len, w, ang, col) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.lineCap = 'round';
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
  function swirlDisc(ctx, R, cols, n, twist) {
    for (var k = 0; k < n; k++) {
      var a0 = k / n * Math.PI * 2, a1 = (k + 1) / n * Math.PI * 2, t;
      ctx.beginPath(); ctx.moveTo(0, 0);
      for (t = 0; t <= 1.0001; t += 0.05) ctx.lineTo(Math.cos(a0 + t * twist) * t * R, Math.sin(a0 + t * twist) * t * R);
      ctx.arc(0, 0, R, a0 + twist, a1 + twist);
      for (t = 1; t >= -0.0001; t -= 0.05) ctx.lineTo(Math.cos(a1 + t * twist) * t * R, Math.sin(a1 + t * twist) * t * R);
      ctx.closePath(); ctx.fillStyle = cols[k % cols.length]; ctx.fill();
    }
    ctx.save(); ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.clip(); overlay(ctx, R); ctx.restore();
  }
  // Rounded rectangle path (ctx.roundRect is missing on older iPhones).
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  var RAINBOW = ['#ef5b7a', '#f7c64a', '#5bb8ef', '#7fd36b', '#ffffff', '#b07fe0'];

  // ---------- The sweets ----------

  var SWEETS = {
    cookie: function (ctx, r) { // star cookie, white frosting, yellow glitter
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
      ctx.restore(); ctx.restore();
    },
    donut: function (ctx, r) { // ring donut, tilted, chocolate frosting and rainbow sprinkles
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
      function tube(R1, R2, base) {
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
        var a = i / 16 * Math.PI * 2 + R() * 0.3, rr2 = r * (i % 2 ? 0.48 : 0.64);
        sprinkle(ctx, Math.cos(a) * rr2, Math.sin(a) * rr2, r * 0.16, r * 0.085, R() * 3, RAINBOW[i % 6]);
      }
      ctx.restore();
    },
    mint: function (ctx, r) { // red-and-white peppermint swirl
      swirlDisc(ctx, r * 0.88, ['#d8323c', '#f8f4ee'], 8, 1.1);
      ctx.beginPath(); ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(120,20,20,0.35)'; ctx.lineWidth = r * 0.05; ctx.stroke();
    },
    gumdrop: function (ctx, r) { // purple gumdrop with sugar crystals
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
    },
    cupcake: function (ctx, r) { // blue frosting in a pleated cup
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
    },
    cotton: function (ctx, r) { // pink cotton candy on a striped cone
      ctx.beginPath(); ctx.moveTo(-r * 0.3, r * 0.15); ctx.lineTo(r * 0.3, r * 0.15); ctx.lineTo(0, r * 0.95); ctx.closePath();
      ctx.fillStyle = grad(ctx, r, '#f1ebe0', 0, r * 0.5, r * 0.5); ctx.fill();
      ctx.save(); ctx.clip(); ctx.strokeStyle = 'rgba(242,131,182,0.6)'; ctx.lineWidth = r * 0.07;
      for (var i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-r * 0.4, r * (0.2 + i * 0.2)); ctx.lineTo(r * 0.4, r * (0.05 + i * 0.2)); ctx.stroke(); }
      ctx.restore();
      var b = '#f283b6';
      [[-0.24, -0.62, 0.3], [0.24, -0.62, 0.3], [-0.5, -0.28, 0.32], [0.5, -0.28, 0.32], [0, -0.38, 0.42], [-0.26, 0.04, 0.3], [0.26, 0.04, 0.3], [0, -0.76, 0.22]].forEach(function (c) {
        ctx.beginPath(); ctx.arc(c[0] * r, c[1] * r, c[2] * r, 0, Math.PI * 2); ctx.fillStyle = grad(ctx, r, b, c[0] * r, c[1] * r, c[2] * r * 1.4); ctx.fill();
      });
    },
    bear: function (ctx, r) { // green gummy bear: squat, see-through, shiny
      var o = '#3cb44a';
      function shape() {
        ctx.beginPath();
        function c(x, y, rad) { ctx.moveTo(x * r + rad * r, y * r); ctx.arc(x * r, y * r, rad * r, 0, Math.PI * 2); }
        function e(x, y, rx, ry, rot) { ctx.moveTo(x * r + rx * r * Math.cos(rot), y * r + rx * r * Math.sin(rot)); ctx.ellipse(x * r, y * r, rx * r, ry * r, rot, 0, Math.PI * 2); }
        c(-0.3, -0.66, 0.15); c(0.3, -0.66, 0.15); e(0, -0.36, 0.4, 0.33, 0);
        e(0, 0.24, 0.52, 0.42, 0); e(-0.5, 0.08, 0.17, 0.22, 0.7); e(0.5, 0.08, 0.17, 0.22, -0.7);
        e(-0.32, 0.64, 0.22, 0.17, 0); e(0.32, 0.64, 0.22, 0.17, 0);
      }
      shape(); var g = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r * 0.95);
      g.addColorStop(0, light(o, 0.35)); g.addColorStop(0.6, o); g.addColorStop(1, dark(o, 0.35));
      ctx.globalAlpha = 0.92; ctx.fillStyle = g; ctx.fill(); ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(20,70,20,0.25)';
      ctx.beginPath(); ctx.arc(-r * 0.14, -r * 0.4, r * 0.045, 0, 7); ctx.arc(r * 0.14, -r * 0.4, r * 0.045, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(0, -r * 0.27, r * 0.08, r * 0.055, 0, 0, 7); ctx.fill();
      gloss(ctx, -r * 0.18, -r * 0.55, r * 0.14, r * 0.07, -0.5);
      gloss(ctx, -r * 0.24, r * 0.08, r * 0.13, r * 0.06, -0.8);
      gloss(ctx, -r * 0.33, -r * 0.74, r * 0.05, r * 0.03, -0.6);
    }
  };
  var KINDS = ['cookie', 'donut', 'mint', 'gumdrop', 'cupcake', 'cotton', 'bear'];

  // ---------- The special candies ----------

  // Sugar crystal: the color clear. Colorless (a rainbow of facets), glassy.
  function crystal(ctx, r) {
    var cols = ['#f07a8e', '#f6ad5a', '#f6dc6a', '#7ccb78', '#6aaef0', '#a585e0'], outer = [], inner = [], i;
    for (i = 0; i < 6; i++) {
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
    gloss(ctx, -r * 0.3, -r * 0.42, r * 0.2, r * 0.07, -0.5, 0.8);
  }
  function capsule(ctx, hl, hw) {
    ctx.beginPath(); ctx.moveTo(-hl, -hw); ctx.lineTo(hl, -hw); ctx.arc(hl, 0, hw, -Math.PI / 2, Math.PI / 2); ctx.lineTo(-hl, hw); ctx.arc(-hl, 0, hw, Math.PI / 2, Math.PI * 1.5); ctx.closePath();
  }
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
  // How big the sweet inside a stick is. Cotton candy is tall, so it's smaller to stay inside the glass.
  var STICK_INNER = { cotton: 0.45 };
  var LOOK = { row: { base: '#7fbf2a', glow: '#96d83a' }, col: { base: '#22b3a6', glow: '#2cc9b8' }, bomb: { base: '#f07a1a', glow: '#ff8a2a' }, crystal: { glow: '#c58cff' } };

  // A see-through hard candy with a small copy of its sweet inside: lime row stick, teal
  // column stick (the same, turned), or the flame bomb.
  function special(ctx, r, type, kind) {
    if (type === 'bomb') {
      ctx.save(); ctx.translate(0, -r * 0.02);
      flameBody(ctx, r, 0.88);
      halo(ctx, 0, r * 0.24, r * 0.5, '255,244,200');
      ctx.save(); ctx.translate(0, r * 0.24); ctx.scale(0.6, 0.6); SWEETS[kind](ctx, r); ctx.restore();
      flameBody(ctx, r, 0.14);
      flame(ctx, r); ctx.strokeStyle = '#d63a14'; ctx.lineWidth = r * 0.05; ctx.lineJoin = 'round'; ctx.stroke();
      gloss(ctx, -r * 0.34, r * 0.05, r * 0.2, r * 0.07, -1.2, 0.8);
      ctx.restore();
      return;
    }
    var L = LOOK[type], hl = r * 0.5, hw = r * 0.44, g;
    ctx.save(); if (type === 'col') ctx.rotate(Math.PI / 2);
    capsule(ctx, hl, hw); g = ctx.createLinearGradient(0, -hw, 0, hw);
    g.addColorStop(0, light(L.base, 0.1)); g.addColorStop(0.3, light(L.base, 0.78)); g.addColorStop(0.7, light(L.base, 0.78)); g.addColorStop(1, dark(L.base, 0.1));
    ctx.fillStyle = g; ctx.fill();
    ctx.save(); capsule(ctx, hl, hw); ctx.clip();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = r * 0.07; ctx.lineCap = 'round';
    [-0.78, 0.78].forEach(function (f) { ctx.beginPath(); ctx.moveTo(-hl - hw, f * hw); ctx.lineTo(hl + hw, f * hw); ctx.stroke(); });
    ctx.restore(); ctx.restore();
    halo(ctx, 0, 0, r * 0.4, '255,255,255');
    var si = STICK_INNER[kind] || 0.5;
    ctx.save(); ctx.scale(si, si); SWEETS[kind](ctx, r); ctx.restore();
    ctx.save(); if (type === 'col') ctx.rotate(Math.PI / 2);
    capsule(ctx, hl, hw); ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fill();
    [-1, 1].forEach(function (sg) {
      ctx.beginPath(); ctx.moveTo(sg * (hl + hw * 0.5), -hw * 0.3); ctx.lineTo(sg * (hl + hw * 0.82), 0); ctx.lineTo(sg * (hl + hw * 0.5), hw * 0.3);
      ctx.strokeStyle = dark(L.base, 0.15); ctx.lineWidth = r * 0.08; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke();
    });
    capsule(ctx, hl, hw); ctx.strokeStyle = dark(L.base, 0.25); ctx.lineWidth = r * 0.06; ctx.stroke();
    gloss(ctx, -r * 0.15, -hw * 0.6, hl * 0.9, hw * 0.14, 0, 0.9);
    ctx.restore();
  }

  // A piece's name: 'cookie', 'row:cookie', 'col:cookie', 'bomb:cookie' or 'crystal'.
  function pieceName(p) { return p.s === 'crystal' ? 'crystal' : p.s ? p.s + ':' + KINDS[p.k] : KINDS[p.k]; }
  function drawName(ctx, name, r) {
    if (name === 'crystal') { crystal(ctx, r); return; }
    var parts = name.split(':');
    if (parts.length === 2) special(ctx, r, parts[0], parts[1]);
    else SWEETS[name](ctx, r);
  }
  function glowOf(name) { return name === 'crystal' ? LOOK.crystal.glow : name.indexOf(':') > 0 ? LOOK[name.split(':')[0]].glow : null; }

  function makeCanvas(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }

  // A piece drawn at `size` css px, with its muted outline, soft shadow and (specials) colored
  // glow, centered in a square canvas `size * 1.5` wide. Draw it centered on its spot.
  var bakedCache = {};
  function baked(name, size, dpr) {
    var key = name + '@' + size + '@' + dpr;
    if (bakedCache[key]) return bakedCache[key];
    var full = size * 1.5, px = Math.round(full * dpr), r = size / 2;
    var body = makeCanvas(px, px), b = body.getContext('2d');
    b.scale(dpr, dpr); b.translate(full / 2, full / 2); drawName(b, name, r);
    // Muted outline: a tinted copy stamped around the piece.
    var tint = makeCanvas(px, px), t = tint.getContext('2d');
    t.drawImage(body, 0, 0); t.globalCompositeOperation = 'source-in'; t.fillStyle = 'rgba(110,75,50,0.5)'; t.fillRect(0, 0, px, px);
    var out = makeCanvas(px, px), o = out.getContext('2d'), w = Math.max(1, size * 0.026) * dpr;
    var glow = glowOf(name);
    if (glow) {
      var hc = hex(glow), cx = px / 2, hg = o.createRadialGradient(cx, cx, size * 0.15 * dpr, cx, cx, size * 0.6 * dpr);
      hg.addColorStop(0, 'rgba(' + hc + ',0.75)'); hg.addColorStop(0.6, 'rgba(' + hc + ',0.35)'); hg.addColorStop(1, 'rgba(' + hc + ',0)');
      o.fillStyle = hg; o.fillRect(0, 0, px, px);
    }
    var shaped = makeCanvas(px, px), sctx = shaped.getContext('2d');
    for (var i = 0; i < 12; i++) { var a = i / 12 * Math.PI * 2; sctx.drawImage(tint, Math.cos(a) * w, Math.sin(a) * w); }
    sctx.drawImage(body, 0, 0);
    o.save(); o.shadowColor = 'rgba(70,35,10,0.32)'; o.shadowBlur = size * 0.08 * dpr; o.shadowOffsetY = size * 0.05 * dpr;
    o.drawImage(shaped, 0, 0); o.restore();
    bakedCache[key] = out;
    return out;
  }
  function clearCache() { bakedCache = {}; }

  // A piece as a small canvas element for buttons and labels (`size` css px).
  function icon(name, size) {
    var dpr = window.devicePixelRatio || 1, img = baked(name, size, dpr), full = size * 1.5;
    var c = makeCanvas(full * dpr, full * dpr);
    c.style.width = c.style.height = full + 'px';
    c.getContext('2d').drawImage(img, 0, 0);
    return c;
  }

  // ---------- Sugar dust ----------

  // Powdered sugar on a spot (1 or 2 layers), behind the sweet: white to lavender, speckled,
  // with a lavender edge. Two layers are thicker and raised, with a double edge.
  function dust(x, X, Y, C, layers, seed) {
    var R = rand(seed * 977 + 13), i = C * 0.05, thick = layers > 1;
    x.save();
    rr(x, X + i, Y + i, C - 2 * i, C - 2 * i, C * 0.22);
    if (thick) { x.shadowColor = 'rgba(110,80,120,0.4)'; x.shadowBlur = C * 0.1; x.shadowOffsetY = C * 0.05; }
    var g = x.createRadialGradient(X + C * 0.4, Y + C * 0.36, C * 0.05, X + C / 2, Y + C / 2, C * 0.72);
    if (thick) { g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#e6def0'); }
    else { g.addColorStop(0, 'rgba(255,255,255,0.92)'); g.addColorStop(1, 'rgba(240,236,248,0.85)'); }
    x.fillStyle = g; x.fill();
    x.restore();
    x.save(); rr(x, X + i, Y + i, C - 2 * i, C - 2 * i, C * 0.22); x.clip();
    for (var k = 0; k < (thick ? 80 : 50); k++) {
      var px = X + i + R() * (C - 2 * i), py = Y + i + R() * (C - 2 * i), d = C * (0.012 + R() * 0.022);
      x.fillStyle = R() < 0.5 ? 'rgba(150,130,175,' + (thick ? 0.5 : 0.35) + ')' : '#ffffff';
      x.beginPath(); x.arc(px, py, d, 0, 7); x.fill();
    }
    x.restore();
    rr(x, X + i, Y + i, C - 2 * i, C - 2 * i, C * 0.22);
    x.strokeStyle = thick ? 'rgba(140,110,170,0.85)' : 'rgba(160,140,190,0.6)'; x.lineWidth = thick ? C * 0.06 : C * 0.035; x.stroke();
    if (thick) { rr(x, X + i * 2.6, Y + i * 2.6, C - 5.2 * i, C - 5.2 * i, C * 0.17); x.strokeStyle = 'rgba(160,140,190,0.5)'; x.lineWidth = C * 0.025; x.stroke(); }
  }

  // ---------- Scenery ----------

  // A tile of scattered sprinkles, for page backgrounds (returns a CSS url()).
  function sprinkles(bg, alpha, seed) {
    var S = 180, dpr = window.devicePixelRatio || 1, c = makeCanvas(S * dpr, S * dpr);
    var x = c.getContext('2d'); x.scale(dpr, dpr); x.fillStyle = bg; x.fillRect(0, 0, S, S);
    var R = rand(seed), cols = ['#e8578a', '#22b3a6', '#f2b12c', '#9a5bd0', '#4f8fe0', '#ffffff'];
    x.globalAlpha = alpha; x.lineCap = 'round'; x.lineWidth = 4;
    for (var i = 0; i < 26; i++) {
      var px = R() * S, py = R() * S, a = R() * Math.PI, l = 5;
      x.strokeStyle = cols[i % cols.length];
      for (var dx = -S; dx <= S; dx += S) for (var dy = -S; dy <= S; dy += S) {
        x.beginPath(); x.moveTo(px + dx - Math.cos(a) * l, py + dy - Math.sin(a) * l); x.lineTo(px + dx + Math.cos(a) * l, py + dy + Math.sin(a) * l); x.stroke();
      }
    }
    return 'url(' + c.toDataURL() + ')';
  }

  // World 1, The Bakery: a wooden counter dusted with flour, with a tea towel.
  // opts.inside: the light spots and knots stay inside, so the edges can meet more of the same wood cleanly.
  // opts.straightAt: plain wood that carries on past an edge of the wood drawn with the same W and seed:
  // no light spots or knots, and each grain line runs straight at the x it has at that y.
  function bakery(x, W, H, seed, opts) {
    opts = opts || {};
    var R = rand(seed), pw = 62;
    for (var px = 0; px < W; px += pw) {
      var t = R(), g = x.createLinearGradient(px, 0, px + pw, 0);
      g.addColorStop(0, mix('#c98c58', '#b87a48', t)); g.addColorStop(1, mix('#c08250', '#ad6f3e', t));
      x.fillStyle = g; x.fillRect(px, 0, pw, H);
      x.strokeStyle = 'rgba(110,60,25,0.22)'; x.lineWidth = 1.2;
      for (var l = 0; l < 6; l++) {
        var gx = px + 6 + R() * (pw - 12), ph = R() * 6; x.beginPath();
        if (opts.straightAt != null) { var sx = gx + Math.sin(opts.straightAt / 40 + ph) * 2.5; x.moveTo(sx, 0); x.lineTo(sx, H); }
        else for (var y = 0; y <= H + 8; y += 8) x.lineTo(gx + Math.sin(y / 40 + ph) * 2.5, y);
        x.stroke();
      }
      if (R() < 0.7) {
        var kx = px + 10 + R() * (pw - 20), ky = R() * H;
        if (opts.inside) ky = 8 + (ky / H) * (H - 16);
        if (opts.straightAt == null) { x.fillStyle = 'rgba(100,50,20,0.25)'; x.beginPath(); x.ellipse(kx, ky, 3, 7, 0, 0, 7); x.fill(); }
      }
      x.fillStyle = 'rgba(80,40,15,0.45)'; x.fillRect(px, 0, 2, H);
    }
    for (var f = 0; opts.straightAt == null && f < 5 * Math.ceil(H / 650); f++) {
      var fx = R() * W, fy = R() * H, fr = 40 + R() * 50, fg;
      if (opts.inside) fy = fr + (fy / H) * (H - 2 * fr);
      fg = x.createRadialGradient(fx, fy, 0, fx, fy, fr);
      fg.addColorStop(0, 'rgba(255,250,240,0.5)'); fg.addColorStop(1, 'rgba(255,250,240,0)'); x.fillStyle = fg; x.beginPath(); x.arc(fx, fy, fr, 0, 7); x.fill();
    }
  }
  function towel(x, cx, cy, ang, w, h) {
    x.save(); x.translate(cx, cy); x.rotate(ang);
    x.fillStyle = 'rgba(60,30,10,0.25)'; x.fillRect(-w / 2 + 4, -h / 2 + 6, w, h);
    x.fillStyle = '#fff'; x.fillRect(-w / 2, -h / 2, w, h);
    x.fillStyle = 'rgba(232,87,138,0.55)';
    for (var i = -w / 2; i < w / 2; i += 16) x.fillRect(i, -h / 2, 8, h);
    for (var j = -h / 2; j < h / 2; j += 16) x.fillRect(-w / 2, j, w, 8);
    x.restore();
  }

  function rollingPin(x, cx, cy, ang, len) {
    x.save(); x.translate(cx, cy); x.rotate(ang);
    x.fillStyle = 'rgba(60,30,10,0.25)'; x.beginPath(); x.ellipse(4, 8, len / 2 + 30, 13, 0, 0, 7); x.fill();
    [-1, 1].forEach(function (s) {
      var g = x.createLinearGradient(0, -6, 0, 6); g.addColorStop(0, '#e8b07a'); g.addColorStop(1, '#9a5a2a');
      x.fillStyle = g; x.fillRect(s > 0 ? len / 2 : -len / 2 - 26, -6, 26, 12); x.beginPath(); x.arc(s * (len / 2 + 26), 0, 7, 0, 7); x.fill();
    });
    var g = x.createLinearGradient(0, -14, 0, 14); g.addColorStop(0, '#f7d6a8'); g.addColorStop(0.45, '#e2b27a'); g.addColorStop(1, '#a8703c');
    x.fillStyle = g; x.fillRect(-len / 2, -14, len, 28); x.restore();
  }
  // A piped-icing path (the Trail): a smooth curve through every point (Catmull-Rom, as cubic Béziers).
  function icingPath(x, pts) {
    function path() {
      x.beginPath(); x.moveTo(pts[0][0], pts[0][1]);
      for (var i = 0; i < pts.length - 1; i++) {
        var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
        // A point flagged straight (third value) is passed through heading straight up or down
        x.bezierCurveTo(p1[2] ? p1[0] : p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[2] ? p2[0] : p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
      }
    }
    x.lineCap = 'round'; x.lineJoin = 'round';
    x.strokeStyle = 'rgba(60,30,10,0.3)'; x.lineWidth = 22; x.save(); x.translate(2, 5); path(); x.stroke(); x.restore();
    x.strokeStyle = '#ecd7c4'; x.lineWidth = 22; path(); x.stroke();
    x.strokeStyle = '#fffaf4'; x.lineWidth = 16; path(); x.stroke();
    x.strokeStyle = 'rgba(232,87,138,0.5)'; x.lineWidth = 3; x.setLineDash([3, 11]); path(); x.stroke(); x.setLineDash([]);
  }

  var api = {
    KINDS: KINDS, pieceName: pieceName, drawName: drawName, baked: baked, icon: icon, clearCache: clearCache,
    dust: dust, sprinkles: sprinkles, bakery: bakery, towel: towel, rollingPin: rollingPin, icingPath: icingPath, rr: rr, rand: rand, mix: mix
  };
  root.Art = api;
})(this);
