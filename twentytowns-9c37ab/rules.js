/* Twenty Towns: the rules. No drawing here, so the same file runs in the game and in the balance test. */
(function (root) {
  'use strict';
  const R = 7;                       // island radius in hexes
  const DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
  // grow = supplies a turn while you spread, pay = coins a turn after the bell
  const LAND = {
    meadow: { name: 'Meadow', grow: 1, pay: 1 },
    forest: { name: 'Forest', grow: 2, pay: 0 },
    hills:  { name: 'Hills', grow: 0, pay: 2 },
    water:  { name: 'Water', grow: 0, pay: 1 },
    peak:   { name: 'Mountain', grow: 0, pay: 0 },
  };
  const TUNE = { base: 26, step: 3, hurry: 2, startCoins: 20, guard: 15, marketBase: 30, marketStep: 5, fair: 0.25, turns: 30, reach: 4, ruin: 12, townGrow: 1, townPay: 1, veinPay: 4, fishPay: 3, prize: 25, shopBase: 20, shopStep: 5, raidGrow: 15, raidPay: 25, spare: 30, trade: 15, tradeRate: 4, trek: 10, trekTurns: 3 };
  const WEATHER = [
    { id: 'fair', name: 'Fair skies', text: 'An ordinary year. No surprises.' },
    { id: 'early', name: 'Early winter', text: 'The year ends early, on turn 22.', turns: 22 },
    { id: 'long', name: 'Long summer', text: 'The year runs long, to turn 38.', turns: 38 },
    { id: 'gold', name: 'Gold fever', text: 'From turn 18, hills and gold veins pay double.' },
    { id: 'dry', name: 'Dry spell', text: 'On turns 7 to 12, meadows grow nothing.' },
    { id: 'roads', name: 'Good roads', text: 'Each new town costs only 1 more than the last.', step: 1 },
    { id: 'rocky', name: 'Hard ground', text: 'Each new town costs 6 more than the last.', step: 6 },
  ];
  const RIVALS = [
    { id: 'raider', name: 'Red Marta', text: 'Raids towns with no tower nearby. Defends her own when she holds 30 or more. Won’t trade.', raids: 4, bias: 0, defends: 1 },
    { id: 'grower', name: 'Old Fenn', text: 'Peaceful until you raid him. Trades. Spreads longer than he should.', raids: 0, bias: 2, trades: 1 },
    { id: 'racer', name: 'Quick Isolde', text: 'Rings her bell early. Raids now and then. Trades. Until she rings, defends when she holds 30 or more.', raids: 8, bias: -2, trades: 1, defends: 2 },
  ];
  // one workshop a town. each adds 1 for every matching space the town owns
  const SHOPS = {
    mill: { name: 'Sawmill', lands: ['forest'], text: '+1 supply for each forest here, until the bell' },
    harbor: { name: 'Harbor', lands: ['water'], text: '+1 gold for each water here, after the bell' },
    mine: { name: 'Mine', lands: ['hills'], text: '+1 gold for each hills here, after the bell' },
  };
  const TREK = [{ odds: 30, gold: 0 }, { odds: 50, gold: 50 }, { odds: 20, gold: 120 }];
  const PRIZES = [
    { id: 'five', name: 'First to 6 towns', test: (s, p) => p.towns.length >= 6 },
    { id: 'nine', name: 'First to 10 towns', test: (s, p) => p.towns.length >= 10 },
    { id: 'coast', name: 'First to own 12 water', test: (s, p) => count(s, p, 'water') >= 12 },
    { id: 'wood', name: 'First to own 10 forest', test: (s, p) => count(s, p, 'forest') >= 10 },
    { id: 'hill', name: 'First to own 7 hills', test: (s, p) => count(s, p, 'hills') >= 7 },
  ];
  function rng(a) { a = a >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const key = (q, r) => q + ',' + r;
  const dist = (a, b) => (Math.abs(a.q - b.q) + Math.abs(a.r - b.r) + Math.abs(a.q + a.r - b.q - b.r)) / 2;

  /* ---------- the map ---------- */
  function noise2(rand) {
    const g = new Map(), at = (x, y) => { const k = x + '_' + y; if (!g.has(k)) g.set(k, null); return g.get(k); };
    const S = 32, t = Array.from({ length: S * S }, rand); void at;
    return (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), p = (a, b) => t[((b % S + S) % S) * S + ((a % S + S) % S)]; return (p(xi, yi) * (1 - u) + p(xi + 1, yi) * u) * (1 - v) + (p(xi, yi + 1) * (1 - u) + p(xi + 1, yi + 1) * u) * v; };
  }
  function makeMap(seed) {
    for (let tries = 0; tries < 60; tries++) { const m = tryMap((seed * 7919 + tries * 104729) >>> 0); if (m) return m; }
    throw new Error('no map for seed ' + seed);
  }
  function tryMap(s) {
    const rand = rng(s), h = noise2(rand), w = noise2(rand), tiles = [], by = {};
    const sea = 0.33 + rand() * 0.17, wood = 0.44 + rand() * 0.14, high = 0.60 + rand() * 0.07;
    for (let q = -R; q <= R; q++) for (let r = Math.max(-R, -q - R); r <= Math.min(R, -q + R); r++) {
      const x = q + r / 2, y = r * 0.866, d = Math.hypot(x, y) / R;
      const e = h(x * 0.42 + 9, y * 0.42 + 9) * 0.65 + h(x * 0.95 + 40, y * 0.95 + 40) * 0.35 + 0.16 - Math.pow(d, 3.2) * 0.42;
      const f = w(x * 0.5 + 3, y * 0.5 + 3) * 0.6 + w(x * 1.1 + 70, y * 1.1 + 70) * 0.4;
      const land = e < sea || d > 0.985 ? 'water' : e > high + 0.13 ? 'peak' : e > high ? 'hills' : f > wood ? 'forest' : 'meadow';
      const t = { q, r, i: tiles.length, land, e, extra: null }; tiles.push(t); by[key(q, r)] = t;
    }
    for (const t of tiles) t.near = DIRS.map(d => by[key(t.q + d[0], t.r + d[1])]).filter(Boolean).map(n => n.i);
    // keep only the biggest piece of land, so nobody starts cut off
    const seen = new Set(); let best = [];
    for (const t of tiles) if (t.land !== 'water' && !seen.has(t.i)) { const g = [t.i]; seen.add(t.i); for (let k = 0; k < g.length; k++) for (const n of tiles[g[k]].near) if (tiles[n].land !== 'water' && !seen.has(n)) { seen.add(n); g.push(n); } if (g.length > best.length) best = g; }
    const keep = new Set(best); for (const t of tiles) if (t.land !== 'water' && !keep.has(t.i)) t.land = 'water';
    const n = l => tiles.filter(t => t.land === l);
    if (best.length < 64 || best.length > 140 || n('forest').length < 14 || n('meadow').length < 14 || n('hills').length < 6 || n('peak').length > 14) return null;
    const pick = (list, c, tag) => { for (let k = 0; k < c && list.length; k++) list.splice(Math.floor(rand() * list.length), 1)[0].extra = tag; };
    pick(n('hills'), 2 + Math.floor(rand() * 3), 'vein');
    pick(n('water').filter(t => t.near.some(j => tiles[j].land !== 'water')), 4 + Math.floor(rand() * 3), 'fish');
    // two starts, far apart, as equal as this map allows
    const sites = tiles.filter(t => (t.land === 'meadow' || t.land === 'forest') && t.near.length === 6);
    const v = t => { const y = sum(tiles, [t.i, ...t.near]); let a = 0; for (const o of tiles) if (dist(o, t) <= 3) a += LAND[o.land].grow + LAND[o.land].pay * 0.6; return { grow: y.grow, a }; };
    const val = sites.map(t => ({ t, v: v(t) })).filter(o => o.v.grow >= 6 && o.v.grow <= 9);
    let pair = null, score = -1e9;
    for (const a of val) for (const b of val) if (a.t.i < b.t.i) { const d = dist(a.t, b.t); if (d < 7) continue; const sc = -Math.abs(a.v.a - b.v.a) * 2 - Math.abs(a.v.grow - b.v.grow) * 6 + (a.v.a + b.v.a) * 0.25 + Math.min(d, 9); if (sc > score) { score = sc; pair = [a.t.i, b.t.i]; } }
    if (!pair) return null;
    if (rand() < 0.5) pair.reverse();
    pick(tiles.filter(t => t.land === 'meadow' && pair.every(p => dist(tiles[p], t) >= 3)), 4, 'ruin');
    return { tiles, starts: pair, land: best.length };
  }
  function sum(tiles, list) { let grow = 0, pay = 0; for (const i of list) { const l = LAND[tiles[i].land]; grow += l.grow; pay += tiles[i].extra === 'vein' ? TUNE.veinPay : tiles[i].extra === 'fish' ? TUNE.fishPay : l.pay; } return { grow, pay }; }

  /* ---------- a game ---------- */
  function newGame(seed, opt) {
    opt = opt || {}; const map = makeMap(seed), rand = rng(seed ^ 0x5bd1e995);
    const weather = WEATHER.find(w => w.id === opt.weather) || WEATHER[Math.floor(rand() * WEATHER.length)];
    const rival = RIVALS.find(w => w.id === opt.rival) || RIVALS[Math.floor(rand() * RIVALS.length)];
    const pool = PRIZES.slice(2), a = pool.splice(Math.floor(rand() * pool.length), 1)[0];
    const s = { seed, map, weather, rival, turn: 1, turns: weather.turns || TUNE.turns, step: weather.step || TUNE.step, owner: new Int8Array(map.tiles.length).fill(-1), townAt: {}, ruins: {},
      prizes: [PRIZES[0], PRIZES[1], a].map(p => ({ id: p.id, name: p.name, by: -1 })), sides: [0, 1].map(() => ({ supplies: 0, coins: TUNE.startCoins, towns: [], rung: 0, markets: 0, shops: 0, history: [] })), raid: null, log: [], over: false };
    s.lastRaid = 0; s.raids = rival.raids; s.my = null; s.myLast = -9; s.quarrel = 0; s.trade = null; s.trek = null; s.peaks = {}; s.fair = { turn: Math.round(s.turns * (0.32 + rand() * 0.36)), by: -1 };
    for (const k of [0, 1]) place(s, k, map.starts[k]);
    const guess = Math.round(s.turns * 0.45); let top = -1; s.bell = guess;
    for (let b = 6; b <= s.turns - 4; b++) { const c = clone(s); c.bell = b; playOut(c, guess); if (c.sides[1].coins > top) { top = c.sides[1].coins; s.bell = b; } }
    s.bell = Math.max(5, s.bell + rival.bias); s.log = [];
    return s;
  }
  const clone = s => Object.assign({}, s, { owner: s.owner.slice(), townAt: Object.assign({}, s.townAt), ruins: Object.assign({}, s.ruins), fair: Object.assign({}, s.fair), prizes: s.prizes.map(p => Object.assign({}, p)), sides: s.sides.map(p => Object.assign({}, p, { towns: p.towns.map(t => Object.assign({}, t)), history: p.history.slice() })), raid: s.raid && Object.assign({}, s.raid), my: s.my && Object.assign({}, s.my), trade: s.trade && Object.assign({}, s.trade), trek: s.trek && Object.assign({}, s.trek), peaks: Object.assign({}, s.peaks), log: [] });
  function place(s, k, i) {
    const p = s.sides[k], t = s.map.tiles[i], own = [i, ...t.near].filter(j => s.owner[j] < 0);
    for (const j of own) { s.owner[j] = k; if (s.map.tiles[j].extra === 'ruin' && !s.ruins[j]) { s.ruins[j] = 1; p.coins += TUNE.ruin; s.log.push({ t: 'ruin', k, i: j }); } }
    const town = { i, own, guard: false, market: false, shop: '', hurt: 0, born: s.turn }; p.towns.push(town); s.townAt[i] = k; prizes(s); return town;
  }
  function count(s, p, land) { let n = 0; for (const t of p.towns) for (const j of t.own) if (s.map.tiles[j].land === land) n++; return n; }
  function prizes(s) { for (const z of s.prizes) if (z.by < 0) for (const k of [0, 1]) if (z.by < 0 && PRIZES.find(p => p.id === z.id).test(s, s.sides[k])) { z.by = k; s.sides[k].coins += TUNE.prize; s.log.push({ t: 'prize', k, name: z.name }); } }
  const cost = (s, k) => TUNE.base + s.step * (s.sides[k].towns.length - 1);
  const siteOwn = (s, i) => [i, ...s.map.tiles[i].near].filter(j => s.owner[j] < 0);
  function yields(s, own, turn) {   // what a set of tiles gives on a turn
    let grow = 0, pay = 0; const w = s.weather.id;
    for (const j of own) { const t = s.map.tiles[j], l = LAND[t.land]; grow += w === 'dry' && t.land === 'meadow' && turn >= 7 && turn <= 12 ? 0 : l.grow; let c = t.extra === 'vein' ? TUNE.veinPay : t.extra === 'fish' ? TUNE.fishPay : l.pay; if (w === 'gold' && turn >= 18 && t.land === 'hills') c *= 2; pay += c; }
    return { grow, pay };
  }
  const landIn = (s, t, id) => t.own.filter(j => SHOPS[id].lands.includes(s.map.tiles[j].land)).length;
  function townYield(s, t, turn) { const y = yields(s, t.own, turn == null ? s.turn : turn), n = t.shop ? landIn(s, t, t.shop) : 0, pay = y.pay + TUNE.townPay + (t.shop && t.shop !== 'mill' ? n : 0); return { grow: y.grow + TUNE.townGrow + (t.shop === 'mill' ? n : 0), pay: pay + (t.market ? marketAdd(pay) : 0) }; }
  const marketAdd = pay => Math.max(2, Math.ceil(pay / 2));
  function income(s, k, turn) { let grow = 0, pay = 0; for (const t of s.sides[k].towns) if (!t.hurt) { const y = townYield(s, t, turn); grow += y.grow; pay += y.pay; } if (s.fair.by === k) pay = Math.round(pay * (1 + TUNE.fair)); return { grow, pay }; }
  function canSite(s, k, i) {
    const t = s.map.tiles[i]; if (t.land === 'water' || t.land === 'peak' || s.owner[i] >= 0) return false;
    if (t.near.some(j => s.townAt[j] != null)) return false;
    return s.sides[k].towns.some(o => dist(s.map.tiles[o.i], t) <= TUNE.reach);
  }
  const sites = (s, k) => s.map.tiles.filter(t => canSite(s, k, t.i)).map(t => t.i);
  function price(s, k) { const c = cost(s, k), p = s.sides[k], short = Math.max(0, c - p.supplies); return { cost: c, supplies: Math.min(c, p.supplies), coins: short * TUNE.hurry, ok: short * TUNE.hurry <= p.coins }; }
  function found(s, k, i) { const p = s.sides[k]; if (s.over || p.rung || !canSite(s, k, i)) return false; const c = price(s, k); if (!c.ok) return false; p.supplies -= c.supplies; p.coins -= c.coins; const t = place(s, k, i); s.log.push({ t: 'found', k, i }); return t; }
  function guard(s, k, n) { const p = s.sides[k], t = p.towns[n]; if (s.over || !t || t.guard) return false; if (p.rung) { if (p.coins < TUNE.guard) return false; p.coins -= TUNE.guard; } else { if (p.supplies < TUNE.guard) return false; p.supplies -= TUNE.guard; } t.guard = true; return true; }
  function ring(s, k) { const p = s.sides[k]; if (s.over || p.rung) return false; p.rung = s.turn; if (s.turn >= s.fair.turn && s.fair.by < 0) { s.fair.by = k; s.log.push({ t: 'fair', k }); } p.coins += Math.floor(p.supplies / 2); p.supplies = 0; s.log.push({ t: 'ring', k }); return true; }
  const marketCost = (s, k) => TUNE.marketBase + TUNE.marketStep * s.sides[k].markets;
  function market(s, k, n) { const p = s.sides[k], t = p.towns[n]; if (s.over || !p.rung || !t || t.market || p.coins < marketCost(s, k)) return false; p.coins -= marketCost(s, k); p.markets++; t.market = true; return true; }
  const safe = (s, k, n) => { const p = s.sides[k], a = s.map.tiles[p.towns[n].i]; return p.towns.some(t => t.guard && dist(s.map.tiles[t.i], a) <= 3); };
  /* paying: supplies before your bell, gold after it */
  const purse = (s, k) => s.sides[k].rung ? 'coins' : 'supplies';
  function pay(s, k, c) { const p = s.sides[k], u = purse(s, k); if (p[u] < c) return false; p[u] -= c; return true; }
  const shopCost = (s, k) => TUNE.shopBase + TUNE.shopStep * s.sides[k].shops;
  const canShop = (s, k, n, id) => { const p = s.sides[k], t = p.towns[n]; return !s.over && !!t && !t.shop && !!SHOPS[id] && landIn(s, t, id) > 0 && !(id === 'mill' && p.rung); };
  function shop(s, k, n, id) { if (!canShop(s, k, n, id) || !pay(s, k, shopCost(s, k))) return false; s.sides[k].shops++; s.sides[k].towns[n].shop = id; return true; }
  const reachOf = (s, i) => Math.min(...s.sides[0].towns.map(t => dist(s.map.tiles[t.i], s.map.tiles[i])));
  const raidCost = s => s.sides[0].rung ? TUNE.raidPay : TUNE.raidGrow;
  function whyNoRaid(s, i) { const t = s.sides[1].towns.find(o => o.i === i); if (!t || s.over) return 'no'; if (s.my) return 'Your raiders are already out.'; if (s.turn < 4) return 'Raids start on turn 4.'; if (s.turn - s.myLast < 3) return 'Your raiders are resting.'; if (t.hurt) return 'Already raided.'; if (reachOf(s, i) > 5) return 'Too far. Raiders travel 5 spaces.'; if (s.turn >= s.turns) return 'No time left.'; return ''; }
  function raid(s, i) { if (whyNoRaid(s, i) || !pay(s, 0, raidCost(s))) return false; s.my = { i, at: s.turn + 1 }; if (!s.raids) { s.raids = 5; s.lastRaid = s.turn; } else s.raids = Math.min(s.raids, 5); s.quarrel = s.turn + 6; s.log.push({ t: 'sent', i }); return true; }
  const tradeDist = (s, i) => dist(s.map.tiles[s.map.starts[0]], s.map.tiles[i]);
  const tradeRate = s => TUNE.tradeRate * (s.turn >= s.fair.turn ? 2 : 1), tradeTurns = d => Math.max(2, Math.ceil(d / 4));
  function whyNoTrade(s, i) { if (s.townAt[i] !== 1 || s.over) return 'no'; if (!s.rival.trades) return 'She won’t trade with anyone.'; if (s.trade) return 'Your caravan is already out.'; if (s.turn < s.quarrel) return `No trade until turn ${s.quarrel}, after your raid.`; if (s.turn + tradeTurns(tradeDist(s, i)) - 1 > s.turns) return 'It wouldn’t get back in time.'; return ''; }
  function trade(s, i) { if (whyNoTrade(s, i) || !pay(s, 0, TUNE.trade)) return false; const d = tradeDist(s, i), n = tradeTurns(d); s.trade = { i, t0: s.turn, at: s.turn + n - 1, gold: d * tradeRate(s) }; return true; }
  function whyNoTrek(s, i) { if (s.map.tiles[i].land !== 'peak' || s.over) return 'no'; if (s.peaks[i]) return 'Already explored.'; if (s.trek) return 'Your explorers are already out.'; if (reachOf(s, i) > 4) return 'Too far. Explorers travel 4 spaces.'; if (s.turn + TUNE.trekTurns - 1 > s.turns) return 'They wouldn’t get back in time.'; return ''; }
  function trek(s, i) { if (whyNoTrek(s, i) || !pay(s, 0, TUNE.trek)) return false; s.peaks[i] = 1; s.trek = { i, at: s.turn + TUNE.trekTurns - 1 }; return true; }
  function guess(s, n) {   // called just after your bell: how close was your sum?
    const real = income(s, 0).pay, off = Math.abs(n - real) / Math.max(1, real), gold = off <= .05 ? 40 : off <= .15 ? 20 : 0; s.sides[0].coins += gold; s.log.push({ t: 'guess', n, real, gold }); return true;
  }
  function endTurn(s) {
    if (s.over) return; rivalTurn(s);
    for (const k of [0, 1]) { const p = s.sides[k], y = income(s, k); if (p.rung) p.coins += y.pay; else p.supplies += y.grow; for (const t of p.towns) if (t.hurt) t.hurt--; p.history.push({ towns: p.towns.length, coins: p.coins, supplies: p.supplies }); }
    if (s.trade && s.turn >= s.trade.at) { s.sides[0].coins += s.trade.gold; s.log.push({ t: 'traded', i: s.trade.i, l: s.trade.gold }); s.trade = null; }
    if (s.trek && s.turn >= s.trek.at) { let r = rng(s.seed * 13 + s.trek.i * 977)() * 100, g = 0; for (const o of TREK) { if (r < o.odds) { g = o.gold; break; } r -= o.odds; } s.sides[0].coins += g; s.log.push({ t: 'trekked', i: s.trek.i, l: g }); s.trek = null; }
    if (s.my && s.turn >= s.my.at) { hit(s, 1, s.my.i); s.my = null; s.myLast = s.turn; }
    if (s.raid && s.turn >= s.raid.at) { hit(s, 0, s.raid.i); s.raid = null; s.lastRaid = s.turn; }
    if (s.turn >= s.turns) { s.over = true; return; }
    s.turn++;
    if (s.raids && !s.raid && s.turn >= 6 && s.turn - s.lastRaid >= s.raids && s.turns - s.turn >= 3) {
      const c = s.sides[0].towns.map((t, n) => ({ t, n })).filter(o => !safe(s, 0, o.n) && !o.t.hurt).map(o => ({ i: o.t.i, d: Math.min(...s.sides[1].towns.map(e => dist(s.map.tiles[e.i], s.map.tiles[o.t.i]))) })).sort((a, b) => a.d - b.d || a.i - b.i);
      if (c.length && c[0].d <= 5) { s.raid = { i: c[0].i, at: s.turn + 1 }; s.log.push({ t: 'warn', i: c[0].i }); }
    }
  }
  function hit(s, k, i) {   // raiders reach town i of side k
    const p = s.sides[k], n = p.towns.findIndex(t => t.i === i); if (n < 0) return; if (safe(s, k, n)) { s.log.push({ t: 'held', k, i }); return; }
    // loot is two turns of what the town makes: supplies before its owner's bell, gold after
    const y = townYield(s, p.towns[n]), u = purse(s, k), o = s.sides[1 - k], l = Math.min(p[u], (p.rung ? y.pay : y.grow) * 2); p.towns[n].hurt = 3; p[u] -= l; o[purse(s, 1 - k)] += l; s.log.push({ t: 'raided', k, i, l, u });
  }

  /* ---------- a computer player, used by the rival, the test and the end report ---------- */
  function siteScore(s, k, i, left, style) {
    const y = yields(s, siteOwn(s, i), s.turn); let ruin = 0; for (const j of siteOwn(s, i)) if (s.map.tiles[j].extra === 'ruin') ruin = TUNE.ruin;
    if (style === 'random') return ((i * 7919 + s.turn * 31 + s.seed) % 997) / 997;
    return y.grow * Math.max(0, left) * 0.12 + y.pay * 1.0 + ruin * 0.15 + (s.townAt[i] == null ? 0 : -99);
  }
  function autoGrow(s, k, bell, style) {
    const p = s.sides[k];
    const dg = k ? s.rival.defends && s.my : s.raid; if (dg && p.supplies >= (k ? TUNE.spare : TUNE.guard)) { const n = p.towns.findIndex(t => t.i === dg.i); if (n >= 0 && !safe(s, k, n)) guard(s, k, n); }
    for (let c = 0; c < 6; c++) {
      const pr = price(s, k), spend = s.turn < bell * 0.6 ? p.coins : 0; if (pr.coins > spend) break;
      let b = -1, bs = -1e9; for (const i of sites(s, k)) { const v = siteScore(s, k, i, bell - s.turn, style); if (v > bs) { bs = v; b = i; } }
      const left = bell - s.turn, sc = shopCost(s, k); if (left > 3 && p.supplies >= sc) { let m = -1, mv = 0; p.towns.forEach((t, n) => { if (canShop(s, k, n, 'mill')) { const v = landIn(s, t, 'mill'); if (v > mv) { mv = v; m = n; } } }); const tg = b < 0 ? 0 : yields(s, siteOwn(s, b), s.turn).grow + 1; if (m >= 0 && mv * (left - 1) > sc * 1.25 && mv / sc > tg / pr.cost * 1.05) { shop(s, k, m, 'mill'); continue; } }
      if (b < 0) break; found(s, k, b);
    }
  }
  function autoPay(s, k) {
    const p = s.sides[k], left = s.turns - s.turn + 1;
    const dg = k ? s.rival.defends === 1 && s.my : s.raid; if (dg && p.coins >= (k ? TUNE.spare : TUNE.guard)) { const n = p.towns.findIndex(t => t.i === dg.i); if (n >= 0 && !safe(s, k, n) && townYield(s, p.towns[n]).pay * 3 + 6 > TUNE.guard) guard(s, k, n); }
    for (;;) {
      let f = null, best = 1; const mc = marketCost(s, k), sc = shopCost(s, k);
      p.towns.forEach((t, n) => { const y = townYield(s, t).pay; if (!t.market) { const v = marketAdd(y) * left / mc; if (v > best) { best = v; f = [n, '', mc]; } } if (!t.shop) for (const id of ['harbor', 'mine']) if (canShop(s, k, n, id)) { const v = landIn(s, t, id) * (t.market ? 1.5 : 1) * left / sc; if (v > best) { best = v; f = [n, id, sc]; } } });
      if (!f || p.coins < f[2]) break; f[1] ? shop(s, k, f[0], f[1]) : market(s, k, f[0]);
    }
  }
  function auto(s, k, bell, style) { const p = s.sides[k]; if (!p.rung && s.turn >= bell) ring(s, k); if (p.rung) autoPay(s, k); else autoGrow(s, k, bell, style); }
  function rivalBell(s) { return s.bell; }
  function rivalTurn(s) { auto(s, 1, rivalBell(s)); }
  function playOut(s, bell, style) { while (!s.over) { auto(s, 0, bell, style); endTurn(s); } return s; }
  // your own kingdom, had you rung the bell on each turn from here
  function whatIf(s) { const out = []; for (let b = s.turn; b <= s.turns; b++) out.push({ bell: b, coins: playOut(clone(s), b).sides[0].coins }); return out; }
  const api = { SHOPS, TREK, landIn, shopCost, canShop, shop, purse, raidCost, whyNoRaid, raid, tradeDist, tradeRate, tradeTurns, whyNoTrade, trade, whyNoTrek, trek, guess, reachOf, R, DIRS, LAND, TUNE, WEATHER, RIVALS, PRIZES, rng, dist, noise2, makeMap, newGame, clone, count, cost, price, siteOwn, yields, townYield, marketAdd, income, canSite, sites, found, guard, ring, marketCost, market, safe, endTurn, auto, playOut, whatIf, rivalBell };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(typeof self !== 'undefined' ? self : this);
