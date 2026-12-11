#!/usr/bin/env node
/*
 * Checks the computer levels: how many shots each takes to sink a random fleet, and how
 * they do against each other (who fires first alternates). Run:
 *   node seabattle/tools/match.js [games]
 */
'use strict';
var path = require('path');
var E = require(path.join(__dirname, '..', 'engine.js'));

var GAMES = parseInt(process.argv[2], 10) || 400;

function shotsToWin(level) {
  var fleet = E.randomFleet(), shots = [];
  while (!E.results(fleet, shots).over) {
    var q = level === 'random' ? randomShot(shots) : E.chooseShot(fleet, shots, level);
    shots.push(q);
  }
  return shots.length;
}

function randomShot(shots) {
  for (;;) {
    var q = Math.floor(Math.random() * E.CELLS);
    if (shots.indexOf(q) < 0) return q;
  }
}

var timing = {};
['random', 'easy', 'medium', 'hard'].forEach(function (level) {
  var n = [], t0 = Date.now();
  for (var g = 0; g < GAMES; g++) n.push(shotsToWin(level));
  n.sort(function (a, b) { return a - b; });
  var avg = n.reduce(function (a, b) { return a + b; }, 0) / n.length;
  timing[level] = (Date.now() - t0) / n.reduce(function (a, b) { return a + b; }, 0);
  console.log(level + ': avg ' + avg.toFixed(1) + ' shots (best ' + n[0] + ', median ' + n[n.length >> 1] +
    ', worst ' + n[n.length - 1] + ')');
});

// Head to head: each fires at the other's fleet in turn.
function play(first, second) {
  var levels = [first, second];
  var fleets = [E.randomFleet(), E.randomFleet()];
  var shots = [[], []];
  for (var turn = 0; ; turn = 1 - turn) {
    var q = E.chooseShot(fleets[1 - turn], shots[turn], levels[turn]);
    shots[turn].push(q);
    if (E.results(fleets[1 - turn], shots[turn]).over) return turn;
  }
}

function pairing(a, b) {
  var wins = 0;
  for (var g = 0; g < GAMES; g++) {
    var aFirst = g % 2 === 0;
    var w = aFirst ? play(a, b) : play(b, a);
    if ((w === 0) === aFirst) wins++;
  }
  console.log(a + ' vs ' + b + ': ' + a + ' wins ' + wins + ' of ' + GAMES + ' (' + Math.round(100 * wins / GAMES) + '%)');
}

pairing('medium', 'easy');
pairing('hard', 'medium');
pairing('hard', 'easy');
console.log('hard: ' + timing.hard.toFixed(2) + ' ms per shot');
