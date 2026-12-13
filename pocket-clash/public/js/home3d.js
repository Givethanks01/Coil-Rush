/* Pocket Clash — 3D home screen: a live table that breaks on a loop, 3D ball icons
 * for the modes, 3D snapshots of each venue's table, and tilting cards. */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var P = window.PCPhysics, Rules = window.PCRules, R3 = window.PCRender3D, T = window.THREE;
  var data = window.PocketClashData || {};

  // ---------------------------------------------------------------- tilting cards
  function tilt(el) {
    el.classList.add('tilt');
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      el.style.setProperty('--rx', (-y * 10).toFixed(2) + 'deg');
      el.style.setProperty('--ry', (x * 12).toFixed(2) + 'deg');
      el.style.setProperty('--gx', ((x + 0.5) * 100).toFixed(0) + '%');
      el.style.setProperty('--gy', ((y + 0.5) * 100).toFixed(0) + '%');
    });
    function reset() { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); }
    el.addEventListener('pointerleave', reset);
    el.addEventListener('pointerup', reset);
    el.addEventListener('pointercancel', reset);
  }
  function tiltAll() { $$('#home .mode, #home .venue, #home .feature, #home .play.big, #home .daily, #home .guide-pick button').forEach(function (el) { if (!el.classList.contains('tilt')) tilt(el); }); }
  tiltAll();
  new MutationObserver(tiltAll).observe($('#home'), { childList: true, subtree: true });

  if (!R3 || !T || !R3.supported()) return;

  function profile() { try { return JSON.parse(localStorage.getItem('pc_profile_v1')) || {}; } catch (e) { return {}; } }

  // ---------------------------------------------------------------- 3D ball icons
  (function icons() {
    var size = 160, rnd = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
    rnd.setSize(size, size, false); rnd.outputEncoding = T.sRGBEncoding;
    rnd.toneMapping = T.ACESFilmicToneMapping; rnd.toneMappingExposure = 1.1;
    var sc = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 1, 100);
    cam.position.set(0, 0, 9.5); cam.lookAt(0, 0, 0);
    sc.add(new T.HemisphereLight(0xffffff, 0x223322, 0.7));
    var key = new T.DirectionalLight(0xffffff, 1.0); key.position.set(-3, 4, 5); sc.add(key);
    var rim = new T.DirectionalLight(0xbfe0ff, 0.5); rim.position.set(4, -2, -3); sc.add(rim);
    var mesh = new T.Mesh(new T.SphereGeometry(2.1, 48, 32), new T.MeshPhongMaterial({ shininess: 120, specular: 0x777777 }));
    sc.add(mesh);
    var texer = { texCache: {} };
    function shot(b, rx, ry) {
      mesh.material.map = R3.Renderer.prototype.ballTex.call(texer, b); mesh.material.needsUpdate = true;
      mesh.rotation.set(rx || 0, ry || 0, 0);
      // number disc at u=0.25 faces +Z by default: that is towards the camera
      mesh.rotation.y += -Math.PI / 2 + Math.PI / 2;
      rnd.render(sc, cam);
      return rnd.domElement.toDataURL('image/png');
    }
    var imgs = {
      '8ball': shot({ kind: 'eight', n: 8, id: 8 }, 0.15, -0.2),
      fusion: shot({ kind: 'stripe', n: 11, label: 'F', id: 11 }, 0.18, 0.12),
      snooker: shot({ kind: 'red', id: 1 }, 0.2, 0.5)
    };
    $$('#modes .mode').forEach(function (b) {
      var mi = b.querySelector('.mi'); if (!mi || !imgs[b.dataset.mode]) return;
      mi.classList.add('mi3d'); mi.style.backgroundImage = 'url(' + imgs[b.dataset.mode] + ')';
    });
    rnd.dispose(); rnd.forceContextLoss && rnd.forceContextLoss();
  })();

  // ---------------------------------------------------------------- live hero table
  var host = $('#hero3d'), cv = $('#hero-cv');
  if (!host || !cv) return;
  var R = new R3.Renderer(cv);
  R.view = 'orbit';
  R.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  var st, sim = null, wait = 0, angle = 0.6;

  function tableStyle() { var p = profile(); return { felt: p.felt || 'emerald', frame: p.frame || 'f-walnut' }; }

  function rack() {
    st = Rules.newGame('8ball', (Math.random() * 2147483647) | 0, ['A', 'B']);
    var cue = Rules.defaultCue(st), apex = null;
    st.balls.forEach(function (b) { if (b.id && (!apex || b.x < apex.x)) apex = b; });
    var dx = apex.x - cue.x, dy = apex.y - cue.y + (Math.random() - 0.5) * 1.2, l = Math.hypot(dx, dy);
    var shot = { dx: dx / l, dy: dy / l, power: 0.9 + Math.random() * 0.1, spinX: 0, spinY: Math.random() * 0.6 - 0.3, cue: cue };
    var balls = Rules.prepare(st, shot);
    sim = new P.Sim(Rules.tableOf(st), balls);
    R.resetBalls();
    wait = -1.2; // show the rack for a moment before the break
    sim.pendingShot = shot;
  }

  // 3D snapshots of each venue's table for the venue cards
  var venueArt = {};
  function snapVenues() {
    var V = data.VENUES || [];
    var t = P.TABLES.pool, w = 360, h = 190;
    cv.style.width = w + 'px'; cv.style.height = h + 'px';
    V.forEach(function (v, i) {
      R.key = '';
      R.layout(t, '8ball', v.felt, v.frame);
      var s = Rules.newGame('8ball', 7 + i, ['A', 'B']), cue = Rules.defaultCue(s);
      s.balls[0].x = cue.x; s.balls[0].y = cue.y;
      R.resetBalls();
      R.draw({ balls: s.balls, cam: { mode: 'orbit', a: 0.55 + i * 0.35, r: 230, h: 150 }, dt: 0 });
      R.draw({ balls: s.balls, cam: { mode: 'orbit', a: 0.55 + i * 0.35, r: 230, h: 150 }, dt: 1 });
      venueArt[i] = R.gl.toDataURL('image/jpeg', 0.85);
    });
    cv.style.width = ''; cv.style.height = '';
    R.key = '';
    applyVenueArt();
  }
  function applyVenueArt() {
    $$('#venues .venue').forEach(function (b) {
      var a = venueArt[+b.dataset.v], art = b.querySelector('.art');
      if (a && art && !art.classList.contains('art3d')) {
        art.classList.add('art3d');
        art.style.backgroundImage = 'url(' + a + ')';
        art.querySelectorAll('i').forEach(function (i) { i.style.display = 'none'; });
      }
    });
  }
  new MutationObserver(applyVenueArt).observe($('#venues'), { childList: true });

  var last = performance.now();
  function loop(now) {
    requestAnimationFrame(loop);
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!$('#home').classList.contains('active') || document.hidden) return;
    var ts = tableStyle();
    R.layout(P.TABLES.pool, '8ball', ts.felt, ts.frame);
    if (!sim) rack();
    if (wait < 0) { wait += dt; if (wait >= 0) { sim.strike(sim.pendingShot); window.PCAudio && window.PCAudio.enabled && 0; } }
    else if (!sim.done) sim.advance(dt);
    else { wait += dt; if (wait > 2.2) { sim = null; } }
    angle += dt * 0.12;
    R.draw({ balls: sim ? sim.balls : st.balls, cam: { mode: 'orbit', a: angle, r: 250, h: 165 }, dt: dt });
  }
  try { if (host.clientWidth) snapVenues(); } catch (e) { /* snapshots are cosmetic */ }
  requestAnimationFrame(loop);
  host.addEventListener('click', function () { var b = $('.venue[data-v="0"]'); if (b) b.click(); });
})();
