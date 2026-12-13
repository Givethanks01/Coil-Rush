/* Pocket Clash test suite: node test/run-tests.js */
'use strict';
var assert = require('assert');
var P = require('../shared/physics.js');
var Rules = require('../shared/rules.js');
var AI = require('../shared/ai.js');

var passed = 0, failed = 0, queue = [];
function test(name, fn) { queue.push([name, fn]); }

function shotAt(state, targetId, power, extra) {
  var c = state.balls[0], t = state.balls.filter(function (b) { return b.id === targetId; })[0];
  var dx = t.x - c.x, dy = t.y - c.y, l = Math.sqrt(dx * dx + dy * dy);
  var s = { dx: dx / l, dy: dy / l, power: power, spinX: 0, spinY: 0 };
  for (var k in extra || {}) s[k] = extra[k];
  return s;
}
// Put balls where we want them (everything else off the table)
function setup(mode, layout, opts) {
  var s = Rules.newGame(mode, 7, ['A', 'B']);
  s.isBreak = false; s.inHand = null; s.turn = 0;
  s.balls.forEach(function (b) { b.on = false; });
  Object.keys(layout).forEach(function (id) {
    var b = s.balls.filter(function (x) { return x.id === +id; })[0];
    b.on = true; b.x = layout[id][0]; b.y = layout[id][1];
  });
  for (var k in opts || {}) s[k] = opts[k];
  return s;
}

// ---- physics -----------------------------------------------------------
test('simulation is deterministic', function () {
  var s = Rules.newGame('8ball', 99);
  var a = Rules.playShot(s, { dx: 1, dy: 0.01, power: 1, spinX: 0.3, spinY: -0.5 });
  var b = Rules.playShot(s, { dx: 1, dy: 0.01, power: 1, spinX: 0.3, spinY: -0.5 });
  assert.strictEqual(JSON.stringify(a.state), JSON.stringify(b.state));
});

test('stepping in chunks equals running to the end (client animation == server)', function () {
  var s = Rules.newGame('fusion', 5);
  var shot = P.quantizeShot(P.sanitizeShot({ dx: 0.98, dy: 0.2, power: 0.9, spinY: 0.4 }));
  var b1 = Rules.prepare(s, shot), b2 = Rules.prepare(s, shot);
  var s1 = new P.Sim(Rules.tableOf(s), b1); s1.strike(shot); s1.runToEnd();
  var s2 = new P.Sim(Rules.tableOf(s), b2); s2.strike(shot);
  while (s2.advance(1 / 60 + Math.random() * 0.02)) { /* uneven frame times */ }
  assert.strictEqual(JSON.stringify(s1.balls), JSON.stringify(s2.balls));
});

test('a straight shot into a corner pocket is potted', function () {
  var s = setup('8ball', { 0: [60, 30], 1: [30, 15] }, {});
  s.players[0].group = 'solids'; s.players[1].group = 'stripes';
  s.balls.filter(function (b) { return b.id === 8; })[0].on = true;
  var r = Rules.playShot(s, shotAt(s, 1, 0.5));
  assert.deepStrictEqual(r.state.lastPots, [1]);
  assert.strictEqual(r.state.turn, 0, 'shooter continues');
  assert.strictEqual(r.state.foul, null);
});

test('back spin draws the cue ball back, top spin follows', function () {
  var s = setup('8ball', { 0: [60, 56], 1: [110, 56], 8: [200, 20] });
  s.players[0].group = 'solids'; s.players[1].group = 'stripes';
  var draw = Rules.playShot(s, shotAt(s, 1, 0.3, { spinY: -0.9 }));
  var follow = Rules.playShot(s, shotAt(s, 1, 0.2, { spinY: 0.9 }));
  assert.ok(draw.state.balls[0].x < 100, 'draw: cue ball came back (x=' + draw.state.balls[0].x.toFixed(1) + ')');
  assert.ok(follow.state.balls[0].x > 115, 'follow: cue ball went forward (x=' + follow.state.balls[0].x.toFixed(1) + ')');
});

