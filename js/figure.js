/*
 * Front Row: draws a model wearing a look.
 * One figure is used everywhere: thumbnails, the studio mirror and the live show.
 * The figure is about 450 units tall, stands on y = 0 and is centered on x = 0.
 * The torso is measured from its own base; RISE lifts it onto long, fashion-sketch legs.
 */

const TAU = Math.PI * 2;
const RISE = 48;
const pattern_cache = {};

/* ---------- Helpers ---------- */

/** @private Lighten (positive) or deepen toward warm plum (negative) a hex color. */
function shade(hex, amount) {
  const target = amount > 0 ? [255, 255, 255] : [44, 8, 30];
  const mix = Math.abs(amount);
  const parts = [1, 3, 5].map(function (i, n) {
    const value = parseInt(hex.slice(i, i + 2), 16);
    return Math.round(value + (target[n] - value) * mix);
  });
  return 'rgb(' + parts.join(',') + ')';
}

function lerp(a, b, t) { return a + (b - a) * t; }
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function ease(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }

/** @private Add a smooth curve through every point to a path. */
function curve(path, points, start) {
  if (start) path.moveTo(points[0].x, points[0].y);
  else path.lineTo(points[0].x, points[0].y);
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] || points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] || p2;
    path.bezierCurveTo(p1.x + (p2.x - p0.x) / 6, p1.y + (p2.y - p0.y) / 6,
      p2.x - (p3.x - p1.x) / 6, p2.y - (p3.y - p1.y) / 6, p2.x, p2.y);
  }
}

/** @private A closed limb shape around a spine of points, each with its own half-width `w`. */
function ribbon(points) {
  const left = [];
  const right = [];
  points.forEach(function (p, i) {
    const a = points[i - 1] || p;
    const b = points[i + 1] || p;
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const nx = -(b.y - a.y) / len;
    const ny = (b.x - a.x) / len;
    left.push({ x: p.x + nx * p.w, y: p.y + ny * p.w });
    right.unshift({ x: p.x - nx * p.w, y: p.y - ny * p.w });
  });
  const path = new Path2D();
  curve(path, left, true);
  curve(path, right, false);
  path.closePath();
  return path;
}

/** @private The point at fraction t along a three-joint limb. */
function along(limb, t) {
  if (t <= 0.5) return { x: lerp(limb[0].x, limb[1].x, t * 2), y: lerp(limb[0].y, limb[1].y, t * 2) };
  return { x: lerp(limb[1].x, limb[2].x, t * 2 - 1), y: lerp(limb[1].y, limb[2].y, t * 2 - 1) };
}

/* ---------- Fabric ---------- */

/** @private Draw one repeating tile of a fabric at 3x size. */
function draw_tile(g, size, piece) {
  const base = COLORS[piece.color];
  const second = COLORS[piece.color_2];
  g.fillStyle = base;
  g.fillRect(0, 0, size, size);
  g.fillStyle = second;
  const half = size / 2;
  // Marks are repeated at the tile edges so the pattern joins up.
  const spots = [[half / 2, half / 2], [half * 1.5, half * 1.5]];

  if (piece.fabric === 'stripes') g.fillRect(0, 0, half, size);
  if (piece.fabric === 'dots') spots.forEach(function (s) { g.beginPath(); g.arc(s[0], s[1], size * 0.13, 0, TAU); g.fill(); });
  if (piece.fabric === 'plaid') {
    g.globalAlpha = 0.5;
    g.fillRect(0, 0, size * 0.34, size);
    g.fillRect(0, 0, size, size * 0.34);
    g.globalAlpha = 0.9;
    g.fillRect(size * 0.64, 0, size * 0.06, size);
    g.fillRect(0, size * 0.64, size, size * 0.06);
  }
  if (piece.fabric === 'floral') {
    spots.forEach(function (s, n) {
      const r = size * (n ? 0.09 : 0.12);
      g.fillStyle = second;
      for (let i = 0; i < 5; i++) {
        g.beginPath();
        g.arc(s[0] + Math.cos(i / 5 * TAU) * r, s[1] + Math.sin(i / 5 * TAU) * r, r * 0.72, 0, TAU);
        g.fill();
      }
      g.fillStyle = '#ffd84a';
      g.beginPath(); g.arc(s[0], s[1], r * 0.6, 0, TAU); g.fill();
    });
    g.fillStyle = '#4f9a5b';
    [[0.74, 0.22], [0.24, 0.76]].forEach(function (s) {
      g.beginPath(); g.ellipse(size * s[0], size * s[1], size * 0.1, size * 0.045, 0.7, 0, TAU); g.fill();
    });
  }
  if (piece.fabric === 'leopard') {
    [[0.2, 0.2, 0], [0.7, 0.14, 1], [0.45, 0.5, 2], [0.88, 0.58, 3], [0.18, 0.78, 4], [0.64, 0.84, 5]].forEach(function (s) {
      g.strokeStyle = second;
      g.lineWidth = size * 0.055;
      g.beginPath(); g.ellipse(size * s[0], size * s[1], size * 0.1, size * 0.075, s[2], s[2], s[2] + 4.6); g.stroke();
    });
  }
  if (piece.fabric === 'leaves') {
    [[0.25, 0.28, 0.6], [0.76, 0.32, -0.7], [0.5, 0.76, 0.1]].forEach(function (s) {
      g.beginPath(); g.ellipse(size * s[0], size * s[1], size * 0.2, size * 0.085, s[2], 0, TAU); g.fill();
      g.strokeStyle = base; g.lineWidth = size * 0.018;
      g.beginPath();
      g.moveTo(size * s[0] - Math.cos(s[2]) * size * 0.2, size * s[1] - Math.sin(s[2]) * size * 0.2);
      g.lineTo(size * s[0] + Math.cos(s[2]) * size * 0.2, size * s[1] + Math.sin(s[2]) * size * 0.2);
      g.stroke();
    });
  }
  if (piece.fabric === 'stars') spots.forEach(function (s) { star_path(g, s[0], s[1], size * 0.17); g.fill(); });
  if (piece.fabric === 'hearts') spots.forEach(function (s) { heart_path(g, s[0], s[1], size * 0.15); g.fill(); });
  if (piece.fabric === 'denim') {
    g.strokeStyle = 'rgba(255,255,255,.16)';
    g.lineWidth = 1;
    for (let i = -size; i < size; i += 5) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + size, size); g.stroke(); }
  }
  if (piece.fabric === 'sequins') {
    const step = size / 6;
    for (let y = 0; y < 6; y++) {
      for (let x = 0; x < 6; x++) {
        g.fillStyle = shade(base, [0.55, -0.12, 0.15, -0.28, 0.3, 0][(x * 5 + y * 7 + x * y) % 6]);
        g.beginPath(); g.arc((x + 0.5) * step, (y + 0.5) * step, step * 0.46, 0, TAU); g.fill();
      }
    }
  }
}

function star_path(g, x, y, r) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * TAU - Math.PI / 2;
    const d = i % 2 ? r * 0.45 : r;
    g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  g.closePath();
}

function heart_path(g, x, y, r) {
  g.beginPath();
  g.moveTo(x, y + r);
  g.bezierCurveTo(x - r * 1.7, y - r * 0.2, x - r * 0.8, y - r * 1.4, x, y - r * 0.4);
  g.bezierCurveTo(x + r * 0.8, y - r * 1.4, x + r * 1.7, y - r * 0.2, x, y + r);
}

/** @private The fill for a piece of clothing: a flat color or a repeating tile. */
function fabric_fill(ctx, piece) {
  if (piece.fabric === 'solid' || piece.fabric === 'satin') return COLORS[piece.color];
  const key = piece.fabric + piece.color + piece.color_2;
  if (!pattern_cache[key]) {
    const tile = document.createElement('canvas');
    const units = { sequins: 20, plaid: 26, stripes: 13, denim: 20, leaves: 34, leopard: 30 }[piece.fabric] || 24;
    tile.width = tile.height = units * 3;
    draw_tile(tile.getContext('2d'), units * 3, piece);
    const pattern = ctx.createPattern(tile, 'repeat');
    pattern.setTransform(new DOMMatrix().scale(1 / 3));
    pattern_cache[key] = pattern;
  }
  return pattern_cache[key];
}

/** @private Fill a garment shape, then shade it so it reads as cloth. */
function paint(ctx, path, piece, folds, no_line) {
  ctx.fillStyle = fabric_fill(ctx, piece);
  ctx.fill(path);
  ctx.save();
  ctx.clip(path);
  const light = ctx.createLinearGradient(-42, 0, 46, 0);
  const shine = piece.fabric === 'satin' ? 0.42 : 0.1;
  light.addColorStop(0, 'rgba(255,255,255,0)');
  light.addColorStop(0.32, 'rgba(255,255,255,' + shine + ')');
  light.addColorStop(0.55, 'rgba(60,10,60,0)');
  light.addColorStop(1, 'rgba(60,10,60,.22)');
  ctx.fillStyle = light;
  ctx.fillRect(-160, -500, 320, 510);
  if (folds) {
    ctx.strokeStyle = 'rgba(50,10,50,.16)';
    ctx.lineWidth = 1.6;
    folds.forEach(function (f) {
      ctx.beginPath(); ctx.moveTo(f[0], f[1]); ctx.quadraticCurveTo((f[0] * 2 + f[2]) / 3, (f[1] + f[3]) / 2, f[2], f[3]); ctx.stroke();
    });
  }
  ctx.restore();
  if (no_line) return;
  ctx.strokeStyle = shade(COLORS[piece.color], -0.42);
  ctx.lineWidth = 1.1;
  ctx.lineJoin = 'round';
  ctx.stroke(path);
}

