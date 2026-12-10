#!/usr/bin/env node
/*
 * Rules tests for engine.js. Run:  node colorland/tools/test_engine.js
 */
'use strict';
var path = require('path');
var CL = require(path.join(__dirname, '..', 'engine.js'));

var failures = 0;
function check(name, got, want) {
  var ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) failures++;
  console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : '  got ' + JSON.stringify(got) + ', want ' + JSON.stringify(want)));
}

// Seeded random numbers so runs repeat.
function rng(seed) {
  return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
}

var b = CL.buildBoard(), SQ = b.squares;
function firstOf(type, from) { for (var i = from || 0; i < SQ.length; i++) if (SQ[i].type === type) return i; return -1; }

// ----- Board -----
check('start first, finish last', [SQ[0].type, SQ[b.finish].type, b.finish], ['start', 'finish', SQ.length - 1]);
check('108 colored squares', SQ.filter(function (q) { return q.type === 'color'; }).length, 108);
check('6 landmarks, one per region, in order', b.landmarks.map(function (i) { return [SQ[i].landmark, SQ[i].region]; }),
  [[0, 0], [1, 1], [2, 2], [3, 3], [4, 4], [5, 5]]);
var cycle = true, k = 0;
SQ.forEach(function (q) { if (q.type === 'color') { if (q.color !== k % 6) cycle = false; k++; } });
check('colors cycle red→purple all the way', cycle, true);
check('2 bridges, both going forward', b.bridgeList.length === 2 && b.bridgeList.every(function (x) { return x.to - x.from >= 8; }), true);
check('bridge ends are colored squares', b.bridgeList.every(function (x) { return SQ[x.from].type === 'color' && SQ[x.to].type === 'color'; }), true);
check('bridges go straight up one row', b.bridgeList.map(function (x) {
  return SQ[x.to].row - SQ[x.from].row === 1 && Math.abs(SQ[x.to].x - SQ[x.from].x) < 20;
}), [true, true]);
var snails = Object.keys(b.snails).map(Number);
check('3 snails on colored squares', snails.length === 3 && snails.every(function (i) { return SQ[i].type === 'color'; }), true);
check('each snail has its own 2 colors, every color once', snails.map(function (i) { return b.snails[i]; })
  .reduce(function (a, p) { return a.concat(p); }, []).sort(), [0, 1, 2, 3, 4, 5]);
check('snails sit on straight runs (room for the sign)', snails.every(function (i) { return SQ[i].onRun; }), true);
check('no snail on or next to a bridge end', snails.every(function (i) {
  return b.bridgeList.every(function (x) { return Math.abs(i - x.from) > 1 && Math.abs(i - x.to) > 1; });
}), true);
var overlap = false;
for (var i = 0; i < SQ.length; i++) for (var j = i + 1; j < SQ.length; j++) {
  if (Math.hypot(SQ[i].x - SQ[j].x, SQ[i].y - SQ[j].y) < SQ[i].half + SQ[j].half) overlap = true;
}
check('no squares overlap', overlap, false);
check('everything inside the board', SQ.every(function (q) {
  return q.x - q.half >= 0 && q.x + q.half <= b.width && q.y - q.half >= 0 && q.y + q.half <= b.height;
}), true);
check('path climbs: start at the bottom, finish at the top', SQ[0].y > SQ[50].y && SQ[50].y > SQ[b.finish].y, true);

// ----- Cards -----
var deck = CL.makeDeck();
check('60 cards', deck.length, 60);
check('7 singles, 2 doubles per color, 6 pictures', [
  deck.filter(function (c) { return c === 's0'; }).length,
  deck.filter(function (c) { return c === 'd4'; }).length,
  deck.filter(function (c) { return c.charAt(0) === 'l'; }).length], [7, 2, 6]);
check('parseCard', [CL.parseCard('s2'), CL.parseCard('d5'), CL.parseCard('l1'), CL.parseCard('x1'), CL.parseCard(3)],
  [{ color: 2, count: 1 }, { color: 5, count: 2 }, { landmark: 1 }, null, null]);

