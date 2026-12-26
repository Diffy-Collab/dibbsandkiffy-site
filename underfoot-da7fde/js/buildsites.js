// buildsites.js — nothing builds instantly. Placing a building (or painting one) marks a construction site:
// a see-through outline of what it will be, with stakes and a plaque. Workers carry in materials (soil pellets or
// leaf bits), then work on it until the bar fills, and only then does it appear and start working.
// How it works: the game's own placement code runs as usual (so every rule and cost still applies), but what it adds
// is captured, taken back out, and kept in the site (S.x50.bsites) until the site is finished.
'use strict';
const BS_SETS = ['pebbles', 'bridges', 'awnings', 'gates', 'hw', 'lift'];
const BS_ARRS = ['chimneys', 'dews', 'thatch', 'wheels', 'decor', 'leafNests'];
const BSPEC = { // material, how many, and how much work (worker-seconds); paint builds count per tile
  hw: ['d', 0.25, 2], lift: ['l', 0.3, 3], pebble: ['d', 0.8, 4], bridge: [null, 0, 4], awning: ['l', 0.5, 4],
  wheel: ['l', 3, 30], gate: ['d', 2, 20], thatch: ['l', 6, 50], chimney: ['d', 5, 40], beacon: ['l', 1, 12], dew: ['l', 3, 25],
  leafnest: ['l', 4, 40], hotel: ['l', 5, 45], pit: [null, 0, 22], resin: ['l', 2, 18], post: ['d', 3, 22], decor: ['d', 1, 10],
};
const BS_PAINT = { hw: 1, lift: 1, pebble: 1, bridge: 1, awning: 1 };
const BS_NAME = k => k === 'decor' ? 'decoration' : (BUILDS[k] ? BUILDS[k][0] : k).toLowerCase();
let BS_CAPTURE = 0;
function bsites() { const X = x50(); X.bsites ||= []; return X.bsites; }
// run a placement and catch everything it adds
// pending sites count as taken spots while a new one is placed, so the game's own spacing and limit rules see them
function bsInject() { const X = x50(), J = { sets: {}, arrs: {}, hotels: [], traps: [] };
  for (const s of bsites()) { const A = s.add;
    for (const n in A.sets) for (const k of A.sets[n]) if (!S[n].has(k)) { S[n].add(k); (J.sets[n] ||= []).push(k); }
    for (const n in A.arrs) { S[n] ||= []; for (const o of A.arrs[n]) { S[n].push(o); (J.arrs[n] ||= []).push(o); } }
    if (A.hotels.length) { X.hotels ||= []; for (const o of A.hotels) { X.hotels.push(o); J.hotels.push(o); } }
    if (A.traps.length) { X.traps ||= []; for (const o of A.traps) { X.traps.push(o); J.traps.push(o); } } }
  return J; }
function bsEject(J) { const X = x50();
  for (const n in J.sets) for (const k of J.sets[n]) S[n].delete(k);
  for (const n in J.arrs) S[n] = S[n].filter(o => !J.arrs[n].includes(o));
  if (J.hotels.length) X.hotels = X.hotels.filter(o => !J.hotels.includes(o));
  if (J.traps.length) X.traps = X.traps.filter(o => !J.traps.includes(o)); }
function bsCapture(fn) {
  const J = bsInject(); try { return bsCapture2(fn); } finally { bsEject(J); } }
