// roomsetup.js — rooms have to be built, like buildings in Timberborn.
// Painting a room makes a plan. The plan becomes a working room only when:
//   1. every tile is dug out,
//   2. it is big and tall enough for its type, and has at least one way in (from any side, the top or the bottom),
//   3. workers bring in materials (soft leaf bits for brood and resting rooms, soil pellets for the rest),
//   4. workers spend time setting it up; the furnishings appear piece by piece as a bar fills.
// Rooms that already existed in a save count as finished. Planned tiles live in S.x50.rplan, apart from S.rooms,
// so nothing in the game treats a room as working until it is done.
'use strict';
const RREQ = { queen: [12, 3], court: [10, 2], nursery: [8, 2], eggs: [6, 2], pupae: [6, 2], sun: [6, 2], store: [6, 2], honey: [6, 2], granary: [6, 2], garden: [8, 2], glow: [6, 2], midden: [6, 2], spoil: [4, 1], winterhall: [8, 2], barn: [8, 2], rest: [8, 2], barracks: [8, 2] };
const RMAT = r => ({ nursery: 'l', eggs: 'l', pupae: 'l', rest: 'l', queen: 'l', court: 'l', sun: 'l' })[r] || 'd';
const RMATN = { l: 'soft leaf bits', d: 'soil pellets' };
let RPLAN = [], RPLAN_T = -1;
for (const r in RREQ) if (ROOMS[r] && !ROOMS[r]._req) { ROOMS[r]._req = 1; ROOMS[r].tip += ` Needs at least ${RREQ[r][0]} spaces${RREQ[r][1] > 1 ? `, ${RREQ[r][1]} ants tall` : ''}, then a little setting up.`; }
function rplanX() { const X = x50(); X.rplan ||= {}; X.rrec ||= {}; return X; }
function planAt(k) { const X = S && S.x50; return X && X.rplan ? X.rplan[k] : undefined; }
function planSet(k, r) { rplanX().rplan[k] = r; RPLAN_T = -1; }
function planDel(k) { const X = S && S.x50; if (X && X.rplan && X.rplan[k] !== undefined) { delete X.rplan[k]; RPLAN_T = -1; return true; } return false; }
// group planned tiles into regions and work out where each one stands
function planRegions() {
  const X = S && S.x50; if (!X || !X.rplan) return (RPLAN = []);
  const seen = new Set(), out = [], P = X.rplan;
  for (const ks in P) { const k0 = +ks; if (seen.has(k0)) continue; const r = P[ks], tiles = [], q = [k0]; seen.add(k0);
    while (q.length) { const c = q.pop(); tiles.push(c); const x = KX(c), y = KY(c); for (const [dx, dy] of N4) { const nk = K(x + dx, y + dy); if (!seen.has(nk) && P[nk] === r) { seen.add(nk); q.push(nk); } } }
    const set = new Set(tiles), fin = new Set(), fq = [];
    for (const c of tiles) { const x = KX(c), y = KY(c); for (const [dx, dy] of N4) { const nk = K(x + dx, y + dy); if (!fin.has(nk) && S.rooms.get(nk) === r) { fin.add(nk); fq.push(nk); } } }
    while (fq.length && fin.size < 400) { const c = fq.pop(), x = KX(c), y = KY(c); for (const [dx, dy] of N4) { const nk = K(x + dx, y + dy); if (!fin.has(nk) && S.rooms.get(nk) === r) { fin.add(nk); fq.push(nk); } } } // a finished room it extends
    let undug = 0, cut = true, n = 0, run = new Map(), ent = false, x0 = 1e9, x1 = -1e9, y0 = 1e9, sx = 0; const colH = new Map();
    for (const c of [...tiles, ...fin]) { const x = KX(c), y = KY(c), air = getT(x, y) === T.AIR; run.set(x, (run.get(x) || 0) + 1); if (set.has(c) && !air) { undug++; if (!S.digOK || S.digOK.has(c)) cut = false; } if (!air) continue; n++; colH.set(x, (colH.get(x) || 0) + 1);
      for (const [dx, dy] of N4) { const nk = K(x + dx, y + dy); if (!set.has(nk) && !fin.has(nk) && getT(x + dx, y + dy) === T.AIR) ent = true; } }
    for (const c of tiles) { const x = KX(c), y = KY(c); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; sx += x; }
    const h = colH.size ? Math.max(...colH.values()) : 0, id = Math.min(...tiles), [mn, mh] = RREQ[r] || [4, 1];
    out.push({ r, tiles, set, fin, n, h, undug, ent, id, x0, x1, y0, cx: Math.round(sx / tiles.length), mn, mh, tot: tiles.length + fin.size, ph: run.size ? Math.max(...run.values()) : 0, cut: undug > 0 && cut, M: clamp(Math.ceil(tiles.length / 3), 2, 10), W: tiles.length * 24 });
  }
  // carry progress over when a region changes shape (its id is its lowest tile)
  const R = X.rrec ||= {}, used = new Set();
  for (const g of out) { let m = 0, w = 0; for (const id in R) if (g.set.has(+id)) { m += R[id].m || 0; w += R[id].w || 0; used.add(id); } for (const id of used) if (g.set.has(+id)) delete R[id]; R[g.id] = { m: Math.min(m, g.M), w: Math.min(w, g.W) }; }
  for (const id in R) if (!out.some(g => g.id === +id)) delete R[id];
  for (const g of out) { const rec = R[g.id];
    g.st = g.undug ? 'dig' : !g.ent ? 'door' : g.n < g.mn ? 'small' : g.h < g.mh ? 'short' : rec.m < g.M ? 'mat' : 'work';
    g.rec = rec; g.mat = RMAT(g.r); }
  out.sort((a, b) => (b.r === 'queen') - (a.r === 'queen')); // the queen's room is always furnished first
  RPLAN = out; RPLAN_T = S.t; return out;
}
function planWord(g) {
  if (g.tot < g.mn) return `Too small: add ${g.mn - g.tot}`; if (g.ph < g.mh) return `Make it ${g.mh} ants tall`; if (g.st === 'dig' && g.cut) return 'Dig a tunnel to it';
  return g.st === 'dig' ? `Digging out: ${g.undug} space${g.undug > 1 ? 's' : ''} left` : g.st === 'door' ? 'Needs a way in' : g.st === 'small' ? `Needs ${g.mn - g.n} more space${g.mn - g.n > 1 ? 's' : ''}` : g.st === 'short' ? `Needs to be ${g.mh} ants tall`
    : g.st === 'mat' ? `Bringing ${RMATN[g.mat]}: ${g.rec.m}/${g.M}` : `Setting up: ${Math.floor(g.rec.w / g.W * 100)}%`;
}
// a planned square and its dig mark belong together: soil without a mark gets one, rock drops out of the plan
function planHeal() { const X = S.x50; let ch = false; for (const ks in X.rplan) { const k = +ks, x = KX(k), y = KY(k), t = getT(x, y); if (t === T.AIR || t === T.WATER || S.digs.has(k) || S.fills.has(k)) continue;
    if (DIGT[t] || !seen(x, y)) { if (X.bpQ && X.bpQ.includes(k)) continue; S.digs.add(k); } else planDel(k); ch = true; } if (ch) computeDigReach(); }
