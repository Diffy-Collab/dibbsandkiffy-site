// hive.js — the hive itself: the hollow, the comb, warmth, eggs and babies, honey, the queen.
'use strict';
let S = null;                       // the whole game state; everything in it can be saved
let DAY = 240;                      // seconds in a day at 1x (challenges use shorter days)
const HC = { x: 0, y: -560 }, CR = 11, CW1 = CR * Math.sqrt(3), CH1 = CR * 1.5;
const CELLCAP = 6;
const hook = { say: null, sfx: null, fx: null, change: null, ask: null };  // the screen plugs in here
const sfx = (k, v) => hook.sfx && hook.sfx(k, v), fx = (k, x, y, o) => hook.fx && hook.fx(k, x, y, o);
function say(msg, type = 'info', o = {}) {
  if (!S) return; const L = S.log, last = L[0];
  if (last && last.m === msg) { last.n = (last.n || 1) + 1; last.t = S.t; } else { L.unshift({ m: msg, k: type, t: S.t, x: o.x, y: o.y, open: o.open, nw: 1 }); if (L.length > 80) L.pop(); }
  if (hook.say) hook.say(msg, type, o);
}
const inc = (k, n = 1) => { for (const o of [S.stats, S.today, S.seas, S.year]) o[k] = (o[k] || 0) + n; };

// ---------- calendar ----------
const dayF = () => S.t / DAY, tod = () => dayF() % 1, yday = () => Math.floor(dayF()) % YDAYS, season = () => Math.floor(yday() / SDAYS), yearN = () => Math.floor(dayF() / YDAYS) + 1;
const ydayF = () => dayF() % YDAYS;
const nightK = () => { const t = tod(); return t < 0.62 ? 1 - sstep(-0.03, 0.05, t) : t < 0.72 ? sstep(0.62, 0.72, t) : t > 0.95 ? 1 - 0.35 * sstep(0.95, 1, t) : 1; };
const isNight = () => { const t = tod(); return t > 0.68 || t < 0.01; };

// ---------- bonuses from everything at once ----------
function mod(k) {
  if (S._m && S._mt === S.modV) { if (k in S._m) return S._m[k]; } else { S._m = {}; S._mt = S.modV; }
  let v = 1; const mul = m => { if (m && typeof m[k] === 'number' && k !== 'cold') v *= m[k]; };
  mul(SPECIES.find(s => s.k === S.cfg.species).m); mul(DIFFS.find(d => d.k === S.cfg.diff).m);
  for (const t of S.traits) mul((TRAITS.find(x => x.k === t) || {}).m);
  for (const P of PERKS) if (P[0] === k && S.perks[k]) v *= 1 + (P[3] - 1) * S.perks[k];
  for (const s of HONEY_SETS) if (s[1].every(f => S.kinds[f])) mul(s[3]);
  const U = u => S.up[u], H = h => S.heir.includes(h);
  if (k === 'load' && U('mark')) v *= 1.06; if (k === 'fly' && U('wing')) v *= 1.18; if (k === 'build' && U('chain')) v *= 1.4;
  if (k === 'ripe') { if (U('fan')) v *= 1.4; if (S.works.vent) v *= 1.25; }
  if (k === 'lay') { if (U('jelly')) v *= 1.15; if (U('twin')) v *= 1.3; if (H('crown')) v *= 1.06; }
  if (k === 'warm') { if (U('snug')) v *= 1.15; if (H('quilt')) v *= 1.08; }
  if (k === 'atk' && H('drum')) v *= 1.1; if (k === 'wis' && H('book')) v *= 1.1;
  if (k === 'tidy') { if (U('tidy')) v *= 0.5; if (S.works.varnish) v *= 0.7; }
  return (S._m[k] = v);
}
const touchMods = () => { S.modV = (S.modV || 0) + 1; };
const coldLimit = () => 10 - (S.up.early ? 3 : 0) - (SPECIES.find(s => s.k === S.cfg.species).m.cold || 0) - (S.traits.includes('hardy') ? 2 : 0);
const hasSkill = k => !!(S.up[k] || SPECIES.find(s => s.k === S.cfg.species).m[k]);
function gainWis(n) { n = n * mod('wis'); S.wis += n; inc('wis', n); return Math.round(n); }

