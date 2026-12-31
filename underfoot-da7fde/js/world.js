// world.js — procedural side-view world, chunks, water
'use strict';
const T = { AIR: 0, DIRT: 1, GRASS: 2, CLAY: 3, SAND: 4, ROCK: 5, WATER: 6, WOOD: 7, LEAF: 8, ROOT: 9, BED: 10, WALL: 11, MOUND: 12, TROOT: 13, RWOOD: 14 };
const TNAME = ['Air', 'Soil', 'Topsoil', 'Clay', 'Sand', 'Rock', 'Water', 'Tree trunk', 'Leaves', 'Roots', 'Bedrock', 'Packed soil', 'Termite clay', 'Tree root', 'Rotting log'];
const SOLID = [0, 1, 1, 1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 1, 1]; // tree trunks are background: walk past or climb their face
const DIGT = [0, 1, 1, 2.4, 0.6, 0, 0, 0, 0, 3.5, 0, 1.3, 3, 0, 0.55]; // 0 = cannot dig
const WL = 6;        // water line (y grows downward)
const BEDY = 420;    // bedrock depth

let W = null; // the world

// Worlds started from Dec 23 2026 on (cfg.cave = 2) have smaller caverns, with a true giant only here and there. Older saves keep
// the old rule: ground that hasn't been touched is worked out fresh every time, so changing it would reshape their nests.
function caveCut(x, y, S) { return vn2(x / 110, y / 70, S + 31) > 0.86 ? 0.74 : 0.8; }
function newWorld(seed) {
  W = { seed: seed | 0, chunks: new Map(), mods: new Map(), spawned: new Set(), fog: new Map(),
    surfC: new Map(), wActive: new Set(), loose: new Set(), home: null, dirtyAll: true };
  W.rare = null; W.cave2 = !!(S && S.cfg && S.cfg.cave === 2);
  wInit();
  return W;
}

// ---------- terrain shape ----------
function bval(x) { return vn1(x / 170, W.seed + 11); }
function biome(x) {
  if (W.rare) { const r = rareAt(x); if (r) return r.D.base; } // rare lands lie over the ordinary ones (rarelands.js)
  const b = bval(x);
  if (b < 0.24) return 'desert';
  if (b < 0.36) return 'meadow';
  if (b < 0.49) return 'forest';
  if (b < 0.635) return 'jungle';
  if (b < 0.655) return 'meadow';
  if (b < 0.8) return 'pond';
  return 'rocky';
}
function surf(x) {
  let v = W.surfC.get(x);
  if (v !== undefined) return v;
  const S = W.seed, b = bval(x);
  let h = (fbm1(x / 60, S + 1, 3) - 0.5) * 14 + (fbm1(x / 17, S + 2, 2) - 0.5) * 4;
  const pond = sstep(0.655, 0.69, b) * (1 - sstep(0.765, 0.8, b));
  h += pond * 22;
  const hill = sstep(0.42, 0.5, b) * (1 - sstep(0.55, 0.6, b));
  h -= hill * 12 * fbm1(x / 30, S + 3, 2);
  const rocky = sstep(0.8, 0.86, b); h -= rocky * 9 * vn1(x / 12, S + 4);
  if (W.rare) h = rareSurf(x, h);
  v = Math.round(h);
  W.surfC.set(x, v);
  return v;
}

