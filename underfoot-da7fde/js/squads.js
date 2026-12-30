// Squads, inspired by The Last Remnant's unions: each squad has a level, morale, a leader, combat arts its soldiers
// awaken in battle, an order (Attack, Defend, Careful), and soldiers who spar in quiet times to train and teach each other.
'use strict';
x50fact('sparring', 'Colony', 'Tournaments instead of wars', 'Honeypot ants often settle border disputes with tournaments. Rival ants walk stiffly on raised legs and push each other, sizing each other up, so the colonies learn who is stronger without a deadly war. In many ants, older and more experienced workers take on the risky jobs like defense.');
const ARTS = {
  jaw: { n: 'Iron jaw', d: '+12% damage', atk: 0.12 },
  bite: { n: 'Venom bite', d: '+8% damage', atk: 0.08 },
  pincer: { n: 'Pincer rush', d: '+20% damage while hunting a flagged animal', hunt: 0.2 },
  shell: { n: 'Tough shell', d: '+20% health', hp: 0.2 },
  guard: { n: 'Shield wall', d: '+15% health', hp: 0.15 },
  quick: { n: 'Quick step', d: '+12% speed', spd: 0.12 },
  nose: { n: 'Hunter\'s nose', d: '+6% damage and +5% speed', atk: 0.06, spd: 0.05 },
  cry: { n: 'Rally cry', d: 'Squad morale rises faster and drops slower', mor: 1 },
};
const MORALE = m => m >= 85 ? 'Fearless' : m >= 65 ? 'Bold' : m >= 40 ? 'Steady' : m >= 20 ? 'Shaken' : 'Breaking';
const sqLvl = q => Math.min(10, 1 + Math.floor(Math.sqrt((q.xp || 0) / 25)));
const antLvl = a => Math.min(10, 1 + Math.floor(Math.sqrt((a.cxp || 0) / 6)));
const sqMembers = i => fighters().filter(a => sqOf(a) === i);
const sqHasArt = (i, k) => sqMembers(i).some(a => a.arts && a.arts.includes(k));
function sqLeader(i) { let b = null; for (const a of sqMembers(i)) if (!b || (a.cxp || 0) > (b.cxp || 0)) b = a; return b; }
function learnArt(a, k, how) {
  a.arts ||= []; if (a.arts.includes(k)) return false; a.arts.push(k); const A = ARTS[k];
  if (A.hp) { const add = Math.round(a.maxHp * A.hp); a.maxHp += add; a.hp += add; } if (A.spd) a.spd *= 1 + A.spd;
  if (!S.x50 || (S.x50.artToasts || 0) < 12) { x50().artToasts = (x50().artToasts || 0) + 1; toast(antName(a) + ' (' + SQUADS[sqOf(a)].n + ') ' + (how === 'spar' ? 'learned ' : 'awakened ') + A.n + '! ' + A.d + '.', 'good', 'sparring', a); }
  return true;
}
const randomArt = a => { const left = Object.keys(ARTS).filter(k => !(a.arts || []).includes(k)); return left.length ? left[Math.floor(R() * left.length)] : null; };
function moraleHit(i, d) { const q = S.squads[i]; if (!q) return; const cry = sqHasArt(i, 'cry'); q.morale = clamp(q.morale + (d > 0 ? d * (cry ? 1.5 : 1) : d * (cry ? 0.5 : 1)), 0, 100); }
// damage: level, morale, arts, a nearby leader
(() => {
  window.sqPower = function (a) { if (!a || !isFighter(a) || a.enemy || !S.squads) return 1;
    const i = sqOf(a), q = S.squads[i]; let m = 1 + 0.04 * (antLvl(a) - 1); m *= 0.8 + 0.45 * (q.morale / 100);
    for (const ak of a.arts || []) { const A = ARTS[ak]; if (A.atk) m += A.atk; if (A.hunt && q.flag && q.flag.on !== undefined) m += A.hunt; }
    const L = sqLeader(i); if (L && L !== a && Math.abs(L.x - a.x) < 8 && Math.abs(L.y - a.y) < 8) m += 0.05;
    return m; };
  const cd = window.creatureDie; window.creatureDie = function (c, a) { const r = cd.apply(this, arguments); try { if (a && isFighter(a) && !a.enemy) { const i = sqOf(a), q = S.squads[i]; q.kills++; q.xp += Math.max(2, (c.maxHp || 10) / 5); a.cxp = (a.cxp || 0) + 3; moraleHit(i, 2); if (R() < 0.3) { const k = randomArt(a); if (k) learnArt(a, k, 'battle'); } } } catch (e) { } return r; };
  const ka = window.killAnt; window.killAnt = function (a, why) { try { if (a && isFighter(a) && !a.enemy && S.squads) { const i = sqOf(a), q = S.squads[i]; if (q) { const lead = sqLeader(i) === a; q.losses++; moraleHit(i, lead ? -25 : -10); if (lead && sqMembers(i).length > 1) toast(SQUADS[i].n + ' lost its leader, ' + antName(a) + '. Morale is falling.', 'bad', undefined, a); } } } catch (e) { } return ka.apply(this, arguments); };
})();
// once a second: levels, morale, battle arts, sparring partners, healing for careful squads
X50.ticks.push(() => {
  if (!S.squads) return; sqInit();
  S.squads.forEach((q, i) => { const mem = sqMembers(i); const base = 50 + sqLvl(q) * 3; q.morale += (base - q.morale) * 0.01; if (mem.some(a => a.hunger < 25)) q.morale -= 0.2; q.morale = clamp(q.morale, 0, 100);
    const lv = sqLvl(q); if (lv > (q.lvShown || 1)) { q.lvShown = lv; toast(SQUADS[i].n + ' reached level ' + lv + '!', 'good'); }
    const busy = !!q.flag || (q.duty && q.duty.k && q.duty.k !== 'free') || mem.some(a => /Attack|Fight|Defend|Hunting/.test(a.goal || ''));
    for (const a of mem) { if (/Attack|Fight|Defend|Hunting/.test(a.goal || '')) { a.cxp = (a.cxp || 0) + 0.08; q.xp += 0.05; if (R() < 0.008) { const k = randomArt(a); if (k) learnArt(a, k, 'battle'); } }
      const lvl = antLvl(a); if (lvl > (a.clvl || 1)) { a.maxHp += 3 * (lvl - (a.clvl || 1)); a.clvl = lvl; }
      if (q.stance === 'careful' && underground(a.x, a.y) && a.hp < a.maxHp) a.hp = Math.min(a.maxHp, a.hp + 0.6); }
    // sparring: two free soldiers pair up while the squad has nothing to do
    if (busy) { for (const a of mem) a.spar = null; return; }
    const free = mem.filter(a => !a.spar && !a.carry && !nearestCreature(a.px, a.py, 18, c => !c.dead && c.def && c.def.hostile));
    if (free.length >= 2 && R() < 0.12) { const a = free[Math.floor(R() * free.length)], b = free.filter(o => o !== a && Math.abs(o.x - a.x) < 12 && Math.abs(o.y - a.y) < 8)[0];
      if (b) { const until = S.t + 10 + R() * 6; a.spar = { w: b.id, until }; b.spar = { w: a.id, until }; if (!x50().sparTold) { x50().sparTold = 1; toast(SQUADS[i].n + ' is sparring to train. Soldiers get stronger and teach each other the arts they know.', 'fact', 'sparring', a); unlock('sparring'); } } }
    for (const a of mem) { if (!a.spar) continue; const p = S.ants.find(o => o.id === a.spar.w && !o.dead); if (!p || S.t > a.spar.until) { a.spar = null; continue; }
      if (Math.abs(p.px - a.px) < 1.5 && Math.abs(p.py - a.py) < 1.2) { a.cxp = (a.cxp || 0) + 0.35; q.xp += 0.04; a.sparring = S.t;
        if (p.arts && R() < 0.045) { const k = p.arts.filter(x => !(a.arts || []).includes(x))[0]; if (k) learnArt(a, k, 'spar'); } } }
  });
});
(() => {
  const br = window.brain; window.brain = function (a) {
    if (a.spar && isFighter(a)) { const p = S.ants.find(o => o.id === a.spar.w && !o.dead); if (p && S.t < a.spar.until) {
      if (Math.abs(p.px - a.px) >= 1.5 || Math.abs(p.py - a.py) >= 1.2) { if (goTo(a, (x, y) => Math.abs(x - p.x) <= 1 && Math.abs(y - p.y) <= 1, null, 600)) { a.goal = 'Going to spar with ' + antName(p); return; } }
      else { a.goal = 'Sparring with ' + antName(p); a.ang = Math.atan2(p.py - a.py, p.px - a.px); a.act = { t: 1 }; return; } } }
    return br.apply(this, arguments);
  };
  const sb = window.soldierBrain; window.soldierBrain = function (a) {
    const i = sqOf(a), q = S.squads[i];
    if (q.stance === 'careful' && a.hp < a.maxHp * 0.4) { if (!underground(a.x, a.y) || Math.abs(a.x - S.home.x) > 10) { if (goTo(a, (x, y) => underground(x, y) && Math.abs(x - S.home.x) < 8, null, 6000)) { a.goal = 'Pulling back to heal'; return; } } a.goal = 'Healing'; a.act = { t: 1.5 }; return; }
    if (q.stance === 'defend') { const f = q.flag, ax = f ? f.x : S.home.x, ay = f ? f.y : surf(S.home.x);
      const c = nearestCreature(ax, ay, 6, c => !c.dead && c.def && c.def.hostile); if (c && chase(a, c, 'Defending the post')) return;
      if (dist(a.x, a.y, ax, ay) > 4) { const r = navGo(a, navGet('p' + ax + ',' + ay, ax, ay)); if (r > 0) { a.goal = 'Holding the post'; return; } }
      if (f) return holdFlag(a, f); a.goal = 'Holding the post'; return wander(a); }
    return sb.apply(this, arguments);
  };
})();
// sparring sparks, and a gold star on each squad leader while the Rally tool is picked
X50.draws.push((tx0, tx1, ty0, ty1) => {
  const z = cam.z; if (z < 6 || !S.squads) return; const t = performance.now() / 1000;
  for (const a of S.ants) { if (!a.spar || a.dead || a.sparring === undefined || S.t - a.sparring > 1.5 || !nearTile(a.x, a.y, tx0, tx1, ty0, ty1)) continue; const p = S.ants.find(o => o.id === a.spar.w); if (!p || p.id < a.id) continue;
    const x = (wsx(a.px + 0.5) + wsx(p.px + 0.5)) / 2, y = (wsy(a.py + 0.5) + wsy(p.py + 0.5)) / 2 - z * 0.1, k = 0.5 + 0.5 * Math.sin(t * 9 + a.id);
    ctx.save(); ctx.translate(x, y); ctx.rotate(t * 3); ctx.fillStyle = `rgba(255,236,170,${(0.4 + k * 0.5).toFixed(2)})`; ctx.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? z * 0.06 : z * (0.14 + k * 0.08), an = i / 8 * TAU; ctx.lineTo(Math.cos(an) * r, Math.sin(an) * r); } ctx.closePath(); ctx.fill(); ctx.restore();
    ctx.fillStyle = 'rgba(180,150,110,.35)'; for (let i = 0; i < 3; i++) { const u = (t * 1.5 + i / 3) % 1; ctx.beginPath(); ctx.arc(x + (i - 1) * z * 0.25 * u, y + z * 0.3 - u * z * 0.2, z * 0.06 * (1 - u), 0, TAU); ctx.fill(); } }
  if (typeof tool !== 'undefined' && tool === 'flag') S.squads.forEach((q, i) => { const L = sqLeader(i); if (!L || !nearTile(L.x, L.y, tx0, tx1, ty0, ty1)) return; const x = wsx(L.px + 0.5) + z * 0.55, y = wsy(L.py + 0.5) - z * 0.95, s = Math.max(4, z * 0.16);
    ctx.fillStyle = '#ffd24a'; ctx.strokeStyle = '#3a2408'; ctx.lineWidth = 1; ctx.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? s * 0.45 : s, an = k / 10 * TAU - Math.PI / 2; ctx.lineTo(x + Math.cos(an) * r, y + Math.sin(an) * r); } ctx.closePath(); ctx.fill(); ctx.stroke(); });
});