// ---------- the hollow ----------
const siteOf = () => SITES.find(s => s.k === S.cfg.site) || SITES[0];
function hollowR(a) { // how far the wall is from the middle, in direction a
  const s = siteOf(), w = 214 * s.w, h = 288 * s.h, c = Math.cos(a), n = Math.sin(a), p = 2.5;
  const r = Math.pow(Math.pow(Math.abs(c) / w, p) + Math.pow(Math.abs(n) / h, p), -1 / p);
  return r * (0.955 + 0.08 * vn2(c * 1.9 + 20, n * 1.9 + 20, S.seed + 5) + 0.022 * vn2(c * 7 + 50, n * 7 + 50, S.seed + 6));
}
const inHollow = (x, y, pad = 0) => { const dx = x - HC.x, dy = y - HC.y; return Math.hypot(dx, dy) < hollowR(Math.atan2(dy, dx)) - pad; };
function doorGeo() { const y = HC.y + 62, r = hollowR(Math.atan2(62, 200)); const ix = Math.cos(Math.atan2(62, 200)) * r - 6; return { y, ix, ox: 214 * siteOf().w + 104 }; }
let DOOR = { y: -498, ix: 190, ox: 318 };

function makeCells() {
  const s = siteOf(), out = [], map = new Map(), top = HC.y - 330 * s.h; let i = 0;
  for (let r = 0; r < 46 * s.h + 4; r++) for (let c = -14; c <= 14; c++) {
    const x = (c + (r & 1 ? 0.5 : 0)) * CW1, y = top + r * CH1; if (!inHollow(x, y, 15)) continue;
    if (x > DOOR.ix - 46 && Math.abs(y - DOOR.y) < 26) continue;          // keep the doorway clear
    out.push({ i, r, q: c, x, y, z: 0, plan: 0, b: 0, c: '', v: 0, f: -1, w: 0, p: 0, h: 0, dirty: 0, moth: 0, cap: 0, d: 0 }); map.set(r * 100 + c + 50, i++);
  }
  for (const c of out) { const o = c.r & 1 ? 1 : 0; c.nb = [[0, -1], [0, 1], [-1, o - 1], [-1, o], [1, o - 1], [1, o]].map(([dr, dq]) => map.get((c.r + dr) * 100 + c.q + dq + 50)).filter(v => v !== undefined); }
  for (const c of out) c.top = c.y < HC.y - 40 * s.h && !c.nb.some(n => out[n].r < c.r) ? 1 : 0;
  return out;
}
const cellAt = (x, y) => { let best = null, bd = CR * CR * 1.1; for (const c of S.cells) { const d = (c.x - x) ** 2 + (c.y - y) ** 2; if (d < bd) { bd = d; best = c; } } return best; };
const canBuild = c => c.top || c.nb.some(n => S.cells[n].b >= 1 && S.cells[n].r <= c.r + 1);

// ---------- marking the comb ----------
function paintCell(c, z) { // z: area number, or 0 to erase a plan
  if (!c) return false;
  if (!z) { if (c.b < 1 && c.plan) { c.plan = 0; c.z = 0; c.b = 0; S.dirtyV++; return true; } return false; }
  const Z = ZONES[z - 1]; if (S.open.indexOf(Z.k) < 0) return false;
  if (c.z === z) return false;
  if (Z.max && S.cells.reduce((n, q) => n + (q.z === z ? 1 : 0), 0) >= Z.max * (S.tier >= 8 ? 1.5 : 1)) return 'max';
  if (c.c === 'Q') return false;
  c.z = z; if (c.b < 1) c.plan = 1; S.dirtyV++; S.x.painted = 1; return true;
}
function placeQ(c, k) { // how good this cell is for that area: 0 poor, 1 good, 2 great
  const dh = dist(c.x, c.y, S.heart.x, S.heart.y), dd = dist(c.x, c.y, DOOR.ix, DOOR.y), R1 = S.warmR || 120, hh = 288 * siteOf().h, up = (HC.y - c.y) / hh;
  switch (k) {
    case 'brood': return dh < R1 * 0.72 ? 2 : dh < R1 * 1.02 ? 1 : 0;
    case 'honey': return up > 0.35 || dh > R1 * 1.0 ? 2 : dh > R1 * 0.6 ? 1 : 0;
    case 'pollen': { let near = c.nb.some(n => S.cells[n].z === ZI.brood); if (near) return 2; return S.cells.some(q => q.z === ZI.brood && dist(q.x, q.y, c.x, c.y) < 58) ? 1 : 0; }
    case 'resin': case 'dance': case 'guard': return dd < 95 ? 2 : dd < 165 ? 1 : 0;
    case 'rest': return dd > 260 ? 2 : dd > 180 ? 1 : 0;
    case 'dry': return up > 0.45 ? 2 : up > 0.2 ? 1 : 0;
    case 'heat': { const n = c.nb.filter(q => S.cells[q].z === ZI.brood).length; return n >= 3 ? 2 : n ? 1 : 0; }
    case 'drone': case 'royal': { const e = c.nb.length < 6 || c.nb.some(n => S.cells[n].b < 1); return e && up < 0.1 ? 2 : e || up < -0.35 ? 1 : 0; }
    case 'court': return dh < 70 ? 2 : dh < 130 ? 1 : 0;
    case 'cellar': return up < -0.4 ? 2 : up < -0.12 ? 1 : 0;
  } return 1;
}
const zoneQ = k => { const Z = S.zc && S.zc[k]; return Z ? Z.q : 0; };   // summed quality of finished cells
const zoneN = k => { const Z = S.zc && S.zc[k]; return Z ? Z.n : 0; };

