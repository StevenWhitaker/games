/*
 * Draws the snowman scene as a list of plain shapes (ellipses, polygons and
 * lines, in absolute coordinates of a 300 x 260 scene), so the app can turn
 * them into SVG and the Node tools can turn them into PNG pictures.
 *
 * scene(p) takes:
 *   melt    0..1  wrong guesses / the most allowed (in between while animating)
 *   fall    { leftArm, hat, rightArm, carrot, scarf, face }: 0 = on the snowman, 1 = on the ground
 *   mood    -1 (frown) .. 1 (smile)
 *   sunset  0..1  the sun going back down (after a win)
 *   happy   true after a win: waving arms and a hop (CSS animations)
 *   stages  how many wrong guesses melt it away (default 7)
 */
(function (root) {
  'use strict';

  var W = 300, H = 260;
  var G = 214;          // ground line (the horizon)
  var GS = G + 8;       // where the snowman stands: a little in front of the horizon, so its puddle fits below it
  var CX = 140;         // the snowman's middle
  var SUN_X = 248;

  // Which wrong guess knocks each thing off.
  var DROPS = { leftArm: 2, hat: 3, rightArm: 4, carrot: 5, scarf: 6, face: 7 };

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function hex(c) { return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }
  function mix(a, b, t) {
    var x = hex(a), y = hex(b);
    return '#' + [0, 1, 2].map(function (i) {
      var v = Math.round(lerp(x[i], y[i], clamp(t, 0, 1))).toString(16);
      return v.length < 2 ? '0' + v : v;
    }).join('');
  }
  function r1(v) { return Math.round(v * 10) / 10; }

  // Turns local points around (0, 0) by deg, then moves them to (x, y).
  function place(pts, x, y, deg) {
    var a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    return pts.map(function (p) { return [r1(x + p[0] * c - p[1] * s), r1(y + p[0] * s + p[1] * c)]; });
  }

  // Where a falling thing is: x moves steadily, y speeds up like it's dropping.
  function falling(from, to, f) {
    var e = f * f;
    return { x: lerp(from.x, to.x, f), y: lerp(from.y, to.y, e), a: lerp(from.a, to.a, f) };
  }

  function scene(p) {
    p = p || {};
    var stages = p.stages || 7;
    var melt = clamp(p.melt || 0, 0, 1);
    var last = (stages - 1) / stages;
    var u = clamp(melt / last, 0, 1);                 // melting before the very end
    var gone = clamp((melt - last) * stages, 0, 1);   // the final wrong guess: all gone
    var fall = p.fall || {};
    var sunUp = clamp(Math.min(1, melt * 2.2) - (p.sunset || 0) * 1.2, 0, 1);
    var heat = sunUp;
    var out = [];

    // ---- Sky, sun, background ----
    out.push({ t: 'rect', x: -400, y: -400, w: W + 800, h: G + 400, fill: 'sky', sky: [mix('#a9d2f5', '#9fd0f7', heat), mix('#e6f3ff', '#ffe3b3', heat)] });

    var sunY = lerp(G + 34, 50, 1 - Math.pow(1 - sunUp, 2));
    var sunR = 17 + 7 * melt;
    if (sunUp > 0) {
      var rays = [];
      for (var i = 0; i < 12; i++) {
        var a = i * Math.PI / 6;
        rays.push({ t: 'line', pts: [[r1(SUN_X + Math.cos(a) * (sunR + 5)), r1(sunY + Math.sin(a) * (sunR + 5))],
          [r1(SUN_X + Math.cos(a) * (sunR + 13)), r1(sunY + Math.sin(a) * (sunR + 13))]], stroke: '#ffb300', sw: 4 });
      }
      out.push({ t: 'group', cls: 'rays', items: rays });
      out.push({ t: 'ellipse', cx: SUN_X, cy: r1(sunY), rx: r1(sunR), ry: r1(sunR), fill: '#ffd54a', stroke: '#ffb300', sw: 2.5 });
    }

    // Distant hills and pine trees.
    out.push({ t: 'ellipse', cx: 40, cy: G + 6, rx: 110, ry: 38, fill: mix('#e4eef8', '#dfe9d7', heat * 0.6) });
    out.push({ t: 'ellipse', cx: 285, cy: G + 10, rx: 100, ry: 30, fill: mix('#e4eef8', '#dfe9d7', heat * 0.6) });
    var TREES = [[28, 0.9], [58, 1.15], [88, 0.8]];
    TREES.forEach(function (tr) {
      var x = tr[0], s = tr[1], base = G - 4; // the bottom of the branches (the trunks are drawn after the ground)
      [[0, 18, 15], [-14, 14, 12], [-26, 10, 10]].forEach(function (lv) {
        var y = base + lv[0] * s, hw = lv[1] * s, h = lv[2] * s * 1.4;
        out.push({ t: 'poly', pts: [[x - hw, y], [x + hw, y], [x, y - h]], fill: '#2f7d5b' });
        // Snow on each layer, melting away.
        var cap = 1 - heat * 0.85;
        if (cap > 0.05) {
          out.push({ t: 'poly', pts: [[x - hw * 0.45 * cap, y - h * (1 - 0.45 * cap)], [x + hw * 0.45 * cap, y - h * (1 - 0.45 * cap)], [x, y - h]], fill: '#ffffff' });
        }
      });
    });

    // ---- Ground ----
    out.push({ t: 'rect', x: -400, y: G, w: W + 800, h: 400, fill: mix('#f5f9ff', '#eef3e6', heat * 0.7) });
    out.push({ t: 'line', pts: [[-400, G], [W + 400, G]], stroke: '#d3e1ef', sw: 2 });
    // Tree trunks, drawn over the ground's top edge so they stand in the white snow, not on the edge.
    TREES.forEach(function (tr) {
      var x = tr[0], s = tr[1], top = G - 4;
      out.push({ t: 'poly', pts: [[x - 3 * s, G + 3], [x + 3 * s, G + 3], [x + 3 * s, top], [x - 3 * s, top]], fill: '#7a5a3c' });
    });
    // Grass shows through as the snow melts.
    var grass = clamp((melt - 0.25) * 1.6, 0, 1);
    if (grass > 0) {
      [[30, G + 22, 22], [262, G + 30, 26], [210, G + 40, 14], [70, G + 38, 12]].forEach(function (g) {
        out.push({ t: 'ellipse', cx: g[0], cy: g[1], rx: r1(g[2] * grass), ry: r1(g[2] * 0.3 * grass), fill: '#b3d98b' });
      });
    }

    // ---- The puddle ----
    if (melt > 0) {
      // Centered under the snowman, but moved forward as it grows so it never reaches above the horizon.
      var pr = 28 + 100 * melt, pry = 4 + 15 * melt, py = Math.max(GS + 1, G + 2 + pry);
      out.push({ t: 'ellipse', cx: CX, cy: r1(py), rx: r1(pr), ry: r1(pry), fill: '#8ec5f0', op: Math.min(1, melt * 4) * 0.85 });
      out.push({ t: 'ellipse', cx: r1(CX - pr * 0.35), cy: r1(py - pry * 0.3), rx: r1(pr * 0.25), ry: r1(1 + 2.5 * melt), fill: '#ffffff', op: Math.min(1, melt * 4) * 0.55 });
    }

    // ---- The snowman's shape ----
    var s0 = (1 - 0.3 * u) * (1 - gone), s1 = (1 - 0.4 * u) * (1 - gone), s2 = (1 - 0.25 * u) * (1 - gone);
    var sq = 1 - 0.25 * u, wide = 1 + 0.12 * u;
    var b0 = { rx: 40 * s0 * wide, ry: 38 * s0 * sq };
    var b1 = { rx: 30 * s1 * wide, ry: 29 * s1 * sq };
    var b2 = { rx: 22 * s2 * (1 + 0.06 * u), ry: 22 * s2 * (1 - 0.08 * u) }; // the head stays roundish, so the face fits
    b0.cx = CX; b0.cy = GS - b0.ry * 0.88;
    b1.cx = CX + 4 * u; b1.cy = b0.cy - b0.ry * 0.82 - b1.ry * 0.8;
    b2.cx = CX + 10 * u; b2.cy = b1.cy - b1.ry * 0.85 - b2.ry * 0.8;

    var body = [];   // things that hop together after a win
    var front = [];  // the fallen things, on the ground

    function add(f, item) { (f >= 1 ? front : body).push(item); }

    // Arms: a stick with two twigs, drawn from the shoulder outwards.
    function arm(side, f) {
      var key = side < 0 ? 'leftArm' : 'rightArm';
      var sh = { x: b1.cx + side * b1.rx * 0.8, y: b1.cy - b1.ry * 0.25, a: side * (-6 + 18 * u) };
      var ground = side < 0 ? { x: 92, y: G + 16, a: 14 } : { x: 194, y: G + 18, a: -10 };
      var at = falling(sh, ground, f);
      var lines = [
        [[0, 0], [side * 44, -14]],
        [[side * 28, -9], [side * 36, -22]],
        [[side * 34, -11], [side * 47, -5]]
      ];
      var parts = lines.map(function (l) {
        return { t: 'line', pts: place(l, at.x, at.y, at.a), stroke: '#6d4c35', sw: l[0][0] === 0 ? 3.6 : 2.6 };
      });
      var g = { t: 'group', cls: f < 1 && p.happy ? 'wave ' + (side < 0 ? 'wave-l' : 'wave-r') : '', items: parts,
        origin: [r1(at.x), r1(at.y)], key: key };
      add(f, g);
    }

    if (b1.rx > 0.5 || fall.leftArm >= 1) arm(-1, fall.leftArm || 0);
    if (b1.rx > 0.5 || fall.rightArm >= 1) arm(1, fall.rightArm || 0);

    [b0, b1, b2].forEach(function (b) {
      if (b.rx < 0.5) return;
      body.push({ t: 'ellipse', cx: r1(b.cx), cy: r1(b.cy), rx: r1(b.rx), ry: r1(b.ry), fill: 'snow', stroke: '#c5d6e8', sw: 1.5 });
    });

    // Drops running off it while it melts.
    if (u > 0 && gone < 1 && !p.happy) {
      var n = Math.round(1 + u * 5);
      for (var d = 0; d < n; d++) {
        var b = [b0, b1, b2][d % 3];
        var ang = (0.15 + 0.7 * ((d * 0.37) % 1)) * Math.PI;
        var x = b.cx + b.rx * Math.cos(ang) * 0.95, y = b.cy + b.ry * Math.sin(ang) * 0.9;
        body.push({ t: 'drop', x: r1(x), y: r1(y), fallTo: r1(GS + 4 - y), delay: r1(d * 0.53 % 2.2) });
      }
    }

    // Coal: buttons, eyes and mouth. They all drop on the last wrong guess.
    var ff = fall.face || 0;
    var mood = clamp(p.mood === undefined ? 1 - 1.8 * u : p.mood, -1, 1.3);
    var coal = [];
    [-0.45, 0, 0.45].forEach(function (k, i) {
      coal.push({ from: { x: b1.cx + k * 2 * u, y: b1.cy + k * b1.ry * 0.95 }, to: { x: 120 + i * 18, y: G + 14 + (i % 2) * 5 }, r: 3 });
    });
    [-1, 1].forEach(function (side, i) {
      coal.push({ from: { x: b2.cx + side * 7.5 * s2 + 1.5 * u, y: b2.cy - b2.ry * 0.26 }, to: { x: 150 + i * 30, y: G + 12 + i * 8 }, r: 2.9 });
    });
    [-8, -4, 0, 4, 8].forEach(function (k, i) {
      var curve = 1 - (k / 8) * (k / 8);
      coal.push({ from: { x: b2.cx + k * Math.max(s2, 0.8) + 1.5 * u, y: b2.cy + b2.ry * 0.36 + (mood * 3 * curve - mood * 1.5) * 0.85 },
        to: { x: 112 + i * 13, y: G + 21 - (i % 2) * 4 }, r: 1.6 });
    });

    // Scarf: a band round the neck with an end hanging down.
    (function () {
      var f = fall.scarf || 0;
      var w = Math.max(b2.rx * 1.05, 12);
      var neck = { x: b1.cx + 3 * u, y: b1.cy - b1.ry * 0.86, a: 4 * u };
      var at = falling(neck, { x: 76, y: G + 22, a: 6 }, f);
      var th = 4 * Math.max(s1, 0.7) + 1 * gone, tx = -w * 0.85;
      var band = place([[-w, -th], [w, -th], [w + 1, th], [-w - 1, th]], at.x, at.y, at.a);
      var tail = place([[tx, 2], [tx + 9, 2], [tx + 11, 22], [tx + 2, 23]], at.x, at.y, at.a + f * 60);
      var g = { t: 'group', items: [
        { t: 'poly', pts: tail, fill: '#d93838', stroke: '#a82626', sw: 1.2 },
        { t: 'poly', pts: band, fill: '#e94848', stroke: '#a82626', sw: 1.2 },
        { t: 'line', pts: place([[-w * 0.4, -2], [-w * 0.4, 2]], at.x, at.y, at.a), stroke: '#a82626', sw: 1.2 },
        { t: 'line', pts: place([[w * 0.3, -2], [w * 0.3, 2]], at.x, at.y, at.a), stroke: '#a82626', sw: 1.2 }
      ] };
      if (b1.rx > 0.5 || f >= 1) add(f, g);
    })();

    coal.forEach(function (c) {
      if (b2.rx < 0.5 && ff < 1) return;
      var at = falling({ x: c.from.x, y: c.from.y, a: 0 }, { x: c.to.x, y: c.to.y, a: 0 }, ff);
      add(ff, { t: 'ellipse', cx: r1(at.x), cy: r1(at.y), rx: c.r, ry: c.r, fill: '#2b2b33' });
    });

    // Carrot nose.
    (function () {
      var f = fall.carrot || 0;
      var nose = { x: b2.cx + 3 + 1.5 * u, y: b2.cy + 1.5 * s2, a: 4 + 12 * u };
      var at = falling(nose, { x: 160, y: G + 28, a: -8 }, f);
      if (b2.rx < 0.5 && f < 1) return;
      add(f, { t: 'group', items: [
        { t: 'poly', pts: place([[0, -3.6], [21, 0], [0, 3.6]], at.x, at.y, at.a), fill: '#f57c1f', stroke: '#d35f0c', sw: 1 },
        { t: 'line', pts: place([[7, -2.2], [9, 0]], at.x, at.y, at.a), stroke: '#d35f0c', sw: 1 },
        { t: 'line', pts: place([[12, 1.4], [14, -0.2]], at.x, at.y, at.a), stroke: '#d35f0c', sw: 1 }
      ] });
    })();

    // Top hat.
    (function () {
      var f = fall.hat || 0;
      var top = { x: b2.cx + 1, y: b2.cy - b2.ry + 5, a: -8 - 12 * u };
      var at = falling(top, { x: 232, y: G + 8, a: -80 }, f);
      if (b2.rx < 0.5 && f < 1) return;
      add(f, { t: 'group', items: [
        { t: 'poly', pts: place([[-12, -3], [12, -3], [12, -30], [-12, -30]], at.x, at.y, at.a), fill: '#2a2a35' },
        { t: 'poly', pts: place([[-12, -4], [12, -4], [12, -10], [-12, -10]], at.x, at.y, at.a), fill: '#c62f3a' },
        { t: 'poly', pts: place([[-19, 0], [19, 0], [19, -5], [-19, -5]], at.x, at.y, at.a), fill: '#2a2a35' }
      ] });
    })();

    out.push({ t: 'group', cls: p.happy ? 'hop' : '', items: body });
    out.push({ t: 'group', items: front });
    return out;
  }

  // The scene for a number of wrong guesses, everything settled.
  function settled(misses, stages, extra) {
    stages = stages || 7;
    var fall = {};
    Object.keys(DROPS).forEach(function (k) { fall[k] = misses >= DROPS[k] ? 1 : 0; });
    var p = { melt: misses / stages, fall: fall, stages: stages };
    for (var k in extra) p[k] = extra[k];
    return p;
  }

  // ---------- SVG ----------

  function attrs(s) {
    var a = '';
    var fill = s.fill === 'snow' ? 'url(#ms-snow)' : s.fill === 'sky' ? 'url(#ms-sky)' : s.fill;
    a += ' fill="' + (fill || 'none') + '"';
    if (s.stroke) a += ' stroke="' + s.stroke + '" stroke-width="' + s.sw + '"';
    if (s.op !== undefined) a += ' opacity="' + r1(s.op * 100) / 100 + '"';
    return a;
  }

  function toSVG(shapes) {
    var sky = shapes[0].sky;
    var html = '<defs>' +
      '<linearGradient id="ms-sky" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="' + G + '">' +
      '<stop offset="0" stop-color="' + sky[0] + '"/><stop offset="1" stop-color="' + sky[1] + '"/></linearGradient>' +
      '<radialGradient id="ms-snow" cx="0.38" cy="0.32" r="0.75">' +
      '<stop offset="0" stop-color="#ffffff"/><stop offset="0.6" stop-color="#f4f8fd"/><stop offset="1" stop-color="#cfdeee"/></radialGradient>' +
      '</defs>';
    function one(s) {
      if (s.t === 'group') {
        var o = s.origin ? ' style="transform-origin:' + s.origin[0] + 'px ' + s.origin[1] + 'px"' : '';
        return '<g' + (s.cls ? ' class="' + s.cls + '"' : '') + o + '>' + s.items.map(one).join('') + '</g>';
      }
      if (s.t === 'rect') return '<rect x="' + s.x + '" y="' + s.y + '" width="' + s.w + '" height="' + s.h + '"' + attrs(s) + '/>';
      if (s.t === 'ellipse') return '<ellipse cx="' + s.cx + '" cy="' + s.cy + '" rx="' + s.rx + '" ry="' + s.ry + '"' + attrs(s) + '/>';
      if (s.t === 'poly') return '<polygon points="' + s.pts.join(' ') + '"' + attrs(s) + ' stroke-linejoin="round"/>';
      if (s.t === 'line') return '<polyline points="' + s.pts.join(' ') + '" fill="none" stroke="' + s.stroke + '" stroke-width="' + s.sw + '" stroke-linecap="round" stroke-linejoin="round"/>';
      if (s.t === 'drop') {
        return '<path class="drop" style="--fall:' + s.fallTo + 'px;animation-delay:' + s.delay + 's" d="M' + s.x + ' ' + (s.y - 4) +
          'c1.6 2.6 2.6 4 2.6 5.2a2.6 2.6 0 0 1-5.2 0c0-1.2 1-2.6 2.6-5.2z" fill="#7fb8ea"/>';
      }
      return '';
    }
    return html + shapes.map(one).join('');
  }

  var api = { W: W, H: H, G: G, DROPS: DROPS, scene: scene, settled: settled, toSVG: toSVG, mix: mix };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.MSSnowman = api;
})(this);
