// The 50-idea expansion, part 4: managing the colony. Traffic jams and second lanes, room levels, blueprint mode,
// diet balance, aphid herding, and moving day.
'use strict';
x50fact('traffic', 'Colony', 'Ants and traffic', 'Ant trails almost never jam, even when they are packed. Ants keep a steady pace, take turns at narrow spots and spread out across wider paths. Some species build separate lanes for ants going out and coming home.');
x50fact('diet', 'Food', 'A balanced diet', 'Adult ants run on sugar, but the colony also needs protein for the larvae to grow. Foragers adjust what they collect: when protein runs short, more of them hunt insects instead of drinking nectar.');
x50fact('herding', 'Food', 'Ant ranchers', 'Ants guard aphids like cattle, carry them to fresh, juicy plants, and even bring their eggs underground for the winter. Some ants bite off the aphids\' wings so their herd cannot fly away.');
x50fact('moving', 'Colony', 'Moving day', 'Many ant colonies move house. After a flood, a cave-in or too much disturbance, workers carry the brood, the food and sometimes the queen herself to a new nest, all in a single day.');

// ---------- 21. traffic jams in one-ant-wide tunnels; a second lane fixes them ----------
const narrow = (x, y) => { const v = SOLID[getT(x - 1, y)] && SOLID[getT(x + 1, y)], h = SOLID[getT(x, y - 1)] && SOLID[getT(x, y + 1)]; return v || h; };
X50.ticks.push(() => {
  const cnt = new Map(); for (const a of S.ants) if (!a.dead && underground(a.x, a.y)) { const k = K(a.x, a.y); cnt.set(k, (cnt.get(k) || 0) + 1); }
  const jam = new Set(); for (const [k, n] of cnt) if (n >= 3 && narrow(KX(k), KY(k))) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) jam.add(K(KX(k) + dx, KY(k) + dy));
  S.jam = jam; for (const a of S.ants) a.jam = jam.has(K(a.x, a.y));
  if (jam.size >= 9) { const X = x50(); X.jamT = (X.jamT || 0) + 1; if (X.jamT > 40 && !X.jamTold) { X.jamTold = 1; const k = [...jam][0]; toast('Traffic jam in a narrow tunnel! Dig a second lane right beside it, or paint an ant highway.', 'bad', 'traffic', { x: KX(k), y: KY(k) }); unlock('traffic'); } } else if (S.x50) S.x50.jamT = 0;
});
X50.draws.push((tx0, tx1, ty0, ty1) => { if (!S.jam || !S.jam.size || cam.z < 6) return; const z = cam.z, pu = 0.5 + 0.5 * Math.sin(performance.now() / 250); ctx.fillStyle = `rgba(255,140,40,${(0.1 + pu * 0.1).toFixed(2)})`; for (const k of S.jam) { const x = KX(k), y = KY(k); if (!nearTile(x, y, tx0, tx1, ty0, ty1) || getT(x, y) !== T.AIR) continue; ctx.fillRect(wsx(x), wsy(y), z, z); } });

