// main.js — game loop, input, boot
'use strict';
const STEP = 1 / 30;
let lastT = performance.now(), acc = 0;
const keys = new Set();

function frame(now) {
  const dt = Math.min(0.1, (now - lastT) / 1000); lastT = now;
  if (S && !S.paused && !S.over && !mtHeld()) {
    acc += dt * S.speed * (ideaOn('slow', false) ? 0.6 : 1); let n = 0;
    while (acc >= STEP && n < 16) { simStep(STEP); acc -= STEP; n++; }
    if (S.demo && tod() > 0.5) S.t -= DAY * 0.4;
    if (n >= 16) acc = 0;
  }
  if (S) {
    const pan = 28 / Math.sqrt(cam.z / 10) * dt * (keys.has('shift') ? 3.5 : 1); // hold Shift to scroll fast
    if (keys.has('a') || keys.has('arrowleft')) cam.x -= pan; if (keys.has('d') || keys.has('arrowright')) cam.x += pan;
    if (keys.has('w') || keys.has('arrowup')) cam.y -= pan; if (keys.has('s') || keys.has('arrowdown')) cam.y += pan;
    if (S.demo) { cam.x += dt * 1.2; }
    try { draw(); } catch (e) { console.error(e); }
    updateHud();
    musicUpdate();
  }
  requestAnimationFrame(frame);
}

// ---------- demo behind the title ----------
function startDemo() {
  if (S && S.demo) return;
  startGame({ name: 'Demo', species: 'garden', tint: 'natural', diff: 'relaxed', seed: 4242, start: 'colony', mode: 'sandbox', peaceful: true, workers: 18, food: 3 }, { demo: true });
  S.demo = true; S.speed = 3;
  const h = S.home, s = surf(h.x);
  for (let x = h.x - 14; x <= h.x + 14; x++) S.digs.add(K(x, s + 12));
  for (let y = s + 9; y <= s + 12; y++) S.digs.add(K(h.x, y));
  S.t = DAY * 0.15; reveal(h.x, s + 6, 30);
  cam.z = 15; cam.x = h.x; cam.y = s + 2;
}
function stopDemo() { if (S && S.demo) S.demo = false; }

