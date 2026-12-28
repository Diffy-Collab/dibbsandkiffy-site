// ui.js — HUD, tools, panels and screens
'use strict';
let BAR_NUMS = false; try { BAR_NUMS = localStorage.getItem('uf_barnums') === '1'; } catch (e) {}
function barNumsOn() { return BAR_NUMS; }
function setBarNums(v) { BAR_NUMS = !!v; try { localStorage.setItem('uf_barnums', v ? '1' : '0'); } catch (e) {} if (S && S.sel) inspect(S.sel, true); }
// small number over an in-world health bar (when the setting is on)
function barNum(x, y, hp, max) {
  if (!BAR_NUMS) return;
  const fs = Math.max(9, Math.min(14, cam.z * 0.38));
  ctx.save(); ctx.font = '800 ' + fs + 'px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
  const s = Math.max(0, Math.ceil(hp)) + '/' + Math.round(max);
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.strokeText(s, x, y - 1); ctx.fillStyle = '#fff'; ctx.fillText(s, x, y - 1);
  ctx.restore();
}
let tool = 'look', roomType = 'nursery', spawnType = 'flower', brush = 1;
const ICON = {
  look: '<path d="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-5-5"/>',
  dig: '<path d="M14 4l6 6-3 3-6-6zM11 7l-7 7 3 3 3 0 4-4M5 19l-1 1"/>',
  fill: '<path d="M3 7h18v5H3zM3 12h18v5H3zM9 7v5M15 12v5M6 17v3M18 17v3"/>',
  room: '<path d="M3 20h18M5 20v-8l7-6 7 6v8M10 20v-5h4v5"/>',
  flag: '<path d="M6 21V4M6 4h11l-2 4 2 4H6"/>',
  erase: '<path d="M6 6l12 12M18 6L6 18"/>',
  brush: '<rect x="5" y="5" width="6" height="6"/><rect x="13" y="13" width="6" height="6" opacity=".5"/>',
  build: '<path d="M3 21l9-9M14 4l6 6-4 4-6-6zM12 6l6 6"/>',
  spawn: '<path d="M12 3v5M12 16v5M3 12h5M16 12h5M6 6l3 3M15 15l3 3M18 6l-3 3M9 15l-3 3"/>',
};
const svg = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;

function buildTools() {
  const list = [['look', 'Look'], ['dig', 'Dig'], ['fill', 'Wall'], ['room', 'Rooms'], ['flag', 'Rally'], ['erase', 'Erase'], ['brush', 'Brush 1']];
  if (anyBuild()) list.splice(4, 0, ['build', 'Build']);
  if (S.mode === 'sandbox' && !S.near) list.splice(list.length - 1, 0, ['spawn', 'Spawn']);
  for (let i = list.length - 1; i >= 0; i--) if (!['look', 'dig', 'spawn'].includes(list[i][0]) && !uiOK(list[i][0])) list.splice(i, 1); // guided colonies earn their tools
  $('tools').innerHTML = list.map(([id, n]) => `<button class="tool" data-t="${id}" aria-label="${n}">${svg(ICON[id])}<span>${n}</span></button>`).join('');
  $('tools').querySelectorAll('.tool').forEach(b => b.onclick = () => setTool(b.dataset.t));
  const rooms = Object.entries(ROOMS).filter(([k]) => (k !== 'garden' || sm('fungus')) && (k !== 'glow' || hasTech('glow')));
  const lockedRooms = rooms.filter(([k]) => !roomOK(k));
  if (buildType.startsWith('decor:') ? !decorOK(buildType.slice(6)) : (!BUILDS[buildType] || buildType === 'rm' || (BUILDS[buildType][1] && !hasTech(BUILDS[buildType][1])) || !buildOK(buildType))) buildType = buildTab === 'decor' ? 'decor:mushroom' : (Object.keys(BUILDS).find(k => k !== 'rm' && (!BUILDS[k][1] || hasTech(BUILDS[k][1])) && buildOK(k)) || 'rm');
  fillBuildPick();
  if (!roomOK(roomType)) roomType = 'nursery';
  const rpHTML = rooms.filter(([k]) => roomOK(k)).map(([k, r]) => `<button class="pcard" data-r="${k}">${artImg('r:' + k)}<span><i style="background:${r.col}"></i>${r.name}</span></button>`).join('') + ulLock('r') + '<div class="tip" id="roomTip"></div>';
  if ($('roompick')._h !== rpHTML) { $('roompick')._h = rpHTML; $('roompick').innerHTML = rpHTML; } // unchanged menus are left alone, so a click never lands on a card being replaced
  $('roompick').querySelectorAll('button[data-r]').forEach(b => b.onclick = () => { roomType = b.dataset.r; refreshTools(); });
  const sp = [['flower', 'Flower'], ['carcass', 'Dead beetle'], ['seeds', 'Seeds'], ['aphids', 'Aphids'], ['caterpillar', 'Caterpillar'], ['spider', 'Spider'], ['ladybug', 'Ladybug'], ['butterfly', 'Butterfly'], ['centipede', 'Centipede'], ['antlion', 'Antlion'], ['raider', 'Red raiders'], ['anteater', 'Anteater'], ['water', 'Water'], ['rock', 'Rock']];
  const spHTML = sp.map(([k, n]) => `<button class="pcard" data-p="${k}">${artImg('s:' + k)}<span>${n}</span></button>`).join('');
  if ($('spawnpick')._h !== spHTML) { $('spawnpick')._h = spHTML; $('spawnpick').innerHTML = spHTML; }
  $('spawnpick').querySelectorAll('button').forEach(b => b.onclick = () => { spawnType = b.dataset.p; refreshTools(); });
  refreshTools();
}
// the Rally tool's squad picker: pick a squad (or all), then tap the map or an enemy
function sqPickFill() {
  const el = $('sqpick'); if (!el || !S || S.demo) return; sqInit();
  const n = sqCounts(), st = i => { const f = S.squads[i].flag; if (!f) return 'Guarding the nest'; if (f.on !== undefined) return 'Hunting the ' + (f.name || 'enemy'); return 'At its rally flag'; };
  const card = (i, name, col, cnt, s) => `<button class="sqc ${S.sqSel === i ? 'on' : ''}" style="--sqc:${col}" data-sq="${i}"><b><span class="shield"></span>${name}</b><small>${cnt} soldier${cnt === 1 ? '' : 's'}</small><small>${s}</small></button>`;
  const h = SQUADS.map((s, i) => card(i, s.n, s.c, n[i], st(i))).join('') + card(3, 'All squads', '#f6ecdc', n[0] + n[1] + n[2], S.squads.some(q => q.flag) ? 'Flags out' : 'Everyone together')
    + `<div class="sqrow"><span>Tap the map or an enemy to send the picked squad. Tap its flag to call it back. Move one soldier from its info panel.</span><button data-bal="1">Even out</button></div>`;
  if (el._h !== h) { el._h = h; el.innerHTML = h; el.querySelectorAll('[data-sq]').forEach(b => b.onclick = () => { S.sqSel = +b.dataset.sq; sqPickFill(); }); el.querySelector('[data-bal]').onclick = () => sqBalance(); }
}
setInterval(() => { try { if (typeof tool !== 'undefined' && tool === 'flag' && $('sqpick') && !$('sqpick').classList.contains('hidden')) sqPickFill(); } catch (e) { } }, 800);
function fillBuildPick() {
  const bpHTML = buildPickHTML(); if ($('buildpick')._h !== bpHTML) { $('buildpick')._h = bpHTML; $('buildpick').innerHTML = bpHTML; }
  $('buildpick').querySelectorAll('button').forEach(b => b.onclick = () => {
    if (b.dataset.tab) { buildTab = b.dataset.tab; buildType = buildTab === 'decor' ? 'decor:mushroom' : (Object.keys(BUILDS).find(k => k !== 'rm' && (!BUILDS[k][1] || hasTech(BUILDS[k][1])) && buildOK(k)) || 'rm'); fillBuildPick(); refreshTools(); return; }
    if (b.dataset.d) buildType = 'decor:' + b.dataset.d; else if (b.dataset.b) buildType = b.dataset.b; refreshTools();
  });
}
function setTool(t) {
  if (t === 'brush') { brush = brush % 3 + 1; refreshTools(); return; }
  tool = (tool === t && t !== 'look') ? 'look' : t;
  refreshTools();
  if (tool === t && TOOL_HINT[t] && S && !S.demo) { let n = {}; try { n = JSON.parse(localStorage.getItem('uf_toolHints') || '{}'); } catch (e) {} if ((n[t] || 0) < 2) { n[t] = (n[t] || 0) + 1; try { localStorage.setItem('uf_toolHints', JSON.stringify(n)); } catch (e) {} toast(TOOL_HINT[t], 'fact'); } }
}
// how big each room should be for the colony you have now: squares painted, a target, and why
function roomAdvice(r) {
  if (!S || !S.roomCount) return null;
  const n = S.ants.filter(a => !a.dead).length, nb = S.brood.length, nS = S.ants.filter(a => a.caste === 'soldier').length, have = S.roomCount[r] || 0;
  const A = {
    queen: [4, 'Room for the queen, her pantry and the newest eggs.'],
    nursery: [Math.max(4, Math.ceil(nb / 2) + 2), 'About one square for every 2 eggs, larvae or pupae, plus a little spare.'],
    eggs: [Math.max(3, Math.ceil(S.brood.filter(b => b.stage === 'egg').length / 3) + 1), 'One square for every 3 eggs.'],
    pupae: [Math.max(3, Math.ceil(S.brood.filter(b => b.stage === 'pupa').length / 3) + 1), 'One square for every 3 cocoons.'],
    sun: [Math.max(3, Math.ceil(nb / 4)), 'One square for every 4 brood. Keep it near the surface.'],
    store: [Math.max(4, Math.ceil(n * 1.5 / ROOMS.store.cap)), 'Enough to keep about 1½ food per ant for winter. Each square holds ' + ROOMS.store.cap + '.'],
    granary: [Math.max(3, Math.ceil(n / ROOMS.granary.cap)), 'About one seed per ant. Each square holds ' + ROOMS.granary.cap + '.'],
    honey: [Math.max(3, Math.ceil(n / ROOMS.honey.cap)), 'About one sugar per ant. Each square holds ' + ROOMS.honey.cap + '.'],
    midden: [Math.max(3, Math.ceil(n / 8) + 1), 'One square for every 8 ants or so. Watch its fill bar, and make it bigger at 70%.'],
    spoil: [Math.max(3, Math.ceil(n / 15) + 1), 'A few squares near where you dig most.'],
    garden: [Math.max(3, Math.ceil(n / 10)), 'One square for every 10 ants to keep fungus coming.'],
    glow: [Math.max(3, Math.ceil(n / 10)), 'One square for every 10 ants. Damp soil grows it faster.'],
    barn: [Math.max(3, Math.ceil(n / 12)), 'One square for every 12 ants.'],
    kitchen: [10, 'One kitchen is plenty. Deep and cool ages food faster.'],
    ranch: [Math.max(12, Math.min(30, Math.ceil(n / 4))), 'About one animal fits on each square.'],
    winterhall: [Math.max(4, Math.ceil(n / 3)), 'Room for most of the colony to rest in winter: one square for every 3 ants.'],
    rest: [Math.max(2, Math.ceil(n / 15)), 'One square for every 15 ants.'],
    court: [Math.max(2, Math.ceil(S.ants.filter(a => a.caste === 'alate').length / 2) + 1), 'One square for every 2 young queens.'],
    barracks: [Math.max(2, Math.ceil(nS / 2)), 'One square for every 2 soldiers.'],
  }[r];
  if (!A) return null;
  const want = A[0], col = have >= want ? '#7fd36a' : have >= want * 0.6 ? '#ffb547' : '#ff8a7a';
  return { have, want, why: A[1] + (have >= want ? ' This is big enough for now.' : have ? ' Paint ' + (want - have) + ' more.' : ''), col };
}
const TOOL_HINT = {
  dig: 'Dig: drag over soil to mark tunnels. Workers dig them out and carry the soil away.',
  fill: 'Wall: drag over open space (tunnels, water or air above ground) and workers pack soil into it. Walls seal off tunnels, slow floods, keep raiders out, and brace soaked ceilings so they don\'t cave in.',
  room: 'Rooms: pick a room type, then drag over dug-out space. Ants use each room for its job.',
  flag: 'Rally: your soldiers are split into Red, Blue and Gold squads. Pick a squad, then tap a spot to guard or an enemy to hunt. Each squad keeps its own flag, so you can hold two places at once.',
  erase: 'Erase: drag to cancel marked digs, walls and rooms.',
};
// small pictures of each stored item, so the counters at the top match what you see in the rooms
const ITEM_ICON = {};
function itemIcon(c) {
  if (ITEM_ICON[c]) return ITEM_ICON[c];
  try { const cv2 = document.createElement('canvas'); cv2.width = cv2.height = 32; const g = cv2.getContext('2d'), save = ctx; ctx = g; drawItem(c, 16, 17, 12.5); ctx = save; ITEM_ICON[c] = cv2.toDataURL(); } catch (e) { ITEM_ICON[c] = ''; }
  return ITEM_ICON[c];
}
function roomTiles(x, y, r) { const st = [K(x, y)], seen2 = new Set(st); for (let i = 0; i < st.length && st.length < 600; i++) { const kx = KX(st[i]), ky = KY(st[i]); for (const [dx, dy] of N4) { const k = K(kx + dx, ky + dy); if (!seen2.has(k) && S.rooms.get(k) === r) { seen2.add(k); st.push(k); } } } return st; }
function itemList(it) { return Object.entries(it).filter(([, n]) => n > 0).map(([c, n]) => `<span style="display:inline-flex;align-items:center;gap:3px;margin-right:8px"><img src="${itemIcon(c)}" alt="" style="width:18px;height:18px">${n} ${ITEM[c]}</span>`).join(''); }
function refreshTools() {
  $('tools').querySelectorAll('.tool').forEach(b => {
    b.classList.toggle('on', b.dataset.t === tool || (tool === 'dye' && b.dataset.t === 'build') || (b.dataset.t === 'brush' && brush > 1));
    if (b.dataset.t === 'brush') b.querySelector('span').textContent = 'Brush ' + brush;
  });
  $('roompick').classList.toggle('hidden', tool !== 'room'); if ($('sqpick')) { $('sqpick').classList.toggle('hidden', tool !== 'flag'); if (tool === 'flag') sqPickFill(); }
  if (typeof hideCardTip === 'function' && !['room', 'spawn', 'build', 'dye'].includes(tool)) hideCardTip();
  $('spawnpick').classList.toggle('hidden', tool !== 'spawn');
  if (typeof fillMenuArt === 'function') requestAnimationFrame(() => { for (const id of ['roompick', 'spawnpick', 'buildpick']) fillMenuArt($(id)); });
  $('buildpick').classList.toggle('hidden', tool !== 'build' && tool !== 'dye');
  $('buildpick').querySelectorAll('button').forEach(b => { if (b.dataset.tab) return; b.classList.toggle('on', b.dataset.b === buildType || 'decor:' + b.dataset.d === buildType); });
  const bt = $('buildTip'); if (bt && BUILDS[buildType]) bt.textContent = BUILDS[buildType][2];
  $('roompick').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.r === roomType));
  $('spawnpick').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.p === spawnType));
  const tip = $('roomTip'); if (tip) { const ad = roomAdvice(roomType); tip.innerHTML = esc(ROOMS[roomType].tip) + ' Paint it into soil and diggers will clear it.' + (ad ? `<div style="margin-top:6px"><b style="color:${ad.col}">Size: ${ad.have} of about ${ad.want} squares</b>. ${esc(ad.why)}</div>` : ''); }
  $('roompick').querySelectorAll('button[data-r]').forEach(b => { const ad = roomAdvice(b.dataset.r); let s = b.querySelector('.rsz'); if (!ad) { if (s) s.remove(); return; } if (!s) { s = document.createElement('small'); s.className = 'rsz'; b.appendChild(s); } s.textContent = ad.have + '/' + ad.want; s.style.color = ad.col; });
  if (tool !== 'look') $('inspect').classList.add('hidden');
}