function bsCapture2(fn) {
  const X = x50(), snap = { sets: {}, arrs: {}, hotels: (X.hotels || []).slice(), traps: (X.traps || []).slice(), beacon: S.beacon, rooms: new Map(S.rooms) };
  for (const n of BS_SETS) snap.sets[n] = new Set(S[n] || []);
  for (const n of BS_ARRS) snap.arrs[n] = (S[n] || []).slice();
  const tiles = [], msgs = [], st = window.setT, to = window.toast, ul = window.unlock;
  window.setT = function (x, y, t) { tiles.push([x, y, getT(x, y), t]); return st.apply(this, arguments); };
  window.toast = function () { msgs.push(['t', [...arguments]]); };
  window.unlock = function () { msgs.push(['u', [...arguments]]); };
  BS_CAPTURE++; let r;
  try { r = fn(); } finally { window.setT = st; window.toast = to; window.unlock = ul; BS_CAPTURE--; }
  const add = { sets: {}, arrs: {}, hotels: (X.hotels || []).filter(o => !snap.hotels.includes(o)), traps: (X.traps || []).filter(o => !snap.traps.includes(o)), beacon: S.beacon && S.beacon !== snap.beacon ? S.beacon : null, rooms: [] };
  let any = add.hotels.length || add.traps.length || add.beacon ? 1 : 0;
  for (const n of BS_SETS) { const a = [...(S[n] || [])].filter(k => !snap.sets[n].has(k)); if (a.length) { add.sets[n] = a; any = 1; } }
  for (const n of BS_ARRS) { const a = (S[n] || []).filter(o => !snap.arrs[n].includes(o)); if (a.length) { add.arrs[n] = a; any = 1; } }
  for (const [k, v] of S.rooms) if (snap.rooms.get(k) !== v) add.rooms.push([k, v]);
  return { any, add, tiles, msgs, snap, r };
}
function bsReplay(msgs) { for (const [k, a] of msgs) { try { if (k === 't') toast(...a); else unlock(...a); } catch (e) { } } }
// take the captured things back out of the world
function bsRevert(c) {
  const A = c.add, X = x50();
  for (const n in A.sets) for (const k of A.sets[n]) S[n].delete(k);
  for (const n in A.arrs) S[n] = S[n].filter(o => !A.arrs[n].includes(o));
  if (A.hotels.length) X.hotels = X.hotels.filter(o => !A.hotels.includes(o));
  if (A.traps.length) X.traps = X.traps.filter(o => !A.traps.includes(o));
  if (A.beacon) S.beacon = c.snap.beacon;
  for (const [k] of A.rooms) { const was = c.snap.rooms.get(k); if (was === undefined) S.rooms.delete(k); else S.rooms.set(k, was); }
  if (A.rooms.length) S.roomsDirty = true;
  for (let i = c.tiles.length - 1; i >= 0; i--) { const [x, y, old] = c.tiles[i]; setT(x, y, old); }
}
// where a site is, and how big
function bsBox(type, A) {
  const P = []; const push = (x, y, w = 1, h = 1) => P.push([x, y, x + w, y + h]);
  for (const n in A.sets) for (const k of A.sets[n]) push(KX(k), KY(k));
  for (const o of A.arrs.chimneys || []) { const s = gtop(o.x); push(o.x - 0.5, s - 2.6, 2, 2.6); }
  for (const o of A.arrs.dews || []) { const s = gtop(o.x); push(o.x - 0.6, s - 2.5, 2.2, 2.5); }
  for (const x of A.arrs.thatch || []) { const s = gtop(x); push(x - 3.7, s - 2.8, 8.4, 3); }
  for (const o of A.arrs.wheels || []) push(o.x - 0.4, o.y - 0.4, 1.8, 1.8);
  for (const o of A.arrs.decor || []) push(o.x, o.y - 0.4, 1, 1.4);
  for (const o of A.arrs.leafNests || []) push(o.x - 1.7, o.y - 1.4, 4.4, 3.2);
  for (const o of A.hotels) { const s = gtop(o.x); push(o.x - 1, s - 4.4, 3, 4.4); }
  for (const o of A.traps) push(o.x - 0.3, o.y + 0.2, 1.6, 0.8);
  if (A.beacon) push(A.beacon.x, A.beacon.y - 2.2, 1, 3.2);
  if (!P.length) return null;
  return [Math.min(...P.map(p => p[0])), Math.min(...P.map(p => p[1])), Math.max(...P.map(p => p[2])), Math.max(...P.map(p => p[3]))];
}
function bsCount(A) { let n = 0; for (const k in A.sets) n += A.sets[k].length; return n; }
function bsNeeds(s) { const sp = BSPEC[s.type] || ['d', 2, 20], n = BS_PAINT[s.type] ? Math.max(1, bsCount(s.add)) : 1;
  s.m = sp[0]; s.M = sp[0] ? Math.max(1, Math.round(BS_PAINT[s.type] ? sp[1] * n : sp[1])) : 0; s.W = BS_PAINT[s.type] ? Math.max(6, sp[2] * n) : sp[2]; s.box = bsBox(s.type, s.add); }
