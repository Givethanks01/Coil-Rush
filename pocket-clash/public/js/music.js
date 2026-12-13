/* Pocket Clash — three original background tracks, synthesized live (no audio files).
 *   1. "Felt & Smoke"  — late-night lounge jazz: walking bass, brushes, electric piano, vibes
 *   2. "Neon Break"    — synthwave: four-on-the-floor, pulsing bass, arpeggios, warm pads
 *   3. "Last Frame"    — lo-fi: soft drums, warm 9th chords, round bass
 * A small look-ahead scheduler queues notes a fraction of a second ahead on the Web Audio clock. */
(function () {
  'use strict';
  var A = window.PCAudio;
  var ctx = null, bus = null, timer = null, cur = -1, step = 0, next = 0, noise = null, crackle = null;
  var VOL = 0.16;

  function mf(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function rnd(seed) { var x = Math.sin(seed * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

  function setup() {
    ctx = A.context(); if (!ctx) return false;
    if (bus) return true;
    var o = A.musicOut();
    bus = ctx.createGain(); bus.gain.value = 0;
    var tone = ctx.createBiquadFilter(); tone.type = 'lowshelf'; tone.frequency.value = 200; tone.gain.value = 2;
    var send = ctx.createGain(); send.gain.value = 0.35;
    bus.connect(tone); tone.connect(o.dry); tone.connect(send); send.connect(o.wet);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    var d = noise.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return true;
  }

  // ---- instruments --------------------------------------------------------
  function env(g, t, a, peak, dec, sus, rel, end) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak * sus), t + a + dec);
    g.gain.setValueAtTime(Math.max(0.0002, peak * sus), end);
    g.gain.exponentialRampToValueAtTime(0.0001, end + rel);
  }
  function osc(type, f, t, dur, vol, opt) {
    opt = opt || {};
    var o = ctx.createOscillator(), g = ctx.createGain(), dest = bus;
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (opt.detune) o.detune.value = opt.detune;
    if (opt.lp) { var f1 = ctx.createBiquadFilter(); f1.type = 'lowpass'; f1.frequency.setValueAtTime(opt.lp, t); f1.Q.value = opt.q || 0.7;
      if (opt.lpEnd) f1.frequency.exponentialRampToValueAtTime(opt.lpEnd, t + dur); f1.connect(dest); dest = f1; }
    if (opt.pan && ctx.createStereoPanner) { var p = ctx.createStereoPanner(); p.pan.value = opt.pan; p.connect(dest); dest = p; }
    env(g, t, opt.a || 0.005, vol, opt.d || dur * 0.5, opt.s === undefined ? 0.6 : opt.s, opt.r || 0.08, t + dur);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + (opt.r || 0.08) + 0.05);
  }
  function hiss(t, f, q, vol, dur, type, a) {
    var s = ctx.createBufferSource(); s.buffer = noise;
    var fl = ctx.createBiquadFilter(); fl.type = type || 'highpass'; fl.frequency.value = f; fl.Q.value = q;
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + (a || 0.002)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(bus); s.start(t, Math.random() * 0.8); s.stop(t + dur + 0.05);
  }
  function kick(t, v) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.13);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + 0.42);
  }
  function snare(t, v, soft) {
    hiss(t, soft ? 1400 : 1800, 0.7, v * (soft ? 0.5 : 0.8), soft ? 0.14 : 0.18, 'bandpass');
    osc('triangle', 190, t, 0.05, v * 0.5, { d: 0.05, s: 0.01, r: 0.03 });
  }
  function hat(t, v, open) { hiss(t, 8000, 1.2, v * 0.55, open ? 0.12 : 0.03); }
  function brush(t, v) { hiss(t, 3200, 1.1, v * 0.5, 0.12, 'bandpass', 0.03); }
  function epiano(t, m, dur, v, pan) {        // electric piano: sine body, soft bell, slow decay
    var f = mf(m);
    osc('sine', f, t, dur, v, { a: 0.004, d: 1.2, s: 0.35, r: 0.35, pan: pan });
    osc('sine', f * 2, t, Math.min(dur, 0.6), v * 0.18, { a: 0.003, d: 0.25, s: 0.2, r: 0.2, pan: pan });
    osc('sine', f * 4.01, t, 0.12, v * 0.08, { a: 0.002, d: 0.08, s: 0.05, r: 0.05, pan: pan });
  }
  function chord(t, ms, dur, v, strum, pan) { ms.forEach(function (m, i) { epiano(t + i * (strum || 0), m, dur, v / Math.sqrt(ms.length), (pan || 0) + (i - ms.length / 2) * 0.08); }); }
  function vibe(t, m, v) { var f = mf(m); osc('sine', f, t, 0.5, v, { a: 0.003, d: 0.6, s: 0.25, r: 0.4, pan: 0.3 }); osc('sine', f * 4, t, 0.08, v * 0.2, { a: 0.002, d: 0.06, s: 0.05, r: 0.05, pan: 0.3 }); }
  function pad(t, ms, dur, v) {
    ms.forEach(function (m) {
      [-7, 7].forEach(function (dt) { osc('sawtooth', mf(m), t, dur, v / ms.length, { a: 0.4, d: 0.5, s: 0.8, r: 0.6, lp: 1400, detune: dt, pan: dt / 20 }); });
    });
  }
  function startCrackle() {
    if (crackle) return;
    var len = ctx.sampleRate * 2, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() < 0.0006 ? (Math.random() * 2 - 1) : (Math.random() * 2 - 1) * 0.012;
    var s = ctx.createBufferSource(); s.buffer = b; s.loop = true;
    var f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2500; f.Q.value = 0.4;
    var g = ctx.createGain(); g.gain.value = 0.35;
    s.connect(f); f.connect(g); g.connect(bus); s.start();
    crackle = s;
  }
  function stopCrackle() { if (crackle) { try { crackle.stop(); } catch (e) { /* stopped */ } crackle = null; } }

  // ---- tracks: each plays one 16th-note step -------------------------------
  var TRACKS = [
    { name: 'Felt & Smoke', bpm: 92, swing: 0.6,
      // Fmaj7  Dm7  Gm7  C7  Am7  D7  Gm7  C7
      chords: [[53, 57, 60, 64], [50, 53, 57, 60], [55, 58, 62, 65], [48, 52, 55, 58], [57, 60, 64, 67], [50, 54, 57, 60], [55, 58, 62, 65], [48, 52, 55, 58]],
      roots: [41, 38, 43, 36, 45, 38, 43, 36],
      play: function (s, t, sp) {
        var bar = Math.floor(s / 16) % 8, b = s % 16, ch = this.chords[bar], r = this.roots[bar];
        if (b % 4 === 0) {                       // walking bass, one note a beat
          var walk = [r, r + 4 - (ch[1] - ch[0] === 3 ? 1 : 0), r + 7, this.roots[(bar + 1) % 8] + (rnd(s) < 0.5 ? -1 : 1)];
          osc('triangle', mf(walk[b / 4]), t, sp * 3.6, 0.5, { a: 0.01, d: 0.2, s: 0.55, r: 0.06, lp: 900 });
          brush(t, 0.05);
        }
        if (b === 4 || b === 12) hat(t, 0.06);
        if (b === 0 && bar % 2 === 0) kick(t, 0.25);
        if (b === 0) chord(t, ch, sp * 5, 0.3, 0.012);
        if (b === 6 || (b === 14 && bar % 2)) chord(t, ch.map(function (m) { return m + 12; }), sp * 2, 0.16, 0.008);
        if (b % 2 === 0 && rnd(s * 3.3) < (bar >= 4 ? 0.42 : 0.22)) vibe(t, ch[Math.floor(rnd(s * 7.1) * 4)] + 24, 0.12);
      } },
    { name: 'Neon Break', bpm: 112, swing: 0.5, gain: 1.7,
      // Am  F  C  G
      chords: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]],
      roots: [33, 29, 36, 31],
      play: function (s, t, sp) {
        var bar = Math.floor(s / 16) % 4, b = s % 16, ch = this.chords[bar], r = this.roots[bar], section = Math.floor(s / 64) % 4;
        if (b % 4 === 0) kick(t, 0.6);
        if (b === 4 || b === 12) snare(t, 0.45);
        if (b % 2 === 0) hat(t, b % 4 === 2 ? 0.07 : 0.035, b === 14 && bar === 3);
        if (b % 2 === 0) osc('sawtooth', mf(r + (b % 4 === 2 ? 12 : 0)), t, sp * 1.6, 0.22, { a: 0.004, d: 0.1, s: 0.4, r: 0.05, lp: 500, lpEnd: 220, q: 4 });
        if (section > 0) { var arp = ch.concat(ch.map(function (m) { return m + 12; })); var m = arp[[0, 1, 2, 3, 4, 5, 4, 3][b % 8]] + 12;
          osc('sawtooth', mf(m), t, sp * 0.9, 0.08, { a: 0.003, d: 0.08, s: 0.3, r: 0.06, lp: 2600, lpEnd: 900, q: 3, pan: b % 2 ? 0.35 : -0.35 }); }
        if (b === 0) pad(t, ch, sp * 15.5, 0.1);
      } },
    { name: 'Last Frame', bpm: 78, swing: 0.62,
      // Cmaj9  Am9  Dm9  G13
      chords: [[48, 52, 55, 59, 62], [45, 48, 52, 55, 59], [50, 53, 57, 60, 64], [43, 47, 53, 57, 64]],
      roots: [36, 33, 38, 31],
      play: function (s, t, sp) {
        var bar = Math.floor(s / 16) % 4, b = s % 16, ch = this.chords[bar], r = this.roots[bar];
        if (b === 0 || b === 7 || b === 10) kick(t, 0.5);
        if (b === 4 || b === 12) snare(t, 0.35, true);
        if (b % 2 === 0) hat(t, 0.03 + 0.02 * rnd(s));
        if (b === 0) chord(t, ch.map(function (m) { return m + 12; }), sp * 14, 0.28, 0.03, -0.1);
        if (b === 0 || b === 8) osc('sine', mf(r + (b === 8 && bar % 2 ? 7 : 0)), t, sp * 6, 0.5, { a: 0.01, d: 0.3, s: 0.6, r: 0.1 });
        if (b === 10 && rnd(s * 1.7) < 0.6) epiano(t, ch[2 + Math.floor(rnd(s) * 3)] + 24, sp * 3, 0.1, 0.4);
      } }
  ];

  function tick() {
    var tr = TRACKS[cur]; if (!tr) return;
    var sp = 60 / tr.bpm / 4;
    while (next < ctx.currentTime + 0.15) {
      var sw = step % 2 ? (tr.swing - 0.5) * 2 * sp : 0;
      tr.play(step, next + sw, sp);
      next += sp; step++;
    }
  }

  window.PCMusic = {
    names: TRACKS.map(function (t) { return t.name; }),
    get current() { return cur; },
    /** start track i (0..2), or stop with -1 */
    play: function (i) {
      if (!setup()) return;
      if (timer) { clearInterval(timer); timer = null; }
      var now = ctx.currentTime;
      bus.gain.cancelScheduledValues(now); bus.gain.setValueAtTime(bus.gain.value, now);
      cur = i;
      if (i < 0 || !TRACKS[i]) { bus.gain.linearRampToValueAtTime(0, now + 0.4); setTimeout(stopCrackle, 500); cur = -1; return; }
      bus.gain.linearRampToValueAtTime(VOL * (TRACKS[i].gain || 1), now + 1.2);
      stopCrackle(); // kept clean: no vinyl crackle under the music
      step = 0; next = now + 0.08;
      timer = setInterval(tick, 40); tick();
    },
    /** schedule pending notes now (for offline rendering, where timers don't track the audio clock) */
    pump: function () { if (cur >= 0) tick(); },
    setVolume: function (v) { VOL = v; if (bus && cur >= 0) bus.gain.setTargetAtTime(v * (TRACKS[cur].gain || 1), ctx.currentTime, 0.3); }
  };
})();
