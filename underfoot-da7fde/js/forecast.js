// forecast.js — how much the Coming up panel tells you depends on what your colony has found, built and learned.
// Weather: dig up the old radio (level 1: "bad weather is coming"), build a weather vane (level 2: "hailstorm, level 1-2"),
//   research Reading the sky (level 3: "level 2 hailstorm, tomorrow").
// Enemies: a barracks or guard post (level 1: "enemies on the move"), a trophy from that kind of enemy (level 2: you know
//   their signs), research Know your enemy (level 3: exact level and side). Watchful scouts tells one step more.
// With nothing, you only get "Trouble ahead" about a day before it hits. Winter always comes on time and is always known.
'use strict';
const FC_FAM = { flood: 'wx', hail: 'wx', heat: 'wx', drought: 'wx', raid: 'foe', rival: 'foe', boss: 'foe', army: 'foe', slave: 'foe', peck: 'foe' };
x50fact('oldradio', 'Colony', 'The old radio', 'Lots of human junk ends up underground: bottle caps, buttons, even old radios. Ants nest in and around it like any other stone. In this game the radio still crackles out the weather.');
x50fact('wxlore', 'Nature', 'Ants read the weather', 'Ants sense changes in air pressure, humidity and temperature. Many species close their nest doors or carry brood deeper before a heavy rain, hours before it starts.');
x50fact('foelore', 'Colony', 'Knowing the enemy', 'Ants recognize enemies by smell. A colony that has fought a kind of enemy before reacts faster the next time: guards rush to the doors and alarm scent spreads quickly.');
TECH.push({ id: 'wxlore', br: 'Foresight', name: 'Reading the sky', cost: 50, needs: [], real: true, fact: 'wxlore', d: 'Weather forecasts give the exact level and timing. Works once you have the old radio and a weather vane.' },
  { id: 'foelore', br: 'Foresight', name: 'Know your enemy', cost: 60, needs: [], real: true, fact: 'foelore', d: 'Forecasts of enemies you have a trophy for give the exact level and the side they come from.' });
TECHBY.wxlore = TECH[TECH.length - 2]; TECHBY.foelore = TECH[TECH.length - 1];
{ const p = PERKS.find(p => p[0] === 'scout'); if (p) p[2] = 'Every forecast tells you one step more than you\'d otherwise know, and comes a little earlier.'; }

