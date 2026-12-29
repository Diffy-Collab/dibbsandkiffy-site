// menuart.js — little pictures for the Build, Decor, Room and Spawn menus, drawn with the game's own art.
// Each picture is painted once off screen (swapping the canvas, camera and a few state lists for a moment),
// turned into an image and cached.
const MENU_ART = {};
const ART_W = 112, ART_H = 72; // drawn at 2x, shown at 56x36
function withView(g, z, wx, wy, fn) {
  const keep = { ctx, CW, CHh, x: cam.x, y: cam.y, z: cam.z, t: S.t };
  try { ctx = g; CW = ART_W; CHh = ART_H; cam.x = wx; cam.y = wy; cam.z = z; S.t = 400; fn(); }
  catch (e) { /* a picture that fails just stays blank */ }
  finally { ctx = keep.ctx; CW = keep.CW; CHh = keep.CHh; cam.x = keep.x; cam.y = keep.y; cam.z = keep.z; S.t = keep.t; }
}
function swapState(over, fn) {
  const keep = {}; for (const k in over) { keep[k] = S[k]; S[k] = over[k]; }
  try { fn(); } finally { for (const k in keep) S[k] = keep[k]; }
}
// backgrounds: open ground (sky, grass, soil) or a tunnel through soil
function artGround(g, gy, opts = {}) {
  const sky = g.createLinearGradient(0, 0, 0, gy); sky.addColorStop(0, opts.night ? '#2b3a5c' : '#8ccff0'); sky.addColorStop(1, opts.night ? '#4a5a7c' : '#d4efd0');
  g.fillStyle = sky; g.fillRect(0, 0, ART_W, gy);
  const soil = g.createLinearGradient(0, gy, 0, ART_H); soil.addColorStop(0, '#8a5a32'); soil.addColorStop(1, '#5a3a20');
  g.fillStyle = soil; g.fillRect(0, gy, ART_W, ART_H - gy);
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${i % 3 ? '40,22,10' : '200,160,110'},${0.12 + (i % 5) * 0.03})`; g.fillRect(hash(i, 1, 81) * ART_W, gy + 3 + hash(i, 2, 81) * (ART_H - gy), 2, 2); }
  g.fillStyle = '#5fae3e'; g.fillRect(0, gy - 2, ART_W, 4);
  g.strokeStyle = '#4c9a33'; g.lineWidth = 1.4; g.beginPath(); for (let x = 2; x < ART_W; x += 4) { const h = 3 + hash(x, 3, 81) * 6; g.moveTo(x, gy); g.lineTo(x + (hash(x, 4, 81) - 0.5) * 3, gy - h); } g.stroke();
}
function artTunnel(g, ty, th, tint) {
  const soil = g.createLinearGradient(0, 0, 0, ART_H); soil.addColorStop(0, '#946238'); soil.addColorStop(1, '#5e3c21');
  g.fillStyle = soil; g.fillRect(0, 0, ART_W, ART_H);
  for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${i % 3 ? '40,22,10' : '210,170,120'},${0.12 + (i % 5) * 0.03})`; g.fillRect(hash(i, 5, 82) * ART_W, hash(i, 6, 82) * ART_H, 2, 2); }
  g.fillStyle = '#2e1b0e'; g.beginPath(); g.roundRect(-10, ty, ART_W + 20, th, th * 0.45); g.fill();
  if (tint) { g.fillStyle = tint; g.globalAlpha = 0.28; g.beginPath(); g.roundRect(-10, ty, ART_W + 20, th, th * 0.45); g.fill(); g.globalAlpha = 1; }
  g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, ty + th - 3, ART_W, 3);
}
function makeArt(key, paint) {
  if (MENU_ART[key] !== undefined) return MENU_ART[key];
  const c = document.createElement('canvas'); c.width = ART_W; c.height = ART_H; const g = c.getContext('2d');
  g.lineJoin = g.lineCap = 'round';
  try { paint(g); } catch (e) {}
  // a soft vignette so every card sits in a frame
  const v = g.createRadialGradient(ART_W / 2, ART_H / 2, ART_H * 0.3, ART_W / 2, ART_H / 2, ART_W * 0.7); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = v; g.fillRect(0, 0, ART_W, ART_H);
  return (MENU_ART[key] = c.toDataURL());
}
const EMPTY_BUILD = () => ({ pebbles: new Set(), bridges: new Set(), awnings: new Set(), gates: new Set(), chimneys: [], dews: [], beacon: null, thatch: [], hw: new Set(), lift: new Set(), silk: new Set(), chews: new Set(), wheels: [], ants: [], rooms: new Map(), leafNests: [], gateShut: false });
// world spot used for building pictures: a flat bit of ground far from the colony, so terrain lookups are cheap
function artSpot() { const x = (S.home ? S.home.x : 0) + 4000; return { x, s: surf(x) }; }
function buildArt(k) {
  return makeArt('b:' + k, g => {
    const { x, s } = artSpot(), z = 12, st = EMPTY_BUILD(), under = { gate: 1, pebble: 1, hw: 1, lift: 0, wheel: 1 }[k];
    if (k === 'rm') { artTunnel(g, 26, 22); g.strokeStyle = '#ff6b5b'; g.lineWidth = 6; g.beginPath(); g.moveTo(40, 18); g.lineTo(72, 54); g.moveTo(72, 18); g.lineTo(40, 54); g.stroke(); return; }
    if (k === 'sat') { artGround(g, 36); g.fillStyle = '#c47d48'; g.beginPath(); g.ellipse(56, 37, 22, 9, 0, Math.PI, 0); g.fill(); g.fillStyle = '#2e1b0e'; g.beginPath(); g.moveTo(54, 34); g.lineTo(58, 34); g.lineTo(60, 58); g.lineTo(52, 58); g.fill(); g.beginPath(); g.ellipse(56, 60, 14, 6, 0, 0, 7); g.fill(); g.fillStyle = '#ffd166'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(48 + i * 5, 61, 2, 0, 7); g.fill(); } return; }
    if (k === 'leafnest') { artGround(g, 64); swapState({ leafNests: [{ x, y: s - 3 }] }, () => withView(g, 11, x + 0.5, s - 2.9, () => drawLeafNests(x - 6, x + 6))); return; }
    if (under) {
      const ty = s + 2; artTunnel(g, 20, 30);
      if (k === 'gate') st.gates.add(K(x, ty));
      if (k === 'pebble') for (let i = -2; i <= 2; i++) st.pebbles.add(K(x + i, ty));
      if (k === 'hw') for (let i = -5; i <= 5; i++) st.hw.add(K(x + i, ty));
      if (k === 'wheel') st.wheels.push({ x, y: ty, rot: 0.4, spin: 0 });
      swapState(st, () => withView(g, k === 'wheel' ? 11 : k === 'gate' ? 30 : k === 'pebble' ? 20 : 14, x + 0.5, ty + 0.4, () => { drawNest(x - 6, x + 6, ty - 3, ty + 3); drawBuilds(x - 6, x + 6, ty - 3, ty + 3); }));
      return;
    }
    if (k === 'lift') { artTunnel(g, -10, 0); g.fillStyle = '#2e1b0e'; g.fillRect(44, 0, 24, ART_H); for (let i = 0; i < 6; i++) st.lift.add(K(x, s + 1 + i)); swapState(st, () => withView(g, 12, x + 0.5, s + 3.5, () => drawBuilds(x - 3, x + 3, s - 2, s + 9))); return; }
    if (k === 'bridge') { artGround(g, 50); g.fillStyle = '#3ea6ea'; g.fillRect(30, 46, 52, ART_H); g.fillStyle = '#2e1b0e'; g.fillRect(30, 46, 52, 3); for (let i = -2; i <= 2; i++) st.bridges.add(K(x + i, s - 1)); swapState(st, () => withView(g, 11, x + 0.5, s - 2.2, () => drawNest(x - 6, x + 6, s - 6, s + 3))); return; }
    if (k === 'thatch') { artGround(g, 56); st.thatch.push(x); swapState(st, () => withView(g, 9, x + 0.5, s - 2.6, () => { g.fillStyle = '#c47d48'; g.beginPath(); g.ellipse(ART_W / 2, 57, 34, 12, 0, Math.PI, 0); g.fill(); drawThatch(x - 10, x + 10, 1); })); return; }
    if (k === 'awning') { artGround(g, 56); for (let i = -2; i <= 2; i++) st.awnings.add(K(x + i, s - 3)); swapState(st, () => withView(g, 17, x + 0.5, s - 1.4, () => drawNest(x - 6, x + 6, s - 6, s + 3))); return; }
    artGround(g, 60, { night: k === 'beacon' && false });
    if (k === 'chimney') st.chimneys.push({ x });
    if (k === 'dew') st.dews.push({ x, day: -1 });
    if (k === 'beacon') st.beacon = { x, y: s - 1 };
    swapState(st, () => withView(g, k === 'chimney' ? 12 : k === 'dew' ? 15 : 10, x + 0.5, s - (k === 'dew' ? 1.6 : 2.1), () => drawNest(x - 6, x + 6, s - 8, s + 3)));
  });
}
function decorArt(k) {
  return makeArt('d:' + k, g => { const { x, s } = artSpot(); artGround(g, 58); swapState({ decor: [{ x, y: s - 1, k }] }, () => withView(g, 30, x + 0.5, s - 0.9, () => drawDecorItems(x - 3, x + 3, s - 4, s + 2))); });
}
// rooms: a chamber tinted the room's color, with what you'd find in it
function roomArt(r) {
  return makeArt('r:' + r, g => {
    const R_ = ROOMS[r]; artTunnel(g, 14, 44, R_.col);
    g.strokeStyle = R_.col; g.globalAlpha = 0.7; g.lineWidth = 2; g.setLineDash([5, 4]); g.beginPath(); g.roundRect(6, 16, ART_W - 12, 40, 14); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
    const floor = 55, items = { store: 'spep', honey: 'sss', granary: 'eeee', garden: 'llf', glow: 'ff', midden: 'wwcw', spoil: 'ddd', barn: '', queen: 's' }[r];
    const keep = ctx;
    try { ctx = g;
      if (items) [...items].forEach((c, i) => drawItem(c, 30 + i * 17 - (items.length - 2) * 4, floor - 7, 8));
      if (r === 'barn') { artAphid(36, floor - 3, 64, 1); artAphid(58, floor - 2, 64, -1); artAphid(80, floor - 4, 56, 1); }
      const brood = { nursery: ['egg', 'larva', 'larva', 'pupa'], eggs: ['egg', 'egg', 'egg', 'egg', 'egg'], pupae: ['pupa', 'pupa', 'pupa'], sun: ['larva', 'pupa', 'larva'], court: [] }[r];
      if (brood) brood.forEach((st, i) => { const bx = 30 + i * 14, by = floor - 5; if (st === 'egg') { gEll(bx, by, 3.2, 4.4, 0.3, '#fffaf0', '#cbb998'); } else if (st === 'larva') { g.strokeStyle = '#f7efe0'; g.lineWidth = 7; g.beginPath(); g.arc(bx, by - 2, 5, -0.4, Math.PI * 1.2); g.stroke(); } else { gEll(bx, by - 2, 4.5, 7, 0.1, '#f0dcb4', '#a8875a'); } });
      if (r === 'queen' || r === 'court') { g.fillStyle = '#ffd54f'; g.strokeStyle = '#8a6a12'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(42, 46); g.lineTo(44, 28); g.lineTo(51, 38); g.lineTo(56, 24); g.lineTo(61, 38); g.lineTo(68, 28); g.lineTo(70, 46); g.closePath(); g.fill(); g.stroke(); if (r === 'court') { g.fillStyle = 'rgba(220,240,255,.75)'; g.beginPath(); g.ellipse(36, 34, 10, 5, -0.5, 0, 7); g.ellipse(76, 34, 10, 5, 0.5, 0, 7); g.fill(); } }
      if (r === 'winterhall') { g.strokeStyle = '#dff1ff'; g.lineWidth = 2; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.beginPath(); g.moveTo(56, 36); g.lineTo(56 + Math.cos(a) * 13, 36 + Math.sin(a) * 13); g.stroke(); } }
      if (r === 'rest') { g.fillStyle = '#efe6ff'; g.font = '700 16px Fredoka, Nunito, sans-serif'; g.fillText('z', 50, 40); g.font = '700 12px Fredoka, Nunito, sans-serif'; g.fillText('z', 62, 30); g.font = '700 9px Fredoka, Nunito, sans-serif'; g.fillText('z', 71, 23); }
      if (r === 'barracks') { g.fillStyle = '#c0392b'; g.strokeStyle = '#ffd1c8'; g.lineWidth = 2; g.beginPath(); g.moveTo(56, 22); g.lineTo(70, 28); g.quadraticCurveTo(68, 46, 56, 52); g.quadraticCurveTo(44, 46, 42, 28); g.closePath(); g.fill(); g.stroke(); }
      if (r === 'sun') { g.fillStyle = 'rgba(255,230,120,.5)'; g.beginPath(); g.moveTo(40, 14); g.lineTo(72, 14); g.lineTo(84, 56); g.lineTo(28, 56); g.fill(); }
    } finally { ctx = keep; }
  });
}
// spawnable things: real creatures where the game has art for them
function spawnArt(k) {
  return makeArt('s:' + k, g => {
    const { x, s } = artSpot(); artGround(g, 56);
    if (k === 'water') { g.fillStyle = '#3ea6ea'; g.beginPath(); g.moveTo(56, 12); g.bezierCurveTo(70, 30, 72, 44, 56, 48); g.bezierCurveTo(40, 44, 42, 30, 56, 12); g.fill(); g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.ellipse(51, 36, 3, 5, -0.3, 0, 7); g.fill(); return; }
    if (k === 'rock') { gEllOn(g, 56, 48, 22, 12, '#b8b3aa', '#5f5a53'); return; }
    if (k === 'seeds' || k === 'aphids' || k === 'flower') { const keep = ctx; try { ctx = g; if (k === 'seeds') for (let i = 0; i < 4; i++) drawItem('e', 38 + i * 12, 50, 8); else if (k === 'aphids') { artAphid(36, 50, 70, 1); artAphid(60, 52, 70, -1); artAphid(84, 49, 60, 1); } else { g.strokeStyle = '#4c9a33'; g.lineWidth = 3; g.beginPath(); g.moveTo(56, 56); g.lineTo(56, 26); g.stroke(); g.fillStyle = '#ff7eb6'; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.beginPath(); g.ellipse(56 + Math.cos(a) * 8, 22 + Math.sin(a) * 8, 6, 4, a, 0, 7); g.fill(); } g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(56, 22, 4.5, 0, 7); g.fill(); } } finally { ctx = keep; } return; }
    if (k === 'raider') { g.drawImage(hudCanvas('Soldiers'), 34, 18, 44, 44); return; }
    const kind = k === 'carcass' ? 'beetle' : k, def = CDEF[kind]; if (!def) return;
    const cs = (CSIZE[kind] || [1])[0], z = { anteater: 7, butterfly: 24, ladybug: 20, caterpillar: 20, beetle: 34 }[kind] || Math.min(26, 30 / Math.max(1, cs * 0.9));
    const gh = { kind, id: 7, def, hp: 1, maxHp: 1, path: null, found: true, t0: -1e9, ang: 0, px: x, py: s - 1, x, y: s - 1, dir: 1, tr: null };
    if (kind === 'centipede') { gh.tr = []; for (let i = 0; i < 22; i++) gh.tr.push([x - i * 0.16, s - 1]); }
    withView(g, z, x + 0.5, s - 1.2 - (kind === 'butterfly' ? 0.3 : kind === 'anteater' ? 1.6 : kind === 'beetle' ? -0.35 : 0), () => { if (k === 'carcass') ctx.filter = 'grayscale(0.6) brightness(0.7)'; drawCreature(gh, wsx(x + 0.5), wsy(s - 0.5), z); ctx.filter = 'none'; });
  });
}
function gEllOn(g, x, y, rx, ry, c0, c1) { const keep = ctx; try { ctx = g; gEll(x, y - ry * 0.5, rx, ry, 0, c0, c1); } finally { ctx = keep; } }
// fill any menu pictures that haven't been drawn yet (only for menus that are open, so start-up stays quick)
function fillMenuArt(root) {
  if (!root || root.classList.contains('hidden') || !S || S.demo) return;
  root.querySelectorAll('img[data-art]:not([src])').forEach(im => { const [t, k] = im.dataset.art.split(':'); const src = t === 'b' ? buildArt(k) : t === 'd' ? decorArt(k) : t === 'r' ? roomArt(k) : spawnArt(k); if (src) im.src = src; });
}
const artImg = key => `<img class="part" data-art="${key}" alt="" decoding="sync">`;

