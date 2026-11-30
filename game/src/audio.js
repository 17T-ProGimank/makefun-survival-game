// Emberwood: sound. One clear job: small synthesized sounds — no audio
// files, no network — made with the Web Audio oscillator, so the Hollow
// has a voice without a single asset.
'use strict';

var EW_AUDIO_CTX = null;
var EW_MUTED = false;

function ewMuted() { return EW_MUTED; }

function ewToggleMute() {
  EW_MUTED = !EW_MUTED;
  return EW_MUTED;
}

/** Create the audio context on the first user gesture; browsers insist. */
function ewEnsureAudio() {
  if (EW_AUDIO_CTX) {
    if (EW_AUDIO_CTX.state === 'suspended') EW_AUDIO_CTX.resume();
    return EW_AUDIO_CTX;
  }
  try {
    var Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    EW_AUDIO_CTX = new Ctor();
  } catch (e) {
    EW_AUDIO_CTX = null;
  }
  return EW_AUDIO_CTX;
}

/** One short tone: frequency slides from `from` to `to` over `seconds`. */
function ewTone(from, to, seconds, type, volume, delay) {
  if (EW_MUTED) return;
  var ctx = ewEnsureAudio();
  if (!ctx) return;
  try {
    var t0 = ctx.currentTime + (delay || 0);
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(from, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + seconds);
    gain.gain.setValueAtTime(volume || 0.08, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  } catch (e) { /* sound is decoration; never break the game for it */ }
}

function ewSfxPickup() { ewTone(660, 990, 0.12, 'sine', 0.07); }
function ewSfxChop() { ewTone(180, 90, 0.09, 'triangle', 0.12); ewTone(90, 60, 0.08, 'square', 0.05, 0.01); }
function ewSfxCraft() { ewTone(440, 440, 0.09, 'sine', 0.08); ewTone(660, 660, 0.12, 'sine', 0.08, 0.09); }
function ewSfxEat() { ewTone(520, 380, 0.14, 'sine', 0.07); }
function ewSfxHurt() { ewTone(220, 70, 0.25, 'sawtooth', 0.12); }
function ewSfxDawn() { ewTone(523, 523, 0.16, 'sine', 0.07); ewTone(659, 659, 0.16, 'sine', 0.07, 0.14); ewTone(784, 784, 0.3, 'sine', 0.07, 0.28); }
function ewSfxDusk() { ewTone(392, 311, 0.4, 'sine', 0.08); }
function ewSfxGrowl(distance) {
  var vol = distance > 500 ? 0.02 : distance > 250 ? 0.045 : 0.08;
  ewTone(90, 55, 0.5, 'sawtooth', vol);
}
function ewSfxSnort() { ewTone(140, 90, 0.15, 'square', 0.07); ewTone(120, 80, 0.12, 'square', 0.06, 0.12); }