function colorSquares(c) { var out = []; SQ.forEach(function (q, i) { if (q.type === 'color' && q.color === c) out.push(i); }); return out; }
check('red from start: first red square', CL.cardTarget(b, 0, 's0'), colorSquares(0)[0]);
check('double red from start: second red square', CL.cardTarget(b, 0, 'd0'), colorSquares(0)[1]);
check('purple from start: 6th square', CL.cardTarget(b, 0, 's5'), 6);
var red1 = colorSquares(0)[0];
check('same color again moves a full lap of 6', CL.cardTarget(b, red1, 's0') - red1, 6);
check('color skips over the landmark square', CL.cardTarget(b, b.landmarks[0] - 1, 's' + SQ[b.landmarks[0] + 1].color), b.landmarks[0] + 1);
check('picture card goes to its landmark', CL.cardTarget(b, 50, 'l4'), b.landmarks[4]);
var lastRed = colorSquares(0).pop();
check('no square of that color left: the finish', CL.cardTarget(b, lastRed, 's0'), b.finish);
check('double with only one left: the finish', CL.cardTarget(b, b.finish - 3, 'd' + SQ[b.finish - 2].color), b.finish);

check('outcome: move', CL.outcome(b, 0, 's1', false), { kind: 'move', target: 2 });
check('outcome: backward picture is a move', CL.outcome(b, 60, 'l0', false), { kind: 'move', target: b.landmarks[0] });
check('outcome: backward picture with no going back: redraw', CL.outcome(b, 60, 'l0', true).kind, 'redraw');
check('outcome: forward picture with no going back: move', CL.outcome(b, 60, 'l5', true).kind, 'move');
check('outcome: already on that picture: stay', CL.outcome(b, b.landmarks[2], 'l2', true), { kind: 'stay', target: b.landmarks[2] });

// ----- Landing -----
var br = b.bridgeList[0];
check('landing on a bridge climbs it', CL.landing(b, br.from), { bridge: br.to, final: br.to, snail: false, win: false });
check('landing on the top of a bridge does nothing', CL.landing(b, br.to).bridge, null);
check('landing on a snail', CL.landing(b, snails[0]).snail, true);
var pair = b.snails[snails[0]], other = [0, 1, 2, 3, 4, 5].filter(function (x) { return pair.indexOf(x) < 0; });
check("stuck: another color doesn't free you", CL.outcome(b, snails[0], 's' + other[0], false, true), { kind: 'blocked', target: snails[0] });
check("stuck: a picture doesn't free you", CL.outcome(b, snails[0], 'l5', false, true).kind, 'blocked');
check("stuck, no going back: a picture behind you is redrawn, not a miss", CL.outcome(b, snails[0], 'l0', true, true).kind, 'redraw');
check("stuck, no going back: a picture ahead is still a miss", CL.outcome(b, snails[0], 'l5', true, true).kind, 'blocked');
check("stuck, going back allowed: a picture behind you is a miss", CL.outcome(b, snails[0], 'l0', false, true).kind, 'blocked');
check('stuck: either snail color frees you and moves you', [
  CL.outcome(b, snails[0], 's' + pair[0], false, true), CL.outcome(b, snails[0], 'd' + pair[1], false, true)],
  [{ kind: 'move', target: CL.cardTarget(b, snails[0], 's' + pair[0]) }, { kind: 'move', target: CL.cardTarget(b, snails[0], 'd' + pair[1]) }]);
check('not stuck: any card moves you off a snail square', CL.outcome(b, snails[0], 's' + other[0], false, false).kind, 'move');
check('landing on the finish wins', CL.landing(b, b.finish).win, true);

// ----- Turns -----
var st = CL.newGame([{ animal: 'fox' }, { animal: 'frog', cpu: true }, { animal: 'owl' }], false, rng(1));
check('new game: all on start, player 1 first', [st.players.map(function (p) { return p.pos; }), st.turn, st.card], [[0, 0, 0], 0, null]);
check('cpu flag kept', st.players.map(function (p) { return p.cpu; }), [false, true, false]);
var c = CL.drawCard(st, rng(2));
check('draw takes the top card', [st.card, st.deck.length], [c, 59]);
st.misses = 2;
CL.arrive(b, st, snails[0]);
check('snail: stuck', st.players[0].stuck, true);
CL.nextTurn(st);
check('next turn discards the card and resets', [st.turn, st.card, st.discard, st.misses], [1, null, [c], 0]);
CL.nextTurn(st); CL.nextTurn(st);
check('a stuck player still gets turns (to try to get free)', [st.turn, st.players[0].stuck], [0, true]);
CL.arrive(b, st, CL.cardTarget(b, snails[0], 's' + pair[0]));
check('moving off the snail: free', st.players[0].stuck, false);
st.turn = 1;

CL.arrive(b, st, br.from);
check('bridge moves the player up', st.players[1].pos, br.to);
CL.arrive(b, st, b.finish);
check('reaching the finish wins', st.winner, 1);

