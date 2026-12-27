// artdecor.js — redrawn decorations from the art review: toadstools with gills and warts, a balanced cairn,
// a moss cushion with spore stalks, a banded snail shell, a scaly acorn cap, a barbed feather, quartz prisms,
// a beetle trophy, a glow-worm lantern, a carved statue, a dew fountain and a petal throne.
'use strict';
function decorPiece(k, x, y, z, t) {
  const ow = Math.max(0.7, z * 0.022); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const shadow = (w, h = 0.07) => { ctx.fillStyle = 'rgba(20,10,4,.3)'; ctx.beginPath(); ctx.ellipse(x, y - z * 0.01, w * z, h * z, 0, 0, TAU); ctx.fill(); };
  if (k === 'mushroom') { shadow(0.55);
    for (const [ox, h, r, tilt] of [[-0.24, 0.6, 0.3, -0.08], [0.22, 0.4, 0.21, 0.12], [0.43, 0.16, 0.1, 0.2]]) {
      const sx = x + ox * z, cy = y - h * z;
      ctx.beginPath(); ctx.moveTo(sx - r * z * 0.28, y); ctx.quadraticCurveTo(sx - r * z * 0.42, y - z * 0.04, sx - r * z * 0.2, y - h * z * 0.25); ctx.lineTo(sx - r * z * 0.15, cy); ctx.lineTo(sx + r * z * 0.15, cy); ctx.lineTo(sx + r * z * 0.2, y - h * z * 0.25); ctx.quadraticCurveTo(sx + r * z * 0.42, y - z * 0.04, sx + r * z * 0.28, y); ctx.closePath();
      ctx.fillStyle = lg2(sx - r * z * 0.3, 0, sx + r * z * 0.3, 0, ['#fffdf6', '#efe6d4', '#b8a888']); ctx.fill(); ink(ow, 'rgba(80,60,40,.6)'); // stem with a bulb
      if (h > 0.3) { ctx.beginPath(); ctx.ellipse(sx, cy + h * z * 0.32, r * z * 0.3, r * z * 0.1, 0, 0, Math.PI); ctx.fillStyle = '#f4ecdc'; ctx.fill(); ink(ow * 0.7, 'rgba(80,60,40,.5)'); } // the ring
      ctx.save(); ctx.translate(sx, cy); ctx.rotate(tilt);
      ctx.beginPath(); ctx.ellipse(0, 0, r * z, r * z * 0.18, 0, 0, Math.PI); ctx.fillStyle = '#f0e2c8'; ctx.fill(); ctx.strokeStyle = 'rgba(140,110,80,.6)'; ctx.lineWidth = Math.max(0.4, z * 0.01); ctx.beginPath(); for (let i = -6; i <= 6; i++) { ctx.moveTo(0, r * z * 0.02); ctx.lineTo(i / 6 * r * z * 0.95, r * z * 0.12); } ctx.stroke(); // gills
      ctx.beginPath(); ctx.moveTo(-r * z, 0); ctx.bezierCurveTo(-r * z, -r * z * 0.9, r * z, -r * z * 0.9, r * z, 0); ctx.quadraticCurveTo(0, r * z * 0.08, -r * z, 0); ctx.closePath();
      ctx.fillStyle = rg2(-r * z * 0.3, -r * z * 0.5, 0.5, r * z * 1.1, ['#ff7a6a', '#e0281e', '#8a0e0a']); ctx.fill(); ink(ow, '#5a0806');
      ctx.save(); ctx.clip(); for (let i = 0; i < 7; i++) { const wx = (hash(i, ox * 9, 91) - 0.5) * r * z * 1.6, wy = -r * z * (0.12 + hash(i, ox * 9, 92) * 0.5), wr = r * z * (0.07 + hash(i, 3, 93) * 0.06); ctx.fillStyle = rg2(wx, wy, 0.3, wr, ['#ffffff', '#f0e8d8', '#c8b898'], -wr * 0.3, -wr * 0.3); ctx.beginPath(); ctx.ellipse(wx, wy, wr, wr * 0.75, 0, 0, TAU); ctx.fill(); }
        ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(-r * z * 0.35, -r * z * 0.5, r * z * 0.3, r * z * 0.1, -0.5, 0, TAU); ctx.fill(); ctx.restore();
      ctx.restore(); }
    ctx.strokeStyle = '#5fae3e'; ctx.lineWidth = Math.max(0.6, z * 0.02); ctx.beginPath(); for (let i = 0; i < 7; i++) { const gx = x - z * 0.55 + i * z * 0.17; ctx.moveTo(gx, y); ctx.lineTo(gx + (hash(i, 4, 94) - 0.5) * z * 0.1, y - z * (0.08 + hash(i, 5, 94) * 0.1)); } ctx.stroke();
  }
  else if (k === 'cairn') { shadow(0.5);
    for (const [ox, oy, r, s] of [[-0.24, -0.13, 0.21, 1], [0.2, -0.12, 0.2, 2], [-0.02, -0.38, 0.17, 3], [0.03, -0.58, 0.13, 4], [-0.01, -0.73, 0.08, 5]]) stone(x + ox * z, y + oy * z, r * z, 300 + s, 0.62);
    ctx.fillStyle = 'rgba(110,170,60,.85)'; for (let i = 0; i < 10; i++) { ctx.beginPath(); ctx.arc(x - z * 0.4 + hash(i, 1, 95) * z * 0.25 + (i > 5 ? z * 0.42 : 0), y - z * 0.05 - hash(i, 2, 95) * z * 0.12, z * (0.02 + hash(i, 3, 95) * 0.025), 0, TAU); ctx.fill(); } // moss at the base
    ctx.fillStyle = 'rgba(220,210,120,.75)'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(x + (hash(i, 4, 95) - 0.5) * z * 0.25, y - z * (0.35 + hash(i, 5, 95) * 0.15), z * 0.022, 0, TAU); ctx.fill(); } // lichen
  }
  else if (k === 'moss') { shadow(0.55);
    ctx.beginPath(); ctx.moveTo(x - z * 0.55, y); ctx.bezierCurveTo(x - z * 0.55, y - z * 0.32, x - z * 0.15, y - z * 0.36, x, y - z * 0.3); ctx.bezierCurveTo(x + z * 0.2, y - z * 0.4, x + z * 0.55, y - z * 0.28, x + z * 0.55, y); ctx.closePath();
    ctx.fillStyle = lg2(0, y - z * 0.38, 0, y, ['#a8d860', '#5e9a2e', '#2a5214']); ctx.fill(); ink(ow, '#1e3a0c');
    ctx.save(); ctx.clip(); ctx.lineWidth = Math.max(0.4, z * 0.012); for (let i = 0; i < 70; i++) { const px = x + (hash(i, 1, 96) - 0.5) * z * 1.1, py = y - hash(i, 2, 96) * z * 0.38, c = ['#c8f080', '#7ab83a', '#4a8a24', '#9ad050'][i % 4]; ctx.strokeStyle = c; ctx.beginPath(); for (let j = 0; j < 4; j++) { const a = j * Math.PI / 4 + i; ctx.moveTo(px - Math.cos(a) * z * 0.025, py - Math.sin(a) * z * 0.025); ctx.lineTo(px + Math.cos(a) * z * 0.025, py + Math.sin(a) * z * 0.025); } ctx.stroke(); } ctx.restore(); // tiny moss stars
    for (let i = 0; i < 6; i++) { const sx = x - z * 0.35 + i * z * 0.14, sy = y - z * (0.28 + Math.sin(i * 1.7) * 0.05), h = z * (0.18 + hash(i, 3, 96) * 0.14), lean = (hash(i, 4, 96) - 0.5) * z * 0.08; ctx.strokeStyle = '#b06a2a'; ctx.lineWidth = Math.max(0.5, z * 0.012); ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(sx + lean, sy - h * 0.6, sx + lean * 1.5, sy - h); ctx.stroke();
      ctx.fillStyle = rg2(sx + lean * 1.5, sy - h, 0.3, z * 0.035, ['#ffd080', '#a05a1a']); ctx.beginPath(); ctx.ellipse(sx + lean * 1.5, sy - h, z * 0.022, z * 0.035, lean / z * 3, 0, TAU); ctx.fill(); } // spore capsules
    ctx.fillStyle = rg2(x + z * 0.18, y - z * 0.34, 0.3, z * 0.04, ['#ffffff', 'rgba(150,210,240,.8)']); ctx.beginPath(); ctx.arc(x + z * 0.18, y - z * 0.33, z * 0.035, 0, TAU); ctx.fill(); // a dew bead
  }
  else if (k === 'shell') { shadow(0.45); const cx = x - z * 0.02, cy = y - z * 0.33, R = z * 0.34;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.fillStyle = rg2(cx, cy, 0.5, R, ['#fff0d0', '#e8b878', '#9a5a28'], -R * 0.35, -R * 0.4); ctx.fill(); ink(ow, '#4a2410');
    ctx.save(); ctx.clip();
    ctx.lineWidth = R * 0.2; ctx.strokeStyle = 'rgba(110,55,20,.55)'; ctx.beginPath(); for (let a = 0; a < 13; a += 0.15) { const r = R * 0.82 * (1 - a / 14); const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r; a ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke(); // the dark band
    ctx.lineWidth = Math.max(0.6, z * 0.018); ctx.strokeStyle = '#4a2410'; ctx.beginPath(); for (let a = 0; a < 13; a += 0.15) { const r = R * 0.98 * (1 - a / 13.5); const px = cx + Math.cos(a + 0.4) * r, py = cy + Math.sin(a + 0.4) * r; a ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke(); // suture line
    ctx.strokeStyle = 'rgba(90,45,15,.3)'; ctx.lineWidth = Math.max(0.4, z * 0.008); for (let i = 0; i < 30; i++) { const a = i * 0.42, r0 = R * (1 - a / 13.5); ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r0 * 0.75, cy + Math.sin(a) * r0 * 0.75); ctx.lineTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); ctx.stroke(); } // growth lines
    ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.beginPath(); ctx.ellipse(cx - R * 0.4, cy - R * 0.45, R * 0.28, R * 0.1, -0.7, 0, TAU); ctx.fill(); ctx.restore();
    ctx.beginPath(); ctx.ellipse(cx + R * 0.72, cy + R * 0.55, R * 0.32, R * 0.42, -0.5, 0, TAU); ctx.fillStyle = '#f4e4c8'; ctx.fill(); ink(ow, '#4a2410'); // the lip
    ctx.beginPath(); ctx.ellipse(cx + R * 0.74, cy + R * 0.58, R * 0.2, R * 0.3, -0.5, 0, TAU); ctx.fillStyle = rg2(cx + R * 0.74, cy + R * 0.58, 0.3, R * 0.3, ['#1a0c04', '#4a2810']); ctx.fill();
  }
  else if (k === 'acorn') { shadow(0.48); const cy = y - z * 0.04;
    ctx.beginPath(); ctx.moveTo(x - z * 0.42, cy - z * 0.22); ctx.quadraticCurveTo(x - z * 0.42, cy + z * 0.02, x, cy + z * 0.02); ctx.quadraticCurveTo(x + z * 0.42, cy + z * 0.02, x + z * 0.42, cy - z * 0.22); ctx.closePath();
    ctx.fillStyle = lg2(x - z * 0.4, 0, x + z * 0.4, 0, ['#c8a888', '#8a6a4e', '#4e3828']); ctx.fill(); ink(ow, '#2a1a10');
    ctx.save(); ctx.clip(); for (let row = 0; row < 4; row++) for (let i = -6; i <= 6; i++) { const sx = x + i * z * 0.075 + (row % 2) * z * 0.037, sy = cy - z * 0.2 + row * z * 0.065; ctx.beginPath(); ctx.moveTo(sx - z * 0.04, sy); ctx.lineTo(sx, sy + z * 0.06); ctx.lineTo(sx + z * 0.04, sy); ctx.lineTo(sx, sy - z * 0.02); ctx.closePath(); ctx.fillStyle = ['#a88868', '#987858', '#b89878'][(i + row + 9) % 3]; ctx.fill(); ctx.strokeStyle = 'rgba(40,25,15,.55)'; ctx.lineWidth = Math.max(0.4, z * 0.01); ctx.stroke(); } ctx.restore(); // overlapping scales
    ctx.beginPath(); ctx.ellipse(x, cy - z * 0.22, z * 0.42, z * 0.08, 0, 0, TAU); ctx.fillStyle = rg2(x, cy - z * 0.22, 0.5, z * 0.42, ['#3a2416', '#6a4a30', '#b89878']); ctx.fill(); ink(ow, '#2a1a10'); // the hollow top
    ctx.strokeStyle = 'rgba(255,240,220,.5)'; ctx.lineWidth = Math.max(0.5, z * 0.015); ctx.beginPath(); ctx.ellipse(x, cy - z * 0.22, z * 0.41, z * 0.075, 0, 0.1, Math.PI - 0.1); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + z * 0.3, cy - z * 0.04); ctx.quadraticCurveTo(x + z * 0.5, cy - z * 0.05, x + z * 0.56, cy - z * 0.16); ctx.strokeStyle = '#4e342e'; ctx.lineWidth = Math.max(1, z * 0.05); ctx.stroke(); // stem
  }
  else if (k === 'feather') { ctx.save(); ctx.translate(x, y - z * 0.05); ctx.rotate(-0.55);
    const L = z * 1.25, vane = s => { ctx.beginPath(); ctx.moveTo(0, -L * 0.18); ctx.bezierCurveTo(s * z * 0.24, -L * 0.3, s * z * 0.2, -L * 0.85, 0, -L); ctx.lineTo(0, -L * 0.18); ctx.closePath(); };
    for (const s of [-1, 1]) { vane(s); ctx.fillStyle = lg2(0, -L, s * z * 0.22, -L * 0.5, s < 0 ? ['#c8d4dc', '#8ea2b0', '#5a6e7c'] : ['#e8eef2', '#b0c0cc', '#7a8e9c']); ctx.fill(); ink(Math.max(0.5, z * 0.012), 'rgba(50,65,80,.6)');
      ctx.save(); vane(s); ctx.clip(); ctx.strokeStyle = 'rgba(60,80,95,.45)'; ctx.lineWidth = Math.max(0.4, z * 0.008); ctx.beginPath(); for (let i = 0; i < 26; i++) { const v = -L * (0.2 + i / 26 * 0.78); ctx.moveTo(0, v); ctx.lineTo(s * z * 0.3, v + z * 0.18); } ctx.stroke();
        ctx.strokeStyle = 'rgba(40,55,70,.5)'; ctx.lineWidth = Math.max(0.6, z * 0.02); ctx.beginPath(); ctx.moveTo(s * z * 0.02, -L * 0.62); ctx.lineTo(s * z * 0.3, -L * 0.52); ctx.stroke(); ctx.restore(); } // barbs, and a split in the vane
    ctx.strokeStyle = 'rgba(230,235,240,.7)'; ctx.lineWidth = Math.max(0.5, z * 0.01); ctx.beginPath(); for (let i = 0; i < 10; i++) { const v = -L * (0.04 + i * 0.016), s = i % 2 ? 1 : -1; ctx.moveTo(0, v); ctx.quadraticCurveTo(s * z * 0.15, v - z * 0.05, s * z * (0.12 + (i % 3) * 0.04), v + z * 0.06); } ctx.stroke(); // downy base
    ctx.strokeStyle = '#f4f2ea'; ctx.lineWidth = Math.max(1, z * 0.03); ctx.beginPath(); ctx.moveTo(0, z * 0.02); ctx.lineTo(0, -L); ctx.stroke(); ctx.strokeStyle = 'rgba(120,110,90,.5)'; ctx.lineWidth = Math.max(0.4, z * 0.01); ctx.stroke(); // rachis
    ctx.restore();
  }
  else if (k === 'crystal') { shadow(0.45);
    ctx.beginPath(); ctx.ellipse(x, y - z * 0.06, z * 0.42, z * 0.12, 0, 0, TAU); ctx.fillStyle = rg2(x, y - z * 0.06, 0.5, z * 0.42, ['#b8aa98', '#6a5e50']); ctx.fill(); ink(ow, '#3a3028'); // rock base
    for (const [ox, h, w, tilt] of [[-0.2, 0.58, 0.11, -0.28], [0.22, 0.68, 0.12, 0.22], [0.02, 0.98, 0.15, -0.04], [0.12, 0.42, 0.08, 0.45]]) { ctx.save(); ctx.translate(x + ox * z, y - z * 0.08); ctx.rotate(tilt);
      const W = w * z, H = h * z, tip = W * 1.3;
      const face = (pts, c) => { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); ctx.fillStyle = c; ctx.fill(); };
      face([[-W, 0], [-W, -H + tip], [0, -H], [-W * 0.2, -H + tip * 0.7], [-W * 0.3, 0]], 'rgba(235,248,255,.92)');
      face([[-W * 0.3, 0], [-W * 0.2, -H + tip * 0.7], [0, -H], [W * 0.45, -H + tip * 0.8], [W * 0.45, 0]], 'rgba(185,220,245,.88)');
      face([[W * 0.45, 0], [W * 0.45, -H + tip * 0.8], [0, -H], [W, -H + tip], [W, 0]], 'rgba(120,165,205,.88)');
      ctx.beginPath(); ctx.moveTo(-W, 0); ctx.lineTo(-W, -H + tip); ctx.lineTo(0, -H); ctx.lineTo(W, -H + tip); ctx.lineTo(W, 0); ink(Math.max(0.6, z * 0.015), 'rgba(60,100,140,.8)');
      ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = Math.max(0.5, z * 0.01); ctx.beginPath(); ctx.moveTo(-W * 0.2, -H + tip * 0.7); ctx.lineTo(-W * 0.3, 0); ctx.moveTo(-W * 0.75, -H * 0.2); ctx.lineTo(-W * 0.75, -H * 0.6); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(-W * 0.9, -H * 0.5, W * 0.4, H * 0.06); ctx.restore(); }
    const sp = (Math.sin(t * 2) * 0.5 + 0.5); ctx.strokeStyle = `rgba(255,255,255,${(0.4 + sp * 0.6).toFixed(2)})`; ctx.lineWidth = Math.max(0.6, z * 0.015); ctx.beginPath(); const sx = x + z * 0.02, sy = y - z * 0.92, sr = z * (0.06 + sp * 0.05); ctx.moveTo(sx - sr, sy); ctx.lineTo(sx + sr, sy); ctx.moveTo(sx, sy - sr); ctx.lineTo(sx, sy + sr); ctx.stroke();
  }
  else if (k === 'bones') { shadow(0.42); // beetle trophy: a jewel-beetle shell on a wooden plinth
    ctx.beginPath(); ctx.moveTo(x - z * 0.4, y); ctx.lineTo(x - z * 0.34, y - z * 0.18); ctx.lineTo(x + z * 0.34, y - z * 0.18); ctx.lineTo(x + z * 0.4, y); ctx.closePath(); ctx.fillStyle = lg2(x - z * 0.4, 0, x + z * 0.4, 0, ['#b07a48', '#7a4a22', '#4a2810']); ctx.fill(); ink(ow, '#2a1608');
    ctx.fillStyle = '#d8b060'; ctx.fillRect(x - z * 0.14, y - z * 0.13, z * 0.28, z * 0.06); ctx.strokeStyle = 'rgba(90,60,10,.7)'; ctx.lineWidth = Math.max(0.4, z * 0.01); ctx.strokeRect(x - z * 0.14, y - z * 0.13, z * 0.28, z * 0.06); // brass plate
    const cy = y - z * 0.42; ctx.strokeStyle = '#1a2a20'; ctx.lineWidth = Math.max(0.8, z * 0.03); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(x + s * z * 0.18, cy + z * (i * 0.07 - 0.02)); ctx.lineTo(x + s * z * 0.3, cy + z * (i * 0.08)); ctx.lineTo(x + s * z * 0.33, y - z * 0.19); ctx.stroke(); }
    ctx.beginPath(); ctx.ellipse(x, cy - z * 0.17, z * 0.1, z * 0.08, 0, 0, TAU); ctx.fillStyle = rg2(x, cy - z * 0.17, 0.5, z * 0.1, ['#6af0a0', '#0a6a40', '#032a18']); ctx.fill(); ink(ow, '#021a10');
    ctx.beginPath(); ctx.ellipse(x, cy + z * 0.03, z * 0.22, z * 0.2, 0, 0, TAU); ctx.fillStyle = rg2(x, cy + z * 0.03, 0.5, z * 0.24, ['#b0ffc8', '#20b070', '#0a5a6a', '#2a1060'], -z * 0.07, -z * 0.08); ctx.fill(); ink(ow, '#020e10');
    ctx.save(); ctx.clip(); ctx.strokeStyle = 'rgba(255,200,80,.45)'; ctx.lineWidth = Math.max(0.5, z * 0.015); for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(x + i * z * 0.07, cy - z * 0.16); ctx.quadraticCurveTo(x + i * z * 0.09, cy + z * 0.03, x + i * z * 0.06, cy + z * 0.22); ctx.stroke(); } ctx.restore(); // gold ridges
    ctx.strokeStyle = 'rgba(0,20,20,.8)'; ctx.lineWidth = Math.max(0.6, z * 0.015); ctx.beginPath(); ctx.moveTo(x, cy - z * 0.16); ctx.lineTo(x, cy + z * 0.22); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.ellipse(x - z * 0.08, cy - z * 0.05, z * 0.06, z * 0.025, -0.6, 0, TAU); ctx.fill();
  }
  else if (k === 'lantern') { shadow(0.25);
    ctx.beginPath(); ctx.moveTo(x - z * 0.05, y); ctx.lineTo(x - z * 0.03, y - z * 1.15); ctx.lineTo(x + z * 0.03, y - z * 1.15); ctx.lineTo(x + z * 0.05, y); ctx.closePath(); ctx.fillStyle = lg2(x - z * 0.05, 0, x + z * 0.05, 0, ['#8a5a32', '#4a2a12']); ctx.fill(); ink(ow * 0.7, '#2a1408');
    ctx.strokeStyle = '#4a2a12'; ctx.lineWidth = Math.max(0.8, z * 0.035); ctx.beginPath(); ctx.moveTo(x, y - z * 1.12); ctx.quadraticCurveTo(x + z * 0.2, y - z * 1.25, x + z * 0.24, y - z * 1.12); ctx.stroke(); // hook
    const lx = x + z * 0.24, ly = y - z * 0.9, gl = 0.75 + Math.sin(t * 2.5) * 0.25;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(lx, ly, 0, lx, ly, z * 0.9); g.addColorStop(0, `rgba(180,255,140,${(0.4 * gl).toFixed(2)})`); g.addColorStop(1, 'rgba(180,255,140,0)'); ctx.fillStyle = g; ctx.fillRect(lx - z, ly - z, z * 2, z * 2); ctx.restore();
    ctx.strokeStyle = 'rgba(240,240,220,.8)'; ctx.lineWidth = Math.max(0.5, z * 0.01); ctx.beginPath(); ctx.moveTo(lx, y - z * 1.12); ctx.lineTo(lx, ly - z * 0.17); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(lx, ly, z * 0.14, z * 0.18, 0, 0, TAU); ctx.fillStyle = rg2(lx, ly, 0.5, z * 0.18, [`rgba(240,255,200,${(0.95).toFixed(2)})`, 'rgba(160,240,110,.85)', 'rgba(60,150,50,.75)']); ctx.fill(); ink(ow * 0.8, 'rgba(60,90,40,.8)');
    ctx.strokeStyle = 'rgba(90,120,50,.7)'; ctx.lineWidth = Math.max(0.5, z * 0.012); for (const s of [-0.6, 0, 0.6]) { ctx.beginPath(); ctx.ellipse(lx, ly, z * 0.14 * Math.abs(Math.cos(s)), z * 0.18, 0, -Math.PI / 2, Math.PI / 2, s < 0); ctx.stroke(); } // grass-blade cage
    ctx.fillStyle = `rgba(255,255,210,${gl.toFixed(2)})`; ctx.beginPath(); ctx.ellipse(lx, ly + z * 0.02, z * 0.04, z * 0.08, 0.2, 0, TAU); ctx.fill(); // the glow-worm
    ctx.fillStyle = '#6a4a2a'; ctx.beginPath(); ctx.ellipse(lx, ly - z * 0.17, z * 0.07, z * 0.03, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(lx, ly + z * 0.17, z * 0.05, z * 0.025, 0, 0, TAU); ctx.fill();
  }
  else if (k === 'statue') { shadow(0.6);
    ctx.beginPath(); ctx.moveTo(x - z * 0.58, y); ctx.lineTo(x - z * 0.58, y - z * 0.08); ctx.lineTo(x - z * 0.48, y - z * 0.12); ctx.lineTo(x - z * 0.48, y - z * 0.32); ctx.lineTo(x - z * 0.56, y - z * 0.36); ctx.lineTo(x + z * 0.56, y - z * 0.36); ctx.lineTo(x + z * 0.48, y - z * 0.32); ctx.lineTo(x + z * 0.48, y - z * 0.12); ctx.lineTo(x + z * 0.58, y - z * 0.08); ctx.lineTo(x + z * 0.58, y); ctx.closePath();
    ctx.fillStyle = lg2(x - z * 0.58, 0, x + z * 0.58, 0, ['#e4e0d8', '#b8b2a8', '#7a746c']); ctx.fill(); ink(ow, '#4a4640');
    ctx.strokeStyle = 'rgba(70,65,60,.55)'; ctx.lineWidth = Math.max(0.5, z * 0.012); ctx.beginPath(); ctx.moveTo(x - z * 0.3, y - z * 0.22); ctx.lineTo(x + z * 0.3, y - z * 0.22); ctx.moveTo(x - z * 0.22, y - z * 0.18); ctx.lineTo(x + z * 0.22, y - z * 0.18); ctx.stroke(); // carved lines
    ctx.fillStyle = 'rgba(100,150,60,.6)'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(x - z * 0.5 + hash(i, 1, 97) * z * 0.3, y - z * 0.03 - hash(i, 2, 97) * z * 0.1, z * 0.025, 0, TAU); ctx.fill(); }
    ctx.save(); ctx.translate(x, y - z * 0.75); antBody(ctx, { caste: 'soldier' }, z * 1.4, '#a8a49c', 0); ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.ellipse(x - z * 0.25, y - z * 0.82, z * 0.15, z * 0.05, -0.3, 0, TAU); ctx.fill();
  }
  else if (k === 'fountain') { shadow(0.5);
    ctx.beginPath(); ctx.moveTo(x - z * 0.12, y); ctx.lineTo(x - z * 0.08, y - z * 0.3); ctx.lineTo(x + z * 0.08, y - z * 0.3); ctx.lineTo(x + z * 0.12, y); ctx.closePath(); ctx.fillStyle = lg2(x - z * 0.12, 0, x + z * 0.12, 0, ['#d0ccc4', '#8a8680']); ctx.fill(); ink(ow, '#4a4640');
    ctx.beginPath(); ctx.moveTo(x - z * 0.5, y - z * 0.42); ctx.quadraticCurveTo(x - z * 0.45, y - z * 0.26, x, y - z * 0.26); ctx.quadraticCurveTo(x + z * 0.45, y - z * 0.26, x + z * 0.5, y - z * 0.42); ctx.closePath(); ctx.fillStyle = lg2(x - z * 0.5, 0, x + z * 0.5, 0, ['#e4e0d8', '#aaa49a', '#6a645c']); ctx.fill(); ink(ow, '#4a4640'); // stone bowl
    ctx.beginPath(); ctx.ellipse(x, y - z * 0.42, z * 0.5, z * 0.08, 0, 0, TAU); ctx.fillStyle = '#c8c4bc'; ctx.fill(); ink(ow, '#4a4640');
    ctx.beginPath(); ctx.ellipse(x, y - z * 0.42, z * 0.44, z * 0.06, 0, 0, TAU); ctx.fillStyle = rg2(x, y - z * 0.42, 0.5, z * 0.44, ['#d8f4ff', '#6ec0ea', '#2a7ab0']); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.65)'; ctx.lineWidth = Math.max(0.5, z * 0.012); for (let i = 0; i < 2; i++) { const p = (t * 0.6 + i / 2) % 1; ctx.globalAlpha = 1 - p; ctx.beginPath(); ctx.ellipse(x, y - z * 0.42, z * 0.06 + p * z * 0.36, z * 0.01 + p * z * 0.045, 0, 0, TAU); ctx.stroke(); } ctx.globalAlpha = 1; // ripples
    ctx.strokeStyle = 'rgba(190,235,255,.85)'; ctx.lineWidth = Math.max(0.8, z * 0.025); ctx.beginPath(); ctx.moveTo(x, y - z * 0.44); ctx.quadraticCurveTo(x, y - z * 0.85, x + z * 0.02, y - z * 0.78); ctx.stroke(); // the jet
    for (let i = 0; i < 6; i++) { const p = (t * 0.9 + i / 6) % 1, s = i % 2 ? 1 : -1, px = x + s * p * z * 0.38, py = y - z * 0.8 + (p * p * 1.6 - p * 0.3) * z * 0.25; ctx.fillStyle = rg2(px, py, 0.2, z * 0.04, ['#ffffff', 'rgba(140,210,245,.85)']); ctx.beginPath(); ctx.arc(px, py, Math.max(0.6, z * 0.03), 0, TAU); ctx.fill(); }
    ctx.fillStyle = 'rgba(100,160,60,.75)'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(x - z * 0.4 + i * z * 0.2, y - z * 0.31 + (i % 2) * z * 0.03, z * 0.03, 0, TAU); ctx.fill(); } // moss on the rim
  }
  else if (k === 'throne') { shadow(0.5);
    ctx.strokeStyle = '#5a3a1c'; ctx.lineWidth = Math.max(1, z * 0.05); for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x + s * z * 0.25, y); ctx.lineTo(x + s * z * 0.2, y - z * 0.22); ctx.stroke(); } // twig legs
    for (let i = 0; i < 7; i++) { const a = Math.PI * (1.05 + i / 6 * 0.9), px = x + Math.cos(a) * z * 0.34, py = y - z * 0.3 + Math.sin(a) * z * 0.34; ctx.save(); ctx.translate(px, py); ctx.rotate(a + Math.PI / 2);
      ctx.beginPath(); ctx.moveTo(0, z * 0.18); ctx.bezierCurveTo(-z * 0.18, z * 0.05, -z * 0.15, -z * 0.22, 0, -z * 0.26); ctx.bezierCurveTo(z * 0.15, -z * 0.22, z * 0.18, z * 0.05, 0, z * 0.18); ctx.closePath();
      ctx.fillStyle = lg2(0, -z * 0.26, 0, z * 0.18, i % 2 ? ['#ffd0e4', '#f48fb1', '#c2185b'] : ['#ffe0ee', '#f06292', '#ad1457']); ctx.fill(); ink(Math.max(0.5, z * 0.012), '#7a0a3a');
      ctx.strokeStyle = 'rgba(255,240,248,.6)'; ctx.lineWidth = Math.max(0.4, z * 0.008); ctx.beginPath(); for (const v of [-0.06, 0, 0.06]) { ctx.moveTo(0, z * 0.15); ctx.quadraticCurveTo(v * z, -z * 0.05, v * z * 1.5, -z * 0.2); } ctx.stroke(); ctx.restore(); }
    ctx.beginPath(); ctx.ellipse(x, y - z * 0.28, z * 0.36, z * 0.11, 0, 0, TAU); ctx.fillStyle = rg2(x, y - z * 0.3, 0.5, z * 0.36, ['#fff4a0', '#ffc828', '#c88a08']); ctx.fill(); ink(ow, '#7a5004'); // golden flower-heart seat
    ctx.fillStyle = '#8a5a04'; for (let i = 0; i < 18; i++) { const a = i * 2.4, d = z * 0.03 * Math.sqrt(i); ctx.beginPath(); ctx.arc(x + Math.cos(a) * d * 2.4, y - z * 0.29 + Math.sin(a) * d * 0.7, Math.max(0.5, z * 0.014), 0, TAU); ctx.fill(); } // stamens
    ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.ellipse(x - z * 0.12, y - z * 0.33, z * 0.1, z * 0.025, -0.1, 0, TAU); ctx.fill();
  }
}
window.drawDecorItems = function (tx0, tx1, ty0, ty1) {
  const z = cam.z, t = S.t;
  for (const d of S.decor || []) {
    if (d.b) continue; const m = d.s || 1; if (d.x < tx0 - 2 - m || d.x > tx1 + 2 + m || d.y < ty0 - 3 || d.y > ty1 + 2 + m) continue;
    if (d.y >= surf(d.x) && !seen(d.x, d.y)) continue;
    ctx.save(); if (isFlip('decor:' + d.x + ',' + d.k)) { ctx.translate(2 * wsx(d.x + 0.5), 0); ctx.scale(-1, 1); } try { decorPiece(d.k, wsx(d.x + 0.5), wsy(d.y + 1), z * m, t); } finally { ctx.restore(); }
  }
};
