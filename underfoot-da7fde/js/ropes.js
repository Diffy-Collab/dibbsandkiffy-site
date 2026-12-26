// ropes.js — build anywhere, even on a rock floating in the middle of a cavern. If a room, a dig or a wall is marked somewhere
// no ant can walk to, a worker strings a silk line across the open air from the nearest place ants can stand, and from then
// on the colony climbs along it. Kept in S.x50.ropes as { t: [tile keys, from the main side to the island], p: 0..1 }.
'use strict';
x50fact('silkline', 'Nest', 'Crossing the gap', 'Ants are good at getting over gaps. Weaver ants and army ants link their own bodies into living chains and bridges, and weaver ants borrow silk from their larvae to hold a nest together. In Underfoot, workers string a silk line to reach places they couldn\'t walk to.');
const ROPE_FLOOD = 1500; let ropeT = -99;
const ropeAir = (x, y) => tAt(x, y) === T.AIR && y >= surf(x) - 2;
function ropeSync() { const R = (S.x50 && S.x50.ropes) || []; S.ropeK = new Set(); for (const r of R) if (r.p >= 1) for (const k of r.t) S.ropeK.add(k); }
// everywhere an ant could walk from here; null means "plenty", so this spot belongs to the main nest or outdoors
function ropeIsland(keys, main) { const sk = new Set(), q = []; for (const k of keys) if (!sk.has(k)) { sk.add(k); q.push(k); }
  const qn = queen(), qk = qn ? K(qn.x, qn.y) : null, hk = K(S.home.x, S.home.y);
  while (q.length) { const k = q.pop(), x = KX(k), y = KY(k); if (main.has(k) || sk.size > ROPE_FLOOD || k === hk || k === qk || y < surf(x)) { for (const c of sk) main.add(c); return null; } for (let d = 0; d < 8; d++) { const nx = x + N8[d][0], ny = y + N8[d][1], nk = K(nx, ny); if (!sk.has(nk) && walk(nx, ny, false)) { sk.add(nk); q.push(nk); } } }
  return sk; }
// shortest way through open air from the island to somewhere else ants can stand
function ropeRoute(isl) { const par = new Map(), q = []; for (const k of isl) { par.set(k, null); q.push(k); }
  for (let i = 0; i < q.length && i < 6000; i++) { const k = q[i], x = KX(k), y = KY(k); for (const [dx, dy] of N8) { const nx = x + dx, ny = y + dy, nk = K(nx, ny); if (par.has(nk) || !ropeAir(nx, ny) || !seen(nx, ny)) continue; if (dx && dy && !ropeAir(x + dx, y) && !ropeAir(x, y + dy)) continue; par.set(nk, k);
      if (walk(nx, ny, false)) { const t = []; for (let c = nk; c !== null; c = par.get(c)) t.push(c); return t; } q.push(nk); } } return null; }
// the rock, wall or leaf an end is stuck to (a line whose rock is dug away comes down, and is strung again somewhere better)
function ropeHold(k) { const x = KX(k), y = KY(k); for (const [dx, dy] of [[0, 1], [-1, 0], [1, 0], [0, -1], [-1, 1], [1, 1], [-1, -1], [1, -1]]) { const t = tAt(x + dx, y + dy); if (SOLID[t] || t === T.LEAF) return [dx, dy]; } return null; }
function ropeGroups() { const out = [], beside = ks => { const o = []; for (const k of ks) for (const [dx, dy] of N4) { const x = KX(k) + dx, y = KY(k) + dy; if (walk(x, y, false)) o.push(K(x, y)); } return o; };
  for (const g of (typeof RPLAN !== 'undefined' ? RPLAN : [])) { const w = g.tiles.filter(k => walk(KX(k), KY(k), false)), air = g.tiles.filter(k => tAt(KX(k), KY(k)) === T.AIR); out.push(w.length ? w : air.length ? air : beside(g.tiles)); }
  for (const L of S.roomLabels || []) if (L.keys && L.keys.length) { const w = L.keys.filter(k => walk(KX(k), KY(k), false)); out.push(w.length ? w : L.keys.filter(k => tAt(KX(k), KY(k)) === T.AIR)); }
  for (const a of S.ants) if (!a.dead && a.y > surf(a.x) && !a.falling && walk(a.x, a.y, false)) out.push([K(a.x, a.y)]); // and nobody gets left behind
  let n = 0; for (const set of [S.digs, S.fills]) for (const k of set) { if (n++ > 60) break; if (!seen(KX(k), KY(k))) continue; const b = beside([k]); if (b.length) out.push([b[0]]); }
  return out.filter(g => g.length && KY(g[0]) >= surf(KX(g[0]))); }
