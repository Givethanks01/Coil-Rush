/*
 * Pocket Clash — computer opponent.
 * Geometric shot search + physics look-ahead with the real rules engine.
 * think() is a generator so the browser can spread the work across frames.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./physics.js'), require('./rules.js'));
  else root.PCAI = factory(root.PCPhysics, root.PCRules);
})(typeof self !== 'undefined' ? self : this, function (P, Rules) {
  'use strict';

  var LEVELS = {
    1: { name: 'Rookie', noise: 2.4, keep: 3, spins: [0], powerJit: 0.12, rating: 900 },
    2: { name: 'Hustler', noise: 1.0, keep: 6, spins: [0, 0.55, -0.55], powerJit: 0.06, rating: 1200 },
    3: { name: 'Master', noise: 0.32, keep: 10, spins: [0, 0.6, -0.6], powerJit: 0.025, rating: 1550 }
  };

  function segDist2(px, py, ax, ay, bx, by) {
    var ex = bx - ax, ey = by - ay, l2 = ex * ex + ey * ey;
    var u = l2 ? ((px - ax) * ex + (py - ay) * ey) / l2 : 0;
    u = u < 0 ? 0 : u > 1 ? 1 : u;
    var dx = px - (ax + ex * u), dy = py - (ay + ey * u);
    return dx * dx + dy * dy;
  }

  function clear(balls, ax, ay, bx, by, R, skip1, skip2) {
    var lim = (2 * R - 0.05) * (2 * R - 0.05);
    for (var i = 0; i < balls.length; i++) {
      var b = balls[i];
      if (!b.on || b.id === skip1 || b.id === skip2) continue;
      if (segDist2(b.x, b.y, ax, ay, bx, by) < lim) return false;
    }
    return true;
  }

  /** Potting candidates for a cue position. */
  function candidates(state, cue) {
    var t = Rules.tableOf(state), R = t.R, balls = state.balls, out = [];
    var legal = Rules.legalTargets(state);
    legal.forEach(function (tid) {
      var T = balls.filter(function (b) { return b.id === tid; })[0];
      t.mouths.forEach(function (M, k) {
        var ax = M.x - T.x, ay = M.y - T.y, al = Math.sqrt(ax * ax + ay * ay);
        if (al < 1) return;
        ax /= al; ay /= al;
        // side pockets don't accept very shallow approaches
        if (!t.pockets[k].corner && Math.abs(ay) < 0.55) return;
        var gx = T.x - ax * 2 * R, gy = T.y - ay * 2 * R;
        var vx = gx - cue.x, vy = gy - cue.y, vl = Math.sqrt(vx * vx + vy * vy);
        if (vl < 0.5) return;
        var cosCut = (vx * ax + vy * ay) / vl;
        if (cosCut < 0.18) return;
        if (!clear(balls, cue.x, cue.y, gx, gy, R, 0, tid)) return;
        if (!clear(balls, T.x, T.y, M.x, M.y, R, tid, 0)) return;
        var score = cosCut * cosCut / (1 + vl / 140 + al / 110);
        if (!t.pockets[k].corner) score *= 0.85;
        out.push({ target: tid, pocket: k, dx: vx / vl, dy: vy / vl, dist: vl + al, score: score, cue: cue });
      });
    });
    out.sort(function (a, b) { return b.score - a.score; });
    return out;
  }

  function bestScore(state) {
    if (state.over) return 0;
    var cue = state.balls[0];
    var c = candidates(state, cue);
    return c.length ? c[0].score : 0;
  }

  /** Cue-ball placements for ball-in-hand: straight-ish shots at each pot. */
  function placements(state) {
    var t = Rules.tableOf(state), R = t.R, out = [], legal = Rules.legalTargets(state);
    legal.forEach(function (tid) {
      var T = state.balls.filter(function (b) { return b.id === tid; })[0];
      t.mouths.forEach(function (M) {
        var ax = M.x - T.x, ay = M.y - T.y, al = Math.sqrt(ax * ax + ay * ay);
        if (al < 1) return;
        ax /= al; ay /= al;
        [16, 32].forEach(function (d) {
          [0, 0.25, -0.25].forEach(function (off) {
            var px = -ay, py = ax;
            var x = T.x - ax * (2 * R + d) + px * off * d, y = T.y - ay * (2 * R + d) + py * off * d;
            if (Rules.placeOK(state, x, y)) out.push({ x: x, y: y });
          });
        });
      });
    });
    out.push(Rules.defaultCue(state));
    return out;
  }

  function evaluate(res, me) {
    var s = res.state;
    if (s.over) return s.winner === me ? 10000 : -10000;
    var sc = 0;
    if (s.mode !== '8ball') sc += (s.players[me].score - s.players[1 - me].score) * 6;
    else {
      var p = s.players[me], o = s.players[1 - me];
      sc += (p.score - o.score) * 20;
    }
    if (s.turn === me) return sc + 200 + bestScore(s) * 120;
    if (s.foul) return sc - 260 - (s.inHand ? 60 : 0);
    // turn passes: prefer leaving the opponent nothing (safety)
    return sc - 40 - bestScore(s) * 160;
  }

  function gauss(rnd) {
    var u = 1 - rnd(), v = rnd();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  /**
   * Generator: yields while thinking, returns the chosen shot.
   * @param rnd optional RNG (Math.random by default)
   */
  function* think(state, level, rnd) {
    rnd = rnd || Math.random;
    var L = LEVELS[level] || LEVELS[2], me = state.turn;
    var cues = state.inHand ? placements(state) : [{ x: state.balls[0].x, y: state.balls[0].y }];
    var pool = [];
    cues.forEach(function (c) {
      candidates(state, c).slice(0, 4).forEach(function (cd) { pool.push(cd); });
    });
    pool.sort(function (a, b) { return b.score - a.score; });
    // de-duplicate similar shots
    var picked = [];
    for (var i = 0; i < pool.length && picked.length < L.keep; i++) {
      var p = pool[i];
      if (!picked.some(function (q) { return q.target === p.target && q.pocket === p.pocket; })) picked.push(p);
    }
    var trials = [];
    picked.forEach(function (cd) {
      var base = Math.min(0.92, Math.max(0.2, 0.17 + cd.dist / 420));
      [base * 0.8, base, Math.min(1, base * 1.3)].forEach(function (pw) {
        L.spins.forEach(function (sp) {
          trials.push({ dx: cd.dx, dy: cd.dy, power: pw, spinX: 0, spinY: sp, cue: state.inHand ? cd.cue : undefined, called: cd.pocket });
        });
      });
    });
    // safeties / fallbacks: hit each legal ball full and thin
    if (trials.length < 6) {
      var t = Rules.tableOf(state);
      var cue = cues[0];
      Rules.legalTargets(state).slice(0, 6).forEach(function (tid) {
        var T = state.balls.filter(function (b) { return b.id === tid; })[0];
        var vx = T.x - cue.x, vy = T.y - cue.y, vl = Math.sqrt(vx * vx + vy * vy);
        if (vl < 1) return;
        [0, 1.2, -1.2].forEach(function (off) {
          var px = -vy / vl, py = vx / vl;
          var ax = T.x + px * off * t.R - cue.x, ay = T.y + py * off * t.R - cue.y, l = Math.sqrt(ax * ax + ay * ay);
          [0.3, 0.55].forEach(function (pw) {
            trials.push({ dx: ax / l, dy: ay / l, power: pw, spinX: 0, spinY: 0, cue: state.inHand ? cue : undefined });
          });
        });
      });
    }
    if (!trials.length) {
      var a = rnd() * Math.PI * 2;
      return { dx: Math.cos(a), dy: Math.sin(a), power: 0.5, spinX: 0, spinY: 0, cue: state.inHand ? cues[0] : undefined };
    }
    var best = null, bestV = -1e9;
    for (var k = 0; k < trials.length; k++) {
      var tr = trials[k];
      var res = Rules.playShot(state, tr);
      if (res) {
        var v = evaluate(res, me);
        // rookies don't plan position
        if (level === 1) v = res.state.turn === me ? 200 : res.state.foul ? -260 : 0;
        if (v > bestV) { bestV = v; best = tr; }
      }
      yield k / trials.length;
    }
    best = best || trials[0];
    // human-like error
    var ang = gauss(rnd) * L.noise * Math.PI / 180;
    var c = Math.cos(ang), s = Math.sin(ang);
    var shot = {
      dx: best.dx * c - best.dy * s, dy: best.dx * s + best.dy * c,
      power: Math.max(0.05, Math.min(1, best.power * (1 + gauss(rnd) * L.powerJit))),
      spinX: best.spinX, spinY: best.spinY, cue: best.cue, called: best.called
    };
    if (Rules.needsCall(state) && shot.called === undefined) shot.called = 0;
    return shot;
  }

  function thinkSync(state, level, rnd) {
    var g = think(state, level, rnd), r;
    do { r = g.next(); } while (!r.done);
    return r.value;
  }

  return { LEVELS: LEVELS, think: think, thinkSync: thinkSync, candidates: candidates };
});
