#!/usr/bin/env node
/*
 * Rules tests. Run:  node sugarshift/tools/test_engine.js
 */
'use strict';
var path = require('path');
var E = require(path.join(__dirname, '..', 'engine.js'));

var failures = 0;
function check(name, got, want) {
  var ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) failures++;
  console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : '  got ' + JSON.stringify(got) + ', want ' + JSON.stringify(want)));
}

var W = 8;
function at(r, c) { return r * W + c; }

// An 8 x 8 board with no matches: kinds 2-5 in a pattern that never lines up 3.
// Tests then place kinds 0 (A) and 1 (B) and specials on top.
function board(opts) {
  var st = E.newGame({ seed: 1, kinds: 6, rows: opts && opts.rows, moves: 20, kindSet: [0, 1, 2, 3, 4, 5] });
  st.cells = st.cells.map(function (p, i) {
    if (!st.mask[i]) return null;
    var r = Math.floor(i / st.w), c = i % st.w;
    return { id: st.nextId++, k: 2 + (c + 2 * r) % 4, s: '' };
  });
  st.dust = st.dust.map(function () { return 0; });
  st.refill = !(opts && opts.noRefill);
  return st;
}
function put(st, r, c, k, s) { st.cells[at(r, c)] = { id: st.nextId++, k: k, s: s || '' }; }
function first(res, t) { return res.steps.filter(function (s) { return s.t === t; })[0]; }
function clearedSpots(step) { return step.cleared.map(function (x) { return x.i; }).sort(function (a, b) { return a - b; }); }

// ----- Basic matches -----
var st = board(); put(st, 0, 0, 0); put(st, 0, 1, 0); put(st, 1, 2, 0);
check('the test board has no matches', E.findGroups(board()).length, 0);
var res = E.move(st, at(1, 2), at(0, 2));
var cl = first(res, 'clear');
check('3 in a row clears 3', clearedSpots(cl), [0, 1, 2]);
check('3 in a row scores 60', cl.points, 60);
check('a plain 3 makes no special', cl.made, []);
check('the old state is left alone', st.cells[at(1, 2)].k, 0);
check('a move is used', [res.state.movesLeft, res.state.movesUsed], [19, 1]);
check('score adds up', res.state.score, res.points);

check('a swap with no match is refused', E.move(board(), at(0, 0), at(0, 1)), null);
check('pieces that are not side by side cannot swap', E.move(st, at(0, 0), at(1, 1)), null);
check('diagonal cannot swap', E.moveWorks(st, at(0, 0), at(1, 1)), false);

// 4 across: a row stick on the moved piece
st = board(); put(st, 0, 0, 0); put(st, 0, 1, 0); put(st, 0, 3, 0); put(st, 1, 2, 0);
res = E.move(st, at(1, 2), at(0, 2)); cl = first(res, 'clear');
check('4 across makes a row stick where the piece moved', cl.made, [{ i: at(0, 2), s: 'row' }]);
check('4 across clears the other 3', cl.cleared.length, 3);
check('4 in a row scores 120', cl.points, 120);
check('the stick keeps its sweet', cl.board.cells[at(0, 2)].k, 0);

// 4 down: a column stick
st = board(); put(st, 0, 0, 0); put(st, 1, 0, 0); put(st, 3, 0, 0); put(st, 2, 1, 0);
res = E.move(st, at(2, 1), at(2, 0)); cl = first(res, 'clear');
check('4 down makes a column stick', cl.made, [{ i: at(2, 0), s: 'col' }]);

// L shape: a flame bomb at the corner
st = board(); put(st, 0, 0, 0); put(st, 0, 1, 0); put(st, 1, 2, 0); put(st, 2, 2, 0); put(st, 0, 3, 0);
res = E.move(st, at(0, 3), at(0, 2)); cl = first(res, 'clear');
check('an L makes a bomb', cl.made, [{ i: at(0, 2), s: 'bomb' }]);
check('an L of 5 scores 200', cl.points, 200);

// 5 in a row: a crystal
st = board(); put(st, 0, 0, 0); put(st, 0, 1, 0); put(st, 0, 3, 0); put(st, 0, 4, 0); put(st, 1, 2, 0);
res = E.move(st, at(1, 2), at(0, 2)); cl = first(res, 'clear');
check('5 in a row makes a crystal', cl.made, [{ i: at(0, 2), s: 'crystal' }]);
check('the crystal has no sweet', cl.board.cells[at(0, 2)].k, -1);

