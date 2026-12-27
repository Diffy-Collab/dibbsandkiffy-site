// Canopy play: food up in the leaves, leaf nests woven in the branches, crossings between touching crowns,
// and the dangers of the treetops: jumping spiders, birds on the open top, and windy days that blow ants off.
// A falling ant isn't hurt much (real ants are so light they survive any fall), but it drops its load and is dazed.
'use strict';
CDEF.jumper = { name: 'Jumping spider', hp: 26, atk: 4, spd: 2.4, zone: 'canopy', hostile: true, sight: 6, meat: 5, fact: 'jumper', desc: 'A small, sharp-eyed spider that stalks ants through the leaves and pounces.' };
CLIMBERS.jumper = true;
CSIZE.jumper = [1.6, 0];
BUILDS.leafnest = ['Leaf nest', null, 'Tap leaves high in a tree (15 food). Weaver-style ants stitch leaves into a little larder up in the canopy, so foragers there don\'t have to climb down.'];
NEST_TAP.leafnest = 1;
BUILD_TIER.leafnest = 3;

// ---------- weather: windy days ----------
function canopyDay() {
  if (S.wind && S.t > S.wind.until) S.wind = null;
  if (!S.rain && !S.wind && season() !== 3 && S.day > 2 && R() < 0.14) {
    S.wind = { until: S.t + DAY * (0.25 + R() * 0.35), dir: R() < 0.5 ? -1 : 1 };
    if (!S.windTold || S.ants.some(a => a.y < surf(a.x) - 8)) { S.windTold = 1; toast('A windy day! Ants out on the edges of the treetops may get blown off.', 'bad'); }
    unlock('falls');
  }
  // canopy life: caterpillars and aphids in the leaves in the warm seasons, the odd jumping spider
  const sea = season(); if (sea === 3) return;
  const hx = S.home.x, nJ = S.ents.filter(e => e.kind === 'jumper' && !e.dead).length;
  for (const g of treeSlots(hx - 140, hx + 140)) {
    const t = treeInfo(g); if (!t || treeStage(t) !== 'alive' || (t.grow ?? 1) < 0.5 || !t.blobs.length) continue;
    const spot = () => { for (let k = 0; k < 12; k++) { const b = pick(t.blobs), x = Math.round(b.x + (R() - 0.5) * b.rx * 1.6), y = Math.round(b.y + (R() - 0.5) * b.ry * 1.2); if (getT(x, y) === T.LEAF) return [x, y]; } return null; };
    if (sea < 2 && R() < 0.25) { const p = spot(); if (p && S.ents.filter(e => e.kind === 'caterpillar' && Math.abs(e.x - t.tx) < t.rx).length < 2) mkCreature('caterpillar', p[0], p[1], { canopy: true }); }
    if (sea === 1 && R() < 0.3) { const p = spot(); if (p && S.ents.filter(e => e.kind === 'aphids' && Math.abs(e.x - t.tx) < t.rx && e.y < t.s - 8).length < 3) mkFood('aphids', p[0], p[1], { name: 'Aphids on the leaves', n: 4 + Math.floor(R() * 5) }); }
    if (!S.cfg.peaceful && nJ < 3 && R() < 0.12) { const p = spot(); if (p) mkCreature('jumper', p[0], p[1]); }
  }
}

