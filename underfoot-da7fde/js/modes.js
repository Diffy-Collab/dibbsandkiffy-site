// modes.js — new games, campaign, challenges, sandbox, saving
'use strict';
const SAVE_KEY = 'underfoot-save-v1', BEST_KEY = 'underfoot-best-v1';

function startGame(cfg, opts = {}) {
  newState(cfg); S.demo = !!opts.demo; if (typeof Music !== 'undefined') Music.hold = null;
  if (S.mode !== 'challenge') S.cfg.cave = 2; // the newer, smaller caverns
  newWorld(cfg.seed);
  const rst = typeof rareStart === 'function' && !opts.demo ? rareStart(cfg) : null; let hx = rst !== null ? rst : findSpawn(cfg.spawnNear || 0, cfg.spawnBiome);
  W.home = { x: hx, y: surf(hx) }; S.home = W.home; W.gHome = { x: hx }; W.treeC = new Map(); W.treeY = new Map(); W.bushC = new Map(); // in-between trees keep clear of the new nest
  if (typeof rareNew === 'function' && !opts.demo) rareNew();
  foodAdjInit();
  if (cfg.start === 'founding') {
    const q = makeAnt('queen', hx, surf(hx) - 1); q.hunger = 90;
    if (cfg.mode === 'sandbox' && !opts.demo) S.site = 'pick';
    S.colony.reserve = 100;
  } else starterNest(hx, cfg.workers || 8, cfg.food || 1);
  reveal(hx, surf(hx) + 4, 12);
  cam.x = hx + 0.5; cam.y = surf(hx) + (cfg.start === 'founding' ? -2 : 4); cam.z = 22;
  unlock('start'); unlock('old', 1);
  S.newFacts = 0;
  if (cfg.mode === 'campaign') { S.chapter = 0; }
  if (cfg.mode === 'challenge') { const ch = CHALLENGES.find(c => c.id === cfg.challenge); ch.setup && ch.setup(); S.chal = ch; }
  colonyTick(); computeRoomLabels();
  if (!opts.demo && !opts.quiet) updateHud(true);
}
function starterNest(hx, nW, foodMul) {
  const s = surf(hx);
  for (let y = s; y < s + 7; y++) setT(hx, y, T.AIR);
  const room = (x0, y0, w, h, type) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { if (DIGT[getT(x, y)] || getT(x, y) === T.ROCK || getT(x, y) === T.WATER) setT(x, y, T.AIR); if (type) S.rooms.set(K(x, y), type); } };
  room(hx - 5, s + 6, 11, 1, null);            // corridor
  room(hx - 9, s + 5, 4, 2, 'store');
  room(hx + 5, s + 5, 4, 2, 'nursery');
  room(hx - 2, s + 7, 5, 2, 'queen');
  room(hx, s + 9, 1, 2, null);
  const q = makeAnt('queen', hx, s + 8);
  for (let i = 0; i < nW; i++) { const a = makeAnt('worker', hx - 4 + (i % 8), s + 6); a.age = R() * 6; a.job = ['forage', 'dig', 'nurse', 'haul'][i % 4]; }
  makeAnt('soldier', hx + 1, s + 6);
  for (let i = 0; i < Math.round(10 * foodMul); i++) itemAdd(K(hx - 9 + (i % 4), s + 6), 's');
  for (let i = 0; i < Math.round(5 * foodMul); i++) itemAdd(K(hx - 9 + (i % 4), s + 5), 'p');
  for (let i = 0; i < 3; i++) S.brood.push({ id: nextId++, stage: i ? 'egg' : 'larva', x: hx + 5 + i, y: s + 6, t: 0, hunger: 80, fed: 0, carried: null });
  reveal(hx, s + 6, 10);
  S.mounds[hx] = 24;
  S.stats.maxDepth = 10;
}

