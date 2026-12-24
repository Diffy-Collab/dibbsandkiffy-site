// crowd.js — ants take up room. Standing ants each get their own spot and move over when a square is full; walking ants keep to lanes
// (floor one way, ceiling the other, or climbing over each other in the open), queue behind slower ones, and wait for doors to open.
'use strict';
const CROWD_MAX = 2; let crowdT = -9; const CROWD = new Map();
const antGoing = a => !!(a.path && a.pi < a.path.length && !a.act);
// room to stand: two on a floor or ceiling, one for each wall or corner to hold on to
function crowdCap(x, y) { if (getT(x, y) !== T.AIR) return 2; let n = (solid(x, y + 1) ? 2 : 0) + (solid(x, y - 1) ? 2 : 0) + (solid(x - 1, y) ? 1 : 0) + (solid(x + 1, y) ? 1 : 0); if (!n) for (const [dx, dy] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) if (solid(x + dx, y + dy)) n++; return Math.max(1, Math.min(CROWD_MAX, n)); }
const standsFree = (x, y) => ((CROWD.get(K(x, y)) || 0) < crowdCap(x, y));
// how an ant holds on to the square it's in: sideways and up-down offsets, and whether it hangs upside down
function antHug(a) {
  if (a.flying || a.falling) return [0, 0, false]; const x = a.x, y = a.y, t = getT(x, y); if (t !== T.AIR) { const s = a.slot || 0; return s ? [(s % 2 ? -1 : 1) * 0.24, s > 2 ? -0.22 : 0.18, false] : [0, 0, false]; }
  const F = solid(x, y + 1), C = solid(x, y - 1), L = solid(x - 1, y), R1 = solid(x + 1, y), go = antGoing(a);
  if (go) { const dx = Math.cos(a.ang || 0), dy = Math.sin(a.ang || 0);
    if (Math.abs(dx) >= Math.abs(dy)) { if (F && C) return (a.lane = dx < -0.3 ? 1 : dx > 0.3 ? 0 : a.lane || 0) || a.yield ? [0, -0.3, true] : [0, 0.3, false]; if (F) return [0, a.over ? 0.02 : 0.3, false]; if (C) return [0, a.over ? 0 : -0.3, true]; if (L) return [-0.3, 0, false]; if (R1) return [0.3, 0, false]; }
    else { if (L && R1) return (a.lane = dy < -0.3 ? 1 : 0) ? [0.3, 0, false] : [-0.3, 0, false]; if (L) return [a.over ? -0.04 : -0.3, 0, false]; if (R1) return [a.over ? 0.04 : 0.3, 0, false]; if (F) return [0, 0.3, false]; if (C) return [0, -0.3, true]; } }
  else { const s = a.slot, sx = s === undefined ? 0 : 0.27; const P = []; if (F) P.push([-sx, 0.3, false], [sx, 0.3, false]); if (L) P.push([-0.3, -0.12, false]); if (R1) P.push([0.3, -0.12, false]); if (C) P.push([-sx, -0.3, true], [sx, -0.3, true]); if (P.length) { const q = P[(s || 0) % P.length]; return s === undefined && F ? [0, 0.3, false] : q; } }
  const Q = [[-1, 1], [1, 1], [-1, -1], [1, -1]].filter(([dx, dy]) => solid(x + dx, y + dy)); if (Q.length) { const [dx, dy] = Q[(go ? 0 : a.slot || 0) % Q.length]; return [dx * 0.3, dy * 0.3, false]; } // only a corner to hold on to: stay right against it
  return [0, 0, false]; }
