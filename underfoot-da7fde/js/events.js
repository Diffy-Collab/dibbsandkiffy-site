// The 50-idea expansion, part 3: the world. Hail, heat waves and flash floods with a weather radio,
// spring groundwater, people (picnics, sprinklers), seasonal festivals and a bug hotel.
'use strict';
const surfAnts = () => S.ants.filter(a => !a.dead && a.y < surf(a.x) && a.caste !== 'queen');
const sheltered = a => (typeof bushCover === 'function' && bushCover(a.x, a.y)) || (typeof covered === 'function' && covered(a.x, a.y)) || tAt(a.x, a.y - 1) === T.LEAF || tAt(a.x, a.y - 2) === T.LEAF;
const yearDay = () => Math.floor(dayOf(S.t)) % 24;
const WX = { hail: ['Hailstorm', 'Ants caught outside get hurt. Bushes, leaf canopies and leaves give shelter.'], heat: ['Heat wave', 'The middle of the day is dangerous outside. Foragers wait it out underground.'], flood: ['Flash flood', 'A sudden downpour. Low tunnels can fill fast. Close entrances with walls or gates.'] };
x50fact('weather', 'Weather', 'Ants and the weather', 'Ants feel changes in air pressure and humidity. Many colonies close their entrances or move brood deeper before a storm, and foragers stay home in the hottest hours.');
x50fact('groundwater', 'Soil', 'The water table', 'Below a certain depth, the soil is soaked: that level is the water table. It rises after snow melts in spring and sinks in dry summers. Ant nests are dug above it, or their deepest rooms flood.');
x50fact('picnic', 'Neighbors', 'Living near people', 'Many ants live right next to people: in lawns, under sidewalks and in parks. Dropped crumbs are a feast, but mowers, sprinklers and shoes are real dangers.');
x50fact('bughotel', 'Plants', 'Bug hotels', 'A bug hotel is a stack of hollow stems, wood with holes and pine cones. Solitary bees lay eggs in the tubes, and ladybugs and lacewings hide over winter. More pollinators means more flowers, and more nectar for ants.');

// ---------- 13 + 19. storms with a weather radio ----------
X50.ticks.push(() => {
  const X = x50(); if (!colonyReady(4)) return; const se = season();
  const WXSEA = { heat: [1], hail: [0, 1], flood: [0, 2] }, left = 6 - (dayOf(S.t) % 6); // weather belongs to its season: no heat waves in the fall
  if (X.wx && !X.wxOn && S.t >= X.wx.at && !WXSEA[X.wx.k].includes(se)) X.wx = null;
  if (!X.wx && left > 2) { const opts = se === 0 ? ['flood', 'hail'] : se === 1 ? ['heat', 'hail', 'heat'] : se === 2 ? ['flood'] : []; if (opts.length) X.wx = { k: opts[Math.floor(R() * opts.length)], at: S.t + DAY * Math.min(3 + R() * 4, left - 0.8), told: 0 }; }
  const w = X.wx; if (!w) return;
  if (!w.told && w.at - S.t < DAY) { w.told = 1; if (typeof fcRadioToast === 'function') fcRadioToast(w); else toast('Weather radio: level ' + threatLv(w.k, w.at) + ' ' + WX[w.k][0].toLowerCase() + ' expected tomorrow. ' + WX[w.k][1], 'bad', 'weather'); unlock('weather'); }
  if (S.t >= w.at && !X.wxOn) { const LV = threatLv(w.k, w.at), LM = lvMul(LV); X.wxOn = { k: w.k, lv: LV, until: S.t + (w.k === 'heat' ? BIO : w.k === 'hail' ? BIO * 0.12 : BIO * 0.3) * LM }; X.wx = null;
    if (w.k === 'flood') { startRain(BIO * 0.3 * LM, false); if (S.rain) S.rain.heavy = 1.6 + LV * 0.45; }
    threatBegin(w.k, LV); toast('Level ' + LV + ' ' + WX[w.k][0].toLowerCase() + '! ' + WX[w.k][1], 'bad', 'weather'); }
  const on = X.wxOn; if (!on) return; if (S.t > on.until) { X.wxOn = null; toast('The ' + WX[on.k][0].toLowerCase() + ' is over.', 'good'); return; }
  if (on.k === 'hail') { for (const a of surfAnts()) if (!sheltered(a) && R() < 0.08 * lvMul(on.lv)) { a.hp -= 3; if (a.hp <= 0) killAnt(a, 'hail'); } for (const e of S.ents) if (e.kind === 'flower' && !e.dead && R() < 0.05) e.amt = Math.max(0, (e.amt || 0) - 1); }
  if (on.k === 'heat' && tod() > 0.22 && tod() < 0.5) for (const a of surfAnts()) if (!sheltered(a)) { a.hunger -= 0.6; if (R() < 0.04) { a.hp -= 1; if (a.hp <= 0) killAnt(a, 'heat'); } }
});
(() => { const br = window.brain; window.brain = function (a) { const on = S.x50 && S.x50.wxOn; if (on && a.caste === 'worker' && a.y < surf(a.x) && !sheltered(a) && (on.k === 'hail' || (on.k === 'heat' && tod() > 0.2 && tod() < 0.52))) { if (goTo(a, (x, y) => underground(x, y), null, 2500)) { a.goal = on.k === 'hail' ? 'Running from the hail' : 'Waiting out the heat'; return; } } return br.apply(this, arguments); }; })();
X50.orders.push({ id: 'radio', title: 'Weather radio', html: () => { const X = x50(), w = X.wx, on = X.wxOn; const when = t => { const d = (t - S.t) / DAY; return d < 1 ? 'within a day' : d < 2 ? 'in about 2 days' : 'in ' + Math.round(d) + ' days'; };
  return on ? `<b style="color:#ff8a7a">Now: ${WX[on.k][0]}.</b> ${WX[on.k][1]}` : w && w.at - S.t < DAY * 3 ? `Forecast: <b>${WX[w.k][0]}</b> ${when(w.at)}. ${WX[w.k][1]}` : 'Forecast: calm for the next few days. Regular rain can still come and go.'; } });
