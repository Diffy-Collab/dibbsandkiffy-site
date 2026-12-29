// nest.js — special rooms (brood sorting, storage, comfort) and buildables:
// door-head gates, thatch domes, air chimneys, pebble barricades, living bridges,
// a scent beacon, leaf canopies and dew collectors.
'use strict';
let bfsCreature = false, bfsBig = false;           // set while a creature plans a path: barricades and shut gates block it

function nestInit() {
  S.gates ||= new Set(); S.pebbles ||= new Set(); S.bridges ||= new Set(); S.awnings ||= new Set();
  S.thatch ||= []; S.chimneys ||= []; S.dews ||= []; S.beacon ||= null;
  S.blockSet ||= new Set(); S.awnX ||= new Set();
}

// ---------- brood rooms ----------
const BROODROOM = { nursery: 1, sun: 1, eggs: 1, pupae: 1 };
function broodMult(stage, room, x, y) {
  if (room === 'nursery') return 1.4;
  if (room === 'sun') return !isNight() && y - surf(x) <= 6 ? 1.7 : 1.05;
  if (room === 'eggs') return stage === 'egg' ? 1.7 : 1;
  if (room === 'pupae') return stage === 'pupa' ? 1.7 : 1;
  return 1;
}
function bestFreeMult(stage) {
  let m = 1; const f = S.broodFree || {};
  if (f.nursery > 0) m = Math.max(m, 1.4);
  if (f.sun > 0 && !isNight()) m = Math.max(m, 1.7);
  if (f.eggs > 0 && stage === 'egg') m = 1.7;
  if (f.pupae > 0 && stage === 'pupa') m = 1.7;
  return m;
}
// nurses: carry a piece of brood to a better room for its stage
function sortBrood(a) {
  if (!S.broodFree) return false;
  const cur = b => broodMult(b.stage, S.rooms.get(K(b.x, b.y)), b.x, b.y);
  const loose = S.brood.filter(b => !b.carried && cur(b) + 0.01 < bestFreeMult(b.stage));
  if (!loose.length) return false;
  const ks = new Set(loose.map(b => K(b.x, b.y)));
  return goTo(a, (x, y, k) => ks.has(k), () => {
    const b = S.brood.find(b => b.x === a.x && b.y === a.y && !b.carried && cur(b) + 0.01 < bestFreeMult(b.stage));
    if (!b) return;
    const m0 = cur(b);
    b.carried = a; a.cb = b;
    if (!goTo(a, (x, y, k) => { const r = roomOf(k); return r && BROODROOM[r] && (S.broodAt.get(k) || 0) < ROOMS[r].brood && broodMult(b.stage, r, x, y) > m0 + 0.01; }, () => { b.carried = null; a.cb = null; unlock('nurse'); }, 6000)) { b.carried = null; a.cb = null; }
    else a.goal = 'Carrying brood to a better room';
  }, 6000) ? (a.goal = 'Sorting the brood', true) : false;
}