// ----- Specials firing in a match -----
st = board(); put(st, 3, 0, 0, 'row'); put(st, 3, 1, 0); put(st, 4, 2, 0);
res = E.move(st, at(4, 2), at(3, 2)); cl = first(res, 'clear');
check('a row stick in a match clears its row', clearedSpots(cl), [24, 25, 26, 27, 28, 29, 30, 31]);
check('it shows as a row blast', cl.effects.map(function (e) { return e.t; }), ['row']);
check('blasted pieces score 20 each', cl.points, 60 + 5 * E.BLAST_POINTS);

st = board(); put(st, 3, 0, 0, 'col'); put(st, 3, 1, 0); put(st, 4, 2, 0);
res = E.move(st, at(4, 2), at(3, 2)); cl = first(res, 'clear');
check('a column stick clears its column (+ the match)', cl.cleared.length, 8 + 2);

st = board(); put(st, 3, 3, 0, 'bomb'); put(st, 3, 4, 0); put(st, 4, 5, 0);
res = E.move(st, at(4, 5), at(3, 5)); cl = first(res, 'clear');
check('a bomb clears the 3 x 3 around it (+ the rest of the match)', cl.cleared.length, 9 + 1);

// A Zip Drop moved into a match of 4: it fires, and the new one appears where it was moved to
st = board(); put(st, 0, 0, 0); put(st, 0, 1, 0); put(st, 0, 3, 0); put(st, 1, 2, 0, 'col');
res = E.move(st, at(1, 2), at(0, 2)); cl = first(res, 'clear');
check('a moved Zip Drop in a 4 fires', cl.effects.map(function (e) { return e.t; }), ['col']);
check('the new Zip Drop is where it was moved to', cl.made, [{ i: at(0, 2), s: 'row' }]);
check('the new Zip Drop is a new piece with the sweet', [cl.board.cells[at(0, 2)].s, cl.board.cells[at(0, 2)].k, cl.board.cells[at(0, 2)].id !== st.cells[at(1, 2)].id], ['row', 0, true]);
check('the fired Zip Drop counts as set off', cl.cleared.some(function (q) { return q.i === at(0, 2) && q.s === 'col'; }), true);

// Other ways a special is made while another goes off
// A Flame Drop moved into an L: it goes off, and the new one is where it was moved to
st = board(); put(st, 0, 0, 0); put(st, 0, 1, 0); put(st, 1, 2, 0); put(st, 2, 2, 0); put(st, 0, 3, 0, 'bomb');
res = E.move(st, at(0, 3), at(0, 2)); cl = first(res, 'clear');
check('a moved Flame Drop in an L goes off', cl.effects.map(function (e) { return e.t; }), ['bomb']);
check('the new Flame Drop is where it was moved to', [cl.made, cl.board.cells[at(0, 2)].s], [[{ i: at(0, 2), s: 'bomb' }], 'bomb']);
// A Zip Drop moved into a 5: it goes off, and the Crystal is where it was moved to
st = board(); put(st, 0, 0, 0); put(st, 0, 1, 0); put(st, 0, 3, 0); put(st, 0, 4, 0); put(st, 1, 2, 0, 'row');
res = E.move(st, at(1, 2), at(0, 2)); cl = first(res, 'clear');
check('the Crystal from a moved Zip Drop is where it was moved to', [cl.made, cl.board.cells[at(0, 2)].s, cl.board.cells[at(0, 2)].k], [[{ i: at(0, 2), s: 'crystal' }], 'crystal', -1]);
// A Zip Drop already in the match (not the moved piece): it goes off along the row, and the new one is
// where the moved sweet is, safe from that blast
st = board(); put(st, 0, 0, 0, 'row'); put(st, 0, 1, 0); put(st, 0, 3, 0); put(st, 1, 2, 0);
res = E.move(st, at(1, 2), at(0, 2)); cl = first(res, 'clear');
check('a Zip Drop in the match goes off', cl.effects.map(function (e) { return e.t; }), ['row']);
check('the new Zip Drop is where the moved sweet is, and survives the blast', [cl.made, cl.board.cells[at(0, 2)].s], [[{ i: at(0, 2), s: 'row' }], 'row']);
// A Zip Drop in the match sets off a Flame Drop with its blast: the new Zip Drop still stands
st = board(); put(st, 3, 0, 0, 'col'); put(st, 3, 1, 0); put(st, 3, 3, 0); put(st, 4, 2, 0); put(st, 5, 0, 1, 'bomb');
res = E.move(st, at(4, 2), at(3, 2)); cl = first(res, 'clear');
check('a blast sets off a Flame Drop, and the new Zip Drop stands', [cl.effects.map(function (e) { return e.t; }).sort(), cl.board.cells[at(3, 2)].s], [['bomb', 'col'], 'row']);
// A chain reaction: a sweet falls into row 7 to make A, Zip A, A, A. The usual spot (left middle) holds
// that Zip Drop: it goes off, and the new Zip Drop is in its spot.
st = board(); put(st, 7, 0, 0); put(st, 7, 1, 0, 'col'); put(st, 7, 3, 0);
put(st, 7, 2, 1); put(st, 6, 2, 1); put(st, 5, 3, 1); put(st, 4, 2, 0);
res = E.move(st, at(5, 3), at(5, 2));
var wave2 = res.steps.filter(function (s) { return s.t === 'clear'; })[1];
check('chain reaction: the Zip Drop in the usual spot goes off', wave2 && wave2.effects.map(function (e) { return e.t + e.c; }), ['col1']);
check('chain reaction: the new Zip Drop is in its spot', wave2 && [wave2.made, wave2.board.cells[at(7, 1)].s, wave2.board.cells[at(7, 1)].k], [[{ i: at(7, 1), s: 'row' }], 'row', 0]);

