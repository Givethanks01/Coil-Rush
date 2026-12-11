/*
 * Pocket Clash — per-pixel 3D ball renderer.
 * Each ball has a real orientation matrix that rolls with the physics
 * (topspin, backspin and side spin are all visible), a texture with its
 * stripe and number, and lamp lighting with a specular highlight.
 */
(function () {
  'use strict';
  var TW = 256, TH = 128;
  var POOL = { 1: [242, 193, 46], 2: [31, 79, 196], 3: [216, 38, 43], 4: [91, 42, 134], 5: [240, 124, 26], 6: [19, 138, 70], 7: [125, 29, 29], 8: [17, 17, 17] };
  var SNK = { red: [200, 18, 26], yellow: [242, 210, 46], green: [19, 128, 62], brown: [107, 59, 29], blue: [29, 79, 208], pink: [242, 141, 179], black: [17, 17, 17] };
  var IVORY = [247, 244, 234];
  var LX = -0.42, LY = -0.55, LZ = 0.72;
  (function () { var l = Math.sqrt(LX * LX + LY * LY + LZ * LZ); LX /= l; LY /= l; LZ /= l; })();
  var HX = LX, HY = LY, HZ = LZ + 1;
  (function () { var l = Math.sqrt(HX * HX + HY * HY + HZ * HZ); HX /= l; HY /= l; HZ /= l; })();
  var texCache = {};

  function rgb(c) { return 'rgb(' + c[0] + ',' + c[1] + ',' + c[2] + ')'; }

  function texture(b) {
    var key = b.kind + ':' + (b.n || b.colour || '');
    if (texCache[key]) return texCache[key];
    var cv = document.createElement('canvas'); cv.width = TW; cv.height = TH;
    var c = cv.getContext('2d');
    var col = b.kind === 'cue' ? IVORY : b.kind === 'red' ? SNK.red : b.kind === 'colour' ? SNK[b.colour] : POOL[b.n > 8 ? b.n - 8 : b.n];
    if (b.kind === 'stripe') {
      c.fillStyle = rgb(IVORY); c.fillRect(0, 0, TW, TH);
      c.fillStyle = rgb(col); c.fillRect(0, TH * 0.31, TW, TH * 0.38);
    } else { c.fillStyle = rgb(col); c.fillRect(0, 0, TW, TH); }
    if (b.n) {
      [TW / 2, 0, TW].forEach(function (cx) {
        c.fillStyle = rgb(IVORY);
        c.beginPath(); c.ellipse(cx, TH / 2, TW * 0.068, TH * 0.13, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#151515';
        c.font = 'bold ' + Math.round(TH * 0.17) + 'px system-ui, Arial, sans-serif';
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(String(b.n), cx, TH / 2 + 1);
      });
    }
    if (b.kind === 'cue') {
      // red spots make spin visible
      c.fillStyle = '#d4262c';
      [[TW / 2, TH / 2], [0, TH / 2], [TW, TH / 2], [TW / 4, TH / 2], [TW * 0.75, TH / 2]].forEach(function (p) {
        c.beginPath(); c.ellipse(p[0], p[1], TW * 0.018, TH * 0.036, 0, 0, Math.PI * 2); c.fill();
      });
      c.fillRect(0, 0, TW, TH * 0.03); c.fillRect(0, TH * 0.97, TW, TH * 0.03);
    }
    var t = { data: c.getImageData(0, 0, TW, TH).data };
    texCache[key] = t;
    return t;
  }

  function Spheres() { this.o = {}; this.cache = {}; this.scratch = null; }

  Spheres.prototype.orient = function (b) {
    var o = this.o[b.id];
    if (!o) {
      // number facing the viewer, small random yaw
      var a = ((b.id * 2654435761) % 1000) / 1000 * 0.8 - 0.4, ca = Math.cos(a), sa = Math.sin(a);
      o = this.o[b.id] = {
        ex: [0, 0, 1],
        ey: [-ca, -sa, 0],
        ez: [sa, -ca, 0],
        ver: 0
      };
    }
    return o;
  };

  function rot(v, kx, ky, kz, c, s) {
    var d = (kx * v[0] + ky * v[1] + kz * v[2]) * (1 - c);
    var x = v[0] * c + (ky * v[2] - kz * v[1]) * s + kx * d;
    var y = v[1] * c + (kz * v[0] - kx * v[2]) * s + ky * d;
    var z = v[2] * c + (kx * v[1] - ky * v[0]) * s + kz * d;
    v[0] = x; v[1] = y; v[2] = z;
  }
  function norm(v) { var l = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1; v[0] /= l; v[1] /= l; v[2] /= l; }

  /** Advance a ball's orientation. Uses the physics spin when available. */
  Spheres.prototype.roll = function (b, dt, R) {
    var o = this.orient(b), sx, sy;
    if (b.sx !== undefined && (b.sx || b.sy)) { sx = b.sx * dt; sy = b.sy * dt; }
    else {
      var p = o.last || [b.x, b.y];
      sx = b.x - p[0]; sy = b.y - p[1];
      if (sx * sx + sy * sy > 400) sx = sy = 0; // teleported (respot / placement)
    }
    o.last = [b.x, b.y];
    var d = Math.sqrt(sx * sx + sy * sy);
    var changed = false;
    if (d > 1e-5) {
      var th = d / R, c = Math.cos(th), s = Math.sin(th), kx = -sy / d, ky = sx / d;
      rot(o.ex, kx, ky, 0, c, s); rot(o.ey, kx, ky, 0, c, s); rot(o.ez, kx, ky, 0, c, s);
      changed = true;
    }
    if (b.w) {
      var tw = b.w * dt / R, cw = Math.cos(tw), sw = Math.sin(tw);
      rot(o.ex, 0, 0, 1, cw, sw); rot(o.ey, 0, 0, 1, cw, sw); rot(o.ez, 0, 0, 1, cw, sw);
      changed = true;
    }
    if (changed) {
      o.ver++;
      if (o.ver % 30 === 0) { // re-orthonormalise
        norm(o.ex);
        var e = o.ex, f = o.ey, k = e[0] * f[0] + e[1] * f[1] + e[2] * f[2];
        f[0] -= e[0] * k; f[1] -= e[1] * k; f[2] -= e[2] * k; norm(f);
        o.ez = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
      }
    }
  };

  /** Draw a ball in device pixels at (px, py) with radius rd. */
  // Paint at most MAX_R device pixels of radius and scale up: the per-pixel
  // shader is the costliest part of a frame, and repaints per frame are capped.
  var MAX_R = 20;
  Spheres.prototype.beginFrame = function (budget) { this.budget = budget; };
  Spheres.prototype.draw = function (ctx, b, px, py, rd, rotView, alpha, dark) {
    var o = this.orient(b);
    var prd = Math.min(rd, MAX_R);
    var size = Math.ceil(prd * 2) + 2;
    var key = b.id;
    var ent = this.cache[key];
    var stamp = o.ver + '|' + size + '|' + rotView + '|' + (dark || 0).toFixed(2) + '|' + (prd % 1).toFixed(2);
    if (!ent || ent.stamp !== stamp) {
      var fresh = !ent || ent.size !== size;
      if (fresh || this.budget === undefined || this.budget > 0) {
        if (fresh) {
          var cv = document.createElement('canvas'); cv.width = cv.height = size;
          ent = this.cache[key] = { cv: cv, ctx: cv.getContext('2d'), size: size, img: null };
          ent.img = ent.ctx.createImageData(size, size);
        }
        this.paint(ent, b, o, prd, rotView, dark || 0);
        ent.stamp = stamp;
        if (this.budget !== undefined) this.budget--;
      }
    }
    var k = rd / prd, ds = size * k;
    ctx.globalAlpha = alpha;
    ctx.drawImage(ent.cv, px - ds / 2, py - ds / 2, ds, ds);
    ctx.globalAlpha = 1;
  };

  Spheres.prototype.paint = function (ent, b, o, rd, rotView, dark) {
    var tex = texture(b).data, img = ent.img, d = img.data, size = ent.size, c0 = size / 2;
    var ex = o.ex, ey = o.ey, ez = o.ez, inv = 1 / rd;
    var shade = 1 - dark;
    var TWO_PI = Math.PI * 2;
    for (var j = 0; j < size; j++) {
      var y = (j + 0.5 - c0) * inv;
      for (var i = 0; i < size; i++) {
        var x = (i + 0.5 - c0) * inv, d2 = x * x + y * y, idx = (j * size + i) * 4;
        var edge = (1 - Math.sqrt(d2)) * rd + 0.5;
        if (edge <= 0) { d[idx + 3] = 0; continue; }
        if (edge > 1) edge = 1;
        var z = d2 < 1 ? Math.sqrt(1 - d2) : 0;
        // screen normal -> world normal
        var wx, wy;
        if (rotView) { wx = -y; wy = x; } else { wx = x; wy = y; }
        var lx = ex[0] * wx + ex[1] * wy + ex[2] * z;
        var ly = ey[0] * wx + ey[1] * wy + ey[2] * z;
        var lz = ez[0] * wx + ez[1] * wy + ez[2] * z;
        var lon = Math.atan2(-ly, lx);
        var lat = Math.asin(lz < -1 ? -1 : lz > 1 ? 1 : lz);
        var u = ((lon / TWO_PI + 0.5) * TW) | 0, v = ((0.5 - lat / Math.PI) * TH) | 0;
        if (u >= TW) u = TW - 1; if (v >= TH) v = TH - 1; if (v < 0) v = 0;
        var t = (v * TW + u) * 4;
        var diff = x * LX + y * LY + z * LZ; if (diff < 0) diff = 0;
        var nh = x * HX + y * HY + z * HZ; if (nh < 0) nh = 0;
        var nh2 = nh * nh, nh4 = nh2 * nh2, nh8 = nh4 * nh4, nh16 = nh8 * nh8;
        var spec = nh16 * nh16 * nh8 * 0.95 + nh8 * 0.08;
        // soft reflected cloth light from below
        var bounce = y > 0 ? y * 0.08 : 0;
        var lit = (0.3 + 0.78 * diff) * shade;
        d[idx] = tex[t] * lit + 255 * spec * shade + 30 * bounce;
        d[idx + 1] = tex[t + 1] * lit + 255 * spec * shade + 90 * bounce;
        d[idx + 2] = tex[t + 2] * lit + 255 * spec * shade + 50 * bounce;
        d[idx + 3] = edge * 255;
      }
    }
    ent.ctx.putImageData(img, 0, 0);
  };

  Spheres.prototype.reset = function () { this.o = {}; this.cache = {}; };

  window.PCBalls = { Spheres: Spheres, texture: texture };
})();
