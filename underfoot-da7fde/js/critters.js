// critters.js — creature art: shaded bodies, jointed legs that walk, eyes and detail.
// Each function draws facing +x around the creature's center, in units of z (one old tile sprite).
'use strict';
const TAU = Math.PI * 2;
function gEll(x, y, rx, ry, rot, c0, c1, hx = -0.3, hy = -0.45) {
  const g = ctx.createRadialGradient(x + rx * hx, y + ry * hy, Math.min(rx, ry) * 0.1, x, y, Math.max(rx, ry) * 1.05);
  g.addColorStop(0, c0); g.addColorStop(1, c1);
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, TAU); ctx.fill();
}
function line(pts, w, col) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.stroke(); }
function shine(x, y, rx, ry, a = 0.35) { ctx.fillStyle = `rgba(255,255,255,${a})`; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, -0.3, 0, TAU); ctx.fill(); }
function eye(x, y, r, glint = true) { ctx.fillStyle = '#0d0b0a'; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); if (glint) { ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.35, r * 0.35, 0, TAU); ctx.fill(); } }
const moving = c => !!c.path;

// ---------- wolf spider ----------
function artSpider(c, z) {
  const t = S.t * 11 + c.id, mv = moving(c) ? 1 : 0.15;
  const legs = back => {
    for (let i = 0; i < 4; i++) {
      const ph = Math.sin(t + i * 1.7 + (back ? Math.PI : 0)) * mv;
      const hx = z * (0.18 - i * 0.07), hy = -z * 0.08;
      const dir = i < 2 ? 1 : -1, sp = [0.52, 0.4, 0.38, 0.55][i] * (back ? 0.9 : 1);
      const kx = hx + dir * z * sp * 0.38, ky = -z * (0.33 + (i === 1 || i === 2 ? 0.04 : 0)) - Math.max(0, ph) * z * 0.05;
      const ax = hx + dir * z * sp * 0.82 + ph * z * 0.05, ay = z * 0.16;
      const fx = hx + dir * z * sp + ph * z * 0.1, fy = z * 0.45 - Math.max(0, ph) * z * 0.06;
      const col = back ? '#2a1d14' : '#55402c', w = z * (back ? 0.085 : 0.1);
      line([hx, hy, kx, ky, ax, ay], w, col);
      line([ax, ay, fx, fy], w * 0.7, col);
      if (!back) { // pale bands and bristles
        line([kx - z * 0.04, ky + z * 0.03, kx + z * 0.04, ky - z * 0.02], w * 0.55, '#9a7a56');
        line([ax - z * 0.03, ay - z * 0.02, ax + z * 0.03, ay + z * 0.01], w * 0.5, '#9a7a56');
        ctx.strokeStyle = 'rgba(30,20,12,.7)'; ctx.lineWidth = Math.max(1, z * 0.012);
        for (let k = 1; k <= 3; k++) { const u = k / 4, bx = kx + (ax - kx) * u, by = ky + (ay - ky) * u; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + dir * z * 0.05, by - z * 0.02); ctx.stroke(); }
      }
    }
  };
  legs(true);
  // abdomen: big, hairy, banded, with a dark heart stripe
  gEll(-z * 0.36, -z * 0.12, z * 0.4, z * 0.29, -0.12, '#8f6a48', '#3a2718');
  ctx.fillStyle = 'rgba(35,22,12,.55)'; ctx.beginPath(); ctx.ellipse(-z * 0.34, -z * 0.3, z * 0.25, z * 0.06, -0.12, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(230,200,150,.35)'; ctx.lineWidth = Math.max(1, z * 0.02);
  for (let i = 0; i < 3; i++) { const sx = -z * (0.2 + i * 0.13); ctx.beginPath(); ctx.moveTo(sx + z * 0.06, -z * 0.24); ctx.lineTo(sx, -z * 0.16); ctx.lineTo(sx + z * 0.06, -z * 0.08); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(210,180,140,.4)'; ctx.lineWidth = Math.max(1, z * 0.015);
  for (let i = 0; i < 18; i++) { const a = Math.PI * 0.85 + i * 0.13, ex = -z * 0.36 + Math.cos(a) * z * 0.4, ey = -z * 0.12 + Math.sin(a) * z * 0.29; ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(ex + Math.cos(a + 0.4) * z * 0.06, ey + Math.sin(a + 0.4) * z * 0.06); ctx.stroke(); }
  // cephalothorax with a pale stripe
  gEll(z * 0.13, -z * 0.12, z * 0.24, z * 0.18, 0.08, '#a17b55', '#4a3220');
  ctx.fillStyle = 'rgba(235,205,155,.5)'; ctx.beginPath(); ctx.ellipse(z * 0.1, -z * 0.23, z * 0.17, z * 0.04, 0.05, 0, TAU); ctx.fill();
  // eyes: a big forward pair and a smaller row, catching the light
  eye(z * 0.31, -z * 0.21, z * 0.055); eye(z * 0.24, -z * 0.27, z * 0.04); eye(z * 0.35, -z * 0.12, z * 0.028);
  // fangs and palps
  line([z * 0.33, -z * 0.06, z * 0.41, z * 0.03, z * 0.38, z * 0.09], z * 0.06, '#24180f');
  line([z * 0.3, -z * 0.03, z * 0.45, -z * 0.03, z * 0.5, z * 0.07], z * 0.05, '#5b412c');
  legs(false);
}

// ---------- centipede: the body follows the path it took, so it curls through tunnels ----------
function artCentipede(c, z) {
  const segL = 0.27, N = 22;
  c.tr ||= [];
  const head = [c.px + 0.5, c.py + 0.5];
  if (!c.tr.length) { const a = c.ang || 0; for (let i = 0; i < N; i++) c.tr.push([head[0] - Math.cos(a) * i * segL, head[1] - Math.sin(a) * i * segL]); }
  // pull each segment along behind the one in front
  c.tr[0] = head;
  for (let i = 1; i < c.tr.length; i++) { const p = c.tr[i - 1], q = c.tr[i], dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy) || 1; if (d > segL) { q[0] = p[0] + dx / d * segL; q[1] = p[1] + dy / d * segL; } }
  const t = S.t * 14 + c.id, mv = moving(c) ? 1 : 0.2;
  const P = c.tr.map(([x, y]) => [wsx(x), wsy(y)]);
  // legs: one pair per segment, rippling in a wave
  for (let i = 1; i < N - 1; i++) {
    const [x, y] = P[i], [px, py] = P[i - 1], a = Math.atan2(y - py, x - px), nx = -Math.sin(a), ny = Math.cos(a);
    const ph = Math.sin(t - i * 0.7) * mv * z * 0.07, L = z * 0.28;
    for (const s of [-1, 1]) line([x, y, x + nx * s * L * 0.6 + Math.cos(a) * ph * s, y + ny * s * L * 0.6 + Math.sin(a) * ph * s, x + nx * s * L + Math.cos(a) * (ph * s - z * 0.06), y + ny * s * L + Math.sin(a) * (ph * s - z * 0.06)], Math.max(1, z * 0.035), '#c2571f');
  }
  // body segments from tail to head
  for (let i = N - 1; i >= 0; i--) {
    const [x, y] = P[i], r = z * (0.17 - Math.max(0, i - 14) * 0.008);
    gEll(x, y, r * 1.15, r, 0, i % 2 ? '#e2793a' : '#d06428', '#7a2e0f', -0.2, -0.5);
    ctx.fillStyle = 'rgba(60,20,5,.55)'; ctx.beginPath(); ctx.ellipse(x, y, r * 0.35, r * 0.9, 0, 0, TAU); ctx.fill();
  }
  // tail legs
  const [tx, ty] = P[N - 1], [ux, uy] = P[N - 2], ta = Math.atan2(ty - uy, tx - ux);
  for (const s of [-0.5, 0.5]) line([tx, ty, tx + Math.cos(ta + s) * z * 0.45, ty + Math.sin(ta + s) * z * 0.45], Math.max(1, z * 0.04), '#8a3612');
  // head: dark, with long antennae and poison claws
  const [hx, hy] = P[0], [bx, by] = P[1], ha = Math.atan2(hy - by, hx - bx);
  ctx.save(); ctx.translate(hx, hy); ctx.rotate(ha);
  for (const s of [-1, 1]) line([z * 0.12, s * z * 0.06, z * 0.4, s * z * 0.22 + Math.sin(t * 0.5 + s) * z * 0.05, z * 0.62, s * z * 0.28], Math.max(1, z * 0.03), '#5a1f0a');
  for (const s of [-1, 1]) line([z * 0.08, s * z * 0.1, z * 0.24, s * z * 0.13, z * 0.27, s * z * 0.04], Math.max(1, z * 0.05), '#2b0d03');
  gEll(z * 0.05, 0, z * 0.19, z * 0.17, 0, '#8a3a17', '#3d1205');
  eye(z * 0.12, -z * 0.07, z * 0.03); eye(z * 0.12, z * 0.07, z * 0.03);
  ctx.restore();
}

