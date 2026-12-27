/*
 * Every screen the player sees: home, the studio steps, the show and the reviews.
 * The studio goes in the order a real show does: looks, models, hair, shoes, makeup, poses, then the stage.
 */

const $ = function (id) { return document.getElementById(id); };
const SAVE_KEY = 'front_row_save_3';
const MOST_LOOKS = 5;

const STEPS = [
  { id: 'looks', name: 'Looks' }, { id: 'models', name: 'Models' }, { id: 'hair', name: 'Hair' }, { id: 'shoes', name: 'Shoes' },
  { id: 'makeup', name: 'Makeup' }, { id: 'poses', name: 'Poses' }, { id: 'stage', name: 'Stage' }
];

/* What the clothes rail shows in the first step. Jewelry and extras hold several slots each. */
const RACKS = [
  { id: 'dress', name: 'Dresses', slots: ['dress'] }, { id: 'top', name: 'Tops', slots: ['top'] }, { id: 'bottom', name: 'Bottoms', slots: ['bottom'] }, { id: 'jacket', name: 'Jackets', slots: ['jacket'] },
  { id: 'jewelry', name: 'Jewelry', slots: ['necklace', 'earrings', 'bracelet'] }, { id: 'extras', name: 'Accessories', slots: ['hat', 'glasses', 'belt', 'bag'] }
];

const STAGE_PARTS = [
  { id: 'backdrop', name: 'Backdrop' }, { id: 'shape', name: 'Runway' }, { id: 'floor', name: 'Floor' }, { id: 'prop', name: 'Props' }, { id: 'light', name: 'Lights' }, { id: 'effect', name: 'Effects' }, { id: 'music', name: 'Music' }
];
const STAGE_LISTS = { backdrop: BACKDROPS, shape: SHAPES, floor: FLOORS, prop: PROPS, light: LIGHTS, effect: EFFECTS };

let save = { stars: {}, album: [], draft: null };
let theme = THEMES[0];
let design = null;
let step = 'looks';
let current = 0;          // Which look we are working on
let rack = 'dress';
let slot = 'dress';       // Which slot the color and fabric rows change
let stage_part = 'backdrop';
let mark = 2;             // Which stop on the runway we are choosing a pose for
let turn = 0, spin = 0;   // How far the player has turned the doll, and how fast she is still turning
let pose_from = 0;        // When the pose preview started

/* ---- Saving ---- */

function load_save() { try { save = Object.assign(save, JSON.parse(localStorage.getItem(SAVE_KEY)) || {}); } catch (e) { /* Private windows have no storage */ } }
function keep_save() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { try { save.album = save.album.slice(0, 2); localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (f) { /* Full or blocked: play on without saving */ } }
}
function keep_draft() { save.draft = { theme: theme.id, design: design, step: step }; keep_save(); }

/* ---- Starting points ---- */

const any = function (list) { return list[Math.floor(Math.random() * list.length)]; };
const keys = Object.keys;

/** @private Something from a list that suits the theme, or anything. */
function pick_for(list) { const good = keys(list).filter(function (k) { return fits(list[k].tags || [], theme); }); return any(good.length ? good : keys(list)); }
const pick_color = function () { return any(theme.colors.length ? theme.colors : keys(COLORS)); };

/** @private A piece in the theme's cloth and colors. */
function themed_piece(which) {
  const p = new_piece(which, pick_for(SLOTS[which].items));
  if (SLOTS[which].cloth) {
    p.color = pick_color(); p.color_2 = pick_color();
    while (p.color_2 === p.color) p.color_2 = any(keys(COLORS));
    p.fabric = which === 'shoes' ? 'leather' : pick_for(FABRICS);
    p.pattern = which === 'top' || which === 'dress' ? pick_for(PATTERNS) : 'plain';
  } else p.color = any(['gold', 'silver', pick_color()]);
  return p;
}

/** @private Dress a look from the theme. */
function surprise_look(look) {
  const shoes = look.wear.shoes;
  look.wear = { shoes: shoes };
  if (Math.random() < 0.45) look.wear.dress = themed_piece('dress');
  else { look.wear.top = themed_piece('top'); look.wear.bottom = themed_piece('bottom'); if (Math.random() < 0.5) look.wear.jacket = themed_piece('jacket'); }
  ['necklace', 'earrings', 'bracelet', 'belt', 'bag', 'glasses', 'hat'].forEach(function (s) { if (Math.random() < 0.4) look.wear[s] = themed_piece(s); });
}

/** @private A simple first outfit. */
function new_look(model, n) {
  const m = MODELS[model];
  const wear = [
    { dress: Object.assign(new_piece('dress', 'swing'), { color: 'white' }) },
    { top: Object.assign(new_piece('top', 'tee'), { color: 'white' }), bottom: Object.assign(new_piece('bottom', 'jeans'), { color: 'navy' }) },
    { top: Object.assign(new_piece('top', 'cami'), { color: 'white' }), bottom: Object.assign(new_piece('bottom', 'pencil'), { color: 'black' }) }
  ][n % 3];
  wear.shoes = Object.assign(new_piece('shoes', 'heels'), { color: 'black' });
  return { model: model, hair: m.hair, hair_color: m.hair_color, makeup: { look: 'fresh', lips: 'natural', shadow: 'none', blush: 'pink', liner: 0 }, wear: wear, walk: keys(WALKS)[n % 4], poses: ['wave', 'hip', ['kiss', 'power', 'spin', 'frame', 'stars'][n % 5], 'shoulder'] };
}

