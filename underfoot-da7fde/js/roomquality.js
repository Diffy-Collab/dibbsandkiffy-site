// roomquality.js — a hidden mechanic: rooms built the way ants really build them work better.
// Each room gets a quiet quality score from its size (a sweet spot per room type), its shape (wide, flat, filled-in
// chambers beat thin corridors and ragged scraps) and where it sits (nurseries deep, middens away from the brood, the
// sun chamber near the top). A great room works about 25% better, a poor one about 15% worse. Lots of tiny rooms of
// the same type each count for less, so spamming minimum-size rooms doesn't pay. Players only see it as wording in the
// room's info panel and a sparkle when a fine room is finished.
'use strict';
const RQ_IDEAL = { // [smallest ideal size, biggest ideal size, depth below the surface: [min, max]]
  nursery: [12, 24, [5, 99]], eggs: [8, 16, [5, 99]], pupae: [8, 16, [5, 99]], queen: [16, 28, [7, 99]], court: [14, 30, [6, 99]],
  store: [10, 20, [2, 16]], granary: [10, 24, [3, 22]], honey: [8, 16, [5, 99]], midden: [8, 30, [2, 99]], spoil: [6, 20, [0, 8]],
  garden: [10, 24, [4, 99]], glow: [8, 20, [6, 99]], barracks: [10, 24, [1, 12]], rest: [8, 20, [3, 99]], sun: [8, 16, [0, 5]],
  winterhall: [16, 40, [10, 99]], barn: [10, 24, [2, 99]],
};
let RQ = new Map(), rqLabels = null, rqT = -99; // tile key -> multiplier
function rqScore(L, all) {
  const I = RQ_IDEAL[L.r] || [8, 20, [0, 99]], keys = L.keys.filter(k => getT(KX(k), KY(k)) === T.AIR || getT(KX(k), KY(k)) === T.WATER), n = keys.length; if (!n) return null;
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const k of keys) { const x = KX(k), y = KY(k); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const w = x1 - x0 + 1, h = y1 - y0 + 1, fill = n / (w * h), a = w / h, min = (typeof RREQ !== 'undefined' && RREQ[L.r]) ? RREQ[L.r][0] : 4;
  let size = n < I[0] ? 0.25 + 0.75 * clamp((n - min) / Math.max(1, I[0] - min), 0, 1) : n <= I[1] ? 1 : Math.max(0.75, 1 - (n - I[1]) / (I[1] * 2));
  const same = all.filter(o => o.r === L.r).length; if (same >= 3 && n < I[0]) size *= 0.7; // a scatter of little rooms of one kind
  const aspect = a < 1 ? 0.45 + 0.35 * a : a <= 5 ? 1 : Math.max(0.4, 1 - (a - 5) * 0.15);
  const shape = clamp((fill - 0.35) / 0.35, 0, 1) * aspect * (h < 2 && L.r !== 'spoil' ? 0.35 : 1); // a one-tile-high strip is a corridor, not a chamber
  const depth = (y0 + y1) / 2 - surf(Math.round((x0 + x1) / 2));
  let place = depth < I[2][0] ? clamp(1 - (I[2][0] - depth) / 6, 0.3, 1) : depth > I[2][1] ? clamp(1 - (depth - I[2][1]) / 10, 0.3, 1) : 1;
  if (L.r === 'midden' || L.r === 'nursery' || L.r === 'eggs' || L.r === 'pupae') { // keep the trash away from the brood
    const other = all.filter(o => L.r === 'midden' ? /nursery|eggs|pupae/.test(o.r) : o.r === 'midden');
    const near = other.some(o => Math.hypot(o.x - L.x, o.y - L.y) < 8); if (near) place *= 0.6; }
  const q = clamp((0.4 * size + 0.4 * shape + 0.2 * place) * (0.6 + 0.4 * Math.min(size, shape)) * (0.75 + 0.25 * place), 0, 1); // a room has to be both big enough and well shaped
  return { q, size, shape, place, n, w, h };
}
function rqUpdate(force) {
  if (!S || !S.roomLabels) return; if (!force && S.roomLabels === rqLabels && S.t - rqT < 10) return; rqLabels = S.roomLabels; rqT = S.t;
  const M = new Map(); for (const L of S.roomLabels) { if (!L.keys) continue; const s = rqScore(L, S.roomLabels); L.rq = s; if (!s) continue; const m = s.q < 0.5 ? 0.85 + 0.3 * s.q : 1 + 0.5 * (s.q - 0.5); /* poor 0.85, ordinary 1, great 1.25 */ for (const k of L.keys) M.set(k, m); }
  RQ = M;
  const X = x50(); X.rqGood ||= {}; // the first time a room turns out well, a little sparkle and a word
  for (const L of S.roomLabels) { if (!L.rq || L.rq.q < 0.85 || (typeof RPLAN !== 'undefined' && L.keys.some(k => RPLAN && RPLAN.has && RPLAN.has(k)))) continue; const id = L.r + '@' + Math.min(...L.keys);
    if (X.rqGood[id]) continue; X.rqGood[id] = 1; if (S.t < 5) continue; for (let i = 0; i < 6; i++) addFx(L.x + (R() - 0.5) * L.rq.w * 0.7, L.y + 1 + R() * L.rq.h * 0.6, '✦', '#ffe58a');
    if (typeof chron === 'function') chron('colony', `The ${ROOMS[L.r].name.toLowerCase()} turned out well. The ants like it.`, { x: L.x, y: Math.round(L.y) + 1 }); }
}
const rqMul = k => RQ.get(k) || 1;
X50.ticks.push(() => { rqUpdate();
  // healing in rest halls and barracks follows how good the room is (base rates are 0.45 and 1.5 a second in sim.js)
  for (const a of S.ants) { if (a.dead || a.hp >= a.maxHp || a.hunger <= 30) continue; const k = K(a.x, a.y), r = S.rooms.get(k); if (r !== 'rest' && r !== 'barracks') continue; const m = rqMul(k); if (m !== 1) a.hp = Math.min(a.maxHp, Math.max(0, a.hp + (r === 'barracks' ? 1.5 : 0.45) * (m - 1) * perkM('heal'))); }
  // fungus and glow gardens grow faster or slower
  for (const [k, o] of S.items) { const r = S.rooms.get(k); if ((r !== 'garden' && r !== 'glow') || !o) continue; const m = rqMul(k); if (m > 1 && o.l && R() < 0.02 * (m - 1) * 3) { o.l--; if (!o.l) delete o.l; o.f = (o.f || 0) + 2; } }
});
// brood grows faster in a well-made nursery, egg room, pupa room or sun chamber
(() => { const bm = window.broodMult; window.broodMult = function (stage, room, x, y) { const v = bm.apply(this, arguments); return room && x !== undefined ? v * rqMul(K(x, y)) : v; }; })();
// the room's info panel hints at it in words, never numbers
function rqWords(L) { const s = L && L.rq; if (!s) return ''; const nm = ROOMS[L.r].name.toLowerCase();
  if (s.inside) return `Built inside ${/^the /i.test(s.inside) ? bigLow(s.inside) : 'the ' + s.inside.toLowerCase()}. The ants love it here, and work better for it.`;
  if (s.q >= 0.85) return `A well-made ${nm}: roomy, snug and in a good spot. The ants work best here.`;
  if (s.q >= 0.5) return '';
  const why = s.size < 0.6 ? 'feels cramped' : s.shape < 0.5 ? 'is an awkward shape' : 'is in an odd spot'; const tip = s.size < 0.6 ? 'Ants work best in roomy chambers.' : s.shape < 0.5 ? 'Ants like wide, flat chambers, not narrow passages.' : L.r === 'midden' ? 'A midden belongs well away from the brood.' : /nursery|eggs|pupae|queen/.test(L.r) ? 'Brood does best deep in the nest.' : 'Think about where ants would put this.';
  return `This ${nm} ${why}. ${tip}`; }
