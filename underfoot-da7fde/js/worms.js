// Earthworms: they slide through the soil (no tunnel left behind), loosen it so diggers work faster where they pass,
// and come up to the surface after rain. Ants can only catch one that is out in the open, and a bitten worm
// wriggles back into the soil, so worms are a rare snack. A colony that builds a damp compost corner
// (a midden near the surface, kept wet, with rotted leaves or a log nearby) attracts more worms there.
'use strict';
CDEF.worm = { name: 'Earthworm', hp: 55, atk: 0, spd: 0.22, zone: 'soil', prey: true, meat: 4, fact: 'earthworm', desc: 'Loosens the soil as it slides through. Comes up after rain. Strong and slippery: hard to catch.' };
const WORM_SOIL = new Set([T.DIRT, T.GRASS, T.ROOT, T.CLAY, T.MOUND, T.RWOOD, T.SAND]);

// a damp compost corner: a midden within 8 tiles of the surface, wet soil around it, and rotted leaves or a log nearby
function wormHabitat() {
  let best = null;
  for (const L of S.roomLabels || []) {
    if (L.r !== 'midden' || L.y - surf(L.x) > 8) continue;
    let wet = 0, n = 0; for (let dy = -3; dy <= 3; dy++) for (let dx = -5; dx <= 5; dx++) { const t = getT(L.x + dx, L.y + dy); if (SOLID[t]) { wet += wetAt(L.x + dx, L.y + dy); n++; } }
    wet = n ? wet / n : 0;
    let rich = 0; for (let dx = -10; dx <= 10; dx++) rich += (S.humus && S.humus[L.x + dx] || 0) + ((S.litter && S.litter.get(L.x + dx)) || 0);
    if (S.trees) for (const g in S.trees) { const st = S.trees[g]; if (st.log && st.stage === 'log' && st.log.x1 > L.x - 15 && st.log.x0 < L.x + 15) rich += 6; }
    const score = (wet > 0.45 ? 3 : wet > 0.3 ? 1 : 0) + Math.min(3, Math.floor(rich / 2));
    if (!best || score > best.score) best = { x: L.x, y: L.y, score };
  }
  return best;
}
function wormsDay() {
  if (!S.home) return;
  const hab = wormHabitat(), cap = 2 + (hab ? hab.score : 0), worms = S.ents.filter(e => e.kind === 'worm' && !e.dead && Math.abs(e.x - S.home.x) < 120);
  S.wormHab = hab && hab.score >= 3 ? { x: hab.x, y: hab.y } : null;
  if (worms.length >= cap || R() > 0.6) return;
  const near = S.wormHab && R() < 0.7;
  for (let tries = 0; tries < 12; tries++) {
    const x = near ? S.wormHab.x + Math.round((R() - 0.5) * 16) : S.home.x + Math.round((R() - 0.5) * 120), y = surf(x) + 3 + Math.floor(R() * 8);
    if (!WORM_SOIL.has(getT(x, y))) continue;
    const c = mkCreature('worm', x, y, { trail: [], dir: R() < 0.5 ? -1 : 1, think: 0 });
    for (let i = 0; i < 36; i++) c.trail.push([x + 0.5 - c.dir * i * 0.12, y + 0.5]);
    return;
  }
}
const wormOK = (x, y) => WORM_SOIL.has(getT(x, y)) || getT(x, y) === T.AIR;
function wormsStep(dt) {
  for (const c of S.ents) {
    if (c.kind !== 'worm' || c.dead) continue;
    const head = getT(c.x, c.y);
    c.exposed = head === T.AIR || head === T.WATER;
    if (c.hp < c.lastHp) { c.flee = S.t + 8; c.goal = null; } c.lastHp = c.hp; // bitten: dive back into the soil
    const wetDay = S.rain && !S.rain.snow || (S.lastRainEnd && S.t - S.lastRainEnd < DAY * 0.4);
    c.think -= dt;
    if (c.rest > S.t && !(c.flee > S.t)) continue; // worms spend a lot of time lying still
    if (c.think <= 0 || !c.goal) {
      c.think = 6 + R() * 8;
      if (!(c.flee > S.t) && !wetDay && R() < 0.55) { c.rest = S.t + 8 + R() * 20; c.goal = null; continue; }
      const s = surf(c.x);
      if (season() === 3) c.goal = [c.x + Math.round((R() - 0.5) * 8), s + 14 + Math.floor(R() * 10)];
      else if (c.flee > S.t) c.goal = [c.x + Math.round((R() - 0.5) * 4), s + 6 + Math.floor(R() * 4)];
      else if (wetDay && R() < 0.8) c.goal = [c.x + Math.round((R() - 0.5) * 6), s - 1];        // after rain, up to the surface
      else if (S.wormHab && Math.abs(S.wormHab.x - c.x) < 60 && R() < 0.3) c.goal = [S.wormHab.x + Math.round((R() - 0.5) * 30), S.wormHab.y + Math.round((R() - 0.5) * 10)];
      else c.goal = [c.x + Math.round((R() - 0.5) * 16), s + (season() === 3 ? 14 + Math.floor(R() * 10) : 2 + Math.floor(R() * 12))]; // below the frost in winter
    }
    // slide one tile at a time toward the goal through soil (or across the open when exposed)
    const sp = c.def.spd * (c.flee > S.t ? 2.2 : 1) * (winter() ? 0.3 : 1);
    c.mv = (c.mv || 0) + dt * sp;
    if (c.mv >= 1) {
      c.mv = 0;
      const [gx, gy] = c.goal, opts = [];
      for (const [dx, dy] of N8) { const nx = c.x + dx, ny = c.y + dy; if (!wormOK(nx, ny)) continue; if (getT(nx, ny) === T.AIR && !(gy <= surf(nx) - 1 || c.exposed) ) continue; if (getT(nx, ny) === T.AIR && !SOLID[getT(nx, ny + 1)]) continue; opts.push([nx, ny, Math.hypot(gx - nx, gy - ny) + R() * 0.8 + ((c.ldx !== undefined && (dx !== c.ldx || dy !== c.ldy)) ? 0.9 : 0)]); }
      if (opts.length) { for (const o of opts) o[2] += R() * 1.6; opts.sort((a, b) => a[2] - b[2]); const [nx, ny] = opts[0]; // a little randomness: no ruler-straight runs
        if (nx !== c.x) c.dir = Math.sign(nx - c.x);
        c.ldx = nx - c.x; c.ldy = ny - c.y; c.x = nx; c.y = ny;
        if (WORM_SOIL.has(getT(nx, ny))) { (S.wormSoil ||= new Map()).set(K(nx, ny), S.day + 6); if (S.wormSoil.size > 3000) S.wormSoil.delete(S.wormSoil.keys().next().value); }
      }
      if (Math.abs(c.x - c.goal[0]) + Math.abs(c.y - c.goal[1]) <= 1) c.goal = null;
    }
    // smooth body: the head eases toward the tile, the body follows its trail
    c.px += (c.x - c.px) * Math.min(1, dt * 3); c.py += (c.y - c.py) * Math.min(1, dt * 3);
    const hx = c.px + 0.5, hy = c.py + 0.5, last = c.trail[0];
    if (!last || Math.hypot(hx - last[0], hy - last[1]) > 0.12) { c.trail.unshift([hx, hy]); if (c.trail.length > 22) c.trail.length = 22; }
  }
}
// soil a worm passed through recently is loose: diggers work 40% faster there
function wormLoose(x, y) { const d = S.wormSoil && S.wormSoil.get(K(x, y)); return d && d >= S.day ? 1.4 : 1; }
function drawWorm(c, z) {
  if (!c.exposed && !seen(c.x, c.y)) return;
  let tr = c.trail; if (!tr || tr.length < 2) return;
  // smooth the corners (Chaikin, twice) so the body curves instead of bending at right angles
  for (let it = 0; it < 2; it++) { const o = [tr[0]]; for (let i = 0; i < tr.length - 1; i++) { const [ax, ay] = tr[i], [bx, by] = tr[i + 1]; o.push([ax * 0.75 + bx * 0.25, ay * 0.75 + by * 0.25], [ax * 0.25 + bx * 0.75, ay * 0.25 + by * 0.75]); } o.push(tr[tr.length - 1]); tr = o; }
  { const o = []; for (let i = 0; i < tr.length; i += 4) o.push(tr[i]); tr = o; }
  { const amp = (c.rest > S.t ? 0.012 : 0.035), ph = S.t * (c.rest > S.t ? 0.5 : 1.6) + c.id; // earthworms creep by stretching, not snaking, so keep the sway faint // a soft wave traveling along the body
    tr = tr.map(([x, y], i) => { const a = tr[Math.min(tr.length - 1, i + 1)], b = tr[Math.max(0, i - 1)], dx = a[0] - b[0], dy = a[1] - b[1], l = Math.hypot(dx, dy) || 1, s2 = Math.sin(ph - i * 0.9) * amp * Math.sin(Math.PI * i / Math.max(1, tr.length - 1)); return [x - dy / l * s2, y + dx / l * s2]; }); }
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (!c.exposed) ctx.globalAlpha = 0.55; // in the soil: a soft shape, part of the ground
  const w = z * 0.27, n = tr.length, tap = i => { const u = i / (n - 1); return 0.45 + 0.55 * Math.sin(Math.min(1, u * 1.15) * Math.PI) ** 0.6; }; // thick middle, pointed ends
  for (const [col, k] of (c.exposed ? [['#a8505c', 1.12], ['#e08a90', 0.92]] : [['#7e4a4a', 1.12], ['#b07c78', 0.92]])) { ctx.strokeStyle = col;
    for (let i = 0; i < n - 1; i++) { ctx.lineWidth = Math.max(1, w * k * tap(i)); ctx.beginPath(); ctx.moveTo(wsx(tr[i][0]), wsy(tr[i][1])); ctx.lineTo(wsx(tr[i + 1][0]), wsy(tr[i + 1][1])); ctx.stroke(); } }
  // segment rings, a lighter back stripe and the pale saddle (clitellum) near the front
  for (let i = 2; i < n - 1; i += 2) { const [x, y] = tr[i], [x2, y2] = tr[i + 1], ang = Math.atan2(y2 - y, x2 - x) + Math.PI / 2, r = w * 0.48 * tap(i);
    ctx.strokeStyle = i >= 8 && i <= 12 ? '#f4c2b2' : 'rgba(140,50,62,.4)'; ctx.lineWidth = i >= 8 && i <= 12 ? Math.max(1.5, w * 0.35) : 1;
    ctx.beginPath(); ctx.moveTo(wsx(x) + Math.cos(ang) * r, wsy(y) + Math.sin(ang) * r); ctx.lineTo(wsx(x) - Math.cos(ang) * r, wsy(y) - Math.sin(ang) * r); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(255,220,220,.35)'; ctx.lineWidth = Math.max(1, w * 0.18); ctx.beginPath(); ctx.moveTo(wsx(tr[1][0]), wsy(tr[1][1]) - w * 0.2); for (let i = 2; i < n - 2; i++) ctx.lineTo(wsx(tr[i][0]), wsy(tr[i][1]) - w * 0.2 * tap(i)); ctx.stroke();
  ctx.restore();
  if (c.hp < c.maxHp && z > 8) { const x = wsx(c.px + 0.5), hy = wsy(c.py) - z * 0.3; ctx.fillStyle = '#300'; ctx.fillRect(x - z * 0.5, hy, z, 3); ctx.fillStyle = '#ff5b5b'; ctx.fillRect(x - z * 0.5, hy, z * Math.max(0, c.hp) / c.maxHp, 3); barNum(x, hy, c.hp, c.maxHp); }
}
