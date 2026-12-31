// progress.js — starting a hive, the clock, levels, goals, perks, facts, the campaign, swarming, and saving the state.
'use strict';
function newState(cfg) {
  DAY = cfg.mode === 'challenge' ? 150 : 240;
  S = { v: 1, seed: cfg.seed >>> 0 || 1, cfg: { species: 'italian', site: 'oak', diff: 'normal', mode: 'sandbox', ...cfg }, t: 0, day: -1, nid: 1, cells: [], bees: [], patches: [], marks: [], finds: [], slots: [], seenL: 380, seenR: 380, wis: 0, resin: 0, water: 2, wax: 6, water0: 0,
    stats: {}, today: {}, seas: {}, year: {}, kinds: {}, jars: {}, tier: 0, picks: 0, perks: {}, up: {}, works: {}, door: 'mid', pri: [2, 2, 2, 2, 2, 2], fetch: [2, 2, 2, 2], auto: { comb: true }, open: ['brood', 'honey', 'pollen'], traits: [cfg.trait || 'fertile'], heir: cfg.heir || [], dyn: cfg.dyn || 0,
    wx: { k: 'clear', u: DAY * 0.9, wind: 0.2 }, temp: 14, coreT: 30, warmR: 110, heart: { x: HC.x, y: HC.y - 60 }, moist: 0.6, mood: 70, mite: 0, queue: [], roles: [0, 0, 0, 0, 0, 0], need: { n: 1, p: 1, w: 0, r: 0 }, layQ: 0, coming: [], threat: null, foes: [], reports: [], beat: {}, log: [], facts: {}, mile: {}, daily: null, season: null, hist: [], years: [], x: {}, dirtyV: 1, modV: 1, ch: 0, name: cfg.name || 'Humble Hum', bank: cfg.bank || {} };
  S.t = (cfg.day || 0) * DAY; S.temp = TBASE[(cfg.day || 0) % 24]; S.wx.u = S.t + DAY * 0.9; DOOR = doorGeo(); S.cells = makeCells(); makeMeadow();
  const st = (cfg.start === 'swarm' || !cfg.start) ? 26 : 26, n = cfg.bees || st; addBee('q', 1).name = cfg.qn || pick(QNAMES);
  for (let i = 0; i < n; i++) addBee('w', (i / n) * (cfg.mode === 'challenge' ? 6 : 3.6), S.heart.x + (R() - 0.5) * 130, S.heart.y - 60 + (R() - 0.5) * 130);
  // some comb to begin with: a small tongue hanging from the ceiling
  const want = cfg.cells ?? 22; { const L = S.cells.filter(c => 1).sort((a, b) => (dist(a.x * 1.0, a.y, HC.x, HC.y - 240 * siteOf().h)) - dist(b.x * 1.0, b.y, HC.x, HC.y - 240 * siteOf().h)); let k = 0; for (let g = 0; g < 40 && k < want; g++) for (const c of L) { if (k >= want) break; if (c.b < 1 && canBuild(c)) { c.b = 1; k++; if (want < 40 || k % 9 === 0) break; } } }
  const B = S.cells.filter(c => c.b >= 1), my = B.reduce((a, c) => a + c.y, 0) / B.length; S.heart = { x: HC.x, y: my + (want > 40 ? 6 : 26) };
  B.sort((a, b) => dist(a.x, a.y, S.heart.x, S.heart.y) - dist(b.x, b.y, S.heart.x, S.heart.y)); B.forEach((c, i) => { const u = i / B.length; c.z = u < (want > 40 ? 0.42 : 0.4) ? ZI.brood : u < 0.54 ? ZI.pollen : ZI.honey; });
  let h = cfg.honey ?? 34; for (const c of B.slice().reverse()) { if (h <= 0) break; if (c.z !== ZI.honey) continue; const v = Math.min(CELLCAP, h); c.c = 'h'; c.v = v; c.w = 0.18; c.f = -1; c.mix = {}; c.cap = v >= CELLCAP ? 1 : 0; h -= v; } if (h > 0) S.wax += h * 0.6;
  const P = B.filter(c => c.z === ZI.pollen); let p0 = cfg.mode === 'challenge' ? 20 : 5; for (const c of P) { if (p0 <= 0) break; c.c = 'b'; c.v = Math.min(CELLCAP, p0); c.f = FI.dandelion; p0 -= c.v; }
  if (cfg.mode === 'challenge') { for (const c of B) if (c.z === ZI.brood && !c.c && hash(c.i, 4, 1) < 0.62) { c.c = ['e', 'l', 'p', 'p'][Math.floor(hash(c.i, 5, 1) * 4)]; c.p = hash(c.i, 6, 1) * 0.9; } S.tier = 9; S.open = ZONES.map(z => z.k).filter(k => !['glow', 'cellar', 'court'].includes(k)); S.resin = 14; S.seenL = S.seenR = 2600; for (const q of S.patches) if (q.d < 2600) q.known = 1; for (const u of cfg.up || []) S.up[u] = 1; S.dry = cfg.dry ? 1 : 0; for (const s of cfg.script || []) S.coming.push({ k: s[0], at: S.t + s[1] * DAY, lv: s[2] }); }
  if (S.heir.includes('wax')) S.wax += 20; if (S.heir.includes('jar')) S.wax += 0; if (S.heir.includes('map')) { S.patches.sort((a, b) => a.d - b.d).slice(0, 6).forEach(p => { p.known = 1; S.stats.known = (S.stats.known || 0) + 1; }); S.seenL = Math.max(S.seenL, 700); S.seenR = Math.max(S.seenR, 700); }
  if (S.heir.includes('jar')) { const c = S.cells.filter(c => c.b >= 1 && !c.c && c.z !== ZI.brood); let h2 = 25; for (const q of c) { if (h2 <= 0) break; q.c = 'h'; q.v = Math.min(6, h2); q.w = 0.18; q.f = -1; q.cap = 1; h2 -= q.v; } S.wax += Math.max(0, h2) * 0.7; }
  if (cfg.mode !== 'challenge') { const near = S.patches.filter(p => blooming(p)).sort((a, b) => a.d - b.d); for (const p of near.slice(0, 2)) if (p.d < 1100) { p.known = 1; S.stats.known = (S.stats.known || 0) + 1; if (p.x > 0) S.seenR = Math.max(S.seenR, p.x + 60); else S.seenL = Math.max(S.seenL, -p.x + 60); } for (const p of S.patches) if (p.d < 1100 && (p.x > 0 ? p.x < S.seenR : -p.x < S.seenL)) p.known = 1; }
  S.pop = S.bees.length - 1; tally(); assignRoles(); newDay(); S.log = []; return S;
}
const SAVE_SKIP = new Set(['_x', '_y', '_a', '_m', '_mt', '_eat', '_eatT', 'T', 'zc']);
function serialize() { return JSON.stringify(S, (k, v) => SAVE_SKIP.has(k) ? undefined : typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 1000) / 1000 : v); }
function restore(str) { const o = typeof str === 'string' ? JSON.parse(str) : str; if (!o || !o.cells || !o.bees) throw new Error('Not a hive save'); S = o; DAY = S.cfg.mode === 'challenge' ? 150 : 240; DOOR = doorGeo(); clearTrunk(); S.dirtyV = (S.dirtyV || 1) + 1; S.modV = (S.modV || 0) + 1; for (const c of S.cells) { c.res = 0; } S.reports ||= []; S.years ||= []; S.x ||= {}; S.heir ||= []; tally(); needs(); assignRoles(); return S; }

