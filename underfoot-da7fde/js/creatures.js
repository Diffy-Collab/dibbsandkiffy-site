// creatures.js — food sources, prey, predators, rivals, termites, spawning
'use strict';
const CDEF = {
  spider:     { name: 'Wolf spider', hp: 70, atk: 7, spd: 1.7, zone: 'surface', hostile: true, sight: 9, meat: 10, fact: 'spider', desc: 'Hunts lone ants above ground. Send soldiers in a group.' },
  centipede:  { name: 'Centipede', hp: 90, atk: 9, spd: 2.1, zone: 'under', hostile: true, sight: 7, meat: 12, fact: 'centipede', desc: 'A fast underground hunter that wanders into tunnels.' },
  antlion:    { name: 'Antlion', hp: 55, atk: 10, spd: 0, zone: 'pit', hostile: true, sight: 1.2, meat: 6, fact: 'antlion', desc: 'Waits at the bottom of a sand pit. Ants that step in get grabbed.' },
  frog:       { name: 'Frog', hp: 360, atk: 30, spd: 0, zone: 'bank', hostile: true, sight: 6, meat: 25, fact: 'frog', desc: 'Snaps up ants on open ground near water with its tongue.' },
  ladybug:    { name: 'Ladybug', hp: 45, atk: 1.5, spd: 2.2, zone: 'air', fly: true, hostile: false, meat: 4, fact: 'ladybug', desc: 'Eats your aphids. Soldiers will chase it off.' },
  caterpillar:{ name: 'Caterpillar', hp: 32, atk: 1, spd: 0.35, zone: 'surface', prey: true, meat: 12, fact: 'caterpillar', desc: 'Slow and juicy. A big protein meal for larvae.' },
  springtail: { name: 'Springtail', hp: 4, atk: 0, spd: 2.6, zone: 'under', prey: true, meat: 1, fact: 'springtail', desc: 'Tiny and jumpy. Hard to catch.' },
  termite:    { name: 'Termite', hp: 7, atk: 1, spd: 0.9, zone: 'home', prey: true, meat: 2, fact: 'termite', desc: 'Soft-bodied prey living in a sealed clay nest.' },
  tsoldier:   { name: 'Termite soldier', hp: 18, atk: 3, spd: 0.9, zone: 'home', prey: true, meat: 3, fact: 'termite', desc: 'Defends the termite nest with big jaws.' },
  raider:     { name: 'Red raider ant', hp: 20, atk: 3, spd: 2.5, zone: 'raid', hostile: true, sight: 4, meat: 1, fact: 'rival', desc: 'A soldier from a rival colony, here to steal your food.' },
  guard:      { name: 'Red guard ant', hp: 26, atk: 3.5, spd: 1.8, zone: 'home', hostile: true, sight: 5, meat: 1, fact: 'rival', desc: 'Guards the rival queen.' },
  beetle:     { name: 'Beetle cart', hp: 140, atk: 0, spd: 1.6, zone: 'helper', helper: true, fact: 'myrmecophile', desc: 'A tame beetle that hauls big loads of food home. Storybook magic: real nest beetles don\'t pull carts.' },
  anteater:   { name: 'Giant anteater', hp: 900, atk: 0, spd: 1.3, zone: 'boss', fly: true, hostile: true, sight: 4, meat: 40, fact: 'anteater', desc: 'Rips nests open and slurps up ants with a long sticky tongue. Fight back hard and it leaves.' },
  rmajor:     { name: 'Raider major', hp: 75, atk: 6, spd: 2.0, zone: 'raid', hostile: true, sight: 4, meat: 3, fact: 'rival', desc: 'A huge-headed soldier from an invading mega-colony.' },
  rqueen:     { name: 'Rival queen', hp: 260, atk: 4, spd: 0, zone: 'home', hostile: true, sight: 1.5, meat: 20, fact: 'rival', desc: 'Defeat her and the rival colony falls.' },
};