// deterministic features: trees, boulders, nests
// giant trees: wide trunks with a root flare, the canopy far overhead
const TG = 46;                              // tree spacing grid
// a tree's full-grown shape. gen 0 is the tree the world started with; later generations are trees that sprouted since
function treeBase(g, gen = 0, ptx) {
  W.treeC ||= new Map();
  const ck = g + ':' + gen + ':' + (ptx ?? '');
  if (W.treeC.has(ck)) return W.treeC.get(ck);
  if (W.rare) { const q = rareTree(g, gen, ptx); if (q !== undefined) { W.treeC.set(ck, q); return q; } }
  let out = null;
  // slots on the half-steps (12.5, 13.5 ...) hold the smaller birches and pines that grow between the big trees
  const gi = Math.floor(g), fr = g - gi, half = fr === 0.5, quarter = fr === 0.25 || fr === 0.75, hs = k => hash(gi, k + gen * 1000 + (half ? 5000 : 0) + (quarter ? (fr === 0.25 ? 7000 : 9000) : 0), W.seed);
  let tx = ptx, p;
  const dense = bm => bm === 'forest' || bm === 'jungle';
  if (quarter) {
    if (tx === undefined) { // a smaller tree in the gap between a big tree and its in-between neighbor
      const A = fr === 0.25 ? treeBase(gi, 0) : treeBase(gi + 0.5, 0), Bq = fr === 0.25 ? treeBase(gi + 0.5, 0) : treeBase(gi + 1, 0);
      const lx = A ? A.tx + A.w + A.flare * 0.7 + 1 : gi * TG + (fr === 0.25 ? 22 : 33), rx2 = Bq ? Bq.tx - Bq.w - Bq.flare * 0.7 - 1 : gi * TG + (fr === 0.25 ? 33 : TG + 9);
      tx = Math.round((lx + rx2) / 2 + (hs(1) - 0.5) * 3); if (tx - lx < 4 || rx2 - tx < 4 || !dense(biome(tx)) || (W.home && Math.abs(tx - (W.gHome || W.home).x) < 30)) tx = null; }
    p = gen > 0 ? 1 : tx == null ? 0 : biome(tx) === 'jungle' ? 0.85 : biome(tx) === 'forest' ? 0.55 : 0;
  } else if (half) {
    if (tx === undefined) { const L = treeBase(gi, 0), Rt = treeBase(gi + 1, 0), lx = L ? L.tx : gi * TG + 22, rx2 = Rt ? Rt.tx : (gi + 1) * TG + 22; tx = Math.round((lx + rx2) / 2 + (hs(1) - 0.5) * 6); if (tx - lx < (dense(biome(tx)) ? 12 : 15) || rx2 - tx < (dense(biome(tx)) ? 12 : 15) || (W.home && Math.abs(tx - (W.gHome || W.home).x) < 30)) tx = null; }
    p = gen > 0 ? 1 : biome(tx ?? 0) === 'jungle' ? 1 : biome(tx ?? 0) === 'forest' ? 0.9 : biome(tx ?? 0) === 'meadow' ? 0.08 : 0;
  } else { tx = tx ?? (gi * TG + 9 + Math.floor(hash(gi, 1, W.seed) * 26)); p = gen > 0 ? 1 : dense(biome(tx)) ? 1 : biome(tx) === 'meadow' ? 0.22 : 0; }
  const jung = tx != null && biome(tx) === 'jungle', h7 = hs(7);
  let sp = jung ? (quarter ? 'palm' : half ? (h7 < 0.55 ? 'palm' : 'fig') : (h7 < 0.4 ? 'kapok' : 'fig'))
    : gen > 0 ? (h7 < 0.35 ? 'oak' : h7 < 0.6 ? 'maple' : h7 < 0.85 ? 'birch' : 'pine') : quarter ? (h7 < 0.5 ? 'birch' : 'pine') : half ? (h7 < 0.55 ? 'birch' : 'pine') : (h7 < 0.25 ? 'maple' : 'oak');
  const byPond = tx != null && [-25, 0, 25].some(d => biome(tx + d) === 'pond');
  if (byPond && !quarter && hs(13) < 0.6) sp = 'maple'; // willows like their feet wet (even at a jungle's edge)
  if (tx !== null && tx !== undefined && !(W.rare && rareAt(tx, 14)) && (hs(2) < p || gen > 0)) {
    const SP = TREE_SP[sp], s = surf(tx), w = SP.w[0] + hs(6) * SP.w[1];
    let flat = s < WL - 1;
    for (const k of [-Math.ceil(w) - 3, -3, 3, Math.ceil(w) + 3]) if (Math.abs(surf(tx + k) - s) > 3 || surf(tx + k) >= WL - 1) flat = false;
    if (flat) {
      // variety: look-alike species and a wide spread of sizes, with the odd old giant
      let vr = null; const h11 = hs(11);
      if (sp === 'oak' && h11 < 0.4) vr = 'beech';
      else if (sp === 'pine' && h11 < 0.45) vr = 'fir';
      else if (sp === 'birch' && h11 < 0.4) vr = 'aspen';
      else if (sp === 'maple' && byPond) vr = 'willow';
      const giant = !quarter && hs(9) < 0.08, sv = giant ? 1.3 + hs(12) * 0.15 : 0.68 + hs(8) * 0.55;
      const vH = vr === 'fir' ? 1.12 : vr === 'aspen' ? 0.85 : vr === 'willow' ? 0.8 : 1, vR = vr === 'fir' ? 0.68 : vr === 'aspen' ? 0.8 : vr === 'willow' ? 1.15 : vr === 'beech' ? 1.08 : 1;
      const qs = quarter ? 0.72 : 1, H = Math.round((SP.H[0] + Math.floor(hs(3) * SP.H[1])) * qs * sv * vH), rx = (SP.rx[0] + hs(4) * SP.rx[1]) * qs * (0.8 + sv * 0.25) * vR, ry = sp === 'pine' ? H * 0.34 : (SP.ry[0] + hs(5) * SP.ry[1]) * qs * (0.85 + sv * 0.15);
      const cx = tx + 0.5, cy = s - H;
      // canopy clusters and the branches that hold them
      const B = [[0, 0, 1], [-0.58, 0.28, 0.62], [0.58, 0.22, 0.66], [-0.32, -0.38, 0.6], [0.34, -0.42, 0.58], [-0.86, 0.5, 0.42], [0.86, 0.55, 0.44], [0, 0.6, 0.55]];
      let blobs = B.map(([ox, oy, r], k) => ({ x: cx + ox * rx * (0.9 + hs(60 + k) * 0.2), y: cy + oy * ry, rx: rx * r * 0.7, ry: ry * r * 0.8 }));
      if (sp === 'palm') { blobs = [{ x: cx, y: cy, rx: rx * 0.9, ry: ry, palm: true }, { x: cx - rx * 0.45, y: cy + ry * 0.5, rx: rx * 0.5, ry: ry * 0.7 }, { x: cx + rx * 0.45, y: cy + ry * 0.5, rx: rx * 0.5, ry: ry * 0.7 }]; }
      else if (sp === 'kapok') blobs = blobs.map(o => ({ ...o, y: cy + (o.y - cy) * 0.55, rx: o.rx * 1.12 })); // a high, flat umbrella crown
      if (sp === 'pine') { blobs = []; const n = 7 + Math.floor(hs(61) * 3); for (let i = 0; i < n; i++) { const u = i / (n - 1), ty = s - H * (0.32 + u * 0.66); blobs.push({ x: cx + (hs(62 + i) - 0.5) * 0.8, y: ty, rx: rx * (1 - u * 0.82), ry: H * 0.68 / n * 0.75, tier: i }); } } // tiers of needles
      const br = sp === 'palm' ? [] : [1, 2, 5, 6].map((k, i) => ({ x0: cx + (i % 2 ? 1 : -1) * w * 0.25, y0: cy + ry * (1.05 + i * 0.12), x1: blobs[k].x, y1: blobs[k].y, th: i < 2 ? 1.4 : 1.0 }));
      // big roots: seen end-on they're circles; a few run sideways just under the ground
      // roots never overlap: each one keeps a little soil between itself and its neighbors
      const roots = [], nR = Math.round((9 + Math.floor(hs(90) * 6)) * SP.roots);
      for (let k = 0; k < nR; k++) for (let tryN = 0; tryN < 6; tryN++) {
        const q = k * 7 + tryN * 131, side = hs(91 + q) < 0.5 ? -1 : 1, d = hs(110 + q);
        const depth = 1.6 + hs(130 + q) * (4 + d * 11);
        const r = clamp((2.7 - d * 1.7 - depth * 0.05 + hs(150 + q) * 0.6) * SP.rootR, 0.5, 2.8), x = cx + side * (w * 0.3 + d * (w + 17 * SP.roots)), y = s + depth * (0.6 + 0.4 * SP.roots);
        if (roots.some(o => Math.hypot(o.x - x, o.y - y) < o.r + r + 0.7)) continue;
        roots.push({ x, y: Math.max(y, surf(Math.floor(x)) + r + 0.4), r, sd: hs(170 + q) }); break; // never poking out of the ground, where it would be cut off flat
      }
      const lats = []; // side roots removed: only end-on round roots
      out = { g, gen, tx, s, H, w: w * Math.sqrt(sv), rx, ry, cx, cy, blobs, br, roots, lats, flare: 4.5 * SP.flare * Math.sqrt(sv), sp, taper: SP.taper, vr, giant };
      if (typeof treeForm === 'function') treeForm(out, hs); // its own shape (flora.js)
      treeSkel(out);
    }
  }
  W.treeC.set(ck, out);
  return out;
}
// the tree as it stands now: full grown, or a younger, smaller version of the same tree
function treeInfo(g) {
  const st = S && S.trees ? S.trees[g] : null;
  const b = treeBase(g, st && st.gen || 0, st && st.tx); if (!b) return null;
  const G = st && st.grow !== undefined ? st.grow : 1;
  return G >= 0.999 ? b : scaleTree(b, G);
}
// a younger tree: the trunk thickens and rises, branches reach out first, the leafy crown fills in after, roots spread outward
function scaleTree(b, G) {
  W.treeY ||= new Map();
  const step = Math.max(1, Math.round(G * 40)), key = b.g + ':' + b.gen + ':' + b.tx + ':' + step;
  if (W.treeY.has(key)) return W.treeY.get(key);
  if (W.treeY.size > 200) W.treeY.clear();
  const q = step / 40, sH = 0.06 + 0.94 * Math.pow(q, 0.8), sW = 0.05 + 0.95 * q, sB = clamp(q / 0.6, 0.06, 1), sC = clamp((q - 0.3) / 0.7, 0, 1), sx = 0.3 + 0.7 * q, sy = 0.35 + 0.65 * q;
  const t = { ...b, grow: q, H: Math.max(2, b.H * sH), w: Math.max(0.25, b.w * sW), flare: 4.5 * sW * sW };
  t.cy = t.s - t.H;
  if (b.sp === 'pine') { // a young pine is a small pine: green tiers from the start, growing taller and wider
    const k = t.H / b.H, sp2 = Math.max(0.18, q);
    t.blobs = b.blobs.map(o => ({ ...o, x: t.cx + (o.x - b.cx) * sx, y: t.s - (t.s - o.y) * k, rx: Math.max(0.6, o.rx * sp2), ry: Math.max(0.4, o.ry * k) }));
    t.rx = Math.max(0.6, b.rx * sp2); t.cy = t.s - t.H; treeSkel(t); t.skel = t.skel.filter(s => s.d <= 2 + Math.floor(q * 3));
    t.roots = b.roots.filter((r, i) => i / b.roots.length < q * 1.15 + 0.05).map(r => { const x = t.cx + (r.x - b.cx) * sx, rr = Math.max(0.4, r.r * sx); return { x, y: Math.max(t.s + (r.y - b.s) * sy, surf(Math.floor(x)) + rr + 0.4), r: rr, sd: r.sd }; });
    W.treeY.set(key, t); return t;
  }
  // branches first: the skeleton spreads to its full reach by about 60% grown
  const sk = { ...t, rx: b.rx * sB, ry: b.ry * sB }, kH = t.H / b.H, kX = Math.min(1, kH * 1.05); if (b.forkK && b.blobs) sk.blobs = b.blobs.map(o => ({ x: t.cx + (o.x - b.cx) * kX, y: t.s - (t.s - o.y) * kH, rx: o.rx * kX, ry: o.ry * kH })); /* a tree that splits low keeps its shape while it grows: its limbs reach for a crown of its own size */ treeSkel(sk);
  t.fork = sk.fork; t.skel = sk.skel.filter(s => s.d <= Math.min(5, Math.floor(q * 9) + (b.forkK ? 2 : 0))); t.skelWood = t.skel.filter(s => s.d <= 1);
  // leaves after: the crown is small and fills toward full size later
  t.rx = Math.max(0.5, b.rx * sC); t.ry = Math.max(0.5, b.ry * sC);
  const ccy = t.s - t.fork - t.ry * 0.95;
  t.blobs = sC > 0.02 ? b.blobs.map(o => ({ x: t.cx + (o.x - b.cx) * sC, y: ccy + (o.y - b.cy) * sC, rx: o.rx * sC, ry: o.ry * sC })) : [];
  if (b.forkK && sC > 0.02) { const m = 0.35 + 0.65 * sC; t.blobs = sk.blobs.map(o => ({ x: o.x, y: o.y, rx: Math.max(0.6, o.rx * m), ry: Math.max(0.5, o.ry * m) })); t.rx = Math.max(0.5, b.rx * kX); t.ry = Math.max(0.5, b.ry * kH); }
  t.cy = b.forkK && sC > 0.02 ? t.s - (t.s - b.cy) * kH : Math.min(t.cy, ccy);
  t.roots = b.roots.filter((r, i) => i / b.roots.length < q * 1.15 + 0.05).map(r => { const x = t.cx + (r.x - b.cx) * sx, rr = Math.max(0.4, r.r * sx); return { x, y: Math.max(t.s + (r.y - b.s) * sy, surf(Math.floor(x)) + rr + 0.4), r: rr, sd: r.sd }; });
  W.treeY.set(key, t);
  return t;
}
// the branch skeleton: the trunk splits into curving limbs that keep forking into thinner branches and twigs
function treeSkel(t) {
  if (t.sp === 'pine') return pineSkel(t);
  if (t.sp === 'palm') { t.fork = t.H - 0.6; t.skel = []; t.skelWood = []; return; } // a palm has no branches, just fronds at the top
  const R = rng((Math.floor(t.g * 2) * 977 + W.seed * 31 + (t.gen || 0) * 7) >>> 0), segs = [];
  t.fork = t.forkK ? t.H * t.forkK : t.H - t.ry * 0.95;
  const fy = t.s - t.fork, hw = trunkHalf(t, t.fork);
  const grow = (x, y, a, len, w, d) => {
    const steps = 3; let ang = a;
    for (let k = 0; k < steps; k++) {
      ang += (R() - 0.5) * 0.3 + (-Math.PI / 2 - ang) * (d > 1 ? 0.07 : 0.03);
      const nx = x + Math.cos(ang) * len / steps, ny = y + Math.sin(ang) * len / steps, w1 = w * (1 - 0.13 * (k + 1) / steps * 3 / 3);
      segs.push({ x0: x, y0: y, x1: nx, y1: ny, w0: w, w1, d }); x = nx; y = ny; w = w1;
    }
    if (d >= 5 || w < 0.05) return;
    const n = d < 2 ? 2 + (R() < 0.6 ? 1 : 0) : d < 4 ? 2 : (R() < 0.5 ? 2 : 1);
    for (let i = 0; i < n; i++) {
      const ca = ang + (i - (n - 1) / 2) * (0.5 + R() * 0.35) + (R() - 0.5) * 0.25;
      grow(x, y, ca, len * (0.66 + R() * 0.14), w * (0.62 + R() * 0.12), d + 1);
    }
  };
  const nL = 3 + (R() < 0.4 ? 1 : 0);
  for (let i = 0; i < nL; i++) {
    const a = -Math.PI / 2 + (i - (nL - 1) / 2) * (1.7 / Math.max(1, nL - 1)) + (R() - 0.5) * 0.2;
    grow(t.cx + (i - (nL - 1) / 2) / Math.max(1, nL - 1) * hw * 1.1, fy + 1.6, a, (Math.abs(Math.cos(a)) * t.rx * 0.34 + Math.abs(Math.sin(a)) * (t.forkK ? (t.H - t.fork) * 0.5 : t.ry * 0.62)) * (0.9 + R() * 0.15), hw * 0.74, 0);
  }
  t.skel = segs; t.skelWood = segs.filter(b => b.d <= 1);
}
function pineSkel(t) {
  const R = rng((Math.floor(t.g * 2) * 977 + W.seed * 31 + (t.gen || 0) * 7) >>> 0), segs = [];
  t.fork = t.H * 0.96;
  for (const b of t.blobs || []) for (const sd of [-1, 1]) { // a whorl of branches under each tier, angled a little down
    const up = t.s - b.y, x0 = t.cx, y0 = b.y + b.ry * 0.3, len = b.rx * (0.85 + R() * 0.2), hw = Math.max(0.12, trunkHalf(t, up) * 0.35);
    segs.push({ x0, y0, x1: x0 + sd * len * 0.6, y1: y0 + len * 0.08, w0: hw, w1: hw * 0.6, d: 2 }, { x0: x0 + sd * len * 0.6, y0: y0 + len * 0.08, x1: x0 + sd * len, y1: y0 + len * 0.18, w0: hw * 0.6, w1: hw * 0.25, d: 3 });
  }
  t.skel = segs; t.skelWood = [];
}
// smooth season blends, so nothing snaps at the turn of a season.
// The year runs 0..1: spring 0-0.25, summer 0.25-0.5, autumn 0.5-0.75, winter 0.75-1.
// 0 in full day, 1 in full night, easing slowly through dusk and dawn
function nightK() { if (!S) return 0; const t = tod(); return t < 0.16 ? 1 - sstep(0.0, 0.16, t) : sstep(0.55, 0.78, t); }
// warm sunrise / sunset glow: peaks as the sun meets the horizon
function duskK() { if (!S) return 0; const t = tod(), b = (c, w) => Math.max(0, 1 - ((t - c) / w) ** 2); return Math.max(b(0.06, 0.08), b(0.65, 0.1)); }
function seasonP() { return S ? (((S.day % 24) + tod()) / 24) : 0.3; }
function autK() { const p = seasonP(); return sstep(0.49, 0.6, p); }                              // leaves turn color as autumn begins
function snowK() { const p = seasonP(); return p > 0.5 ? sstep(0.745, 0.79, p) * (1 - sstep(0.955, 0.995, p)) : 0; } // snow settles over the first day of winter and melts away in its last day
function bareK() { const p = seasonP(); return p > 0.5 ? sstep(0.66, 0.75, p) : 1 - sstep(0.01, 0.08, p); } // most trees bare: the end of autumn to the first days of spring
function mixHex(a, b, t) { if (t <= 0) return a; if (t >= 1) return b; const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16), m = (s) => Math.round(((A >> s) & 255) + (((B >> s) & 255) - ((A >> s) & 255)) * t); return '#' + ((1 << 24) | (m(16) << 16) | (m(8) << 8) | m(0)).toString(16).slice(1); }
const mixPal = (a, b, t) => a.map((c, i) => mixHex(c, b[i], t));
// how leafy a tree is (0 bare, 1 full): leaves grow in over the first days of spring and fall in late autumn
function leafF(t) {
  if (!S) return 1;
  if (t.isNext) return leafF0(t);
  const st = S.trees ? S.trees[t.g] : null;
  if (st && st.stage !== 'alive' && st.stage !== 'sick') return 0;
  if (st && st.stage === 'sick') return Math.min(0.5, leafF0(t));
  return leafF0(t);
}
function leafF0(t) {
  if (t.sp === 'pine' || (TREE_SP[t.sp] && TREE_SP[t.sp].ever)) return 1; // evergreen
  const sea = season(), dis = (S.day % 24) % 6 + tod();
  if (sea === 1) return 1;
  if (sea === 3) return 0;
  if (sea === 0) { const st = 0.1 + hash(t.g, 201, 7) * 0.9, du = 0.9 + hash(t.g, 202, 7) * 1.2; return clamp((dis - st) / du, 0, 1); }
  const st = 3.2 + hash(t.g, 203, 7) * 1.2, du = 1.2 + hash(t.g, 204, 7) * 1.0; return 1 - clamp((dis - st) / du, 0, 1);
}
function trunkHalf(t, up) { return t.w * (1 - (t.taper ?? 0.35) * Math.min(1, up / t.H)) + (t.flare ?? 4.5) * Math.exp(-up / (t.flareH || 2.2)); }
// tree kinds: size ranges [min, extra], root count and size, trunk flare and taper
const TREE_SP = {
  kapok: { w: [4.6, 2.4], H: [66, 22], rx: [25, 8], ry: [8, 3], roots: 1.2, rootR: 1.1, flare: 1.8, taper: 0.3, name: 'Kapok', ever: true, jungle: true },
  fig:   { w: [3.4, 1.8], H: [42, 16], rx: [19, 7], ry: [11, 4], roots: 1, rootR: 0.9, flare: 1.1, taper: 0.36, name: 'Strangler fig', ever: true, jungle: true },
  palm:  { w: [0.9, 0.4], H: [30, 16], rx: [9, 3], ry: [3.5, 1], roots: 0.45, rootR: 0.5, flare: 0.25, taper: 0.25, name: 'Palm', ever: true, jungle: true },
  oak:   { w: [4, 2.3], H: [48, 26], rx: [21, 9], ry: [10, 5], roots: 1, rootR: 1, flare: 1, taper: 0.35, name: 'Oak' },
  maple: { w: [3.6, 2], H: [46, 22], rx: [19, 8], ry: [11, 5], roots: 0.9, rootR: 0.95, flare: 0.9, taper: 0.38, name: 'Maple' },
  birch: { w: [1.6, 0.9], H: [38, 18], rx: [10, 5], ry: [11, 4], roots: 0.55, rootR: 0.6, flare: 0.35, taper: 0.4, name: 'Birch' },
  pine:  { w: [2.4, 1.3], H: [54, 22], rx: [10, 4], ry: [0, 0], roots: 0.6, rootR: 0.7, flare: 0.45, taper: 0.85, name: 'Pine' },
};
// every tree slot near a stretch of ground: the big trees and the smaller ones between them
function treeSlots(x0, x1) { const out = []; for (let g = Math.floor((x0 - 60) / TG) - 1; g <= Math.floor((x1 + 60) / TG) + 1; g++) out.push(g, g + 0.25, g + 0.5, g + 0.75); return out; }
function segDist(px, py, x0, y0, x1, y1) { const dx = x1 - x0, dy = y1 - y0, l = dx * dx + dy * dy, u = l ? clamp(((px - x0) * dx + (py - y0) * dy) / l, 0, 1) : 0; return Math.hypot(px - x0 - u * dx, py - y0 - u * dy); }
function treeTile(t, x, y) {
  const st = S && S.trees ? S.trees[t.g] : null, stg = st ? st.stage : 'alive';
  if (stg === 'falling' || stg === 'log' || stg === 'gone') return 0; // fallen: the trunk is now a log on the ground
  const up = t.s - y; if (up <= 0 || up > t.H + t.ry * 1.6) return 0;
  if (Math.abs(x + 0.5 - t.cx) > t.rx * 1.5 + 6) return 0;
  if (up <= t.fork + 0.5 && Math.abs(x + 0.5 - t.cx) < trunkHalf(t, up)) return T.WOOD;
  const n = vn2(x / 3, y / 3, W.seed + 9) * 0.4;
  const ever = t.sp === 'pine' || (TREE_SP[t.sp] && TREE_SP[t.sp].ever); // bare in winter: only the branches can be climbed
  if (stg !== 'snag' && (ever || typeof bushBareNow !== 'function' || !bushBareNow())) for (const b of t.blobs) { const dx = (x + 0.5 - b.x) / b.rx, dy = (y + 0.5 - b.y) / b.ry; if (dx * dx + dy * dy < 1 - n) return T.LEAF; }
  for (const b of t.skelWood) if (segDist(x + 0.5, y + 0.5, b.x0, b.y0, b.x1, b.y1) < Math.max(0.6, b.w0)) return T.WOOD;
  return 0;
}
function treeAt(x, y) {
  for (const g of treeSlots(x, x)) { const t = treeInfo(g); if (!t) continue; const v = treeTile(t, x, y); if (v) return v; }
  return 0;
}
// big tree roots under each trunk: undiggable, they hold the soil around them
function treeRootAt(x, y) {
  for (const g of treeSlots(x, x)) {
    const t = treeInfo(g); if (!t) continue;
    const d = y - t.s; if (d < 0 || d > 22) continue;
    const stg = S && S.trees && S.trees[g] ? S.trees[g].stage : 'alive'; if (stg === 'gone') continue;
    const RT = stg === 'snag' || stg === 'falling' || stg === 'log' ? T.RWOOD : T.TROOT;
    const px = x + 0.5, py = y + 0.5;
    if (Math.abs(px - t.cx) > t.w + 30) continue;
    for (const c of t.roots) { const dx = px - c.x, dy = py - c.y, rr = c.r + 0.3; if (dx * dx + dy * dy < rr * rr) return RT; }
    for (const l of t.lats) if (segDist(px, py, l.x0, l.y0, l.x1, l.y1) < l.th + 0.25) return T.TROOT;
  }
  return 0;
}
// root shapes that touch a box of tiles, for drawing
function rootShapesIn(x0, y0, x1, y1) {
  const out = { c: [], l: [] };
  for (const g of treeSlots(x0, x1)) {
    const t = treeInfo(g); if (!t) continue;
    if (S && S.trees && S.trees[g] && S.trees[g].stage === 'gone') continue;
    for (const c of t.roots) if (c.x + c.r > x0 && c.x - c.r < x1 && c.y + c.r > y0 && c.y - c.r < y1) out.c.push(c);
    for (const l of t.lats) if (Math.max(l.x0, l.x1) + 1 > x0 && Math.min(l.x0, l.x1) - 1 < x1 && Math.max(l.y0, l.y1) + 1 > y0 && Math.min(l.y0, l.y1) - 1 < y1) out.l.push(l);
  }
  bushRootShapes(x0, y0, x1, y1, out.c);
  return out;
}
function nestInfo(r) {
  const h = hash(r, 31, W.seed);
  const type = h < 0.45 ? 'rival' : h < 0.8 ? 'termite' : null;
  if (!type) return null;
  const fx = r * 300 + 60 + Math.floor(hash(r, 32, W.seed) * 180);
  if (surf(fx) >= WL - 1) return null;
  return { r, type, fx, s: surf(fx) };
}
function nestsNear(x, span) {
  const out = []; const r0 = Math.floor((x - span) / 300), r1 = Math.floor((x + span) / 300);
  for (let r = r0; r <= r1; r++) { const n = nestInfo(r); if (n) out.push(n); }
  return out;
}
function nestCarve(x, y) {
  const r = Math.floor(x / 300);
  for (let rr = r - 1; rr <= r + 1; rr++) {
    const n = nestInfo(rr); if (!n) continue;
    if (Math.abs(x - n.fx) > 16) continue;
    if (n.type === 'rival') {
      if (x === n.fx && y >= n.s && y < n.s + 11) return T.AIR;
      const ex = (x - (n.fx + 3)) / 5.5, ey = (y - (n.s + 12)) / 2.6;
      if (ex * ex + ey * ey < 1) return T.AIR;
      if (y === n.s + 8 && x > n.fx - 7 && x < n.fx) return T.AIR;
      const e2x = (x - (n.fx - 7)) / 3, e2y = (y - (n.s + 8)) / 1.6;
      if (e2x * e2x + e2y * e2y < 1) return T.AIR;
    } else {
      const ex = (x - n.fx) / 6, ey = (y - (n.s + 7)) / 3;
      const d = ex * ex + ey * ey;
      if (d < 1) return T.AIR;
      if (d < 1.9) return T.MOUND;
      if (y < n.s) { const hgt = n.s - y; if (Math.abs(x - n.fx) < 6 - hgt * 0.55) return T.MOUND; }
    }
  }
  return -1;
}