function intel(kind) {
  const fam = FC_FAM[kind]; if (!fam) return 3; const X = x50(); let L = 0;
  if (fam === 'wx') { if (X.radio && X.radio.found) L = 1; if (L >= 1 && (X.vanes || []).length) L = 2; if (L >= 2 && hasTech('wxlore')) L = 3; }
  else { if ((X.traps || []).some(t => t.k === 'post') || (S.roomCount && S.roomCount.barracks > 0)) L = 1; const ks = (TH[kind] && TH[kind].combat) || [];
    if (L >= 1 && (X.trophies || []).some(t => ks.includes(t.k))) L = 2; if (L >= 2 && hasTech('foelore')) L = 3; }
  if (perkM('scout') > 1) L = Math.min(3, L + 1);
  return L;
}
function fcRange(f) { const lv = Math.round(f.lv), up = hash(lv * 13 + f.kind.length, Math.round(f.days * 0) + 5, 77) > 0.5; let lo = up ? lv : lv - 1, hi = up ? lv + 1 : lv; if (lo < 1) { lo = 1; hi = 2; } if (hi > 5) { hi = 5; lo = 4; } return [lo, hi]; }
const WX_SEASON = [['flood', 'hail'], ['heat', 'hail', 'drought'], ['flood'], []];
function fcHow(kind, L) { // what would tell you more
  const fam = FC_FAM[kind], X = x50();
  if (fam === 'wx') return L < 1 ? (X.radio ? 'Dig toward the crackling sound to find the old radio.' : 'Something buried near the nest may help.') : L < 2 ? 'Build a weather vane to learn what kind, and how bad.' : L < 3 ? 'Research Reading the sky for the exact level.' : '';
  if (fam === 'foe') return L < 1 ? 'Build a barracks or a guard post to hear of enemies sooner.' : L < 2 ? 'Beat one of these enemies once, and its trophy teaches your soldiers its signs.' : L < 3 ? 'Research Know your enemy for the exact level and side.' : '';
  return '';
}
function fcWindow(f, WIN) { return intel(f.kind) === 0 ? 1 : WIN; }
function fcRow(f, lvp, rdp, first) {
  const X = x50(), L = intel(f.kind), fam = FC_FAM[f.kind], name = TH[f.kind].n, open = X.trOpen === f.kind;
  const qbars = `<span class="lv">${[1, 2, 3, 4, 5].map(() => '<i style="background:rgba(255,255,255,.12)"></i>').join('')}</span>`;
  let title, bars, when, sub = '';
  if (f.kind === 'winter' || L >= 3) { bars = lvp(f.lv); title = f.kind === 'winter' ? `Level ${f.lv} winter ahead` : `Level ${f.lv} ${esc(name)}`; when = f.kind === 'winter' ? (f.days < 1 ? 'winter starts tomorrow' : `winter starts in ${Math.ceil(f.days)} days`) : whenWord(f.days) + (f.side ? (f.side < 0 ? ' · from the left' : ' · from the right') : ''); }
  else if (L === 2) { const [lo, hi] = fcRange(f); bars = `<span class="lv">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= lo ? 'on' : ''}" style="${i > lo && i <= hi ? 'background:rgba(232,106,74,.45)' : ''}"></i>`).join('')}</span>`; title = `${esc(name.charAt(0).toUpperCase() + name.slice(1))}, level ${lo}–${hi}`; when = whenWord(f.days); }
  else if (L === 1) { bars = qbars; const poss = fam === 'wx' ? WX_SEASON[season()].map(k => 'a ' + TH[k].n) : ['raiders', 'a woodpecker', 'an anteater', 'army ants', 'slave-makers'];
    title = fam === 'wx' ? 'Bad weather is coming' : 'Enemies are on the move'; sub = `Could be ${poss.length > 1 ? poss.slice(0, -1).join(', ') + ' or ' + poss[poss.length - 1] : poss[0] || 'anything'}.`; when = f.days < 1.5 ? 'in about a day' : 'in a few days'; }
  else { bars = qbars; title = 'Trouble ahead'; sub = 'Something is coming, but your colony can\'t tell what.'; when = 'soon'; }
  const r = readiness(f.kind, f.lv), w = readyWord(r, hash(f.lv * 7 + f.kind.length, 3, 91) - 0.5), how = fcHow(f.kind, L);
  const tips = L >= 2 || f.kind === 'winter' ? r.f.slice().sort((a, b) => b.w - a.w).map(x => `<li class="${x.v >= 0.7 ? 'ok' : ''}">${esc(x.t)}</li>`).join('') : '';
  return `<button class="trow" data-k="${f.kind}"><div class="tl">${bars} ${title}</div><div class="ts"><span>${when}</span>${L >= 2 || f.kind === 'winter' ? rdp(w) : '<span style="opacity:.7">?</span>'}</div>${sub ? `<div class="ts"><span>${esc(sub)}</span></div>` : ''}${open || (first && X.trOpen !== 'none') ? `<ul class="tips">${tips}${how ? `<li style="color:#ffd27a">${esc(how)}</li>` : ''}</ul>` : ''}</button>`;
}
// the weather radio's warning follows what you know
function fcRadioToast(w) { const L = intel(w.k), f = { kind: w.k, lv: threatLv(w.k, w.at), days: 1 };
  if (L === 0) return; // no radio yet: nobody hears it coming
  if (L === 1) return toast('The old radio crackles: bad weather is coming tomorrow.', 'bad', 'weather');
  if (L === 2) { const [lo, hi] = fcRange(f); return toast(`Weather vane and radio: ${TH[w.k].n}, level ${lo}–${hi}, expected tomorrow. ${WX[w.k][1]}`, 'bad', 'weather'); }
  toast('Weather radio: level ' + f.lv + ' ' + WX[w.k][0].toLowerCase() + ' expected tomorrow. ' + WX[w.k][1], 'bad', 'weather'); }
// the Orders radio tab needs the radio
(() => { const o = X50.orders.find(o => o.id === 'radio'); if (!o) return; const h = o.html; o.html = () => { const X = x50(); if (!(X.radio && X.radio.found)) return X.radio ? 'No radio yet. Your ants heard a crackling sound in the soil: dig toward the ? marker to find it.' : 'No way to hear the weather yet.'; return h(); }; })();

// ---------- the old radio, buried near the nest ----------
X50.ticks.push(() => { if (S.demo || S.mode === 'challenge') return; const X = x50();
  if (!X.radio && typeof colonyReady === 'function' && colonyReady(4)) { const side = R() < 0.5 ? -1 : 1;
    for (let d = 22; d < 60 && !X.radio; d++) for (const sd of [side, -side]) { const x = S.home.x + sd * d, y = surf(x) + 11 + Math.floor(R() * 4); if ([-3, -2, -1, 1, 2].some(q => [0, 3, 6].some(v => !SOLID[getT(x + q, y - v)]))) continue; if (surf(x) >= WL || !DIGT[getT(x, y)] || getT(x, surf(x)) === T.WATER || N4.some(([dx, dy]) => !SOLID[getT(x + dx, y + dy)])) continue; /* buried in solid soil, not already showing in a tunnel wall */
      X.radio = { x, y, found: false, b: 1 }; toast(`Your ants hear a strange crackling in the soil ${sd < 0 ? 'left' : 'right'} of the nest. Something is buried there: dig down to it.`, 'fact', undefined, { x, y: surf(x) - 1 }); break; } }
  const r = X.radio; if (r && !r.found && (r.b ? bigTouched({ x0: r.x - 3, y0: r.y - 7, w: 6, h: 8 }) : !SOLID[getT(r.x, r.y)] || N4.some(([dx, dy]) => !SOLID[getT(r.x + dx, r.y + dy)]))) { /* found once ants dig it out or open a tunnel beside it */ r.found = true; toast('Your diggers found an old radio! It still crackles out the weather, so now you\'ll hear when bad weather is coming. Build a weather vane next to learn more.', 'good', undefined, { x: r.x, y: r.y }); unlock('oldradio'); if (typeof chron === 'function') chron('find', 'Dug up an old radio', { x: r.x, y: r.y }); }
});
X50.draws.push((tx0, tx1) => { const X = S.x50; if (!X) return; const r = X.radio, z = cam.z; if (!r || r.x < tx0 - 4 || r.x > tx1 + 3 || z < 4) return;
  if (!r.found) { const s = gtop(r.x), x = wsx(r.x + 0.5), y = wsy(s) - z * 0.9 - Math.abs(Math.sin(S.t * 2)) * z * 0.2; // a little bobbing marker above the spot
    ctx.save(); ctx.fillStyle = 'rgba(40,24,8,.8)'; ctx.beginPath(); ctx.arc(x, y, Math.max(7, z * 0.32), 0, TAU); ctx.fill(); ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#ffd27a'; ctx.font = `800 ${Math.max(10, z * 0.42)}px Nunito, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', x, y + 1);
    ctx.strokeStyle = 'rgba(255,210,122,.5)'; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(x, y + z * 0.35); const ty = wsy(r.y - (r.b ? 7 : 0)), q = z * 0.3; ctx.lineTo(x, ty); ctx.stroke(); ctx.setLineDash([]); ctx.lineWidth = Math.max(2, z * 0.12); ctx.strokeStyle = 'rgba(255,210,122,.85)'; ctx.beginPath(); ctx.moveTo(x - q, ty - q); ctx.lineTo(x + q, ty + q); ctx.moveTo(x + q, ty - q); ctx.lineTo(x - q, ty + q); ctx.stroke(); ctx.restore(); return; } // the line stops where the radio starts
  if (r.b) return; // full size: drawn behind the soil (bigfinds.js)
  // the radio itself, the small way older saves had it
  const x = wsx(r.x + 0.5), y = wsy(r.y + 0.62), w = z * 0.95, h = z * 0.62; ctx.save(); ctx.translate(x, y); if (r.f) ctx.scale(-1, 1); ctx.rotate(-0.12);
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(z * 0.04, h * 0.55, w * 0.55, h * 0.16, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#2a2a2a'; ctx.lineWidth = Math.max(1, z * 0.03); ctx.beginPath(); ctx.moveTo(w * 0.3, -h * 0.5); ctx.lineTo(w * 0.62, -h * 1.15); ctx.stroke(); ctx.fillStyle = '#888'; ctx.beginPath(); ctx.arc(w * 0.62, -h * 1.15, z * 0.04, 0, TAU); ctx.fill(); // antenna
  const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, '#b8463a'); g.addColorStop(1, '#6a2018'); ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, z * 0.1); ctx.fill(); ctx.strokeStyle = '#2a0e08'; ctx.lineWidth = Math.max(1, z * 0.03); ctx.stroke();
  ctx.fillStyle = '#d8d0c0'; ctx.beginPath(); ctx.roundRect(-w * 0.42, -h * 0.36, w * 0.5, h * 0.72, z * 0.05); ctx.fill(); ctx.fillStyle = '#6a6458'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { ctx.beginPath(); ctx.arc(-w * 0.35 + i * w * 0.12, -h * 0.25 + j * h * 0.17, z * 0.025, 0, TAU); ctx.fill(); } // speaker grille
  ctx.fillStyle = '#f0e0a0'; ctx.beginPath(); ctx.arc(w * 0.26, -h * 0.08, h * 0.2, 0, TAU); ctx.fill(); ctx.strokeStyle = '#3a2a10'; ctx.lineWidth = Math.max(0.6, z * 0.015); ctx.stroke(); ctx.beginPath(); ctx.moveTo(w * 0.26, -h * 0.08); ctx.lineTo(w * 0.26 + h * 0.13 * Math.cos(S.t * 0.7), -h * 0.08 + h * 0.13 * Math.sin(S.t * 0.7)); ctx.stroke(); // tuning dial
  ctx.fillStyle = '#2a2a2a'; ctx.beginPath(); ctx.arc(w * 0.26, h * 0.26, h * 0.09, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(-w / 2 + z * 0.06, -h / 2 + z * 0.04, w - z * 0.12, z * 0.04);
  if (hash(Math.floor(S.t * 2), r.x, 5) > 0.6) { ctx.strokeStyle = 'rgba(255,230,160,.6)'; ctx.lineWidth = Math.max(0.8, z * 0.02); for (let i = 1; i <= 2; i++) { ctx.beginPath(); ctx.arc(-w * 0.55, 0, h * 0.25 * i, Math.PI * 0.75, Math.PI * 1.25); ctx.stroke(); } } // crackle
  ctx.restore(); });

