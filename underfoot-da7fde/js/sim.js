// sim.js — colony state, ants, brood, items, rooms, time and weather
'use strict';
let DAY = 240;                      // real seconds per in-game day at 1x: 4 minutes, so a season is 24 and a year 96
const BIO = 150;                    // the pace of living things (hunger, eggs, brood, food growing, how long rain falls). Slower days don't slow the ants.
// S.cal marks where an older colony, saved when days were 150 seconds, moved to the slower calendar: it keeps its date.
function dayOf(t) { const c = S.cal; return !c ? t / DAY : t < c[0] ? t / 150 : c[1] + (t - c[0]) / DAY; }
function dayT(d) { const c = S.cal; return !c ? d * DAY : d < c[1] ? d * 150 : c[0] + (d - c[1]) * DAY; }
const ageDays = a => a.caste === 'queen' ? a.age : a.age * BIO / DAY; // ants age at the pace of living things; shown in calendar days
const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
const ROOMS = {
  queen:   { name: 'Royal chamber', col: '#c99bff', cap: 3, holds: 'spef', tip: 'The queen lives and lays eggs here. Nurses bring her food.' },
  nursery: { name: 'Nursery', col: '#ffb3d1', cap: 0, holds: '', brood: 2, tip: 'Brood grows 40% faster here. Keep it near the queen and the larder.' },
  store:   { name: 'Larder', col: '#ffd166', cap: 8, holds: 'spef', tip: 'Stores sugar, meat, seeds and fungus. Meat slowly spoils.' },
  midden:  { name: 'Midden', col: '#9c8f73', cap: 6, holds: 'wc', tip: 'Trash and the dead go here. Keeps the colony healthy.' },
  spoil:   { name: 'Spoil heap', col: '#b07a4a', cap: 5, holds: 'd', tip: 'Diggers drop soil here instead of hauling it to the surface. Saves long trips.' },
  garden:  { name: 'Fungus garden', col: '#e9f5db', cap: 3, holds: 'lf', tip: 'Leafcutters only: leaves grow into fungus food that never spoils.' },
  glow:    { name: 'Glow garden', col: '#7dffd6', cap: 3, holds: 'f', tip: 'Glowing fungus grows food here by itself, faster in damp soil. It never spoils.' },
  honey:   { name: 'Honeypot vault', col: '#ffb74d', cap: 16, holds: 's', tip: 'Living storage ants hang from the ceiling, swollen with sugar. Holds twice as much sugar as a larder.' },
  granary: { name: 'Granary', col: '#d7b98a', cap: 16, holds: 'e', tip: 'A dry seed store. Holds twice as much as a larder, and seeds never spoil.' },
  sun:     { name: 'Sun chamber', col: '#ffe082', cap: 0, holds: '', brood: 2, tip: 'Brood grows 70% faster here in the daytime. Build it near the surface (within 6 steps).' },
  eggs:    { name: 'Egg room', col: '#fff3c4', cap: 0, holds: '', brood: 3, tip: 'Eggs hatch 70% faster here. Nurses sort the brood for you.' },
  pupae:   { name: 'Pupa room', col: '#e8d3b0', cap: 0, holds: '', brood: 3, tip: 'Cocoons hatch 70% faster here. Nurses sort the brood for you.' },
  winterhall: { name: 'Winter hall', col: '#9ecbff', cap: 0, holds: '', tip: 'In winter, resting ants gather here and get hungry half as fast. Deep is best.' },
  barn:    { name: 'Aphid barn', col: '#b5e48c', cap: 3, holds: 's', tip: 'Kept aphids make honeydew (sugar) here by themselves. Your ants must have found aphids first.' },
  rest:    { name: 'Rest hall', col: '#c5b3e6', cap: 0, holds: '', tip: 'Hurt workers come here to rest and heal three times faster.' },
  court:   { name: 'Royal court', col: '#f8bbd0', cap: 0, holds: '', tip: 'Winged young queens wait here until you send them off. They stay fed longer and out of the way.' },
  barracks:{ name: 'Barracks', col: '#ff8a7a', cap: 0, holds: '', tip: 'Soldiers rest here between fights and heal faster.' },
};
const ITEM = { s: 'sugar', p: 'meat', e: 'seed', l: 'leaf', f: 'fungus', w: 'trash', c: 'dead ant', d: 'soil' };
const ICOL = { s: '#ffb627', p: '#ff6f91', e: '#e8c48a', l: '#5bbf3a', f: '#f4f1de', w: '#6b5e4b', c: '#3a2f2a', d: '#8b5a2b' };

let S = null;          // game state
let pathBudget = 0;
let nextId = 1;

function newState(cfg) {
  DAY = cfg && cfg.mode === 'challenge' ? 150 : 240; // challenges keep the quick days their limits and scores are built on
  S = {
    cfg, t: DAY * 0.02, day: 0, speed: 1, paused: false,
    ants: [], brood: [], ents: [], items: new Map(), rooms: new Map(), digs: new Set(), fills: new Set(), busy: new Map(),
    pher: new Map(), mounds: {}, parts: [], flag: null, rain: null, nextRainCheck: 0,
    colony: { name: cfg.name, health: 100, jobs: { forage: 40, dig: 25, nurse: 20, haul: 15 }, soldier: 15, royals: 0, reserve: 0 },
    stats: { dug: 0, eggs: 0, born: 0, deaths: 0, found: 0, kills: 0, raiders: 0, ladybugs: 0, honey: 0, pellets: 0, flights: 0, maxDepth: 0, stored: 0, rainSurvived: 0, winters: 0, rivalQueens: 0, starve: 0 },
    today: { in: 0, eat: 0, born: 0, died: 0 }, yday: null,
    tot: { s: 0, p: 0, e: 0, f: 0, l: 0, w: 0, c: 0, food: 0, larvae: 0, eggs: 0, pupae: 0 },
    facts: new Set(), newFacts: 0, sp: SPECIES.find(s => s.id === cfg.species) || SPECIES[0],
    rival: [], nextRaid: 10, raid: null, birdT: 0.8, foodSpawnT: 0, critterT: 0, mode: cfg.mode, over: false, sel: null, fx: [],
  };
  nextId = 1;
  lateInit(); nestInit(); S.tier = 0; S.miles = {}; S.decor = []; S.hist = []; S.daily = []; S.litter = new Map(); S.humus = {}; S.humusProg = {}; S.trees = {}; S.bushes = {}; S.fall = null; if (typeof rebuildLogIn === "function") rebuildLogIn();
  return S;
}
function perkM(k) { const m = S && S.x50 && S.x50.pm; return (m && m[k]) || 1; } // progression perks multiply these
const dmod = () => ({ relaxed: 0.7, normal: 1, hard: 1.3 })[S.cfg.diff] || 1;
const season = () => Math.floor((S.day % 24) / 6);
const tod = () => { const d = dayOf(S.t); return d - Math.floor(d); };
const isNight = () => tod() > 0.66;
const winter = () => season() === 3;
const sm = k => S.sp.m[k];

// ---------- walking & paths ----------
let lcx = 1e9, lcy = 1e9, lct = null;
function tAt(x, y) {
  const cx = Math.floor(x / CH), cy = Math.floor(y / CH);
  if (cx !== lcx || cy !== lcy) { lct = getChunk(cx, cy).t; lcx = cx; lcy = cy; }
  return lct[(y - cy * CH) * CH + (x - cx * CH)];
}
function passT(t, raft) { return t === T.AIR || t === T.LEAF || t === T.WOOD || (raft && t === T.WATER); }
function walk(x, y, raft) {
  if (S && S.bridges && S.bridges.size && S.bridges.has(K(x, y))) return !bfsCreature; // living bridges carry ants, not enemies
  if (S && S.rafts && S.rafts.size && !bfsCreature && S.rafts.has(K(x, y))) return true; // a mat of floating leaves
  if (S && S.nestK && S.nestK.size && S.nestK.has(K(x, y))) return true; // inside a leaf nest, whatever the season
  if (S && S.ice && S.ice.size && S.ice.has(K(x, y))) return true; // frozen ponds carry everyone (seasons.js)
  if (bfsCreature && S.blockSet && S.blockSet.size && S.blockSet.has(K(x, y))) return false;
  if (bfsCreature && S.majorBlock && S.majorBlock.size && S.majorBlock.has(K(x, y))) return false; // a supermajor plugs this tunnel
  if (bfsCreature && bfsBig && y < surf(x) && thornAt(x, y)) return false; // thorn bushes keep big animals out
  const t = tAt(x, y);
  if (bfsCreature && t !== T.WATER && passT(t, raft) && tAt(x, y + 1) === T.WATER) return bfsFloat; // raiders cross a pond on its surface, the way fire ants raft (afloat.js)
  if (!passT(t, raft)) return false;
  if (bfsGround) { const b = tAt(x, y + 1); return t === T.LEAF || SOLID[b] === 1 || b === T.LEAF; }
  if (t === T.LEAF || t === T.WATER || t === T.WOOD) return true;
  for (let d = 0; d < 8; d++) { const n = tAt(x + N8[d][0], y + N8[d][1]); if (SOLID[n] || n === T.LEAF) return true; }
  return !!(S && S.stems && S.stems.has(K(x, y))); // flower stems can be climbed
}
// No mid-air hops between a built wall and a plant: an ant on the face of a wall can't step across into a bush
// (or back) without coming down to the ground first. It has to keep its feet on one thing.
function wallTouch(x, y) { const b = tAt(x, y + 1); if (SOLID[b] && b !== T.WALL) return false; for (let d = 0; d < 8; d++) if (tAt(x + N8[d][0], y + N8[d][1]) === T.WALL) return true; return false; }
function plantSide(x, y) { const t = tAt(x, y); if (t === T.LEAF) return true; if (t !== T.AIR) return false; let leaf = false; for (let d = 0; d < 8; d++) { const n = tAt(x + N8[d][0], y + N8[d][1]); if (SOLID[n]) return false; if (n === T.LEAF) leaf = true; } return leaf; }
// built walls close enough to the surface to have a plant beside them (looked up every other second)
let topW = null; function topWalls() { if (topW && topW.W === W && S.t - topW.t < 2 && S.t >= topW.t) return topW.b; const b = []; for (const [k, t] of W.mods) if (t === T.WALL && KY(k) <= surf(KX(k)) + 3) b.push(KX(k)); topW = { W, t: S ? S.t : 0, b: b.length ? [Math.min(...b) - 2, Math.max(...b) + 2] : null }; return topW.b; }
function wallPlantHop(x, y, nx, ny) { const b = topWalls(); if (!b || x < b[0] || x > b[1] || y > surf(x) + 3) return false; return (wallTouch(x, y) && plantSide(nx, ny)) || (wallTouch(nx, ny) && plantSide(x, y)); }
// breadth-first path search over a reusable 512x512 window around the start (typed arrays, no allocation)
const BW = 512, BHALF = 256, bStamp = new Uint32Array(BW * BW), bPar = new Int32Array(BW * BW), bQ = new Int32Array(BW * BW);
let bGen = 0;
let PORTAL = null; // the warm shaft (sky.js): { ax, ay } on the ground and { bx, by } in the treetop count as neighbors
const portalOther = (x, y) => !PORTAL || bfsCreature ? null : x === PORTAL.ax && y === PORTAL.ay ? [PORTAL.bx, PORTAL.by] : x === PORTAL.bx && y === PORTAL.by ? [PORTAL.ax, PORTAL.ay] : null;
function bfs(sx, sy, goal, limit, raft) {
  const sk = K(sx, sy);
  if (goal(sx, sy, sk)) return [];
  if (++bGen > 4e9) { bStamp.fill(0); bGen = 1; }
  const ox = sx - BHALF, oy = sy - BHALF, si = BHALF * BW + BHALF, g = bGen;
  bStamp[si] = g; bPar[si] = -1;
  let qh = 0, qt = 0; bQ[qt++] = si;
  while (qh < qt && qh < limit) {
    const i = bQ[qh++], lx = i % BW, ly = (i / BW) | 0, x = ox + lx, y = oy + ly;
    if (PORTAL && x === PORTAL.ax) { const o = portalOther(x, y); if (o) { const px = o[0] - ox, py = o[1] - oy, ni = py * BW + px; if (px >= 0 && py >= 0 && px < BW && py < BW && bStamp[ni] !== g) { bStamp[ni] = g; bPar[ni] = i; bQ[qt++] = ni; if (goal(o[0], o[1], K(o[0], o[1]))) { pathBudget -= qh; const p = []; let c = ni; while (c !== si && c !== -1) { p.push(K(ox + c % BW, oy + ((c / BW) | 0))); c = bPar[c]; } return p.reverse(); } } } }
    for (let d = 0; d < 8; d++) {
      const dx = N8[d][0], dy = N8[d][1], nlx = lx + dx, nly = ly + dy;
      if (nlx < 0 || nly < 0 || nlx >= BW || nly >= BW) continue;
      const ni = nly * BW + nlx;
      if (bStamp[ni] === g) continue;
      const nx = x + dx, ny = y + dy;
      if (!walk(nx, ny, raft)) continue;
      if (d >= 4 && !passT(tAt(x + dx, y), raft) && !passT(tAt(x, y + dy), raft)) continue;
      if (W.anyWall && wallPlantHop(x, y, nx, ny)) continue;
      bStamp[ni] = g; bPar[ni] = i;
      const nk = K(nx, ny);
      if (goal(nx, ny, nk)) {
        pathBudget -= qh;
        const p = [nk]; let c = i; while (c !== si && c !== -1) { p.push(K(ox + c % BW, oy + ((c / BW) | 0))); c = bPar[c]; }
        return p.reverse();
      }
      bQ[qt++] = ni;
    }
  }
  pathBudget -= qh;
  return null;
}
function bfsArea(sx, sy, limit, raft) {
  const seenK = new Set([K(sx, sy)]); const q = [K(sx, sy)]; let qi = 0;
  while (qi < q.length && q.length < limit) {
    const k = q[qi++], x = KX(k), y = KY(k);
    for (const [dx, dy] of N8) { const nk = K(x + dx, y + dy); if (seenK.has(nk) || !walk(x + dx, y + dy, raft)) continue; seenK.add(nk); q.push(nk); }
  }
  pathBudget -= q.length;
  return q;
}
function goTo(a, goal, then, limit) {
  if (pathBudget <= -14000) return false; // an ant that has started thinking gets to finish; the debt is paid back over the next steps
  const p = bfs(a.x, a.y, goal, limit || 7000, a.raft);
  if (!p) return false;
  a.path = p; a.pi = 0; a.next = then || null;
  return true;
}