function gen(x, y) {
  const s = surf(x);
  if (y >= BEDY + Math.floor(hash(x, 7, W.seed) * 3)) return T.BED;
  const nc = (y > s - 10 && y < s + 18) ? nestCarve(x, y) : -1;
  if (nc >= 0) return nc;
  if (y < s) {
    if (y >= WL) return T.WATER;
    if (y < s - 120 && !(W.rare && rareTall(x))) return T.AIR;
    const tr = treeAt(x, y); if (tr) return tr;
    if (y < s - 26) return T.AIR;
    const bu = bushAt(x, y); if (bu) return bu;
    const g = Math.floor(x / 23), bx = g * 23 + 4 + Math.floor(hash(g, 21, W.seed) * 14);
    const bm = biome(bx);
    if (hash(g, 22, W.seed) < (bm === 'rocky' ? 0.9 : bm === 'meadow' ? 0.25 : 0.1)) {
      const rad = 1 + hash(g, 23, W.seed) * 2.2, by = surf(bx);
      if (by < WL - 1 && dist(x, y, bx, by) < rad) return T.ROCK;
    }
    return T.AIR;
  }
  const d = y - s, bm = biome(x), S = W.seed;
  if (W.rare) { const q = rareTile(x, y, d, s); if (q >= 0) return q; }
  if (d === 0) return (bm === 'desert' || s >= WL) ? T.SAND : T.GRASS;
  if (bm === 'desert' && d < 9 + hash(x, 8, S) * 3) return T.SAND;
  if (s >= WL && d < 3) return T.SAND;
  if (d > 14) {
    const c = vn2(x / 15, y / 8, S + 5);
    if (c > 0.74 && (!W.cave2 || c > caveCut(x, y, S))) return (vn2(x / 45, y / 45, S + 6) > 0.62 && d > 26) ? T.WATER : T.AIR;
  }
  if (d < 23) { const rr = treeRootAt(x, y) || (d < 8 ? bushRootAt(x, y) : 0); if (rr) return rr; }
  const rt = 0.84 - Math.min(0.16, d / 700);
  if (vn2(x / 9, y / 9, S + 7) > rt) return T.ROCK;
  if (bm === 'rocky' && d < 22 && vn2(x / 6, y / 6, S + 8) > 0.6) return T.ROCK;
  if ((bm === 'forest' || bm === 'meadow' || bm === 'jungle') && d < 11) {
    const rx = Math.floor(x / 5);
    if (hash(rx, 41, S) < (bm === 'forest' || bm === 'jungle' ? 0.22 : 0.08) && x === rx * 5 + 2 + Math.round(Math.sin(y * 0.7 + rx) * 0.6) && d < 4 + hash(rx, 42, S) * 8) return T.ROOT;
  }
  if (d > 4 && vn2(x / 16, y / 7, S + 9) > 0.66) return T.CLAY;
  return T.DIRT;
}

