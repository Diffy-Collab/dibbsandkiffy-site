// stage.js — soldiers sent to a flag stay there: nestmates bring them food, and a red cross marks the ones that leave because they're hurt.
'use strict';
{ const br = window.brain; window.brain = function (a) {
    if (window.NOSTAGE || !S.squads || a.xl || a.carry || a.next || a.retreat || !isFighter(a) || !sqFlag(sqOf(a)) || tAt(a.x, a.y) === T.WATER) return br.apply(this, arguments);
    if (a.hunger < 55 && S.tot.food >= 1) { spendFood(1); a.hunger = Math.min(100, a.hunger + 60); S.today.eat++; } // the same meal she would have walked home for
    if (a.hunger >= 15 && a.hunger < 41) return soldierBrain(a); // nothing in store: hold on until she's really starving
    return br.apply(this, arguments);
  }; }
X50.draws.push((tx0, tx1, ty0, ty1) => { if (!S.squads || cam.z < 6) return; for (const a of S.ants) { if (!a.retreat || a.dead || !isFighter(a) || !nearTile(a.x, a.y, tx0, tx1, ty0, ty1)) continue;
  const z = cam.z, r = Math.max(5, z * 0.26), x = wsx(a.px + 0.5), y = wsy(a.py) - r * 1.5; ctx.save(); ctx.fillStyle = '#fff4e2'; ctx.strokeStyle = '#3a1408'; ctx.lineWidth = Math.max(1, r * 0.16); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#d83a2a'; ctx.fillRect(x - r * 0.62, y - r * 0.21, r * 1.24, r * 0.42); ctx.fillRect(x - r * 0.21, y - r * 0.62, r * 0.42, r * 1.24); ctx.restore(); } });