// ---------- items ----------
function itemsAt(k) { let o = S.items.get(k); if (!o) { o = {}; S.items.set(k, o); } return o; }
function itemTotal(k) { const o = S.items.get(k); if (!o) return 0; let n = 0; for (const c in o) n += o[c]; return n; }
function itemHas(k, codes) { const o = S.items.get(k); if (!o) return null; for (const c of codes) if (o[c] > 0) return c; return null; }
function itemAdd(k, c, n = 1) { const o = itemsAt(k); o[c] = (o[c] || 0) + n; }
function itemTake(k, c) { const o = S.items.get(k); if (!o || !(o[c] > 0)) return false; o[c]--; if (!o[c]) delete o[c]; if (!Object.keys(o).length) S.items.delete(k); return true; }
function roomOf(k) { const r = S.rooms.get(k); if (!r) return null; const t = tAt(KX(k), KY(k)); return t === T.AIR || t === T.WATER ? r : null; }
function canHold(k, c) {
  const r = roomOf(k);
  if (r) { const R_ = ROOMS[r]; return R_.holds.includes(c) && itemTotal(k) < R_.cap; }
  return false;
}
function dropGoal(c) { return (x, y, k) => canHold(k, c); }
function addFx(x, y, txt, col) { S.fx.push({ x, y, txt, col, t: 1.4 }); }

// ---------- ants ----------
function makeAnt(caste, x, y, o = {}) {
  const sp = S.sp.m;
  const a = { id: nextId++, caste, x, y, px: x, py: y, ang: 0, path: null, pi: 0, next: null, act: null, think: R() * 0.5,
    job: 'forage', carry: null, cb: null, hunger: 85, age: 0, raft: !!sp.raft, target: null, hurtBy: null, goal: 'Idle', lastRev: -99, nanitic: !!o.nanitic };
  if (caste === 'queen') { a.maxHp = 120; a.atk = 2; a.spd = 1.3; a.life = 1e9; a.lay = 0.2; a.name = S.cfg.queenName || 'The queen'; }
  else if (caste === 'soldier') { a.maxHp = 40 * (sp.shp || 1); a.atk = 5 * (sp.atk || 1); a.spd = 2.6; a.life = (28 + R() * 8) / dmod(); }
  else if (caste === 'alate') { a.maxHp = 20; a.atk = 1; a.spd = 2.4; a.life = 60; a.wings = true; }
  else { a.maxHp = a.nanitic ? 12 : 18; a.atk = (a.nanitic ? 1 : 1.6) * (sp.atk || 1); a.spd = a.nanitic ? 2.8 : 3.2; a.life = (a.nanitic ? 14 : 22 + R() * 8) / dmod(); }
  if (hasTrait('longlived') && a.life < 1e8) a.life *= 1.25;
  if (hasTrait('strong') && caste === 'soldier') a.maxHp *= 1.3;
  if (hasTrait('swift') && caste === 'worker') a.spd *= 1.1;
  a.hp = a.maxHp;
  S.ants.push(a);
  return a;
}
const queen = () => S.ants.find(a => a.caste === 'queen');
const workers = () => S.ants.filter(a => a.caste === 'worker');
function killAnt(a, why) {
  if (a.dead) return;
  a.dead = true;
  if (a.cb) { a.cb.carried = null; a.cb = null; }
  if (a.carry && a.carry !== 'd' && tAt(a.x, a.y) === T.AIR && underground(a.x, a.y)) itemAdd(K(a.x, a.y), a.carry);
  // a body is left behind: where she fell (dropped to the ground if above it), or a dried husk after a spider's meal
  const husk = why === 'eaten' && a.hurtBy && (a.hurtBy.kind === 'spider' || a.hurtBy.kind === 'centipede' || a.hurtBy.kind === 'antlion') && R() < 0.7;
  if (why !== 'eaten' || husk) { let y = a.y; if (!underground(a.x, a.y)) { let n = 0; while (n++ < 60 && !SOLID[tAt(a.x, y + 1)] && tAt(a.x, y + 1) !== T.WATER && tAt(a.x, y + 1) !== T.LEAF && tAt(a.x, y + 1) !== T.WOOD) y++; }
    if (tAt(a.x, y) !== T.WATER && !SOLID[tAt(a.x, y)]) itemAdd(K(a.x, y), 'c'); }
  if (a.caste !== 'queen' && !S.demo) (S.deathFx ||= []).push({ x: a.px, y: a.py, t: 0, ang: a.ang || 0, eaten: why === 'eaten' && !husk, caste: a.caste, big: a.big || 1 });
  S.stats.deaths++; S.today.died++; antMemorial(a, { starved: 'starved', old: 'died of old age', drowned: 'drowned', eaten: 'was eaten', killed: 'fell in battle' }[why] || 'died');
  if (why === 'starved') S.stats.starve++;
  if (a.caste === 'queen') onQueenDeath();
  if (S.sel === a) S.sel = null;
}

function updateAnts(dt) {
  const q = queen(); const nW = S.ants.reduce((n, a) => n + (a.caste === 'worker'), 0);
  for (const a of S.ants) {
    if (a.dead) continue;
    // needs
    const rmA = S.rooms.get(K(a.x, a.y));
    const fat = (typeof upgOn === 'function' && upgOn('fat')), hungerRate = 100 / (2.3 * BIO) * dmod() * (hasTrait('thrifty') ? 0.85 : 1) * (winter() ? (fat ? 0.7 : 0.4) * BIO / DAY : 1) * (fat ? 1.25 : 1) * (a.caste === 'queen' ? 0.6 : 1) * (winter() && rmA === 'winterhall' ? (openR('winterhall') < 1 ? 0.6 : 0.5) : 1) * (a.caste === 'alate' && rmA === 'court' ? (openR('court') < 1 ? 0.5 : 0.4) : 1);
    if (!(a.caste === 'queen' && S.colony.reserve > 0 && nW === 0)) a.hunger -= hungerRate * dt * perkM('hunger');
    a.age += dt / (a.caste === 'queen' || winter() ? DAY : BIO) * (S.colony.health < 40 ? 1.6 : 1);
    if (a.hunger <= 0) { a.hunger = 0; a.hp -= dt * 0.25; if (a.hp <= 0) { killAnt(a, 'starved'); continue; } }
    if (a.age > a.life) { killAnt(a, 'old'); continue; }
    if (tAt(a.x, a.y) === T.WATER && !a.raft && !S.bridges.has(K(a.x, a.y))) { a.hp -= dt * 0.18; a.goal = 'Swimming for it!'; if (a.hp <= 0) { killAnt(a, 'drowned'); continue; } }
    if (a.hp < a.maxHp && a.hunger > 30) a.hp = Math.min(a.maxHp, a.hp + dt * (rmA === 'barracks' ? 1.5 : rmA === 'rest' ? 0.45 : 0.15) * perkM('heal'));
    // combat with current target
    if (a.target) {
      const c = a.target;
      if (c.dead || c.hp <= 0 || c.gaveUp > S.t) a.target = null;
      else if (dist(a.px, a.py, c.px, c.py) < Math.max(1.55, 1.1 + 0.5 * csz(c))) { c.hp -= a.atk * dt * skillMul(a, 'fight') * (typeof sqPower === 'function' ? sqPower(a) : 1) * perkM('atk'); c.lastHit = a; if (c.hp <= 0) creatureDie(c, a); }
    }
    if (antBusy(a)) continue; // falling or dazed
    if (a.act) { if (a.act.dig && R() < dt * 7) emitCrumbs(a.act.dig[0] + (a.x - a.act.dig[0]) * 0.4, a.act.dig[1] + (a.y - a.act.dig[1]) * 0.4, 1, crumbCol(a.act.dig[0], a.act.dig[1])); a.act.t -= dt * (winter() && !(typeof upgOn === 'function' && upgOn('fat')) ? 0.6 : 1); if (a.act.t <= 0) { const f = a.act.f; a.act = null; if (f) f(); } continue; }
    if (a.path && a.pi < a.path.length) { stepMove(a, dt); continue; }
    if (a.path) { a.path = null; }
    if (a.next) { const f = a.next; a.next = null; f(); continue; }
    a.think -= dt;
    if (a.think <= 0) { if (pathBudget <= 0) { a.think = 0.05 + R() * 0.1; continue; } // too many ants looking for a route at once: wait a moment, don't give up
      a.think = 0.25 + R() * 0.35; brain(a, q); }
  }
  S.ants = S.ants.filter(a => !a.dead);
}