// ---------- 22. room levels II and III ----------
const RLV = { 2: { food: 15, res: 30, k: 1.5 }, 3: { food: 30, res: 70, k: 2 } };
const ROOM_BASE = {}; for (const r in ROOMS) ROOM_BASE[r] = { cap: ROOMS[r].cap, brood: ROOMS[r].brood };
const roomLv = r => (S.x50 && S.x50.rlv && S.x50.rlv[r]) || 1;
function applyRoomLevels() { for (const r in ROOMS) { const lv = roomLv(r), m = lv === 3 ? 2 : lv === 2 ? 1.5 : 1, b = ROOM_BASE[r]; if (!b) continue; if (b.cap) ROOMS[r].cap = Math.round(b.cap * m); if (b.brood) ROOMS[r].brood = Math.round(b.brood * m); } if (S) S.roomsDirty = true; }
function roomUp(r) { const X = x50(); X.rlv ||= {}; const lv = roomLv(r) + 1, c = RLV[lv]; if (!c) return; if (S.research < c.res) return toast('Needs ' + c.res + ' research.'); if (!spendFood(c.food)) return toast('Needs ' + c.food + ' food.'); S.research -= c.res; X.rlv[r] = lv; applyRoomLevels(); toast(ROOMS[r].name + ' upgraded to level ' + (lv === 2 ? 'II' : 'III') + '!', 'good'); }
(() => { const res = window.restore; window.restore = function () { const r = res.apply(this, arguments); applyRoomLevels(); return r; }; const bm = window.broodMult; window.broodMult = function (stage, room) { const v = bm.apply(this, arguments); return room && roomLv(room) > 1 ? 1 + (v - 1) * (roomLv(room) === 3 ? 1.5 : 1.25) : v; }; })();
X50.orders.push({ id: 'rlv', title: 'Room levels', show: () => S.roomCount && Object.keys(S.roomCount).some(r => S.roomCount[r] > 0), html: () => { const rs = Object.keys(S.roomCount || {}).filter(r => S.roomCount[r] > 0 && ROOMS[r]);
  return '<span>Upgraded rooms hold more, or raise brood faster.</span><div class="pcs sm">' + rs.map(r => { const lv = roomLv(r), c = RLV[lv + 1];
    return pcd({ p: 'r:' + r, t: ROOMS[r].name, badge: ['', 'I', 'II', 'III'][lv], cls: c ? '' : 'own', f: c ? `<button class="btn ${S.research >= c.res ? 'sun' : 'ghost'} mini" aria-label="Upgrade ${ROOMS[r].name} to level ${lv + 1}" onclick="roomUp('${r}');ordersScreen()">Upgrade</button><small class="lkk">${c.food} food, ${c.res} research</small>` : '<span class="okk">Top level</span>' }); }).join('') + '</div>'; } });
X50.draws.push(() => { if (!S.roomLabels || cam.z < 8 || !S.x50 || !S.x50.rlv) return; const z = cam.z; for (const L of S.roomLabels) { const lv = roomLv(L.r); if (lv < 2) continue; const x = wsx(L.x + 0.5), y = wsy(L.y) - Math.max(10, z * 0.3);
  for (let i = 0; i < lv - 1; i++) { const sx = x + (i - (lv - 2) / 2) * 12, s = 5; ctx.fillStyle = '#ffd24a'; ctx.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? s * 0.45 : s, an = k / 10 * TAU - Math.PI / 2; ctx.lineTo(sx + Math.cos(an) * r, y + Math.sin(an) * r); } ctx.closePath(); ctx.fill(); } } });

// ---------- 23. blueprint mode: ants dig in the order you paint ----------
X50.ticks.push(() => {
  const X = x50(); X.bpQ ||= []; if (!X.bp && !X.bpQ.length) return;
  if (X.bp && S.digs.size > 10) { const all = [...S.digs].sort((a, b) => dfHas(b) - dfHas(a)), keep = all.slice(0, 10), rest = all.slice(10); /* dig-first marks jump the line */ for (const k of rest) { S.digs.delete(k); if (!X.bpQ.includes(k)) X.bpQ.push(k); } if (rest.length && typeof computeDigReach === 'function') computeDigReach(); }
  let moved = 0; if (X.bp && X.bpQ.length && S.digs.size && S.digOK) { const out = [...S.digs].filter(k => !S.digOK.has(k)); if (out.length) { for (const k of out) { S.digs.delete(k); X.bpQ.push(k); } moved++; } } // marks nobody can reach yet go to the back, so they never hold up the rest
  while (S.digs.size < 10 && X.bpQ.length) { const fi = X.bpQ.findIndex(dfHas), k = X.bpQ.splice(Math.max(0, fi), 1)[0]; if (DIGT[getT(KX(k), KY(k))]) { S.digs.add(k); moved++; } }
  if (moved && typeof computeDigReach === 'function') computeDigReach();
});
X50.orders.push({ id: 'bp', title: 'Blueprint mode', html: () => `Ants dig in the exact order you paint.${(x50().bpQ || []).length ? ` <b>${x50().bpQ.length}</b> spaces are waiting.` : ''}<span class="seg">${ordBtn('Off', !x50().bp, 'x50().bp=0')}${ordBtn('On', !!x50().bp, 'x50().bp=1')}${(x50().bpQ || []).length ? ordBtn('Clear the plan', false, 'x50().bpQ=[]') : ''}</span>` });
X50.draws.push((tx0, tx1, ty0, ty1) => { const q = S.x50 && S.x50.bpQ; if (!q || !q.length || cam.z < 4) return; const z = cam.z; ctx.save(); ctx.strokeStyle = 'rgba(120,190,255,.7)'; ctx.fillStyle = 'rgba(80,150,255,.12)'; ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
  q.forEach((k, i) => { const x = KX(k), y = KY(k); if (!nearTile(x, y, tx0, tx1, ty0, ty1)) return; ctx.fillRect(wsx(x) + 1, wsy(y) + 1, z - 2, z - 2); ctx.strokeRect(wsx(x) + 1.5, wsy(y) + 1.5, z - 3, z - 3); if (z >= 18 && i < 99) { ctx.fillStyle = 'rgba(200,230,255,.8)'; ctx.font = '700 ' + Math.round(z * 0.3) + 'px Nunito'; ctx.textAlign = 'center'; ctx.fillText(i + 1, wsx(x + 0.5), wsy(y + 0.62)); ctx.fillStyle = 'rgba(80,150,255,.12)'; } });
  ctx.restore(); });

