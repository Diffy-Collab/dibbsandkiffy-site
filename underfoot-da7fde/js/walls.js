// walls.js — how marked walls get built: from the far end back toward the nest, so builders never wall themselves out.
'use strict';
let FP = null; // the plan: which marks can be packed right now, and from which square
function wallPlan() {
  if (FP && FP.S === S && !FP.dirty && FP.n === S.fills.size && S.t - FP.t < 2.5 && S.t >= FP.t) return FP;
  if (FP && FP.S === S && S.t - FP.t < 0.35 && S.t >= FP.t) return FP;
  const q0 = queen(), src = q0 ? [q0.x, q0.y] : [S.home.x, S.home.y], D = new Map(), need = new Set(S.fills), Q = [K(src[0], src[1])], par = new Map(); D.set(Q[0], 0); need.delete(Q[0]);
  // how far each square is from the queen on foot
  for (let i = 0; i < Q.length && i < 30000 && need.size; i++) { const k = Q[i], x = KX(k), y = KY(k), d = D.get(k); for (const [dx, dy] of N8) { const nk = K(x + dx, y + dy); if (D.has(nk)) continue; if (!walk(x + dx, y + dy, false)) { if (S.fills.has(nk) && !dx !== !dy) { D.set(nk, d + 1); par.set(nk, k); need.delete(nk); } continue; } if (dx && dy && !passT(tAt(x + dx, y), false) && !passT(tAt(x, y + dy), false)) continue; D.set(nk, d + 1); par.set(nk, k); need.delete(nk); Q.push(nk); } }
  // a mark on the way to another mark has to wait for it, however far away that one is
  const wait = new Set(), been = new Set(); for (const k of S.fills) for (let c = par.get(k); c !== undefined && !been.has(c); c = par.get(c)) { been.add(c); if (S.fills.has(c)) wait.add(c); }
  const at = new Map(), add = (s, k) => { const L = at.get(s); if (L) L.push(k); else at.set(s, [k]); }, off = new Set();
  for (const k of S.fills) { const d = D.get(k), x = KX(k), y = KY(k); if (d === undefined) { off.add(k); continue; } if (wait.has(k)) continue;
    if (N8.some(([dx, dy]) => { const m = K(x + dx, y + dy); return S.fills.has(m) && (D.get(m) ?? -1) > d; })) continue; // something further along still needs doing first
    for (const [dx, dy] of N8) { const s = K(x + dx, y + dy), sd = D.get(s); if (sd !== undefined && sd < d && walk(x + dx, y + dy, false)) add(s, k); } }
  // marks already cut off behind a finished wall: the soil is passed through that wall
  const lost = new Set(); if (off.size) { const go = [], seenW = new Map(); for (const k of off) { const x = KX(k), y = KY(k); let hit = null; const L = [k], was = new Set([k]); for (let i = 0; i < L.length && i < 900 && hit === null; i++) { const lx = KX(L[i]), ly = KY(L[i]); for (const [dx, dy] of N4) { const nk = K(lx + dx, ly + dy); if (was.has(nk)) continue; was.add(nk); if (D.has(nk) && walk(lx + dx, ly + dy, false)) { hit = nk; break; } const tt = tAt(lx + dx, ly + dy); if (tt === T.WALL || !SOLID[tt]) L.push(nk); } } if (hit === null) lost.add(k); else add(hit, k); } }
  FP = { S, t: S.t, n: S.fills.size, at, lost, dirty: false }; return FP;
}
const wallFree = L => L && L.find(k => S.fills.has(k) && !((S.busy.get(k) || 0) > S.t));
function wallJob(a) {
  if (!S.fills.size) return false; const P = wallPlan(); if (!P.at.size) return false;
  if (!goTo(a, (x, y, k) => wallFree(P.at.get(k)) !== undefined, () => wallPack(a), 14000)) return false;
  a.goal = 'Going to build a wall'; return true;
}
// before a tunnel is sealed, ants on the far side with no other way out are called back
const wallHeld = new Map();
function wallCall(a, k, x, y) {
  const t0 = wallHeld.get(k); if (t0 !== undefined && S.t - t0 > 25) return false; const q0 = queen(), was = new Set([k, K(a.x, a.y)]), Q = [];
  for (const [dx, dy] of N8) { const n = K(x + dx, y + dy); if (!was.has(n) && Math.abs(x + dx - a.x) + Math.abs(y + dy - a.y) > 1 && walk(x + dx, y + dy, false)) { was.add(n); Q.push(n); } }
  for (let i = 0; i < Q.length; i++) { if (i > 2500) return false; const cx = KX(Q[i]), cy = KY(Q[i]); if (cy < surf(cx) || (cx === a.x && cy === a.y) || (q0 && cx === q0.x && cy === q0.y)) return false; for (const [dx, dy] of N8) { const n = K(cx + dx, cy + dy); if (n === K(a.x, a.y)) return false; if (was.has(n) || !walk(cx + dx, cy + dy, false)) continue; was.add(n); Q.push(n); } }
  const far = new Set(Q), L = S.ants.filter(o => !o.dead && !o.hidden && o.caste !== 'queen' && far.has(K(o.x, o.y))); if (!L.length) return false;
  if (t0 === undefined) { if (wallHeld.size > 200) wallHeld.clear(); wallHeld.set(k, S.t); }
  for (const o of L) { if (o.goal === 'Getting out before the wall closes' && o.path) continue; if (goTo(o, (cx, cy) => cx === a.x && cy === a.y, null, 6000)) { o.act = null; o.goal = 'Getting out before the wall closes'; const p = o.path; if (q0) { const r = bfs(a.x, a.y, (cx, cy) => Math.abs(cx - q0.x) < 6 && Math.abs(cy - q0.y) < 4, 9000, false); if (r) o.path = p.concat(r); } } }
  return true;
}
function wallPack(a) {
  const k = wallFree(wallPlan().at.get(K(a.x, a.y))); if (k === undefined) return;
  const x = KX(k), y = KY(k); if (wallCall(a, k, x, y)) { a.goal = 'Waiting for ants to get out'; a.act = { t: 1 }; return; }
  S.busy.set(k, S.t + 10); a.goal = 'Packing soil into a wall'; a.ang = Math.atan2(y - a.y, x - a.x);
  a.act = { t: hasTech('bricks') ? 1.5 : 3, f: () => {
    S.busy.delete(k); if (!S.fills.has(k)) return;
    if (S.ants.some(o => !o.dead && o.caste === 'queen' && o.x === x && o.y === y) || S.ents.some(e => !e.dead && e.def && e.def.hostile && e.x === x && e.y === y)) return;
    // anyone or anything in the way steps back to where the builder stands
    for (const o of S.ants) if (!o.dead && o !== a && o.x === x && o.y === y) { o.x = a.x; o.y = a.y; o.px = a.x; o.py = a.y; o.path = null; o.next = null; o.act = null; o.think = 0; }
    for (const b of S.brood) if (b.x === x && b.y === y) { b.x = a.x; b.y = a.y; }
    const it = S.items.get(k); if (it) { for (const c in it) itemAdd(K(a.x, a.y), c, it[c]); S.items.delete(k); }
    const t = tAt(x, y); if (t === T.AIR || t === T.WATER || t === T.LEAF) { removeWater(x, y); setT(x, y, T.WALL); }
    S.fills.delete(k); if (FP) FP.dirty = true;
  } };
}
// walls get their share of diggers even while there's digging to do, and other workers lend a hand once a wall has waited a while
let wallT0 = null;
X50.ticks.push(() => { if (!S || !S.fills || !S.fills.size) { wallT0 = null; return; } if (!wallT0 || wallT0.S !== S || wallT0.n !== S.fills.size || S.t < wallT0.t) wallT0 = { S, n: S.fills.size, t: S.t };
  if (S.t - wallT0.t > 20 && !S.wallTip && wallPlan().lost.size && !wallPlan().at.size) { S.wallTip = 1; const k = [...wallPlan().lost][0]; toast('Your ants can\'t reach some of the walls you marked (shown in red). Connect them to a tunnel, or erase them.', 'fact', undefined, { x: KX(k), y: KY(k) }); } });
{ const d0 = JOBS.dig; JOBS.dig = function (a) { if (S.fills.size && (!S.digs.size || R() < 0.45) && wallJob(a)) return true; return d0.apply(this, arguments); };
  for (const j of ['haul', 'nurse', 'forage']) { const f = JOBS[j]; JOBS[j] = function (a) { if (wallT0 && S.t - wallT0.t > 12 && R() < (j === 'nurse' ? 0.06 : 0.2) && wallJob(a)) return true; return f.apply(this, arguments); }; } }
