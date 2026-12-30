// tech.js — the late game: research and the discovery tree, ant highways, silk lifts,
// water wheels, beetle carts, glow gardens, new castes, satellite nests, a supercolony,
// bosses and disasters, and the Jobs screen.
'use strict';
const TECH = [
  { id: 'highway', br: 'Logistics', name: 'Ant highways', cost: 20, needs: [], real: true, fact: 'trunk', d: 'Fast trails you paint with Build. Ants move almost twice as fast.' },
  { id: 'lift', br: 'Logistics', name: 'Silk lifts', cost: 45, needs: ['highway'], real: false, fact: 'lifts', d: 'Lifts for deep shafts. Ants ride three times faster.' },
  { id: 'beetle', br: 'Logistics', name: 'Beetle carts', cost: 70, needs: ['highway'], real: false, fact: 'myrmecophile', d: 'Tame beetles that haul big loads. Hire them in Jobs.' },
  { id: 'wheel', br: 'Engineering', name: 'Water wheel and mill', cost: 30, needs: [], real: false, fact: 'wheel', d: 'Spins in water. Pumps out floods and grinds seeds into sugar.' },
  { id: 'bricks', br: 'Engineering', name: 'Mud bricks', cost: 40, needs: ['wheel'], real: true, fact: 'pellets', d: 'Walls go up twice as fast and brace tunnels twice as far.' },
  { id: 'glow', br: 'Nature', name: 'Glow fungus', cost: 35, needs: [], real: false, fact: 'foxfire', d: 'Opens the Glow garden, which grows food on its own.' },
  { id: 'tapper', br: 'Nature', name: 'Root tappers', cost: 45, needs: [], real: false, fact: 'tapper', d: 'Tap tree roots for sugar. Dig tunnels beside the roots.' },
  { id: 'glowant', br: 'Nature', name: 'Glow ants', cost: 60, needs: ['glow'], real: false, fact: 'glowant', d: 'Light the dark. Ants near them move faster.' },
  { id: 'weaver', br: 'Castes', name: 'Weaver ants', cost: 40, needs: [], real: true, fact: 'weaver', d: 'Spin silk over damp ceilings so they don\'t cave in.' },
  { id: 'chewer', br: 'Castes', name: 'Rock-chewers', cost: 75, needs: ['weaver'], real: false, fact: 'chewer', d: 'Chew through rock you mark with Dig.' },
  { id: 'sat', br: 'Expansion', name: 'Satellite nests', cost: 80, needs: ['highway'], real: true, fact: 'polydomy', d: 'Extra nests with a larder, close to far-off food.' },
  { id: 'super', br: 'Expansion', name: 'Supercolony', cost: 130, needs: ['sat'], real: true, fact: 'supercolony', d: 'Daughter queens lay eggs in your satellite nests.' },
];
const TECHBY = Object.fromEntries(TECH.map(t => [t.id, t]));
const CASTES = { tapper: { name: 'Root tapper', tech: 'tapper', job: 'forage' }, weaver: { name: 'Weaver', tech: 'weaver', job: 'haul' }, glow: { name: 'Glow ant', tech: 'glowant', job: 'haul' }, chewer: { name: 'Rock-chewer', tech: 'chewer', job: 'dig' }, major: { name: 'Supermajor', tech: 'upg:major', job: 'forage' } };
const hasTech = id => (typeof id === 'string' && id.startsWith('upg:')) ? (typeof upgOn === 'function' && upgOn(id.slice(4))) : !!(S && S.tech && S.tech[id]);
const lateOn = () => S && S.mode !== 'challenge';
let buildType = 'hw';

function lateInit() {
  S.wet ||= new Map(); S.hw ||= new Set(); S.lift ||= new Set(); S.silk ||= new Set(); S.chews ||= new Set();
  S.wheels ||= []; S.sats ||= []; S.tech ||= {}; S.research ||= 0; S.sap ||= new Map();
  S.colony.caste ||= { weaver: 10, glow: 8, chewer: 6 }; if (S.colony.caste.tapper === undefined) S.colony.caste.tapper = 10;
  S.nextBoss ||= 18; S.nextInvasion ||= 28;
}