// ---------- 26. diet balance ----------
function dietMix() { const t = S.tot || {}, s = t.s || 0, p = (t.p || 0) + (t.f || 0), e = t.e || 0, all = s + p + e; if (all < 6) return { k: 1, txt: 'Too little food stored to tell yet.' };
  const ps = s / all, pp = (p + e) / all; if (ps >= 0.2 && pp >= 0.2 && (ps < 0.25 || pp < 0.25)) return { k: 1, txt: `Nearly balanced: ${Math.round(ps * 100)}% sugar, ${Math.round(pp * 100)}% protein and seeds.` };
  if (ps >= 0.25 && pp >= 0.25) return { k: 1.08, txt: `Balanced: ${Math.round(ps * 100)}% sugar, ${Math.round(pp * 100)}% protein and seeds. Workers are 8% faster.` };
  return { k: 0.92, txt: ps < 0.2 ? `Short on sugar (${Math.round(ps * 100)}%). Workers tire faster: 8% slower. Find flowers or aphids.` : `Short on protein (${Math.round(pp * 100)}%). Larvae and workers suffer: 8% slower. Hunt or gather seeds.`, bad: true }; }
X50.ticks.push(() => { const d = dietMix(); S.dietK = d.k; if (d.bad && workers().length > 10) { const X = x50(); if (!X.dietTold) { X.dietTold = 1; toast(d.txt, 'bad', 'diet'); unlock('diet'); } } });
X50.orders.push({ id: 'diet', title: 'Diet', html: () => { const t = S.tot || {}, s = t.s || 0, all = s + (t.p || 0) + (t.f || 0) + (t.e || 0), k = all ? s / all * 100 : 50; return `<span class="dietb"><i style="width:${k}%"></i></span>${dietMix().txt}<small class="lkk">Aim for at least a quarter of each.</small>`; } });

