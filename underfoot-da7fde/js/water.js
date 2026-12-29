// water.js — water as amounts (0 = dry, 1 = full tile), not hopping blocks.
// Each tick water falls, evens out sideways and is pushed up a little under pressure,
// so pools settle to a flat level and thin films trickle and soak away.
// Natural ponds sleep until something disturbs them.
'use strict';
const WMAX = 1, WCOMP = 0.02, WMIN = 0.004, WFLOW = 0.005, WDEEP = 0.55;

function wInit() { W.M = new Map(); W.act = new Set(); }
function wPass(x, y) { const t = getT(x, y); return (t === T.AIR || t === T.WATER || t === T.LEAF || t === T.WOOD) && !rimBlocks(x, y) && !(S && S.gateClosed && S.gateClosed.has(K(x, y))); }
function mAt(x, y) { const m = W.M.get(K(x, y)); if (m !== undefined) return m; return getT(x, y) === T.WATER ? 1 : 0; }
function wStable(total) {
  if (total <= WMAX) return WMAX;
  if (total < 2 * WMAX + WCOMP) return (WMAX * WMAX + total * WCOMP) / (WMAX + WCOMP);
  return (total + WCOMP) / 2;
}
// switch the tile type (for ants and pathing) without redrawing the terrain
function setWaterTile(x, y, wet) {
  const cx = Math.floor(x / CH), cy = Math.floor(y / CH), c = getChunk(cx, cy), i = (y - cy * CH) * CH + (x - cx * CH);
  const t = c.t[i];
  if (wet && t === T.AIR) { c.t[i] = T.WATER; W.mods.set(K(x, y), T.WATER); }
  else if (!wet && t === T.WATER) { c.t[i] = T.AIR; W.mods.set(K(x, y), T.AIR); }
}
function wWake(x, y) { for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) W.act.add(K(x + dx, y + dy)); }
function addWater(x, y, amt) {
  if (!wPass(x, y)) return;
  const k = K(x, y), m = mAt(x, y) + amt;
  W.M.set(k, m); setWaterTile(x, y, m > WDEEP); wWake(x, y);
}
function removeWater(x, y) { W.M.delete(K(x, y)); }