// ---------- HUD ----------
let hudT = 0;
function updateHud(force) { if (typeof alertBadge === 'function') alertBadge();
  if (!S || S.demo) return;
  hudT -= 1; if (hudT > 0 && !force) return; hudT = 12;
  $('cName').textContent = S.colony.name;
  if (force) refreshBannerHud();
  $('cDay').textContent = 'Year ' + (Math.floor(S.day / 24) + 1) + ' · Day ' + (S.day % 24 + 1) + ' · ' + SEASONS[season()] + (typeof dayPhase === 'function' ? ' · ' + dayPhase() : '') + (S.rain ? (S.rain.snow ? ' · Snow' : ' · Rain') : '');
  $('daybar').firstChild.style.width = (tod() * 100).toFixed(1) + '%';
  const nW = workers().length, nS = fighters().length, t = S.tot; // supermajors fight too, so this matches the squads
  renderStats(nW, nS, t);
  $('speed').querySelectorAll('[data-s]').forEach(b => b.classList.toggle('on', (S.paused ? 0 : S.speed) === +b.dataset.s));
  { const db = $('discBadge'), on = lateOn() && uiOK('discover'); $('bDisc').classList.toggle('hidden', !on); db.classList.toggle('hidden', !on || !TECH.some(canBuy)); }
  const pb = $('pediaBadge'); pb.textContent = S.newFacts; pb.classList.toggle('hidden', !S.newFacts);
  const gv = goalsView(), g = $('goals');
  if (gv) { g.classList.remove('hidden'); const nd = gv.items.filter(i => i.done).length; g.title = g.classList.contains('min') ? 'Show goals' : 'Hide goals'; g.setAttribute('aria-expanded', !g.classList.contains('min')); const gh = `<h3><span class="chev">▾</span><span class="gt">${esc(gv.title)}</span><span class="gc">${nd}/${gv.items.length}</span></h3><ul>${gv.items.map(i => `<li class="${i.done ? 'done' : ''}">${esc(i.t)}</li>`).join('')}</ul>${gv.timer ? `<div class="timer">${esc(gv.timer)}</div>` : ''}${gv.btn ? `<button class="btn ghost gbtn" onclick="event.stopPropagation(); ${gv.btn[1]}">${esc(gv.btn[0])}</button>` : ''}`; if (g._h !== gh) { g._h = gh; g.innerHTML = gh; } }
  else g.classList.add('hidden');
  if (tool === 'room' && $('roompick') && !$('roompick').classList.contains('hidden')) refreshTools();
  if (S.sel) inspect(S.sel, true);
}
// Pop-up messages. `at` is where it happened: an ant or creature (followed), {x, y}, or a screen name ('records').
// Tapping a message with a place takes you there; game events also go into the Alerts log.
let lastInput = -1e9;
addEventListener('pointerdown', () => { lastInput = performance.now(); }, true);
addEventListener('keydown', () => { lastInput = performance.now(); }, true);
// Messages take turns, so there's time to read them. Answers to a tap and warnings show at once. Other news waits for a gap; if it waits too long it only goes in the Log.
const TOASTQ = []; let toastCalm = -1e9; const TOASTED = new Map();
function toast(msg, kind = '', factId, at) {
  if (!S || S.demo) return; const now = performance.now();
  if (kind === 'bad' || !kind || now - lastInput < 600) { if (kind === 'bad' && now - (TOASTED.get(msg) || -1e9) < 20000) return; TOASTED.set(msg, now); toastShow(msg, kind, factId, at); return; }
  if (now - (TOASTED.get(msg) || -1e9) < 90000 || TOASTQ.some(q => q.a[0] === msg)) return;
  if (!TOASTQ.length && now - toastCalm > 9000 && !$('toasts').children.length) { toastCalm = now; TOASTED.set(msg, now); toastShow(msg, kind, factId, at); return; }
  TOASTQ.push({ a: [msg, kind, factId, at], t: now, s: S }); if (TOASTQ.length > 3) toastLog(TOASTQ.shift());
}
const toastMine = () => !(typeof shGuest === 'function' && shGuest()); // in a shared colony the host keeps the Log
function toastLog(q) { if (q.s !== S || !q.a[1] || !toastMine()) return; const at = q.a[3]; logAlert(q.a[0], q.a[1], toastWhere(at), q.a[2]); }
function toastWhere(at) { return typeof at === 'string' ? at : at ? { x: Math.round(at.px ?? at.x), y: Math.round(at.py ?? at.y), id: typeof at === 'object' && at.id !== undefined ? at.id : undefined } : null; }
setInterval(() => { const now = performance.now(); if (TOASTED.size > 80) for (const [m, t] of TOASTED) if (now - t > 90000) TOASTED.delete(m);
  while (TOASTQ.length && (TOASTQ[0].s !== S || now - TOASTQ[0].t > 45000)) toastLog(TOASTQ.shift());
  if (!TOASTQ.length || now - toastCalm < 9000 || !$('modal').classList.contains('hidden') || [...$('toasts').children].some(e => !e.classList.contains('pin'))) return;
  const q = TOASTQ.shift(); toastCalm = now; TOASTED.set(q.a[0], now); toastShow(...q.a); }, 500);
