// render.js — drawing the world, creatures and ants
'use strict';
let cv, ctx, CW = 0, CHh = 0, DPR = 1;
const cam = { x: 0, y: 0, z: 22, tx: null };
let showTrails = true;

function hex(c) { const n = parseInt(c.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
const PAL = {
  [T.DIRT]: hex('#8b5a34'), [T.GRASS]: hex('#8b5a34'), [T.CLAY]: hex('#b9683c'), [T.SAND]: hex('#e6c47c'),
  [T.ROCK]: hex('#8e909c'), [T.WOOD]: hex('#7b4a29'), [T.LEAF]: hex('#3fae4a'), [T.ROOT]: hex('#8b5a34'),
  [T.BED]: hex('#3a3442'), [T.WALL]: hex('#6a4024'), [T.MOUND]: hex('#c47d48'), [T.WATER]: hex('#3ea6ea'), [T.RWOOD]: hex('#8a6a48'),
};
const BACK = hex('#432a18'), FOG = hex('#17100c');
const ROOMRGB = Object.fromEntries(Object.entries(ROOMS).map(([k, r]) => [k, hex(r.col)]));

function resize() {
  DPR = Math.min(2, window.devicePixelRatio || 1);
  CW = cv.clientWidth; CHh = cv.clientHeight;
  cv.width = Math.round(CW * DPR); cv.height = Math.round(CHh * DPR);
}
// Weather and drifting specks are spread over the screen, but they belong to the world: scrolling must slide them past like everything else.
// SCR remembers how far the view has been dragged, in pixels. Zooming doesn't count, so nothing races about while you pinch.
const SCR = { x: 0, y: 0, cx: null, cy: 0, z: 0 };
function scrTick() { if (SCR.cx !== null && SCR.z === cam.z) { SCR.x = (SCR.x + (cam.x - SCR.cx) * cam.z) % 1e7; SCR.y = (SCR.y + (cam.y - SCR.cy) * cam.z) % 1e7; } SCR.cx = cam.x; SCR.cy = cam.y; SCR.z = cam.z; }
const wrapX = v => { const n = CW + 80; return ((v - SCR.x) % n + n) % n - 40; }, wrapY = v => { const n = CHh + 80; return ((v - SCR.y) % n + n) % n - 40; };
const wsx = wx => (wx - cam.x) * cam.z + CW / 2;
const wsy = wy => (wy - cam.y) * cam.z + CHh / 2;
function screenToTile(sx, sy) { return { x: Math.floor((sx - CW / 2) / cam.z + cam.x), y: Math.floor((sy - CHh / 2) / cam.z + cam.y) }; }

// ---------- sky ----------
function skyColors() {
  const nk = nightK(), dk = duskK(); // smooth dusk and dawn
  const day = ['#7cc8ff', '#c9ecff'], dusk = ['#e8785a', '#ffc58e'], night = ['#0e1640', '#2a2f6e'];
  const base = mix2(day, night, nk); const h = mix2(day, night, Math.min(1, nk * 1.2));
  const warm = dk * (1 - nk * 0.55);
  return [mixc(rgbHex(h[0]), dusk[0], warm * 0.55), mixc(rgbHex(base[1]), dusk[1], warm * 0.85)];
}
function rgbHex(c) { if (c[0] === '#') return c; const m = c.match(/\d+/g); return '#' + m.slice(0, 3).map(v => (+v).toString(16).padStart(2, '0')).join(''); }
function mixc(a, b, t) { const A = hex(a), B = hex(b); return 'rgb(' + A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',') + ')'; }
function mix2(a, b, t) { return [mixc(a[0], b[0], t), mixc(a[1], b[1], t)]; }

function skyVisible() { // is any open sky on screen? (deep underground, the ground fills the view)
  const topY = cam.y - CHh / 2 / cam.z, x0 = Math.floor(cam.x - CW / 2 / cam.z) - 2, x1 = Math.ceil(cam.x + CW / 2 / cam.z) + 2;
  for (let x = x0; x <= x1; x += 3) if (surf(x) - 2 > topY) return true;
  return false;
}
let backCv = null, backK = '', backN = 0, backBuild = false;
function drawSky() {
  if (!skyVisible()) { ctx.fillStyle = '#1a120c'; ctx.fillRect(0, 0, CW, CHh); return; }
  skyFill(); // skylight.js
  const t = tod();
  // sun, moon and stars
  const nightA = clamp((skyNight() - 0.35) / 0.65, 0, 1); // stars come out as the sky darkens
  if (nightA > 0) { skyMilky(nightA * 0.9);
    for (let i = 0; i < 90; i++) {
      const tw = 0.55 + 0.45 * Math.sin(S.t * (1.5 + hash(i, 3, 5) * 2) + i);
      ctx.globalAlpha = nightA * tw * (0.4 + hash(i, 4, 5) * 0.6);
      ctx.fillStyle = hash(i, 6, 5) > 0.8 ? '#ffe9c4' : '#ffffff';
      ctx.beginPath(); ctx.arc(hash(i, 1, 5) * CW, hash(i, 2, 5) * CHh * 0.65, 0.6 + hash(i, 7, 5) * 1.3, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  const nkS = skyNight();
  if (t < 0.7 && nkS < 0.98 && !S.rain) {
    ctx.save(); ctx.globalAlpha = clamp(1 - nkS * 1.15, 0, 1);
    const sx = CW * (0.1 + 0.8 * t / 0.66), sy = CHh * 0.42 - Math.sin(t / 0.66 * Math.PI) * CHh * 0.34;
    skyGlow(sx, sy, skyWarm());
    drawSun(sx, sy); ctx.restore(); // weather.js
  }
  if (t >= 0.62) { ctx.save(); ctx.globalAlpha = clamp((nkS - 0.3) / 0.6, 0, 1);
    const mt = (t - 0.66) / 0.34, mx = CW * (0.1 + 0.8 * mt), my = CHh * 0.4 - Math.sin(mt * Math.PI) * CHh * 0.3;
    drawMoon(mx, my, 22); ctx.restore();
  }
  // hills parallax: shaded, textured layers with grassy crests (and a far mountain ridge behind them)
  const night = t > 0.7, nk = skyNight(), dk = skyWarm();
  const se = season();
  const aK = autK(), sK = snowK();
  // when the camera holds still, the whole far landscape is flattened into one picture instead of being stacked up again every frame
  const layers = () => {
    drawMountains(nk, sK);
    drawRainbow();
    drawHill(0.35, mixHex(mixHex('#9bd3a8', '#c9cf96', aK), '#d6e2e8', sK), '#46609c', 26, -8, 101, nk, sK, 0);
    forestLayer(0.48, nk, se);
    drawHill(0.6, mixHex(mixHex('#6fbf73', '#a9b86a', aK), '#c4d6dc', sK), '#3a6a80', 16, -4, 202, nk, sK, 1);
  };
  drawClouds(nightA); landTick(layers); // lands.js
  const bk = [W.seed, cam.x, cam.y, cam.z, CW, CHh, nightStep(), Math.round(aK * 20), Math.round(sK * 20), Math.round(bareK() * 20), se].join('|');
  if (landFade || S.rain || (S.lastRainEnd && S.t - S.lastRainEnd < DAY * 0.2) || backBuild || CW !== cv.clientWidth) { backK = ''; layers(); }
  else if (backK !== bk) { backK = bk; backN = 0; layers(); }
  else if (backN < 4 || layPend >= layFrame - 1) { if (backN < 4) backN++; layers(); } // until every layer has its new picture
  else { const D = Math.min(DPR, 1.5), w = Math.ceil(CW * D), h = Math.ceil(CHh * D);
    if (backN === 4) { backN = 5; backCv ||= document.createElement('canvas'); if (backCv.width !== w || backCv.height !== h) { backCv.width = w; backCv.height = h; } const g = backCv.getContext('2d'), main = ctx; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.setTransform(D, 0, 0, D, 0, 0);
      const d0 = DPR; ctx = g; DPR = D; backBuild = true; try { layers(); } finally { ctx = main; DPR = d0; backBuild = false; } }
    ctx.save(); ctx.imageSmoothingQuality = 'low'; ctx.drawImage(backCv, 0, 0, w / D, h / D); ctx.restore(); }
  landOver(); drawMist();
  if (dk > 0.02) { // warm low sunlight washing over the far landscape at sunrise and sunset
    const wg = ctx.createLinearGradient(0, 0, 0, CHh); const a = dk * (1 - nk * 0.6);
    const dc = typeof skyToday === 'function' ? skyToday().dusk.map(q => hex(q).join(',')) : ['255,150,90', '255,135,70', '255,135,70', '255,120,60'];
    wg.addColorStop(0, `rgba(${dc[1]},${(0.05 * a).toFixed(3)})`); wg.addColorStop(0.55, `rgba(${dc[2]},${(0.2 * a).toFixed(3)})`); wg.addColorStop(1, `rgba(${dc[2]},${(0.1 * a).toFixed(3)})`);
    ctx.fillStyle = wg; ctx.fillRect(0, 0, CW, CHh); }
  if (!S.rain && t > 0.04 && t < 0.62) sunBeams(CW * (0.1 + 0.8 * t / 0.66), CHh * 0.42 - Math.sin(t / 0.66 * Math.PI) * CHh * 0.34, Math.min(1, (t - 0.04) / 0.08, (0.62 - t) / 0.08) * (1 - sK * 0.4)); // sunbeams (skylight.js)
}
function drawClouds(nightA) { // behind the hills: they are part of the sky
  // clouds
  const kind = S.rain ? 'rain' : nightA > 0.5 ? 'night' : duskK() > 0.45 ? 'dusk' : 'day';
  const cloudA = kind === 'night' ? 0.55 : kind === 'rain' ? 0.95 : 0.92;
  for (let i = 0; i < 9; i++) {
    const spr = cloudSprite(Math.floor(hash(i, 11, 3) * 12), kind), sc = 0.6 + hash(i, 7, 3) * 0.8;
    const span = CW + spr.width * sc + 200;
    const cx = ((hash(i, 9, 3) * span + S.t * (3 + i * 0.8) - cam.x * 1.5) % span + span) % span - spr.width * sc - 100;
    const cy = CHh * (0.04 + hash(i, 8, 3) * 0.24) - (cam.y + 10) * 0.4;
    ctx.globalAlpha = cloudA; ctx.drawImage(spr, cx, cy - CLOUDUP * sc / 2, spr.width * sc / 2, spr.height * sc / 2);
  }
  ctx.globalAlpha = 1;
}
// a misty row of distant trees, between the two hill layers
let forestCv = null, forestG = null, forestOut = null, forestKey = '';
function forestLayer(f, nk, se) {
  // two rows of distant trees, each drawn once into its own sliding picture (softened once); day and night versions crossfade
  const zz = clamp(cam.z, 4, 11), ak = Math.round(autK() * 20), sk = Math.round(snowK() * 20), bk = Math.round(bareK() * 20);
  const q = nightStep();
  for (const [row, sc, ff] of [[0, 0.62, f * 0.72], [1, 1, f]]) {
    ctx.save(); ctx.globalAlpha = 0.55 + 0.2 * q;
    cachedLayer(20 + row, ['forest', row, zz.toFixed(2), cam.z.toFixed(2), q, ak, sk, bk].join('|'), [() => forestDraw(ff, false, se, sc, row), () => forestDraw(ff, true, se, sc, row), q], zz * 0.3 * sc, cam.z * ff, 0.6);
    ctx.restore();
  }
}
// one row of distant trees. Far scenery barely grows when you zoom in, so shapes stay soft and small.
function forestDraw(f, night, se, sc, layer) {
  const zz = clamp(cam.z, 4, 11), ppu = zz / f * 0.3 * sc, baseY = wsy(-6) * f + CHh / 2 * (1 - f) - layer * 6;
  const cell = 6.5, wx0 = Math.floor(((-CW / 2) / ppu + cam.x * f) / cell) - 2, wx1 = Math.ceil(((CW / 2) / ppu + cam.x * f) / cell) + 2;
  const fade = layer ? 0 : 0.35; // the farther row is paler
  const mixW = (c, k) => { const h = hex(c), s = night ? [30, 40, 70] : [200, 225, 235]; return `rgb(${h.map((v, i) => Math.round(v + (s[i] - v) * k)).join(',')})`; };
  const aK = autK(), sK = snowK(), bK = bareK();
  const pal = night ? { leaf: ['#1f3550', '#2a4466', '#18293f'], pine: ['#18304a', '#21405e'], trunk: '#1a2840', birch: '#6a7890' }
    : { leaf: mixPal(['#5f9e6c', '#7cb886', '#4a845a'], ['#b8963e', '#d4b456', '#94742e'], aK), pine: mixPal(['#3a6a50', '#4e8462'], ['#5c7c6e', '#7a9a8a'], sK), trunk: mixHex('#5e6e5a', '#7a7470', sK), birch: '#dcdcd2' };
  const leafA = night ? (bK > 0.5 ? 0 : 1) : 1 - bK; // leaves fade out and in, over the bare winter crown
  const C = k => mixW(k, fade);
  for (let i = wx0; i <= wx1; i++) {
    const hs = k => hash(i, k + layer * 50, 850);
    if (hs(0) < 0.3) continue;
    const wx = i * cell + hs(1) * 4, x = (wx - cam.x * f) * ppu + CW / 2, h = (hs(5) < 0.3 ? 8 + hs(2) * 9 : 6 + hs(2) * 6.5) * ppu, tw = (0.5 + hs(3) * 0.55) * ppu;
    const gy = baseY - vn1(wx / 40, 151 + layer) * 18 * zz * f * 0.5;
    if (x < -h || x > CW + h) continue;
    const shape = hs(5) < 0.3 ? 'pine' : hs(5) < 0.42 ? 'poplar' : hs(5) < 0.55 ? 'birch' : 'round';
    // trunk: tapered, with a branch or two
    ctx.fillStyle = C(shape === 'birch' ? pal.birch : pal.trunk);
    ctx.beginPath(); ctx.moveTo(x - tw * 0.6, gy + 30); ctx.lineTo(x - tw * 0.25, gy - h * 0.92); ctx.lineTo(x + tw * 0.25, gy - h * 0.92); ctx.lineTo(x + tw * 0.6, gy + 30); ctx.fill();
    if (shape === 'pine') { // ragged drooping tiers and a spire
      const n = 6 + Math.floor(hs(6) * 3), wmax = (2 + hs(4) * 1.4) * ppu;
      for (let k = 0; k < n; k++) { const u = k / (n - 1), ty = gy - h * (0.22 + u * 0.76), w = wmax * (1 - u * 0.85), th = h * 0.27;
        ctx.fillStyle = C(pal.pine[k % 2]); ctx.beginPath(); ctx.moveTo(x, ty - th);
        const teeth = 5; for (let s = 0; s <= teeth; s++) { const v = s / teeth; ctx.lineTo(x + w * v, ty + th * 0.25 * v + (s % 2 ? th * 0.18 : 0)); }
        for (let s = teeth; s >= 0; s--) { const v = s / teeth; ctx.lineTo(x - w * v, ty + th * 0.25 * v + (s % 2 ? th * 0.18 : 0)); }
        ctx.closePath(); ctx.fill(); }
      continue;
    }
    if (leafA < 1) { // bare: dark forking limbs with a faint haze of fine twigs, a little snow on top in winter
      const cw = (shape === 'poplar' ? 1.4 : shape === 'birch' ? 2 : 2.6 + hs(4) * 1.6) * ppu, ch = shape === 'poplar' ? h * 0.42 : cw * 0.78, cy = gy - h * 0.8;
      const twig = night ? '#2c3b5a' : '#6f645b', limbCol = night ? pal.trunk : mixHex(pal.trunk, '#4a3f38', 0.45);
      ctx.globalAlpha = (1 - leafA) * 0.32; ctx.fillStyle = C(twig); ctx.beginPath();
      for (let k = 0; k < 11; k++) { const a = hs(30 + k) * TAU, rr = Math.sqrt(hs(60 + k)), px = x + Math.cos(a) * rr * cw * 0.7, py = cy + Math.sin(a) * rr * ch * 0.6, r = (0.3 + hs(90 + k) * 0.25) * Math.min(cw, ch * 1.4); ctx.moveTo(px + r, py); ctx.arc(px, py, r, 0, TAU); }
      ctx.fill(); ctx.globalAlpha = 1 - leafA * 0.6;
      ctx.strokeStyle = C(limbCol); ctx.lineCap = 'round';
      const tips = [];
      const limb = (x0, y0, a, len, w, d, sd) => { const x1 = x0 + Math.cos(a) * len, y1 = y0 + Math.sin(a) * len; ctx.lineWidth = Math.max(0.6, w); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo((x0 + x1) / 2 + Math.cos(a + 1.57) * len * 0.12, (y0 + y1) / 2, x1, y1); ctx.stroke();
        if (d > 0) { limb(x1, y1, a - 0.35 - hs(sd) * 0.3, len * 0.62, w * 0.6, d - 1, sd + 3); limb(x1, y1, a + 0.3 + hs(sd + 1) * 0.3, len * 0.58, w * 0.6, d - 1, sd + 5); } else tips.push([x1, y1]); };
      const nL = shape === 'poplar' ? 3 : 5;
      for (let k = 0; k < nL; k++) { const yy = gy - h * (0.56 + k * 0.06), spread = shape === 'poplar' ? 0.18 : 0.42; limb(x, yy, -Math.PI / 2 + (k - (nL - 1) / 2) * spread + (hs(20 + k) - 0.5) * 0.2, (shape === 'poplar' ? ch * 0.5 : cw * 0.5) * (0.8 + hs(25 + k) * 0.3), tw * 0.32, 2, 120 + k * 11); }
      if (sK > 0.05) { ctx.globalAlpha = sK * (night ? 0.45 : 0.8) * (1 - leafA); ctx.fillStyle = C(night ? '#8a96b4' : '#eef2f6'); // snow resting on the upper twigs
        for (const [tx, ty] of tips) { ctx.beginPath(); ctx.ellipse(tx, ty, Math.max(1, tw * 0.5), Math.max(0.6, tw * 0.2), 0, Math.PI, 0); ctx.fill(); } }
      ctx.globalAlpha = 1;
      if (leafA <= 0.02) continue;
      ctx.globalAlpha = leafA;
    }
    // leafy crown: a cluster of soft clumps, shaded underneath and sunlit on top
    const cw = (shape === 'poplar' ? 1.7 : shape === 'birch' ? 2.7 : 3.6 + hs(4) * 2.2) * ppu, ch = shape === 'poplar' ? h * 0.5 : cw * 0.8, cy = gy - h * 0.82 + (shape === 'poplar' ? h * 0.1 : 0);
    const n = shape === 'poplar' ? 9 : 13;
    for (const [L, dy2, k2] of [[0, 0.12, 0.0], [1, 0, 0.0], [2, -0.1, 0.0]]) {
      ctx.fillStyle = C(pal.leaf[[2, 0, 1][L]]); ctx.beginPath();
      for (let k = 0; k < n; k++) { const a = hs(30 + k) * TAU, rr = Math.sqrt(hs(60 + k)), px = x + Math.cos(a) * rr * cw * 0.75 - L * cw * 0.08, py = cy + Math.sin(a) * rr * ch * 0.7 + dy2 * ch, r = (0.3 + hs(90 + k) * 0.25) * Math.min(cw, ch * 1.4) * (1 - L * 0.22);
        if (L === 2 && Math.sin(a) > 0.2) continue; ctx.moveTo(px + r, py); ctx.arc(px, py, r, 0, TAU); }
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  // haze settles low between the trees
  const hz = ctx.createLinearGradient(0, baseY - 60 * sc, 0, baseY + 20);
  ctx.globalAlpha = 1;
  const hc = night ? '30,40,70' : sK > 0.5 ? '226,232,238' : '210,232,236';
  hz.addColorStop(0, `rgba(${hc},0)`); hz.addColorStop(1, `rgba(${hc},${layer ? 0.45 : 0.6})`); ctx.fillStyle = hz; ctx.fillRect(0, baseY - 60 * sc, CW, 80 + 60 * sc);
}
const cloudCache = {}, CLOUDUP = 70;
function cloudSprite(v, kind) {
  const key = v + kind; if (cloudCache[key]) return cloudCache[key];
  const c = document.createElement('canvas'); c.width = 420; c.height = 200 + CLOUDUP;
  const g = c.getContext('2d'); g.translate(0, CLOUDUP); // headroom, so tall billows aren't cut off flat
  const puffs = [], fam = v % 3, n = fam === 1 ? 9 + (v % 4) : 4 + (v % 5);
  for (let i = 0; i < n; i++) { const u = i / (n - 1);
    if (fam === 0) puffs.push([60 + u * 300, 130 - Math.sin(u * Math.PI) * (40 + hash(v, i, 2) * 30), 34 + Math.sin(u * Math.PI) * 30 + hash(v, i, 3) * 14]);      // heaped cumulus
    else if (fam === 1) puffs.push([40 + u * 340, 140 - Math.sin(u * Math.PI) * (8 + hash(v, i, 2) * 14), 16 + hash(v, i, 3) * 14]);                          // long flat bank
    else puffs.push([130 + u * 150 + (hash(v, i, 4) - 0.5) * 30, 135 - Math.sin(u * Math.PI) * (20 + hash(v, i, 2) * 40), 22 + Math.sin(u * Math.PI) * 22 + hash(v, i, 3) * 12]); } // small tufty puff
  const col = { day: ['#ffffff', '#dfe9f5'], dusk: ['#ffe4cc', '#e7a28c'], night: ['#8a93c4', '#4d5590'], rain: ['#9aa3b2', '#6b7486'] }[kind];
  // cauliflower tops: small round billows sitting along the upper edge of each puff
  const sub = []; for (let i = 0; i < puffs.length; i++) { const [x, y, r] = puffs[i]; for (let k = 0; k < 4; k++) { const a = -Math.PI * (0.18 + 0.64 * hash(v, i * 7 + k, 21)); sub.push([x + Math.cos(a) * r * 0.82, y + Math.sin(a) * r * 0.82, r * (0.28 + hash(v, i * 7 + k, 22) * 0.22)]); } }
  // one solid shape (no see-through overlaps), soft edge
  g.shadowColor = col[0]; g.shadowBlur = 10;
  const gr = g.createLinearGradient(0, 40, 0, 170); gr.addColorStop(0, col[0]); gr.addColorStop(1, col[1]);
  g.fillStyle = gr;
  g.beginPath();
  for (const [x, y, r] of puffs) { g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); }
  for (const [x, y, r] of sub) { g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); }
  if (fam === 0) g.roundRect(50, 120, 320, 46, 23); else if (fam === 1) g.roundRect(30, 132, 360, 26, 13); else g.roundRect(120, 124, 170, 36, 18);
  g.fill();
  // flat, slightly shaded underside
  g.shadowBlur = 0; g.globalCompositeOperation = 'source-atop';
  // billowy volume: each puff lit on its upper left, shaded on its lower right
  const lit = kind === 'night' ? 'rgba(200,210,255,' : kind === 'rain' ? 'rgba(220,225,235,' : kind === 'dusk' ? 'rgba(255,236,210,' : 'rgba(255,255,255,';
  const shd = kind === 'night' ? 'rgba(20,24,60,' : kind === 'rain' ? 'rgba(40,46,60,' : kind === 'dusk' ? 'rgba(150,70,80,' : 'rgba(90,110,150,';
  for (const [x, y, r] of puffs.concat(sub)) { // soft sunlit crown on each billow, fading to nothing (no rims)
    const hx = x - r * 0.3, hy = y - r * 0.38, rg = g.createRadialGradient(hx, hy, 0, hx, hy, r * 0.75);
    rg.addColorStop(0, lit + '0.45)'); rg.addColorStop(1, lit + '0)'); g.fillStyle = rg; g.beginPath(); g.arc(hx, hy, r * 0.75, 0, 7); g.fill(); }
  for (const [x, y, r] of puffs) { // soft shade tucked under each big puff
    const sy = y + r * 0.45, sg2 = g.createRadialGradient(x + r * 0.15, sy, 0, x + r * 0.15, sy, r * 0.8);
    sg2.addColorStop(0, shd + '0.12)'); sg2.addColorStop(1, shd + '0)'); g.fillStyle = sg2; g.beginPath(); g.arc(x + r * 0.15, sy, r * 0.8, 0, 7); g.fill(); }
  // fine wisps and grain so the surface isn't flat
  for (let i = 0; i < 220; i++) { const x = 30 + hash(v, i, 31) * 360, y = 40 + hash(v, i, 32) * 130, r = 2 + hash(v, i, 33) * 7;
    g.fillStyle = hash(v, i, 34) < 0.55 ? lit + '0.05)' : shd + '0.03)'; g.beginPath(); g.ellipse(x, y, r * 2.4, r * 1.2, 0, 0, 7); g.fill(); }
  // a soft, darker base with a ragged edge
  const bg2 = g.createLinearGradient(0, 120, 0, 175); bg2.addColorStop(0, shd + '0)'); bg2.addColorStop(1, shd + '0.18)'); g.fillStyle = bg2; g.fillRect(0, 120, 420, 60);
  cloudCache[key] = c; return c;
}
let moonSpr = null;
function drawMoon(x, y, r) {
  if (!moonSpr) {
    const c = document.createElement('canvas'); c.width = c.height = 160; const g = c.getContext('2d'), m = 80;
    const gl = g.createRadialGradient(m, m, 18, m, m, 80); gl.addColorStop(0, 'rgba(220,230,255,.35)'); gl.addColorStop(1, 'rgba(220,230,255,0)');
    g.fillStyle = gl; g.fillRect(0, 0, 160, 160);
    const body = g.createRadialGradient(m - 8, m - 8, 4, m, m, 24); body.addColorStop(0, '#ffffff'); body.addColorStop(1, '#d9dcef');
    g.fillStyle = body; g.beginPath(); g.arc(m, m, 22, 0, 7); g.fill();
    g.fillStyle = 'rgba(150,155,190,.35)';
    for (const [cx, cy, cr] of [[-7, -5, 5], [6, 4, 4], [-2, 9, 3], [8, -9, 2.5], [-10, 7, 2]]) { g.beginPath(); g.arc(m + cx, m + cy, cr, 0, 7); g.fill(); }
    moonSpr = c;
  }
  ctx.drawImage(moonSpr, x - r * 80 / 22, y - r * 80 / 22, r * 160 / 22, r * 160 / 22);
}

// ---------- main draw ----------
function draw() {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  if (S && S.shake > 0) { S.shake -= 1 / 60; const m = S.shake * 10; ctx.translate((Math.random() - 0.5) * m, (Math.random() - 0.5) * m); }
  ctx.imageSmoothingEnabled = false;
  scrTick(); drawSky();
  const z = cam.z;
  const tx0 = Math.floor(cam.x - CW / 2 / z) - 1, tx1 = Math.ceil(cam.x + CW / 2 / z) + 1;
  const ty0 = Math.floor(cam.y - CHh / 2 / z) - 1, ty1 = Math.ceil(cam.y + CHh / 2 / z) + 1;
  const cx0 = Math.floor(tx0 / CH), cx1 = Math.floor(tx1 / CH), cy0 = Math.floor(ty0 / CH), cy1 = Math.floor(ty1 / CH);
  const P = wantPX(), t0 = performance.now(); let firstN = 0;
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  // nearest chunks first so the middle of the screen sharpens first
  const list = [], Q0 = typeof sky === 'function' ? sky() : null;
  for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) if (cy * CH + CH >= (W.rare ? rareTopY(cx0 * CH, cx1 * CH + CH) : -40) || (Q0 && cy * CH <= Q0.f + 12 && cy * CH + CH >= Q0.f - 2 && cx * CH <= Q0.cx + 24 && cx * CH + CH >= Q0.cx - 24)) list.push([cx, cy, Math.hypot(cx * CH + 16 - cam.x, cy * CH + 16 - cam.y)]);
  list.sort((a, b) => a[2] - b[2]);
  if (typeof SOILW !== 'undefined' && SOILW.on) soilFrame(list, P); else for (const [cx, cy] of list) {
    const c = getChunk(cx, cy); if (c.job && c.job.w) c.job = null;
    if (!c.cv) { if ((firstN = (firstN || 0) + 1) <= 3 || performance.now() - t0 < 12) renderChunk(c, Math.min(P, 6)); } // new chunks: a quick rough picture first, a few per frame
    else if (c.dirty && !c.full && c.dt && c.P === P) { const r = c.dt; renderChunk(c, P, [Math.max(0, r[0] - 1), Math.max(0, r[1] - 1), Math.min(CH - 1, r[2] + 1), Math.min(CH - 1, r[3] + 1)]); }
    else if (c.dirty && c.P === P && P <= 16 && performance.now() - t0 < 9) renderChunk(c, P);
    else if ((c.dirty || c.P !== P || c.job) && performance.now() - t0 < 8 && (P <= c.P || performance.now() - (window.zoomT || 0) > 250)) chunkUpgrade(c, P, Math.max(1.5, 8 - (performance.now() - t0))); // sharpen bit by bit once the zoom settles
    c.used = performance.now();
  }
  drawTrees(tx0, tx1);
  drawBushes(tx0, tx1);
  drawMounds(tx0, tx1); drawTermiteMounds(tx0, tx1);
  drawThatch(tx0, tx1);
  drawHomeBanner();
  if (Q0) drawSkyBack(Q0, tx0, tx1, ty0, ty1);
  ctx.imageSmoothingQuality = 'low'; // ground pictures are already close to screen size
  for (const [cx, cy] of list) { const c = getChunk(cx, cy); if (c.cvB) ctx.drawImage(c.cvB, wsx(cx * CH), wsy(cy * CH), CH * z + 0.5, CH * z + 0.5); }
  drawBigBack(tx0, tx1, ty0, ty1); // big finds lie behind the soil (bigfinds.js)
  drawWater(tx0, tx1, ty0, ty1);
  drawSnowGround(tx0, tx1);
  for (const [cx, cy] of list) { const c = getChunk(cx, cy); if (c.cv) ctx.drawImage(c.cv, wsx(cx * CH), wsy(cy * CH), CH * z + 0.5, CH * z + 0.5); }
  ctx.imageSmoothingQuality = 'high';
  drawGroundShade(tx0, tx1);
  drawDecor(tx0, tx1);
  drawLitter(tx0, tx1);
  drawFloats(tx0, tx1);
  drawDeadwood(tx0, tx1);
  drawCurios(tx0, tx1, ty0, ty1);
  drawSite(tx0, tx1);
  drawOverlays(tx0, tx1, ty0, ty1);
  drawBuilds(tx0, tx1, ty0, ty1);
  drawLeafNests(tx0, tx1);
  drawNest(tx0, tx1, ty0, ty1);
  drawDecorItems(tx0, tx1, ty0, ty1);
  drawOverlay(tx0, tx1, ty0, ty1);
  if (Q0) drawSkyFront(Q0, tx0, tx1, ty0, ty1);
  drawEnts(tx0, tx1, ty0, ty1);
  drawBrood(tx0, tx1, ty0, ty1);
  for (const a of S.ants) if (!a.hidden && a.px >= tx0 && a.px <= tx1 && a.py >= ty0 && a.py <= ty1) drawAnt(a);
  if (typeof drawUpgrades === 'function') drawUpgrades(tx0, tx1, ty0, ty1);
  drawAntMoods(tx0, tx1, ty0, ty1);
  drawGlow(tx0, tx1, ty0, ty1);
  drawParts();
  drawLighting(tx0, tx1, ty0, ty1);
  drawCurioSparkles(tx0, tx1, ty0, ty1);
  drawFx();
  if (Q0) drawSkyOver(Q0, tx0, tx1, ty0, ty1);
  drawWeatherAndNight(tx0, tx1);
  drawFireflies(tx0, tx1);
  drawAmbientFx();
  drawForeground();
  drawSelection();
  if (typeof drawBrushPreview === 'function') drawBrushPreview();
}

function drawDecor(tx0, tx1) {
  const z = cam.z; if (z < 6) return;
  const se = season(), snow = winter();
  const cols = mixPal(['#5fc24a', '#3f9e3a', '#72cf55', '#4aa83f', '#8ad66a', '#368c34'], ['#9ab84a', '#7f9e3a', '#b8b25a', '#6f8f36', '#c9a95a', '#8aa548'], autK() * (1 - snowK() * 0.3)), snowA = snowK(), dry = grassDry(); if (dry > 0.02) for (let i = 0; i < cols.length; i++) cols[i] = mixHex(toHexCol(cols[i]), ['#b59a62', '#a2844e', '#c4ab72', '#96794a', '#cdb680', '#8c7146'][i % 6], dry * 0.9);
  const paths = cols.map(() => new Path2D()), lits = cols.map(() => new Path2D()), under = new Path2D(), extras = [], near = z >= 26, blades = [];
  ctx.lineCap = 'round';
  for (let x = tx0; x <= tx1; x++) {
    const s = landTop(x); if (getT(x, s) !== T.GRASS || getT(x, s - 1) !== T.AIR) continue;
    const nb = 2 + Math.floor(hash(x, 79, W.seed) * 3), sway = S.wind ? S.wind.dir * (0.25 + Math.sin(S.t * 4 + x * 0.5) * 0.12) : Math.sin(S.t * 1.5 + x * 0.7) * 0.08;
    for (let k = 0; k < nb; k++) {
      const hk = hash(x, k, 78), p = paths[Math.floor(hash(x, k + 9, 80) * cols.length)], bx = x + 0.1 + (k + hash(x, k, 81) * 0.8) / nb * 0.85;
      const h = (0.8 + hk * 3.6) * (1 - 0.5 * dry), lean = (hash(x, k, 82) - 0.5) * (0.9 + dry * 2.2), curl = hash(x, k, 83) < 0.25;
      const cxp = curl ? bx + lean * 0.3 + sway : bx + sway + lean * 0.3, cyp = curl ? s - h * 0.9 : s - h * 0.6, txp = curl ? bx + lean + sway * 2 : bx + sway * 2 + lean * 0.5, typ = curl ? s - h * 0.6 : s - h;
      if (near) blades.push([bx, s, cxp, cyp, txp, typ, Math.floor(hash(x, k + 9, 80) * cols.length), 0.1 + hash(x, k, 85) * 0.07]);
      else { const w = Math.max(0.7, z * (0.055 + hash(x, k, 85) * 0.05)), X0 = wsx(bx), Y0 = wsy(s) + z * 0.06, CX = wsx(cxp), CY = wsy(cyp), TX = wsx(txp), TY = wsy(typ), L = lits[Math.floor(hash(x, k + 9, 80) * cols.length)]; // a tapering leaf with a sunny side
        p.moveTo(X0 - w, Y0); p.quadraticCurveTo(CX - w * 0.8, CY, TX, TY); p.quadraticCurveTo(CX + w * 0.8, CY, X0 + w, Y0); L.moveTo(X0 - w, Y0); L.quadraticCurveTo(CX - w * 0.8, CY, TX, TY); L.quadraticCurveTo(CX - w * 0.05, CY, X0 - w * 0.1, Y0); }
      if (hk > 0.88 && z >= 10) extras.push(['seed', bx + sway * 2 + lean * 0.5, s - h]);
    }
    if (z >= 9) for (let k = 0; k < 4; k++) { const bx = x + (k + hash(x, k, 86)) / 4, h = (0.35 + hash(x, k, 87) * 0.95) * (1 - 0.4 * dry), le = (hash(x, k, 88) - 0.5) * 0.8 + sway, w = z * 0.075; under.moveTo(wsx(bx) - w, wsy(s) + z * 0.08); under.quadraticCurveTo(wsx(bx + le * 0.2) - w * 0.5, wsy(s - h * 0.6), wsx(bx + le), wsy(s - h)); under.quadraticCurveTo(wsx(bx + le * 0.2) + w * 0.6, wsy(s - h * 0.6), wsx(bx) + w, wsy(s) + z * 0.08); } // short, shaded grass between the blades
    const e = hash(x, 84, W.seed);
    if (z >= 10 && !snow) {
      if (e < 0.05) extras.push(['clover', x + 0.5, s]);
      else if (e < 0.08) extras.push(['moss', x + 0.5, s]);
      else if (e < 0.11) extras.push(['peb', x + 0.5, s]);
      else if (e < 0.13 && se < 2) extras.push(['dande', x + 0.5, s]);
      else if (e < 0.15) extras.push(['twig', x + 0.5, s]);
    }
    if (snowA > 0.02 && !snowDeep()) { ctx.fillStyle = `rgba(255,255,255,${(0.9 * snowA).toFixed(2)})`; ctx.fillRect(wsx(x), wsy(s) - z * 0.18, z + 0.5, z * 0.22); }
  }
  ctx.fillStyle = mixHex(toHexCol(cols[5]), '#123a1c', 0.42); ctx.fill(under);
  if (!near) for (let i = 0; i < cols.length; i++) { ctx.fillStyle = mixHex(toHexCol(cols[i]), '#1c4a1e', 0.2); ctx.fill(paths[i]); ctx.fillStyle = mixHex(toHexCol(cols[i]), '#f2ffb0', 0.24); ctx.fill(lits[i]); }
  // close up, each blade is a real leaf: wide at the base, tapering to a point, with a pale midrib and a darker edge
  for (const [bx, s, cx2, cy2, tx2, ty2, ci, wk] of blades) {
    const w = z * wk, X0 = wsx(bx), Y0 = wsy(s), CX = wsx(cx2), CY = wsy(cy2), TX = wsx(tx2), TY = wsy(ty2);
    ctx.fillStyle = cols[ci]; ctx.beginPath(); ctx.moveTo(X0 - w / 2, Y0); ctx.quadraticCurveTo(CX - w * 0.32, CY, TX, TY); ctx.quadraticCurveTo(CX + w * 0.32, CY, X0 + w / 2, Y0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(20,50,10,.35)'; ctx.lineWidth = Math.max(0.8, z * 0.008); ctx.stroke();
    ctx.strokeStyle = 'rgba(235,255,200,.38)'; ctx.lineWidth = Math.max(0.8, w * 0.14); ctx.beginPath(); ctx.moveTo(X0, Y0); ctx.quadraticCurveTo(CX, CY, TX + (X0 - TX) * 0.08, TY + (Y0 - TY) * 0.08); ctx.stroke();
  }
  for (const [k, x, y] of extras) {
    const X = wsx(x), Y = wsy(y);
    if (typeof drawLitter === 'function' && drawLitter(k, X, Y, z, x)) continue;
    if (k === 'seed') { ctx.fillStyle = '#c9b46a'; ctx.beginPath(); ctx.ellipse(X, Y - z * 0.15, z * 0.07, z * 0.2, 0.2, 0, 7); ctx.fill(); }
    else if (k === 'clover') { ctx.fillStyle = '#4fae46'; for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + (i - 1) * 1.1; ctx.beginPath(); ctx.arc(X + Math.cos(a) * z * 0.16, Y - z * 0.35 + Math.sin(a) * z * 0.16, z * 0.14, 0, 7); ctx.fill(); } ctx.strokeStyle = '#3f9e3a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X, Y - z * 0.35); ctx.stroke(); }
    else if (k === 'moss') { ctx.fillStyle = '#7fa83e'; ctx.beginPath(); ctx.ellipse(X, Y, z * 0.45, z * 0.16, 0, Math.PI, 0); ctx.fill(); }
    else if (k === 'peb') { ctx.fillStyle = '#9a948a'; ctx.beginPath(); ctx.ellipse(X, Y - z * 0.06, z * 0.16, z * 0.1, 0.2, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.beginPath(); ctx.ellipse(X - z * 0.04, Y - z * 0.1, z * 0.06, z * 0.03, 0, 0, 7); ctx.fill(); }
    else if (k === 'dande') { ctx.fillStyle = '#4f9d3c'; for (const s2 of [-1, 1]) { ctx.beginPath(); ctx.ellipse(X + s2 * z * 0.3, Y - z * 0.05, z * 0.35, z * 0.08, s2 * 0.25, 0, 7); ctx.fill(); } }
    else if (k === 'twig') { ctx.strokeStyle = '#7a5434'; ctx.lineWidth = Math.max(1, z * 0.06); ctx.beginPath(); ctx.moveTo(X - z * 0.5, Y - z * 0.04); ctx.lineTo(X + z * 0.45, Y - z * 0.1); ctx.moveTo(X, Y - z * 0.07); ctx.lineTo(X + z * 0.18, Y - z * 0.28); ctx.stroke(); }
  }
}

// which room tile the room plaques should show for: the tile under the mouse, or the last one tapped (for 4 seconds)
// food piles and trash heaps are made of hundreds of little pictures, so each one is painted once and reused until something
// is added or taken, the room changes shape, or the zoom settles at a new level
const pileC = new Map(); let pileG = 0;
function pileSig(L) { let h = L.keys.length; for (const k of L.keys) { const o = S.items.get(k); h = (h * 31 + (SOLID[getT(KX(k), KY(k))] ? 7 : 1)) | 0; if (o) for (const c in o) h = (h * 33 + c.charCodeAt(0) * 131 + o[c]) | 0; } return h; }
function pileSprite(L, z, paint) {
  const id = L.r + '|' + L.keys[0], b = L._bb, m = 2, w = (b[1] - b[0] + 1 + m * 2) * z, h = (b[3] - b[2] + 1 + m * 2) * z, D = DPR; if (w * h * D * D > 5e6) return paint(L, z);
  const now = performance.now(), sig = pileSig(L), bx = b[0] - m, by = b[2] - m; let c = pileC.get(id);
  const zooming = c && c.z !== z && now - (window.zoomT || 0) < 250;
  if (!c || c.S !== S || (!zooming && (c.sig !== sig || c.z !== z || c.D !== D || c.bx !== bx || c.by !== by || c.w !== w || c.h !== h))) {
    // while ants are busy filling it, repaint at most about 7 times a second
    if (!(c && c.S === S && c.z === z && c.D === D && c.bx === bx && c.by === by && c.w === w && c.h === h && now - c.t < 150)) {
      if (!c) { c = { cv: document.createElement('canvas') }; pileC.set(id, c); }
      const W2 = Math.ceil(w * D), H2 = Math.ceil(h * D); if (c.cv.width !== W2 || c.cv.height !== H2) { c.cv.width = W2; c.cv.height = H2; }
      const g = c.cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W2, H2); g.setTransform(D, 0, 0, D, 0, 0); g.imageSmoothingQuality = 'high'; g.textAlign = 'center';
      const main = ctx, x0 = cam.x, y0 = cam.y, cw = CW, ch = CHh, crest = S._crest; S._crest = new Map();
      try { ctx = g; CW = w; CHh = h; cam.x = bx + w / z / 2; cam.y = by + h / z / 2; paint(L, z); c.crest = [...S._crest]; } finally { ctx = main; CW = cw; CHh = ch; cam.x = x0; cam.y = y0; S._crest = crest; }
      Object.assign(c, { S, sig, z, D, bx, by, w, h, t: now }); } }
  c.used = now; for (const [k, v] of c.crest) { const p = S._crest.get(k); if (p === undefined || v < p) S._crest.set(k, v); }
  ctx.drawImage(c.cv, wsx(c.bx), wsy(c.by), c.w / c.z * z, c.h / c.z * z);
  if (now - pileG > 2000) { pileG = now; for (const [k, v] of pileC) if (now - v.used > 5000) pileC.delete(k); } // piles off screen for 5 seconds give their memory back
}
function roomInView(L, x0, x1, y0, y1) { let b = L._bb; if (!b || b[4] !== L.keys) { b = L._bb = [1e9, -1e9, 1e9, -1e9, L.keys]; for (const k of L.keys) { const x = KX(k), y = KY(k); if (x < b[0]) b[0] = x; if (x > b[1]) b[1] = x; if (y < b[2]) b[2] = y; if (y > b[3]) b[3] = y; } } return b[1] >= x0 - 3 && b[0] <= x1 + 3 && b[3] >= y0 - 4 && b[2] <= y1 + 4; }
let badgeTap = null;
addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' && typeof cv !== 'undefined' && e.target === cv) { const r = cv.getBoundingClientRect(); badgeTap = { x: Math.floor(cam.x + (e.clientX - r.left - CW / 2) / cam.z), y: Math.floor(cam.y + (e.clientY - r.top - CHh / 2) / cam.z), t: performance.now() }; } }, true);
function roomBadgeKey() {
  if (typeof hoverPt !== 'undefined' && hoverPt && typeof cv !== 'undefined') { const r = cv.getBoundingClientRect(); return K(Math.floor(cam.x + (hoverPt.x - r.left - CW / 2) / cam.z), Math.floor(cam.y + (hoverPt.y - r.top - CHh / 2) / cam.z)); }
  if (badgeTap && performance.now() - badgeTap.t < 4000) return K(badgeTap.x, badgeTap.y);
  return null;
}
function drawOverlays(tx0, tx1, ty0, ty1) {
  const z = cam.z;
  // pheromone trails
  if (showTrails) for (const [k, v] of S.pher) {
    const x = KX(k), y = KY(k); if (x < tx0 || x > tx1 || y < ty0 || y > ty1) continue;
    const rr = Math.min(5, z * 0.08 + v * z * 0.07), cx2 = wsx(x + 0.35 + hash(x, y, 31) * 0.3), cy2 = wsy(y + 0.55 + hash(x, y, 32) * 0.2);
    ctx.fillStyle = 'rgba(200,255,110,' + (v * 0.45).toFixed(2) + ')'; ctx.beginPath(); ctx.ellipse(cx2, cy2, rr * 1.4, rr * 0.7, hash(x, y, 33) * 3, 0, 7); ctx.fill();
    if (z >= 10) { ctx.fillStyle = 'rgba(240,255,200,' + (v * 0.4).toFixed(2) + ')'; ctx.beginPath(); ctx.ellipse(cx2 + rr * 0.5, cy2 - rr * 0.2, rr * 0.5, rr * 0.25, 0, 0, 7); ctx.fill(); }
  }
  // dig & fill marks
  ctx.lineWidth = Math.max(1, z * 0.08);
  for (const k of S.digs) { const x = KX(k), y = KY(k); if (x < tx0 || x > tx1 || y < ty0 || y > ty1) continue;
    const reach = !S.digOK || S.digOK.has(k);
    ctx.fillStyle = !reach ? 'rgba(255,80,80,.3)' : (S.busy.get(k) || 0) > S.t ? 'rgba(255,220,60,.45)' : 'rgba(255,230,120,.25)'; ctx.strokeStyle = reach ? 'rgba(255,236,140,.9)' : 'rgba(255,110,110,.95)';
    if (!reach) ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.roundRect(wsx(x) + 1.5, wsy(y) + 1.5, z - 3, z - 3, z * 0.3); ctx.fill(); ctx.stroke(); ctx.setLineDash([]); }
  for (const k of S.fills) { const x = KX(k), y = KY(k); if (x < tx0 || x > tx1 || y < ty0 || y > ty1) continue;
    const lost = typeof FP !== 'undefined' && FP && FP.S === S && FP.lost.has(k); ctx.strokeStyle = lost ? 'rgba(255,110,110,.95)' : 'rgba(120,220,255,.95)'; if ((S.busy.get(k) || 0) > S.t) { ctx.fillStyle = 'rgba(120,220,255,.28)'; ctx.fillRect(wsx(x) + 1.5, wsy(y) + 1.5, z - 3, z - 3); } ctx.setLineDash([3, 3]); ctx.strokeRect(wsx(x) + 1.5, wsy(y) + 1.5, z - 3, z - 3); ctx.setLineDash([]); }
  // planned rooms in solid ground
  for (const [k, r] of S.rooms) { const x = KX(k), y = KY(k); if (x < tx0 || x > tx1 || y < ty0 || y > ty1) continue;
    if (SOLID[getT(x, y)]) { ctx.fillStyle = ROOMS[r].col + '55'; ctx.beginPath(); ctx.roundRect(wsx(x) + 1, wsy(y) + 1, z - 2, z - 2, z * 0.3); ctx.fill(); } }
  // items
  if (z >= 7) for (const [k, o] of S.items) {
    const x = KX(k), y = KY(k); if (x < tx0 || x > tx1 || y < ty0 || y > ty1 || !seen(x, y)) continue;
    if (o.s && S.rooms.get(k) === 'honey') { drawRepletes(x, y, o.s, z); continue; }
    if (S.rooms.get(k) === 'midden' || ((PILE_ROOMS[S.rooms.get(k)] || GARDEN_ROOMS[S.rooms.get(k)]) && roomOf(k))) continue; // drawn as one heap per room, below
    let i = 0;
    for (const c in o) for (let n = 0; n < o[c] && i < 8; n++, i++) {
      const ix = x + 0.2 + (i % 4) * 0.2, iy = y + 0.78 - Math.floor(i / 4) * 0.22;
      drawItem(c, wsx(ix), wsy(iy), z * 0.13);
    }
  }
  S._crest = new Map(); // the top of each food heap, so barn aphids can sit on their sugar
  if (z >= 5 && S.roomLabels) for (const L of S.roomLabels) if (L.keys && L.x > tx0 - 40 && L.x < tx1 + 40 && roomInView(L, tx0, tx1, ty0, ty1)) { if (typeof drawRoomFurnish === 'function') drawRoomFurnish(L, z); if (L.r === 'midden') pileSprite(L, z, drawMiddenRoom); else if (PILE_ROOMS[L.r]) pileSprite(L, z, drawStoreRoom); else if (GARDEN_ROOMS[L.r]) drawGardenRoom(L, z); }
  // room labels
  if (z >= 12 && S.roomLabels) {
    ctx.font = '600 ' + Math.round(clamp(z * 0.55, 10, 15)) + 'px Gluten, Nunito, sans-serif'; ctx.textAlign = 'center';
    const fs = Math.round(clamp(z * 0.55, 10, 15));
    const hk = roomBadgeKey(), allOn = typeof tool !== 'undefined' && tool === 'room';
    for (const L of S.roomLabels) { if (L.x < tx0 || L.x > tx1 || L.y < ty0 || L.y > ty1) continue;
      // the plaque only pops up while the room is hovered (or just tapped on a touch screen, or while placing rooms)
      const want = allOn || (hk !== null && L.keys && L.keys.includes(hk)) ? 1 : 0; L._ba = (L._ba || 0) + (want - (L._ba || 0)) * (want ? 0.35 : 0.2); if (L._ba < 0.03) { L._ba = 0; continue; }
      ctx.save(); ctx.globalAlpha = Math.min(1, L._ba); try {
      const R = ROOMS[L.r], cx = wsx(L.x + 0.5), y = wsy(L.y) - (1 - Math.min(1, L._ba)) * 6, cap = R.cap && L.keys, bw = clamp(z * 2.4, 34, 70), big = z >= 18;
      // a little carved wooden plaque behind the name (and the fill bar)
      const m = ctx.measureText(R.name), tw = m.width, asc = m.actualBoundingBoxAscent || fs * 0.72, desc = m.actualBoundingBoxDescent || fs * 0.2, pv = fs * 0.3, w = Math.max(tw, cap ? bw : 0) + fs * 1.3, top = y - asc - pv, bot = cap ? y + (big ? 19 : 9) + 2 : y + desc + pv, h = bot - top, x0 = cx - w / 2; // padded evenly around the letters themselves
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.roundRect(x0 + 1.5, top + 2, w, h, 5); ctx.fill();
      const wg = ctx.createLinearGradient(0, top, 0, bot); wg.addColorStop(0, '#6e4a2a'); wg.addColorStop(0.5, '#4e321c'); wg.addColorStop(1, '#3a2412');
      ctx.fillStyle = wg; ctx.beginPath(); ctx.roundRect(x0, top, w, h, 5); ctx.fill();
      ctx.save(); ctx.clip(); ctx.strokeStyle = 'rgba(20,10,4,.35)'; ctx.lineWidth = 1; for (let i = 1; i < 4; i++) { const gy = top + h * i / 4 + Math.sin(L.x + i) * 1.5; ctx.beginPath(); ctx.moveTo(x0, gy); ctx.bezierCurveTo(x0 + w * 0.3, gy - 1.5, x0 + w * 0.7, gy + 1.5, x0 + w, gy); ctx.stroke(); } // wood grain
        ctx.fillStyle = 'rgba(255,230,190,.14)'; ctx.fillRect(x0, top, w, Math.max(1.5, h * 0.18)); ctx.restore(); // lit top edge
      ctx.strokeStyle = '#1e1208'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.roundRect(x0, top, w, h, 5); ctx.stroke();
      ctx.strokeStyle = R.col; ctx.globalAlpha = 0.6; ctx.lineWidth = 1; ctx.beginPath(); ctx.roundRect(x0 + 2.5, top + 2.5, w - 5, h - 5, 3); ctx.stroke(); ctx.globalAlpha = 1; // inlay in the room's color
      for (const nx of [x0 + 5, x0 + w - 5]) { ctx.fillStyle = '#c8a060'; ctx.beginPath(); ctx.arc(nx, top + h / 2, 1.6, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.arc(nx - 0.5, top + h / 2 - 0.5, 0.6, 0, TAU); ctx.fill(); } // brass pins
      ctx.restore();
      ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillText(R.name, cx + 1, y + 1);
      ctx.fillStyle = mixHex(R.col, '#fff6e6', 0.35); ctx.fillText(R.name, cx, y);
      if (cap) { const f = roomFill(L), bx = cx - bw / 2, by = y + 4, col = f.p >= 0.9 ? '#ff5b5b' : f.p >= 0.7 ? '#ffb547' : L.r === 'midden' ? '#b8a27a' : '#7fd36a';
        ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.beginPath(); ctx.roundRect(bx - 1, by - 1, bw + 2, 6, 3); ctx.fill(); ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(bx, by, Math.max(2, bw * f.p), 4, 2); ctx.fill();
        if (big) { ctx.font = '700 10px Nunito, sans-serif'; ctx.fillStyle = 'rgba(255,240,215,.9)'; ctx.fillText(Math.round(f.p * 100) + '% full', cx, by + 14); ctx.font = '600 ' + fs + 'px Gluten, Nunito, sans-serif'; } } } finally { ctx.restore(); } }
  }
  sqInit(); const onC = {};
  S.squads.forEach((sq, i) => { const f = sq.flag; if (!f) return; RFC = SQUADS[i];
    const fc = f.on !== undefined ? S.ents.find(e => e.id === f.on && !e.dead) : null;
    if (fc) { const k = onC[fc.id] = (onC[fc.id] || 0) + 1, cx = fc._sx ?? wsx(fc.px + 0.5), cy = fc._sy ?? wsy(fc.py + 0.5), rr = (fc._sr || z * (0.6 + csz(fc) * 0.4)) * 1.15; if (k === 1) drawTargetMark(cx, cy, rr, z); drawRallyFlag(cx + (k - 1) * z * 0.9, cy - rr * 0.55, Math.max(6, z * 0.8), true); }
    else { const same = S.squads.slice(0, i).filter(o => o.flag && o.flag.on === undefined && o.flag.x === f.x && o.flag.y === f.y).length; drawRallyFlag(wsx(f.x + 0.5) + same * z * 0.9, wsy(f.y + 1), z, same > 0); } });
  RFC = SQUADS[0];
}
// the rally flag: a twig pole with the colony banner and a red war streamer, planted in a little mound,
// with a ring on the ground and marching chevrons drawing soldiers in
let RFC = { c: '#e8453a', rgb: '232,69,58' }; // the squad color for the flag being drawn
function drawRallyFlag(x, y, z, small) {
  const t = S.t, H = z * (small ? 2.1 : 3.4), lean = Math.sin(t * 0.8) * 0.03 + 0.05;
  ctx.save();
  if (!small) { // the gathering ring and chevrons
    const pu = 0.5 + 0.5 * Math.sin(t * 3), rx = z * 2.6, ry = z * 0.55;
    ctx.strokeStyle = `rgba(${RFC.rgb},${(0.35 + pu * 0.3).toFixed(2)})`; ctx.lineWidth = Math.max(1.5, z * 0.07); ctx.setLineDash([z * 0.4, z * 0.25]); ctx.lineDashOffset = -t * z * 0.8; ctx.beginPath(); ctx.ellipse(x, y - z * 0.1, rx, ry, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]); ctx.lineDashOffset = 0;
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const u = ((t * 0.9 + i * 0.5) % 1), cxp = x + s * (rx + z * 1.4) * (1 - u) + s * z * 0.4, a = Math.min(1, u * 3) * (1 - u); ctx.strokeStyle = `rgba(${RFC.rgb},${(a * 0.9).toFixed(2)})`; ctx.lineWidth = Math.max(1.5, z * 0.09); ctx.beginPath(); ctx.moveTo(cxp + s * z * 0.25, y - z * 0.45); ctx.lineTo(cxp - s * z * 0.05, y - z * 0.1); ctx.lineTo(cxp + s * z * 0.25, y + z * 0.25); ctx.stroke(); }
    // the mound it is planted in
    const mg = ctx.createRadialGradient(x - z * 0.2, y - z * 0.3, 1, x, y, z * 0.9); mg.addColorStop(0, '#b07a48'); mg.addColorStop(1, '#5a3a20'); ctx.fillStyle = mg; ctx.beginPath(); ctx.ellipse(x, y, z * 0.8, z * 0.38, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#9e9890'; for (const [ox, oy, r] of [[-0.45, -0.08, 0.13], [0.5, -0.06, 0.1], [0.15, -0.25, 0.08]]) { ctx.beginPath(); ctx.ellipse(x + ox * z, y + oy * z, r * z, r * z * 0.7, 0, 0, TAU); ctx.fill(); }
  }
  ctx.translate(x, y); ctx.rotate(lean);
  // twig pole with bark, a knot and a grass tie
  const pw = Math.max(1.5, z * 0.11), pg = ctx.createLinearGradient(-pw, 0, pw, 0); pg.addColorStop(0, '#3e2614'); pg.addColorStop(0.5, '#8a5a32'); pg.addColorStop(1, '#3e2614');
  ctx.fillStyle = pg; ctx.beginPath(); ctx.moveTo(-pw, 0); ctx.lineTo(-pw * 0.7, -H); ctx.lineTo(pw * 0.7, -H); ctx.lineTo(pw, 0); ctx.fill();
  ctx.fillStyle = '#2e1a0c'; ctx.beginPath(); ctx.ellipse(0, -H * 0.38, pw * 0.5, pw * 0.8, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#7cb342'; ctx.lineWidth = Math.max(1, z * 0.05); ctx.beginPath(); ctx.moveTo(-pw, -H * 0.8); ctx.lineTo(pw, -H * 0.76); ctx.moveTo(-pw, -H * 0.76); ctx.lineTo(pw, -H * 0.72); ctx.stroke();
  // a thorn finial on top
  ctx.fillStyle = '#d9b46a'; ctx.strokeStyle = '#5a3a10'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-pw * 1.1, -H); ctx.lineTo(0, -H - z * 0.38); ctx.lineTo(pw * 1.1, -H); ctx.closePath(); ctx.fill(); ctx.stroke();
  // the colony banner, waving
  const bw = z * (small ? 1.0 : 1.6), bh = z * (small ? 0.75 : 1.15);
  if (typeof drawBanner === 'function') drawBanner(ctx, pw * 0.7, -H + z * 0.05, bw, bh, S.cfg && S.cfg.banner, t * 4);
  // a red war streamer below it
  const sy = -H + z * 0.05 + bh + z * 0.08, sl = z * (small ? 1.1 : 1.5);
  ctx.fillStyle = RFC.c; ctx.beginPath(); ctx.moveTo(pw * 0.7, sy); for (let i = 0; i <= 8; i++) { const u = i / 8; ctx.lineTo(pw * 0.7 + u * sl, sy + Math.sin(t * 7 - u * 5) * z * 0.1 * u); } ctx.lineTo(pw * 0.7 + sl * 0.85, sy + z * 0.16); for (let i = 8; i >= 0; i--) { const u = i / 8; ctx.lineTo(pw * 0.7 + u * sl, sy + z * 0.22 + Math.sin(t * 7 - u * 5) * z * 0.1 * u); } ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(pw * 0.7, sy + z * 0.02, sl * 0.6, Math.max(1, z * 0.03));
  ctx.restore();
}
// a rotating target reticle around a flagged enemy
function drawTargetMark(cx, cy, rr, z) {
  const t = S.t, pu = 0.5 + 0.5 * Math.sin(t * 5);
  ctx.save(); ctx.translate(cx, cy);
  const gl = ctx.createRadialGradient(0, 0, rr * 0.5, 0, 0, rr * 1.4); gl.addColorStop(0, `rgba(${RFC.rgb},0)`); gl.addColorStop(0.7, `rgba(${RFC.rgb},${(0.12 + pu * 0.12).toFixed(2)})`); gl.addColorStop(1, `rgba(${RFC.rgb},0)`); ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(0, 0, rr * 1.4, 0, TAU); ctx.fill();
  ctx.rotate(t * 0.9); ctx.strokeStyle = `rgba(${RFC.rgb},${(0.75 + pu * 0.25).toFixed(2)})`; ctx.lineWidth = Math.max(2, z * 0.09);
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(0, 0, rr, i * Math.PI / 2 + 0.25, i * Math.PI / 2 + Math.PI / 2 - 0.25); ctx.stroke(); }
  ctx.fillStyle = RFC.c; for (let i = 0; i < 4; i++) { ctx.save(); ctx.rotate(i * Math.PI / 2 + Math.PI / 4); ctx.beginPath(); ctx.moveTo(rr + z * 0.35, 0); ctx.lineTo(rr + z * 0.05, -z * 0.16); ctx.lineTo(rr + z * 0.05, z * 0.16); ctx.fill(); ctx.restore(); }
  ctx.restore();
}
function drawItem(c, x, y, r) {
  const E = (cx, cy, rx, ry, col, rot = 0) => { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(cx, cy, Math.max(0.5, rx), Math.max(0.5, ry), rot, 0, 7); ctx.fill(); };
  if (c === 's') { // a honeydew droplet: amber, see-through at the edge, bright highlight
    const gr = ctx.createRadialGradient(x - r * 0.35, y - r * 0.45, r * 0.1, x, y, r * 1.1); gr.addColorStop(0, '#fff2b0'); gr.addColorStop(0.45, '#ffc43a'); gr.addColorStop(1, '#d27a0e');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(x, y - r * 1.25); ctx.bezierCurveTo(x + r * 0.55, y - r * 0.55, x + r * 1.05, y + r * 0.1, x, y + r * 0.95); ctx.bezierCurveTo(x - r * 1.05, y + r * 0.1, x - r * 0.55, y - r * 0.55, x, y - r * 1.25); ctx.fill();
    E(x - r * 0.3, y - r * 0.35, r * 0.22, r * 0.12, 'rgba(255,255,255,.85)', -0.6);
  } else if (c === 'p') { // a chunk of insect: a shell plate with soft pink inside and a leg bit
    ctx.fillStyle = '#d24f6e'; ctx.beginPath(); ctx.moveTo(x - r * 1.1, y + r * 0.3); ctx.lineTo(x - r * 0.6, y - r * 0.7); ctx.lineTo(x + r * 0.5, y - r * 0.85); ctx.lineTo(x + r * 1.15, y - r * 0.1); ctx.lineTo(x + r * 0.7, y + r * 0.7); ctx.lineTo(x - r * 0.4, y + r * 0.8); ctx.fill();
    E(x - r * 0.1, y + r * 0.05, r * 0.55, r * 0.4, '#ff8fa8'); E(x - r * 0.3, y - r * 0.25, r * 0.25, r * 0.12, 'rgba(255,255,255,.5)', -0.3);
    ctx.strokeStyle = '#5a2a1e'; ctx.lineWidth = Math.max(1, r * 0.25); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x + r * 0.8, y - r * 0.5); ctx.lineTo(x + r * 1.4, y - r * 1.1); ctx.stroke();
  } else if (c === 'e') { // a seed: plump, with a ridge and a pale tip
    const gr = ctx.createLinearGradient(x, y - r * 0.7, x, y + r * 0.7); gr.addColorStop(0, '#f2d8a6'); gr.addColorStop(1, '#b8915a');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(x, y, r * 1.25, r * 0.7, 0.5, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(120,80,40,.6)'; ctx.lineWidth = Math.max(0.7, r * 0.12); ctx.beginPath(); ctx.moveTo(x - r * 0.9, y - r * 0.45); ctx.quadraticCurveTo(x, y + r * 0.1, x + r * 0.9, y + r * 0.45); ctx.stroke();
    E(x + r * 0.95, y + r * 0.5, r * 0.22, r * 0.16, '#fff4dc', 0.5);
  } else if (c === 'l') { // a cut leaf piece: jagged edge where the jaws sliced, with a vein
    ctx.save(); ctx.translate(x, y); ctx.rotate(-0.5);
    const gr = ctx.createLinearGradient(0, -r, 0, r); gr.addColorStop(0, '#7ad35a'); gr.addColorStop(1, '#3a9a32'); ctx.fillStyle = gr;
    ctx.beginPath(); ctx.moveTo(-r * 1.4, 0); ctx.quadraticCurveTo(-r * 0.5, -r * 0.95, r * 0.6, -r * 0.8);
    for (let i = 0; i < 4; i++) ctx.lineTo(r * (1.3 - i * 0.05), -r * 0.6 + i * r * 0.4 + (i % 2 ? r * 0.15 : 0)); // the chewed edge
    ctx.quadraticCurveTo(-r * 0.5, r * 0.9, -r * 1.4, 0); ctx.fill();
    ctx.strokeStyle = 'rgba(220,255,190,.7)'; ctx.lineWidth = Math.max(0.6, r * 0.1); ctx.beginPath(); ctx.moveTo(-r * 1.3, 0); ctx.lineTo(r * 1.1, 0); ctx.stroke(); ctx.restore();
  } else if (c === 'f') { // a tuft of fungus: soft white threads with little round tips
    E(x, y + r * 0.2, r * 1.1, r * 0.6, '#ece6d2');
    for (let i = 0; i < 7; i++) { const a = Math.PI * (1.1 + i * 0.13); E(x + Math.cos(a) * r * 0.85, y + r * 0.1 + Math.sin(a) * r * 0.7, r * 0.22, r * 0.22, i % 2 ? '#fbf8ee' : '#e4dcc4'); }
  } else if (c === 'c') { // a dead nestmate, legs folded
    ctx.strokeStyle = '#1e1714'; ctx.lineWidth = Math.max(0.7, r * 0.15); for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(x + i * r * 0.4, y); ctx.lineTo(x + i * r * 0.55, y - r * 0.6); ctx.stroke(); }
    E(x - r * 0.6, y, r * 0.55, r * 0.4, '#3a2f2a'); E(x + r * 0.2, y, r * 0.35, r * 0.25, '#3a2f2a'); E(x + r * 0.75, y, r * 0.32, r * 0.28, '#2c231f');
  } else if (c === 'w') { // trash: husks and crumbs
    ctx.fillStyle = '#6b5e4b'; ctx.beginPath(); ctx.moveTo(x - r, y + r * 0.4); ctx.lineTo(x - r * 0.3, y - r * 0.6); ctx.lineTo(x + r * 0.8, y - r * 0.2); ctx.lineTo(x + r * 0.5, y + r * 0.6); ctx.fill();
    E(x + r * 0.7, y + r * 0.4, r * 0.3, r * 0.25, '#8a7a62'); E(x - r * 0.5, y - r * 0.1, r * 0.25, r * 0.15, 'rgba(255,255,255,.25)');
  } else if (c === 'd') { // a pellet of soil: lumpy, grainy, lit from above
    soilClump(x, y, r * 1.05, 7);
  } else { E(x, y, r, r, ICOL[c] || '#999'); }
}
// a lumpy soil pellet with grains and a lit top, used for carried soil and flying crumbs
function soilClump(x, y, r, seed, col) {
  const n = 7, pts = [];
  for (let i = 0; i < n; i++) { const a = i / n * TAU, rr = r * (0.75 + hash(seed, i, 41) * 0.45); pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.85]); }
  ctx.fillStyle = col || '#7d5230'; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i <= n; i++) { const p = pts[i % n], q = pts[(i - 1) % n]; ctx.quadraticCurveTo(q[0], q[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); } ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,225,180,.28)'; ctx.beginPath(); ctx.ellipse(x - r * 0.2, y - r * 0.35, r * 0.55, r * 0.28, -0.3, 0, 7); ctx.fill();
  if (r > 2.5) { ctx.fillStyle = 'rgba(40,22,10,.45)'; for (let i = 0; i < 4; i++) { ctx.fillRect(x + (hash(seed, i, 42) - 0.5) * r * 1.2, y + (hash(seed, i, 43) - 0.3) * r * 0.9, Math.max(1, r * 0.14), Math.max(1, r * 0.14)); } }
}

