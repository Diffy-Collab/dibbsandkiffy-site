// ---------- online: the weekly challenge, made-up names, friend codes and leaderboards ----------
// Talks to the Firebase project with plain web requests. Nothing is sent until a grown-up says yes.
const OLNET = window.UF_NET || { key: 'AIzaSyCmlSL9RfY5uFg29ivtNjI_VbPZ5p4W9zw', db: 'https://underfoot-9b57f-default-rtdb.firebaseio.com', id: 'https://identitytoolkit.googleapis.com/v1/accounts', tok: 'https://securetoken.googleapis.com/v1/token' };
const OL_A = ['Amber', 'Autumn', 'Brave', 'Breezy', 'Bright', 'Busy', 'Calm', 'Cheerful', 'Clever', 'Cloudy', 'Copper', 'Cozy', 'Curious', 'Daring', 'Dashing', 'Dewy', 'Eager', 'Fern', 'Gentle', 'Golden', 'Happy', 'Hidden', 'Honey', 'Humble', 'Jolly', 'Kind', 'Lively', 'Lucky', 'Maple', 'Meadow', 'Merry', 'Misty', 'Mossy', 'Nimble', 'Patient', 'Pebble', 'Plucky', 'Quick', 'Quiet', 'Rainy', 'Sandy', 'Silver', 'Speedy', 'Spring', 'Sunny', 'Swift', 'Tiny', 'Windy'];
const OL_B = ['Acorn', 'Badger', 'Beetle', 'Bluebird', 'Bramble', 'Bumblebee', 'Butterfly', 'Caterpillar', 'Chipmunk', 'Clover', 'Cricket', 'Daisy', 'Dandelion', 'Dragonfly', 'Explorer', 'Finch', 'Firefly', 'Forager', 'Fox', 'Frog', 'Gardener', 'Grasshopper', 'Hedgehog', 'Honeybee', 'Ladybug', 'Lantern', 'Leafcutter', 'Lizard', 'Marigold', 'Mushroom', 'Otter', 'Owl', 'Pinecone', 'Puddle', 'Rabbit', 'Raindrop', 'Robin', 'Scout', 'Snail', 'Sparrow', 'Squirrel', 'Sunflower', 'Toadstool', 'Tortoise', 'Trailblazer', 'Tunneler', 'Turtle', 'Wanderer'];
const OL_CH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', OL_KEY = 'uf_online';
const olName = (a, b) => (OL_A[a] || 'Quiet') + ' ' + (OL_B[b] || 'Ant');
const olWeek = (t = Date.now()) => Math.floor((t / 864e5 + 3) / 7);   // weeks turn over on Monday, midnight UTC
function olMe() { let m = {}; if (olMe.full) m = JSON.parse(JSON.stringify(olMe.mem)); else try { m = JSON.parse(localStorage.getItem(OL_KEY) || '{}') || {}; } catch (e) { m = olMe.mem || {}; } if (!Array.isArray(m.fr)) m.fr = []; if (!m.best) m.best = {}; if (!m.sent) m.sent = {}; return m; }
function olSave(m) { olMe.mem = m; try { localStorage.setItem(OL_KEY, JSON.stringify(m)); olMe.full = false; } catch (e) { olMe.full = true; } } // a full phone keeps it in memory

