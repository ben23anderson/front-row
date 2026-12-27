/*
 * Front Row: the models, made from pictures.
 * Every model shares one body and one walk, so there is a set of pictures per dress and a set per head.
 * Here the dress is dyed, the skin is matched to the model, the makeup goes on, and the head joins the body.
 *
 * Each picture has a data picture beside it.
 *   Bodies: red is how much of the pixel is cloth: 128 to 255 on the main piece, 1 to 127 on the bottom piece. Green holds stripes (high half) and dots (low half), blue holds flowers.
 *   Heads: green is how much makeup, blue says which kind (80 lips, 160 eyeshadow, 240 blush).
 */

const CELL = { w: 280, h: 880, across: 9 };
const HEAD = { w: 264, h: 318, x: 8, across: 9 }; // x: where the head sits in a walk frame
const THUMB = { w: 140, h: 440, frame: 7 };
const CLOSE = { w: 720, h: 900 };
const FRAMES = 18;
const FEET = 0.95; // How far down each walk frame the floor is

const pictures = {};
const dressed = {};
const portraits = {};
let when_loaded = function () {};
let pictures_failed = false;

/** @private Start loading a picture. Returns it once it is ready. */
function get_picture(name) {
  if (!pictures[name]) {
    const image = new Image();
    pictures[name] = { image: image, ready: false };
    image.onload = function () { pictures[name].ready = true; pictures_failed = false; when_loaded(); };
    image.onerror = function () { pictures_failed = true; setTimeout(function () { delete pictures[name]; }, 3000); };
    image.src = 'art/' + name + '.webp';
  }
  return pictures[name].ready ? pictures[name].image : null;
}

function rgb(hex) { return [1, 3, 5].map(function (i) { return parseInt(hex.slice(i, i + 2), 16) / 255; }); }

/** @private Copy part of a picture into a canvas we can read. */
function cut_out(image, x, y, w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(image, -x, -y);
  return { canvas: canvas, ctx: ctx, data: ctx.getImageData(0, 0, w, h) };
}

/** @private Dye the dress, match the skin and paint the makeup on one part of a picture. Heads already have their own skin. */
function dye(image, map, x, y, w, h, look, skin) {
  const out = cut_out(image, x, y, w, h);
  const px = out.data.data;
  const info = cut_out(map, x, y, w, h).data.data;
  const main = rgb(COLORS[look.dress.color]);
  const second = rgb(COLORS[look.dress.color_2]);
  const fabric = look.dress.fabric;
  const paints = [null, LIPS[look.makeup.lips], SHADOWS[look.makeup.shadow], BLUSH[look.makeup.blush]].map(function (c) { return c && rgb(c); });
  // Light to brightness, worked out once for all 256 levels
  const lit_at = new Float32Array(256);
  const glow_at = new Float32Array(256);
  for (let i = 0; i < 256; i++) {
    const v = i / 255;
    lit_at[i] = fabric === 'satin' ? Math.pow(v, 1.5) * 1.16 : 0.16 + v * 0.88;
    glow_at[i] = fabric === 'satin' ? Math.max(0, v - 0.74) * 1.5 : 0;
  }
  const strength = [0, 0.8, 0.46, 0.2];

  for (let i = 0; i < info.length; i += 4) {
    const bottom = info[i] < 128;
    const cloth = bottom ? info[i] / 127 : (info[i] - 128) / 127;
    if (cloth > 0) {
      const light = px[i + 1] / 255;
      let print = 0;
      let glow = glow_at[px[i + 1]];
      let lit = lit_at[px[i + 1]];
      if (fabric === 'stripes') print = (info[i + 1] >> 4) / 15;
      if (fabric === 'dots') print = (info[i + 1] & 15) / 15;
      if (fabric === 'floral') print = info[i + 2] / 255;
      if (bottom) print = 1; // All second color
      else if (fabric === 'sequins') {
        // Tiny mirrors, two pixels across. The pattern changes every frame, which is what makes it glitter.
        const col = (i / 4 % w) >> 1;
        const row = (i / 4 / w | 0) >> 1;
        const spark = Math.sin(col * 127.1 + row * 311.7 + x * 0.7) * 43758.5453;
        const r = spark - Math.floor(spark);
        lit = light * (0.5 + r * 0.72);
        glow = r > 0.93 ? light * 0.75 : 0;
      }
      for (let n = 0; n < 3; n++) {
        const color = main[n] + (second[n] - main[n]) * print;
        const value = Math.min(1, color * lit + glow * (1 - color * 0.6));
        px[i + n] = px[i + n] * (skin ? skin[n] : 1) * (1 - cloth) + value * 255 * cloth;
      }
    } else if (info[i + 1]) {
      const kind = Math.round(info[i + 2] / 80);
      const paint = paints[kind];
      if (!paint) continue;
      const amount = info[i + 1] / 255 * strength[kind];
      const light = (px[i] + px[i + 1] + px[i + 2]) / 765;
      for (let n = 0; n < 3; n++) px[i + n] = Math.min(255, px[i + n] * (1 - amount) + paint[n] * (0.16 + light * 1.3) * 255 * amount);
    } else if (skin) {
      for (let n = 0; n < 3; n++) px[i + n] = Math.min(255, px[i + n] * skin[n]);
    }
  }
  out.ctx.putImageData(out.data, 0, 0);
  return out.canvas;
}