X50.draws.push(() => {
  const on = S.x50 && S.x50.wxOn; if (!on) return; const t = performance.now() / 1000;
  if (on.k === 'hail') { ctx.save(); ctx.fillStyle = 'rgba(40,50,70,.16)'; ctx.fillRect(0, 0, CW, CHh); ctx.fillStyle = 'rgba(240,246,255,.9)';
    for (let i = 0; i < 90; i++) { const x = wrapX(hash(i, 1, 71) * (CW + 80) + t * 30), y = wrapY(hash(i, 2, 71) * (CHh + 80) + t * (380 + hash(i, 3, 71) * 200)), gy = wsy(gtop(Math.floor((x - CW / 2) / cam.z + cam.x))); if (y > gy) continue; ctx.beginPath(); ctx.arc(x, y, 1.6 + hash(i, 4, 71) * 2, 0, TAU); ctx.fill(); }
    ctx.restore(); }
  if (on.k === 'heat' && tod() > 0.18 && tod() < 0.55) { ctx.save(); ctx.fillStyle = 'rgba(255,150,40,.08)'; ctx.fillRect(0, 0, CW, CHh); ctx.strokeStyle = 'rgba(255,240,220,.12)'; ctx.lineWidth = 2;
    for (let i = 0; i < 14; i++) { const x0 = wrapX(hash(i, 5, 72) * (CW + 80)), gx = Math.floor((x0 - CW / 2) / cam.z + cam.x), gy = wsy(gtop(gx)); ctx.beginPath(); for (let k = 0; k < 8; k++) { const y = gy - 6 - k * 7; ctx.lineTo(x0 + Math.sin(t * 3 + k + i) * 4, y); } ctx.stroke(); } ctx.restore(); }
});

// ---------- 14. spring groundwater seeps into the deepest tunnels ----------
X50.ticks.push(() => {
  const X = x50(); X.wt ??= 26 + Math.floor(hash(W.seed, 3, 73) * 14); if (season() !== 0 || yearDay() > 4) return;
  for (const a of S.ants) { if (a.dead || a.y - surf(a.x) < X.wt || R() > 0.03) continue; addWater(a.x, a.y, 0.35);
    if ((X.gwYear ?? -1) !== Math.floor(dayOf(S.t) / 24)) { X.gwYear = Math.floor(dayOf(S.t) / 24); toast('Spring groundwater is seeping into your deepest tunnels (below ' + X.wt + ' tiles). Keep brood and food above that.', 'bad', 'groundwater', a); unlock('groundwater'); } }
});
X50.orders.push({ id: 'wt', title: 'Water table', show: () => !!x50().gwYear || (S.stats.maxDepth || 0) > 20, html: () => `Here the soil gets soaked about <b>${x50().wt ?? '?'} tiles</b> down. For the first days of each spring, groundwater seeps into tunnels deeper than that.` });

