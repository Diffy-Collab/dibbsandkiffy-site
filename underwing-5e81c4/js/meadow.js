// meadow.js — the world outside: flower patches, landmarks, weather, seasons, and how your visits help the flowers.
'use strict';
const WORLD_R = 4700;
const GROUND = x => { const s = S ? S.seed : 1; return (fbm1(x / 420 + 40, s + 3, 3) - 0.5) * 70 * sstep(330, 900, Math.abs(x)); }; // y of the ground, 0 at the tree
const inBloom = (f, y) => { const F = FLOWERS[f]; return F.to >= YDAYS ? y >= F.from || y < F.to - YDAYS : y >= F.from && y < F.to; };
const blooming = p => inBloom(p.f, ydayF()) || (p.always && season() !== 3);
const bloomIdx = () => { const y = ydayF(), L = FLOWERS.filter(f => inBloom(f.i, y)).map(f => f.i); return L.length ? L : [FI.clover]; };
const bloomK = p => { const F = FLOWERS[p.f], y = ydayF(); if (p.always) return season() === 3 ? 0 : 1; let a = y - F.from, b = F.to - y; if (F.to >= YDAYS && y < F.from) { a = y + YDAYS - F.from; b = F.to - YDAYS - y; } return clamp(Math.min((a + 0.15) / 0.5, b / 0.5), 0, 1); };
const PCAP = p => p.n * 2.6;
function headPos(p, i) { const n = p.heads.length, h = p.heads[((i % n) + n) % n]; return [p.x + h[0], GROUND(p.x + h[0]) - (FLOWERS[p.f].tree ? h[1] : (FLOWERS[p.f].h || 30) * h[2])]; }
function makeHeads(p) {
  const F = FLOWERS[p.f], out = [], n = F.tree ? 14 : clamp(Math.round(p.n), 4, 26); for (let i = 0; i < n; i++) {
    if (F.tree) { const a = hash(p.id, i, 11) * TAU, r = Math.sqrt(hash(p.id, i, 12)); out.push([Math.cos(a) * r * 105, 205 + Math.sin(a) * r * 70, 1]); }
    else { const w = 22 + n * (F.h > 60 ? 9 : 7); out.push([((i + hash(p.id, i, 11)) / n - 0.5) * 2 * w * 0.5 * 1.6, 0, 0.72 + hash(p.id, i, 12) * 0.5]); } }
  p.heads = out;
}
function addPatch(f, x, n) { const p = { id: S.nid++, f, x, n, st: 0, sp: 0, known: 0, set: 1, pol: 0, dance: 0, spider: 0, br: 0 }; p.br = Math.round((x > 0 ? 1 : -1) * (25 + hash(p.id, 7, S.seed) * 130)); p.d = Math.abs(x); p.st = PCAP(p); p.sp = PCAP(p) * FLOWERS[f].p; makeHeads(p); S.patches.push(p); return p; }
// the giant trunk fills the near left side, so blossom trees and pines there trade places with something the same distance away on the right
function clearTrunk() {
  if (S.cfg.site !== 'oak' && S.cfg.site !== 'willow') return; const lim = -1480 * siteOf().w, set = (p, x) => { p.x = x; if (p.d !== undefined) { p.d = Math.abs(x); p.br = (x > 0 ? 1 : -1) * Math.abs(p.br || 40); } }, isT = o => o.k ? o.k === 'pine' : FLOWERS[o.f].tree;
  for (const p of [...S.patches, ...S.marks]) if (isT(p) && p.x < 0 && p.x > lim) { const q = [...S.patches, ...S.marks].filter(o => o.x > 0 && !isT(o)).sort((a, b) => Math.abs(a.x + p.x) - Math.abs(b.x + p.x))[0]; if (!q) continue; const x = p.x; set(p, q.x); set(q, x); }
}
function makeMeadow() {
  const r = rng(S.seed * 7 + 13), mix = siteOf().mix, lands = []; for (const k in mix) for (let i = 0; i < mix[k]; i++) lands.push(k);
  const slots = []; for (const sd of [-1, 1]) for (let x = 430 + r() * 80; x < WORLD_R - 150; x += 215 + r() * 120) slots.push(sd * x); S.slots = [];
  // the land changes as you walk: each stretch of about 900 steps has one kind of country
  const landAt = x => lands[Math.floor(hash(Math.floor(x / 900), 3, S.seed) * lands.length)]; S.lands = {}; for (let i = -6; i <= 6; i++) S.lands[i] = landAt(i * 900 + 10);
  const special = (from, to) => { const c = slots.filter(x => Math.abs(x) > from && Math.abs(x) < to); const x = c[Math.floor(r() * c.length)]; slots.splice(slots.indexOf(x), 1); return x; };
  S.marks = [{ k: 'pond', x: special(siteOf().wet ? 400 : 600, siteOf().wet ? 700 : 1300) }, { k: 'pine', x: special(600, 1500) }, { k: 'pine', x: special(2300, 3800) }, { k: 'pond', x: special(2400, 4200) }];
  const near = [['dandelion', 900], ['willow', 1300], ['clover', 1000], ['goldenrod', 1500], ['bluebell', 1600], ['lavender', 1900], ['aster', 2000], ['poppy', 2100], ['linden', 2300], ['locust', 2600], ['fireweed', 2800], ['heather', 3000], ['apple', 1900], ['sunflower', 3200], ['ivy', 3300]];
  const big = S.heir.includes('seed') ? 1.35 : 1;
  for (const [k, mx] of near) { const c = slots.filter(x => Math.abs(x) < mx); if (!c.length) continue; const x = c[Math.floor(r() * c.length)]; slots.splice(slots.indexOf(x), 1); addPatch(FI[k], x, (FLOWERS[FI[k]].tree ? 15 : 9 + r() * 6) * big); }
  const finds = []; const fs = FINDS.map((_, i) => i).sort(() => r() - 0.5);
  for (const x of slots) { const L = landAt(x), pool = FLOWERS.filter(f => f.land === L || r() < 0.12); if (r() < 0.86) { const have = new Set(S.patches.map(p => p.f)), fresh = pool.filter(f => !have.has(f.i)), f = (fresh.length && r() < 0.75 ? fresh : pool)[Math.floor(r() * (fresh.length && r() < 0.75 ? fresh : pool).length)] || FLOWERS[4]; addPatch(f.i, x, (f.tree ? 13 + r() * 5 : 7 + r() * 9) * big); } else S.slots.push(Math.round(x)); }
  fs.forEach((i, j) => { const sd = j % 2 ? 1 : -1, x = sd * (520 + (j / fs.length) * (WORLD_R - 900) + (r() - 0.5) * 160); finds.push({ i, x: Math.round(x), on: 0, got: 0 }); }); S.finds = finds;
  clearTrunk();
  // nothing stands on top of anything else
  for (const f of S.finds) { const clash = (L = [...S.patches, ...S.marks, ...S.finds]) => L.find(o => o !== f && Math.abs(o.x - f.x) < (o.k === 'pond' ? 330 : o.i !== undefined ? 260 : 125)), x0 = f.x, sd = x0 > 0 ? 1 : -1; let ok = 0; for (let k = 0; k < 40 && !ok; k++) { f.x = sd * clamp(Math.abs(x0) + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 45, 480, WORLD_R - 120); ok = !clash(); } for (let k = 0; k < 60 && !ok; k++) { f.x = sd * clamp(Math.abs(x0) + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 60, 480, WORLD_R - 120); ok = !clash([...S.marks, ...S.finds]); } if (!ok) f.x = x0; }
}
function profit(p) { // how worthwhile a trip is, for what the hive needs now
  if (!blooming(p)) return 0; const F = FLOWERS[p.f], bk = bloomK(p), n = F.s * clamp(p.st / 2, 0, 1), po = F.p * clamp(p.sp / 2, 0, 1); return (n * S.need.n + po * S.need.p) * bk / (1 + p.d / 1900);
}
function needs() { // what to fetch: nectar, pollen, water, resin. The player's sliders scale it
  const T = S.T, f = S.fetch, pw = T.pollen < T.brood * 0.45 + 6 ? 1.6 : T.pollen > T.pcap * 0.85 ? 0.05 : 0.45, sp = T.cap - T.stock;
  const per = T.stock / Math.max(1, S.pop); S.need = { n: (sp < 2 ? 0.1 : per < 0.5 ? 2.2 : per < 1 ? 1.4 : 1) * [0, 0.5, 1, 2][f[0]], p: (T.pcap ? pw : 0) * [0, 0.5, 1, 2][f[1]], w: (S.water < S.waterCap * 0.4 ? (S.temp > 29 ? 1.6 : 0.12) : S.water < S.waterCap && S.temp > 29 ? 0.8 : 0.02) * [0, 0.5, 1, 2.5][f[2]], r: (S.resin < S.resinCap ? 0.11 : 0) * [0, 0.5, 1, 4][f[3]] };
}
function choosePatch() {
  const N = S.need; let sum = 0; const opt = [];
  for (const p of S.patches) { if (!p.known || !p.set || !blooming(p)) continue; const room = PCAP(p) * 0.2 + 3; const pr = profit(p); if (pr < 0.02) continue; let w = pr * (0.35 + (p.dance || 0) * 1.2) * (p.set === 2 ? 3.2 : 1) * (p.read > S.t ? 1.35 : 1) * clamp(1.4 - (p.out || 0) / room, 0.03, 1.2); opt.push([w, p]); sum += w; }
  const wr = R(), needW = Math.max(0, N.w), needR = Math.max(0, N.r), oth = needW + needR;
  if (oth > 0 && wr < Math.min(0.5, oth / (oth + (sum ? 1.6 : 0.2)))) { const k = R() < needW / oth ? 'pond' : 'pine', m = S.marks.filter(m => m.k === k && (m.x > 0 ? m.x <= S.seenR : -m.x <= S.seenL)).sort((a, b) => Math.abs(a.x) - Math.abs(b.x))[0]; const away = S.bees.reduce((n, b) => n + (b.fl && b.want === (k === 'pond' ? 'w' : 'r') ? 1 : 0), 0); if (m && away < (k === 'pond' ? S.waterCap - S.water : S.resinCap - S.resin)) return { mark: m, id: 0, want: k === 'pond' ? 'w' : 'r' }; }
  if (!sum) return null; let r = R() * sum; for (const [w, p] of opt) { r -= w; if (r <= 0) { const F = FLOWERS[p.f], a = F.s * N.n * clamp(p.st, 0, 1), b = F.p * N.p * clamp(p.sp, 0, 1); p.want = R() * (a + b) < a ? 'n' : 'p'; return p; } } return null;
}
{ const f0 = DO.forage; DO.forage = function (b) { // trips to the pond or the pine
  if (!canFly() || S.recall || S.queue.length >= queueCap()) return f0(b); if (needScout() && S.scouts < Math.max(1, Math.min(4, S.pop / 40))) return DO.scout(b);
  const p = choosePatch(); if (!p) return S.scouts < 2 && Math.min(S.seenL, S.seenR) < WORLD_R ? DO.scout(b) : DO.idle(b);
  b.fl = 1; b.want = p.want; if (p.mark) { b.pt = 0; const m = p.mark, wide = m.k === 'pond' ? 110 : 20; goOut(b, m.x + (R() - 0.5) * wide, GROUND(m.x) - (m.k === 'pond' ? 4 : 90 + R() * 160)); b.next = 'water'; b.tm = 5; return; }
  b.pt = p.id; b.vis = 0; const h = headPos(p, R() * 99 | 0); goOut(b, h[0], h[1]); b.next = 'sip'; b.tm = 2.2; }; }
