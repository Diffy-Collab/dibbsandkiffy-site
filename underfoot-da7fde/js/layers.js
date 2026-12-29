// layers.js — the far landscape without hitches. Each layer keeps a picture a bit wider than the screen. Scrolling slides it and paints
// only a narrow new strip at the edge, one layer per frame. Day and night are two pictures blended while drawing, so dusk and dawn
// repaint nothing. After a zoom, the old picture is stretched until the new one is ready, again one layer per frame. (Zooming out, wider pictures are painted early, before the old ones get too small.)
'use strict';
// Zoom: the far scenery is always painted as if the zoom were FARZ, then the whole picture is scaled. So a zoom only makes it bigger or
// smaller: every tree, hill and flower keeps its shape and place. It grows more slowly than the ground in front, as far things do.
const FARZ = 11, farB = () => Math.pow(clamp(cam.z, 1.5, 45) / FARZ, 0.55);
const LAY = new Map(); let layFrame = 0, layDone = -1, layBusy = 0, layPend = -9;
function layCanvas(c, W2, H2) { if (!c.cv) { c.cv = document.createElement('canvas'); c.g = c.cv.getContext('2d'); } if (c.cv.width !== W2 || c.cv.height !== H2) { c.cv.width = W2; c.cv.height = H2; c.key = ''; } }
// paint virtual columns x0..x1 of a layer picture that is centered on (ax, ay). pad: how far things can stick out past the strip.
function layPaint(c, paint, D, WV, HV, sx, x0, x1) { const main = ctx, w0 = CW, h0 = CHh, cx = cam.x, cy = cam.y, cz = cam.z, B = c.b || 1, full = x0 <= 0 && x1 >= WV, pad = full ? 0 : 200, g = c.g;
  g.setTransform(1, 0, 0, 1, 0, 0); g.save(); if (!full) { g.beginPath(); g.rect(Math.round(x0 * D), 0, Math.round((x1 - x0) * D), c.cv.height); g.clip(); } g.clearRect(Math.round(x0 * D), 0, Math.round((x1 - x0) * D), c.cv.height);
  g.setTransform(D * B, 0, 0, D * B, full ? 0 : (x0 - pad) * D, 0); ctx = g; CW = (full ? WV : x1 - x0 + pad * 2) / B; CHh = HV / B; if (c.b) cam.z = FARZ; cam.x = full ? c.ax : c.ax + ((x0 + x1) / 2 - WV / 2) / sx; cam.y = c.ay;
  try { paint(); } finally { ctx = main; CW = w0; CHh = h0; cam.x = cx; cam.y = cy; cam.z = cz; g.restore(); } layBusy++; }
function layShow(id, key, paint, sx, sy, alpha, keep, b) { const Z = b || cam.z; const D = layerQ(typeof id === 'number' ? id : 0), touch = typeof TOUCH !== 'undefined' && TOUCH, q8 = v => Math.ceil(v * D / 8) * 8 / D, M = q8(Math.max(CW * 0.25, 150)), MY = Math.round(CHh * 0.2), WV = Math.ceil((CW + 2 * M) * D) / D, HV = CHh + 2 * MY, W2 = Math.round(WV * D), H2 = Math.ceil(HV * D);
  let c = LAY.get(keep); if (!c) LAY.set(keep, c = { key: '' }); const had = !!c.cv && c.key !== ''; layCanvas(c, W2, H2); c.used = layFrame; const first = layDone !== layFrame, dx = () => -(cam.x - c.ax) * sx, dy = () => -(cam.y - c.ay) * sy;
  const k = c.z ? Z / c.z : 1, zx = -(cam.x - c.ax) * sx, zy = -(cam.y - c.ay) * sy, covers = had && c.key !== '' && CW / 2 + zx - WV / 2 * k <= 1 && CW / 2 + zx + WV / 2 * k >= CW - 1 && CHh / 2 + zy - HV / 2 * k <= CHh * 0.02 && CHh / 2 + zy + HV / 2 * k >= CHh;
  let stretch = false;
  if (c.key !== key || Math.abs(cam.y - c.ay) * sy > MY * 0.85 || Math.abs(cam.x - c.ax) * sx > M * 1.6) { // a new picture is needed
    if (covers && (!first || (c.z !== Z && performance.now() - (window.zoomT || 0) < 260 && !(b && k < 0.88)))) { stretch = true; layPend = layFrame; } else { c.key = key; c.ax = cam.x; c.ay = cam.y; c.z = Z; c.b = b; layPaint(c, paint, D, WV, HV, sx, 0, WV); layDone = layFrame; } }
  else { const off = (cam.x - c.ax) * sx, st = Math.min(M * 0.6, Math.max(64, Math.round(CW * 0.07 / 8) * 8)), step = Math.round(st * D) / D; // slide and fill in the edge that comes into view
    if (Math.abs(off) > step && (first || Math.abs(off) > M * 0.9)) { let n = Math.abs(off) > M * 0.9 ? Math.min(3, Math.floor(Math.abs(off) / step)) : 1; const s = Math.sign(off), sh = step * n; c.g.setTransform(1, 0, 0, 1, 0, 0); c.g.globalCompositeOperation = 'copy'; c.g.drawImage(c.cv, -s * Math.round(sh * D), 0); c.g.globalCompositeOperation = 'source-over'; c.ax += s * sh / sx; if (s > 0) layPaint(c, paint, D, WV, HV, sx, WV - sh, WV); else layPaint(c, paint, D, WV, HV, sx, 0, sh); layDone = layFrame; } }
  ctx.save(); ctx.globalAlpha *= alpha; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingQuality = 'low'; const kk = stretch || c.z !== Z ? k : 1, X = (CW / 2 + dx() - WV / 2 * kk) * DPR, Y = (CHh / 2 + dy() - HV / 2 * kk) * DPR;
  if (kk === 1 && D === DPR) ctx.drawImage(c.cv, Math.round(X), Math.round(Y)); else ctx.drawImage(c.cv, Math.round(X), Math.round(Y), WV * kk * DPR, H2 / D * kk * DPR); ctx.restore(); }