// bees keep building on their own when the player leaves it to them
function autoPlan() {
  if (!S.auto.comb || S.cells.some(c => c.plan && c.b < 1)) return;
  const nz = { b: 0, h: 0, p: 0 }, fz = { b: 0, h: 0, p: 0 }; for (const c of S.cells) if (c.b >= 1) { const k = c.z === ZI.brood ? 'b' : c.z === ZI.honey ? 'h' : c.z === ZI.pollen ? 'p' : ''; if (k) { nz[k]++; if (!c.c) fz[k]++; } }
  const n = clamp(Math.round(S.pop / 9), 4, 14), wantH = S.T.cap < S.pop * 9 && (S.T.stock > S.T.cap * 0.62 || S.T.cap < S.pop * 2.6), wantB = fz.b < 3 + S.pop * 0.05 && nz.b < 16 + S.pop * 0.6 && S.T.stock > S.pop * 0.25, wantP = nz.p < 3 + nz.b * 0.12 || (fz.p < 1 && nz.p < 4 + nz.b * 0.24);
  const z = wantP ? ZI.pollen : wantH && (!wantB || S.T.stock > S.T.cap * 0.8 || nz.h < nz.b * 0.8) ? ZI.honey : wantB ? ZI.brood : 0; if (!z) return;
  const cand = []; for (const c of S.cells) if (c.b < 1 && canBuild(c)) { const d = dist(c.x, c.y, S.heart.x, S.heart.y); cand.push([(z === ZI.honey ? Math.abs(d - S.warmR * 0.95) * 0.7 + (c.y - HC.y) * 0.35 : d) + hash(c.i, 1, S.seed) * 10 - c.nb.reduce((q, i) => q + (S.cells[i].b >= 1 ? 1 : 0), 0) * 17 + (c.top ? 20 : 0), c]); }
  cand.sort((a, b) => a[0] - b[0]);
  for (const [, c] of cand.slice(0, z === ZI.pollen ? 3 : n)) { const d = dist(c.x, c.y, S.heart.x, S.heart.y); c.z = z === ZI.brood && d > S.warmR * 0.95 ? ZI.honey : z; c.plan = 1; } if (cand.length) S.dirtyV++;
}