// ---------- 12. aphid herding: herds grow when tended, tire their plant, and can be moved ----------
X50.ticks.push(() => {
  for (const e of S.ents) { if (e.kind !== 'aphids' || e.dead || !(e.n > 0)) continue; e.fresh = e.fresh ?? 1; e.fresh = Math.max(0.4, e.fresh - 0.3 / BIO);
    const tended = S.ants.some(a => !a.dead && Math.abs(a.x - e.x) <= 2 && Math.abs(a.y - e.y) <= 2); if (tended) { e.tendT = S.t; e.n = Math.min(18, e.n + 1.2 / BIO); }
    e.amt = Math.max(0, Math.min(e.max || 10, e.amt + (e.fresh - 0.7) * e.n * 0.3 / BIO)); }
});
function herdMove(id) { const e = S.ents.find(o => o.id === id); if (!e) return; if (!spendFood(2)) return toast('Moving a herd costs 2 food (snacks for the movers).');
  const ok = S.ents.filter(o => !o.dead && (o.kind === 'flower' || o.kind === 'tree' || o.kind === 'berries') && Math.abs(o.x - S.home.x) < 50 && !S.ents.some(h => h !== e && h.kind === 'aphids' && !h.dead && Math.abs(h.x - o.x) < 6));
  if (!ok.length) return toast('No fresh plant nearby without a herd on it.'); ok.sort((a, b) => Math.abs(a.x - e.x) - Math.abs(b.x - e.x)); const p = ok[0];
  e.x = p.x; e.y = p.y; e.px = p.x; e.py = p.y; e.base = p.base ?? p.y; e.fresh = 1; toast('Your ants carried the herd to a fresh plant. It will make more honeydew there.', 'good', 'herding', e); unlock('herding'); }
X50.orders.push({ id: 'herd', title: 'Aphid herds', show: () => S.ents.some(e => e.kind === 'aphids' && !e.dead && e.found && Math.abs(e.x - S.home.x) < 60), html: () => {
  const hs = S.ents.filter(e => e.kind === 'aphids' && !e.dead && e.found && Math.abs(e.x - S.home.x) < 60).slice(0, 8);
  return 'Move a herd when its plant wears out.<div class="rws">' + hs.map(e => { const f = Math.round((e.fresh ?? 1) * 100);
    return `<div class="rw"><div><b>${Math.round(e.n)} aphids</b><small>${Math.abs(e.x - S.home.x)} steps ${e.x < S.home.x ? 'left' : 'right'}${e.tendT && S.t - e.tendT < DAY ? ', tended' : ''}</small>${mbar(f, f < 60 ? '#e8634a' : '#7ccf6a')}</div>${f < 85 ? `<button class="btn ghost mini" onclick="herdMove(${e.id});ordersScreen()">Move · 2 food</button>` : ''}</div>`; }).join('') + '</div>'; } });

// ---------- 4. moving day ----------
function moveColony() { closeModal(); x50().movePick = 1; toast('Moving day: tap a spot on the surface for the new nest.', 'fact', 'moving'); unlock('moving'); }
function movePickAt(x, y) { const X = S.x50; if (!X || !X.movePick) return false; X.movePick = 0; x = Math.floor(x); const s = surf(x); if (s >= WL - 1 || Math.abs(x - S.home.x) < 12) { toast('Pick dry ground at least 12 ant steps from the current nest.'); return true; }
  S.home.x = x; W.home = S.home; S.home.y = s; const plan = typeof queenPlan === 'function' ? queenPlan(x) : null; if (plan) for (const k of plan) S.digs.add(k); if (typeof computeDigReach === 'function') computeDigReach();
  X.moved = S.t; toast('The colony is moving! Workers will dig the new nest, then the queen follows. Paint new rooms there and nurses will carry the brood over.', 'good', 'moving', { x, y: s }); return true; }
(() => { addEventListener('DOMContentLoaded', () => { const tt = window.tapTool; window.tapTool = function (x, y) { if (movePickAt(x, y)) return; return tt.apply(this, arguments); }; }); const pa = window.pickAt; window.pickAt = function (x, y) { if (movePickAt(x, y)) return; return pa.apply(this, arguments); }; })();
X50.orders.push({ id: 'move', title: 'Moving day', html: () => `Workers dig a new nest. The queen moves in when it's ready.<span class="seg"><button class="btn ghost" onclick="moveColony()">Pick a new site</button></span>` });
X50.ticks.push(() => { const X = x50(), q = queen(); if (!q || X.floodHint) return; if (typeof wetAt === 'function' && tAt(q.x, q.y) === T.WATER) { X.floodHint = 1; toast('Your queen\'s chamber is flooding! If it keeps happening, consider Moving day in Orders.', 'bad', 'moving', q); } });
