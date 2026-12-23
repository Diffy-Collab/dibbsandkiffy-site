// artbuilds.js — redrawn buildings from the art review: real materials (clay pellets, stone, wood grain,
// silk, leaves), shading and outlines. The old flat versions are skipped by emptying their lists for a moment.
'use strict';
const smoothPoly = pts => { ctx.beginPath(); const n = pts.length; for (let i = 0; i <= n; i++) { const a = pts[i % n], b = pts[(i + 1) % n], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; if (!i) ctx.moveTo(mx, my); else ctx.quadraticCurveTo(a[0], a[1], mx, my); } ctx.closePath(); };
const STONES = [['#efe9df', '#aaa398', '#5c564e'], ['#e2cdb8', '#a88a70', '#563f30'], ['#d2dae2', '#8a96a4', '#434c58'], ['#eedcbc', '#b89c70', '#5e4a34'], ['#d8d2c8', '#8e8880', '#3e3a36']];
// a shaded, irregular stone with speckles and sometimes a crack
function stone(px, py, r, seed, flat = 0.78) {
  const pal = STONES[Math.floor(hash(seed, 1, 60) * STONES.length)], pts = [];
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, rr = r * (0.82 + hash(seed, i, 61) * 0.3); pts.push([px + Math.cos(a) * rr, py + Math.sin(a) * rr * flat]); }
  ctx.fillStyle = 'rgba(20,10,4,.35)'; ctx.beginPath(); ctx.ellipse(px + r * 0.12, py + r * flat * 0.75, r * 0.95, r * 0.25, 0, 0, TAU); ctx.fill();
  smoothPoly(pts); ctx.fillStyle = rg2(px, py, Math.max(0.5, r * 0.08), r * 1.15, pal, -r * 0.35, -r * 0.4); ctx.fill();
  ctx.strokeStyle = 'rgba(30,22,16,.55)'; ctx.lineWidth = Math.max(0.6, r * 0.08); ctx.stroke();
  if (r > 2.5) { ctx.save(); ctx.clip(); ctx.fillStyle = 'rgba(40,30,24,.35)'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(px + (hash(seed, i, 62) - 0.5) * r * 1.4, py + (hash(seed, i, 63) - 0.5) * r, Math.max(0.4, r * 0.06), 0, TAU); ctx.fill(); }
    if (hash(seed, 9, 64) < 0.4) { ctx.strokeStyle = 'rgba(30,22,16,.45)'; ctx.lineWidth = Math.max(0.5, r * 0.05); ctx.beginPath(); ctx.moveTo(px - r * 0.2, py - r * 0.6); ctx.lineTo(px, py - r * 0.1); ctx.lineTo(px + r * 0.25, py + r * 0.3); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(px - r * 0.35, py - r * 0.4, r * 0.28, r * 0.12, -0.5, 0, TAU); ctx.fill(); ctx.restore(); }
}
// the flat head of a door-keeper ant: thick, pitted, dark-rimmed shield
function doorHead(cx, cy, r) {
  ctx.fillStyle = 'rgba(15,8,3,.45)'; ctx.beginPath(); ctx.arc(cx + r * 0.06, cy + r * 0.08, r * 1.04, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fillStyle = rg2(cx, cy, 1, r, ['#b87a48', '#7a4422', '#3a1c0a'], -r * 0.3, -r * 0.35); ctx.fill(); ink(Math.max(0.8, r * 0.06), '#1e0e04');
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.7, 0, TAU); ctx.fillStyle = rg2(cx, cy, 1, r * 0.7, ['#9a5e34', '#5e3218'], -r * 0.2, -r * 0.2); ctx.fill(); ink(Math.max(0.6, r * 0.04), 'rgba(30,14,4,.7)');
  ctx.fillStyle = 'rgba(30,14,4,.55)'; for (let i = 0; i < 14; i++) { const a = i * 2.4, d = r * (0.15 + (i % 5) * 0.11); ctx.beginPath(); ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, Math.max(0.5, r * 0.045), 0, TAU); ctx.fill(); } // pits
  ctx.strokeStyle = '#2a1408'; ctx.lineWidth = Math.max(0.7, r * 0.07); for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(cx + s * r * 0.15, cy + r * 0.8); ctx.quadraticCurveTo(cx + s * r * 0.3, cy + r * 1.05, cx + s * r * 0.05, cy + r * 1.08); ctx.stroke(); } // mandibles
  ctx.lineWidth = Math.max(0.5, r * 0.04); for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(cx + s * r * 0.55, cy - r * 0.55); ctx.quadraticCurveTo(cx + s * r * 0.95, cy - r * 0.9, cx + s * r * 0.7, cy - r * 1.1); ctx.stroke(); } // tucked antennae
  ctx.fillStyle = 'rgba(255,230,200,.4)'; ctx.beginPath(); ctx.ellipse(cx - r * 0.35, cy - r * 0.42, r * 0.3, r * 0.12, -0.6, 0, TAU); ctx.fill();
}
// one linked ant in a living bridge
function bridgeAnt(bx, by, z, col, ph) {
  const hi = mixHex(col, '#ffffff', 0.35), lo = mixHex(col, '#000000', 0.55), w = Math.max(0.6, z * 0.022);
  ctx.strokeStyle = lo; ctx.lineWidth = Math.max(0.8, z * 0.025); ctx.lineCap = 'round';
  for (const [hx, fx, fy] of [[-0.06, -0.2, 0.16], [0.0, 0.02, 0.17], [0.05, 0.2, 0.15]]) { ctx.beginPath(); ctx.moveTo(bx + hx * z, by); ctx.lineTo(bx + (hx + fx) * 0.5 * z, by + z * 0.09 + Math.sin(ph) * z * 0.01); ctx.lineTo(bx + fx * z, by + fy * z); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(bx + z * 0.14, by - z * 0.02); ctx.lineTo(bx + z * 0.23, by - z * 0.07); ctx.lineTo(bx + z * 0.3, by - z * 0.01); ctx.stroke(); // front legs hook the next ant
  ctx.beginPath(); ctx.ellipse(bx - z * 0.1, by, z * 0.09, z * 0.065, 0.15, 0, TAU); ctx.fillStyle = rg2(bx - z * 0.1, by, 0.5, z * 0.1, [hi, col, lo], -z * 0.03, -z * 0.03); ctx.fill(); ink(w, 'rgba(0,0,0,.5)');
  ctx.beginPath(); ctx.ellipse(bx + z * 0.02, by - z * 0.01, z * 0.055, z * 0.035, 0, 0, TAU); ctx.fillStyle = rg2(bx, by, 0.5, z * 0.06, [hi, col, lo]); ctx.fill(); ink(w, 'rgba(0,0,0,.5)');
  ctx.beginPath(); ctx.ellipse(bx + z * 0.12, by - z * 0.02, z * 0.045, z * 0.04, 0, 0, TAU); ctx.fillStyle = rg2(bx + z * 0.12, by - z * 0.02, 0.5, z * 0.05, [hi, col, lo]); ctx.fill(); ink(w, 'rgba(0,0,0,.5)');
  ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.beginPath(); ctx.ellipse(bx - z * 0.12, by - z * 0.03, z * 0.04, z * 0.015, -0.3, 0, TAU); ctx.fill();
}
function drawBuildArt2(tx0, tx1, ty0, ty1, B) {
  const z = cam.z, vis = (x, y) => x >= tx0 - 3 && x <= tx1 + 3 && y >= ty0 - 6 && y <= ty1 + 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // pebble barricades: a stacked wall of mixed stones, chinked with soil
  for (const k of B.pebbles || []) { const x = KX(k), y = KY(k); if (!vis(x, y)) continue;
    ctx.fillStyle = 'rgba(70,42,20,.75)'; ctx.beginPath(); ctx.ellipse(wsx(x + 0.5), wsy(y + 0.86), z * 0.48, z * 0.16, 0, 0, TAU); ctx.fill();
    const ord = [3, 4, 0, 1, 2]; for (const i of ord) { const px = x + 0.18 + hash(x, y + i, 51) * 0.64, py = y + 0.85 - (i > 2 ? 0.32 : 0) - hash(x, i, 52) * 0.15, r = 0.15 + hash(y, i, 53) * 0.1; stone(wsx(px), wsy(py), r * z, x * 31 + y * 7 + i); } }
  // living bridges: a chain of linked ants, sagging a little
  if (B.bridges && B.bridges.size) { const col = antColor({});
    for (const k of B.bridges) { const x = KX(k), y = KY(k); if (!vis(x, y)) continue; const sy = wsy(y + 0.7);
      for (let i = 0; i < 3; i++) { const u = (i + 0.5) / 3, bx = wsx(x) + u * z, sag = Math.sin((x + u) * 1.3) * z * 0.04, wob = Math.sin(S.t * 3 + x + i) * z * 0.02; bridgeAnt(bx, sy + sag + wob, z, col, S.t * 4 + x + i); } } }
  // leaf awnings: arched leaves on twig props, veined and shaded
  for (const k of B.awnings || []) { const x = KX(k), y = KY(k); if (!vis(x, y)) continue;
    const lx = wsx(x + 0.5), ly = wsy(y + 0.3), tilt = (hash(x, y, 7) - 0.5) * 0.25, ow = Math.max(0.7, z * 0.02);
    ctx.fillStyle = 'rgba(10,30,5,.18)'; ctx.beginPath(); ctx.ellipse(lx, wsy(y + 1) - z * 0.02, z * 0.8, z * 0.08, 0, 0, TAU); ctx.fill(); // shade on the ground
    for (const s of [-1, 1]) { const tx = lx + s * z * 0.48; ctx.strokeStyle = '#5a3a1c'; ctx.lineWidth = Math.max(1, z * 0.05); ctx.beginPath(); ctx.moveTo(tx, ly + z * 0.08); ctx.lineTo(tx + s * z * 0.06, wsy(y + 1)); ctx.stroke(); ctx.strokeStyle = 'rgba(200,160,110,.5)'; ctx.lineWidth = Math.max(0.5, z * 0.015); ctx.stroke(); }
    ctx.save(); ctx.translate(lx, ly); ctx.rotate(tilt);
    ctx.beginPath(); ctx.moveTo(-z * 0.88, z * 0.06); ctx.bezierCurveTo(-z * 0.5, -z * 0.48, z * 0.5, -z * 0.5, z * 0.92, z * 0.0); ctx.bezierCurveTo(z * 0.5, z * 0.17, -z * 0.5, z * 0.2, -z * 0.88, z * 0.06); ctx.closePath();
    ctx.fillStyle = lg2(0, -z * 0.4, 0, z * 0.18, ['#9ed878', '#58a63e', '#2c6a22']); ctx.fill(); ctx.strokeStyle = '#1e4a14'; ctx.lineWidth = ow; ctx.stroke();
    ctx.save(); ctx.clip();
    ctx.strokeStyle = 'rgba(230,250,200,.7)'; ctx.lineWidth = Math.max(0.8, z * 0.03); ctx.beginPath(); ctx.moveTo(-z * 0.86, z * 0.05); ctx.quadraticCurveTo(0, -z * 0.28, z * 0.9, z * 0.0); ctx.stroke();
    ctx.lineWidth = Math.max(0.5, z * 0.014); ctx.strokeStyle = 'rgba(220,245,190,.45)'; ctx.beginPath(); for (let i = -3; i <= 3; i++) { const u = i / 4, mx = u * z * 0.85, my = -z * 0.21 * (1 - u * u) + z * 0.04; ctx.moveTo(mx, my); ctx.quadraticCurveTo(mx + z * 0.1, my - z * 0.12, mx + z * 0.16, my - z * 0.22); ctx.moveTo(mx, my); ctx.quadraticCurveTo(mx + z * 0.08, my + z * 0.06, mx + z * 0.14, my + z * 0.12); } ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.beginPath(); ctx.ellipse(-z * 0.25, -z * 0.22, z * 0.35, z * 0.05, -0.15, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(10,40,5,.35)'; ctx.fillRect(-z, z * 0.06, z * 2, z * 0.2); // the darker underside
    ctx.restore();
    ctx.fillStyle = '#c87a2a'; ctx.beginPath(); ctx.arc(z * 0.3, -z * 0.18, Math.max(0.6, z * 0.025), 0, TAU); ctx.fill(); // a bite mark spot of autumn
    ctx.restore(); }
  // door-head gates
  for (const k of B.gates || []) { const x = KX(k), y = KY(k); if (!vis(x, y)) continue; const cx = wsx(x + 0.5), cy = wsy(y + 0.5);
    ctx.strokeStyle = 'rgba(160,110,70,.85)'; ctx.lineWidth = Math.max(1.5, z * 0.08); ctx.beginPath(); ctx.arc(cx, cy, z * 0.47, 0, TAU); ctx.stroke(); // packed rim
    ctx.fillStyle = 'rgba(200,150,100,.7)'; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * z * 0.47, cy + Math.sin(a) * z * 0.47, Math.max(0.6, z * (0.035 + hash(x, i, 71) * 0.025)), 0, TAU); ctx.fill(); }
    if (S.gateShut) doorHead(cx, cy, z * 0.42);
    else { ctx.fillStyle = rg2(cx, cy, 1, z * 0.44, ['#0a0604', '#1e120a', '#3a2414']); ctx.beginPath(); ctx.arc(cx, cy, z * 0.43, 0, TAU); ctx.fill(); doorHead(cx + z * 0.32, cy + z * 0.24, z * 0.17); } }
  // air chimneys: a turret of stacked clay pellets with air shimmering out
  for (const c of B.chimneys || []) { const x = c.x, s = gtop(x); if (!vis(x, s)) continue;
    groundFoot(x, 1, z); const bx = wsx(x + 0.5), by = wsy(s), H = z * 2.2, hw = v => z * (0.9 - 0.45 * v), ow = Math.max(0.8, z * 0.03);
    ctx.fillStyle = 'rgba(20,10,4,.3)'; ctx.beginPath(); ctx.ellipse(bx + z * 0.2, by + 1, z * 1.05, z * 0.18, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(bx - z * 0.92, by + 2); ctx.quadraticCurveTo(bx - z * 0.55, by - z, bx - z * 0.45, by - H); ctx.lineTo(bx + z * 0.45, by - H); ctx.quadraticCurveTo(bx + z * 0.55, by - z, bx + z * 0.92, by + 2); ctx.closePath();
    ctx.fillStyle = lg2(bx - z * 0.9, 0, bx + z * 0.9, 0, ['#dca068', '#b8743f', '#7a4520']); ctx.fill();
    ctx.save(); ctx.clip();
    for (let r = 0; r < 11; r++) { const v = r / 10.5, y0 = by - v * H, w = hw(v), n = Math.max(3, Math.round(w * 2 / (z * 0.2))); for (let i = 0; i <= n; i++) { const px = bx - w + (i + (r % 2) * 0.5 + (hash(x * 7 + r, i, 81) - 0.5) * 0.3) * (w * 2 / n), sh = (px - bx) / (w + 1) + (hash(x + r, i, 82) - 0.5) * 0.5, pr = z * (0.095 + hash(r, x + i, 83) * 0.035);
        ctx.fillStyle = rg2(px, y0, 0.5, pr * 1.2, [mixHex('#e8b07a', '#7a4520', clamp(sh * 0.5 + 0.25, 0, 1)), mixHex('#b8743f', '#5a3214', clamp(sh * 0.5 + 0.3, 0, 1))], -pr * 0.3, -pr * 0.4); ctx.beginPath(); ctx.ellipse(px, y0, pr, pr * 0.8, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(70,35,12,.35)'; ctx.lineWidth = Math.max(0.4, z * 0.012); ctx.stroke(); } }
    ctx.restore();
    ctx.beginPath(); ctx.moveTo(bx - z * 0.92, by + 2); ctx.quadraticCurveTo(bx - z * 0.55, by - z, bx - z * 0.45, by - H); ctx.lineTo(bx + z * 0.45, by - H); ctx.quadraticCurveTo(bx + z * 0.55, by - z, bx + z * 0.92, by + 2); ink(ow, '#4a2610');
    ctx.beginPath(); ctx.ellipse(bx, by - H, z * 0.52, z * 0.15, 0, 0, TAU); ctx.fillStyle = lg2(0, by - H - z * 0.15, 0, by - H + z * 0.15, ['#e8b07a', '#a8632e']); ctx.fill(); ink(ow, '#4a2610');
    ctx.beginPath(); ctx.ellipse(bx, by - H + z * 0.01, z * 0.36, z * 0.09, 0, 0, TAU); ctx.fillStyle = rg2(bx, by - H + z * 0.03, 0.5, z * 0.36, ['#0a0502', '#2a1408', '#5a3018']); ctx.fill();
    ctx.strokeStyle = '#4c9a33'; ctx.lineWidth = Math.max(0.8, z * 0.035); ctx.beginPath(); for (let i = 0; i < 6; i++) { const gx = bx - z * 1.05 + i * z * 0.42 + (i > 2 ? z * 0.3 : 0); ctx.moveTo(gx, by + 1); ctx.lineTo(gx + (hash(x, i, 72) - 0.5) * z * 0.2, by - z * (0.2 + hash(x, i, 73) * 0.25)); } ctx.stroke();
    for (let i = 0; i < 3; i++) { const p = (S.t * 0.45 + i / 3) % 1; ctx.strokeStyle = `rgba(255,255,255,${(0.45 * (1 - p)).toFixed(2)})`; ctx.lineWidth = Math.max(1, z * (0.04 + p * 0.06)); ctx.beginPath(); const sx = bx + (i - 1) * z * 0.12, sy = by - H - z * 0.1 - p * z * 1.6; ctx.moveTo(sx, sy); ctx.bezierCurveTo(sx + Math.sin(S.t * 2 + i) * z * 0.35, sy - z * 0.35, sx - Math.sin(S.t * 1.7 + i) * z * 0.3, sy - z * 0.6, sx + Math.sin(S.t + i) * z * 0.2, sy - z * 0.9); ctx.stroke(); } }
  // dew collectors: a cupped leaf on a jointed stalk, pooling water in the morning
  for (const d of B.dews || []) { const x = d.x, s = gtop(x); if (!vis(x, s)) continue;
    const bx = wsx(x + 0.5), by = wsy(s), ow = Math.max(0.8, z * 0.03), wet = tod() < 0.3;
    ctx.beginPath(); ctx.moveTo(bx - z * 0.08, by); ctx.lineTo(bx - z * 0.05, by - z * 1.6); ctx.lineTo(bx + z * 0.05, by - z * 1.6); ctx.lineTo(bx + z * 0.09, by); ctx.closePath(); ctx.fillStyle = lg2(bx - z * 0.1, 0, bx + z * 0.1, 0, ['#9ccc65', '#5a8f2f', '#2e5a18']); ctx.fill(); ink(ow * 0.8, '#1e3a10');
    ctx.strokeStyle = '#2e5a18'; ctx.lineWidth = Math.max(0.6, z * 0.025); for (const v of [0.35, 0.75, 1.15]) { ctx.beginPath(); ctx.moveTo(bx - z * 0.08, by - z * v); ctx.lineTo(bx + z * 0.08, by - z * v); ctx.stroke(); }
    ctx.strokeStyle = '#3e6e1c'; ctx.lineWidth = Math.max(0.8, z * 0.03); ctx.beginPath(); ctx.moveTo(bx, by - z * 0.75); ctx.quadraticCurveTo(bx + z * 0.3, by - z * 0.9, bx + z * 0.42, by - z * 0.75); ctx.stroke(); ctx.fillStyle = '#6aa83a'; ctx.beginPath(); ctx.ellipse(bx + z * 0.42, by - z * 0.78, z * 0.14, z * 0.06, 0.4, 0, TAU); ctx.fill(); // a side leaflet
    const L = z * 1.1, top = by - z * 2.2, bot = by - z * 1.2;
    ctx.beginPath(); ctx.ellipse(bx, top, L, z * 0.2, 0, Math.PI, TAU); ctx.lineTo(bx + L, top); ctx.quadraticCurveTo(bx, bot, bx - L, top); ctx.closePath(); ctx.fillStyle = lg2(0, top - z * 0.2, 0, bot, ['#2e5a18', '#3e7a22']); ctx.fill(); // the inside of the cup
    if (wet) { ctx.beginPath(); ctx.ellipse(bx, top + z * 0.12, L * 0.6, z * 0.1, 0, 0, TAU); ctx.fillStyle = rg2(bx, top + z * 0.12, 1, L * 0.6, ['rgba(230,250,255,.95)', 'rgba(140,210,240,.85)', 'rgba(70,150,200,.7)'], -L * 0.2, -z * 0.04); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.ellipse(bx - L * 0.25, top + z * 0.09, L * 0.14, z * 0.025, 0, 0, TAU); ctx.fill(); }
    ctx.beginPath(); ctx.moveTo(bx - L, top); ctx.quadraticCurveTo(bx, bot, bx + L, top); ctx.ellipse(bx, top, L, z * 0.2, 0, 0, Math.PI, false); ctx.closePath();
    ctx.fillStyle = lg2(0, top, 0, bot, ['#b4e08a', '#7cb342', '#3e7a22']); ctx.fill(); ink(ow, '#1e4a10');
    ctx.save(); ctx.clip(); ctx.strokeStyle = 'rgba(240,255,210,.55)'; ctx.lineWidth = Math.max(0.6, z * 0.02); ctx.beginPath(); ctx.moveTo(bx, top + z * 0.2); ctx.lineTo(bx, bot); for (let i = 1; i <= 3; i++) for (const sx of [-1, 1]) { ctx.moveTo(bx, top + z * 0.2 + i * z * 0.18); ctx.quadraticCurveTo(bx + sx * L * 0.3, top + z * 0.1 + i * z * 0.14, bx + sx * L * (0.45 + i * 0.12), top + z * 0.05 + i * z * 0.05); } ctx.stroke(); ctx.restore();
    ctx.strokeStyle = 'rgba(220,250,180,.8)'; ctx.lineWidth = Math.max(0.6, z * 0.025); ctx.beginPath(); ctx.ellipse(bx, top, L * 0.98, z * 0.19, 0, 0.15, Math.PI - 0.15); ctx.stroke(); // rim highlight
    if (wet) for (let i = 0; i < 6; i++) { const u = -0.85 + i * 0.34, dx = bx + u * L, dy = top + Math.sqrt(Math.max(0, 1 - u * u)) * z * 0.19; ctx.fillStyle = rg2(dx, dy, 0.3, z * 0.07, ['#ffffff', 'rgba(190,235,255,.9)', 'rgba(90,170,220,.8)'], -z * 0.02, -z * 0.02); ctx.beginPath(); ctx.arc(dx, dy, z * (0.05 + (i % 2) * 0.02), 0, TAU); ctx.fill(); } }
  // the scent beacon: a resin-soaked gland on a twig staff, sending up a pink plume
  if (B.beacon && vis(B.beacon.x, B.beacon.y)) { const bx = wsx(B.beacon.x + 0.5), by = wsy(B.beacon.y + 1), ow = Math.max(0.8, z * 0.03);
    ctx.fillStyle = 'rgba(20,10,4,.3)'; ctx.beginPath(); ctx.ellipse(bx, by, z * 0.4, z * 0.08, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(bx - z * 0.08, by); ctx.lineTo(bx - z * 0.04, by - z * 1.35); ctx.lineTo(bx + z * 0.04, by - z * 1.35); ctx.lineTo(bx + z * 0.07, by); ctx.closePath(); ctx.fillStyle = lg2(bx - z * 0.08, 0, bx + z * 0.08, 0, ['#a8784a', '#6a4220', '#3a2210']); ctx.fill(); ink(ow * 0.8, '#2a1608');
    ctx.strokeStyle = 'rgba(40,20,8,.6)'; ctx.lineWidth = Math.max(0.5, z * 0.015); for (const v of [0.3, 0.7, 1.05]) { ctx.beginPath(); ctx.arc(bx + z * 0.02, by - z * v, z * 0.03, 0, TAU); ctx.stroke(); }
    for (let i = 0; i < 7; i++) { const p = (S.t * 0.3 + i / 7) % 1, px = bx + Math.sin(S.t * 0.9 + i * 2) * z * 0.45 * p, py = by - z * 1.55 - p * z * 2.2, r = z * (0.14 + p * 0.38); ctx.fillStyle = rg2(px, py, 0.5, r, [`rgba(255,160,210,${(0.8 * (1 - p)).toFixed(2)})`, `rgba(240,80,165,${(0.45 * (1 - p)).toFixed(2)})`, 'rgba(240,90,170,0)']); ctx.beginPath(); ctx.arc(px, py, r, 0, TAU); ctx.fill(); }
    ctx.strokeStyle = 'rgba(255,150,205,.8)'; ctx.lineWidth = Math.max(1, z * 0.045); ctx.beginPath(); for (let i = 0; i <= 14; i++) { const v = i / 14, px = bx + Math.sin(v * 9 - S.t * 2) * z * 0.22 * v, py = by - z * 1.6 - v * z * 1.8; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke();
    ctx.fillStyle = 'rgba(255,235,250,.9)'; for (let i = 0; i < 5; i++) { const p = (S.t * 0.5 + i / 5) % 1; ctx.beginPath(); ctx.arc(bx + Math.sin(i * 3 + S.t) * z * 0.5 * p, by - z * 1.6 - p * z * 1.6, Math.max(0.6, z * 0.025), 0, TAU); ctx.fill(); }
    ctx.beginPath(); ctx.ellipse(bx, by - z * 1.5, z * 0.17, z * 0.2, 0, 0, TAU); ctx.fillStyle = rg2(bx, by - z * 1.5, 0.5, z * 0.22, ['#ffd0e8', '#e8489a', '#7a1048'], -z * 0.06, -z * 0.07); ctx.fill(); ink(ow, '#4a0828');
    ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = Math.max(0.5, z * 0.012); for (const v of [-0.08, 0.02, 0.1]) { ctx.beginPath(); ctx.moveTo(bx - z * 0.17, by - z * 1.5 + v * z); ctx.quadraticCurveTo(bx, by - z * 1.45 + v * z, bx + z * 0.17, by - z * 1.52 + v * z); ctx.stroke(); } // silk wraps
    ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.ellipse(bx - z * 0.06, by - z * 1.58, z * 0.05, z * 0.03, -0.5, 0, TAU); ctx.fill(); }
}
(() => { const dn = window.drawNest; window.drawNest = function (tx0, tx1, ty0, ty1) {
  const B = { pebbles: S.pebbles, bridges: S.bridges, awnings: S.awnings, gates: S.gates, chimneys: S.chimneys, dews: S.dews, beacon: S.beacon };
  S.pebbles = new Set(); S.bridges = new Set(); S.awnings = new Set(); S.gates = new Set(); S.chimneys = []; S.dews = []; S.beacon = null;
  try { dn.apply(this, arguments); } finally { Object.assign(S, B); }
  ctx.save(); try { drawBuildArt2(tx0, tx1, ty0, ty1, B); } finally { ctx.restore(); }
}; })();

// ---------- highways, lifts and water wheels ----------
function drawBuildArt3(tx0, tx1, ty0, ty1, B) {
  const z = cam.z, vis = (x, y) => x >= tx0 && x <= tx1 && y >= ty0 && y <= ty1; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // ant highways: a packed trail bed, pebble edging and a glowing scent line flowing along it
  if (B.hw && B.hw.size) {
    const path = () => { ctx.beginPath(); for (const k of B.hw) { const x = KX(k), y = KY(k); if (!vis(x, y)) continue; const cx = wsx(x + 0.5), cy = wsy(y + 0.62); let any = false;
      for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) if (B.hw.has(K(x + dx, y + dy))) { ctx.moveTo(cx, cy); ctx.lineTo(wsx(x + dx + 0.5), wsy(y + dy + 0.62)); any = true; }
      if (!any) { ctx.moveTo(cx - z * 0.2, cy); ctx.lineTo(cx + z * 0.2, cy); } } };
    path(); ctx.strokeStyle = 'rgba(40,22,8,.45)'; ctx.lineWidth = Math.max(3, z * 0.34); ctx.stroke();
    ctx.strokeStyle = 'rgba(176,126,72,.75)'; ctx.lineWidth = Math.max(2, z * 0.26); ctx.stroke();
    ctx.strokeStyle = 'rgba(214,170,110,.55)'; ctx.lineWidth = Math.max(1, z * 0.12); ctx.stroke();
    if (z >= 6) { ctx.save(); ctx.setLineDash([z * 0.3, z * 0.25]); ctx.lineDashOffset = -S.t * z * 0.8; ctx.strokeStyle = 'rgba(255,214,110,.85)'; ctx.lineWidth = Math.max(1, z * 0.04); ctx.shadowColor = 'rgba(255,200,80,.8)'; ctx.shadowBlur = z * 0.15; ctx.stroke(); ctx.restore(); }
    if (z >= 9) for (const k of B.hw) { const x = KX(k), y = KY(k); if (!vis(x, y)) continue;
      for (let i = 0; i < 3; i++) { const u = hash(x, y + i, 74), side = i % 2 ? 0.78 : 0.47; stone(wsx(x + u), wsy(y + side), z * (0.04 + hash(x, i, 75) * 0.03), x * 13 + y * 5 + i, 0.7); }
      ctx.fillStyle = 'rgba(60,35,15,.4)'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(wsx(x + 0.1 + i * 0.25), wsy(y + 0.6 + (i % 2) * 0.05), Math.max(0.5, z * 0.018), 0, TAU); ctx.fill(); } } // tiny footprints
  }
  // silk lifts: a twisted double strand with anchor pads and a leaf car on guy threads
  if (B.lift && B.lift.size) {
    for (const k of B.lift) { const x = KX(k), y = KY(k); if (!vis(x, y)) continue; const cx = wsx(x + 0.5);
      for (const s of [1, -1]) { ctx.strokeStyle = s > 0 ? 'rgba(255,255,255,.85)' : 'rgba(210,220,235,.7)'; ctx.lineWidth = Math.max(0.8, z * 0.03); ctx.beginPath(); for (let i = 0; i <= 8; i++) { const v = y + i / 8, px = cx + s * Math.sin(v * 7) * z * 0.04; i ? ctx.lineTo(px, wsy(v)) : ctx.moveTo(px, wsy(v)); } ctx.stroke(); } }
    for (const k of B.lift) { const x = KX(k), y = KY(k); if (B.lift.has(K(x, y - 1)) || x < tx0 || x > tx1) continue;
      let n = 1; while (n < 60 && B.lift.has(K(x, y + n))) n++; if (y + n < ty0 || y > ty1) continue;
      const cx = wsx(x + 0.5), top = wsy(y), bot = wsy(y + n);
      ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = Math.max(0.5, z * 0.012); ctx.beginPath(); for (const dx of [-0.35, -0.18, 0.18, 0.35]) { ctx.moveTo(cx, top + z * 0.12); ctx.lineTo(cx + dx * z, top); } ctx.stroke();
      for (const ay of [top + z * 0.12, bot - z * 0.05]) { ctx.beginPath(); ctx.ellipse(cx, ay, z * 0.12, z * 0.07, 0, 0, TAU); ctx.fillStyle = rg2(cx, ay, 0.5, z * 0.13, ['#ffffff', '#e4e8ee', '#a8b0bc'], -z * 0.04, -z * 0.03); ctx.fill(); ink(Math.max(0.5, z * 0.012), 'rgba(90,100,120,.6)'); }
      const p = (Math.sin(S.t * 0.8 + x) * 0.5 + 0.5) * (n - 0.3), py = wsy(y + p + 0.2), hw = z * 0.4;
      ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = Math.max(0.5, z * 0.012); ctx.beginPath(); ctx.moveTo(cx - hw * 0.9, py); ctx.lineTo(cx, py - z * 0.4); ctx.lineTo(cx + hw * 0.9, py); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - hw, py - z * 0.02); ctx.quadraticCurveTo(cx, py + z * 0.18, cx + hw, py - z * 0.04); ctx.quadraticCurveTo(cx + hw * 0.8, py - z * 0.1, cx + hw * 0.55, py - z * 0.04); ctx.quadraticCurveTo(cx, py + z * 0.02, cx - hw * 0.6, py - z * 0.05); ctx.quadraticCurveTo(cx - hw * 0.85, py - z * 0.1, cx - hw, py - z * 0.02); ctx.closePath();
      ctx.fillStyle = lg2(0, py - z * 0.1, 0, py + z * 0.15, ['#b4e08a', '#6aa83a', '#2e5a18']); ctx.fill(); ink(Math.max(0.6, z * 0.02), '#1e3a10');
      ctx.strokeStyle = 'rgba(230,250,200,.6)'; ctx.lineWidth = Math.max(0.5, z * 0.014); ctx.beginPath(); ctx.moveTo(cx - hw * 0.9, py + z * 0.01); ctx.quadraticCurveTo(cx, py + z * 0.12, cx + hw * 0.9, py); ctx.stroke(); }
  }
  // water wheels: a twig wheel with a bark rim, leaf paddles and an acorn-cap hub
  for (const w of B.wheels || []) { if (!vis(w.x, w.y)) continue;
    const cx = wsx(w.x + 0.5), cy = wsy(w.y + 0.5), r = z * 0.85, ow = Math.max(0.7, z * 0.025);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(w.rot);
    for (let i = 0; i < 8; i++) { ctx.save(); ctx.rotate(i * Math.PI / 4);
      ctx.beginPath(); ctx.moveTo(-r * 0.08, -r * 0.6); ctx.quadraticCurveTo(r * 0.34, -r * 0.82, r * 0.1, -r * 1.22); ctx.quadraticCurveTo(-r * 0.26, -r * 0.92, -r * 0.08, -r * 0.6); ctx.closePath();
      ctx.fillStyle = lg2(-r * 0.1, 0, r * 0.2, 0, ['#a8d470', '#5e9a32', '#2e5a18']); ctx.fill(); ink(ow, '#1e3a10');
      ctx.strokeStyle = 'rgba(230,250,200,.55)'; ctx.lineWidth = Math.max(0.4, z * 0.012); ctx.beginPath(); ctx.moveTo(-r * 0.06, -r * 0.64); ctx.quadraticCurveTo(r * 0.1, -r * 0.9, r * 0.08, -r * 1.18); ctx.stroke(); ctx.restore(); }
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.PI / 8; ctx.strokeStyle = '#5a3a1c'; ctx.lineWidth = Math.max(1, z * 0.06); ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * 0.14, Math.sin(a) * r * 0.14); ctx.lineTo(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72); ctx.stroke(); ctx.strokeStyle = 'rgba(210,170,120,.55)'; ctx.lineWidth = Math.max(0.5, z * 0.018); ctx.stroke(); }
    ctx.strokeStyle = '#3a2410'; ctx.lineWidth = Math.max(2, z * 0.13); ctx.beginPath(); ctx.arc(0, 0, r * 0.72, 0, TAU); ctx.stroke();
    ctx.strokeStyle = '#8a5a32'; ctx.lineWidth = Math.max(1.4, z * 0.09); ctx.stroke();
    ctx.strokeStyle = 'rgba(230,190,140,.6)'; ctx.lineWidth = Math.max(0.5, z * 0.02); ctx.beginPath(); ctx.arc(0, 0, r * 0.69, Math.PI * 1.05, Math.PI * 1.6); ctx.stroke();
    ctx.strokeStyle = 'rgba(40,22,8,.6)'; ctx.lineWidth = Math.max(0.4, z * 0.012); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * 0.67, Math.sin(a) * r * 0.67); ctx.lineTo(Math.cos(a + 0.08) * r * 0.77, Math.sin(a + 0.08) * r * 0.77); ctx.stroke(); } // bark ticks
    ctx.beginPath(); ctx.arc(0, 0, r * 0.2, 0, TAU); ctx.fillStyle = rg2(0, 0, 0.5, r * 0.22, ['#c8a070', '#8a6038', '#4a3018'], -r * 0.06, -r * 0.07); ctx.fill(); ink(ow, '#2a1808');
    ctx.save(); ctx.clip(); ctx.strokeStyle = 'rgba(50,30,12,.45)'; ctx.lineWidth = Math.max(0.4, z * 0.012); for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * r * 0.07 - r * 0.2, -r * 0.2); ctx.lineTo(i * r * 0.07 + r * 0.2, r * 0.2); ctx.moveTo(i * r * 0.07 + r * 0.2, -r * 0.2); ctx.lineTo(i * r * 0.07 - r * 0.2, r * 0.2); ctx.stroke(); } ctx.restore(); // acorn-cap scales
    ctx.fillStyle = '#3a2410'; ctx.beginPath(); ctx.arc(0, 0, r * 0.06, 0, TAU); ctx.fill();
    ctx.restore();
    if (w.spin && z >= 8) for (let i = 0; i < 5; i++) { const a = S.t * 4 + i * 1.3; ctx.fillStyle = rg2(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 0.3, z * 0.08, ['#ffffff', 'rgba(150,210,240,.7)']); ctx.beginPath(); ctx.arc(cx + Math.cos(a) * r * 1.05, cy + Math.sin(a) * r * 1.05, z * (0.04 + (i % 2) * 0.03), 0, TAU); ctx.fill(); } }
}
(() => { const db = window.drawBuilds; window.drawBuilds = function (tx0, tx1, ty0, ty1) {
  const B = { hw: S.hw, lift: S.lift, wheels: S.wheels };
  S.hw = new Set(); S.lift = new Set(); S.wheels = [];
  ctx.save(); try { drawBuildArt3(tx0, tx1, ty0, ty1, B); } finally { ctx.restore(); }
  try { db.apply(this, arguments); } finally { Object.assign(S, B); }
}; })();

