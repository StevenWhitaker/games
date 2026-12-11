/*
 * Sea Battle rules and computer opponent. No DOM here, so the Node tests can load it too.
 *
 * The sea is a 10 x 10 grid; a square is a number 0-99 (row * 10 + column).
 * A fleet is a list of 5 ships, one for each entry of FLEET, in that order. A ship is
 * { r, c, h }: its top-left square's row and column, and h = true when it lies across
 * (false: up and down). Ships may touch but not overlap.
 * Shots are the list of squares one player has fired at, in order.
 */
(function (root) {
  'use strict';

  var SIZE = 10;
  var CELLS = SIZE * SIZE;
  var FLEET = [
    { name: 'Carrier', len: 5 },
    { name: 'Cruiser', len: 4 },
    { name: 'Destroyer', len: 3 },
    { name: 'Submarine', len: 3 },
    { name: 'Patrol Boat', len: 2 }
  ];
  var LEVELS = ['easy', 'medium', 'hard'];

  function isSquare(i) { return typeof i === 'number' && i >= 0 && i < CELLS && Math.floor(i) === i; }

  // The squares a ship covers, bow (top-left) first.
  function shipCells(ship, len) {
    var out = [];
    for (var k = 0; k < len; k++) out.push((ship.r + (ship.h ? 0 : k)) * SIZE + ship.c + (ship.h ? k : 0));
    return out;
  }

  function inBounds(ship, len) {
    if (!ship || typeof ship.h !== 'boolean') return false;
    var r = ship.r, c = ship.c;
    if (!(r === Math.floor(r) && c === Math.floor(c) && r >= 0 && c >= 0)) return false;
    return ship.h ? (r < SIZE && c + len <= SIZE) : (c < SIZE && r + len <= SIZE);
  }

  // Whether ship i of a fleet can go at `ship`: on the board and not on top of another ship
  // (null entries in the fleet are ships not placed yet).
  function canPlace(fleet, i, ship) {
    if (!inBounds(ship, FLEET[i].len)) return false;
    var mine = shipCells(ship, FLEET[i].len);
    for (var j = 0; j < fleet.length; j++) {
      if (j === i || !fleet[j]) continue;
      var other = shipCells(fleet[j], FLEET[j].len);
      for (var a = 0; a < mine.length; a++) if (other.indexOf(mine[a]) >= 0) return false;
    }
    return true;
  }

  function isFleet(fleet) {
    if (!Array.isArray(fleet) || fleet.length !== FLEET.length) return false;
    for (var i = 0; i < fleet.length; i++) if (!canPlace(fleet, i, fleet[i])) return false;
    return true;
  }

  function copyFleet(fleet) {
    return fleet.map(function (s) { return { r: s.r, c: s.c, h: s.h }; });
  }

  function randomFleet(rand) {
    rand = rand || Math.random;
    for (;;) {
      var fleet = [];
      var ok = true;
      for (var i = 0; i < FLEET.length && ok; i++) {
        ok = false;
        for (var tries = 0; tries < 200 && !ok; tries++) {
          var h = rand() < 0.5;
          var span = SIZE - FLEET[i].len + 1;
          var ship = { r: Math.floor(rand() * (h ? SIZE : span)), c: Math.floor(rand() * (h ? span : SIZE)), h: h };
          if (canPlace(fleet, i, ship)) { fleet.push(ship); ok = true; }
        }
      }
      if (ok) return fleet;
    }
  }

  // Valid shots: squares, no repeats.
  function isShots(shots) {
    if (!Array.isArray(shots)) return false;
    var seen = {};
    for (var i = 0; i < shots.length; i++) {
      if (!isSquare(shots[i]) || seen[shots[i]]) return false;
      seen[shots[i]] = true;
    }
    return true;
  }

  // What a list of shots at a fleet has done.
  //   marks: per square, 0 = not fired at, 1 = miss, 2 = hit
  //   shipAt: per square, the ship there (index) or -1
  //   sunk: per ship, whether it's sunk; hits: number of hits; over: every ship is sunk
  function results(fleet, shots) {
    var marks = [], shipAt = [];
    for (var i = 0; i < CELLS; i++) { marks.push(0); shipAt.push(-1); }
    fleet.forEach(function (s, k) { shipCells(s, FLEET[k].len).forEach(function (q) { shipAt[q] = k; }); });
    var hitsOn = FLEET.map(function () { return 0; });
    var hits = 0;
    shots.forEach(function (q) {
      if (shipAt[q] >= 0) { marks[q] = 2; hitsOn[shipAt[q]]++; hits++; } else marks[q] = 1;
    });
    var sunk = FLEET.map(function (f, k) { return hitsOn[k] === f.len; });
    return {
      marks: marks, shipAt: shipAt, sunk: sunk, hits: hits,
      over: sunk.every(function (x) { return x; })
    };
  }

  // The result of firing at square q (not fired at yet) after `shots`:
  // { hit, sunk: the ship it sank or -1, over: that was the last ship }.
  function fire(fleet, shots, q) {
    var before = results(fleet, shots);
    var after = results(fleet, shots.concat([q]));
    var k = after.shipAt[q];
    return { hit: k >= 0, sunk: k >= 0 && after.sunk[k] && !before.sunk[k] ? k : -1, over: after.over };
  }

  // ---------- Computer opponent ----------

  // What the shooter knows about the sea it's firing at; no peeking at unsunk ships.
  // When a ship sinks its squares are shown, so those are known too.
  //   state: per square, 0 = unknown, 1 = miss, 2 = a hit on a ship still afloat, 3 = part of a sunk ship
  //   left: the lengths of the ships still afloat
  function view(fleet, shots) {
    var res = results(fleet, shots);
    var state = res.marks.slice();
    var left = [];
    fleet.forEach(function (s, k) {
      if (res.sunk[k]) shipCells(s, FLEET[k].len).forEach(function (q) { state[q] = 3; });
      else left.push(FLEET[k].len);
    });
    return { state: state, left: left };
  }

  function neighbors(q) {
    var r = Math.floor(q / SIZE), c = q % SIZE, out = [];
    if (r > 0) out.push(q - SIZE);
    if (r < SIZE - 1) out.push(q + SIZE);
    if (c > 0) out.push(q - 1);
    if (c < SIZE - 1) out.push(q + 1);
    return out;
  }

  function pick(list, rand) { return list[Math.min(list.length - 1, Math.floor(rand() * list.length))]; }

  function squaresWhere(state, want) {
    var out = [];
    for (var q = 0; q < CELLS; q++) if (state[q] === want) out.push(q);
    return out;
  }

  // Unknown squares next to a hit on a ship still afloat.
  function besideHits(state) {
    var out = [];
    squaresWhere(state, 2).forEach(function (q) {
      neighbors(q).forEach(function (n) { if (state[n] === 0 && out.indexOf(n) < 0) out.push(n); });
    });
    return out;
  }

  // Where two or more hits on ships afloat sit in a line: the unknown squares at its ends.
  function lineEnds(state) {
    var out = [];
    function add(q) { if (state[q] === 0 && out.indexOf(q) < 0) out.push(q); }
    squaresWhere(state, 2).forEach(function (q) {
      var r = Math.floor(q / SIZE), c = q % SIZE;
      [[0, 1], [1, 0]].forEach(function (d) {
        function live(rr, cc) { return rr >= 0 && rr < SIZE && cc >= 0 && cc < SIZE && state[rr * SIZE + cc] === 2; }
        if (!live(r + d[0], c + d[1]) && !live(r - d[0], c - d[1])) return;
        var a = 1, b = 1;
        while (live(r + d[0] * a, c + d[1] * a)) a++;
        while (live(r - d[0] * b, c - d[1] * b)) b++;
        var r1 = r + d[0] * a, c1 = c + d[1] * a, r2 = r - d[0] * b, c2 = c - d[1] * b;
        if (r1 < SIZE && c1 < SIZE) add(r1 * SIZE + c1);
        if (r2 >= 0 && c2 >= 0) add(r2 * SIZE + c2);
      });
    });
    return out;
  }

  // Easy: fires at random, and half the time follows up a hit.
  function chooseEasy(v, rand) {
    var near = besideHits(v.state);
    if (near.length && rand() < 0.5) return pick(near, rand);
    return pick(squaresWhere(v.state, 0), rand);
  }

  // Medium: hunts on a checkerboard (every ship covers at least one of its squares); after a
  // hit, works along the ship until it sinks.
  function chooseMedium(v, rand) {
    var ends = lineEnds(v.state);
    if (ends.length) return pick(ends, rand);
    var near = besideHits(v.state);
    if (near.length) return pick(near, rand);
    var open = squaresWhere(v.state, 0);
    var checker = open.filter(function (q) { return (Math.floor(q / SIZE) + q % SIZE) % 2 === 0; });
    return pick(checker.length ? checker : open, rand);
  }

  // How likely each square is to hold a ship: for each ship still afloat, every way it could lie
  // (not over a miss or a sunk ship) adds to its squares. Ways that pass through hits on ships
  // afloat count far more, so a hit is chased down first.
  function heat(v) {
    var score = [];
    for (var q = 0; q < CELLS; q++) score.push(0);
    v.left.forEach(function (len) {
      for (var h = 0; h < 2; h++) {
        for (var r = 0; r < SIZE; r++) {
          for (var c = 0; c < SIZE; c++) {
            var ship = { r: r, c: c, h: h === 0 };
            if (!inBounds(ship, len)) continue;
            var cells = shipCells(ship, len), hits = 0, ok = true;
            for (var k = 0; k < len; k++) {
              var s = v.state[cells[k]];
              if (s === 1 || s === 3) { ok = false; break; }
              if (s === 2) hits++;
            }
            if (!ok) continue;
            var w = Math.pow(30, hits);
            for (var m = 0; m < len; m++) if (v.state[cells[m]] === 0) score[cells[m]] += w;
          }
        }
      }
    });
    return score;
  }

  // Hard: fires at the likeliest square.
  function chooseHard(v, rand) {
    var score = heat(v), best = [], top = -1;
    for (var q = 0; q < CELLS; q++) {
      if (v.state[q] !== 0) continue;
      if (score[q] > top) { top = score[q]; best = [q]; } else if (score[q] === top) best.push(q);
    }
    return pick(best, rand);
  }

  // The computer's next shot at `fleet`, given its own earlier `shots` there.
  function chooseShot(fleet, shots, level, rand) {
    rand = rand || Math.random;
    var v = view(fleet, shots);
    if (level === 'easy') return chooseEasy(v, rand);
    if (level === 'medium') return chooseMedium(v, rand);
    return chooseHard(v, rand);
  }

  var api = {
    SIZE: SIZE,
    CELLS: CELLS,
    FLEET: FLEET,
    LEVELS: LEVELS,
    isSquare: isSquare,
    shipCells: shipCells,
    inBounds: inBounds,
    canPlace: canPlace,
    isFleet: isFleet,
    copyFleet: copyFleet,
    randomFleet: randomFleet,
    isShots: isShots,
    results: results,
    fire: fire,
    view: view,
    chooseShot: chooseShot
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SBEngine = api;
})(this);
