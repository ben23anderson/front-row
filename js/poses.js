/*
 * Walks and poses. Walks and some poses are recorded movements.
 * The rest are drawn here by saying where the hips, head and hands should go; the arms and legs work out the rest.
 */

const WALKS = {
  'self-assured': { name: 'Confident' }, glam: { name: 'Glamorous' }, cool: { name: 'Cool' }, easy: { name: 'Easygoing' }, classic: { name: 'Classic' },
  slow: { name: 'Slow and grand' }, stroll: { name: 'Stroll' }, bouncy: { name: 'Bouncy' }
};

/** @private Turn a bone so the joint `from` points at `to`. All in world space. */
function aim(bone, from, to) {
  const a = new THREE.Vector3().setFromMatrixPosition(bone.matrixWorld);
  const now = from.clone().sub(a).normalize();
  const want = to.clone().sub(a).normalize();
  const turn = new THREE.Quaternion().setFromUnitVectors(now, want);
  const world = bone.getWorldQuaternion(new THREE.Quaternion()).premultiply(turn);
  bone.quaternion.copy(bone.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(world));
  bone.updateMatrixWorld(true);
}

/** @private Bend a limb so its end reaches a point. bend: the way the elbow or knee points. */
function reach(doll, names, target, bend) {
  const b = names.map(function (n) { return doll.bones[doll.by_name[n]]; });
  const at = function (o) { return new THREE.Vector3().setFromMatrixPosition(o.matrixWorld); };
  const goal = doll.root.localToWorld(target.clone());
  const pole = bend.clone().applyQuaternion(doll.root.getWorldQuaternion(new THREE.Quaternion()));
  const p = b.map(at);
  const upper = p[0].distanceTo(p[1]), lower = p[1].distanceTo(p[2]);
  const line = goal.clone().sub(p[0]);
  const far = Math.min(line.length(), (upper + lower) * 0.999);
  line.normalize();
  const along = (upper * upper - lower * lower + far * far) / (2 * far);
  const out = Math.sqrt(Math.max(0, upper * upper - along * along));
  pole.addScaledVector(line, -pole.dot(line)).normalize();
  const elbow = p[0].clone().addScaledVector(line, along).addScaledVector(pole, out);
  aim(b[0], p[1], elbow);
  aim(b[1], at(b[2]), p[0].clone().addScaledVector(line, far));
}

/** @private Turn a bone by angles around the doll's own axes: x nods, y turns, z tilts. */
function lean(doll, name, x, y, z) {
  const bone = doll.bones[doll.by_name[name]];
  const root = doll.root.getWorldQuaternion(new THREE.Quaternion());
  const turn = root.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z))).multiply(root.clone().invert());
  const world = bone.getWorldQuaternion(new THREE.Quaternion()).premultiply(turn);
  bone.quaternion.copy(bone.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(world));
  bone.updateMatrixWorld(true);
}

const V = function (x, y, z) { return new THREE.Vector3(x, y, z); };

/** @private Stand with the weight on one hip. side 1 is her left. */
function stand(doll, side, amount, wide) {
  const feet = ['L Foot', 'R Foot'].map(function (n) { return doll.root.worldToLocal(new THREE.Vector3().setFromMatrixPosition(doll.bones[doll.by_name[n]].matrixWorld)); });
  const hip = doll.bones[0];
  hip.position.x += 0.045 * side * amount;
  hip.position.y -= 0.012 * amount;
  doll.root.updateMatrixWorld(true);
  lean(doll, 'Pelvis', 0, 0, 0.09 * side * amount);
  lean(doll, 'Spine1', 0, 0, -0.10 * side * amount);
  lean(doll, 'Spine2', -0.03, 0, -0.06 * side * amount);
  const step = wide || 0;
  const y = (feet[0].y + feet[1].y) / 2;
  const free = side > 0 ? 1 : 0;
  const goal = [V(0.075 + step, y, -0.055), V(-0.075 - step, y, -0.055)];
  goal[free].z += 0.13 * amount; goal[free].x *= 1.25; goal[free].y += 0.015 * amount;
  goal[1 - free].x += 0.02 * side * amount;
  reach(doll, ['L Thigh', 'L Calf', 'L Foot'], goal[0], V(0.12, 0, 1));
  reach(doll, ['R Thigh', 'R Calf', 'R Foot'], goal[1], V(-0.12, 0, 1));
}

const LEFT_ARM = ['L UpperArm', 'L Forearm', 'L Hand'];
const RIGHT_ARM = ['R UpperArm', 'R Forearm', 'R Hand'];

/** @private A point beside a bone, in her own space. Moves with her. */
function near(doll, bone, x, y, z) {
  const p = doll.root.worldToLocal(new THREE.Vector3().setFromMatrixPosition(doll.bones[doll.by_name[bone]].matrixWorld));
  return p.add(V(x, y, z));
}

