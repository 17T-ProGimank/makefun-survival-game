/* Ashenvale — random.js
 * Deterministic RNG (Mulberry32) plus small helpers. Every world
 * generation and random pick in the game flows through these so a
 * given seed always builds the same world.
 */
'use strict';

function AV_Mulberry32(seed) {
  var a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Float in [min, max).
function AV_rand(rng, min, max) {
  return min + rng() * (max - min);
}

// Integer in [min, max] inclusive.
function AV_randInt(rng, min, max) {
  return Math.floor(AV_rand(rng, min, max + 1));
}

// Random element of an array.
function AV_pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

// Clamp a number into [min, max].
function AV_clamp(v, min, max) {
  return v < min ? min : (v > max ? max : v);
}
