// lands.js — the far view matches the ground you stand on. Walk into the desert and the woods behind you melt into dunes and mesas.
'use strict';
let landA = null, landWait = 0, landX = null, landFade = null;
function landAt(x, fresh) { const n = {}; for (let d = -27; d <= 27; d += 9) { const b = biome(Math.round(x + d)); n[b] = (n[b] || 0) + 1; } const o = Object.entries(n).sort((a, b) => b[1] - a[1])[0]; return fresh || o[1] >= 4 || !LAND ? o[0] : n[LAND] ? LAND : o[0]; }
// called before the far layers are drawn; snap paints the layers as they are now into a spare picture
function landTick(paint) { const id = S.home ? S.t0 + '|' + W.seed + (S.demo ? 'd' : '') : 'x', jump = landA !== id || landX === null || Math.abs(cam.x - landX) > 70; landX = cam.x; const want = landAt(cam.x, jump);
  if (jump) { landA = id; LAND = want; landFade = null; return; } if (want === LAND) { landWait = 0; return; } if (landFade || ++landWait < 20) return; landWait = 0;
  const D = Math.min(DPR, 1), c = document.createElement('canvas'); c.width = Math.ceil(CW * D); c.height = Math.ceil(CHh * D); const g = c.getContext('2d'), main = ctx, d0 = DPR; g.setTransform(D, 0, 0, D, 0, 0); ctx = g; DPR = D; backBuild = true; try { paint(); } finally { ctx = main; DPR = d0; backBuild = false; }
  landFade = { c, x: cam.x, y: cam.y, z: cam.z, k: 1, n: 0 }; LAND = want; backK = ''; }
function landOver() { const F = landFade; if (!F) return; F.n++; if (F.n > 3 && layPend < layFrame - 1 || F.n > 40) { const now = performance.now(); if (F.t) F.k -= Math.min(0.12, (now - F.t) / 1500); F.t = now; } if (F.k <= 0) { F.c.width = F.c.height = 1; landFade = null; return; } const k = clamp(cam.z, 4, 11) / clamp(F.z, 4, 11), w = CW * k, h = CHh * k; ctx.save(); ctx.globalAlpha = sstep(0, 1, F.k); ctx.imageSmoothingQuality = 'low'; ctx.drawImage(F.c, CW / 2 - w / 2 - (cam.x - F.x) * cam.z * 0.13, CHh / 2 - h / 2 - (cam.y - F.y) * cam.z * 0.4, w, h); ctx.restore(); }