// ---------- stores ----------
function tally() {
  const T = { honey: 0, nectar: 0, pollen: 0, cap: 0, pcap: 0, built: 0, egg: 0, larva: 0, pupa: 0, hungry: 0, free: 0, plan: 0, dirty: 0, moth: 0, unripe: 0, capped: 0 }, zc = {};
  for (const c of S.cells) {
    if (c.plan && c.b < 1) T.plan++;
    if (c.b < 1) continue; T.built++;
    if (c.z) { const k = ZONES[c.z - 1].k, Z = zc[k] || (zc[k] = { n: 0, q: 0 }); Z.n++; Z.q += 0.4 + placeQ(c, k) * 0.45; }
    if (c.dirty) T.dirty++; if (c.moth) T.moth++;
    if (c.c === 'h') { T.honey += c.v; if (c.cap) T.capped++; } else if (c.c === 'n') { T.nectar += c.v; T.unripe++; } else if (c.c === 'b') T.pollen += c.v;
    else if (c.c === 'e') T.egg++; else if (c.c === 'l') { T.larva++; if (c.h > 0.35) T.hungry++; } else if (c.c === 'p') T.pupa++; else if (!c.c) T.free++;
    const zk = zoneOf(c); if (zk === 'honey' || zk === 'dry' || zk === 'cellar') T.cap += CELLCAP; if (zk === 'pollen') T.pcap += CELLCAP;
  }
  T.brood = T.egg + T.larva + T.pupa; T.stock = T.honey + T.nectar; S.T = T; S.zc = zc; S.resinCap = 10 + zoneN('resin') * 6; S.waterCap = 6 + (S.works.shelf ? 12 : 0); return T;
}
function useHoney(n) { // eat open cells first, then the ones furthest along, sealed honey last
  let left = n; if (!S.T || S.T.stock <= 0) { S.lastEat = 0; return 0; }
  const L = S._eat && S._eat.length && S._eatT > S.t - 6 ? S._eat : (S._eatT = S.t, S._eat = S.cells.filter(c => (c.c === 'n' || c.c === 'h') && c.v > 0).sort((a, b) => (a.cap - b.cap) || (a.v - b.v)).map(c => c.i));
  while (left > 0 && L.length) { const c = S.cells[L[0]]; if (!c || (c.c !== 'n' && c.c !== 'h') || c.v <= 0) { L.shift(); continue; }
    const t = Math.min(left, c.v); c.v -= t; left -= t; if (c.cap) { c.cap = 0; S.dirtyV++; } if (c.v <= 0.01) { c.c = ''; c.v = 0; c.f = -1; c.mix = null; S.dirtyV++; L.shift(); } }
  const got = n - left; S.T.stock = Math.max(0, S.T.stock - got); if (left > 0) S._eat = null; return got;
}
function usePollen(n) { let left = n; for (const c of S.cells) { if (left <= 0) break; if (c.c === 'b') { const t = Math.min(left, c.v); c.v -= t; left -= t; if (c.v <= 0.01) { c.c = ''; c.v = 0; c.f = -1; S.dirtyV++; } } } return n - left; }
function nectarCell(f) { // where the next load goes: a started cell of the same flower, then an empty one
  let best = null, bs = 1e9; const hs = c => { const k = zoneOf(c); return k === 'dry' ? 0 : k === 'honey' ? 1 : 9; };
  for (const c of S.cells) { if (c.b < 1 || c.dirty || c.moth) continue; const h = hs(c); if (h === 9) continue; if (c.c === 'n' && c.v < CELLCAP - 0.3 && c.w > 0.3) { const s = h + (c.f === f ? 0 : 5) + dist(c.x, c.y, DOOR.ix, DOOR.y) / 400; if (s < bs) { bs = s; best = c; } } else if (!c.c && !(c.res > S.t)) { const s = h + 2.5 + dist(c.x, c.y, DOOR.ix, DOOR.y) / 400; if (s < bs) { bs = s; best = c; } } }
  return best;
}
function storeNectar(f, amt, c) {
  c = c && c.b >= 1 && (c.c === 'n' || !c.c) ? c : nectarCell(f); if (!c) return 0;
  const s = Math.min(amt, CELLCAP - (c.c === 'n' ? c.v : 0)); if (s <= 0) return 0;
  if (c.c !== 'n') { c.c = 'n'; c.v = 0; c.w = 1; c.mix = {}; }
  c.w = (c.w * c.v + s) / (c.v + s); c.v += s; c.mix = c.mix || {}; c.mix[f] = (c.mix[f] || 0) + s;
  c.f = +Object.entries(c.mix).sort((a, b) => b[1] - a[1])[0][0]; S.dirtyV++; return s;
}
function pollenCell() { let best = null, bs = 1e9; for (const c of S.cells) { if (c.b < 1 || c.z !== ZI.pollen || c.dirty) continue; if (c.c === 'b' && c.v < CELLCAP - 0.2 || !c.c) { const s = (c.c ? 0 : 60) + dist(c.x, c.y, S.heart.x, S.heart.y); if (s < bs) { bs = s; best = c; } } } return best; }
function ripenCell(c, dt, fan) {
  const Z = zoneOf(c), up = clamp((HC.y - c.y) / 288, -1, 1);
  c.w -= dt / DAY * (0.55 + fan * 3.4) * mod('ripe') * (Z === 'dry' ? 2 : 1) * (1 + up * 0.18) * (S.wx.k === 'rain' ? 0.8 : 1);
  if (c.w <= 0.18) { c.w = 0.18; c.c = 'h'; inc('honeyMade', c.v); S.dirtyV++;
    const tot = Object.values(c.mix || {}).reduce((a, b) => a + b, 0), top = c.f; if (top >= 0 && c.mix[top] / tot > 0.7 && c.v > 2.5) { const k = FLOWERS[top].k; if (!S.kinds[k]) { S.kinds[k] = 0.01; touchMods(); const w = gainWis(10); inc('kinds'); say(`A new honey: ${FLOWERS[top].n}! +${w} wisdom`, 'good', { open: 'shelf' }); sfx('win'); } S.kinds[k] += c.v; } else if (S.kinds) S.kinds.wild = (S.kinds.wild || 0) + c.v; }
}

