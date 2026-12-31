// rarelands.js — seven rare lands, one of each somewhere in every world: giant redwoods, a glacier, the open ocean, a volcano, a forest of
// giant mushrooms, tar pits and a flytrap bog. They have no boss. The land itself is the trouble (raretrouble.js).
// They lie over the ordinary world, and only ever on ground that a colony hasn't touched, so old nests never change.
'use strict';
const RHALF = 104; // half as wide as one land on the world map, with a little room for the ground to change
const RARE = {
  redwood:  { n: 'Giant Redwoods', t: 'the giant redwoods', base: 'forest', soil: [1.16, 0.76, 0.64, 0.08], off: 0 },
  glacier:  { n: 'Glacier', t: 'the glacier', base: 'rocky', soil: [1.7, 2.7, 4.6, 0.16], off: 0 },
  ocean:    { n: 'Open ocean', t: 'the open ocean', base: 'pond', soil: [1.3, 1.16, 0.96, 0.2], off: -84 },
  volcano:  { n: 'Volcano', t: 'the volcano', base: 'rocky', soil: [0.52, 0.42, 0.46, 0.24], off: -82 },
  shroom:   { n: 'Giant mushrooms', t: 'the giant mushrooms', base: 'forest', soil: [0.86, 0.7, 1.5, 0.12], off: 0 },
  tar:      { n: 'Tar pits', t: 'the tar pits', base: 'meadow', soil: [0.66, 0.58, 0.54, 0.26], off: 0 },
  bog:      { n: 'Flytrap bog', t: 'the flytrap bog', base: 'pond', soil: [0.62, 0.7, 0.58, 0.14], off: 0 } };
const RKEYS = Object.keys(RARE);
// the rare land at x, or null. pad widens or narrows its edges
function rareAt(x, pad = 0) { const L = W.rare; if (!L) return null; for (let i = 0; i < L.length; i++) if (Math.abs(x - L[i].c) <= RHALF + pad) return L[i]; return null; }
const rareMk = (k, c, home) => ({ k, c, home, D: RARE[k] });
const rareCell = n => { const m = landHome() + n * 240; for (const L of W.rare || []) if (Math.abs(L.c - m) < 100) return L.k; return null; };
const rareTall = x => { const L = rareAt(x, 40); return !!L && L.k === 'redwood'; };
// how much of the land is in force at x: 1 inside, fading out just past its edge
const rareK = (L, x) => 1 - sstep(RHALF - 6, RHALF + 18, Math.abs(x - L.c));
const rh = (L, i, k) => hash(i, k, W.seed + 9300 + RKEYS.indexOf(L.k) * 37);

// ---------- the shape of the ground ----------
const RSURF = {
  redwood: (L, d, g) => g - 1,
  glacier: (L, d, g, x) => { const u = Math.abs(d) / RHALF, up = 20 * sstep(1.02, 0.5, u) + 6 * sstep(0.95, 0.9, u); let h = g * 0.7 - up - Math.floor(vn1(x / 17, W.seed + 71) * 3) * 1.6; const i = Math.floor((d + 400) / 34), m = i * 34 - 400 + 9 + Math.floor(rh(L, i, 1) * 16), w = 1.6 + rh(L, i, 2) * 1.2, e = Math.abs(d - m); if (u < 0.86 && Math.abs(m) > 15 && e < w) h += 9 + rh(L, i, 3) * 8; return Math.min(h, 1); }, // crevasses
  ocean: (L, d, g) => { const a = Math.abs(d), isl = Math.abs(d - 16), deep = 5 + 46 * sstep(74, 34, a) + (vn1(d / 9, W.seed + 72) - 0.5) * 6; let h = a > 74 ? -5 + 10.6 * sstep(98, 74, a) + g * 0.15 : deep; h = h + (-5 - g * 0.2 - h) * sstep(22, 8, isl); return h; },
  volcano: (L, d, g, x) => { const a = Math.abs(d), up = 66 * Math.pow(Math.max(0, 1 - a / 86), 1.35); let h = g * 0.6 - up + (vn1(x / 5, W.seed + 73) - 0.5) * 3 * Math.min(1, up / 8); if (a < 9) h = Math.max(h, -66 * Math.pow(1 - 9 / 86, 1.35) + 7 - Math.max(0, a - 6) * 2.4); return h; },
  shroom: (L, d, g, x) => g * 1.2 - 2 - 3 * vn1(x / 13, W.seed + 74),
  tar: (L, d, g, x) => { const p = tarPit(L, x); return Math.round(g * 0.45) - 1 + (p && Math.abs(x - p.x) <= p.w ? 1 : 0); },
  bog: (L, d, g, x) => 2.4 - 2.6 * vn1(x / 11, W.seed + 75) + 7 * sstep(0.62, 0.8, vn1(x / 15 + 40, W.seed + 76)) * (L.home && Math.abs(x - landHome()) < 20 ? 0 : 1) };
