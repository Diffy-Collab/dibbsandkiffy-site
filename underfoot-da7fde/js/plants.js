// plants.js — 30 more kinds of flowering plant (38 in all), chosen by biome, each with its own head art and name.
'use strict';
const FLOWER_NAMES = ['Daisy', 'Tulip', 'Bluebell', 'Sunflower', 'Poppy', 'Clover', 'Dandelion', 'Lavender',
  'Cosmos', 'Cornflower', 'Black-eyed Susan', 'Coneflower', 'Aster', 'Chicory', 'Buttercup', 'Marigold', 'California poppy',
  'Forget-me-not', 'Violet', 'Primrose', 'Trillium', 'Foxglove', 'Lupine', 'Heather', 'Fireweed', 'Yarrow', 'Queen Anne\'s lace',
  'Milkweed', 'Thistle', 'Allium', 'Tiger lily', 'Morning glory', 'Iris', 'Cattail', 'Marsh marigold', 'Cactus flower', 'Stonecrop', 'Edelweiss', 'Hibiscus', 'Orchid', 'Heliconia'];
const FLOWER_POOL = {
  meadow: [0, 1, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 22, 24, 25, 26, 27, 28, 29, 31],
  forest: [0, 2, 12, 17, 18, 19, 20, 21, 24, 30, 2, 18],
  pond: [2, 17, 32, 33, 34, 5, 32, 33],
  desert: [16, 35, 15, 6, 35],
  rocky: [22, 23, 36, 37, 7, 5, 36, 37],
  jungle: [38, 39, 40, 38, 39, 40, 30, 31, 17, 2],
};
function flowerKind(e) {
  if (e.ft === undefined) {
    const pool = FLOWER_POOL[biome(e.x)] || FLOWER_POOL.meadow;
    e.ft = pool[Math.floor(hash(e.id, 9, 1) * pool.length)];
    if (!e.named && (!e.name || e.name === 'Flower nectar')) { e.name = FLOWER_NAMES[e.ft] + ' nectar'; e.named = true; }
  }
  return e.ft;
}

