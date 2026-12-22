// artcreatures.js — redrawn creatures from the art review: shaded, outlined, with real anatomy and texture.
// Each replaces an older function of the same name, keeping its size, facing and animation hooks.
'use strict';
const lg2 = (x0, y0, x1, y1, stops) => { const g = ctx.createLinearGradient(x0, y0, x1, y1); stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c)); return g; };
const rg2 = (x, y, r0, r1, stops, ox = 0, oy = 0) => { const g = ctx.createRadialGradient(x + ox, y + oy, r0, x, y, r1); stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c)); return g; };
const ink = (w, c = 'rgba(20,12,6,.85)') => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke(); };

// ---------- giant anteater ----------
window.drawAnteater = function (c, z) {
  const digging = c.state === 'dig' || c.state === 'feed';
  ctx.rotate(digging ? Math.PI / 2 : 0);
  const left = !digging && Math.cos(c.ang) < 0; if (left) ctx.scale(-1, 1);
  const L = z * 3.2, st = c.path ? Math.sin(S.t * 6 + c.id) : 0, ow = Math.max(1, L * 0.018);
  if (!digging) ctx.translate(0, z * 0.5 - L * 0.85);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // far legs (darker), drawn first
  const leg = (lx, ph, front, far) => { ctx.save(); ctx.translate(lx * L, L * 0.28); ctx.rotate(st * ph * 0.35);
    const w = L * (front ? 0.11 : 0.12), h = L * 0.58; ctx.beginPath(); ctx.moveTo(-w, 0); ctx.quadraticCurveTo(-w * 1.15, h * 0.5, -w * 0.7, h); ctx.lineTo(w * 0.9, h); ctx.quadraticCurveTo(w * 1.1, h * 0.45, w, 0); ctx.closePath();
    ctx.fillStyle = front ? lg2(-w, 0, w, 0, far ? ['#9a9286', '#6e665c'] : ['#f2ece0', '#bdb3a2']) : lg2(-w, 0, w, 0, far ? ['#3a322c', '#241e1a'] : ['#5a4e44', '#2e2620']); ctx.fill(); ink(ow);
    if (front) { ctx.fillStyle = far ? '#141210' : '#1d1a18'; ctx.fillRect(-w * 1.02, h * 0.55, w * 2.0, h * 0.14); } // black wrist band
    ctx.fillStyle = '#2a2420'; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(-w * 0.5 + k * w * 0.55, h); ctx.quadraticCurveTo(-w * 0.2 + k * w * 0.55, h + L * 0.07, w * 0.25 + k * w * 0.55, h + L * 0.02); ctx.lineTo(-w * 0.3 + k * w * 0.55, h); ctx.fill(); } // curved claws
    ctx.restore(); };
  leg(-0.6, -1, false, true); leg(0.85, 1, true, true);
  // the great plume of a tail, coarse hair hanging below
  ctx.beginPath(); ctx.moveTo(-L * 1.05, -L * 0.18); ctx.quadraticCurveTo(-L * 2.0, -L * 0.95 - st * L * 0.05, -L * 2.25, L * 0.02); ctx.quadraticCurveTo(-L * 1.75, L * 0.32, -L * 0.98, L * 0.3); ctx.closePath();
  ctx.fillStyle = lg2(0, -L * 0.9, 0, L * 0.3, ['#6a5e52', '#3e352e', '#221c18']); ctx.fill(); ink(ow);
  ctx.strokeStyle = 'rgba(150,135,118,.5)'; ctx.lineWidth = Math.max(0.6, L * 0.008); for (let i = 0; i < 26; i++) { const u = i / 26, x = -L * (1.05 + u * 1.15), y = -L * (0.1 + Math.sin(u * Math.PI) * 0.7); ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - L * 0.08, y + L * 0.3, x - L * 0.04 + Math.sin(S.t * 2 + i) * L * 0.02, y + L * 0.55 + u * L * 0.1); ctx.stroke(); }
  // body: shaded barrel with fur strokes and a darker belly
  ctx.beginPath(); ctx.ellipse(0, 0, L * 1.2, L * 0.48, 0, 0, TAU); ctx.fillStyle = lg2(0, -L * 0.48, 0, L * 0.48, ['#a89888', '#7d6e62', '#4e4238']); ctx.fill(); ink(ow);
  ctx.save(); ctx.clip(); ctx.strokeStyle = 'rgba(60,48,40,.35)'; ctx.lineWidth = Math.max(0.6, L * 0.01); for (let i = 0; i < 60; i++) { const x = -L * 1.15 + (i % 20) * L * 0.12 + Math.floor(i / 20) * L * 0.04, y = -L * 0.3 + Math.floor(i / 20) * L * 0.28; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - L * 0.04, y + L * 0.08, x - L * 0.09, y + L * 0.14); ctx.stroke(); }
  ctx.fillStyle = 'rgba(40,30,24,.25)'; ctx.beginPath(); ctx.ellipse(0, L * 0.32, L * 1.1, L * 0.2, 0, 0, TAU); ctx.fill(); ctx.restore();
  // the black shoulder band edged in white, following the curve of the body
  ctx.beginPath(); ctx.moveTo(L * 0.72, -L * 0.36); ctx.quadraticCurveTo(L * 0.4, -L * 0.05, L * 0.18, L * 0.33); ctx.lineTo(L * 0.02, L * 0.3); ctx.quadraticCurveTo(L * 0.26, -L * 0.1, L * 0.5, -L * 0.45); ctx.closePath(); ctx.fillStyle = '#f2ece0'; ctx.fill();
  ctx.beginPath(); ctx.moveTo(L * 0.6, -L * 0.42); ctx.quadraticCurveTo(L * 0.32, -L * 0.08, L * 0.1, L * 0.32); ctx.lineTo(-L * 0.12, L * 0.28); ctx.quadraticCurveTo(L * 0.15, -L * 0.12, L * 0.36, -L * 0.47); ctx.closePath(); ctx.fillStyle = lg2(0, -L * 0.45, 0, L * 0.3, ['#2a2622', '#0e0c0a']); ctx.fill();
  // a short mane along the spine
  ctx.strokeStyle = '#5a4e44'; ctx.lineWidth = Math.max(0.8, L * 0.014); for (let i = 0; i < 16; i++) { const x = -L * 0.9 + i * L * 0.11, y = -L * 0.46 * Math.sqrt(Math.max(0, 1 - (x / (L * 1.2)) ** 2)); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - L * 0.06, y - L * 0.07 - (i % 3) * L * 0.015); ctx.stroke(); }
  leg(-0.9, 1, false, false); leg(0.55, -1, true, false);
  // the long tapering snout, with a tiny eye and ear
  ctx.beginPath(); ctx.moveTo(L * 0.88, -L * 0.34); ctx.quadraticCurveTo(L * 1.5, -L * 0.27, L * 2.28, L * 0.03); ctx.quadraticCurveTo(L * 2.33, L * 0.1, L * 2.26, L * 0.14); ctx.quadraticCurveTo(L * 1.5, L * 0.24, L * 0.95, L * 0.26); ctx.closePath();
  ctx.fillStyle = lg2(L * 0.9, -L * 0.3, L * 0.9, L * 0.25, ['#b0a090', '#8b7d70', '#5e5248']); ctx.fill(); ink(ow);
  ctx.fillStyle = 'rgba(30,24,20,.75)'; ctx.beginPath(); ctx.ellipse(L * 2.12, L * 0.08, L * 0.13, L * 0.06, 0.2, 0, TAU); ctx.fill(); // dark snout tip
  ctx.strokeStyle = 'rgba(40,30,24,.5)'; ctx.lineWidth = Math.max(0.6, L * 0.01); ctx.beginPath(); ctx.moveTo(L * 1.2, L * 0.16); ctx.quadraticCurveTo(L * 1.7, L * 0.15, L * 2.2, L * 0.12); ctx.stroke(); // mouth line
  ctx.fillStyle = '#5e5248'; ctx.beginPath(); ctx.ellipse(L * 1.04, -L * 0.36, L * 0.07, L * 0.1, -0.4, 0, TAU); ctx.fill(); ink(ow * 0.8); // ear
  ctx.fillStyle = '#0c0a08'; ctx.beginPath(); ctx.arc(L * 1.32, -L * 0.13, L * 0.045, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.arc(L * 1.31, -L * 0.145, L * 0.014, 0, TAU); ctx.fill();
};