const needScout = () => { const m = Math.min(S.seenL, S.seenR); if (m >= WORLD_R) return false; const good = S.patches.filter(p => p.known && blooming(p)).length; return good < 2 + S.pop / 30 ? R() < 0.35 : R() < 0.018; };

function meadowTick(dt) {
  const dry = S.dry ? 0.18 : 1, g = dt / DAY, night = isNight(); let blooms = 0;
  for (const p of S.patches) { const bk = bloomK(p), cap = PCAP(p); if (bk > 0) { blooms++; const F = FLOWERS[p.f], wet = 0.55 + S.moist * 0.65; if (!night && F.s) p.st = Math.min(cap, p.st + cap * 2.1 * g * bk * wet * dry); if (!night) p.sp = Math.min(cap * F.p, p.sp + cap * F.p * 1.7 * g * bk); } if (p.dance) p.dance = Math.max(0, p.dance - g * 2.2); if (p.spider && R() < g * 0.7) p.spider = 0; }
  S.moist = clamp(S.moist + g * (S.wx.k === 'rain' || S.wx.k === 'storm' ? 1.6 : S.wx.k === 'snow' ? 0.3 : -0.16 - (S.temp > 28 ? 0.14 : 0)) , 0, 1);
}
function patchYear(p) { // when a bloom ends: visited flowers set seed and spread
  const goal = p.n * 1.9, k = p.pol / goal; p.pol = 0; if (k >= 1) { const o = p.n; p.n = Math.min(p.n * 1.22 + 0.6, FLOWERS[p.f].tree ? 26 : 26); if (p.n > o + 0.5) { inc('bloomed'); if (p.known) S.grew = (S.grew || []).concat(FLOWERS[p.f].n); } makeHeads(p); if (S.slots.length && R() < 0.35) { const i = S.slots.map((x, j) => [Math.abs(x - p.x), j]).sort((a, b) => a[0] - b[0])[0]; if (i[0] < 1500 && !FLOWERS[p.f].tree) { const q = addPatch(p.f, S.slots[i[1]], 6); S.slots.splice(i[1], 1); q.known = p.known && Math.abs(q.x) <= (q.x > 0 ? S.seenR : S.seenL) ? 1 : 0; } } }
  else if (k < 0.15 && p.n > 5) { p.n = Math.max(5, p.n * 0.94); makeHeads(p); }
}
function revealPatch() { const p = S.patches.filter(p => !p.known).sort((a, b) => a.d - b.d)[0]; if (p) { p.known = 1; inc('known'); if (p.x > 0) S.seenR = Math.max(S.seenR, p.x + 40); else S.seenL = Math.max(S.seenL, -p.x + 40); for (const q of S.patches) if (!q.known && (q.x > 0 ? q.x <= S.seenR : -q.x <= S.seenL)) { q.known = 1; inc('known'); } say(`New on the map: ${FLOWERS[p.f].n.toLowerCase()}`, 'good', { x: p.x, y: -60, patch: p.id }); } else gainWis(5); }
function sproutPatch() { const i = S.slots.map((x, j) => [Math.abs(x), j]).sort((a, b) => a[0] - b[0])[0], land = pick(FLOWERS.filter(f => !f.tree)); const x = i ? S.slots.splice(i[1], 1)[0] : (R() < 0.5 ? 1 : -1) * (430 + R() * 300); const p = addPatch(land.i, x, 9); p.known = 1; S.stats.known = (S.stats.known || 0) + 1; say(`${land.n} sprouts in an empty spot`, 'good', { x, y: -60, patch: p.id }); }

