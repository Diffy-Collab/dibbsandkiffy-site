// The 50-idea expansion, part 7: new species and places. Weaver ants (tree nests), honeypot ants (living larders),
// army ants (a nomad colony that moves every few days), a deeper leafcutter fungus farm, and new starting regions.
'use strict';
SPECIES.push(
  { id: 'weaver', name: 'Weaver ant', sci: 'Oecophylla', body: '#c8782a', perk: 'Lives in the trees: climbs 50% faster and builds leaf nests without research. Bold fighters (+10% attack).', m: { climb: 1.5, leafnest: true, atk: 1.1 } },
  { id: 'honeypot', name: 'Honeypot ant', sci: 'Myrmecocystus', body: '#b8843a', perk: 'Desert ants with living larders: honeypot repletes from the start. Shrugs off heat waves.', m: { honey: true, heat: true } },
  { id: 'army', name: 'Army ant', sci: 'Eciton', body: '#5a2e18', perk: 'A nomad horde: +50% attack and big raids, but the colony packs up and moves every few days. Hard mode.', m: { atk: 1.5, nomad: true } });
x50fact('weaver', 'Species', 'Weaver ants', 'Weaver ants build nests out of living leaves. Workers form chains to pull leaf edges together, then hold their larvae like tubes of glue, squeezing them so they spin silk that stitches the leaves shut.');
x50fact('honeypot', 'Species', 'Honeypot ants', 'In the desert, honeypot ants store food inside living ants. Repletes hang from the ceiling with bellies swollen like grapes, full of nectar the colony can drink in dry times.');
x50fact('armyant', 'Species', 'Nomad colonies', 'Army ant colonies switch between a hunting phase, when they move to a new camp almost every night, and a resting phase, when the queen lays tens of thousands of eggs. Their "nest" is a ball of living ants called a bivouac.');
x50fact('fungusfarm', 'Food', 'The oldest farmers', 'Leafcutter ants have farmed fungus for about 50 million years. A weedy mold called Escovopsis can wreck their gardens, so the ants weed by hand and carry bacteria on their bodies that make natural medicine against it.');
// weavers climb fast and stitch leaf nests without research
X50.ticks.push(() => { if (!S.sp) return; const X = x50();
  if (S.sp.m.honey) { S.upg ||= {}; if (S.upg.honey !== 2) S.upg.honey = 2; if (!X.spTold) { X.spTold = 1; unlock('honeypot'); } }
  if (S.sp.m.leafnest && !X.spTold) { X.spTold = 1; unlock('weaver'); }
  if (S.sp.m.nomad && !X.spTold) { X.spTold = 1; unlock('armyant'); } });
// army ants: the bivouac moves every few days
X50.ticks.push(() => { if (!S.sp || !S.sp.m.nomad || !colonyReady(6)) return; const X = x50(); X.nomadAt ??= S.t + DAY * 3; if (S.t < X.nomadAt - DAY * 0.3 && !X.nomadWarn) return;
  if (!X.nomadWarn) { X.nomadWarn = 1; toast('The horde grows restless. The colony moves camp soon! Stock food and keep the brood close.', 'bad', 'armyant'); return; }
  if (S.t < X.nomadAt) return; X.nomadAt = S.t + DAY * (3 + R()); X.nomadWarn = 0; const dir = R() < 0.5 ? -1 : 1;
  for (let d = 26; d < 60; d++) { const x = S.home.x + dir * d, s = surf(x); if (s < WL - 1 && DIGT[getT(x, s)]) { x50().movePick = 1; movePickAt(x, s - 1); addResearch(3); toast('The army ants are on the move! A raiding column marches ahead to the new camp. (+3 research)', 'good', 'armyant'); break; } } });
