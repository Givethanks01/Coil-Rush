/*
 * Proves every Trick Shot level can be solved with the real physics.
 * One-shot levels: brute-force angle x power x spin, reports how many shots work
 * (a rough difficulty measure). Multi-shot levels: beam search over pot attempts.
 * Usage: node test/solve-challenges.js [levelIndex]
 */
'use strict';
var C = require('../shared/challenges.js'), Rules = require('../shared/rules.js');

function aimShots(state, R) {
  // ghost-ball aims for every target/pocket, plus small angle offsets
  var t = Rules.tableOf(state), out = [], cue = state.balls[0];
  var lv = C.LEVELS[state.challenge.level];
  var left = lv.targets.filter(function (id) { return state.challenge.potted.indexOf(id) < 0; });
  if (lv.eightLast && left.length > 1) left = left.filter(function (id) { return id !== 8; });
  var cues = [{ x: cue.x, y: cue.y }];
  if (state.inHand) {
    cues = [];
    left.forEach(function (id) {
      var T = state.balls.filter(function (b) { return b.id === id; })[0];
      t.mouths.forEach(function (M) {
        var ax = M.x - T.x, ay = M.y - T.y, l = Math.sqrt(ax * ax + ay * ay); ax /= l; ay /= l;
        [14, 26, 40].forEach(function (d) {
          [0, 0.3, -0.3].forEach(function (off) {
            var x = T.x - ax * (2 * R + d) - ay * off * d, y = T.y - ay * (2 * R + d) + ax * off * d;
            if (Rules.placeOK(state, x, y)) cues.push({ x: x, y: y });
          });
        });
      });
    });
  }
  cues.forEach(function (c) {
    left.forEach(function (id) {
      var T = state.balls.filter(function (b) { return b.id === id; })[0];
      t.mouths.forEach(function (M) {
        var ax = M.x - T.x, ay = M.y - T.y, l = Math.sqrt(ax * ax + ay * ay); ax /= l; ay /= l;
        var gx = T.x - ax * 2 * R, gy = T.y - ay * 2 * R, vx = gx - c.x, vy = gy - c.y, vl = Math.sqrt(vx * vx + vy * vy);
        if ((vx * ax + vy * ay) / vl < 0.15) return;
        [0.25, 0.4, 0.6].forEach(function (pw) {
          [0, 0.6, -0.7].forEach(function (sp) {
            out.push({ dx: vx / vl, dy: vy / vl, power: pw, spinY: sp, cue: state.inHand ? c : undefined });
          });
        });
      });
    });
  });
  return out;
}

function solveOne(i) {
  var s = C.makeState(i), lv = C.LEVELS[i], R = Rules.tableOf(s).R;
  var t0 = Date.now();
  if (lv.shots === 1 && !lv.inHand) {
    var ok = 0, total = 0, example = null;
    var powers = [0.12, 0.18, 0.25, 0.33, 0.42, 0.55, 0.7, 0.85, 1];
    for (var a = 0; a < 3600; a += 2) {
      var ang = a / 10 * Math.PI / 180;
      for (var p = 0; p < powers.length; p++) {
        for (var sp = -1; sp <= 1; sp++) {
          total++;
          var r = C.play(s, { dx: Math.cos(ang), dy: Math.sin(ang), power: powers[p], spinY: sp * 0.8 });
          if (r && r.state.challenge.done) { ok++; if (!example) example = { deg: a / 10, power: powers[p], spinY: sp * 0.8 }; }
        }
      }
    }
    return { level: i + 1, name: lv.name, solvable: ok > 0, ways: ok, of: total, example: example, ms: Date.now() - t0 };
  }
  // beam search
  var beam = [{ s: s, path: [] }];
  for (var depth = 0; depth < lv.shots; depth++) {
    var next = [];
    beam.forEach(function (node) {
      aimShots(node.s, R).forEach(function (shot) {
        var r = C.play(node.s, shot);
        if (!r) return;
        var ch = r.state.challenge;
        if (ch.failed) return;
        var gained = ch.potted.length - node.s.challenge.potted.length;
        if (gained <= 0 && !ch.done) return;
        next.push({ s: r.state, path: node.path.concat([shot]), score: ch.potted.length * 10 + aimShots(r.state, R).length / 50 });
      });
    });
    var win = next.filter(function (n) { return n.s.challenge.done; })[0];
    if (win) return { level: i + 1, name: lv.name, solvable: true, shotsUsed: win.path.length, ms: Date.now() - t0 };
    next.sort(function (a, b) { return b.score - a.score; });
    beam = next.slice(0, 5);
    if (!beam.length) break;
  }
  return { level: i + 1, name: lv.name, solvable: false, ms: Date.now() - t0 };
}

if (require.main === module) {
  var only = process.argv[2];
  var bad = 0;
  C.LEVELS.forEach(function (lv, i) {
    if (only !== undefined && +only !== i) return;
    var r = solveOne(i);
    if (!r.solvable) bad++;
    console.log(JSON.stringify(r));
  });
  process.exit(bad ? 1 : 0);
}
module.exports = { solveOne: solveOne };
