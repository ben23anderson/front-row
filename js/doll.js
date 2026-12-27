/*
 * The dolls: one skeleton, one body, and separate 3D pieces for heads, hair, clothes and shoes.
 * Pieces share the skeleton, so anything can be worn with anything and everything moves together.
 */

const LOW = -1.2;   // Positions are packed as 16-bit numbers between LOW and LOW + SPAN metres
const SPAN = 3.6;
let pack = null;    // The index of everything in doll.txt
let bin = null;
const shapes = {};  // Unpacked geometry, by piece name
const pictures = {};

/** Load the packed models. Resolves when the first doll can be drawn. */
async function load_dolls() {
  const [info, data] = await Promise.all([fetch('art/doll.json').then(function (r) { return r.json(); }), fetch('art/doll.txt').then(function (r) { return r.text(); })]);
  pack = info;
  // The models are stored as base64 text, because some hosts will not serve a plain binary file
  const text = atob(data);
  const bytes = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i);
  bin = bytes.buffer;
}

/** Load a picture once. Calls ready() when it arrives. */
function load_picture(name, ready) {
  let p = pictures[name];
  if (!p) {
    p = pictures[name] = { image: new Image(), waiting: [], done: false };
    p.image.onload = function () { p.done = true; p.waiting.forEach(function (f) { f(p.image); }); p.waiting = []; };
    p.image.src = 'art/' + name + '.webp';
  }
  if (p.done) ready(p.image); else p.waiting.push(ready);
}

/** @private Unpack one piece. */
function get_shape(name) {
  if (shapes[name]) return shapes[name];
  const m = pack.meshes[name];
  if (!m) return null;
  const g = new THREE.BufferGeometry();
  const p16 = new Uint16Array(bin, m.p, m.n * 3);
  const p = new Float32Array(m.n * 3);
  for (let i = 0; i < p.length; i++) p[i] = LOW + p16[i] / 65535 * SPAN;
  const u16 = new Uint16Array(bin, m.u, m.n * 2);
  const u = new Float32Array(m.n * 2);
  for (let i = 0; i < u.length; i++) u[i] = u16[i] / 65535 * 3 - 1;
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(bin, m.m, m.n * 3), 3, true));
  g.setAttribute('uv', new THREE.BufferAttribute(u, 2));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(bin, m.b, m.n * 4), 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(bin, m.w, m.n * 4), 4, true));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(bin, m.i, m.t * 3), 1));
  shapes[name] = g;
  if (name.startsWith('head_') && name !== 'head_clara') g.setIndex(tidy_head(g));
  return g;
}

/**
 * @private Some heads still carry scraps of the hair they came with. Leave out every triangle that sticks out from a clean head
 * behind the face. The clean head is drawn just inside, so no gap shows (see back_of_head).
 */
function tidy_head(g) {
  const clean = get_shape('head_clara').attributes.position.array;
  const out = get_shape('head_clara').attributes.normal.array;
  const p = g.attributes.position.array;
  const n = p.length / 3;
  const bad = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2];
    if (Math.abs(x) < 0.066 && z > 0.045 && y < 1.83) continue;
    let near = 1, at = 0;
    for (let k = 0; k < clean.length; k += 3) { const a = clean[k] - x, b = clean[k + 1] - y, c = clean[k + 2] - z, d = a * a + b * b + c * c; if (d < near) { near = d; at = k; } }
    const lift = ((x - clean[at]) * out[at] + (y - clean[at + 1]) * out[at + 1] + (z - clean[at + 2]) * out[at + 2]) / 127;
    if (y > 1.60 && lift > 0.007 || near > 0.03 * 0.03) bad[i] = 1;
  }
  const all = g.index.array, kept = [];
  for (let t = 0; t < all.length; t += 3) if (!bad[all[t]] && !bad[all[t + 1]] && !bad[all[t + 2]]) kept.push(all[t], all[t + 1], all[t + 2]);
  return kept;
}

