'use strict';
/* Cinderhollow — random.js
   Deterministic RNG + small math helpers. All globals prefixed ch. */

function chMulberry32(seed) {
  var a = seed >>> 0;
  return function chRng() {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function chRand(rng, a, b) {
  return a + rng() * (b - a);
}

function chRandInt(rng, a, b) {
  return Math.floor(chRand(rng, a, b + 1));
}

function chPick(rng, arr) {
  if (!arr || arr.length === 0) { return undefined; }
  return arr[Math.floor(rng() * arr.length)];
}

function chClamp(v, lo, hi) {
  if (v < lo) { return lo; }
  if (v > hi) { return hi; }
  return v;
}

function chDist(x1, y1, x2, y2) {
  var dx = x2 - x1;
  var dy = y2 - y1;
  return Math.sqrt(dx * dx + dy * dy);
}

function chLerp(a, b, t) {
  return a + (b - a) * t;
}