// ---------- the weather vane: a tap build, built as a construction site like everything else ----------
Object.assign(BUILDS, { vane: ['Weather vane', null, 'Tap the ground above the nest (10 food). It swings with the wind, so with the old radio you can tell what kind of weather is coming, and roughly how bad.'] });
NEST_TAP.vane = 1; BUILD_TIER.vane = 0; if (typeof BSPEC !== 'undefined') BSPEC.vane = ['d', 3, 30]; if (typeof BS_ARRS !== 'undefined') BS_ARRS.push('vanes');
function vanesSync() { const X = x50(); if (!Array.isArray(S.vanes)) S.vanes = X.vanes || []; X.vanes = S.vanes; }
(() => { const rs = window.restore; window.restore = function () { const r = rs.apply(this, arguments); S.vanes = (S.x50 && S.x50.vanes) || []; return r; }; })();
X50.ticks.push(vanesSync);
(() => { const bp = window.buildPickHTML; window.buildPickHTML = function () { const X = S && S.x50; if (X && X.radio && X.radio.found) return bp.apply(this, arguments); const v = BUILDS.vane; delete BUILDS.vane; try { return bp.apply(this, arguments); } finally { BUILDS.vane = v; } }; })();
(() => { const nt = window.nestTap; window.nestTap = function (x, y) { if (buildType !== 'vane') return nt.apply(this, arguments); vanesSync();
  const X = x50(), s = landTop(x); if (!(X.radio && X.radio.found)) { toast('Find the old radio first: a weather vane is no use without it.'); return; }
  if (s >= WL || getT(x, s - 1) !== T.AIR) { toast('Pick dry, open ground.'); return; } if (S.vanes.some(v => Math.abs(v.x - x) < 6)) { toast('There\'s already a weather vane here.'); return; }
  if (!spendFood(10)) { toast('A weather vane needs 10 food from your stores.', 'bad'); return; }
  S.vanes.push({ x }); toast('Weather vane built. With the radio, you can now tell what kind of weather is coming.', 'good'); }; })();
