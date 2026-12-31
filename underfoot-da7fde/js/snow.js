// snow.js — snow that really builds up and melts. Each snowfall adds to a snow depth (S.x50.snow) instead of the
// season painting snow on by the calendar; the ground, hills, trees and bushes whiten as it deepens, and a layer
// thickens on the ground. When it warms up (the last days of winter, or any time outside winter) it melts, and the
// meltwater soaks into the soil and runs into low tunnels like a long, gentle rain.
'use strict';
const snowCal = window.snowK; // the old calendar version, used once to start older saves off with the snow they'd have had
window.snowK = function () { const X = S && S.x50; if (!X || X.snow === undefined) return snowCal(); return clamp(X.snow, 0, 1); };
function snowWarm() { const p = seasonP(); return season() !== 3 || p > 0.955; }
X50.ticks.push(() => { if (!S.home || S.demo) return; const X = x50();
  if (X.snow === undefined) X.snow = snowCal() * 0.9;
  const falling = S.rain && S.rain.snow;
  if (falling) { X.snow = Math.min(1.6, X.snow + 1 / (DAY * 0.35)); X.melting = 0; } // a full snowfall leaves a good thick layer
  else if (snowWarm() && X.snow > 0) {
    const sun = tod() > 0.2 && tod() < 0.55 ? 1.4 : 0.6, m = Math.min(X.snow, sun / (DAY * 0.8)); X.snow -= m;
    if (!X.melting && X.snow > 0.25) { X.melting = 1; toast('The snow is melting. Meltwater will soak the soil and may trickle into low tunnels.', 'fact', 'weather'); }
    // the melted snow comes down as water, spread over the ground like rain (about as much as a light shower for a full layer)
    const drops = m * 480; for (let i = 0; i < drops || (i === 0 && R() < drops); i++) { const x = Math.round(S.home.x + (R() - 0.5) * 140); if (S.awnX && S.awnX.has(x)) continue;
      let y = surf(x) - 28; while (y < surf(x) + 2) { const t = tAt(x, y); if (t !== T.AIR && t !== T.LEAF && t !== T.WOOD) break; y++; } addWater(x, y - 1, 0.18); }
    if (X.snow <= 0.001) { X.snow = 0; X.melting = 0; } }
  else if (season() === 3 && !falling && X.snow > 0.2) X.snow -= 0.02 / DAY; // cold, dry days: it settles a little
});
// a layer of snow on the ground that gets thicker as it piles up. It lies in one soft line: it rounds off steps, half fills narrow dips,
// thins out at the lip of a tunnel and never runs down into one. Drawn behind the soil's own rounded edge, plants and ants.
const snowDeep = () => { const X = S && S.x50; return X && X.snow > 0.15 ? Math.min(0.62, (X.snow - 0.1) * 0.5) : 0; };
function drawSnowGround(tx0, tx1) { const th = snowDeep(); if (!th || cam.z < 3) return; const z = cam.z, a = Math.floor(tx0) - 4, n = Math.ceil(tx1) - a + 5, b = [], X = S.x50;
  const over = x => { let y = landTop(x), m = 0; const s = surf(x); while (y < s && getT(x, y) === T.MOUND) { y++; m = 1; } return m ? y : null; }, mnd = []; /* a termite mound stands on the ground: it wears its own snow */
  for (let i = -2; i < n + 2; i++) { const o = over(a + i); mnd[i + 2] = o !== null; b[i + 2] = o !== null ? o : gtop(a + i); }
  const G = i => b[i + 2], ok = i => { const x = a + i, l = G(i), L = Math.min(G(i - 1), G(i - 2)), R1 = Math.min(G(i + 1), G(i + 2)); if (mnd[i + 2]) return false; const g = landTop(x); return g < WL && getT(x, g - 1) !== T.WATER && SOLID[getT(x, g)] && l - Math.max(L, R1) < 3; }; // no floor, or walls three or more high: that's a tunnel mouth
  let run = []; const runs = []; for (let i = 0; i < n; i++) { const o = ok(i); if (!o || (run.length && Math.abs(G(i) - G(i - 1)) > 2.5)) { if (run.length) runs.push(run); run = []; } if (o) run.push(i); } if (run.length) runs.push(run);
  ctx.save(); ctx.lineJoin = 'round';
  for (const r of runs) { const m = r.length, fill = r.map(i => { const l = G(i), rim = Math.max(Math.min(G(i - 1), G(i - 2)), Math.min(G(i + 1), G(i + 2))); return l - 0.3 * clamp(l - rim, 0, 1); }); // a dip is only partly filled, so hills keep their shape
    const lvl = fill.map((v, k) => Math.min(v, Math.max(v - 0.3, (fill[Math.max(0, k - 1)] + v * 2 + fill[Math.min(m - 1, k + 1)]) / 4))), P = [], Q = [], ends = [r[0] > 0, r[m - 1] < n - 1], at = (k, u) => a + r[k] + u;
    if (ends[0]) P.push([a + r[0] + 0.02, G(r[0]) - 0.03]);
    for (let k = 0; k < m; k++) { const x = a + r[k], t = th * (1 + (hash(x, 3, 811) - 0.5) * 0.22 + Math.sin(x * 0.7) * 0.1), e = Math.min(ends[0] ? k : 9, ends[1] ? m - 1 - k : 9), q = e === 0 ? 0.62 : 1; for (const u of e === 0 && m > 1 ? [0.5] : [0.25, 0.75]) P.push([at(k, u), lvl[k] - t * q]); }
    if (ends[1]) P.push([a + r[m - 1] + 0.98, G(r[m - 1]) - 0.03]);
    for (let k = 0; k < m; k++) { const g = G(r[k]), lo = k ? Math.max(g, G(r[k - 1])) : g; if (k && lo !== g) Q.push([at(k, 0.04), g + 0.1]); else Q.push([at(k, 0), g + 0.1]); Q.push([at(k, 0.5), g + 0.13 + hash(x0k(k), 5, 811) * 0.08]); Q.push([at(k, k < m - 1 && G(r[k + 1]) > g ? 0.96 : 1), g + 0.1]); }
    function x0k(k) { return a + r[k]; }
    const line = (dy, dx = 0) => { ctx.moveTo(wsx(P[0][0]), wsy(P[0][1] + dy)); for (let k = 1; k < P.length - 1; k++) { const p = P[k], q = P[k + 1]; ctx.quadraticCurveTo(wsx(p[0] + dx), wsy(p[1] + dy), wsx((p[0] + q[0]) / 2 + dx), wsy((p[1] + q[1]) / 2 + dy)); } const e = P[P.length - 1]; ctx.lineTo(wsx(e[0]), wsy(e[1] + dy)); };
    if (P.length < 2) continue; ctx.beginPath(); line(0); for (let k = Q.length - 1; k >= 0; k--) ctx.lineTo(wsx(Q[k][0]), wsy(Q[k][1] + 0.55)); ctx.closePath();
    ctx.fillStyle = '#f4f8fe'; ctx.fill(); ctx.save(); ctx.clip(); // blue shade where it meets the ground, a bright crest, a few glints
    ctx.lineWidth = Math.max(1, z * th * 0.7); ctx.strokeStyle = 'rgba(180,200,228,.26)'; ctx.beginPath(); Q.forEach((q, k) => k ? ctx.lineTo(wsx(q[0]), wsy(q[1])) : ctx.moveTo(wsx(q[0]), wsy(q[1]))); ctx.stroke();
    ctx.lineWidth = Math.max(1, z * 0.12); ctx.strokeStyle = '#ffffff'; ctx.beginPath(); line(0.02); ctx.stroke();
    if (z >= 14) for (let k = 0; k < m; k++) for (let c = 0; c < 2; c++) { const x = a + r[k], h = hash(x, c, 812); if (h > 0.5) { ctx.fillStyle = h > 0.8 ? '#ffffff' : 'rgba(150,176,214,.55)'; ctx.beginPath(); ctx.arc(wsx(x + hash(x, c, 813)), wsy(lvl[k] - th * hash(x, c, 814) * 0.7), z * 0.03, 0, TAU); ctx.fill(); } }
    ctx.restore(); ctx.beginPath(); line(0); ctx.lineWidth = Math.max(0.7, z * 0.025); ctx.strokeStyle = 'rgba(120,146,186,.55)'; ctx.stroke(); }
  ctx.restore(); }