// ---------- research ----------
function researchTick() {
  if (!lateOn()) return;
  const n = S.ants.length;
  S.research += (0.01 + n * 0.0011) * (S.mode === 'sandbox' ? 2 : 1);
}
function addResearch(n, why) { if (!lateOn()) return; S.research += n; if (why) addFx(S.home.x, surf(S.home.x) - 3, '+' + n + ' research', '#cddc39'); }
function canBuy(t) { return !S.tech[t.id] && t.needs.every(n => S.tech[n]) && S.research >= t.cost && techTierOK(t.id); }
function buyTech(id) {
  const t = TECHBY[id]; if (!t || !canBuy(t)) return;
  S.research -= t.cost; S.tech[id] = true;
  playSting && playSting('goal-complete');
  toast('Discovered: ' + t.name + '!', 'good');
  if (t.fact) unlock(t.fact);
  buildTools();
  if (CASTES[Object.keys(CASTES).find(k => CASTES[k].tech === id)]) toast('Set how many of the new caste to raise in the Jobs screen.', 'fact');
  if (id === 'highway' || id === 'lift' || id === 'wheel' || id === 'sat') toast('Find it under the Build tool.', 'fact');
  discoverScreen();
}
function discoverScreen() {
  const rank = t => S.tech[t.id] ? 2 : t.needs.every(n => S.tech[n]) && techTierOK(t.id) ? 0 : 1, left = TECH.filter(t => !S.tech[t.id]).length;
  const card = t => {
    const own = S.tech[t.id], need = t.needs.filter(n => !S.tech[n]), tier = techTierOK(t.id), can = canBuy(t);
    const foot = own ? '<span class="okk">✓ Discovered</span>' : need.length ? `<span class="lkk">Needs ${need.map(n => TECHBY[n].name).join(', ')}</span>` : !tier ? `<span class="lkk">Unlocks at ${TIERS[TECH_TIER[t.id]].n}</span>` : `<button class="btn ${can ? 'sun' : 'ghost'}" ${can ? '' : 'disabled'} onclick="buyTech('${t.id}')">Discover · ${t.cost}</button>`;
    return pcd({ p: TECH_PIC[t.id] || 'p:res', t: t.name, d: t.d, f: foot, cls: own ? 'own' : need.length || !tier ? 'dim' : can ? 'now' : '', tag: `<i class="tg ${t.real ? '' : 'm'}" style="font-style:normal">${t.real ? 'Real ants' : 'Storybook'}</i>` });
  };
  modal(`<div class="card cw">${cx()}${hero('p:res', 'Discoveries', `<span class="big"><img src="${hudIcon('Research')}" alt="">${Math.floor(S.research)} research</span>`, '', 'sm')}
    <p class="lead">${left ? 'Research comes in as your colony grows, finds Antpedia pages and beats bosses.' : 'You have discovered everything!'}</p>
    ${['Ready to discover', 'Not yet', 'Discovered'].map((n, i) => { const L = TECH.filter(t => rank(t) === i); return L.length ? `<h3>${n}</h3><div class="pcs">${L.map(card).join('')}</div>` : ''; }).join('')}</div>`, { dismiss: true });
}

// ---------- spending food ----------
function spendFood(n) {
  let have = 0; for (const [, o] of S.items) for (const c of 'sefp') have += o[c] || 0;
  if (have < n) return false;
  let left = n;
  for (const c of 'sefp') for (const [k, o] of [...S.items]) { while (left > 0 && o[c] > 0) { itemTake(k, c); left--; } if (!left) return true; }
  return true;
}