// ---------- warmth ----------
function warmth() {
  const inB = S.bees.reduce((n, b) => n + (!b.out && b.k !== 'q' ? 1 : 0), 0), amb = S.temp, st = siteOf(), ins = st.ins * (S.works.curtain ? 1.1 : 1) * (S.door === 'tiny' ? 1.06 : S.door === 'wide' ? 0.94 : 1) * (1 + Math.min(0.15, S.T.honey / 2600));
  const winter = season() === 3 && S.T.brood < 4, goal = winter ? 24 : 35, capD = (9 + inB * 0.62) * ins, need = goal - amb;
  let core; if (need > 0) core = amb + Math.min(need, capD);
  else { const over = amb + 2 + inB * 0.012 - goal, wet = S.water > 0 ? 1 : 0, cool = clamp(inB * 0.02 * (S.up.fan ? 1.4 : 1) * (S.works.vent ? 1.4 : 1) * (S.door === 'tiny' ? 0.7 : 1), 0, 2.2) + wet * 3.2; core = goal + Math.max(0, over - cool); if (over > 1 && wet) S.waterUse = 1; }
  S.coreT = lerp(S.coreT, core, 0.12); S.inB = inB; S.ins = ins;
  const heatR = 1 + Math.min(0.25, zoneQ('heat') * 0.018); S.warmR = (62 + Math.sqrt(inB) * 11.5) * mod('warm') * heatR * lerp(0.85, 1.08, clamp((amb - 2) / 22, 0, 1));
  S.heatCost = need > 0 ? 0.017 * Math.min(need, capD) * Math.sqrt(inB) * (S.up.heater ? 0.5 : 1) / ins : 0; // honey a day spent on shivering
  // the warm heart follows the nursery
  let x = 0, y = 0, n = 0; for (const c of S.cells) if (c.b >= 1 && (c.c === 'e' || c.c === 'l' || c.c === 'p')) { x += c.x; y += c.y; n++; } if (n < 5) for (const c of S.cells) if (c.z === ZI.brood && c.b >= 1) { x += c.x; y += c.y; n++; }
  if (n) { S.heart.x = lerp(S.heart.x, x / n, 0.05); S.heart.y = lerp(S.heart.y, y / n, 0.05); }
}
const cellTemp = c => { const d = dist(c.x, c.y, S.heart.x, S.heart.y) / (S.warmR || 120), k = d < 0.55 ? 1 : Math.max(0, 1 - ((d - 0.55) / 0.95) ** 2 * 0.42 - Math.max(0, d - 1.5) * 0.5); return S.temp + (S.coreT - S.temp) * clamp(k, 0.12, 1); };