// ---------- the challenge of the week: same world and rules for everyone ----------
const OL_ORDER = ['dig', 'war', 'spiders', 'pond', 'famine', 'desert', 'flood'];
const OL_RACE = { dig: 1, spiders: 1, pond: 1, desert: 1 };
const OL_TWIST = [
  { t: '', d: '' },
  { t: 'small crew', d: 'You start with 4 fewer ants.', skip: ['flood'], cfg: c => { c.workers -= 4; } },
  { t: 'big crew', d: 'You start with 6 extra ants.', cfg: c => { c.workers += 6; } },
  { t: 'rain on the way', d: 'It starts to rain right away.', skip: ['flood'], setup() { startRain(DAY * 0.8, false); } },
  { t: 'extra spider', d: 'One more wolf spider is hunting nearby.', setup() { const x = S.home.x + 40; mkCreature('spider', x, surf(x) - 1, { found: true }); } },
];
function olWeekly(w) {
  const base = CHALLENGES.find(c => c.id === OL_ORDER[w % OL_ORDER.length]);
  let k = (Math.floor(w / OL_ORDER.length) * 3 + w * 2) % OL_TWIST.length; if ((OL_TWIST[k].skip || []).includes(base.id)) k = 0;
  const tw = OL_TWIST[k], cfg = { ...base.cfg }; if (tw.cfg) tw.cfg(cfg);
  return { ...base, id: 'weekly', base: base.id, week: w, seed: 50000 + (w * 7919) % 40000, title: base.title + (tw.t ? ': ' + tw.t : ''), desc: base.desc + (tw.d ? ' ' + tw.d : ''), cfg, setup() { if (base.setup) base.setup(); if (tw.setup) tw.setup(); } };
}
function olInstall(w) { const c = olWeekly(w || olWeek()), i = CHALLENGES.findIndex(x => x.id === 'weekly'); if (i >= 0) CHALLENGES[i] = c; else CHALLENGES.push(c); return c; }
function olPlay() { olInstall(); playChallenge('weekly'); }
// points: finishing, speed (races only), ants alive, creatures beaten. A loss still earns points for how far you got.
function olScore(win) {
  const c = S.chal, d = dayOf(S.t), n = workers().length, k = Math.min(S.stats.kills || 0, 60);
  if (!win) {
    const p = c.base === 'dig' ? S.stats.maxDepth / 45 : c.base === 'spiders' ? S.stats.stored / 100 : c.base === 'desert' ? S.stats.stored / 90 : c.base === 'pond' ? 1 - Math.min(1, Math.min(...S.ants.map(a => Math.abs(a.x - S.pondFar)), 999) / Math.max(1, Math.abs(S.pondFar - S.home.x))) : d / ({ famine: 4, flood: 2.5, war: 5 }[c.base] || c.limit);
    const got = Math.round(3000 * clamp(p || 0, 0, 1)); return { total: Math.max(1, got), rows: [['Progress', got]] };
  }
  const rows = [['Challenge complete', 5000]]; if (OL_RACE[c.base]) rows.push(['Speed', Math.round(6000 * clamp(1 - d / c.limit, 0, 1))]);
  rows.push([n + ' ants alive', Math.min(n, 100) * 50]); if (k) rows.push([k + (k === 1 ? ' creature' : ' creatures') + ' defeated', k * 40]);
  return { total: Math.min(20000, rows.reduce((s, r) => s + r[1], 0)), rows };
}

// ---------- talking to the server ----------
async function olFetch(u, o) { const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 12000); try { return await fetch(u, { ...o, signal: ctl.signal }); } finally { clearTimeout(t); } }
let olTok = null, olTokP = null;
async function olAuth() {
  if (olTok && olTok.until > Date.now()) return olTok;
  if (!olTokP) olTokP = (async () => {
    const m = olMe(); let j;
    if (m.rt) { const r = await olFetch(OLNET.tok + '?key=' + OLNET.key, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(m.rt) }); j = await r.json(); if (!r.ok) { if (/USER_NOT_FOUND|USER_DISABLED|TOKEN_EXPIRED|INVALID_REFRESH_TOKEN/.test(j && j.error && j.error.message)) { const x = olMe(); x.rt = x.uid = x.code = ''; x.reg = 0; olSave(x); olTokP = null; return olAuth(); } throw new Error('signin'); } olTok = { id: j.id_token, uid: j.user_id, until: Date.now() + 5e4 * 60 }; m.rt = j.refresh_token; }
    else { const r = await olFetch(OLNET.id + ':signUp?key=' + OLNET.key, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"returnSecureToken":true}' }); j = await r.json(); if (!r.ok) throw new Error('signin'); olTok = { id: j.idToken, uid: j.localId, until: Date.now() + 5e4 * 60 }; m.rt = j.refreshToken; }
    const m2 = olMe(); m2.rt = m.rt; m2.uid = olTok.uid; olSave(m2); return olTok;
  })().finally(() => { olTokP = null; });
  return olTokP;
}
async function olReq(method, path, body, q) { const t = await olAuth(); const r = await olFetch(OLNET.db + path + '.json?auth=' + encodeURIComponent(t.id) + (q || ''), { method, body: body === undefined ? undefined : JSON.stringify(body) }); if (!r.ok) { const e = new Error('refused'); e.status = r.status; throw e; } return r.json(); }
async function olProfile() {
  const m = olMe(), t = await olAuth(); if (m.reg && m.regN === m.a + '.' + m.b) return m;
  if (!m.code) for (let i = 0; i < 6 && !m.code; i++) { const c = Array.from({ length: 6 }, () => OL_CH[Math.floor(Math.random() * OL_CH.length)]).join(''); try { await olReq('PUT', '/codes/' + c, t.uid); m.code = c; const x = olMe(); x.code = c; olSave(x); } catch (e) { if (!e.status) throw e; } }
  if (!m.code) throw new Error('code');
  await olReq('PUT', '/players/' + t.uid, { a: m.a, b: m.b, c: m.code });
  const x = olMe(); x.reg = 1; x.regN = x.a + '.' + x.b; olSave(x); return x;
}
async function olPost() {
  let m = olMe(); if (!m.ok || m.a == null) return;
  const w = olWeek(), now = Date.now();
  for (const wk of [w, w - 1]) { const s = m.best[wk], tag = s + '.' + m.a + '.' + m.b; if (!s || m.sent[wk] === tag || (wk < w && now >= wk * 6048e5 + 432e6)) continue;
    await olProfile(); const t = await olAuth(); await olReq('PUT', '/weekly/w' + wk + '/scores/' + t.uid, { w: wk, s, a: m.a, b: m.b, t: { '.sv': 'timestamp' } }); m = olMe(); m.sent[wk] = tag; olSave(m); }
}
async function olWorld(w) { const v = await olReq('GET', '/weekly/w' + w + '/scores', undefined, '&orderBy=' + encodeURIComponent('"s"') + '&limitToLast=50'); return Object.entries(v || {}).map(([uid, x]) => ({ uid, ...x })).sort((p, q) => q.s - p.s || p.t - q.t); }
async function olFriends(w) { const m = olMe(), t = await olAuth(); const ids = [{ uid: t.uid, a: m.a, b: m.b }, ...m.fr];
  const got = await Promise.all(ids.map(async f => ({ ...f, s: 0, ...(await olReq('GET', '/weekly/w' + w + '/scores/' + f.uid) || {}) }))); return got.sort((p, q) => q.s - p.s); }

