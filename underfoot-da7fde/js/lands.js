// lands.js — the far view is rooted in the world. Far land is split into wide regions, each taking its look from the ground it stands over.
// Scroll, and the next land slides in from the side and melts into its neighbor along a soft border. Nothing already on screen ever changes.
'use strict';
let landFade = null, LANDV = 0; // LANDV: which of the four versions of a land is being painted (its hills, trees, mountains and landmarks differ)
const landVar = (n, size) => Math.floor(hash(n, 6, W.seed + 7713 + size) * 4);
const LREG = new Map(); let lregK = '';
const landHome = () => W.gHome ? W.gHome.x : S.home ? S.home.x : 0;
// which land region n is, for regions `size` ground steps wide. Region 0 is centered on the first nest, so home always looks like home.
function landReg(n, size) { const k0 = W.seed + '|' + landHome(); if (k0 !== lregK) { lregK = k0; LREG.clear(); } const k = size + ',' + n; let v = LREG.get(k); if (v) return v; const c = {}, m = landHome() + n * size, st = size / 40; for (let i = -20; i <= 20; i++) { const b = biome(Math.round(m + i * st)); c[b] = (c[b] || 0) + (Math.abs(i) < 5 ? 2 : 1); } v = Object.entries(c).sort((a, b) => b[1] - a[1])[0][0]; LREG.set(k, v); return v; }
const landEdge = (n, size) => landHome() + (n - 0.5 + (hash(n, 5, W.seed + 7711) - 0.5) * 0.3) * size; // where region n begins
const LSIZE = 240, LSIZE_FAR = 640; // hills and trees; mountains are farther away, so theirs are wider
let lpC = null;
// paint one layer. flow: how many pixels it moves for each step you scroll. Each land in view is painted on its own and laid in with soft edges.
function landPaint(paint, flow, size) { return () => { const keep = LAND, at = x => cam.x + (x - CW / 2) / flow, px = X => (X - cam.x) * flow + CW / 2, blend = Math.min(size > 400 ? 300 : 190, size * flow * 0.4), a = at(-blend), b = at(CW + blend), n0 = Math.floor((a - landHome()) / size) - 1, seg = [];
  for (let n = n0; landEdge(n, size) < b; n++) { if (landEdge(n + 1, size) < a) continue; const l = landReg(n, size), v = landVar(n, size), p = seg[seg.length - 1]; if (p && p.l === l && p.v === v) p.x1 = px(landEdge(n + 1, size)); else seg.push({ l, v, x0: px(landEdge(n, size)), x1: px(landEdge(n + 1, size)) }); }
  try { if (seg.length < 2) { LAND = seg.length ? seg[0].l : keep; LANDV = seg.length ? seg[0].v : 0; return paint(); }
    const main = ctx, cw = CW, cx = cam.x, D = main.getTransform().a, h = Math.round(CHh * D), pad = 110; seg.forEach((q, i) => { const lo = i ? Math.max(0, q.x0 - blend / 2) : 0, hi = i < seg.length - 1 ? Math.min(cw, q.x1 + blend / 2) : cw; if (hi - lo < 0.5) return; const v0 = Math.floor((lo - pad) * D) / D, vw = Math.ceil((hi + pad - v0) * D) / D, w = Math.round(vw * D);
      lpC ||= document.createElement('canvas'); if (lpC.width < w || lpC.height < h) { lpC.width = Math.max(lpC.width, w); lpC.height = Math.max(lpC.height, h); } const g = lpC.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, lpC.width, lpC.height); g.setTransform(D, 0, 0, D, 0, 0);
      ctx = g; CW = vw; cam.x = cx + (v0 + vw / 2 - cw / 2) / flow; LAND = q.l; LANDV = q.v; g.save(); try { paint(); } finally { g.restore(); ctx = main; CW = cw; cam.x = cx; }
      // soft edges: what one land gives up, the next one takes, so the two always add up to a whole picture
      g.globalCompositeOperation = 'destination-in'; const fade = (x, up) => { const m = g.createLinearGradient(x - blend / 2 - v0, 0, x + blend / 2 - v0, 0); for (let k = 0; k <= 8; k++) { const t = k / 8, s = t * t * (3 - 2 * t); m.addColorStop(t, `rgba(0,0,0,${(up ? s : 1 - s).toFixed(4)})`); } g.fillStyle = m; g.fillRect(0, 0, vw, CHh); }; if (i) fade(q.x0, true); if (i < seg.length - 1) fade(q.x1, false); g.globalCompositeOperation = 'source-over';
      main.save(); main.globalCompositeOperation = 'lighter'; const s0 = Math.round((lo - v0) * D), s1 = Math.round((hi - v0) * D); main.drawImage(lpC, s0, 0, s1 - s0, h, v0 + s0 / D, 0, (s1 - s0) / D, h / D); main.restore(); });
  } finally { LAND = keep; LANDV = 0; } }; }
function landTick() { LAND = landReg(Math.round((cam.x - landHome()) / LSIZE), LSIZE); }
function landOver() { }
