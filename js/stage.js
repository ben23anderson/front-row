/*
 * The sets: the design studio, and a stage built from the player's choices.
 * The runway runs toward the viewer along z. Models come out at the back and walk to the front.
 */

const RUNWAY = { back: -5.2, front: 3.6, high: 0.62, half: 0.95 };

/** Where models stop to pose: at the top, halfway, the end, and on the way back. */
const MARKS = [
  { id: 'top', name: 'As she steps out', z: -4.3 },
  { id: 'middle', name: 'Halfway down', z: -0.7 },
  { id: 'end', name: 'End of the runway', z: 2.9 },
  { id: 'back', name: 'On the way back', z: -0.7 }
];

/** @private Shorthand for a plain colored material. */
function paint(color, rough, metal, glow) {
  return new THREE.MeshStandardMaterial({ color: color, roughness: rough === undefined ? 0.8 : rough, metalness: metal || 0, emissive: glow ? color : '#000000', emissiveIntensity: glow || 0 });
}

/** @private Add a shape to a group at a place. */
function set_piece(group, geometry, material, x, y, z) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  group.add(m);
  return m;
}

/** @private A canvas painted by `draw`, as a texture. */
function painted(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  return canvas_texture(c);
}

/** @private Fill with a top-to-bottom blend of colors. */
function sky(c, w, h, colors) {
  const g = c.createLinearGradient(0, 0, 0, h);
  colors.forEach(function (k, i) { g.addColorStop(i / (colors.length - 1), k); });
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
}

/* ---- Runway shapes ---- */

/** @private The outline of the stage floor from above. Points are x and z. */
const OUTLINES = {
  straight: function () { const a = RUNWAY.half; return [[-a, RUNWAY.back], [a, RUNWAY.back], [a, RUNWAY.front], [-a, RUNWAY.front]]; },
  tee: function () { const a = RUNWAY.half, f = RUNWAY.front; return [[-a, RUNWAY.back], [a, RUNWAY.back], [a, f - 1.7], [2.7, f - 1.7], [2.7, f], [-2.7, f], [-2.7, f - 1.7], [-a, f - 1.7]]; },
  round: function () {
    const p = [[-RUNWAY.half, RUNWAY.back], [RUNWAY.half, RUNWAY.back]];
    for (let i = 0; i <= 30; i++) { const a = -0.55 + i / 30 * (Math.PI + 1.1); p.push([Math.cos(a) * 1.85, 2.0 + Math.sin(a) * 1.85]); }
    return p;
  },
  cross: function () { const a = RUNWAY.half; return [[-a, RUNWAY.back], [a, RUNWAY.back], [a, -1.6], [2.9, -1.6], [2.9, 0.2], [a, 0.2], [a, RUNWAY.front], [-a, RUNWAY.front], [-a, 0.2], [-2.9, 0.2], [-2.9, -1.6], [-a, -1.6]]; },
  star: function () {
    const p = [];
    for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i - 4.5) * Math.PI / 5 + Math.PI / 10 + 0.314, r = i % 2 ? 2.6 : 1.45; p.push([Math.cos(a) * r, 1.9 + Math.sin(a) * r * 0.86]); }
    return [[-RUNWAY.half, RUNWAY.back], [RUNWAY.half, RUNWAY.back]].concat(p);
  }
};

/** @private The walking surface of a floor. */
function floor_material(floor) {
  const f = FLOORS[floor];
  const map = painted(512, 512, function (c, w) {
    c.fillStyle = f.color; c.fillRect(0, 0, w, w);
    if (floor === 'checker') { c.fillStyle = '#2a2430'; c.fillRect(0, 0, 256, 256); c.fillRect(256, 256, 256, 256); }
    if (floor === 'tiles') { const k = ['#ff6fb5', '#ffd84a', '#5fe0d0', '#a77bff']; for (let i = 0; i < 16; i++) { c.fillStyle = k[(i * 7 + (i >> 2)) % 4]; c.fillRect(i % 4 * 128 + 5, (i >> 2) * 128 + 5, 118, 118); } }
    if (floor === 'wood') for (let i = 0; i < 6; i++) { c.fillStyle = mix(f.color, i % 2 ? '#8a5a32' : '#e8c090', 0.25); c.fillRect(0, i * 85.4, w, 81); c.strokeStyle = 'rgba(90,50,20,.3)'; for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(0, i * 85.4 + 12 + k * 19); c.bezierCurveTo(150, i * 85.4 + 5 + k * 19, 350, i * 85.4 + 22 + k * 19, w, i * 85.4 + 12 + k * 19); c.stroke(); } }
    if (floor === 'grass') for (let i = 0; i < 2600; i++) { c.fillStyle = noise(i) > 0.5 ? 'rgba(200,240,140,.4)' : 'rgba(30,90,40,.3)'; c.fillRect(noise(i + 9) * w, noise(i + 77) * w, 2, 7); }
    if (floor === 'carpet') { for (let i = 0; i < 3000; i++) { c.fillStyle = noise(i) > 0.5 ? 'rgba(255,120,130,.16)' : 'rgba(60,0,10,.16)'; c.fillRect(noise(i + 9) * w, noise(i + 77) * w, 3, 3); } }
    if (floor === 'ice') { c.strokeStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 9; i++) { c.lineWidth = 1 + noise(i) * 2; c.beginPath(); let x = noise(i + 3) * w, y = noise(i + 5) * w; c.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (noise(i * 9 + k) - 0.5) * 190; y += (noise(i * 7 + k + 50) - 0.5) * 190; c.lineTo(x, y); } c.stroke(); } }
  });
  const size = { checker: 0.55, tiles: 0.28, wood: 0.5 }[floor] || 0.4;
  map.repeat.set(size, size);
  return new THREE.MeshStandardMaterial({ map: map, roughness: Math.max(0.08, f.gloss), metalness: f.gloss < 0.3 ? 0.25 : 0, emissive: floor === 'tiles' ? '#ffffff' : '#000000', emissiveMap: floor === 'tiles' ? map : null, emissiveIntensity: floor === 'tiles' ? 0.55 : 0 });
}

/** @private The raised runway with lit edges. */
function build_runway(group, design, glow) {
  const outline = OUTLINES[design.shape]();
  const shape = new THREE.Shape(outline.map(function (p) { return new THREE.Vector2(p[0], -p[1]); }));
  const g = new THREE.ExtrudeGeometry(shape, { depth: RUNWAY.high, bevelEnabled: false });
  g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, [floor_material(design.floor), paint('#2c1030', 0.5)]);
  m.receiveShadow = true;
  group.add(m);
  const line = outline.concat([outline[0]]);
  const light = paint(glow, 0.4, 0, 1.6);
  for (let i = 1; i < line.length - 1; i++) {
    const a = line[i], b = line[i + 1];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const bar = set_piece(group, new THREE.BoxGeometry(0.05, 0.05, long), light, (a[0] + b[0]) / 2, RUNWAY.high - 0.03, (a[1] + b[1]) / 2);
    bar.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]);
    bar.castShadow = false;
  }
}