if (typeof bsBox === 'function') { const bb = bsBox; bsBox = function (type, A) { const b = bb(type, A); if (b || !A.arrs || !A.arrs.vanes) return b; const o = A.arrs.vanes[0], s = gtop(o.x); return [o.x - 0.5, s - 3, o.x + 1.5, s]; }; }
function drawVane(cx, by, z, t) { // a twig pole, a seed-pod pivot, an arrow with a leaf tail that swings with the wind
  ctx.save(); ctx.lineCap = 'round'; const H = z * 2.6, top = by - H;
  ctx.strokeStyle = '#5a3a1e'; ctx.lineWidth = Math.max(1.5, z * 0.09); ctx.beginPath(); ctx.moveTo(cx, by); ctx.quadraticCurveTo(cx + z * 0.05, by - H * 0.5, cx, top); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,230,190,.35)'; ctx.lineWidth = Math.max(0.6, z * 0.025); ctx.beginPath(); ctx.moveTo(cx - z * 0.02, by); ctx.lineTo(cx - z * 0.02, top + z * 0.2); ctx.stroke();
  ctx.strokeStyle = '#3a2410'; ctx.lineWidth = Math.max(1, z * 0.04); ctx.beginPath(); ctx.moveTo(cx - z * 0.45, top + z * 0.45); ctx.lineTo(cx + z * 0.45, top + z * 0.45); ctx.stroke(); // the compass bar
  ctx.fillStyle = '#f6e6c8'; ctx.font = `700 ${Math.max(6, z * 0.22)}px Nunito, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; if (z >= 10) { ctx.fillText('W', cx - z * 0.58, top + z * 0.45); ctx.fillText('E', cx + z * 0.58, top + z * 0.45); }
  const sw = Math.sin(t * 0.6) * 0.9 + Math.sin(t * 2.3) * 0.15, L = z * 0.7; ctx.translate(cx, top); ctx.scale(Math.cos(sw) || 0.01, 1); // seen from the side, the arrow narrows as it turns
  ctx.strokeStyle = '#2a1a0a'; ctx.lineWidth = Math.max(1, z * 0.045); ctx.beginPath(); ctx.moveTo(-L, 0); ctx.lineTo(L, 0); ctx.stroke();
  ctx.fillStyle = '#c89a50'; ctx.beginPath(); ctx.moveTo(L + z * 0.22, 0); ctx.lineTo(L - z * 0.05, -z * 0.14); ctx.lineTo(L - z * 0.05, z * 0.14); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#4a2a0a'; ctx.lineWidth = Math.max(0.6, z * 0.02); ctx.stroke();
  ctx.fillStyle = '#5aa83a'; ctx.beginPath(); ctx.moveTo(-L, 0); ctx.quadraticCurveTo(-L - z * 0.2, -z * 0.32, -L - z * 0.45, -z * 0.05); ctx.quadraticCurveTo(-L - z * 0.2, z * 0.18, -L, 0); ctx.fill(); ctx.stroke(); // leaf tail
  ctx.restore(); ctx.fillStyle = '#8a5a2a'; ctx.beginPath(); ctx.arc(cx, top, Math.max(1.5, z * 0.08), 0, TAU); ctx.fill(); }
X50.draws.push((tx0, tx1) => { const L = S.vanes || (S.x50 && S.x50.vanes); if (!L || !L.length || cam.z < 3) return; for (const v of L) { if (v.x < tx0 - 3 || v.x > tx1 + 3) continue; drawVane(wsx(v.x + 0.5), wsy(gtop(v.x)), cam.z * BBS.vane, S.t + v.x); } });
(() => { const ba = window.buildArt; window.buildArt = function (k) { if (k !== 'vane') return ba.apply(this, arguments); return makeArt('b:vane', g => { const c0 = ctx; ctx = g; try { artGround(g, 52); drawVane(56, 52, 15, 1.2); } finally { ctx = c0; } }); }; })();
(() => { const st = window.smallThingAt; window.smallThingAt = function (tx, ty) { for (const v of S.vanes || []) { const s = gtop(v.x); if (Math.abs(tx - v.x - 0.5) < 0.9 && ty < s + 0.3 && ty > s - 3) return { custom: 'Weather vane', desc: `${hasTech('wxlore') ? 'With the radio and Reading the sky, weather forecasts give the exact level and timing.' : 'With the radio, weather forecasts say what kind is coming and roughly how bad. Research Reading the sky for the exact level.'} Use Build > Remove to take it down.`, x: Math.floor(tx), y: Math.floor(ty) }; }
  const r = S.x50 && S.x50.radio; if (r && r.found && !r.b && Math.abs(tx - r.x - 0.5) < 0.8 && Math.abs(ty - r.y - 0.5) < 0.8) return { custom: 'Old radio', desc: 'A human\'s lost radio. It still crackles out the weather, so you hear when bad weather is coming. A weather vane tells you more.', x: Math.floor(tx), y: Math.floor(ty) };
  return st.apply(this, arguments); }; })();
// Remove takes a finished weather vane down
(() => { const na = window.nestApply; window.nestApply = function (x, y, erase) { if ((buildType === 'rm' || erase) && S.vanes && S.vanes.length) { S.vanes = S.vanes.filter(v => Math.abs(v.x - x) > 1); vanesSync(); } return na.apply(this, arguments); }; })();