// how long a message stays: long enough to read. Press and hold one to keep it; tap it to put it away.
function toastLife(el, ms) { let end = 0, left = ms, tm = 0, hold = 0; const run = () => { clearTimeout(tm); if (el.classList.contains('pin')) return; end = performance.now() + left; tm = setTimeout(() => el.remove(), left); };
  const lift = () => { clearTimeout(hold); if (el.isConnected) run(); }; run();
  el.addEventListener('pointerdown', () => { if (!el.classList.contains('pin')) { clearTimeout(tm); left = Math.max(1500, end - performance.now()); } el._kept = false; hold = setTimeout(() => { if (el.classList.contains('pin')) return; el._kept = true; el.classList.add('pin'); if (!el.classList.contains('go')) { const s = document.createElement('small'); s.textContent = ' Tap to close'; el.append(s); } try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) { } }, 450); });
  el.addEventListener('pointerup', lift); el.addEventListener('pointercancel', lift); el.addEventListener('pointerleave', lift); el.addEventListener('contextmenu', e => e.preventDefault());
  el.addEventListener('click', e => { if (el._kept) { el._kept = false; e.stopImmediatePropagation(); return; } if (!el.classList.contains('go')) el.remove(); }, true); }
function toastShow(msg, kind = '', factId, at) {
  const el = document.createElement('div');
  el.className = 'toast t-' + kind; el.textContent = msg;
  const ent = at && typeof at === 'object' && at.id !== undefined ? at : null;
  const where = typeof at === 'string' ? at : at ? { x: Math.round(at.px ?? at.x), y: Math.round(at.py ?? at.y), id: ent ? ent.id : undefined } : null;
  if (where || factId) {
    el.classList.add('go'); el.setAttribute('role', 'button');
    const hint = document.createElement('small'); hint.textContent = where && typeof where === 'object' ? ' Tap to look' : where ? ' Tap to open' : ' Tap to read'; el.append(hint);
    el.onclick = () => { el.remove(); goAlert({ at: where, fact: factId }); };
  }
  // the player's own taps get instant replies; those are not news, so they stay out of the log
  if (kind && toastMine() && (where || factId || performance.now() - lastInput > 400)) logAlert(msg, kind, where, factId);
  const box = $('toasts'); box.prepend(el);
  while (box.children.length > 3) { const o = [...box.children].reverse().find(c => !c.classList.contains('pin') && c !== el); if (!o) break; o.remove(); }
  toastLife(el, clamp(3000 + msg.length * 65, 5500, 11000) + (kind === 'bad' ? 1500 : 0));
}
function logAlert(msg, kind, at, fact) {
  S.log ||= [];
  const last = S.log[0];
  if (last && last.msg === msg && S.t - last.t < 30) { last.n = (last.n || 1) + 1; last.t = S.t; last.read = false; }
  else S.log.unshift({ msg, kind, at, fact, t: S.t, read: false });
  if (S.log.length > 80) S.log.length = 80;
  alertBadge();
}
function alertBadge() {
  const b = $('alertBadge'); if (!b || !S) return;
  const n = (S.log || []).filter(e => !e.read).length;
  b.textContent = n > 9 ? '9+' : n; b.classList.toggle('hidden', !n);
}
function goAlert(e) {
  if (e.fact && !e.at) { openPedia(e.fact); return; }
  const at = e.at; if (!at) return;
  if (at === 'records') { recordsScreen(); return; }
  if (at === 'discover') { discoverScreen(); return; }
  closeModal();
  let x = at.x, y = at.y, ent = null;
  if (at.id !== undefined) { ent = S.ants.find(a => a.id === at.id && !a.dead) || S.ents.find(c => c.id === at.id && !c.dead); if (ent) { x = Math.round(ent.px ?? ent.x); y = Math.round(ent.py ?? ent.y); } }
  cam.x = x + 0.5; cam.y = y + 0.5; if (cam.z < 12) cam.z = 16;
  reveal(x, y, 0);
  S.ping = { x, y, t: 2.5 };
  if (ent) inspect(ent);
}
const ALERT_KINDS = [['all', 'All'], ['bad', 'Danger'], ['good', 'Good news'], ['fact', 'Tips and facts']];
let alertFilter = 'all';
function whenText(t) {
  const d = Math.floor(dayOf(t)), yr = Math.floor(d / 24) + 1, f = dayOf(t) % 1, part = f < 0.25 ? 'morning' : f < 0.5 ? 'midday' : f < 0.68 ? 'evening' : 'night';
  const ago = S.t - t;
  return (ago < 60 ? 'just now' : ago < DAY ? Math.round(ago / 60) + ' min ago' : 'Year ' + yr + ', day ' + (d % 24 + 1) + ', ' + part);
}
function alertsScreen(f) {
  if (f) alertFilter = f;
  const L = (S.log || []).filter(e => alertFilter === 'all' || e.kind === alertFilter);
  const rows = L.map(e => { const i = S.log.indexOf(e), place = e.at && typeof e.at === 'object';
    return `<div class="alert a-${e.kind}${e.read ? '' : ' new'}"><i></i><div><b>${esc(e.msg)}${e.n > 1 ? ' <small>×' + e.n + '</small>' : ''}</b><small>${whenText(e.t)}</small></div>${place || e.at ? `<button class="btn ghost" onclick="goAlert(S.log[${i}])">${place ? 'Go' : 'Open'}</button>` : e.fact ? `<button class="btn ghost" onclick="openPedia('${e.fact}')">Read</button>` : ''}</div>`; }).join('');
  modal(`<div class="card"><button class="close" onclick="closeModal()" aria-label="Close">×</button><div class="sub">Alerts</div><h2>What happened</h2>
    <div class="tabs">${ALERT_KINDS.map(([k, n]) => `<button class="${alertFilter === k ? 'on' : ''}" onclick="alertsScreen('${k}')">${n}</button>`).join('')}</div>
    <div class="alerts">${rows || '<p>Nothing yet. Pop-up messages are kept here so you can catch up on ones you missed.</p>'}</div></div>`, { dismiss: true });
  (S.log || []).forEach(e => e.read = true); alertBadge();
}

