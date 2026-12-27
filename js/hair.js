/*
 * Hair, sculpted in code: smooth shaped shells and locks around the skull, in any color.
 * Angles go around the head: 0 is the front, positive is her left, and pi is the back.
 */

// The skull in head space: center, and how far it reaches sideways, up, forward and back (metres)
const SKULL = { x: 0, y: 1.742, z: -0.032, wide: 0.081, high: 0.118, front: 0.092, back: 0.098 };

/** @private A repeatable random number for a whole number. */
function noise(n) { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); }

/** @private Smooth random waves around the head. */
function clump(a, many, seed) {
  const t = (a / (Math.PI * 2) + 1) * many;
  const i = Math.floor(t);
  const f = t - i;
  const s = f * f * (3 - 2 * f);
  return noise(i % many + seed * 31) * (1 - s) + noise((i + 1) % many + seed * 31) * s;
}

/** @private A point on the skull, raised by `lift`. a: around, down: 0 at the crown to 1 level with the center. */
function on_skull(a, down, lift) {
  const t = down * Math.PI / 2;
  const r = Math.sin(t);
  const f = Math.cos(a);
  const deep = f > 0 ? SKULL.front : SKULL.back;
  return [SKULL.x + Math.sin(a) * r * (SKULL.wide + lift), SKULL.y + Math.cos(t) * (SKULL.high + lift), SKULL.z + f * r * (deep + lift)];
}

/** @private Build a mesh from a grid of points. */
function grid(rows, cols, at, around) {
  const p = [], u = [], index = [];
  for (let r = 0; r <= rows; r++) for (let c = 0; c <= cols; c++) { const q = at(c / cols, r / rows); p.push(q[0], q[1], q[2]); u.push(c / cols * (around || 6), r / rows); }
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const i = r * (cols + 1) + c; index.push(i, i + cols + 1, i + 1, i + 1, i + cols + 1, i + cols + 2); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/**
 * @private A shell of hair that hugs the skull and then falls.
 * from, to: angles covered. hem(a): how far down it falls below the center. lift: how full it is.
 * flare(a, t): extra distance outward along the fall. wave: how wavy. clumps: how many tips.
 */
function shell(o) {
  const lift = o.lift || 0.016;
  const cut = 0.42;   // The share of the shell that hugs the skull
  return grid(o.rows || 34, o.cols || 96, function (c, r) {
    const a = o.from + (o.to - o.from) * c;
    const tip = clump(a, o.clumps || 26, o.seed || 1);
    const ridge = (clump(a, 44, 5) - 0.5) * 0.005 + (tip - 0.5) * 0.007;
    if (r < cut) {
      const t = r / cut;
      const down = (o.top || 0) + ((o.down ? o.down(a) : 1) - (o.top || 0)) * t;
      const q = on_skull(a, down, lift + ridge * t + (o.puff || 0) * Math.sin(t * Math.PI));
      if (o.part) { const d = q[0] - o.part; q[1] -= Math.exp(-d * d / 0.00004) * 0.006; }
      return q;
    }
    const t = (r - cut) / (1 - cut);
    const start = on_skull(a, o.down ? o.down(a) : 1, lift + ridge);
    const fall = o.hem(a) * (1 - (o.ragged || 0.08) * tip);
    const out = (o.flare ? o.flare(a, t) : 0) + ridge * t + Math.sin(t * (o.waves || 0) * Math.PI * 2 + tip * 2) * (o.wave || 0) * t;
    const curl = o.curl ? Math.max(0, t - 0.72) / 0.28 : 0;
    return [start[0] + Math.sin(a) * out - Math.sin(a) * (o.curl || 0) * curl * curl, start[1] - fall * t, start[2] + Math.cos(a) * out - Math.cos(a) * (o.curl || 0) * curl * curl];
  }, 14);
}

/** @private A tapered lock along a path of points. wide: half width. flat: how flat. */
function lock(points, wide, flat, taper) {
  const curve = new THREE.CatmullRomCurve3(points.map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); }));
  const steps = 26, sides = 12;
  const frames = curve.computeFrenetFrames(steps, false);
  const fixed = new THREE.Vector3(0, 0, 0);
  return grid(steps, sides, function (c, r) {
    const p = curve.getPointAt(r);
    const tangent = curve.getTangentAt(r);
    const out = fixed.set(p.x - SKULL.x, 0, p.z - SKULL.z).normalize();
    const side = new THREE.Vector3().crossVectors(tangent, out).normalize();
    const up = new THREE.Vector3().crossVectors(side, tangent).normalize();
    const size = wide * (taper ? taper(r) : Math.sin(Math.min(1, r * 6) * Math.PI / 2) * (1 - Math.pow(r, 3) * 0.92));
    const a = c * Math.PI * 2;
    const bump = 1 + Math.sin(a * 5) * 0.05;
    return [p.x + side.x * Math.cos(a) * size * bump + up.x * Math.sin(a) * size * flat, p.y + side.y * Math.cos(a) * size * bump + up.y * Math.sin(a) * size * flat, p.z + side.z * Math.cos(a) * size * bump + up.z * Math.sin(a) * size * flat];
  }, 3);
}

