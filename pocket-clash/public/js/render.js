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

  // Table frames: wood (3 stops), metal for corner caps and trims, inlay for sights and pinstripe
  var METALS = {
    gold: ['#fff4c4', '#e0b23c', '#8a6412', '#4a3306'],
    chrome: ['#ffffff', '#c3ccd4', '#6d767e', '#2c3238'],
    brass: ['#f8e6ad', '#c4973f', '#6e4f1a', '#3a2809'],
    bronze: ['#f3cfa6', '#b0703a', '#61391a', '#2e1a0b'],
    rose: ['#ffe1d6', '#e3a08c', '#94574a', '#4c2a22'],
    neon: ['#e8fffb', '#5ef2dc', '#138f86', '#04302d']
  };
  var FRAMES = {
    'f-walnut': { wood: ['#7a4524', '#4d2810', '#2a1307'], metal: 'brass', inlay: '#e7cf96', grain: 0.10 },
    'f-oak': { wood: ['#b98a4e', '#86592b', '#4f3214'], metal: 'bronze', inlay: '#f4e2bd', grain: 0.12 },
    'f-ebony': { wood: ['#34343a', '#18181c', '#060607'], metal: 'chrome', inlay: '#dfe6ec', grain: 0.06 },
    'f-mahogany': { wood: ['#8a2a1a', '#56140b', '#2b0804'], metal: 'gold', inlay: '#f5d36b', grain: 0.10 },
    'f-arctic': { wood: ['#f4f7fa', '#cfd8e0', '#8d99a5'], metal: 'chrome', inlay: '#5cc8ff', grain: 0.0, lacquer: true },
    'f-rosewood': { wood: ['#6e2b3a', '#45131f', '#22070e'], metal: 'rose', inlay: '#ffd0c2', grain: 0.10 },
    'f-neon': { wood: ['#1e2029', '#0f1117', '#05060a'], metal: 'neon', inlay: '#00ffd5', grain: 0.0, glow: '#00ffd5' }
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

  Renderer.prototype.layout = function (table, mode, felt, frame) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    var w = this.cv.clientWidth, h = this.cv.clientHeight;
    var key = [w, h, dpr, table.name, mode, felt, frame].join('|');
    if (key === this.key) return;
    this.key = key;
    this.cv.width = Math.round(w * dpr); this.cv.height = Math.round(h * dpr);
    this.dpr = dpr; this.w = w; this.h = h;
    var rot = h > w * 1.05;
    var rail = table.R * 4.2;
    var top = rot ? 78 : 70, bottom = rot ? 80 : 30, side = rot ? 40 : 66;
    var aw = w - side * 2, ah = h - top - bottom;
    var TW = rot ? table.W : table.L, TH = rot ? table.L : table.W;
    var s = Math.min(aw / (TW + rail * 2), ah / (TH + rail * 2));
    var pw = TW * s, ph = TH * s;
    this.s = s; this.rot = rot; this.rail = rail;
    this.ox = (w - pw) / 2; this.oy = top + (ah - ph) / 2;
    this.table = table; this.mode = mode; this.felt = felt; this.frame = frame;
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
    var FR = FRAMES[this.frame] || FRAMES['f-walnut'], M = METALS[FR.metal];
    this.drawFrame(c, FR, M);
    // cushions: one continuous rubber band around the bed, cut by the pockets
    var cush = R * 1.25;
    var cg = c.createLinearGradient(0, -cush, 0, W + cush);
    cg.addColorStop(0, shade(F[1], -0.12)); cg.addColorStop(0.5, shade(F[1], -0.3)); cg.addColorStop(1, shade(F[1], -0.42));
    c.fillStyle = cg;
    roundRect(c, -cush, -cush, L + cush * 2, W + cush * 2, R * 0.6); c.fill();
    // bed of the table
    var fg = c.createRadialGradient(L / 2, W / 2, W * 0.1, L / 2, W / 2, L * 0.65);
    fg.addColorStop(0, F[0]); fg.addColorStop(1, F[1]);
    c.fillStyle = fg; c.fillRect(0, 0, L, W);
    // soft shadow the cushion casts onto the bed
    c.save(); c.beginPath(); c.rect(0, 0, L, W); c.clip();
    c.shadowColor = 'rgba(0,0,0,0.45)'; c.shadowBlur = 6 * this.s * dpr / dpr; c.strokeStyle = '#000'; c.lineWidth = 2;
    c.strokeRect(-1, -1, L + 2, W + 2); c.restore();
    // diamonds
    var dm = rail * 0.55 + cush * 0.5;
    function sight(x, y) {
      c.fillStyle = 'rgba(0,0,0,0.35)'; diamond(c, x + 0.15, y + 0.2, R * 0.42);
      var sg = c.createLinearGradient(x - R * 0.3, y - R * 0.4, x + R * 0.3, y + R * 0.4);
      sg.addColorStop(0, '#ffffff'); sg.addColorStop(0.5, FR.inlay); sg.addColorStop(1, shade(FR.inlay, -0.35));
      c.fillStyle = sg; diamond(c, x, y, R * 0.38);
    }
    if (FR.glow) { c.save(); c.shadowColor = FR.glow; c.shadowBlur = 10; }
    for (var i = 1; i < 8; i++) {
      if (i === 4) continue;
      var x = L * i / 8;
      sight(x, -dm); sight(x, W + dm);
    }
    for (i = 1; i < 4; i++) { var y = W * i / 4; sight(-dm, y); sight(L + dm, y); }
    if (FR.glow) c.restore();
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
    c.fillStyle = lamp; c.fillRect(0, 0, L, W);
    // subtle brand in the cloth
    c.save(); c.globalAlpha = 0.07; c.fillStyle = '#fff';
    c.translate(L / 2, W / 2); if (this.rot) c.rotate(Math.PI / 2);
    c.font = 'bold ' + (W * 0.09) + 'px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('POCKET CLASH', 0, 0); c.restore();
    this.drawPockets(c, F, M);
  };

  /** Cushion nose highlight, pocket throats and holes (drawn last so nothing covers them). */
  Renderer.prototype.drawPockets = function (c, F, M) {
    var t = this.table, L = t.L, W = t.W, R = t.R, s = t.segs;
    c.strokeStyle = shade(F[0], 0.25); c.lineWidth = 0.3; c.globalAlpha = 0.8;
    s.slice(0, 6).forEach(function (sg) { c.beginPath(); c.moveTo(sg[0], sg[1]); c.lineTo(sg[2], sg[3]); c.stroke(); });
    c.globalAlpha = 1;
    // throats: the gap between each pair of jaws, shaded into the hole
    var pairs = [[6, 7], [8, 9], [10, 11], [12, 13], [14, 15], [16, 17]];
    c.save(); c.beginPath(); c.rect(-R * 6, -R * 6, L + R * 12, W + R * 12); c.clip();
    pairs.forEach(function (pr) {
      var a = s[pr[0]], b = s[pr[1]];
      var cx = (a[0] + a[2] + b[0] + b[2]) / 4, cy = (a[1] + a[3] + b[1] + b[3]) / 4;
      var tg = c.createRadialGradient(cx, cy, 0, cx, cy, R * 3);
      tg.addColorStop(0, '#050505'); tg.addColorStop(0.7, '#0d0d0d'); tg.addColorStop(1, shade(F[1], -0.55));
      c.fillStyle = tg;
      c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(a[2], a[3]); c.lineTo(b[2], b[3]); c.lineTo(b[0], b[1]); c.closePath(); c.fill();
      // jaw edges catch a little light
      c.strokeStyle = shade(F[0], 0.1); c.lineWidth = 0.25; c.globalAlpha = 0.6;
      c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(a[2], a[3]); c.moveTo(b[0], b[1]); c.lineTo(b[2], b[3]); c.stroke();
      c.globalAlpha = 1;
    });
    c.restore();
    t.pockets.forEach(function (p) {
      var pg = c.createRadialGradient(p.x - p.r * 0.2, p.y - p.r * 0.2, 0, p.x, p.y, p.r * 1.12);
      pg.addColorStop(0, '#000'); pg.addColorStop(0.8, '#030303'); pg.addColorStop(1, '#090909');
      c.fillStyle = pg; c.beginPath(); c.arc(p.x, p.y, p.r * 1.1, 0, Math.PI * 2); c.fill();
      // the metal lip shows only on the rail side, not across the mouth
      c.save(); c.beginPath(); c.rect(-R * 9, -R * 9, L + R * 18, W + R * 18);
      roundRect(c, -R * 1.25, -R * 1.25, L + R * 2.5, W + R * 2.5, R * 0.6); c.clip('evenodd');
      var lip = c.createLinearGradient(p.x - p.r, p.y - p.r, p.x + p.r, p.y + p.r);
      lip.addColorStop(0, M[0]); lip.addColorStop(0.5, M[2]); lip.addColorStop(1, M[1]);
      c.strokeStyle = lip; c.globalAlpha = 0.5; c.lineWidth = 0.4;
      c.beginPath(); c.arc(p.x, p.y, p.r * 1.14, 0, Math.PI * 2); c.stroke(); c.globalAlpha = 1;
      c.restore();
    });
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

  /** Polished rails with bevels, pinstripe inlay and metal corner caps. */
  Renderer.prototype.drawFrame = function (c, FR, M) {
    var t = this.table, L = t.L, W = t.W, R = t.R, rail = this.rail, rr = rail * 0.9;
    // drop shadow on the floor
    c.save();
    c.shadowColor = 'rgba(0,0,0,0.85)'; c.shadowBlur = 40; c.shadowOffsetY = 12;
    roundRect(c, -rail, -rail, L + rail * 2, W + rail * 2, rr);
    c.fillStyle = FR.wood[2]; c.fill();
    c.restore();
    if (FR.glow) {
      c.save(); c.shadowColor = FR.glow; c.shadowBlur = 26;
      c.strokeStyle = FR.glow; c.lineWidth = 0.6; roundRect(c, -rail, -rail, L + rail * 2, W + rail * 2, rr); c.stroke(); c.restore();
    }
    // body: lit from the lamp above the middle of the table
    var wood = c.createRadialGradient(L / 2, W / 2, W * 0.2, L / 2, W / 2, L * 0.75);
    wood.addColorStop(0, FR.wood[0]); wood.addColorStop(0.6, FR.wood[1]); wood.addColorStop(1, FR.wood[2]);
    roundRect(c, -rail, -rail, L + rail * 2, W + rail * 2, rr); c.fillStyle = wood; c.fill();
    c.save(); roundRect(c, -rail, -rail, L + rail * 2, W + rail * 2, rr); c.clip();
    // grain: long wavy strands that follow each rail
    if (FR.grain) {
      c.globalAlpha = FR.grain; c.lineWidth = 0.35;
      for (var g = 0; g < 70; g++) {
        var off = -rail + (g / 70) * (rail * 1.2), wob = Math.sin(g * 12.9898) * 1.4;
        c.strokeStyle = g % 3 ? '#000' : '#fff';
        c.beginPath(); c.moveTo(-rail, off); c.bezierCurveTo(L * 0.3, off + wob, L * 0.7, off - wob, L + rail, off); c.stroke();
        c.beginPath(); c.moveTo(-rail, W + rail - (off + rail)); c.bezierCurveTo(L * 0.3, W + rail - (off + rail) - wob, L * 0.7, W + rail - (off + rail) + wob, L + rail, W + rail - (off + rail)); c.stroke();
        c.beginPath(); c.moveTo(off, -rail); c.bezierCurveTo(off + wob, W * 0.3, off - wob, W * 0.7, off, W + rail); c.stroke();
        c.beginPath(); c.moveTo(L + rail - (off + rail), -rail); c.bezierCurveTo(L + rail - (off + rail) - wob, W * 0.3, L + rail - (off + rail) + wob, W * 0.7, L + rail - (off + rail), W + rail); c.stroke();
      }
      c.globalAlpha = 1;
    }
    // lacquer sheen: a soft highlight band along the top of every rail
    var sheen = c.createLinearGradient(0, -rail, 0, -rail * 0.2);
    sheen.addColorStop(0, 'rgba(255,255,255,' + (FR.lacquer ? 0.35 : 0.18) + ')'); sheen.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = sheen; c.fillRect(-rail, -rail, L + rail * 2, rail * 0.8);
    c.restore();
    // outer bevel (light top-left, dark bottom-right)
    var bev = c.createLinearGradient(-rail, -rail, L + rail, W + rail);
    bev.addColorStop(0, 'rgba(255,255,255,0.35)'); bev.addColorStop(0.5, 'rgba(255,255,255,0.05)'); bev.addColorStop(1, 'rgba(0,0,0,0.5)');
    c.strokeStyle = bev; c.lineWidth = 0.7;
    roundRect(c, -rail + 0.35, -rail + 0.35, L + rail * 2 - 0.7, W + rail * 2 - 0.7, rr); c.stroke();
    // inner bevel where the rail meets the cushion
    var ib = R * 1.6;
    c.strokeStyle = 'rgba(0,0,0,0.55)'; c.lineWidth = 0.8;
    roundRect(c, -ib, -ib, L + ib * 2, W + ib * 2, R); c.stroke();
    // metal pinstripe inlay around the rail
    var pin = rail * 0.78;
    var pg = c.createLinearGradient(-pin, -pin, L + pin, W + pin);
    pg.addColorStop(0, M[0]); pg.addColorStop(0.3, M[1]); pg.addColorStop(0.6, M[2]); pg.addColorStop(1, M[1]);
    c.strokeStyle = pg; c.lineWidth = 0.32; c.globalAlpha = 0.85;
    roundRect(c, -pin, -pin, L + pin * 2, W + pin * 2, rr * 0.75); c.stroke(); c.globalAlpha = 1;
    // corner and side caps: polished metal plates around each pocket
    var self = this;
    t.pockets.forEach(function (p) {
      var cr = p.corner ? p.r * 1.95 : p.r * 1.7;
      c.save();
      roundRect(c, -rail, -rail, L + rail * 2, W + rail * 2, rr); c.clip();
      if (FR.glow) { c.shadowColor = FR.glow; c.shadowBlur = 12; }
      else { c.shadowColor = 'rgba(0,0,0,0.6)'; c.shadowBlur = 6; c.shadowOffsetY = 1.5; }
      var mg = c.createLinearGradient(p.x - cr, p.y - cr, p.x + cr * 0.7, p.y + cr);
      mg.addColorStop(0, M[0]); mg.addColorStop(0.35, M[1]); mg.addColorStop(0.7, M[2]); mg.addColorStop(1, M[3]);
      c.fillStyle = mg; c.beginPath(); c.arc(p.x, p.y, cr, 0, Math.PI * 2); c.fill();
      c.shadowColor = 'transparent';
      // engraved ring and a bright rim highlight
      c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 0.3;
      c.beginPath(); c.arc(p.x, p.y, cr * 0.82, 0, Math.PI * 2); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 0.25;
      c.beginPath(); c.arc(p.x, p.y, cr - 0.2, Math.PI * 1.05, Math.PI * 1.6); c.stroke();
      c.restore();
    });
    void self;
  };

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
      var p = a.pred, hard = a.guideMode === 'hard';
      function glowLine(pts, col, w, dash) {
        if (!pts || pts.length < 2) return;
        c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
        if (dash) c.setLineDash(dash);
        c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = w * 2.4;
        c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (var k = 1; k < pts.length; k++) c.lineTo(pts[k][0], pts[k][1]); c.stroke();
        c.strokeStyle = col; c.lineWidth = w;
        c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (k = 1; k < pts.length; k++) c.lineTo(pts[k][0], pts[k][1]); c.stroke();
        c.restore();
      }
      function arrow(pts, col) {
        if (!pts || pts.length < 2) return;
        var e = pts[pts.length - 1], q = pts[Math.max(0, pts.length - 3)], ax = e[0] - q[0], ay = e[1] - q[1], al = Math.sqrt(ax * ax + ay * ay);
        if (al < 1e-6) return;
        ax /= al; ay /= al;
        c.fillStyle = col; c.beginPath();
        c.moveTo(e[0] + ax * R * 0.6, e[1] + ay * R * 0.6);
        c.lineTo(e[0] - ay * R * 0.45, e[1] + ax * R * 0.45); c.lineTo(e[0] + ay * R * 0.45, e[1] - ax * R * 0.45); c.closePath(); c.fill();
      }
      // 1) aim line from the cue ball to the ghost ball
      glowLine([[x0 + dx * R, y0 + dy * R], [p.x, p.y]], 'rgba(255,255,255,0.92)', 0.34);
      // ghost ball
      c.beginPath(); c.arc(p.x, p.y, R, 0, Math.PI * 2);
      c.fillStyle = p.bad ? 'rgba(255,80,80,0.18)' : 'rgba(255,255,255,0.12)'; c.fill();
      c.lineWidth = 0.32; c.strokeStyle = p.bad ? '#ff5d5d' : 'rgba(255,255,255,0.95)'; c.stroke();
      if (p.bad) { c.beginPath(); c.moveTo(p.x - R * 0.6, p.y - R * 0.6); c.lineTo(p.x + R * 0.6, p.y + R * 0.6); c.moveTo(p.x + R * 0.6, p.y - R * 0.6); c.lineTo(p.x - R * 0.6, p.y + R * 0.6); c.stroke(); }
      if (!hard && a.cuePath) {
        // 2) where the object ball goes (green when it drops)
        var potCol = a.potPocket >= 0 ? '#5dff8f' : '#ffe27a';
        if (a.obPath && !p.bad) { glowLine(a.obPath, potCol, 0.42); if (a.potPocket < 0) arrow(a.obPath, potCol); }
        if (a.potPocket >= 0 && !p.bad) {
          var pk = this.table.pockets[a.potPocket], pu = 0.5 + 0.5 * Math.sin(performance.now() / 150);
          c.strokeStyle = 'rgba(93,255,143,' + (0.5 + 0.4 * pu) + ')'; c.lineWidth = 0.6;
          c.beginPath(); c.arc(pk.x, pk.y, pk.r * (1.3 + 0.12 * pu), 0, Math.PI * 2); c.stroke();
        }
        // 3) the cue ball's real path after contact (spin included)
        glowLine(a.cuePath, 'rgba(140,215,255,0.9)', 0.3, [1.1, 0.8]);
        if (a.cuePath.length > 1) {
          var ce = a.cuePath[a.cuePath.length - 1];
          c.strokeStyle = 'rgba(140,215,255,0.7)'; c.lineWidth = 0.25;
          c.beginPath(); c.arc(ce[0], ce[1], R * 0.9, 0, Math.PI * 2); c.stroke();
        }
      } else if (!hard && p.hit) {
        var ob = p.hit, len = a.guideLen;
        glowLine([[ob.x, ob.y], [ob.x + p.nx * len * p.power, ob.y + p.ny * len * p.power]], 'rgba(255,255,255,0.8)', 0.36);
        glowLine([[p.x, p.y], [p.x + p.tx * len * 0.6 * p.tpower, p.y + p.ty * len * 0.6 * p.tpower]], 'rgba(160,220,255,0.7)', 0.3);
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

  window.PCRender = { Renderer: Renderer, FELTS: FELTS, CUES: CUES, FRAMES: FRAMES, METALS: METALS, ballColour: ballColour };
})();
