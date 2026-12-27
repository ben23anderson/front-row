/*
 * The live show: who walks when, where the camera goes, and the photos the player takes.
 * Everything is timed in beats, so steps and poses land on the music.
 */

const OPENING = 8;            // Beats of music before the first model
const PHOTOS = 6;             // Pictures on the roll
const POSE_BEATS = [4, 4, 6, 4];

/** @private Wings, then the marks, then back again. s: which side she enters from. */
function route(s) {
  return [[2.9 * s, -5.9], [-0.12, MARKS[0].z], [-0.22, MARKS[1].z], [0, MARKS[2].z], [0.34, MARKS[3].z], [0.2, -4.6], [-2.9 * s, -5.9]];
}

/** Plan a show. Returns every model's phases, in beats. */
function plan_show(design) {
  const walkers = [];
  let start = OPENING;
  design.looks.forEach(function (look, i) {
    const stops = route(i % 2 ? 1 : -1);
    const pace = Math.max(0.42, pack.clips[look.walk].go * 0.5);   // Metres each beat: one loop of a walk is two beats
    const phases = [];
    let at = start, leaves = 0;
    for (let k = 1; k < stops.length; k++) {
      const a = stops[k - 1], b = stops[k];
      const long = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / pace));
      phases.push({ walk: true, from: a, to: b, at: at, long: long, leg: k });
      at += long;
      if (k <= 4) { if (k === 4) leaves = at; phases.push({ walk: false, mark: k - 1, pose: look.poses[k - 1], from: b, to: b, at: at, long: POSE_BEATS[k - 1] }); at += POSE_BEATS[k - 1]; }
    }
    walkers.push({ look: i, start: start, end: at, phases: phases });
    start = leaves - 4;   // The next model steps out while this one is walking back
  });
  const finale = Math.max.apply(null, walkers.map(function (w) { return w.end; })) + 1;
  return { walkers: walkers, finale: finale, end: finale + 26 };
}

/** @private Turn from one heading to another the short way. */
function turn_to(a, b, t) { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * t; }

/** @private Which way she faces during a phase. */
function heading(p) { return p.walk ? Math.atan2(p.to[0] - p.from[0], p.to[1] - p.from[1]) : 0; }

/** Put one model where she should be at a beat. Returns what she is doing, or null if she is off stage. */
function place_walker(doll, walker, look, beat, spb) {
  const i = walker.phases.findIndex(function (p) { return beat < p.at + p.long; });
  doll.root.visible = beat >= walker.start && i >= 0;
  if (!doll.root.visible) return null;
  const p = walker.phases[i];
  const t = Math.min(1, (beat - p.at) / p.long);
  doll.root.position.set(p.from[0] + (p.to[0] - p.from[0]) * t, RUNWAY.high, p.from[1] + (p.to[1] - p.from[1]) * t);
  const before = i ? heading(walker.phases[i - 1]) : heading(p);
  const settle = ease_in((beat - p.at) / 1.1);
  doll.root.rotation.y = turn_to(before, heading(p), settle);
  const c = pack.clips[look.walk];
  doll.play(look.walk, beat / 2 * c.n / c.fps);
  if (!p.walk) {
    const pose = POSES[p.pose];
    const weight = ease_in((beat - p.at) / 0.8) * ease_in((p.at + p.long - beat) / 0.7);
    doll.root.updateMatrixWorld(true);
    strike(doll, p.pose, t, weight, p.long * spb);
    if (pose.turn) doll.root.rotation.y += pose.turn(t);
  }
  doll.settle();
  return { phase: p, t: t, good: !p.walk && t > POSES[p.pose].best[0] && t < POSES[p.pose].best[1] };
}

/** @private The finale: everyone comes down together. */
function place_finale(doll, look, i, many, beat, plan, spb) {
  const side = i - (many - 1) / 2;
  const to = [side * (many > 3 ? 0.40 : 0.62), 2.7 - Math.abs(side) * (many > 3 ? 0.95 : 0.75)];
  const from = [side * 0.55, -5.9];
  const b = beat - plan.finale;
  const long = 14;
  doll.root.visible = b > 0;
  if (b <= 0) return null;
  const t = Math.min(1, b / long);
  doll.root.position.set(from[0] + (to[0] - from[0]) * t, RUNWAY.high, from[1] + (to[1] - from[1]) * t);
  doll.root.rotation.y = 0;
  const c = pack.clips[look.walk];
  doll.play(look.walk, beat / 2 * c.n / c.fps);
  let good = false;
  if (b > long - 0.4) { const k = Math.min(1, (b - long + 0.4) / 12); doll.root.updateMatrixWorld(true); strike(doll, look.poses[2], Math.min(0.8, k), ease_in((b - long + 0.4) / 0.9), 12 * spb); good = k > 0.12; }
  doll.settle();
  return { phase: { walk: !good, mark: 4, pose: look.poses[2] }, t: t, good: good };
}