function new_design() {
  const cast = keys(MODELS).sort(function () { return Math.random() - 0.5; });
  return { looks: [0, 1, 2].map(function (n) { return new_look(cast[n], n); }), backdrop: 'curtain', shape: 'straight', floor: 'white', prop: 'none', light: 'white', effect: 'none', music: { track: 'pop', tempo: 'normal', layers: { beat: true, bass: true, keys: true, tune: true } } };
}

/* ---- Building blocks ---- */

/** @private The little picture for a choice. */
function thumb(name) {
  const i = THUMBS.at[name];
  if (i === undefined) return '<span class="pic none"></span>';
  return '<span class="pic" style="background-position:' + i % THUMBS.across / (THUMBS.across - 1) * 100 + '% ' + Math.floor(i / THUMBS.across) / (THUMBS.rows - 1) * 100 + '%"></span>';
}

/** @private A scrolling row of pictures. none: label for taking it off. */
function tiles_row(act, list, prefix, chosen, none) {
  return '<div class="tiles" data-keep="' + act + prefix + '">' + (none ? '<button data-act="' + act + '" data-value="" aria-pressed="' + !chosen + '"><span class="pic none"></span>' + none + '</button>' : '') +
    keys(list).map(function (k) { return '<button data-act="' + act + '" data-value="' + k + '" aria-pressed="' + (k === chosen) + '">' + thumb(prefix + '_' + k) + list[k].name + '</button>'; }).join('') + '</div>';
}

function chips(act, list, chosen) { return '<div class="chips">' + keys(list).map(function (k) { return '<button data-act="' + act + '" data-value="' + k + '" aria-pressed="' + (k === chosen) + '">' + list[k].name + '</button>'; }).join('') + '</div>'; }

function swatches(act, chosen, list) {
  return '<div class="swatches">' + keys(list).map(function (k) { return '<button data-act="' + act + '" data-value="' + k + '" aria-label="' + k + '" title="' + k + '" aria-pressed="' + (k === chosen) + '"' + (list[k] ? ' style="background:' + list[k] + '"' : ' class="bare"') + '></button>'; }).join('') + '</div>';
}

function stars_html(n) { let h = '<span class="stars" role="img" aria-label="' + n + ' of 5 stars">'; for (let i = 0; i < 5; i++) h += '<svg viewBox="0 0 24 24" class="' + (i < n ? 'on' : '') + '"><path d="M12 1.6l3.2 6.7 7.3 1-5.3 5.1 1.3 7.3L12 18.2l-6.5 3.5 1.3-7.3L1.5 9.3l7.3-1z"/></svg>'; return h + '</span>'; }

/** @private A pattern on a button. */
function pattern_chip(k, chosen, a, b) {
  const c = document.createElement('canvas'); c.width = c.height = 56;
  const x = c.getContext('2d'); x.fillStyle = COLORS[a]; x.fillRect(0, 0, 56, 56);
  if (k !== 'plain') x.drawImage(pattern_tile(k, COLORS[b]), 0, 0, 256, 256, 0, 0, 56, 56);
  return '<button data-act="pattern" data-value="' + k + '" aria-pressed="' + (k === chosen) + '"><img alt="" src="' + c.toDataURL() + '">' + PATTERNS[k].name + '</button>';
}

/** @private Color, fabric and pattern for a piece she has on. */
function cloth_rows(piece, which) {
  if (!piece) return '';
  let h = '<h3>Color</h3>' + swatches('color', piece.color, COLORS);
  if (!SLOTS[which].cloth) return h;
  h += '<h3>Fabric</h3>' + chips('fabric', FABRICS, piece.fabric) + '<h3>Pattern</h3><div class="patterns" data-keep="pattern">' + keys(PATTERNS).map(function (k) { return pattern_chip(k, piece.pattern, piece.color, piece.color_2 === piece.color ? 'white' : piece.color_2); }).join('') + '</div>';
  if (piece.pattern !== 'plain') h += '<h3>Pattern color</h3>' + swatches('color_2', piece.color_2, COLORS);
  return h;
}

/* ---- The steps ---- */

