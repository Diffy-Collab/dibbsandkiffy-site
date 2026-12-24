// soil.js — soil moisture. Rain soaks into the top layers first and only pools once the
// ground is full. Wet soil seeps down, dries from the top, digs faster, and soaked
// tunnel ceilings can cave in unless a wall or weaver silk braces them.
'use strict';
// how fast water passes into each material (0 = not at all)
const PERM = []; PERM[T.DIRT] = 1; PERM[T.GRASS] = 1; PERM[T.ROOT] = 0.8; PERM[T.MOUND] = 1.1; PERM[T.SAND] = 1.7; PERM[T.CLAY] = 0.12; PERM[T.WALL] = 0.45; PERM[T.RWOOD] = 1.3;
const permOf = t => PERM[t] || 0;
const WETQ = 4;                      // shading steps, so the texture is redrawn only when a tile visibly changes

function wetAt(x, y) { return (S && S.wet && S.wet.get(K(x, y))) || 0; }
function setWet(x, y, v) {
  const k = K(x, y), old = S.wet.get(k) || 0;
  v = clamp(v, 0, 1);
  if (v < 0.02) S.wet.delete(k); else S.wet.set(k, v);
  if (Math.round(old * WETQ) !== Math.round(v * WETQ)) markTile(x, y);
}
// water resting on soil: the soil takes what it can hold. Returns the water used.
function soilAbsorb(x, y, m) {
  const t = getT(x, y), p = permOf(t);
  if (!p) return 0;
  const w = wetAt(x, y);
  if (w >= 0.995) return 0;
  const take = Math.min(m, 0.05 * p * (1 - w) + 0.004);
  setWet(x, y, w + take * 2.2);      // a tile of soil holds a bit under half a tile of water
  return take;
}
// once a second: seep down and sideways, dry from the top, drain away deep down, drip into tunnels
function soilTick() {
  if (!S.wet.size) return;
  const sea = season(), raining = S.rain && !S.rain.snow;
  const dry = raining ? 0 : (sea === 1 ? 0.007 : sea === 3 ? 0.0015 : 0.004) * (S.drought ? 2.6 : 1);
  const ch = new Map(); const add = (k, d) => ch.set(k, (ch.get(k) || 0) + d);
  let n = 0;
  for (const [k, w] of S.wet) {
    if (++n > 9000) break;
    const x = KX(k), y = KY(k), t = getT(x, y), p = permOf(t);
    if (!p) { ch.set(k, -9); continue; }            // dug out or turned to rock
    let out = 0;
    // seep down
    const tb = getT(x, y + 1), pb = permOf(tb);
    if (pb) { const wb = wetAt(x, y + 1), f = Math.max(0, (w - wb * 0.8)) * 0.16 * Math.min(p, pb); if (f > 0) { add(K(x, y + 1), f); out += f; } }
    // spread sideways a little
    for (const dx of [-1, 1]) { const tn = getT(x + dx, y), pn = permOf(tn); if (!pn) continue; const wn = wetAt(x + dx, y); if (w > wn + 0.05) { const f = (w - wn) * 0.03 * Math.min(p, pn); add(K(x + dx, y), f); out += f; } }
    // dry: open air above loses moisture (the sun at the surface, slowly inside tunnels)
    const ta = getT(x, y - 1), sky = !SOLID[ta] && ta !== T.WATER;
    if (sky) out += dry * (y < surf(x) + 1 ? (bushCover(x, y - 1) ? 0.4 : 1) : 0.25); // shade under a bush keeps the soil damp
    // deep down the water drains into the water table
    if (y > surf(x) + 12) out += 0.03;
    // soaked ceilings drip into the tunnel below
    if (w > 0.85 && getT(x, y + 1) === T.AIR && y > surf(x) && R() < 0.06) { addWater(x, y + 1, 0.05); out += 0.03; if (seen(x, y + 1)) emitCrumbs(x, y + 0.95, 1, '#8fd0ff'); }
    add(k, -out);
  }
  for (const [k, d] of ch) { if (d <= -9) { S.wet.delete(k); continue; } setWet(KX(k), KY(k), wetAt(KX(k), KY(k)) + d); }
  caveIns();
  if (!S.wetTip && S.wet.size > 60 && raining) { S.wetTip = 1; unlock('wetsoil'); }
}
// ---------- leaf litter ----------
function litterTick() {
  S.litter ||= new Map(); S.humus ||= {}; S.humusProg ||= {};
  if (season() === 2) for (const g of treeSlots(S.home.x - 300, S.home.x + 300)) {
    const t = treeInfo(g); if (!t) continue; const f = leafF(t); if (f <= 0 || f >= 1) continue;
    const span = t.rx * 1.1;
    for (let x = Math.floor(t.cx - span); x <= Math.ceil(t.cx + span); x++) { const k = 1 - Math.abs(x - t.cx) / span; if (k > 0) S.litter.set(x, Math.min(1.6, (S.litter.get(x) || 0) + 0.006 * k)); }
    unlock('litter', 0.02);
  }
  const cold = winter() ? 0.35 : 1;
  for (const [x, a] of S.litter) {
    const top = topSolid(x), wet = top === null ? 0 : wetAt(x, top);
    const rot = Math.min(a, 0.0009 * (1 + wet * 2.5) * cold);
    const na = a - rot; if (na <= 0.0005) S.litter.delete(x); else S.litter.set(x, na);
    S.humusProg[x] = (S.humusProg[x] || 0) + rot;
    if (S.humusProg[x] >= 1.1) { S.humusProg[x] = 0; addHumus(x); }
  }
}
function topSolid(x) { for (let y = surf(x) - 24; y < surf(x) + 6; y++) if (SOLID[getT(x, y)]) return y; return null; }
// rotted leaves become a new layer of topsoil (at most 3 layers on any spot)
function addHumus(x) {
  if ((S.humus[x] || 0) >= 3) return false;
  const y = topSolid(x); if (y === null) return;
  const over = getT(x, y - 1); if ((over !== T.AIR && over !== T.WOOD) || getT(x - 1, y - 1) === T.WATER || getT(x + 1, y - 1) === T.WATER) return;
  for (let dx = -2; dx <= 2; dx++) { const ty = topSolid(x + dx); if (ty === null || getT(x + dx, ty + 1) === T.AIR || (S.mounds[x + dx] || 0) > 0) return; } // keep nest openings and hills clear
  if (S.decor && S.decor.some(d => d.x === x)) return;
  if (getT(x, y) === T.GRASS) setT(x, y, T.DIRT);
  setT(x, y - 1, over === T.WOOD ? T.DIRT : T.GRASS); S.humus[x] = (S.humus[x] || 0) + 1;
  unlock('litter'); return true;
}
// tiles held up by a wall, mud bricks or weaver silk don't collapse
function braced(x, y) {
  if (S.silk && (S.silk.has(K(x, y)) || S.silk.has(K(x, y + 1)))) return true;
  const r = S.tech && S.tech.bricks ? 2 : 1;
  for (let dy = -r; dy <= r + 1; dy++) for (let dx = -r; dx <= r; dx++) if (getT(x + dx, y + dy) === T.WALL) return true;
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (getT(x + dx, y + dy) === T.TROOT) return true; // roots hold the soil
  return false;
}
function soakedCeiling(x, y) {
  const t = getT(x, y);
  return wetAt(x, y) > 0.82 && DIGT[t] && t !== T.WALL && y > surf(x) && getT(x, y + 1) === T.AIR && !braced(x, y);
}
function caveIns() {
  if (S.demo) return;
  S.soaked = 0;
  const risky = [], brace = [];
  for (const [k, w] of S.wet) {
    if (w < 0.45) continue; const x = KX(k), y = KY(k);
    if (w >= 0.82 && soakedCeiling(x, y)) risky.push([x, y]);
    else if (S.ants.some && DIGT[getT(x, y)] && getT(x, y + 1) === T.AIR && y > surf(x) && seen(x, y + 1) && !braced(x, y)) brace.push([x, y]);
  }
  S.braceList = risky.filter(([x, y]) => seen(x, y + 1)).concat(brace).slice(0, 80);
  S.soaked = risky.length;
  if (risky.length && !S.soakTip && risky.some(([x, y]) => seen(x, y + 1))) { S.soakTip = 1; toast('The soil over some tunnels is soaked and dripping. Soaked tunnels can cave in! Build walls nearby to brace them.', 'bad', undefined, (([x, y]) => ({ x, y }))(risky.find(([x, y]) => seen(x, y + 1)))); }
  const p = 0.0008 * ({ relaxed: 0.5, normal: 1, hard: 1.4 }[S.cfg.diff] || 1);
  if ((S.lastCave || -99) > S.t - 20) return; // at most one cave-in every 20 seconds
  for (const [x, y] of risky) if (R() < p) { collapse(x, y); S.lastCave = S.t; break; }
}
function collapse(x, y) {
  // the soaked ceiling slumps into the tunnel: the tunnel tile fills with mud
  const ty = y + 1, k = K(x, ty);
  removeWater(x, ty);
  setT(x, ty, T.DIRT); setWet(x, ty, 1); setWet(x, y, 0.6);
  emitCrumbs(x, ty, 12, '#6e4a2c');
  for (const a of S.ants) if (!a.dead && a.x === x && a.y === ty) { a.hp -= 8; const o = N8.find(([dx, dy]) => walk(x + dx, ty + dy, false)); if (o) { a.x += o[0]; a.y += o[1]; a.px = a.x; a.py = a.y; } a.path = null; if (a.hp <= 0) killAnt(a, 'killed'); }
  for (const b of S.brood) if (!b.dead && !b.carried && b.x === x && b.y === ty) { const o = N8.find(([dx, dy]) => walk(x + dx, ty + dy, false)); if (o) { b.x += o[0]; b.y += o[1]; } }
  const it = S.items.get(k); if (it) { const o = N8.find(([dx, dy]) => walk(x + dx, ty + dy, false)); if (o) for (const c in it) itemAdd(K(x + o[0], ty + o[1]), c, it[c]); S.items.delete(k); }
  S.digs.add(k);                                  // diggers clear the mud
  S.stats.caveins = (S.stats.caveins || 0) + 1;
  if (seen(x, ty)) { addFx(x, ty, 'cave-in!', '#ffb27a'); if (!S.caveToast || S.t - S.caveToast > 20) { S.caveToast = S.t; toast('Cave-in! A soaked tunnel collapsed. Diggers will clear the mud.', 'bad', undefined, { x, y: ty }); } }
  unlock('wetsoil');
}