function stepMove(a, dt) {
  const k = a.path[a.pi], tx = KX(k), ty = KY(k);
  if (!walk(tx, ty, a.raft) && !(a.wings && a.flying)) { a.path = null; a.next = null; a.think = 0; return; }
  let sp = a.spd * (winter() ? ((typeof upgOn === 'function' && upgOn('fat')) ? 0.92 : 0.55) : 1) * (isNight() ? (typeof upgNightSpeed === 'function' ? upgNightSpeed(a) : 0.85) : 1) * (a.carry && (typeof upgOn === 'function' && upgOn('trap')) ? 0.5 : 1) * (a.jam && !(S.hw && S.hw.has(K(a.x, a.y))) ? 0.6 : 1) * (a.caste === 'worker' && S.dietK ? S.dietK : 1) * (a.caste === 'worker' ? perkM('spd') : 1);
  const ph = S.pher.get(K(a.x, a.y)); if (ph > 0.2) sp *= (typeof upgOn === 'function' && upgOn('scent')) ? 1.6 : 1.35;
  if (a.carry === 'c' || a.carry === 'p') sp *= 0.85;
  if (S.pebbles.size && S.pebbles.has(k)) sp *= 0.6;
  sp *= moveBonus(a, tx, ty);
  const hop = PORTAL && a.x === PORTAL.ax && tx === PORTAL.ax && Math.abs(ty - a.y) > 8; if (hop) { sp = ty < a.y ? 15 : 11; a.ride = S.t + 0.3; } // riding the warm air up, or gliding down it
  const dx = tx - a.px, dy = ty - a.py, d = Math.hypot(dx, dy), step = sp * dt;
  if (d > 0.001) a.ang = Math.atan2(dy, dx);
  if (d <= step) {
    a.px = tx; a.py = ty;
    const ox = a.x, oy = a.y; a.x = tx; a.y = ty; a.pi++; trafficStep(k);
    if (a.carry && 'sepfl'.includes(a.carry)) { const pk = K(ox, oy); S.pher.set(pk, Math.min(1, (S.pher.get(pk) || 0) + ((typeof upgOn === 'function' && upgOn('scent')) ? 0.2 : 0.12))); }
    if (a.cb) { a.cb.x = a.x; a.cb.y = a.y; }
    if (Math.abs(a.x - a.lastRx) + Math.abs(a.y - a.lastRy) >= 2 || a.lastRev < 0) {
      a.lastRx = a.x; a.lastRy = a.y; a.lastRev = 1;
      const r = a.y < surf(a.x) ? 7 : (a.caste === 'glow' ? 8 : 4) + (hasTrait('keen') ? 2 : 0); reveal(a.x, a.y, r); discoverNear(a.x, a.y, r + 1);
      const dep = a.y - surf(S.home.x); if (dep > S.stats.maxDepth) S.stats.maxDepth = dep;
    }
  } else { a.px += dx / d * step; a.py += dy / d * step; }
}

// ---------- job allocation ----------
// how many workers each job gets, plus the free ones waiting for a job. Always adds up to every worker you have
function jobPlan(n) { const J = S.colony.jobs, F = S.colony.free || 0, W1 = { forage: J.forage, dig: J.dig, nurse: J.nurse, haul: J.haul, free: F }; let tot = 0; for (const k in W1) tot += W1[k]; if (!tot) { W1.free = tot = 1; } const out = {}, rest = []; let used = 0; for (const k in W1) { const v = W1[k] / tot * n; out[k] = Math.floor(v + 1e-6); used += out[k]; rest.push([v - out[k], k]); } rest.sort((a, b) => b[0] - a[0]); for (let i = 0; used < n; i++, used++) out[rest[i % rest.length][1]]++; return out; }
function allocateJobs() {
  const ws = workers(); if (!ws.length) return;
  const want = jobPlan(ws.length), have = { forage: 0, dig: 0, nurse: 0, haul: 0, free: 0 }; for (const a of ws) have[a.job]++;
  for (const a of ws) {
    if (a.lock || have[a.job] <= want[a.job] || a.carry || a.cb || a.act) continue;
    const need = Object.keys(want).find(j => have[j] < want[j]);
    if (!need) break;
    have[a.job]--; have[need]++; a.job = need;
  }
}

