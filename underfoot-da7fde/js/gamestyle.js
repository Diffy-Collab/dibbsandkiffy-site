// gamestyle.js — the storybook look: painted textures (wood planks, parchment, dark bark) made once at start-up,
// hand-drawn icons for the main menu and the Year in Review, and the review's own words.
const GTEX = {};
(function makeTextures() {
  const mk = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); f(g, w, h); return c.toDataURL('image/jpeg', 0.86); };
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
  // burnt, worn edges for parchment pages: a scorched fringe of uneven width, a charred rim, a few specks and scorch marks
  GTEX.burn = (() => { const w = 600, h = 800, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), id = g.createImageData(w, h), d = id.data;
    const nz = (x, y) => vn2(x / 38, y / 38, 717) * 0.65 + vn2(x / 11, y / 11, 718) * 0.35;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const e = Math.min(x, y, w - 1 - x, h - 1 - y), n = nz(x, y), reach = 10 + n * 34, i = (y * w + x) * 4;
      if (e > reach + 46) continue;
      let a = 0, r = 0, gg = 0, b = 0;
      if (e < reach) { const k = 1 - e / reach; r = 40 - k * 25; gg = 20 - k * 12; b = 6; a = Math.min(1, 0.25 + k * k * 1.1); } // scorched: dark brown to charcoal at the very edge
      else { const k = 1 - (e - reach) / 46; r = 120; gg = 70; b = 25; a = k * k * 0.32; } // a toasted stain fading inward
      d[i] = r; d[i + 1] = gg; d[i + 2] = b; d[i + 3] = Math.round(a * 255); }
    g.putImageData(id, 0, 0);
    // ember glow just inside the charred rim, in a few places
    for (let i = 0; i < 6; i++) { const side = i % 4, u = hash(i, 1, 719); const x = side === 0 ? u * w : side === 1 ? w - 18 : side === 2 ? u * w : 18, y = side === 0 ? 18 : side === 1 ? u * h : side === 2 ? h - 18 : u * h;
      const eg = g.createRadialGradient(x, y, 1, x, y, 26); eg.addColorStop(0, 'rgba(190,90,20,.22)'); eg.addColorStop(1, 'rgba(190,90,20,0)'); g.fillStyle = eg; g.fillRect(x - 26, y - 26, 52, 52); }
    // a couple of scorch marks and a ring stain
    for (let i = 0; i < 3; i++) { const x = 60 + hash(i, 2, 719) * (w - 120), y = 80 + hash(i, 3, 719) * (h - 160), r0 = 8 + hash(i, 4, 719) * 16; const sg = g.createRadialGradient(x, y, 1, x, y, r0); sg.addColorStop(0, 'rgba(70,35,10,.28)'); sg.addColorStop(0.6, 'rgba(110,60,20,.14)'); sg.addColorStop(1, 'rgba(110,60,20,0)'); g.fillStyle = sg; g.beginPath(); g.arc(x, y, r0, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(120,75,30,.16)'; g.lineWidth = 3; g.beginPath(); g.arc(w * 0.82, h * 0.86, 34, 0.3, 5.9); g.stroke();
    // ash specks near the edges
    for (let i = 0; i < 160; i++) { const side = i % 4, u = hash(i, 5, 719), v = hash(i, 6, 719) * 60; const x = side === 0 ? u * w : side === 1 ? w - v : side === 2 ? u * w : v, y = side === 0 ? v : side === 1 ? u * h : side === 2 ? h - v : u * h;
      g.fillStyle = `rgba(30,15,5,${(0.15 + hash(i, 7, 719) * 0.35).toFixed(2)})`; g.beginPath(); g.arc(x, y, 0.6 + hash(i, 8, 719) * 1.6, 0, 7); g.fill(); }
    return c.toDataURL(); })();
  // a see-through grain for interface panels: fine fibers, specks, a few scratches and scuffs; it sits over any panel color
  GTEX.grain = (() => { const w = 300, h = 300, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), id = g.createImageData(w, h), d = id.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, v = vn2(x / 9, y / 9, 731) - 0.5, s = Math.random(); // soft mottling and specks, no streaks
      if (v > 0) { d[i] = 255; d[i + 1] = 236; d[i + 2] = 200; d[i + 3] = Math.round(v * 16 + (s > 0.988 ? 26 : 0)); } else { d[i + 3] = Math.round(-v * 30 + (s < 0.01 ? 34 : 0)); } }
    g.putImageData(id, 0, 0); g.lineCap = 'round'; g.lineJoin = 'round';
    const wrap = (f) => { for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { g.save(); g.translate(ox, oy); f(); g.restore(); } };
    // little ant colonies carved into the panel, like an ant-farm cross-section: a mound, a winding shaft, side tunnels to roomy chambers, eggs, ants on the move
    const H = (a, b) => hash(a, b, 741);
    const spots = [[0.2, 0.12], [0.7, 0.42], [0.25, 0.68]];
    spots.forEach(([fx, fy], k) => { const cx = fx * w, top = fy * h, segs = [], rooms = [], shaft = [[cx, top]];
      let x = cx, y = top; for (let s = 0; s < 4; s++) { const nx = x + (H(k, s) - 0.5) * 16, ny = y + 18 + H(k, 10 + s) * 6; segs.push([x, y, (x + nx) / 2 + (s % 2 ? 5 : -5), (y + ny) / 2, nx, ny]); x = nx; y = ny; shaft.push([x, y]); }
      for (let s = 1; s < shaft.length; s++) { const [sx, sy] = shaft[s], side = (s + k) % 2 ? 1 : -1, l = 20 + H(k, 20 + s) * 14, ex = sx + side * l, ey = sy + 3 + H(k, 30 + s) * 5;
        segs.push([sx, sy, (sx + ex) / 2, sy - 3 + H(k, 40 + s) * 4, ex, ey]); const rx = 10 + H(k, 50 + s) * 5; rooms.push([ex + side * (rx - 3), ey, rx, 5 + H(k, 60 + s) * 2, H(k, 70 + s), side]);
        if (s === 2) { const dx = ex - side * 4, dy = ey + 16; segs.push([ex - side * 2, ey, ex - side * 6, ey + 9, dx, dy]); rooms.push([dx - side * 7, dy + 1, 8, 4.5, 0.2, -side]); } }
      rooms.push([x, y + 5, 12, 6, 0.9, 1]); // the royal chamber at the bottom
      const carve = (ox, oy, st, lw, pad) => { g.strokeStyle = st; g.lineWidth = lw; for (const q of segs) { g.beginPath(); g.moveTo(q[0] + ox, q[1] + oy); g.quadraticCurveTo(q[2] + ox, q[3] + oy, q[4] + ox, q[5] + oy); g.stroke(); }
        g.fillStyle = st; for (const r of rooms) { g.beginPath(); g.ellipse(r[0] + ox, r[1] + oy, r[2] + pad, r[3] + pad, 0, 0, 7); g.fill(); } };
      wrap(() => {
        g.fillStyle = 'rgba(0,0,0,.30)'; g.beginPath(); g.ellipse(cx, top + 1, 12, 5, 0, Math.PI, 0); g.fill(); g.fillStyle = 'rgba(255,236,200,.10)'; g.beginPath(); g.ellipse(cx, top, 12, 5, 0, Math.PI * 1.1, Math.PI * 1.6); g.lineWidth = 1; g.strokeStyle = 'rgba(255,236,200,.14)'; g.stroke(); // the mound
        carve(0, 1.4, 'rgba(255,236,200,.13)', 5, 0.6); carve(0, 0, 'rgba(0,0,0,.50)', 4.4, 0); // the light lower lip makes it read as carved in
        for (const r of rooms) if (r[4] < 0.5) for (let e = 0; e < 4; e++) { g.fillStyle = 'rgba(255,244,220,.32)'; g.beginPath(); g.ellipse(r[0] - 4.5 + e * 3, r[1] + r[3] * 0.45, 1.3, 0.9, 0, 0, 7); g.fill(); } // eggs
          else if (r[4] > 0.8) { g.fillStyle = 'rgba(255,226,180,.36)'; g.beginPath(); g.ellipse(r[0], r[1] + 1, 3.4, 1.8, 0, 0, 7); g.fill(); g.beginPath(); g.arc(r[0] + 3.6, r[1] + 0.6, 1.3, 0, 7); g.fill(); } // the queen
          else { g.fillStyle = 'rgba(255,214,120,.20)'; for (let e = 0; e < 3; e++) { g.beginPath(); g.arc(r[0] - 3 + e * 3, r[1] + r[3] * 0.5, 1.4, Math.PI, 0); g.fill(); } } // a little food pile
        for (let a = 0; a < 4; a++) { const q = segs[Math.floor(H(k, 100 + a) * segs.length)], u = 0.3 + H(k, 110 + a) * 0.4, px = (1 - u) * (1 - u) * q[0] + 2 * u * (1 - u) * q[2] + u * u * q[4], py = (1 - u) * (1 - u) * q[1] + 2 * u * (1 - u) * q[3] + u * u * q[5];
          g.save(); g.translate(px, py); g.rotate(Math.atan2(q[5] - q[1], q[4] - q[0]) + (a % 2 ? Math.PI : 0)); g.fillStyle = 'rgba(255,226,180,.38)'; for (const [bx, br] of [[-2.2, 1.1], [0, 0.7], [1.7, 0.9]]) { g.beginPath(); g.arc(bx, 0, br, 0, 7); g.fill(); } g.restore(); } }); }); // a tiny ant
    for (let i = 0; i < 9; i++) { const x = hash(i, 1, 733) * w, y = hash(i, 2, 733) * h, a = hash(i, 3, 733) * Math.PI, l = 12 + hash(i, 4, 733) * 40, lit = i % 3 === 0; // scratches
      wrap(() => { g.strokeStyle = lit ? 'rgba(255,236,200,.09)' : 'rgba(0,0,0,.17)'; g.lineWidth = 0.6 + hash(i, 5, 733) * 0.8; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + 3, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }); }
    for (let i = 0; i < 5; i++) { const x = hash(i, 6, 733) * w, y = hash(i, 7, 733) * h, r = 10 + hash(i, 8, 733) * 22; // scuffs and smudges
      wrap(() => { const sg = g.createRadialGradient(x, y, 1, x, y, r); sg.addColorStop(0, `rgba(${i % 2 ? '0,0,0' : '255,236,200'},${i % 2 ? 0.14 : 0.05})`); sg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = sg; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }); }
    return c.toDataURL(); })();
  const r = document.documentElement.style; r.setProperty('--tex-wood', `url(${GTEX.wood})`); r.setProperty('--tex-paper', `url(${GTEX.paper})`); r.setProperty('--tex-bark', `url(${GTEX.bark})`); r.setProperty('--tex-burn', `url(${GTEX.burn})`); r.setProperty('--tex-grain', `url(${GTEX.grain})`);
})();