// ---------- the clock ----------
let slowT = 0;
function step(dt) {
  if (S.over) return; S.t += dt; weatherTick(dt); beeTick(dt); broodTick(dt); threatTick(dt); meadowTick(dt);
  slowT += dt; if (slowT >= 1) { const d = slowT; slowT = 0; slow(d); }
}
function slow(dt) {
  if (S.t > (S.findT || 0) && Math.floor(S.t) !== Math.floor(S.t - dt)) spotFind(); tally(); needs(); warmth(); assignRoles(); noQueen(dt);
  for (const p of S.patches) p.out = 0; for (const b of S.bees) if (b.fl && b.pt) { const p = S.patches.find(q => q.id === b.pt); if (p) p.out++; }
  const g = dt / DAY, w = season() === 3, eat = 0.27 * mod('eat') * (w && S.up.fat ? 0.75 : 1);
  const adults = S.bees.length, want = (adults * eat * (w ? 0.9 : 1) + S.T.larva * 0.16 + S.heatCost) * g, got = useHoney(want);
  if (got < want * 0.6) { for (const b of S.bees) if (b.k !== 'q' || R() < 0.3) b.hp -= g * (b.k === 'q' ? 14 : 36) * (0.2 + hash(b.id, 5, 9) * 1.5); // some bees hold out much longer than others
    S.mood = Math.max(0, S.mood - g * 50); if (!(S.hungT > S.t)) { S.hungT = S.t + DAY * 0.6; say('The hive is starving! No honey left', 'bad', { open: 'stores' }); } }
  S.water = Math.min(S.water, S.waterCap); S.resin = Math.min(S.resin, S.resinCap);
  if (S.waterUse) { S.water = Math.max(0, S.water - g * 9); S.waterUse = 0; }
  if (S.coreT < 13) for (const b of S.bees) if (!b.out) b.hp -= g * (13 - S.coreT) * 3.2;
  // nectar dries, faster where keepers are fanning
  const fan = S.bees.reduce((n, b) => n + (b.fan && !b.wp.length ? 1 : 0), 0); for (const c of S.cells) if (c.c === 'n') ripenCell(c, dt, ((c.fan || 0) > S.t ? 1 : 0) + Math.min(0.35, fan / Math.max(6, S.T.unripe) * 0.5));
  S.layQ += layRate() * g; if (S.layQ > 4) S.layQ = 4;
  const q = queen(); if (q && q.hp < 80) q.hp = Math.min(80, q.hp + g * 20);
  // spirits: food, room, weather, rest
  const per = S.T.stock / Math.max(1, S.pop), goal = 40 + Math.min(25, per * 22) + (S.T.dirty < 6 ? 8 : -6) + (S.mite > 30 ? -15 : 0) + (S.threat ? -8 : 0) + (zoneN('rest') ? 6 : 0) + (S.works.varnish ? 4 : 0) + (S.wx.k === 'clear' ? 5 : 0); S.mood = clamp(S.mood + (goal - S.mood) * g * 1.2, 0, 100);
  if (zoneN('cellar')) S.cellar = (S.cellar || 0) + g * S.cells.reduce((n, c) => n + (c.z === ZI.cellar && c.c === 'h' && c.v > 5 ? 0.35 : 0), 0);
  const d = Math.floor(dayF()); if (d !== S.day) newDay();
  if (((S.at = (S.at || 0) + dt) > 9)) { S.at = 0; if (season() !== 3 || S.T.plan) autoPlan(); checkGoals(); checkFacts(); }
  if (S.pop <= 0) S.over = 'empty'; if (S.over) { sfx('sad'); if (hook.change) hook.change('over'); }
  if (S.cfg.mode === 'challenge' && S.t >= (S.cfg.day + S.cfg.days) * DAY && !S.done) { S.done = 1; if (hook.change) hook.change('challenge'); }
}
function newDay() {
  const d = Math.floor(dayF()), first = S.day < 0, oldS = first ? -1 : Math.floor((S.day % YDAYS) / SDAYS), y = d % YDAYS; S.day = d; S.today = {}; tally();
  if (S.cellar >= 1) { const w = gainWis(Math.floor(S.cellar)); S.cellar = 0; say(`The golden cellar earns ${w} wisdom`, 'good'); }
  S.hist.push([d, S.pop, Math.round(S.T.stock), S.T.brood, Math.round(S.T.pollen)]); if (S.hist.length > 120) S.hist.shift();
  for (const p of S.patches) if (!p.always) { const F = FLOWERS[p.f]; if (y === F.to % YDAYS && !first) patchYear(p); if (blooming(p) && y >= 5 && y < 16 && !p.spider && !S.cfg.peace && S.tier > 1 && R() < 0.014) p.spider = 1; }
  if (y === 17 && !first) { let n = 0; for (const b of S.bees) if (b.k === 'd') { killBee(b, 'left'); n++; } if (n) say(`Workers push ${n} drone${n > 1 ? 's' : ''} out for winter`, 'info'); }
  const s = season(); if (s !== oldS) {
    if (!first) { if (s === 0) { inc('winters'); if (S.threat && S.threat.k === 'winter') endThreat(); S.years.push({ n: yearN() - 1, st: S.year, pop: S.pop, hon: Math.round(S.T.stock), seen: 0 }); S.year = {}; if (hook.change) hook.change('year'); } say(`${SEASONS[s]} begins`, 'info', { season: s }); if (s === 0 && S.grew && S.grew.length) { say(`Thanks to your visits, ${S.grew.length} patches grew`, 'good', { open: 'map' }); S.grew = []; } }
    S.seas = {}; if (S.cfg.mode !== 'challenge') S.season = SEASONAL[s].map(g => ({ k: g[0], n: g[1], t: g[2], done: 0 })); }
  if (S.cfg.mode !== 'challenge') { const pool = DAILY.filter(g => g[3].includes(s) && (g[0] !== 'read' || S.patches.some(p => !p.known))), g = pool.length ? pool[Math.floor(hash(d, 3, S.seed) * pool.length)] : null; const lv = S.tier < 3 ? 0 : S.tier < 6 ? 1 : 2; S.daily = g ? { k: g[0], n: g[1][lv], t: g[2].replace('{n}', g[1][lv]), done: 0 } : null; planThreats();
    if (d > 2 && !S.ev && R() < 0.3 && S.tier >= 1) { const E = EVENTS.filter(e => e.s.includes(s) && S.lastEv !== e.k && !(e.k === 'drum' && !S.bees.some(b => b.k === 'd')) && !(e.k === 'penguin' && S.T.stock < 30)); if (E.length) { const e = pick(E); S.ev = e.k; S.lastEv = e.k; S.evT = S.t + DAY; if (hook.change) hook.change('event'); } } else if (S.ev && S.t > S.evT) S.ev = null; }
}
function answerEvent(i) { const e = EVENTS.find(e => e.k === S.ev); S.ev = null; if (!e) return; e.o[i][2](S); inc('event'); tally(); }

