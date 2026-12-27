// haul.js — carry things home and rearrange the place. Tap a find (the fairy door, a gnome, a lost button), the old radio or a
// decoration: a crew walks over, lifts it together and carries it home, or to any open spot you tap.
'use strict';
const HAUL_BIG = new Set(['door', 'gnome', 'globe', 'ball', 'chest', 'dino', 'mammoth', 'car', 'nest', 'fairy', 'sock', 'balloon', 'horseshoe', 'potato', 'robot', 'duck', 'wheel', 'glasses', 'statue', 'fountain', 'throne', 'lantern', 'radio']);
const HAUL_MAX = 3; // crews out at once
for (const c of CURIOS) Object.defineProperty(DECOR, 'cur:' + c[0], { value: [c[1], 0], enumerable: false, configurable: true }); // finds can stand around like decorations, but aren't in the build list
const haulKeep = d => typeof d.k === 'string' && d.k.startsWith('cur:'); // finds are one of a kind: Remove can't throw them away
const haulJobs = () => (S.x50 && S.x50.carry) || [];
// a find is drawn standing on the floor wherever it was put
const haulArt = (k, x, y, z) => drawCurio(k, x, y - (CUR[k] && CUR[k].where === 'u' ? z * 0.3 : 0), z, 7);
(() => { const dp = window.decorPiece; window.decorPiece = function (k, x, y, z, t) { if (typeof k === 'string' && k.startsWith('cur:')) return haulArt(k.slice(4), x, y, z); return dp.apply(this, arguments); };
  const ci = window.curiosIn; window.curiosIn = function () { const L = ci.apply(this, arguments), gone = S && S.x50 && S.x50.cgone; return gone && gone.length ? L.filter(o => !gone.includes(o.k)) : L; };
  // the old radio can be tapped too
  const st = window.smallThingAt; window.smallThingAt = function (tx, ty) { const r = S.x50 && S.x50.radio; if (r && r.found && !r.b && Math.abs(tx - r.x - 0.5) < 0.8 && Math.abs(ty - r.y - 0.5) < 0.8 && !haulJobs().some(j => j.kind === 'radio')) return { custom: 'Old radio', desc: 'It still crackles out the weather, so you hear when bad weather is coming. It works anywhere.', extra: haulBtns('radio', ''), x: r.x, y: r.y }; return st.apply(this, arguments); }; })();
function haulBtns(kind, key) { return `<div style="display:flex;gap:6px;margin-top:8px"><button class="btn" style="flex:1" onclick="haulHome('${kind}','${key}')">Carry home</button><button class="btn ghost" style="flex:1" onclick="haulPick('${kind}','${key}')">Choose a spot</button></div>`; }
// what is being moved: where it stands now, its name and how to draw it
function haulSrc(kind, key) {
  if (kind === 'radio') { const r = S.x50 && S.x50.radio; return r && r.found ? { kind, key: '', id: 'radio', name: 'old radio', x: r.x, y: r.y, b: r.b } : null; }
  if (kind === 'decor') { const [x, y] = key.split(',').map(Number), d = (S.decor || []).find(o => o.x === x && o.y === y); return d ? { kind, key, id: d.k.replace('cur:', ''), dk: d.k, name: DECOR[d.k][0].toLowerCase(), x, y, b: d.b, sz: d.s } : null; }
  const m = key[0] === 'u' ? key.slice(1).split(',').map(n => n * 22) : [key.slice(1) * 26, null], o = curiosIn(m[0], m[0] + 25, m[1] === null ? -999 : m[1], m[1] === null ? 999 : m[1] + 21).find(c => c.k === key);
  return o ? { kind, key, id: o.c.id, dk: 'cur:' + o.c.id, name: o.c.name.toLowerCase(), x: o.x, y: o.y, b: 1 } : null; }