X50.ticks.push(() => { if (!S.home || S.demo) return; const X = x50(); if (!S.ropeK) ropeSync();
  // hand waiting lines to a free worker
  for (const r of X.ropes || []) if (r.p < 1 && !(r.until > S.t)) { const e = r.t[0]; let a = null, bd = 1e9; for (const o of S.ants) if (o.caste === 'worker' && !o.dead && !o.carry && !o.eggJob && !o.ropeJob && !o.target && o.hunger > 40) { const d = Math.abs(o.x - KX(e)) + Math.abs(o.y - KY(e)) + (r.bad === o.id ? 60 : 0); if (d < bd) { bd = d; a = o; } }
    if (a) { a.ropeJob = r.id; r.until = S.t + 60; a.path = null; a.next = null; a.think = 0; } }
  if (S.t - ropeT < 3 && S.t >= ropeT) return; ropeT = S.t;
  if (X.ropes && X.ropes.length) { const n = X.ropes.length; X.ropes = X.ropes.filter(r => r.t.every(k => !SOLID[tAt(KX(k), KY(k))]) && (r.p < 1 || (ropeHold(r.t[0]) && (r.air || ropeHold(r.t[r.t.length - 1]))))); if (X.ropes.length !== n) ropeSync(); }
  if ((X.ropes || []).length >= 40 || (X.ropes || []).some(r => r.p < 1)) return; // one at a time
  const main = new Set(); // spots already known to be connected, so rooms next to each other are only checked once
  for (const g of ropeGroups()) { const isl = ropeIsland(g, main); if (!isl) continue; const t = ropeRoute(isl); if (!t || t.length < 2) continue; (X.ropes ||= []).push({ id: S.t, t, p: 0, air: ropeHold(t[t.length - 1]) ? 0 : 1 });
    toast('Your ants can\'t walk to that spot, so a worker is stringing a silk line across the gap.', 'fact', 'silkline', { x: KX(t[0]), y: KY(t[0]) }); unlock('silkline'); return; } });
(() => { const w = window.walk; window.walk = function (x, y, raft) { if (S && S.ropeK && S.ropeK.size && !bfsCreature && S.ropeK.has(K(x, y)) && passT(tAt(x, y), raft)) return true; return w.apply(this, arguments); }; })();
(() => { const br = window.brain; window.brain = function (a) { if (a.ropeJob === undefined || a.ropeJob === null) return br.apply(this, arguments); const X = x50(), r = (X.ropes || []).find(o => o.id === a.ropeJob);
  if (!r || r.p >= 1 || a.carry || a.hunger < 25) { a.ropeJob = null; if (r) r.until = 0; return br.apply(this, arguments); }
  const ex = KX(r.t[0]), ey = KY(r.t[0]); if (a.x === ex && a.y === ey) { r.until = S.t + 20; r.p = Math.min(1, r.p + 0.5 / Math.max(2, r.t.length * 0.45)); a.goal = 'Stringing a silk line'; a.act = { t: 0.5 }; if (r.p >= 1) { ropeSync(); a.ropeJob = null; S.digOK = null; for (const o of S.ants) if (!o.path) o.think = 0; } return; }
  if (goTo(a, (x, y) => x === ex && y === ey, null, 20000)) { a.goal = 'Going to string a silk line'; return; }
  a.ropeJob = null; r.bad = a.id; r.until = S.t + 4; return br.apply(this, arguments); }; })();