// ---------- falling ants ----------
// once a second: on windy days ants on the outer leaves can be blown away
function canopyTick() {
  if (S.t % 20 < 1) thinSpiders();
  if (!S.wind) return;
  for (const a of S.ants) {
    if (a.falling || a.caste === 'queen' || a.flying || tAt(a.x, a.y) !== T.LEAF || a.y > surf(a.x) - 6) continue;
    if (tAt(a.x + S.wind.dir, a.y) !== T.AIR) continue; // sheltered by leaves on the windward side
    if (R() < 0.03) antFall(a, S.wind.dir, 'Blown off by the wind');
  }
}
function antFall(a, dir, why) {
  if (a.carry && !(typeof upgOn === 'function' && upgOn('chute'))) { dropCarry(a); }
  a.path = null; a.next = null; a.act = null; a.target = null;
  a.falling = { vx: dir * (1 + R()), vy: 0, from: a.py };
  a.goal = why || 'Falling!';
  if (!S.fallTip) { S.fallTip = 1; toast('An ant fell from the treetops! Real ants are so light they survive any fall, but she dropped her load and is dazed.', 'fact', 'falls', a); }
}
function dropCarry(a) {
  const c = a.carry; a.carry = null; if (!c || c === 'd') return;
  let y = a.y; while (y < a.y + 80 && !SOLID[tAt(a.x, y + 1)] && tAt(a.x, y + 1) !== T.WATER) y++;
  itemAdd(K(a.x, y), c); // it lands on the ground below for someone to fetch
}
// every step: falling ants drift down and land; dazed ants wait
function canopyStep(dt) {
  for (const a of S.ants) {
    const f = a.falling; if (!f) continue;
    const chute = (typeof upgOn === 'function' && upgOn('chute')); f.chute = chute;
    if (chute) { f.vy = Math.min(1.1, f.vy + dt * 6); f.vx += (Math.sign(S.home.x - a.px) * 0.9 + (S.wind ? S.wind.dir * 0.6 : 0) - f.vx) * Math.min(1, dt * 1.5); }
    else { f.vy = Math.min(7, f.vy + dt * 14); f.vx *= Math.pow(0.4, dt); }
    const nx = a.px + f.vx * dt, ny = a.py + f.vy * dt, tx = Math.round(nx), ty = Math.round(ny);
    if (SOLID[tAt(tx, ty + 1)] || tAt(tx, ty + 1) === T.WATER || ty > surf(tx) + 40 || (tAt(tx, ty) === T.LEAF && ny - f.from > 3 && R() < 0.15)) {
      a.x = tx; a.y = ty; a.px = tx; a.py = ty; a.falling = null; if (f.chute) { a.goal = 'Landed by parachute'; unlock('gliders', 0.5); } else { a.daze = S.t + 4; a.hp -= 3; a.goal = 'Dazed after a fall'; }
      emitCrumbs(tx, ty, 3, '#c8b89a'); if (a.hp <= 0) killAnt(a, 'killed');
    } else { a.px = nx; a.py = ny; a.x = Math.round(nx); a.y = Math.round(ny); a.ang = f.chute ? Math.sin(S.t * 2 + a.id) * 0.25 : a.ang + dt * 9; }
  }
}
const antBusy = a => !!a.falling || (a.daze && a.daze > S.t);

// ---------- leaf nests ----------
// a leaf nest has to rest on a real branch, or it would hang in the air once the leaves fall. This finds the closest good
// perch: thick limbs that ants can climb all winter come first, then twigs, then the trunk; flat ones over steep ones.
function nestLimbs(x, y) { const out = []; for (const g of treeSlots(x - 12, x + 12)) { const t = treeInfo(g); if (!t) continue; const st = treeSt(g); if (st && st.stage !== 'alive' && st.stage !== 'sick' && st.stage !== 'snag') continue; if (Math.abs(x - t.cx) > t.rx * 1.5 + 14) continue;
  for (const b of t.skel) if ((b.w0 || 0) >= 0.3) out.push({ x0: b.x0, y0: b.y0, x1: b.x1, y1: b.y1, r: b.w0 || 0.4, pen: t.sp === 'pine' ? 0.5 : b.d <= 1 ? 0 : 4, s: t.s }); out.push({ x0: t.cx, y0: t.s - t.fork, x1: t.cx, y1: t.s - 6, r: t.w, pen: 7, s: t.s, trunk: 1 }); } return out; }