function waterUpdate() {
  if (!W.act.size) return;
  const cells = [...W.act]; W.act.clear();
  if (cells.length > 6000) { for (const k of cells.slice(6000)) W.act.add(k); cells.length = 6000; }
  const delta = new Map();
  const get = (k, x, y) => { const v = delta.get(k) || 0; const m = W.M.get(k); return (m !== undefined ? m : (getT(x, y) === T.WATER ? 1 : 0)) + v; };
  const move = (a, b, f) => { delta.set(a, (delta.get(a) || 0) - f); delta.set(b, (delta.get(b) || 0) + f); };
  for (const k of cells) {
    const x = KX(k), y = KY(k);
    const m0 = W.M.get(k), m = m0 !== undefined ? m0 : (getT(x, y) === T.WATER ? 1 : 0);
    if (m <= 0) continue;
    let rem = m;
    // fall
    if (wPass(x, y + 1)) {
      const kb = K(x, y + 1), mb = get(kb, x, y + 1);
      let f = wStable(rem + mb) - mb; if (f > WFLOW) f *= 0.5; f = clamp(f, 0, Math.min(1, rem));
      if (f > 0) { move(k, kb, f); rem -= f; }
    }
    if (rem <= 0) continue;
    // spread left and right
    for (const dx of (x + y) & 1 ? [-1, 1] : [1, -1]) {
      if (!wPass(x + dx, y)) continue;
      const kn = K(x + dx, y), mn = get(kn, x + dx, y);
      let f = (m - mn) / 4; f = clamp(f, 0, rem);
      if (f > 0) { move(k, kn, f); rem -= f; }
    }
    if (rem <= 0) continue;
    // pushed up under pressure
    if (wPass(x, y - 1)) {
      const ku = K(x, y - 1), mu = get(ku, x, y - 1);
      let f = rem - wStable(rem + mu); if (f > WFLOW) f *= 0.5; f = clamp(f, 0, Math.min(1, rem));
      if (f > 0) move(k, ku, f);
    }
  }
  for (const [k, d] of delta) {
    if (Math.abs(d) < 1e-7) continue;
    const x = KX(k), y = KY(k);
    const m0 = W.M.get(k), m = (m0 !== undefined ? m0 : (getT(x, y) === T.WATER ? 1 : 0)) + d;
    if (m < WMIN) { W.M.delete(k); setWaterTile(x, y, false); }
    else { W.M.set(k, m); setWaterTile(x, y, m > WDEEP); }
    if (Math.abs(d) > 0.0004) wWake(x, y);
  }
  levelRows(delta);
}
// Water that rests on something finds one flat level along its row at once,
// so a puddle on a gentle slope fills the low end instead of draping over the ground.
const wSupported = (x, y) => SOLID[getT(x, y + 1)] || rimBlocks(x, y + 1) || mAt(x, y + 1) >= 0.97;
function levelRows(touched) {
  const done = new Set();
  for (const k of touched.keys()) {
    if (done.has(k)) continue;
    const x0 = KX(k), y = KY(k), m0 = W.M.get(k);
    if (m0 === undefined || m0 > 1 || m0 < WMIN || !wSupported(x0, y)) { done.add(k); continue; }
    let a = x0, b = x0;
    const ok = x => { const m = W.M.get(K(x, y)); return m !== undefined && m <= 1 && m >= WMIN && wPass(x, y) && wSupported(x, y); };
    while (b - a < 240 && ok(a - 1)) a--;
    while (b - a < 240 && ok(b + 1)) b++;
    let sum = 0; for (let x = a; x <= b; x++) { const kk = K(x, y); done.add(kk); sum += W.M.get(kk); }
    if (b === a) continue;
    const avg = sum / (b - a + 1);
    for (let x = a; x <= b; x++) { const kk = K(x, y), m = W.M.get(kk); if (Math.abs(m - avg) > 1e-4) { W.M.set(kk, avg); setWaterTile(x, y, avg > WDEEP); if (Math.abs(m - avg) > 0.002) wWake(x, y); } }
  }
}
// water soaks into the soil it rests on until that soil is full; only then does it pool.
// Open puddles also evaporate slowly in the sun. Natural ponds stay.
function waterSoak(rain) {
  const pr = Math.min(1, 1500 / (W.M.size || 1));   // big floods: a random share each second, so every cell gets a turn
  const sea = season(), evap = rain ? 0 : (sea === 1 ? 0.012 : 0.006) * (S.drought ? 3 : 1);
  for (const [k, m] of W.M) {
    if (pr < 1 && R() > pr) continue;
    const x = KX(k), y = KY(k);
    if (gen(x, y) === T.WATER && !W.mods.has(k)) continue;
    const under = y >= surf(x);
    let loss = soilAbsorb(x, y + 1, m);
    // a little seeps sideways into the walls of a flooded tunnel
    if (under && loss < m) for (const dx of [-1, 1]) if (SOLID[getT(x + dx, y)]) loss += soilAbsorb(x + dx, y, (m - loss) * 0.3);
    if (!under && mAt(x, y - 1) < 0.02) loss += evap * (m < 0.3 ? 2 : 1);
    else if (under) loss += 0.0015;
    if (loss <= 0) continue;
    const nm = m - loss;
    if (nm < WMIN) { W.M.delete(k); setWaterTile(x, y, false); } else { W.M.set(k, nm); setWaterTile(x, y, nm > WDEEP); }
    wWake(x, y);
  }
}