/** @private Hand on a hip. s: 1 for left. */
function on_hip(doll, s) {
  reach(doll, s > 0 ? LEFT_ARM : RIGHT_ARM, near(doll, 'Spine', 0.158 * s, 0.018, 0.035), V(s, 0, -0.55));
  const hand = doll.bones[doll.by_name[s > 0 ? 'L Hand' : 'R Hand']];
  const tip = new THREE.Vector3().setFromMatrixPosition(doll.bones[doll.by_name[s > 0 ? 'L Finger2' : 'R Finger2']].matrixWorld);
  aim(hand, tip, doll.root.localToWorld(near(doll, 'Spine', 0.095 * s, -0.045, 0.14)));
}

/** @private Point the fingers of a hand toward a point. */
function point_hand(doll, s, target) {
  const hand = doll.bones[doll.by_name[s > 0 ? 'L Hand' : 'R Hand']];
  aim(hand, new THREE.Vector3().setFromMatrixPosition(doll.bones[doll.by_name[s > 0 ? 'L Finger2' : 'R Finger2']].matrixWorld), doll.root.localToWorld(target.clone()));
}

const ease_in = function (t) { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };

/*
 * The poses. t runs from 0 to 1. turn(t): how far she turns on the spot. clip: a recorded movement to play, from `from` seconds.
 * best: when to take the photo.
 */
