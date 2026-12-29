// artevents.js — redrawn world events from the art review: the picnic blanket and wicker basket,
// the garden sprinkler, and the falling petals and snowflakes of the festivals.
'use strict';
function picnicArt(cx, y, z, t) {
  const x0 = cx - 4, X0 = wsx(x0), X1 = wsx(x0 + 8), th = z * 0.18;
  ctx.fillStyle = 'rgba(20,10,4,.25)'; ctx.beginPath(); ctx.ellipse((X0 + X1) / 2, y + z * 0.04, (X1 - X0) / 2 + z * 0.2, z * 0.14, 0, 0, TAU); ctx.fill();
  // the blanket: gingham weave, a rumple, a hem with tassels
  ctx.beginPath(); ctx.moveTo(X0, y - th); for (let i = 0; i <= 16; i++) { const u = i / 16; ctx.lineTo(X0 + (X1 - X0) * u, y - th - Math.sin(u * 7 + 1) * z * 0.04 - (u > 0.55 && u < 0.7 ? z * 0.12 : 0)); } ctx.lineTo(X1, y + z * 0.02); ctx.lineTo(X0, y + z * 0.02); ctx.closePath();
  ctx.fillStyle = '#f6efe6'; ctx.fill();
  ctx.save(); ctx.clip(); const cw = z * 0.25;
  for (let i = 0; i * cw < X1 - X0; i++) if (i % 2) { ctx.fillStyle = 'rgba(216,48,42,.55)'; ctx.fillRect(X0 + i * cw, y - z * 0.5, cw, z); }
  for (let j = 0; j < 4; j++) if (j % 2 === 0) { ctx.fillStyle = 'rgba(216,48,42,.55)'; ctx.fillRect(X0, y - th - z * 0.15 + j * z * 0.08, X1 - X0, z * 0.05); }
  ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(X0, y - z * 0.03, X1 - X0, z * 0.06); // shade where it meets the ground
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = Math.max(0.5, z * 0.015); ctx.beginPath(); for (let i = 0; i < 5; i++) { const fx = X0 + (X1 - X0) * (0.15 + i * 0.18); ctx.moveTo(fx, y - th); ctx.quadraticCurveTo(fx + z * 0.1, y - th * 0.4, fx + z * 0.05, y); } ctx.stroke(); // folds
  ctx.restore();
  ctx.strokeStyle = '#a01c18'; ctx.lineWidth = Math.max(0.8, z * 0.03); ctx.beginPath(); for (let i = 0; i < 8; i++) { const fx = X0 - z * 0.05 - i * z * 0.04; ctx.moveTo(X0, y - th * (0.2 + i * 0.1)); ctx.lineTo(fx - z * 0.08, y - th * (0.1 + i * 0.1)); } ctx.stroke(); // tassels
  // crumbs on the blanket
  for (let i = 0; i < 9; i++) { const px = X0 + (X1 - X0) * hash(i, 1, 520), py = y - th - z * 0.03; ctx.fillStyle = ['#e8c890', '#c89858', '#f4e0b0'][i % 3]; ctx.beginPath(); ctx.ellipse(px, py, z * 0.06, z * 0.04, hash(i, 2, 520), 0, TAU); ctx.fill(); }
  // the wicker basket
  const bx = wsx(cx + 4.3), bw = z * 2.6, bh = z * 2, ow = Math.max(1, z * 0.04);
  ctx.fillStyle = 'rgba(20,10,4,.3)'; ctx.beginPath(); ctx.ellipse(bx + bw / 2 + z * 0.2, y + z * 0.02, bw * 0.6, z * 0.16, 0, 0, TAU); ctx.fill();
  const body = () => { ctx.beginPath(); ctx.moveTo(bx, y - bh); ctx.lineTo(bx + bw, y - bh); ctx.lineTo(bx + bw * 0.92, y); ctx.lineTo(bx + bw * 0.08, y); ctx.closePath(); };
  body(); ctx.fillStyle = lg2(bx, 0, bx + bw, 0, ['#d8a060', '#b07a3e', '#7a4e22']); ctx.fill();
  ctx.save(); body(); ctx.clip();
  for (let r = 0; r < 9; r++) { const ry = y - bh + (r + 0.5) * bh / 9; for (let c = 0; c < 12; c++) { const rx = bx + (c + (r % 2) * 0.5) * bw / 11; ctx.beginPath(); ctx.ellipse(rx, ry, bw / 24, bh / 20, 0, 0, TAU); ctx.fillStyle = (c + r) % 2 ? 'rgba(240,200,140,.55)' : 'rgba(110,65,25,.35)'; ctx.fill(); ctx.strokeStyle = 'rgba(70,40,15,.45)'; ctx.lineWidth = Math.max(0.4, z * 0.012); ctx.stroke(); } } // woven strands
  ctx.strokeStyle = 'rgba(70,40,15,.6)'; ctx.lineWidth = Math.max(0.8, z * 0.05); for (let c = 0; c <= 6; c++) { ctx.beginPath(); ctx.moveTo(bx + c * bw / 6, y - bh); ctx.lineTo(bx + bw * 0.08 + c * bw * 0.84 / 6, y); ctx.stroke(); } // upright stakes
  ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(bx, y - bh, bw * 0.25, bh); ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(bx + bw * 0.75, y - bh, bw * 0.25, bh);
  ctx.restore(); body(); ink(ow, '#4a2a0e');
  ctx.strokeStyle = '#6a3e18'; ctx.lineWidth = Math.max(2, z * 0.16); ctx.beginPath(); ctx.arc(bx + bw / 2, y - bh, bw * 0.38, Math.PI, 0); ctx.stroke(); ctx.strokeStyle = '#c8905a'; ctx.lineWidth = Math.max(1, z * 0.07); ctx.stroke(); // handle
  ctx.strokeStyle = 'rgba(60,30,10,.6)'; ctx.lineWidth = Math.max(0.5, z * 0.02); for (let i = 0; i < 14; i++) { const a = Math.PI + i / 13 * Math.PI; ctx.beginPath(); ctx.moveTo(bx + bw / 2 + Math.cos(a) * bw * 0.34, y - bh + Math.sin(a) * bw * 0.34); ctx.lineTo(bx + bw / 2 + Math.cos(a + 0.08) * bw * 0.42, y - bh + Math.sin(a + 0.08) * bw * 0.42); ctx.stroke(); } // wrapped cane
  // things peeking out: a baguette, an apple, the cloth
  ctx.save(); ctx.translate(bx + bw * 0.7, y - bh - z * 0.2); ctx.rotate(-0.5); ctx.beginPath(); ctx.ellipse(0, -z * 0.4, z * 0.22, z * 0.75, 0, 0, TAU); ctx.fillStyle = lg2(-z * 0.2, 0, z * 0.2, 0, ['#f4c070', '#d08a30', '#8a5014']); ctx.fill(); ink(ow * 0.8, '#5a3008');
  ctx.strokeStyle = 'rgba(255,230,180,.8)'; ctx.lineWidth = Math.max(0.6, z * 0.03); for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-z * 0.12, -z * (0.75 - i * 0.3)); ctx.lineTo(z * 0.12, -z * (0.9 - i * 0.3)); ctx.stroke(); } ctx.restore();
  { const ax = bx + bw * 0.45, ay = y - bh - z * 0.15; ctx.beginPath(); ctx.arc(ax, ay, z * 0.32, 0, TAU); ctx.fillStyle = rg2(ax, ay, 0.5, z * 0.34, ['#ff8a7a', '#d82a20', '#7a0e0a'], -z * 0.1, -z * 0.12); ctx.fill(); ink(ow * 0.8, '#4a0806'); ctx.strokeStyle = '#5a3a1a'; ctx.lineWidth = Math.max(1, z * 0.05); ctx.beginPath(); ctx.moveTo(ax, ay - z * 0.28); ctx.lineTo(ax + z * 0.05, ay - z * 0.45); ctx.stroke(); ctx.fillStyle = '#5aa83a'; ctx.beginPath(); ctx.ellipse(ax + z * 0.15, ay - z * 0.42, z * 0.12, z * 0.05, -0.4, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.ellipse(ax - z * 0.12, ay - z * 0.12, z * 0.08, z * 0.04, -0.6, 0, TAU); ctx.fill(); }
  ctx.beginPath(); ctx.moveTo(bx + bw * 0.05, y - bh); ctx.quadraticCurveTo(bx + bw * 0.15, y - bh - z * 0.3, bx + bw * 0.3, y - bh - z * 0.05); ctx.lineTo(bx + bw * 0.28, y - bh + z * 0.7); ctx.quadraticCurveTo(bx + bw * 0.18, y - bh + z * 0.5, bx + bw * 0.1, y - bh + z * 0.75); ctx.closePath(); ctx.fillStyle = '#f6efe6'; ctx.fill();
  ctx.save(); ctx.clip(); ctx.fillStyle = 'rgba(216,48,42,.6)'; for (let i = 0; i < 4; i++) ctx.fillRect(bx + bw * 0.05 + i * z * 0.2, y - bh - z * 0.4, z * 0.1, z * 1.3); ctx.restore(); ink(ow * 0.7, '#8a1a14'); // napkin over the rim
  ctx.fillStyle = lg2(0, y - bh - z * 0.25, 0, y - bh + z * 0.08, ['#a86a30', '#6a3e18']); ctx.beginPath(); ctx.roundRect(bx - z * 0.12, y - bh - z * 0.2, bw + z * 0.24, z * 0.3, z * 0.1); ctx.fill(); ink(ow, '#4a2a0e'); // rim
}
function sprinklerArt(sx, sy, z, t) {
  const ow = Math.max(0.8, z * 0.03);
  ctx.fillStyle = 'rgba(90,160,220,.28)'; ctx.beginPath(); ctx.ellipse(sx, sy, z * 3.5, z * 0.22, 0, 0, TAU); ctx.fill(); // wet ground
  ctx.beginPath(); ctx.moveTo(sx + z * 0.25, sy - z * 0.2); ctx.bezierCurveTo(sx + z * 1.5, sy - z * 0.1, sx + z * 2, sy + z * 0.02, sx + z * 6, sy - z * 0.05); ctx.strokeStyle = '#2e6e24'; ctx.lineWidth = Math.max(2, z * 0.2); ctx.stroke(); ctx.strokeStyle = '#5aa83a'; ctx.lineWidth = Math.max(1, z * 0.12); ctx.stroke(); ctx.strokeStyle = 'rgba(220,255,200,.5)'; ctx.lineWidth = Math.max(0.5, z * 0.03); ctx.stroke(); // hose
  ctx.beginPath(); ctx.moveTo(sx - z * 0.4, sy); ctx.lineTo(sx - z * 0.25, sy - z * 0.5); ctx.lineTo(sx + z * 0.25, sy - z * 0.5); ctx.lineTo(sx + z * 0.4, sy); ctx.closePath(); ctx.fillStyle = lg2(sx - z * 0.4, 0, sx + z * 0.4, 0, ['#8ac85a', '#3e8a2a', '#1e5a14']); ctx.fill(); ink(ow, '#123a0a'); // base
  ctx.beginPath(); ctx.roundRect(sx - z * 0.12, sy - z * 1.25, z * 0.24, z * 0.8, z * 0.05); ctx.fillStyle = lg2(sx - z * 0.12, 0, sx + z * 0.12, 0, ['#eef2f6', '#a8b0bc', '#5a626e']); ctx.fill(); ink(ow, '#3a404a'); // brass-less steel riser
  ctx.save(); ctx.translate(sx, sy - z * 1.3); ctx.rotate(Math.sin(t) * 0.5); ctx.beginPath(); ctx.roundRect(-z * 0.4, -z * 0.12, z * 0.8, z * 0.22, z * 0.1); ctx.fillStyle = lg2(0, -z * 0.12, 0, z * 0.1, ['#ffe07a', '#d8a028', '#8a6008']); ctx.fill(); ink(ow, '#5a3e04'); // spinning arm
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * z * 0.36, -z * 0.02, z * 0.06, 0, TAU); ctx.fillStyle = '#3a2804'; ctx.fill(); } ctx.restore();
  for (let i = 0; i < 46; i++) { const u = (t * 0.9 + i / 46) % 1, ang = Math.PI * (0.15 + 0.7 * hash(i, 2, 75)) + Math.sin(t) * 0.3, d = u * z * 5, px = sx - Math.cos(ang) * d, py = sy - z * 1.3 - Math.sin(ang) * d * 1.2 + u * u * z * 4, r = z * (0.05 + hash(i, 3, 75) * 0.04);
    ctx.globalAlpha = 1 - u * 0.5; ctx.fillStyle = rg2(px, py, 0.2, r, ['#ffffff', 'rgba(150,210,255,.9)', 'rgba(70,140,210,.8)'], -r * 0.3, -r * 0.3); ctx.beginPath(); ctx.arc(px, py, r, 0, TAU); ctx.fill(); }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(200,235,255,.35)'; ctx.lineWidth = Math.max(0.5, z * 0.02); for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx + s * z * 0.4, sy - z * 1.35); ctx.quadraticCurveTo(sx + s * z * (2 + Math.sin(t) * 0.5), sy - z * 4, sx + s * z * 4, sy - z * 0.4); ctx.stroke(); } // spray arcs
}
(() => { const i = X50.draws.findIndex(f => String(f).includes('X.picnic')); /* drawn with the plants, so ants walk in front of the blanket */ const dd = window.drawDecor; window.drawDecor = function (a, b) { const r = dd.apply(this, arguments); if (window._evBack) window._evBack(a, b); return r; }; const fn = (tx0, tx1) => { const X = S.x50; if (!X) return; const z = cam.z, t = performance.now() / 1000;
  if (X.picnic && X.picnic.x > tx0 - 18 && X.picnic.x < tx1 + 18) { ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; try { { const m = 2; ctx.translate(wsx(X.picnic.x) * (1 - m), wsy(gtop(X.picnic.x)) * (1 - m)); ctx.scale(m, m); picnicArt(X.picnic.x, wsy(gtop(X.picnic.x)), z, t); } /* people-sized */; } finally { ctx.restore(); } }
  if (X.spr && X.spr.x > tx0 - 10 && X.spr.x < tx1 + 10) { ctx.save(); ctx.lineCap = 'round'; try { sprinklerArt(wsx(X.spr.x + 0.5), wsy(gtop(X.spr.x)), z, t); } finally { ctx.restore(); } } };
  if (i >= 0) X50.draws[i] = fn; else X50.draws.push(fn); })();