// ---------- brains ----------
const EDIBLE_ADULT = 'sfep', EDIBLE_LARVA = 'jpefs';
function brain(a, q) {
  if (a.caste === 'queen') return queenBrain(a);
  if (typeof upgBrain === 'function' && upgBrain(a)) return;
  if (a.caste === 'alate') { if (a.hunger < 40 && S.tot.food > 0 && tryEat(a)) return; return alateBrain(a); }
  if (tAt(a.x, a.y) === T.WATER && !a.raft) { if (goTo(a, (x, y) => tAt(x, y) !== T.WATER, null, 400)) return; }
  if (a.carry && !a.next) { if (deliver(a)) return; }
  if (a.hunger < (Math.abs(a.x - S.home.x) <= 40 ? 40 : S.squads && isFighter(a) && sqFlag(sqOf(a)) ? 30 : 60)) { // soldiers on a mission don't turn back for lunch so soon
    if (S.tot.food > 0 && tryEat(a)) return;
    // too far from the larder: snack at a flower, aphids or carcass instead
    if (S.foodAdj.size && goTo(a, (x, y, k) => { const e = S.foodAdj.get(k); return e && e.food !== 'l'; }, () => harvest(a), 6000)) { a.goal = 'Looking for a snack'; return; }
    if (Math.abs(a.x - S.home.x) > 15 && goTo(a, (x, y) => Math.abs(x - S.home.x) < 8, null, 20000)) { a.goal = 'Heading home hungry'; return; }
  }
  if (a.caste === 'soldier') return soldierBrain(a);
  if (CASTES[a.caste] && casteBrain(a)) return;
  if (a.hurtBy && !a.hurtBy.dead && a.hurtBy.kind === 'antlion' && dist(a.px, a.py, a.hurtBy.px, a.hurtBy.py) < 4) { const h = a.hurtBy; a.hurtBy = null; if (goTo(a, (x, y) => Math.abs(x - h.x) >= 4 && y < surf(x), null, 600)) { a.goal = 'Scrambling out of a pit!'; return; } }
  if (a.hurtBy && !a.hurtBy.dead && dist(a.px, a.py, a.hurtBy.px, a.hurtBy.py) < 2) { a.target = a.hurtBy; a.goal = 'Fighting back'; return; }
  if (a.hp < a.maxHp * 0.55 && S.roomCount.rest > 0 && !a.carry) { if (S.rooms.get(K(a.x, a.y)) === 'rest') { a.goal = 'Resting to heal'; a.act = { t: 3 }; return; } if (goTo(a, (x, y, k) => roomOf(k) === 'rest' && standsFree(x, y), null, 6000)) { a.goal = 'Going to the rest hall'; return; } }
  let order = { forage: ['forage', 'nurse', 'haul', 'dig'], dig: ['dig', 'nurse', 'haul', 'forage'], nurse: ['nurse', 'haul', 'forage', 'dig'], haul: ['haul', 'nurse', 'dig', 'forage'] }[a.job] || []; // free workers have no job, but still step in for hungry brood
  // emergencies: hungry brood or queen with no nurse nearby
  if (a.job !== 'nurse' && S.needNurse && R() < 0.6) order = ['nurse', ...order.filter(j => j !== 'nurse')];
  for (const j of order) if (JOBS[j](a, q)) return;
  wander(a); if (a.job === 'free' && a.goal === 'Resting') a.goal = 'Free, waiting for a job'; a.think = 1.5 + R() * 2; // nothing to do: check again a little later
}
let digFarT = 0;
const JOBS = {
  forage(a) {
    // hunt nearby prey
    const prey = nearestCreature(a.px, a.py, 7, c => c.def.prey && !c.dead && (c.kind !== 'worm' || c.exposed));
    if (prey && R() < 0.6 && chase(a, prey, 'Hunting ' + prey.def.name.toLowerCase())) return;
    const needP = S.foodAdjP.size && (S.tot.p + S.tot.e + S.tot.f) < Math.max(4, S.tot.larvae * 2) && R() < 0.7;
    const M = needP ? S.foodAdjP : S.foodAdj;
    if (M.size && R() < 0.92) {
      if (goTo(a, (x, y, k) => M.has(k), () => harvest(a), 14000)) { a.goal = needP ? 'Hunting for protein' : 'Heading to food'; return true; }
    }
    return scout(a);
  },
  dig(a) {
    if (!S.digs.size && !S.fills.size) return false;
    if (S.digs.size && (!S.digOK || !S.digOK.size)) computeDigReach();
    if (S.digs.size && (!S.digOK || S.digOK.size) && goTo(a, (x, y) => digNeighborOK(x, y) !== null, () => doDig(a), 9000)) { a.goal = 'Going to dig'; return true; }
    // nothing close by: look much farther, a few ants at a time. Big trees near the door used to use up the whole search
    if (S.digs.size && S.digOK && S.digOK.size && S.t > digFarT && !(a.digFar > S.t)) { digFarT = S.t + 0.5; if (goTo(a, (x, y) => digNeighborOK(x, y) !== null, () => doDig(a), 40000)) { a.goal = 'Going to dig'; return true; } a.digFar = S.t + 12; } else if (digFarT > S.t + 5) digFarT = 0;
    return wallJob(a); // walls.js
  },
  nurse(a, q) {
    if (q && q.hunger < 55 && !(q.beingFed > S.t) && S.tot.food > 0) {
      q.beingFed = S.t + 40;
      if (fetchFood(a, EDIBLE_ADULT, () => {
        if (goTo(a, (x, y) => Math.abs(x - q.x) <= 1 && Math.abs(y - q.y) <= 1, () => { if (a.carry) { q.hunger = Math.min(100, q.hunger + 55); a.carry = null; unlock('troph'); gainXP(a, 'nurse', 2); } q.beingFed = 0; })) a.goal = 'Feeding the queen';
        else { q.beingFed = 0; }
      })) { a.goal = 'Getting food for the queen'; return true; }
      q.beingFed = 0;
    }
    const hungry = S.brood.filter(b => b.stage === 'larva' && b.hunger < 55 && !(b.feeder > S.t) && !b.carried);
    if (hungry.length && (S.tot.p + S.tot.e + S.tot.f + S.tot.s) > 0) {
      hungry.sort((b1, b2) => dist(a.x, a.y, b1.x, b1.y) - dist(a.x, a.y, b2.x, b2.y));
      const b = hungry[0]; b.feeder = S.t + 40;
      if (fetchFood(a, larvaFood(), () => {
        if (b.dead || b.carried) { b.feeder = 0; return; }
        if (goTo(a, (x, y) => Math.abs(x - b.x) <= 1 && Math.abs(y - b.y) <= 1, () => {
          if (a.carry && !b.dead) { const meat = 'jpef'.includes(a.carry), j = a.carry === 'j'; b.hunger = Math.min(100, b.hunger + (j ? 80 : meat ? 60 : 30)); b.fed += j ? 1.6 : meat ? 1 : 0.5; a.carry = null; gainXP(a, 'nurse'); }
          b.feeder = 0;
        })) a.goal = 'Feeding a larva'; else b.feeder = 0;
      })) { a.goal = 'Getting food for a larva'; return true; }
      b.feeder = 0;
    }
    // carry brood to the best room for its stage (nursery, sun chamber, egg or pupa room)
    if (sortBrood(a)) return true;
    return false;
  },
  haul(a) {
    // dead ants and trash outside the midden
    if (S.tot.c + S.tot.w > S.midCount && goTo(a, (x, y, k) => itemHas(k, 'cw') && roomOf(k) !== 'midden', () => {
      const c = itemHas(K(a.x, a.y), 'cw'); if (!c || !itemTake(K(a.x, a.y), c)) return;
      a.carry = c; a.goal = 'Taking ' + ITEM[c] + ' to the midden'; gainXP(a, 'haul'); deliver(a); if (c === 'c') unlock('midden');
    }, 7000)) { a.goal = 'Cleaning the nest'; return true; }
    // loose food lying in tunnels
    if (S.foodFree > 0 && goTo(a, (x, y, k) => !roomOf(k) && itemHas(k, 'spefbjl'), () => {
      const c = itemHas(K(a.x, a.y), 'spefbjl'); if (!c || !itemTake(K(a.x, a.y), c)) return;
      a.carry = c; a.fresh = false; a.goal = 'Tidying ' + ITEM[c]; gainXP(a, 'haul'); deliver(a);
    }, 3000)) { a.goal = 'Tidying up'; return true; }
    // leaves from larder to garden
    if (sm('fungus') && S.tot.l > 0 && S.gardenFree > 0 && goTo(a, (x, y, k) => roomOf(k) === 'store' && itemHas(k, 'l'), () => {
      if (itemTake(K(a.x, a.y), 'l')) { a.carry = 'l'; a.fresh = false; deliver(a); }
    }, 5000)) { a.goal = 'Moving leaves to the garden'; return true; }
    return false;
  },
};
// waiting at a flag: shuffle about, but never drift off
function holdFlag(a, f) {
  if (window.NOSTAGE) return wander(a);
  a.goal = 'Ready at the rally flag'; if (R() < 0.7) { a.act = { t: 1 + R() * 2 }; return; }
  const o = N8.map(([dx, dy]) => [a.x + dx, a.y + dy]).filter(([x, y]) => dist(x, y, f.x, f.y) <= 3.5 && walk(x, y, a.raft) && !(W.anyWall && wallPlantHop(a.x, a.y, x, y)));
  if (o.length) { const [x, y] = pick(o); a.path = [K(x, y)]; a.pi = 0; } else a.act = { t: 1 };
}
function wander(a) {
  a.goal = 'Resting';
  if (winter() && S.roomCount.winterhall > 0 && a.caste !== 'queen' && S.rooms.get(K(a.x, a.y)) !== 'winterhall' && R() < 0.5 && goTo(a, (x, y, k) => roomOf(k) === 'winterhall', null, 8000)) { a.goal = 'Heading to the winter hall'; return; }
  if (S.rooms.get(K(a.x, a.y)) === 'winterhall' && winter()) a.goal = 'Wintering';
  if (R() < 0.5) { a.act = { t: 1 + R() * 2 }; return; }
  const opts = N8.filter(([dx, dy]) => walk(a.x + dx, a.y + dy, a.raft) && !(W.anyWall && wallPlantHop(a.x, a.y, a.x + dx, a.y + dy)));
  if (opts.length) { const [dx, dy] = pick(opts); a.path = [K(a.x + dx, a.y + dy)]; a.pi = 0; }
}
// targets an ant just found it can't get to (behind dirt, across water): it leaves them alone for a while, longer each time
const NOPE = new WeakMap();
const cantReach = (a, c) => { const m = NOPE.get(a), n = m && m.get(c.id); return !!n && n.S === S && n.until > S.t && n.until - S.t < 200; };
function chase(a, c, label) {
  if (cantReach(a, c)) return false;
  // quick little prey (springtails) can keep hopping away: if nobody has hurt it after 14 seconds of trying, the whole colony lets it go for a while
  if (!c.def.hostile) { const q = c.hs; if (!q || c.hp < q.hp || S.t - q.last > 6 || S.t < q.last) c.hs = { hp: c.hp, t0: S.t, last: S.t }; else { q.last = S.t; if (S.t - q.t0 > 14) { c.gaveUp = S.t + 90; c.hs = null; a.target = null; a.path = null; return false; } } }
  const there = Math.abs(a.x - c.x) <= 1 && Math.abs(a.y - c.y) <= 1, far = there && dist(a.px, a.py, c.px, c.py) >= Math.max(1.55, 1.1 + 0.5 * csz(c)); // next to it, yet not quite in reach: step right up to it
  if (goTo(a, far ? (x, y) => x === c.x && y === c.y : (x, y) => Math.abs(x - c.x) <= 1 && Math.abs(y - c.y) <= 1, () => {}, 2500)) {
    a.target = c; a.goal = label; const m = NOPE.get(a); if (m) m.delete(c.id);
    if (a.path.length > 6) a.path.length = 6; // re-aim often as prey moves
    return true;
  }
  if (pathBudget <= -14000) return false;
  // no way there: don't stand around pretending to fight, go and do something else
  let m = NOPE.get(a); if (!m) NOPE.set(a, m = new Map()); if (m.size > 30) m.clear(); const o = m.get(c.id), n = o && o.S === S ? o.n + 1 : 1; m.set(c.id, { S, n, until: S.t + (c.def.hostile ? Math.min(8, 2 * n) : Math.min(60, 4 * n * n)) });
  if (a.target === c) a.target = null; return false;
}
function tryEat(a) {
  const codes = a.caste === 'queen' ? 'spef' : EDIBLE_ADULT;
  return goTo(a, (x, y, k) => itemHas(k, codes), () => {
    const k = K(a.x, a.y), c = itemHas(k, codes);
    if (c && itemTake(k, c)) { a.act = { t: 1.2, f: () => { a.hunger = Math.min(100, a.hunger + (c === 's' || c === 'f' ? 65 : 45)); S.today.eat++; unlock('troph', 0.15); } }; a.goal = 'Eating ' + ITEM[c]; }
  }, 14000) && (a.goal = 'Looking for a meal', true);
}
function fetchFood(a, codes, then) {
  return goTo(a, (x, y, k) => y >= surf(x) && itemHas(k, codes), () => {
    const k = K(a.x, a.y), c = itemHas(k, codes);
    if (c && itemTake(k, c)) { a.carry = c; a.fresh = false; then(); } else then && then();
  }, 6000);
}
function deliver(a) {
  const c = a.carry; if (!c) return false;
  if (c === 'd') {
    const ok = (S.spoilFree > 0 && goTo(a, dropGoal('d'), () => { itemAdd(K(a.x, a.y), 'd'); a.carry = null; S.stats.pellets++; }, 6000))
      || goTo(a, (x, y) => y < surf(x) && y >= surf(x) - 2, () => { addMound(a.x); a.carry = null; S.stats.pellets++; unlock('dig'); }, 9000);
    if (ok) a.goal = 'Carrying soil out'; else dropHere(a);
    return ok;
  }
  if (c === 'c' || c === 'w') {
    const ok = (S.midFree > 0 && goTo(a, dropGoal(c), () => { itemAdd(K(a.x, a.y), c); a.carry = null; }, 7000))
      || goTo(a, (x, y) => y < surf(x) - 0 && Math.abs(x - S.home.x) > 8, () => { a.carry = null; }, 9000);
    if (!ok) dropHere(a);
    return ok;
  }
  const want = c === 'l' && sm('fungus') ? 'garden' : null;
  let ok = false;
  if (want) ok = goTo(a, dropGoal('l'), () => { itemAdd(K(a.x, a.y), 'l'); a.carry = null; if (a.fresh) S.today.in++; a.fresh = false; }, 8000);
  if (!ok && c !== 'l' && S.foodFree > 0) ok = goTo(a, dropGoal(c), () => { itemAdd(K(a.x, a.y), c); if (a.carry2) { itemAdd(K(a.x, a.y), c); a.carry2 = 0; if (a.fresh) { S.today.in++; S.stats.stored++; } } a.carry = null; if (a.fresh) { S.today.in++; S.stats.stored++; } a.fresh = false; a.loads = (a.loads || 0) + 1; if (a.loads === 100) antLog(a, 'Carried 100 loads home'); }, 9000);
  if (!ok && c !== 'l') { // larder full or missing: pile food in tunnels near the queen
    const q = queen();
    if (q) ok = goTo(a, (x, y, k) => dist(x, y, q.x, q.y) < 6 && underground(x, y) && !roomOf(k) && itemTotal(k) < 3, () => { itemAdd(K(a.x, a.y), c); a.carry = null; if (a.fresh) { S.today.in++; S.stats.stored++; } a.fresh = false; if (S.foodFree <= 0 && !S.fullWarn) { S.fullWarn = 1; toast('The larder is full. Paint a bigger Larder so food is not left in tunnels.', 'bad'); } }, 4000);
  }
  if (ok) a.goal = 'Bringing ' + ITEM[c] + ' home';
  else if (c === 'l') { a.carry = null; } else dropHere(a);
  return ok;
}
function dropHere(a) {
  if (a.carry && a.carry !== 'd' && tAt(a.x, a.y) === T.AIR) itemAdd(K(a.x, a.y), a.carry);
  a.carry = null;
}
function addMound(x) { const b = Math.round(x); S.mounds[b] = (S.mounds[b] || 0) + 1; emitCrumbs(b, surf(b) - 1, 3); }
function crumbCol(x, y) { const t = getT(x, y); return t === T.SAND ? pick(['#e6c47c', '#cfa862']) : t === T.CLAY ? pick(['#bb6b3e', '#9c5530']) : t === T.MOUND ? '#c47d48' : t === T.RWOOD ? pick(['#8d6a46', '#b08a62', '#6b4e32']) : null; }