// drawing size (times the old one-tile sprite) and where the feet sit, so big creatures stand on the ground
const CSIZE = { spider: [2.8, 0.45], centipede: [3.2, 0], caterpillar: [2.6, 0.38], frog: [3.6, 0.4], ladybug: [2.2, 0], antlion: [2.2, 0], beetle: [1.3, 0.36], anteater: [2.6, 0] };
const csz = c => (CSIZE[c.kind] || [1])[0];
function mkCreature(kind, x, y, o = {}) {
  const def = CDEF[kind];
  const c = { id: nextId++, kind, def, x, y, px: x, py: y, hp: def.hp * (def.hostile ? dmod() : 1), maxHp: def.hp, cd: R(), path: null, pi: 0, think: R(), home: { x, y }, dir: R() < 0.5 ? -1 : 1, found: false, ang: 0, ...o };
  c.maxHp = c.hp;
  S.ents.push(c);
  return c;
}
function mkFood(kind, x, y, o) {
  if (kind === 'flower' && !(o && o.force) && typeof flowerBlocked === 'function' && flowerBlocked(x)) return null; // no flowers inside bushes or on top of each other
  if (kind === 'flower' && !(o && o.force) && W.rare) { const rl = rareAt(x); if (rl && ['glacier', 'volcano', 'ocean', 'tar'].includes(rl.k) && hash(x, 77, W.seed) > (rl.home ? 0.6 : 0.3)) return null; } // few flowers on ice, lava, sand and tar
  const base = {
    flower: { name: 'Flower nectar', food: 's', amt: 5, max: 8, regen: 7, fact: null },
    carcass: { name: 'Dead beetle', food: 'p', amt: 14, finite: true },
    seeds: { name: 'Seeds', food: 'e', amt: 8, finite: true },
    aphids: { name: 'Aphid herd', food: 's', amt: 3, max: 10, n: 6, fact: 'aphid' },
    grub: { name: 'Beetle grub', food: 'p', amt: 6, finite: true },
    tree: { name: 'Leaves', food: 'l', amt: 20, max: 25, regen: 14 },
    berries: { name: 'Berries', food: 's', amt: 0, max: 14, regen: 8, fact: 'shrubs' },
    nuts: { name: 'Hazelnuts', food: 'e', amt: 0, max: 12, regen: 6, fact: 'shrubs' },
    haws: { name: 'Haws', food: 's', amt: 0, max: 6, regen: 4, fact: 'thorns' },
  }[kind];
  const e = { id: nextId++, kind, x, y, found: false, ...base, ...o };
  if (kind === 'flower' && e.base === undefined) {
    // a tall stem (about 10 ants) with the nectar up in the flower head; ants climb the stem
    let h = Math.min(flowerMaxH(e), 7 + Math.floor(hash(e.id, 5, 3) * 4));
    for (let i = 1; i < h; i++) { const t = getT(x, y - i); if (t !== T.AIR) { h = i; break; } }
    e.base = y; e.y = y - h + 1; e.h = h;
  }
  S.ents.push(e);
  return e;
}