// ---------- beetle cart: a dung beetle hauling a curled leaf ----------
window.drawBeetle = function (c, z, flip) {
  ctx.scale(flip, 1); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const bob = c.path ? Math.sin(S.t * 10 + c.id) * z * 0.03 : 0, st = Math.sin(S.t * 14 + c.id) * z * 0.06 * (c.path ? 1 : 0), ow = Math.max(0.8, z * 0.025);
  // the leaf cart: curled at the edges, veined, on a twig runner
  ctx.beginPath(); ctx.moveTo(-z * 1.18, z * 0.08); ctx.quadraticCurveTo(-z * 1.2, z * 0.3, -z * 0.78, z * 0.32); ctx.quadraticCurveTo(-z * 0.38, z * 0.3, -z * 0.36, z * 0.08); ctx.quadraticCurveTo(-z * 0.78, z * 0.18, -z * 1.18, z * 0.08); ctx.closePath();
  ctx.fillStyle = lg2(0, z * 0.05, 0, z * 0.32, ['#a8d468', '#6aa032', '#3e6e1c']); ctx.fill(); ink(ow, '#2a4a12');
  ctx.strokeStyle = 'rgba(230,250,190,.6)'; ctx.lineWidth = Math.max(0.6, z * 0.012); ctx.beginPath(); ctx.moveTo(-z * 1.12, z * 0.2); ctx.quadraticCurveTo(-z * 0.78, z * 0.25, -z * 0.42, z * 0.18); for (let k = 0; k < 4; k++) { const x = -z * (1.0 - k * 0.15); ctx.moveTo(x, z * 0.22); ctx.lineTo(x + z * 0.05, z * 0.13); ctx.moveTo(x, z * 0.22); ctx.lineTo(x + z * 0.06, z * 0.29); } ctx.stroke();
  if (c.load) for (let i = 0; i < Math.min(6, c.load.n); i++) drawItem(c.load.c, -z * 0.95 + (i % 3) * z * 0.2, z * 0.06 - Math.floor(i / 3) * z * 0.14, z * 0.08);
  ctx.strokeStyle = '#6a4a2a'; ctx.lineWidth = Math.max(1, z * 0.035); ctx.beginPath(); ctx.moveTo(-z * 0.38, z * 0.16); ctx.lineTo(-z * 0.12, z * 0.1 + bob); ctx.stroke(); // harness twig
  // legs: three jointed, spiny legs on the near side
  for (let i = 0; i < 3; i++) { const hx = -z * 0.12 + i * z * 0.24, sw = (i % 2 ? st : -st); ctx.strokeStyle = '#0e1a2c'; ctx.lineWidth = Math.max(1, z * 0.045); ctx.beginPath(); ctx.moveTo(hx, z * 0.16 + bob); ctx.lineTo(hx + z * 0.08 + sw, z * 0.26); ctx.lineTo(hx - z * 0.04 + sw, z * 0.37); ctx.stroke();
    ctx.lineWidth = Math.max(0.6, z * 0.015); ctx.beginPath(); ctx.moveTo(hx + z * 0.05 + sw, z * 0.3); ctx.lineTo(hx + z * 0.1 + sw, z * 0.3); ctx.stroke(); }
  // the domed, iridescent wing cases with a seam, ridges and a sharp highlight
  ctx.beginPath(); ctx.moveTo(-z * 0.32, z * 0.2 + bob); ctx.quadraticCurveTo(-z * 0.34, -z * 0.26 + bob, z * 0.12, -z * 0.24 + bob); ctx.quadraticCurveTo(z * 0.44, -z * 0.2 + bob, z * 0.44, z * 0.2 + bob); ctx.closePath();
  ctx.fillStyle = rg2(-z * 0.05, -z * 0.05 + bob, z * 0.02, z * 0.5, ['#5a84c0', '#2a4a80', '#142848', '#08111e'], -z * 0.1, -z * 0.12); ctx.fill(); ink(ow, '#04080e');
  ctx.save(); ctx.clip(); ctx.strokeStyle = 'rgba(120,220,200,.25)'; ctx.lineWidth = Math.max(0.6, z * 0.014); for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.moveTo(-z * 0.3 + k * z * 0.14, z * 0.2 + bob); ctx.quadraticCurveTo(-z * 0.28 + k * z * 0.14, -z * 0.1 + bob, -z * 0.12 + k * z * 0.12, -z * 0.24 + bob); ctx.stroke(); } ctx.restore();
  ctx.strokeStyle = 'rgba(160,220,255,.75)'; ctx.lineWidth = Math.max(0.8, z * 0.02); ctx.beginPath(); ctx.moveTo(z * 0.08, -z * 0.23 + bob); ctx.quadraticCurveTo(z * 0.1, 0 + bob, z * 0.06, z * 0.19 + bob); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.ellipse(-z * 0.1, -z * 0.12 + bob, z * 0.13, z * 0.045, -0.35, 0, TAU); ctx.fill();
  // pronotum, head with a little horn, clubbed antenna
  ctx.beginPath(); ctx.ellipse(z * 0.5, z * 0.04 + bob, z * 0.12, z * 0.13, 0, 0, TAU); ctx.fillStyle = rg2(z * 0.5, z * 0.04 + bob, 1, z * 0.13, ['#3a5a8a', '#0e1a2c'], -z * 0.04, -z * 0.05); ctx.fill(); ink(ow, '#04080e');
  ctx.beginPath(); ctx.ellipse(z * 0.62, z * 0.1 + bob, z * 0.08, z * 0.07, 0, 0, TAU); ctx.fillStyle = '#0a1422'; ctx.fill();
  ctx.fillStyle = '#0a1422'; ctx.beginPath(); ctx.moveTo(z * 0.62, z * 0.04 + bob); ctx.quadraticCurveTo(z * 0.72, -z * 0.12 + bob, z * 0.66, -z * 0.2 + bob); ctx.quadraticCurveTo(z * 0.64, -z * 0.06 + bob, z * 0.58, z * 0.05 + bob); ctx.fill();
  ctx.strokeStyle = '#1a2a40'; ctx.lineWidth = Math.max(0.7, z * 0.015); ctx.beginPath(); ctx.moveTo(z * 0.68, z * 0.08 + bob); ctx.lineTo(z * 0.78, z * 0.02 + bob); ctx.stroke(); ctx.fillStyle = '#c89a3a'; ctx.beginPath(); ctx.ellipse(z * 0.8, z * 0.01 + bob, z * 0.03, z * 0.02, 0.4, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.arc(z * 0.47, -z * 0.03 + bob, z * 0.025, 0, TAU); ctx.fill();
};

