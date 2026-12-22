// flowerlife.js — flowers live through the year. In spring they sprout and grow, in summer they bloom (that's when
// they make nectar), and in autumn they fade.
// Annuals (about half of them) set seed in late summer, wilt and die in autumn; their seeds wait in the soil and come
// up as new flowers next spring, a little way off. Perennials die back to the root for winter and regrow in the same
// spot each spring, living a few years. Cacti are evergreen: they just stop flowering in the cold.
'use strict';
const FL_CACTUS = 35;
function flType(e) { if (e.life) return e.life; const k = (typeof flowerKind === 'function' && (e.h || 1) > 3) ? flowerKind(e) : 0; e.life = k === FL_CACTUS ? 'ever' : hash(e.id, 71, 5) < 0.5 ? 'annual' : 'perennial'; return e.life; }
// where a flower is in its year: g = how grown (0..1), bloom = how much it's flowering (0..1), wilt (0..1), seed (0..1), dormant
function flState(e) {
  const t = flType(e), P = seasonP(), j = hash(e.id, 72, 5) * 0.04;
  if (t === 'ever') { const k = P < 0.12 + j ? clamp((P - 0.01 - j) / 0.1, 0, 1) : P < 0.66 + j ? 1 : 1 - clamp((P - 0.66 - j) / 0.05, 0, 1); return { g: 1, bloom: k > 0.8 ? (k - 0.8) / 0.2 : 0, bud: k, wilt: 0, seed: 0, dormant: false }; }
  if (t === 'perennial') {
    if (P < 0.02 + j || P >= 0.74) return { dormant: true, g: 0, bloom: 0, wilt: 0, seed: 0 };
    if (P < 0.12 + j) { const g = 0.15 + 0.85 * (P - 0.02 - j) / 0.1; return { g, bloom: g > 0.8 ? (g - 0.8) / 0.2 : 0, wilt: 0, seed: 0 }; }
    if (P < 0.6 + j) return { g: 1, bloom: 1, wilt: 0, seed: 0 };
    const w = clamp((P - 0.6 - j) / 0.12, 0, 1); return { g: 1 - 0.35 * w, bloom: 1 - w, wilt: w, seed: 0 };
  }
  // annual
  if (P >= 0.72 || P < 0.03 + j) return { dead: true };
  if (P < 0.15 + j) { const g = 0.15 + 0.85 * clamp((P - 0.03 - j) / 0.12, 0, 1); return { g, bloom: g > 0.8 ? (g - 0.8) / 0.2 : 0, wilt: 0, seed: 0 }; }
  if (P < 0.45 + j) return { g: 1, bloom: 1, wilt: 0, seed: 0 };
  if (P < 0.6 + j) { const s = clamp((P - 0.45 - j) / 0.08, 0, 1); return { g: 1, bloom: 1 - s, wilt: 0, seed: s }; }
  const w = clamp((P - 0.6 - j) / 0.1, 0, 1); return { g: 1 - 0.4 * w, bloom: 0, wilt: w, seed: 1 };
}
function flSpawnOK(x) { const s = surf(x); return s < WL && getT(x, s - 1) === T.AIR && SOLID[getT(x, s)] && getT(x, s) !== T.ROCK && (typeof flowerBlocked !== 'function' || !flowerBlocked(x)); }
X50.ticks.push(() => { if (!S.home || S.demo) return; const X = x50(); X.fseeds ||= []; const P = seasonP();
  for (const e of S.ents) { if (e.kind !== 'flower' || e.dead) continue; const st = flState(e);
    if (st.dead) { // an annual's year is over: it leaves seeds in the soil
      if (!e.seeded) { const n = 1 + (hash(e.id, 73, 5) < 0.6 ? 1 : 0); for (let i = 0; i < n && X.fseeds.length < 300; i++) X.fseeds.push({ x: e.x + Math.round((hash(e.id, 74 + i, 5) - 0.5) * 10), y: S.day }); }
      e.dead = true; continue; }
    if (st.seed > 0.9 && !e.seeded) { e.seeded = 1; const n = 1 + (hash(e.id, 73, 5) < 0.6 ? 1 : 0); for (let i = 0; i < n && X.fseeds.length < 300; i++) X.fseeds.push({ x: e.x + Math.round((hash(e.id, 74 + i, 5) - 0.5) * 10), y: S.day }); }
    if (st.dormant || st.bloom < 0.3) e.amt = Math.min(e.amt, st.dormant ? 0 : e.amt); // no nectar from a flower that isn't in bloom
    if (st.dormant && e.amt > 0) e.amt = 0;
    if (e.life === 'perennial' && P < 0.01 && !e.aged) { e.aged = 1; e.years = (e.years || 0) + 1; if (e.years > 3 + hash(e.id, 75, 5) * 4) e.dead = true; } // perennials live a few years
    if (P > 0.3) e.aged = 0;
  }
  // spring: last year's seeds come up as new flowers
  if (P > 0.03 && P < 0.12 && X.fseeds.length) { for (const sd of X.fseeds.splice(0, 6)) { if (!flSpawnOK(sd.x) || S.ents.some(o => o.kind === 'flower' && !o.dead && Math.abs(o.x - sd.x) < 2)) continue; const f = mkFood('flower', sd.x, surf(sd.x) - 1, { amt: 0, life: 'annual' }); if (f) f.sprout = S.day; } }
});
// nectar only builds up while in bloom
(() => { const wt = window.worldTick; if (!wt) return; window.worldTick = function () { const before = new Map(); for (const e of S.ents) if (e.kind === 'flower' && !e.dead) before.set(e, e.amt); const r = wt.apply(this, arguments);
  for (const [e, a] of before) { const st = flState(e); if (st.dead || st.dormant) { e.amt = 0; continue; } if (e.amt > a) e.amt = a + (e.amt - a) * st.bloom; } return r; }; })();
