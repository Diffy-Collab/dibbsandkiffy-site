// Trees whose roots get chewed through. Cut a quarter of a tree's root circles and next spring it comes back sick
// (thin yellow leaves). Leave it alone through the summer and it can heal; otherwise it dies the spring after:
// a gray standing snag that sheds its branches, then falls in a storm into a rotting log that ants can tunnel into.
// Grubs live in the wood, mushrooms grow on it (some glow at night), flowers fill the sunny gap and a sapling grows.
'use strict';
const ROOT_DOOM = 0.25, LOG_YEARS = 2;

// tiles inside fallen logs: tunnels dug there show a wooden back wall instead of sky
const LOGIN = new Set(); let LOGBOX = null;
function rebuildLogIn() {
  LOGIN.clear(); LOGBOX = null; if (!S || !S.trees) return;
  for (const g in S.trees) { const st = S.trees[g], L = st.log; if (!L || st.stage !== 'log') continue;
    for (let i = L.done; i < L.tiles.length; i++) { const [x, y] = L.tiles[i]; LOGIN.add(K(x, y)); }
    const b = [L.x0, Math.floor(L.axis - L.r0 - 1), L.x1 + 1, Math.ceil(L.axis + L.r0 + 1)];
    LOGBOX = LOGBOX ? [Math.min(LOGBOX[0], b[0]), Math.min(LOGBOX[1], b[1]), Math.max(LOGBOX[2], b[2]), Math.max(LOGBOX[3], b[3])] : b; }
  if (!LOGIN.size) LOGBOX = null;
}
function treeSt(g) { return S && S.trees ? S.trees[g] : null; }
function treeNear(x) { for (const g of treeSlots(x, x)) { const t = treeInfo(g); if (t && Math.abs(x + 0.5 - t.cx) < t.rx * 1.6 + 6) return t; } return null; }
function treeStage(t) { const st = treeSt(t.g); return st ? st.stage : 'alive'; }

// which tree, and which of its root circles, a root tile belongs to
function rootOwner(x, y) {
  const px = x + 0.5, py = y + 0.5;
  for (const g of treeSlots(x, x)) {
    const t = treeInfo(g); if (!t) continue;
    for (let i = 0; i < t.roots.length; i++) { const c = t.roots[i], dx = px - c.x, dy = py - c.y, rr = c.r + 0.3; if (dx * dx + dy * dy < rr * rr) return { t, ci: i }; }
  }
  return null;
}
function rootCut(x, y) {
  const o = rootOwner(x, y); if (!o || o.t.sp === 'redwood') return; // nothing an ant does can kill a redwood
  const t = o.t; S.trees ||= {};
  const st = S.trees[t.g] ||= { stage: 'alive', cut: [] };
  st.lastChew = S.t;
  if (!st.cut.includes(o.ci)) st.cut.push(o.ci);
  const frac = st.cut.length / Math.max(1, t.roots.length);
  if (st.stage === 'alive' && !st.doom && frac >= ROOT_DOOM) {
    st.doom = S.day + 1;
    toast('Your rock-chewers have cut through a quarter of this tree\'s roots. It will be sick next spring and may die.', 'bad', undefined, { x: t.tx, y: t.s - 3 });
    unlock('treeroots');
  } else if (st.stage === 'alive' && !st.doom && frac >= ROOT_DOOM * 0.6 && !st.warned) {
    st.warned = 1; toast('Careful: chewing more of this tree\'s roots could kill it.', 'bad', undefined, { x: t.tx, y: t.s - 3 });
  }
}

// once a second
function deadwoodTick() {
  if (!S.trees) return;
  for (const g in S.trees) {
    const st = S.trees[g], t = treeInfo(+g); if (!t) continue;
    if (st.stage === 'snag') {
      const age = S.day - st.t0;
      if ((age >= 16 && S.rain && !S.rain.snow) || age >= 30) startFall(t, st);
    } else if (st.stage === 'falling') {
      st.ft = (st.ft || 0) + 1;
      if (st.ft >= 2) layLog(t, st);
    }
  }
}