// day and night versions of a layer, one laid over the other through dusk and dawn
window.cachedLayer = function (i, key, paint, sx = cam.z, sy = cam.z, b = 0) { if (!Array.isArray(paint)) return layShow(i, key, paint, sx, sy, 1, i + 'd', b); const [pd, pn, q] = paint; if (q < 1) layShow(i, key, pd, sx, sy, 1, i + 'd', b); if (q > 0) layShow(i, key, pn, sx, sy, q, i + 'n', b); };
{ const dr = window.draw; window.draw = function () { if (!backBuild) layFrame++; const r = dr.apply(this, arguments); if (layFrame % 240 === 0) for (const [k, c] of LAY) if (layFrame - c.used > 900) { c.cv.width = c.cv.height = 1; LAY.delete(k); } return r; }; }
const layK = () => [W.seed, landHome(), Math.round(snowK() * 20), season(), Math.round(bareK() * 4), Math.round(autK() * 4)].join();
// one far layer. flow and rise: how many painted pixels it moves for each step you scroll, across and up
function farLayer(id, key, paint, flow, rise, size) { const b = farB(); cachedLayer(id, [key, b.toFixed(4), layK()].join('|'), [landPaint(() => paint(false), flow, size), landPaint(() => paint(true), flow, size), nightStep()], flow * b, rise * b, b); }
window.drawHill = function (f, col, ncol, amp, base, s, nk, sK, near) { farLayer(near, f + '|' + col, n => drawHillRaw(f, n ? ncol : col, amp, base, s, n, sK, near), FARZ * f * 0.6, FARZ * f, LSIZE); };
window.drawMountains = function (nk, sK) { farLayer(2, 'mt', n => drawMountainsRaw(n, sK), FARZ * 0.108, FARZ * 0.3, LSIZE_FAR); };
window.forestLayer = function (f, nk, se) { for (const [row, sc, ff] of [[0, 0.62, f * 0.72], [1, 1, f]]) farLayer(20 + row, 'forest' + row, n => forestDraw(ff, n, se, sc, row), FARZ * 0.3 * sc, FARZ * ff, LSIZE); };
// nothing far away shows through the soil, so the sky and hills are only painted down to the lowest bit of ground on the screen
{ const sk = window.drawSky; window.drawSky = function () { if (!S || !S.home || backBuild || !skyVisible() || S.demo) return sk.apply(this, arguments); let y = -1e9; const a = Math.floor(cam.x - CW / 2 / cam.z) - 1, b = Math.ceil(cam.x + CW / 2 / cam.z) + 1; for (let x = a; x <= b; x++) { const s = Math.max(surf(x), landTop(x)); if (s > y) y = s; } const Y = Math.ceil(wsy(y + 1.5)); if (Y >= CHh - 8) return sk.apply(this, arguments);
    ctx.fillStyle = '#1a120c'; ctx.fillRect(0, Math.max(0, Y), CW, CHh - Math.max(0, Y)); if (Y <= 0) return; ctx.save(); ctx.beginPath(); ctx.rect(0, 0, CW, Y); ctx.clip(); try { return sk.apply(this, arguments); } finally { ctx.restore(); } }; }