const PANELS = {
  looks: function (look) {
    const r = RACKS.find(function (x) { return x.id === rack; });
    let h = '<div class="racks chips" data-keep="racks">' + RACKS.map(function (x) { return '<button data-act="rack" data-value="' + x.id + '" aria-pressed="' + (x.id === rack) + '">' + x.name + '</button>'; }).join('') + '</div>';
    r.slots.forEach(function (s) {
      const worn = look.wear[s];
      if (r.slots.length > 1) h += '<h3>' + SLOTS[s].name + '</h3>';
      h += tiles_row('wear:' + s, SLOTS[s].items, s, worn ? worn.item : '', s === 'top' || s === 'bottom' || s === 'dress' ? (s === 'dress' ? 'No dress' : '') : 'None');
      if (r.slots.length > 1 && worn) h += swatches('color:' + s, worn.color, COLORS);
    });
    if (r.slots.length === 1) h += look.wear[rack] && !(look.wear.dress && (rack === 'top' || rack === 'bottom')) ? cloth_rows(look.wear[rack], rack) : '<p>' + (look.wear.dress && (rack === 'top' || rack === 'bottom') ? 'She is wearing a dress. Pick something here to change into separates.' : 'Pick one to try it on.') + '</p>';
    return h;
  },
  models: function (look) {
    return '<p>Who wears look ' + (current + 1) + '? Tap a model to give it to her.</p><div class="cast">' + keys(MODELS).map(function (k) {
      const has = design.looks.findIndex(function (l) { return l.model === k; });
      return '<button data-act="model" data-value="' + k + '" aria-pressed="' + (has === current) + '">' + thumb('model_' + k) + '<strong>' + MODELS[k].name + '</strong><small>' + (has >= 0 ? 'Look ' + (has + 1) : MODELS[k].note) + '</small></button>';
    }).join('') + '</div>';
  },
  hair: function (look) { return '<h3>Style</h3>' + tiles_row('hair', HAIR, 'hair', look.hair) + '<h3>Color</h3>' + swatches('hair_color', look.hair_color, HAIR_COLORS); },
  shoes: function (look) { return tiles_row('wear:shoes', SHOES, 'shoes', look.wear.shoes.item) + cloth_rows(look.wear.shoes, 'shoes'); },
  makeup: function (look) {
    const m = look.makeup;
    return '<h3>Finished looks</h3>' + chips('makeup', MAKEUP, m.look) + '<h3>Lips</h3>' + swatches('lips', m.lips, LIPS) + '<h3>Eyeshadow</h3>' + swatches('shadow', m.shadow, SHADOWS) + '<h3>Eyeliner</h3>' + chips('liner', { '0.0': { name: 'Soft' }, '0.5': { name: 'Winged' }, '1.0': { name: 'Dramatic' } }, m.liner.toFixed(1)) + '<h3>Blush</h3>' + swatches('blush', m.blush, BLUSH);
  },
  poses: function (look) {
    return '<h3>Her walk</h3>' + chips('walk', WALKS, look.walk) + '<h3>Where she poses</h3><ol class="marks">' + MARKS.map(function (k, i) { return '<li><button data-act="mark" data-value="' + i + '" aria-pressed="' + (i === mark) + '">' + thumb('pose_' + look.poses[i]) + '<span><small>' + k.name + '</small>' + POSES[look.poses[i]].name + '</span></button></li>'; }).join('') + '</ol>' +
      '<h3>Pose</h3>' + tiles_row('pose', POSES, 'pose', look.poses[mark]) + '<h3>Running order</h3><ol class="order">' + design.looks.map(function (l, i) { return '<li' + (i === current ? ' class="on"' : '') + '><b>' + (i + 1) + '</b>' + MODELS[l.model].name + '<button data-act="earlier" data-value="' + i + '" aria-label="Move ' + MODELS[l.model].name + ' earlier"' + (i ? '' : ' disabled') + '>&uarr;</button><button data-act="later" data-value="' + i + '" aria-label="Move ' + MODELS[l.model].name + ' later"' + (i < design.looks.length - 1 ? '' : ' disabled') + '>&darr;</button></li>'; }).join('') + '</ol>';
  },
  stage: function () {
    let h = '<div class="racks chips" data-keep="racks">' + STAGE_PARTS.map(function (x) { return '<button data-act="stage_part" data-value="' + x.id + '" aria-pressed="' + (x.id === stage_part) + '">' + x.name + '</button>'; }).join('') + '</div>';
    if (stage_part === 'music') {
      const m = design.music, on = band.timer !== null;
      return h + '<div class="tracks">' + keys(TRACKS).map(function (k) { return '<button data-act="track" data-value="' + k + '" aria-pressed="' + (k === m.track) + '"><i class="' + (on && k === m.track ? 'pause' : 'play') + '"></i><span><strong>' + TRACKS[k].name + '</strong><small>' + TRACKS[k].note + '</small></span></button>'; }).join('') + '</div><h3>Speed</h3>' + chips('tempo', TEMPOS, m.tempo);
    }
    if (stage_part === 'light') return h + '<div class="lights">' + keys(LIGHTS).map(function (k) { const c = LIGHTS[k].colors; return '<button data-act="stage:light" data-value="' + k + '" aria-pressed="' + (k === design.light) + '"><i style="background:' + (c.length > 1 ? 'linear-gradient(90deg,' + c.join() + ')' : c[0]) + '"></i>' + LIGHTS[k].name + '</button>'; }).join('') + '</div>';
    if (stage_part === 'effect') return h + chips('stage:effect', EFFECTS, design.effect);
    return h + '<div class="big_tiles">' + keys(STAGE_LISTS[stage_part]).map(function (k) { return '<button data-act="stage:' + stage_part + '" data-value="' + k + '" aria-pressed="' + (k === design[stage_part]) + '">' + thumb(stage_part + '_' + k) + STAGE_LISTS[stage_part][k].name + '</button>'; }).join('') + '</div>';
  }
};

/* What each step asks of "Surprise me". */
const SURPRISES = {
  looks: function (look) { surprise_look(look); if (look.wear.dress && (rack === 'top' || rack === 'bottom')) rack = 'dress'; else if (!look.wear.dress && rack === 'dress') rack = 'top'; },
  models: function (look) { give_look(any(keys(MODELS))); },
  hair: function (look) { look.hair = any(keys(HAIR).filter(function (h) { return !theme.tags.length || fits(HAIR_TAGS[h], theme); })); look.hair_color = any(keys(HAIR_COLORS)); },
  shoes: function (look) { look.wear.shoes = themed_piece('shoes'); },
  makeup: function (look) { use_makeup(look, pick_for(MAKEUP)); },
  poses: function (look) { const p = keys(POSES).sort(function () { return Math.random() - 0.5; }); look.poses = p.slice(0, 4); look.walk = any(keys(WALKS)); pose_from = performance.now(); },
  stage: function () { ['backdrop', 'floor', 'prop', 'effect'].forEach(function (k) { design[k] = pick_for(STAGE_LISTS[k]); }); design.shape = any(keys(SHAPES)); design.light = any(keys(LIGHTS)); if (theme.tracks.length) design.music.track = any(theme.tracks); show_stage(); }
};

