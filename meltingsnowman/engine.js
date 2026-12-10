/*
 * Melting Snowman rules: words, guesses, winning and losing. No DOM here, so
 * the Node tests can load it too.
 */
(function (root) {
  'use strict';

  var MAX_MISSES = 7;          // the snowman is gone after this many wrong guesses
  var MAX_LETTERS_PER_WORD = 16;
  var MAX_LENGTH = 30;
  var LEVELS = ['easy', 'medium', 'hard'];

  function isLetter(ch) { return ch >= 'A' && ch <= 'Z'; }

  // Upper case, curly apostrophes made straight, runs of spaces made single.
  function normalize(text) {
    return String(text == null ? '' : text)
      .toUpperCase()
      .replace(/[‘’ʼ]/g, "'")
      .replace(/[‐-―]/g, '-')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // Checks a word or phrase typed in by a player.
  // Returns { ok: true, word } or { ok: false, error }.
  function validateWord(text) {
    var w = normalize(text);
    if (!w) return { ok: false, error: 'Type a word first.' };
    if (/[^A-Z '\-]/.test(w)) return { ok: false, error: 'Use only letters (plus spaces, - or \').' };
    if (w.length > MAX_LENGTH) return { ok: false, error: 'Too long: at most ' + MAX_LENGTH + ' characters.' };
    var words = w.split(/[ \-]/);
    for (var i = 0; i < words.length; i++) {
      if (words[i].replace(/[^A-Z]/g, '').length > MAX_LETTERS_PER_WORD) {
        return { ok: false, error: 'Each word can be at most ' + MAX_LETTERS_PER_WORD + ' letters.' };
      }
    }
    var letters = w.replace(/[^A-Z]/g, '');
    if (letters.length < 2) return { ok: false, error: 'Use at least 2 letters.' };
    return { ok: true, word: w };
  }

  // The different letters in a word.
  function letterSet(word) {
    var seen = {};
    for (var i = 0; i < word.length; i++) if (isLetter(word[i])) seen[word[i]] = true;
    return Object.keys(seen);
  }

  // Everything the screen needs about a word and the guesses so far.
  function evaluate(word, guesses) {
    var inWord = {};
    letterSet(word).forEach(function (l) { inWord[l] = true; });
    var guessed = {}, misses = [], hits = [];
    guesses.forEach(function (g) {
      if (guessed[g]) return;
      guessed[g] = true;
      (inWord[g] ? hits : misses).push(g);
    });
    var won = letterSet(word).every(function (l) { return guessed[l]; });
    var lost = !won && misses.length >= MAX_MISSES;
    return {
      hits: hits,
      misses: misses,
      left: MAX_MISSES - misses.length,
      won: won,
      lost: lost,
      over: won || lost,
      // One entry per character: the character if shown, '' for a blank.
      shown: word.split('').map(function (ch) { return !isLetter(ch) || guessed[ch] ? ch : ''; })
    };
  }

  // Whether a guess may be made now: a letter not tried yet, in a game not over.
  function canGuess(word, guesses, letter) {
    if (typeof letter !== 'string' || letter.length !== 1 || !isLetter(letter)) return false;
    if (guesses.indexOf(letter) >= 0) return false;
    return !evaluate(word, guesses).over;
  }

  // ---------- Word lists ----------

  // The built-in words as [{ word, category, level }], from the lists in words.js.
  function wordEntries(lists) {
    var out = [];
    Object.keys(lists).forEach(function (category) {
      LEVELS.forEach(function (level) {
        String(lists[category][level] || '').split(',').forEach(function (w) {
          w = normalize(w);
          if (w) out.push({ word: w, category: category, level: level });
        });
      });
    });
    return out;
  }

  // Picks a random entry from the levels and categories (each a list of names, or 'any'
  // for all of them), avoiding the recently played words when possible.
  function pickWord(entries, levels, categories, recent, rand) {
    rand = rand || Math.random;
    var pool = entries.filter(function (e) {
      return (levels === 'any' || levels.indexOf(e.level) >= 0) &&
        (categories === 'any' || categories.indexOf(e.category) >= 0);
    });
    if (!pool.length) return null;
    var avoid = {};
    (recent || []).forEach(function (w) { avoid[w] = true; });
    var fresh = pool.filter(function (e) { return !avoid[e.word]; });
    if (!fresh.length) {
      // Every word was played lately: start over, but not with the very last one.
      var last = recent && recent[recent.length - 1];
      fresh = pool.length > 1 ? pool.filter(function (e) { return e.word !== last; }) : pool;
    }
    return fresh[Math.min(fresh.length - 1, Math.floor(rand() * fresh.length))];
  }

  var api = {
    MAX_MISSES: MAX_MISSES,
    MAX_LETTERS_PER_WORD: MAX_LETTERS_PER_WORD,
    MAX_LENGTH: MAX_LENGTH,
    LEVELS: LEVELS,
    isLetter: isLetter,
    normalize: normalize,
    validateWord: validateWord,
    letterSet: letterSet,
    evaluate: evaluate,
    canGuess: canGuess,
    wordEntries: wordEntries,
    pickWord: pickWord
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.MSEngine = api;
})(this);
