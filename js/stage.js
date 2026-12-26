/*
 * Front Row: draws the runway, backdrop, lights, crowd and effects.
 * Positions on the runway use x (-1 to 1, side to side) and d (1 is right at the front, 3 is the back).
 */

/** Screen measurements for a stage of this size. */
function stage_view(w, h) {
  const horizon = h * 0.33;
  const front = h * 0.93;
  return { w: w, h: h, horizon: horizon, front: front, half: Math.min(w * 0.36, h * 0.34), figure: h * 0.66 / 460, back_y: horizon + (front - horizon) / 3.3 };
}

/** Turn a runway position into a screen point and scale. */
function project(view, x, d) {
  return { x: view.w / 2 + x * view.half / d, y: view.horizon + (view.front - view.horizon) / d, scale: view.figure / d };
}

/** @private Repeatable scatter: the same i always gives the same number from 0 to 1. */
function scatter(i) {
  const v = Math.sin(i * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v);
}

/** @private Trace a list of runway points as a path. */
function trace(ctx, view, points) {
  ctx.beginPath();
  points.forEach(function (p) { const q = project(view, p[0], p[1]); ctx.lineTo(q.x, q.y); });
  ctx.closePath();
}

/** @private Outline of the runway for each shape. */
function runway_outline(shape) {
  if (shape === 'tee') return [[-0.62, 3.3], [0.62, 3.3], [0.62, 1.32], [1.12, 1.32], [1.12, 0.93], [-1.12, 0.93], [-1.12, 1.32], [-0.62, 1.32]];
  if (shape === 'diamond') return [[-0.62, 3.3], [0.62, 3.3], [0.62, 1.55], [1.15, 1.16], [0.5, 0.92], [-0.5, 0.92], [-1.15, 1.16], [-0.62, 1.55]];
  if (shape === 'round') {
    const points = [[-0.62, 3.3], [0.62, 3.3]];
    for (let i = 0; i <= 20; i++) {
      const a = -0.95 + i / 20 * (Math.PI + 1.9);
      points.push([Math.cos(a) * 1.08, 1.17 + Math.sin(-a) * (Math.sin(a) > 0 ? 0.24 : 0.34)]);
    }
    return points;
  }
  return [[-0.85, 3.3], [0.85, 3.3], [0.85, 0.93], [-0.85, 0.93]];
}