// ---------- chunks ----------
function ckey(cx, cy) { return (cx + 65536) * 131072 + (cy + 65536); }
function getChunk(cx, cy) {
  const ck = ckey(cx, cy);
  let c = W.chunks.get(ck);
  if (c) return c;
  c = { cx, cy, t: new Uint8Array(CH * CH), dirty: true, cv: null };
  const x0 = cx * CH, y0 = cy * CH;
  for (let j = 0; j < CH; j++) for (let i = 0; i < CH; i++) {
    const k = K(x0 + i, y0 + j);
    const m = W.mods.get(k);
    c.t[j * CH + i] = m !== undefined ? m : gen(x0 + i, y0 + j);
  }
  W.chunks.set(ck, c);
  if (!W.spawned.has(ck)) { W.spawned.add(ck); if (typeof spawnChunk === 'function') spawnChunk(cx, cy, c); }
  return c;
}
function getT(x, y) {
  const cx = Math.floor(x / CH), cy = Math.floor(y / CH);
  return getChunk(cx, cy).t[(y - cy * CH) * CH + (x - cx * CH)];
}
function setT(x, y, t) {
  const cx = Math.floor(x / CH), cy = Math.floor(y / CH);
  const c = getChunk(cx, cy), i = (y - cy * CH) * CH + (x - cx * CH);
  if (c.t[i] === t) return;
  c.t[i] = t; { const s = surf(x); if (y < s) { LTOP.delete(x); for (let q = Math.min(s, y + 13); q > y + 1; q--) markTile(x, q); } } // what shows behind a hollow depends on what covers it
  W.mods.set(K(x, y), t); if (t === T.WALL) W.anyWall = true;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) markTile(x + dx, y + dy);
  // wake water nearby; solid ground pushes water out of its tile
  if (SOLID[t]) W.M.delete(K(x, y));
  else if (t === T.WATER && !W.M.has(K(x, y))) W.M.set(K(x, y), 1);
  wWake(x, y);
}
function dirtyChunk(cx, cy) { const c = W.chunks.get(ckey(cx, cy)); if (c) { c.dirty = true; c.full = true; } }
// mark one tile for redraw so only a small patch of the texture is rebuilt
function markTile(x, y) {
  const cx = Math.floor(x / CH), cy = Math.floor(y / CH), c = W.chunks.get(ckey(cx, cy)); if (!c) return;
  c.dirty = true; if (c.full) return;
  const lx = x - cx * CH, ly = y - cy * CH;
  if (!c.dt) c.dt = [lx, ly, lx, ly]; else { const r = c.dt; if (lx < r[0]) r[0] = lx; if (ly < r[1]) r[1] = ly; if (lx > r[2]) r[2] = lx; if (ly > r[3]) r[3] = ly; }
}
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const N8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];