// ---------- ten times a second: who is where ----------
function crowdStep() {
  if (S.t - crowdT < 0.1 && S.t >= crowdT) return; crowdT = S.t; const G = new Map(); CROWD.clear();
  for (const a of S.ants) { if (a.dead || a.falling || a.flying) continue; const k = K(a.x, a.y); (G.get(k) || G.set(k, []).get(k)).push(a); }
  for (const [k, L] of G) { let n = 0; if (L.length === 1) { L[0].slot = undefined; if (!antGoing(L[0])) CROWD.set(k, 1); continue; } L.sort((p, q) => (q.caste === 'queen') - (p.caste === 'queen') || p.id - q.id); for (const a of L) if (!antGoing(a)) a.slot = n++; else a.slot = undefined; CROWD.set(k, n); if (n === 1) for (const a of L) a.slot = undefined; }
  let budget = 12;
  for (const [k, L] of G) for (const a of L) {
    if (antGoing(a)) { a.over = false; a.yield = L.length > 1 && L.some(o => o !== a && !antGoing(o)); const nk = a.path[a.pi], c = Math.cos(a.ang || 0), s = Math.sin(a.ang || 0); let slow = false;
      for (const M of nk === k ? [L] : [L, G.get(nk)]) if (M) for (const o of M) { if (o === a) continue; const ox = o.px - a.px, oy = o.py - a.py, ah = ox * c + oy * s, d = Math.hypot(ox, oy); if (d > 0.95) continue;
        if (antGoing(o)) { const same = Math.cos((o.ang || 0) - (a.ang || 0)); if (same > 0.4) { if ((ah > 0.02 && d < 0.8) || (d <= 0.05 && o.id < a.id)) slow = true; } else if (same < -0.4 && a.id > o.id) a.over = true; } else if (d < 0.8) a.over = true; }
      if (slow) { a.queue = (a.queue || 0) + 0.1; } else a.queue = Math.max(0, (a.queue || 0) - 0.2); a.brake = slow && a.queue < 2.5; if (a.queue > 4) a.queue = 0; continue; } // never stuck behind someone for long
    // too many on one square: the extra ones shuffle over to a free one beside it, unless they're in the middle of something
    a.brake = false; if ((a.slot || 0) < crowdCap(a.x, a.y) || budget <= 0 || (a.act && a.act.f) || a.caste === 'queen' || a.next || a.replete || a.carry || (a.daze || 0) > S.t || (a.asideT || 0) > S.t) continue; budget--; a.asideT = S.t + 1.2;
    const rm = roomOf(k), c = a.target; const q = [[a.x, a.y, null]], sn = new Set([k]); let hit = null; for (let i = 0; i < q.length && i < 160 && !hit; i++) { const [x, y] = q[i]; for (const [dx, dy] of N8) { const nx = x + dx, ny = y + dy, nk = K(nx, ny); if (sn.has(nk) || !walk(nx, ny, a.raft)) continue; if (dx && dy && SOLID[tAt(x + dx, y)] && SOLID[tAt(x, y + dy)]) continue; sn.add(nk); if (rm && roomOf(nk) !== rm) continue; const it = [nx, ny, i]; q.push(it); if (standsFree(nx, ny) && (!c || dist(nx, ny, c.px, c.py) < 1.4 + 0.5 * csz(c)) && tAt(nx, ny) !== T.WATER) { hit = it; break; } } }
    if (hit) { const P = []; let n = hit; while (n && n[2] !== null) { P.push(K(n[0], n[1])); n = q[n[2]]; } a.path = P.reverse(); a.pi = 0; const act = a.act; a.act = null; if (act) a.next = () => { a.act = act; }; CROWD.set(K(hit[0], hit[1]), (CROWD.get(K(hit[0], hit[1])) || 0) + 1); CROWD.set(k, CROWD.get(k) - 1); } }
}
(() => { const ua = window.updateAnts; window.updateAnts = function (dt) { crowdStep(); return ua.apply(this, arguments); };
  const mb = window.moveBonus; window.moveBonus = function (a, tx, ty) { let m = mb.apply(this, arguments); if (a.brake) m *= 0.12;
    const k = K(tx, ty); if (S.gateClosed && S.gateClosed.has(k)) { const g = S.gateOpen ||= new Map(), at = g.get(k); if (!at || S.t - at.last > 0.8 || S.t < at.from) { for (const c of gateGroup(k)) g.set(c, { from: S.t, last: S.t }); return 0.02; } for (const c of gateGroup(k)) { const o = g.get(c); if (o) o.last = S.t; } if (S.t - at.from < 0.65) return 0.02; } // knock, and wait for her to swing it open
    return m; };
  const rs = window.restore; window.restore = function () { S.gateOpen = null; const r = rs.apply(this, arguments); S.gateOpen = null; crowdT = -9; return r; }; })();
const gatePassing = k => { const o = S.gateOpen && S.gateOpen.get(k); return !!o && S.t - o.last < 0.8 && S.t >= o.from; };