// ---------- tools ----------
let paintSet = null;
function applyTool(x, y) {
  for (let j = 0; j < brush; j++) for (let i = 0; i < brush; i++) applyOne(x + i, y + j);
}
let strokeErase = null;
function applyOne(x, y) {
  const k = K(x, y);
  if (paintSet) { if (paintSet.has(k)) return; paintSet.add(k); }
  const t = getT(x, y);
  if (tool === 'dye') { dyeMark(x, y); return; }
  // the first square of a stroke decides: start on a marked square and the stroke unmarks
  if (tool === 'build') { if (strokeErase === null) strokeErase = buildType !== 'rm' && ((buildType === 'hw' && S.hw.has(k)) || (buildType === 'pebble' && S.pebbles.has(k)) || (buildType === 'carton' && S.cartons && S.cartons.has(k)) || (buildType === 'bridge' && S.bridges.has(k)) || (buildType === 'awning' && S.awnings.has(k))); applyBuild(x, y, strokeErase); return; }
  if (strokeErase === null) strokeErase = tool === 'dig' ? (S.digs.has(k) || S.chews.has(k)) : tool === 'fill' ? S.fills.has(k) : tool === 'room' ? S.rooms.get(k) === roomType || planAt(k) === roomType : false;
  if (strokeErase) {
    if (tool === 'dig') { if (S.digs.delete(k)) planDel(k); S.chews.delete(k); } else if (tool === 'fill') S.fills.delete(k); // no dig, no room plan: the two always go together
    else if (tool === 'room' && planAt(k) !== undefined && (touchRub || planAt(k) === roomType)) { planDel(k); if (t !== T.AIR) S.digs.delete(k); dirtyTile(x, y); }
    else if (tool === 'room' && S.rooms.has(k) && (touchRub || S.rooms.get(k) === roomType)) { S.rooms.delete(k); if (getT(x, y) !== T.AIR) S.digs.delete(k); dirtyTile(x, y); S.roomsDirty = true; }
    return;
  }
  const hidden = y >= surf(x) && !seen(x, y);
  if (tool === 'dig' && hidden) { if (S.qDigs) sitePlayerDug(); S.digs.add(k); S.fills.delete(k); return; } // unexplored: mark it anyway, diggers find out what's there
  if (tool === 'dig' && (t === T.ROCK || t === T.TROOT) && hasTech('chewer') && y >= surf(x)) { reveal(x, y, 0); if (rockShut(k, x, y)) return; S.chews.add(k); if (!S.chewTip) { S.chewTip = 1; toast(S.ants.some(a => a.caste === 'chewer') ? 'Rock-chewers will chew through marked rock that touches a tunnel.' : 'Marked. You have no Rock-chewers yet, so the next young ant to hatch will be one. They chew rock that touches a tunnel.', 'fact'); } return; }
  if ((tool === 'dig' || tool === 'room') && SOLID[t] && !DIGT[t] && y >= surf(x)) { // rock: reveal it so the player sees why
    reveal(x, y, 0); if (paintSet && !paintSet.rock) { paintSet.rock = 1; addFx(x, y, t === T.TROOT ? 'root!' : 'rock!', '#ff9a9a'); }
    if (t === T.TROOT) { if (!S.rootTip) { S.rootTip = 1; toast('That\'s a tree root. Ants can\'t dig through roots, so tunnel around them. Roots hold the soil, so tunnels beside them never cave in.', 'fact'); unlock('roots'); } }
    else if (!S.rockTip) { S.rockTip = 1; toast('That\'s rock. Ants can\'t dig through it, so tunnel around it.', 'bad'); }
    if (tool === 'dig') return;
  }
  if (tool === 'dig') { if (DIGT[t] && (y > -40 || skyIn(x, y))) { if (S.qDigs) sitePlayerDug(); S.digs.add(k); S.fills.delete(k); } }
  else if (tool === 'fill') { if ((t === T.AIR || t === T.WATER || t === T.LEAF) && !S.ants.some(a => a.caste === 'queen' && a.x === x && a.y === y)) { S.fills.add(k); S.digs.delete(k); } }
  else if (tool === 'erase') { flagsDown(S.squads ? S.squads.map((q, i) => i).filter(i => S.squads[i].flag && S.squads[i].flag.on === undefined && flagHit(S.squads[i].flag, x + 0.5, y + 0.5)) : []); S.digs.delete(k); S.fills.delete(k); S.chews.delete(k); S.hw.delete(k); S.lift.delete(k); if (typeof planDel === 'function') planDel(k); if (S.rooms.delete(k)) { dirtyTile(x, y); S.roomsDirty = true; } }
  else if (tool === 'room') {
    if (y < surf(x) && !skyIn(x, y)) return;
    if (t !== T.AIR && !DIGT[t]) return;
    if (t === T.WATER) return;
    if (S.rooms.get(k) === roomType) return;
    if (planAt(k) === roomType) { if (t !== T.AIR) S.digs.add(k); return; }
    S.fills.delete(k);
    if (typeof planSet === 'function') { if (S.rooms.delete(k)) { dirtyTile(x, y); S.roomsDirty = true; } planSet(k, roomType); } // a plan: it becomes a working room once dug, big enough and set up
    else { S.rooms.set(k, roomType); dirtyTile(x, y); S.roomsDirty = true; }
    if (t !== T.AIR) S.digs.add(k);
  }
}
function dirtyTile(x, y) { markTile(x, y); }
function tapTool(x, y) {
  if (tool === 'flag') {
    const cre = creatureAtPoint(x + 0.5, y + 0.5);
    if (!sqRemoveNear(x, y, cre)) plantFlag(x, y, cre);
  } else if (tool === 'build') { buildTapAt(x, y);
  } else if (tool === 'spawn') {
    const t = getT(x, y);
    if (spawnType === 'water') { for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) addWater(x + i - 1, y + j - 1, 1); return; }
    if (spawnType === 'rock') { if (t === T.AIR || DIGT[t]) setT(x, y, T.ROCK); return; }
    if (t !== T.AIR && t !== T.LEAF && spawnType !== 'antlion') { toast('Pick an open spot.'); return; }
    if (spawnType !== 'ladybug' && spawnType !== 'butterfly' && spawnType !== 'antlion' && t === T.AIR) { while (y < y + 60 && !SOLID[getT(x, y + 1)] && getT(x, y + 1) !== T.WATER && getT(x, y + 1) !== T.LEAF) y++; } // land on the ground
    if (['flower', 'carcass', 'seeds', 'aphids'].includes(spawnType)) { if (!mkFood(spawnType, x, y, { found: true, ...(spawnType === 'aphids' ? { n: 6 } : {}) })) toast('Too close to another flower or a bush. Try a little further along.'); }
    else if (spawnType === 'raider') { for (let i = 0; i < 5; i++) mkCreature('raider', x, y, { nestX: x, found: true, think: i * 0.5 }); unlock('rival'); }
    else mkCreature(spawnType, x, y, { found: true });
  }
}

