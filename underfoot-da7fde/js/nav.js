// nav.js — shared route maps. A squad's target (or the barracks, or the front door) gets one map of how far every walkable square is
// from it, worked out a little at a time. Any number of soldiers can follow it, always by the shortest way, however big the nest is.
'use strict';
const NVW = 768, NVH = 512, NVMAX = 90000, NAV = new Map(), NVFREE = []; let navS = null;
// f: { x, y (middle), d: steps+1 for each square (0 = not reached), q, h, t: queue ends, done }
function navNew(x, y, seeds) { const f = NVFREE.pop() || { d: new Uint16Array(NVW * NVH), q: new Int32Array(NVMAX) }; f.d.fill(0); f.ox = x - NVW / 2; f.oy = y - NVH / 2; f.x = x; f.y = y; f.h = f.t = 0; f.done = false; f.at = S.t; for (const [sx, sy] of seeds) navPut(f, sx, sy, 1); return f; }
function navPut(f, x, y, v) { const lx = x - f.ox, ly = y - f.oy; if (lx < 0 || ly < 0 || lx >= NVW || ly >= NVH || f.t >= NVMAX) return; const i = ly * NVW + lx; if (f.d[i]) return; f.d[i] = v; f.q[f.t++] = i; }
function navRun(f, n) { let left = n; while (left-- > 0 && f.h < f.t) { const i = f.q[f.h++], x = f.ox + i % NVW, y = f.oy + ((i / NVW) | 0), v = f.d[i] + 1; if (v > 65000) break; if (PORTAL && x === PORTAL.ax) { const o = portalOther(x, y); if (o) navPut(f, o[0], o[1], v); }
    for (let k = 0; k < 8; k++) { const dx = N8[k][0], dy = N8[k][1], nx = x + dx, ny = y + dy, lx = nx - f.ox, ly = ny - f.oy; if (lx < 0 || ly < 0 || lx >= NVW || ly >= NVH || f.d[ly * NVW + lx] || !walk(nx, ny, false)) continue; if (k >= 4 && !passT(tAt(nx, y), false) && !passT(tAt(x, ny), false)) continue; if (W.anyWall && wallPlantHop(x, y, nx, ny)) continue; navPut(f, nx, ny, v); } }
  if (f.h >= f.t) f.done = true; return n - Math.max(0, left); }
const navAt = (f, x, y) => { const lx = x - f.ox, ly = y - f.oy; return lx < 0 || ly < 0 || lx >= NVW || ly >= NVH ? 0 : f.d[ly * NVW + lx]; };
// squares right beside a spot, or a little further out if it's closed in
function navSeeds(x, y) { for (let r = 1; r <= 3; r++) { const o = []; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (walk(x + dx, y + dy, false)) o.push([x + dx, y + dy]); if (o.length) return o; } return []; }
// ask for a map; it stays while somebody uses it, and is redrawn when the target moves or the nest changes
function navGet(key, x, y, seeds) { if (navS !== S) { for (const e of NAV.values()) { NVFREE.push(e.f); if (e.next) NVFREE.push(e.next); } NAV.clear(); navS = S; NVFREE.length = Math.min(NVFREE.length, 4); }
  let e = NAV.get(key); if (!e) { e = { f: navNew(x, y, seeds ? seeds() : navSeeds(x, y)), next: null }; NAV.set(key, e); } e.use = S.t;
  const moved = Math.abs(e.f.x - x) + Math.abs(e.f.y - y), age = S.t - e.f.at; if (!e.next && e.f.done && (age < 0 || age > 6 || (moved > 1 && age > 1.2))) e.next = navNew(x, y, seeds ? seeds() : navSeeds(x, y)); return e.f; }
(() => { const ua = window.updateAnts; window.updateAnts = function () { if (navS === S && NAV.size) { let n = 6000; for (const [k, e] of NAV) { if (S.t - e.use > 15 || S.t < e.use - 1) { NAV.delete(k); if (NVFREE.length < 4) { NVFREE.push(e.f); if (e.next) NVFREE.push(e.next); } continue; } if (n <= 0) continue; const f = e.next || e.f; if (!f.done) n -= navRun(f, n); if (e.next && e.next.done) { if (NVFREE.length < 4) NVFREE.push(e.f); e.f = e.next; e.next = null; } } } return ua.apply(this, arguments); }; })();
// follow a map for up to n steps. 1: on the way, 0: still working it out, -1: there is no way there
function navGo(a, f, n = 20) { let v = navAt(f, a.x, a.y); if (!v) return f.done ? -1 : 0; if (v <= 1) return 1; const p = []; let x = a.x, y = a.y, ld = 0, lx = 0;
  while (v > 1 && p.length < n) { let best = null, bs = 1e9; for (let k = 0; k < 8; k++) { const dx = N8[k][0], dy = N8[k][1], nx = x + dx, ny = y + dy, w = navAt(f, nx, ny); if (!w || w >= v || !walk(nx, ny, false)) continue; if (k >= 4 && !passT(tAt(nx, y), false) && !passT(tAt(x, ny), false)) continue; if (W.anyWall && wallPlantHop(x, y, nx, ny)) continue; const s = (dx === lx && dy === ld ? 0 : 1) + (k >= 4 ? 0.3 : 0); if (s < bs) { bs = s; best = [nx, ny, w, dx, dy]; } }
    if (PORTAL && x === PORTAL.ax) { const o = portalOther(x, y), w = o && navAt(f, o[0], o[1]); if (w && w < v) best = [o[0], o[1], w, 0, 0]; }
    if (!best) break; [x, y, v, lx, ld] = best; p.push(K(x, y)); }
  if (!p.length) return f.done ? -1 : 0; a.path = p; a.pi = 0; a.next = null; return 1; }
const navSteps = (f, a) => { const v = navAt(f, a.x, a.y); return v ? v - 1 : Infinity; };
// ---------- where the nest is ----------
let nestC = new Set(), nestCT = -99, nestCS = null; // 8 by 8 blocks around the rooms and the front door
function nestNear(x, y) { if (nestCS !== S || S.t - nestCT > 5 || S.t < nestCT) { nestCS = S; nestCT = S.t; nestC = new Set(); const add = (x, y, r) => { const bx = Math.floor(x / 8), by = Math.floor(y / 8); for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) nestC.add((bx + i) + ',' + (by + j)); }; const done = new Set(); for (const k of S.rooms.keys()) { const b = Math.floor(KX(k) / 8) + ',' + Math.floor(KY(k) / 8); if (!done.has(b)) { done.add(b); add(KX(k), KY(k), 1); } } add(S.home.x, surf(S.home.x) - 1, 3); add(S.home.x, S.home.y, 1); for (const s of S.sats || []) add(s.x, surf(s.x), 2); }
  return nestC.has(Math.floor(x / 8) + ',' + Math.floor(y / 8)); }
const denAsleep = c => { if (c.lair === undefined) return false; const l = lairOf(c); return !!l && !l.awake && !l.cleared; };
function navHome(a) { // back to the barracks, or the front door
  const f = S.hasBarracks ? navGet('barracks', S.home.x, S.home.y, () => { const o = []; for (const [k, r] of S.rooms) if (r === 'barracks' && walk(KX(k), KY(k), false)) o.push([KX(k), KY(k)]); return o; }) : navGet('door', S.home.x, S.home.y); return navGo(a, f); }
// a squad with a target nobody can get to says so, once
function navLost(i, f, what) { if (f.lost) return; f.lost = 1; toast(`${SQUADS[i].n} can't find a way to ${what}. Dig a tunnel that reaches it, and they'll go.`, 'bad', undefined, { x: f.x, y: f.y }); }