/** @private Fill a plain colored shape with a soft outline. */
function fill_shape(ctx, path, color, line) {
  ctx.fillStyle = color;
  ctx.fill(path);
  ctx.strokeStyle = shade(color.length === 7 ? color : '#777777', line || -0.3);
  ctx.lineWidth = 0.9;
  ctx.stroke(path);
}

/* ---------- Pose ---------- */

/**
 * Work out where every joint is.
 * o.phase: walking position in strides (2 steps = 1). Leave out to stand still.
 * o.walk: key of WALKS. o.pose: key of POSES. o.pose_t: beats into the pose. o.time: seconds, for breathing.
 */
function make_pose(body, o) {
  const time = o.time || 0;
  const walk = WALKS[o.walk || 'classic'];
  const walking = o.phase !== undefined;
  const wave = walking ? Math.sin(o.phase * TAU) : 0;
  const bob = -RISE + (walking ? -Math.abs(Math.cos(o.phase * TAU)) * walk.bob : Math.sin(time * 1.8) * 0.8);
  const hx = walking ? wave * walk.sway : 6;
  const sx = walking ? -hx * 0.35 : -1;
  const sh = body.shoulder;
  const pose = { hx: hx, sx: sx, bob: bob, tilt: walking ? -hx * 0.006 : 0.03, legs: [], arms: [], blink: time % 3.7 < 0.12, time: time, back: !!o.back, swing: walking ? -wave * 4 : Math.sin(time * 1.3) * 1.2 };

  [-1, 1].forEach(function (side) {
    // Legs: the lifted foot goes up and back, which from the front reads as a shorter shin.
    const lift = walking ? Math.max(0, Math.sin((o.phase + (side > 0 ? 0.5 : 0)) * TAU)) * walk.lift : 0;
    const rest = side < 0 ? { knee: -8, ankle: -13 } : { knee: 10, ankle: 7 };
    pose.legs.push([
      { x: hx + side * body.hip * 0.5, y: -218 + bob },
      { x: walking ? hx * 0.6 + side * (body.hip * 0.4 + 1) : rest.knee, y: -118 + bob * 0.55 - lift * 0.25 },
      { x: walking ? side * (walk.cross + body.leg * 2) : rest.ankle, y: -17 - lift }
    ]);

    // Arms swing opposite to the legs.
    const forward = walking ? Math.max(0, -Math.sin((o.phase + (side > 0 ? 0.5 : 0)) * TAU)) * walk.swing : 0;
    let elbow = { x: side * (sh + 7), y: -272 - forward * 0.2 };
    let hand = { x: side * (sh + 6 - forward * 0.7), y: -221 - forward };
    const on_hip = { elbow: { x: side * (sh + 23), y: -279 }, hand: { x: side * (body.waist + 9) + hx, y: -247 } };
    if (walking && walk.hand_on_hip && side < 0) { elbow = on_hip.elbow; hand = on_hip.hand; }

    if (o.pose) {
      const t = o.pose_t === undefined ? 2 : o.pose_t;
      const k = ease(t / 1.2) * (o.pose_out === undefined ? 1 : o.pose_out);
      let to = null;
      if (o.pose === 'hip') to = on_hip;
      if (o.pose === 'twirl') to = { elbow: { x: side * (sh + 22), y: -300 }, hand: { x: side * (sh + 52), y: -272 } };
      if (o.pose === 'cool') to = { elbow: { x: side * (sh + 7), y: -277 }, hand: { x: -side * 13, y: -284 - side * 4 } };
      if (o.pose === 'wave') to = side > 0 ? { elbow: { x: sh + 21, y: -312 }, hand: { x: sh + 27 + Math.sin(t * Math.PI * 1.5) * 9, y: -368 } } : on_hip;
      if (o.pose === 'sky') to = side > 0 ? { elbow: { x: sh + 12, y: -372 }, hand: { x: sh + 4, y: -424 } } : on_hip;
      if (o.pose === 'kiss') {
        const out = ease((t - 2) / 1.5);
        to = side > 0 ? { elbow: { x: sh + 14, y: -292 + out * -8 }, hand: { x: lerp(7, 56, out), y: lerp(-354, -332, out) } } : on_hip;
      }
      elbow = { x: lerp(elbow.x, to.elbow.x, k), y: lerp(elbow.y, to.elbow.y, k) };
      hand = { x: lerp(hand.x, to.hand.x, k), y: lerp(hand.y, to.hand.y, k) };
    }
    pose.arms.push([
      { x: sx + side * (sh - 5), y: -321 + bob },
      { x: sx + elbow.x, y: elbow.y + bob },
      { x: sx + hand.x, y: hand.y + bob }
    ]);
  });
  return pose;
}

/* ---------- Body shape ---------- */

/** @private Half-width of the torso at a height, for every garment to follow. */
function torso_width(body, y) {
  const keys = [[-336, 9], [-329, body.shoulder - 6], [-321, body.shoulder], [-306, body.bust + 1], [-294, body.bust],
    [-262, body.waist], [-246, lerp(body.waist, body.hip, 0.55)], [-228, body.hip], [-205, body.hip + 0.5]];
  if (y <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    if (y <= keys[i + 1][0]) return lerp(keys[i][1], keys[i + 1][1], ease((y - keys[i][0]) / (keys[i + 1][0] - keys[i][0])));
  }
  return body.hip;
}

/** @private Center line of the torso, which leans between shoulders and hips. */
function torso_center(pose, y) {
  return lerp(pose.sx, pose.hx, clamp((y + 328) / 100, 0, 1));
}

/** @private Points down one side of the torso. */
function side_points(body, pose, side, y0, y1, extra) {
  const points = [];
  const count = Math.max(2, Math.ceil((y1 - y0) / 9));
  for (let i = 0; i <= count; i++) {
    const y = lerp(y0, y1, i / count);
    points.push({ x: torso_center(pose, y) + side * (torso_width(body, y) + extra), y: y + pose.bob });
  }
  return points;
}

/** @private A fitted shape over the torso. neck: crew, vee, high, straps or none. */
function bodice(body, pose, neck, y1, extra) {
  const path = new Path2D();
  const bare = neck === 'none' || neck === 'straps';
  const y0 = bare ? -305 : -333;
  const c = pose.sx;
  const b = pose.bob;
  curve(path, side_points(body, pose, -1, y0, y1, extra), true);
  const right = side_points(body, pose, 1, y0, y1, extra).reverse();
  path.quadraticCurveTo(torso_center(pose, y1), y1 + b + 3, right[0].x, right[0].y);
  curve(path, right, false);
  if (bare) {
    path.quadraticCurveTo(c + body.bust * 0.55, -316 + b, c, -303 + b);
    path.quadraticCurveTo(c - body.bust * 0.55, -316 + b, c - torso_width(body, y0) - extra, y0 + b);
  } else {
    const dip = { crew: -324, vee: -298, high: -333 }[neck];
    if (neck === 'vee') { path.lineTo(c, dip + b); path.closePath(); }
    else path.quadraticCurveTo(c, dip + b + 6, c - 9 - extra, -333 + b);
  }
  if (neck === 'straps') {
    [-1, 1].forEach(function (side) {
      const x = c + side * body.bust * 0.6;
      path.rect(x - 1.3, -331 + b, 2.6, 22);
    });
  }
  path.closePath();
  return path;
}

/** @private A sleeve from the shoulder down to fraction `len` of the arm. */
function sleeve(arm, len, w0, w1, puff) {
  const points = [];
  // Start narrow and a little high so the shoulder is round.
  points.push({ x: arm[0].x, y: arm[0].y - w0 * 0.75, w: w0 * 0.35 });
  for (let i = 0; i <= 5; i++) {
    const t = len * Math.max(i / 5, 0.06);
    const p = along(arm, t);
    p.w = lerp(w0, w1, i / 5) + (puff ? Math.sin(i / 5 * Math.PI) * puff : 0);
    points.push(p);
  }
  return ribbon(points);
}

/** @private A skirt from the waist to y1, with the hem's half-width. */
function skirt(body, pose, y0, y1, hem, wavy) {
  const path = new Path2D();
  const cx = lerp(pose.hx, 0, clamp((y1 + 268) / 230, 0, 1)) + pose.swing * clamp((y1 + 278) / 100, 0, 1.6);
  const left = side_points(body, pose, -1, y0, -240, 1.5);
  const right = side_points(body, pose, 1, y0, -240, 1.5).reverse();
  curve(path, left, true);
  // Keep the hips covered however far they sway.
  const side = Math.max(hem * 0.86, body.hip + 3);
  const mid = lerp(pose.hx, cx, 0.35);
  path.quadraticCurveTo(mid - side, lerp(-240 + pose.bob, y1, 0.35), cx - hem, y1);
  const waves = wavy || 1;
  for (let i = 0; i < waves; i++) {
    const x0 = cx - hem + i / waves * hem * 2;
    const x1 = cx - hem + (i + 1) / waves * hem * 2;
    path.quadraticCurveTo((x0 + x1) / 2, y1 + (wavy ? 7 : hem * 0.16), x1, y1);
  }
  path.quadraticCurveTo(mid + side, lerp(-240 + pose.bob, y1, 0.35), right[0].x, right[0].y);
  curve(path, right, false);
  path.closePath();
  const folds = [];
  for (let i = -2; i <= 2; i++) folds.push([pose.hx + i * body.waist * 0.35, -244 + pose.bob, cx + i * hem * 0.36, y1 + 4]);
  return { path: path, folds: folds, cx: cx };
}

