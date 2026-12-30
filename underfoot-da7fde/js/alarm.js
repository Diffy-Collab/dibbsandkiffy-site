// alarm.js — when enemies attack, the game tells you where they are, what they want and what to do about it.
// The "Coming up" panel turns into an alarm with real buttons, an arrow at the edge of the screen points to enemies
// you can't see, rings mark the ones you can, the minimap shows them in red, and fast-forward drops to normal speed.
'use strict';
const AL_INFO = {
  slave: ['They want your pupae (the cocoons), not your food. If one grabs a pupa, you can still catch it on the way out.', 'Send your soldiers at them now, or have them guard the brood.'],
  raid: ['They want the food in your larder.', 'Send your soldiers to meet them before they reach the door.'],
  rival: ['They are from a rival nest and want the food in your larder.', 'Send your soldiers to meet them before they reach the door.'],
  boss: ['It eats ants, lots of them.', 'Gather every soldier and attack together. Pull back anyone who gets hurt.'],
  army: ['The swarm eats every small animal outside, then moves on.', 'Guard the door and let it pass. You don\'t have to beat it.'],
  peck: ['It pecks at wood and eats ants near its tree.', 'Send soldiers to chase it off.'],
  flood: ['Water is pouring into low tunnels.', 'Gates and walls hold water back. Look for water in your deepest rooms.'],
  hail: ['Ants outside get hurt.', 'Leaf canopies, bushes and tunnels give shelter.'],
  heat: ['Midday sun hurts ants outside.', 'Foragers wait it out underground. Awnings give shade.'],
  drought: ['Flowers make very little nectar.', 'Live off your stores. Dew collectors help.'],
  winter: ['Hardly any food grows and ants slow down.', 'Live off your stores and keep the colony deep and warm.'],
};
const alFoes = kind => { const C = TH[kind] && TH[kind].combat; return C ? S.ents.filter(e => !e.dead && !e.hib && e.lair === undefined && C.includes(e.kind) && (kind === 'army' || Math.abs(e.x - S.home.x) < 300)) : []; };
const alActive = () => ((S && S.x50 && S.x50.inc) || []).filter(i => TH[i.kind] && TH[i.kind].combat);
const alNear = f => f.slice().sort((a, b) => Math.abs(a.px - nearDoor(a.px).x) - Math.abs(b.px - nearDoor(b.px).x));
function alPupae() { return S.brood.filter(b => b.stage === 'pupa' && !b.dead); }
// what the alarm says for one attack or event
function alRow(i, lvp) {
  const info = AL_INFO[i.kind] || ['', ''], C = TH[i.kind].combat, F = C ? alNear(alFoes(i.kind)) : [], n = soldiersN();
  let where = '';
  if (C) { if (F.length) { const c = F[0], dr = nearDoor(c.px), d = Math.round(Math.abs(c.px - dr.x)), name = c.def.name.toLowerCase(), loot = F.filter(o => o.loot).length;
      where = (F.length === 1 ? (/^the /.test(name) ? name[0].toUpperCase() + name.slice(1) : `1 ${name}`) : `${F.length} enemies`) + (c.py >= surf(c.x) ? ', inside the nest!' : d < 6 ? ', at your door!' : `, ${d} ant steps to the ${c.px < dr.x ? 'left' : 'right'}${nestDoors().length > 1 ? ' of door ' + dr.n : ''}`) + (loot ? ` · ${loot} carrying a pupa!` : ''); } else where = 'Driven off.'; }
  const B = (a, t, hot) => `<button class="alb${hot ? ' hot' : ''}" data-al="${a}" data-kind="${i.kind}">${t}</button>`, on = S.x50.alSend === i.kind, gd = !!S.x50.alGuard;
  const btns = !C || !F.length ? '' : `<div class="albs">${B('look', 'Show me')}${i.kind === 'slave' ? B('want', 'My pupae') : ''}${n ? B('send', on ? 'Call back' : 'Attack!', !on) + B('guard', gd ? 'Stop guarding' : i.kind === 'slave' ? 'Guard brood' : 'Guard door') : ''}</div>`;
  return `<div class="trow now" data-k="now-${i.kind}"><div class="tl">${lvp(i.lv)} Now: level ${i.lv} ${esc(TH[i.kind].n)}</div>${where ? `<div class="alw">${esc(where)}</div>` : ''}<div class="alt">${esc(info[0])}</div><div class="alt">${C && !n ? '<b>You have no soldiers.</b> Workers will fight if they are cornered. Raise soldiers from the Jobs screen before the next one.' : '<b>Do this:</b> ' + esc(info[1])}</div>${btns}<div class="ts"><span></span><span>Ants lost: ${i.lost}${i.kind === 'slave' ? ' · pupae taken: ' + Math.max(0, (S.x50.stolen || 0) - (i.stolen || 0)) : ''}</span></div></div>`;
}
let alLookN = 0;
function alLook(kind) { const F = alNear(alFoes(kind)); if (!F.length) return toast('No enemies left to see.'); const c = F[alLookN++ % F.length]; S.follow = null; goAlert({ at: { x: c.x, y: c.y, id: c.id } }); }
function alAct(a, kind) { const X = x50();
  if (a === 'look') return alLook(kind);
  if (a === 'want') { const p = alPupae(); if (!p.length) return toast('No pupae in the nest right now, so there is nothing for them to steal.'); const b = p[Math.floor(p.length / 2)]; S.follow = null; return goAlert({ at: { x: b.x, y: b.y } }); }
  if (a === 'send') { if (X.alSend === kind) { X.alSend = null; S.squads.forEach(q => q.flag = null); toast('Soldiers called back to the nest.'); }
    else { alUnguard(); X.alSend = kind; alAim(); toast('All squads are going after the enemy!', 'good'); alLookN = 0; } }
  if (a === 'guard') { if (X.alGuard) { alUnguard(); toast('Soldiers are back to their normal duties.'); }
    else { sqInit(); X.alSend = null; X.alGuard = S.squads.map(q => q.duty || null); S.squads.forEach(q => { q.flag = null; q.duty = { k: kind === 'slave' ? 'gnursery' : 'gdoor' }; }); for (const s of fighters()) { s.pt = null; s.path = null; s.think = 0; } toast(kind === 'slave' ? 'All squads are guarding the brood.' : 'All squads are guarding the door.', 'good'); } }
  drawTrials(true);
}
function alUnguard() { const X = x50(); if (!X.alGuard) return; S.squads.forEach((q, i) => { q.duty = X.alGuard[i] || undefined; }); X.alGuard = null; }
// every squad without a target takes the enemy nearest to it; thieves carrying pupae come first
function alAim() { const X = x50(); if (!X.alSend) return; sqInit(); const F = alFoes(X.alSend); if (!F.length) return;
  S.squads.forEach((q, i) => { const cur = q.flag && q.flag.on !== undefined ? F.find(c => c.id === q.flag.on) : null, m = fighters().filter(s => sqOf(s) === i); if (!m.length || (cur && (cur.loot || !F.some(c => c.loot)))) return;
    let b = null, bd = 1e9; for (const c of F) { const d = Math.abs(c.px - m[0].px) + Math.abs(c.py - m[0].py) - (c.loot ? 200 : 0); if (d < bd) { bd = d; b = c; } }
    if (b && b !== cur) { q.flag = { x: b.x, y: b.y, on: b.id, name: b.def.name.toLowerCase() }; for (const s of m) { s.path = null; s.think = 0; } } }); }