// Erase takes a line down (it comes back only if something still needs it)
addEventListener('DOMContentLoaded', () => { const at = window.applyTool; if (!at) return; window.applyTool = function (x, y) { if (tool === 'erase' && S.x50 && S.x50.ropes) { const k = K(x, y), n = S.x50.ropes.length; S.x50.ropes = S.x50.ropes.filter(r => !r.t.includes(k)); if (S.x50.ropes.length !== n) ropeSync(); } return at.apply(this, arguments); }; }); // main.js loads later and defines applyTool
// two twisted silk strands, sagging a little, with sticky pads at both ends
X50.draws.push((tx0, tx1, ty0, ty1) => { const R = S.x50 && S.x50.ropes; if (!R || !R.length || cam.z < 4) return; const z = cam.z;
  for (const r of R) { const a = r.t[0], b = r.t[r.t.length - 1], ax = KX(a), ay = KY(a), bx = KX(b), by = KY(b); if (Math.max(ax, bx) < tx0 - 3 || Math.min(ax, bx) > tx1 + 3 || Math.max(ay, by) < ty0 - 3 || Math.min(ay, by) > ty1 + 3 || r.p <= 0) continue;
    const n = r.t.length, P = []; for (let i = 0; i < n; i++) { let sx = 0, sy = 0, c = 0; for (let j = -2; j <= 2; j++) { const q = r.t[clamp(i + j, 0, n - 1)]; sx += KX(q); sy += KY(q); c++; } const e = i === 0 || i === n - 1; P.push([wsx((e ? KX(r.t[i]) : sx / c) + 0.5), wsy((e ? KY(r.t[i]) : sy / c) + 0.5)]); }
    for (const i of [0, n - 1]) { const h = ropeHold(r.t[i]); if (h) { P[i][0] += h[0] * z * 0.52; P[i][1] += h[1] * z * 0.52; } } // both ends reach the rock
    const m = Math.max(1, Math.round((n - 1) * r.p)); ctx.save(); ctx.lineCap = ctx.lineJoin = 'round';
    for (const s of [-1, 1]) { ctx.strokeStyle = s < 0 ? 'rgba(200,212,225,.85)' : 'rgba(250,252,255,.95)'; ctx.lineWidth = Math.max(1, z * 0.055); ctx.beginPath(); for (let i = 0; i <= m * 6; i++) { const u = i / 6, i0 = Math.min(n - 1, Math.floor(u)), i1 = Math.min(n - 1, i0 + 1), f = u - i0, dx = P[i1][0] - P[i0][0], dy = P[i1][1] - P[i0][1], l = Math.hypot(dx, dy) || 1, o = Math.sin(u * 2.6) * z * 0.09 * s; ctx.lineTo(P[i0][0] + dx * f - dy / l * o, P[i0][1] + dy * f + dx / l * o); } ctx.stroke(); }
    for (const q of r.p >= 1 ? [P[0], P[n - 1]] : [P[0]]) { ctx.fillStyle = 'rgba(245,248,252,.9)'; ctx.beginPath(); ctx.ellipse(q[0], q[1], z * 0.16, z * 0.1, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(245,248,252,.7)'; ctx.lineWidth = Math.max(0.7, z * 0.03); ctx.beginPath(); for (let j = 0; j < 6; j++) { const g = j / 6 * TAU + 0.3; ctx.moveTo(q[0], q[1]); ctx.lineTo(q[0] + Math.cos(g) * z * 0.42, q[1] + Math.sin(g) * z * 0.42); } ctx.stroke(); } ctx.restore(); } });