// Marked soil left hanging in open air: ants need something to hold on to, so they can't walk out to it. After a few seconds it crumbles by itself.
let FLOATS = new Map(), FLOAT_S = null;
function crumbleTick() { if (FLOAT_S !== S) { FLOAT_S = S; FLOATS.clear(); } if (!S.digs.size) { FLOATS.clear(); return; } const held = new Set(), loose = new Set();
  for (const k0 of S.digs) { const x0 = KX(k0), y0 = KY(k0); if (held.has(k0) || loose.has(k0) || !DIGT[getT(x0, y0)] || !seen(x0, y0)) continue; const c = new Set([k0]), q = [k0]; let hold = false;
    while (q.length && !hold) { const k = q.pop(), x = KX(k), y = KY(k); for (const [dx, dy] of N8) { const nk = K(x + dx, y + dy); if (c.has(nk) || !SOLID[getT(x + dx, y + dy)]) continue; if (held.has(nk) || c.size > 1500) { hold = true; break; } c.add(nk); q.push(nk); } }
    for (const k of c) (hold ? held : loose).add(k); }
  for (const k of FLOATS.keys()) if (!loose.has(k) || !S.digs.has(k)) FLOATS.delete(k);
  let n = 0; const most = Math.max(3, Math.ceil(loose.size / 20)); for (const k of loose) { if (!S.digs.has(k)) continue; if (!FLOATS.has(k)) { FLOATS.set(k, S.t); continue; } if (S.t - FLOATS.get(k) < 6 || (S.busy.get(k) || 0) > S.t || n >= most) continue;
    const x = KX(k), y = KY(k); n++; emitCrumbs(x, y, 9, crumbCol(x, y)); setT(x, y, T.AIR); S.digs.delete(k); S.stats.dug++; FLOATS.delete(k); } if (n) computeDigReach(); }