test('balls never leave the table without being potted (500 random shots)', function () {
  var rnd = P.rng(42);
  ['8ball', 'snooker', 'fusion'].forEach(function (mode) {
    var s = Rules.newGame(mode, 3), t = Rules.tableOf(s), n = 0;
    while (n < 170) {
      if (s.over) s = Rules.newGame(mode, n + 9);
      var a = rnd() * 6.283;
      var sh = { dx: Math.cos(a), dy: Math.sin(a), power: rnd(), spinX: rnd() * 2 - 1, spinY: rnd() * 2 - 1 };
      if (s.inHand) sh.cue = Rules.defaultCue(s);
      var r = Rules.playShot(s, sh);
      assert.ok(r, 'shot accepted');
      r.state.balls.forEach(function (b) {
        if (b.on) assert.ok(b.x >= 0 && b.y >= 0 && b.x <= t.L && b.y <= t.W, mode + ' ball ' + b.id + ' out of bounds');
      });
      s = r.state; n++;
    }
  });
});

// ---- 8-ball rules ----------------------------------------------------------
test('8-ball: scratch is a foul and gives ball in hand anywhere', function () {
  // cue ball straight into the corner pocket
  var s = setup('8ball', { 0: [30, 15], 1: [150, 60], 8: [200, 50] });
  var r = Rules.playShot(s, { dx: -0.894, dy: -0.447, power: 0.4 });
  assert.ok(r.state.foul, 'foul');
  assert.strictEqual(r.state.turn, 1);
  assert.strictEqual(r.state.inHand, 'anywhere');
});

test('8-ball: first legal pot on an open table assigns groups', function () {
  var s = setup('8ball', { 0: [60, 30], 11: [30, 15], 1: [150, 80], 8: [200, 50] });
  var r = Rules.playShot(s, shotAt(s, 11, 0.5));
  assert.strictEqual(r.state.players[0].group, 'stripes');
  assert.strictEqual(r.state.players[1].group, 'solids');
  assert.strictEqual(r.state.turn, 0);
});

test('8-ball: hitting the wrong group first is a foul', function () {
  var s = setup('8ball', { 0: [60, 56], 9: [100, 56], 1: [150, 90], 8: [200, 50] });
  s.players[0].group = 'solids'; s.players[1].group = 'stripes';
  var r = Rules.playShot(s, shotAt(s, 9, 0.5));
  assert.ok(/wrong group/.test(r.state.foul));
  assert.strictEqual(r.state.inHand, 'anywhere');
});

test('8-ball: potting the 8 early loses', function () {
  var s = setup('8ball', { 0: [60, 30], 8: [30, 15], 1: [150, 80] });
  s.players[0].group = 'solids'; s.players[1].group = 'stripes';
  var r = Rules.playShot(s, shotAt(s, 8, 0.5));
  assert.ok(r.state.over); assert.strictEqual(r.state.winner, 1);
});

test('8-ball: potting the 8 in the called pocket wins, wrong pocket loses', function () {
  var s = setup('8ball', { 0: [60, 30], 8: [30, 15], 9: [150, 80] });
  s.players[0].group = 'solids'; s.players[1].group = 'stripes';
  assert.ok(Rules.needsCall(s));
  var win = Rules.playShot(s, shotAt(s, 8, 0.5, { called: 0 }));
  assert.ok(win.state.over); assert.strictEqual(win.state.winner, 0);
  var lose = Rules.playShot(s, shotAt(s, 8, 0.5, { called: 5 }));
  assert.ok(lose.state.over); assert.strictEqual(lose.state.winner, 1);
});

test('8-ball: no rail after contact is a foul', function () {
  var s = setup('8ball', { 0: [60, 56], 1: [100, 56], 8: [200, 20], 9: [180, 90] });
  s.players[0].group = 'solids'; s.players[1].group = 'stripes';
  var r = Rules.playShot(s, shotAt(s, 1, 0.15));
  assert.ok(/rail/.test(r.state.foul), r.state.foul);
});