// ---------- bug hotel ----------
function hotelArt(z, t) {
  const ow = Math.max(0.8, z * 0.035); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(0, 0, z * 1.6, z * 0.25, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = lg2(-z * 0.14, 0, z * 0.14, 0, ['#a8743e', '#6a4220', '#3e2410']); ctx.fillRect(-z * 0.14, -z * 1.25, z * 0.28, z * 1.25); ctx.strokeStyle = '#2a1608'; ctx.lineWidth = ow; ctx.strokeRect(-z * 0.14, -z * 1.25, z * 0.28, z * 1.25);
  ctx.strokeStyle = 'rgba(40,20,8,.4)'; ctx.lineWidth = Math.max(0.5, z * 0.015); ctx.beginPath(); ctx.moveTo(-z * 0.05, -z * 1.2); ctx.lineTo(-z * 0.04, 0); ctx.moveTo(z * 0.06, -z * 1.1); ctx.lineTo(z * 0.07, -z * 0.2); ctx.stroke();
  // the box: planks with grain, a thick frame and three shelves of nesting spots
  const X0 = -z * 1.2, Y0 = -z * 3.4, W = z * 2.4, H = z * 2.2;
  ctx.fillStyle = lg2(X0, 0, X0 + W, 0, ['#c89058', '#a8743e', '#7a4a22']); ctx.fillRect(X0, Y0, W, H);
  ctx.fillStyle = 'rgba(30,15,5,.75)'; ctx.fillRect(X0 + z * 0.12, Y0 + z * 0.12, W - z * 0.24, H - z * 0.24);
  // top shelf: hollow reed stems
  for (let i = 0; i < 7; i++) { const cx = X0 + z * 0.32 + i * z * 0.29, cy = Y0 + z * 0.42; ctx.beginPath(); ctx.arc(cx, cy, z * 0.14, 0, TAU); ctx.fillStyle = rg2(cx, cy, 0.5, z * 0.15, ['#f4e0b0', '#d8b878', '#9a7a40'], -z * 0.04, -z * 0.05); ctx.fill(); ink(Math.max(0.5, z * 0.015), '#5a3a18');
    ctx.beginPath(); ctx.arc(cx, cy, z * 0.075, 0, TAU); ctx.fillStyle = rg2(cx, cy, 0.3, z * 0.08, ['#050302', '#2a1a0a']); ctx.fill();
    if (typeof hotelCap === 'function') hotelCap(cx, cy, i, z * 0.115, z); } // what lives in each tube (hotel.js)
  for (let i = 0; i < 6; i++) { const cx = X0 + z * 0.46 + i * z * 0.29, cy = Y0 + z * 0.66; ctx.beginPath(); ctx.arc(cx, cy, z * 0.12, 0, TAU); ctx.fillStyle = rg2(cx, cy, 0.5, z * 0.13, ['#ecd6a0', '#c8a868', '#8a6a34'], -z * 0.03, -z * 0.04); ctx.fill(); ink(Math.max(0.5, z * 0.015), '#5a3a18'); ctx.beginPath(); ctx.arc(cx, cy, z * 0.06, 0, TAU); ctx.fillStyle = '#0a0604'; ctx.fill(); if (typeof hotelCap === 'function') hotelCap(cx, cy, 7 + i, z * 0.1, z); }
  ctx.fillStyle = '#8a5a30'; ctx.fillRect(X0 + z * 0.1, Y0 + z * 0.86, W - z * 0.2, z * 0.1); ctx.fillRect(X0 + W * 0.36, Y0 + z * 0.9, z * 0.08, H - z * 0.95); ctx.fillRect(X0 + W * 0.66, Y0 + z * 0.9, z * 0.08, H - z * 0.95);
  // bottom left: a log end drilled with holes
  { const cx = X0 + W * 0.19, cy = Y0 + z * 1.5, r = z * 0.36; ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fillStyle = rg2(cx, cy, 0.5, r, ['#f0d8a8', '#d4a868', '#8a5a2a']); ctx.fill(); ink(ow * 0.8, '#4a2a10');
    ctx.strokeStyle = 'rgba(120,70,30,.5)'; ctx.lineWidth = Math.max(0.4, z * 0.012); for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.arc(cx, cy, r * k / 4, 0, TAU); ctx.stroke(); }
    ctx.fillStyle = '#0a0604'; for (const [dx, dy] of [[-0.4, -0.3], [0.35, -0.35], [0.1, 0.4], [-0.35, 0.35], [0.45, 0.15]]) { ctx.beginPath(); ctx.arc(cx + dx * r, cy + dy * r, z * 0.05, 0, TAU); ctx.fill(); } }
  // bottom middle: a pine cone
  { const cx = X0 + W * 0.52, cy = Y0 + z * 1.52; ctx.beginPath(); ctx.ellipse(cx, cy, z * 0.26, z * 0.36, 0, 0, TAU); ctx.fillStyle = rg2(cx, cy, 0.5, z * 0.36, ['#a87a48', '#6a4220', '#3a200c']); ctx.fill(); ink(ow * 0.8, '#2a1608');
    for (let row = 0; row < 5; row++) for (let i = 0; i < 4; i++) { const sx = cx - z * 0.18 + i * z * 0.12 + (row % 2) * z * 0.06, sy = cy - z * 0.26 + row * z * 0.13; if (Math.hypot((sx - cx) / 0.24, (sy - cy) / 0.34) > z) continue; ctx.beginPath(); ctx.moveTo(sx - z * 0.06, sy); ctx.quadraticCurveTo(sx, sy + z * 0.09, sx + z * 0.06, sy); ctx.fillStyle = '#c8945a'; ctx.fill(); ctx.strokeStyle = 'rgba(40,20,8,.6)'; ctx.lineWidth = Math.max(0.4, z * 0.012); ctx.stroke(); } }
  // bottom right: a straw bundle
  { const x0 = X0 + W * 0.7, x1 = X0 + W - z * 0.14, y0 = Y0 + z * 1.0, y1 = Y0 + H - z * 0.14; ctx.fillStyle = '#c8a050'; ctx.fillRect(x0, y0, x1 - x0, y1 - y0); ctx.lineWidth = Math.max(0.5, z * 0.02);
    for (let i = 0; i < 14; i++) { const sx = x0 + hash(i, 1, 76) * (x1 - x0); ctx.strokeStyle = ['#f0d890', '#a88038', '#e0c070'][i % 3]; ctx.beginPath(); ctx.moveTo(sx, y0); ctx.lineTo(sx + (hash(i, 2, 76) - 0.5) * z * 0.15, y1); ctx.stroke(); }
    ctx.strokeStyle = '#6a4220'; ctx.lineWidth = Math.max(0.8, z * 0.04); ctx.beginPath(); ctx.moveTo(x0, (y0 + y1) / 2); ctx.lineTo(x1, (y0 + y1) / 2); ctx.stroke(); }
  ctx.strokeStyle = '#4a2a10'; ctx.lineWidth = Math.max(1.2, z * 0.06); ctx.strokeRect(X0, Y0, W, H);
  ctx.strokeStyle = 'rgba(80,45,15,.45)'; ctx.lineWidth = Math.max(0.4, z * 0.012); for (const gx of [X0 + z * 0.06, X0 + W - z * 0.06]) { ctx.beginPath(); ctx.moveTo(gx, Y0); ctx.lineTo(gx, Y0 + H); ctx.stroke(); }
  // roof: shingled bark with moss
  ctx.beginPath(); ctx.moveTo(-z * 1.5, -z * 3.28); ctx.lineTo(0, -z * 4.35); ctx.lineTo(z * 1.5, -z * 3.28); ctx.lineTo(z * 1.5, -z * 3.12); ctx.lineTo(0, -z * 4.15); ctx.lineTo(-z * 1.5, -z * 3.12); ctx.closePath(); ctx.fillStyle = '#4a2a10'; ctx.fill();
  ctx.beginPath(); ctx.moveTo(-z * 1.5, -z * 3.3); ctx.lineTo(0, -z * 4.35); ctx.lineTo(z * 1.5, -z * 3.3); ctx.closePath(); ctx.fillStyle = lg2(0, -z * 4.3, 0, -z * 3.3, ['#8a5a32', '#6a3e1c']); ctx.fill();
  ctx.save(); ctx.clip(); for (let row = 0; row < 5; row++) for (let i = -6; i <= 6; i++) { const sx = i * z * 0.26 + (row % 2) * z * 0.13, sy = -z * 3.36 - row * z * 0.2; ctx.beginPath(); ctx.moveTo(sx - z * 0.13, sy - z * 0.2); ctx.lineTo(sx - z * 0.13, sy); ctx.quadraticCurveTo(sx, sy + z * 0.08, sx + z * 0.13, sy); ctx.lineTo(sx + z * 0.13, sy - z * 0.2); ctx.fillStyle = ['#7a4a22', '#8a5a2e', '#6a3e1a'][(i + row + 9) % 3]; ctx.fill(); ctx.strokeStyle = 'rgba(30,15,5,.55)'; ctx.lineWidth = Math.max(0.4, z * 0.015); ctx.stroke(); }
    ctx.fillStyle = 'rgba(110,170,60,.8)'; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(-z * 1.1 + hash(i, 3, 77) * z * 2.2, -z * 3.4 - hash(i, 4, 77) * z * 0.35, z * (0.05 + hash(i, 5, 77) * 0.06), 0, TAU); ctx.fill(); } ctx.restore();
  ctx.beginPath(); ctx.moveTo(-z * 1.5, -z * 3.3); ctx.lineTo(0, -z * 4.35); ctx.lineTo(z * 1.5, -z * 3.3); ink(ow, '#2a1608');
  // bees going in and out
  if (typeof hotelExtras === 'function') hotelExtras(X0, Y0, W, H, z, t);
  for (let i = 0; i < (typeof HOTEL_CUR !== 'undefined' && HOTEL_CUR ? Math.min(3, HOTEL_CUR.bees || 0) : 3); i++) { const a = t * 2 + i * 2.1, bx = Math.cos(a) * z * 1.8, by = -z * 3.2 + Math.sin(a * 1.3) * z * 0.6; ctx.save(); ctx.translate(bx, by); if (-Math.sin(a) < 0) ctx.scale(-1, 1); artBee({ id: i }, z * 0.85); ctx.restore(); }
}
(() => { const i = X50.draws.findIndex(f => String(f).includes('X.hotels')); const fn = (tx0, tx1) => { const X = S.x50; if (!X || !X.hotels) return; const z = cam.z, t = performance.now() / 1000;
  for (const h of X.hotels) { if (h.x < tx0 - 4 || h.x > tx1 + 4) continue; groundFoot(h.x, 1, z); ctx.save(); ctx.translate(wsx(h.x + 0.5), wsy(gtop(h.x))); HOTEL_CUR = h; try { hotelArt(z, t); } finally { HOTEL_CUR = null; ctx.restore(); } } };
  if (i >= 0) X50.draws[i] = fn; else X50.draws.push(fn); })();