// ---------- build tool ----------
const BUILDS = { hw: ['Ant highway', 'highway', 'Paint over tunnels and paths (1 food a tile). Ants on it move almost twice as fast.'], lift: ['Silk lift', 'lift', 'Paint up a shaft (2 food a tile). Ants ride it three times faster.'], wheel: ['Water wheel', 'wheel', 'Tap an open spot (6 food). Spins in water or rain, pumps floods away and grinds seeds into sugar.'], sat: ['Satellite nest', 'sat', 'Tap the ground far from home (25 food). Digs a small nest with its own larder.'], rm: ['Remove', null, 'Paint over highways, lifts and wheels to remove them.'] };
const buildTap = () => buildType === 'wheel' || buildType === 'sat' || !!NEST_TAP[buildType] || buildType.startsWith('decor:');
function anyBuild() { return true; }
let buildTab = 'build';
function buildPickHTML() {
  const tabs = `<div class="ptabs"><button data-tab="build" class="${buildTab === 'build' ? 'on' : ''}">Buildings</button><button data-tab="decor" class="${buildTab === 'decor' ? 'on' : ''}">Decor</button></div>`;
  if (buildTab === 'decor') return tabs + decorPickHTML();
  const all = Object.entries(BUILDS).filter(([k, b]) => k !== 'rm' && (!b[1] || hasTech(b[1])));
  const locked = all.filter(([k]) => !buildOK(k)).sort((p, q) => BUILD_TIER[p[0]] - BUILD_TIER[q[0]]);
  return tabs + all.filter(([k]) => buildOK(k)).concat([['rm', BUILDS.rm]]).map(([k, b]) => `<button class="pcard" data-b="${k}">${artImg('b:' + k)}${costHTML(k)}<span>${b[0]}</span></button>`).join('') + ulLock('b') + '<div class="tip" id="buildTip"></div>';
}
function openTile(x, y) { const t = getT(x, y); return t === T.AIR || t === T.LEAF || t === T.WOOD; }
function applyBuild(x, y, erase) {
  if (nestApply(x, y, erase)) { if (buildType !== 'rm' && !erase) return; }
  const k = K(x, y);
  if (buildType === 'rm' || erase) { S.hw.delete(k); S.lift.delete(k); const i = S.wheels.findIndex(w => w.x === x && w.y === y); if (i >= 0) S.wheels.splice(i, 1); return; }
  if (!openTile(x, y) && getT(x, y) !== T.WATER) return;
  if (buildType === 'hw') { S.hw.add(k); unlock('trunk'); }
  else if (buildType === 'lift') S.lift.add(k);
}
function buildTapAt(x, y) {
  if (buildType.startsWith('decor:')) return placeDecor(x, y, buildType.slice(6));
  if (NEST_TAP[buildType]) return nestTap(x, y);
  if (buildType === 'wheel') {
    if (!openTile(x, y) && getT(x, y) !== T.WATER) { toast('Pick an open spot in a tunnel or on the ground.'); return; }
    if (S.wheels.length >= 8) { toast('You can have up to 8 water wheels.'); return; }
    if (S.wheels.some(w => Math.abs(w.x - x) < 2 && Math.abs(w.y - y) < 2)) return;
    if (!spendFood(6)) { toast('A water wheel needs 6 food from your stores.', 'bad'); return; }
    S.wheels.push({ x, y, rot: 0, spin: 0 }); toast('Water wheel built. It spins when water or rain reaches it.', 'good'); unlock('wheel');
  } else if (buildType === 'sat') buildSatellite(x);
}
const satReady = s => S.rooms.get(K(s.x, s.y)) === 'store'; // finished once its larder is dug and set up
function buildSatellite(x) {
  const s = surf(x), hx = S.home.x;
  if (Math.abs(x - hx) < 24) { toast('Build satellite nests at least 24 steps from home.'); return; }
  if (Math.abs(x - hx) > 170) { toast('That\'s too far for your ants to reach.'); return; }
  if (s >= WL || getT(x, s - 1) === T.WATER) { toast('Pick dry ground.'); return; }
  if (getT(x, s - 1) !== T.AIR) { toast('Pick open ground, not under a rock or a log.'); return; }
  if (S.sats.some(o => Math.abs(o.x - x) < 20)) { toast('Too close to another satellite nest.'); return; }
  if (S.sats.length >= 4) { toast('You can have up to 4 satellite nests.'); return; }
  if (!spendFood(25)) { toast('A satellite nest needs 25 food from your stores.', 'bad'); return; }
  // the nest is marked out, not made: diggers dig the shaft and chamber, then workers set up its larder
  const mark = (cx, cy) => { const t = getT(cx, cy); if (DIGT[t]) { S.digs.add(K(cx, cy)); S.fills.delete(K(cx, cy)); } };
  for (let y = s; y <= s + 4; y++) mark(x, y);
  for (let y = s + 5; y <= s + 7; y++) for (let dx = -3; dx <= 3; dx++) mark(x + dx, y);
  for (let dx = -3; dx <= 3; dx++) for (const y of [s + 6, s + 7]) { if (typeof planSet === 'function') planSet(K(x + dx, y), 'store'); else S.rooms.set(K(x + dx, y), 'store'); }
  reveal(x, s + 5, 7); S.roomsDirty = true; if (typeof computeDigReach === 'function') computeDigReach();
  S.sats.push({ x, y: s + 7, eggT: 0 });
  toast('Satellite nest marked out. Diggers will dig it, then workers set up its larder.', 'good', undefined, { x, y: s + 6 });
}