// ---- snooker / fusion rules -------------------------------------------------
function snk(mode, layout) {
  var s = setup(mode, layout, { on: 'red' });
  return s;
}
test('snooker: red then colour scoring, colour re-spotted while reds remain', function () {
  var s = Rules.newGame('snooker', 3); s.isBreak = false; s.inHand = null; s.turn = 0;
  var red = s.balls[1], t = Rules.tableOf(s);
  s.balls.forEach(function (b) { if (b.kind === 'red' && b !== red && b !== s.balls[2]) b.on = false; });
  red.x = 40; red.y = 20; s.balls[0].x = 80; s.balls[0].y = 40;
  var r = Rules.playShot(s, shotAt(s, red.id, 0.45));
  assert.strictEqual(r.state.players[0].score, 1);
  assert.strictEqual(r.state.on, 'colour');
  // now pot the blue from close range into a side pocket
  var s2 = r.state, blue = s2.balls.filter(function (b) { return b.colour === 'blue'; })[0];
  s2.balls[0].x = blue.x; s2.balls[0].y = blue.y + 30;
  s2.balls.forEach(function (b) { if (b.kind === 'red' && b.on) { b.x = 300; b.y = 150; } });
  blue.x = t.L / 2; blue.y = 20; s2.balls[0].x = t.L / 2; s2.balls[0].y = 50;
  var r2 = Rules.playShot(s2, shotAt(s2, blue.id, 0.45));
  assert.strictEqual(r2.state.players[0].score, 6, 'red 1 + blue 5');
  var blue2 = r2.state.balls.filter(function (b) { return b.colour === 'blue'; })[0];
  assert.ok(blue2.on, 'blue re-spotted');
  assert.strictEqual(r2.state.on, 'red');
  void t;
});

test('snooker: hitting a colour when on a red is a foul worth at least 4', function () {
  var s = Rules.newGame('snooker', 3); s.isBreak = false; s.inHand = null; s.turn = 0;
  var pink = s.balls.filter(function (b) { return b.colour === 'pink'; })[0];
  s.balls[0].x = pink.x - 40; s.balls[0].y = pink.y + 1;
  var r = Rules.playShot(s, shotAt(s, pink.id, 0.3));
  assert.ok(r.state.foul);
  assert.strictEqual(r.state.players[1].score, 6, 'foul value = pink');
  assert.strictEqual(r.state.turn, 1);
  assert.strictEqual(r.state.inHand, null, 'snooker: plays from where it lies');
});

test('fusion: any foul gives ball in hand anywhere', function () {
  var s = Rules.newGame('fusion', 3); s.isBreak = false; s.inHand = null; s.turn = 0;
  var blue = s.balls.filter(function (b) { return b.colour === 'blue'; })[0];
  s.balls[0].x = blue.x - 30; s.balls[0].y = blue.y;
  var r = Rules.playShot(s, shotAt(s, blue.id, 0.3));
  assert.ok(r.state.foul);
  assert.strictEqual(r.state.inHand, 'anywhere');
  assert.strictEqual(r.state.players[1].score, 5);
});

test('snooker: frame ends when it is out of reach', function () {
  var s = Rules.newGame('snooker', 3);
  s.players[0].score = 200;
  var r = Rules.playShot(s, { dx: 1, dy: 0, power: 0.4, cue: Rules.defaultCue(s) });
  assert.ok(r.state.over); assert.strictEqual(r.state.winner, 0);
});

test('timeout is a foul and passes the turn', function () {
  var s = Rules.newGame('8ball', 3); s.isBreak = false; s.inHand = null;
  var t = Rules.timeout(s);
  assert.strictEqual(t.turn, 1 - s.turn); assert.strictEqual(t.inHand, 'anywhere');
});

// ---- input validation ---------------------------------------------------------
test('shot sanitizer rejects garbage and clamps values', function () {
  assert.strictEqual(P.sanitizeShot(null), null);
  assert.strictEqual(P.sanitizeShot({ dx: 0, dy: 0, power: 1 }), null);
  assert.strictEqual(P.sanitizeShot({ dx: 'x', dy: 1, power: 1 }), null);
  var s = P.sanitizeShot({ dx: 3, dy: 4, power: 99, spinX: 5, spinY: 5 });
  assert.strictEqual(s.power, 1);
  assert.ok(Math.abs(s.dx - 0.6) < 1e-12);
  assert.ok(s.spinX * s.spinX + s.spinY * s.spinY <= 1 + 1e-9);
});

