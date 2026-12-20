// Bushes and shrubs: berry bushes, hazels, thorn bushes and ferns between the trees.
// Small shallow roots (a few chewed roots kill one, and it grows back within about a year), leafy cover that hides
// foragers from birds and keeps the soil under it damp, berries and nuts in season, and thorns that keep big animals out.
'use strict';
const BG = 19;
const BUSH_SP = {
  berry: { name: 'Berry bush', hw: [4, 2.5], h: [5, 3.5], roots: 6, food: 'berries' },
  hazel: { name: 'Hazel', hw: [5, 3.5], h: [8, 5], roots: 7, food: 'nuts' },
  thorn: { name: 'Thorn bush', hw: [4, 2.5], h: [6, 3.5], roots: 6, food: 'haws', thorny: true },
  fern:  { name: 'Fern', hw: [3, 1.8], h: [3, 1.8], roots: 4, food: null },
};
function bushSt(j) { return S && S.bushes ? S.bushes[j] : null; }
function bushInfo(j) {
  W.bushC ||= new Map();
  const st = bushSt(j), G = st && st.grow !== undefined ? st.grow : 1, step = Math.round(G * 20), ck = j + ':' + step;
  if (W.bushC.has(ck)) return W.bushC.get(ck);
  let out = null;
  const h = k => hash(j, k, W.seed + 900), x = j * BG + 6 + Math.floor(h(1) * 8), bm = biome(x), s = surf(x);
  const p = bm === 'jungle' ? 0.8 : bm === 'forest' ? 0.66 : bm === 'meadow' ? 0.6 : bm === 'pond' ? 0.4 : bm === 'rocky' ? 0.25 : bm === 'desert' ? 0.12 : 0;
  let ok = h(2) < p && s < WL - 1 && Math.abs(surf(x - 3) - s) <= 2 && Math.abs(surf(x + 3) - s) <= 2 && !(W.home && Math.abs(x - (W.gHome || W.home).x) < 9);
  if (ok) for (const g of treeSlots(x, x)) { const t = treeBase(g, 0); if (t && Math.abs(x + 0.5 - t.cx) < t.w + 5) ok = false; }
  if (ok) {
    const sp = bm === 'desert' ? 'thorn' : bm === 'jungle' ? (h(3) < 0.6 ? 'fern' : 'berry') : bm === 'forest' ? (h(3) < 0.35 ? 'fern' : h(3) < 0.65 ? 'hazel' : h(3) < 0.85 ? 'berry' : 'thorn') : (h(3) < 0.4 ? 'berry' : h(3) < 0.65 ? 'thorn' : h(3) < 0.85 ? 'hazel' : 'fern');
    const SP = BUSH_SP[sp], q = step / 20, gs = 0.25 + 0.75 * q;
    const room = Math.min(x - j * BG, (j + 1) * BG - x) - 0.5, hw = Math.min(room, (SP.hw[0] + h(4) * SP.hw[1]) * gs), // never spill into the next bush's space
       hh = (SP.h[0] + h(5) * SP.h[1]) * gs, cx = x + 0.5;
    const roots = [];
    for (let k = 0; k < SP.roots; k++) for (let tr = 0; tr < 5; tr++) {
      const q2 = k * 5 + tr, rx = cx + (h(20 + q2) - 0.5) * (hw * 1.6 + 2), ry = s + 1.2 + h(40 + q2) * 4 * gs, rr = (0.45 + h(60 + q2) * 0.5) * (0.5 + 0.5 * q);
      if (roots.some(o => Math.hypot(o.x - rx, o.y - ry) < o.r + rr + 0.5)) continue; roots.push({ x: rx, y: ry, r: rr, sd: h(80 + q2) }); break;
    }
    out = { j, x, s, cx, hw, hh, sp, roots, grow: q, thorny: !!SP.thorny };
  }
  W.bushC.set(ck, out); return out;
}
function bushSlots(x0, x1) { const out = []; for (let j = Math.floor((x0 - 8) / BG) - 1; j <= Math.floor((x1 + 8) / BG) + 1; j++) out.push(j); return out; }
const bushAlive = b => { const st = bushSt(b.j); return !st || st.stage === 'alive' || st.stage === 'sick'; };
// leafy tiles above ground (ants can climb into a bush for its berries)
// leafy tiles only while the bush has leaves: bare winter twigs can't hold an ant
// the squares the bare stems pass through, matching how the stems are drawn (base fanning up to each tip)
function bushStems(b) {
  if (b._stems) return b._stems; const set = new Set(), n = b.sp === 'hazel' ? 6 : 5, base = b.s + 0.15, top = b.s - b.hh;
  for (let i = 0; i < n; i++) { const u = n === 1 ? 0.5 : i / (n - 1), x0 = b.cx + (u - 0.5) * 0.6, y0 = base, qx = b.cx + (u - 0.5) * b.hw * 0.5, qy = base - b.hh * 0.6, tx = b.cx + (u - 0.5) * b.hw * 1.7, ty = top + 0.3 + Math.abs(u - 0.5) * b.hh * 0.5;
    let px = null, py = null;
    for (let s = 0; s <= 40; s++) { const v = s / 40, x = (1 - v) * (1 - v) * x0 + 2 * (1 - v) * v * qx + v * v * tx, y = (1 - v) * (1 - v) * y0 + 2 * (1 - v) * v * qy + v * v * ty, gx = Math.floor(x), gy = Math.floor(y);
      if (px !== null && gx !== px && gy !== py) set.add(K(gx, py)); // no diagonal gaps: ants step square to square
      set.add(K(gx, gy)); px = gx; py = gy; } }
  b._stems = set; return set;
}
const bushBareNow = () => !!(S && S.day !== undefined && typeof bareK === 'function' && bareK() >= 0.75);
function bushAt(x, y) {
  const bareNow = bushBareNow();
  for (const j of bushSlots(x, x)) { const b = bushInfo(j); if (!b || !bushAlive(b) || b.sp === 'fern') continue;
    if (bareNow) { if (y < b.s && bushStems(b).has(K(x, y))) return T.LEAF; continue; } // bare: only along the stems themselves
    const dx = (x + 0.5 - b.cx) / b.hw, dy = (y + 0.5 - (b.s - b.hh * 0.55)) / (b.hh * 0.5); if (y < b.s && dx * dx + dy * dy < 1) return T.LEAF; }
  return 0;
}
function bushRootAt(x, y) {
  for (const j of bushSlots(x, x)) { const b = bushInfo(j); if (!b) continue; const st = bushSt(j); if (st && st.stage === 'gone') continue;
    for (const c of b.roots) { const dx = x + 0.5 - c.x, dy = y + 0.5 - c.y; if (dx * dx + dy * dy < (c.r + 0.25) * (c.r + 0.25)) return st && st.stage === 'dead' ? T.RWOOD : T.TROOT; } }
  return 0;
}
function bushRootShapes(x0, y0, x1, y1, out) {
  for (const j of bushSlots(x0, x1)) { const b = bushInfo(j); if (!b) continue; const st = bushSt(j); if (st && st.stage === 'gone') continue;
    for (const c of b.roots) if (c.x + c.r > x0 && c.x - c.r < x1 && c.y + c.r > y0 && c.y - c.r < y1) out.push(c); }
}
// a forager under a bush is hidden from birds
function bushCover(x, y) {
  for (const j of bushSlots(x, x)) { const b = bushInfo(j); if (!b || !bushAlive(b) || b.sp === 'fern' && season() === 3) continue; if (Math.abs(x + 0.5 - b.cx) <= b.hw + 0.3 && y < b.s && y >= b.s - b.hh - 1) return true; }
  return false;
}
// thorns keep big animals out
function thornAt(x, y) {
  for (const j of bushSlots(x, x)) { const b = bushInfo(j); if (!b || !b.thorny || !bushAlive(b)) continue; if (Math.abs(x + 0.5 - b.cx) <= b.hw && y < b.s && y >= b.s - b.hh - 2) return true; }
  return false;
}
const BIG_THORNED = new Set(['anteater', 'spider', 'rmajor']);
// roots chewed: a few kill a bush
function bushRootCut(x, y) {
  for (const j of bushSlots(x, x)) { const b = bushInfo(j); if (!b) continue;
    for (let i = 0; i < b.roots.length; i++) { const c = b.roots[i]; if (Math.hypot(x + 0.5 - c.x, y + 0.5 - c.y) < c.r + 0.3) {
      S.bushes ||= {}; const st = S.bushes[j] ||= { stage: 'alive', cut: [] }; if (!st.cut.includes(i)) st.cut.push(i);
      if (st.stage === 'alive' && st.cut.length >= Math.max(2, Math.ceil(b.roots.length * 0.4))) { st.stage = 'sick'; st.t0 = S.day; toast('Your rock-chewers cut the roots of a ' + BUSH_SP[b.sp].name.toLowerCase() + '. It is wilting.', 'bad', undefined, { x: b.x, y: b.s - 2 }); }
      return true; } } }
  return false;
}
function retileBush(b) {
  if (!b) return; const x0 = Math.floor(b.cx - b.hw - 4), x1 = Math.ceil(b.cx + b.hw + 4), y0 = Math.floor(b.s - b.hh - 3), y1 = b.s + 6;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const cx = Math.floor(x / CH), cy = Math.floor(y / CH), c = W.chunks.get(ckey(cx, cy)); if (!c || W.mods.has(K(x, y))) continue; const i = (y - cy * CH) * CH + (x - cx * CH), v = c.t[i]; if (v === T.WATER || v === T.ROCK || v === T.BED) continue; const nv = gen(x, y); if (nv !== v && nv !== T.WATER) { c.t[i] = nv; markTile(x, y); } }
}
// once a day: wilting bushes die, dead ones crumble, saplings grow back; berries and nuts ripen in season
function bushesDay() {
  bushTidyFlowers(); if (typeof flowerDedupe === 'function') flowerDedupe();
  S.bushes ||= {};
  const sea = season();
  for (const j in S.bushes) {
    const st = S.bushes[j], b = bushInfo(+j);
    if (st.stage === 'sick' && S.day - st.t0 >= 2) { st.stage = 'dead'; st.t0 = S.day; retileBush(b); }
    else if (st.stage === 'dead' && S.day - st.t0 >= 6) { st.stage = 'gone'; st.t0 = S.day; retileBush(b); }
    else if (st.stage === 'gone' && S.day - st.t0 >= 3 && sea < 2) { const old = b; S.bushes[j] = { stage: 'alive', grow: 0.1, cut: [] }; retileBush(old); retileBush(bushInfo(+j)); }
    else if (st.stage === 'alive' && st.grow !== undefined && sea < 2) { const old = bushInfo(+j), s0 = Math.round(st.grow * 20); st.grow = Math.min(1, st.grow + 1 / 12); if (Math.round(st.grow * 20) !== s0) { retileBush(old); retileBush(bushInfo(+j)); } if (st.grow >= 1) delete st.grow; }
  }
  for (const e of S.ents) {
    if (e.kind !== 'berries' && e.kind !== 'nuts' && e.kind !== 'haws') continue;
    const b = bushInfo(e.bush), alive = b && bushAlive(b) && (bushSt(e.bush)?.grow ?? 1) > 0.6;
    const ripe = alive && (e.kind === 'berries' ? sea === 1 || sea === 2 : sea === 2);
    e.amt = ripe ? Math.min(e.max, e.amt + e.regen * 0.25) : 0; e.ripe = ripe;
  }
}
// bush food is made when its chunk first spawns
function bushFood(x0, x1, y0, y1) {
  for (const j of bushSlots(x0, x1)) { const b = bushInfo(j); if (!b || b.x < x0 || b.x >= x1 || b.s - 1 < y0 || b.s - 1 >= y1) continue; const f = BUSH_SP[b.sp].food; if (!f || S.cfg.noFood) continue;
    mkFood(f, b.x, b.s - 1, { bush: j, amt: 0 }); }
}

