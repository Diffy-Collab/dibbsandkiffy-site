// artcurios.js — a material pass over every curio: each one is painted once per size into a small sprite,
// then given a dark outline, light from the top left, shade to the bottom right and a fine grain.
// The sprites are cached, which also makes curios cheaper to draw.
'use strict';
const CUR_SPR = new Map();
const CUR_REDRAW = {}; // id -> fn(x, y, z, seed): a full redraw replacing the old art (filled in below)
(() => { const orig = window.drawCurio;
  const paintRaw = (id, x, y, z, seed) => { if (CUR_REDRAW[id]) { ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; try { CUR_REDRAW[id](x, y, z, seed); } finally { ctx.restore(); } } else orig(id, x, y, z, seed); };
  const build = (id, zq, sd) => {
    const W = Math.ceil(zq * 3.4), H = Math.ceil(zq * 3), ox = W / 2, oy = H * 0.55, pad = Math.max(1, zq * 0.035);
    const A = document.createElement('canvas'); A.width = W; A.height = H; const ga = A.getContext('2d');
    const keep = ctx; ctx = ga; try { paintRaw(id, ox, oy, zq, sd); } catch (e) {} finally { ctx = keep; }
    const D = document.createElement('canvas'); D.width = W; D.height = H; const gd = D.getContext('2d'); // dark silhouette
    gd.drawImage(A, 0, 0); gd.globalCompositeOperation = 'source-in'; gd.fillStyle = 'rgba(22,13,6,.85)'; gd.fillRect(0, 0, W, H);
    const O = document.createElement('canvas'); O.width = W; O.height = H; const go = O.getContext('2d');
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; go.drawImage(D, Math.cos(a) * pad, Math.sin(a) * pad); } // outline
    go.drawImage(D, pad * 0.6, pad * 1.6); // a soft drop below
    // shade a copy of the art, then lay it on the outline
    const B = document.createElement('canvas'); B.width = W; B.height = H; const gb = B.getContext('2d'); gb.drawImage(A, 0, 0); gb.globalCompositeOperation = 'source-atop';
    const L = gb.createLinearGradient(ox - zq * 0.6, oy - zq * 0.6, ox + zq * 0.6, oy + zq * 0.5); L.addColorStop(0, 'rgba(255,250,235,.28)'); L.addColorStop(0.45, 'rgba(255,255,255,0)'); L.addColorStop(0.6, 'rgba(0,0,0,0)'); L.addColorStop(1, 'rgba(20,10,0,.32)');
    gb.fillStyle = L; gb.fillRect(0, 0, W, H);
    if (zq >= 10) { const n = Math.min(500, Math.round(W * H / 18)); for (let i = 0; i < n; i++) { const px = hash(i, zq, 501) * W, py = hash(i, zq, 502) * H; gb.fillStyle = i % 2 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.1)'; gb.fillRect(px, py, Math.max(1, zq * 0.03), Math.max(1, zq * 0.03)); } } // grain
    go.drawImage(B, 0, 0);
    // a rim of light along the top edge: the art shifted down, cut away from itself
    const Rm = document.createElement('canvas'); Rm.width = W; Rm.height = H; const gr = Rm.getContext('2d'); gr.drawImage(A, 0, 0); gr.globalCompositeOperation = 'destination-out'; gr.drawImage(A, pad * 0.5, pad * 1.2); gr.globalCompositeOperation = 'source-in'; gr.fillStyle = 'rgba(255,248,225,.45)'; gr.fillRect(0, 0, W, H);
    go.drawImage(Rm, 0, 0);
    return { c: O, ox, oy };
  };
  window.drawCurio = function (id, x, y, z, seed) {
    const zq = Math.max(6, Math.round(Math.pow(2, Math.round(Math.log2(Math.max(4, z)) * 4) / 4))), sd = ((seed % 3) + 3) % 3, key = id + '|' + zq + '|' + sd;
    let s = CUR_SPR.get(key); if (!s) { if (CUR_SPR.size > 260) CUR_SPR.clear(); s = build(id, zq, sd); CUR_SPR.set(key, s); }
    const k = z / zq; ctx.drawImage(s.c, x - s.ox * k, y - s.oy * k, s.c.width * k, s.c.height * k);
  };
  window.drawCurioRaw = paintRaw;
})();