test('ball-in-hand placement outside the zone or on a ball is rejected', function () {
  var s = Rules.newGame('8ball', 3); // break: kitchen only
  assert.strictEqual(Rules.playShot(s, { dx: 1, dy: 0, power: 0.5, cue: { x: 150, y: 50 } }), null);
  var b1 = s.balls[1];
  s.inHand = 'anywhere';
  assert.strictEqual(Rules.playShot(s, { dx: 1, dy: 0, power: 0.5, cue: { x: b1.x, y: b1.y } }), null);
});

// ---- AI ------------------------------------------------------------------------
test('AI always returns a legal shot and Master beats Rookie', function () {
  var wins = 0;
  for (var g = 0; g < 3; g++) {
    var s = Rules.newGame('8ball', 500 + g), rnd = P.rng(g), n = 0;
    while (!s.over && n < 200) {
      var shot = AI.thinkSync(s, s.turn === 0 ? 3 : 1, rnd);
      var r = Rules.playShot(s, shot);
      assert.ok(r, 'AI shot legal');
      s = r.state; n++;
    }
    if (s.over && s.winner === 0) wins++;
  }
  assert.ok(wins >= 2, 'Master won ' + wins + '/3');
});

// ---- server ----------------------------------------------------------------------
test('server: authoritative play, turn enforcement, tamper resistance', function () {
  var WebSocket = require('ws');
  var srv = require('../server/server.js');
  return new Promise(function (resolve, reject) {
    srv.server.listen(0, function () {
      var port = srv.server.address().port, url = 'ws://localhost:' + port;
      var a = new WebSocket(url), b = new WebSocket(url), inbox = { a: [], b: [] };
      function wire(ws, k) { ws.on('message', function (d) { inbox[k].push(JSON.parse(d)); }); }
      wire(a, 'a'); wire(b, 'b');
      function wait(k, t, ms) {
        return new Promise(function (res, rej) {
          var t0 = Date.now();
          (function poll() {
            var i = inbox[k].findIndex(function (m) { return m.t === t; });
            if (i >= 0) return res(inbox[k].splice(i, 1)[0]);
            if (Date.now() - t0 > (ms || 3000)) return rej(new Error('timeout waiting for ' + t + ' on ' + k));
            setTimeout(poll, 10);
          })();
        });
      }
      function send(ws, m) { ws.send(JSON.stringify(m)); }
      var opened = 0;
      function go() {
        if (++opened < 2) return;
        send(a, { t: 'hello', name: 'Alice<script>', rating: 1200 });
        send(b, { t: 'hello', name: 'Bob', rating: 1100 });
        send(a, { t: 'create', mode: '8ball' });
        wait('a', 'room').then(function (m) {
          send(b, { t: 'join', code: m.room.code });
          return Promise.all([wait('a', 'start'), wait('b', 'start')]);
        }).then(function (st) {
          var ra = st[0].room, rb = st[1].room;
          assert.strictEqual(ra.players[0].name, 'Alicescript', 'name sanitised');
          assert.strictEqual(JSON.stringify(ra.state), JSON.stringify(rb.state));
          var turn = ra.state.turn, shooter = turn === ra.you ? a : b, other = shooter === a ? b : a;
          var ko = shooter === a ? 'b' : 'a', ks = shooter === a ? 'a' : 'b';
          // wrong player tries to shoot
          send(other, { t: 'shoot', seq: 0, shot: { dx: 1, dy: 0, power: 1 } });
          return wait(ko, 'error').then(function (e) {
            assert.ok(/turn/i.test(e.msg));
            // illegal placement is rejected
            send(shooter, { t: 'shoot', seq: 0, shot: { dx: 1, dy: 0, power: 1, cue: { x: 200, y: 50 } } });
            return wait(ks, 'error');
          }).then(function (e) {
            assert.ok(/Illegal/.test(e.msg));
            // client-supplied results are ignored: only the shot matters
            var cue = ra.state.balls[0];
            send(shooter, { t: 'shoot', seq: 0, shot: { dx: 1, dy: 0, power: 1, cue: { x: cue.x, y: cue.y } }, state: { over: true, winner: 0 } });
            return Promise.all([wait('a', 'shot'), wait('b', 'shot')]);
          }).then(function (shots) {
            var expect = Rules.playShot(ra.state, shots[0].shot).state;
            assert.strictEqual(JSON.stringify(shots[0].state), JSON.stringify(expect), 'server result == local simulation');
            assert.strictEqual(JSON.stringify(shots[0].state), JSON.stringify(shots[1].state));
            assert.strictEqual(shots[0].state.over, false);
            // stale sequence number -> resync, not a second shot
            send(shooter, { t: 'shoot', seq: 0, shot: { dx: 1, dy: 0, power: 1 } });
            return new Promise(function (r) { setTimeout(r, 150); });
          }).then(function () {
            assert.ok(!inbox.a.some(function (m) { return m.t === 'shot'; }), 'stale shot not replayed');
          });
        }).then(function () { a.close(); b.close(); srv.server.close(); srv.wss.close(); resolve(); }, function (e) { a.close(); b.close(); srv.server.close(); srv.wss.close(); reject(e); });
      }
      a.on('open', go); b.on('open', go);
    });
  });
});

