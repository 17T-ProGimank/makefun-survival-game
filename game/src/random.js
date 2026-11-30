// Emberwood: deterministic randomness. One clear job: a small seeded
// generator so the same seed always grows the same Hollow, and the
// screenshot scenes stage exactly the same way every run.
'use strict';

/** A mulberry32 generator: fast, tiny, and the same sequence per seed. */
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

/** Float in [min, max). */
function ewRand(rng, min, max) {
  return min + rng() * (max - min);
}

/** Integer in [min, max] inclusive. */
function ewRandInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

/** One item from an array. */
function ewPick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

/** Clamp a value into [min, max]. */
function ewClamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

/** Distance between two points. */
function ewDist(ax, ay, bx, by) {
  var dx = ax - bx;
  var dy = ay - by;
  return Math.sqrt(dx * dx + dy * dy);
}