// ---------- menu pictures: satellite nest and bug hotel ----------
(() => { const ba = window.buildArt; window.buildArt = function (k) {
  if (k !== 'hotel' && k !== 'sat') return ba.apply(this, arguments);
  return makeArt('b2:' + k, g => { const keep = ctx; ctx = g; try {
    if (k === 'hotel') { artGround(g, 62); ctx.translate(56, 62); hotelArt(12.5, 0.6); return; }
    artGround(g, 34);
    ctx.fillStyle = lg2(0, 34, 0, 72, ['#7a4a26', '#4a2c14']); ctx.beginPath(); ctx.moveTo(54, 32); ctx.quadraticCurveTo(50, 44, 53, 56); ctx.lineTo(60, 56); ctx.quadraticCurveTo(63, 44, 59, 32); ctx.fill();
    ctx.fillStyle = '#1e1008'; ctx.beginPath(); ctx.moveTo(55, 33); ctx.quadraticCurveTo(52, 44, 55, 56); ctx.lineTo(58, 56); ctx.quadraticCurveTo(61, 44, 58, 33); ctx.fill(); // tunnel
    ctx.beginPath(); ctx.ellipse(56, 60, 30, 9, 0, 0, TAU); ctx.fillStyle = rg2(56, 60, 1, 30, ['#2a160a', '#1a0c04']); ctx.fill(); ctx.strokeStyle = 'rgba(160,110,60,.6)'; ctx.lineWidth = 1.5; ctx.stroke(); // chamber
    for (let i = 0; i < 4; i++) drawItem('e', 36 + i * 6, 64, 2.6); for (let i = 0; i < 3; i++) gEll(68 + i * 6, 64, 2.4, 3.2, 0.3, '#fffaf0', '#cbb998');
    ctx.beginPath(); ctx.moveTo(30, 35); ctx.quadraticCurveTo(38, 16, 56, 15); ctx.quadraticCurveTo(74, 16, 82, 35); ctx.closePath(); ctx.fillStyle = rg2(56, 30, 2, 28, ['#d8945a', '#a8683a', '#6a3e1c'], -8, -10); ctx.fill(); ink(1.4, '#3a1e0a'); // mound
    ctx.fillStyle = 'rgba(60,30,10,.55)'; for (let i = 0; i < 40; i++) { const u = hash(i, 1, 78) * 2 - 1, v = hash(i, 2, 78); ctx.beginPath(); ctx.arc(56 + u * 22 * (1 - v * 0.5), 34 - v * 17 * (1 - u * u * 0.5), 0.9, 0, TAU); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,220,170,.4)'; for (let i = 0; i < 20; i++) { const u = hash(i, 3, 78) * 2 - 1, v = hash(i, 4, 78); ctx.beginPath(); ctx.arc(56 + u * 20 * (1 - v * 0.5), 34 - v * 16 * (1 - u * u * 0.5), 0.8, 0, TAU); ctx.fill(); }
    ctx.beginPath(); ctx.ellipse(56, 17, 4, 2, 0, 0, TAU); ctx.fillStyle = '#140a04'; ctx.fill(); // entrance
    for (const [px, py, f] of [[44, 30, 1], [66, 28, -1], [56, 61, 1]]) { ctx.save(); ctx.translate(px, py); ctx.scale(f, 1); ctx.fillStyle = '#2a1408'; gEll(-2.6, 0, 2.2, 1.6, 0, '#5a2e14', '#1e0c04'); gEll(0.4, -0.2, 1.3, 1.0, 0, '#5a2e14', '#1e0c04'); gEll(2.6, -0.5, 1.3, 1.2, 0, '#5a2e14', '#1e0c04'); ctx.strokeStyle = '#1e0c04'; ctx.lineWidth = 0.6; ctx.beginPath(); for (const lx of [-0.6, 0.4, 1.2]) { ctx.moveTo(lx, 0.4); ctx.lineTo(lx - 0.8, 2.2); } ctx.moveTo(3.4, -1.2); ctx.lineTo(4.8, -2.6); ctx.stroke(); ctx.restore(); }
  } finally { ctx = keep; } });
}; })();