function bsStage(s) { return s.got < s.M ? 'mat' : 'work'; }
function bsWord(s) { return bsStage(s) === 'mat' ? `Bringing ${RMATN[s.m]}: ${s.got}/${s.M}` : `Building: ${Math.floor(s.w / s.W * 100)}%`; }
// place a site from a captured placement (paint builds join a site next to them)
function bsPlace(type, c) {
  bsRevert(c);
  const list = bsites();
  if (BS_PAINT[type]) { const n = Object.keys(c.add.sets)[0], keys = c.add.sets[n] || [];
    const near = list.find(s => s.type === type && s.add.sets[n] && s.w < s.W && s.add.sets[n].some(k => keys.some(q => Math.abs(KX(k) - KX(q)) <= 1 && Math.abs(KY(k) - KY(q)) <= 1)));
    if (near) { for (const k of keys) if (!near.add.sets[n].includes(k)) near.add.sets[n].push(k); bsNeeds(near); return near; } }
  const s = { id: (x50().bsid = (x50().bsid || 0) + 1), type, add: { sets: c.add.sets, arrs: c.add.arrs, hotels: c.add.hotels, traps: c.add.traps, beacon: c.add.beacon, rooms: c.add.rooms }, tiles: c.tiles, msgs: c.msgs.filter(m => m[0] === 'u' || (m[1][1] === 'good')), got: 0, w: 0, t0: S.t };
  if (type === 'beacon') { x50().bsites = list.filter(o => o.type !== 'beacon'); } // one beacon: a new one replaces a beacon still being built
  bsNeeds(s); bsites().push(s);
  if (typeof chron === 'function') chron('colony', `Marked out a new ${BS_NAME(type)}`, s.box ? { x: Math.round((s.box[0] + s.box[2]) / 2), y: Math.round(s.box[3]) - 1 } : null);
  return s;
}
// finished: put everything back into the world and send the messages the game would have sent
function bsFinish(s) {
  const A = s.add, X = x50();
  for (const n in A.sets) for (const k of A.sets[n]) S[n].add(k);
  for (const n in A.arrs) { S[n] ||= []; for (const o of A.arrs[n]) S[n].push(o); }
  if (A.hotels.length) { X.hotels ||= []; for (const o of A.hotels) { o.at = S.t; X.hotels.push(o); } }
  if (A.traps.length) { X.traps ||= []; for (const o of A.traps) X.traps.push(o); }
  if (A.beacon) S.beacon = A.beacon;
  for (const [k, v] of A.rooms) S.rooms.set(k, v); if (A.rooms.length) { S.roomsDirty = true; }
  for (const [x, y, , t] of s.tiles) setT(x, y, t);
  X.bsites = bsites().filter(o => o !== s);
  for (const a of S.ants) if (a.bsFor === s.id) { a.bsFor = null; a.bsWork = 0; }
  bsReplay(s.msgs); if (!s.msgs.some(m => m[0] === 't')) toast(`The ${BS_NAME(s.type)} is finished.`, 'good', undefined, s.box ? { x: Math.round((s.box[0] + s.box[2]) / 2), y: Math.round(s.box[3]) - 1 } : undefined);
}
function bsCancelAt(x, y) { // painting Remove (or erasing) over a site takes it away; a painted site just loses that tile
  const X = S.x50; if (!X || !X.bsites) return false; let hit = false;
  for (const s of X.bsites.slice()) { if (BS_PAINT[s.type]) { for (const n in s.add.sets) { const i = s.add.sets[n].indexOf(K(x, y)); if (i >= 0) { s.add.sets[n].splice(i, 1); hit = true; } } if (!bsCount(s.add)) X.bsites = X.bsites.filter(o => o !== s); else bsNeeds(s); }
    else if (s.box && x >= Math.floor(s.box[0]) && x < Math.ceil(s.box[2]) && y >= Math.floor(s.box[1]) && y < Math.ceil(s.box[3])) { X.bsites = X.bsites.filter(o => o !== s); hit = true; } }
  return hit;
}
// ---------- hooks into placing ----------
(() => { const ab = window.applyBuild; window.applyBuild = function (x, y, erase) {
  if (BS_CAPTURE || !S || S.demo) return ab.apply(this, arguments);
  if (erase || buildType === 'rm') { bsCancelAt(x, y); return ab.apply(this, arguments); }
  if (!BS_PAINT[buildType]) return ab.apply(this, arguments);
  const c = bsCapture(() => ab.call(this, x, y, erase)); if (!c.any) { bsReplay(c.msgs); return c.r; }
  const fee = bsTrackFee(buildType, K(x, y)); // highways and lifts cost food per tile, paid as you paint; a tile with both only costs once
  if (fee && !spendFood(fee)) { bsRevert(c); if (!bsFeeTold || S.t - bsFeeTold > 3) { bsFeeTold = S.t; toast(`Not enough food: each tile of ${BS_NAME(buildType)} costs ${fee} food.`, 'bad'); } return c.r; }
  bsPlace(buildType, c); return c.r; }; })();