// once a second: count the ants working in each plan, and finish rooms that are done
X50.ticks.push(() => {
  if (S.roomsDirty) { S.roomsDirty = false; computeRoomLabels(); } // a room that just grew is one room at once, not only after the next tap on the map
  crumbleTick();
  if (!S.x50 || !S.x50.rplan) return;
  planHeal(); planRegions();
  for (const g of RPLAN) { g.enr = 0; g.crew = 0; }
  for (const a of S.ants) { if (a.setupFor === undefined || a.setupFor === null) continue; const g = RPLAN.find(p => p.id === a.setupFor); if (!g) { a.setupFor = null; continue; } if (a.carry) g.enr++; if (a.setupWork > S.t && g.set.has(K(a.x, a.y))) g.crew++; }
  for (const g of RPLAN) if (g.st === 'work' && g.crew) {
    g.rec.w += Math.min(4, g.crew) * (typeof perkM === 'function' ? perkM('dig') : 1);
    if (g.rec.w >= g.W) { // done: the tiles become a real, working room
      for (const c of g.tiles) { S.rooms.set(c, g.r); delete S.x50.rplan[c]; dirtyTile(KX(c), KY(c)); }
      delete S.x50.rrec[g.id]; S.roomsDirty = false; computeRoomLabels(); RPLAN_T = -1;
      for (const a of S.ants) if (a.setupFor === g.id) { a.setupFor = null; a.setupWork = 0; }
      const sat = (S.sats || []).find(s => g.tiles.includes(K(s.x, s.y)));
      if (sat) { toast('A satellite nest is ready, with its own larder!', 'good', undefined, { x: sat.x, y: sat.y - 1 }); unlock('polydomy'); }
      else toast(`The ${ROOMS[g.r].name} is ready!`, 'good', undefined, { x: g.cx, y: g.y0 + 1 });
    } }
});
// a worker's setting-up errand: fetch materials from the surface, or work inside the room
function setupTask(a) {
  if (a.caste !== 'worker' || a.carry || !RPLAN.length) return false;
  if (RPLAN_T < 0) planRegions();
  const name = g => ROOMS[g.r].name;
  for (const g of RPLAN) {
    if (g.st === 'mat' && (g.enr || 0) + g.rec.m < g.M) {
      const ok = goTo(a, (x, y) => y < surf(x) && y >= surf(x) - 2, () => { a.carry = g.mat; a.setupFor = g.id;
        if (!goTo(a, (x, y, k) => g.set.has(k), () => { const rec = S.x50 && S.x50.rrec && S.x50.rrec[g.id]; if (rec) rec.m = Math.min(g.M, (rec.m || 0) + 1); a.carry = null; a.setupFor = null; RPLAN_T = -1; }, 9000)) { a.carry = null; a.setupFor = null; }
        else a.goal = `Bringing ${RMATN[g.mat]} to the new ${name(g)}`; }, 9000);
      if (ok) { g.enr = (g.enr || 0) + 1; a.setupFor = g.id; a.goal = `Fetching ${RMATN[g.mat]} for the new ${name(g)}`; return true; }
    }
    if (g.st === 'work' && (g.crew || 0) < 4) {
      if (goTo(a, (x, y, k) => g.set.has(k), () => { a.setupWork = S.t + 12; a.setupFor = g.id; }, 7000)) { g.crew = (g.crew || 0) + 1; a.setupFor = g.id; a.goal = `Setting up the new ${name(g)}`; return true; }
    }
  }
  return false;
}
// haulers and nurses take on setting-up errands now and then; diggers carrying soil drop it at a plan that needs pellets
(() => { for (const j of ['haul', 'nurse', 'dig']) { const f = JOBS[j]; JOBS[j] = function (a) { if (RPLAN.length && R() < (j === 'haul' ? 0.6 : 0.3) && setupTask(a)) return true; return f.apply(this, arguments); }; } })();
(() => { const dv = window.deliver; window.deliver = function (a) {
  if (a.carry === 'd' && RPLAN.length) { const g = RPLAN.find(p => p.st === 'mat' && p.mat === 'd' && (p.enr || 0) + p.rec.m < p.M);
    if (g && goTo(a, (x, y, k) => g.set.has(k), () => { const rec = S.x50 && S.x50.rrec && S.x50.rrec[g.id]; if (rec) rec.m = Math.min(g.M, (rec.m || 0) + 1); a.carry = null; a.setupFor = null; S.stats.pellets++; RPLAN_T = -1; }, 6000)) { g.enr = (g.enr || 0) + 1; a.setupFor = g.id; a.goal = `Bringing soil pellets to the new ${ROOMS[g.r].name}`; return true; } }
  return dv.apply(this, arguments); }; })();
