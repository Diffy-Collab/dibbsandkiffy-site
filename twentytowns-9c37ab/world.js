/* Twenty Towns: paints the island. Ground is built from rendered textures, everything standing on it is a rendered 3D model. */
(function (root) {
  'use strict';
  const G = root.Rules, U = 88, TILT = Math.sin(50 * Math.PI / 180), S3 = Math.sqrt(3), MX = 5.2, MY = 4.6;
  const HX = (q, r) => S3 * (q + r / 2), HY = r => 1.5 * r;                       // flat ground, in hex sides
  const WW = S3 * 7 * 2 + S3 + MX * 2, WH = 1.5 * 14 + 2 + MY * 2;
  const img = {}, B = { blue: '#2f6db0', red: '#c0392b' };
  let atlas = null, map = null;
  async function pic(url) { const r = await fetch(url); if (!r.ok) throw new Error(url); return createImageBitmap(await r.blob()); }
  async function load(step) {
    const names = ['atlas.webp', 'g_meadow_s.jpg', 'g_meadow_a.jpg', 'g_forest_s.jpg', 'g_forest_a.jpg', 'g_sand.jpg', 'g_water.jpg']; let n = 0;
    atlas = await (await fetch('img/atlas.json?v=20261231171352')).json();
    await Promise.all(names.map(async f => { img[f.split('.')[0]] = await pic('img/' + f + '?v=20261231171352'); step(++n / names.length); }));
  }
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  function World(state, scale) {
    const K = U * scale, W = Math.round(WW * K), H = Math.round(WH * TILT * K), tiles = state.map.tiles, me = { K, W, H };
    const X = x => (x + WW / 2) * K, Y = y => (y + WH / 2) * TILT * K; me.X = X; me.Y = Y;
    me.at = i => ({ x: X(HX(tiles[i].q, tiles[i].r)), y: Y(HY(tiles[i].r)) });
    me.pick = (px, py) => { const x = px / K - WW / 2, y = py / (TILT * K) - WH / 2; let b = -1, bd = 1.1; for (const t of tiles) { const d = Math.hypot(HX(t.q, t.r) - x, HY(t.r) - y); if (d < bd) { bd = d; b = t.i; } } return b; };
    const rand = G.rng(state.seed * 31 + 7), n1 = G.noise2(rand), n2 = G.noise2(rand), byKey = {}; for (const t of tiles) byKey[t.q + ',' + t.r] = t;

    /* fields at low resolution: how much land, how much forest */
    const q = 3, w = Math.ceil(W / q), h = Math.ceil(H / q), land = new Float32Array(w * h), wood = new Float32Array(w * h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const x0 = i * q / K - WW / 2, y0 = j * q / (K * TILT) - WH / 2;
      const x = x0 + (n1(x0 * 1.1 + 20, y0 * 1.1 + 20) - .5) * .62 + (n2(x0 * 3.7, y0 * 3.7) - .5) * .2, y = y0 + (n2(x0 * 1.1 + 50, y0 * 1.1 + 50) - .5) * .62 + (n1(x0 * 3.7, y0 * 3.7) - .5) * .2;
      const r0 = Math.round(y / 1.5), q0 = Math.round(x / S3 - r0 / 2); let a = 0, b = 0, c = 1e-6;
      for (let dr = -1; dr <= 1; dr++) for (let dq = -2; dq <= 2; dq++) { const t = byKey[(q0 + dq) + ',' + (r0 + dr)], dx = HX(q0 + dq, r0 + dr) - x, dy = HY(r0 + dr) - y, k = 1 - (dx * dx + dy * dy) / 2.3; if (k <= 0) continue; const m = k * k; c += m; if (t && t.land !== 'water') { a += m; if (t.land === 'forest') b += m; } }
      land[j * w + i] = a / c + (n1(x0 * 6, y0 * 6) - .5) * .10; wood[j * w + i] = b / c + (n2(x0 * 5, y0 * 5) - .5) * .30;
    }
    const layer = f => { const c = cv(w, h), g = c.getContext('2d'), d = g.createImageData(w, h); for (let k = 0; k < w * h; k++) { const v = f(k, land[k], wood[k]); d.data[k * 4] = v[0]; d.data[k * 4 + 1] = v[1]; d.data[k * 4 + 2] = v[2]; d.data[k * 4 + 3] = v[3]; } g.putImageData(d, 0, 0); return c; };
    const mask = f => layer((k, l, f2) => [0, 0, 0, 255 * f(l, f2, k)]);
    const mLand = mask(l => smooth(.48, .515, l)), mWood = mask((l, f) => smooth(.36, .54, f) * smooth(.56, .64, l)), mGrass = mask(l => smooth(.545, .62, l));
    const tone = layer((k, l) => { const x = (k % w) * q / K, y = Math.floor(k / w) * q / K, t = n1(x * .55 + 5, y * .7 + 5) * .6 + n2(x * 1.6, y * 2) * .4 - .5; return t > 0 ? [255, 244, 190, t * 95] : [10, 30, 50, -t * 130]; });
    me.depth = layer((k, l) => { const s = smooth(0, .47, l), x = (k % w) / w - .5, y = Math.floor(k / w) / h - .5, far = smooth(.25, .5, Math.hypot(x, y)); return [Math.round(14 + s * 90), Math.round(62 + s * 150 - far * 26), Math.round(98 + s * 100 - far * 26), Math.round(164 * (1 - s) + s * 175)]; });
    const foam = (a, b) => layer((k, l) => { const x = (k % w), y = Math.floor(k / w), v = smooth(a, (a + b) / 2, l) * (1 - smooth((a + b) / 2, b, l)) * (.35 + .95 * n2(x * .13, y * .19)); return [255, 255, 250, 235 * Math.min(1, v)]; });
    me.foam = [foam(.40, .50), foam(.26, .40), foam(.12, .27)];
    const pat = (g, n) => { const p = g.createPattern(img[n], 'repeat'), s = 5 * K / img[n].width; p.setTransform(new DOMMatrix([s, 0, 0, s, 0, 0])); return p; };
    const tmp = cv(W, H), tg = tmp.getContext('2d');
    const paint = (g, tex, m) => { tg.globalCompositeOperation = 'source-over'; tg.clearRect(0, 0, W, H); tg.fillStyle = pat(tg, tex); tg.fillRect(0, 0, W, H); tg.globalCompositeOperation = 'destination-in'; tg.drawImage(m, 0, 0, W, H); g.drawImage(tmp, 0, 0); };
    const ground = {};
    function makeGround(s) {
      const c = cv(W, H), g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
      paint(g, 'g_sand', mLand); paint(g, 'g_meadow_' + s, mGrass); paint(g, 'g_forest_' + s, mWood);
      g.globalCompositeOperation = 'source-atop'; g.drawImage(tone, 0, 0, W, H); g.globalCompositeOperation = 'source-over';
      // an earth bank under the shore, so the island has thickness
      const o = cv(W, H), og = o.getContext('2d'), b = cv(W, H), bg = b.getContext('2d'); bg.drawImage(mLand, 0, 0, W, H); bg.globalCompositeOperation = 'source-in'; bg.fillStyle = '#6b4a2c'; bg.fillRect(0, 0, W, H);
      const e = Math.round(K * .10); og.globalAlpha = .22; for (let k = 5; k > 0; k--) og.drawImage(b, e * .3 + k * 1.2, e + k * 2.2); og.globalAlpha = 1; for (let k = e; k > 0; k -= 1) og.drawImage(b, 0, k); og.drawImage(c, 0, 0);
      return ground[s] = o;
    }
    me.sprite = (g, n, x, y, s) => { const a = atlas[n]; if (!a) return; s = (s || 1) * K / U; g.drawImage(img.atlas, a[0], a[1], a[2], a[3], x - a[4] * s, y - a[5] * s, a[2] * s, a[3] * s); };

    /* what stands where: fixed for a map, thinned out when a town or a road arrives */
    const things = [];
    for (const t of tiles) {
      const r = G.rng(state.seed * 1009 + t.i * 7919), cx = HX(t.q, t.r), cy = HY(t.r), put = (n, x, y, s, big) => things.push({ n, x: cx + x, y: cy + y, s: s || 1, i: t.i, big }), v = k => Math.floor(r() * k);
      if (t.land === 'forest') { const fir = n1(cx * .35 + 80, cy * .35 + 80) > .5; for (let k = 0, tries = 0, P = []; k < 11 && tries < 80; tries++) { const a = r() * 6.283, d = Math.sqrt(r()) * .90, x = Math.cos(a) * d, y = Math.sin(a) * d; if (P.some(p => Math.hypot(p[0] - x, p[1] - y) < .36)) continue; P.push([x, y]); k++; put(r() < (fir ? .84 : .16) ? 'fir' + v(3) : 'oak' + v(4), x, y, .86 + r() * .34); } }
      else if (t.land === 'hills') put((t.extra === 'vein' ? 'vein' + v(2) : 'hill' + v(3)), 0, .06, 1.0 + r() * .06, 1);
      else if (t.land === 'peak') put('peak' + v(3), 0, .1, .98 + r() * .1, 1);
      else if (t.land === 'meadow') { if (t.extra === 'ruin') put('ruin', 0, 0, 1.12, 1); const c = 3 + v(3); for (let k = 0; k < c; k++) { const a = r() * 6.283, d = (t.extra === 'ruin' ? .72 : .25) + r() * .42; put(r() < .13 ? 'oak' + v(4) : r() < .16 ? 'rock' + v(3) : 'tuft' + v(3), Math.cos(a) * d, Math.sin(a) * d, .85 + r() * .4); } }
    }
    things.sort((a, b) => a.y - b.y);
    const roads = s => { const out = []; s.sides.forEach((p, k) => p.towns.forEach((t, n) => { if (!n) return; const a = tiles[t.i]; let b = null, bd = 99; for (let m = 0; m < n; m++) { const o = tiles[p.towns[m].i], d = G.dist(a, o); if (d < bd) { bd = d; b = o; } } const A = [HX(a.q, a.r), HY(a.r)], Z = [HX(b.q, b.r), HY(b.r)], sd = G.rng(t.i * 97 + 3), dx = Z[0] - A[0], dy = Z[1] - A[1], bend = (sd() - .5) * .34, M = [(A[0] + Z[0]) / 2 - dy * bend, (A[1] + Z[1]) / 2 + dx * bend], P = []; let dry = true; for (let u = 0; u <= 1.001; u += .05) { const x = (1 - u) ** 2 * A[0] + 2 * u * (1 - u) * M[0] + u * u * Z[0], y = (1 - u) ** 2 * A[1] + 2 * u * (1 - u) * M[1] + u * u * Z[1]; P.push([x, y]); const i = me.pick(X(x), Y(y)); if (i < 0 || tiles[i].land === 'water' || tiles[i].land === 'peak') dry = false; } out.push({ k, i: t.i, from: b.i, P, dry }); })); return out; };
    me.roads = roads;
    function line(g, P) { g.beginPath(); P.forEach((p, i) => i ? g.lineTo(X(p[0]), Y(p[1])) : g.moveTo(X(p[0]), Y(p[1]))); }
    function borders(g, s, over) {
      for (const k of [0, 1]) {
        g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; const E = [];
        for (const t of tiles) if (s.owner[t.i] === k) for (let d = 0; d < 6; d++) { const n = byKey[(t.q + G.DIRS[d][0]) + ',' + (t.r + G.DIRS[d][1])]; if (n && s.owner[n.i] === k) continue; const a = -d * Math.PI / 3, cx = HX(t.q, t.r), cy = HY(t.r), p = z => [X(cx + Math.cos(a + z * Math.PI / 6) * .955), Y(cy + Math.sin(a + z * Math.PI / 6) * .955)]; E.push([p(-1), p(1)]); }
        const st = (c, wd, al) => { g.globalAlpha = al; g.strokeStyle = c; g.lineWidth = wd; g.beginPath(); for (const e of E) { g.moveTo(...e[0]); g.lineTo(...e[1]); } g.stroke(); };
        if (over) { st(k ? '#ff6a55' : '#5aa6f2', K * .04, .55); g.restore(); continue; } st(k ? '#5b120c' : '#0e2f55', K * .10, .35); st(k ? '#e2523f' : '#3f8fe0', K * .055, .95); st('#fff', K * .014, .75); g.restore();
      }
    }
    me.stamp = 0;
    me.bake = function (s, season, hide) {
      const sig = season + s.sides.map(p => p.towns.map(t => t.i + (t.market ? 'm' : '') + (t.guard ? 'g' : '') + t.shop).join()).join('|') + Object.keys(s.ruins) + (hide ? [...hide].join() : ''); me.sigs = me.sigs || {}; if (me.sigs[season] === sig) return me.canvas[season]; me.sigs[season] = sig; me.stamp++;
      const c = me.canvas && me.canvas[season] || cv(W, H), g = c.getContext('2d'), gr = ground[season] || makeGround(season), rd = roads(s); g.imageSmoothingQuality = 'high'; g.clearRect(0, 0, W, H); g.drawImage(gr, 0, 0);
      g.lineCap = 'round'; g.lineJoin = 'round';
      for (const [col, wd, al] of [['#5a3f22', .21, .5], ['#b98d58', .155, 1], ['#dcb981', .08, .9]]) { g.strokeStyle = col; g.lineWidth = wd * K; g.globalAlpha = al; for (const r of rd) if (r.dry) { line(g, r.P); g.stroke(); } } g.globalAlpha = 1;
      borders(g, s);
      const list = [], near = (o, r) => r.dry && r.P.some(p => Math.hypot(p[0] - o.x, (p[1] - o.y)) < .24);
      for (const o of things) { if (s.townAt[o.i] != null) { const t = tiles[o.i], d = Math.hypot(o.x - HX(t.q, t.r), o.y - HY(t.r)); if (o.big || d < .80 || o.y - HY(t.r) > .2) continue; } if (o.n === 'ruin' && s.ruins[o.i]) continue; if (!o.big && rd.some(r => near(o, r))) continue; list.push(o); }
      s.sides.forEach((p, k) => p.towns.forEach((t, n) => { if (hide && hide.has(t.i)) return; const a = tiles[t.i], x = HX(a.q, a.r), y = HY(a.r), z = k ? 'r' : 'b'; list.push({ n: n === 0 ? 'home_' + z : (t.market ? 'big' : 'small') + t.i % 3 + '_' + z, x, y: y + .02, s: n === 0 ? 1.30 : 1.34, all: 1 }); if (t.shop) list.push({ n: t.shop + '_' + z, x: x - .70, y: y + .40, s: 1.18, all: 1 }); if (t.guard) list.push({ n: 'tower_' + z, x: x + .74, y: y + .30, s: 1.15, all: 1 }); }));
      list.sort((a, b) => a.y - b.y); for (const o of list) me.sprite(g, o.all || o.n === 'ruin' ? o.n : o.n + '_' + season, X(o.x), Y(o.y), o.s);
      borders(g, s, true); (me.canvas = me.canvas || {})[season] = c; return c;
    };
    me.water = img.g_water; me.HX = HX; me.HY = HY; me.hex = (g, i, k) => { const p = me.at(i); g.beginPath(); for (let d = 0; d < 6; d++) { const a = Math.PI / 6 + d * Math.PI / 3; g[d ? 'lineTo' : 'moveTo'](p.x + Math.cos(a) * K * k, p.y + Math.sin(a) * K * k * TILT); } g.closePath(); };
    me.free = () => { for (const c of [...Object.values(me.canvas || {}), ...Object.values(ground), tmp]) c.width = c.height = 1; };
    return me;
  }
  root.Art = { load, World, U, TILT };
})(self);