/* ---- Cameras ---- */

const at3 = function (x, y, z) { return new THREE.Vector3(x, y, z); };

/** @private How wide to open the lens so `tall` metres fit, whatever the shape of the screen. */
function lens(from, to, tall) {
  const aspect = world.camera.aspect;
  const need = tall * Math.max(1, 0.62 / aspect);
  return Math.min(75, 2 * Math.atan(need / 2 / from.distanceTo(to)) * 180 / Math.PI);
}

/** Camera choices the player has during the show. */
const VIEWS = {
  auto: { name: 'Director' },
  front: { name: 'Front row', shot: function (p) { return [at3(0.2, 1.75, Math.min(8.4, p.z + 5.6)), at3(p.x, p.y + 0.98, p.z), 2.4]; } },
  side: { name: 'Side', shot: function (p) { return [at3(4.2, 1.9, p.z + 1.6), at3(p.x, p.y + 0.98, p.z), 2.35]; } },
  close: { name: 'Close-up', shot: function (p) { return [at3(p.x + 0.7, p.y + 1.62, p.z + 3.6), at3(p.x, p.y + 1.52, p.z), 1.05]; } }
};

/** @private The director's cut: a camera for whatever the lead model is doing. */
function direct(state, p) {
  const k = state.phase;
  if (k.walk) {
    if (k.leg === 1) return [at3(0.4, 2.0, 5.4), at3(p.x * 0.5, p.y + 1.1, p.z), 3.1, 'enter'];
    if (k.leg === 2) return [at3(3.6, 1.75, p.z + 3.0), at3(p.x, p.y + 0.98, p.z), 2.5, 'track'];
    if (k.leg === 3) return [at3(-0.55, 1.05, 8.6), at3(p.x, p.y + 0.95, p.z), 2.5, 'low'];
    return [at3(-2.6, 2.3, p.z + 4.6), at3(p.x, p.y + 0.95, p.z), 2.7, 'leave'];
  }
  const t = state.t;
  if (k.mark === 0) return [at3(1.5, 2.0, p.z + 4.6 - t * 0.4), at3(p.x, p.y + 0.98, p.z), 2.35, 'top'];
  if (k.mark === 1) return [at3(-1.3, 1.95, p.z + 3.9), at3(p.x, p.y + 1.18, p.z), 1.75 - t * 0.15, 'middle'];
  if (k.mark === 2) return [at3(0.35, 1.8, p.z + 5.0 - t * 0.5), at3(p.x, p.y + 1.0 + t * 0.12, p.z), 2.35 - t * 0.35, 'end'];
  return [at3(1.2, 1.9, p.z + 4.2), at3(p.x, p.y + 1.05, p.z), 2.1, 'back'];
}

const show = { on: false, plan: null, beat: 0, last: 0, design: null, view: 'auto', cut: '', lead: null, photos: [], paused: false, done: null };

/** Start the show. done() runs when it ends. */
function start_show(design, theme, done) {
  enter_set(build_stage(design), '#180620', 0.5);
  const dolls = call_dolls(design.looks.length);
  design.looks.forEach(function (look, i) { dolls[i].dress(look); });
  Object.assign(show, { on: true, plan: plan_show(design), beat: 0, last: performance.now(), design: design, theme: theme, view: 'auto', cut: '', lead: null, photos: [], paused: false, done: done, clapped: -1 });
}