function use_makeup(look, k) { const m = MAKEUP[k]; look.makeup = { look: k, lips: m.lips, shadow: m.shadow, blush: m.blush, liner: m.liner || 0 }; }

/** @private Give the current look to a model. If she already had one, they swap. */
function give_look(id) {
  const look = design.looks[current];
  const other = design.looks.find(function (l) { return l.model === id && l !== look; });
  const mine = { model: look.model, hair: look.hair, hair_color: look.hair_color, makeup: look.makeup };
  if (other) { Object.assign(look, { model: other.model, hair: other.hair, hair_color: other.hair_color, makeup: other.makeup }); Object.assign(other, mine); return; }
  Object.assign(look, { model: id, hair: MODELS[id].hair, hair_color: MODELS[id].hair_color });
}

/* ---- Drawing the studio ---- */

let was_step = '';

/** @private What she wears while we work on her: nothing that hides the thing we are choosing. */
function preview(look) {
  const wear = Object.assign({}, look.wear);
  if (step === 'hair' || step === 'makeup') delete wear.hat;
  if (step === 'makeup') delete wear.glasses;
  if (step === 'shoes' && wear.dress && ['gown', 'slip'].includes(wear.dress.item)) wear.dress = Object.assign({}, wear.dress, { item: 'swing' });
  if (step === 'shoes' && wear.bottom && wear.bottom.item === 'maxi') wear.bottom = Object.assign({}, wear.bottom, { item: 'flared' });
  return Object.assign({}, look, { wear: wear });
}

function draw_studio() {
  const look = design.looks[current];
  $('studio_title').textContent = theme.name;
  $('rail').innerHTML = STEPS.map(function (s) { return '<button data-act="step" data-value="' + s.id + '"' + (s.id === step ? ' aria-current="step"' : '') + '>' + s.name + '</button>'; }).join('');
  $('look_tabs').innerHTML = step === 'stage' ? '' : design.looks.map(function (l, i) { return '<button data-act="look" data-value="' + i + '" aria-pressed="' + (i === current) + '">' + (step === 'looks' ? 'Look ' + (i + 1) : MODELS[l.model].name) + '</button>'; }).join('') +
    (step === 'looks' && design.looks.length < MOST_LOOKS ? '<button data-act="add_look" class="add" aria-label="Add a look">Add look</button>' : '') + (step === 'looks' && design.looks.length > 1 ? '<button data-act="drop_look" class="add" aria-label="Remove this look">Remove</button>' : '');
  const panel = $('panel');
  const top_ = panel.scrollTop, sides = {};
  panel.querySelectorAll('[data-keep]').forEach(function (e) { sides[e.dataset.keep] = e.scrollLeft; });
  panel.innerHTML = PANELS[step](look);
  panel.scrollTop = was_step === step + rack + stage_part ? top_ : 0;
  panel.querySelectorAll('[data-keep]').forEach(function (e) {
    if (was_step === step + rack + stage_part || e.dataset.keep === 'racks') { e.scrollLeft = sides[e.dataset.keep] || 0; return; }
    const on = e.querySelector('[aria-pressed="true"]'); if (on) e.scrollLeft = on.offsetLeft - e.clientWidth / 2 + 44;
  });
  was_step = step + rack + stage_part;
  const here = $('rail').querySelector('[aria-current]'); if (here) $('rail').scrollLeft = here.offsetLeft - $('rail').clientWidth / 2 + here.offsetWidth / 2;
  const i = STEPS.findIndex(function (s) { return s.id === step; });
  $('next').textContent = i < STEPS.length - 1 ? 'Next: ' + STEPS[i + 1].name : 'Start the show';
  $('next').classList.toggle('ready', i === STEPS.length - 1);
  if (step !== 'stage') { call_dolls(1)[0].dress(preview(look), step === 'looks'); }
  keep_draft();
}

/** @private Build the stage for the last step, with the cast standing on it. */
function show_stage() {
  enter_set(build_stage(design), '#180620', 0.5);
  call_dolls(design.looks.length);
  design.looks.forEach(function (l, i) { world.dolls[i].dress(l); });
}

function go_step(id) {
  const was = step;
  step = id;
  if (id === 'stage') show_stage(); else if (was === 'stage' || !world.set || world.set.key) { enter_set(build_studio(), '#ffd3e6', 0.75); stop_music(); }
  turn = 0; spin = 0; pose_from = performance.now();
  draw_studio();
  snap = true;
}

let snap = true;   // Cut to the next camera instead of gliding there

/** @private Where the camera looks in each step: height, how many metres tall, and the angle she stands at. */
function framing() {
  if (step === 'hair') return [1.60, 1.0, 0.35];
  if (step === 'makeup') return [1.76, 0.44, 0.0];
  if (step === 'shoes') return [0.26, 0.78, 0.5];
  if (step === 'models') return [1.05, 2.25, 0];
  if (step === 'poses') return [1.10, 2.6, 0];
  if (rack === 'jewelry') return [1.58, 0.95, 0.2];
  if (rack === 'extras') return [1.42, 1.45, 0.2];
  if (rack === 'top' || rack === 'jacket') return [1.28, 1.55, 0.2];
  return [1.0, 2.2, 0.2];
}

