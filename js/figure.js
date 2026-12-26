/*
 * Front Row: draws a model wearing a look.
 * One figure is used everywhere: thumbnails, the studio mirror and the live show.
 * The figure is about 400 units tall, stands on y = 0 and is centered on x = 0.
 */

const TAU = Math.PI * 2;
const pattern_cache = {};

/* ---------- Helpers ---------- */

/** @private Lighten (positive) or darken (negative) a hex color. */
function shade(hex, amount) {
  const target = amount > 0 ? 255 : 0;
  const mix = Math.abs(amount);
  const parts = [1, 3, 5].map(function (i) {
    const value = parseInt(hex.slice(i, i + 2), 16);
    return Math.round(value + (target - value) * mix);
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
  ctx.fillRect(-160, -430, 320, 440);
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
  const bob = walking ? -Math.abs(Math.cos(o.phase * TAU)) * walk.bob : Math.sin(time * 1.8) * 0.8;
  const hx = walking ? wave * walk.sway : 5;
  const sx = walking ? -hx * 0.35 : -1;
  const sh = body.shoulder;
  const pose = { hx: hx, sx: sx, bob: bob, tilt: walking ? -hx * 0.006 : 0.03, legs: [], arms: [], blink: time % 3.7 < 0.12, time: time, back: !!o.back, swing: walking ? -wave * 4 : Math.sin(time * 1.3) * 1.2 };

  [-1, 1].forEach(function (side) {
    // Legs: the lifted foot goes up and back, which from the front reads as a shorter shin.
    const lift = walking ? Math.max(0, Math.sin((o.phase + (side > 0 ? 0.5 : 0)) * TAU)) * walk.lift : 0;
    const rest = side < 0 ? { knee: -13, ankle: -17 } : { knee: 13, ankle: 9 };
    pose.legs.push([
      { x: hx + side * body.hip * 0.5, y: -218 + bob },
      { x: walking ? hx * 0.6 + side * (body.hip * 0.4 + 1) : rest.knee, y: -118 + bob * 0.5 - lift * 0.25 },
      { x: walking ? side * (walk.cross + body.leg * 2) : rest.ankle, y: -17 - lift }
    ]);

    // Arms swing opposite to the legs.
    const forward = walking ? Math.max(0, -Math.sin((o.phase + (side > 0 ? 0.5 : 0)) * TAU)) * walk.swing : 0;
    let elbow = { x: side * (sh + 9), y: -272 - forward * 0.2 };
    let hand = { x: side * (sh + 9 - forward * 0.7), y: -221 - forward };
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
        to = side > 0 ? { elbow: { x: sh + 14, y: -292 + out * -8 }, hand: { x: lerp(7, 56, out), y: lerp(-347, -330, out) } } : on_hip;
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
  const cx = lerp(pose.hx, 0, clamp((y1 + 220) / 200, 0, 1)) + pose.swing * clamp((y1 + 230) / 90, 0, 1.6);
  const left = side_points(body, pose, -1, y0, -240, 1.5);
  const right = side_points(body, pose, 1, y0, -240, 1.5).reverse();
  curve(path, left, true);
  path.quadraticCurveTo(cx - hem * 0.86, lerp(-240, y1, 0.35), cx - hem, y1);
  const waves = wavy || 1;
  for (let i = 0; i < waves; i++) {
    const x0 = cx - hem + i / waves * hem * 2;
    const x1 = cx - hem + (i + 1) / waves * hem * 2;
    path.quadraticCurveTo((x0 + x1) / 2, y1 + (wavy ? 7 : hem * 0.16), x1, y1);
  }
  path.quadraticCurveTo(cx + hem * 0.86, lerp(-240, y1, 0.35), right[0].x, right[0].y);
  curve(path, right, false);
  path.closePath();
  const folds = [];
  for (let i = -2; i <= 2; i++) folds.push([pose.hx + i * body.waist * 0.35, -244, cx + i * hem * 0.36, y1 + 4]);
  return { path: path, folds: folds, cx: cx };
}

/** @private One trouser leg or stocking. */
function leg_shape(leg, y_end, top, knee, end) {
  const hip = leg[0];
  const points = [{ x: hip.x, y: hip.y - 6, w: top }, { x: lerp(hip.x, leg[1].x, 0.5), y: lerp(hip.y, leg[1].y, 0.5), w: lerp(top, knee, 0.55) }];
  if (y_end <= 0.5) {
    const p = along(leg, y_end); p.w = end; points[1] = p;
    return ribbon(points);
  }
  points.push({ x: leg[1].x, y: leg[1].y, w: knee });
  const mid = along(leg, 0.5 + (y_end - 0.5) / 2); mid.w = lerp(knee, end, 0.5); points.push(mid);
  const last = along(leg, y_end); last.w = end; points.push(last);
  return ribbon(points);
}

/* ---------- Head ---------- */

/** @private Hair that hangs behind the shoulders (or over the back when seen from behind). */
function hair_back(ctx, style, color, pose) {
  const s = pose.swing * 0.8;
  const path = new Path2D();
  const drop = { long: 74, waves: 66, bob: 24 }[style];
  if (drop) {
    const wide = style === 'waves' ? 33 : style === 'bob' ? 27 : 26;
    path.moveTo(-20, -14);
    path.bezierCurveTo(-wide - 4, 4, -wide - (style === 'waves' ? 8 : 0), drop * 0.5, -wide + 4 + s, drop);
    path.quadraticCurveTo(s, drop + (style === 'bob' ? 2 : 12), wide - 4 + s, drop);
    path.bezierCurveTo(wide + (style === 'waves' ? 8 : 0), drop * 0.5, wide + 4, 4, 20, -14);
    path.closePath();
  }
  if (style === 'afro') path.ellipse(0, -10, 42, 39, 0, 0, TAU);
  if (style === 'pony') {
    path.moveTo(4, -28);
    path.bezierCurveTo(44, -34, 34 + s, 26, 36 + s * 2, 62);
    path.bezierCurveTo(22 + s, 46, 26, 0, 8, -18);
    path.closePath();
  }
  if (style === 'bun') path.arc(0, -36, 13, 0, TAU);
  if (style === 'buns') { path.arc(-19, -28, 11, 0, TAU); path.moveTo(30, -28); path.arc(19, -28, 11, 0, TAU); }
  fill_shape(ctx, path, color);
  if (style === 'locs') {
    for (let i = -4; i <= 4; i++) {
      fill_shape(ctx, ribbon([{ x: i * 5, y: -16, w: 3.4 }, { x: i * 6.6, y: 16, w: 3.4 }, { x: i * 6.8 + s, y: 48 - Math.abs(i) * 2, w: 2.6 }]), color);
    }
  }
}

/** @private Hair on top of the head and around the face. */
function hair_front(ctx, style, color, pose) {
  const path = new Path2D();
  if (pose.back) {
    path.ellipse(0, -5, 22, 27, 0, 0, TAU);
    fill_shape(ctx, path, color);
    if (style !== 'crop') hair_back(ctx, style, color, pose);
  } else if (style === 'afro') {
    path.moveTo(-23, 2);
    path.bezierCurveTo(-34, -40, 34, -40, 23, 2);
    path.bezierCurveTo(20, -14, 10, -17, 0, -17);
    path.bezierCurveTo(-10, -17, -20, -14, -23, 2);
    ctx.fillStyle = color; ctx.fill(path);
  } else {
    const low = { crop: -4, bun: -1, buns: -1, pony: -1, locs: 2 }[style] || 14;
    const fringe = style === 'bob' ? -5 : -14;
    path.moveTo(-21, low);
    path.bezierCurveTo(-27, -42, 27, -42, 21, low);
    path.bezierCurveTo(20, -6, 17, -12, 9, -20);
    path.bezierCurveTo(4, fringe, -12, fringe + 2, -17, style === 'bob' ? -3 : -6);
    path.bezierCurveTo(-19, 0, -19, low - 4, -21, low);
    path.closePath();
    fill_shape(ctx, path, color);
    // A few strands so the hair catches the light.
    ctx.strokeStyle = 'rgba(255,255,255,.22)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-14, -20); ctx.quadraticCurveTo(-4, -32, 9, -27);
    ctx.moveTo(-9, -19); ctx.quadraticCurveTo(-1, -27, 9, -23);
    ctx.stroke();
  }
  if (style === 'braids') {
    [-1, 1].forEach(function (side) {
      for (let i = 0; i < 9; i++) {
        const bead = new Path2D();
        bead.ellipse(side * (21 + Math.min(i, 3) * 1.4) + pose.swing * i * 0.1, 8 + i * 8.5, 5.4 - i * 0.2, 5.6, 0, 0, TAU);
        fill_shape(ctx, bead, color);
      }
    });
  }
}

/** @private Face, drawn around the head's center. */
function draw_face(ctx, model, look, pose) {
  const skin = model.skin;
  const lips = LIPS[look.lips] || shade(skin, -0.24);
  [-1, 1].forEach(function (side) {
    ctx.fillStyle = 'rgba(232,40,90,.17)';
    ctx.beginPath(); ctx.ellipse(side * 11, 8, 5, 3.4, 0, 0, TAU); ctx.fill();
    // Brow
    ctx.strokeStyle = shade(HAIR_COLORS[look.hair_color], -0.25);
    ctx.lineWidth = 1.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(side * 4.2, -7); ctx.quadraticCurveTo(side * 9, -10.4, side * 13.4, -6.6); ctx.stroke();
    // Eye
    if (!pose.blink) {
      if (look.lips !== 'natural') {
        ctx.fillStyle = lips; ctx.globalAlpha *= 0.4;
        ctx.beginPath(); ctx.ellipse(side * 8.4, -2.2, 5.4, 3.4, 0, 0, TAU); ctx.fill();
        ctx.globalAlpha /= 0.4;
      }
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.ellipse(side * 8.2, 0, 4.6, 3.3, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = model.eyes;
      ctx.beginPath(); ctx.arc(side * 8, 0, 2.8, 0, TAU); ctx.fill();
      ctx.fillStyle = '#150d12';
      ctx.beginPath(); ctx.arc(side * 8, 0, 1.4, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(side * 8 + 1, -1.2, 0.9, 0, TAU); ctx.fill();
    }
    ctx.strokeStyle = '#1d1218'; ctx.lineWidth = 1.7;
    ctx.beginPath();
    if (pose.blink) { ctx.moveTo(side * 3.8, 0); ctx.quadraticCurveTo(side * 8, 3, side * 13.4, -0.4); }
    else { ctx.moveTo(side * 3.8, -0.4); ctx.quadraticCurveTo(side * 8, -5.2, side * 13.8, -2.6); }
    ctx.stroke();
  });
  ctx.strokeStyle = shade(skin, -0.3); ctx.lineWidth = 1.1;
  ctx.beginPath(); ctx.moveTo(-2, 8.4); ctx.quadraticCurveTo(0, 9.8, 2, 8.4); ctx.stroke();
  // Smile
  ctx.fillStyle = lips;
  ctx.beginPath();
  ctx.moveTo(-6.6, 13.6); ctx.quadraticCurveTo(-2.4, 11.8, 0, 13); ctx.quadraticCurveTo(2.4, 11.8, 6.6, 13.6);
  ctx.quadraticCurveTo(0, 21, -6.6, 13.6); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.moveTo(-4.4, 14.1); ctx.quadraticCurveTo(0, 14.6, 4.4, 14.1); ctx.quadraticCurveTo(0, 17, -4.4, 14.1); ctx.fill();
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
  const shape = { skinny: [0.97, 13, 9.4, 6.4], wide: [1.12, 13.5, 11, 19], shorts: [0.24, 14, 12, 15] }[cut];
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
  const shape = { mini: [-168, 33], pleated: [-142, 47, 9], maxi: [-24, 58, 6] }[cut];
  const s = skirt(body, pose, -264, shape[0], shape[1] + n, shape[2]);
  if (cut === 'pleated') for (let i = -4; i <= 4; i++) s.folds.push([pose.hx + i * 4, -250, s.cx + i * 11, -136]);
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
    const s = skirt(body, pose, -270, -74, 32 + n);
    paint(ctx, s.path, piece, s.folds);
    paint(ctx, bodice(body, pose, 'straps', -262, 1.2), piece);
  }
  if (item === 'skater') {
    const s = skirt(body, pose, -266, -138, 60 + n, 7);
    paint(ctx, s.path, piece, s.folds);
    paint(ctx, bodice(body, pose, 'crew', -262, 1.2), piece);
  }
  if (item === 'column') {
    const s = skirt(body, pose, -270, -6, 36 + n);
    paint(ctx, s.path, piece, s.folds);
    paint(ctx, bodice(body, pose, 'none', -262, 1.2), piece);
  }
  if (item === 'ball') {
    const s = skirt(body, pose, -266, -5, 98 + n, 9);
    paint(ctx, s.path, piece, s.folds);
    // A second layer draped over the first.
    const over = skirt(body, pose, -266, -92, 74 + n, 5);
    paint(ctx, over.path, Object.assign({}, piece, { fabric: piece.fabric === 'solid' ? 'satin' : piece.fabric }), over.folds);
    paint(ctx, bodice(body, pose, 'none', -260, 1.4), piece);
  }
  if (item === 'tiered') {
    [[-72, 52, 9], [-128, 43, 8], [-184, 34, 7]].forEach(function (tier) {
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
    const collar = new Path2D(); collar.roundRect(pose.sx - 9, -348 + pose.bob, 18, 17, 4);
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
  const cut = { blazer: [-208, 4, 0], moto: [-246, 3, 0], puffer: [-232, 8, 0], coat: [-86, 5, 16] }[item];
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
        panel.quadraticCurveTo(hem + side * (body.hip + 14), -140, hem + side * (body.hip + cut[2]) + pose.swing, cut[0]);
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
  if (piece.item === 'choker') { ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x - 7, -340 + b); ctx.quadraticCurveTo(x, -336 + b, x + 7, -340 + b); ctx.stroke(); }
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
  const hair_color = HAIR_COLORS[look.hair_color];
  const worn = function (slot) { return look[slot].item !== 'none'; };
  const dressed = worn('dress');
  const upper = dressed ? look.dress : look.top;
  const lower = look.bottom.item;
  const head_y = -372 + pose.bob;

  ctx.save();
  ctx.scale(body.tall, body.tall);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Behind the body
  if (!pose.back) { ctx.save(); ctx.translate(pose.sx, head_y); hair_back(ctx, look.hair, hair_color, pose); ctx.restore(); }
  if (look.outer.item === 'cape' && !pose.back) draw_cape(ctx, look.outer, body, pose);

  // Legs, shoes and whatever covers them
  pose.legs.forEach(function (leg) { fill_shape(ctx, leg_shape(leg, 1.03, 12 * body.leg, 7.6 * body.leg, 4.4 * body.leg), skin); });
  // Torso
  const torso = new Path2D();
  curve(torso, side_points(body, pose, -1, -336, -208, 0), true);
  curve(torso, side_points(body, pose, 1, -336, -208, 0).reverse(), false);
  torso.closePath();
  const neck = new Path2D();
  neck.moveTo(pose.sx - 6.5, -352 + pose.bob); neck.lineTo(pose.sx - 7.5, -332 + pose.bob); neck.lineTo(pose.sx + 7.5, -332 + pose.bob); neck.lineTo(pose.sx + 6.5, -352 + pose.bob); neck.closePath();
  fill_shape(ctx, torso, skin);
  ctx.fillStyle = skin; ctx.fill(neck);
  ctx.fillStyle = 'rgba(60,10,30,.16)'; ctx.fillRect(pose.sx - 6.5, -347 + pose.bob, 13, 6);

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
  if (upper.item !== 'none') draw_sleeves(ctx, upper, body, pose);
  if (look.neck.item !== 'none' && !pose.back && look.neck.item !== 'scarf') draw_neckwear(ctx, look.neck, pose);
  if (worn('outer') && look.outer.item !== 'cape') { draw_outer(ctx, look.outer, body, pose); draw_outer_sleeves(ctx, look.outer, body, pose); }
  if (worn('bag')) draw_bag(ctx, look.bag, pose);
  pose.arms.forEach(function (arm) {
    const h = arm[2];
    const e = arm[1];
    const hand = new Path2D();
    hand.ellipse(h.x + (h.x - e.x) * 0.1, h.y + (h.y - e.y) * 0.1, 4.6 * Math.sqrt(body.arm), 7.4, Math.atan2(h.y - e.y, h.x - e.x) - Math.PI / 2, 0, TAU);
    fill_shape(ctx, hand, skin);
  });
  if (look.outer.item === 'cape') { if (pose.back) draw_cape(ctx, look.outer, body, pose); draw_outer(ctx, look.outer, body, pose); }
  if (look.neck.item === 'scarf') draw_neckwear(ctx, look.neck, pose);

  // Head
  ctx.save();
  ctx.translate(pose.sx, head_y);
  ctx.rotate(pose.tilt);
  const face = new Path2D();
  face.moveTo(-19.5, -6); face.bezierCurveTo(-20, -36, 20, -36, 19.5, -6); face.bezierCurveTo(19.5, 10, 10, 26, 0, 26.5); face.bezierCurveTo(-10, 26, -19.5, 10, -19.5, -6);
  fill_shape(ctx, face, skin);
  if (!pose.back) draw_face(ctx, model, look, pose);
  if (worn('glasses') && !pose.back) draw_glasses(ctx, look.glasses);
  hair_front(ctx, look.hair, hair_color, pose);
  if (worn('hat')) draw_hat(ctx, look.hat, pose);
  ctx.restore();
  ctx.restore();
}

/** @private The long fall of a cape. */
function draw_cape(ctx, piece, body, pose) {
  const w = body.shoulder + 6;
  const s = pose.swing * 2;
  const path = new Path2D();
  path.moveTo(pose.sx - w, -318 + pose.bob);
  path.bezierCurveTo(-w - 12, -240, -w - 22 + s, -120, -w - 32 + s, -46);
  path.quadraticCurveTo(s, -30, w + 32 + s, -46);
  path.bezierCurveTo(w + 22 + s, -120, w + 12, -240, pose.sx + w, -318 + pose.bob);
  path.closePath();
  const folds = [];
  for (let i = -3; i <= 3; i++) folds.push([i * 8, -310, i * 17 + s, -40]);
  paint(ctx, path, piece, folds);
}
