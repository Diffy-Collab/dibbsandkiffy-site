// ---------- play with friends: the menu, game codes, and Pass the colony ----------
const PO_MSG = ['Your turn!', 'I dug some new tunnels.', 'The food is running low.', 'Watch out for raiders.', 'The queen is doing great.', 'Rain is coming.', 'I left you a surprise.', 'Please protect the brood.', 'Let\'s grow the army.', 'Nice work last turn!'];
const PO_SLOTS = ['p0', 'p1', 'p2', 'p3'], PO_AWAY = 1728e5;   // a turn can be skipped after 2 days
let poGo = null, poShown = 0, poBusy = false, poNew = { days: 4, from: 'new' }, poMsgI = 0;
const poCodeOk = c => /^[A-HJ-NP-Z2-9]{6}$/.test(c), poSlotOf = (g, uid) => PO_SLOTS.findIndex(p => g[p] && g[p].u === uid);
const poWho = (g, i) => { const p = g['p' + i]; return p ? olName(p.a, p.b) : 'Nobody'; }, poCol = g => olName(g.na, g.nb).replace(/ \S+$/, m => m + ' colony');
function poNext(g, i) { for (let k = 1; k <= 4; k++) { const j = (i + k) % 4; if (g['p' + j]) return j; } return i; }
function poGames() { const m = olMe(); return Array.isArray(m.games) ? m.games : []; }
function poSetGames(l) { const m = olMe(); m.games = l; olSave(m); }

// ---------- keeping friends' games away from solo saves, other tabs and full phones ----------
const UF_TAB = Math.random().toString(36).slice(2), LIVE = c => 'uf_live-' + c;
function ufClaim(c) { try { localStorage.setItem(LIVE(c), UF_TAB); } catch (e) { } }
function ufMine(c) { try { const v = localStorage.getItem(LIVE(c)); return !v || v === UF_TAB; } catch (e) { return true; } }
function ufWipe(c) { try { for (const k of ['pass-', 'near-', 'share-']) localStorage.removeItem(LKEY(k + c)); localStorage.removeItem(LIVE(c)); } catch (e) { } }
let ufFullT = 0; function ufFull() { if (Date.now() - ufFullT < 120000) return; ufFullT = Date.now(); toast('This device is out of space, so your nest isn\'t being saved. Delete an old save to make room.', 'bad'); }
function ufStop() { startDemoSafe(); document.getElementById('hud').classList.add('hidden'); } // the friends' nest must never be left running, or it would land in the solo autosave
function ufElsewhere() { ufStop(); poOops('This nest is open in another tab, so it was closed here.'); }
addEventListener('storage', e => { if (!S || S.demo || !e.key) return; const c = S.near || S.share || (S.pass && S.pass.code); if (c && e.key === LIVE(c) && !ufMine(c)) ufElsewhere(); });