// ---------- 16. people: picnics and sprinklers ----------
X50.ticks.push(() => {
  const X = x50(); if (!colonyReady(6)) return; const se = season();
  if (X.mow) X.mow = null; // the lawnmower event was removed; one left in an older save just goes away
  if (X.mow) { const m = X.mow; if (S.t < m.start) { } else { m.x += m.dir * 3; for (const a of surfAnts()) if (Math.abs(a.x - m.x) < 2 && R() < 0.5) killAnt(a, 'mower'); for (const e of S.ents) if (e.kind === 'flower' && !e.dead && Math.abs(e.x - m.x) < 1.5) { e.amt = 0; e.mowed = S.t; } if (Math.abs(m.x - S.home.x) > 95) { X.mow = null; toast('The lawnmower is gone.', 'good'); } } }
  if (X.spr) { if (S.t > X.spr.until) X.spr = null; else for (let i = 0; i < 3; i++) { const x = X.spr.x + Math.round((R() - 0.5) * 8); addWater(x, landTop(x) - 1, 0.25); } }
  if (X.picnic && S.t > X.picnic.until) X.picnic = null;
  if (se === 3 || isNight()) return; X.humanAt ??= S.t + DAY * (4 + R() * 4); if (S.t < X.humanAt) return; X.humanAt = S.t + DAY * (5 + R() * 5);
  const k = ['picnic', 'spr', 'picnic'][Math.floor(R() * 3)], side = R() < 0.5 ? -1 : 1, x = S.home.x + side * (18 + Math.floor(R() * 20));
  if (k === 'picnic') { X.picnic = { x, until: S.t + DAY * 1.5 }; for (let i = 0; i < 6; i++) { const fx = x - 3 + i, kind = ['berries', 'seeds', 'berries', 'carcass', 'seeds', 'berries'][i]; mkFood(kind, fx, surf(fx) - 1, { found: false, amt: kind === 'carcass' ? 8 : 6, picnic: true }); } toast('People are having a picnic ' + (side < 0 ? 'to the left' : 'to the right') + '! Crumbs everywhere. Send scouts!', 'good', 'picnic', { x, y: surf(x) }); unlock('picnic'); }
  if (k === 'mow') { const dir = R() < 0.5 ? -1 : 1; X.mow = { x: S.home.x - dir * 90, dir, start: S.t + DAY * 0.15 }; toast('A lawnmower is coming soon from the ' + (dir > 0 ? 'left' : 'right') + '! Get your foragers underground.', 'bad', 'picnic'); unlock('picnic'); }
  if (k === 'spr') { X.spr = { x, until: S.t + BIO * 0.3 }; toast('Someone turned on a sprinkler nearby. The ground there will flood.', 'bad', 'picnic', { x, y: surf(x) }); }
});
(() => { const br = window.brain; window.brain = function (a) { const m = null; if (m && a.caste !== 'queen' && a.y < surf(a.x) && Math.abs(a.x - m.x) < 25 && S.t > m.start - DAY * 0.1) { if (goTo(a, (x, y) => underground(x, y), null, 2500)) { a.goal = 'Hiding from the lawnmower'; return; } } return br.apply(this, arguments); }; })();
X50.draws.push((tx0, tx1) => {
  const X = S.x50; if (!X) return; const z = cam.z, t = performance.now() / 1000;
  if (X.picnic && X.picnic.x > tx0 - 8 && X.picnic.x < tx1 + 8) { const x0 = X.picnic.x - 4, y = wsy(surf(X.picnic.x)) ; ctx.save(); // a checked blanket and a basket
    for (let i = 0; i < 16; i++) { ctx.fillStyle = i % 2 ? '#d8302a' : '#f6efe6'; ctx.fillRect(wsx(x0 + i * 0.5), y - z * 0.06, z * 0.5 + 0.5, z * 0.1); }
    const bx = wsx(X.picnic.x + 4.3), bw = z * 2.6, bh = z * 2; ctx.fillStyle = '#b07a3e'; ctx.beginPath(); ctx.moveTo(bx, y - bh); ctx.lineTo(bx + bw, y - bh); ctx.lineTo(bx + bw * 0.92, y); ctx.lineTo(bx + bw * 0.08, y); ctx.closePath(); ctx.fill();
    ctx.save(); ctx.clip(); for (let r = 0; r < 6; r++) for (let c = 0; c < 8; c++) { ctx.fillStyle = (r + c) % 2 ? '#8a5a2a' : '#c89052'; ctx.fillRect(bx + c * bw / 8, y - bh + r * bh / 6, bw / 8 - 1, bh / 6 - 1); } ctx.restore();
    ctx.fillStyle = '#7a4e22'; ctx.fillRect(bx - z * 0.1, y - bh - z * 0.25, bw + z * 0.2, z * 0.3); ctx.strokeStyle = '#7a4e22'; ctx.lineWidth = Math.max(1.5, z * 0.14); ctx.beginPath(); ctx.arc(bx + bw / 2, y - bh, bw * 0.38, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = '#d8302a'; ctx.beginPath(); ctx.moveTo(bx + bw * 0.1, y - bh - z * 0.2); ctx.lineTo(bx + bw * 0.45, y - bh - z * 0.2); ctx.lineTo(bx + bw * 0.3, y - bh + z * 0.6); ctx.fill(); ctx.restore(); }
  if (false && X.mow && S.t >= X.mow.start) { // the lawnmower was removed const mx = wsx(X.mow.x), y = wsy(surf(Math.round(X.mow.x))), d = X.mow.dir; ctx.save(); ctx.translate(mx, y); ctx.scale(d, 1); // a giant mower rolling past: rounded deck, treaded tires, flying clippings
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(0, -z * 0.1, z * 11, z * 0.6, 0, 0, TAU); ctx.fill();
    const dg = ctx.createLinearGradient(0, -z * 15, 0, -z * 4); dg.addColorStop(0, '#ff6a5a'); dg.addColorStop(0.35, '#d8302a'); dg.addColorStop(1, '#7a1410');
    ctx.fillStyle = dg; ctx.beginPath(); ctx.moveTo(-z * 10.5, -z * 4.2); ctx.lineTo(-z * 10.5, -z * 9); ctx.quadraticCurveTo(-z * 10, -z * 15, -z * 3, -z * 15.5); ctx.lineTo(z * 4, -z * 15.5); ctx.quadraticCurveTo(z * 10.5, -z * 15, z * 10.8, -z * 8.5); ctx.lineTo(z * 10.8, -z * 4.2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.beginPath(); ctx.moveTo(-z * 9, -z * 10); ctx.quadraticCurveTo(-z * 8.5, -z * 14.4, -z * 3, -z * 14.7); ctx.lineTo(z * 2, -z * 14.7); ctx.quadraticCurveTo(-z * 5, -z * 13.8, -z * 9, -z * 10); ctx.fill(); // shine
    ctx.fillStyle = '#2a2a2e'; ctx.fillRect(-z * 10.8, -z * 4.6, z * 21.8, z * 1); ctx.fillStyle = '#6a6e76'; ctx.fillRect(-z * 10.8, -z * 4.6, z * 21.8, z * 0.25); // rubber skirt and trim
    ctx.fillStyle = '#1e1e22'; for (let i = 0; i < 7; i++) ctx.fillRect(z * (4 + i * 0.9), -z * 13, z * 0.45, z * 3.2); // side vents
    ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 2; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(z * (12 + i * 1.5), -z * (6 + i * 1.6)); ctx.lineTo(z * (15 + i * 1.5), -z * (6 + i * 1.6)); ctx.stroke(); } // motion lines
    for (const wx of [-6.5, 6.5]) { ctx.save(); ctx.translate(wx * z, -z * 3.1); ctx.fillStyle = '#18181b'; ctx.beginPath(); ctx.arc(0, 0, z * 3.1, 0, TAU); ctx.fill(); ctx.rotate(-t * 5);
      ctx.fillStyle = '#2c2c31'; for (let i = 0; i < 18; i++) { ctx.save(); ctx.rotate(i / 18 * TAU); ctx.fillRect(-z * 0.25, -z * 3.1, z * 0.5, z * 0.5); ctx.restore(); } // treads
      const hg = ctx.createRadialGradient(-z * 0.3, -z * 0.3, z * 0.1, 0, 0, z * 1.4); hg.addColorStop(0, '#f2f4f8'); hg.addColorStop(1, '#7a808a'); ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(0, 0, z * 1.35, 0, TAU); ctx.fill();
      ctx.fillStyle = '#4a4e56'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(Math.cos(i * 1.257) * z * 0.8, Math.sin(i * 1.257) * z * 0.8, z * 0.16, 0, TAU); ctx.fill(); } ctx.restore(); }
    ctx.fillStyle = 'rgba(110,190,80,.9)'; for (let i = 0; i < 18; i++) { const u = (t * 2.2 + i / 18) % 1; ctx.save(); ctx.translate(-z * (10 + u * 7), -z * (1 + Math.sin(u * Math.PI) * 4 + hash(i, 1, 74) * 2)); ctx.rotate(u * 9 + i); ctx.fillRect(-z * 0.25, -z * 0.05, z * 0.5, z * 0.1); ctx.restore(); } ctx.restore(); }
  if (X.spr && X.spr.x > tx0 - 10 && X.spr.x < tx1 + 10) { const sx = wsx(X.spr.x + 0.5), sy = wsy(surf(X.spr.x)); ctx.save(); ctx.fillStyle = '#6a7480'; ctx.fillRect(sx - z * 0.3, sy - z * 1.2, z * 0.6, z * 1.2); ctx.fillStyle = 'rgba(150,210,255,.75)';
    for (let i = 0; i < 40; i++) { const u = (t * 0.9 + i / 40) % 1, ang = Math.PI * (0.15 + 0.7 * hash(i, 2, 75)) + Math.sin(t) * 0.3, d = u * z * 5; ctx.beginPath(); ctx.arc(sx - Math.cos(ang) * d, sy - z * 1.2 - Math.sin(ang) * d * 1.2 + u * u * z * 4, z * 0.07, 0, TAU); ctx.fill(); } ctx.restore(); }
});