// ---------- inspector ----------
let inspLast = '', inspHold = false;
addEventListener('pointerdown', e => { if (e.target.closest && e.target.closest('#inspect')) inspHold = true; }, true);
addEventListener('pointerup', () => { setTimeout(() => { inspHold = false; }, 60); }, true);
function huntIt(id) { const c = S.ents.find(e => e.id === id); if (c && !c.dead) plantFlag(c.x, c.y, c); inspect(null); }
function inspect(o, refresh) {
  const box = $('inspect');
  if (!o || o.dead) { box.classList.add('hidden'); S.sel = null; return; }
  if (!refresh) S.sel = o.px !== undefined && (o.caste || o.def) ? o : null;
  let h = '<button class="x" aria-label="Close" onclick="inspect(null)">×</button>';
  const bar = (v, c, n, m) => (barNumsOn() && n !== undefined ? `<span class="barv">${Math.max(0, Math.ceil(n))} / ${Math.round(m)}</span>` : '') + `<div class="bar"><i style="width:${clamp(v, 0, 100)}%;background:${c}"></i></div>`;
  if (o.caste) {
    const nm = o.caste === 'queen' ? 'The queen' : o.caste === 'alate' ? 'Young queen (winged)' : (o.nanitic ? 'Nanitic worker' : o.caste === 'soldier' ? 'Soldier' : CASTES[o.caste] ? CASTES[o.caste].name : 'Worker') + ' #' + o.id;
    h += `<h4>${o.caste === 'queen' || o.enemy ? nm : esc(antName(o)) + ' <small style="font-weight:500;opacity:.75">' + nm.replace(/ #\d+$/, '') + '</small>'}</h4><div>${esc(o.goal)}</div>`;
    if (o.zomb && !o.enemy && typeof sickCard === 'function') h += sickCard(o);
    { const b = bestSkill(o); if (b) h += `<div class="row"><span>Best skill</span><b>${b.replace(/ (\d)$/, (m, n) => ' ' + '★'.repeat(+n))}</b></div>`; }
    if (o.caste === 'worker') {
      h += `<div class="row"><span>Job</span><b>${({ forage: 'Forager', dig: 'Digger', nurse: 'Nurse', haul: 'Hauler' })[o.job]}${o.lock ? ' (locked)' : ''}</b></div>`;
      h += `<div class="jobpick">${Object.keys(JOBNAME).map(j => `<button class="${o.lock && o.job === j ? 'on' : ''}" onclick="setAntJob(${o.id},'${j}')">${JOBNAME[j]}</button>`).join('')}<button class="${o.lock ? '' : 'on'}" onclick="setAntJob(${o.id},'auto')">Auto</button></div>`;
    }
    if ((o.caste === 'soldier' || o.caste === 'major') && !o.enemy && typeof SQUADS !== 'undefined') { const q = sqOf(o); h += `<div class="row"><span>Squad</span><b style="color:${SQUADS[q].c}">${SQUADS[q].n}${typeof sqLeader === 'function' && sqLeader(q) === o ? ' ★ leader' : ''}</b></div>${typeof antLvl === 'function' ? `<div class="row"><span>Combat level</span><b>${antLvl(o)}</b></div>${(o.arts || []).length ? `<div style="font-size:12.5px;margin:2px 0 4px">Arts: ${(o.arts).map(k => ARTS[k] ? ARTS[k].n : k).join(', ')}</div>` : ''}` : ''}<div class="sqpick-ins">${S.squads.map((s0, j) => `<button class="${j === q ? 'on' : ''}" style="--sqc:${SQUADS[j].c}" onclick="sqMove(${o.id},${j})"><i></i>${SQUADS[j].n.split(' ')[0]}</button>`).join('')}</div>`; }
    if (CASTES[o.caste]) h += `<div style="font-size:13px">${({ tinker: 'Runs the Kitchen: fetches ingredients, cooks and gets faster with practice. Also helps feed the ranch.', tapper: 'Taps big tree roots for sap and brings it home as sugar. Needs tunnels beside roots.', weaver: 'Braces damp tunnels with silk. Helps haul when there is nothing to brace.', glow: 'Lights up the tunnels. Ants near it move faster.', chewer: 'Chews through rock you mark with Dig. Digs soil fast too.' })[o.caste]}</div>`;
    h += `<div class="row"><span>Age</span><b>${ageDays(o).toFixed(1)} days${o.life < 1e8 ? ' of about ' + Math.round(o.life * BIO / DAY) : ''}</b></div>`;
    h += `Hunger${bar(o.hunger, o.hunger > 35 ? '#ffc53d' : '#ff5b5b', o.hunger, 100)}Health${bar(o.hp / o.maxHp * 100, '#5cc94a', o.hp, o.maxHp)}`;
    if (o.caste === 'queen' && S.colony.reserve > 0 && !workers().length) h += `Body reserves${bar(S.colony.reserve, '#c99bff', S.colony.reserve, 100)}`;
    if (o.carry) h += `<div>Carrying: ${ITEM[o.carry]}</div>`;
    h += `<button class="link" onclick="profileScreen(${o.id})">Profile and life story</button><button class="link" onclick="followSel()">Follow</button><button class="link" onclick="openPedia('${o.caste === 'queen' ? 'queen' : o.caste === 'soldier' ? 'caste' : o.nanitic ? 'nanitic' : o.job === 'forage' ? 'trail' : o.job === 'nurse' ? 'nurse' : 'dig'}')">Learn more</button>`;
  } else if (o.def) {
    h += `<h4>${o.def.name}</h4><div>${o.def.desc}</div>Health${bar(o.hp / o.maxHp * 100, '#ff5b5b', o.hp, o.maxHp)}`;
    if (o.def.fact) h += `<button class="link" onclick="openPedia('${o.def.fact}')">Learn more</button>`;
  } else if (o.food) {
    h += `<h4>${esc(o.name)}</h4><div>${o.kind === 'aphids' ? Math.ceil(o.n) + ' aphids. ' : ''}${o.amt >= 1 ? Math.floor(o.amt) + ' ' + ITEM[o.food] + ' left' : 'Empty for now'}${o.finite ? '' : ', refills over time'}.</div>`;
    if (o.kind === 'tree' && !sm('fungus')) h += '<div>Only leafcutter ants use leaves.</div>';
    if (!o.found) h += '<div>Not discovered yet. Send scouts!</div>';
    if (o.fact) h += `<button class="link" onclick="openPedia('${o.fact}')">Learn more</button>`;
  } else if (o.custom) {
    h += `<h4>${esc(o.custom)}</h4>${o.desc ? `<div>${esc(o.desc)}</div>` : ''}${o.extra || ''}${o.act ? `<button class="btn" style="margin-top:8px;width:100%" onclick="${o.act[1]}">${esc(o.act[0])}</button>` : ''}${o.fact ? `<button class="link" onclick="openPedia('${o.fact}')">Learn more</button>` : ''}${razeBtn(o)}`;
  } else if (o.bush) {
    h += bushInspectHTML(o.bush);
  } else if (o.stage) {
    h += `<h4>${o.royal ? 'Royal ' : ''}${o.stage[0].toUpperCase() + o.stage.slice(1)}</h4>`;
    if (o.stage === 'larva') h += `Hunger${bar(o.hunger, '#ffc53d', o.hunger, 100)}<div>Meals of protein: ${o.fed}</div>`;
    h += `<button class="link" onclick="openPedia('${o.stage === 'egg' ? 'egg' : o.stage}')">Learn more</button>`;
  } else if (o.tile !== undefined) {
    if (o.plan) { planRegions(); const g = RPLAN.find(p => p.set.has(K(o.x, o.y))); if (g) h += `<h4>${ROOMS[o.plan].name} plan</h4><div><b>${planWord(g)}</b></div><div>${g.tot} square${g.tot === 1 ? '' : 's'}. Needs ${g.mn}${g.mh > 1 ? `, at least ${g.mh} tall` : ''}.</div>${typeof shIsB === 'function' && !shIsB() ? '' : `<button class="btn ghost" style="margin-top:8px;min-height:44px" onclick="planRemove(${K(o.x, o.y)})">Remove this plan</button>`}`; }
    else h += `<h4>${o.room ? ROOMS[o.room].name : TNAME[o.tile]}</h4>`;
    if (o.room) h += `<div>${ROOMS[o.room].tip}</div>`; if (o.room && typeof roomExtra === 'function') h += roomExtra(o);
    const it = S.items.get(K(o.x, o.y)); if (it && Object.values(it).some(n => n > 0)) h += '<div style="margin-top:4px">Stored here: ' + itemList(it) + '</div>';
    if (o.room && ROOMS[o.room].holds) { const tot = {}, tiles = roomTiles(o.x, o.y, o.room); let nT = tiles.length; for (const k of tiles) { const i2 = S.items.get(k); if (i2) for (const c in i2) tot[c] = (tot[c] || 0) + i2[c]; } if (nT > 1 && Object.keys(tot).length) h += '<div>Whole room: ' + itemList(tot) + '</div>'; const used = Object.values(tot).reduce((a, b) => a + b, 0), cap = ROOMS[o.room].cap * nT; if (cap) { const p = Math.round(100 * used / cap); h += `<div style="margin-top:4px"><b>${p}% full</b> (${used} of ${cap})${o.room === 'midden' ? (p >= 80 ? '. Nearly full: paint more Midden next to it.' : '. Each square holds ' + ROOMS.midden.cap + ' bits of trash.') : p >= 90 ? '. Full: make it bigger.' : ''}</div><div class="bar"><i style="width:${Math.min(100, p)}%;background:${p >= 90 ? '#ff5b5b' : p >= 70 ? '#ffb547' : '#7fd36a'}"></i></div>`; } }
    const wv = wetAt(o.x, o.y); if (wv > 0.05 && SOLID[o.tile]) h += `<div>${wv > 0.82 ? 'Soaked' : wv > 0.45 ? 'Damp' : 'A little damp'}${S.silk.has(K(o.x, o.y)) ? ', braced with silk' : ''}${soakedCeiling(o.x, o.y) ? '. Could cave in! Build a wall nearby to brace it.' : ''}</div><button class="link" onclick="openPedia('wetsoil')">Learn more</button>`;
    if (o.tile === T.TROOT) h += `<div>A big tree root. Ants can't dig through it, and tunnels beside it never cave in.${hasTech('tapper') ? ' Root tappers drink its sap.' : ''}${hasTech('chewer') ? ' Rock-chewers can chew through it.' : ''}</div><button class="link" onclick="openPedia('roots')">Learn more</button>`;
    if (o.tile === T.ROCK && hasTech('chewer')) h += '<div>Rock-chewers can chew through this. Mark it with Dig.</div>';
    if (o.tile === T.RWOOD) h += fallAt(o.x) < 0.5 ? '<div>A tree that just came down. Its bark is still on, but the wood inside is soft enough for ants to tunnel into. Over a season its leaves, branches and bark drop away, slower in winter. Then it rots into soil.</div><button class="link" onclick="openPedia(\'deadlog\')">Learn more</button>' : `<div>Soft, rotting wood from a fallen tree. Ants dig through it fast, and beetle grubs live inside. It slowly turns into soil.</div><button class="link" onclick="openPedia('deadlog')">Learn more</button>`;
    if (o.tile === T.TROOT || o.tile === T.WOOD || o.tile === T.LEAF) { const ow = o.tile === T.TROOT ? rootOwner(o.x, o.y) : null, tr = ow ? ow.t : treeNear(o.x); const st = tr && treeSt(tr.g);
      if (st) h += `<div><b>${({ alive: st.doom ? 'Roots badly chewed: it will be sick next spring' : 'Healthy', sick: 'Sick from chewed roots', snag: 'Dead, still standing', falling: 'Falling!' })[st.stage] || ''}</b>${st.cut && st.cut.length ? ' · ' + st.cut.length + ' of ' + tr.roots.length + ' roots cut' : ''}</div>`; }
    if (o.tile === T.CLAY) h += `<button class="link" onclick="openPedia('clay')">Learn more</button>`;
  }
  if (o.room && o.tile !== undefined && !o.plan) h += razeBtn(o);
  if (o.def && !o.dead && flagWorthy(o) && uiOK('flag')) h += `<button class="btn ghost" style="margin-top:8px;min-height:44px" onclick="huntIt(${o.id})">${o.def.hostile ? 'Send soldiers to attack' : 'Send soldiers to hunt'}</button>`;
  // a live refresh must not rebuild the panel under the player's finger or mouse (that swallowed clicks on its buttons)
  if (refresh && (inspHold || box.matches(':hover'))) { if (inspLast !== h) { const bars = box.querySelectorAll('.bar i'), nb = h.match(/width:[\d.]+%/g) || []; bars.forEach((b, i) => { if (nb[i]) b.style.width = nb[i].slice(6); }); } return; }
  if (refresh && inspLast === h) return;
  inspLast = h; box.innerHTML = h; box.classList.remove('hidden');
}
// how far (in squares) a point is from a creature as it's drawn on screen: big or lifted animals don't sit on their map square
function drawnDist(e, tx, ty) { if (e._sx === undefined || !e.def) return null; const sx = wsx(tx), sy = wsy(ty), d = Math.hypot(sx - e._sx, sy - e._sy) / cam.z, r = (e._sr || cam.z * 0.9) / cam.z; return Math.max(0, d - r * 0.85); }
function pickAt(tx, ty) {
  if (typeof siteTap === 'function' && siteTap(tx)) return;
  const r = 1.3; let best = null, bd = r;
  for (const a of S.ants) { const d = dist(tx, ty, a.px + 0.5, a.py + 0.5); if (d < bd) { bd = d; best = a; } }
  for (const e of S.ents) { if (e.dead || !entVisible(e)) continue; const ex = (e.px ?? e.x) + 0.5, ey = (e.py ?? e.y) + 0.5; const dd = drawnDist(e, tx, ty), d = dd !== null ? Math.min(dd, dist(tx, ty, ex, ey) - (csz(e) - 1) * 0.5) : dist(tx, ty, ex, ey) + (e.food ? 0.3 : 0) - (e.def ? (csz(e) - 1) * 0.5 : e.kind === 'carcass' || e.kind === 'flower' ? 0.9 : 0); if (d < bd) { bd = d; best = e; } }
  if (!(best && !best.food) && typeof findAt === 'function') best = findAt(tx, ty, best) || best;
  if (!best) for (const b of S.brood) { const d = dist(tx, ty, b.x + 0.5, b.y + 0.5); if (d < 0.8 && !b.carried) { best = b; break; } }
  const x = Math.floor(tx), y = Math.floor(ty);
  if (!best && typeof bushPick === 'function') best = bushPick(tx, ty);
  if (!best && typeof smallThingAt === 'function') best = smallThingAt(tx, ty);
  if (!best && (seen(x, y) || planAt(K(x, y)) !== undefined)) best = { tile: getT(x, y), x, y, room: S.rooms.get(K(x, y)), plan: planAt(K(x, y)) };
  inspect(best);
}