// ---------- hand-drawn icons ----------
const GICON = {};
function gIcon(k) {
  if (GICON[k]) return GICON[k];
  const c = document.createElement('canvas'); c.width = c.height = 72; const g = c.getContext('2d'); g.lineJoin = g.lineCap = 'round';
  const gold = (y0, y1) => { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, '#fff1a8'); gr.addColorStop(0.45, '#f5c242'); gr.addColorStop(1, '#a86a10'); return gr; };
  const ink = '#3b220f';
  const leaf = (x, y, s, rot, col = '#6fae3c') => { g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = col; g.strokeStyle = '#2b4a14'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(s * 0.3, -s * 0.4, s * 0.8, -s * 0.4, s, 0); g.bezierCurveTo(s * 0.8, s * 0.4, s * 0.3, s * 0.4, 0, 0); g.fill(); g.stroke(); g.strokeStyle = 'rgba(220,245,180,.8)'; g.lineWidth = 1; g.beginPath(); g.moveTo(2, 0); g.lineTo(s - 3, 0); g.stroke(); g.restore(); };
  if (k === 'crown') { g.fillStyle = gold(16, 54); g.strokeStyle = ink; g.lineWidth = 2.5; g.beginPath(); g.moveTo(12, 52); g.lineTo(10, 22); g.lineTo(24, 36); g.lineTo(36, 14); g.lineTo(48, 36); g.lineTo(62, 22); g.lineTo(60, 52); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#c62828'; for (const [x, y] of [[36, 40], [22, 44], [50, 44]]) { g.beginPath(); g.arc(x, y, 3.6, 0, 7); g.fill(); g.stroke(); } g.fillStyle = gold(50, 60); g.fillRect(12, 50, 48, 7); g.strokeRect(12, 50, 48, 7); }
  else if (k === 'scroll') { g.fillStyle = '#f1e0bc'; g.strokeStyle = ink; g.lineWidth = 2.5; g.beginPath(); g.roundRect(16, 14, 40, 44, 4); g.fill(); g.stroke(); g.fillStyle = '#c99a5a'; for (const y of [12, 56]) { g.beginPath(); g.roundRect(10, y - 5, 52, 10, 5); g.fill(); g.stroke(); } g.strokeStyle = 'rgba(80,50,20,.6)'; g.lineWidth = 2; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(22, 24 + i * 7); g.lineTo(50 - (i % 2) * 8, 24 + i * 7); g.stroke(); } g.fillStyle = '#b3261e'; g.beginPath(); g.arc(48, 46, 6, 0, 7); g.fill(); }
  else if (k === 'medal') { g.fillStyle = '#2f6fb0'; g.strokeStyle = ink; g.lineWidth = 2.5; g.beginPath(); g.moveTo(22, 6); g.lineTo(32, 32); g.lineTo(40, 32); g.lineTo(30, 6); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#c62828'; g.beginPath(); g.moveTo(50, 6); g.lineTo(40, 32); g.lineTo(32, 32); g.lineTo(42, 6); g.closePath(); g.fill(); g.stroke(); g.fillStyle = gold(30, 66); g.beginPath(); g.arc(36, 46, 16, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#fff6c0'; g.font = '700 18px Gluten, Fredoka, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('★', 36, 47); }
  else if (k === 'shovel') { g.strokeStyle = ink; g.lineWidth = 2.5; g.fillStyle = '#9a6a3c'; g.save(); g.translate(36, 36); g.rotate(-0.7); g.fillRect(-3.5, -30, 7, 36); g.strokeRect(-3.5, -30, 7, 36); g.fillStyle = '#b8c2c8'; g.beginPath(); g.moveTo(-11, 4); g.lineTo(11, 4); g.lineTo(9, 22); g.quadraticCurveTo(0, 32, -9, 22); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#7e5230'; g.beginPath(); g.roundRect(-8, -36, 16, 7, 3); g.fill(); g.stroke(); g.restore(); g.fillStyle = '#8a5a32'; g.beginPath(); g.ellipse(46, 60, 18, 6, 0, Math.PI, 0); g.fill(); leaf(46, 54, 16, -1.2); leaf(46, 54, 13, -2.4, '#8bc34a'); }
  else if (k === 'book') { g.strokeStyle = ink; g.lineWidth = 2.5; g.fillStyle = '#7a3a1c'; g.beginPath(); g.moveTo(36, 18); g.lineTo(8, 14); g.lineTo(8, 56); g.lineTo(36, 60); g.lineTo(64, 56); g.lineTo(64, 14); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#f6ead0'; g.beginPath(); g.moveTo(36, 20); g.lineTo(12, 17); g.lineTo(12, 52); g.lineTo(36, 56); g.closePath(); g.fill(); g.beginPath(); g.moveTo(36, 20); g.lineTo(60, 17); g.lineTo(60, 52); g.lineTo(36, 56); g.closePath(); g.fill(); g.strokeStyle = 'rgba(80,50,20,.5)'; g.lineWidth = 1.6; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(16, 26 + i * 7); g.lineTo(32, 28 + i * 7); g.moveTo(40, 28 + i * 7); g.lineTo(56, 26 + i * 7); g.stroke(); } g.strokeStyle = ink; g.lineWidth = 2; g.beginPath(); g.moveTo(36, 20); g.lineTo(36, 56); g.stroke(); }
  else if (k === 'play') { leaf(14, 36, 46, 0, '#7cc24a'); g.fillStyle = '#fff6d8'; g.strokeStyle = ink; g.lineWidth = 2.5; g.beginPath(); g.moveTo(30, 24); g.lineTo(48, 36); g.lineTo(30, 48); g.closePath(); g.fill(); g.stroke(); }
  else if (k === 'egg') { gEllOn2(g, 36, 40, 15, 20, '#fffaf0', '#c9b58e'); g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.ellipse(30, 32, 4, 6, -0.4, 0, 7); g.fill(); }
  else if (k === 'lost') { g.fillStyle = '#9a8a76'; g.strokeStyle = ink; g.lineWidth = 2.5; g.beginPath(); g.moveTo(20, 60); g.lineTo(20, 28); g.arc(36, 28, 16, Math.PI, 0); g.lineTo(52, 60); g.closePath(); g.fill(); g.stroke(); g.strokeStyle = '#5a4a3a'; g.lineWidth = 3; g.beginPath(); g.moveTo(36, 22); g.lineTo(36, 44); g.moveTo(28, 30); g.lineTo(44, 30); g.stroke(); leaf(10, 60, 20, -0.3, '#7cb342'); g.fillStyle = '#5a8a2a'; g.fillRect(8, 59, 56, 3); }
  else if (k === 'food') { const keep = ctx; try { ctx = g; drawItem('s', 24, 30, 18); drawItem('p', 46, 46, 18); drawItem('e', 22, 52, 12); } finally { ctx = keep; } }
  else if (k === 'dig') { g.fillStyle = '#8a5a32'; g.strokeStyle = ink; g.lineWidth = 2.5; g.beginPath(); g.roundRect(6, 10, 60, 52, 10); g.fill(); g.stroke(); g.fillStyle = '#2e1b0e'; g.beginPath(); g.moveTo(30, 10); g.quadraticCurveTo(26, 30, 18, 38); g.quadraticCurveTo(30, 52, 52, 46); g.quadraticCurveTo(58, 42, 54, 36); g.quadraticCurveTo(40, 40, 30, 32); g.quadraticCurveTo(38, 22, 40, 10); g.closePath(); g.fill(); for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(${i % 2 ? '210,170,120' : '60,30,12'},.6)`; g.fillRect(10 + hash(i, 1, 7) * 50, 14 + hash(i, 2, 7) * 44, 3, 3); } }
  else if (k === 'fight') { g.strokeStyle = ink; g.lineWidth = 2.5; for (const s of [-1, 1]) { g.save(); g.translate(36, 38); g.scale(s, 1); g.rotate(-0.7); g.fillStyle = '#b8c2c8'; g.beginPath(); g.moveTo(-3, -28); g.lineTo(3, -28); g.lineTo(4, 10); g.lineTo(-4, 10); g.closePath(); g.fill(); g.stroke(); g.fillStyle = gold(8, 16); g.fillRect(-10, 10, 20, 5); g.strokeRect(-10, 10, 20, 5); g.fillStyle = '#7e5230'; g.fillRect(-3, 15, 6, 12); g.strokeRect(-3, 15, 6, 12); g.restore(); } }
  else if (k === 'curio') { g.fillStyle = '#c62828'; g.strokeStyle = ink; g.lineWidth = 2.5; g.beginPath(); g.moveTo(36, 6); g.lineTo(50, 34); g.lineTo(22, 34); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#f2c9a0'; g.beginPath(); g.arc(36, 40, 9, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#f5f5f5'; g.beginPath(); g.moveTo(26, 42); g.quadraticCurveTo(36, 66, 46, 42); g.quadraticCurveTo(36, 50, 26, 42); g.fill(); g.stroke(); g.fillStyle = '#3f7fbf'; g.beginPath(); g.roundRect(24, 52, 24, 12, 4); g.fill(); g.stroke(); }
  else if (k === 'crowd') { const im = hudCanvas('Workers'); g.drawImage(im, 2, 12, 38, 38); g.drawImage(im, 32, 8, 38, 38); g.drawImage(im, 16, 30, 40, 40); }
  else if (k === 'flag') { g.strokeStyle = ink; g.lineWidth = 3; g.beginPath(); g.moveTo(18, 64); g.lineTo(18, 8); g.stroke(); g.fillStyle = '#2e7d32'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(18, 10); g.quadraticCurveTo(38, 4, 58, 14); g.lineTo(52, 26); g.lineTo(58, 38); g.quadraticCurveTo(38, 30, 18, 36); g.closePath(); g.fill(); g.stroke(); g.fillStyle = gold(14, 32); g.font = '700 16px Gluten, sans-serif'; g.fillText('★', 30, 30); }
  else if (k === 'star' || k === 'star0') { const on = k === 'star'; g.fillStyle = on ? gold(6, 66) : 'rgba(80,60,40,.25)'; g.strokeStyle = on ? '#6a3e08' : 'rgba(80,60,40,.5)'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 13 : 30; g.lineTo(36 + Math.cos(a) * r, 38 + Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke(); if (on) { g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(30, 28, 6, 3, -0.6, 0, 7); g.fill(); } }
  return (GICON[k] = c.toDataURL());
}
function gEllOn2(g, x, y, rx, ry, c0, c1) { const gr = g.createRadialGradient(x - rx * 0.3, y - ry * 0.4, 1, x, y, Math.max(rx, ry)); gr.addColorStop(0, c0); gr.addColorStop(1, c1); g.fillStyle = gr; g.strokeStyle = '#3b220f'; g.lineWidth = 2.5; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); g.stroke(); }

// ---------- the year's story: a few lines written from what actually happened ----------
function yearStory(d, best, stars) {
  const P = a => a[Math.floor(Math.random() * a.length)], out = [];
  out.push(stars === 3 ? P(['What a year. Word of your colony has spread to every beetle in the meadow.', 'A golden year. The larders creaked, the tunnels hummed, and the queen barely had time to rest.', 'They\'ll be telling stories about this year under every rock for seasons to come.'])
    : stars === 2 ? P(['A steady, honest year of hauling and digging. The colony is growing into itself.', 'Not every day went to plan, but the colony ends the year stronger than it began.', 'Solid work. The nest is deeper, the brood is fed, and spring will find you ready.'])
    : P(['A hard year. The colony bent but it didn\'t break, and that counts for a lot.', 'Lean times. Even the oldest colonies have years like this one. Spring is coming.', 'A tough season underground. Rest up; the next year can only be kinder.']));
  if (d.food > 600) out.push(P([`Foragers hauled in ${d.food} loads of food. The larders have never smelled so sweet.`, `${d.food} loads of food came home. Somewhere a flower patch is wondering where its nectar went.`]));
  else if (d.food < 60) out.push('Food was scarce. More foragers or a bigger larder would help next year.');
  if (d.dug > 400) out.push(P([`Diggers carried out ${d.dug} mouthfuls of soil. The nest is a city now.`, `${d.dug} mouthfuls of soil dug. The tunnels go deeper than the oldest roots.`]));
  if (d.kills > 10) out.push(P([`Soldiers saw off ${d.kills} intruders. Spiders now give your mound a wide berth.`, `${d.kills} creatures beaten back. The colony knows how to look after itself.`]));
  if (d.lost > d.born * 0.7 && d.lost > 10) out.push(`It cost ${d.lost} ants along the way. The midden keeps a quiet count.`);
  if (d.cur > 0) out.push(d.cur === 1 ? 'And one strange treasure was dug up and carried home.' : `And ${d.cur} strange treasures were dug up and carried home.`);
  return out.slice(0, 3);
}
