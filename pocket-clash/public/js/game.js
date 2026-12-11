/* Pocket Clash — game controller. */
(function () {
  'use strict';
  var P = window.PCPhysics, Rules = window.PCRules, AI = window.PCAI, Audio = window.PCAudio, NET = window.PCNet;
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };

  // ---------------------------------------------------------------- profile
  var CUE_UNLOCKS = [['classic', 'Classic', 1], ['maple', 'Maple', 2], ['ebony', 'Ebony Gold', 3], ['neon', 'Neon', 5], ['carbon', 'Carbon', 8], ['dragon', 'Dragon', 12]];
  var FELT_UNLOCKS = [['emerald', 'Emerald', 1], ['royal', 'Royal Blue', 2], ['crimson', 'Crimson', 4], ['charcoal', 'Charcoal', 6], ['violet', 'Violet', 9], ['tournament', 'Tournament', 12]];
  var EMOTES = ['Nice shot!', 'Good game', 'Unlucky!', 'Wow!', 'Thanks!', 'Oops', 'Hurry up 😅', 'Well played', '🔥', '😂', '😮', '👏'];

  var profile = loadProfile();
  function loadProfile() {
    var d = { name: 'Player' + Math.floor(100 + Math.random() * 900), xp: 0, rating: 1000, games: 0, wins: 0, streak: 0, bestStreak: 0, bestBreak: 0, cue: 'classic', felt: 'emerald', sound: true, guide: 'full', mode: '8ball', aiLevel: 2 };
    try { var s = JSON.parse(localStorage.getItem('pc_profile_v1')); if (s) for (var k in s) d[k] = s[k]; } catch (e) { /* ignore */ }
    return d;
  }
  function saveProfile() { try { localStorage.setItem('pc_profile_v1', JSON.stringify(profile)); } catch (e) { /* ignore */ } }
  function level(xp) { return Math.floor(Math.sqrt((xp || 0) / 60)) + 1; }
  function levelXp(l) { return (l - 1) * (l - 1) * 60; }
  Audio.enabled = profile.sound;

  // ---------------------------------------------------------------- screens
  function show(id) { $$('.screen').forEach(function (s) { s.classList.toggle('active', s.id === id); }); }
  function modal(id, on) { $('#' + id).classList.toggle('hidden', !on); }
  var toastT = null;
  function toast(text, cls, ms) {
    var t = $('#toast');
    t.textContent = text; t.className = 'toast show ' + (cls || '');
    clearTimeout(toastT); toastT = setTimeout(function () { t.className = 'toast'; }, ms || 2200);
  }

  function refreshHome() {
    $('#home-name').textContent = profile.name;
    $('#home-level').textContent = 'Lv ' + level(profile.xp);
    $('#home-avatar').textContent = profile.name.charAt(0).toUpperCase();
    $('#home-stats').textContent = 'Rating ' + profile.rating + ' · ' + profile.wins + ' wins / ' + profile.games + ' games' + (profile.streak > 1 ? ' · 🔥 ' + profile.streak + ' streak' : '');
    $$('#modes .mode').forEach(function (b) { b.classList.toggle('active', b.dataset.mode === profile.mode); });
    $$('#ai-levels button').forEach(function (b) { b.classList.toggle('active', +b.dataset.level === profile.aiLevel); });
    $('#ai-level-label').textContent = AI.LEVELS[profile.aiLevel].name + ' · ' + AI.LEVELS[profile.aiLevel].rating;
  }

  $$('#modes .mode').forEach(function (b) {
    b.onclick = function () { profile.mode = b.dataset.mode; saveProfile(); refreshHome(); Audio.ui(); };
  });
  $$('#ai-levels button').forEach(function (b) {
    b.onclick = function () { profile.aiLevel = +b.dataset.level; saveProfile(); refreshHome(); Audio.ui(); };
  });
  $('#btn-ai').onclick = function () { Audio.unlock(); startLocal('ai'); };
  $('#btn-local').onclick = function () { Audio.unlock(); startLocal('local'); };
  $('#btn-online').onclick = function () { Audio.unlock(); openLobby(); };
  $('#btn-howto').onclick = function () { modal('howto', true); };
  $('#btn-profile').onclick = openProfile;
  $$('[data-close]').forEach(function (b) { b.onclick = function () { b.closest('.modal').classList.add('hidden'); refreshHome(); }; });
  $$('[data-back]').forEach(function (b) { b.onclick = function () { NET.send({ t: 'cancel' }); show('home'); refreshHome(); }; });

  function openProfile() {
    $('#p-name').value = profile.name;
    $('#p-name').oninput = function () { profile.name = $('#p-name').value.replace(/[^\p{L}\p{N} _.\-]/gu, '').slice(0, 16) || 'Player'; saveProfile(); };
    var lv = level(profile.xp);
    $('#p-stats').innerHTML = [
      ['Level', lv], ['Rating', profile.rating], ['Win rate', profile.games ? Math.round(100 * profile.wins / profile.games) + '%' : '–'],
      ['Games', profile.games], ['Best streak', profile.bestStreak], ['Best break', profile.bestBreak]
    ].map(function (s) { return '<div><b>' + s[1] + '</b>' + s[0] + '</div>'; }).join('');
    var a = levelXp(lv), b = levelXp(lv + 1);
    $('#p-xp').style.width = Math.round(100 * (profile.xp - a) / (b - a)) + '%';
    function swatches(el, list, key, colorOf) {
      el.innerHTML = '';
      list.forEach(function (it) {
        var d = document.createElement('button');
        var locked = lv < it[2];
        d.className = 'swatch' + (profile[key] === it[0] ? ' sel' : '') + (locked ? ' locked' : '');
        d.innerHTML = '<div class="sw" style="background:' + colorOf(it[0]) + '"></div>' + it[1] + (locked ? '<br><small>Level ' + it[2] + '</small>' : '');
        d.onclick = function () { if (locked) return toast('Unlocks at level ' + it[2]); profile[key] = it[0]; saveProfile(); openProfile(); };
        el.appendChild(d);
      });
    }
    swatches($('#p-cues'), CUE_UNLOCKS, 'cue', function (k) { var c = window.PCRender.CUES[k]; return 'linear-gradient(90deg,' + c.butt[0] + ' 0 45%,' + c.ring + ' 45% 50%,' + c.shaft[0] + ' 50%)'; });
    swatches($('#p-felts'), FELT_UNLOCKS, 'felt', function (k) { var f = window.PCRender.FELTS[k]; return 'radial-gradient(' + f[0] + ',' + f[1] + ')'; });
    modal('profile', true);
  }

  // ---------------------------------------------------------------- game session
  var cv = $('#cv'), R = new window.PCRender.Renderer(cv);
  var G = {
    kind: null, mode: '8ball', state: null, me: 0, seq: 0, phase: 'idle',
    ang: 0, power: 0, spinX: 0, spinY: 0, called: null,
    anim: null, sinking: [], aiGen: null, aiShot: null, aiAnim: null, oppAim: null,
    lastShot: null, clockEnd: 0, clockTotal: 1, placeBad: false, ratings: [1000, 1000], replay: null, breaker: 0, pendingState: null
  };

  function table() { return Rules.tableOf(G.state); }

  function startLocal(kind) {
    G.kind = kind; G.mode = profile.mode;
    var names = kind === 'ai' ? [profile.name, AI.LEVELS[profile.aiLevel].name + ' Bot'] : ['Player 1', 'Player 2'];
    G.ratings = [profile.rating, kind === 'ai' ? AI.LEVELS[profile.aiLevel].rating : 1000];
    var st = Rules.newGame(G.mode, (Math.random() * 2147483647) | 0, names);
    st.turn = G.breaker % 2; G.breaker++;
    st.msg = st.players[st.turn].name + ' to break';
    G.me = 0; G.seq = 0; G.lastShot = null;
    enterGame(st);
  }

  function enterGame(st) {
    show('game');
    modal('result', false);
    $('#menu').classList.add('hidden');
    $('#m-concede').classList.toggle('hidden', G.kind === 'local');
    $('#btn-emote').classList.toggle('hidden', G.kind !== 'online');
    $('#hud-mode').textContent = Rules.MODES[st.mode].label + (G.kind === 'ai' ? ' · vs ' + AI.LEVELS[profile.aiLevel].name : G.kind === 'online' ? ' · Online' : ' · Pass & play');
    G.sinking = []; G.anim = null; G.replay = null; G.pendingState = null; R.roll = {};
    setState(st, true);
  }

  function myTurn() {
    if (!G.state || G.state.over) return false;
    if (G.kind === 'local') return true;
    return G.state.turn === G.me;
  }

  function setState(st, fresh) {
    var prev = G.state;
    G.state = st;
    updateHud();
    if (!fresh && st.foul) { toast(st.foul.split(' · ')[0], 'foul'); Audio.foul(); }
    else if (!fresh && prev && st.turn === prev.turn && !st.over && st.lastPots && st.lastPots.length) {
      var praise = ['Nice!', 'Great pot!', 'Clean!', 'Lovely!'];
      if (st.mode !== '8ball' && st.brk >= 10) toast('Break ' + st.brk + '!', 'good');
      else if (Math.random() < 0.5) toast(praise[(Math.random() * praise.length) | 0], 'good', 1200);
    }
    if (st.over) return endGame();
    beginTurn();
  }

  function beginTurn() {
    var st = G.state;
    G.power = 0; G.spinX = 0; G.spinY = 0; G.called = null; G.oppAim = null; G.aiAnim = null;
    updateSpinUi(); updatePowerUi();
    aimAtBest();
    if (G.kind === 'ai' && st.turn === 1) {
      G.phase = 'ai';
      G.aiGen = AI.think(st, profile.aiLevel);
      G.aiThinkStart = performance.now();
    } else if (G.kind === 'online' && st.turn !== G.me) {
      G.phase = 'wait';
    } else {
      G.phase = 'aim';
      if (G.kind === 'local' && !G.state.isBreak) toast(st.players[st.turn].name + "'s turn", '', 1200);
      if (Rules.needsCall(st)) { G.called = predictedPocket(); toast('Call your pocket for the 8 — tap a pocket', '', 2600); }
    }
    if (G.kind !== 'online') {
      var secs = Rules.MODES[st.mode].clock * (G.kind === 'local' ? 1.5 : 1);
      G.clockTotal = secs * 1000; G.clockEnd = (G.phase === 'aim') ? performance.now() + G.clockTotal : 0;
    }
    setControls(G.phase === 'aim');
    sendAim(true);
  }

  function setControls(on) {
    ['#power', '#fine', '#spin-btn'].forEach(function (s) { $(s).classList.toggle('disabled', !on); });
    $('#btn-replay').classList.toggle('hidden', !(G.lastShot && (G.phase === 'aim' || G.phase === 'wait')));
    if (!on) $('#spin-pad').classList.add('hidden');
  }

  function aimAtBest() {
    var st = G.state, cue = st.balls[0], legal = Rules.legalTargets(st), best = null, bd = 1e9;
    st.balls.forEach(function (b) {
      if (!b.on || legal.indexOf(b.id) < 0) return;
      var d = (b.x - cue.x) * (b.x - cue.x) + (b.y - cue.y) * (b.y - cue.y);
      if (d < bd) { bd = d; best = b; }
    });
    if (best) G.ang = Math.atan2(best.y - cue.y, best.x - cue.x);
  }

  // ---------------------------------------------------------------- aim prediction
  function predict(balls, dx, dy) {
    var t = table(), Rr = t.R, cue = balls[0], cx = cue.x, cy = cue.y, best = Infinity, hit = null;
    for (var i = 1; i < balls.length; i++) {
      var b = balls[i]; if (!b.on) continue;
      var fx = b.x - cx, fy = b.y - cy, proj = fx * dx + fy * dy;
      if (proj <= 0) continue;
      var perp2 = fx * fx + fy * fy - proj * proj, D2 = 4 * Rr * Rr;
      if (perp2 >= D2) continue;
      var tt = proj - Math.sqrt(D2 - perp2);
      if (tt < best) { best = tt; hit = b; }
    }
    var tx = dx > 0 ? (t.L - Rr - cx) / dx : dx < 0 ? (Rr - cx) / dx : Infinity;
    var ty = dy > 0 ? (t.W - Rr - cy) / dy : dy < 0 ? (Rr - cy) / dy : Infinity;
    var tr = Math.min(tx, ty);
    if (!hit || tr < best) {
      return { x: cx + dx * tr, y: cy + dy * tr, rx: tx < ty ? -dx : dx, ry: tx < ty ? dy : -dy };
    }
    var px = cx + dx * best, py = cy + dy * best;
    var nx = (hit.x - px) / (2 * Rr), ny = (hit.y - py) / (2 * Rr);
    var cosA = dx * nx + dy * ny;
    var tdx = dx - cosA * nx, tdy = dy - cosA * ny, tl = Math.sqrt(tdx * tdx + tdy * tdy) || 1;
    var legal = Rules.legalTargets(G.state);
    return { x: px, y: py, hit: hit, nx: nx, ny: ny, power: cosA, tx: tdx / tl, ty: tdy / tl, tpower: tl, bad: legal.indexOf(hit.id) < 0 };
  }

  function predictedPocket() {
    var p = predict(G.state.balls, Math.cos(G.ang), Math.sin(G.ang)), t = table();
    var ox, oy, vx, vy;
    if (p.hit) { ox = p.hit.x; oy = p.hit.y; vx = p.nx; vy = p.ny; }
    else { var e = G.state.balls.filter(function (b) { return b.kind === 'eight'; })[0]; ox = e.x; oy = e.y; vx = 1; vy = 0; }
    var best = 0, bv = -1e9;
    t.mouths.forEach(function (m, i) {
      var mx = m.x - ox, my = m.y - oy, ml = Math.sqrt(mx * mx + my * my) || 1;
      var v = (mx * vx + my * vy) / ml - ml / 1000;
      if (v > bv) { bv = v; best = i; }
    });
    return best;
  }

  function guideLen() {
    if (G.kind === 'online') return 38;
    return profile.guide === 'full' ? 70 : 24;
  }

  // ---------------------------------------------------------------- shooting
  function buildShot() {
    var st = G.state;
    var shot = { dx: Math.cos(G.ang), dy: Math.sin(G.ang), power: G.power, spinX: G.spinX, spinY: G.spinY };
    if (st.inHand) shot.cue = { x: st.balls[0].x, y: st.balls[0].y };
    if (Rules.needsCall(st)) shot.called = G.called === null ? predictedPocket() : G.called;
    return P.quantizeShot(P.sanitizeShot(shot));
  }

  function shoot() {
    if (G.phase !== 'aim' || G.power < 0.02) return;
    var st = G.state;
    if (st.inHand && !Rules.placeOK(st, st.balls[0].x, st.balls[0].y)) { toast('Place the cue ball in a free spot', 'foul'); return; }
    var shot = buildShot();
    if (G.kind === 'online') NET.send({ t: 'shoot', shot: shot, seq: G.seq });
    startAnim(st, shot, null, G.kind === 'online');
  }

  function startAnim(pre, shot, auth, awaitAuth) {
    var balls = Rules.prepare(pre, shot);
    if (!balls) { if (auth) { setState(auth); } else toast('Illegal shot', 'foul'); return; }
    var sim = new P.Sim(Rules.tableOf(pre), balls);
    sim.strike(shot);
    G.anim = { pre: pre, shot: shot, sim: sim, auth: auth, awaitAuth: awaitAuth, ev: 0, waitStart: 0 };
    G.lastShot = { pre: pre, shot: shot };
    G.phase = 'anim'; G.clockEnd = 0; G.oppAim = null;
    setControls(false);
    $('#spin-pad').classList.add('hidden');
    Audio.cue(sim.events[0].speed);
  }

  function processEvents(sim, from) {
    for (var i = from; i < sim.events.length; i++) {
      var e = sim.events[i];
      if (e.type === 'hit') Audio.ball(e.speed);
      else if (e.type === 'rail') Audio.rail(e.speed);
      else if (e.type === 'pot') {
        Audio.pot();
        var b = sim.balls[e.a], pk = sim.t.pockets[e.pocket];
        G.sinking.push({ id: b.id, kind: b.kind, n: b.n, colour: b.colour, x: pk.x, y: pk.y, age: 0 });
      }
    }
    return sim.events.length;
  }

  function stepAnim(dt) {
    var a = G.anim;
    if (!a.sim.done) {
      // catch up faster if we're behind the server clock in online play
      var speed = G.kind === 'online' && a.auth && a.sim.time > 6 ? 2 : 1;
      a.sim.advance(dt * speed);
      a.ev = processEvents(a.sim, a.ev);
    }
    if (!a.sim.done) return;
    if (a.awaitAuth && !a.auth) {
      if (!a.waitStart) a.waitStart = performance.now();
      if (performance.now() - a.waitStart > 8000) { G.anim = null; toast('Connection slow — resyncing…'); }
      return;
    }
    var next = a.auth || Rules.resolve(a.pre, a.shot, a.sim.summary(), a.sim.balls);
    G.anim = null;
    if (G.kind === 'online') {
      G.seq++;
      if (G.pendingState) { next = G.pendingState.state; G.seq = G.pendingState.seq; G.pendingState = null; }
    }
    setState(next);
  }

  // ---------------------------------------------------------------- AI turn
  function stepAI() {
    if (G.aiGen) {
      var t0 = performance.now(), r;
      do { r = G.aiGen.next(); } while (!r.done && performance.now() - t0 < 10);
      if (r.done) {
        G.aiGen = null;
        var shot = P.quantizeShot(P.sanitizeShot(r.value));
        var target = Math.atan2(shot.dy, shot.dx);
        var delay = Math.max(0, 650 - (performance.now() - G.aiThinkStart));
        G.aiAnim = { shot: shot, from: G.ang, to: target, t0: performance.now() + delay };
        if (shot.cue && G.state.inHand) { G.state.balls[0].x = shot.cue.x; G.state.balls[0].y = shot.cue.y; }
        if (shot.called !== undefined) G.called = shot.called;
      }
      return;
    }
    var a = G.aiAnim;
    if (!a) return;
    var k = (performance.now() - a.t0) / 700;
    if (k < 0) return;
    var d = a.to - a.from;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    var e = Math.min(1, k); e = e * e * (3 - 2 * e);
    G.ang = a.from + d * e;
    if (k > 1) G.power = Math.min(a.shot.power, (k - 1) / 0.5 * a.shot.power);
    if (k > 1.7) { G.aiAnim = null; G.ang = a.to; startAnim(G.state, a.shot, null, false); }
  }

  // ---------------------------------------------------------------- input
  var drag = null;
  function evtWorld(e) { var r = cv.getBoundingClientRect(); return R.toWorld(e.clientX - r.left, e.clientY - r.top); }

  cv.addEventListener('pointerdown', function (e) {
    Audio.unlock();
    $('#spin-pad').classList.add('hidden'); $('#emote-bar').classList.add('hidden'); $('#menu').classList.add('hidden');
    if (G.phase !== 'aim') return;
    var w = evtWorld(e), st = G.state, t = table(), cue = st.balls[0];
    cv.setPointerCapture(e.pointerId);
    var dc = Math.sqrt((w.x - cue.x) * (w.x - cue.x) + (w.y - cue.y) * (w.y - cue.y));
    if (st.inHand && dc < t.R * 4) { drag = { type: 'place', good: { x: cue.x, y: cue.y } }; return; }
    if (Rules.needsCall(st)) {
      for (var i = 0; i < t.pockets.length; i++) {
        var p = t.pockets[i], dp = Math.sqrt((w.x - p.x) * (w.x - p.x) + (w.y - p.y) * (w.y - p.y));
        if (dp < p.r * 2.6) { G.called = i; Audio.ui(); sendAim(true); return; }
      }
    }
    drag = { type: 'aim' };
    aimToward(w);
  });
  cv.addEventListener('pointermove', function (e) {
    if (!drag || G.phase !== 'aim') return;
    var w = evtWorld(e), st = G.state;
    if (drag.type === 'place') {
      var t = table(), x = P.clamp(w.x, t.R, t.L - t.R), y = P.clamp(w.y, t.R, t.W - t.R);
      st.balls[0].x = x; st.balls[0].y = y;
      G.placeBad = !Rules.placeOK(st, x, y);
      if (!G.placeBad) drag.good = { x: x, y: y };
      sendAim();
    } else aimToward(w);
  });
  function endDrag() {
    if (drag && drag.type === 'place' && G.placeBad) {
      G.state.balls[0].x = drag.good.x; G.state.balls[0].y = drag.good.y; G.placeBad = false;
      if (!Rules.placeOK(G.state, drag.good.x, drag.good.y)) { var c = Rules.defaultCue(G.state); G.state.balls[0].x = c.x; G.state.balls[0].y = c.y; }
      sendAim(true);
    }
    drag = null;
  }
  cv.addEventListener('pointerup', endDrag);
  cv.addEventListener('pointercancel', endDrag);

  function aimToward(w) {
    var cue = G.state.balls[0], dx = w.x - cue.x, dy = w.y - cue.y;
    if (dx * dx + dy * dy < table().R * table().R * 0.25) return;
    G.ang = Math.atan2(dy, dx);
    if (Rules.needsCall(G.state) && G.called === null) G.called = predictedPocket();
    sendAim();
  }

  // power bar
  (function () {
    var el = $('#power'), track = el.querySelector('.ptrack'), d = null;
    el.addEventListener('pointerdown', function (e) {
      if (G.phase !== 'aim') return;
      Audio.unlock();
      el.setPointerCapture(e.pointerId);
      d = { y0: e.clientY, h: track.clientHeight };
    });
    el.addEventListener('pointermove', function (e) {
      if (!d) return;
      G.power = P.clamp((e.clientY - d.y0) / (d.h * 0.92), 0, 1);
      updatePowerUi(); sendAim();
    });
    function up() { if (!d) return; d = null; if (G.power >= 0.02) shoot(); else { G.power = 0; updatePowerUi(); } }
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', function () { d = null; G.power = 0; updatePowerUi(); });
  })();
  function updatePowerUi() {
    var pct = Math.round(G.power * 100);
    $('#power .pfill').style.height = pct + '%';
    $('#power .pcue').style.transform = 'translateY(' + (G.power * 92) + '%)';
  }

  // fine aim strip
  (function () {
    var el = $('#fine'), ridges = el.querySelector('.ridges'), d = null, off = 0;
    el.addEventListener('pointerdown', function (e) { if (G.phase !== 'aim') return; el.setPointerCapture(e.pointerId); d = { y: e.clientY }; });
    el.addEventListener('pointermove', function (e) {
      if (!d) return;
      var dy = e.clientY - d.y; d.y = e.clientY;
      G.ang += dy * 0.0016 * (R.rot ? -1 : 1);
      off = (off + dy) % 10; ridges.style.transform = 'translateY(' + off + 'px)';
      if (Rules.needsCall(G.state) && G.called === null) G.called = predictedPocket();
      sendAim();
    });
    el.addEventListener('pointerup', function () { d = null; });
    el.addEventListener('pointercancel', function () { d = null; });
  })();

  // spin
  $('#spin-btn').onclick = function () { if (G.phase === 'aim') $('#spin-pad').classList.toggle('hidden'); };
  (function () {
    var ball = $('#spin-pad .ball'), d = false;
    function set(e) {
      var r = ball.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1;
      var l = Math.sqrt(x * x + y * y), m = 0.82;
      if (l > m) { x = x / l * m; y = y / l * m; }
      G.spinX = x / m; G.spinY = -y / m;
      updateSpinUi(); sendAim();
    }
    ball.addEventListener('pointerdown', function (e) { ball.setPointerCapture(e.pointerId); d = true; set(e); });
    ball.addEventListener('pointermove', function (e) { if (d) set(e); });
    ball.addEventListener('pointerup', function () { d = false; });
    ball.addEventListener('dblclick', function () { G.spinX = G.spinY = 0; updateSpinUi(); });
  })();
  function updateSpinUi() {
    var pd = $('#spin-pad .dot'), bd = $('#spin-btn .dot');
    pd.style.left = (50 + G.spinX * 41) + '%'; pd.style.top = (50 - G.spinY * 41) + '%';
    bd.style.left = (50 + G.spinX * 38) + '%'; bd.style.top = (50 - G.spinY * 38) + '%';
  }

  // keyboard
  window.addEventListener('keydown', function (e) {
    if (!$('#game').classList.contains('active') || G.phase !== 'aim') return;
    if (e.target && e.target.tagName === 'INPUT') return;
    var step = e.shiftKey ? 0.0015 : 0.012;
    if (e.key === 'ArrowLeft') { G.ang -= step; sendAim(); e.preventDefault(); }
    else if (e.key === 'ArrowRight') { G.ang += step; sendAim(); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { G.power = P.clamp(G.power + 0.05, 0, 1); updatePowerUi(); sendAim(); e.preventDefault(); }
    else if (e.key === 'ArrowDown') { G.power = P.clamp(G.power - 0.05, 0, 1); updatePowerUi(); sendAim(); e.preventDefault(); }
    else if (e.key === ' ') { if (G.power < 0.02) { G.power = 0.5; updatePowerUi(); } shoot(); e.preventDefault(); }
  });

  // ---------------------------------------------------------------- HUD
  function updateHud() {
    var st = G.state;
    [0, 1].forEach(function (i) {
      var p = st.players[i], el = $('#pl' + i);
      el.classList.toggle('turn', st.turn === i && !st.over);
      el.querySelector('.pname').textContent = p.name;
      $('#av' + i + ' span').textContent = p.name.charAt(0).toUpperCase();
      $('#av' + i).style.background = i === 0 ? '#f5c542' : '#46c6d8';
      var sub = el.querySelector('.psub'), balls = el.querySelector('.pballs');
      balls.innerHTML = '';
      if (st.mode === '8ball') {
        sub.textContent = p.group ? (p.group === 'solids' ? 'Solids' : 'Stripes') + (Rules.onEight(st, i) ? ' · on the 8' : '') : (G.kind === 'online' ? 'Rating ' + G.ratings[i] : 'Open table');
        if (p.group) {
          st.balls.forEach(function (b) {
            if (Rules.groupOf(b) !== p.group) return;
            var d = document.createElement('i');
            var col = window.PCRender.ballColour(b);
            d.style.background = p.group === 'stripes' ? 'linear-gradient(#f7f5ee 0 25%,' + col + ' 25% 75%,#f7f5ee 75%)' : col;
            if (!b.on) d.className = 'gone';
            balls.appendChild(d);
          });
          if (Rules.onEight(st, i)) { var e = document.createElement('i'); e.style.background = '#111'; e.style.boxShadow = 'inset 0 0 0 3px #111, inset 0 0 0 6px #eee'; balls.appendChild(e); }
        }
      } else {
        sub.innerHTML = '<b>' + p.score + '</b>' + (st.turn === i && st.brk ? ' · break ' + st.brk : '');
      }
    });
    var msg = st.msg || '';
    if (st.mode !== '8ball' && !st.over) {
      var on = st.on === 'colour' ? 'any colour' : st.on;
      msg = 'On: ' + on + ' · ' + Rules.remainingPoints(st) + ' left';
    }
    $('#hud-msg').textContent = msg;
  }

  function updateClock() {
    var st = G.state; if (!st) return;
    [0, 1].forEach(function (i) {
      var av = $('#av' + i), c = av.querySelector('circle');
      var active = st.turn === i && !st.over && G.clockEnd > 0;
      var frac = active ? Math.min(1, Math.max(0, (G.clockEnd - performance.now()) / G.clockTotal)) : 0;
      c.style.strokeDashoffset = String(113.1 * (1 - frac));
      av.classList.toggle('low', active && frac < 0.25);
    });
    if (G.kind !== 'online' && G.phase === 'aim' && G.clockEnd && performance.now() > G.clockEnd) {
      G.clockEnd = 0;
      toast('Time!', 'foul');
      setState(Rules.timeout(G.state));
    }
  }

  // ---------------------------------------------------------------- menu & emotes
  $('#btn-menu').onclick = function () { $('#menu').classList.toggle('hidden'); syncMenu(); };
  function syncMenu() {
    $('#m-sound').textContent = 'Sound: ' + (profile.sound ? 'on' : 'off');
    $('#m-guide').textContent = 'Aim guide: ' + (G.kind === 'online' ? 'standard (online)' : profile.guide);
  }
  $('#m-sound').onclick = function () { profile.sound = !profile.sound; Audio.enabled = profile.sound; saveProfile(); syncMenu(); };
  $('#m-guide').onclick = function () { if (G.kind === 'online') return; profile.guide = profile.guide === 'full' ? 'short' : 'full'; saveProfile(); syncMenu(); };
  $('#m-close').onclick = function () { $('#menu').classList.add('hidden'); };
  $('#m-concede').onclick = function () {
    $('#menu').classList.add('hidden');
    if (!G.state || G.state.over || G.anim) return;
    if (G.kind === 'online') NET.send({ t: 'concede' });
    else setState(Rules.concede(G.state, G.me));
  };
  $('#m-quit').onclick = function () {
    $('#menu').classList.add('hidden');
    if (G.kind === 'online') { if (G.state && !G.state.over) NET.send({ t: 'concede' }); NET.send({ t: 'cancel' }); NET.forgetSeat(); }
    G.phase = 'idle'; G.state = null; G.anim = null; G.aiGen = null;
    show('home'); refreshHome();
  };
  (function () {
    var bar = $('#emote-bar');
    EMOTES.forEach(function (t, i) {
      var b = document.createElement('button'); b.textContent = t;
      b.onclick = function () { NET.send({ t: 'emote', id: i }); bubble(G.me, t); bar.classList.add('hidden'); };
      bar.appendChild(b);
    });
    $('#btn-emote').onclick = function () { bar.classList.toggle('hidden'); };
  })();
  function bubble(seat, text) {
    // seat 0 is always drawn on the left
    var el = $('#bubble' + seat);
    el.textContent = text; el.classList.add('show');
    clearTimeout(el._t); el._t = setTimeout(function () { el.classList.remove('show'); }, 2500);
  }

  // replay
  $('#btn-replay').onclick = startReplay;
  $('#btn-res-replay').onclick = function () { modal('result', false); startReplay(true); };
  function startReplay(fromResult) {
    if (!G.lastShot || G.anim || G.replay) return;
    var balls = Rules.prepare(G.lastShot.pre, G.lastShot.shot);
    if (!balls) return;
    var sim = new P.Sim(Rules.tableOf(G.lastShot.pre), balls);
    sim.strike(G.lastShot.shot);
    G.replay = { sim: sim, ev: 0, back: G.phase, fromResult: fromResult };
    G.phase = 'replay'; R.roll = {};
    setControls(false);
    toast('Replay', '', 1200);
  }

  // ---------------------------------------------------------------- results
  function endGame() {
    var st = G.state;
    G.phase = 'over'; G.clockEnd = 0;
    setControls(false);
    var won = G.kind === 'local' ? null : st.winner === G.me;
    var title, icon, stats = [];
    if (G.kind === 'local') { title = st.players[st.winner].name + ' wins!'; icon = '🏆'; }
    else {
      title = won ? 'You win!' : 'You lose';
      icon = won ? '🏆' : '🎱';
      var opp = G.ratings[1 - G.me], exp = 1 / (1 + Math.pow(10, (opp - profile.rating) / 400));
      var dr = Math.round(32 * ((won ? 1 : 0) - exp));
      var xp = won ? 60 : 20;
      if (st.mode !== '8ball') xp += Math.floor(st.players[G.me].score / 5);
      var before = level(profile.xp);
      profile.rating = Math.max(100, profile.rating + dr);
      profile.xp += xp; profile.games++;
      if (won) { profile.wins++; profile.streak++; profile.bestStreak = Math.max(profile.bestStreak, profile.streak); } else profile.streak = 0;
      if (st.best) profile.bestBreak = Math.max(profile.bestBreak, st.best[G.me] || 0);
      saveProfile();
      stats.push(['Rating', (dr >= 0 ? '+' : '') + dr]);
      stats.push(['XP', '+' + xp]);
      if (level(profile.xp) > before) { stats.push(['Level up!', level(profile.xp)]); setTimeout(function () { toast('Level ' + level(profile.xp) + '! New unlocks in Profile', 'good', 3000); }, 600); }
      if (profile.streak > 1) stats.push(['Streak', '🔥 ' + profile.streak]);
    }
    if (st.mode !== '8ball') stats.unshift(['Score', st.players[0].score + '–' + st.players[1].score]);
    if (won !== false) Audio.win(); else Audio.foul();
    setTimeout(function () {
      $('#res-icon').textContent = icon;
      $('#res-title').textContent = title;
      $('#res-reason').textContent = st.reason || '';
      $('#res-stats').innerHTML = stats.map(function (s) { return '<div><b>' + s[1] + '</b>' + s[0] + '</div>'; }).join('');
      $('#btn-rematch').disabled = false;
      $('#btn-rematch b').textContent = 'Rematch';
      $('#btn-res-replay').classList.toggle('hidden', !G.lastShot);
      modal('result', true);
    }, 900);
  }
  $('#btn-rematch').onclick = function () {
    if (G.kind === 'online') { NET.send({ t: 'rematch' }); $('#btn-rematch b').textContent = 'Waiting for opponent…'; $('#btn-rematch').disabled = true; }
    else startLocal(G.kind);
  };
  $('#btn-home').onclick = function () {
    modal('result', false);
    if (G.kind === 'online') { NET.send({ t: 'cancel' }); NET.forgetSeat(); }
    G.phase = 'idle'; G.state = null; show('home'); refreshHome();
  };

  // ---------------------------------------------------------------- online
  var lastAimSent = 0, aimDirty = false;
  function sendAim(force) {
    if (G.kind !== 'online' || G.phase !== 'aim') return;
    aimDirty = true;
    var now = performance.now();
    if (!force && now - lastAimSent < 50) return;
    lastAimSent = now; aimDirty = false;
    var cue = G.state.balls[0];
    NET.send({ t: 'aim', dx: Math.cos(G.ang), dy: Math.sin(G.ang), power: G.power, spinX: G.spinX, spinY: G.spinY, cue: G.state.inHand ? { x: cue.x, y: cue.y } : undefined, called: G.called === null ? undefined : G.called });
  }

  function openLobby() {
    show('lobby');
    $('#lobby-mode').textContent = Rules.MODES[profile.mode].label;
    $('#waiting').classList.add('hidden');
    NET.setHello(function () { return { name: profile.name, rating: profile.rating }; });
    NET.open();
  }
  NET.on('status', function (s) {
    var el = $('#net-status');
    el.textContent = s.text; el.className = 'net-status ' + (s.ok === true ? 'ok' : s.ok === false ? 'bad' : '');
  });
  NET.on('welcome', function (m) { $('#net-status').textContent = 'Connected · ' + m.online + ' online'; });
  $('#btn-quick').onclick = function () {
    NET.send({ t: 'quick', mode: profile.mode });
    waiting('Finding an opponent…', false);
  };
  $('#btn-create').onclick = function () { NET.send({ t: 'create', mode: profile.mode }); waiting('Creating table…', false); };
  $('#btn-join').onclick = function () {
    var c = $('#join-code').value.trim().toUpperCase();
    if (c.length < 4) return toast('Enter a room code');
    NET.send({ t: 'join', code: c });
    waiting('Joining ' + c + '…', false);
  };
  $('#btn-cancel').onclick = function () { NET.send({ t: 'cancel' }); $('#waiting').classList.add('hidden'); };
  $('#btn-copy').onclick = function () {
    var link = location.origin + location.pathname + '?room=' + $('#room-code').textContent;
    (navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject()).then(function () { toast('Invite link copied'); }, function () { prompt('Share this link', link); });
    if (navigator.share) navigator.share({ title: 'Pocket Clash', text: 'Play me at Pocket Clash!', url: link }).catch(function () { });
  };
  function waiting(text, share) {
    $('#waiting').classList.remove('hidden');
    $('#waiting-text').textContent = text;
    $('#room-share').classList.toggle('hidden', !share);
  }
  NET.on('room', function (m) {
    $('#room-code').textContent = m.room.code;
    $('#lobby-mode').textContent = Rules.MODES[m.room.mode].label;
    waiting('Waiting for your friend to join…', true);
  });
  NET.on('queued', function () { waiting('Finding an opponent…', false); });
  NET.on('error', function (m) {
    toast(m.msg, 'foul');
    if ($('#lobby').classList.contains('active')) $('#waiting').classList.add('hidden');
    if (m.sync) resync(m.sync);
  });
  function onlineStart(room) {
    G.kind = 'online'; G.mode = room.mode; G.me = room.you; G.seq = room.seq;
    G.ratings = room.players.map(function (p) { return p.rating; });
    G.lastShot = null;
    enterGame(room.state);
    setServerClock(room.clock);
    if (room.state.turn === G.me && !room.state.over) toast('You break!', 'good'); else if (!room.state.over) toast(room.players[1 - G.me].name + ' breaks');
  }
  NET.on('start', function (m) { onlineStart(m.room); });
  NET.on('resume', function (m) { onlineStart(m.room); toast('Reconnected'); });
  NET.on('sync', function (m) { resync(m.room); });
  function resync(room) {
    G.anim = null; G.seq = room.seq;
    G.state = null;
    setState(room.state, true);
    setServerClock(room.clock);
  }
  function setServerClock(ms) {
    if (!ms || ms <= 0) { G.clockEnd = 0; return; }
    G.clockTotal = Rules.MODES[G.mode].clock * 1000;
    G.clockEnd = performance.now() + ms;
    G.serverClock = true;
  }
  NET.on('shot', function (m) {
    if (G.kind !== 'online' || !G.state) return;
    if (G.anim && G.anim.awaitAuth && !G.anim.auth && m.seq === G.seq + 1) {
      // our own shot echoed back by the server
      G.anim.auth = m.state;
      G.pendingClock = performance.now() + (m.clock || 0);
      return;
    }
    if (m.seq !== G.seq + 1 || G.anim) { G.pendingState = null; G.anim = null; G.seq = m.seq; G.state = null; setState(m.state, true); setServerClock(m.clock); return; }
    if (G.replay) { G.replay = null; }
    G.pendingClock = performance.now() + (m.clock || 0);
    startAnim(G.state, m.shot, m.state, false);
  });
  NET.on('state', function (m) {
    if (G.kind !== 'online') return;
    if (G.anim) { G.pendingState = { state: m.state, seq: m.seq }; G.pendingClock = performance.now() + (m.clock || 0); return; }
    G.seq = m.seq;
    setState(m.state);
    setServerClock(m.clock);
  });
  NET.on('aim', function (m) {
    if (G.kind !== 'online' || G.phase !== 'wait') return;
    G.oppAim = m;
    if (m.cue && G.state.inHand) { G.state.balls[0].x = m.cue.x; G.state.balls[0].y = m.cue.y; }
    if (m.called !== undefined) G.called = m.called;
  });
  NET.on('emote', function (m) { if (m.seat !== G.me) bubble(m.seat, EMOTES[m.id] || '👋'); });
  NET.on('opp', function (m) {
    if (m.left) toast('Opponent left the table');
    else if (m.connected) toast('Opponent reconnected', 'good');
    else toast('Opponent disconnected — waiting ' + Math.round((m.grace || 60000) / 1000) + 's', 'foul', 4000);
  });
  NET.on('rematch', function (m) { if (m.seat !== G.me) toast('Opponent wants a rematch!', 'good', 3000); });

  // ---------------------------------------------------------------- main loop
  var lastT = performance.now();
  function frame(now) {
    var dt = Math.min(0.1, (now - lastT) / 1000); lastT = now;
    if (G.state && $('#game').classList.contains('active')) {
      R.layout(table(), G.state.mode, profile.felt);
      if (G.anim) stepAnim(dt);
      if (G.anim === null && G.pendingClock !== undefined && G.phase !== 'anim') { setServerClock(G.pendingClock - performance.now()); G.pendingClock = undefined; }
      if (G.phase === 'ai') stepAI();
      if (aimDirty && G.phase === 'aim') sendAim();
      var balls = G.state.balls, aim = null;
      if (G.replay) {
        var rp = G.replay;
        if (!rp.sim.done) { rp.sim.advance(dt); rp.ev = processEvents(rp.sim, rp.ev); }
        balls = rp.sim.balls;
        if (rp.sim.done) {
          rp.hold = (rp.hold || 0) + dt;
          if (rp.hold > 0.8) {
            G.replay = null; G.phase = rp.back; R.roll = {};
            setControls(G.phase === 'aim');
            if (rp.fromResult) modal('result', true);
          }
        }
      } else if (G.anim) balls = G.anim.sim.balls;
      else if (G.phase === 'aim' || G.phase === 'ai') {
        var dx = Math.cos(G.ang), dy = Math.sin(G.ang);
        aim = { dx: dx, dy: dy, power: G.power, showGuide: G.phase === 'aim' || (G.aiAnim && G.kind === 'ai'), guideLen: guideLen(), pred: predict(balls, dx, dy) };
        if (G.phase === 'ai' && !G.aiAnim) aim = null;
      } else if (G.phase === 'wait' && G.oppAim) {
        // smooth the opponent's streamed aim
        var target = Math.atan2(G.oppAim.dy, G.oppAim.dx), d = target - G.ang;
        while (d > Math.PI) d -= Math.PI * 2;
        while (d < -Math.PI) d += Math.PI * 2;
        G.ang += d * Math.min(1, dt * 14);
        G.power += (G.oppAim.power - G.power) * Math.min(1, dt * 14);
        var ddx = Math.cos(G.ang), ddy = Math.sin(G.ang);
        aim = { dx: ddx, dy: ddy, power: G.power, showGuide: true, guideLen: 20, pred: predict(balls, ddx, ddy) };
      }
      G.sinking.forEach(function (s) { s.age += dt; });
      G.sinking = G.sinking.filter(function (s) { return s.age < 0.4; });
      var st = G.state;
      R.draw({
        balls: balls, aim: aim, sinking: G.sinking, cueSkin: profile.cue,
        zone: !G.anim && !G.replay && st.inHand && !st.over && G.phase !== 'over' ? st.inHand : null,
        placeBad: G.placeBad, needsCall: !G.anim && !G.replay && Rules.needsCall(st) && (G.phase === 'aim' || G.phase === 'wait' || G.phase === 'ai'),
        called: G.called, legal: G.phase === 'aim' ? Rules.legalTargets(st) : null, showHints: G.kind !== 'online' && profile.guide === 'full'
      });
      updateClock();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  window.addEventListener('resize', function () { R.key = ''; });

  // ---------------------------------------------------------------- boot
  refreshHome();
  var qRoom = new URLSearchParams(location.search).get('room');
  if (qRoom && NET.available()) {
    openLobby();
    $('#join-code').value = qRoom.toUpperCase();
    setTimeout(function () { NET.send({ t: 'join', code: qRoom.toUpperCase() }); waiting('Joining ' + qRoom.toUpperCase() + '…', false); }, 300);
    history.replaceState(null, '', location.pathname);
  } else if (sessionStorage.getItem('pc_token') && NET.available()) {
    // rejoin a live online game after a refresh
    NET.setHello(function () { return { name: profile.name, rating: profile.rating }; });
    NET.open();
  }
  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) navigator.serviceWorker.register('sw.js').catch(function () { });
  window.PocketClash = G; // handy for debugging
})();