function antColor(a) {
  if (a.enemy) return '#c0281c';
  const tint = TINTS.find(t => t.id === S.cfg.tint);
  return tint && tint.c ? tint.c : S.sp.body;
}
// ants are drawn once per caste, color, size and walking pose, then stamped: hundreds of ants stay fast
const antSpr = new Map();
// big ant sizes snap to a few steps, so zooming doesn't redraw every ant every frame
function antSprite(a, L, col, frame) {
  const lk = lookOf(a.caste), Lq = L < 24 ? Math.max(4, Math.round(L / 2) * 2) : Math.round(Math.pow(2, Math.round(Math.log2(L) * 5) / 5)), key = a.caste + (a.wings ? 'w' : '') + '|' + col + '|' + Lq + '|' + frame + (lk ? '|' + lk.p + lk.a : '') + (typeof gearKind === 'function' && ideaOn('jobgear', false) ? '|g' + (gearKind(a) || '') : '');
  let s = antSpr.get(key); if (s) return s;
  if (antSpr.size > 900) antSpr.clear();
  const W = 1.45, H = 0.9, ox = 0.74, oy = 0.52, d = DPR;
  const cv = document.createElement('canvas'); cv.width = Math.ceil(Lq * W * d); cv.height = Math.ceil(Lq * H * d);
  const g = cv.getContext('2d'); g.scale(d, d); g.translate(Lq * ox, Lq * oy);
  if (frame >= 0) g._antFr = frame / 12; antBody(g, a, Lq, col, frame < 0 ? 0 : Math.sin(frame / 12 * Math.PI * 2)); // 12 steps make one full walk
  s = { cv, Lq, W, H, ox, oy }; antSpr.set(key, s); return s;
}
// one ant drawn into context g, facing +x, centered on the thorax. Real anatomy: elbowed antennae with a club,
// jointed legs with feet, a humped thorax, one or two waist nodes (by species), gaster plates and fine hairs.
function antBody(g, a, L, col, ph) {
  const q = a.caste === 'queen', sold = a.caste === 'soldier', chew = a.caste === 'chewer', det = L >= 11, fine = L >= 18, ultra = L >= 40;
  const sp = S && S.sp ? S.sp.id : 'garden', twoNodes = !a.enemy && sp !== 'garden' || (a.enemy && false);
  const dark = shadeCol(col, 0.55), mid = shadeCol(col, 0.8), lite = shadeCol(col, 1.55), lw = k => Math.max(1, L * k);
  const shadeFill = (x, y, rx, ry) => { if (!det) return col; const gr = g.createRadialGradient(x - rx * 0.35, y - ry * 0.45, Math.max(0.5, rx * 0.1), x, y, Math.max(rx, ry) * 1.15); gr.addColorStop(0, lite); gr.addColorStop(0.45, col); gr.addColorStop(1, dark); return gr; };
  g.lineCap = 'round'; g.lineJoin = 'round';
  // ---- legs: coxa, femur, tibia, tarsus; far side darker and behind
  const legs = far => {
    for (let i = -1; i <= 1; i++) {
      const sw = (i % 2 ? ph : -ph) * (far ? -1 : 1) * L * 0.09, hx = -i * L * 0.065 + (far ? L * 0.015 : 0), hy = L * 0.035;
      const kx = hx + (i === 1 ? -1 : i === -1 ? 1 : 0.2) * L * 0.12 + sw * 0.5, ky = -L * (q ? 0.07 : 0.06);
      const fx = hx + (i === 1 ? -1 : i === -1 ? 1 : 0.15) * L * 0.21 + sw, fy = L * 0.255 - Math.max(0, sw) * 0.25;
      const tx = fx + (i === 1 ? -1 : 1) * L * 0.07, ty = L * 0.27;
      g.strokeStyle = far ? dark : mid;
      g.lineWidth = lw(far ? 0.05 : 0.06); g.beginPath(); g.moveTo(hx, hy); g.lineTo(kx, ky); g.stroke();            // femur
      g.lineWidth = lw(far ? 0.035 : 0.042); g.beginPath(); g.moveTo(kx, ky); g.lineTo(fx, fy); g.stroke();           // tibia
      g.lineWidth = lw(0.025); g.beginPath(); g.moveTo(fx, fy); g.lineTo(tx, ty); g.stroke();                          // tarsus (foot)
      if (ultra) { const dx = tx - fx, dir = Math.sign(dx) || 1; g.lineWidth = Math.max(1, L * 0.008); for (let s = 1; s <= 4; s++) { const u = s / 5, px = fx + dx * u, py = fy + (ty - fy) * u; g.beginPath(); g.arc(px, py, L * 0.008, 0, 7); g.stroke(); } // tarsal segments
        g.beginPath(); g.moveTo(tx, ty); g.lineTo(tx + dir * L * 0.018, ty + L * 0.014); g.moveTo(tx, ty); g.lineTo(tx + dir * L * 0.008, ty + L * 0.02); g.stroke(); // the two little claws
        g.strokeStyle = far ? 'rgba(0,0,0,.35)' : 'rgba(0,0,0,.45)'; for (let s = 1; s <= 3; s++) { const u = s / 4, px = kx + (fx - kx) * u, py = ky + (fy - ky) * u; g.beginPath(); g.moveTo(px, py); g.lineTo(px + dir * L * 0.012, py - L * 0.01); g.stroke(); } } // tibial spines
      if (det) { g.fillStyle = far ? shadeCol(col, 0.4) : dark; g.beginPath(); g.arc(kx, ky, L * 0.028, 0, 7); g.fill(); }  // knee joint
      if (fine) { g.strokeStyle = far ? 'rgba(255,255,255,.1)' : 'rgba(255,255,255,.24)'; g.lineWidth = Math.max(1, L * 0.012); g.beginPath(); g.moveTo(hx + (kx - hx) * 0.2, hy + (ky - hy) * 0.2 - 1); g.lineTo(kx, ky - 1); g.moveTo(kx + (fx - kx) * 0.1, ky + (fy - ky) * 0.1 - 0.6); g.lineTo(kx + (fx - kx) * 0.7, ky + (fy - ky) * 0.7 - 0.6); g.stroke(); } // shine along femur and tibia
      if (det && !far) { g.fillStyle = mid; g.beginPath(); g.ellipse(hx, hy - L * 0.005, L * 0.03, L * 0.022, 0.4, 0, 7); g.fill(); } // hip (coxa)
    }
  };
  legs(1);
  // ---- wings (young queens and males): veined, glassy
  if (a.wings) {
    for (const [ox, oy, rx, ry, rot, al] of [[-0.3, -0.25, 0.44, 0.13, -0.3, 0.5], [-0.22, -0.2, 0.32, 0.1, -0.15, 0.4]]) {
      g.fillStyle = `rgba(225,240,255,${al})`; g.beginPath(); g.ellipse(L * ox, L * oy, L * rx, L * ry, rot, 0, 7); g.fill();
      if (det) { g.strokeStyle = 'rgba(120,110,90,.45)'; g.lineWidth = 1; g.beginPath(); g.moveTo(L * (ox + rx * 0.85), L * (oy + 0.1)); g.lineTo(L * (ox - rx * 0.8), L * (oy - 0.05)); g.moveTo(L * (ox + 0.05), L * (oy + 0.02)); g.lineTo(L * (ox - 0.1), L * (oy - ry * 0.8)); g.stroke(); }
    }
  }
  // ---- gaster (abdomen): plates with pale joints; a queen's is swollen with eggs
  const gx = q ? -0.34 : -0.3, grx = q ? 0.3 : 0.2, gry = q ? 0.23 : 0.16, abd = grx;
  g.fillStyle = shadeFill(L * gx, 0, L * grx, L * gry); g.beginPath(); g.ellipse(L * gx, -L * 0.01, L * grx, L * gry, q ? 0.05 : 0.12, 0, 7); g.fill(); if (det) { g.strokeStyle = shadeCol(col, 0.32); g.lineWidth = lw(0.012); g.stroke(); } // outline
  if (det) {
    const bands = q ? 5 : 4;
    for (let k = 1; k < bands; k++) { const bx = L * (gx + grx * (0.75 - k * (1.5 / bands)));
      if (q) { g.strokeStyle = 'rgba(255,236,200,.55)'; g.lineWidth = lw(0.022); } // a queen's stretched pale membranes between the plates
      else { g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = lw(0.014); }
      g.beginPath(); g.ellipse(bx + L * grx * 0.5, -L * 0.01, L * grx * 0.5, L * gry * 0.93, 0, Math.PI * 0.62, Math.PI * 1.38); g.stroke(); }
    g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(L * (gx - grx * 0.95), L * 0.01, L * 0.02, 0, 7); g.fill(); // tip
    if (fine) { g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 1; for (let k = 0; k < 9; k++) { const an = Math.PI * (0.6 + k * 0.1), hx = L * gx + Math.cos(an) * L * grx, hy = -L * 0.01 + Math.sin(an) * L * gry; g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx + Math.cos(an) * L * 0.035, hy + Math.sin(an) * L * 0.035); g.stroke(); } } // fine hairs
  }
  // ---- waist: one scale-like node (garden ants) or two nodes (fire, harvester, leafcutter)
  g.fillStyle = shadeFill(-L * 0.14, -L * 0.03, L * 0.05, L * 0.05);
  if (twoNodes && det) { g.beginPath(); g.arc(-L * 0.12, -L * 0.025, L * 0.035, 0, 7); g.fill(); g.beginPath(); g.arc(-L * (q ? 0.17 : 0.165), -L * 0.03, L * 0.042, 0, 7); g.fill(); }
  else { g.beginPath(); g.ellipse(-L * 0.135, -L * 0.035, L * 0.032, L * 0.058, -0.15, 0, 7); g.fill(); }
  // ---- thorax: humped profile; the queen's is deep with flight muscles and wing scars
  const th = q ? 1.35 : 1;
  g.fillStyle = shadeFill(0, -L * 0.03, L * 0.14, L * 0.08 * th);
  g.beginPath(); g.moveTo(-L * 0.11, L * 0.035);
  g.bezierCurveTo(-L * 0.13, -L * 0.04 * th, -L * 0.07, -L * 0.035 * th, -L * 0.03, -L * 0.06 * th);
  g.bezierCurveTo(L * 0.0, -L * 0.1 * th, L * 0.09, -L * 0.1 * th, L * 0.13, -L * 0.045);
  g.bezierCurveTo(L * 0.15, L * 0.0, L * 0.12, L * 0.05, L * 0.06, L * 0.055);
  g.closePath(); g.fill(); if (det) { g.strokeStyle = shadeCol(col, 0.32); g.lineWidth = lw(0.012); g.stroke(); }
  if (det) { g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = lw(0.012); g.beginPath(); g.moveTo(L * 0.03, -L * 0.085 * th); g.lineTo(L * 0.035, L * 0.04); g.stroke(); } // the suture between plates
  if (q && det) { g.fillStyle = 'rgba(255,240,210,.55)'; for (const wx of [-0.01, 0.04]) { g.beginPath(); g.ellipse(L * wx, -L * 0.115, L * 0.025, L * 0.012, -0.4, 0, 7); g.fill(); } } // wing scars from her mating flight
  if (sp === 'leaf' && det && !a.enemy) { g.strokeStyle = col; g.lineWidth = lw(0.022); g.beginPath(); g.moveTo(L * 0.08, -L * 0.08); g.lineTo(L * 0.1, -L * 0.15); g.moveTo(-L * 0.06, -L * 0.05); g.lineTo(-L * 0.09, -L * 0.12); g.stroke(); } // leafcutter spines
  legs(0);
  // ---- head: big and square on soldiers, with eye, toothed jaws and elbowed antennae
  const hs = sold ? 0.15 : chew ? 0.17 : q ? 0.115 : 0.1, hx = L * (0.215 + (hs - 0.1) * 0.6), hy = -L * 0.015;
  g.fillStyle = shadeFill(hx, hy, L * hs, L * hs * 0.88);
  g.beginPath();
  if (sold || chew) { const w = L * hs, h = L * hs * 0.85; g.moveTo(hx - w, hy); g.bezierCurveTo(hx - w, hy - h * 1.15, hx + w * 0.9, hy - h * 1.2, hx + w, hy - h * 0.1); g.bezierCurveTo(hx + w * 1.05, hy + h * 0.9, hx - w * 0.6, hy + h * 1.1, hx - w, hy); }
  else g.ellipse(hx, hy, L * hs, L * hs * 0.85, -0.1, 0, 7);
  g.fill(); if (det) { g.strokeStyle = shadeCol(col, 0.32); g.lineWidth = lw(0.012); g.stroke(); }
  // mandibles
  const mx = hx + L * hs * 0.82, my = hy + L * hs * 0.35, ml = L * (sold ? 0.13 : chew ? 0.12 : 0.075);
  g.fillStyle = chew ? '#c9c2b8' : dark; g.strokeStyle = chew ? '#c9c2b8' : dark;
  g.beginPath(); g.moveTo(mx, my - L * 0.02); g.quadraticCurveTo(mx + ml, my - L * 0.01, mx + ml * 0.95, my + ml * 0.55); g.lineTo(mx + ml * 0.6, my + ml * 0.25); g.quadraticCurveTo(mx + ml * 0.3, my + L * 0.02, mx, my + L * 0.02); g.fill(); if (det) { g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = lw(0.008); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.moveTo(mx + ml * 0.2, my - L * 0.012); g.quadraticCurveTo(mx + ml * 0.75, my - L * 0.005, mx + ml * 0.85, my + ml * 0.35); g.stroke(); }
  if (det) { g.lineWidth = 1; g.strokeStyle = 'rgba(0,0,0,.4)'; for (let k = 1; k <= 3; k++) { const tx = mx + ml * (0.3 + k * 0.17), ty = my + ml * (k * 0.12); g.beginPath(); g.moveTo(tx, ty); g.lineTo(tx - L * 0.012, ty + L * 0.018); g.stroke(); } }
  // eye: dark, faceted, with a highlight; a queen has three tiny ocelli on top of her head
  if (L > 7) {
    const ex = hx + L * hs * 0.2, ey = hy - L * hs * 0.25, er = L * hs * (q ? 0.36 : 0.32);
    g.fillStyle = '#0b0908'; g.beginPath(); g.ellipse(ex, ey, er, er * 0.85, 0, 0, 7); g.fill();
    if (fine) { g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 1; g.beginPath(); g.moveTo(ex - er, ey); g.lineTo(ex + er, ey); g.moveTo(ex, ey - er); g.lineTo(ex, ey + er); g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.arc(ex - er * 0.3, ey - er * 0.35, er * 0.3, 0, 7); g.fill();
    if (q && det) { g.fillStyle = '#1a1210'; for (const [ox, oy] of [[-0.04, -0.09], [-0.015, -0.1], [-0.065, -0.085]]) { g.beginPath(); g.arc(hx + L * ox, hy + L * oy, L * 0.011, 0, 7); g.fill(); } }
  }
  // antennae: long first segment (scape), an elbow, then beaded segments ending in a club
  const ax = hx + L * hs * 0.45, ay = hy - L * hs * 0.6, sway = ph * L * 0.015;
  const elx = ax + L * 0.05, ely = ay - L * 0.16, tipx = elx + L * 0.17 + sway, tipy = ely + L * 0.07;
  g.strokeStyle = mid; g.lineWidth = lw(0.03); g.beginPath(); g.moveTo(ax, ay); g.lineTo(elx, ely); g.stroke();
  if (det) { g.fillStyle = mid; const n = 7; for (let k = 1; k <= n; k++) { const u = k / n, bx = elx + (tipx - elx) * u, by = ely + (tipy - ely) * u - Math.sin(u * Math.PI) * L * 0.025, br = L * (k > n - 2 ? 0.024 : 0.015); g.beginPath(); g.arc(bx, by, br, 0, 7); g.fill(); } }
  else { g.beginPath(); g.moveTo(elx, ely); g.lineTo(tipx, tipy); g.stroke(); }
  // caste marks
  if (a.caste === 'tapper') { g.fillStyle = 'rgba(156,204,101,.85)'; g.beginPath(); g.ellipse(L * gx, 0, L * abd * 0.9, L * gry * 0.35, 0.1, 0, 7); g.fill(); }
  if (a.caste === 'weaver') { g.fillStyle = 'rgba(232,163,58,.85)'; g.beginPath(); g.ellipse(L * gx, 0, L * abd * 0.9, L * gry * 0.4, 0.1, 0, 7); g.fill(); }
  if (a.caste === 'glow') { const gg = g.createRadialGradient(L * (gx - 0.02), -L * 0.03, L * 0.01, L * gx, 0, L * abd); gg.addColorStop(0, '#f4fffa'); gg.addColorStop(0.35, 'rgba(150,255,220,.95)'); gg.addColorStop(1, 'rgba(30,170,130,.8)'); g.fillStyle = gg; g.beginPath(); g.ellipse(L * gx, 0, L * abd * 0.88, L * gry * 0.82, 0.1, 0, 7); g.fill();
    if (det) { g.strokeStyle = 'rgba(20,110,85,.55)'; g.lineWidth = lw(0.012); for (let k = 1; k < 4; k++) { const bx = L * (gx + abd * (0.7 - k * 0.38)); g.beginPath(); g.ellipse(bx + L * abd * 0.45, 0, L * abd * 0.45, L * gry * 0.76, 0, Math.PI * 0.62, Math.PI * 1.38); g.stroke(); } g.fillStyle = 'rgba(255,255,255,.7)'; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(L * (gx + (hash(k, 1, 9) - 0.5) * abd), L * (hash(k, 2, 9) - 0.5) * gry, L * 0.008, 0, 7); g.fill(); } } } // a glowing belly, lit from inside
  drawLook(g, L, gry, a.enemy ? null : lookOf(a.caste), col);
  // gloss
  g.fillStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.ellipse(L * (gx - 0.03), -L * gry * 0.55, L * grx * 0.45, L * gry * 0.2, -0.1, 0, 7); g.fill();
  if (det) { g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.ellipse(hx - L * hs * 0.2, hy - L * hs * 0.55, L * hs * 0.4, L * hs * 0.14, -0.2, 0, 7); g.fill(); g.beginPath(); g.ellipse(L * 0.02, -L * 0.075 * th, L * 0.06, L * 0.015, -0.1, 0, 7); g.fill(); }
  if (ultra) {
    // compound eye facets: a honeycomb of tiny lenses catching the light
    const ex = hx + L * hs * 0.2, ey = hy - L * hs * 0.25, er = L * hs * (q ? 0.36 : 0.32), fr = er * 0.17;
    g.save(); g.beginPath(); g.ellipse(ex, ey, er, er * 0.85, 0, 0, 7); g.clip(); g.strokeStyle = 'rgba(120,150,170,.35)'; g.lineWidth = Math.max(0.6, L * 0.004);
    for (let yy = -er; yy <= er; yy += fr * 1.5) for (let xx = -er; xx <= er; xx += fr * 1.73) { const ox = ((Math.round((yy + er) / (fr * 1.5)) % 2) ? fr * 0.87 : 0); g.beginPath(); g.arc(ex + xx + ox, ey + yy, fr * 0.8, 0, 7); g.stroke(); }
    g.restore();
    // fine setae (hairs) over head, thorax and gaster, and a faint cuticle microtexture
    g.strokeStyle = 'rgba(255,240,220,.28)'; g.lineWidth = Math.max(0.6, L * 0.004);
    const hair = (cx, cy, rx, ry, n, seed) => { for (let k = 0; k < n; k++) { const an = Math.PI * (1.05 + hash(seed, k, 3) * 0.9), px = cx + Math.cos(an) * rx, py = cy + Math.sin(an) * ry, l = L * (0.012 + hash(seed, k, 4) * 0.014); g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(an) * l, py + Math.sin(an) * l); g.stroke(); } };
    hair(L * gx, -L * 0.01, L * grx, L * gry, 22, a.id % 7 + 1); hair(0, -L * 0.03, L * 0.13, L * 0.08 * th, 10, 11); hair(hx, hy, L * hs, L * hs * 0.85, 8, 13);
    g.fillStyle = 'rgba(0,0,0,.12)'; for (let k = 0; k < 40; k++) { const u = hash(a.id % 5, k, 21), v = hash(a.id % 5, k, 22); const px = L * gx + (u - 0.5) * L * grx * 1.6, py = -L * 0.01 + (v - 0.5) * L * gry * 1.6; if (((px - L * gx) / (L * grx)) ** 2 + ((py + L * 0.01) / (L * gry)) ** 2 < 0.8) { g.beginPath(); g.arc(px, py, L * 0.004, 0, 7); g.fill(); } }
    // a crisp rim light along the top of the body, as if lit from above
    g.strokeStyle = 'rgba(255,250,235,.35)'; g.lineWidth = Math.max(1, L * 0.008);
    g.beginPath(); g.ellipse(L * gx, -L * 0.01, L * grx * 0.96, L * gry * 0.94, 0, Math.PI * 1.15, Math.PI * 1.85); g.stroke();
    g.beginPath(); g.ellipse(hx, hy, L * hs * 0.94, L * hs * 0.8, 0, Math.PI * 1.15, Math.PI * 1.8); g.stroke();
  }
  if (det && !a.enemy && typeof drawJobGear === 'function' && ideaOn('jobgear', false)) drawJobGear(g, a, L, { hx, hy, hs, gx, grx, gry, th }); // job outfits, when switched on
  // the queen's crown: small, gold, with three gems
  if (q) {
    const cx = hx - L * 0.01, cy = hy - L * hs * 0.95, cw = L * 0.085, chh = L * 0.06;
    g.fillStyle = '#ffcf3a'; g.strokeStyle = '#a8740e'; g.lineWidth = Math.max(0.8, L * 0.008);
    g.beginPath(); g.moveTo(cx - cw, cy); g.lineTo(cx - cw * 1.05, cy - chh); g.lineTo(cx - cw * 0.45, cy - chh * 0.55); g.lineTo(cx, cy - chh * 1.25); g.lineTo(cx + cw * 0.45, cy - chh * 0.55); g.lineTo(cx + cw * 1.05, cy - chh); g.lineTo(cx + cw, cy); g.closePath(); g.fill(); if (det) g.stroke();
    if (det) { for (const [ox, oy, c] of [[-1.05, -1, '#ff5d73'], [0, -1.25, '#5ad1ff'], [1.05, -1, '#ff5d73']]) { g.fillStyle = c; g.beginPath(); g.arc(cx + cw * ox, cy + chh * oy, L * 0.012, 0, 7); g.fill(); } g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(cx - cw * 0.8, cy - chh * 0.3, cw * 1.6, Math.max(0.8, L * 0.008)); }
  }
}
const shadeCache = {};
function shadeCol(c, k) { const key = c + k; if (shadeCache[key]) return shadeCache[key]; const h = hex(c); return (shadeCache[key] = `rgb(${h[0] * k | 0},${h[1] * k | 0},${h[2] * k | 0})`); }
function drawAnt(a) {
  const z = cam.z;
  const size = (a.caste === 'queen' ? 1.5 : a.caste === 'soldier' ? 1.05 : a.caste === 'alate' ? 1.15 : a.caste === 'chewer' ? 1.0 : a.nanitic ? 0.62 : 0.8) * z * (a.big || 1);
  // hug the ground, walls or ceiling so ants touch what they walk on
  let tox = 0, toy = 0, up = false; if (a.enemy) { if (getT(a.x, a.y) === T.AIR) { if (solid(a.x, a.y + 1)) toy = 0.3; else if (solid(a.x - 1, a.y)) tox = -0.3; else if (solid(a.x + 1, a.y)) tox = 0.3; else if (solid(a.x, a.y - 1)) { toy = -0.3; up = true; } } } else [tox, toy, up] = antHug(a);
  a.ox = (a.ox || 0) + (tox - (a.ox || 0)) * 0.25; a.oy = (a.oy || 0) + (toy - (a.oy || 0)) * 0.25;
  const x = wsx(a.px + 0.5 + a.ox), y = wsy(a.py + 0.5 + a.oy);
  const col = antColor(a);
  if (z < 9) { // zoomed out: a small three-part silhouette with a light rim, so ants still read against dark soil
    const L = Math.max(a.caste === 'queen' ? 11 : a.caste === 'soldier' || a.caste === 'major' ? 8.5 : 7, size), d = Math.cos(a.ang) < 0 ? -1 : 1, r = L * 0.17;
    ctx.save(); ctx.translate(x, y); ctx.scale(d, 1);
    const seg = [[-L * 0.3, r * 1.25], [0, r * 0.8], [L * 0.28, r]];
    ctx.fillStyle = 'rgba(255,238,205,.55)'; for (const [sx, sr] of seg) { ctx.beginPath(); ctx.arc(sx, 0, sr + 1.1, 0, TAU); ctx.fill(); }
    ctx.fillStyle = col; for (const [sx, sr] of seg) { ctx.beginPath(); ctx.arc(sx, 0, sr, 0, TAU); ctx.fill(); }
    if (a.carry) drawItem(a.carry, L * 0.48, -r * 0.4, Math.max(1.6, L * 0.14));
    ctx.restore(); return; }
  ctx.save(); ctx.translate(x, y); ctx.rotate(a.ang);
  if ((Math.cos(a.ang) < -0.01) !== up) ctx.scale(1, -1);
  const L = size, moving = a.path && a.pi < a.path.length;
  if (a.flying) { antBody(ctx, a, L, col, Math.sin(S.t * 18 + a.id)); }
  else {
    const frame = moving ? Math.floor(((S.t * 15 + a.id) / (Math.PI * 2) * 12) % 12 + 12) % 12 : -1, sp = antSprite(a, L, col, frame), k = L / sp.Lq;
    ctx.drawImage(sp.cv, -sp.ox * L, -sp.oy * L, sp.W * L, sp.H * L);
    if (a.caste === 'glow') { ctx.fillStyle = 'rgba(180,255,230,' + (0.25 + Math.sin(S.t * 3 + a.id) * 0.2).toFixed(2) + ')'; ctx.beginPath(); ctx.ellipse(-L * 0.32, 0, L * 0.17, L * 0.14, 0, 0, 7); ctx.fill(); }
  }
  if (a.carry) drawItem(a.carry, L * 0.42, 0, L * 0.1);
  if (a.cb) { ctx.fillStyle = '#fff8e8'; ctx.beginPath(); ctx.ellipse(L * 0.45, 0, L * 0.12, L * 0.08, 0, 0, 7); ctx.fill(); }
  ctx.restore();
  if (a.hp < a.maxHp * 0.7 && z > 10) { ctx.fillStyle = '#300'; ctx.fillRect(x - z * 0.4, y - size * 0.5, z * 0.8, 3); ctx.fillStyle = '#5f5'; ctx.fillRect(x - z * 0.4, y - size * 0.5, z * 0.8 * a.hp / a.maxHp, 3); barNum(x, y - size * 0.5, a.hp, a.maxHp); }
}

