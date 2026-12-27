/*
 * Front Row: screens, choices and saving.
 * One loop draws whichever canvas is on screen. The panel is rebuilt from `design` after every tap.
 */

const SAVE_KEY = 'front_row_save_2';
const STEPS = { models: 'Models', clothes: 'Clothes', makeup: 'Makeup', runway: 'Runway', music: 'Music' };

const MOST_MODELS = 5; // More would make the show too long, and crowd the finale

// Where the face is in every close-up picture
const FACE = { x: 252, y: 122, w: 216, h: 226 };
const $ = function (id) { return document.getElementById(id); };

let save = { stars: {}, draft: null };
let design = null;
let theme = null;
let screen = 'home';
let step = 'models';
let current = 0;
let show = null;
let demo = null;
let muted = false;

/* ---------- Saving ---------- */

function load_save() {
  try {
    save = Object.assign(save, JSON.parse(localStorage.getItem(SAVE_KEY)));
  } catch (e) { /* Private windows: play without saving. */ }
}

function write_save() {
  save.draft = screen === 'home' ? save.draft : design;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* As above. */ }
}

function find_theme(id) { return THEMES.find(function (t) { return t.id === id; }) || OPEN_THEME; }

/* ---------- Making looks ---------- */

function pick(list) { return list[Math.floor(Math.random() * list.length)]; }

/** A finished makeup look, ready to change part by part. */
function new_makeup(key) {
  const m = MAKEUP[key];
  return { look: key, lips: m.lips, shadow: m.shadow, blush: m.blush };
}

/** A model in the simple black dress she arrives in. */
function new_look(id) {
  const dresses = ['slip', 'swing', 'gown'];
  const dress = dresses[Object.keys(MODELS).indexOf(id) % dresses.length];
  return { model: id, dress: { item: dress, color: 'black', color_2: 'white', fabric: 'crepe' }, makeup: new_makeup('fresh') };
}

/** @private Something from a list, usually one that suits the theme. */
function pick_for(list, for_theme) {
  const keys = Object.keys(list);
  const good = keys.filter(function (k) { return fits(list[k].tags, for_theme); });
  return pick(good.length && Math.random() < 0.5 ? good : keys);
}

/** Dress someone at random, leaning toward the theme. */
function surprise_dress(look, for_theme) {
  const colors = for_theme.colors.length ? for_theme.colors : Object.keys(COLORS);
  const color = pick(Math.random() < 0.7 ? colors : Object.keys(COLORS));
  look.dress = { item: pick_for(DRESSES, for_theme), color: color, color_2: pick(colors.filter(function (c) { return c !== color; })), fabric: pick_for(FABRICS, for_theme) };
}

function surprise_makeup(look, for_theme) { look.makeup = new_makeup(pick_for(MAKEUP, for_theme)); }

/** @private Three models, different every time. */
function first_cast() {
  return Object.keys(MODELS).map(function (id) { return { id: id, at: Math.random() }; }).sort(function (a, b) { return a.at - b.at; }).slice(0, 3).map(function (m) { return new_look(m.id); });
}

function new_design(for_theme) {
  return {
    theme_id: for_theme.id, looks: first_cast(),
    backdrop: 'curtain', floor: 'white', shape: 'straight', light: 'white', effect: 'none',
    music: { track: 'pop', tempo: 'normal', layers: { beat: true, bass: true, keys: true, tune: true } }, formation: 'solo'
  };
}

/** A full random show, for the home screen. */
function random_show() {
  const for_theme = pick(THEMES);
  const d = new_design(for_theme);
  d.looks.forEach(function (look) { surprise_dress(look, for_theme); surprise_makeup(look, for_theme); });
  ['backdrop', 'floor', 'effect'].forEach(function (key) {
    const list = { backdrop: BACKDROPS, floor: FLOORS, effect: EFFECTS }[key];
    d[key] = pick(Object.keys(list).filter(function (k) { return fits(list[k].tags, for_theme); }));
  });
  d.shape = pick(Object.keys(SHAPES));
  d.light = pick(Object.keys(LIGHTS));
  d.formation = 'line';
  return d;
}

/* ---------- Moving between screens ---------- */

function go(name) {
  if (name !== 'studio' && name !== 'show') { stop_music(); }
  screen = name;
  document.body.dataset.screen = name;
  window.scrollTo(0, 0);
  if (name === 'home') draw_home();
  if (name === 'studio') draw_studio();
}