// ---------- each game second ----------
function lateTick() {
  lateInit();
  researchTick();
  // water wheels: spin in water or rain, pump floods out, mill seeds
  for (const w of S.wheels) {
    let wet = 0; for (let dy = -2; dy <= 3; dy++) for (let dx = -2; dx <= 2; dx++) wet += mAt(w.x + dx, w.y + dy);
    const sky = w.y < surf(w.x) && S.rain && !S.rain.snow;
    w.spin = wet > 0.3 ? 1 : sky ? 0.6 : 0;
    if (wet > 0.02) { // pump: lift water out of the tunnels around it
      let left = 0.9;
      for (let r = 0; r <= 5 && left > 0; r++) for (let dy = -r; dy <= r && left > 0; dy++) for (let dx = -r; dx <= r && left > 0; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const x = w.x + dx, y = w.y + dy, k = K(x, y), m = W.M.get(k); if (!m) continue;
        if (gen(x, y) === T.WATER && !W.mods.has(k)) continue;   // leave natural ponds alone
        const take = Math.min(m, left); left -= take;
        if (m - take < WMIN) { W.M.delete(k); setWaterTile(x, y, false); } else { W.M.set(k, m - take); setWaterTile(x, y, m - take > WDEEP); }
        wWake(x, y);
      }
      if (left < 0.9) S.stats.pumped = (S.stats.pumped || 0) + (0.9 - left);
    }
    if (w.spin && R() < 0.2 * w.spin) for (const [k, o] of S.items) if (o.e > 0 && roomOf(k)) { itemTake(k, 'e'); itemAdd(k, 's', 2); S.stats.milled = (S.stats.milled || 0) + 1; if (seen(KX(k), KY(k))) addFx(KX(k), KY(k), '+2 sugar', '#ffb627'); break; }
  }
  // glow gardens grow fungus by themselves, faster in damp soil, and light the dark
  for (const [k, r] of S.rooms) {
    if (r !== 'glow' || !roomOf(k)) continue;
    const x = KX(k), y = KY(k);
    const damp = Math.max(wetAt(x, y + 1), wetAt(x - 1, y), wetAt(x + 1, y), wetAt(x, y - 1));
    if (itemTotal(k) < ROOMS.glow.cap && R() < 0.006 * openF(k) * (1 + damp * 3)) { itemAdd(k, 'f'); unlock('foxfire'); }
  }
  // tree root sap refills slowly
  for (const [k, v] of S.sap) { if (v >= 3) S.sap.delete(k); else S.sap.set(k, v + 0.025); }
  // glow ants light the tunnels: ants near one move faster underground
  S.glowC = new Set();
  for (const a of S.ants) if (a.caste === 'glow' && underground(a.x, a.y)) { const cx = a.x >> 2, cy = a.y >> 2; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) S.glowC.add(K(cx + i, cy + j)); }
  // supercolony: daughter queens in satellite nests lay eggs
  if (hasTech('super')) for (const s of S.sats) {
    if (!satReady(s)) continue;
    s.eggT += 1;
    if (s.eggT > BIO * 0.3 && S.tot.food > 10 && S.brood.length < 40 && !winter()) {
      s.eggT = 0; spendFood(2);
      const ty = s.y - (getT(s.x, s.y) === T.AIR ? 0 : 1);
      S.brood.push({ id: nextId++, stage: 'egg', x: s.x, y: ty, t: 0, hunger: 80, fed: 0, carried: null, royal: false }); S.stats.eggs++;
      unlock('supercolony');
    }
  }
  disasterTick();
}
// every frame: wheel rotation
function lateStep(dt) { if (S.wheels) for (const w of S.wheels) w.rot += w.spin * dt * 2.4; }
// movement speed bonus for an ant stepping onto tile (tx, ty)
function moveBonus(a, tx, ty) {
  let m = 1; const k = K(tx, ty);
  // a highway and a lift on the same tile don't stack: climbing uses the lift (3x), walking uses the highway (1.8x)
  if (S.lift && S.lift.size && S.lift.has(k) && ty !== a.y) m *= 3;
  else if (S.hw && S.hw.size && S.hw.has(k)) m *= 1.8;
  if (S.glowC && S.glowC.size && a.y >= surf(a.x) && S.glowC.has(K(tx >> 2, ty >> 2))) m *= 1.25;
  return m;
}