/** @private One frame of the studio. */
function run_studio(now) {
  const t = now / 1000;
  if (step === 'stage') {
    design.looks.forEach(function (l, i) {
      const d = world.dolls[i], side = i - (design.looks.length - 1) / 2;
      d.root.position.set(side * (design.looks.length > 3 ? 0.42 : 0.62), RUNWAY.high, 1.9 - Math.abs(side) * 0.8);
      d.root.rotation.y = 0; d.play('breathe', t + i * 1.7); d.settle();
    });
    const a = turn * 0.6 + Math.sin(t * 0.18) * 0.18;
    const from = at3(Math.sin(a) * 11.5, 3.3, -1.5 + Math.cos(a) * 13), to = at3(0, 2.0, -1.6);
    aim_camera(from, to, lens(from, to, 6.4), snap ? 1 : 0.1);
    draw_world(t, t * 2);
  } else {
    const d = world.dolls[0], look = design.looks[current];
    if (!dragging) { turn += spin; spin *= 0.94; }
    const f = framing();
    d.root.position.set(0, 0.07, 0);
    d.root.rotation.y = f[2] + turn;
    if (step === 'poses') {
      const long = 4, wait = 1.0, s = ((now - pose_from) / 1000) % (long + wait);
      const p = POSES[look.poses[mark]];
      d.play('breathe', t);
      if (s < long) { d.root.rotation.y = turn; d.root.updateMatrixWorld(true); strike(d, look.poses[mark], s / long, ease_in(s / 0.4) * ease_in((long - s) / 0.4), long); if (p.turn) d.root.rotation.y += p.turn(s / long); }
    } else if (walk_until > now) { const c = pack.clips[look.walk]; d.play(look.walk, t); }
    else d.play(step === 'looks' ? 'breathe' : 'idle', step === 'looks' ? 0 : t);
    d.settle();
    const y = f[0] + 0.07, from = at3(0, y + (f[1] < 1 ? 0.03 : 0.25), f[1] < 1.2 ? 4.2 : 6.4), to = at3(0, y, 0);
    aim_camera(from, to, lens(from, to, f[1]), snap ? 1 : 0.13);
    draw_world(t);
  }
  snap = false;
}
let walk_until = 0;

/* ---- Tapping things ---- */

const ACTIONS = {
  home: function () { stop_music(); go_home(); },
  brief: function () { open_brief(theme, true); },
  step: function (v) { go_step(v); },
  look: function (v) { current = Number(v); turn = 0; },
  add_look: function () { const free = keys(MODELS).filter(function (m) { return !design.looks.some(function (l) { return l.model === m; }); }); design.looks.push(new_look(any(free), design.looks.length)); current = design.looks.length - 1; },
  drop_look: function () { design.looks.splice(current, 1); current = Math.min(current, design.looks.length - 1); },
  rack: function (v) { rack = v; },
  mark: function (v) { mark = Number(v); pose_from = performance.now(); },
  pose: function (v, look) { look.poses[mark] = v; pose_from = performance.now(); },
  walk: function (v, look) { look.walk = v; step_walk = true; pose_from = performance.now() - 4200; walk_preview(); },
  model: function (v) { give_look(v); },
  hair: function (v, look) { look.hair = v; },
  hair_color: function (v, look) { look.hair_color = v; },
  makeup: function (v, look) { use_makeup(look, v); },
  lips: function (v, look) { look.makeup.lips = v; }, shadow: function (v, look) { look.makeup.shadow = v; }, blush: function (v, look) { look.makeup.blush = v; }, liner: function (v, look) { look.makeup.liner = Number(v); },
  color: function (v, look) { piece_here(look).color = v; }, color_2: function (v, look) { piece_here(look).color_2 = v; }, fabric: function (v, look) { piece_here(look).fabric = v; },
  pattern: function (v, look) { const p = piece_here(look); p.pattern = v; if (p.color_2 === p.color) p.color_2 = p.color === 'white' ? 'black' : 'white'; },
  earlier: function (v) { swap_looks(Number(v), Number(v) - 1); }, later: function (v) { swap_looks(Number(v), Number(v) + 1); },
  stage_part: function (v) { stage_part = v; if (v !== 'music') stop_music(); },
  track: function (v) { const same = design.music.track === v && band.timer !== null; design.music.track = v; if (same) stop_music(); else start_music(design.music); },
  tempo: function (v) { design.music.tempo = v; },
  surprise: function (v, look) { SURPRISES[step](look); }
};
let step_walk = false;

/** @private Show her walk on the spot for a moment. */
function walk_preview() { const look = design.looks[current]; walk_until = performance.now() + 4000; }

function piece_here(look) { return look.wear[step === 'shoes' ? 'shoes' : rack]; }

function swap_looks(a, b) { const l = design.looks; const t = l[a]; l[a] = l[b]; l[b] = t; if (current === a) current = b; else if (current === b) current = a; }

/** @private Try something on, or take it off. */
function wear_piece(look, which, item) {
  const w = look.wear;
  if (!item) { delete w[which]; if (which === 'dress') { w.top = w.top || Object.assign(new_piece('top', 'tee'), { color: 'white' }); w.bottom = w.bottom || Object.assign(new_piece('bottom', 'jeans'), { color: 'navy' }); } return; }
  if (w[which]) w[which].item = item; else w[which] = new_piece(which, item);
  if (which === 'top' || which === 'bottom') { delete w.dress; w.top = w.top || Object.assign(new_piece('top', 'tee'), { color: 'white' }); w.bottom = w.bottom || Object.assign(new_piece('bottom', 'jeans'), { color: 'navy' }); }
}