// drawing: grown size, fading colors, seed heads, and a little dead stalk for a perennial asleep for the winter
(() => { const df = window.drawFood; window.drawFood = function (e, x, y, z) { if (e.kind !== 'flower') return df.apply(this, arguments); const st = flState(e);
  if (st.dead) return; const gy = wsy((e.base ?? e.y) + 1);
  if (st.dormant) { if (z < 5) return; ctx.save(); ctx.strokeStyle = '#6a5034'; ctx.lineWidth = Math.max(1, z * 0.06); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x - z * 0.05, gy - z * 0.35); ctx.moveTo(x, gy); ctx.lineTo(x + z * 0.12, gy - z * 0.25); ctx.stroke(); ctx.restore(); return; }
  ctx.save(); const g = st.g; if (g < 0.999) { ctx.translate(x, gy); ctx.scale(0.55 + 0.45 * g, g); ctx.translate(-x, -gy); }
  if (st.wilt > 0.02 || st.seed > 0.02) { const w = Math.max(st.wilt, st.seed * 0.6); ctx.filter = `saturate(${(1 - 0.75 * w).toFixed(2)}) sepia(${(0.7 * w).toFixed(2)}) brightness(${(1 - 0.18 * w).toFixed(2)})`; }
  // the head grows along with the stem: a bud from the first shoot, swelling as it rises, opening near full height.
  // In autumn it shrivels on the stem (perennials) or gives way to the seed head (annuals).
  const open = st.bud !== undefined ? st.bud : g < 0.999 && !st.wilt ? g : 1;
  FL_HEAD = { open, size: (1 - 0.45 * st.wilt) * (1 - 0.6 * st.seed), droop: st.wilt, hide: open < 0.04 || st.seed > 0.75, sx: g < 0.999 ? 0.55 + 0.45 * g : 1, sy: g < 0.999 ? g : 1 };
  try { df.apply(this, arguments); } finally { ctx.restore(); FL_HEAD = null; }
  if (st.seed > 0.3 && z >= 6) { const hy = gy - (gy - wsy(e.y + 0.35)) * g; ctx.save(); ctx.globalAlpha = Math.min(1, st.seed); ctx.fillStyle = '#7a5a30'; ctx.beginPath(); ctx.arc(x, hy, z * 0.36, 0, TAU); ctx.fill(); // a seed head where the petals were
    ctx.fillStyle = '#e8dcc0'; for (let i = 0; i < 13; i++) { const a = i / 13 * TAU + e.id; ctx.beginPath(); ctx.arc(x + Math.cos(a) * z * 0.42, hy + Math.sin(a) * z * 0.42, z * 0.05, 0, TAU); ctx.fill(); } ctx.restore(); } }; })();