function spawnChunk(cx, cy, ch) {
  if (!S) return;
  const r = rng((ckey(cx, cy) ^ (W.seed * 7919)) >>> 0);
  const x0 = cx * CH, y0 = cy * CH, H = W.gHome || W.home;
  const far = x => !H || Math.abs(x - H.x) > 40;
  for (let x = x0; x < x0 + CH; x++) {
    const s = surf(x), y = s - 1;
    if (y < y0 || y >= y0 + CH) continue;
    if (s >= WL) continue;
    const bm = biome(x), t = ch.t[(y - y0) * CH + (x - x0)];
    if (t !== T.AIR) continue;
    const v = S.cfg.noFood ? 0.2 + r() * 0.8 : r();
    const seedMul = sm('seeds') || 1;
    if (v < ({ meadow: 0.05, forest: 0.02, desert: 0.01, rocky: 0.02, pond: 0.04 }[bm] || 0.02)) mkFood('flower', x, y, { amt: 3 + Math.floor(r() * 4) });
    else if (v < 0.058) mkFood('carcass', x, y, { name: pick(['Dead beetle', 'Dead cricket', 'Dead moth', 'Dead fly']), amt: 8 + Math.floor(r() * 10) });
    else if (v < 0.058 + 0.012 * seedMul && (bm === 'meadow' || bm === 'desert')) mkFood('seeds', x, y, { amt: 6 + Math.floor(r() * 6) });
    else if (v < 0.09 && bm === 'meadow') mkFood('aphids', x, y, { name: 'Aphids on a thistle', n: 4 + Math.floor(r() * 4) });
    else if (v < 0.1 && (bm === 'forest' || bm === 'meadow' || bm === 'jungle')) mkCreature('caterpillar', x, y);
    else if (v < 0.103 && bm === 'forest' && far(x) && Math.abs(x - (W.gHome || W.home).x) > 60 && !S.ents.some(e => e.kind === 'spider' && !e.dead && Math.abs(e.x - x) < 45)) mkCreature('spider', x, y); // wolf spiders hunt alone, far apart
    else if (v < 0.115 && bm === 'meadow' && far(x)) mkCreature('ladybug', x, y - 3);
    else if (v < 0.125 && bm === 'desert' && far(x) && getT(x, s) === T.SAND && !S.ents.some(e => e.kind === 'antlion' && Math.abs(e.x - x) < 36)) mkCreature('antlion', x, y + 1); // pits spread out
    // frogs on pond banks
    if ((surf(x + 1) >= WL) !== (s >= WL) && r() < 0.5 && far(x)) mkCreature('frog', x, y);
  }
  // trees: leaves + aphids
  bushFood(x0, x0 + CH, y0, y0 + CH);
  for (const g of treeSlots(x0, x0 + CH)) {
    const ti = treeInfo(g); if (!ti || ti.tx < x0 || ti.tx >= x0 + CH || ti.s < y0 || ti.s >= y0 + CH) continue;
    // food sits on the lowest leaves, where the branches meet the canopy
    for (const [bi, kind] of [[0, 'tree'], [1, 'aphids'], [2, 'tree'], [3, 'aphids']]) {
      const b = ti.br[bi] || (ti.br.length ? null : { x1: ti.cx + (bi - 1.5) * ti.rx * 0.5, y1: ti.cy + ti.ry * 0.5 }); if (!b) continue; let lx = Math.round(b.x1), ly = Math.round(b.y1); // palms have no branches: use the frond crown
      while (ly < ti.s && treeAt(lx, ly + 1) === T.LEAF) ly++;
      if (treeAt(lx, ly) !== T.LEAF) continue;
      if (kind === 'tree') mkFood('tree', lx, ly);
      else if (r() < 0.55 && !S.cfg.noFood) mkFood('aphids', lx, ly, { name: 'Aphids on a leaf', n: 5 + Math.floor(r() * 5) });
    }
  }
  // root aphids on big tree roots: a safe underground sugar source birds can't reach
  for (const g of treeSlots(x0, x0 + CH)) {
    const ti = treeInfo(g); if (!ti) continue;
    ti.roots.forEach((c, k) => {
      if (c.r < 1.1 || hash(Math.floor(g * 2), 300 + k, W.seed) > 0.4 || S.cfg.noFood) return;
      const tx = Math.floor(c.x), ty = Math.floor(c.y + c.r - 0.2);
      if (tx < x0 || tx >= x0 + CH || ty < y0 || ty >= y0 + CH || getT(tx, ty) !== T.TROOT) return;
      mkFood('aphids', tx, ty, { name: 'Root aphids', n: 4 + Math.floor(r() * 4), fact: 'rootaphid', root: true });
    });
  }
  // underground
  for (let j = 0; j < CH; j++) for (let i = 0; i < CH; i++) {
    const x = x0 + i, y = y0 + j, t = ch.t[j * CH + i], d = y - surf(x);
    if (d < 3) continue;
    const v = r();
    if (t === T.AIR && d > 14) {
      if (v < 0.006) mkCreature('springtail', x, y);
      else if (v < 0.0075 && d > 24 && far(x)) mkCreature('centipede', x, y);
    } else if ((t === T.DIRT || t === T.CLAY) && v < 0.0011 * (S.cfg.grubs || 1)) mkFood('grub', x, y);
  }
  // nests
  for (const n of nestsNear(x0 + CH / 2, CH)) {
    const nx = n.type === 'rival' ? n.fx + 3 : n.fx, ny = n.s + (n.type === 'rival' ? 12 : 7);
    if (nx < x0 || nx >= x0 + CH || ny < y0 || ny >= y0 + CH) continue;
    if (n.type === 'rival') registerRival(n.fx, n.s, nx, ny);
    else { for (let k = 0; k < 9; k++) mkCreature(k < 2 ? 'tsoldier' : 'termite', nx - 4 + Math.floor(r() * 8), ny, { roam: 4 }); }
  }
}
function registerRival(fx, s, qx, qy) {
  if (S.rival.some(rv => rv.fx === fx)) return;
  if (typeof enFloor === 'function') qy = enFloor(qx, qy); // she sits on the floor, where soldiers can get at her
  const rv = { fx, s, qx, qy, alive: true };
  S.rival.push(rv);
  mkCreature('rqueen', qx, qy, { roam: 0, nest: fx });
  for (let k = 0; k < 3; k++) mkCreature('guard', qx - 2 + k * 2, qy, { roam: 4, nest: fx });
}
// carve a rival nest at a chosen spot (campaign and challenges)
function makeRivalNest(fx) {
  const s = surf(fx);
  for (let y = s; y < s + 11; y++) setT(fx, y, T.AIR);
  for (let y = s + 9; y <= s + 15; y++) for (let x = fx - 3; x <= fx + 9; x++) {
    const ex = (x - (fx + 3)) / 5.5, ey = (y - (s + 12)) / 2.6; if (ex * ex + ey * ey < 1) setT(x, y, T.AIR);
  }
  registerRival(fx, s, fx + 3, s + 12);
}

function nearestCreature(x, y, r, f) {
  let best = null, bd = r;
  for (const c of S.ents) { if (!c.def || c.dead || c.hib || c.gaveUp > S.t) continue; const ex = c.px - x; if (ex >= bd || ex <= -bd) continue; const d = dist(x, y, c.px, c.py); if (d < bd && f(c)) { bd = d; best = c; } }
  return best;
}
function nearestAnt(x, y, r, f) {
  let best = null, bd = r;
  for (const a of S.ants) { if (a.dead || a.flying) continue; const ex = a.px - x; if (ex >= bd || ex <= -bd) continue; const d = dist(x, y, a.px, a.py); if (d < bd && (!f || f(a))) { bd = d; best = a; } }
  return best;
}
function creatureDie(c, killer) {
  if (c.dead) return;
  c.dead = true; S.stats.kills++; for (const q of S.squads || []) if (q.flag && q.flag.on === c.id) q.flag.won = 1; // so its squad knows it won, even if the body is already gone
  if (killer && killer.caste) { killer.kills = (killer.kills || 0) + 1; gainXP(killer, 'fight', c.def.hostile ? 3 : 1); if (c.def.hostile && c.maxHp >= 50) antLog(killer, 'Helped defeat a ' + c.def.name.toLowerCase()); }
  if (c.def.hostile) addResearch(c.kind === 'anteater' ? 40 : c.kind === 'rmajor' ? 4 : 1, c.kind === 'anteater');
  if (c.kind === 'anteater') { toast('Your colony defeated the giant anteater!', 'good', undefined, { x: c.x, y: c.y }); S.stats.bosses = (S.stats.bosses || 0) + 1; }
  if (c.kind === 'raider' || c.kind === 'guard') S.stats.raiders++;
  if (c.kind === 'ladybug') S.stats.ladybugs++;
  if (c.kind === 'rqueen') {
    const rv = S.rival.find(r => r.fx === c.nest); if (rv) rv.alive = false;
    S.stats.rivalQueens++; toast('The rival queen has fallen! Their colony is finished.', 'good', undefined, { x: c.x, y: c.y });
  }
  if (c.def.meat) {
    let x = c.x, y = c.y; let n = 0;
    while (!solid(x, y + 1) && getT(x, y + 1) !== T.WATER && n++ < 40) y++;
    if (getT(x, y) === T.AIR || getT(x, y) === T.LEAF) mkFood('carcass', x, y, { name: 'Dead ' + c.def.name.toLowerCase(), amt: c.def.meat, found: true, from: c.kind, max0: c.def.meat, dang: c.ang || 0 });
  }
  if (c.carry) { mkFood('carcass', c.x, c.y, { name: 'Dropped food', food: c.carry, amt: 1, found: true }); }
  unlock(c.def.fact); if (c.def.hostile) unlock('sting', 0.5);
  addFx(c.px, c.py - 1, 'defeated!', '#fff');
}