(() => { const ins = window.inspect; window.inspect = function (o, refresh) { const r = ins.apply(this, arguments);
  if (o && o.room && !refresh) { rqUpdate(true); const L = (S.roomLabels || []).find(l => l.r === o.room && l.keys && l.keys.includes(K(o.x, o.y))); const w = rqWords(L);
    if (w) { const box = $('inspect'), first = box.querySelector('div'); const html = `<div style="margin:4px 0;font-style:italic;color:${L.rq.q >= 0.85 ? '#9be38a' : '#ffcf7a'}">${esc(w)}</div>`; if (first) first.insertAdjacentHTML('afterend', html); else box.insertAdjacentHTML('beforeend', html); } }
  return r; }; })();
// ---------- quiet visual clues that grow as a room gets closer to ideal ----------
// a warm inner glow from about halfway up, floating motes as it gets good, and a small touch of its own once it's great
const rqGeo = new WeakMap();
function rqCols(L) { let g = rqGeo.get(L); if (g) return g; const cols = new Map(), path = new Path2D();
  for (const k of L.keys) { const x = KX(k), y = KY(k); if (getT(x, y) !== T.AIR && getT(x, y) !== T.WATER) continue; const c = cols.get(x); if (!c) cols.set(x, { t: y, b: y }); else { c.t = Math.min(c.t, y); c.b = Math.max(c.b, y); } }
  g = { cols, xs: [...cols.keys()].sort((a, b) => a - b) }; rqGeo.set(L, g); return g; }