// ---------- jumping spider: fuzzy, big-eyed, bold markings ----------
window.artJumper = function (c, z) {
  const s = z * 0.5, hop = c.path ? Math.abs(Math.sin(S.t * 9 + c.id)) * z * 0.25 : 0, ow = Math.max(0.8, z * 0.02);
  ctx.translate(0, -hop); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // legs: banded, hairy, the front pair thick and raised
  const legs = far => { for (let i = 0; i < 4; i++) { const ax = s * (0.32 - i * 0.18), kx = ax + s * (0.25 - i * 0.1), ky = -s * (0.45 - (i === 0 ? 0.1 : 0)), fx = ax + s * (0.5 - i * 0.25), fy = s * 0.5;
      ctx.strokeStyle = far ? '#1a120e' : '#2e2018'; ctx.lineWidth = Math.max(1, z * (i === 0 ? 0.055 : 0.04)); ctx.beginPath(); ctx.moveTo(ax, 0); ctx.lineTo(kx, ky); ctx.lineTo(fx, fy); ctx.stroke();
      if (!far) { ctx.strokeStyle = 'rgba(230,220,200,.7)'; ctx.lineWidth = Math.max(0.8, z * 0.03); ctx.beginPath(); ctx.moveTo(kx + (fx - kx) * 0.35, ky + (fy - ky) * 0.35); ctx.lineTo(kx + (fx - kx) * 0.45, ky + (fy - ky) * 0.45); ctx.stroke();
        ctx.strokeStyle = 'rgba(200,190,170,.55)'; ctx.lineWidth = Math.max(0.4, z * 0.008); for (let k = 1; k < 5; k++) { const u = k / 5, px = ax + (kx - ax) * u, py = ky * u; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - s * 0.05, py - s * 0.06); ctx.stroke(); } } } };
  ctx.save(); ctx.translate(-s * 0.06, 0); ctx.globalAlpha = 0.85; legs(true); ctx.restore(); ctx.globalAlpha = 1;
  // abdomen: velvety black with white chevrons and a fringe of fuzz
  ctx.beginPath(); ctx.ellipse(-s * 0.48, -s * 0.05, s * 0.52, s * 0.4, 0, 0, TAU); ctx.fillStyle = rg2(-s * 0.48, -s * 0.05, 1, s * 0.55, ['#4a3a32', '#1e1612', '#0a0706'], -s * 0.15, -s * 0.15); ctx.fill(); ink(ow, '#000');
  ctx.fillStyle = '#f2eee6'; ctx.beginPath(); ctx.ellipse(-s * 0.5, -s * 0.2, s * 0.14, s * 0.09, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(240,235,225,.85)'; ctx.lineWidth = Math.max(0.8, z * 0.02); for (let k = 0; k < 3; k++) { const x = -s * (0.75 - k * 0.14); ctx.beginPath(); ctx.moveTo(x - s * 0.06, s * 0.02); ctx.lineTo(x, s * 0.1); ctx.lineTo(x + s * 0.06, s * 0.02); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(120,100,80,.6)'; ctx.lineWidth = Math.max(0.5, z * 0.01); for (let i = 0; i < 18; i++) { const a = Math.PI * (0.55 + i * 0.1); ctx.beginPath(); ctx.moveTo(-s * 0.48 + Math.cos(a) * s * 0.5, -s * 0.05 + Math.sin(a) * s * 0.38); ctx.lineTo(-s * 0.48 + Math.cos(a) * s * 0.6, -s * 0.05 + Math.sin(a) * s * 0.46); ctx.stroke(); }
  legs(false);
  // cephalothorax: big and boxy, with an iridescent sheen
  ctx.beginPath(); ctx.ellipse(s * 0.22, -s * 0.14, s * 0.44, s * 0.36, 0, 0, TAU); ctx.fillStyle = rg2(s * 0.22, -s * 0.14, 1, s * 0.46, ['#5a4636', '#2a1e16', '#100a08'], -s * 0.1, -s * 0.16); ctx.fill(); ink(ow, '#000');
  ctx.strokeStyle = 'rgba(240,200,120,.5)'; ctx.lineWidth = Math.max(0.6, z * 0.014); ctx.beginPath(); ctx.ellipse(s * 0.2, -s * 0.18, s * 0.36, s * 0.26, 0, Math.PI * 1.1, Math.PI * 1.75); ctx.stroke(); // tawny rim of hairs
  // shiny green-blue jaws and white fuzzy palps
  ctx.beginPath(); ctx.ellipse(s * 0.58, s * 0.12, s * 0.1, s * 0.15, -0.2, 0, TAU); ctx.fillStyle = rg2(s * 0.58, s * 0.12, 1, s * 0.16, ['#7af0d0', '#1a8a7a', '#0a3a34']); ctx.fill(); ink(ow * 0.8, '#000');
  ctx.fillStyle = '#efe8dc'; ctx.beginPath(); ctx.ellipse(s * 0.7, s * 0.02, s * 0.08, s * 0.06, 0, 0, TAU); ctx.fill(); ink(ow * 0.6, 'rgba(60,40,30,.6)');
  // the famous eyes: two huge front eyes with reflections, smaller ones beside and on top
  for (const [ex, ey, er] of [[s * 0.56, -s * 0.16, s * 0.16], [s * 0.52, s * 0.0, s * 0.1], [s * 0.3, -s * 0.42, s * 0.06]]) { ctx.beginPath(); ctx.arc(ex, ey, er, 0, TAU); ctx.fillStyle = rg2(ex, ey, 1, er, ['#3a4a5a', '#05070a']); ctx.fill(); ink(ow * 0.6, '#000');
    ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.arc(ex - er * 0.35, ey - er * 0.35, er * 0.3, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(120,200,255,.5)'; ctx.beginPath(); ctx.arc(ex + er * 0.3, ey + er * 0.3, er * 0.18, 0, TAU); ctx.fill(); }
};

// ---------- chrysalis: jade green, ridged, with a gold band ----------
window.artChrysalis = function (c, z) {
  const sp = BFLY_SP[bflySp(c)], age = clamp((S.t - (c.t0 || S.t)) / (DAY * BFLY.pupa), 0, 1), body = mixHex('#6fae3c', sp.a, age > 0.75 ? (age - 0.75) * 2.4 : 0), ow = Math.max(0.8, z * 0.015);
  const sway = Math.sin(S.t * 1.3 + c.id) * 0.06; ctx.lineCap = 'round';
  // the silk pad stays stuck to the branch; the chrysalis swings from it
  if (c.hang) { ctx.fillStyle = 'rgba(250,250,240,.9)'; ctx.beginPath(); ctx.ellipse(0, -z * 0.5, z * 0.05, z * 0.02, 0, 0, TAU); ctx.fill(); ctx.translate(0, -z * 0.5); ctx.rotate(sway); ctx.translate(0, z * 0.5); line([0, -z * 0.5, 0, -z * 0.38], Math.max(1, z * 0.025), '#2a1a10'); ctx.translate(0, -z * 0.08); }
  else { line([-z * 0.05, z * 0.45, -z * 0.03, -z * 0.18], Math.max(1, z * 0.035), '#4e7a2a'); line([-z * 0.13, z * 0.03, z * 0.12, -z * 0.02], Math.max(1, z * 0.012), 'rgba(250,250,240,.85)'); ctx.translate(z * 0.05, 0); ctx.rotate(0.12 + sway * 0.3); }
  // the case: a plump teardrop, widest at the shoulders, narrowing to the tail
  ctx.beginPath(); ctx.moveTo(0, -z * 0.36); ctx.bezierCurveTo(z * 0.17, -z * 0.32, z * 0.15, z * 0.1, z * 0.02, z * 0.3); ctx.quadraticCurveTo(0, z * 0.34, -z * 0.02, z * 0.3); ctx.bezierCurveTo(-z * 0.15, z * 0.1, -z * 0.17, -z * 0.32, 0, -z * 0.36); ctx.closePath();
  ctx.fillStyle = lg2(-z * 0.15, 0, z * 0.15, 0, [mixHex(body, '#ffffff', 0.35), body, mixHex(body, '#0a2a08', 0.5)]); ctx.fill(); ink(ow, 'rgba(20,50,10,.7)');
  ctx.save(); ctx.clip();
  ctx.strokeStyle = 'rgba(20,60,15,.35)'; ctx.lineWidth = Math.max(0.6, z * 0.012); for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(-z * 0.15, -z * 0.12 + k * z * 0.1); ctx.quadraticCurveTo(0, -z * 0.08 + k * z * 0.1, z * 0.15, -z * 0.12 + k * z * 0.1); ctx.stroke(); } // ring segments
  ctx.beginPath(); ctx.moveTo(-z * 0.12, -z * 0.18); ctx.quadraticCurveTo(-z * 0.02, z * 0.05, z * 0.05, z * 0.24); ctx.strokeStyle = 'rgba(20,60,15,.5)'; ctx.stroke(); // wing case outline
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(-z * 0.06, -z * 0.12, z * 0.03, z * 0.14, 0.15, 0, TAU); ctx.fill(); // shine
  ctx.restore();
  // a black-and-gold crown band, and gold flecks lower down
  ctx.strokeStyle = '#1a1208'; ctx.lineWidth = Math.max(1, z * 0.025); ctx.beginPath(); ctx.moveTo(-z * 0.14, -z * 0.17); ctx.quadraticCurveTo(0, -z * 0.13, z * 0.14, -z * 0.17); ctx.stroke();
  ctx.fillStyle = '#ffd24a'; for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.arc(i * z * 0.04, -z * 0.155 + Math.abs(i) * z * 0.006, Math.max(0.8, z * 0.016), 0, TAU); ctx.fill(); } for (const [x, y] of [[-z * 0.06, z * 0.12], [z * 0.07, z * 0.1], [0, z * 0.2]]) { ctx.beginPath(); ctx.arc(x, y, Math.max(0.6, z * 0.012), 0, TAU); ctx.fill(); }
};

