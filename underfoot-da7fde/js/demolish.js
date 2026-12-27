// demolish.js — taking things down, and silk lifts built the way leaf canopies are.
// Tap anything you built and choose "Take it down", or paint over it with Build > Remove: it's marked, workers come,
// pull it apart, and then it's gone. Until they finish you can change your mind. Jobs live in S.x50.bsites with type 'raze'.
'use strict';
const RZ_SET = [['gates', 'gate'], ['pebbles', 'pebble'], ['cartons', 'carton'], ['bridges', 'bridge'], ['awnings', 'awning'], ['lift', 'lift'], ['hw', 'hw']];
const rzName = b => (BUILDS[b] ? BUILDS[b][0] : b);
// what the player built at this spot: { nm, type, set, keys } for painted things, { nm, type, ref } for single buildings
function builtAt(tx, ty) { const x = Math.floor(tx), y = Math.floor(ty), k = K(x, y), X = S.x50 || {}, up = (o, r = 1, a = 2) => Math.abs(o.x - x) <= r && Math.abs(gtop(o.x) - 1 - y) <= a;
  for (const w of S.wheels || []) if (Math.abs(tx - w.x - 0.5) < 1 && Math.abs(ty - w.y - 0.5) < 1) return { nm: 'Water wheel', type: 'wheel', ref: ['wheels', w.x, w.y], box: [w.x - 0.4, w.y - 0.4, w.x + 1.4, w.y + 1.4] };
  for (const [s, b] of RZ_SET) if (S[s] && S[s].has(k)) return { nm: rzName(b), type: b, set: s, keys: s === 'gates' && typeof gateGroup === 'function' ? [...gateGroup(k)] : [k] };
  for (const n of S.leafNests || []) if (Math.abs(tx - n.x - 0.5) < 1.8 && Math.abs(ty - n.y) < 1.6) return { nm: 'Leaf nest', type: 'leafnest', ref: ['leafNests', n.x, n.y], box: [n.x - 1.7, n.y - 1.4, n.x + 2.7, n.y + 1.8] };
  for (const h of X.hotels || []) { const s = gtop(h.x); if (Math.abs(tx - h.x - 0.5) <= 1.4 && ty >= s - 4.6 && ty <= s + 0.4) return { nm: 'Bug hotel', type: 'hotel', ref: ['hotels', h.x], box: [h.x - 1, s - 4.4, h.x + 2, s] }; }
  for (const t of X.traps || []) if (Math.abs(tx - t.x - 0.5) <= 0.9 && Math.abs(ty - t.y - 0.6) <= 1.1) return { nm: (BUILDS[t.k] || [t.k])[0], type: t.k, ref: ['traps', t.x, t.y, t.k], box: [t.x - 0.3, t.y + 0.2, t.x + 1.3, t.y + 1] };
  for (const v of S.vanes || []) { const s = gtop(v.x); if (Math.abs(tx - v.x - 0.5) < 0.9 && ty < s + 0.3 && ty > s - 3) return { nm: 'Weather vane', type: 'vane', ref: ['vanes', v.x], box: [v.x, s - 2.6, v.x + 1, s] }; }
  for (const d of S.drains || []) if (Math.abs(tx - d.x - 0.5) < 1.2 && ty > d.y - 0.4 && ty < d.y + 1.6) return { nm: 'Gravel drain', type: 'drain', ref: ['drains', d.x, d.y], box: [d.x - 0.6, d.y - 0.2, d.x + 1.6, d.y + 1] };
  for (const d of S.decor || []) if (Math.abs(d.x - x) <= ((d.s || 1) >> 1) && y <= d.y + 1 && y >= d.y - Math.max(1, (d.s || 1) - 1) && DECOR[d.k] && !haulKeep(d)) return { nm: DECOR[d.k][0], type: 'decor', ref: ['decor', d.x, d.y, d.k], box: [d.x + 0.5 - (d.s || 1) / 2, d.y + 0.6 - (d.s || 1), d.x + 0.5 + (d.s || 1) / 2, d.y + 1] };
  for (const c of S.chimneys || []) if (up(c)) { const s = gtop(c.x); return { nm: rzName('chimney'), type: 'chimney', ref: ['chimneys', c.x], box: [c.x - 0.5, s - 2.6, c.x + 1.5, s] }; }
  for (const c of S.dews || []) if (up(c)) { const s = gtop(c.x); return { nm: rzName('dew'), type: 'dew', ref: ['dews', c.x], box: [c.x - 0.6, s - 2.5, c.x + 1.6, s] }; }
  if (S.beacon && Math.abs(S.beacon.x - x) <= 1 && Math.abs(S.beacon.y - y) <= 2) return { nm: rzName('beacon'), type: 'beacon', ref: ['beacon', S.beacon.x], box: [S.beacon.x, S.beacon.y - 2.2, S.beacon.x + 1, S.beacon.y + 1] };
  for (const t of S.thatch || []) if (Math.abs(t - x) <= 3 && Math.abs(gtop(t) - y) <= 4) { const s = gtop(t); return { nm: rzName('thatch'), type: 'thatch', ref: ['thatch', t], box: [t - 3.7, s - 2.8, t + 4.7, s] }; }
  return null; }