// climbers can go up walls and across ceilings; everything else needs ground (or a leaf) under its feet
const CLIMBERS = { centipede: 1, raider: 1, rmajor: 1, guard: 1, rqueen: 1, termite: 1, tsoldier: 1, springtail: 1 };
let bfsGround = false, bfsFloat = false;
function cWalk(c, x, y) { bfsCreature = true; bfsBig = BIG_THORNED.has(c.kind); bfsGround = !CLIMBERS[c.kind]; bfsFloat = floats(c); const r = walk(x, y, false); bfsCreature = false; bfsBig = false; bfsGround = false; bfsFloat = false; return r; }
function cMove(c, dt) {
  const k = c.path[c.pi], tx = KX(k), ty = KY(k);
  if (!c.def.fly && !cWalk(c, tx, ty)) { c.path = null; return; }
  const sp = c.def.spd * (winter() ? 0.5 : 1) * (c.fast || 1) * (c.slowUntil > S.t ? (c.slowK ?? 0.3) : 1); // traps and resin slow enemies
  const dx = tx - c.px, dy = ty - c.py, d = Math.hypot(dx, dy), st = sp * dt;
  if (d > 0.001) c.ang = Math.atan2(dy, dx);
  if (d <= st) { c.px = tx; c.py = ty; c.x = tx; c.y = ty; c.pi++; if (c.pi >= c.path.length) c.path = null; }
  else { c.px += dx / d * st; c.py += dy / d * st; }
}
function cPathTo(c, goal, limit) {
  if (pathBudget <= 0) return false;
  bfsCreature = true; bfsBig = BIG_THORNED.has(c.kind); bfsGround = !CLIMBERS[c.kind]; bfsFloat = floats(c); const p = bfs(c.x, c.y, goal, limit, false); bfsCreature = false; bfsBig = false; bfsGround = false; bfsFloat = false;
  if (p && p.length) { c.path = p; c.pi = 0; return true; }
  return false;
}
function cWander(c, radius) {
  const opts = N8.filter(([dx, dy]) => {
    const x = c.x + dx, y = c.y + dy;
    if (!cWalk(c, x, y)) return false;
    if (radius !== undefined && dist(x, y, c.home.x, c.home.y) > radius) return false;
    const z = c.def.zone;
    if (z === 'surface' && y >= surf(x)) return false;
    if (z === 'under' && y < surf(x) + 2) return false;
    return true;
  });
  if (!opts.length) {
    // stuck where its zone rule leaves no step (e.g. spawned on the surface or in a shallow dip): walk anywhere it can
    const any = N8.filter(([dx, dy]) => cWalk(c, c.x + dx, c.y + dy) && (radius === undefined || dist(c.x + dx, c.y + dy, c.home.x, c.home.y) <= radius));
    if (any.length) {
      // an underground hunter caught above ground heads for the nearest way down (a tunnel or burrow)
      if (c.def.zone === 'under' && (c.seekT || 0) < S.t) { c.seekT = S.t + 4; if (cPathTo(c, (x, y) => y >= surf(x) + 2, 3000)) { if (c.path.length > 10) c.path.length = 10; return; } }
      const fw = any.filter(([dx]) => dx === c.dir), [dx, dy] = fw.length && R() < 0.8 ? pick(fw) : pick(any); if (dx) c.dir = dx; c.path = [K(c.x + dx, c.y + dy)]; c.pi = 0;
      // nowhere to go down nearby: burrow straight into the ground where it stands
      if (c.kind === 'centipede' && c.y >= surf(c.x) - 1 && (c.burrowT || 0) < S.t && R() < 0.3) { const tx = c.x, ty = surf(c.x); if (DIGT[getT(tx, ty)] && !S.rooms.has(K(tx, ty))) { c.burrowT = S.t + 2.5; setT(tx, ty, T.AIR); if (typeof dirtyTile === 'function') dirtyTile(tx, ty); c.path = [K(tx, ty)]; c.pi = 0; } }
      return; }
    // placed inside rock or packed soil (e.g. by the spawn tool): step out to the nearest open spot
    if (SOLID[getT(c.x, c.y)] && !DIGT[getT(c.x, c.y)]) { for (let r = 1; r <= 8; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; if (cWalk(c, c.x + dx, c.y + dy)) { c.x = c.px = c.x + dx; c.y = c.py = c.y + dy; return; } } }
    // boxed in by soil: a centipede burrows its own way down and along, slowly
    if (c.kind === 'centipede' && (c.burrowT || 0) < S.t) { c.burrowT = S.t + 2.5;
      const soft = [[c.dir || 1, 0], [0, 1], [-(c.dir || 1), 0], [c.dir || 1, 1]].filter(([dx, dy]) => { const x = c.x + dx, y = c.y + dy, tt = getT(x, y); return DIGT[tt] && tt !== T.WALL && y >= surf(x) && !S.rooms.has(K(x, y)); });
      if (soft.length) { const [dx, dy] = soft[0]; setT(c.x + dx, c.y + dy, T.AIR); if (typeof dirtyTile === 'function') dirtyTile(c.x + dx, c.y + dy); if (dx) c.dir = dx; c.path = [K(c.x + dx, c.y + dy)]; c.pi = 0; } }
    return;
  }
  const fw = opts.filter(([dx]) => dx === c.dir);
  const [dx, dy] = (fw.length && R() < 0.75) ? pick(fw) : pick(opts);
  if (dx) c.dir = dx;
  c.path = [K(c.x + dx, c.y + dy)]; c.pi = 0;
}