const BS_FEE = { hw: 1, lift: 2 }; let bsFeeTold = 0;
const hwHas = k => S.hw.has(k) || ((S.x50 && S.x50.bsites) || []).some(s => s.type === 'hw' && s.add.sets.hw && s.add.sets.hw.includes(k));
/* highway and lift on one tile: you pay for the dearer one only (the lift), since ants only get one bonus there */
function bsTrackFee(type, k) { const f = BS_FEE[type] || 0; if (type === 'hw' && liftHas(k)) return 0; if (type === 'lift' && hwHas(k)) return f - BS_FEE.hw; return f; }
(() => { const bt = window.buildTapAt; window.buildTapAt = function (x, y) {
  if (BS_CAPTURE || !S || S.demo || buildType === 'sat' || buildType === 'rm') return bt.apply(this, arguments);
  const type = buildType.startsWith('decor:') ? 'decor' : buildType;
  if (type === 'beacon' && S.beacon && Math.abs(S.beacon.x - x) <= 1) return bt.apply(this, arguments); // tapping the beacon again removes it, right away
  const c = bsCapture(() => bt.call(this, x, y)); if (!c.any) { bsReplay(c.msgs); return c.r; }
  const s = bsPlace(type, c);
  const at = s.box ? { x: Math.round((s.box[0] + s.box[2]) / 2), y: Math.round(s.box[3]) - 1 } : { x, y };
  toast(`${BS_NAME(type).charAt(0).toUpperCase() + BS_NAME(type).slice(1)} marked out. Workers will ${s.M ? 'bring ' + RMATN[s.m] + ' and ' : ''}build it.`, 'good', undefined, at);
  return c.r; }; })();