// ---------- butterfly: shaded wings with a dark border, white dots, veins and an eyespot ----------
window.artButterfly = function (c, z) {
  const sp = BFLY_SP[bflySp(c)], sipping = c.sip > S.t, ph = S.t * 11 + c.id * 1.7, flap = sipping ? 0.85 + Math.sin(S.t * 1.5 + c.id) * 0.12 : Math.cos(ph) * 0.8 + 0.2;
  ctx.translate(0, Math.sin(S.t * 5 + c.id) * z * 0.1); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const wing = (fore, far) => {
    const sy = Math.sign(flap) * Math.max(0.12, Math.abs(flap)); ctx.save(); ctx.scale(1.3, 1.3 * sy * (far ? 0.88 : 1)); ctx.globalAlpha = far ? 0.8 : 1;
    const path = () => { ctx.beginPath(); if (fore) { ctx.moveTo(0, 0); ctx.bezierCurveTo(z * 0.1, -z * 0.45, z * 0.55, -z * 0.5, z * 0.45, -z * 0.12); ctx.closePath(); } else { ctx.moveTo(-z * 0.02, 0); ctx.bezierCurveTo(-z * 0.05, -z * 0.4, -z * 0.42, -z * 0.35, -z * 0.28, -z * 0.05); ctx.closePath(); } };
    path(); ctx.fillStyle = fore ? lg2(0, 0, z * 0.4, -z * 0.4, [mixHex(sp.a, '#ffffff', 0.25), sp.a, mixHex(sp.a, '#000000', 0.25)]) : lg2(0, 0, -z * 0.35, -z * 0.3, [mixHex(sp.a, '#ffffff', 0.2), sp.a, mixHex(sp.a, '#000000', 0.3)]); ctx.fill();
    ctx.save(); ctx.clip();
    ctx.strokeStyle = sp.b; ctx.lineWidth = Math.max(1.5, z * 0.07); path(); ctx.stroke(); // wide dark border
    ctx.fillStyle = 'rgba(255,255,255,.9)'; const dots = fore ? [[0.38, -0.36], [0.44, -0.27], [0.47, -0.18], [0.3, -0.42], [0.2, -0.44]] : [[-0.3, -0.28], [-0.36, -0.18], [-0.24, -0.34]]; for (const [dx, dy] of dots) { ctx.beginPath(); ctx.arc(dx * z, dy * z, Math.max(0.6, z * 0.017), 0, TAU); ctx.fill(); }
    ctx.strokeStyle = sp.b; ctx.globalAlpha *= 0.6; ctx.lineWidth = Math.max(0.6, z * 0.012); ctx.beginPath(); const vs = fore ? [[0.32, -0.4], [0.42, -0.3], [0.45, -0.18], [0.2, -0.42]] : [[-0.25, -0.3], [-0.33, -0.2], [-0.15, -0.34]]; for (const [vx, vy] of vs) { ctx.moveTo(0, 0); ctx.quadraticCurveTo(vx * z * 0.5, vy * z * 0.4, vx * z, vy * z); } ctx.stroke();
    ctx.restore(); ctx.globalAlpha = far ? 0.8 : 1;
    if (!fore) { ctx.fillStyle = sp.s; ctx.beginPath(); ctx.arc(-z * 0.2, -z * 0.12, Math.max(1, z * 0.04), 0, TAU); ctx.fill(); ctx.fillStyle = sp.b; ctx.beginPath(); ctx.arc(-z * 0.2, -z * 0.12, Math.max(0.6, z * 0.018), 0, TAU); ctx.fill(); } // eyespot
    path(); ink(Math.max(0.6, z * 0.012), 'rgba(0,0,0,.6)'); ctx.restore(); };
  ctx.save(); ctx.translate(-z * 0.03, 0); wing(true, true); wing(false, true); ctx.restore();
  // a fuzzy body, banded abdomen, head and clubbed antennae
  gEll(-z * 0.12, z * 0.03, z * 0.17, z * 0.045, 0.1, '#4a3c34', '#120c0a'); ctx.strokeStyle = 'rgba(200,180,150,.35)'; ctx.lineWidth = Math.max(0.5, z * 0.008); for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.moveTo(-z * (0.24 - k * 0.05), z * 0.0); ctx.lineTo(-z * (0.24 - k * 0.05), z * 0.07); ctx.stroke(); }
  gEll(z * 0.04, 0, z * 0.075, z * 0.065, 0, '#6a5a4a', '#140e0c'); ctx.strokeStyle = 'rgba(230,210,180,.4)'; for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; ctx.beginPath(); ctx.moveTo(z * 0.04 + Math.cos(a) * z * 0.06, Math.sin(a) * z * 0.055); ctx.lineTo(z * 0.04 + Math.cos(a) * z * 0.085, Math.sin(a) * z * 0.075); ctx.stroke(); }
  gEll(z * 0.12, -z * 0.02, z * 0.045, z * 0.045, 0, '#3a2e28', '#120c0a'); eye(z * 0.135, -z * 0.025, z * 0.02, true);
  line([z * 0.14, -z * 0.05, z * 0.26, -z * 0.22], Math.max(1, z * 0.012), '#1a1210'); line([z * 0.13, -z * 0.05, z * 0.22, -z * 0.24], Math.max(1, z * 0.012), '#1a1210');
  ctx.fillStyle = '#1a1210'; ctx.beginPath(); ctx.ellipse(z * 0.265, -z * 0.225, Math.max(1, z * 0.02), Math.max(0.7, z * 0.013), -0.9, 0, TAU); ctx.ellipse(z * 0.222, -z * 0.245, Math.max(1, z * 0.02), Math.max(0.7, z * 0.013), -1.2, 0, TAU); ctx.fill();
  wing(true, false); wing(false, false);
};

