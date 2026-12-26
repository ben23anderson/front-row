/*
 * Front Row: runs the live show and takes the lookbook photos.
 * Everything is timed in beats, so the models always step in time with the music.
 */

const WALK_BEATS = 12;
const POSE_BEATS = 8;
const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

/** Plan when each model walks, and when the finale starts. */
function plan_show(design) {
  const n = design.looks.length;
  const trip = WALK_BEATS * 2 + POSE_BEATS;
  const gap = { solo: trip + 1, passing: WALK_BEATS + POSE_BEATS + 1, group: 2 }[design.formation];
  const walkers = design.looks.map(function (look, i) {
    const start = 8 + i * gap;
    const group = design.formation === 'group';
    // In a group, everyone holds their pose until the last model has arrived and posed.
    const turn = group ? 8 + (n - 1) * gap + WALK_BEATS + POSE_BEATS : start + WALK_BEATS + POSE_BEATS;
    return { look: look, start: start, arrive: start + WALK_BEATS, turn: turn, gone: turn + WALK_BEATS, x: group ? (i - (n - 1) / 2) * (1.1 / (n - 1)) : 0, front: group ? 1.12 + (i % 2) * 0.22 : 1.1 };
  });
  const finale = walkers[n - 1].gone + 1;
  return { walkers: walkers, finale: finale, line: finale + WALK_BEATS, end: finale + WALK_BEATS + 14 };
}

/** @private Where each model stands in the final line-up: [x, d]. */
function finale_spots(n) {
  if (n === 3) return [[-0.68, 1.16], [0, 1.06], [0.68, 1.16]];
  if (n === 4) return [[-0.7, 1.12], [-0.28, 1.42], [0.28, 1.42], [0.7, 1.12]];
  return [[-0.7, 1.12], [-0.36, 1.46], [0, 1.08], [0.36, 1.46], [0.7, 1.12]];
}

/** @private A walking model on the runway. */
function walking(look, beat, x, d, back, time) {
  return { look: look, x: x, d: d, pose: make_pose(MODELS[look.model].body, { phase: beat / 2, walk: look.walk, back: back, time: time }) };
}

/** @private A posing model, including the twirl and the turn to leave. */
function posing(look, t, left, x, d, time) {
  let angle = 0;
  if (look.pose === 'twirl' && t > 0.8 && t < 4.8) angle = ease((t - 0.8) / 4) * TAU * 2;
  if (left < 0.8) angle = (1 - left / 0.8) * Math.PI;
  const turn = Math.cos(angle);
  const pose = make_pose(MODELS[look.model].body, { pose: look.pose, pose_t: t, pose_out: ease(left), back: turn < 0, time: time });
  if (look.pose === 'twirl') pose.swing += Math.sin(angle) * 9;
  return { look: look, x: x, d: d, pose: pose, flip: Math.max(0.14, Math.abs(turn)) };
}

/** What is happening on the runway at a given beat. */
function show_at(design, plan, beat, time) {
  const state = { models: [], time: time, beat: Math.max(0, beat), house: ease((beat - 2) / 4), cheer: 0.1, flashes: false, confetti: false, focus: null, caption: '' };
  plan.walkers.forEach(function (w, i) {
    if (beat < w.start || beat >= w.gone) return;
    const lane = design.formation === 'passing' ? 0.34 : 0;
    if (beat < w.arrive) {
      const k = (beat - w.start) / WALK_BEATS;
      state.models.push(walking(w.look, beat, w.x - lane * Math.sin(k * Math.PI), lerp(3, w.front, k), false, time));
      if (k > 0.12) state.caption = (i + 1) + '. ' + MODELS[w.look.model].name;
    } else if (beat < w.turn) {
      const t = beat - w.arrive;
      state.models.push(posing(w.look, t, w.turn - beat, w.x, w.front, time));
      state.cheer = Math.max(state.cheer, 0.75);
      state.flashes = !calm.matches;
      state.caption = (i + 1) + '. ' + MODELS[w.look.model].name;
      if (design.formation !== 'group') state.focus = { x: w.x, d: w.front, amount: Math.min(ease(t / 1.5), ease((w.turn - beat) / 1.2)), close: Math.min(ease((t - 2) / 0.9), ease((5.6 - t) / 0.9)), tall: MODELS[w.look.model].body.tall };
    } else {
      const k = (beat - w.turn) / WALK_BEATS;
      state.models.push(walking(w.look, beat, w.x + lane * Math.sin(k * Math.PI), lerp(w.front, 3, k), true, time));
    }
  });
  if (beat >= plan.finale) {
    const spots = finale_spots(design.looks.length);
    design.looks.forEach(function (look, i) {
      const delay = Math.abs(i - (design.looks.length - 1) / 2);
      const k = clamp((beat - plan.finale - delay) / (WALK_BEATS - 2), 0, 1);
      if (beat < plan.finale + delay) return;
      if (k < 1) state.models.push(walking(look, beat, spots[i][0] * ease(k * 1.2), lerp(3, spots[i][1], k), false, time));
      else state.models.push(posing(look, beat - plan.finale - delay - WALK_BEATS + 2, 9, spots[i][0], spots[i][1], time));
    });
    state.caption = '';
    state.cheer = 1;
    state.confetti = beat > plan.line - 2;
    state.flashes = !calm.matches;
    state.house = 1 - ease((beat - plan.end + 3) / 3);
  }
  return state;
}