// ----- Combos -----
st = board(); put(st, 3, 3, 0, 'row'); put(st, 3, 4, 1, 'col');
res = E.move(st, at(3, 3), at(3, 4)); cl = first(res, 'clear');
check('line + line: a row and a column', cl.cleared.length, 15);
check('line + line effects', cl.effects.map(function (e) { return e.t + (e.r !== undefined ? e.r : e.c); }), ['row3', 'col4']);

st = board(); put(st, 4, 3, 0, 'row'); put(st, 4, 4, 1, 'bomb');
res = E.move(st, at(4, 3), at(4, 4)); cl = first(res, 'clear');
check('line + bomb: 3 rows and 3 columns', cl.cleared.length, 24 + 24 - 9);

st = board(); put(st, 4, 3, 0, 'bomb'); put(st, 4, 4, 1, 'bomb'); st.dust[at(2, 2)] = 2; st.dust[at(6, 6)] = 2;
res = E.move(st, at(4, 3), at(4, 4)); cl = first(res, 'clear');
check('bomb + bomb: the 5 x 5 around it', cl.cleared.length, 25);
check('bomb + bomb clears dust outright', [cl.board.dust[at(2, 2)], cl.board.dust[at(6, 6)]], [0, 0]);

st = board(); put(st, 0, 0, 0, 'crystal'); st.cells[0].k = -1; put(st, 0, 1, 0); put(st, 5, 5, 0); put(st, 7, 2, 0);
res = E.move(st, at(0, 0), at(0, 1)); cl = first(res, 'clear');
check('crystal + sweet clears every one of that sweet (and itself)', cl.cleared.length, 4);
check('crystal + sweet works without a match', res !== null, true);

st = board(); put(st, 0, 0, 0, 'crystal'); st.cells[0].k = -1; put(st, 0, 1, 0, 'row'); put(st, 5, 5, 0); put(st, 7, 2, 0);
res = E.move(st, at(0, 0), at(0, 1)); cl = first(res, 'clear');
check('crystal + row stick: each of that sweet becomes a row stick and fires', cl.effects.filter(function (e) { return e.t === 'row'; }).length, 3);

st = board(); put(st, 0, 0, 0, 'crystal'); st.cells[0].k = -1; put(st, 0, 1, 0, 'bomb'); put(st, 5, 5, 0); put(st, 7, 2, 0);
res = E.move(st, at(0, 0), at(0, 1)); cl = first(res, 'clear');
check('crystal + bomb: each of that sweet blows up', cl.effects.filter(function (e) { return e.t === 'bomb'; }).length, 3);

st = board(); put(st, 3, 3, 0, 'crystal'); st.cells[at(3, 3)].k = -1; put(st, 3, 4, 0, 'crystal'); st.cells[at(3, 4)].k = -1;
res = E.move(st, at(3, 3), at(3, 4)); cl = first(res, 'clear');
check('crystal + crystal clears the whole board', cl.cleared.length, 64);