function nestPerch(x, y, self) { let best = null, bd = 16; for (const b of nestLimbs(x, y)) { const L = Math.hypot(b.x1 - b.x0, b.y1 - b.y0), n = Math.max(1, Math.ceil(L)), steep = L ? Math.abs(b.y1 - b.y0) / L : 0;
    for (let i = 0; i <= n; i++) { const u = i / n, px = b.x0 + (b.x1 - b.x0) * u, py = b.y0 + (b.y1 - b.y0) * u, nx = b.trunk ? Math.round(px + (x < px ? -1 : 1) * (b.r + 1)) : Math.floor(px), ny = b.trunk ? Math.round(py) : Math.round(py - b.r * 0.6 - 1.1), d = Math.hypot(nx - x, ny - y) + b.pen + steep * 3; if (d >= bd || ny > surf(nx) - 6) continue;
      if ((S.leafNests || []).some(o => o !== self && Math.abs(o.x - nx) < 6 && Math.abs(o.y - ny) < 5)) continue; bd = d; best = { x: nx, y: ny, px, py, r: b.r }; } } return best; }
// twig stilts: props from the underside of the nest to the closest solid branches (up to 10 tiles away). Ants climb them too.
function nestStilts(n) { const hk = n.x + '|' + n.y + '|' + W.seed + '|' + S.day; if (n._hk === hk && Array.isArray(n._st)) return n._st; const out = [], limbs = nestLimbs(n.x, n.y);
  for (const [ax, ay] of [[-0.95, 0.75], [0.95, 0.75], [0, 1.1]]) { const px = n.x + 0.5 + ax, py = n.y + 0.2 + ay; let best = null, bd = 99;
    for (const b of limbs) { const dx = b.x1 - b.x0, dy = b.y1 - b.y0, m = Math.max(1, Math.ceil(Math.hypot(dx, dy))); for (let i = 0; i <= m; i++) { const x = b.x0 + dx * i / m, y = b.y0 + dy * i / m, raw = Math.hypot(x - px, y - py); if (raw > 10 + b.r) continue; let d = raw - b.r + (b.trunk ? 1 : b.pen) + (y < py ? (py - y) * 1.5 : 0) + (ax * (x - px) < -0.5 ? 1.5 : 0) + (b.r < 0.45 ? 1.5 : 0); if (out.some(o => Math.hypot(o.x1 - x, o.y1 - y) < 1.4)) d += 2.5; if (d < bd) { bd = d; best = { x0: px, y0: py, x1: x, y1: y, r: b.r }; } } }
    if (best) out.push(best); }
  n._hk = hk; n._st = out; return out; }
const NEST_T = []; for (let dy = -1; dy <= 0; dy++) for (let dx = -1; dx <= 1; dx++) NEST_T.push([dx, dy]);
function nestMove(n, q) { const held = NEST_T.map(([dx, dy]) => { const k = K(n.x + dx, n.y + dy), o = S.items.get(k); S.items.delete(k); if (S.rooms.get(k) === 'store') S.rooms.delete(k); return o; });
  n.x = q.x; n.y = q.y; const free = []; for (const [dx, dy] of NEST_T) { const x = n.x + dx, y = n.y + dy, k = K(x, y), t = getT(x, y); if (t === T.LEAF || t === T.WOOD) setT(x, y, T.AIR); S.rooms.set(k, 'store'); free.push(k); }
  held.forEach((o, i) => { if (!o) return; const e = S.items.get(free[i]); if (e) for (const c in o) e[c] = (e[c] || 0) + o[c]; else S.items.set(free[i], o); }); S.roomsDirty = true; }