// all the squares of one painted piece: a whole roof, a whole lift, a whole barricade
function rzWhole(b) { if (!b.set || b.set === 'gates') return b; const s = S[b.set], seen0 = new Set(b.keys), q = [...b.keys]; const reach = b.set === 'awnings' ? 2 : 1; while (q.length && seen0.size < 400) { const k = q.shift(), x = KX(k), y = KY(k); for (let dx = -1; dx <= 1; dx++) for (let dy = -reach; dy <= reach; dy++) { if (b.set === 'lift' && dx) continue; const nk = K(x + dx, y + dy); if (!seen0.has(nk) && s.has(nk)) { seen0.add(nk); q.push(nk); } } } return { ...b, keys: [...seen0] }; }
const rzJobs = () => ((S.x50 && S.x50.bsites) || []).filter(s => s.type === 'raze');
const rzHas = b => rzJobs().find(s => b.room ? s.keys.includes(b.keys[0]) && s.set === 'rooms' : b.set ? s.set === b.set && s.keys.includes(b.keys[0]) : s.ref && b.ref && s.ref.join() === b.ref.join());
function rzSize(s) { if (s.set) { const xs = s.keys.map(KX), ys = s.keys.map(KY); s.box = [Math.min(...xs), Math.min(...ys), Math.max(...xs) + 1, Math.max(...ys) + 1]; s.W = s.set === 'gates' ? 10 : Math.max(6, Math.min(60, s.keys.length * (s.set === 'hw' ? 1 : 1.5))); } else s.W = Math.max(6, ((BSPEC[s.of] || [0, 0, 20])[2]) * 0.5); }
// mark it. With no workers around to do it (a queen on her own) it just goes.
function razeMark(b) { if (!b || rzHas(b)) return null; const near = b.set && b.set !== 'gates' ? rzJobs().find(s => s.set === b.set && s.nm === b.nm && s.w < s.W * 0.8 && s.keys.some(k => b.keys.some(q => Math.abs(KX(k) - KX(q)) <= 1 && Math.abs(KY(k) - KY(q)) <= 1))) : null;
  if (near) { for (const k of b.keys) if (!near.keys.includes(k)) near.keys.push(k); rzSize(near); return near; }
  const X = x50(), id = SH && SH.role === 'guest' ? 1e6 + Math.floor(Math.random() * 1e8) : (X.bsid = (X.bsid || 0) + 1);
  const s = { id, type: 'raze', of: b.type, nm: b.nm, set: b.set || null, keys: b.keys || [], ref: b.ref || null, add: { sets: {}, arrs: {}, hotels: [], traps: [], beacon: null, rooms: [] }, tiles: [], msgs: [], m: null, M: 0, got: 0, w: 0, W: 10, t0: S.t, box: b.box || null }; rzSize(s);
  if (!S.ants.some(a => a.caste === 'worker' && !a.dead) && !(SH && SH.role === 'guest')) { razeDone(s, true); return s; }
  bsites().push(s); return s; }
