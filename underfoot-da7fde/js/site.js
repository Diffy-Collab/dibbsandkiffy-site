// site.js — choosing where the founding queen settles (sandbox lone-queen start)
// S.site: 'pick' (setup map, paused) -> 'scout' (queen looks herself) or 'set' (spot fixed). Undefined = fixed (old saves, campaign, challenges).
'use strict';
const SITE_RANGE = 140; // how far from the landing area the map lets you choose

function siteFounding() { return S && S.cfg.mode === 'sandbox' && S.cfg.start === 'founding' && !workers().length && (S.stats.dug || 0) < 4; }

// how good is the ground at column x for a first chamber? notes explain why
function siteInfo(x) {
  x = Math.round(x);
  const s = surf(x), notes = [], add = (t, good, w) => { notes.push({ t, good }); score += w; };
  let score = 0;
  if (s >= WL - 1 || getT(x, s - 1) === T.WATER || getT(x, s) === T.WATER) return { ok: false, why: 'That\'s water. Queens can\'t nest there.', notes, score: -99 };
  if (Math.abs(x - (W.gHome || W.home).x) > SITE_RANGE) return { ok: false, why: 'Too far from where she landed.', notes, score: -99 };
  for (let dx = -2; dx <= 2; dx++) if (treeAt(x + dx, s - 1)) return { ok: false, why: 'That\'s a tree trunk. Pick open ground.', notes, score: -99 };
  if (!DIGT[getT(x, s)]) return { ok: false, why: 'Solid rock at the surface. She can\'t dig here.', notes, score: -99 };
  if (S.rival.some(rv => rv.alive !== false && Math.abs(rv.fx - x) < 18)) return { ok: false, why: 'Right on top of a rival nest. They\'d kill her.', notes, score: -99 };
  // what's underneath (the queen can feel the soil)
  let rock = 0, roots = 0, clay = 0, sand = 0, wet = 0, rockAt = 0;
  for (let y = s; y <= s + 8; y++) {
    const t = getT(x, y);
    if (t === T.ROCK && !rockAt) rockAt = y - s;
    if (t === T.ROCK) rock++; else if (t === T.TROOT) roots++; else if (t === T.CLAY) clay++; else if (t === T.SAND) sand++;
    if (t === T.WATER || (typeof waterAt === 'function' && waterAt(x, y) > 0.3)) wet++;
  }
  if (rock) add(rockAt <= 3 ? 'Rock just ' + rockAt + ' tiles down' : 'Rock ' + rockAt + ' tiles down', false, rockAt <= 3 ? -6 : -2);
  else add('Deep, diggable soil', true, 2);
  if (roots) add('Tree roots below (they block digging)', false, -2 * Math.min(roots, 2));
  if (clay >= 3) add('Firm clay: slow to dig, stays dry', true, 1);
  if (sand >= 3) add('Sandy: quick to dig, floods easily', false, -1);
  if (wet) add('Water underground', false, -3);
  // high or low ground: rain runs off hills and pools in dips
  let around = 0; for (const d of [-6, -3, 3, 6]) around += surf(x + d); around /= 4;
  if (s < around - 0.8) add('High ground: rain runs off', true, 2);
  else if (s > around + 0.8) add('In a dip: rain pools here', false, -3);
  let pond = false; for (let d = -10; d <= 10; d++) if (getT(x + d, surf(x + d) - 1) === T.WATER || surf(x + d) >= WL - 1) pond = true;
  if (pond) add('Next to a pond: flood risk, frogs', false, -2);
  // neighbors
  const danger = S.ents.filter(e => e.def && e.def.hostile && !e.dead && Math.abs(e.x - x) < 18 && Math.abs(e.y - s) < 20);
  if (danger.length) add([...new Set(danger.map(e => e.def.name.toLowerCase()))].slice(0, 2).join(' and ') + ' nearby', false, -3 * Math.min(danger.length, 2));
  if (S.rival.some(rv => rv.alive !== false && Math.abs(rv.fx - x) < 45)) add('A rival nest within reach', false, -3);
  const food = S.ents.filter(e => e.food && !e.dead && Math.abs(e.x - x) < 25).length;
  if (food >= 4) add('Plenty of food around', true, 2); else if (food <= 1) add('Little food nearby', false, -1);
  if (typeof bushCover === 'function' && (bushCover(x, s - 1) || bushCover(x - 2, s - 1) || bushCover(x + 2, s - 1))) add('Bush cover: hidden from birds', true, 1);
  let tree = false; for (let dx = -14; dx <= 14; dx++) if (treeAt(x + dx, s - 1)) tree = true;
  if (tree) add('Under a tree: shade, roots, canopy food', true, 0);
  const label = score >= 4 ? 'Great spot' : score >= 1 ? 'Good spot' : score >= -3 ? 'Risky spot' : 'Bad spot';
  return { ok: true, notes, score, label };
}