document.addEventListener('click', function (e) {
  const b = e.target.closest('[data-act]');
  if (!b || b.disabled) return;
  const act = b.dataset.act, v = b.dataset.value, look = design && design.looks[current];
  if (act === 'open_theme') { open_brief(v === 'open' ? OPEN_THEME : THEMES.find(function (t) { return t.id === v; })); return; }
  if (act.startsWith('wear:')) wear_piece(look, act.slice(5), v);
  else if (act.startsWith('color:')) look.wear[act.slice(6)].color = v;
  else if (act.startsWith('stage:')) { design[act.slice(6)] = v; show_stage(); }
  else ACTIONS[act](v, look);
  if (document.body.dataset.screen === 'studio') draw_studio();
});

$('next').onclick = function () {
  const i = STEPS.findIndex(function (s) { return s.id === step; });
  if (i < STEPS.length - 1) go_step(STEPS[i + 1].id); else begin_show();
};

/* Drag to turn her around */
let dragging = false, drag_x = 0;
$('view').addEventListener('pointerdown', function (e) { if (document.body.dataset.screen !== 'studio') return; dragging = true; drag_x = e.clientX; spin = 0; $('view').setPointerCapture(e.pointerId); });
$('view').addEventListener('pointermove', function (e) { if (!dragging) return; const d = (e.clientX - drag_x) * 0.011; turn += step === 'stage' ? Math.max(-0.05, Math.min(0.05, -d)) : d; if (step === 'stage') turn = Math.max(-1, Math.min(1, turn)); spin = step === 'stage' ? 0 : d; drag_x = e.clientX; });
['pointerup', 'pointercancel'].forEach(function (n) { $('view').addEventListener(n, function () { dragging = false; }); });

/* ---- Home ---- */

function screen(name) { document.body.dataset.screen = name; if (name !== 'show') window.scrollTo(0, 0); }

function next_theme() { return THEMES.find(function (t) { return !save.stars[t.id]; }) || null; }

function go_home() {
  screen('home');
  const next = next_theme();
  const draft = save.draft && save.draft.design && save.draft.design.looks ? save.draft : null;
  $('home_next').textContent = draft ? 'Back to ' + theme_of(draft.theme).name : next ? 'Open the next invitation' : 'Open Studio';
  $('home_next').onclick = function () { if (draft) resume(draft); else open_brief(next || OPEN_THEME); };
  const open_until = next ? THEMES.indexOf(next) + 1 : THEMES.length;
  $('invite_list').innerHTML = THEMES.map(function (t, i) {
    const s = save.stars[t.id];
    return i <= open_until && i < THEMES.length && (s || i <= THEMES.indexOf(next) + 1) ? '<li><button class="invite" data-act="open_theme" data-value="' + t.id + '"><span class="invite_name">' + t.name + '</span>' + (s ? stars_html(s) : '<span class="invite_note">From ' + t.client + '</span>') + '</button></li>' : '<li><div class="invite sealed"><span class="invite_name">Sealed</span><span class="invite_note">Opens after your next shows</span></div></li>';
  }).join('') + '<li><button class="invite open" data-act="open_theme" data-value="open"><span class="invite_name">Open Studio</span><span class="invite_note">No brief, no critics. Anything goes.</span></button></li>';
  $('album_title').hidden = !save.album.length;
  $('album').innerHTML = save.album.map(function (a) { return '<figure><img alt="Photo from ' + a.name + '" src="' + a.url + '"><figcaption>' + a.name + '</figcaption></figure>'; }).join('');
  home_stage();
}

function theme_of(id) { return THEMES.find(function (t) { return t.id === id; }) || OPEN_THEME; }

/** @private Three looks on a stage, for the front page. */
function home_stage() {
  enter_set(build_stage({ shape: 'round', backdrop: 'curtain', floor: 'pink', prop: 'flowers', light: 'pink', effect: 'petals' }), '#180620', 0.5);
  const cast = [
    { model: 'nia', hair: 'curls', hair_color: 'espresso', makeup: MAKEUP.golden, wear: { top: { item: 'fitted', color: 'gold', color_2: 'black', fabric: 'sequins', pattern: 'plain' }, bottom: { item: 'maxi', color: 'violet', color_2: 'black', fabric: 'satin', pattern: 'plain' }, shoes: { item: 'heels', color: 'gold', fabric: 'satin', pattern: 'plain' }, earrings: { item: 'hoops', color: 'gold' } } },
    { model: 'freya', hair: 'waves', hair_color: 'blonde', makeup: MAKEUP.classic, wear: { dress: { item: 'swing', color: 'fuchsia', color_2: 'white', fabric: 'cotton', pattern: 'dots' }, belt: { item: 'wide', color: 'white' }, shoes: { item: 'pumps', color: 'white', fabric: 'leather', pattern: 'plain' }, necklace: { item: 'pearls', color: 'cream' } } },
    { model: 'mei', hair: 'pony', hair_color: 'black', makeup: MAKEUP.party, wear: { top: { item: 'tee', color: 'white', color_2: 'red', fabric: 'cotton', pattern: 'hearts' }, bottom: { item: 'skinny', color: 'navy', color_2: 'black', fabric: 'denim', pattern: 'plain' }, jacket: { item: 'biker', color: 'teal', color_2: 'black', fabric: 'leather', pattern: 'plain' }, shoes: { item: 'ankle', color: 'black', fabric: 'leather', pattern: 'plain' }, glasses: { item: 'cat', color: 'red' } } }
  ];
  call_dolls(3).forEach(function (d, i) { d.dress(cast[i]); });
}