// snow lying on an ant hill: along the slopes and the crater rim, but not in the warm entrance
function snowOnHill(top, ex) { const th = snowDeep() * 0.8; if (!th) return; const z = cam.z; let run = []; const put = () => { if (run.length > 3) { const n = run.length, k = i => Math.min(1, i / 4, (n - 1 - i) / 4); ctx.beginPath(); run.forEach((p, i) => { const t = th * k(i) * (0.85 + 0.3 * vn1(p[0] * 1.3, 77)); i ? ctx.lineTo(wsx(p[0]), wsy(p[1] - t * 0.75)) : ctx.moveTo(wsx(p[0]), wsy(p[1])); }); for (let i = n - 1; i >= 0; i--) { const p = run[i]; ctx.lineTo(wsx(p[0]), wsy(p[1] + th * k(i) * (0.35 + 0.75 * vn1(p[0] * 2.1, 78)))); } ctx.closePath(); ctx.fillStyle = '#f4f8fe'; ctx.fill(); ctx.strokeStyle = 'rgba(130,156,196,.55)'; ctx.lineWidth = Math.max(0.7, z * 0.03); ctx.stroke(); } run = []; };
  for (const p of top) { if (ex !== null && Math.abs(p[0] - ex) < 0.75) { put(); continue; } run.push(p); } put(); }