X50.ticks.push(() => { const X = x50(), act = alActive(); if (X.alSend) { if (act.some(i => i.kind === X.alSend)) alAim(); else X.alSend = null; } if (X.alGuard && !act.length) alUnguard(); });
// guarding the brood means standing where the pupae really are
(() => { const ga = window.guardAnchor; let c = { t: -99 }; window.guardAnchor = function (k) { if (k !== 'gnursery' || !alActive().some(i => i.kind === 'slave')) return ga.apply(this, arguments);
  if (S.t - c.t < 5 && S.t >= c.t) return c.p; const p = alPupae(); if (!p.length) return ga.apply(this, arguments); const b = p[Math.floor(p.length / 2)]; c = { t: S.t, p: { x: b.x, y: b.y } }; return c.p; }; })();
// an attack begins: normal speed, and open the panel if it was folded away
(() => { const tb = window.threatBegin; window.threatBegin = function (kind) { const n0 = ((S.x50 && S.x50.inc) || []).length, r = tb.apply(this, arguments);
  if (((S.x50 && S.x50.inc) || []).length > n0 && TH[kind] && TH[kind].combat && !S.demo) { alLookN = 0; if (S.speed > 1 && !(S.near && S.x50.match)) { S.speed = 1; toast('Back to normal speed: your colony is under attack.', 'bad'); if (typeof updateHud === 'function') updateHud(true); } const el = $('trials'); if (el) el.classList.remove('min'); drawTrials(true); } return r; }; })();

