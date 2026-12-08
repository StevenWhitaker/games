#!/usr/bin/env node
/*
 * Plays the computer levels against each other to check their relative
 * strength and thinking time. Run:  node checkers/tools/match.js [games-per-pairing]
 */
'use strict';
var path = require('path');
var Checkers = require(path.join(__dirname, '..', 'engine.js'));

var GAMES = parseInt(process.argv[2], 10) || 10;
var MAX_PLIES = 400;

function randomMove(pos) {
  var legal = pos.legalMoves();
  return legal[Math.floor(Math.random() * legal.length)];
}

var timing = {};

function play(first, second) {
  var pos = new Checkers.Position();
  for (var ply = 0; ply < MAX_PLIES; ply++) {
    var st = pos.status();
    if (st === 'blocked' || st === 'nopieces') return pos.turn === Checkers.BLACK ? 'second' : 'first';
    if (st) return 'draw';
    var level = pos.turn === Checkers.BLACK ? first : second;
    var t0 = Date.now();
    var m = level === 'random' ? randomMove(pos) : Checkers.chooseMoveFromPosition(pos, level);
    var dt = Date.now() - t0;
    var tm = timing[level] || (timing[level] = { total: 0, n: 0, max: 0 });
    tm.total += dt; tm.n++; tm.max = Math.max(tm.max, dt);
    pos.make(m);
  }
  return 'draw';
}

function pairing(a, b) {
  var score = { win: 0, draw: 0, loss: 0 };
  for (var g = 0; g < GAMES; g++) {
    var aFirst = g % 2 === 0;
    var r = aFirst ? play(a, b) : play(b, a);
    if (r === 'draw') score.draw++;
    else if ((r === 'first') === aFirst) score.win++;
    else score.loss++;
  }
  console.log(a + ' vs ' + b + ': +' + score.win + ' =' + score.draw + ' -' + score.loss);
}

pairing('easy', 'random');
pairing('medium', 'easy');
pairing('hard', 'medium');

Object.keys(timing).forEach(function (k) {
  var t = timing[k];
  console.log(k + ': avg ' + (t.total / t.n).toFixed(0) + ' ms/move, max ' + t.max + ' ms');
});
