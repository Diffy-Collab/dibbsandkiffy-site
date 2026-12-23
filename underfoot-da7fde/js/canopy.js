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
function leafSpot(x, y) { // the leaf tile under the tap, or the nearest one within 2 tiles (the leafy art is a bit bigger than its tiles)
  let best = null, bd = 9; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const tx = x + dx, ty = y + dy, d = dx * dx + dy * dy; if (d < bd && getT(tx, ty) === T.LEAF && ty <= surf(tx) - 6) { bd = d; best = { x: tx, y: ty }; } } return best;
}
function leafNestTap(x, y) {
  const sp = leafSpot(x, y); if (!sp) { toast('Tap leaves high up in a tree.'); return; } x = sp.x; y = sp.y;
  if ((S.leafNests || []).some(n => Math.abs(n.x - x) < 8 && Math.abs(n.y - y) < 8)) { toast('There is already a leaf nest close by.'); return; }
  if (!spendFood(15)) { toast('A leaf nest needs 15 food from your stores.', 'bad'); return; }
  S.leafNests ||= [];
  S.leafNests.push({ x, y });
  for (let dy = -1; dy <= 0; dy++) for (let dx = -1; dx <= 1; dx++) { const tx = x + dx, ty = y + dy; if (getT(tx, ty) === T.LEAF) setT(tx, ty, T.AIR); S.rooms.set(K(tx, ty), 'store'); }
  S.roomsDirty = true; computeRoomLabels();
  toast('A leaf nest is woven into the canopy. Foragers up here can store food in it.', 'good', undefined, { x, y }); unlock('weaver');
}
function drawLeafNests(tx0, tx1) {
  const z = cam.z; if (!S.leafNests || z < 4) return;
  for (const n of S.leafNests) {
    if (n.x < tx0 - 4 || n.x > tx1 + 4) continue;
    const x = wsx(n.x + 0.5), y = wsy(n.y + 0.2), w = z * 2.1, h = z * 1.5, LP = leafPalAt(n.x, n.y), C = LP ? LP.c : ['#1d5e2a', '#2f8f3d', '#45b04a', '#86d65e'], dry = LP ? LP.dry : 0, H = (i, k) => hash(n.x * 7 + i, n.y + k, 871);
    ctx.save(); ctx.lineCap = 'round';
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
  const list = PREY_OF[c.kind]; if (!list || (c.full || 0) > S.t) return false;
  const reach = c.kind === 'frog' ? c.def.sight : c.kind === 'antlion' ? 1.6 : 0.9 + 0.5 * csz(c), sight = c.kind === 'antlion' ? 1.8 : c.kind === 'frog' ? c.def.sight : (c.def.sight || 6);
  const prey = nearestCreature(c.px, c.py, sight, o => o !== c && list.includes(o.kind) && (o.kind !== 'worm' || o.exposed) && (o.full || 0) <= S.t + 999);
  if (!prey) return false;
  if (dist(c.px, c.py, prey.px, prey.py) <= reach) {
    if (c.kind === 'frog') S.fx.push({ tongue: true, x: c.px, y: c.py, x2: prey.px, y2: prey.py, t: 0.35 });
    prey.hp -= (c.def.atk || 5) * 2.5 + 6; prey.lastHp = prey.hp + 1;
    if (prey.hp <= 0) {
      prey.dead = true; S.stats.preyKills = (S.stats.preyKills || 0) + 1;   // eaten whole: nothing left for the ants
      c.full = S.t + DAY * (MEAL_DAYS[c.kind] || 0.5); c.path = null;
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
function thinSpiders() {
  if (S.mode === 'challenge') return;
  const sp = S.ents.filter(e => e.kind === 'spider' && !e.dead), half = CW / 2 / cam.z + 4;
  for (const a of sp) { if (a.dead) continue;
    for (const b of sp) { if (b === a || b.dead || Math.abs(a.x - b.x) > 30 || Math.abs(a.y - b.y) > 12) continue;
      const off = Math.abs(b.x - cam.x) > half || Math.abs(b.y - cam.y) > CHh / 2 / cam.z + 4;
      if (off && b.id > a.id) { b.dead = true; b.gone = true; } } }
}