function updateCreatures(dt) {
  const hx = S.home.x;
  for (const c of S.ents) {
    if (!c.def || c.dead || c.kind === 'worm') continue;
    if (Math.abs(c.x - hx) > 280 && c.kind !== 'raider' && !c.xl) continue; // a land boss fights wherever it lives
    // gravity: walkers left in mid-air (spawned there, or the ground dug away) drop to the ground
    if (!c.def.fly && c.def.zone !== 'pit' && c.def.zone !== 'home') {
      if (c.fallTo === undefined && !cWalk(c, c.x, c.y) && !SOLID[getT(c.x, c.y)]) { let y = c.y; while (y < c.y + 60 && !SOLID[getT(c.x, y + 1)] && getT(c.x, y + 1) !== T.WATER) y++; if (y !== c.y) { c.fallTo = y; c.path = null; } }
      if (c.fallTo !== undefined) { c.py = Math.min(c.fallTo, c.py + dt * 14); c.y = Math.round(c.py); if (c.py >= c.fallTo) { c.y = c.fallTo; c.py = c.fallTo; delete c.fallTo; } continue; }
    }
    c.cd -= dt;
    if (c.stuck > S.t) continue; // glued or stunned
    // attacks
    if (c.full > S.t && c.kind !== 'frog' && c.kind !== 'antlion') { if (c.path) cMove(c, dt); else { c.think -= dt; if (c.think <= 0) { c.think = 1; cWander(c, 26); } } continue; }
    if (c.kind === 'antlion' && c.full > S.t) continue; // digesting: leaves ants alone
    const reach = c.kind === 'frog' ? c.def.sight : c.kind === 'antlion' ? 1.3 : 0.9 + 0.5 * csz(c);
    if (c.cd <= 0 && (c.def.hostile || (c.lastHit && !c.lastHit.dead))) {
      let a = nearestAnt(c.px, c.py, reach, a => c.kind !== 'frog' || (a.y < surf(a.x) && a.caste !== 'queen'));
      if (a && typeof upgVictim === 'function') a = upgVictim(a, c);
      if (a) {
        c.cd = c.kind === 'frog' ? 3.5 : 1;
        if (c.kind === 'frog') { S.fx.push({ tongue: true, x: c.px, y: c.py, x2: a.px, y2: a.py, t: 0.35 }); killAnt(a, 'eaten'); unlock('frog'); continue; }
        if (typeof upgDodge === 'function' && upgDodge(a, c)) continue;
        a.hp -= c.def.atk * (c.def.hostile ? dmod() : 1) * perkM('def') * (typeof antDefMul === 'function' ? antDefMul(a) : 1); a.hurtBy = c;
        if (a.hp <= 0 && typeof upgLastStand === 'function') upgLastStand(a, c);
        if (a.caste === 'soldier' && !a.target) a.target = c;
        if (a.hp <= 0) { const eats = c.kind === 'spider' || c.kind === 'centipede' || c.kind === 'antlion'; killAnt(a, eats ? 'eaten' : 'killed'); if (eats) { c.full = S.t + BIO * (c.kind === 'antlion' ? 1 : 0.5); c.path = null; } }
      }
    }
    if (c.path) { cMove(c, dt); continue; }
    c.think -= dt; if (c.think > 0) continue;
    c.think = 0.4 + R() * 0.6;
    AI[c.kind] ? AI[c.kind](c) : cWander(c);
  }
  S.ents = S.ents.filter(e => !e.dead || (e.food && e.amt >= 1 && !e.def));
}
const hunt = (c, under) => {
  if (c.full > S.t) return false;
  const a = nearestAnt(c.px, c.py, c.def.sight, a => under ? a.y >= surf(a.x) : a.y < surf(a.x));
  if (a && cPathTo(c, (x, y) => Math.abs(x - a.x) <= 1 && Math.abs(y - a.y) <= 1, 1500)) { if (c.path.length > 5) c.path.length = 5; return true; }
  return false;
};
const AI = {
  spider(c) { if (!hunt(c, false)) cWander(c, 26); },
  centipede(c) { if (!hunt(c, true)) cWander(c); },
  caterpillar(c) { if (R() < 0.5) cWander(c, 15); },
  antlion(c) {
    // the loose sand of the pit slides ants down to the antlion waiting at the bottom
    if (c.full > S.t) return;
    for (const a of S.ants) {
      if (a.dead || a.flying || a.caste === 'queen') continue;
      const dx = a.px - c.px, dy = a.py - c.py, adx = Math.abs(dx);
      if (adx > 2.8 || adx < 0.9 || dy < -2.5 || dy > 0.5 || (a.slid || 0) > S.t || R() > 0.12) continue;
      a.slid = S.t + 25;
      const nx = a.x + Math.sign(c.x - a.x); let ny = a.y;
      if (!walk(nx, ny, false)) { if (walk(nx, ny + 1, false)) ny++; else continue; }
      a.x = nx; a.y = ny; a.px = nx; a.py = ny; a.path = null; a.next = null; a.act = null; a.think = 0.6;
      a.goal = 'Sliding into an antlion pit!'; emitCrumbs(nx, ny + 0.6, 2, '#e6c47c');
      if (!c.found) discover(c); unlock('antlion');
    }
  },
  frog() {}, rqueen() {},
  beetle(c) { beetleAI(c); }, anteater(c) { anteaterAI(c); }, rmajor(c) { AI.raider(c); },
  springtail(c) {
    const a = nearestAnt(c.px, c.py, 3);
    c.fast = a ? 2.5 : 1;
    if (a) { c.dir = c.x > a.x ? 1 : -1; }
    cWander(c);
  },
  termite(c) { cWander(c, c.roam || 4); }, tsoldier(c) { cWander(c, c.roam || 4); },
  guard(c) {
    const a = nearestAnt(c.px, c.py, 6, a => dist(a.x, a.y, c.home.x, c.home.y) < 9);
    if (a && cPathTo(c, (x, y) => Math.abs(x - a.x) <= 1 && Math.abs(y - a.y) <= 1, 400)) return;
    cWander(c, 4);
  },
  ladybug(c) {
    // flies freely toward aphids
    let best = null, bd = 40;
    for (const e of S.ents) if (e.kind === 'aphids' && e.n > 0 && !e.dead && Math.abs(e.x - c.home.x) < 45) { const d = dist(c.px, c.py, e.x, e.y); if (d < bd && !S.ents.some(o => o !== c && o.kind === 'ladybug' && !o.dead && dist(o.px, o.py, e.x, e.y) < Math.min(d, 3))) /* one ladybug to a herd */ { bd = d; best = e; } }
    c.nearAphids = best && bd < 2;
    if (best && bd < 2) {
      if (R() < 0.25) { best.n = Math.max(0, best.n - 1); best.amt = Math.min(best.amt, best.n); if (best.found) addFx(best.x, best.y - 1, '-1 aphid', '#ff4d4d'); unlock('ladybug'); }
      return;
    }
    // keep one cruising spot until reached, so flight is smooth instead of jittery
    if (best) { c.tgt = { x: best.x, y: best.y - 1 }; }
    else if (!c.tgt || (Math.abs(c.tgt.x - c.x) <= 1 && Math.abs(c.tgt.y - c.y) <= 1) || R() < 0.004) {
      const gx = Math.round(c.home.x + (R() - 0.5) * 70);
      c.tgt = { x: gx, y: Math.round(landTop(gx) - 3 - R() * 9) };
    }
    const dx = Math.sign(c.tgt.x - c.x), dy = Math.sign(c.tgt.y - c.y);
    if (dx) c.dir = dx;
    let nx = c.x + dx, ny = c.y + dy;
    const bad = (x, y) => solid(x, y) || getT(x, y) === T.WATER;
    if (bad(nx, ny)) { nx = c.x + dx; ny = c.y - 1; if (bad(nx, ny)) { nx = c.x; if (bad(nx, ny)) { c.tgt = null; return; } } }
    c.path = [K(nx, ny)]; c.pi = 0;
  },
  raider(c) {
    if (typeof upgRaidTarget === 'function' && upgRaidTarget(c)) return;
    // fight anything close
    const a = nearestAnt(c.px, c.py, 4);
    if (a && cPathTo(c, (x, y) => Math.abs(x - a.x) <= 1 && Math.abs(y - a.y) <= 1, 400)) { if (c.path.length > 4) c.path.length = 4; c.diverted = true; return; }
    c.rT ??= S.t; const quit = S.mode !== 'challenge' && c.nestX !== undefined && S.t - c.rT > DAY * 1.5; // nothing left to steal: they give up
    if (c.carry || quit) { // going home
      if (c.back && c.back.length) { c.path = c.back; c.pi = 0; c.back = null; return; }
      if (dist(c.x, c.y, c.nestX, surf(c.nestX)) < 3) { c.dead = true; return; }
      if (cPathTo(c, (x, y) => Math.abs(x - c.nestX) < 3 && y < surf(x), 40000)) return;
      c.dead = true; return;
    }
    if (dist(c.x, c.y, S.home.x, surf(S.home.x)) < 25) {
      // look for food to steal
      if (cPathTo(c, (x, y, k) => itemHas(k, 'spef'), 2500)) {
        const p = c.path; c.path = null;
        c.path = p; c.pi = 0; c.onArrive = 'loot'; return;
      }
      if (c.onArrive === 'loot') {
        const k = K(c.x, c.y), it = itemHas(k, 'spef');
        if (it && itemTake(k, it)) { c.carry = it; addFx(c.px, c.py - 1, 'stolen!', '#ff4d4d'); c.onArrive = null; return; }
      }
      cWander(c); return;
    }
    if (cPathTo(c, (x, y) => dist(x, y, S.home.x, surf(S.home.x)) < 20, 40000)) return;
    cWander(c);
  },
};

