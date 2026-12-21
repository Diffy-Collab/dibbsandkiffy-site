// variety.js — no two cacti or cattails alike. Cacti come as round barrels, tall columns with arms, or prickly-pear
// paddles, in different greens, sizes, rib counts and spine colors; cattails vary in height, lean, blade count and shade.
'use strict';
(() => { const ps = window.plantStem; window.plantStem = function (ft, x, gy, hy, sway, z, id) {
  const H = k => hash(id, k, 611), c = ctx;
  if (ft === 33) { // cattail
    const lean = (H(1) - 0.5) * z * 0.5, cols = [['#3f6a2a', '#8ab55a'], ['#4a6a2e', '#a0b860'], ['#355e30', '#7aa85a']][Math.floor(H(2) * 3)];
    c.strokeStyle = '#5e7a34'; c.lineWidth = Math.max(1.5, z * (0.13 + H(3) * 0.06)); c.lineCap = 'round'; c.beginPath(); c.moveTo(x, gy); c.quadraticCurveTo(x + lean * 0.5, (gy + hy) / 2, x + sway * 0.4 + lean, hy); c.stroke();
    const n = 3 + Math.floor(H(4) * 4);
    for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1, h = 0.45 + H(10 + i) * 0.55, b = 0.2 + H(20 + i) * 0.5;
      const tx = x + s * z * b * 2 + sway * 0.6, ty = gy - (gy - hy) * h, gr = c.createLinearGradient(x, gy, tx, ty); gr.addColorStop(0, cols[0]); gr.addColorStop(1, cols[1]); c.fillStyle = gr;
      c.beginPath(); c.moveTo(x - z * 0.12, gy); c.quadraticCurveTo(x + s * z * 0.3, (gy + ty) / 2, tx, ty); c.quadraticCurveTo(x + s * z * 0.5, (gy + ty) / 2, x + z * 0.12, gy); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(20,40,10,.35)'; c.lineWidth = Math.max(0.5, z * 0.02); c.stroke(); }
    return;
  }
  if (ft !== 35) return ps.apply(this, arguments);
  const kind = H(5) < 0.45 ? 'barrel' : H(5) < 0.75 ? 'column' : 'pear';
  const greens = [['#3e7a3a', '#6fae58', '#2f5e2c'], ['#3a6e5a', '#6aa888', '#2a5244'], ['#5a7a30', '#8cb05a', '#3e5a22'], ['#2e6a44', '#5aa070', '#1e4a30']][Math.floor(H(6) * 4)];
  const spineC = ['rgba(250,245,220,.9)', 'rgba(255,220,160,.9)', 'rgba(230,200,150,.85)'][Math.floor(H(7) * 3)], ow = Math.max(0.7, z * 0.03);
  const ribs = (x0, w, top, bot, n) => { c.strokeStyle = 'rgba(20,45,20,.5)'; c.lineWidth = Math.max(0.6, z * 0.035); for (let i = 1; i < n; i++) { const k = i / n * 2 - 1; c.beginPath(); c.moveTo(x0 + k * w, bot); c.quadraticCurveTo(x0 + k * w * 1.05, (bot + top) / 2, x0 + k * w * 0.4, top + z * 0.1); c.stroke(); } };
  const spines = (x0, w, top, bot, n, seed) => { c.strokeStyle = spineC; c.lineWidth = Math.max(0.6, z * 0.02); for (let i = 0; i < n; i++) { const k = (hash(id, i + seed, 31) - 0.5) * 1.6, yy = top + z * 0.2 + hash(id, i + seed, 32) * (bot - top - z * 0.3), xx = x0 + k * w * 0.9;
      c.fillStyle = 'rgba(255,250,235,.85)'; c.beginPath(); c.arc(xx, yy, Math.max(0.6, z * 0.03), 0, TAU); c.fill(); // a woolly areole
      c.beginPath(); for (const a of [-0.5, 0.2, 0.9]) { c.moveTo(xx, yy); c.lineTo(xx + Math.cos(a) * z * 0.12 * Math.sign(k || 1), yy - Math.sin(a) * z * 0.1); } c.stroke(); } };
  const body = (x0, w, top, bot) => { const gr = c.createLinearGradient(x0 - w, 0, x0 + w, 0); gr.addColorStop(0, greens[0]); gr.addColorStop(0.45, greens[1]); gr.addColorStop(1, greens[2]); c.fillStyle = gr;
    c.beginPath(); c.moveTo(x0 - w, bot); c.bezierCurveTo(x0 - w * 1.08, top + w * 0.6, x0 - w * 0.6, top, x0, top); c.bezierCurveTo(x0 + w * 0.6, top, x0 + w * 1.08, top + w * 0.6, x0 + w, bot); c.closePath(); c.fill(); c.strokeStyle = 'rgba(15,35,15,.6)'; c.lineWidth = ow; c.stroke(); };
  if (kind === 'barrel') { const w = z * (0.7 + H(8) * 0.45), top = Math.max(hy + z * 0.4, gy - z * (2 + H(9) * 1.1));
    body(x, w, top, gy); ribs(x, w, top, gy, 4 + Math.floor(H(11) * 4)); spines(x, w, top, gy, 14 + Math.floor(H(12) * 10), 0); }
  else if (kind === 'column') { const w = z * (0.45 + H(8) * 0.2), top = Math.max(hy + z * 0.4, gy - z * (2.6 + H(9) * 0.8));
    const arms = Math.floor(H(13) * 3); for (let a = 0; a < arms; a++) { const s = a % 2 ? 1 : -1, ay = gy - (gy - top) * (0.3 + H(14 + a) * 0.3), ax = x + s * w * 1.9, aw = w * 0.62, atop = ay - z * (0.7 + H(16 + a) * 0.6);
      c.fillStyle = greens[1]; c.beginPath(); c.moveTo(x + s * w * 0.6, ay + aw); c.quadraticCurveTo(ax, ay + aw * 1.2, ax, ay); c.lineTo(ax - s * aw * 0.0, ay); c.quadraticCurveTo(x + s * w * 1.4, ay - aw * 0.3, x + s * w * 0.6, ay - aw * 0.4); c.closePath(); c.fill(); c.strokeStyle = 'rgba(15,35,15,.6)'; c.lineWidth = ow; c.stroke();
      body(ax, aw, atop, ay + aw * 0.4); ribs(ax, aw, atop, ay + aw * 0.4, 3); spines(ax, aw, atop, ay, 5, 60 + a * 9); }
    body(x, w, top, gy); ribs(x, w, top, gy, 4 + Math.floor(H(11) * 2)); spines(x, w, top, gy, 12 + Math.floor(H(12) * 8), 0); }
  else { // prickly pear: stacked flat paddles
    const pads = [[0, 0, 1], [-0.55, -1, 0.75], [0.6, -1.05, 0.7], [0.1, -1.9, 0.6]].slice(0, 2 + Math.floor(H(15) * 3)), P0 = z * (0.75 + H(8) * 0.3);
    for (const [dx, dy, s] of pads) { const px = x + dx * P0, py = gy - P0 * 0.85 + dy * P0 * 0.95, rx = P0 * 0.55 * s, ry = P0 * 0.8 * s, rot = dx * 0.6;
      if (py - ry < hy + z * 0.3 && dy < 0) continue;
      const gr = c.createRadialGradient(px - rx * 0.3, py - ry * 0.3, 1, px, py, ry); gr.addColorStop(0, greens[1]); gr.addColorStop(1, greens[2]); c.fillStyle = gr; c.beginPath(); c.ellipse(px, py, rx, ry, rot, 0, TAU); c.fill(); c.strokeStyle = 'rgba(15,35,15,.6)'; c.lineWidth = ow; c.stroke();
      for (let i = 0; i < 7; i++) { const a = hash(id, i + dx * 10 + 40, 33) * TAU, rr = Math.sqrt(hash(id, i + dy * 10 + 50, 34)) * 0.8, ax = px + Math.cos(a) * rx * rr, ay = py + Math.sin(a) * ry * rr; c.fillStyle = spineC; c.beginPath(); c.arc(ax, ay, Math.max(0.6, z * 0.035), 0, TAU); c.fill(); c.strokeStyle = spineC; c.lineWidth = Math.max(0.5, z * 0.015); c.beginPath(); c.moveTo(ax, ay); c.lineTo(ax + z * 0.08, ay - z * 0.06); c.stroke(); } }
  }
}; })();
// where a cactus's flower sits: on top of whichever cactus grew there
function cactusTop(id, gy, hy, z) {
  const H = k => hash(id, k, 611), kind = H(5) < 0.45 ? 'barrel' : H(5) < 0.75 ? 'column' : 'pear';
  if (kind === 'barrel') return Math.max(hy + z * 0.4, gy - z * (2 + H(9) * 1.1)) + z * 0.15;
  if (kind === 'column') return Math.max(hy + z * 0.4, gy - z * (2.6 + H(9) * 0.8)) + z * 0.15;
  const P0 = z * (0.75 + H(8) * 0.3), pads = [[0, 0, 1], [-0.55, -1, 0.75], [0.6, -1.05, 0.7], [0.1, -1.9, 0.6]].slice(0, 2 + Math.floor(H(15) * 3));
  let top = gy; for (const [dx, dy, s] of pads) { const py = gy - P0 * 0.85 + dy * P0 * 0.95, ry = P0 * 0.8 * s; if (py - ry < hy + z * 0.3 && dy < 0) continue; if (py - ry < top) top = py - ry; }
  return top + z * 0.12;
}