function open_brief(id) {
  theme = find_theme(id);
  $('brief_client').textContent = theme.id === 'open' ? 'Open studio' : theme.client + ' invites you to dress';
  $('brief_name').textContent = theme.name;
  $('brief_text').textContent = theme.brief;
  $('brief_colors').innerHTML = theme.colors.map(function (c) { return '<i style="background:' + COLORS[c] + '" title="' + c + '"></i>'; }).join('');
  $('brief_go').textContent = screen === 'studio' ? 'Back to the studio' : save.draft && save.draft.theme_id === id ? 'Carry on with this show' : 'Take the job';
  if (screen !== 'studio' && id === 'open') $('brief_go').textContent = 'Open the studio';
  $('brief').showModal();
}

function accept_brief() {
  if (screen === 'studio') { $('brief').close(); return; }
  design = save.draft && save.draft.theme_id === theme.id ? save.draft : new_design(theme);
  $('brief').close();
  step = 'models';
  current = 0;
  go('studio');
  write_save();
}

/* ---------- Home ---------- */

function stars_html(n) {
  let html = '<span class="stars" role="img" aria-label="' + n + ' out of 5 stars">';
  for (let i = 0; i < 5; i++) html += '<svg viewBox="0 0 24 24" class="' + (i < n ? 'on' : '') + '"><path d="M12 2l3 6.6 7 .8-5.2 4.8 1.5 7L12 17.6l-6.3 3.6 1.5-7L2 9.4l7-.8z"/></svg>';
  return html + '</span>';
}

function draw_home() {
  const next = THEMES.find(function (t) { return !save.stars[t.id]; });
  const total = Object.keys(save.stars).length;
  $('home_next').textContent = next ? (total ? 'Open the next invitation' : 'Open your first invitation') : 'Open the studio';
  $('home_next').dataset.brief = next ? next.id : 'open';
  $('home_list').innerHTML = THEMES.map(function (t) {
    const done = save.stars[t.id];
    const open = done || t === next;
    return '<li><button class="invite ' + (open ? '' : 'sealed') + '" data-brief="' + t.id + '" ' + (open ? '' : 'disabled') + '>' +
      '<span class="invite_name">' + (open ? t.name : 'Sealed') + '</span>' +
      '<span class="invite_note">' + (done ? stars_html(done) : open ? 'From ' + t.client : 'Finish the show before this one') + '</span></button></li>';
  }).join('') + '<li><button class="invite" data-brief="open"><span class="invite_name">Open Studio</span><span class="invite_note">No brief, no critics</span></button></li>';
}

/* ---------- Studio ---------- */

// Drops on slower devices so the show stays smooth.
let sharpness = 2;
let frame_time = 16;
let frame_last = 0;

/** @private Lower the resolution a step when frames take too long. */
function keep_smooth(now) {
  const gap = now - frame_last;
  frame_last = now;
  if (gap > 400) return;
  frame_time = lerp(frame_time, gap, 0.05);
  if (frame_time > 38 && sharpness > 1) { sharpness -= 0.25; frame_time = 20; }
}

/** Fill a canvas at the screen's real resolution. Returns its context in CSS pixels. */
function fit_canvas(canvas) {
  const ratio = Math.min(sharpness, window.devicePixelRatio || 1);
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  return ctx;
}

/** @private A row of round color buttons. */
function swatches(act, chosen, colors) {
  return '<div class="swatches">' + Object.keys(colors).map(function (key) {
    const color = colors[key];
    return '<button data-act="' + act + '" data-value="' + key + '" aria-pressed="' + (key === chosen) + '" aria-label="' + key + '" title="' + key + '" style="' + (color ? 'background:' + color : '') + '" class="' + (color ? '' : 'bare') + '"></button>';
  }).join('') + '</div>';
}

/** @private A row of word buttons. */
function chips(act, chosen, list) {
  return '<div class="chips">' + Object.keys(list).map(function (key) {
    return '<button data-act="' + act + '" data-value="' + key + '" aria-pressed="' + (key === chosen) + '">' + (list[key].name || list[key]) + '</button>';
  }).join('') + '</div>';
}

