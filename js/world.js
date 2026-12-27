/*
 * The 3D view: one renderer, one camera, and whichever set we are standing in.
 */

const world = { renderer: null, scene: null, camera: null, env: null, set: null, dolls: [], look_at: new THREE.Vector3(0, 1, 0), fov: 24, light_room: null };

/** Start the renderer on a canvas. */
function open_world(canvas) {
  const r = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFSoftShadowMap;
  world.renderer = r;
  world.scene = new THREE.Scene();
  world.camera = new THREE.PerspectiveCamera(24, 1, 0.1, 60);
  // A small bright room that metal, satin and sequins reflect
  const room = new THREE.Scene();
  room.background = new THREE.Color('#6a4a70');
  [[0, 5, 0, 6, 0.2, 6, '#ffffff', 5], [-5, 1.5, 2, 0.2, 5, 4, '#fff0dc', 4], [5, 1, -1, 0.2, 5, 4, '#ffc0e4', 3], [0, 1, -5, 7, 3, 0.2, '#d8c8ff', 1.6], [0, -4, 0, 9, 0.2, 9, '#8a5068', 0.7]].forEach(function (b) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(b[3], b[4], b[5]), new THREE.MeshBasicMaterial({ color: new THREE.Color(b[6]).multiplyScalar(b[7]) }));
    m.position.set(b[0], b[1], b[2]);
    room.add(m);
  });
  world.env = new THREE.PMREMGenerator(r).fromScene(room, 0.03).texture;
  world.scene.environment = world.env;
}

/** Match the canvas to its box on the page. */
function fit_world() {
  const c = world.renderer.domElement;
  const w = c.clientWidth, h = c.clientHeight;
  if (!w || !h) return;
  const size = world.renderer.getSize(new THREE.Vector2());
  if (size.x !== w || size.y !== h) world.renderer.setSize(w, h, false);
  world.camera.aspect = w / h;
  world.camera.updateProjectionMatrix();
}

/** @private Free the graphics memory of a set we have left. */
function clear_away(group) {
  group.traverse(function (o) {
    if (!o.isMesh && !o.isPoints) return;
    if (o.geometry !== flower_shape) o.geometry.dispose();
    [].concat(o.material).forEach(function (m) { if (m.map) m.map.dispose(); m.dispose(); });
  });
}

/** Move to another set. dark: how much light the reflections give. */
function enter_set(set, background, reflect) {
  if (world.set) { world.scene.remove(world.set.group); clear_away(world.set.group); }
  world.set = set;
  world.scene.add(set.group);
  world.scene.background = new THREE.Color(background);
  world.scene.fog = null;
  world.reflect = reflect;
}

/** Use exactly this many dolls. Extra ones wait off stage. */
function call_dolls(many) {
  while (world.dolls.length < many) { const d = new Doll(); world.dolls.push(d); world.scene.add(d.root); }
  world.dolls.forEach(function (d, i) { d.root.visible = i < many; });
  return world.dolls.slice(0, many);
}

/** Point the camera. ease: how quickly it glides there, 1 is a cut. */
function aim_camera(from, to, fov, ease) {
  const c = world.camera;
  c.position.lerp(from, ease);
  world.look_at.lerp(to, ease);
  world.fov += (fov - world.fov) * ease;
  c.fov = world.fov;
  c.updateProjectionMatrix();
  c.lookAt(world.look_at);
}

/** Draw one frame. */
function draw_world(time, beat) {
  if (world.set) world.set.update(time, beat || 0);
  world.scene.traverse(function (o) { if (o.isMesh) [].concat(o.material).forEach(function (m) { if (m.envMapIntensity !== undefined) m.envMapIntensity = world.reflect; }); });
  world.renderer.render(world.scene, world.camera);
}