// ---------- workers ----------
function bsNear(s, x, y) { const b = s.box; return b && x >= Math.floor(b[0]) - 1 && x <= Math.ceil(b[2]) && y >= Math.floor(b[1]) - 1 && y <= Math.ceil(b[3]); }
function bsTask(a) {
  const L = S.x50 && S.x50.bsites; if (!L || !L.length || a.caste !== 'worker' || a.carry) return false;
  for (const s of L) { if (!s.box) continue;
    const enr = S.ants.filter(b => b.bsFor === s.id && b.carry).length, crew = S.ants.filter(b => b.bsFor === s.id && b.bsWork > S.t).length;
    if (bsStage(s) === 'mat' && enr + s.got < s.M) {
      if (goTo(a, (x, y) => y < surf(x) && y >= surf(x) - 2, () => { a.carry = s.m; a.bsFor = s.id;
        if (!goTo(a, (x, y) => bsNear(s, x, y), () => { s.got = Math.min(s.M, s.got + 1); a.carry = null; a.bsFor = null; }, 9000)) { a.carry = null; a.bsFor = null; }
        else a.goal = `Bringing ${RMATN[s.m]} to the new ${BS_NAME(s.type)}`; }, 9000)) { a.bsFor = s.id; a.goal = `Fetching ${RMATN[s.m]} for the new ${BS_NAME(s.type)}`; return true; }
    }
    if (bsStage(s) === 'work' && crew < 4) {
      if (goTo(a, (x, y) => bsNear(s, x, y), () => { a.bsWork = S.t + 12; a.bsFor = s.id; }, 8000)) { a.bsFor = s.id; a.goal = `Building the new ${BS_NAME(s.type)}`; return true; }
    }
  }
  return false;
}
(() => { for (const j of ['haul', 'nurse', 'dig', 'forage']) { const f = JOBS[j]; JOBS[j] = function (a) { const L = S.x50 && S.x50.bsites; if (L && L.length && R() < (j === 'haul' ? 0.55 : 0.25) && bsTask(a)) return true; return f.apply(this, arguments); }; } })();
(() => { const br = window.brain; window.brain = function (a) { // a builder stays at the site and works
  if (a.bsWork > S.t && a.hunger >= 30 && !a.carry) { const s = S.x50 && S.x50.bsites && S.x50.bsites.find(o => o.id === a.bsFor); if (s && bsNear(s, a.x, a.y)) { a.goal = `Building the new ${BS_NAME(s.type)}`; return; } }
  return br.apply(this, arguments); }; })();
(() => { const dv = window.deliver; window.deliver = function (a) { // diggers carrying soil drop it at a site that needs pellets
  const L = S.x50 && S.x50.bsites; if (a.carry === 'd' && L && L.length) { const s = L.find(o => o.box && o.m === 'd' && o.got + S.ants.filter(b => b.bsFor === o.id && b.carry).length < o.M);
    if (s && goTo(a, (x, y) => bsNear(s, x, y), () => { s.got = Math.min(s.M, s.got + 1); a.carry = null; a.bsFor = null; S.stats.pellets++; }, 6000)) { a.bsFor = s.id; a.goal = `Bringing soil pellets to the new ${BS_NAME(s.type)}`; return true; } }
  return dv.apply(this, arguments); }; })();
