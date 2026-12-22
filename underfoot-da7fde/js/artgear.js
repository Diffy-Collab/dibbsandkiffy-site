// artgear.js — job outfits (Options → Display → Job outfits). Each job gets a little piece of gear, and not always
// a hat: foragers carry a leaf satchel, diggers wear a hard hat with a lamp, nurses a nurse's cap, haulers a basket
// strapped to their back, soldiers an acorn-cap helmet, supermajors a bark shield, weavers a silk spool,
// root tappers a little pail and rock-chewers goggles. Drawn into the cached ant sprite, so it costs nothing per frame.
'use strict';
function gearKind(a) {
  if (!a || a.enemy) return null;
  if (a.caste === 'worker' || !a.caste) return { forage: 'satchel', dig: 'hardhat', nurse: 'nursecap', haul: 'basket' }[a.job] || null;
  return { soldier: 'helmet', major: 'shield', weaver: 'spool', tapper: 'pail', chewer: 'goggles' }[a.caste] || null;
}
function drawJobGear(g, a, L, P) {
  const k = gearKind(a); if (!k) return;
  const { hx, hy, hs, gx, grx, gry, th } = P, H = L * hs, ow = Math.max(0.6, L * 0.008);
  const stroke = (c, w) => { g.strokeStyle = c; g.lineWidth = Math.max(0.5, w); g.stroke(); };
  const lgr = (x0, y0, x1, y1, cs) => { const gr = g.createLinearGradient(x0, y0, x1, y1); cs.forEach((c, i) => gr.addColorStop(i / (cs.length - 1), c)); return gr; };
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  if (k === 'nursecap') { // a folded white cap with a green leaf badge, perched on the head
    const cx = hx - H * 0.05, cy = hy - H * 0.78;
    g.beginPath(); g.moveTo(cx - H * 0.75, cy + H * 0.12); g.lineTo(cx - H * 0.55, cy - H * 0.42); g.quadraticCurveTo(cx, cy - H * 0.62, cx + H * 0.55, cy - H * 0.42); g.lineTo(cx + H * 0.75, cy + H * 0.12); g.quadraticCurveTo(cx, cy + H * 0.25, cx - H * 0.75, cy + H * 0.12); g.closePath();
    g.fillStyle = lgr(0, cy - H * 0.6, 0, cy + H * 0.2, ['#ffffff', '#eef0f4', '#c8ccd6']); g.fill(); stroke('rgba(70,80,100,.7)', ow);
    g.beginPath(); g.moveTo(cx - H * 0.7, cy + H * 0.02); g.quadraticCurveTo(cx, cy + H * 0.14, cx + H * 0.7, cy + H * 0.02); stroke('rgba(120,130,150,.6)', ow); // folded brim
    const cs = H * 0.15, ly = cy - H * 0.24; g.beginPath(); g.moveTo(cx - cs * 1.2, ly); g.quadraticCurveTo(cx, ly - cs * 1.1, cx + cs * 1.2, ly); g.quadraticCurveTo(cx, ly + cs * 1.1, cx - cs * 1.2, ly); g.fillStyle = '#4aa83a'; g.fill(); g.strokeStyle = 'rgba(30,80,20,.8)'; g.lineWidth = Math.max(0.4, ow * 0.6); g.beginPath(); g.moveTo(cx - cs, ly); g.lineTo(cx + cs, ly); g.stroke(); /* a little green leaf badge */
  } else if (k === 'hardhat') { // a yellow hard hat with a brim and a little headlamp
    const cx = hx - H * 0.05, cy = hy - H * 0.55;
    g.beginPath(); g.moveTo(cx - H * 0.85, cy); g.quadraticCurveTo(cx - H * 0.8, cy - H * 0.85, cx, cy - H * 0.88); g.quadraticCurveTo(cx + H * 0.8, cy - H * 0.85, cx + H * 0.85, cy); g.closePath();
    g.fillStyle = lgr(cx - H, 0, cx + H, 0, ['#fff2a0', '#ffc928', '#c88a00']); g.fill(); stroke('#6a4800', ow);
    g.beginPath(); g.moveTo(cx, cy - H * 0.86); g.lineTo(cx, cy); stroke('rgba(140,95,0,.6)', ow * 1.5); // the ridge
    g.beginPath(); g.ellipse(cx + H * 0.05, cy + H * 0.02, H * 1.05, H * 0.16, 0, 0, TAU); g.fillStyle = '#e0a810'; g.fill(); stroke('#6a4800', ow); // brim
    const lx = cx + H * 0.6, ly = cy - H * 0.38; g.beginPath(); g.arc(lx, ly, H * 0.2, 0, TAU); g.fillStyle = '#5a5e66'; g.fill(); stroke('#202226', ow);
    g.beginPath(); g.arc(lx + H * 0.04, ly, H * 0.12, 0, TAU); g.fillStyle = '#fff8c8'; g.fill();
    const lg = g.createRadialGradient(lx + H * 0.1, ly, 0, lx + H * 0.1, ly, H * 1.2); lg.addColorStop(0, 'rgba(255,245,180,.55)'); lg.addColorStop(1, 'rgba(255,245,180,0)'); g.fillStyle = lg; g.beginPath(); g.moveTo(lx, ly); g.lineTo(lx + H * 1.3, ly - H * 0.5); g.lineTo(lx + H * 1.3, ly + H * 0.5); g.closePath(); g.fill(); // lamp beam
    g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(cx - H * 0.35, cy - H * 0.55, H * 0.22, H * 0.09, -0.5, 0, TAU); g.fill();
  } else if (k === 'helmet') { // an acorn-cap helmet: scaly, with a little stalk on top
    const cx = hx - H * 0.08, cy = hy - H * 0.45, w = H * 1.02;
    g.beginPath(); g.moveTo(cx - w, cy + H * 0.1); g.quadraticCurveTo(cx - w, cy - H * 0.85, cx, cy - H * 0.9); g.quadraticCurveTo(cx + w, cy - H * 0.85, cx + w, cy + H * 0.1); g.quadraticCurveTo(cx, cy - H * 0.05, cx - w, cy + H * 0.1); g.closePath();
    g.fillStyle = lgr(cx - w, 0, cx + w, 0, ['#c8a070', '#8a6038', '#4e3218']); g.fill();
    g.save(); g.clip(); for (let r = 0; r < 4; r++) for (let i = -4; i <= 4; i++) { const sx = cx + i * w * 0.24 + (r % 2) * w * 0.12, sy = cy - H * 0.72 + r * H * 0.22; g.beginPath(); g.moveTo(sx - w * 0.11, sy); g.lineTo(sx, sy + H * 0.16); g.lineTo(sx + w * 0.11, sy); stroke('rgba(40,22,8,.6)', ow); } g.restore(); // scales
    g.beginPath(); g.moveTo(cx - w, cy + H * 0.1); g.quadraticCurveTo(cx - w, cy - H * 0.85, cx, cy - H * 0.9); g.quadraticCurveTo(cx + w, cy - H * 0.85, cx + w, cy + H * 0.1); stroke('#2a1808', ow);
    g.beginPath(); g.moveTo(cx - w * 1.02, cy + H * 0.1); g.quadraticCurveTo(cx, cy - H * 0.08, cx + w * 1.02, cy + H * 0.1); stroke('#3a2410', ow * 2.5); // rim
    g.beginPath(); g.moveTo(cx, cy - H * 0.88); g.quadraticCurveTo(cx + H * 0.08, cy - H * 1.15, cx + H * 0.2, cy - H * 1.2); stroke('#4e3218', Math.max(1, L * 0.018)); // stalk
  } else if (k === 'goggles') { // round goggles with a strap
    const cx = hx + H * 0.25, cy = hy - H * 0.28;
    g.beginPath(); g.moveTo(cx - H * 1.0, cy + H * 0.05); g.lineTo(cx - H * 0.2, cy); stroke('#3a2a1e', Math.max(1, L * 0.02)); // strap
    g.beginPath(); g.arc(cx, cy, H * 0.38, 0, TAU); g.fillStyle = '#7a6a58'; g.fill(); stroke('#2a1e14', ow);
    g.beginPath(); g.arc(cx, cy, H * 0.27, 0, TAU); const gl = g.createRadialGradient(cx - H * 0.1, cy - H * 0.1, 0, cx, cy, H * 0.27); gl.addColorStop(0, '#d8f4ff'); gl.addColorStop(1, '#4a8ab0'); g.fillStyle = gl; g.fill();
    g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.ellipse(cx - H * 0.09, cy - H * 0.1, H * 0.08, H * 0.05, -0.5, 0, TAU); g.fill();
  } else if (k === 'satchel') { // a leaf satchel slung over the shoulder, hanging at the side
    const bx = L * 0.02, by = L * 0.04, w = L * 0.085, h = L * 0.07;
    g.beginPath(); g.moveTo(L * 0.08, -L * 0.07 * th); g.quadraticCurveTo(L * 0.0, -L * 0.02, bx - w * 0.6, by - h * 0.3); stroke('#6a4a22', Math.max(0.8, L * 0.012)); // strap
    g.beginPath(); g.moveTo(bx - w, by - h * 0.4); g.quadraticCurveTo(bx - w * 1.05, by + h, bx, by + h); g.quadraticCurveTo(bx + w * 1.05, by + h, bx + w, by - h * 0.4); g.closePath();
    g.fillStyle = lgr(0, by - h, 0, by + h, ['#9ed870', '#5aa83a', '#2e6a1e']); g.fill(); stroke('#1e4a10', ow);
    g.beginPath(); g.moveTo(bx - w * 1.05, by - h * 0.45); g.quadraticCurveTo(bx, by + h * 0.25, bx + w * 1.05, by - h * 0.45); g.lineTo(bx + w * 0.9, by - h * 0.65); g.quadraticCurveTo(bx, by - h * 0.15, bx - w * 0.9, by - h * 0.65); g.closePath(); g.fillStyle = '#7cc254'; g.fill(); stroke('#1e4a10', ow); // flap
    g.beginPath(); g.moveTo(bx, by - h * 0.1); g.lineTo(bx, by + h * 0.85); stroke('rgba(220,250,190,.6)', ow); // leaf vein
    g.beginPath(); g.arc(bx, by + h * 0.05, L * 0.01, 0, TAU); g.fillStyle = '#d8b060'; g.fill(); // button
  } else if (k === 'basket') { // a woven basket strapped on the back
    const bx = L * (gx + 0.02), by = -L * gry * 0.95, w = L * 0.1, h = L * 0.085;
    g.beginPath(); g.moveTo(bx + w * 0.9, by + h * 0.2); g.quadraticCurveTo(L * 0.0, -L * 0.04, L * 0.05, L * 0.03); stroke('#6a4a22', Math.max(0.8, L * 0.012)); // strap
    g.beginPath(); g.moveTo(bx - w, by - h * 0.5); g.lineTo(bx + w, by - h * 0.5); g.lineTo(bx + w * 0.8, by + h * 0.5); g.lineTo(bx - w * 0.8, by + h * 0.5); g.closePath();
    g.fillStyle = lgr(bx - w, 0, bx + w, 0, ['#e0b070', '#b8843e', '#7a5020']); g.fill();
    g.save(); g.clip(); for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) { const ex = bx - w + (i + (r % 2) * 0.5) * w / 2.7, ey = by - h * 0.5 + (r + 0.5) * h / 4; g.beginPath(); g.ellipse(ex, ey, w / 6.5, h / 9, 0, 0, TAU); stroke('rgba(80,45,15,.55)', ow * 0.8); } g.restore(); // weave
    g.beginPath(); g.moveTo(bx - w, by - h * 0.5); g.lineTo(bx + w, by - h * 0.5); g.lineTo(bx + w * 0.8, by + h * 0.5); g.lineTo(bx - w * 0.8, by + h * 0.5); g.closePath(); stroke('#4a2c0c', ow);
    g.fillStyle = '#c8a050'; g.fillRect(bx - w * 1.05, by - h * 0.62, w * 2.1, h * 0.18); // rim
    for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(bx - w * 0.4 + i * w * 0.4, by - h * 0.62, L * 0.014, Math.PI, 0); g.fillStyle = ['#ffd24a', '#e88a3a', '#9ed870'][i]; g.fill(); } // a few crumbs piled inside
  } else if (k === 'shield') { // a round bark shield on the near side, with a boss
    const sx = L * 0.01, sy = L * 0.01, r = L * 0.085;
    g.beginPath(); g.arc(sx, sy, r, 0, TAU); g.fillStyle = lgr(sx - r, sy - r, sx + r, sy + r, ['#a87444', '#6a4220', '#3a2210']); g.fill(); stroke('#1e1006', ow * 1.5);
    g.beginPath(); for (let i = 0; i < 5; i++) { const yy = sy - r * 0.7 + i * r * 0.35; g.moveTo(sx - Math.sqrt(Math.max(0, r * r - (yy - sy) ** 2)) * 0.9, yy); g.quadraticCurveTo(sx, yy + r * 0.08, sx + Math.sqrt(Math.max(0, r * r - (yy - sy) ** 2)) * 0.9, yy); } stroke('rgba(30,15,5,.5)', ow); // bark grain
    g.beginPath(); g.arc(sx, sy, r * 0.28, 0, TAU); g.fillStyle = '#c8c0b0'; g.fill(); stroke('#4a4438', ow); g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.arc(sx - r * 0.08, sy - r * 0.08, r * 0.08, 0, TAU); g.fill(); // pebble boss
  } else if (k === 'spool') { // a spool of silk thread carried on the back
    const bx = L * (gx + 0.03), by = -L * gry * 0.9, w = L * 0.07, h = L * 0.06;
    g.fillStyle = '#8a5a30'; g.fillRect(bx - w, by - h, w * 0.3, h * 2); g.fillRect(bx + w * 0.7, by - h, w * 0.3, h * 2); // spool ends
    g.fillStyle = lgr(0, by - h * 0.8, 0, by + h * 0.8, ['#ffffff', '#f0ece4', '#c8c0b4']); g.fillRect(bx - w * 0.7, by - h * 0.8, w * 1.4, h * 1.6);
    g.beginPath(); for (let i = 0; i < 6; i++) { const xx = bx - w * 0.65 + i * w * 0.26; g.moveTo(xx, by - h * 0.8); g.lineTo(xx + w * 0.1, by + h * 0.8); } stroke('rgba(150,140,125,.6)', ow * 0.8); // wound thread
    g.beginPath(); g.moveTo(bx + w * 0.3, by + h * 0.8); g.quadraticCurveTo(bx + w * 0.6, by + h * 2, bx - w * 0.6, by + h * 2.4); stroke('rgba(255,255,255,.8)', ow); // a loose end
  } else if (k === 'pail') { // a little pail of sap hanging at the hip
    const bx = L * 0.0, by = L * 0.09, w = L * 0.045, h = L * 0.05;
    g.beginPath(); g.arc(bx, by - h * 0.6, w * 1.05, Math.PI * 1.05, Math.PI * 1.95); stroke('#5a5e66', Math.max(0.8, L * 0.008)); // handle
    g.beginPath(); g.moveTo(bx - w, by - h * 0.5); g.lineTo(bx + w, by - h * 0.5); g.lineTo(bx + w * 0.8, by + h * 0.5); g.lineTo(bx - w * 0.8, by + h * 0.5); g.closePath(); g.fillStyle = lgr(bx - w, 0, bx + w, 0, ['#d8dde4', '#9aa2ac', '#5a626c']); g.fill(); stroke('#2a2e34', ow);
    g.beginPath(); g.ellipse(bx, by - h * 0.5, w, h * 0.16, 0, 0, TAU); g.fillStyle = '#c8901e'; g.fill(); // sap inside
  }
  g.restore();
}