/** @private The clean head without the middle of the face. */
function back_of_head() {
  if (shapes.back) return shapes.back;
  const g = get_shape('head_clara'), p = g.attributes.position.array, all = g.index.array, kept = [];
  const back = function (i) { const y = p[i * 3 + 1]; return !(Math.abs(p[i * 3]) < 0.058 && y > 1.62 && y < 1.80 && p[i * 3 + 2] > 0.02); };
  for (let t = 0; t < all.length; t += 3) if (back(all[t]) && back(all[t + 1]) && back(all[t + 2])) kept.push(all[t], all[t + 1], all[t + 2]);
  const out = new THREE.BufferGeometry();
  Object.keys(g.attributes).forEach(function (a) { out.setAttribute(a, g.attributes[a]); });
  out.setIndex(kept);
  shapes.back = out;
  return out;
}

/* How far back each layer is drawn, in metres. Skin sits behind clothes and inner clothes behind outer ones, so nothing pokes through when she bends. */
const DEPTH = { back: 0.042, body: 0.03, head: 0.03, bottom: 0.018, top: 0.010, dress: 0.010, shoes: 0.012, jacket: 0 };
const TUCKED = ['bottom_flared', 'bottom_maxi'];   // These go over the top instead of under it

/** @private Draw a material as if it were a little further away. The picture does not change, only what covers what. */
function set_back(material, metres) {
  material.onBeforeCompile = function (s) {
    s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvec4 pushed = projectionMatrix * (mvPosition - vec4(0.0, 0.0, ' + metres.toFixed(4) + ', 0.0));\ngl_Position.z = pushed.z / pushed.w * gl_Position.w;');
  };
  material.customProgramCacheKey = function () { return 'back' + metres; };
  return material;
}

/** @private A copy of a piece without the triangles that other pieces hide, so nothing pokes through. */
function visible_shape(name, over) {
  const g = get_shape(name);
  const m = pack.meshes[name];
  const masks = over.map(function (o) { return pack.covers[name + '>' + o]; }).filter(function (at) { return at !== undefined; }).map(function (at) { return new Uint8Array(bin, at, Math.ceil(m.t / 8)); });
  if (!masks.length) return g;
  const all = g.index.array;
  const kept = [];
  const hips = name === 'body' && over.some(function (o) { return o.startsWith('bottom'); });   // A top always reaches her hips, so the band of skin under the waist never shows
  const p = g.attributes.position.array, bone = g.attributes.skinIndex.array;
  for (let t = 0; t < m.t; t++) {
    const v = all[t * 3];
    if (hips && p[v * 3 + 1] > 0.93 && p[v * 3 + 1] < 1.07 && !/Arm|Hand|Finger|Forearm/.test(pack.bones[bone[v * 4]].name)) continue;
    if (masks.some(function (k) { return k[t >> 3] >> (t & 7) & 1; })) continue;
    kept.push(all[t * 3], all[t * 3 + 1], all[t * 3 + 2]);
  }
  const out = new THREE.BufferGeometry();
  Object.keys(g.attributes).forEach(function (a) { out.setAttribute(a, g.attributes[a]); });
  out.setIndex(kept);
  return out;
}

/** One doll on a skeleton of her own. */
class Doll {
  constructor() {
    this.root = new THREE.Group();
    this.bones = pack.bones.map(function (b) { const o = new THREE.Bone(); o.name = b.name; return o; });
    this.by_name = {};
    this.rest_turn = pack.bones.map(function (b) { return new THREE.Quaternion().fromArray(b.turn); });
    this.rest_at = pack.bones.map(function (b) { return new THREE.Vector3().fromArray(b.at); });
    const inverses = [];
    pack.bones.forEach(function (b, i) {
      const bone = this.bones[i];
      this.by_name[b.name] = i;
      inverses.push(new THREE.Matrix4().compose(this.rest_at[i], this.rest_turn[i], new THREE.Vector3(1, 1, 1)).invert());
      if (b.parent < 0) { this.root.add(bone); bone.position.copy(this.rest_at[i]); bone.quaternion.copy(this.rest_turn[i]); return; }
      const back = this.rest_turn[b.parent].clone().invert();
      this.bones[b.parent].add(bone);
      bone.position.copy(this.rest_at[i]).sub(this.rest_at[b.parent]).applyQuaternion(back);
      bone.quaternion.copy(back).multiply(this.rest_turn[i]);
    }, this);
    this.skeleton = new THREE.Skeleton(this.bones, inverses);
    this.meshes = {};
    this.things = {};
    this.worn = {};
  }