/** @private A row of picture buttons. Their canvases are filled in by draw_thumbs. */
function tiles(act, chosen, list, kind) {
  return '<div class="tiles" data-keep="' + act + '">' + Object.keys(list).map(function (key) {
    const picture = '<canvas data-thumb="' + kind + '" data-key="' + key + '"></canvas>';
    return '<button data-act="' + act + '" data-value="' + key + '" aria-pressed="' + (key === chosen) + '">' + picture + '<span>' + (list[key].name || list[key]) + '</span></button>';
  }).join('') + '</div>';
}

const panels = {
  models: function () {
    const full = design.looks.length >= MOST_MODELS;
    return '<h2>Choose your models</h2><p>' + (design.looks.length ? 'Walking: ' + design.looks.map(function (l) { return MODELS[l.model].name; }).join(', ') + '. ' : '') + (full ? 'Your cast is full. Tap someone to let her go.' : 'Tap to add or remove. Five at most.') + '</p><div class="cast">' +
      Object.keys(MODELS).map(function (id) {
        const place = design.looks.findIndex(function (l) { return l.model === id; });
        return '<button data-act="cast" data-value="' + id + '" aria-pressed="' + (place >= 0) + '"' + (full && place < 0 ? ' disabled' : '') + '><canvas data-thumb="model" data-key="' + id + '"></canvas>' +
          (place >= 0 ? '<b>' + (place + 1) + '</b>' : '') + '<span>' + MODELS[id].name + '</span><small>' + MODELS[id].note + '</small></button>';
      }).join('') + '</div><h3>How they come out</h3><div class="tracks">' + Object.keys(FORMATIONS).map(function (key) {
        return '<button data-act="formation" data-value="' + key + '" aria-pressed="' + (design.formation === key) + '"><span><strong>' + FORMATIONS[key].name + '</strong><small>' + FORMATIONS[key].note + '</small></span></button>';
      }).join('') + '</div>';
  },

  clothes: function () {
    const d = design.looks[current].dress;
    const bottom = DRESSES[d.item].bottom;
    // The second color goes on the pants or skirt, on the print, or on both
    const second = [bottom, FABRICS[d.fabric].two ? FABRICS[d.fabric].name : ''].filter(Boolean).join(' and ').replace(/ and (.)/, function (all) { return all.toLowerCase(); });
    return tiles('item', d.item, DRESSES, 'dress') + '<h3>' + (bottom ? 'Top color' : 'Color') + '</h3>' + swatches('color', d.color, COLORS) +
      '<h3>Fabric</h3>' + chips('fabric', d.fabric, FABRICS) +
      (second ? '<h3>' + second + ' color</h3>' + swatches('color_2', d.color_2, COLORS) : '');
  },

  makeup: function () {
    const m = design.looks[current].makeup;
    return tiles('makeup', m.look, MAKEUP, 'makeup') + '<h3>Lips</h3>' + swatches('lips', m.lips, LIPS) +
      '<h3>Eyeshadow</h3>' + swatches('shadow', m.shadow, SHADOWS) + '<h3>Blush</h3>' + swatches('blush', m.blush, BLUSH);
  },

  runway: function () {
    return '<h3>Backdrop</h3>' + tiles('backdrop', design.backdrop, BACKDROPS, 'backdrop') +
      '<h3>Runway shape</h3>' + chips('shape', design.shape, SHAPES) +
      '<h3>Floor</h3>' + tiles('floor', design.floor, FLOORS, 'floor') +
      '<h3>Lights</h3>' + chips('light', design.light, LIGHTS) +
      '<h3>In the air</h3>' + chips('effect', design.effect, EFFECTS);
  },

  music: function () {
    const m = design.music;
    return '<div class="tracks">' + Object.keys(TRACKS).map(function (key) {
      const t = TRACKS[key];
      const playing = band.timer && m.track === key;
      return '<button data-act="track" data-value="' + key + '" aria-pressed="' + (m.track === key) + '"><span class="' + (playing ? 'pause' : 'play') + '"></span><span><strong>' + t.name + '</strong><small>' + t.note + '</small></span></button>';
    }).join('') + '</div><h3>Speed</h3>' + chips('tempo', m.tempo, TEMPOS) + '<h3>The band</h3><div class="chips">' +
      Object.keys(LAYERS).map(function (key) { return '<button data-act="layer" data-value="' + key + '" aria-pressed="' + m.layers[key] + '">' + LAYERS[key] + '</button>'; }).join('') +
      '</div><p>No sound on your phone? Check that it is not on silent.</p>';
  }
};