// ---------- once a second ----------
function nestTick() {
  nestInit();
  // free brood space per room type
  const free = { nursery: 0, sun: 0, eggs: 0, pupae: 0 }; let cap = 0;
  for (const [k, r] of S.rooms) { if (!BROODROOM[r] || !roomOf(k)) continue; const c = ROOMS[r].brood; cap += c; free[r] += c - (S.broodAt.get(k) || 0); }
  S.broodFree = free; S.nurseryCap = cap;
  // Antpedia pages for the special rooms
  const rc = S.roomCount || {};
  if (rc.honey && S.tot.s > 4) unlock('repletes', 0.05);
  if ((rc.sun || rc.eggs || rc.pupae) && S.brood.length) unlock('broodsort', 0.03);
  if (rc.winterhall && winter()) unlock('overwinter', 0.05);
  // aphid barns make honeydew once the colony has met aphids
  const knowsAphids = S.facts.has('aphid') || S.facts.has('rootaphid');
  for (const [k, r] of S.rooms) if (r === 'barn' && roomOf(k) && knowsAphids && itemTotal(k) < ROOMS.barn.cap && R() < 0.005 * openF(k) * ((typeof upgOn === 'function' && upgOn('acid')) ? 0.7 : 1)) { itemAdd(k, 's'); S.stats.honey++; }
  // gates shut when it rains or an enemy is close
  const raining = S.rain && !S.rain.snow;
  let threat = false;
  if (S.gates.size) for (const e of S.ents) if (e.def && e.def.hostile && !e.dead) for (const k of S.gates) if (Math.abs(e.x - KX(k)) < 18 && Math.abs(e.y - KY(k)) < 18) { threat = true; break; }
  // each gate can be left to decide for itself, or be told to stay open or shut
  const modes = gateModes(), was = S.gateClosed || new Set(); S.gateWhy = raining ? 'rain' : threat ? 'enemy' : null; S.gateClosed = new Set();
  for (const k of S.gates) if (modes[k] === 'shut' || (modes[k] !== 'open' && (raining || threat))) { S.gateClosed.add(k); if (!was.has(k)) { removeWater(KX(k), KY(k)); setWaterTile(KX(k), KY(k), false); } }
  S.gateShut = S.gateClosed.size > 0;
  S.blockSet = new Set(S.pebbles); for (const k of S.gateClosed) S.blockSet.add(k);
  S.awnX = new Set([...S.awnings].map(k => KX(k)));
  // air chimneys keep the nest fresh and dry out soaked soil around them
  if (S.chimneys.length) {
    S.colony.health = Math.min(100, S.colony.health + 0.02 * Math.min(2, S.chimneys.length));
    for (const c of S.chimneys) for (const [k, w] of S.wet) { const x = KX(k), y = KY(k); if (Math.abs(x - c.x) <= 10 && y >= surf(x) && y - surf(x) <= 14) setWet(x, y, w - 0.012); }
  }
  // dew collectors: each morning they dampen the soil around them
  if (S.dews.length) { const td = tod(); if (td > 0.04 && td < 0.2) for (const d of S.dews) if (d.day !== S.day) { d.day = S.day; for (let dx = -6; dx <= 6; dx++) { const x = d.x + dx, y = surf(x); if (permOf(getT(x, y))) setWet(x, y, Math.min(1, wetAt(x, y) + 0.45)); } d.drops = 1; } }
}
function nearDew(x) { return S.dews && S.dews.some(d => Math.abs(d.x - x) < 18); }
function thatchAt(x) { return S.thatch && S.thatch.some(t => Math.abs(t - x) <= 4); }
function covered(x, y) { if (!S.awnings || !S.awnings.size) return false; for (let i = 0; i <= 6; i++) if (S.awnings.has(K(x, y - i))) return true; return false; }