/** @private Everything already made for a look. Only the last few looks are kept, to save memory. */
function wardrobe_of(look) {
  const key = JSON.stringify([look.model, look.dress, look.makeup.lips, look.makeup.shadow, look.makeup.blush]);
  if (!dressed[key]) {
    const keys = Object.keys(dressed);
    if (keys.length > 5) delete dressed[keys.sort(function (a, b) { return dressed[a].used - dressed[b].used; })[0]];
    dressed[key] = { frames: [], close: null };
  }
  dressed[key].used = performance.now();
  return dressed[key];
}

/** @private The four pictures a look is made from, or null while they load. kind is '' for the walk or '_close'. */
function parts_of(look, kind) {
  const names = ['body_' + look.dress.item + kind, 'body_' + look.dress.item + kind + '_map', 'head_' + look.model + kind, 'head_' + look.model + kind + '_map'];
  const parts = names.map(get_picture);
  return parts.every(Boolean) ? parts : null;
}

/** @private Make one frame of the walk. */
function make_frame(look, n) {
  const parts = parts_of(look, '');
  if (!parts) return null;
  const col = n % CELL.across;
  const row = Math.floor(n / CELL.across);
  const body = dye(parts[0], parts[1], col * CELL.w, row * CELL.h, CELL.w, CELL.h, look, MODELS[look.model].skin);
  body.getContext('2d').drawImage(dye(parts[2], parts[3], col * HEAD.w, row * HEAD.h, HEAD.w, HEAD.h, look), HEAD.x, 0);
  return body;
}

/** @private Make the close-up. */
function make_close(look) {
  const parts = parts_of(look, '_close');
  if (!parts) return null;
  const body = dye(parts[0], parts[1], 0, 0, CLOSE.w, CLOSE.h, look, MODELS[look.model].skin);
  body.getContext('2d').drawImage(dye(parts[2], parts[3], 0, 0, CLOSE.w, CLOSE.h, look), 0, 0);
  return body;
}

/** One frame of a look's walk, or null while its pictures load. */
function look_frame(look, n) {
  const frames = wardrobe_of(look).frames;
  if (!frames[n]) frames[n] = make_frame(look, n);
  return frames[n];
}

/** The close-up of a look, or null while its pictures load. */
function look_close(look) {
  const all = wardrobe_of(look);
  if (!all.close) all.close = make_close(look);
  return all.close;
}

/** A small standing picture of a look, or null while it loads. */
function look_thumb(look) {
  const name = 'body_' + look.dress.item + '_thumb';
  const parts = [name, name + '_map', 'head_' + look.model, 'head_' + look.model + '_map'].map(get_picture);
  if (!parts.every(Boolean)) return null;
  const body = dye(parts[0], parts[1], 0, 0, THUMB.w, THUMB.h, look, MODELS[look.model].skin);
  body.getContext('2d').drawImage(dye(parts[2], parts[3], THUMB.frame * HEAD.w, 0, HEAD.w, HEAD.h, look), HEAD.x / 2, 0, HEAD.w / 2, HEAD.h / 2);
  return body;
}

/** A small portrait for the casting board, made once and kept. */
function look_portrait(look) {
  if (!portraits[look.model]) {
    const close = make_close(look);
    if (!close) return null;
    const small = document.createElement('canvas');
    small.width = small.height = 260;
    const ctx = small.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(close, 130, 10, 460, 460, 0, 0, 260, 260);
    portraits[look.model] = small;
  }
  return portraits[look.model];
}

/** Get one more picture of these looks ready. Returns true when there is nothing left to do. */
function prepare_looks(looks) {
  for (let i = 0; i < looks.length; i++) {
    const all = wardrobe_of(looks[i]);
    if (!all.close) { look_close(looks[i]); return false; }
    for (let n = 0; n < FRAMES; n++) if (!all.frames[n]) { look_frame(looks[i], n); return false; }
  }
  return true;
}

/** The frame of the walk for a beat of the music. A foot lands on every beat. */
function walk_frame(beat) { return (Math.floor(beat / 2 * FRAMES) + 3) % FRAMES; }
