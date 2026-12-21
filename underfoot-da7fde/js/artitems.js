// artitems.js — redrawn food and items from the art review. These are drawn many times a frame (food piles),
// so the extra detail only appears when the item is big enough on screen to show it.
'use strict';
(() => { const di = window.drawItem; window.drawItem = function (c, x, y, r) {
  if (r < 2.6 || !'pelfwc'.includes(c)) return di.apply(this, arguments);
  const ow = Math.max(0.6, r * 0.1), E = (cx, cy, rx, ry, col, rot = 0) => { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(cx, cy, Math.max(0.5, rx), Math.max(0.5, ry), rot, 0, TAU); ctx.fill(); };
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (c === 'p') { // a chunk of insect: a ridged shell plate, soft flesh at the torn edge, a spiny leg
    ctx.strokeStyle = '#3a1a10'; ctx.lineWidth = Math.max(1, r * 0.22); ctx.beginPath(); ctx.moveTo(x + r * 0.6, y - r * 0.35); ctx.lineTo(x + r * 1.05, y - r * 0.95); ctx.lineTo(x + r * 1.5, y - r * 0.75); ctx.stroke();
    ctx.strokeStyle = '#7a3a24'; ctx.lineWidth = Math.max(0.6, r * 0.1); ctx.stroke(); ctx.strokeStyle = '#3a1a10'; ctx.lineWidth = Math.max(0.5, r * 0.06); ctx.beginPath(); ctx.moveTo(x + r * 0.85, y - r * 0.7); ctx.lineTo(x + r * 0.7, y - r * 0.85); ctx.moveTo(x + r * 1.25, y - r * 0.85); ctx.lineTo(x + r * 1.3, y - r * 1.05); ctx.stroke(); // spines
    ctx.beginPath(); ctx.moveTo(x - r * 1.1, y + r * 0.35); ctx.quadraticCurveTo(x - r * 1.15, y - r * 0.2, x - r * 0.6, y - r * 0.6); ctx.lineTo(x + r * 0.2, y - r * 0.5); ctx.lineTo(x + r * 0.45, y - r * 0.75); ctx.lineTo(x + r * 0.8, y - r * 0.3); ctx.lineTo(x + r * 1.1, y - r * 0.1); ctx.quadraticCurveTo(x + r * 1.05, y + r * 0.55, x + r * 0.4, y + r * 0.7); ctx.quadraticCurveTo(x - r * 0.4, y + r * 0.8, x - r * 1.1, y + r * 0.35); ctx.closePath();
    ctx.fillStyle = r >= 4 ? rg2(x, y, 0.5, r * 1.2, ['#ffb0c0', '#e86a88', '#a8304e'], -r * 0.2, -r * 0.2) : '#e86a88'; ctx.fill(); ink(ow, '#5a1426');
    ctx.save(); ctx.clip();
    ctx.beginPath(); ctx.moveTo(x - r * 1.2, y - r * 0.9); ctx.lineTo(x + r * 1.2, y - r * 0.9); ctx.lineTo(x + r * 1.2, y - r * 0.15); ctx.quadraticCurveTo(x, y + r * 0.15, x - r * 1.2, y - r * 0.05); ctx.closePath(); ctx.fillStyle = r >= 4 ? lg2(0, y - r * 0.8, 0, y, ['#a85a3a', '#6a2a18', '#3a140a']) : '#6a2a18'; ctx.fill(); // shell plate on top
    ctx.strokeStyle = 'rgba(30,8,4,.6)'; ctx.lineWidth = Math.max(0.5, r * 0.07); ctx.beginPath(); for (const sx of [-0.55, -0.1, 0.35, 0.8]) { ctx.moveTo(x + sx * r, y - r * 0.75); ctx.quadraticCurveTo(x + (sx + 0.08) * r, y - r * 0.35, x + (sx + 0.05) * r, y - r * 0.05); } ctx.stroke(); // segment seams
    ctx.strokeStyle = 'rgba(255,220,230,.55)'; ctx.lineWidth = Math.max(0.4, r * 0.05); ctx.beginPath(); for (let i = 0; i < 4; i++) { ctx.moveTo(x - r * 0.8 + i * r * 0.45, y + r * 0.1); ctx.lineTo(x - r * 0.65 + i * r * 0.45, y + r * 0.55); } ctx.stroke(); // muscle fibers
    ctx.restore();
    E(x - r * 0.45, y - r * 0.45, r * 0.3, r * 0.1, 'rgba(255,230,210,.55)', -0.2);
  } else if (c === 'e') { // a seed: plump, outlined, with a ridge, speckles and a dark eye
    ctx.save(); ctx.translate(x, y); ctx.rotate(0.5);
    ctx.beginPath(); ctx.ellipse(0, 0, r * 1.25, r * 0.7, 0, 0, TAU); ctx.fillStyle = r >= 4 ? lg2(0, -r * 0.7, 0, r * 0.7, ['#f8e4b8', '#d8b47a', '#9a7040']) : '#d8b47a'; ctx.fill(); ink(ow, '#5a3a18');
    ctx.strokeStyle = 'rgba(120,80,40,.55)'; ctx.lineWidth = Math.max(0.6, r * 0.1); ctx.beginPath(); ctx.moveTo(-r * 1.1, -r * 0.05); ctx.quadraticCurveTo(0, r * 0.28, r * 1.05, -r * 0.02); ctx.stroke();
    if (r >= 4) { ctx.fillStyle = 'rgba(110,70,30,.45)'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc((hash(i, 1, 98) - 0.5) * r * 1.6, (hash(i, 2, 98) - 0.5) * r * 0.8, r * 0.06, 0, TAU); ctx.fill(); } }
    E(r * 1.0, r * 0.05, r * 0.16, r * 0.24, '#5a3a18'); E(-r * 0.4, -r * 0.35, r * 0.45, r * 0.12, 'rgba(255,255,255,.45)', -0.1);
    ctx.restore();
  } else if (c === 'l') { // a cut leaf piece: chewed edge, midrib, side veins, outline
    ctx.save(); ctx.translate(x, y); ctx.rotate(-0.5);
    const shape = () => { ctx.beginPath(); ctx.moveTo(-r * 1.4, 0); ctx.quadraticCurveTo(-r * 0.5, -r * 0.95, r * 0.6, -r * 0.8); for (let i = 0; i < 5; i++) ctx.lineTo(r * (1.3 - (i % 2) * 0.18), -r * 0.6 + i * r * 0.32); ctx.quadraticCurveTo(-r * 0.5, r * 0.9, -r * 1.4, 0); ctx.closePath(); };
    shape(); ctx.fillStyle = r >= 4 ? lg2(0, -r, 0, r, ['#a0e070', '#5cb840', '#2e7a22']) : '#5cb840'; ctx.fill(); ink(ow, '#1e5a14');
    ctx.strokeStyle = 'rgba(230,255,200,.75)'; ctx.lineWidth = Math.max(0.6, r * 0.1); ctx.beginPath(); ctx.moveTo(-r * 1.3, 0); ctx.lineTo(r * 1.1, 0); ctx.stroke();
    ctx.lineWidth = Math.max(0.4, r * 0.05); ctx.strokeStyle = 'rgba(220,250,190,.5)'; ctx.beginPath(); for (let i = 0; i < 4; i++) { const vx = -r * 0.9 + i * r * 0.5; ctx.moveTo(vx, 0); ctx.lineTo(vx + r * 0.35, -r * 0.55); ctx.moveTo(vx, 0); ctx.lineTo(vx + r * 0.35, r * 0.55); } ctx.stroke();
    ctx.strokeStyle = 'rgba(150,120,40,.7)'; ctx.lineWidth = Math.max(0.5, r * 0.08); ctx.beginPath(); for (let i = 0; i < 5; i++) ctx.lineTo(r * (1.25 - (i % 2) * 0.18), -r * 0.6 + i * r * 0.32); ctx.stroke(); // browning cut edge
    E(-r * 0.5, -r * 0.4, r * 0.4, r * 0.1, 'rgba(255,255,255,.3)', 0.15);
    ctx.restore();
  } else if (c === 'f') { // a tuft of fungus: a woolly cushion with swollen tips (what the ants eat)
    ctx.beginPath(); ctx.ellipse(x, y + r * 0.25, r * 1.1, r * 0.55, 0, 0, TAU); ctx.fillStyle = r >= 4 ? rg2(x, y + r * 0.2, 0.5, r * 1.1, ['#fffbf0', '#ece4cc', '#b8ac8c'], -r * 0.2, -r * 0.2) : '#ece4cc'; ctx.fill(); ink(ow, '#7a6e50');
    if (r >= 4) { ctx.strokeStyle = 'rgba(160,150,120,.5)'; ctx.lineWidth = Math.max(0.4, r * 0.04); ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = i * 0.63; ctx.moveTo(x + Math.cos(a) * r * 0.3, y + r * 0.25 + Math.sin(a) * r * 0.15); ctx.quadraticCurveTo(x + Math.cos(a + 0.5) * r * 0.7, y + r * 0.25 + Math.sin(a + 0.5) * r * 0.3, x + Math.cos(a + 0.2) * r * 0.95, y + r * 0.25 + Math.sin(a + 0.2) * r * 0.45); } ctx.stroke(); }
    for (let i = 0; i < 8; i++) { const a = Math.PI * (1.08 + i * 0.12), bx = x + Math.cos(a) * r * 0.8, by = y + r * 0.12 + Math.sin(a) * r * 0.62, br = r * (0.2 + (i % 3) * 0.04);
      ctx.strokeStyle = '#d8ceb0'; ctx.lineWidth = Math.max(0.5, r * 0.07); ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r * 0.4, y + r * 0.2 + Math.sin(a) * r * 0.25); ctx.lineTo(bx, by); ctx.stroke();
      ctx.beginPath(); ctx.arc(bx, by, br, 0, TAU); ctx.fillStyle = r >= 4 ? rg2(bx, by, 0.3, br, ['#ffffff', '#f4ecd4', '#c8b890'], -br * 0.3, -br * 0.35) : '#f4ecd4'; ctx.fill(); ink(Math.max(0.4, r * 0.05), 'rgba(120,108,80,.7)'); }
  } else if (c === 'w') { // trash: a split seed husk, a curl of shell and dark crumbs
    ctx.beginPath(); ctx.moveTo(x - r * 1.05, y + r * 0.35); ctx.quadraticCurveTo(x - r * 0.6, y - r * 0.7, x + r * 0.6, y - r * 0.5); ctx.quadraticCurveTo(x + r * 0.2, y - r * 0.15, x + r * 0.55, y + r * 0.05); ctx.quadraticCurveTo(x - r * 0.2, y + r * 0.6, x - r * 1.05, y + r * 0.35); ctx.closePath();
    ctx.fillStyle = r >= 4 ? lg2(0, y - r * 0.6, 0, y + r * 0.5, ['#c8b48a', '#8a7a5a', '#5a4a34']) : '#8a7a5a'; ctx.fill(); ink(ow, '#3a2e1e');
    ctx.strokeStyle = 'rgba(60,45,25,.55)'; ctx.lineWidth = Math.max(0.4, r * 0.06); ctx.beginPath(); ctx.moveTo(x - r * 0.8, y + r * 0.2); ctx.quadraticCurveTo(x - r * 0.2, y - r * 0.25, x + r * 0.4, y - r * 0.35); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + r * 0.7, y + r * 0.35, r * 0.32, Math.PI * 0.9, Math.PI * 2.3); ctx.strokeStyle = '#d8ccb4'; ctx.lineWidth = Math.max(0.8, r * 0.16); ctx.stroke(); ctx.strokeStyle = 'rgba(60,45,25,.5)'; ctx.lineWidth = Math.max(0.4, r * 0.05); ctx.stroke(); // shell curl
    ctx.fillStyle = '#3a2a1a'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(x - r * 0.6 + i * r * 0.45, y + r * 0.6 - (i % 2) * r * 0.12, r * (0.08 + (i % 2) * 0.05), 0, TAU); ctx.fill(); }
  } else if (c === 'c') { // a dead nestmate on its back, legs curled up
    const col = '#3a2e28', hi = '#6a5a50';
    ctx.strokeStyle = '#1e1714'; ctx.lineWidth = Math.max(0.6, r * 0.09);
    for (let i = -1; i <= 1; i++) { const lx = x + i * r * 0.32 + r * 0.05; ctx.beginPath(); ctx.moveTo(lx, y - r * 0.1); ctx.lineTo(lx + i * r * 0.18, y - r * 0.55); ctx.quadraticCurveTo(lx + i * r * 0.32 + r * 0.15, y - r * 0.75, lx + i * r * 0.1 + r * 0.25, y - r * 0.5); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(x + r * 0.95, y - r * 0.12); ctx.quadraticCurveTo(x + r * 1.3, y - r * 0.45, x + r * 1.5, y - r * 0.25); ctx.moveTo(x + r * 0.95, y - r * 0.08); ctx.quadraticCurveTo(x + r * 1.35, y - r * 0.15, x + r * 1.45, y + r * 0.1); ctx.stroke(); // limp antennae
    const seg = (cx, rx, ry) => { ctx.beginPath(); ctx.ellipse(cx, y, rx, ry, 0, 0, TAU); ctx.fillStyle = r >= 4 ? rg2(cx, y, 0.3, rx, [hi, col, '#1a1410'], -rx * 0.3, -ry * 0.4) : col; ctx.fill(); ink(Math.max(0.4, r * 0.06), '#120e0c'); };
    seg(x - r * 0.6, r * 0.55, r * 0.4); seg(x + r * 0.2, r * 0.33, r * 0.22); seg(x + r * 0.78, r * 0.3, r * 0.26);
    ctx.strokeStyle = 'rgba(180,170,160,.35)'; ctx.lineWidth = Math.max(0.4, r * 0.05); ctx.beginPath(); for (const sx of [-0.85, -0.6, -0.35]) { ctx.moveTo(x + sx * r, y - r * 0.32); ctx.lineTo(x + sx * r, y + r * 0.32); } ctx.stroke(); // abdomen bands, dull and dusty
  }
}; })();
