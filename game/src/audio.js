/* Ashenvale — audio.js (Builder B)
 * Tiny WebAudio bleeps — no audio files. Everything is guarded by
 * world.muted and by the presence of AudioContext, so the game runs
 * silently (and without errors) where audio is unavailable.
 * AV_setMuted accepts either (muted) or (world, muted); main.js
 * calls it with one argument.
 */
'use strict';

var AV_audioCtx = null;

function AV_setMuted(a, b) {
  var muted;
  if (typeof b === 'boolean') {
    muted = b;
    if (a && typeof a === 'object') a.muted = b;
  } else if (typeof a === 'boolean') {
    muted = a;
  } else {
    return;
  }
  if (muted && AV_audioCtx) {
    try { AV_audioCtx.close(); } catch (e) { /* already closed */ }
    AV_audioCtx = null;
  }
}

function AV_getAudioCtx() {
  if (typeof AudioContext === 'undefined') return null;
  if (!AV_audioCtx) {
    try {
      AV_audioCtx = new AudioContext();
    } catch (e) {
      return null;
    }
  }
  if (AV_audioCtx.state === 'suspended') {
    try { AV_audioCtx.resume(); } catch (e) { /* ignore */ }
  }
  return AV_audioCtx;
}

// name: gather | craft | hit | eat | drink | victory
function AV_sfx(world, name) {
  if (world && world.muted) return;
  var ctx = AV_getAudioCtx();
  if (!ctx) return;
  var notes = {
    gather: [[520, 0.06, 'square', 0.05]],
    craft: [[440, 0.07, 'sine', 0.07], [660, 0.09, 'sine', 0.07]],
    hit: [[110, 0.15, 'sawtooth', 0.09]],
    eat: [[660, 0.08, 'sine', 0.06]],
    drink: [[520, 0.07, 'sine', 0.06], [780, 0.1, 'sine', 0.06]],
    victory: [[523, 0.12, 'sine', 0.08], [659, 0.12, 'sine', 0.08],
              [784, 0.12, 'sine', 0.08], [1047, 0.25, 'sine', 0.08]]
  };
  var seq = notes[name] || notes.gather;
  var t0 = ctx.currentTime;
  for (var i = 0; i < seq.length; i++) {
    (function (n) {
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = n[2];
      osc.frequency.setValueAtTime(n[0], t0 + i * 0.09);
      gain.gain.setValueAtTime(n[3], t0 + i * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + i * 0.09 + n[1]);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0 + i * 0.09);
      osc.stop(t0 + i * 0.09 + n[1] + 0.02);
    })(seq[i]);
  }
}