function drawBrood(tx0, tx1, ty0, ty1) {
  const z = cam.z;
  S.brood.forEach((b, idx) => {
    if (b.carried || b.x < tx0 || b.x > tx1 || b.y < ty0 || b.y > ty1) return;
    const n = idx % 4, x = wsx(b.x + 0.25 + (n % 2) * 0.5), y = wsy(b.y + 0.75 - Math.floor(n / 2) * 0.3);
    ctx.lineWidth = Math.max(1, z * 0.02);
    if (b.stage === 'egg') { // small sticky eggs, glossy
      ctx.fillStyle = '#fff8e2'; ctx.beginPath(); ctx.ellipse(x, y, z * 0.085, z * 0.125, 0.3, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(190,160,110,.55)'; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.beginPath(); ctx.ellipse(x - z * 0.03, y - z * 0.05, z * 0.025, z * 0.04, 0.3, 0, 7); ctx.fill();
    } else if (b.stage === 'larva') { // a curled grub, head at one end, segments, wriggles a little
      const hung = b.hunger < 30, wig = Math.sin(S.t * 3 + idx) * 0.12, L = z * (b.royal ? 0.26 : 0.2);
      ctx.save(); ctx.translate(x, y); ctx.rotate(wig);
      ctx.fillStyle = hung ? '#ffd3c2' : '#fff1d6'; ctx.strokeStyle = 'rgba(170,125,85,.7)';
      ctx.beginPath(); ctx.arc(0, 0, L * 0.62, Math.PI * 0.15, Math.PI * 1.75); ctx.arc(0, 0, L * 0.18, Math.PI * 1.75, Math.PI * 0.15, true); ctx.closePath();
      ctx.lineWidth = L * 0.5; ctx.strokeStyle = hung ? '#ffd3c2' : '#fff1d6'; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, 0, L * 0.4, Math.PI * 0.2, Math.PI * 1.7); ctx.stroke();
      ctx.lineWidth = Math.max(1, z * 0.018); ctx.strokeStyle = 'rgba(170,125,85,.55)';
      for (let s = 0; s < 6; s++) { const an = Math.PI * (0.3 + s * 0.24); ctx.beginPath(); ctx.moveTo(Math.cos(an) * L * 0.18, Math.sin(an) * L * 0.18); ctx.lineTo(Math.cos(an) * L * 0.64, Math.sin(an) * L * 0.64); ctx.stroke(); }
      const ha = Math.PI * 1.7; ctx.fillStyle = '#e6c08a'; ctx.beginPath(); ctx.arc(Math.cos(ha) * L * 0.4, Math.sin(ha) * L * 0.4, L * 0.2, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.ellipse(-L * 0.25, -L * 0.2, L * 0.12, L * 0.06, -0.6, 0, 7); ctx.fill();
      ctx.restore();
      if (b.royal) { ctx.fillStyle = '#ffd54a'; ctx.beginPath(); ctx.moveTo(x - z * 0.08, y - z * 0.22); ctx.lineTo(x - z * 0.05, y - z * 0.3); ctx.lineTo(x, y - z * 0.24); ctx.lineTo(x + z * 0.05, y - z * 0.3); ctx.lineTo(x + z * 0.08, y - z * 0.22); ctx.closePath(); ctx.fill(); }
      if (hung && z >= 12) { ctx.fillStyle = '#ff8a6b'; ctx.font = `700 ${Math.max(8, z * 0.28) | 0}px Nunito, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('!', x, y - z * 0.22); }
    } else { // pupa: silk cocoon or bare pupa with folded legs
      const raft = sm('raft'), w = z * 0.21, h = z * 0.13;
      const g = ctx.createLinearGradient(x, y - h, x, y + h); g.addColorStop(0, raft ? '#fdf4e6' : '#f4e2bd'); g.addColorStop(1, raft ? '#e3d4c0' : '#cfae78');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, w, h, 0, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(140,100,60,.55)'; ctx.stroke();
      ctx.strokeStyle = 'rgba(150,110,70,.35)'; for (let s = -2; s <= 2; s++) { ctx.beginPath(); ctx.ellipse(x + s * w * 0.32, y, w * 0.1, h * 0.92, 0, -1.3, 1.3); ctx.stroke(); }
      ctx.fillStyle = 'rgba(120,80,40,.6)'; ctx.beginPath(); ctx.arc(x - w * 0.82, y, h * 0.22, 0, 7); ctx.fill(); // the meconium spot at one end
      ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.beginPath(); ctx.ellipse(x - w * 0.15, y - h * 0.5, w * 0.45, h * 0.18, 0, 0, 7); ctx.fill();
    }
  });
}
function entVisible(e) {
  if (e.kind === 'worm') return e.exposed || seen(e.x, e.y);
  if (e.found) return true;
  if (e.y >= surf(e.x)) return seen(e.x, e.y) && getT(e.x, e.y) === T.AIR;
  return e.kind === 'flower' || e.kind === 'aphids' || (e.def && e.def.zone !== 'pit');
}
function drawEnts(tx0, tx1, ty0, ty1) {
  const z = cam.z;
  for (const e of S.ents) {
    if (e.dead && e.def) continue;
    if (e.px === undefined) { e.px = e.x; e.py = e.y; }
    if (e.px < tx0 - 2 || e.px > tx1 + 2 || e.py < ty0 - 2 || e.py > ty1 + 2) continue;
    if (!entVisible(e)) continue;
    const x = wsx(e.px + 0.5), y = wsy(e.py + 0.5);
    if (e.food) drawFood(e, x, y, z); else drawCreature(e, x, y, z);
  }
}

// stems and leaves vary plant to plant: four greens, two to four leaves of different lengths and angles
const STEMPAL = [['#2f7a2c', '#4cab44', '#6cc55a', '#2f8a34'], ['#2a6a3a', '#3f9a5a', '#62b878', '#2a7a44'], ['#4a7a24', '#6aa83a', '#9ccc5a', '#4a8a2a'], ['#365e2a', '#5a8a3c', '#86b062', '#3a6a2c']];
const flowerLeavesC = new Map();
function flowerLeaves(id) { let L = flowerLeavesC.get(id); if (L) return L; const n = 2 + Math.floor(hash(id, 23, 1) * 3); L = []; for (let i = 0; i < n; i++) L.push([0.12 + (i + hash(id, 30 + i, 1) * 0.6) / n * 0.55, (i + Math.floor(hash(id, 24, 1) * 2)) % 2 ? 1 : -1, 0.65 + hash(id, 40 + i, 1) * 0.5, 0.35 + hash(id, 50 + i, 1) * 0.45]); if (flowerLeavesC.size > 4000) flowerLeavesC.clear(); flowerLeavesC.set(id, L); return L; }
// daisy, tulip, bluebell, sunflower, poppy, clover, dandelion, lavender. Each head is painted once into a small picture and reused.
const flowerSpr = new Map();
function drawFlowerHead(ft, hx, hy, R, hue, e, full, z) {
  const vv = Math.floor(hash(e.id, 25, 1) * 4); R *= 0.86 + hash(e.id, 26, 1) * 0.3;
  const Rq = Math.max(6, Math.round(R / 4) * 4), key = ft + '|' + hue + '|' + Rq + '|' + (full ? 1 : 0) + '|' + (S.day % 24 < 6 ? 0 : 1) + '|' + vv;
  let sp = flowerSpr.get(key);
  if (!sp) {
    const sz = Math.ceil(Rq * 2.8 * DPR), cv = document.createElement('canvas'); cv.width = cv.height = sz;
    const g = cv.getContext('2d'); g.scale(DPR, DPR);
    if (vv) { const tmp = document.createElement('canvas'); tmp.width = tmp.height = sz; const g2 = tmp.getContext('2d'); g2.scale(DPR, DPR); flowerArt(g2, ft, Rq * 1.4, Rq * 1.4, Rq, hue, full, e.id * 0 + ft * 31 + vv * 977); g.setTransform(1, 0, 0, 1, 0, 0); g.filter = ['none', 'hue-rotate(-16deg) saturate(1.1)', 'hue-rotate(14deg) brightness(1.06)', 'saturate(0.85) brightness(1.1)'][vv]; g.drawImage(tmp, 0, 0); g.filter = 'none'; }
    else flowerArt(g, ft, Rq * 1.4, Rq * 1.4, Rq, hue, full, ft * 31);
    sp = { cv, s: Rq * 2.8 }; flowerSpr.set(key, sp); if (flowerSpr.size > 160) flowerSpr.delete(flowerSpr.keys().next().value);
  }
  const k = R / Rq, wob = Math.sin(S.t * 0.6 + e.id) * 0.06 + (hash(e.id, 27, 1) - 0.5) * 0.5;
  ctx.save(); ctx.translate(hx, hy); ctx.rotate(wob); if (hash(e.id, 28, 1) < 0.5) ctx.scale(-1, 1); ctx.drawImage(sp.cv, -sp.s * k / 2, -sp.s * k / 2, sp.s * k, sp.s * k); ctx.restore();
}
function flowerArt(g, ft, x, y, R, hue, full, id) {
  const rnd = k => hash(id, k, 77), L = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
  // one petal: a teardrop with a darker base, a lighter tip, a soft outline and a fine center vein
  const petal = (ang, len, wid, h, s, l, off = 0.15) => {
    g.save(); g.translate(x + Math.cos(ang) * R * off, y + Math.sin(ang) * R * off); g.rotate(ang);
    const gr = g.createLinearGradient(0, 0, len, 0); gr.addColorStop(0, L(h, s, l - 16)); gr.addColorStop(0.55, L(h, s, l)); gr.addColorStop(1, L(h, s - 10, Math.min(96, l + 12)));
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(len * 0.3, -wid, len * 0.85, -wid * 0.9, len, 0); g.bezierCurveTo(len * 0.85, wid * 0.9, len * 0.3, wid, 0, 0); g.fill();
    g.strokeStyle = L(h, s, l - 24, 0.45); g.lineWidth = Math.max(0.6, R * 0.025); g.stroke();
    g.strokeStyle = L(h, s - 20, Math.min(97, l + 18), 0.55); g.lineWidth = Math.max(0.5, R * 0.018); g.beginPath(); g.moveTo(len * 0.12, 0); g.lineTo(len * 0.8, 0); g.stroke();
    g.restore();
  };
  const disc = (r, c1, c2, dots, dc) => { const gr = g.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    if (dots) { g.fillStyle = dc; for (let i = 0; i < dots; i++) { const a = i * 2.39996, rr = Math.sqrt(i / dots) * r * 0.9; g.beginPath(); g.arc(x + Math.cos(a) * rr, y + Math.sin(a) * rr, Math.max(0.6, r * 0.06), 0, TAU); g.fill(); } } };
  const nectar = () => { if (!full) return; g.fillStyle = 'rgba(255,200,60,.9)'; g.beginPath(); g.arc(x + R * 0.05, y - R * 0.02, R * 0.07, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.arc(x + R * 0.03, y - R * 0.04, R * 0.025, 0, TAU); g.fill(); };
  if (ft === 0) { // daisy-like: two rings of petals
    for (let i = 0; i < 14; i++) petal(i / 14 * TAU + rnd(i) * 0.08, R * (0.8 + rnd(20 + i) * 0.12), R * 0.17, hue, 72, 62);
    for (let i = 0; i < 14; i++) petal((i + 0.5) / 14 * TAU, R * 0.62, R * 0.13, hue, 76, 70);
    disc(R * 0.3, full ? '#ffe680' : '#c8b47a', full ? '#e8a512' : '#8a7448', 26, full ? 'rgba(180,90,10,.55)' : 'rgba(90,70,40,.5)');
  } else if (ft === 1) { // tulip: a cup of overlapping petals with light edges
    const h = (hue % 60) + 330;
    for (const [dx, w, l, rot] of [[0, 0.5, 40, 0], [-0.3, 0.36, 52, -0.22], [0.3, 0.36, 52, 0.22], [0, 0.3, 60, 0]]) {
      g.save(); g.translate(x + dx * R, y + R * 0.15); g.rotate(rot);
      const gr = g.createLinearGradient(0, R * 0.7, 0, -R * 0.75); gr.addColorStop(0, L(h, 70, l - 18)); gr.addColorStop(0.6, L(h, 78, l)); gr.addColorStop(1, L(h, 70, l + 14));
      g.fillStyle = gr; g.beginPath(); g.moveTo(-w * R, -R * 0.1); g.bezierCurveTo(-w * R, -R * 0.7, -w * R * 0.3, -R * 0.85, 0, -R * 0.78); g.bezierCurveTo(w * R * 0.3, -R * 0.85, w * R, -R * 0.7, w * R, -R * 0.1); g.bezierCurveTo(w * R * 0.8, R * 0.55, -w * R * 0.8, R * 0.55, -w * R, -R * 0.1); g.fill();
      g.strokeStyle = L(h, 60, l + 22, 0.6); g.lineWidth = Math.max(0.6, R * 0.03); g.beginPath(); g.moveTo(-w * R * 0.8, -R * 0.55); g.quadraticCurveTo(0, -R * 0.9, w * R * 0.8, -R * 0.55); g.stroke();
      g.restore(); }
    if (full) { g.fillStyle = '#ffd23f'; g.beginPath(); g.ellipse(x, y - R * 0.55, R * 0.12, R * 0.07, 0, 0, TAU); g.fill(); }
  } else if (ft === 2) { // bluebells hanging from an arched tip, each bell shaded with curled lips
    const h = 222 + (hue % 40);
    g.strokeStyle = '#3c8a36'; g.lineWidth = Math.max(1, R * 0.06); g.lineCap = 'round'; g.beginPath(); g.moveTo(x - R * 0.9, y - R * 0.1); g.quadraticCurveTo(x, y - R * 0.5, x + R * 0.9, y + R * 0.1); g.stroke();
    for (let i = 0; i < 4; i++) { const u = (i + 0.5) / 4, bx = x - R * 0.9 + u * R * 1.8, by = y - R * 0.28 + Math.pow(u - 0.45, 2) * R * 1.4 + R * 0.4, bw = R * (0.24 - Math.abs(u - 0.5) * 0.06);
      g.strokeStyle = '#3c8a36'; g.lineWidth = Math.max(0.8, R * 0.035); g.beginPath(); g.moveTo(bx, by - R * 0.42); g.lineTo(bx, by - bw * 1.1); g.stroke();
      const gr = g.createLinearGradient(bx - bw, 0, bx + bw, 0); gr.addColorStop(0, L(h, 55, 42)); gr.addColorStop(0.45, L(h, 70, 66)); gr.addColorStop(1, L(h, 55, 48));
      g.fillStyle = gr; g.beginPath(); g.moveTo(bx - bw * 0.7, by - bw); g.bezierCurveTo(bx - bw, by, bx - bw * 1.2, by + bw * 0.7, bx - bw * 1.25, by + bw * 0.95);
      for (let k = 0; k <= 4; k++) g.lineTo(bx - bw * 1.25 + k * bw * 0.625, by + bw * (k % 2 ? 0.8 : 1.05));
      g.bezierCurveTo(bx + bw * 1.2, by + bw * 0.7, bx + bw, by, bx + bw * 0.7, by - bw); g.closePath(); g.fill();
      g.fillStyle = L(h, 50, 30, 0.45); g.beginPath(); g.ellipse(bx, by + bw * 0.88, bw * 0.8, bw * 0.16, 0, 0, TAU); g.fill(); }
    nectar();
  } else if (ft === 3) { // sunflower: two rings of golden petals, a seedy spiral center
    for (let i = 0; i < 18; i++) petal(i / 18 * TAU, R * 0.95, R * 0.16, 44, 92, 52, 0.38);
    for (let i = 0; i < 18; i++) petal((i + 0.5) / 18 * TAU, R * 0.8, R * 0.13, 38, 90, 48, 0.36);
    disc(R * 0.48, '#7a4e22', '#3a2410', 60, full ? 'rgba(240,190,70,.6)' : 'rgba(110,80,50,.6)');
  } else if (ft === 4) { // poppy: broad crinkled petals, dark blotches, a green seed head
    const h = hue % 30;
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4; g.save(); g.translate(x + Math.cos(a) * R * 0.32, y + Math.sin(a) * R * 0.32);
      const gr = g.createRadialGradient(0, 0, R * 0.05, 0, 0, R * 0.55); gr.addColorStop(0, L(h, 85, 38)); gr.addColorStop(0.7, L(h, 88, 54)); gr.addColorStop(1, L(h, 85, 62)); g.fillStyle = gr;
      g.beginPath(); for (let k = 0; k <= 16; k++) { const b2 = k / 16 * TAU, rr = R * 0.5 * (1 + Math.sin(b2 * 7 + i) * 0.04); g.lineTo(Math.cos(b2) * rr, Math.sin(b2) * rr); } g.fill();
      g.strokeStyle = L(h, 80, 40, 0.35); g.lineWidth = Math.max(0.5, R * 0.015); for (let k = 0; k < 5; k++) { const b2 = a + Math.PI + (k - 2) * 0.35; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(b2) * -R * 0.45, Math.sin(b2) * -R * 0.45); g.stroke(); }
      g.restore(); }
    disc(R * 0.22, '#2a1a14', '#0e0806', 0); disc(R * 0.12, full ? '#a8d860' : '#6a7a4a', full ? '#5a9a30' : '#4a5a3a', 0);
    g.strokeStyle = 'rgba(30,20,10,.7)'; g.lineWidth = Math.max(0.6, R * 0.02); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.beginPath(); g.moveTo(x + Math.cos(a) * R * 0.13, y + Math.sin(a) * R * 0.13); g.lineTo(x + Math.cos(a) * R * 0.26, y + Math.sin(a) * R * 0.26); g.stroke(); }
  } else if (ft === 5) { // clover: a ball of tiny shaded florets
    const pink = hue < 180, h = pink ? 330 : 40;
    for (let i = 0; i < 40; i++) { const a = i * 2.39996, rr = Math.sqrt(i / 40) * R * 0.55, px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr * 0.92;
      const gr = g.createLinearGradient(px, py - R * 0.1, px, py + R * 0.1); gr.addColorStop(0, L(h, pink ? 60 : 20, pink ? 82 : 96)); gr.addColorStop(1, L(h, pink ? 55 : 15, pink ? 58 : 80));
      g.fillStyle = gr; g.beginPath(); g.ellipse(px, py, R * 0.13, R * 0.07, a, 0, TAU); g.fill(); }
    nectar();
  } else if (ft === 6) { // dandelion: a shaggy golden head, or a seed clock once its nectar is used up
    if (full) { for (let ring = 0; ring < 3; ring++) for (let i = 0; i < 22; i++) petal(i / 22 * TAU + ring * 0.13, R * (0.68 - ring * 0.18), R * (0.07 - ring * 0.01), 46 + ring * 4, 95, 54 + ring * 6, 0.05); }
    else { g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = Math.max(0.5, R * 0.012); for (let i = 0; i < 40; i++) { const a = i * 2.39996, ex = x + Math.cos(a) * R * 0.62, ey = y + Math.sin(a) * R * 0.62; g.beginPath(); g.moveTo(x, y); g.lineTo(ex, ey); g.stroke();
      for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(ex, ey); g.lineTo(ex + Math.cos(a + k * 0.35) * R * 0.09, ey + Math.sin(a + k * 0.35) * R * 0.09); g.stroke(); } }
      disc(R * 0.1, '#e8e2d0', '#a89e86', 0); }
  } else if (ft >= 8) { flowerArt2(g, ft, x, y, R, hue, full, id, petal, disc, nectar, L, rnd);
  } else { // lavender: a spike of shaded florets
    for (let i = 0; i < 12; i++) { const yy = y + R * 0.7 - i * R * 0.12, ww = R * (0.2 - i * 0.01);
      for (const s2 of [-1, 1]) { const gr = g.createRadialGradient(x + s2 * ww * 0.5 - ww * 0.2, yy - ww * 0.2, ww * 0.1, x + s2 * ww * 0.5, yy, ww); gr.addColorStop(0, '#c8b4ec'); gr.addColorStop(1, i % 2 ? '#7e5fb8' : '#6a4ea4'); g.fillStyle = gr; g.beginPath(); g.ellipse(x + s2 * ww * 0.5, yy, ww, ww * 0.6, s2 * 0.3, 0, TAU); g.fill(); } }
    if (full) { g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(x, y - R * 0.68, R * 0.06, 0, TAU); g.fill(); }
  }
}
function shadeColHex(c, k) { return shadeCol(c, k); }
function drawFood(e, x, y, z) {
  const k = e.kind;
  if (k === 'flower') {
    const hue = Math.floor(hash(e.id, 3, 1) * 360), h = e.h || 1, gy = wsy((e.base ?? e.y) + 1), hy = wsy(e.y + 0.35);
    const sway = Math.sin(S.t * 1.2 + e.id) * z * 0.12;
    // stem: tapered, darker at the edge with a light stripe; leaves pointed, two-toned, with veins
    const sw = Math.max(1.5, z * 0.18), mx = x + sway * 0.3, my = (gy + hy) / 2;
    const ftK = h > 3 ? flowerKind(e) : 0;
    ctx.lineCap = 'round';
    if (ftK === 33 || ftK === 35) plantStem(ftK, x, gy, hy, sway, z, e.id); else {
    const SP = STEMPAL[Math.floor(hash(e.id, 21, 1) * STEMPAL.length)];
    ctx.strokeStyle = SP[0]; ctx.lineWidth = sw * 1.25; ctx.beginPath(); ctx.moveTo(x, gy); ctx.quadraticCurveTo(mx, my, x + sway, hy); ctx.stroke();
    ctx.strokeStyle = SP[1]; ctx.lineWidth = sw * 0.8; ctx.stroke();
    ctx.strokeStyle = 'rgba(200,240,160,.5)'; ctx.lineWidth = Math.max(1, sw * 0.25); ctx.beginPath(); ctx.moveTo(x - sw * 0.2, gy); ctx.quadraticCurveTo(mx - sw * 0.2, my, x + sway - sw * 0.2, hy); ctx.stroke();
    if (h > 3) for (const [f, s, lk, la] of flowerLeaves(e.id)) {
      const ly = gy + (hy - gy) * f, lx = x + sway * f * 0.5, len = z * 1.5 * lk, wd = z * 0.38 * (0.75 + hash(e.id, 22, 1) * 0.5);
      ctx.save(); ctx.translate(lx, ly); ctx.rotate(s * -la + (s < 0 ? Math.PI : 0));
      const gr = ctx.createLinearGradient(0, -wd, 0, wd); gr.addColorStop(0, SP[2]); gr.addColorStop(1, SP[3]); ctx.fillStyle = gr;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(len * 0.3, -wd, len * 0.75, -wd * 0.8, len, 0); ctx.bezierCurveTo(len * 0.75, wd * 0.7, len * 0.3, wd * 0.8, 0, 0); ctx.fill();
      ctx.strokeStyle = 'rgba(220,250,190,.6)'; ctx.lineWidth = Math.max(0.7, z * 0.04); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len * 0.92, 0);
      for (let k = 1; k < 4; k++) { const vx = len * k / 4.2; ctx.moveTo(vx, 0); ctx.lineTo(vx + len * 0.12, -wd * 0.45); ctx.moveTo(vx, 0); ctx.lineTo(vx + len * 0.12, wd * 0.4); } ctx.stroke();
      ctx.restore(); }
    }
    // head: about four ants across; 38 kinds of flower, chosen by biome
    const R = h > 3 ? z * (ftK === 35 ? 1.1 : 1.5) : z * 0.38, hx = x + (ftK === 35 ? 0 : sway), ft = ftK, full = e.amt >= 1;
    drawFlowerHead(ft, hx, ft === 35 ? (typeof cactusTop === 'function' ? cactusTop(e.id, gy, hy, z) : Math.max(hy, gy - z * 2.75)) : hy, R, hue, e, full, z);
  } else if (k === 'carcass' && e.from && CDEF[e.from]) { drawDeadCreature(e, x, y, z);
  } else if (k === 'carcass') {
    // a dead beetle lying on its back, legs up: about four ants long, shrinking as it's eaten
    const f = Math.min(1, 0.45 + e.amt / 25), bw = z * 1.6 * f, bh = z * 0.75 * f, by = y + z * 0.5 - bh * 0.55;
    ctx.strokeStyle = '#2b211c'; ctx.lineWidth = Math.max(1, z * 0.08); ctx.lineCap = 'round';
    for (let i = -1; i <= 1; i++) { const lx = x + i * bw * 0.35; ctx.beginPath(); ctx.moveTo(lx, by - bh * 0.4); ctx.quadraticCurveTo(lx + i * z * 0.2, by - bh - z * 0.3, lx + i * z * 0.35 + z * 0.1, by - bh - z * 0.1); ctx.stroke(); }
    ctx.fillStyle = e.food === 'p' ? '#3d2f28' : ICOL[e.food]; ctx.beginPath(); ctx.ellipse(x, by, bw, bh, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#5a463b'; ctx.beginPath(); ctx.ellipse(x, by - bh * 0.25, bw * 0.85, bh * 0.45, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#2b211c'; ctx.beginPath(); ctx.arc(x + bw * 0.95, by + bh * 0.1, bh * 0.45, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.ellipse(x - bw * 0.3, by - bh * 0.45, bw * 0.35, bh * 0.15, 0, 0, 7); ctx.fill();
  } else if (k === 'seeds') {
    for (let i = 0; i < Math.min(8, Math.ceil(e.amt / 2)); i++) { const sx = x - z * 0.55 + hash(e.id, i, 5) * z * 1.1, sy = y + z * 0.4 - hash(e.id, i, 8) * z * 0.18 - (Math.abs(hash(e.id, i, 5) - 0.5) < 0.25 ? z * 0.12 : 0); ctx.save(); ctx.translate(sx, sy); ctx.rotate(hash(e.id, i, 6) * 2 - 1); drawItem('e', 0, 0, z * 0.18); ctx.restore(); }
  } else if (k === 'aphids') {
    // aphids sit on a leaf (or, when the tree is bare, a twig with a curled dead leaf), packed loosely along the
    // midrib the way real aphid colonies cluster, all facing in toward the stem to feed
    const ang = (hash(e.id, 1, 7) - 0.5) * 0.7, L = z * 1.9, LP = !e.root && e.y < surf(e.x) ? leafPalAt(e.x, e.y) : null, bareT = LP ? LP.bare : typeof bareK === 'function' && bareK() > 0.75 && e.y < surf(e.x);
    ctx.save(); ctx.translate(x, y + z * 0.3); ctx.rotate(ang);
    if (e.y < surf(e.x)) {
      ctx.strokeStyle = bareT ? '#4a3a2c' : LP ? LP.c[0] : '#3f6a26'; ctx.lineWidth = Math.max(1.5, z * 0.08); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-L * 0.75, z * 0.08); ctx.lineTo(-L * 0.45, 0); ctx.stroke();
      if (!bareT) { const lg = ctx.createLinearGradient(0, -z * 0.35, 0, z * 0.35); lg.addColorStop(0, LP ? LP.c[2] : mixHex('#3f8a2c', '#b8742a', autK())); lg.addColorStop(1, LP ? LP.c[0] : mixHex('#24561a', '#7a4818', autK()));
        ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(-L * 0.45, 0); ctx.quadraticCurveTo(-L * 0.05, -z * 0.95, L * 0.55, 0); ctx.quadraticCurveTo(-L * 0.05, z * 0.95, -L * 0.45, 0); ctx.fill();
        ctx.strokeStyle = 'rgba(220,255,190,.45)'; ctx.lineWidth = Math.max(1, z * 0.03); ctx.beginPath(); ctx.moveTo(-L * 0.45, 0); ctx.lineTo(L * 0.45, 0); ctx.stroke(); }
      else { ctx.fillStyle = '#7a5a36'; ctx.beginPath(); ctx.ellipse(-L * 0.1, 0, L * 0.3, z * 0.12, 0.2, 0, TAU); ctx.fill(); }
    }
    const nA = Math.min(12, Math.ceil(e.n));
    for (let i = 0; i < nA; i++) { const u = hash(e.id, i, 11), v = (hash(e.id, i, 12) - 0.5), ax = -L * 0.35 + u * L * 0.75, ay = v * z * 0.55 * (1 - Math.abs(u - 0.4)), s = z * (1.05 + hash(e.id, i, 13) * 0.45);
      artAphid(ax + Math.sin(S.t * 0.6 + i * 1.7) * z * 0.015, ay - z * 0.04, s, -1); }
    if (e.amt >= 1) { const g2 = ctx.createRadialGradient(L * 0.42, z * 0.05, 1, L * 0.45, z * 0.08, z * 0.1); g2.addColorStop(0, '#fff3b0'); g2.addColorStop(1, 'rgba(255,190,50,.85)'); ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(L * 0.45, z * 0.08, z * 0.09, 0, 7); ctx.fill(); }
    ctx.restore();
  } else if (k === 'berries' || k === 'nuts' || k === 'haws') { // the fruit is drawn on the bush itself
  } else if (k === 'grub') {
    const R0 = z * 0.3; ctx.lineCap = 'round';
    for (let i = 0; i < 7; i++) { const a = 0.6 + i * 0.55, px = x + Math.cos(a) * R0, py = y + Math.sin(a) * R0, rr = z * (0.13 - Math.abs(i - 3) * 0.012);
      const gr = ctx.createRadialGradient(px - rr * 0.3, py - rr * 0.3, rr * 0.1, px, py, rr); gr.addColorStop(0, '#fffaf0'); gr.addColorStop(1, '#e8d2b0'); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(px, py, rr, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#b06a2a'; ctx.beginPath(); ctx.arc(x + Math.cos(4.4) * R0, y + Math.sin(4.4) * R0, z * 0.1, 0, 7); ctx.fill();
  }
  if (e.found && k !== 'tree' && z > 9) { // found: a little scent mark the scouts left on the ground beside it
    const gx = x - z * 0.55, gy = wsy((e.base ?? e.y) + 1) - z * 0.08, pulse = 0.55 + 0.35 * Math.sin(S.t * 2 + e.id);
    for (let i = 0; i < 4; i++) { ctx.fillStyle = `rgba(214,255,140,${(pulse * (1 - i * 0.18)).toFixed(2)})`; ctx.beginPath(); ctx.ellipse(gx - i * z * 0.28, gy - Math.sin(i * 1.7 + e.id) * z * 0.06, z * (0.09 - i * 0.012), z * 0.05, 0, 0, 7); ctx.fill(); } }
}
// how big the selection ring is for each large animal (times its size) and how far to lift it onto the body
const SEL_RING = { spider: [0.78, 0], frog: [1.0, -0.32], caterpillar: [0.5, 0], beetle: [0.75, 0], ladybug: [0.6, 0], centipede: [0.6, 0], antlion: [0.6, 0] };
// a creature that died keeps its own body: flipped onto its back with legs folded up (a centipede lies curled),
// dulled and still, and shrinking as the colony carries it off. The pose is drawn once off screen, trimmed to its
// outline, and laid with its back on the ground.
// One picture is shared by all of a kind (in 3 poses): a battlefield of fallen ants used to paint, and read back, one each.
const DEADS = new Map();
function deadSprite(e, z) {
  const k = e.from, pose = e.id % 3, key = k + '|' + Math.round(z / 2) * 2 + '|' + pose + '|' + (Math.cos(e.dang || 0) < 0 ? 1 : 0); const had = DEADS.get(key); if (had) { DEADS.delete(key); DEADS.set(key, had); return had; } if (e._dc) delete e._dc; z = Math.max(4, Math.round(z / 2) * 2);
  const S2 = Math.ceil(z * Math.max(9, ((CSIZE[k] || [1])[0]) * 4.6)), cvs = document.createElement('canvas'); cvs.width = cvs.height = S2; const g2 = cvs.getContext('2d', { willReadFrequently: true });
  const gh = { kind: k, id: 9001 + pose * 7, limp: true, def: CDEF[k], hp: 1, maxHp: 1, path: null, found: true, t0: -1e9, ang: Math.cos(e.dang || 0) < 0 ? Math.PI : 0, px: 0, py: 0, x: 0, y: 0 };
  if (k === 'centipede') { gh.tr = []; for (let i = 0; i < 22; i++) { const a = 0.2 + i * 0.24, r = 1.15 - i * 0.03; gh.tr.push([Math.cos(a) * r, -Math.abs(Math.sin(a)) * r * 0.32]); } gh.px = gh.tr[0][0] - 0.5; gh.py = gh.tr[0][1] - 0.5; }
  const keepCtx = ctx, keepT = S.t, keepCam = { x: cam.x, y: cam.y }, keepW = CW, keepH = CHh;
  try { ctx = g2; S.t = 500 + pose * 31; CW = S2; CHh = S2; cam.x = 0.5; cam.y = 0.5; // world (0,0) tile lands mid-canvas
    ctx.filter = 'grayscale(0.55) brightness(0.68) contrast(0.92)'; drawCreature(gh, S2 / 2, S2 / 2, z); }
  catch (err) {} finally { ctx = keepCtx; S.t = keepT; cam.x = keepCam.x; cam.y = keepCam.y; CW = keepW; CHh = keepH; }
  // trim to what was drawn
  const d = g2.getImageData(0, 0, S2, S2).data; let x0 = S2, y0 = S2, x1 = -1, y1 = -1;
  for (let yy = 0; yy < S2; yy += 2) for (let xx = 0; xx < S2; xx += 2) if (d[(yy * S2 + xx) * 4 + 3] > 20) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (yy < y0) y0 = yy; if (yy > y1) y1 = yy; }
  const sp = { z, cv: document.createElement('canvas'), x0: 0, y0: 0, x1: Math.max(1, x1 + 2 - x0), y1: Math.max(1, y1 + 2 - y0), ok: x1 > 0 }; if (sp.ok) { sp.cv.width = sp.x1; sp.cv.height = sp.y1; sp.cv.getContext('2d').drawImage(cvs, -x0, -y0); } // only the part that was drawn is kept
  if (DEADS.size > 90) DEADS.delete(DEADS.keys().next().value); DEADS.set(key, sp);
  return sp;
}
function drawDeadCreature(e, x, y, z) {
  const f = 0.55 + 0.45 * clamp(e.amt / (e.max0 || e.amt || 1), 0, 1), sp = deadSprite(e, z); if (!sp.ok) return;
  const zk = z / sp.z, w = (sp.x1 - sp.x0) * f * zk, h = (sp.y1 - sp.y0) * f * zk * (e.from === 'frog' ? 0.78 : 1), foot = wsy(e.y + 1), flip = e.from === 'centipede' || e.from === 'worm' || !BUGLIKE(e.from) ? 1 : -1; // bugs die on their backs; frogs, birds and other big animals lie down the right way up
  { const hw = w / z * 0.4, gy = Math.round(e.y) + 1, cx = e.x + 0.5, sup = d => SOLID[tAt(Math.floor(cx + d), gy)] || SOLID[tAt(Math.floor(cx + d), gy + 1)]; const L = sup(-hw), Q = sup(hw); if (L !== Q) for (let s = 0.25; s <= hw * 1.6; s += 0.25) { const m = L ? -s : s; if (sup(L ? hw - s : s - hw) || s + 0.25 > hw * 1.6) { x += m * z; break; } } } // never hanging over a drop
  ctx.save(); ctx.translate(x, foot - h / 2); ctx.scale(1, flip);
  ctx.drawImage(sp.cv, sp.x0, sp.y0, sp.x1 - sp.x0, sp.y1 - sp.y0, -w / 2, -h / 2, w, h); ctx.restore();
  if (f < 0.95) { ctx.fillStyle = 'rgba(70,52,40,.7)'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(x + (hash(e.id, i, 61) - 0.5) * w * 1.1, foot - z * 0.05, z * 0.05, 0, TAU); ctx.fill(); } }
}
const LINEZ = 18, LINE_OWN = new Set(['raider', 'guard', 'rqueen', 'rmajor', 'anteater']); // red ants are drawn like your own ants, at their real size, and the anteater's fur looks best as it is
function drawCreature(c, x, y, z) {
  if (c.kind === 'worm') { drawWorm(c, z); return; }
  if (c.kind === 'centipede') { artCentipede(c, z); if (c.hp < c.maxHp && z > 8) { const hy = wsy(c.py) - z * 0.4; ctx.fillStyle = '#300'; ctx.fillRect(x - z, hy, z * 2, 3); ctx.fillStyle = '#ff5b5b'; ctx.fillRect(x - z, hy, z * 2 * Math.max(0, c.hp) / c.maxHp, 3); barNum(x, hy, c.hp, c.maxHp); } return; }
  const k = c.kind, flip = Math.cos(c.ang) < 0 ? -1 : 1;
  const cs = CSIZE[k];
  // a big ground animal standing at a ledge is drawn shifted back onto the ground, not hanging over the drop
  if (cs && cs[1] && (k === 'frog' || k === 'spider' || k === 'beetle')) {
    const hw = cs[0] * 0.42, gy = Math.round(c.py) + 1, cx0 = c.px + 0.5, sup = dx => SOLID[tAt(Math.floor(cx0 + dx), gy)] || SOLID[tAt(Math.floor(cx0 + dx), gy + 1)];
    let sh = 0;
    if (!sup(hw) && sup(-hw)) { for (let s = 0.25; s <= hw * 1.6; s += 0.25) { sh = -s; if (sup(hw - s)) break; } }
    else if (!sup(-hw) && sup(hw)) { for (let s = 0.25; s <= hw * 1.6; s += 0.25) { sh = s; if (sup(-hw + s)) break; } }
    c.dsh = (c.dsh || 0) + (sh - (c.dsh || 0)) * 0.2; x += c.dsh * z;
  }
  ctx.save(); ctx.translate(x, y);
  const sr = SEL_RING[k] || [0.6, 0]; c._sx = x; c._sy = y; c._sr = cs ? Math.max(0.9, cs[0] * sr[0]) * z : z * 0.9; c._st = S.t;
  if (cs && k !== 'anteater' && k !== 'centipede') { const onGround = cs[1] && !(k === 'spider' || k === 'caterpillar' || k === 'beetle' || k === 'frog') ? 0 : cs[1]; if (onGround) c._sy = y + z * 0.5 - onGround * cs[0] * z + sr[1] * cs[0] * z; if (onGround) ctx.translate(0, z * 0.5 - onGround * cs[0] * z); ctx.scale(cs[0], cs[0]); if (k === 'caterpillar' && c.t0 !== undefined) { const g = clamp(0.45 + 0.55 * (S.t - c.t0) / (DAY * 2.4), 0.45, 1); ctx.translate(0, z * 0.36 * (1 - g)); ctx.scale(g, g); } }
  // Outlines have a thinnest width, in pixels. Big animals are drawn small and stretched up, which stretched those lines too, so from far away
  // they turned into thick black bands. Zoomed out, paint them larger and shrink them instead: the lines shrink along with the animal.
  const z1 = z; { const want = LINEZ * (cs ? Math.max(1, cs[0]) / 1.6 : 1); if (z < want && !LINE_OWN.has(k)) { const m = want / z; ctx.scale(1 / m, 1 / m); z *= m; } }
  const walk = Math.sin(S.t * 14 + c.id);
  if (typeof RIG !== 'undefined' && RIG[k]) { ctx.scale(flip, 1); rigDraw(k, c, z, flip);
  } else if (k === 'spider') { ctx.scale(flip, 1); artSpider(c, z);
  } else if (k === 'antlion') { artAntlion(c, z);
  } else if (k === 'frog') { ctx.scale(flip, 1); artFrog(c, z);
  } else if (k === 'jumper') { ctx.scale(flip, 1); artJumper(c, z);
  } else if (k === 'ladybug') { if (!window.bugPerched || !bugPerched(c)) ctx.translate(0, Math.sin(S.t * 4 + c.id) * z * 0.12); ctx.scale(flip, 1); artLadybug(c, z);
  } else if (k === 'caterpillar') { c._flip = flip; ctx.scale(flip, 1); artCaterpillar(c, z);
  } else if (typeof ART2 !== 'undefined' && ART2[k]) { ctx.scale(flip, 1); ART2[k](c, z);
  } else if (k === 'dragonfly') { ctx.scale(flip, 1); artDragonfly(c, z);
  } else if (k === 'bee') { ctx.scale(flip, 1); artBee(c, z);
  } else if (k === 'chrysalis') { artChrysalis(c, z);
  } else if (k === 'butterfly') { ctx.scale(flip, 1); artButterfly(c, z);
  } else if (k === 'springtail') { ctx.scale(flip, 1); artSpringtail(c, z);
  } else if (k === 'termite' || k === 'tsoldier') { ctx.scale(flip, 1); artTermite(c, z, k === 'tsoldier');
  } else if (k === 'beetle') { drawBeetle(c, z, flip);
  } else if (k === 'anteater') { drawAnteater(c, z);
  } else if (k === 'raider' || k === 'guard' || k === 'rqueen' || k === 'rmajor') {
    ctx.restore();
    const o = { px: c.px, py: c.py, x: c.x, y: c.y, ox: c.ox, oy: c.oy, ang: c.ang, caste: k === 'rqueen' ? 'queen' : 'soldier', big: k === 'rmajor' ? 1.5 : 1, enemy: true, path: c.path, pi: c.pi, id: c.id, carry: c.carry, hp: c.hp, maxHp: c.maxHp };
    drawAnt(o); c.ox = o.ox; c.oy = o.oy;
    return;
  }
  ctx.restore(); z = z1;
  const hb = csz(c) * (c.kind === 'anteater' ? 1.6 : 1), hy = y - z * (0.4 + 0.55 * hb);
  if (c.hp < c.maxHp && z > 8 && !(c.sky && c.maxHp > 100)) { ctx.fillStyle = '#300'; ctx.fillRect(x - z * 0.5 * hb, hy, z * hb, 3); ctx.fillStyle = '#ff5b5b'; ctx.fillRect(x - z * 0.5 * hb, hy, z * hb * Math.max(0, c.hp) / c.maxHp, 3); barNum(x, hy, c.hp, c.maxHp); }
}

function drawFx() {
  const z = cam.z;
  ctx.textAlign = 'center';
  for (const f of S.fx) {
    if (f.tongue) { ctx.strokeStyle = '#ff6b8a'; ctx.lineWidth = z * 0.15; ctx.beginPath(); ctx.moveTo(wsx(f.x + 0.5), wsy(f.y - 0.5)); ctx.lineTo(wsx(f.x2 + 0.5), wsy(f.y2 + 0.5)); ctx.stroke(); continue; }
    if (f.bird) { const p = 1 - f.t / 1.2, bx = wsx(f.x + 0.5) + (p - 0.5) * 200, by = wsy(f.y) - Math.abs(0.5 - p) * 200;
      ctx.fillStyle = '#333a4a'; ctx.beginPath(); ctx.moveTo(bx - 30, by - 8); ctx.quadraticCurveTo(bx, by - 30 * Math.sin(S.t * 20), bx + 30, by - 8); ctx.quadraticCurveTo(bx, by + 6, bx - 30, by - 8); ctx.fill(); continue; }
    ctx.font = '700 13px Gluten, Nunito, sans-serif'; ctx.globalAlpha = Math.min(1, f.t);
    ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillText(f.txt, wsx(f.x + 0.5) + 1, wsy(f.y - (1.4 - f.t)) + 1);
    ctx.fillStyle = f.col; ctx.fillText(f.txt, wsx(f.x + 0.5), wsy(f.y - (1.4 - f.t))); ctx.globalAlpha = 1;
  }
}

function drawWeatherAndNight(tx0, tx1) {
  const t = tod();
  let dark = 0;
  if (t > 0.62 && t < 0.72) dark = (t - 0.62) / 0.1 * 0.4; else if (t >= 0.72) dark = 0.4; if (t < 0.08) dark = (1 - t / 0.08) * 0.4;
  if (dark > 0 && !LNightDone) {
    ctx.fillStyle = `rgba(10,15,50,${dark.toFixed(2)})`;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(CW, 0);
    for (let x = tx1; x >= tx0; x--) { ctx.lineTo(wsx(x + 1), wsy(landTop(x))); ctx.lineTo(wsx(x), wsy(landTop(x))); }
    ctx.closePath(); ctx.fill();
  }
  if (S.wind) { // leaves tumbling past on a windy day
    const se = season(), cols = se === 2 ? ['#d8402c', '#e8a33a', '#b5531c'] : ['#5aa83c', '#86d65e', '#3d8a2c'];
    for (let i = 0; i < 34; i++) { const sp = 140 + hash(i, 5, 9) * 160, x = wrapX(hash(i, 1, 9) * (CW + 80) + S.t * sp * S.wind.dir), y = wrapY(hash(i, 2, 9) * (CHh + 80)) + Math.sin(S.t * 3 + i) * 20;
      const wx = Math.floor((x - CW / 2) / cam.z + cam.x), wy = (y - CHh / 2) / cam.z + cam.y; if (wy > landTop(wx)) continue;
      { const wt = waterTopAt(wx); if (wt !== null && wy > wt) continue; } // leaves stop at the water: they float there instead
      ctx.save(); ctx.translate(x, y); ctx.rotate(S.t * 5 + i); ctx.fillStyle = cols[i % 3]; ctx.beginPath(); ctx.ellipse(0, 0, Math.max(2, cam.z * 0.3), Math.max(1, cam.z * 0.14), 0, 0, 7); ctx.fill(); ctx.restore(); }
  }
  if (S.rain) drawRainNow(tx0, tx1); // weather.js
}
function drawSelection() {
  if (S.ping && S.ping.t > 0) { // where a tapped alert happened
    const p = S.ping, x = wsx(p.x + 0.5), y = wsy(p.y + 0.5), k = (2.5 - p.t) % 0.8 / 0.8; p.t -= 1 / 60;
    ctx.strokeStyle = `rgba(255,236,120,${(1 - k).toFixed(2)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, cam.z * (0.6 + k * 2.4), 0, 7); ctx.stroke();
  }
  const s = S.sel; if (!s || s.dead) return;
  // big animals are drawn larger and lifted onto the ground, so ring where the picture actually is
  const vis = s._st === S.t && s._sx !== undefined, x = vis ? s._sx : wsx(s.px + 0.5), y = vis ? s._sy : wsy(s.py + 0.5), rr = vis ? s._sr : cam.z * 0.9;
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, rr + Math.sin(S.t * 5) * 2, 0, 7); ctx.stroke();
  if (s.path && s.pi < s.path.length) { ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(x, y);
    for (let i = s.pi; i < s.path.length; i++) ctx.lineTo(wsx(KX(s.path[i]) + 0.5), wsy(KY(s.path[i]) + 0.5)); ctx.stroke(); ctx.setLineDash([]); }
}
// how full a storage room is: everything held in its tiles against what they can hold
function roomFill(L) { let u = 0; for (const k of L.keys) u += itemTotal(k); const cap = ROOMS[L.r].cap * L.keys.length; return { u, cap, p: cap ? clamp(u / cap, 0, 1) : 0 }; }
// where the floor of a room opens into a tunnel below, a heap can't sit in mid-air: it slumps away from the hole
function holeFactor(cols, wx) { let f = 1; for (const [x, c] of cols) { if (SOLID[getT(x, c.b + 1)]) continue; const d = Math.abs(wx - (x + 0.5)); f = Math.min(f, clamp((d - 0.45) / 1.1, 0, 1)); } return f; }
function drawSpill(cols, z, code, mid) { for (const [x, c] of cols) { if (SOLID[getT(x, c.b + 1)]) continue; const near = cols.has(x - 1) || cols.has(x + 1); if (!near) continue; // a few pieces tumbling down the opening
  for (let i = 0; i < 3; i++) { const u = (S.t * 0.5 + i / 3 + hash(x, i, 981) * 0.3) % 1, px = wsx(x + 0.3 + hash(x, i, 982) * 0.4 + Math.sin(u * 6 + i) * 0.05), py = wsy(c.b + 0.9 + u * 1.6); ctx.globalAlpha = Math.sin(u * Math.PI) * 0.9; if (mid) { ctx.fillStyle = i % 2 ? '#b8a27a' : '#3e3328'; ctx.beginPath(); ctx.ellipse(px, py, z * 0.06, z * 0.04, u * 6, 0, TAU); ctx.fill(); } else drawItem(code, px, py, z * 0.1); } ctx.globalAlpha = 1; } }
// food rooms are one room too: everything stored settles into sorted heaps across the floor (sugar, meat, seeds...)
const PILE_ROOMS = { store: 1, granary: 1, barn: 1, queen: 1 };
// gardens are grown, not piled: a fungus garden is one spongy fungus comb with leaf bits worked in; a glow garden is a bed of glowing mushrooms
const GARDEN_ROOMS = { garden: 1, glow: 1 };
function drawGardenRoom(L, z) {
  const f = roomFill(L), glow = L.r === 'glow', p = glow ? 0.1 + f.p * 0.12 : Math.max(0.12, f.p * 0.9), hs = heapShape(L, p, glow ? 0.25 : 1.6); if (!hs) return;
  const pts = hs.pts, H = (a, b) => hash(L.x * 31 + a, b, 931), t = S.t;
  const path = () => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][2]); for (const q of pts) ctx.lineTo(q[0], q[1]); for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(pts[i][0], pts[i][2]); ctx.closePath(); };
  ctx.save(); path();
  if (!glow) {
    const gr = ctx.createLinearGradient(0, hs.yTop, 0, hs.yBot); gr.addColorStop(0, '#f6efdc'); gr.addColorStop(0.55, '#ddcfae'); gr.addColorStop(1, '#a8946a'); ctx.fillStyle = gr; ctx.fill(); ctx.clip();
    const area = (hs.span) * (hs.yBot - hs.yTop) / z, n = Math.min(500, Math.round(area * (z > 20 ? 60 : 24)));
    for (let i = 0; i < n; i++) { const q = pts[Math.floor(H(i, 1) * pts.length)], y = q[1] + H(i, 2) * (q[2] - q[1]), x = q[0] + (H(i, 3) - 0.5) * z * 0.25, rr = z * (0.03 + H(i, 4) * 0.05); // the sponge: cells and holes
      ctx.fillStyle = 'rgba(255,252,240,.55)'; ctx.beginPath(); ctx.arc(x - rr * 0.3, y - rr * 0.3, rr * 1.15, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(110,88,52,.42)'; ctx.beginPath(); ctx.ellipse(x, y, rr, rr * 0.75, 0, 0, 7); ctx.fill(); }
    for (let i = 0; i < Math.round(hs.span * 6); i++) { const q = pts[Math.floor(H(i, 5) * pts.length)], y = q[1] + H(i, 6) * (q[2] - q[1]) * 0.9, x = q[0], s = z * (0.08 + H(i, 7) * 0.08); // chewed leaf bits the ants mulched in
      ctx.fillStyle = ['#6f8a34', '#8aa040', '#a89a3a', '#5a7428'][i % 4]; ctx.save(); ctx.translate(x, y); ctx.rotate(H(i, 8) * 6); ctx.beginPath(); ctx.moveTo(-s, 0); ctx.quadraticCurveTo(0, -s * 0.8, s, 0); ctx.quadraticCurveTo(0, s * 0.5, -s, 0); ctx.fill(); ctx.restore(); }
    ctx.restore();
    // the crop: clusters of tiny white swollen tips on top, and fuzzy threads
    for (let i = 0; i < pts.length; i += 2) { const q = pts[i]; if (q[2] - q[1] < z * 0.12) continue;
      if (z >= 10) { ctx.strokeStyle = 'rgba(255,255,250,.55)'; ctx.lineWidth = 1; for (let k = 0; k < 2; k++) { const a = -Math.PI / 2 + (H(i, 20 + k) - 0.5) * 1.6, l = z * (0.06 + H(i, 22 + k) * 0.08); ctx.beginPath(); ctx.moveTo(q[0], q[1]); ctx.lineTo(q[0] + Math.cos(a) * l, q[1] + Math.sin(a) * l); ctx.stroke(); } }
      if (H(i, 30) < 0.45) for (let k = 0; k < 3; k++) { const x = q[0] + (k - 1) * z * 0.05, y = q[1] - z * (0.03 + (k % 2) * 0.03); ctx.fillStyle = '#fffdf4'; ctx.beginPath(); ctx.arc(x, y, z * 0.035, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(180,160,120,.5)'; ctx.beginPath(); ctx.arc(x + z * 0.012, y + z * 0.012, z * 0.014, 0, 7); ctx.fill(); } }
    path(); ctx.strokeStyle = 'rgba(120,100,64,.5)'; ctx.lineWidth = Math.max(1, z * 0.025); ctx.stroke();
    return;
  }
  // glow garden: a dark bed of rotting wood and mycelium, mushrooms rising from it
  const gb = ctx.createLinearGradient(0, hs.yTop, 0, hs.yBot); gb.addColorStop(0, '#3a2e22'); gb.addColorStop(1, '#1e160e'); ctx.fillStyle = gb; ctx.fill(); ctx.clip();
  ctx.strokeStyle = 'rgba(170,255,225,.35)'; ctx.lineWidth = 1; for (let i = 0; i < Math.round(hs.span * 5); i++) { const q = pts[Math.floor(H(i, 40) * pts.length)], y = q[1] + (q[2] - q[1]) * H(i, 41), l = z * (0.2 + H(i, 42) * 0.4); ctx.beginPath(); ctx.moveTo(q[0] - l, y); ctx.quadraticCurveTo(q[0], y - z * 0.06, q[0] + l, y + z * 0.03); ctx.stroke(); } // mycelium threads
  ctx.restore();
  const grow = 0.55 + f.p * 0.6, shrooms = [];
  for (let i = 0; i < pts.length; i += 3) { const q = pts[i]; if (q[2] - q[1] < z * 0.04 && H(i, 50) < 0.5) continue; const n = 1 + Math.floor(H(i, 51) * 3);
    for (let k = 0; k < n; k++) { const h = z * (0.32 + H(i, 52 + k) * 0.6) * grow * (k ? 0.65 : 1), cr = z * (0.13 + H(i, 56 + k) * 0.14) * (0.7 + grow * 0.4) * (k ? 0.75 : 1); shrooms.push([q[0] + (k - (n - 1) / 2) * z * 0.12 + (H(i, 60 + k) - 0.5) * z * 0.06, q[1] + z * 0.02, h, cr, (H(i, 64 + k) - 0.5) * 0.5, i * 7 + k]); } }
  shrooms.sort((a, b) => b[2] - a[2]); // tall ones behind
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const [x, y, h, cr, lean, id] of shrooms) if (cr > z * 0.1) { const pul = 0.75 + 0.25 * Math.sin(t * 1.6 + id), hx = x + lean * h, hy = y - h, g = ctx.createRadialGradient(hx, hy, 0, hx, hy, cr * 4.5); g.addColorStop(0, `rgba(80,255,200,${(0.16 * pul).toFixed(3)})`); g.addColorStop(1, 'rgba(80,255,200,0)'); ctx.fillStyle = g; ctx.fillRect(hx - cr * 4.5, hy - cr * 4.5, cr * 9, cr * 9); }
  ctx.restore();
  for (const [x, y, h, cr, lean, id] of shrooms) { const hx = x + lean * h, hy = y - h, pul = 0.8 + 0.2 * Math.sin(t * 1.6 + id);
    ctx.strokeStyle = '#cfeee0'; ctx.lineWidth = Math.max(1, cr * 0.32); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x, y - h * 0.5, hx, hy); ctx.stroke(); // stem
    ctx.fillStyle = 'rgba(40,110,90,.85)'; ctx.beginPath(); ctx.ellipse(hx, hy + cr * 0.08, cr * 0.95, cr * 0.26, lean * 0.4, 0, Math.PI); ctx.fill(); // gills underneath
    const cg = ctx.createRadialGradient(hx - cr * 0.25, hy - cr * 0.35, cr * 0.05, hx, hy - cr * 0.1, cr); cg.addColorStop(0, '#f2fff8'); cg.addColorStop(0.45, `rgba(130,255,210,${pul.toFixed(2)})`); cg.addColorStop(1, '#1e9a78');
    ctx.fillStyle = cg; ctx.beginPath(); ctx.ellipse(hx, hy, cr, cr * 0.72, lean * 0.4, Math.PI, 0); ctx.quadraticCurveTo(hx, hy + cr * 0.18, hx - cr, hy); ctx.fill();
    if (cr > z * 0.1) { ctx.fillStyle = 'rgba(255,255,255,.7)'; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(hx + (H(id, 70 + k) - 0.5) * cr * 1.2, hy - cr * (0.2 + H(id, 74 + k) * 0.35), cr * 0.08, 0, 7); ctx.fill(); } } } // pale spots
  if (z >= 10) { ctx.fillStyle = 'rgba(190,255,230,.8)'; for (let i = 0; i < Math.round(hs.span * 2); i++) { const u = (t * 0.06 + H(i, 80)) % 1, x = pts[0][0] + H(i, 81) * (pts[pts.length - 1][0] - pts[0][0]) + Math.sin(t + i) * z * 0.1, y = hs.yBot - u * z * 2.2; ctx.globalAlpha = Math.sin(u * Math.PI) * 0.8; ctx.beginPath(); ctx.arc(x, y, z * 0.025, 0, 7); ctx.fill(); } ctx.globalAlpha = 1; } // drifting spores
}
function heapShape(L, p, peak) {
  const cols = new Map(); let nAir = 0; for (const k of L.keys) { const x = KX(k), y = KY(k); if (getT(x, y) !== T.AIR) continue; nAir++; const c = cols.get(x); if (!c) cols.set(x, { b: y, t: y }); else { if (y > c.b) c.b = y; if (y < c.t) c.t = y; } }
  const xs = [...cols.keys()].sort((a, b) => a - b); if (!xs.length) return null;
  const x0 = xs[0], x1 = xs[xs.length - 1], span = x1 - x0 + 1, vol = p * nAir;
  const depthAt = (x, lv) => { const c = cols.get(x); return c ? clamp(c.b + 1 - lv, 0, c.b - c.t + 1) : 0; };
  let lo = Math.min(...xs.map(x => cols.get(x).t)), hi = Math.max(...xs.map(x => cols.get(x).b)) + 1;
  for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; let v = 0; for (const x of xs) v += depthAt(x, m); if (v > vol) lo = m; else hi = m; }
  const lv = (lo + hi) / 2, pts = [];
  for (let i = 0; i <= span * 4; i++) { const wx = x0 + i / 4, cx = Math.min(x1, Math.floor(wx)), c = cols.get(cx); if (!c) continue;
    const u = (wx - x0) / span, mound = Math.pow(Math.sin(Math.PI * u), 0.7) * Math.min(peak, p * 2 + 0.15), lump = (hash(Math.floor(wx * 3), L.x, 921) - 0.5) * 0.12;
    const top = clamp(lv - mound + lump, c.t, c.b + 1), edge = sstep(0, 1, Math.min(u * span / 1.6, (1 - u) * span / 1.6));
    pts.push([wsx(wx), wsy(c.b + 1 - (c.b + 1 - top) * edge), wsy(c.b + 1), wx]); }
  if (pts.length < 2) return null;
  return { pts, x0, x1, span, yTop: Math.min(...pts.map(q => q[1])), yBot: Math.max(...pts.map(q => q[2])) };
}
function drawStoreRoom(L, z) {
  const f = roomFill(L); if (f.u <= 0) return;
  const cnt = {}; for (const k of L.keys) { const o = S.items.get(k); if (o) for (const c in o) if (o[c] > 0 && c !== 'c' && c !== 'w') cnt[c] = (cnt[c] || 0) + o[c]; }
  const order = ['s', 'p', 'e', 'f', 'l', 'd'].filter(c => cnt[c]).concat(Object.keys(cnt).filter(c => !['s', 'p', 'e', 'f', 'l', 'd'].includes(c)));
  const tot = order.reduce((a, c) => a + cnt[c], 0); if (!tot) return;
  // floor and ceiling of each column, and the level the stored food reaches
  const cols = new Map(); let nAir = 0; for (const k of L.keys) { const x = KX(k), y = KY(k); if (getT(x, y) !== T.AIR) continue; nAir++; const c = cols.get(x); if (!c) cols.set(x, { b: y, t: y }); else { if (y > c.b) c.b = y; if (y < c.t) c.t = y; } }
  const xs = [...cols.keys()].sort((a, b) => a - b); if (!xs.length) return;
  const x0 = xs[0], x1 = xs[xs.length - 1], span = x1 - x0 + 1, fillP = Math.max(0.1, f.p);
  const tint = { s: ['#f0b23a', '#8a5208'], p: ['#e07a7a', '#6a2222'], e: ['#d4b484', '#6a4a26'], f: ['#f2eadb', '#9a8a6a'], l: ['#86c04a', '#33601a'], d: ['#a07858', '#4a3020'] };
  let acc = 0; const zones = order.map(c => { const a = acc / tot; acc += cnt[c]; return { c, a, b: acc / tot }; });
  for (const Z of zones) {
    // each kind of food makes its own rounded heap, as tall as its share of the room allows
    const za = x0 + Z.a * span - (Z.a > 0 ? 0.25 : 0), zb = x0 + Z.b * span + (Z.b < 1 ? 0.25 : 0), zw = zb - za, share = (cnt[Z.c] / tot) * fillP * nAir, pts = [];
    const hMax = Math.max(0.35, share / Math.max(0.6, zw) * 1.3);
    // the floor under a heap is smoothed between column centers, so a stepped floor gives a sloping heap, not pink stairs
    // on a stepped or sloping floor, find the level this much food reaches when it slides to the low end, like sand
    let lvZ = null; { const zc = []; for (let x = Math.floor(za); x <= Math.floor(zb - 0.01); x++) { const c = cols.get(clamp(x, x0, x1)); if (c) zc.push(c); }
      if (zc.length && Math.max(...zc.map(c => c.b)) - Math.min(...zc.map(c => c.b)) >= 1) { const vol = Math.max(0.3, share * (zc.length / Math.max(1, zw))); let lo = Math.min(...zc.map(c => c.t)), hi = Math.max(...zc.map(c => c.b)) + 1;
        for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; let v = 0; for (const c of zc) v += clamp(c.b + 1 - m, 0, (c.b + 1 - c.t) * 0.8); if (v > vol) lo = m; else hi = m; } lvZ = (lo + hi) / 2; } }
    const colAt = wx => { const xa = Math.floor(wx - 0.5), f = wx - 0.5 - xa, A = cols.get(clamp(xa, x0, x1)), B = cols.get(clamp(xa + 1, x0, x1)), P = A || B, Q = B || A; if (!P) return null; return { b: P.b + (Q.b - P.b) * f, t: P.t + (Q.t - P.t) * f, cb: (cols.get(clamp(Math.floor(wx), x0, x1)) || P).b }; };
    for (let i = 0; i <= Math.ceil(zw * 5); i++) { const wx = za + (i / Math.ceil(zw * 5)) * zw, c = colAt(wx); if (!c) continue;
      const u = (wx - za) / zw, bump = Math.pow(Math.sin(Math.PI * u), 0.75), lump = (hash(Math.floor(wx * 4), L.x, 971) - 0.5) * 0.14 + Math.sin(wx * 3.1 + L.x) * 0.05;
      const room = (c.b + 1 - c.t) * 0.8, hf = holeFactor(cols, wx); let h = room * Math.tanh(hMax * bump / room) * hf;
      if (lvZ !== null) h = Math.min(room, Math.max(0, c.b + 1 - lvZ) + bump * 0.35 * Math.min(1, Math.max(0, c.b + 1 - lvZ) * 2)) * hf; // uneven floor: it settles into the low end, with a soft mound on top
      const top = c.b + 1 - Math.max(0, (h + lump * bump * (h > 0.05 ? 1 : 0)) * (hf > 0 ? 1 : 0)); // a soft dome, never a flat slab, slumping away from openings
      pts.push([wsx(wx), wsy(top), wsy(c.b + 1), c.cb, wx, top < c.b + 1 - 0.04]); }
    if (pts.length < 2) continue;
    { const tops = pts.map(q => q[1]); for (let i = 0; i < pts.length; i++) { if (!pts[i][5]) { pts[i][1] = pts[i][2]; continue; } let s = 0, n = 0; for (let j = Math.max(0, i - 2); j <= Math.min(pts.length - 1, i + 2); j++) if (pts[j][5]) { s += tops[j]; n++; } pts[i][1] = Math.min(pts[i][2], s / n); } } // round off the crest; bare floor stays bare
    for (const q of pts) { const ck = K(Math.floor(q[4]), q[3]), top = (q[1] - CHh / 2) / z + cam.y, prev = S._crest.get(ck); if (prev === undefined || top < prev) S._crest.set(ck, top); }
    const yTop = Math.min(...pts.map(q => q[1])), yBot = Math.max(...pts.map(q => q[2])), col = tint[Z.c] || ['#a08060', '#4a3020'];
    ctx.save(); ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][2]); for (const q of pts) ctx.lineTo(q[0], q[1]); for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(pts[i][0], pts[i][2]); ctx.closePath();
    const g = ctx.createLinearGradient(0, yTop, 0, yBot); g.addColorStop(0, col[0]); g.addColorStop(1, col[1]); ctx.fillStyle = g; ctx.fill(); ctx.clip();
    const area = (pts[pts.length - 1][0] - pts[0][0]) * (yBot - yTop) / (z * z), n = Math.min(220, Math.max(5, Math.round(Math.min(cnt[Z.c] * 2.5, area * 9) * (z >= 16 ? 1 : 0.6))));
    for (let i = 0; i < n; i++) { const u = hash(i, L.x + Z.c.charCodeAt(0), 951), v = Math.sqrt(hash(L.y, i + Z.c.charCodeAt(0) * 7, 952)); drawItem(Z.c, pts[0][0] + (pts[pts.length - 1][0] - pts[0][0]) * u, yTop + (yBot - yTop) * v, z * 0.12); }
    const sh = ctx.createLinearGradient(pts[0][0], 0, pts[pts.length - 1][0], 0); sh.addColorStop(0, 'rgba(255,240,210,.14)'); sh.addColorStop(0.5, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.25)'); ctx.fillStyle = sh; ctx.fillRect(pts[0][0], yTop, pts[pts.length - 1][0] - pts[0][0], yBot - yTop);
    ctx.restore();
    ctx.strokeStyle = 'rgba(40,24,10,.35)'; ctx.lineWidth = Math.max(1, z * 0.03); ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (const q of pts) ctx.lineTo(q[0], q[1]); ctx.stroke();
    // whole pieces along the crest so the top looks heaped, not cut off
    for (let k = 1; k < pts.length - 1; k += Math.max(1, Math.round(3 / Math.max(1, z / 14)))) { const q = pts[k]; if (q[2] - q[1] < z * 0.15) continue; drawItem(Z.c, q[0] + (hash(k, L.x, 961) - 0.5) * z * 0.12, q[1] + z * 0.03, z * 0.12); }
  }
  drawSpill(cols, z, order[0], false);
}
// a midden is one room: its trash settles into a single heap that rises from the floor as the room fills,
// higher in the middle like a real spoil pile, instead of a little pile in every square
function drawMiddenRoom(L, z) {
  const f = roomFill(L); if (f.u <= 0) return;
  let dead = 0; for (const k of L.keys) { const o = S.items.get(k); if (o && o.c) dead += o.c; }
  // the floor and ceiling of each column of the room
  const cols = new Map(); let nAir = 0; for (const k of L.keys) { const x = KX(k), y = KY(k); if (getT(x, y) !== T.AIR) continue; nAir++; const c = cols.get(x); if (!c) cols.set(x, { b: y, t: y }); else { if (y > c.b) c.b = y; if (y < c.t) c.t = y; } }
  const xs = [...cols.keys()].sort((a, b) => a - b); if (!xs.length) return;
  const x0 = xs[0], x1 = xs[xs.length - 1], span = x1 - x0 + 1, vol = f.p * nAir;
  // find the level that holds this much trash, then mound it toward the middle
  const depthAt = (x, lv) => { const c = cols.get(x); return c ? clamp(c.b + 1 - lv, 0, c.b - c.t + 1) : 0; };
  let lo = Math.min(...xs.map(x => cols.get(x).t)), hi = Math.max(...xs.map(x => cols.get(x).b)) + 1;
  for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; let v = 0; for (const x of xs) v += depthAt(x, m); if (v > vol) lo = m; else hi = m; }
  const lv = (lo + hi) / 2, pts = [];
  for (let i = 0; i <= span * 4; i++) { const wx = x0 + i / 4, cx = Math.min(x1, Math.floor(wx)), c = cols.get(cx); if (!c) continue;
    const u = (wx - x0) / span, mound = Math.pow(Math.sin(Math.PI * u), 0.7) * Math.min(0.75, f.p * 2 + 0.15), lump = (hash(Math.floor(wx * 3), L.x, 921) - 0.5) * 0.12;
    // ceiling and floor are blended between neighboring columns, so a full heap meets a sloping ceiling or floor in a smooth line, not a staircase of tile edges
    const lerpC = (key, d) => { const xa = Math.floor(wx - 0.5), fr = wx - 0.5 - xa, A = cols.get(xa), B = cols.get(xa + 1); const va = A ? A[key] : c[key], vb = B ? B[key] : c[key]; return va + (vb - va) * fr + d; };
    const ct = lerpC('t', 0.12), cb = lerpC('b', 1);
    const top = clamp(lv - mound + lump, ct, cb), edge = sstep(0, 1, Math.min(u * span / 1.6, (1 - u) * span / 1.6));
    pts.push([wsx(wx), wsy(cb - (cb - top) * edge * holeFactor(cols, wx)), wsy(cb)]); }
  if (pts.length < 2) return;
  drawSpill(cols, z, 'w', true);
  ctx.save();
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][2]); for (const p of pts) ctx.lineTo(p[0], p[1]); for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(pts[i][0], pts[i][2]); ctx.closePath(); // the bottom follows the real floor
  const yTop = Math.min(...pts.map(p => p[1])), yBot = Math.max(...pts.map(p => p[2]));
  const g = ctx.createLinearGradient(0, yTop, 0, yBot); g.addColorStop(0, '#a89070'); g.addColorStop(1, '#5e4e3a'); ctx.fillStyle = g; ctx.fill();
  ctx.clip();
  // husks, crumbs, leaf scraps and grit spread through the whole heap
  const n = Math.min(260, Math.round(f.u * 2.6));
  for (let i = 0; i < n; i++) { const u = hash(i, L.x, 931), v = hash(L.y, i, 932), px = wsx(x0 + u * span), py = yTop + (yBot - yTop) * v, r = z * (0.035 + hash(i, 3, 933) * 0.05), c = hash(i, 4, 934);
    ctx.fillStyle = c < 0.3 ? '#b8a27a' : c < 0.6 ? '#3e3328' : c < 0.75 ? '#cdbb90' : c < 0.9 ? '#5f6a42' : '#7a3a26';
    ctx.beginPath(); if (c < 0.5) ctx.ellipse(px, py, r * 1.5, r * 0.8, u * 6, 0, TAU); else { ctx.moveTo(px - r, py + r * 0.5); ctx.lineTo(px, py - r); ctx.lineTo(px + r * 1.1, py + r * 0.3); } ctx.fill(); }
  // shading on the right flank and a lit crest
  const sh = ctx.createLinearGradient(pts[0][0], 0, pts[pts.length - 1][0], 0); sh.addColorStop(0, 'rgba(255,240,210,.10)'); sh.addColorStop(0.55, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.22)'); ctx.fillStyle = sh; ctx.fillRect(pts[0][0], yTop, pts[pts.length - 1][0] - pts[0][0], yBot - yTop);
  ctx.restore();
  ctx.strokeStyle = 'rgba(40,28,16,.55)'; ctx.lineWidth = Math.max(1, z * 0.04); ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (const p of pts) ctx.lineTo(p[0], p[1]); ctx.stroke();
  // the dead lie on top of the pile, a few at most
  for (let i = 0; i < Math.min(dead, 4); i++) { const p = pts[Math.floor((0.2 + 0.6 * hash(i, L.x, 941)) * (pts.length - 1))]; drawItem('c', p[0], p[1] - z * 0.06, z * 0.1); }
}
function computeRoomLabels() {
  const seenK = new Set(), out = [];
  for (const [k, r] of S.rooms) {
    if (seenK.has(k)) continue;
    const q = [k], keys = []; seenK.add(k); let sx = 0, sy = 0, n = 0, miny = 1e9;
    while (q.length) { const c = q.pop(), x = KX(c), y = KY(c); keys.push(c); sx += x; sy += y; n++; if (y < miny) miny = y;
      for (const [dx, dy] of N4) { const nk = K(x + dx, y + dy); if (!seenK.has(nk) && S.rooms.get(nk) === r) { seenK.add(nk); q.push(nk); } } }
    out.push({ r, x: Math.round(sx / n), y: miny - 0.15, n, keys });
  }
  S.roomLabels = out;
}

