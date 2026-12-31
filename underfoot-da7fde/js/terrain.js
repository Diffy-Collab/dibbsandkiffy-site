// terrain.js — smooth, grainy terrain textures (replaces blocky tiles)
// Each chunk is drawn at a resolution that matches the zoom. Solid ground is a
// smooth field blended between tile centers, so edges come out round and organic,
// and soil is textured as grains and pebbles rather than squares.
'use strict';
const LEVELS = [6, 8, 12, 16, 24, 32, 48, 64];
let rendered = [], pxBudget = 0;
const TOUCH = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
function wantPX() { const t = cam.z * DPR * 0.9, cap = TOUCH ? (typeof SOILW !== 'undefined' && SOILW.on ? (cam.z > 34 ? 32 : 24) : cam.z > 40 ? 32 : 16) : 48; for (const l of LEVELS) if (l >= t) return Math.min(l, cap); return cap; }

const C_ = {
  dirt: hex('#8b5a34'), clay: hex('#bb6b3e'), sand: hex('#e6c47c'), rock: hex('#9093a0'), bed: hex('#3d3746'),
  wall: hex('#6e4426'), mound: hex('#c47d48'), root: hex('#c09060'), grass: hex('#5cbf45'), grass2: hex('#7fd35a'),
  rwood: hex('#8d6a46'), moss: hex('#6f9a3e'), back: hex('#4a2f1c'), water: hex('#3ea6ea'), peb: [hex('#a87b52'), hex('#6c4527'), hex('#b8906a'), hex('#5b3a21'), hex('#93683f'), hex('#3c3028'), hex('#e6ded0'), hex('#a85c34'), hex('#8c847c'), hex('#be9650'), hex('#7a6a5a'), hex('#c8a47a')],
};
const FIELD_SOLID = SOLID.map((s, t) => (s && t !== T.WOOD) ? 1 : 0);

// texture color of a material at texture coords (16 per tile, so it looks the same at every zoom)
function texColor(m, wx, wy, out) {
  const n = hash(wx, wy, 101);
  let c, k = 1;
  if (m === T.SAND) {
    c = C_.sand; k = 0.93 + n * 0.12;
    if (n > 0.94) c = [255, 240, 200]; else if (n < 0.06) c = [184, 149, 90]; else if (n < 0.075) c = [96, 86, 76]; else if (n > 0.93) c = [230, 236, 240];
    if (hash(Math.floor(wx / 6), Math.floor(wy / 6), 111) > 0.985 && n > 0.5) c = [244, 236, 222]; // a shell fragment
  } else if (m === T.ROCK || m === T.BED) {
    c = m === T.ROCK ? C_.rock : C_.bed;
    k = 0.82 + vn2(wx / 34, wy / 34, 33) * 0.32 + (n - 0.5) * 0.06;
    const cr = vn2(wx / 10, wy / 10, 34);
    if (Math.abs(cr - 0.5) < 0.022) k *= 0.62;
    else if (n > 0.97) k *= 1.25;
    if (m === T.ROCK) {
      // four kinds of rock by region: granite with pink and black flecks, layered blue slate, pale limestone, rusty sandstone
      const rt = vn2(wx / 260, wy / 260, 35) + (vn2(wx / 30, wy / 30, 38) - 0.5) * 0.08, R4 = ROCKS4;
      // blend smoothly between the four rock kinds instead of hard edges
      const w = [1 - sstep(0.26, 0.34, rt), sstep(0.26, 0.34, rt) * (1 - sstep(0.46, 0.54, rt)), sstep(0.46, 0.54, rt) * (1 - sstep(0.68, 0.76, rt)), sstep(0.68, 0.76, rt)];
      let cr0 = 0, cg0 = 0, cb0 = 0; for (let i = 0; i < 4; i++) { cr0 += R4[i][0] * w[i]; cg0 += R4[i][1] * w[i]; cb0 += R4[i][2] * w[i]; }
      c = [cr0, cg0, cb0];
      if (w[0] > 0.5) { if (n > 0.9) c = [196, 160, 150]; else if (n < 0.08) c = [72, 72, 82]; }
      k *= 1 + w[1] * 0.1 * Math.sin(wy * 0.55 + vn2(wx / 60, wy / 30, 37) * 4) + w[3] * 0.08 * Math.sin(wy * 0.3 + wx * 0.05);
      if (w[2] > 0.5 && n > 0.95) c = [150, 140, 120];
      const qv = vn2(wx / 70, wy / 70, 36); if (Math.abs(qv - 0.5) < 0.004 && vn2(wx / 24, wy / 24, 39) > 0.55) { c = [c[0] * 0.4 + 140, c[1] * 0.4 + 138, c[2] * 0.4 + 134]; } // short quartz veins
    }
  } else if (m === T.CLAY) {
    c = C_.clay; k = 0.9 + hash(Math.floor(wy / 3), Math.floor(wx / 22), 102) * 0.14 + (n - 0.5) * 0.06;
    const mo = vn2(wx / 16, wy / 16, 103); if (mo > 0.74) c = [156, 140, 128]; else if (mo < 0.18) c = [170, 82, 46]; // gray and rust mottles
  } else if (m === T.WALL) {
    // packed soil pellets
    const row = Math.floor(wy / 4), ox = (row % 2) * 2, cx = Math.floor((wx + ox) / 4);
    const dx = (wx + ox) - cx * 4 - 1.5, dy = wy - row * 4 - 1.5, d = dx * dx + dy * dy;
    c = C_.wall; k = d < 2.6 ? 1.12 - d * 0.04 + (dy < -0.5 ? 0.1 : 0) : 0.72;
  } else if (m === T.MOUND) {
    c = C_.mound; k = 0.86 + n * 0.24;
  } else if (m === T.RWOOD) {
    // soft rotting wood: long grain, darker punky patches and pale fungus threads
    c = C_.rwood; const grain = Math.sin(wy * 0.9 + vn2(wx / 40, wy / 6, 61) * 6);
    k = 0.86 + grain * 0.07 + (n - 0.5) * 0.1;
    const fur = Math.abs(((wy + vn2(wx / 50, wy / 9, 64) * 10) % 9) - 4.5) < 0.6; if (fur) k *= 0.78; // bark furrows along the log
    const rot = vn2(wx / 12, wy / 9, 62); if (rot > 0.8) k *= 0.84; else if (rot < 0.14 && n > 0.8) { out[0] = 226; out[1] = 214; out[2] = 188; return; }
  } else {
    c = C_.dirt; k = 0.86 + n * 0.22;
    if (m === T.ROOT) {
      const lx = ((wx % 16) + 16) % 16;
      if (Math.abs(lx - 8 - Math.sin(wy * 0.22) * 3) < 1.7) { c = C_.root; k = 0.9 + n * 0.15; out[0] = c[0] * k; out[1] = c[1] * k; out[2] = c[2] * k; return; }
    }
    // pebbles and grains
    const cx = Math.floor(wx / 5), cy = Math.floor(wy / 5), h = hash(cx, cy, 103);
    if (h < 0.24) {
      const ox = cx * 5 + 1 + hash(cx, cy, 104) * 3, oy = cy * 5 + 1 + hash(cx, cy, 105) * 3, r = 0.9 + hash(cx, cy, 106) * 1.3;
      const dx = wx - ox, dy = wy - oy;
      const a = hash(cx, cy, 108) * 3, ux = dx * Math.cos(a) + dy * Math.sin(a), uy = -dx * Math.sin(a) + dy * Math.cos(a), ry = r * (0.5 + hash(cx, cy, 109) * 0.5);
      if (ux * ux / (r * r) + uy * uy / (ry * ry) < 1) { c = C_.peb[Math.floor(hash(cx, cy, 107) * C_.peb.length)]; k = (uy < -ry * 0.3) ? 1.18 : uy > ry * 0.5 ? 0.85 : 1; }
    } else if (n < 0.05) k = 0.66;
  }
  out[0] = c[0] * k; out[1] = c[1] * k; out[2] = c[2] * k;
}

// ---------- things in the soil: many kinds of root hairs, fossils and stones, so nothing repeats ----------
const BD = [0, 0, 0];
const ROCKS4 = [[144, 147, 160], [104, 110, 128], [184, 178, 162], [168, 122, 92]];
const ROOTC = [[176, 132, 88], [150, 108, 70], [196, 160, 118], [128, 90, 60], [210, 186, 150], [164, 120, 92], [186, 146, 104]];
const FOSC = [[214, 198, 170], [200, 190, 175], [226, 214, 190], [190, 172, 140], [208, 200, 186]];
const STONEC = [[150, 144, 136], [70, 66, 72], [226, 222, 214], [168, 78, 58], [190, 150, 80], [118, 132, 112], [120, 100, 128], [182, 170, 156]];
function buriedDetail(X, Y, dd, Sd, out) {
  // roots: 8 styles (straight, bent, wavy, curly, forked, hairy, wandering, tapering), 7 colors, all sizes and angles
  const c4x = Math.floor(X / 4), c4y = Math.floor(Y / 4), hr = hash(c4x, c4y, Sd + 81);
  if (dd < 9 && hr < 0.3 - dd * 0.02) {
    const h1 = hash(c4x, c4y, Sd + 82), h2 = hash(c4x, c4y, Sd + 83), h3 = hash(c4x, c4y, Sd + 84), h4 = hash(c4x, c4y, Sd + 85), h5 = hash(c4x, c4y, Sd + 86), h6 = hash(c4x, c4y, Sd + 87);
    const st = Math.floor(h2 * 8), ox = c4x * 4 + 0.5 + h1 * 3, oy = c4y * 4 + 0.1 + h6 * 0.6, ang = Math.PI / 2 + (h3 - 0.5) * 1.6;
    const len = 1 + h4 * 2.6, th = 0.025 + h5 * 0.055, dx = Math.cos(ang), dy = Math.sin(ang), px = X - ox, py = Y - oy, u = px * dx + py * dy, v = -px * dy + py * dx;
    if (u > -0.05 && u < len + 1 && Math.abs(v) < 1.2) {
      const amp = [0.03, 0.12, 0.28, 0.1, 0.2, 0.06, 0.4, 0.15][st], fr = [1, 1.6, 1.1, 5.2, 2, 1.3, 0.7, 2.4][st];
      const w = Math.sin(u * fr + h6 * 6) * amp * (st === 6 ? u / len : 1) + (st === 1 ? u * u * 0.08 * (h1 - 0.5) * 4 : 0);
      const tp = th * (1 - Math.min(1, u / len) * 0.75);
      let hit = u < len && Math.abs(v - w) < tp;
      if (!hit && (st === 4 || st === 2 || st === 7)) {
        for (let f = 0; f < (st === 4 ? 2 : 1) && !hit; f++) { const u0 = len * (0.3 + hash(c4x, c4y, Sd + 90 + f) * 0.45), w0 = Math.sin(u0 * fr + h6 * 6) * amp, s = f ? -1 : (hash(c4x, c4y, Sd + 92) < 0.5 ? -1 : 1), bl = 0.4 + hash(c4x, c4y, Sd + 93 + f) * 1.1;
          const bx0 = ox + dx * u0 - dy * w0, by0 = oy + dy * u0 + dx * w0, ba = ang + s * (0.6 + hash(c4x, c4y, Sd + 95 + f) * 0.5);
          if (segDist(X, Y, bx0, by0, bx0 + Math.cos(ba) * bl, by0 + Math.sin(ba) * bl) < tp * 0.7) hit = true; }
      }
      if (!hit && st === 5 && u < len) { const m = (u * 5 + h1 * 3) % 1, dv = Math.abs(v - w); if (m < 0.12 && dv > tp && dv < tp + 0.16) hit = true; }
      if (hit) { const c = ROOTC[Math.floor(hash(c4x, c4y, Sd + 97) * ROOTC.length)], k = 0.9 + hash(Math.floor(X * 9), Math.floor(Y * 9), 98) * 0.18; out[0] = c[0] * k; out[1] = c[1] * k; out[2] = c[2] * k; return true; }
    }
  }
  const cx3 = Math.floor(X / 3), cy3 = Math.floor(Y / 3), hc = hash(cx3, cy3, Sd + 71), lx = X - cx3 * 3 - 1.5, ly = Y - cy3 * 3 - 1.5;
  if (dd > 9 && hc > 0.955) { // fossils: 8 kinds at any angle and size
    const kind = Math.floor(hash(cx3, cy3, Sd + 72) * 8), rot = hash(cx3, cy3, Sd + 73) * TAU, sc = 0.7 + hash(cx3, cy3, Sd + 74) * 0.8;
    const ca = Math.cos(rot), sa = Math.sin(rot), fx = (lx * ca + ly * sa) / sc, fy = (-lx * sa + ly * ca) / sc, rr = Math.hypot(fx, fy), an = Math.atan2(fy, fx);
    let k = 0;
    if (kind === 0 && rr < 0.45) k = Math.sin(rr * 30 - an * 2.2) > 0.3 ? 0.78 : 1.05;
    else if (kind === 1 && rr < 0.48 && fy < 0.12 && fy > -0.48) k = Math.sin(an * 16) > 0.5 ? 0.82 : 1.04;
    else if (kind === 2 && fx > -0.45 && fx < 0.45 && Math.abs(fy) < (0.45 - fx) * 0.45) k = Math.sin(fx * 22) > 0.4 ? 0.8 : 1.05;
    else if (kind === 3 && (fx * fx) / 0.12 + (fy * fy) / 0.25 < 1) k = Math.abs(fx) < 0.06 ? 0.85 : Math.sin(fy * 38) > 0.5 ? 0.82 : 1.03;
    else if (kind === 4 && Math.abs(fx) < 0.5 && (Math.abs(fy) < 0.025 || (Math.abs(fy) < 0.3 - Math.abs(fx) * 0.4 && ((fx * 6 + Math.abs(fy) * 3) % 1 + 1) % 1 < 0.16))) k = 0.86;
    else if (kind === 5 && Math.abs(fx) < 0.5 && (Math.abs(fy) < 0.025 || (Math.abs(fy) < 0.2 && ((fx * 9) % 1 + 1) % 1 < 0.14) || (fx > 0.4 && Math.abs(fy) < (0.6 - fx) * 1.1))) k = 0.88;
    else if (kind === 6 && ((Math.abs(fx) < 0.36 && Math.abs(fy) < 0.07) || Math.hypot(Math.abs(fx) - 0.38, Math.abs(fy) - 0.07) < 0.08)) k = 1.04;
    else if (kind === 7 && Math.abs(fy) < 0.09 && Math.abs(fx) < 0.5) k = ((fx * 8) % 1 + 1) % 1 < 0.2 ? 0.8 : 1.02;
    if (k) { const c = FOSC[Math.floor(hash(cx3, cy3, Sd + 75) * FOSC.length)]; out[0] = c[0] * k; out[1] = c[1] * k; out[2] = c[2] * k; return true; }
  } else if (dd > 4 && hc > 0.9 && hc <= 0.955) { // stones: 1–4 per cluster, 8 kinds, any shape
    const n = 1 + Math.floor(hash(cx3, cy3, Sd + 76) * 4);
    for (let i = 0; i < n; i++) {
      const sx = (hash(cx3, cy3, Sd + 100 + i) - 0.5) * 1.6, sy = (hash(cx3, cy3, Sd + 110 + i) - 0.5) * 1.2, rx = 0.12 + hash(cx3, cy3, Sd + 120 + i) * 0.3, ry = rx * (0.5 + hash(cx3, cy3, Sd + 130 + i) * 0.5), a = hash(cx3, cy3, Sd + 140 + i) * 3;
      const ex = lx - sx, ey = ly - sy, ux = ex * Math.cos(a) + ey * Math.sin(a), uy = -ex * Math.sin(a) + ey * Math.cos(a);
      if ((ux * ux) / (rx * rx) + (uy * uy) / (ry * ry) < 1) { const c = STONEC[Math.floor(hash(cx3, cy3, Sd + 150 + i) * STONEC.length)], k = uy < -ry * 0.3 ? 1.15 : uy > ry * 0.5 ? 0.82 : 1; out[0] = c[0] * k; out[1] = c[1] * k; out[2] = c[2] * k; return true; }
    }
  }
  return false;
}

