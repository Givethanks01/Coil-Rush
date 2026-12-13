/* Cinematic sound design for the promo: whooshes, impacts, risers, swells, heartbeat, UI pops.
 * Everything is synthesized with Web Audio (no samples) and routed into the game's room reverb. */
(function () {
  'use strict';
  var ctx, dry, wet, noise, brown;
  function init() {
    if (ctx) return;
    ctx = window.PCAudio.context();
    var o = window.PCAudio.musicOut();
    dry = ctx.createGain(); dry.gain.value = 1; dry.connect(o.dry);
    wet = ctx.createGain(); wet.gain.value = 0.6; dry.connect(wet); wet.connect(o.wet);
    var n = ctx.sampleRate * 3;
    noise = ctx.createBuffer(2, n, ctx.sampleRate);
    for (var ch = 0; ch < 2; ch++) { var d = noise.getChannelData(ch); for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; }
    brown = ctx.createBuffer(1, n, ctx.sampleRate);
    var b = brown.getChannelData(0), l = 0; for (i = 0; i < n; i++) { l = (l + 0.02 * (Math.random() * 2 - 1)) / 1.02; b[i] = l * 3.5; }
  }
  function src(buf, t, dur, rate) { var s = ctx.createBufferSource(); s.buffer = buf; s.playbackRate.value = rate || 1; s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.1); return s; }
  function pan(v) { var p = ctx.createStereoPanner(); p.pan.value = v; p.connect(dry); return p; }
  function gainEnv(points) { var g = ctx.createGain(); g.gain.setValueAtTime(0.0001, points[0][0]); points.forEach(function (p, i) { if (i) g.gain[p[2] === 'lin' ? 'linearRampToValueAtTime' : 'exponentialRampToValueAtTime'](Math.max(0.0001, p[1]), p[0]); }); return g; }

  var FX = {
    /** air whoosh across the stereo field (transitions) */
    whoosh: function (strength) {
      init(); var t = ctx.currentTime, d = 0.75, s = strength || 1;
      var n = src(noise, t, d), f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.4;
      f.frequency.setValueAtTime(250, t); f.frequency.exponentialRampToValueAtTime(3200, t + d * 0.55); f.frequency.exponentialRampToValueAtTime(600, t + d);
      var g = gainEnv([[t], [t + d * 0.5, 0.55 * s], [t + d, 0.0001]]);
      var p = ctx.createStereoPanner(); p.pan.setValueAtTime(-0.8, t); p.pan.linearRampToValueAtTime(0.8, t + d); p.connect(dry);
      n.connect(f); f.connect(g); g.connect(p);
    },
    /** trailer hit: sub drop, punchy body, noise crack and a long tail */
    impact: function (strength) {
      init(); var t = ctx.currentTime, s = strength || 1;
      var o = ctx.createOscillator(); o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(28, t + 1.4);
      var g = gainEnv([[t], [t + 0.01, 0.95 * s], [t + 1.8, 0.0001]]); o.connect(g); g.connect(dry); o.start(t); o.stop(t + 1.9);
      var o2 = ctx.createOscillator(); o2.type = 'triangle'; o2.frequency.setValueAtTime(160, t); o2.frequency.exponentialRampToValueAtTime(60, t + 0.25);
      var g2 = gainEnv([[t], [t + 0.004, 0.5 * s], [t + 0.35, 0.0001]]); o2.connect(g2); g2.connect(dry); o2.start(t); o2.stop(t + 0.4);
      var n = src(noise, t, 2.2), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(5000, t); f.frequency.exponentialRampToValueAtTime(300, t + 1.2);
      var g3 = gainEnv([[t], [t + 0.003, 0.6 * s], [t + 0.08, 0.18 * s], [t + 2.2, 0.0001]]); n.connect(f); f.connect(g3); g3.connect(dry);
    },
    /** tension riser that ends exactly `dur` seconds from now */
    riser: function (dur) {
      init(); var t = ctx.currentTime, d = dur || 2.5;
      var n = src(noise, t, d), f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 2.5;
      f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(6000, t + d);
      var g = gainEnv([[t], [t + d * 0.95, 0.4, 'lin'], [t + d + 0.05, 0.0001]]); n.connect(f); f.connect(g); g.connect(dry);
      [1, 1.5, 2.01].forEach(function (m, i) {
        var o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(110 * m, t); o.frequency.exponentialRampToValueAtTime(880 * m, t + d);
        var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800;
        var og = gainEnv([[t], [t + d * 0.95, 0.06 / (i + 1), 'lin'], [t + d + 0.03, 0.0001]]);
        o.connect(lp); lp.connect(og); og.connect(dry); o.start(t); o.stop(t + d + 0.1);
      });
    },
    /** time slows down: a falling, filtered "vwoom" */
    slowmo: function () {
      init(); var t = ctx.currentTime, d = 1.2;
      var o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(420, t); o.frequency.exponentialRampToValueAtTime(55, t + d);
      var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(2400, t); lp.frequency.exponentialRampToValueAtTime(200, t + d);
      var g = gainEnv([[t], [t + 0.05, 0.22], [t + d, 0.0001]]); o.connect(lp); lp.connect(g); g.connect(dry); o.start(t); o.stop(t + d + 0.1);
      var n = src(noise, t, d, 0.5), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(3000, t); f.frequency.exponentialRampToValueAtTime(150, t + d);
      var g2 = gainEnv([[t], [t + 0.05, 0.25], [t + d, 0.0001]]); n.connect(f); f.connect(g2); g2.connect(dry);
    },
    /** reverse-cymbal swell into a downbeat `dur` seconds away */
    swell: function (dur) {
      init(); var t = ctx.currentTime, d = dur || 1.6;
      var n = src(noise, t, d), f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.setValueAtTime(2500, t); f.frequency.exponentialRampToValueAtTime(7000, t + d);
      var g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + d); g.gain.linearRampToValueAtTime(0, t + d + 0.02);
      n.connect(f); f.connect(g); g.connect(dry);
    },
    /** low double heartbeat */
    heart: function () {
      init(); var t = ctx.currentTime;
      [0, 0.24].forEach(function (dt, i) {
        var o = ctx.createOscillator(); o.frequency.setValueAtTime(70, t + dt); o.frequency.exponentialRampToValueAtTime(38, t + dt + 0.16);
        var g = gainEnv([[t + dt], [t + dt + 0.012, i ? 0.42 : 0.6], [t + dt + 0.22, 0.0001]]); o.connect(g); g.connect(dry); o.start(t + dt); o.stop(t + dt + 0.3);
      });
    },
    /** notification pop (Dynamic Island) */
    pop: function () {
      init(); var t = ctx.currentTime;
      var o = ctx.createOscillator(); o.frequency.setValueAtTime(520, t); o.frequency.exponentialRampToValueAtTime(1180, t + 0.06);
      var g = gainEnv([[t], [t + 0.006, 0.22], [t + 0.16, 0.0001]]); o.connect(g); g.connect(pan(0)); o.start(t); o.stop(t + 0.2);
      var o2 = ctx.createOscillator(); o2.frequency.setValueAtTime(1760, t + 0.07);
      var g2 = gainEnv([[t + 0.07], [t + 0.075, 0.08], [t + 0.25, 0.0001]]); o2.connect(g2); g2.connect(pan(0.1)); o2.start(t + 0.07); o2.stop(t + 0.3);
    },
    /** chat bubble "swish-tick" */
    bubble: function (side) {
      init(); var t = ctx.currentTime;
      var n = src(noise, t, 0.12), f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 3; f.frequency.setValueAtTime(1500, t); f.frequency.exponentialRampToValueAtTime(4200, t + 0.1);
      var g = gainEnv([[t], [t + 0.02, 0.12], [t + 0.12, 0.0001]]); n.connect(f); f.connect(g); g.connect(pan(side || 0));
      var o = ctx.createOscillator(); o.frequency.value = 2093;
      var g2 = gainEnv([[t + 0.05], [t + 0.055, 0.07], [t + 0.2, 0.0001]]); o.connect(g2); g2.connect(pan(side || 0)); o.start(t + 0.05); o.stop(t + 0.25);
    },
    /** soft mechanical tick for lower thirds */
    tick: function () {
      init(); var t = ctx.currentTime;
      var n = src(noise, t, 0.05), f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 3500;
      var g = gainEnv([[t], [t + 0.001, 0.25], [t + 0.04, 0.0001]]); n.connect(f); f.connect(g); g.connect(pan(-0.4));
      var o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = 1200;
      var g2 = gainEnv([[t], [t + 0.002, 0.1], [t + 0.06, 0.0001]]); o.connect(g2); g2.connect(pan(-0.4)); o.start(t); o.stop(t + 0.08);
    },
    /** bar room tone: low murmur of a crowd, clinks now and then (call each frame with a level) */
    room: function (level) {
      init();
      if (!FX._room) {
        var s = ctx.createBufferSource(); s.buffer = brown; s.loop = true; s.playbackRate.value = 1.8;
        var f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = 0.7;
        var am = ctx.createGain(); am.gain.value = 0;
        s.connect(f); f.connect(am); am.connect(dry); s.start();
        FX._room = am;
      }
      FX._room.gain.setTargetAtTime(0.5 * level, ctx.currentTime, 0.4);
      if (level > 0.05 && Math.random() < 0.012) {
        var t = ctx.currentTime, o = ctx.createOscillator(); o.frequency.value = 2600 + Math.random() * 1600;
        var g = gainEnv([[t], [t + 0.002, 0.03 * level], [t + 0.35, 0.0001]]); o.connect(g); g.connect(pan(Math.random() * 1.6 - 0.8)); o.start(t); o.stop(t + 0.4);
      }
    }
  };
  window.PromoSFX = FX;
})();
