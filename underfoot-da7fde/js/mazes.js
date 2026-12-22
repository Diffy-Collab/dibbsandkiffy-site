// mazes.js — hidden stone mazes, Core Keeper style. Now and then a big carved boulder sits deep in the soil. Its walls
// can't be dug or chewed: the only way in is a crack on one side, and inside is a maze of packed clay passages that
// ants dig out one by one. Dead ends hide pressure stones; when an ant steps on one, a stone door somewhere in the maze
// grinds open. At the heart is a prize: a one-of-a-kind relic for the collection, research, and a cache of food.
'use strict';
const MZ_CW = 6, MZ_CH = 4, MZ_W = MZ_CW * 2 + 1, MZ_H = MZ_CH * 2 + 1; // 13 x 9 tiles
const MZ_PRIZE = [['idol', 'Beetle idol', 'A tiny beetle carved from green stone, found at the heart of a maze. Who carved it, and why?'],
  ['crystal', 'Glow crystal', 'A cold crystal that glows faintly in the dark. It hums when ants walk past.'],
  ['compass', 'Stone compass', 'A flat stone disc with a needle of black glass. It always points to the queen.']];
for (const [id, name, note] of MZ_PRIZE) if (!CURIOS.some(c => c[0] === id)) CURIOS.push([id, name, 'u', 999, 0, 40, note]); // never buried at random: only found in mazes
x50fact('mazes', 'Colony', 'Mazes in the stone', 'Real ants don\'t solve stone mazes, but they are very good at mazes of their own: scouts lay scent trails, and the shortest route soon carries the strongest scent, so the colony finds its way without any ant knowing the whole map.');
function mzList() { const X = x50(); X.mz ||= []; return X.mz; }
let mzRockSet = null, mzRockN = -1;
function mzRock() { const L = S.x50 && S.x50.mz; const n = L ? L.reduce((s, m) => s + m.walls.length + m.gates.length, 0) : 0; if (mzRockSet && mzRockN === n) return mzRockSet; mzRockSet = new Set(); if (L) for (const m of L) { for (const k of m.walls) mzRockSet.add(k); for (const g of m.gates) if (!g.open) mzRockSet.add(g.k); } mzRockN = n; return mzRockSet; }
function mzGen(seed) { // a perfect maze (one path between any two cells), carved by a random walk with backtracking
  let s = seed >>> 0; const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  const open = new Set(), seenC = new Set([0]), st = [[0, 0]], key = (x, y) => x + ',' + y; open.add(key(1, 1));
  while (st.length) { const [cx, cy] = st[st.length - 1], nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [cx + dx, cy + dy]).filter(([x, y]) => x >= 0 && y >= 0 && x < MZ_CW && y < MZ_CH && !seenC.has(y * MZ_CW + x));
    if (!nb.length) { st.pop(); continue; } const [nx, ny] = nb[Math.floor(rnd() * nb.length)]; seenC.add(ny * MZ_CW + nx); open.add(key(nx * 2 + 1, ny * 2 + 1)); open.add(key(cx + nx + 1, cy + ny + 1)); st.push([nx, ny]); }
  return { open, rnd };
}
function mzPath(open, a, b, block) { // breadth-first search over passage tiles; returns the path from a to b
  const key = (x, y) => x + ',' + y, prev = new Map([[key(...a), null]]), q = [a];
  while (q.length) { const [x, y] = q.shift(); if (x === b[0] && y === b[1]) break; for (const [dx, dy] of N4) { const n = [x + dx, y + dy], k = key(...n); if (!open.has(k) || prev.has(k) || (block && block.has(k))) continue; prev.set(k, [x, y]); q.push(n); } }
  if (!prev.has(key(...b))) return null; const p = []; let c = b; while (c) { p.unshift(c); c = prev.get(key(...c)); } return p;
}
function mzPlace() {
  const X = x50(), list = mzList(), H = S.home.x, side = R() < 0.5 ? -1 : 1;
  for (let tries = 0; tries < 200; tries++) { const sd = tries % 2 ? side : -side, x0 = H + sd * (60 + Math.floor(R() * 240)) - (sd < 0 ? MZ_W : 0), y0 = surf(x0) + 60 + Math.floor(R() * 120); /* 60-300 tiles out, 60-180 deep */
    let ok = true; for (let y = y0 - 1; y <= y0 + MZ_H && ok; y++) for (let x = x0 - 1; x <= x0 + MZ_W && ok; x++) { const t = getT(x, y); if (!SOLID[t] || t === T.TROOT || t === T.RWOOD || seen(x, y) || W.mods.has(K(x, y))) ok = false; }
    if (!ok || list.some(m => Math.abs(m.x - x0) < 30 && Math.abs(m.y - y0) < 20)) continue;
    const { open, rnd } = mzGen((x0 * 73856093) ^ (y0 * 19349663) ^ W.seed), key = (x, y) => x + ',' + y;
    const ent = rnd() < 0.5 ? [0, 1 + 2 * Math.floor(rnd() * MZ_CH)] : [MZ_W - 1, 1 + 2 * Math.floor(rnd() * MZ_CH)]; open.add(key(...ent)); // a crack in the side wall
    const ctr = [1 + 2 * Math.floor(MZ_CW / 2), 1 + 2 * Math.floor(MZ_CH / 2)], path = mzPath(open, ent, ctr); if (!path) continue;
    // up to two stone doors on the way to the heart, each opened by a pressure stone in a dead end that can be reached first
    const gates = [], plates = [], onPath = new Set(path.map(p => key(...p))); const deg = (x, y) => N4.filter(([dx, dy]) => open.has(key(x + dx, y + dy))).length;
    for (const f of [0.45, 0.8]) { const gi = Math.floor(path.length * f), g = path[gi]; if (!g || gi < 3 || (g[0] === ctr[0] && g[1] === ctr[1])) continue; const block = new Set([...gates.map(o => key(o.x, o.y)), key(...g)]);
      let best = null, bd = -1; for (const k of open) { const [x, y] = k.split(',').map(Number); if (onPath.has(k) || deg(x, y) !== 1 || plates.some(p => p.x === x && p.y === y)) continue; const p2 = mzPath(open, ent, [x, y], block); if (p2 && p2.length > bd) { bd = p2.length; best = [x, y]; } }
      if (!best) continue; gates.push({ x: g[0], y: g[1] }); plates.push({ x: best[0], y: best[1] }); }
    const m = { x: x0, y: y0, walls: [], gates: gates.map((g, i) => ({ k: K(x0 + g.x, y0 + g.y), x: x0 + g.x, y: y0 + g.y, open: false, i })), plates: plates.map((p, i) => ({ x: x0 + p.x, y: y0 + p.y, i, down: false })), cx: x0 + ctr[0], cy: y0 + ctr[1], ex: x0 + ent[0], ey: y0 + ent[1], found: false, solved: false, n: list.length };
    for (let y = 0; y < MZ_H; y++) for (let x = 0; x < MZ_W; x++) { const wx = x0 + x, wy = y0 + y, k = key(x, y), isGate = gates.some(g => g.x === x && g.y === y);
      if (open.has(k) && !isGate) setT(wx, wy, T.CLAY); else { setT(wx, wy, T.ROCK); if (!isGate) m.walls.push(K(wx, wy)); } }
    list.push(m); mzRockSet = null; return m; }
  return null;
}
X50.ticks.push(() => { if (!S.home || S.demo || S.mode === 'challenge') return; const X = x50(), list = mzList();
  if (workers().length >= 10 && list.length < 4 && (!X.mzNext || S.t >= X.mzNext)) { X.mzNext = S.t + DAY * (list.length ? 24 : 3); mzPlace(); }
  const rock = mzRock(); if (S.chews) for (const k of [...S.chews]) if (rock.has(k)) S.chews.delete(k); // maze stone can't be chewed
  for (const m of list) {
    if (!m.found) { let s = false; for (const k of m.walls) if (seen(KX(k), KY(k))) { s = true; break; } if (s) { m.found = true; toast('Your ants found a huge carved stone. Something inside it echoes when they tap on it. Look for a crack to dig in through.', 'fact', undefined, { x: m.ex, y: m.ey }); unlock('mazes'); if (typeof chron === 'function') chron('find', 'Found a carved stone with a maze inside', { x: m.ex, y: m.ey }); } }
    if (m.solved) continue;
    for (const p of m.plates) { if (p.down || getT(p.x, p.y) !== T.AIR) continue; if (S.ants.some(a => !a.dead && a.x === p.x && a.y === p.y)) { p.down = true; const g = m.gates.find(o => o.i === p.i); if (g && !g.open) { g.open = true; setT(g.x, g.y, T.CLAY); mzRockSet = null; addFx(g.x, g.y, 'rumble', '#d8c8a0'); } addFx(p.x, p.y, 'click!', '#ffe58a'); toast('A stone clicks under an ant\'s feet. Somewhere in the maze, a stone door grinds open.', 'good', undefined, { x: p.x, y: p.y }); } }
    if (getT(m.cx, m.cy) === T.AIR && S.ants.some(a => !a.dead && Math.abs(a.x - m.cx) <= 0 && Math.abs(a.y - m.cy) <= 0)) { m.solved = true; const P = MZ_PRIZE[m.n % MZ_PRIZE.length], first = !(S.curios && S.curios[P[0]]); S.curios ||= {}; if (first) S.curios[P[0]] = S.day + 1;
      addResearch(first ? 40 : 25); for (let i = 0; i < 6; i++) itemAdd(K(m.cx, m.cy), i % 2 ? 's' : 'e');
      toast(first ? `The heart of the maze! Your ants found a ${P[1].toLowerCase()} (+40 research) and a cache of food. ${P[2]}` : `The heart of the maze! A cache of food and old knowledge (+25 research).`, 'good', undefined, { x: m.cx, y: m.cy });
      for (let i = 0; i < 8; i++) S.fx.push({ x: m.cx + (R() - 0.5) * 2, y: m.cy - R() * 1.5, txt: '★', col: '#ffe066', t: 1.6 }); if (typeof chron === 'function') chron('find', `Solved a stone maze and found ${first ? 'a ' + P[1].toLowerCase() : 'a food cache'}`, { x: m.cx, y: m.cy }); }
  }
});
// the walls and doors can't be dug, marked for digging, or chewed
(() => { const dn = window.digNeighbor; if (dn) window.digNeighbor = function (x, y) { const k = dn.apply(this, arguments); if (k !== null && k !== undefined && mzRock().has(k)) { S.digs.delete(k); return null; } return k; }; })();
// ---------- drawing: carved lines on the stone, doors, pressure stones and the prize ----------
X50.draws.push((tx0, tx1, ty0, ty1) => { const L = S.x50 && S.x50.mz; if (!L || !L.length || cam.z < 5) return; const z = cam.z;
  for (const m of L) { if (!m.found || m.x + MZ_W < tx0 - 2 || m.x > tx1 + 2 || m.y + MZ_H < ty0 - 2 || m.y > ty1 + 2) continue; ctx.save(); ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(230,215,180,.28)'; ctx.lineWidth = Math.max(0.8, z * 0.035); // carved grooves along the walls
    for (const k of m.walls) { const x = KX(k), y = KY(k); if (!seen(x, y)) continue; const X0 = wsx(x), Y0 = wsy(y), v = hash(x, y, 501);
      ctx.beginPath(); if (v < 0.33) { ctx.moveTo(X0 + z * 0.2, Y0 + z * 0.5); ctx.lineTo(X0 + z * 0.8, Y0 + z * 0.5); } else if (v < 0.66) { ctx.moveTo(X0 + z * 0.5, Y0 + z * 0.2); ctx.lineTo(X0 + z * 0.5, Y0 + z * 0.8); } else { ctx.arc(X0 + z * 0.5, Y0 + z * 0.5, z * 0.22, 0, TAU); } ctx.stroke(); }
    const fx0 = wsx(m.x), fy0 = wsy(m.y); ctx.strokeStyle = 'rgba(230,215,180,.35)'; ctx.lineWidth = Math.max(1, z * 0.05); ctx.strokeRect(fx0 + z * 0.12, fy0 + z * 0.12, MZ_W * z - z * 0.24, MZ_H * z - z * 0.24); // a carved border
    if (getT(m.ex, m.ey) !== T.AIR && seen(m.ex, m.ey)) { const X0 = wsx(m.ex), Y0 = wsy(m.ey); ctx.strokeStyle = 'rgba(20,10,4,.8)'; ctx.lineWidth = Math.max(1, z * 0.06); ctx.beginPath(); ctx.moveTo(X0 + z * 0.5, Y0 + z * 0.05); ctx.lineTo(X0 + z * 0.35, Y0 + z * 0.4); ctx.lineTo(X0 + z * 0.6, Y0 + z * 0.6); ctx.lineTo(X0 + z * 0.45, Y0 + z * 0.95); ctx.stroke(); } // the crack to dig in through
    for (const g of m.gates) { if (g.open || !seen(g.x, g.y)) continue; const X0 = wsx(g.x), Y0 = wsy(g.y); ctx.fillStyle = '#6a6458'; ctx.fillRect(X0 + z * 0.05, Y0 + z * 0.05, z * 0.9, z * 0.9); ctx.strokeStyle = '#2a2620'; ctx.lineWidth = Math.max(1, z * 0.05); ctx.strokeRect(X0 + z * 0.05, Y0 + z * 0.05, z * 0.9, z * 0.9);
      ctx.strokeStyle = '#d8b060'; ctx.lineWidth = Math.max(1, z * 0.05); ctx.beginPath(); ctx.arc(X0 + z * 0.5, Y0 + z * 0.5, z * 0.25, 0, TAU); ctx.stroke(); ctx.fillStyle = '#d8b060'; ctx.font = `800 ${Math.max(6, z * 0.3)}px Nunito, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(['I', 'II'][g.i] || '', X0 + z * 0.5, Y0 + z * 0.52); }
    for (const p of m.plates) { if (getT(p.x, p.y) !== T.AIR) continue; const X0 = wsx(p.x + 0.5), Y0 = wsy(p.y + 1) - z * (p.down ? 0.06 : 0.12); ctx.fillStyle = p.down ? '#8a8270' : '#a89c80'; ctx.beginPath(); ctx.ellipse(X0, Y0, z * 0.34, z * 0.1, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#3a3428'; ctx.lineWidth = Math.max(0.8, z * 0.03); ctx.stroke();
      ctx.fillStyle = p.down ? '#ffe58a' : '#d8b060'; ctx.font = `800 ${Math.max(5, z * 0.18)}px Nunito, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(['I', 'II'][p.i] || '', X0, Y0 - z * 0.01); }
    if (!m.solved && seen(m.cx, m.cy) && getT(m.cx, m.cy) === T.AIR) { const X0 = wsx(m.cx + 0.5), Y0 = wsy(m.cy + 1); const gl = ctx.createRadialGradient(X0, Y0 - z * 0.3, 0, X0, Y0 - z * 0.3, z * 0.8); gl.addColorStop(0, 'rgba(255,230,140,.6)'); gl.addColorStop(1, 'rgba(255,230,140,0)'); ctx.fillStyle = gl; ctx.fillRect(X0 - z, Y0 - z * 1.2, z * 2, z * 1.4);
      ctx.fillStyle = '#7a4a20'; ctx.fillRect(X0 - z * 0.3, Y0 - z * 0.35, z * 0.6, z * 0.35); ctx.fillStyle = '#d8b060'; ctx.fillRect(X0 - z * 0.3, Y0 - z * 0.38, z * 0.6, z * 0.08); ctx.fillRect(X0 - z * 0.04, Y0 - z * 0.3, z * 0.08, z * 0.12); } // a small chest, glowing
    ctx.restore(); }
});
(() => { const dc = window.drawCurio; window.drawCurio = function (id, x, y, z, seed) { if (id !== 'idol' && id !== 'crystal' && id !== 'compass') return dc.apply(this, arguments); const c = ctx; c.save();
  if (id === 'idol') { c.fillStyle = '#3a8a5a'; c.beginPath(); c.ellipse(x, y, z * 0.32, z * 0.4, 0, 0, TAU); c.fill(); c.strokeStyle = '#1a4a2a'; c.lineWidth = Math.max(1, z * 0.04); c.stroke(); c.beginPath(); c.moveTo(x, y - z * 0.4); c.lineTo(x, y + z * 0.4); c.stroke(); c.fillStyle = '#2a6a40'; c.beginPath(); c.ellipse(x, y - z * 0.46, z * 0.14, z * 0.1, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse(x - z * 0.12, y - z * 0.15, z * 0.06, z * 0.12, -0.3, 0, TAU); c.fill(); }
  else if (id === 'crystal') { const g = c.createLinearGradient(x - z * 0.3, y - z * 0.5, x + z * 0.3, y + z * 0.4); g.addColorStop(0, '#e0fbff'); g.addColorStop(1, '#5ac8e8'); c.fillStyle = g; c.beginPath(); c.moveTo(x, y - z * 0.55); c.lineTo(x + z * 0.25, y - z * 0.1); c.lineTo(x + z * 0.15, y + z * 0.4); c.lineTo(x - z * 0.15, y + z * 0.4); c.lineTo(x - z * 0.25, y - z * 0.1); c.closePath(); c.fill(); c.strokeStyle = '#2a6a80'; c.lineWidth = Math.max(1, z * 0.04); c.stroke(); }
  else { c.fillStyle = '#9a9080'; c.beginPath(); c.arc(x, y, z * 0.4, 0, TAU); c.fill(); c.strokeStyle = '#4a4438'; c.lineWidth = Math.max(1, z * 0.05); c.stroke(); c.strokeStyle = '#1a1410'; c.lineWidth = Math.max(1, z * 0.06); c.beginPath(); c.moveTo(x - z * 0.25, y + z * 0.2); c.lineTo(x + z * 0.25, y - z * 0.2); c.stroke(); c.fillStyle = '#d8b060'; c.beginPath(); c.arc(x, y, z * 0.06, 0, TAU); c.fill(); }
  c.restore(); }; })();