// ---------- drawing ----------
const bushSpr = new Map(), bushLast = new Map();
function drawBushes(tx0, tx1) {
  const z = cam.z; if (z < 3) return;
  const sea = season(), P = z > 40 ? 32 : z > 22 ? 20 : Math.min(12, Math.max(4, Math.round(z))); // a few fixed sharpness levels, so zooming doesn't redraw every bush
  for (const j of bushSlots(tx0, tx1)) {
    const b = bushInfo(j); if (!b) continue; const st = bushSt(j); if (st && st.stage === 'gone') continue;
    const stage = st ? st.stage : 'alive', key = j + '|' + sea + Math.round(autK() * 5) + Math.round(bareK() * 4) + Math.round(snowK() * 3) + '|' + P + '|' + stage + '|' + b.grow + '|' + lightCode();
    let sp = bushSpr.get(key); if (!sp && bushLast.has(j) && bushLast.get(j).P !== P && performance.now() - (window.zoomT || 0) < 400) sp = bushLast.get(j); // mid-zoom: reuse
    if (!sp) { sp = bushSprite(b, sea, P, stage); nightTint(sp.cv.getContext('2d'), sp.cv.width, sp.cv.height, lightCode()); bushSpr.set(key, sp); sp.P = P; bushLast.set(j, sp); if (bushLast.size > 300) bushLast.clear(); if (bushSpr.size > 140) bushSpr.delete(bushSpr.keys().next().value); }
    ctx.drawImage(sp.cv, wsx(sp.x0), wsy(sp.y0), (sp.x1 - sp.x0) * z, (sp.y1 - sp.y0) * z);
  }
}
function bushSprite(b, sea, P, stage) {
  const x0 = Math.floor(b.cx - b.hw - 1.5), x1 = Math.ceil(b.cx + b.hw + 1.5), y0 = Math.floor(b.s - b.hh - 1.5), y1 = b.s + 1;
  const cv = document.createElement('canvas'); cv.width = (x1 - x0) * P; cv.height = (y1 - y0) * P;
  const g = cv.getContext('2d'), X = x => (x - x0) * P, Y = y => (y - y0) * P, r = k => hash(b.j, k, 920), cx = b.cx, base = b.s + 0.15, top = b.s - b.hh;
  const dead = stage === 'dead', sick = stage === 'sick', aK = Math.round(autK() * 5) / 5, bK = Math.round(bareK() * 4) / 4, sK = Math.round(snowK() * 3) / 3, bare = (bK >= 1 && b.sp !== 'fern') || dead;
  const stem = dead ? '#6b5a48' : b.sp === 'thorn' ? '#3e2a1e' : b.sp === 'hazel' ? '#6e5038' : '#5a3e28';
  g.lineCap = 'round';
  if (b.sp === 'fern') {
    if (bK >= 0.75 || dead) { g.strokeStyle = '#8a6a44'; g.lineWidth = Math.max(1, P * 0.1); for (let i = 0; i < 6; i++) { const a = Math.PI * (0.15 + i * 0.14); g.beginPath(); g.moveTo(X(cx), Y(base)); g.lineTo(X(cx + Math.cos(Math.PI - a) * b.hw * 0.9), Y(base - Math.sin(a) * 0.6)); g.stroke(); } }
    else { const fc = sick ? ['#8a8a3a', '#a8a850'] : mixPal(['#2f7a34', '#4f9c44'], ['#a8742e', '#c99a48'], aK);
      for (let i = 0; i < 7; i++) { const a = Math.PI * (0.12 + i * 0.127), L = b.hh * (0.75 + r(i) * 0.4), ex = cx + Math.cos(Math.PI - a) * b.hw, ey = base - Math.sin(a) * L;
        g.strokeStyle = fc[0]; g.lineWidth = Math.max(1, P * 0.08); g.beginPath(); g.moveTo(X(cx), Y(base)); g.quadraticCurveTo(X((cx + ex) / 2), Y(ey - 0.4), X(ex), Y(ey + L * 0.25)); g.stroke();
        g.fillStyle = fc[i % 2]; for (let k = 1; k < 9; k++) { const u = k / 9, px = cx + (ex - cx) * u, py = base + (ey - 0.4 - base) * Math.sin(u * Math.PI * 0.85) * 1.05 + (ey + L * 0.25 - base) * u * u * 0.3, lw = (1 - u) * 0.5 + 0.12;
          g.beginPath(); g.ellipse(X(px), Y(py), lw * P, lw * 0.35 * P, a + 1.2, 0, 7); g.ellipse(X(px), Y(py), lw * P, lw * 0.35 * P, a - 1.2 + Math.PI, 0, 7); g.fill(); } } }
    return { cv, x0, y0, x1, y1 };
  }
  // stems fanning up from the base
  const n = b.sp === 'hazel' ? 6 : 5, tips = [];
  for (let i = 0; i < n; i++) { const u = n === 1 ? 0.5 : i / (n - 1), tx = cx + (u - 0.5) * b.hw * 1.7, ty = top + 0.3 + Math.abs(u - 0.5) * b.hh * 0.5; tips.push([tx, ty]);
    g.strokeStyle = stem; g.lineWidth = Math.max(1, P * (b.sp === 'hazel' ? 0.16 : 0.12)); g.beginPath(); g.moveTo(X(cx + (u - 0.5) * 0.6), Y(base)); g.quadraticCurveTo(X(cx + (u - 0.5) * b.hw * 0.5), Y(base - b.hh * 0.6), X(tx), Y(ty)); g.stroke();
    if (b.sp === 'thorn') { g.lineWidth = Math.max(1, P * 0.06); for (let k = 1; k < 5; k++) { const v = k / 5, px = cx + (tx - cx) * v, py = base + (ty - base) * v; g.beginPath(); g.moveTo(X(px), Y(py)); g.lineTo(X(px + (k % 2 ? 0.3 : -0.3)), Y(py - 0.2)); g.stroke(); } } }
  if (bare) { if (sK > 0.3 && !dead) { g.strokeStyle = 'rgba(246,249,255,.9)'; g.lineWidth = Math.max(1, P * 0.1); for (const [tx, ty] of tips) { g.beginPath(); g.moveTo(X(tx - 0.3), Y(ty)); g.lineTo(X(tx + 0.3), Y(ty)); g.stroke(); } } return { cv, x0, y0, x1, y1 }; }
  // leafy clumps: colors by kind and season
  const AU = b.sp === 'hazel' ? ['#8a6a1a', '#b8902a', '#d8b444'] : ['#7a3a1a', '#a8542a', '#c87a3a'], SU = b.sp === 'thorn' ? ['#1f4a26', '#2f6534', '#477e46'] : b.sp === 'hazel' ? ['#3a7a2e', '#55993e', '#78b85a'] : ['#2a6a2e', '#418a3c', '#62a852'];
  const pal = sick ? ['#6e6a2a', '#8f8a3a', '#b0a84e'] : mixPal(SU, AU, aK);
  const thin = bK; // leaves thin out as autumn ends and fill in again in spring
  const cy = b.s - b.hh * 0.55, nb = Math.round(14 + b.hw * b.hh * 1.6);
  // one solid, irregular leafy mass first, so the clumps read as a single bush
  if (thin < 0.6) { g.globalAlpha = 1 - thin / 0.6; } else g.globalAlpha = 0;
  g.fillStyle = shadeCol(pal[0], 0.78); g.beginPath();
  for (let i = 0; i < 9; i++) { const a2 = i / 9 * TAU + r(700 + i), px = cx + Math.cos(a2) * b.hw * 0.55, py = cy + Math.sin(a2) * b.hh * 0.22, rr2 = (0.42 + r(720 + i) * 0.2) * Math.min(b.hw, b.hh * 0.9); g.moveTo(X(px) + rr2 * P, Y(py)); g.ellipse(X(px), Y(py), rr2 * P, rr2 * 0.8 * P, 0, 0, TAU); }
  g.moveTo(X(cx) + b.hw * 0.7 * P, Y(cy)); g.ellipse(X(cx), Y(cy + b.hh * 0.05), b.hw * 0.75 * P, b.hh * 0.42 * P, 0, 0, TAU); g.fill();
  g.globalAlpha = 1;
  for (let L = 0; L < 3; L++) { g.fillStyle = pal[L]; g.beginPath(); for (let i = 0; i < nb; i++) { const a = r(100 + i) * TAU, rr = Math.sqrt(r(200 + i)), px = cx + Math.cos(a) * rr * b.hw * 0.85, py = cy + Math.sin(a) * rr * b.hh * 0.45 - L * 0.12, s2 = (0.6 + r(300 + i) * 0.6) * (b.sp === 'thorn' ? 0.6 : 0.9) * (1 - L * 0.2);
    if (L > 0 && r(400 + i + L * 50) > 0.6 - L * 0.1) continue; if (r(450 + i) < thin) continue; leafClump(g, X(px - L * 0.1), Y(py - L * 0.08), s2 * P, b.j * 97 + i * 7 + L, b.sp === 'thorn' ? 5 : 4); } g.fill(); }
  crownVolume(g, [[X(cx), Y(cy), b.hw * 0.95 * P, b.hh * 0.55 * P]], lightCode());
  // blossoms in spring, fruit when ripe
  const fruit = (n2, col, rr, shine) => { for (let i = 0; i < n2; i++) { const a = r(500 + i) * TAU, rd = Math.sqrt(r(600 + i)), px = cx + Math.cos(a) * rd * b.hw * 0.8, py = cy + Math.sin(a) * rd * b.hh * 0.4; g.fillStyle = col; g.beginPath(); g.arc(X(px), Y(py), rr * P, 0, 7); g.fill(); if (shine) { g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.arc(X(px - rr * 0.3), Y(py - rr * 0.3), rr * 0.3 * P, 0, 7); g.fill(); } } };
  if (sea === 0 && b.grow > 0.6 && b.sp !== 'hazel') fruit(Math.round(b.hw * 6), '#fbf6ee', 0.22, false);
  if (b.grow > 0.6 && !sick) {
    if (b.sp === 'berry' && sea === 1) fruit(Math.round(b.hw * 7), '#c8323a', 0.24, true); else if (b.sp === 'berry' && sea === 2) fruit(Math.round(b.hw * 7), '#4a1830', 0.26, true);
    if (b.sp === 'hazel' && sea === 2) fruit(Math.round(b.hw * 4), '#a8743a', 0.32, true); if (b.sp === 'hazel' && sea === 0) fruit(Math.round(b.hw * 4), '#d8c06a', 0.18, false);
    if (b.sp === 'thorn' && sea === 2) fruit(Math.round(b.hw * 6), '#b8201c', 0.2, true);
  }
  return { cv, x0, y0, x1, y1 };
}