// ---------- 18. festivals: Spring Bloom and First Frost ----------
X50.ticks.push(() => {
  const X = x50(); if (!colonyReady(3)) return; const key = Math.floor(dayOf(S.t) / 24) + ':' + season(), d = yearDay() % 6;
  if (d !== 0 || X.festKey === key || (season() !== 0 && season() !== 3)) return; X.festKey = key; X.fest = { k: season() === 0 ? 'bloom' : 'frost', until: S.t + DAY };
  if (season() === 0) { for (let i = 0; i < 5; i++) { const x = S.home.x + Math.round((R() - 0.5) * 40); mkFood('flower', x, surf(x) - 1, { amt: 5, found: false }); } for (let i = 0; i < 3; i++) { const x = S.home.x + Math.round((R() - 0.5) * 30); mkCreature('butterfly', x, surf(x) - 6, {}); }
    addResearch(5); toast('Spring Bloom festival! New flowers and butterflies arrive. (+5 research)', 'good', 'myrmeco'); }
  else { for (let i = 0; i < 6; i++) { const x = S.home.x + Math.round((R() - 0.5) * 24); mkCreature('springtail', x, surf(x) - 1, {}); } addResearch(5); toast('First Frost festival! Snow fleas come out to hop on the frost: easy food. (+5 research)', 'good'); }
});
X50.draws.push(() => {
  const f = S.x50 && S.x50.fest; if (!f || S.t > f.until) return; const t = performance.now() / 1000, k = Math.min(1, (f.until - S.t) / (DAY * 0.2));
  ctx.save(); ctx.globalAlpha = 0.85 * k;
  if (f.k === 'bloom') for (let i = 0; i < 26; i++) { const x = (hash(i, 1, 76) * CW + t * 40) % CW, y = (hash(i, 2, 76) * CHh * 0.6 + Math.sin(t + i) * 30 + t * 18) % (CHh * 0.7); ctx.fillStyle = ['#ffb3c8', '#fff0f4', '#ffd2e0'][i % 3]; ctx.beginPath(); ctx.ellipse(x, y, 4, 2.4, t + i, 0, TAU); ctx.fill(); }
  else { for (let i = 0; i < 22; i++) { const x = hash(i, 3, 77) * CW, y = (hash(i, 4, 77) * CHh * 0.6 + t * 12) % (CHh * 0.7); ctx.strokeStyle = 'rgba(230,245,255,.9)'; ctx.lineWidth = 1.2; for (let a = 0; a < 3; a++) { ctx.beginPath(); ctx.moveTo(x - Math.cos(a * 1.05) * 5, y - Math.sin(a * 1.05) * 5); ctx.lineTo(x + Math.cos(a * 1.05) * 5, y + Math.sin(a * 1.05) * 5); ctx.stroke(); } } }
  ctx.restore();
});

