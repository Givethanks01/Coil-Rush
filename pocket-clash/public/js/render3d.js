/* Pocket Clash — WebGL 3D renderer (three.js). Same interface as the 2D Renderer:
 * layout(), draw(scene), toWorld(px, py), toScreen(x, y), roll, rot, key, spheres.reset().
 * Physics stays 2D (x along the table, y across); here x -> X, y -> Z, Y is up. */
(function () {
  'use strict';
  var T = window.THREE;
  if (!T) return;
  var R2 = window.PCRender;

  function Renderer3D(overlay) {
    this.cv = overlay; // the 2D canvas stays on top for input and screen effects
    this.ctx = overlay.getContext('2d');
    var gl = document.createElement('canvas');
    gl.className = 'gl3d';
    overlay.parentNode.insertBefore(gl, overlay);
    this.gl = gl;
    this.renderer = new T.WebGLRenderer({ canvas: gl, antialias: true, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = T.PCFSoftShadowMap;
    this.renderer.outputEncoding = T.sRGBEncoding;
    this.renderer.toneMapping = T.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.85;
    this.scene = new T.Scene();
    this.scene.background = new T.Color(0x050806);
    this.scene.fog = new T.Fog(0x050806, 420, 1100);
    this.camera = new T.PerspectiveCamera(40, 1, 1, 3000);
    this.ray = new T.Raycaster();
    this.roll = {};
    this.key = '';
    this.view = '3d';
    this.balls = {};
    this.texCache = {};
    var self = this;
    this.spheres = { reset: function () { self.resetBalls(); } };
    this.addLights();
  }

  Renderer3D.prototype.addLights = function () {
    var s = this.scene;
    s.add(new T.HemisphereLight(0xfff6e0, 0x0a0f0b, 0.35));
    var spot = new T.SpotLight(0xfff1d0, 1.0, 0, Math.PI / 4.2, 0.7, 0);
    spot.position.set(0, 260, 0);
    spot.castShadow = true;
    spot.shadow.mapSize.set(1536, 1536);
    spot.shadow.camera.near = 100; spot.shadow.camera.far = 400;
    spot.shadow.bias = -0.0004;
    s.add(spot); s.add(spot.target);
    this.spot = spot;
    var fill = new T.DirectionalLight(0xbfd8ff, 0.12);
    fill.position.set(-200, 160, 150);
    s.add(fill);
  };

  // ---------------------------------------------------------------- textures
  function canvasTex(w, h, paint) {
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    paint(c.getContext('2d'), w, h);
    var t = new T.CanvasTexture(c);
    t.encoding = T.sRGBEncoding;
    t.anisotropy = 4;
    return t;
  }
  Renderer3D.prototype.ballTex = function (b) {
    var col = R2.ballColour(b), key = b.kind + '|' + (b.n || '') + '|' + col + '|' + (b.label || '');
    if (this.texCache[key]) return this.texCache[key];
    var tex = canvasTex(512, 256, function (c, w, h) {
      var stripe = b.kind === 'stripe';
      c.fillStyle = stripe || b.kind === 'cue' ? '#f4f1e6' : col; c.fillRect(0, 0, w, h);
      if (stripe) { c.fillStyle = col; c.fillRect(0, h * 0.27, w, h * 0.46); }
      if (b.kind === 'cue') {
        c.fillStyle = '#d32020';
        [[0.25, 0.5], [0.75, 0.5], [0, 0.5], [0.5, 0.5]].forEach(function (p) { c.beginPath(); c.arc(p[0] * w, p[1] * h, 9, 0, Math.PI * 2); c.fill(); });
      }
      var num = b.label || b.n || (b.kind === 'eight' ? 8 : 0);
      if (num) {
        [0.25, 0.75].forEach(function (u) {
          c.fillStyle = '#f7f4ea'; c.beginPath(); c.arc(u * w, h / 2, h * 0.16, 0, Math.PI * 2); c.fill();
          c.fillStyle = '#111'; c.font = 'bold ' + Math.round(h * (num > 9 ? 0.17 : 0.2)) + 'px system-ui, sans-serif';
          c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(num), u * w, h / 2 + h * 0.012);
        });
      }
    });
    this.texCache[key] = tex;
    return tex;
  };
  function feltTex(F) {
    return canvasTex(512, 256, function (c, w, h) {
      var g = c.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * 0.6);
      g.addColorStop(0, F[0]); g.addColorStop(1, F[1]);
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      var id = c.getImageData(0, 0, w, h), d = id.data;
      for (var i = 0; i < d.length; i += 4) { var n = (Math.random() - 0.5) * 14; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
      c.putImageData(id, 0, 0);
    });
  }
  function woodTex(FR) {
    return canvasTex(512, 64, function (c, w, h) {
      var g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, FR.wood[0]); g.addColorStop(0.5, FR.wood[1]); g.addColorStop(1, FR.wood[2]);
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      if (FR.grain) {
        c.globalAlpha = FR.grain * 1.6;
        for (var i = 0; i < 40; i++) {
          c.strokeStyle = i % 3 ? '#000' : '#fff'; c.lineWidth = 1;
          var y = Math.random() * h; c.beginPath(); c.moveTo(0, y);
          c.bezierCurveTo(w * 0.3, y + (Math.random() - 0.5) * 8, w * 0.7, y + (Math.random() - 0.5) * 8, w, y + (Math.random() - 0.5) * 4); c.stroke();
        }
      }
    });
  }

  // ---------------------------------------------------------------- table
  Renderer3D.prototype.layout = function (table, mode, felt, frame) {
    var w = this.cv.clientWidth, h = this.cv.clientHeight, dpr = Math.min(window.devicePixelRatio || 1, 2);
    var key = [w, h, dpr, table.name, mode, felt, frame, this.view].join('|');
    if (key === this.key) return;
    var rebuild = !this.tableKey || this.tableKey !== [table.name, mode, felt, frame].join('|');
    this.key = key;
    this.w = w; this.h = h; this.dpr = dpr;
    this.cv.width = Math.round(w * dpr); this.cv.height = Math.round(h * dpr);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.table = table; this.mode = mode;
    this.rot = h > w * 1.05;
    if (rebuild) { this.tableKey = [table.name, mode, felt, frame].join('|'); this.buildTable(table, mode, felt, frame); }
    this.fitCamera();
  };

  Renderer3D.prototype.buildTable = function (t, mode, felt, frame) {
    if (this.tableGroup) { this.scene.remove(this.tableGroup); }
    if (this.ballGroup) { this.scene.remove(this.ballGroup); }
    var g = new T.Group(), L = t.L, W = t.W, R = t.R;
    var F = R2.FELTS[felt] || R2.FELTS.royal, FR = R2.FRAMES[frame] || R2.FRAMES['f-walnut'], M = R2.METALS[FR.metal];
    var cush = R * 1.3, rail = R * 4.2, ch = R * 1.35, rh = R * 1.6;
    function X(x) { return x - L / 2; }
    function Z(y) { return y - W / 2; }
    var feltMat = new T.MeshLambertMaterial({ map: feltTex(F) });
    var cushMat = new T.MeshLambertMaterial({ color: new T.Color(F[1]).multiplyScalar(0.85) });
    var woodMat = new T.MeshPhongMaterial({ map: woodTex(FR), shininess: FR.lacquer ? 30 : 14, specular: 0x0c0c0c });
    var metalMat = new T.MeshPhongMaterial({ color: new T.Color(M[2]), specular: new T.Color(M[2]), shininess: 30, emissive: FR.glow ? new T.Color(FR.glow).multiplyScalar(0.35) : 0x000000 });
    var black = new T.MeshBasicMaterial({ color: 0x020202 });
    // real openings: every table surface is cut away inside each pocket mouth
    // Visible pocket openings. Corner pockets sit on their capture circle; side pockets are cut
    // back into the rail as a clean half-round notch whose front edge sits just behind the
    // cushion noses, so the playing surface keeps a straight edge across the mouth.
    var sideHalf = L / 2 - t.segs[0][2];
    var vis = t.pockets.map(function (p) {
      if (p.corner) return { x: X(p.x), z: Z(p.y), r: p.r * 1.06 };
      var vr = sideHalf * 1.02, off = R * 0.12 + vr;
      return { x: X(p.x), z: p.y < W / 2 ? Z(-off) : Z(W + off), r: vr };
    });
    var pc = vis.map(function (v) { return new T.Vector3(v.x, v.z, v.r); });
    while (pc.length < 6) pc.push(new T.Vector3(9999, 9999, 0));
    function holeify(mat) {
      mat.onBeforeCompile = function (sh) {
        sh.uniforms.pcPockets = { value: pc };
        sh.vertexShader = 'varying vec3 vPCW;\n' + sh.vertexShader.replace('#include <project_vertex>',
          '#include <project_vertex>\n vPCW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
        sh.fragmentShader = 'varying vec3 vPCW;\nuniform vec3 pcPockets[6];\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>',
          '#include <clipping_planes_fragment>\n if (vPCW.y > -1.95) { for (int i = 0; i < 6; i++) { vec3 q = pcPockets[i]; if (distance(vPCW.xz, q.xy) < q.z) discard; } }');
      };
      mat.customProgramCacheKey = function () { return 'pcHole'; };
      return mat;
    }
    holeify(feltMat); holeify(cushMat); holeify(woodMat);
    // bed
    var bed = new T.Mesh(new T.BoxGeometry(L + cush * 2, 4, W + cush * 2), feltMat);
    bed.position.set(0, -2, 0); bed.receiveShadow = true; bed.castShadow = true; g.add(bed);
    // cushions along the six rail segments
    t.segs.slice(0, 6).forEach(function (sg) {
      var x0 = sg[0], y0 = sg[1], x1 = sg[2], y1 = sg[3], len = Math.hypot(x1 - x0, y1 - y0);
      var horiz = Math.abs(y1 - y0) < 1e-6;
      var box = new T.Mesh(new T.BoxGeometry(horiz ? len : cush, ch, horiz ? cush : len), cushMat);
      var ox = horiz ? 0 : (x0 < L / 2 ? -cush / 2 : cush / 2), oz = horiz ? (y0 < W / 2 ? -cush / 2 : cush / 2) : 0;
      box.position.set(X((x0 + x1) / 2) + ox, ch / 2, Z((y0 + y1) / 2) + oz);
      box.receiveShadow = true; box.castShadow = false; g.add(box);
      // bright nose line
      var nose = new T.Mesh(new T.BoxGeometry(horiz ? len : 0.35, 0.3, horiz ? 0.35 : len), holeify(new T.MeshLambertMaterial({ color: new T.Color(F[0]) })));
      nose.position.set(X((x0 + x1) / 2) + (horiz ? 0 : (x0 < L / 2 ? -0.17 : 0.17)), ch * 0.72, Z((y0 + y1) / 2) + (horiz ? (y0 < W / 2 ? -0.17 : 0.17) : 0));
      g.add(nose);
    });
    // jaws (thin cushion blocks along each jaw segment)
    // side-pocket facings: the cushion ends are cut at the jaw angle (solid wedges, no thin walls)
    t.segs.slice(14, 18).forEach(function (sg) {
      var x0 = sg[0], y0 = sg[1], x1 = sg[2], y1 = sg[3], dep = Math.abs(y1 - y0), k = cush / dep;
      var bx = x0 + (x1 - x0) * k, by = y0 + (y1 - y0) * k, out = x1 > x0 ? -1 : 1;
      var sh = new T.Shape();
      sh.moveTo(X(x0), Z(y0)); sh.lineTo(X(bx), Z(by)); sh.lineTo(X(x0) + out * cush * 0.6, Z(by)); sh.lineTo(X(x0) + out * cush * 0.6, Z(y0)); sh.closePath();
      var w = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: ch, bevelEnabled: false }), cushMat);
      w.rotation.x = Math.PI / 2; w.position.y = ch; w.receiveShadow = true; g.add(w);
    });
    t.segs.slice(6, 14).forEach(function (sg) {
      var x0 = sg[0], y0 = sg[1], x1 = sg[2], y1 = sg[3], len = Math.hypot(x1 - x0, y1 - y0);
      var j = new T.Mesh(new T.BoxGeometry(len, ch, 0.9), cushMat);
      j.position.set(X((x0 + x1) / 2), ch / 2, Z((y0 + y1) / 2));
      j.rotation.y = -Math.atan2(y1 - y0, x1 - x0);
      g.add(j);
    });
    // wooden rails
    var ow = L + (cush + rail) * 2, od = W + (cush + rail) * 2;
    [[0, -(W / 2 + cush + rail / 2), ow, rail], [0, W / 2 + cush + rail / 2, ow, rail], [-(L / 2 + cush + rail / 2), 0, rail, W + cush * 2], [L / 2 + cush + rail / 2, 0, rail, W + cush * 2]].forEach(function (r) {
      var m = new T.Mesh(new T.BoxGeometry(r[2], rh, r[3]), woodMat);
      m.position.set(r[0], rh / 2, r[1]); m.castShadow = true; m.receiveShadow = true; g.add(m);
    });
    // skirt / body and legs
    var body = new T.Mesh(new T.BoxGeometry(ow * 0.97, 24, od * 0.97), woodMat);
    body.position.set(0, -14, 0); body.castShadow = true; g.add(body);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) {
      var leg = new T.Mesh(new T.CylinderGeometry(6, 4.5, 60, 16), woodMat);
      leg.position.set(s[0] * (ow / 2 - 14), -55, s[1] * (od / 2 - 14)); g.add(leg);
    });
    // floor
    var floor = new T.Mesh(new T.PlaneGeometry(3000, 3000), new T.MeshLambertMaterial({ color: 0x0b0806 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -85; floor.receiveShadow = true; g.add(floor);
    // pockets: a leather-lined well that fades to black, with metal caps on the outer edge only
    var linerMat = new T.MeshLambertMaterial({ vertexColors: true, side: T.BackSide });
    var pitMat = new T.MeshBasicMaterial({ color: 0x000000 });
    var lipMat = new T.MeshLambertMaterial({ color: 0x1a120c });
    t.pockets.forEach(function (p) {
      var v = vis[t.pockets.indexOf(p)], hr = v.r, top = rh + 0.02, bot = -1.9, depth = top - bot;
      var px = v.x, pz = v.z;
      var wellG = new T.CylinderGeometry(hr, hr * 0.92, depth, 40, 4, true);
      var pos = wellG.attributes.position, cols = [];
      for (var k = 0; k < pos.count; k++) {
        var f = (pos.getY(k) + depth / 2) / depth; // 1 at the top, 0 at the bottom
        var v = Math.pow(f, 1.6);
        cols.push(0.2 * v, 0.13 * v, 0.08 * v);
      }
      wellG.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
      var well = new T.Mesh(wellG, linerMat);
      well.position.set(px, bot + depth / 2, pz); g.add(well);
      var pit = new T.Mesh(new T.CircleGeometry(hr, 40), pitMat);
      pit.rotation.x = -Math.PI / 2; pit.position.set(px, bot + 0.02, pz); g.add(pit);
      // outward direction of this pocket (away from the playing surface)
      var ox = p.corner ? Math.sign(px) : 0, oz = p.corner ? Math.sign(pz) : Math.sign(pz) || 1;
      var span = p.corner ? Math.PI * 1.15 : Math.PI * 1.0;
      // thin leather lip round the rail part of the mouth
      var lip = new T.Mesh(new T.RingGeometry(hr, hr + 0.45, 40, 1, Math.atan2(-oz, ox) - span / 2 - 0.25, span + 0.5), lipMat);
      lip.rotation.x = -Math.PI / 2; lip.position.set(px, rh + 0.03, pz); g.add(lip);
      // metal cap: a horseshoe over the outer half of the hole only
      var outer = hr * (p.corner ? 1.75 : 1.32);
      var cap = new T.Mesh(new T.RingGeometry(hr + 0.45, outer, 40, 1, Math.atan2(-oz, ox) - span / 2, span), metalMat);
      cap.rotation.x = -Math.PI / 2; cap.position.set(px, rh + 0.08, pz); g.add(cap);
      var band = new T.Mesh(new T.CylinderGeometry(outer, outer, 0.9, 40, 1, true, Math.atan2(ox, oz) - span / 2, span), metalMat);
      band.position.set(px, rh - 0.37, pz); g.add(band);
    });
    // diamond sights
    var sightMat = new T.MeshPhongMaterial({ color: new T.Color(FR.inlay), shininess: 100, emissive: FR.glow ? new T.Color(FR.glow).multiplyScalar(0.6) : 0x000000 });
    var sg = new T.CircleGeometry(R * 0.32, 4);
    var dm = cush + rail * 0.5;
    function sight(x, z) { var m = new T.Mesh(sg, sightMat); m.rotation.x = -Math.PI / 2; m.position.set(x, rh + 0.05, z); g.add(m); }
    for (var i = 1; i < 8; i++) { if (i === 4) continue; sight(X(L * i / 8), -W / 2 - dm); sight(X(L * i / 8), W / 2 + dm); }
    for (i = 1; i < 4; i++) { sight(-L / 2 - dm, Z(W * i / 4)); sight(L / 2 + dm, Z(W * i / 4)); }
    // markings (head string / baulk line, spots)
    var mk = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35 });
    var sp = window.PCRules.spots(mode);
    var lx = mode === 'snooker' ? sp.baulkX : L / 4;
    var line = new T.Mesh(new T.PlaneGeometry(0.3, W), mk); line.rotation.x = -Math.PI / 2; line.position.set(X(lx), 0.02, 0); g.add(line);
    if (mode === 'snooker') {
      var dArc = new T.Mesh(new T.RingGeometry(sp.dR - 0.15, sp.dR + 0.15, 48, 1, Math.PI / 2, Math.PI), mk);
      dArc.rotation.x = -Math.PI / 2; dArc.position.set(X(sp.baulkX), 0.02, 0); g.add(dArc);
    }
    this.scene.add(g); this.tableGroup = g;
    this.cushTop = ch;
    this.railTop = rh;
    this.outer = { w: ow, d: od };
    // dynamic layer: balls, cue, guides
    this.ballGroup = new T.Group(); this.scene.add(this.ballGroup);
    this.balls = {};
    this.ballGeo = new T.SphereGeometry(R, 40, 28);
    this.buildCue();
    this.buildGuides();
  };

  Renderer3D.prototype.buildCue = function () {
    var yaw = new T.Group(), pitch = new T.Group();
    yaw.add(pitch);
    var Lc = 145;
    var self = this;
    function part(len, r0, r1, mat, from) {
      var m = new T.Mesh(new T.CylinderGeometry(r1, r0, len, 20), mat);
      m.rotation.z = Math.PI / 2; // axis along X; top (r1) points to -X
      m.position.x = -(from + len / 2); m.castShadow = true;
      pitch.add(m); return m;
    }
    this.cueMats = {
      tip: new T.MeshPhongMaterial({ color: 0x3b7bd6 }),
      ferrule: new T.MeshPhongMaterial({ color: 0xf4f4f4, shininess: 80 }),
      shaft: new T.MeshPhongMaterial({ color: 0xe9cf9b, shininess: 60 }),
      ring: new T.MeshPhongMaterial({ color: 0xd9d9d9, shininess: 120 }),
      butt: new T.MeshPhongMaterial({ color: 0x5a2f17, shininess: 70 })
    };
    part(Lc * 0.012, 0.62, 0.62, this.cueMats.tip, 0);
    part(Lc * 0.018, 0.62, 0.64, this.cueMats.ferrule, Lc * 0.012);
    part(Lc * 0.52, 0.64, 1.0, this.cueMats.shaft, Lc * 0.03);
    part(Lc * 0.02, 1.0, 1.02, this.cueMats.ring, Lc * 0.55);
    part(Lc * 0.43, 1.02, 1.45, this.cueMats.butt, Lc * 0.57);
    pitch.rotation.z = -0.1;
    this.cue = yaw; this.cuePitch = pitch;
    this.ballGroup.add(yaw);
    void self;
  };

  Renderer3D.prototype.buildGuides = function () {
    var mk = function (col, op) { return new T.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false }); };
    this.ribbons = [];
    for (var i = 0; i < 4; i++) {
      var m = new T.Mesh(new T.PlaneGeometry(1, 1), mk(0xffffff, 0.85));
      m.rotation.x = -Math.PI / 2; m.visible = false; m.renderOrder = 2;
      this.ballGroup.add(m); this.ribbons.push(m);
    }
    this.ghost = new T.Mesh(new T.RingGeometry(this.table.R * 0.9, this.table.R * 1.02, 40), mk(0xffffff, 0.95));
    this.ghost.rotation.x = -Math.PI / 2; this.ghost.visible = false; this.ballGroup.add(this.ghost);
    this.rings = [];
    this.zone = new T.Mesh(new T.PlaneGeometry(1, 1), mk(0xffffff, 0.07)); this.zone.rotation.x = -Math.PI / 2; this.zone.visible = false; this.ballGroup.add(this.zone);
  };
  Renderer3D.prototype.ring = function (i, x, z, r, col, op, y) {
    var m = this.rings[i];
    if (!m) {
      m = new T.Mesh(new T.RingGeometry(0.86, 1, 40), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; this.ballGroup.add(m); this.rings[i] = m;
    }
    m.visible = true; m.material.color.set(col); m.material.opacity = op;
    m.position.set(x, y === undefined ? 0.06 : y, z); m.scale.set(r, r, r);
  };
  Renderer3D.prototype.ribbon = function (i, x0, y0, x1, y1, w, col, op) {
    var m = this.ribbons[i], t = this.table, dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy);
    if (len < 0.01) { m.visible = false; return; }
    m.visible = true; m.material.color.set(col); m.material.opacity = op;
    m.position.set((x0 + x1) / 2 - t.L / 2, t.R * 0.15, (y0 + y1) / 2 - t.W / 2);
    m.scale.set(len, w, 1);
    m.rotation.set(-Math.PI / 2, 0, -Math.atan2(dy, dx));
  };

  // ---------------------------------------------------------------- camera
  Renderer3D.prototype.fitCamera = function () {
    var t = this.table, cam = this.camera, w = this.w, h = this.h;
    cam.aspect = w / h; cam.fov = this.rot ? 46 : 38; cam.updateProjectionMatrix();
    var tilt = this.view === 'top' ? 0.001 : (this.rot ? 0.5 : 0.62); // radians from vertical
    var baseFov = cam.fov;
    var hw = (t.L / 2 + t.R * 5.5), hd = (t.W / 2 + t.R * 5.5);
    var pts = [];
    [-1, 1].forEach(function (a) { [-1, 1].forEach(function (b) { pts.push(new T.Vector3(a * hw, 0, b * hd)); pts.push(new T.Vector3(a * hw, t.R * 1.6, b * hd)); }); });
    var top = 1 - 2 * (this.rot ? 82 : 74) / h, bot = -1 + 2 * (this.rot ? 84 : 34) / h, side = 1 - 2 * (this.rot ? 44 : 70) / w;
    var self = this;
    function place(D) {
      var back = self.rot ? new T.Vector3(-1, 0, 0) : new T.Vector3(0, 0, 1);
      cam.position.set(back.x * Math.sin(tilt) * D, Math.cos(tilt) * D, back.z * Math.sin(tilt) * D);
      cam.up.set(self.view === 'top' ? (self.rot ? 1 : 0) : 0, self.view === 'top' ? 0 : 1, self.view === 'top' ? (self.rot ? 0 : -1) : 0);
      cam.lookAt(0, 0, 0);
      cam.updateMatrixWorld();
      var ok = true, ymin = 9, ymax = -9;
      pts.forEach(function (p) { var q = p.clone().project(cam); if (Math.abs(q.x) > side) ok = false; ymin = Math.min(ymin, q.y); ymax = Math.max(ymax, q.y); });
      return { ok: ok && ymax <= top && ymin >= bot, ymin: ymin, ymax: ymax };
    }
    var lo = 50, hi = 4000;
    for (var i = 0; i < 40; i++) { var mid = (lo + hi) / 2; if (place(mid).ok) hi = mid; else lo = mid; }
    var r = place(hi);
    // centre the table vertically in the free band
    var shift = ((top + bot) / 2 - (r.ymin + r.ymax) / 2);
    cam.setViewOffset(w, h, 0, -shift * h / 2, w, h);
    cam.updateProjectionMatrix();
    this.camBase = cam.position.clone();
    this.ov = { pos: cam.position.clone(), target: new T.Vector3(0, 0, 0), up: cam.up.clone(), fov: baseFov, shift: shift };
    this.cur = null; // snap on the next frame
  };

  Renderer3D.prototype.toWorld = function (px, py) {
    var t = this.table, v = new T.Vector2(px / this.w * 2 - 1, -(py / this.h) * 2 + 1);
    this.ray.setFromCamera(v, this.camera);
    var p = new T.Vector3();
    if (!this.ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), -t.R), p)) return { x: -999, y: -999 };
    return { x: p.x + t.L / 2, y: p.z + t.W / 2 };
  };
  Renderer3D.prototype.toScreen = function (x, y) {
    var t = this.table, q = new T.Vector3(x - t.L / 2, t.R, y - t.W / 2).project(this.camera);
    return { x: (q.x + 1) / 2 * this.w, y: (1 - q.y) / 2 * this.h };
  };

  // ---------------------------------------------------------------- balls
  Renderer3D.prototype.resetBalls = function () {
    for (var k in this.balls) { this.ballGroup.remove(this.balls[k]); }
    this.balls = {}; this.roll = {};
  };
  var UP_Q = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -Math.PI / 2);
  Renderer3D.prototype.ballMesh = function (b) {
    var m = this.balls[b.id];
    if (m && m.userData.kind === b.kind + (b.colour || '')) return m;
    if (m) this.ballGroup.remove(m);
    m = new T.Mesh(this.ballGeo, new T.MeshPhongMaterial({ map: this.ballTex(b), shininess: 110, specular: 0x666666 }));
    m.castShadow = true;
    m.quaternion.copy(UP_Q);
    m.userData.kind = b.kind + (b.colour || '');
    this.ballGroup.add(m); this.balls[b.id] = m;
    return m;
  };

  var tmpQ = new T.Quaternion(), tmpV = new T.Vector3();
  Renderer3D.prototype.draw = function (scene) {
    var t = this.table, R = t.R, L = t.L, W = t.W, self = this;
    var seen = {}, i, b, m;
    // balls
    var balls = scene.balls;
    for (i = 0; i < balls.length; i++) {
      b = balls[i]; if (!b.on) continue;
      m = this.ballMesh(b); m.visible = true; m.scale.setScalar(1);
      seen[b.id] = 1;
      var last = this.roll[b.id];
      if (last) {
        var dx = b.x - last.x, dy = b.y - last.y, d = Math.hypot(dx, dy);
        if (d > 1e-5 && d < R * 8) {
          tmpV.set(dy / d, 0, -dx / d);
          tmpQ.setFromAxisAngle(tmpV, d / R);
          m.quaternion.premultiply(tmpQ);
        }
        if (b.w) { tmpQ.setFromAxisAngle(new T.Vector3(0, 1, 0), b.w * (scene.dt || 0) / R * 0.3); m.quaternion.premultiply(tmpQ); }
      }
      this.roll[b.id] = { x: b.x, y: b.y };
      m.position.set(b.x - L / 2, R, b.y - W / 2);
    }
    (scene.sinking || []).forEach(function (sk) {
      var k = Math.max(0, 1 - sk.age / 0.4), mm = self.balls[sk.id];
      if (!mm) return;
      seen[sk.id] = 1; mm.visible = k > 0;
      mm.position.set(sk.x - L / 2, R - (1 - k) * R * 2.2, sk.y - W / 2);
      mm.scale.setScalar(0.6 + 0.4 * k);
    });
    for (var id in this.balls) if (!seen[id]) { this.balls[id].visible = false; delete this.roll[id]; }

    // rings: legal hints, called pockets, ball in hand
    var ri = 0, now = performance.now();
    if (scene.legal && scene.legal.length && scene.showHints) {
      var pulse = 0.35 + 0.25 * Math.sin(now / 260);
      for (i = 0; i < balls.length; i++) { b = balls[i]; if (b.on && scene.legal.indexOf(b.id) >= 0) this.ring(ri++, b.x - L / 2, b.y - W / 2, R * 1.4, 0xffffff, pulse); }
    }
    if (scene.needsCall) {
      // no pocket called yet: every pocket pulses so the player can pick one;
      // once called, only that pocket stays marked (locked) with a double gold ring
      if (scene.called === null || scene.called === undefined) t.pockets.forEach(function (p) {
        var pu = 0.5 + 0.5 * Math.sin(now / 220);
        self.ring(ri++, p.x - L / 2, p.y - W / 2, p.r * (1.35 + 0.15 * pu), 0xf5c542, 0.45 + 0.45 * pu, R * 1.6 + 0.25);
      });
      else {
        var cp = t.pockets[scene.called];
        if (cp) {
          self.ring(ri++, cp.x - L / 2, cp.y - W / 2, cp.r * 1.4, 0xf5c542, 0.95, R * 1.6 + 0.25);
          self.ring(ri++, cp.x - L / 2, cp.y - W / 2, cp.r * (1.75 + 0.12 * Math.sin(now / 300)), 0xffe08a, 0.55, R * 1.6 + 0.25);
        }
      }
    }
    if (scene.zone && balls[0].on) this.ring(ri++, balls[0].x - L / 2, balls[0].y - W / 2, R * (1.6 + 0.2 * Math.sin(now / 180)), scene.placeBad ? 0xff5d5d : 0xffffff, 0.8);
    for (; ri < this.rings.length; ri++) this.rings[ri].visible = false;
    if (scene.zone === 'kitchen') { this.zone.visible = true; this.zone.position.set(L / 8 - L / 2, 0.04, 0); this.zone.scale.set(L / 4, W, 1); }
    else this.zone.visible = false;

    // aim: guide ribbons + cue stick
    this.ribbons.forEach(function (r) { r.visible = false; });
    this.ghost.visible = false; this.cue.visible = false;
    var a = scene.aim;
    if (a) {
      var cue0 = a.origin || balls[0], x0 = cue0.x, y0 = cue0.y;
      if (a.showGuide) {
        var p = a.pred;
        this.ribbon(0, x0 + a.dx * R, y0 + a.dy * R, p.x, p.y, 0.32, 0xffffff, 0.9);
        this.ghost.visible = true; this.ghost.material.color.set(p.bad ? 0xff5d5d : 0xffffff);
        this.ghost.position.set(p.x - L / 2, R * 0.15, p.y - W / 2);
        if (a.guideMode !== 'hard' && p.hit && !p.bad) {
          var len = a.guideLen, ob = p.hit;
          this.ribbon(1, ob.x, ob.y, ob.x + p.nx * len * p.power, ob.y + p.ny * len * p.power, 0.36, 0xffffff, 0.8);
          this.ribbon(2, p.x, p.y, p.x + p.tx * len * 0.6 * p.tpower, p.y + p.ty * len * 0.6 * p.tpower, 0.3, 0x9fdcff, 0.7);
        } else if (a.guideMode !== 'hard' && p.rx !== undefined) {
          this.ribbon(1, p.x, p.y, p.x + p.rx * a.guideLen * 0.8, p.y + p.ry * a.guideLen * 0.8, 0.3, 0xffffff, 0.4);
        }
      }
      var pull = a.pull !== undefined ? a.pull : R * 1.25 + a.power * R * 9;
      var skin = R2.CUES[scene.cueSkin] || R2.CUES.classic;
      if (this.cueSkin !== scene.cueSkin) {
        this.cueSkin = scene.cueSkin;
        this.cueMats.shaft.color.set(skin.shaft[0]); this.cueMats.butt.color.set(skin.butt[0]); this.cueMats.ring.color.set(skin.ring);
      }
      this.cue.visible = (a.cueAlpha === undefined || a.cueAlpha > 0.05);
      this.cue.position.set(x0 - L / 2 - a.dx * pull, R * 1.05 + Math.max(0, pull) * 0.1, y0 - W / 2 - a.dy * pull);
      this.cue.rotation.y = Math.atan2(-a.dy, a.dx);
    }

    // camera shake
    this.updateCamera(scene);
    var sh = window.PCFX.shakeOffset();
    this.camera.position.x += sh.x * 0.12; this.camera.position.z += sh.y * 0.12;
    this.camera.updateMatrixWorld();
    this.renderer.render(this.scene, this.camera);

    // screen-space effects on the overlay
    var c = this.ctx, dpr = this.dpr;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.cv.width, this.cv.height);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    window.PCFX.drawScreen(c, function (x, y) { return self.toScreen(x, y); });
  };

  Renderer3D.prototype.setView = function (v) { this.view = v; this.key = ''; };

  /** Camera: 'follow' sits low behind the cue ball looking down the aim line;
   *  otherwise the fitted overview. Moves are eased so cuts feel like a camera operator. */
  Renderer3D.prototype.updateCamera = function (scene) {
    var cam = this.camera, ov = this.ov, t = this.table, R = t.R;
    var c = scene.cam, want;
    if (c && c.mode === 'free') {        // scripted camera (used by the promo renderer)
      want = { pos: new T.Vector3(c.pos[0], c.pos[1], c.pos[2]), target: new T.Vector3(c.target[0], c.target[1], c.target[2]), up: new T.Vector3(0, 1, 0), fov: c.fov || 40, shift: 0, look: true };
      if (c.snap) this.cur = null;
    } else if (c && c.mode === 'look') {
      var cp = Math.cos(c.pitch), ly = Math.max(-78, Math.sin(c.pitch) * c.dist);
      want = { pos: new T.Vector3(Math.sin(c.yaw) * cp * c.dist, ly, Math.cos(c.yaw) * cp * c.dist), target: new T.Vector3(0, c.pitch < 0 ? -10 : 0, 0), up: new T.Vector3(0, 1, 0), fov: this.rot ? 55 : 42, shift: 0, look: true };
    } else if (c && c.mode === 'orbit') {
      want = { pos: new T.Vector3(Math.sin(c.a) * c.r, c.h, Math.cos(c.a) * c.r), target: new T.Vector3(0, -4, 0), up: new T.Vector3(0, 1, 0), fov: 34, shift: 0 };
    } else if (this.view === 'follow' && c && c.mode === 'follow') {
      var back = this.rot ? 78 : 66, up = this.rot ? 36 : 30, ahead = this.rot ? 55 : 50;
      var bx = c.x - t.L / 2, bz = c.y - t.W / 2;
      want = {
        pos: new T.Vector3(bx - c.dx * back, R + up, bz - c.dy * back),
        target: new T.Vector3(bx + c.dx * ahead, 0, bz + c.dy * ahead),
        up: new T.Vector3(0, 1, 0), fov: this.rot ? 62 : 50, shift: 0
      };
    } else want = ov;
    this.followActive = want !== ov && !want.look;
    var dt = Math.min(0.1, scene.dt || 0.016);
    if (!this.cur) this.cur = { pos: want.pos.clone(), target: want.target.clone(), up: want.up.clone(), fov: want.fov, shift: want.shift };
    var k = 1 - Math.exp(-dt * (want.look ? 10 : this.followActive ? 7 : 3.2));
    var cur = this.cur;
    cur.pos.lerp(want.pos, k); cur.target.lerp(want.target, k); cur.up.lerp(want.up, k).normalize();
    cur.fov += (want.fov - cur.fov) * k; cur.shift += (want.shift - cur.shift) * k;
    cam.position.copy(cur.pos); cam.up.copy(cur.up); cam.lookAt(cur.target);
    cam.fov = cur.fov;
    cam.setViewOffset(this.w, this.h, 0, -cur.shift * this.h / 2, this.w, this.h);
    cam.updateProjectionMatrix();
  };

  window.PCRender3D = {
    Renderer: Renderer3D,
    supported: function () { try { var c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch (e) { return false; } }
  };
})();