// close up, soil resolves into grains: each little cell holds a rounded crumb lit from the upper left, with darker
// gaps between crumbs (sand is finer, clay smoother and tighter)
function grainK(X, Y, cells, Sd) {
  const gx = X * cells, gy = Y * cells, cx = Math.floor(gx), cy = Math.floor(gy);
  let best = 9, bdx = 0, bdy = 0, br = 0.4, bcx = cx, bcy = cy;
  const sxn = gx - cx < 0.5 ? -1 : 1, syn = gy - cy < 0.5 ? -1 : 1;
  for (let oy = 0; oy <= 1; oy++) for (let ox = 0; ox <= 1; ox++) {
    const nx = cx + ox * sxn, ny = cy + oy * syn, jx = nx + 0.2 + hash(nx, ny, Sd + 311) * 0.6, jy = ny + 0.2 + hash(nx, ny, Sd + 312) * 0.6, r = 0.36 + hash(nx, ny, Sd + 313) * 0.24;
    const dx = gx - jx, dy = gy - jy, d = Math.sqrt(dx * dx + dy * dy) / r;
    if (d < best) { best = d; bdx = dx / r; bdy = dy / r; br = r; bcx = nx; bcy = ny; }
  }
  GR.cx = bcx; GR.cy = bcy;
  GR.k = best < 1 ? 1.04 + (-bdx - bdy) * 0.09 - best * best * 0.08  // a crumb: brighter toward the light, rounding off at its edge
    : 0.8 + Math.min(0.14, (best - 1) * 0.25);                        // the shadowy gap between crumbs
  return GR.k;
}
const GR = { cx: 0, cy: 0, k: 1 };
// A sharper version of a chunk is built a few tile rows at a time, a few milliseconds per frame, into fresh canvases,
// while the current picture stays on screen; it swaps in when finished. Close-up detail costs ~1 µs a pixel, so doing
// it in one go froze the game for seconds when zooming in.
function chunkUpgrade(c, P, budgetMs) {
  const t0 = performance.now(), sz = CH * P;
  if (!c.job || c.job.P !== P) {
    // start from the current picture stretched to the new size (instant), then redraw it sharply tile by tile,
    // the tiles nearest the middle of the screen first
    const cv = document.createElement('canvas'), cvB = document.createElement('canvas'); cv.width = cv.height = cvB.width = cvB.height = sz;
    if (c.cv) { const g1 = cv.getContext('2d'), g2 = cvB.getContext('2d'); g1.imageSmoothingQuality = g2.imageSmoothingQuality = 'high'; g1.drawImage(c.cv, 0, 0, sz, sz); g2.drawImage(c.cvB, 0, 0, sz, sz); pxBudget -= 2 * c.cv.width * c.cv.width; } else rendered.push(c);
    c.cv = cv; c.cvB = cvB; pxBudget += 2 * sz * sz; c.P = P; c.job = { P, done: new Uint8Array(CH * CH), left: CH * CH, scan: 0 };
    if (c.dirty) { c.dirty = false; c.full = false; c.dt = null; }
  }
  const j = c.job, x0 = c.cx * CH, y0 = c.cy * CH, mx = cam.x - x0, my = cam.y - y0, hw = CW / 2 / cam.z + 1, hh = CHh / 2 / cam.z + 1, tgt = { cv: c.cv, cvB: c.cvB };
  const vis = []; for (let ty = Math.max(0, Math.floor(my - hh)); ty <= Math.min(CH - 1, Math.ceil(my + hh)); ty++) for (let tx = Math.max(0, Math.floor(mx - hw)); tx <= Math.min(CH - 1, Math.ceil(mx + hw)); tx++) if (!j.done[ty * CH + tx]) vis.push([tx, ty, (tx - mx) ** 2 + (ty - my) ** 2]);
  vis.sort((a, b) => a[2] - b[2]);
  const one = (tx, ty) => { renderChunk(c, P, [tx, ty, tx, ty], tgt); j.done[ty * CH + tx] = 1; j.left--; };
  for (const [tx, ty] of vis) { if (performance.now() - t0 >= budgetMs) return false; one(tx, ty); }
  while (j.left > 0 && performance.now() - t0 < budgetMs * 0.5) { while (j.done[j.scan]) j.scan++; one(j.scan % CH, Math.floor(j.scan / CH)); } // then the rest, more slowly
  if (j.left <= 0) { c.job = null; c.used = performance.now(); return true; }
  return false;
}
// everything the soil painter needs to know about a chunk, in plain arrays: the painting itself (soilPixels) touches nothing else,
// so it can also run on the device's other processor cores (soilworker.js)
function soilFields(c) {
  const x0 = c.cx * CH, y0 = c.cy * CH, N = CH + 2, Sd = W.seed;
  // tile data with a 1-tile border
  const sol = new Float32Array(N * N), vis = new Float32Array(N * N), mat = new Uint8Array(N * N), rm = new Array(N * N), rmv = new Float32Array(N * N), wt = new Float32Array(N * N); let anyWet = false, anyDye = false; const DY = S && S.x50 && S.x50.dye, dy = DY ? new Uint16Array(N * N) : null;
  const f = W.fog.get(ckey(c.cx, c.cy));
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = x0 + i - 1, y = y0 + j - 1, inside = i > 0 && j > 0 && i <= CH && j <= CH;
    const t = inside ? c.t[(j - 1) * CH + (i - 1)] : getT(x, y), q = j * N + i;
    sol[q] = (t === T.MOUND && y < surf(x)) ? 0 : FIELD_SOLID[t]; mat[q] = t;
    vis[q] = (y < Math.max(surf(x - 1), surf(x), surf(x + 1)) + 2 || (inside ? (f && f[(j - 1) * CH + i - 1]) : seen(x, y))) ? 1 : 0;
    rm[q] = S ? S.rooms.get(K(x, y)) : undefined; rmv[q] = rm[q] ? 1 : 0; if (dy) { const v = DY[K(x, y)]; if (v) { dy[q] = v; anyDye = true; } }
    if (S && S.wet) { const w = S.wet.get(K(x, y)); if (w) { wt[q] = Math.round(w * WETQ) / WETQ; anyWet = true; } }
  }
  const RS = rootShapesIn(x0 - 1, y0 - 1, x0 + CH + 1, y0 + CH + 1), anyRoot = RS.c.length + RS.l.length > 0;
  const sIx = new Float32Array(CH + 2); for (let i = 0; i < CH + 2; i++) sIx[i] = groundLine(x0 + i - 1); // the ground as it is now, so no stripe is left where it used to be, and hollows under it look like tunnels
  const hIx = new Float32Array(CH + 2); for (let i = 0; i < CH + 2; i++) { const x = x0 + i - 1; hIx[i] = 1e9; for (let y = sIx[i] + 1; y < surf(x); y++) if (!SOLID[getT(x, y)]) { hIx[i] = y; break; } } // where a covered hollow starts: no grass on its floor
  const bt = typeof soilTint === 'function' ? soilTint(x0 - 1, N) : new Float32Array(N * 4).fill(1); // each land's own soil: red, green and blue strength, and how strongly it is layered (places.js)
  return { bt, x0, y0, N, Sd, sol, vis, mat, rm, rmv, wt, dy, anyWet, anyDye, RS: { c: RS.c.map(o => ({ x: o.x, y: o.y, r: o.r, sd: o.sd })), l: RS.l.map(o => ({ x0: o.x0, y0: o.y0, x1: o.x1, y1: o.y1, th: o.th })) }, anyRoot, sIx, hIx };
}
function soilPixels(F, P, px0, py0, px1, py1, d, dB) {
  const { x0, y0, N, Sd, sol, vis, mat, rm, rmv, wt, dy, anyWet, anyDye, RS, anyRoot, sIx, hIx, bt } = F, rw = px1 - px0;
  const col = [0, 0, 0], col2 = [0, 0, 0];
  const bil = (a, i0, j0, tx, ty) => { const q = j0 * N + i0; return (a[q] * (1 - tx) + a[q + 1] * tx) * (1 - ty) + (a[q + N] * (1 - tx) + a[q + N + 1] * tx) * ty; };
  for (let py = py0; py < py1; py++) {
    const Y = y0 + (py + 0.5) / P, fy = Y - y0 + 0.5, j0 = Math.floor(fy), ty = fy - j0, wy = Math.floor(Y * 16);
    for (let px = px0; px < px1; px++) {
      const X = x0 + (px + 0.5) / P, fx = X - x0 + 0.5, i0 = Math.floor(fx), tx = fx - i0, wx = Math.floor(X * 16);
      let base = bil(sol, i0, j0, tx, ty);
      let per = 0;
      if (base > 0.08 && base < 0.92) per = (vn2(X * 1.4, Y * 1.4, Sd + 21) - 0.5) * 0.36 + (P >= 32 ? (vn2(X * 9, Y * 9, Sd + 22) - 0.5) * 0.16 : (hash(wx, wy, Sd + 5) - 0.5) * 0.1); // close up, a crumbly edge instead of square steps
      const field = base + per;
      // smooth surface line for the back wall
      const sx = X - x0 + 0.5, si = Math.floor(sx), st = sx - si, sl = sIx[si] * (1 - st) + sIx[si + 1] * st;
      const own = sIx[Math.floor(X - x0) + 1], under = Y >= Math.max(sl, own) + 0.2, depth = Math.max(0, Y - sl), shade = 1 - Math.min(0.4, depth / 260);
      let r = 0, gg = 0, b = 0, a = 255; const vv = bil(vis, i0, j0, tx, ty), dark = vv <= 0.1 && (under || field > 0.5); // unexplored: only the dark soil below will show, so nothing else is worked out
      if (dark) { /* nothing */ } else if (field > 0.5) {
        // pick a material among the solid corners, dithered so borders blend like loose grains
        const w0 = (1 - tx) * (1 - ty) * sol[j0 * N + i0], w1 = tx * (1 - ty) * sol[j0 * N + i0 + 1], w2 = (1 - tx) * ty * sol[(j0 + 1) * N + i0], w3 = tx * ty * sol[(j0 + 1) * N + i0 + 1];
        let q = -1; if (P >= 12) { const jx = X - x0 + 1 + (vn2(X * 1.7, Y * 1.7, Sd + 77) - 0.5) * 1.5 + (vn2(X * 5.3, Y * 5.3, Sd + 78) - 0.5) * 0.5 + (hash(wx, wy, 77) - 0.5) * 0.12, jy = Y - y0 + 1 + (vn2(X * 1.7, Y * 1.7, Sd + 79) - 0.5) * 1.5 + (vn2(X * 5.3, Y * 5.3, Sd + 80) - 0.5) * 0.5 + (hash(wy, wx, 77) - 0.5) * 0.12, qi = Math.floor(jx), qj = Math.floor(jy); if (qi >= 0 && qj >= 0 && qi < N && qj < N && sol[qj * N + qi]) q = qj * N + qi; } // look the soil type up at a wandering spot, so borders run in lumps and tongues instead of squares
        if (q < 0) { let rr = hash(wx, wy, 77) * (w0 + w1 + w2 + w3); if ((rr -= w0) < 0) q = j0 * N + i0; else if ((rr -= w1) < 0) q = j0 * N + i0 + 1; else if ((rr -= w2) < 0) q = (j0 + 1) * N + i0; else q = (j0 + 1) * N + i0 + 1; }
        let m = mat[q]; if (m === T.GRASS) m = T.DIRT;
        if (m === T.TROOT) m = T.DIRT;
        const grainy = P >= 32 && (m === T.DIRT || m === T.CLAY || m === T.SAND || m === T.MOUND || m === T.ROOT || m === T.ROCK || m === T.BED), gc = m === T.SAND ? 22 : m === T.CLAY ? 12 : m === T.ROCK || m === T.BED ? 9 : 16;
        if (grainy) { grainK(X, Y, gc, Sd); texColor(m, Math.floor(GR.cx * 16 / gc), Math.floor(GR.cy * 16 / gc), col); } else texColor(m, wx, wy, col); // close up, each grain gets one color
        r = col[0]; gg = col[1]; b = col[2];
        if (grainy && (m === T.ROCK || m === T.BED)) { const kk = 0.5 + GR.k * 0.5; r *= kk; gg *= kk; b *= kk; } // rock: tight crystals
        // relief: soft clods and crumbs lit from the upper left, so soil reads as a lumpy surface, not flat paint
        if (P >= 12 && (m === T.DIRT || m === T.CLAY || m === T.SAND || m === T.MOUND || m === T.ROOT || m === T.WALL)) {
          const h1 = vn2(X * 2.4, Y * 2.4, Sd + 301), h2 = vn2(X * 2.4 + 0.1, Y * 2.4 + 0.05, Sd + 301); let lit = 1 + (h1 - h2) * 2.4;
          if (P >= 24) { const h3 = vn2(X * 7, Y * 7, Sd + 302), h4 = vn2(X * 7 + 0.07, Y * 7 + 0.07, Sd + 302); lit += (h3 - h4) * 1.8; }
          if (grainy) lit *= GR.k;
          r *= lit; gg *= lit; b *= lit;
        }
        if (P >= 12 && (m === T.ROCK || m === T.BED)) { // rock: broad lit facets, dark cracks with a pale lip, and the odd glinting crystal
          const f1 = vn2(X * 1.1, Y * 1.1, Sd + 331), f2 = vn2(X * 1.1 + 0.12, Y * 1.1 + 0.08, Sd + 331); let lit = 1 + (f1 - f2) * 3.4;
          const wq = (vn2(X * 0.7, Y * 0.7, Sd + 336) - 0.5) * 2.2, cr = Math.abs(vn2(X * 0.42 + wq, Y * 0.75 - wq * 0.6, Sd + 333) - 0.5) + (vn2(X * 0.33, Y * 0.33, Sd + 337) < 0.5 ? 1 : 0), cr2 = Math.abs(vn2(X * 1.5 - wq, Y * 2.6, Sd + 335) - 0.5) + (vn2(X * 0.6, Y * 0.6, Sd + 338) < 0.62 ? 1 : 0); lit *= 1 + (vn2(X * 0.3, Y * 0.95 + wq, Sd + 339) - vn2(X * 0.3 + 0.1, Y * 0.95 + wq + 0.16, Sd + 339)) * 2.2; // cracks wander and stop, over long uneven ledges
          if (cr < 0.016 || cr2 < 0.01) lit *= 0.5; else if (cr < 0.03) lit *= 1.14;
          if (P >= 24 && hash(Math.floor(X * 20), Math.floor(Y * 20), 334) > 0.988) lit *= 1.55;
          r *= lit; gg *= lit; b *= lit;
        }
        if (under && (m === T.DIRT || m === T.ROOT)) {
          // soil layers: dark topsoil, brown, then ocher, then gray-brown far down; wavy, not ruler-straight
          const dd = depth + (vn1(X * 0.07, Sd + 44) - 0.5) * 6;
          const hum = Math.max(0, 1 - dd / 3.8) * 0.55, och = sstep(13, 32, dd) * 0.42, gry = sstep(48, 85, dd) * 0.5;
          if (hum) { r += (70 - r) * hum; gg += (42 - gg) * hum; b += (24 - b) * hum; }
          if (och) { r += (158 - r) * och; gg += (104 - gg) * och; b += (60 - b) * och; }
          if (gry) { r += (112 - r) * gry; gg += (98 - gg) * gry; b += (90 - b) * gry; }
          const band = 1 + 0.045 * Math.sin(dd * 0.85 + vn1(X * 0.05, Sd + 45) * 5); r *= band; gg *= band; b *= band;
          { const q4 = (Math.floor(X - x0) + 1) * 4, st4 = bt[q4 + 3], w4 = st4 ? 1 + st4 * (Math.sin(dd * 2.1 + vn1(X * 0.09, Sd + 47) * 5) * 0.5 + (vn2(X * 0.12, Y * 0.9, Sd + 48) - 0.5)) : 1; r *= bt[q4] * w4; gg *= bt[q4 + 1] * w4; b *= bt[q4 + 2] * w4; }
          if (buriedDetail(X, Y, dd, Sd, BD)) { r = BD[0]; gg = BD[1]; b = BD[2]; }
        }
        if (anyRoot && under) { // tree roots: cut ends show bark and growth rings, side roots show long bark
          let hit = false;
          const rot = mat[q] === T.RWOOD;
          for (const rc of RS.c) {
            const dx = X - rc.x, dy = Y - rc.y, dd = Math.sqrt(dx * dx + dy * dy); if (dd > rc.r + 0.5) continue;
            // an irregular outline, a bark rim of varying thickness, pale wood with faint rings around an off-center heart
            const an = Math.atan2(dy, dx), sd = rc.sd || 0.5, edge = rc.r * (1 + 0.07 * Math.sin(an * 3 + sd * 20) + 0.04 * Math.sin(an * 7 + sd * 41));
            if (dd < edge) {
              hit = true; const n = hash(wx, wy, 61), bark = 0.22 + 0.12 * (0.5 + 0.5 * Math.sin(an * 5 + sd * 13)) + rc.r * 0.04;
              if (rot) { const k = (0.55 + n * 0.3) * (vn2(wx / 6, wy / 6, 64) > 0.55 ? 0.75 : 1); r = 120 * k; gg = 88 * k; b = 58 * k; } // rotting: dark, crumbly
              else if (dd > edge - bark) { const k = (0.62 + n * 0.28) * (hash(Math.floor(wx / 3), Math.floor(an * 9), 65) > 0.7 ? 1.25 : 1); r = 88 * k; gg = 58 * k; b = 36 * k; }
              else {
                const hx = rc.x + Math.cos(sd * 6.28) * rc.r * 0.18, hy = rc.y + Math.sin(sd * 6.28) * rc.r * 0.18, hd = Math.hypot(X - hx, Y - hy);
                const ring = Math.sin(hd * 9 + Math.sin(an * 4 + sd * 9) * 0.6), sap = 1 - Math.min(1, (edge - bark - dd) / 0.35) * 0.12;
                const k = (1 + ring * 0.035) * (0.95 + n * 0.07) * (1.04 - dd / edge * 0.16) * sap;
                { const rt = Math.floor(sd * 997) % 5, RT = rt === 0 ? [1, 1, 1] : rt === 1 ? [0.95, 0.78, 0.66] : rt === 2 ? [0.82, 0.74, 0.7] : rt === 3 ? [1.06, 1.08, 1.14] : [0.98, 0.9, 0.62]; r = 214 * k * RT[0]; gg = 172 * k * RT[1]; b = 118 * k * RT[2]; }
                if (hd < 0.12 + rc.r * 0.03) { r = 150; gg = 104; b = 62; }
              }
              break;
            } else if (dy > 0 && dd < edge + 0.25) { const k = 0.86 + (dd - edge) / 0.25 * 0.14; r *= k; gg *= k; b *= k; } // a soft shadow under the root only
          }
          if (!hit) for (const l of RS.l) {
            const dd = segDist(X, Y, l.x0, l.y0, l.x1, l.y1);
            if (dd < l.th) { const n = hash(Math.floor(wx / 6), wy, 62), k = (0.75 + n * 0.3) * (1 - dd / l.th * 0.25); r = 112 * k; gg = 74 * k; b = 44 * k; if (dd > l.th - 0.15) { r *= 0.7; gg *= 0.7; b *= 0.7; } break; }
          }
        }
        let wv = 0; if (anyWet) { wv = bil(wt, i0, j0, tx, ty); if (wv > 0.01) { const kk = 1 - 0.36 * wv; r *= kk; gg *= kk; b *= kk + 0.05 * wv; } }
        // edge lighting: is there open space a little above / below?
        const fyU = Y - 0.22 - y0 + 0.5, jU = Math.floor(fyU), aboveF = bil(sol, i0, jU, tx, fyU - jU) + per;
        if (aboveF < 0.5) {
          if ((!under || Y - 0.22 < sl + 0.2) && Y < hIx[Math.floor(X - x0) + 1]) { // open sky above: grass or a sandy top
            if (mat[q] === T.RWOOD) { const mc = C_.moss, mk = 0.85 + hash(wx, wy, 63) * 0.3; r = mc[0] * mk; gg = mc[1] * mk; b = mc[2] * mk; }
            else if (mat[q] === T.GRASS || mat[q] === T.DIRT || mat[q] === T.ROOT) { const gc = (P >= 32 ? vn2(X * 26, Y * 5, Sd + 321) > 0.5 : hash(wx, wy, 9) > 0.5) ? C_.grass : C_.grass2, gk = (1 - 0.22 * wv) * (P >= 32 ? 0.86 + vn2(X * 40, Y * 8, Sd + 322) * 0.26 : 1); r = gc[0] * gk; gg = gc[1] * gk; b = gc[2] * gk; } // close up: a turf of short vertical blades, not square pixels
            else { r *= 1.12; gg *= 1.12; b *= 1.12; }
          } else { r *= 1.1; gg *= 1.1; b *= 1.1; }
        } else if (field < 0.6) { r *= 0.8; gg *= 0.8; b *= 0.8; }
        if (under && aboveF >= 0.5) { const fyD = Y + 0.24 - y0 + 0.5, jD = Math.floor(fyD), belowF = bil(sol, i0, jD, tx, fyD - jD) + per; if (belowF < 0.5) { r *= 0.74; gg *= 0.72; b *= 0.72; } } // the underside of a ceiling is in shadow
        if (under) { r *= shade; gg *= shade; b *= shade; }
      } else if (under) {
        // tunnel back wall: darker soil, shadowed near the walls
        const fineW = P >= 32; if (fineW) grainK(X, Y, 10, Sd + 9);
        const n = fineW ? hash(GR.cx, GR.cy, 11) : hash(wx, wy, 11), occ = 1 - Math.min(1, Math.max(0, base)) * 0.55;
        let k = (0.78 + n * 0.22) * occ * shade * (fineW ? 0.72 + GR.k * 0.32 : 1) * (1 + (vn2(X * 2.4, Y * 2.4, Sd + 305) - vn2(X * 2.4 + 0.1, Y * 2.4 + 0.05, Sd + 305)) * 2); // packed crumbs, gently lumpy
        const fyF = Y + 0.35 - y0 + 0.5, jF = Math.floor(fyF), floorS = bil(sol, i0, jF, tx, fyF - jF), fyC = Y - 0.35 - y0 + 0.5, jC = Math.floor(fyC), ceilS = bil(sol, i0, jC, tx, fyC - jC);
        if (floorS > 0.5 && ceilS < 0.5) k *= 1.16; else if (ceilS > 0.5 && floorS < 0.5) k *= 0.82;
        const pc = fineW ? hash(GR.cx, GR.cy, 15) : hash(Math.floor(wx / 3), Math.floor(wy / 3), 15); if (pc > 0.9) k *= 1.18; else if (pc < 0.05) k *= 0.78; // pellets pressed into the walls
        { const q4 = (Math.floor(X - x0) + 1) * 4; r = C_.back[0] * k * bt[q4]; gg = C_.back[1] * k * bt[q4 + 1]; b = C_.back[2] * k * bt[q4 + 2]; }
        const rv = bil(rmv, i0, j0, tx, ty);
        if (rv > 0.05) {
          const q0 = j0 * N + i0, ro = rm[(fy | 0) * N + (fx | 0)] || rm[q0] || rm[q0 + 1] || rm[q0 + N] || rm[q0 + N + 1];
          if (ro) { const rc = ROOMRGB[ro], k2 = 0.2 * sstep(0.2, 0.75, rv); r = r * (1 - k2) + rc[0] * k2 * occ; gg = gg * (1 - k2) + rc[1] * k2 * occ; b = b * (1 - k2) + rc[2] * k2 * occ;
            const pm0 = roomPat(ro, X, Y, Sd), pm = [1 + (pm0[0] - 1) * 0.8, pm0[1] * 0.8, pm0[2] * 0.8, pm0[3] * 0.8], ke = sstep(0.2, 0.75, rv); r = r * (1 + (pm[0] - 1) * ke) + pm[1] * ke; gg = gg * (1 + (pm[0] - 1) * ke) + pm[2] * ke; b = b * (1 + (pm[0] - 1) * ke) + pm[3] * ke; } // each kind of room has its own lining
        }
      } else a = 0;
      if (anyDye && a && under && !dark) { const ex = X + (vn2(X * 3, Y * 3, Sd + 401) - 0.5) * 0.34, ey = Y + (vn2(X * 3, Y * 3, Sd + 402) - 0.5) * 0.34, v = dy[clamp(Math.floor(ey) - y0 + 1, 0, N - 1) * N + clamp(Math.floor(ex) - x0 + 1, 0, N - 1)]; if (v) { col2[0] = r; col2[1] = gg; col2[2] = b; dyePix(v, X, Y, col2, field > 0.5, hash(wx, wy, 403)); r = col2[0]; gg = col2[1]; b = col2[2]; } } // dyes.js
      let front = field > 0.5;
      // fog of war: soft, dark soil
      if (vv < 1 && (a || field > 0.5) && (under || field > 0.5)) {
        const k = vv <= 0 ? 0 : sstep(0.12, 0.88, vv + (hash(wx, wy, 13) - 0.5) * 0.16 + (vn2(X * 1.3, Y * 1.3, Sd + 351) + vn2(X * 0.5, Y * 0.5, Sd + 352) - 1) * 2.6 * vv * (1 - vv)); // the edge of what's known wanders, it doesn't follow the squares
        if (P >= 32) grainK(X, Y, 14, Sd + 7);
        const n = P >= 32 ? hash(GR.cx, GR.cy, 14) : hash(wx, wy, 14), dk = (P >= 32 ? 0.62 + GR.k * 0.4 : 1) * (0.28 + n * 0.08) * (1 + 0.06 * Math.sin(depth * 0.7 + vn1(X * 0.05, Sd + 46) * 4))
          * (1 + (vn2(X * 2.4, Y * 2.4, Sd + 301) - vn2(X * 2.4 + 0.1, Y * 2.4 + 0.1, Sd + 301)) * 2.6) * (P >= 24 ? 1 + (vn2(X * 6, Y * 6, Sd + 304) - 0.5) * 0.16 : 1); // the tunnel's back wall is lumpy too
        // what lies in the dark: faint layers of soil, buried stones catching a little light, and cooler earth further down
        let q = dk * (0.86 + 0.42 * vn2(X * 0.045, Y * 0.42 + vn1(X * 0.06, Sd + 353) * 3, Sd + 354)); { const cw = 5.5, ch = 4.2, ci = Math.floor(X / cw + (Math.floor(Y / ch) & 1) * 0.5), cj = Math.floor(Y / ch), hs = hash(ci, cj, Sd + 355); if (hs > 0.42) { const rr = 0.35 + (hs - 0.42) * 2, ox = (ci + 0.5 - (cj & 1) * 0.5) * cw + (hash(ci, cj, Sd + 356) - 0.5) * (cw - 2 * rr - 0.6), oy = (cj + 0.5) * ch + (hash(ci, cj, Sd + 357) - 0.5) * (ch - 2 * rr - 0.4), dx = (X - ox) / rr, dy2 = (Y - oy) / (rr * 0.72), dd = dx * dx + dy2 * dy2 + (vn2(X * 1.7, Y * 1.7, Sd + 358) - 0.5) * 0.7; if (dd < 1.25) q *= dd < 1 ? 1.08 + (-dx * 0.32 - dy2 * 0.5) * dd : 0.72; } }
        const cool = sstep(30, 120, depth) * 0.5;
        r = C_.dirt[0] * q * (1 - cool * 0.35) * (1 - k) + (a ? r : 0) * k; gg = C_.dirt[1] * q * (1 - k) + (a ? gg : 0) * k; b = C_.dirt[2] * q * (1 + cool) * (1 - k) + (a ? b : 0) * k; a = 255;
        if (k < 0.98) front = true;
      }
      const pv = (a << 24) | (clamp(b | 0, 0, 255) << 16) | (clamp(gg | 0, 0, 255) << 8) | clamp(r | 0, 0, 255), pi = (py - py0) * rw + (px - px0);
      if (front) { d[pi] = pv; dB[pi] = 0; } else { dB[pi] = pv; d[pi] = 0; }
    }
  }
}
function renderChunk(c, P, rect, tgt) {
  P = P || wantPX();
  const sz = CH * P;
  if (!tgt && rect && (!c.cv || c.cv.width !== sz)) rect = null;
  if (!tgt) {
  if (!c.cv || c.cv.width !== sz) { if (!c.cv) rendered.push(c); else pxBudget -= 2 * c.cv.width * c.cv.width; c.cv = document.createElement('canvas'); c.cv.width = c.cv.height = sz; c.cvB = document.createElement('canvas'); c.cvB.width = c.cvB.height = sz; pxBudget += 2 * sz * sz; }
  c.P = P;
  }
  const g = (tgt ? tgt.cv : c.cv).getContext('2d');
  const px0 = rect ? rect[0] * P : 0, py0 = rect ? rect[1] * P : 0, px1 = rect ? (rect[2] + 1) * P : sz, py1 = rect ? (rect[3] + 1) * P : sz, rw = px1 - px0;
  const img = g.createImageData(rw, py1 - py0), d = new Uint32Array(img.data.buffer);
  const gB = (tgt ? tgt.cvB : c.cvB).getContext('2d'), imgB = gB.createImageData(rw, py1 - py0), dB = new Uint32Array(imgB.data.buffer);
  soilPixels(soilFields(c), P, px0, py0, px1, py1, d, dB);
  g.putImageData(img, px0, py0); gB.putImageData(imgB, px0, py0);
  if (tgt) return;
  c.dirty = false; c.full = false; c.dt = null; c.used = performance.now();
  // keep texture memory in check
  while (pxBudget > (TOUCH ? 14e6 : P >= 32 ? 48e6 : 26e6) && rendered.length > (P >= 32 ? 4 : 12)) {
    rendered.sort((a, b) => a.used - b.used);
    const o = rendered.shift(); if (o.cv) { pxBudget -= 2 * o.cv.width * o.cv.width; o.cv = null; o.cvB = null; }
  }
}