// ---------- 20. the bug hotel ----------
Object.assign(BUILDS, { hotel: ['Bug hotel', null, 'Tap the ground (10 food). Solitary bees move in, so flowers nearby make nectar faster. Ladybugs hide in it over winter.'] });
NEST_TAP.hotel = 1; if (typeof BUILD_TIER !== 'undefined') BUILD_TIER.hotel = 3;
(() => { const nt = window.nestTap; window.nestTap = function (x, y) { if (buildType !== 'hotel') return nt.apply(this, arguments); const X = x50(); X.hotels ||= []; const s = landTop(x);
  if (s >= WL - 1 || getT(x, s - 1) !== T.AIR) { toast('Pick dry, open ground.'); return; } if (X.hotels.some(h => Math.abs(h.x - x) < 20)) { toast('There is already a bug hotel close by.'); return; } if (!spendFood(10)) { toast('A bug hotel costs 10 food.'); return; }
  X.hotels.push({ x, at: S.t }); toast('Bug hotel built! Bees will move in and help the flowers nearby.', 'good', 'bughotel', { x, y: s }); unlock('bughotel'); }; })();
X50.ticks.push(() => { const X = x50(); if (!X.hotels || !X.hotels.length) return; for (const e of S.ents) if (e.kind === 'flower' && !e.dead && X.hotels.some(h => Math.abs(h.x - e.x) < 30)) e.amt = Math.min((e.amt || 0) + 0.02, 7);
  if (R() < 0.01 && season() !== 3) { const h = X.hotels[Math.floor(R() * X.hotels.length)]; if (S.ents.filter(c => c.kind === 'bee' && !c.dead).length < 4) mkCreature('bee', h.x, landTop(h.x) - 3, {}); } });