// ---------- build tool entries ----------
Object.assign(BUILDS, {
  gate: ['Door-head gate', null, 'Tap a tunnel up to 3 wide (4 food). Shield-headed guards plug it when rain or enemies come. Water and enemies can\'t pass; your ants can. Tap a finished gate to hold it open or shut.'],
  thatch: ['Thatch dome', null, 'Tap an ant hill (12 food). Twigs and needles shed rain off the entrance and keep brood growing a little in winter.'],
  chimney: ['Air chimney', null, 'Tap the ground above your nest (6 food). Fresh air keeps the colony healthy and dries soaked soil nearby.'],
  pebble: ['Pebble barricade', null, 'Paint over tunnels or paths. Enemies can\'t get through. Your ants climb over, a little slower.'],
  bridge: ['Living bridge', null, 'Paint across gaps or water. Ants link their bodies so others can walk across.'],
  beacon: ['Scent beacon', null, 'Tap anywhere above ground. Scouts search around it first. Tap it again to remove it.'],
  awning: ['Leaf canopy', null, 'Drag from one end to the other above ground, and workers build one long roof. Ants underneath are hidden from birds and kept dry. Start on an old one to make it longer.'],
  dew: ['Dew collector', null, 'Tap the ground (8 food). Catches morning dew that dampens the soil, and keeps nearby flowers making nectar in droughts.'],
});
BUILDS.rm[2] = 'Paint over anything you built to remove it.';
const NEST_TAP = { gate: 1, thatch: 1, chimney: 1, beacon: 1, dew: 1 };
function nestApply(x, y, erase) {
  const k = K(x, y), t = getT(x, y);
  if (buildType === 'rm' || erase) { for (const s of [S.pebbles, S.bridges, S.awnings, S.gates]) s.delete(k); if (S.decor) S.decor = S.decor.filter(d => !(Math.abs(d.x - x) <= ((d.s || 1) >> 1) && y <= d.y + 1 && y >= d.y - Math.max(1, (d.s || 1) - 1)) || haulKeep(d)); S.chimneys = S.chimneys.filter(c => !(Math.abs(c.x - x) <= 1 && Math.abs(gtop(c.x) - 1 - y) <= 2)); S.dews = S.dews.filter(d => !(Math.abs(d.x - x) <= 1 && Math.abs(gtop(d.x) - 1 - y) <= 2)); S.thatch = S.thatch.filter(tx => !(Math.abs(tx - x) <= 3 && Math.abs(gtop(tx) - y) <= 4)); if (S.beacon && Math.abs(S.beacon.x - x) <= 1 && Math.abs(S.beacon.y - y) <= 2) S.beacon = null; return true; }
  if (buildType === 'pebble') { if (t === T.AIR) { S.pebbles.add(k); unlock('pebbles'); } return true; }
  if (buildType === 'bridge') { if (t === T.AIR || t === T.WATER) { S.bridges.add(k); unlock('bridge'); } return true; }
  if (buildType === 'awning') { if (t === T.AIR && y < surf(x)) { S.awnings.add(k); unlock('awning'); } return true; }
  return false;
}
function nestTap(x, y) {
  if (buildType === 'leafnest') { leafNestTap(x, y); return; }
  const t = getT(x, y), s = landTop(x);
  if (buildType === 'gate') {
    if (t !== T.AIR && t !== T.WATER) { toast('Tap an open tunnel or entrance.'); return; }
    if (S.gates.has(K(x, y))) return; const span = gateSpan(x, y); if (!span) { toast('This opening is too wide to guard. Pick a spot no more than 3 ants wide.'); return; }
    if (!spendFood(4)) { toast('A door-head gate needs 4 food from your stores.', 'bad'); return; }
    for (const k of span) S.gates.add(k); toast('Door-head gate built. It shuts when rain or enemies come. Tap it to take control.', 'good'); unlock('doorhead');
  } else if (buildType === 'thatch') {
    let m = 0; for (let dx = -4; dx <= 4; dx++) m += S.mounds[x + dx] || 0;
    if (!m) { toast('Tap an ant hill: thatch is piled over a nest entrance.'); return; }
    if (thatchAt(x)) { toast('This hill already has a thatch dome.'); return; }
    if (!spendFood(12)) { toast('A thatch dome needs 12 food from your stores.', 'bad'); return; }
    S.thatch.push(x); toast('Thatch dome built. Rain runs off it, and it keeps the nest a little warmer in winter.', 'good'); unlock('thatch');
  } else if (buildType === 'chimney') {
    if (s >= WL) { toast('Pick dry ground.'); return; }
    if (S.chimneys.some(c => Math.abs(c.x - x) < 6)) { toast('Too close to another chimney.'); return; }
    if (!spendFood(6)) { toast('An air chimney needs 6 food from your stores.', 'bad'); return; }
    S.chimneys.push({ x }); toast('Air chimney built. Fresh air flows into the nest.', 'good'); unlock('chimney');
  } else if (buildType === 'beacon') {
    if (y >= s) { toast('Place the beacon above ground.'); return; }
    if (S.beacon && Math.abs(S.beacon.x - x) <= 1) { S.beacon = null; toast('Scent beacon removed.'); return; }
    S.beacon = { x, y: s - 1 }; toast('Scent beacon placed. Scouts will search around it first.', 'good'); unlock('trail');
  } else if (buildType === 'dew') {
    if (s >= WL) { toast('Pick dry ground.'); return; }
    if (!spendFood(8)) { toast('A dew collector needs 8 food from your stores.', 'bad'); return; }
    S.dews.push({ x, day: -1 }); toast('Dew collector built. Watch for dew each morning.', 'good');
  }
}