function razeDone(s, quiet) { const X = x50(); X.bsites = bsites().filter(o => o !== s); for (const a of S.ants) if (a.bsFor === s.id) { a.bsFor = null; a.bsWork = 0; }
  if (s.set === 'rooms') { for (const k of s.keys) if (S.rooms.delete(k)) dirtyTile(KX(k), KY(k)); S.roomsDirty = false; computeRoomLabels(); }
  else if (s.set) { for (const k of s.keys) if (!S[s.set].delete(k) && s.set === 'awnings') for (let y = KY(k) - 6; y <= KY(k) + 2; y++) if (S.awnings.delete(K(KX(k), y))) break; if (s.set === 'gates') { if (typeof GINFO !== 'undefined') GINFO.clear(); nestTick(); } }
  else if (s.ref && s.ref[0] === 'leafNests') { const n = (S.leafNests || []).find(o => Math.abs(o.x - s.ref[1]) <= 4 && Math.abs(o.y - s.ref[2]) <= 5); if (n) { S.leafNests = S.leafNests.filter(o => o !== n); nestDrop(n); computeRoomLabels(); nestsSettle(); } }
  else if (s.ref) { const [a, x, y, k] = s.ref, same = o => o.x === x && (k === undefined || o.k === k) && (y === undefined || Math.abs(o.y - y) <= 4); let hit = 0; const cut = L => (L || []).filter(o => { if (!hit && same(o)) { hit = 1; return false; } return true; });
    if (a === 'beacon') { if (S.beacon && S.beacon.x === x) S.beacon = null; } else if (a === 'thatch') S.thatch = S.thatch.filter(t => t !== x); else if (a === 'hotels' || a === 'traps') X[a] = cut(X[a]); else { S[a] = cut(S[a]); if (a === 'drains') X.drains = S.drains; if (a === 'vanes') vanesSync(); } }
  const b = s.box; if (b) for (let i = 0; i < 10; i++) emitCrumbs(Math.round(b[0] + R() * (b[2] - b[0] - 1)), Math.round(b[1] + R() * (b[3] - b[1] - 1)), 2, '#b59a74');
  if (!quiet) toast(`The ${s.nm.toLowerCase()} has been taken down.`, 'good', undefined, b ? { x: Math.round((b[0] + b[2]) / 2), y: Math.round(b[3]) - 1 } : undefined); }
function razeKeep(id) { const X = x50(); X.bsites = bsites().filter(s => s.id !== id); for (const a of S.ants) if (a.bsFor === id) { a.bsFor = null; a.bsWork = 0; } inspect(null); }
// things up in the air come down from the ground below them
(() => { const bn = window.bsNear; window.bsNear = function (s, x, y) { if (bn.apply(this, arguments)) return true; const b = s.box; return s.type === 'raze' && !!b && x >= Math.floor(b[0]) - 1 && x <= Math.ceil(b[2]) && y < surf(x) && y >= gtop(x) - 2 && b[3] <= gtop(x) + 1 && b[3] > gtop(x) - 12; }; })();
// ---------- buttons on the info cards ----------
let RZ_AT = null;
function razeGo(all) { const b = RZ_AT; RZ_AT = null; if (!b) return; const s = razeMark(all ? rzWhole(b) : b); inspect(null); if (s && bsites().includes(s)) { toast(`Marked. Workers will take the ${b.nm.toLowerCase()} down.`); if (typeof sfx === 'function') try { sfx('tap'); } catch (e) { } } }
function razeBtn(o) { if (!S || S.demo || (typeof shIsB === 'function' && !shIsB())) return ''; let b = null;
  if (o.room) { const L = (S.roomLabels || []).find(l => l.r === o.room && l.keys.includes(K(o.x, o.y))); if (L) b = { nm: ROOMS[o.room].name, type: 'room', room: 1, set: 'rooms', keys: [K(o.x, o.y), ...L.keys.filter(k => k !== K(o.x, o.y))] }; }
  else { b = o.hotel ? builtAt(o.hotel.x + 0.5, gtop(o.hotel.x) - 1) : o.gate !== undefined ? builtAt(KX(o.gate) + 0.5, KY(o.gate) + 0.5) : builtAt(o.x + 0.5, o.y + 0.5); if (b && o.custom && b.nm !== o.custom) b = null; }
  if (!b) return ''; const job = rzHas(b), st = 'style="margin-top:8px;width:100%;min-height:44px"'; if (job) return `<div style="margin-top:6px"><b>${bsWord(job)}</b></div><button class="btn ghost" ${st} onclick="razeKeep(${job.id})">Keep it</button>`;
  RZ_AT = b; const n = b.set && b.set !== 'rooms' && b.set !== 'gates' ? rzWhole(b).keys.length : 1;
  return b.room ? `<button class="btn ghost" ${st} onclick="razeGo(0)">Take this room down</button>` : n > 1 ? `<button class="btn ghost" ${st} onclick="razeGo(1)">Take it all down (${n} squares)</button><button class="btn ghost" ${st} onclick="razeGo(0)">Take down just this square</button>` : `<button class="btn ghost" ${st} onclick="razeGo(0)">Take it down</button>`; }