// ---------- counting ----------
function metric(k, src) {
  const T = S.T; if (src) { const key = k.replace('+', ''); return src[key] || 0; }
  if (k === 'pop') return S.pop; if (k === 'cells') return T.built; if (k === 'honey') return S.stats.honeyMade || 0; if (k === 'known') return S.patches.reduce((n, p) => n + (p.known ? 1 : 0), 0); if (k === 'kinds') return Object.keys(S.kinds).filter(k => k !== 'wild').length;
  if (k === 'winters') return S.stats.winters || 0; if (k === 'jars') return Object.values(S.jars).reduce((a, b) => a + b, 0); if (k === 'stock') return T.stock; if (k === 'tier') return S.tier; if (k === 'finds') return S.finds.filter(f => f.got).length; if (k === 'dynasty') return S.dyn; if (k === 'princess') return S.stats.princess || 0;
  if (k.startsWith('zoneb:')) return zoneN(k.slice(6)); if (k.startsWith('zone:')) { const z = ZI[k.slice(5)]; return S.cells.reduce((n, c) => n + (c.z === z ? 1 : 0), 0); } if (k.startsWith('role:')) return S.roles[JI[k.slice(5)]]; if (k.startsWith('beat:')) return (S.beat[k.slice(5)] || 0) - ((S.x.chBeat || {})[k.slice(5)] || 0);
  return S.stats[k] || 0;
}
function checkGoals() {
  if (S.cfg.mode === 'challenge') return;
  const nx = TIERS[S.tier + 1]; if (nx && nx.need.every(([k, n]) => metric(k) >= n)) { S.tier++; S.picks++; const w = gainWis(8 + S.tier * 4); for (const Z of ZONES) if (Z.tier === S.tier) S.open.push(Z.k); touchMods(); S.x.newTier = S.tier; say(`Your hive is now a ${nx.n}! +${w} wisdom`, 'good', { open: 'records' }); sfx('win'); if (hook.change) hook.change('tier'); }
  const G = S.daily; if (G && !G.done && metric(G.k, S.today) >= G.n) { G.done = 1; const w = gainWis(4 + S.tier); say(`Today's goal done. +${w} wisdom`, 'good'); sfx('good'); }
  for (const g of S.season || []) if (!g.done && (g.k === 'days' ? yday() >= 23 : metric(g.k, S.seas) >= g.n)) { g.done = 1; const w = gainWis(8 + S.tier); say(`Season goal done: ${g.t.toLowerCase()}. +${w} wisdom`, 'good'); sfx('good'); }
  for (const [k, n, t, w] of MILESTONES) { const id = k + n; if (!S.mile[id] && metric(k) >= n) { S.mile[id] = 1; const g = gainWis(w); say(`Milestone: ${t}. +${g} wisdom`, 'good', { open: 'records' }); } }
  if (S.cfg.mode === 'campaign') chapterTick();
}
function factMet(c) {
  const [k, v] = c.split(':'), n = +v; if (k === 'start') return true; if (k === 'beat') return S.beat[v] > 0; if (k === 'find') return S.finds.some(f => f.got && FINDS[f.i][0] === v); if (k === 'season') return v === '2b' ? yday() >= 16 && yday() < 18 : season() === n; if (k === 'princess') return (S.stats.princess || 0) >= 1;
  return metric({ cells: 'cells', born: 'born', dance: 'dances', honey: 'honey', pollen: 'pollenIn', trips: 'trips', water: 'waterIn', resin: 'resinIn', tier: 'tier', pop: 'pop', known: 'known', winters: 'winters', bloom: 'bloomed', kinds: 'kinds', dynasty: 'dynasty' }[k] || k) >= n;
}
function checkFacts() { let nw = 0; FACTS.forEach((f, i) => { if (!S.facts[i] && factMet(f[4])) { S.facts[i] = 1; nw++; S.x.newFacts = (S.x.newFacts || 0) + 1; if (S.t > 5) { gainWis(2); if (nw === 1) say(`New bee fact: ${f[0]}`, 'fact', { open: 'learn', fact: i }); } } }); }
function takePerk(k) { if (S.picks <= 0) return; S.perks[k] = (S.perks[k] || 0) + 1; S.picks--; S.offer = null; touchMods(); }
function perkOffer() { if (S.offer) return S.offer; const pool = PERKS.map(p => p[0]), o = []; while (o.length < 3) { const k = pick(pool); if (!o.includes(k)) o.push(k); } return (S.offer = o); }
function buyUp(k) { const U = UPGRADES.find(u => u.k === k); if (S.up[k]) return ''; if (S.wis < U.c) return `Needs ${U.c} wisdom`; const row = UPGRADES.filter(u => u.b === U.b), i = row.indexOf(U); if (i && !S.up[row[i - 1].k]) return `Learn ${row[i - 1].n} first`; S.wis -= U.c; S.up[k] = 1; touchMods(); sfx('win'); return ''; }
function buildWork(k) { const W = WORKS.find(w => w.k === k); if (S.works[k]) return ''; if (S.tier < W.tier) return `Opens at ${TIERS[W.tier].n}`; if (S.resin < W.resin) return `Needs ${W.resin} resin`; if (S.wax < W.wax) { const need = W.wax - S.wax; if (S.T.stock < need * 0.4 + 3) return `Needs ${W.wax} wax`; useHoney(need * 0.35); S.wax += need; } S.resin -= W.resin; S.wax -= W.wax; S.works[k] = 1; touchMods(); tally();
  if (k === 'garden') { const x = 395, p = addPatch(FI.clover, x, 12); p.always = 1; p.known = 1; p.garden = 1; S.stats.known = (S.stats.known || 0) + 1; } say(`${W.n} is up`, 'good'); sfx('win'); return ''; }