// ---------- the squad picker on the Rally tool ----------
function sqPickFill() {
  const el = $('sqpick'); if (!el || !S || S.demo) return; sqInit();
  const n = sqCounts(), st = i => { const q = S.squads[i], f = q.flag; if (!f && q.duty && q.duty.k && q.duty.k !== 'free' && typeof DUTIES !== 'undefined') return DUTIES[q.duty.k][0]; if (!f) return sqMembers(i).some(a => a.spar) ? 'Sparring' : q.stance === 'defend' ? 'Holding the nest' : 'Guarding the nest'; return f.on !== undefined ? 'Hunting the ' + (f.name || 'enemy') : 'At its rally flag'; };
  const card = (i, name, col, cnt, q) => `<button class="sqc ${S.sqSel === i ? 'on' : ''}" style="--sqc:${col}" data-sq="${i}" title="${esc(name)}"><b><span class="shield"></span>${name.replace(/ squads?$/i, '')}<em>${cnt}</em></b>${q ? `<i class="mor"><i style="width:${Math.round(q.morale)}%"></i></i>` : ''}${q && q.flag ? '<span class="sqf">⚑</span>' : ''}</button>`, sel = S.sqSel, sq = S.squads[sel];
  const h = S.squads.map((q, i) => card(i, SQUADS[i].n, SQUADS[i].c, n[i], q)).join('') + card(SQ_ALL, 'All squads', '#f6ecdc', n.reduce((a, b) => a + b, 0))
    + (S.squads.length < SQ_MAX ? '<button class="sqc sqadd" data-add="1" title="New squad" aria-label="New squad"><b>+</b></button>' : '')
    + `<div class="sqrow"><span>${sq ? `Lv ${sqLvl(sq)} · ${st(sel)}` : S.squads.some(q => q.flag) ? 'Flags out' : 'Tap an enemy or the map'}</span><span style="display:flex;gap:6px"><button data-det="1">Squads</button><button data-bal="1">Even out</button></span></div>`;
  if (el._h !== h) { el._h = h; el.innerHTML = h; el.querySelectorAll('[data-sq]').forEach(b => b.onclick = () => { S.sqSel = +b.dataset.sq; sqPickFill(); });
    el.querySelector('[data-bal]').onclick = () => sqBalance(); el.querySelector('[data-det]').onclick = () => sqScreen(); const ad = el.querySelector('[data-add]'); if (ad) ad.onclick = () => sqAdd(); }
}
// ---------- the Squads screen ----------
let sqTab = 0;
function sqScreen() {
  sqInit(); if (sqTab >= S.squads.length) sqTab = 0; const card = document.querySelector('#modal .sqcard'), st = card ? card.scrollTop : 0, n = sqCounts();
  const body = S.squads.map((q, i) => { const lv = sqLvl(q), lo = 25 * (lv - 1) ** 2, hi = 25 * lv ** 2, L = sqLeader(i), arts = [...new Set(sqMembers(i).flatMap(a => a.arts || []))];
    return `<div class="sqpanel ${i === sqTab ? 'on' : ''}" style="--sqc:${SQUADS[i].c}">${hero('f:' + SQUADS[i].c, `Level ${lv}`, SQUADS[i].n)}
      <div class="sqbars"><span>Experience</span><i class="bar"><i style="width:${lv >= 10 ? 100 : Math.round(((q.xp - lo) / (hi - lo)) * 100)}%;background:#7bd389"></i></i><span>Morale: ${MORALE(q.morale)}</span><i class="bar"><i style="width:${Math.round(q.morale)}%;background:${q.morale < 30 ? '#ff6b5b' : '#ffb547'}"></i></i></div>
      ${tiles([tile('h:Soldiers', n[i], 'soldiers'), tile('g:medal', q.wins, 'hunts won'), tile('g:fight', q.kills, 'enemies beaten'), tile('g:lost', q.losses, 'lost')])}
      <div class="sqline"><span>Leader</span>${L ? `<b>★ ${esc(antName(L))}</b> <small>Lv ${antLvl(L)}</small>` : '<small>No soldiers yet</small>'}</div>
      <div class="sqline"><span>Arts</span>${arts.length ? arts.map(k => `<em title="${ARTS[k].d}">${ARTS[k].n}</em>`).join('') : '<small>None yet. Soldiers awaken arts in battle and teach them while sparring.</small>'}</div>
      ${typeof hasTech !== 'undefined' && hasTech('wargear') ? `<div class="sqline"><span>Gear</span><small>${sqMembers(i).filter(a => a.jar).length} acid jars, ${sqMembers(i).filter(a => a.ration).length} rations, ${sqMembers(i).filter(a => a.armor).length} in armor</small></div>` : ''}
      <div class="sqline"><span>Orders</span>${[['attack', 'Attack', 'Chase enemies near the nest and the flag'], ['defend', 'Defend', 'Hold the flag or the entrance; never wander off'], ['careful', 'Careful', 'Wounded soldiers pull back underground to heal']].map(([k, nm, d]) => `<button class="btn ${q.stance === k ? 'sun' : 'ghost'} mini" title="${d}" onclick="S.squads[${i}].stance='${k}';sqScreen()">${nm}</button>`).join('')}</div></div>`; }).join('');
  modal(`<div class="card sqcard cm" style="width:min(680px,100%);max-width:680px"><button class="close" onclick="closeModal()" aria-label="Close">×</button><div class="sub">Army</div><h2>Squads</h2>
    <p class="lead">Wins raise morale, and high morale hits harder. Quiet squads spar and teach each other arts.</p>
    <div class="sqtabs">${S.squads.map((q, i) => `<button class="${i === sqTab ? 'on' : ''}" style="--sqc:${SQUADS[i].c}" onclick="sqTab=${i};sqScreen()">${SQUADS[i].n.replace(/ squad/i, '')} · ${n[i]}</button>`).join('')}</div>${body}
    <div class="row2">${S.squads.length < SQ_MAX ? '<button class="btn sun" onclick="sqAdd();sqTab=S.squads.length-1;sqScreen()">+ New squad</button>' : ''}<button class="btn ghost" onclick="sqBalance();sqScreen()">Even out soldiers</button>${S.squads.length > 1 ? `<button class="btn ghost" onclick="sqDisband(${sqTab});sqTab=0;sqScreen()">Disband ${SQUADS[sqTab].n}</button>` : ''}</div></div>`, { dismiss: true });
  const c2 = document.querySelector('#modal .sqcard'); if (c2) c2.scrollTop = st;
}
X50.orders.push({ id: 'squads', title: 'Squads', show: () => fighters().length > 0, html: () => { sqInit(); return `<span><b>${S.squads.length}</b> squad${S.squads.length === 1 ? '' : 's'}, ${fighters().length} soldiers.</span><span class="seg"><button class="btn sun" onclick="closeModal();sqScreen()">Open Squads</button></span>`; } });
