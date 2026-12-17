#!/usr/bin/env node
/*
 * Tunes the levels in tools/levels_design.js and writes levels.js (what the game loads).
 *
 * The yardstick is the "player bot" (tools/player.js), which plays like a casual person on a
 * first try: it judges moves only by what's on the board, and picks the best-looking one 15% of
 * the time (otherwise any move that works).
 *
 * Each level's first-try chances for 1, 2 and 3 stars (PASS, by its place in the stage):
 *   first level of a stage 95% / 80% / 60%, other levels 70% / 50% / 30%, challenge 40% / 20% / 5%
 *   (a level's own pass, if it has one, instead).
 * For each level it plays a few hundred games and sets:
 *   - score levels (moves fixed): the 1-, 2- and 3-star scores at those chances
 *   - score levels with another goal too (like clearing the dust, needed to win): the fewest moves
 *     where the bot meets that goal most of the time (halfway from the 1-star chance to always),
 *     then the 1-, 2- and 3-star scores among those games
 *   - collect/make levels with fixed moves: the goal counts, scaled so the bot wins at the 1-star
 *     chance; then the moves left for 2 and 3 stars
 *   - other levels (dust, or teaching a move): the fewest moves where the bot wins at the 1-star
 *     chance; then the moves left for 2 and 3 stars
 *   - teach levels: a starting board (seed) where the taught move exists, and that move
 * Trail levels (DESIGN.trail) are never retuned: they're kept exactly as they are in levels.js.
 * Run from the repository folder:  node sugarshift/tools/tune_levels.js   (a minute or two)
 */
'use strict';
var path = require('path'), fs = require('fs'), os = require('os');
var W = require('worker_threads');
var DESIGN = require('./levels_design.js');
// Levels on Sweet Tooth Trail (moved there once tested in Beta), from levels_design.js, and the
// current levels.js (Trail levels are copied from it as they are).
var TRAIL = DESIGN.trail || [], OLD = {};
try { require('../levels.js').stages.forEach(function (st) { st.levels.forEach(function (L) { OLD[L.id] = L; }); }); } catch (e) { /* first run */ }
var P = require('./player.js');
var tune = require('./tune_core.js').tune;
var PASS = { first: [0.95, 0.8, 0.6], normal: [0.7, 0.5, 0.3], challenge: [0.4, 0.2, 0.05] };
function passFor(l) { return l === 0 ? PASS.first : l === 4 ? PASS.challenge : PASS.normal; }

if (!W.isMainThread) {
  W.parentPort.on('message', function (job) {
    var lv = DESIGN[job.s].levels[job.l];
    try { W.parentPort.postMessage({ job: job, out: tune(lv, lv.pass || passFor(job.l), 1000 + (job.s * 5 + job.l) * 97, P.SKILL), lv: lv }); }
    catch (e) { W.parentPort.postMessage({ job: job, error: String(e.stack || e) }); }
  });
} else {
  var jobs = [];
  // Trail levels are frozen: kept as they are in levels.js, never retuned
  DESIGN.forEach(function (st, s) { st.levels.forEach(function (lv, l) { if (!OLD[lv.id] || TRAIL.indexOf(lv.id) < 0) jobs.push({ s: s, l: l }); }); });
  var results = {}, left = jobs.length, threads = Math.min(jobs.length, Math.max(1, os.cpus().length - 2)), t0 = Date.now();
  var workers = [];
  for (var i = 0; i < threads; i++) {
    var w = new W.Worker(__filename);
    w.on('message', function (msg) {
      if (msg.error) { console.error(msg.error); process.exit(1); }
      results[msg.job.s + ':' + msg.job.l] = msg;
      if (--left === 0) finish(); else next(this);
    });
    workers.push(w);
  }
  function next(w) { var j = jobs.shift(); if (j) w.postMessage(j); }
  if (!left) finish(); // every level on the Trail: nothing to tune
  else workers.forEach(next);

  function finish() {
    workers.forEach(function (w) { w.terminate(); });
    var stages = DESIGN.map(function (st, s) {
      return { name: st.name, hint: st.hint, levels: st.levels.map(function (lv0, l) {
        if (!results[s + ':' + l]) { console.log(('     ' + (s * 5 + l + 1)).slice(-3) + ' ' + lv0.id + ': on the Trail, kept as is'); return OLD[lv0.id]; }
        var r = results[s + ':' + l], lv = r.lv, o = r.out;
        var goals = o.goals.map(function (g) { var x = { t: g.t }; if (g.k) x.k = g.k; if (g.s) x.s = g.s; if (g.n) x.n = g.n; if (g.t === 'score') x.n = o.target; return x; });
        var L = { id: lv.id, sweets: lv.sweets, moves: o.moves, seed: o.seed, goals: goals, stars: o.stars };
        if (lv.shape) L.shape = lv.shape;
        if (lv.dust) L.dust = lv.dust;
        if (lv.specials) L.specials = lv.specials;
        if (lv.place) L.place = lv.place;
        if (lv.start) L.start = lv.start;
        if (lv.hint) L.hint = lv.hint;
        if (lv.boost) L.boost = lv.boost;
        if (lv.dustPoints) L.dustPoints = lv.dustPoints;
        if (o.teachMove) { L.teach = lv.teach; L.teachMove = o.teachMove; }
        L.firstTry = o.got.map(function (g) { return Math.round(g * 100) / 100; });
        console.log(('     ' + (s * 5 + l + 1)).slice(-3) + ' ' + lv.id + ': ' + o.moves + ' moves, ' + goals.map(function (g) { return g.t + (g.k || g.s ? ' ' + (g.k || g.s) : '') + (g.n ? ' ' + g.n : ''); }).join(', ') + ', stars ' + o.stars.join('/') + ', first try ' + o.got.map(function (g) { return Math.round(g * 100) + '%'; }).join(' / ') + ' (aim ' + passFor(l).map(function (g) { return Math.round(g * 100) + '%'; }).join(' / ') + ')');
        return L;
      }) };
    });
    var body = stages.map(function (st) {
      return '    { name: ' + JSON.stringify(st.name) + (st.hint ? ', hint: ' + JSON.stringify(st.hint) : '') + ', levels: [\n' +
        st.levels.map(function (L) { return '      ' + JSON.stringify(L); }).join(',\n') + '\n    ] }';
    }).join(',\n');
    var js = '/*\n * Sweet Tooth levels, written by tools/tune_levels.js from tools/levels_design.js (edit that, not this).\n' +
      ' * STAGES: 5 levels each; the 5th is the challenge. TRAIL lists the level ids on Sweet Tooth Trail,\n' +
      ' * in order; Sweet Tooth Beta has the rest. firstTry: the player bot\'s chance of 1, 2 and 3 stars on a first try.\n */\n' +
      '(function (root) {\n  var STAGES = [\n' + body + '\n  ];\n' +
      '  var TRAIL = ' + JSON.stringify(TRAIL) + ';\n' +
      '  var Levels = { stages: STAGES, trail: TRAIL };\n' +
      '  if (typeof module !== \'undefined\' && module.exports) module.exports = Levels; else root.Levels = Levels;\n})(this);\n';
    fs.writeFileSync(path.join(__dirname, '..', 'levels.js'), js);
    console.log('Wrote levels.js in ' + Math.round((Date.now() - t0) / 1000) + ' s');
  }
}