// ---------- ant cricket: small, plump, wingless, scaly and shiny ----------
ART2.cricket = (c, z) => {
  const ph = S.t * 6 + c.id, ow = Math.max(0.7, z * 0.018); ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // the big jumping legs behind, and two thin pairs in front
  ctx.strokeStyle = '#6a4a2a'; ctx.lineWidth = Math.max(1, z * 0.05); ctx.beginPath(); ctx.moveTo(-z * 0.12, z * 0.02); ctx.quadraticCurveTo(-z * 0.34, -z * 0.2 + Math.sin(ph) * z * 0.04, -z * 0.42, -z * 0.08); ctx.lineTo(-z * 0.32, z * 0.18); ctx.stroke();
  ctx.fillStyle = rg2(-z * 0.28, -z * 0.07, 1, z * 0.14, ['#c8a070', '#8a6038', '#4a3018']); ctx.beginPath(); ctx.ellipse(-z * 0.27, -z * 0.06, z * 0.15, z * 0.06, -0.55, 0, TAU); ctx.fill(); ink(ow, '#2a1808'); // fat thigh
  ctx.strokeStyle = '#5a3e22'; ctx.lineWidth = Math.max(0.8, z * 0.03); for (const lx of [0.04, 0.16]) { ctx.beginPath(); ctx.moveTo(lx * z, z * 0.06); ctx.lineTo(lx * z + z * 0.06 + Math.sin(ph + lx * 9) * z * 0.03, z * 0.14); ctx.lineTo(lx * z + z * 0.02, z * 0.2); ctx.stroke(); }
  // the body: a plump, segmented, glossy bean with a pale scaly sheen
  ctx.beginPath(); ctx.ellipse(-z * 0.05, 0, z * 0.3, z * 0.16, 0, 0, TAU); ctx.fillStyle = rg2(-z * 0.05, 0, 1, z * 0.32, ['#e0c49a', '#a87e4e', '#5a3c1e'], -z * 0.08, -z * 0.08); ctx.fill(); ink(ow, '#2a1808');
  ctx.save(); ctx.clip(); ctx.strokeStyle = 'rgba(70,45,20,.45)'; ctx.lineWidth = Math.max(0.6, z * 0.012); for (let k = 0; k < 5; k++) { const x = -z * 0.28 + k * z * 0.1; ctx.beginPath(); ctx.moveTo(x, -z * 0.16); ctx.quadraticCurveTo(x - z * 0.03, 0, x, z * 0.16); ctx.stroke(); } ctx.fillStyle = 'rgba(255,245,220,.45)'; ctx.beginPath(); ctx.ellipse(-z * 0.08, -z * 0.08, z * 0.18, z * 0.04, -0.1, 0, TAU); ctx.fill(); ctx.restore();
  // two little tail spikes (cerci)
  ctx.strokeStyle = '#7a5430'; ctx.lineWidth = Math.max(0.6, z * 0.014); for (const a of [-0.25, 0.15]) { ctx.beginPath(); ctx.moveTo(-z * 0.33, 0); ctx.lineTo(-z * 0.33 - Math.cos(a) * z * 0.16, Math.sin(a) * z * 0.16); ctx.stroke(); }
  // head with a dark eye and long sweeping antennae
  ctx.beginPath(); ctx.ellipse(z * 0.27, -z * 0.02, z * 0.11, z * 0.1, 0, 0, TAU); ctx.fillStyle = rg2(z * 0.27, -z * 0.02, 1, z * 0.12, ['#d0b080', '#8a6038']); ctx.fill(); ink(ow, '#2a1808'); eye(z * 0.31, -z * 0.04, z * 0.025, true);
  ctx.strokeStyle = '#6a4a2a'; ctx.lineWidth = Math.max(0.6, z * 0.012); ctx.beginPath(); ctx.moveTo(z * 0.35, -z * 0.08); ctx.quadraticCurveTo(z * 0.6, -z * 0.4 + Math.sin(ph * 0.7) * z * 0.05, z * 0.85, -z * 0.22); ctx.moveTo(z * 0.33, -z * 0.09); ctx.quadraticCurveTo(z * 0.5, -z * 0.45, z * 0.72, -z * 0.4); ctx.stroke();
  ctx.restore();
};

// ---------- honeybee: fuzzy thorax, banded abdomen, veined wings, pollen baskets ----------
window.artBee = function (c, z) {
  const fl = Math.sin(S.t * 60 + c.id) * 0.5 + 0.5, ow = Math.max(0.6, z * 0.012); ctx.translate(0, Math.sin(S.t * 7 + c.id) * z * 0.08); ctx.lineCap = 'round';
  const wingP = (x, y, rx, ry, rot) => { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, TAU); ctx.fillStyle = `rgba(225,238,255,${(0.35 + fl * 0.25).toFixed(2)})`; ctx.fill(); ctx.strokeStyle = 'rgba(80,90,110,.55)'; ctx.lineWidth = ow; ctx.stroke(); ctx.beginPath(); ctx.moveTo(-rx * 0.8, 0); ctx.lineTo(rx * 0.7, -ry * 0.2); ctx.moveTo(-rx * 0.3, -ry * 0.6); ctx.lineTo(rx * 0.2, ry * 0.5); ctx.stroke(); ctx.restore(); };
  wingP(-z * 0.02, -z * 0.2, z * 0.17, z * (0.06 + fl * 0.06), -0.5);
  // legs, the back ones carrying pollen
  ctx.strokeStyle = '#2a1a0a'; ctx.lineWidth = Math.max(0.6, z * 0.018); for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(z * (0.06 - i * 0.06), z * 0.06); ctx.lineTo(z * (0.02 - i * 0.08), z * 0.16); ctx.stroke(); }
  ctx.fillStyle = rg2(-z * 0.1, z * 0.17, 1, z * 0.05, ['#ffe07a', '#e0a020']); ctx.beginPath(); ctx.ellipse(-z * 0.1, z * 0.16, z * 0.045, z * 0.035, 0, 0, TAU); ctx.fill();
  // abdomen: golden with dark bands, fuzzy edge, a little sting
  ctx.beginPath(); ctx.ellipse(-z * 0.1, 0, z * 0.18, z * 0.12, 0, 0, TAU); ctx.fillStyle = rg2(-z * 0.1, 0, 1, z * 0.19, ['#ffd860', '#e0a020', '#8a5a08'], -z * 0.05, -z * 0.05); ctx.fill(); ink(ow, '#3a2408');
  ctx.save(); ctx.clip(); ctx.fillStyle = '#2a1808'; for (const sx of [-0.2, -0.11, -0.02]) { ctx.beginPath(); ctx.ellipse(sx * z, 0, z * 0.032, z * 0.13, 0.08, 0, TAU); ctx.fill(); } ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(-z * 0.12, -z * 0.07, z * 0.1, z * 0.025, -0.1, 0, TAU); ctx.fill(); ctx.restore();
  line([-z * 0.28, z * 0.0, -z * 0.33, z * 0.02], Math.max(0.6, z * 0.015), '#2a1808');
  // fuzzy thorax and head with a big compound eye
  ctx.beginPath(); ctx.arc(z * 0.1, -z * 0.01, z * 0.085, 0, TAU); ctx.fillStyle = rg2(z * 0.1, -z * 0.01, 1, z * 0.09, ['#a07840', '#5a3a18', '#24140a']); ctx.fill();
  ctx.strokeStyle = 'rgba(240,210,150,.7)'; ctx.lineWidth = Math.max(0.5, z * 0.01); for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; ctx.beginPath(); ctx.moveTo(z * 0.1 + Math.cos(a) * z * 0.07, -z * 0.01 + Math.sin(a) * z * 0.07); ctx.lineTo(z * 0.1 + Math.cos(a) * z * 0.1, -z * 0.01 + Math.sin(a) * z * 0.1); ctx.stroke(); }
  ctx.beginPath(); ctx.arc(z * 0.2, 0, z * 0.058, 0, TAU); ctx.fillStyle = '#1a1008'; ctx.fill(); ctx.beginPath(); ctx.ellipse(z * 0.215, -z * 0.01, z * 0.03, z * 0.04, 0.3, 0, TAU); ctx.fillStyle = rg2(z * 0.215, -z * 0.01, 1, z * 0.04, ['#5a5a6a', '#0a0a10']); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.arc(z * 0.205, -z * 0.03, z * 0.01, 0, TAU); ctx.fill();
  line([z * 0.22, -z * 0.05, z * 0.28, -z * 0.12, z * 0.32, -z * 0.1], Math.max(0.6, z * 0.01), '#1a1008');
  wingP(z * 0.06, -z * 0.18, z * 0.13, z * (0.05 + fl * 0.04), -0.3);
};

