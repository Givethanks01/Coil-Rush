/*
 * Pocket Clash — Trick Shot challenges.
 * Each level is a fixed layout on the pool table. Pot every target ball within
 * the shot limit without scratching. Every level is proven solvable by
 * test/solve-challenges.js using the real physics.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./physics.js'), require('./rules.js'));
  else root.PCChallenges = factory(root.PCPhysics, root.PCRules);
})(typeof self !== 'undefined' ? self : this, function (P, Rules) {
  'use strict';

  // [ballNumber, x, y]; 0 = cue ball. Table is 224 x 112.
  var LEVELS = [
    { name: 'First Pot', hint: 'Line it up and pull back the cue. Nice and smooth.', shots: 1,
      balls: [[0, 150, 52], [1, 182, 78]], targets: [1] },
    { name: 'The Cut', hint: 'Aim the ghost ball, not the object ball.', shots: 1,
      balls: [[0, 120, 70], [3, 196, 24]], targets: [3] },
    { name: 'Side Door', hint: 'Side pockets only accept balls coming in fairly square.', shots: 1,
      balls: [[0, 70, 78], [2, 104, 22]], targets: [2] },
    { name: 'Hold Back', hint: 'A plain shot follows the ball into the pocket. Add back spin (drag the dot down).', shots: 1,
      balls: [[0, 150, 58], [6, 186, 84]], targets: [6] },
    { name: 'Double Trouble', hint: 'Pot one, and leave the cue ball where you can pot the other.', shots: 2,
      balls: [[0, 112, 56], [4, 40, 30], [5, 185, 85]], targets: [4, 5] },
    { name: 'Combination', hint: 'You can’t reach the 1 directly. Use the 9 to knock it in.', shots: 1,
      balls: [[0, 60, 56], [9, 150, 70], [1, 186, 86], [10, 150, 96], [11, 150, 44]], targets: [1] },
    { name: 'Two for One', hint: 'Cut the 7 into the side pocket and let the cue ball run on into the 15. Both in one shot.', shots: 1,
      balls: [[0, 80, 62], [7, 112, 14], [15, 198, 12]], targets: [7, 15] },
    { name: 'Bank Job', hint: 'The pocket is blocked. Send the ball off the cushion first.', shots: 1,
      balls: [[0, 60, 80], [8, 112, 60], [12, 112, 28], [13, 104, 34], [14, 120, 34]], targets: [8] },
    { name: 'Kick Shot', hint: 'Your path is blocked. Bounce the cue ball off a cushion to reach the 8.', shots: 1,
      balls: [[0, 40, 56], [8, 190, 92], [9, 120, 40], [10, 120, 56], [11, 120, 72], [12, 120, 88], [13, 120, 24], [14, 120, 104]], targets: [8] },
    { name: 'Clear Up', hint: 'Ball in hand: place the cue ball anywhere, then clear four balls in four shots.', shots: 4, inHand: true,
      balls: [[0, 56, 56], [1, 30, 20], [2, 200, 30], [3, 60, 96], [4, 190, 90]], targets: [1, 2, 3, 4] },
    { name: 'Run Out', hint: 'Five balls, five shots. Think one ball ahead.', shots: 5, inHand: true,
      balls: [[0, 56, 56], [1, 30, 30], [2, 112, 18], [3, 190, 24], [4, 60, 92], [5, 180, 88]], targets: [1, 2, 3, 4, 5] },
    { name: 'Grand Finale', hint: 'Six balls and the 8 last. Leave nothing to chance.', shots: 7, inHand: true,
      balls: [[0, 56, 56], [1, 28, 22], [2, 112, 92], [3, 196, 20], [4, 40, 94], [5, 150, 40], [6, 200, 92], [8, 112, 30]], targets: [1, 2, 3, 4, 5, 6, 8], eightLast: true }
  ];

  function makeState(i) {
    var lv = LEVELS[i];
    var s = Rules.newGame('8ball', 1, ['Trick Shot ' + (i + 1), '']);
    s.isBreak = false; s.turn = 0; s.inHand = lv.inHand ? 'anywhere' : null;
    var balls = [];
    lv.balls.forEach(function (b) {
      var proto = s.balls.filter(function (x) { return x.id === b[0]; })[0];
      var o = {}; for (var k in proto) o[k] = proto[k];
      o.x = b[1]; o.y = b[2]; o.on = true;
      balls.push(o);
    });
    balls.sort(function (a, b) { return a.id - b.id; });
    s.balls = balls;
    s.challenge = { level: i, shotsLeft: lv.shots, potted: [], done: false, failed: null };
    s.msg = lv.hint;
    return s;
  }

  /** Apply a finished shot. Returns the new state. */
  function resolve(pre, shot, sum, simBalls) {
    var lv = LEVELS[pre.challenge.level];
    var s = Rules.clone(pre);
    s.balls = simBalls.map(function (b) { var o = { id: b.id, x: b.x, y: b.y, on: b.on, kind: b.kind }; if (b.n !== undefined) o.n = b.n; return o; });
    s.balls.sort(function (a, b) { return a.id - b.id; });
    s.shotNo++;
    s.inHand = null;
    var ch = s.challenge;
    ch.shotsLeft--;
    var pots = sum.potted.map(function (p) { return p.id; });
    s.lastPots = pots;
    pots.forEach(function (id) { if (id && ch.potted.indexOf(id) < 0) ch.potted.push(id); });
    var remaining = lv.targets.filter(function (id) { return ch.potted.indexOf(id) < 0; });
    if (pots.indexOf(0) >= 0) ch.failed = 'Scratch! The cue ball went in.';
    else if (lv.eightLast && pots.indexOf(8) >= 0 && remaining.length > 0) ch.failed = 'The 8 has to go last.';
    else if (!sum.firstHit) ch.failed = 'You didn’t hit anything.';
    else if (!remaining.length) ch.done = true;
    else if (ch.shotsLeft <= 0) ch.failed = 'Out of shots. ' + remaining.length + ' ball' + (remaining.length > 1 ? 's' : '') + ' left.';
    s.msg = ch.done ? 'Cleared!' : ch.failed || (remaining.length + ' to go · ' + ch.shotsLeft + ' shot' + (ch.shotsLeft > 1 ? 's' : '') + ' left');
    if (ch.done || ch.failed) { s.over = true; s.winner = ch.done ? 0 : 1; s.reason = s.msg; }
    return s;
  }

  function play(state, shotIn) {
    var shot = P.sanitizeShot(shotIn);
    if (!shot) return null;
    shot = P.quantizeShot(shot);
    var balls = Rules.prepare(state, shot);
    if (!balls) return null;
    var sim = new P.Sim(Rules.tableOf(state), balls);
    sim.strike(shot); sim.runToEnd();
    return { state: resolve(state, shot, sim.summary(), sim.balls), sim: sim };
  }

  /** stars by number of attempts: 1st try 3, up to 3 tries 2, otherwise 1 */
  function stars(attempts) { return attempts <= 1 ? 3 : attempts <= 3 ? 2 : 1; }

  return { LEVELS: LEVELS, makeState: makeState, resolve: resolve, play: play, stars: stars };
});
