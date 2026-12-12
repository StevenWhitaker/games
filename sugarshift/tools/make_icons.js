#!/usr/bin/env node
/*
 * Generates the app icons (icons/icon-*.png) with the game's own drawing code (art.js),
 * rendered in headless Chromium. Needs Playwright; by default it's loaded from
 * ~/tools/playwright (set PLAYWRIGHT_DIR to use another folder).
 * Run from the repository folder:  node sugarshift/tools/make_icons.js
 */
'use strict';
var fs = require('fs');
var path = require('path');
var os = require('os');

var pwDir = process.env.PLAYWRIGHT_DIR || path.join(os.homedir(), 'tools', 'playwright');
var chromium = require(path.join(pwDir, 'node_modules', 'playwright')).chromium;
var ROOT = path.join(__dirname, '..');
var art = fs.readFileSync(path.join(ROOT, 'art.js'), 'utf8');

// The picture: a pink icing background with sprinkles, a big sugar crystal, a cupcake and a star cookie.
var LAYOUTS = {
  a: [['cupcake', 0.62, 0.44, 0.5, 0], ['cookie', 0.34, 0.76, 0.74, 0.25], ['crystal', 0.34, 0.77, 0.25, 0.12]],
  b: [['crystal', 0.6, 0.5, 0.42, 0], ['cupcake', 0.36, 0.25, 0.76, -0.12], ['cookie', 0.32, 0.77, 0.77, 0.25]]
};
var LAYOUT = LAYOUTS[process.env.ICON || 'b'];
var page = () => '<!DOCTYPE html><html><body style="margin:0"><canvas id="c"></canvas><script>' + art + '</script><script>' +
  'function draw(S) {' +
  '  var c = document.getElementById("c"); c.width = c.height = S; var x = c.getContext("2d");' +
  '  var g = x.createLinearGradient(0, 0, 0, S); g.addColorStop(0, "#ffd9e6"); g.addColorStop(1, "#f49abd"); x.fillStyle = g; x.fillRect(0, 0, S, S);' +
  '  var R = Art.rand(9), cols = ["#e8578a", "#22b3a6", "#f2b12c", "#9a5bd0", "#4f8fe0", "#ffffff"]; x.lineCap = "round"; x.lineWidth = S * 0.022;' +
  '  for (var i = 0; i < 22; i++) { var px = R() * S, py = R() * S, a = R() * 3.2, l = S * 0.028; x.globalAlpha = 0.55; x.strokeStyle = cols[i % 6];' +
  '    x.beginPath(); x.moveTo(px - Math.cos(a) * l, py - Math.sin(a) * l); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); }' +
  '  x.globalAlpha = 1;' +
  // Each sweet: [name, size, x and y of its middle, tilt], all as parts of the icon's size.
  '  var parts = ' + JSON.stringify(LAYOUT) + ';' +
  '  parts.forEach(function (q) { var img = Art.baked(q[0], S * q[1], 1), h = S * q[1] * 0.75;' +
  '    x.save(); x.translate(S * q[2], S * q[3]); x.rotate(q[4]); x.drawImage(img, -h, -h); x.restore(); });' +
  '  return c.toDataURL("image/png");' +
  '}</script></body></html>';

(async function () {
  var browser = await chromium.launch();
  var p = await browser.newPage();
  await p.setContent(page());
  for (var size of [180, 192, 512]) {
    var url = await p.evaluate(function (s) { return draw(s); }, size);
    var out = path.join(process.env.OUT || path.join(ROOT, 'icons'), 'icon-' + size + '.png');
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
    console.log('wrote', path.relative(process.cwd(), out));
  }
  await browser.close();
})().catch(function (e) { console.error(e); process.exit(1); });