/* ---- Backdrops ---- */

const WALL = { w: 13, h: 6.4, z: -7.4 };

/** @private A painted flat behind the stage. */
function flat(group, draw, glow) {
  const map = painted(1024, 512, draw);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(WALL.w, WALL.h), new THREE.MeshStandardMaterial({ map: map, roughness: 0.9, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: glow === undefined ? 0.55 : glow }));
  m.position.set(0, WALL.h / 2 + 0.1, WALL.z);
  group.add(m);
  return m;
}

/** @private Repeat something on both sides of the back of the stage. */
function pairs(list, add) { list.forEach(function (p, i) { [-1, 1].forEach(function (s) { add(p[0] * s, p[1], p[2], s, i); }); }); }

const flower_shape = new THREE.IcosahedronGeometry(1, 1);

const SCENES = {
  curtain: function (g, glow) {
    const color = '#8c1238';
    set_piece(g, grid(6, 150, function (c, r) { const x = (c - 0.5) * WALL.w; return [x, WALL.h * (1 - r) + 0.1, WALL.z + 0.25 + Math.sin(c * 130) * 0.15]; }), new THREE.MeshStandardMaterial({ color: color, roughness: 0.65, side: 2 }), 0, 0, 0);
    [-1, 1].forEach(function (s) { set_piece(g, grid(20, 40, function (c, r) { const pull = Math.pow(r, 0.7); return [s * (6.2 - c * 3.6 * (1 - pull * 0.62)), WALL.h - r * 6, WALL.z + 0.8 + Math.sin(c * 40) * 0.12]; }), new THREE.MeshStandardMaterial({ color: '#b01a48', roughness: 0.6, side: 2 }), 0, 0, 0); });
    set_piece(g, grid(8, 90, function (c, r) { const dip = Math.abs(Math.sin(c * Math.PI * 5)); return [(c - 0.5) * WALL.w, WALL.h + 0.1 - r * (0.6 + dip * 0.7), WALL.z + 1 + Math.sin(c * 190) * 0.05]; }), new THREE.MeshStandardMaterial({ color: '#d9a43a', roughness: 0.5, side: 2 }), 0, 0, 0);
  },
  screen: function (g, glow) {
    flat(g, function (c, w, h) { c.fillStyle = '#160a22'; c.fillRect(0, 0, w, h); }, 0.2);
    const wall = new THREE.Group(); g.add(wall); g.userData.dots = [];
    const box = new THREE.BoxGeometry(0.62, 0.62, 0.1);
    for (let y = 0; y < 8; y++) for (let x = -8; x <= 8; x++) { const m = set_piece(wall, box, paint(glow, 0.4, 0, 0.5), x * 0.7, 0.85 + y * 0.7, WALL.z + 0.3); m.castShadow = false; g.userData.dots.push({ m: m, x: x, y: y }); }
  },
  city: function (g) {
    flat(g, function (c, w, h) {
      sky(c, w, h, ['#0d0b2e', '#3a1c5e', '#d8508a']);
      c.fillStyle = '#fff3c8'; c.beginPath(); c.arc(790, 92, 36, 0, 7); c.fill();
      for (let i = 0; i < 60; i++) { c.globalAlpha = noise(i); c.fillRect(noise(i + 5) * w, noise(i + 9) * 210, 2, 2); } c.globalAlpha = 1;
    });
    for (let i = 0; i < 17; i++) {
      const x = (i - 8) * 0.8, tall = 1.9 + noise(i * 3) * 3.0, deep = noise(i) * 0.9;
      const map = painted(64, 128, function (c, w, h) { c.fillStyle = mix('#22184a', '#0f0b26', noise(i)); c.fillRect(0, 0, w, h); for (let k = 0; k < 60; k++) if (noise(k * 7 + i * 31) > 0.42) { c.fillStyle = noise(k + i) > 0.3 ? '#ffd98a' : '#8ae0ff'; c.fillRect(6 + k % 6 * 9, 6 + Math.floor(k / 6) * 12, 5, 7); } });
      set_piece(g, new THREE.BoxGeometry(0.75, tall, 0.5), new THREE.MeshStandardMaterial({ map: map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.9 }), x, tall / 2, WALL.z + 0.5 + deep);
    }
  },
  garden: function (g) {
    flat(g, function (c, w, h) { sky(c, w, h, ['#9fdcf5', '#e8f8f0', '#c8ecb0']); for (let i = 0; i < 9; i++) { c.fillStyle = 'rgba(255,255,255,.8)'; const x = noise(i) * w, y = 40 + noise(i + 4) * 130; [0, 34, 66].forEach(function (d, k) { c.beginPath(); c.arc(x + d, y - (k === 1 ? 12 : 0), 26, 0, 7); c.fill(); }); } for (let i = 0; i < 40; i++) { c.fillStyle = mix('#5aa84a', '#8fd070', noise(i)); c.beginPath(); c.arc(noise(i + 8) * w, h - 20 + noise(i) * 30, 50 + noise(i + 2) * 50, 0, 7); c.fill(); } });
    [0, 1, 2].forEach(function (k) {
      const z = WALL.z + 1.0 + k * 1.05, r = 1.95 - k * 0.12;
      set_piece(g, new THREE.TorusGeometry(r, 0.07, 8, 40, Math.PI), paint('#fff8f0', 0.7), 0, 1.75, z);
      [-1, 1].forEach(function (s) { set_piece(g, new THREE.CylinderGeometry(0.07, 0.07, 1.75, 10), paint('#fff8f0', 0.7), r * s, 0.87, z); });
      for (let i = 0; i < 62; i++) { const a = i / 61 * (Math.PI + 1.3) - 0.65, up = Math.max(0, Math.sin(a)); const x = Math.abs(a - Math.PI / 2) > Math.PI / 2 ? r * Math.sign(Math.cos(a)) : Math.cos(a) * r, y = Math.abs(a - Math.PI / 2) > Math.PI / 2 ? 1.75 - (Math.abs(a - Math.PI / 2) - Math.PI / 2) * 2.4 : 1.75 + up * r; const m = set_piece(g, flower_shape, paint(['#ff8fc0', '#ffffff', '#5fae5a', '#ff5f9a', '#5fae5a'][i % 5], 0.8), x + (noise(i) - 0.5) * 0.2, y + (noise(i + 3) - 0.5) * 0.16, z + (noise(i + 7) - 0.5) * 0.22); m.scale.setScalar(0.09 + noise(i + 11) * 0.06); }
    });
  },
  beach: function (g) {
    flat(g, function (c, w, h) {
      sky(c, w, h, ['#5a3a9a', '#ff6f91', '#ffb36a', '#ffe39a']); c.fillStyle = '#fff6d0'; c.beginPath(); c.arc(w / 2, 300, 78, 0, 7); c.fill();
      c.fillStyle = '#e8688a'; c.fillRect(0, 330, w, 182); for (let i = 0; i < 90; i++) { c.fillStyle = noise(i) > 0.5 ? 'rgba(255,220,150,.6)' : 'rgba(120,60,150,.4)'; const y = 332 + noise(i + 3) * 170; c.fillRect(w / 2 + (noise(i + 6) - 0.5) * (200 + (y - 330) * 4), y, 30 + noise(i) * 70, 3); }
    });
    pairs([[4.6, 0, WALL.z + 1.4], [6.0, 0, WALL.z + 2.4]], function (x, y, z) { palm(g, x, y, z, 1.35); });
  },
  peaks: function (g) {
    flat(g, function (c, w, h) { sky(c, w, h, ['#2a4a90', '#7fb0e8', '#e8f2ff']); });
    [[-4, 3.8, 2.6], [-1.3, 4.8, 3.1], [2.1, 4.2, 2.9], [4.9, 3.4, 2.5]].forEach(function (p, i) { const m = set_piece(g, new THREE.ConeGeometry(p[2], p[1], 7), paint('#7a94c4', 0.9), p[0], p[1] / 2, WALL.z + 0.9 + i % 2 * 0.3); m.rotation.y = i; m.scale.z = 0.3; const s = set_piece(g, new THREE.ConeGeometry(p[2] * 0.47, p[1] * 0.46, 7), paint('#ffffff', 0.8), p[0], p[1] * 0.785, WALL.z + 0.94 + i % 2 * 0.3); s.rotation.y = i; s.scale.z = 0.36; });
    pairs([[3.1, 0, WALL.z + 1.7], [4.4, 0, WALL.z + 2.3], [5.6, 0, WALL.z + 1.8]], function (x, y, z, s, i) { pine(g, x, y, z, 1.2 + i * 0.12); });
  },
  space: function (g) {
    flat(g, function (c, w, h) { sky(c, w, h, ['#07051c', '#1c1048', '#3a1a6a']); for (let i = 0; i < 260; i++) { c.globalAlpha = 0.3 + noise(i) * 0.7; c.fillStyle = '#fff'; const s = 1 + noise(i + 2) * 2.4; c.fillRect(noise(i + 5) * w, noise(i + 9) * h, s, s); } c.globalAlpha = 1; });
    set_piece(g, new THREE.SphereGeometry(1.35, 40, 26), paint('#ff8a6a', 0.7, 0, 0.18), -3.3, 3.9, WALL.z + 1.5);
    const ring = set_piece(g, new THREE.TorusGeometry(2.05, 0.13, 6, 60), paint('#ffe0a8', 0.5, 0, 0.4), -3.3, 3.9, WALL.z + 1.5); ring.scale.z = 0.12; ring.rotation.set(1.25, 0.25, 0);
    set_piece(g, new THREE.SphereGeometry(0.72, 30, 20), paint('#6fd0ff', 0.6, 0, 0.2), 3.5, 4.6, WALL.z + 1.4);
    set_piece(g, new THREE.SphereGeometry(0.34, 24, 16), paint('#d0b0ff', 0.6, 0, 0.3), 4.8, 2.6, WALL.z + 1.6);
  },
  disco: function (g, glow) {
    flat(g, function (c, w, h) { sky(c, w, h, ['#1c0838', '#5a1470', '#a81c80']); for (let i = 0; i < 26; i++) { const g2 = c.createRadialGradient(w / 2, 150, 0, w / 2, 150, 900); g2.addColorStop(0, 'rgba(255,200,240,.38)'); g2.addColorStop(1, 'rgba(255,200,240,0)'); c.fillStyle = g2; const a = i / 26 * 6.283; c.beginPath(); c.moveTo(w / 2, 150); c.lineTo(w / 2 + Math.cos(a) * 1000, 150 + Math.sin(a) * 1000); c.lineTo(w / 2 + Math.cos(a + 0.12) * 1000, 150 + Math.sin(a + 0.12) * 1000); c.fill(); } });
    g.userData.spin = [];
    [[0, 4.5, 1.0], [-3.2, 3.9, 0.6], [3.2, 3.9, 0.6], [-5, 4.8, 0.42], [5, 4.8, 0.42]].forEach(function (b) { const m = set_piece(g, new THREE.SphereGeometry(b[2], 24, 16), new THREE.MeshStandardMaterial({ color: '#f0f0ff', metalness: 1, roughness: 0.12, flatShading: true }), b[0], b[1], WALL.z + 1.7); set_piece(g, new THREE.CylinderGeometry(0.012, 0.012, 4, 6), paint('#999999'), b[0], b[1] + b[2] + 2, WALL.z + 1.7); g.userData.spin.push(m); });
  },
  palace: function (g) {
    flat(g, function (c, w, h) { c.fillStyle = '#f4e6cc'; c.fillRect(0, 0, w, h); for (let i = 0; i < 5; i++) { const x = 102 + i * 205; c.fillStyle = '#26346e'; c.beginPath(); c.moveTo(x - 58, h); c.lineTo(x - 58, 210); c.arc(x, 210, 58, Math.PI, 0); c.lineTo(x + 58, h); c.fill(); c.strokeStyle = '#d9a43a'; c.lineWidth = 8; c.stroke(); c.lineWidth = 4; c.beginPath(); c.moveTo(x, 152); c.lineTo(x, h); c.moveTo(x - 58, 300); c.lineTo(x + 58, 300); c.moveTo(x - 58, 400); c.lineTo(x + 58, 400); c.stroke(); c.fillStyle = '#fff'; for (let k = 0; k < 12; k++) c.fillRect(x - 50 + noise(i * 20 + k) * 100, 170 + noise(k + i * 9) * 200, 2, 2); } c.fillStyle = '#d9a43a'; c.fillRect(0, 60, w, 10); c.fillRect(0, 92, w, 4); }, 0.4);
    pairs([[2.4, 0, WALL.z + 1.2], [4.7, 0, WALL.z + 1.7]], function (x, y, z) { column(g, x, y, z, 5.2); });
    const c = new THREE.Group(); c.position.set(0, 5.1, WALL.z + 2.2); g.add(c);
    [1.05, 0.62].forEach(function (r, k) { const t = set_piece(c, new THREE.TorusGeometry(r, 0.035, 8, 40), paint('#e8b84a', 0.25, 0.8), 0, k * 0.45, 0); t.rotation.x = Math.PI / 2; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; set_piece(c, new THREE.SphereGeometry(0.055, 10, 8), paint('#fff0c0', 0.4, 0, 1.8), Math.cos(a) * r, k * 0.45 + 0.11, Math.sin(a) * r); set_piece(c, new THREE.OctahedronGeometry(0.06), paint('#ffffff', 0.05, 0.3), Math.cos(a) * r, k * 0.45 - 0.12, Math.sin(a) * r); } });
  },
  candy: function (g) {
    flat(g, function (c, w, h) { sky(c, w, h, ['#ffb8dc', '#ffe0f0', '#d8f4ff']); for (let i = 0; i < 12; i++) { c.fillStyle = 'rgba(255,255,255,.85)'; const x = noise(i) * w, y = 40 + noise(i + 4) * 200; [0, 40, 80].forEach(function (d, k) { c.beginPath(); c.arc(x + d, y - (k === 1 ? 16 : 0), 32, 0, 7); c.fill(); }); } });
    pairs([[2.5, 0, WALL.z + 1.3], [4.1, 0, WALL.z + 1.9], [5.6, 0, WALL.z + 1.4]], function (x, y, z, s, i) { lollipop(g, x, y, z, 1.7 - i * 0.2, i + (s > 0 ? 3 : 0)); });
    for (let i = 0; i < 7; i++) { const m = set_piece(g, new THREE.SphereGeometry(0.55, 24, 14, 0, 6.3, 0, 1.6), paint(['#ff7ab8', '#ffd84a', '#8fe0c8', '#c3a4f0'][i % 4], 0.35), (i - 3) * 1.5, 0.1, WALL.z + 2.4); m.scale.y = 1.1; }
  },
  jungle: function (g) {
    flat(g, function (c, w, h) { sky(c, w, h, ['#0f3a2c', '#1f6a44', '#9fd070']); for (let i = 0; i < 90; i++) { c.save(); c.translate(noise(i) * w, noise(i + 5) * h); c.rotate(noise(i + 9) * 6.3); c.fillStyle = mix('#0f5030', '#5ab050', noise(i + 2)); c.beginPath(); c.ellipse(0, 0, 70, 20, 0, 0, 7); c.fill(); c.restore(); } });
    pairs([[2.5, 0, WALL.z + 1.4], [4.2, 0, WALL.z + 2.2], [5.8, 0, WALL.z + 1.6]], function (x, y, z, s, i) { palm(g, x, y, z, 1.25 + i * 0.12, '#2f8a48'); });
    for (let i = 0; i < 34; i++) { const s = i % 2 ? 1 : -1; const m = set_piece(g, new THREE.SphereGeometry(1, 10, 6), paint(mix('#1f7a40', '#8fd050', noise(i)), 0.8), s * (1.8 + noise(i + 3) * 4.4), 0.3 + noise(i + 6) * 0.7, WALL.z + 1.6 + noise(i + 9) * 1.2); m.scale.set(0.12, 0.65, 0.34); m.rotation.set(noise(i) - 0.5, noise(i + 2) * 3, (noise(i + 4) - 0.5) * 1.8); }
  },
  diner: function (g) {
    flat(g, function (c, w, h) { c.fillStyle = '#7fd8d8'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffffff'; c.fillRect(0, 330, w, 182); for (let i = 0; i < 32; i++) for (let k = 0; k < 4; k++) if ((i + k) % 2) { c.fillStyle = '#e0243b'; c.fillRect(i * 32, 384 + k * 32, 32, 32); } c.fillStyle = '#c9ced8'; c.fillRect(0, 322, w, 14); }, 0.35);
    const neon = function (color) { return paint(color, 0.4, 0, 2.4); };
    set_piece(g, new THREE.TorusGeometry(1.25, 0.05, 8, 50), neon('#ff4f9a'), 0, 4.15, WALL.z + 0.4); set_piece(g, new THREE.TorusGeometry(1.42, 0.035, 8, 50), neon('#5fe0ff'), 0, 4.15, WALL.z + 0.4);
    const cup = set_piece(g, new THREE.CylinderGeometry(0.42, 0.26, 1.0, 24, 1, true), paint('#ffd0e4', 0.3, 0, 0.5), 0, 3.95, WALL.z + 0.6); cup.material.side = 2; set_piece(g, new THREE.SphereGeometry(0.43, 20, 14), paint('#ffffff', 0.7, 0, 0.4), 0, 4.5, WALL.z + 0.6); set_piece(g, new THREE.SphereGeometry(0.13, 14, 10), neon('#e0243b'), 0, 4.98, WALL.z + 0.6);
    pairs([[2.6, 0, WALL.z + 1.5], [3.9, 0, WALL.z + 1.7], [5.2, 0, WALL.z + 1.5]], function (x, y, z) { set_piece(g, new THREE.CylinderGeometry(0.05, 0.05, 0.8, 12), paint('#dfe4ec', 0.15, 0.9), x, 0.4, z); set_piece(g, new THREE.CylinderGeometry(0.33, 0.33, 0.17, 28), paint('#e0243b', 0.35), x, 0.86, z); set_piece(g, new THREE.CylinderGeometry(0.34, 0.34, 0.05, 28), paint('#dfe4ec', 0.15, 0.9), x, 0.8, z); });
  },
  amps: function (g, glow) {
    flat(g, function (c, w, h) { sky(c, w, h, ['#0c0a12', '#2a1220', '#6a1020']); }, 0.4);
    pairs([[2.2, 0, WALL.z + 1.2], [3.75, 0, WALL.z + 1.35], [5.3, 0, WALL.z + 1.6]], function (x, y, z, s, i) { for (let k = 0; k < 4 - i; k++) speaker(g, x, k * 1.18, z, 1.4); });
    const bolt = new THREE.Shape(); [[0.3, 1.5], [-0.75, -0.2], [-0.1, -0.2], [-0.45, -1.6], [0.8, 0.35], [0.1, 0.35], [0.65, 1.5]].forEach(function (p, i) { if (i) bolt.lineTo(p[0], p[1]); else bolt.moveTo(p[0], p[1]); });
    set_piece(g, new THREE.ExtrudeGeometry(bolt, { depth: 0.12, bevelEnabled: false }), paint(glow, 0.4, 0, 1.8), 0, 4.0, WALL.z + 0.6);
  }
};

/* ---- Things to stand along the runway ---- */

/** @private */
function palm(g, x, y, z, s, leaf) {
  const t = new THREE.Group(); t.position.set(x, y, z); t.scale.setScalar(s); g.add(t);
  const lean_ = x > 0 ? 0.25 : -0.25;
  for (let i = 0; i < 8; i++) set_piece(t, new THREE.CylinderGeometry(0.075 - i * 0.003, 0.095 - i * 0.003, 0.34, 9), paint(i % 2 ? '#a5744a' : '#8f6038', 0.9), lean_ * Math.pow(i / 8, 2), 0.15 + i * 0.29, 0);
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; const f = grid(10, 2, function (c, r) { const w = Math.sin(r * Math.PI * 0.92 + 0.15) * 0.17; return [Math.cos(a) * r * 1.05 - Math.sin(a) * (c - 0.5) * w * 2, 0.25 * Math.sin(r * 2.6) - r * r * 0.65 - Math.abs(c - 0.5) * 0.1, Math.sin(a) * r * 1.05 + Math.cos(a) * (c - 0.5) * w * 2]; }); const m = set_piece(t, f, new THREE.MeshStandardMaterial({ color: leaf || '#3fa858', roughness: 0.8, side: 2, flatShading: true }), lean_, 2.35, 0); m.castShadow = true; }
}
/** @private */
function pine(g, x, y, z, s) {
  const t = new THREE.Group(); t.position.set(x, y, z); t.scale.setScalar(s); g.add(t);
  set_piece(t, new THREE.CylinderGeometry(0.06, 0.08, 0.3, 8), paint('#7a5236'), 0, 0.15, 0);
  [[0.55, 0.75, 0.6], [0.43, 0.65, 1.02], [0.30, 0.55, 1.4]].forEach(function (c) { set_piece(t, new THREE.ConeGeometry(c[0], c[1], 9), paint('#2f7a5a', 0.9), 0, c[2], 0); set_piece(t, new THREE.ConeGeometry(c[0] * 0.62, c[1] * 0.5, 9), paint('#ffffff', 0.9), 0, c[2] + c[1] * 0.27, 0); });
}
/** @private */
function column(g, x, y, z, h) {
  set_piece(g, new THREE.CylinderGeometry(0.2, 0.23, h, 20), paint('#fffaf0', 0.5), x, y + h / 2, z);
  [0.08, h - 0.08].forEach(function (k) { set_piece(g, new THREE.BoxGeometry(0.62, 0.17, 0.62), paint('#e8b84a', 0.35, 0.5), x, y + k, z); });
}
/** @private */
function lollipop(g, x, y, z, s, n) {
  const map = painted(256, 256, function (c) { c.fillStyle = ['#ff6fb5', '#7cc7f5', '#ffd84a', '#c3a4f0', '#8fe0a8', '#ff8f6a'][n % 6]; c.fillRect(0, 0, 256, 256); c.strokeStyle = '#fff'; c.lineWidth = 20; c.beginPath(); for (let i = 0; i < 120; i++) { const a = i * 0.16, r = i * 1.05; c.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } c.stroke(); });
  set_piece(g, new THREE.CylinderGeometry(0.035 * s, 0.035 * s, 1.5 * s, 10), paint('#ffffff', 0.4), x, y + 0.75 * s, z);
  const side = paint('#ffffff', 0.25); const face = new THREE.MeshStandardMaterial({ map: map, roughness: 0.25 });
  const m = set_piece(g, new THREE.CylinderGeometry(0.5 * s, 0.5 * s, 0.14 * s, 36), [side, face, face], x, y + 1.85 * s, z); m.rotation.x = Math.PI / 2;
}
/** @private */
function speaker(g, x, y, z, s) {
  set_piece(g, new THREE.BoxGeometry(0.95 * s, 0.82 * s, 0.5 * s), paint('#1e1a24', 0.7), x, y + 0.42 * s, z);
  const c = set_piece(g, new THREE.CylinderGeometry(0.31 * s, 0.31 * s, 0.05, 28), paint('#4a4456', 0.4, 0.3), x, y + 0.38 * s, z + 0.26 * s); c.rotation.x = Math.PI / 2;
  const d = set_piece(g, new THREE.SphereGeometry(0.12 * s, 16, 10), paint('#c9ced8', 0.25, 0.7), x, y + 0.38 * s, z + 0.26 * s); d.scale.z = 0.4;
}