// ---------- antlion in its sand pit ----------
function artAntlion(c, z) {
  // the antlion sits one tile into the sand; the ground line is at y = -0.5 tiles (-0.23 in this scaled space)
  const top = -0.5 / 2.2 * z, bot = z * 0.24, w = z * 1.45;
  // the funnel dug into the sand: lighter lip, darker towards the bottom
  const g = ctx.createLinearGradient(0, top, 0, bot);
  g.addColorStop(0, '#d9b574'); g.addColorStop(0.5, '#b88e50'); g.addColorStop(1, '#7c5a2c');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-w, top); ctx.quadraticCurveTo(-w * 0.35, top + z * 0.05, -z * 0.1, bot); ctx.lineTo(z * 0.1, bot); ctx.quadraticCurveTo(w * 0.35, top + z * 0.05, w, top); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,240,200,.6)'; ctx.lineWidth = Math.max(1, z * 0.03); ctx.beginPath(); ctx.moveTo(-w, top); ctx.quadraticCurveTo(-w * 0.35, top + z * 0.05, -z * 0.1, bot); ctx.moveTo(w, top); ctx.quadraticCurveTo(w * 0.35, top + z * 0.05, z * 0.1, bot); ctx.stroke();
  // grains trickling down the slopes
  ctx.fillStyle = 'rgba(250,228,175,.9)';
  for (let i = 0; i < 12; i++) { const p = ((S.t * 0.35 + i * 0.137 + c.id * 0.07) % 1), sd = i % 2 ? 1 : -1, xx = sd * w * (1 - p) * (1 - p * 0.1); ctx.beginPath(); ctx.arc(xx, top + (bot - top) * Math.pow(p, 1.6), z * 0.025, 0, TAU); ctx.fill(); }
  ctx.fillStyle = 'rgba(90,62,28,.35)'; for (let i = 0; i < 18; i++) { const u = hash(c.id, i, 5) * 2 - 1, v = hash(c.id, i, 6); ctx.beginPath(); ctx.arc(u * w * (1 - v * 0.8), top + (bot - top) * v, z * 0.018, 0, TAU); ctx.fill(); }
  // the antlion at the bottom: only its head and big sickle jaws stick out
  const jaw = Math.sin(S.t * 2 + c.id) * 0.12 + (c.full > S.t ? -0.25 : 0);
  gEll(0, bot - z * 0.04, z * 0.13, z * 0.09, 0, '#7a5e40', '#2e2214');
  for (const sd of [-1, 1]) { ctx.save(); ctx.translate(sd * z * 0.06, bot - z * 0.08); ctx.rotate(sd * (0.3 + jaw));
    line([0, 0, sd * z * 0.05, -z * 0.2, sd * z * 0.17, -z * 0.31, sd * z * 0.23, -z * 0.25], Math.max(1.5, z * 0.05), '#3a2a18');
    for (let k = 1; k <= 2; k++) line([sd * z * 0.035 * k, -z * 0.09 * k, sd * z * (0.035 * k + 0.05), -z * (0.09 * k + 0.02)], Math.max(1, z * 0.022), '#2a1d10');
    ctx.restore(); }
  eye(-z * 0.05, bot - z * 0.08, z * 0.022, false); eye(z * 0.05, bot - z * 0.08, z * 0.022, false);
}