  /** Put a piece on, or change it. */
  put_on(slot, geometry, material) {
    this.take_off(slot);
    if (slot === 'shoes' && ['heels', 'pumps', 'flats'].some(function (n) { const s = shapes['shoes_' + n]; return s && s.attributes.position === geometry.attributes.position; })) set_back(material, 0.024);   // Low shoes show some ankle, which goes under the trousers
    else if (slot in DEPTH) set_back(material, slot === 'bottom' && TUCKED.some(function (n) { return shapes[n] && geometry.attributes.position === shapes[n].attributes.position; }) ? 0.004 : DEPTH[slot]);
    const mesh = new THREE.SkinnedMesh(geometry, material);
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.bind(this.skeleton, new THREE.Matrix4());
    this.root.add(mesh);
    this.meshes[slot] = mesh;
    return mesh;
  }

  take_off(slot) {
    if (!this.meshes[slot]) return;
    this.root.remove(this.meshes[slot]);
    delete this.meshes[slot];
  }

  /** @private Which clothes each layer sits under, so hidden parts can be left out. */
  static layers(wear) {
    const mesh = function (slot) { return wear[slot] ? SLOTS[slot].items[wear[slot].item].mesh : null; };
    const main = wear.dress ? [mesh('dress')] : [mesh('top'), mesh('bottom')];
    return { mesh: mesh, all: main.concat([mesh('jacket'), mesh('shoes')]).filter(Boolean) };
  }

  /** Dress her. Only what changed since last time is rebuilt. part: 'form' shows a dressmaker's mannequin instead of a model. */
  dress(look, form) {
    const wear = look.wear;
    const who = MODELS[look.model] || null;
    const layers = Doll.layers(wear);
    const skin = form || !who ? '#d9c3a9' : who.skin;
    const now = {};
    now.body = JSON.stringify([skin, layers.all]);
    if (this.changed('body', now.body)) this.put_on('body', visible_shape('body', layers.all), new THREE.MeshStandardMaterial({ color: skin, roughness: form ? 0.9 : 0.6 }));

    ['dress', 'top', 'bottom', 'jacket', 'shoes'].forEach(function (slot) {
      const worn = wear[slot] && !(wear.dress && (slot === 'top' || slot === 'bottom')) ? wear[slot] : null;
      if (!worn) { this.take_off(slot); this.changed(slot, ''); this.changed(slot + '_cloth', ''); return; }
      const over = layers.all.filter(function (m) { return m !== layers.mesh(slot); });
      const look_key = JSON.stringify([worn, skin]);
      const new_shape = this.changed(slot, JSON.stringify([worn.item, over]));
      const new_cloth = this.changed(slot + '_cloth', look_key);
      if (!new_shape && !new_cloth) return;
      const material = new_cloth || !this.meshes[slot] ? cloth_material(layers.mesh(slot), worn, skin) : this.meshes[slot].material;
      this.put_on(slot, visible_shape(layers.mesh(slot), over), material);
    }, this);

    Object.keys(MAKE).forEach(function (slot) {
      const worn = wear[slot];
      const on = slot === 'belt' ? [layers.mesh(wear.dress ? 'dress' : 'top') || 'body'] : [];
      if (!this.changed(slot, worn ? JSON.stringify([worn.item, worn.color, on]) : '')) return;
      (this.things[slot] || []).forEach(function (o) { o.removeFromParent(); });
      this.things[slot] = worn ? MAKE[slot](worn.item, COLORS[worn.color], on).map(function (part) { return this.hang(part[0], part[1], part[2]); }, this) : [];
    }, this);

    if (form || !who) {
      if (this.changed('head', 'form')) { this.put_on('head', get_shape('head_clara'), new THREE.MeshStandardMaterial({ color: skin, roughness: 0.9 })); ['hair0', 'hair1', 'back'].forEach(function (s) { this.take_off(s); }, this); this.changed('hair', ''); }
      return;
    }
    const hair = HAIR_COLORS[look.hair_color];
    if (this.changed('head', JSON.stringify([look.model, look.hair_color, look.makeup]))) {
      if (!this.face) this.face = document.createElement('canvas');
      const m = look.makeup;
      paint_face(this.face, { skin: skin, eyes: who.eyes, brows: mix(hair, '#2a1512', 0.45), hair: hair }, { lips: LIPS[m.lips], shadow: SHADOWS[m.shadow], blush: BLUSH[m.blush], liner: m.liner });
      const map = canvas_texture(this.face);
      map.anisotropy = 8;
      this.put_on('head', get_shape('head_' + look.model), new THREE.MeshStandardMaterial({ map: map, roughness: 0.52 }));
      this.put_on('back', back_of_head(), new THREE.MeshStandardMaterial({ map: map, roughness: 0.52 }));
    }
    if (this.changed('hair', JSON.stringify([look.hair, look.hair_color, Boolean(wear.hat && ['sun', 'beret', 'beanie'].includes(wear.hat.item))]))) {
      this.take_off('hair0'); this.take_off('hair1');
      get_hair(look.hair, this.by_name).forEach(function (g, i) { this.put_on('hair' + i, g, new THREE.MeshStandardMaterial({ color: hair, map: strand_picture(), roughness: 0.4, side: THREE.DoubleSide })); }, this);
    }
  }