// ---------- Build > Remove marks things for the workers too; a site nobody has built yet is simply cancelled ----------
(() => { const ab = window.applyBuild; window.applyBuild = function (x, y, erase) { if (BS_CAPTURE || !S || S.demo || !(erase || buildType === 'rm')) return ab.apply(this, arguments); bsCancelAt(x, y); const b = builtAt(x + 0.5, y + 0.5); if (b) razeMark(b); }; })();
BUILDS.rm[2] = 'Paint over anything you built and workers come to take it down. Or tap it with Look.';
X50.ticks.push(treesApart); // deadwood.js
setInterval(() => { try { lakeLook(); } catch (e) { } }, 700); // caves.js
// a red outline shows what's coming down
X50.draws.push((tx0, tx1, ty0, ty1) => { const L = rzJobs(); if (!L.length || cam.z < 5) return; const z = cam.z; ctx.save(); ctx.lineWidth = Math.max(1.2, z * 0.06); ctx.strokeStyle = 'rgba(255,110,95,.95)'; ctx.fillStyle = 'rgba(255,80,60,.16)'; ctx.setLineDash([z * 0.24, z * 0.16]);
  for (const s of L) { const b = s.box; if (!b || b[2] < tx0 - 2 || b[0] > tx1 + 2 || b[3] < ty0 - 2 || b[1] > ty1 + 2) continue; if (!s.set) { ctx.beginPath(); ctx.roundRect(wsx(b[0]), wsy(b[1]), (b[2] - b[0]) * z, (b[3] - b[1]) * z, z * 0.25); ctx.fill(); ctx.stroke(); continue; }
    const S0 = new Set(s.keys); ctx.beginPath(); for (const k of s.keys) { const x = KX(k), y = KY(k); ctx.fillRect(wsx(x), wsy(y), z + 0.5, z + 0.5); for (const [dx, dy] of N4) if (!S0.has(K(x + dx, y + dy))) { const X = wsx(x + (dx > 0 ? 1 : 0)), Y = wsy(y + (dy > 0 ? 1 : 0)); ctx.moveTo(X, Y); if (dx) ctx.lineTo(X, Y + z); else ctx.lineTo(X + z, Y); } } ctx.stroke(); } ctx.restore(); });

// ---------- silk lifts: drag up or down a shaft and workers build one lift, at least 5 squares tall ----------
// A drag that starts on (or right next to) a lift in the same column makes that lift longer. Lifts keep 2 columns between them.
const LIFT_MIN = 5, LIFT_MAX = 40; let LIFT = null;
const liftTool = () => tool === 'build' && buildType === 'lift';
const liftFree = (x, y) => openTile(x, y) || getT(x, y) === T.WATER;
function liftSection(x, y0, y1) { const bad = why => ({ keys: [], why, x, y0: Math.min(y0, y1), y1: Math.max(y0, y1) }), at = y => liftHas(K(x, y));
  if (!at(y0) && !liftFree(x, y0)) return bad('Start in an open shaft');
  const d = y1 >= y0 ? 1 : -1; let a = y0, b = y0; for (let y = y0, n = 0; n < LIFT_MAX && (d > 0 ? y <= y1 : y >= y1) && (at(y) || liftFree(x, y)); y += d, n++) { a = Math.min(a, y); b = Math.max(b, y); }
  const joins = () => { for (let y = a - 1; y <= b + 1; y++) if (at(y)) return true; return false; };
  if (!joins()) { while (b - a + 1 < LIFT_MIN) { if (d < 0 ? liftFree(x, a - 1) : liftFree(x, b + 1)) d < 0 ? a-- : b++; else if (d < 0 ? liftFree(x, b + 1) : liftFree(x, a - 1)) d < 0 ? b++ : a--; else break; if (joins()) break; }
    if (!joins()) { if (b - a + 1 < LIFT_MIN) return bad(`Needs a shaft at least ${LIFT_MIN} squares tall`); for (let y = a; y <= b; y++) for (const dx of [-2, -1, 1, 2]) if (liftHas(K(x + dx, y))) return bad('Too close to another silk lift'); } }
  else for (let y = a; y <= b; y++) if (!at(y)) for (const dx of [-1, 1]) if (liftHas(K(x + dx, y))) return bad('Too close to another silk lift');
  const keys = []; let fee = 0; for (let y = a; y <= b; y++) if (!at(y)) { const k = K(x, y); keys.push(k); fee += bsTrackFee('lift', k); }
  return { keys, fee, x, y0: a, y1: b, why: keys.length ? null : 'Already a lift: drag past its end to make it longer' }; }