/** @private One frame of the front page. */
function run_home(now) {
  const t = now / 1000;
  const acts = [['frame', 'hip'], ['kiss', 'hair'], ['crossed', 'peek']];
  world.dolls.slice(0, 3).forEach(function (d, i) {
    d.root.position.set((i - 1) * (world.camera.aspect < 0.8 ? 0.7 : 0.95), RUNWAY.high, i === 1 ? 2.6 : 1.7); d.root.rotation.y = (1 - i) * 0.18;
    const s = (t + i * 1.5) % 10, n = Math.floor((t + i * 1.5) / 10) % 2;
    d.play('breathe', t + i);
    if (s < 7) { d.root.updateMatrixWorld(true); strike(d, acts[i][n], Math.min(0.62, s / 7), ease_in(s / 0.7) * ease_in((7 - s) / 0.7), 7); }
    d.settle();
  });
  const from = at3(Math.sin(t * 0.2) * 0.7, 1.9, 9.4), to = at3(0, world.camera.aspect < 0.8 ? 1.35 : 1.2, 2);
  aim_camera(from, to, lens(from, to, world.camera.aspect < 0.8 ? 3.1 : 2.9), 1);
  draw_world(t, t * 2);
}

function resume(d) { theme = theme_of(d.theme); design = d.design; current = 0; screen('studio'); go_step(d.step || 'looks'); }

/* ---- The invitation ---- */

function open_brief(t, again) {
  $('brief_client').textContent = t.id === 'open' ? 'Your own show' : 'From ' + t.client;
  $('brief_name').textContent = t.name;
  $('brief_text').textContent = t.brief;
  $('brief_colors').innerHTML = t.colors.map(function (c) { return '<i title="' + c + '" style="background:' + COLORS[c] + '"></i>'; }).join('');
  $('brief_go').textContent = again ? 'Back to work' : 'Open the studio';
  $('brief_close').hidden = Boolean(again);
  $('brief_go').onclick = function () { $('brief').close(); if (again) return; theme = t; design = new_design(); current = 0; rack = 'dress'; stage_part = 'backdrop'; mark = 2; screen('studio'); go_step('looks'); };
  $('brief').showModal();
}
$('brief_close').onclick = function () { $('brief').close(); };

/* ---- The show ---- */

function begin_show() {
  screen('show');
  fit_world();
  $('show_title').textContent = theme.name;
  $('show_client').textContent = theme.id === 'open' ? 'Designed by you' : 'for ' + theme.client;
  $('title_card').classList.remove('gone');
  $('views').innerHTML = keys(VIEWS).map(function (k) { return '<button data-view="' + k + '" aria-pressed="' + (k === 'auto') + '">' + VIEWS[k].name + '</button>'; }).join('');
  draw_roll();
  start_music(design.music);
  start_show(design, theme, end_show);
}

$('views').onclick = function (e) { const b = e.target.closest('[data-view]'); if (!b) return; show.view = b.dataset.view; $('views').querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); };
$('pause').onclick = function () { show.paused = !show.paused; $('pause').textContent = show.paused ? 'Go on' : 'Pause'; if (band.ctx) { if (show.paused) band.ctx.suspend(); else band.ctx.resume(); } };
$('skip').onclick = skip_show;

function draw_roll() { let h = ''; for (let i = 0; i < PHOTOS; i++) { const p = show.photos[i]; h += '<li' + (p ? ' class="' + (p.score === 1 ? 'gold' : 'done') + '" style="background-image:url(' + p.url + ')"' : '') + '></li>'; } $('roll').innerHTML = h; $('shutter').disabled = show.photos.length >= PHOTOS; }

function press_shutter() {
  if (document.body.dataset.screen !== 'show') return;
  const p = take_photo();
  if (!p) return;
  $('flash').classList.remove('go'); void $('flash').offsetWidth; $('flash').classList.add('go');
  if (band.ctx && band.ctx.state === 'running') play_noise(band.ctx.currentTime, 0.05, 0.25, 3200);
  $('word').textContent = p.word; $('word').classList.remove('go'); void $('word').offsetWidth; $('word').classList.add('go');
  draw_roll();
}
$('shutter').onclick = press_shutter;
document.addEventListener('keydown', function (e) { if (e.code === 'Space' && document.body.dataset.screen === 'show' && e.target.tagName !== 'BUTTON') { e.preventDefault(); press_shutter(); } });

/** @private Words and hints over the show. */
function dress_show() {
  $('title_card').classList.toggle('gone', show.beat > OPENING - 2);
  const s = show.lead === null ? null : show.states[show.lead];
  $('viewfinder').classList.toggle('gold', Boolean(s && s.good && show.photos.length < PHOTOS));
  $('viewfinder').hidden = show.beat < OPENING;
  const name = show.beat < OPENING || !s ? '' : show.beat >= show.plan.finale ? 'The finale' : MODELS[design.looks[show.lead].model].name;
  if ($('caption').textContent !== name) $('caption').textContent = name;
}