// Where the ground is right now. surf(x) is the ground the world started with; soil that piled on top since (rotted leaves,
// packed walls) raises it. landTop is exact; gtop follows it smoothly, so things standing there rise instead of jumping.
// A fallen log or a crust of soil can leave a hollow under it: the ground is then the top of that cover, not the floor of the hollow.
// (Packed walls with a gap below are a roof the player built, so they don't count.)
const COVER = new Set([T.DIRT, T.GRASS, T.SAND, T.CLAY, T.ROOT, T.MOUND, T.RWOOD]), LTOP = new Map(); let LTOPW = null, LTOPT = 0;
function landTop(x) { x = Math.round(x); const now = performance.now(); if (LTOPW !== W || now - LTOPT > 1500) { LTOP.clear(); LTOPW = W; LTOPT = now; } let y = LTOP.get(x); if (y !== undefined) return y;
  y = surf(x); const lim = y - 26; for (;;) { while (y > lim && SOLID[getT(x, y - 1)]) y--; let g = y - 1; while (g > y - 13 && g > lim && !SOLID[getT(x, g)]) g--; if (g > lim && COVER.has(getT(x, g))) y = g; else break; }
  LTOP.set(x, y); return y; }
// the ground line as the eye sees it: termite spires aren't ground, and a narrow shaft going down through a log or raised soil is bridged,
// so its walls look like a tunnel and not like a slot of sky
function groundLine(x) { const g = q => { let l = landTop(q); const s = surf(q); while (l < s && getT(q, l) === T.MOUND) l++; return l; }; const l = g(x), a = g(x - 1), b = g(x + 1), rim = Math.min(Math.max(a, b), Math.max(a, g(x + 2)), Math.max(g(x - 2), b)); return l - rim >= 4 ? rim + 1 : l; } // one or two squares wide and four deep: anything wider is just a dip
// a hollow roofed over by a log or by new soil: it looks like a tunnel, and nothing that grows or flies belongs in it
function hollow(x, y) { return y < surf(x) && y >= landTop(x) && !SOLID[getT(x, y)]; }
const GTOP = new Map();
function gtop(x) { x = Math.round(x); let v = GTOP.get(x); if (v === undefined) { if (GTOP.size > 4000) GTOP.clear(); GTOP.set(x, v = landTop(x)); } return v; }
function solid(x, y) { return SOLID[getT(x, y)] === 1; }
function underground(x, y) { return y >= surf(x); }
function diggable(x, y) { return DIGT[getT(x, y)] > 0; }