const POSES = {
  hip: { name: 'Hand on hip', best: [0.25, 0.9], set: function (d) { stand(d, -1, 1); on_hip(d, -1); reach(d, LEFT_ARM, near(d, 'Pelvis', 0.24, -0.13, 0.05), V(0.5, 0, -1)); lean(d, 'Head', 0.02, 0.16, 0.08); } },
  power: { name: 'Power stance', best: [0.25, 0.9], set: function (d) { stand(d, 1, 0.2, 0.09); on_hip(d, 1); on_hip(d, -1); lean(d, 'Head', -0.07, 0, 0); } },
  shoulder: { name: 'Over the shoulder', best: [0.35, 0.85], turn: function (t) { return 2.45 * (t < 0.3 ? ease_in(t / 0.3) : 1 - ease_in((t - 0.82) / 0.18)); }, set: function (d, t) { const k = t < 0.3 ? ease_in(t / 0.3) : 1 - ease_in((t - 0.82) / 0.18); stand(d, 1, 1); on_hip(d, 1); reach(d, RIGHT_ARM, near(d, 'Pelvis', -0.23, -0.12, 0.03), V(-0.5, 0, -1)); lean(d, 'Spine2', 0, -0.45 * k, 0); lean(d, 'Neck', 0, -0.55 * k, 0); lean(d, 'Head', 0.05, -0.62 * k, 0.06); } },
  spin: { name: 'Twirl', best: [0.68, 0.96], turn: function (t) { return Math.PI * 4 * ease_in(t / 0.68); }, set: function (d, t) { const k = Math.sin(Math.min(1, t / 0.68) * Math.PI); stand(d, -1, 1 - k); reach(d, LEFT_ARM, near(d, 'Spine2', 0.30 + 0.12 * k, -0.22 + 0.22 * k, 0.10), V(0.4, -1, -0.4)); reach(d, RIGHT_ARM, near(d, 'Spine2', -0.30 - 0.12 * k, -0.22 + 0.22 * k, 0.10), V(-0.4, -1, -0.4)); } },
  kiss: { name: 'Blow a kiss', best: [0.4, 0.85], set: function (d, t) { stand(d, 1, 0.9); on_hip(d, 1); const k = ease_in((t - 0.35) / 0.25); reach(d, RIGHT_ARM, near(d, 'Head', -0.025 - 0.11 * k, 0.06 - 0.03 * k, 0.17 + 0.24 * k), V(-0.8, -1, 0)); point_hand(d, -1, near(d, 'Head', -0.01 - 0.15 * k, 0.16 + 0.02 * k, 0.14 + 0.46 * k)); lean(d, 'Head', 0.05 - 0.1 * k, 0, 0.10); } },
  wave: { name: 'Wave hello', best: [0.25, 0.8], clip: 'wave', from: 0.7 },
  hair: { name: 'Hair flip', best: [0.3, 0.8], set: function (d, t) { stand(d, -1, 1); on_hip(d, -1); const k = ease_in((t - 0.4) / 0.2); reach(d, LEFT_ARM, near(d, 'Head', 0.105 + 0.12 * k, 0.12 + 0.03 * k, 0.0 - 0.03 * k), V(1, -0.2, 0.2)); point_hand(d, 1, near(d, 'Head', 0.09 + 0.24 * k, 0.24, -0.10)); lean(d, 'Head', -0.05, -0.18, -0.16); } },
  stars: { name: 'Arms up', best: [0.25, 0.85], set: function (d) { stand(d, 1, 0.5, 0.03); reach(d, LEFT_ARM, near(d, 'Head', 0.34, 0.33, 0.03), V(1, 0, -0.2)); reach(d, RIGHT_ARM, near(d, 'Head', -0.34, 0.33, 0.03), V(-1, 0, -0.2)); point_hand(d, 1, near(d, 'Head', 0.42, 0.5, 0.03)); point_hand(d, -1, near(d, 'Head', -0.42, 0.5, 0.03)); lean(d, 'Head', -0.12, 0, 0); } },
  frame: { name: 'Vogue', best: [0.25, 0.9], set: function (d) { stand(d, -1, 1); reach(d, LEFT_ARM, near(d, 'Head', 0.075, 0.27, 0.02), V(1, 0.3, 0.1)); point_hand(d, 1, near(d, 'Head', -0.09, 0.30, 0.02)); reach(d, RIGHT_ARM, near(d, 'Head', -0.13, 0.03, 0.11), V(-1, -0.4, 0.1)); point_hand(d, -1, near(d, 'Head', -0.09, 0.21, 0.10)); lean(d, 'Head', 0, 0.12, 0.05); } },
  heart: { name: 'Hand on heart', best: [0.25, 0.9], set: function (d) { stand(d, 1, 0.8); reach(d, RIGHT_ARM, near(d, 'Spine2', 0.015, 0.02, 0.155), V(-1, -0.6, 0)); point_hand(d, -1, near(d, 'Spine2', 0.15, 0.06, 0.15)); reach(d, LEFT_ARM, near(d, 'Pelvis', 0.25, -0.10, 0.02), V(0.5, 0, -1)); lean(d, 'Head', 0.07, 0.05, -0.12); } },
  crossed: { name: 'Arms crossed', best: [0.25, 0.9], set: function (d) { stand(d, -1, 0.9); reach(d, LEFT_ARM, near(d, 'Spine1', -0.10, 0.03, 0.165), V(1, -0.7, 0.1)); point_hand(d, 1, near(d, 'Spine1', -0.22, 0.05, 0.10)); reach(d, RIGHT_ARM, near(d, 'Spine1', 0.105, 0.055, 0.195), V(-1, -0.7, 0.1)); point_hand(d, -1, near(d, 'Spine1', 0.22, 0.09, 0.13)); lean(d, 'Head', -0.05, -0.14, 0); } },
  curtsy: { name: 'Curtsy', best: [0.3, 0.75], set: function (d, t) { const k = Math.sin(ease_in(t) * Math.PI); const hip = d.bones[0]; stand(d, 1, 0.3); hip.position.y -= 0.13 * k; hip.position.z -= 0.03 * k; d.root.updateMatrixWorld(true); reach(d, ['L Thigh', 'L Calf', 'L Foot'], V(0.05, 0.115, -0.02), V(0.6, 0, 1)); reach(d, ['R Thigh', 'R Calf', 'R Foot'], V(0.02, 0.13, -0.24), V(-0.3, 0, 1)); reach(d, LEFT_ARM, near(d, 'Pelvis', 0.36, -0.10, 0.08), V(0.6, 0.2, -1)); reach(d, RIGHT_ARM, near(d, 'Pelvis', -0.36, -0.10, 0.08), V(-0.6, 0.2, -1)); lean(d, 'Spine1', 0.16 * k, 0, 0); lean(d, 'Head', 0.16 * k, 0, 0.06); } },
  dance: { name: 'Dance', best: [0.15, 0.95], clip: 'dance', from: 2 },
  cheer: { name: 'Cheer', best: [0.2, 0.85], clip: 'cheer', from: 0.4 },
  laugh: { name: 'Laugh', best: [0.2, 0.85], clip: 'laugh', from: 0.5 },
  peek: { name: 'Peek over shades', best: [0.25, 0.9], set: function (d) { stand(d, 1, 1); on_hip(d, 1); reach(d, RIGHT_ARM, near(d, 'Head', -0.115, 0.075, 0.115), V(-1, -0.5, 0)); point_hand(d, -1, near(d, 'Head', -0.075, 0.21, 0.09)); lean(d, 'Head', 0.17, 0.1, 0.05); } }
};

/** Put a doll in a pose. t: 0 to 1 through the pose. weight blends it in from standing or walking. */
function strike(doll, pose, t, weight, seconds) {
  const p = POSES[pose];
  const before = weight < 1 ? doll.bones.map(function (b) { return b.quaternion.clone(); }) : null;
  const hip = weight < 1 ? doll.bones[0].position.clone() : null;
  if (p.clip) doll.play(p.clip, p.from + t * seconds);
  else { doll.play('breathe', t * seconds + 1); doll.root.updateMatrixWorld(true); p.set(doll, t); }
  if (!before) return;
  doll.bones.forEach(function (b, i) { b.quaternion.slerpQuaternions(before[i], b.quaternion.clone(), weight); });
  doll.bones[0].position.lerpVectors(hip, doll.bones[0].position.clone(), weight);
}