// food on the surface rests on the ground: if the soil under it is dug away (or it was placed in the air), it drops
function flowerStem(e, base) {
  let h = Math.min(flowerMaxH(e), 7 + Math.floor(hash(e.id, 5, 3) * 4));
  for (let i = 1; i < h; i++) if (getT(e.x, base - i) !== T.AIR) { h = i; break; }
  e.base = base; e.y = base - h + 1; e.h = h; e.py = e.y;
}
function settleFood() {
  for (const e of S.ents) {
    if (!e.food || e.dead || e.root || e.kind === 'tree') continue;
    if (e.kind === 'aphids' && e.name !== 'Aphid herd') continue;          // aphids on leaves stay on their leaf
    const fl = e.kind === 'flower', by = fl ? (e.base ?? e.y) : e.y;
    if (fl && e.base === undefined) { flowerStem(e, by); continue; }        // older short flowers grow a proper stem
    if (fl && by > surf(e.x) + 1 && !e.potted) { e.dead = true; const sd = mkFood('seeds', e.x, by); if (sd) { sd.amt = 2; sd.found = true; } continue; } // a flower that already sank into a tunnel (older saves) is uprooted too
    const under = getT(e.x, by + 1);
    if (SOLID[under] || under === T.WATER || under === T.LEAF || under === T.WOOD) continue;
    let y = by; for (let n = 0; n < 80 && !SOLID[getT(e.x, y + 1)] && getT(e.x, y + 1) !== T.WATER; n++) y++;
    if (fl && y > surf(e.x) + 1) { // the soil under a flower was dug out: it's uprooted and falls over, leaving its seeds where it lands (it never takes root down in a tunnel)
      e.dead = true; if (typeof mkFood === 'function') { const sd = mkFood('seeds', e.x, y); if (sd) { sd.amt = 2; sd.found = true; } }
      if (e.found && typeof chron === 'function') chron('colony', 'A flower was uprooted when the ground under it was dug away. Its seeds fell into the tunnel.', { x: e.x, y });
      continue; }
    if (fl) flowerStem(e, y); else { e.y = y; e.py = y; }
  }
}

