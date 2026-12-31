// volume.js — trees and bushes get a rounded, sun-lit look: light from where the sun is (morning left, noon above,
// afternoon right, a faint moon at night), shade on the far side and underneath, and soft shadows on the ground.
'use strict';
// -1 = sun on the left (morning), 0 = high (midday), 1 = on the right (afternoon), 'n' = night
// 'n1'..'n4' = deepening dusk/night (pictures dim in four steps instead of all at once)
function lightCode() { const t = tod(), nk = nightK(); if (lightOn()) return t < 0.22 || t > 0.97 ? -1 : t < 0.46 ? 0 : 1; /* night falls on everything through light.js */ if (nk >= 0.12) return 'n' + Math.min(4, Math.ceil(nk * 4)); return t < 0.22 ? -1 : t < 0.46 ? 0 : 1; }
const isNightCode = L => typeof L === 'string';

// shade a leafy mass already painted on g: highlight on the sunny upper side, shadow on the far lower side.
// blobs are ellipses in canvas pixels: [x, y, rx, ry]
function crownVolume(g, blobs, L, strength = 1) {
  if (!blobs.length) return;
  const night = isNightCode(L), lx = night ? 0 : L;
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const [x, y, rx, ry] of blobs) { x0 = Math.min(x0, x - rx); y0 = Math.min(y0, y - ry); x1 = Math.max(x1, x + rx); y1 = Math.max(y1, y + ry); }
  g.save(); g.globalCompositeOperation = 'source-atop';
  // the whole crown: darker underneath and on the side away from the light
  const w = x1 - x0, h = y1 - y0, gx0 = (x0 + x1) / 2 - lx * w * 0.5, gy0 = y0, gx1 = (x0 + x1) / 2 + lx * w * 0.5, gy1 = y1;
  const gr = g.createLinearGradient(gx0, gy0, gx1, gy1);
  gr.addColorStop(0, night ? 'rgba(160,180,255,0.05)' : `rgba(255,246,200,${0.24 * strength})`); gr.addColorStop(0.5, 'rgba(0,0,0,0)'); gr.addColorStop(1, `rgba(8,24,12,${(night ? 0.2 : 0.46) * strength})`);
  g.fillStyle = gr; g.beginPath(); for (const [x, y, rx, ry] of blobs) { g.moveTo(x + rx * 1.3 + 3, y); g.ellipse(x, y, rx * 1.3 + 3, ry * 1.3 + 3, 0, 0, TAU); } g.fill(); // follows the leaves, so it never ends in a straight line
  // each clump: round, lit on its sunny shoulder
  if (!night) for (const [x, y, rx, ry] of blobs) {
    const r = Math.max(rx, ry) * 1.15, hx = x + lx * rx * 0.4 - (lx === 0 ? rx * 0.15 : 0), hy = y - ry * 0.45;
    const rg = g.createRadialGradient(hx, hy, r * 0.05, x, y, r);
    rg.addColorStop(0, `rgba(255,250,205,${0.24 * strength})`); rg.addColorStop(0.55, 'rgba(255,255,255,0)'); rg.addColorStop(1, `rgba(6,24,14,${0.3 * strength})`);
    g.fillStyle = rg; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill();
  }
  g.restore();
}
// a round trunk: lit edge toward the sun, the other edge in shade, and the shadow of the crown at the top
function trunkVolume(g, cxPx, halfPx, topPx, basePx, L, crownShade) {
  const night = isNightCode(L), lx = night ? 0 : L;
  g.save(); g.globalCompositeOperation = 'source-atop';
  const gr = g.createLinearGradient(cxPx - halfPx, 0, cxPx + halfPx, 0), lit = night ? 'rgba(150,170,230,.06)' : 'rgba(255,230,180,.22)', dk = night ? 'rgba(0,0,10,.3)' : 'rgba(10,5,0,.32)';
  if (lx < 0) { gr.addColorStop(0, lit); gr.addColorStop(0.45, 'rgba(0,0,0,0)'); gr.addColorStop(1, dk); }
  else if (lx > 0) { gr.addColorStop(0, dk); gr.addColorStop(0.55, 'rgba(0,0,0,0)'); gr.addColorStop(1, lit); }
  else { gr.addColorStop(0, dk); gr.addColorStop(0.4, 'rgba(0,0,0,0)'); gr.addColorStop(0.6, 'rgba(0,0,0,0)'); gr.addColorStop(1, dk); }
  g.fillStyle = gr; g.fillRect(cxPx - halfPx * 1.6, topPx, halfPx * 3.2, basePx - topPx);
  if (crownShade) { const sh = g.createLinearGradient(0, topPx, 0, topPx + (basePx - topPx) * 0.35); sh.addColorStop(0, 'rgba(10,8,4,.22)'); sh.addColorStop(1, 'rgba(10,8,4,0)'); g.fillStyle = sh; g.fillRect(cxPx - halfPx * 1.6, topPx, halfPx * 3.2, (basePx - topPx) * 0.35); }
  g.restore();
}

