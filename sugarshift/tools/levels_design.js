/*
 * The levels, as designed. tools/tune_levels.js reads this, plays each level many times
 * with a randomized bot, and writes levels.js (what the game loads) with:
 *   - moves (or, for a score goal, the target) set so a casual bot (a random move half the time)
 *     wins about `win` of the time
 *   - the star thresholds, from the same bot (2 stars: its typical win; 3: about its best 15%)
 *   - for a level that teaches something (teach), a starting board where that move exists
 *
 * A level: {
 *   id: never changes, even if the level moves (progress is kept by id)
 *   sweets: which sweets are in play
 *   goals: [{ t: 'score' }, { t: 'collect', k: 'donut', n: 20 }, { t: 'dust' }, { t: 'make', s: 'stick'|'bomb'|'crystal', n }]
 *     (a score goal's target is set by the tuner)
 *   moves: fixed for score levels, and for collect/make levels (the tuner then scales the goal
 *     counts to fit); otherwise (dust, or teaching) the tuner sets it
 *   win: the casual bot's target win rate
 *   bot: 'random' to tune the win rate with a bot that only makes random moves (stars
 *     too), for the first stage, where new players play about like that
 *   shape: 8 rows of '#' (spot) and '.' (hole); dust: 8 rows of '0', '1', '2' layers
 *   teach: 'match' | 'stick' | 'bomb' | 'crystal' | 'combo': the first board has that move, shown at once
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
var D_CORNERS = ['11000011', '11000011', '00000000', '00000000', '00000000', '00000000', '11000011', '11000011'];
var D_MIDDLE = ['00000000', '00000000', '00111100', '00122100', '00122100', '00111100', '00000000', '00000000'];
var D_BOTTOM = ['00000000', '00000000', '00000000', '00000000', '00000000', '00000000', '11111111', '12222221'];
var D_CHECK = ['10101010', '01010101', '10101010', '01010101', '10101010', '01010101', '10101010', '01010101'];
var D_RING = ['00000000', '01111110', '01000010', '01000010', '01000010', '01000010', '01111110', '00000000'];

module.exports = [
  { name: 'First Bites', hint: 'swap', levels: [
    { id: 'fb1', sweets: FOUR, goals: [{ t: 'score' }], moves: 12, win: 0.97, bot: 'random', teach: 'match' },
    { id: 'fb2', sweets: FOUR, goals: [{ t: 'collect', k: 'donut', n: 30 }], moves: 14, win: 0.92, bot: 'random' },
    { id: 'fb3', sweets: FOUR, goals: [{ t: 'collect', k: 'cupcake', n: 35 }, { t: 'collect', k: 'mint', n: 35 }], moves: 14, win: 0.88, bot: 'random' },
    { id: 'fb4', sweets: FOUR, goals: [{ t: 'score' }], moves: 15, win: 0.85, bot: 'random' },
    { id: 'fb5', sweets: FOUR_D, goals: [{ t: 'collect', k: 'cookie', n: 45 }, { t: 'collect', k: 'gumdrop', n: 45 }, { t: 'collect', k: 'donut', n: 45 }], moves: 18, win: 0.55, bot: 'random' }
  ] },
  { name: 'Twist Sticks', hint: 'stick', levels: [
    { id: 'ts1', sweets: FOUR_B, goals: [{ t: 'make', s: 'stick', n: 3 }], win: 0.97, teach: 'stick' },
    { id: 'ts2', sweets: FOUR_B, goals: [{ t: 'collect', k: 'bear', n: 35 }], moves: 15, win: 0.88 },
    { id: 'ts3', sweets: FOUR_B, goals: [{ t: 'make', s: 'stick', n: 5 }, { t: 'collect', k: 'cotton', n: 30 }], moves: 15, win: 0.82 },
    { id: 'ts4', sweets: FOUR_B, goals: [{ t: 'score' }], moves: 18, win: 0.8 },
    { id: 'ts5', sweets: FOUR_B, goals: [{ t: 'make', s: 'stick', n: 7 }, { t: 'collect', k: 'donut', n: 60 }], moves: 18, win: 0.45 }
  ] },
  { name: 'Flames & Crystals', hint: 'bomb', levels: [
    { id: 'fc1', sweets: FOUR_C, goals: [{ t: 'make', s: 'bomb', n: 3 }], win: 0.97, teach: 'bomb' },
    { id: 'fc2', sweets: FOUR_C, goals: [{ t: 'make', s: 'crystal', n: 2 }], win: 0.95, teach: 'crystal' },
    { id: 'fc3', sweets: FOUR_C, goals: [{ t: 'collect', k: 'cookie', n: 50 }, { t: 'collect', k: 'bear', n: 50 }], moves: 16, win: 0.82 },
    { id: 'fc4', sweets: FOUR_E, goals: [{ t: 'score' }], moves: 20, win: 0.78 },
    { id: 'fc5', sweets: FOUR_C, goals: [{ t: 'make', s: 'bomb', n: 3 }, { t: 'make', s: 'crystal', n: 1 }, { t: 'collect', k: 'cotton', n: 40 }], moves: 18, win: 0.4 }
  ] },
  { name: 'Shaped Boards', hint: 'shape', levels: [
    { id: 'sb1', sweets: FOUR, goals: [{ t: 'collect', k: 'mint', n: 12 }], shape: RING, moves: 16, win: 0.9 },
    { id: 'sb2', sweets: FOUR, goals: [{ t: 'score' }], moves: 18, shape: HOURGLASS, win: 0.82 },
    { id: 'sb3', sweets: FOUR_B, goals: [{ t: 'collect', k: 'cotton', n: 25 }, { t: 'make', s: 'stick', n: 2 }], shape: TWIN, moves: 18, win: 0.78 },
    { id: 'sb4', sweets: FOUR_E, goals: [{ t: 'collect', k: 'gumdrop', n: 45 }, { t: 'collect', k: 'cupcake', n: 45 }], shape: CROSS, moves: 18, win: 0.75 },
    { id: 'sb5', sweets: FOUR, goals: [{ t: 'collect', k: 'donut', n: 20 }, { t: 'make', s: 'bomb', n: 1 }], shape: DIAMOND, moves: 20, win: 0.4 }
  ] },
  { name: 'Sugar Dust', hint: 'dust', levels: [
    { id: 'sd1', sweets: FOUR, goals: [{ t: 'dust' }], dust: D_BAND, win: 0.9 },
    { id: 'sd2', sweets: FOUR_B, goals: [{ t: 'dust' }], dust: D_CORNERS, win: 0.82 },
    { id: 'sd3', sweets: FOUR_C, goals: [{ t: 'dust' }, { t: 'collect', k: 'bear', n: 30 }], dust: D_MIDDLE, win: 0.78 },
    { id: 'sd4', sweets: FOUR_B, goals: [{ t: 'dust' }], dust: D_BOTTOM, win: 0.72 },
    { id: 'sd5', sweets: FOUR_F, goals: [{ t: 'dust' }], dust: D_CHECK, win: 0.4 }
  ] },
  { name: 'Mix 1', hint: 'combo', levels: [
    { id: 'm1a', sweets: FOUR_B, goals: [{ t: 'dust' }], dust: D_RING, shape: STEPS, win: 0.85, teach: 'combo' },
    { id: 'm1b', sweets: FOUR, goals: [{ t: 'score' }], moves: 22, shape: TWIN, win: 0.75 },
    { id: 'm1c', sweets: FOUR_C, goals: [{ t: 'dust' }, { t: 'make', s: 'bomb', n: 5 }], dust: D_MIDDLE, shape: CROSS, win: 0.7 },
    { id: 'm1d', sweets: FOUR_B, goals: [{ t: 'collect', k: 'cotton', n: 14 }, { t: 'collect', k: 'mint', n: 14 }], shape: RING, moves: 20, win: 0.7 },
    { id: 'm1e', sweets: FIVE, goals: [{ t: 'dust' }, { t: 'collect', k: 'cupcake', n: 25 }], dust: D_MIDDLE, shape: HOURGLASS, win: 0.35 }
  ] }
];