const PROP_SHAPES = {
  none: function () {},
  flowers: function (g, x, z) {
    set_piece(g, new THREE.LatheGeometry([[0.13, 0], [0.18, 0.04], [0.08, 0.14], [0.10, 0.3], [0.24, 0.52], [0.27, 0.62]].map(function (p) { return new THREE.Vector2(p[0], p[1]); }), 24), new THREE.MeshStandardMaterial({ color: '#fffaf2', roughness: 0.4, side: 2 }), x, 0, z);
    for (let i = 0; i < 26; i++) { const a = i * 2.4, r = Math.sqrt(i / 26) * 0.33; const m = set_piece(g, flower_shape, paint(['#ff8fc0', '#ffffff', '#ff5f9a', '#ffd0e4', '#6ab85f'][i % 5], 0.85), x + Math.cos(a) * r, 0.72 + (0.33 - r) * 0.85, z + Math.sin(a) * r); m.scale.setScalar(0.09); }
  },
  columns: function (g, x, z) { column(g, x, 0, z, 2.3); set_piece(g, new THREE.SphereGeometry(0.24, 20, 14), paint('#ffffff', 0.35), x, 2.5, z); },
  palms: function (g, x, z) { palm(g, x, 0, z, 0.95); },
  balloons: function (g, x, z, i) {
    const k = ['#ff6fb5', '#ffd84a', '#7cc7f5', '#c3a4f0', '#8fe0a8'];
    [[0, 1.9], [0.24, 1.62], [-0.22, 1.66], [0.05, 1.4]].forEach(function (b, n) { const m = set_piece(g, new THREE.SphereGeometry(0.2, 20, 14), paint(k[(i + n) % 5], 0.18), x + b[0], b[1], z + (n % 2) * 0.15); m.scale.y = 1.2; const s = set_piece(g, new THREE.CylinderGeometry(0.004, 0.004, b[1], 4), paint('#ffffff'), x + b[0] / 2, b[1] / 2, z); s.rotation.z = -b[0] / b[1]; });
    set_piece(g, new THREE.BoxGeometry(0.26, 0.2, 0.26), paint('#d40f7c', 0.5), x, 0.1, z);
  },
  neon: function (g, x, z, i, glow) { const s = new THREE.Shape(); [[-0.36, 0.17], [0.05, 0.17], [0.05, 0.4], [0.46, 0], [0.05, -0.4], [0.05, -0.17], [-0.36, -0.17]].forEach(function (p, n) { if (n) s.lineTo(p[0], p[1]); else s.moveTo(p[0], p[1]); }); const m = set_piece(g, new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: false }), paint(glow, 0.4, 0, 1.8), x, 1.45, z); m.rotation.z = -Math.PI / 2; set_piece(g, new THREE.CylinderGeometry(0.03, 0.03, 1.1, 8), paint('#2c2434', 0.4, 0.5), x, 0.5, z); },
  speakers: function (g, x, z) { speaker(g, x, 0, z, 0.72); speaker(g, x, 0.6, z, 0.72); },
  trees: function (g, x, z) { pine(g, x, 0, z, 1.15); },
  lollipops: function (g, x, z, i) { lollipop(g, x, 0, z, 0.86, i); },
  crystals: function (g, x, z, i, glow) { [[0, 1.25, 0.2, 0], [0.24, 0.75, 0.14, -0.35], [-0.22, 0.85, 0.15, 0.3]].forEach(function (c) { const m = set_piece(g, new THREE.OctahedronGeometry(1), new THREE.MeshStandardMaterial({ color: mix(glow, '#ffffff', 0.5), roughness: 0.06, metalness: 0.2, emissive: glow, emissiveIntensity: 0.4, flatShading: true }), x + c[0], c[1] * 0.5, z); m.scale.set(c[2], c[1] * 0.62, c[2]); m.rotation.z = c[3]; }); },
  lanterns: function (g, x, z, i) { set_piece(g, new THREE.CylinderGeometry(0.03, 0.04, 1.75, 8), paint('#5a4632'), x, 0.87, z); const m = set_piece(g, new THREE.SphereGeometry(0.24, 18, 12), paint(['#ffd98a', '#ffb0a0', '#fff0c0'][i % 3], 0.6, 0, 1.3), x, 1.9, z); m.scale.y = 0.85; }
};

