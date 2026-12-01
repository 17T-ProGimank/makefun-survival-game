'use strict';

// Deterministic seeded RNG (mulberry32) and small numeric helpers.
// Every random choice in the game flows through one of these so a seed
// fully determines a world.

function ewMulberry32(seed) {
  var a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function ewRand(rng, min, max) {
  return min + rng() * (max - min);
}

function ewRandInt(rng, min, max) {
  return Math.floor(ewRand(rng, min, max + 1));
}

function ewPick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

function ewClamp(v, min, max) {
  if (v < min) return min;
  if (v > max) return max;
  return v;
}

function ewDist(ax, ay, bx, by) {
  var dx = bx - ax;
  var dy = by - ay;
  return Math.sqrt(dx * dx + dy * dy);
}
