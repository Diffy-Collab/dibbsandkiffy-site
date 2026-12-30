// combat.js — more control over squads: duties (patrol above or below ground, patrol between two flags, guard a place,
// scout), fall back and rotate the wounded, one special ability per squad, traps and guard posts, and rough matchup reads.
'use strict';
x50fact('patrols', 'Colony', 'Guards and patrols', 'Many ant colonies keep guards at the nest entrance that check the smell of every ant coming in. Some species send patrols along their borders, and weaver ants even keep "barracks" nests of older workers near the edge of their territory.');
x50fact('traps', 'Enemies', 'Ant traps and defenses', 'Some ants build defenses. Certain termite-hunting ants block doors with their heads, and some Asian ants explode, spraying sticky poison on enemies. Antlion larvae dig pit traps in sand to catch ants that slide in.');

const DUTIES = {
  free: ['Free', 'Normal behavior: guard the nest, chase nearby enemies'],
  pabove: ['Patrol above', 'Walk the surface around the nest and fight anything hostile'],
  pbelow: ['Patrol below', 'Walk the tunnels and rooms and catch intruders'],
  pline: ['Patrol line', 'March back and forth between two flags you place'],
  scout: ['Scout', 'Range far out, avoid fights, and spot raids early'],
  gqueen: ['Guard queen', 'Stay by the queen'], gnursery: ['Guard nursery', 'Stay by the nursery'], gstore: ['Guard larder', 'Stay by the larder'], gdoor: ['Guard door', 'Hold a way into the nest'],
};
const ABIL = {
  acid: ['Acid volley', 'Every soldier near an enemy sprays acid from range.', 45],
  cry: ['Battle cry', 'Morale jumps and the squad hits 25% harder for 20 seconds.', 70],
  wall: ['Shield wall', 'The squad takes half damage for 20 seconds.', 60],
  swarm: ['Call the swarm', 'Nearby workers join the fight for 15 seconds.', 75],
};
const sqQ = i => (S.squads && S.squads[i]) || null;
const dutyOf = q => (q && q.duty && q.duty.k) || 'free';
function scoutsOut() { if (!S || !S.squads) return false; return S.squads.some((q, i) => dutyOf(q) === 'scout' && sqMembers(i).length > 0); }

// ---------- where a guard stands ----------
const anchorCache = {};
function guardAnchor(k) {
  if (k === 'gqueen') { const q = queen(); return q ? { x: q.x, y: q.y } : { x: S.home.x, y: S.home.y }; }
  if (k === 'gdoor') return { x: S.home.x, y: surf(S.home.x) };
  const type = k === 'gnursery' ? 'nursery' : 'store', c = anchorCache[type];
  if (c && S.t - c.t < 20) return c.p;
  let best = null, bd = 1e9; for (const [key, r] of S.rooms) if (r === type) { const x = KX(key), y = KY(key), d = dist(x, y, S.home.x, S.home.y); if (d < bd) { bd = d; best = { x, y }; } }
  const p = best || { x: S.home.x, y: S.home.y }; anchorCache[type] = { t: S.t, p }; return p;
}
const hostileNear = (x, y, r) => nearestCreature(x, y, r, c => !c.dead && c.def && c.def.hostile);