// ---------- dig crumbs ----------
function emitCrumbs(x, y, n, col) {
  if (!S || S.demo && R() < 0.5) return;
  for (let i = 0; i < n; i++) S.parts.push({ x: x + 0.5 + (R() - 0.5) * 0.6, y: y + 0.5 + (R() - 0.5) * 0.6, vx: (R() - 0.5) * 3, vy: -R() * 3 - 0.5, t: 0.6 + R() * 0.5, c: col || pick(['#8b5a34', '#a87b52', '#6c4527', '#b8906a']), r: 0.05 + R() * 0.07 });
  if (S.parts.length > 400) S.parts.splice(0, S.parts.length - 400);
}
function stepParts(dt) {
  for (const p of S.parts) {
    p.vy += 9 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.t -= dt;
    if (solid(Math.floor(p.x), Math.floor(p.y))) { p.vy *= -0.25; p.vx *= 0.5; p.y -= 0.05; }
  }
  S.parts = S.parts.filter(p => p.t > 0);
}
function drawParts() {
  const z = cam.z;
  for (let i = 0; i < S.parts.length; i++) { const p = S.parts[i]; ctx.globalAlpha = Math.min(1, p.t * 2);
    const r = Math.max(1, p.r * z), x = wsx(p.x), y = wsy(p.y);
    if (r < 1.6) { ctx.fillStyle = p.c; ctx.fillRect(x - r, y - r, r * 2, r * 2); continue; }
    ctx.save(); ctx.translate(x, y); ctx.rotate((p.rot = (p.rot || hash(i, 3, 7) * 6) + p.vx * 0.02)); soilClump(0, 0, r, i * 13 + 7, p.c); ctx.restore(); }
  ctx.globalAlpha = 1;
}