// ---------- traps: a sand funnel, a pool of amber resin, a stone guard post ----------
window.trapSprite = function (g, k, z, t) {
  const keep = ctx; ctx = g; ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; try {
    if (k === 'pit') {
      ctx.beginPath(); ctx.ellipse(0, -z * 0.05, z * 0.78, z * 0.26, 0, 0, TAU); ctx.fillStyle = rg2(0, -z * 0.02, 1, z * 0.78, ['#0e0804', '#3a2412', '#8a6038', '#c8a070']); ctx.fill();
      ctx.save(); ctx.clip(); ctx.strokeStyle = 'rgba(220,180,130,.45)'; ctx.lineWidth = Math.max(0.5, z * 0.02); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; ctx.beginPath(); ctx.moveTo(Math.cos(a) * z * 0.76, -z * 0.05 + Math.sin(a) * z * 0.25); ctx.quadraticCurveTo(Math.cos(a + 0.3) * z * 0.4, -z * 0.05 + Math.sin(a + 0.3) * z * 0.13, Math.cos(a) * z * 0.12, -z * 0.04 + Math.sin(a) * z * 0.04); ctx.stroke(); } ctx.restore(); // sand sliding in
      ctx.strokeStyle = '#e8dcc0'; for (const s of [-1, 1, -0.4, 0.4]) { ctx.lineWidth = Math.max(0.8, z * 0.03); ctx.beginPath(); ctx.moveTo(s * z * 0.16, -z * 0.02); ctx.lineTo(s * z * 0.26, -z * 0.22); ctx.stroke(); } // sharpened thorns
      for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.2; stone(Math.cos(a) * z * 0.74, -z * 0.05 + Math.sin(a) * z * 0.24, z * (0.06 + hash(i, 1, 79) * 0.04), i * 7 + 3, 0.7); }
    } else if (k === 'resin') {
      ctx.fillStyle = 'rgba(60,25,0,.3)'; ctx.beginPath(); ctx.ellipse(z * 0.05, z * 0.02, z * 0.68, z * 0.1, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-z * 0.65, 0); ctx.bezierCurveTo(-z * 0.6, -z * 0.32, -z * 0.15, -z * 0.42, z * 0.02, -z * 0.27); ctx.bezierCurveTo(z * 0.22, -z * 0.44, z * 0.62, -z * 0.32, z * 0.66, 0); ctx.closePath();
      ctx.fillStyle = rg2(-z * 0.1, -z * 0.12, 1, z * 0.7, ['#fff0b8', '#f0b040', '#c06a10', '#7a3a04'], -z * 0.12, -z * 0.1); ctx.fill(); ink(Math.max(0.8, z * 0.03), '#5a2a02');
      ctx.save(); ctx.clip(); ctx.fillStyle = 'rgba(60,25,4,.55)'; ctx.beginPath(); ctx.ellipse(z * 0.22, -z * 0.12, z * 0.08, z * 0.04, 0.5, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(60,25,4,.5)'; ctx.lineWidth = Math.max(0.4, z * 0.012); ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(z * 0.22, -z * 0.12); ctx.lineTo(z * 0.22 + s * z * 0.08, -z * 0.18); } ctx.stroke(); // a trapped gnat
        ctx.fillStyle = 'rgba(255,250,220,.65)'; for (const [bx, by, r] of [[-z * 0.3, -z * 0.08, 0.04], [z * 0.05, -z * 0.06, 0.025], [z * 0.4, -z * 0.1, 0.03], [-z * 0.1, -z * 0.18, 0.02]]) { ctx.beginPath(); ctx.arc(bx, by, z * r, 0, TAU); ctx.fill(); } ctx.restore(); // bubbles
      ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.ellipse(-z * 0.25, -z * 0.22, z * 0.15, z * 0.05, -0.4, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(z * 0.3, -z * 0.27, z * 0.06, z * 0.025, -0.2, 0, TAU); ctx.fill();
      ctx.fillStyle = rg2(z * 0.5, z * 0.08, 0.3, z * 0.08, ['#f8c050', '#b06010']); ctx.beginPath(); ctx.moveTo(z * 0.46, -z * 0.02); ctx.quadraticCurveTo(z * 0.56, z * 0.06, z * 0.5, z * 0.12 + Math.sin(t * 2) * z * 0.02); ctx.quadraticCurveTo(z * 0.44, z * 0.06, z * 0.46, -z * 0.02); ctx.fill(); // a drip
    } else if (k === 'post') {
      for (let i = 0; i < 4; i++) stone(Math.sin(i * 2.3) * z * 0.04, -z * (0.15 + i * 0.27), z * (0.52 - i * 0.09), 40 + i, 0.36);
      ctx.fillStyle = 'rgba(170,200,90,.8)'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc((hash(i, 1, 80) - 0.5) * z * 0.6, -z * (0.1 + hash(i, 2, 80) * 0.8), z * 0.03, 0, TAU); ctx.fill(); } // lichen
      ctx.beginPath(); ctx.moveTo(-z * 0.035, -z * 0.95); ctx.lineTo(-z * 0.025, -z * 1.8); ctx.lineTo(z * 0.025, -z * 1.8); ctx.lineTo(z * 0.035, -z * 0.95); ctx.closePath(); ctx.fillStyle = lg2(-z * 0.04, 0, z * 0.04, 0, ['#8a5a32', '#4a2a12']); ctx.fill(); ink(Math.max(0.5, z * 0.015), '#2a1408');
      ctx.strokeStyle = '#d8c8a0'; ctx.lineWidth = Math.max(0.6, z * 0.02); for (const v of [1.0, 1.05, 1.1]) { ctx.beginPath(); ctx.moveTo(-z * 0.05, -z * v); ctx.lineTo(z * 0.05, -z * (v + 0.03)); ctx.stroke(); } // silk lashing
      const wv = Math.sin(t * 4) * z * 0.05; ctx.beginPath(); ctx.moveTo(z * 0.02, -z * 1.78); ctx.quadraticCurveTo(z * 0.3, -z * 1.72 + wv, z * 0.58, -z * 1.6 + wv); ctx.quadraticCurveTo(z * 0.3, -z * 1.52 - wv * 0.5, z * 0.02, -z * 1.42); ctx.closePath();
      ctx.fillStyle = lg2(0, -z * 1.78, z * 0.58, -z * 1.45, ['#ff7a5a', '#d83a2a', '#8a1a10']); ctx.fill(); ink(Math.max(0.5, z * 0.015), '#5a0e08');
      ctx.strokeStyle = 'rgba(255,220,200,.55)'; ctx.lineWidth = Math.max(0.4, z * 0.012); ctx.beginPath(); ctx.moveTo(z * 0.04, -z * 1.6); ctx.quadraticCurveTo(z * 0.3, -z * 1.6 + wv * 0.6, z * 0.52, -z * 1.6 + wv); ctx.stroke(); // petal vein
    }
  } finally { ctx.restore(); ctx = keep; }
};