// ---------- making a save safe to share: no typed words, nothing that could run as code ----------
function poClean(d, title) {
  const own = new Set([...NAMES, ...QNAMES]), okName = n => typeof n === 'string' && (own.has(n) || own.has(n.replace(/ [IVX]$/, '')) || n === 'The queen');
  const typed = new Set(); const add = n => { if (typeof n === 'string' && n.trim() && !okName(n) && n !== title) typed.add(n.trim()); };
  if (d.colony) { add(d.colony.name); d.colony.name = title; } if (d.cfg) { add(d.cfg.name); add(d.cfg.queenName); d.cfg.name = title; delete d.cfg.queenName; }
  for (const a of d.ants || []) if (a.name && !okName(a.name)) { add(a.name); delete a.name; }
  for (const e of d.memorial || []) if (e.name && !okName(e.name)) { add(e.name); e.name = 'A friend'; }
  d.log = []; if (d.chron) d.chron = []; if (d.x50 && d.x50.chron) d.x50.chron = []; for (const a of d.ants || []) if (typeof a.goal === 'string' && / with /.test(a.goal)) a.goal = '';
  const words = [...typed].sort((p, q) => q.length - p.length).map(w => new RegExp('(^|[^A-Za-z0-9])' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![A-Za-z0-9])', 'g'));
  const fix = s => { if (s.length < 5000) for (const w of words) s = s.replace(w, '$1our colony'); return s.replace(/[<>"`&]/g, '').replace(/'/g, '\u2019'); };
  const walk = o => { if (typeof o === 'string') return fix(o); if (Array.isArray(o)) return o.map(walk); if (o && typeof o === 'object') { const r = {}; for (const k in o) { if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue; r[fix(k)] = k === 'by' && typeof o[k] === 'string' && !okName(o[k]) ? 'A friend' : walk(o[k]); } return r; } return o; };
  return walk(d);
}
async function poUnpack(z) { // stops a broken or huge file from locking up the game
  if (!z || typeof z.d !== 'string' || z.d.length > 6e5) throw new Error('bad save'); if (z.enc === 'json') return JSON.parse(z.d);
  const rd = new Blob([unb64(z.d)]).stream().pipeThrough(new DecompressionStream('gzip')).getReader(), out = []; let n = 0;
  for (; ;) { const { done, value } = await rd.read(); if (done) break; n += value.length; if (n > 12e6) { rd.cancel(); throw new Error('bad save'); } out.push(value); }
  return JSON.parse(await new Blob(out).text());
}

// ---------- the Play with friends screen ----------
function olAsk(next) { const m = olMe(); if (m.ok && m.a != null) return true; poGo = next; if (!m.ok) olGate(); else olNameScreen(); return false; }
function friendsScreen() {
  const m = olMe(), n = ++poShown, l = poGames();
  modal(`<div class="card olcard pocard"><button class="close" onclick="titleScreen()" aria-label="Back">×</button><div class="sub">Multiplayer</div><h2>Play with friends</h2>
    ${m.ok ? `<div id="poList">${l.length ? '<p class="oldim">Loading…</p>' : ''}</div>` : ''}
    <button class="chal" onclick="olAsk(poNewScreen)&&poNewScreen()"><img src="${gIcon('crown')}" alt=""><div><b>Pass the colony</b><br>2 to 4 friends take turns running one nest.</div></button>
    <button class="chal" onclick="olAsk(shNewScreen)&&shNewScreen()"><img src="${gIcon('share')}" alt=""><div><b>Shared colony</b><br>2 friends run one nest together, at the same time.</div></button>
    <button class="chal" onclick="olAsk(nbNewScreen)&&nbNewScreen()"><img src="${gIcon('friends')}" alt=""><div><b>Neighbors</b><br>2 to 4 nests on one map, all at once. Be friends or go to war.</div></button>
    <button class="chal" onclick="olAsk(mtNewScreen)&&mtNewScreen()"><img src="${gIcon('fight')}" alt=""><div><b>Match</b><br>Race a friend through one year. Same map, same dangers.</div></button>
    <button class="chal" onclick="olAsk(poJoinScreen)&&poJoinScreen()"><img src="${gIcon('play')}" alt=""><div><b>Join a game</b><br>Type the code your friend gave you.</div></button>
    <button class="chal" onclick="weeklyScreen('friends')"><img src="${gIcon('medal')}" alt=""><div><b>Weekly challenge</b><br>Same world for everyone. Best score wins.</div></button></div>`, { pause: false });
  if (m.ok && l.length) poRefresh(n);
}
async function poRefresh(n) {
  let rows = null; try { rows = await poFetchAll(); } catch (e) { }
  const box = document.getElementById('poList'); if (n !== poShown || !box) return;
  let h; if (!rows) h = '<p class="oldim">Can\'t reach your games right now.</p>';
  else h = rows.map(({ c, g }) => { const uid = olMe().uid; if (!g || poSlotOf(g, uid) < 0) return `<div class="olrow"><span class="oln">Game ${c} has ended</span><button class="btn ghost mini" onclick="poForget('${c}')">Remove</button></div>`; const mine = poMine(g); if (g.k === 'share') return `<div class="olrow"><span class="oln"><b style="margin:0">${poCol(g)}</b><br><small>Shared colony${g.p0 && g.p1 ? ' with ' + poWho(g, g.p0.u === uid ? 1 : 0) : ''}</small></span><button class="btn sun mini" onclick="poOpen('${c}')">Open</button></div>`; if (g.k === 'near') return `<div class="olrow"><span class="oln"><b style="margin:0">${poCol(g).replace('colony', 'valley')}</b><br><small>${g.days ? (g.days === 1 ? 'Quick match' : 'Long match') : 'Neighbors'}, ${PO_SLOTS.filter(p => g[p]).length} ${PO_SLOTS.filter(p => g[p]).length === 1 ? 'nest' : 'nests'}</small></span><button class="btn sun mini" onclick="poOpen('${c}')">Open</button></div>`;
    return `<div class="olrow${mine ? ' me' : ''}"><span class="oln"><b style="margin:0">${poCol(g)}</b><br><small>${mine ? 'Your turn' : 'Waiting for ' + poWho(g, g.s.turn)}</small></span><button class="btn ${mine ? 'sun' : 'ghost'} mini" onclick="poOpen('${c}')">${mine ? 'Play' : 'Open'}</button></div>`; }).join('');
  if (box._h !== h) { box._h = h; box.innerHTML = h; } // only redraw on a change, so a tap is never lost
  const again = () => { if (n !== poShown || !document.getElementById('poList')) return; if (document.hidden) setTimeout(again, 3000); else poRefresh(n); }; setTimeout(again, 15000);
}
async function poFetchAll() { return Promise.all(poGames().map(async c => ({ c, g: await olReq('GET', '/games/' + c) }))); }
const poMine = g => { const i = poSlotOf(g, olMe().uid); return i >= 0 && g.s && g.s.turn === i; };
function poForget(c) { poSetGames(poGames().filter(x => x !== c)); ufWipe(c); friendsScreen(); }
const poX = '<button class="close" onclick="friendsScreen()" aria-label="Back">×</button>';
function poOops(msg) { modal(`<div class="card olcard">${poX}<h2>That didn't work</h2><p>${msg}</p><div class="row2"><button class="btn sun" onclick="friendsScreen()">OK</button></div></div>`, { pause: false }); }
const PO_OFF = 'Can\'t reach the server right now. Try again soon.';

// ---------- starting and joining ----------
function poNewScreen() {
  const opt = (k, v, t, d) => `<button class="opt ${poNew[k] === v ? 'on' : ''}" onclick="poNew.${k}=${typeof v === 'string' ? `'${v}'` : v};poNewScreen()"><b>${t}</b>${d || ''}</button>`;
  const slots = SLOT_IDS.map(id => [id, readLocal(id)]).filter(x => x[1] && x[1].z);
  if (poNew.from !== 'new' && !slots.some(x => x[0] === poNew.from)) poNew.from = 'new';
  modal(`<div class="card olcard" style="max-width:640px">${poX}<div class="sub">Play with friends</div><h2>Pass the colony</h2><p>You play first, then pass it on.</p>
    <h3>Colony</h3><div class="opts">${opt('from', 'new', 'New colony', 'Queen, 8 workers, a starter nest')}${slots.map(([id, r]) => opt('from', id, esc(r.meta.colony || 'Colony'), `A copy of your ${id === 'auto' ? 'autosave' : 'save in ' + SLOT_LABEL[id].toLowerCase()}`)).join('')}</div>
    <h3>Turn length</h3><div class="opts">${opt('days', 2, '2 days', 'About 8 minutes')}${opt('days', 4, '4 days', 'About 16 minutes')}${opt('days', 8, '8 days', 'About 32 minutes')}${opt('days', 0, 'No limit', 'Pass whenever you like')}</div>
    <p class="oldim">Your friends will see this nest. Names you typed are swapped for made-up ones in the shared copy.</p>
    <div class="row2"><button class="btn sun" onclick="poCreate(this)">Start</button></div></div>`, { pause: false });
}
async function poCreate(btn) {
  if (poBusy) return; if (poGames().length >= 10) return poOops('You can be in up to 10 games. Leave one first.'); poBusy = true; if (btn) btn.textContent = 'Starting…';
  try {
    const m = await olProfile(), t = await olAuth(), na = Math.floor(Math.random() * OL_A.length), nb = Math.floor(Math.random() * OL_B.length); let code = null, g = null;
    for (let i = 0; i < 6 && !code; i++) { const c = Array.from({ length: 6 }, () => OL_CH[Math.floor(Math.random() * OL_CH.length)]).join(''); g = { k: 'pass', days: poNew.days, na, nb, p0: { u: t.uid, a: m.a, b: m.b }, s: { turn: 0, no: 0, msg: 0, t: { '.sv': 'timestamp' } } }; try { await olReq('PUT', '/games/' + c, g); code = c; } catch (e) { if (!e.status) throw e; } }
    if (!code) throw new Error('code'); poSetGames([...poGames(), code]);
    let d = null; if (poNew.from !== 'new') { const r = readLocal(poNew.from); if (r) d = poClean(JSON.parse(await unpackText(r.z)), poCol(g)); }
    stopDemo(); if (d) restore(d); else startGame({ name: poCol(g), species: 'garden', tint: 'natural', diff: 'normal', seed: Math.floor(Math.random() * 99999), start: 'colony', mode: 'sandbox', guided: false, traits: ['fertile'] }, { quiet: true });
    poBegin(code, g); enterGame(); await poKeep(); poInvite(code);
  } catch (e) { poOops(PO_OFF); } finally { poBusy = false; }
}
function poInvite(code) { modal(`<div class="card olcard"><div class="sub">${poCol(S.pass.g)}</div><h2>Invite your friends</h2><p>They tap Play with friends, then Join a game, and type this code.</p><div class="olcode">${code}</div><p class="oldim">You can find the code again under Play with friends.</p><div class="row2"><button class="btn sun" onclick="closeModal()">Play my turn</button></div></div>`); }
function poJoinScreen(msg) { modal(`<div class="card olcard">${poX}<div class="sub">Play with friends</div><h2>Join a game</h2><p>Game code</p><div class="olin"><input id="poCode" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Game code" style="text-transform:uppercase"><button class="btn leaf" onclick="poJoin()">Join</button></div>${msg ? `<p class="olbad">${msg}</p>` : ''}</div>`, { pause: false }); }
async function poJoin() {
  const c = (document.getElementById('poCode').value || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (!poCodeOk(c)) return poJoinScreen('Codes are 6 letters and numbers.'); if (poBusy) return; poBusy = true; const jb = document.querySelector('.olin .btn'); document.getElementById('poCode').disabled = true; if (jb) { jb.disabled = true; jb.textContent = 'Joining…'; }
  try {
    const m = await olProfile(), t = await olAuth(); let g = await olReq('GET', '/games/' + c); if (!g || !g.s) return poJoinScreen('No game has that code.');
    if (poSlotOf(g, t.uid) < 0) {
      if (poGames().length >= 10) return poOops('You can be in up to 10 games. Leave one first.'); let ok = false;
      for (const p of g.k === 'share' ? ['p0', 'p1'] : PO_SLOTS) if (!g[p] && !ok) try { await olReq('PUT', '/games/' + c + '/' + p, { u: t.uid, a: m.a, b: m.b }); ok = true; } catch (e) { if (!e.status) throw e; }
      if (!ok) return poJoinScreen('That game is full.');
    }
    if (!poGames().includes(c)) poSetGames([...poGames(), c]); poBusy = false; await poOpen(c, true);
  } catch (e) { poJoinScreen(PO_OFF); } finally { poBusy = false; }
}

// ---------- a game between turns ----------
async function poOpen(c, joined) {
  if (!poCodeOk(c)) return; const n0 = ++poShown; let g; try { g = await olReq('GET', '/games/' + c); } catch (e) { return poOops(PO_OFF); } if (!g || !g.s) return friendsScreen(); if (g.k === 'share') return poSlotOf(g, olMe().uid) < 0 ? friendsScreen() : shOpen(c, g, joined); if (g.k === 'near') return poSlotOf(g, olMe().uid) < 0 ? friendsScreen() : nbOpen(c, g, joined);
  const me = poSlotOf(g, olMe().uid); if (me < 0) return friendsScreen(); const mine = g.s.turn === me, n = PO_SLOTS.filter(p => g[p]).length, r = g.s.r, away = !mine && Date.now() - g.s.t > PO_AWAY;
  modal(`<div class="card olcard">${poX}<div class="sub">Pass the colony · ${g.days ? g.days + '-day turns' : 'no turn limit'}</div><h2>${poCol(g)}</h2>${joined ? '<p class="olgood">You\'re in!</p>' : ''}
    ${g.s.no && r ? `<div class="ponote"><b>${PO_MSG[g.s.msg] || PO_MSG[0]}</b><small>${poWho(g, r.by)}, last turn</small><div class="poch">${[['ants born', r.b], ['mouthfuls dug', r.d], ['food stored', r.f], ['ants lost', r.l], ['ants now', r.n]].map(x => `<span><b>${+x[1] || 0}</b>${x[0]}</span>`).join('')}</div></div>` : ''}
    ${PO_SLOTS.map((p, i) => g[p] ? `<div class="olrow${i === me ? ' me' : ''}"><span class="oln">${poWho(g, i)}${i === me ? ' <i>you</i>' : ''}</span><b>${g.s.turn === i ? 'Playing now' : ''}</b></div>` : '').join('')}
    ${n < 4 ? `<p>${n < 2 ? 'Invite a friend with this code' : 'Room for more. Game code'}</p><div class="olcode">${c}</div>` : ''}
    <div class="row2">${mine ? `<button class="btn sun" onclick="poPlay('${c}',this)">Play my turn</button>` : away ? `<button class="btn sun" onclick="poSkip('${c}')">Skip ${poWho(g, g.s.turn)}'s turn</button>` : ''}<button class="btn ghost" onclick="poLeaveAsk('${c}')">Leave game</button></div>${away ? '<p class="oldim">They haven\'t played for 2 days. Anything they did this turn will be lost.</p>' : ''}</div>`, { pause: false });
  if (!mine) { const card = document.querySelector('#modal .card'), look = async () => { if (n0 !== poShown || !card.isConnected) return; if (!document.hidden) try { const q = await olReq('GET', '/games/' + c); if (n0 !== poShown || !card.isConnected) return; if (!q || q.s.no !== g.s.no || PO_SLOTS.some(p => !!q[p] !== !!g[p])) return poOpen(c); } catch (e) { } setTimeout(look, 15000); }; setTimeout(look, 15000); }
}
async function poSkip(c) { try { const g = await olReq('GET', '/games/' + c); await olReq('PUT', '/games/' + c + '/s', { ...g.s, turn: poNext(g, g.s.turn), no: g.s.no + 1, t: { '.sv': 'timestamp' } }); } catch (e) { if (!e.status) return poOops(PO_OFF); } poOpen(c); }
function poLeaveAsk(c) { modal(`<div class="card olcard">${poX}<h2>Leave this game?</h2><p>Your friends keep playing without you. If you're the last one, the game is deleted.</p><div class="row2"><button class="btn sun" onclick="poOpen('${c}')">Stay</button><button class="btn ghost" onclick="poLeave('${c}')">Leave</button></div></div>`, { pause: false }); }
async function poQuit(c) {
  const g = await olReq('GET', '/games/' + c), t = await olAuth(); if (g) { const i = poSlotOf(g, t.uid); if (i >= 0) {
    if (g.k === 'near') { const l = await olReq('GET', '/near/' + c + '/l') || {}; for (const k in l.rel || {}) if (k.includes(i)) await olReq('DELETE', '/near/' + c + '/l/rel/' + k); for (const id in (l.in || {})['p' + i] || {}) await olReq('DELETE', '/near/' + c + '/l/in/p' + i + '/' + id); await olReq('DELETE', '/near/' + c + '/l/st/p' + i); await olReq('DELETE', '/near/' + c + '/pic/p' + i); }
    if (PO_SLOTS.filter(p => g[p]).length === 1) { if (g.k === 'near') await olReq('DELETE', '/near/' + c); if (g.k === 'share') { await olReq('DELETE', '/lsave/' + c); await olReq('DELETE', '/live/' + c); } if (g.s.turn !== i) await olReq('PUT', '/games/' + c + '/s', { ...g.s, turn: i, no: g.s.no + 1, t: { '.sv': 'timestamp' } }); await olReq('DELETE', '/gsaves/' + c); await olReq('DELETE', '/games/' + c); }
    else { if (g.s.turn === i) await olReq('PUT', '/games/' + c + '/s', { ...g.s, turn: poNext(g, i), no: g.s.no + 1, t: { '.sv': 'timestamp' } }); await olReq('DELETE', '/games/' + c + '/p' + i); } } }
  poSetGames(poGames().filter(x => x !== c)); ufWipe(c);
}
async function poLeave(c) { try { await poQuit(c); friendsScreen(); } catch (e) { poOops(PO_OFF); } }

// ---------- taking a turn ----------
const poStats = () => ({ b: S.stats.born, d: S.stats.dug, f: S.stats.stored, l: S.stats.deaths });
function poBegin(code, g, rec) { S.pass = { code, g, no: g.s.no, until: rec ? rec.until : g.days ? S.t + g.days * DAY : 0, base: rec ? rec.base : poStats() }; S.colony.name = S.cfg.name = poCol(g); ufClaim(code); poChip(); }
let poKeepN = 0, poKeepT = 0;
async function poKeep() {   // the turn in progress is kept on this device
  if (!S || !S.pass) return; if (!ufMine(S.pass.code)) return ufElsewhere(); const p = S.pass, d = serialize(), n = ++poKeepN; if (!d) return; poKeepT = Date.now(); const st = S, z = await packText(JSON.stringify(d)); if (n !== poKeepN || st.pass !== p) return;
  try { localStorage.setItem(LKEY('pass-' + p.code), JSON.stringify({ meta: { name: p.code, colony: S.colony.name, savedAt: Date.now() }, z, no: p.no, until: p.until, base: p.base })); } catch (e) { ufFull(); }
}
async function poPlay(c, btn, fresh) {
  if (poBusy) return; poBusy = true; if (btn) btn.textContent = 'Loading…';
  try {
    const g = await olReq('GET', '/games/' + c); if (!g || !poMine(g)) { poBusy = false; return poOpen(c); }
    const l = readLocal('pass-' + c), use = !fresh && l && l.no === g.s.no; let d;
    if (use) d = await poUnpack(l.z); else { const z = await olReq('GET', '/gsaves/' + c); if (z) d = poClean(await poUnpack(z), poCol(g)); else if (l) d = await poUnpack(l.z); }
    if (!d || !d.ants || !d.cfg) { stopDemo(); startGame({ name: poCol(g), species: 'garden', tint: 'natural', diff: 'normal', seed: Math.floor(Math.random() * 99999), start: 'colony', mode: 'sandbox', guided: false, traits: ['fertile'] }, { quiet: true }); } else { stopDemo(); restore(d); }
    poBegin(c, g, use ? l : null); enterGame(); poKeep();
  } catch (e) { poOops(e && e.message === 'bad save' ? 'The shared colony couldn\'t be opened.' : PO_OFF); } finally { poBusy = false; }
}
function poPassScreen(err) {
  if (!S || !S.pass || S.over) return; const p = S.pass, done = p.until && S.t >= p.until;
  modal(`<div class="card olcard">${done ? '' : '<button class="close" onclick="closeModal()" aria-label="Close">×</button>'}<div class="sub">${poCol(p.g)}</div><h2>${done ? 'Your turn is over' : 'Pass the colony?'}</h2><p>Leave a note for the next player.</p>
    <div class="pomsg">${PO_MSG.map((t, i) => `<button class="${i === poMsgI ? 'on' : ''}" onclick="poMsgI=${i};poPassScreen()">${t}</button>`).join('')}</div>${err ? `<p class="olbad">${err}</p>` : ''}
    <div class="row2"><button class="btn sun" onclick="poSend(this)">Pass it on</button><button class="btn ghost" onclick="saveGame();titleScreen()">Main menu</button></div></div>`);
}
async function poSend(btn) {
  if (poBusy || !S || !S.pass) return; poBusy = true; if (btn) btn.textContent = 'Sending…'; const p = S.pass, st = S;
  try {
    const g = await olReq('GET', '/games/' + p.code); if (g && p.sent && g.s.no > p.no && (g.s.no > p.no + 1 || (g.s.r && g.s.r.by === poSlotOf(g, olMe().uid)))) return poSent(p); // it went through, only the answer got lost
    if (!g || !poMine(g) || g.s.no !== p.no) { poBusy = false; ufWipe(p.code); ufStop(); return poOops('This turn was skipped or the game has ended, so it can\'t be passed on.'); }
    const me = g.s.turn, nx = poNext(g, me); if (nx === me) { poBusy = false; return poPassScreen(`Nobody else has joined yet. Share this code: <b>${p.code}</b>`); }
    const raw = serialize(); if (!raw) throw new Error('save'); const z = await packText(JSON.stringify(poClean(JSON.parse(JSON.stringify(raw)), poCol(g)))), now = poStats(); if (z.d.length > 6e5) { poBusy = false; return poPassScreen('This colony has grown too big to pass on. Use Save game to keep a copy of your own.'); } const n = k => Math.max(0, Math.min(99999, Math.round((now[k] || 0) - (p.base[k] || 0))));
    await poKeep(); await olReq('PUT', '/gsaves/' + p.code, { enc: z.enc, d: z.d, no: p.no + 1 });
    p.sent = 1; await olReq('PUT', '/games/' + p.code + '/s', { turn: nx, no: p.no + 1, msg: poMsgI, t: { '.sv': 'timestamp' }, r: { by: me, b: n('b'), d: n('d'), f: n('f'), l: n('l'), n: Math.min(9999, st.ants.length) } });
    poSent(p);
  } catch (e) { poBusy = false; poPassScreen(e.status ? 'Something just changed. Try passing it on again.' : 'Can\'t reach the server right now. Your turn is saved on this device.'); } finally { poBusy = false; }
}
function poSent(p) { ufWipe(p.code); poMsgI = 0; poBusy = false; ufStop(); poOpen(p.code); }
function startDemoSafe() { S.demo = false; startDemo(); poChip(); }
function poChip() {
  let e = document.getElementById('poChip'); const on = S && S.pass && !S.demo && !S.over; if (!on) { if (e) e.remove(); return; }
  if (!e) { e = document.createElement('button'); e.id = 'poChip'; e.onclick = () => poPassScreen(); document.getElementById('hud').appendChild(e); }
  const p = S.pass, left = p.until ? Math.max(0, (p.until - S.t) / DAY) : 0, t = p.until ? `Your turn: ${left < 1 ? Math.max(1, Math.ceil(left * 24)) + ' h' : left.toFixed(1) + ' days'} left` : 'Your turn'; const h = `<span>${t}</span><b>Pass</b>`; if (e._h !== h) { e.innerHTML = h; e._h = h; }
}

// ---------- joining it to the game ----------
let poIcon = null;
(() => {
  const gi = window.gIcon; window.gIcon = function (k) { if (k !== 'friends') return gi.apply(this, arguments); if (poIcon) return poIcon;
    const c = document.createElement('canvas'); c.width = c.height = 72; const g = c.getContext('2d'); g.lineCap = g.lineJoin = 'round';
    const ant = (x, d, body, hi) => { g.save(); g.translate(x, 0); g.scale(d, 1); g.strokeStyle = '#24110a'; g.lineWidth = 3; for (const [a, b, e] of [[-3, -12, 60], [2, 0, 63], [7, 12, 60]]) { g.beginPath(); g.moveTo(a, 46); g.quadraticCurveTo(b, 46, b + 1, e); g.stroke(); }
      g.beginPath(); g.moveTo(16, 28); g.quadraticCurveTo(18, 15, 25, 15); g.moveTo(12, 27); g.quadraticCurveTo(10, 14, 16, 10); g.stroke();
      for (const [ex, ey, rx, ry] of [[-13, 44, 11, 9], [1, 44, 6, 5.5], [13, 35, 9.5, 9]]) { const q = g.createRadialGradient(ex - 2, ey - 4, 1, ex, ey, rx); q.addColorStop(0, hi); q.addColorStop(1, body); g.fillStyle = q; g.lineWidth = 2.5; g.beginPath(); g.ellipse(ex, ey, rx, ry, 0, 0, 7); g.fill(); g.stroke(); }
      g.fillStyle = '#fff'; g.beginPath(); g.arc(15.5, 33.5, 3.4, 0, 7); g.fill(); g.fillStyle = '#1c0d06'; g.beginPath(); g.arc(16.6, 33.8, 1.8, 0, 7); g.fill(); g.restore(); };
    g.scale(.92, .92); g.translate(3, 4); ant(19, .72, '#8a3a1c', '#e08a52'); ant(56, -.72, '#4a2a5e', '#a37cc0'); g.fillStyle = '#ff5f6d'; g.strokeStyle = '#5a0f1c'; g.lineWidth = 2; g.beginPath(); g.moveTo(37.5, 21); g.bezierCurveTo(27, 13, 31, 3, 37.5, 9); g.bezierCurveTo(44, 3, 48, 13, 37.5, 21); g.fill(); g.stroke(); return (poIcon = c.toDataURL()); };
  const sg = window.saveGame; window.saveGame = function () { if (S && S.pass) { poKeep(); return; } return sg.apply(this, arguments); };
  const ts = window.titleScreen; window.titleScreen = function () {
    const r = ts.apply(this, arguments), big = document.querySelector('#title .big'); poChip(); if (!big) return r;
    const b = document.createElement('button'); b.id = 'friendBtn'; b.innerHTML = `<img class="pic" src="${gIcon('friends')}" alt=""><span class="pt">Play with friends<small>Share a nest, be neighbors, compete</small></span>`; b.onclick = () => friendsScreen();
    const ch = [...big.querySelectorAll('button')].find(x => (x.getAttribute('onclick') || '').includes('challengeScreen')); if (ch) big.insertBefore(b, ch); else big.appendChild(b);
    if (olMe().ok && poGames().length) poFetchAll().then(l => { const k = l.filter(x => x.g && x.g.s && x.g.k === 'pass' && poMine(x.g)).length, s = document.querySelector('#friendBtn small'); if (k && s) { s.textContent = k === 1 ? 'It\'s your turn!' : 'Your turn in ' + k + ' games'; document.getElementById('friendBtn').classList.add('poturn'); } }).catch(() => { });
    return r; };
  const eg = window.endGame; window.endGame = function () {
    const p = S.pass, was = S.over, r = eg.apply(this, arguments); if (!p || was) return r; const row = document.querySelector('#modal .card .row2'); poChip(); try { localStorage.removeItem(LKEY('pass-' + p.code)); } catch (e) { }
    if (row) row.innerHTML = `<button class="btn sun" onclick="poPlay('${p.code}',this,true)">Play this turn again</button><button class="btn ghost" onclick="titleScreen()">Main menu</button>`; return r; };
  const pk = window.olPick; window.olPick = function () { const g = poGo; if (!g) return pk.apply(this, arguments); poGo = null; const m = olMe(); m.a = arguments[0]; m.b = arguments[1]; olSave(m); g(); };
  const lv = window.olLeave; window.olLeave = async function () { try { for (const c of poGames()) await poQuit(c); } catch (e) { return olLeaveScreen('Can\'t reach the server, so this isn\'t finished. Try again soon.'); } return lv.apply(this, arguments); };
  X50.ticks.push(() => { if (!S.pass) return; poChip(); if (Date.now() - poKeepT > 30000 && !S.over) poKeep(); if (S.pass.until && S.t >= S.pass.until && !S.over && document.getElementById('modal').classList.contains('hidden')) poPassScreen(); });
  const st = document.createElement('style'); st.textContent = `.pocard .chal img{width:40px;height:40px;flex:none}.ponote{background:rgba(0,0,0,.22);border-radius:14px;padding:10px 12px;margin:8px 0;font-size:17px}.ponote small{display:block;font-size:13px;opacity:.8}.poch{display:flex;flex-wrap:wrap;gap:4px 14px;margin-top:8px;font-size:13px}.poch b{font-size:16px;margin-right:4px}
.pomsg{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:6px}.pomsg button{min-height:44px;border-radius:12px;padding:4px 12px;text-align:left;background:var(--tile);color:var(--txt);font-size:15px}.pomsg button.on{box-shadow:inset 0 0 0 2px #ffb547;background:rgba(255,181,71,.2)}
#poChip{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(var(--dockH,84px) + 18px);z-index:6;display:flex;align-items:center;gap:10px;min-height:40px;padding:4px 5px 4px 14px;border-radius:999px;background:rgba(28,18,10,.88);color:#ffe9c4;font:600 14px Nunito,sans-serif;box-shadow:0 3px 10px rgba(0,0,0,.4),inset 0 0 0 1px rgba(232,186,110,.5);white-space:nowrap;pointer-events:auto}#poChip b{background:linear-gradient(180deg,#ffc978,#f59e0b);color:#2a1406;border-radius:999px;padding:6px 14px}.ph #poChip{bottom:auto;top:58px;min-height:36px;font-size:13px}#friendBtn.poturn{box-shadow:0 0 0 2px #ffb547,0 0 16px rgba(255,181,71,.5)}`; document.head.appendChild(st);
})();