// ---------- screens ----------
const olBack = '<button class="close" onclick="challengeScreen()" aria-label="Back">×</button>';
function olLeft() { const ms = (olWeek() + 1) * 6048e5 - 2592e5 - Date.now(), d = Math.floor(ms / 864e5), h = Math.max(1, Math.floor(ms / 36e5)); return d >= 1 ? d + (d === 1 ? ' day' : ' days') + ' left' : h + (h === 1 ? ' hour' : ' hours') + ' left'; }
let olTab = 'world', olShown = 0;
function weeklyScreen(tab) {
  poGo = null;
  if (tab) olTab = tab; const c = olWeekly(olWeek()), m = olMe(), my = m.best[c.week], n = ++olShown;
  modal(`<div class="card olcard">${olBack}${hero(CHAL_PIC[(CHALLENGES.find(x => x.title === c.title) || {}).id] || 'n:weekly', `Weekly challenge · ${olLeft()}`, c.title)}<p>${c.desc}</p><p class="olgoal"><b>Goal:</b> ${c.goal} within ${c.limit} days.${my ? ` <b>Your best:</b> ${my.toLocaleString()}` : ''}</p>
    <div class="row2"><button class="btn sun" onclick="olPlay()">Play</button></div>
    <div class="oltabs"><button class="${olTab === 'world' ? 'on' : ''}" onclick="weeklyScreen('world')">Everyone</button><button class="${olTab === 'friends' ? 'on' : ''}" onclick="weeklyScreen('friends')">Friends</button></div>
    <div id="olList">${m.ok ? '<p class="oldim">Loading…</p>' : ''}</div>
    ${m.ok ? `<div class="row2 olfoot"><button class="btn ghost" onclick="olFriendScreen()">Add a friend</button><button class="btn ghost" onclick="olNameScreen()">${olName(m.a, m.b)}</button><button class="btn ghost" onclick="olLeaveScreen()">Leave</button></div>` : ''}</div>`, { pause: false });
  const box = document.getElementById('olList');
  if (!m.ok) { box.innerHTML = '<p>Join the leaderboard to see how other colonies did. You can play without joining.</p><button class="btn leaf" onclick="olGate()">Join the leaderboard</button>'; return; }
  if (m.a == null) return olNameScreen();
  const w = c.week, which = olTab;
  (async () => { let late = false; try { await olPost(); } catch (e) { late = true; }
    try { const l = which === 'world' ? await olWorld(w) : await olFriends(w); if (n !== olShown || !document.getElementById('olList')) return; box.innerHTML = olRows(l, which) + (late && olMe().best[w] ? '<p class="oldim">Your score hasn\'t been sent yet. It will try again next time.</p>' : ''); }
    catch (e) { if (n === olShown && document.getElementById('olList')) box.innerHTML = '<p class="oldim">Can\'t reach the leaderboard right now. Your score is saved here and will be sent later.</p>'; } })();
}
function olRows(l, which) {
  const m = olMe(), my = m.best[olWeek()], me = l.some(r => r.uid === m.uid);
  if (which === 'world' && !l.length) return '<p class="oldim">No scores yet this week. Be the first!</p>';
  const row = (r, i) => `<div class="olrow${r.uid === m.uid ? ' me' : ''}${i < 3 && r.s ? ' top' + (i + 1) : ''}"><span class="olr">${r.s ? i + 1 : '–'}</span><span class="oln">${olName(r.a, r.b)}${r.uid === m.uid ? ' <i>you</i>' : ''}</span><b>${r.s ? (+r.s).toLocaleString() : 'Not played'}</b></div>`;
  return `<div class="ollist">${l.map(row).join('')}</div>` + (which === 'world' && my && !me ? `<div class="olrow me"><span class="olr">–</span><span class="oln">${olName(m.a, m.b)} <i>you</i></span><b>${my.toLocaleString()}</b></div><p class="oldim">The top 50 are shown.</p>` : '') + (which === 'friends' && !m.fr.length ? '<p class="oldim">Add a friend with their code to see them here.</p>' : '');
}
let olSum = null;
function olGate(msg) {
  const a = 12 + Math.floor(Math.random() * 7), b = 6 + Math.floor(Math.random() * 4); olSum = a * b;
  modal(`<div class="card olcard">${olBack}${hero('n:grown', 'Online play', 'Ask a grown-up')}<h3>What it sends</h3><div class="ffacts"><div><i class="fdot"></i><span>A made-up name picked from a list, and a friend code</span></div><div><i class="fdot"></i><span>Weekly scores</span></div><div><i class="fdot"></i><span>Any colony you choose to share with friends</span></div></div><h3>Good to know</h3><div class="ffacts"><div><i class="fdot"></i><span>We don't ask for a real name, email, age or location</span></div><div><i class="fdot"></i><span>There is no chat</span></div><div><i class="fdot"></i><span>It's all stored by Google, which also sees the device's internet address</span></div><div><i class="fdot"></i><span>You can leave at any time, and that deletes your part</span></div></div>
    <p><b>Grown-ups: what is ${a} × ${b}?</b></p><div class="olin"><input id="olAns" inputmode="numeric" autocomplete="off" maxlength="4" aria-label="Answer"><button class="btn leaf" onclick="olGateOk()">I'm a grown-up, join</button></div>${msg ? `<p class="olbad">${msg}</p>` : ''}</div>`, { pause: false });
}
function olGateOk() { const v = parseInt(document.getElementById('olAns').value, 10); if (v !== olSum) return olGate('That isn\'t right. Here is a new one.'); const m = olMe(); m.ok = Date.now(); olSave(m); olNameScreen(); }
function olNameScreen() {
  const m = olMe(), p = []; while (p.length < 6) { const x = [Math.floor(Math.random() * OL_A.length), Math.floor(Math.random() * OL_B.length)]; if (!p.some(y => y[0] === x[0] || y[1] === x[1])) p.push(x); }
  modal(`<div class="card olcard">${m.a != null ? '<button class="close" onclick="weeklyScreen()" aria-label="Back">×</button>' : olBack}${hero('n:join', 'Online play', 'Pick a name', '', 'sm')}<div class="olnames">${p.map(x => `<button class="btn ghost" onclick="olPick(${x[0]},${x[1]})">${olName(x[0], x[1])}</button>`).join('')}</div><div class="row2"><button class="btn sun" onclick="olNameScreen()">Show me others</button></div></div>`, { pause: false });
}
function olPick(a, b) { const m = olMe(); m.a = a; m.b = b; olSave(m); weeklyScreen(); }
function olFriendScreen(msg, good) {
  const m = olMe();
  modal(`<div class="card olcard"><button class="close" onclick="weeklyScreen('friends')" aria-label="Back">×</button>${hero('n:share', 'Friends', 'Add a friend', '', 'sm')}<p>Your code</p><div class="olcode" id="olCode">${m.code || '······'}</div>
    <p>Friend's code</p><div class="olin"><input id="olF" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Friend's code"><button class="btn leaf" onclick="olAdd()">Add</button></div>${msg ? `<p class="${good ? 'olgood' : 'olbad'}">${msg}</p>` : ''}
    ${m.fr.length ? `<h3>Your friends</h3>${m.fr.map((f, i) => `<div class="olrow"><span class="oln">${olName(f.a, f.b)}</span><button class="btn ghost mini" onclick="olDrop(${i})">Remove</button></div>`).join('')}` : ''}</div>`, { pause: false });
  if (!m.code) olProfile().then(x => { const e = document.getElementById('olCode'); if (e) e.textContent = x.code; }).catch(() => { const e = document.getElementById('olCode'); if (e) e.textContent = 'Offline'; });
}
async function olAdd() {
  const c = (document.getElementById('olF').value || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (!/^[A-HJ-NP-Z2-9]{6}$/.test(c)) return olFriendScreen('Codes are 6 letters and numbers.');
  const m = olMe(); if (c === m.code) return olFriendScreen('That\'s your own code.'); if (m.fr.length >= 30) return olFriendScreen('You can have up to 30 friends.');
  { const f = document.getElementById('olF'), jb = document.querySelector('.olin .btn'); f.disabled = true; if (jb) { jb.disabled = true; jb.textContent = 'Adding…'; } }
  try { const uid = await olReq('GET', '/codes/' + c); const p = uid && await olReq('GET', '/players/' + uid); if (!p) return olFriendScreen('No one has that code.');
    const x = olMe(); if (x.fr.some(f => f.uid === uid)) return olFriendScreen(olName(p.a, p.b) + ' is already on your list.'); x.fr.push({ uid, a: p.a, b: p.b }); olSave(x); olFriendScreen(olName(p.a, p.b) + ' added.', true); } catch (e) { olFriendScreen('Can\'t reach the server right now. Try again soon.'); }
}
function olDrop(i) { const m = olMe(); m.fr.splice(i, 1); olSave(m); olFriendScreen(); }
function olLeaveScreen(msg) { modal(`<div class="card olcard"><button class="close" onclick="weeklyScreen()" aria-label="Back">×</button><div class="sub">Leaderboard</div><h2>Leave online play?</h2><p>This deletes your name, code, friends list and online scores, and takes you out of shared games. It can't be undone. Your colonies aren't affected.</p>${msg ? `<p class="olbad">${msg}</p>` : ''}<div class="row2"><button class="btn sun" onclick="weeklyScreen()">Stay</button><button class="btn ghost" onclick="olLeave()">Delete and leave</button></div></div>`, { pause: false }); }
async function olLeave() {
  let m = olMe();
  try { if (m.rt) { const t = await olAuth();
    for (const w in m.sent) { await olReq('DELETE', '/weekly/w' + w + '/scores/' + t.uid); m = olMe(); m.sent[w] = 'gone'; olSave(m); }
    await olReq('DELETE', '/players/' + t.uid); m = olMe(); m.reg = 0; olSave(m);
    if (m.code) { await olReq('DELETE', '/codes/' + m.code); m = olMe(); m.code = ''; olSave(m); }
    const r = await olFetch(OLNET.id + ':delete?key=' + OLNET.key, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ idToken: t.id }) }); if (!r.ok) throw new Error('delete'); } }
  catch (e) { return olLeaveScreen('Can\'t reach the server, so this isn\'t finished. Try again soon.'); }
  olTok = null; olSave({ best: m.best }); challengeScreen();
}