// once a game day
function deadwoodDay() {
  S.trees ||= {};
  const spring = S.day % 24 === 0;
  if (spring && S.day > 0 && S.home) treeYear();
  for (const g in S.trees) { const st = S.trees[g]; if (st.stage === 'alive' || st.stage === 'sick') growTree(g, st); if (st.next) growTree(g, st, 'next'); }
  for (const g in S.trees) {
    const st = S.trees[g], t = treeInfo(+g); if (!t) continue;
    const frac = st.cut.length / Math.max(1, t.roots.length), at = { x: t.tx, y: t.s - 3 };
    if (st.stage === 'alive' && st.doom && spring && S.day >= st.doom) {
      st.stage = 'sick'; st.t0 = S.day; st.lastHeal = S.day;
      toast('A tree with chewed roots is sick: thin, yellow leaves. Leave its roots alone this summer and it may recover.', 'bad', undefined, at);
    } else if (st.stage === 'sick') {
      // roots regrow a little through the summer if nobody chews them
      if (season() === 1 && S.t - (st.lastChew || 0) > 6 * DAY && S.day - st.lastHeal >= 6 && st.cut.length) { st.cut.pop(); st.lastHeal = S.day; }
      if (spring && S.day > st.t0) {
        if (st.natural ? R() < 0.65 : frac >= ROOT_DOOM) { st.stage = 'snag'; st.t0 = S.day; retile(t); toast('The sick tree has died. It will stand for a while, then fall.', 'bad', undefined, at); unlock('snag'); }
        else { st.stage = 'alive'; st.doom = null; st.warned = 0; st.natural = false; toast('The sick tree has recovered!', 'good', undefined, at); }
      }
    } else if (st.stage === 'log') {
      if (fallDay(st)) st.rot = Math.min(1, (st.rot || 0) + 1 / (24 * LOG_YEARS) * (0.8 + 0.5 * (S.rain ? 1 : 0)));
      rotLog(st);
      if (st.rot >= 1) { st.stage = 'gone'; retile(t); toast('The old log has rotted away into rich new soil.', 'good', undefined, { x: Math.round((st.log.x0 + st.log.x1) / 2), y: st.log.axis }); unlock('lightgap'); }
    }
    // the young tree that grew up beside the old one takes its place once the log has gone
    if (st.stage === 'gone' && st.next && S.trees[g] === st) { const nx = st.next; S.trees[g] = { stage: 'alive', gen: nx.gen, tx: nx.tx, grow: nx.grow < 0.999 ? nx.grow : undefined, born: S.day, cut: [] }; retile(t, treeInfo(+g)); continue; }
    // a sunny gap where the canopy was: flowers spring up
    if ((st.stage === 'snag' || st.stage === 'log' || st.stage === 'gone') && season() < 3 && saplingGrow(st) < 0.6) gapFlowers(t);
  }
}
function gapFlowers(t) {
  const x0 = Math.round(t.cx - t.rx), x1 = Math.round(t.cx + t.rx);
  const n = S.ents.filter(e => e.kind === 'flower' && e.x >= x0 && e.x <= x1).length;
  if (n >= 6 || R() > 0.6) return;
  for (let tries = 0; tries < 8; tries++) {
    const x = x0 + Math.floor(R() * (x1 - x0)), y = surf(x) - 1;
    if (Math.abs(x + 0.5 - t.cx) < t.w + 2 || getT(x, y) !== T.AIR || !SOLID[getT(x, y + 1)]) continue;
    if (S.ents.some(e => e.kind === 'flower' && Math.abs(e.x - x) < 3)) continue;
    mkFood('flower', x, y); return;
  }
}