// ---------- frog ----------
function artFrog(c, z) {
  const breath = c.limp ? 0 : Math.sin(S.t * 3 + c.id) * 0.5 + 0.5, blink = c.limp || (S.t * 0.4 + c.id * 0.37) % 1 < 0.03; // a dead one is slumped with its eye shut
  // back leg: folded thigh, shin and webbed foot
  gEll(-z * 0.55, -z * 0.02, z * 0.48, z * 0.3, -0.35, '#4fb55b', '#2a6e33');
  gEll(-z * 0.2, z * 0.25, z * 0.42, z * 0.14, 0.12, '#46a852', '#26672f');
  ctx.fillStyle = '#3c9a47'; ctx.beginPath(); ctx.moveTo(z * 0.12, z * 0.32); ctx.lineTo(z * 0.55, z * 0.27); ctx.lineTo(z * 0.62, z * 0.4); ctx.lineTo(z * 0.12, z * 0.4); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 3; i++) { ctx.fillStyle = '#e3d26a'; ctx.beginPath(); ctx.arc(z * (0.3 + i * 0.14), z * 0.39, z * 0.035, 0, TAU); ctx.fill(); }
  // body
  gEll(0, -z * 0.35, z * 1.0, z * 0.62, -0.18, '#6fd17b', '#2c7a37');
  // pale belly and throat that pulses as it breathes
  ctx.fillStyle = '#e6f4c8'; ctx.beginPath(); ctx.ellipse(z * 0.18, -z * 0.08, z * 0.62, z * 0.26, -0.08, 0, Math.PI); ctx.fill();
  ctx.fillStyle = 'rgba(240,250,215,.95)'; ctx.beginPath(); ctx.ellipse(z * 0.62, -z * 0.12, z * (0.2 + breath * 0.08), z * (0.13 + breath * 0.06), 0, 0, TAU); ctx.fill();
  // spots
  ctx.fillStyle = 'rgba(25,80,35,.55)';
  for (const [sx, sy, r] of [[-0.5, -0.6, 0.12], [-0.15, -0.78, 0.09], [-0.7, -0.3, 0.08], [0.15, -0.6, 0.07], [-0.35, -0.35, 0.06]]) { ctx.beginPath(); ctx.arc(sx * z, sy * z, r * z, 0, TAU); ctx.fill(); }
  // front leg
  line([z * 0.5, -z * 0.15, z * 0.62, z * 0.12, z * 0.56, z * 0.38], z * 0.13, '#3f9e4a');
  line([z * 0.56, z * 0.38, z * 0.72, z * 0.4], z * 0.06, '#3f9e4a');
  // head, mouth and big eye
  gEll(z * 0.72, -z * 0.55, z * 0.42, z * 0.34, 0.1, '#74d580', '#348a3f');
  line([z * 0.45, -z * 0.32, z * 0.8, -z * 0.36, z * 1.08, -z * 0.5], Math.max(1, z * 0.04), '#1f5a28');
  gEll(z * 0.72, -z * 0.92, z * 0.24, z * 0.24, 0, '#7ed98a', '#2f8039');
  if (blink) { line([z * 0.55, -z * 0.92, z * 0.89, -z * 0.92], z * 0.05, '#1f5a28'); }
  else { ctx.fillStyle = '#f2c94c'; ctx.beginPath(); ctx.arc(z * 0.74, -z * 0.93, z * 0.17, 0, TAU); ctx.fill(); ctx.fillStyle = '#111'; ctx.beginPath(); ctx.ellipse(z * 0.76, -z * 0.93, z * 0.12, z * 0.06, 0, 0, TAU); ctx.fill(); shine(z * 0.69, -z * 0.99, z * 0.04, z * 0.025, 0.9); }
  ctx.fillStyle = '#1f5a28'; ctx.beginPath(); ctx.arc(z * 1.02, -z * 0.62, z * 0.025, 0, TAU); ctx.fill();
  shine(-z * 0.2, -z * 0.8, z * 0.35, z * 0.08, 0.25);
}