function setDoor(d) { if (S.door === d) return ''; if (d !== 'wide' && S.resin < 2) return 'Needs 2 resin'; if (d !== 'wide') S.resin -= 2; S.door = d; return ''; }
function feast() { if (S.feastT > S.t) return 'The queen is still full'; if (S.T.stock < 70) return 'Needs 70 honey in store'; useHoney(50); S.feastT = S.t + DAY * 2; S.layQ += 3; S.mood = Math.min(100, S.mood + 25); inc('feasts'); say('A feast! Everyone dances', 'good'); sfx('win'); return ''; }
function hiveScore() { return Math.round((S.pop * 4 + S.T.built * 1.5 + (S.stats.honeyMade || 0) * 0.6 + metric('kinds') * 30 + metric('jars') * 25 + Object.keys(S.mile).length * 20 + S.tier * 60 + S.dyn * 400) * (0.7 + S.mood / 330)); }

// ---------- reading a dance ----------
const sunBearing = () => { const t = clamp(tod(), 0, 0.66) / 0.66; return 90 + t * 180; }; // on the map: east (right) at dawn, south (down) at noon, west (left) at dusk
function danceQuiz(p) { const sun = Math.round(sunBearing()), opts = [{ br: p.br, d: p.d, ok: 1 }]; let g = 0; while (opts.length < 4 && g++ < 200) { const br = Math.round((R() - 0.5) * 340), d = 500 + R() * 3600; if (opts.every(o => Math.abs(((o.br - br + 540) % 360) - 180) > 42)) opts.push({ br, d }); } opts.sort(() => R() - 0.5); return { p: p.id, f: p.f, sun, ang: p.br - sun, d: p.d, opts }; }
function danceResult(pid, ok) { const p = S.patches.find(q => q.id === pid); S.scoutDance = null; if (!p) return 0; if (ok) { inc('read'); p.read = S.t + DAY * 2.5; p.dance = 2.4; return gainWis(5 + Math.floor(p.d / 900)); } return 0; }
function takeFind(i) { const F = S.finds.find(f => f.i === i); if (!F || F.got) return 0; F.got = 1; inc('finds'); return gainWis(6); }