let nestChk = '';
// every nest belongs to one tree and keeps its place in that tree's crown: as the tree grows, the nest rides outward and up with it
const crownOK = g => { const st = treeSt(g); return !st || st.stage === 'alive' || st.stage === 'sick'; };
function crownBox(t) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const o of t.blobs) { a = Math.min(a, o.x - o.rx); c = Math.max(c, o.x + o.rx); b = Math.min(b, o.y - o.ry); d = Math.max(d, o.y + o.ry); } return [a, b, c, d]; }
const inCrown = (t, x, y, k) => t.blobs.some(o => ((x - o.x) / (o.rx * k)) ** 2 + ((y - o.y) / (o.ry * k)) ** 2 < 1);
function nestTree(n) { const at = g => { const t = crownOK(g) && treeInfo(g); return t && t.blobs && t.blobs.length && t.rx > 2.5 ? t : null; }; if (n.g !== undefined) { const t = at(n.g); if (t) return [n.g, t]; }
  let best = null, bd = 14; for (const g of treeSlots(n.x - 20, n.x + 20)) { const t = at(g); if (!t) continue; let d = 1e9; for (const o of t.blobs) d = Math.min(d, Math.max(0, Math.hypot(n.x + 0.5 - o.x, n.y - o.y) - Math.min(o.rx, o.ry))); if (d < bd) { bd = d; best = [g, t]; } } return best; }
function nestRide(n) { const T0 = nestTree(n); if (!T0) return false; const [g, t] = T0, B = crownBox(t), w = B[2] - B[0], h = B[3] - B[1]; if (n.g !== g || n.u === undefined) { n.g = g; n.u = clamp((n.x + 0.5 - B[0]) / w, 0.1, 0.9); n.v = clamp((n.y - B[1]) / h, 0.12, 0.85); }
  n.k = Math.round(clamp(0.8 + t.rx / 60, 0.85, 1.3) * 20) / 20; const tx = B[0] + n.u * w, ty = B[1] + n.v * h; if (inCrown(t, n.x + 0.5, n.y, 0.8) && Math.hypot(n.x + 0.5 - tx, n.y - ty) < 1.6) return false;
  const limbs = nestLimbs(tx, ty); let best = null, bd = 1e9; for (let y = Math.ceil(B[1]) + 1; y <= B[3] - 1; y++) for (let x = Math.ceil(B[0]) + 1; x <= B[2] - 1; x++) { const d = Math.hypot(x + 0.5 - tx, y - ty); if (d >= bd || y > surf(x) - 6 || !inCrown(t, x + 0.5, y, 0.78)) continue; if (S.leafNests.some(o => o !== n && Math.abs(o.x - x) < 5 && Math.abs(o.y - y) < 4)) continue; if (!limbs.some(b => segDist(x + 0.5, y, b.x0, b.y0, b.x1, b.y1) < 6 + b.r)) continue; bd = d; best = { x, y }; }
  if (!best || (best.x === n.x && best.y === n.y)) return false; const was = NEST_T.map(([dx, dy]) => [n.x + dx, n.y + dy]); nestMove(n, best); n._hk = null; const own = new Set(S.leafNests.flatMap(o => NEST_T.map(([dx, dy]) => K(o.x + dx, o.y + dy)))); for (const [x, y] of was) { const q = gen(x, y); if (!own.has(K(x, y)) && getT(x, y) === T.AIR && (q === T.LEAF || q === T.WOOD)) setT(x, y, q); } return true; }
// a leaf nest comes down, and what was stored in it lands on the ground
function nestDrop(n) { const sum = {}; for (const [dx, dy] of NEST_T) { const k = K(n.x + dx, n.y + dy), o = S.items.get(k); if (o) for (const c in o) sum[c] = (sum[c] || 0) + o[c]; S.items.delete(k); if (S.rooms.get(k) === 'store') S.rooms.delete(k); } S.roomsDirty = true;
  let i = 0; for (const c in sum) if (sum[c] > 0) { const x = n.x + i++ * 2 - 1; mkFood('carcass', x, surf(x) - 1, { name: 'Food from a fallen leaf nest', food: c, amt: sum[c], found: true }); } }