function flowerArt2(g, ft, x, y, R, hue, full, id, petal, disc, nectar, L, rnd) {
  const ell = (cx, cy, rx, ry, col, rot = 0) => { g.fillStyle = col; g.beginPath(); g.ellipse(cx, cy, Math.max(0.4, rx), Math.max(0.4, ry), rot, 0, TAU); g.fill(); };
  const line = (pts, col, w) => { g.strokeStyle = col; g.lineWidth = Math.max(0.6, w); g.lineCap = 'round'; g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.stroke(); };
  const star5 = (cx, cy, r, col, inner = 0.45) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * inner : r; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.closePath(); g.fill(); };
  const ring = (n, len, wid, h, s, l, off, jit = 0.06) => { for (let i = 0; i < n; i++) petal(i / n * TAU + rnd(i + 40) * jit, len * (0.92 + rnd(60 + i) * 0.14), wid, h, s, l, off); };
  const spike = (n, col1, col2, w0, shape) => { for (let i = 0; i < n; i++) { const t = i / (n - 1), yy = y + R * 0.85 - t * R * 1.7, ww = R * w0 * (1 - t * 0.55);
      for (const s2 of [-1, 1]) { if (shape === 'bell') { ell(x + s2 * ww * 0.7, yy, ww * 0.55, ww * 0.42, i % 2 ? col1 : col2); ell(x + s2 * ww * 0.7, yy + ww * 0.3, ww * 0.4, ww * 0.12, 'rgba(0,0,0,.18)'); }
        else ell(x + s2 * ww * 0.55, yy, ww * 0.6, ww * 0.38, i % 2 ? col1 : col2, s2 * 0.4); } } };
  switch (ft) {
    case 8: ring(8, R * 0.85, R * 0.26, 320 + (hue % 30), 70, 72, 0.2); disc(R * 0.2, '#ffe36a', '#d99a12', 14, 'rgba(150,80,10,.5)'); break; // cosmos
    case 9: for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; petal(a, R * 0.8, R * 0.12, 222, 78, 56, 0.2); for (const d of [-0.12, 0.12]) petal(a + d, R * 0.62, R * 0.06, 228, 80, 50, 0.2); } disc(R * 0.18, '#4a3a8a', '#221a4a', 10, 'rgba(255,255,255,.4)'); break; // cornflower
    case 10: ring(13, R * 0.85, R * 0.16, 44, 95, 54, 0.3); disc(R * 0.3, '#5a3418', '#24140a', 26, 'rgba(160,110,60,.5)'); break; // black-eyed susan
    case 11: g.save(); g.translate(0, R * 0.12); for (let i = 0; i < 12; i++) { const a = Math.PI * (0.1 + 0.8 * i / 11); petal(a, R * 0.85, R * 0.13, 330, 55, 66, 0.25); } g.restore(); for (let i = 0; i < 8; i++) petal(-Math.PI * (0.15 + 0.7 * i / 7), R * 0.55, R * 0.12, 330, 55, 70, 0.25);
      ell(x, y - R * 0.05, R * 0.28, R * 0.3, '#c8641c'); for (let i = 0; i < 30; i++) { const a = i * 2.39996, rr = Math.sqrt(i / 30) * R * 0.26; ell(x + Math.cos(a) * rr, y - R * 0.05 + Math.sin(a) * rr, R * 0.03, R * 0.03, '#8a3a0c'); } break; // coneflower
    case 12: ring(26, R * 0.75, R * 0.06, 270 + (hue % 25), 55, 66, 0.18, 0.02); disc(R * 0.2, '#ffe36a', '#e0a020', 12, 'rgba(160,90,20,.5)'); break; // aster
    case 13: for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; petal(a, R * 0.78, R * 0.2, 212, 62, 74, 0.15); line([x + Math.cos(a) * R * 0.88, y + Math.sin(a) * R * 0.88, x + Math.cos(a + 0.08) * R * 0.92, y + Math.sin(a + 0.08) * R * 0.92], 'hsla(212,50%,60%,.7)', R * 0.03); } disc(R * 0.1, '#6a7ad8', '#3a4aa8', 0); break; // chicory
    case 14: for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - Math.PI / 2, px = x + Math.cos(a) * R * 0.38, py = y + Math.sin(a) * R * 0.38; const gr = g.createRadialGradient(px - R * 0.1, py - R * 0.12, R * 0.02, px, py, R * 0.42); gr.addColorStop(0, '#fffbe0'); gr.addColorStop(0.35, '#ffe23a'); gr.addColorStop(1, '#e0a800'); g.fillStyle = gr; g.beginPath(); g.arc(px, py, R * 0.38, 0, TAU); g.fill(); }
      disc(R * 0.16, '#d8e070', '#9aa030', 10, 'rgba(255,240,120,.8)'); break; // buttercup
    case 15: for (let ringI = 0; ringI < 4; ringI++) for (let i = 0; i < 14; i++) petal(i / 14 * TAU + ringI * 0.2, R * (0.9 - ringI * 0.18), R * (0.2 - ringI * 0.02), 26 + ringI * 6, 95, 50 + ringI * 4, 0.05); disc(R * 0.12, '#b0480c', '#7a2a04', 0); break; // marigold
    case 16: g.save(); g.translate(0, R * 0.15); for (const [a, w] of [[-Math.PI / 2, 0.42], [-Math.PI / 2 - 0.7, 0.38], [-Math.PI / 2 + 0.7, 0.38], [-Math.PI / 2 - 1.3, 0.3], [-Math.PI / 2 + 1.3, 0.3]]) petal(a, R * 0.95, R * w, 30, 98, 56, 0.05); g.restore(); disc(R * 0.12, '#ffb020', '#e07000', 0); break; // california poppy
    case 17: for (let k = 0; k < 6; k++) { const a = k * 1.1 + rnd(k) * 0.4, rr = k ? R * (0.42 + rnd(k + 9) * 0.3) : 0, cx = x + Math.cos(a) * rr, cy = y + Math.sin(a) * rr * 0.8, r = R * 0.24;
        for (let i = 0; i < 5; i++) { const b = i / 5 * TAU; ell(cx + Math.cos(b) * r * 0.55, cy + Math.sin(b) * r * 0.55, r * 0.48, r * 0.48, 'hsl(205,80%,70%)'); } ell(cx, cy, r * 0.3, r * 0.3, '#fff6a0'); ell(cx, cy, r * 0.14, r * 0.14, '#f0b020'); } break; // forget-me-not
    case 18: for (const [a, len, w, l] of [[-Math.PI / 2 - 0.5, 0.7, 0.28, 52], [-Math.PI / 2 + 0.5, 0.7, 0.28, 52], [Math.PI, 0.65, 0.24, 48], [0, 0.65, 0.24, 48], [Math.PI / 2, 0.75, 0.3, 44]]) petal(a, R * len, R * w, 272, 62, l, 0.1);
      for (let i = 0; i < 5; i++) line([x, y + R * 0.08, x + (i - 2) * R * 0.06, y + R * 0.4], 'rgba(40,20,70,.6)', R * 0.02); ell(x, y, R * 0.09, R * 0.08, '#ffd23f'); break; // violet
    case 19: for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - Math.PI / 2; petal(a, R * 0.78, R * 0.32, 52, 88, 80, 0.12); ell(x + Math.cos(a) * R * 0.86, y + Math.sin(a) * R * 0.86, R * 0.08, R * 0.08, 'rgba(255,255,255,0)'); line([x + Math.cos(a) * R * 0.8, y + Math.sin(a) * R * 0.8, x + Math.cos(a) * R * 0.66, y + Math.sin(a) * R * 0.66], 'hsla(50,60%,60%,.8)', R * 0.04); }
      star5(x, y, R * 0.26, '#f2c020', 0.5); disc(R * 0.08, '#c89010', '#8a6008', 0); break; // primrose
    case 20: for (let i = 0; i < 3; i++) { const a = i / 3 * TAU - Math.PI / 2; petal(a + Math.PI / 3, R * 0.55, R * 0.16, 90, 50, 38, 0.1); } for (let i = 0; i < 3; i++) petal(i / 3 * TAU - Math.PI / 2, R * 0.92, R * 0.4, 50, 25, 95, 0.08); disc(R * 0.12, '#f4e890', '#c8b040', 6, 'rgba(160,140,40,.6)'); break; // trillium
    case 21: line([x, y - R * 0.95, x, y + R * 0.9], '#3c8a36', R * 0.06); for (let i = 0; i < 6; i++) { const t = i / 5, by = y - R * 0.7 + t * R * 1.5, bw = R * (0.16 + t * 0.08), bx = x + (i % 2 ? 1 : -1) * R * 0.12;
        g.fillStyle = `hsl(${315 + (hue % 20)},55%,${62 - t * 6}%)`; g.beginPath(); g.moveTo(bx - bw * 0.5, by - bw * 0.8); g.quadraticCurveTo(bx - bw * 1.1, by + bw * 0.6, bx - bw, by + bw); g.lineTo(bx + bw, by + bw); g.quadraticCurveTo(bx + bw * 1.1, by + bw * 0.6, bx + bw * 0.5, by - bw * 0.8); g.closePath(); g.fill();
        for (let k = 0; k < 3; k++) ell(bx + (k - 1) * bw * 0.4, by + bw * 0.6, bw * 0.08, bw * 0.08, 'rgba(90,20,60,.7)'); } break; // foxglove
    case 22: spike(14, `hsl(${255 + (hue % 60)},55%,58%)`, `hsl(${255 + (hue % 60)},45%,72%)`, 0.32); break; // lupine
    case 23: line([x, y - R * 0.9, x, y + R * 0.9], '#4a6a3a', R * 0.05); spike(12, '#d870a8', '#b8508a', 0.24, 'bell'); break; // heather
    case 24: line([x, y - R * 0.95, x, y + R * 0.9], '#7a3a4a', R * 0.05); for (let i = 0; i < 7; i++) { const t = i / 6, cy = y + R * 0.6 - t * R * 1.4, cx = x + (i % 2 ? 1 : -1) * R * 0.26 * (1 - t * 0.5), r = R * (0.24 - t * 0.1);
        for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + 0.4; ell(cx + Math.cos(a) * r * 0.5, cy + Math.sin(a) * r * 0.5, r * 0.5, r * 0.38, 'hsl(320,65%,64%)', a); } ell(cx, cy, r * 0.15, r * 0.15, '#f6d8ea'); } break; // fireweed
    case 25: for (let i = 0; i < 26; i++) { const a = i * 2.39996, rr = Math.sqrt(i / 26) * R * 0.78, cx = x + Math.cos(a) * rr, cy = y + Math.sin(a) * rr * 0.45 - R * 0.1; for (let k = 0; k < 5; k++) { const b = k / 5 * TAU; ell(cx + Math.cos(b) * R * 0.045, cy + Math.sin(b) * R * 0.045, R * 0.05, R * 0.05, hue < 120 ? '#f4c8d8' : '#f6f2ea'); } ell(cx, cy, R * 0.025, R * 0.025, '#d8c890'); }
      for (let i = -3; i <= 3; i++) line([x + i * R * 0.2, y - R * 0.05, x, y + R * 0.7], 'rgba(80,120,60,.7)', R * 0.025); break; // yarrow
    case 26: for (let i = -4; i <= 4; i++) { const ex = x + i * R * 0.2, ey = y - R * 0.15 + Math.abs(i) * R * 0.04; line([x, y + R * 0.75, ex, ey], 'rgba(90,140,70,.75)', R * 0.022); for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; ell(ex + Math.cos(a) * R * 0.08, ey + Math.sin(a) * R * 0.05, R * 0.05, R * 0.04, '#fbfaf4'); } }
      ell(x, y - R * 0.18, R * 0.05, R * 0.05, '#5a1a2a'); break; // queen anne's lace
    case 27: for (let i = 0; i < 18; i++) { const a = i * 2.39996, rr = Math.sqrt(i / 18) * R * 0.6, cx = x + Math.cos(a) * rr, cy = y + Math.sin(a) * rr * 0.85; for (let k = 0; k < 5; k++) { const b = k / 5 * TAU + 0.3; ell(cx + Math.cos(b) * R * 0.07, cy + Math.sin(b) * R * 0.07, R * 0.055, R * 0.04, '#e07898', b); } ell(cx, cy, R * 0.04, R * 0.04, '#f6d8a8'); } break; // milkweed
    case 28: g.fillStyle = '#5f8f3a'; g.beginPath(); g.moveTo(x - R * 0.35, y); g.quadraticCurveTo(x - R * 0.3, y + R * 0.55, x, y + R * 0.62); g.quadraticCurveTo(x + R * 0.3, y + R * 0.55, x + R * 0.35, y); g.closePath(); g.fill();
      for (let i = 0; i < 12; i++) { const a = Math.PI * (0.1 + i / 11 * 0.8); line([x + Math.cos(a) * R * 0.32, y + Math.sin(a) * R * 0.4, x + Math.cos(a) * R * 0.5, y + Math.sin(a) * R * 0.55], '#3a6a22', R * 0.025); }
      for (let i = 0; i < 40; i++) { const a = -Math.PI * (0.05 + rnd(i) * 0.9), len = R * (0.45 + rnd(i + 50) * 0.3); line([x + Math.cos(a) * R * 0.1, y, x + Math.cos(a) * len, y + Math.sin(a) * len], `hsl(${285 + rnd(i + 90) * 25},60%,${55 + rnd(i + 70) * 15}%)`, R * 0.035); } break; // thistle
    case 29: for (let i = 0; i < 46; i++) { const a = i * 2.39996, rr = Math.sqrt(i / 46) * R * 0.72; star5(x + Math.cos(a) * rr, y + Math.sin(a) * rr, R * 0.1, i % 3 ? `hsl(${280 + (hue % 20)},55%,62%)` : `hsl(${280 + (hue % 20)},50%,74%)`, 0.4); } break; // allium
    case 30: for (let i = 0; i < 6; i++) { const a = i / 6 * TAU - Math.PI / 2 + 0.25; g.save(); g.translate(x, y + R * 0.1); g.rotate(a); const gr = g.createLinearGradient(0, 0, R * 0.9, 0); gr.addColorStop(0, '#f06010'); gr.addColorStop(1, '#ff9a3a'); g.fillStyle = gr;
        g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(R * 0.35, -R * 0.22, R * 0.75, -R * 0.15, R * 0.92, R * 0.12); g.bezierCurveTo(R * 0.7, R * 0.08, R * 0.35, R * 0.16, 0, 0); g.fill(); for (let k = 0; k < 4; k++) ell(R * (0.22 + k * 0.13), -R * 0.02, R * 0.025, R * 0.02, '#4a1a0a'); g.restore(); }
      for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * 0.25; line([x, y + R * 0.1, x + Math.cos(a) * R * 0.55, y + R * 0.1 + Math.sin(a) * R * 0.55], '#8aa040', R * 0.02); ell(x + Math.cos(a) * R * 0.57, y + R * 0.1 + Math.sin(a) * R * 0.57, R * 0.04, R * 0.025, '#8a3a10'); } break; // tiger lily
    case 31: { const gr = g.createRadialGradient(x, y, R * 0.05, x, y, R * 0.85); gr.addColorStop(0, '#fffbe6'); gr.addColorStop(0.25, '#ffffff'); gr.addColorStop(0.32, `hsl(${215 + (hue % 50)},75%,62%)`); gr.addColorStop(1, `hsl(${215 + (hue % 50)},70%,48%)`); g.fillStyle = gr;
      g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, rr = R * 0.82 * (1 - 0.06 * Math.cos(a * 5)); g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill();
      for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; line([x + Math.cos(a) * R * 0.22, y + Math.sin(a) * R * 0.22, x + Math.cos(a) * R * 0.78, y + Math.sin(a) * R * 0.78], 'rgba(255,255,255,.45)', R * 0.03); } ell(x, y, R * 0.08, R * 0.08, '#f6e8a0'); break; } // morning glory
    case 32: for (const s2 of [-1, 1]) { g.save(); g.translate(x, y); g.scale(s2, 1); g.fillStyle = `hsl(${262 + (hue % 25)},55%,52%)`; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(R * 0.5, -R * 0.1, R * 0.8, R * 0.3, R * 0.55, R * 0.75); g.bezierCurveTo(R * 0.3, R * 0.6, R * 0.1, R * 0.3, 0, 0); g.fill();
        ell(R * 0.28, R * 0.25, R * 0.06, R * 0.2, '#ffd23f', -0.6); for (let k = 0; k < 4; k++) line([R * 0.12, R * 0.08, R * (0.3 + k * 0.08), R * (0.45 + k * 0.05)], 'rgba(255,255,255,.35)', R * 0.015); g.restore(); }
      for (const s2 of [-1, 1]) { g.save(); g.translate(x, y); g.scale(s2, 1); g.fillStyle = `hsl(${262 + (hue % 25)},50%,64%)`; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(R * 0.05, -R * 0.5, R * 0.35, -R * 0.8, R * 0.08, -R * 0.9); g.bezierCurveTo(-R * 0.1, -R * 0.6, -R * 0.05, -R * 0.3, 0, 0); g.fill(); g.restore(); } break; // iris
    case 33: { line([x, y - R * 1.2, x, y - R * 0.85], '#7a6a3a', R * 0.05); const gr = g.createLinearGradient(x - R * 0.2, 0, x + R * 0.2, 0); gr.addColorStop(0, '#4a2a12'); gr.addColorStop(0.45, '#8a5a2e'); gr.addColorStop(1, '#3a200e'); g.fillStyle = gr;
      g.beginPath(); g.ellipse(x, y - R * 0.1, R * 0.2, R * 0.75, 0, 0, TAU); g.fill(); for (let i = 0; i < 14; i++) ell(x + (rnd(i) - 0.5) * R * 0.3, y - R * 0.7 + rnd(i + 20) * R * 1.2, R * 0.02, R * 0.03, 'rgba(255,230,190,.25)'); break; } // cattail
    case 34: for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; const px = x + Math.cos(a) * R * 0.42, py = y + Math.sin(a) * R * 0.42; const gr = g.createRadialGradient(px - R * 0.1, py - R * 0.1, R * 0.03, px, py, R * 0.4); gr.addColorStop(0, '#fff6a0'); gr.addColorStop(1, '#f0c000'); g.fillStyle = gr; g.beginPath(); g.arc(px, py, R * 0.36, 0, TAU); g.fill(); }
      disc(R * 0.22, '#e8b000', '#a07800', 16, 'rgba(255,250,180,.8)'); break; // marsh marigold
    case 35: ring(16, R * 0.62, R * 0.15, 330 + (hue % 25), 80, 66, 0.15); ring(10, R * 0.4, R * 0.12, 335, 70, 78, 0.12); disc(R * 0.12, '#fff2a0', '#e0c040', 8, 'rgba(255,255,255,.7)'); break; // cactus flower
    case 36: for (let i = 0; i < 9; i++) { const a = i * 2.39996, rr = Math.sqrt(i / 9) * R * 0.62; star5(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.8, R * 0.2, '#ffd21a', 0.38); ell(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.8, R * 0.04, R * 0.04, '#e08a00'); } break; // stonecrop
    case 38: { const h = (hue % 40) + 345; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - Math.PI / 2; petal(a, R * 0.88, R * 0.42, h % 360, 82, 58, 0.05); }
      line([x, y, x + R * 0.55, y - R * 0.55], '#f6d040', R * 0.06); for (let k = 0; k < 5; k++) ell(x + R * (0.45 + k * 0.03), y - R * (0.5 + k * 0.04) + (k % 2 ? R * 0.04 : -R * 0.04), R * 0.04, R * 0.04, '#ffe060'); ell(x, y, R * 0.12, R * 0.12, '#8a1030'); break; } // hibiscus
    case 39: { const h = 290 + (hue % 40); for (const [a, l, w] of [[-Math.PI / 2, 0.75, 0.2], [-Math.PI / 2 - 1.2, 0.7, 0.18], [-Math.PI / 2 + 1.2, 0.7, 0.18]]) petal(a, R * l, R * w, h, 45, 82, 0.05);
      for (const s2 of [-1, 1]) petal(Math.PI / 2 + s2 * 1.1, R * 0.7, R * 0.3, h, 55, 76, 0.05);
      g.fillStyle = `hsl(${h},70%,45%)`; g.beginPath(); g.moveTo(x - R * 0.25, y); g.quadraticCurveTo(x, y + R * 0.8, x + R * 0.25, y); g.quadraticCurveTo(x, y + R * 0.2, x - R * 0.25, y); g.fill(); ell(x, y + R * 0.1, R * 0.06, R * 0.08, '#ffe36a'); break; } // orchid
    case 40: line([x, y - R * 1.1, x, y + R], '#3c7a2e', R * 0.07); for (let i = 0; i < 6; i++) { const yy = y - R * 0.8 + i * R * 0.32, s2 = i % 2 ? 1 : -1; g.save(); g.translate(x, yy); g.scale(s2, 1); g.fillStyle = i % 2 ? '#e8402a' : '#d8301c'; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(R * 0.35, R * 0.02, R * 0.62, -R * 0.2); g.lineTo(R * 0.58, -R * 0.06); g.quadraticCurveTo(R * 0.3, R * 0.16, 0, R * 0.22); g.closePath(); g.fill();
      g.fillStyle = '#ffd23a'; g.beginPath(); g.moveTo(R * 0.4, -R * 0.08); g.lineTo(R * 0.6, -R * 0.19); g.lineTo(R * 0.56, -R * 0.07); g.fill(); g.restore(); } break; // heliconia
    case 37: for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.2; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#eef0e4'; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(R * 0.25, -R * 0.2, R * 0.6, -R * 0.12, R * 0.82, 0); g.bezierCurveTo(R * 0.6, R * 0.12, R * 0.25, R * 0.2, 0, 0); g.fill();
        g.strokeStyle = 'rgba(160,170,140,.6)'; g.lineWidth = Math.max(0.5, R * 0.02); g.stroke(); g.restore(); }
      for (let i = 0; i < 9; i++) { const a = i * 2.39996, rr = Math.sqrt(i / 9) * R * 0.2; ell(x + Math.cos(a) * rr, y + Math.sin(a) * rr, R * 0.07, R * 0.07, '#e8dc8a'); } break; // edelweiss
  }
  if (ft !== 33) nectar();
}