let FL_HEAD = null;
(() => { const dh = window.drawFlowerHead; if (!dh) return; window.drawFlowerHead = function (ft, hx, hy, R, hue, e, full, z) {
  const H = FL_HEAD; if (!H) return dh.apply(this, arguments); if (H.hide) return;
  if (H.open >= 0.999 && H.size > 0.999 && H.sx === 1 && H.sy === 1) return dh.apply(this, arguments);
  const k = H.open, op = clamp((k - 0.62) / 0.38, 0, 1); /* op: how far the bud has opened */
  ctx.save(); ctx.translate(hx, hy); ctx.scale(1 / H.sx, 1 / H.sy); /* undo the stem's squash so the head keeps its shape */
  if (H.droop > 0.05) ctx.rotate(H.droop * 0.5 * (e.id % 2 ? 1 : -1));
  const bh = R * (0.2 + 0.45 * Math.min(1, k / 0.7)), bw = bh * 0.62;
  const head = () => { const sc = (0.34 + 0.66 * op) * H.size; ctx.save(); ctx.scale(sc * (0.65 + 0.35 * op), sc); ctx.translate(-hx, -hy); try { dh.call(this, ft, hx, hy, R, hue, e, full, z); } finally { ctx.restore(); } };
  if (op > 0 && op <= 0.12) head(); /* just cracking open: petals still inside the green casing */
  if (op < 1) { ctx.save(); const fade = 1 - op;
    const budPath = () => { ctx.beginPath(); ctx.moveTo(0, bh * 0.45); ctx.bezierCurveTo(-bw * 1.1, bh * 0.35, -bw * 0.9, -bh * 0.45, 0, -bh); ctx.bezierCurveTo(bw * 0.9, -bh * 0.45, bw * 1.1, bh * 0.35, 0, bh * 0.45); ctx.closePath(); };
    ctx.globalAlpha *= Math.min(1, fade * 1.6);
    if (op < 0.12) { budPath(); ctx.fillStyle = '#8fbf5a'; ctx.fill(); /* folded petals in the flower's own color, showing at the tip as it swells */
      if (k > 0.3) { ctx.save(); budPath(); ctx.clip(); ctx.globalAlpha *= clamp((k - 0.3) / 0.25, 0, 1); const q = bh * 1.3 / R; ctx.scale(q, q); ctx.translate(-hx, -hy); try { dh.call(this, ft, hx, hy, R, hue, e, full, z); } finally { ctx.restore(); } } }
    const tip = -bh * (0.95 - 0.75 * clamp((k - 0.3) / 0.5, 0, 1)); /* green sepals peel back from the tip */
    for (const [side, col] of [[-1, '#4f8a34'], [1, '#64a344'], [0, '#7cb956']]) { const o = side * bw * (0.55 + op * 0.8); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, bh * 0.5);
      ctx.bezierCurveTo(o - bw * 0.55, bh * 0.35, o - bw * 0.35, tip * 0.4, o * 0.7, tip); ctx.bezierCurveTo(o + bw * 0.35, tip * 0.4, o + bw * 0.55, bh * 0.35, 0, bh * 0.5); ctx.fill(); } ctx.restore(); }
  if (op > 0.12) head(); /* opened: the casing folds back behind the petals */
  ctx.restore(); }; })();