/* ---- Falling things ---- */

/** @private Petals, snow and the like. Returns a function that moves them. */
function build_effect(group, effect) {
  if (effect === 'none') return function () {};
  if (effect === 'beams') {
    const beams = [];
    for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 16, 6), new THREE.MeshBasicMaterial({ color: ['#ff3fa0', '#4fe0ff', '#9aff5f', '#b07bff'][i % 4], transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false })); m.position.set((i - 4.5) * 1.15, 4, -5.8); group.add(m); beams.push(m); }
    return function (time) { beams.forEach(function (b, i) { b.rotation.z = Math.sin(time * 0.9 + i * 0.8) * 0.75; b.rotation.x = 0.5 + Math.sin(time * 0.6 + i) * 0.35; }); };
  }
  const looks = {
    petals: { n: 130, size: 0.085, colors: ['#ff8fc0', '#ffd0e4', '#ffffff'], fall: 0.45, sway: 0.5 }, snow: { n: 330, size: 0.055, colors: ['#ffffff'], fall: 0.55, sway: 0.3 },
    confetti: { n: 230, size: 0.075, colors: ['#ff6fb5', '#ffd84a', '#5fe0b0', '#6fb7ff', '#a77bff'], fall: 1.0, sway: 0.4 }, bubbles: { n: 60, size: 0.17, colors: ['#e8f8ff', '#ffe0f4'], fall: -0.4, sway: 0.4 },
    sparkle: { n: 200, size: 0.06, colors: ['#fff6c8', '#ffffff', '#ffd0f0'], fall: 0.1, sway: 0.2 }, leaves: { n: 110, size: 0.11, colors: ['#8fd050', '#d8a030', '#5fae5a'], fall: 0.5, sway: 0.7 }
  }[effect];
  const map = painted(64, 64, function (c) {
    c.clearRect(0, 0, 64, 64); c.fillStyle = c.strokeStyle = '#fff';
    if (effect === 'petals' || effect === 'leaves') { c.beginPath(); c.moveTo(32, 4); c.quadraticCurveTo(62, 30, 32, 60); c.quadraticCurveTo(2, 30, 32, 4); c.fill(); }
    else if (effect === 'confetti') c.fillRect(12, 20, 40, 24);
    else if (effect === 'bubbles') { c.lineWidth = 3; c.beginPath(); c.arc(32, 32, 27, 0, 7); c.stroke(); c.globalAlpha = 0.16; c.fill(); c.globalAlpha = 0.9; c.beginPath(); c.arc(22, 21, 5, 0, 7); c.fill(); }
    else if (effect === 'sparkle') { c.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, r = k % 2 ? 6 : 31; c.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } c.fill(); }
    else { const g = c.createRadialGradient(32, 32, 0, 32, 32, 30); g.addColorStop(0.4, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }
  });
  const at = new Float32Array(looks.n * 3), color = new Float32Array(looks.n * 3);
  for (let i = 0; i < looks.n; i++) { const k = new THREE.Color(looks.colors[i % looks.colors.length]); color.set([k.r, k.g, k.b], i * 3); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(at, 3));
  g.setAttribute('color', new THREE.BufferAttribute(color, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ size: looks.size, map: map, vertexColors: true, transparent: true, depthWrite: false }));
  p.frustumCulled = false;
  group.add(p);
  return function (time) {
    for (let i = 0; i < looks.n; i++) {
      const high = 6.2, y = ((noise(i) * high - time * looks.fall * (0.7 + noise(i + 5) * 0.6)) % high + high) % high;
      at[i * 3] = (noise(i + 9) - 0.5) * 9 + Math.sin(time * 0.8 + i) * looks.sway;
      at[i * 3 + 1] = y;
      at[i * 3 + 2] = -6.4 + noise(i + 17) * 11 + Math.cos(time * 0.6 + i * 2) * looks.sway;
    }
    g.attributes.position.needsUpdate = true;
    if (effect === 'sparkle') p.material.opacity = 0.65 + Math.sin(time * 5) * 0.35;
  };
}