// ---------- world upkeep, each game second ----------
function worldTick() {
  settleFood();
  const sea = season(), sf = [1, 1.2, 0.45, 0][sea] * (S.drought ? 0.3 : 1);
  for (const e of S.ents) {
    if (!e.food || e.dead) continue;
    if (e.kind === 'flower') e.amt = Math.min(e.max, e.amt + e.regen / BIO * (S.drought && nearDew(e.x) ? sf / 0.3 : sf));
    else if (e.kind === 'tree') e.amt = Math.min(e.max, e.amt + e.regen / BIO * (sea === 3 ? 0 : 1));
    else if (e.kind === 'aphids') {
      if (e.n > 0 && sea !== 3) { e.amt = Math.min(e.max, e.amt + e.n * 0.9 * (sm('aphid') || 1) * ((typeof upgOn === 'function' && upgOn('acid')) ? 0.7 : 1) / BIO); e.n = Math.min(14, e.n + 0.6 / BIO); }
      if (e.n < 0.5) { e.dead = true; e.amt = 0; }
    }
  }
  S.ents = S.ents.filter(e => !(e.food && e.dead));
  // new food appears
  S.foodSpawnT -= 1;
  if (S.foodSpawnT <= 0 && !S.cfg.noFood) {
    S.foodSpawnT = BIO * 0.3;
    const range = Math.min(220, 45 + S.day * 10);
    const nearFood = S.ents.filter(e => e.food && Math.abs(e.x - S.home.x) < range).length;
    if (nearFood < 26) {
      const x = Math.round(S.home.x + (R() - 0.5) * 2 * range), s = surf(x);
      if (s < WL && getT(x, s - 1) === T.AIR && Math.abs(x - S.home.x) > 6) {
        const v = R();
        if (v < 0.55) mkFood('carcass', x, s - 1, { name: pick(['Dead beetle', 'Dead cricket', 'Dead moth', 'Dead fly']), amt: 6 + Math.floor(R() * 10) });
        else if (v < 0.8 && sea !== 3) mkFood('flower', x, s - 1, { amt: 2 });
        else if (sea !== 3) mkFood('seeds', x, s - 1, { amt: 4 + Math.floor(R() * 5 * (sm('seeds') || 1)) });
      }
    }
  }
  // new critters
  S.critterT -= 1;
  if (S.critterT <= 0) {
    S.critterT = BIO * (0.8 + R() * 0.6);
    if (sea !== 3 && !S.cfg.peaceful) {
      const range = Math.min(160, 50 + S.day * 8);
      const x = Math.round(S.home.x + (R() < 0.5 ? -1 : 1) * (30 + R() * range)), s = surf(x);
      if (s < WL && getT(x, s - 1) === T.AIR) {
        const count = k => S.ents.filter(e => e.kind === k && !e.dead).length;
        const v = R();
        if (v < 0.4 && count('caterpillar') < 6) mkCreature('caterpillar', x, s - 1);
        else if (v > 0.93 && sea < 2 && count('butterfly') < 4) mkCreature('butterfly', x, s - 4);
        else if (v < 0.65 && S.day >= 2 && workers().length >= 10 && Math.abs(nearDoor(x).x - x) > 40 && S.ents.filter(e => e.kind === 'spider' && !e.dead && Math.abs(e.x - S.home.x) < 80).length < (S.day < 12 ? 1 : 2) * dmod() && !S.ents.some(e => e.kind === 'spider' && !e.dead && Math.abs(e.x - x) < 40)) mkCreature('spider', x, s - 1);
        else if (v < 0.85 && count('ladybug') < 4) mkCreature('ladybug', x, s - 5);
      }
    }
  }
  // birds
  if (!S.cfg.peaceful && !isNight() && sea !== 3 && S.day >= 1 && workers().length >= 12) {
    S.birdT -= 1 / BIO;
    if (S.birdT <= 0) {
      S.birdT = 1.5 + R() * 1.5;
      const open = S.ants.filter(a => a.caste === 'worker' && a.y < surf(a.x) && Math.abs(a.x - S.home.x) > 4 && openSky(a.x, a.y));
      if (open.length && R() < 0.7 * dmod()) {
        const a = pick(open); S.fx.push({ bird: true, x: a.px, y: a.py, t: 1.2 }); killAnt(a, 'eaten');
        unlock('bird'); if (!S.birdWarned) { S.birdWarned = 1; toast('A bird snatched a forager in the open! Trails under leaves are safer.', 'bad', undefined, { x: a.x, y: a.y }); }
      }
    }
  }
  // rival raids
  const rv = S.rival.find(r => r.alive && Math.abs(r.fx - S.home.x) < 260);
  if (rv && S.mode !== 'challenge' && S.day >= S.nextRaid && S.ents.some(e => !e.dead && e.lair === undefined && e.lairRaid === undefined && (e.kind === 'raider' || e.kind === 'rmajor') && Math.abs(e.x - S.home.x) < 200)) { const to = S.day + 1; if (typeof moveKey === 'function') moveKey('rival', S.nextRaid, to); S.nextRaid = to; } // never on top of the last one
  if (rv && !S.cfg.peaceful && S.day >= S.nextRaid && sea !== 3 && (S.mode !== 'campaign' || S.chapter >= 5)) {
    const LV = typeof threatLv === 'function' ? threatLv('rival', S.nextRaid) : 3;
    S.nextRaid = S.day + (S.mode === 'challenge' ? Math.max(1, (S.raidEvery || (5 + Math.floor(R() * 4))) - ((typeof upgOn === 'function' && upgOn('scent')) ? 1 : 0)) : Math.max(4, (S.raidEvery ? 5 : 5 + Math.floor(R() * 4)) - ((typeof upgOn === 'function' && upgOn('scent')) ? 1 : 0))); // at least 4 days to recover: Ant wars used to send one every 2 days, or every day with the trails upgrade
    // strong trails lead rivals here sooner
    const n = Math.max(1, Math.round(Math.min(12, Math.round((2 + S.day / 4) * dmod())) * (typeof lvMul === 'function' ? lvMul(LV) : 1)));
    for (let i = 0; i < n; i++) mkCreature('raider', rv.fx + (i % 3) - 1, surf(rv.fx) - 1, { nestX: rv.fx, think: i * 0.6, found: true });
    if (typeof threatBegin === 'function') threatBegin('rival', LV); toast('Level ' + LV + ' raid! Red raider ants from a rival colony are marching on your nest.', 'bad', undefined, S.ents.find(e => e.kind === 'raider' && !e.dead && e.nestX === rv.fx) || { x: rv.fx, y: surf(rv.fx) - 1 }); unlock('rival'); unlock('scent', 0.5);
  }
}
// covered by an awning or deep leaf litter: birds can't spot ants there
function openSky(x, y) { if (covered(x, y) || bushCover(x, y) || (S.litter && (S.litter.get(x) || 0) > 0.4)) return false; for (let i = 1; i < 10; i++) { const t = getT(x, y - i); if (t !== T.AIR) return false; } return true; }