// ---------- springtail: a tiny segmented hexapod with a folded jumping fork ----------
window.artSpringtail = function (c, z) {
  const hop = c.fast > 1 ? Math.abs(Math.sin(S.t * 9 + c.id)) * z * 0.25 : 0, ow = Math.max(0.6, z * 0.012); ctx.translate(0, -hop); ctx.lineCap = 'round';
  ctx.strokeStyle = '#6a7a92'; ctx.lineWidth = Math.max(0.6, z * 0.014); for (let i = 0; i < 3; i++) { const x = -z * 0.02 + i * z * 0.07; ctx.beginPath(); ctx.moveTo(x, z * 0.24); ctx.lineTo(x + z * 0.03, z * 0.32); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(-z * 0.2, z * 0.25); ctx.quadraticCurveTo(-z * 0.05, z * 0.33, z * 0.05, z * 0.27); ctx.strokeStyle = '#8a9ab0'; ctx.lineWidth = Math.max(0.6, z * 0.016); ctx.stroke(); // the folded fork underneath
  for (let i = 0; i < 5; i++) { const x = -z * 0.17 + i * z * 0.075, r = z * (0.07 - Math.abs(i - 2) * 0.006); ctx.beginPath(); ctx.ellipse(x, z * 0.2, r * 1.05, r * 1.25, 0, 0, TAU); ctx.fillStyle = rg2(x, z * 0.2, 1, r * 1.3, ['#f0f4fa', '#b8c6da', '#6a7a96'], -r * 0.3, -r * 0.4); ctx.fill(); ink(ow, 'rgba(50,60,80,.6)'); }
  ctx.fillStyle = 'rgba(60,70,100,.45)'; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(-z * 0.18 + hash(c.id, i, 3) * z * 0.32, z * 0.17 + hash(c.id, i, 4) * z * 0.08, Math.max(0.5, z * 0.012), 0, TAU); ctx.fill(); } // mottling
  ctx.beginPath(); ctx.ellipse(z * 0.2, z * 0.18, z * 0.07, z * 0.065, 0, 0, TAU); ctx.fillStyle = rg2(z * 0.2, z * 0.18, 1, z * 0.07, ['#e0e8f4', '#7a8aa6']); ctx.fill(); ink(ow, 'rgba(50,60,80,.6)'); eye(z * 0.23, z * 0.16, z * 0.014, false);
  ctx.strokeStyle = '#5a6a86'; ctx.lineWidth = Math.max(0.6, z * 0.012); ctx.beginPath(); ctx.moveTo(z * 0.24, z * 0.13); ctx.quadraticCurveTo(z * 0.32, z * 0.02, z * 0.42, z * 0.05); ctx.moveTo(z * 0.23, z * 0.13); ctx.quadraticCurveTo(z * 0.28, z * 0.0, z * 0.36, -z * 0.02); ctx.stroke();
};