// ---------- modal screens ----------
function modal(html, opts = {}) {
  const m = $('modal'); const wasOpen = !m.classList.contains('hidden') && m.innerHTML;
  // a menu that redraws itself after a choice stays where you had scrolled to
  const key = c => c ? c.className + '|' + ((c.querySelector('.sub') || {}).textContent || '') + '|' + ((c.querySelector('h2') || {}).textContent || '') : '', c0 = wasOpen ? m.querySelector('.card') : null, k0 = key(c0), y0 = c0 ? c0.scrollTop : 0, h0 = c0 ? c0.scrollHeight : 0;
  m.innerHTML = html; m.classList.remove('hidden'); m.classList.toggle('clear', !!opts.clear);
  const c1 = m.querySelector('.card'); if (y0 > 0 && c1 && key(c1) === k0 && Math.abs(c1.scrollHeight - h0) < h0 * 0.35) { c1.scrollTop = y0; queueMicrotask(() => { if (c1.isConnected) c1.scrollTop = y0; }); } // again once other files have added their parts
  m.onclick = e => { if (e.target === m && opts.dismiss) closeModal(); };
  if (S && !S.demo && opts.pause !== false) { if (!wasOpen) S.wasPaused = S.paused; S.paused = true; }
}
function closeModal() { const m = $('modal'); m.classList.add('hidden'); m.innerHTML = ''; if (S && !S.demo) { S.paused = !!S.wasPaused || S.site === 'pick'; updateHud(true); } }