(() => { const css = document.createElement('style'); css.textContent = `
#trials .trow.now{display:block;cursor:pointer}#trials .alw{font-weight:800;color:#ffd27a;font-size:13px;margin:4px 0 2px}#trials .alt{font-size:12.5px;line-height:1.35;color:#f3e4cf;margin:2px 0}
#trials .albs{display:flex;flex-wrap:wrap;gap:6px;margin:7px 0 5px}#trials .alb{flex:1 1 84px;min-height:38px;padding:4px 8px;border-radius:10px;border:1px solid rgba(255,220,170,.45);background:linear-gradient(180deg,#5a3a24,#3a2414);color:#fff3dc;font:700 13px Nunito,sans-serif;cursor:pointer}
#trials .alb.hot{background:linear-gradient(180deg,#d8543a,#9c2f1c);border-color:#ffb59c}#trials .alb:hover{filter:brightness(1.15)}
#foePtr{position:fixed;z-index:30;display:flex;align-items:center;gap:7px;min-height:40px;padding:5px 12px;border-radius:20px;border:2px solid #ffb59c;background:linear-gradient(180deg,#c8452e,#8a2817);color:#fff;font:800 13px Nunito,sans-serif;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.5);animation:foeP 1.1s ease-in-out infinite}
#foePtr.hidden{display:none}#foePtr i{width:0;height:0;border-left:12px solid #fff;border-top:8px solid transparent;border-bottom:8px solid transparent}@keyframes foeP{50%{filter:brightness(1.3)}}
@media (prefers-reduced-motion:reduce){#foePtr{animation:none}}`; document.head.appendChild(css);
  const p = document.createElement('button'); p.id = 'foePtr'; p.className = 'hidden'; p.setAttribute('aria-label', 'Show the enemies'); p.innerHTML = '<i></i><span></span>'; document.body.appendChild(p); p.onclick = () => { if (p.dataset.k) { alLookN = 0; alLook(p.dataset.k); } };
  const el = $('trials'); if (el) el.addEventListener('click', e => { const b = e.target.closest('[data-al]'), r = e.target.closest('.trow.now'); if (!b && !r) return; e.stopImmediatePropagation(); if (b) return alAct(b.dataset.al, b.dataset.kind); const k = r.dataset.k.slice(4); if (alFoes(k).length) alLook(k); }, true);
  setInterval(() => { try { const act = S && !S.demo && S.home ? alActive() : [], md = $('modal'); let show = null;
    if (act.length && (!md || md.classList.contains('hidden'))) for (const i of act) { const F = alFoes(i.kind); if (!F.length || F.some(c => { const x = wsx(c.px + 0.5), y = wsy(c.py + 0.5); return x > 0 && x < CW && y > 0 && y < CHh; })) continue; show = [i.kind, F]; break; }
    p.classList.toggle('hidden', !show); if (!show) return;
    let c = null, bd = 1e9; for (const o of show[1]) { const d = Math.hypot(o.px - cam.x, o.py - cam.y); if (d < bd) { bd = d; c = o; } }
    const ang = Math.atan2(c.py - cam.y, c.px - cam.x), hw = CW / 2, hh = CHh / 2, k = Math.min(hw / Math.max(0.001, Math.abs(Math.cos(ang))), hh / Math.max(0.001, Math.abs(Math.sin(ang))));
    p.dataset.k = show[0]; p.querySelector('i').style.transform = `rotate(${ang}rad)`; const tx = `${show[1].length} ${show[1].length === 1 ? 'enemy' : 'enemies'} · ${Math.round(Math.min(...show[1].map(o => Math.abs(o.px - nearDoor(o.px).x))))} steps from ${nestDoors().length > 1 ? 'door ' + nearDoor(c.px).n : 'your door'}`; const sp = p.querySelector('span'); if (sp.textContent !== tx) sp.textContent = tx;
    p.style.flexDirection = Math.cos(ang) < 0 ? 'row' : 'row-reverse'; const w = p.offsetWidth, h = p.offsetHeight;
    let px = clamp(hw + Math.cos(ang) * k - w / 2, 10, CW - w - 10), py = clamp(hh + Math.sin(ang) * k - h / 2, Math.min(290, CHh * 0.4), CHh - h - 90); const tb = $('trials') && $('trials').getBoundingClientRect(); if (tb && tb.width && tb.width < CW * 0.5 && px + w > tb.left && px < tb.right && py + h > tb.top && py < tb.bottom) px = tb.left > CW / 2 ? tb.left - w - 10 : tb.right + 10; p.style.left = px + 'px'; p.style.top = py + 'px'; } catch (e) { } }, 200); })();

