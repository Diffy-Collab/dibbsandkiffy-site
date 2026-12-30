// chronicle.js — the Formicary Log: a running record of everything that happens, open at any time
// (the Log button, or the E key). Ants hatching, growing skilled and dying (with how), rooms planned, dug out and
// finished, enemies showing up and beaten, discoveries, a summary of each day, and every pop-up message.
// Kept in S.chron (newest first, up to 600 entries), so it survives saving.
'use strict';
const CHRON_CATS = [['all', 'All'], ['danger', 'Danger'], ['ants', 'Ants'], ['colony', 'Colony'], ['find', 'Discoveries'], ['news', 'News'], ['tips', 'Tips']];
const CHRON_COL = { danger: '#ff7a6a', ants: '#ffd166', colony: '#8fd3ff', find: '#c99bff', news: '#7fd36a', tips: '#d8c8a8', day: '#a89478' };
function chron(cat, msg, at, count) {
  if (!S || S.demo) return;
  S.chron ||= [];
  const last = S.chron.find(e => e.c === cat && S.t - e.t < 25 && e.m === msg);
  if (last) { last.n = (last.n || 1) + 1; last.t = S.t; if (count) last.k = 1; return; }
  S.chron.unshift({ t: S.t, c: cat, m: msg, at: at && typeof at === 'object' ? { x: Math.round(at.px ?? at.x), y: Math.round(at.py ?? at.y), id: at.id } : at || null, k: count ? 1 : 0 });
  if (S.chron.length > 600) S.chron.length = 600;
}
const casteWord = a => a.caste === 'queen' ? 'queen' : a.caste === 'alate' ? 'young queen' : a.caste === 'soldier' ? 'soldier' : CASTES[a.caste] ? CASTES[a.caste].name.toLowerCase() : ({ forage: 'forager', dig: 'digger', nurse: 'nurse', haul: 'hauler' })[a.job] || 'worker';
x50fact('formicary', 'Ant science', 'Formicary', 'A formicary is an ant nest, and the word is still used for the glass ant farms people keep at home. It comes from formica, the Latin word for ant. Scientists who study ants are called myrmecologists, from the Greek word for ant, myrmex. They keep careful logs of every colony they watch: who hatched, who died, what the ants ate and what attacked them.');
// ---------- hooks ----------
(() => { const ka = window.killAnt; window.killAnt = function (a, why) {
  const live = a && !a.dead && S && !S.demo; const r = ka.apply(this, arguments);
  if (live && a.dead && !a.enemy) { const by = a.hurtBy && a.hurtBy.def ? a.hurtBy.def.name.toLowerCase() : null;
    const how = { starved: 'starved', old: 'died of old age', drowned: 'drowned', eaten: by ? `was eaten by a ${by}` : 'was eaten', killed: by ? `was killed by a ${by}` : 'fell in battle', fungus: 'was taken by the zombie fungus', hail: 'was hit by hail', heat: 'died in the heat', mower: 'was caught by the mower', blast: 'was caught in a Boom pod blast' }[why] || 'died';
    chron(a.caste === 'queen' ? 'danger' : 'ants', `${antName(a)} the ${casteWord(a)} ${how}`, { x: a.x, y: a.y }); }
  return r; }; })();
(() => { const al = window.antLog; window.antLog = function (a, txt) { const r = al.apply(this, arguments);
  try { if (!S || S.demo || !a) return r;
    if (/^Hatched/.test(txt)) chron('ants', a.caste === 'alate' ? 'A winged young queen hatched' : `A new ${a.caste === 'soldier' ? 'soldier' : CASTES[a.caste] ? CASTES[a.caste].name.toLowerCase() : 'worker'} hatched`, { x: a.x, y: a.y, id: a.id }, true);
    else if (/^Became a/.test(txt)) chron('ants', `${antName(a)} ${txt.charAt(0).toLowerCase() + txt.slice(1)}`, { x: a.x, y: a.y, id: a.id });
    else if (/^Helped defeat a (.*)/.test(txt)) chron('news', `Your ants beat a ${txt.replace(/^Helped defeat a /, '')}`, { x: a.x, y: a.y });
    else if (/loads home/.test(txt)) chron('ants', `${antName(a)} has carried 100 loads home`, { x: a.x, y: a.y, id: a.id });
  } catch (e) { } return r; }; })();
