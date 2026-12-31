// art.js — drawing helpers shared by every picture: shapes from path text, shading, fur, grain, and a small picture cache.
'use strict';
const INK = '#24140a';
const ART = (() => {
  const lin = (g, x0, y0, x1, y1, ...c) => { const q = g.createLinearGradient(x0, y0, x1, y1); c.forEach((v, i) => q.addColorStop(i / (c.length - 1), v)); return q; };
  const rad = (g, x, y, r, ...c) => { const q = g.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.04, x, y, r); c.forEach((v, i) => q.addColorStop(i / (c.length - 1), v)); return q; };
  let thin = 1; const slim = k => { thin = k; }; // big symbols on cards use finer outlines
  const P = (g, d, f, s, w = 0.1) => { const p = new Path2D(d); if (f) { g.fillStyle = f; g.fill(p); } if (s) { g.strokeStyle = s; g.lineWidth = f ? w * thin : w; g.stroke(p); } };
  const E = (g, x, y, rx, ry, f, a = 0, s, w = 0.1) => { g.beginPath(); g.ellipse(x, y, Math.abs(rx), Math.abs(ry), a, 0, TAU); if (f) { g.fillStyle = f; g.fill(); } if (s) { g.strokeStyle = s; g.lineWidth = f ? w * thin : w; g.stroke(); } };
  const R = (g, x, y, w, h, r, f, s, lw = 0.1) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (f) { g.fillStyle = f; g.fill(); } if (s) { g.strokeStyle = s; g.lineWidth = f ? lw * thin : lw; g.stroke(); } };
  const clip = (g, d, fn) => { g.save(); g.clip(new Path2D(d)); fn(); g.restore(); };
  const W = (g, x, y, rx, ry, a = 0, o = 0.6) => E(g, x, y, rx, ry, `rgba(255,255,255,${o})`, a);
  const L = (g, d, c, w) => P(g, d, null, c, w);
  const cvs = (w, h, f) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); if (f) { const g = c.getContext('2d'); g.lineCap = g.lineJoin = 'round'; f(g, c.width, c.height); } return c; };
  // short hairs inside an ellipse, each one lit a little differently, pointing outward and back
  const fur = (g, x, y, rx, ry, n, cols, len, w, back = 0, sd = 1) => { for (let i = 0; i < n; i++) { const u = Math.sqrt(hash(i, 1, sd)), a = hash(i, 2, sd) * TAU, px = x + Math.cos(a) * rx * u, py = y + Math.sin(a) * ry * u, d = a + (hash(i, 3, sd) - 0.5) * 0.9, l = len * (0.5 + hash(i, 4, sd) * 0.8) * (0.4 + u * 0.7); g.strokeStyle = cols[Math.floor(hash(i, 5, sd) * cols.length)]; g.lineWidth = w * (0.6 + hash(i, 6, sd) * 0.7); g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(d) * l - back * l, py + Math.sin(d) * l); g.stroke(); } };
  // fine grain over whatever is already painted
  const grain = (g, w, h, amt, sd = 1) => { const id = g.getImageData(0, 0, w, h), d = id.data; for (let i = 0, k = 0; i < d.length; i += 4, k++) if (d[i + 3]) { const n = (hash(k, sd, 5) - 0.5) * amt; d[i] += n; d[i + 1] += n; d[i + 2] += n; } g.putImageData(id, 0, 0); };
  return { slim, lin, rad, P, E, R, clip, W, L, cvs, fur, grain };
})();
// pictures are painted once and kept; the oldest go first when there are too many
const PICS = new Map(); let PICPX = 0; const PICMAX = 46e6;
function cached(key, w, h, paint) { let c = PICS.get(key); if (c) { c.u = FRAME; return c; } c = ART.cvs(w, h, paint); c.u = FRAME; PICS.set(key, c); PICPX += c.width * c.height; if (PICPX > PICMAX) { for (const [k, v] of [...PICS].sort((a, b) => a[1].u - b[1].u)) { if (PICPX < PICMAX * 0.8 || v.u >= FRAME - 2) break; PICS.delete(k); PICPX -= v.width * v.height; } } return c; }
let FRAME = 0;