// ---------- room linings: a material per room, so no room reads as one flat color ----------
const fr = v => v - Math.floor(v);
function roomPat(ro, X, Y, Sd) { // returns [brightness, add r, add g, add b]
  switch (ro) {
    case 'nursery': case 'eggs': { const w = Math.sin(X * 9 + Y * 4) * Math.sin(X * 4 - Y * 9), th = fr(X * 2.6 + Y * 1.3) < 0.05 || fr(X * 2.6 - Y * 1.3 + 0.5) < 0.05; return [1 + w * 0.08 + (th ? 0.16 : 0), th ? 10 : 0, th ? 8 : 0, th ? 8 : 0]; } // woven silk
    case 'pupae': { const s = fr(X * 3.2 + Math.sin(Y * 1.7) * 0.25) < 0.07; return [s ? 1.2 : 0.96 + vn2(X * 8, Y * 8, Sd + 501) * 0.08, s ? 12 : 0, s ? 10 : 0, s ? 8 : 0]; } // hanging silk strands
    case 'rest': { const n = vn2(X * 1.5, Y * 1.5, Sd + 502); return [0.95 + n * 0.1, 0, 0, 0]; } // a soft, quiet hollow
    case 'barracks': { const n = vn2(X * 1.4, Y * 1.4, Sd + 503); return [0.94 + n * 0.1, 4, 0, 0]; } // packed, trampled clay
    case 'queen': { const n = vn2(X * 1.6, Y * 1.6, Sd + 505), ring = Math.abs(Math.sin(n * 18)) < 0.12; return [ring ? 1.14 : 0.96 + n * 0.1, ring ? 10 : 0, 0, ring ? 8 : 0]; } // polished, swirled walls
    case 'court': { const n = vn2(X * 1.6, Y * 1.6, Sd + 506), ring = Math.abs(Math.sin(n * 14)) < 0.1; return [ring ? 1.1 : 0.98 + n * 0.06, ring ? 12 : 0, ring ? 8 : 0, 0]; } // polished, gold-veined walls
    case 'winterhall': { const n = vn2(X * 1.2, Y * 1.2, Sd + 507); return [1.05 + n * 0.1, 6 + n * 8, 14 + n * 10, 26 + n * 14]; } // a cold, pale sheen
    case 'granary': { const a = fr((X - Y) * 2.4) < 0.18, b2 = fr((X + Y) * 2.4) < 0.18; return [a ? 1.12 : b2 ? 0.9 : 1, a ? 10 : 0, a ? 6 : 0, 0]; } // woven straw
    case 'store': { const s = fr(Y * 2.2 + vn2(X * 0.6, Y * 0.6, Sd + 509) * 0.5) < 0.08; return [s ? 0.8 : 0.97 + vn2(X * 6, Y * 3, Sd + 510) * 0.08, 0, 0, 0]; } // layered earth shelves
    case 'honey': { const gl = 0.5 + 0.5 * Math.sin(Y * 5 + vn2(X * 2, Y * 2, Sd + 511) * 4); return [0.95 + gl * 0.14, gl * 16, gl * 8, 0]; } // amber glaze
    case 'sun': { const be = Math.max(0, Math.sin(X * 1.2 - Y * 0.8)); return [1 + be * 0.14, be * 18, be * 10, 0]; } // warm light bands
    case 'barn': { const f2 = hash(Math.floor(X * 7), Math.floor(Y * 3), 512) > 0.8; return [f2 ? 1.12 : 0.96, 0, f2 ? 8 : 0, 0]; } // grassy fibers
    case 'glow': { const n = vn2(X * 1.3, Y * 1.3, Sd + 513); return [0.85 + n * 0.12, 0, 6 + n * 10, 6 + n * 8]; } // dim and damp; the glow comes from the mushrooms
    case 'garden': { const n = vn2(X * 1.4, Y * 1.4, Sd + 514); return [0.95 + n * 0.1, 4, 4, 2]; } // humid and pale
    case 'midden': case 'spoil': { const n = vn2(X * 4, Y * 4, Sd + 515); return [0.86 + n * 0.22, 0, 0, 0]; } // grimy, blotchy
    default: return [1, 0, 0, 0];
  }
}
// ---------- trees (drawn as art; their tiles still exist for climbing) ----------
// giant trees, each drawn once into a cached picture at a resolution that suits the zoom
// a tree's leaf colors right now (dark, mid, light, highlight): the crown and everything made of its leaves share these
// a strip where the bark has fallen off: pale wood with its grain showing, a torn edge and beetle tunnels
function barePatch(g, x, y, w, h, sd, rnd) {
  const n = 11, L = [], Rr = []; for (let i = 0; i <= n; i++) { const v = i / n * 2 - 1, k = Math.pow(1 - Math.pow(Math.abs(v), 2.6), 0.6), lean = Math.sin(sd + v * 1.6) * w * 0.25; L.push([x - w * k * (0.72 + rnd(sd + i) * 0.4) + lean, y + v * h]); Rr.push([x + w * k * (0.72 + rnd(sd + 20 + i) * 0.4) + lean, y + v * h]); }
  const pts = [...L, ...Rr.reverse()], path = (dx, dy) => { g.beginPath(); pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], mx = (p[0] + q[0]) / 2 + dx, my = (p[1] + q[1]) / 2 + dy; if (i) g.quadraticCurveTo(p[0] + dx, p[1] + dy, mx, my); else g.moveTo(mx, my); }); g.closePath(); };
  g.save(); g.globalCompositeOperation = 'source-atop'; const e = Math.max(0.8, w * 0.09);
  path(e, e); g.fillStyle = 'rgba(214,186,150,.4)'; g.fill(); path(0, 0); g.fillStyle = '#3d2a1d'; g.fill(); path(0, 0); g.clip(); // the thickness of the bark
  path(e * 1.1, e * 1.2); const c = g.createLinearGradient(x - w, 0, x + w, 0); c.addColorStop(0, '#9c876a'); c.addColorStop(0.45, '#cbb895'); c.addColorStop(1, '#b09a78'); g.fillStyle = c; g.fill();
  g.lineWidth = Math.max(0.5, w * 0.03); for (let i = 0; i < 9; i++) { const gx = x - w + (i + rnd(sd + 40 + i)) / 9 * w * 2, wob = w * 0.12; g.strokeStyle = i % 3 ? 'rgba(104,80,54,.4)' : 'rgba(240,226,196,.4)'; g.beginPath(); g.moveTo(gx, y - h); g.bezierCurveTo(gx + wob, y - h * 0.3, gx - wob, y + h * 0.3, gx + wob * 0.5, y + h); g.stroke(); }
  if (w > 9) { g.strokeStyle = 'rgba(82,56,34,.6)'; g.lineWidth = Math.max(0.8, w * 0.05); g.lineCap = 'round'; const by = y + (rnd(sd + 60) - 0.5) * h * 0.7; g.beginPath(); g.moveTo(x, by - h * 0.22); g.lineTo(x + w * 0.04, by + h * 0.22); g.stroke(); g.lineWidth *= 0.6; for (let i = 0; i < 8; i++) { const q = by - h * 0.18 + i * h * 0.05, d = i % 2 ? 1 : -1; g.beginPath(); g.moveTo(x, q); g.quadraticCurveTo(x + d * w * 0.25, q - h * 0.01, x + d * w * (0.35 + rnd(sd + 70 + i) * 0.2), q + h * 0.035); g.stroke(); } }
  g.restore();
}
// ---------- shelf fungus: a ringed cap with a pale growing edge, a thick rim with pores under it, and a shadow on the bark ----------
const SHELF_PAL = [['#f3e2ba', '#c98a48', '#8f5528', '#b57a43', '#6d4022', '#8b6a4a', '#d9bd8c'], ['#f6e7c4', '#a9a394', '#6f6257', '#9c7550', '#54443a', '#7d7f78', '#cdb791'], ['#ffe9a8', '#f2a63c', '#dd7426', '#f0983a', '#c65f20', '#d98438', '#f3cf7c']];
function shelfFungus(g, x, y, w, side, sd, pal, rnd, snow) {
  const N = 48, lob = [0, 1, 2].map(i => rnd(sd + i)), edge = Array.from({ length: N + 1 }, (_, i) => { const a = -Math.PI * 0.97 + i / N * Math.PI * 1.94, out = Math.cos(a), r = 1 + (0.035 * Math.sin(a * 4 + lob[0] * 6) + 0.02 * Math.sin(a * 7 + lob[1] * 6)) * Math.max(0, out + 0.4); return [(out > 0 ? out : out * 0.5) * r * w, Math.sin(a) * r * w * 0.3 * (out > 0 ? 1 : 1 - 0.25 * out * out)]; }); // a rounded fan that tucks into the bark
  const path = (k, dy) => { g.beginPath(); edge.forEach(([ex, ey], i) => g[i ? 'lineTo' : 'moveTo'](ex * k - (1 - k) * w * 0.2, ey * k + dy)); g.closePath(); };
  const th = w * (0.17 + lob[2] * 0.06); g.save(); g.translate(x, y); g.scale(side, 1); g.lineJoin = 'round';
  g.save(); g.globalCompositeOperation = 'source-atop'; const sh = g.createRadialGradient(-w * 0.1, th + w * 0.22, 0, -w * 0.1, th + w * 0.22, w * 0.75); sh.addColorStop(0, 'rgba(24,14,8,.55)'); sh.addColorStop(1, 'rgba(24,14,8,0)'); g.fillStyle = sh; g.fillRect(-w, -w * 0.4, w * 1.6, w * 1.6); g.restore();
  // the rim, with the pore layer underneath
  const u = g.createLinearGradient(0, 0, 0, w * 0.33 + th); u.addColorStop(0, pal[6]); u.addColorStop(0.62, pal[6]); u.addColorStop(1, pal[4]);
  g.beginPath(); edge.forEach(([ex, ey], i) => g[i ? 'lineTo' : 'moveTo'](ex, ey)); for (let i = N; i >= 0; i--) { const [ex, ey] = edge[i]; g.lineTo(ex * 0.93, ey * 0.9 + th * Math.max(0, 1 - Math.pow(Math.abs(i / N * 2 - 1), 3) * 0.8)); } g.closePath(); g.fillStyle = u; g.fill(); g.strokeStyle = 'rgba(38,20,10,.75)'; g.lineWidth = Math.max(0.7, w * 0.028); g.stroke();
  g.fillStyle = 'rgba(70,40,20,.42)'; for (let i = 0; i < 30; i++) { const e = edge[Math.floor(N * (0.54 + rnd(sd + 20 + i) * 0.22))]; g.beginPath(); g.arc(e[0] * (0.9 - rnd(sd + 60 + i) * 0.04), e[1] * 0.95 + th * (0.3 + rnd(sd + 90 + i) * 0.45), Math.max(0.4, w * 0.013), 0, 7); g.fill(); }
  // growth rings, palest at the edge
  [1, 0.91, 0.78, 0.66, 0.5, 0.36].forEach((k, i) => { path(k, -w * 0.035 * (1 - k)); g.fillStyle = pal[i]; g.fill(); if (i) { g.strokeStyle = 'rgba(50,26,12,.28)'; g.lineWidth = Math.max(0.5, w * 0.014); g.stroke(); } });
  g.save(); path(0.97, 0); g.clip();
  g.lineWidth = Math.max(0.4, w * 0.01); for (let i = 0; i < 26; i++) { const e = edge[Math.floor(rnd(sd + 120 + i) * N)], a = 0.3 + rnd(sd + 150 + i) * 0.4, b = a + 0.12 + rnd(sd + 180 + i) * 0.2; g.strokeStyle = i % 2 ? 'rgba(255,240,205,.28)' : 'rgba(45,22,10,.22)'; g.beginPath(); g.moveTo(e[0] * a - (1 - a) * w * 0.2, e[1] * a); g.lineTo(e[0] * b - (1 - b) * w * 0.2, e[1] * b); g.stroke(); }
  const li = g.createLinearGradient(-w * 0.5, -w * 0.33, w * 0.5, w * 0.4); li.addColorStop(0, 'rgba(255,248,220,.3)'); li.addColorStop(0.5, 'rgba(255,248,220,0)'); li.addColorStop(1, 'rgba(40,18,8,.24)'); g.fillStyle = li; g.fillRect(-w * 1.2, -w, w * 2.6, w * 2);
  const at = g.createRadialGradient(-w * 0.5, 0, 0, -w * 0.5, 0, w * 0.6); at.addColorStop(0, 'rgba(34,18,10,.6)'); at.addColorStop(1, 'rgba(34,18,10,0)'); g.fillStyle = at; g.fillRect(-w * 1.2, -w, w * 1.4, w * 2); g.restore(); // darker where it joins the bark
  path(1, 0); g.strokeStyle = 'rgba(38,20,10,.7)'; g.lineWidth = Math.max(0.7, w * 0.026); g.stroke();
  if (snow) { path(0.84, -w * 0.06); g.fillStyle = '#f4f8ff'; g.fill(); path(0.84, -w * 0.035); g.strokeStyle = 'rgba(150,180,215,.7)'; g.lineWidth = Math.max(0.6, w * 0.03); g.stroke(); }
  g.restore();
}
function treeLeafPal(t, sea = season(), f = leafF(t), stg = (treeSt(t.g) || { stage: 'alive' }).stage, ak = Math.round(autK() * 6)) {
    const rnd = k => hash(t.g, k, 501);
    const AUT = t.vr === 'beech' ? ['#5a2410', '#8a4218', '#b8682a', '#d8964a'] : t.vr === 'aspen' || t.vr === 'willow' ? ['#8a6a10', '#c09a1a', '#ecc736', '#fae27a'] : t.sp === 'maple' ? ['#6e1410', '#a8241a', '#d8402c', '#f2783e'] : t.sp === 'birch' ? ['#7a5a10', '#b88e1a', '#e2bc36', '#f6dc78'] : ['#7a3212', '#b5531c', '#e08a2e', '#f6c04a'];
    const SUM = t.vr === 'beech' ? ['#2a6a2e', '#3f8f3a', '#5fb04a', '#9fd876'] : t.vr === 'aspen' ? ['#3a7a2c', '#58a03e', '#7ec458', '#bfe68a'] : t.vr === 'willow' ? ['#3e6e2a', '#5e9440', '#86b85a', '#c0dc8a'] : TREE_SP[t.sp] && TREE_SP[t.sp].jungle ? (t.sp === 'kapok' ? ['#123f1e', '#1f5f2a', '#2f7d34', '#5aa548'] : ['#0e3a1c', '#185a2a', '#257838', '#4e9e44']) : t.sp === 'birch' ? ['#33702a', '#4f9c3a', '#74c456', '#b0e486'] : sea === 0 && f < 1 ? ['#3d8a2c', '#5bb33c', '#86d65e', '#c2ef84'] : ['#1d5e2a', '#2f8f3d', '#45b04a', '#86d65e'];
    const akE = TREE_SP[t.sp] && TREE_SP[t.sp].ever ? 0 : ak;
    const akV = clamp(akE + (akE > 0 && akE < 6 ? (rnd(992) - 0.5) * 2.4 : 0), 0, 6); // some trees turn earlier than others
    const tintC = rnd(990) < 0.45 ? '#d8e050' : rnd(990) < 0.75 ? '#1a5a52' : '#5a6a20', tintK = 0.05 + rnd(991) * 0.13; // each tree a slightly different green
    return (stg === 'sick' && akE < 3 ? ['#5f6a24', '#8a9431', '#b3b94a', '#d9d987'] : mixPal(SUM, AUT, akV / 6)).map(c => c[0] === '#' ? mixHex(c, tintC, tintK) : c); // green slides into autumn colors a little at a time
}
// which tree a leaf at this spot belongs to (remembered for a day, since trees grow)
const leafTreeC = new Map(); let leafTreeD = '';
function leafTree(x, y) { const dk = W.seed + '|' + S.day; if (dk !== leafTreeD) { leafTreeD = dk; leafTreeC.clear(); } const k = K(x, y); if (leafTreeC.has(k)) return leafTreeC.get(k); let best = null, bd = 9;
  for (const g of treeSlots(x - 2, x + 2)) { const t = treeInfo(g); if (!t) continue; const dx = Math.abs(x + 0.5 - t.cx) / (t.rx * 1.35 + 2), dy = Math.abs(y + 0.5 - t.cy) / (t.ry * 1.5 + 4); if (dx > 1 || dy > 1) continue; const d = (treeTile(t, x, y) ? 0 : 2) + dx + dy; if (d < bd) { bd = d; best = t; } }
  leafTreeC.set(k, best); return best; }