(() => { const br = window.brain; window.brain = function (a) { // a worker setting up stays put and works
  if (a.setupWork > S.t && a.hunger >= 30 && !a.carry) { const g = RPLAN.find(p => p.id === a.setupFor); if (g && g.set.has(K(a.x, a.y))) { a.goal = `Setting up the new ${ROOMS[g.r].name}`; return; } }
  return br.apply(this, arguments); }; })();
// ---------- drawing a plan: dashed outline, materials, furniture appearing as the bar fills, and a status plaque ----------
X50.draws.push((tx0, tx1, ty0, ty1) => {
  if (!S.x50 || !S.x50.rplan || !RPLAN.length) return; const z = cam.z; if (z < 5) return;
  for (const g of RPLAN) { if (g.x1 < tx0 - 2 || g.x0 > tx1 + 2) continue; const col = ROOMS[g.r].col;
    ctx.save(); ctx.globalAlpha = 0.14; ctx.fillStyle = col; for (const c of g.tiles) ctx.fillRect(wsx(KX(c)), wsy(KY(c)), z + 0.5, z + 0.5); ctx.globalAlpha = 1;
    ctx.strokeStyle = col; ctx.lineWidth = Math.max(1, z * 0.06); ctx.setLineDash([z * 0.25, z * 0.18]); ctx.lineDashOffset = -S.t * 2; ctx.beginPath();
    for (const c of g.tiles) { const x = KX(c), y = KY(c); if (!g.set.has(K(x, y - 1)) && !g.fin.has(K(x, y - 1))) { ctx.moveTo(wsx(x), wsy(y)); ctx.lineTo(wsx(x + 1), wsy(y)); } if (!g.set.has(K(x, y + 1)) && !g.fin.has(K(x, y + 1))) { ctx.moveTo(wsx(x), wsy(y + 1)); ctx.lineTo(wsx(x + 1), wsy(y + 1)); }
      if (!g.set.has(K(x - 1, y)) && !g.fin.has(K(x - 1, y))) { ctx.moveTo(wsx(x), wsy(y)); ctx.lineTo(wsx(x), wsy(y + 1)); } if (!g.set.has(K(x + 1, y)) && !g.fin.has(K(x + 1, y))) { ctx.moveTo(wsx(x + 1), wsy(y)); ctx.lineTo(wsx(x + 1), wsy(y + 1)); } }
    ctx.stroke(); ctx.setLineDash([]); ctx.restore();
    // furniture fades in left to right as the work gets done
    if (g.st === 'work' && g.rec.w > 0 && typeof drawRoomFurnish === 'function' && z >= 8) { const fr = g.rec.w / g.W, cut = wsx(g.x0 + (g.x1 + 1 - g.x0) * fr);
      ctx.save(); ctx.beginPath(); ctx.rect(wsx(g.x0) - z, wsy(g.y0) - z * 4, cut - wsx(g.x0) + z, z * 40); ctx.clip(); try { drawRoomFurnish({ r: g.r, x: g.cx, y: g.y0, keys: g.tiles.filter(c => getT(KX(c), KY(c)) === T.AIR) }, z); } catch (e) { } ctx.restore(); }
    // delivered materials stacked on the floor
    if ((g.st === 'mat' || g.st === 'work') && g.rec.m > 0 && z >= 8) { let fy = -1e9; for (const c of g.tiles) if (KX(c) === g.cx && KY(c) > fy && getT(KX(c), KY(c)) === T.AIR) fy = KY(c); if (fy > -1e9) { const n = g.st === 'work' ? Math.ceil(g.rec.m * (1 - g.rec.w / g.W)) : g.rec.m; for (let i = 0; i < n; i++) drawItem(g.mat, wsx(g.cx + 0.2 + (i % 4) * 0.18), wsy(fy + 0.86 - Math.floor(i / 4) * 0.16), z * 0.09); } }
    // the plaque
    if (z >= 12) { const cx = wsx(g.cx + 0.5), y = wsy(g.y0 - 0.15), fs = Math.round(clamp(z * 0.55, 10, 15)), name = ROOMS[g.r].name, word = planWord(g), bad = g.tot < g.mn || g.ph < g.mh || g.cut || g.st === 'door' || g.st === 'small' || g.st === 'short';
      ctx.save(); ctx.font = '600 ' + fs + 'px Gluten, Nunito, sans-serif'; ctx.textAlign = 'center'; const m = ctx.measureText(name), asc = m.actualBoundingBoxAscent || fs * 0.72;
      ctx.font = '700 10px Nunito, sans-serif'; const ww = ctx.measureText(word).width; ctx.font = '600 ' + fs + 'px Gluten, Nunito, sans-serif';
      const bw = clamp(z * 2.4, 34, 70), w = Math.max(m.width, ww, bw) + fs * 1.3, top = y - asc - fs * 0.3, bot = y + 24, h = bot - top, x0 = cx - w / 2;
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.roundRect(x0 + 1.5, top + 2, w, h, 5); ctx.fill();
      const wg = ctx.createLinearGradient(0, top, 0, bot); wg.addColorStop(0, '#5e5040'); wg.addColorStop(1, '#3a3026'); ctx.fillStyle = wg; ctx.beginPath(); ctx.roundRect(x0, top, w, h, 5); ctx.fill(); // a paler, unfinished plank
      ctx.strokeStyle = '#1e1208'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.strokeStyle = col; ctx.globalAlpha = 0.6; ctx.lineWidth = 1; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.roundRect(x0 + 2.5, top + 2.5, w - 5, h - 5, 3); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillText(name, cx + 1, y + 1); ctx.fillStyle = mixHex(col, '#fff6e6', 0.35); ctx.fillText(name, cx, y);
      const by = y + 5, p = g.st === 'mat' ? g.rec.m / g.M : g.st === 'work' ? g.rec.w / g.W : g.st === 'dig' ? 0 : 0;
      ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.beginPath(); ctx.roundRect(cx - bw / 2 - 1, by - 1, bw + 2, 6, 3); ctx.fill();
      if (p > 0) { ctx.fillStyle = g.st === 'mat' ? '#ffb547' : '#6ec8ff'; ctx.beginPath(); ctx.roundRect(cx - bw / 2, by, Math.max(2, bw * p), 4, 2); ctx.fill(); }
      ctx.font = '700 10px Nunito, sans-serif'; ctx.fillStyle = bad ? '#ffb0a0' : 'rgba(255,240,215,.92)'; ctx.fillText(word, cx, by + 15);
      ctx.restore(); }
  }
});
