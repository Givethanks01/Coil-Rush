/* Pocket Clash — canvas renderer (top-down, auto-rotates for portrait screens). */
(function () {
  'use strict';

  var POOL_COL = { 1: '#f2c12e', 2: '#1f4fc4', 3: '#d8262b', 4: '#5b2a86', 5: '#f07c1a', 6: '#138a46', 7: '#7d1d1d', 8: '#111111' };
  var SNK_COL = { red: '#c3121a', yellow: '#f2d22e', green: '#13803e', brown: '#6b3b1d', blue: '#1d4fd0', pink: '#f28db3', black: '#111111' };
  var FELTS = {
    emerald: ['#1d8a4e', '#0f5a31'], royal: ['#2160b8', '#123a78'], crimson: ['#a3243a', '#621222'],
    charcoal: ['#3e474d', '#1f2528'], violet: ['#6a3fb0', '#3b2170'], tournament: ['#1f7a6a', '#0f463d']
  };
  var CUES = {
    classic: { shaft: ['#e9cf9b', '#c9a46b'], butt: ['#5a2f17', '#2e160a'], ring: '#d9d9d9' },
    maple: { shaft: ['#f3e2c0', '#dcc395'], butt: ['#8c5a2b', '#4d2f12'], ring: '#f5c542' },
    ebony: { shaft: ['#efdcb3', '#cfb07c'], butt: ['#1a1a1a', '#000'], ring: '#f5c542' },
    neon: { shaft: ['#e6f7ff', '#a7dcf0'], butt: ['#ff2bd6', '#6a00ff'], ring: '#00ffd5' },
    carbon: { shaft: ['#d9d9d9', '#9a9a9a'], butt: ['#2b2b2b', '#111'], ring: '#ff5d5d' },
    dragon: { shaft: ['#f6e4c0', '#d9b77d'], butt: ['#b3120f', '#3d0303'], ring: '#f5c542' }
  };

  function ballColour(b) {
    if (b.kind === 'cue') return '#f7f5ee';
    if (b.kind === 'red') return SNK_COL.red;
    if (b.kind === 'colour') return SNK_COL[b.colour];
    return POOL_COL[b.n > 8 ? b.n - 8 : b.n];
  }

  function Renderer(canvas) {
    this.cv = canvas; this.ctx = canvas.getContext('2d');
    this.bg = document.createElement('canvas');
    this.roll = {};
    this.spheres = new window.PCBalls.Spheres();
    this.key = '';
  }

  Renderer.prototype.layout = function (table, mode, felt) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    var w = this.cv.clientWidth, h = this.cv.clientHeight;
    var key = [w, h, dpr, table.name, mode, felt].join('|');
    if (key === this.key) return;
    this.key = key;
    this.cv.width = Math.round(w * dpr); this.cv.height = Math.round(h * dpr);
    this.dpr = dpr; this.w = w; this.h = h;
    var rot = h > w * 1.05;
    var rail = table.R * 4.2;
    var top = rot ? 74 : 62, bottom = rot ? 76 : 12, side = rot ? 40 : 60;
    var aw = w - side * 2, ah = h - top - bottom;
    var TW = rot ? table.W : table.L, TH = rot ? table.L : table.W;
    var s = Math.min(aw / (TW + rail * 2), ah / (TH + rail * 2));
    var pw = TW * s, ph = TH * s;
    this.s = s; this.rot = rot; this.rail = rail;
    this.ox = (w - pw) / 2; this.oy = top + (ah - ph) / 2;
    this.table = table; this.mode = mode; this.felt = felt;
    this.drawBackground();
  };

  Renderer.prototype.apply = function (ctx, dpr) {
    var s = this.s;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (this.rot) { ctx.translate(this.ox, this.oy + this.table.L * s); ctx.rotate(-Math.PI / 2); }
    else ctx.translate(this.ox, this.oy);
    ctx.scale(s, s);
  };

  Renderer.prototype.toWorld = function (px, py) {
    if (this.rot) return { x: this.table.L - (py - this.oy) / this.s, y: (px - this.ox) / this.s };
    return { x: (px - this.ox) / this.s, y: (py - this.oy) / this.s };
  };

  Renderer.prototype.drawBackground = function () {
    var t = this.table, bg = this.bg, dpr = this.dpr;
    bg.width = this.cv.width; bg.height = this.cv.height;
    var c = bg.getContext('2d');
    this.apply(c, dpr);
    var L = t.L, W = t.W, R = t.R, rail = this.rail;
    var F = FELTS[this.felt] || FELTS.emerald;
    // outer wooden frame
    c.save();
    c.shadowColor = '#000c'; c.shadowBlur = 30; c.shadowOffsetY = 8;
    roundRect(c, -rail, -rail, L + rail * 2, W + rail * 2, rail * 0.9);
    var wood = c.createLinearGradient(0, -rail, 0, W + rail);
    wood.addColorStop(0, '#5a3219'); wood.addColorStop(0.5, '#3b1e0d'); wood.addColorStop(1, '#2a1408');
    c.fillStyle = wood; c.fill();
    c.restore();
    // wood grain
    c.save(); roundRect(c, -rail, -rail, L + rail * 2, W + rail * 2, rail * 0.9); c.clip();
    c.globalAlpha = 0.08; c.strokeStyle = '#000'; c.lineWidth = 0.4;
    for (var g = -rail; g < W + rail; g += 1.7) { c.beginPath(); c.moveTo(-rail, g); c.bezierCurveTo(L * 0.3, g + 1.5, L * 0.7, g - 1.5, L + rail, g); c.stroke(); }
    c.restore();
    // cloth (includes cushion area)
    var cush = R * 1.25;
    c.fillStyle = F[1];
    roundRect(c, -cush, -cush, L + cush * 2, W + cush * 2, R * 0.8); c.fill();
    var fg = c.createRadialGradient(L / 2, W / 2, W * 0.1, L / 2, W / 2, L * 0.65);
    fg.addColorStop(0, F[0]); fg.addColorStop(1, F[1]);
    c.fillStyle = fg; c.fillRect(0, 0, L, W);
    // cushion noses (slightly darker band)
    c.fillStyle = shade(F[1], -0.25);
    t.segs.slice(0, 6).forEach(function (sg) {
      // draw a band outward (rails only: jaw bands point into the pocket mouths) from each rail segment
      var ex = sg[2] - sg[0], ey = sg[3] - sg[1], l = Math.sqrt(ex * ex + ey * ey), nx = -ey / l, ny = ex / l;
      // outward = away from table centre
      var mx = (sg[0] + sg[2]) / 2 - L / 2, my = (sg[1] + sg[3]) / 2 - W / 2;
      if (nx * mx + ny * my < 0) { nx = -nx; ny = -ny; }
      c.beginPath(); c.moveTo(sg[0], sg[1]); c.lineTo(sg[2], sg[3]);
      c.lineTo(sg[2] + nx * cush, sg[3] + ny * cush); c.lineTo(sg[0] + nx * cush, sg[1] + ny * cush); c.closePath(); c.fill();
    });
    // cushion nose highlight
    c.strokeStyle = shade(F[0], 0.15); c.lineWidth = 0.35;
    t.segs.slice(0, 6).forEach(function (sg) { c.beginPath(); c.moveTo(sg[0], sg[1]); c.lineTo(sg[2], sg[3]); c.stroke(); });
    // pockets
    t.pockets.forEach(function (p) {
      var pg = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 1.25);
      pg.addColorStop(0, '#000'); pg.addColorStop(0.75, '#070707'); pg.addColorStop(1, '#2a2a2a');
      c.fillStyle = pg; c.beginPath(); c.arc(p.x, p.y, p.r * 1.12, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#b8b8b8'; c.globalAlpha = 0.25; c.lineWidth = 0.5;
      c.beginPath(); c.arc(p.x, p.y, p.r * 1.15, 0, Math.PI * 2); c.stroke(); c.globalAlpha = 1;
    });
    // diamonds
    c.fillStyle = '#efe2c2';
    var dm = rail * 0.55 + cush * 0.5;
    for (var i = 1; i < 8; i++) {
      if (i === 4) continue;
      var x = L * i / 8;
      diamond(c, x, -dm, R * 0.35); diamond(c, x, W + dm, R * 0.35);
    }
    for (i = 1; i < 4; i++) { var y = W * i / 4; diamond(c, -dm, y, R * 0.35); diamond(c, L + dm, y, R * 0.35); }
    // markings
    c.strokeStyle = '#ffffff55'; c.fillStyle = '#ffffff66'; c.lineWidth = 0.3;
    var mode = this.mode, sp = window.PCRules.spots(mode);
    if (mode === 'snooker') {
      c.beginPath(); c.moveTo(sp.baulkX, 0); c.lineTo(sp.baulkX, W); c.stroke();
      c.beginPath(); c.arc(sp.baulkX, W / 2, sp.dR, Math.PI / 2, Math.PI * 1.5); c.stroke();
      ['yellow', 'green', 'brown', 'blue', 'pink', 'black'].forEach(function (k) { dot(c, sp[k].x, sp[k].y, 0.5); });
    } else {
      c.setLineDash([1.2, 1.2]);
      c.beginPath(); c.moveTo(L / 4, 0); c.lineTo(L / 4, W); c.stroke();
      c.setLineDash([]);
      dot(c, L * 0.75, W / 2, 0.5); dot(c, L / 4, W / 2, 0.5);
      if (mode === 'fusion') ['yellow', 'green', 'blue', 'pink', 'black'].forEach(function (k) { dot(c, sp[k].x, sp[k].y, 0.45); });
    }
    // cloth weave
    var nz = document.createElement('canvas'); nz.width = nz.height = 64;
    var nc = nz.getContext('2d'), id = nc.createImageData(64, 64);
    for (var q = 0; q < id.data.length; q += 4) { var v = Math.random() * 255; id.data[q] = id.data[q + 1] = id.data[q + 2] = v; id.data[q + 3] = 14; }
    nc.putImageData(id, 0, 0);
    c.save(); c.fillStyle = c.createPattern(nz, 'repeat'); c.scale(0.25, 0.25); c.fillRect(0, 0, L * 4, W * 4); c.restore();
    // lamp pool of light over the table, darker towards the cushions
    var lamp = c.createRadialGradient(L / 2, W / 2, 0, L / 2, W / 2, L * 0.62);
    lamp.addColorStop(0, 'rgba(255,250,220,0.16)'); lamp.addColorStop(0.55, 'rgba(255,250,220,0.04)'); lamp.addColorStop(1, 'rgba(0,0,0,0.28)');
    c.fillStyle = lamp; c.fillRect(-cush, -cush, L + cush * 2, W + cush * 2);
    // subtle brand in the cloth
    c.save(); c.globalAlpha = 0.07; c.fillStyle = '#fff';
    c.translate(L / 2, W / 2); if (this.rot) c.rotate(Math.PI / 2);
    c.font = 'bold ' + (W * 0.09) + 'px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('POCKET CLASH', 0, 0); c.restore();
  };

  function diamond(c, x, y, r) { c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r * 0.7, y); c.lineTo(x, y + r); c.lineTo(x - r * 0.7, y); c.closePath(); c.fill(); }
  function dot(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); }
  function roundRect(c, x, y, w, h, r) {
    c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath();
  }
  function shade(hex, f) {
    var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    function m(v) { return Math.max(0, Math.min(255, Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f))); }
    return 'rgb(' + m(r) + ',' + m(g) + ',' + m(b) + ')';
  }

  /** world -> css pixel */
  Renderer.prototype.toScreen = function (x, y) {
    if (this.rot) return { x: this.ox + y * this.s, y: this.oy + (this.table.L - x) * this.s };
    return { x: this.ox + x * this.s, y: this.oy + y * this.s };
  };

  /** Main frame. scene: { balls, aim, zone, called, needsCall, legal, sinking, cueSkin, dt } */
  Renderer.prototype.draw = function (scene) {
    var c = this.ctx, dpr = this.dpr, t = this.table, R = t.R, self = this;
    var sh = window.PCFX.shakeOffset();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, this.cv.width, this.cv.height);
    c.drawImage(this.bg, sh.x * dpr, sh.y * dpr);
    var ox = this.ox, oy = this.oy;
    this.ox += sh.x; this.oy += sh.y;
    this.apply(c, dpr);
    var L = t.L, W = t.W;
    // ball-in-hand zone
    if (scene.zone) {
      c.fillStyle = '#ffffff10'; c.strokeStyle = '#ffffff40'; c.lineWidth = 0.3;
      if (scene.zone === 'kitchen') { c.fillRect(0, 0, L / 4, W); }
      else if (scene.zone === 'D') {
        var sp = window.PCRules.spots(this.mode);
        c.beginPath(); c.moveTo(sp.baulkX, W / 2 - sp.dR); c.arc(sp.baulkX, W / 2, sp.dR, -Math.PI / 2, Math.PI / 2, true); c.closePath(); c.fill(); c.stroke();
      }
    }
    if (scene.needsCall) {
      var tt = performance.now() / 1000;
      t.pockets.forEach(function (p, i) {
        var sel = scene.called === i;
        c.strokeStyle = sel ? '#f5c542' : 'rgba(255,255,255,' + (0.25 + 0.2 * Math.sin(tt * 4)) + ')';
        c.lineWidth = sel ? 0.9 : 0.5;
        c.beginPath(); c.arc(p.x, p.y, p.r * 1.35, 0, Math.PI * 2); c.stroke();
        if (sel) { c.fillStyle = '#f5c54233'; c.fill(); }
      });
    }
    var balls = scene.balls, i, b;
    // soft shadows cast away from the lamp above the table centre
    for (i = 0; i < balls.length; i++) {
      b = balls[i]; if (!b.on) continue;
      var sx = b.x + R * (0.25 + (b.x - L / 2) / L * 0.9), sy = b.y + R * (0.3 + (b.y - W / 2) / W * 0.9);
      var g = c.createRadialGradient(sx, sy, R * 0.2, sx, sy, R * 1.35);
      g.addColorStop(0, 'rgba(0,0,0,0.5)'); g.addColorStop(0.6, 'rgba(0,0,0,0.22)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.beginPath(); c.arc(sx, sy, R * 1.35, 0, Math.PI * 2); c.fill();
    }
    if (scene.legal && scene.legal.length && scene.showHints) {
      var pulse = 0.35 + 0.2 * Math.sin(performance.now() / 260);
      c.strokeStyle = 'rgba(255,255,255,' + pulse + ')'; c.lineWidth = 0.28;
      for (i = 0; i < balls.length; i++) {
        b = balls[i];
        if (b.on && scene.legal.indexOf(b.id) >= 0) { c.beginPath(); c.arc(b.x, b.y, R * 1.32, 0, Math.PI * 2); c.stroke(); }
      }
    }
    // balls: 3D spheres in device pixels
    c.setTransform(1, 0, 0, 1, 0, 0);
    var rd = R * this.s * dpr, sph = this.spheres, dt = scene.dt || 0;
    (scene.sinking || []).forEach(function (sk) {
      var k = Math.max(0, 1 - sk.age / 0.4);
      if (k <= 0) return;
      var p = self.toScreen(sk.x, sk.y);
      sph.draw(c, sk, p.x * dpr, p.y * dpr, rd * (0.45 + 0.55 * k), self.rot, Math.min(1, k * 1.6), 1 - k);
    });
    for (i = 0; i < balls.length; i++) {
      b = balls[i]; if (!b.on) continue;
      sph.roll(b, dt, R);
      var q = this.toScreen(b.x, b.y);
      sph.draw(c, b, q.x * dpr, q.y * dpr, rd, this.rot, 1, 0);
    }
    this.apply(c, dpr);
    if (scene.zone && balls[0].on) {
      var pz = 1.6 + 0.25 * Math.sin(performance.now() / 180);
      c.strokeStyle = scene.placeBad ? '#ff5d5d' : '#ffffffaa'; c.lineWidth = 0.35; c.setLineDash([0.9, 0.7]);
      c.beginPath(); c.arc(balls[0].x, balls[0].y, R * pz, 0, Math.PI * 2); c.stroke(); c.setLineDash([]);
    }
    window.PCFX.drawWorld(c);
    if (scene.aim) this.drawAim(c, scene.aim, scene);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    window.PCFX.drawScreen(c, function (x, y) { return self.toScreen(x, y); });
    this.ox = ox; this.oy = oy;
  };

  Renderer.prototype.drawAim = function (c, a, scene) {
    var R = this.table.R, cue = a.origin || scene.balls[0];
    var x0 = cue.x, y0 = cue.y, dx = a.dx, dy = a.dy;
    if (a.showGuide) {
      var p = a.pred;
      c.lineWidth = 0.32; c.strokeStyle = 'rgba(255,255,255,0.85)';
      c.beginPath(); c.moveTo(x0 + dx * R, y0 + dy * R); c.lineTo(p.x, p.y); c.stroke();
      // ghost ball
      c.beginPath(); c.arc(p.x, p.y, R, 0, Math.PI * 2);
      c.strokeStyle = p.bad ? '#ff5d5d' : 'rgba(255,255,255,0.9)'; c.stroke();
      if (p.bad) { c.beginPath(); c.moveTo(p.x - R * 0.6, p.y - R * 0.6); c.lineTo(p.x + R * 0.6, p.y + R * 0.6); c.moveTo(p.x + R * 0.6, p.y - R * 0.6); c.lineTo(p.x - R * 0.6, p.y + R * 0.6); c.stroke(); }
      if (p.hit) {
        var ob = p.hit, len = a.guideLen;
        c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 0.35;
        c.beginPath(); c.moveTo(ob.x, ob.y); c.lineTo(ob.x + p.nx * len * p.power, ob.y + p.ny * len * p.power); c.stroke();
        c.strokeStyle = 'rgba(160,220,255,0.6)';
        c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x + p.tx * len * 0.6 * p.tpower, p.y + p.ty * len * 0.6 * p.tpower); c.stroke();
      } else if (p.rx !== undefined) {
        c.strokeStyle = 'rgba(255,255,255,0.4)';
        c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x + p.rx * a.guideLen * 0.8, p.y + p.ry * a.guideLen * 0.8); c.stroke();
      }
    }
    // cue stick
    var skin = CUES[scene.cueSkin] || CUES.classic;
    var pull = a.pull !== undefined ? a.pull : R * 1.25 + a.power * R * 9;
    if (a.cueAlpha !== undefined) c.globalAlpha = a.cueAlpha;
    var tipX = x0 - dx * pull, tipY = y0 - dy * pull;
    var Lc = 145, buttX = tipX - dx * Lc, buttY = tipY - dy * Lc;
    var nx = -dy, ny = dx;
    c.save();
    c.shadowColor = 'rgba(0,0,0,0.5)'; c.shadowBlur = 8; c.shadowOffsetX = 2; c.shadowOffsetY = 3;
    function seg(t0, t1, w0, w1, fill) {
      var ax = tipX - dx * Lc * t0, ay = tipY - dy * Lc * t0, bx = tipX - dx * Lc * t1, by = tipY - dy * Lc * t1;
      c.beginPath();
      c.moveTo(ax + nx * w0, ay + ny * w0); c.lineTo(bx + nx * w1, by + ny * w1);
      c.lineTo(bx - nx * w1, by - ny * w1); c.lineTo(ax - nx * w0, ay - ny * w0); c.closePath();
      c.fillStyle = fill; c.fill();
    }
    var gr = c.createLinearGradient(tipX + nx * 2, tipY + ny * 2, tipX - nx * 2, tipY - ny * 2);
    gr.addColorStop(0, skin.shaft[1]); gr.addColorStop(0.45, skin.shaft[0]); gr.addColorStop(1, skin.shaft[1]);
    seg(0, 0.012, 0.62, 0.62, '#3b7bd6');        // tip
    seg(0.012, 0.03, 0.62, 0.64, '#f4f4f4');     // ferrule
    seg(0.03, 0.55, 0.64, 1.0, gr);              // shaft
    seg(0.55, 0.57, 1.0, 1.02, skin.ring);       // joint ring
    var gb = c.createLinearGradient(tipX + nx * 2, tipY + ny * 2, tipX - nx * 2, tipY - ny * 2);
    gb.addColorStop(0, skin.butt[1]); gb.addColorStop(0.45, skin.butt[0]); gb.addColorStop(1, skin.butt[1]);
    seg(0.57, 1, 1.02, 1.45, gb);
    c.restore();
    c.globalAlpha = 1;
    void buttX; void buttY;
  };

  window.PCRender = { Renderer: Renderer, FELTS: FELTS, CUES: CUES, ballColour: ballColour };
})();