// ---------- full redraws of the flattest curios ----------
(() => {
  const C = CUR_REDRAW, E = (cx, cy, rx, ry, fill, rot = 0) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.ellipse(cx, cy, Math.max(0.5, rx), Math.max(0.5, ry), rot, 0, TAU); ctx.fill(); };
  const st = (col, w) => { ctx.strokeStyle = col; ctx.lineWidth = Math.max(0.5, w); ctx.stroke(); };
  const metal = (x0, y0, x1, y1, a, b, c, d) => lg2(x0, y0, x1, y1, [a, b, c, d]);
  C.coin = (x, y, s) => { const r = s * 0.32;
    E(x + r * 0.08, y + r * 0.1, r, r, '#5a3014');
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = metal(x - r, y - r, x + r, y + r, '#f0b878', '#c07a3e', '#8a4e22', '#c88a50'); ctx.fill();
    ctx.strokeStyle = 'rgba(70,35,10,.55)'; ctx.lineWidth = Math.max(0.4, s * 0.008); for (let i = 0; i < 36; i++) { const a = i / 36 * TAU; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r * 0.92, y + Math.sin(a) * r * 0.92); ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); ctx.stroke(); } // milled edge
    ctx.beginPath(); ctx.arc(x, y, r * 0.8, 0, TAU); st('rgba(90,45,15,.6)', s * 0.015);
    ctx.save(); ctx.translate(x, y); ctx.fillStyle = 'rgba(110,55,20,.55)'; ctx.beginPath(); ctx.moveTo(-r * 0.25, r * 0.45); ctx.quadraticCurveTo(-r * 0.35, -r * 0.05, -r * 0.1, -r * 0.4); ctx.quadraticCurveTo(r * 0.2, -r * 0.5, r * 0.25, -r * 0.2); ctx.quadraticCurveTo(r * 0.35, r * 0.0, r * 0.15, r * 0.1); ctx.quadraticCurveTo(r * 0.3, r * 0.4, r * 0.2, r * 0.45); ctx.closePath(); ctx.fill(); // a worn profile
    ctx.fillStyle = 'rgba(255,220,170,.45)'; ctx.beginPath(); ctx.arc(-r * 0.18, -r * 0.05, r * 0.05, 0, TAU); ctx.fill(); ctx.restore();
    ctx.fillStyle = 'rgba(90,140,110,.5)'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(x + (hash(i, 1, 510) - 0.3) * r, y + (hash(i, 2, 510) - 0.2) * r, r * 0.06, 0, TAU); ctx.fill(); } // green tarnish
    E(x - r * 0.35, y - r * 0.45, r * 0.3, r * 0.1, 'rgba(255,245,220,.6)', -0.6); };
  C.penny = (x, y, s) => { const r = s * 0.26;
    ctx.beginPath(); ctx.ellipse(x, y - s * 0.02, r, r * 0.3, 0, 0, Math.PI); ctx.lineTo(x - r, y - s * 0.06); ctx.ellipse(x, y - s * 0.06, r, r * 0.3, 0, Math.PI, 0, true); ctx.closePath(); ctx.fillStyle = metal(x - r, 0, x + r, 0, '#e8925a', '#b05a28', '#7a3a14', '#c06a32'); ctx.fill(); // edge
    ctx.beginPath(); ctx.ellipse(x, y - s * 0.06, r, r * 0.3, 0, 0, TAU); ctx.fillStyle = rg2(x, y - s * 0.06, 0.5, r, ['#ffd0a0', '#f09858', '#b8602a'], -r * 0.3, -r * 0.1); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x, y - s * 0.06, r * 0.78, r * 0.23, 0, 0, TAU); st('rgba(120,55,15,.5)', s * 0.01);
    E(x + r * 0.05, y - s * 0.065, r * 0.22, r * 0.1, 'rgba(140,70,25,.5)');
    E(x - r * 0.4, y - s * 0.09, r * 0.35, r * 0.06, 'rgba(255,255,240,.85)', -0.05); };
  C.button = (x, y, s) => { const r = s * 0.3;
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = rg2(x, y, 0.5, r, ['#8ac0f0', '#3b6fa0', '#1e3e62'], -r * 0.3, -r * 0.35); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, r * 0.74, 0, TAU); ctx.fillStyle = rg2(x, y, 0.5, r * 0.74, ['#2e5a88', '#4f86ba', '#6a9ed0'], r * 0.2, r * 0.25); ctx.fill(); st('rgba(20,40,70,.6)', s * 0.015); // dished centre
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { E(x + a * s * 0.075, y + b * s * 0.075, s * 0.04, s * 0.04, '#0e1e30'); E(x + a * s * 0.075 - s * 0.01, y + b * s * 0.075 - s * 0.012, s * 0.02, s * 0.015, 'rgba(255,255,255,.25)'); }
    ctx.strokeStyle = '#f0e6c8'; ctx.lineWidth = Math.max(0.8, s * 0.025); ctx.beginPath(); ctx.moveTo(x - s * 0.075, y - s * 0.075); ctx.lineTo(x + s * 0.075, y + s * 0.075); ctx.moveTo(x + s * 0.075, y - s * 0.075); ctx.lineTo(x - s * 0.075, y + s * 0.075); ctx.stroke(); // a bit of thread still crossed through
    ctx.beginPath(); ctx.moveTo(x + s * 0.075, y + s * 0.075); ctx.quadraticCurveTo(x + s * 0.25, y + s * 0.2, x + s * 0.4, y + s * 0.12); ctx.stroke();
    E(x - r * 0.4, y - r * 0.5, r * 0.28, r * 0.1, 'rgba(255,255,255,.55)', -0.6); };
  C.cap = (x, y, s) => { const r = s * 0.4;
    ctx.beginPath(); for (let i = 0; i <= 21; i++) { const a = Math.PI + i / 21 * Math.PI, rr = i % 2 ? r * 0.93 : r; ctx.lineTo(x + Math.cos(a) * rr, y + s * 0.04 + Math.sin(a) * rr * 0.3 * -1 * -1); } ctx.lineTo(x + r, y + s * 0.1); ctx.lineTo(x - r, y + s * 0.1); ctx.closePath();
    ctx.fillStyle = metal(x - r, 0, x + r, 0, '#e08a6a', '#b5543a', '#7a2e1a', '#c8664a'); ctx.fill(); // crimped skirt
    ctx.strokeStyle = 'rgba(60,20,10,.5)'; ctx.lineWidth = Math.max(0.5, s * 0.012); for (let i = 0; i < 11; i++) { const px = x - r * 0.95 + i * r * 0.19; ctx.beginPath(); ctx.moveTo(px, y - s * 0.02); ctx.lineTo(px, y + s * 0.09); ctx.stroke(); }
    ctx.beginPath(); ctx.ellipse(x, y - s * 0.03, r * 0.92, s * 0.1, 0, 0, TAU); ctx.fillStyle = rg2(x, y - s * 0.03, 0.5, r, ['#f0d080', '#d9a84a', '#9a6a20'], -r * 0.3, -s * 0.03); ctx.fill(); st('rgba(90,50,10,.6)', s * 0.012);
    ctx.beginPath(); ctx.ellipse(x, y - s * 0.03, r * 0.6, s * 0.06, 0, 0, TAU); st('rgba(200,60,40,.7)', s * 0.03); // printed ring
    ctx.fillStyle = 'rgba(140,60,20,.55)'; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(x + (hash(i, 3, 511) - 0.5) * r * 1.6, y - s * 0.03 + (hash(i, 4, 511) - 0.5) * s * 0.12, s * 0.02, 0, TAU); ctx.fill(); } // rust spots
    E(x - r * 0.4, y - s * 0.07, r * 0.25, s * 0.02, 'rgba(255,250,220,.7)'); };
  C.key = (x, y, s) => { const cx = x - s * 0.3;
    const g = metal(x - s * 0.5, y - s * 0.2, x + s * 0.4, y + s * 0.2, '#d8a070', '#9a6030', '#5a3416', '#8a5428');
    ctx.beginPath(); ctx.arc(cx, y, s * 0.19, 0, TAU); ctx.arc(cx, y, s * 0.085, 0, TAU, true); ctx.fillStyle = g; ctx.fill('evenodd'); // bow
    ctx.beginPath(); ctx.arc(cx, y, s * 0.14, 0, TAU); st('rgba(60,30,10,.5)', s * 0.015);
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(cx + s * 0.16, y - s * 0.05); ctx.lineTo(x + s * 0.38, y - s * 0.04); ctx.lineTo(x + s * 0.38, y + s * 0.04); ctx.lineTo(cx + s * 0.16, y + s * 0.05); ctx.closePath(); ctx.fill(); // shaft
    ctx.beginPath(); ctx.moveTo(x + s * 0.38, y); ctx.lineTo(x + s * 0.38, y + s * 0.17); ctx.lineTo(x + s * 0.3, y + s * 0.17); ctx.lineTo(x + s * 0.3, y + s * 0.11); ctx.lineTo(x + s * 0.24, y + s * 0.11); ctx.lineTo(x + s * 0.24, y + s * 0.16); ctx.lineTo(x + s * 0.16, y + s * 0.16); ctx.lineTo(x + s * 0.16, y); ctx.closePath(); ctx.fill(); // bit with teeth
    E(x + s * 0.0, y - s * 0.02, s * 0.03, s * 0.06, g); E(x - s * 0.06, y - s * 0.02, s * 0.03, s * 0.06, g); // collar rings
    ctx.fillStyle = 'rgba(190,90,30,.6)'; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(x - s * 0.45 + hash(i, 1, 512) * s * 0.85, y + (hash(i, 2, 512) - 0.5) * s * 0.3, s * (0.015 + hash(i, 3, 512) * 0.02), 0, TAU); ctx.fill(); } // rust
    ctx.strokeStyle = 'rgba(255,230,190,.55)'; ctx.lineWidth = Math.max(0.5, s * 0.015); ctx.beginPath(); ctx.moveTo(cx + s * 0.18, y - s * 0.03); ctx.lineTo(x + s * 0.34, y - s * 0.025); ctx.stroke(); ctx.beginPath(); ctx.arc(cx, y, s * 0.17, Math.PI * 1.1, Math.PI * 1.6); ctx.stroke(); };
  C.spoon = (x, y, s) => {
    ctx.beginPath(); ctx.moveTo(x - s * 0.1, y - s * 0.02); ctx.quadraticCurveTo(x + s * 0.15, y - s * 0.035, x + s * 0.36, y - s * 0.05); ctx.quadraticCurveTo(x + s * 0.42, y, x + s * 0.36, y + s * 0.05); ctx.quadraticCurveTo(x + s * 0.15, y + s * 0.035, x - s * 0.1, y + s * 0.02); ctx.closePath(); ctx.fillStyle = metal(0, y - s * 0.05, 0, y + s * 0.05, '#ffffff', '#c9ced6', '#7a828e', '#a8b0bc'); ctx.fill(); // handle, flared at the end
    ctx.beginPath(); ctx.ellipse(x - s * 0.25, y, s * 0.17, s * 0.11, 0, 0, TAU); ctx.fillStyle = metal(x - s * 0.4, y - s * 0.1, x - s * 0.1, y + s * 0.1, '#ffffff', '#d4d8e0', '#8a929e', '#b8c0cc'); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x - s * 0.25, y + s * 0.005, s * 0.13, s * 0.075, 0, 0, TAU); ctx.fillStyle = rg2(x - s * 0.25, y, 0.5, s * 0.13, ['#6a7280', '#a8b0bc', '#e8ecf0'], s * 0.04, s * 0.03); ctx.fill(); // the bowl's hollow
    E(x - s * 0.3, y - s * 0.03, s * 0.05, s * 0.02, 'rgba(255,255,255,.9)', -0.3);
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = Math.max(0.5, s * 0.012); ctx.beginPath(); ctx.moveTo(x - s * 0.05, y - s * 0.012); ctx.lineTo(x + s * 0.33, y - s * 0.03); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + s * 0.34, y, s * 0.02, 0, TAU); st('rgba(80,88,100,.6)', s * 0.01); };
  C.tooth = (x, y, s) => {
    ctx.beginPath(); ctx.moveTo(x - s * 0.3, y + s * 0.2); ctx.quadraticCurveTo(x - s * 0.08, y - s * 0.08, x + s * 0.02, y - s * 0.4); ctx.quadraticCurveTo(x + s * 0.1, y - s * 0.05, x + s * 0.3, y + s * 0.2); ctx.closePath();
    ctx.fillStyle = metal(x - s * 0.2, y - s * 0.3, x + s * 0.25, y + s * 0.2, '#9a9aa4', '#5a5a64', '#34343c', '#4a4a54'); ctx.fill(); // glossy enamel blade
    ctx.save(); ctx.clip(); ctx.strokeStyle = 'rgba(220,220,235,.5)'; ctx.lineWidth = Math.max(0.4, s * 0.008); ctx.beginPath(); for (let i = 0; i < 14; i++) { const u = i / 13, px = x - s * 0.28 + u * s * 0.56, py = y + s * 0.2 - Math.sin(u * Math.PI) * s * 0.05; ctx.moveTo(px, py); ctx.lineTo(px + (u < 0.5 ? 1 : -1) * s * 0.015, py - s * 0.025); } ctx.stroke(); ctx.restore(); // serrated edges
    ctx.beginPath(); ctx.moveTo(x - s * 0.34, y + s * 0.2); ctx.quadraticCurveTo(x, y + s * 0.08, x + s * 0.34, y + s * 0.2); ctx.quadraticCurveTo(x + s * 0.3, y + s * 0.32, x + s * 0.1, y + s * 0.3); ctx.quadraticCurveTo(x, y + s * 0.22, x - s * 0.1, y + s * 0.3); ctx.quadraticCurveTo(x - s * 0.3, y + s * 0.32, x - s * 0.34, y + s * 0.2); ctx.closePath(); ctx.fillStyle = metal(0, y + s * 0.1, 0, y + s * 0.32, '#c8a880', '#8a6a48', '#5a4028', '#6a4e34'); ctx.fill(); // root
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.moveTo(x - s * 0.04, y - s * 0.28); ctx.quadraticCurveTo(x - s * 0.1, y - s * 0.05, x - s * 0.2, y + s * 0.12); ctx.quadraticCurveTo(x - s * 0.06, y - s * 0.02, x - s * 0.04, y - s * 0.28); ctx.fill(); };
  C.arrow = (x, y, s) => {
    const pts = [[x + s * 0.42, y], [x + s * 0.08, y - s * 0.17], [x - s * 0.18, y - s * 0.22], [x - s * 0.12, y - s * 0.07], [x - s * 0.3, y - s * 0.06], [x - s * 0.3, y + s * 0.06], [x - s * 0.12, y + s * 0.07], [x - s * 0.18, y + s * 0.22], [x + s * 0.08, y + s * 0.17]];
    ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); ctx.fillStyle = rg2(x, y, 0.5, s * 0.45, ['#8a8a98', '#4a4a56', '#24242c'], -s * 0.1, -s * 0.08); ctx.fill();
    ctx.save(); ctx.clip(); for (let i = 0; i < 12; i++) { const fx = x - s * 0.15 + (i % 6) * s * 0.09, fy = y + (i < 6 ? -1 : 1) * s * 0.08; ctx.beginPath(); ctx.ellipse(fx, fy, s * 0.06, s * 0.035, (i < 6 ? -0.5 : 0.5), 0, TAU); ctx.fillStyle = i % 2 ? 'rgba(255,255,255,.1)' : 'rgba(0,0,0,.18)'; ctx.fill(); st('rgba(10,10,16,.35)', s * 0.008); } ctx.restore(); // knapped flake scars
    ctx.strokeStyle = 'rgba(220,220,240,.45)'; ctx.lineWidth = Math.max(0.5, s * 0.012); ctx.beginPath(); ctx.moveTo(x + s * 0.4, y); ctx.lineTo(x - s * 0.12, y); ctx.stroke(); // ridge
    ctx.strokeStyle = 'rgba(160,120,70,.9)'; ctx.lineWidth = Math.max(0.6, s * 0.02); for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(x - s * 0.28 + i * s * 0.05, y - s * 0.07); ctx.lineTo(x - s * 0.26 + i * s * 0.05, y + s * 0.07); ctx.stroke(); } }; // old sinew wrap
  C.capsule = (x, y, s) => {
    ctx.beginPath(); ctx.roundRect(x - s * 0.24, y - s * 0.26, s * 0.48, s * 0.56, s * 0.04); ctx.fillStyle = metal(x - s * 0.25, 0, x + s * 0.25, 0, '#c8d0d8', '#8a949e', '#56606a', '#7a848e'); ctx.fill(); // tin body
    ctx.strokeStyle = 'rgba(40,48,56,.5)'; ctx.lineWidth = Math.max(0.5, s * 0.012); for (const v of [-0.12, 0.2]) { ctx.beginPath(); ctx.moveTo(x - s * 0.24, y + v * s); ctx.lineTo(x + s * 0.24, y + v * s); ctx.stroke(); } // rolled ribs
    ctx.beginPath(); ctx.roundRect(x - s * 0.28, y - s * 0.33, s * 0.56, s * 0.1, s * 0.03); ctx.fillStyle = metal(x - s * 0.28, 0, x + s * 0.28, 0, '#e0e6ec', '#9aa4ae', '#5a646e', '#8a949e'); ctx.fill(); // lid
    ctx.beginPath(); ctx.roundRect(x - s * 0.16, y - s * 0.08, s * 0.32, s * 0.18, s * 0.02); ctx.fillStyle = '#f2e8c8'; ctx.fill(); st('rgba(120,100,60,.6)', s * 0.01); // paper label
    ctx.strokeStyle = 'rgba(80,60,120,.7)'; ctx.lineWidth = Math.max(0.5, s * 0.012); ctx.beginPath(); ctx.moveTo(x - s * 0.12, y - s * 0.02); ctx.lineTo(x + s * 0.12, y - s * 0.02); ctx.moveTo(x - s * 0.12, y + s * 0.03); ctx.lineTo(x + s * 0.06, y + s * 0.03); ctx.stroke(); // handwriting
    ctx.fillStyle = 'rgba(160,80,30,.5)'; for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.arc(x + (hash(i, 1, 513) - 0.5) * s * 0.44, y + s * 0.15 + hash(i, 2, 513) * s * 0.14, s * 0.02, 0, TAU); ctx.fill(); } // rust at the bottom
    E(x - s * 0.15, y - s * 0.1, s * 0.03, s * 0.15, 'rgba(255,255,255,.35)'); };
  C.chest = (x, y, s) => {
    ctx.beginPath(); ctx.rect(x - s * 0.3, y - s * 0.1, s * 0.6, s * 0.34); ctx.fillStyle = metal(0, y - s * 0.1, 0, y + s * 0.24, '#b87a44', '#8a5328', '#5a3214', '#6a3e1a'); ctx.fill(); // box
    ctx.strokeStyle = 'rgba(50,25,8,.55)'; ctx.lineWidth = Math.max(0.5, s * 0.012); for (const v of [0.02, 0.13]) { ctx.beginPath(); ctx.moveTo(x - s * 0.3, y + v * s); ctx.lineTo(x + s * 0.3, y + v * s); ctx.stroke(); } // planks
    ctx.fillStyle = '#ffe070'; for (let i = 0; i < 6; i++) { const gx = x - s * 0.22 + i * s * 0.088, gy = y - s * 0.12 - (i % 2) * s * 0.03; ctx.beginPath(); ctx.arc(gx, gy, s * 0.04, 0, TAU); ctx.fillStyle = rg2(gx, gy, 0.3, s * 0.045, ['#fff8c0', '#ffd040', '#b08010'], -s * 0.012, -s * 0.015); ctx.fill(); } // spilling gold
    for (const [gx, col] of [[-0.08, '#7af0ff'], [0.12, '#ff6a8a']]) { ctx.beginPath(); ctx.moveTo(x + gx * s, y - s * 0.2); ctx.lineTo(x + gx * s + s * 0.04, y - s * 0.15); ctx.lineTo(x + gx * s, y - s * 0.1); ctx.lineTo(x + gx * s - s * 0.04, y - s * 0.15); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); E(x + gx * s - s * 0.01, y - s * 0.17, s * 0.012, s * 0.008, '#fff'); } // gems
    ctx.save(); ctx.translate(x, y - s * 0.1); ctx.rotate(-0.25); ctx.beginPath(); ctx.moveTo(-s * 0.3, 0); ctx.quadraticCurveTo(-s * 0.3, -s * 0.2, 0, -s * 0.21); ctx.quadraticCurveTo(s * 0.3, -s * 0.2, s * 0.3, 0); ctx.closePath(); ctx.fillStyle = metal(0, -s * 0.2, 0, 0, '#c8884e', '#9a6030', '#6a3e18', '#7a4a20'); ctx.fill(); ctx.restore(); // open lid
    ctx.fillStyle = metal(0, y - s * 0.1, 0, y + s * 0.24, '#f8e080', '#d4a838', '#8a6a10', '#b08820'); for (const bx of [-0.26, 0.22]) ctx.fillRect(x + bx * s, y - s * 0.1, s * 0.04, s * 0.34); ctx.fillRect(x - s * 0.04, y - s * 0.06, s * 0.08, s * 0.1); // brass bands and lock
    E(x, y - s * 0.01, s * 0.012, s * 0.02, '#3a2808'); };
  C.horseshoe = (x, y, s) => { const r = s * 0.24, w = s * 0.13;
    ctx.beginPath(); ctx.arc(x, y, r + w / 2, Math.PI * 0.82, Math.PI * 2.18); ctx.arc(x, y, r - w / 2, Math.PI * 2.18, Math.PI * 0.82, true); ctx.closePath(); ctx.fillStyle = metal(x - r, y - r, x + r, y + r, '#b87a50', '#7a4a2a', '#4a2a14', '#6a3e20'); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, r, Math.PI * 0.86, Math.PI * 2.14); ctx.strokeStyle = 'rgba(40,20,8,.6)'; ctx.lineWidth = Math.max(0.6, s * 0.025); ctx.stroke(); // the groove
    for (let i = 0; i < 6; i++) { const a = Math.PI * (0.95 + i * 0.22); E(x + Math.cos(a) * r, y + Math.sin(a) * r, s * 0.022, s * 0.022, '#1e0e04'); } // nail holes
    ctx.fillStyle = 'rgba(200,100,40,.55)'; for (let i = 0; i < 10; i++) { const a = Math.PI * (0.85 + hash(i, 1, 514) * 1.3); ctx.beginPath(); ctx.arc(x + Math.cos(a) * (r + (hash(i, 2, 514) - 0.5) * w), y + Math.sin(a) * (r + (hash(i, 2, 514) - 0.5) * w), s * 0.02, 0, TAU); ctx.fill(); }
    ctx.beginPath(); ctx.arc(x, y, r + w * 0.4, Math.PI * 1.15, Math.PI * 1.55); ctx.strokeStyle = 'rgba(255,220,180,.5)'; ctx.lineWidth = Math.max(0.5, s * 0.015); ctx.stroke(); };
  C.bone = (x, y, s) => { const g = metal(0, y - s * 0.12, 0, y + s * 0.12, '#fffaf0', '#efe6d2', '#c8b898', '#d8ccb0');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - s * 0.3, y - s * 0.055); ctx.quadraticCurveTo(x, y - s * 0.035, x + s * 0.3, y - s * 0.055); ctx.lineTo(x + s * 0.3, y + s * 0.055); ctx.quadraticCurveTo(x, y + s * 0.035, x - s * 0.3, y + s * 0.055); ctx.closePath(); ctx.fill();
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) { ctx.beginPath(); ctx.arc(x + sx * s * 0.33, y + sy * s * 0.065, s * 0.085, 0, TAU); ctx.fillStyle = g; ctx.fill(); }
    ctx.strokeStyle = 'rgba(150,130,100,.5)'; ctx.lineWidth = Math.max(0.5, s * 0.012); ctx.beginPath(); ctx.moveTo(x - s * 0.36, y); ctx.lineTo(x - s * 0.28, y); ctx.moveTo(x + s * 0.28, y); ctx.lineTo(x + s * 0.36, y); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = Math.max(0.6, s * 0.018); ctx.beginPath(); ctx.moveTo(x - s * 0.24, y - s * 0.03); ctx.quadraticCurveTo(x, y - s * 0.015, x + s * 0.24, y - s * 0.03); ctx.stroke();
    ctx.fillStyle = 'rgba(110,80,50,.35)'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(x + (hash(i, 1, 515) - 0.5) * s * 0.5, y + s * 0.02, s * 0.015, 0, TAU); ctx.fill(); } // tooth marks
  };
  C.sock = (x, y, s) => {
    const path = () => { ctx.beginPath(); ctx.moveTo(x - s * 0.5, y - s * 0.12); ctx.lineTo(x + s * 0.1, y - s * 0.12); ctx.quadraticCurveTo(x + s * 0.5, y - s * 0.12, x + s * 0.48, y + s * 0.06); ctx.quadraticCurveTo(x + s * 0.45, y + s * 0.13, x + s * 0.2, y + s * 0.12); ctx.lineTo(x - s * 0.5, y + s * 0.12); ctx.closePath(); };
    path(); ctx.fillStyle = metal(0, y - s * 0.12, 0, y + s * 0.12, '#ff8a90', '#e8545e', '#b02a36', '#c83a46'); ctx.fill();
    ctx.save(); path(); ctx.clip();
    ctx.fillStyle = '#f4f0e8'; for (const bx of [-0.42, -0.24]) ctx.fillRect(x + bx * s, y - s * 0.13, s * 0.08, s * 0.26); // stripes at the cuff
    ctx.fillStyle = metal(0, y - s * 0.12, 0, y + s * 0.12, '#fff', '#f0e8dc', '#c8bcac', '#d8ccbc'); ctx.beginPath(); ctx.ellipse(x + s * 0.42, y + s * 0.02, s * 0.12, s * 0.14, 0, 0, TAU); ctx.fill(); // toe
    ctx.strokeStyle = 'rgba(100,20,30,.35)'; ctx.lineWidth = Math.max(0.4, s * 0.008); for (let i = 0; i < 18; i++) { const px = x - s * 0.48 + i * s * 0.05; ctx.beginPath(); ctx.moveTo(px, y - s * 0.12); ctx.lineTo(px, y + s * 0.12); ctx.stroke(); } // knit ribs
    E(x - s * 0.05, y - s * 0.07, s * 0.3, s * 0.02, 'rgba(255,255,255,.3)');
    ctx.restore();
    ctx.beginPath(); ctx.arc(x + s * 0.15, y + s * 0.04, s * 0.03, 0, TAU); ctx.fillStyle = '#5a1a20'; ctx.fill(); }; // a little hole
  C.balloon = (x, y, s) => {
    ctx.beginPath(); ctx.moveTo(x - s * 0.38, y + s * 0.02); ctx.quadraticCurveTo(x - s * 0.3, y - s * 0.2, x - s * 0.08, y - s * 0.1); ctx.quadraticCurveTo(x + s * 0.05, y - s * 0.22, x + s * 0.2, y - s * 0.08); ctx.quadraticCurveTo(x + s * 0.32, y - s * 0.04, x + s * 0.3, y + s * 0.02); ctx.quadraticCurveTo(x + s * 0.05, y + s * 0.1, x - s * 0.1, y + s * 0.06); ctx.quadraticCurveTo(x - s * 0.3, y + s * 0.12, x - s * 0.38, y + s * 0.02); ctx.closePath();
    ctx.fillStyle = metal(0, y - s * 0.2, 0, y + s * 0.1, '#ff8ab8', '#e53975', '#a01848', '#c0285e'); ctx.fill(); // crumpled rubber
    ctx.strokeStyle = 'rgba(110,10,40,.5)'; ctx.lineWidth = Math.max(0.5, s * 0.012); ctx.beginPath(); ctx.moveTo(x - s * 0.25, y - s * 0.05); ctx.quadraticCurveTo(x - s * 0.15, y + s * 0.02, x - s * 0.05, y - s * 0.04); ctx.moveTo(x + s * 0.02, y - s * 0.1); ctx.quadraticCurveTo(x + s * 0.1, y - s * 0.02, x + s * 0.2, y - s * 0.05); ctx.stroke(); // creases
    E(x - s * 0.15, y - s * 0.1, s * 0.08, s * 0.02, 'rgba(255,255,255,.7)', -0.3); E(x + s * 0.1, y - s * 0.12, s * 0.04, s * 0.015, 'rgba(255,255,255,.6)', 0.2);
    ctx.beginPath(); ctx.ellipse(x + s * 0.33, y + s * 0.01, s * 0.04, s * 0.03, 0, 0, TAU); ctx.fillStyle = '#c0285e'; ctx.fill(); // knot
    ctx.strokeStyle = '#e8e0d0'; ctx.lineWidth = Math.max(0.5, s * 0.012); ctx.beginPath(); ctx.moveTo(x + s * 0.36, y + s * 0.02); ctx.bezierCurveTo(x + s * 0.45, y + s * 0.1, x + s * 0.4, y - s * 0.06, x + s * 0.52, y + s * 0.04); ctx.stroke(); };
  C.egg = (x, y, s) => {
    const shell = (cx, cy, rot, seedK) => { ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot); const rx = s * 0.15, ry = s * 0.19;
      ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI); for (let i = 0; i <= 8; i++) ctx.lineTo(-rx + i / 8 * rx * 2, (i % 2 ? -1 : 1) * s * 0.03); ctx.closePath(); // half a shell with a jagged break
      ctx.fillStyle = rg2(0, ry * 0.3, 0.5, ry, ['#e0f8ff', '#8fd3e8', '#4a9ab8'], -rx * 0.3, -ry * 0.1); ctx.fill();
      ctx.save(); ctx.clip(); ctx.fillStyle = 'rgba(240,250,255,.85)'; ctx.beginPath(); ctx.ellipse(0, s * 0.01, rx * 0.8, s * 0.05, 0, 0, TAU); ctx.fill(); // pale inside showing at the break
        ctx.fillStyle = 'rgba(60,80,70,.5)'; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc((hash(i, seedK, 516) - 0.5) * rx * 1.6, ry * (0.2 + hash(i, seedK, 517) * 0.7), s * 0.012, 0, TAU); ctx.fill(); } ctx.restore();
      ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.ellipse(-rx * 0.45, ry * 0.45, rx * 0.15, ry * 0.25, 0.3, 0, TAU); ctx.fill(); ctx.restore(); };
    shell(x - s * 0.12, y - s * 0.06, 0.25, 1); shell(x + s * 0.16, y - s * 0.1, Math.PI - 0.4, 2);
    ctx.fillStyle = '#c8ecf6'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x + s * (i * 0.06 - 0.05), y + s * 0.12); ctx.lineTo(x + s * (i * 0.06 - 0.03), y + s * 0.1); ctx.lineTo(x + s * (i * 0.06 - 0.02), y + s * 0.13); ctx.fill(); } }; // little chips
  C.glasses = (x, y, s) => {
    for (const sx of [-1, 1]) { const cx = x + sx * s * 0.17; ctx.beginPath(); ctx.ellipse(cx, y, s * 0.14, s * 0.11, 0, 0, TAU); ctx.fillStyle = rg2(cx, y, 0.5, s * 0.14, ['rgba(230,245,255,.55)', 'rgba(150,190,220,.45)', 'rgba(80,110,140,.6)'], -s * 0.04, -s * 0.03); ctx.fill();
      ctx.strokeStyle = '#2a2420'; ctx.lineWidth = Math.max(1, s * 0.035); ctx.stroke(); ctx.strokeStyle = 'rgba(200,170,130,.5)'; ctx.lineWidth = Math.max(0.4, s * 0.01); ctx.beginPath(); ctx.ellipse(cx, y, s * 0.14, s * 0.11, 0, Math.PI * 1.1, Math.PI * 1.6); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = Math.max(0.5, s * 0.015); ctx.beginPath(); ctx.moveTo(cx - s * 0.07, y - s * 0.02); ctx.lineTo(cx - s * 0.02, y - s * 0.06); ctx.stroke(); }
    ctx.strokeStyle = '#2a2420'; ctx.lineWidth = Math.max(1, s * 0.03); ctx.beginPath(); ctx.moveTo(x - s * 0.04, y - s * 0.02); ctx.quadraticCurveTo(x, y - s * 0.06, x + s * 0.04, y - s * 0.02); ctx.stroke(); // bridge
    ctx.beginPath(); ctx.moveTo(x + s * 0.31, y - s * 0.02); ctx.lineTo(x + s * 0.45, y + s * 0.06); ctx.quadraticCurveTo(x + s * 0.5, y + s * 0.1, x + s * 0.48, y + s * 0.14); ctx.stroke(); // one arm, bent
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = Math.max(0.4, s * 0.008); ctx.beginPath(); ctx.moveTo(x + s * 0.12, y + s * 0.03); ctx.lineTo(x + s * 0.18, y - s * 0.04); ctx.lineTo(x + s * 0.22, y + s * 0.05); ctx.stroke(); }; // a crack in one lens
  C.boat = (x, y, s) => {
    const face = (pts, fill) => { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(x + p[0] * s, y + p[1] * s) : ctx.moveTo(x + p[0] * s, y + p[1] * s)); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); st('rgba(120,110,90,.5)', s * 0.008); };
    face([[-0.12, -0.12], [0.0, -0.5], [0.0, -0.12]], '#ffffff'); face([[0.0, -0.5], [0.12, -0.12], [0.0, -0.12]], '#d8d4c8'); // sail folds
    face([[-0.42, -0.12], [0.42, -0.12], [0.26, 0.02], [-0.26, 0.02]], '#f2efe6'); face([[-0.42, -0.12], [-0.26, 0.02], [-0.3, -0.05]], '#d0ccc0'); face([[0.42, -0.12], [0.3, -0.05], [0.26, 0.02]], '#c8c4b8'); // hull
    ctx.strokeStyle = 'rgba(80,100,160,.55)'; ctx.lineWidth = Math.max(0.4, s * 0.008); for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x - s * 0.3 + i * s * 0.03, y - s * 0.09 + i * s * 0.02); ctx.lineTo(x + s * 0.3 - i * s * 0.03, y - s * 0.09 + i * s * 0.02); ctx.stroke(); } // ruled lines of the notebook paper
    ctx.fillStyle = 'rgba(170,140,90,.35)'; ctx.beginPath(); ctx.ellipse(x - s * 0.1, y - s * 0.02, s * 0.1, s * 0.03, 0, 0, TAU); ctx.fill(); }; // a damp stain
})();