/** @private Fill a small canvas with part of a picture, keeping its shape. */
function draw_part(canvas, picture, x, y, w, h, whole) {
  const ctx = fit_canvas(canvas);
  const cw = canvas.clientWidth;
  const ch = canvas.clientHeight;
  ctx.clearRect(0, 0, cw, ch);
  if (!picture) return;
  const scale = whole ? Math.min(cw / w, ch / h) : Math.max(cw / w, ch / h);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(picture, x, y, w, h, (cw - w * scale) / 2, (ch - h * scale) / 2, w * scale, h * scale);
}

/** @private Fill in every picture button. */
function draw_thumbs() {
  document.querySelectorAll('#panel canvas').forEach(function (canvas) {
    const key = canvas.dataset.key;
    const kind = canvas.dataset.thumb;
    const look = design.looks[current];
    if (kind === 'model') draw_portrait(canvas, key);
    if (kind === 'dress') draw_part(canvas, look_thumb(Object.assign({}, look, { dress: Object.assign({}, look.dress, { item: key }) })), 0, 0, THUMB.w, THUMB.h, true);
    if (kind === 'makeup') draw_face(canvas, look, new_makeup(key));
    if (kind === 'backdrop') { const ctx = fit_canvas(canvas); draw_backdrop(ctx, key, canvas.clientWidth, canvas.clientHeight, 2, 0); }
    if (kind === 'floor') {
      const ctx = fit_canvas(canvas);
      const h = canvas.clientHeight;
      const view = stage_view(canvas.clientWidth, h);
      view.horizon = -h * 0.42; view.back_y = 0; view.half = canvas.clientWidth * 0.62;
      ctx.fillStyle = '#3b0f3f'; ctx.fillRect(0, 0, canvas.clientWidth, h);
      draw_floor(ctx, view, { floor: key, shape: design.shape, light: design.light }, 0, 0);
    }
  });
}

/** @private A model on the casting board: in her look if she is cast, or as she arrived. */
function draw_portrait(canvas, id) {
  const look = design.looks.find(function (l) { return l.model === id; });
  if (look) draw_part(canvas, look_close(look), 130, 10, 460, 460);
  else draw_part(canvas, look_portrait(new_look(id)), 0, 0, 260, 260);
}

/** @private A face in a makeup look, for its picture button. */
function draw_face(canvas, look, makeup) {
  const image = get_picture('head_' + look.model + '_close');
  const map = get_picture('head_' + look.model + '_close_map');
  draw_part(canvas, image && map ? dye(image, map, FACE.x, FACE.y, FACE.w, FACE.h, Object.assign({}, look, { makeup: makeup })) : null, 0, 0, FACE.w, FACE.h);
}

function draw_studio() {
  $('studio_theme').textContent = theme.name;
  const kept = {};
  document.querySelectorAll('[data-keep]').forEach(function (row) { kept[row.dataset.keep] = row.scrollLeft; });
  $('panel').innerHTML = panels[step]();
  document.querySelectorAll('[data-keep]').forEach(function (row) { row.scrollLeft = kept[row.dataset.keep] || 0; });
  $('steps').innerHTML = Object.keys(STEPS).map(function (key) {
    return '<button data-act="step" data-value="' + key + '" ' + (key === step ? 'aria-current="step"' : '') + '>' + STEPS[key] + '</button>';
  }).join('');
  const personal = step === 'clothes' || step === 'makeup';
  $('lineup').hidden = !personal;
  $('lineup').innerHTML = design.looks.map(function (look, i) {
    return '<button data-act="look" data-value="' + i + '" aria-pressed="' + (i === current) + '">' + MODELS[look.model].name + '</button>';
  }).join('');
  $('surprise').hidden = !personal;
  const keys = Object.keys(STEPS);
  const next = keys[keys.indexOf(step) + 1];
  $('next').textContent = next ? 'Next: ' + STEPS[next] : 'Start the show';
  $('next').classList.toggle('ready', !next);
  $('next').disabled = !design.looks.length;
  if (!design.looks.length) $('next').textContent = 'Pick a model';
  draw_thumbs();
}