// ---------- weather ----------
const TBASE = [15, 16, 17, 18, 20, 21, 23, 24, 26, 27, 26, 24, 22, 20, 18, 16, 14, 11, 4, 1, 0, 1, 4, 9];
const WXN = { clear: 'Clear', cloud: 'Cloudy', rain: 'Rain', storm: 'Thunderstorm', snow: 'Snow' };
function rollWeather() {
  const s = season(), r = R(), dur = DAY * (0.35 + R() * 0.75); let k = 'clear';
  if (s === 3) k = r < 0.38 ? 'snow' : r < 0.7 ? 'cloud' : 'clear'; else { const wet = [0.2, 0.13, 0.22][s] * (S.dry ? 0 : 1) * (S.wx.k === 'rain' ? 0.25 : 1) * (S.day < 3 ? 0.3 : 1); k = r < wet ? 'rain' : r < wet + 0.28 ? 'cloud' : 'clear'; }
  S.wx = { k, u: S.t + (k === 'rain' ? dur * 0.55 : dur), wind: k === 'rain' ? 0.35 + R() * 0.3 : R() * 0.5 };
  if (k === 'rain' && S.stats.trips) say('Rain. Bees stay home', 'info');
}
function weatherTick(dt) {
  if (S.t > S.wx.u) rollWeather(); const y = ydayF(), i = Math.floor(y), b = lerp(TBASE[i], TBASE[(i + 1) % 24], y - i), t = tod();
  const sw = Math.sin((clamp(t, -0.05, 0.75) - 0.08) / 0.62 * Math.PI) * 5.2 - 1.6 - (t > 0.7 ? 2.2 : 0), wx = { clear: 1, cloud: -1.5, rain: -4, storm: -5, snow: -3 }[S.wx.k], th = S.threat ? S.threat.k === 'heat' ? 9 + S.threat.lv * 1.5 : S.threat.k === 'cold' ? -7 - S.threat.lv * 1.8 : 0 : 0;
  S.temp = lerp(S.temp, b + sw + wx + th + (S.site_t || 0), Math.min(1, dt * 0.05));
}

// odd things turn up one at a time, days apart, however far the scouts have been
function spotFind() {
  if (S.cfg.mode === 'demo') return; if (S.findT === undefined) S.findT = S.t + DAY * 1.5; if (S.t < S.findT) return;
  const F = S.finds.filter(f => !f.on && (f.x > 0 ? f.x <= S.seenR : -f.x <= S.seenL)).sort((a, b) => Math.abs(a.x) - Math.abs(b.x))[0]; if (!F) return;
  F.on = 1; S.findT = S.t + DAY * (1.8 + hash(F.i, 3, S.seed) * 1.4); say(`A scout saw something odd: ${FINDS[F.i][1].toLowerCase()}`, 'good', { x: F.x, y: -40, find: F.i });
}