function titleScreen() {
  if (typeof Music !== 'undefined') Music.hold = null;
  document.getElementById('hud').classList.add('hidden');
  startDemo();
  const pl = (ic, cls, act, title, sub, id) => `<button class="${cls}"${id ? ` id="${id}"` : ''} onclick="${act}"><img class="pic" src="${gIcon(ic)}" alt=""><span class="pt">${title}<small>${sub}</small></span></button>`;
  modal(`<div id="title" class="card"><div class="t-logo"><h1 data-t="Underfoot">Underfoot</h1><img class="t-ant" src="${hudIcon('Workers')}" alt=""></div><div class="t-ribbon"><span>Grow an ant colony. Discover how real ants live.</span></div>
  <div class="big">
    ${hasSave() ? pl('play', 'main', 'continueGame()', 'Continue', 'Pick up where you left off', 'contBtn') : ''}
    ${pl('crown', hasSave() ? '' : 'main', "setupScreen('campaign')", 'Campaign', 'From one queen to a dynasty')}
    ${pl('shovel', '', "setupScreen('sandbox')", 'Sandbox', 'Endless world, your rules')}
    ${pl('medal', '', 'challengeScreen()', 'Challenges', 'Weekly contest and puzzles')}
    ${pl('scroll', '', "slotScreen('load')", 'Load game', 'Saves, imports and backups')}
    ${pl('book', '', 'helpScreen()', 'How to play', 'Controls and tips')}
  </div></div>`, { pause: false });
  if (typeof leafyTitle === 'function' && leafyOn()) leafyTitle();
  // saves kept only in the player's account (another device) show up once the account answers
  if (!hasSave()) listSlots().then(l => { if (Object.keys(l).length && document.getElementById('title') && !document.getElementById('contBtn')) { const b = document.createElement('button'); b.id = 'contBtn'; b.className = 'main'; b.innerHTML = `<img class="pic" src="${gIcon('play')}" alt=""><span class="pt">Continue<small>Pick up where you left off</small></span>`; const m = document.querySelector('#title .big .main'); if (m) m.classList.remove('main'); b.onclick = continueGame; document.querySelector('#title .big').prepend(b); } }).catch(() => {});
  // a leafcutter colony gets its own pun on the Continue button
  listSlots().then(l => { let best = null; for (const id in l) if (!best || l[id].meta.savedAt > l[best].meta.savedAt) best = id; const sp = best && l[best].meta && l[best].meta.species;
    const s = document.querySelector('#contBtn small'); if (s && sp && /leafcutter/i.test(sp)) s.textContent = 'Continue where you leafed off'; }).catch(() => {});
}
let setup = null;
function setupScreen(mode) {
  setup = setup && setup.mode === mode ? setup : { mode, name: mode === 'campaign' ? 'Hilltop Colony' : 'Sandbox Colony', species: 'garden', tint: 'natural', diff: 'normal', seed: Math.floor(Math.random() * 99999), start: 'founding', peaceful: false };
  const s = setup;
  const sp = SPECIES.map(x => `<button class="opt ${s.species === x.id ? 'on' : ''}" onclick="setup.species='${x.id}';setupScreen('${mode}')"><b>${x.name}</b><i>${x.sci}</i><br>${x.perk}</button>`).join('');
  const tints = TINTS.map(t => `<button class="sw ${s.tint === t.id ? 'on' : ''}" aria-label="${t.name}" style="background:${t.c || SPECIES.find(x => x.id === s.species).body}" onclick="setup.tint='${t.id}';setupScreen('${mode}')"></button>`).join('');
  const diffs = [['relaxed', 'Relaxed', 'Slower hunger, gentler enemies'], ['normal', 'Normal', 'The intended balance'], ['hard', 'Hard', 'Hungry ants, fierce enemies']].map(([id, n, d]) => `<button class="opt ${s.diff === id ? 'on' : ''}" onclick="setup.diff='${id}';setupScreen('${mode}')"><b>${n}</b>${d}</button>`).join('');
  const starts = mode === 'sandbox' ? `<h3>Start with</h3><div class="opts">${[['colony', 'Small colony', 'Queen, 8 workers, a starter nest'], ['founding', 'Lone queen', 'The real way: found it from scratch']].map(([id, n, d]) => `<button class="opt ${s.start === id ? 'on' : ''}" onclick="setup.start='${id}';setupScreen('${mode}')"><b>${n}</b>${d}</button>`).join('')}
    <button class="opt ${s.peaceful ? 'on' : ''}" onclick="setup.peaceful=!setup.peaceful;setupScreen('${mode}')"><b>Peaceful</b>No new predators or raids</button>
    <button class="opt ${s.guided !== false ? 'on' : ''}" onclick="setup.guided=setup.guided===false;setupScreen('${mode}')"><b>Grow as you go</b>Start with a few tools; more unlock as your colony grows</button></div>` : '';
  modal(`<div class="card"><button class="close" onclick="titleScreen()" aria-label="Back">×</button>
    <div class="sub">${mode === 'campaign' ? 'New campaign' : 'New sandbox'}</div><h2>Found your colony</h2>
    <h3>Colony name</h3><input type="text" id="sName" maxlength="28" value="${esc(s.name)}" oninput="setup.name=this.value">
    <h3>Species</h3><div class="opts">${sp}</div>
    <h3>Color</h3><div class="row2" style="margin-top:0">${tints}</div>
    <h3>Difficulty</h3><div class="opts">${diffs}</div>${starts}
    ${mode !== 'challenge' ? `<h3>Queen trait</h3><p style="font-size:13px;margin:0 0 6px">She passes it to all her daughters. More slots unlock as your colony grows.</p><div class="opts">${Object.entries(TRAITS).map(([k, [n, d]]) => `<button class="opt ${(s.traits || ['fertile'])[0] === k ? 'on' : ''}" onclick="setup.traits=['${k}'];setupScreen('${mode}')"><b>${n}</b>${d}</button>`).join('')}</div>` : ''}
    <h3>World seed</h3><div class="row2" style="margin-top:0;align-items:center"><input type="number" id="sSeed" value="${s.seed}" style="max-width:160px" oninput="setup.seed=+this.value||0"><button class="btn ghost" onclick="setup.seed=Math.floor(Math.random()*99999);setupScreen('${mode}')">New world</button></div>
    <div class="row2"><button class="btn sun" onclick="beginSetup()">Start</button><button class="btn ghost" onclick="titleScreen()">Back</button></div></div>`, { pause: false });
}
function beginSetup() {
  const s = setup;
  stopDemo();
  startGame({ name: (s.name || 'Colony').trim().slice(0, 28), species: s.species, tint: s.tint, diff: s.diff, seed: s.seed | 0, start: s.start, mode: s.mode, peaceful: s.peaceful, guided: s.mode === 'sandbox' && s.guided !== false, traits: (s.traits || ['fertile']).slice(0, 1), banner: defaultBanner() });
  enterGame();
  if (s.mode === 'sandbox' && S.site !== 'pick') sandboxWelcome();
}
function sandboxWelcome() {
  showDialog('Welcome to your sandbox', 'Sandbox', [...(S.cfg.guided ? ['Every colony starts small. You begin with Look, Dig and Spawn. New tools and screens appear as your colony grows, and the panel at the top left shows what to aim for next.'] : []), 'Dig, build and explore an endless world. Use Spawn to drop in food, critters or water and see what happens.', 'Tap any ant, creature or tile with Look to learn about it.']);
}
function enterGame() {
  if (typeof bushTidyFlowers === 'function') bushTidyFlowers();
  if (typeof flowerDedupe === 'function') flowerDedupe();
  closeModal(); $('hud').classList.remove('hidden'); buildTools(); tool = 'look'; refreshTools(); updateHud(true); applySideGating();
  if (typeof siteRender === 'function') { if (S.site === 'pick') siteBegin(); else siteRender(); }
  if (S.mode === 'campaign' && !S.chBase) beginChapter();
}
function continueGame() { continueNewest(); }
function toastless(m) { modal(`<div class="card"><p>${esc(m)}</p><div class="row2"><button class="btn" onclick="titleScreen()">OK</button></div></div>`); }
function challengeScreen() {
  const b = bests();
  modal(`<div class="card"><button class="close" onclick="titleScreen()" aria-label="Back">×</button><div class="sub">Challenges</div><h2>Test your colony</h2>
    ${CHALLENGES.map(c => `<button class="chal" onclick="playChallenge('${c.id}')"><div><b>${c.title}</b><br>${c.desc}</div><span class="st">${'★'.repeat(b[c.id] || 0)}${'☆'.repeat(3 - (b[c.id] || 0))}</span></button>`).join('')}
    </div>`, { pause: false });
}
function helpScreen() {
  modal(`<div class="card"><button class="close" onclick="${S && !S.demo ? 'closeModal()' : 'titleScreen()'}" aria-label="Close">×</button><div class="sub">How to play</div><h2>You are the colony</h2>
  <p>Ants decide for themselves who goes where. You guide them: mark where to dig, paint rooms, set jobs and rally soldiers.</p>
  <h3>Moving around</h3><p><b>Phone or tablet:</b> drag with one finger to move, pinch to zoom. With a tool picked, tap marks one square. Turn on <b>Box</b> to drag out a whole block, <b>Draw</b> to mark every square you touch, or <b>Erase</b> to take marks away. Two fingers always move the view.<br><b>Computer:</b> drag with the right mouse button or use WASD or the arrow keys (hold Shift to go fast); scroll to zoom. Space pauses.</p><p><b>Quick actions:</b> right-click anywhere (or press and hold in Look mode on a touch screen) for a menu of what you can do right there: dig, wall, make a room, build, rally soldiers, and more.</p>
  <h3>Tools</h3><p><b>Dig</b> marks soil for diggers; tap or drag over a marked square to unmark it (works for Wall and Rooms too). <b>Wall</b> fills open space with packed soil, above or below ground: seal off tunnels you don't need, slow floods, block raiders, and brace soaked ceilings so they don't cave in. <b>Rooms</b> paints chambers; paint into solid soil and it gets dug out. <b>Rally</b> sends soldiers to a spot. <b>Build</b> places gates, barricades, chimneys, bridges and more, plus decorations under Decor. <b>Erase</b> removes marks and rooms. <b>Brush</b> switches between 1, 2 and 3 tile brushes.</p>
  <h3>The bottom bar</h3><p>Tools sit on the left of the bar and screens on the right. On smaller screens, whatever doesn't fit folds into <b>More</b>. In a "Grow as you go" sandbox, new tools and screens appear as your colony grows, and the panel at the top left shows what your colony needs to reach its next tier. <b>Colony</b> shows stores and lets you customize your banner, ant looks and queen traits. <b>Jobs</b> sets how many workers forage, dig, nurse and haul, and how many soldiers and other castes to raise. <b>Discover</b> spends research on new abilities. <b>Records</b> shows your tier, milestones, graphs and famous ants. <b>Trails</b> switches map views: trails, traffic, wet soil, danger and room use.</p>
  <h3>Growing up</h3><p>Your colony climbs 10 tiers, from Founding to Supercolony. Each tier opens the way to new rooms, buildings, discoveries and decorations. Rooms and buildings arrive one at a time, at least two days apart. Milestones along the way give research.</p>
  <h3>Weather and soil</h3><p>Rain soaks into the soil before it floods. Soaked soil over a tunnel can cave in: build a wall nearby, or a door-head gate at the entrance. Tree roots can't be dug, but tunnels beside them never collapse.</p>
  <h3>What's what</h3><p>Stored food shows inside rooms as small pictures: ${['s', 'p', 'e', 'f'].map(c => `<img src="${itemIcon(c)}" alt="" style="width:18px;height:18px;vertical-align:-4px"> ${ITEM[c]}`).join(' · ')}. The same pictures sit next to the counters at the top. Tap any room to see exactly what it holds. The royal chamber keeps a small pantry so the queen never goes hungry.</p><h3>Keyboard</h3><p>Space pause · 1, 2, 3, 4 speed (4 is 8×) · L or Esc look · G dig · F wall · R rooms · J jobs · K discover · T map views · H home (the queen) · P photo · WASD or arrows move, Shift to go fast · + and − zoom.</p><h3>Saving</h3><p>Menu → Save game puts your colony in one of 3 slots; the game also autosaves every in-game day. When you're signed in, saves follow you to your other devices. Use Export to keep a backup file.</p>
  <h3>Keeping ants alive</h3><p>Adults need sugar. Larvae need protein (meat, seeds or fungus). Food spoils, so balance hunting and gathering. Carry the dead to a midden or ants get sick. Winter comes every 24 days: stock up.</p>
  <h3>Life cycle</h3><p>Egg → larva → pupa → adult. Nurses feed larvae; well-fed larvae can become soldiers. Ants grow old and die, so the queen must keep laying.</p>
  <div class="row2"><button class="btn sun" onclick="${S && !S.demo ? 'closeModal()' : 'titleScreen()'}">Got it</button></div></div>`, { dismiss: true });
}
function showDialog(title, sub, lines) {
  let i = 0;
  const pip = `<svg viewBox="0 0 64 64" width="52" height="52"><ellipse cx="22" cy="40" rx="13" ry="10" fill="${antColorCfg()}"/><circle cx="38" cy="34" r="5" fill="${antColorCfg()}"/><circle cx="48" cy="28" r="8" fill="${antColorCfg()}"/><circle cx="51" cy="26" r="2.6" fill="#fff"/><circle cx="52" cy="26" r="1.3" fill="#111"/><path d="M52 20q4-10 9-8M48 20q0-10 4-12" stroke="${antColorCfg()}" stroke-width="2" fill="none"/><path d="M30 44l-4 12M36 40l2 12M24 48l-8 8" stroke="${antColorCfg()}" stroke-width="2.5"/></svg>`;
  const render = () => modal(`<div class="card"><div class="sub">${esc(sub)}</div><h2>${esc(title)}</h2>
    <div class="guide" style="margin-top:12px"><div class="av">${pip}</div><div class="bubble">${esc(lines[i])}</div></div>
    <div class="row2"><button class="btn sun" id="dlgNext">${i < lines.length - 1 ? 'Next' : 'Let\'s go'}</button></div></div>`);
  render();
  const bind = () => $('dlgNext').onclick = () => { i++; if (i >= lines.length) closeModal(); else { render(); bind(); } };
  bind();
}
function antColorCfg() { const t = TINTS.find(t => t.id === S.cfg.tint); return t && t.c ? t.c : S.sp.body; }
function openPedia(focus) {
  S.newFacts = 0;
  const cats = [...new Set(FACTS.map(f => f.cat))];
  let cat = focus ? FACT[focus]?.cat || 'All' : 'All';
  const render = () => {
    const list = FACTS.filter(f => cat === 'All' || f.cat === cat);
    modal(`<div class="card"><button class="close" onclick="closeModal()" aria-label="Close">×</button><div class="sub">Antpedia · ${S.facts.size} of ${FACTS.length} pages found</div><h2>Real ant science</h2>
      <div class="tabs">${['All', ...cats].map(c => `<button class="${c === cat ? 'on' : ''}" data-c="${c}">${c}</button>`).join('')}</div>
      ${list.map(f => S.facts.has(f.id) ? `<div class="fact ${f.id === focus ? 'hl' : ''}" id="f-${f.id}"><small>${f.cat}</small><h3 style="margin:2px 0 4px">${f.t}</h3><p>${f.x}</p></div>` : `<div class="fact lock"><small>${f.cat}</small><h3 style="margin:2px 0">Undiscovered page</h3><p>Keep playing to find it.</p></div>`).join('')}</div>`, { dismiss: true });
    $('modal').querySelectorAll('.tabs button').forEach(b => b.onclick = () => { cat = b.dataset.c; focus = null; render(); });
    if (focus) { const el = document.getElementById('f-' + focus); if (el) el.scrollIntoView({ block: 'center' }); }
  };
  render();
}
function colonyPanel() {
  const J = S.colony.jobs, t = S.tot, nW = workers().length, nS = fighters().length, y = S.yday;
  const sl = (k, n) => `<div class="sl"><label for="j-${k}">${n}</label><input type="range" id="j-${k}" min="0" max="100" value="${J[k]}" oninput="S.colony.jobs.${k}=+this.value;this.nextElementSibling.textContent=jobPct('${k}')"><b>${jobPct(k)}</b></div>`;
  const rc = S.roomCount;
  modal(`<div class="card"><button class="close" onclick="closeModal()" aria-label="Close">×</button><div class="sub">Colony</div><h2>${esc(S.colony.name)}</h2>
    <div class="stat">
      <div><b>${nW}</b>workers</div><div><b>${nS}</b>soldiers</div><div><b>${t.eggs}/${t.larvae}/${t.pupae}</b>eggs / larvae / pupae</div><div><b>${colonyHealthShown()}%</b>health</div>
      <div><b>${t.s}</b>sugar</div><div><b>${t.p}</b>meat</div><div><b>${t.e}</b>seeds</div><div><b>${t.f}</b>fungus</div>
    </div>
    <h3>Jobs and castes</h3><p style="font-size:14px">Choose how many workers forage, dig, nurse and haul, and how many soldiers and other castes to raise.</p>
    <button class="btn" onclick="jobsScreen()">Open Jobs</button>
    <h3>Logistics (yesterday)</h3>
    <div class="stat"><div><b>${y ? y.in : '–'}</b>food brought in</div><div><b>${y ? y.eat : '–'}</b>meals eaten</div><div><b>${y ? y.born : '–'}</b>ants born</div><div><b>${y ? y.died : '–'}</b>ants died</div></div>
    <h3>Rooms</h3><div class="stat">${Object.entries(ROOMS).filter(([k]) => k !== 'garden' || sm('fungus')).map(([k, r]) => `<div><b>${rc[k] || 0}</b>${r.name} tiles</div>`).join('')}</div>
    <h3>Young queens</h3><p style="font-size:14px">With 40+ workers you can raise winged queens. They need lots of protein and fly off on a warm spring or summer morning.</p>
    <button class="btn leaf" ${nW < 40 ? 'disabled' : ''} onclick="S.colony.royals+=4;toast('The next 4 eggs will be raised as young queens.','good');closeModal()">Raise young queens (${S.colony.royals} queued)</button>
    <h3>Customize</h3><input type="text" maxlength="28" value="${esc(S.colony.name)}" oninput="S.colony.name=this.value||'Colony'" aria-label="Colony name">
    <div class="row2"><button class="btn" onclick="bannerScreen()">Banner</button><button class="btn" onclick="looksScreen()">Ant looks</button><button class="btn" onclick="traitsScreen()">Queen traits (${(S.cfg.traits || []).length}/${traitSlots()})</button></div>
    <div class="row2" style="align-items:center"><span style="font-size:14px">Queen's name</span><input type="text" maxlength="18" value="${esc(S.cfg.queenName || '')}" placeholder="The queen" oninput="S.cfg.queenName=this.value.trim()||null;const q=queen();if(q)q.name=S.cfg.queenName||'The queen'" aria-label="Queen's name" style="max-width:200px"></div>
    <div class="row2">${TINTS.map(tn => `<button class="sw ${S.cfg.tint === tn.id ? 'on' : ''}" aria-label="${tn.name}" style="background:${tn.c || S.sp.body}" onclick="S.cfg.tint='${tn.id}';colonyPanel()"></button>`).join('')}</div>
  </div>`, { dismiss: true });
}
function lockedRoomsCount() { return Object.keys(ROOMS).filter(k => (k !== 'garden' || sm('fungus')) && (k !== 'glow' || hasTech('glow')) && !roomOK(k)).length; }
function jobPct(k) { const J = S.colony.jobs, tot = J.forage + J.dig + J.nurse + J.haul || 1; return Math.round(J[k] / tot * 100) + '%'; }
function menuScreen() {
  modal(`<div class="card"><button class="close" onclick="closeModal()" aria-label="Close">×</button><div class="sub">Paused</div><h2>Menu</h2>
    <div class="row2" style="flex-direction:column">
      <button class="btn sun" onclick="closeModal()">Resume</button>
      <button class="btn ghost" onclick="helpScreen()">How to play</button>
      ${S.mode !== 'challenge' ? '<button class="btn ghost" onclick="slotScreen(\'save\')">Save game</button>' : '<button class="btn ghost" onclick="playChallenge(S.chal.id)">Restart challenge</button>'}
      <button class="btn ghost" onclick="slotScreen('load')">Load game</button>
      <button class="btn ghost" onclick="saveGame();titleScreen()">Main menu</button>
    </div>
    ${typeof interfaceHTML === 'function' ? interfaceHTML() : ''}
    <h3>Graphics</h3><label style="display:flex;gap:8px;align-items:center;font-size:15px;margin:4px 0"><input type="checkbox" ${lightOn() ? 'checked' : ''} onchange="setLight(this.checked)"> Underground darkness and lights</label><label style="display:flex;gap:8px;align-items:center;font-size:15px;margin:4px 0"><input type="checkbox" ${barNumsOn() ? 'checked' : ''} onchange="setBarNums(this.checked)"> Show numbers on health bars</label><label style="display:flex;gap:8px;align-items:center;font-size:15px;margin:4px 0"><input type="checkbox" ${ideaOn('minimap', window.innerWidth > 640) ? 'checked' : ''} onchange="ideaSet('minimap', this.checked)"> Show the minimap</label><label style="display:flex;gap:8px;align-items:center;font-size:15px;margin:4px 0"><input type="checkbox" ${ideaOn('sfx', true) ? 'checked' : ''} onchange="ideaSet('sfx', this.checked)"> Sound effects and nature sounds</label><label style="display:flex;gap:8px;align-items:center;font-size:15px;margin:4px 0"><input type="checkbox" ${ideaOn('awaypause', true) ? 'checked' : ''} onchange="ideaSet('awaypause', this.checked)"> Pause when I leave the game</label><label style="display:flex;gap:8px;align-items:center;font-size:15px;margin:4px 0"><input type="checkbox" ${ideaOn('leafmenu', true) ? 'checked' : ''} onchange="ideaSet('leafmenu', this.checked)"> Leafy title screen</label><div class="row2" style="margin-top:6px"><button class="btn ghost" onclick="photoMode()">Take a photo (P)</button></div>
    <h3>Music</h3><div class="sl"><label for="musVol">Volume</label><input type="range" id="musVol" min="0" max="100" value="${Math.round(Music.vol * 100)}" oninput="Music.vol=this.value/100;Music.muted=false;saveMusicPrefs();applyVolume();this.nextElementSibling.textContent=this.value+'%'"><b>${Math.round(Music.vol * 100)}%</b></div>
    <p style="font-size:14px;margin:4px 0">${Music.track ? 'Now playing: ' + TRACK_NAMES[Music.track] : 'Music starts after your first tap.'}</p>
    <p style="font-size:13px;margin-top:12px">The game also autosaves every in-game day.</p></div>`, { dismiss: true });
}
function endGame(win, msg, stars) {
  if (S.over) return; S.over = true;
  Music.hold = win ? (S.mode === 'challenge' ? null : 'mating-flight') : 'game-over';
  if (win) playSting('goal-complete');
  musicUpdate(true);
  const st = S.stats;
  modal(`<div class="card"><div class="sub">${win ? 'Victory' : 'Game over'}</div><h2>${win ? 'Well done!' : 'The colony has fallen'}</h2><p>${esc(msg)}</p>
    ${stars ? `<p style="font-size:40px;color:#e89a00;margin:4px 0">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</p>` : ''}
    <div class="stat"><div><b>${S.day + 1}</b>days</div><div><b>${st.born}</b>ants born</div><div><b>${st.dug}</b>tiles dug</div><div><b>${st.kills}</b>creatures defeated</div><div><b>${S.facts.size}</b>Antpedia pages</div></div>
    <div class="row2">${S.mode === 'challenge' ? `<button class="btn sun" onclick="playChallenge('${S.chal.id}')">Try again</button><button class="btn ghost" onclick="challengeScreen()">Challenges</button>` : ''}${S.mode !== 'challenge' && !win ? '<button class="btn sun" onclick="S.over=false;slotScreen(\'load\')">Load a save</button>' : ''}<button class="btn ${S.mode === 'challenge' || !win ? 'ghost' : 'sun'}" onclick="titleScreen()">Main menu</button></div></div>`);
}

