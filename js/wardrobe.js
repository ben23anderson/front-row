/*
 * Makes the clothes look like cloth, and models the jewelry and accessories.
 * A garment's picture says how light each spot is (red), what is cloth (green) and what is bare skin (blue).
 */

/** @private Draw a pattern tile. Each tile is a 256 pixel square that repeats. */
const DRAW_PATTERN = {
  stripes: function (c) { for (let i = 0; i < 4; i++) c.fillRect(i * 64, 0, 32, 256); },
  dots: function (c) { [[64, 64], [192, 64], [0, 192], [128, 192], [256, 192]].forEach(function (p) { c.beginPath(); c.arc(p[0], p[1], 27, 0, 7); c.fill(); }); },
  floral: function (c) {
    [[60, 70, 40, 0.2], [190, 40, 26, 1], [150, 165, 44, 2], [30, 205, 24, 3], [236, 215, 30, 0.6]].forEach(function (f) {
      [-256, 0, 256].forEach(function (ox) { [-256, 0, 256].forEach(function (oy) {
        for (let k = 0; k < 5; k++) { const a = f[3] + k * 1.2566; c.beginPath(); c.arc(f[0] + ox + Math.cos(a) * f[2] * 0.52, f[1] + oy + Math.sin(a) * f[2] * 0.52, f[2] * 0.42, 0, 7); c.fill(); }
        c.save(); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(f[0] + ox, f[1] + oy, f[2] * 0.2, 0, 7); c.fill(); c.restore();
      }); });
    });
  },
  plaid: function (c) {
    c.globalAlpha = 0.5; [[0, 70], [160, 26]].forEach(function (b) { c.fillRect(b[0], 0, b[1], 256); c.fillRect(0, b[0], 256, b[1]); });
    c.globalAlpha = 0.9; c.fillRect(112, 0, 6, 256); c.fillRect(0, 112, 256, 6); c.globalAlpha = 1;
  },
  leopard: function (c) {
    for (let i = 0; i < 16; i++) {
      const x = (i % 4 + 0.5 + noise(i) * 0.4 - 0.2) * 64, y = (Math.floor(i / 4) + 0.5 + noise(i + 40) * 0.4 - 0.2) * 64, r = 17 + noise(i + 80) * 7, a = noise(i + 120) * 6;
      c.lineWidth = 10; c.lineCap = 'round';
      [-256, 0, 256].forEach(function (ox) { [-256, 0, 256].forEach(function (oy) { c.beginPath(); c.ellipse(x + ox, y + oy, r, r * 0.8, a, 0.5, 2.6); c.stroke(); c.beginPath(); c.ellipse(x + ox, y + oy, r, r * 0.8, a, 3.4, 5.6); c.stroke(); }); });
    }
  },
  hearts: function (c) {
    [[64, 64, 0], [192, 192, 0.3]].forEach(function (h) {
      c.save(); c.translate(h[0], h[1]); c.rotate(h[2] - 0.15); c.scale(1.5, 1.5); c.beginPath(); c.moveTo(0, 26); c.bezierCurveTo(-46, -8, -22, -38, 0, -14); c.bezierCurveTo(22, -38, 46, -8, 0, 26); c.fill(); c.restore();
    });
  },
  stars: function (c) {
    [[64, 60, 40], [190, 180, 44], [200, 60, 18], [60, 190, 20]].forEach(function (s) {
      c.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 - 1.57, r = k % 2 ? s[2] * 0.42 : s[2]; c.lineTo(s[0] + Math.cos(a) * r, s[1] + Math.sin(a) * r); } c.fill();
    });
  },
  zebra: function (c) {
    for (let i = 0; i < 5; i++) {
      const y = i * 51.2; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(60, y + 34, 90, y - 26, 128, y + 6); c.bezierCurveTo(166, y + 38, 200, y - 20, 256, y);
      c.lineTo(256, y + 20); c.bezierCurveTo(200, y + 2, 166, y + 62, 128, y + 30); c.bezierCurveTo(90, y + 4, 60, y + 52, 0, y + 20); c.fill();
    }
  },
  swirl: function (c) {
    c.lineWidth = 9; c.lineCap = 'round';
    [[70, 70, 1], [198, 198, -1], [198, 60, 1], [66, 200, -1]].forEach(function (s, n) {
      c.beginPath(); for (let k = 0; k < 44; k++) { const a = k * 0.27 * s[2] + n, r = 3 + k * (n < 2 ? 1.18 : 0.72); c.lineTo(s[0] + Math.cos(a) * r, s[1] + Math.sin(a) * r); } c.stroke();
    });
  }
};

