// trophies.js — the barracks trophy wall. Each kind of enemy your ants actually beat earns one trophy (a spider's fang,
// a raider's jaws, a woodpecker feather...), with a tally of how many of that kind fell and who struck the first blow.
// Every barracks has a few wall spots (wider rooms have more). When there are more trophies than spots the wall is
// full, and the player picks which ones hang there from the barracks' info panel.
'use strict';
const TROPHY = { // enemy kind -> [prize, label]
  raider: ['jaws', 'Red raider jaws'], guard: ['jaws', 'Red guard jaws'], rmajor: ['jaws', 'Raider major jaws'], slaver: ['jaws', 'Slave-maker sickle jaws'], armyant: ['jaws', 'Army ant jaws'],
  rqueen: ['wing', 'Rival queen\'s wing'], spider: ['fang', 'Wolf spider fang'], jumper: ['fang', 'Jumping spider fang'], centipede: ['pincer', 'Centipede pincers'],
  antlion: ['ajaws', 'Antlion jaws'], frog: ['medal', 'Frog-fighter\'s medal'], flicker: ['feather', 'Woodpecker feather'], anteater: ['claw', 'Anteater claw'], ladybug: ['elytron', 'Ladybug wing case'],
};
function trophyList() { const X = x50(); X.trophies ||= []; return X.trophies; }
function trophyEarn(k, by) {
  if (!TROPHY[k] && !(CDEF[k] && CDEF[k].hostile)) return; const L = trophyList(); let t = L.find(o => o.k === k);
  if (t) { t.n++; t.last = S.day + 1; return; }
  const name = TROPHY[k] ? TROPHY[k][1] : (CDEF[k].name + ' trophy');
  t = { k, n: 1, day: S.day + 1, last: S.day + 1, by: by || null }; L.push(t);
  const X = x50(); X.tshow ||= []; const cap = trophyCap(); let msg;
  if (X.tshow.length < cap) { X.tshow.push(k); msg = cap ? `New trophy for the barracks: ${name}!` : `Trophy earned: ${name}. Build a barracks to hang it on the wall.`; }
  else msg = `Trophy earned: ${name}. The trophy wall is full: open the barracks to choose which ones hang there.`;
  toast(msg, 'good', undefined, undefined); if (typeof chron === 'function') chron('colony', `Earned a trophy: ${name}${by ? ', first beaten by ' + by : ''}`);
}
(() => { const cd = window.creatureDie; window.creatureDie = function (c, killer) { const was = c && !c.dead; const r = cd.apply(this, arguments);
  try { if (was && c.dead && c.def && (c.def.hostile || c.kind === 'ladybug') && killer && killer.caste) trophyEarn(c.kind, antName(killer)); } catch (e) { }
  return r; }; })();
// big enemies that are chased away instead of killed (the anteater, the woodpecker, the frog) count once they leave beaten
const TBOSS = { anteater: 1, flicker: 1, frog: 1 };
X50.ticks.push(() => { const X = S.x50; if (!X) return; X.tseen ||= {};
  const now = new Set(); for (const c of S.ents) if (!c.dead && TBOSS[c.kind]) { now.add(c.id); X.tseen[c.id] = { k: c.kind, hurt: c.hp < c.maxHp * 0.6 }; }
  for (const id in X.tseen) if (!now.has(+id)) { const o = X.tseen[id]; delete X.tseen[id]; if (o.hurt && !trophyList().some(t => t.k === o.k && t.last === S.day + 1)) trophyEarn(o.k, null); } });
// ---------- wall spots ----------
function barracksLabels() { return (S.roomLabels || []).filter(l => l.r === 'barracks' && l.keys && l.keys.length).sort((a, b) => a.x - b.x || a.y - b.y); }
function barracksSlots(L) { const xs = new Set(); for (const k of L.keys) xs.add(KX(k)); return Math.min(5, Math.max(1, Math.floor(xs.size / 2.2))); }
function trophyCap() { return barracksLabels().reduce((n, L) => n + barracksSlots(L), 0); }
function trophiesFor(L) { const X = S.x50; if (!X || !X.trophies) return []; let off = 0; for (const o of barracksLabels()) { if (o === L || (o.x === L.x && o.y === L.y)) break; off += barracksSlots(o); }
  const show = (X.tshow || []).filter(k => X.trophies.some(t => t.k === k)); return show.slice(off, off + barracksSlots(L)).map(k => X.trophies.find(t => t.k === k)); }