// ---------- soldier behavior ----------
(() => {
  const sb = window.soldierBrain; window.soldierBrain = function (a) {
    const i = sqOf(a), q = sqQ(i); if (!q) return sb.apply(this, arguments);
    // fall back: wounded soldiers (or the whole squad on command) go heal, and fresh ones carry on
    const fallNow = q.fallT && S.t < q.fallT;
    if (!a.retreat && (fallNow || (q.fall && a.hp < a.maxHp * q.fall))) a.retreat = 1;
    if (a.retreat && !fallNow && a.hp >= a.maxHp * 0.9) a.retreat = 0;
    if (a.retreat) {
      if (S.hasBarracks) { if (S.rooms.get(K(a.x, a.y)) !== 'barracks') { if (goTo(a, (x, y, k) => roomOf(k) === 'barracks', null, 8000)) { a.goal = 'Falling back to the barracks'; return; } } else { a.goal = 'Healing in the barracks'; a.act = { t: 1.5 }; return; } }
      if (!underground(a.x, a.y) || Math.abs(a.x - S.home.x) > 10) { if (goTo(a, (x, y) => underground(x, y) && Math.abs(x - S.home.x) < 8, null, 8000)) { a.goal = 'Falling back to heal'; return; } }
      a.goal = 'Healing'; a.hp = Math.min(a.maxHp, a.hp + 0.4); a.act = { t: 1.5 }; return;
    }
    // a rally flag (or a flagged enemy) always comes first; duties resume when it's called back
    if (q.flag) return sb.apply(this, arguments);
    const d = dutyOf(q);
    if (d === 'free') return sb.apply(this, arguments);
    if (d === 'scout') {
      const c = hostileNear(a.px, a.py, 5); if (c) { if (goTo(a, (x, y) => Math.abs(x - S.home.x) < 6, null, 6000)) { a.goal = 'Scout running home with news'; return; } }
      a.pt ||= null; if (!a.pt || dist(a.x, a.y, a.pt.x, a.pt.y) < 3 || R() < 0.01) { const x = S.home.x + Math.round((R() < 0.5 ? -1 : 1) * (30 + R() * 60)); a.pt = { x, y: landTop(x) - 1 }; }
      if (goTo(a, (x, y) => Math.abs(x - a.pt.x) <= 2 && y < surf(x) && y >= surf(x) - 2, null, 9000)) { a.goal = 'Scouting far afield'; return; } a.pt = null; return wander(a);
    }
    if (d[0] === 'g') { // guard duty
      const p = guardAnchor(d, q), c = hostileNear(p.x, p.y, 8); if (c && chase(a, c, 'Guarding: fighting off the ' + c.def.name.toLowerCase())) return;
      if (dist(a.x, a.y, p.x, p.y) > 3) { if (goTo(a, (x, y) => dist(x, y, p.x, p.y) < 2.5, null, 10000)) { a.goal = 'Taking up guard'; return; } }
      a.goal = 'On guard duty'; a.act = { t: 1 + R() }; return;
    }
    // patrols: fight anything hostile close by, otherwise walk the route
    const c = hostileNear(a.px, a.py, 9); if (c && chase(a, c, 'Patrol: fighting the ' + c.def.name.toLowerCase())) return;
    if (!a.pt || a.ptD !== d || dist(a.x, a.y, a.pt.x, a.pt.y) < 2.5 || R() < 0.005) {
      a.ptD = d; a.pside = a.pside ? -a.pside : (a.id % 2 ? 1 : -1);
      if (d === 'pabove') { const x = S.home.x + a.pside * (20 + (a.id % 5) * 4); a.pt = { x, y: landTop(x) - 1 }; }
      else if (d === 'pbelow') { const keys = [...S.rooms.keys()]; const k = keys.length ? keys[Math.floor(R() * keys.length)] : K(S.home.x, S.home.y); a.pt = { x: KX(k), y: KY(k) }; }
      else if (d === 'pline' && q.duty.pts && q.duty.pts.length === 2) { const P = q.duty.pts[a.pside > 0 ? 1 : 0]; a.pt = { x: P.x, y: P.y }; }
      else a.pt = { x: S.home.x, y: S.home.y };
    }
    const tp = a.pt, ok = d === 'pabove' ? (x, y) => Math.abs(x - tp.x) <= 2 && y < surf(x) && y >= surf(x) - 2 : (x, y) => dist(x, y, tp.x, tp.y) < 2.5;
    if (goTo(a, ok, null, 12000)) { a.goal = d === 'pabove' ? 'Patrolling the surface' : d === 'pbelow' ? 'Patrolling the tunnels' : 'Patrolling the line'; return; }
    a.pt = null; return sb.apply(this, arguments);
  };
  // workers answering the swarm call
  const br = window.brain; window.brain = function (a) {
    if (a.caste === 'major' && S.squads && tAt(a.x, a.y) !== T.WATER) { const q = sqQ(sqOf(a)); if (q && q.flag && a.hunger >= 30) return soldierBrain(a); if (q && !a.carry && a.hunger >= 45 && (dutyOf(q) !== 'free' || a.retreat || (q.fall && a.hp < a.maxHp * q.fall) || (q.fallT > S.t))) return soldierBrain(a); } // majors on duty act like soldiers
    if (a.caste === 'worker' && a.swarmT > S.t && !a.carry) { const c = hostileNear(a.px, a.py, 10); if (c && chase(a, c, 'Answering the swarm call')) return; }
    return br.apply(this, arguments);
  };
  // damage dealt: battle cry and guard posts; damage taken: shield wall and guard posts
  const sp = window.sqPower; window.sqPower = function (a) { let m = sp.apply(this, arguments); try { const q = sqQ(sqOf(a)); if (q && q.cryT > S.t) m *= 1.25; if (nearPost(a)) m *= 1.15; } catch (e) { } return m; };
})();
function antDefMul(a) { if (!a || !isFighter(a) || !S.squads) return 1; let m = 1; const q = sqQ(sqOf(a)); if (q && q.wallT > S.t) m *= 0.5; if (nearPost(a)) m *= 0.7; return m; }
function nearPost(a) { const T2 = S.x50 && S.x50.traps; if (!T2) return false; for (const t of T2) if (t.k === 'post' && Math.abs(t.x - a.x) <= 3 && Math.abs(t.y - a.y) <= 2) return true; return false; }