const tiles = {};

/** @private A pattern tile in a color. */
function pattern_tile(name, color) {
  const key = name + color;
  if (tiles[key]) return tiles[key];
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const c = canvas.getContext('2d');
  c.fillStyle = c.strokeStyle = color;
  DRAW_PATTERN[name](c);
  tiles[key] = canvas;
  return canvas;
}

/** @private The surface of a fabric, drawn over the color. */
function draw_weave(c, fabric, size) {
  if (fabric === 'denim') {
    c.lineWidth = 1.3;
    for (let i = -size; i < size; i += 5) { c.strokeStyle = noise(i) > 0.5 ? 'rgba(255,255,255,.17)' : 'rgba(10,15,40,.17)'; c.beginPath(); c.moveTo(i, 0); c.lineTo(i + size, size); c.stroke(); }
  }
  if (fabric === 'knit') {
    c.lineWidth = 3;
    for (let x = 0; x < size; x += 14) for (let y = 0; y < size; y += 12) { c.strokeStyle = 'rgba(40,20,50,.16)'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 7, y + 8); c.lineTo(x + 14, y); c.stroke(); }
  }
  if (fabric === 'sequins') {
    for (let y = 0; y < size; y += 9) for (let x = (y / 9 % 2) * 5; x < size; x += 10) {
      const n = noise(x * 3 + y * 7);
      c.fillStyle = n > 0.86 ? 'rgba(255,255,255,.95)' : n > 0.45 ? 'rgba(255,255,255,.22)' : 'rgba(30,10,40,.3)';
      c.beginPath(); c.arc(x, y, 4.4, 0, 7); c.fill();
    }
  }
}

const cuts = {};

/** @private Split a garment's picture into shade, uncolored parts, skin and outline. */
function cut_picture(name, image) {
  if (cuts[name]) return cuts[name];
  const w = image.width;
  const make = function () { const k = document.createElement('canvas'); k.width = k.height = w; return k; };
  const source = make();
  const sc = source.getContext('2d', { willReadFrequently: true });
  sc.drawImage(image, 0, 0);
  const px = sc.getImageData(0, 0, w, w).data;
  const out = { size: w, shade: make(), plain: make(), skin: make(), edge: make() };
  const data = ['shade', 'plain', 'skin', 'edge'].map(function (k) { return out[k].getContext('2d').createImageData(w, w); });
  for (let i = 0; i < px.length; i += 4) {
    const v = px[i], cloth = px[i + 1], skin = px[i + 2];
    const on = Math.min(255, Math.max(0, (Math.max(cloth, skin, v) - 40) * 3));
    data[0].data.set([v, v, v, 255], i);
    data[1].data.set([v, v * 0.97, v, 255 - cloth], i);
    data[2].data.set([255, 255, 255, skin], i);
    data[3].data.set([255, 255, 255, on], i);
  }
  ['shade', 'plain', 'skin', 'edge'].forEach(function (k, n) { out[k].getContext('2d').putImageData(data[n], 0, 0); });
  cuts[name] = out;
  return out;
}

/**
 * Paint a garment: color, pattern, weave, folds, then the parts that keep their own color.
 * wear: { item, color, fabric, pattern, color_2 }. skin: the color of any bare skin that is part of the piece.
 */