// ---------- pointer input ----------
const ptrs = new Map();
let gesture = null;
function worldAt(sx, sy) { return { x: (sx - CW / 2) / cam.z + cam.x, y: (sy - CHh / 2) / cam.z + cam.y }; }
function zoomAt(sx, sy, nz) {
  nz = photoOn ? clamp(nz, PZ[0], PZ[1]) : clamp(nz, 5, TOUCH ? 64 : 96);
  const w = worldAt(sx, sy); if (nz !== cam.z) window.zoomT = performance.now(); cam.z = nz;
  cam.x = w.x - (sx - CW / 2) / nz; cam.y = w.y - (sy - CHh / 2) / nz;
}
function initInput() {
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('pointerdown', e => {
    if (!S || S.demo) return;
    if (e.button === 0 && ptrs.size === 0 && typeof offArrowAt === 'function') { const r0 = cv.getBoundingClientRect(), oa = offArrowAt(e.clientX - r0.left, e.clientY - r0.top); if (oa) { glideCam(oa.ant.px + 0.5, oa.ant.py + 0.5); if (typeof sfx === 'function') try { sfx('tap'); } catch (er) {} return; } }
    cv.setPointerCapture(e.pointerId);
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY });
    if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()];
      gesture = { type: 'pinch', d: Math.hypot(a.x - b.x, a.y - b.y), z: cam.z, cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 };
      strokeCancel(); paintSet = null; return; // a second finger always means: move the view, and take back what the first one drew
    }
    if (ptrs.size > 2) return;
    const panMode = tool === 'look' || S.site === 'pick' || e.button === 1 || e.button === 2;
    gesture = { type: panMode ? 'pan' : (tool === 'flag' || tool === 'spawn' || (tool === 'build' && buildTap())) ? 'tap' : 'paint', moved: false, lx: e.clientX, ly: e.clientY };
    if (e.pointerType !== 'mouse' && tool === 'look') { const g0 = gesture, cx0 = e.clientX, cy0 = e.clientY; g0.lp = setTimeout(() => { if (gesture === g0 && !g0.moved && ptrs.size === 1) { g0.lpDone = true; const w = worldAt(cx0, cy0); qmOpen(cx0, cy0, w.x, w.y); } }, 550); } // press and hold: quick actions
    gesture.touch = e.pointerType === 'touch';
    if (gesture.type === 'paint' && gesture.touch && boxOn()) { strokeStart(gesture, e.clientX, e.clientY); gesture.type = 'box'; gesture.b0 = gesture.lt; return; } // drag out a box (phone.js)
    if (gesture.type === 'paint' && gesture.touch && !touchDraw && !dragBuild()) { const g0 = gesture; g0.type = 'pan'; g0.tp = true; g0.hold = setTimeout(() => { if (gesture === g0 && !g0.moved && ptrs.size === 1) { strokeStart(g0, g0.lx, g0.ly); g0.type = 'paint'; applyTool(g0.lt.x, g0.lt.y); touchBuzz(g0.lx, g0.ly); } }, 300); return; } // one finger moves the view; press and hold to draw
    if (gesture.type === 'paint') { strokeStart(gesture, e.clientX, e.clientY); const w = worldAt(e.clientX, e.clientY); gesture.lt = { x: Math.floor(w.x), y: Math.floor(w.y) }; gesture.pending = true; if (e.pointerType === 'mouse') { gesture.pending = false; applyTool(gesture.lt.x, gesture.lt.y); } }
  });
  cv.addEventListener('pointermove', e => {
    const p = ptrs.get(e.pointerId); if (!p || !gesture) return;
    p.x = e.clientX; p.y = e.clientY;
    if (gesture.type === 'pinch' && ptrs.size >= 2) {
      const [a, b] = [...ptrs.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
      cam.x -= (cx - gesture.cx) / cam.z; cam.y -= (cy - gesture.cy) / cam.z;
      zoomAt(cx, cy, gesture.z * d / gesture.d);
      gesture.cx = cx; gesture.cy = cy; return;
    }
    if (Math.hypot(p.x - p.sx, p.y - p.sy) > (gesture.touch ? 10 : 7)) { gesture.moved = true; if (gesture.type === 'tap' && gesture.touch) gesture.type = 'pan'; }
    if (gesture.tp && gesture.type === 'pan' && !gesture.moved) return; // a wobbly tap doesn't shake the view
    if (gesture.type === 'pan') { cam.x -= (e.clientX - gesture.lx) / cam.z; cam.y -= (e.clientY - gesture.ly) / cam.z; gesture.lx = e.clientX; gesture.ly = e.clientY; }
    else if (gesture.type === 'box') { if (gesture.moved) { const w = worldAt(e.clientX, e.clientY); gesture.lt = { x: Math.floor(w.x), y: Math.floor(w.y) }; } }
    else if (gesture.type === 'paint') {
      if (gesture.pending && gesture.touch && !gesture.moved) return;
      if (gesture.pending) { gesture.pending = false; applyTool(gesture.lt.x, gesture.lt.y); }
      const w = worldAt(e.clientX, e.clientY), t = { x: Math.floor(w.x), y: Math.floor(w.y) }, l = gesture.lt;
      const n = Math.max(Math.abs(t.x - l.x), Math.abs(t.y - l.y));
      for (let i = 1; i <= n; i++) applyTool(Math.round(l.x + (t.x - l.x) * i / n), Math.round(l.y + (t.y - l.y) * i / n));
      gesture.lt = t;
    }
  });
  const up = e => {
    const p = ptrs.get(e.pointerId); ptrs.delete(e.pointerId);
    if (!gesture || !p) return;
    if (gesture.type === 'pinch') { if (ptrs.size === 0) gesture = null; return; }
    const w = worldAt(e.clientX, e.clientY);
    if (gesture.lp) clearTimeout(gesture.lp); if (gesture.hold) clearTimeout(gesture.hold);
    if (e.type === 'pointercancel') { strokeCancel(); paintSet = null; gesture = null; return; }
    if (gesture.tp && gesture.type === 'pan') { if (gesture.moved) { gesture = null; return; } strokeStart(gesture, p.sx, p.sy); gesture.type = 'paint'; gesture.pending = true; } // a quick tap marks one square
    if (gesture.type === 'pan' && !gesture.moved && e.button === 2) qmOpen(e.clientX, e.clientY, w.x, w.y);
    else if (gesture.type === 'pan' && !gesture.moved && e.button === 0 && !gesture.lpDone) pickAt(w.x, w.y);
    if (gesture.type === 'tap' && !gesture.moved) tapTool(Math.floor(w.x), Math.floor(w.y));
    if (gesture.type === 'box') { if (gesture.moved) boxApply(gesture); else applyOne(gesture.b0.x, gesture.b0.y); gesture.type = 'paint'; gesture.pending = false; }
    if (gesture.type === 'paint' && gesture.pending) applyTool(gesture.lt.x, gesture.lt.y);
    if (gesture.type === 'paint') loopFill();
    if (S.roomsDirty) { S.roomsDirty = false; computeRoomLabels(); colonyTick(); }
    if (gesture.type === 'paint' && (tool === 'dig' || tool === 'room')) { computeDigReach(); if (paintSet && [...paintSet].some(k => S.digs.has(k) && !S.digOK.has(k)) && !S.reachTip) { S.reachTip = 1; toast('Red marks aren\'t connected to a tunnel or the surface yet. Link them up and diggers will reach them.', 'bad'); } }
    if (gesture.type === 'paint') { if (gesture.touch && gesture.moved) roomCheck(); strokeEnd(); }
    paintSet = null; gesture = null;
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { e.preventDefault(); if (!S || S.demo) return; zoomAt(e.clientX, e.clientY, cam.z * Math.exp(-e.deltaY * 0.0015)); }, { passive: false });
  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT' || !S || S.demo) return;
    const k = e.key.toLowerCase(); if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); undoStroke(); return; } keys.add(k);
    if (e.target.tagName === 'BUTTON' && (k === ' ' || k === 'enter') && e.target.closest('#dock, .pop, #speed, #dockpop')) { e.preventDefault(); e.target.blur(); } // a shortcut never re-presses a menu button
    if (!$('modal').classList.contains('hidden')) { if (k === 'escape' && !S.over) closeModal(); return; }
    if (k === ' ') { S.paused = !S.paused; updateHud(true); e.preventDefault(); }
    else if (k === '1' || k === '2' || k === '3') { S.paused = false; S.speed = [1, 2, 4][+k - 1]; updateHud(true); }
    else if (k === 'j' && uiOK('jobs')) jobsScreen(); else if (k === 'k' && lateOn() && uiOK('discover')) discoverScreen();
    else if (k === 'g') setTool('dig'); else if (k === 'f') setTool('fill'); else if (k === 'r') setTool('room'); else if (k === 'l' || k === 'escape') setTool('look');
    else if (k === 't' && uiOK('trails')) cycleOverlay();
    else if (k === 'h') goQueen(); else if (k === 'q') goQueen(); else if (k === '=' || k === '+') zoomAt(CW / 2, CHh / 2, cam.z * 1.2); else if (k === '-') zoomAt(CW / 2, CHh / 2, cam.z / 1.2);
  });
  addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
  addEventListener('blur', () => keys.clear());
  // HUD buttons
  $('speed').querySelectorAll('[data-s]').forEach(b => b.onclick = () => { const s = +b.dataset.s; if (!s) S.paused = !S.paused; else { S.paused = false; S.speed = s; } updateHud(true); });
  $('menuBtn').onclick = menuScreen;
  $('bColony').onclick = colonyPanel;
  $('bJobs').onclick = jobsScreen;
  $('bDisc').onclick = discoverScreen;
  $('bPedia').onclick = () => openPedia();
  $('bTrails').onclick = cycleOverlay;
  $('bRec').onclick = () => recordsScreen();
  $('bAlerts').onclick = () => alertsScreen();
  $('bannerHud').onclick = () => bannerScreen();
  $('bHome').onclick = goQueen;
  $('bSound').onclick = () => { Music.muted = musicOn(); if (!Music.muted && !Music.vol) Music.vol = 0.6; saveMusicPrefs(); applyVolume(); };
  { const g = $('goals'); let m = null; try { m = localStorage.getItem('uf_goalsMin'); } catch (e) {} g.classList.toggle('min', m === null ? window.innerWidth <= 640 : m === '1');
    g.onclick = () => { const on = g.classList.toggle('min'); try { localStorage.setItem('uf_goalsMin', on ? '1' : '0'); } catch (e) {} if (S) updateHud(true); }; }
  document.addEventListener('visibilitychange', () => { if (document.hidden) saveGame(); });
}
function toggleTrails() { showTrails = !showTrails; $('bTrails').classList.toggle('on', showTrails); }
function goQueen() { const q = queen() || S.home; cam.x = (q.px ?? q.x) + 0.5; cam.y = (q.py ?? q.y) + 0.5; if (q.caste) inspect(q); }

// ---------- boot ----------
migrateOldSave();
musicInit();
cv = $('cv'); ctx = cv.getContext('2d');
resize(); addEventListener('resize', resize);
initInput();
{
  const boot = d => {
    if (d && d.v && d.ants) { try { restore(d); enterGame(); return; } catch (e) { console.error(e); } }
    titleScreen();
  };
  const h = window.claude && window.claude.hot;
  if (h) { try { h.snapshot(() => serialize()); } catch (e) { } h.ready ? h.ready(boot) : boot(h.data); }
  else boot(null);
}
requestAnimationFrame(frame);
