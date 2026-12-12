#!/usr/bin/env node
/*
 * Finds must-make moves: how forgiving each level in levels.js is.
 * For each level it takes POSITIONS positions from the player bot's games (tools/player.js),
 * and from each one tries every possible move, playing ROLLOUTS games after it to get that move's
 * win chance (for a score level, a win is reaching the 1-star score). The top TOP moves are then
 * measured again with CONFIRM fresh games each, since the highest of many small samples runs high.
 * Per position:
 *   - swing: the best move's win chance minus the average move's
 *   - ways: how many moves come within 10 points of the best
 *   - must-make: swing of 30 points or more, with at most 2 ways
 * Per level it reports the average swing, the worst position, the share of must-make positions
 * (all, and early: at least EARLY moves left; near the end one right move is normal, early it
 * means a missed chance can't be made up) and the average number of ways, and flags levels with
 * too many early must-make positions.
 * Run from the repository folder:  node sugarshift/tools/crucial.js [level ids, comma-separated]
 */
'use strict';
var os = require('os'), W = require('worker_threads');
var E = require('../engine.js'), L = require('../levels.js'), P = require('./player.js');
var POSITIONS = 30, ROLLOUTS = 30, GAMES = 10, TOP = 4, CONFIRM = 120;
var MUST_SWING = 0.3, NEAR = 0.1, FLAG_SHARE = 0.1, EARLY = 4;

function levelGame(lv) { return E.newGame(P.optsFor(lv, lv.moves, lv.seed)); }
function rng(seed) { var s = seed >>> 0; return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }

if (!W.isMainThread) {
  var BY = {}; L.stages.forEach(function (s) { s.levels.forEach(function (lv) { BY[lv.id] = lv; }); });
  W.parentPort.on('message', function (job) {
    var lv = BY[job.id];
    if (job.t === 'positions') {
      // Positions spread evenly over GAMES games of the player bot
      var rand = rng(job.seed), all = [];
      for (var g = 0; g < GAMES; g++) {
        var st = levelGame(lv);
        while (!st.over) { all.push(st); var m = P.playerMove(st, rand); if (!m) break; st = E.move(st, m.a, m.b, true).state; }
      }
      var picked = [];
      for (var i = 0; i < POSITIONS; i++) picked.push(all[Math.floor((i + 0.5) * all.length / POSITIONS)]);
      W.parentPort.postMessage({ job: job, positions: picked });
    } else {
      var r = rng(job.seed), pos = job.pos, ms = E.findMoves(pos);
      var chance = function (m, n) {
        var after = E.move(pos, m.a, m.b, true).state, wins = 0;
        for (var k = 0; k < n; k++) if (P.playOut(after, r).won) wins++;
        return wins / n;
      };
      var q = ms.map(function (m) { return chance(m, ROLLOUTS); });
      ms.map(function (m, i) { return i; }).sort(function (a, b) { return q[b] - q[a]; }).slice(0, TOP)
        .forEach(function (i) { if (q[i] > 0) q[i] = chance(ms[i], CONFIRM); });
      W.parentPort.postMessage({ job: job, q: q, left: pos.movesLeft });
    }
  });
} else {
  var only = process.argv[2] ? process.argv[2].split(',') : null, levels = [];
  L.stages.forEach(function (s) { s.levels.forEach(function (lv) { if (!only || only.indexOf(lv.id) >= 0) levels.push(lv); }); });
  var queue = levels.map(function (lv, i) { return { t: 'positions', id: lv.id, seed: 1000 + i }; });
  var results = {}, pending = 0, t0 = Date.now();
  levels.forEach(function (lv) { results[lv.id] = []; });
  var threads = Math.max(1, os.cpus().length - 2), workers = [];
  function next(w) {
    var j = queue.shift();
    if (j) { pending++; w.postMessage(j); }
  }
  for (var i = 0; i < threads; i++) {
    var w = new W.Worker(__filename);
    w.on('message', function (msg) {
      pending--;
      if (msg.job.t === 'positions') msg.positions.forEach(function (p, k) { queue.push({ t: 'pos', id: msg.job.id, pos: p, seed: 7 + k * 31 }); });
      else results[msg.job.id].push({ q: msg.q, left: msg.left });
      // Hand out work to every idle worker
      workers.forEach(function (x) { if (!x.busy && queue.length) { x.busy = true; next(x); } });
      this.busy = false;
      if (queue.length) { this.busy = true; next(this); }
      if (!pending && !queue.length) finish();
    });
    workers.push(w);
  }
  workers.forEach(function (w) { if (queue.length) { w.busy = true; next(w); } });

  function finish() {
    workers.forEach(function (w) { w.terminate(); });
    console.log('level   avg swing  worst  must-make  early must-make  ways (of moves)');
    var flagged = [];
    levels.forEach(function (lv) {
      var rows = results[lv.id].filter(function (x) { return x.q.length; });
      var swings = [], musts = 0, early = 0, earlyN = 0, ways = [], moves = [];
      rows.forEach(function (x) {
        var q = x.q, isEarly = x.left >= EARLY;
        if (isEarly) earlyN++;
        var best = Math.max.apply(null, q), avg = q.reduce(function (a, b) { return a + b; }, 0) / q.length;
        var near = q.filter(function (x) { return x >= best - NEAR; }).length;
        swings.push(best - avg);
        if (best - avg >= MUST_SWING && near <= 2) { musts++; if (isEarly) early++; }
        if (best >= 0.1) { ways.push(near); moves.push(q.length); }
      });
      var mean = function (a) { return a.length ? a.reduce(function (x, y) { return x + y; }, 0) / a.length : 0; };
      var share = musts / rows.length, eshare = earlyN ? early / earlyN : 0, flag = eshare > FLAG_SHARE;
      if (flag) flagged.push(lv.id);
      console.log((lv.id + '      ').slice(0, 7) + ('    ' + Math.round(mean(swings) * 100)).slice(-6) + '%' +
        ('     ' + Math.round(Math.max.apply(null, swings) * 100)).slice(-7) + '%' +
        ('     ' + Math.round(share * 100)).slice(-8) + '%' + ('         ' + Math.round(eshare * 100)).slice(-14) + '%' + '     ' + mean(ways).toFixed(1) + ' of ' + mean(moves).toFixed(0) + (flag ? '   <- check' : ''));
    });
    console.log((flagged.length ? 'Levels with many early must-make moves: ' + flagged.join(', ') : 'No level has many early must-make moves') +
      ' (' + Math.round((Date.now() - t0) / 1000) + ' s)');
    process.exit(0);
  }
}