// ---------- campaign ----------
function chapterTick() {
  const C = CHAPTERS[S.ch]; if (!C || !S.x.chOn) return; if (C.goals.every(([k, n]) => metric(k) >= n) && !S.x.chDone) { S.x.chDone = 1; gainWis(15); if (hook.change) hook.change('chapter'); } }
function beginChapter() { const C = CHAPTERS[S.ch]; S.x.chOn = 1; S.x.chDone = 0; S.x.chBeat = { ...S.beat }; if (C && C.spawn) S.coming = S.coming.filter(c => c.k === 'winter').concat({ k: C.spawn, at: S.t + DAY * 0.7, lv: C.spawn === 'bear' ? 2 : 1 }); }
function nextChapter() { S.ch++; S.x.chOn = 0; S.x.chDone = 0; if (S.ch >= CHAPTERS.length) { S.x.won = 1; S.cfg.mode = 'sandbox'; } }

// ---------- swarming: the hive has a daughter ----------
function canSwarm() { if (!S.princess) return 'Raise a princess first'; if (S.pop < 80) return 'Needs 80 bees'; if (season() > 1) return 'Swarms leave in spring or summer'; if (S.T.stock < 40) return 'Needs 40 honey for the journey'; if (S.threat && THREATS[S.threat.k].combat) return 'Not during a fight'; return ''; }
function swarmTo(site, heirloom) {
  const o = S, half = Math.round(clamp(S.pop * 0.45, 36, 70)), bank = { ...o.bank, hives: (o.bank.hives || []).concat({ name: o.name, site: o.cfg.site, queen: queen() ? queen().name : '', tr: o.princess.tr, pop: o.pop - half, day: Math.floor(dayF()), score: hiveScore() }) };
  const nd = Math.floor(yday()), cfg = { ...o.cfg, site, seed: (o.seed * 31 + 17 + o.dyn) >>> 0, day: Math.min(nd, 8), bees: half, honey: 34, cells: 24, dyn: o.dyn + 1, heir: o.heir.concat(heirloom), qn: queen() ? queen().name : undefined, bank, name: o.name };
  const keep = { up: o.up, perks: o.perks, wis: o.wis, kinds: o.kinds, jars: o.jars, facts: o.facts, mile: o.mile, stats: o.stats, beat: o.beat, ch: o.ch, traits: o.traits, years: o.years, x: o.x, picks: o.picks };
  newState(cfg); Object.assign(S, keep); S.x = { ...keep.x }; S.princess = null; S.stats.dynasty = S.dyn; S.tier = 1; S.open = ZONES.filter(z => z.tier <= 1).map(z => z.k); touchMods(); tally(); gainWis(30); checkGoals(); say('The swarm settles into its new home', 'good'); return S;
}