// ---------- tapping a bush ----------
function bushPick(tx, ty) {
  for (const j of bushSlots(tx, tx)) {
    const b = bushInfo(j); if (!b) continue; const st = bushSt(j); if (st && st.stage === 'gone') continue;
    if (Math.abs(tx - b.cx) <= b.hw + 0.4 && ty <= b.s + 0.3 && ty >= b.s - b.hh - 0.6) return { bush: b, x: b.cx, y: b.s - 1 };
  }
  return null;
}
function bushInspectHTML(b) {
  const SP = BUSH_SP[b.sp], st = bushSt(b.j) || { stage: 'alive', cut: [] }, cut = (st.cut || []).length, need = Math.max(2, Math.ceil(b.roots.length * 0.4));
  let h = `<h4>${SP.name}</h4>`;
  const state = st.stage === 'sick' ? 'Wilting: too many roots chewed' : st.stage === 'dead' ? 'Dead. It will rot away and grow back' : (st.grow !== undefined && st.grow < 1) ? 'Growing back (' + Math.round(st.grow * 100) + '% grown)' : 'Healthy';
  h += `<div><b>${state}</b></div>`;
  const what = { berry: 'Berries from summer into autumn: sweet food for the colony.', hazel: 'Hazelnuts in autumn: seeds the colony can store.', thorn: 'Haws (small berries) in autumn. Its thorns keep anteaters, big spiders and raider majors out.', fern: 'No food, but its fronds shade the soil. Dies back in winter.' }[b.sp];
  h += `<div>${what}</div>`;
  const food = S.ents.filter(e => e.food && !e.dead && Math.abs(e.x + 0.5 - b.cx) <= b.hw + 1 && e.y <= b.s && e.y >= b.s - b.hh - 2);
  if (SP.food) h += `<div class="row"><span>${SP.food[0].toUpperCase() + SP.food.slice(1)} now</span><b>${Math.floor(food.reduce((n, e) => n + (e.amt || 0), 0)) || 'none'}</b></div>`;
  if (b.sp !== 'fern' || season() !== 3) h += '<div>Foragers under it are hidden from birds, and the soil below stays damp.</div>';
  h += `<div class="row"><span>Roots chewed</span><b>${cut} of ${b.roots.length}${st.stage === 'alive' ? ' (wilts at ' + need + ')' : ''}</b></div>`;
  h += `<button class="link" onclick="openPedia('${b.thorny ? 'thorns' : 'shrubs'}')">Learn more</button>`;
  return h;
}

// flowers keep out of bushes and don't pile onto each other
function flowerBlocked(x) {
  for (const j of bushSlots(x, x)) { const b = bushInfo(j); if (!b) continue; const st = bushSt(j); if (st && st.stage === 'gone') continue; if (Math.abs(x + 0.5 - b.cx) <= b.hw + 0.8) return true; }
  return S.ents.some(e => e.kind === 'flower' && !e.dead && Math.abs(e.x - x) < 2);
}
// older worlds: clear flowers that grew inside bushes before this rule (only ones ants haven't found)
function bushTidyFlowers() {
  S.ents = S.ents.filter(e => !(e.kind === 'flower' && !e.found && (() => { for (const j of bushSlots(e.x, e.x)) { const b = bushInfo(j); if (b && Math.abs(e.x + 0.5 - b.cx) <= b.hw + 0.3) return true; } return false; })()));
}