st = board(); put(st, 3, 3, 0, 'row'); put(st, 3, 4, 2);
check('a special with a plain sweet still needs a match', E.move(st, at(3, 3), at(3, 4)), null);

// A blast that sets off a crystal: it clears the most common sweet
st = board(); put(st, 2, 0, 1, 'row'); put(st, 2, 1, 1); put(st, 3, 2, 1); put(st, 2, 5, 0, 'crystal'); st.cells[at(2, 5)].k = -1;
res = E.move(st, at(3, 2), at(2, 2)); cl = first(res, 'clear');
check('a crystal hit by a blast goes off too', cl.effects.map(function (e) { return e.t; }), ['row', 'crystal']);

// ----- Dust -----
st = board(); put(st, 0, 0, 0); put(st, 0, 1, 0); put(st, 1, 2, 0); st.dust[0] = 2; st.dust[1] = 1; st.dustScore = true;
res = E.move(st, at(1, 2), at(0, 2)); cl = first(res, 'clear');
check('a hit takes one layer of dust', [cl.board.dust[0], cl.board.dust[1]], [1, 0]);
check('dust layers score 50 each in Score Rush', cl.points, 60 + 2 * E.DUST_POINTS);

// ----- Falling, holes and refills -----
st = board({ noRefill: true }); put(st, 0, 0, 0); put(st, 0, 1, 0); put(st, 1, 2, 0);
var above = st.cells[at(0, 2)].id;
res = E.move(st, at(1, 2), at(0, 2));
check('with no refills the cleared spots stay empty', [res.state.cells[0], res.state.cells[1]], [null, null]);
check('the piece that was swapped down stays', res.state.cells[at(1, 2)].id, above);

var holey = ['########', '########', '..######', '########', '########', '########', '########', '########'];
st = board({ rows: holey, noRefill: true });
var falling = st.cells[at(1, 0)].id;
st.cells[at(3, 0)] = null;
E.settle(st);
check('a piece falls straight through a hole', st.cells[at(3, 0)] && st.cells[at(3, 0)].id, falling);
check('the hole stays empty', st.cells[at(2, 0)], null);

st = board({ rows: holey }); st.cells[at(0, 1)] = null; st.cells[at(3, 1)] = null;
var fell = E.settle(st);
check('refills fill every spot', st.cells.filter(function (p, i) { return st.mask[i] && !p; }).length, 0);
check('new pieces start above the board', Object.keys(fell.spawn).map(function (k) { return fell.spawn[k] < 0; }), [true, true]);

// ----- New boards -----
var ok = true;
for (var s = 1; s <= 200; s++) {
  var g = E.newGame({ seed: s, moves: 20, shaped: s % 2 === 0, dust: s % 3 === 0 });
  if (E.findGroups(g).length || !E.hasMove(g)) ok = false;
  g.cells.forEach(function (p, i) { if (g.mask[i] !== !!p) ok = false; });
}
check('200 new boards: no matches, a move, every spot filled', ok, true);
check('shaped boards pick a shape', E.newGame({ seed: 3, shaped: true }).shape >= 0, true);
check('dust only when asked', E.newGame({ seed: 3 }).dust.some(Boolean), false);
var sets = {}, allSix = true;
for (var s2 = 1; s2 <= 60; s2++) {
  var g6 = E.newGame({ seed: s2, kinds: 6 }), used = {};
  sets[g6.kindSet.join()] = true;
  g6.cells.forEach(function (p) { if (p) used[p.k] = true; });
  if (g6.kindSet.length !== 6 || Object.keys(used).some(function (k) { return g6.kindSet.indexOf(+k) < 0; })) allSix = false;
}
check('each game uses 6 of the 7 sweets, and only those', allSix, true);
check('the left-out sweet varies from game to game', Object.keys(sets).length, 7);
check('dust when asked', E.newGame({ seed: 3, dust: true }).dust.some(Boolean), true);

