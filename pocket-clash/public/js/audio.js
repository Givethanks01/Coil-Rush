/* Pocket Clash — synthesized sound (no audio files).
 * Table sounds are modelled, not beeps: phenolic balls ring at a few high,
 * fast-decaying resonances; the leather tip is a soft, mid "thock"; cushions
 * are damped rubber; pockets rattle and the ball runs down the return; a
 * rolling rumble follows the speed of the balls; a small room adds echo. */
(function () {
  'use strict';
  var ctx = null, master = null, enabled = true, last = {}, noise = null, out = null, verb = null, rollG = null, rollF = null, roll = null;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    out = ctx.createGain(); out.gain.value = 0.85;
    var comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.002;
    out.connect(comp); comp.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    var d = noise.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // a small wooden room: short, dark, exponentially decaying stereo tail
    var len = Math.round(ctx.sampleRate * 0.9), ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (var ch = 0; ch < 2; ch++) {
      var b = ir.getChannelData(ch), lp = 0;
      for (i = 0; i < len; i++) { var e = Math.pow(1 - i / len, 3.2); lp += 0.25 * ((Math.random() * 2 - 1) - lp); b[i] = lp * e * (i < 30 ? i / 30 : 1); }
    }
    verb = ctx.createConvolver(); verb.buffer = ir;
    var wet = ctx.createGain(); wet.gain.value = 0.28;
    verb.connect(wet); wet.connect(out);
    master = ctx.createGain(); master.gain.value = 1;
    master.connect(out); master.connect(verb);
    // Rolling: a ball on cloth over slate is mostly a deep, soft rumble (the bed resonating),
    // (a cloth-hiss layer exists but is kept silent so the table sounds clean), and a slow wobble at the
    // ball's turning rate from tiny imperfections. All of it follows the balls across the stereo field.
    var brown = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate), bd = brown.getChannelData(0), lb = 0;
    for (i = 0; i < bd.length; i++) { lb = (lb + 0.02 * (Math.random() * 2 - 1)) / 1.02; bd[i] = lb * 3.5; }
    roll = {};
    roll.pan = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain();
    roll.am = ctx.createGain(); roll.am.gain.value = 1;
    roll.am.connect(roll.pan); roll.pan.connect(master);
    var rs = ctx.createBufferSource(); rs.buffer = brown; rs.loop = true;
    rollF = ctx.createBiquadFilter(); rollF.type = 'lowpass'; rollF.frequency.value = 160; rollF.Q.value = 0.5;
    var bedRes = ctx.createBiquadFilter(); bedRes.type = 'peaking'; bedRes.frequency.value = 92; bedRes.Q.value = 2.2; bedRes.gain.value = 7;
    var hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 38;
    rollG = ctx.createGain(); rollG.gain.value = 0;
    rs.connect(rollF); rollF.connect(bedRes); bedRes.connect(hp); hp.connect(rollG); rollG.connect(roll.am); rs.start();
    var cs = ctx.createBufferSource(); cs.buffer = noise; cs.loop = true; cs.playbackRate.value = 0.7;
    roll.clothF = ctx.createBiquadFilter(); roll.clothF.type = 'bandpass'; roll.clothF.frequency.value = 1400; roll.clothF.Q.value = 0.6;
    roll.clothG = ctx.createGain(); roll.clothG.gain.value = 0;
    cs.connect(roll.clothF); roll.clothF.connect(roll.clothG); roll.clothG.connect(roll.am); cs.start();
    roll.lfo = ctx.createOscillator(); roll.lfo.frequency.value = 6;
    roll.depth = ctx.createGain(); roll.depth.gain.value = 0;
    roll.lfo.connect(roll.depth); roll.depth.connect(roll.am.gain); roll.lfo.start();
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
  // a struck resonant body: a few partials with independent fast decays
  function modes(list, vol, when, pan) {
    var t = ctx.currentTime + (when || 0), dest = master;
    if (pan && ctx.createStereoPanner) { var p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); p.connect(master); dest = p; }
    list.forEach(function (m) {
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(m[0] * (0.97 + Math.random() * 0.06), t);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol * m[1]), t + 0.0008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + m[2]);
      o.connect(g); g.connect(dest); o.start(t); o.stop(t + m[2] + 0.02);
    });
    return dest;
  }
  function hiss(freq, q, vol, dur, when, type, dest) {
    var t = ctx.currentTime + (when || 0), s = ctx.createBufferSource(); s.buffer = noise;
    var f = ctx.createBiquadFilter(); f.type = type || 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.0006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(dest || master);
    s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.03);
  }
  function throttle(key, ms) {
    var n = performance.now();
    if (n - (last[key] || 0) < ms) return false;
    last[key] = n; return true;
  }

  window.PCAudio = {
    unlock: ensure,
    /** for the music player: the audio context and a send into the room (dry out, plus reverb) */
    context: ensure,
    musicOut: function () { ensure(); return { dry: out, wet: verb }; },
    set enabled(v) { enabled = v; }, get enabled() { return enabled; },
    /** speed in cm/s; pan -1..1 (left..right of the table) */
    cue: function (speed, pan) {
      if (!ok()) return;
      // A real strike is ~1 ms of leather on phenolic: a crisp contact tick, the chalked tip
      // compressing (a short "tock" whose pitch drops as it relaxes), the cue ball itself ringing
      // briefly, and the maple shaft knocking. Harder hits are stiffer: brighter, shorter, with a
      // crack on a break; soft touches are dark and muted.
      var p = Math.max(0, Math.min(1, (speed - 30) / 700));
      var v = 0.25 + 0.75 * Math.pow(p, 0.7);
      var t = ctx.currentTime, dest = master, jit = 0.96 + Math.random() * 0.08;
      if (pan && ctx.createStereoPanner) { var sp = ctx.createStereoPanner(); sp.pan.value = Math.max(-1, Math.min(1, pan)); sp.connect(master); dest = sp; }
      // 1) contact tick: a very short broadband click, brighter the harder the hit
      var s1 = ctx.createBufferSource(); s1.buffer = noise;
      var f1 = ctx.createBiquadFilter(); f1.type = 'highpass'; f1.frequency.value = 900 + 2600 * p;
      var g1 = ctx.createGain();
      g1.gain.setValueAtTime(0.0001, t); g1.gain.exponentialRampToValueAtTime(0.5 * v, t + 0.0004);
      g1.gain.exponentialRampToValueAtTime(0.0001, t + 0.004 + 0.003 * (1 - p));
      s1.connect(f1); f1.connect(g1); g1.connect(dest); s1.start(t, Math.random() * 1.5); s1.stop(t + 0.02);
      // 2) tip "tock": leather compression, pitch falls as the tip springs back
      var tf = (780 + 520 * p) * jit, td = 0.045 - 0.018 * p;
      [[1, 1], [1.62, 0.45], [2.31, 0.2 * p]].forEach(function (m) {
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.setValueAtTime(tf * m[0] * 1.08, t); o.frequency.exponentialRampToValueAtTime(tf * m[0] * 0.9, t + td);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, 0.42 * v * m[1]), t + 0.0012);
        g.gain.exponentialRampToValueAtTime(0.0001, t + td / m[0]);
        o.connect(g); g.connect(dest); o.start(t); o.stop(t + td + 0.02);
      });
      // 3) the cue ball rings for a moment (damped by the tip, so quieter than a ball-on-ball click)
      modes([[3150 * jit, 1, 0.012 + 0.02 * p], [4930 * jit, 0.5, 0.009 + 0.012 * p]], 0.1 + 0.2 * v * p, 0.0005, pan);
      // 4) maple shaft knock: low woody resonances, more body on firm shots
      hiss(240 * jit, 9, 0.55 * v, 0.07 + 0.03 * p, 0.0008, 'bandpass', dest);
      hiss(510 * jit, 7, 0.32 * v, 0.05, 0.0008, 'bandpass', dest);
      hiss(1400, 0.8, 0.12 * v, 0.02, 0.0005, 'bandpass', dest);
      // 5) power break: a sharp crack and a hollow body thump from the stroke
      if (p > 0.55) {
        var k = (p - 0.55) / 0.45;
        hiss(4200, 0.6, 0.45 * k, 0.009, 0, 'highpass', dest);
        hiss(2100, 1.4, 0.3 * k, 0.016, 0.0006, 'bandpass', dest);
        modes([[130, 1, 0.09], [210, 0.5, 0.06]], 0.22 * k, 0.001, pan);
      }
    },
    ball: function (speed, pan) {
      if (speed < 4 || !ok() || !throttle('ball', 8)) return;
      // Two resin balls touch for well under a millisecond. Their own resonances are far above
      // hearing, so what you hear is the shape of that contact: a sharp pressure "clack" whose
      // brightness depends on how hard they meet (harder = shorter contact = brighter), a quick
      // woody colour from the cloth and slate taking the knock, and the room. Built sample by
      // sample so every hit is a little different.
      var v = Math.min(1, Math.pow(speed / 420, 0.7)), sr = ctx.sampleRate;
      var tau = Math.max(0.00011, Math.min(0.0005, 0.00026 * Math.pow(250 / Math.max(15, speed), 0.2))); // contact time
      var n = Math.round(sr * 0.06), buf = ctx.createBuffer(1, n, sr), d = buf.getChannelData(0);
      var T = tau * 2, j1 = 0.94 + Math.random() * 0.12, j2 = 0.94 + Math.random() * 0.12;
      var f1 = 2750 * j1 * (0.85 + 0.3 * v), f2 = 4300 * j2 * (0.85 + 0.3 * v), f3 = 1150 * j1;
      var d1 = 0.004 + 0.005 * v, d2 = 0.0025 + 0.003 * v, d3 = 0.008, pk = 0, nz = 0;
      for (var i = 0; i < n; i++) {
        var t = i / sr, x = 0;
        if (t < T) x += Math.sin(2 * Math.PI * t / T) * 1.6;                 // radiated contact pulse
        x += 0.55 * Math.sin(2 * Math.PI * f1 * t) * Math.exp(-t / d1);      // the "clack" colour
        x += 0.3 * Math.sin(2 * Math.PI * f2 * t + 0.7) * Math.exp(-t / d2);
        x += 0.22 * Math.sin(2 * Math.PI * f3 * t + 1.3) * Math.exp(-t / d3) * (0.5 + 0.5 * v); // slate/body knock
        nz += 0.6 * ((Math.random() * 2 - 1) - nz);
        x += 0.35 * nz * Math.exp(-t / 0.0012);                               // crisp grit of the hit
        x *= Math.min(1, t / 0.00004 + 0.2);
        d[i] = x; if (Math.abs(x) > pk) pk = Math.abs(x);
      }
      var s = ctx.createBufferSource(); s.buffer = buf;
      var g = ctx.createGain(); g.gain.value = (0.08 + 0.62 * v) / pk;
      var dest = master;
      if (pan && ctx.createStereoPanner) { var p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); p.connect(master); dest = p; }
      var hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 180;
      s.connect(hp); hp.connect(g); g.connect(dest); s.start();
    },
    rail: function (speed, pan) {
      if (speed < 10 || !ok() || !throttle('rail', 18)) return;
      var v = Math.min(1, speed / 450);
      // rubber cushion over a wooden rail: damped low thud, slight woody knock on hard hits
      var d = modes([[95, 0.8, 0.09], [190, 0.4, 0.06], [620, 0.25 * v, 0.03]], v * 0.55, 0, pan);
      hiss(420, 0.7, v * 0.45, 0.07, 0, 'lowpass', d);
      if (speed > 250) hiss(1500, 2, v * 0.12, 0.02, 0, 'bandpass', d);
    },
    pot: function (pan) {
      if (!ok()) return;
      // jaw contact, drop into the pocket liner, then the ball runs down the return rails
      var d = modes([[2400, 0.5, 0.02], [3700, 0.25, 0.015]], 0.25, 0, pan);
      modes([[260, 0.9, 0.14], [520, 0.4, 0.08], [880, 0.25, 0.05]], 0.5, 0.045, pan);
      hiss(500, 0.8, 0.35, 0.12, 0.045, 'lowpass', d);
      for (var i = 0; i < 5; i++) {
        var w = 0.2 + i * 0.09 + Math.random() * 0.03, g = 0.22 * Math.pow(0.78, i);
        modes([[330 + Math.random() * 60, 1, 0.06], [760 + Math.random() * 90, 0.4, 0.035]], g, w, pan);
      }
      // rumble through the return channel
      var t = ctx.currentTime + 0.25, s2 = ctx.createBufferSource(); s2.buffer = noise; s2.playbackRate.value = 0.6;
      var f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 260; f.Q.value = 1.2;
      var g2 = ctx.createGain(); g2.gain.setValueAtTime(0.0001, t); g2.gain.exponentialRampToValueAtTime(0.18, t + 0.08); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
      s2.connect(f); f.connect(g2); g2.connect(master); s2.start(t, Math.random()); s2.stop(t + 1);
    },
    /** continuous rolling noise; level = total speed of moving balls (cm/s) */
    /** level: summed ball speed (cm/s); pan: where the moving balls are (-1..1); top: fastest ball (cm/s) */
    rolling: function (level, pan, top) {
      if (!ctx || !rollG) return;
      var now = ctx.currentTime, v = enabled ? Math.min(1, Math.sqrt(Math.max(0, level) / 900)) : 0;
      rollG.gain.setTargetAtTime(v < 0.03 ? 0 : v * 0.28, now, 0.06);
      rollF.frequency.setTargetAtTime(100 + v * 220, now, 0.08);
      roll.clothG.gain.setTargetAtTime(0, now, 0.05); // no cloth hiss: keeps the table quiet and clean
      roll.clothF.frequency.setTargetAtTime(900 + v * 1500, now, 0.08);
      // turning rate of the fastest ball (ball circumference ~ 22.6 cm)
      roll.lfo.frequency.setTargetAtTime(Math.max(1.5, Math.min(26, (top || 0) / 22.6)), now, 0.05);
      roll.depth.gain.setTargetAtTime(0.18 * v, now, 0.06);
      if (roll.pan.pan) roll.pan.pan.setTargetAtTime(Math.max(-0.8, Math.min(0.8, pan || 0)), now, 0.08);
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