const haulWH = s => s.b ? fsz(s.cid || s.id) : [s.sz || 1, s.sz || 1]; // its size in squares
const haulTaken = (x, y) => (S.decor || []).some(d => d.x === x && d.y === y) || haulJobs().some(j => j.tx === x && j.ty === y) || (S.x50 && S.x50.radio && S.x50.radio.found && S.x50.radio.x === x && S.x50.radio.y === y);
function haulFloor(x, y) { if (getT(x, y) !== T.AIR) return null; let n = 0; while (n++ < 40 && getT(x, y + 1) === T.AIR) y++; return SOLID[getT(x, y + 1)] ? y : null; }
// the tiles a crew walks, from beside the thing to the spot it's going to
function haulRoute(s, tx, ty) { let best = null; for (let r = 0; r <= 2 && !best; r++) for (let dy = -r; dy <= r && !best; dy++) for (let dx = -r; dx <= r && !best; dx++) { const x = Math.round(s.x) + dx, y = Math.round(s.y) + dy; if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || !walk(x, y, false)) continue; const p = bfs(x, y, (a, b) => a === tx && b === ty, 24000); if (p) best = [K(x, y), ...p]; } return best; }
function haulStart(s, tx, ty) {
  const X = x50(); X.carry ||= []; if (X.carry.some(j => j.kind === s.kind && j.key === s.key)) return toast('A crew is already moving that.'), false;
  if (X.carry.length >= HAUL_MAX) return toast('Your crews are all busy. Wait for one to finish.'), false;
  if (s.b && s.kind !== 'decor') { const o = bigThings(s.x, s.x, s.y, s.y).find(q => q.key === (s.kind === 'radio' ? 'radio' : s.key)); if (o && !bigOut(o)) return toast('Dig it all the way out first.'), false; }
  const route = haulRoute(s, tx, ty); if (!route) return toast('Your ants can\'t carry it there. Dig or clear a way first.', 'bad'), false;
  const free = S.ants.filter(a => a.caste === 'worker' && !a.dead && !a.carry && !a.falling && !a.flying && !a.haul && !a.bsFor && a.hunger > 25).sort((a, b) => dist(a.x, a.y, s.x, s.y) - dist(b.x, b.y, s.x, s.y)), want = s.b ? bigCrew(s.id) : s.sz > 1 ? 2 + s.sz : HAUL_BIG.has(s.id) ? 5 : 3; // the bigger it is, the more ants it takes
  const j = { ...s, cid: s.id, id: 'h' + Math.round(S.t * 100) + Math.floor(R() * 1000), tx, ty, st: 'go', t: S.t, route, i: 0, u: 0, n: 0 }; const gx = KX(route[0]), gy = KY(route[0]); let n = 0;
  for (const a of free.slice(0, 40)) { if (n >= want) break; if (goTo(a, (x, y) => Math.abs(x - gx) <= 1 && Math.abs(y - gy) <= 1, null, 24000) || (Math.abs(a.x - gx) <= 1 && Math.abs(a.y - gy) <= 1)) { a.haul = j.id; a.act = null; a.goal = 'Going to lift the ' + s.name; n++; } }
  if (!n) return toast('No free worker can reach it right now.', 'bad'), false; j.n = n; X.carry.push(j); if (typeof inspect === 'function') inspect(null);
  toast(`${n === 1 ? 'A worker is' : n + ' workers are'} going to carry the ${s.name}.`, 'fact', undefined, { x: s.x, y: s.y }); return true; }
// "Carry home": the nearest open, level spot beside the main entrance
function haulHome(kind, key) { const s = haulSrc(kind, key); if (!s) return; const H = S.home.x, side = s.x < H ? -1 : 1; let stuck = 0;
  for (let d = 5; d < 60; d++) for (const q of [side, -side]) { const x = H + q * d, y = landTop(x) - 1; if (getT(x, y) !== T.AIR || !SOLID[getT(x, y + 1)] || landTop(x) >= WL || Math.abs(landTop(x - 1) - y - 1) > 1 || Math.abs(landTop(x + 1) - y - 1) > 1) continue; const [bw, bh] = haulWH(s); if (bw > 1 && (d < (bw >> 1) + 4 || !bigFits(x, y, bw, bh) || bigThings(x - (bw >> 1), x + (bw >> 1), y - bh, y).some(o => !o.u && o.key !== s.key))) continue;
    if ([-1, 0, 1].some(o => haulTaken(x + o, landTop(x + o) - 1) || (S.chimneys || []).some(c => Math.abs(c.x - x) < 2) || (S.dews || []).some(c => Math.abs(c.x - x) < 2) || (x50().hotels || []).some(c => Math.abs(c.x - x) < 3) || (S.beacon && Math.abs(S.beacon.x - x) < 2))) continue;
    if (Math.abs(x - s.x) < 1) continue; if (!haulRoute(s, x, y)) { if (++stuck > 5) return toast('There\'s no way out for it yet. Dig a tunnel from it to the surface.', 'bad'); continue; } haulStart(s, x, y); return; }
  toast('There\'s no clear spot near the nest. Use "Choose a spot" instead.', 'bad'); }
