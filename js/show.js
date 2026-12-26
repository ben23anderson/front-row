/*
 * Front Row: runs the live show and takes the lookbook photos.
 * Everything is timed in beats, so the models always step in time with the music.
 */

const OPENING_BEATS = 8;
const WALK_BEATS = 16;
const CLOSE_BEATS = 7;
const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

/** @private Where each model ends up when everyone walks together: [x, d]. */
function side_by_side(n) {
  if (n === 1) return [[0, 1.08]];
  if (n === 2) return [[-0.46, 1.3], [0.46, 1.3]];
  if (n === 3) return [[-0.8, 1.6], [0, 1.32], [0.8, 1.6]];
  if (n === 4) return [[-1.05, 1.95], [-0.38, 1.5], [0.38, 1.5], [1.05, 1.95]];
  return [[-1.4, 2.05], [-0.74, 1.75], [0, 1.4], [0.74, 1.75], [1.4, 2.05]];
}

/** Plan when each model walks, when the camera moves in on her, and when the finale starts. */
function plan_show(design) {
  const n = design.looks.length;
  const group = design.formation === 'group';
  const gap = { solo: WALK_BEATS + CLOSE_BEATS + 1, line: CLOSE_BEATS + 3, group: 0 }[design.formation];
  const spots = side_by_side(n);
  const walkers = design.looks.map(function (look, i) {
    const start = OPENING_BEATS + i * gap;
    const arrive = start + WALK_BEATS;
    const close = group ? arrive + i * CLOSE_BEATS : arrive;
    return { look: look, start: start, arrive: arrive, close: close, gone: close + CLOSE_BEATS, x: group ? spots[i][0] : 0, front: group ? spots[i][1] : 1.06 };
  });
  const finale = walkers[n - 1].gone;
  return { walkers: walkers, finale: finale, end: finale + WALK_BEATS + 4 };
}

/** What is happening on the runway at a given beat. */
function show_at(design, plan, beat, time) {
  const state = { models: [], time: time, beat: Math.max(0, beat), house: ease((beat - 2) / 4), cheer: 0.1, flashes: false, confetti: false, close: null, caption: '' };
  const n = walk_frame(Math.max(0, beat));
  plan.walkers.forEach(function (w, i) {
    if (beat < w.start || beat >= w.gone) return;
    if (beat >= w.close) {
      state.close = { look: w.look, t: (beat - w.close) / CLOSE_BEATS };
      state.cheer = 0.75;
      state.flashes = !calm.matches;
      state.caption = MODELS[w.look.model].name;
    }
    const k = clamp((beat - w.start) / WALK_BEATS, 0, 1);
    state.models.push({ look: w.look, n: n, x: w.x * ease(k * 1.4), d: lerp(3.1, w.front, k) });
    if (design.formation === 'solo' && k > 0.1) state.caption = MODELS[w.look.model].name;
  });
  if (beat >= plan.finale) {
    const spots = side_by_side(design.looks.length);
    const k = clamp((beat - plan.finale) / (plan.end - plan.finale), 0, 1);
    design.looks.forEach(function (look, i) { state.models.push({ look: look, n: n, x: spots[i][0] * ease(k * 1.8), d: lerp(3.1, spots[i][1], k) }); });
    state.cheer = 1;
    state.confetti = k > 0.3;
    state.flashes = !calm.matches;
    state.house = 1 - ease((beat - plan.end + 3) / 3);
  }
  return state;
}

/** Draw one moment of the show: the runway, or a close-up when a model reaches the front. */
function draw_show(ctx, w, h, design, state) {
  if (!state.close) { draw_scene(ctx, w, h, design, state); return; }
  ctx.save();
  ctx.translate(w / 2, h * 0.4); ctx.scale(2.1, 2.1); ctx.translate(-w / 2, -h * 0.4);
  draw_scene(ctx, w, h, design, Object.assign({}, state, { models: [] }));
  ctx.restore();
  const picture = look_close(state.close.look);
  if (!picture) return;
  const push = calm.matches ? 1 : 1 + state.close.t * 0.05;
  const scale = Math.max(h * 0.9 / CLOSE.h, Math.min(w / 600, h / CLOSE.h)) * push;
  ctx.drawImage(picture, w / 2 - CLOSE.w * scale / 2, Math.max(0, h - CLOSE.h * scale), CLOSE.w * scale, CLOSE.h * scale);
  draw_effect(ctx, stage_view(w, h), design.effect, state.time);
}

/** @private Take one lookbook photo, with the close-up in the corner. */
function take_photo(design, look, w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.translate(w / 2, h * 0.52); ctx.scale(1.12, 1.12); ctx.translate(-w / 2, -h * 0.52);
  draw_scene(ctx, w, h, design, { models: [{ look: look, n: 7, x: 0, d: 1.1 }], time: 2.4, beat: 1, empty: true });
  const r = w * 0.17;
  ctx.setTransform(1, 0, 0, 1, w - r - 16, h - r - 16);
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU);
  ctx.fillStyle = '#ffd3e6';
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.drawImage(look_close(look), 140, 20, 440, 440, -r, -r, r * 2, r * 2);
  ctx.restore();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; ctx.stroke();
  return canvas;
}

/** Put every photo and a cover on one page. Returns an image address. */
function make_lookbook(design, theme, stars) {
  const w = 540;
  const h = 720;
  const n = design.looks.length;
  // An even number of looks sits under a wide cover. An odd number sits beside a tall one.
  const wide = n % 2 === 0;
  const page = document.createElement('canvas');
  page.width = w * 2;
  page.height = wide ? h * n / 2 + 360 : h * (n + 1) / 2;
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