function liftPlace(x, y0, y1) { const L = liftSection(x, y0, y1); if (L.why) { toast(L.why + '.', 'bad'); return; } if (L.fee && !spendFood(L.fee)) { toast(`This silk lift costs ${L.fee} food, and there isn't enough in your stores.`, 'bad'); return; }
  const c = bsCapture(() => { for (const k of L.keys) S.lift.add(k); }); if (!c.any) return; bsPlace('lift', c); if (typeof sfx === 'function') try { sfx('tap'); } catch (e) { } }
BUILDS.lift[2] = `Drag up or down an open shaft, at least ${LIFT_MIN} squares (2 food each). Start on an old lift to make it longer. Ants ride it three times faster.`;
addEventListener('DOMContentLoaded', () => { const at = window.applyTool; window.applyTool = function (x, y) { if (!liftTool()) return at.apply(this, arguments); if (!LIFT) LIFT = { x, y0: y, y1: y }; LIFT.y1 = y; }; }); // main.js loads later and defines applyTool
(() => {
  const s0 = window.strokeStart; window.strokeStart = function () { LIFT = null; return s0.apply(this, arguments); };
  const sc = window.strokeCancel; window.strokeCancel = function () { LIFT = null; return sc.apply(this, arguments); };
  const se = window.strokeEnd; window.strokeEnd = function () { const q = LIFT; LIFT = null; const r = se.apply(this, arguments); if (q && liftTool() && !(typeof shIsB === 'function' && !shIsB())) liftPlace(q.x, q.y0, q.y1); return r; };
  const ab = window.applyBuild; window.applyBuild = function (x, y, erase) { if (buildType !== 'lift' || erase || BS_CAPTURE || !S || S.demo) return ab.apply(this, arguments); liftPlace(x, y, y); }; // from the press-and-hold menu
  const bp = window.buildPlan; window.buildPlan = function (x, y) { if (buildType !== 'lift') return bp.apply(this, arguments); const q = LIFT || { x, y0: y, y1: y }, L = liftSection(q.x, q.y0, q.y1); return { box: [q.x, L.y0, 1, L.y1 - L.y0 + 1], ok: !L.why, why: L.why, label: L.why ? 'Silk lift' : `Silk lift · ${L.keys.length} squares · ${L.fee} food`, shape: 'none' }; }; })();
// what it will look like, while you drag (and under the mouse)
X50.draws.push((tx0, tx1, ty0, ty1) => { if (!liftTool() || !S || S.demo) return; let q = LIFT; if (!q && typeof hoverPt !== 'undefined' && hoverPt && !TOUCH) { const r = cv.getBoundingClientRect(), w = worldAt(hoverPt.x - r.left, hoverPt.y - r.top); q = { x: Math.floor(w.x), y0: Math.floor(w.y), y1: Math.floor(w.y) }; } if (!q) return;
  const L = liftSection(q.x, q.y0, q.y1), z = cam.z; ctx.save(); if (L.keys.length) { ctx.globalAlpha = 0.65; drawBuildArt3(tx0, tx1, ty0, ty1, { hw: new Set(), lift: new Set(L.keys), wheels: [] }); ctx.globalAlpha = 1; } ctx.strokeStyle = L.why ? 'rgba(255,110,95,.95)' : 'rgba(140,235,130,.95)'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]); ctx.strokeRect(wsx(L.x), wsy(L.y0), z, (L.y1 - L.y0 + 1) * z); ctx.restore(); });