function paint_cloth(canvas, mesh, cut, wear, skin) {
  const size = cut ? cut.size : 1024;
  canvas.width = canvas.height = size;
  const c = canvas.getContext('2d');
  const scale = size / 1024 * (mesh.startsWith('shoes') ? 0.7 : 1);
  c.fillStyle = COLORS[wear.color];
  c.fillRect(0, 0, size, size);
  if (wear.pattern && wear.pattern !== 'plain') {
    const p = c.createPattern(pattern_tile(wear.pattern, COLORS[wear.color_2]), 'repeat');
    p.setTransform(new DOMMatrix().scale(scale * 0.5, scale * 0.5));
    c.fillStyle = p;
    c.fillRect(0, 0, size, size);
  }
  draw_weave(c, wear.fabric, size);
  if (!cut) return;
  c.globalCompositeOperation = 'multiply'; c.drawImage(cut.shade, 0, 0);
  c.globalCompositeOperation = 'source-over'; c.drawImage(cut.plain, 0, 0);
  if (skin) {
    const k = document.createElement('canvas'); k.width = k.height = size;
    const s = k.getContext('2d'); s.drawImage(cut.skin, 0, 0); s.globalCompositeOperation = 'source-in'; s.fillStyle = skin; s.fillRect(0, 0, size, size);
    c.drawImage(k, 0, 0);
  }
  c.globalCompositeOperation = 'destination-in'; c.drawImage(cut.edge, 0, 0);
  c.globalCompositeOperation = 'source-over';
}

/** @private Pictures for drawing on 3D pieces. */
function canvas_texture(canvas) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

/** The material for a garment. Paints itself when its picture has loaded. */
function cloth_material(mesh, wear, skin, painted) {
  const canvas = document.createElement('canvas');
  const fabric = FABRICS[wear.fabric] || FABRICS.cotton;
  const sewn = ['dress_swing', 'dress_slip', 'dress_gown', 'bottom_flared', 'bottom_maxi'].includes(mesh);   // Made here, so there is no picture of the folds
  paint_cloth(canvas, mesh, null, wear, skin);
  const map = canvas_texture(canvas);
  if (sewn) map.repeat.set(2, mesh.includes('gown') || mesh.includes('maxi') ? 1.6 : 1.2);
  const m = new THREE.MeshStandardMaterial({ map: map, roughness: fabric.rough, metalness: fabric.metal, side: THREE.DoubleSide, alphaTest: 0.5 });
  if (!sewn) load_picture(mesh, function (image) {
    paint_cloth(canvas, mesh, cut_picture(mesh, image), wear, skin);
    map.dispose(); map.needsUpdate = true;
    if (painted) painted();
  });
  return m;
}

/* ---- Jewelry and accessories ---- */

/** @private Shiny metal, or gems in a color. */
function shine(color, rough, metal) { return new THREE.MeshStandardMaterial({ color: color, roughness: rough === undefined ? 0.25 : rough, metalness: metal === undefined ? 0.75 : metal, side: THREE.DoubleSide }); }

/** @private A closed ring of points around the body, just off the surface of what she is wearing. y may depend on the angle. */
function ring_around(meshes, center_z, y, off, many, near) {
  const ray = new THREE.Raycaster();
  const points = [];
  for (let i = 0; i < many; i++) {
    const a = i / many * Math.PI * 2;
    const h = typeof y === 'function' ? y(a) : y;
    const d = new THREE.Vector3(-Math.sin(a), 0, -Math.cos(a));
    ray.set(new THREE.Vector3(Math.sin(a) * near, h, center_z + Math.cos(a) * near), d);
    const hit = ray.intersectObjects(meshes, false)[0];
    const r = hit ? near - hit.distance : 0.06;
    points.push(new THREE.Vector3(Math.sin(a) * (r + off), h, center_z + Math.cos(a) * (r + off)));
  }
  return points;
}

/** @private Even out a ring so a stray bump does not kink it. */
function smooth_ring(p, times) {
  for (let k = 0; k < times; k++) p = p.map(function (q, i) { return q.clone().multiplyScalar(2).add(p[(i + p.length - 1) % p.length]).add(p[(i + 1) % p.length]).multiplyScalar(0.25); });
  return p;
}

/** @private A flat band that follows a ring. */
function band_shape(points, half) {
  const n = points.length;
  return grid(2, n, function (c, r) {
    const p = points[Math.round(c * n) % n];
    return [p.x * (r === 0.5 ? 1.01 : 1), p.y + (r - 0.5) * 2 * half, p.z];
  }, 1);
}

/** @private Beads along a ring. sizes(i) gives each radius. */
function beads(points, size, material) {
  const g = new THREE.Group();
  const ball_shape = new THREE.SphereGeometry(1, 12, 9);
  points.forEach(function (p, i) { const m = new THREE.Mesh(ball_shape, material); m.position.copy(p); m.scale.setScalar(typeof size === 'function' ? size(i) : size); g.add(m); });
  return g;
}