// foraging
function harvest(a) {
  const e = S.foodAdj.get(K(a.x, a.y));
  if (!e || e.amt < 1 || e.dead) return;
  a.goal = e.kind === 'aphids' ? 'Milking aphids' : 'Gathering ' + e.name.toLowerCase();
  a.act = { t: (e.kind === 'carcass' ? 1.8 : 1.2) / skillMul(a, 'forage'), f: () => {
    if (e.amt < 1 || e.dead) return;
    e.amt -= 1; gainXP(a, 'forage');
    let c = e.food;
    if (a.hunger < 45 && (c === 's' || c === 'p' || c === 'e')) { a.hunger = Math.min(100, a.hunger + 60); a.goal = 'Snacking on the spot'; unlock('troph', 0.3); return; }
    if (e.kind === 'tree') { if (!sm('fungus')) return; c = 'l'; }
    a.carry = c; a.fresh = true; // fetched from outside: counts as food brought home
    if (a.caste === 'major' && e.amt >= 1) { e.amt -= 1; a.carry2 = 1; } // a supermajor carries two
    if (e.kind === 'aphids') { S.stats.honey++; unlock('aphid'); }
    if (c === 'e') unlock('seeds');
    if (e.amt < 1 && e.finite) e.dead = true;
    unlock('trail', 0.4); unlock('strong', 0.08);
    deliver(a);
  } };
}
function scout(a) {
  if (a.scoutCD > S.t) return false;
  const h = S.home, dir = R() < 0.5 ? -1 : 1, reach = 20 + Math.floor(R() * (30 + Math.min(120, S.day * 8)));
  let tx = h.x + dir * reach;
  if (S.beacon && R() < 0.75) tx = S.beacon.x + Math.round((R() - 0.5) * 12); // the scent beacon draws scouts
  if (goTo(a, (x, y) => Math.abs(x - tx) <= 2 && y < surf(x), () => { a.act = { t: 0.5 + R() }; unlock('scout'); }, 16000)) { a.goal = 'Scouting for food'; return true; }
  a.scoutCD = S.t + 8;
  return false;
}
// digging
function digNeighbor(x, y) {
  for (const [dx, dy] of N4) { const k = K(x + dx, y + dy); if (S.digs.has(k) && !((S.busy.get(k) || 0) > S.t)) return k; }
  return null;
}
// only marks ants can actually reach (searching for the others wastes a lot of time)
function digNeighborOK(x, y) { for (const [dx, dy] of N4) { const k = K(x + dx, y + dy); if (S.digs.has(k) && (!S.digOK || S.digOK.has(k)) && !((S.busy.get(k) || 0) > S.t)) return k; } return null; }
function doDig(a) {
  const k = digNeighbor(a.x, a.y); if (k === null) return;
  const x = KX(k), y = KY(k), t = tAt(x, y);
  if (!DIGT[t]) {
    S.digs.delete(k); reveal(x, y, 1);
    if (t === T.TROOT) { addFx(x, y, 'root!', '#ffcf9a'); if (!S.rootTip) { S.rootTip = 1; toast('Your diggers hit a tree root. Ants can\'t dig through roots, but tunnels beside them never cave in.', 'fact', undefined, { x, y }); unlock('roots'); } }
    else if (SOLID[t]) { addFx(x, y, 'rock!', '#ff9a9a'); if (!S.rockTip) { S.rockTip = 1; toast('Your diggers hit rock. Ants can\'t dig through it, so tunnel around it.', 'bad', undefined, { x, y }); } }
    else if (t === T.AIR && !S.caveTip) { S.caveTip = 1; toast('Your diggers broke into a hidden cave!', 'good', undefined, { x, y }); }
    return;
  }
  S.busy.set(k, S.t + 25); a.ang = Math.atan2(y - a.y, x - a.x);
  a.goal = 'Digging ' + TNAME[t].toLowerCase();
  const speed = (sm('dig') || 1) * perkM('dig') * (a.caste === 'queen' ? 0.6 : a.nanitic ? 0.8 : 1) * (a.caste === 'soldier' ? 1.2 : a.caste === 'chewer' ? 1.5 : 1) * (1 + 0.6 * wetAt(x, y)) * (hasTrait('digger') ? 1.2 : 1) * skillMul(a, 'dig') * wormLoose(x, y); // wet soil digs easier
  a.act = { dig: [x, y], t: DIGT[t] * 2.2 / speed, f: () => {
    S.busy.delete(k);
    if (!S.digs.has(k) || !DIGT[tAt(x, y)]) return;
    const was = tAt(x, y);
    emitCrumbs(x, y, 7, crumbCol(x, y)); setT(x, y, T.AIR); S.digs.delete(k); S.stats.dug++; gainXP(a, 'dig'); if (typeof lootDig === 'function') lootDig(x, y);
    if (was === T.CLAY || was === T.MOUND) unlock('clay');
    if (was === T.RWOOD) rwoodDug(x, y);
    for (const e of S.ents) if (!e.found && Math.abs(e.x - x) <= 1 && Math.abs(e.y - y) <= 1) discover(e);
    a.carry = 'd';
    if (a.caste === 'queen' && !workers().length) { a.carry = null; addMound(x); } // founding queens pack soil behind them
    else deliver(a);
  } };
}
// the rally flag can be planted on an enemy (or prey): it rides along on the animal until the animal is beaten
const flagWorthy = c => c && c.def && !c.dead && (c.def.hostile || c.def.prey || c.kind === 'ladybug');
function creatureAtPoint(tx, ty) {
  let best = null, bd = 1e9;
  for (const c of S.ents) { if (!flagWorthy(c)) continue; const dd = typeof drawnDist === 'function' ? drawnDist(c, tx, ty) : null, d0 = dist(tx, ty, c.px + 0.5, c.py + 0.5) - (csz(c) - 1) * 0.45, d = dd !== null ? Math.min(dd, d0) : d0; if (d < bd) { bd = d; best = c; } }
  return bd < 1.1 ? best : null;
}
// ---------- squads: soldiers split into squads (3 to start, up to 8), each with its own rally flag ----------
const SQUADS = [{ n: 'Red squad', c: '#e8453a', rgb: '232,69,58' }, { n: 'Blue squad', c: '#3d8ef0', rgb: '61,142,240' }, { n: 'Gold squad', c: '#f2b630', rgb: '242,182,48' }, { n: 'Green squad', c: '#4fbf5a', rgb: '79,191,90' },
  { n: 'Purple squad', c: '#a66be0', rgb: '166,107,224' }, { n: 'Teal squad', c: '#2fb8b0', rgb: '47,184,176' }, { n: 'Orange squad', c: '#f2803a', rgb: '242,128,58' }, { n: 'White squad', c: '#e8e4dc', rgb: '232,228,220' }];