// tiles of loaded chunks follow the tree's new shape: every tile the player hasn't changed is regenerated
function treeBox(t) { return [Math.floor(Math.min(t.cx - t.rx * 1.5 - 7, t.cx - t.w - 40)), Math.floor(t.s - t.H - t.ry * 1.8 - 2), Math.ceil(Math.max(t.cx + t.rx * 1.5 + 7, t.cx + t.w + 40)), t.s + 25]; }
function retile(t, t2) {
  let [x0, y0, x1, y1] = treeBox(t); if (t2) { const b = treeBox(t2); x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[2]); y1 = Math.max(y1, b[3]); }
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const cx = Math.floor(x / CH), cy = Math.floor(y / CH), c = W.chunks.get(ckey(cx, cy)); if (!c) continue;
    const k = K(x, y); if (W.mods.has(k)) continue;
    const i = (y - cy * CH) * CH + (x - cx * CH), v = c.t[i];
    if (v === T.WATER || v === T.BED || v === T.ROCK) continue;
    const nv = gen(x, y); if (nv !== v && nv !== T.WATER) { c.t[i] = nv; markTile(x, y); }
  }
}
// trees grow quietly in spring and summer: about 4 years from seedling to giant
const GROW_DAYS = 48;
function growTree(g, st, key) {
  const o = key === 'next' ? st.next : st; if (!o || o.grow === undefined || o.grow >= 1) return;
  const sea = season(); if (sea > 1) return;
  const before = Math.round(o.grow * 40), tOld = key === 'next' ? null : treeInfo(+g);
  o.grow = Math.min(1, o.grow + 1 / GROW_DAYS);
  if (Math.round(o.grow * 40) !== before && key !== 'next') { const tNew = treeInfo(+g); retile(tOld, tNew); }
  if (o.grow >= 1 && key !== 'next') delete o.grow;
}
function nextTree(g, st) { if (!st || !st.next) return null; const b = treeBase(+g, st.next.gen, st.next.tx); if (!b) return null; const t = st.next.grow >= 0.999 ? b : scaleTree(b, st.next.grow); return Object.assign(Object.create(t), { isNext: true }); }
// room for a trunk: a seedling never comes up against another tree, standing or still a seedling itself
function trunkRoom(g, tx, w) { for (const o of treeSlots(tx - 30, tx + 30)) { if (o === +g) continue; const st = S.trees[o], b = st && st.stage === 'gone' && !st.next ? null : st && (st.stage === 'gone' || st.stage === 'log') && st.next ? treeBase(o, st.next.gen, st.next.tx) : treeBase(o, st && st.gen || 0, st && st.tx); if (b && Math.abs(b.cx - tx - 0.5) < b.w + w + (b.flare + 1) * 0.5 + 4) return false; } return true; }
function seedSpot(g, gen, cx, reach) { for (let i = 0; i < 24; i++) { const tx = Math.round(cx + (R() - 0.5) * 2 * reach), b = treeBase(+g, gen, tx); if (b && trunkRoom(g, tx, b.w)) return tx; } return null; }
// saves from before this rule can hold trees grown into each other: the younger one moves over to the nearest open ground, or is cleared away
function treesApart() { const X = x50(); if (X.trApart || !S.trees || !S.home) return; X.trApart = 1; for (const g in S.trees) { const st = S.trees[g]; for (const o of [st, st.next]) { if (!o || !(o.gen > 0) || o === st && !['alive', 'sick', 'snag'].includes(st.stage)) continue; const b = treeBase(+g, o.gen, o.tx); if (!b || trunkRoom(g, o.tx, b.w)) continue;
  const old = o === st ? treeInfo(+g) : null; let to = null; for (let d = 1; d <= 26 && to === null; d++) for (const s of [-1, 1]) { const tx = o.tx + s * d, q = treeBase(+g, o.gen, tx); if (q && trunkRoom(g, tx, q.w) && !(S.home && Math.abs(tx - S.home.x) < 14)) { to = tx; break; } }
  if (to !== null) { o.tx = to; if (old) retile(old, treeInfo(+g)); } else if (o === st) { st.stage = 'gone'; st.next = null; if (old) retile(old); } else st.next = null; } } }
