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
  if (newly >= 25 && !S.demo) { const X = x50(); X.caves = (X.caves || 0) + 1; toast(`Your ants broke into a cavern ${tiles.length >= 4000 ? 'so big they can\'t see the end of it' : 'about ' + tiles.length + ' tiles big'}!`, 'good', undefined, { x: x0, y: y0 });
    if (typeof chron === 'function') chron('find', `Found a cavern (${tiles.length} tiles)`, { x: x0, y: y0 }); }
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
  const { tiles } = caveFlood(seed[0], seed[1]), inside = new Set(tiles.map(([x, y]) => K(x, y))), p = new Path2D(); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const [x, y] of tiles) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  // marching squares over tile centers: the line cuts corners on the diagonal, so it follows the cave's shape without stair steps
  const v = (x, y) => inside.has(K(x, y)) ? 1 : 0;
  for (let y = y0 - 1; y <= y1; y++) for (let x = x0 - 1; x <= x1; x++) { const a = v(x, y), b = v(x + 1, y), c = v(x + 1, y + 1), d = v(x, y + 1), n = a * 8 + b * 4 + c * 2 + d; if (!n || n === 15) continue;
    const T_ = [x + 1, y + 0.5], R_ = [x + 1.5, y + 1], B_ = [x + 1, y + 1.5], L_ = [x + 0.5, y + 1], seg = (P, Q) => { p.moveTo(P[0], P[1]); p.lineTo(Q[0], Q[1]); };
    switch (n) { case 1: case 14: seg(L_, B_); break; case 2: case 13: seg(B_, R_); break; case 3: case 12: seg(L_, R_); break; case 4: case 11: seg(T_, R_); break;
      case 5: seg(L_, T_); seg(B_, R_); break; case 6: case 9: seg(T_, B_); break; case 7: case 8: seg(L_, T_); break; case 10: seg(T_, R_); seg(L_, B_); break; } }
  o = { p, tiles: [...inside], box: [x0, y0, x1 + 1, y1 + 1] }; caveLines.set(key, o); return o; }
(() => { const cr = caveReveal; caveReveal = function (x0, y0) { const n = cr(x0, y0); if (n >= 25) { const X = x50(); X.caveSeeds ||= []; if (X.caveSeeds.length < 60) X.caveSeeds.push([x0, y0, S.t]); } return n; }; })();
(() => { const dl = window.drawLighting; window.drawLighting = function (tx0, tx1, ty0, ty1) { const r = dl.apply(this, arguments);
  const L = S && S.x50 && S.x50.caveSeeds; if (!L || !L.length || cam.z < 2) return r;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); const dpr = (typeof DPR !== 'undefined' ? DPR : window.devicePixelRatio || 1);
  for (const s of L) { const o = caveLine(s), b = o.box; if (b[2] < tx0 - 1 || b[0] > tx1 + 1 || b[3] < ty0 - 1 || b[1] > ty1 + 1) continue; const al = caveAlpha(s, o); if (al <= 0) continue;
    ctx.save(); const ox = wsx(0), oy = wsy(0), z = cam.z; ctx.setTransform(z * dpr, 0, 0, z * dpr, ox * dpr, oy * dpr);
    ctx.strokeStyle = `rgba(255,225,170,${(al * 0.42).toFixed(3)})`; ctx.lineWidth = 2 / z; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(o.p); ctx.restore(); }
  ctx.restore(); return r; }; })();