// ---------- choosing what hangs on the wall ----------
function trophyScreen() {
  const X = x50(), L = trophyList(), cap = trophyCap(); X.tshow ||= []; const full = X.tshow.length >= cap;
  modal(`<div class="card cw">${cx()}${hero('r:barracks', 'Barracks', 'Trophy wall', '', 'sm')}
    ${L.length ? slotRow(full ? 'The wall is full' : `${cap - X.tshow.length} ${cap - X.tshow.length === 1 ? 'spot' : 'spots'} free`, 'A wider barracks has more', Array.from({ length: Math.min(cap, 24) }, (_, i) => { const t = L.find(q => q.k === X.tshow[i]); return t ? { img: trophyIcon(t), t: TROPHY[t.k] ? TROPHY[t.k][1] : t.k } : { free: 1 }; })).replace('class="slb"', 'class="slb many"') : '<p class="lead">No trophies yet. Each kind of enemy your soldiers beat earns one.</p>'}
    <div class="pcs">${L.map(t => { const on = X.tshow.includes(t.k), nm = TROPHY[t.k] ? TROPHY[t.k][1] : t.k; return `<div class="pc ${on ? 'now' : ''}"><span class="pp" style="background:radial-gradient(circle at 50% 40%,#8a4a34,#3a1c12)"><img src="${trophyIcon(t)}" alt="" style="display:block;height:104px;margin:0 auto"><em>×${t.n}</em></span><span class="pt2"><b>${esc(nm)}</b><span>First on day ${t.day}${t.by ? ' by ' + esc(t.by) : ''}</span><span class="pf"><button class="btn ${on ? 'ghost' : 'sun'}" ${!on && full ? 'disabled' : ''} onclick="trophyToggle('${t.k}',${!on})">${on ? 'Take down' : full ? 'Wall is full' : 'Hang it up'}</button></span></span></div>`; }).join('')}</div></div>`, { dismiss: true });
}
function trophyToggle(k, on) { const X = x50(); X.tshow ||= []; X.tshow = X.tshow.filter(o => o !== k); if (on && X.tshow.length < trophyCap()) X.tshow.push(k); trophyScreen(); }
function trophyIcon(t) { const c = document.createElement('canvas'); c.width = c.height = 88; const g0 = ctx; ctx = c.getContext('2d'); try { barracksTrophy(44, 56, 48, 60, t, 0.3); } finally { ctx = g0; } return c.toDataURL(); }
(() => { const ins = window.inspect; window.inspect = function (o, refresh) { const r = ins.apply(this, arguments);
  if (o && o.room === 'barracks' && !refresh) { const n = trophyList().length, cap = trophyCap(), box = $('inspect');
    box.insertAdjacentHTML('beforeend', `<div style="margin-top:6px">Trophies: <b>${Math.min(n, cap)}</b> of <b>${cap}</b> wall spots${n > cap ? ' (full)' : ''}</div><button class="btn" style="margin-top:6px;width:100%" onclick="trophyScreen()">Trophy wall</button>`); }
  return r; }; })();
