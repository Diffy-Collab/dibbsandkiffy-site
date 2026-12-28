// bigbuild.js — small buildings at a size you can see. Each keeps the spot it stands on and grows around it; in a tight tunnel it shrinks to fit.
'use strict';
const BBS = { chimney: 1.8, dew: 1.9, beacon: 2.1, vane: 1.8, hotel: 1.5, wheel: 1.7, pit: 2.2, resin: 2, post: 2.2 };
const BBW = { pit: 1.5, resin: 1.3, post: 1.1, wheel: 1.7 }, BBH = { pit: 0.4, resin: 0.5, post: 1.8, wheel: 1.7 }; // plain size in squares, to see what fits
const bbC = new Map();
function bbFit(k, x, y) { const m = BBS[k] || 1; if (!BBW[k] || y < surf(x)) return m; const key = k + '|' + x + '|' + y, c = bbC.get(key); if (c && c.W === W && Math.abs(S.t - c.t) < 2) return c.m; // above the ground there's always room
  const free = (a, b) => !SOLID[getT(a, b)]; let up = 0, side = 0, r = 1; while (up < 6 && free(x, y - up)) up++; if (k === 'wheel') { let d = 0; while (d < 3 && free(x, y + 1 + d)) d++; up = 1 + 2 * Math.min(up - 1, d); } while (side < 4 && free(x + side + 1, y) && free(x - side - 1, y)) side++;
  r = clamp(Math.min(m, up / BBH[k], (side * 2 + 1.3) / BBW[k]), 1, m); if (bbC.size > 200) bbC.clear(); bbC.set(key, { W, t: S.t, m: r }); return r; }
const bbAt = (px, py, m, fn) => { ctx.save(); ctx.translate(px, py); ctx.scale(m, m); ctx.translate(-px, -py); try { fn(); } finally { ctx.restore(); } };
{ const d2 = window.drawBuildArt2, NO = { pebbles: new Set(), bridges: new Set(), awnings: new Set(), gates: new Set(), chimneys: [], dews: [], beacon: null };
  window.drawBuildArt2 = function (a, b, c, d, B) { d2.call(this, a, b, c, d, { ...B, chimneys: [], dews: [], beacon: null }); const on = x => x > a - 6 && x < b + 6;
    for (const k of ['chimneys', 'dews']) for (const o of B[k] || []) if (on(o.x)) bbAt(wsx(o.x + 0.5), wsy(gtop(o.x)), BBS[k === 'dews' ? 'dew' : 'chimney'], () => d2.call(this, a - 8, b + 8, c - 8, d + 8, { ...NO, [k]: [o] }));
    if (B.beacon && on(B.beacon.x)) bbAt(wsx(B.beacon.x + 0.5), wsy(B.beacon.y + 1), BBS.beacon, () => d2.call(this, a - 8, b + 8, c - 8, d + 8, { ...NO, beacon: B.beacon })); };
  const d3 = window.drawBuildArt3; window.drawBuildArt3 = function (a, b, c, d, B) { d3.call(this, a, b, c, d, { ...B, wheels: [] }); for (const w of B.wheels || []) if (w.x > a - 4 && w.x < b + 4 && w.y > c - 4 && w.y < d + 4) bbAt(wsx(w.x + 0.5), wsy(w.y + 0.5), bbFit('wheel', w.x, w.y), () => d3.call(this, a - 6, b + 6, c - 6, d + 6, { hw: NO.pebbles, lift: NO.pebbles, wheels: [w] })); };
}
// every single-spot building with the box it really fills
function bbList() { const X = S.x50 || {}, L = [], add = (type, ref, x0, y0, x1, y1, x, y, o) => L.push({ nm: rzName(type), type, ref, box: [x0, y0, x1, y1], x, y, o });
  const mid = (type, ref, x, by, w, h, m, y, o) => add(type, ref, x + 0.5 - w * m / 2, by - h * m, x + 0.5 + w * m / 2, by, x, y, o);
  for (const w of S.wheels || []) { const m = bbFit('wheel', w.x, w.y) * 0.95; add('wheel', ['wheels', w.x, w.y], w.x + 0.5 - m, w.y + 0.5 - m, w.x + 0.5 + m, w.y + 0.5 + m, w.x, w.y); }
  for (const t of X.traps || []) { const m = bbFit(t.k, t.x, t.y); mid(t.k, ['traps', t.x, t.y, t.k], t.x, t.y + 1, 1.5, t.k === 'post' ? 1.9 : 0.6, m, t.y); }
  for (const v of S.vanes || []) mid('vane', ['vanes', v.x], v.x, gtop(v.x), 1.4, 2.8, BBS.vane, gtop(v.x) - 1);
  for (const c of S.chimneys || []) mid('chimney', ['chimneys', c.x], c.x, gtop(c.x), 1.9, 2.3, BBS.chimney, gtop(c.x) - 1);
  for (const c of S.dews || []) mid('dew', ['dews', c.x], c.x, gtop(c.x), 2.2, 2.3, BBS.dew, gtop(c.x) - 1);
  for (const h of X.hotels || []) mid('hotel', ['hotels', h.x], h.x, gtop(h.x), 2.8, 4.3, BBS.hotel, gtop(h.x) - 1, h);
  if (S.beacon) mid('beacon', ['beacon', S.beacon.x], S.beacon.x, S.beacon.y + 1, 0.8, 1.8, BBS.beacon, S.beacon.y);
  return L; }
