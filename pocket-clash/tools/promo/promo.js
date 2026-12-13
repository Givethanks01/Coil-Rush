/* Pocket Clash — promo video renderer.
 * Renders a 77-second trailer frame by frame from the real game: the same 3D renderer,
 * the same physics (every shot is simulated, nothing is faked), the same sounds and music.
 * tools/promo/render.js drives this page with Playwright, collects the frames and the
 * sound events, and encodes the video with ffmpeg. */
(function () {
  'use strict';
  var P = window.PCPhysics, Rules = window.PCRules, R3 = window.PCRender3D, T = window.THREE;
  // ?v=1 renders the vertical 9:16 cut (1080x1920) for TikTok, Reels and Shorts
  var V = /[?&]v=1/.test(location.search);
  var FPS = 30, DUR = 77, W = V ? 720 : 1280, H = V ? 1280 : 720, OW = V ? 1080 : 1920, OH = V ? 1920 : 1080, SC = OW / W;
  (function () {
    var css = document.createElement('style');
    css.textContent = '#stage,#cv,.gl3d{width:' + OW + 'px!important;height:' + OH + 'px!important}';
    document.head.appendChild(css);
  })();
  window.PCFX.shakeOffset = function () { return { x: 0, y: 0 }; }; // camera shake is scripted here instead

  var R = new R3.Renderer(document.getElementById('cv'));
  R.renderer.setPixelRatio(1);
  var out = document.getElementById('out'); out.width = OW; out.height = OH;
  var o = out.getContext('2d');
  function cvs(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  var gradeC = cvs(OW, OH), gc = gradeC.getContext('2d'), sharpC = cvs(OW, OH), sc2 = sharpC.getContext('2d');
  var grain = cvs(256, 256), gr = grain.getContext('2d'), gim = gr.createImageData(256, 256);
  for (var gi = 0; gi < gim.data.length; gi += 4) { var gv = 128 + (Math.random() - 0.5) * 255; gim.data[gi] = gim.data[gi + 1] = gim.data[gi + 2] = gv; gim.data[gi + 3] = 255; }
  gr.putImageData(gim, 0, 0);
  var emitted = {};
  function once(key, t, type, speed, pan) { if (emitted[key]) return; emitted[key] = 1; snd(t, type, speed, pan); }
  var POOL = P.TABLES.pool, SNOOK = P.TABLES.snooker;
  var sounds = [];             // {t, type, speed, pan} for the audio pass
  function snd(t, type, speed, pan) { sounds.push({ t: t, type: type, speed: speed || 0, pan: pan || 0 }); }

  // ---------------------------------------------------------------- helpers
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function ease(k) { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }
  function easeOut(k) { k = clamp(k, 0, 1); return 1 - Math.pow(1 - k, 3); }
  function easeIn(k) { k = clamp(k, 0, 1); return k * k * k; }
  function seg(t, a, b) { return clamp((t - a) / (b - a), 0, 1); }
  function rnd(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function tw(tb, x, y, h) { return [x - tb.L / 2, h, y - tb.W / 2]; }
  function cam(pos, target, fov) {
    fov = fov || 40;
    if (V) { // portrait: widen and tilt down so the table, not the dark room, fills the tall frame
      fov = Math.min(74, fov * 1.45);
      var hd = Math.hypot(target[0] - pos[0], target[2] - pos[2]);
      pos = [pos[0], pos[1] + hd * 0.12, pos[2]]; target = [target[0], target[1] - hd * 0.16, target[2]];
    }
    return { mode: 'free', pos: pos, target: target, fov: fov, snap: true }; }
  function orbit(tb, a, r, h, ty, fov) { return cam([Math.sin(a) * r, h, Math.cos(a) * r], [0, ty || 0, 0], fov); }
  function shakeCam(c, amt, t) {
    if (amt <= 0) return c;
    c.pos = [c.pos[0] + Math.sin(t * 91) * amt, c.pos[1] + Math.sin(t * 77 + 1) * amt * 0.6, c.pos[2] + Math.cos(t * 83) * amt];
    return c;
  }
  function clone(bs) { return P.cloneBalls(bs).map(function (b) { b.vx = b.vy = b.sx = b.sy = b.w = 0; return b; }); }
  function rack(mode, seed) { return Rules.newGame(mode, seed, ['You', 'Rival']).balls; }
  function ball(id, x, y) {
    if (id === 0) return P.ball(0, x, y, 'cue');
    return P.ball(id, x, y, id < 8 ? 'solid' : id === 8 ? 'eight' : 'stripe', { n: id });
  }

  // a shot that is actually played out by the physics; events become sounds and sinking balls
  function Run(tb, balls) { this.tb = tb; this.sim = new P.Sim(tb, balls); this.sinking = []; this.ev = 0; this.struck = false; this.balls = this.sim.balls; this.pots = []; }
  Run.prototype.strike = function (shot, t) {
    this.sim.strike(shot); this.struck = true;
    snd(t, 'cue', this.sim.events[0].speed, 0);
    this.ev = 1;
  };
  Run.prototype.step = function (dt, speed, t) {
    var self = this, tb = this.tb;
    this.sinking.forEach(function (s) { s.age += dt * Math.max(0.35, speed); });
    this.sinking = this.sinking.filter(function (s) { return s.age < 0.4; });
    if (!this.struck || this.sim.done) return;
    this.sim.advance(dt * speed);
    var evs = this.sim.events;
    for (; this.ev < evs.length; this.ev++) {
      var e = evs[this.ev], b = this.balls[e.a] || this.balls.filter(function (x) { return x.id === e.a; })[0];
      var pan = b ? clamp((b.x / tb.L) * 2 - 1, -1, 1) * 0.5 : 0;
      if (e.type === 'hit') snd(t, 'ball', e.speed, pan);
      else if (e.type === 'rail') snd(t, 'rail', e.speed, pan);
      else if (e.type === 'pot') {
        snd(t, 'pot', 0, pan);
        var pk = tb.pockets[e.pocket];
        if (b) self.sinking.push({ id: b.id, kind: b.kind, n: b.n, colour: b.colour, x: pk.x, y: pk.y, age: 0 });
        self.pots.push({ id: e.a, pocket: e.pocket, t: t });
      }
    }
  };
  function rollLevel(run) {
    if (!run || !run.struck || run.sim.done) return 0;
    var s = 0; run.balls.forEach(function (b) { if (b.on) s += Math.hypot(b.vx, b.vy); });
    return s;
  }

  // search the physics for an angle that really pots ball `id` in pocket `pk`
  function findShot(tb, balls, id, pk, power, spinY) {
    var cue = balls[0], ob = balls.filter(function (b) { return b.id === id; })[0], m = tb.mouths[pk];
    var ux = m.x - ob.x, uy = m.y - ob.y, ul = Math.hypot(ux, uy); ux /= ul; uy /= ul;
    var gx = ob.x - ux * tb.R * 2, gy = ob.y - uy * tb.R * 2, base = Math.atan2(gy - cue.y, gx - cue.x);
    var good = [];
    for (var k = -240; k <= 240; k++) {
      var a = base + k * 0.0004, sim = new P.Sim(tb, clone(balls));
      sim.strike({ dx: Math.cos(a), dy: Math.sin(a), power: power, spinX: 0, spinY: spinY || 0 });
      sim.advance(40);
      var ok = sim.events.some(function (e) { return e.type === 'pot' && e.a === id && e.pocket === pk; }) &&
        !sim.events.some(function (e) { return e.type === 'pot' && e.a === 0; });
      if (ok) good.push(a);
    }
    var a2 = good.length ? good[Math.floor(good.length / 2)] : base;
    return { dx: Math.cos(a2), dy: Math.sin(a2), power: power, spinX: 0, spinY: spinY || 0, found: good.length };
  }
  // reverse angle from just behind a pocket, looking back at the ball coming in
  function pocketCam(tb, pk, from, k) {
    var p = tb.pockets[pk], ux = p.x - from.x, uy = p.y - from.y, ul = Math.hypot(ux, uy); ux /= ul; uy /= ul;
    var back = lerp(46, 34, k);
    return cam(tw(tb, p.x + ux * back, p.y + uy * back, lerp(30, 20, k)), tw(tb, lerp(from.x, p.x, 0.55), lerp(from.y, p.y, 0.55), 0), 42);
  }
  function nearSpeed(run, id, pk, slow) {
    var b = run.balls.filter(function (x) { return x.id === id; })[0], p = run.tb.pockets[pk];
    if (!b || !b.on) return run.pots.some(function (q) { return q.id === id; }) ? 0.6 : 1;
    return Math.hypot(b.x - p.x, b.y - p.y) < 40 ? slow : 1;
  }
  // the Easy aim guide, worked out the same way the game draws it
  function guide(tb, balls, shot) {
    var c = balls[0], dx = shot.dx, dy = shot.dy, best = null, bs = 1e9, R = tb.R;
    balls.forEach(function (b) {
      if (!b.on || b.id === 0) return;
      var fx = b.x - c.x, fy = b.y - c.y, along = fx * dx + fy * dy; if (along <= 0) return;
      var perp2 = fx * fx + fy * fy - along * along, r2 = 4 * R * R; if (perp2 > r2) return;
      var s = along - Math.sqrt(r2 - perp2); if (s < bs) { bs = s; best = b; }
    });
    if (!best) return null;
    var gx = c.x + dx * bs, gy = c.y + dy * bs, nx = best.x - gx, ny = best.y - gy, nl = Math.hypot(nx, ny); nx /= nl; ny /= nl;
    var dot = dx * nx + dy * ny, tx = dx - nx * dot, ty = dy - ny * dot, tl = Math.hypot(tx, ty) || 1;
    return { dx: dx, dy: dy, power: shot.power, showGuide: true, guideLen: 42, guideMode: 'easy',
      pred: { x: gx, y: gy, hit: { x: best.x, y: best.y }, nx: nx, ny: ny, power: dot, tx: tx / tl, ty: ty / tl, tpower: Math.sqrt(Math.max(0, 1 - dot * dot)), bad: false } };
  }

  // ---------------------------------------------------------------- overlays
  var GOLD = ['#fff4c4', '#f5c542', '#b8860b'], IY = V ? 110 : 22;
  function goldFill(y0, y1) { var g = o.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, GOLD[0]); g.addColorStop(0.45, GOLD[1]); g.addColorStop(1, GOLD[2]); return g; }
  function title(text, t, a, b, opt) {
    opt = opt || {};
    var k = seg(t, a, a + 0.45), out2 = seg(t, b - 0.35, b);
    if (t < a || t > b) return;
    var alpha = easeOut(k) * (1 - out2), sc = lerp(opt.from || 1.25, 1, easeOut(k)) * (1 + out2 * 0.08);
    var size = opt.size || 86, y = opt.y || H / 2;
    o.save(); o.globalAlpha = alpha; o.translate(W / 2, y); o.scale(sc, sc);
    o.font = (opt.weight || 900) + ' ' + size + 'px "Inter Display", Inter, sans-serif';
    o.textAlign = 'center'; o.textBaseline = 'middle';
    if (opt.track) o.letterSpacing = opt.track + 'px';
    var fit = Math.min(1, W * 0.9 / o.measureText(text).width); o.scale(fit, fit);
    o.shadowColor = 'rgba(0,0,0,0.75)'; o.shadowBlur = 30; o.shadowOffsetY = 6;
    o.fillStyle = opt.white ? '#ffffff' : goldFill(-size / 2, size / 2);
    o.fillText(text, 0, 0);
    if (!opt.white) { o.shadowColor = 'rgba(245,197,66,0.55)'; o.shadowBlur = 38; o.shadowOffsetY = 0; o.globalAlpha = alpha * 0.5; o.fillText(text, 0, 0); o.globalAlpha = alpha; }
    // light sweep across the letters
    var tw2 = o.measureText(text).width, sw = seg(t, a + 0.25, a + 1.15);
    if (sw > 0 && sw < 1) {
      var x0 = -tw2 / 2 - 200 + (tw2 + 400) * sw, lg = o.createLinearGradient(x0 - 90, -size / 2, x0 + 90, size / 2);
      lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(0.5, 'rgba(255,255,255,0.85)'); lg.addColorStop(1, 'rgba(255,255,255,0)');
      o.shadowBlur = 0; o.globalCompositeOperation = 'lighter'; o.fillStyle = lg; o.globalAlpha = alpha * 0.8; o.fillText(text, 0, 0);
    }
    o.restore();
    if (opt.hit !== false) once('title:' + text + ':' + a.toFixed(2), (window.__T || 0) + (a - t) + 0.02, opt.small ? 'impactS' : 'impact');
  }
  function sub(text, t, a, b, y, size) {
    if (t < a || t > b) return;
    var alpha = easeOut(seg(t, a, a + 0.4)) * (1 - seg(t, b - 0.3, b));
    o.save(); o.globalAlpha = alpha;
    o.font = '600 ' + (size || 30) + 'px Inter, sans-serif'; o.textAlign = 'center'; o.textBaseline = 'middle';
    o.letterSpacing = '1px';
    var sfit = Math.min(1, W * 0.9 / o.measureText(text).width);
    if (sfit < 1) o.font = '600 ' + Math.floor((size || 30) * sfit) + 'px Inter, sans-serif';
    o.shadowColor = 'rgba(0,0,0,0.8)'; o.shadowBlur = 18; o.fillStyle = '#ffffff';
    o.fillText(text, W / 2, (y || H / 2 + 70) + (1 - easeOut(seg(t, a, a + 0.4))) * 14);
    o.restore();
  }
  function lowerThird(head, line, t, a, b) {
    if (t < a || t > b) return;
    var k = easeOut(seg(t, a, a + 0.5)), q = 1 - easeIn(seg(t, b - 0.4, b));
    once('lt:' + head, (window.__T || 0) + (a - t), 'tick');
    var x = 64 - (1 - k) * 60, y = V ? H - 330 : H - 150;
    o.save(); o.globalAlpha = q;
    o.fillStyle = 'rgba(0,0,0,0.55)'; roundRect(x - 18, y - 46, 560, 110, 18); o.fill();
    o.fillStyle = GOLD[1]; o.fillRect(x - 18, y - 46, 6, 110);
    o.font = '900 40px "Inter Display", Inter, sans-serif'; o.textBaseline = 'alphabetic'; o.textAlign = 'left'; o.fillStyle = '#fff';
    o.fillText(head, x, y); o.font = '500 22px Inter, sans-serif'; o.fillStyle = '#e8e2cf'; o.fillText(line, x, y + 38);
    o.restore();
  }
  function roundRect(x, y, w, h, r) { o.beginPath(); o.moveTo(x + r, y); o.arcTo(x + w, y, x + w, y + h, r); o.arcTo(x + w, y + h, x, y + h, r); o.arcTo(x, y + h, x, y, r); o.arcTo(x, y, x + w, y, r); o.closePath(); }
  function island(icon, text, t, a, b, tone) {
    if (t < a || t > b) return;
    var k = seg(t, a, a + 0.55), q = seg(t, b - 0.35, b);
    once('is:' + text, (window.__T || 0) + (a - t), 'pop');
    var spring = 1 + Math.sin(k * Math.PI * 1.5) * (1 - k) * 0.12;
    o.save();
    o.font = '600 22px Inter, sans-serif';
    var tw2 = o.measureText(text).width, full = tw2 + 92, wNow = lerp(130, full, easeOut(k)) * spring * (1 - q * 0.6), h = lerp(38, 58, easeOut(k)) * (1 - q * 0.3);
    o.globalAlpha = 1 - q;
    o.fillStyle = '#000'; roundRect(W / 2 - wNow / 2, IY, wNow, h, h / 2); o.fill();
    o.strokeStyle = 'rgba(255,255,255,0.14)'; o.lineWidth = 1; o.stroke();
    if (k > 0.35) {
      o.globalAlpha = (1 - q) * seg(k, 0.35, 0.8);
      var cx = W / 2 - wNow / 2 + 31, cy = IY + h / 2;
      o.fillStyle = tone === 'good' ? '#30d158' : tone === 'bad' ? '#ff453a' : '#2c2c2e';
      o.beginPath(); o.arc(cx, cy, 18, 0, Math.PI * 2); o.fill();
      o.font = '20px "Noto Color Emoji", Inter'; o.textAlign = 'center'; o.textBaseline = 'middle'; o.fillStyle = '#fff'; o.fillText(icon, cx, cy + 1);
      o.font = '600 22px Inter, sans-serif'; o.textAlign = 'left'; o.fillText(text, cx + 30, cy + 1);
    }
    o.restore();
  }
  function chat(name, text, mine, t, a, b, y) {
    if (t < a || t > b) return;
    var k = easeOut(seg(t, a, a + 0.35)), q = seg(t, b - 0.3, b);
    once('ch:' + text, (window.__T || 0) + (a - t), 'bubble', 0, mine ? 0.4 : -0.4);
    o.save(); o.globalAlpha = 1 - q;
    o.font = '500 24px Inter, sans-serif';
    var w = o.measureText(text).width + 40, h = 50, x = mine ? W - 60 - w : 60;
    o.translate(x + (mine ? w : 0), y); o.scale(k, k); o.translate(-(x + (mine ? w : 0)), -y);
    o.fillStyle = mine ? '#0a84ff' : '#2c2c2e';
    roundRect(x, y, w, h, 24); o.fill();
    o.fillStyle = '#fff'; o.textBaseline = 'middle'; o.textAlign = 'left'; o.fillText(text, x + 20, y + h / 2 + 1);
    o.font = '600 15px Inter, sans-serif'; o.fillStyle = 'rgba(255,255,255,0.65)'; o.textAlign = mine ? 'right' : 'left';
    o.fillText(name, mine ? x + w - 6 : x + 6, y - 12);
    o.restore();
  }
  function confetti(t, a) {
    if (t < a || t > a + 3.5) return;
    var e = t - a;
    o.save();
    for (var i = 0; i < 140; i++) {
      var x = rnd(i) * W + Math.sin(e * 2 + i) * 30, y = -40 + (rnd(i + 99) * 0.6 + 0.6) * e * 320 - rnd(i + 7) * 200;
      if (y < -20 || y > H + 20) continue;
      o.globalAlpha = 1 - seg(e, 2.6, 3.5);
      o.fillStyle = ['#f5c542', '#ffffff', '#0a84ff', '#ff453a', '#30d158'][i % 5];
      o.save(); o.translate(x, y); o.rotate(e * 5 + i); o.fillRect(-6, -3, 12, 6); o.restore();
    }
    o.restore();
  }
  function vignette(strength) {
    var g = o.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.95);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,' + strength + ')');
    o.fillStyle = g; o.fillRect(0, 0, W, H);
  }
  // anamorphic lens flare: wide blue streak plus a warm core (additive)
  function flare(x, y, k) {
    if (k <= 0) return;
    o.save(); o.globalCompositeOperation = 'lighter';
    var g = o.createRadialGradient(x, y, 0, x, y, 160 * k + 40);
    g.addColorStop(0, 'rgba(255,240,200,' + 0.75 * k + ')'); g.addColorStop(0.3, 'rgba(255,190,90,' + 0.25 * k + ')'); g.addColorStop(1, 'rgba(255,160,60,0)');
    o.fillStyle = g; o.fillRect(x - 220, y - 220, 440, 440);
    o.translate(x, y); o.scale(1, 0.035);
    var s2 = o.createRadialGradient(0, 0, 0, 0, 0, 900 * k);
    s2.addColorStop(0, 'rgba(150,200,255,' + 0.7 * k + ')'); s2.addColorStop(1, 'rgba(90,140,255,0)');
    o.fillStyle = s2; o.fillRect(-900, -900, 1800, 1800);
    o.restore();
  }
  function fade(alpha) { if (alpha <= 0) return; o.fillStyle = 'rgba(0,0,0,' + clamp(alpha, 0, 1) + ')'; o.fillRect(0, 0, W, H); }
  function flash(alpha) { if (alpha <= 0) return; o.fillStyle = 'rgba(255,255,255,' + clamp(alpha, 0, 1) + ')'; o.fillRect(0, 0, W, H); }

  // ---------------------------------------------------------------- scenes
  // each scene: { a, b, init(), frame(t, lt, dt) -> { tb, mode, felt, frame, balls, sinking, cam, aim, needsCall, called, overlay() } }
  var S = [];

  // 0 · intro: low dolly along the rail towards the rack
  S.push({ a: 0, b: 6, init: function () { this.balls = rack('8ball', 31); this.balls[0].on = false; },
    frame: function (t, lt) {
      var k = ease(lt / 6), tb = POOL;
      var p = tw(tb, lerp(8, 122, k), lerp(26, 46, k), lerp(11, 8, k)), tg = tw(tb, 168, 56, 3);
      return { tb: tb, balls: this.balls, cam: cam(p, tg, 38), overlay: function () {
        vignette(0.85); fade(1 - seg(lt, 0, 1.2));
        title('TONIGHT,', lt, 0.8, 2.6, { size: 64, white: true, track: 8, hit: false });
        title('THE TABLE IS YOURS.', lt, 2.7, 5.8, { size: 78, track: 2, small: true });
      } };
    } });

  // 1+2 · the break: behind the cue ball, slow-motion contact, then the spread from above
  S.push({ a: 6, b: 22, init: function () {
      var st = Rules.newGame('8ball', 4242, ['You', 'Rival']), cue = Rules.defaultCue(st);
      st.balls[0].x = cue.x; st.balls[0].y = cue.y;
      var apex = st.balls.filter(function (b) { return b.id; }).sort(function (a, b) { return a.x - b.x; })[0];
      var dx = apex.x - cue.x, dy = apex.y - cue.y + 0.35, l = Math.hypot(dx, dy);
      this.shot = { dx: dx / l, dy: dy / l, power: 1, spinX: 0, spinY: -0.15 };
      this.run = new Run(POOL, clone(st.balls));
      this.strikeAt = 2.6;
      snd(this.a + this.strikeAt - 2.5, 'riser', 2.5); snd(this.a + this.strikeAt, 'slowmo'); snd(this.a + this.strikeAt + 0.02, 'impact'); snd(this.a + this.strikeAt, 'duck', 1.6);
    },
    frame: function (t, lt, dt) {
      var tb = POOL, run = this.run, c0 = run.balls[0], d = this.shot;
      var speed = 1;
      if (lt >= this.strikeAt && !run.struck) { run.strike(this.shot, t); }
      var since = lt - this.strikeAt;
      if (run.struck) speed = since < 0.25 ? 0.12 : since < 1.1 ? lerp(0.12, 1, ease((since - 0.25) / 0.85)) : 1;
      run.step(dt, speed, t);
      var c;
      if (lt < this.strikeAt + 1.0) {
        var back = lerp(70, 52, ease(lt / this.strikeAt)), up = lerp(26, 16, ease(lt / this.strikeAt));
        var bx = 22 + 0, cx = this.cueX || (this.cueX = c0.x), cy = this.cueY || (this.cueY = c0.y);
        void bx;
        c = cam(tw(tb, cx - d.dx * back, cy - d.dy * back, up), tw(tb, cx + d.dx * 60, cy + d.dy * 60, 0), 44);
        c = shakeCam(c, run.struck ? Math.max(0, 1.4 - since * 2.5) : 0, t);
      } else {
        var k = ease((lt - this.strikeAt - 1.0) / 4);
        var a = lerp(-Math.PI / 2 + 0.25, -Math.PI / 2 + 1.4, ease((lt - this.strikeAt - 1) / 12));
        c = orbit(tb, a, lerp(170, 230, k), lerp(70, 205, k), 0, lerp(46, 40, k));
      }
      var pull = run.struck ? -1 : tb.R * 1.25 + (0.55 + 0.45 * Math.sin(lt * 2.2 - 1.2)) * tb.R * 9 * (lt < this.strikeAt - 0.35 ? 1 : 1 - seg(lt, this.strikeAt - 0.35, this.strikeAt));
      var aim = run.struck ? null : { dx: d.dx, dy: d.dy, power: 1, showGuide: false, pull: pull };
      var lv = rollLevel(run);
      return { tb: tb, balls: run.balls, sinking: run.sinking, cam: c, aim: aim, roll: lv, overlay: function () {
        vignette(0.55);
        flash(run.struck ? 0.2 * (1 - seg(since, 0, 0.18)) : 0);
        if (run.struck) flare(W / 2, H * 0.52, 0.55 * (1 - seg(since, 0, 0.7)));
        title('BREAK IT OPEN', lt, this.strikeAt + 0.15, this.strikeAt + 2.6, { size: 104, from: 1.6, hit: false });
        lowerThird('Real 3D physics', 'True spin · real rolls · every collision simulated', lt, 8.2, 13.4);
        fade(1 - seg(lt, 0, 0.25));
      }.bind(this) };
    } });

  // 3 · a cut shot with the Easy guide, then the pocket close-up
  S.push({ a: 22, b: 32, init: function () {
      var tb = POOL;
      this.balls = [ball(0, 120, 70), ball(11, 196, 26), ball(3, 70, 30), ball(14, 150, 95), ball(6, 40, 88), ball(8, 100, 50)];
      this.shot = findShot(tb, this.balls, 11, 2, 0.55, 0.2);
      this.run = new Run(tb, clone(this.balls));
      this.strikeAt = 3.0;
    },
    frame: function (t, lt, dt) {
      var tb = POOL, run = this.run, d = this.shot, c0 = this.balls[0], ob = this.balls[1];
      if (lt >= this.strikeAt && !run.struck) run.strike(d, t);
      var pot = run.pots.filter(function (p) { return p.id === 11; })[0];
      run.step(dt, run.struck ? nearSpeed(run, 11, 2, 0.32) : 1, t);
      var c;
      if (lt < this.strikeAt + 0.35) {
        var k = ease(lt / this.strikeAt);
        c = cam(tw(tb, c0.x - d.dx * lerp(80, 58, k), c0.y - d.dy * lerp(80, 58, k), lerp(34, 22, k)), tw(tb, c0.x + d.dx * 70, c0.y + d.dy * 70, 0), 42);
      } else {
        c = pocketCam(tb, 2, ob, ease((lt - this.strikeAt - 0.35) / 4));
      }
      var aim = run.struck ? null : guide(tb, run.balls, d);
      if (aim) aim.pull = tb.R * 1.25 + (0.45 + 0.35 * Math.sin(lt * 2.6)) * tb.R * 7;
      return { tb: tb, balls: run.balls, sinking: run.sinking, cam: c, aim: aim, roll: rollLevel(run), overlay: function () {
        vignette(0.5);
        lowerThird('Aim with two lines', 'Easy guide shows where both balls go', lt, 0.4, 2.9);
        if (pot) { flare(W / 2, H * 0.42, 0.45 * (1 - seg(t, pot.t, pot.t + 0.8))); title('FEEL EVERY POT.', t, pot.t + 0.2, pot.t + 3.2, { size: 92 }); }
      } };
    } });

  // 4 · snooker and fusion
  S.push({ a: 32, b: 40, init: function () {
      var st = Rules.newGame('snooker', 9, ['You', 'Rival']), cue = Rules.defaultCue(st);
      st.balls[0].x = cue.x; st.balls[0].y = cue.y;
      var reds = st.balls.filter(function (b) { return b.kind === 'red'; }).sort(function (a, b) { return a.x - b.x; });
      var tgt = reds[0], dx = tgt.x - cue.x, dy = tgt.y - cue.y + 2.2, l = Math.hypot(dx, dy);
      this.run = new Run(SNOOK, clone(st.balls)); this.shot = { dx: dx / l, dy: dy / l, power: 0.82, spinX: 0, spinY: 0 };
    },
    frame: function (t, lt, dt) {
      if (lt >= 2.6 && !this.run.struck) this.run.strike(this.shot, t);
      this.run.step(dt, 1, t);
      var a = lerp(0.9, 2.1, ease(lt / 8));
      return { tb: SNOOK, mode: 'snooker', felt: 'tournament', frame: 'f-rosewood', balls: this.run.balls, sinking: this.run.sinking,
        cam: orbit(SNOOK, a, lerp(260, 300, ease(lt / 8)), lerp(110, 150, ease(lt / 8)), 0, 44), roll: rollLevel(this.run), overlay: function () {
          vignette(0.55);
          title('8-BALL', lt, 0.3, 7.6, { size: 70, y: H / 2 - 92, small: true });
          title('SNOOKER', lt, 1.1, 7.6, { size: 70, y: H / 2, white: true, small: true });
          title('FUSION', lt, 1.9, 7.6, { size: 70, y: H / 2 + 92, small: true });
          sub('Three ways to play. One table to rule.', lt, 3.2, 7.6, H / 2 + 175, 28);
        } };
    } });

  // 5 · venue montage
  var VEN = [['The Corner Pub', 'vs Dusty Jo', 'royal', 'f-oak'], ['The Back Room', 'vs Slick Vinnie', 'emerald', 'f-ebony'],
    ['Velvet Club', 'vs The Countess', 'crimson', 'f-mahogany'], ['The Grand Hall', 'vs Iron Mae', 'tournament', 'f-rosewood']];
  S.push({ a: 40, b: 50, init: function () { this.racks = VEN.map(function (v, i) { return rack('8ball', 100 + i); }); },
    frame: function (t, lt) {
      var i = Math.min(3, Math.floor(lt / 2.5)), l2 = lt - i * 2.5, v = VEN[i];
      var a = [0.5, 2.3, 4.1, 5.6][i] + l2 * 0.22, tb = POOL;
      return { tb: tb, felt: v[2], frame: v[3], balls: this.racks[i], cam: orbit(tb, a, lerp(200, 180, l2 / 2.5), lerp(95, 120, l2 / 2.5), 0, 42), overlay: function () {
        vignette(0.6);
        flash(0.35 * (1 - seg(l2, 0, 0.18)));
        title('CLIMB THE VENUES', lt, 0.1, 9.8, { size: 46, y: V ? 230 : 96, white: true, track: 6, from: 1, hit: false });
        lowerThird(v[0], v[1] + (i === 3 ? ' · championship table' : ''), l2, 0.15, 2.45);
      } };
    } });

  // 6 · the black: call the pocket, lock it, trash talk, win
  S.push({ a: 50, b: 62, init: function () {
      var tb = POOL;
      this.balls = [ball(0, 150, 36), ball(8, 176, 76), ball(12, 60, 40), ball(13, 90, 92)];
      this.pocket = 5;
      this.shot = findShot(tb, this.balls, 8, this.pocket, 0.5, 0.3);
      this.run = new Run(tb, clone(this.balls));
      this.strikeAt = 6.4;
      for (var hb = 3.4; hb < this.strikeAt - 0.2; hb += 0.85) snd(this.a + hb, 'heart');
      snd(this.a + this.strikeAt, 'duck', 1.2);
    },
    frame: function (t, lt, dt) {
      var tb = POOL, run = this.run, d = this.shot, c0 = this.balls[0];
      if (lt >= this.strikeAt && !run.struck) run.strike(d, t);
      run.step(dt, run.struck ? nearSpeed(run, 8, this.pocket, 0.32) : 1, t);
      var won = run.pots.filter(function (p) { return p.id === 8; })[0];
      if (won && !this.cheered) { this.cheered = true; snd(won.t + 0.2, 'cheer', 1, 0); }
      var c;
      if (lt < 3.4) c = orbit(tb, lerp(-0.3, 0.2, ease(lt / 3.4)), 190, 175, 0, 42);
      else if (lt < this.strikeAt + 0.25) {
        var k = ease((lt - 3.4) / 2.4);
        var A = orbit(tb, 0.2, 190, 175, 0, 42), B = cam(tw(tb, c0.x - d.dx * 62, c0.y - d.dy * 62, 24), tw(tb, c0.x + d.dx * 70, c0.y + d.dy * 70, 0), 44);
        c = cam([lerp(A.pos[0], B.pos[0], k), lerp(A.pos[1], B.pos[1], k), lerp(A.pos[2], B.pos[2], k)], [lerp(A.target[0], B.target[0], k), lerp(A.target[1], B.target[1], k), lerp(A.target[2], B.target[2], k)], lerp(42, 44, k));
      } else {
        c = pocketCam(tb, this.pocket, this.balls[1], ease((lt - this.strikeAt - 0.4) / 4));
      }
      var called = lt < 3.0 ? null : this.pocket;
      var aim = run.struck || lt < 3.6 ? null : guide(tb, run.balls, d);
      if (aim) aim.pull = tb.R * 1.25 + (0.4 + 0.3 * Math.sin(lt * 2.4)) * tb.R * 7;
      return { tb: tb, balls: run.balls, sinking: run.sinking, cam: c, aim: aim, needsCall: !run.struck || !won, called: called, roll: rollLevel(run), overlay: function () {
        vignette(0.5);
        island('🎱', 'On the black — call your pocket', lt, 0.3, 2.9);
        island('🔒', 'Pocket locked', lt, 3.0, 5.0, 'good');
        chat('Iron Mae', 'Big words. Let’s see the cue do the talking.', false, lt, 3.6, 6.2, V ? 250 : 120);
        chat('You', 'Watch this. 😎', true, lt, 4.6, 6.4, V ? 340 : 200);
        if (won) { flare(W / 2, H * 0.45, 0.6 * (1 - seg(t, won.t, won.t + 1))); title('FRAME WON', t, won.t + 0.25, won.t + 3.4, { size: 110, from: 1.7 }); confetti(t, won.t + 0.2); }
      } };
    } });

  // 7 · 360 sweep from below the table to overhead
  S.push({ a: 62, b: 70, init: function () { this.balls = rack('8ball', 77); },
    frame: function (t, lt) {
      var tb = POOL, k = ease(lt / 8), a = lerp(2.4, 4.6, k), pitch = lerp(-0.32, 1.25, k), r = lerp(240, 250, k);
      var c = cam([Math.sin(a) * Math.cos(pitch) * r, Math.max(-70, Math.sin(pitch) * r), Math.cos(a) * Math.cos(pitch) * r], [0, pitch < 0 ? -12 : 0, 0], 46);
      return { tb: tb, balls: this.balls, cam: c, overlay: function () {
        vignette(0.55);
        island('📷', '360° camera — see every angle', lt, 0.2, 2.6);
        lowerThird('Play friends online', 'Invite with a link · real-time · server-checked', lt, 0.6, 3.0);
        lowerThird('Rank up', 'Bronze to Grand Master · race-to-2 matches', lt, 3.1, 5.4);
        lowerThird('Chat, taunt, celebrate', 'Table chat · three original soundtracks', lt, 5.5, 7.9);
      } };
    } });

  // 8 · end card on the black ball
  S.push({ a: 70, b: 77, init: function () { snd(68.9, 'swell', 1.6); snd(70.5, 'duck', 2); this.balls = [ball(8, 112, 56), ball(0, 70, 66), ball(9, 150, 40), ball(2, 160, 78)]; },
    frame: function (t, lt) {
      var tb = POOL, k = ease(lt / 7), a = lerp(-0.6, 0.15, k);
      var c = cam([Math.sin(a) * lerp(74, 60, k), lerp(30, 24, k), Math.cos(a) * lerp(74, 60, k)], [0, -3, 0], 40);
      return { tb: tb, balls: this.balls, cam: c, overlay: function () {
        vignette(0.8);
        o.fillStyle = 'rgba(0,0,0,' + (0.35 * seg(lt, 0.2, 1.2)) + ')'; o.fillRect(0, 0, W, H);
        title('POCKET CLASH', lt, 0.5, 7.2, { size: 116, y: V ? H * 0.27 : 150, track: 4, from: 1.4 });
        sub('POOL × SNOOKER  ·  REAL 3D  ·  ONLINE', lt, 1.4, 7.2, V ? H * 0.27 + 70 : 232, 26);
        if (lt > 2.4) {
          var k2 = easeOut(seg(lt, 2.4, 2.9)), pulse = 1 + 0.03 * Math.sin(lt * 6);
          o.save(); o.globalAlpha = k2 * (1 - seg(lt, 6.4, 7)); o.translate(W / 2, V ? H - 300 : H - 92); o.scale(pulse * k2, pulse * k2);
          o.fillStyle = goldFill(-30, 30); roundRect(-170, -32, 340, 64, 32); o.fill();
          o.font = '800 28px Inter, sans-serif'; o.fillStyle = '#1b1405'; o.textAlign = 'center'; o.textBaseline = 'middle'; o.fillText('PLAY FREE NOW', 0, 2);
          o.restore();
        }
        fade(seg(lt, 6.2, 7));
      } };
    } });

  // ---------------------------------------------------------------- frame driver
  var curScene = -1, curState = null, lastKey = '';
  function sceneAt(t) { for (var i = 0; i < S.length; i++) if (t >= S[i].a && t < S[i].b) return i; return S.length - 1; }
  window.PROMO = {
    fps: FPS, duration: DUR, frames: Math.round(DUR * FPS),
    renderFrame: function (f, logicOnly) {
      var t = f / FPS, dt = 1 / FPS, i = sceneAt(t), sc = S[i];
      if (i !== curScene) { curScene = i; sc.init(); }
      var fr = sc.frame(t, t - sc.a, dt);
      if (logicOnly) {
        window.__T = t;
        if (f === 0) for (var sj = 1; sj < S.length; sj++) snd(S[sj].a - 0.28, 'whoosh', sj === 4 ? 0.7 : 1);
        if (i === 4 && f % 75 === 0 && t > S[4].a + 1) snd(t - 0.2, 'whoosh', 0.6);
        o.setTransform(SC, 0, 0, SC, 0, 0); if (fr.overlay) fr.overlay();
        if (fr.roll !== undefined) sounds.push({ t: t, type: 'roll', speed: fr.roll, pan: 0 });
        return '';
      }
      var tb = fr.tb, key = [tb.name, fr.mode || '8ball', fr.felt || 'royal', fr.frame || 'f-walnut'].join('|');
      if (key !== lastKey) { R.key = ''; lastKey = key; }
      R.layout(tb, fr.mode || '8ball', fr.felt || 'royal', fr.frame || 'f-walnut');
      if (fr.balls !== curState) { R.resetBalls(); curState = fr.balls; }
      R.draw({ balls: fr.balls, sinking: fr.sinking || [], cam: fr.cam, dt: dt, aim: fr.aim || null, needsCall: !!fr.needsCall, called: fr.called === undefined ? null : fr.called, cueSkin: 'classic' });
      window.__T = t;
      if (f === 0) for (var si = 1; si < S.length; si++) snd(S[si].a - 0.28, 'whoosh', si === 4 ? 0.7 : 1);
      if (i === 4 && f % 75 === 0 && t > S[4].a + 1) snd(t - 0.2, 'whoosh', 0.6);
      // grade: a touch of contrast, warmth and saturation
      gc.setTransform(1, 0, 0, 1, 0, 0); gc.filter = 'contrast(1.12) saturate(1.15) brightness(1.03) sepia(0.06)';
      gc.imageSmoothingQuality = 'high'; gc.drawImage(R.gl, 0, 0, OW, OH); gc.filter = 'none';
      o.setTransform(1, 0, 0, 1, 0, 0); o.globalAlpha = 1; o.globalCompositeOperation = 'source-over';
      // shallow depth of field: soft background, sharp subject
      var fx = (fr.focus ? fr.focus[0] : 0.5) * OW, fy = (fr.focus ? fr.focus[1] : 0.55) * OH, fr2 = (fr.focus ? fr.focus[2] : 0.55) * OW;
      o.filter = 'blur(' + (fr.blur === undefined ? 4 : fr.blur) + 'px)'; o.drawImage(gradeC, 0, 0); o.filter = 'none';
      sc2.globalCompositeOperation = 'source-over'; sc2.clearRect(0, 0, OW, OH); sc2.drawImage(gradeC, 0, 0);
      var m = sc2.createRadialGradient(fx, fy, fr2 * 0.35, fx, fy, fr2);
      m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(1, 'rgba(0,0,0,0)');
      sc2.globalCompositeOperation = 'destination-in'; sc2.fillStyle = m; sc2.fillRect(0, 0, OW, OH);
      o.drawImage(sharpC, 0, 0);
      // bloom (Orton glow)
      o.globalCompositeOperation = 'screen'; o.globalAlpha = 0.16; o.filter = 'blur(22px)'; o.drawImage(gradeC, 0, 0); o.filter = 'none';
      o.globalAlpha = 1; o.globalCompositeOperation = 'source-over';
      o.setTransform(SC, 0, 0, SC, 0, 0);
      if (fr.overlay) fr.overlay();
      // letterbox (2:1), eased in after the opening and out for the end card
      var lb = V ? 0 : 40 * ease(seg(t, 0.4, 2)) * (1 - ease(seg(t, 69.6, 70.4)));
      if (lb > 0.5) { o.fillStyle = '#000'; o.fillRect(0, 0, W, lb); o.fillRect(0, H - lb, W, lb); }
      // film grain
      o.setTransform(1, 0, 0, 1, 0, 0);
      o.globalCompositeOperation = 'overlay'; o.globalAlpha = 0.07;
      var pat = o.createPattern(grain, 'repeat'), ox = (rnd(f) * 256) | 0, oy = (rnd(f + 7) * 256) | 0;
      o.translate(-ox, -oy); o.fillStyle = pat; o.fillRect(0, 0, OW + 256, OH + 256);
      o.setTransform(1, 0, 0, 1, 0, 0); o.globalCompositeOperation = 'source-over'; o.globalAlpha = 1;
      if (fr.roll !== undefined) sounds.push({ t: t, type: 'roll', speed: fr.roll, pan: 0 });

      return out.toDataURL('image/jpeg', 0.92);
    },
    sounds: function () { return sounds; },
    info: function () { return S.map(function (s) { return [s.a, s.b, s.shot ? s.shot.found : null]; }); }
  };
})();