// ---------- drawing ----------
function barracksTrophy(X, Y, s, z, tr, h) {
  const ow = Math.max(0.8, z * 0.025), top = Y - s * 0.62, bot = Y + s * 0.62, w = s * 0.5;
  ctx.save(); ctx.lineJoin = ctx.lineCap = 'round';
  const pegY = top - s * 0.42;
  const shield = (k) => { ctx.beginPath(); ctx.moveTo(X - w * k, top + s * 0.12 * k); ctx.quadraticCurveTo(X - w * k, top - s * 0.04, X - w * 0.6 * k, top - s * 0.04); ctx.quadraticCurveTo(X, top + s * 0.06, X + w * 0.6 * k, top - s * 0.04); ctx.quadraticCurveTo(X + w * k, top - s * 0.04, X + w * k, top + s * 0.12 * k);
    ctx.lineTo(X + w * k, Y + s * 0.2); ctx.quadraticCurveTo(X + w * k, bot - s * 0.2, X, bot - s * (1 - k) * 0.4); ctx.quadraticCurveTo(X - w * k, bot - s * 0.2, X - w * k, Y + s * 0.2); ctx.closePath(); };
  const peg = () => { ctx.fillStyle = '#5a3a1e'; ctx.beginPath(); ctx.arc(X, pegY, s * 0.07, 0, TAU); ctx.fill(); ctx.strokeStyle = '#1e1006'; ctx.lineWidth = ow; ctx.stroke(); ctx.fillStyle = 'rgba(255,230,190,.5)'; ctx.beginPath(); ctx.arc(X - s * 0.025, pegY - s * 0.025, s * 0.025, 0, TAU); ctx.fill(); };
  if (!tr) { peg(); ctx.setLineDash([s * 0.08, s * 0.07]); ctx.strokeStyle = 'rgba(255,230,190,.22)'; ctx.lineWidth = Math.max(0.6, z * 0.02); shield(1); ctx.stroke(); ctx.restore(); return; } // an empty spot waiting for a trophy
  ctx.strokeStyle = 'rgba(230,210,170,.85)'; ctx.lineWidth = Math.max(0.6, z * 0.018); ctx.beginPath(); ctx.moveTo(X - w * 0.6, top + s * 0.12); ctx.lineTo(X, pegY); ctx.lineTo(X + w * 0.6, top + s * 0.12); ctx.stroke(); peg();
  if (h < 0.55) for (const sd of [-1, 1]) { ctx.save(); ctx.translate(X, Y); ctx.rotate(sd * 0.7); const tg = ctx.createLinearGradient(-s * 0.06, 0, s * 0.06, 0); tg.addColorStop(0, '#c86a4a'); tg.addColorStop(1, '#6a2a1a'); ctx.fillStyle = tg; // crossed rose thorns behind
    ctx.beginPath(); ctx.moveTo(-s * 0.07, s * 0.85); ctx.lineTo(0, -s * 0.95); ctx.lineTo(s * 0.07, s * 0.85); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#2a0e06'; ctx.lineWidth = ow * 0.8; ctx.stroke(); ctx.restore(); }
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.save(); ctx.translate(s * 0.06, s * 0.08); shield(1); ctx.fill(); ctx.restore();
  const pg = ctx.createLinearGradient(X - w, top, X + w, bot); pg.addColorStop(0, '#b07a44'); pg.addColorStop(0.5, '#86542a'); pg.addColorStop(1, '#4e2e14'); ctx.fillStyle = pg; shield(1); ctx.fill(); ctx.strokeStyle = '#1e1006'; ctx.lineWidth = ow * 1.4; ctx.stroke();
  ctx.save(); shield(1); ctx.clip(); ctx.strokeStyle = 'rgba(40,20,6,.35)'; ctx.lineWidth = Math.max(0.5, z * 0.012); for (let k = -3; k <= 3; k++) { ctx.beginPath(); ctx.moveTo(X + k * w * 0.28, top - s * 0.1); ctx.bezierCurveTo(X + k * w * 0.28 + s * 0.06, Y - s * 0.2, X + k * w * 0.28 - s * 0.06, Y + s * 0.2, X + k * w * 0.28, bot); ctx.stroke(); } ctx.restore();
  ctx.fillStyle = 'rgba(0,0,0,.22)'; shield(0.8); ctx.fill(); ctx.strokeStyle = 'rgba(255,220,170,.35)'; ctx.lineWidth = Math.max(0.5, z * 0.014); ctx.stroke();
  ctx.fillStyle = '#e8c060'; for (const [tx, ty] of [[-0.78, -0.42], [0.78, -0.42], [-0.7, 0.32], [0.7, 0.32]]) { ctx.beginPath(); ctx.arc(X + tx * w, Y + ty * s, s * 0.035, 0, TAU); ctx.fill(); }
  trophyPrize(TROPHY[tr.k] ? TROPHY[tr.k][0] : 'jaws', X, Y - s * 0.08, s, z, ow);
  ctx.fillStyle = '#d8b060'; ctx.beginPath(); ctx.roundRect(X - s * 0.18, Y + s * 0.32, s * 0.36, s * 0.1, s * 0.02); ctx.fill(); ctx.strokeStyle = '#5a3a0a'; ctx.lineWidth = ow * 0.6; ctx.stroke(); // brass tag
  if (tr.n > 1 && z >= 14) { ctx.fillStyle = '#3a2408'; ctx.font = `800 ${Math.max(6, s * 0.09)}px Nunito, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('×' + tr.n, X, Y + s * 0.375); }
  else { ctx.strokeStyle = 'rgba(60,40,10,.6)'; ctx.lineWidth = Math.max(0.4, z * 0.008); ctx.beginPath(); ctx.moveTo(X - s * 0.12, Y + s * 0.37); ctx.lineTo(X + s * 0.12, Y + s * 0.37); ctx.stroke(); }
  ctx.restore();
}
function trophyPrize(p, X, py, s, z, ow) {
  const shine = (x0, y0, cx1, cy1, x1, y1) => { ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = Math.max(0.5, z * 0.016); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(cx1, cy1, x1, y1); ctx.stroke(); };
  const collar = () => { ctx.fillStyle = '#c89a50'; ctx.beginPath(); ctx.roundRect(X - s * 0.14, py + s * 0.26, s * 0.28, s * 0.09, s * 0.03); ctx.fill(); ctx.strokeStyle = '#4a2a0a'; ctx.lineWidth = ow * 0.7; ctx.stroke(); };
  if (p === 'jaws' || p === 'ajaws' || p === 'pincer') { // a pair of curved jaws facing each other: ant (pale, toothed), antlion (long, brown, spiky), centipede (amber, smooth)
    const C = p === 'jaws' ? ['#fff4d8', '#b89a68', '#4a3418'] : p === 'ajaws' ? ['#c89a6a', '#6a4424', '#2a1608'] : ['#ffb860', '#a84a18', '#4a1a06'], L = p === 'ajaws' ? 1.25 : 1, teeth = p === 'pincer' ? 0 : p === 'ajaws' ? 3 : 4;
    for (const sd of [-1, 1]) { const mg = ctx.createLinearGradient(X + sd * s * 0.3, 0, X, 0); mg.addColorStop(0, C[0]); mg.addColorStop(1, C[1]); ctx.fillStyle = mg;
      ctx.beginPath(); ctx.moveTo(X + sd * s * 0.06, py + s * 0.3); ctx.quadraticCurveTo(X + sd * s * 0.36, py + s * 0.1, X + sd * s * 0.22, py - s * 0.32 * L); ctx.quadraticCurveTo(X + sd * s * 0.16, py - s * 0.42 * L, X + sd * s * 0.04, py - s * 0.36 * L);
      for (let k = 0; k < teeth; k++) { const v = py - s * 0.28 * L + k * s * 0.12; ctx.lineTo(X + sd * s * (p === 'ajaws' ? 0.15 : 0.13), v); ctx.lineTo(X + sd * s * (p === 'ajaws' ? 0.06 : 0.09), v + s * 0.05); }
      ctx.quadraticCurveTo(X + sd * s * 0.14, py + s * 0.18, X + sd * s * 0.02, py + s * 0.3); ctx.closePath(); ctx.fill(); ctx.strokeStyle = C[2]; ctx.lineWidth = ow; ctx.stroke();
      shine(X + sd * s * 0.2, py + s * 0.12, X + sd * s * 0.27, py - s * 0.08, X + sd * s * 0.2, py - s * 0.26 * L); }
    collar(); }
  else if (p === 'fang') { // a spider's fang: a glossy black hook on a hairy brown base, a bead of venom at the tip
    ctx.fillStyle = '#6a4a2a'; ctx.beginPath(); ctx.ellipse(X, py + s * 0.16, s * 0.16, s * 0.14, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#2a1608'; ctx.lineWidth = ow; ctx.stroke();
    ctx.strokeStyle = 'rgba(200,170,120,.7)'; ctx.lineWidth = Math.max(0.4, z * 0.01); for (let k = 0; k < 9; k++) { const a = Math.PI * (0.1 + k * 0.1); ctx.beginPath(); ctx.moveTo(X + Math.cos(a) * s * 0.15, py + s * 0.16 + Math.sin(a) * s * 0.13); ctx.lineTo(X + Math.cos(a) * s * 0.21, py + s * 0.16 + Math.sin(a) * s * 0.18); ctx.stroke(); }
    const fg = ctx.createLinearGradient(X - s * 0.1, py, X + s * 0.15, py); fg.addColorStop(0, '#2a2430'); fg.addColorStop(1, '#08060a'); ctx.fillStyle = fg;
    ctx.beginPath(); ctx.moveTo(X - s * 0.1, py + s * 0.1); ctx.quadraticCurveTo(X - s * 0.12, py - s * 0.3, X + s * 0.14, py - s * 0.42); ctx.quadraticCurveTo(X + s * 0.0, py - s * 0.22, X + s * 0.1, py + s * 0.1); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#000'; ctx.lineWidth = ow; ctx.stroke();
    shine(X - s * 0.06, py + s * 0.02, X - s * 0.07, py - s * 0.22, X + s * 0.06, py - s * 0.34);
    ctx.fillStyle = 'rgba(170,230,120,.9)'; ctx.beginPath(); ctx.arc(X + s * 0.16, py - s * 0.42, s * 0.035, 0, TAU); ctx.fill(); }
  else if (p === 'wing') { // a rival queen's shed wing: long, clear, with dark veins
    ctx.save(); ctx.translate(X, py); ctx.rotate(-0.25);
    const wg = ctx.createLinearGradient(-s * 0.2, -s * 0.4, s * 0.2, s * 0.3); wg.addColorStop(0, 'rgba(250,252,255,.9)'); wg.addColorStop(0.5, 'rgba(210,235,250,.8)'); wg.addColorStop(0.8, 'rgba(240,220,250,.8)'); wg.addColorStop(1, 'rgba(220,240,230,.8)'); ctx.fillStyle = wg; ctx.beginPath(); ctx.moveTo(-s * 0.05, s * 0.32); ctx.bezierCurveTo(-s * 0.22, s * 0.05, -s * 0.2, -s * 0.38, s * 0.02, -s * 0.46); ctx.bezierCurveTo(s * 0.2, -s * 0.38, s * 0.16, s * 0.05, s * 0.05, s * 0.32); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#4a3a2a'; ctx.lineWidth = ow * 0.8; ctx.stroke();
    ctx.strokeStyle = 'rgba(70,50,30,.75)'; ctx.lineWidth = Math.max(0.5, z * 0.012); ctx.beginPath(); ctx.moveTo(0, s * 0.3); ctx.lineTo(-s * 0.06, -s * 0.36); ctx.moveTo(0, s * 0.3); ctx.quadraticCurveTo(s * 0.1, -s * 0.05, s * 0.06, -s * 0.36); ctx.moveTo(-s * 0.04, -s * 0.05); ctx.lineTo(s * 0.09, -s * 0.12); ctx.moveTo(-s * 0.05, -s * 0.2); ctx.lineTo(s * 0.08, -s * 0.26); ctx.stroke();
    ctx.fillStyle = '#6a4a2a'; ctx.beginPath(); ctx.ellipse(-s * 0.03, -s * 0.16, s * 0.025, s * 0.04, 0, 0, TAU); ctx.fill(); ctx.restore(); collar(); }
  else if (p === 'feather') { // a flicker feather: salmon-red shaft, tan vane barred with black, black spots near the tip
    ctx.save(); ctx.translate(X, py); ctx.rotate(0.35);
    ctx.fillStyle = '#d8b88a'; ctx.beginPath(); ctx.moveTo(0, s * 0.34); ctx.bezierCurveTo(-s * 0.2, s * 0.1, -s * 0.16, -s * 0.36, 0, -s * 0.5); ctx.bezierCurveTo(s * 0.14, -s * 0.36, s * 0.16, s * 0.1, 0, s * 0.34); ctx.fill(); ctx.strokeStyle = '#4a3420'; ctx.lineWidth = ow * 0.7; ctx.stroke();
    ctx.save(); ctx.clip(); ctx.strokeStyle = '#1a1410'; ctx.lineWidth = Math.max(0.8, s * 0.035); for (let k = 0; k < 7; k++) { const v = s * 0.24 - k * s * 0.1; ctx.beginPath(); ctx.moveTo(-s * 0.2, v + s * 0.04); ctx.lineTo(s * 0.2, v - s * 0.04); ctx.stroke(); } ctx.restore();
    ctx.strokeStyle = '#e8604a'; ctx.lineWidth = Math.max(1, s * 0.04); ctx.beginPath(); ctx.moveTo(0, s * 0.42); ctx.quadraticCurveTo(s * 0.02, 0, 0, -s * 0.48); ctx.stroke(); ctx.restore(); }
  else if (p === 'claw') { // an anteater's claw: huge, cream and curved, ridged at the base
    const cg = ctx.createLinearGradient(X - s * 0.2, py - s * 0.4, X + s * 0.2, py + s * 0.3); cg.addColorStop(0, '#f6eedc'); cg.addColorStop(0.6, '#c8b898'); cg.addColorStop(1, '#7a6a50'); ctx.fillStyle = cg;
    ctx.beginPath(); ctx.moveTo(X - s * 0.18, py + s * 0.28); ctx.quadraticCurveTo(X - s * 0.2, py - s * 0.2, X + s * 0.2, py - s * 0.44); ctx.quadraticCurveTo(X + s * 0.04, py - s * 0.12, X + s * 0.14, py + s * 0.28); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#4a3a24'; ctx.lineWidth = ow; ctx.stroke();
    ctx.strokeStyle = 'rgba(90,70,40,.5)'; ctx.lineWidth = Math.max(0.5, z * 0.012); for (let k = 0; k < 3; k++) { const v = py + s * 0.22 - k * s * 0.07; ctx.beginPath(); ctx.moveTo(X - s * 0.16, v); ctx.quadraticCurveTo(X - s * 0.02, v - s * 0.04, X + s * 0.12, v); ctx.stroke(); }
    shine(X - s * 0.12, py + s * 0.1, X - s * 0.12, py - s * 0.18, X + s * 0.12, py - s * 0.38); collar(); }
  else if (p === 'elytron') { // a ladybug's wing case: a glossy red half-dome with black spots
    const eg = ctx.createRadialGradient(X - s * 0.08, py - s * 0.12, s * 0.02, X, py, s * 0.34); eg.addColorStop(0, '#ff8a70'); eg.addColorStop(0.5, '#d8281c'); eg.addColorStop(1, '#7a0e08'); ctx.fillStyle = eg;
    ctx.beginPath(); ctx.moveTo(X - s * 0.02, py - s * 0.36); ctx.bezierCurveTo(X + s * 0.3, py - s * 0.3, X + s * 0.34, py + s * 0.2, X - s * 0.02, py + s * 0.32); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#3a0604'; ctx.lineWidth = ow; ctx.stroke();
    ctx.fillStyle = '#140808'; for (const [dx, dy, r] of [[0.1, -0.16, 0.06], [0.18, 0.04, 0.07], [0.06, 0.16, 0.05]]) { ctx.beginPath(); ctx.arc(X + dx * s, py + dy * s, r * s, 0, TAU); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.ellipse(X + s * 0.06, py - s * 0.22, s * 0.06, s * 0.025, -0.4, 0, TAU); ctx.fill(); }
  else { // a medal for beating a frog: a gold disc on a ribbon with a lily pad pressed into it
    ctx.fillStyle = '#3a7ac0'; ctx.beginPath(); ctx.moveTo(X - s * 0.12, py - s * 0.4); ctx.lineTo(X - s * 0.04, py - s * 0.08); ctx.lineTo(X + s * 0.04, py - s * 0.08); ctx.lineTo(X + s * 0.12, py - s * 0.4); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#1a3a60'; ctx.lineWidth = ow * 0.7; ctx.stroke();
    const mg = ctx.createRadialGradient(X - s * 0.06, py + s * 0.02, s * 0.02, X, py + s * 0.08, s * 0.2); mg.addColorStop(0, '#fff1a8'); mg.addColorStop(0.6, '#e8b030'); mg.addColorStop(1, '#8a5a10'); ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(X, py + s * 0.08, s * 0.18, 0, TAU); ctx.fill(); ctx.strokeStyle = '#5a3a08'; ctx.lineWidth = ow; ctx.stroke();
    ctx.fillStyle = '#5aa83a'; ctx.beginPath(); ctx.moveTo(X, py + s * 0.08); ctx.arc(X, py + s * 0.08, s * 0.1, -0.3, Math.PI * 1.7); ctx.closePath(); ctx.fill(); }
}