/** @private One trouser leg or stocking. */
function leg_shape(leg, y_end, top, knee, end, calf) {
  const hip = leg[0];
  const points = [{ x: hip.x, y: hip.y - 6, w: top }, { x: lerp(hip.x, leg[1].x, 0.5), y: lerp(hip.y, leg[1].y, 0.5), w: lerp(top, knee, 0.55) }];
  if (y_end <= 0.5) {
    const p = along(leg, y_end); p.w = end; points[1] = p;
    return ribbon(points);
  }
  points.push({ x: leg[1].x, y: leg[1].y, w: knee });
  const mid = along(leg, 0.5 + (y_end - 0.5) / 2); mid.w = calf || lerp(knee, end, 0.5); points.push(mid);
  const last = along(leg, y_end); last.w = end; points.push(last);
  return ribbon(points);
}

/* ---------- Head ---------- */

/** @private Fill hair with depth: a shine band, colored tips and fine strands. */
function hair_shape(ctx, path, look, y0, y1, strands) {
  const color = HAIR_COLORS[look.hair_color];
  const tips = look.hair_tips === 'none' ? shade(color, -0.12) : HAIR_COLORS[look.hair_tips];
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, shade(color, -0.1));
  g.addColorStop(0.16, shade(color, 0.2));
  g.addColorStop(0.34, color);
  g.addColorStop(0.55, color);
  g.addColorStop(1, tips);
  ctx.strokeStyle = shade(color, -0.42);
  ctx.lineWidth = 1.5;
  ctx.stroke(path);
  ctx.fillStyle = g;
  ctx.fill(path);
  ctx.save();
  ctx.clip(path);
  ctx.lineWidth = 0.8;
  (strands || []).forEach(function (s, i) {
    ctx.strokeStyle = i % 2 ? 'rgba(255,255,255,.2)' : 'rgba(30,0,20,.2)';
    ctx.beginPath(); ctx.moveTo(s[0], s[1]); ctx.bezierCurveTo(s[2], s[3], s[4], s[5], s[6], s[7]); ctx.stroke();
  });
  ctx.restore();
}

/** @private Strands that follow a fall of hair from the crown to the ends. */
function fall_strands(width, drop, sway) {
  const list = [];
  for (let i = -5; i <= 5; i++) list.push([i * 2, -34, i * width / 5, -10, i * width / 4.6, drop * 0.5, i * width / 5.4 + sway, drop + 8]);
  return list;
}

/** @private A cluster of round curls drawn as one shape. */
function curl_cluster(ctx, look, curls, y0, y1) {
  const path = new Path2D();
  curls.forEach(function (c) { path.moveTo(c[0] + c[2], c[1]); path.arc(c[0], c[1], c[2], 0, TAU); });
  hair_shape(ctx, path, look, y0, y1);
  ctx.lineWidth = 1;
  curls.forEach(function (c, i) {
    ctx.strokeStyle = i % 2 ? 'rgba(255,255,255,.2)' : 'rgba(30,0,20,.2)';
    ctx.beginPath(); ctx.arc(c[0], c[1], c[2] * 0.6, i, i + 3.4); ctx.stroke();
  });
}

/** @private Hair that hangs behind the shoulders (or over the back when seen from behind). */
function hair_back(ctx, look, pose) {
  const style = look.hair;
  const s = pose.swing * 1.2;
  const path = new Path2D();
  const fall = { long: [25, 104], fringe: [26, 96], half: [27, 92], waves: [31, 92], glam: [27, 70], bob: [25, 25] }[style];
  if (fall) {
    const w = fall[0];
    const d = fall[1];
    const wavy = style === 'waves' || style === 'glam' || style === 'half';
    path.moveTo(-18, -26);
    path.bezierCurveTo(-w - 3, -20, -w - 2, 8, -w - (wavy ? 5 : 0), d * 0.3);
    if (wavy) {
      path.bezierCurveTo(-w - 9, d * 0.42, -w + 4 + s * 0.4, d * 0.52, -w - 2 + s * 0.6, d * 0.66);
      path.bezierCurveTo(-w - 7 + s, d * 0.8, -w + 4 + s, d * 0.88, -w * 0.62 + s, d);
    } else path.bezierCurveTo(-w - 1, d * 0.6, -w + 1 + s, d * 0.85, -w * 0.8 + s, d);
    path.quadraticCurveTo(s, d + (style === 'bob' ? 0 : 9), w * (wavy ? 0.62 : 0.8) + s, d);
    if (wavy) {
      path.bezierCurveTo(w - 4 + s, d * 0.88, w + 7 + s, d * 0.8, w + 2 + s * 0.6, d * 0.66);
      path.bezierCurveTo(w - 4 + s * 0.4, d * 0.52, w + 9, d * 0.42, w + 5, d * 0.3);
    } else path.bezierCurveTo(w - 1 + s, d * 0.85, w + 1, d * 0.6, w, d * 0.3);
    path.bezierCurveTo(w + 2, 8, w + 3, -20, 18, -26);
    path.closePath();
    hair_shape(ctx, path, look, -36, d + 6, fall_strands(w, d, s));
  }
  if (style === 'afro') {
    const curls = [[0, -14, 34]];
    for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; curls.push([Math.cos(a) * 31, -14 + Math.sin(a) * 29, 9.5]); }
    curl_cluster(ctx, look, curls, -54, 30);
  }
  if (style === 'curls') {
    const curls = [[0, -8, 27]];
    for (let r = 0; r < 7; r++) [-1, 1].forEach(function (side) {
      curls.push([side * (25 + Math.sin(r * 1.5) * 4) + s * r * 0.12, -24 + r * 13, 11.5]);
      curls.push([side * (13 + Math.cos(r) * 3) + s * r * 0.12, -12 + r * 13, 11]);
    });
    curl_cluster(ctx, look, curls, -44, 76);
  }
  if (style === 'pony') {
    path.moveTo(-3, -36);
    path.bezierCurveTo(14, -62, 44, -46, 39, -8);
    path.bezierCurveTo(36, 20, 50 + s, 40, 36 + s * 2, 88);
    path.bezierCurveTo(30 + s, 60, 20, 42, 24, 12);
    path.bezierCurveTo(27, -14, 18, -28, 6, -30);
    path.closePath();
    hair_shape(ctx, path, look, -56, 88, [[6, -40, 34, -50, 28, 10, 34 + s, 70], [6, -36, 28, -40, 26, 10, 38 + s, 60], [8, -42, 44, -44, 32, 14, 40 + s, 70]]);
  }
  if (style === 'bun') { path.ellipse(0, -42, 14.5, 12.5, 0, 0, TAU); hair_shape(ctx, path, look, -56, -28, [[-12, -42, -4, -54, 8, -52, 13, -40], [-12, -36, -2, -48, 8, -46, 12, -34], [-8, -32, 0, -40, 6, -40, 10, -32]]); }
  if (style === 'buns') [-1, 1].forEach(function (side) {
    const bun = new Path2D(); bun.ellipse(side * 19, -34, 11.5, 11, 0, 0, TAU);
    hair_shape(ctx, bun, look, -46, -20, [[side * 10, -34, side * 14, -46, side * 26, -44, side * 28, -32], [side * 12, -28, side * 16, -38, side * 24, -36, side * 26, -28]]);
  });
  if (style === 'updo') {
    path.ellipse(9, -31, 19, 14, 0.5, 0, TAU);
    hair_shape(ctx, path, look, -48, -14, [[-6, -40, 6, -48, 22, -42, 26, -28], [-4, -34, 8, -42, 18, -36, 20, -24], [0, -28, 8, -36, 14, -30, 14, -22]]);
  }
  if (style === 'locs') {
    for (let i = -5; i <= 5; i++) {
      hair_shape(ctx, ribbon([{ x: i * 3.8, y: -22, w: 3 }, { x: i * 5.4, y: 14, w: 3 }, { x: i * 5.6 + s, y: 62 - Math.abs(i) * 3, w: 2.3 }]), look, -30, 62);
    }
  }
}

/** @private Hair swept from a side part, down to `low_l` and `low_r` beside the face. */
function swept_hair(ctx, look, low_l, low_r, lift) {
  const path = new Path2D();
  const top = -36 - lift;
  path.moveTo(5, -25);
  path.bezierCurveTo(-4, -23, -13, -17, -16.8, -4);
  path.bezierCurveTo(-18, 1, -17.6, low_l - 6, -19, low_l);
  path.bezierCurveTo(-23, low_l - 5, -23.5, -2, -22.5, -11);
  path.bezierCurveTo(-23, top + 6, -10, top, 3, top);
  path.bezierCurveTo(16, top, 23, top + 8, 22.5, -11);
  path.bezierCurveTo(23.5, -2, 23, low_r - 5, 19, low_r);
  path.bezierCurveTo(17.6, low_r - 6, 18, 1, 16.6, -5);
  path.bezierCurveTo(15, -14, 11, -21, 5, -25);
  path.closePath();
  hair_shape(ctx, path, look, top - 2, Math.max(low_l, low_r) + 12, [
    [5, -28, -6, -30, -16, -22, -20, -4], [5, -31, -8, -33, -19, -24, -21, -2], [4, -34, -10, -35, -21, -26, -22, -6], [5, -26, -4, -26, -14, -20, -18, -6],
    [7, -28, 13, -27, 18, -20, 20, -4], [7, -32, 15, -32, 20, -22, 21.5, -2], [7, -26, 12, -24, 16, -16, 18, -4]
  ]);
}

