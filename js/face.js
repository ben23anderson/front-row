/*
 * Paints a doll's face. Every head shares one layout, so eyes, lips and cheeks are always in the same place.
 */

const FACE_SIZE = 1024;

/** @private Mix two colors. t = 0 is all a, 1 is all b. */
function mix(a, b, t) { return '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString(); }

/** @private A soft round patch of color. */
function dab(ctx, x, y, rx, ry, color, strength, turn) {
  const c = new THREE.Color(color);
  const s = c.getStyle().replace('rgb(', '').replace(')', '');
  ctx.save();
  ctx.translate(x * FACE_SIZE, y * FACE_SIZE);
  ctx.rotate(turn || 0);
  ctx.scale(rx * FACE_SIZE, ry * FACE_SIZE);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, 'rgba(' + s + ',' + strength + ')');
  g.addColorStop(0.45, 'rgba(' + s + ',' + strength * 0.72 + ')');
  g.addColorStop(1, 'rgba(' + s + ',0)');
  ctx.fillStyle = g;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

/** @private The eye: white, iris, pupil and two highlights. */
function paint_eye(ctx, color) {
  const S = FACE_SIZE;
  const x = 0.2632 * S, y = 0.9325 * S, r = 0.031 * S;
  ctx.fillStyle = '#fbf7f6';
  ctx.beginPath(); ctx.arc(x, y, 0.066 * S, 0, 7); ctx.fill();
  let g = ctx.createLinearGradient(0, y - 0.05 * S, 0, y);
  g.addColorStop(0, 'rgba(90,60,80,.42)'); g.addColorStop(1, 'rgba(90,60,80,0)');
  ctx.fillStyle = g; ctx.fillRect(x - 0.07 * S, y - 0.07 * S, 0.14 * S, 0.07 * S);
  g = ctx.createLinearGradient(0, y - r, 0, y + r);
  g.addColorStop(0, mix(color, '#100818', 0.55)); g.addColorStop(0.55, color); g.addColorStop(1, mix(color, '#ffffff', 0.45));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  ctx.lineWidth = r * 0.16; ctx.strokeStyle = mix(color, '#0a0612', 0.78); ctx.beginPath(); ctx.arc(x, y, r * 0.94, 0, 7); ctx.stroke();
  ctx.fillStyle = '#120a14'; ctx.beginPath(); ctx.arc(x, y, r * 0.46, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x - r * 0.34, y - r * 0.38, r * 0.23, 0, 7); ctx.fill();
  ctx.globalAlpha = 0.6; ctx.beginPath(); ctx.arc(x + r * 0.34, y + r * 0.42, r * 0.12, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
}

/** @private Run a drawing for the left eye, then mirror it for the right. */
function both_sides(ctx, draw) {
  draw(1);
  ctx.save(); ctx.translate(FACE_SIZE, 0); ctx.scale(-1, 1); draw(-1); ctx.restore();
}

/**
 * Paint a face onto a canvas.
 * face: { skin, eyes, brows, hair }. makeup: { lips, shadow, blush, liner } with colors or null.
 */
function paint_face(canvas, face, makeup) {
  const S = FACE_SIZE;
  canvas.width = canvas.height = S;
  const ctx = canvas.getContext('2d');
  const skin = face.skin;
  const deep = mix(skin, mix(skin, '#6a1c12', 0.75), 0.75);
  ctx.fillStyle = skin; ctx.fillRect(0, 0, S, S);
  // The scalp takes the hair color, so no style ever shows a bald patch
  ctx.save();
  ctx.fillStyle = mix(face.hair, '#000000', 0.25); ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 16;
  const line = [[0, 0.5], [0.13, 0.5], [0.2, 0.44], [0.228, 0.36], [0.262, 0.29], [0.312, 0.285], [0.325, 0.235], [0.352, 0.18], [0.4, 0.142], [0.5, 0.125]];
  ctx.beginPath(); ctx.moveTo(-60, -60);
  line.forEach(function (p) { ctx.lineTo(p[0] * S, p[1] * S); });
  line.slice(0, -1).reverse().forEach(function (p) { ctx.lineTo((1 - p[0]) * S, p[1] * S); });
  ctx.lineTo(S + 60, -60); ctx.closePath(); ctx.fill(); ctx.fill();
  ctx.restore();
  // Soft modeling
  dab(ctx, 0.5, 0.2, 0.12, 0.05, mix(skin, '#ffffff', 0.5), 0.3);
  dab(ctx, 0.5, 0.315, 0.010, 0.05, mix(skin, '#ffffff', 0.5), 0.22);
  dab(ctx, 0.5, 0.352, 0.016, 0.012, mix(skin, '#ffffff', 0.7), 0.4);
  dab(ctx, 0.5, 0.447, 0.05, 0.02, mix(skin, '#ffffff', 0.4), 0.3);
  dab(ctx, 0.5, 0.428, 0.036, 0.008, deep, 0.4);
  both_sides(ctx, function () {
    dab(ctx, 0.478, 0.275, 0.018, 0.032, deep, 0.3);
    dab(ctx, 0.4885, 0.3575, 0.0075, 0.0045, mix(deep, '#300808', 0.6), 0.85);
    dab(ctx, 0.40, 0.345, 0.075, 0.05, '#f0705f', 0.16);
    dab(ctx, 0.432, 0.262, 0.05, 0.022, deep, 0.22);
    dab(ctx, 0.245, 0.33, 0.016, 0.03, deep, 0.35);
  });
  // Makeup
  if (makeup.blush) both_sides(ctx, function () { dab(ctx, 0.386, 0.338, 0.075, 0.038, makeup.blush, 0.44, -0.35); });
  if (makeup.shadow) both_sides(ctx, function () {
    dab(ctx, 0.427, 0.258, 0.056, 0.03, makeup.shadow, 0.95, -0.12);
    dab(ctx, 0.425, 0.266, 0.045, 0.018, makeup.shadow, 0.8);
    dab(ctx, 0.402, 0.268, 0.022, 0.016, mix(makeup.shadow, '#2a1020', 0.5), 0.6);
  });
  // Brows
  both_sides(ctx, function () {
    ctx.strokeStyle = face.brows; ctx.lineCap = 'round';
    [[0.0092, 0.5], [0.0062, 0.9]].forEach(function (w) {
      ctx.globalAlpha = w[1]; ctx.lineWidth = w[0] * S;
      ctx.beginPath(); ctx.moveTo(0.460 * S, 0.2345 * S); ctx.quadraticCurveTo(0.424 * S, 0.2115 * S, 0.386 * S, 0.2350 * S); ctx.stroke();
    });
    ctx.globalAlpha = 1;
  });
  // Lash lines
  both_sides(ctx, function () {
    const wing = makeup.liner || 0;
    ctx.fillStyle = '#1d0f16';
    ctx.beginPath(); ctx.moveTo(0.4575 * S, 0.2835 * S);
    ctx.quadraticCurveTo(0.434 * S, (0.2615 - wing * 0.003) * S, (0.4045 - wing * 0.012) * S, (0.2795 - wing * 0.011) * S);
    ctx.quadraticCurveTo(0.408 * S, 0.281 * S, 0.4055 * S, 0.2835 * S);
    ctx.quadraticCurveTo(0.434 * S, 0.2695 * S, 0.4575 * S, 0.2835 * S); ctx.fill();
    ctx.strokeStyle = 'rgba(60,25,35,.5)'; ctx.lineWidth = 0.0022 * S;
    ctx.beginPath(); ctx.moveTo(0.407 * S, 0.287 * S); ctx.quadraticCurveTo(0.432 * S, 0.3015 * S, 0.456 * S, 0.287 * S); ctx.stroke();
  });
  // Lips
  const lips = makeup.lips || mix(skin, '#c4525a', 0.5);
  const lip = function (grow) {
    ctx.beginPath(); ctx.moveTo((0.4535 - grow) * S, 0.4065 * S);
    ctx.bezierCurveTo(0.472 * S, (0.3945 - grow) * S, 0.487 * S, (0.3885 - grow) * S, 0.5 * S, (0.3935 - grow) * S);
    ctx.bezierCurveTo(0.513 * S, (0.3885 - grow) * S, 0.528 * S, (0.3945 - grow) * S, (0.5465 + grow) * S, 0.4065 * S);
    ctx.bezierCurveTo(0.53 * S, (0.4245 + grow) * S, 0.515 * S, (0.4275 + grow) * S, 0.5 * S, (0.4275 + grow) * S);
    ctx.bezierCurveTo(0.485 * S, (0.4275 + grow) * S, 0.47 * S, (0.4245 + grow) * S, (0.4535 - grow) * S, 0.4065 * S);
  };
  ctx.save(); ctx.shadowColor = lips; ctx.shadowBlur = 5; ctx.fillStyle = lips; lip(0); ctx.fill(); ctx.restore();
  ctx.strokeStyle = mix(lips, '#2a0610', 0.65); ctx.lineWidth = 0.0028 * S; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0.4545 * S, 0.4062 * S); ctx.quadraticCurveTo(0.478 * S, 0.4085 * S, 0.5 * S, 0.4068 * S); ctx.quadraticCurveTo(0.522 * S, 0.4085 * S, 0.5455 * S, 0.4062 * S); ctx.stroke();
  dab(ctx, 0.5, 0.4175, 0.024, 0.0045, '#ffffff', 0.55);
  // Inside of the mouth, then the eyes
  ctx.fillStyle = '#7a2b35'; ctx.fillRect(0, 0.6 * S, 0.19 * S, 0.4 * S);
  paint_eye(ctx, face.eyes);
}