X50.ticks.push(() => {
  const L = S.x50 && S.x50.bsites; if (!L || !L.length) return;
  for (const s of L.slice()) { if (!s.box) { S.x50.bsites = L.filter(o => o !== s); continue; } if (bsStage(s) !== 'work') continue;
    const crew = S.ants.filter(a => a.bsFor === s.id && a.bsWork > S.t && bsNear(s, a.x, a.y)).length;
    if (crew) { s.w += Math.min(4, crew); if (s.w >= s.W) bsFinish(s); } }
});
// ---------- drawing: a see-through preview of the building, stakes and string, and a plaque ----------
function bsGhost(s, tx0, tx1, ty0, ty1) {
  const A = s.add, z = cam.z;
  const B = { pebbles: new Set(A.sets.pebbles || []), bridges: new Set(A.sets.bridges || []), awnings: new Set(A.sets.awnings || []), gates: new Set(A.sets.gates || []), chimneys: A.arrs.chimneys || [], dews: A.arrs.dews || [], beacon: A.beacon };
  try { drawBuildArt2(tx0, tx1, ty0, ty1, B); drawBuildArt3(tx0, tx1, ty0, ty1, { hw: new Set(A.sets.hw || []), lift: new Set(A.sets.lift || []), wheels: A.arrs.wheels || [] }); } catch (e) { }
  const swap = (k, v, fn) => { const keep = S[k]; S[k] = v; try { fn(); } catch (e) { } finally { S[k] = keep; } };
  if (A.arrs.thatch) swap('thatch', A.arrs.thatch, () => drawThatch(tx0, tx1));
  if (A.arrs.leafNests) swap('leafNests', A.arrs.leafNests, () => drawLeafNests(tx0, tx1));
  if (A.arrs.decor) swap('decor', A.arrs.decor, () => drawDecorItems(tx0, tx1, ty0, ty1));
  for (const o of A.hotels) { ctx.save(); ctx.translate(wsx(o.x + 0.5), wsy(gtop(o.x))); if (isFlip('hotel:' + o.x)) ctx.scale(-1, 1); HOTEL_CUR = { tubes: [], bees: 0 }; try { hotelArt(z, 0); } catch (e) { } HOTEL_CUR = null; ctx.restore(); }
  for (const o of A.traps) { ctx.save(); ctx.translate(wsx(o.x + 0.5), wsy(o.y + 1)); if (isFlip('trap:' + o.x + ',' + o.k)) ctx.scale(-1, 1); try { trapSprite(ctx, o.k, z, 0); } catch (e) { } ctx.restore(); }
}
X50.draws.push((tx0, tx1, ty0, ty1) => {
  const L = S.x50 && S.x50.bsites; if (!L || !L.length) return; const z = cam.z; if (z < 5) return;
  for (const s of L) { const b = s.box; if (!b || b[2] < tx0 - 2 || b[0] > tx1 + 2 || b[3] < ty0 - 2 || b[1] > ty1 + 4) continue;
    const p = bsStage(s) === 'work' ? s.w / s.W : 0;
    ctx.save(); ctx.globalAlpha = 0.28 + p * 0.5; bsGhost(s, tx0, tx1, ty0, ty1); ctx.restore(); // fills in as it's built
    const X0 = wsx(b[0]), X1 = wsx(b[2]), Y0 = wsy(b[1]), Y1 = wsy(b[3]);
    ctx.save(); ctx.lineCap = 'round';
    if (!BS_PAINT[s.type]) { for (const sx of [X0, X1]) { ctx.strokeStyle = '#6a4a2a'; ctx.lineWidth = Math.max(1, z * 0.06); ctx.beginPath(); ctx.moveTo(sx, Y1 + z * 0.1); ctx.lineTo(sx, Y0 - z * 0.1); ctx.stroke(); ctx.fillStyle = '#e0c060'; ctx.beginPath(); ctx.moveTo(sx, Y0 - z * 0.1); ctx.lineTo(sx + z * 0.3, Y0 + z * 0.02); ctx.lineTo(sx, Y0 + z * 0.14); ctx.fill(); } // stakes with little flags
      ctx.strokeStyle = 'rgba(255,250,235,.7)'; ctx.lineWidth = Math.max(0.6, z * 0.02); ctx.setLineDash([z * 0.2, z * 0.14]); ctx.beginPath(); ctx.moveTo(X0, Y0 + z * 0.2); ctx.quadraticCurveTo((X0 + X1) / 2, Y0 + z * 0.45, X1, Y0 + z * 0.2); ctx.stroke(); ctx.setLineDash([]); } // a silk string between them
    else if (s.type !== 'awning') { ctx.strokeStyle = 'rgba(255,230,160,.8)'; ctx.lineWidth = Math.max(1, z * 0.05); ctx.setLineDash([z * 0.2, z * 0.15]); ctx.lineDashOffset = -S.t * 2; for (const n in s.add.sets) for (const k of s.add.sets[n]) { ctx.strokeRect(wsx(KX(k)) + 1, wsy(KY(k)) + 1, z - 2, z - 2); } ctx.setLineDash([]); }
    if (s.got && z >= 8) for (let i = 0; i < Math.min(s.got, 8) * (bsStage(s) === 'work' ? 1 - p : 1); i++) drawItem(s.m, X0 + z * (0.3 + (i % 4) * 0.2), Y1 - z * (0.12 + Math.floor(i / 4) * 0.16), z * 0.09); // delivered materials
    if (z >= 11) { const cx = (X0 + X1) / 2, y = Y0 - z * 0.5, word = bsWord(s), name = BS_NAME(s.type); ctx.font = '700 10px Nunito, sans-serif'; const w = Math.max(ctx.measureText(word).width, 70) + 16, h = 30, x0 = cx - w / 2;
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.roundRect(x0 + 1.5, y - h + 2, w, h, 5); ctx.fill(); ctx.fillStyle = '#4a3e32'; ctx.beginPath(); ctx.roundRect(x0, y - h, w, h, 5); ctx.fill(); ctx.strokeStyle = '#1e1208'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.textAlign = 'center'; ctx.fillStyle = '#f6e6c8'; ctx.font = '700 11px Nunito, sans-serif'; ctx.fillText(name.charAt(0).toUpperCase() + name.slice(1), cx, y - h + 12);
      const bw = w - 16, pp = bsStage(s) === 'mat' ? s.got / Math.max(1, s.M) : p; ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(cx - bw / 2, y - 13, bw, 4); ctx.fillStyle = bsStage(s) === 'mat' ? '#ffb547' : '#6ec8ff'; ctx.fillRect(cx - bw / 2, y - 13, bw * pp, 4);
      ctx.font = '600 9px Nunito, sans-serif'; ctx.fillStyle = 'rgba(255,240,215,.9)'; ctx.fillText(word, cx, y - 3); }
    ctx.restore(); }
});
// ---------- tapping a building or a site opens its info panel ----------
(() => { const st = window.smallThingAt; window.smallThingAt = function (tx, ty) {
  const r = st.apply(this, arguments); if (r) return r;
  const x = Math.floor(tx), y = Math.floor(ty), X = S.x50 || {};
  for (const s of X.bsites || []) { const b = s.box; if (!b) continue; const hit = BS_PAINT[s.type] ? Object.values(s.add.sets).some(a => a.includes(K(x, y))) : tx >= b[0] - 0.3 && tx <= b[2] + 0.3 && ty >= b[1] - 1.4 && ty <= b[3] + 0.3;
    if (!hit) continue; const nm = BS_NAME(s.type), crew = S.ants.filter(a => a.bsFor === s.id).length;
    return { custom: nm.charAt(0).toUpperCase() + nm.slice(1) + ' (being built)', desc: `${bsWord(s)}. ${bsStage(s) === 'mat' ? `Workers carry ${RMATN[s.m]} here from the surface, then build it.` : 'Up to 4 workers build at once.'} ${crew ? crew + (crew === 1 ? ' ant is' : ' ants are') + ' on it now.' : 'No ants on it right now: they come when they are free.'} Use Build > Remove to cancel it.`, x, y }; }
  for (const h of X.hotels || []) { const s = gtop(h.x); if (Math.abs(tx - h.x - 0.5) > 1.4 || ty < s - 4.6 || ty > s + 0.4) continue;
    const fl = S.ents.filter(e => e.kind === 'flower' && !e.dead && Math.abs(e.x - h.x) < 30).length, bees = S.ents.filter(e => e.kind === 'bee' && !e.dead && Math.abs(e.x - h.x) < 40).length, days = Math.max(0, Math.floor((S.t - (h.at || 0)) / DAY));
    return { custom: 'Bug hotel', desc: `Solitary bees nest in its hollow stems. ${fl} flower${fl === 1 ? '' : 's'} nearby make nectar faster because of it, and ${bees} bee${bees === 1 ? ' is' : 's are'} buzzing around. ${season() === 3 ? 'Ladybugs are sheltering inside for the winter.' : 'In winter, ladybugs hide inside.'} Built ${days ? days + ' day' + (days === 1 ? '' : 's') + ' ago' : 'today'}. Use Build > Remove to take it down.`, x, y }; }
  for (const t of X.traps || []) { if (Math.abs(tx - t.x - 0.5) > 0.9 || Math.abs(ty - t.y - 0.6) > 1.1) continue; const B = BUILDS[t.k] || [t.k, null, ''];
    const st2 = t.k === 'pit' && t.ready > S.t ? ' Being dug out again after its last catch.' : t.k === 'resin' ? ` ${t.uses} sticky uses left.` : '';
    return { custom: B[0], desc: B[2].replace(/^(Tap|Paint)[^.]*\.\s*(\([^)]*\)\.?\s*)?/, '') + st2, x, y }; }
  for (const w of S.wheels || []) if (Math.abs(tx - w.x - 0.5) < 1 && Math.abs(ty - w.y - 0.5) < 1) return { custom: 'Water wheel', desc: (w.spin ? 'Spinning now.' : 'Still: it spins when water or rain reaches it.') + ' Use Build > Remove to take it away.', x, y };
  for (const n of S.leafNests || []) if (Math.abs(tx - n.x - 0.5) < 1.8 && Math.abs(ty - n.y) < 1.6) return { custom: 'Leaf nest', desc: 'Woven from living leaves high in the tree. Foragers up here store food in it instead of walking it all the way home.', x, y };
  const k = K(x, y), bt = S.hw && S.hw.has(k) ? 'hw' : S.lift && S.lift.has(k) ? 'lift' : null;
  if (bt && BUILDS[bt]) return { custom: BUILDS[bt][0], desc: BUILDS[bt][2].replace(/^(Tap|Paint)[^.]*\.\s*(\([^)]*\)\.?\s*)?/, ''), x, y };
  return null; }; })();