// ---------- abilities ----------
function useAbility(i) {
  const q = sqQ(i); if (!q) return; const k = q.ab || 'cry', A = ABIL[k], mem = sqMembers(i).filter(a => !a.retreat);
  if (q.abT > S.t) return toast(A[0] + ' is not ready yet.'); if (!mem.length) return toast(SQUADS[i].n + ' has no soldiers ready.');
  const X = x50(); X.cfx ||= [];
  if (k === 'acid') { let hit = 0; for (const a of mem) { const c = hostileNear(a.px, a.py, 6); if (!c) continue; const dmg = 5 + 1.5 * antLvl(a); c.hp -= dmg; c.lastHit = a; hit++; X.cfx.push({ k: 'acid', x: a.px, y: a.py, x2: c.px, y2: c.py, t: 0 }); if (c.hp <= 0) creatureDie(c, a); }
    if (!hit) return toast('No enemies in acid range (about 6 steps). Move the squad closer first.'); }
  if (k === 'cry') { q.cryT = S.t + 20; q.morale = Math.min(100, q.morale + 20); for (const a of mem) X.cfx.push({ k: 'cry', x: a.px, y: a.py, t: 0 }); }
  if (k === 'wall') q.wallT = S.t + 20;
  if (k === 'swarm') { let n = 0; for (const w of S.ants) { if (n >= 24 || w.dead || w.caste !== 'worker') continue; if (mem.some(a => Math.abs(a.x - w.x) < 12 && Math.abs(a.y - w.y) < 8)) { w.swarmT = S.t + 15; n++; } } if (!n) return toast('No workers close enough to answer the call.'); toast(n + ' workers answer the swarm call!', 'good'); }
  q.abT = S.t + A[2]; try { sfxTone && sfxTone(520, 0.12, 0.08, 'square'); } catch (e) { }
  if (k !== 'swarm') toast(SQUADS[i].n + ': ' + A[0] + '!', 'good'); unlock('patrols', 0.3);
  if (typeof sqPickFill === 'function') sqPickFill();
}
const abReady = q => !(q.abT > S.t);
const abLabel = q => { const A = ABIL[q.ab || 'cry']; return abReady(q) ? A[0] : A[0] + ' (' + Math.ceil(q.abT - S.t) + 's)'; };
function fallBackNow(i) { const q = sqQ(i); if (!q) return; q.fallT = S.t + 25; toast(SQUADS[i].n + ' is falling back to heal!', 'bad'); }

