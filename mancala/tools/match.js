#!/usr/bin/env node
/*
 * Plays the computer levels against each other to check their relative
 * strength and thinking time. Run:  node mancala/tools/match.js [games-per-pairing]
 */
'use strict';
var path = require('path');
var M = require(path.join(__dirname, '..', 'engine.js'));

var GAMES = parseInt(process.argv[2], 10) || 20;

function randomMove(pos) {
  var legal = pos.legalMoves();
  return legal[Math.floor(Math.random() * legal.length)];
}

var timing = {};

// Returns M.P1 / M.P2 / 0 (tie). a plays Blue, b plays Orange.
function play(a, b, first, stones) {
  var pos = new M.Position(stones, first);
  while (!pos.over) {
    var level = pos.turn === M.P1 ? a : b;
    var t0 = Date.now();
    var m = level === 'random' ? randomMove(pos) : M.chooseMoveFromPosition(pos, level);
    var dt = Date.now() - t0;
    var tm = timing[level] || (timing[level] = { total: 0, n: 0, max: 0 });
    tm.total += dt; tm.n++; tm.max = Math.max(tm.max, dt);
    pos.make(m);
  }
  return pos.winner();
}

function pairing(a, b) {
  var score = { win: 0, draw: 0, loss: 0 };
  for (var g = 0; g < GAMES; g++) {
    var w = play(a, b, g % 2 ? M.P2 : M.P1, 3 + (g % 3));
    if (w === 0) score.draw++;
    else if (w === M.P1) score.win++;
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
