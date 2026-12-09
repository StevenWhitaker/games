/* For the Node tools: every pixel art set, in home-screen order (the order index.html loads them). */
'use strict';
var fs = require('fs');
var path = require('path');
var root = path.join(__dirname, '..');
var html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
var files = [], re = /<script src="(pixelart\/[^"]+\.js)"><\/script>/g, m;
while ((m = re.exec(html))) files.push(m[1]);
module.exports = files.map(function (f) { return require(path.join(root, f)); });
module.exports.files = files;
