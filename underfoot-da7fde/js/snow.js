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
// a layer of snow on the ground that gets thicker as it piles up
X50.draws.push((tx0, tx1) => { const X = S.x50; if (!X || !(X.snow > 0.15) || cam.z < 3) return; const z = cam.z, th = Math.min(0.9, (X.snow - 0.1) * 0.55);
  ctx.save(); const top = [], bot = [];
  for (let x = Math.floor(tx0) - 1; x <= Math.ceil(tx1) + 1; x++) { const s = landTop(x); if (s >= WL || getT(x, s - 1) === T.WATER) { if (top.length) flush(); continue; }
    const bump = (hash(x, 3, 811) - 0.5) * 0.12 * th + Math.sin(x * 0.7) * 0.05 * th; top.push([wsx(x), wsy(s) - (th + bump) * z], [wsx(x + 1), wsy(s) - (th - bump) * z]); bot.push([wsx(x), wsy(s) + z * 0.04], [wsx(x + 1), wsy(s) + z * 0.04]); }
  flush(); ctx.restore();
  function flush() { if (top.length < 2) { top.length = 0; bot.length = 0; return; } ctx.beginPath(); ctx.moveTo(top[0][0], top[0][1]); for (let i = 1; i < top.length; i++) { const p = top[i - 1], q = top[i]; ctx.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); }
    for (let i = bot.length - 1; i >= 0; i--) ctx.lineTo(bot[i][0], bot[i][1]); ctx.closePath();
    const y0 = Math.min(...top.map(p => p[1])), g = ctx.createLinearGradient(0, y0, 0, y0 + th * z + z * 0.1); g.addColorStop(0, '#ffffff'); g.addColorStop(0.6, '#eef4fb'); g.addColorStop(1, '#c8d6e6'); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(150,175,205,.6)'; ctx.lineWidth = Math.max(1, z * 0.03); ctx.beginPath(); ctx.moveTo(top[0][0], top[0][1]); for (let i = 1; i < top.length; i++) { const p = top[i - 1], q = top[i]; ctx.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); } ctx.stroke();
    if (X.melting) { ctx.fillStyle = 'rgba(140,200,255,.45)'; for (let i = 0; i < top.length; i += 6) { const p = top[i]; ctx.beginPath(); ctx.ellipse(p[0], bot[i][1] - z * 0.05, z * 0.25, z * 0.05, 0, 0, TAU); ctx.fill(); } } // little meltwater puddles at the foot
    top.length = 0; bot.length = 0; }
});