/** @private The runway and its surface. */
function draw_floor(ctx, view, design, time, beat) {
  const floor = FLOORS[design.floor];
  const outline = runway_outline(design.shape);

  // The runway's front edge gives it height.
  ctx.save();
  ctx.translate(0, view.h * 0.022);
  trace(ctx, view, outline);
  ctx.fillStyle = shade(floor.color, -0.5);
  ctx.fill();
  ctx.restore();

  ctx.save();
  trace(ctx, view, outline);
  ctx.fillStyle = floor.color;
  ctx.fill();
  ctx.clip();

  if (design.floor === 'tiles' || design.floor === 'checker') {
    const glow = ['#ff5fae', '#ffd84a', '#4fd8d0', '#a77bff', '#ff8f3a'];
    for (let row = 0; row < 11; row++) {
      for (let col = -3; col < 3; col++) {
        const d0 = 1 / (0.29 + row * 0.075);
        const d1 = 1 / (0.29 + (row + 1) * 0.075);
        if (design.floor === 'checker') {
          if ((row + col) % 2 === 0) continue;
          ctx.fillStyle = '#e8178a';
        } else {
          ctx.fillStyle = glow[Math.floor(scatter(row * 7 + col * 13 + Math.floor(beat / 2)) * glow.length)];
          ctx.globalAlpha = 0.95 - (beat % 1) * 0.35;
        }
        trace(ctx, view, [[col * 0.42 + 0.02, d0], [col * 0.42 + 0.4, d0], [col * 0.42 + 0.4, d1], [col * 0.42 + 0.02, d1]]);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
  }
  if (design.floor === 'wood') {
    ctx.strokeStyle = 'rgba(80,40,20,.45)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 22; i++) {
      const d = 1 / (0.29 + i * 0.038);
      const a = project(view, -1.3, d);
      const b = project(view, 1.3, d);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
  }
  if (design.floor === 'grass') {
    for (let i = 0; i < 260; i++) {
      const p = project(view, scatter(i) * 2.4 - 1.2, 1 / (0.3 + scatter(i + 500) * 0.8));
      ctx.strokeStyle = i % 3 ? '#4f9a45' : '#93d077';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + scatter(i + 9) * 4 - 2, p.y - p.scale * 14); ctx.stroke();
    }
  }
  if (design.floor === 'carpet') {
    ctx.strokeStyle = '#e3b23c';
    ctx.lineWidth = view.w * 0.008;
    trace(ctx, view, outline);
    ctx.stroke();
  }
  if (floor.gloss) {
    const shine = ctx.createLinearGradient(0, view.back_y, 0, view.front);
    shine.addColorStop(0, 'rgba(255,255,255,.55)');
    shine.addColorStop(0.5, 'rgba(255,255,255,0)');
    ctx.fillStyle = shine;
    ctx.fillRect(0, view.back_y, view.w, view.h);
  }
  ctx.restore();

  // Footlights along both edges
  const colors = LIGHTS[design.light].colors;
  const edge = design.shape === 'straight' ? 0.85 : 0.62;
  for (let i = 0; i < 9; i++) {
    const d = 3.2 - i * 0.2;
    [-1, 1].forEach(function (side) {
      const p = project(view, side * edge, d);
      ctx.fillStyle = colors[i % colors.length];
      ctx.beginPath(); ctx.arc(p.x, p.y, 7 * p.scale, 0, TAU); ctx.fill();
      ctx.globalAlpha = 0.25;
      ctx.beginPath(); ctx.arc(p.x, p.y, 18 * p.scale, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1;
    });
  }
}

/** @private A vertical two-color wash. */
function wash(ctx, w, h, top, bottom) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

/** @private The scenery behind the runway. It fills w by h, with its center where models appear. */
function draw_backdrop(ctx, key, w, h, time, beat) {
  const cx = w / 2;
  const u = h / 100;
  const circle = function (x, y, r, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); };

  if (key === 'curtain') {
    ctx.fillStyle = '#a3123f'; ctx.fillRect(0, 0, w, h);
    const step = u * 11;
    for (let x = cx % step - step; x < w; x += step) {
      const g = ctx.createLinearGradient(x, 0, x + step, 0);
      g.addColorStop(0, 'rgba(60,0,30,.6)'); g.addColorStop(0.5, 'rgba(255,120,150,.28)'); g.addColorStop(1, 'rgba(60,0,30,.6)');
      ctx.fillStyle = g; ctx.fillRect(x, 0, step + 1, h);
    }
    ctx.fillStyle = '#d6a637';
    for (let x = cx - u * 90; x < cx + u * 90; x += u * 30) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.quadraticCurveTo(x + u * 15, u * 44, x + u * 30, 0); ctx.fill(); }
    ctx.fillStyle = '#c21a4c';
    for (let x = cx - u * 90; x < cx + u * 90; x += u * 30) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.quadraticCurveTo(x + u * 15, u * 37, x + u * 30, 0); ctx.fill(); }
  }
  if (key === 'city') {
    wash(ctx, w, h, '#241a5c', '#e0588f');
    circle(cx + u * 30, u * 24, u * 8, '#fff1c9');
    for (let layer = 0; layer < 2; layer++) {
      for (let i = -9; i < 9; i++) {
        const bw = u * 13;
        const bh = u * (26 + scatter(i + layer * 40 + 20) * 38 - layer * 6);
        const x = cx + i * bw + layer * u * 6;
        ctx.fillStyle = layer ? '#1c1440' : '#4b2d7d';
        ctx.fillRect(x, h - bh, bw - u, bh);
        for (let n = 0; n < 24; n++) {
          if (scatter(i * 31 + n + layer * 7) < 0.5) continue;
          ctx.fillStyle = scatter(n + i) > 0.6 ? '#ffd98a' : '#ff9cc8';
          ctx.fillRect(x + u * 2 + (n % 4) * u * 2.6, h - bh + u * 3 + Math.floor(n / 4) * u * 5, u * 1.3, u * 2.4);
        }
      }
    }
  }
  if (key === 'garden') {
    wash(ctx, w, h, '#aee3f5', '#e9f7d6');
    for (let i = 0; i < 26; i++) circle(cx + (scatter(i) - 0.5) * u * 260, h - scatter(i + 60) * u * 18, u * 11, i % 2 ? '#5fae5a' : '#7cc56c');
    [-1, 0, 1].forEach(function (n) {
      const x = cx + n * u * 62;
      ctx.strokeStyle = '#fff'; ctx.lineWidth = u * 3;
      ctx.beginPath(); ctx.moveTo(x - u * 24, h); ctx.lineTo(x - u * 24, u * 42); ctx.arc(x, u * 42, u * 24, Math.PI, 0); ctx.lineTo(x + u * 24, h); ctx.stroke();
      for (let i = 0; i <= 26; i++) {
        const a = Math.PI + i / 26 * Math.PI;
        const px = x + Math.cos(a) * u * 24 + (scatter(i + n * 30) - 0.5) * u * 5;
        const py = u * 42 + Math.sin(a) * u * 24 + (scatter(i + 90) - 0.5) * u * 6;
        circle(px, py, u * (2 + scatter(i) * 2.2), ['#ff7fb0', '#ffb3d1', '#e8447f', '#5fae5a'][i % 4]);
      }
      for (let i = 0; i < 12; i++) [-1, 1].forEach(function (s) { circle(x + s * u * 24 + (scatter(i + s) - 0.5) * u * 5, u * 42 + i * u * 5, u * 2.4, ['#ff7fb0', '#5fae5a', '#ffd1e3'][i % 3]); });
    });
  }
  if (key === 'beach') {
    wash(ctx, w, h, '#ff8a7a', '#ffd98a');
    circle(cx, u * 62, u * 22, '#fff0b8');
    ctx.fillStyle = '#2b9fb3'; ctx.fillRect(0, u * 64, w, h);
    ctx.fillStyle = 'rgba(255,240,184,.75)';
    for (let i = 0; i < 8; i++) { const bw = u * (30 - i * 2.4) + Math.sin(time * 1.5 + i) * u * 4; ctx.fillRect(cx - bw / 2, u * 66 + i * u * 3.6, bw, u * 1.2); }
    [-1, 1].forEach(function (s) {
      const x = cx + s * u * 58;
      ctx.strokeStyle = '#6b3a34'; ctx.lineWidth = u * 3.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x + s * u * 6, h); ctx.quadraticCurveTo(x + s * u * 6, u * 50, x - s * u * 6, u * 24); ctx.stroke();
      ctx.strokeStyle = '#27614f'; ctx.lineWidth = u * 2.8;
      for (let i = 0; i < 7; i++) {
        const a = -2.9 + i * 0.45 + Math.sin(time + i) * 0.03;
        ctx.beginPath(); ctx.moveTo(x - s * u * 6, u * 24);
        ctx.quadraticCurveTo(x - s * u * 6 + Math.cos(a) * u * 16, u * 16 + Math.sin(a) * u * 14, x - s * u * 6 + Math.cos(a) * u * 28, u * 34 + Math.sin(a) * u * 14); ctx.stroke();
      }
    });
  }
  if (key === 'peaks') {
    wash(ctx, w, h, '#6fa8e0', '#e8f5ff');
    [[-66, 74, '#8fb6dc'], [60, 80, '#8fb6dc'], [-26, 66, '#a9cbe8'], [30, 58, '#bcd8ef']].forEach(function (m) {
      const x = cx + m[0] * u;
      const top = h - m[1] * u;
      ctx.fillStyle = m[2]; ctx.beginPath(); ctx.moveTo(x - u * 52, h); ctx.lineTo(x, top); ctx.lineTo(x + u * 52, h); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x - u * 18, top + u * 26); ctx.lineTo(x - u * 7, top + u * 20); ctx.lineTo(x, top + u * 29); ctx.lineTo(x + u * 8, top + u * 19); ctx.lineTo(x + u * 18, top + u * 26); ctx.fill();
    });
    for (let i = -7; i <= 7; i++) {
      if (Math.abs(i) < 2) continue;
      const x = cx + i * u * 13;
      [0, 1, 2].forEach(function (n) { ctx.fillStyle = n === 2 ? '#2f7566' : '#3d8a78'; const y = h - u * 30 + n * u * 8; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - u * (4 + n * 2), y + u * 13); ctx.lineTo(x + u * (4 + n * 2), y + u * 13); ctx.fill(); });
    }
  }
  if (key === 'space') {
    wash(ctx, w, h, '#120b3a', '#5a2a8f');
    for (let i = 0; i < 90; i++) { ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(time + i)); circle(scatter(i) * w, scatter(i + 200) * h, u * (0.3 + scatter(i + 50) * 0.6), '#fff'); }
    ctx.globalAlpha = 1;
    circle(cx - u * 36, u * 34, u * 19, '#ff9f7a'); circle(cx - u * 41, u * 29, u * 13, '#ffb996');
    ctx.strokeStyle = '#ffe0a8'; ctx.lineWidth = u * 2.4; ctx.beginPath(); ctx.ellipse(cx - u * 36, u * 34, u * 32, u * 7, -0.3, -0.35, Math.PI + 0.35); ctx.stroke();
    circle(cx + u * 40, u * 24, u * 9, '#7fe0d8'); circle(cx + u * 37, u * 21, u * 5, '#aef0ea');
    circle(cx, h + u * 88, u * 104, '#cfc6ee');
  }
  if (key === 'disco') {
    wash(ctx, w, h, '#3a0f63', '#d1268c');
    for (let i = 0; i < 46; i++) {
      const a = i * 2.4 + time * 0.25;
      ctx.globalAlpha = 0.5;
      circle(cx + Math.cos(a) * u * (24 + i * 2), u * 40 + Math.sin(a) * u * (12 + i), u * 1.7, ['#ffd84a', '#ff9cc8', '#7cc7f5'][i % 3]);
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#e8e4f4'; ctx.lineWidth = u * 0.7; ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx, u * 16); ctx.stroke();
    circle(cx, u * 32, u * 17, '#8f8ab5');
    for (let r = -5; r <= 5; r++) {
      const half = Math.sqrt(1 - Math.pow(r / 5.8, 2));
      for (let c = -5; c <= 5; c++) {
        ctx.fillStyle = shade('#c9ced8', scatter(r * 11 + c * 3 + Math.floor(time * 3)) - 0.45);
        ctx.fillRect(cx + c * u * 2.9 * half - u * 1.2 * half, u * 32 + r * u * 2.9 - u * 1.2, u * 2.4 * half, u * 2.4);
      }
    }
  }
  if (key === 'palace') {
    wash(ctx, w, h, '#4a2a7a', '#8d62b8');
    for (let i = -3; i <= 3; i++) {
      const x = cx + i * u * 34;
      wash_window(ctx, x, u);
      ctx.fillStyle = '#f0dfc0'; ctx.fillRect(x + u * 13, u * 14, u * 8, h);
      ctx.fillStyle = '#d6a637'; ctx.fillRect(x + u * 11, u * 12, u * 12, u * 4); ctx.fillRect(x + u * 11, u * 92, u * 12, u * 8);
    }
    ctx.strokeStyle = '#e3b23c'; ctx.lineWidth = u * 1.2;
    ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx, u * 10); ctx.moveTo(cx - u * 16, u * 14); ctx.quadraticCurveTo(cx, u * 28, cx + u * 16, u * 14); ctx.stroke();
    for (let i = -2; i <= 2; i++) circle(cx + i * u * 8, u * (13 - Math.abs(i) * 0.4), u * (2 + Math.sin(time * 3 + i) * 0.2), '#fff3c2');
  }
  if (key === 'candy') {
    wash(ctx, w, h, '#ffd0e6', '#fff3d6');
    [[-70, '#a8e6cf'], [70, '#ffd3a5'], [-34, '#c3a4f0'], [36, '#9fdcf5']].forEach(function (m) { circle(cx + m[0] * u, h + u * 8, u * 36, m[1]); });
    [[-50, 34, 13, '#e8178a'], [-24, 50, 9, '#ff8f3a'], [27, 46, 10, '#7a3fc4'], [52, 30, 14, '#1fa7a0']].forEach(function (p) {
      const x = cx + p[0] * u;
      ctx.fillStyle = '#fff'; ctx.fillRect(x - u, p[1] * u, u * 2, h);
      circle(x, p[1] * u, p[2] * u, p[3]);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = u * 2; ctx.beginPath();
      for (let a = 0; a < 14; a += 0.3) ctx.lineTo(x + Math.cos(a + time * 0.4) * a / 14 * p[2] * u * 0.9, p[1] * u + Math.sin(a + time * 0.4) * a / 14 * p[2] * u * 0.9);
      ctx.stroke();
    });
  }
  if (key === 'jungle') {
    wash(ctx, w, h, '#0f4a3f', '#8fc46a');
    for (let i = 0; i < 44; i++) {
      const s = i % 2 ? 1 : -1;
      const x = cx + s * u * (22 + scatter(i) * 75);
      const y = u * (4 + scatter(i + 70) * 92);
      ctx.save(); ctx.translate(x, y); ctx.rotate(scatter(i + 30) * 6 + Math.sin(time + i) * 0.04);
      ctx.fillStyle = ['#1f7a4d', '#2f9a5a', '#14583f', '#5cb85c'][i % 4];
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(u * 11, -u * 9, u * 27, 0); ctx.quadraticCurveTo(u * 11, u * 9, 0, 0); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.2)'; ctx.lineWidth = u * 0.6; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(u * 25, 0); ctx.stroke();
      ctx.restore();
      if (i % 8 === 0) circle(x, y, u * 3, '#ff6f91');
    }
  }
  if (key === 'diner') {
    wash(ctx, w, h, '#1f7f8a', '#7fd6cf');
    for (let i = -14; i < 14; i++) for (let r = 0; r < 2; r++) { ctx.fillStyle = (i + r) % 2 ? '#fff' : '#26222b'; ctx.fillRect(cx + i * u * 8, u * 84 + r * u * 8, u * 8, u * 8); }
    ctx.strokeStyle = beat % 4 < 3.8 ? '#ff5fae' : '#c03a7c'; ctx.lineWidth = u * 2.4;
    ctx.beginPath(); ctx.roundRect(cx - u * 46, u * 10, u * 92, u * 36, u * 18); ctx.stroke();
    ctx.strokeStyle = '#ffe28a'; ctx.lineWidth = u * 1.4; ctx.beginPath(); ctx.roundRect(cx - u * 41, u * 15, u * 82, u * 26, u * 13); ctx.stroke();
    // A neon milkshake
    [-1, 1].forEach(function (s) {
      const x = cx + s * u * 24;
      ctx.strokeStyle = '#fff'; ctx.lineWidth = u * 1.6;
      ctx.beginPath(); ctx.moveTo(x - u * 6, u * 22); ctx.lineTo(x - u * 4, u * 37); ctx.lineTo(x + u * 4, u * 37); ctx.lineTo(x + u * 6, u * 22); ctx.closePath(); ctx.moveTo(x + u, u * 22); ctx.lineTo(x + u * 4, u * 14); ctx.stroke();
      circle(x - u * 2, u * 19, u * 2.2, '#e0243b');
    });
    star_path(ctx, cx, u * 28, u * 9); ctx.fillStyle = '#ffd84a'; ctx.fill();
  }
  if (key === 'amps') {
    wash(ctx, w, h, '#2a0d1f', '#8f1531');
    const thump = 1 + Math.max(0, 0.12 - (beat % 1) * 0.3);
    for (let i = -4; i <= 4; i++) {
      if (i === 0) continue;
      for (let r = 0; r < 3; r++) {
        const x = cx + i * u * 27 - Math.sign(i) * u * 4;
        const y = u * 12 + r * u * 30;
        ctx.fillStyle = '#1d161f'; ctx.strokeStyle = '#6d5a6f'; ctx.lineWidth = u * 0.8;
        ctx.beginPath(); ctx.roundRect(x - u * 12, y, u * 24, u * 28, u * 2); ctx.fill(); ctx.stroke();
        circle(x, y + u * 15, u * 9.5, '#3b303e'); circle(x, y + u * 15, u * 7 * thump, '#57485b'); circle(x, y + u * 15, u * 2.6 * thump, '#c9ced8');
      }
    }
  }
}

