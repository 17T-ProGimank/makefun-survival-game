'use strict';
/* Emberwood — WebAudio sounds, oscillators only, no assets.
   ewAudio() returns {ctx, muted, ensure, beep, gather, craft, hurt,
   eat, dawn, dusk, mission, victory, gameover}. All sounds are guarded
   by muted and by the AudioContext existing. */

function ewAudio() {
  var audio = {
    ctx: null,
    muted: false,
    ensure: function () {
      if (this.muted) return;
      try {
        if (!this.ctx) {
          var AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return;
          this.ctx = new AC();
        }
        if (this.ctx.state === 'suspended') this.ctx.resume();
      } catch (e) { /* no audio available; stay silent */ }
    },
    beep: function (freq, dur, type, vol, delay) {
      if (this.muted || !this.ctx) return;
      try {
        var t0 = this.ctx.currentTime + (delay || 0);
        var o = this.ctx.createOscillator();
        var g = this.ctx.createGain();
        o.type = type || 'sine';
        o.frequency.setValueAtTime(freq, t0);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(vol || 0.12, t0 + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        o.connect(g);
        g.connect(this.ctx.destination);
        o.start(t0);
        o.stop(t0 + dur + 0.05);
      } catch (e) { /* ignore */ }
    },
    gather: function () {
      this.beep(520, 0.09, 'triangle', 0.14, 0);
      this.beep(760, 0.12, 'triangle', 0.12, 0.07);
    },
    craft: function () {
      this.beep(392, 0.1, 'triangle', 0.14, 0);
      this.beep(523, 0.1, 'triangle', 0.14, 0.09);
      this.beep(659, 0.16, 'triangle', 0.14, 0.18);
    },
    hurt: function () {
      this.beep(140, 0.28, 'sawtooth', 0.16, 0);
      this.beep(98, 0.3, 'sawtooth', 0.14, 0.05);
    },
    eat: function () {
      this.beep(440, 0.08, 'sine', 0.12, 0);
      this.beep(587, 0.12, 'sine', 0.12, 0.08);
    },
    dawn: function () {
      this.beep(523, 0.14, 'triangle', 0.13, 0);
      this.beep(659, 0.14, 'triangle', 0.13, 0.12);
      this.beep(784, 0.22, 'triangle', 0.13, 0.24);
    },
    dusk: function () {
      this.beep(392, 0.16, 'triangle', 0.13, 0);
      this.beep(311, 0.16, 'triangle', 0.13, 0.14);
      this.beep(233, 0.26, 'triangle', 0.13, 0.28);
    },
    mission: function () {
      this.beep(880, 0.12, 'sine', 0.13, 0);
      this.beep(1174, 0.2, 'sine', 0.13, 0.1);
    },
    victory: function () {
      var notes = [523, 659, 784, 1046, 784, 1046];
      var i;
      for (i = 0; i < notes.length; i++) {
        this.beep(notes[i], 0.18, 'triangle', 0.14, i * 0.13);
      }
    },
    gameover: function () {
      this.beep(330, 0.25, 'sawtooth', 0.12, 0);
      this.beep(262, 0.25, 'sawtooth', 0.12, 0.22);
      this.beep(196, 0.45, 'sawtooth', 0.12, 0.44);
    }
  };
  return audio;
}