// ---------- drawing: a layer between the tunnel back wall and the soil ----------
// light seen through moving water: a net of bright lines and a slow cloudy mottle, made once as seamless pictures
let WTEX = null;
function waterTex() { if (WTEX) return WTEX; const N = 192, C = 7, mk = f => { const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), im = g.createImageData(N, N), d = im.data; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const [r, gg, b, a] = f(x / N, y / N), i = (y * N + x) * 4; d[i] = r; d[i + 1] = gg; d[i + 2] = b; d[i + 3] = a; } g.putImageData(im, 0, 0); return ctx.createPattern(c, 'repeat'); };
  const cell = (i, j) => { i = (i + C) % C; j = (j + C) % C; return [hash(i, j, 841), hash(i, j, 842)]; }, per = (u, v, n, s) => { const x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, e = t => t * t * (3 - 2 * t), h = (p, q) => hash((p + n) % n, (q + n) % n, s); return (h(i, j) * (1 - e(a)) + h(i + 1, j) * e(a)) * (1 - e(b)) + (h(i, j + 1) * (1 - e(a)) + h(i + 1, j + 1) * e(a)) * e(b); };
  const net = mk((u0, v0) => { const u = u0 + (per(u0, v0, 6, 845) - 0.5) * 0.07, v = v0 + (per(u0, v0, 6, 846) - 0.5) * 0.07, x = u * C, y = v * C, i = Math.floor(x), j = Math.floor(y); let f1 = 9, f2 = 9; for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { const o = cell(i + p, j + q), dd = Math.hypot(i + p + o[0] - x, j + q + o[1] - y); if (dd < f1) { f2 = f1; f1 = dd; } else if (dd < f2) f2 = dd; } const k = Math.max(0, 1 - (f2 - f1) * 4.2), pa = per(u0, v0, 4, 847); return [205, 242, 255, 255 * k * k * 0.17 * sstep(0.35, 0.8, pa)]; });
  const fog = mk((u, v) => { const n = per(u, v, 4, 843) * 0.65 + per(u, v, 9, 844) * 0.35, k = n - 0.5; return k > 0 ? [120, 205, 245, 255 * k * 0.5] : [4, 26, 60, -255 * k * 0.9]; }); return (WTEX = { net, fog, N }); }