function rqTouch(r, g, z, t) { // one small, fitting detail per room type, drawn only when the room is great
  const xs = g.xs; if (xs.length < 2) return; const pick = f => xs[Math.min(xs.length - 1, Math.floor(f * xs.length))], C = x => g.cols.get(x);
  ctx.save(); ctx.lineCap = 'round';
  if (r === 'nursery' || r === 'eggs' || r === 'pupae') { ctx.strokeStyle = 'rgba(255,250,235,.35)'; ctx.lineWidth = Math.max(0.6, z * 0.02); // fine silk threads under the ceiling
    for (let i = 0; i < 3; i++) { const a = pick(0.15 + i * 0.28), b = pick(0.3 + i * 0.28); if (!C(a) || !C(b)) continue; const ya = wsy(C(a).t) + z * 0.1, yb = wsy(C(b).t) + z * 0.1; ctx.beginPath(); ctx.moveTo(wsx(a + 0.5), ya); ctx.quadraticCurveTo((wsx(a + 0.5) + wsx(b + 0.5)) / 2, Math.max(ya, yb) + z * 0.35, wsx(b + 0.5), yb); ctx.stroke(); } }
  else if (r === 'queen' || r === 'court') { for (let i = 0; i < 5; i++) { const x = pick(0.1 + i * 0.2), c = C(x); if (!c) continue; ctx.fillStyle = ['#ffb6c8', '#ffe08a', '#ffffff'][i % 3]; ctx.globalAlpha = 0.6; ctx.beginPath(); ctx.ellipse(wsx(x + 0.3 + hash(x, i, 3) * 0.4), wsy(c.b + 1) - z * 0.05, z * 0.09, z * 0.05, hash(x, i, 4) * 3, 0, TAU); ctx.fill(); } } // petals strewn on the floor
  else if (r === 'store' || r === 'granary' || r === 'honey') { ctx.fillStyle = 'rgba(255,200,90,.45)'; for (let i = 0; i < 3; i++) { const x = pick(0.2 + i * 0.3), c = C(x); if (!c) continue; const y = wsy(c.t) + z * 0.08 + ((t * 0.4 + i * 0.37) % 1) * z * 0.25; ctx.beginPath(); ctx.ellipse(wsx(x + 0.5), y, z * 0.04, z * 0.06, 0, 0, TAU); ctx.fill(); } } // slow amber drips
  else if (r === 'rest' || r === 'winterhall') { for (let i = 0; i < 3; i++) { const x = pick(0.2 + i * 0.3), c = C(x); if (!c) continue; ctx.fillStyle = 'rgba(120,170,80,.55)'; ctx.beginPath(); ctx.ellipse(wsx(x + 0.5), wsy(c.b + 1) - z * 0.08, z * 0.3, z * 0.1, 0, Math.PI, 0); ctx.fill(); } } // soft moss pillows
  else if (r === 'garden' || r === 'glow' || r === 'barn') { for (let i = 0; i < 4; i++) { const x = pick(0.12 + i * 0.25), c = C(x); if (!c) continue; const bx = wsx(x + 0.5), by = wsy(c.b + 1); ctx.fillStyle = r === 'glow' ? 'rgba(140,255,210,.6)' : 'rgba(150,200,90,.6)'; ctx.fillRect(bx - z * 0.01, by - z * 0.16, z * 0.02, z * 0.16); ctx.beginPath(); ctx.ellipse(bx, by - z * 0.17, z * 0.06, z * 0.035, 0, 0, TAU); ctx.fill(); } } // extra little sprouts
  else if (r === 'barracks') { const x = pick(0.5), c = C(x); if (c) { const bx = wsx(x + 0.5), by = wsy(c.t) + z * 0.05; ctx.fillStyle = 'rgba(200,60,40,.55)'; ctx.beginPath(); ctx.moveTo(bx - z * 0.14, by); ctx.lineTo(bx + z * 0.14, by); ctx.lineTo(bx + z * 0.14, by + z * 0.32); ctx.lineTo(bx, by + z * 0.24); ctx.lineTo(bx - z * 0.14, by + z * 0.32); ctx.closePath(); ctx.fill(); } } // a little pennant
  else if (r === 'sun') { const x = pick(0.5), c = C(x); if (c) { const gr = ctx.createLinearGradient(0, wsy(c.t), 0, wsy(c.b + 1)); gr.addColorStop(0, 'rgba(255,240,180,.25)'); gr.addColorStop(1, 'rgba(255,240,180,0)'); ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(wsx(x), wsy(c.t)); ctx.lineTo(wsx(x + 1), wsy(c.t)); ctx.lineTo(wsx(x + 1.6), wsy(c.b + 1)); ctx.lineTo(wsx(x - 0.6), wsy(c.b + 1)); ctx.fill(); } } // a shaft of warm light
  else if (r === 'midden' || r === 'spoil') { for (let i = 0; i < 2; i++) { const x = pick(i ? 0.85 : 0.1), c = C(x); if (!c) continue; ctx.strokeStyle = 'rgba(110,160,70,.55)'; ctx.lineWidth = Math.max(0.8, z * 0.025); const bx = wsx(x + 0.5), by = wsy(c.b + 1); for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(bx + k * z * 0.12, by - z * 0.2, bx + k * z * 0.22, by - z * 0.32); ctx.stroke(); } } } // a tuft of fern
  ctx.restore();
}
X50.draws.push((tx0, tx1, ty0, ty1) => { if (!S.roomLabels || cam.z < 7) return; const z = cam.z;
  for (const L of S.roomLabels) { const s = L.rq; if (!s || s.q < 0.6 || L.x < tx0 - 15 || L.x > tx1 + 15 || L.y < ty0 - 15 || L.y > ty1 + 15) continue;
    const g = rqCols(L); if (!g.xs.length) continue; const k = clamp((s.q - 0.6) / 0.4, 0, 1);
    ctx.save(); ctx.beginPath(); for (const [x, c] of g.cols) ctx.rect(wsx(x), wsy(c.t), z, (c.b - c.t + 1) * z); ctx.clip(); // stays inside the room
    const x0 = g.xs[0], x1 = g.xs[g.xs.length - 1] + 1, cx = wsx((x0 + x1) / 2), cy = wsy(L.y + 1 + s.h * 0.5), R_ = Math.max(x1 - x0, s.h) * z * 0.7;
    const gr = ctx.createRadialGradient(cx, cy, 0, cx, cy, R_); gr.addColorStop(0, `rgba(255,214,150,${(0.13 * k).toFixed(3)})`); gr.addColorStop(1, 'rgba(255,214,150,0)'); ctx.fillStyle = gr; ctx.fillRect(cx - R_, cy - R_, R_ * 2, R_ * 2); // a warm, lived-in glow
    if (s.q >= 0.75) { const n = 2 + Math.round(k * 4); ctx.fillStyle = 'rgba(255,240,200,.55)'; for (let i = 0; i < n; i++) { const u = (S.t * 0.03 + hash(i, L.x, 7)) % 1, px = wsx(x0 + hash(i, L.y, 8) * (x1 - x0) + Math.sin(S.t * 0.5 + i) * 0.3), py = wsy(L.y + 1 + (1 - u) * s.h); ctx.globalAlpha = Math.sin(u * Math.PI) * 0.8; ctx.beginPath(); ctx.arc(px, py, Math.max(0.8, z * 0.035), 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; } // drifting motes
    if (s.q >= 0.85) rqTouch(L.r, g, z, S.t);
    ctx.restore(); }
});