/** @private A ball or squashed ball, such as a bun or a puff. bumps makes it curly. */
function ball(x, y, z, rx, ry, rz, bumps, swirl) {
  return grid(30, 44, function (c, r) {
    const a = c * Math.PI * 2, t = r * Math.PI;
    const k = 1 + (bumps ? (Math.sin(a * 9 + Math.sin(t * 8) * 2) * Math.sin(t * 11) * bumps) : 0) + (swirl ? Math.sin(a * 2 + t * 6) * swirl * Math.sin(t) : 0);
    return [x + Math.sin(a) * Math.sin(t) * rx * k, y + Math.cos(t) * ry * k, z + Math.cos(a) * Math.sin(t) * rz * k];
  }, 8);
}

const PI = Math.PI;
const FACE_OPEN = 0.98;   // Half the angle left open for the face

/** @private The scalp under every style. */
function cap() {
  return grid(22, 48, function (c, r) {
    const a = c * PI * 2 - PI;
    const front = Math.abs(a) < 1.15;
    if (r < 0.62) return on_skull(a, r / 0.62 * (front ? 0.52 : Math.abs(a) < 1.7 ? 0.52 + (Math.abs(a) - 1.15) * 0.87 : 1), -0.003);
    const t = front || Math.abs(a) < 1.7 ? 0 : (r - 0.62) / 0.38;
    const q = on_skull(a, front ? 0.52 : Math.abs(a) < 1.7 ? 0.52 + (Math.abs(a) - 1.15) * 0.87 : 1, -0.003);
    return [q[0] * (1 - t * 0.34), q[1] - t * 0.125, SKULL.z + (q[2] - SKULL.z) * (1 - t * 0.34)];
  }, 8);
}

/** @private Hair pulled tight over the skull, back to one point. */
function swept_back() {
  return shell({ from: -PI, to: PI, hem: function () { return 0.004; }, lift: 0.0085, down: function (a) { const f = Math.abs(a); return f < 0.9 ? 0.5 + f * 0.22 : f < 1.5 ? 0.70 + (f - 0.9) * 0.42 : 0.95 + Math.min(0.33, (f - 1.5) * 0.5); } });
}

/** @private A soft fringe across the forehead. side 0 is straight, 1 sweeps across. */
function fringe(side, long) {
  const parts = [];
  for (let i = 0; i < 9; i++) {
    const k = i / 8 * 2 - 1;
    const a = k * 0.82;
    const drop = (long || 1) * (side ? 0.8 + (k * side + 1) * 0.16 : 1 - Math.abs(k) * 0.05);
    const top = on_skull(a * 0.55 - side * 0.3, 0.08, 0.014);
    const mid = on_skull(a * 0.9 - side * 0.05, 0.50, 0.021);
    const low = on_skull(a + side * 0.16, 0.72 + drop * 0.05, 0.018);
    parts.push(lock([top, mid, low, [low[0] * 1.02, low[1] - 0.008 * drop, low[2] - 0.004]], 0.0185, 0.42, function (r) { return Math.sin(Math.min(1, r * 6 + 0.35) * PI / 2) * (1 - Math.pow(r, 7) * 0.7); }));
  }
  return parts;
}