(() => { const i = X50.draws.findIndex(f => String(f).includes('f.k === \'bloom\'')); if (i < 0) return; X50.draws[i] = () => {
  const f = S.x50 && S.x50.fest; if (!f || S.t > f.until) return; const t = performance.now() / 1000, k = Math.min(1, (f.until - S.t) / (DAY * 0.2));
  ctx.save(); clipToSky(); /* petals and flakes stay out of the ground */ ctx.globalAlpha = 0.9 * k; ctx.lineCap = 'round';
  if (f.k === 'bloom') for (let i = 0; i < 26; i++) { const x = wrapX(hash(i, 1, 76) * (CW + 80) + t * 40), y = wrapY(hash(i, 2, 76) * (CHh + 80) + Math.sin(t + i) * 30 + t * 18), sz = 4 + hash(i, 5, 76) * 3, flip = Math.cos(t * 2 + i);
    ctx.save(); ctx.translate(x, y); ctx.rotate(t + i); ctx.scale(1, 0.35 + Math.abs(flip) * 0.65);
    ctx.beginPath(); ctx.moveTo(0, sz); ctx.bezierCurveTo(-sz * 0.9, sz * 0.3, -sz * 0.7, -sz * 0.8, -sz * 0.15, -sz); ctx.lineTo(0, -sz * 0.75); ctx.lineTo(sz * 0.15, -sz); ctx.bezierCurveTo(sz * 0.7, -sz * 0.8, sz * 0.9, sz * 0.3, 0, sz); ctx.closePath(); // petal with a notch
    ctx.fillStyle = ['#ffb3c8', '#ffe4ec', '#ffc6d8'][i % 3]; ctx.fill(); ctx.strokeStyle = 'rgba(200,80,120,.5)'; ctx.lineWidth = 0.7; ctx.stroke();
    ctx.fillStyle = flip > 0 ? 'rgba(255,255,255,.5)' : 'rgba(200,60,110,.3)'; ctx.beginPath(); ctx.ellipse(0, sz * 0.4, sz * 0.25, sz * 0.4, 0, 0, TAU); ctx.fill(); ctx.restore(); }
  else for (let i = 0; i < 22; i++) { const x = wrapX(hash(i, 3, 77) * (CW + 80) + Math.sin(t * 0.7 + i) * 12), y = wrapY(hash(i, 4, 77) * (CHh + 80) + t * 12), r = 4 + hash(i, 6, 77) * 3;
    ctx.save(); ctx.translate(x, y); ctx.rotate(t * 0.5 + i); ctx.strokeStyle = 'rgba(235,248,255,.95)'; ctx.shadowColor = 'rgba(150,200,255,.8)'; ctx.shadowBlur = 3; ctx.lineWidth = 1.2; ctx.beginPath();
    for (let a = 0; a < 6; a++) { const c = Math.cos(a * Math.PI / 3), s = Math.sin(a * Math.PI / 3); ctx.moveTo(0, 0); ctx.lineTo(c * r, s * r); for (const v of [0.45, 0.72]) { const bx = c * r * v, by = s * r * v, br = r * 0.28; for (const sg of [-1, 1]) { const a2 = a * Math.PI / 3 + sg * 0.8; ctx.moveTo(bx, by); ctx.lineTo(bx + Math.cos(a2) * br, by + Math.sin(a2) * br); } } }
    ctx.stroke(); ctx.restore(); }
  ctx.restore(); }; })();
