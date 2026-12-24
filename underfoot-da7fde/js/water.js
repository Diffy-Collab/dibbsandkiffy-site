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
function drawWater(tx0, tx1, ty0, ty1) {
  const z = cam.z, t = S.t;
  ctx.beginPath();
  const tops = [], deepW = [];
  for (let y = ty0; y <= ty1; y++) for (let x = tx0; x <= tx1; x++) {
    const tt = tAt(x, y);
    if (tt !== T.WATER && tt !== T.AIR && tt !== T.LEAF && tt !== T.WOOD) continue;
    const m = mAt(x, y); if (m < 0.02) continue;
    const ma = mAt(x, y - 1);
    let top;
    if (ma > 0.02) { top = y; if (m > 0.6) deepW.push([x, y]); }                       // water above: full column
    else { top = y + 1 - Math.min(1, m) + Math.sin(t * 2 + x * 0.9) * 0.025; tops.push([x, top, m, y]); continue; }
    ctx.rect(wsx(x) - 0.5, wsy(top), z + 1, wsy(y + 1) - wsy(top) + 0.5);
  }
  // the surface: each top tile becomes a slanted quad whose edges meet its neighbors halfway, so a shallow edge
  // over a slope reads as one smooth sheet instead of a staircase of different-height blocks
  const topAt = new Map(); for (const s of tops) topAt.set(K(s[0], s[3]), s[1]);
  const nb = (x, y, top) => { let best = null, bd = 1.15; for (const yy of [y, y - 1, y + 1]) { const v = topAt.get(K(x, yy)); if (v !== undefined && Math.abs(v - top) < bd) { bd = Math.abs(v - top); best = v; } }
    if (best === null && tAt(x, y) !== T.AIR && SOLID[tAt(x, y)]) return null; return best; };
  for (const s of tops) { const [x, top, , y] = s, l = nb(x - 1, y, top), r = nb(x + 1, y, top);
    s[4] = l === null ? top : (top + l) / 2; s[5] = r === null ? top : (top + r) / 2;
    ctx.moveTo(wsx(x) - 0.5, wsy(s[4])); ctx.lineTo(wsx(x + 1) + 0.5, wsy(s[5])); ctx.lineTo(wsx(x + 1) + 0.5, wsy(y + 1) + 0.5); ctx.lineTo(wsx(x) - 0.5, wsy(y + 1) + 0.5); ctx.closePath(); }
  ctx.fillStyle = 'rgba(52,150,226,.72)'; ctx.fill();
  // bright surface line and a soft shine below it, following the same slants
  ctx.strokeStyle = 'rgba(190,235,255,.85)'; ctx.lineWidth = Math.max(1.5, z * 0.07); ctx.lineCap = 'round'; ctx.beginPath();
  for (const [x, , , , hl, hr] of tops) { ctx.moveTo(wsx(x) - 0.3, wsy(hl) + ctx.lineWidth / 2); ctx.lineTo(wsx(x + 1) + 0.3, wsy(hr) + ctx.lineWidth / 2); }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.16)'; ctx.lineWidth = z * 0.08; ctx.beginPath();
  for (const [x, , m, , hl, hr] of tops) if (m > 0.3) { ctx.moveTo(wsx(x), wsy(hl) + z * 0.16); ctx.lineTo(wsx(x + 1), wsy(hr) + z * 0.16); }
  ctx.stroke(); ctx.lineCap = 'butt';
  // little wavelets and sparkles on the surface
  if (z >= 8) { ctx.fillStyle = 'rgba(255,255,255,.75)';
    for (const [x, top] of tops) { const s = Math.sin(t * 1.7 + x * 2.3 + hash(x, 0, 830) * 6); if (s > 0.93) { const w = z * 0.22 * (s - 0.93) / 0.07 + 1; ctx.fillRect(wsx(x + hash(x, 1, 830) * 0.7) - w / 2, wsy(top) - 1, w, Math.max(1, z * 0.04)); } } }
  // drifting caustic light in deep water
  if (z >= 8 && deepW.length) { ctx.strokeStyle = 'rgba(200,240,255,.13)'; ctx.lineWidth = Math.max(1, z * 0.05); ctx.beginPath();
    for (const [x, y] of deepW) { const o = Math.sin(t * 0.9 + x * 1.3 + y * 0.7) * 0.25, o2 = Math.cos(t * 0.7 + x * 0.8 - y * 1.1) * 0.25;
      ctx.moveTo(wsx(x + 0.1), wsy(y + 0.5 + o)); ctx.quadraticCurveTo(wsx(x + 0.5), wsy(y + 0.5 + o2), wsx(x + 0.9), wsy(y + 0.5 - o)); }
    ctx.stroke(); }
}