/** @private A lock of hair that falls in front of one shoulder. */
function front_lock(ctx, look, side, drop, wave, sway) {
  const x = side * 21;
  const lock = ribbon([
    { x: x - side, y: -8, w: 2.4 }, { x: x + side * wave * 0.5, y: drop * 0.22, w: 5 }, { x: x - side * wave * 0.4, y: drop * 0.5, w: 6 },
    { x: x + side * wave * 0.4 + sway * 0.5, y: drop * 0.78, w: 5 }, { x: x - side * wave * 0.5 + sway, y: drop, w: 0.8 }
  ]);
  hair_shape(ctx, lock, look, -30, drop, [[x - 2, -8, x + side * wave, drop * 0.3, x - side * wave, drop * 0.6, x + sway, drop], [x + 2, -8, x + side * wave + 3, drop * 0.3, x - side * wave + 3, drop * 0.6, x + sway, drop]]);
}

/** @private Hair on top of the head and around the face. */
function hair_front(ctx, look, pose) {
  const style = look.hair;
  const s = pose.swing * 1.2;
  if (pose.back) {
    const cap = new Path2D(); cap.ellipse(0, -7, 21.5, style === 'crop' || style === 'pixie' ? 25 : 29, 0, 0, TAU);
    hair_shape(ctx, cap, look, -38, 40, fall_strands(16, 24, 0));
    hair_back(ctx, look, pose);
    if (style === 'braids') draw_braids(ctx, look, s);
    return;
  }
  if (style === 'afro' || style === 'curls') {
    const curls = [];
    for (let i = 0; i <= 10; i++) { const a = Math.PI + i / 10 * Math.PI; curls.push([Math.cos(a) * 19.5, -9 + Math.sin(a) * 19, style === 'afro' ? 6.6 : 7.6]); }
    if (style === 'curls') curls.push([-20, 3, 6], [20, 3, 6], [-21, 14, 6], [21, 14, 6]);
    curl_cluster(ctx, look, curls, -40, 60);
    return;
  }
  if (style === 'fringe' || style === 'bob') {
    // Straight bangs, a little longer at the sides
    const path = new Path2D();
    const low = style === 'bob' ? 25 : 40;
    path.moveTo(-15.5, -4); path.quadraticCurveTo(0, -11, 15.5, -4);
    path.bezierCurveTo(17, 4, 16.6, low - 10, 17.5, low); path.lineTo(24, low - 1);
    path.bezierCurveTo(26, 4, 24, -10, 23, -14); path.bezierCurveTo(21, -46, -21, -46, -23, -14);
    path.bezierCurveTo(-24, -10, -26, 4, -24, low - 1); path.lineTo(-17.5, low); path.bezierCurveTo(-16.6, low - 10, -17, 4, -15.5, -4); path.closePath();
    const strands = [];
    for (let i = -6; i <= 6; i++) strands.push([i * 0.8, -38, i * 1.8, -28, i * 2.4, -16, i * 2.7, -4]);
    hair_shape(ctx, path, look, -40, low + 12, strands);
    return;
  }
  const cut = { long: [30, 26, 2], waves: [22, 18, 4], glam: [16, 12, 5], half: [20, 18, 3], pony: [1, 1, 0], bun: [4, 4, 0], buns: [6, 6, 0], updo: [8, 6, 2], braids: [6, 6, 0], locs: [6, 6, 1], crop: [-3, -3, 1], pixie: [7, 1, 4] }[style];
  if (style === 'long') { front_lock(ctx, look, -1, 92, 1, s); front_lock(ctx, look, 1, 88, 1, s); }
  if (style === 'waves') { front_lock(ctx, look, -1, 84, 10, s); front_lock(ctx, look, 1, 80, 10, s); }
  if (style === 'half') { front_lock(ctx, look, -1, 60, 7, s); front_lock(ctx, look, 1, 60, 7, s); }
  if (style === 'glam') { front_lock(ctx, look, -1, 96, 15, s); front_lock(ctx, look, -1, 78, 9, s); }
  swept_hair(ctx, look, cut[0], cut[1], cut[2]);
  if (style === 'updo' || style === 'bun') {
    // Loose tendrils
    [-1, 1].forEach(function (side) {
      ctx.strokeStyle = HAIR_COLORS[look.hair_color]; ctx.lineWidth = 1.7;
      ctx.beginPath(); ctx.moveTo(side * 18.5, -2); ctx.bezierCurveTo(side * 24, 8, side * 15, 16, side * 21 + s * 0.4, 28); ctx.stroke();
    });
  }
  if (style === 'braids') draw_braids(ctx, look, s);
}

/** @private Two long plaits. */
function draw_braids(ctx, look, sway) {
  [-1, 1].forEach(function (side) {
    for (let i = 0; i < 12; i++) {
      const bead = new Path2D();
      bead.ellipse(side * (20 + Math.min(i, 3) * 1.1) + sway * i * 0.09 + (i % 2 ? 1 : -1), 6 + i * 7.4, 5 - i * 0.2, 5.4, (i % 2 ? 0.5 : -0.5), 0, TAU);
      hair_shape(ctx, bead, look, -10, 90);
    }
    ctx.fillStyle = '#e8178a'; ctx.fillRect(side * 23.3 + sway - 3, 90, 6, 3.4);
  });
}

/** @private Soft color that fades out at its edges. */
function soft_spot(ctx, x, y, rx, ry, color, strength) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(rx, ry);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, color); g.addColorStop(0.45, color + 'b0'); g.addColorStop(1, color + '00');
  ctx.globalAlpha *= strength;
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, 1, 0, TAU); ctx.fill();
  ctx.restore();
}

/** @private The outline of the face. */
function face_path(model) {
  const jaw = model.strong ? 11.5 : 8.5;
  const path = new Path2D();
  path.moveTo(-17.4, -8);
  path.bezierCurveTo(-18, -34, 18, -34, 17.4, -8);
  path.bezierCurveTo(17.8, 4, 15.5, 12, jaw, 20.4);
  path.bezierCurveTo(jaw - 3.6, 24.8, 3, 26.8, 0, 26.8);
  path.bezierCurveTo(-3, 26.8, 3.6 - jaw, 24.8, -jaw, 20.4);
  path.bezierCurveTo(-15.5, 12, -17.8, 4, -17.4, -8);
  path.closePath();
  return path;
}