// ---- store, Season Pass and payments -----------------------------------
var Catalog = require('../shared/catalog.js');
test('season pass: monthly seasons, tiers and grants apply once', function () {
  var s = Catalog.season(Date.UTC(2026, 11, 20));
  assert.strictEqual(s.id, '2026-12'); assert.strictEqual(s.n, 1);
  assert.strictEqual(Catalog.season(Date.UTC(2027, 1, 3)).n, 3);
  assert.strictEqual(Catalog.tierOf(0), 0); assert.strictEqual(Catalog.tierOf(250), 2); assert.strictEqual(Catalog.tierOf(1e6), 30);
  for (var t = 1; t <= 30; t++) ['free', 'prem'].forEach(function (k) { var r = Catalog.reward(k, t); assert.ok(r.coins > 0 || r.item); });
  var prof = { coins: 10, owned: ['classic'] };
  var r = Catalog.applyGrant(prof, { id: 'cs_1', sku: 'starter' });
  assert.ok(r); assert.strictEqual(prof.coins, 5010); assert.ok(prof.noAds); assert.ok(prof.owned.indexOf('neon') >= 0);
  assert.strictEqual(Catalog.applyGrant(prof, { id: 'cs_1', sku: 'starter' }), null, 'same grant twice is ignored');
  Catalog.applyGrant(prof, { id: 'cs_2', sku: 'pass', season: Catalog.season().id });
  assert.ok(prof.pass.premium);
  // every exclusive item has a look in the renderer
  var R = { CUES: {}, FELTS: {} };
  var src = require('fs').readFileSync(require('path').join(__dirname, '../public/js/render.js'), 'utf8');
  Catalog.EXCLUSIVE.cues.concat(Catalog.EXCLUSIVE.felts).forEach(function (it) { assert.ok(new RegExp('\\b' + it[0] + ':').test(src), it[0] + ' defined'); });
});