// ---------- late game drawing ----------
function drawBuilds(tx0, tx1, ty0, ty1) {
  const z = cam.z, vis = (x, y) => x >= tx0 && x <= tx1 && y >= ty0 && y <= ty1;
  // ant highways: a warm, packed trail with little scent dashes flowing along it
  if (S.hw && S.hw.size) {
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(255,190,70,.5)'; ctx.lineWidth = Math.max(2, z * 0.26); ctx.beginPath();
    for (const k of S.hw) { const x = KX(k), y = KY(k); if (!vis(x, y)) continue;
      const cx = wsx(x + 0.5), cy = wsy(y + 0.62); let any = false;
      for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) if (S.hw.has(K(x + dx, y + dy))) { ctx.moveTo(cx, cy); ctx.lineTo(wsx(x + dx + 0.5), wsy(y + dy + 0.62)); any = true; }
      if (!any) { ctx.moveTo(cx - z * 0.2, cy); ctx.lineTo(cx + z * 0.2, cy); } }
    ctx.stroke();
    if (z >= 8) { ctx.fillStyle = 'rgba(255,240,170,.85)';
      for (const k of S.hw) { const x = KX(k), y = KY(k); if (!vis(x, y)) continue; const p = ((S.t * 1.6 + x * 0.37 + y * 0.21) % 1); ctx.beginPath(); ctx.arc(wsx(x + p), wsy(y + 0.62), Math.max(1, z * 0.05), 0, 7); ctx.fill(); } }
  }
  // silk lifts: a silk strand with a leaf platform riding up and down
  if (S.lift && S.lift.size) {
    ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = Math.max(1, z * 0.05); ctx.beginPath();
    for (const k of S.lift) { const x = KX(k), y = KY(k); if (!vis(x, y)) continue; ctx.moveTo(wsx(x + 0.5), wsy(y)); ctx.lineTo(wsx(x + 0.5), wsy(y + 1)); }
    ctx.stroke();
    for (const k of S.lift) { const x = KX(k), y = KY(k); if (!vis(x, y) || S.lift.has(K(x, y - 1))) continue;
      let n = 1; while (n < 60 && S.lift.has(K(x, y + n))) n++;
      ctx.fillStyle = '#f2f2f2'; ctx.beginPath(); ctx.arc(wsx(x + 0.5), wsy(y + 0.1), z * 0.12, 0, 7); ctx.fill();
      const p = (Math.sin(S.t * 0.8 + x) * 0.5 + 0.5) * (n - 0.3);
      ctx.fillStyle = '#7cb342'; ctx.beginPath(); ctx.ellipse(wsx(x + 0.5), wsy(y + p + 0.2), z * 0.38, z * 0.1, 0, 0, 7); ctx.fill(); }
  }
  // weaver silk on braced ceilings: loose, uneven strands that sag from the soil and cross each other
  if (S.silk && S.silk.size && z >= 7) {
    ctx.lineCap = 'round';
    for (const k of S.silk) { const x = KX(k), y = KY(k); if (!vis(x, y)) continue; const b = wsy(y + 1);
      const nxt = S.silk.has(K(x + 1, y));
      for (let i = 0; i < 4; i++) { const h1 = hash(x, y * 7 + i, 41), h2 = hash(x, y * 7 + i, 42), h3 = hash(x, y * 7 + i, 43);
        const a = x + h1 * 0.7, span = 0.35 + h2 * (nxt ? 1.1 : 0.6), bx = Math.min(a + span, nxt ? x + 1.9 : x + 1), sag = (0.06 + h3 * 0.22) * (bx - a + 0.3);
        const ya = b + (hash(x, i, 44) - 0.5) * z * 0.08, yb = b + (hash(x + 1, i, 44) - 0.5) * z * 0.08;
        ctx.strokeStyle = `rgba(255,255,255,${(0.22 + h3 * 0.3).toFixed(2)})`; ctx.lineWidth = Math.max(0.6, z * (0.012 + h1 * 0.012));
        ctx.beginPath(); ctx.moveTo(wsx(a), ya); ctx.quadraticCurveTo(wsx((a + bx) / 2), Math.max(ya, yb) + z * sag, wsx(bx), yb); ctx.stroke(); }
      if (z >= 14) { ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = Math.max(0.5, z * 0.01); ctx.beginPath(); // a few short tie threads
        for (let i = 0; i < 2; i++) { const u = x + 0.15 + hash(x, y + i, 45) * 0.7; ctx.moveTo(wsx(u), b); ctx.lineTo(wsx(u + (hash(x, i, 46) - 0.5) * 0.3), b + z * (0.1 + hash(x, i, 47) * 0.12)); } ctx.stroke(); }
      if (z >= 20 && hash(x, y, 48) < 0.35) { ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.arc(wsx(x + 0.3 + hash(x, y, 49) * 0.4), b + z * 0.12, Math.max(0.8, z * 0.02), 0, 7); ctx.fill(); } // a dew bead caught in the silk
    }
  }
  // rock marked for chewing
  if (S.chews && S.chews.size) {
    ctx.strokeStyle = 'rgba(210,200,255,.95)'; ctx.fillStyle = 'rgba(180,170,255,.18)'; ctx.lineWidth = Math.max(1, z * 0.08); ctx.setLineDash([2, 3]);
    for (const k of S.chews) { const x = KX(k), y = KY(k); if (!vis(x, y)) continue; ctx.beginPath(); ctx.roundRect(wsx(x) + 1.5, wsy(y) + 1.5, z - 3, z - 3, z * 0.3); ctx.fill(); ctx.stroke(); }
    ctx.setLineDash([]);
  }
  // water wheels
  if (S.wheels) for (const w of S.wheels) { if (!vis(w.x, w.y)) continue;
    const cx = wsx(w.x + 0.5), cy = wsy(w.y + 0.5), r = z * 0.85;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(w.rot);
    ctx.strokeStyle = '#6d4c2f'; ctx.lineWidth = Math.max(1.5, z * 0.1); ctx.beginPath(); ctx.arc(0, 0, r * 0.75, 0, 7); ctx.stroke();
    ctx.fillStyle = '#a5784e';
    for (let i = 0; i < 8; i++) { ctx.rotate(Math.PI / 4); ctx.fillRect(-z * 0.06, -r, z * 0.12, r); ctx.fillRect(-z * 0.18, -r, z * 0.36, z * 0.2); }
    ctx.fillStyle = '#4e3420'; ctx.beginPath(); ctx.arc(0, 0, z * 0.16, 0, 7); ctx.fill();
    ctx.restore();
    if (w.spin && z >= 8) { ctx.fillStyle = 'rgba(190,235,255,.7)'; for (let i = 0; i < 3; i++) { const a = S.t * 4 + i * 2; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, z * 0.06, 0, 7); ctx.fill(); } }
  }
}
function drawGlow(tx0, tx1, ty0, ty1) {
  const z = cam.z, pts = [];
  for (const a of S.ants) if (a.caste === 'glow' && a.px >= tx0 && a.px <= tx1 && a.py >= ty0 && a.py <= ty1) pts.push([a.px + 0.5, a.py + 0.5, 3.2]);
  if (!pts.length) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const [x, y, r] of pts) { const g = ctx.createRadialGradient(wsx(x), wsy(y), 0, wsx(x), wsy(y), r * z);
    g.addColorStop(0, 'rgba(90,255,200,.28)'); g.addColorStop(1, 'rgba(90,255,200,0)'); ctx.fillStyle = g; ctx.fillRect(wsx(x) - r * z, wsy(y) - r * z, r * z * 2, r * z * 2); }
  ctx.restore();
}
function drawBeetle(c, z, flip) {
  ctx.scale(flip, 1);
  const bob = c.path ? Math.sin(S.t * 10 + c.id) * z * 0.03 : 0;
  // leaf cart behind
  ctx.fillStyle = '#7cb342'; ctx.beginPath(); ctx.ellipse(-z * 0.75, z * 0.18, z * 0.42, z * 0.18, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#33691e'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-z * 1.1, z * 0.18); ctx.lineTo(-z * 0.4, z * 0.18); ctx.stroke();
  if (c.load) for (let i = 0; i < Math.min(6, c.load.n); i++) drawItem(c.load.c, -z * 0.95 + (i % 3) * z * 0.2, z * 0.06 - Math.floor(i / 3) * z * 0.14, z * 0.08);
  ctx.strokeStyle = '#5d4037'; ctx.beginPath(); ctx.moveTo(-z * 0.35, z * 0.15); ctx.lineTo(-z * 0.15, z * 0.1); ctx.stroke();
  // beetle
  ctx.fillStyle = '#1e3a5f'; ctx.beginPath(); ctx.ellipse(z * 0.1, z * 0.08 + bob, z * 0.42, z * 0.3, 0, Math.PI, 0); ctx.lineTo(z * 0.52, z * 0.2); ctx.lineTo(-z * 0.32, z * 0.2); ctx.fill();
  ctx.strokeStyle = 'rgba(160,220,255,.6)'; ctx.lineWidth = Math.max(1, z * 0.04); ctx.beginPath(); ctx.moveTo(z * 0.1, -z * 0.2 + bob); ctx.lineTo(z * 0.1, z * 0.18 + bob); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(-z * 0.05, -z * 0.08 + bob, z * 0.12, z * 0.06, -0.3, 0, 7); ctx.fill();
  ctx.fillStyle = '#10243d'; ctx.beginPath(); ctx.arc(z * 0.55, z * 0.1 + bob, z * 0.13, 0, 7); ctx.fill();
  ctx.strokeStyle = '#10243d'; ctx.lineWidth = Math.max(1, z * 0.04); const st = Math.sin(S.t * 14 + c.id) * z * 0.06 * (c.path ? 1 : 0);
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-z * 0.15 + i * z * 0.25, z * 0.18); ctx.lineTo(-z * 0.2 + i * z * 0.25 + (i % 2 ? st : -st), z * 0.36); ctx.stroke(); }
}
function drawAnteater(c, z) {
  // big: about 4 tiles long. Faces its direction of travel; head-down while digging.
  const digging = c.state === 'dig' || c.state === 'feed';
  ctx.rotate(digging ? Math.PI / 2 : 0);
  const left = !digging && Math.cos(c.ang) < 0; if (left) ctx.scale(-1, 1);
  const L = z * 3.2, st = c.path ? Math.sin(S.t * 6 + c.id) : 0;
  if (!digging) ctx.translate(0, z * 0.5 - L * 0.85);
  ctx.fillStyle = '#5d5148';
  for (const [lx, ph] of [[-0.9, 1], [-0.6, -1], [0.55, -1], [0.85, 1]]) { ctx.save(); ctx.translate(lx * L, L * 0.3); ctx.rotate(st * ph * 0.35); ctx.fillRect(-L * 0.09, 0, L * 0.18, L * 0.55); ctx.restore(); }
  // bushy tail
  ctx.fillStyle = '#4a4038'; ctx.beginPath(); ctx.moveTo(-L * 1.1, -L * 0.1); ctx.quadraticCurveTo(-L * 2.1, -L * 0.9 - st * L * 0.05, -L * 2.2, L * 0.05); ctx.quadraticCurveTo(-L * 1.7, L * 0.25, -L * 1.0, L * 0.3); ctx.fill();
  // body
  ctx.fillStyle = '#7d6e62'; ctx.beginPath(); ctx.ellipse(0, 0, L * 1.2, L * 0.48, 0, 0, 7); ctx.fill();
  // the black and white stripe
  ctx.fillStyle = '#1d1a18'; ctx.beginPath(); ctx.moveTo(L * 0.6, -L * 0.42); ctx.lineTo(L * 0.1, L * 0.3); ctx.lineTo(-L * 0.15, L * 0.3); ctx.lineTo(L * 0.35, -L * 0.46); ctx.fill();
  ctx.fillStyle = '#efe8dc'; ctx.beginPath(); ctx.moveTo(L * 0.75, -L * 0.38); ctx.lineTo(L * 0.22, L * 0.32); ctx.lineTo(L * 0.1, L * 0.3); ctx.lineTo(L * 0.6, -L * 0.42); ctx.fill();
  // head and long snout
  ctx.fillStyle = '#8b7d70'; ctx.beginPath(); ctx.moveTo(L * 0.9, -L * 0.32); ctx.quadraticCurveTo(L * 1.5, -L * 0.25, L * 2.3, L * 0.05); ctx.lineTo(L * 2.3, L * 0.14); ctx.quadraticCurveTo(L * 1.5, L * 0.22, L * 0.95, L * 0.25); ctx.fill();
  ctx.fillStyle = '#1d1a18'; ctx.beginPath(); ctx.arc(L * 1.3, -L * 0.12, L * 0.05, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(L * 1.05, -L * 0.34, L * 0.08, L * 0.12, -0.4, 0, 7); ctx.fill();
}

// ---------- background hills ----------
let hillTex = null;
function hillTexture() { // soft mottles of light and shade, tiled
  if (hillTex) return hillTex;
  const c = document.createElement('canvas'); c.width = c.height = 160; const g = c.getContext('2d');
  for (let i = 0; i < 260; i++) { const x = hash(i, 1, 611) * 160, y = hash(i, 2, 611) * 160, r = 6 + hash(i, 3, 611) * 22, lt = hash(i, 4, 611) < 0.5;
    g.fillStyle = lt ? 'rgba(255,255,235,.05)' : 'rgba(10,30,10,.06)';
    for (const [ox, oy] of [[0, 0], [160, 0], [-160, 0], [0, 160], [0, -160]]) { g.beginPath(); g.ellipse(x + ox, y + oy, r, r * 0.28, 0, 0, TAU); g.fill(); } }
  for (let i = 0; i < 900; i++) { g.fillStyle = hash(i, 5, 612) < 0.5 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.08)'; g.fillRect(hash(i, 6, 612) * 160, hash(i, 7, 612) * 160, 1.5, 1.5); }
  hillTex = ctx.createPattern(c, 'repeat'); return hillTex;
}
const hillCache = [{}, {}, {}, {}]; let softTmp = null, blendTmp = null;
const nightStep = () => lightOn() ? 0 : Math.round(nightK() * 16) / 16; // with the light on, night falls on the far view too (light.js), so one picture is enough. // background pictures re-blend in 16 steps through dusk and dawn
function drawHill(f, col, ncol, amp, base, s, nk, sK, near) {
  const q = nightStep();
  cachedLayer(near, [f, col, cam.z.toFixed(2), q, Math.round(sK * 20), season(), Math.round(bareK() * 4), Math.round(autK() * 4)].join('|'), [() => drawHillRaw(f, col, amp, base, s, false, sK, near), () => drawHillRaw(f, ncol, amp, base, s, true, sK, near), q], cam.z * f * 0.6, cam.z * f);
}
// draw a background layer once into a picture with a margin all round; while scrolling, slide the picture with the view
// (sx, sy: how far the layer moves on screen per tile of camera movement) and redraw only after moving a long way
// Far scenery is soft, so its pictures are kept small (LQ of screen sharpness) and stretched when drawn: on a phone that
// is the difference between about 140 MB and 15 MB of picture memory.
const layerQ = i => { const r = Math.min(2, window.devicePixelRatio || 1); return i === 3 ? Math.min(r, 1) : typeof TOUCH !== 'undefined' && TOUCH ? 0.7 * Math.min(r, 1.5) : 0.85 * Math.min(r, 1.25); };
let scratchT = 0;
function cachedLayer(i, key, paint, sx = cam.z, sy = cam.z, soft = 0) {
  const D = layerQ(i), M = Math.round(CW * 0.25), MY = Math.round(CHh * 0.2), W2 = Math.ceil((CW + 2 * M) * D), H2 = Math.ceil((CHh + 2 * MY) * D);
  const c = hillCache[i] || (hillCache[i] = {});
  if (!c.cv || c.cv.width !== W2 || c.cv.height !== H2) { c.cv = document.createElement('canvas'); c.cv.width = W2; c.cv.height = H2; c.g = c.cv.getContext('2d'); c.key = ''; }
  const far = c.key === key && (Math.abs(cam.x - c.ax) * sx > M * 0.85 || Math.abs(cam.y - c.ay) * sy > MY * 0.85);
  // mid-zoom, stretch the picture we already have instead of repainting the whole layer every frame; repaint once the zoom settles
  // (zooming out shrinks it, so it's only used while it still reaches every edge of the screen; otherwise its border showed as a box in the sky)
  const zk = c.z ? cam.z / c.z : 1, zx = -(cam.x - c.ax) * sx, zy = -(cam.y - c.ay) * sy, covers = CW / 2 + zx - (CW / 2 + M) * zk <= 0 && CW / 2 + zx + (CW / 2 + M) * zk >= CW && CHh / 2 + zy - (CHh / 2 + MY) * zk <= CHh * 0.02 && CHh / 2 + zy + (CHh / 2 + MY) * zk >= CHh;
  if (c.key !== key && c.z && c.z !== cam.z && covers && performance.now() - (window.zoomT || 0) < 300 && c.cv) {
    const k = zk, dx = zx, dy = zy;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.translate(CW / 2 * DPR, CHh / 2 * DPR); ctx.scale(k, k); ctx.translate(-CW / 2 * DPR, -CHh / 2 * DPR);
    ctx.imageSmoothingQuality = 'low'; ctx.drawImage(c.cv, (dx / k - M) * DPR, (dy / k - MY) * DPR, W2 / D * DPR, H2 / D * DPR); ctx.restore(); return;
  }
  if (c.key !== key || far) {
    scratchT = performance.now(); c.key = key; c.ax = cam.x; c.ay = cam.y; c.z = cam.z;
    const main = ctx, cw0 = CW, ch0 = CHh; c.g.setTransform(1, 0, 0, 1, 0, 0); c.g.clearRect(0, 0, W2, H2); c.g.setTransform(D, 0, 0, D, 0, 0);
    ctx = c.g; CW = cw0 + 2 * M; CHh = ch0 + 2 * MY;
    try {
      if (Array.isArray(paint)) { // [dayPaint, nightPaint, q]: paint both and blend them into this one picture
        const [pd, pn, q] = paint;
        if (q < 1) pd();
        if (q > 0) { blendTmp ||= document.createElement('canvas'); if (blendTmp.width !== W2 || blendTmp.height !== H2) { blendTmp.width = W2; blendTmp.height = H2; }
          const bg = blendTmp.getContext('2d'); bg.setTransform(1, 0, 0, 1, 0, 0); bg.clearRect(0, 0, W2, H2); bg.setTransform(D, 0, 0, D, 0, 0);
          ctx = bg; try { pn(); } finally { ctx = c.g; }
          c.g.save(); c.g.setTransform(1, 0, 0, 1, 0, 0); c.g.globalAlpha = q; c.g.drawImage(blendTmp, 0, 0); c.g.restore(); }
      } else paint();
    } finally { ctx = main; CW = cw0; CHh = ch0; }
    if (soft && 'filter' in c.g) { softTmp ||= document.createElement('canvas'); softTmp.width = W2; softTmp.height = H2; const tg = softTmp.getContext('2d'); tg.clearRect(0, 0, W2, H2); tg.drawImage(c.cv, 0, 0);
      c.g.setTransform(1, 0, 0, 1, 0, 0); c.g.clearRect(0, 0, W2, H2); c.g.filter = 'blur(' + (soft * D).toFixed(1) + 'px)'; c.g.drawImage(softTmp, 0, 0); c.g.filter = 'none'; }
  }
  if (scratchT && performance.now() - scratchT > 1500) { scratchT = 0; for (const t of [blendTmp, softTmp]) if (t) t.width = t.height = 1; } // give the work canvases' memory back
  const dx = -(cam.x - c.ax) * sx, dy = -(cam.y - c.ay) * sy;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingQuality = 'low'; if (D === DPR) ctx.drawImage(c.cv, Math.round((dx - M) * DPR), Math.round((dy - MY) * DPR)); else ctx.drawImage(c.cv, Math.round((dx - M) * DPR), Math.round((dy - MY) * DPR), W2 / D * DPR, H2 / D * DPR); ctx.restore();
}
function drawHillRaw(f, col, amp, base, s, night, sK, near) {
  const kx = f * 0.6; // how fast this layer slides sideways compared with the ground: far layers slower
  const pts = [], step = 12;
  { const ppw = cam.z / f, cw = step / ppw, g0 = Math.floor(((-CW / 2) / ppw + cam.x * f * kx) / cw) - 1, g1 = Math.ceil(((CW / 2) / ppw + cam.x * f * kx) / cw) + 2; // world-anchored samples: no shimmer while scrolling
    for (let gi = g0; gi <= g1; gi++) { const wx = gi * cw, x = (wx - cam.x * f * kx) * ppw + CW / 2; pts.push([x, wsy(base) * f + CHh / 2 * (1 - f) - vn1(wx / 40, s) * amp * cam.z * f, wx]); } }
  const top = Math.min(...pts.map(p => p[1]));
  ctx.save();
  ctx.beginPath(); ctx.moveTo(pts[0][0], CHh); for (const [x, y] of pts) ctx.lineTo(x, y); ctx.lineTo(CW + step * 2, CHh); ctx.closePath();
  const gr = ctx.createLinearGradient(0, top, 0, CHh);
  gr.addColorStop(0, shadeCol(col, night ? 1.12 : 1.1)); gr.addColorStop(0.35, col); gr.addColorStop(1, shadeCol(col, night ? 0.7 : 0.78));
  ctx.fillStyle = gr; ctx.fill();
  ctx.clip();
  // texture that drifts with the layer
  const pat = hillTexture(); if (pat.setTransform) pat.setTransform(new DOMMatrix().translate((-cam.x * kx * cam.z) % 160, (-cam.y * cam.z * f) % 160));
  ctx.globalAlpha = night ? 0.4 : 0.7; ctx.fillStyle = pat; ctx.fillRect(0, top - 10, CW, CHh - top + 10); ctx.globalAlpha = 1;
  // long soft shadows of folds in the ground
  for (let gi = Math.floor(((0 - CW / 2) / (cam.z / f) + cam.x * f * kx) / 6) - 1; gi <= Math.ceil(((CW / 2) / (cam.z / f) + cam.x * f * kx) / 6) + 1; gi++) { const wx = gi * 6, x = (wx - cam.x * f * kx) * (cam.z / f) + CW / 2, y = wsy(base) * f + CHh / 2 * (1 - f) - vn1(wx / 40, s) * amp * cam.z * f, k = vn1(wx / 13, s + 7); if (k < 0.55) continue;
    ctx.fillStyle = night ? 'rgba(0,0,20,.12)' : 'rgba(20,50,20,.07)'; ctx.beginPath(); ctx.ellipse(x + 20, y + (CHh - y) * 0.35, 70 + k * 60, 10 + k * 10, -0.05, 0, TAU); ctx.fill(); }
  ctx.restore();
  // a lit crest line
  ctx.strokeStyle = sK > 0.3 ? `rgba(250,252,255,${(0.35 + sK * 0.5).toFixed(2)})` : night ? 'rgba(140,160,220,.18)' : 'rgba(255,255,220,.28)';
  ctx.lineWidth = sK > 0.3 ? 3 : 1.5; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y + 1) : ctx.moveTo(x, y + 1)); ctx.stroke();
  // grass tufts (and on the near hill, a few rocks and bushes) along the crest. They are placed on a fixed grid
  // in the layer's own world space, so they slide smoothly with it instead of popping in and out as you scroll.
  const blade = near ? 5 : 3, dark = shadeCol(col, night ? 0.8 : 0.72), lite = shadeCol(col, 1.15);
  const ppw = cam.z / f, wx0 = (0 - CW / 2) / ppw + cam.x * f * kx, wx1 = (CW - CW / 2) / ppw + cam.x * f * kx, cell = 0.9;
  const crestY = wx => wsy(base) * f + CHh / 2 * (1 - f) - vn1(wx / 40, s) * amp * cam.z * f;
  for (let gi = Math.floor(wx0 / cell) - 1; gi <= Math.ceil(wx1 / cell) + 1; gi++) {
    const wx = gi * cell, x = (wx - cam.x * f * kx) * ppw + CW / 2, y = crestY(wx), id = gi * 7 + s, h0 = hash(id, 1, 613);
    if (h0 < (near ? 0.25 : 0.7)) continue;
    const sw = (hash(id, 15, 613) - 0.5) * 2, spread = Math.min(12, cell * ppw);
    ctx.strokeStyle = near && h0 > 0.7 ? lite : dark; ctx.lineWidth = 1; ctx.beginPath();
    for (let k = 0; k < 4; k++) { const bx = x + (hash(id, k + 2, 613) - 0.5) * spread, by = crestY(wx + (bx - x) / ppw), bh = blade * (0.6 + hash(id, k + 6, 613)); ctx.moveTo(bx, by + 2); ctx.quadraticCurveTo(bx + sw * 0.5, by - bh * 0.6, bx + sw + (k - 1.5), by - bh); }
    ctx.stroke();
    if (near && hash(id, 11, 613) > 0.95) { const r = 4 + hash(id, 12, 613) * 6; ctx.fillStyle = night ? 'rgba(60,70,100,.9)' : '#9a9a8e'; ctx.beginPath(); ctx.ellipse(x, y + 2, r, r * 0.6, 0, Math.PI, 0); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.ellipse(x - r * 0.3, y - r * 0.25, r * 0.4, r * 0.15, 0, 0, TAU); ctx.fill(); }
    else if (near && hash(id, 13, 613) > 0.93) { const r = 5 + hash(id, 14, 613) * 7; ctx.fillStyle = dark; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(x + (k - 1.5) * r * 0.5, y + 1 - r * 0.45 + Math.abs(k - 1.5) * r * 0.15, r * 0.55, 0, TAU); ctx.fill(); }
      if (sK > 0.3) { ctx.fillStyle = `rgba(250,252,255,${sK * 0.8})`; ctx.beginPath(); ctx.ellipse(x, y - r * 0.9, r * 0.9, r * 0.25, 0, Math.PI, 0); ctx.fill(); } }
  }
}
// a faint mountain ridge on the horizon, snow-capped in winter
function drawMountains(nk, sK) {
  const q = nightStep();
  cachedLayer(2, [cam.z.toFixed(2), q, Math.round(sK * 20), Math.round(autK() * 4)].join('|'), [() => drawMountainsRaw(false, sK), () => drawMountainsRaw(true, sK), q], cam.z * 0.18 * 0.6, cam.z * 0.3);
}
function drawMountainsRaw(night, sK) {
  const kx = 0.18 * 0.6; // how fast this layer slides sideways compared with the ground: far layers slower
  const f = 0.18, pts = [], step = 22;
  { const ppw = cam.z / f, cw = step / ppw, g0 = Math.floor(((-CW / 2) / ppw + cam.x * f * kx) / cw) - 1, g1 = Math.ceil(((CW / 2) / ppw + cam.x * f * kx) / cw) + 2;
    for (let gi = g0; gi <= g1; gi++) { const wx = gi * cw, x = (wx - cam.x * f * kx) * ppw + CW / 2, n = vn1(wx / 60, 303), r = Math.abs(vn1(wx / 26, 304) - 0.5) * 2; pts.push([x, wsy(-12) * 0.3 + CHh / 2 * 0.7 - (n * 62 + r * 12) * clamp(cam.z, 4, 11) * f, r]); } } // sits just above the far hills; far scenery barely grows when you zoom in
  const col = night ? '#2a2f62' : mixHex('#b9cfe0', '#dfe8ef', sK);
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(pts[0][0], CHh); for (const [x, y] of pts) ctx.lineTo(x, y); ctx.lineTo(CW + step * 2, CHh); ctx.closePath(); ctx.fill();
  // sunlit and shaded faces of the ridges
  // the shaded side of each peak: from the summit down its right flank to the next valley
  ctx.fillStyle = night ? 'rgba(0,0,30,.2)' : 'rgba(70,90,125,.13)';
  for (let i = 1; i < pts.length - 1; i++) { if (!(pts[i][1] <= pts[i - 1][1] && pts[i][1] <= pts[i + 1][1])) continue;
    let j = i + 1; while (j < pts.length - 1 && pts[j + 1][1] >= pts[j][1]) j++;
    const [px, py] = pts[i], [vx, vy] = pts[j]; ctx.beginPath(); ctx.moveTo(px, py); for (let k = i + 1; k <= j; k++) ctx.lineTo(pts[k][0], pts[k][1]); ctx.lineTo(vx - (vx - px) * 0.35, vy + (vy - py) * 0.9 + 30); ctx.closePath(); ctx.fill(); }
  // snow caps on the high points
  const cap = night ? 'rgba(170,180,230,.35)' : `rgba(255,255,255,${(0.35 + sK * 0.5).toFixed(2)})`, hi = Math.min(...pts.map(p => p[1]));
  ctx.fillStyle = cap;
  const lo = Math.max(...pts.map(p => p[1]));
  for (let i = 1; i < pts.length - 1; i++) { const [x, y] = pts[i]; if (y > pts[i - 1][1] || y > pts[i + 1][1] || y > hi + (lo - hi) * 0.3) continue; ctx.beginPath(); ctx.moveTo(x - 10, y + 9); ctx.lineTo(x, y); ctx.lineTo(x + 10, y + 8); ctx.lineTo(x + 4, y + 11); ctx.lineTo(x - 3, y + 7); ctx.closePath(); ctx.fill(); }
  // haze over it so it sits far away
  const hz = ctx.createLinearGradient(0, hi, 0, hi + 120); hz.addColorStop(0, 'rgba(255,255,255,0)'); hz.addColorStop(1, night ? 'rgba(20,24,60,.35)' : 'rgba(220,235,245,.45)');
  ctx.fillStyle = hz; ctx.fillRect(0, hi, CW, 140);
}