/** @private One eye, with its makeup. `side` is -1 or 1. */
function draw_eye(ctx, model, makeup, pose, side) {
  const shadow = SHADOWS[makeup.shadow];
  const liner = makeup.liner;
  const strong = model.strong;
  const open = strong ? 0.82 : 1;
  ctx.save();
  ctx.translate(side * 7.9, 1);
  ctx.scale(side, 1);

  if (shadow) {
    soft_spot(ctx, 0.6, -2.6, 7.6, 5, shadow, 0.95);
    soft_spot(ctx, 3.6, -2.4, 5.4, 4, shadow, 0.7);
  }
  if (liner === 'smoky') { soft_spot(ctx, 0.8, -1.2, 8, 5.4, '#2a1a2e', 0.75); soft_spot(ctx, 1, 2.6, 6.4, 2.6, '#2a1a2e', 0.55); }

  const lid = new Path2D();
  lid.moveTo(-5, 1.6);
  if (pose.blink) lid.quadraticCurveTo(0.5, 2.6, 6, -0.6);
  else { lid.bezierCurveTo(-3, -3.6 * open, 3, -4.8 * open, 6, -0.8); lid.bezierCurveTo(4, 3, -1.6, 4, -5, 1.6); }

  if (!pose.blink) {
    ctx.fillStyle = '#fffdfb';
    ctx.fill(lid);
    ctx.save();
    ctx.clip(lid);
    const iris = ctx.createLinearGradient(0, -4, 0, 4);
    iris.addColorStop(0, shade(model.eyes, -0.5)); iris.addColorStop(1, shade(model.eyes, 0.32));
    ctx.fillStyle = iris;
    ctx.beginPath(); ctx.arc(0.4, -0.2, 3.5, 0, TAU); ctx.fill();
    ctx.strokeStyle = shade(model.eyes, -0.6); ctx.lineWidth = 0.5; ctx.stroke();
    ctx.fillStyle = '#120a10';
    ctx.beginPath(); ctx.arc(0.4, -0.2, 1.6, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(40,10,40,.22)'; ctx.fillRect(-6, -5, 13, 2.6);
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(side * 1.2 + 0.4, -1.5, 1.05, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(0.4 - side * 1.3, 1.2, 0.5, 0, TAU); ctx.fill();
    ctx.restore();
  }

  // Lash line, thicker toward the outer corner
  ctx.fillStyle = '#1c1118';
  const lash = new Path2D();
  const y = pose.blink ? 3 : 0;
  const thick = { soft: 0.9, winged: 1.6, smoky: 1.8, graphic: 1.3 }[liner];
  const wing = { soft: 7.2, winged: 10, smoky: 8.2, graphic: 9 }[liner] - (strong ? 0.9 : 0);
  lash.moveTo(-5.2, 1.7);
  if (pose.blink) { lash.quadraticCurveTo(0.5, 2.9, wing, -1.8); lash.quadraticCurveTo(0.5, 4 + thick, -5.2, 1.7); }
  else {
    lash.bezierCurveTo(-3, -3.6 * open - thick, 3, -4.8 * open - thick, wing, liner === 'winged' ? -4 : -2.6);
    lash.bezierCurveTo(5, -1.2, 3, -4.4 * open, 0, -3.5 * open); lash.bezierCurveTo(-2.4, -3 * open, -4, -0.6, -5.2, 1.7);
  }
  ctx.fill(lash);
  if (!strong || liner !== 'soft') {
    ctx.strokeStyle = '#1c1118'; ctx.lineWidth = 0.7;
    [[1.4, -4, 2.4, -6.6], [3.4, -3.5, 5.4, -6], [5.2, -2.4, 7.8, -4.6]].forEach(function (l) {
      ctx.beginPath(); ctx.moveTo(l[0], l[1] + y); ctx.quadraticCurveTo(l[0] + 0.4, l[3] + 1 + y, l[2], l[3] + (pose.blink ? 7 : 0) + y * 0.2); ctx.stroke();
    });
  }
  ctx.strokeStyle = shade(model.skin, -0.42); ctx.lineWidth = 0.5;
  ctx.beginPath(); ctx.moveTo(-3.6, -3.4); ctx.quadraticCurveTo(1, -7, 5.8, -4.2); ctx.stroke();
  if (liner === 'graphic') {
    ctx.strokeStyle = shadow || '#1c1118'; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(-3, -5); ctx.quadraticCurveTo(2, -8, 10, -5.6); ctx.stroke();
  }
  ctx.restore();
}

/** @private Face, drawn around the head's center. */
function draw_face(ctx, model, look, pose) {
  const skin = model.skin;
  const makeup = look.makeup;
  const lips = LIPS[makeup.lips] || shade(skin, -0.2);
  const blush = BLUSH[makeup.blush];
  const brow = shade(HAIR_COLORS[model.hair_color], model.hair_color === 'blonde' ? -0.5 : -0.25);

  // Light and shade on the face
  ctx.save();
  ctx.clip(face_path(model));
  soft_spot(ctx, 0, -12, 13, 11, '#ffffff', 0.16);
  soft_spot(ctx, 17, 12, 9, 20, '#5a1030', 0.2);
  soft_spot(ctx, -18, 14, 7, 16, '#5a1030', 0.12);
  if (blush) [-1, 1].forEach(function (side) { soft_spot(ctx, side * 11.2, 8.4, 7.4, 4.6, blush, 0.55); });
  ctx.restore();

  [-1, 1].forEach(function (side) {
    draw_eye(ctx, model, makeup, pose, side);
    // Brow: full near the nose, fine at the end
    const w = model.strong ? 1.5 : 1;
    ctx.fillStyle = brow;
    ctx.beginPath();
    ctx.moveTo(side * 3.8, -8.4);
    ctx.bezierCurveTo(side * 7, -9.8 - w * 0.6, side * 11, -10.6 - w * 0.5, side * 14.8, -7.2);
    ctx.bezierCurveTo(side * 11, -9.4, side * 7, -8.4 + w * 0.2, side * 4.2, -7.3 + w * 0.3);
    ctx.fill();
  });

  // Nose
  soft_spot(ctx, -0.6, 3.6, 1.3, 6, '#ffffff', 0.22);
  ctx.strokeStyle = shade(skin, -0.36); ctx.lineWidth = 0.75;
  ctx.beginPath(); ctx.moveTo(-2.3, 9.2); ctx.quadraticCurveTo(-1.2, 10.2, 0, 9.9); ctx.quadraticCurveTo(1.2, 10.2, 2.3, 9.2); ctx.stroke();

  // Lips: a cupid's bow, a full lower lip and a touch of gloss
  const m = model.strong ? 0.9 : 1;
  ctx.save();
  ctx.translate(0, 16.4); ctx.scale(1, m);
  ctx.fillStyle = shade(lips.length === 7 ? lips : '#b0605a', -0.14);
  if (!LIPS[makeup.lips]) ctx.fillStyle = shade(skin, -0.3);
  ctx.beginPath(); ctx.moveTo(-6, -0.6); ctx.bezierCurveTo(-4, -2.2, -2, -3.4, -1.1, -3.1); ctx.quadraticCurveTo(0, -2.3, 1.1, -3.1); ctx.bezierCurveTo(2, -3.4, 4, -2.2, 6, -0.6); ctx.quadraticCurveTo(0, 1, -6, -0.6); ctx.fill();
  ctx.fillStyle = lips;
  ctx.beginPath(); ctx.moveTo(-6, -0.6); ctx.quadraticCurveTo(0, 0.7, 6, -0.6); ctx.bezierCurveTo(4, 3.4, 2, 4.2, 0, 4.2); ctx.bezierCurveTo(-2, 4.2, -4, 3.4, -6, -0.6); ctx.fill();
  ctx.strokeStyle = 'rgba(60,0,20,.5)'; ctx.lineWidth = 0.6;
  ctx.beginPath(); ctx.moveTo(-6.6, -1.1); ctx.quadraticCurveTo(-3, 0.3, 0, 0); ctx.quadraticCurveTo(3, 0.3, 6.6, -1.1); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.5)';
  ctx.beginPath(); ctx.ellipse(-0.6, 2, 2, 0.7, 0, 0, TAU); ctx.fill();
  ctx.restore();

  draw_face_extra(ctx, makeup.extra, skin, pose);
}

/** @private Freckles, gems and glitter. */
function draw_face_extra(ctx, extra, skin, pose) {
  const spots = [[-12.5, 5.5], [-9.5, 7.6], [-6.5, 6], [-11, 10], [-4, 7.8], [4, 7.8], [6.5, 6], [9.5, 7.6], [12.5, 5.5], [11, 10], [0, 5.6]];
  if (extra === 'freckles') { ctx.fillStyle = shade(skin, -0.34); spots.forEach(function (p) { ctx.beginPath(); ctx.arc(p[0], p[1], 0.55, 0, TAU); ctx.fill(); }); }
  if (extra === 'mark') { ctx.fillStyle = '#2a1218'; ctx.beginPath(); ctx.arc(8, 13.4, 0.85, 0, TAU); ctx.fill(); }
  if (extra === 'glitter') {
    for (let i = 0; i < 26; i++) {
      const side = i % 2 ? 1 : -1;
      ctx.fillStyle = ['#fff6c9', '#ffffff', '#ffd1ec'][i % 3];
      ctx.globalAlpha = 0.45 + 0.55 * Math.abs(Math.sin(pose.time * 2.4 + i * 1.9));
      star_path(ctx, side * (6 + (i * 7 % 10)), 3.6 + (i * 5 % 8) * 0.9, i % 5 ? 0.8 : 1.6); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  if (extra === 'gems') [-1, 1].forEach(function (side) {
    [[4, 6.4], [7.4, 7.2], [10.8, 6.6], [13.6, 4.4]].forEach(function (p, i) {
      ctx.fillStyle = ['#ffffff', '#ffb8dc', '#bfe6ff', '#ffffff'][i]; ctx.strokeStyle = 'rgba(80,20,80,.5)'; ctx.lineWidth = 0.4;
      ctx.beginPath(); ctx.arc(side * p[0], p[1], 1.15, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(side * p[0] - 0.3, p[1] - 0.4, 0.4, 0, TAU); ctx.fill();
    });
  });
  if (extra === 'stars') { ctx.fillStyle = '#ffd84a'; ctx.strokeStyle = 'rgba(110,60,0,.5)'; ctx.lineWidth = 0.4; [[-12, 7, 2.4], [-8, 9.4, 1.5], [12, 7, 2.4], [8, 9.4, 1.5]].forEach(function (p) { star_path(ctx, p[0], p[1], p[2]); ctx.fill(); ctx.stroke(); }); }
}

/** @private Hats, drawn around the head's center. */
function draw_hat(ctx, piece, pose) {
  const path = new Path2D();
  const item = piece.item;
  const color = COLORS[piece.color];
  if (item === 'sunhat') {
    path.ellipse(0, -15, 45, 11, 0, 0, TAU);
    paint(ctx, path, piece);
    const top = new Path2D();
    top.moveTo(-22, -17); top.bezierCurveTo(-22, -48, 22, -48, 22, -17); top.quadraticCurveTo(0, -10, -22, -17);
    paint(ctx, top, piece);
    ctx.strokeStyle = COLORS[piece.color_2]; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-21.5, -20); ctx.quadraticCurveTo(0, -13, 21.5, -20); ctx.stroke();
  }
  if (item === 'beret') {
    path.moveTo(-22, -15); path.bezierCurveTo(-38, -32, 2, -50, 30, -33); path.bezierCurveTo(38, -26, 28, -16, 21, -15);
    path.quadraticCurveTo(0, -24, -22, -15);
    paint(ctx, path, piece);
    ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(6, -41); ctx.lineTo(8, -46); ctx.stroke();
  }
  if (item === 'beanie') {
    path.moveTo(-23, -10); path.bezierCurveTo(-24, -46, 24, -46, 23, -10); path.closePath();
    paint(ctx, path, piece);
    const band = new Path2D(); band.roundRect(-25, -17, 50, 11, 5);
    paint(ctx, band, Object.assign({}, piece, { color: piece.color_2, fabric: 'solid' }));
    const pom = new Path2D(); pom.arc(0, -42, 9, 0, TAU);
    fill_shape(ctx, pom, COLORS[piece.color_2]);
  }
  if (item === 'crown') {
    path.moveTo(-18, -20); path.lineTo(-20, -34); path.lineTo(-11, -28); path.lineTo(-7, -40); path.lineTo(0, -30);
    path.lineTo(7, -40); path.lineTo(11, -28); path.lineTo(20, -34); path.lineTo(18, -20); path.quadraticCurveTo(0, -27, -18, -20);
    paint(ctx, path, Object.assign({}, piece, { fabric: 'satin' }));
    ctx.fillStyle = COLORS[piece.color_2];
    [[-7, -40], [7, -40], [0, -27]].forEach(function (p) { ctx.beginPath(); ctx.arc(p[0], p[1], 2.4, 0, TAU); ctx.fill(); });
  }
  if (item === 'bow') {
    [-1, 1].forEach(function (side) {
      const loop = new Path2D();
      loop.moveTo(0, -33); loop.bezierCurveTo(side * 12, -56, side * 36, -52, side * 30, -34); loop.bezierCurveTo(side * 32, -18, side * 10, -20, 0, -33);
      paint(ctx, loop, piece);
    });
    path.ellipse(0, -34, 5.5, 6.5, 0, 0, TAU);
    paint(ctx, path, piece);
  }
  if (item === 'flowers') {
    for (let i = 0; i < 7; i++) {
      const a = Math.PI + 0.35 + i / 6 * (Math.PI - 0.7);
      const x = Math.cos(a) * 23;
      const y = -9 + Math.sin(a) * 20;
      ctx.fillStyle = i % 2 ? COLORS[piece.color_2] : color;
      for (let p = 0; p < 5; p++) { ctx.beginPath(); ctx.arc(x + Math.cos(p / 5 * TAU) * 3.4, y + Math.sin(p / 5 * TAU) * 3.4, 3, 0, TAU); ctx.fill(); }
      ctx.fillStyle = '#ffe28a'; ctx.beginPath(); ctx.arc(x, y, 2, 0, TAU); ctx.fill();
    }
  }
}

/** @private Glasses, drawn around the head's center. */
function draw_glasses(ctx, piece) {
  const color = COLORS[piece.color];
  ctx.fillStyle = color; ctx.strokeStyle = shade(color, -0.45); ctx.lineWidth = 1.4;
  if (piece.item === 'visor') {
    ctx.globalAlpha *= 0.82;
    ctx.beginPath(); ctx.roundRect(-20, -6, 40, 12, 6); ctx.fill(); ctx.stroke();
    ctx.globalAlpha /= 0.82;
    ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(-15, -4, 16, 2);
    return;
  }
  ctx.beginPath(); ctx.moveTo(-3, -1); ctx.lineTo(3, -1); ctx.stroke();
  [-1, 1].forEach(function (side) {
    if (piece.item === 'hearts') heart_path(ctx, side * 9.5, 1, 7);
    if (piece.item === 'round') { ctx.beginPath(); ctx.arc(side * 9, 0.5, 6.8, 0, TAU); }
    if (piece.item === 'cat') {
      ctx.beginPath(); ctx.moveTo(side * 2, -2); ctx.lineTo(side * 18.5, -7.5); ctx.quadraticCurveTo(side * 17, 7, side * 9, 6.4); ctx.quadraticCurveTo(side * 3, 6, side * 2, -2);
    }
    ctx.globalAlpha *= 0.86; ctx.fill(); ctx.globalAlpha /= 0.86; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(side * 9 - 3, -3, 4, 1.6); ctx.fillStyle = color;
  });
}

/* ---------- Clothes ---------- */

/** @private Shoes on both feet. */
function draw_shoes(ctx, piece, legs, body, skin) {
  legs.forEach(function (leg, i) {
    const side = i ? 1 : -1;
    const a = leg[2];
    const item = piece.item;
    const toe = a.y + 17;
    const foot = new Path2D();
    if (item === 'boots' || item === 'ankle') {
      const from = item === 'boots' ? 0.58 : 0.86;
      const p = along(leg, from);
      const m = along(leg, (from + 1) / 2);
      paint(ctx, ribbon([{ x: p.x, y: p.y, w: 9 * body.leg }, { x: m.x, y: m.y, w: 7.8 * body.leg }, { x: a.x, y: a.y + 3, w: 6 }]), piece);
    }
    if (item === 'sneakers') {
      foot.roundRect(a.x - 8 + side, a.y - 2, 16, 17, 7);
      paint(ctx, foot, piece);
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#a89aa8'; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.roundRect(a.x - 9 + side, toe - 6, 18, 6, 3); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(a.x - 3 + side, a.y + 2); ctx.lineTo(a.x + 4 + side, a.y + 2); ctx.moveTo(a.x - 3 + side, a.y + 6); ctx.lineTo(a.x + 4 + side, a.y + 6); ctx.stroke();
      return;
    }
    foot.moveTo(a.x - 4.6, a.y - 2); foot.bezierCurveTo(a.x - 9, a.y + 8, a.x - 6 + side * 2, toe, a.x + side * 2, toe);
    foot.bezierCurveTo(a.x + 6 + side * 2, toe, a.x + 9, a.y + 8, a.x + 4.6, a.y - 2); foot.closePath();
    if (item === 'pumps' || item === 'platform' || item === 'sandals') {
      fill_shape(ctx, foot, skin);
      if (item === 'sandals') {
        ctx.strokeStyle = COLORS[piece.color]; ctx.lineWidth = 2.6;
        [-2, 4, 10].forEach(function (y) { ctx.beginPath(); ctx.moveTo(a.x - 5.6, a.y + y); ctx.quadraticCurveTo(a.x, a.y + y + 3, a.x + 5.6, a.y + y); ctx.stroke(); });
        return;
      }
      const shoe = new Path2D();
      shoe.moveTo(a.x - 7, a.y + 5); shoe.quadraticCurveTo(a.x, a.y + 13, a.x + 7, a.y + 5);
      shoe.bezierCurveTo(a.x + 8, toe - 3, a.x + 5 + side, toe + 1, a.x + side * 2, toe + 1);
      shoe.bezierCurveTo(a.x - 5 + side, toe + 1, a.x - 8, toe - 3, a.x - 7, a.y + 5);
      paint(ctx, shoe, piece);
      if (item === 'platform') {
        const sole = new Path2D(); sole.roundRect(a.x - 8 + side, toe - 5, 16, 7, 3);
        paint(ctx, sole, piece);
        ctx.strokeStyle = COLORS[piece.color]; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(a.x - 5, a.y - 3); ctx.lineTo(a.x + 5, a.y - 3); ctx.stroke();
      }
      return;
    }
    paint(ctx, foot, piece);
  });
}

/** @private Trousers and shorts, over the legs. */
function draw_trousers(ctx, piece, body, pose, cut) {
  const n = body.leg;
  const shape = { skinny: [0.97, 12.6, 8, 5.4], wide: [1.12, 12.6, 9.4, 18], shorts: [0.24, 14, 12, 15] }[cut];
  const parts = pose.legs.map(function (leg) {
    return leg_shape(leg, shape[0], shape[1] * n, shape[2] * n, shape[3] * (cut === 'wide' ? 1 : n));
  });
  const seat = new Path2D();
  curve(seat, side_points(body, pose, -1, -264, -212, 1.6), true);
  seat.quadraticCurveTo(pose.hx, -196 + pose.bob, pose.hx + body.hip + 1.6, -212 + pose.bob);
  curve(seat, side_points(body, pose, 1, -264, -212, 1.6).reverse(), false);
  seat.closePath();
  parts.push(seat);
  // Outline everything first, then fill, so the seat and legs read as one garment.
  ctx.strokeStyle = shade(COLORS[piece.color], -0.42);
  ctx.lineWidth = 2.2;
  parts.forEach(function (part) { ctx.stroke(part); });
  parts.forEach(function (part) { paint(ctx, part, piece, null, true); });
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pose.hx, -260 + pose.bob); ctx.lineTo(pose.hx, -204 + pose.bob);
  const inner = pose.legs[0][1];
  ctx.lineTo((inner.x + pose.legs[1][1].x) / 2, cut === 'shorts' ? -170 + pose.bob : inner.y);
  ctx.stroke();
}

/** @private Skirts, over the legs. */
function draw_skirt(ctx, piece, body, pose, cut) {
  const n = body.hip - 22;
  const shape = { mini: [-210, 27], pleated: [-186, 42, 9], maxi: [-24, 52, 6] }[cut];
  const s = skirt(body, pose, -264, shape[0], shape[1] + n, shape[2]);
  if (cut === 'pleated') for (let i = -4; i <= 4; i++) s.folds.push([pose.hx + i * 4, -250 + pose.bob, s.cx + i * 10, -180]);
  paint(ctx, s.path, piece, s.folds);
}

/** @private Dresses: a bodice and a skirt cut from the same cloth. */
function draw_dress(ctx, piece, body, pose) {
  const n = body.hip - 22;
  const item = piece.item;
  if (item === 'jumpsuit') {
    draw_trousers(ctx, piece, body, pose, 'wide');
    paint(ctx, bodice(body, pose, 'vee', -258, 1.2), piece);
  }
  if (item === 'slip') {
    const s = skirt(body, pose, -270, -112, 25 + n);
    paint(ctx, s.path, piece, s.folds);
    paint(ctx, bodice(body, pose, 'straps', -262, 1.2), piece);
  }
  if (item === 'skater') {
    const s = skirt(body, pose, -266, -186, 55 + n, 7);
    paint(ctx, s.path, piece, s.folds);
    paint(ctx, bodice(body, pose, 'crew', -262, 1.2), piece);
  }
  if (item === 'column') {
    const s = skirt(body, pose, -270, -5, 31 + n);
    paint(ctx, s.path, piece, s.folds);
    paint(ctx, bodice(body, pose, 'none', -262, 1.2), piece);
  }
  if (item === 'ball') {
    const s = skirt(body, pose, -266, -5, 98 + n, 9);
    paint(ctx, s.path, piece, s.folds);
    // A second layer draped over the first.
    const over = skirt(body, pose, -266, -122, 70 + n, 5);
    paint(ctx, over.path, Object.assign({}, piece, { fabric: piece.fabric === 'solid' ? 'satin' : piece.fabric }), over.folds);
    paint(ctx, bodice(body, pose, 'none', -260, 1.4), piece);
  }
  if (item === 'tiered') {
    [[-104, 48, 9], [-164, 39, 8], [-222, 30, 7]].forEach(function (tier) {
      const s = skirt(body, pose, -266, tier[0], tier[1] + n, tier[2]);
      paint(ctx, s.path, piece, s.folds);
    });
    paint(ctx, bodice(body, pose, 'straps', -262, 1.2), piece);
  }
  if (item !== 'jumpsuit' && item !== 'slip') draw_belt(ctx, body, pose, COLORS[piece.color_2]);
}

/** @private A slim sash at the waist in the second color. */
function draw_belt(ctx, body, pose, color) {
  ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.lineCap = 'butt';
  const c = torso_center(pose, -262);
  ctx.beginPath(); ctx.moveTo(c - body.waist - 1.6, -263 + pose.bob); ctx.quadraticCurveTo(c, -259 + pose.bob, c + body.waist + 1.6, -263 + pose.bob); ctx.stroke();
}

/** @private The body of a top. Sleeves come later, over the arms. */
function draw_top(ctx, piece, body, pose) {
  const neck = { tee: 'crew', cami: 'straps', blouse: 'crew', turtle: 'high', bardot: 'none', shirt: 'vee' }[piece.item];
  paint(ctx, bodice(body, pose, neck, -248, 1), piece);
  if (piece.item === 'shirt' && !pose.back) {
    ctx.strokeStyle = 'rgba(40,10,40,.35)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(pose.sx, -298 + pose.bob); ctx.lineTo(pose.hx * 0.7, -250 + pose.bob); ctx.stroke();
    [-1, 1].forEach(function (side) {
      const flap = new Path2D();
      flap.moveTo(pose.sx + side * 8, -337 + pose.bob); flap.lineTo(pose.sx + side * 15, -322 + pose.bob); flap.lineTo(pose.sx + side * 1, -306 + pose.bob); flap.closePath();
      paint(ctx, flap, piece);
    });
  }
  if (piece.item === 'turtle') {
    const collar = new Path2D(); collar.roundRect(pose.sx - 8, -350 + pose.bob, 16, 19, 4);
    paint(ctx, collar, piece);
  }
}

/** @private Sleeves for whatever is worn on top. */
function draw_sleeves(ctx, piece, body, pose) {
  const n = body.arm;
  const cut = {
    tee: [0.3, 8, 9], blouse: [0.42, 7, 7, 8], turtle: [0.95, 7.4, 5.4], shirt: [0.95, 8, 6.6],
    skater: [0.24, 7, 8, 3], jumpsuit: [0.95, 7.6, 10]
  }[piece.item];
  if (piece.item === 'bardot') {
    const band = new Path2D();
    const w = body.shoulder + 5;
    band.moveTo(pose.sx - w, -315 + pose.bob); band.quadraticCurveTo(pose.sx, -303 + pose.bob, pose.sx + w, -315 + pose.bob);
    band.lineTo(pose.sx + w + 2, -297 + pose.bob); band.quadraticCurveTo(pose.sx, -285 + pose.bob, pose.sx - w - 2, -297 + pose.bob); band.closePath();
    paint(ctx, band, piece);
  }
  if (!cut) return;
  pose.arms.forEach(function (arm) { paint(ctx, sleeve(arm, cut[0], cut[1] * n, cut[2] * n, cut[3]), piece); });
}

/** @private Jackets and coats, open at the front. */
function draw_outer(ctx, piece, body, pose) {
  const item = piece.item;
  const b = pose.bob;
  if (item === 'cape') {
    const collar = new Path2D();
    const w = body.shoulder + 6;
    collar.moveTo(pose.sx - 9, -340 + b); collar.quadraticCurveTo(pose.sx - w, -334 + b, pose.sx - w - 1, -304 + b);
    collar.quadraticCurveTo(pose.sx - 14, -312 + b, pose.sx, -322 + b); collar.quadraticCurveTo(pose.sx + 14, -312 + b, pose.sx + w + 1, -304 + b);
    collar.quadraticCurveTo(pose.sx + w, -334 + b, pose.sx + 9, -340 + b); collar.quadraticCurveTo(pose.sx, -326 + b, pose.sx - 9, -340 + b);
    paint(ctx, collar, piece);
    return;
  }
  const cut = { blazer: [-208, 4, 0], moto: [-246, 3, 0], puffer: [-232, 8, 0], coat: [-112, 4, 15] }[item];
  if (pose.back) {
    paint(ctx, bodice(body, pose, 'high', Math.min(cut[0], -206), cut[1]), piece);
    if (item === 'coat') { const s = skirt(body, pose, -266, cut[0], body.hip + 20); paint(ctx, s.path, piece, s.folds); }
  } else {
    [-1, 1].forEach(function (side) {
      const y1 = Math.min(cut[0], -206);
      const edge = side_points(body, pose, side, -334, y1, cut[1]);
      const panel = new Path2D();
      curve(panel, edge, true);
      const hem = pose.hx * 0.6;
      if (item === 'coat') {
        panel.quadraticCurveTo(hem + side * (body.hip + 12), -180, hem + side * (body.hip + cut[2]) + pose.swing, cut[0]);
        panel.lineTo(hem + side * 15 + pose.swing, cut[0] + 2);
      } else panel.lineTo(hem + side * 9, y1 + b + 3);
      panel.quadraticCurveTo(torso_center(pose, -262) + side * 5, -262 + b, pose.sx + side * 7, -316 + b);
      panel.lineTo(pose.sx + side * 8, -336 + b); panel.closePath();
      const folds = [];
      if (item === 'puffer') for (let y = -314; y < -232; y += 17) folds.push([pose.sx + side * 2, y + b, pose.sx + side * 44, y + b - 3]);
      paint(ctx, panel, piece, folds);
      // Lapel
      if (item !== 'puffer') {
        const lapel = new Path2D();
        lapel.moveTo(pose.sx + side * 8, -337 + b); lapel.lineTo(pose.sx + side * 18, -318 + b); lapel.lineTo(pose.sx + side * 13, -313 + b); lapel.lineTo(pose.sx + side * 5.5, -276 + b); lapel.closePath();
        paint(ctx, lapel, piece);
      }
      if (item === 'moto') {
        ctx.strokeStyle = '#d8dbe4'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(pose.sx + side * 6, -274 + b); ctx.lineTo(hem + side * 8, -248 + b); ctx.moveTo(pose.sx + side * 14, -278 + b); ctx.lineTo(pose.sx + side * 20, -266 + b); ctx.stroke();
      }
    });
  }
}

/** @private Sleeves of the jacket, drawn after its body. */
function draw_outer_sleeves(ctx, piece, body, pose) {
  const w = { blazer: 9, moto: 9, puffer: 13, coat: 10 }[piece.item];
  if (!w) return;
  pose.arms.forEach(function (arm) {
    paint(ctx, sleeve(arm, 0.95, w * body.arm, (w - 1.5) * body.arm, piece.item === 'puffer' ? 2 : 0), piece);
    if (piece.item === 'puffer') {
      ctx.strokeStyle = 'rgba(50,10,50,.2)'; ctx.lineWidth = 1.5;
      [0.25, 0.45, 0.65, 0.82].forEach(function (t) { const p = along(arm, t); ctx.beginPath(); ctx.moveTo(p.x - 12, p.y); ctx.lineTo(p.x + 12, p.y); ctx.stroke(); });
    }
  });
}

/** @private Necklaces and scarves. */
function draw_neckwear(ctx, piece, pose) {
  const color = COLORS[piece.color];
  const x = pose.sx;
  const b = pose.bob;
  if (piece.item === 'pearls') {
    for (let i = 0; i <= 12; i++) {
      const a = Math.PI * i / 12;
      ctx.fillStyle = color; ctx.strokeStyle = 'rgba(60,20,60,.35)'; ctx.lineWidth = 0.6;
      ctx.beginPath(); ctx.arc(x - Math.cos(a) * 12, -333 + b + Math.sin(a) * 15, 2.3, 0, TAU); ctx.fill(); ctx.stroke();
    }
  }
  if (piece.item === 'pendant') {
    ctx.strokeStyle = color; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x - 10, -334 + b); ctx.lineTo(x, -300 + b); ctx.lineTo(x + 10, -334 + b); ctx.stroke();
    ctx.fillStyle = color; ctx.strokeStyle = shade(color, -0.4); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(x, -296 + b, 6, 0, TAU); ctx.fill(); ctx.stroke();
  }
  if (piece.item === 'choker') { ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x - 5.4, -344 + b); ctx.quadraticCurveTo(x, -340 + b, x + 5.4, -344 + b); ctx.stroke(); }
  if (piece.item === 'scarf') {
    paint(ctx, ribbon([{ x: x + 6, y: -330 + b, w: 6 }, { x: x + 11, y: -300 + b, w: 6.5 }, { x: x + 12 + pose.swing, y: -262 + b, w: 7 }]), piece);
    const wrap = new Path2D(); wrap.ellipse(x, -334 + b, 17, 9, 0, 0, TAU);
    paint(ctx, wrap, piece);
  }
}