const bbHit = (tx, ty) => bbList().find(o => tx >= o.box[0] && tx <= o.box[2] && ty >= o.box[1] && ty <= o.box[3] + 0.1);
{ const ba = window.builtAt; window.builtAt = function (tx, ty) { const h = bbHit(tx, ty); return h ? { nm: h.nm, type: h.type, ref: h.ref, box: h.box } : ba.apply(this, arguments); };
  const st = window.smallThingAt; window.smallThingAt = function (tx, ty) { const r = st.apply(this, arguments); if (r) return r; const h = bbHit(tx, ty); if (!h) return null; if (h.type === 'hotel') return { custom: 'Bug hotel', hotel: h.o, x: h.x, y: Math.floor(ty) }; if (h.type === 'vane') return st.call(this, h.x + 0.5, h.y + 0.5); return { custom: BUILDS[h.type][0], desc: BUILDS[h.type][2].replace(/^(Tap|Paint)[^.]*\.\s*(\([^)]*\)\.?\s*)?/, ''), x: h.x, y: h.y }; };
  const grow = (b, m, mid) => { const cx = (b[0] + b[2]) / 2, cy = mid ? (b[1] + b[3]) / 2 : b[3], w = (b[2] - b[0]) * m / 2, h = (b[3] - b[1]) * m; return mid ? [cx - w, cy - h / 2, cx + w, cy + h / 2] : [cx - w, cy - h, cx + w, cy]; };
  const bb = window.bsBox; window.bsBox = function (type, A) { const b = bb.apply(this, arguments); if (!b || !BBS[type]) return b; const o = A.traps[0] || (A.arrs.wheels || [])[0]; return grow(b, o ? bbFit(type, o.x, o.y) : BBS[type], type === 'wheel'); };
  const bp = window.buildPlan; window.buildPlan = function (x, y) { const p = bp.apply(this, arguments); if (!p || !BBS[buildType] || !p.box) return p; const [a, b, w, h] = p.box, f = TRAP_COST[buildType] ? trapFloor(x, y) : null, g = grow([a, b, a + w, b + h], f ? bbFit(buildType, f.x, f.y) : buildType === 'wheel' ? bbFit('wheel', x, y) : BBS[buildType], buildType === 'wheel'); p.box = [g[0], g[1], g[2] - g[0], g[3] - g[1]]; return p; }; }