/** The styles. Each returns pieces of hair: `still` pieces follow the head, `loose` ones also follow the shoulders. */
const HAIR = {
  long: { name: 'Long layers', make: function () {
    return { loose: [shell({ from: FACE_OPEN, to: PI * 2 - FACE_OPEN, hem: function (a) { const b = Math.abs(a - PI); return 0.40 - b * 0.03; }, lift: 0.017, part: 0.0001, flare: function (a, t) { return 0.012 * t - 0.02 * t * Math.max(0, Math.cos(a - PI)); }, ragged: 0.07 })], still: center_part() };
  } },
  waves: { name: 'Glam waves', make: function () {
    return { loose: [shell({ from: FACE_OPEN - 0.05, to: PI * 2 - FACE_OPEN + 0.05, hem: function (a) { return 0.33 - Math.abs(a - PI) * 0.02; }, lift: 0.021, puff: 0.004, flare: function (a, t) { return 0.03 * Math.sin(t * PI * 0.8); }, wave: 0.016, waves: 2.2, ragged: 0.12, clumps: 18 })], still: fringe(1, 1.2) };
  } },
  bob: { name: 'Flipped bob', make: function () {
    return { still: [shell({ from: FACE_OPEN - 0.06, to: PI * 2 - FACE_OPEN + 0.06, hem: function () { return 0.128; }, lift: 0.020, puff: 0.004, flare: function (a, t) { return 0.008 * Math.sin(t * PI) + Math.pow(Math.max(0, t - 0.55) / 0.45, 2) * 0.03; }, ragged: 0.03, rows: 40 })].concat(fringe(1, 1)) };
  } },
  blunt: { name: 'Blunt bob and bangs', make: function () {
    return { still: [shell({ from: FACE_OPEN - 0.12, to: PI * 2 - FACE_OPEN + 0.12, hem: function () { return 0.118; }, lift: 0.019, flare: function (a, t) { return 0.012 * Math.sin(t * PI * 0.7); }, curl: 0.02, ragged: 0.0, rows: 40 })].concat(fringe(0, 1.15)) };
  } },
  pony: { name: 'High ponytail', make: function () {
    const tail = [];
    for (let i = 0; i < 7; i++) { const k = (i - 3) / 3; tail.push(lock([[k * 0.010, 1.845, -0.105], [k * 0.026, 1.872, -0.158], [k * 0.040, 1.79, -0.205 - noise(i) * 0.012], [k * 0.046, 1.66, -0.195], [k * 0.038, 1.53 - noise(i + 4) * 0.02, -0.165], [k * 0.020, 1.43 + Math.abs(k) * 0.03, -0.155]], 0.024, 0.62)); }
    return { still: [swept_back(), ball(0, 1.845, -0.112, 0.020, 0.018, 0.018)].concat(fringe(1, 1)), loose: tail };
  } },
  low_pony: { name: 'Sleek low ponytail', make: function () {
    const tail = [];
    for (let i = 0; i < 5; i++) { const k = (i - 2) / 2; tail.push(lock([[k * 0.008, 1.70, -0.125], [k * 0.020, 1.66, -0.150], [k * 0.030, 1.55, -0.150], [k * 0.030, 1.42, -0.135], [k * 0.014, 1.30 + noise(i) * 0.02, -0.130]], 0.021, 0.6)); }
    return { still: [swept_back()], loose: tail };
  } },
  bun: { name: 'Ballet bun', make: function () { return { still: [swept_back(), ball(0, 1.885, -0.075, 0.046, 0.036, 0.046, 0, 0.05), ball(0, 1.862, -0.07, 0.036, 0.012, 0.036)] }; } },
  space: { name: 'Space buns', make: function () { return { still: [swept_back(), ball(0.066, 1.868, -0.035, 0.036, 0.034, 0.036, 0, 0.06), ball(-0.066, 1.868, -0.035, 0.036, 0.034, 0.036, 0, 0.06)].concat(fringe(0, 0.95)) }; } },
  pixie: { name: 'Pixie cut', make: function () {
    return { still: [shell({ from: FACE_OPEN + 0.12, to: PI * 2 - FACE_OPEN - 0.12, hem: function (a) { return 0.055 + Math.abs(a - PI) * -0.012; }, lift: 0.017, puff: 0.006, ragged: 0.4, clumps: 20, flare: function (a, t) { return -0.008 * t; } })].concat(fringe(1, 0.95)) };
  } },
  curls: { name: 'Big curls', make: function () {
    const parts = [];
    for (let ring = 0; ring < 5; ring++) for (let i = 0; i < 13; i++) {
      const a = FACE_OPEN + 0.06 + (PI * 2 - FACE_OPEN * 2 - 0.12) * ((i + (ring % 2) * 0.5) / 12.5);
      const y = 1.80 - ring * 0.058, out = 0.022 + ring * 0.010 + noise(i + ring * 13) * 0.010, q = on_skull(a, 1, out);
      parts.push(ball(q[0], y, q[2], 0.034, 0.034, 0.034, 0.07, 0.12));
    }
    parts.push(shell({ from: -PI, to: PI, hem: function () { return 0; }, lift: 0.026, puff: 0.008, down: function (a) { return Math.abs(a) < 1 ? 0.62 : 0.95; } }));
    for (let i = 0; i < 6; i++) { const q = on_skull((i / 5 - 0.5) * 1.7, 0.60, 0.018); parts.push(ball(q[0], q[1], q[2], 0.026, 0.024, 0.022, 0.07, 0.12)); }
    return { still: parts };
  } },
  afro: { name: 'Afro', make: function () {
    return { still: [grid(40, 64, function (c, r) {
      const a = FACE_OPEN * 0.94 + (PI * 2 - FACE_OPEN * 1.88) * c, t = r * PI * 0.86;
      const k = 1 + Math.sin(a * 13 + Math.sin(t * 9) * 2.4) * Math.sin(t * 17) * 0.018;
      return [Math.sin(a) * Math.sin(t) * 0.150 * k, 1.765 + Math.cos(t) * 0.155 * k, -0.045 + Math.cos(a) * Math.sin(t) * 0.140 * k];
    }, 30), ball(0, 1.845, -0.005, 0.105, 0.072, 0.092, 0.025)] };
  } },
  braids: { name: 'Two braids', make: function () {
    const parts = [];
    [-1, 1].forEach(function (s) {
      for (let i = 0; i < 15; i++) { const t = i / 14; parts.push(ball(s * (0.078 + 0.020 * Math.sin(t * PI) + (i % 2 ? 0.006 : -0.006)), 1.655 - t * 0.34, -0.035 + 0.055 * t + 0.02 * Math.sin(t * PI), 0.0205 * (1 - t * 0.35), 0.019, 0.019 * (1 - t * 0.3), 0, 0.22)); }
      parts.push(lock([[s * 0.080, 1.325, 0.022], [s * 0.082, 1.295, 0.024], [s * 0.080, 1.262, 0.024]], 0.014, 0.8));
    });
    return { still: [swept_back()].concat(fringe(0, 0.95)), loose: parts };
  } },
  crop: { name: 'Close crop', make: function () { return { still: [swept_back()] }; } }
};