// ---------- fog of war ----------
function fogArr(cx, cy) { const ck = ckey(cx, cy); let f = W.fog.get(ck); if (!f) { f = new Uint8Array(CH * CH); W.fog.set(ck, f); } return f; }
function seen(x, y) {
  if (y < surf(x)) return true; // above ground is always visible
  const cx = Math.floor(x / CH), cy = Math.floor(y / CH), f = W.fog.get(ckey(cx, cy));
  return f ? f[(y - cy * CH) * CH + (x - cx * CH)] === 1 : false;
}
function reveal(x0, y0, r) {
  const r2 = r * r;
  for (let y = y0 - r; y <= y0 + r; y++) for (let x = x0 - r; x <= x0 + r; x++) {
    if ((x - x0) ** 2 + (y - y0) ** 2 > r2) continue;
    const cx = Math.floor(x / CH), cy = Math.floor(y / CH), f = fogArr(cx, cy), i = (y - cy * CH) * CH + (x - cx * CH);
    if (!f[i]) { f[i] = 1; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) markTile(x + dx, y + dy); }
  }
}

// ---------- start position ----------
function findSpawn(near, want) {
  for (let i = 0; i < 4000; i++) {
    const x = near + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 3;
    const bm = biome(x); if (want ? (bm !== want || Math.abs(bval(x) - 0.12) > 0.1) : (bm !== 'meadow' && bm !== 'forest')) continue;
    const s = surf(x); if (s >= WL - 3) continue;
    if (Math.abs(surf(x - 4) - s) > 2 || Math.abs(surf(x + 4) - s) > 2) continue;
    let ok = true;
    for (let dx = -24; dx <= 24; dx++) if (treeAt(x + dx, s - 1) || (Math.abs(dx) <= 3 && gen(x + dx, s - 1) !== T.AIR)) ok = false;
    if (!ok) continue;
    // the first chamber must be diggable: no roots, rock or water just below the start
    for (let dy = 0; dy <= 12 && ok; dy++) for (let dx = -3; dx <= 3; dx++) { const tt = gen(x + dx, s + dy); if (tt === T.ROCK || tt === T.TROOT || tt === T.WATER || tt === T.RWOOD) { ok = false; break; } }
    if (!ok) continue;
    if (nestsNear(x, 110).some(n => Math.abs(n.fx - x) < 100)) continue;
    let pondNear = false; for (let dx = -12; dx <= 12; dx += 3) if (surf(x + dx) >= WL) pondNear = true;
    if (pondNear) continue;
    return x;
  }
  return near;
}