// ---------- traps and guard posts ----------
Object.assign(BUILDS, {
  pit: ['Pit trap', null, 'Tap the ground or a tunnel floor (6 food). An enemy that walks in gets stuck and hurt. Resets after a while.'],
  resin: ['Sticky resin', null, 'Tap the ground or a tunnel floor (8 food). Enemies that touch it slow to a crawl. Wears off after 6 uses.'],
  post: ['Guard post', null, 'Tap a tunnel or the ground near a door (10 food). Soldiers near it take 30% less damage and hit 15% harder.'],
});
NEST_TAP.pit = NEST_TAP.resin = NEST_TAP.post = 1; BUILD_TIER.pit = 2; BUILD_TIER.post = 2; BUILD_TIER.resin = 3;
const TRAP_COST = { pit: 6, resin: 8, post: 10 };
function trapFloor(x, y) { if (getT(x, y) !== T.AIR) return null; for (let yy = y; yy < y + 8; yy++) { if (getT(x, yy) !== T.AIR) return null; if (SOLID[getT(x, yy + 1)]) return { x, y: yy }; } return null; }
function trapWhy(k, x, y) { const f = trapFloor(x, y), T2 = (S.x50 && S.x50.traps) || []; if (!f) return [null, 'Pick open ground or a tunnel floor'];
  if (T2.some(t => Math.abs(t.x - f.x) < 3 && Math.abs(t.y - f.y) < 2)) return [f, 'Too close to another trap or post'];
  if (T2.filter(t => (t.k === 'post') === (k === 'post')).length >= (k === 'post' ? 6 : 14)) return [f, k === 'post' ? 'You have 6 guard posts already' : 'You have 14 traps already'];
  return [f, null]; }
(() => { const nt = window.nestTap; window.nestTap = function (x, y) { if (!TRAP_COST[buildType]) return nt.apply(this, arguments); const k = buildType, [f, why] = trapWhy(k, x, y);
  if (why) { toast(why + '.'); return; } if (!spendFood(TRAP_COST[k])) { toast('A ' + BUILDS[k][0].toLowerCase() + ' needs ' + TRAP_COST[k] + ' food.'); return; }
  const X = x50(); X.traps ||= []; X.traps.push({ k, x: f.x, y: f.y, ready: 0, uses: k === 'resin' ? 6 : 0 }); toast(BUILDS[k][0] + ' set!', 'good', 'traps', f); unlock('traps'); }; })();
X50.ticks.push(() => { const X = x50(); if (!X.traps || !X.traps.length) return;
  for (const t of X.traps) { if (t.k === 'post') continue;
    for (const c of S.ents) { if (c.dead || !c.def || !c.def.hostile || c.def.fly || Math.abs(c.x - t.x) > (bbFit(t.k, t.x, t.y) > 1.6 ? 2 : 1) || Math.abs(c.y - t.y) > 1) continue; // as wide as it looks
      if (t.k === 'pit' && !(t.ready > S.t)) { c.hp = Math.max(1, c.hp - 15); c.slowUntil = S.t + 5; c.slowK = 0; t.ready = S.t + 40; (X.cfx ||= []).push({ k: 'pit', x: t.x, y: t.y, t: 0 }); if (!X.pitTold) { X.pitTold = 1; toast('A ' + c.def.name.toLowerCase() + ' fell into your pit trap!', 'good', 'traps', c); } }
      if (t.k === 'resin' && !(c.slowUntil > S.t)) { c.slowUntil = S.t + 8; c.slowK = 0.35; t.uses--; } } }
  X.traps = X.traps.filter(t => t.k !== 'resin' || t.uses > 0); });
// build previews for the traps
(() => { const bp = window.buildPlan; window.buildPlan = function (x, y) { if (!TRAP_COST[buildType]) return bp.apply(this, arguments); const [f, why] = trapWhy(buildType, x, y), t = S.tot || {}, food = (t.s || 0) + (t.p || 0) + (t.e || 0) + (t.f || 0);
  const box = f ? [f.x - 0.2, f.y - (buildType === 'post' ? 1.4 : 0.2), 1.4, buildType === 'post' ? 2.4 : 1.4] : [x, y, 1, 1];
  return { box, ok: !why && food >= TRAP_COST[buildType], why: why || (food < TRAP_COST[buildType] ? 'Needs ' + TRAP_COST[buildType] + ' food (you have ' + food + ')' : null), label: BUILDS[buildType][0] + ' · ' + TRAP_COST[buildType] + ' food', shape: 'box' }; }; })();