(() => { const la = window.logAlert; window.logAlert = function (msg, kind, at, fact) { const r = la.apply(this, arguments);
  try { const cat = kind === 'bad' ? 'danger' : kind === 'good' ? 'news' : kind === 'fact' ? 'tips' : 'news'; if (!/^New Antpedia page/.test(msg)) chron(cat, msg, at || null); } catch (e) { } return r; }; })();
(() => { const ul = window.unlock; window.unlock = function (id) { const had = S && S.facts && S.facts.has(id); const r = ul.apply(this, arguments);
  try { if (S && S.facts && !had && S.facts.has(id) && FACT[id]) chron('find', `Discovered: ${FACT[id].t}`, null); } catch (e) { } return r; }; })();
(() => { const mk = window.mkCreature; window.mkCreature = function (kind, x, y, o) { const c = mk.apply(this, arguments);
  try { const d = CDEF[kind]; if (c && d && d.hostile && S && !S.demo && S.t > 5) chron('danger', `A ${d.name.toLowerCase()} showed up`, { x, y, id: c.id }); } catch (e) { } return c; }; })();
// rooms: planned, dug out, too small, being set up (finished rooms already send a pop-up)
X50.ticks.push(() => {
  if (typeof RPLAN === 'undefined' || !S.x50) return; const X = S.x50; X.rlog ||= {};
  for (const g of RPLAN) { const was = X.rlog[g.id], nm = ROOMS[g.r].name;
    if (was === g.st) continue; X.rlog[g.id] = g.st;
    const where = { x: g.cx, y: g.y0 + 1 };
    if (!was) chron('colony', `Planned a new ${nm}`, where);
    if (g.st === 'small' || g.st === 'short' || g.st === 'door') chron('colony', `The new ${nm}: ${planWord(g).toLowerCase()}`, where);
    else if (g.st === 'mat') chron('colony', `The new ${nm} is dug out. Ants are bringing ${RMATN[g.mat]}`, where);
    else if (g.st === 'work') chron('colony', `Ants are setting up the new ${nm}`, where); }
  for (const id in X.rlog) if (!RPLAN.some(g => g.id === +id)) delete X.rlog[id];
});
// a summary at the end of each day
(() => { const dl = window.dailyLog; window.dailyLog = function () { const r = dl.apply(this, arguments);
  try { const y = S.yday; if (y && !S.demo) { const dd = Math.max(0, Math.floor(dayOf(S.t)) - 1), yr = Math.floor(dd / 24) + 1; const parts = [];
      if (y.born) parts.push(`${y.born} hatched`); if (y.died) parts.push(`${y.died} died`); if (y.in) parts.push(`${y.in} food brought in`); if (y.eat) parts.push(`${y.eat} eaten`);
      chron('day', `End of Year ${yr}, day ${dd % 24 + 1}: ${parts.length ? parts.join(', ') : 'a quiet day'}. ${S.ants.filter(a => !a.dead && !a.enemy).length} ants in the colony.`, null); } } catch (e) { } return r; }; })();