/** @private Two smooth curtains from a middle parting. */
function center_part() {
  const parts = [];
  [-1, 1].forEach(function (s) {
    for (let i = 0; i < 4; i++) {
      const a = s * (0.10 + i * 0.27);
      parts.push(lock([on_skull(s * 0.12 + a * 0.2, 0.20 + i * 0.03, 0.0165), on_skull(a + s * 0.12, 0.52, 0.019), on_skull(s * (0.80 + i * 0.06), 0.84, 0.019), on_skull(s * (1.02 + i * 0.05), 1.06, 0.021)], 0.021, 0.42, function (r) { return Math.sin(Math.min(1, r * 5) * PI / 2) * (1 - r * r * 0.3); }));
    }
  });
  return parts;
}

/** @private Join pieces into one shape and tie it to the skeleton. loose pieces hand over to the neck and back as they fall. */
function tie_hair(parts, loose, bones) {
  const p = [], n = [], u = [], index = [], si = [], sw = [];
  parts.forEach(function (g) {
    const at = p.length / 3;
    const a = g.attributes;
    for (let i = 0; i < a.position.count; i++) {
      p.push(a.position.getX(i), a.position.getY(i), a.position.getZ(i));
      n.push(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i));
      u.push(a.uv.getX(i), a.uv.getY(i));
      const t = loose ? Math.min(1, Math.max(0, (1.66 - a.position.getY(i)) / 0.20)) * 0.85 : 0;
      si.push(bones.Head, bones.Neck, bones.Spine2, 0);
      sw.push(1 - t, t * 0.3, t * 0.7, 0);
    }
    const ix = g.index.array;
    for (let i = 0; i < ix.length; i++) index.push(ix[i] + at);
  });
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
  out.setAttribute('skinIndex', new THREE.Uint16BufferAttribute ? new THREE.Uint16BufferAttribute(si, 4) : new THREE.BufferAttribute(new Uint16Array(si), 4));
  out.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  out.setIndex(index);
  return out;
}

const hair_shapes = {};

/** The 3D shape of a hairstyle, ready to wear. */
function get_hair(style, bones) {
  if (hair_shapes[style]) return hair_shapes[style];
  const made = HAIR[style].make();
  const both = [];
  made.still = [cap()].concat(made.still || []);
  both.push(tie_hair(made.still, false, bones));
  if (made.loose) both.push(tie_hair(made.loose, true, bones));
  hair_shapes[style] = both;
  return both;
}

let strands = null;

/** Fine streaks that read as strands. Shared by every hair color. */
function strand_picture() {
  if (strands) return strands;
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#e4e4e4'; ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 420; i++) {
    const x = noise(i) * 256, light = noise(i + 900) > 0.45;
    ctx.strokeStyle = light ? 'rgba(255,255,255,.35)' : 'rgba(70,60,75,.28)';
    ctx.lineWidth = 0.6 + noise(i + 300) * 2;
    [-256, 0, 256].forEach(function (k) { ctx.beginPath(); ctx.moveTo(x + k, -5); ctx.bezierCurveTo(x + k + 4, 80, x + k - 4, 170, x + k, 261); ctx.stroke(); });
  }
  strands = new THREE.CanvasTexture(c);
  strands.wrapS = strands.wrapT = THREE.RepeatWrapping;
  strands.colorSpace = THREE.SRGBColorSpace;
  strands.anisotropy = 4;
  return strands;
}