test('payments API: accounts, cloud save, checkout, webhook and redirect grant once', function () {
  var Store = require('../server/store.js'), Api = require('../server/api.js'), http = require('http');
  var calls = [], sessions = {};
  var fakeStripe = function (key, method, path, params) {
    calls.push([method, path]);
    if (method === 'POST') { var id = 'cs_test_' + calls.length; sessions[id] = { id: id, url: 'https://checkout.stripe.test/' + id, payment_status: 'paid', metadata: params.metadata, client_reference_id: params.client_reference_id }; return Promise.resolve(sessions[id]); }
    return Promise.resolve(sessions[path.split('/').pop()]);
  };
  var api = new Api(new Store(null), { stripeKey: 'sk_test', webhookSecret: 'whsec_x', stripe: fakeStripe });
  var srv = http.createServer(function (q, r) { api.handle(q, r); });
  function call(method, path, body, tok, headers) {
    return new Promise(function (resolve, reject) {
      var data = body === undefined ? '' : typeof body === 'string' ? body : JSON.stringify(body);
      var h = Object.assign({ 'Content-Type': 'application/json' }, headers || {});
      if (tok) h.Authorization = 'Bearer ' + tok;
      var rq = http.request({ host: '127.0.0.1', port: srv.address().port, method: method, path: path, headers: h }, function (rs) {
        var d = ''; rs.on('data', function (c) { d += c; }); rs.on('end', function () { resolve({ code: rs.statusCode, body: d ? JSON.parse(d) : null }); });
      });
      rq.on('error', reject); rq.end(data);
    });
  }
  return new Promise(function (r) { srv.listen(0, '127.0.0.1', r); }).then(async function () {
    var cfg = await call('GET', '/api/config'); assert.strictEqual(cfg.body.payments, true);
    assert.strictEqual((await call('GET', '/api/me')).code, 401);
    var a = (await call('POST', '/api/account')).body; assert.ok(a.token);
    await call('PUT', '/api/profile', { profile: { coins: 77 }, savedAt: 5 }, a.token);
    assert.strictEqual((await call('GET', '/api/me', undefined, a.token)).body.profile.coins, 77);
    // device link
    var code = (await call('POST', '/api/link', {}, a.token)).body.code;
    var b = (await call('POST', '/api/link/claim', { code: code })).body;
    assert.strictEqual(b.id, a.id); assert.strictEqual((await call('POST', '/api/link/claim', { code: code })).code, 404, 'codes are single use');
    // checkout → redirect verify grants; webhook for the same session does not double-grant
    var co = (await call('POST', '/api/checkout', { sku: 'coins_m' }, a.token)).body;
    assert.ok(/^https:\/\/checkout\.stripe\.test\//.test(co.url));
    var v = (await call('GET', '/api/checkout/verify?session_id=' + co.id, undefined, a.token)).body;
    assert.strictEqual(v.paid, true); assert.strictEqual(v.grants.length, 1);
    var ev = JSON.stringify({ type: 'checkout.session.completed', data: { object: sessions[co.id] } });
    assert.strictEqual((await call('POST', '/api/stripe/webhook', ev, null, { 'Stripe-Signature': 't=1,v1=bad' })).code, 400, 'unsigned webhook refused');
    var t = Math.floor(Date.now() / 1000), sig = require('crypto').createHmac('sha256', 'whsec_x').update(t + '.' + ev).digest('hex');
    assert.strictEqual((await call('POST', '/api/stripe/webhook', ev, null, { 'Stripe-Signature': 't=' + t + ',v1=' + sig })).code, 200);
    assert.strictEqual((await call('GET', '/api/me', undefined, b.token)).body.grants.length, 1, 'granted once, visible on linked device');
    // other players can't claim your session; one-time items can't be bought twice
    var c = (await call('POST', '/api/account')).body;
    assert.strictEqual((await call('GET', '/api/checkout/verify?session_id=' + co.id, undefined, c.token)).code, 403);
    var s1 = (await call('POST', '/api/checkout', { sku: 'noads' }, a.token)).body;
    await call('GET', '/api/checkout/verify?session_id=' + s1.id, undefined, a.token);
    assert.strictEqual((await call('POST', '/api/checkout', { sku: 'noads' }, a.token)).code, 409);
    assert.strictEqual((await call('POST', '/api/checkout', { sku: 'free_money' }, a.token)).code, 400);
  }).then(function () { srv.close(); }, function (e) { srv.close(); throw e; });
});

(async function () {
  for (var i = 0; i < queue.length; i++) {
    var name = queue[i][0];
    try { await queue[i][1](); passed++; console.log('  ✓ ' + name); }
    catch (e) { failed++; console.log('  ✗ ' + name + '\n      ' + (e && e.message)); }
  }
  console.log('\n' + passed + ' passed, ' + failed + ' failed');
  process.exit(failed ? 1 : 0);
})();