// ---------- the screen ----------
let chronTab = 'all';
function chronDay(t) { const d = Math.floor(dayOf(t)); return `Year ${Math.floor(d / 24) + 1}, day ${d % 24 + 1}`; }
let chronRows = []; // the rows on show, so Go stays right when news arrives while the Log is open
function chronGo(i) { const e = chronRows[i]; const at = e && (e.at || msgDest(e.m)); if (at) goAlert({ at }); }
function colonyLog(tab) {
  if (!S) return; if (tab) chronTab = tab;
  S.chron ||= [];
  if (!S.chron.length && S.log && S.log.length) for (const e of S.log.slice().reverse()) S.chron.unshift({ t: e.t, c: e.kind === 'bad' ? 'danger' : e.kind === 'fact' ? 'tips' : 'news', m: e.msg, at: e.at && typeof e.at === 'object' ? e.at : null }); // bring in older pop-ups
  const L = S.chron.filter(e => chronTab === 'all' || e.c === chronTab || (chronTab === 'news' && e.c === 'day'));
  let rows = '', lastDay = '';
  chronRows = L.slice(0, 300); chronRows.forEach((e, i) => { const day = chronDay(e.t);
    if (day !== lastDay) { rows += `<div class="chday">${day}</div>`; lastDay = day; }
    const f = dayOf(e.t) % 1, part = f < 0.25 ? 'morning' : f < 0.5 ? 'midday' : f < 0.68 ? 'evening' : 'night';
    rows += `<div class="chrow" style="box-shadow:inset 4px 0 0 ${CHRON_COL[e.c] || '#ccc'}">${pic(CAT_PIC[e.c] || 'n:pip')}<div><b>${esc(e.m)}${e.n > 1 && e.k ? ` <small>×${e.n}</small>` : ''}</b><small>${part}</small></div>${e.at || msgDest(e.m) ? `<button class="btn ghost" onclick="chronGo(${i})">Go</button>` : ''}</div>`; });
  modal(`<div class="card chlog"><button class="close" onclick="closeModal()" aria-label="Close">×</button><div class="sub">Colony</div><h2>Formicary Log</h2>
    <div class="tabs">${CHRON_CATS.map(([k, n]) => `<button class="${chronTab === k ? 'on' : ''}" onclick="colonyLog('${k}')">${n}</button>`).join('')}</div>
    <div class="chlist">${rows || '<p>Nothing yet. Everything that happens in your colony is written down here.</p>'}</div></div>`, { dismiss: true });
  (S.log || []).forEach(e => e.read = true); if (typeof alertBadge === 'function') alertBadge();
  if (typeof unlock === 'function') unlock('formicary');
}
window.alertsScreen = colonyLog;
(() => { const st = document.createElement('style'); st.textContent = `
.chlog{max-width:620px}.chlist{max-height:min(62vh,560px);overflow:auto;margin-top:8px;padding-right:4px}
.chday{position:sticky;top:0;z-index:1;font:700 12px Nunito,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#f3dfb8;background:linear-gradient(#3a2a1c,#2e2116);padding:6px 10px;margin:8px 0 4px;border-radius:6px;border:1px solid rgba(0,0,0,.4)}
.chrow{display:flex;align-items:center;gap:10px;padding:7px 8px;border-bottom:1px solid rgba(255,255,255,.07)}
.chrow>i{flex:0 0 10px;height:10px;border-radius:50%;box-shadow:0 0 0 2px rgba(0,0,0,.35)}
.chrow>div{flex:1;min-width:0}.chrow b{display:block;font-weight:600;font-size:14px;line-height:1.3}.chrow small{opacity:.65;font-size:11px}
.chrow .btn{padding:4px 12px;font-size:13px}`; document.head.appendChild(st); })();
// the E key opens it (it can be changed in Options → Controls)
(() => { if (typeof KB_DEF !== 'undefined' && !KB_DEF.some(([a]) => a === 'log')) { KB_DEF.push(['log', 'Formicary Log', 'e']); KB.def.log = 'e'; } })();
addEventListener('keydown', e => { if ((e.key || '').toLowerCase() !== 'e' || e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || '')) return; if (!S || S.demo || (typeof inGame === 'function' && !inGame())) return; e.preventDefault(); colonyLog(); });
// the bottom bar button says Log
(() => { const b = document.getElementById('bAlerts'); if (b) { b.setAttribute('aria-label', 'Formicary Log'); for (const n of b.childNodes) if (n.nodeType === 3 && /Alerts/.test(n.textContent)) n.textContent = n.textContent.replace('Alerts', 'Log'); } })();