// "Choose a spot": the next tap says where. A drag still moves the view.
let HP = null;
function haulPick(kind, key) { const s = haulSrc(kind, key); if (!s) return; inspect(null); if (typeof setTool === 'function' && tool !== 'look') setTool('look'); HP = { s, x: s.x, y: s.y }; const b = document.getElementById('haulBar') || (() => { const e = document.createElement('div'); e.id = 'haulBar'; document.body.appendChild(e); return e; })();
  b.innerHTML = `<span>Tap where the ${esc(s.name)} should go</span><button class="btn ghost" onclick="haulPickEnd()">Cancel</button>`; b.classList.remove('hidden'); }
function haulPickEnd() { HP = null; const b = document.getElementById('haulBar'); if (b) b.classList.add('hidden'); }
(() => { const css = document.createElement('style'); css.textContent = '#haulBar{position:fixed;left:50%;top:calc(76px + env(safe-area-inset-top));transform:translateX(-50%);z-index:30;display:flex;gap:12px;align-items:center;max-width:92vw;padding:8px 10px 8px 16px;border-radius:14px;background:linear-gradient(#4a3322,#2e1e12);border:2px solid #7a5836;color:#ffe9c4;font:600 15px Nunito,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.45)}#haulBar.hidden{display:none}body:has(#inspect:not(.hidden)) #hostCard{visibility:hidden}#haulBar .btn{padding:6px 12px}'; document.head.appendChild(css);
  const pa = window.pickAt; window.pickAt = function (wx, wy) { if (!HP) return pa.apply(this, arguments); const s = haulSrc(HP.s.kind, HP.s.key); if (!s) return haulPickEnd(); const x = Math.floor(wx), y = haulFloor(x, Math.floor(wy));
    if (y === null || !(y < surf(x) || seen(x, y))) return toast('Pick an open spot with a floor under it.'); if (haulTaken(x, y)) return toast('Something is already standing there.'); const [bw, bh] = haulWH(s); if (bw > 1 && !bigFits(x, y, bw, bh, s.kind === 'decor' ? S.decor.find(d => d.x === s.x && d.y === s.y) : null)) return toast(`It needs open space ${bw} wide and ${bh} tall, with a floor under it.`); if (haulStart(s, x, y)) haulPickEnd(); };
  addEventListener('keydown', e => { if (e.key === 'Escape' && HP) { haulPickEnd(); e.stopPropagation(); } }, true);
  addEventListener('pointermove', e => { if (HP && e.pointerType === 'mouse') { const w = worldAt(e.clientX, e.clientY); HP.mx = Math.floor(w.x); HP.my = Math.floor(w.y); } });
  const tm = window.titleScreen; window.titleScreen = function () { haulPickEnd(); return tm.apply(this, arguments); };
  // the crew does nothing else until the job is done
  const br = window.brain; window.brain = function (a) { if (a.haul) { const j = haulJobs().find(o => o.id === a.haul); if (!j) a.haul = null; else { if (j.st === 'go' && !a.path) { const gx = KX(j.route[0]), gy = KY(j.route[0]); if (Math.abs(a.x - gx) > 1 || Math.abs(a.y - gy) > 1) goTo(a, (x, y) => Math.abs(x - gx) <= 1 && Math.abs(y - gy) <= 1, null, 24000); else a.goal = 'Getting a grip on the ' + j.name; } return; } } return br.apply(this, arguments); };
  const ss = window.simStep; window.simStep = function (dt) { const r = ss.apply(this, arguments); if (S && S.x50 && S.x50.carry && S.x50.carry.length) for (const j of S.x50.carry.slice()) haulStep(j, dt); return r; }; })();
