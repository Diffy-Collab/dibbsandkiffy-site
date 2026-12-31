// style.js — painted textures for panels: wood planks, bark and parchment (from Six Legs Marching), plus a honeycomb grain.
'use strict';
const GTEX = {};
(function () {
  const mk = (w, h, f, png) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); f(g, w, h); return png ? c.toDataURL() : c.toDataURL('image/jpeg', 0.86); };
  const rnd = (i, s) => hash(i, s, 991);
  // wood plank: warm grain lines that wrap around left to right so the plank can repeat
  GTEX.wood = mk(512, 96, (g, w, h) => {
    const base = g.createLinearGradient(0, 0, 0, h); base.addColorStop(0, '#9a6a3c'); base.addColorStop(0.5, '#7e5230'); base.addColorStop(1, '#5e3a1e'); g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 46; i++) { const y0 = rnd(i, 1) * h, amp = 1 + rnd(i, 2) * 5, ph = rnd(i, 3) * 6.28, k = 1 + Math.floor(rnd(i, 4) * 3);
      g.strokeStyle = `rgba(${rnd(i, 5) < 0.7 ? '50,26,10' : '200,150,96'},${(0.08 + rnd(i, 6) * 0.22).toFixed(2)})`; g.lineWidth = 0.6 + rnd(i, 7) * 1.8; g.beginPath();
      for (let x = 0; x <= w; x += 4) { const y = y0 + Math.sin(x / w * 6.28 * k + ph) * amp + Math.sin(x / w * 6.28 * (k + 3) + ph * 2) * amp * 0.3; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
    for (let i = 0; i < 2; i++) { const x = 90 + i * 260 + rnd(i, 8) * 60, y = 20 + rnd(i, 9) * 50; const kg = g.createRadialGradient(x, y, 1, x, y, 11); kg.addColorStop(0, 'rgba(40,18,6,.8)'); kg.addColorStop(0.5, 'rgba(70,36,14,.5)'); kg.addColorStop(1, 'rgba(70,36,14,0)'); g.fillStyle = kg; g.beginPath(); g.ellipse(x, y, 16, 8, 0, 0, 7); g.fill(); }
    const id = g.getImageData(0, 0, w, h), d = id.data; for (let p = 0; p < d.length; p += 4) { const n = (Math.random() - 0.5) * 16; d[p] += n; d[p + 1] += n; d[p + 2] += n; } g.putImageData(id, 0, 0);
  });
  // parchment: cream with fibers, speckles and soft blotches
  GTEX.paper = mk(256, 256, (g, w, h) => {
    g.fillStyle = '#f1e0bc'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 14; i++) for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { const x = rnd(i, 11) * w + ox, y = rnd(i, 12) * h + oy, r = 20 + rnd(i, 13) * 60, bg = g.createRadialGradient(x, y, 1, x, y, r); bg.addColorStop(0, `rgba(${rnd(i, 14) < 0.5 ? '200,160,100' : '255,248,225'},.22)`); bg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = bg; g.fillRect(0, 0, w, h); }
    g.lineCap = 'round'; for (let i = 0; i < 260; i++) for (const [ox, oy] of [[0, 0], [-w, 0], [0, -h], [-w, -h]]) { const x = rnd(i, 15) * w + ox + (ox ? 0 : 0), y = rnd(i, 16) * h + oy, a = rnd(i, 17) * 6.28, l = 2 + rnd(i, 18) * 9; g.strokeStyle = `rgba(120,85,45,${(0.05 + rnd(i, 19) * 0.12).toFixed(2)})`; g.lineWidth = 0.5 + rnd(i, 20) * 0.7; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    const id = g.getImageData(0, 0, w, h), d = id.data; for (let p = 0; p < d.length; p += 4) { const n = (Math.random() - 0.5) * 12; d[p] += n; d[p + 1] += n; d[p + 2] += n * 0.8; } g.putImageData(id, 0, 0);
  });
  // dark bark: deep brown with long fibers, for every other panel
  GTEX.bark = mk(256, 256, (g, w, h) => {
    g.fillStyle = '#24170d'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 120; i++) { const x0 = rnd(i, 21) * w, wav = rnd(i, 22) * 6.28; g.strokeStyle = `rgba(${rnd(i, 23) < 0.6 ? '0,0,0' : '120,84,50'},${(0.08 + rnd(i, 24) * 0.16).toFixed(2)})`; g.lineWidth = 0.6 + rnd(i, 25) * 2; g.beginPath();
      for (let y = -4; y <= h + 4; y += 6) { const x = x0 + Math.sin(y / h * 6.28 * 2 + wav) * 4; y < 0 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); }
    const id = g.getImageData(0, 0, w, h), d = id.data; for (let p = 0; p < d.length; p += 4) { const n = (Math.random() - 0.5) * 14; d[p] += n; d[p + 1] += n; d[p + 2] += n; } g.putImageData(id, 0, 0);
  });
  // faint honeycomb pressed into the panels
  GTEX.hex = mk(156, 90, (g, w, h) => { const r = 30, hx = (x, y) => { g.beginPath(); for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + i * TAU / 6; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); }; for (const [o, c] of [[1.2, 'rgba(255,226,170,.075)'], [0, 'rgba(0,0,0,.24)']]) { g.strokeStyle = c; g.lineWidth = 1.5; for (let y = -1; y < 4; y++) for (let x = -1; x < 5; x++) { hx((x + (y & 1) / 2) * 52, y * 45 + o); g.stroke(); } } }, 1);
  const r = document.documentElement.style; for (const k of ['wood', 'bark', 'paper', 'hex']) r.setProperty('--tex-' + k, `url(${GTEX[k]})`);
})();
