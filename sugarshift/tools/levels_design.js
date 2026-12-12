/*
 * The levels, as designed. tools/tune_levels.js reads this, plays each level many times
 * with a randomized bot, and writes levels.js (what the game loads) with:
 *   - moves (or, for a score goal, the target) set so the bot wins about `win` of the time
 *   - the star thresholds
 *   - for a level that teaches something (teach), a starting board where that move exists
 *
 * A level: {
 *   id: never changes, even if the level moves (progress is kept by id)
 *   sweets: which sweets are in play
 *   goals: [{ t: 'score' }, { t: 'collect', k: 'donut', n: 20 }, { t: 'dust' }, { t: 'make', s: 'stick'|'bomb'|'crystal', n }]
 *     (a score goal's target is set by the tuner)
 *   moves: for a score level (fixed); otherwise set by the tuner
 *   win: the bot's target win rate (the bot is weaker than a person)
 *   shape: 8 rows of '#' (spot) and '.' (hole); dust: 8 rows of '0', '1', '2' layers
 *   teach: 'match' | 'stick' | 'bomb' | 'crystal' | 'combo': the first board has that move, shown at once
 * }
 * The 5th level of each stage is its challenge.
 */
'use strict';

var FIVE = 'cookie donut mint gumdrop cupcake';
var FIVE_B = 'donut mint cupcake cotton bear';
var FIVE_C = 'cookie gumdrop cupcake cotton bear';
var SIX = 'cookie donut mint gumdrop cupcake cotton';
var SIX_B = 'cookie donut mint cupcake cotton bear';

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
    { id: 'fb1', sweets: FIVE, goals: [{ t: 'score' }], moves: 12, win: 0.95, teach: 'match' },
    { id: 'fb2', sweets: FIVE, goals: [{ t: 'collect', k: 'donut', n: 30 }], win: 0.9 },
    { id: 'fb3', sweets: FIVE, goals: [{ t: 'collect', k: 'cupcake', n: 35 }, { t: 'collect', k: 'mint', n: 35 }], win: 0.85 },
    { id: 'fb4', sweets: FIVE, goals: [{ t: 'score' }], moves: 15, win: 0.8 },
    { id: 'fb5', sweets: FIVE, goals: [{ t: 'collect', k: 'cookie', n: 45 }, { t: 'collect', k: 'gumdrop', n: 45 }, { t: 'collect', k: 'donut', n: 45 }], win: 0.55 }
  ] },
  { name: 'Twist Sticks', hint: 'stick', levels: [
    { id: 'ts1', sweets: FIVE_B, goals: [{ t: 'make', s: 'stick', n: 3 }], win: 0.97, teach: 'stick' },
    { id: 'ts2', sweets: FIVE_B, goals: [{ t: 'collect', k: 'bear', n: 35 }], win: 0.8 },
    { id: 'ts3', sweets: FIVE_B, goals: [{ t: 'make', s: 'stick', n: 5 }, { t: 'collect', k: 'cotton', n: 30 }], win: 0.75 },
    { id: 'ts4', sweets: FIVE_B, goals: [{ t: 'score' }], moves: 18, win: 0.75 },
    { id: 'ts5', sweets: FIVE_B, goals: [{ t: 'make', s: 'stick', n: 7 }, { t: 'collect', k: 'donut', n: 60 }], win: 0.5 }
  ] },
  { name: 'Flames & Crystals', hint: 'bomb', levels: [
    { id: 'fc1', sweets: FIVE_C, goals: [{ t: 'make', s: 'bomb', n: 3 }], win: 0.95, teach: 'bomb' },
    { id: 'fc2', sweets: FIVE_C, goals: [{ t: 'make', s: 'crystal', n: 2 }], win: 0.92, teach: 'crystal' },
    { id: 'fc3', sweets: FIVE_C, goals: [{ t: 'collect', k: 'cookie', n: 50 }, { t: 'collect', k: 'bear', n: 50 }], win: 0.75 },
    { id: 'fc4', sweets: SIX, goals: [{ t: 'score' }], moves: 20, win: 0.7 },
    { id: 'fc5', sweets: FIVE_C, goals: [{ t: 'make', s: 'bomb', n: 3 }, { t: 'make', s: 'crystal', n: 1 }, { t: 'collect', k: 'cotton', n: 40 }], win: 0.45 }
  ] },
  { name: 'Shaped Boards', hint: 'shape', levels: [
    { id: 'sb1', sweets: FIVE, goals: [{ t: 'collect', k: 'mint', n: 12 }], shape: RING, win: 0.85 },
    { id: 'sb2', sweets: FIVE, goals: [{ t: 'score' }], moves: 18, shape: HOURGLASS, win: 0.75 },
    { id: 'sb3', sweets: FIVE_B, goals: [{ t: 'collect', k: 'cotton', n: 25 }, { t: 'make', s: 'stick', n: 2 }], shape: TWIN, win: 0.7 },
    { id: 'sb4', sweets: FIVE_C, goals: [{ t: 'collect', k: 'gumdrop', n: 45 }, { t: 'collect', k: 'cupcake', n: 45 }], shape: CROSS, win: 0.7 },
    { id: 'sb5', sweets: SIX, goals: [{ t: 'collect', k: 'donut', n: 20 }, { t: 'make', s: 'bomb', n: 1 }], shape: DIAMOND, win: 0.45 }
  ] },
  { name: 'Sugar Dust', hint: 'dust', levels: [
    { id: 'sd1', sweets: FIVE, goals: [{ t: 'dust' }], dust: D_BAND, win: 0.85 },
    { id: 'sd2', sweets: FIVE_B, goals: [{ t: 'dust' }], dust: D_CORNERS, win: 0.75 },
    { id: 'sd3', sweets: FIVE_C, goals: [{ t: 'dust' }, { t: 'collect', k: 'bear', n: 30 }], dust: D_MIDDLE, win: 0.7 },
    { id: 'sd4', sweets: FIVE_B, goals: [{ t: 'dust' }], dust: D_BOTTOM, win: 0.65 },
    { id: 'sd5', sweets: SIX_B, goals: [{ t: 'dust' }], dust: D_CHECK, win: 0.45 }
  ] },
  { name: 'Mix 1', hint: 'combo', levels: [
    { id: 'm1a', sweets: FIVE_B, goals: [{ t: 'dust' }], dust: D_RING, shape: STEPS, win: 0.75, teach: 'combo' },
    { id: 'm1b', sweets: SIX, goals: [{ t: 'score' }], moves: 22, shape: TWIN, win: 0.65 },
    { id: 'm1c', sweets: FIVE_C, goals: [{ t: 'dust' }, { t: 'make', s: 'bomb', n: 5 }], dust: D_MIDDLE, shape: CROSS, win: 0.6 },
    { id: 'm1d', sweets: SIX_B, goals: [{ t: 'collect', k: 'cotton', n: 14 }, { t: 'collect', k: 'mint', n: 14 }], shape: RING, win: 0.6 },
    { id: 'm1e', sweets: SIX, goals: [{ t: 'dust' }, { t: 'collect', k: 'cupcake', n: 25 }], dust: D_MIDDLE, shape: HOURGLASS, win: 0.4 }
  ] }
];