// ---------- castes ----------
function pickCaste(nW) {
  if (nW < 8) return null;
  const adults = S.ants.filter(a => a.caste !== 'queen' && a.caste !== 'alate').length;
  if (hasTech('chewer') && S.chews && S.chews.size && S.colony.caste.chewer > 0 && !S.ants.some(a => a.caste === 'chewer' && !a.dead)) return 'chewer'; // rock is marked and nobody can chew it
  let best = null, bestGap = 0;
  for (const c in CASTES) {
    if (!hasTech(CASTES[c].tech)) continue;
    const want = (S.colony.caste[c] || 0) / 100 * adults, have = S.ants.filter(a => a.caste === c).length, gap = want - have;
    if (gap >= 1 && gap > bestGap) { bestGap = gap; best = c; }
  }
  return best;
}
function casteStats(a) {
  if (a.caste === 'tapper') { a.maxHp = 18; a.atk = 1.4; a.spd = 3.0; a.life = (24 + R() * 8) / dmod(); a.job = 'forage'; }
  else if (a.caste === 'weaver') { a.maxHp = 18; a.atk = 1.4; a.spd = 3.0; a.life = (24 + R() * 8) / dmod(); a.job = 'haul'; }
  else if (a.caste === 'glow') { a.maxHp = 16; a.atk = 1.2; a.spd = 3.1; a.life = (24 + R() * 8) / dmod(); a.job = 'haul'; }
  else if (a.caste === 'major') { a.maxHp = 70; a.atk = 4; a.spd = 1.9; a.big = 1.75; a.life = (34 + R() * 8) / dmod(); a.job = 'forage'; }
  else if (a.caste === 'chewer') { a.maxHp = 32; a.atk = 3.2; a.spd = 2.4; a.life = (28 + R() * 8) / dmod(); a.job = 'dig'; }
}
// returns true if the special caste found something of its own to do
function casteBrain(a) {
  if (a.caste === 'tapper') return tapperWork(a);
  if (a.caste === 'weaver') return weaverWork(a);
  if (a.caste === 'chewer') return chewerWork(a);
  if (a.caste === 'glow') return glowWork(a);
  return false;
}
function weaverWork(a) {
  if (!S.braceList || !S.braceList.length) return false;
  S.silkBusy ||= new Map();
  const free = S.braceList.filter(([x, y]) => !((S.silkBusy.get(K(x, y)) || 0) > S.t));
  if (!free.length) return false;
  free.sort((p, q) => dist(a.x, a.y, p[0], p[1]) - dist(a.x, a.y, q[0], q[1]));
  const [x, y] = free[0];
  S.silkBusy.set(K(x, y), S.t + 30);
  if (goTo(a, (px, py) => Math.abs(px - x) <= 1 && py === y + 1, () => {
    a.goal = 'Spinning silk'; a.act = { t: 4, f: () => { S.silk.add(K(x, y)); for (const [dx] of [[-1], [1]]) if (DIGT[getT(x + dx, y)]) S.silk.add(K(x + dx, y)); S.silkBusy.delete(K(x, y)); addFx(x, y, 'silk', '#fff'); unlock('weaver'); } };
  }, 9000)) { a.goal = 'Going to brace a damp tunnel'; return true; }
  S.silkBusy.delete(K(x, y));
  return false;
}
function chewNeighbor(x, y) { for (const [dx, dy] of N4) { const k = K(x + dx, y + dy); if (S.chews.has(k) && !((S.busy.get(k) || 0) > S.t)) return k; } return null; }
function chewerWork(a) {
  if (!S.chews || !S.chews.size) return false;
  if (goTo(a, (x, y) => chewNeighbor(x, y) !== null, () => {
    const k = chewNeighbor(a.x, a.y); if (k === null) return;
    const x = KX(k), y = KY(k);
    if (getT(x, y) !== T.ROCK && getT(x, y) !== T.TROOT) { S.chews.delete(k); return; }
    S.busy.set(k, S.t + 30); a.goal = 'Chewing through rock'; a.ang = Math.atan2(y - a.y, x - a.x);
    a.act = { dig: [x, y], t: 14 / (winter() ? 0.7 : 1), f: () => { S.busy.delete(k); const tt = getT(x, y); if (!S.chews.has(k) || (tt !== T.ROCK && tt !== T.TROOT)) return; emitCrumbs(x, y, 9, tt === T.TROOT ? '#a87b52' : '#9093a0'); if (tt === T.TROOT && !bushRootCut(x, y)) rootCut(x, y); setT(x, y, T.AIR); S.chews.delete(k); S.stats.dug++; unlock('chewer'); a.carry = 'd'; deliver(a); } };
  }, 9000)) { a.goal = 'Going to chew rock'; return true; }
  return false;
}
// root tappers: drink sap from a big root beside a tunnel and bring it home as sugar
function sapAt(k) { return S.sap.has(k) ? S.sap.get(k) : 3; }
function sapNeighbor(x, y) { for (const [dx, dy] of N4) { const nx = x + dx, ny = y + dy, k = K(nx, ny); if (tAt(nx, ny) === T.TROOT && seen(nx, ny) && sapAt(k) >= 1 && !((S.busy.get(k) || 0) > S.t)) return k; } return null; }
function tapperWork(a) {
  if (a.carry) return false;
  if (goTo(a, (x, y) => y >= surf(x) && sapNeighbor(x, y) !== null, () => {
    const k = sapNeighbor(a.x, a.y); if (k === null) return;
    S.busy.set(k, S.t + 8); a.goal = 'Tapping a root for sap'; a.ang = Math.atan2(KY(k) - a.y, KX(k) - a.x);
    a.act = { t: 4, f: () => { S.busy.delete(k); if (sapAt(k) < 1) return; S.sap.set(k, sapAt(k) - 1); a.carry = 's'; a.fresh = true; unlock('tapper'); if (seen(KX(k), KY(k))) addFx(KX(k), KY(k), 'sap', '#ffcf6a'); deliver(a); } };
  }, 9000)) { a.goal = 'Going to tap a root'; return true; }
  return false;
}
function glowWork(a) {
  if (R() > 0.35) return false;
  const sx = a.x, sy = a.y;
  if (goTo(a, (x, y) => y >= surf(x) + 1 && dist(x, y, sx, sy) > 10, null, 3000)) { a.goal = 'Lighting the tunnels'; unlock('glowant', 0.3); return true; }
  return false;
}

