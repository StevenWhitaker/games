/*
 * Codebreaker rules: secret codes, scoring guesses, winning and losing. No DOM
 * here, so the Node tests can load it too.
 *
 * A code is a list of color numbers (0-5, see COLORS), one per slot.
 */
(function (root) {
  'use strict';

  var COLORS = ['red', 'orange', 'yellow', 'green', 'blue', 'purple'];
  var SLOT_CHOICES = [4, 5, 6];
  // Easy marks each slot of a guess; Hard only says how many are right.
  var LEVELS = ['easy', 'hard'];
  var GUESSES = { easy: 10, hard: 12 };

  function isColor(c) { return typeof c === 'number' && c >= 0 && c < COLORS.length && Math.floor(c) === c; }

  // A full code of the right length (repeats allowed, no blanks).
  function isCode(code, slots) {
    return Array.isArray(code) && code.length === slots && code.every(isColor);
  }

  function randomCode(slots, rand) {
    rand = rand || Math.random;
    var code = [];
    for (var i = 0; i < slots; i++) code.push(Math.min(COLORS.length - 1, Math.floor(rand() * COLORS.length)));
    return code;
  }

  // How a guess matches the code. Each peg of the code earns at most one mark:
  // right spots are marked first, then right colors in the wrong spot, left to
  // right, until that color runs out.
  // Returns { exact, near, marks } with marks[i] = 'exact' | 'near' | 'none'.
  function score(code, guess) {
    var marks = [], left = {}, exact = 0, near = 0, i;
    for (i = 0; i < code.length; i++) {
      if (guess[i] === code[i]) { marks[i] = 'exact'; exact++; }
      else { marks[i] = 'none'; left[code[i]] = (left[code[i]] || 0) + 1; }
    }
    for (i = 0; i < code.length; i++) {
      if (marks[i] === 'exact' || !left[guess[i]]) continue;
      left[guess[i]]--;
      marks[i] = 'near';
      near++;
    }
    return { exact: exact, near: near, marks: marks };
  }

  // Everything the screen needs about a game: { slots, level, code, guesses }.
  function evaluate(game) {
    var max = GUESSES[game.level];
    var results = game.guesses.map(function (g) { return score(game.code, g); });
    var won = results.some(function (r) { return r.exact === game.slots; });
    var lost = !won && game.guesses.length >= max;
    return {
      results: results,
      max: max,
      left: max - game.guesses.length,
      won: won,
      lost: lost,
      over: won || lost
    };
  }

  // Whether a guess may be made now: a full code, in a game not over.
  function canGuess(game, guess) {
    return isCode(guess, game.slots) && !evaluate(game).over;
  }

  var api = {
    COLORS: COLORS,
    SLOT_CHOICES: SLOT_CHOICES,
    LEVELS: LEVELS,
    GUESSES: GUESSES,
    isColor: isColor,
    isCode: isCode,
    randomCode: randomCode,
    score: score,
    evaluate: evaluate,
    canGuess: canGuess
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CBEngine = api;
})(this);