// honeypots shrug off heat waves
X50.ticks.push(() => { if (S.sp && S.sp.m.heat && S.x50 && S.x50.wxOn && S.x50.wxOn.k === 'heat') for (const a of S.ants) if (a.y < surf(a.x)) a.hunger = Math.min(100, a.hunger + 0.6); });
// climbing speed for weavers: applied through the speed formula's night hook, which runs every step only at night, so use a light per-tick boost instead
X50.ticks.push(() => { if (!S.sp || !S.sp.m.climb) return; for (const a of S.ants) { const up = a.y < surf(a.x) - 1 && (tAt(a.x, a.y) === T.LEAF || tAt(a.x, a.y) === T.WOOD); if (up && !a.climbB) { a.climbB = 1; a.spd *= S.sp.m.climb; } else if (!up && a.climbB) { a.climbB = 0; a.spd /= S.sp.m.climb; } } });

// ---------- 30. the leafcutter fungus farm: blight and weeding ----------
X50.ticks.push(() => { if (!S.sp || !S.sp.m.fungus || !colonyReady(8) || !S.roomCount || !(S.roomCount.garden > 0)) return; const X = x50();
  if (!X.blight) { X.blightAt ??= S.t + DAY * (4 + R() * 3); if (S.t >= X.blightAt) { X.blightAt = S.t + DAY * (5 + R() * 4); X.blight = { until: S.t + DAY * 0.8 }; toast('Mold is spreading in your fungus garden! Workers are rushing in to weed it.', 'bad', 'fungusfarm'); unlock('fungusfarm'); } return; }
  if (S.t > X.blight.until) { X.blight = null; toast('The fungus garden is clean again.', 'good'); return; }
  const gk = [...S.rooms].filter(([k, r]) => r === 'garden' && roomOf(k)).map(([k]) => k), weeders = S.ants.filter(a => !a.dead && gk.includes(K(a.x, a.y))).length;
  if (weeders < 3) for (const k of gk) { const o = S.items.get(k); if (o && o.f > 0 && R() < 0.03) o.f--; } else if (R() < 0.05) X.blight.until -= DAY * 0.05; });
(() => { const br = window.brain; window.brain = function (a) { const b = S.x50 && S.x50.blight; if (b && a.caste === 'worker' && !a.carry && a.id % 3 === 0) { if (roomOf(K(a.x, a.y)) === 'garden' && (a.slot || 0) < crowdCap(a.x, a.y)) { a.goal = 'Weeding mold out of the fungus garden'; a.act = { t: 1.5 }; return; } if (goTo(a, (x, y, k) => roomOf(k) === 'garden' && standsFree(x, y), null, 4000)) { a.goal = 'Rushing to weed the fungus garden'; return; } } return br.apply(this, arguments); }; })();
X50.draws.push((tx0, tx1, ty0, ty1) => { if (!S.x50 || !S.x50.blight || cam.z < 6) return; const z = cam.z; for (const [k, r] of S.rooms) { if (r !== 'garden') continue; const x = KX(k), y = KY(k); if (!nearTile(x, y, tx0, tx1, ty0, ty1) || getT(x, y) !== T.AIR || hash(x, y, 81) > 0.4) continue; ctx.fillStyle = 'rgba(110,140,60,.55)'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(wsx(x + 0.3 + i * 0.2), wsy(y + 0.85 - hash(x, i, 82) * 0.2), z * 0.07, 0, TAU); ctx.fill(); } } });

