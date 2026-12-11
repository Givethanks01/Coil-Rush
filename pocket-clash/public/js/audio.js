/* Pocket Clash — synthesized sound (no audio files): clicks, pockets, crowd, coins. */
(function () {
  'use strict';
  var ctx = null, master = null, enabled = true, last = {}, noise = null;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.8;
    var comp = ctx.createDynamicsCompressor(); comp.threshold.value = -12; comp.ratio.value = 4;
    master.connect(comp); comp.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    var d = noise.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return ctx;
  }
  function ok() { return enabled && ensure(); }

  function tone(freq, vol, dur, type, when, slide) {
    var t = ctx.currentTime + (when || 0), o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
  }
  function burst(freq, q, vol, dur, when, type, attack) {
    var t = ctx.currentTime + (when || 0), s = ctx.createBufferSource(); s.buffer = noise;
    s.playbackRate.value = 0.8 + Math.random() * 0.4;
    var f = ctx.createBiquadFilter(); f.type = type || 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + (attack || 0.002));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(master);
    s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }
  function throttle(key, ms) {
    var n = performance.now();
    if (n - (last[key] || 0) < ms) return false;
    last[key] = n; return true;
  }

  window.PCAudio = {
    unlock: ensure,
    set enabled(v) { enabled = v; }, get enabled() { return enabled; },
    cue: function (speed) {
      if (!ok()) return;
      var v = Math.min(1, 0.25 + speed / 500);
      burst(1800, 1.2, v * 0.5, 0.035);       // leather tip
      tone(520, v * 0.35, 0.05, 'triangle');   // wooden knock
    },
    ball: function (speed) {
      if (speed < 6 || !ok() || !throttle('ball', 14)) return;
      var v = Math.min(1, speed / 260);
      // phenolic resin balls: a sharp, bright, very short click
      tone(3600 + Math.random() * 900, v * 0.55, 0.035, 'sine');
      tone(6800 + Math.random() * 600, v * 0.2, 0.02, 'sine');
      burst(5200, 2, v * 0.35, 0.025);
    },
    rail: function (speed) {
      if (speed < 12 || !ok() || !throttle('rail', 22)) return;
      var v = Math.min(0.9, speed / 420);
      burst(240, 1.4, v * 0.7, 0.11, 0, 'lowpass');
      tone(130, v * 0.35, 0.1, 'sine');
    },
    pot: function () {
      if (!ok()) return;
      burst(900, 3, 0.35, 0.05);                     // jaw clip
      burst(300, 1, 0.55, 0.18, 0.03, 'lowpass');     // drop
      tone(150, 0.4, 0.18, 'sine', 0.04, 70);
      for (var i = 0; i < 4; i++) burst(500 + i * 120, 4, 0.12, 0.05, 0.12 + i * 0.07); // rolling down the return
    },
    ui: function () { if (ok()) tone(1500, 0.12, 0.04, 'sine'); },
    coin: function (n) {
      if (!ok()) return;
      for (var i = 0; i < Math.min(8, n || 1); i++) { tone(1320, 0.12, 0.09, 'square', i * 0.07); tone(1980, 0.1, 0.12, 'square', i * 0.07 + 0.04); }
    },
    /** crowd: 'ooh' (near miss / good shot), 'cheer', 'applause' */
    crowd: function (kind, strength) {
      if (!ok()) return;
      var s = Math.min(1, strength || 0.6);
      if (kind === 'ooh') {
        burst(500, 3, 0.16 * s, 0.9, 0, 'bandpass', 0.25);
        burst(850, 4, 0.1 * s, 0.8, 0.05, 'bandpass', 0.25);
        return;
      }
      // applause = many little claps
      var dur = kind === 'cheer' ? 2.4 : 1.6, n = Math.round(60 * s * dur);
      for (var i = 0; i < n; i++) {
        var w = Math.random() * dur, fade = 1 - w / dur;
        burst(1200 + Math.random() * 1800, 1.5, 0.05 * s * fade + 0.01, 0.04, w);
      }
      if (kind === 'cheer') { burst(700, 1.2, 0.14 * s, 1.6, 0, 'bandpass', 0.3); burst(1100, 2, 0.08 * s, 1.2, 0.1, 'bandpass', 0.3); }
    },
    win: function () {
      if (!ok()) return;
      [523, 659, 784, 1046, 1318].forEach(function (f, i) { tone(f, 0.16, 0.4, 'triangle', i * 0.11); });
      this.crowd('cheer', 1);
    },
    foul: function () { if (ok()) { tone(220, 0.09, 0.32, 'sawtooth', 0, 110); } },
    lose: function () { if (ok()) { [392, 330, 262].forEach(function (f, i) { tone(f, 0.12, 0.35, 'triangle', i * 0.16); }); } },
    tick: function () { if (ok()) tone(880, 0.06, 0.03, 'square'); }
  };
})();
