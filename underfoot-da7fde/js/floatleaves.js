// floatleaves.js — autumn leaves that land on ponds float, drift with the wind, pile up along the shore,
// make a mat that ants can walk across, then soak through and sink to rot on the bottom.
'use strict';
const FLOAT_MAX = 70, FLOAT_LIFE = 2.6; // leaves on the water at once; days before one soaks through and sinks
const FLOAT_COL = ['#d8402c', '#e8a33a', '#b5531c', '#c99a3a', '#a8471c', '#e07a2a'];

// the top water row of a column (open air above it), or null
function waterTopAt(x) {
  const s = surf(x);
  for (let y = s - 30; y <= s + 2; y++) if (mAt(x, y) > 0.12 && getT(x, y - 1) === T.AIR && mAt(x, y - 1) < 0.12) return y;
  return null;
}
// screen-independent: where the water surface sits inside that row
function waterSurfY(x, y) { return y + (1 - clamp(mAt(x, y), 0, 1)); }

function floatTick() {
  S.floats ||= [];
  const sea = season(), windy = !!S.wind, F = S.floats;
  // new leaves land on the water: in autumn under trees, or anywhere on a windy autumn day
  if (sea === 2 && F.length < FLOAT_MAX) {
    const tries = windy ? 4 : 2;
    for (let i = 0; i < tries; i++) {
      const x = Math.round((R() < 0.6 ? cam.x : S.home.x) + (R() - 0.5) * 160), y = waterTopAt(x);
      if (y === null) continue;
      let tree = false; if (!windy) for (const g of treeSlots(x - 30, x + 30)) { const t = treeInfo(g); if (t && Math.abs(t.cx - x) < t.rx + 18 && leafF(t) > 0 && leafF(t) < 1) { tree = true; break; } }
      if (!windy && !tree) continue;
      if (R() > (windy ? 0.7 : 0.35)) continue;
      F.push({ x: x + R(), y, t0: S.t, c: Math.floor(R() * FLOAT_COL.length), r: (R() - 0.5) * 1.2, s: R() * 100 });
      if (!S.floatTip && Math.abs(x - cam.x) < 60) { S.floatTip = 1; toast('Autumn leaves are landing on the water and floating. A thick mat of them is a bridge your ants can walk across.', 'fact', 'leafraft', { x, y: y - 1 }); }
    }
  }
  // drift, pile up at the shore, soak and sink
  const keep = [];
  for (const f of F) {
    const fx = Math.floor(f.x);
    if (S.t - f.t0 > DAY * FLOAT_LIFE || waterTopAt(fx) === null || (sea === 3 && R() < 0.02)) { // sunk, or the pond dried up under it
      S.litter ||= new Map(); S.litter.set(fx, Math.min(1.6, (S.litter.get(fx) || 0) + 0.03));
      continue;
    }
    const push = (windy ? S.wind.dir * 0.28 : 0) + Math.sin(S.t * 0.25 + f.s) * 0.06;
    const nx = f.x + push, nfx = Math.floor(nx), ny = waterTopAt(nfx);
    if (ny !== null && Math.abs(ny - f.y) <= 1) { f.x = nx; f.y = ny; f.shore = false; }
    else f.shore = true; // jammed against the bank: leaves pile up here
    f.y = waterTopAt(Math.floor(f.x)) ?? f.y;
    keep.push(f);
  }
  S.floats = keep;
  // a leaf mat: ants can stand on the water above any floating leaf (not enemies)
  S.rafts = new Set(); for (const f of keep) S.rafts.add(K(Math.floor(f.x), f.y - 1));
  if (keep.length) unlock('leafraft', 0.05);
}

function drawFloats(tx0, tx1) {
  if (!S.floats || !S.floats.length) return;
  const z = cam.z;
  for (const f of S.floats) {
    if (f.x < tx0 - 2 || f.x > tx1 + 2) continue;
    const fx = Math.floor(f.x), age = (S.t - f.t0) / (DAY * FLOAT_LIFE), soak = clamp((age - 0.6) / 0.4, 0, 1);
    const sx = wsx(f.x), sy = wsy(waterSurfY(fx, f.y)) + Math.sin(S.t * 1.6 + f.s) * z * 0.03 + soak * z * 0.12;
    const col = mixHex(FLOAT_COL[f.c], '#5a4128', Math.min(1, age * 0.9));
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(f.r + Math.sin(S.t * 0.7 + f.s) * 0.08); ctx.globalAlpha = 1 - soak * 0.55;
    // a soft ripple ring now and then
    const rp = (S.t * 0.5 + f.s) % 3; if (rp < 1 && z > 8) { ctx.strokeStyle = `rgba(255,255,255,${(0.35 * (1 - rp)).toFixed(2)})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(0, 0, z * (0.5 + rp * 0.6), z * (0.1 + rp * 0.1), 0, 0, TAU); ctx.stroke(); }
    // the leaf, seen nearly edge-on: pointed, with a midrib and a curled tip
    const L = z * 0.55, Wd = z * 0.16;
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-L, 0); ctx.quadraticCurveTo(-L * 0.2, -Wd * 1.4, L, -Wd * 0.3); ctx.quadraticCurveTo(L * 0.1, Wd * 1.1, -L, 0); ctx.fill();
    ctx.strokeStyle = 'rgba(60,30,10,.45)'; ctx.lineWidth = Math.max(0.8, z * 0.025); ctx.beginPath(); ctx.moveTo(-L * 0.9, 0); ctx.quadraticCurveTo(0, -Wd * 0.25, L * 0.9, -Wd * 0.3); ctx.stroke();
    ctx.strokeStyle = 'rgba(80,45,20,.6)'; ctx.beginPath(); ctx.moveTo(-L, 0); ctx.lineTo(-L * 1.25, Wd * 0.4); ctx.stroke(); // stalk
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}