/** @private A still copy of a piece, for measuring. */
function still(name) { return new THREE.Mesh(get_shape(name), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); }

const EAR = { x: 0.0835, y: 1.716, z: -0.020 };
const EYE = { x: 0.036, y: 1.754, z: 0.066 };

/** How to make each accessory: which bone it hangs from, and its shape in the resting pose. on: the names of the clothes under it. */
const MAKE = {
  necklace: function (item, color) {
    const g = new THREE.Group();
    const line = function (front, back, off) { return smooth_ring(ring_around([still('body')], -0.045, function (a) { const f = (1 + Math.cos(a)) / 2; return back + (front - back) * Math.pow(f, 1.6); }, off, 48, 0.3), 2); };
    const metal = shine(color, 0.22, 0.8);
    if (item === 'pearls') g.add(beads(line(1.505, 1.585, 0.006), 0.0068, shine(color, 0.18, 0.1)));
    if (item === 'beads') { g.add(beads(line(1.38, 1.585, 0.010), 0.0075, shine(color, 0.35, 0.1))); g.add(beads(line(1.46, 1.585, 0.008), 0.006, shine(color, 0.35, 0.1))); }
    if (item === 'choker') { const p = line(1.592, 1.597, 0.0035); g.add(new THREE.Mesh(band_shape(p, 0.009), shine(color, 0.6, 0.05))); const m = new THREE.Mesh(new THREE.SphereGeometry(0.008, 14, 10), shine('#ffe9b0', 0.2, 0.7)); m.position.copy(p[0]); m.position.y -= 0.012; m.position.z += 0.004; g.add(m); }
    if (item === 'pendant') { const p = line(1.455, 1.585, 0.004); g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p, true), 90, 0.0013, 5, true), shine('#e8c36a'))); const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.014), metal); m.position.copy(p[0]); m.position.y -= 0.014; m.position.z += 0.004; m.scale.set(0.8, 1.25, 0.5); g.add(m); }
    if (item === 'collar') { const p = line(1.500, 1.585, 0.006); g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p, true), 90, 0.003, 6, true), shine('#e8c36a')));
      const gem = new THREE.OctahedronGeometry(1); p.forEach(function (q, i) { const f = Math.cos(i / p.length * Math.PI * 2); if (f < 0.35) return; const m = new THREE.Mesh(gem, i % 2 ? metal : shine('#ffffff', 0.12, 0.35)); m.position.copy(q); m.position.y -= 0.010 * f; m.position.z += 0.005; m.scale.set(0.0085, 0.010 + 0.010 * f, 0.006); g.add(m); }); }
    return [['Spine2', g]];
  },
  earrings: function (item, color) {
    return [-1, 1].map(function (s) {
      const g = new THREE.Group();
      const metal = shine(color, 0.22, 0.8);
      let m;
      if (item === 'hoops') { m = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.0022, 8, 36), metal); m.position.y = -0.026; m.rotation.y = 0.5 * s; }
      if (item === 'studs') { m = new THREE.Mesh(new THREE.SphereGeometry(0.0075, 14, 10), metal); }
      if (item === 'stars') { const sh = new THREE.Shape(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 + 1.57, r = k % 2 ? 0.007 : 0.017; sh.lineTo(Math.cos(a) * r, Math.sin(a) * r); } m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.003, bevelEnabled: false }), metal); m.position.y = -0.024; m.rotation.y = 0.5 * s; }
      if (item === 'drops') { m = new THREE.Group(); [0, 1, 2].forEach(function (k) { const d = new THREE.Mesh(new THREE.OctahedronGeometry(1), k === 1 ? shine('#ffffff', 0.12, 0.35) : metal); d.scale.set(0.006 + k * 0.0012, 0.011 + k * 0.004, 0.005); d.position.y = -0.010 - k * 0.022; m.add(d); }); }
      g.add(m);
      g.position.set(EAR.x * s, EAR.y, EAR.z);
      return ['Head', g];
    });
  },
  bracelet: function (item, color) {
    const at = function (n) { return new THREE.Vector3().fromArray(pack.bones.find(function (b) { return b.name === n; }).at); };
    const hand = at('L Hand'), along = at('L Forearm').sub(hand).normalize();
    const g = new THREE.Group();
    const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), along);
    const add = function (geometry, far, material) { const m = new THREE.Mesh(geometry, material); m.position.copy(hand).addScaledVector(along, far); m.quaternion.copy(turn); g.add(m); };
    if (item === 'bangles') [0.022, 0.033, 0.044].forEach(function (f, i) { add(new THREE.TorusGeometry(0.0315 + i * 0.001, 0.0032, 8, 32), f, shine(i === 1 ? '#ffffff' : color, 0.22, 0.7)); });
    if (item === 'cuff') add(new THREE.CylinderGeometry(0.0375, 0.036, 0.034, 28, 1, true).rotateX(Math.PI / 2), 0.045, shine(color, 0.25, 0.75));
    if (item === 'pearls') { const p = []; for (let i = 0; i < 18; i++) p.push(new THREE.Vector3(Math.cos(i / 9 * Math.PI) * 0.031, Math.sin(i / 9 * Math.PI) * 0.031, 0).applyQuaternion(turn).add(hand).addScaledVector(along, 0.026)); g.add(beads(p, 0.0062, shine(color, 0.18, 0.1))); }
    return [['L Forearm', g]];
  },
  belt: function (item, color, on) {
    const g = new THREE.Group();
    const p = smooth_ring(ring_around(on.map(still), -0.03, 1.165, 0.005, 64, 0.32), 3);
    const half = { slim: 0.011, wide: 0.032, sash: 0.024 }[item];
    g.add(new THREE.Mesh(band_shape(p, half), shine(color, item === 'sash' ? 0.5 : 0.38, 0.05)));
    const front = p[0];
    if (item === 'sash') {
      const cloth = shine(color, 0.5, 0.05);
      [-1, 1].forEach(function (s) {
        const loop = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), cloth); loop.scale.set(0.045, 0.026, 0.014); loop.position.set(0.043 * s, front.y + 0.006, front.z + 0.010); loop.rotation.z = 0.35 * s; g.add(loop);
        const tail = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.17, 0.004), cloth); tail.position.set(0.026 * s, front.y - 0.095, front.z + 0.012); tail.rotation.z = 0.12 * s; tail.rotation.x = -0.1; g.add(tail);
      });
      const knot = new THREE.Mesh(new THREE.SphereGeometry(0.015, 14, 10), cloth); knot.position.set(0, front.y, front.z + 0.012); g.add(knot);
    } else {
      const r = item === 'wide' ? 0.030 : 0.015;
      const buckle = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.17, 10, item === 'wide' ? 4 : 28), shine('#e8c36a')); if (item === 'wide') buckle.rotation.z = Math.PI / 4; buckle.position.set(0, front.y, front.z + 0.005); g.add(buckle);
    }
    return [['Spine', g]];
  },
  glasses: function (item, color) {
    const g = new THREE.Group();
    const frame = shine(color, 0.3, 0.15);
    const lens = new THREE.MeshStandardMaterial({ color: item === 'round' ? '#ffb84a' : item === 'visor' ? color : '#2a1c34', transparent: true, opacity: item === 'visor' ? 0.62 : 0.58, roughness: 0.08, metalness: 0.4, side: THREE.DoubleSide });
    if (item === 'visor') {
      const v = new THREE.Mesh(grid(3, 30, function (c, r) { const a = (c - 0.5) * 2.5; return [Math.sin(a) * 0.094, 1.776 - r * 0.040 + Math.cos(a) * 0.002, -0.018 + Math.cos(a) * 0.104]; }), lens); g.add(v);
      [1.777, 1.735].forEach(function (y) { const p = []; for (let i = 0; i <= 20; i++) { const a = (i / 20 - 0.5) * 2.5; p.push(new THREE.Vector3(Math.sin(a) * 0.0945, y, -0.018 + Math.cos(a) * 0.1045)); } g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 30, 0.0022, 6), frame)); });
      return [['Head', g]];
    }
    [-1, 1].forEach(function (s) {
      const p = [];
      for (let i = 0; i < 28; i++) {
        const a = i / 28 * Math.PI * 2;
        let x = Math.cos(a) * 0.0265, y = Math.sin(a) * 0.0215;
        if (item === 'round') { x = Math.cos(a) * 0.0245; y = Math.sin(a) * 0.0245; }
        if (item === 'big') { x = Math.cos(a) * 0.0325; y = Math.sin(a) * 0.0285 - 0.003; }
        if (item === 'cat') { const k = Math.max(0, Math.cos(a - 0.75)); x += k * k * k * 0.011; y += k * k * k * 0.013; }
        p.push(new THREE.Vector3((EYE.x + x) * s, EYE.y + y, EYE.z + 0.020 - Math.abs(EYE.x + x) * 0.22));
      }
      g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p, true), 60, item === 'big' ? 0.0034 : 0.0026, 7, true), frame));
      const middle = p.reduce(function (t, q) { return t.add(q); }, new THREE.Vector3()).divideScalar(p.length);
      const at = [], index = []; p.concat([middle]).forEach(function (q) { at.push(q.x, q.y, q.z); }); for (let i = 0; i < 28; i++) index.push(28, i, (i + 1) % 28);
      const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); f.setIndex(index); f.computeVertexNormals(); g.add(new THREE.Mesh(f, lens));
      g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0.066 * s, EYE.y + 0.005, 0.070), new THREE.Vector3(0.086 * s, EYE.y + 0.006, 0.02), new THREE.Vector3(0.088 * s, EYE.y + 0.004, -0.03)]), 12, 0.0022, 6), frame));
    });
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-0.012, EYE.y + 0.004, 0.083), new THREE.Vector3(0, EYE.y + 0.009, 0.087), new THREE.Vector3(0.012, EYE.y + 0.004, 0.083)]), 10, 0.0024, 6), frame));
    return [['Head', g]];
  },
  hat: function (item, color) {
    const g = new THREE.Group();
    const felt = shine(color, 0.8, 0);
    const at = function (m, x, y, z) { m.position.set(x, y, z); g.add(m); return m; };
    if (item === 'sun') {
      const line = [[0.001, 1.905], [0.05, 1.903], [0.085, 1.888], [0.104, 1.855], [0.112, 1.81], [0.125, 1.804], [0.18, 1.800], [0.235, 1.782], [0.238, 1.779], [0.18, 1.794], [0.110, 1.800]].map(function (p) { return new THREE.Vector2(p[0], p[1] - 1.8); });
      at(new THREE.Mesh(new THREE.LatheGeometry(line, 48), shine(color, 0.9, 0)), 0, 1.8, -0.03).rotation.x = -0.12;
      at(new THREE.Mesh(new THREE.CylinderGeometry(0.1125, 0.1145, 0.022, 48, 1, true), shine('#3b0f3f', 0.7, 0)), 0, 1.822, -0.031).rotation.x = -0.12;
    }
    if (item === 'beret') { const m = at(new THREE.Mesh(new THREE.SphereGeometry(1, 36, 22), felt), 0.018, 1.868, -0.045); m.scale.set(0.125, 0.036, 0.122); m.rotation.set(-0.16, 0, -0.24); at(new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.004, 0.02, 8), felt), 0.028, 1.908, -0.05); }
    if (item === 'beanie') { at(new THREE.Mesh(grid(24, 48, function (c, r) { return on_skull(c * 6.2832, r * 0.86, 0.027 + Math.sin(c * 6.2832 * 24) * 0.0012); }), shine(color, 0.95, 0)), 0, 0.004, 0); const b = on_skull(0, 0.8, 0.034); at(new THREE.Mesh(grid(3, 48, function (c, r) { return on_skull(c * 6.2832, 0.74 + r * 0.16, 0.033 + Math.sin(c * 6.2832 * 24) * 0.0014); }), felt), 0, 0.004, 0); at(new THREE.Mesh(new THREE.IcosahedronGeometry(0.026, 1), shine('#ffffff', 1, 0)), 0, 1.905, -0.034); }
    if (item === 'band') g.add(new THREE.Mesh(grid(2, 40, function (c, r) { const a = (c - 0.5) * Math.PI * 1.06; return [Math.sin(a) * 0.110, 1.742 + Math.cos(a) * 0.147, -0.022 - (r - 0.5) * 0.030]; }), shine(color, 0.45, 0.1)));
    if (item === 'tiara') {
      for (let i = 0; i < 13; i++) { const k = (i - 6) / 6, a = k * 0.86, h = 0.040 * (1 - Math.abs(k) * 0.72) * (i % 2 ? 0.62 : 1), x = Math.sin(a) * 0.112, z = 0.002 + Math.cos(a) * 0.075, y = 1.838 - Math.abs(k) * 0.022;
        const m = at(new THREE.Mesh(new THREE.ConeGeometry(0.0075, h, 5), shine(color, 0.18, 0.85)), x, y + h / 2, z); m.rotation.y = a; const e = at(new THREE.Mesh(new THREE.OctahedronGeometry(i % 2 ? 0.005 : 0.008), shine('#ffffff', 0.08, 0.3)), x, y + h, z + 0.003); }
      const p = []; for (let i = 0; i <= 24; i++) { const a = (i / 24 - 0.5) * 2.1; p.push(new THREE.Vector3(Math.sin(a) * 0.112, 1.838 - Math.abs(i / 12 - 1) * 0.027, 0.002 + Math.cos(a) * 0.075)); } g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 40, 0.0036, 7), shine(color, 0.18, 0.85)));
    }
    if (item === 'bow') { const c = shine(color, 0.5, 0.05); [-1, 1].forEach(function (s) { const m = at(new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), c), 0.040 * s + 0.045, 1.878 + 0.012 * s * -0.6, -0.002); m.scale.set(0.040, 0.027, 0.013); m.rotation.z = 0.35 * s - 0.35; }); at(new THREE.Mesh(new THREE.SphereGeometry(0.0135, 12, 10), c), 0.045, 1.878, 0.008); }
    if (item === 'flower') { const c = shine(color, 0.7, 0); for (let k = 0; k < 5; k++) { const a = k * 1.2566; const m = at(new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), c), 0.090 + Math.sin(a) * 0.004, 1.79 + Math.sin(a) * 0.021, 0.012 + Math.cos(a) * 0.021); m.scale.set(0.007, 0.018, 0.016); m.rotation.x = -a; } at(new THREE.Mesh(new THREE.SphereGeometry(0.0095, 12, 10), shine('#ffd84a', 0.7, 0)), 0.096, 1.79, 0.012); }
    return [['Head', g]];
  },
  bag: function (item, color) {
    const g = new THREE.Group();
    const skin_ = shine(color, 0.42, 0.05), gold = shine('#e8c36a');
    const handle = function (w, h, y) { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.045, 8, 24, Math.PI), item === 'tote' ? skin_ : gold); m.scale.set(w, h, w); m.position.y = y; m.rotation.y = Math.PI / 2; g.add(m); };
    if (item === 'handbag') { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.108, 0.15, 4, 1).rotateY(Math.PI / 4), skin_); b.scale.set(0.48, 1, 1.15); b.position.y = -0.175; g.add(b); handle(0.055, 0.095, -0.1); const c = new THREE.Mesh(new THREE.SphereGeometry(0.010, 12, 10), gold); c.position.set(0.034, -0.125, 0); g.add(c); }
    if (item === 'clutch') { const b = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.095, 0.185), skin_); b.position.y = -0.075; g.add(b); const c = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.014, 0.05), gold); c.position.y = -0.026; g.add(c); }
    if (item === 'tote') { const b = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.21, 0.25), skin_); b.position.y = -0.27; g.add(b); const s = new THREE.Mesh(new THREE.BoxGeometry(0.063, 0.045, 0.253), shine('#ffffff', 0.8, 0)); s.position.y = -0.30; g.add(s); handle(0.07, 0.165, -0.165); }
    if (item === 'heart') { const s = new THREE.Shape(); s.moveTo(0, -0.085); s.bezierCurveTo(-0.15, 0.01, -0.075, 0.10, 0, 0.035); s.bezierCurveTo(0.075, 0.10, 0.15, 0.01, 0, -0.085); const b = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 4, curveSegments: 18 }), skin_); b.rotation.y = Math.PI / 2; b.position.set(-0.015, -0.20, 0); g.add(b); handle(0.045, 0.12, -0.135); }
    return [['R Hand', g, true]];
  }
};

/** A plain new piece of clothing for a slot. */
function new_piece(slot, item) {
  const jewel = ['necklace', 'earrings', 'bracelet'].includes(slot);
  return { item: item, color: jewel ? 'gold' : slot === 'shoes' ? 'black' : 'pink', fabric: slot === 'shoes' ? 'leather' : item === 'jeans' || item === 'skinny' || item === 'shorts' ? 'denim' : 'cotton', pattern: 'plain', color_2: 'white' };
}