function haulDone(j) { S.x50.carry = S.x50.carry.filter(o => o !== j); for (const a of S.ants) if (a.haul === j.id) { a.haul = null; a.path = null; a.px = a.x; a.py = a.y; a.goal = ''; a.think = 0; } }
function haulDrop(j, x, y) { // set it down for good
  if (j.kind === 'radio') { S.x50.radio.x = x; const ry = haulFloor(x, y); S.x50.radio.y = ry === null ? y : ry; } else { let k = 0; while (haulTaken2(j, x, y) && k++ < 8) x += k % 2 ? k : -k; const fy = haulFloor(x, y); S.decor.push({ x, y: fy === null ? y : fy, k: j.dk, ...(j.b ? { b: 1 } : {}), ...(j.sz > 1 ? { s: j.sz } : {}) }); }
  addFx(x, y, '✿', '#fff'); haulDone(j); }
const haulTaken2 = (j, x, y) => (S.decor || []).some(d => d.x === x && d.y === y);
function haulStep(j, dt) {
  const crew = S.ants.filter(a => a.haul === j.id && !a.dead), gx = KX(j.route[0]), gy = KY(j.route[0]);
  if (j.st === 'go') { if (!haulSrc(j.kind, j.key)) return haulDone(j); const near = crew.filter(a => Math.abs(a.x - gx) <= 1 && Math.abs(a.y - gy) <= 1).length;
    if (!crew.length || S.t - j.t > 150) { toast(`Nobody could reach the ${j.name}. Try again later.`, 'bad'); return haulDone(j); }
    if (near >= crew.length || (near && S.t - j.t > 40)) { for (const a of crew) if (!(Math.abs(a.x - gx) <= 1 && Math.abs(a.y - gy) <= 1)) a.haul = null; // late ones go back to work
      if (j.kind === 'cur') { const id = j.dk.slice(4); (S.x50.cgone ||= []).push(j.key); S.curioGot ||= []; S.curios ||= {}; if (!S.curioGot.includes(j.key)) { S.curioGot.push(j.key); if (!S.curios[id]) { S.curios[id] = S.day + 1; addResearch(CUR[id].rw); toast(`Found: ${CUR[id].name}! (+${CUR[id].rw} research) ${CUR[id].note}`, 'good', undefined, { x: gx, y: gy }); } } }
      else if (j.kind === 'decor') S.decor = S.decor.filter(d => !(d.x === j.x && d.y === j.y && d.k === j.dk));
      j.sx = j.x; j.sy = j.y; j.st = 'lift'; j.u = 0; j.i = 0; }
    return; }
  if (!crew.length) return haulDrop(j, Math.round(j.x), Math.round(j.y)); // the crew is gone: it stays where they left it
  if (j.st === 'lift') { j.u += dt / 0.8; const u = Math.min(1, j.u); j.x = j.sx + (gx - j.sx) * u; j.y = j.sy + (gy - j.sy) * u; if (j.u >= 1) { j.st = 'carry'; j.u = 0; } }
  else { if (j.i + 1 < j.route.length) { const nk = j.route[j.i + 1]; if (SOLID[getT(KX(nk), KY(nk))]) { const p = haulRoute({ x: KX(j.route[j.i]), y: KY(j.route[j.i]) }, j.tx, j.ty); if (!p) { toast(`The way is blocked, so the ${j.name} was set down.`, 'bad', undefined, { x: j.x, y: j.y }); return haulDrop(j, KX(j.route[j.i]), KY(j.route[j.i])); } j.route = p; j.i = 0; j.u = 0; return; }
      j.u += dt * (j.b ? 0.8 : 1) * (1.1 + 0.9 * Math.min(1, crew.length / Math.max(1, j.b ? bigCrew(j.cid) : j.n))); while (j.u >= 1 && j.i + 1 < j.route.length) { j.u--; j.i++; } }
    const a = j.route[j.i], b = j.route[Math.min(j.i + 1, j.route.length - 1)], u = j.i + 1 < j.route.length ? j.u : 0; j.x = KX(a) + (KX(b) - KX(a)) * u; j.y = KY(a) + (KY(b) - KY(a)) * u; j.dir = Math.sign(KX(b) - KX(a)) || j.dir || 1; j.ang = b === a ? 0 : Math.atan2(KY(b) - KY(a), KX(b) - KX(a)); }
  if (j.kind === 'radio' && !j.b) { S.x50.radio.x = j.x; S.x50.radio.y = j.y - 0.28; }
  const tx = KX(j.route[j.i]), ty = KY(j.route[j.i]), w = j.b || j.sz > 1 ? Math.min(0.8, haulWH(j)[0] * 0.8 / Math.max(1, crew.length - 1)) : 0.45; // shoulder to shoulder underneath
  crew.forEach((a, i) => { const o = (i - (crew.length - 1) / 2) * w; a.x = tx; a.y = ty; a.path = null; a.act = null; a.px = j.x + o * Math.abs(Math.cos(j.ang || 0)); a.py = j.y + o * Math.abs(Math.sin(j.ang || 0)); a.ang = j.st === 'carry' ? j.ang : 0; a.dir = j.dir || 1; a.goal = `Carrying the ${j.name}`; });
  if (j.st === 'carry' && j.i + 1 >= j.route.length) { const nm = j.name; haulDrop(j, j.tx, j.ty); toast(`The ${nm} is in its new place.`, 'good', undefined, { x: j.tx, y: j.ty }); if (typeof sfx === 'function') try { sfx('tap'); } catch (e) { } } }
