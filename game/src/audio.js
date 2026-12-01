'use strict';
/* Cinderhollow — audio.js (builder A)
   Tiny WebAudio synth: oscillators only, no assets. Everything is
   guarded so a missing AudioContext never breaks the game. */

var chAudioCtx = null;
var chAudioMuted = false;

function chInitAudio() {
  try {
    if (chAudioCtx) {
      if (chAudioCtx.state === 'suspended') { chAudioCtx.resume(); }
      return;
    }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { return; }
    chAudioCtx = new AC();
  } catch (e) {
    chAudioCtx = null;
  }
}

function chBeep(freq, dur, type, vol) {
  try {
    if (chAudioMuted || !chAudioCtx) { return; }
    if (chAudioCtx.state === 'suspended') { chAudioCtx.resume(); }
    var t0 = chAudioCtx.currentTime;
    var osc = chAudioCtx.createOscillator();
    var gain = chAudioCtx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(vol || 0.12, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + (dur || 0.12));
    osc.connect(gain);
    gain.connect(chAudioCtx.destination);
    osc.start(t0);
    osc.stop(t0 + (dur || 0.12) + 0.02);
  } catch (e) {
    /* Audio must never break gameplay. */
  }
}

function chPlayPickup() {
  chBeep(660, 0.08, 'sine', 0.12);
  setTimeout(function () { chBeep(880, 0.09, 'sine', 0.12); }, 70);
}

function chPlayChop() {
  chBeep(180, 0.09, 'square', 0.10);
  setTimeout(function () { chBeep(120, 0.08, 'square', 0.08); }, 50);
}

function chPlayHurt() {
  chBeep(110, 0.22, 'sawtooth', 0.14);
}

function chPlayCraft() {
  chBeep(520, 0.09, 'triangle', 0.12);
  setTimeout(function () { chBeep(660, 0.09, 'triangle', 0.12); }, 80);
  setTimeout(function () { chBeep(780, 0.12, 'triangle', 0.12); }, 160);
}

function chPlayWin() {
  var notes = [523, 659, 784, 1047];
  for (var i = 0; i < notes.length; i++) {
    (function (f, delay) {
      setTimeout(function () { chBeep(f, 0.28, 'triangle', 0.14); }, delay);
    })(notes[i], i * 160);
  }
}

function chPlaySplash() {
  chBeep(300, 0.16, 'sine', 0.10);
  setTimeout(function () { chBeep(210, 0.18, 'sine', 0.08); }, 90);
}