// leaf colors for something resting in a tree: turns with that tree, then dries to brown as the tree drops its leaves
function leafPalAt(x, y) { const t = leafTree(x, y); if (!t) return null; const sea = season(), f = leafF(t), dry = (sea >= 2 ? 1 - f : sea === 0 ? 1 - Math.min(1, f * 1.6) : 0); return { dry, bare: f <= 0.08, c: treeLeafPal(t).map((c, i) => mixHex(c, ['#4a3220', '#6e4e30', '#8e6a42', '#b08a5a'][i], dry * 0.85)) }; }
const treeSpr = new Map();
let treeBusy = -1, treeCapP = 99; const treeCap = () => TOUCH ? 7e6 : 18e6;
function treePX() { const t = cam.z * DPR * 0.8; return t <= 5 ? 4 : t <= 7 ? 6 : t <= 10 ? 8 : t <= 22 || TOUCH ? 12 : 16; } // sharper trees when you zoom right in
const treeLast = new Map();
let TREELIE = null; // set while painting a tree that lies on the ground (fallen.js): how many branches are gone and how gray it is
function treeSprite(t, sea, P) {
  const st = t.isNext ? null : treeSt(t.g), stg = TREELIE ? 'snag' : st ? st.stage : 'alive', shed = TREELIE ? TREELIE.k : stg === 'snag' || stg === 'falling' ? Math.min(1, Math.floor((S.day - st.t0) / 5)) : 0; // a standing dead tree keeps most of its branches: the rest break off once it's down
  const ak = Math.round(autK() * 6), sk = Math.round(snowK() * 4), young = (t.grow ?? 1) < 0.999, f = Math.round(leafF(t) * 8) / 8, LC = lightCode(), key = t.g + '|' + sea + ak + sk + '|' + P + '|' + f + '|' + stg + shed + '|' + (t.gen || 0) + '.' + t.tx + '.' + (t.grow ?? 1) + '|' + LC + (TREELIE ? 'L' + TREELIE.gr : '');
  let sp = treeSpr.get(key);
  if (sp) { sp.used = performance.now(); sp.fr = layFrame; treeLast.set(t.g, sp); return sp; }
  // one new tree picture a frame: the rest keep their last one a moment longer, or get a quick rough one
  const who = (t.gen || 0) + '.' + t.tx; if (!TREELIE) { const lp = treeLast.get(t.g), ok = lp && lp.who === who; if (treeBusy === layFrame) { if (ok) { lp.fr = layFrame; return lp; } if (P > 6) return treeSprite(t, sea, 6); } treeBusy = layFrame; }
  { const lp = treeLast.get(t.g); if (lp && !TREELIE && lp.P !== P && performance.now() - (window.zoomT || 0) < 400) return lp; } // mid-zoom: reuse the last picture, redraw when the zoom settles
  let x0 = Math.floor(t.cx - t.rx * 1.5 - 7), x1 = Math.ceil(t.cx + t.rx * 1.5 + 7), y0 = Math.floor(t.cy - t.ry * 1.7), y1 = t.s + 7;
  for (const s of t.skel) { x0 = Math.min(x0, Math.floor(Math.min(s.x0, s.x1) - 3)); x1 = Math.max(x1, Math.ceil(Math.max(s.x0, s.x1) + 3)); y0 = Math.min(y0, Math.floor(Math.min(s.y0, s.y1) - 3)); } // branches can reach past a young crown
  const cv = document.createElement('canvas'); cv.width = (x1 - x0) * P; cv.height = (y1 - y0) * P;
  const g = cv.getContext('2d'), X = x => (x - x0) * P, Y = y => (y - y0) * P, rnd = k => hash(t.g, k, 501);
  const sx = 0, cx = t.cx;
  // trunk with root flare
  const top = t.s - t.fork - 0.4;
  const bark = g.createLinearGradient(X(cx - t.w - 4), 0, X(cx + t.w + 4), 0);
  const BK = t.vr === 'beech' ? ['#5a5246', '#857c6c', '#978e7d', '#4e473c'] : t.vr === 'aspen' ? ['#9ea490', '#d3d9c6', '#e4e9d8', '#959a87'] : t.sp === 'birch' ? ['#bdb5a8', '#ece7dd', '#faf7f0', '#b8afa2'] : t.sp === 'pine' ? ['#4a2614', '#8a4a2a', '#a05e36', '#44210f'] : ['#3e2410', '#7a4a28', '#8d5a33', '#3a210e'];
  bark.addColorStop(0, BK[0]); bark.addColorStop(0.35, BK[1]); bark.addColorStop(0.55, BK[2]); bark.addColorStop(1, BK[3]);
  t.limbC = mixHex(BK[1], BK[0], 0.3); t.barkG = bark; t.forkY = top; // limbs reuse the trunk's own bark gradient, and are drawn only above the trunk's top
  g.fillStyle = bark; g.beginPath();
  const steps = 40;
  const below = 6; // keep going under the ground line: the soil drawn over it hides the rest, so dips in the ground never show a gap
  g.moveTo(X(cx - trunkHalf(t, 0.01) - 1), Y(t.s + below));
  for (let i = 0; i <= steps; i++) { const up = (t.s - top) * i / steps, y = t.s - up; g.lineTo(X(cx - trunkHalf(t, Math.max(0.01, up))), Y(y)); }
  for (let i = steps; i >= 0; i--) { const up = (t.s - top) * i / steps, y = t.s - up; g.lineTo(X(cx + trunkHalf(t, Math.max(0.01, up))), Y(y)); }
  g.lineTo(X(cx + trunkHalf(t, 0.01) + 1), Y(t.s + below));
  g.closePath(); g.fill();
  if (t.sp === 'birch') { // birch: papery white bark with lens-shaped dark dashes, dark rough patches near the base, eye marks under old branches and peeling curls
    g.save(); g.beginPath(); g.moveTo(X(cx - trunkHalf(t, 0.01) - 1), Y(t.s + below));
    for (let i = 0; i <= steps; i++) { const up = (t.s - top) * i / steps; g.lineTo(X(cx - trunkHalf(t, Math.max(0.01, up))), Y(t.s - up)); }
    for (let i = steps; i >= 0; i--) { const up = (t.s - top) * i / steps; g.lineTo(X(cx + trunkHalf(t, Math.max(0.01, up))), Y(t.s - up)); }
    g.lineTo(X(cx + trunkHalf(t, 0.01) + 1), Y(t.s + below)); g.closePath(); g.clip();
    const H = t.s - top;
    // faint horizontal paper bands
    g.strokeStyle = 'rgba(150,140,125,.18)'; g.lineWidth = Math.max(0.6, P * 0.04);
    for (let k = 0; k < Math.round(H * 3); k++) { const up = rnd(700 + k) * H, hw = trunkHalf(t, Math.max(0.01, up)), yy = Y(t.s - up); g.beginPath(); g.moveTo(X(cx - hw), yy); g.quadraticCurveTo(X(cx), yy + P * 0.06, X(cx + hw), yy); g.stroke(); }
    // lenticels: thin dark lens shapes, bowed with the round of the trunk
    for (let k = 0; k < Math.round(t.H * 2.6); k++) { const up = rnd(600 + k) * H, hw = trunkHalf(t, Math.max(0.01, up)), u = (rnd(640 + k) - 0.5) * 1.6, xx = cx + u * hw, w0 = hw * (0.12 + rnd(620 + k) * 0.5) * (1 - Math.abs(u) * 0.5), th = P * (0.05 + rnd(680 + k) * 0.11), yy = Y(t.s - up);
      g.fillStyle = rnd(660 + k) < 0.7 ? 'rgba(34,28,24,.8)' : 'rgba(70,58,50,.5)'; g.beginPath(); g.moveTo(X(xx - w0 / 2), yy); g.quadraticCurveTo(X(xx), yy - th + P * 0.03, X(xx + w0 / 2), yy); g.quadraticCurveTo(X(xx), yy + th + P * 0.03, X(xx - w0 / 2), yy); g.fill(); }
    // dark, rugged bark creeping up from the base
    const baseH = Math.min(H * 0.22, 6 + rnd(710) * 3);
    // old birch bark splits into deep upright cracks with pale plates left between them: crowded at the foot, thinning out higher up
    const nc = Math.max(12, Math.round(t.w * 9));
    for (let k = 0; k < nc; k++) { const uq = (k + 0.2 + rnd(720 + k) * 0.6) / nc * 2 - 1, foot = rnd(740 + k), up0 = foot < 0.6 ? -0.6 : foot * baseH * 0.6, len = baseH * (0.22 + rnd(760 + k) * 0.6) * (1 - Math.abs(uq) * 0.15), seg = 7, L = [], R2 = [];
      for (let i = 0; i <= seg; i++) { const v = i / seg, up = up0 + len * v, hw = trunkHalf(t, Math.max(0.01, up)), mid = cx + uq * hw * 0.97 + (rnd(900 + k * 9 + i) - 0.5) * 0.3, wd = Math.sin(Math.PI * Math.min(1, v * 0.85 + (up0 < 0 ? 0.32 : 0.06))) * (0.1 + rnd(780 + k) * 0.16) * (0.6 + rnd(1300 + k * 9 + i) * 0.8) * (1 - Math.abs(uq) * 0.35); L.push([mid - wd, t.s - up]); R2.unshift([mid + wd, t.s - up]); }
      const poly = L.concat(R2); g.beginPath(); poly.forEach(([x, y], i) => i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))); g.closePath(); g.fillStyle = '#2c2621'; g.fill(); g.strokeStyle = 'rgba(120,108,94,.55)'; g.lineWidth = Math.max(0.5, P * 0.03); g.stroke();
      g.strokeStyle = 'rgba(255,250,238,.55)'; g.lineWidth = Math.max(0.5, P * 0.035); g.beginPath(); R2.forEach(([x, y], i) => i ? g.lineTo(X(x + 0.04), Y(y)) : g.moveTo(X(x + 0.04), Y(y))); g.stroke(); // the lit edge of the next plate
      if (k % 2 === 0) { const up = up0 + len * (0.25 + rnd(1700 + k) * 0.4), hw = trunkHalf(t, Math.max(0.01, up)), x0 = cx + uq * hw * 0.97, w = hw * (0.1 + rnd(1720 + k) * 0.14); g.strokeStyle = '#3a322b'; g.lineWidth = Math.max(0.6, P * 0.06); g.beginPath(); g.moveTo(X(x0), Y(t.s - up)); g.lineTo(X(x0 + w * 0.5), Y(t.s - up - 0.1)); g.lineTo(X(x0 + w), Y(t.s - up + 0.04)); g.stroke(); } }
    // dark chevron eyes where old branches fell
    for (let k = 0; k < Math.round(H / 5); k++) { const up = baseH + rnd(780 + k) * (H - baseH), hw = trunkHalf(t, Math.max(0.01, up)), xx = cx + (rnd(800 + k) - 0.5) * hw * 1.1, r = hw * (0.22 + rnd(820 + k) * 0.18), yy = Y(t.s - up);
      g.fillStyle = 'rgba(30,26,22,.85)'; g.beginPath(); g.moveTo(X(xx - r * 1.4), yy - r * P * 0.2); g.quadraticCurveTo(X(xx), yy + r * P * 0.9, X(xx + r * 1.4), yy - r * P * 0.2); g.quadraticCurveTo(X(xx), yy + r * P * 0.35, X(xx - r * 1.4), yy - r * P * 0.2); g.fill();
      g.strokeStyle = 'rgba(40,34,30,.5)'; g.lineWidth = Math.max(0.5, P * 0.04); g.beginPath(); g.moveTo(X(xx - r * 1.1), yy - r * P * 0.45); g.quadraticCurveTo(X(xx), yy - r * P * 0.1, X(xx + r * 1.1), yy - r * P * 0.45); g.stroke(); }
    // peeling curls showing the peach inner bark
    for (let k = 0; k < Math.round(H / 6); k++) { const up = rnd(840 + k) * H, hw = trunkHalf(t, Math.max(0.01, up)), xx = cx + (rnd(860 + k) - 0.5) * hw * 1.2, w0 = hw * (0.3 + rnd(880 + k) * 0.3), yy = Y(t.s - up);
      g.fillStyle = 'rgba(214,150,110,.75)'; g.fillRect(X(xx - w0 / 2), yy - P * 0.08, w0 * P, P * 0.16);
      g.fillStyle = '#f7f3ea'; g.strokeStyle = 'rgba(120,110,95,.6)'; g.lineWidth = Math.max(0.5, P * 0.03); g.beginPath(); g.moveTo(X(xx - w0 / 2), yy - P * 0.08); g.quadraticCurveTo(X(xx), yy - P * 0.32, X(xx + w0 / 2), yy - P * 0.1); g.quadraticCurveTo(X(xx), yy - P * 0.16, X(xx - w0 / 2), yy - P * 0.08); g.fill(); g.stroke(); }
    // round shading: a cool shadow on the right, a warm sheen on the left
    const sh = g.createLinearGradient(X(cx - t.w * 1.2), 0, X(cx + t.w * 1.2), 0); sh.addColorStop(0, 'rgba(255,250,235,.0)'); sh.addColorStop(0.3, 'rgba(255,252,240,.25)'); sh.addColorStop(0.6, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(60,70,90,.35)');
    g.fillStyle = sh; g.fillRect(X(cx - t.w * 2), Y(top - 2), t.w * 4 * P, (H + 10) * P);
    g.restore();
  }
  barkWrap(g, t, X, Y, P, top, below); // plates and cracks (bark.js)
  if (t.vr === 'beech') {
    for (let k = 0; k < Math.round(t.H * 2.2); k++) { const up = rnd(800 + k) * (t.s - top), hw = trunkHalf(t, Math.max(0.01, up)), xx = cx + (rnd(820 + k) - 0.5) * hw * 1.7, r0 = 0.4 + rnd(840 + k) * 1.4, c = rnd(860 + k);
      { const q = Math.min(r0, trunkHalf(t, up) * 0.42), rgb = c < 0.4 ? '60,52,40' : c < 0.75 ? '205,198,176' : '120,150,90', n = 4; g.save(); g.globalCompositeOperation = 'source-atop'; // soft lichen, only ever on the bark
        for (let i = 0; i < n; i++) { const ox = X(xx + (rnd(910 + k * 5 + i) - 0.5) * q * 1.5), oy = Y(t.s - up + (rnd(960 + k * 5 + i) - 0.5) * q * 1.2), rr = q * (0.45 + rnd(1010 + k * 5 + i) * 0.5) * P, G = g.createRadialGradient(ox, oy, 0, ox, oy, rr); G.addColorStop(0, `rgba(${rgb},.26)`); G.addColorStop(0.7, `rgba(${rgb},.16)`); G.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = G; g.fillRect(ox - rr, oy - rr, rr * 2, rr * 2); } g.restore(); } }
    for (let k = 0; k < Math.round(t.H * 0.25); k++) { const up = 4 + rnd(920 + k) * (t.s - top - 6), hw = trunkHalf(t, up), xx = cx + (rnd(940 + k) - 0.5) * hw * 1.2, w0 = 0.5 + rnd(960 + k) * 0.7; // branch-scar 'eyes'
      g.strokeStyle = 'rgba(45,38,30,.55)'; g.lineWidth = Math.max(1, P * 0.12); g.beginPath(); g.moveTo(X(xx - w0), Y(t.s - up)); g.quadraticCurveTo(X(xx), Y(t.s - up - w0 * 0.55), X(xx + w0), Y(t.s - up)); g.quadraticCurveTo(X(xx), Y(t.s - up + w0 * 0.3), X(xx - w0), Y(t.s - up)); g.stroke(); }
  }
  // moss near the base: little cushions of tufts; in snow they only get a thin frosty cap
  for (let k = 0; k < 7; k++) { const up = rnd(200 + k) * rnd(210 + k) * 3.5, side = rnd(220 + k) < 0.5 ? -1 : 1, hw = trunkHalf(t, Math.max(0.01, up)), mx = cx + side * hw * (0.5 + rnd(240 + k) * 0.42), my = t.s - up, mw = 0.4 + rnd(260 + k) * 0.7, nt = 5 + Math.floor(rnd(270 + k) * 6);
    g.fillStyle = 'rgba(40,70,30,.45)'; g.beginPath(); g.ellipse(X(mx), Y(my + 0.06), mw * P, P * 0.12, 0, 0, 7); g.fill();
    for (let j = 0; j < nt; j++) { const tx = mx + (j / (nt - 1 || 1) - 0.5) * mw * 1.7, rr = P * (0.1 + rnd(280 + k * 9 + j) * 0.09), ty = my - rnd(290 + k * 9 + j) * 0.3 - Math.sin(j / (nt - 1 || 1) * Math.PI) * 0.18;
      g.fillStyle = j % 3 === 0 ? 'rgba(70,118,46,.7)' : j % 3 === 1 ? 'rgba(96,150,62,.7)' : 'rgba(124,172,74,.65)'; g.beginPath(); g.arc(X(tx), Y(ty), rr, 0, 7); g.fill();
      if (sk >= 2) { g.fillStyle = 'rgba(236,244,255,.8)'; g.beginPath(); g.arc(X(tx), Y(ty) - rr * 0.35, rr * 0.75, Math.PI, 0); g.fill(); }
      else if (P > 14 && j % 2) { g.fillStyle = 'rgba(200,230,140,.5)'; g.beginPath(); g.arc(X(tx) - rr * 0.3, Y(ty) - rr * 0.35, rr * 0.3, 0, 7); g.fill(); } } }
  // a knot hole
  { const up = Math.min(t.H * (0.3 + rnd(6) * 0.3), t.fork * 0.8), hw = trunkHalf(t, up); // sized to the trunk where it sits, so a thin tree gets a small hole or none
    if (hw > 0.45) { const rx = Math.min(0.9, hw * 0.4), ry = rx * 1.5, hx = cx + (rnd(5) - 0.5) * 2 * Math.max(0, hw - rx) * 0.55, hy = t.s - up;
      barkHole(g, X(hx), Y(hy), rx * P, ry * P, P, t.g); } }
  const dead = stg === 'snag' || stg === 'falling';
  trunkVolume(g, X(cx), trunkHalf(t, 0.01) * P, Y(top), Y(t.s + below), LC, !dead && f > 0.3 && t.sp !== 'pine');
  drawSkel(g, t, X, Y, P, sea, f < 0.9 || dead || !!t.forkK || (t.grow ?? 1) < 0.85 || t.sp === 'pine', dead ? 5 - shed : 9);
  if (typeof floraBark === 'function') floraBark(g, t); // its own bark color, and from here on its own leaf color (flora.js)
  if (dead) {
    // gray, weathered wood with bark peeling off in patches, and shelf fungus on the trunk
    g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(150,146,138,${TREELIE ? TREELIE.gr : 0.5})`; g.fillRect(0, 0, cv.width, cv.height); g.restore();
    { const ku = Math.min(t.H * (0.3 + rnd(6) * 0.3), t.fork * 0.8), kh = trunkHalf(t, ku), kr = Math.min(0.9, kh * 0.4), put = [[(rnd(5) - 0.5) * 2 * Math.max(0, kh - kr) * 0.55, ku, kr + 0.1, kr * 1.5]]; for (let k = 0; k < 22 + shed * 8 && put.length < 8 + shed * 2; k++) { const up = 0.8 + rnd(300 + k) * t.fork * 0.9, hw = trunkHalf(t, up), h = 0.9 + rnd(360 + k) * 1.7, w = Math.min(hw * 0.42, 0.28 + rnd(340 + k) * 0.5), px = (rnd(320 + k) - 0.5) * 1.5 * hw; if (put.some(p => Math.abs(p[0] - px) < p[2] + w + 0.12 && Math.abs(p[1] - up) < p[3] + h + 0.2)) continue; put.push([px, up, w, h]); barePatch(g, X(cx + px), Y(t.s - up), w * P, h * P, 700 + k * 11, rnd); } }
    { const pal = SHELF_PAL[Math.floor(rnd(399) * SHELF_PAL.length)], L = []; // one kind per tree, growing in tiers, the way they do on real dead wood
      for (let k = 0; k < 3 + shed; k++) { const up = 2 + rnd(400 + k) * t.fork * 0.6, side = rnd(420 + k) < 0.5 ? -1 : 1, w = 1.05 + rnd(440 + k) * 0.95, n = 1 + Math.floor(rnd(460 + k) * 3); for (let q = 0; q < n; q++) L.push([up - q * w * 0.62, side, w * (1 - q * 0.24), k * 7 + q]); }
      const put = []; for (const [up, side, w, sd] of L.sort((p, q) => q[2] - p[2])) { if (up < 0.8 || put.some(p => p[1] === side && Math.abs(p[0] - up) < (p[2] + w) * 0.24)) continue; put.push([up, side, w, sd]); }
      for (const [up, side, w, sd] of put.sort((p, q) => p[0] - q[0])) shelfFungus(g, X(cx + side * trunkHalf(t, up) * 0.93), Y(t.s - up), w * P, side, 500 + sd * 9, pal, rnd, sea === 3); }
  }
  if (t.sp === 'palm') { if (!dead) { drawPalm(g, t, X, Y, P); crownVolume(g, [[X(t.cx), Y(t.cy), t.rx * P, t.ry * 1.6 * P]], LC, 0.8); } }
  else if (t.sp === 'pine') { if (!dead) { drawPine(g, t, X, Y, P, sea, stg); crownVolume(g, t.blobs.map(b => [X(t.cx), Y(b.y - b.ry * 0.3), b.rx * P, b.ry * 1.3 * P]), LC, 0.9); } }
  else if ((sea === 3 && !(TREE_SP[t.sp] && TREE_SP[t.sp].ever)) || f <= 0) {
    // no leaves in winter: the bare crown, with snow resting on the branches
  } else {
    // canopy: dense layered clusters over every leaf tile, dark underneath and sunlit on top
    // the crown is painted on its own (trunk and limbs set aside), so its round shading darkens only leaves, never a band or an oval across the trunk
    const under = document.createElement('canvas'); under.width = cv.width; under.height = cv.height; under.getContext('2d').drawImage(cv, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
    const pal = treeLeafPal(t, sea, f, stg, ak);
    const leaves = [];
    for (let y = y0; y < t.s; y++) for (let x = x0; x < x1; x++) if (treeTile(t, x, y) === T.LEAF) leaves.push([x + 0.5 + (hash(x, y, 9) - 0.5) * 0.7, y + 0.5 + (hash(x, y, 8) - 0.5) * 0.7, 0.9 + hash(x, y, 7) * 0.7]);
    // spring: leaves start as buds on the twigs and the foliage grows outward from the branches
    const spring = (sea === 0 && f < 1) || young;
    let grow = 99;
    if (spring) {
      if (!t.leafDist || t.leafDist.length !== leaves.length) {
        const tw = t.skel.filter(b => b.d >= 1 && (!t.forkK || b.d < 4)); /* the finest twigs of an open crown add nothing here but time */
        t.leafDist = leaves.map(([lx, ly]) => { let m = 99; for (const b of tw) { const d = segDist(lx, ly, b.x0, b.y0, b.x1, b.y1); if (d < m) m = d; } return m; });
        t.leafMax = Math.max(1, ...t.leafDist);
      }
      grow = young ? (t.leafMax + 0.6) * clamp(((t.grow ?? 1) - 0.3) / 0.7, 0, 1) * Math.min(1, f * 1.4) : sstep(0.18, 1, f) * (t.leafMax + 0.6);
    }
    // solid dark mass behind the clusters so the canopy reads as thick
    g.fillStyle = pal[0]; g.globalAlpha = spring ? clamp((f - 0.78) * 4.5, 0, 1) : clamp((f - 0.88) * 8.5, 0, 1); // fades out as soon as leaves start to drop, or it shows as a dark blob in a half-bare crown
    const ga = g.globalAlpha;
    // drawn as a solid union of discs around each leaf that's actually showing, so it fills the gaps between clusters
    // but never hangs out past the leaves (big ellipses did: a flat dark blob in thin crowns, a see-through band under young ones)
    if (ga > 0.01) { g.beginPath(); for (let li = 0; li < leaves.length; li++) { const [lx, ly] = leaves[li]; if (spring ? t.leafDist[li] > grow : f < 1 && hash(Math.floor(lx * 7), Math.floor(ly * 7), 12) > f) continue; g.moveTo(X(lx) + 1.2 * P, Y(ly + 0.3)); g.arc(X(lx), Y(ly + 0.3), 1.2 * P, 0, 7); } g.fill(); }
    g.globalAlpha = 1;
    for (let L = 0; L < 4; L++) {
      g.fillStyle = pal[L]; g.beginPath();
      for (let li = 0; li < leaves.length; li++) { const [lx, ly, r0] = leaves[li]; let r = r0;
        if (spring) { const dd = t.leafDist[li]; if (dd > grow) continue; r *= clamp((grow - dd) / 1.4, 0.35, 1); } // nearest the branches first, small at the growing edge
        else if (f < 1 && hash(Math.floor(lx * 7), Math.floor(ly * 7), 12) > f) continue; // dropping leaves
        if (L === 3 && hash(Math.floor(lx * 3), Math.floor(ly * 3), 4) > 0.4) continue;
        if (L === 2 && hash(Math.floor(lx * 2), Math.floor(ly * 2), 5) > 0.75) continue;
        const off = [0.45, 0.15, -0.15, -0.4][L], rr = r * [1.05, 0.95, 0.75, 0.5][L];
        if (L === 0) { g.moveTo(X(lx - off * 0.3) + rr * P, Y(ly + off)); g.arc(X(lx - off * 0.3), Y(ly + off), rr * P, 0, 7); } // the shady mass underneath
        else leafClump(g, X(lx - off * 0.3), Y(ly + off), rr * P * 1.05, Math.floor(lx * 31 + ly * 17 + L * 7), L === 3 ? 5 : 4);
      }
      g.fill();
    }
    // buds and the first little leaves sitting on the twigs (outside spring, a young tree's new branches get proper leaves instead)
    const realSpring = sea === 0 && f < 1;
    if (spring) {
      const bk = young ? Math.min(1, f * 2) : clamp(f / 0.35, 0, 1), fade = young ? 1 - sstep(0.7, 1, t.grow) : 1 - sstep(0.7, 1, f);
      for (const b of t.skel) { if (b.d < 2) continue; const L = Math.hypot(b.x1 - b.x0, b.y1 - b.y0), n = Math.max(1, Math.round(L / 0.9));
        for (let i = 1; i <= n; i++) { const u = i / n, bx = b.x0 + (b.x1 - b.x0) * u, by = b.y0 + (b.y1 - b.y0) * u, h = hash(Math.floor(bx * 5), Math.floor(by * 5), 31);
          if (h > 0.35 + bk * 0.65) continue;
          if (!realSpring) { // a growing tree's new branches carry the same leaves as its crown, in the season's colors, and lose them with it
            if (f < 1 && hash(Math.floor(bx * 7), Math.floor(by * 7), 12) > f) continue;
            const rr2 = (0.55 + h * 0.35) * (b.d >= 4 ? 1 : 0.85); g.globalAlpha = 0.55 + 0.45 * fade;
            for (let L = 1; L < 4; L++) { if (L === 3 && h > 0.45) continue; g.fillStyle = pal[L]; g.beginPath(); leafClump(g, X(bx + (h - 0.5) * 0.3), Y(by - rr2 * 0.35 - (L - 1) * 0.08), rr2 * P * [1, 1, 0.85, 0.55][L], Math.floor(bx * 31 + by * 17 + L * 7), L === 3 ? 5 : 4); g.fill(); }
            continue; }
          const rr = (0.14 + 0.42 * bk) * (0.7 + h * 0.6) * (b.d >= 4 ? 1.1 : 0.85);
          g.globalAlpha = 0.4 + 0.6 * fade; g.fillStyle = bk < 0.4 ? '#9fcf5a' : h < 0.5 ? '#5bb33c' : '#86d65e';
          g.beginPath(); g.ellipse(X(bx + (h - 0.5) * 0.3), Y(by - rr * 0.4), rr * P, rr * 0.7 * P, h * 3, 0, 7); g.fill();
          if (bk > 0.4 && h < 0.3) { g.fillStyle = '#c2ef84'; g.beginPath(); g.ellipse(X(bx + 0.2), Y(by - rr * 0.8), rr * 0.5 * P, rr * 0.3 * P, -0.5, 0, 7); g.fill(); } } }
      g.globalAlpha = 1;
    }
    // open crowns carry leaves on their lower twigs too; they thin out and drop with the rest
    let nT = 0; if (t.forkK && !young) for (const [L, k] of [[0, 1.2], [1, 1], [2, 0.8], [3, 0.5]]) { g.fillStyle = pal[L]; g.beginPath(); for (const b of t.skel) { if (b.d < 4) continue; const h = 0.75 * hash(Math.floor(b.x1 * 7), Math.floor(b.y1 * 7), 33); if (h > f * 0.85 || (L === 3 && h > 0.4) || (L === 2 && h > 0.65)) continue; const r = (0.6 + h * 0.6) * (sea === 0 ? 0.4 + 0.6 * f : 1); leafClump(g, X(b.x1 - (L - 1) * 0.12), Y(b.y1 + 0.2 - L * 0.16), r * k * P, Math.floor(b.x1 * 31 + b.y1 * 17 + L * 7), L === 3 ? 5 : 4); if (++nT % 50 === 0) { g.fill(); g.beginPath(); } } g.fill(); } /* in small batches: one giant shape is far slower to fill */
    if (TREE_SP[t.sp] && TREE_SP[t.sp].jungle) drawLianas(g, t, X, Y, P);
    if (t.vr === 'willow') drawWillow(g, t, X, Y, P, pal, f);
    // round, sun-lit volume over the whole crown and each clump
    crownVolume(g, t.blobs.map(b => [X(b.x), Y(b.y), b.rx * P, b.ry * P]), LC);
    g.save(); g.globalCompositeOperation = 'destination-over'; g.drawImage(under, 0, 0); g.restore(); // trunk and limbs back in, behind the leaves
    // little leaf shapes on the sunny edge
    g.fillStyle = mixHex('#a8e07a', '#ffd56a', ak / 6);
    const sunX = isNightCode(LC) ? 0 : LC * 0.35;
    for (const [lx, ly] of leaves) if (!isNightCode(LC) && hash(Math.floor(lx * 5), Math.floor(ly * 5), 6) > 0.86) { g.beginPath(); g.ellipse(X(lx + sunX), Y(ly - 0.5), P * 0.35, P * 0.16, hash(lx, ly, 3) * 3, 0, 7); g.fill(); }
  }
  nightTint(g, cv.width, cv.height, LC);
  sp = { cv, x0, y0, x1, y1, P, who, fr: layFrame, used: performance.now() };
  treeSpr.set(key, sp); treeLast.set(t.g, sp); if (treeLast.size > 400) treeLast.clear();
  // tree pictures share one memory limit (they can be huge); ones on screen right now are never thrown away
  { let px = 0; for (const v of treeSpr.values()) px += v.cv.width * v.cv.height; const cap = treeCap();
    while (px > cap && treeSpr.size > 2) { let old = null; for (const [k, v] of treeSpr) if (v !== sp && (v.fr ?? -9) < layFrame - 1 && (!old || (v.used || 0) < (treeSpr.get(old).used || 0))) old = k; if (!old) break;
      const o = treeSpr.get(old); px -= o.cv.width * o.cv.height; treeSpr.delete(old); for (const [g, v] of treeLast) if (v === o) treeLast.delete(g); o.cv.width = o.cv.height = 1; } }
  if (treeSpr.size > 60) { let old = null; for (const [k, v] of treeSpr) if ((v.fr ?? -9) < layFrame - 1 && (!old || v.used < treeSpr.get(old).used)) old = k; if (old) treeSpr.delete(old); }
  return sp;
}
// a pine or fir: rows of real boughs from the skirt to the spire. Each bough droops from the trunk and lifts at its tip, with
// sprays of needles hanging off it. Rows are painted from the bottom up, so every row rests on the one below, like shingles.
function drawPine(g, t, X, Y, P, sea, stg) {
  if (!t.blobs.length) return; const fir = t.vr === 'fir', sick = stg === 'sick', sn = snowK(), H = (k, m = 0) => hash(Math.floor(t.g * 4) + (t.gen || 0) * 31, k, 777 + m);
  const C = sick ? ['#2e2c10', '#5a561f', '#7d7830', '#a8a24c'] : fir ? ['#0b2820', '#1b4c3e', '#34765e', '#79b898'] : ['#10301a', '#235c34', '#418a4a', '#8cc46a'];
  const tiers = [...t.blobs].sort((a, b) => b.y - a.y), lo = tiers[0], hi = tiers[tiers.length - 1], yB = lo.y + lo.ry * 0.7, yT = Math.max(t.s - t.H - 0.6, hi.y - hi.ry * 1.6), span = yB - yT; if (span < 0.3) return;
  const wAt = y => { let q = clamp((y - hi.y) / Math.max(0.01, lo.y - hi.y), 0, 1); return (hi.rx + (lo.rx - hi.rx) * q) * (fir ? 1.32 : 1.36) * Math.min(1, (y - yT) / (span * 0.13) + 0.12) + 0.35; };
  const step = clamp(span / 30, 0.5, 1.55), rows = Math.ceil(span / step), fine = P >= 11;
  // one spray: a pointed tuft of needles from (x,y), pointing along angle a
  const spray = (p, x, y, a, l, w) => { const ca = Math.cos(a), sa = Math.sin(a), ex = x + ca * l, ey = y + sa * l, nx = -sa * w, ny = ca * w; p.moveTo(X(x - nx * 0.35), Y(y - ny * 0.35)); p.quadraticCurveTo(X(x + ca * l * 0.45 + nx), Y(y + sa * l * 0.45 + ny), X(ex), Y(ey)); p.quadraticCurveTo(X(x + ca * l * 0.45 - nx), Y(y + sa * l * 0.45 - ny), X(x + nx * 0.35), Y(y + ny * 0.35)); };
  for (let r = 0; r <= rows; r++) { const y0 = yB - r * step, W = wAt(y0) * (0.86 + H(r, 1) * 0.26); if (W < 0.12) continue; const dark = new Path2D(), mid = new Path2D(), lite = new Path2D(), pins = new Path2D(), wood = new Path2D(), snowP = new Path2D(), cones = [];
    const drop = fir ? 0.16 : 0.24, big = clamp(W * 0.17, Math.min(0.95, step * 0.72), 1.55), nF = W > 2.4 ? 4 + Math.floor(H(r, 2) * 2) : W > 1 ? 3 : 2;
    // boughs of this row: two long ones to the sides, shorter ones in between coming toward us
    const B = []; for (const s of [-1, 1]) B.push([s, W * (0.92 + H(r, s + 4) * 0.12), 0]); for (let i = 0; i < nF; i++) { const u = (i + 0.5) / nF * 2 - 1 + (H(r * 7 + i, 5) - 0.5) * 0.3; B.push([u < 0 ? -1 : 1, W * (0.28 + Math.abs(u) * 0.45), 1]); }
    for (let bi = 0; bi < B.length; bi++) { const [s, L, front] = B[bi], h0 = H(r * 13 + bi, 6), oy = front ? step * (0.25 + h0 * 0.4) : 0, sag = L * drop + (front ? big * 0.5 : 0), at = u => [t.cx + s * L * u, y0 + oy + sag * (1.35 * u - 0.55 * u * u * u) - (u > 0.8 ? (u - 0.8) * L * 0.1 : 0)];
      const n = Math.max(3, Math.round(L / (big * 0.42))); { const [ax, ay] = at(0), [bx, by] = at(0.5), [cx2, cy2] = at(1); wood.moveTo(X(ax), Y(ay)); wood.quadraticCurveTo(X(bx * 2 - (ax + cx2) / 2), Y(by * 2 - (ay + cy2) / 2), X(cx2), Y(cy2)); }
      for (let i = front ? 0 : 1; i <= n; i++) { const u = i / n, [x, y] = at(u), q = H(r * 97 + bi * 23 + i, 7), l = big * (1.35 - u * 0.5) * (0.8 + q * 0.45), out = 0.95 - u * 0.75 + (q - 0.5) * 0.5, a = s > 0 ? out : Math.PI - out, w = l * 0.24;
        spray(dark, x, y + l * 0.12, a + s * 0.3, l * 1.18, w * 1.25); spray(mid, x, y, a, l, w); if (q > 0.32) spray(lite, x + s * l * 0.05, y - l * 0.1, a - s * 0.38, l * 0.72, w * 0.6);
        if (fine) for (let k = 0; k < 3; k++) { const v = 0.35 + k * 0.25, px = x + Math.cos(a) * l * v, py = y + Math.sin(a) * l * v, d = a + (k % 2 ? 0.75 : -0.75); pins.moveTo(X(px), Y(py)); pins.lineTo(X(px + Math.cos(d) * l * 0.3), Y(py + Math.sin(d) * l * 0.3)); }
        if (sn > 0.05 && i % 2 === 0) { const e = l * 0.42; snowP.moveTo(X(x - e), Y(y + l * 0.02)); snowP.quadraticCurveTo(X(x - e * 0.4), Y(y - l * 0.36), X(x + s * e * 0.3), Y(y - l * 0.24)); snowP.quadraticCurveTo(X(x + e), Y(y - l * 0.1), X(x + e), Y(y + l * 0.1)); snowP.quadraticCurveTo(X(x), Y(y - l * 0.02), X(x - e), Y(y + l * 0.02)); }
        if (!fir && !front && i === n - 1 && H(r * 5 + bi, 8) > 0.72 && P >= 8 && L > 2) cones.push([x, y + l * 0.35]); if (fir && r > rows * 0.72 && i === 2 && H(r * 5 + bi, 8) > 0.6 && P >= 8) cones.push([x, y - l * 0.5]); } }
    g.fillStyle = C[0]; g.fill(dark); g.strokeStyle = sick ? '#4a3a1e' : '#3c2513'; g.lineWidth = Math.max(0.8, big * 0.1 * P); g.lineCap = 'round'; g.stroke(wood); g.fillStyle = C[1]; g.fill(mid); g.fillStyle = C[2]; g.fill(lite);
    if (fine) { g.strokeStyle = C[3]; g.globalAlpha = 0.55; g.lineWidth = Math.max(0.6, P * 0.035); g.stroke(pins); g.globalAlpha = 1; }
    for (const [x, y] of cones) { const c = Math.min(0.42, big * 0.4); g.fillStyle = '#4a2c14'; g.beginPath(); g.ellipse(X(x), Y(y), c * 0.55 * P, c * P, 0, 0, TAU); g.fill(); g.strokeStyle = '#9a6a3a'; g.lineWidth = Math.max(0.5, P * 0.04); g.beginPath(); for (let k = -1; k <= 1; k++) { g.moveTo(X(x - c * 0.45), Y(y + k * c * 0.5)); g.quadraticCurveTo(X(x), Y(y + k * c * 0.5 + c * 0.3), X(x + c * 0.45), Y(y + k * c * 0.5)); } g.stroke(); }
    if (sn > 0.05) { g.fillStyle = `rgba(244,248,255,${(0.95 * Math.min(1, sn * 1.2)).toFixed(2)})`; g.fill(snowP); } }
  // the leader at the very top
  g.strokeStyle = C[1]; g.lineCap = 'round'; g.lineWidth = Math.max(1, P * 0.16); g.beginPath(); g.moveTo(X(t.cx), Y(yT + Math.min(1.6, span * 0.1))); g.lineTo(X(t.cx), Y(yT - Math.min(0.9, span * 0.06))); g.stroke();
}
// a clump of pointed leaves around a point, added to the current path (filled later in one go)
function leafClump(g, cx, cy, r, seed, n = 4) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + hash(seed, i, 51) * 1.2, len = r * (0.85 + hash(seed, i, 52) * 0.4), w = len * 0.42, ca = Math.cos(a), sa = Math.sin(a);
    const bx = cx + ca * r * 0.15, by = cy + sa * r * 0.15, tx = bx + ca * len, ty = by + sa * len, nx = -sa * w, ny = ca * w;
    g.moveTo(bx, by); g.quadraticCurveTo(bx + ca * len * 0.5 + nx, by + sa * len * 0.5 + ny, tx, ty); g.quadraticCurveTo(bx + ca * len * 0.5 - nx, by + sa * len * 0.5 - ny, bx, by);
  }
  g.moveTo(cx + r * 0.45, cy); g.arc(cx, cy, r * 0.45, 0, TAU);
}
// bark texture shared by limbs: streaky browns that match the trunk
let barkPat = null;
function barkPattern(g) {
  if (barkPat) return barkPat;
  const c = document.createElement('canvas'); c.width = 48; c.height = 48; const b = c.getContext('2d');
  b.fillStyle = '#74492a'; b.fillRect(0, 0, 48, 48);
  for (let i = 0; i < 140; i++) { const x = hash(i, 1, 91) * 48, y = hash(i, 2, 91) * 48, l = 4 + hash(i, 3, 91) * 12, k = hash(i, 4, 91);
    b.strokeStyle = k < 0.5 ? 'rgba(40,20,8,.35)' : 'rgba(170,120,75,.25)'; b.lineWidth = 1 + hash(i, 5, 91) * 1.5; b.beginPath(); b.moveTo(x, y); b.lineTo(x + (hash(i, 6, 91) - 0.5) * 2, y + l); b.stroke(); }
  barkPat = g.createPattern(c, 'repeat'); return barkPat;
}
// where the trunk splits: the trunk's bark and furrows run on up into the main limbs and slowly give way to the limbs' own,
// so there is no line across the tree where one drawing stops and the other starts
function blendFork(g, t, X, Y, P, segs, body, joints) {
  if (t.forkY === undefined || t.sp === 'pine' || t.sp === 'palm' || P < 4 || !t.barkG) return; const main = segs.filter(b => b.d === 0); if (!main.length) return;
  const chains = []; for (const b of main) { const c = chains[chains.length - 1], l = c && c[c.length - 1]; if (l && Math.abs(l.x1 - b.x0) < 0.01 && Math.abs(l.y1 - b.y0) < 0.01) c.push(b); else chains.push([b]); }
  const hw = trunkHalf(t, Math.max(0.01, t.s - t.forkY)), up = Math.max(4, hw * 3.2), dn = Math.max(2, hw * 1.2), x0 = X(t.cx - hw - up * 1.4), y0 = Y(t.forkY - up), w = Math.ceil((hw + up * 1.4) * 2 * P), h = Math.ceil((up + dn) * P); if (w < 4 || h < 4 || w * h > 4e6) return;
  const c = document.createElement('canvas'); c.width = w; c.height = h; const q = c.getContext('2d'); q.translate(-x0, -y0);
  // the shape: limbs above the split, and the trunk itself just below it
  q.fillStyle = '#000'; q.fill(body); q.fill(joints); q.beginPath(); for (let i = 0; i <= 8; i++) { const y = t.forkY + (dn + 0.5) * i / 8; q.lineTo(X(t.cx - trunkHalf(t, Math.max(0.01, t.s - y))), Y(y)); } for (let i = 8; i >= 0; i--) { const y = t.forkY + (dn + 0.5) * i / 8; q.lineTo(X(t.cx + trunkHalf(t, Math.max(0.01, t.s - y))), Y(y)); } q.closePath(); q.fill();
  // round off the crotches between limbs so they grow out of the trunk instead of being stuck on
  for (let i = 1; i < chains.length; i++) { const A = chains[i - 1][0], B = chains[i][0]; q.beginPath(); q.ellipse(X((A.x0 + B.x0) / 2), Y(t.forkY + 0.2), Math.abs(B.x0 - A.x0) * 0.5 * P + 1, hw * 0.55 * P, 0, 0, TAU); q.fill(); }
  q.globalCompositeOperation = 'source-atop'; q.fillStyle = t.barkG; q.fillRect(x0, y0, w, h);
  if (t.sp !== 'birch') { // each furrow of the trunk picks the limb above it and follows it up
    const nf = Math.round(t.w * 1.6), H = t.s - t.forkY, nc = chains.length;
    // a point along a limb: middle, direction and half-width at distance d from its base
    const at = (ch, d) => { let r = d; for (const b of ch) { const l = Math.hypot(b.x1 - b.x0, b.y1 - b.y0) || 1; if (r <= l || b === ch[ch.length - 1]) { const e = r / l; return [b.x0 + (b.x1 - b.x0) * e, b.y0 + (b.y1 - b.y0) * e, (b.x1 - b.x0) / l, (b.y1 - b.y0) / l, b.w0 + (b.w1 - b.w0) * Math.min(1, e)]; } r -= l; } };
    const line = (u, f, shift) => { const pos = (u + 1) / 2 * nc, ci = clamp(Math.floor(pos), 0, nc - 1), ch = chains[ci], v = (pos - ci - 0.5) * 1.6, J = hw * 1.9, yB = t.forkY + dn * 0.55, hB = trunkHalf(t, Math.max(0.01, t.s - yB)) * 0.92, wob = k => Math.sin(k * 0.9 * 30 / H + f * 2.1) * 0.25; q.beginPath();
      for (let y = t.forkY + dn + 1; y > yB; y -= 0.6) q.lineTo(X(t.cx + u * trunkHalf(t, Math.max(0.01, t.s - y)) * 0.92 + shift + wob(t.s - y)), Y(y));
      // sweep from straight up the trunk into the limb's own direction
      const [jx, jy, dx, dy, jw] = at(ch, J), sx = t.cx + u * hB + shift + wob(t.s - yB), ex = jx - dy * v * jw, ey = jy + dx * v * jw, k = Math.hypot(ex - sx, ey - yB) * 0.42; q.lineTo(X(sx), Y(yB)); q.bezierCurveTo(X(sx), Y(yB - k), X(ex - dx * k), Y(ey - dy * k), X(ex), Y(ey));
      for (let d = J + 0.7; d <= up * 1.6; d += 0.7) { const [lx, ly, ax, ay, lw] = at(ch, d), o = v * lw + Math.sin((d - J) * 0.8 + f * 2.1) * 0.14 * Math.min(1, (d - J) / 2); q.lineTo(X(lx - ay * o), Y(ly + ax * o)); } q.stroke(); };
    q.lineCap = 'round'; q.lineJoin = 'round'; q.strokeStyle = t.vr === 'beech' ? 'rgba(40,36,30,.14)' : 'rgba(30,15,5,.45)'; q.lineWidth = Math.max(1, P * 0.18); for (let f = 0; f < nf; f++) line((f + 0.5) / nf * 2 - 1, f, 0);
    q.strokeStyle = 'rgba(255,220,170,.12)'; for (let f = 0; f < nf; f += 2) line((f + 1) / nf * 2 - 1, f, 0.3); }
  // fade out going up into the limbs, and going down into the trunk
  q.globalCompositeOperation = 'destination-in'; const m = q.createLinearGradient(0, y0, 0, y0 + h), k = up / (up + dn); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(k * 0.55, 'rgba(0,0,0,.75)'); m.addColorStop(k * 0.8, '#000'); m.addColorStop(k + (1 - k) * 0.25, '#000'); m.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = m; q.fillRect(x0, y0, w, h);
  g.drawImage(c, x0, y0); c.width = c.height = 1;
}
// tapering, curving branches with bark like the trunk; snow lying along the tops in winter
function drawSkel(g, t, X, Y, P, sea, bare, maxD = 9) {
  const segs = t.skel.filter(b => (bare || b.d <= 1) && b.d <= maxD);
  const quad = (p, b, w0, w1, off0 = 0, off1 = 0) => {
    const dx = b.x1 - b.x0, dy = b.y1 - b.y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
    p.moveTo(X(b.x0 + nx * (w0 + off0)), Y(b.y0 + ny * (w0 + off0))); p.lineTo(X(b.x1 + nx * (w1 + off1)), Y(b.y1 + ny * (w1 + off1)));
    p.lineTo(X(b.x1 - nx * (w1 - off1)), Y(b.y1 - ny * (w1 - off1))); p.lineTo(X(b.x0 - nx * (w0 - off0)), Y(b.y0 - ny * (w0 - off0))); p.closePath();
  };
  // body: one shape with round joints, filled with bark
  const body = new Path2D(), joints = new Path2D();
  g.save(); if (t.forkY !== undefined && t.sp !== 'pine') { const hw = trunkHalf(t, Math.max(0.01, t.s - t.forkY - 0.5)) * 0.98, yy = Y(t.forkY + 0.5); g.beginPath(); g.rect(0, 0, g.canvas.width, g.canvas.height); g.rect(X(t.cx - hw), yy, hw * 2 * P, g.canvas.height - yy); g.clip('evenodd'); } // the limbs start where the trunk ends: nothing of theirs paints over the trunk below
  for (const b of segs) { const w0 = Math.max(b.w0, 0.45 / P), w1 = Math.max(b.w1, 0.45 / P); quad(body, b, w0, w1); joints.moveTo(X(b.x1) + w1 * P, Y(b.y1)); joints.arc(X(b.x1), Y(b.y1), w1 * P, 0, TAU); if (b.d > 0 || t.sp === 'pine') { joints.moveTo(X(b.x0) + w0 * P, Y(b.y0)); joints.arc(X(b.x0), Y(b.y0), w0 * P, 0, TAU); } } /* no round knob where a main limb leaves the trunk top: it poked out past the trunk's sides */
  g.fillStyle = t.vr === 'beech' ? '#7d7464' : t.vr === 'aspen' ? '#c9cebb' : t.sp === 'birch' ? '#e6e0d4' : (t.barkG && t.sp !== 'pine' ? t.barkG : t.limbC || (t.sp === 'pine' ? '#6b3a20' : '#6e4627')); g.fill(body); g.fill(joints); /* filled apart: as one path, opposite windings cut holes where limbs overlap */ // limbs take the trunk's own bark color (t.limbC), so the fork doesn't change texture
  limbBark(g, t, segs, X, Y, P); // bark.js
  // shading: sunlit on the upper-left side, shadow underneath, like the trunk's gradient
  const lit = new Path2D(), shade = new Path2D();
  for (const b of segs) {
    if (b.w0 < 0.12) continue;
    const dx = b.x1 - b.x0, dy = b.y1 - b.y0, l = Math.hypot(dx, dy) || 1; let nx = -dy / l, ny = dx / l;
    const up = (nx * -0.6 + ny * -0.8) > 0 ? 1 : -1;      // which side faces the light
    quad(lit, b, b.w0 * 0.35, b.w1 * 0.35, up * b.w0 * 0.45, up * b.w1 * 0.45);
    quad(shade, b, b.w0 * 0.3, b.w1 * 0.3, -up * b.w0 * 0.62, -up * b.w1 * 0.62);
  }
  g.fillStyle = 'rgba(190,140,95,.22)'; g.fill(lit);
  g.fillStyle = 'rgba(25,12,4,.28)'; g.fill(shade);
  // bark furrows running along the thick limbs, continuing the trunk's
  g.strokeStyle = t.sp === 'birch' ? 'rgba(0,0,0,0)' : t.vr === 'beech' ? 'rgba(40,36,30,.14)' : 'rgba(30,15,5,.4)'; g.lineWidth = Math.max(1, P * 0.16); g.lineCap = 'round'; g.lineJoin = 'round';
  const fur = new Path2D(); // the same gently wavy furrows as the trunk, carried along each thick limb
  for (const b of segs) { if (b.w0 < 0.45) continue; const dx = b.x1 - b.x0, dy = b.y1 - b.y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, n = Math.max(2, Math.round(b.w0 * 1.6)), st = Math.max(3, Math.round(l * 1.2));
    for (let f = 0; f < n; f++) { const u = ((f + 0.5) / n * 2 - 1) * 0.85;
      for (let i = 0; i <= st; i++) { const s = i / st, w = b.w0 + (b.w1 - b.w0) * s, wob = Math.sin(i * 0.9 + f * 2.1 + b.x0) * 0.22, px = b.x0 + dx * s + nx * (w * u + wob), py = b.y0 + dy * s + ny * (w * u + wob); if (i) fur.lineTo(X(px), Y(py)); else fur.moveTo(X(px), Y(py)); } } }
  g.stroke(fur);
  g.restore();
  blendFork(g, t, X, Y, P, segs, body, joints);
  const snowA = snowK(); if (snowA < 0.05) return;
  // snow: one soft, continuous ridge along the top of each branch (round ends merge into a smooth line)
  const ridge = (alpha, grow, col) => {
    g.strokeStyle = col; g.lineCap = 'round'; g.globalAlpha = alpha;
    for (const b of segs) {
      if (b.w0 < 0.08) continue;
      const dx = b.x1 - b.x0, dy = b.y1 - b.y0, l = Math.hypot(dx, dy) || 1, steep = Math.abs(dy / l);
      if (steep > 0.9) continue;
      let nx = -dy / l, ny = dx / l; if (ny > 0) { nx = -nx; ny = -ny; }
      const th = (Math.min(0.5, b.w0 * 0.9 + 0.08) * (1 - steep * 0.8) + grow);
      g.lineWidth = Math.max(1, th * P);
      const o0 = b.w0 * 0.75, o1 = b.w1 * 0.75;
      g.beginPath(); g.moveTo(X(b.x0 + nx * o0), Y(b.y0 + ny * o0)); g.lineTo(X(b.x1 + nx * o1), Y(b.y1 + ny * o1)); g.stroke();
    }
    g.globalAlpha = 1;
  };
  ridge(0.5 * snowA, 0.08, '#b9c6dc');      // soft blue edge
  ridge(snowA, 0, '#f6f9ff');           // the snow itself
}
function drawTrees(tx0, tx1) {
  const z = cam.z, sea = season(); let P = treePX();
  // the smaller in-between trees are drawn first, so the big ones stand in front
  const slots = treeSlots(tx0 + 10, tx1 - 10).sort((a, b) => (b % 1) - (a % 1));
  // a dense wood close up needs more picture memory than there is: paint it a step softer instead of throwing pictures away and starting over
  const offX = t => wsx(t.cx + t.rx * 1.5 + 9) < 0 || wsx(t.cx - t.rx * 1.5 - 9) > CW; { let a = 0; for (const g of slots) { const t = treeInfo(g); if (t && t.sp !== 'redwood' && !offX(t)) a += (t.rx * 3 + 14) * (t.ry * 1.7 + (t.s - t.cy) + 7); } const L = [16, 12, 8, 6, 4]; let i = L.indexOf(P); if (i < 0) i = 0; while (i < 4 && a * L[i] * L[i] > treeCap() * (L[i] > treeCapP ? 0.6 : 0.92)) i++; treeCapP = L[i] < P ? L[i] : 99; P = L[i]; }
  for (const g of slots) {
    const t = treeInfo(g); if (t && t.sp === 'redwood') continue; if (!t || (offX(t) && (!S.fall || S.fall.g !== g) && treeStage(t) !== 'log')) continue;
    const stg = treeStage(t);
    if (stg === 'log' || stg === 'gone') { const nt = nextTree(g, treeSt(g)); if (nt) { const sp = treeSprite(nt, sea, P); ctx.drawImage(sp.cv, wsx(sp.x0), wsy(sp.y0), (sp.x1 - sp.x0) * z, (sp.y1 - sp.y0) * z); } continue; }
    const sp = treeSprite(t, sea, P);
    if (stg === 'falling' && S.fall && S.fall.g === t.g) { drawFall(t, sp, z); continue; }
    if (wsx(sp.x1) < 0 || wsx(sp.x0) > CW) continue;
    ctx.drawImage(sp.cv, wsx(sp.x0), wsy(sp.y0), (sp.x1 - sp.x0) * z, (sp.y1 - sp.y0) * z);
    if (sea === 2) { const f = leafF(t); if (f > 0 && f < 1) drawFallingLeaves(t, z); }
  }
}
const LITTER_COL = ['#b5531c', '#d9782a', '#8a5a2b', '#a8471c', '#c99a3a', '#6d4a2a'];
function drawFallingLeaves(t, z) {
  for (let i = 0; i < 26; i++) {
    const p = (S.t * (0.05 + hash(t.g, i, 3) * 0.04) + hash(t.g, i, 4)) % 1;
    const x = t.cx + (hash(t.g, i, 5) - 0.5) * t.rx * 2 + Math.sin(S.t * 1.3 + i) * 1.4, y = t.cy + p * (t.s - t.cy);
    const sx = wsx(x), sy = wsy(y); if (sx < -20 || sx > CW + 20) continue;
    { const wt = waterTopAt(Math.floor(x)); if (wt !== null && y > wt) continue; }
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(S.t * 2 + i); ctx.fillStyle = LITTER_COL[i % 6];
    ctx.beginPath(); ctx.ellipse(0, 0, z * 0.45, z * 0.2, 0, 0, TAU); ctx.fill(); ctx.restore();
  }
}
function drawLitter(tx0, tx1) {
  if (!S.litter || !S.litter.size) return;
  const z = cam.z;
  for (const [x, a] of S.litter) {
    if (x < tx0 - 1 || x > tx1 + 1 || a < 0.04) continue;
    let y = surf(x) - 20; while (y < surf(x) + 4 && !SOLID[getT(x, y)]) y++;
    if (getT(x, y - 1) !== T.AIR) continue;
    const n = Math.min(10, Math.ceil(a * 7)), brown = clamp(1 - a, 0, 1);
    for (let i = 0; i < n; i++) {
      const lx = wsx(x + hash(x, i, 21) * 1.1), ly = wsy(y) + z * 0.08 - (i / n) * a * z * 0.35, c = hash(x, i, 22) < brown * 0.6 ? '#6d4a2a' : LITTER_COL[Math.floor(hash(x, i, 23) * 6)];
      ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(lx, ly, z * 0.34, z * 0.13, (hash(x, i, 24) - 0.5) * 0.9, 0, TAU); ctx.fill(); if (z > 10) { ctx.strokeStyle = 'rgba(60,30,10,.4)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(lx - z * 0.28, ly); ctx.lineTo(lx + z * 0.28, ly); ctx.stroke(); }
    }
  }
}
// ---------- ant hills: one grainy heap per entrance, following the ground ----------
let soilPat = null;
function soilPattern() {
  if (soilPat) return soilPat;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), img = g.createImageData(128, 128), d = new Uint32Array(img.data.buffer), col = [0, 0, 0];
  for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
    texColor(T.DIRT, x, y, col);
    const k = 1.14; // sun-dried soil is a little lighter
    d[y * 128 + x] = (255 << 24) | (clamp(col[2] * k | 0, 0, 255) << 16) | (clamp(col[1] * k | 0, 0, 255) << 8) | clamp(col[0] * k | 0, 0, 255);
  }
  g.putImageData(img, 0, 0);
  soilPat = ctx.createPattern(c, 'repeat');
  return soilPat;
}
function moundClusters() {
  const xs = Object.keys(S.mounds).map(Number).sort((a, b) => a - b), out = [];
  for (const x of xs) {
    const n = S.mounds[x], last = out[out.length - 1];
    if (last && x - last.x1 <= 5) { last.n += n; last.sx += x * n; last.x1 = x; }
    else out.push({ n, sx: x * n, x0: x, x1: x });
  }
  for (const m of out) {
    m.cx = m.sx / m.n;
    m.ex = null;
    for (let d = 0; d <= 7 && m.ex === null; d++) for (const x of [Math.round(m.cx) + d, Math.round(m.cx) - d]) {
      const t = getT(x, surf(x)); if ((t === T.AIR || t === T.WATER) && landTop(x) >= surf(x)) { m.ex = x; break; } // a door roofed over by a log has no crater on top
    }
  }
  return out;
}
const HILLS = []; // where each ant hill's surface is this frame, so a thatch dome can sit on it (thatch.js)
function drawMounds(tx0, tx1) {
  HILLS.length = 0; HILLS.m = S.mounds;
  const z = cam.z, pat = soilPattern();
  pat.setTransform(new DOMMatrix([z / 16, 0, 0, z / 16, wsx(0), wsy(0)]));
  for (const m of moundClusters()) {
    const h = Math.min(3.4, 0.5 + Math.sqrt(m.n) * 0.3), w = h * 2.6 + 1.2;
    if (m.cx + w < tx0 - 2 || m.cx - w > tx1 + 2) continue;
    const ex = m.ex !== null ? m.ex + 0.5 : null;
    // the hill lies on the ground as it is: over bumps, across narrow shafts, and sloping down off the end of a log instead of being cut off
    const gx0 = Math.floor(m.cx - w) - 7, gn = Math.ceil(w * 2) + 16, gl = [], cone = []; for (let i = 0; i < gn; i++) gl.push(groundLine(gx0 + i) + gtop(gx0 + i) - landTop(gx0 + i));
    for (let i = 0; i < gn; i++) { let v = 1e9; for (let d = -6; d <= 6; d++) if (gl[i + d] !== undefined) v = Math.min(v, gl[i + d] + Math.abs(d) * 0.75); cone.push(v); }
    const lerpAt = (A, X) => { const q = clamp(X - 0.5 - gx0, 0, gn - 1.001), i = Math.floor(q), t = q - i; return A[i] * (1 - t) + A[i + 1] * t; }, floorAt = X => lerpAt(gl, X);
    const surfAt = X => { const f = floorAt(X), u = Math.abs(X - m.cx) / w; return f + (lerpAt(cone, X) - f) * (1 - sstep(0.6, 1, u)); };
    const heap = X => {
      const u = (X - m.cx) / w; let hh = Math.abs(u) < 1 ? h * (0.5 + 0.5 * Math.cos(Math.PI * u)) : 0;
      if (ex !== null) { const c = Math.abs(X - ex); if (c < 1.8) hh *= 0.05 + 0.95 * sstep(0.35, 1.8, c); }
      return hh;
    };
    const step = 0.2, top = [];
    for (let X = m.cx - w; X <= m.cx + w + 1e-6; X += step) top.push([X, surfAt(X) - heap(X)]);
    ctx.beginPath();
    top.forEach(([X, Y], i) => i ? ctx.lineTo(wsx(X), wsy(Y)) : ctx.moveTo(wsx(X), wsy(Y)));
    for (let i = top.length - 1; i >= 0; i--) ctx.lineTo(wsx(top[i][0]), wsy(Math.max(floorAt(top[i][0] - 0.8), floorAt(top[i][0]), floorAt(top[i][0] + 0.8)) + 0.4)); // reaches behind the bumps, so no sky peeks through
    ctx.closePath();
    ctx.fillStyle = pat; ctx.fill();
    // soft light from above, shade at the base
    const lg = ctx.createLinearGradient(0, wsy(surfAt(m.cx) - h), 0, wsy(surfAt(m.cx) + 0.3));
    lg.addColorStop(0, 'rgba(255,230,190,.18)'); lg.addColorStop(1, 'rgba(40,20,5,.22)');
    ctx.fillStyle = lg; ctx.fill();
    // the hill is built from soil pellets the workers carried up, one by one
    if (z > 8) { ctx.save(); ctx.clip(); const np = Math.min(z > 24 ? 520 : 220, Math.round(w * h * (z > 24 ? 70 : 30)));
      for (let i = 0; i < np; i++) { const X = m.cx + (hash(m.x0, i, 11) * 2 - 1) * w, top2 = surfAt(X) - heap(X), Y = top2 + hash(m.x0, i, 12) * (floorAt(X) + 0.3 - top2), rr = z * (0.06 + hash(m.x0, i, 13) * 0.05), up = 1 - (Y - top2) / Math.max(0.3, surfAt(X) - top2 + 0.3);
        ctx.fillStyle = ['#8a5a32', '#a87446', '#c4925e', '#6e4426'][i % 4]; ctx.globalAlpha = 0.55 + up * 0.35; ctx.beginPath(); ctx.ellipse(wsx(X), wsy(Y), rr * 1.15, rr, 0, 0, 7); ctx.fill();
        if (z > 16) { ctx.fillStyle = 'rgba(255,232,196,.35)'; ctx.beginPath(); ctx.arc(wsx(X) - rr * 0.35, wsy(Y) - rr * 0.35, rr * 0.4, 0, 7); ctx.fill(); } }
      ctx.globalAlpha = 1; ctx.restore(); }
    // a few loose grains rolling down the sides
    if (z > 9) for (let i = 0; i < Math.min(40, m.n); i++) {
      const X = m.cx + (hash(m.x0, i, 5) * 2 - 1) * w * 0.95, Y = surfAt(X) - heap(X) - 0.04;
      ctx.fillStyle = ['#7d4f2a', '#c08a58', '#a87b52'][i % 3]; ctx.beginPath(); ctx.arc(wsx(X), wsy(Y), z * (0.05 + hash(m.x0, i, 7) * 0.05), 0, 7); ctx.fill();
    }
    snowOnHill(top, ex);
    HILLS.push({ x0: m.cx - w, x1: m.cx + w, cx: m.cx, w, ex, top, step });
    // the entrance hole at the bottom of the crater
    if (ex !== null) {
      const Y = surfAt(ex) - heap(ex);
      ctx.fillStyle = 'rgba(255,226,180,.28)'; ctx.beginPath(); ctx.ellipse(wsx(ex), wsy(Y - 0.02), z * 0.72, z * 0.3, 0, Math.PI, 0); ctx.fill(); // the lit crater rim
      const hg = ctx.createRadialGradient(wsx(ex), wsy(Y + 0.08), 1, wsx(ex), wsy(Y + 0.08), z * 0.5); hg.addColorStop(0, '#0c0704'); hg.addColorStop(0.7, '#24160c'); hg.addColorStop(1, 'rgba(60,36,18,.9)');
      ctx.fillStyle = hg; ctx.beginPath(); ctx.ellipse(wsx(ex), wsy(Y + 0.05), z * 0.5, z * 0.2, 0, 0, 7); ctx.fill();
    }
  }
}

// a termite mound: one tall, fluted clay spire with buttresses, pits and vent holes, built over the mound tiles
const termSpr = new Map();
function drawTermiteMounds(tx0, tx1) {
  if (cam.z < 3) return; const z = cam.z, P = z > 40 ? 32 : z > 22 ? 20 : Math.min(12, Math.max(4, Math.round(z)));
  for (const n of nestsNear((tx0 + tx1) / 2, (tx1 - tx0) / 2 + 20)) { if (n.type !== 'termite' || n.fx < tx0 - 10 || n.fx > tx1 + 10) continue;
    const hs = []; let any = 0; for (let c = -7; c <= 7; c++) { const x = n.fx + c, s = surf(x); let h = 0; while (h < 14 && getT(x, s - h - 1) === T.MOUND) h++; hs.push(h); any += h; }
    if (!any) continue;
    const L = lightCode(), key = n.r + '|' + hs.join(',') + '|' + P + '|' + L + '|' + Math.round(snowDeep() * 12); let sp = termSpr.get(key);
    if (!sp) { sp = termiteSprite(n, hs, P, L); if (sp.pts) termiteSnow(sp, n, P, L); termSpr.set(key, sp); if (termSpr.size > 24) termSpr.delete(termSpr.keys().next().value); }
    ctx.drawImage(sp.cv, wsx(sp.x0), wsy(sp.y0), (sp.x1 - sp.x0) * z, (sp.y1 - sp.y0) * z); }
}
function termiteSnow(sp, n, P, L) {
  const cv = document.createElement('canvas'), pts = sp.pts; cv.width = sp.cv.width; cv.height = sp.cv.height; const g = cv.getContext('2d'), X = x => (x - sp.x0) * P, Y = y => (y - sp.y0) * P;
  { const th = Math.min(0.5, snowDeep() * 0.85); if (th > 0.03) { // one soft blanket: deep on the flat crown, thin on the steep sides, with drips along its lower edge
    const N = pts.length, hi = [], lo = []; for (let i = 0; i < N; i++) { const a = pts[Math.max(0, i - 4)], b = pts[Math.min(N - 1, i + 4)], sl = Math.abs((b[1] - a[1]) / (b[0] - a[0] || 1)), up = clamp((pts[i][2] - pts[i][1]) / 1.2, 0, 1), k = clamp(1.15 - sl * 0.2, 0.3, 1) * up; hi.push(th * k); lo.push((th * 0.9 + 0.1) * k * (0.65 + 0.8 * vn1(pts[i][0] * 2.6, n.r + 5)) + (sl > 1 ? 0.12 * up * vn1(pts[i][0] * 6, n.r + 8) : 0)); }
    const nx = i => { const a = pts[Math.max(0, i - 3)], b = pts[Math.min(N - 1, i + 3)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [dy / l, -dx / l]; }, path = () => { g.beginPath(); for (let i = 0; i < N; i++) { const [a, b] = nx(i); g.lineTo(X(pts[i][0] + a * hi[i]), Y(pts[i][1] + b * hi[i])); } for (let i = N - 1; i >= 0; i--) { const [a, b] = nx(i); g.lineTo(X(pts[i][0] - a * lo[i]), Y(pts[i][1] - b * lo[i])); } g.closePath(); };
    g.lineJoin = 'round'; path(); g.fillStyle = '#f4f8fe'; g.fill(); g.save(); g.clip(); g.strokeStyle = 'rgba(160,184,220,.5)'; g.lineWidth = Math.max(1, P * 0.13); g.beginPath(); for (let i = 0; i < N; i++) { const [a, b] = nx(i); g.lineTo(X(pts[i][0] - a * lo[i]), Y(pts[i][1] - b * lo[i])); } g.stroke(); g.restore(); path(); g.strokeStyle = 'rgba(130,156,196,.5)'; g.lineWidth = Math.max(0.7, P * 0.03); g.stroke(); } }
  nightTint(g, cv.width, cv.height, L); sp.cv.getContext('2d').drawImage(cv, 0, 0);
}
function termiteSprite(n, hs, P, L) {
  const x0 = n.fx - 8, x1 = n.fx + 9, top = Math.max(...hs), y0 = n.s - top - 2, y1 = n.s + 2;
  const cv = document.createElement('canvas'); cv.width = (x1 - x0) * P; cv.height = (y1 - y0) * P;
  const g = cv.getContext('2d'), X = x => (x - x0) * P, Y = y => (y - y0) * P, r = k => hash(n.r, k, 977);
  const sAt = x => { const i = Math.floor(x - 0.5), u = x - 0.5 - i; return surf(i) * (1 - u) + surf(i + 1) * u; };
  // height at any x: each column's top with steep, slightly flared sides, plus lumps and a couple of side turrets
  const H = x => { let h = 0; for (let c = 0; c < hs.length; c++) { if (!hs[c]) continue; const d = Math.abs(x - (n.fx - 7 + c + 0.5)); h = Math.max(h, hs[c] + 0.35 - 1.5 * Math.pow(d, 1.45)); }
    return h > 0 ? h + (vn1(x * 1.7, n.r * 7 + 3) - 0.5) * 0.5 * Math.min(1, h / 2) : 0; };
  const pts = []; for (let x = x0 + 0.5; x <= x1 - 0.5; x += 0.12) { const h = H(x); if (h > 0.02) pts.push([x, sAt(x) - h, sAt(x)]); }
  if (pts.length < 3) return { cv, x0, y0, x1, y1 };
  const outline = () => { g.beginPath(); g.moveTo(X(pts[0][0] - 0.3), Y(pts[0][2] + 0.25)); for (const q of pts) g.lineTo(X(q[0]), Y(q[1])); g.lineTo(X(pts[pts.length - 1][0] + 0.3), Y(pts[pts.length - 1][2] + 0.25)); for (let i = pts.length - 1; i >= 0; i--) g.lineTo(X(pts[i][0]), Y(pts[i][2] + 0.25)); g.closePath(); };
  const lx = pts[0][0], rx = pts[pts.length - 1][0], peak = Math.min(...pts.map(q => q[1]));
  // ground shadow
  g.fillStyle = 'rgba(20,12,4,.3)'; g.beginPath(); g.ellipse(X((lx + rx) / 2 + 0.4), Y(n.s + 0.1), (rx - lx) * 0.62 * P, 0.38 * P, 0, 0, TAU); g.fill();
  outline();
  const gh = g.createLinearGradient(X(lx), 0, X(rx), 0); gh.addColorStop(0, '#d9a16a'); gh.addColorStop(0.45, '#c07a44'); gh.addColorStop(1, '#8a4e26');
  g.fillStyle = gh; g.fill(); g.save(); g.clip();
  const gv = g.createLinearGradient(0, Y(peak), 0, Y(n.s + 0.3)); gv.addColorStop(0, 'rgba(255,230,190,.16)'); gv.addColorStop(0.7, 'rgba(0,0,0,0)'); gv.addColorStop(1, 'rgba(50,22,6,.4)'); g.fillStyle = gv; g.fillRect(0, 0, cv.width, cv.height);
  // mud layers laid down in bands as the termites build up
  for (let yy = n.s; yy > peak; yy -= 0.38 + r(Math.round(yy * 10)) * 0.25) { g.strokeStyle = 'rgba(90,40,12,.16)'; g.lineWidth = Math.max(1, P * 0.05); g.beginPath(); for (let x = lx; x <= rx; x += 0.25) { const y = yy + (vn1(x * 2.3, Math.round(yy * 13)) - 0.5) * 0.12; x === lx ? g.moveTo(X(x), Y(y)) : g.lineTo(X(x), Y(y)); } g.stroke(); }
  // vertical flutes and buttress ridges running up the spire
  const nf = Math.round((rx - lx) * 1.4);
  for (let i = 0; i <= nf; i++) { const fx = lx + (i + 0.3 + r(10 + i) * 0.4) / (nf + 1) * (rx - lx), ft = sAt(fx) - H(fx); if (H(fx) < 0.6) continue;
    const path = () => { g.beginPath(); g.moveTo(X(fx), Y(sAt(fx) + 0.2)); g.bezierCurveTo(X(fx + (r(20 + i) - 0.5) * 0.4), Y(sAt(fx) - H(fx) * 0.4), X(fx + (fx - (lx + rx) / 2) * -0.08), Y(ft + H(fx) * 0.25), X(fx + (fx - (lx + rx) / 2) * -0.1), Y(ft + 0.15)); };
    const fw = 0.4 + r(30 + i) * 0.9; path(); g.strokeStyle = `rgba(70,30,8,${(0.2 + r(35 + i) * 0.3).toFixed(2)})`; g.lineWidth = Math.max(1, P * 0.1 * fw); g.stroke(); g.save(); g.translate(-Math.max(1, P * 0.08), 0); path(); g.strokeStyle = 'rgba(255,225,180,.2)'; g.lineWidth = Math.max(1, P * 0.06); g.stroke(); g.restore(); }
  // clay pellets, pits and a few vent holes
  const np = Math.round((rx - lx) * top * (P >= 20 ? 26 : 10));
  for (let i = 0; i < np; i++) { const x = lx + r(100 + i) * (rx - lx), h = H(x); if (h < 0.2) continue; const y = sAt(x) - r(200 + i) * h, rr = (0.05 + r(300 + i) * 0.06) * P;
    g.fillStyle = r(400 + i) < 0.5 ? 'rgba(232,184,130,.32)' : 'rgba(90,42,14,.3)'; g.beginPath(); g.ellipse(X(x), Y(y), rr * 1.3, rr, 0, 0, TAU); g.fill(); }
  for (let i = 0; i < Math.round(top * 2.5); i++) { const x = lx + (0.15 + r(500 + i) * 0.7) * (rx - lx), h = H(x); if (h < 0.8) continue; const y = sAt(x) - (0.15 + r(600 + i) * 0.8) * h, rr = (0.07 + r(700 + i) * 0.08) * P;
    g.fillStyle = 'rgba(255,220,170,.25)'; g.beginPath(); g.ellipse(X(x), Y(y) + rr * 0.4, rr * 1.2, rr, 0, 0, TAU); g.fill(); g.fillStyle = '#2a1408'; g.beginPath(); g.ellipse(X(x), Y(y), rr, rr * 0.8, 0, 0, TAU); g.fill(); }
  // sunny left edge, shaded right side
  const gs = g.createLinearGradient(X(lx), 0, X(rx), 0); gs.addColorStop(0, 'rgba(255,236,200,.22)'); gs.addColorStop(0.2, 'rgba(0,0,0,0)'); gs.addColorStop(0.75, 'rgba(0,0,0,0)'); gs.addColorStop(1, 'rgba(40,16,4,.35)'); g.fillStyle = gs; g.fillRect(0, 0, cv.width, cv.height);
  g.restore();
  outline(); g.strokeStyle = 'rgba(70,30,8,.5)'; g.lineWidth = Math.max(1, P * 0.05); g.stroke();
  // snow caught on top
  // its snow goes on afterwards (termiteSnow), so the mound's own color never stains it
  // crumbs and grass tufts at the foot
  for (let i = 0; i < 18; i++) { const x = lx - 0.6 + r(800 + i) * (rx - lx + 1.2), y = sAt(x) + 0.12; g.fillStyle = ['#b07040', '#8a5228', '#d09a64'][i % 3]; g.beginPath(); g.ellipse(X(x), Y(y), P * 0.08, P * 0.06, 0, 0, TAU); g.fill(); }
  g.strokeStyle = '#4f8a34'; g.lineWidth = Math.max(1, P * 0.05); for (let i = 0; i < 10; i++) { const x = (i < 5 ? lx - 0.5 : rx - 0.4) + r(900 + i) * 0.9, y = sAt(x) + 0.15; for (let b = -1; b <= 1; b++) { g.beginPath(); g.moveTo(X(x), Y(y)); g.quadraticCurveTo(X(x + b * 0.1), Y(y - 0.25), X(x + b * 0.22), Y(y - 0.4 - r(950 + i) * 0.2)); g.stroke(); } }
  nightTint(g, cv.width, cv.height, L);
  return { cv, x0, y0, x1, y1, pts };
}

// a palm: a ringed trunk and a fan of arching fronds
function drawPalm(g, t, X, Y, P) {
  const rnd = k => hash(Math.floor(t.g * 4), k, 881), top = t.s - t.fork, cx = t.cx;
  g.strokeStyle = 'rgba(40,24,10,.45)'; g.lineWidth = Math.max(1, P * 0.12); // leaf scars ringing the trunk
  for (let up = 1; up < t.fork - 0.5; up += 0.9) { const hw = trunkHalf(t, up); g.beginPath(); g.moveTo(X(cx - hw), Y(t.s - up)); g.quadraticCurveTo(X(cx), Y(t.s - up + 0.25), X(cx + hw), Y(t.s - up)); g.stroke(); }
  for (let k = 0; k < 3; k++) { g.fillStyle = k % 2 ? '#5a3a1a' : '#6e4a22'; g.beginPath(); g.arc(X(cx + (k - 1) * 0.45), Y(top + 0.6), P * 0.42, 0, TAU); g.fill(); } // coconuts
  const n = 9 + Math.floor(rnd(1) * 4);
  for (let i = 0; i < n; i++) { // fronds: a stem arching out and down, leaflets along both sides
    const a = -Math.PI / 2 + (i / (n - 1) - 0.5) * 3.4 + (rnd(10 + i) - 0.5) * 0.25, len = t.rx * (0.75 + rnd(30 + i) * 0.35), droop = 0.45 + Math.abs(Math.cos(a)) * 0.55;
    const pts = []; for (let k = 0; k <= 10; k++) { const u = k / 10; pts.push([cx + Math.cos(a) * len * u, top + Math.sin(a) * len * u + droop * len * u * u * 0.6]); }
    g.strokeStyle = '#4a6a24'; g.lineWidth = Math.max(1, P * 0.14); g.beginPath(); pts.forEach(([x, y], k) => k ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))); g.stroke();
    g.fillStyle = i % 3 === 0 ? '#1f6a2c' : i % 3 === 1 ? '#2e8a38' : '#3f9e44';
    for (let k = 1; k < 10; k++) { const [x0, y0] = pts[k], [x1, y1] = pts[k + 1], dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, ll = (1 - k / 11) * 1.6 + 0.4;
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(X(x0), Y(y0)); g.quadraticCurveTo(X(x0 + nx * s * ll * 0.5 + dx * 0.3), Y(y0 + ny * s * ll * 0.5 + dy * 0.3 + 0.2), X(x0 + nx * s * ll * 0.35 + dx * 0.9), Y(y0 + ny * s * ll * 0.35 + 0.7)); g.lineTo(X(x0 + dx * 0.4), Y(y0 + dy * 0.4)); g.closePath(); g.fill(); } }
  }
}
// lianas and vines hanging from a jungle crown
function drawLianas(g, t, X, Y, P) {
  const rnd = k => hash(Math.floor(t.g * 4), k, 883), n = 5 + Math.floor(rnd(1) * 5);
  for (let i = 0; i < n; i++) {
    const x0 = t.cx + (rnd(10 + i) - 0.5) * t.rx * 1.6, y0 = t.cy + t.ry * (0.4 + rnd(20 + i) * 0.5), len = t.H * (0.18 + rnd(30 + i) * 0.35), sw = (rnd(40 + i) - 0.5) * 3;
    g.strokeStyle = rnd(50 + i) < 0.5 ? '#3f5a22' : '#58702c'; g.lineWidth = Math.max(1, P * (0.1 + rnd(60 + i) * 0.1));
    g.beginPath(); g.moveTo(X(x0), Y(y0)); g.bezierCurveTo(X(x0 + sw), Y(y0 + len * 0.4), X(x0 - sw * 0.6), Y(y0 + len * 0.75), X(x0 + sw * 0.3), Y(y0 + len)); g.stroke();
    g.fillStyle = '#3f8a34';
    for (let k = 1; k < 8; k++) { const u = k / 8, xx = x0 + sw * (3 * u * (1 - u) * (1 - u) - 1.8 * u * u * (1 - u) + 0.3 * u * u * u), yy = y0 + len * u; if (rnd(70 + i * 9 + k) < 0.4) continue;
      g.beginPath(); g.ellipse(X(xx + (k % 2 ? 0.3 : -0.3)), Y(yy), P * 0.35, P * 0.18, k % 2 ? 0.6 : -0.6, 0, TAU); g.fill(); }
  }
}

// a willow: long, thin leafy strands hanging from the crown in a soft curtain
function drawWillow(g, t, X, Y, P, pal, f) {
  const rnd = k => hash(Math.floor(t.g * 4), k, 885), n = Math.round(26 * f);
  for (let i = 0; i < n; i++) {
    const x0 = t.cx + (rnd(10 + i) - 0.5) * t.rx * 1.9, y0 = t.cy + t.ry * (0.1 + rnd(20 + i) * 0.6), len = t.H * (0.25 + rnd(30 + i) * 0.3), sw = (rnd(40 + i) - 0.5) * 1.2;
    g.strokeStyle = pal[1 + (i % 3)]; g.lineWidth = Math.max(1, P * 0.12);
    g.beginPath(); g.moveTo(X(x0), Y(y0)); g.quadraticCurveTo(X(x0 + sw), Y(y0 + len * 0.6), X(x0 + sw * 0.4), Y(y0 + len)); g.stroke();
    g.fillStyle = pal[2 + (i % 2)];
    for (let k = 1; k < 9; k++) { const u = k / 9, xx = x0 + sw * 2 * u * (1 - u) + sw * 0.4 * u * u, yy = y0 + len * u;
      g.beginPath(); g.ellipse(X(xx + (k % 2 ? 0.22 : -0.22)), Y(yy), P * 0.3, P * 0.12, k % 2 ? 1.2 : -1.2, 0, TAU); g.fill(); }
  }
}
