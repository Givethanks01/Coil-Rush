/*
 * Pocket Clash — deterministic billiards physics.
 * Shared by the browser client and the authoritative Node server.
 *
 * Units: centimetres and seconds. Screen-style axes (x right, y down).
 * Determinism: the simulation uses only + - * / and Math.sqrt (all exactly
 * rounded in IEEE-754), a fixed timestep and a fixed iteration order, so the
 * same input produces the same output in every modern JS engine. No trig is
 * used inside the simulation; shot directions arrive as unit vectors.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PCPhysics = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var G = 981;            // cm/s^2
  var DT = 1 / 800;       // fixed physics step
  var MAX_SIM_TIME = 40;  // safety cap (s)

  // ---- Tables ----------------------------------------------------------
  function makeTable(o) {
    var L = o.L, W = o.W, R = o.R, c = o.corner, m = o.side;
    var d = R * 2.4;              // jaw depth
    var e = d * 0.22;             // side-pocket jaw taper
    var segs = [];
    function S(x1, y1, x2, y2) { segs.push([x1, y1, x2, y2]); }
    // Rails (cushion noses)
    S(c, 0, L / 2 - m, 0); S(L / 2 + m, 0, L - c, 0);
    S(c, W, L / 2 - m, W); S(L / 2 + m, W, L - c, W);
    S(0, c, 0, W - c); S(L, c, L, W - c);
    // Corner jaws (parallel 45-degree throats)
    S(c, 0, c - d, -d); S(0, c, -d, c - d);
    S(L - c, 0, L - c + d, -d); S(L, c, L + d, c - d);
    S(c, W, c - d, W + d); S(0, W - c, -d, W - c + d);
    S(L - c, W, L - c + d, W + d); S(L, W - c, L + d, W - c + d);
    // Side jaws (slightly narrowing)
    S(L / 2 - m, 0, L / 2 - m + e, -d); S(L / 2 + m, 0, L / 2 + m - e, -d);
    S(L / 2 - m, W, L / 2 - m + e, W + d); S(L / 2 + m, W, L / 2 + m - e, W + d);
    var cr = R * 2.05, sr = R * 1.95, co = R * 0.85, so = R * 1.35;
    var pockets = [
      { x: -co, y: -co, r: cr, corner: true },
      { x: L / 2, y: -so, r: sr, corner: false },
      { x: L + co, y: -co, r: cr, corner: true },
      { x: -co, y: W + co, r: cr, corner: true },
      { x: L / 2, y: W + so, r: sr, corner: false },
      { x: L + co, y: W + co, r: cr, corner: true }
    ];
    // Aim targets: the middle of each pocket mouth (used by AI and guides)
    var mouths = [
      { x: c * 0.38, y: c * 0.38 }, { x: L / 2, y: -R * 0.2 }, { x: L - c * 0.38, y: c * 0.38 },
      { x: c * 0.38, y: W - c * 0.38 }, { x: L / 2, y: W + R * 0.2 }, { x: L - c * 0.38, y: W - c * 0.38 }
    ];
    return {
      name: o.name, L: L, W: W, R: R, segs: segs, pockets: pockets, mouths: mouths,
      eBall: o.eBall, eRail: o.eRail, muSlide: o.muSlide, muRoll: o.muRoll,
      maxSpeed: o.maxSpeed, spinDecay: o.spinDecay, drag: o.drag || 0
    };
  }

  var TABLES = {
    // 8 ft-class pool table, generous "online" pockets
    pool: makeTable({
      name: 'pool', L: 224, W: 112, R: 2.858, corner: 8.9, side: 6.9,
      eBall: 0.95, eRail: 0.74, muSlide: 0.13, muRoll: 0.022, drag: 0.4,
      maxSpeed: 640, spinDecay: 55
    }),
    // 12 ft snooker table, tight pockets
    snooker: makeTable({
      name: 'snooker', L: 356.9, W: 177.8, R: 2.625, corner: 6.6, side: 5.9,
      eBall: 0.95, eRail: 0.76, muSlide: 0.13, muRoll: 0.018, drag: 0.3,
      maxSpeed: 760, spinDecay: 50
    })
  };

  // ---- Seeded RNG (for racks) ----------------------------------------
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function ball(id, x, y, kind, extra) {
    var b = { id: id, x: x, y: y, vx: 0, vy: 0, sx: 0, sy: 0, w: 0, on: true, kind: kind };
    if (extra) for (var k in extra) b[k] = extra[k];
    return b;
  }

  // ---- Simulation ------------------------------------------------------
  function Sim(table, balls) {
    this.t = table;
    this.balls = balls;
    this.time = 0;
    this.events = [];
    this.firstHit = null;     // id of first ball the cue ball touched
    this.done = false;
  }

  Sim.prototype.strike = function (shot) {
    var cue = this.balls[0], t = this.t;
    var p = shot.power < 0 ? 0 : shot.power > 1 ? 1 : shot.power;
    var v0 = 30 + p * p * (t.maxSpeed - 30) * 0.55 + p * (t.maxSpeed - 30) * 0.45;
    var dx = shot.dx, dy = shot.dy;
    var sY = clamp(shot.spinY || 0, -1, 1), sX = clamp(shot.spinX || 0, -1, 1);
    cue.vx = dx * v0; cue.vy = dy * v0;
    // vertical spin: surface speed of rotation (natural roll at sY ~= 0.8)
    var roll = 1.7 * v0 * sY;
    cue.sx = dx * roll; cue.sy = dy * roll;
    // side spin about the vertical axis (sign from cross(rightPerp, dir) = -1)
    cue.w = -sX * v0 * 0.9;
    this.events.push({ t: 0, type: 'cue', speed: v0 });
  };

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  Sim.prototype.moving = function () {
    var bs = this.balls;
    for (var i = 0; i < bs.length; i++) {
      var b = bs[i];
      if (b.on && (b.vx !== 0 || b.vy !== 0 || b.sx !== 0 || b.sy !== 0)) return true;
    }
    return false;
  };

  Sim.prototype.step = function () {
    var t = this.t, bs = this.balls, n = bs.length, R = t.R, dt = DT;
    var fS = t.muSlide * G * dt, fR = t.muRoll * G * dt;
    var i, j, b;
    // 1) cloth friction + integrate
    for (i = 0; i < n; i++) {
      b = bs[i];
      if (!b.on) continue;
      if (b.vx === 0 && b.vy === 0 && b.sx === 0 && b.sy === 0) {
        if (b.w !== 0) b.w = decay(b.w, t.spinDecay * dt);
        continue;
      }
      var slx = b.vx - b.sx, sly = b.vy - b.sy;
      var sl = Math.sqrt(slx * slx + sly * sly);
      if (sl > 1e-6) {
        if (sl <= 3.5 * fS) {
          // reaches natural roll within this step
          b.vx -= slx / 3.5; b.vy -= sly / 3.5;
          b.sx = b.vx; b.sy = b.vy;
        } else {
          var ux = slx / sl, uy = sly / sl;
          b.vx -= ux * fS; b.vy -= uy * fS;
          b.sx += ux * fS * 2.5; b.sy += uy * fS * 2.5;
        }
      } else {
        // rolling resistance plus a speed-proportional cloth drag, so balls
        // settle in a few seconds instead of circling the table
        var sp = Math.sqrt(b.vx * b.vx + b.vy * b.vy), fD = fR + t.drag * sp * dt;
        if (sp <= fD) { b.vx = 0; b.vy = 0; b.sx = 0; b.sy = 0; }
        else {
          var k = (sp - fD) / sp;
          b.vx *= k; b.vy *= k; b.sx = b.vx; b.sy = b.vy;
        }
      }
      if (b.w !== 0) b.w = decay(b.w, t.spinDecay * dt);
      b.x += b.vx * dt; b.y += b.vy * dt;
    }
    // 2) ball-ball collisions
    var D = 2 * R, D2 = D * D;
    for (i = 0; i < n; i++) {
      var a = bs[i];
      if (!a.on) continue;
      for (j = i + 1; j < n; j++) {
        b = bs[j];
        if (!b.on) continue;
        var dx = b.x - a.x, dy = b.y - a.y;
        var d2 = dx * dx + dy * dy;
        if (d2 >= D2 || d2 === 0) continue;
        var d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
        var rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
        // separate overlap
        var push = (D - d) / 2;
        a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
        if (rel <= 0) continue;
        var imp = rel * (1 + t.eBall) / 2;
        a.vx -= nx * imp; a.vy -= ny * imp;
        b.vx += nx * imp; b.vy += ny * imp;
        // slight collision-induced throw on the object ball from side spin
        if (a.w !== 0 && a.id === 0) {
          var th = clamp(a.w * 0.012, -imp * 0.06, imp * 0.06);
          b.vx += -ny * th; b.vy += nx * th;
        }
        if (this.firstHit === null && (a.id === 0 || b.id === 0)) this.firstHit = a.id === 0 ? b.id : a.id;
        this.events.push({ t: this.time, type: 'hit', a: a.id, b: b.id, speed: rel });
      }
    }
    // 3) cushions and pockets
    var segs = t.segs, L = t.L, W = t.W;
    for (i = 0; i < n; i++) {
      b = bs[i];
      if (!b.on || (b.vx === 0 && b.vy === 0)) continue;
      // potted?
      if (b.x < -R || b.x > L + R || b.y < -R || b.y > W + R) {
        this.pot(b);
        continue;
      }
      // only near the edges can a cushion be touched
      if (b.x > R * 1.5 && b.x < L - R * 1.5 && b.y > R * 1.5 && b.y < W - R * 1.5) continue;
      for (j = 0; j < segs.length; j++) {
        var s = segs[j];
        var ex = s[2] - s[0], ey = s[3] - s[1];
        var px = b.x - s[0], py = b.y - s[1];
        var u = (px * ex + py * ey) / (ex * ex + ey * ey);
        u = u < 0 ? 0 : u > 1 ? 1 : u;
        var cx = s[0] + ex * u, cy = s[1] + ey * u;
        var ddx = b.x - cx, ddy = b.y - cy;
        var dd2 = ddx * ddx + ddy * ddy;
        if (dd2 >= R * R || dd2 === 0) continue;
        var dist = Math.sqrt(dd2), cnx = ddx / dist, cny = ddy / dist;
        b.x += cnx * (R - dist); b.y += cny * (R - dist);
        var vn = b.vx * cnx + b.vy * cny;
        if (vn >= 0) continue;
        var e = t.eRail;
        b.vx -= (1 + e) * vn * cnx; b.vy -= (1 + e) * vn * cny;
        // vertical spin mostly absorbed by the cushion
        var sn = b.sx * cnx + b.sy * cny;
        b.sx -= sn * cnx * 1.8; b.sy -= sn * cny * 1.8;
        // side spin ("english") changes the rebound angle
        if (b.w !== 0) {
          var lim = -vn * (1 + e) * 0.32;
          var dv = clamp(b.w * 0.42, -lim, lim);
          b.vx += -cny * dv; b.vy += cnx * dv;
          b.w *= 0.55;
        }
        this.events.push({ t: this.time, type: 'rail', a: b.id, speed: -vn, seg: j });
      }
    }
    this.time += dt;
  };

  function decay(w, k) { return w > 0 ? (w > k ? w - k : 0) : (w < -k ? w + k : 0); }

  Sim.prototype.pot = function (b) {
    var ps = this.t.pockets, best = 0, bd = 1e18;
    for (var k = 0; k < ps.length; k++) {
      var dx = ps[k].x - b.x, dy = ps[k].y - b.y, dd = dx * dx + dy * dy;
      if (dd < bd) { bd = dd; best = k; }
    }
    b.on = false; b.vx = b.vy = b.sx = b.sy = b.w = 0;
    b.x = ps[best].x; b.y = ps[best].y;
    this.events.push({ t: this.time, type: 'pot', a: b.id, pocket: best });
  };

  /** Advance up to `seconds` of simulated time. Returns true while balls move. */
  Sim.prototype.advance = function (seconds) {
    var steps = Math.round(seconds / DT);
    for (var s = 0; s < steps; s++) {
      if (!this.moving() || this.time > MAX_SIM_TIME) { this.finish(); return false; }
      this.step();
    }
    if (!this.moving() || this.time > MAX_SIM_TIME) { this.finish(); return false; }
    return true;
  };

  Sim.prototype.finish = function () {
    if (this.done) return;
    this.done = true;
    var t = this.t;
    for (var i = 0; i < this.balls.length; i++) {
      var b = this.balls[i];
      // a ball that dies in the jaws, past the cushion nose, drops
      if (b.on && (b.x < 0 || b.y < 0 || b.x > t.L || b.y > t.W)) this.pot(b);
      b.vx = b.vy = b.sx = b.sy = b.w = 0;
    }
  };

  Sim.prototype.runToEnd = function () {
    while (this.moving() && this.time <= MAX_SIM_TIME) this.step();
    this.finish();
  };

  /** Result summary used by the rules engine. */
  Sim.prototype.summary = function () {
    var potted = [], railAfterHit = false, cueRails = 0, ev = this.events, hitSeen = false;
    var ballsToRail = {};
    for (var i = 0; i < ev.length; i++) {
      var e = ev[i];
      if (e.type === 'hit' && (e.a === 0 || e.b === 0)) hitSeen = true;
      if (e.type === 'rail') {
        if (hitSeen) railAfterHit = true;
        if (e.a === 0) cueRails++;
        ballsToRail[e.a] = true;
      }
      if (e.type === 'pot') potted.push({ id: e.a, pocket: e.pocket });
    }
    var railBalls = 0;
    for (var k in ballsToRail) if (k !== '0') railBalls++;
    return {
      firstHit: this.firstHit, potted: potted, railAfterHit: railAfterHit,
      railBalls: railBalls, cueRails: cueRails, time: this.time
    };
  };

  function cloneBalls(bs) {
    var out = new Array(bs.length);
    for (var i = 0; i < bs.length; i++) {
      var b = bs[i], c = {};
      for (var k in b) c[k] = b[k];
      out[i] = c;
    }
    return out;
  }

  /** Validate & normalise a shot coming from an untrusted source. */
  function sanitizeShot(s) {
    if (!s || typeof s !== 'object') return null;
    var dx = +s.dx, dy = +s.dy, p = +s.power;
    if (!isFinite(dx) || !isFinite(dy) || !isFinite(p)) return null;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len < 1e-6) return null;
    var out = {
      dx: dx / len, dy: dy / len, power: clamp(p, 0, 1),
      spinX: clamp(+s.spinX || 0, -1, 1), spinY: clamp(+s.spinY || 0, -1, 1)
    };
    // spin offset may not exceed the ball's striking circle
    var r = Math.sqrt(out.spinX * out.spinX + out.spinY * out.spinY);
    if (r > 1) { out.spinX /= r; out.spinY /= r; }
    if (s.cue && isFinite(+s.cue.x) && isFinite(+s.cue.y)) out.cue = { x: +s.cue.x, y: +s.cue.y };
    if (s.called !== undefined && s.called !== null && (s.called | 0) >= 0 && (s.called | 0) < 6) out.called = s.called | 0;
    return out;
  }

  /** Quantise a shot so both peers and the server start from identical numbers. */
  function quantizeShot(s) {
    function q(v, k) { return Math.round(v * k) / k; }
    var out = {
      dx: q(s.dx, 1e9), dy: q(s.dy, 1e9), power: q(s.power, 1e4),
      spinX: q(s.spinX, 1e3), spinY: q(s.spinY, 1e3)
    };
    if (s.cue) out.cue = { x: q(s.cue.x, 1e4), y: q(s.cue.y, 1e4) };
    if (s.called !== undefined) out.called = s.called;
    return out;
  }

  return {
    G: G, DT: DT, TABLES: TABLES, Sim: Sim, rng: rng, ball: ball,
    cloneBalls: cloneBalls, sanitizeShot: sanitizeShot, quantizeShot: quantizeShot, clamp: clamp
  };
});
