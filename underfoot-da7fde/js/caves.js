// caves.js — when ants break into or step into a natural cavern, the whole cavern and its outline are revealed at once,
// however far it reaches, because the ant can see across the open space. Ant-dug tunnels and the starting nest
// don't count: only air (or water) the world was made with, below the ground.
'use strict';
const caveDone = new Set(); let caveRv = null; // caveRv: the plain reveal, without the cavern check
function natOpen(x, y) { if (y < surf(x)) return false; const t = tAt(x, y); if (t !== T.AIR && t !== T.WATER) return false; const k = K(x, y); if (W.mods.has(k)) return false;
  const s = surf(x); if (y > s - 10 && y < s + 18 && nestCarve(x, y) >= 0) return false; return true; }
function caveReveal(x0, y0) {
  const k0 = K(x0, y0); if (caveDone.has(k0)) return 0;
  const q = [[x0, y0]], seenK = new Set([k0]), tiles = []; let newly = 0;
  while (q.length && tiles.length < 4000) { const [x, y] = q.pop(); tiles.push([x, y]);
    for (const [dx, dy] of N4) { const nx = x + dx, ny = y + dy, nk = K(nx, ny); if (seenK.has(nk)) continue; seenK.add(nk); if (natOpen(nx, ny)) q.push([nx, ny]); } }
  for (const [x, y] of tiles) if (!seen(x, y)) newly++;
  for (const [x, y] of tiles) caveDone.add(K(x, y)); // all marked first, so revealing one tile never starts another flood
  for (const [x, y] of tiles) caveRv(x, y, 1); // radius 1 shows the walls around it too: the cavern's outline
  if (newly >= 25 && !S.demo) { const X = x50(); X.caves = (X.caves || 0) + 1; toast(`Your ants broke into a cavern ${tiles.length >= 4000 ? 'so big they can\'t see the end of it' : 'about ' + tiles.length + ' spaces big'}!`, 'good', undefined, { x: x0, y: y0 });
    if (typeof chron === 'function') chron('find', `Found a cavern (${tiles.length} spaces)`, { x: x0, y: y0 }); }
  return newly;
}
// check around every ant's view and every dug tile for natural open space next to it
(() => { const rv = window.reveal; caveRv = rv; window.reveal = function (x0, y0, r) { rv.apply(this, arguments);
  if (!S || !W || r > 6 || r < 1) return; // only an ant's own view and a dig, not big start-up reveals
  for (let y = y0 - r; y <= y0 + r; y++) for (let x = x0 - r; x <= x0 + r; x++) { if ((x - x0) ** 2 + (y - y0) ** 2 > r * r) continue; const k = K(x, y); if (caveDone.has(k)) continue; if (natOpen(x, y)) { caveReveal(x, y); } } }; })();
// a newly found cavern is traced over the darkness for one day, like a sketch on a map, so one far from the colony can be seen.
// The line fades sooner once ants start digging or planning rooms in it. Kept as starting tile and time found (S.x50.caveSeeds).
const CAVE_FADE = 12;
function caveAlpha(s, o) { if (s[2] === undefined) return 0; if (!s[3]) { const b = o.box; let used = S.t - s[2] > DAY; if (!used && S.t - (o.chk || -9) > 1) { o.chk = S.t; const P = (S.x50 && S.x50.rplan) || {}; for (const k of o.tiles) if (S.rooms.has(k) || P[k] !== undefined) { used = true; break; } } if (used) s[3] = S.t; } return s[3] ? clamp(1 - (S.t - s[3]) / CAVE_FADE, 0, 1) : 1; }
X50.ticks.push(() => { const X = S.x50; if (X && X.caveSeeds && X.caveSeeds.length) X.caveSeeds = X.caveSeeds.filter(s => s[2] !== undefined && S.t - s[2] < DAY + CAVE_FADE * 4 && !(s[3] && S.t - s[3] > CAVE_FADE)); });
const caveLines = new Map();
function caveFlood(x0, y0) { const q = [[x0, y0]], sk = new Set([K(x0, y0)]), tiles = []; while (q.length && tiles.length < 4000) { const [x, y] = q.pop(); tiles.push([x, y]); for (const [dx, dy] of N4) { const nx = x + dx, ny = y + dy, nk = K(nx, ny); if (sk.has(nk)) continue; sk.add(nk); if (natOpen(nx, ny)) q.push([nx, ny]); } } return { tiles, sk }; }
function caveLine(seed) { const key = seed[0] + ',' + seed[1]; let o = caveLines.get(key); if (o) return o;
  const { tiles } = caveFlood(seed[0], seed[1]), inside = new Set(tiles.map(([x, y]) => K(x, y))); let p, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const [x, y] of tiles) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  p = smoothCave(inside, x0, y0, x1, y1); // lairart.js: rounded, not stepped
  o = { p, tiles: [...inside], box: [x0, y0, x1 + 1, y1 + 1] }; caveLines.set(key, o); return o; }