  /** @private True if this part is different from the last time. */
  changed(part, key) {
    if (this.worn[part] === key) return false;
    this.worn[part] = key;
    return true;
  }

  /** @private Fix something to a bone. It is modeled in the resting pose. swings: it hangs straight down from her hand. */
  hang(bone, object, swings) {
    const i = this.by_name[bone];
    const holder = new THREE.Group();
    if (swings) { this.root.add(holder); holder.userData.hand = this.bones[i]; } else { this.bones[i].add(holder); holder.matrixAutoUpdate = false; holder.matrix.copy(this.skeleton.boneInverses[i]); }
    object.traverse(function (o) { o.castShadow = true; });
    holder.add(object);
    return holder;
  }

  /** Let bags hang straight. Call after every change of pose. */
  settle() {
    (this.things.bag || []).forEach(function (h) {
      this.root.updateMatrixWorld(true);
      h.position.setFromMatrixPosition(h.userData.hand.matrixWorld);
      this.root.worldToLocal(h.position);
      const k = Doll.v.setFromMatrixPosition(this.bones[this.by_name['R Finger2']].matrixWorld);
      this.root.worldToLocal(k);
      h.position.lerp(k, 0.9);
      h.position.y -= 0.02;
    }, this);
  }

  /** Set every joint from a recorded movement, at a time in seconds. weight blends it over the current pose. */
  play(name, time, weight) {
    const c = pack.clips[name];
    const q = new Int16Array(bin, c.q, c.n * this.bones.length * 4);
    const p = new Float32Array(bin, c.p, c.n * 3);
    let f = time * c.fps;
    f = c.loop ? (f % c.n + c.n) % c.n : Math.min(Math.max(f, 0), c.n - 1);
    const a = Math.floor(f);
    const b = c.loop ? (a + 1) % c.n : Math.min(a + 1, c.n - 1);
    const t = f - a;
    const n = this.bones.length;
    const qa = Doll.qa, qb = Doll.qb;
    for (let i = 0; i < n; i++) {
      qa.fromArray(q, (a * n + i) * 4).normalize();
      qb.fromArray(q, (b * n + i) * 4).normalize();
      qa.slerp(qb, t);
      if (weight === undefined || weight >= 1) this.bones[i].quaternion.copy(qa); else this.bones[i].quaternion.slerp(qa, weight);
    }
    const w = weight === undefined ? 1 : weight;
    const hip = this.bones[0].position;
    for (let k = 0; k < 3; k++) { const v = p[a * 3 + k] * (1 - t) + p[b * 3 + k] * t; hip.setComponent(k, hip.getComponent(k) * (1 - w) + v * w); }
  }
}
Doll.qa = new THREE.Quaternion();
Doll.qb = new THREE.Quaternion();
Doll.v = new THREE.Vector3();