// ---------- disasters and bosses ----------
function bossesAllowed() { return lateOn() && !S.cfg.peaceful && (S.mode === 'campaign' ? (S.chapter || 0) >= 6 : tierOf() >= 7); }
function lateDaily() {
  if (!lateOn()) return;
  const sea = season();
  // drought: a dry summer spell that ends in a huge storm
  if (S.drought && S.day >= S.drought.until) {
    S.drought = null;
    startRain(BIO * 0.6, false); S.rain.heavy = 2.2;
    toast('The drought breaks with a huge storm! Watch for floods and cave-ins.', 'bad');
  } else if (!S.drought && sea === 1 && S.day >= 8 && tierOf() >= 4 && !S.cfg.noRain && (S.day - (S.lastDrought || -99)) > 14 && (window._drLV = (typeof droughtDue === 'function' ? droughtDue() : (R() < 0.3 ? 3 : 0)))) {
    S.drought = { until: S.day + 1 + Math.round(window._drLV * 0.7), lv: window._drLV }; if (typeof threatBegin === 'function') threatBegin('drought', window._drLV); S.lastDrought = S.day; S.rain = null;
    toast('Level ' + window._drLV + ' drought! No rain for days. Flowers dry up, so stock up on seeds and meat.', 'bad'); unlock('drought');
  }
}
function disasterTick() {
  if (!bossesAllowed() || winter()) return;
  const nW = workers().length;
  // the anteater
  if (S.day >= S.nextBoss && nW >= 45 && !isNight() && !S.ents.some(e => e.kind === 'anteater' && !e.dead)) {
    const LV = threatLv('boss', S.nextBoss), LM = lvMul(LV), SIDE = threatSide('boss', S.nextBoss); S.nextBoss = S.day + 10 + Math.floor(R() * 5);
    const side = SIDE, x = attackX(side, 115);
    const ae = mkCreature('anteater', x, surf(x) - 1, { found: true, state: 'walk', ate: 0, feedT: 0 });
    if (ae) { ae.maxHp = Math.round(ae.maxHp * LM); ae.hp = ae.maxHp; threatBegin('boss', LV); }
    toast('Level ' + LV + ' anteater! A giant anteater is coming for your nest! Gather soldiers at the entrance. Anteaters flee when ants fight back hard.', 'bad', undefined, ae);
  }
  // mega-colony invasion
  if (S.day >= S.nextInvasion && nW >= 35) {
    const LV = threatLv('raid', S.nextInvasion), LM = lvMul(LV), SIDE = threatSide('raid', S.nextInvasion); S.nextInvasion = S.day + 9 + Math.floor(R() * 4);
    const side = SIDE, x = attackX(side, 160);
    for (let i = 0; i < Math.round(18 * LM); i++) mkCreature('raider', x + (i % 5) - 2, surf(x) - 1, { nestX: x, think: i * 0.4, found: true });
    for (let i = 0; i < Math.max(1, Math.round(3 * LM)); i++) mkCreature('rmajor', x + i - 1, surf(x) - 1, { nestX: x, think: 2 + i, found: true });
    threatBegin('raid', LV); toast('Level ' + LV + ' invasion! A mega-colony is marching on your nest with huge majors. Rally your soldiers.', 'bad', undefined, S.ents.find(e => e.kind === 'rmajor' && !e.dead) || { x, y: surf(x) - 1 }); unlock('supercolony', 0.5);
  }
}
function anteaterAI(c) {
  const hx = S.home.x;
  if (!c.state) { c.state = 'walk'; c.ate = 0; c.feedT = 0; }
  const hurt = c.hp < c.maxHp * 0.5;
  if (c.state !== 'leave' && (hurt || c.ate >= 14 || c.feedT > 60)) {
    c.state = 'leave';
    if (hurt) { toast('Your ants drove the anteater away!', 'good', undefined, c); addResearch(25, true); S.stats.bosses = (S.stats.bosses || 0) + 1; }
    else toast('The anteater had its fill and wandered off.', '');
    unlock('anteater');
  }
  if (c.state === 'leave') {
    if (c.y >= surf(c.x)) { c.path = [K(c.x, c.y - 1)]; c.pi = 0; return; }
    const dir = c.x >= hx ? 1 : -1;
    if (Math.abs(c.x - hx) > 110) { c.dead = true; return; }
    c.path = [K(c.x + dir, footY(c.x + dir))]; c.pi = 0; return;
  }
  // tongue: snatch ants within reach
  if (c.state !== 'walk') c.feedT += 1;
  const near = S.ants.filter(a => !a.dead && a.caste !== 'queen' && dist(a.px, a.py, c.px, c.py) < 4.5);
  if (near.length && R() < (c.state === 'walk' ? 0.15 : 0.4)) {
    let a = pick(near); if (typeof upgVictim === 'function') a = upgVictim(a, c); S.fx.push({ tongue: true, x: c.px, y: c.py, x2: a.px, y2: a.py, t: 0.3 }); killAnt(a, 'eaten'); c.ate++;
    if (!S.antWarn) { S.antWarn = 1; unlock('anteater'); }
  }
  for (const a of S.ants) if (a.caste !== 'queen' && a.caste !== 'alate' && !a.target && !a.carry && !a.act && dist(a.px, a.py, c.px, c.py) < 12 && R() < 0.5) chase(a, c, 'Fighting the anteater'); // the colony swarms it
  if (c.state === 'walk') {
    const hx = (c.door ??= nearDoor(c.x).x); // it goes for the first way in it comes to
    if (Math.abs(c.x - hx) <= 1) { c.state = 'dig'; return; }
    const dir = Math.sign(hx - c.x);
    if (thornAt(c.x + dir * 2, surf(c.x + dir * 2) - 1)) { // a thorn bush in the way: it snuffles about, then gives up
      c.thornT = (c.thornT || 0) + 1; c.path = null;
      if (c.thornT === 1 && !S.thornTip) { S.thornTip = 1; toast('The anteater won\'t push through the thorn bush!', 'good', undefined, c); unlock('thorns'); }
      if (c.thornT > 25) { c.state = 'leave'; toast('The anteater gave up on the thorns and wandered off.', 'good', undefined, c); }
      return;
    }
    c.path = [K(c.x + dir, footY(c.x + dir))]; c.pi = 0; return;
  }
  if (c.state === 'dig') { // rip the nest open with its claws, straight down
    const ny = c.y + 1;
    if (ny > surf(c.x) + 9 || getT(c.x, ny) === T.BED || getT(c.x, ny) === T.ROCK) { c.state = 'feed'; return; }
    for (let dx = -1; dx <= 1; dx++) { const t = getT(c.x + dx, ny); if (t !== T.BED && t !== T.ROCK && t !== T.WATER && t !== T.AIR) { setT(c.x + dx, ny, T.AIR); emitCrumbs(c.x + dx, ny, 3, '#8b5a34'); } }
    c.path = [K(c.x, ny)]; c.pi = 0;
  }
}