function sproutAt(g) { // a sapling in an empty spot
  const fr = g % 1, tx = fr === 0.5 ? Math.floor(g) * TG + 30 + Math.floor(R() * 12) : fr === 0.25 ? Math.floor(g) * TG + 24 + Math.floor(R() * 6) : fr === 0.75 ? Math.floor(g) * TG + 40 + Math.floor(R() * 6) : g * TG + 9 + Math.floor(R() * 26), b = treeBase(g, 1, tx); if (!b || !trunkRoom(g, tx, b.w)) return false;
  S.trees[g] = { stage: 'alive', gen: 1, tx, grow: 0.02, born: S.day, cut: [] }; retile(treeInfo(g)); return true;
}
function treeYear() { // each spring, very rarely: an old tree begins to fail, or a sapling sprouts somewhere open
  const hx = S.home.x;
  for (const g of treeSlots(hx - 400, hx + 400)) {
    const st = S.trees[g], t = treeInfo(g);
    if (t && t.sp === 'redwood') continue;
    if (t && (!st || (st.stage === 'alive' && st.grow === undefined && !st.doom)) && R() < 0.012) {
      S.trees[g] = { ...(st || { cut: [] }), stage: 'sick', natural: true, t0: S.day, lastHeal: S.day, cut: (st && st.cut) || [] };
      toast('A very old tree is failing: its leaves came in thin and yellow. Old trees die slowly.', 'bad', undefined, { x: t.tx, y: t.s - 3 });
    } else if (!t && !st && R() < 0.05) sproutAt(g);
    else if (st && st.stage === 'gone' && !st.next && R() < 0.3) { const tx = seedSpot(g, (st.gen || 0) + 1, t.cx, 10); if (tx !== null) st.next = { gen: (st.gen || 0) + 1, tx, grow: 0.02 }; }
  }
}
function startFall(t, st) {
  st.stage = 'falling'; st.ft = 0;
  // fall toward the side with the most open ground, away from neighboring trunks
  const room = d => { let best = 999; for (const g of treeSlots(t.cx - 140, t.cx + 140)) { if (g === t.g) continue; const o = treeInfo(g); if (!o || treeStage(o) === 'log' || treeStage(o) === 'gone') continue; const dx = (o.cx - t.cx) * d; if (dx > 0) best = Math.min(best, dx - o.w - 2); } return best; };
  if (!st.dir) { const l = room(-1), r = room(1); st.dir = l === r ? (hash(t.g, 77, W.seed) < 0.5 ? -1 : 1) : (r > l ? 1 : -1); st.room = Math.max(l, r); }
  S.fall = { g: t.g, t0: S.t, dir: st.dir };
}
// the trunk comes down: a long log of soft rotting wood lies on the ground
function layLog(t, st) {
  const dir = st.dir, r0 = Math.max(3, trunkHalf(t, 3) * 0.72), L = Math.max(10, Math.min(Math.round(t.fork * 0.85), Math.round(st.room || 999))), r1 = r0 * 0.78;
  const xs = Math.round(t.cx - dir * (t.w * 0.4)), xe = Math.round(t.cx + dir * L);
  const x0 = Math.min(xs, xe), x1 = Math.max(xs, xe);
  // a gentle taper, with rounded ends like a real log seen from the side
  const rad = x => { const u = Math.abs(x + 0.5 - xs) / Math.max(1, L), r = r0 + (r1 - r0) * Math.min(1, u), de = Math.min(x + 0.5 - x0, x1 + 1 - (x + 0.5));
    return de >= r ? r : r * Math.sqrt(Math.max(0, 1 - Math.pow((r - de) / r, 2))); };
  let axis = 1e9; for (let x = x0 + 2; x <= x1 - 2; x++) axis = Math.min(axis, surf(x) - (r0 + (r1 - r0) * Math.min(1, Math.abs(x + 0.5 - xs) / L)) + 0.35);
  st.stage = 'log'; st.rot = 0; st.fd = 0; retile(t);
  const tiles = [];
  for (let x = x0; x <= x1; x++) { const r = rad(x); for (let y = Math.floor(axis - r); y <= Math.ceil(axis + r); y++) {
    if (Math.abs(y + 0.5 - axis) > r) continue;
    const tt = getT(x, y); if (tt !== T.AIR && tt !== T.LEAF && tt !== T.WOOD && tt !== T.WATER) continue;
    setT(x, y, T.RWOOD); W.M && W.M.delete(K(x, y)); tiles.push([x, y]);
  } }
  // rot eats the log from the top down (with a little randomness); the last of it becomes soil
  tiles.sort((a, b) => (a[1] + hash(a[0], a[1], 91) * 2.5) - (b[1] + hash(b[0], b[1], 91) * 2.5));
  st.log = { x0, x1, axis, r0, r1, xs, dir, n: tiles.length, done: 0, tiles };
  // anything caught under it climbs out on top
  const bump = o => { let x = Math.round(o.px ?? o.x), y = Math.round(o.py ?? o.y); if (getT(x, y) !== T.RWOOD) return; while (getT(x, y) === T.RWOOD) y--; o.x = x; o.y = y; o.px = x; o.py = y; o.path = null; };
  for (const a of S.ants) bump(a); for (const e of S.ents) bump(e);
  { const gen = (st.gen || 0) + 1, tx = seedSpot(t.g, gen, t.cx - dir * (t.w + 8), 8); if (tx !== null) st.next = { gen, tx, grow: 0.02 }; } // a seedling in the sunny gap
  emitCrumbs && (() => { for (let i = 0; i < 30; i++) { const x = x0 + Math.floor(R() * (x1 - x0 + 1)); emitCrumbs(x, Math.round(axis + rad(x)) - 1, 2, pick(['#8a6a48', '#b59a74', '#6b4e32'])); } })();
  rebuildLogIn(); S.shake = 0.6;
  toast('Crash! The dead tree fell in the storm. Ants can tunnel into the soft rotting log.', 'bad', undefined, { x: Math.round((x0 + x1) / 2), y: Math.round(axis) });
  unlock('deadlog');
  S.fall = null;
}
function rotLog(st) {
  const L = st.log; if (!L) return;
  const want = Math.floor(L.n * Math.pow(st.rot, 1.15));
  while (L.done < want && L.done < L.tiles.length) {
    const [x, y] = L.tiles[L.done++]; if (getT(x, y) !== T.RWOOD) continue;
    setT(x, y, SOLID[getT(x, y + 1)] && st.rot > 0.75 ? T.DIRT : T.AIR);
  }
  if (st.rot >= 1) for (const [x, y] of L.tiles) if (getT(x, y) === T.RWOOD) setT(x, y, SOLID[getT(x, y + 1)] ? T.DIRT : T.AIR);
  rebuildLogIn();
}
// grubs live in the rotting wood
function rwoodDug(x, y) {
  if (R() < 0.12) { mkFood('grub', x, y, { found: true }); if (!S.grubTip) { S.grubTip = 1; toast('Diggers found a fat beetle grub in the rotting log!', 'good', undefined, { x, y }); } }
}
function saplingGrow(st) { return st && st.next ? st.next.grow : 0; }

