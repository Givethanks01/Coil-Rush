/* Pocket Clash — game feel: particles, shot callouts, screen shake, confetti, haptics. */
(function () {
  'use strict';
  var parts = [], floats = [], shake = 0, shakeT = 0;

  function rand(a, b) { return a + Math.random() * (b - a); }

  var FX = {
    /** chalk puff where the cue tip meets the ball */
    chalk: function (x, y, dx, dy, power) {
      for (var i = 0; i < 10 + power * 14; i++) {
        var a = Math.atan2(-dy, -dx) + rand(-1.1, 1.1), sp = rand(4, 22) * (0.4 + power);
        parts.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: rand(0.25, 0.55), age: 0, r: rand(0.25, 0.7), col: '120,170,230', drag: 4 });
      }
    },
    /** sparks on a hard ball-ball hit */
    hit: function (x, y, speed) {
      if (speed < 160) return;
      var n = Math.min(14, (speed - 140) / 30);
      for (var i = 0; i < n; i++) {
        var a = rand(0, Math.PI * 2), sp = rand(10, 40);
        parts.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: rand(0.12, 0.3), age: 0, r: rand(0.15, 0.35), col: '255,250,230', drag: 6 });
      }
      parts.push({ ring: true, x: x, y: y, life: 0.22, age: 0, r: 2, grow: 30, col: '255,255,255' });
    },
    /** golden burst at a pocket */
    pocket: function (x, y, big) {
      parts.push({ ring: true, x: x, y: y, life: 0.45, age: 0, r: 3, grow: big ? 40 : 22, col: '245,197,66' });
      for (var i = 0; i < (big ? 26 : 12); i++) {
        var a = rand(0, Math.PI * 2), sp = rand(8, big ? 55 : 30);
        parts.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: rand(0.3, 0.7), age: 0, r: rand(0.25, 0.6), col: '255,214,102', drag: 3 });
      }
    },
    /** "+5" style text that floats up from a spot on the table (world coords) */
    float: function (x, y, text, col) { floats.push({ x: x, y: y, text: text, col: col || '#f5c542', age: 0, life: 1.1 }); },
    shake: function (amount) { shake = Math.max(shake, amount); shakeT = 0; },
    shakeOffset: function () {
      if (shake < 0.2) return { x: 0, y: 0 };
      return { x: rand(-shake, shake), y: rand(-shake, shake) };
    },
    update: function (dt) {
      shake *= Math.pow(0.0015, dt); shakeT += dt;
      parts.forEach(function (p) {
        p.age += dt;
        if (!p.ring) { p.x += p.vx * dt; p.y += p.vy * dt; var k = Math.exp(-p.drag * dt); p.vx *= k; p.vy *= k; }
      });
      parts = parts.filter(function (p) { return p.age < p.life; });
      floats.forEach(function (f) { f.age += dt; });
      floats = floats.filter(function (f) { return f.age < f.life; });
    },
    /** draw particles in world space (ctx already transformed) */
    drawWorld: function (c) {
      parts.forEach(function (p) {
        var k = 1 - p.age / p.life;
        if (p.ring) {
          c.strokeStyle = 'rgba(' + p.col + ',' + (k * 0.8) + ')'; c.lineWidth = 0.5 * k + 0.1;
          c.beginPath(); c.arc(p.x, p.y, p.r + p.grow * (p.age / p.life), 0, Math.PI * 2); c.stroke();
        } else {
          c.fillStyle = 'rgba(' + p.col + ',' + k + ')';
          c.beginPath(); c.arc(p.x, p.y, p.r * (0.5 + k * 0.5), 0, Math.PI * 2); c.fill();
        }
      });
    },
    /** draw floating texts in screen space; toScreen maps world->css px */
    drawScreen: function (c, toScreen) {
      floats.forEach(function (f) {
        var p = toScreen(f.x, f.y), k = f.age / f.life;
        c.globalAlpha = k < 0.7 ? 1 : (1 - k) / 0.3;
        var sc = k < 0.15 ? 0.6 + k / 0.15 * 0.5 : 1.1 - Math.min(0.1, (k - 0.15));
        c.font = '800 ' + Math.round(22 * sc) + 'px system-ui, sans-serif';
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.lineWidth = 4; c.strokeStyle = 'rgba(0,0,0,0.65)';
        c.strokeText(f.text, p.x, p.y - k * 46);
        c.fillStyle = f.col; c.fillText(f.text, p.x, p.y - k * 46);
        c.globalAlpha = 1;
      });
    },
    busy: function () { return parts.length > 0 || floats.length > 0; },
    clear: function () { parts = []; floats = []; shake = 0; },
    /** big centre-screen callout */
    callout: function (text, sub, tone) {
      var el = document.createElement('div');
      el.className = 'callout ' + (tone || '');
      el.innerHTML = '<b></b>' + (sub ? '<small></small>' : '');
      el.querySelector('b').textContent = text;
      if (sub) el.querySelector('small').textContent = sub;
      var host = document.getElementById('callouts');
      // stack if several fire at once
      var n = host.children.length;
      el.style.top = (34 + n * 9) + '%';
      host.appendChild(el);
      setTimeout(function () { el.remove(); }, 1900);
    },
    buzz: function (pattern) { try { if (navigator.vibrate) navigator.vibrate(pattern); } catch (e) { /* ignore */ } },
    /** full-screen confetti burst */
    confetti: function (ms) {
      var cv = document.getElementById('confetti'), c = cv.getContext('2d');
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; cv.style.display = 'block';
      var cols = ['#f5c542', '#2fd27a', '#ff5d5d', '#46c6d8', '#ffffff', '#b57bff'];
      var bits = [];
      for (var i = 0; i < 160; i++) bits.push({
        x: rand(0, innerWidth), y: rand(-innerHeight * 0.6, -10), vx: rand(-60, 60), vy: rand(120, 320),
        r: rand(0, 6.28), vr: rand(-8, 8), w: rand(6, 11), h: rand(3, 6), col: cols[i % cols.length]
      });
      var t0 = performance.now(), last = t0;
      (function tick(now) {
        var dt = Math.min(0.05, (now - last) / 1000); last = now;
        c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, innerWidth, innerHeight);
        bits.forEach(function (b) {
          b.x += b.vx * dt + Math.sin(now / 300 + b.r) * 20 * dt; b.y += b.vy * dt; b.r += b.vr * dt;
          c.save(); c.translate(b.x, b.y); c.rotate(b.r); c.fillStyle = b.col; c.fillRect(-b.w / 2, -b.h / 2, b.w, b.h * Math.abs(Math.cos(b.r * 1.7)) + 1); c.restore();
        });
        if (now - t0 < (ms || 3200)) requestAnimationFrame(tick);
        else { c.clearRect(0, 0, innerWidth, innerHeight); cv.style.display = 'none'; }
      })(t0);
    }
  };

  window.PCFX = FX;
})();
