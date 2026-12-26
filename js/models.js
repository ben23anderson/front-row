/*
 * Front Row: the models, made from pictures.
 * Each model and dress pairing has a walk (18 frames on one sheet) and a close-up, in a white dress with a bare face.
 * A matching data picture says which pixels are dress, print or makeup, so any color can be added in the browser.
 *
 * Data picture: red is how much of the pixel is dress.
 *   On the dress: green holds stripes (high half) and dots (low half), blue holds flowers.
 *   On the face: green is how much makeup, blue says which kind (80 lips, 160 eyeshadow, 240 blush).
 */

const CELL = { w: 280, h: 880, across: 9 };
const CLOSE = { w: 720, h: 900 };
const THUMB = { w: 140, h: 440 };
const FRAMES = 18;
const FEET = 0.95; // How far down each walk frame the floor is

const pictures = {};
const dressed = {};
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

/** @private Dye the dress and paint the makeup on one part of a picture. */
function dye(image, map, x, y, w, h, look) {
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
    const cloth = info[i] / 255;
    if (cloth > 0) {
      const light = px[i + 1] / 255;
      let print = 0;
      let glow = glow_at[px[i + 1]];
      let lit = lit_at[px[i + 1]];
      if (fabric === 'stripes') print = (info[i + 1] >> 4) / 15;
      if (fabric === 'dots') print = (info[i + 1] & 15) / 15;
      if (fabric === 'floral') print = info[i + 2] / 255;
      if (fabric === 'sequins') {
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
        px[i + n] = px[i + n] * (1 - cloth) + value * 255 * cloth;
      }
    } else if (info[i + 1]) {
      const kind = Math.round(info[i + 2] / 80);
      const paint = paints[kind];
      if (!paint) continue;
      const amount = info[i + 1] / 255 * strength[kind];
      const light = (px[i] + px[i + 1] + px[i + 2]) / 765;
      for (let n = 0; n < 3; n++) px[i + n] = Math.min(255, px[i + n] * (1 - amount) + paint[n] * (0.16 + light * 1.3) * 255 * amount);
    }
  }
  out.ctx.putImageData(out.data, 0, 0);
  return out.canvas;
}

/** @private Everything already dyed for a look. Only the last few looks are kept, to save memory. */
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

function art_name(look) { return look.model + '_' + look.dress.item; }

/** One frame of a look's walk, or null while its pictures load. */
function look_frame(look, n) {
  const image = get_picture(art_name(look));
  const map = get_picture(art_name(look) + '_map');
  if (!image || !map) return null;
  const frames = wardrobe_of(look).frames;
  if (!frames[n]) frames[n] = dye(image, map, n % CELL.across * CELL.w, Math.floor(n / CELL.across) * CELL.h, CELL.w, CELL.h, look);
  return frames[n];
}

/** The close-up of a look, or null while its pictures load. */
function look_close(look) {
  const image = get_picture(art_name(look) + '_close');
  const map = get_picture(art_name(look) + '_close_map');
  if (!image || !map) return null;
  const all = wardrobe_of(look);
  if (!all.close) all.close = dye(image, map, 0, 0, CLOSE.w, CLOSE.h, look);
  return all.close;
}

/** A small standing picture of a look, or null while it loads. */
function look_thumb(look) {
  const image = get_picture(art_name(look) + '_thumb');
  const map = get_picture(art_name(look) + '_thumb_map');
  return image && map ? dye(image, map, 0, 0, THUMB.w, THUMB.h, look) : null;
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
