import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const C = { blue: '#2c63cf', navy: '#123a5a', red: '#d5322a', green: '#0b9a4a', yellow: '#ffc91a', white: '#fffaf0', orange: '#ee7436', grass: '#7cc243', leaf: '#3f9d3c', wood: '#e8bd85', bark: '#9a623a', sand: '#f1d9ae', sky: '#8fd3f2', dark: '#1a2530' };
const mats = {};
const mat = (c, rough = 0.62) => (mats[c + rough] ??= new THREE.MeshStandardMaterial({ color: C[c] ?? c, roughness: rough }));
const V2 = (a) => a.map(([x, y]) => new THREE.Vector2(x, y));

function add(parent, geo, m, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(geo, typeof m === 'string' ? mat(m) : m);
  o.position.set(x, y, z); o.castShadow = o.receiveShadow = true;
  parent.add(o); return o;
}
const box = (w, h, d, r = 0.05) => new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
const cyl = (a, b, h, n = 40) => new THREE.CylinderGeometry(a, b, h, n);
const ball = (r) => new THREE.SphereGeometry(r, 32, 20);
const lathe = (pts) => new THREE.LatheGeometry(V2(pts), 56);
function group(parent, x = 0, y = 0, z = 0, ry = 0) { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g); return g; }

function picture(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 });
}
const write = (x, s, size, cx, cy, fill) => { x.font = `700 ${size}px Gabarito, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = fill; x.fillText(s, cx, cy); };

function island(r = 3.4) {
  const g = new THREE.Group();
  add(g, lathe([[0, -0.3], [r - 0.16, -0.3], [r - 0.04, -0.24], [r, -0.13], [r - 0.04, -0.03], [r - 0.16, 0], [0, 0]]), 'grass');
  add(g, lathe([[0, -1.0], [r * 0.66, -1.0], [r * 0.78, -0.92], [r - 0.18, -0.34], [r - 0.2, -0.28], [0, -0.28]]), 'sand');
  return g;
}
function tree(p, x, z, s = 1) {
  const g = group(p, x, 0, z); g.scale.setScalar(s);
  add(g, cyl(0.07, 0.1, 0.6, 16), 'bark', 0, 0.3, 0);
  add(g, ball(0.45), 'leaf', 0, 0.95, 0); add(g, ball(0.3), 'leaf', 0.28, 0.75, 0.1); add(g, ball(0.28), 'leaf', -0.28, 0.78, 0.06);
}
function letterBlock(p, ch, colour, size, x, y, z, ry) {
  const g = group(p, x, y, z, ry);
  add(g, box(size, size, size, size * 0.09), 'wood', 0, size / 2, 0);
  const face = picture(256, 256, (c, w) => {
    c.fillStyle = C[colour]; c.fillRect(0, 0, w, w);
    c.strokeStyle = C.white; c.lineWidth = 9; c.strokeRect(21, 21, w - 42, w - 42);
    write(c, ch, 178, w / 2, w / 2 + 10, C.white);
  });
  const plate = new THREE.PlaneGeometry(size * 0.78, size * 0.78), e = size / 2 + 0.004;
  [[0, size / 2, e, 0, 0], [e, size / 2, 0, 0, Math.PI / 2], [-e, size / 2, 0, 0, -Math.PI / 2], [0, size / 2, -e, 0, Math.PI], [0, size + 0.004, 0, -Math.PI / 2, 0]].forEach(([a, b, c, rx, r]) => {
    const o = add(g, plate, face, a, b, c); o.rotation.set(rx, r, 0); o.castShadow = false;
  });
  return g;
}

/* ---------- islands ---------- */
function lighthouseIsland() {
  const g = island();
  const L = group(g, -1.15, 0, -0.55);
  add(L, lathe([[0, 0], [0.98, 0], [0.98, 0.16], [0.9, 0.22], [0, 0.22]]), 'sand');
  const rad = (y) => 0.72 - 0.085 * y; // tower tapers as it rises
  [['white', 0.22, 1.05], ['blue', 1.05, 1.75], ['white', 1.75, 2.45], ['blue', 2.45, 3.05], ['white', 3.05, 3.5]].forEach(([c, a, b]) => add(L, cyl(rad(b), rad(a), b - a, 56), c, 0, (a + b) / 2, 0));
  add(L, lathe([[0, 3.5], [0.44, 3.5], [0.62, 3.62], [0.62, 3.7], [0, 3.7]]), 'navy');
  const rail = add(L, new THREE.TorusGeometry(0.57, 0.022, 10, 56), 'navy', 0, 3.94, 0); rail.rotation.x = Math.PI / 2;
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; add(L, cyl(0.015, 0.015, 0.26, 8), 'navy', Math.cos(a) * 0.57, 3.82, Math.sin(a) * 0.57); }
  const lamp = new THREE.MeshStandardMaterial({ color: '#ffe27a', emissive: '#ffc526', emissiveIntensity: 0.25, roughness: 0.3 });
  add(L, cyl(0.3, 0.3, 0.56), lamp, 0, 3.98, 0).castShadow = false;
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; add(L, cyl(0.02, 0.02, 0.56, 8), 'navy', Math.cos(a) * 0.31, 3.98, Math.sin(a) * 0.31); }
  add(L, lathe([[0, 4.85], [0.05, 4.8], [0.44, 4.33], [0.46, 4.26], [0, 4.26]].reverse()), 'red');
  add(L, ball(0.07), 'yellow', 0, 4.9, 0);
  const pane = new THREE.MeshStandardMaterial({ color: '#8fd3f2', emissive: '#ffcf57', emissiveIntensity: 0, roughness: 0.2 });
  const door = group(L, 0, 0.22, 0, 0.35);
  add(door, box(0.34, 0.6, 0.12, 0.05), 'navy', 0, 0.3, 0.7);
  add(door, box(0.18, 0.26, 0.1, 0.05), pane, 0, 1.85, 0.55); add(door, box(0.16, 0.24, 0.1, 0.05), pane, 0, 2.72, 0.47);

  // Light beams: two soft cones, only visible at night
  const beams = group(L, 0, 3.98, 0);
  const beamMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 } },
    vertexShader: 'varying float t;void main(){t=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying float t;uniform float k;void main(){gl_FragColor=vec4(1.,.82,.36,pow(t,1.5)*.42*k);}',
  });
  [1, -1].forEach((s) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.8, 4, 48, 1, true), beamMat); o.rotation.z = s * Math.PI / 2; o.position.x = s * 2.2; beams.add(o); });
  const glow = new THREE.PointLight('#ffc94a', 0, 12, 1.4); glow.position.set(0.9, 3.6, 1.6); L.add(glow);

  // School: curved glass hall with an orange wing, after the one on the flyer
  const S = group(g, 1.15, 0, -0.35, -0.22);
  add(S, box(1.25, 1.5, 1.3, 0.06), 'orange', 0.72, 0.75, 0);
  add(S, box(1.37, 0.12, 1.42, 0.05), 'white', 0.72, 1.53, 0);
  add(S, cyl(0.78, 0.78, 1.85, 64), 'orange', -0.25, 0.925, 0.1);
  add(S, cyl(0.86, 0.86, 0.13, 64), 'white', -0.25, 1.9, 0.1);
  add(S, new THREE.CylinderGeometry(0.795, 0.795, 1.0, 48, 1, true, -1.05, 2.1), pane, -0.25, 1.18, 0.1);
  for (let i = 0; i < 6; i++) { const a = -1.05 + i * 0.42; add(S, box(0.035, 1.04, 0.035, 0.01), 'white', -0.25 + Math.sin(a) * 0.805, 1.18, 0.1 + Math.cos(a) * 0.805); }
  const sign = picture(512, 128, (c, w, h) => { c.fillStyle = C.yellow; c.fillRect(0, 0, w, h); write(c, 'SCHOOL', 88, w / 2, h / 2 + 5, C.dark); });
  add(S, box(0.98, 0.27, 0.08, 0.03), 'yellow', -0.25, 0.55, 0.95); add(S, new THREE.PlaneGeometry(0.9, 0.22), sign, -0.25, 0.55, 0.994).castShadow = false;
  add(S, box(0.42, 0.42, 0.08, 0.02), 'navy', -0.25, 0.21, 0.88);
  [[0.5, 1.08], [0.98, 1.08], [0.98, 0.5]].forEach(([x, y]) => { add(S, box(0.32, 0.36, 0.06, 0.02), 'white', x + 0.08, y, 0.65); add(S, box(0.24, 0.28, 0.06, 0.02), pane, x + 0.08, y, 0.67); });

  letterBlock(g, 'A', 'red', 0.5, -0.5, 0, 1.75, 0.3);
  letterBlock(g, 'C', 'yellow', 0.5, 0.14, 0, 1.85, -0.15);
  letterBlock(g, 'B', 'green', 0.5, -0.17, 0.5, 1.78, 0.1);
  tree(g, 2.5, 0.95, 0.95); tree(g, -2.55, 0.7, 0.85); tree(g, 0.15, -1.9, 1.15);
  const clouds = [[-2.7, 3.2, 0.5, 0.75], [2.1, 3.5, -0.6, 1], [0.7, 4.7, -1.4, 0.6]].map(([x, y, z, s]) => {
    const c = group(g, x, y, z); c.scale.setScalar(s);
    [[0, 0, 0.36], [0.4, -0.06, 0.27], [-0.4, -0.08, 0.25]].forEach(([a, b, r]) => { add(c, ball(r), '#ffffff', a, b, 0).castShadow = false; });
    c.userData.x = x; return c;
  });
  return { g, hops: [], tick(t, n) {
    beams.rotation.y = t * 0.45; beamMat.uniforms.k.value = n; beams.visible = n > 0.01;
    lamp.emissiveIntensity = 0.25 + n * 2; pane.emissiveIntensity = n * 0.9; glow.intensity = n * 22;
    clouds.forEach((c, i) => { c.position.x = c.userData.x + Math.sin(t * 0.25 + i * 2) * 0.3; });
  } };
}

function blocksIsland() {
  const g = island();
  const hops = [letterBlock(g, 'A', 'navy', 1.5, -1.0, 0, 0.55, 0.24), letterBlock(g, 'B', 'green', 1.5, 0.05, 1.5, 0.25, -0.16), letterBlock(g, 'C', 'red', 1.5, 1.05, 0, 0.35, -0.3)];
  const pencil = group(g, 0.1, 0.17, 2.35, 0.12); pencil.rotation.z = Math.PI / 2;
  add(pencil, cyl(0.16, 0.16, 1.7, 6), 'yellow'); add(pencil, cyl(0.16, 0.05, 0.3, 6), 'wood', 0, -1.0, 0); add(pencil, cyl(0.05, 0.005, 0.1, 6), 'dark', 0, -1.2, 0);
  add(pencil, cyl(0.165, 0.165, 0.14, 24), 'white', 0, 0.9, 0); add(pencil, cyl(0.15, 0.15, 0.2, 24), 'red', 0, 1.06, 0);
  tree(g, -2.5, -0.6, 1.1); tree(g, 2.45, -0.9, 1.3);
  return { g, hops, tick() {} };
}

function activitiesIsland() {
  const g = island();
  // Art and music
  const a = group(g, -1.45, 0, -0.35);
  const shape = new THREE.Shape(); shape.absellipse(0, 0, 0.95, 0.74, 0, Math.PI * 2);
  const hole = new THREE.Path(); hole.absellipse(0.5, -0.3, 0.15, 0.13, 0, Math.PI * 2); shape.holes.push(hole);
  const pal = group(a, 0, 1.0, 0, 0.3); pal.rotation.x = -0.22;
  add(pal, new THREE.ExtrudeGeometry(shape, { depth: 0.09, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, curveSegments: 48 }), 'wood');
  [['red', -0.58, 0.1], ['yellow', -0.25, 0.42], ['green', 0.2, 0.45], ['navy', 0.58, 0.16], ['white', -0.4, -0.3]].forEach(([c, x, y]) => { add(pal, ball(0.15), c, x, y, 0.13).scale.z = 0.45; });
  add(a, box(0.1, 1.5, 0.1, 0.03), 'bark', -0.4, 0.72, -0.2).rotation.z = -0.12; add(a, box(0.1, 1.5, 0.1, 0.03), 'bark', 0.4, 0.72, -0.2).rotation.z = 0.12; add(a, box(1.25, 0.09, 0.3, 0.03), 'bark', 0, 0.22, 0.02);
  const n = group(a, 0.75, 2.15, 0.1, -0.2);
  [-0.25, 0.25].forEach((x) => { const h = add(n, ball(0.17), 'navy', x - 0.12, 0, 0); h.scale.set(1.15, 0.8, 0.8); add(n, cyl(0.035, 0.035, 0.75, 12), 'navy', x + 0.04, 0.36, 0); });
  add(n, box(0.57, 0.14, 0.09, 0.03), 'navy', 0.04, 0.73, 0);
  // Chess and Scrabble-style letter tile
  const c = group(g, 1.45, 0, -0.45);
  const pawn = [[0, 0], [0.5, 0], [0.52, 0.12], [0.44, 0.22], [0.4, 0.3], [0.25, 0.46], [0.17, 0.85], [0.17, 1.1], [0.31, 1.17], [0.31, 1.24], [0.14, 1.3], [0, 1.3]];
  add(c, lathe(pawn), mat('red', 0.35)); add(c, ball(0.33), mat('red', 0.35), 0, 1.54, 0);
  const tile = group(c, 0.82, 0.37, 0.62, -0.35); tile.rotation.x = -0.15;
  add(tile, box(0.7, 0.7, 0.16, 0.06), 'sand');
  add(tile, new THREE.PlaneGeometry(0.6, 0.6), picture(256, 256, (x, w) => { x.fillStyle = C.sand; x.fillRect(0, 0, w, w); write(x, 'É', 190, w / 2, w / 2 + 14, C.dark); }), 0, 0, 0.085).castShadow = false;
  // Computer
  const k = group(g, 0.05, 0, 0.85, 0.06);
  add(k, box(1.5, 0.1, 1.0, 0.04), 'white', 0, 0.06, 0.1);
  for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) add(k, box(0.11, 0.04, 0.11, 0.015), 'navy', -0.56 + i * 0.14, 0.125, -0.17 + r * 0.15).castShadow = false;
  add(k, box(0.42, 0.02, 0.22, 0.01), 'sand', 0, 0.115, 0.42);
  const lid = group(k, 0, 0.1, -0.38); lid.rotation.x = -0.2;
  add(lid, box(1.5, 0.98, 0.07, 0.04), 'white', 0, 0.49, 0);
  add(lid, new THREE.PlaneGeometry(1.36, 0.84), picture(512, 316, (x, w, h) => {
    x.fillStyle = C.navy; x.fillRect(0, 0, w, h);
    x.fillStyle = C.yellow; x.beginPath(); x.arc(390, 92, 42, 0, 7); x.fill();
    x.fillStyle = C.green; x.beginPath(); x.ellipse(150, 330, 300, 120, 0, 0, 7); x.fill();
    x.fillStyle = C.grass; x.beginPath(); x.ellipse(430, 345, 250, 100, 0, 0, 7); x.fill();
  }), 0, 0.5, 0.039).castShadow = false;
  // Football
  const b = group(g, -1.55, 0, 1.45), f = group(b, 0, 0.43, 0);
  add(f, ball(0.43), 'white');
  const q = new THREE.IcosahedronGeometry(1, 0).attributes.position, seen = new Set();
  for (let i = 0; i < q.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(q, i), key = v.toArray().map((e) => e.toFixed(2)).join(); if (seen.has(key)) continue; seen.add(key);
    const d = add(f, new THREE.SphereGeometry(0.436, 5, 3, 0, Math.PI * 2, 0, 0.36), 'dark'); d.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()); d.castShadow = false;
  }
  tree(g, 0.15, -2.1, 1.35);
  return { g, hops: [a, c, k, b], tick(t) { n.position.y = 2.15 + Math.sin(t * 1.6) * 0.07; f.rotation.y = t * 0.5; } };
}

function facilitiesIsland() {
  const g = island();
  const road = add(g, new THREE.RingGeometry(2.2, 3.0, 80), '#4a545e', 0, 0.012, 0); road.rotation.x = -Math.PI / 2; road.castShadow = false;
  for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2, d = add(g, new THREE.PlaneGeometry(0.28, 0.045), 'white', Math.cos(a) * 2.6, 0.02, Math.sin(a) * 2.6); d.rotation.set(-Math.PI / 2, 0, -a + Math.PI / 2); d.castShadow = false; }
  // School bus (faces +x)
  const orbit = group(g), hopBus = group(orbit, 0, 0, 2.6), B = group(hopBus, 0, 0.06, 0);
  add(B, box(1.55, 0.72, 0.7, 0.1), 'yellow', -0.1, 0.56, 0); add(B, box(0.5, 0.38, 0.66, 0.09), 'yellow', 0.78, 0.39, 0);
  add(B, box(1.5, 0.05, 0.72, 0.02), 'dark', -0.1, 0.4, 0);
  [-0.62, -0.24, 0.14, 0.48].forEach((x) => add(B, box(0.27, 0.26, 0.72, 0.03), 'sky', x, 0.7, 0));
  add(B, box(0.05, 0.3, 0.54, 0.02), 'sky', 0.67, 0.7, 0);
  [0.22, -0.22].forEach((z) => add(B, ball(0.06), 'white', 1.02, 0.4, z)); add(B, box(0.06, 0.09, 0.66, 0.02), 'dark', 1.03, 0.24, 0);
  const wheels = []; [-0.55, 0.66].forEach((x) => [0.33, -0.33].forEach((z) => { const w = add(B, cyl(0.18, 0.18, 0.12, 28), 'dark', x, 0.16, z); w.rotation.x = Math.PI / 2; add(w, cyl(0.08, 0.08, 0.13, 20), 'white'); wheels.push(w); }));
  // Blackboard
  const t1 = group(g, -0.85, 0, -0.45, 0.28);
  add(t1, box(1.65, 1.1, 0.09, 0.03), 'wood', 0, 1.25, 0);
  add(t1, new THREE.PlaneGeometry(1.48, 0.93), picture(512, 322, (x, w, h) => { x.fillStyle = '#14573a'; x.fillRect(0, 0, w, h); write(x, 'Welcome', 104, w / 2, 126, C.white); write(x, '1 + 2 = 3', 62, w / 2, 232, C.yellow); }), 0, 1.25, 0.05).castShadow = false;
  [-0.6, 0.6].forEach((x) => add(t1, box(0.09, 1.8, 0.09, 0.03), 'bark', x, 0.9, -0.08));
  // Books
  const t2 = group(g, 0.1, 0, 1.15, 0.1);
  [['red', 0, 0.09, 0.05], ['green', 0.03, 0.27, -0.12], ['navy', -0.02, 0.45, 0.14]].forEach(([c, x, y, r]) => { const k = group(t2, x, y, 0, r); add(k, box(0.86, 0.17, 0.6, 0.04), c); add(k, box(0.8, 0.11, 0.58, 0.01), 'white', 0.05, 0, 0.03); });
  add(t2, ball(0.15), 'red', 0, 0.67, 0); add(t2, cyl(0.012, 0.012, 0.1, 8), 'bark', 0, 0.84, 0);
  // Merry-go-round, like the one in the playground
  const t3 = group(g, 1.08, 0, 0.05), spin = group(t3);
  add(t3, cyl(0.07, 0.1, 1.0, 20), 'green', 0, 0.5, 0);
  const wheel = add(spin, new THREE.TorusGeometry(0.3, 0.035, 12, 40), 'red', 0, 1.02, 0); wheel.rotation.x = Math.PI / 2;
  ['yellow', 'red', 'navy', 'orange'].forEach((c, i) => {
    const arm = group(spin, 0, 0, 0, i * Math.PI / 2);
    const bar = add(arm, cyl(0.035, 0.035, 0.85, 12), c, 0.44, 0.5, 0); bar.rotation.z = Math.PI / 2 - 0.1;
    add(arm, box(0.34, 0.06, 0.34, 0.03), c === 'yellow' ? 'green' : c, 0.84, 0.45, 0);
    add(arm, new THREE.TorusGeometry(0.16, 0.025, 10, 28, Math.PI), c, 0.68, 0.48, 0).rotation.y = Math.PI / 2;
  });
  tree(g, 0.35, -1.5, 1.3); tree(g, 1.35, -1.25, 0.95);
  return { g, hops: [hopBus, t1, t2, t3], tick(t) { orbit.rotation.y = t * 0.32 - 1.3; spin.rotation.y = -t * 0.7; wheels.forEach((w) => { w.rotation.y = -t * 3; }); } };
}

/* ---------- world ---------- */
export function createWorld(canvas, wide) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, 1, 1, 80);
  const hemi = new THREE.HemisphereLight('#ffffff', '#d9c9a8', 1.7), sun = new THREE.DirectionalLight('#fff1d6', 2.6);
  sun.position.set(5, 9, 7); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -5.5, right: 5.5, top: 5.5, bottom: -5.5, near: 1, far: 24 });
  scene.add(hemi, sun);

  const isles = [lighthouseIsland(), blocksIsland(), activitiesIsland(), facilitiesIsland()];
  isles.forEach((i) => scene.add(i.g));
  const still = matchMedia('(prefers-reduced-motion:reduce)');
  const dayHemi = new THREE.Color('#ffffff'), nightHemi = new THREE.Color('#7fa4e0'), daySun = new THREE.Color('#fff1d6'), nightSun = new THREE.Color('#8fb0ff');
  let target = 0, p = 0, night = 0, gap = 12, turn = 0, spin = 0, drag = null, seen = true, last = 0, time = 3;

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const share = wide.matches ? 0.54 : 0.94, top = wide.matches ? 1 : 0.84; // part of the frame the island may fill
    const half = Math.max(3.45 / top, 3.75 / (camera.aspect * share)), dist = half / Math.tan(THREE.MathUtils.degToRad(13));
    camera.position.set(0, 1.7 + dist * 0.24, dist * 0.97); camera.lookAt(0, 1.75, 0);
    camera.setViewOffset(w, h, wide.matches ? -w * 0.225 : 0, wide.matches ? 0 : -h * 0.015, w, h);
    gap = half * 2.7;
  }
  new ResizeObserver(() => { resize(); if (still.matches) frame(performance.now()); }).observe(canvas);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(canvas);

  canvas.addEventListener('pointerdown', (e) => { drag = e.clientX; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (drag === null) return; spin = (e.clientX - drag) * 0.008; turn += spin; drag = e.clientX; });
  ['pointerup', 'pointercancel'].forEach((n) => canvas.addEventListener(n, () => { drag = null; }));

  const hops = new Map();
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05); last = now;
    if (!still.matches) time += dt;
    const ease = still.matches ? 1 : 1 - Math.exp(-dt * 7);
    // Dwell at each island, then travel quickly to the next
    const base = Math.floor(target), f = target - base, e = THREE.MathUtils.smoothstep(f, 0.22, 0.78);
    p += (base + e - p) * ease;
    night = THREE.MathUtils.smoothstep(p, 3.3, 3.95);
    if (drag === null) { spin *= 0.93; turn += spin; turn += (Math.round(turn / (Math.PI * 2)) * Math.PI * 2 - turn) * ease * 0.15; }
    isles.forEach((i, n) => {
      let d = p - n; if (n === 0 && p > 2) d = p - 4; // the lighthouse comes back at nightfall
      i.g.visible = Math.abs(d) < 0.98; if (!i.g.visible) return;
      i.g.position.y = d * gap + (n ? 0.75 : 0) + (still.matches ? 0 : Math.sin(time * 0.9 + n) * 0.06);
      i.g.rotation.y = turn - d * 1.3 + Math.sin(time * 0.3) * 0.13;
      i.tick(time, night);
    });
    hops.forEach((h, o) => { h.t += dt * 1.9; const t = Math.min(h.t, 1); o.position.y = h.y + Math.sin(t * Math.PI) * 0.6 * (still.matches ? 0 : 1); if (t === 1) { o.position.y = h.y; hops.delete(o); } });
    hemi.intensity = THREE.MathUtils.lerp(1.7, 0.75, night); hemi.color.lerpColors(dayHemi, nightHemi, night);
    sun.intensity = THREE.MathUtils.lerp(2.6, 0.8, night); sun.color.lerpColors(daySun, nightSun, night);
    renderer.render(scene, camera);
  }
  resize();
  return {
    setProgress(v) { target = v; },
    hop(station, i) { const o = isles[station]?.hops[i]; if (o && !hops.has(o)) hops.set(o, { y: o.position.y, t: 0 }); },
    start() { renderer.setAnimationLoop((now) => { if (seen) frame(now); else last = now; }); },
  };
}
