/*
 * The levels, as designed. tools/tune_levels.js reads this, plays each level many times with a
 * bot that plays like a casual person on a first try, and writes levels.js (what the game loads) with:
 *   - the moves, the goal counts or the score targets, and the star thresholds, so the first-try
 *     chances of 1, 2 and 3 stars match the level's place in its stage (see tune_levels.js)
 *   - for a level that teaches something (teach), a starting board where that move exists
 *
 * A level: {
 *   id: never changes, even if the level moves (progress is kept by id)
 *   sweets: which sweets are in play
 *   goals: [{ t: 'score' }, { t: 'collect', k: 'donut', n: 20 }, { t: 'dust' }, { t: 'make', s: 'stick'|'bomb'|'crystal', n }]
 *     (a score goal's target is set by the tuner; collect/make counts are scaled by it when moves is given)
 *   moves: fixed for score levels, and for collect/make levels (the tuner then scales the goal
 *     counts to fit); otherwise (dust, or teaching) the tuner sets it
 *   shape: 8 rows of '#' (spot) and '.' (hole); dust: 8 rows of '0', '1', '2' layers
 *   teach: 'match' | 'stick' | 'bomb' | 'crystal' | 'combo': the first board has that move, shown at once
 *   start: specials on the first board, like ['stick', 'stick'] (spots picked from the seed)
 *   boost: specials whose blasts score double, like ['stick'] (said on the level's intro)
 *   specials: [{ i, s }] specials at fixed spots on the first board (like two side by side for a combo)
 *   place: [{ i, k }] sweets at fixed spots on the first board, like [{ i: 27, k: 'mint' }]
 *   hint: a hint card shown the first time the level starts (each stage's first level shows the stage's)
 *   pass: first-try chances for 1, 2 and 3 stars, in place of the usual ones for its place in the
 *     stage (for a level the bot finds easier than people do)
 * A score level can have one more goal, like clearing the dust: then it's won only if that goal is met
 * too, the stars still go by points, and the tuner sets the moves.
 * }
 * The 5th level of each stage is its challenge.
 */
'use strict';

// World 1 uses 4 sweets (easier: more matches and cascades), except its final level.
var FOUR = 'cookie donut mint cupcake';
var FOUR_B = 'donut mint cotton bear';
var FOUR_C = 'cookie cupcake cotton bear';
var FOUR_D = 'cookie donut gumdrop cupcake';
var FOUR_E = 'cookie gumdrop cupcake bear';
var FOUR_F = 'cookie donut cupcake cotton';
var FIVE = 'cookie donut mint gumdrop cupcake';

var RING = ['########', '########', '##....##', '##.##.##', '##.##.##', '##....##', '########', '########'];
var HOURGLASS = ['########', '.######.', '..####..', '...##...', '...##...', '..####..', '.######.', '########'];
var TWIN = ['###..###', '###..###', '###..###', '########', '########', '###..###', '###..###', '###..###'];
var CROSS = ['..####..', '..####..', '########', '########', '########', '########', '..####..', '..####..'];
var STEPS = ['####....', '#####...', '######..', '#######.', '########', '########', '########', '########'];
var DIAMOND = ['...##...', '..####..', '.######.', '########', '########', '.######.', '..####..', '...##...'];

var D_BAND = ['00000000', '00000000', '00000000', '00000000', '00000000', '11111111', '11111111', '00000000'];
var D_MIDDLE = ['00000000', '00000000', '00111100', '00122100', '00122100', '00111100', '00000000', '00000000'];
var D_BOTTOM = ['00000000', '00000000', '00000000', '00000000', '00000000', '00000000', '11111111', '12222221'];
var D_CHECK = ['10101010', '01010101', '10101010', '01010101', '10101010', '01010101', '10101010', '01010101'];
var D_CORNERS = ['11000011', '11000011', '00000000', '00000000', '00000000', '00000000', '11000011', '11000011'];
// Two specials side by side in the middle of the board, for a combo shown at the start
function pair(a, b) { return [{ i: 4 * 8 + 3, s: a }, { i: 4 * 8 + 4, s: b }]; }
var D_RING = ['00000000', '01111110', '01000010', '01000010', '01000010', '01000010', '01111110', '00000000'];