// ---------- ladybug (flying) ----------
function artLadybug(c, z) {
  // in flight a ladybug lifts its red wing cases and flies on thin, amber-tinted wings that unfold from underneath
  const beat = S.t * 52 + c.id, fl = Math.sin(beat), px = z * 0.12, py = -z * 0.12; // the shoulder, where wings and cases hinge
  const memWing = (ang, len, wid, far) => { ctx.save(); ctx.translate(px - z * 0.04, py); ctx.rotate(ang); ctx.scale(1, -1); const L = len * z, Wd = wid * z;
    ctx.fillStyle = far ? 'rgba(200,185,160,.32)' : 'rgba(235,222,195,.48)'; ctx.beginPath(); ctx.moveTo(0, -Wd * 0.2); ctx.bezierCurveTo(L * 0.3, -Wd * 1.1, L * 0.85, -Wd * 1.05, L, -Wd * 0.15); ctx.bezierCurveTo(L * 0.92, Wd * 0.7, L * 0.4, Wd * 0.9, 0, Wd * 0.2); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = far ? 'rgba(90,70,50,.3)' : 'rgba(90,70,50,.55)'; ctx.lineWidth = Math.max(0.7, z * 0.012); ctx.beginPath(); ctx.moveTo(0, -Wd * 0.2); ctx.bezierCurveTo(L * 0.3, -Wd * 1.1, L * 0.85, -Wd * 1.05, L, -Wd * 0.15); ctx.stroke();
    ctx.lineWidth = Math.max(0.5, z * 0.006); for (const v of [-0.35, 0.15]) { ctx.beginPath(); ctx.moveTo(L * 0.05, Wd * v * 0.5); ctx.quadraticCurveTo(L * 0.5, Wd * v, L * 0.88, Wd * v * 0.9); ctx.stroke(); }
    ctx.strokeStyle = far ? 'rgba(90,70,50,.15)' : 'rgba(90,70,50,.28)'; ctx.beginPath(); ctx.moveTo(L * 0.55, -Wd * 0.9); ctx.lineTo(L * 0.62, Wd * 0.7); ctx.stroke(); // the fold line
    ctx.restore(); };
  const up = -Math.PI * 0.5 - 0.35;
  memWing(up + fl * 0.7 + 0.22, 0.66, 0.2, true); // far wing, behind
  // the far wing case, lifted high behind the body
  ctx.save(); ctx.translate(px, py); ctx.rotate(0.95 + fl * 0.04); gEll(-z * 0.25, -z * 0.03, z * 0.28, z * 0.12, 0, '#d8433a', '#7a0c12', -0.2, -0.5); ctx.fillStyle = 'rgba(20,10,10,.85)'; for (const [sx, r] of [[-0.3, 0.035], [-0.15, 0.03]]) { ctx.beginPath(); ctx.arc(sx * z, -z * 0.07, r * z, 0, TAU); ctx.fill(); } ctx.restore();
  // legs hanging down in flight
  for (let i = 0; i < 3; i++) line([-z * 0.06 + i * z * 0.11, z * 0.06, -z * 0.1 + i * z * 0.13, z * 0.17, -z * 0.12 + i * z * 0.14, z * 0.26], Math.max(1, z * 0.026), '#1a1414');
  // the dark underside and the near wing case, lifted a little so the body shows
  gEll(-z * 0.04, z * 0.02, z * 0.3, z * 0.15, 0, '#2a2220', '#0a0707');
  ctx.save(); ctx.translate(px, py); ctx.rotate(0.16 + fl * 0.02); ctx.translate(-px, -py);
  gEll(-z * 0.06, -z * 0.06, z * 0.32, z * 0.2, -0.05, '#ff5a4f', '#a8121b', -0.2, -0.6);
  ctx.fillStyle = '#121010'; for (const [sx, sy, r] of [[-0.24, -0.1, 0.055], [-0.02, -0.16, 0.05], [-0.13, 0.03, 0.045], [0.1, -0.03, 0.04], [-0.32, -0.01, 0.032]]) { ctx.beginPath(); ctx.arc(sx * z, sy * z, r * z, 0, TAU); ctx.fill(); }
  shine(-z * 0.12, -z * 0.19, z * 0.12, z * 0.045, 0.6); ctx.restore();
  memWing(up + fl * 0.7, 0.7, 0.22, false); // near wing, in front
  // black head shield with white patches, little head and clubbed antennae
  gEll(z * 0.24, -z * 0.06, z * 0.11, z * 0.1, 0, '#2b2625', '#050404');
  ctx.fillStyle = '#f4f1ea'; ctx.beginPath(); ctx.ellipse(z * 0.23, -z * 0.11, z * 0.035, z * 0.026, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(z * 0.29, -z * 0.04, z * 0.028, z * 0.022, 0, 0, TAU); ctx.fill();
  gEll(z * 0.35, -z * 0.01, z * 0.058, z * 0.052, 0, '#2b2625', '#050404');
  line([z * 0.38, -z * 0.04, z * 0.46, -z * 0.1], Math.max(1, z * 0.014), '#1a1414'); ctx.fillStyle = '#1a1414'; ctx.beginPath(); ctx.ellipse(z * 0.465, -z * 0.105, z * 0.018, z * 0.012, -0.6, 0, TAU); ctx.fill();
}

// ---------- caterpillar ----------
// top of the ground (world y) at world x, near row ny, blended between columns so it follows the smooth terrain
function groundTop(wx, ny) {
  const col = x => { for (let y = Math.floor(ny) - 5; y <= Math.floor(ny) + 5; y++) { const t = tAt(x, y); if (SOLID[t] || t === T.LEAF) return y; } return Math.floor(ny) + 5; };
  const x0 = Math.floor(wx - 0.5), f = wx - 0.5 - x0;
  return col(x0) * (1 - f) + col(x0 + 1) * f;
}
function artCaterpillar(c, z) {
  const t = S.t * 3 + c.id, n = 9, mv = moving(c) ? 1 : 0.35;
  // each segment rests on the ground under it, so the body bends over bumps and down slopes instead of sticking out
  const sc = Math.abs(ctx.getTransform().a) / DPR; // screen px per art unit
  const gy0 = c.py + 1, wx0 = c.px + 0.5, fl = c._flip || 1;
  // work outward from the middle of the body. Where the ground jumps up (a pit wall) or drops away (a cliff) the body can't follow:
  // it bunches up against the wall, or stays level over the edge, and neighboring segments always stay joined.
  const offs = [], xs = [], sp0 = z * 0.16, mid = 4, at = x => (groundTop(wx0 + fl * x * sc / z, gy0) - gy0) * z / sc;
  xs[mid] = z * 0.62 - mid * sp0; offs[mid] = clamp(at(xs[mid]), -z * 0.35, z * 0.35);
  for (const d of [-1, 1]) { let blocked = 0; for (let i = mid + d; i >= 0 && i < n; i += d) { const px = xs[i - d], po = offs[i - d]; let nx = px - d * sp0, o = at(nx);
      if (blocked || o < po - sp0 * 1.6) { blocked++; nx = px - d * sp0 * 0.5; o = po - (blocked > 1 ? sp0 * 0.55 : sp0 * 0.2); } else if (o > po + sp0 * 1.6) o = po + sp0 * 0.25;
      xs[i] = nx; offs[i] = o; } }
  for (let p = 0; p < 2; p++) for (let i = 1; i < n - 1; i++) offs[i] = (offs[i - 1] + offs[i] * 2 + offs[i + 1]) / 4; // smooth the bend
  const seg = i => { const hump = Math.max(0, Math.sin(t - i * 0.75)) * z * 0.12 * mv; return [xs[i], z * 0.2 - hump + offs[i]]; };
  // prolegs
  for (let i = 0; i < n; i++) { const [x, y] = seg(i); if (i === 0 || (i > 2 && i < 6)) continue; ctx.fillStyle = '#4e8f22'; ctx.beginPath(); ctx.ellipse(x, Math.min(z * 0.36 + offs[i], y + z * 0.15), z * 0.04, z * 0.05, 0, 0, TAU); ctx.fill(); }
  for (let i = n - 1; i >= 1; i--) {
    const [x, y] = seg(i), r = z * (0.15 - (i > 6 ? (i - 6) * 0.015 : 0));
    gEll(x, y, r * 1.05, r, 0, i % 2 ? '#a8e264' : '#8dd148', '#3f7f19', -0.2, -0.6);
    ctx.strokeStyle = 'rgba(30,70,10,.65)'; ctx.lineWidth = Math.max(0.6, z * 0.014); ctx.beginPath(); ctx.ellipse(x, y, r * 1.05, r, 0, Math.PI * 0.95, Math.PI * 2.05); ctx.stroke(); // segment outline
    ctx.fillStyle = 'rgba(30,80,15,.5)'; ctx.beginPath(); ctx.ellipse(x, y - r * 0.6, r * 0.55, r * 0.16, 0, 0, TAU); ctx.fill(); // dark back stripe
    // side stripe and spiracle dot
    ctx.fillStyle = 'rgba(255,240,170,.75)'; ctx.beginPath(); ctx.ellipse(x, y + r * 0.35, r * 0.75, r * 0.12, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#2d4a12'; ctx.beginPath(); ctx.arc(x - r * 0.2, y + r * 0.1, r * 0.1, 0, TAU); ctx.fill();
    // fine bristles on top
    line([x, y - r, x - r * 0.15, y - r * 1.35], Math.max(1, z * 0.012), 'rgba(240,255,220,.8)');
  }
  // head capsule with eyes and jaws
  const [hx, hy] = seg(0);
  gEll(hx, hy, z * 0.13, z * 0.13, 0, '#f2c25a', '#9a6a14');
  eye(hx + z * 0.06, hy - z * 0.03, z * 0.025, false); eye(hx + z * 0.03, hy - z * 0.07, z * 0.018, false);
  line([hx + z * 0.1, hy + z * 0.06, hx + z * 0.15, hy + z * 0.08], Math.max(1, z * 0.025), '#3a2508');
  line([hx + z * 0.02, hy - z * 0.12, hx + z * 0.07, hy - z * 0.2], Math.max(1, z * 0.015), '#6a4a12');
}

// ---------- springtail ----------
function artSpringtail(c, z) {
  const hop = c.fast > 1 ? Math.abs(Math.sin(S.t * 9 + c.id)) * z * 0.25 : 0;
  ctx.translate(0, -hop);
  gEll(0, z * 0.2, z * 0.2, z * 0.09, 0.1, '#d6e1ef', '#7d8ea8');
  for (let i = 0; i < 3; i++) line([-z * 0.08 + i * z * 0.07, z * 0.13, -z * 0.08 + i * z * 0.07, z * 0.27], Math.max(1, z * 0.012), 'rgba(80,95,120,.6)');
  gEll(z * 0.18, z * 0.17, z * 0.07, z * 0.06, 0, '#c7d4e6', '#6c7d98');
  line([z * 0.22, z * 0.13, z * 0.32, z * 0.04, z * 0.38, z * 0.06], Math.max(1, z * 0.015), '#6c7d98');
  line([-z * 0.18, z * 0.24, -z * 0.05, z * 0.32], Math.max(1, z * 0.018), '#8a9ab3'); // the spring under its tail
  eye(z * 0.2, z * 0.15, z * 0.015, false);
}

// ---------- termites ----------
function artTermite(c, z, soldier) {
  const t = S.t * 12 + c.id, mv = moving(c) ? 1 : 0.15;
  for (let i = 0; i < 3; i++) { const ph = Math.sin(t + i * 2.1) * mv * z * 0.04; line([-z * 0.02 + i * z * 0.09, z * 0.12, -z * 0.04 + i * z * 0.1 + ph, z * 0.22, -z * 0.08 + i * z * 0.11 + ph, z * 0.3], Math.max(1, z * 0.022), '#b8916a'); }
  // soft, pale, see-through abdomen with bands
  gEll(-z * 0.2, z * 0.12, z * 0.25, z * 0.13, 0, '#fff6e6', '#d8bf98');
  ctx.strokeStyle = 'rgba(170,130,90,.45)'; ctx.lineWidth = Math.max(1, z * 0.015);
  for (let i = 0; i < 5; i++) { const sx = -z * 0.38 + i * z * 0.08; ctx.beginPath(); ctx.moveTo(sx, z * 0.02); ctx.quadraticCurveTo(sx - z * 0.02, z * 0.12, sx, z * 0.23); ctx.stroke(); }
  ctx.fillStyle = 'rgba(150,110,60,.35)'; ctx.beginPath(); ctx.ellipse(-z * 0.22, z * 0.13, z * 0.12, z * 0.05, 0, 0, TAU); ctx.fill(); // gut showing through
  gEll(z * 0.07, z * 0.11, z * 0.1, z * 0.08, 0, '#fbe9cc', '#cfae80');
  if (soldier) {
    // big armored head and long jaws for blocking tunnels
    gEll(z * 0.25, z * 0.07, z * 0.17, z * 0.11, 0.05, '#e39a4c', '#8c4a14');
    line([z * 0.38, z * 0.04, z * 0.55, z * 0.0, z * 0.6, z * 0.06], Math.max(1.5, z * 0.035), '#4a230a');
    line([z * 0.38, z * 0.12, z * 0.55, z * 0.15, z * 0.6, z * 0.09], Math.max(1.5, z * 0.035), '#4a230a');
    shine(z * 0.2, z * 0.02, z * 0.08, z * 0.025, 0.4);
  } else {
    gEll(z * 0.2, z * 0.09, z * 0.09, z * 0.08, 0, '#f0c98f', '#a8763c');
    line([z * 0.27, z * 0.12, z * 0.32, z * 0.15], Math.max(1, z * 0.025), '#5a3410');
  }
  // beaded antennae
  const ax = soldier ? z * 0.32 : z * 0.24;
  ctx.fillStyle = '#c99a63'; for (let i = 1; i <= 5; i++) { ctx.beginPath(); ctx.arc(ax + i * z * 0.035, z * 0.03 - i * z * 0.03 + Math.sin(t * 0.3) * z * 0.01 * i, z * 0.014, 0, TAU); ctx.fill(); }
}

// ---------- aphids (drawn by the food code) ----------
function artAphid(x, y, z, flip, n) {
  ctx.save(); ctx.translate(x, y); ctx.scale(flip, 1);
  for (let i = 0; i < 3; i++) line([-z * 0.04 + i * z * 0.05, z * 0.06, -z * 0.06 + i * z * 0.06, z * 0.12], Math.max(1, z * 0.012), '#3f7a22');
  ctx.fillStyle = '#9be15d'; ctx.beginPath(); ctx.moveTo(-z * 0.17, z * 0.03); ctx.quadraticCurveTo(-z * 0.14, -z * 0.13, z * 0.04, -z * 0.09); ctx.quadraticCurveTo(z * 0.13, -z * 0.04, z * 0.1, z * 0.05); ctx.quadraticCurveTo(-z * 0.02, z * 0.11, -z * 0.17, z * 0.03); ctx.fill();
  ctx.fillStyle = 'rgba(40,110,20,.35)'; ctx.beginPath(); ctx.ellipse(-z * 0.04, z * 0.03, z * 0.1, z * 0.04, 0, 0, TAU); ctx.fill();
  line([-z * 0.12, -z * 0.05, -z * 0.18, -z * 0.12], Math.max(1, z * 0.018), '#5aa833'); // the little tail pipes
  shine(-z * 0.05, -z * 0.07, z * 0.05, z * 0.02, 0.6);
  eye(z * 0.08, -z * 0.02, z * 0.015, false);
  line([z * 0.1, -z * 0.04, z * 0.2, -z * 0.12], Math.max(1, z * 0.01), '#4f8f2a');
  ctx.restore();
}