function set_step(name) {
  step = name;
  $('panel').scrollTop = 0;
  if (name === 'music' && !band.timer && !muted) start_music(design.music);
  draw_studio();
}

const actions = {
  step: function (value) { if (design.looks.length) set_step(value); },
  look: function (value) { current = Number(value); },
  cast: function (id) {
    const place = design.looks.findIndex(function (l) { return l.model === id; });
    if (place >= 0) design.looks.splice(place, 1);
    else design.looks.push(new_look(id));
    current = 0;
  },
  item: function (value) { design.looks[current].dress.item = value; },
  color: function (value) { design.looks[current].dress.color = value; },
  color_2: function (value) { design.looks[current].dress.color_2 = value; },
  fabric: function (value) { design.looks[current].dress.fabric = value; },
  makeup: function (value) { design.looks[current].makeup = new_makeup(value); },
  lips: function (value) { design.looks[current].makeup.lips = value; },
  shadow: function (value) { design.looks[current].makeup.shadow = value; },
  blush: function (value) { design.looks[current].makeup.blush = value; },
  formation: function (value) { design.formation = value; },
  backdrop: function (value) { design.backdrop = value; },
  floor: function (value) { design.floor = value; },
  shape: function (value) { design.shape = value; },
  light: function (value) { design.light = value; },
  effect: function (value) { design.effect = value; },
  track: function (value) {
    const same = design.music.track === value && band.timer;
    design.music.track = value;
    if (same) stop_music(); else start_music(design.music);
  },
  tempo: function (value) { design.music.tempo = value; },
  layer: function (value) { design.music.layers[value] = !design.music.layers[value]; }
};

/* ---------- What the studio mirror shows ---------- */

let preview_from = performance.now();

/** @private The dressing room wall and its mirror. */
function draw_dressing_room(ctx, w, h, time) {
  const wall = ctx.createLinearGradient(0, 0, 0, h);
  wall.addColorStop(0, '#d98bb0'); wall.addColorStop(0.86, '#f2b6d0'); wall.addColorStop(0.861, '#6a2a5c'); wall.addColorStop(1, '#4a1a44');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, w, h);
  const mw = Math.min(w * 0.82, h * 0.74);
  const x = w / 2 - mw / 2;
  const top = h * 0.04;
  soft_spot(ctx, w / 2, h * 0.5, mw * 0.95, h * 0.7, '#fff0d6', 0.6);
  const frame = ctx.createLinearGradient(x, 0, x + mw, 0);
  frame.addColorStop(0, '#fff8f0'); frame.addColorStop(0.5, '#ffffff'); frame.addColorStop(1, '#e2cbd6');
  ctx.fillStyle = frame;
  ctx.beginPath(); ctx.roundRect(x, top, mw, h * 0.87, [mw * 0.3, mw * 0.3, 10, 10]); ctx.fill();
  // The mirror reflects a softly lit room
  const glass = ctx.createLinearGradient(x, 0, x + mw, h);
  glass.addColorStop(0, '#f7e6ec'); glass.addColorStop(0.45, '#e9cfdb'); glass.addColorStop(1, '#c9a7c4');
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x + 14, top + 14, mw - 28, h * 0.87 - 14, [mw * 0.27, mw * 0.27, 0, 0]); ctx.clip();
  ctx.fillStyle = glass; ctx.fillRect(0, 0, w, h);
  soft_spot(ctx, w / 2, h * 0.36, mw * 0.5, h * 0.42, '#ffffff', 0.55);
  soft_spot(ctx, w / 2, h * 0.93, mw * 0.6, h * 0.16, '#8a5a86', 0.5);
  ctx.restore();
  for (let i = 0; i < 7; i++) {
    [-1, 1].forEach(function (s) {
      const bx = w / 2 + s * (mw / 2 - 7);
      const y = top + h * (0.2 + i * 0.1);
      soft_spot(ctx, bx, y, 24 + Math.sin(time * 2 + i), 24, '#ffdf9a', 0.55);
      soft_spot(ctx, bx, y, 7, 7, '#fffdf2', 1);
    });
  }
}

/** @private Tell the player why there is nobody in the mirror yet. */
function draw_wait(ctx, w, h) {
  ctx.fillStyle = '#3b0f3f';
  ctx.textAlign = 'center';
  ctx.font = '600 16px Figtree, sans-serif';
  ctx.fillText(pictures_failed ? 'The pictures did not load. Trying again.' : 'Getting dressed', w / 2, h / 2);
}