// ---------- the setup map ----------
function siteBegin() {
  S.site = 'pick'; S.paused = true; S.sitePickX = null;
  tool = 'look'; if (typeof buildTools === 'function') buildTools();
  cam.z = 8; cam.x = S.home.x + 0.5; cam.y = surf(S.home.x) - 6;
  const q = S.ants.find(a => a.caste === 'queen'); if (q) q.hidden = true; // she's still in the air
  siteRender(); updateHud(true);
}
function siteTap(tx) {
  if (S.site !== 'pick') return false;
  S.sitePickX = Math.round(tx - 0.5); siteRender(); return true;
}
function siteRender() {
  let el = $('sitepanel');
  if (!el) { el = document.createElement('div'); el.id = 'sitepanel'; document.body.appendChild(el); }
  const tb = $('dock'); if (tb) { tb.classList.toggle('hidden', S.site === 'pick'); if (S.site !== 'pick' && typeof layoutDock === 'function') setTimeout(layoutDock, 0); }
  if (S.site !== 'pick') { el.classList.add('hidden'); return; }
  el.classList.remove('hidden');
  const x = S.sitePickX, info = x === null ? null : siteInfo(x);
  let body = '<div class="sp-t">Where should your queen land?</div>';
  if (!info) body += '<div class="sp-n">Drag to look around, then tap the ground to check a spot. Or let her scout and choose for herself.</div>';
  else if (!info.ok) body += '<div class="sp-n sp-bad">' + info.why + '</div>';
  else body += '<div class="sp-l sp-' + (info.score >= 1 ? 'good' : 'bad') + '">' + info.label + '</div><ul>' + info.notes.map(n => '<li class="' + (n.good ? 'g' : 'b') + '">' + (n.good ? '+ ' : '– ') + n.t + '</li>').join('') + '</ul>';
  body += '<div class="sp-b"><button id="spScout" class="ghost">Let her scout</button><button id="spLand"' + (info && info.ok ? '' : ' disabled') + '>Land here</button></div>';
  el.innerHTML = body;
  $('spScout').onclick = siteScout;
  $('spLand').onclick = () => { if (info && info.ok) siteLand(x); };
}
function siteClose() { S.paused = false; siteRender(); if (!S.welcomed && typeof sandboxWelcome === 'function') { S.welcomed = true; setTimeout(sandboxWelcome, 50); } const q = S.ants.find(a => a.caste === 'queen'); if (q) q.hidden = false; updateHud(true); }