// ---------- drawing ----------
function drawNest(tx0, tx1, ty0, ty1) {
  const z = cam.z, vis = (x, y) => x >= tx0 - 3 && x <= tx1 + 3 && y >= ty0 - 6 && y <= ty1 + 3;
  // kept aphids in barns
  if (z >= 8 && (S.facts.has('aphid') || S.facts.has('rootaphid'))) for (const [k, r] of S.rooms) { if (r !== 'barn') continue; const x = KX(k), y = KY(k); if (!vis(x, y) || !roomOf(k) || !solid(x, y + 1)) continue; const top = S._crest && S._crest.get(k), yy = top !== undefined ? top - 0.08 : y + 0.85; artAphid(wsx(x + 0.3), wsy(yy), z * 1.1, 1); artAphid(wsx(x + 0.72), wsy(yy + 0.03), z * 1.1, -1); }
  // pebble barricades
  for (const k of S.pebbles) { const x = KX(k), y = KY(k); if (!vis(x, y)) continue;
    for (let i = 0; i < 5; i++) { const px = x + 0.18 + hash(x, y + i, 51) * 0.64, py = y + 0.85 - (i > 2 ? 0.32 : 0) - hash(x, i, 52) * 0.15, r = 0.15 + hash(y, i, 53) * 0.1;
      gEll(wsx(px), wsy(py), r * z, r * z * 0.8, 0, '#c8c3ba', '#6f6a63'); } }
  // living bridges: a chain of linked ants
  if (S.bridges.size) for (const k of S.bridges) { const x = KX(k), y = KY(k); if (!vis(x, y)) continue;
    const col = antColor({}), sx = wsx(x), sy = wsy(y + 0.7);
    for (let i = 0; i < 3; i++) { const bx = sx + (i + 0.5) * z / 3, wob = Math.sin(S.t * 3 + x + i) * z * 0.02;
      ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(bx, sy + wob, z * 0.15, z * 0.08, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(bx + z * 0.13, sy + wob, z * 0.05, 0, TAU); ctx.fill();
      line([bx - z * 0.05, sy + wob, bx - z * 0.1, sy + z * 0.14], Math.max(1, z * 0.03), col); line([bx + z * 0.05, sy + wob, bx + z * 0.08, sy + z * 0.14], Math.max(1, z * 0.03), col); } }
  // leaf canopies
  for (const k of S.awnings) { const x = KX(k), y = KY(k); if (!vis(x, y)) continue;
    const lx = wsx(x + 0.5), ly = wsy(y + 0.3), tilt = (hash(x, y, 7) - 0.5) * 0.25;
    ctx.save(); ctx.translate(lx, ly); ctx.rotate(tilt);
    ctx.fillStyle = '#3f9a45'; ctx.beginPath(); ctx.moveTo(-z * 0.85, z * 0.05); ctx.quadraticCurveTo(0, -z * 0.5, z * 0.85, z * 0.05); ctx.quadraticCurveTo(0, z * 0.22, -z * 0.85, z * 0.05); ctx.fill();
    ctx.fillStyle = '#66bb6a'; ctx.beginPath(); ctx.moveTo(-z * 0.7, 0); ctx.quadraticCurveTo(0, -z * 0.38, z * 0.7, 0); ctx.quadraticCurveTo(0, -z * 0.08, -z * 0.7, 0); ctx.fill();
    line([-z * 0.8, z * 0.04, z * 0.8, z * 0.04], Math.max(1, z * 0.04), '#2e7d32');
    for (const sx of [-0.45, -0.1, 0.25, 0.55]) line([sx * z, z * 0.03, sx * z + z * 0.12, -z * 0.18], Math.max(1, z * 0.02), 'rgba(30,90,35,.6)');
    ctx.restore(); }
  // door-head gates: a big flat-headed ant plugs the hole when shut
  for (const k of S.gates) { const x = KX(k), y = KY(k); if (!vis(x, y)) continue;
    const cx = wsx(x + 0.5), cy = wsy(y + 0.5);
    if (S.gateShut) { gEll(cx, cy, z * 0.46, z * 0.46, 0, '#8d5a3a', '#3e2414'); ctx.strokeStyle = 'rgba(30,15,5,.6)'; ctx.lineWidth = Math.max(1, z * 0.04); ctx.beginPath(); ctx.arc(cx, cy, z * 0.3, 0, TAU); ctx.stroke(); shine(cx - z * 0.12, cy - z * 0.15, z * 0.14, z * 0.06, 0.3); }
    else { ctx.strokeStyle = 'rgba(141,90,58,.8)'; ctx.lineWidth = Math.max(1, z * 0.06); ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.arc(cx, cy, z * 0.42, 0, TAU); ctx.stroke(); ctx.setLineDash([]); gEll(cx + z * 0.35, cy + z * 0.25, z * 0.18, z * 0.16, 0, '#8d5a3a', '#3e2414'); } }
  // air chimneys: a clay turret with air shimmering out
  for (const c of S.chimneys) { const x = c.x, s = surf(x); if (!vis(x, s)) continue;
    const bx = wsx(x + 0.5), by = wsy(s);
    ctx.fillStyle = '#b5703f'; ctx.beginPath(); ctx.moveTo(bx - z * 0.9, by + 2); ctx.lineTo(bx - z * 0.45, by - z * 2.2); ctx.lineTo(bx + z * 0.45, by - z * 2.2); ctx.lineTo(bx + z * 0.9, by + 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.12)'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(bx - z * 0.4 + hash(x, i, 2) * z * 0.8, by - hash(x, i, 3) * z * 2, z * 0.08, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#4a2a14'; ctx.beginPath(); ctx.ellipse(bx, by - z * 2.2, z * 0.42, z * 0.12, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = Math.max(1, z * 0.05);
    for (let i = 0; i < 2; i++) { const p = (S.t * 0.5 + i * 0.5) % 1; ctx.globalAlpha = 1 - p; ctx.beginPath(); ctx.moveTo(bx - z * 0.15 + i * z * 0.3, by - z * 2.3 - p * z * 1.5); ctx.quadraticCurveTo(bx + Math.sin(S.t * 2 + i) * z * 0.3, by - z * 2.6 - p * z * 1.5, bx + i * z * 0.1, by - z * 3 - p * z * 1.5); ctx.stroke(); } ctx.globalAlpha = 1; }
  // dew collectors: a cupped leaf on a stalk, beaded with dew in the morning
  for (const d of S.dews) { const x = d.x, s = surf(x); if (!vis(x, s)) continue;
    const bx = wsx(x + 0.5), by = wsy(s);
    line([bx, by, bx, by - z * 1.6], Math.max(1.5, z * 0.12), '#558b2f');
    ctx.fillStyle = '#7cb342'; ctx.beginPath(); ctx.moveTo(bx - z * 1.1, by - z * 2.2); ctx.quadraticCurveTo(bx, by - z * 1.2, bx + z * 1.1, by - z * 2.2); ctx.quadraticCurveTo(bx, by - z * 1.7, bx - z * 1.1, by - z * 2.2); ctx.fill();
    const wet = tod() < 0.3; if (wet) { ctx.fillStyle = 'rgba(200,240,255,.9)'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(bx - z * 0.6 + i * z * 0.3, by - z * 1.9 + Math.abs(i - 2) * z * -0.08, z * 0.08, 0, TAU); ctx.fill(); } } }
  // the scent beacon: a pink plume of pheromone
  if (S.beacon && vis(S.beacon.x, S.beacon.y)) { const bx = wsx(S.beacon.x + 0.5), by = wsy(S.beacon.y + 1);
    line([bx, by, bx, by - z * 1.4], Math.max(1, z * 0.06), '#ad1457');
    for (let i = 0; i < 6; i++) { const p = (S.t * 0.3 + i / 6) % 1; ctx.fillStyle = `rgba(255,120,190,${(0.6 * (1 - p)).toFixed(2)})`; ctx.beginPath(); ctx.arc(bx + Math.sin(S.t + i * 2) * z * 0.4 * p, by - z * 1.4 - p * z * 2, z * (0.15 + p * 0.3), 0, TAU); ctx.fill(); } }
}
// thatch domes are drawn with the ant hills, over the mound
function drawThatch(tx0, tx1) {
  const z = cam.z;
  for (const tx of S.thatch || []) { if (tx < tx0 - 8 || tx > tx1 + 8) continue;
    const s = gtop(tx), bx = wsx(tx + 0.5), by = wsy(s + 0.2), w = z * 4.2, h = z * 2.6;
    ctx.fillStyle = '#8d6e3f'; ctx.beginPath(); ctx.moveTo(bx - w, by); ctx.quadraticCurveTo(bx - w * 0.85, by - h * 1.2, bx, by - h); ctx.quadraticCurveTo(bx + w * 0.85, by - h * 1.2, bx + w, by); ctx.closePath(); ctx.fill();
    ctx.lineCap = 'round';
    for (let i = 0; i < 70; i++) { const u = hash(tx, i, 31) * 2 - 1, v = hash(tx, i, 32), px = bx + u * w * (1 - v * 0.55), py = by - v * h * (1 - u * u * 0.6) - z * 0.1, a = hash(tx, i, 33) * Math.PI;
      ctx.strokeStyle = ['#a5814c', '#6d4c2a', '#c49a5a', '#7a5a2e'][i % 4]; ctx.lineWidth = Math.max(1, z * 0.07); ctx.beginPath(); ctx.moveTo(px - Math.cos(a) * z * 0.4, py - Math.sin(a) * z * 0.15); ctx.lineTo(px + Math.cos(a) * z * 0.4, py + Math.sin(a) * z * 0.15); ctx.stroke(); }
    ctx.fillStyle = '#2b1a0c'; ctx.beginPath(); ctx.ellipse(bx, by - h * 0.95, z * 0.35, z * 0.18, 0, 0, TAU); ctx.fill();
    if (winter()) { ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.beginPath(); ctx.moveTo(bx - w * 0.7, by - h * 0.7); ctx.quadraticCurveTo(bx, by - h * 1.25, bx + w * 0.7, by - h * 0.7); ctx.quadraticCurveTo(bx, by - h * 0.95, bx - w * 0.7, by - h * 0.7); ctx.fill(); } }
}
// honeypot vault: swollen amber storage ants hanging from the ceiling
function drawRepletes(x, y, n, z) {
  const k = Math.min(4, Math.ceil(n / 4));
  for (let i = 0; i < k; i++) {
    const px = wsx(x + 0.16 + i * 0.23), top = wsy(y + 0.02), r = z * (0.1 + Math.min(1, n / 16) * 0.08);
    line([px, top, px, top + z * 0.14], Math.max(1, z * 0.03), '#3a2a1a');
    gEll(px, top + z * 0.14 + r, r, r * 1.1, 0, '#ffd27a', '#c97a10');
    shine(px - r * 0.3, top + z * 0.14 + r * 0.6, r * 0.35, r * 0.2, 0.7);
  }
}
