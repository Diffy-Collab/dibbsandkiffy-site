// thatch.js — the thatch dome: a thick roof of twigs and pine needles that wood ants pile over their hill. It lies on the hill as the hill is,
// however tall that gets, and leaves a doorway over the entrance. Drawn once per size into a picture and reused, so it costs next to nothing.
'use strict';
const THSPR = new Map();
// the shape of the roof: for each x, where the hill is and how thick the thatch lies on it
function thatchShape(tx, flat) {
  const H = flat || HILLS.m !== S.mounds ? null : HILLS.find(h => tx > h.x0 - 1 && tx < h.x1 + 1), cx = H ? (H.ex !== null && Math.abs(H.ex - tx) < 5 ? H.ex : Math.abs(H.cx - tx) < 4 ? H.cx : tx + 0.5) : tx + 0.5;
  const hw = H ? clamp(H.w * 0.62, 3.4, 6) : 3.6, step = 0.25, n = Math.ceil(hw / step), base = [], up = [], top = [];
  const at = X => { if (H) { const q = (X - H.x0) / H.step, i = Math.floor(q); if (i >= 0 && i < H.top.length - 1) return H.top[i][1] + (H.top[i + 1][1] - H.top[i][1]) * (q - i); } return flat ? gtop(tx) : gtop(Math.floor(X)); };
  for (let i = -n; i <= n; i++) base.push(at(cx + i * step));
  // the roof spans the crater instead of dipping into it
  const m = base.length, rim = base.map((b, i) => { let L = 1e9, R1 = 1e9; for (let d = 0; d <= 9; d++) { if (i - d >= 0) L = Math.min(L, base[i - d]); if (i + d < m) R1 = Math.min(R1, base[i + d]); } return Math.min(b, Math.max(L, R1)); });
  for (let i = 0; i < m; i++) { let s = 0, c = 0; for (let d = -3; d <= 3; d++) if (rim[i + d] !== undefined) { s += rim[i + d]; c++; } up.push(Math.min(base[i], s / c)); }
  for (let i = 0; i < m; i++) { const u = (i - n) / n, th = (H ? 1.35 : 2.5) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 2.4)), 0.75) * (0.9 + 0.2 * vn1((cx + i * step) * 1.1, tx + 5)); top.push(up[i] - th); }
  // rounded up into one dome, so a dip or a crater under it never shows in the roof line
  { const pk = Math.min(...top), e0 = base[0], e1 = base[m - 1]; for (let i = 0; i < m; i++) { const u = (i - n) / n, e = u < 0 ? e0 : e1; top[i] = Math.min(top[i], pk + 0.15 + (e - pk) * Math.pow(Math.abs(u), 2.3) + (vn1((cx + i * step) * 1.3, tx + 8) - 0.5) * 0.25 * (1 - u * u)); if (i > 0 && i < m - 1) top[i] = Math.max(top[i], pk - 0.05); }
    for (let k = 0; k < 2; k++) { const T1 = top.slice(); for (let i = 1; i < m - 1; i++) top[i] = Math.min(base[i], (T1[i - 1] + T1[i] * 2 + T1[i + 1]) / 4); } top[0] = base[0]; top[m - 1] = base[m - 1]; }
  const door = H && H.ex !== null && Math.abs(H.ex - cx) < 0.6 ? base[n] : H ? null : base[n];
  return { cx, hw, step, n, base, top, door, y0: Math.min(...top) - 0.6, y1: Math.max(...base) + 0.7 };
}
const thatchBox = tx => { const s = thatchShape(tx); return [s.cx - s.hw, s.y0 + 0.5, s.cx + s.hw, s.y1 - 0.4]; };
const thatchHit = (tx, x, y) => { if (Math.abs(tx - x) > 6) return false; const s = thatchShape(tx), i = Math.round((x + 0.5 - s.cx) / s.step) + s.n; return i > 0 && i < s.top.length - 1 && y + 1 >= s.top[i] && y <= s.base[i]; };
function thatchPaint(s, seed, P, snow) {
  const x0 = s.cx - s.hw - 0.7, W1 = s.hw * 2 + 1.4, H1 = s.y1 - s.y0, cv = document.createElement('canvas'); cv.width = Math.ceil(W1 * P); cv.height = Math.ceil(H1 * P);
  const g = cv.getContext('2d'), m = s.top.length, X = i => s.cx + (i - s.n) * s.step, h = (i, k) => hash(seed, i, k), val = (A, q) => { const i = clamp(Math.floor(q), 0, m - 2), t = clamp(q - i, 0, 1); return A[i] * (1 - t) + A[i + 1] * t; };
  g.scale(P, P); g.translate(-x0, -s.y0); g.lineCap = 'round'; g.lineJoin = 'round';
  const body = () => { g.beginPath(); g.moveTo(X(0), s.base[0] + 0.15); for (let i = 0; i < m; i++) g.lineTo(X(i), s.top[i] + 0.1); for (let i = m - 1; i >= 0; i--) g.lineTo(X(i), s.base[i] + 0.3); g.closePath(); };
  g.fillStyle = 'rgba(20,10,4,.28)'; g.beginPath(); for (let i = 0; i < m; i++) g.lineTo(X(i), s.base[i] - 0.05); for (let i = m - 1; i >= 0; i--) g.lineTo(X(i), s.base[i] + 0.5); g.fill(); // the shadow it throws on the hill
  body(); g.fillStyle = '#3b2512'; g.fill();
  const px = 1 / P, DARK = ['#4a2f17', '#5a3a1c', '#53351a', '#664320'], MID = ['#7d5529', '#8f6533', '#6f4a22', '#a0763f', '#87562a'], LIT = ['#b98c4e', '#cba262', '#a87a40', '#d9b679', '#94602e'];
  // one twig or needle: a dark underside, the wood, and a lit top edge when it is big enough to show
  const stick = (x, y, a, L, w, c, lit) => { const dx = Math.cos(a) * L / 2, dy = Math.sin(a) * L / 2, b = (h(Math.round(x * 90), 7) - 0.5) * L * 0.16; const go = o => { g.beginPath(); g.moveTo(x - dx, y - dy + o); g.quadraticCurveTo(x + b * 0.4, y + b + o, x + dx, y + dy + o); g.stroke(); };
    g.lineWidth = w * 1.25 + px * 0.6; g.strokeStyle = 'rgba(30,16,6,.55)'; go(w * 0.4); g.lineWidth = Math.max(px, w); g.strokeStyle = c; go(0); if (lit && w * P > 2.2) { g.lineWidth = w * 0.3; g.strokeStyle = 'rgba(255,232,186,.5)'; go(-w * 0.28); } };
  const area = s.top.reduce((q, t, i) => q + Math.max(0, s.base[i] - t), 0) * s.step, N = Math.round(clamp(area * (P > 40 ? 46 : P > 20 ? 30 : 14), 160, 1100));
  // laid from the bottom up like roof tiles, each layer over the last, lighter toward the top left where the sun falls
  const L = []; for (let i = 0; i < N; i++) { const q = h(i, 1) * (m - 1), v = Math.pow(h(i, 2), 0.85); L.push([q, v, i]); } L.sort((a, b) => a[1] - b[1]);
  for (const [q, v, i] of L) { const t = val(s.top, q), b = val(s.base, q) + 0.12, th = b - t; if (th < 0.12) continue; const x = X(0) + q * s.step, y = b - v * th, u = (q - s.n) / s.n, sl = Math.atan2(val(s.top, q + 1.5) - val(s.top, q - 1.5), 3 * s.step), li = v * 0.75 - u * 0.22 + h(i, 5) * 0.4, needle = h(i, 6) < 0.42;
    const C = li < 0.3 ? DARK : li < 0.68 ? MID : LIT, a = sl * 0.9 + (h(i, 3) - 0.5) * (needle ? 1.5 : 1.15), len = Math.min(needle ? 0.75 : 0.95, 0.3 + th * 0.6) * (0.65 + h(i, 4) * 0.7);
    if (needle) { const c = C[i % C.length], w = 0.035; stick(x, y, a, len, w, c, 0); stick(x + 0.02, y + 0.03, a + 0.13, len * 0.94, w, C[(i + 1) % C.length], 0); } else stick(x, y, a, len, 0.06 + h(i, 8) * 0.05, C[i % C.length], li > 0.45); }
  // loose ends stick out of the roof line, so it never looks cut out
  for (let i = 0; i < s.hw * 9; i++) { const q = 1.5 + h(i, 21) * (m - 4), y = val(s.top, q) + 0.08, sl = Math.atan2(val(s.top, q + 1.5) - val(s.top, q - 1.5), 3 * s.step), d = h(i, 22) < 0.5 ? -1 : 1; stick(X(0) + q * s.step, y, sl + d * (0.15 + h(i, 23) * 0.55), 0.45 + h(i, 24) * 0.5, 0.045 + h(i, 25) * 0.04, (d > 0 ? MID : LIT)[i % 5], 1); }
  // a few bud scales, bits of dry leaf and beads of resin among the twigs, as in a real wood ant mound
  for (let i = 0; i < s.hw * 5; i++) { const q = 3 + h(i, 31) * (m - 7), t = val(s.top, q), b = val(s.base, q), y = t + 0.15 + h(i, 32) * Math.max(0, b - t - 0.3), r = 0.05 + h(i, 33) * 0.06, k = h(i, 34); g.save(); g.translate(X(0) + q * s.step, y); g.rotate(h(i, 35) * 6);
    if (k < 0.45) { g.fillStyle = ['#a8542a', '#c27a35', '#8b3f22'][i % 3]; g.beginPath(); g.moveTo(-r * 1.8, 0); g.quadraticCurveTo(0, -r * 1.5, r * 1.8, 0); g.quadraticCurveTo(0, r * 1.1, -r * 1.8, 0); g.fill(); g.strokeStyle = 'rgba(50,20,8,.6)'; g.lineWidth = px; g.beginPath(); g.moveTo(-r * 1.6, 0); g.lineTo(r * 1.6, 0); g.stroke(); }
    else if (k < 0.7) { g.fillStyle = '#d8901f'; g.beginPath(); g.arc(0, 0, r * 0.7, 0, 7); g.fill(); g.fillStyle = 'rgba(255,240,190,.85)'; g.beginPath(); g.arc(-r * 0.2, -r * 0.2, r * 0.22, 0, 7); g.fill(); }
    else { g.fillStyle = '#6a4526'; g.beginPath(); g.ellipse(0, 0, r * 1.1, r * 0.75, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,225,170,.35)'; g.beginPath(); g.ellipse(-r * 0.2, -r * 0.2, r * 0.5, r * 0.25, 0, 0, 7); g.fill(); } g.restore(); }
  // soft shade: darker low down and on the right
  g.save(); g.globalCompositeOperation = 'source-atop'; let G = g.createLinearGradient(0, s.y0 + 0.6, 0, s.y1); G.addColorStop(0, 'rgba(255,226,170,.16)'); G.addColorStop(0.45, 'rgba(0,0,0,0)'); G.addColorStop(1, 'rgba(24,10,2,.42)'); g.fillStyle = G; g.fillRect(x0, s.y0, W1, H1); G = g.createLinearGradient(s.cx - s.hw, 0, s.cx + s.hw, 0); G.addColorStop(0, 'rgba(255,220,160,.1)'); G.addColorStop(0.5, 'rgba(0,0,0,0)'); G.addColorStop(1, 'rgba(24,10,2,.32)'); g.fillStyle = G; g.fillRect(x0, s.y0, W1, H1); g.restore();
  if (snow > 0) { // snow lies along the top of the roof, thick on the crown and thin down the sides, with twig ends poking through
    const T1 = [], lo = []; for (let i = 0; i < m; i++) { const e = Math.min(1, i / 5, (m - 1 - i) / 5), st = Math.abs((s.top[Math.min(m - 1, i + 1)] - s.top[Math.max(0, i - 1)]) / (2 * s.step)), k = e * clamp(1.25 - st * 0.75, 0.15, 1); T1.push(s.top[i] + 0.06 - snow * k * (0.75 + 0.35 * vn1(X(i) * 1.3, seed + 9))); lo.push(s.top[i] + 0.1 + snow * k * (0.15 + 0.7 * vn1(X(i) * 2.6, seed + 4))); }
    const curve = A => { for (let i = 1; i < m - 1; i++) g.quadraticCurveTo(X(i), A[i], X(i) + s.step / 2, (A[i] + A[i + 1]) / 2); };
    g.beginPath(); g.moveTo(X(0), T1[0]); curve(T1); g.lineTo(X(m - 1), lo[m - 1]); for (let i = m - 2; i > 0; i--) g.quadraticCurveTo(X(i), lo[i], X(i) - s.step / 2, (lo[i] + lo[i - 1]) / 2); g.closePath(); G = g.createLinearGradient(0, s.y0 + 0.4, 0, s.y0 + 3); G.addColorStop(0, '#ffffff'); G.addColorStop(1, '#d9e5f5'); g.fillStyle = G; g.fill(); g.strokeStyle = 'rgba(130,156,196,.6)'; g.lineWidth = Math.max(px * 0.7, 0.03); g.stroke();
    for (let i = 0; i < s.hw * 2.5; i++) { const q = 3 + h(i, 41) * (m - 7); stick(X(0) + q * s.step, val(s.top, q) - snow * 0.35, -0.5 - h(i, 42) * 2, 0.4, 0.045, MID[i % 5], 0); } }
  if (s.door !== null) { // the doorway: a dark arch framed with thicker twigs, kept clear in every season
    const x = s.cx, y = s.door + 0.12, w = 0.62, hh = 1.0; G = g.createRadialGradient(x, y - hh * 0.35, 0.05, x, y - hh * 0.35, 0.95); G.addColorStop(0, '#0b0603'); G.addColorStop(0.65, '#1a0f07'); G.addColorStop(1, '#3a2412'); g.fillStyle = G; g.beginPath(); g.moveTo(x - w, y); g.bezierCurveTo(x - w, y - hh * 1.25, x + w, y - hh * 1.25, x + w, y); g.closePath(); g.fill();
    for (let i = 0; i <= 12; i++) { const a = Math.PI * (1 + i / 12), X1 = x + Math.cos(a) * (w + 0.05), Y1 = y + Math.sin(a) * hh * 0.96; stick(X1, Y1, a + Math.PI / 2 + (h(i, 51) - 0.5) * 0.6, 0.42 + h(i, 52) * 0.16, 0.085, i < 7 ? LIT[i % 5] : MID[i % 5], 1); } }
  return { cv, x: x0, y: s.y0, P };
}
window.drawThatch = function (tx0, tx1, flat) {
  const z = cam.z; if (z < 2) return; const dp = Math.min(2, window.devicePixelRatio || 1), P = z * dp <= 12 ? 12 : z * dp <= 26 ? 26 : z * dp <= 52 ? 52 : 90, sn = flat ? 0 : Math.round(snowDeep() * 10) / 10;
  for (const tx of S.thatch || []) { if (tx < tx0 - 12 || tx > tx1 + 12) continue;
    // a new picture only when it's needed: another zoom step or more snow at once, and a hill that has grown at most every few seconds
    const id = tx + '|' + P + '|' + sn + (flat ? 'f' : ''), now = performance.now(); let o = THSPR.get(id);
    if (!o || o.S !== S || now - o.at > 4000) { const s = thatchShape(tx, flat), key = [s.cx, s.hw, s.door, ...s.top.filter((v, i) => i % 4 === 0)].map(v => v === null ? '' : (Math.round(v * 5) / 5)).join(); if (!o || o.key !== key || o.S !== S) { o = thatchPaint(s, tx, P, sn); THSPR.delete(id); THSPR.set(id, o); if (THSPR.size > 10) THSPR.delete(THSPR.keys().next().value); } o.key = key; o.at = now; o.S = S; }
    ctx.drawImage(o.cv, wsx(o.x), wsy(o.y), o.cv.width / P * z, o.cv.height / P * z); }
};
