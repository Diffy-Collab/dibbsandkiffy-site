// rising.js — the ground can get higher over time. Nothing should end up buried by it: creatures and ants climb out, flowers and
// food sit on the new soil, and buildings are built up along with it (gtop in world.js is the height they stand at).
'use strict';
const BURROWS = new Set(['worm', 'antlion', 'cicada', 'mole', 'grub']);
const inSoil = (x, y) => SOLID[getT(x, y)];
// the nearest open spot for something stuck in soil: straight up if it's above the old ground line, otherwise any gap close by
function freeSpot(x, y) { if (y < surf(x) + 1) return [x, landTop(x) - 1]; for (let r = 1; r <= 4; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r && getT(x + dx, y + dy) === T.AIR && walk(x + dx, y + dy, false)) return [x + dx, y + dy]; return null; }
function unbury(c) { if (c.dead || c.hib || c.lair !== undefined || BURROWS.has(c.kind) || c.buried || !inSoil(c.x, c.y)) return false;
  if (c.y > surf(c.x) && !CLIMBERS[c.kind]) return false; const p = freeSpot(c.x, c.y); if (!p) return false;
  const dy = p[1] - c.y; c.x = p[0]; c.y = p[1]; c.px = c.x; c.py = c.y; c.path = null; if (c.home && c.home.y !== undefined && Math.abs(c.home.x - c.x) < 3) c.home = { x: c.home.x, y: c.home.y + Math.min(0, dy) }; return true; }
// anything new that would appear inside the soil appears on top of it instead
(() => { const mk = window.mkCreature; window.mkCreature = function (kind, x, y, o) { if (S && S.home && !(o && o.hib) && !BURROWS.has(kind) && y === surf(x) - 1 && inSoil(x, y)) y = landTop(x) - 1; return mk.call(this, kind, x, y, o); };
  const mf = window.mkFood; window.mkFood = function (kind, x, y, o) { if (S && S.home && y === surf(x) - 1 && inSoil(x, y)) y = landTop(x) - 1; return mf.call(this, kind, x, y, o); }; })();
X50.ticks.push(() => { if (!S.home || S.demo) return; const far = 320;
  // the smooth ground line: about 5 seconds for a layer of soil
  for (const [x, v] of GTOP) { const t = landTop(x); if (v !== t) GTOP.set(x, Math.abs(t - v) < 0.3 ? t : v + Math.sign(t - v) * 0.3); }
  for (const e of S.ents) { if (e.dead || Math.abs(e.x - S.home.x) > far) continue;
    if (!e.food) { if (e.def && !e.def.fly) unbury(e); continue; }
    if (e.root || e.kind === 'tree' || e.potted || e.bush !== undefined) continue;
    if (e.kind === 'flower') { const b = e.base ?? e.y; if (b < surf(e.x) && inSoil(e.x, b)) flowerStem(e, landTop(e.x) - 1); }
    else if (e.y < surf(e.x) && inSoil(e.x, e.y)) { e.y = landTop(e.x) - 1; if (e.py !== undefined) e.py = e.y; } }
  for (const a of S.ants) if (!a.dead && !a.flying && !a.falling && a.y < surf(a.x) && inSoil(a.x, a.y)) { const p = freeSpot(a.x, a.y); if (p) { a.x = p[0]; a.y = p[1]; a.px = a.x; a.py = a.y; a.path = null; } }
  const up = o => { if (o && o.on === undefined && o.y < surf(o.x) && inSoil(o.x, o.y)) o.y = landTop(o.x) - 1; };
  up(S.beacon); for (const d of S.decor || []) up(d); for (const q of S.squads || []) up(q.flag); for (const t of (x50().traps || [])) up(t);
  // loose food and pellets lying on the ground
  for (const k of [...S.items.keys()]) { const x = KX(k), y = KY(k); if (y >= surf(x) || !inSoil(x, y)) continue; const nk = K(x, landTop(x) - 1); const it = S.items.get(k); S.items.delete(k); const o = S.items.get(nk); if (o) { for (const c in it) if (typeof it[c] === 'number') o[c] = (o[c] || 0) + it[c]; } else S.items.set(nk, it); } });
(() => { const rs = window.restore; window.restore = function () { GTOP.clear(); const r = rs.apply(this, arguments); GTOP.clear(); return r; }; })();
// a wide building on raised, uneven ground gets a packed-soil footing, so no corner hangs in the air
function groundFoot(x, half, z) { if (!S || !S.home) return; const s = gtop(x); if (s >= surf(x)) return; let any = 0; const P = [];
  for (let dx = -half; dx <= half; dx++) { const g = gtop(x + dx); if (g > s + 0.1 && g - s < 6) { any = 1; P.push([x + dx, g]); } } if (!any) return;
  ctx.save(); const pat = soilPattern(); pat.setTransform(new DOMMatrix([z / 16, 0, 0, z / 16, wsx(0), wsy(0)]));
  for (const [cx, g] of P) { const d = Math.sign(cx - x), a = wsx(d > 0 ? cx - 0.05 : cx + 1.05), b = wsx(d > 0 ? cx + 0.75 : cx + 0.25), e = wsx(d > 0 ? cx + 1.25 : cx - 0.25), y0 = wsy(s), y1 = wsy(g) + 2;
    ctx.beginPath(); ctx.moveTo(a, y0); ctx.lineTo(b, y0); ctx.quadraticCurveTo(b, (y0 + y1) / 2, e, y1); ctx.lineTo(a, y1); ctx.closePath(); ctx.fillStyle = pat; ctx.fill(); ctx.fillStyle = 'rgba(40,20,5,.12)'; ctx.fill(); }
  ctx.restore(); }

// new soil slumps: where it stands two or more squares above the spot beside it, a layer slides over, so pits around tree trunks
// fill in and sharp little cliffs wear down to slopes. Nest openings, hills and water are left alone (addHumus checks that).
let slumpX = null, slumpT = -99; X50.ticks.push(() => { if (!S.home || S.demo || !S.humus || (S.t - slumpT < 1 && S.t >= slumpT)) return; slumpT = S.t;
  if (slumpX === null || slumpX > S.home.x + 300 || slumpX < S.home.x - 300) slumpX = S.home.x - 300; let done = 0;
  for (let n = 0; n < 150 && done < 2; n++) { const x = slumpX++; if (slumpX > S.home.x + 300) slumpX = S.home.x - 300; const h = landTop(x); let up = false; for (const d of [-1, 1]) if ((S.humus[x + d] || 0) > 0 && h - landTop(x + d) >= 2) up = true; if (!up) { let L = 1e9, R3 = 1e9; for (let d = 1; d <= 10; d++) { if ((S.humus[x - d] || 0) > 0) L = Math.min(L, landTop(x - d)); if ((S.humus[x + d] || 0) > 0) R3 = Math.min(R3, landTop(x + d)); } if (L < 1e9 && R3 < 1e9 && Math.max(L, R3) < h) up = true; } // a dip with raised soil on both sides fills level
    if (up && h - 1 >= surf(x) - 3 && addHumus(x)) done++; } });