/** @private Bag, held in the left hand. */
function draw_bag(ctx, piece, pose) {
  const hand = pose.arms[0][2];
  const x = hand.x - 1;
  const y = hand.y + 6;
  const path = new Path2D();
  if (piece.item === 'clutch') path.roundRect(x - 17, y - 3, 32, 18, 4);
  else {
    ctx.strokeStyle = shade(COLORS[piece.color], -0.3); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x, y + 10, 9, 15, 0, Math.PI, TAU); ctx.stroke();
    if (piece.item === 'tote') { path.moveTo(x - 17, y + 12); path.lineTo(x + 17, y + 12); path.lineTo(x + 14, y + 48); path.lineTo(x - 14, y + 48); path.closePath(); }
    if (piece.item === 'round') path.arc(x, y + 25, 15, 0, TAU);
  }
  paint(ctx, path, piece);
  ctx.fillStyle = COLORS[piece.color_2];
  ctx.beginPath(); ctx.arc(x, piece.item === 'clutch' ? y + 3 : y + 15, 2.6, 0, TAU); ctx.fill();
}

/* ---------- The whole model ---------- */

/** Draw a look standing at (0, 0). Move and scale the context first. */
function draw_model(ctx, look, pose) {
  const model = MODELS[look.model];
  const body = model.body;
  const skin = model.skin;
  const worn = function (slot) { return look[slot].item !== 'none'; };
  const dressed = worn('dress');
  const upper = dressed ? look.dress : look.top;
  const lower = look.bottom.item;
  const head_y = -377.5 + pose.bob;

  ctx.save();
  ctx.scale(body.tall, body.tall);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Behind the body
  if (!pose.back) { ctx.save(); ctx.translate(pose.sx, head_y); hair_back(ctx, look, pose); ctx.restore(); }
  if (look.outer.item === 'cape' && !pose.back) draw_cape(ctx, look.outer, body, pose);

  // Legs, shoes and whatever covers them
  pose.legs.forEach(function (leg) { fill_shape(ctx, leg_shape(leg, 1.03, 11.6 * body.leg, 6.6 * body.leg, 3.9 * body.leg, 6.7 * body.leg), skin); });
  // Torso
  const torso = new Path2D();
  curve(torso, side_points(body, pose, -1, -336, -208, 0), true);
  curve(torso, side_points(body, pose, 1, -336, -208, 0).reverse(), false);
  torso.closePath();
  const neck = new Path2D();
  neck.moveTo(pose.sx - 5.4, -362 + pose.bob); neck.quadraticCurveTo(pose.sx - 5, -342 + pose.bob, pose.sx - 11, -331 + pose.bob); neck.lineTo(pose.sx + 11, -331 + pose.bob); neck.quadraticCurveTo(pose.sx + 5, -342 + pose.bob, pose.sx + 5.4, -362 + pose.bob); neck.closePath();
  fill_shape(ctx, torso, skin);
  ctx.fillStyle = skin; ctx.fill(neck);
  ctx.save(); ctx.clip(neck);
  soft_spot(ctx, pose.sx, -353 + pose.bob, 12, 9, '#5a1030', 0.4);
  ctx.restore();
  if (!pose.back) {
    // Collarbones
    ctx.strokeStyle = shade(skin, -0.24); ctx.lineWidth = 0.9;
    [-1, 1].forEach(function (side) { ctx.beginPath(); ctx.moveTo(pose.sx + side * 3, -325 + pose.bob); ctx.quadraticCurveTo(pose.sx + side * 9, -328 + pose.bob, pose.sx + side * 16, -325 + pose.bob); ctx.stroke(); });
  }

  const trousers = !dressed && (lower === 'skinny' || lower === 'wide' || lower === 'shorts');
  if (trousers && lower === 'skinny') draw_trousers(ctx, look.bottom, body, pose, lower);
  draw_shoes(ctx, look.shoes, pose.legs, body, skin);

  // Every model wears a plain bodysuit, so an empty slot is never a problem.
  if (!dressed && (!worn('top') || !worn('bottom'))) {
    paint(ctx, bodice(body, pose, 'straps', -208, 0.4), { color: 'cream', color_2: 'white', fabric: 'solid' });
  }

  if (dressed) draw_dress(ctx, look.dress, body, pose);
  else {
    if (worn('top')) draw_top(ctx, look.top, body, pose);
    if (trousers && lower !== 'skinny') draw_trousers(ctx, look.bottom, body, pose, lower);
    else if (trousers) draw_belt(ctx, body, pose, shade(COLORS[look.bottom.color], -0.35));
    else if (worn('bottom')) draw_skirt(ctx, look.bottom, body, pose, lower);
  }

  // Arms, sleeves, then jacket over the lot
  pose.arms.forEach(function (arm) {
    const n = body.arm;
    fill_shape(ctx, ribbon([{ x: arm[0].x, y: arm[0].y - 5, w: 2.4 * n }, { x: arm[0].x, y: arm[0].y, w: 5.8 * n }, Object.assign(along(arm, 0.25), { w: 5.8 * n }), { x: arm[1].x, y: arm[1].y, w: 4.7 * n }, Object.assign(along(arm, 0.75), { w: 4.4 * n }), { x: arm[2].x, y: arm[2].y, w: 3.3 * n }]), skin);
  });
  // Blend the shoulder into the arm so there is no seam on bare skin
  if (['none', 'cami', 'bardot', 'slip', 'column', 'ball', 'tiered'].includes(upper.item)) {
    ctx.fillStyle = skin;
    pose.arms.forEach(function (arm) { ctx.beginPath(); ctx.arc(arm[0].x, arm[0].y + 0.5, 4.6 * body.arm, 0, TAU); ctx.fill(); });
  }
  if (upper.item !== 'none') draw_sleeves(ctx, upper, body, pose);
  if (look.neck.item !== 'none' && !pose.back && look.neck.item !== 'scarf') draw_neckwear(ctx, look.neck, pose);
  if (worn('outer') && look.outer.item !== 'cape') { draw_outer(ctx, look.outer, body, pose); draw_outer_sleeves(ctx, look.outer, body, pose); }
  if (worn('bag')) draw_bag(ctx, look.bag, pose);
  pose.arms.forEach(function (arm) {
    const h = arm[2];
    const e = arm[1];
    const hand = new Path2D();
    hand.ellipse(h.x + (h.x - e.x) * 0.1, h.y + (h.y - e.y) * 0.1, 3.5 * Math.sqrt(body.arm), 7.8, Math.atan2(h.y - e.y, h.x - e.x) - Math.PI / 2, 0, TAU);
    fill_shape(ctx, hand, skin);
  });
  if (look.outer.item === 'cape') { if (pose.back) draw_cape(ctx, look.outer, body, pose); draw_outer(ctx, look.outer, body, pose); }
  if (look.neck.item === 'scarf') draw_neckwear(ctx, look.neck, pose);

  // Head
  ctx.save();
  ctx.translate(pose.sx, head_y);
  ctx.rotate(pose.tilt);
  fill_shape(ctx, face_path(model), skin);
  if (!pose.back) draw_face(ctx, model, look, pose);
  if (worn('glasses') && !pose.back) draw_glasses(ctx, look.glasses);
  hair_front(ctx, look, pose);
  if (worn('hat')) { ctx.translate(0, -3); draw_hat(ctx, look.hat, pose); }
  ctx.restore();
  ctx.restore();
}

/** @private The long fall of a cape. */
function draw_cape(ctx, piece, body, pose) {
  const w = body.shoulder + 6;
  const s = pose.swing * 2;
  const path = new Path2D();
  path.moveTo(pose.sx - w, -318 + pose.bob);
  path.bezierCurveTo(-w - 10, -290, -w - 18 + s, -150, -w - 28 + s, -52);
  path.quadraticCurveTo(s, -36, w + 28 + s, -52);
  path.bezierCurveTo(w + 18 + s, -150, w + 10, -290, pose.sx + w, -318 + pose.bob);
  path.closePath();
  const folds = [];
  for (let i = -3; i <= 3; i++) folds.push([i * 8, -358, i * 15 + s, -46]);
  paint(ctx, path, piece, folds);
}