// ---------- 17. new places to start: desert, jungle floor, the snowy north, a backyard ----------
const REGIONS = [['any', 'Wherever she lands'], ['meadow', 'Meadow'], ['forest', 'Forest'], ['desert', 'Desert'], ['jungle', 'Jungle floor'], ['pond', 'By a pond'], ['snowy', 'The snowy north'], ['backyard', 'A backyard']];
let regionPick = 'any';
(() => { const ss = window.setupScreen; window.setupScreen = function (mode) { const r = ss.apply(this, arguments); try { if (mode === 'sandbox') { const card = document.querySelector('#modal .card'); if (card && !card.querySelector('.regpick')) { const d = document.createElement('div'); d.className = 'regpick';
    d.innerHTML = '<b>Where</b><div>' + REGIONS.map(([k, n]) => `<button class="opt ${regionPick === k ? 'on' : ''}" data-r="${k}">${n}</button>`).join('') + '</div>'; d.querySelectorAll('button').forEach(b => b.onclick = () => { regionPick = b.dataset.r; d.querySelectorAll('button').forEach(o => o.classList.toggle('on', o === b)); });
    const hd = [...card.querySelectorAll('*')].find(e => e.children.length === 0 && e.textContent.trim() === 'Species'); if (hd) { const h = hd.cloneNode(); h.textContent = 'Where to start'; d.querySelector('b').remove(); hd.parentNode.insertBefore(h, hd); hd.parentNode.insertBefore(d, hd); } else card.appendChild(d); } } } catch (e) { } return r; };
  const bs = window.beginSetup; window.beginSetup = function () { const r = bs.apply(this, arguments); try { const reg = regionPick; if (S && !S.demo && S.cfg && S.cfg.mode === 'sandbox' && reg !== 'any') { x50().region = reg; const want = reg === 'snowy' ? 'forest' : reg === 'backyard' ? 'meadow' : reg;
    for (let d = 0; d < 3000; d += 7) { let hit = null; for (const x of [S.home.x + d, S.home.x - d]) if (biome(x) === want && surf(x) < WL - 2) { hit = x; break; } if (hit !== null) { S.home.x = hit; if (W.home) W.home.x = hit; if (W.gHome) W.gHome.x = hit; cam.x = hit; break; } } } } catch (e) { } return r; }; })();
// the snowy north: snow comes early and stays late
(() => { const sk = window.snowK; window.snowK = function () { const v = sk.apply(this, arguments); if (!S || !S.x50 || S.x50.region !== 'snowy') return v; const p = seasonP(); return Math.max(v, p > 0.66 ? Math.min(1, (p - 0.66) * 12) : p < 0.08 ? 1 - p / 0.08 : 0); }; })();
// a backyard: a fence, a flower bed and a garden hose, and people come by twice as often
X50.ticks.push(() => { const X = x50(); if (X.region === 'backyard' && X.humanAt && !X.byT) { X.byT = 1; X.humanAt = S.t + DAY * 2; } if (X.region === 'backyard' && X.humanAt > S.t + DAY * 5) X.humanAt = S.t + DAY * (2 + R() * 2); });
X50.draws.push((tx0, tx1) => { if (!S.x50 || S.x50.region !== 'backyard') return; const z = cam.z; if (z < 3) return;
  for (let px = Math.floor((tx0 - 4) / 6) * 6; px < tx1 + 6; px += 6) { const x = wsx(px), gy = wsy(surf(px)); if (Math.abs(px - S.home.x) < 10) continue; // a white picket fence in the back
    ctx.fillStyle = 'rgba(244,240,230,.92)'; ctx.fillRect(x - z * 0.25, gy - z * 5, z * 0.5, z * 5); ctx.beginPath(); ctx.moveTo(x - z * 0.25, gy - z * 5); ctx.lineTo(x, gy - z * 5.5); ctx.lineTo(x + z * 0.25, gy - z * 5); ctx.fill();
    ctx.fillRect(x - z * 0.25, gy - z * 4, z * 6, z * 0.35); ctx.fillRect(x - z * 0.25, gy - z * 1.8, z * 6, z * 0.35); }
  const hx = S.home.x + 28; if (hx > tx0 - 6 && hx < tx1 + 6) { const x = wsx(hx), gy = wsy(surf(hx)); ctx.strokeStyle = '#2e8a3c'; ctx.lineWidth = Math.max(2, z * 0.35); ctx.beginPath(); ctx.moveTo(x - z * 8, gy - z * 0.2); for (let i = 0; i < 6; i++) ctx.quadraticCurveTo(x - z * (7 - i * 2.5), gy - z * (i % 2 ? 0.2 : 1.6), x - z * (5.5 - i * 2.5), gy - z * 0.2); ctx.stroke(); ctx.fillStyle = '#c8b030'; ctx.fillRect(x + z * 7, gy - z * 0.9, z * 1.6, z * 0.7); } });
