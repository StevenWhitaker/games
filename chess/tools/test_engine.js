#!/usr/bin/env node
/*
 * Engine tests. Run:  node chess/tools/test_engine.js [--quick]
 *
 * "Perft" counts every legal move sequence to a fixed depth from well-known
 * test positions and compares with published totals (chessprogramming.org).
 * Any rules bug (castling, en passant, promotion, pins, checks) shows up as
 * a wrong count.
 */
'use strict';
var path = require('path');
var Chess = require(path.join(__dirname, '..', 'engine.js'));

var quick = process.argv.indexOf('--quick') >= 0;
var failures = 0;

function check(name, got, want) {
  var ok = got === want;
  if (!ok) failures++;
  console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : '  got ' + got + ', want ' + want));
}

var PERFT = [
  ['start', Chess.START_FEN, [20, 400, 8902, 197281, 4865609]],
  ['kiwipete', 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', [48, 2039, 97862, 4085603]],
  ['pos3', '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', [14, 191, 2812, 43238, 674624]],
  ['pos4', 'r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', [6, 264, 9467, 422333]],
  ['pos5', 'rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', [44, 1486, 62379, 2103487]],
  ['pos6', 'r4rk1/1pp1qppp/p1np1n2/2b1p1B1/2B1P1b1/P1NP1N2/1PP1QPPP/R4RK1 w - - 0 10', [46, 2079, 89890, 3894594]]
];

console.log('# Perft');
var t0 = Date.now();
PERFT.forEach(function (t) {
  var pos = new Chess.Position();
  pos.setFEN(t[1]);
  var h1 = pos.h1, h2 = pos.h2;
  var maxD = quick ? Math.min(3, t[2].length) : t[2].length;
  for (var d = 1; d <= maxD; d++) check(t[0] + ' depth ' + d, pos.perft(d), t[2][d - 1]);
  check(t[0] + ' hash restored after search', pos.h1 === h1 && pos.h2 === h2, true);
  var fresh = new Chess.Position();
  fresh.setFEN(t[1]);
  check(t[0] + ' board restored after search', pos.board.join() === fresh.board.join(), true);
});
console.log('perft time ' + (Date.now() - t0) + ' ms');

console.log('# Game status');
function statusAfter(fen, moves) {
  var pos = new Chess.Position();
  pos.setFEN(fen || Chess.START_FEN);
  (moves || []).forEach(function (u) { if (!pos.playUci(u)) throw new Error('illegal ' + u); });
  return pos.status();
}
check('fool\'s mate', statusAfter(null, ['f2f3', 'e7e5', 'g2g4', 'd8h4']), 'checkmate');
check('stalemate', statusAfter('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1'), 'stalemate');
check('threefold repetition',
  statusAfter(null, ['g1f3', 'g8f6', 'f3g1', 'f6g8', 'g1f3', 'g8f6', 'f3g1', 'f6g8']), 'repetition');
check('two repeats is not yet a draw', statusAfter(null, ['g1f3', 'g8f6', 'f3g1', 'f6g8']), null);
check('fifty-move rule', statusAfter('8/8/4k3/8/8/4K3/4R3/8 w - - 99 80', ['e2e1']), 'fifty');
check('K v K', statusAfter('8/8/4k3/8/8/4K3/8/8 w - - 0 1'), 'material');
check('K+N v K', statusAfter('8/8/4k3/8/8/4K3/3N4/8 w - - 0 1'), 'material');
// d6 and d2 are both dark squares; c6 is light.
check('K+B v K+B same color', statusAfter('8/8/3bk3/8/8/4K3/3B4/8 w - - 0 1'), 'material');
check('K+B v K+B opposite color', statusAfter('8/8/2b1k3/8/8/4K3/3B4/8 w - - 0 1'), null);
check('K+N+N v K is playable', statusAfter('8/8/4k3/8/8/4K3/2NN4/8 w - - 0 1'), null);
check('K+P v K is playable', statusAfter('8/8/4k3/8/8/4K3/4P3/8 w - - 0 1'), null);

console.log('# Computer');
function bestMove(fen, level) {
  var pos = new Chess.Position();
  pos.setFEN(fen);
  return Chess.moveToUci(Chess.chooseMoveFromPosition(pos, level));
}
['medium', 'hard'].forEach(function (lv) {
  check(lv + ' plays mate in one', bestMove('6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1', lv), 'a1a8');
});
var mates = 0;
for (var t = 0; t < 200; t++) if (bestMove('6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1', 'easy') === 'a1a8') mates++;
console.log('     easy played the mate in one ' + mates + ' of 200 times');
check('easy sometimes plays mate in one, sometimes misses it', mates > 40 && mates < 160, true);
check('hard takes a free queen', bestMove('4k3/8/8/3q4/8/8/3R4/4K3 w - - 0 1', 'hard'), 'd2d5');
check('hard does not hang its queen to a pawn', bestMove('4k3/8/8/2p5/8/8/8/3QK3 w - - 0 1', 'hard') !== 'd1d4', true);

if (failures) {
  console.log('\n' + failures + ' FAILED');
  process.exit(1);
}
console.log('\nall passed');