// ---------- water ----------
function waterStep(budget, side) {
  if (!W.wActive.size) return;
  const list = []; for (const k of W.wActive) { list.push(k); if (list.length >= budget) break; }
  for (const k of list) {
    W.wActive.delete(k);
    const x = KX(k), y = KY(k);
    if (getT(x, y) !== T.WATER) continue;
    let moved = false;
    if (getT(x, y + 1) === T.AIR && !rimBlocks(x, y + 1)) { moveWater(x, y, x, y + 1); moved = true; }
    else if (!side) { W.wActive.add(k); }
    else {
      const d = R() < 0.5 ? 1 : -1;
      for (const dx of [d, -d]) {
        if (getT(x + dx, y) === T.AIR && !rimBlocks(x + dx, y)) { moveWater(x, y, x + dx, y); moved = true; break; }
      }
    }
    if (!moved) { /* settled */ }
  }
}
function moveWater(x, y, nx, ny) {
  setT(x, y, T.AIR); setT(nx, ny, T.WATER);
  W.loose.delete(K(x, y)); W.loose.add(K(nx, ny));
  W.wActive.add(K(nx, ny));
  for (const [dx, dy] of N8) if (getT(x + dx, y + dy) === T.WATER) W.wActive.add(K(x + dx, y + dy));
}
// an entrance with a big enough soil mound around it keeps rain out (crater rim)
function rimBlocks(x, y) {
  if (typeof S === 'undefined' || !S || y !== surf(x)) return false;
  if (S.thatch && S.thatch.length && thatchAt(x)) return true; // thatch sheds the rain
  let n = 0; for (let dx = -3; dx <= 3; dx++) n += S.mounds[x + dx] || 0;
  return n >= 8;
}
// loose (non-natural) water slowly soaks into soil or evaporates
function soakStep(rate) {
  const batch = [];
  for (const k of W.loose) { batch.push(k); if (batch.length >= 220) break; }
  for (const k of batch) {
    W.loose.delete(k);
    const x = KX(k), y = KY(k);
    if (getT(x, y) !== T.WATER) continue;
    let porous = 0;
    for (const [dx, dy] of N4) { const t = getT(x + dx, y + dy); if (t === T.DIRT || t === T.SAND || t === T.GRASS || t === T.WALL) porous++; }
    const above = getT(x, y - 1), under = y >= surf(x);
    // rain on open ground soaks in fast; water that found a hole or a hollow lingers
    const onGround = !under && SOLID[getT(x, y + 1)] && getT(x - 1, y) !== T.WATER && getT(x + 1, y) !== T.WATER;
    if ((above !== T.WATER || under) && R() < (onGround ? 0.5 : rate * (0.3 + porous) * (under ? 0.6 : 1))) { setT(x, y, T.AIR); continue; }
    W.loose.add(k);
  }
}