// ---------- joining it to the game ----------
(() => {
  const rb = window.recordBest; window.recordBest = function (id, st) { if (id !== 'weekly') return rb.apply(this, arguments); };
  const pc = window.playChallenge; window.playChallenge = function (id) { if (id === 'weekly') olInstall(); return pc.apply(this, arguments); };
  const eg = window.endGame; window.endGame = function (win, msg, stars) {
    const wk = !S.over && S.mode === 'challenge' && S.chal && S.chal.id === 'weekly', sc = wk && olScore(win), week = wk && S.chal.week; const r = eg.apply(this, arguments); if (!wk) return r;
    const m = olMe(), old = m.best[week] || 0; if (sc.total > old) { m.best[week] = sc.total; for (const k in m.best) if (k < week - 3) delete m.best[k]; olSave(m); }
    const card = document.querySelector('#modal .card'); if (!card) return r;
    const d = document.createElement('div'); d.className = 'olend'; d.innerHTML = `<div class="olbig">${sc.total.toLocaleString()}<small>${sc.total > old ? (old ? 'New best!' : 'points') : 'points. Best: ' + old.toLocaleString()}</small></div>${sc.rows.map(x => `<div class="olpt"><span>${x[0]}</span><b>${x[1].toLocaleString()}</b></div>`).join('')}`;
    const row = card.querySelector('.row2'); card.insertBefore(d, row); const b = [...row.querySelectorAll('button')].find(x => /Challenges/.test(x.textContent)); if (b) { b.textContent = 'Leaderboard'; b.setAttribute('onclick', 'weeklyScreen()'); }
    olPost().catch(() => { }); return r;
  };
  const cs = window.challengeScreen; window.challengeScreen = function () {
    const r = cs.apply(this, arguments), card = document.querySelector('#modal .card'); if (!card) return r;
    card.querySelectorAll('button.chal').forEach(b => { if ((b.getAttribute('onclick') || '').includes("'weekly'")) b.remove(); });
    const c = olWeekly(olWeek()), my = olMe().best[c.week], b = document.createElement('button'); b.className = 'chal olweek'; b.innerHTML = `${pic('n:weekly')}<div><small>Weekly challenge · ${olLeft()}</small><b>${c.title}</b><br>Everyone gets the same world. Best score wins.</div><span class="st">${my ? my.toLocaleString() : ''}</span>`; b.onclick = () => weeklyScreen();
    const f = card.querySelector('button.chal'); card.insertBefore(b, f); return r;
  };
  const st = document.createElement('style'); st.textContent = `.olweek{background:linear-gradient(180deg,rgba(255,190,90,.3),rgba(190,110,30,.24))!important;box-shadow:inset 0 0 0 2px rgba(255,190,90,.6)}.olweek img{width:44px;height:44px;flex:none}.olweek small{display:block;font-size:12px;opacity:.85}
.olcard{max-width:520px}.olcard h2{padding-right:52px;text-wrap:balance}.olrow .btn.mini{margin:0 0 0 auto!important}.olin input{background:rgba(0,0,0,.35)!important;color:#fff7e8!important;border:1px solid rgba(232,186,110,.45)!important}.olcard .close{z-index:2}.olgoal{margin:6px 0}.oldim{opacity:.75;font-size:14px}.oltabs{display:flex;gap:6px;margin:16px 0 8px}.oltabs button{flex:1;min-height:44px;border-radius:12px;background:rgba(0,0,0,.18);color:var(--txt);font-weight:700;font-size:15px}.oltabs button.on{background:linear-gradient(180deg,#ffc978,#f59e0b);color:var(--ink)}
.ollist{max-height:300px;overflow:auto}.olrow{display:flex;align-items:center;gap:10px;padding:8px 12px;margin:4px 0;border-radius:12px;background:var(--tile);color:var(--txt);font-size:15px}.olrow b{margin-left:auto;font-variant-numeric:tabular-nums}.olrow .btn{margin-left:auto}.olr{min-width:26px;font-weight:800;opacity:.8}.oln i{font-style:normal;font-size:12px;opacity:.75}.olrow.me{box-shadow:inset 0 0 0 2px #ffb547}.top1 .olr{color:#ffc94d;opacity:1}.top2 .olr{color:#d9dee6;opacity:1}.top3 .olr{color:#e09a5c;opacity:1}
.olin{display:flex;gap:8px;flex-wrap:wrap}.olin input{flex:1;min-width:120px;min-height:46px;font-size:20px;padding:4px 12px;border-radius:12px;letter-spacing:.06em}#olF{text-transform:uppercase}.olbad{color:#ff9d8f;font-weight:700}.olgood{color:#9be08a;font-weight:700}.olcode{font:700 34px Fredoka,Nunito,sans-serif;letter-spacing:.18em;padding:10px 14px;border-radius:14px;background:rgba(0,0,0,.25);text-align:center;user-select:all}
.olnames{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:10px 0}.olnames .btn{min-height:50px;padding:6px 8px}.olend{margin:10px 0}.olbig{font:700 40px Fredoka,Nunito,sans-serif;color:var(--amber);line-height:1.05}.olbig small{font-size:15px;margin-left:8px;color:var(--txt);opacity:.8}.olpt{display:flex;justify-content:space-between;padding:4px 2px;border-bottom:1px solid rgba(255,255,255,.12);font-size:15px}`; document.head.appendChild(st);
})();