function waterPat(p, tiles, dx, dy) { const s = cam.z * tiles / WTEX.N; p.setTransform(new DOMMatrix([s, 0, 0, s, wsx(0) + dx * cam.z, wsy(0) + dy * cam.z])); return p; }
function drawWater(tx0, tx1, ty0, ty1) {
  const z = cam.z, t = S.t;
  const WP = new Path2D();
  const tops = [], deepW = [];
  for (let y = ty0; y <= ty1; y++) for (let x = tx0; x <= tx1; x++) {
    const tt = tAt(x, y);
    if (tt !== T.WATER && tt !== T.AIR && tt !== T.LEAF && tt !== T.WOOD) continue;
    const m = mAt(x, y); if (m < 0.02) continue;
    const ma = mAt(x, y - 1);
    // under the edge of the soil: the soil's corners are rounded, so water has to reach a little way behind them
    const xl = SOLID[tAt(x - 1, y)] ? 0.5 : 0, xr = SOLID[tAt(x + 1, y)] ? 0.5 : 0, yb = SOLID[tAt(x, y + 1)] ? 0.5 : 0, roof = ma <= 0.02 && m > 0.9 && SOLID[tAt(x, y - 1)]; let top;
    if (roof) top = y - 0.5; // full to the ceiling: no surface to see
    else if (ma > 0.02) { top = y; if (m > 0.6) deepW.push([x, y]); }                       // water above: full column
    else { top = y + 1 - Math.min(1, m) + Math.sin(t * 2 + x * 0.9) * 0.025; tops.push([x, top, m, y, 0, 0, xl, xr, yb]); continue; }
    WP.rect(wsx(x - xl) - 0.5, wsy(top), z * (1 + xl + xr) + 1, wsy(y + 1 + yb) - wsy(top) + 0.5);
  }
  // the surface: each top tile becomes a slanted quad whose edges meet its neighbors halfway, so a shallow edge
  // over a slope reads as one smooth sheet instead of a staircase of different-height blocks
  const topAt = new Map(); for (const s of tops) topAt.set(K(s[0], s[3]), s[1]);
  const nb = (x, y, top) => { let best = null, bd = 1.15; for (const yy of [y, y - 1, y + 1]) { const v = topAt.get(K(x, yy)); if (v !== undefined && Math.abs(v - top) < bd) { bd = Math.abs(v - top); best = v; } }
    if (best === null && tAt(x, y) !== T.AIR && SOLID[tAt(x, y)]) return null; return best; };
  for (const s of tops) { const [x, top, , y, , , xl, xr, yb] = s, l = nb(x - 1, y, top), r = nb(x + 1, y, top);
    s[4] = l === null ? top : (top + l) / 2; s[5] = r === null ? top : (top + r) / 2;
    const X0 = wsx(x - xl) - 0.5, X1 = wsx(x + 1 + xr) + 0.5, YB = wsy(y + 1 + yb) + 0.5; WP.moveTo(X0, wsy(s[4])); if (xl) WP.lineTo(wsx(x), wsy(s[4])); if (xr) WP.lineTo(wsx(x + 1), wsy(s[5])); WP.lineTo(X1, wsy(s[5])); WP.lineTo(X1, YB); WP.lineTo(X0, YB); WP.closePath(); }
  ctx.fillStyle = 'rgba(46,142,218,.74)'; ctx.fill(WP);
  if (z >= 4 && typeof pondBack === 'function') pondBack(tops, tx0, tx1, WP); // underwater.js
  if (z >= 4 && (tops.length || deepW.length)) { const X = waterTex(); ctx.fillStyle = waterPat(X.fog, 26, Math.sin(t * 0.05) * 3, Math.cos(t * 0.04) * 1.5); ctx.fill(WP); if (z >= 7) { ctx.fillStyle = waterPat(X.net, 11, t * 0.22 % 11, Math.sin(t * 0.21) * 0.6); ctx.fill(WP); ctx.fillStyle = waterPat(X.net, 17, -t * 0.16 % 17, Math.cos(t * 0.17) * 0.8); ctx.fill(WP); } }
  // bright surface line and a soft shine below it, following the same slants
  ctx.strokeStyle = 'rgba(190,235,255,.85)'; ctx.lineWidth = Math.max(1.5, z * 0.07); ctx.lineCap = 'round'; ctx.beginPath();
  for (const [x, , , , hl, hr, xl, xr] of tops) { ctx.moveTo(wsx(x - xl) - 0.3, wsy(hl) + ctx.lineWidth / 2); if (xl) ctx.lineTo(wsx(x), wsy(hl) + ctx.lineWidth / 2); if (xr) ctx.lineTo(wsx(x + 1), wsy(hr) + ctx.lineWidth / 2); ctx.lineTo(wsx(x + 1 + xr) + 0.3, wsy(hr) + ctx.lineWidth / 2); }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.16)'; ctx.lineWidth = z * 0.08; ctx.beginPath();
  for (const [x, , m, , hl, hr] of tops) if (m > 0.3) { ctx.moveTo(wsx(x), wsy(hl) + z * 0.16); ctx.lineTo(wsx(x + 1), wsy(hr) + z * 0.16); }
  ctx.stroke(); ctx.lineCap = 'butt';
  // little wavelets and sparkles on the surface
  if (z >= 8) { ctx.fillStyle = 'rgba(255,255,255,.75)';
    for (const [x, top] of tops) { const s = Math.sin(t * 1.7 + x * 2.3 + hash(x, 0, 830) * 6); if (s > 0.93) { const w = z * 0.22 * (s - 0.93) / 0.07 + 1; ctx.fillRect(wsx(x + hash(x, 1, 830) * 0.7) - w / 2, wsy(top) - 1, w, Math.max(1, z * 0.04)); } } }
}