(() => { const cr = caveReveal; caveReveal = function (x0, y0) { const n = cr(x0, y0); if (n >= 25) { const X = x50(); X.caveSeeds ||= []; if (X.caveSeeds.length < 60) X.caveSeeds.push([x0, y0, S.t]); } return n; }; })();
(() => { const dl = window.drawLighting; window.drawLighting = function (tx0, tx1, ty0, ty1) { const r = dl.apply(this, arguments);
  const L = S && S.x50 && S.x50.caveSeeds; if (!L || !L.length || cam.z < 2) return r;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); const dpr = (typeof DPR !== 'undefined' ? DPR : window.devicePixelRatio || 1);
  for (const s of L) { const o = caveLine(s), b = o.box; if (b[2] < tx0 - 1 || b[0] > tx1 + 1 || b[3] < ty0 - 1 || b[1] > ty1 + 1) continue; const al = caveAlpha(s, o); if (al <= 0) continue;
    ctx.save(); const ox = wsx(0), oy = wsy(0), z = cam.z; ctx.setTransform(z * dpr, 0, 0, z * dpr, ox * dpr, oy * dpr);
    ctx.strokeStyle = `rgba(255,225,170,${(al * 0.42).toFixed(3)})`; ctx.lineWidth = 2 / z; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(o.p); ctx.restore(); }
  ctx.restore(); return r; }; })();

// ---------- underground lakes lie flat ----------
// Cave water is made asleep, and the cave map cuts it off with a straight edge. Before a lake comes into view it settles: the
// same water, spread over the lowest parts of its cave with one level top. It never rises onto rooms, plans, buildings or ants.
const LAKE_MAX = 7000; let lakeWait = new Map(), LAKE_S = null;
function lakeOpen(x, y) { if (y < surf(x)) return 0; const k = K(x, y), nt = gen(x, y); if (nt !== T.AIR && nt !== T.WATER) return 0; const t = W.mods.has(k) ? W.mods.get(k) : nt; return t === T.AIR || t === T.WATER ? 1 : 0; }
function lakeSettle(x0, y0) { const cells = [], done = new Set([K(x0, y0)]), q = [K(x0, y0)]; let vol = 0;
  for (let i = 0; i < q.length && cells.length < LAKE_MAX; i++) { const k = q[i], x = KX(k), y = KY(k); cells.push(k); vol += Math.min(1, W.M.has(k) ? W.M.get(k) : (W.mods.has(k) ? W.mods.get(k) : gen(x, y)) === T.WATER ? 1 : 0);
    for (const [dx, dy] of N4) { const nk = K(x + dx, y + dy); if (done.has(nk) || Math.abs(x + dx - x0) > 110) continue; done.add(nk); if (lakeOpen(x + dx, y + dy)) q.push(nk); } }
  const rows = new Map(); for (const k of cells) { const y = KY(k); if (!rows.has(y)) rows.set(y, []); rows.get(y).push(k); }
  const busy = new Set(); for (const a of S.ants) if (!a.dead) busy.add(K(a.x, a.y)); for (const m of [S.hw, S.lift, S.pebbles, S.bridges, S.gates]) for (const k of m || []) busy.add(k); for (const L of (S.x50 && S.x50.lairs) || []) for (const k of L.keys || []) busy.add(k);
  const keep = k => S.rooms.has(k) || planAt(k) !== undefined || busy.has(k), fill = new Map();
  for (const y of [...rows.keys()].sort((a, b) => b - a)) { const r = rows.get(y); if (vol <= 0.02 || r.some(k => keep(k) && mAt(KX(k), KY(k)) < 0.5)) break; const m = Math.min(1, vol / r.length); for (const k of r) fill.set(k, m); vol -= m * r.length; }
  let n = 0; for (const k of cells) { const x = KX(k), y = KY(k), m = fill.get(k) || 0, was = mAt(x, y); if (Math.abs(m - was) < 0.01) continue; n++; setWaterTile(x, y, m > WDEEP); if (m >= 0.999 || m <= 0) W.M.delete(k); else W.M.set(k, m); if (m >= 0.999 && getT(x, y) !== T.WATER) W.M.set(k, 1); markTile(x, y); }
  return n; }
// a natural lake with open air beside it or under it hasn't settled yet
function lakeLook() { if (!S || S.demo || !S.home || (typeof shGuest === 'function' && shGuest())) return; if (LAKE_S !== S) { LAKE_S = S; lakeWait = new Map(); }
  const hw = CW / cam.z / 2 + 24, hh = CHh / cam.z / 2 + 14; if (hw * hh > 9000) return; const x0 = Math.floor(cam.x - hw), x1 = Math.ceil(cam.x + hw), y0 = Math.floor(cam.y - hh), y1 = Math.ceil(cam.y + hh);
  for (let y = y1; y >= y0; y--) for (let x = x0; x <= x1; x++) { if (getT(x, y) !== T.WATER || y < surf(x) || W.M.has(K(x, y)) || gen(x, y) !== T.WATER) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1]]) { const a = x + dx, b = y + dy; if (getT(a, b) !== T.AIR || mAt(a, b) > 0.4 || !lakeOpen(a, b)) continue; const w = Math.floor(x / 40) + '|' + Math.floor(y / 40); if ((lakeWait.get(w) || 0) > S.t) break; lakeWait.set(w, S.t + 60); lakeSettle(x, y); return; } } }
