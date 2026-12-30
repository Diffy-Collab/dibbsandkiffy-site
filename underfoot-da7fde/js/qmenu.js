// Quick action menu: right-click (or long-press on a touch screen) anywhere for the things you can do right there.
'use strict';
let QM = null;
function qmClose() { const m = $('qmenu'); if (m) m.classList.add('hidden'); QM = null; }
// run a tool once on one tile without changing the player's selected tool
function qmDo(t, fn, opts = {}) {
  const save = [tool, roomType, buildType, spawnType, brush, paintSet, strokeErase];
  tool = t; brush = 1; paintSet = null; strokeErase = opts.erase ?? null;
  if (opts.room) roomType = opts.room; if (opts.build) buildType = opts.build; if (opts.spawn) spawnType = opts.spawn;
  try { fn(); } finally { [tool, roomType, buildType, spawnType, brush, paintSet, strokeErase] = save; }
  if (S.roomsDirty) { S.roomsDirty = false; computeRoomLabels(); colonyTick(); }
  computeDigReach(); qmClose();
}
function qmItems(x, y, wx, wy) {
  const k = K(x, y), t = getT(x, y), under = y >= surf(x), hidden = under && !seen(x, y), room = S.rooms.get(k), out = [];
  const ant = S.ants.find(a => Math.abs(a.px + 0.5 - wx) < 0.8 && Math.abs(a.py + 0.5 - wy) < 0.8);
  const cre = S.ents.find(e => e.def && !e.dead && Math.hypot(e.px + 0.5 - wx, e.py + 0.5 - wy) < 0.6 + csz(e) * 0.4);
  const title = ant ? (ant.caste === 'queen' ? 'The queen' : antName(ant) + ' (' + (ant.caste === 'worker' ? 'worker' : ant.caste === 'soldier' ? 'soldier' : CASTES[ant.caste] ? CASTES[ant.caste].name.toLowerCase() : ant.caste) + ')') : cre ? cre.def.name : room ? ROOMS[room].name : hidden ? 'Unexplored ground' : TNAME[t];
  out.push(['Look closer', () => { qmClose(); pickAt(wx, wy); }]);
  if (siteFounding() && y < surf(x) + 3 && (S.site === 'scout' || (S.stats.dug || 0) < 2)) out.push(['Queen: nest here', () => { qmClose(); siteOverride(x); }]);
  if (cre && uiOK('flag') && (cre.def.hostile || cre.def.prey)) out.push([cre.def.hostile ? 'Send soldiers to attack' : 'Send soldiers to hunt', () => { plantFlag(cre.x, cre.y, cre); qmClose(); }]);
  if (S.digs.has(k) || S.chews.has(k)) out.push(['Cancel digging here', () => qmDo('dig', () => applyOne(x, y), { erase: true })]);
  else if (hidden || (DIGT[t] && under)) out.push(['Dig here', () => qmDo('dig', () => applyOne(x, y))]);
  else if ((t === T.ROCK || t === T.TROOT) && under && hasTech('chewer')) out.push([t === T.TROOT ? 'Chew through this root' : 'Chew through this rock', () => qmDo('dig', () => applyOne(x, y))]);
  if (!uiOK('fill')) {} else if (S.fills.has(k)) out.push(['Cancel wall here', () => qmDo('fill', () => applyOne(x, y), { erase: true })]);
  else if ((t === T.AIR || t === T.WATER) && under) out.push(['Wall up this spot', () => qmDo('fill', () => applyOne(x, y))]);
  if (room) out.push(['Remove the ' + ROOMS[room].name.toLowerCase(), () => qmDo('room', () => applyOne(x, y), { erase: true, room })]);
  if (planAt(k) !== undefined) out.push(['Remove this ' + ROOMS[planAt(k)].name.toLowerCase() + ' plan', () => { planRemove(k); qmClose(); }]);
  if (uiOK('room') && under && (t === T.AIR || DIGT[t]) && t !== T.WATER) {
    const rooms = Object.entries(ROOMS).filter(([r]) => r !== room && roomOK(r) && (r !== 'garden' || sm('fungus')) && (r !== 'glow' || hasTech('glow')));
    if (rooms.length) out.push(['Make a room here', rooms.map(([r, R]) => [R.name + (q => q ? ` (${q.have} of ${q.want})` : '')(roomAdvice(r)), () => qmDo('room', () => applyOne(x, y), { room: r }), R.col])]);
  }
  const builds = Object.entries(BUILDS).filter(([b, B]) => b !== 'rm' && (!B[1] || hasTech(B[1])) && buildOK(b));
  if (builds.length && uiOK('build')) out.push(['Build here', builds.map(([b, B]) => [B[0], () => qmDo('build', () => { if (buildTap()) buildTapAt(x, y); else applyBuild(x, y, false); }, { build: b })])]);
  if (!uiOK('flag')) {} else if ((sqInit(), S.squads.some(s => s.flag && s.flag.on === undefined && dist(s.flag.x, s.flag.y, x, y) < 2))) out.push(['Remove the rally flag', () => { const o = S.sqSel; S.sqSel = 3; sqRemoveNear(x, y, null); S.sqSel = o; qmClose(); }]);
  else out.push(['Rally ' + sqLabel(sqIds()).replace('All squads', 'all squads') + ' here', () => { plantFlag(x, y, null); qmClose(); }]);
  if (S.digs.has(k) || S.fills.has(k) || S.hw.has(k) || S.lift.has(k) || room) out.push(['Erase all marks here', () => qmDo('erase', () => applyOne(x, y))]);
  if (S.mode === 'sandbox' && !S.near) { // no conjuring food in Neighbors
    const sp = [['flower', 'Flower'], ['carcass', 'Dead beetle'], ['seeds', 'Seeds'], ['aphids', 'Aphids'], ['caterpillar', 'Caterpillar'], ['butterfly', 'Butterfly'], ['worm', 'Earthworm'], ['spider', 'Spider'], ['ladybug', 'Ladybug'], ['centipede', 'Centipede'], ['antlion', 'Antlion'], ['raider', 'Red raiders'], ['water', 'Water'], ['rock', 'Rock']];
    out.push(['Spawn here', sp.map(([s, n]) => [n, () => qmDo('spawn', () => { if (s === 'worm') { if (DIGT[getT(x, y)] || getT(x, y) === T.AIR) { const c = mkCreature('worm', x, y, { trail: [], dir: 1, think: 0, found: true }); for (let i = 0; i < 36; i++) c.trail.push([x + 0.5 - i * 0.12, y + 0.5]); } } else tapTool(x, y); }, { spawn: s })])]);
  }
  out.push(['Center the view here', () => { cam.x = wx; cam.y = wy; qmClose(); }]);
  return { title, items: out };
}
function qmOpen(sx, sy, wx, wy) {
  const x = Math.floor(wx), y = Math.floor(wy);
  QM = { sx, sy, x, y, wx, wy, ...qmItems(x, y, wx, wy) }; qmRender(QM.items, QM.title);
}
function qmRender(items, title, back) {
  let m = $('qmenu');
  if (!m) { m = document.createElement('div'); m.id = 'qmenu'; m.className = 'panel'; m.setAttribute('role', 'menu'); document.body.append(m); }
  m.innerHTML = `<div class="qmt">${back ? '<button class="qmb" aria-label="Back">‹</button>' : ''}${esc(title)}</div>` + items.map((it, i) => `<button class="qmi" role="menuitem" data-i="${i}">${it[2] ? `<i style="background:${it[2]}"></i>` : ''}${esc(it[0])}${Array.isArray(it[1]) ? '<span>›</span>' : ''}</button>`).join('');
  m.classList.remove('hidden');
  m.querySelectorAll('.qmi').forEach(b => b.onclick = ev => { ev.stopPropagation(); const it = items[+b.dataset.i]; if (Array.isArray(it[1])) qmRender(it[1], it[0], true); else it[1](); });
  const bb = m.querySelector('.qmb'); if (bb) bb.onclick = ev => { ev.stopPropagation(); qmRender(QM.items, QM.title); };
  // keep it on screen
  const r = m.getBoundingClientRect(), W = innerWidth, H = innerHeight;
  m.style.left = Math.max(6, Math.min(QM.sx + 6, W - r.width - 6)) + 'px'; m.style.top = Math.max(6, Math.min(QM.sy + 6, H - r.height - 6)) + 'px';
  const f = m.querySelector('.qmi'); if (f) f.focus({ preventScroll: true });
}
addEventListener('pointerdown', e => { const m = $('qmenu'); if (m && !m.classList.contains('hidden') && !m.contains(e.target)) qmClose(); }, true);
addEventListener('keydown', e => { if (e.key === 'Escape' && QM) qmClose(); });
addEventListener('wheel', () => { if (QM) qmClose(); }, { passive: true });
