/*
 * Front Row: small drawing helpers used everywhere.
 */

const TAU = Math.PI * 2;

/** @private Lighten (positive) or deepen toward warm plum (negative) a hex color. */
function shade(hex, amount) {
  const target = amount > 0 ? [255, 255, 255] : [44, 8, 30];
  const mix = Math.abs(amount);
  const parts = [1, 3, 5].map(function (i, n) {
    const value = parseInt(hex.slice(i, i + 2), 16);
    return Math.round(value + (target[n] - value) * mix);
  });
  return '#' + parts.map(function (v) { return v.toString(16).padStart(2, '0'); }).join('');
}

function lerp(a, b, t) { return a + (b - a) * t; }

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

function ease(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }

function star_path(g, x, y, r) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * TAU - Math.PI / 2;
    const d = i % 2 ? r * 0.45 : r;
    g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  g.closePath();
}

/** @private Soft color that fades out at its edges. */
function soft_spot(ctx, x, y, rx, ry, color, strength) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(rx, ry);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, color); g.addColorStop(0.45, color + 'b0'); g.addColorStop(1, color + '00');
  ctx.globalAlpha *= strength;
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, 1, 0, TAU); ctx.fill();
  ctx.restore();
}