// ---------- northern flicker (woodpecker): one outlined body, barred back, scaled wing, spotted belly ----------
ART2.flicker = (c, z) => {
  const cyc = (S.t * 2.6 + (c.id % 7) * 0.13) % 1, strike = cyc < 0.18 ? Math.sin(cyc / 0.18 * Math.PI) : 0, lean = strike * 0.22, feet = z * 0.48, ow = Math.max(0.9, z * 0.028);
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.fillStyle = 'rgba(20,10,4,.25)'; ctx.beginPath(); ctx.ellipse(-z * 0.05, feet + z * 0.02, z * 0.9, z * 0.08, 0, 0, TAU); ctx.fill();
  // legs: scaly grey, two toes forward and two back, hooked claws
  const leg = (lx, far) => { const x0 = lx * z, x1 = x0 + z * 0.06, w = z * 0.035;
    ctx.beginPath(); ctx.moveTo(x0 - w, z * 0.02); ctx.lineTo(x1 - w * 0.8, feet); ctx.lineTo(x1 + w * 0.8, feet); ctx.lineTo(x0 + w, z * 0.02); ctx.closePath(); ctx.fillStyle = lg2(x0 - w, 0, x0 + w, 0, far ? ['#6a6460', '#4a4440'] : ['#a8a29c', '#6e6864']); ctx.fill(); ink(ow * 0.7, '#2a2622');
    ctx.strokeStyle = 'rgba(40,36,32,.5)'; ctx.lineWidth = Math.max(0.4, z * 0.008); for (let i = 1; i < 6; i++) { const v = i / 6, px = x0 + (x1 - x0) * v, py = z * 0.02 + (feet - z * 0.02) * v; ctx.beginPath(); ctx.moveTo(px - w * 0.8, py); ctx.lineTo(px + w * 0.8, py); ctx.stroke(); }
    ctx.strokeStyle = far ? '#4a4440' : '#7a746e'; ctx.lineWidth = Math.max(0.8, z * 0.03); for (const [dx, dy] of [[0.16, 0.0], [0.11, 0.03], [-0.12, 0.01], [-0.08, 0.035]]) { ctx.beginPath(); ctx.moveTo(x1, feet); ctx.lineTo(x1 + dx * z, feet + dy * z); ctx.stroke(); }
    ctx.strokeStyle = '#1a1614'; ctx.lineWidth = Math.max(0.6, z * 0.018); for (const [dx, dy] of [[0.16, 0.0], [0.11, 0.03], [-0.12, 0.01]]) { const s = Math.sign(dx); ctx.beginPath(); ctx.moveTo(x1 + dx * z, feet + dy * z); ctx.quadraticCurveTo(x1 + dx * z + s * z * 0.04, feet + dy * z, x1 + dx * z + s * z * 0.04, feet + dy * z + z * 0.03); ctx.stroke(); } };
  leg(0.22, true); leg(0.04, false);
  ctx.rotate(-lean * 0.35);
  // stiff, pointed tail feathers with golden shafts
  for (let i = 0; i < 5; i++) { const a = 0.5 + i * 0.07, L = z * (0.88 - i * 0.05); ctx.save(); ctx.translate(-z * 0.58, z * 0.0); ctx.rotate(a);
    ctx.beginPath(); ctx.moveTo(0, -z * 0.075); ctx.quadraticCurveTo(-L * 0.6, -z * 0.06, -L, -z * 0.005); ctx.lineTo(-L - z * 0.07, z * 0.015); ctx.quadraticCurveTo(-L * 0.6, z * 0.06, 0, z * 0.075); ctx.closePath();
    ctx.fillStyle = lg2(0, -z * 0.07, 0, z * 0.07, i % 2 ? ['#4a3626', '#2a1e14'] : ['#5a4230', '#30221a']); ctx.fill(); ink(ow * 0.7, '#140c06');
    ctx.strokeStyle = 'rgba(150,120,80,.35)'; ctx.lineWidth = Math.max(0.4, z * 0.007); ctx.beginPath(); for (let k = 1; k < 9; k++) { const px = -L * k / 9.5; ctx.moveTo(px, 0); ctx.lineTo(px + z * 0.05, -z * 0.06); ctx.moveTo(px, 0); ctx.lineTo(px + z * 0.05, z * 0.06); } ctx.stroke(); // barbs
    ctx.strokeStyle = 'rgba(250,205,60,.95)'; ctx.lineWidth = Math.max(0.6, z * 0.018); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-L * 0.95, z * 0.004); ctx.stroke(); ctx.restore(); }
  ctx.fillStyle = '#f6f2ea'; ctx.beginPath(); ctx.ellipse(-z * 0.55, -z * 0.12, z * 0.14, z * 0.1, -0.5, 0, TAU); ctx.fill(); ink(ow * 0.6, 'rgba(60,45,30,.6)'); // white rump flash
  // body: one silhouette from tail base over the back to the neck and round the belly
  const body = () => { ctx.beginPath(); ctx.moveTo(-z * 0.62, z * 0.0); ctx.bezierCurveTo(-z * 0.45, -z * 0.52, z * 0.05, -z * 0.8, z * 0.42, -z * 0.74); ctx.bezierCurveTo(z * 0.62, -z * 0.7, z * 0.64, -z * 0.45, z * 0.56, -z * 0.3); ctx.bezierCurveTo(z * 0.48, z * 0.0, z * 0.2, z * 0.12, -z * 0.1, z * 0.1); ctx.bezierCurveTo(-z * 0.35, z * 0.08, -z * 0.5, z * 0.06, -z * 0.62, z * 0.0); ctx.closePath(); };
  body(); ctx.fillStyle = lg2(0, -z * 0.75, 0, z * 0.12, ['#f2e2c0', '#e0c89c', '#b8986a']); ctx.fill();
  ctx.save(); ctx.clip();
  for (let i = 0; i < 70; i++) { const u = hash(i, 5, 53), v = hash(i, 6, 53), sx = -z * 0.5 + u * z * 1.08, sy = -z * 0.5 + v * z * 0.58, r = z * (0.018 + hash(i, 7, 53) * 0.028) * (0.7 + v * 0.5); // heart-shaped belly spots
    ctx.fillStyle = '#1c1612'; ctx.beginPath(); ctx.moveTo(sx, sy + r); ctx.bezierCurveTo(sx - r * 1.4, sy, sx - r * 0.8, sy - r, sx, sy - r * 0.4); ctx.bezierCurveTo(sx + r * 0.8, sy - r, sx + r * 1.4, sy, sx, sy + r); ctx.fill(); }
  ctx.fillStyle = 'rgba(80,55,25,.28)'; ctx.beginPath(); ctx.ellipse(-z * 0.1, z * 0.12, z * 0.7, z * 0.14, 0, 0, TAU); ctx.fill(); // shade underneath
  ctx.strokeStyle = 'rgba(255,250,235,.35)'; ctx.lineWidth = Math.max(0.4, z * 0.008); for (let i = 0; i < 30; i++) { const px = -z * 0.4 + hash(i, 8, 53) * z * 0.9, py = -z * 0.3 + hash(i, 9, 53) * z * 0.35; ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(px - z * 0.02, py + z * 0.03, px - z * 0.05, py + z * 0.04); ctx.stroke(); } // soft feather lines
  ctx.strokeStyle = '#3a2814'; ctx.lineWidth = Math.max(0.6, z * 0.022); for (let i = 0; i < 9; i++) { const bx = z * (0.42 - i * 0.07), by = -z * (0.74 - i * 0.035); ctx.beginPath(); ctx.moveTo(bx - z * 0.05, by - z * 0.02); ctx.quadraticCurveTo(bx, by + z * 0.035, bx + z * 0.05, by - z * 0.02); ctx.stroke(); } // barred mantle above the wing
  ctx.fillStyle = 'rgba(255,250,230,.3)'; ctx.beginPath(); ctx.ellipse(z * 0.35, -z * 0.45, z * 0.08, z * 0.16, -0.3, 0, TAU); ctx.fill(); // light on the chest
  ctx.restore(); body(); ink(ow, '#2a1c10');
  ctx.strokeStyle = 'rgba(255,248,230,.5)'; ctx.lineWidth = Math.max(0.5, z * 0.012); ctx.beginPath(); ctx.moveTo(z * 0.58, -z * 0.5); ctx.quadraticCurveTo(z * 0.56, -z * 0.2, z * 0.35, z * 0.02); ctx.stroke(); // rim light on the breast
  // folded wing: barred coverts with pale scalloped tips, long dark primaries with golden shafts
  const wing = () => { ctx.beginPath(); ctx.moveTo(z * 0.44, -z * 0.64); ctx.bezierCurveTo(z * 0.1, -z * 0.8, -z * 0.5, -z * 0.56, -z * 1.0, -z * 0.08); ctx.bezierCurveTo(-z * 0.6, -z * 0.04, -z * 0.1, -z * 0.1, z * 0.36, -z * 0.26); ctx.bezierCurveTo(z * 0.48, -z * 0.34, z * 0.5, -z * 0.5, z * 0.44, -z * 0.64); ctx.closePath(); };
  wing(); ctx.fillStyle = lg2(0, -z * 0.75, 0, -z * 0.1, ['#b89470', '#94724c', '#6a4e30']); ctx.fill();
  ctx.save(); ctx.clip();
  for (let r = 0; r < 5; r++) for (let i = 0; i < 7; i++) { const fx = z * (0.38 - i * 0.105 - r * 0.06), fy = -z * (0.64 - r * 0.075 - i * 0.03); // covert feathers, each barred and pale-tipped
    ctx.beginPath(); ctx.moveTo(fx + z * 0.06, fy - z * 0.04); ctx.quadraticCurveTo(fx + z * 0.07, fy + z * 0.06, fx, fy + z * 0.09); ctx.quadraticCurveTo(fx - z * 0.07, fy + z * 0.06, fx - z * 0.06, fy - z * 0.04); ctx.closePath();
    ctx.fillStyle = ['#a8845c', '#94704a', '#b08c64', '#8a6842'][(i * 3 + r) % 4]; ctx.fill(); ctx.strokeStyle = 'rgba(240,225,195,.75)'; ctx.lineWidth = Math.max(0.5, z * 0.014); ctx.beginPath(); ctx.moveTo(fx + z * 0.06, fy + z * 0.03); ctx.quadraticCurveTo(fx, fy + z * 0.11, fx - z * 0.06, fy + z * 0.03); ctx.stroke();
    ctx.fillStyle = '#24180c'; ctx.beginPath(); ctx.moveTo(fx - z * 0.045, fy - z * 0.005); ctx.quadraticCurveTo(fx, fy + z * 0.06, fx + z * 0.045, fy - z * 0.005); ctx.quadraticCurveTo(fx, fy + z * 0.02, fx - z * 0.045, fy - z * 0.005); ctx.fill(); // a black crescent on each
    ctx.strokeStyle = 'rgba(60,40,20,.5)'; ctx.lineWidth = Math.max(0.4, z * 0.007); ctx.beginPath(); ctx.moveTo(fx + z * 0.02, fy - z * 0.04); ctx.lineTo(fx, fy + z * 0.08); ctx.stroke(); }
  ctx.restore(); wing(); ink(ow, '#2a1c10');
  for (let i = 0; i < 6; i++) { const y0 = -z * (0.33 - i * 0.035), x0 = -z * (0.22 + i * 0.05), x1 = -z * (1.0 + i * 0.025 - (i > 3 ? 0.06 : 0)), y1 = -z * (0.09 - i * 0.016); // long flight feathers, stacked, reaching past the wing
    ctx.beginPath(); ctx.moveTo(x0, y0 - z * 0.045); ctx.quadraticCurveTo((x0 + x1) / 2, y0 - z * 0.02 + (y1 - y0) * 0.35, x1, y1); ctx.lineTo(x1 + z * 0.06, y1 + z * 0.035); ctx.quadraticCurveTo((x0 + x1) / 2, y0 + z * 0.06 + (y1 - y0) * 0.45, x0, y0 + z * 0.045); ctx.closePath();
    ctx.fillStyle = lg2(0, y0 - z * 0.05, 0, y0 + z * 0.06, i % 2 ? ['#6a5038', '#3a2a1a'] : ['#7a5e42', '#44321e']); ctx.fill(); ink(ow * 0.7, '#1e140a');
    ctx.save(); ctx.clip(); ctx.fillStyle = 'rgba(235,215,175,.55)'; for (let k = 1; k < 6; k++) { const u = k / 6, px = x0 + (x1 - x0) * u, py = y0 + (y1 - y0) * u * 0.9 + z * 0.035; ctx.beginPath(); ctx.ellipse(px, py, z * 0.035, z * 0.012, -0.25, 0, TAU); ctx.fill(); } ctx.restore(); // pale notches along the edge
    ctx.strokeStyle = 'rgba(250,205,60,.9)'; ctx.lineWidth = Math.max(0.5, z * 0.012); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo((x0 + x1) / 2, y0 + (y1 - y0) * 0.4, x1 + z * 0.02, y1 + z * 0.012); ctx.stroke(); }
  // the black crescent bib
  ctx.beginPath(); ctx.moveTo(z * 0.4, -z * 0.66); ctx.quadraticCurveTo(z * 0.66, -z * 0.62, z * 0.6, -z * 0.42); ctx.quadraticCurveTo(z * 0.56, -z * 0.5, z * 0.42, -z * 0.56); ctx.closePath(); ctx.fillStyle = lg2(0, -z * 0.66, 0, -z * 0.42, ['#2a2420', '#0c0a08']); ctx.fill();
  // head, swinging down to peck
  ctx.save(); ctx.translate(z * 0.48, -z * 0.72); ctx.rotate(strike * 1.15);
  const head = () => { ctx.beginPath(); ctx.moveTo(-z * 0.06, -z * 0.02); ctx.bezierCurveTo(-z * 0.1, -z * 0.36, z * 0.2, -z * 0.52, z * 0.38, -z * 0.38); ctx.bezierCurveTo(z * 0.5, -z * 0.3, z * 0.48, -z * 0.1, z * 0.34, -z * 0.02); ctx.bezierCurveTo(z * 0.22, z * 0.04, z * 0.04, z * 0.04, -z * 0.06, -z * 0.02); ctx.closePath(); };
  head(); ctx.fillStyle = rg2(z * 0.22, -z * 0.22, 0.5, z * 0.32, ['#f6e4c4', '#e0c49a', '#b89668'], -z * 0.04, -z * 0.06); ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = lg2(0, -z * 0.5, 0, -z * 0.28, ['#b4b2ae', '#8c8a86', '#6e6c68']); ctx.beginPath(); ctx.moveTo(-z * 0.12, -z * 0.18); ctx.bezierCurveTo(-z * 0.05, -z * 0.4, z * 0.2, -z * 0.56, z * 0.45, -z * 0.36); ctx.lineTo(z * 0.36, -z * 0.3); ctx.bezierCurveTo(z * 0.2, -z * 0.38, z * 0.05, -z * 0.32, -z * 0.12, -z * 0.18); ctx.closePath(); ctx.fill(); // grey crown
  ctx.strokeStyle = 'rgba(60,58,56,.35)'; ctx.lineWidth = Math.max(0.4, z * 0.008); for (let i = 0; i < 12; i++) { const px = -z * 0.02 + i * z * 0.035, py = -z * (0.33 + Math.sin(i * 0.4) * 0.06); ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - z * 0.02, py + z * 0.03); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(z * 0.4, -z * 0.17); ctx.quadraticCurveTo(z * 0.3, -z * 0.05, z * 0.12, -z * 0.04); ctx.quadraticCurveTo(z * 0.28, -z * 0.11, z * 0.38, -z * 0.22); ctx.closePath(); ctx.fillStyle = '#16110e'; ctx.fill(); // black mustache stripe
  ctx.strokeStyle = 'rgba(150,115,70,.4)'; ctx.lineWidth = Math.max(0.4, z * 0.008); for (let i = 0; i < 14; i++) { const px = z * (0.02 + hash(i, 1, 54) * 0.3), py = -z * (0.04 + hash(i, 2, 54) * 0.2); ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(px - z * 0.02, py + z * 0.015, px - z * 0.045, py + z * 0.01); ctx.stroke(); } // cheek feathers
  ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.beginPath(); ctx.ellipse(z * 0.16, -z * 0.4, z * 0.1, z * 0.03, -0.4, 0, TAU); ctx.fill();
  ctx.restore(); head(); ink(ow, '#2a1c10');
  ctx.beginPath(); ctx.moveTo(-z * 0.1, -z * 0.22); ctx.quadraticCurveTo(-z * 0.02, -z * 0.36, z * 0.06, -z * 0.36); ctx.quadraticCurveTo(-z * 0.0, -z * 0.28, -z * 0.04, -z * 0.18); ctx.closePath(); ctx.fillStyle = lg2(0, -z * 0.36, 0, -z * 0.18, ['#ff5a44', '#d8201a', '#8a0c08']); ctx.fill(); ink(ow * 0.7, '#5a0604'); // red nape crescent
  ctx.beginPath(); ctx.arc(z * 0.29, -z * 0.27, z * 0.065, 0, TAU); ctx.fillStyle = '#f4ecdc'; ctx.fill(); ctx.beginPath(); ctx.arc(z * 0.3, -z * 0.27, z * 0.047, 0, TAU); ctx.fillStyle = rg2(z * 0.3, -z * 0.27, 0.3, z * 0.05, ['#3a2a20', '#060404']); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.arc(z * 0.287, -z * 0.288, z * 0.016, 0, TAU); ctx.fill(); // eye with a pale ring
  // the long, slightly curved beak: upper and lower bill, a shine and a nostril
  ctx.beginPath(); ctx.moveTo(z * 0.4, -z * 0.33); ctx.quadraticCurveTo(z * 0.72, -z * 0.31, z * 0.99, -z * 0.21); ctx.quadraticCurveTo(z * 0.72, -z * 0.2, z * 0.42, -z * 0.22); ctx.closePath(); ctx.fillStyle = lg2(0, -z * 0.33, 0, -z * 0.2, ['#5a5450', '#2a2624', '#121010']); ctx.fill(); ink(ow * 0.8, '#060404');
  ctx.beginPath(); ctx.moveTo(z * 0.42, -z * 0.22); ctx.quadraticCurveTo(z * 0.7, -z * 0.19, z * 0.95, -z * 0.205); ctx.quadraticCurveTo(z * 0.7, -z * 0.15, z * 0.42, -z * 0.15); ctx.closePath(); ctx.fillStyle = lg2(0, -z * 0.22, 0, -z * 0.15, ['#3a3432', '#1a1616']); ctx.fill(); ink(ow * 0.7, '#060404');
  ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = Math.max(0.5, z * 0.012); ctx.beginPath(); ctx.moveTo(z * 0.46, -z * 0.31); ctx.quadraticCurveTo(z * 0.7, -z * 0.29, z * 0.9, -z * 0.225); ctx.stroke();
  ctx.fillStyle = '#060404'; ctx.beginPath(); ctx.ellipse(z * 0.5, -z * 0.29, z * 0.025, z * 0.01, -0.1, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(40,30,24,.7)'; ctx.lineWidth = Math.max(0.4, z * 0.008); for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(z * 0.41, -z * (0.3 - i * 0.03)); ctx.lineTo(z * 0.47, -z * (0.32 - i * 0.03)); ctx.stroke(); } // bristles at the bill base
  ctx.restore();
  ctx.restore();
  if (strike > 0.75) for (let i = 0; i < 8; i++) { const u = (S.t * 4 + i / 8) % 1, a = -0.4 - hash(i, c.id, 52) * 2.2, px = z * 1.05 + Math.cos(a) * u * z * 0.6, py = feet - z * 0.05 + Math.sin(a) * u * z * 0.5 + u * u * z * 0.4; soilClump(px, py, z * (0.03 + (i % 3) * 0.012), i); }
};