// ---------- jobs screen ----------
{ const st = document.createElement('style'), ant = "url(\"data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 34 20"><g fill="none" stroke="#5a2c14" stroke-width="1.6" stroke-linecap="round"><path d="M14 11l-4 7M17 11l0 7M20 11l4 7M27 7l4-5M28 8l5-2"/></g><g fill="#c0703a" stroke="#4a2410" stroke-width="1.2"><ellipse cx="7.5" cy="9.5" rx="6.6" ry="5"/><ellipse cx="17" cy="10" rx="4.6" ry="3.3"/><circle cx="25" cy="9" r="4.2"/></g><circle cx="26.6" cy="8" r="1.1" fill="#1a0c06"/></svg>') + "\")"; st.textContent = `.jpool{display:flex;align-items:center;flex-wrap:wrap;gap:8px 10px;margin:4px 0 14px;padding:10px 14px;border-radius:14px;background:rgba(0,0,0,.32);box-shadow:inset 0 0 0 1.5px rgba(200,146,63,.45)}.jpool.has{box-shadow:inset 0 0 0 2px #9be04a,0 0 14px rgba(155,224,74,.22)}.jpool>b{font:800 26px/1 Nunito,sans-serif;color:#ffe9b8}.jpool small{margin-left:auto;font-size:13.5px;opacity:.8}.jpool .btn{margin-left:auto}.jants{display:flex;flex-wrap:wrap;gap:3px;max-width:100%}.jants i{width:27px;height:16px;background:${ant} center/contain no-repeat}.stp button:disabled{filter:grayscale(.8) brightness(.6);cursor:default}`; document.head.appendChild(st); }
const JOBNAME = { forage: 'Forage', dig: 'Dig', nurse: 'Nurse', haul: 'Haul' };
const JOBTIP = { forage: 'Find food, hunt prey and bring it home', dig: 'Dig marked tunnels and build walls', nurse: 'Feed the queen and larvae, move brood', haul: 'Clean up trash and tidy food' };
// minus sends a worker to the free pool, plus takes one from it. Nobody moves to another job unless you say so
function jobStep(k, d) { const P = jobPlan(workers().length); d = d > 0 ? Math.min(d, P.free) : -Math.min(-d, P[k]); if (!d) return; P[k] += d; P.free -= d; const J = S.colony.jobs; for (const j in JOBNAME) J[j] = P[j]; S.colony.free = P.free; allocateJobs(); jobsScreen(); }
function jobShare() { const P = jobPlan(workers().length), J = S.colony.jobs, L = Object.keys(JOBNAME); let t = 0; for (const j of L) t += P[j]; for (const j of L) J[j] = t ? P[j] : 1; S.colony.free = 0; allocateJobs(); jobsScreen(); }
// hold a button to keep going
{ let tm = 0, el = null; const stop = () => { clearTimeout(tm); el = null; }; const again = c => { if (el === null) return; const b = document.querySelector(`#modal [data-js="${c}"]`); if (!b || b.disabled) return stop(); b.click(); tm = setTimeout(again, 85, c); }; addEventListener('pointerdown', e => { const b = e.target.closest && e.target.closest('#modal .stp button'); if (!b || !b.dataset.js) return; el = 1; tm = setTimeout(again, 420, b.dataset.js); }, true); for (const n of ['pointerup', 'pointercancel', 'blur']) addEventListener(n, e => { if (n !== 'blur' || e.target === window) stop(); }, true); }
function casteStep(k, d) { S.colony.caste[k] = clamp((S.colony.caste[k] || 0) + d, 0, 40); jobsScreen(); }
function jobsScreen() {
  lateInit();
  const ws = workers(), P = jobPlan(ws.length), now = { forage: 0, dig: 0, nurse: 0, haul: 0, free: 0 }; for (const a of ws) now[a.job]++;
  const locked = ws.filter(a => a.lock).length, JP = { forage: 'n:forage', dig: 'n:dig', nurse: 'p:brood', haul: 'n:haul' };
  const jobs = Object.keys(JOBNAME).map(k => pcd({ p: JP[k], t: JOBNAME[k], d: JOBTIP[k], f: stepr(`jobStep('${k}',-1)`, P[k], now[k] === P[k] ? '&nbsp;' : now[k] + ' now', `jobStep('${k}',1)`, JOBNAME[k]).replace('<button', `<button data-js="${k}-" ${P[k] ? '' : 'disabled'}`).replace(/<button(?=[^>]*More)/, `<button data-js="${k}+" ${P.free ? '' : 'disabled'}`) })).join('');
  const goals = {}; for (const a of S.ants) if (a.caste !== 'queen') goals[a.goal] = (goals[a.goal] || 0) + 1;
  const top = Object.entries(goals).sort((p, q) => q[1] - p[1]).slice(0, 6), nOf = k => S.ants.filter(a => a.caste === k).length;
  const cast = Object.entries(CASTES).filter(([, c]) => hasTech(c.tech)), cs = (k, n, v, dn, up) => pcd({ p: CASTE_PIC[k] || 'n:forage', t: n, f: stepr(dn, v + '%', nOf(k) + ' now', up, n), badge: '' });
  const beetles = S.ents.filter(e => e.kind === 'beetle' && !e.dead).length, maxB = 2 + S.sats.length;
  modal(`<div class="card cw">${cx()}<div class="sub">Jobs</div><h2>${ws.length} workers</h2>
    <div class="jpool${P.free ? ' has' : ''}"><span class="jants" aria-hidden="true">${'<i></i>'.repeat(Math.min(24, P.free))}</span><b>${P.free}</b><span>free${P.free > 24 ? ' workers' : ''}</span>${P.free ? '<button class="btn ghost mini" onclick="jobShare()">Share out</button>' : '<small>Tap − on a job to free some</small>'}</div>
    <div class="pcs">${jobs}</div>
    <h3>Castes</h3><p class="lead">Share of your adults to raise. Well-fed larvae fill the gaps.${lateOn() && !cast.length ? ' Find more castes in Discoveries.' : ''}</p>
    <div class="pcs">${cs('soldier', 'Soldiers', S.colony.soldier, 'S.colony.soldier=clamp(S.colony.soldier-5,0,50);jobsScreen()', 'S.colony.soldier=clamp(S.colony.soldier+5,0,50);jobsScreen()')}${cast.map(([k, c]) => cs(k, c.name + 's', S.colony.caste[k], `casteStep('${k}',-2)`, `casteStep('${k}',2)`)).join('')}
    ${hasTech('beetle') ? pcd({ p: 'n:beetle', t: 'Beetle carts', d: `Haul 8 food at a time.${beetles >= maxB ? ' Satellite nests let you hire more.' : ''}`, f: `<button class="btn sun" ${beetles >= maxB ? 'disabled' : ''} onclick="hireBeetle()">Hire · 12 food</button>`, badge: `${beetles} of ${maxB}` }) : ''}</div>
    <h3>Right now</h3><ul class="chk now">${top.map(([g, n]) => `<li class="n"><b>${n}</b> ${esc(g)}</li>`).join('')}</ul>
  </div>`, { dismiss: true });
}
function setAntJob(id, job) {
  const a = S.ants.find(o => o.id === id); if (!a) return;
  if (job === 'auto') a.lock = false; else { a.job = job; a.lock = true; a.path = null; a.next = null; a.think = 0; }
  inspect(a);
}

// ---------- beetle carts ----------
function hireBeetle() {
  const maxB = 2 + S.sats.length;
  if (S.ents.filter(e => e.kind === 'beetle' && !e.dead).length >= maxB) return;
  if (!spendFood(12)) { toast('A beetle cart costs 12 food from your stores.', 'bad'); return; }
  const x = S.home.x, y = surf(x) - 1;
  mkCreature('beetle', x, y, { found: true, load: null });
  toast('A beetle cart joined the colony!', 'good'); unlock('myrmecophile'); jobsScreen();
}
function beetleAI(c) {
  if (c.load && c.load.n > 0) {
    if (c.mode === 'drop') {
      c.mode = null;
      let moved = 0;
      for (const [dx, dy] of [[0, 0], ...N8]) { const k = K(c.x + dx, c.y + dy); while (c.load.n > 0 && canHold(k, c.load.c)) { itemAdd(k, c.load.c); c.load.n--; moved++; } }
      if (moved) { S.stats.hauled = (S.stats.hauled || 0) + moved; S.today.in += moved; S.stats.stored += moved; addFx(c.px, c.py - 1, '+' + moved + ' ' + ITEM[c.load.c], ICOL[c.load.c]); }
      if (c.load.n <= 0) { c.load = null; return; }
    }
    if (S.foodFree <= 0) { cWander(c, 6); return; }
    if (cPathTo(c, (x, y) => { for (const [dx, dy] of [[0, 0], ...N8]) if (canHold(K(x + dx, y + dy), c.load.c)) return true; return false; }, 30000)) { c.mode = 'drop'; return; }
    cWander(c, 8); return;
  }
  if (c.mode === 'pick') {
    c.mode = null;
    const e = S.foodAdj.get(K(c.x, c.y));
    if (e && !e.dead && e.amt >= 1 && e.food !== 'l') {
      const n = Math.min(8, Math.floor(e.amt)); e.amt -= n; if (e.amt < 1 && e.finite) e.dead = true;
      c.load = { c: e.food, n }; addFx(c.px, c.py - 1, 'loaded ' + n, '#fff'); return;
    }
  }
  if (S.foodAdj.size && cPathTo(c, (x, y, k) => { const e = S.foodAdj.get(k); return e && e.amt >= 3 && e.food !== 'l' && !e.dead && Math.abs(e.x - S.home.x) > 8; }, 30000)) { c.mode = 'pick'; return; }
  cWander(c, 10);
}