// special stems: a cattail's stiff stalk with long blades, a little barrel cactus under its flower
function plantStem(ft, x, gy, hy, sway, z, id) {
  const c = ctx;
  if (ft === 33) {
    c.strokeStyle = '#5e7a34'; c.lineWidth = Math.max(1.5, z * 0.16); c.beginPath(); c.moveTo(x, gy); c.lineTo(x + sway * 0.4, hy); c.stroke();
    for (const [s, h, b] of [[-1, 0.8, 0.5], [1, 0.95, 0.35], [-1, 0.55, 0.25], [1, 0.6, 0.6]]) {
      const tx = x + s * z * b * 2 + sway * 0.6, ty = gy - (gy - hy) * h;
      const gr = c.createLinearGradient(x, gy, tx, ty); gr.addColorStop(0, '#3f6a2a'); gr.addColorStop(1, '#8ab55a'); c.fillStyle = gr;
      c.beginPath(); c.moveTo(x - z * 0.12, gy); c.quadraticCurveTo(x + s * z * 0.3, (gy + ty) / 2, tx, ty); c.quadraticCurveTo(x + s * z * 0.5, (gy + ty) / 2, x + z * 0.12, gy); c.closePath(); c.fill();
    }
    return;
  }
  // barrel cactus: ribbed and spiny, sitting on the ground, the flower on top
  const w = z * 0.9, top = Math.max(hy + z * 0.4, gy - z * 2.6);
  const gr = c.createLinearGradient(x - w, 0, x + w, 0); gr.addColorStop(0, '#3e7a3a'); gr.addColorStop(0.45, '#6fae58'); gr.addColorStop(1, '#2f5e2c'); c.fillStyle = gr;
  c.beginPath(); c.moveTo(x - w, gy); c.bezierCurveTo(x - w * 1.1, top + z * 0.5, x - w * 0.6, top, x, top); c.bezierCurveTo(x + w * 0.6, top, x + w * 1.1, top + z * 0.5, x + w, gy); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(30,60,25,.55)'; c.lineWidth = Math.max(0.8, z * 0.04);
  for (const k of [-0.6, -0.2, 0.2, 0.6]) { c.beginPath(); c.moveTo(x + k * w, gy); c.quadraticCurveTo(x + k * w * 1.05, (gy + top) / 2, x + k * w * 0.4, top + z * 0.1); c.stroke(); }
  c.strokeStyle = 'rgba(250,245,220,.85)'; c.lineWidth = 1;
  for (let i = 0; i < 18; i++) { const k = (hash(id, i, 31) - 0.5) * 1.6, yy = top + z * 0.3 + hash(id, i, 32) * (gy - top - z * 0.4), xx = x + k * w * 0.9; c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx + z * 0.12 * Math.sign(k || 1), yy - z * 0.08); c.moveTo(xx, yy); c.lineTo(xx - z * 0.06 * Math.sign(k || 1), yy - z * 0.12); c.stroke(); }
}