// move the colony's home (the queen hasn't dug yet, so nothing else is tied to it)
function siteMoveHome(x) {
  x = Math.round(x); S.home.x = x; S.home.y = surf(x);
  reveal(x, surf(x) + 4, 12);
}
function siteLand(x) {
  siteMoveHome(x);
  const q = S.ants.find(a => a.caste === 'queen');
  if (q) { q.x = x; q.y = surf(x) - 1; q.px = q.x; q.py = q.y; q.path = null; }
  S.site = 'set'; cam.x = x + 0.5; cam.y = surf(x) - 2; cam.z = 22;
  siteClose();
  toast('She lands, sheds her wings, and starts to dig.', 'good', undefined, q);
}
function siteScout() {
  const q = S.ants.find(a => a.caste === 'queen');
  S.site = 'scout'; S.scout = { until: S.t + DAY * 0.3, best: null, bs: -99, x0: S.home.x, next: 0 };
  cam.z = 22; cam.x = S.home.x + 0.5; cam.y = surf(S.home.x) - 2;
  siteClose();
  toast('Your queen is looking for a good spot. Right-click or press and hold the ground and pick "Nest here" to choose for her.', 'fact', undefined, q);
}
// override any time before she's dug in
function siteOverride(x) {
  const info = siteInfo(x);
  if (!info.ok) { toast(info.why, 'bad'); return; }
  siteClearQueenDigs(); siteMoveHome(x); S.site = 'set'; S.scout = null;
  const q = S.ants.find(a => a.caste === 'queen'); if (q) { q.autoDug = false; q.path = null; }
  toast('Your queen heads for the new spot.', 'good', undefined, { x: Math.round(x), y: surf(Math.round(x)) - 1 });
}
function siteClearQueenDigs() {
  if (!S.qDigs) return;
  for (const k of S.qDigs) S.digs.delete(k);
  S.qDigs = null; if (typeof computeDigReach === 'function') computeDigReach();
}
// the player marked their own tunnels: drop the queen's plan
function sitePlayerDug() {
  if (!S.qDigs || !S.qDigs.length) return;
  siteClearQueenDigs();
  toast('She\'ll follow your tunnels instead of her own plan.', 'fact');
}

// queen behavior while scouting; true = handled this tick
function scoutBrain(a) {
  const sc = S.scout; if (S.site !== 'scout' || !sc) return false;
  if (a.y >= surf(a.x)) { S.site = 'set'; S.scout = null; return false; } // she went under some other way
  if (S.t >= sc.next) { // judge the spot she's on
    sc.next = S.t + 3;
    const inf = siteInfo(a.x);
    if (inf.ok && inf.score > sc.bs) { sc.bs = inf.score; sc.best = Math.round(a.x); }
  }
  if (S.t >= sc.until || (sc.bs >= 5 && S.t > sc.until - DAY * 0.2)) {
    const x = sc.best ?? sc.x0; siteMoveHome(x); S.site = 'set'; S.scout = null;
    toast('Your queen chose her spot. ' + siteInfo(x).label + '.', 'good', undefined, a);
    return false;
  }
  a.goal = 'Scouting for a nest site';
  if (!a.path || !a.path.length) {
    const tx = Math.round(sc.x0 + (R() - 0.5) * 50);
    if (!goTo(a, (x, y) => Math.abs(x - tx) <= 1 && y < surf(x), null, 3000)) wander(a);
  }
  return true;
}

function drawSite(tx0, tx1) {
  if (!S.site || S.site === 'set') return;
  const z = cam.z, mark = (x, col, lbl) => {
    if (x === null || x === undefined || x < tx0 - 2 || x > tx1 + 2) return;
    const sx = wsx(x + 0.5), sy = wsy(surf(x)), t = S.t * 3;
    ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = Math.max(1.5, z * 0.12); ctx.setLineDash([z * 0.35, z * 0.25]); ctx.lineDashOffset = -t * 4;
    ctx.beginPath(); ctx.ellipse(sx, sy, z * 1.6, z * 0.55, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    ctx.beginPath(); ctx.moveTo(sx, sy - z * 0.6); ctx.lineTo(sx, sy - z * 3.2); ctx.stroke();
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(sx, sy - z * 3.2); ctx.lineTo(sx + z * 1.2, sy - z * 2.8); ctx.lineTo(sx, sy - z * 2.4); ctx.fill();
    if (lbl) { ctx.font = '700 ' + Math.max(11, z * 0.55) + 'px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.strokeText(lbl, sx, sy - z * 3.6); ctx.fillStyle = '#fff'; ctx.fillText(lbl, sx, sy - z * 3.6); }
    ctx.restore();
  };
  if (S.site === 'pick') { const i = S.sitePickX === null ? null : siteInfo(S.sitePickX); mark(S.sitePickX, i && i.ok ? (i.score >= 1 ? '#cddc39' : '#ffb74d') : '#e57373', i ? (i.ok ? i.label : 'No') : ''); }
  if (S.site === 'scout' && S.scout) mark(S.scout.best, 'rgba(205,220,57,.7)', 'Best so far');
}