function draw_preview(ctx, w, h, now) {
  const time = now / 1000;
  const beat = (now - preview_from) / 60000 * music_bpm(design.music);
  const looks = design.looks;
  const n = walk_frame(beat);
  ctx.imageSmoothingQuality = 'high';

  if (step === 'runway' || step === 'music') {
    const look = looks[Math.floor(beat / WALK_BEATS) % looks.length];
    draw_scene(ctx, w, h, design, { models: [{ look: look, n: n, x: 0, d: lerp(3, 1.1, beat % WALK_BEATS / WALK_BEATS) }], time: time, beat: beat, cheer: 0.1 });
    return;
  }
  draw_dressing_room(ctx, w, h, time);
  if (step === 'makeup') {
    const picture = look_close(looks[current]);
    if (!picture) { draw_wait(ctx, w, h); return; }
    const scale = Math.max(h / 520, w / CLOSE.w);
    ctx.drawImage(picture, w / 2 - CLOSE.w / 2 * scale, h * 0.02 - 10 * scale, CLOSE.w * scale, CLOSE.h * scale);
    return;
  }
  const cast = step === 'models' ? looks : [looks[current]];
  const tall = h * 0.93;
  const wide = tall * CELL.w / CELL.h;
  const gap = Math.min(w / (cast.length + 0.5), wide * 0.75);
  cast.forEach(function (look, i) {
    const x = w / 2 + (i - (cast.length - 1) / 2) * gap;
    const picture = look_frame(look, n);
    if (!picture) { if (i === 0) draw_wait(ctx, w, h); return; }
    soft_spot(ctx, x + tall * 0.01, h * 0.945, tall * 0.13, tall * 0.022, '#2a0830', 0.6);
    ctx.drawImage(picture, x - wide / 2, h * 0.95 - tall * FEET, wide, tall);
  });
}

/* ---------- The show ---------- */

function start_show(replay) {
  show = { plan: plan_show(design), beat: 0, last: performance.now(), claps: 0, replay: replay, faded: false };
  go('show');
  $('title_name').textContent = theme.name;
  $('title_client').textContent = theme.id === 'open' ? 'An open studio show' : 'for ' + theme.client;
  $('mute').setAttribute('aria-pressed', muted);
  if (muted) stop_music(); else start_music(design.music);
}

function end_show() {
  stop_music();
  if (band.out) band.out.gain.cancelScheduledValues(0);
  const result = theme.id === 'open' ? { stars: 5 } : score_show(design, theme);
  const reviews = theme.id === 'open' ? [] : write_reviews(design, theme, result);
  const first = theme.id !== 'open' && !save.stars[theme.id];
  if (theme.id !== 'open') save.stars[theme.id] = Math.max(save.stars[theme.id] || 0, result.stars);
  $('result_title').textContent = theme.id === 'open' ? 'What a show' : ['', '', 'A brave start', 'A lovely evening', 'They stood up to clap', 'The talk of the town'][result.stars];
  $('result_stars').innerHTML = theme.id === 'open' ? '' : stars_html(result.stars);
  $('result_reviews').innerHTML = reviews.map(function (r) {
    return '<blockquote><p>' + r.text.replace(/&/g, '&amp;') + '</p><footer><strong>' + r.critic + '</strong>, ' + r.paper.replace(/&/g, '&amp;') + '</footer></blockquote>';
  }).join('');
  const next = THEMES.find(function (t) { return !save.stars[t.id]; });
  $('result_next').textContent = next ? 'Open the next invitation' : 'Back to your invitations';
  $('result_next').dataset.brief = next ? next.id : '';
  $('result_note').textContent = first && !next ? 'That was the last invitation. Every client in town has had their show.' : '';
  const picture = make_lookbook(design, theme, theme.id === 'open' ? 0 : result.stars);
  $('lookbook').src = picture;
  $('lookbook').alt = 'Lookbook for ' + theme.name + ': ' + design.looks.map(function (l) { return MODELS[l.model].name; }).join(', ');
  $('save_picture').href = picture;
  $('save_picture').download = 'front-row-' + theme.id + '.jpg';
  save.draft = design;
  write_save();
  go('result');
}