// ---------- campaign ----------
const CHAPTERS = [
  { t: 'The founding queen', guide: [
      'Hi! I\'m Pip, a scout. Well... I will be, once I hatch. Right now it\'s just our queen, fresh from her mating flight.',
      'She needs a safe chamber underground. Pick the Dig tool and mark a tunnel going straight down from where she stands, about 8 ants deep.',
      'She\'ll dig it herself, then seal herself in and live off her own body fat while she raises her first tiny workers.'],
    goals: [
      { t: 'Dig a tunnel 8 ants long', f: b => S.stats.dug - b.dug >= 8 },
      { t: 'The queen lays eggs', f: b => S.stats.eggs >= 3 },
      { t: 'Raise your first worker', f: b => S.stats.born >= 1 },
      { t: 'Have 3 workers', f: () => workers().length >= 3 }] },
  { t: 'First foragers', guide: [
      'We\'re hatched! We\'re small, but we\'re hungry and so is the queen.',
      'Foragers head out to scout. When one finds food, she lays a scent trail home and others follow it. Watch the glowing green trails.',
      'Tip: open the Colony panel to choose how many ants forage, dig, nurse and haul.',
      'Missed a message? The Log button at the bottom keeps every one.'],
    goals: [
      { t: 'Discover 2 food sources', f: b => S.stats.found - b.found >= 2 },
      { t: 'Store 10 food', f: b => S.stats.stored - b.stored >= 10 },
      { t: 'Have 8 workers', f: () => workers().length >= 8 },
      { t: 'Open the Log', f: () => !!(S.ui && S.ui.logSeen) }] },
  { t: 'Home sweet home', guide: [
      'A real colony needs rooms. Pick Rooms, choose a type, and paint it in the soil. Diggers will clear it out for you.',
      'Royal chamber for the queen, a Nursery so brood grows faster, a Larder for food and a Midden for trash and the dead.',
      'Keep the midden away from the nursery. A dirty nest makes ants sick.'],
    goals: [
      { t: 'Royal chamber: 4 spaces', f: () => S.roomCount.queen >= 4 },
      { t: 'Nursery: 4 spaces', f: () => S.roomCount.nursery >= 4 },
      { t: 'Larder: 6 spaces', f: () => S.roomCount.store >= 6 },
      { t: 'Midden: 3 spaces', f: () => S.roomCount.midden >= 3 },
      { t: 'Have 15 workers', f: () => workers().length >= 15 }] },
  { t: 'Aphid ranchers', setup() { const x = S.home.x + 18, s = surf(x); mkFood('aphids', x, s - 1, { name: 'Aphids on a thistle', n: 8, found: true }); mkCreature('ladybug', x + 6, s - 6); },
    guide: [
      'I found aphids on a thistle! Stroke them with your antennae and they give sweet honeydew.',
      'Ladybugs eat aphids, though. Raise soldiers (Colony panel, soldier share) and they\'ll chase ladybugs away.'],
    goals: [
      { t: 'Collect 15 honeydew', f: b => S.stats.honey - b.honey >= 15 },
      { t: 'Have 3 soldiers', f: () => S.ants.filter(a => a.caste === 'soldier').length >= 3 },
      { t: 'Defeat a ladybug', f: b => S.stats.ladybugs - b.ladybugs >= 1 }] },
  { t: 'Wet and cold', setup() { const st = S; setTimeout(() => { if (S === st && !S.rain) { startRain(BIO * 0.7, false); S.rain.heavy = 2.5; } }, 4000); },
    guide: [
      'Clouds are rolling in. A big storm can flood tunnels. Use Wall to plug entrances or low spots, and keep the nursery high and dry.',
      'After the storm, winter comes. The queen stops laying and we slow down. Fill the larder before day ' + 18 + ' of the year!'],
    goals: [
      { t: 'Survive the storm', f: b => S.stats.rainSurvived - b.rainSurvived >= 1 },
      { t: 'Have 40 food stored', f: () => S.tot.food >= 40 },
      { t: 'Make it through winter', f: b => S.stats.winters - b.winters >= 1 }] },
  { t: 'Ant wars', setup() {
      if (!S.rival.some(r => r.alive && Math.abs(r.fx - S.home.x) < 200)) makeRivalNest(S.home.x + (R() < 0.5 ? -1 : 1) * 85);
      S.nextRaid = S.day + 1; S.raidEvery = 2; },
    guide: [
      'Red ants! A rival colony smelled our food and they\'re sending raiders.',
      'Soldiers defend the nest. When you\'re strong enough, place the Rally flag on their nest and march in to defeat their queen.'],
    goals: [
      { t: 'Defeat 8 red ants', f: b => S.stats.raiders - b.raiders >= 8 },
      { t: 'Defeat the rival queen', f: b => S.stats.rivalQueens - b.rivalQueens >= 1 }] },
  { t: 'The mating flight', setup() { S.raidEvery = 4; },
    guide: [
      'Our colony is strong. Time to spread our family!',
      'Grow to 50 workers, then press Raise young queens in the Colony panel. Royal larvae need extra food. When they have wings, press Send them off. They fly on dry spring and summer days.'],
    goals: [
      { t: 'Have 50 workers', f: () => workers().length >= 50 },
      { t: '3 young queens fly away', f: b => S.stats.flights - b.flights >= 3 }] },
];
function beginChapter() {
  const ch = CHAPTERS[S.chapter]; if (!ch || S.mode !== 'campaign') return;
  S.chBase = JSON.parse(JSON.stringify(S.stats)); S.chDone = [];
  if (ch.setup) ch.setup();
  showDialog(ch.t, 'Chapter ' + (S.chapter + 1) + ' of ' + CHAPTERS.length, ch.guide);
  updateHud(true); saveGame();
}
function modeTick() {
  if (S.over || S.demo) return;
  if (S.mode === 'campaign') {
    const ch = CHAPTERS[S.chapter]; if (!ch || !S.chBase) return;
    ch.goals.forEach((g, i) => { if (!S.chDone[i] && g.f(S.chBase)) { S.chDone[i] = 1; toast('Goal complete: ' + g.t, 'good'); playSting('goal-complete'); } });
    if (ch.goals.every((g, i) => S.chDone[i])) {
      S.chapter++; S.chBase = null;
      if (S.chapter >= CHAPTERS.length) { endGame(true, 'Your young queens are flying off to start colonies of their own. You built a whole ant dynasty!'); return; }
      const st = S; setTimeout(() => { if (S === st && !S.over) beginChapter(); }, 900);
    }
  } else if (S.mode === 'challenge' && S.chal) {
    const c = S.chal;
    if (c.win()) { const d = dayOf(S.t), stars = d <= c.stars[0] ? 3 : d <= c.stars[1] ? 2 : 1; const st = c.starFn ? c.starFn() : stars; recordBest(c.id, st); endGame(true, c.title + ' complete in ' + d.toFixed(1) + ' days.', st); }
    else if (c.lose() || dayOf(S.t) > c.limit) endGame(false, c.lose() ? c.loseMsg : 'Out of time.');
  }
}
function modeDaily() { if (S.mode !== 'challenge' && !S.demo && S.day > 0) saveGame(); }
function goalsView() {
  if (S.mode === 'campaign') { const ch = CHAPTERS[S.chapter]; if (!ch) return null; return { title: 'Chapter ' + (S.chapter + 1) + ': ' + ch.t, items: ch.goals.map((g, i) => ({ t: g.t, done: !!(S.chDone && S.chDone[i]) })) }; }
  if (S.mode === 'sandbox' && typeof sandboxGoals === 'function') return sandboxGoals();
  if (S.mode === 'challenge' && S.chal) { const c = S.chal; return { title: c.title, items: [{ t: c.goal, done: false }], timer: 'Day ' + (dayOf(S.t)).toFixed(1) + ' of ' + c.limit }; }
  return null;
}