st = CL.newGame([{ animal: 'fox' }, { animal: 'frog' }], true, rng(3));
st.discard = st.deck.splice(0, 59);
CL.drawCard(st, rng(4));
check('last card drawn', st.deck.length, 0);
CL.nextTurn(st);
CL.drawCard(st, rng(5));
check('empty deck: discards shuffled back', [st.deck.length, st.discard.length], [59, 0]);
CL.discardCard(st);
check('discardCard (redraw) keeps the turn', [st.turn, st.card, st.discard.length], [1, null, 1]);

// ----- Saved games -----
function ok(a) { return ['fox', 'frog', 'owl'].indexOf(a) >= 0; }
st = CL.newGame([{ animal: 'fox' }, { animal: 'frog' }], true, rng(6));
CL.drawCard(st, rng(7));
var copy = JSON.parse(JSON.stringify(st));
check('a real save is valid', CL.validState(b, copy, ok) !== null, true);
check('...and keeps everything', CL.validState(b, copy, ok), st);
function broken(fn) { var s = JSON.parse(JSON.stringify(st)); fn(s); return CL.validState(b, s, ok); }
check('rejects: a lost card', broken(function (s) { s.deck.pop(); }), null);
check('rejects: an extra card', broken(function (s) { s.discard.push('s0'); }), null);
check('rejects: bad position', broken(function (s) { s.players[0].pos = 999; }), null);
check('rejects: unknown animal', broken(function (s) { s.players[0].animal = 'dragon'; }), null);
check('rejects: same animal twice', broken(function (s) { s.players[1].animal = 'fox'; }), null);
check('rejects: bad turn', broken(function (s) { s.turn = 2; }), null);
check('rejects: one player', broken(function (s) { s.players.pop(); }), null);
check('rejects: nonsense', [CL.validState(b, null, ok), CL.validState(b, 'x', ok)], [null, null]);

// ----- Whole games -----
function play(n, noBack, seed) {
  var r = rng(seed), players = [];
  for (var i = 0; i < n; i++) players.push({ animal: 'a' + i });
  var s = CL.newGame(players, noBack, r), turns = 0, back = 0, stuck = 0, bridges = 0, stuckTurns = 0;
  while (s.winner < 0 && turns < 5000) {
    var p = s.players[s.turn], card = CL.drawCard(s, r), o = CL.outcome(b, p.pos, card, noBack, p.stuck);
    while (o.kind === 'redraw') { CL.discardCard(s); card = CL.drawCard(s, r); o = CL.outcome(b, p.pos, card, noBack, p.stuck); }
    if (o.kind === 'blocked') stuckTurns++;
    if (o.kind === 'move') {
      if (o.target < p.pos) back++;
      var land = CL.arrive(b, s, o.target);
      if (land.bridge !== null) bridges++;
      if (land.snail) stuck++;
    }
    if (s.winner < 0) CL.nextTurn(s);
    turns++;
    var total = s.deck.length + s.discard.length + (s.card ? 1 : 0);
    if (total !== 60) throw new Error('cards lost: ' + total);
  }
  return { turns: turns, back: back, stuck: stuck, stuckTurns: stuckTurns, bridges: bridges, winner: s.winner };
}
var games = 0, turns = 0, maxTurns = 0, backs = 0, nbBacks = 0, bridges = 0, stuck = 0, stuckTurns = 0;
for (var g = 0; g < 1000; g++) {
  var res = play(2 + g % 3, false, g + 11);
  games++; turns += res.turns; maxTurns = Math.max(maxTurns, res.turns);
  backs += res.back; bridges += res.bridges; stuck += res.stuck; stuckTurns += res.stuckTurns;
  nbBacks += play(2 + g % 3, true, g + 5011).back;
}
check('1000 games all finish', maxTurns < 5000, true);
check('no going back: nobody ever moves backward', nbBacks, 0);
check('bridges and snails come up', bridges > 0 && stuck > 0 && backs > 0, true);
console.log('     (avg ' + (turns / games).toFixed(1) + ' turns per game, longest ' + maxTurns +
  '; per game: ' + (backs / games).toFixed(2) + ' backward pictures, ' + (bridges / games).toFixed(2) + ' bridges, ' +
  (stuck / games).toFixed(2) + ' snails, ' + (stuckTurns / stuck).toFixed(1) + ' turns stuck per snail)');

console.log(failures ? failures + ' failed' : 'all passed');
process.exit(failures ? 1 : 0);