/* ---- The audience ---- */

/** @private Rows of guests in the dark on both sides. */
function build_audience(group, shape) {
  const body = new THREE.CapsuleGeometry(0.2, 0.42, 4, 10), ball_ = new THREE.SphereGeometry(0.125, 14, 10);
  const many = 84;
  const bodies = new THREE.InstancedMesh(body, paint('#ffffff', 0.9), many), heads = new THREE.InstancedMesh(ball_, paint('#ffffff', 0.9), many), tops = new THREE.InstancedMesh(ball_, paint('#ffffff', 0.9), many);
  const m = new THREE.Matrix4(), k = new THREE.Color();
  const wide = { straight: 1.75, tee: 1.75, round: 2.0, cross: 1.75, star: 1.9 }[shape];
  let n = 0;
  for (let row = 0; row < 3; row++) for (let i = 0; i < 14; i++) [-1, 1].forEach(function (s) {
    const z = -4.7 + i * 0.63 + row * 0.2;
    let near_ = wide + 0.35;
    if (shape === 'tee' && z > 1.4) near_ = 3.3;
    if (shape === 'cross' && z > -2.1 && z < 0.7) near_ = 3.5;
    if ((shape === 'round' || shape === 'star') && z > -0.4) near_ = 3.1;
    const x = s * (near_ + 0.45 + row * 0.68), y = 0.42 + row * 0.24, id = n++;
    m.makeTranslation(x, y, z); bodies.setMatrixAt(id, m); bodies.setColorAt(id, k.set(['#5a3a78', '#7a2a5a', '#2a4a7a', '#6a4a30', '#3a3a5a', '#a83a6a'][Math.floor(noise(id) * 6)]));
    m.makeTranslation(x, y + 0.53, z); heads.setMatrixAt(id, m); heads.setColorAt(id, k.set(['#f0c4a4', '#8d5a3c', '#c98f68', '#5f3a28'][Math.floor(noise(id + 50) * 4)]));
    m.makeScale(1.12, 1.05, 1.12).setPosition(x + s * 0.022, y + 0.562, z - 0.012); tops.setMatrixAt(id, m); tops.setColorAt(id, k.set(['#1d1719', '#6b3a22', '#efd08c', '#8c1a34', '#3a241c'][Math.floor(noise(id + 90) * 5)]));
  });
  [bodies, heads, tops].forEach(function (o) { o.count = n; group.add(o); });
}

