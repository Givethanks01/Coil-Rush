/* Pocket Clash — synthesized sound effects (no audio files needed). */
(function () {
  'use strict';
  var ctx = null, master = null, enabled = true, last = {};

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.7; master.connect(ctx.destination);
    return ctx;
  }

  function noiseBuf(len) {
    var b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    return b;
  }

  function click(freq, vol, dur, q) {
    if (!enabled || !ensure()) return;
    var t = ctx.currentTime;
    var src = ctx.createBufferSource(); src.buffer = noiseBuf(Math.floor(ctx.sampleRate * dur));
    var f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q || 6;
    var g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f); f.connect(g); g.connect(master); src.start(t);
    // tonal body
    var o = ctx.createOscillator(), og = ctx.createGain();
    o.frequency.value = freq * 0.9; o.type = 'sine';
    og.gain.setValueAtTime(vol * 0.35, t); og.gain.exponentialRampToValueAtTime(0.001, t + dur * 0.8);
    o.connect(og); og.connect(master); o.start(t); o.stop(t + dur);
  }

  function throttle(key, ms) {
    var n = performance.now();
    if (n - (last[key] || 0) < ms) return false;
    last[key] = n; return true;
  }

  window.PCAudio = {
    unlock: ensure,
    set enabled(v) { enabled = v; }, get enabled() { return enabled; },
    cue: function (speed) { click(900, Math.min(1, 0.2 + speed / 600), 0.06, 3); },
    ball: function (speed) {
      if (speed < 8 || !throttle('ball', 18)) return;
      click(2600 + Math.random() * 400, Math.min(1, speed / 350), 0.05, 4);
    },
    rail: function (speed) {
      if (speed < 15 || !throttle('rail', 25)) return;
      click(260, Math.min(0.8, speed / 500), 0.09, 2);
    },
    pot: function () {
      if (!enabled || !ensure()) return;
      click(180, 0.6, 0.22, 1.5);
      setTimeout(function () { click(420, 0.25, 0.12, 3); }, 90);
    },
    ui: function () { click(1400, 0.15, 0.03, 8); },
    win: function () {
      if (!enabled || !ensure()) return;
      [523, 659, 784, 1046].forEach(function (f, i) {
        var t = ctx.currentTime + i * 0.12, o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'triangle'; o.frequency.value = f;
        g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
        o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.4);
      });
    },
    foul: function () {
      if (!enabled || !ensure()) return;
      var t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(110, t + 0.3);
      g.gain.setValueAtTime(0.08, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.35);
    }
  };
})();