// red rings around the attackers on screen, and red dots on the minimap
(() => { const ds = window.drawSelection; window.drawSelection = function () { const r = ds.apply(this, arguments); try { const act = S && !S.demo ? alActive() : []; if (act.length) { const pu = 0.5 + 0.5 * Math.sin(performance.now() / 220), z = cam.z; ctx.save(); ctx.lineWidth = 2;
  for (const i of act) for (const c of alFoes(i.kind)) { const x = wsx(c.px + 0.5), y = wsy(c.py + 0.5); if (x < -40 || x > CW + 40 || y < -40 || y > CHh + 40) continue; const R1 = Math.max(11, z * 0.8 * csz(c)) + pu * 3; ctx.strokeStyle = c.loot ? `rgba(255,214,90,${0.6 + pu * 0.4})` : `rgba(255,80,60,${0.5 + pu * 0.4})`; ctx.beginPath(); ctx.ellipse(x, y, R1, R1 * 0.8, 0, 0, TAU); ctx.stroke();
    ctx.fillStyle = ctx.strokeStyle; const ty = y - R1 - 4; ctx.beginPath(); ctx.moveTo(x, ty); ctx.lineTo(x - 6, ty - 9); ctx.lineTo(x + 6, ty - 9); ctx.fill(); } ctx.restore(); } } catch (e) { } return r; }; })();
(() => { const dm = window.drawMinimap; if (!dm) return; window.drawMinimap = function () { const r = dm.apply(this, arguments); try { const m = $('minimap'); if (!m || m.classList.contains('hidden') || !S || S.demo) return r; const act = alActive(); if (!act.length) return r; const g = m.getContext('2d'), x0 = +m.dataset.x0, sy0 = +m.dataset.sy0; g.fillStyle = '#ff4a36';
  for (const i of act) for (const c of alFoes(i.kind)) { const px = clamp((c.px - x0) * m.width / 260, 3, m.width - 3); g.beginPath(); g.arc(px, clamp((c.py - sy0) * 1.3, 3, m.height - 3), 2.6, 0, TAU); g.fill(); } } catch (e) { } return r; }; })();

// ---------- rally flags: click one in Look mode to take it down (Erase works too) ----------
function flagsDown(ids) { if (!ids.length) return; sqInit(); for (const i of ids) { const q = S.squads[i]; if (q) q.flag = null; } for (const a of S.ants) if (ids.includes(sqOf(a))) { a.path = null; a.think = 0; } toast(sqLabel(ids) + ': flag taken down. Back to guarding the nest.', 'good'); }
function flagCard(ids) { modal(`<div class="card cm" style="max-width:420px">${cx()}${hero(ids.length === 1 && SQUADS[ids[0]] ? 'f:' + SQUADS[ids[0]].c : 'n:flag', 'Rally flag', esc(sqLabel(ids)))}<p class="lead">Holding here and fighting anything that comes close.</p><div class="row2"><button class="btn sun" onclick="closeModal();flagsDown([${ids.join(',')}])">Take the flag down</button><button class="btn ghost" onclick="closeModal()">Leave it</button></div></div>`, { dismiss: true }); }
(() => { const pa = window.pickAt; window.pickAt = function (tx, ty) { if (S && !S.demo && S.site !== 'pick' && S.squads) { const ids = S.squads.map((q, i) => i).filter(i => S.squads[i].flag && S.squads[i].flag.on === undefined && flagHit(S.squads[i].flag, tx, ty)); if (ids.length && !S.ants.some(a => !a.hidden && dist(tx, ty, a.px + 0.5, a.py + 0.5) < 0.5)) return flagCard(ids); } return pa.apply(this, arguments); }; })();