/** Move the show on and draw it. */
function run_show(now) {
  const design = show.design, plan = show.plan;
  const spb = 60 / music_bpm(design.music);
  if (!show.paused) show.beat += Math.min(0.1, (now - show.last) / 1000) / spb;
  show.last = now;
  const beat = show.beat;
  const states = design.looks.map(function (look, i) {
    return beat >= plan.finale ? place_finale(world.dolls[i], look, i, design.looks.length, beat, plan, spb) : place_walker(world.dolls[i], plan.walkers[i], look, beat, spb);
  });
  // The lead is the newest model on the runway, once she reaches it
  let lead = null;
  states.forEach(function (s, i) { if (s && (lead === null || beat > plan.walkers[i].start + 1.5)) lead = i; });
  if (beat >= plan.finale) lead = Math.floor((design.looks.length - 1) / 2);
  show.lead = lead; show.states = states;

  let shot;
  if (beat < OPENING || lead === null) { const t = Math.min(1, beat / OPENING); shot = [at3(4.6 - t * 4.2, 5.2 - t * 2.6, 10.5 - t * 2), at3(0, 1.9 - t * 0.2, -3.5), 6.2 - t * 1.4, 'opening']; }
  else if (beat >= plan.finale) { const b = beat - plan.finale; shot = b < 9 ? [at3(2.6 - b * 0.2, 2.9, 9.2), at3(0, 1.75, -1.2 + b * 0.1), 4.2, 'finale'] : [at3(0, 1.75, 9.4 - Math.min(1, (b - 9) / 14) * 1.2), at3(0, 1.62, 2.2), 2.75, 'line']; }
  else { const p = world.dolls[lead].root.position; shot = show.view === 'auto' ? direct(states[lead], p) : VIEWS[show.view].shot(p).concat(show.view); }
  const same = shot[3] + (shot[3] === 'finale' || shot[3] === 'line' || shot[3] === 'opening' ? '' : lead) === show.cut;
  aim_camera(shot[0], shot[1], lens(shot[0], shot[1], shot[2]), same ? 0.12 : 1);
  show.cut = shot[3] + (shot[3] === 'finale' || shot[3] === 'line' || shot[3] === 'opening' ? '' : lead);

  // Applause as each model poses at the end
  const pose = states.findIndex(function (s) { return s && !s.phase.walk && s.phase.mark === 2; });
  if (pose >= 0 && show.clapped !== pose && beat < plan.finale) { show.clapped = pose; clap(1.8, 0.10); }
  if (beat >= plan.finale + 14 && show.clapped !== 'all') { show.clapped = 'all'; clap(5, 0.16); fade_music(12 * spb); }

  draw_world(now / 1000, beat);
  if (beat >= plan.end) { show.on = false; show.done(); }
}

/** Take a picture of what the camera sees. Returns { url, look, score, word }, or null if the roll is used up. */
function take_photo() {
  if (show.photos.length >= PHOTOS || show.lead === null) return null;
  draw_world(performance.now() / 1000, show.beat);
  const from = world.renderer.domElement;
  const c = document.createElement('canvas');
  c.width = 640; c.height = 800;
  // Crop the tallest upright picture from the middle of the view
  const h = Math.min(from.height, from.width * 1.25), w = h * 0.8;
  c.getContext('2d').drawImage(from, (from.width - w) / 2, (from.height - h) / 2, w, h, 0, 0, 640, 800);
  const s = show.states[show.lead];
  const finale = show.beat >= show.plan.finale;
  const doll = world.dolls[show.lead];
  // Is she in the frame, and is she facing us?
  const head = new THREE.Vector3().setFromMatrixPosition(doll.bones[doll.by_name.Head].matrixWorld).project(world.camera);
  const seen = Math.abs(head.x) * from.width / 2 < w / 2 && Math.abs(head.y) < 0.96;
  const score = !seen ? 0.2 : s.good ? 1 : s.phase.walk ? 0.45 : 0.65;
  const word = !seen ? 'She slipped out of the frame' : s.good ? (finale ? 'The whole collection!' : 'Caught the pose!') : s.phase.walk ? 'Nice stride' : 'Almost! Hold for the pose';
  const photo = { url: c.toDataURL('image/jpeg', 0.88), look: finale ? -1 : show.lead, score: score, word: word, caption: finale ? 'The finale' : MODELS[show.design.looks[show.lead].model].name + (s.phase.walk ? ', on the move' : ', ' + POSES[s.phase.pose].name.toLowerCase()) };
  show.photos.push(photo);
  return photo;
}

/** Skip to the last bow. */
function skip_show() { show.beat = Math.max(show.beat, show.plan.finale + 10); }