X50.draws.push((tx0, tx1) => { const X = S.x50; if (!X || !X.hotels) return; const z = cam.z, t = performance.now() / 1000;
  for (const h of X.hotels) { if (h.x < tx0 - 4 || h.x > tx1 + 4) continue; const x = wsx(h.x + 0.5), y = wsy(gtop(h.x)); ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(0, 0, z * 1.6, z * 0.25, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#8a5a32'; ctx.fillRect(-z * 0.12, -z * 1.2, z * 0.24, z * 1.2); ctx.fillStyle = '#a8743e'; ctx.fillRect(-z * 1.2, -z * 3.4, z * 2.4, z * 2.2); // post and box
    ctx.fillStyle = '#6a3e1c'; ctx.beginPath(); ctx.moveTo(-z * 1.45, -z * 3.3); ctx.lineTo(0, -z * 4.3); ctx.lineTo(z * 1.45, -z * 3.3); ctx.closePath(); ctx.fill(); // roof
    for (let i = 0; i < 8; i++) { const cx = -z * 0.8 + (i % 4) * z * 0.53, cy = -z * 3 + Math.floor(i / 4) * z * 0.5; ctx.fillStyle = '#e8cf9a'; ctx.beginPath(); ctx.arc(cx, cy, z * 0.22, 0, TAU); ctx.fill(); ctx.fillStyle = '#3a2410'; ctx.beginPath(); ctx.arc(cx, cy, z * 0.1, 0, TAU); ctx.fill(); } // hollow stems
    ctx.fillStyle = '#7a5230'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(-z * 0.6 + i * z * 0.6, -z * 1.75, z * 0.25, z * 0.32, 0, 0, TAU); ctx.fill(); } // pine cones
    ctx.fillStyle = '#ffd54a'; for (let i = 0; i < 3; i++) { const a = t * 2 + i * 2.1; ctx.beginPath(); ctx.ellipse(Math.cos(a) * z * 1.8, -z * 3.2 + Math.sin(a * 1.3) * z * 0.6, z * 0.12, z * 0.08, 0, 0, TAU); ctx.fill(); } // bees buzzing
    ctx.restore(); } });