function nestsSettle() { S.nestK = null; if (!S.leafNests || !S.leafNests.length) return; let moved = false;
  for (const n of S.leafNests) if (nestRide(n)) moved = true;
  S.leafNests = S.leafNests.filter(n => { if (nestStilts(n).length) return true; const q = nestPerch(n.x, n.y, n); if (q) { nestMove(n, q); moved = true; return true; }
    nestDrop(n); moved = true; toast('A leaf nest came down with its tree. The food in it is on the ground.', 'bad', undefined, { x: n.x, y: surf(n.x) - 1 }); return false; });
  if (moved) computeRoomLabels(); S.nestK = new Set(); for (const n of S.leafNests) for (const [dx, dy] of NEST_T) S.nestK.add(K(n.x + dx, n.y + dy));
  for (const n of S.leafNests) for (const q of nestStilts(n)) { const L = Math.ceil(Math.hypot(q.x1 - q.x0, q.y1 - q.y0) * 2); for (let i = 0; i <= L; i++) { const u = i / L, k = K(Math.floor(q.x0 + (q.x1 - q.x0) * u), Math.floor(q.y0 + (q.y1 - q.y0) * u)); if (!SOLID[getT(KX(k), KY(k))]) S.nestK.add(k); } } }
function leafSpot(x, y) { // the leaf tile under the tap, or the nearest one within 2 tiles (the leafy art is a bit bigger than its tiles)
  let best = null, bd = 9; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const tx = x + dx, ty = y + dy, d = dx * dx + dy * dy; if (d < bd && getT(tx, ty) === T.LEAF && ty <= surf(tx) - 6) { bd = d; best = { x: tx, y: ty }; } } return !best ? null : nestStilts(best).length ? best : nestPerch(best.x, best.y);
}
function leafNestTap(x, y) {
  const sp = leafSpot(x, y); if (!sp) { toast('Tap leaves high up in a tree.'); return; } x = sp.x; y = sp.y;
  if ((S.leafNests || []).some(n => Math.abs(n.x - x) < 8 && Math.abs(n.y - y) < 8)) { toast('There is already a leaf nest close by.'); return; }
  if (!spendFood(15)) { toast('A leaf nest needs 15 food from your stores.', 'bad'); return; }
  S.leafNests ||= [];
  const made = { x, y }; S.leafNests.push(made); nestChk = '';
  for (let dy = -1; dy <= 0; dy++) for (let dx = -1; dx <= 1; dx++) { const tx = x + dx, ty = y + dy; if (getT(tx, ty) === T.LEAF) setT(tx, ty, T.AIR); S.rooms.set(K(tx, ty), 'store'); }
  S.roomsDirty = true; computeRoomLabels();
  toast('A leaf nest is woven into the canopy. Foragers up here can store food in it.', 'good', undefined, { x, y }); unlock('weaver');
}
function drawLeafNests(tx0, tx1) {
  const z = cam.z; if (!S.leafNests || z < 4) return;
  for (const n of S.leafNests) {
    if (n.x < tx0 - 4 || n.x > tx1 + 4) continue;
    const x = wsx(n.x + 0.5), y = wsy(n.y + 0.2), w = z * 2.1 * (n.k || 1), h = z * 1.5 * (n.k || 1), LP = leafPalAt(n.x, n.y), C = LP ? LP.c : ['#1d5e2a', '#2f8f3d', '#45b04a', '#86d65e'], dry = LP ? LP.dry : 0, H = (i, k) => hash(n.x * 7 + i, n.y + k, 871);
    ctx.save(); ctx.lineCap = 'round';
    // the stilts: peeled twigs lashed on with silk. Leaves hide them in summer; they show as the crown thins out
    if (dry > 0.04) { const st = nestStilts(n); ctx.globalAlpha = Math.min(1, dry * 2.2);
      st.forEach((q, i) => { const x0 = wsx(q.x0), y0 = wsy(q.y0) - z * 0.35, x1 = wsx(q.x1), y1 = wsy(q.y1), l = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / l, uy = (y1 - y0) / l, bend = (H(i, 7) - 0.5) * Math.min(l * 0.12, z * 0.6), mx = (x0 + x1) / 2 - uy * bend, my = (y0 + y1) / 2 + ux * bend, tw = Math.max(1.6, z * 0.2);
        for (const [wd, col, o] of [[tw * 1.35, '#2e1c0e', 0], [tw, '#7a5230', 0], [tw * 0.35, '#b58a58', -tw * 0.22]]) { ctx.strokeStyle = col; ctx.lineWidth = wd; ctx.beginPath(); ctx.moveTo(x0 + o, y0); ctx.quadraticCurveTo(mx + o, my, x1 + o, y1); ctx.stroke(); }
        if (z >= 8 && l > z * 1.5) { const kx = (x0 + 2 * mx + x1) / 4, ky = (y0 + 2 * my + y1) / 4, sd = i % 2 ? 1 : -1; ctx.strokeStyle = '#5e3e22'; ctx.lineWidth = tw * 0.5; ctx.beginPath(); ctx.moveTo(kx, ky); ctx.lineTo(kx - uy * sd * z * 0.4 - ux * z * 0.25, ky + ux * sd * z * 0.4 - uy * z * 0.25); ctx.stroke(); } // a snapped-off side twig
        ctx.strokeStyle = 'rgba(250,250,244,.9)'; ctx.lineWidth = Math.max(0.7, z * 0.05); ctx.beginPath(); for (let j = 0; j < 4; j++) { const d = l - z * (0.12 + j * 0.13); if (d < 0) break; const cx = x0 + ux * d, cy = y0 + uy * d, sl = j % 2 ? 0.05 : -0.05; ctx.moveTo(cx - uy * tw * 0.8 - ux * z * sl, cy + ux * tw * 0.8 - uy * z * sl); ctx.lineTo(cx + uy * tw * 0.8 + ux * z * sl, cy - ux * tw * 0.8 + uy * z * sl); } ctx.stroke(); }); // silk lashing where it meets the branch
      ctx.globalAlpha = 1; }
    ctx.fillStyle = mixHex(C[0], '#1a1008', 0.35); ctx.beginPath(); ctx.ellipse(x, y, w * 0.9, h * 0.88, 0, 0, TAU); ctx.fill(); // the shadowed inside, showing between the leaves
    // whole leaves of this very tree, bent around the ball and overlapping like shingles; dry ones curl and shrink
    const leaf = (cx, cy, L, W1, a, c1, c2) => { ctx.save(); ctx.translate(cx, cy); ctx.rotate(a); const lg = ctx.createLinearGradient(0, -W1, 0, W1); lg.addColorStop(0, c1); lg.addColorStop(1, c2); ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(-L, 0); ctx.quadraticCurveTo(-L * 0.1, -W1 * 2, L, -W1 * dry * 0.6); ctx.quadraticCurveTo(-L * 0.1, W1 * 2, -L, 0); ctx.fill(); ctx.strokeStyle = 'rgba(30,18,6,.4)'; ctx.lineWidth = Math.max(0.6, z * 0.03); ctx.stroke();
      if (z >= 7) { ctx.strokeStyle = 'rgba(255,245,205,.4)'; ctx.lineWidth = Math.max(0.5, z * 0.025); ctx.beginPath(); ctx.moveTo(-L * 0.9, 0); ctx.lineTo(L * 0.8, -W1 * dry * 0.4); for (let v = -1; v < 2; v++) { ctx.moveTo(v * L * 0.35, 0); ctx.lineTo(v * L * 0.35 + L * 0.18, -W1 * 0.6); ctx.moveTo(v * L * 0.35, 0); ctx.lineTo(v * L * 0.35 + L * 0.18, W1 * 0.6); } ctx.stroke(); } ctx.restore(); };
    for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + 0.2, up = -Math.sin(a), c = up > 0.3 ? 2 : up > -0.4 ? 1 : 0; leaf(x + Math.cos(a) * w * 0.66, y + Math.sin(a) * h * 0.62, z * (0.95 - dry * 0.15 + H(i, 1) * 0.2), z * (0.4 - dry * 0.08), a + Math.PI / 2 + (H(i, 2) - 0.5) * 0.5, C[Math.min(3, c + 1)], C[c]); }
    for (let i = 0; i < 6; i++) { const u = (i % 3 - 1) * 0.42, v = i < 3 ? -0.36 : 0.4; leaf(x + u * w, y + v * h, z * (0.85 + H(i, 3) * 0.2), z * (0.38 - dry * 0.07), (H(i, 4) - 0.5) * 0.9 + (i < 3 ? -0.15 : 0.15), C[i < 3 ? 3 : 2], C[1]); }
    // white silk stitching pulls the leaf edges together
    if (z >= 6) { ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = Math.max(0.6, z * 0.035); ctx.beginPath(); for (const [x0, y0, x1, y1] of [[-0.72, -0.42, -0.42, 0.62], [0.66, -0.5, 0.5, 0.56], [-0.3, -0.72, 0.3, -0.66]]) for (let j = 0; j <= 6; j++) { const u = j / 6, sx = x + (x0 + (x1 - x0) * u) * w, sy = y + (y0 + (y1 - y0) * u) * h, d = z * 0.12, q = j % 2 ? 1 : -1; if (Math.abs(x1 - x0) > Math.abs(y1 - y0)) { ctx.moveTo(sx - d * q * 0.5, sy - d); ctx.lineTo(sx + d * q * 0.5, sy + d); } else { ctx.moveTo(sx - d, sy - d * q * 0.5); ctx.lineTo(sx + d, sy + d * q * 0.5); } } ctx.stroke(); }
    const dg = ctx.createRadialGradient(x, y + h * 0.2, 0, x, y + h * 0.12, w * 0.32); dg.addColorStop(0, '#0e0805'); dg.addColorStop(1, '#2e1c0e'); ctx.fillStyle = dg; ctx.beginPath(); ctx.ellipse(x, y + h * 0.12, w * 0.27, h * 0.27, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = Math.max(0.8, z * 0.05); ctx.stroke(); // the doorway, rimmed with silk
    ctx.restore();
  }
}
// ---------- the jumping spider ----------
function artJumper(c, z) {
  const s = z * 0.5, hop = c.path ? Math.abs(Math.sin(S.t * 9 + c.id)) * z * 0.25 : 0;
  ctx.translate(0, -hop);
  ctx.strokeStyle = '#2a1e18'; ctx.lineWidth = Math.max(1, z * 0.07); ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) { const ax = s * (0.3 - i * 0.18); ctx.beginPath(); ctx.moveTo(ax, 0); ctx.lineTo(ax + s * (0.25 - i * 0.1), -s * 0.45); ctx.lineTo(ax + s * (0.5 - i * 0.25), s * 0.5); ctx.stroke(); }
  ctx.fillStyle = '#3a2a22'; ctx.beginPath(); ctx.ellipse(-s * 0.45, -s * 0.05, s * 0.5, s * 0.38, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#e8e2d6'; ctx.beginPath(); ctx.ellipse(-s * 0.45, -s * 0.12, s * 0.28, s * 0.08, 0, 0, TAU); ctx.fill(); // pale stripe
  ctx.fillStyle = '#4a3428'; ctx.beginPath(); ctx.ellipse(s * 0.25, -s * 0.12, s * 0.4, s * 0.34, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#0b0908'; ctx.beginPath(); ctx.arc(s * 0.52, -s * 0.16, s * 0.15, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(s * 0.5, s * 0.02, s * 0.11, 0, TAU); ctx.fill(); // big front eyes
  ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.arc(s * 0.48, -s * 0.21, s * 0.05, 0, TAU); ctx.fill();
}

// ---------- the food web: predators eat each other too ----------
// Based on what these animals really eat. A hungry predator that spots something it eats nearby goes after it.
const PREY_OF = {
  frog: ['jumper', 'spider', 'caterpillar', 'butterfly', 'ladybug', 'worm', 'springtail', 'centipede'],   // frogs snap up almost anything small that moves
  spider: ['caterpillar', 'springtail', 'jumper', 'worm', 'termite', 'spider'], // wolf spiders eat each other too                         // wolf spiders hunt other spiders and soft prey
  centipede: ['springtail', 'worm', 'jumper', 'termite', 'caterpillar'],                       // centipedes eat earthworms and other small animals
  jumper: ['springtail', 'caterpillar', 'termite', 'butterfly'],                                            // jumping spiders pounce on small insects
  antlion: ['springtail', 'caterpillar', 'ladybug', 'spider', 'jumper', 'centipede'],         // anything that stumbles into the pit
};
const MEAL_DAYS = { frog: 0.5, spider: 0.6, centipede: 0.6, jumper: 0.4, antlion: 0.5 };
function predatorHunt(c) {
  const list = PREY_OF[c.kind]; if (!list || denOne(c) || (c.full || 0) > S.t) return false;
  const reach = c.kind === 'frog' ? c.def.sight : c.kind === 'antlion' ? 1.6 : 0.9 + 0.5 * csz(c), sight = c.kind === 'antlion' ? 1.8 : c.kind === 'frog' ? c.def.sight : (c.def.sight || 6);
  const prey = nearestCreature(c.px, c.py, sight, o => o !== c && list.includes(o.kind) && !denOne(o) && (o.kind !== 'worm' || o.exposed) && (o.full || 0) <= S.t + 999);
  if (!prey) return false;
  if (dist(c.px, c.py, prey.px, prey.py) <= reach) {
    if (c.kind === 'frog') S.fx.push({ tongue: true, x: c.px, y: c.py, x2: prey.px, y2: prey.py, t: 0.35 });
    prey.hp -= (c.def.atk || 5) * 2.5 + 6; prey.lastHp = prey.hp + 1;
    if (prey.hp <= 0) {
      prey.dead = true; S.stats.preyKills = (S.stats.preyKills || 0) + 1;   // eaten whole: nothing left for the ants
      c.full = S.t + BIO * (MEAL_DAYS[c.kind] || 0.5); c.path = null;
      if (Math.abs(c.x - S.home.x) < 90) addFx(prey.px, prey.py - 0.8, ({ frog: 'gulp!', antlion: 'snatched!' })[c.kind] || 'caught!', '#ffd6a0');
      if (!S.webTip && Math.abs(c.x - S.home.x) < 90 && (c.found || seen(c.x, c.y))) { S.webTip = 1; toast('A ' + c.def.name.toLowerCase() + ' ate a ' + prey.def.name.toLowerCase() + '! Predators hunt each other too.', 'fact', 'foodweb', c); }
    }
    return true;
  }
  if (c.def.spd > 0 && !c.path && R() < 0.6) cPathTo(c, (x, y) => Math.abs(x - prey.x) <= 1 && Math.abs(y - prey.y) <= 1, 900);
  return !!c.path;
}
AI.jumper = c => { if (!hunt(c, false)) cWander(c, 20); }; // stalks ants through the leaves
// wrap the existing brains: predators first look for a meal among the other animals
for (const k of Object.keys(PREY_OF)) {
  const orig = AI[k] || (c => cWander(c));
  AI[k] = c => { if (predatorHunt(c)) return; orig(c); };
}

// wolf spiders hunt alone: when two end up close together, a spare one that's off-screen moves on (is removed)
const denOne = e => e.lair !== undefined || e.lairRaid !== undefined || !!e.called; // den bosses, their guards and called bosses are never thinned out or eaten by other animals
function thinSpiders() {
  if (S.mode === 'challenge') return;
  const sp = S.ents.filter(e => e.kind === 'spider' && !e.dead && !denOne(e)), half = CW / 2 / cam.z + 4;
  for (const a of sp) { if (a.dead) continue;
    for (const b of sp) { if (b === a || b.dead || Math.abs(a.x - b.x) > 30 || Math.abs(a.y - b.y) > 12) continue;
      const off = Math.abs(b.x - cam.x) > half || Math.abs(b.y - cam.y) > CHh / 2 / cam.z + 4;
      if (off && b.id > a.id) { b.dead = true; b.gone = true; } } }
}