// ---------- menu pop-up: the description of a card appears beside it when you point at it or tap it ----------
const SPAWN_TIP = { flower: 'A flower that makes nectar. Foragers bring it home as sugar.', carcass: 'A dead beetle: a big meal of meat for the larvae.', seeds: 'A pile of seeds. Seed-gatherers carry them to the granary.', aphids: 'Aphids make honeydew. Ants guard and milk them for sugar.', caterpillar: 'Soft prey. Hunters catch it for meat, or let it become a butterfly.', spider: 'A hunting spider. Dangerous: soldiers will fight it.', ladybug: 'Eats aphids. Your ants will chase it away from their herds.', butterfly: 'Harmless. Flits between flowers.', centipede: 'A fast underground hunter. Dangerous: it bites ants in the tunnels.', antlion: 'Digs a sand pit and waits at the bottom for ants to slip in.', raider: 'A band of red ants from a rival colony, coming to steal brood.', anteater: 'A huge animal that rips open nests. Hide deep and fight back.', water: 'Pour water: flood a tunnel or fill a pond.', rock: 'Drop rock that ants can\'t dig.' };
function cardTipHTML(b) {
  const d = b.dataset;
  if (d.r) { const R_ = ROOMS[d.r], ad = typeof roomAdvice === 'function' ? roomAdvice(d.r) : null; return `<h5><i style="background:${R_.col}"></i>${esc(R_.name)}</h5><p>${esc(R_.tip)} Paint it into soil and diggers will clear it.</p>` + (ad ? `<p class="sz"><b style="color:${ad.col}">${ad.have} of about ${ad.want} spaces</b> · ${esc(ad.why)}</p>` : ''); }
  if (d.b && BUILDS[d.b]) return `<h5>${esc(BUILDS[d.b][0])}</h5><p>${esc(BUILDS[d.b][2])}</p>`;
  if (d.d && DECOR[d.d]) return `<h5>${esc(DECOR[d.d][0])}</h5><p>Just for looks. Tap open ground in the nest or outside to place it. Remove it with Buildings > Remove.</p>`;
  if (d.p) return `<h5>${esc(b.textContent.trim())}</h5><p>${esc(SPAWN_TIP[d.p] || 'Tap the world to place it.')}</p>`;
  return '';
}
let cardTipT = 0;
function showCardTip(b, hold) {
  let el = $('cardTip'); if (!el) { el = document.createElement('div'); el.id = 'cardTip'; el.className = 'hidden'; document.body.appendChild(el); }
  const h = cardTipHTML(b); if (!h) return hideCardTip();
  el.innerHTML = h; el.classList.remove('hidden');
  const r = b.getBoundingClientRect(), pop = b.closest('.pop').getBoundingClientRect(), w = el.offsetWidth, ht = el.offsetHeight;
  let x = r.left + r.width / 2 - w / 2; x = Math.max(8, Math.min(innerWidth - w - 8, x));
  let y = pop.top - ht - 8; if (y < 8) y = Math.max(8, r.top - ht - 8);
  el.style.left = x + 'px'; el.style.top = y + 'px';
  clearTimeout(cardTipT); if (hold) cardTipT = setTimeout(hideCardTip, hold);
}
function hideCardTip() { const el = $('cardTip'); if (el) el.classList.add('hidden'); }
addEventListener('pointerover', e => { const b = e.target.closest && e.target.closest('.pop .pcard'); if (b && e.pointerType === 'mouse') showCardTip(b); });
addEventListener('pointerout', e => { const b = e.target.closest && e.target.closest('.pop .pcard'); if (b && e.pointerType === 'mouse' && !(e.relatedTarget && b.contains(e.relatedTarget))) hideCardTip(); });
addEventListener('click', e => { const b = e.target.closest && e.target.closest('.pop .pcard'); if (b) requestAnimationFrame(() => { if (!b.isConnected) { const fresh = document.querySelector(`.pop .pcard[data-${Object.keys(b.dataset)[0]}="${Object.values(b.dataset)[0]}"]`); if (fresh) showCardTip(fresh, 4500); } else showCardTip(b, 4500); }); else if (!(e.target.closest && e.target.closest('#cardTip'))) hideCardTip(); }, true);

// menu and dock buttons let go of keyboard focus after a click, so Space or Enter can't press them again by accident
addEventListener('click', e => { const b = e.target.closest && e.target.closest('#dock button, .pop button, #speed button, #dockpop button'); if (b) requestAnimationFrame(() => { if (document.activeElement === b) b.blur(); }); }, true);