// ---------- drawing ----------
// mushroom spots along the top of a log, more as it rots
function logShrooms(st) {
  const L = st.log; if (!L) return [];
  const n = Math.floor((3 + st.rot * 22) * sstep(0.35, 1, fallP(st))), out = [];
  for (let i = 0; i < n; i++) {
    const x = L.x0 + Math.floor(hash(i, 1, 930 + st.log.x0) * (L.x1 - L.x0 + 1)); let y = Math.floor(L.axis - L.r0 - 2);
    while (y < L.axis + L.r0 + 2 && getT(x, y) === T.AIR) y++;
    if (getT(x, y) !== T.RWOOD && getT(x, y) !== T.DIRT) continue;
    out.push([x + hash(i, 2, 930) * 0.8 + 0.1, y, hash(i, 3, 930), i]);
  }
  return out;
}
function drawShroom(x, y, kind, z, s) {
  // 8 kinds: brown caps, tan caps, pale bonnet clusters, red caps with white spots, tall ink caps, puffballs, orange coral, tiny white pins
  const k = Math.floor(kind * 8), h = z * s * (0.5 + (kind * 8 % 1) * 0.6), w = z * s * (0.35 + (kind * 13 % 1) * 0.3);
  const cap = (col, rx, ry, top) => { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y - top, rx, ry, 0, Math.PI, 0); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.beginPath(); ctx.ellipse(x - rx * 0.3, y - top - ry * 0.5, rx * 0.3, ry * 0.18, -0.4, 0, 7); ctx.fill(); };
  const stem = (hh, ww) => { ctx.fillStyle = '#f2ead8'; ctx.beginPath(); ctx.moveTo(x - ww, y); ctx.lineTo(x - ww * 0.7, y - hh); ctx.lineTo(x + ww * 0.7, y - hh); ctx.lineTo(x + ww, y); ctx.fill(); };
  if (k === 0 || k === 1) { stem(h, w * 0.14); cap(k ? '#c98a3a' : '#9a5a2e', w * 0.6, w * 0.45, h); }
  else if (k === 2) { for (let j = -1; j <= 1; j++) { const xx = x + j * w * 0.7, hh = h * (j ? 0.7 : 1); ctx.fillStyle = '#efe6d4'; ctx.fillRect(xx - w * 0.06, y - hh, w * 0.12, hh); ctx.fillStyle = '#cdb99a'; ctx.beginPath(); ctx.ellipse(xx, y - hh, w * 0.32, w * 0.22, 0, Math.PI, 0); ctx.fill(); } }
  else if (k === 3) { stem(h, w * 0.16); cap('#d8432e', w * 0.65, w * 0.5, h); ctx.fillStyle = '#fff6ea'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(x + (i - 1.5) * w * 0.3, y - h - w * 0.18 - (i % 2) * w * 0.12, w * 0.07, 0, 7); ctx.fill(); } }
  else if (k === 4) { stem(h * 1.3, w * 0.1); ctx.fillStyle = '#e8e2d8'; ctx.beginPath(); ctx.ellipse(x, y - h * 1.3, w * 0.3, w * 0.55, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#4a4440'; ctx.fillRect(x - w * 0.3, y - h * 1.3 + w * 0.3, w * 0.6, w * 0.12); }
  else if (k === 5) { ctx.fillStyle = '#f4efe4'; ctx.beginPath(); ctx.arc(x, y - w * 0.4, w * 0.45, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(160,140,110,.35)'; ctx.beginPath(); ctx.arc(x + w * 0.12, y - w * 0.25, w * 0.32, 0, 7); ctx.fill(); }
  else if (k === 6) { ctx.strokeStyle = '#f08a3a'; ctx.lineWidth = Math.max(1, w * 0.16); ctx.lineCap = 'round'; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + i * w * 0.2, y - h * (0.7 + Math.abs(i) * -0.1)); ctx.lineTo(x + i * w * 0.32, y - h * (0.95 - Math.abs(i) * 0.1)); ctx.stroke(); } }
  else { for (let j = 0; j < 4; j++) { const xx = x + (j - 1.5) * w * 0.35, hh = h * (0.4 + (j % 2) * 0.25); ctx.fillStyle = '#fbf8f2'; ctx.fillRect(xx - 0.5, y - hh, 1, hh); ctx.beginPath(); ctx.arc(xx, y - hh, w * 0.09, 0, 7); ctx.fill(); } }
}
function drawDeadwood(tx0, tx1) {
  if (!S.trees) return;
  const z = cam.z;
  for (const g in S.trees) {
    const st = S.trees[g], t = treeInfo(+g); if (!t) continue;
    if (t.cx + t.rx * 2 + 60 < tx0 || t.cx - t.rx * 2 - 60 > tx1) continue;
    if (st.log && st.stage === 'log') drawFallen(t, st);
    if (st.log && st.stage !== 'gone' && z >= 6) for (const [x, y, kd] of logShrooms(st)) drawShroom(wsx(x), wsy(y), kd, z, 0.55);
  }
}
// glowing mushrooms (foxfire) on rotting logs at night: light spots for the light map
function shroomLights(tx0, tx1) {
  const out = []; if (!S.trees || nightDark() < 0.15) return out;
  for (const g in S.trees) { const st = S.trees[g]; if (!st.log || st.stage !== 'log' || st.log.x1 < tx0 - 5 || st.log.x0 > tx1 + 5) continue;
    for (const [x, y, kd] of logShrooms(st)) if (Math.floor(kd * 8) === 2 || Math.floor(kd * 8) === 7) out.push([x, y - 0.4]); }
  return out;
}
// the falling snag, drawn rotating about its base
function drawFall(t, sp, z) {
  const f = S.fall, k = clamp((S.t - f.t0) / 2, 0, 1), ang = f.dir * Math.PI / 2 * k * k;
  const bx = wsx(t.cx), by = wsy(t.s);
  ctx.save(); ctx.translate(bx, by); ctx.rotate(ang);
  ctx.drawImage(sp.cv, wsx(sp.x0) - bx, wsy(sp.y0) - by, (sp.x1 - sp.x0) * z, (sp.y1 - sp.y0) * z);
  ctx.restore();
}