/** @private One tall palace window. */
function wash_window(ctx, x, u) {
  ctx.fillStyle = '#26336f';
  ctx.beginPath(); ctx.moveTo(x - u * 10, u * 100); ctx.lineTo(x - u * 10, u * 40); ctx.arc(x, u * 40, u * 10, Math.PI, 0); ctx.lineTo(x + u * 10, u * 100); ctx.fill();
  ctx.strokeStyle = '#e3b23c'; ctx.lineWidth = u;
  ctx.beginPath(); ctx.moveTo(x, u * 30); ctx.lineTo(x, u * 100); ctx.moveTo(x - u * 10, u * 60); ctx.lineTo(x + u * 10, u * 60); ctx.stroke();
}

/** @private Beams from the ceiling. */
function draw_beams(ctx, view, design, time) {
  const colors = LIGHTS[design.light].colors;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) {
    const x = view.w * (i + 0.5) / 6;
    const aim = view.w / 2 + Math.sin(time * 0.7 + i * 1.3) * view.w * 0.36;
    const g = ctx.createLinearGradient(x, 0, aim, view.h * 0.8);
    g.addColorStop(0, colors[i % colors.length] + '40');
    g.addColorStop(1, colors[i % colors.length] + '00');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(x - 3, 0); ctx.lineTo(x + 3, 0); ctx.lineTo(aim + view.w * 0.1, view.h * 0.8); ctx.lineTo(aim - view.w * 0.1, view.h * 0.8); ctx.fill();
  }
  ctx.restore();
}