function run_show(ctx, w, h, now) {
  // Cap each step so the show waits when the tab is in the background.
  show.beat += Math.min(0.1, (now - show.last) / 1000) * music_bpm(design.music) / 60;
  show.last = now;
  // Dye everything during the title, and hold the title until every picture is ready.
  if (show.beat < OPENING_BEATS && !(prepare_looks(design.looks) && prepare_looks(design.looks))) show.beat = Math.min(show.beat, 5);
  const state = show_at(design, show.plan, show.beat, now / 1000);
  draw_show(ctx, w, h, design, state);
  document.querySelector('.title_card').classList.toggle('gone', show.beat > 7);
  $('caption').textContent = state.caption;

  const poses = show.plan.walkers.filter(function (p) { return show.beat >= p.close; }).length + (show.beat >= show.plan.finale + 4 ? 1 : 0);
  if (poses > show.claps) { show.claps = poses; if (!muted) clap(poses > design.looks.length ? 6 : 2.5, 0.16); }
  if (show.beat > show.plan.end - 5 && !show.faded) { show.faded = true; fade_music(2.4); }
  if (show.beat >= show.plan.end) end_show();
}

/* ---------- The loop ---------- */

function frame(now) {
  keep_smooth(now);
  if (screen === 'home') {
    const canvas = $('home_canvas');
    if (!demo) { demo = { design: random_show(), from: now }; demo.plan = plan_show(demo.design); }
    const beat = 14 + (now - demo.from) / 60000 * 104;
    if (!look_frame(demo.design.looks[0], 0)) demo.from = now;
    if (beat > demo.plan.end) demo = null;
    else draw_show(fit_canvas(canvas), canvas.clientWidth, canvas.clientHeight, demo.design, Object.assign(show_at(demo.design, demo.plan, beat, now / 1000), { flashes: false, house: 1, close: null }));
  }
  if (screen === 'studio' && design.looks.length) { const canvas = $('mirror'); draw_preview(fit_canvas(canvas), canvas.clientWidth, canvas.clientHeight, now); }
  if (screen === 'show') { const canvas = $('stage'); run_show(fit_canvas(canvas), canvas.clientWidth, canvas.clientHeight, now); }
  requestAnimationFrame(frame);
}

/* ---------- Taps ---------- */

document.addEventListener('click', function (event) {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.brief) open_brief(button.dataset.brief);
  if (button.dataset.act) {
    actions[button.dataset.act](button.dataset.value);
    draw_studio();
    write_save();
    // The panel was rebuilt, so put keyboard focus back on the same button.
    const again = document.querySelector('[data-act="' + button.dataset.act + '"][data-value="' + button.dataset.value + '"]');
    if (again) again.focus({ preventScroll: true });
  }
});

$('brief_go').onclick = accept_brief;
$('brief_close').onclick = function () { $('brief').close(); };
// Closing without taking the job leaves the show on screen as it was.
$('brief').addEventListener('close', function () { if (design) theme = find_theme(design.theme_id); });
$('studio_home').onclick = function () { write_save(); go('home'); };
$('studio_brief').onclick = function () { open_brief(theme.id); };
$('surprise').onclick = function () { (step === 'clothes' ? surprise_dress : surprise_makeup)(design.looks[current], theme); draw_studio(); write_save(); };
$('next').onclick = function () {
  const keys = Object.keys(STEPS);
  const next = keys[keys.indexOf(step) + 1];
  if (next) set_step(next); else start_show();
};
$('skip').onclick = end_show;
$('mute').onclick = function () {
  muted = !muted;
  this.setAttribute('aria-pressed', muted);
  if (muted) stop_music(); else start_music(design.music);
};
$('result_again').onclick = function () { start_show(true); };
$('result_edit').onclick = function () { step = 'clothes'; current = 0; go('studio'); };
$('result_home').onclick = function () { go('home'); };
$('result_next').onclick = function () { if (!this.dataset.brief) go('home'); };

document.addEventListener('visibilitychange', function () {
  if (!band.ctx) return;
  if (document.hidden) band.ctx.suspend(); else band.ctx.resume();
});
window.addEventListener('resize', function () { if (screen === 'studio') draw_thumbs(); });

when_loaded = function () { if (screen === 'studio') draw_thumbs(); };
load_save();
go('home');
document.fonts.load('104px Yesteryear');
requestAnimationFrame(frame);