// low plants stay short (still tall enough for a full flower head); a barrel cactus is shorter still
const SHORT_PLANTS = new Set([14, 17, 18, 19, 36, 37]);
function flowerMaxH(e) { if (typeof flowerKind !== 'function' || !W.seed && W.seed !== 0) return 99; const ft = flowerKind(e); return ft === 35 ? 4 : SHORT_PLANTS.has(ft) ? 5 : 99; }

// one flower per spot: older worlds (and anything that slipped through) can have several on one stem position.
// Keep the one ants already know (or the first), give it the others' nectar, drop the rest.
function flowerDedupe() {
  const fl = S.ents.filter(e => e.kind === 'flower' && !e.dead).sort((a, b) => (b.found ? 1 : 0) - (a.found ? 1 : 0) || a.id - b.id);
  const kept = [], gone = new Set();
  for (const f of fl) {
    const k = kept.find(o => Math.abs(o.x - f.x) < 2 && Math.abs((o.base ?? o.y) - (f.base ?? f.y)) < 4);
    if (k) { k.amt = Math.min(k.max || 8, (k.amt || 0) + (f.amt || 0)); gone.add(f); } else kept.push(f);
  }
  if (gone.size) S.ents = S.ents.filter(e => !gone.has(e));
  return gone.size;
}