// ----- Whole games with the bot -----
var seq = 11;
function rand() { seq = (seq * 9301 + 49297) % 233280; return seq / 233280; }
var games = 0, problems = [], scores = [];
[10, 20, 30].forEach(function (moves) {
  for (var n = 0; n < 30; n++) {
    var gs = E.newGame({ seed: 1000 + n * 7 + moves, moves: moves, shaped: n % 2 === 1, dust: n % 3 === 0 });
    var sum = 0, turns = 0;
    while (!gs.over) {
      var m = E.botMove(gs, rand);
      if (!m) { problems.push('no move'); break; }
      var r = E.move(gs, m.a, m.b);
      if (!r) { problems.push('bot move refused'); break; }
      gs = r.state; sum += r.points; turns++;
      if (E.findGroups(gs).length) problems.push('matches left after settling');
      if (gs.cells.some(function (p, i) { return gs.mask[i] !== !!p; })) problems.push('empty spot after settling');
      if (!gs.over && !E.hasMove(gs)) problems.push('no move after settling');
    }
    if (sum !== gs.score) problems.push('score mismatch');
    if (turns !== moves) problems.push('wrong number of moves');
    if (moves === 20) scores.push(gs.score);
    games++;
  }
});
check('90 bot games play out cleanly', problems.slice(0, 3), []);
scores.sort(function (a, b) { return a - b; });
console.log('     bot, 20 moves: median score ' + scores[Math.floor(scores.length / 2)] + ', range ' + scores[0] + '-' + scores[scores.length - 1]);

// Same seed, same moves: same game
function play(seed) {
  var g2 = E.newGame({ seed: seed, moves: 10 }); seq = 5;
  while (!g2.over) { var m2 = E.botMove(g2, rand); g2 = E.move(g2, m2.a, m2.b).state; }
  return g2.score;
}
check('a seeded game replays the same', play(42), play(42));

// ----- Levels -----
function levelBoard(goals, moves) {
  var lv = E.newGame({ mode: 'level', seed: 3, moves: moves || 10, kindSet: [0, 1, 2, 3, 4, 5], goals: goals });
  var plain = board();
  lv.cells = plain.cells.map(function (p) { return p && { id: p.id, k: p.k, s: '' }; }); lv.nextId = plain.nextId;
  return lv;
}
var lg = levelBoard([{ t: 'collect', k: 0, n: 3 }]);
put(lg, 0, 0, 0); put(lg, 0, 1, 0); put(lg, 1, 2, 0);
var lr = E.move(lg, at(1, 2), at(0, 2));
check('collecting 3 cookies meets the goal', lr.state.goals[0].got >= 3, true);
check('a level ends once its goals are met', [lr.state.over, lr.state.won], [true, true]);
check('leftover moves become bonus points', lr.state.bonus, 9 * E.LEFTOVER_POINTS);
check('3 stars with enough moves left', E.starsFor(lr.state, [0, 3, 6]), 3);
var ls = levelBoard([{ t: 'score', n: 60 }], 3);
put(ls, 0, 0, 0); put(ls, 0, 1, 0); put(ls, 1, 2, 0);
var lsr = E.move(ls, at(1, 2), at(0, 2));
check('a score level plays all its moves', lsr.state.over, false);
var lm = levelBoard([{ t: 'make', s: 'stick', n: 1 }]);
put(lm, 0, 0, 0); put(lm, 0, 1, 0); put(lm, 0, 3, 0); put(lm, 1, 2, 0);
check('making a stick counts', E.move(lm, at(1, 2), at(0, 2)).state.goals[0].got, 1);
// Setting off specials, and specials that score double
function rowStickLevel(goals, boost) {
  var l = levelBoard(goals, 10); if (boost) l.boost = boost;
  put(l, 3, 0, 0, 'row'); put(l, 3, 1, 0); put(l, 4, 2, 0);
  return E.move(l, at(4, 2), at(3, 2));
}
check('setting off a Zip Drop counts', rowStickLevel([{ t: 'use', s: 'stick', n: 5 }]).state.goals[0].got, 1);
check('a Flame Drop goal ignores a Zip Drop', rowStickLevel([{ t: 'use', s: 'bomb', n: 5 }]).state.goals[0].got, 0);
var plainPts = first(rowStickLevel([{ t: 'score', n: 1e9 }]), 'clear').points;
var boostPts = first(rowStickLevel([{ t: 'score', n: 1e9 }], ['stick']), 'clear').points;
check('a boosted Zip Drop scores double for what it clears', boostPts - plainPts, 5 * E.BLAST_POINTS);
check('a boost for Flame Drops leaves Zip Drops alone', first(rowStickLevel([{ t: 'score', n: 1e9 }], ['bomb']), 'clear').points, plainPts);
var lc = levelBoard([{ t: 'use', s: 'stick', n: 5 }]);
put(lc, 2, 2, 0, 'row'); put(lc, 2, 3, 1, 'bomb');
check('a Zip Drop set off in a combo counts', E.move(lc, at(2, 2), at(2, 3)).state.goals[0].got, 1);
// Starting specials: placed from the seed, off the edge, none touching
var sp = E.newGame({ mode: 'level', seed: 9, moves: 10, kindSet: [0, 1, 2, 3], goals: [{ t: 'score', n: 1e9 }], start: ['stick', 'stick', 'bomb', 'crystal'] });
var spots = []; sp.cells.forEach(function (p, i) { if (p && p.s) spots.push(i); });
check('starting specials are all placed', spots.map(function (i) { return E.specialKind(sp.cells[i].s); }).sort(), ['bomb', 'crystal', 'stick', 'stick']);
check('starting specials are off the edge', spots.every(function (i) { var r = Math.floor(i / 8), c = i % 8; return r > 0 && r < 7 && c > 0 && c < 7; }), true);
check('starting specials do not touch', spots.every(function (i) { return spots.every(function (j) { return i === j || Math.abs(Math.floor(i / 8) - Math.floor(j / 8)) > 1 || Math.abs(i % 8 - j % 8) > 1; }); }), true);
check('a starting board still has no match', E.findGroups(sp).length, 0);
// Sugar dust scores in a level that sets dustPoints
var ld = levelBoard([{ t: 'score', n: 1e9 }]); ld.dustScore = true; ld.dustPoints = 200; ld.dust[at(0, 0)] = 1;
put(ld, 0, 0, 0); put(ld, 0, 1, 0); put(ld, 1, 2, 0);
check('a layer of dust scores the level\'s dust points', first(E.move(ld, at(1, 2), at(0, 2)), 'clear').points, 60 + 200);
// Column refills: the same column gets the same new sweets whatever happens elsewhere
var ca = levelBoard([{ t: 'score', n: 1e9 }]), cb = E.clone(ca);
function colNext(st0, c) { var t = E.clone(st0); t.cells[c] = null; E.settle(t); return t.cells[c].k; }
var seqA = [], seqB = [];
for (var q = 0; q < 6; q++) { seqA.push(colNext(ca, 4)); ca.cells[4] = null; E.settle(ca); }
cb.cells[1] = null; E.settle(cb); cb.cells[6] = null; E.settle(cb);
for (q = 0; q < 6; q++) { seqB.push(colNext(cb, 4)); cb.cells[4] = null; E.settle(cb); }
check('a column\'s refills don\'t depend on other columns', seqA, seqB);