/** @private The people either side of the runway. */
function draw_crowd(ctx, view, time, beat, cheer, flashes) {
  const tones = ['#4a1c4f', '#5c2560', '#3b1542', '#6a2d68'];
  for (let row = 0; row < 6; row++) {
    const d = 2.7 - row * 0.29;
    [-1, 1].forEach(function (side) {
      for (let seat = 0; seat < 8; seat++) {
        const i = row * 20 + seat + (side > 0 ? 200 : 0);
        const p = project(view, side * (1.32 + seat * 0.36 + (row % 2) * 0.15), d);
        if (p.x < -40 || p.x > view.w + 40) continue;
        const r = 17 * p.scale;
        const y = p.y - 30 * p.scale - Math.abs(Math.sin(beat * Math.PI / 2 + scatter(i) * 2)) * r * (0.15 + cheer * 0.6);
        ctx.fillStyle = tones[i % 4];
        ctx.beginPath(); ctx.arc(p.x, y - r * 2, r, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.roundRect(p.x - r * 1.6, y - r * 0.9, r * 3.2, r * 5, r * 1.2); ctx.fill();
        if (cheer > 0.4 && scatter(i + 3) > 0.45) {
          ctx.strokeStyle = tones[i % 4]; ctx.lineWidth = r * 0.6; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(p.x - r * 1.3, y); ctx.lineTo(p.x - r * 1.6, y - r * 3.4); ctx.moveTo(p.x + r * 1.3, y); ctx.lineTo(p.x + r * 1.6, y - r * 3.4); ctx.stroke();
        }
        // Small camera flashes, never the full screen.
        if (flashes && scatter(i + Math.floor(time * 5)) > 0.965) {
          ctx.fillStyle = 'rgba(255,255,255,.95)'; star_path(ctx, p.x, y - r, r * 1.5); ctx.fill();
        }
      }
    });
  }
}

/** @private Petals, snow and so on, in front of everything. */
function draw_effect(ctx, view, key, time) {
  const w = view.w;
  const h = view.h;
  if (key === 'none') return;
  if (key === 'fog') {
    for (let i = 0; i < 9; i++) {
      const x = (scatter(i) * w * 1.4 + time * 14 * (i % 2 ? 1 : -1)) % (w * 1.4);
      const y = view.back_y + scatter(i + 20) * (h - view.back_y);
      const r = w * 0.3;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(235,225,245,.26)'); g.addColorStop(1, 'rgba(235,225,245,0)');
      ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    return;
  }
  const colors = { petals: ['#ff9cc8', '#ffd1e3', '#e8447f'], snow: ['#ffffff'], confetti: ['#e8178a', '#ffd84a', '#1fa7a0', '#7a3fc4', '#ff8f3a'], bubbles: ['#ffffff'], sparkle: ['#fff6c9', '#ffffff'] }[key];
  const size = Math.min(w, h) * 0.011;
  for (let i = 0; i < 60; i++) {
    const speed = 0.05 + scatter(i + 5) * 0.07;
    let fall = (scatter(i + 90) + time * speed) % 1;
    if (key === 'bubbles') fall = 1 - fall;
    const x = scatter(i) * w + Math.sin(time * 0.9 + i) * w * 0.03;
    const y = fall * h * 1.05;
    const r = size * (0.5 + scatter(i + 33));
    ctx.fillStyle = colors[i % colors.length];
    ctx.save(); ctx.translate(x, y);
    if (key === 'petals') { ctx.rotate(time + i); ctx.beginPath(); ctx.ellipse(0, 0, r * 1.2, r * 0.6 * Math.abs(Math.cos(time * 1.4 + i)) + 1, 0, 0, TAU); ctx.fill(); }
    if (key === 'snow') { ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.arc(0, 0, r * 0.55, 0, TAU); ctx.fill(); }
    if (key === 'confetti') { ctx.rotate(time * 2 + i); ctx.fillRect(-r * 0.7, -r * 0.35 * Math.cos(time * 4 + i), r * 1.4, r * 0.8 * Math.cos(time * 4 + i)); }
    if (key === 'bubbles') { ctx.globalAlpha = 0.75; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(0, 0, r * 1.3, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.arc(-r * 0.45, -r * 0.45, r * 0.25, 0, TAU); ctx.fill(); }
    if (key === 'sparkle') { ctx.globalAlpha = Math.abs(Math.sin(time * 2 + i * 1.7)); star_path(ctx, 0, 0, r); ctx.fill(); }
    ctx.restore();
  }
}

/**
 * Draw the whole scene.
 * o.models: [{ look, pose, x, d, flip }] already posed. o.cheer: 0 to 1. o.house: how lit the hall is, 0 to 1.
 */
function draw_scene(ctx, w, h, design, o) {
  const view = stage_view(w, h);
  const time = o.time || 0;
  const beat = o.beat || 0;

  ctx.fillStyle = '#2b0f33';
  ctx.fillRect(0, 0, w, h);
  // Everything behind the models is drawn small, then enlarged, so it falls out of focus like a photograph.
  const small = 0.3;
  const back = soft_canvas('back', w * small, h * small);
  back.setTransform(small, 0, 0, small, 0, 0);
  draw_backdrop(back, design.backdrop, w, view.back_y + 1, time, beat);
  wash_floor(back, view);
  draw_beams(back, view, design, time);
  if (!o.empty) draw_crowd(back, view, time, beat, o.cheer || 0, o.flashes);
  // Shifted copies average into a smooth blur while the picture is still small.
  const soft = soft_canvas('soft', w * small, h * small);
  soft.setTransform(1, 0, 0, 1, 0, 0);
  [[0, 0], [-1, -1], [1, 1], [-1, 1], [1, -1]].forEach(function (shift, i) {
    soft.globalAlpha = 1 / (i + 1);
    soft.drawImage(back.canvas, shift[0], shift[1]);
  });
  soft.globalAlpha = 1;
  ctx.drawImage(soft.canvas, 0, 0, w, h);
  draw_floor(ctx, view, design, time, beat);
  draw_light_pool(ctx, view, design);

  const models = (o.models || []).slice().sort(function (a, b) { return b.d - a.d; });
  const gloss = FLOORS[design.floor].gloss;
  models.forEach(function (m) {
    const p = project(view, m.x, m.d);
    // Draw the model once, then use that picture for both the model and the reflection.
    const sharp = Math.abs(ctx.getTransform().d);
    const box = { w: 300 * p.scale, h: 540 * p.scale, up: 515 * p.scale };
    const sprite = soft_canvas('model', box.w * sharp, box.h * sharp);
    sprite.setTransform(1, 0, 0, 1, 0, 0);
    sprite.clearRect(0, 0, sprite.canvas.width, sprite.canvas.height);
    sprite.setTransform(sharp * p.scale, 0, 0, sharp * p.scale, box.w * sharp / 2, box.up * sharp);
    draw_model(sprite, m.look, m.pose);
    const flip = m.flip || 1;
    if (gloss) {
      ctx.save();
      trace(ctx, view, runway_outline(design.shape)); ctx.clip();
      ctx.globalAlpha = gloss;
      ctx.translate(p.x, p.y); ctx.scale(flip, -0.6);
      ctx.drawImage(sprite.canvas, -box.w / 2, -box.up, sprite.canvas.width / sharp, sprite.canvas.height / sharp);
      ctx.restore();
    }
    soft_spot(ctx, p.x + 6 * p.scale, p.y, 52 * p.scale, 11 * p.scale, '#1c0424', 0.6);
    ctx.save();
    ctx.translate(p.x, p.y); ctx.scale(flip, 1);
    ctx.drawImage(sprite.canvas, -box.w / 2, -box.up, sprite.canvas.width / sharp, sprite.canvas.height / sharp);
    ctx.restore();
  });

  draw_effect(ctx, view, design.effect, time);
  if (o.confetti) draw_effect(ctx, view, 'confetti', time * 2);
  const house = o.house === undefined ? 1 : o.house;
  if (house < 1) { ctx.fillStyle = 'rgba(24,4,30,' + (1 - house) * 0.92 + ')'; ctx.fillRect(0, 0, w, h); }
}

const soft_canvases = {};

/** @private A small working canvas, kept between frames. */
function soft_canvas(name, w, h) {
  if (!soft_canvases[name]) soft_canvases[name] = document.createElement('canvas');
  const canvas = soft_canvases[name];
  if (canvas.width !== Math.ceil(w) || canvas.height !== Math.ceil(h)) { canvas.width = Math.ceil(w); canvas.height = Math.ceil(h); }
  return canvas.getContext('2d');
}

/** @private Light falling on the runway, and the darker edges a camera sees. */
function draw_light_pool(ctx, view, design) {
  const color = LIGHTS[design.light].colors[0];
  ctx.save();
  trace(ctx, view, runway_outline(design.shape)); ctx.clip();
  ctx.globalCompositeOperation = 'soft-light';
  const pool = ctx.createRadialGradient(view.w / 2, view.h * 0.84, 0, view.w / 2, view.h * 0.84, view.h * 0.5);
  pool.addColorStop(0, color); pool.addColorStop(1, '#2b0f33');
  ctx.fillStyle = pool; ctx.fillRect(0, 0, view.w, view.h);
  ctx.restore();
  const edge = ctx.createRadialGradient(view.w / 2, view.h * 0.5, Math.min(view.w, view.h) * 0.42, view.w / 2, view.h * 0.5, Math.max(view.w, view.h) * 0.72);
  edge.addColorStop(0, 'rgba(20,4,26,0)'); edge.addColorStop(1, 'rgba(20,4,26,.6)');
  ctx.fillStyle = edge; ctx.fillRect(0, 0, view.w, view.h);
}

/** @private The dark floor of the hall. */
function wash_floor(ctx, view) {
  const g = ctx.createLinearGradient(0, view.back_y, 0, view.h);
  g.addColorStop(0, '#5a2560'); g.addColorStop(1, '#24092b');
  ctx.fillStyle = g;
  ctx.fillRect(0, view.back_y, view.w, view.h);
}