module.exports = [
  { name: 'First Bites', hint: 'swap', levels: [
    { id: 'fb1', sweets: FOUR, goals: [{ t: 'score' }], moves: 12, teach: 'match' },
    { id: 'fb2', sweets: FOUR, goals: [{ t: 'collect', k: 'donut', n: 30 }], moves: 18 },
    { id: 'fb3', sweets: FOUR, goals: [{ t: 'collect', k: 'cupcake', n: 35 }, { t: 'collect', k: 'mint', n: 35 }], moves: 18 },
    { id: 'fb4', sweets: FOUR, goals: [{ t: 'collect', k: 'cookie', n: 40 }, { t: 'collect', k: 'donut', n: 40 }], moves: 18 },
    { id: 'fb5', sweets: FOUR_D, goals: [{ t: 'collect', k: 'cookie', n: 45 }, { t: 'collect', k: 'gumdrop', n: 45 }, { t: 'collect', k: 'donut', n: 45 }], moves: 22 }
  ] },
  { name: 'Zip Drops', hint: 'stick', levels: [
    { id: 'ts1', sweets: FOUR_B, goals: [{ t: 'make', s: 'stick', n: 3 }], teach: 'stick' },
    { id: 'ts2', sweets: FOUR_B, goals: [{ t: 'collect', k: 'bear', n: 35 }, { t: 'use', s: 'stick', n: 3 }], moves: 20, start: ['stick', 'stick'] },
    { id: 'ts3', sweets: FOUR_B, goals: [{ t: 'make', s: 'stick', n: 5 }, { t: 'collect', k: 'cotton', n: 30 }], moves: 20, start: ['stick', 'stick'] },
    { id: 'ts4', sweets: FOUR_B, goals: [{ t: 'score' }], moves: 20, specials: pair('row', 'col'), start: ['stick'], boost: ['stick'], teach: 'combo', hint: 'combo' },
    { id: 'ts5', sweets: FOUR_B, goals: [{ t: 'make', s: 'stick', n: 7 }, { t: 'collect', k: 'donut', n: 60 }], moves: 24, start: ['stick', 'stick', 'stick'] }
  ] },
  { name: 'Flame Drops & Crystals', hint: 'bomb', levels: [
    { id: 'fc1', sweets: FOUR_C, goals: [{ t: 'make', s: 'bomb', n: 3 }], teach: 'bomb' },
    { id: 'fc2', sweets: FOUR_C, goals: [{ t: 'use', s: 'crystal', n: 2 }], teach: 'crystal' },
    { id: 'fc3', sweets: FOUR_C, goals: [{ t: 'score' }], moves: 20, start: ['bomb', 'bomb', 'crystal'], boost: ['bomb', 'crystal'] },
    { id: 'fc4', sweets: FOUR_E, goals: [{ t: 'make', s: 'bomb', n: 3 }, { t: 'collect', k: 'cupcake', n: 40 }], moves: 20, specials: pair('row', 'bomb'), start: ['bomb'], teach: 'combo', hint: 'combo2' },
    { id: 'fc5', sweets: FOUR_C, goals: [{ t: 'make', s: 'bomb', n: 3 }, { t: 'make', s: 'crystal', n: 1 }, { t: 'collect', k: 'cotton', n: 40 }], moves: 24, start: ['bomb', 'bomb', 'crystal'],
      pass: [0.6, 0.35, 0.1] } // played harder than the bot found it: Crystals come down to luck
  ] },
  { name: 'Shaped Boards', hint: 'shape', levels: [
    { id: 'sb1', sweets: FOUR, goals: [{ t: 'collect', k: 'mint', n: 12 }], shape: RING, moves: 16,
      place: [{ i: 27, k: 'mint' }] }, // a peppermint on the middle island (only a special can reach it)
    { id: 'sb2', sweets: FOUR, goals: [{ t: 'score' }], moves: 18, shape: HOURGLASS },
    { id: 'sb3', sweets: FOUR_B, goals: [{ t: 'collect', k: 'cotton', n: 25 }, { t: 'make', s: 'stick', n: 2 }], shape: TWIN, moves: 18 },
    { id: 'sb4', sweets: FOUR_E, goals: [{ t: 'collect', k: 'gumdrop', n: 45 }, { t: 'collect', k: 'cupcake', n: 45 }], shape: CROSS, moves: 20 },
    { id: 'sb5', sweets: FOUR, goals: [{ t: 'collect', k: 'donut', n: 20 }, { t: 'make', s: 'bomb', n: 1 }], shape: DIAMOND, moves: 24, start: ['crystal'] }
  ] },
  { name: 'Sugar Dust', hint: 'dust', levels: [
    { id: 'sd1', sweets: FOUR, goals: [{ t: 'dust' }], dust: D_BAND },
    { id: 'sd2', sweets: FOUR_B, goals: [{ t: 'score' }, { t: 'dust' }], dust: D_CORNERS },
    { id: 'sd3', sweets: FOUR_C, goals: [{ t: 'dust' }, { t: 'collect', k: 'bear', n: 30 }], dust: D_MIDDLE },
    { id: 'sd4', sweets: FOUR_B, goals: [{ t: 'dust' }], dust: D_BOTTOM, start: ['stick', 'stick'] },
    { id: 'sd5', sweets: FOUR_F, goals: [{ t: 'dust' }], dust: D_CHECK }
  ] },
  { name: 'Mix 1', levels: [
    { id: 'm1a', sweets: FOUR_B, goals: [{ t: 'dust' }], dust: D_RING, shape: STEPS },
    { id: 'm1b', sweets: FOUR, goals: [{ t: 'score' }], moves: 22, shape: TWIN, start: ['stick', 'bomb'], boost: ['stick', 'bomb', 'crystal'] },
    { id: 'm1c', sweets: FOUR_C, goals: [{ t: 'dust' }, { t: 'make', s: 'bomb', n: 5 }], dust: D_MIDDLE, shape: CROSS },
    { id: 'm1d', sweets: FOUR_B, goals: [{ t: 'collect', k: 'cotton', n: 14 }, { t: 'collect', k: 'mint', n: 14 }], shape: RING, moves: 20, start: ['stick', 'bomb'] },
    { id: 'm1e', sweets: FIVE, goals: [{ t: 'dust' }, { t: 'collect', k: 'cupcake', n: 25 }], dust: D_MIDDLE, shape: HOURGLASS }
  ] }
];