const SQ_ALL = 99, SQ_MAX = 8;
const newSquad = () => ({ flag: null, xp: 0, morale: 60, wins: 0, kills: 0, losses: 0, arts: [], stance: 'attack' });
function sqInit() {
  if (!S.squads) S.squads = [{ flag: S.flag || null }, { flag: null }, { flag: null }];
  for (const q of S.squads) for (const [k, v] of Object.entries(newSquad())) if (q[k] === undefined) q[k] = Array.isArray(v) ? [] : v;
  if (!S.sqV2) { S.sqV2 = 1; if (S.sqSel === 3) S.sqSel = SQ_ALL; }
  if (S.sqSel === undefined || (S.sqSel !== SQ_ALL && !S.squads[S.sqSel])) S.sqSel = 0; S.flag = null;
}
const fighters = () => S.ants.filter(a => !a.dead && (a.caste === 'soldier' || a.caste === 'major'));
function sqCounts() { sqInit(); const n = S.squads.map(() => 0); for (const o of fighters()) if (o.sq >= 0 && o.sq < n.length) n[o.sq]++; return n; }
function sqOf(a) { sqInit(); if (!(a.sq >= 0 && a.sq < S.squads.length)) { const n = sqCounts(); a.sq = n.indexOf(Math.min(...n)); } return a.sq; } // new soldiers join the smallest squad
function sqFlag(i) { sqInit(); return S.squads[i] ? S.squads[i].flag : null; }
function sqIds(i = S.sqSel) { sqInit(); return i === SQ_ALL ? S.squads.map((q, j) => j) : [i]; }
function sqLabel(ids) { return ids.length > 1 && ids.length === S.squads.length ? 'All squads' : SQUADS[ids[0]].n; }
function flagTarget(i = 0) {
  const f = sqFlag(i); if (!f || f.on === undefined) return null;
  const c = S.ents.find(e => e.id === f.on);
  if (!flagWorthy(c)) { const nm = f.name || 'enemy'; S.squads[i].flag = null; const won = !!f.won || !!(c && c.dead && !c.gone); if (won) { S.squads[i].wins++; S.squads[i].morale = Math.min(100, S.squads[i].morale + 12); }
    if (S.mode && !S.demo) toast(SQUADS[i].n + ': ' + (won ? 'the ' + nm + ' is beaten! Back to guarding the nest.' : 'the ' + nm + ' got away. Back to guarding the nest.'), won ? 'good' : ''); return null; }
  f.x = c.x; f.y = c.y; return c;
}
function plantFlag(x, y, c, i = S.sqSel) {
  sqInit(); const ids = sqIds(i), who = sqLabel(ids), n = sqCounts(), cnt = ids.reduce((s, j) => s + n[j], 0);
  for (const a of fighters()) if (ids.includes(a.sq) && !/rally|marked/i.test(a.goal || '')) { a.path = null; a.next = null; a.act = null; a.think = 0; } // drop what you're doing
  for (const j of ids) S.squads[j].flag = c ? { x: c.x, y: c.y, on: c.id, name: c.def.name.toLowerCase() } : { x, y };
  const none = cnt ? '' : ' (it has no soldiers yet)';
  if (c) toast(who + ' flag planted on the ' + c.def.name.toLowerCase() + '. Going after it!' + none, 'good', undefined, c);
  else toast(who + ' is marching to its rally flag.' + none, 'good');
}
const flagHit = (f, tx, ty) => { const dx = tx - f.x - 0.5, dy = f.y + 1 - ty; return dy > -0.6 && dy < 4 && dx > -1 && dx < (dy > 1.6 ? 2.6 : 1.1); }; // the pole, or the banner flying to its right
function sqRemoveNear(x, y, cre) { // tapping a flag (or the marked animal) takes it down
  sqInit(); const ids = sqIds(), hit = ids.filter(j => { const f = S.squads[j].flag; return f && (cre ? f.on === cre.id : (f.on === undefined && flagHit(f, x + 0.5, y + 0.5))); });
  for (const j of hit) S.squads[j].flag = null; if (hit.length) toast(sqLabel(hit) + ': flag removed. Back to guarding the nest.'); return hit.length > 0;
}
function sqMove(id, j) { const a = S.ants.find(o => o.id === id); if (!a) return; a.sq = j; a.path = null; if (typeof inspect === 'function') inspect(a, true); if (typeof sqPickFill === 'function') sqPickFill(); }
function sqBalance() { sqInit(); const f = fighters().sort((p, q) => (q.clvl || 1) - (p.clvl || 1) || p.id - q.id); f.forEach((a, i) => { a.sq = i % S.squads.length; a.path = null; }); toast('Soldiers split evenly across ' + S.squads.length + ' squads.', 'good'); if (typeof sqPickFill === 'function') sqPickFill(); }
function sqAdd() { sqInit(); if (S.squads.length >= SQ_MAX) return toast('Eight squads is the most you can have.'); S.squads.push(newSquad()); S.sqSel = S.squads.length - 1; toast(SQUADS[S.sqSel].n + ' formed. Move soldiers into it from their info panel, or tap Even out.', 'good'); if (typeof sqPickFill === 'function') sqPickFill(); }
function sqDisband(i) { sqInit(); if (S.squads.length <= 1) return; const nm = SQUADS[S.squads.length - 1].n; S.squads.splice(i, 1); for (const a of fighters()) { if (a.sq === i) a.sq = undefined; else if (a.sq > i) a.sq--; } for (const a of fighters()) sqOf(a); S.sqSel = 0; toast('Squad disbanded. Its soldiers joined the other squads.'); if (typeof sqPickFill === 'function') sqPickFill(); }
// soldiers
function soldierBrain(a) {
  const sq = sqOf(a), mark = flagTarget(sq); let lost = false; // a flagged enemy comes first
  if (mark) { const nm = mark.def.name.toLowerCase(), f = navGet('c' + mark.id, mark.x, mark.y), n = navSteps(f, a);
    if ((n < 14 || dist(a.x, a.y, mark.x, mark.y) < 4) && chase(a, mark, 'Attacking the marked ' + nm)) return;
    const c = nearestCreature(a.px, a.py, 5, c => !c.dead && c !== mark && c.def.hostile && !denAsleep(c) && !cantReach(a, c)); if (c && chase(a, c, 'Attacking ' + c.def.name.toLowerCase())) return; // something in the way
    const r = navGo(a, f); if (r > 0) { a.goal = 'Hunting the marked ' + nm; return; } if (!r) { a.goal = 'Finding a way to the ' + nm; a.act = { t: 0.3 }; return; } lost = true; navLost(sq, sqFlag(sq) || {}, 'the ' + nm); }
  const flag = !lost && sqFlag(sq), here = c => flag ? dist(c.x, c.y, flag.x, flag.y) < 9 || dist(c.x, c.y, a.x, a.y) < 6 : nestNear(c.x, c.y); // guards stay with the nest, and don't pick fights with sleeping dens
  const c = nearestCreature(a.px, a.py, 16, c => !c.dead && !denAsleep(c) && here(c) && !cantReach(a, c) && (c.def.hostile || ((!flag || window.NOSTAGE) && ((c.kind === 'ladybug' && c.nearAphids) || (c.def.prey && c.kind !== 'termite' && (c.kind !== 'worm' || c.exposed))))));
  if (c && chase(a, c, 'Attacking ' + c.def.name.toLowerCase())) return;
  if (flag) {
    const f = flag, fc = nearestCreature(f.x, f.y, 9, c => !c.dead && !cantReach(a, c) && (c.def.hostile || (window.NOSTAGE && c.def.prey && (c.kind !== 'worm' || c.exposed))));
    if (fc && dist(a.x, a.y, fc.x, fc.y) < 20 && chase(a, fc, 'Fighting at the rally flag')) return;
    if (dist(a.x, a.y, f.x, f.y) > 4) { const r = navGo(a, navGet('f' + f.x + ',' + f.y, f.x, f.y)); if (r > 0) { a.goal = 'Marching to the rally flag'; return; } if (!r) { a.goal = 'Finding a way to the rally flag'; a.act = { t: 0.3 }; return; } navLost(sq, f, 'its rally flag'); }
    else return holdFlag(a, f);
  }
  const near = nearestCreature(S.home.x, S.home.y, 30, c => !c.dead && c.def.hostile && !denAsleep(c) && !cantReach(a, c));
  if (near && chase(a, near, 'Defending the nest')) return;
  if (S.hasBarracks ? S.rooms.get(K(a.x, a.y)) !== 'barracks' && R() < (nestNear(a.x, a.y) ? 0.5 : 1) : dist(a.x, a.y, S.home.x, S.home.y) > 10) { const r = navHome(a); if (r > 0) { a.goal = S.hasBarracks ? 'Returning to barracks' : 'Guarding the entrance'; return; } }
  if (S.digs.size && R() < 0.3 && S.ants.length < 25 && JOBS.dig(a)) return; // in a small colony everybody digs
  wander(a); a.goal = 'On guard';
}
// the founding queen's own chamber plan: a shaft that steps around roots and rock, then a small chamber
function queenPlan(hx) {
  const s0 = surf(hx), ok = (x, y) => { const t = getT(x, y); return t !== T.WATER && (DIGT[t] || t === T.AIR); };
  if (!ok(hx, s0)) return null;
  for (const want of [6, 4, 3]) {
    const prev = new Map([[K(hx, s0), null]]), q = [[hx, s0]]; let end = null;
    while (q.length && !end) {
      const [x, y] = q.shift();
      for (const [dx, dy] of [[0, 1], [-1, 0], [1, 0]]) { // down first, sideways if blocked; never back up
        const nx = x + dx, ny = y + dy, k = K(nx, ny);
        if (prev.has(k) || Math.abs(nx - hx) > 6 || !ok(nx, ny)) continue;
        prev.set(k, K(x, y)); q.push([nx, ny]);
        if (ny - surf(nx) >= want - 1) { end = k; break; }
      }
    }
    if (!end) continue;
    const plan = []; for (let k = end; k !== null; k = prev.get(k)) if (DIGT[getT(KX(k), KY(k))]) plan.push(k);
    const ex = KX(end), ey = KY(end);
    for (let dx = -1; dx <= 2; dx++) for (const y of [ey, ey + 1]) if (DIGT[getT(ex + dx, y)] && !plan.includes(K(ex + dx, y))) plan.push(K(ex + dx, y));
    return plan;
  }
  return null;
}
// queen
// her home: the finished royal chamber, or one that's dug out and still being set up. She moves in right away; the bonus comes when it's done
function queenHome() { if (S.roomCount.queen > 0) return k => roomOf(k) === 'queen'; const g = typeof RPLAN !== 'undefined' && S.x50 && S.x50.rplan ? RPLAN.find(p => p.r === 'queen' && (p.st === 'mat' || p.st === 'work') && p.tiles.some(k => S.x50.rplan[k] === 'queen')) : null; return g ? k => g.set.has(k) && getT(KX(k), KY(k)) === T.AIR : null; }
function queenBrain(a) {
  if (a.hunger < 30 && S.tot.food > 0 && tryEat(a)) return;
  // a founding queen with eggs or larvae stays with them: she only feeds the ones close by. Digging waits for her first workers
  const nW = workers().length, young = S.brood.filter(b => !b.dead), tend = nW === 0 && young.length > 0, stay = tend || (nW < 3 && young.length > 0 && S.colony.reserve > 0);
  if (tend && S.digs.size && !x50().tendTip) { x50().tendTip = 1; toast('Your queen is staying with her eggs. Her first workers will dig what you marked.', 'fact', undefined, a); }
  if (stay && !young.some(b => dist(b.x, b.y, a.x, a.y) < 3)) { const b0 = young.find(b => b.stage === 'larva') || young[0]; if (goTo(a, (x, y) => dist(x, y, b0.x, b0.y) < 2, null, 20000)) { a.goal = 'Going back to her brood'; return; } }
  const qroom = S.roomCount.queen > 0, home0 = queenHome(), home = stay && home0 && !home0(K(a.x, a.y)) ? null : home0;
  if (home && !home(K(a.x, a.y))) { if (goTo(a, (x, y, k) => home(k), null, 20000)) { a.goal = 'Moving to the royal chamber'; return; } }
  // a lone queen digs her own founding chamber if nobody marks one for her, the way real queens do
  if (!workers().length && scoutBrain(a)) return;
  if (!workers().length && !S.digs.size && !qroom && a.y < surf(a.x) && S.cfg.mode === 'sandbox' && S.site !== 'pick' && (!a.autoDug || (a.autoDug !== true && S.t > a.autoDug))) {
    const plan = queenPlan(S.home.x);
    if (!plan) { // nowhere to dig here: she goes looking again
      a.autoDug = S.t + 30; S.site = 'scout'; S.scout = { until: S.t + DAY * 0.2, best: null, bs: -99, x0: S.home.x + (R() < 0.5 ? -15 : 15), next: 0 };
      toast('Too many roots or rocks here. Your queen is looking for softer ground.', 'bad', undefined, a);
      return;
    }
    const first = !a.autoDug; a.autoDug = S.t + 40; // re-plan later if the plan gets used up and she's still outside
    for (const k of plan) S.digs.add(k); S.qDigs = plan;
    computeDigReach && computeDigReach();
    if (first) toast('Your queen is digging her founding chamber. Mark your own tunnels with Dig and she\'ll follow yours instead.', 'fact', undefined, a);
  }
  if (!nW && !tend && S.digs.size) { if (JOBS.dig(a)) { a.goal = 'Digging her founding chamber'; return; } }
  if (!home && !stay && (a.y < surf(a.x) || a.seekDeep < S.t)) {
    a.seekDeep = S.t + 20;
    const area = bfsArea(a.x, a.y, 1200, false);
    let best = null; for (const k of area) { const y = KY(k), x = KX(k); if (Math.abs(x - S.home.x) <= 14 && y >= surf(x) + 1 && (!best || y > KY(best))) best = k; } // only near home, never a rival's nest
    if (best && best !== K(a.x, a.y) && goTo(a, (x, y, k) => k === best, null, 3000)) { a.goal = 'Seeking a safe spot underground'; return; }
  }
  // she rests on a floor, never clinging to a ceiling or wall: in the royal chamber, on its floor near the middle
  if (!(stay && !home) && S.site !== 'pick' && S.site !== 'scout' && a.y >= surf(a.x)) { if (queenSettle(a, home)) return; }
  // lay eggs
  a.goal = 'Laying eggs';
  if (a.layT0 === undefined) a.layT0 = S.t;
  const el = S.t - a.layT0; a.layT0 = S.t;
  if (a.y >= surf(a.x) && (!winter() || (typeof upgOn === 'function' && upgOn('fat')))) {
    a.lay -= el * 5 / BIO * (winter() ? 0.5 : 1) * (sm('lay') || 1) * (hasTrait('fertile') ? 1.25 : 1) * (qroom ? 1.3 : 1) * openR('queen') * (S.cfg.layMul || 1) * perkM('lay');
    const cap = 6 + S.nurseryCap + Math.floor(workers().length / 4);
    const founding = workers().length === 0 && S.colony.reserve > 0;
    const famine = !founding && workers().length > 6 && S.tot.food < Math.max(3, S.ants.length * 0.15);
    if (famine) a.lay = Math.max(a.lay, 0.5); // real queens cut back laying when food runs short
    if (a.lay <= 0 && S.brood.length < cap && (a.hunger > 35 || founding) && !(typeof growthBlocked === 'function' && growthBlocked())) {
      a.lay = 1;
      if (founding) S.colony.reserve -= 9;
      S.brood.push({ id: nextId++, stage: 'egg', x: a.x, y: a.y, t: 0, hunger: 80, fed: 0, carried: null, royal: S.colony.royals > 0 });
      if (S.colony.royals > 0) S.colony.royals--;
      S.stats.eggs++; unlock('egg'); unlock('queen');
      if (founding) unlock('found');
      a.act = { t: 2 };
      return;
    }
  }
  if (tend) a.goal = 'Caring for her brood';
  a.act = { t: 1.5 };
}
function queenSettle(a, qroom) {
  const onFloor = SOLID[getT(a.x, a.y + 1)], inRoom = qroom && qroom(K(a.x, a.y));
  if (onFloor && (!qroom || inRoom) && (a.qSpot === K(a.x, a.y) || !qroom)) return false;
  if (a.qNext && S.t < a.qNext) return false; a.qNext = S.t + 4;
  const area = bfsArea(a.x, a.y, 900, false); let cx = 0, n = 0;
  if (qroom) for (const k of area) if (qroom(k)) { cx += KX(k); n++; }
  cx = n ? cx / n : a.x;
  let best = null, bs = 1e9;
  for (const k of area) { const x = KX(k), y = KY(k); if (!SOLID[getT(x, y + 1)] || getT(x, y) !== T.AIR) continue; if (qroom ? !qroom(k) : (Math.abs(x - a.x) > 6 || Math.abs(y - a.y) > 4)) continue;
    const s = Math.abs(x - cx) * (qroom ? 1 : 0.5) + Math.abs(y - a.y) * (qroom ? 0.05 : 1) + (S.brood.some(b => b.x === x && b.y === y) ? 0.3 : 0); if (s < bs) { bs = s; best = k; } }
  if (!best) return false;
  a.qSpot = best; if (best === K(a.x, a.y)) return false;
  if (goTo(a, (x, y, k) => k === best, null, 3000)) { a.goal = qroom ? 'Settling in the royal chamber' : 'Finding solid ground'; return true; }
  return false;
}
function alateBrain(a) {
  if (a.flying) return;
  const sum = matingDay(); // one warm spring day (seasons.js)
  const alates = S.ants.filter(o => o.caste === 'alate');
  if (sum && alates.length >= (S.mode === 'challenge' ? 2 : 1)) {
    if (a.y < surf(a.x)) { a.flying = true; a.goal = 'Mating flight!'; return; }
    if (goTo(a, (x, y) => y < surf(x), null, 9000)) { a.goal = 'Heading out for the mating flight'; return; }
  }
  if (S.roomCount.court > 0 && S.rooms.get(K(a.x, a.y)) !== 'court' && goTo(a, (x, y, k) => roomOf(k) === 'court', null, 8000)) { a.goal = 'Going to the royal court'; return; }
  a.goal = 'Waiting for the spring mating flight'; wander(a);
}
function updateFlyers(dt) {
  for (const a of S.ants) if (a.flying) {
    a.py -= dt * 3; a.px += Math.sin(S.t * 3 + a.id) * dt * 2;
    if (a.py < surf(Math.round(a.px)) - 40) { a.dead = true; S.stats.flights++; unlock('nuptial'); toast('A young queen flew off to start a new colony!', 'good'); }
  }
}