X50.ticks.push(() => { if (!S.home || S.demo) return; const drop = o => { if (o.b) { const w = decSize(o.k ? o : { b: 1, k: 'cur:radio' })[0], x0 = o.x - (w >> 1); for (let x = x0; x < x0 + w; x++) if (getT(x, o.y) !== T.AIR || getT(x, o.y + 1) !== T.AIR) return; o.y++; return; } if (o.y === Math.round(o.y) && getT(o.x, o.y) === T.AIR && getT(o.x, o.y + 1) === T.AIR) { const y = haulFloor(o.x, o.y); if (y !== null) o.y = y; } }; // when the floor is dug away, things drop to the next one
  for (const d of S.decor || []) drop(d); const r = S.x50 && S.x50.radio; if (r && r.found && !haulJobs().some(j => j.kind === 'radio')) drop(r); });
X50.draws.push((tx0, tx1) => { const z = cam.z; for (const j of haulJobs()) { if (j.st === 'go' || j.x < tx0 - 3 || j.x > tx1 + 3) { if (j.st === 'go') haulGhost(j, j.tx, j.ty, z); continue; } haulGhost(j, j.tx, j.ty, z); if (j.b) { const [bw, bh] = haulWH(j), up = j.st === 'lift' ? Math.min(1, j.u) : 1, bb = Math.sin(S.t * 7) * z * 0.05, kk = j.kind === 'cur' && CUR[j.cid].where === 'u' ? (1 - up) * (bh >> 1) : 0; ctx.save(); ctx.translate(wsx(j.x + 0.5), wsy(j.y + 1 + kk) - z * 0.34 * up + bb); ctx.rotate(j.st === 'carry' ? Math.sin(S.t * 3.5) * 0.015 : 0); bigDraw(j.cid, -bw * z / 2, -bh * z, z); ctx.restore(); continue; } if (j.kind === 'radio') continue; const bob = Math.sin(S.t * 9) * z * 0.03; ctx.save(); decorPiece(j.dk, wsx(j.x + 0.5), wsy(j.y + 1) - z * 0.34 + bob, z * (j.sz || 1), S.t); ctx.restore(); }
  if (HP && HP.mx !== undefined) { const y = haulFloor(HP.mx, HP.my); if (y !== null) haulGhost(HP.s, HP.mx, y, z); } });
function haulGhost(s, x, y, z) { ctx.save(); ctx.globalAlpha = 0.45; const [bw, bh] = haulWH(s); if (s.b) bigDraw(s.cid || s.id, wsx(x + 0.5) - bw * z / 2, wsy(y + 1) - bh * z, z); else if (s.kind === 'radio') { ctx.fillStyle = '#b8463a'; ctx.beginPath(); ctx.roundRect(wsx(x + 0.5) - z * 0.47, wsy(y + 1) - z * 0.62, z * 0.95, z * 0.62, z * 0.1); ctx.fill(); } else decorPiece(s.dk, wsx(x + 0.5), wsy(y + 1), z * (s.sz || 1), S.t); ctx.globalAlpha = 0.9; ctx.setLineDash([4, 4]); ctx.strokeStyle = '#ffe9c4'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(wsx(x + 0.5), wsy(y + 1), z * 0.62 * Math.max(1, bw * 0.8), z * 0.16, 0, 0, TAU); ctx.stroke(); ctx.restore(); }