// Clear-out: no refills, no move limit; play goes on until no move is left
var cProblems = [], cLeft = [];
for (var cs = 1; cs <= 20; cs++) {
  var cg = E.newGame({ mode: 'clear', moves: 0, kinds: 4 + cs % 3, seed: cs, refill: false }), before = E.piecesLeft(cg), turns = 0;
  if (before !== 64) cProblems.push('starts with ' + before);
  while (!cg.over && turns < 200) {
    var cm = E.botMove(cg, rand), cr = E.move(cg, cm.a, cm.b);
    if (cr.steps.some(function (s) { return s.t === 'shuffle' || (s.t === 'fall' && Object.keys(s.spawn).length); })) cProblems.push('refilled or shuffled');
    cg = cr.state; turns++;
    var nowLeft = E.piecesLeft(cg);
    if (nowLeft >= before) cProblems.push('a move cleared nothing'); before = nowLeft;
  }
  if (E.hasMove(cg) || cg.movesUsed !== turns) cProblems.push('ended with a move left');
  cLeft.push(before);
}
check('Clear-out games play to the end without refills', cProblems.slice(0, 3), []);
console.log('     bot, Clear-out: sweets left ' + cLeft.sort(function (a, b) { return a - b; }).join(' '));

// Clear-out stars: the same targets every time for a board, in order, and graded right
(function () {
  var b = E.newGame({ mode: 'clear', moves: 0, kinds: 5, seed: 99, refill: false });
  var t = E.clearStars(b), t2 = E.clearStars(E.newGame({ mode: 'clear', moves: 0, kinds: 5, seed: 99, refill: false }));
  check('Clear-out stars are the same each time', t2, t);
  check('Clear-out stars in order', t[0] > t[1] && t[1] > t[2] && t[2] >= 0, true);
  check('Clear-out stars graded', [t[0] + 1, t[0], t[1], t[2]].map(function (n) { return E.clearStarsFor(n, t); }), [0, 1, 2, 3]);
})();

console.log(failures ? failures + ' FAILED' : 'all passed');
process.exit(failures ? 1 : 0);