// keep panels that sit above the bottom dock clear of it, whatever its height (two rows on phones)
function syncDock() { const d = $('dock'); if (d && d.offsetHeight) document.documentElement.style.setProperty('--dockH', d.offsetHeight + 'px'); }
try { if (window.ResizeObserver && $('dock')) new ResizeObserver(syncDock).observe($('dock')); } catch (e) {}
window.addEventListener('resize', syncDock);

// ---------- top bar stats: framed groups of icon + big number + label, like a city builder ----------
const HUD_ICON = {};
function hudIcon(k) {
  if (HUD_ICON[k]) return HUD_ICON[k];
  if (CHIP_ITEM[k]) return (HUD_ICON[k] = itemIcon(CHIP_ITEM[k]));
  const cv2 = document.createElement('canvas'); cv2.width = cv2.height = 40; const g = cv2.getContext('2d');
  g.lineJoin = g.lineCap = 'round';
  const ant = (body, dark, headR, jaws) => {
    g.strokeStyle = dark; g.lineWidth = 1.6;
    for (const [x, a] of [[17, -0.5], [20, 0], [23, 0.5]]) for (const s of [1]) { g.beginPath(); g.moveTo(x, 22); g.lineTo(x + Math.sin(a) * 6 - 2, 27); g.lineTo(x + Math.sin(a) * 9 - 3, 32); g.stroke(); }
    const ell = (x, y, rx, ry, rot) => { const gr = g.createRadialGradient(x - rx * 0.3, y - ry * 0.4, 1, x, y, Math.max(rx, ry)); gr.addColorStop(0, body); gr.addColorStop(1, dark); g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, rx, ry, rot || 0, 0, 7); g.fill(); g.lineWidth = 1; g.strokeStyle = 'rgba(0,0,0,.55)'; g.stroke(); };
    ell(29, 21, 7.5, 5.5, 0.15); ell(20, 20, 5, 3.4, -0.1); ell(10.5 - headR * 0.2, 18, headR, headR * 0.85);
    g.strokeStyle = dark; g.lineWidth = 1.3; g.beginPath(); g.moveTo(8, 14); g.quadraticCurveTo(6, 7, 2, 6); g.stroke();
    if (jaws) { g.lineWidth = 1.8; g.beginPath(); g.moveTo(5, 20); g.quadraticCurveTo(1, 22, 2, 25); g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.arc(28, 18.5, 1.6, 0, 7); g.arc(9, 15.5, 1.1, 0, 7); g.fill();
  };
  if (k === 'Workers') ant('#d9a066', '#6b3f1d', 5);
  else if (k === 'Soldiers') ant('#e2685a', '#5a1810', 7, true);
  else if (k === 'Brood') {
    const gr = g.createLinearGradient(0, 8, 0, 34); gr.addColorStop(0, '#fffaf0'); gr.addColorStop(1, '#d8c7a6');
    g.strokeStyle = gr; g.lineWidth = 9; g.beginPath(); g.arc(17, 21, 9, -0.6, Math.PI * 1.25); g.stroke();
    g.strokeStyle = 'rgba(120,95,60,.45)'; g.lineWidth = 1; for (let a = -0.3; a < 3.9; a += 0.55) { g.beginPath(); g.moveTo(17 + Math.cos(a) * 5, 21 + Math.sin(a) * 5); g.lineTo(17 + Math.cos(a) * 13, 21 + Math.sin(a) * 13); g.stroke(); }
    g.fillStyle = '#fff6e2'; g.strokeStyle = 'rgba(120,95,60,.6)'; g.beginPath(); g.ellipse(32, 29, 4.2, 5.6, 0.4, 0, 7); g.fill(); g.stroke();
  } else if (k === 'Research') {
    g.fillStyle = '#7fbf4d'; g.beginPath(); g.moveTo(6, 32); g.quadraticCurveTo(4, 12, 24, 8); g.quadraticCurveTo(26, 28, 6, 32); g.fill(); g.strokeStyle = '#3c6e1f'; g.lineWidth = 1.2; g.stroke(); g.beginPath(); g.moveTo(7, 31); g.lineTo(21, 12); g.stroke();
    g.lineWidth = 3.4; g.strokeStyle = '#8a5a2b'; g.beginPath(); g.moveTo(29, 29); g.lineTo(36, 36); g.stroke();
    g.fillStyle = 'rgba(190,230,255,.45)'; g.strokeStyle = '#e8c06a'; g.lineWidth = 2.6; g.beginPath(); g.arc(24, 23, 8, 0, 7); g.fill(); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.arc(21, 20, 2, 0, 7); g.fill();
  } else if (k === 'Health') {
    const gr = g.createLinearGradient(0, 6, 0, 34); gr.addColorStop(0, '#ff8a80'); gr.addColorStop(1, '#c62828');
    g.fillStyle = gr; g.beginPath(); g.moveTo(20, 34); g.bezierCurveTo(4, 24, 2, 14, 8, 9); g.bezierCurveTo(13, 5, 18, 8, 20, 12); g.bezierCurveTo(22, 8, 27, 5, 32, 9); g.bezierCurveTo(38, 14, 36, 24, 20, 34); g.fill();
    g.strokeStyle = 'rgba(80,0,0,.6)'; g.lineWidth = 1.2; g.stroke(); g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.ellipse(12, 13, 3, 2, -0.6, 0, 7); g.fill();
  }
  HUD_CV[k] = cv2; return (HUD_ICON[k] = cv2.toDataURL());
}
const HUD_CV = {};
function hudCanvas(k) { if (!HUD_CV[k]) hudIcon(k); return HUD_CV[k]; }
const STAT_TIP = { Workers: 'Workers: adult ants that dig, forage, nurse and build.', Soldiers: 'Soldiers: big-headed ants that guard the nest and fight raiders. Supermajors count too.', Brood: 'Brood: eggs, larvae and cocoons. Tomorrow\'s ants.', Research: 'Research: points earned from discoveries. Spend them in Discoveries.', Health: 'Colony health: how clean the nest is and how well fed the ants are. Tap to see why.' };
let statHist = [];
function foodCap() {
  let cap = 0; if (!S.rooms) return 0;
  for (const r of S.rooms.values()) { const R_ = ROOMS[r]; if (R_ && R_.cap && /[spef]/.test(R_.holds)) cap += R_.cap; }
  return cap;
}
function renderStats(nW, nS, t) {
  const vals = { Workers: nW, Soldiers: nS, Brood: S.brood.length, Sugar: t.s, Meat: t.p, Seeds: t.e, Fungus: t.f, Research: Math.floor(S.research) };
  // trend: compare with about a third of a day ago
  if (!statHist.length || S.t - statHist[statHist.length - 1].t > 10 || statHist[statHist.length - 1].t > S.t) { if (statHist.length && statHist[statHist.length - 1].t > S.t) statHist = []; statHist.push({ t: S.t, v: { ...vals } }); if (statHist.length > 8) statHist.shift(); }
  const old = statHist.find(h => S.t - h.t <= 55) || statHist[0];
  const hv = colonyHealthShown(), food = t.s + t.p + t.e + t.f, cap = foodCap(), third = sm('fungus') ? 'Fungus' : 'Seeds';
  const tiles = [['Population', [['Workers', 'Workers'], ['Soldiers', 'Soldiers'], ['Brood', 'Brood']]],
    ['Food stores', [['Sugar', 'Sugar', t.s + t.f < 3], ['Meat', 'Meat', t.p + t.e + t.f < 2 && t.larvae], [third, third]]],
    ['Colony', [...(lateOn() ? [['Research', 'Research']] : []), ['Health', 'Colony health', hv < 50]]]];
  const el = $('chips'), shape = tiles.map(g => g[1].map(x => x[0]).join(',')).join('|');
  if (el._shape !== shape) { // build the frame once; afterwards only the numbers change, so taps never land on a vanishing element
    el._shape = shape;
    el.innerHTML = tiles.map(([gname, list]) => `<div class="sgrp"><h5>${gname}${gname === 'Food stores' ? '<span class="cap"></span>' : ''}</h5><div class="srow">${list.map(([k, label]) => `<div class="stat" data-k="${k}" title="${esc(k === 'Health' ? STAT_TIP.Health : CHIP_TIP[k] || STAT_TIP[k] || k)}"${k === 'Health' ? ' role="button" onclick="healthWhy()"' : ''}><span class="well"><img src="${hudIcon(k)}" alt=""></span><span class="sv"><b></b><em class="tr"></em><i>${label}</i>${k === 'Health' ? '<span class="mbar"><span></span></span>' : ''}</span></div>`).join('')}</div></div>`).join('');
  }
  const set = (n, prop, v) => { if (n && n[prop] !== v) n[prop] = v; };
  for (const [, list] of tiles) for (const [k, , warn] of list) {
    const st = el.querySelector(`.stat[data-k="${k}"]`); if (!st) continue;
    const v = k === 'Health' ? hv : vals[k], d = k === 'Health' || !old ? 0 : v - old.v[k];
    set(st.querySelector('b'), 'innerHTML', k === 'Health' ? v + '<small>%</small>' : v.toLocaleString('en-US'));
    const tr = st.querySelector('.tr'); set(tr, 'textContent', d ? (d > 0 ? '▲' : '▼') + Math.abs(d) : ''); set(tr, 'className', 'tr' + (d > 0 ? ' up' : d < 0 ? ' dn' : ''));
    set(st, 'className', 'stat' + (warn ? ' warn' : ''));
    if (k === 'Health') { const m = st.querySelector('.mbar span'); m.style.width = hv + '%'; m.style.background = hv > 60 ? '#6fd36b' : hv > 35 ? '#ffb547' : '#ff6b5b'; }
  }
  const cp = el.querySelector('.cap');
  if (cp) { const h = cap ? `${food}<span>/${cap}</span><span class="cbar"><span style="width:${Math.min(100, 100 * food / cap).toFixed(0)}%"></span></span>` : 'no larder';
    set(cp, 'innerHTML', h); set(cp, 'className', 'cap' + (!cap || food >= cap ? ' full' : '')); set(cp, 'title', cap ? 'Food stored / room in your larders, granaries and vaults' : 'Build a larder so ants can store food'); }
}
// the Health shown to the player: nest cleanliness, but also how well fed the adults are
const CHIP_ITEM = { Sugar: 's', Meat: 'p', Seeds: 'e', Fungus: 'f' };
const CHIP_TIP = { Sugar: 'Sugar: honeydew and nectar, the amber drops in your larders. Adults eat it.', Meat: 'Meat: bits of insects, the pink chunks in your larders. Larvae need it to grow.', Seeds: 'Seeds: stored in larders and granaries. They never spoil.', Fungus: 'Fungus: grown in gardens. It never spoils.' };
function healthWhy() {
  const ad = S.ants.filter(a => !a.dead && a.caste !== 'alate'), hungry = ad.filter(a => a.hunger <= 20).length, clean = Math.round(S.colony.health), out = [];
  if (hungry && 100 * (ad.length - hungry) / ad.length < clean) out.push(hungry + ' of ' + ad.length + ' ants are hungry. Bring in more food (Jobs: more foragers).');
  if (clean < 100) out.push(S.badN ? 'Nest cleanliness ' + clean + '%: ' + S.badN + ' bits of trash or dead ants are lying in the nest. ' + (S.roomCount && S.roomCount.midden ? (S.midFree > 0 ? 'Your midden has space; it can take time to tidy.' : 'Your midden is full. Make it bigger.') : 'Build a midden room so ants have somewhere to put it.') : 'Nest cleanliness ' + clean + '% and recovering. Air chimneys speed this up.');
  toast(out.length ? out.join(' ') : 'The colony is healthy: everyone is fed and the nest is clean.', out.length ? 'bad' : 'good');
}
function colonyHealthShown() {
  const ad = S.ants.filter(a => !a.dead && a.caste !== 'alate'); if (!ad.length) return Math.round(S.colony.health);
  const fed = 100 * ad.filter(a => a.hunger > 20).length / ad.length;
  return Math.round(Math.min(S.colony.health, fed));
}
