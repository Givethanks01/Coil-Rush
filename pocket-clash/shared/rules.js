/*
 * Pocket Clash — rules engine for 8-Ball, Snooker (6-red) and Fusion.
 * Pure functions over a JSON-serialisable game state, shared by client and server.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./physics.js'));
  else root.PCRules = factory(root.PCPhysics);
})(typeof self !== 'undefined' ? self : this, function (P) {
  'use strict';

  var MODES = {
    '8ball': { label: '8-Ball', table: 'pool', clock: 30 },
    snooker: { label: 'Snooker · 6 Reds', table: 'snooker', clock: 40 },
    fusion: { label: 'Fusion', table: 'pool', clock: 25 }
  };

  var COLOURS = [
    { name: 'yellow', val: 2 }, { name: 'green', val: 3 }, { name: 'brown', val: 4 },
    { name: 'blue', val: 5 }, { name: 'pink', val: 6 }, { name: 'black', val: 7 }
  ];

  function tableOf(state) { return P.TABLES[MODES[state.mode].table]; }

  // ---- Layouts ------------------------------------------------------------
  function spots(mode) {
    var t = P.TABLES[MODES[mode].table], L = t.L, W = t.W, R = t.R;
    if (mode === 'snooker') {
      var bx = 73.7, dr = 29.2;
      return {
        baulkX: bx, dR: dr,
        yellow: { x: bx, y: W / 2 + dr }, green: { x: bx, y: W / 2 - dr }, brown: { x: bx, y: W / 2 },
        blue: { x: L / 2, y: W / 2 }, pink: { x: L * 0.75, y: W / 2 }, black: { x: L - 32.4, y: W / 2 }
      };
    }
    return {
      baulkX: L / 4, dR: 14,
      yellow: { x: L / 4, y: W / 2 + 14 }, green: { x: L / 4, y: W / 2 - 14 }, brown: { x: L / 4, y: W / 2 },
      blue: { x: L / 2, y: W / 2 }, pink: { x: L * 0.69, y: W / 2 }, black: { x: L - 19 - R, y: W / 2 }
    };
  }

  function triangle(apexX, cy, R, rows) {
    var out = [], g = 0.012, dx = (2 * R + g) * 0.8660254037844386, dy = 2 * R + g;
    for (var r = 0; r < rows; r++)
      for (var j = 0; j <= r; j++) out.push({ x: apexX + r * dx, y: cy + (j - r / 2) * dy });
    return out;
  }

  function rackEightBall(seed) {
    var t = P.TABLES.pool, R = t.R, rnd = P.rng(seed);
    var pos = triangle(t.L * 0.75, t.W / 2, R, 5);
    var others = [2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15];
    for (var i = others.length - 1; i > 0; i--) {
      var k = Math.floor(rnd() * (i + 1)), tmp = others[i]; others[i] = others[k]; others[k] = tmp;
    }
    var slots = new Array(15);
    slots[0] = 1; slots[4] = 8;
    // back corners: one solid, one stripe
    var sIdx = others.findIndex(function (n) { return n < 8; });
    var solid = others.splice(sIdx, 1)[0];
    var tIdx = others.findIndex(function (n) { return n > 8; });
    var stripe = others.splice(tIdx, 1)[0];
    if (rnd() < 0.5) { slots[10] = solid; slots[14] = stripe; } else { slots[10] = stripe; slots[14] = solid; }
    for (var s = 0; s < 15; s++) if (slots[s] === undefined) slots[s] = others.shift();
    var balls = [P.ball(0, t.L * 0.22, t.W / 2, 'cue')];
    var byNum = {};
    for (s = 0; s < 15; s++) byNum[slots[s]] = pos[s];
    for (var n = 1; n <= 15; n++) {
      var kind = n < 8 ? 'solid' : n === 8 ? 'eight' : 'stripe';
      balls.push(P.ball(n, byNum[n].x, byNum[n].y, kind, { n: n }));
    }
    return balls;
  }

  function rackSnooker(mode) {
    var t = tableOf({ mode: mode }), R = t.R, sp = spots(mode), W = t.W;
    var reds = mode === 'snooker' ? 3 : 4; // rows -> 6 or 10 reds
    var balls = [];
    if (mode === 'snooker') balls.push(P.ball(0, sp.baulkX - 12, W / 2 + 10, 'cue'));
    else balls.push(P.ball(0, t.L * 0.2, W / 2 + 6, 'cue'));
    var id = 1;
    triangle(sp.pink.x + 2 * R + 0.15, W / 2, R, reds).forEach(function (p) {
      balls.push(P.ball(id++, p.x, p.y, 'red', { val: 1 }));
    });
    COLOURS.forEach(function (c) {
      balls.push(P.ball(id++, sp[c.name].x, sp[c.name].y, 'colour', { val: c.val, colour: c.name }));
    });
    return balls;
  }

  function newGame(mode, seed, names) {
    if (!MODES[mode]) mode = '8ball';
    seed = (seed >>> 0) || 1;
    var balls = mode === '8ball' ? rackEightBall(seed) : rackSnooker(mode);
    var st = {
      v: 1, mode: mode, seed: seed, balls: strip(balls), turn: (seed >>> 3) % 2, shotNo: 0,
      players: [
        { name: (names && names[0]) || 'Player 1', group: null, score: 0 },
        { name: (names && names[1]) || 'Player 2', group: null, score: 0 }
      ],
      inHand: mode === 'snooker' ? 'D' : 'kitchen', isBreak: true,
      on: mode === '8ball' ? null : 'red', brk: 0, best: [0, 0],
      foul: null, msg: '', over: false, winner: null, reason: ''
    };
    st.msg = st.players[st.turn].name + ' to break';
    return st;
  }

  function strip(balls) {
    return balls.map(function (b) {
      var o = { id: b.id, x: b.x, y: b.y, on: b.on, kind: b.kind };
      if (b.n !== undefined) o.n = b.n;
      if (b.val !== undefined) o.val = b.val;
      if (b.colour !== undefined) o.colour = b.colour;
      return o;
    });
  }

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  // ---- Helpers ------------------------------------------------------------
  function byId(balls, id) { for (var i = 0; i < balls.length; i++) if (balls[i].id === id) return balls[i]; return null; }

  function groupOf(b) { return b.kind === 'solid' ? 'solids' : b.kind === 'stripe' ? 'stripes' : b.kind; }

  function onEight(state, p) {
    var g = state.players[p].group;
    if (!g) return false;
    return !state.balls.some(function (b) { return b.on && groupOf(b) === g; });
  }

  function remainingColours(balls) {
    return COLOURS.filter(function (c) {
      return balls.some(function (b) { return b.on && b.colour === c.name; });
    });
  }

  function redsLeft(balls) { return balls.filter(function (b) { return b.on && b.kind === 'red'; }).length; }

  /** Ids the shooter may legally strike first (used by AI, aim highlights). */
  function legalTargets(state) {
    var bs = state.balls.filter(function (b) { return b.on && b.id !== 0; });
    if (state.mode === '8ball') {
      var p = state.players[state.turn];
      if (!p.group) return bs.filter(function (b) { return b.kind !== 'eight'; }).map(id);
      if (onEight(state, state.turn)) return bs.filter(function (b) { return b.kind === 'eight'; }).map(id);
      return bs.filter(function (b) { return groupOf(b) === p.group; }).map(id);
    }
    if (state.on === 'red') return bs.filter(function (b) { return b.kind === 'red'; }).map(id);
    if (state.on === 'colour') return bs.filter(function (b) { return b.kind === 'colour'; }).map(id);
    return bs.filter(function (b) { return b.colour === state.on; }).map(id);
  }
  function id(b) { return b.id; }

  function needsCall(state) {
    return state.mode === '8ball' && !state.isBreak && onEight(state, state.turn);
  }

  function isFree(balls, x, y, R, ignoreId) {
    for (var i = 0; i < balls.length; i++) {
      var b = balls[i];
      if (!b.on || b.id === ignoreId) continue;
      var dx = b.x - x, dy = b.y - y;
      if (dx * dx + dy * dy < (2 * R + 0.05) * (2 * R + 0.05)) return false;
    }
    return true;
  }

  function inZone(state, x, y) {
    var t = tableOf(state), R = t.R;
    if (x < R || x > t.L - R || y < R || y > t.W - R) return false;
    if (state.inHand === 'kitchen') return x <= t.L / 4;
    if (state.inHand === 'D') {
      var sp = spots(state.mode), dx = x - sp.baulkX, dy = y - t.W / 2;
      return x <= sp.baulkX && dx * dx + dy * dy <= sp.dR * sp.dR;
    }
    return true;
  }

  function placeOK(state, x, y) {
    if (!state.inHand) return false;
    return inZone(state, x, y) && isFree(state.balls, x, y, tableOf(state).R, 0);
  }

  function defaultCue(state) {
    var t = tableOf(state), sp = spots(state.mode);
    var cand = state.inHand === 'D' ? [sp.baulkX - 12, t.W / 2 + 10]
      : state.inHand === 'kitchen' ? [t.L * 0.2, t.W / 2] : [t.L * 0.25, t.W / 2];
    if (placeOK(state, cand[0], cand[1])) return { x: cand[0], y: cand[1] };
    for (var r = 3; r < t.L; r += 3)
      for (var a = 0; a < 16; a++) {
        var x = cand[0] + r * Math.cos(a * Math.PI / 8), y = cand[1] + r * Math.sin(a * Math.PI / 8);
        if (placeOK(state, x, y)) return { x: x, y: y };
      }
    return { x: cand[0], y: cand[1] };
  }

  /**
   * Build the physics balls for a shot. Returns null if the shot is illegal
   * (e.g. invalid ball-in-hand placement).
   */
  function prepare(state, shot) {
    if (state.over) return null;
    var balls = P.cloneBalls(state.balls).map(function (b) {
      b.vx = b.vy = b.sx = b.sy = b.w = 0; return b;
    });
    if (state.inHand) {
      var c = shot.cue || { x: balls[0].x, y: balls[0].y };
      if (!placeOK(state, c.x, c.y)) return null;
      balls[0].x = c.x; balls[0].y = c.y; balls[0].on = true;
    }
    if (!balls[0].on) return null;
    return balls;
  }

  function respot(balls, b, mode, R) {
    var sp = spots(mode), t = P.TABLES[MODES[mode].table];
    var order = [b.colour, 'black', 'pink', 'blue', 'brown', 'green', 'yellow'];
    for (var i = 0; i < order.length; i++) {
      var s = sp[order[i]];
      if (isFree(balls, s.x, s.y, R, b.id)) { b.x = s.x; b.y = s.y; b.on = true; return; }
    }
    var own = sp[b.colour];
    for (var x = own.x; x < t.L - R; x += 0.5)
      if (isFree(balls, x, own.y, R, b.id)) { b.x = x; b.y = own.y; b.on = true; return; }
    for (x = own.x; x > R; x -= 0.5)
      if (isFree(balls, x, own.y, R, b.id)) { b.x = x; b.y = own.y; b.on = true; return; }
  }

  // ---- Resolve a finished shot -------------------------------------------
  /**
   * @param state  state before the shot
   * @param shot   sanitized shot
   * @param sum    Sim.summary()
   * @param balls  final physics balls
   */
  function resolve(state, shot, sum, balls) {
    var s = clone(state);
    s.balls = strip(balls);
    s.shotNo++;
    s.foul = null;
    s.lastPots = sum.potted.map(function (p) { return p.id; });
    if (state.mode === '8ball') resolveEight(state, s, shot, sum);
    else resolveSnooker(state, s, shot, sum);
    s.isBreak = false;
    if (s.inHand && !s.over) {
      var c = defaultCue(s);
      var cb = byId(s.balls, 0);
      if (!cb.on || !placeOK(s, cb.x, cb.y)) { cb.x = c.x; cb.y = c.y; }
      cb.on = true;
    }
    return s;
  }

  function resolveEight(pre, s, shot, sum) {
    var me = pre.turn, opp = 1 - me, P0 = pre.players[me];
    var potted = sum.potted.map(function (p) { return byId(pre.balls, p.id); });
    var cueIn = potted.some(function (b) { return b.id === 0; });
    var eightPot = sum.potted.filter(function (p) { return p.id === 8; })[0];
    var objPots = potted.filter(function (b) { return b.id !== 0 && b.id !== 8; });
    var wasOnEight = onEight(pre, me);
    var first = sum.firstHit === null ? null : byId(pre.balls, sum.firstHit);
    var foul = null;
    if (cueIn) foul = 'Scratch — cue ball potted';
    else if (!first) foul = 'No ball hit';
    else if (!P0.group) { if (first.kind === 'eight' && !pre.isBreak) foul = 'Hit the 8-ball first'; }
    else if (wasOnEight) { if (first.kind !== 'eight') foul = 'Must hit the 8-ball first'; }
    else if (groupOf(first) !== P0.group) foul = 'Hit the wrong group first';
    if (!foul && !sum.potted.length && !sum.railAfterHit) foul = 'No rail after contact';
    var name = P0.name;

    if (eightPot) {
      if (pre.isBreak) {
        var e = byId(s.balls, 8), t = P.TABLES.pool;
        e.on = true; e.x = t.L * 0.75; e.y = t.W / 2;
        if (!isFree(s.balls, e.x, e.y, t.R, 8)) for (var x = e.x; x < t.L - t.R; x += 0.5) if (isFree(s.balls, x, e.y, t.R, 8)) { e.x = x; break; }
        s.msg = '8-ball on the break — re-spotted';
      } else {
        var calledOK = shot.called === undefined || shot.called === eightPot.pocket;
        s.over = true;
        if (wasOnEight && !foul && calledOK) {
          s.winner = me; s.reason = name + ' sinks the 8-ball!';
        } else {
          s.winner = opp;
          s.reason = !wasOnEight ? name + ' potted the 8-ball early' : foul ? name + ' fouled on the 8-ball' : name + ' potted the 8 in the wrong pocket';
        }
        s.msg = s.reason;
        s.inHand = null;
        return;
      }
    }

    var cont = false;
    if (!foul) {
      if (!P0.group && !pre.isBreak && objPots.length) {
        var g = groupOf(objPots[0]);
        s.players[me].group = g;
        s.players[opp].group = g === 'solids' ? 'stripes' : 'solids';
        s.msg = name + ' takes ' + g;
        cont = true;
      } else if (pre.isBreak) {
        cont = objPots.length > 0;
      } else if (P0.group) {
        cont = objPots.some(function (b) { return groupOf(b) === P0.group; });
      } else cont = objPots.length > 0;
    }
    // scores = balls of own group potted (for HUD)
    s.players.forEach(function (p) {
      p.score = p.group ? 7 - s.balls.filter(function (b) { return b.on && groupOf(b) === p.group; }).length : 0;
    });
    if (foul) {
      s.foul = foul; s.turn = opp; s.inHand = 'anywhere';
      s.msg = foul + ' · ' + s.players[opp].name + ' has ball in hand';
    } else if (cont) {
      s.inHand = null;
      if (!s.msg || s.msg.indexOf('takes') < 0) s.msg = name + ' continues';
    } else {
      s.turn = opp; s.inHand = null;
      if (!eightPot) s.msg = s.players[opp].name + "'s turn";
    }
    if (eightPot && pre.isBreak && foul) s.msg = '8 re-spotted · ' + s.msg;
  }

  function remainingPoints(s) {
    var reds = redsLeft(s.balls);
    if (reds > 0) return reds * 8 + 27 + (s.on === 'colour' ? 7 : 0);
    if (s.on === 'colour') return 7 + 27;
    return remainingColours(s.balls).reduce(function (a, c) { return a + c.val; }, 0);
  }

  function resolveSnooker(pre, s, shot, sum) {
    var me = pre.turn, opp = 1 - me, t = tableOf(pre), R = t.R;
    var fusion = pre.mode === 'fusion';
    var on = pre.on;
    var potted = sum.potted.map(function (p) { return byId(pre.balls, p.id); });
    var cueIn = potted.some(function (b) { return b.id === 0; });
    var objPots = potted.filter(function (b) { return b.id !== 0; });
    var first = sum.firstHit === null ? null : byId(pre.balls, sum.firstHit);
    var redsBefore = redsLeft(pre.balls);
    var foul = null, nominated = null;
    var onVal = on === 'red' ? 1 : on === 'colour' ? 0 : COLOURS.filter(function (c) { return c.name === on; })[0].val;

    if (cueIn) foul = 'In-off — cue ball potted';
    if (!first) foul = foul || 'Missed every ball';
    else if (on === 'red') {
      if (first.kind !== 'red') foul = foul || 'Must hit a red first';
      if (objPots.some(function (b) { return b.kind !== 'red'; })) foul = foul || 'Potted a colour while on a red';
    } else if (on === 'colour') {
      if (first.kind === 'red') foul = foul || 'Must hit a colour first';
      else nominated = first.colour;
      if (objPots.some(function (b) { return b.colour !== nominated; })) foul = foul || 'Potted the wrong ball';
    } else {
      if (first.colour !== on) foul = foul || 'Must hit the ' + on + ' first';
      if (objPots.some(function (b) { return b.colour !== on; })) foul = foul || 'Potted the wrong ball';
    }
    if (nominated) onVal = COLOURS.filter(function (c) { return c.name === nominated; })[0].val;

    // points
    var gained = 0;
    if (!foul) {
      if (on === 'red') gained = objPots.length;
      else gained = objPots.length ? objPots[0].val : 0;
      s.players[me].score += gained;
      s.brk = gained ? pre.brk + gained : 0;
      if (s.brk > s.best[me]) s.best[me] = s.brk;
    } else {
      var fv = Math.max(4, onVal, first ? first.val || 0 : 0);
      objPots.forEach(function (b) { fv = Math.max(fv, b.val); });
      s.players[opp].score += fv;
      s.brk = 0;
      foul += ' · +' + fv + ' to ' + s.players[opp].name;
    }

    // re-spot colours
    var inSequence = redsBefore === 0 && on !== 'colour';
    objPots.forEach(function (b) {
      if (b.kind !== 'colour') return;
      if (inSequence && !foul) return; // legally potted in order: stays down
      if (inSequence && foul && b.colour === 'black' && on === 'black') return; // frame ends below
      respot(s.balls, byId(s.balls, b.id), pre.mode, R);
    });

    var reds = redsLeft(s.balls);
    var cont = !foul && gained > 0;
    var lowest = function () { var r = remainingColours(s.balls); return r.length ? r[0].name : null; };

    // black-ball finish
    if (inSequence && on === 'black' && (foul || objPots.some(function (b) { return b.colour === 'black'; }))) {
      var a = s.players[0].score, b2 = s.players[1].score;
      if (a === b2) {
        respot(s.balls, s.balls.filter(function (b) { return b.colour === 'black'; })[0], pre.mode, R);
        s.on = 'black'; s.turn = opp; s.inHand = fusion ? 'anywhere' : 'D';
        s.msg = 'Scores level — re-spotted black!'; s.foul = foul;
        return;
      }
      s.over = true; s.winner = a > b2 ? 0 : 1; s.inHand = null;
      s.reason = s.players[s.winner].name + ' wins the frame ' + Math.max(a, b2) + '–' + Math.min(a, b2);
      s.msg = s.reason; s.foul = foul;
      return;
    }

    if (cont) {
      if (on === 'red') s.on = 'colour';
      else if (on === 'colour') s.on = reds > 0 ? 'red' : lowest();
      else s.on = lowest();
      s.inHand = null;
      s.msg = s.players[me].name + ' +' + gained + ' · break ' + s.brk;
      if (!s.on) { // table cleared (shouldn't happen before black)
        s.over = true; s.winner = s.players[0].score >= s.players[1].score ? 0 : 1;
        s.reason = s.players[s.winner].name + ' wins the frame'; return;
      }
    } else {
      s.turn = opp; s.brk = 0;
      if (reds > 0) s.on = 'red';
      else if (on === 'red' || on === 'colour') s.on = lowest();
      else s.on = on;
      s.inHand = cueIn ? (fusion ? 'anywhere' : 'D') : (foul && fusion ? 'anywhere' : null);
      s.foul = foul;
      s.msg = foul ? foul : s.players[opp].name + "'s turn";
    }

    // frame decided?
    var rem = remainingPoints(s);
    var diff = s.players[0].score - s.players[1].score;
    if (Math.abs(diff) > rem) {
      s.over = true; s.winner = diff > 0 ? 0 : 1; s.inHand = null;
      s.reason = s.players[s.winner].name + ' wins — frame out of reach';
      s.msg = s.reason;
    }
  }

  /** Shot clock expired: treated as a foul. */
  function timeout(state) {
    var s = clone(state), opp = 1 - s.turn;
    s.shotNo++;
    s.isBreak = false;
    if (s.mode === '8ball') {
      s.foul = 'Shot clock expired'; s.inHand = 'anywhere';
    } else {
      s.players[opp].score += 4; s.brk = 0;
      s.foul = 'Shot clock expired · +4 to ' + s.players[opp].name;
      s.inHand = s.mode === 'fusion' ? 'anywhere' : (s.inHand || null);
      if (s.on === 'colour') s.on = redsLeft(s.balls) ? 'red' : remainingColours(s.balls)[0].name;
    }
    s.turn = opp;
    s.msg = s.foul;
    if (s.inHand) { var c = defaultCue(s), cb = byId(s.balls, 0); if (!placeOK(s, cb.x, cb.y)) { cb.x = c.x; cb.y = c.y; } cb.on = true; }
    return s;
  }

  function concede(state, who) {
    var s = clone(state);
    s.over = true; s.winner = 1 - who; s.inHand = null;
    s.reason = s.players[who].name + ' conceded';
    s.msg = s.reason;
    return s;
  }

  /** Run a whole shot (server / AI / tests). */
  function playShot(state, shotIn) {
    var shot = P.sanitizeShot(shotIn);
    if (!shot) return null;
    shot = P.quantizeShot(shot);
    var balls = prepare(state, shot);
    if (!balls) return null;
    var sim = new P.Sim(tableOf(state), balls);
    sim.strike(shot);
    sim.runToEnd();
    return { state: resolve(state, shot, sim.summary(), sim.balls), sim: sim, shot: shot };
  }

  return {
    MODES: MODES, COLOURS: COLOURS, newGame: newGame, tableOf: tableOf, spots: spots,
    legalTargets: legalTargets, needsCall: needsCall, onEight: onEight, placeOK: placeOK,
    defaultCue: defaultCue, prepare: prepare, resolve: resolve, timeout: timeout,
    concede: concede, playShot: playShot, groupOf: groupOf, redsLeft: redsLeft,
    remainingPoints: remainingPoints, clone: clone
  };
});