// ---------- babies ----------
const DUR = { e: 0.43, l: 0.86, p: 1.71 }; // 3 days : 6 days : 12 days, like the real thing
function broodTick(dt) {
  const g = dt / DAY * mod('brood') * (season() === 0 ? mod('spring') : 1);
  for (const c of S.cells) {
    if (c.b < 1) continue; const k = c.c;
    if (k === 'e' || k === 'l' || k === 'p' || k === 'Q') {
      const T = cellTemp(c), f = T > 32 ? 1 : T > 20 ? 0.35 + (T - 20) / 12 * 0.65 : 0.1; let sp = g * f * (c.d && k === 'p' ? 0.82 : 1);
      if (T < 25 || T > 38.6) { c.ch = (c.ch || 0) + dt / DAY * (T < 25 ? (25 - T) * 0.32 : (T - 38.6) * 1.1); if (c.ch > 1) { loseBrood(c, T < 25 ? 'cold' : 'heat'); continue; } } else if (c.ch) c.ch = Math.max(0, c.ch - dt / DAY * 1.5);
      if (k === 'l') { c.h += dt / DAY * 5.4; if (c.h > 1) { sp *= 0.25; if (c.h > 2.6) { loseBrood(c, 'hunger'); continue; } } }
      if (k === 'Q') { c.p += sp / 2.2; if (c.p >= 1) princessReady(c); continue; }
      c.p += sp / DUR[k];
      if (c.p >= 1) { c.p = 0; if (k === 'e') { c.c = 'l'; c.h = 0.3; } else if (k === 'l') c.c = 'p'; else { c.c = ''; c.dirty = 1; c.ch = 0; born(c); } S.dirtyV++; }
    } else if (c.moth) { c.moth += dt / DAY * 0.55 * mod('tidy'); if (c.moth > 2) { c.moth = 0; breakCell(c); const n = c.nb.map(i => S.cells[i]).filter(q => q.b >= 1 && !q.moth); if (n.length) pick(n).moth = 1; S.dirtyV++; } }
  }
}
function loseBrood(c, why) { c.c = ''; c.p = 0; c.h = 0; c.ch = 0; c.dirty = 1; c.d = 0; S.dirtyV++; inc('lostBrood'); if (S.lostAt === undefined || S.t - S.lostAt > DAY * 0.4) { S.lostAt = S.t; say(why === 'cold' ? 'Babies at the edge of the nest got too cold' : why === 'heat' ? 'It is too hot for the babies. Fetch water' : 'Babies are going hungry. They need pollen and nurses', 'bad', { x: c.x, y: c.y }); } }
function breakCell(c) { if (c.v && (c.c === 'n' || c.c === 'h')) fx('drip', c.x, c.y, { c: honeyCol(c.f) }); c.b = 0; c.plan = c.z ? 1 : 0; c.c = ''; c.v = 0; c.f = -1; c.p = 0; c.h = 0; c.dirty = 0; c.moth = 0; c.cap = 0; c.d = 0; c.mix = null; c.ch = 0; S.dirtyV++; fx('wax', c.x, c.y); }
const honeyCol = f => f >= 0 && FLOWERS[f] ? FLOWERS[f].col : '#e6a92f';
function born(c) {
  const drone = c.d; c.d = 0; if (S.bees.length >= 330) return; const weak = S.mite > 35 && R() < (S.mite - 30) / 130;
  const b = addBee(drone ? 'd' : 'w', 0, c.x, c.y); if (weak) { b.life *= 0.65; b.weak = 1; } if (!drone) { inc('born'); if (yday() >= 13 && yday() < 22) b.wb = 1; } fx('pop', c.x, c.y); sfx('pop', 0.5);
}

// ---------- the queen ----------
const LAYC = [0.75, 0.95, 1.1, 1.25, 1.35, 1.4, 1.3, 1.25, 1.25, 1.2, 1.12, 1.05, 0.95, 0.85, 0.65, 0.5, 0.3, 0.12, 0, 0, 0, 0, 0.2, 0.45];
const queen = () => S.bees.find(b => b.k === 'q');
function layRate() { // eggs a day
  const y = ydayF(), i = Math.floor(y), k = lerp(LAYC[i], LAYC[(i + 1) % 24], y - i), q = queen(); if (!q) return 0;
  const per = S.T.stock / Math.max(1, S.pop), food = per > 0.6 ? 1 : 0.3 + per * 1.15, pol = S.T.pollen > 2 ? 1 : 0.45, old = q.age > 52 ? clamp(1 - (q.age - 52) / 40, 0.35, 1) : 1;
  return 13 * k * mod('lay') * (S.feastT > S.t ? 1.3 : 1) * food * pol * old * (1 + Math.min(0.15, zoneQ('court') * 0.02)) * (0.9 + S.mood / 500);
}
function layCell(q) { let best = null, bs = 1e9; const dr = zoneN('drone') && S.T.stock > 20 && [0, 1].includes(season()) && R() < 0.14;
  for (const c of S.cells) { if (c.b < 1 || c.c || c.dirty || c.moth || c.res > S.t) continue; const k = zoneOf(c); if (k !== (dr ? 'drone' : 'brood')) continue; const T = cellTemp(c); if (T < 27) continue; const s = dist(c.x, c.y, S.heart.x, S.heart.y) * 0.8 + dist(c.x, c.y, q.x, q.y) * 0.6 + hash(c.i, S.day | 0, 3) * 18; if (s < bs) { bs = s; best = c; } } if (best && dr) best.wantD = 1; return best; }