// soft shadows of crowns and bushes on the ground, opposite the sun (drawn over the soil, under the grass)
function drawGroundShade(tx0, tx1) {
  const L = lightCode(); if (isNightCode(L) || S.rain || snowDeep()) return; // on snow these would show as square gray patches
  const day = 1 - nightK() / 0.12; if (day <= 0) return;
  const z = cam.z, lx = L;
  const col = x => bigGround(x); // the ground itself, not a termite mound standing on it
  ctx.save(); ctx.fillStyle = '#0a1a0a';
  const shade = (cx, half, k) => {
    const c0 = cx - lx * half * 0.35;
    for (let x = Math.floor(c0 - half); x <= Math.ceil(c0 + half); x++) {
      if (x < tx0 - 1 || x > tx1 + 1) continue;
      const d = (x + 0.5 - c0) / half; if (Math.abs(d) >= 1) continue;
      const a = k * (1 - d * d) * day; if (a < 0.01) continue;
      const sy = col(x); if (getT(x, sy - 1) !== T.AIR && getT(x, sy - 1) !== T.LEAF) continue;
      ctx.globalAlpha = a; ctx.fillRect(wsx(x), wsy(sy - 0.08), z + 0.5, z * 0.32);
      ctx.globalAlpha = a * 0.45; ctx.fillRect(wsx(x), wsy(sy + 0.24), z + 0.5, z * 0.4);
    }
  };
  for (const g of treeSlots(tx0 - 20, tx1 + 20)) { const tr = treeInfo(g); if (!tr) continue; const stg = treeStage(tr); if (stg !== 'alive' && stg !== 'sick') continue;
    const lf = tr.sp === 'pine' ? 1 : leafF(tr); shade(tr.cx, tr.rx * 1.05, 0.1 + 0.22 * lf); }
  for (const j of bushSlots(tx0, tx1)) { const b = bushInfo(j); if (!b) continue; const st = bushSt(j); if (st && (st.stage === 'gone' || st.stage === 'dead')) continue;
    shade(b.cx, b.hw * 1.2, b.sp === 'fern' ? 0.12 : 0.26 * (1 - bareK() * 0.7)); }
  ctx.restore(); ctx.globalAlpha = 1;
}

// moonlight: the whole picture sinks into blue shadow at night
function nightTint(g, w, h, L) { if (!isNightCode(L)) return; const lv = +L.slice(1) / 4; g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(${Math.round(40 - lv * 28)},${Math.round(26 - lv * 8)},${Math.round(40 + lv * 8)},${(0.12 + lv * 0.3).toFixed(2)})`; g.fillRect(0, 0, w, h); g.restore(); }

// a few soft, blurred grass clumps just in front of the play area: they slide past a little faster when you scroll
function drawForeground() {
  if (!S || S.demo || cam.z < 6 || cam.z > 40 || !S.cfg || S.cfgNoFg || (typeof skyVisible === 'function' && !skyVisible())) return;
  const q = nightStep();
  cachedLayer(3, ['fg', cam.z.toFixed(2), Math.round(autK() * 10), Math.round(snowK() * 5), W.landV || 0].join('|'), [() => drawForegroundRaw(false), () => drawForegroundRaw(true), q], cam.z, cam.z);
}
function drawForegroundRaw(night) {
  // tufts stand on the ground they grow from and move with it: a faster 'parallax' speed made them slide over the
  // terrain and sink into or float above slopes and dunes
  const f = 1, z = cam.z, aK = autK(), sK = snowK();
  const col = night ? 'rgba(8,14,26,.55)' : `rgba(${Math.round(30 + aK * 40)},${Math.round(62 - aK * 10)},${Math.round(28)},.5)`;
  const spacing = 9, wx0 = Math.floor(((0 - CW / 2) / (z * f) + cam.x) / spacing) - 1, wx1 = Math.ceil(((CW - CW / 2) / (z * f) + cam.x) / spacing) + 1;
  ctx.save();
  for (let i = wx0; i <= wx1; i++) {
    if (hash(i, 1, 977) < 0.45) continue;
    const wx = i * spacing + hash(i, 2, 977) * spacing, sx = (wx - cam.x) * z * f + CW / 2, gy = typeof bigGround === "function" ? bigGround(Math.round(wx)) : landTop(wx);
    const sy = wsy(gy) + z * 0.2; if (sy < -20 || sy > CHh + 40) continue;
    const h = z * (1.4 + hash(i, 3, 977) * 1.6), n = 6 + Math.floor(hash(i, 4, 977) * 6);
    // crisp blades close to the eye: dark at the foot, a lit edge along one side
    for (let k = 0; k < n; k++) { const bx = sx + (k - n / 2) * z * 0.2 + (hash(i, k + 10, 977) - 0.5) * z * 0.3, bh = h * (0.5 + hash(i, k + 30, 977) * 0.6), lean = (hash(i, k + 50, 977) - 0.5) * z * 1.1, w = z * (0.1 + hash(i, k + 70, 977) * 0.07), y0 = sy + z * 0.12, g = ctx.createLinearGradient(0, y0, 0, sy - bh); g.addColorStop(0, mixHex('#16351c', '#4a3a1c', aK)); g.addColorStop(0.55, mixHex('#2c6a30', '#8a7434', aK)); g.addColorStop(1, mixHex('#5a9c48', '#b89c50', aK)); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(bx - w, y0); ctx.quadraticCurveTo(bx + lean * 0.15 - w, sy - bh * 0.55, bx + lean, sy - bh); ctx.quadraticCurveTo(bx + lean * 0.15 + w, sy - bh * 0.5, bx + w, y0); ctx.fill();
      ctx.strokeStyle = 'rgba(206,240,150,.4)'; ctx.lineWidth = Math.max(0.7, z * 0.035); ctx.beginPath(); ctx.moveTo(bx - w * 0.8, y0 - bh * 0.15); ctx.quadraticCurveTo(bx + lean * 0.15 - w * 0.9, sy - bh * 0.55, bx + lean, sy - bh); ctx.stroke(); }
    if (sK > 0.4) { ctx.fillStyle = `rgba(240,245,255,${(sK * 0.45).toFixed(2)})`; ctx.beginPath(); ctx.ellipse(sx, sy + z * 0.05, n * z * 0.11, z * 0.18, 0, 0, TAU); ctx.fill(); }
  }
  ctx.restore();
}