// ---------- challenges ----------
const CHALLENGES = [
  { id: 'dig', title: 'Speed dig', desc: 'Your nest needs to go deep, fast. Reach 45 ants deep below the surface.', goal: 'Reach 45 ants deep', limit: 3, stars: [1, 1.6],
    cfg: { start: 'colony', workers: 14, peaceful: true }, setup() { S.colony.jobs = { forage: 15, dig: 70, nurse: 10, haul: 5 }; },
    win: () => S.stats.maxDepth >= 45, lose: () => !queen(), loseMsg: 'The queen died.' },
  { id: 'famine', title: 'Famine', desc: 'Nothing grows on the surface. Survive 4 days by hunting underground and rationing the larder.', goal: 'Survive 4 days with 10+ workers', limit: 5, stars: [4.1, 4.5],
    cfg: { start: 'colony', workers: 20, food: 2, noFood: true, grubs: 5 }, win: () => dayOf(S.t) >= 4 && workers().length >= 10,
    lose: () => !queen() || workers().length < 10, loseMsg: 'Fewer than 10 workers left.', starFn: () => workers().length >= 18 ? 3 : workers().length >= 13 ? 2 : 1 },
  { id: 'spiders', title: 'Spider season', desc: 'Four wolf spiders hunt near your nest, and the food close to home is gone. Bring home 100 food anyway.', goal: 'Bring home 100 food', limit: 4, stars: [1.3, 2.2],
    cfg: { start: 'colony', workers: 16 }, setup() { S.ents = S.ents.filter(e => !(e.food && Math.abs(e.x - S.home.x) < 28 && e.y < surf(e.x) + 1)); S.chalClear = 28; for (const dx of [-22, 18, 34, -36]) mkCreature('spider', S.home.x + dx, surf(S.home.x + dx) - 1, { found: true }); S.colony.soldier = 25; },
    win: () => S.stats.stored >= 100, lose: () => !queen() || workers().length < 5, loseMsg: 'The spiders were too much.' },
  { id: 'flood', title: 'Flood watch', desc: 'Two days of heavy rain. Plug entrances with walls and keep the queen dry.', goal: 'Survive 2.5 days, queen and 8 workers alive', limit: 3, stars: [2.6, 2.8],
    cfg: { start: 'colony', workers: 14, noRain: true }, setup() { startRain(DAY * 2.2, false); S.rain.heavy = 3; S.mounds = {}; },
    win: () => dayOf(S.t) >= 2.5 && workers().length >= 8, lose: () => !queen() || workers().length < 8, loseMsg: 'The flood won.', starFn: () => workers().length >= 16 ? 3 : workers().length >= 11 ? 2 : 1 },
  { id: 'pond', title: 'Under the pond', desc: 'Food is plentiful on the far shore of the pond. Tunnel under the water without flooding your nest.', goal: 'Reach the far shore', limit: 4, stars: [1.5, 2.5],
    cfg: { start: 'colony', workers: 16, species: 'garden', pondStart: true },
    win: () => S.ants.some(a => a.y < surf(a.x) && (S.pondDir > 0 ? a.x >= S.pondFar : a.x <= S.pondFar)), lose: () => !queen(), loseMsg: 'The queen drowned.' },
  { id: 'desert', title: 'Antlion desert', desc: 'Seeds are everywhere, but so are antlion pits. Store 90 food.', goal: 'Store 90 food', limit: 3, stars: [1.2, 2],
    cfg: { start: 'colony', workers: 15, spawnBiome: 'desert' }, setup() { for (const dx of [-30, -16, 14, 26, 40]) { const x = S.home.x + dx; if (getT(x, surf(x)) === T.SAND) mkCreature('antlion', x, surf(x), { found: true }); } },
    win: () => S.stats.stored >= 90, lose: () => !queen() || workers().length < 5, loseMsg: 'The antlions won.' },
  { id: 'war', title: 'Hold the line', desc: 'A rival colony raids every day. Survive 5 days.', goal: 'Survive 5 days', limit: 6, stars: [5.1, 5.5],
    cfg: { start: 'colony', workers: 18 }, setup() { makeRivalNest(S.home.x + 75); S.nextRaid = 1; S.raidEvery = 1; S.colony.soldier = 30; for (let i = 0; i < 3; i++) makeAnt('soldier', S.home.x + i, surf(S.home.x) + 6); },
    win: () => dayOf(S.t) >= 5, lose: () => !queen(), loseMsg: 'The raiders reached your queen.', starFn: () => workers().length >= 20 ? 3 : workers().length >= 10 ? 2 : 1 },
];
function startChallenge(id) {
  const c = CHALLENGES.find(x => x.id === id);
  let seed = c.seed || 1000 + CHALLENGES.indexOf(c) * 77;
  const base = { name: 'Challenge colony', species: 'garden', tint: 'natural', diff: 'normal', mode: 'challenge', challenge: id, ...c.cfg };
  for (let tries = 0; tries < 40; tries++) {
    startGame({ ...base, seed }, { quiet: true });
    if (!c.cfg.pondStart) break;
    // find a pond close by
    let found = null;
    for (const dir of [1, -1]) { for (let d = 8; d < 90; d++) { const x = S.home.x + dir * d; if (surf(x) >= WL) { let e = x; while (surf(e) >= WL) e += dir; if (Math.abs(e - x) > 6) found = { dir, far: e + dir * 2 }; break; } } if (found) break; }
    if (found && (!c.seed || Math.abs(found.far - S.home.x) <= 85 || tries === 39)) { S.pondDir = found.dir; S.pondFar = found.far; break; }
    seed += 13;
  }
  if (c.cfg.spawnBiome && biome(S.home.x) !== 'desert') { /* fall back: fine */ }
}
function playChallenge(id) {
  stopDemo(); startChallenge(id); enterGame();
  const c = S.chal; showDialog(c.title, 'Challenge', [c.desc, 'Goal: ' + c.goal + '. Time limit: ' + c.limit + ' days.']);
}
function recordBest(id, stars) { try { const b = JSON.parse(localStorage.getItem(BEST_KEY) || '{}'); b[id] = Math.max(b[id] || 0, stars); localStorage.setItem(BEST_KEY, JSON.stringify(b)); } catch (e) { } }
function bests() { try { return JSON.parse(localStorage.getItem(BEST_KEY) || '{}'); } catch (e) { return {}; } }