(() => { const ba = window.buildArt; window.buildArt = function (k) { if (!TRAP_COST[k]) return ba.apply(this, arguments); return makeArt('b:' + k, g => { artGround(g, 48); g.save(); g.translate(ART_W / 2, 48); trapSprite(g, k, 22, 0); g.restore(); }); }; })();
function trapSprite(g, k, z, t) {
  if (k === 'pit') { const gr = g.createRadialGradient(0, 0, 1, 0, 0, z * 0.7); gr.addColorStop(0, '#1a0f08'); gr.addColorStop(0.6, '#4a2e18'); gr.addColorStop(1, '#8a6038'); g.fillStyle = gr; g.beginPath(); g.ellipse(0, -z * 0.05, z * 0.7, z * 0.22, 0, 0, TAU); g.fill();
    g.fillStyle = '#c8a070'; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; g.beginPath(); g.arc(Math.cos(a) * z * 0.66, -z * 0.05 + Math.sin(a) * z * 0.2, z * 0.06, 0, TAU); g.fill(); }
    g.strokeStyle = '#d8d0b8'; g.lineWidth = Math.max(1, z * 0.04); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * z * 0.12, -z * 0.02); g.lineTo(s * z * 0.22, -z * 0.18); g.stroke(); } }
  else if (k === 'resin') { const gr = g.createRadialGradient(-z * 0.15, -z * 0.15, 1, 0, -z * 0.05, z * 0.6); gr.addColorStop(0, '#ffe7a0'); gr.addColorStop(0.5, '#e0901e'); gr.addColorStop(1, 'rgba(150,70,10,.9)'); g.fillStyle = gr;
    g.beginPath(); g.moveTo(-z * 0.6, 0); g.bezierCurveTo(-z * 0.55, -z * 0.35, -z * 0.1, -z * 0.4, z * 0.05, -z * 0.25); g.bezierCurveTo(z * 0.25, -z * 0.4, z * 0.6, -z * 0.3, z * 0.6, 0); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.ellipse(-z * 0.2, -z * 0.2, z * 0.12, z * 0.05, -0.4, 0, TAU); g.fill(); g.strokeStyle = 'rgba(220,140,30,.8)'; g.lineWidth = Math.max(1, z * 0.04); g.beginPath(); g.moveTo(z * 0.3, -z * 0.1); g.quadraticCurveTo(z * 0.36, z * 0.05, z * 0.32, z * 0.12); g.stroke(); }
  else if (k === 'post') { for (let i = 0; i < 4; i++) { const w = z * (0.55 - i * 0.1), y = -z * (0.15 + i * 0.28); g.fillStyle = ['#8c8478', '#a39a8c', '#7a7266', '#b0a798'][i]; g.beginPath(); g.ellipse(0, y, w, z * 0.16, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1; g.stroke(); }
    g.strokeStyle = '#3a2412'; g.lineWidth = Math.max(1.5, z * 0.06); g.beginPath(); g.moveTo(0, -z * 1.0); g.lineTo(0, -z * 1.75); g.stroke();
    g.fillStyle = '#e05a3a'; const wv = Math.sin(t * 4) * z * 0.05; g.beginPath(); g.moveTo(0, -z * 1.75); g.quadraticCurveTo(z * 0.3, -z * 1.7 + wv, z * 0.55, -z * 1.58 + wv); g.lineTo(0, -z * 1.42); g.fill(); }
}
X50.draws.push((tx0, tx1, ty0, ty1) => {
  const X = S.x50; if (!X) return; const z = cam.z, t = performance.now() / 1000;
  for (const tr of X.traps || []) { if (!nearTile(tr.x, tr.y, tx0, tx1, ty0, ty1)) continue; ctx.save(); ctx.translate(wsx(tr.x + 0.5), wsy(tr.y + 1)); if (isFlip('trap:' + tr.x + ',' + tr.k)) ctx.scale(-1, 1); ctx.globalAlpha = tr.k === 'pit' && tr.ready > S.t ? 0.55 : 1; trapSprite(ctx, tr.k, z * bbFit(tr.k, tr.x, tr.y), t); ctx.restore(); }
  // ability effects
  if (X.cfx && X.cfx.length) { X.cfx = X.cfx.filter(f => (f.t += 1 / 60) < 0.8); for (const f of X.cfx) { const k = 1 - f.t / 0.8; ctx.save();
    if (f.k === 'acid') { const x1 = wsx(f.x + 0.5), y1 = wsy(f.y + 0.4), x2 = wsx(f.x2 + 0.5), y2 = wsy(f.y2 + 0.5), u = Math.min(1, f.t / 0.35); ctx.strokeStyle = `rgba(210,240,90,${k.toFixed(2)})`; ctx.lineWidth = Math.max(1.5, z * 0.08); ctx.setLineDash([z * 0.15, z * 0.1]); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo((x1 + x2) / 2, Math.min(y1, y2) - z * 1.2, x1 + (x2 - x1) * u, y1 + (y2 - y1) * u - Math.sin(u * Math.PI) * z * 0.6); ctx.stroke(); ctx.setLineDash([]); }
    if (f.k === 'cry') { ctx.strokeStyle = `rgba(255,214,90,${k.toFixed(2)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(wsx(f.x + 0.5), wsy(f.y + 0.5), z * (0.5 + f.t * 2.5), 0, TAU); ctx.stroke(); }
    if (f.k === 'pit') { ctx.fillStyle = `rgba(200,160,110,${k.toFixed(2)})`; for (let i = 0; i < 8; i++) { const a = -Math.PI * (0.1 + i * 0.1); ctx.beginPath(); ctx.arc(wsx(f.x + 0.5) + Math.cos(a) * z * f.t * 1.6, wsy(f.y + 0.9) + Math.sin(a) * z * f.t * 1.4, z * 0.07, 0, TAU); ctx.fill(); } }
    ctx.restore(); } }
  // shields, battle cry glow and falling-back leaf marks on soldiers
  if (S.squads && z >= 6) for (const a of S.ants) { if (a.dead || !isFighter(a) || !nearTile(a.x, a.y, tx0, tx1, ty0, ty1)) continue; const q = sqQ(sqOf(a)); if (!q) continue; const x = wsx(a.px + 0.5), y = wsy(a.py + 0.5);
    if (q.wallT > S.t) { ctx.strokeStyle = `rgba(140,200,255,${(0.5 + 0.2 * Math.sin(t * 5)).toFixed(2)})`; ctx.lineWidth = Math.max(1.2, z * 0.05); ctx.beginPath(); ctx.ellipse(x, y, z * 0.62, z * 0.48, 0, 0, TAU); ctx.stroke(); }
    if (q.cryT > S.t) { ctx.fillStyle = 'rgba(255,200,60,.18)'; ctx.beginPath(); ctx.arc(x, y, z * 0.6, 0, TAU); ctx.fill(); }
    if (a.retreat) { const s = Math.max(3, z * 0.14), yy = y - z * 0.9; ctx.beginPath(); ctx.moveTo(x - s * 1.2, yy); ctx.quadraticCurveTo(x, yy - s * 1.3, x + s * 1.2, yy); ctx.quadraticCurveTo(x, yy + s * 1.3, x - s * 1.2, yy); ctx.fillStyle = '#5fc04a'; ctx.fill(); ctx.strokeStyle = '#1e4a12'; ctx.lineWidth = Math.max(1, s * 0.2); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x - s, yy); ctx.lineTo(x + s, yy); ctx.stroke(); } } /* falling back to heal: a green leaf over the head */
  // patrol lines, while the Rally tool is picked
  if (typeof tool !== 'undefined' && tool === 'flag' && S.squads) S.squads.forEach((q, i) => { const P = q.duty && q.duty.k === 'pline' && q.duty.pts; if (!P || P.length < 2) return; const c = SQUADS[i];
    const x1 = wsx(P[0].x + 0.5), y1 = wsy(P[0].y + 0.5), x2 = wsx(P[1].x + 0.5), y2 = wsy(P[1].y + 0.5); ctx.save(); ctx.strokeStyle = `rgba(${c.rgb},.75)`; ctx.lineWidth = 2; ctx.setLineDash([8, 6]); ctx.lineDashOffset = -t * 20; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.setLineDash([]);
    for (const [px, py] of [[x1, y1], [x2, y2]]) { ctx.strokeStyle = '#2a1a0e'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px, py + z * 0.4); ctx.lineTo(px, py - z * 1.2); ctx.stroke(); ctx.fillStyle = c.c; ctx.beginPath(); ctx.moveTo(px, py - z * 1.2); ctx.lineTo(px + z * 0.7, py - z * 0.95); ctx.lineTo(px, py - z * 0.7); ctx.fill(); } ctx.restore(); });
  // the line being placed
  if (X.lineSet && X.lineSet.pts.length === 1) { const p = X.lineSet.pts[0]; ctx.save(); ctx.fillStyle = SQUADS[X.lineSet.i].c; ctx.beginPath(); ctx.arc(wsx(p.x + 0.5), wsy(p.y + 0.5), Math.max(4, z * 0.25), 0, TAU); ctx.fill(); ctx.restore(); }
});
// placing a patrol line: the next two taps with the Rally tool
(() => { addEventListener('DOMContentLoaded', () => { const tt = window.tapTool; if (!tt) return; window.tapTool = function (x, y) { const X = S && S.x50; if (tool === 'flag' && X && X.lineSet) { const L = X.lineSet; L.pts.push({ x, y }); if (L.pts.length >= 2) { const q = sqQ(L.i); if (q) { q.duty = { k: 'pline', pts: L.pts.slice(0, 2) }; q.flag = null; } X.lineSet = null; toast(SQUADS[L.i].n + ' will patrol between your two flags.', 'good', 'patrols'); unlock('patrols'); } else toast('Now tap the other end of the line.'); return; } return tt.apply(this, arguments); }; }); })();
function startLine(i) { const X = x50(); X.lineSet = { i, pts: [] }; closeModal(); S.sqSel = i; if (tool !== 'flag') setTool('flag'); toast('Tap two spots on the map for ' + SQUADS[i].n + '\'s patrol line.', 'fact'); }
function setDuty(i, k) { const q = sqQ(i); if (!q) return; if (k === 'pline') return startLine(i); q.duty = { k }; for (const a of sqMembers(i)) a.pt = null; unlock('patrols', 0.3); }

// ---------- rough matchups: never numbers ----------
function matchupWord(i, c) {
  const mem = (i === SQ_ALL ? fighters() : sqMembers(i)).filter(a => !a.dead && !a.retreat); if (!mem.length) return 'No soldiers';
  const P = mem.reduce((s, a) => s + a.atk * sqPower(a) * perkM('atk'), 0) * mem.reduce((s, a) => s + a.hp, 0);
  const foes = S.ents.filter(e => !e.dead && e.def && e.def.hostile && dist(e.px, e.py, c.px, c.py) < 10);
  const E = foes.reduce((s, e) => s + (e.def.atk || 1) * dmod(), 0) * foes.reduce((s, e) => s + e.hp, 0) || 1;
  const r = P / E * (0.87 + hash(c.id, 3, 77) * 0.26);
  return r > 2.2 ? 'Should win' : r > 1.1 ? 'Even fight' : r > 0.55 ? 'Risky' : 'Outmatched';
}

// ---------- squad screen and the Rally picker ----------
(() => {
  const css = document.createElement('style'); css.textContent = `.sqline .dgrp{display:flex;flex-wrap:wrap;gap:4px}.sqline .btn.mini{padding:4px 9px;min-height:0;font-size:12.5px}.sqline .hint{display:block;font-size:12px;color:var(--dim);margin-top:2px}
.sqx{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:13px;margin-top:4px}.sqx button{padding:5px 10px;border-radius:8px;border:1px solid rgba(232,186,110,.4);background:rgba(0,0,0,.3);color:var(--txt);font:700 12.5px Nunito,sans-serif;cursor:pointer}.sqx button.rdy{background:linear-gradient(180deg,#f5c242,#c98a1a);color:#2a1608}.sqx button.fb{border-color:#e5533d}`;
  document.head.appendChild(css);
  const ss = window.sqScreen; window.sqScreen = function () { const r = ss.apply(this, arguments); try {
    document.querySelectorAll('#modal .sqpanel').forEach((p, i) => { const q = S.squads[i]; if (!q) return; const d = dutyOf(q), btn = (on, label, act, tip) => `<button class="btn ${on ? 'sun' : 'ghost'} mini" title="${tip || ''}" onclick="${act};sqScreen()">${label}</button>`;
      p.insertAdjacentHTML('beforeend', `<div class="sqline"><span>Duty</span><div><div class="dgrp">${['free', 'pabove', 'pbelow', 'pline', 'scout', 'gqueen', 'gnursery', 'gstore', 'gdoor'].map(k => btn(d === k, DUTIES[k][0], `setDuty(${i},'${k}')`, DUTIES[k][1])).join('')}</div><small class="hint">${DUTIES[d][1]}.${q.flag ? ' A rally flag overrides duty until you call it back.' : ''}</small></div></div>
        <div class="sqline"><span>Fall back</span><div><div class="dgrp">${[[0, 'Never'], [0.35, 'When badly hurt'], [0.5, 'At half health'], [0.7, 'Early']].map(([v, l]) => btn((q.fall ?? 0.35) === v, l, `S.squads[${i}].fall=${v}`)).join('')}<button class="btn ghost mini" style="border-color:#e5533d" onclick="fallBackNow(${i});sqScreen()">Fall back now!</button></div><small class="hint">Hurt soldiers go heal${S.hasBarracks ? ' in the barracks' : ' underground (a barracks heals faster)'} while the rest keep fighting.</small></div></div>
        <div class="sqline"><span>Ability</span><div><div class="dgrp">${Object.keys(ABIL).map(k => btn((q.ab || 'cry') === k, ABIL[k][0], `S.squads[${i}].ab='${k}'`, ABIL[k][1])).join('')}<button class="btn ${abReady(q) ? 'sun' : 'ghost'} mini" onclick="useAbility(${i});sqScreen()">Use: ${esc(abLabel(q))}</button></div><small class="hint">${ABIL[q.ab || 'cry'][1]} Also on the Rally tool.</small></div></div>`); });
  } catch (e) { } return r; };
  const pf = window.sqPickFill; window.sqPickFill = function () { const r = pf.apply(this, arguments); try { const el = $('sqpick'); if (!el || !S || S.demo) return r; let x = el.querySelector('.sqx'); if (!x) { x = document.createElement('div'); x.className = 'sqx'; el.appendChild(x); }
    const i = S.sqSel, q = sqQ(i); const h = q ? `<button class="${abReady(q) ? 'rdy' : ''}" data-ab="1">${esc(abLabel(q))}</button><button class="fb" data-fb="1">Fall back!</button><button data-duty="1">Duty…</button>` : '';
    if (x._h !== h) { x._h = h; x.innerHTML = h; const ab = x.querySelector('[data-ab]'); if (ab) ab.onclick = () => useAbility(i); const fb = x.querySelector('[data-fb]'); if (fb) fb.onclick = () => fallBackNow(i); const du = x.querySelector('[data-duty]'); if (du) du.onclick = () => sqScreen(); } } catch (e) { } return r; };
  setInterval(() => { try { if (typeof tool !== 'undefined' && tool === 'flag' && S && !S.demo) sqPickFill(); } catch (e) { } }, 1000);
})();