// ---------- brood ----------
function updateBrood(dt) {
  const q = queen(), nW = workers().length, mod = 1 / (sm('brood') || 1);
  for (const b of S.brood) {
    if (b.dead) continue;
    const bm = broodMult(b.stage, S.rooms.get(K(b.x, b.y)), b.x, b.y);
    let rate = dt / BIO * bm * mod * (winter() ? ((typeof upgOn === 'function' && upgOn('fat')) ? 0.5 : S.thatch && S.thatch.length ? 0.3 : 0) : 1) * (S.colony.health < 40 ? 0.7 : 1) * perkM('brood');
    if (nW === 0) rate *= 1.5;
    if (b.stage === 'egg') { b.t += rate; if (b.t > 0.6) { b.stage = 'larva'; b.t = 0; b.hunger = 70; unlock('larva'); } }
    else if (b.stage === 'larva') {
      b.hunger -= dt * 100 / (1.4 * BIO) * (winter() ? 0.2 * BIO / DAY : 1) * (hasTrait('hardy') ? 0.8 : 1);
      if (nW < 3 && q && S.colony.reserve > 0 && b.hunger < 50 && dist(b.x, b.y, q.x, q.y) < 4) { b.hunger += 45; b.fed += 1; S.colony.reserve -= 3; }
      if (b.hunger > 20) b.t += rate;
      if (b.hunger <= 0) { b.starve = (b.starve || 0) + dt; if (b.starve > BIO * 0.5) { b.dead = true; itemAdd(K(b.x, b.y), 'w'); continue; } }
      else b.starve = 0;
      const need = b.royal ? 1.6 : 1.0;
      if (b.t > need && b.fed >= (b.royal ? 5 : nW === 0 ? 1 : 2)) { b.stage = 'pupa'; b.t = 0; unlock('pupa'); }
    } else if (b.stage === 'pupa') {
      b.t += rate;
      if (b.t > 0.6) {
        b.dead = true;
        let caste = 'worker';
        const soldiers = S.ants.filter(a => a.caste === 'soldier').length;
        if (b.royal) caste = 'alate';
        else if (nW >= 6 && b.fed >= 2 && soldiers < (S.colony.soldier / 100) * (nW + soldiers)) caste = 'soldier'; // well-fed larvae fill the soldier share
        else { const c2 = pickCaste(nW); if (c2 && (c2 !== 'major' || spendFood(4))) caste = c2; }
        const a = makeAnt(caste, b.x, b.y, { nanitic: nW < 4 && S.stats.born < 6 && caste === 'worker' });
        if (CASTES[caste]) { casteStats(a); a.hp = a.maxHp; if (!S.warned?.['c_' + caste]) { (S.warned ||= {})['c_' + caste] = 1; toast('Your first ' + CASTES[caste].name.toLowerCase() + ' has hatched!', 'good', undefined, a); } }
        else a.job = nW < 4 ? 'forage' : pick(['forage', 'forage', 'dig', 'nurse', 'haul']);
        a.hunger = 70;
        antLog(a, a.caste === 'alate' ? 'Hatched as a winged young queen' : 'Hatched' + (S.rooms.get(K(b.x, b.y)) ? ' in the ' + ROOMS[S.rooms.get(K(b.x, b.y))].name.toLowerCase() : ''));
        if (a.nanitic) unlock('nanitic');
        if (caste === 'soldier') unlock('caste');
        if (caste === 'alate') toast('A winged young queen has hatched! Tap her, or look under Coming up, to send her off.', 'good', undefined, a);
        S.stats.born++; S.today.born++;
        if (b.carried) { b.carried.cb = null; }
      }
    }
  }
  S.brood = S.brood.filter(b => !b.dead);
}

// ---------- discovery, facts, toasts ----------
function discoverNear(x, y, r) {
  for (const e of S.ents) {
    if (e.found || Math.abs(e.x - x) > r || Math.abs(e.y - y) > r) continue;
    if (e.y >= surf(e.x) && !seen(e.x, e.y) && tAt(e.x, e.y) !== T.AIR) continue;
    if (dist(e.x, e.y, x, y) <= r) discover(e);
  }
}
function discover(e) {
  e.found = true;
  if (e.food) { S.stats.found++; if (!S.firstFood) { S.firstFood = 1; toast('A scout found ' + e.name.toLowerCase() + '! Foragers will follow her trail.', 'good', undefined, e); } }
  if (e.fact) unlock(e.fact);
  if (e.def && e.def.hostile && !S.warned?.[e.kind]) { (S.warned ||= {})[e.kind] = 1; toast('Danger: a' + (/^[aeiou]/i.test(e.def.name) ? 'n ' : ' ') + e.def.name.toLowerCase() + ' is nearby!', 'bad', undefined, e); }
}
function unlock(id, p = 1) {
  if (S.facts.has(id) || !FACT[id] || R() > p) return;
  S.facts.add(id); S.newFacts++; if (typeof addResearch === 'function') addResearch(4);
  S.factQ ||= []; S.factQ.push(id);
  if (S.factQ.length === 1) setTimeout(() => { const q = S.factQ || []; S.factQ = []; if (!q.length) return;
    if (q.length === 1) toast('New Antpedia page: ' + FACT[q[0]].t, 'fact', q[0]);
    else toast(q.length + ' new Antpedia pages: ' + q.slice(0, 2).map(i => FACT[i].t).join(', ') + (q.length > 2 ? ' and ' + (q.length - 2) + ' more' : ''), 'fact', q[0]); }, 600);
}