function tarPit(L, x) { const i = Math.floor((x - L.c + 400) / 34); for (const j of [i, i - 1, i + 1]) { const p = { x: L.c - 400 + j * 34 + 10 + Math.floor(rh(L, j, 1) * 14), w: 3 + Math.floor(rh(L, j, 2) * 3), i: j }; if (Math.abs(p.x - L.c) < RHALF - 6 && Math.abs(p.x - landHome()) > 13 && Math.abs(x - p.x) <= p.w + 1) return p; } return null; }
function rareSurf(x, h0) { for (const L of W.rare) { const k = rareK(L, x); if (k <= 0) continue; const g = (fbm1(x / 80, W.seed + 70, 2) - 0.5) * 7, h = RSURF[L.k](L, x - L.c, Math.min(g, 2), x); return h0 + (h - h0) * k; } return h0; }
// the highest ground in view, so tall peaks get drawn too
const rareTopY = (a, b) => { for (const L of W.rare) if ((L.k === 'volcano' || L.k === 'glacier') && b > L.c - RHALF && a < L.c + RHALF) return -110; return -40; };
// what the ground is made of. -1 means: as usual
function rareTile(x, y, d, s) { const L = rareAt(x); if (!L) return -1; const S1 = W.seed;
  if (d === 0) return L.k === 'ocean' || s >= WL ? T.SAND : L.k === 'bog' ? T.GRASS : T.DIRT;
  if (L.k === 'ocean') return d < 4 + hash(x, 8, S1) * 2 ? T.SAND : -1;
  if (L.k === 'glacier') return d < 26 && vn2(x / 7, y / 5, S1 + 81) > 0.74 ? T.ROCK : d < 12 ? T.DIRT : -1;
  if (L.k === 'volcano') { if (Math.abs(x - L.c) < 14 && d < 8) return T.ROCK; return d < 60 && vn2(x / 8, y / 6, S1 + 82) > 0.66 ? T.ROCK : d < 14 ? T.DIRT : -1; }
  if (L.k === 'tar') return d < 5 ? T.DIRT : -1;
  return -1; }

// ---------- where they are ----------
// slots are lands on the world map, counted from home. A quarter of the known world is as rare as it gets
const RSLOT = [3, -4, 6, -7, 8, -10, 11];
function rarePlan(ok, homeK) { const seed = W.seed, flip = hash(1, 1, seed + 9100) < 0.5 ? -1 : 1, ks = RKEYS.filter(k => k !== homeK).map((k, i) => [hash(i, 2, seed + 9100), k]).sort((a, b) => a[0] - b[0]).map(q => q[1]), H = landHome(), out = [], used = new Set(); let i = 0;
  for (const k of ks) { let n = RSLOT[i++] * flip; for (let t = 0; t < 40 && (used.has(n) || !ok(n)); t++) n = (t % 2 ? -1 : 1) * (2 + (t >> 1) % 11) * flip; if (used.has(n) || !ok(n)) n = (12 + i) * flip * (i % 2 ? 1 : -1); used.add(n); out.push([k, H + n * 240]); } return out; }
const rareOn = () => S && !S.demo && (S.mode === 'sandbox' || S.mode === 'campaign') && !(S.x50 && S.x50.classMode);
function rareSet(L) { W.rare = L && L.length ? L.map(q => rareMk(q[0], q[1], q[2])) : null; W.surfC.clear(); W.treeC = new Map(); W.treeY = new Map(); W.bushC = new Map(); if (typeof LREG !== 'undefined') LREG.clear(); if (typeof GTOP !== 'undefined') { GTOP.clear(); LTOP.clear(); } if (typeof propC !== 'undefined') propC.clear(); if (typeof XPX !== 'undefined') XPX.clear(); if (typeof HZC !== 'undefined') { HZC.clear(); JFC.clear(); } if (typeof LORDN !== 'undefined') LORDN.clear(); }
// a sandbox that starts inside a rare land: the land is laid down first, and the nest finds a good spot in it
function rareStart(cfg) { const k = typeof regionPick !== 'undefined' && cfg.mode === 'sandbox' && RARE[regionPick] ? regionPick : null; if (!k) return null; const c = Math.round((cfg.spawnNear || 0)); W.gHome = { x: c + RARE[k].off }; rareSet([[k, c, 1]]); const L = W.rare[0];
  for (let i = 0; i < 90; i++) { const x = c + RARE[k].off + (i % 2 ? 1 : -1) * Math.ceil(i / 2); W.gHome.x = x; if (k === 'tar' || k === 'bog') W.surfC.clear(); const s = surf(x); if (s >= WL - 2 || Math.abs(surf(x - 4) - s) > 2 || Math.abs(surf(x + 4) - s) > 2 || Math.abs(surf(x - 9) - s) > 5 || Math.abs(surf(x + 9) - s) > 5) continue; let ok = true; for (let d = -14; d <= 14 && ok; d++) if (treeAt(x + d, s - 2)) ok = false; for (let dy = 0; dy <= 12 && ok; dy++) for (let dx = -3; dx <= 3; dx++) { const t = gen(x + dx, s + dy); if (t === T.ROCK || t === T.TROOT || t === T.WATER || t === T.AIR) { ok = false; break; } } if (ok) { S._rareHome = [k, c, 1]; return x; } }
  const x = c + RARE[k].off; W.gHome.x = x; S._rareHome = [k, c, 1]; return x; }