/** Draw one moment of the show. The camera moves in for each pose, then closer still for the hair and makeup. */
function draw_show(ctx, w, h, design, state) {
  ctx.save();
  if (state.focus && !calm.matches) {
    const zoom = 1 + state.focus.amount * 0.2 + state.focus.close * 1.7;
    const p = project(stage_view(w, h), state.focus.x, state.focus.d);
    const y = p.y - lerp(300, 418 * state.focus.tall, state.focus.close) * p.scale;
    ctx.translate(p.x, lerp(y, h * 0.46, state.focus.close)); ctx.scale(zoom, zoom); ctx.translate(-p.x, -y);
  }
  draw_scene(ctx, w, h, design, state);
  ctx.restore();
}

/** Take one lookbook photo. */
function take_photo(design, look, w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const view = stage_view(w, h);
  const p = project(view, 0, 1.12);
  const zoom = 1.24;
  ctx.translate(w / 2, h / 2 + h * 0.02);
  ctx.scale(zoom, zoom);
  ctx.translate(-p.x, -(p.y - 232 * p.scale));
  const pose = make_pose(MODELS[look.model].body, { pose: look.pose, pose_t: 3.2, time: 1 });
  draw_scene(ctx, w, h, design, { models: [{ look: look, x: 0, d: 1.12, pose: pose }], time: 2.4, beat: 1, empty: true });
  // A close-up of the hair and makeup in the corner
  const r = w * 0.17;
  ctx.setTransform(1, 0, 0, 1, w - r - 16, h - r - 16);
  ctx.fillStyle = '#ffd3e6';
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
  ctx.save();
  ctx.clip();
  const size = r * 2 / 86;
  ctx.scale(size, size); ctx.translate(0, 424 * MODELS[look.model].body.tall);
  draw_model(ctx, look, make_pose(MODELS[look.model].body, { time: 1 }));
  ctx.restore();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();
  return canvas;
}

/** Put every photo and a cover on one page. Returns an image address. */
function make_lookbook(design, theme, stars) {
  const w = 540;
  const h = 720;
  const n = design.looks.length;
  const wide = n === 4;
  const page = document.createElement('canvas');
  page.width = w * 2;
  page.height = wide ? h * 2 + 360 : h * Math.ceil((n + 1) / 2);
  const ctx = page.getContext('2d');
  const cover_w = wide ? w * 2 : w;
  const cover_h = wide ? 360 : h;

  ctx.fillStyle = '#e8178a';
  ctx.fillRect(0, 0, cover_w, cover_h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = '104px Yesteryear, cursive';
  ctx.fillText('Front Row', cover_w / 2, cover_h * 0.4);
  ctx.font = '600 44px Figtree, sans-serif';
  ctx.fillText(theme.name, cover_w / 2, cover_h * 0.4 + 84);
  ctx.fillStyle = '#ffe28a';
  for (let i = 0; i < stars; i++) { star_path(ctx, cover_w / 2 + (i - (stars - 1) / 2) * 58, cover_h * 0.4 + 144, 24); ctx.fill(); }

  design.looks.forEach(function (look, i) {
    const cell = wide ? i : i + 1;
    ctx.drawImage(take_photo(design, look, w, h), (cell % 2) * w, (wide ? 360 : 0) + Math.floor(cell / 2) * h);
  });
  return page.toDataURL('image/jpeg', 0.88);
}