// a click right on a building opens the building, unless an ant or creature is right under the pointer
// (before, any ant, bee or body within about a tile took the click, so buildings were hard to open)
(() => { const pa = window.pickAt; window.pickAt = function (tx, ty) {
  if (S.site === 'pick') return pa.apply(this, arguments);
  const sm = typeof smallThingAt === 'function' ? smallThingAt(tx, ty) : null;
  if (sm) { let near = false;
    for (const a of S.ants) if (!a.hidden && dist(tx, ty, a.px + 0.5, a.py + 0.5) < 0.55) { near = true; break; }
    if (!near) for (const e of S.ents) { if (e.dead || (typeof entVisible === 'function' && !entVisible(e))) continue; const big = e.def ? (csz(e) - 1) * 0.5 : 0, dd = typeof drawnDist === 'function' ? drawnDist(e, tx, ty) : null, d = dd !== null ? dd : dist(tx, ty, (e.px ?? e.x) + 0.5, (e.py ?? e.y) + 0.5) - big; if (d < 0.45) { near = true; break; } }
    if (!near) { inspect(sm); return; } }
  return pa.apply(this, arguments); }; })();
// ---------- silk lifts go straight up and down ----------
// a stroke locks to the column it starts in (sideways painting is ignored), a lift tile can't sit beside another
// lift tile, and a lift must be at least 2 tiles tall: a single square painted on its own is taken back
let liftCol = null, liftStroke = [], liftTold = 0;
const liftHas = k => S.lift.has(k) || ((S.x50 && S.x50.bsites) || []).some(s => s.type === 'lift' && s.add.sets.lift && s.add.sets.lift.includes(k));
(() => { const ab = window.applyBuild; window.applyBuild = function (x, y, erase) {
  if (buildType !== 'lift' || erase || BS_CAPTURE) return ab.apply(this, arguments);
  if (liftCol === null) liftCol = x;
  const sideways = x !== liftCol, beside = liftHas(K(x - 1, y)) || liftHas(K(x + 1, y));
  if (sideways || beside) { if (S.t - liftTold > 3) { liftTold = S.t; toast(beside && !sideways ? 'Silk lifts need their own column: they can\'t sit side by side.' : 'Silk lifts only go straight up and down. Paint them up a shaft.', 'bad'); } return; }
  const had = liftHas(K(x, y)), r = ab.apply(this, arguments); if (!had && liftHas(K(x, y))) liftStroke.push(K(x, y)); return r; }; })();
function liftEnd() { const placed = liftStroke; liftStroke = []; liftCol = null; if (!placed.length) return;
  for (const k of placed) { const x = KX(k), y = KY(k); if (liftHas(K(x, y - 1)) || liftHas(K(x, y + 1))) continue; // part of a column of 2 or more: fine
    S.lift.delete(k); bsCancelAt(x, y); { let n = (BS_FEE.lift || 0) - (hwHas(k) ? BS_FEE.hw : 0); for (const [kk, r] of S.rooms) { if (n <= 0) break; while (n > 0 && r === 'store' && canHold(kk, 's')) { itemAdd(kk, 's'); n--; } } } if (S.t - liftTold > 3) { liftTold = S.t; toast('A silk lift needs at least 2 tiles in a column.', 'bad'); } } }
window.addEventListener('pointerup', liftEnd, true); window.addEventListener('pointercancel', liftEnd, true);