function rareNew() { const h = S._rareHome; delete S._rareHome; if (!rareOn()) { if (!h) return; } const X = x50(), L = rarePlan(n => Math.abs(n) > 1, h && h[0]); if (h) L.unshift(h); X.rare = { v: 1, L }; if (h) { X.rare.found = { [h[0]]: 1 }; } W.chunks.clear(); W.spawned.clear(); rareSet(L); W.home.y = S.home.y = surf(S.home.x); }
// an older save gets its rare lands too, away from everything the colony has dug, seen or settled
function rareLoad(d) { const X1 = d.x50 ||= {}, X = X1; if (S.demo || !(S.mode === 'sandbox' || S.mode === 'campaign') || (X && X.classMode)) return; if (X1.rare && X1.rare.L) { rareSet(X1.rare.L); return; }
  const touch = new Set(); for (const [k] of d.mods) touch.add(Math.round((KX(k) - landHome()) / 40)); for (const [k] of d.fog) touch.add(Math.round((((Math.floor(k / 131072) - 65536) * CH + 16) - landHome()) / 40)); for (const a of d.ants || []) if (a && a.x !== undefined) touch.add(Math.round((a.x - landHome()) / 40)); for (const s of S.leafNests || []) touch.add(Math.round((s.x - landHome()) / 40));
  const E = X1.exp || {}, ok = n => { if (Math.abs(n) < 2) return false; if (E.seen && E.seen[n] || E.posts && E.posts[n]) return false; for (const t of E.trips || []) if (t.n === n) return false; for (let j = -4; j <= 4; j++) if (touch.has(n * 6 + j)) return false; return true; };
  X1.rare = { v: 1, L: rarePlan(ok) }; rareSet(X1.rare.L); const inL = x => !!rareAt(x, 30); d.spawned = d.spawned.filter(k => !inL((Math.floor(k / 131072) - 65536) * CH + 16)); d.ents = (d.ents || []).filter(e => !(e && e.x !== undefined && inL(e.x) && !e.xl)); }

// ---------- finding one ----------
x50fact('rarelands', 'World', 'Extreme places', 'Ants live almost everywhere on land, from hot deserts to cold mountains. Only Antarctica, Iceland, Greenland and a few islands have no ants of their own.');
const rareGot = () => { const X = x50(); return X.rare ? (X.rare.found ||= {}) : {}; };
const RTELL = { redwood: 'The Giant Redwoods! These are the tallest trees on Earth. Watch out for falling branches.', glacier: 'A glacier! It is so cold that ants slow down, and then freeze. Keep trips short.', ocean: 'The open ocean! Waves run up the beach and carry ants away.', volcano: 'A volcano! When the ground rumbles, get everyone inside.', shroom: 'A forest of giant mushrooms! Their spore clouds put ants to sleep.', tar: 'Tar pits! Ants that step in get stuck until a friend pulls them out.', bog: 'A flytrap bog! Some of these plants eat ants.' };
function rareFind(k, by) { const F = rareGot(); if (F[k]) return; F[k] = 1; const L = (W.rare || []).find(q => q.k === k), n = Object.keys(F).length; addResearch(25); toast(RTELL[k] + (n > 1 ? ` That's ${n} of 7 rare lands.` : ''), 'good', RFACT[k], L && { x: L.c, y: surf(L.c) - 6 }); if (typeof chron === 'function') try { chron('find', `Found ${RARE[k].t}`, { x: L.c, y: surf(L.c) - 4 }); } catch (e) { } if (typeof playSting === 'function') try { playSting('goal-complete'); } catch (e) { } if (n === 7) { addResearch(150); toast('You have found all seven rare lands!', 'good', 'rarelands'); } }
// you find a land by looking at it, by walking into it, or by sending scouts
X50.ticks.push(() => { if (!W.rare || !rareOn() || !x50().rare) return; const L = rareAt(cam.x, -14); if (L && cam.y < surf(Math.round(cam.x)) + 20 && !(typeof photoOn !== 'undefined' && photoOn)) rareFind(L.k); });
{ const sb = window.xpScoutBack; if (sb) window.xpScoutBack = function (t) { const r = sb.apply(this, arguments), k = rareCell(t.n); if (k) rareFind(k); return r; }; }