function end_show() {
  stop_music();
  $('pause').textContent = 'Pause';
  const photos = show.photos;
  draw_spread($('spread'), photos);
  const open = theme.id === 'open';
  $('result_title').textContent = open ? 'What a show' : theme.name;
  if (open) { $('result_stars').innerHTML = ''; $('reviews').innerHTML = '<p>No critics tonight. Just a room full of people clapping for you.</p>'; $('result_note').textContent = ''; }
  else {
    const r = score_show(design, theme, photos);
    const first = !save.stars[theme.id];
    save.stars[theme.id] = Math.max(save.stars[theme.id] || 0, r.stars);
    $('result_stars').innerHTML = stars_html(r.stars);
    $('reviews').innerHTML = write_reviews(design, theme, r, photos).map(function (q) { return '<blockquote><p>' + q.text + '</p><footer>' + q.critic + ', ' + q.paper + '</footer></blockquote>'; }).join('');
    const next = next_theme();
    $('result_note').textContent = first && next ? 'A new invitation has arrived: ' + next.name + '.' : '';
  }
  const best = photos.slice().sort(function (a, b) { return b.score - a.score; })[0];
  if (best) shrink_photo(best.url, function (url) { save.album = [{ name: theme.name, url: url }].concat(save.album).slice(0, 12); keep_save(); });
  save.draft = null; keep_save();
  $('result_next').textContent = 'More invitations';
  $('result_next').onclick = go_home;
  $('result_again').onclick = function () { screen('studio'); go_step('looks'); };
  $('result_replay').onclick = begin_show;
  screen('result');
}

/** @private A smaller copy for the scrapbook. */
function shrink_photo(url, done) { const i = new Image(); i.onload = function () { const c = document.createElement('canvas'); c.width = 256; c.height = 320; c.getContext('2d').drawImage(i, 0, 0, 256, 320); done(c.toDataURL('image/jpeg', 0.8)); }; i.src = url; }

/** @private The magazine spread: the best photo as the cover, the rest beside it. */
function draw_spread(img, photos) {
  const c = document.createElement('canvas');
  const order = photos.map(function (p, i) { return { p: p, i: i }; }).sort(function (a, b) { return b.p.score - a.p.score || a.i - b.i; }).map(function (x) { return x.p; });
  const rest = order.slice(1);
  const rows = Math.ceil(rest.length / 3);
  c.width = 960; c.height = 1410 + rows * 412 + (rows ? 20 : 0);
  const x = c.getContext('2d');
  const all = order.map(function (p) { return new Promise(function (r) { const i = new Image(); i.onload = function () { r(i); }; i.src = p.url; }); });
  Promise.all(all.concat([document.fonts.load('120px Yesteryear')])).then(function (pics) {
    x.fillStyle = '#3b0f3f'; x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = '#d40f7c'; x.fillRect(0, 0, 960, 1410);
    if (order.length) x.drawImage(pics[0], 0, 210, 960, 1200);
    const g = x.createLinearGradient(0, 1130, 0, 1410); g.addColorStop(0, 'rgba(42,6,46,0)'); g.addColorStop(1, 'rgba(42,6,46,.88)'); x.fillStyle = g; x.fillRect(0, 1130, 960, 280);
    x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = '200px Yesteryear, cursive'; x.shadowColor = '#7d0648'; x.shadowOffsetY = 7; x.fillText('Front Row', 480, 172); x.shadowOffsetY = 0; x.shadowColor = 'transparent';
    x.textAlign = 'left'; x.font = '84px Yesteryear, cursive'; x.fillStyle = '#ffe28a'; x.fillText(theme.name, 44, 1318); x.font = '600 32px Figtree, sans-serif'; x.fillStyle = '#fff'; x.fillText(order.length ? order[0].caption : 'You had to be there', 46, 1368);
    rest.forEach(function (p, i) { const px = 20 + (i % 3) * 310, py = 1430 + Math.floor(i / 3) * 412; x.drawImage(pics[i + 1], 0, 0, 640, 720, px, py, 300, 338); x.fillStyle = '#fff'; x.font = '600 21px Figtree, sans-serif'; x.fillText(p.caption, px + 2, py + 368, 296); });
    img.src = c.toDataURL('image/jpeg', 0.9);
    const a = $('spread_save'); if (a) a.href = img.src;
  });
}

/* ---- Running ---- */

/** @private On a slow phone, draw a little less sharply so the show keeps moving. */
let slow = 0, last_frame = 0;
function keep_pace(now) {
  const took = now - last_frame; last_frame = now;
  if (took > 250) return;   // Coming back from another tab
  slow = took > 34 ? slow + 1 : Math.max(0, slow - 1);
  const r = world.renderer, sharp = r.getPixelRatio();
  if (slow > 45 && sharp > 0.8) { r.setPixelRatio(Math.max(0.8, sharp - 0.4)); slow = 0; }
}

function frame(now) {
  requestAnimationFrame(frame);
  keep_pace(now);
  if (document.hidden) { show.last = now; return; }
  const s = document.body.dataset.screen;
  if (s === 'result' || s === 'loading') return;
  fit_world();
  if (s === 'home') run_home(now); else if (s === 'studio') run_studio(now); else if (s === 'show' && show.on) { run_show(now); if (show.on) dress_show(); }
}

// Inside Claude a page cannot start a download, so say how to save the picture instead
if (window.claude || /claude/.test(location.hostname)) { $('spread_save').hidden = true; $('spread_hold').hidden = false; }
load_save();
open_world($('view'));
load_dolls().then(function () { go_home(); requestAnimationFrame(frame); }).catch(function () { $('loading').querySelector('p').textContent = 'The studio could not open. Check your connection and load the page again.'; });