/* ---- Putting it together ---- */

/** Build the stage. Returns { group, update(time, beat) }. */
function build_stage(design) {
  const g = new THREE.Group();
  const colors = LIGHTS[design.light].colors;
  const glow = colors[0] === '#ffffff' ? '#ffe6f4' : colors[0];
  set_piece(g, new THREE.PlaneGeometry(40, 30).rotateX(-Math.PI / 2), paint('#2a0c30', 0.85), 0, 0, 0);
  set_piece(g, new THREE.BoxGeometry(WALL.w, RUNWAY.high, 2.6), [paint('#2c1030'), paint('#2c1030'), floor_material(design.floor), paint('#2c1030'), paint('#2c1030'), paint('#2c1030')], 0, RUNWAY.high / 2, RUNWAY.back - 1.0);
  const back = new THREE.Group(); back.position.y = RUNWAY.high * 0.4; g.add(back);
  SCENES[design.backdrop](back, glow);
  build_runway(g, design, glow);
  build_audience(g, design.shape);
  // Props go in fixed places, where they frame the runway and never hide it
  const edge = { straight: 1.5, tee: 1.5, round: 1.5, cross: 1.5, star: 1.5 }[design.shape];
  let i = 0;
  [-4.0, -2.45, design.shape === 'cross' ? 1.0 : -0.9].forEach(function (z) { [-1, 1].forEach(function (s) { PROP_SHAPES[design.prop](g, s * edge, z, i++, glow); }); });
  const move = build_effect(g, design.effect);

  // Lights
  g.add(new THREE.HemisphereLight('#fff0fa', '#5a3060', 0.8));
  const key = new THREE.SpotLight('#fff6ec', 112, 30, 0.42, 0.5, 2);
  key.position.set(-2.6, 7, 8.2); key.target.position.set(0, 1.3, -0.6); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03;
  g.add(key, key.target);
  const lamps = [];
  for (let k = 0; k < 2; k++) {
    const lamp = new THREE.SpotLight(colors[k % colors.length], 120, 22, 0.5, 0.8, 2);
    lamp.position.set((k - 0.5) * 5.2, 6.2, -4.6);
    lamp.target.position.set(0, 0.8, -1.2 + k * 1.6);
    g.add(lamp, lamp.target); lamps.push(lamp);
  }
  // Visible lamps and their beams on a truss
  set_piece(g, new THREE.BoxGeometry(11, 0.09, 0.09), paint('#8a8496', 0.4, 0.7), 0, 6.3, -4.6); set_piece(g, new THREE.BoxGeometry(11, 0.09, 0.09), paint('#8a8496', 0.4, 0.7), 0, 6.0, -4.6);
  const cones = [];
  for (let k = 0; k < 7; k++) {
    const x = (k - 3) * 1.6, color = colors[k % colors.length];
    const can = new THREE.Group(); can.position.set(x, 5.95, -4.8); g.add(can);
    set_piece(can, new THREE.CylinderGeometry(0.11, 0.17, 0.34, 14), paint('#1e1a24', 0.5, 0.5), 0, -0.12, 0);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.95, 6, 24, 1, true).translate(0, -3, 0), new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, side: 2 }));
    cone.position.y = -0.25; can.add(cone); cones.push(can);
  }
  return {
    group: g, key: key,
    update: function (time, beat) {
      move(time);
      cones.forEach(function (c, k) { c.rotation.z = Math.sin(time * 0.7 + k * 0.9) * 0.28; c.rotation.x = 0.04 + Math.sin(time * 0.5 + k) * 0.08; });
      lamps.forEach(function (l, k) { l.target.position.x = Math.sin(time * 0.7 + k * 1.4) * 0.8; });
      if (back.userData.spin) back.userData.spin.forEach(function (m, k) { m.rotation.y = time * (0.5 + k * 0.1); });
      if (back.userData.dots) back.userData.dots.forEach(function (d) { const v = 0.5 + 0.5 * Math.sin(Math.hypot(d.x, (d.y - 3.5) * 1.3) * 0.9 - beat * Math.PI / 2); d.m.material.emissiveIntensity = 0.12 + v * v * 1.7; d.m.material.emissive.set(colors[(Math.abs(d.x) + d.y) % colors.length]); });
    }
  };
}

