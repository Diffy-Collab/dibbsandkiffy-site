// ranges.js — far mountains painted as real lit terrain: every speck gets its light from the slope it sits on. Each landscape has its own
// skyline: snowy alps over meadows and woods, mesas over the desert, green limestone towers over the jungle, crags over the rocky land,
// low blue hills around the lake.
'use strict';
let LAND = 'meadow'; // which landscape the far view shows now (lands.js changes it as you travel)
{ const TN = 256, tab = [0, 1].map(k => { const t = new Float32Array(TN * TN); for (let y = 0; y < TN; y++) for (let x = 0; x < TN; x++) t[y * TN + x] = hash(x, y, 9001 + k); return t; });
  const M1 = TN - 1, n2 = (x, y, k) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), a = tab[k], r = (j & M1) * TN, r2 = ((j + 1) & M1) * TN, c = i & M1, c2 = (i + 1) & M1, p = a[r + c], q = a[r2 + c]; return (p + (a[r + c2] - p) * u) * (1 - v) + (q + (a[r2 + c2] - q) * u) * v; };
  const rid = v => 1 - Math.abs(2 * v - 1), rgb = h => hex(h), L3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  // skyline height in design pixels at s
  const SKY = {
    alps: (s, d, H) => { const a = 0.42 + 0.75 * n2(s / 520, d + 0.5, 0), r = Math.pow(rid(n2(s / 210 + 9, d + 3.5, 0)), 1.5), b = rid(n2(s / 84, d + 7.5, 1)), c = rid(n2(s / 33, d + 11.5, 0)), e = n2(s / 9, d + 13.5, 1); return H * a * (0.3 + r * 0.7 + b * 0.24 + c * 0.11 + e * 0.05); },
    crags: (s, d, H) => { const a = 0.6 + 0.6 * n2(s / 420, d + 0.5, 0), r = Math.pow(rid(n2(s / 150 + 5, d + 3.5, 1)), 0.9), b = rid(n2(s / 56, d + 7.5, 0)), c = n2(s / 20, d + 9.5, 1), st = Math.floor(c * 4) / 4; return H * a * (0.36 + r * 0.55 + b * 0.22 + st * 0.12 + n2(s / 6, d + 1.5, 0) * 0.04); },
    mesa: (s, d, H) => { const g = n2(s / 260 + 3, d + 2.5, 0), t = sstep(0.5, 0.53, g + (n2(s / 9, d + 1.5, 0) - 0.5) * 0.012) * (0.62 + 0.5 * n2(s / 700, d + 8.5, 1)), but = sstep(0.68, 0.72, n2(s / 74, d + 5.5, 1)) * (0.4 + 0.3 * n2(s / 200, d + 9.5, 0)); return H * (0.17 + 0.09 * n2(s / 120, d + 4.5, 0) + Math.max(t, but) + (n2(s / 14, d + 6.5, 1) - 0.5) * 0.035); },
    karst: (s, d, H) => { let h = 0.2 + 0.2 * n2(s / 160, d + 1.5, 0); const c = 92; for (let i = Math.floor(s / c) - 1; i <= Math.floor(s / c) + 1; i++) { const x = (i + 0.2 + hash(i, d, 9101) * 0.6) * c, w = 24 + hash(i, d, 9102) * 34, q = Math.abs(s - x) / w; if (q < 1 && hash(i, d, 9104) > 0.2) h = Math.max(h, (0.42 + hash(i, d, 9103) * 0.62) * Math.pow(1 - Math.pow(q, 3.4), 0.42)); } return H * (h + n2(s / 11, d + 5.5, 1) * 0.05); },
    low: (s, d, H) => H * (0.12 + 0.58 * n2(s / 330, d + 2.5, 0) + 0.16 * n2(s / 110, d + 6.5, 1) + 0.03 * n2(s / 10, d + 3.5, 0)) };
  const PAL = { // lit rock, shaded rock, lit slope growth, shaded growth
    alps: ['#c3cede', '#5f7397', '#8fb08c', '#466a68'], crags: ['#b9b6b4', '#4d5468', '#8fa07c', '#46584f'], mesa: ['#f0b583', '#a3583f', '#e2b27c', '#b5704c'], karst: ['#c9cfb8', '#6b8078', '#7fb56c', '#2c6350'], low: ['#9db8cc', '#6c8cab', '#86ad95', '#4c7d80'] };
  // one range, painted into a small picture at half size and laid down. s0: design x at the left edge
  window.paintRange = function (kind, d, H, base, u, haze, pale, snow, tree, s0, step) { const sk = SKY[kind], P = PAL[kind].map(rgb), hz = rgb(haze), white = [252, 253, 255], shSnow = [150, 176, 218], i0 = Math.floor(s0 / step) - 1, n = Math.ceil(CW / u / step) + 3, hMax = H * 1.5, m = Math.ceil(hMax / step); if (n < 2 || n > 6000) return;
    const c = document.createElement('canvas'); c.width = n; c.height = m; const g = c.getContext('2d'), im = g.createImageData(n, m), px = im.data, warp = kind === 'mesa' ? 0 : 1;
    for (let i = 0; i < n; i++) { const s = (i + i0) * step, h = sk(s, d, H), hl = sk(s - 5, d, H), hr = sk(s + 5, d, H), face = clamp((hl - h) * 0.05 + (h - hr) * -0.05, -0.5, 0.5); let y0 = Math.max(0, Math.floor((hMax - h) / step));
      for (let j = y0; j < m; j++) { const up = hMax - j * step, dp = h - up, al = up / H; // al: how high on the mountain
        // buttresses run down from the skyline; the light comes from the upper left
        const w = warp * (n2(s / 60, dp / 46, 1) - 0.5) * (kind === 'crags' ? 70 : 44), a = kind === 'karst' ? 0.9 : 0.36, q1 = rid(n2((s + w) / 46, dp / 92 + d, 0)), q2 = rid(n2((s + w + 5) / 46, (dp + 4) / 92 + d, 0)), e1 = n2((s + w) / 13, dp / 19, 1), e2 = n2((s + w + 2) / 13, (dp + 2) / 19, 1), f1 = n2(s / 4, dp / 5, 0), f2 = n2(s / 4 + 0.4, dp / 5 + 0.4, 0);
        let li = 0.5 + (q1 - q2) * 3.1 * (1 - a * 0.4) + (e1 - e2) * 1.5 + (f1 - f2) * 0.5 - face * (kind === 'crags' ? 0.35 : 1.1); let C;
        if (kind === 'mesa') { const y = up / H, band = n2(0.5, up / 5 + (n2(s / 90, 1.5, 0) - 0.5) * 3, 1), scree = sstep(0.5, 0.2, y / Math.max(0.2, h / H)); li = 0.52 + face * -1.4 + (n2(s / 7, up / 60, 0) - 0.5) * (1 - scree) * 0.9 + (e1 - e2) * 0.8 * scree + (f1 - f2) * 0.4; C = L3(P[1], P[0], clamp(li, 0, 1)); C = L3(C, band > 0.62 ? [255, 214, 168] : band < 0.32 ? [140, 66, 48] : C, 0.42 * (1 - scree)); C = L3(C, L3(P[3], P[2], clamp(li, 0, 1)), scree * 0.8); }
        else { C = L3(P[1], P[0], clamp(li, 0, 1)); const gr = kind === 'karst' ? sstep(0.42, 0.62, n2(s / 22, up / 15, 1) + (dp < 14 ? 0.35 : 0) + (al < 0.34 ? 0.3 : 0)) : sstep(tree + 0.1, tree - 0.12, al + (n2(s / 26, up / 20, 1) - 0.5) * 0.3); if (gr > 0) { const tx = n2(s / 3.2, up / 4.2, 1); C = L3(C, L3(P[3], P[2], clamp(li * 0.7 + (tx - 0.35) * 0.75, 0, 1)), gr); }
          if (snow > 0) { const sn = sstep(1 - snow, 1.1 - snow, al * 1.05 + (q1 - 0.5) * 0.22 + (e1 - 0.5) * 0.3 + (li > 0.5 ? 0.05 : 0)); if (sn > 0) C = L3(C, L3(shSnow, white, clamp(li * 1.15, 0, 1)), sn); } }
        const k = clamp(pale + (1 - pale) * 0.75 * sstep(0.55, 0.0, al), 0, 1), o = (j * n + i) * 4; C = L3(C, hz, k); px[o] = C[0]; px[o + 1] = C[1]; px[o + 2] = C[2]; px[o + 3] = 255; if (j === y0) px[o + 3] = 255 * (1 - ((hMax - h) / step - y0)); } }
    g.putImageData(im, 0, 0); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(c, (i0 * step - s0) * u, base - hMax * u, n * step * u, m * step * u); };
  const farZ = () => clamp(cam.z, 4, 11); // far scenery stops growing past this zoom
  const LK = { desert: 'mesa', jungle: 'karst', rocky: 'crags', pond: 'low' };
  window.drawMountainsRaw = function (night, sK) { const kx = 0.18 * 0.6, z = farZ(), u = z / 11, by = (-12 - cam.y) * z * 0.3 + CHh / 2, sc = cam.x * kx * z / u - CW / 2 / u, kind = LK[LAND] || 'alps', hz = LAND === 'desert' ? '#f6dfc2' : LAND === 'jungle' ? '#cfeadd' : sK > 0.4 ? '#e3ebf2' : '#cbe3ee', step = 1.6, S1 = kind === 'alps' ? 1 : kind === 'crags' ? 0.75 : 0;
    paintRange(kind, 1, { alps: 178, crags: 285, mesa: 118, karst: 235, low: 104 }[kind], by + 26 * u, u, hz, kind === 'alps' ? 0.34 : 0.4, S1 ? (kind === 'crags' ? 0.16 : 0.33) + sK * 0.6 : sK * 0.8, 0.36, sc * 0.999 + 4000, step);
    const rg = hex(hz).join(','), m = ctx.createLinearGradient(0, by - 90 * u, 0, by + 30 * u); m.addColorStop(0, `rgba(${rg},0)`); m.addColorStop(1, `rgba(${rg},.6)`); ctx.fillStyle = m; ctx.fillRect(0, by - 90 * u, CW, 200 * u);
    paintRange(kind === 'alps' ? 'low' : kind, 5, { alps: 130, crags: 170, mesa: 66, karst: 165, low: 62 }[kind], by + 52 * u, u, hz, 0.24, sK * 0.95, kind === 'alps' ? 1.4 : kind === 'low' ? 1.4 : 0.6, sc + 9000, step);
    const m2 = ctx.createLinearGradient(0, by - 10 * u, 0, by + 60 * u); m2.addColorStop(0, `rgba(${rg},0)`); m2.addColorStop(1, `rgba(${rg},.55)`); ctx.fillStyle = m2; ctx.fillRect(0, by - 10 * u, CW, 200 * u); };
  window.mountainFlow = () => [farZ() * 0.108, farZ() * 0.3];
}