// ---------- colony bookkeeping (each game second) ----------
function colonyTick() {
  const tot = { s: 0, p: 0, e: 0, f: 0, l: 0, w: 0, c: 0, d: 0 };
  const bad = { n: 0 }; let midCount = 0;
  for (const [k, o] of S.items) {
    const r = roomOf(k);
    for (const c in o) { tot[c] = (tot[c] || 0) + o[c]; if ((c === 'w' || c === 'c') && r !== 'midden' && KY(k) >= surf(KX(k))) bad.n += o[c]; if ((c === 'w' || c === 'c') && r === 'midden') midCount += o[c]; }
    // corpses and trash left in tunnels slowly break down
    if (r !== 'midden') { if (o.c && R() < 0.0015 * o.c) { o.c--; if (!o.c) delete o.c; } if (o.w && R() < 0.001 * o.w) { o.w--; if (!o.w) delete o.w; } }
    // spoilage of meat
    if (o.p && R() < 0.0015 * o.p) { o.p--; o.w = (o.w || 0) + 1; if (!o.p) delete o.p; unlock('spoil'); }
    // fungus gardens turn leaves into fungus
    if (r === 'garden' && o.l && R() < 0.02 * openF(k)) { o.l--; if (!o.l) delete o.l; o.f = (o.f || 0) + 2; unlock('fungus'); }
  }
  tot.food = tot.s + tot.p + tot.e + tot.f + (tot.b || 0) * 1.5 + (tot.j || 0) * 1.5; tot.food = Math.round(tot.food);
  tot.eggs = S.brood.filter(b => b.stage === 'egg').length;
  tot.larvae = S.brood.filter(b => b.stage === 'larva').length;
  tot.pupae = S.brood.filter(b => b.stage === 'pupa').length;
  if (typeof upgTotals === 'function') upgTotals(tot);
  S.tot = tot; S.midCount = midCount;
  if (!S.demo && S.mode !== 'challenge' && workers().length > 8 && tot.food < Math.max(4, S.ants.length * 0.12) && S.t - (S.famineWarn || -1e9) > DAY) {
    S.famineWarn = S.t; const lk = [...S.rooms].find(([, r]) => r === 'store');
    toast('Food is running low! The queen is laying fewer eggs. Send more ants to forage (Jobs), or look for new food further out.', 'bad', undefined, lk ? { x: KX(lk[0]), y: KY(lk[0]) } : undefined);
  }
  { const q = queen(); const nurses = S.ants.filter(a => a.caste === 'worker' && a.job === 'nurse').length;
    S.needNurse = (nurses < 1 + tot.larvae / 6) && (S.brood.some(b => b.stage === 'larva' && b.hunger < 45) || (q && q.hunger < 45)); }
  // health
  const h = S.colony;
  S.badN = bad.n; h.health = clamp(h.health + (bad.n ? -Math.min(bad.n, 25) * 0.0035 : 0.08), 0, 100);
  if (S.roomCount && S.roomCount.midden > 0) { const capM = S.roomCount.midden * ROOMS.midden.cap, pM = capM ? S.midCount / capM : 0; if (pM >= 0.8 && !S.midWarn80 && !S.demo) { S.midWarn80 = 1; const mk = [...S.rooms].find(([, r]) => r === 'midden'); toast('The midden is ' + Math.round(pM * 100) + '% full. Paint more Midden next to it, or tap the midden and choose Empty midden.', 'bad', undefined, mk ? { x: KX(mk[0]), y: KY(mk[0]) } : undefined); } else if (pM < 0.6) { S.midWarn80 = 0; S.midWarn = 0; } }
  if (S.midFree <= 0 && S.roomCount && S.roomCount.midden > 0 && bad.n > 3 && !S.midWarn) { S.midWarn = 1; { const mk = [...S.rooms].find(([, r]) => r === 'midden'); toast('The midden is full. Make it bigger, or tap it and choose Empty midden, to keep the nest clean.', 'bad', undefined, mk ? { x: KX(mk[0]), y: KY(mk[0]) } : undefined); } }
  if (bad.n > 4) unlock('health');
  // rooms summary
  const rc = {}, broodAt = new Map(); let nurseCap = 0, spoilFree = 0, gardenFree = 0, foodFree = 0, midFree = 0;
  for (const b of S.brood) broodAt.set(K(b.x, b.y), (broodAt.get(K(b.x, b.y)) || 0) + 1);
  for (const [k, r] of S.rooms) {
    if (!roomOf(k)) continue;
    rc[r] = (rc[r] || 0) + 1;
    if (r === 'nursery') nurseCap += ROOMS.nursery.brood;
    if (r === 'spoil') spoilFree += ROOMS.spoil.cap - itemTotal(k);
    if (r === 'garden') gardenFree += ROOMS.garden.cap - itemTotal(k);
    if (r === 'store' || r === 'queen' || r === 'honey' || r === 'granary') foodFree += ROOMS[r].cap - itemTotal(k);
    if (r === 'midden') midFree += ROOMS.midden.cap - itemTotal(k);
  }
  S.foodFree = foodFree; S.midFree = midFree;
  for (const r in ROOMS) rc[r] = rc[r] || 0;
  S.roomCount = rc; S.broodAt = broodAt; S.nurseryCap = nurseCap; S.spoilFree = spoilFree; S.gardenFree = gardenFree; S.hasBarracks = rc.barracks > 0;
  S.nurseryFree = nurseCap - S.brood.filter(b => S.rooms.get(K(b.x, b.y)) === 'nursery').length;
  computeDigReach();
  // pheromone decay
  const phd = (typeof upgOn === 'function' && upgOn('scent')) ? 0.986 : 0.975;
  for (const [k, v] of S.pher) { const nv = v * phd; if (nv < 0.03) S.pher.delete(k); else S.pher.set(k, nv); }
  // food adjacency for foragers
  S.foodAdj = new Map(); S.foodAdjP = new Map();
  S.stems = new Set(); for (const e of S.ents) if (e.kind === 'flower' && !e.dead && e.h > 1) { const g = flState(e).g || 0; for (let y = Math.max(e.y + 1, Math.ceil(e.base + 1 - (e.base - e.y + 0.65) * g)); y <= e.base && g > 0.2; y++) S.stems.add(K(e.x, y)); } // only as high as the stem has grown
  for (const e of S.ents) {
    if (!e.food || !e.found || e.dead || e.amt < 1) continue;
    if (e.kind === 'tree' && !sm('fungus')) continue;
    for (const [dx, dy] of e.kind === 'carcass' ? [[0, 0], ...N8, [2, 0], [-2, 0], [2, -1], [-2, -1]] : [[0, 0], ...N8]) { const x = e.x + dx, y = e.y + dy; if (walk(x, y, false)) { S.foodAdj.set(K(x, y), e); if (e.food !== 's' && e.food !== 'l') S.foodAdjP.set(K(x, y), e); } }
  }
}
// which dig marks an ant can actually get to: touching open ground, or chained to one that does
function computeDigReach() {
  const ok = new Set(), q = [];
  for (const k of [...S.digs]) { const x = KX(k), y = KY(k); if (!DIGT[tAt(x, y)] && seen(x, y)) { S.digs.delete(k); if (tAt(x, y) === T.ROCK && hasTech('chewer') && S.chews && !rockShut(k, x, y)) S.chews.add(k); } } // revealed as open space or rock
  for (const k of S.digs) { const x = KX(k), y = KY(k); if (N4.some(([dx, dy]) => walk(x + dx, y + dy, false) && seen(x + dx, y + dy))) { ok.add(k); q.push(k); } }
  while (q.length) { const k = q.pop(), x = KX(k), y = KY(k); for (const [dx, dy] of N4) { const nk = K(x + dx, y + dy); if (S.digs.has(nk) && !ok.has(nk)) { ok.add(nk); q.push(nk); } } }
  S.digOK = ok;
}
function foodAdjInit() { S.digOK = new Set(); S.foodAdj = new Map(); S.foodAdjP = new Map(); S.foodFree = 0; S.midFree = 0; S.midCount = 0; S.roomCount = {}; for (const r in ROOMS) S.roomCount[r] = 0; S.broodAt = new Map(); S.nurseryCap = 0; S.nurseryFree = 0; S.spoilFree = 0; S.gardenFree = 0; }

// ---------- time & weather ----------
function newDay() {
  deadwoodDay(); wormsDay(); bushesDay(); canopyDay();
  S.yday = S.today; S.today = { in: 0, eat: 0, born: 0, died: 0 }; dailyLog();
  const sea = season();
  if (S.day % 24 === 18) { toast('Winter is here. Ants slow down and the queen rests. Hope the larder is full!', 'bad'); unlock('winter'); }
  if (S.day % 24 === 0 && S.day > 0) { S.stats.winters++; toast('Spring! The colony wakes up.', 'good'); }
  if (sea === 0 && S.day % 24 === 0) {}
  if (S.day % 24 === 18 && S.roomCount.winterhall) toast('Resting ants will gather in the winter hall.', 'fact');
  const p = [0.35, 0.18, 0.35, 0.12][sea] * (S.cfg.noRain || S.drought ? 0 : 1);
  if (!S.rain && R() < p && S.day > 3) startRain((sea === 3 ? DAY : BIO) * (0.25 + R() * 0.45), sea === 3);
  if (S.colony.health < 40) toast('The nest is dirty and ants are getting sick. Build a midden and keep it tidy.', 'bad');
  lateDaily();
  if (typeof modeDaily === 'function') modeDaily();
}
function startRain(len, snow) {
  S.rain = { until: S.t + len, snow: !!snow, start: S.t };
  S.rainTold = (S.rainTold || 0) + (snow ? 0 : 1);
  toast(snow ? 'It\'s snowing.' : S.rainTold <= 2 ? 'Rain is coming! Water may flood low tunnels. Build walls to block entrances.' : 'Rain is coming.', snow ? '' : S.rainTold <= 2 ? 'bad' : '');
  if (!snow) unlock('rain');
}
function weatherTick(dt) {
  if (!S.rain) return;
  if (S.t > S.rain.until) { if (!S.rain.snow) { S.stats.rainSurvived++; S.lastRainEnd = S.t; } S.rain = null; return; }
  if (S.rain.snow) return;
  const n = dt * 7 * (S.rain.heavy || 1);
  for (let i = 0; i < n || (i === 0 && R() < n); i++) {
    const x = Math.round(S.home.x + (R() - 0.5) * 140);
    if (S.awnX && S.awnX.has(x)) continue; // the leaf canopy keeps the rain off
    let y = surf(x) - 28;
    while (y < surf(x) + 2) { const t = tAt(x, y); if (t !== T.AIR && t !== T.LEAF && t !== T.WOOD) break; y++; }
    addWater(x, y - 1, 0.22);
  }
}

// ---------- main step ----------
let secAcc = 0;
function simStep(dt) {
  pathBudget = Math.min(14000, Math.max(-28000, pathBudget) + 14000);
  const prevDay = S.day;
  S.t += dt; S.day = Math.floor(dayOf(S.t));
  if (S.day !== prevDay) newDay();
  updateAnts(dt);
  updateFlyers(dt);
  updateBrood(dt);
  updateCreatures(dt);
  wormsStep(dt);
  canopyStep(dt);
  weatherTick(dt);
  lateStep(dt);
  S.wTick = (S.wTick || 0) + 1;
  if (S.wTick % 2 === 0) waterUpdate();
  secAcc += dt;
  if (secAcc >= 1) {
    secAcc -= 1;
    colonyTick(); nestTick(); progressTick(); histTick(); trafficDecay(); allocateJobs(); waterSoak(S.rain && !S.rain.snow); soilTick(); litterTick(); deadwoodTick(); curioTick(); canopyTick(); growthTick(); floatTick(); lateTick(); worldTick();
    if (typeof modeTick === 'function') modeTick();
  }
  stepParts(dt);
  for (const f of S.fx) f.t -= dt;
  S.fx = S.fx.filter(f => f.t > 0);
}
function onQueenDeath() {
  { const q0 = S.ants.find(a => a.caste === 'queen'); toast('The queen has died. Without her, no new eggs can be laid.', 'bad', undefined, q0 ? { x: q0.x, y: q0.y } : S.home); }
  if (S.mode !== 'sandbox') setTimeout(() => endGame(false, 'The queen died. A colony cannot survive without its queen.'), 1200);
}