// ---------- saving ----------
function b64(u8) { let s = ''; for (let i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); return btoa(s); }
function unb64(s) { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
function serialize() {
  if (!S || S.demo || S.mode === 'challenge' || S.over) return null;
  const strip = (o, drop) => { const r = {}; for (const k in o) if (!drop.includes(k)) r[k] = o[k]; return r; };
  return {
    v: 1, cfg: S.cfg, seed: W.seed, home: S.home, t: S.t, dl: DAY, cal: S.cal, nextId,
    mods: [...W.mods], spawned: [...W.spawned], fog: [...W.fog].map(([k, f]) => [k, b64(f)]), wm: [...W.M].map(([k, m]) => [k, Math.round(m * 1000) / 1000]),
    ants: S.ants.filter(a => !a.flying).map(a => strip(a, ['path', 'next', 'act', 'target', 'hurtBy', 'cb', 'pi'])),
    brood: S.brood.map(b => ({ ...b, carried: null, feeder: 0 })),
    ents: S.ents.filter(e => !e.dead).map(e => strip(e, ['def', 'path', 'lastHit', 'back', 'pi'])),
    items: [...S.items], rooms: [...S.rooms], digs: [...S.digs], fills: [...S.fills], mounds: S.mounds, flag: null, squads: S.squads, sqSel: S.sqSel, sqV2: S.sqV2,
    rain: S.rain, colony: S.colony, stats: S.stats, facts: [...S.facts], rival: S.rival, nextRaid: S.nextRaid, raidEvery: S.raidEvery,
    chapter: S.chapter, chBase: S.chBase, chDone: S.chDone, firstFood: S.firstFood, warned: S.warned, cam: { x: cam.x, y: cam.y, z: cam.z },
    wet: [...S.wet].map(([k, w]) => [k, Math.round(w * 100) / 100]), hw: [...S.hw], lift: [...S.lift], silk: [...S.silk], chews: [...S.chews],
    wheels: S.wheels.map(w => ({ x: w.x, y: w.y, rot: 0, spin: 0 })), sats: S.sats, tech: S.tech, upg: S.upg || {}, research: S.research, sap: [...(S.sap || [])], litter: [...(S.litter || [])], humus: S.humus, humusProg: S.humusProg, tier: S.tier, miles: S.miles, hist: S.hist, daily: S.daily, memorial: S.memorial, decor: S.decor, log: (S.log || []).slice(0, 80), trees: S.trees || {}, bushes: S.bushes || {}, ui: S.ui || {}, gHome: W.gHome || null, floats: S.floats || [], ideas: { dayTask: S.dayTask, dayTaskDay: S.dayTaskDay, dayBase: S.dayBase, dayDone: S.dayDone, seasonKey: S.seasonKey, seasonBase: S.seasonBase, seasonDone: S.seasonDone, yearBase: S.yearBase, maxW: S.maxW, lastReview: S.lastReview, bestScore: S.bestScore, scoreMs: S.scoreMs }, site: S.site || null, scout: S.scout || null, qDigs: S.qDigs || null, leafNests: (S.leafNests || []).map(n => ({ x: n.x, y: n.y, g: n.g, u: n.u, v: n.v, k: n.k })), wind: S.wind || null, curios: S.curios || {}, curioGot: S.curioGot || [], gates: [...S.gates], pebbles: [...S.pebbles], bridges: [...S.bridges], awnings: [...S.awnings], thatch: S.thatch, chimneys: S.chimneys, dews: S.dews, beacon: S.beacon, drought: S.drought, lastDrought: S.lastDrought, nextBoss: S.nextBoss, nextInvasion: S.nextInvasion,
  };
}
let autosaving = false;
function saveGame() { if (autosaving || !serialize()) return; autosaving = true; writeSlot('auto', 'Autosave').catch(() => {}).finally(() => { autosaving = false; }); }
function hasSave() { return anyLocalSave(); }
function loadSaved() { try { const s = localStorage.getItem(SAVE_KEY); return s ? JSON.parse(s) : null; } catch (e) { return null; } }
function restore(d) {
  newState(d.cfg); newWorld(d.seed); if (typeof Music !== 'undefined') Music.hold = null;
  W.home = d.home; S.home = d.home; S.trees = d.trees || {}; S.bushes = d.bushes || {}; S.ui = d.ui || {}; W.gHome = d.gHome || { x: d.home.x }; S.floats = d.floats || []; S.rafts = null; if (d.ideas) Object.assign(S, d.ideas); S.site = d.site || undefined; S.scout = d.scout || null; S.qDigs = d.qDigs || null; S.leafNests = d.leafNests || []; S.wind = d.wind || null;
  for (const [k, t] of d.mods) { W.mods.set(k, t); if (t === T.WALL) W.anyWall = true; }
  if (typeof rareLoad === 'function') rareLoad(d);
  for (const k of d.spawned) W.spawned.add(k);
  for (const [k, f] of d.fog) W.fog.set(k, unb64(f));
  if (d.wm) for (const [k, m] of d.wm) { W.M.set(k, m); W.act.add(k); }
  else if (d.loose) for (const k of d.loose) { W.M.set(k, 1); W.act.add(k); }
  S.t = d.t; S.cal = d.dl ? d.cal || null : DAY === 150 ? null : [d.t, d.t / 150]; S.day = Math.floor(dayOf(S.t)); nextId = d.nextId;
  S.ants = d.ants.map(a => ({ ...a, path: null, pi: 0, next: null, act: null, target: null, hurtBy: null, cb: null, think: R() }));
  S.brood = d.brood; S.ents = d.ents.map(e => e.kind in CDEF ? { ...e, def: CDEF[e.kind], path: null } : e);
  S.items = new Map(d.items); S.rooms = new Map(d.rooms); S.digs = new Set(d.digs); S.fills = new Set(d.fills);
  S.mounds = d.mounds || {}; S.flag = d.flag; S.squads = d.squads || null; S.sqSel = d.sqSel; S.sqV2 = d.sqV2; sqInit(); S.rain = d.rain; S.colony = d.colony; S.stats = d.stats; S.facts = new Set(d.facts);
  S.rival = d.rival || []; S.nextRaid = d.nextRaid; S.raidEvery = d.raidEvery; S.chapter = d.chapter; S.chBase = d.chBase; S.chDone = d.chDone || [];
  S.firstFood = d.firstFood; S.warned = d.warned; S.newFacts = 0; S.parts = [];
  S.wet = new Map(d.wet || []); S.hw = new Set(d.hw || []); S.lift = new Set(d.lift || []); S.silk = new Set(d.silk || []); S.chews = new Set(d.chews || []);
  S.wheels = d.wheels || []; S.sats = d.sats || []; S.tech = d.tech || {}; S.upg = d.upg || {}; S.research = d.research || 0; S.sap = new Map(d.sap || []); S.gates = new Set(d.gates || []); S.pebbles = new Set(d.pebbles || []); S.bridges = new Set(d.bridges || []); S.awnings = new Set(d.awnings || []); S.thatch = d.thatch || []; S.chimneys = d.chimneys || []; S.dews = d.dews || []; S.beacon = d.beacon || null; nestInit();
  S.litter = new Map(d.litter || []); S.humus = d.humus || {}; S.humusProg = d.humusProg || {}; S.tier = d.tier; S.miles = d.miles || {}; S.hist = d.hist || []; S.daily = d.daily || []; S.memorial = d.memorial || []; S.log = d.log || []; S.curios = d.curios || {}; S.curioGot = d.curioGot || []; rebuildLogIn(); S.decor = d.decor || []; S.drought = d.drought || null; S.lastDrought = d.lastDrought; S.nextBoss = d.nextBoss; S.nextInvasion = d.nextInvasion;
  lateInit();
  if (d.cam) Object.assign(cam, d.cam);
  foodAdjInit(); colonyTick(); computeRoomLabels(); if (S.tier === undefined) progressCatchUp(); updateHud(true);
}