/** Build the design studio, where the looks are made. */
function build_studio() {
  const g = new THREE.Group();
  const boards = painted(512, 512, function (c, w) { for (let i = 0; i < 8; i++) { c.fillStyle = mix('#c08a5a', i % 2 ? '#a8744a' : '#d8a878', noise(i)); c.fillRect(i * 64, 0, 62, w); c.fillStyle = '#7a4e2c'; c.fillRect(i * 64 + 62, 0, 2, w); c.fillRect(i * 64, noise(i + 3) * w, 62, 2); } });
  boards.repeat.set(5, 4);
  set_piece(g, new THREE.PlaneGeometry(14, 10).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: boards, roughness: 0.55 }), 0, 0, 1);
  const wall = painted(1024, 512, function (c, w, h) { c.fillStyle = '#ffd3e6'; c.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { c.fillStyle = i % 2 ? '#ffc4dd' : '#ffdbea'; c.fillRect(i * 40, 0, 40, h); } c.fillStyle = '#fff6fb'; c.fillRect(0, 366, w, 146); c.fillStyle = '#eac8dc'; c.fillRect(0, 360, w, 8); for (let i = 0; i < 13; i++) { c.strokeStyle = '#eac8dc'; c.lineWidth = 3; c.strokeRect(12 + i * 80, 388, 58, 100); } });
  set_piece(g, new THREE.PlaneGeometry(14, 5), new THREE.MeshStandardMaterial({ map: wall, roughness: 0.95 }), 0, 2.5, -2.4);
  // Window onto the city
  const view = painted(256, 320, function (c, w, h) { sky(c, w, h, ['#8fd0ff', '#ffe0f0']); for (let i = 0; i < 9; i++) { c.fillStyle = mix('#c8a0d8', '#8f70b8', noise(i)); const t = 60 + noise(i + 2) * 130; c.fillRect(i * 30, h - t, 28, t); } });
  set_piece(g, new THREE.PlaneGeometry(1.5, 1.9), new THREE.MeshBasicMaterial({ map: view }), 2.65, 2.55, -2.38);
  [[0, 0.98, 1.66, 0.09], [0, -0.98, 1.66, 0.12], [-0.79, 0, 0.08, 1.95], [0.79, 0, 0.08, 1.95], [0, 0, 0.05, 1.9], [0, 0.15, 1.5, 0.05]].forEach(function (b) { set_piece(g, new THREE.BoxGeometry(b[2], b[3], 0.09), paint('#ffffff', 0.6), 2.65 + b[0], 2.55 + b[1], -2.34); });
  // Clothes rail
  const metal = paint('#e8b84a', 0.25, 0.85);
  [-3.35, -1.55].forEach(function (x) { set_piece(g, new THREE.CylinderGeometry(0.022, 0.022, 1.75, 12), metal, x, 0.88, -1.75); set_piece(g, new THREE.BoxGeometry(0.05, 0.04, 0.55), metal, x, 0.03, -1.75); });
  const rail = set_piece(g, new THREE.CylinderGeometry(0.022, 0.022, 1.85, 12), metal, -2.45, 1.75, -1.75); rail.rotation.z = Math.PI / 2;
  ['#e8178a', '#7cc7f5', '#ffd84a', '#c3a4f0', '#1fa7a0', '#ff8f3a', '#26336f'].forEach(function (k, i) {
    const x = -3.12 + i * 0.225, long = 0.72 + noise(i) * 0.4;
    set_piece(g, grid(8, 14, function (c, r) { const w = 0.17 + r * 0.07; return [Math.sin(c * 6.283) * 0.055, -r * long, Math.cos(c * 6.283) * w + Math.sin(c * 25) * 0.012 * r]; }), new THREE.MeshStandardMaterial({ color: k, roughness: 0.7, side: 2 }), x, 1.62, -1.75);
    const h = set_piece(g, new THREE.TorusGeometry(0.035, 0.005, 6, 14, 4.2), metal, x, 1.72, -1.75); h.rotation.y = Math.PI / 2;
  });
  // Vanity mirror with bulbs
  set_piece(g, new THREE.BoxGeometry(1.7, 0.08, 0.6), paint('#ffffff', 0.4), 0.0, 0.92, -2.05);
  [-0.75, 0.75].forEach(function (x) { set_piece(g, new THREE.BoxGeometry(0.08, 0.9, 0.5), paint('#ffffff', 0.4), x, 0.45, -2.05); });
  set_piece(g, new THREE.BoxGeometry(1.5, 1.35, 0.06), paint('#d40f7c', 0.4), 0, 1.72, -2.33);
  set_piece(g, new THREE.PlaneGeometry(1.24, 1.1), paint('#e8f4ff', 0.05, 0.9), 0, 1.72, -2.29);
  for (let i = 0; i < 16; i++) { const s = i < 5 ? [-0.68, 1.2 + i * 0.26] : i < 10 ? [0.68, 1.2 + (i - 5) * 0.26] : [-0.42 + (i - 10) * 0.17, 2.33]; set_piece(g, new THREE.SphereGeometry(0.036, 12, 10), paint('#fff2c8', 0.4, 0, 2.2), s[0], s[1], -2.28).castShadow = false; }
  [['#ff6fb5', -0.5], ['#ffd84a', -0.33], ['#7cc7f5', 0.35], ['#c3a4f0', 0.52]].forEach(function (b) { set_piece(g, new THREE.CylinderGeometry(0.035, 0.045, 0.15, 14), paint(b[0], 0.2), b[1], 1.03, -2.0); set_piece(g, new THREE.SphereGeometry(0.022, 10, 8), paint('#e8b84a', 0.3, 0.8), b[1], 1.12, -2.0); });
  // Pinned sketches
  [[-1.25, 2.55, 0.06], [-1.72, 2.72, -0.05], [-2.2, 2.55, 0.04], [1.35, 2.7, -0.06]].forEach(function (p, i) {
    const map = painted(128, 176, function (c, w, h) { c.fillStyle = '#fffdf8'; c.fillRect(0, 0, w, h); c.strokeStyle = '#5a3a60'; c.lineWidth = 2; c.beginPath(); c.arc(64, 30, 10, 0, 7); c.moveTo(64, 40); c.lineTo(64, 60); c.moveTo(64, 60); c.lineTo(40, 84); c.moveTo(64, 60); c.lineTo(88, 84); c.moveTo(56, 120); c.lineTo(54, 166); c.moveTo(72, 120); c.lineTo(76, 166); c.stroke(); c.fillStyle = ['#e8178a', '#1fa7a0', '#7a3fc4', '#ff8f3a'][i]; c.beginPath(); c.moveTo(56, 48); c.lineTo(72, 48); c.lineTo(70, 76); c.lineTo(94 - i * 6, 128); c.lineTo(34 + i * 6, 128); c.lineTo(58, 76); c.fill(); });
    const m = set_piece(g, new THREE.PlaneGeometry(0.36, 0.5), new THREE.MeshStandardMaterial({ map: map, roughness: 0.95 }), p[0], p[1], -2.37); m.rotation.z = p[2];
  });
  // Round turntable
  set_piece(g, new THREE.CylinderGeometry(0.72, 0.76, 0.07, 48), paint('#ffffff', 0.25), 0, 0.035, 0);
  set_piece(g, new THREE.TorusGeometry(0.735, 0.018, 8, 60), paint('#d40f7c', 0.35, 0, 0.5), 0, 0.055, 0).rotation.x = Math.PI / 2;
  g.add(new THREE.HemisphereLight('#ffffff', '#c88aa8', 1.05));
  const key = new THREE.DirectionalLight('#fff1e2', 1.4); key.position.set(-2.2, 4, 4.5); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -2.5, right: 2.5, top: 3, bottom: -1.5 }); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03; g.add(key);
  const rim = new THREE.DirectionalLight('#ffd0f0', 1.0); rim.position.set(3, 3, -3); g.add(rim);
  return { group: g, update: function () {} };
}