function raisePrincess() { // needs a finished princess cell and royal jelly
  if (S.princess) return 'You already have a princess waiting'; if (S.cells.some(c => c.c === 'Q')) return 'A princess is already on the way';
  const c = S.cells.filter(c => c.b >= 1 && zoneOf(c) === 'royal' && !c.c).sort((a, b) => placeQ(b, 'royal') - placeQ(a, 'royal'))[0]; if (!c) return 'Build a princess cell first';
  if (S.T.pollen < 6 || S.T.stock < 12) return 'Royal jelly takes 6 pollen and 12 honey'; if (season() === 3) return 'Wait for spring';
  usePollen(6); useHoney(12); c.c = 'Q'; c.p = 0; c.dirty = 0; S.dirtyV++; say('Nurses fill a tall cell with royal jelly', 'good', { x: c.x, y: c.y }); return '';
}
function princessReady(c) {
  c.c = ''; c.p = 0; c.dirty = 1; S.dirtyV++; const pool = TRAITS.map(t => t.k), n = 1 + (S.bees.some(b => b.k === 'd') && R() < 0.75 ? 1 : 0), tr = []; while (tr.length < n) { const t = pick(pool); if (!tr.includes(t)) tr.push(t); }
  S.princess = { tr, t: S.t }; inc('princess'); say('Toot toot! A princess is ready', 'good', { open: 'queen', x: c.x, y: c.y }); sfx('win');
}
function crownPrincess() { if (!S.princess) return; const q = queen(); if (q) killBee(q, 'left', 1); const b = addBee('q', 0, S.heart.x, S.heart.y); b.name = pick(QNAMES); S.traits = S.princess.tr.slice(0, 2); S.princess = null; S.emerg = 0; touchMods(); say(`Long live Queen ${b.name}!`, 'good', { open: 'queen' }); }
const QNAMES = ['Marigold', 'Clementine', 'Juniper', 'Beatrix', 'Saffron', 'Hazel', 'Ottilie', 'Tansy', 'Honora', 'Willa', 'Dahlia', 'Primrose', 'Maple', 'Wren', 'Fern', 'Opal'];
const BNAMES = ['Dot', 'Pip', 'Bizzy', 'Nell', 'Fizz', 'Olive', 'Tilda', 'Mabel', 'Junie', 'Poppy', 'Zuzu', 'Hattie', 'Birdie', 'Clover', 'Minnow', 'Peaches', 'Socks', 'Button', 'Waffle', 'Ginger', 'Sunny', 'Bean', 'Twig', 'Mops', 'Tuppence', 'Biscuit', 'Luna', 'Momo', 'Figgy', 'Dilly'];
function noQueen(dt) { // a hive that loses its queen can raise a new one from a young larva
  if (queen()) return; if (S.princess) { crownPrincess(); return; }
  if (!S.emerg) { const c = S.cells.find(c => c.c === 'e' || (c.c === 'l' && c.p < 0.5)); if (!c) { if (S.T.brood < 1) S.over = 'queen'; return; } S.emerg = 0.01; c.c = 'Q'; c.p = 0.15; S.dirtyV++; say('The queen is gone! Nurses are raising a new one from a larva', 'bad', { x: c.x, y: c.y }); }
  if (S.emerg && !S.cells.some(c => c.c === 'Q')) S.emerg = 0;
}
function sealJar(k) { // set aside 20 honey of one kind for the shelf
  const cs = S.cells.filter(c => c.c === 'h' && (k === 'wild' ? true : c.f === FI[k])), sum = cs.reduce((a, c) => a + c.v, 0); if (sum < 20) return 'Needs 20 honey of this kind';
  let left = 20; for (const c of cs) { const t = Math.min(left, c.v); c.v -= t; left -= t; c.cap = 0; if (c.v <= 0.01) { c.c = ''; c.v = 0; c.f = -1; c.mix = null; } if (left <= 0) break; }
  S.jars[k] = (S.jars[k] || 0) + 1; inc('jars'); const w = gainWis(S.jars[k] === 1 ? 18 : 9); S.mood = Math.min(100, S.mood + 4); S.dirtyV++; say(`One jar of ${k === 'wild' ? 'wildflower' : FLOWERS[FI[k]].n.toLowerCase()} honey on the shelf. +${w} wisdom`, 'good'); sfx('win'); return '';
}
