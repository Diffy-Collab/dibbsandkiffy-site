// progress.js — colony tiers and milestones, the Records screen (progress, milestones,
// graphs, notable ants), map overlays, ant profiles and skills, queen traits,
// the colony banner, decorations and ant looks.
'use strict';
const nW_ = () => workers().length, nS_ = () => S.ants.filter(a => a.caste === 'soldier').length, nTech = () => Object.keys(S.tech || {}).length;
const TIERS = [
  { n: 'Founding', d: 'A lone queen and her first brood.', req: [] },
  { n: 'Hatchling nest', d: 'The first workers take over the chores.', req: [['Have 6 workers', () => nW_() >= 6], ['Build a larder', () => S.roomCount.store >= 1]], perk: 'Pebble barricades and the scent beacon' },
  { n: 'Young colony', d: 'Tunnels spread and scouts range wide.', req: [['Have 15 workers', () => nW_() >= 15], ['Dig 60 mouthfuls', () => S.stats.dug >= 60], ['Find 5 food sources', () => S.stats.found >= 5]], perk: 'Barracks, rest hall, leaf canopies and Discoveries' },
  { n: 'Growing colony', d: 'Soldiers guard the halls.', req: [['Have 25 workers', () => nW_() >= 25], ['Have 3 soldiers', () => nS_() >= 3], ['Survive a storm', () => S.stats.rainSurvived >= 1]], perk: 'Granary, egg and pupa rooms, door-head gates, a 2nd queen trait' },
  { n: 'Established colony', d: 'A deep, busy nest.', req: [['Have 40 workers', () => nW_() >= 40], ['Dig 20 deep', () => S.stats.maxDepth >= 20], ['Store 60 food at once', () => S.tot.food >= 60]], perk: 'Honeypot vault, sun chamber and air chimneys' },
  { n: 'Thriving colony', d: 'It has seen a winter and fought for its home.', req: [['Have 55 workers', () => nW_() >= 55], ['Survive a winter', () => S.stats.winters >= 1], ['Defeat 15 enemies or prey', () => S.stats.kills >= 15]], perk: 'Winter hall, aphid barn and thatch domes' },
  { n: 'Mature colony', d: 'Ready to raise young queens.', req: [['Have 75 workers', () => nW_() >= 75], ['Make 3 discoveries', () => nTech() >= 3], ['Raise 120 ants', () => S.stats.born >= 120]], perk: 'Royal court, living bridges, dew collectors, a 3rd queen trait' },
  { n: 'Powerful colony', d: 'Rivals think twice.', req: [['Have 100 workers', () => nW_() >= 100], ['Defeat 20 red ants', () => S.stats.raiders >= 20], ['Make 5 discoveries', () => nTech() >= 5]], perk: 'Big threats appear: anteaters and invasions, with big rewards' },
  { n: 'Dominant colony', d: 'Ruler of its patch of the forest floor.', req: [['Have 140 workers', () => nW_() >= 140], ['Make 8 discoveries', () => nTech() >= 8], ['Beat a boss or build 2 satellite nests', () => (S.stats.bosses || 0) >= 1 || (S.sats || []).filter(s => typeof satReady !== 'function' || satReady(s)).length >= 2]], perk: 'The Supercolony discovery' },
  { n: 'Supercolony', d: 'One colony, many nests, millions of feet. Well, hundreds.', req: [['Have 200 workers', () => nW_() >= 200], ['Make 11 discoveries', () => nTech() >= 11], ['Have 3 satellite nests', () => (S.sats || []).filter(s => typeof satReady !== 'function' || satReady(s)).length >= 3]], perk: 'A 4th queen trait and the golden banner' },
];
const ROOM_TIER = { queen: 0, nursery: 0, store: 0, midden: 0, garden: 0, spoil: 1, barracks: 2, rest: 2, granary: 3, eggs: 3, pupae: 3, honey: 4, sun: 4, winterhall: 5, barn: 5, court: 6, glow: 0 };
const BUILD_TIER = { pebble: 1, beacon: 1, awning: 2, gate: 3, chimney: 4, thatch: 5, bridge: 6, dew: 6 };
const TECH_TIER = { highway: 2, wheel: 2, glow: 3, weaver: 3, tapper: 3, lift: 4, bricks: 4, beetle: 5, glowant: 5, chewer: 5, sat: 6, super: 8 };
const tierOf = () => (S && S.mode === 'challenge') ? TIERS.length - 1 : (S.tier || 0);
const roomOK = k => roomFree(k); // pace.js: one at a time
const buildOK = k => buildFree(k); // pace.js. Weavers stitch leaf nests from the start
const techTierOK = id => tierOf() >= (TECH_TIER[id] ?? 0);
const traitSlots = () => 1 + (tierOf() >= 3) + (tierOf() >= 6) + (tierOf() >= 9);

// ---------- milestones ----------
const MILES = [
  ['egg', 'First egg', 'The queen lays her first egg', () => S.stats.eggs >= 1, 3],
  ['worker1', 'First worker', 'Raise your first worker', () => S.stats.born >= 1, 3],
  ['food10', 'Full bellies', 'Bring home 10 food', () => S.stats.stored >= 10, 4],
  ['dig50', 'Tunnel rats', 'Dig 50 mouthfuls', () => S.stats.dug >= 50, 4],
  ['dig500', 'Underground city', 'Dig 500 mouthfuls', () => S.stats.dug >= 500, 10],
  ['dig2000', 'Mole envy', 'Dig 2,000 mouthfuls', () => S.stats.dug >= 2000, 20],
  ['deep15', 'Going down', 'Dig 15 deep', () => S.stats.maxDepth >= 15, 5],
  ['deep40', 'The deep dark', 'Dig 40 deep', () => S.stats.maxDepth >= 40, 12],
  ['pop25', 'Busy halls', 'Have 25 ants at once', () => S.ants.length >= 25, 6],
  ['pop100', 'A hundred feet... times six', 'Have 100 ants at once', () => S.ants.length >= 100, 15],
  ['pop250', 'Teeming', 'Have 250 ants at once', () => S.ants.length >= 250, 30],
  ['born100', 'Generations', 'Raise 100 ants', () => S.stats.born >= 100, 10],
  ['stored200', 'Well stocked', 'Bring home 200 food', () => S.stats.stored >= 200, 8],
  ['stored1000', 'Breadbasket', 'Bring home 1,000 food', () => S.stats.stored >= 1000, 20],
  ['honey50', 'Ranchers', 'Collect 50 honeydew', () => S.stats.honey >= 50, 8],
  ['kills10', 'Hunters', 'Defeat 10 creatures', () => S.stats.kills >= 10, 6],
  ['kills100', 'Apex', 'Defeat 100 creatures', () => S.stats.kills >= 100, 20],
  ['raid', 'Hold the line', 'Defeat 10 red raiders', () => S.stats.raiders >= 10, 10],
  ['rqueen', 'Regicide', 'Defeat a rival queen', () => S.stats.rivalQueens >= 1, 20],
  ['storm', 'Weathered', 'Survive a storm', () => S.stats.rainSurvived >= 1, 5],
  ['storm5', 'Storm chasers', 'Survive 5 storms', () => S.stats.rainSurvived >= 5, 12],
  ['winter', 'Through the cold', 'Survive a winter', () => S.stats.winters >= 1, 10],
  ['winter3', 'Old timers', 'Survive 3 winters', () => S.stats.winters >= 3, 25],
  ['flight', 'Spread the family', 'A young queen flies off', () => S.stats.flights >= 1, 15],
  ['pedia20', 'Bookworm', 'Unlock 20 Antpedia pages', () => S.facts.size >= 20, 8],
  ['pedia50', 'Myrmecologist', 'Unlock 50 Antpedia pages', () => S.facts.size >= 50, 20],
  ['tech1', 'Bright idea', 'Make a discovery', () => nTech() >= 1, 5],
  ['tech6', 'Inventive', 'Make 6 discoveries', () => nTech() >= 6, 15],
  ['boss', 'Giant slayer', 'Beat a boss', () => (S.stats.bosses || 0) >= 1, 30],
  ['vet', 'Veteran', 'An ant reaches skill level 5', () => S.ants.some(a => a.xp && Object.values(a.xp).some(v => skillLvl(v) >= 5)), 10],
  ['decor5', 'Home decorator', 'Place 5 decorations', () => (S.decor || []).length >= 5, 4],
  ['caveins', 'Hard hats', 'Live through 5 cave-ins', () => (S.stats.caveins || 0) >= 5, 6],
];
function progressTick() {
  if (!S || S.demo || S.mode === 'challenge') return;
  S.miles ||= {};
  // tiers: one at a time, with a fanfare
  const t = S.tier || 0, next = TIERS[t + 1];
  if (next && next.req.every(([, f]) => f())) {
    S.tier = t + 1; playSting && playSting('goal-complete');
    toast('Your colony is now a ' + next.n + '! Coming one at a time: ' + next.perk[0].toLowerCase() + next.perk.slice(1) + '.', 'good', undefined, 'records');
    addResearch(10 + t * 5, true); buildTools();
    if (S.tier === TIERS.length - 1) S.cfg.banner && (S.cfg.banner.gold = true);
  }
  for (const [id, name, , f, rw] of MILES) if (!S.miles[id] && f()) { S.miles[id] = S.day + 1; toast('Milestone: ' + name + ' (+' + rw + ' research)', 'good', undefined, 'records'); addResearch(rw); }
}
// catch up silently (older saves, or loading mid-game)
function progressCatchUp() { S.miles ||= {}; let t = S.tier || 0; while (TIERS[t + 1] && TIERS[t + 1].req.every(([, f]) => f())) t++; S.tier = t; for (const [id, , , f] of MILES) if (!S.miles[id] && f()) S.miles[id] = S.day + 1; }

// ---------- history for graphs ----------
function histTick() {
  if (!S || S.demo) return;
  S.hist ||= [];
  const last = S.hist[S.hist.length - 1], step = DAY / 6;
  if (last && S.t - last.t < step) return;
  S.hist.push({ t: S.t, w: nW_(), s: nS_(), b: S.brood.length, su: S.tot.s, me: S.tot.p, se: S.tot.e, fu: S.tot.f, h: Math.round(S.colony.health), r: Math.floor(S.research || 0) });
  if (S.hist.length > 300) S.hist = S.hist.filter((_, i) => i % 2 === 0 || i > S.hist.length - 60);
}
function dailyLog() { S.daily ||= []; if (S.yday) { S.daily.push({ d: S.day, ...S.yday }); if (S.daily.length > 120) S.daily.shift(); } }

// ---------- ant profiles ----------
const NAMES = ['Pip', 'Clover', 'Moss', 'Bramble', 'Nib', 'Hazel', 'Sorrel', 'Tansy', 'Fern', 'Burdock', 'Acorn', 'Thistle', 'Rue', 'Juniper', 'Pebble', 'Sage', 'Wren', 'Briar', 'Dot', 'Tiller', 'Sprig', 'Nettle', 'Cricket', 'Bean', 'Poppy', 'Rowan', 'Teasel', 'Mallow', 'Basil', 'Chive', 'Ivy', 'Myrtle', 'Pike', 'Quill', 'Rook', 'Sedge', 'Twig', 'Vetch', 'Yarrow', 'Zinnia', 'Amber', 'Birch', 'Cinder', 'Dandy', 'Ember', 'Flint', 'Grit', 'Hops', 'Inky', 'Jot', 'Kip', 'Loam', 'Maple', 'Nutmeg', 'Oak', 'Pinch', 'Quince', 'Reed', 'Silt', 'Tuft', 'Umber', 'Vale', 'Willow', 'Yew', 'Ash', 'Bark', 'Cobble', 'Dew', 'Elm', 'Fig', 'Gorse', 'Heath', 'Iris', 'Jasper', 'Kale', 'Lark', 'Mica', 'Nook', 'Olive', 'Pod', 'Rill', 'Shale', 'Tamsin', 'Ulla', 'Violet', 'Wisp', 'Bodge', 'Crumb', 'Dib', 'Fizz', 'Glim', 'Hob', 'Jinx', 'Kibble', 'Lint', 'Mote', 'Nubs', 'Pith', 'Scoop', 'Tock', 'Widget', 'Zest', 'Bristle', 'Chaff', 'Dusk', 'Furrow', 'Gleam', 'Humble', 'Knot', 'Lumen', 'Morsel', 'Nimble', 'Prim', 'Sable', 'Tumble'];
const SKILLS = { forage: 'Foraging', dig: 'Digging', nurse: 'Nursing', haul: 'Hauling', fight: 'Fighting' };
const skillLvl = xp => Math.min(5, Math.floor(Math.sqrt((xp || 0) / 14))); // level 5 takes about 350 jobs
function antName(a) { return a.name || (a.name = a.caste === 'queen' ? (S.cfg.queenName || 'The queen') : NAMES[Math.floor(hash(a.id, 7, 13) * NAMES.length)] + (hash(a.id, 8, 13) < 0.25 ? ' ' + 'IVX'[Math.floor(hash(a.id, 9, 13) * 3)] : '')); }
function gainXP(a, sk, n = 1) {
  if (!a || a.dead) return;
  a.xp ||= {}; const before = skillLvl(a.xp[sk]);
  a.xp[sk] = (a.xp[sk] || 0) + n;
  const after = skillLvl(a.xp[sk]);
  if (after > before && after >= 2) antLog(a, 'Became a ' + ['', '', 'handy', 'skilled', 'expert', 'master'][after] + ' ' + { forage: 'forager', dig: 'digger', nurse: 'nurse', haul: 'hauler', fight: 'fighter' }[sk]);
}
const skillMul = (a, sk) => 1 + 0.06 * skillLvl(a.xp && a.xp[sk]);
function antLog(a, txt) { a.log ||= []; a.log.push({ d: S.day + 1, t: txt }); if (a.log.length > 10) a.log.splice(1, 1); }
function antMemorial(a, why) {
  const tot = a.xp ? Object.values(a.xp).reduce((n, v) => n + v, 0) : 0;
  if (tot < 20 && a.caste !== 'queen' && !(a.kills > 2)) return;
  S.memorial ||= [];
  S.memorial.unshift({ name: antName(a), caste: a.caste, age: ageDays(a).toFixed(1), why, best: bestSkill(a), kills: a.kills || 0, loads: a.loads || 0, day: S.day + 1 });
  if (S.memorial.length > 15) S.memorial.pop();
}
function bestSkill(a) { if (!a.xp) return null; let b = null; for (const k in a.xp) if (!b || a.xp[k] > a.xp[b]) b = k; return b && skillLvl(a.xp[b]) ? SKILLS[b] + ' ' + skillLvl(a.xp[b]) : null; }
function profileScreen(id) {
  const a = S.ants.find(o => o.id === id); if (!a) return;
  const SP = { forage: 'n:forage', dig: 'n:dig', nurse: 'p:brood', haul: 'n:haul', fight: 'n:soldier' };
  const caste = a.caste === 'queen' ? 'Queen' : a.caste === 'alate' ? 'Young queen' : CASTES[a.caste] ? CASTES[a.caste].name : a.caste === 'soldier' ? 'Soldier' : (a.nanitic ? 'Nanitic worker' : 'Worker'), bad = a.hp < a.maxHp * 0.5;
  modal(`<div class="card cm">${cx()}${hero(antPic(a), `${caste} #${a.id}`, esc(antName(a)))}
    ${tiles([tile('n:peace', ageDays(a).toFixed(1), 'days old'), tile('g:food', a.loads || 0, 'loads carried'), tile('g:fight', a.kills || 0, 'enemies beaten'), tile('h:Health', `${Math.round(a.hp)}/${Math.round(a.maxHp)}`, 'health', bad ? 'bad' : '')])}
    <h3>Skills</h3><div class="rws">${Object.entries(SKILLS).map(([k, n]) => { const l = skillLvl((a.xp && a.xp[k]) || 0); return `<div class="rw" style="${l ? '' : 'opacity:.62'}">${pic(SP[k] || 'n:forage')}<div><b>${n}</b><small>${l ? l * 6 + '% faster' : 'Still learning'}</small></div><b style="color:#ffc94d;letter-spacing:2px;font-size:17px">${'★'.repeat(l)}<span style="opacity:.35">${'★'.repeat(5 - l)}</span></b></div>`; }).join('')}</div>
    ${(a.log || []).length ? `<h3>Life story</h3><ul class="chk now">${a.log.map(l => `<li class="n"><b>Day ${l.d}</b> ${esc(l.t)}</li>`).join('')}</ul>` : ''}
    <div class="row2"><input type="text" maxlength="18" value="${esc(antName(a))}" aria-label="Rename this ant" oninput="renameAnt(${a.id},this.value)"><button class="btn ghost" onclick="closeModal();inspect(S.ants.find(o=>o.id===${a.id}))">Back</button></div>
  </div>`, { dismiss: true });
}
function renameAnt(id, v) { const a = S.ants.find(o => o.id === id); if (a) a.name = v.trim() || null; }

// ---------- queen traits ----------
const TRAITS = {
  fertile: ['Fertile', 'The queen lays 25% faster'],
  hardy: ['Hardy brood', 'Larvae get hungry 20% slower'],
  strong: ['Strong soldiers', 'Soldiers have 30% more health'],
  swift: ['Swift', 'Workers walk 10% faster'],
  longlived: ['Long-lived', 'Ants live 25% longer'],
  keen: ['Keen senses', 'Ants see further underground and find things sooner'],
  digger: ['Born diggers', 'Digging is 20% faster'],
  thrifty: ['Thrifty', 'Ants get hungry 15% slower'],
};
const hasTrait = id => !!(S && S.cfg.traits && S.cfg.traits.includes(id));
function traitsScreen() {
  S.cfg.traits ||= [];
  const free = traitSlots() - S.cfg.traits.length;
  modal(`<div class="card cw">${cx()}${hero('p:lay', "The queen's inheritance", 'Queen traits', '', 'sm')}
    <p class="lead">${free > 0 ? `<b class="okk">${free} slot${free > 1 ? 's' : ''} free.</b> A trait passes to every daughter and can't be taken back.` : traitSlots() < 4 ? 'All slots used. A higher tier opens another.' : 'All 4 slots used.'}</p>
    <div class="pcs">${Object.entries(TRAITS).map(([k, [n, d]]) => { const on = S.cfg.traits.includes(k); return pcd({ p: TRAIT_PIC[k], t: n, d, f: on ? '<span class="okk">✓ Yours</span>' : free > 0 ? '<span class="lkk">Tap to choose</span>' : '', act: `S.cfg.traits.push('${k}');toast('New queen trait: ${n}','good');traitsScreen()`, off: on || free <= 0, cls: on ? 'now' : free <= 0 ? 'dim' : '' }); }).join('')}</div></div>`, { dismiss: true });
}

// ---------- banner ----------
const EMBLEMS = ['ant', 'leaf', 'crown', 'sun', 'moon', 'drop', 'star', 'mushroom'];
const BANNER_COLS = ['#2e7d32', '#c62828', '#1565c0', '#6a1b9a', '#ef6c00', '#f9a825', '#3e2723', '#00838f', '#fafafa', '#212121'];
function drawEmblem(g, e, cx, cy, r, col) {
  g.fillStyle = col; g.strokeStyle = col; g.lineWidth = r * 0.14; g.lineCap = 'round';
  g.beginPath();
  if (e === 'ant') { g.ellipse(cx - r * 0.5, cy, r * 0.32, r * 0.26, 0, 0, TAU); g.moveTo(cx + r * 0.1, cy); g.ellipse(cx, cy, r * 0.16, r * 0.12, 0, 0, TAU); g.moveTo(cx + r * 0.5, cy); g.ellipse(cx + r * 0.36, cy, r * 0.18, r * 0.15, 0, 0, TAU); g.fill(); g.beginPath(); for (const s of [-1, 0, 1]) { g.moveTo(cx + s * r * 0.12, cy); g.lineTo(cx + s * r * 0.3, cy + r * 0.45); g.moveTo(cx + s * r * 0.12, cy); g.lineTo(cx + s * r * 0.3, cy - r * 0.45); } g.moveTo(cx + r * 0.45, cy - r * 0.1); g.lineTo(cx + r * 0.6, cy - r * 0.45); g.stroke(); return; }
  if (e === 'leaf') { g.moveTo(cx - r * 0.6, cy + r * 0.5); g.quadraticCurveTo(cx - r * 0.6, cy - r * 0.6, cx + r * 0.6, cy - r * 0.6); g.quadraticCurveTo(cx + r * 0.5, cy + r * 0.5, cx - r * 0.6, cy + r * 0.5); g.fill(); return; }
  if (e === 'crown') { g.moveTo(cx - r * 0.6, cy + r * 0.4); g.lineTo(cx - r * 0.6, cy - r * 0.3); g.lineTo(cx - r * 0.3, cy); g.lineTo(cx, cy - r * 0.5); g.lineTo(cx + r * 0.3, cy); g.lineTo(cx + r * 0.6, cy - r * 0.3); g.lineTo(cx + r * 0.6, cy + r * 0.4); g.closePath(); g.fill(); return; }
  if (e === 'sun') { g.arc(cx, cy, r * 0.32, 0, TAU); g.fill(); g.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.moveTo(cx + Math.cos(a) * r * 0.45, cy + Math.sin(a) * r * 0.45); g.lineTo(cx + Math.cos(a) * r * 0.65, cy + Math.sin(a) * r * 0.65); } g.stroke(); return; }
  if (e === 'moon') { g.arc(cx, cy, r * 0.55, 0.6, TAU - 0.6); g.arc(cx + r * 0.3, cy, r * 0.42, TAU - 0.9, 0.9, true); g.fill(); return; }
  if (e === 'drop') { g.moveTo(cx, cy - r * 0.65); g.quadraticCurveTo(cx + r * 0.55, cy, cx + r * 0.4, cy + r * 0.3); g.arc(cx, cy + r * 0.25, r * 0.42, 0.2, Math.PI - 0.2); g.quadraticCurveTo(cx - r * 0.55, cy, cx, cy - r * 0.65); g.fill(); return; }
  if (e === 'star') { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i / 10 * TAU, rr = i % 2 ? r * 0.26 : r * 0.62; i ? g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr) : g.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.closePath(); g.fill(); return; }
  if (e === 'mushroom') { g.arc(cx, cy, r * 0.55, Math.PI, 0); g.closePath(); g.fill(); g.fillRect(cx - r * 0.15, cy, r * 0.3, r * 0.5); return; }
}
function drawBanner(g, x, y, w, h, b, wave = 0) {
  b = b || defaultBanner();
  const bg = b.gold ? '#f9c74f' : b.bg;
  g.save(); g.translate(x, y);
  g.fillStyle = bg; g.beginPath();
  const wv = i => Math.sin(wave + i * 2.2) * h * 0.04;
  if (b.shape === 'pennant') { g.moveTo(0, wv(0)); g.lineTo(w, h * 0.5 + wv(1)); g.lineTo(0, h + wv(0)); }
  else if (b.shape === 'swallow') { g.moveTo(0, wv(0)); g.lineTo(w, wv(1)); g.lineTo(w * 0.72, h * 0.5 + wv(1)); g.lineTo(w, h + wv(1)); g.lineTo(0, h + wv(0)); }
  else if (b.shape === 'shield') { g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(w, h * 0.55); g.quadraticCurveTo(w, h * 0.9, w / 2, h); g.quadraticCurveTo(0, h * 0.9, 0, h * 0.55); }
  else { g.moveTo(0, wv(0)); g.lineTo(w, wv(1)); g.lineTo(w, h + wv(1)); g.lineTo(0, h + wv(0)); }
  g.closePath(); g.fill();
  g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = Math.max(1, w * 0.04); g.stroke();
  if (b.stripe) { g.save(); g.clip(); g.fillStyle = b.fg; g.globalAlpha = 0.35; g.fillRect(0, h * 0.42, w, h * 0.16); g.restore(); }
  drawEmblem(g, b.em, w * (b.shape === 'pennant' ? 0.36 : 0.5), h * 0.5, Math.min(w, h) * 0.42, b.fg);
  g.restore();
}
function defaultBanner() { return { shape: 'flag', bg: '#2e7d32', fg: '#fafafa', em: 'ant', stripe: false }; }
function refreshBannerHud() {
  const c = $('bannerHud'); if (!c || !S) return;
  const g = c.getContext('2d'), d = DPR; c.width = 26 * d; c.height = 30 * d; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, 26, 30);
  drawBanner(g, 2, 2, 22, 26, S.cfg.banner);
}
function bannerScreen() {
  S.cfg.banner ||= defaultBanner(); const b = S.cfg.banner;
  const sw = (key, cols) => cols.map(c => `<button class="sw ${b[key] === c ? 'on' : ''}" aria-label="Color" style="background:${c}" onclick="S.cfg.banner.${key}='${c}';bannerScreen()"></button>`).join('');
  const pk = (key, v, n) => `<button class="${b[key] === v ? 'on' : ''}" onclick="S.cfg.banner.${key}='${v}';bannerScreen()"><canvas width="100" height="76" style="width:50px;height:38px" data-k="${key}" data-v="${v}"></canvas>${n}</button>`;
  modal(`<div class="card cm">${cx()}<div class="sub">Customize</div><h2>Colony banner</h2>
    <canvas id="bannerPrev" width="1000" height="360" style="display:block;margin:6px 0 4px;width:100%;border-radius:12px;box-shadow:0 0 0 2px #1c0f06,0 0 0 3.5px #a8763a"></canvas>
    <h3>Shape</h3><div class="bpk">${[['flag', 'Flag'], ['pennant', 'Pennant'], ['swallow', 'Swallowtail'], ['shield', 'Shield']].map(([k, n]) => pk('shape', k, n)).join('')}</div>
    <h3>Emblem</h3><div class="bpk">${EMBLEMS.map(e => pk('em', e, e[0].toUpperCase() + e.slice(1))).join('')}</div>
    <h3>Background</h3><div class="row2" style="margin-top:0">${sw('bg', BANNER_COLS)}</div>
    <h3>Emblem color</h3><div class="row2" style="margin-top:0">${sw('fg', BANNER_COLS)}</div>
    <div class="row2"><button class="btn ${b.stripe ? '' : 'ghost'}" onclick="S.cfg.banner.stripe=!S.cfg.banner.stripe;bannerScreen()">Stripe ${b.stripe ? 'on' : 'off'}</button>${b.gold !== undefined ? `<button class="btn ghost" onclick="S.cfg.banner.gold=!S.cfg.banner.gold;bannerScreen()">Golden ${b.gold ? 'on' : 'off'}</button>` : ''}</div></div>`, { dismiss: true });
  const c = $('bannerPrev'), g = c.getContext('2d'); g.lineJoin = g.lineCap = 'round';
  g.save(); g.scale(1000 / 312, 1000 / 312); g.translate(0, -62); SCN.field(g, { s: 71, y: 150 }); UPGA.shade(g, 60, 170, 40); UPGA.ant(g, 60, 150, 74, BRN()); UPGA.shade(g, 252, 170, 40); UPGA.ant(g, 254, 150, 74, BRN(), { flip: 1 }); g.restore();
  g.fillStyle = '#3a2010'; g.fillRect(376, 22, 16, 330); g.fillStyle = '#a8743f'; g.fillRect(380, 22, 7, 330); drawBanner(g, 392, 34, 260, 190, b);
  document.querySelectorAll('.bpk canvas').forEach(cv => { const q = cv.getContext('2d'); drawBanner(q, 14, 6, 74, 62, { ...b, [cv.dataset.k]: cv.dataset.v }); });
  refreshBannerHud();
}
// the banner on a pole over the home hill
function drawHomeBanner() {
  if (!S.home || S.demo) return;
  const z = cam.z, x = S.home.x + 4, s = gtop(x), px = wsx(x + 0.5), py = wsy(s);
  if (px < -200 || px > CW + 200) return;
  const H = z * 6;
  ctx.fillStyle = '#6d4c41'; ctx.fillRect(px - z * 0.06, py - H, z * 0.12, H);
  drawBanner(ctx, px + z * 0.06, py - H, z * 2.2, z * 1.6, S.cfg.banner, S.t * 3);
}

// ---------- decorations ----------
const DECOR = {
  mushroom: ['Toadstools', 0], cairn: ['Pebble cairn', 0], moss: ['Moss cushion', 1], shell: ['Snail shell', 1], acorn: ['Acorn cap', 2], feather: ['Feather', 2],
  crystal: ['Quartz crystal', 3], bones: ['Beetle trophy', 4], lantern: ['Glow-worm lantern', 5], statue: ['Ant statue', 6], fountain: ['Dew fountain', 7], throne: ['Petal throne', 8],
};
let decSz = 2; // squares wide and tall for the next one
const DEC_SIZES = [[1, 'Small'], [2, 'Medium'], [4, 'Large'], [6, 'Huge']];
function setDecSz(n) { decSz = n; document.querySelectorAll('.dsz button').forEach(b => b.classList.toggle('sel', +b.dataset.z === n)); }
const decorOK = k => tierOf() >= DECOR[k][1];
function decorPickHTML() { const lk = Object.entries(DECOR).filter(([k]) => !decorOK(k)); return `<div class="dsz">${DEC_SIZES.map(([n, t]) => `<button data-z="${n}" class="${n === decSz ? 'sel' : ''}" onclick="setDecSz(${n})">${t}</button>`).join('')}</div>` + Object.entries(DECOR).filter(([k]) => decorOK(k)).map(([k, [n]]) => `<button class="pcard" data-d="${k}">${artImg('d:' + k)}${costHTML('decor')}<span>${n}</span></button>`).join('') + (lk.length ? `<div class="lockline">🔒 ${lk.length} more decorations unlock as your colony grows. Next: ${lk[0][1][0]} at ${TIERS[lk[0][1][1]].n}.</div>` : '') + '<div class="tip">Decorations are just for looks. Tap open ground in the nest or outside to place one; use Remove under Buildings to take it away.</div>'; }
function placeDecor(x, y, k) {
  if (!decorOK(k)) return;
  const t = getT(x, y);
  if (t !== T.AIR) { toast('Pick an open spot.'); return; }
  let yy = y; while (yy < y + 30 && !solid(x, yy + 1)) yy++;
  if (S.decor.some(d => d.x === x && d.y === yy)) return; const m = decSz;
  if (m > 1 && !bigFits(x, yy, m, m)) { toast(`This size needs open space ${m} wide and ${m} tall, with a floor under it.`); return; }
  if (S.decor.length >= 60) { toast('That\'s a lot of decorations already!'); return; }
  S.decor.push(m > 1 ? { x, y: yy, k, s: m } : { x, y: yy, k }); addFx(x, yy, '✿', '#fff');
}
function drawDecorItems(tx0, tx1, ty0, ty1) {
  const z = cam.z;
  for (const d of S.decor || []) {
    if (d.x < tx0 - 2 || d.x > tx1 + 2 || d.y < ty0 - 3 || d.y > ty1 + 2) continue;
    if (d.y >= surf(d.x) && !seen(d.x, d.y)) continue;
    const x = wsx(d.x + 0.5), y = wsy(d.y + 1), k = d.k;
    if (k === 'mushroom') for (const [ox, h, r, c] of [[-0.25, 0.55, 0.28, '#e53935'], [0.22, 0.38, 0.2, '#ef5350']]) { line([x + ox * z, y, x + ox * z, y - h * z], z * 0.09, '#f5f0e6'); gEll(x + ox * z, y - h * z, r * z, r * z * 0.6, 0, c, '#8e1b1b'); ctx.fillStyle = '#fff'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x + ox * z + (i - 1) * r * z * 0.5, y - h * z - r * z * 0.25, z * 0.04, 0, TAU); ctx.fill(); } }
    else if (k === 'cairn') { for (const [ox, oy, r] of [[-0.25, 0.12, 0.2], [0.18, 0.12, 0.2], [0, -0.18, 0.17], [0, -0.42, 0.12]]) gEll(x + ox * z, y - z * 0.1 + oy * z, r * z, r * z * 0.75, 0, '#cfcac0', '#6f6a63'); }
    else if (k === 'moss') { for (let i = 0; i < 9; i++) gEll(x + (i - 4) * z * 0.1, y - z * 0.08 - Math.abs(Math.sin(i)) * z * 0.08, z * 0.14, z * 0.1, 0, '#8bc34a', '#33691e'); }
    else if (k === 'shell') { gEll(x, y - z * 0.32, z * 0.36, z * 0.32, 0, '#e8c39e', '#8d5a33'); ctx.strokeStyle = '#7a4a26'; ctx.lineWidth = Math.max(1, z * 0.04); ctx.beginPath(); for (let a = 0; a < 12; a += 0.2) { const r = z * 0.3 * (1 - a / 13); ctx.lineTo(x + Math.cos(a) * r, y - z * 0.32 + Math.sin(a) * r); } ctx.stroke(); }
    else if (k === 'acorn') { gEll(x, y - z * 0.18, z * 0.38, z * 0.18, 0, '#a1887f', '#4e342e'); ctx.strokeStyle = 'rgba(40,25,15,.6)'; ctx.lineWidth = 1; for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(x + i * z * 0.09, y - z * 0.32); ctx.lineTo(x + i * z * 0.11, y - z * 0.05); ctx.stroke(); } line([x, y - z * 0.34, x + z * 0.05, y - z * 0.5], z * 0.06, '#4e342e'); }
    else if (k === 'feather') { ctx.save(); ctx.translate(x, y - z * 0.1); ctx.rotate(-0.5); ctx.fillStyle = '#90a4ae'; ctx.beginPath(); ctx.ellipse(0, -z * 0.6, z * 0.16, z * 0.62, 0, 0, TAU); ctx.fill(); line([0, 0, 0, -z * 1.2], Math.max(1, z * 0.03), '#eceff1'); ctx.restore(); }
    else if (k === 'crystal') { for (const [ox, h, w] of [[0, 0.9, 0.16], [-0.2, 0.55, 0.12], [0.2, 0.65, 0.12]]) { ctx.fillStyle = 'rgba(200,235,255,.85)'; ctx.beginPath(); ctx.moveTo(x + ox * z - w * z, y); ctx.lineTo(x + ox * z - w * z, y - h * z * 0.8); ctx.lineTo(x + ox * z, y - h * z); ctx.lineTo(x + ox * z + w * z, y - h * z * 0.8); ctx.lineTo(x + ox * z + w * z, y); ctx.fill(); ctx.strokeStyle = 'rgba(120,170,210,.8)'; ctx.lineWidth = 1; ctx.stroke(); } shine(x - z * 0.05, y - z * 0.6, z * 0.04, z * 0.15, 0.8); }
    else if (k === 'bones') { gEll(x, y - z * 0.25, z * 0.42, z * 0.26, 0, '#4fc3f7', '#01579b'); line([x, y - z * 0.5, x, y - z * 0.02], Math.max(1, z * 0.03), '#012e4f'); shine(x - z * 0.15, y - z * 0.35, z * 0.1, z * 0.05, 0.7); }
    else if (k === 'lantern') { line([x, y, x, y - z * 1.1], z * 0.06, '#5d4037'); gEll(x + z * 0.15, y - z * 1.05, z * 0.16, z * 0.2, 0, 'rgba(190,255,160,.95)', 'rgba(60,160,60,.8)'); ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x + z * 0.15, y - z * 1.05, 0, x + z * 0.15, y - z * 1.05, z * 1.5); g.addColorStop(0, 'rgba(160,255,140,.3)'); g.addColorStop(1, 'rgba(160,255,140,0)'); ctx.fillStyle = g; ctx.fillRect(x - z * 1.5, y - z * 2.5, z * 3.3, z * 3); ctx.restore(); }
    else if (k === 'statue') { ctx.save(); ctx.translate(x, y - z * 0.75); ctx.scale(1, 1); antBody(ctx, { caste: 'soldier' }, z * 1.4, '#9e9e9e', 0); ctx.restore(); ctx.fillStyle = '#bdbdbd'; ctx.fillRect(x - z * 0.5, y - z * 0.35, z, z * 0.35); }
    else if (k === 'fountain') { gEll(x, y - z * 0.15, z * 0.5, z * 0.15, 0, '#9ccc65', '#33691e'); ctx.fillStyle = 'rgba(160,220,255,.9)'; for (let i = 0; i < 4; i++) { const p = (S.t * 0.8 + i / 4) % 1; ctx.beginPath(); ctx.arc(x + Math.sin(i * 2) * z * 0.25 * p, y - z * 0.2 - Math.sin(p * Math.PI) * z * 0.7, z * 0.05, 0, TAU); ctx.fill(); } }
    else if (k === 'throne') { for (let i = 0; i < 6; i++) { const a = Math.PI + i / 5 * Math.PI; ctx.fillStyle = i % 2 ? '#f48fb1' : '#f06292'; ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * z * 0.35, y - z * 0.3 + Math.sin(a) * z * 0.35, z * 0.22, z * 0.12, a, 0, TAU); ctx.fill(); } gEll(x, y - z * 0.15, z * 0.35, z * 0.15, 0, '#ffd54f', '#c49000'); }
  }
}

// ---------- ant looks ----------
const PATTERNS = { plain: 'Plain', banded: 'Banded', spotted: 'Spotted', twotone: 'Two-tone', glossy: 'Extra glossy' };
const ACCENTS = ['#ffd54f', '#ef5350', '#66bb6a', '#42a5f5', '#ab47bc', '#ff9800', '#eceff1', '#8d6e63'];
function lookOf(caste) { const L = S && S.cfg.look; if (!L) return null; return L[caste === 'queen' ? 'queen' : caste === 'soldier' ? 'soldier' : 'worker'] || null; }
function drawLook(g, L, abd, look, col) {
  if (!look || look.p === 'plain') return;
  if (look.p === 'banded') { g.fillStyle = look.a; for (const sx of [-0.22, -0.32, -0.42]) { g.beginPath(); g.ellipse(L * sx, 0, L * 0.022, L * abd * 0.72, 0, 0, TAU); g.fill(); } }
  else if (look.p === 'spotted') { g.fillStyle = look.a; for (const [sx, sy] of [[-0.24, -0.06], [-0.34, 0.05], [-0.42, -0.04]]) { g.beginPath(); g.arc(L * sx, L * sy, L * 0.035, 0, TAU); g.fill(); } }
  else if (look.p === 'twotone') { g.fillStyle = look.a; g.beginPath(); g.ellipse(-L * 0.3, 0, L * abd, L * abd * 0.8, 0, 0, TAU); g.fill(); }
  else if (look.p === 'glossy') { g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(-L * 0.36, -L * abd * 0.35, L * abd * 0.5, L * abd * 0.18, -0.2, 0, TAU); g.fill(); g.beginPath(); g.ellipse(L * 0.2, -L * 0.05, L * 0.05, L * 0.02, 0, 0, TAU); g.fill(); }
}
function looksScreen() {
  S.cfg.look ||= { worker: { p: 'plain', a: ACCENTS[0] }, soldier: { p: 'plain', a: ACCENTS[1] }, queen: { p: 'glossy', a: ACCENTS[0] } };
  const L = S.cfg.look;
  const row = c => `<h3>${{ worker: 'Workers and castes', soldier: 'Soldiers', queen: 'Queen' }[c]}</h3>
    <div class="bpk">${Object.entries(PATTERNS).map(([k, n]) => `<button style="width:92px" class="${L[c].p === k ? 'on' : ''}" onclick="S.cfg.look.${c}.p='${k}';antSpr.clear();looksScreen()"><canvas class="lookPrev" data-c="${c}" data-p="${k}" width="168" height="104" style="width:84px;height:52px"></canvas>${n}</button>`).join('')}</div>
    <div class="row2" style="margin-top:9px">${ACCENTS.map(a => `<button class="sw ${L[c].a === a ? 'on' : ''}" aria-label="Accent color" style="background:${a}" onclick="S.cfg.look.${c}.a='${a}';antSpr.clear();looksScreen()"></button>`).join('')}</div>`;
  modal(`<div class="card cm">${cx()}<div class="sub">Customize</div><h2>Ant looks</h2>${row('worker')}${row('soldier')}${row('queen')}</div>`, { dismiss: true });
  document.querySelectorAll('.lookPrev').forEach(cv => { const g = cv.getContext('2d'), c = cv.dataset.c, keep = L[c].p; g.translate(84, 60); L[c].p = cv.dataset.p; try { antBody(g, { caste: c }, c === 'queen' ? 128 : 118, antColor({}), 0.5); } finally { L[c].p = keep; } });
}

// ---------- the Records screen ----------
let recTab = 'progress';
function recordsScreen(tab) {
  if (tab) recTab = tab;
  const tabs = [['progress', 'Progress'], ['miles', 'Milestones'], ['graphs', 'Graphs'], ['ants', 'Notable ants'], ['curios', 'Curiosities'], ['stars', 'Star chart']].map(([k, n]) => `<button class="${recTab === k ? 'on' : ''}" onclick="recordsScreen('${k}')">${n}</button>`).join('');
  let body = '';
  if (recTab === 'progress') {
    const t = tierOf(), nx = TIERS[t + 1];
    body = (nx ? `<h3>Next: ${nx.n}</h3><ul class="chk">${nx.req.map(([n, f]) => `<li class="${f() ? 'ok' : ''}">${n}</li>`).join('')}</ul>${nx.perk ? `<p class="lead" style="margin-top:8px">Opens the way to: ${nx.perk}.</p>` : ''}` : '<p class="lead">You reached the top tier!</p>') +
      `<div class="pcs" style="margin-top:12px">${TIERS.map((T_, i) => pcd({ p: 't:' + i, t: T_.n, d: i > t + 1 ? '' : T_.d, badge: i + 1, cls: i <= t ? 'own' : i === t + 1 ? 'now' : 'dim', f: i <= t ? '<span class="okk">✓ Reached</span>' : i === t + 1 ? '<span class="lkk">Up next</span>' : T_.perk ? `<span class="lkk">${T_.perk}</span>` : '' })).join('')}</div>`;
  } else if (recTab === 'stars') { body = starsHTML();
  } else if (recTab === 'miles') {
    const got = MILES.filter(m => S.miles && S.miles[m[0]]).length;
    body = `${mbar(got / MILES.length * 100, 'linear-gradient(90deg,#f5c242,#ffe48a)')}<p class="lead" style="margin-top:8px">${got} of ${MILES.length} reached. Each one gives research.</p><div class="pcs sm">${MILES.map(([id, n, d, , rw]) => { const day = S.miles && S.miles[id]; return pcd({ p: MILE_PIC[id] || 'n:weekly', t: n, d, cls: day ? 'own' : 'dim', f: day ? `<span class="okk">✓ Day ${day}</span>` : `<span class="lkk">+${rw} research</span>` }); }).join('')}</div>`;
  } else if (recTab === 'graphs') {
    const st = S.stats;
    body = tiles([tile('g:egg', st.born, 'ants raised'), tile('g:lost', st.deaths, 'ants lost'), tile('g:food', st.stored, 'food brought in'), tile('g:dig', st.dug, 'mouthfuls dug'), tile('g:shovel', st.maxDepth, 'deepest'), tile('g:fight', st.kills, 'creatures beaten'), tile('s:aphids', st.honey, 'honeydew'), tile('n:peace', S.day + 1, 'days old')]) +
      ['Population', 'Food stores', 'Daily flow', 'Health and research'].map((n, i) => `<h3>${n}</h3><canvas class="chart" data-i="${i}" width="800" height="200"></canvas>`).join('');
  } else if (recTab === 'curios') {
    body = curiosHTML();
  } else {
    const living = S.ants.filter(a => a.xp).map(a => ({ a, tot: Object.values(a.xp).reduce((n, v) => n + v, 0) })).sort((p, q) => q.tot - p.tot).slice(0, 8), M = S.memorial || [];
    body = `<h3>Living legends</h3><div class="pcs">${living.map(({ a }, i) => pcd({ p: antPic(a), t: esc(antName(a)), d: `${bestSkill(a) || 'Learning the ropes'}<br>${a.loads || 0} loads · ${a.kills || 0} beaten`, act: `profileScreen(${a.id})`, badge: i < 3 ? i + 1 : '' })).join('') || '<p class="lead">No standouts yet. Give them time!</p>'}</div>
      <h3>In memory</h3><div class="rws mem">${M.map(m => `<div class="rw">${pic('g:lost', 'ti')}<div><b>${esc(m.name)}</b><small>${m.best || m.caste} · ${m.age} days<br>${m.why}, day ${m.day}</small></div></div>`).join('') || '<p class="lead">No famous ants have died yet.</p>'}</div>`;
  }
  modal(`<div class="card cw">${cx()}<div class="sub">Records · ${esc(S.colony.name)}</div><h2>${TIERS[tierOf()].n}</h2><div class="tabs">${tabs}</div>${body}</div>`, { dismiss: true });
  if (recTab === 'graphs') drawCharts();
  if (recTab === 'curios') paintCurios();
}
function drawCharts() {
  const H = S.hist || [], D = S.daily || [];
  const sets = [
    { data: H, x: p => dayOf(p.t), series: [['Workers', '#66bb6a', p => p.w], ['Soldiers', '#e53935', p => p.s], ['Brood', '#f9a825', p => p.b]] },
    { data: H, x: p => dayOf(p.t), series: [['Sugar', '#ffb627', p => p.su], ['Meat', '#ff6f91', p => p.me], ['Seeds', '#a1887f', p => p.se], ['Fungus', '#9e9e9e', p => p.fu]] },
    { data: D, x: p => p.d, series: [['Food in', '#66bb6a', p => p.in], ['Meals', '#ffb627', p => p.eat], ['Born', '#1e88e5', p => p.born], ['Died', '#e53935', p => p.died]] },
    { data: H, x: p => dayOf(p.t), series: [['Health %', '#43a047', p => p.h], ['Research', '#8e24aa', p => p.r]] },
  ];
  document.querySelectorAll('canvas.chart').forEach(cv => {
    const set = sets[+cv.dataset.i], g = cv.getContext('2d'), W = cv.width, Hh = cv.height, L = 40, B = 24, T_ = 22;
    g.clearRect(0, 0, W, Hh); g.font = '12px Nunito, sans-serif'; g.fillStyle = '#cbb79b';
    if (set.data.length < 2) { g.fillText('Not enough days yet. Check back soon.', L, Hh / 2); return; }
    const xs = set.data.map(set.x), x0 = Math.min(...xs), x1 = Math.max(...xs) || 1;
    let ymax = 1; for (const [, , f] of set.series) for (const p of set.data) ymax = Math.max(ymax, f(p) || 0);
    ymax = Math.ceil(ymax * 1.1);
    const X = v => L + (v - x0) / (x1 - x0 || 1) * (W - L - 10), Y = v => Hh - B - v / ymax * (Hh - B - T_);
    g.strokeStyle = 'rgba(255,255,255,.1)'; g.lineWidth = 1;
    for (let i = 0; i <= 4; i++) { const v = ymax * i / 4, y = Y(v); g.beginPath(); g.moveTo(L, y); g.lineTo(W - 10, y); g.stroke(); g.fillText(Math.round(v), 4, y + 4); }
    g.fillText('Day ' + Math.floor(x0 + 1), L, Hh - 6); g.textAlign = 'right'; g.fillText('Day ' + Math.floor(x1 + 1), W - 10, Hh - 6); g.textAlign = 'left';
    let lx = L;
    for (const [n, col, f] of set.series) {
      g.strokeStyle = col; g.lineWidth = 2.2; g.beginPath(); set.data.forEach((p, i) => { const x = X(set.x(p)), y = Y(f(p) || 0); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke();
      g.fillStyle = col; g.fillRect(lx, 6, 10, 10); g.fillStyle = '#f6ecdc'; g.fillText(n, lx + 14, 15); lx += g.measureText(n).width + 30;
    }
  });
}

// ---------- map overlays ----------
const OVERLAYS = [['trails', 'Trails'], ['traffic', 'Traffic'], ['wet', 'Wet soil'], ['danger', 'Danger'], ['full', 'Room use'], ['off', 'Off']];
let overlay = 'trails';
function cycleOverlay() {
  const i = OVERLAYS.findIndex(o => o[0] === overlay); overlay = OVERLAYS[(i + 1) % OVERLAYS.length][0];
  showTrails = overlay === 'trails';
  const b = $('bTrails'); b.classList.toggle('on', overlay !== 'off'); const sp = b.querySelector('span'); if (sp) sp.textContent = OVERLAYS.find(o => o[0] === overlay)[1];
  if (overlay !== 'trails' && overlay !== 'off') toast('Map view: ' + OVERLAYS.find(o => o[0] === overlay)[1] + '. Tap again for the next view.', '');
}
function trafficStep(k) { S.traffic ||= new Map(); S.traffic.set(k, Math.min(60, (S.traffic.get(k) || 0) + 1)); }
function trafficDecay() { if (!S.traffic) return; for (const [k, v] of S.traffic) { const n = v * 0.985 - 0.02; if (n <= 0.3) S.traffic.delete(k); else S.traffic.set(k, n); } }
function drawOverlay(tx0, tx1, ty0, ty1) {
  if (overlay === 'trails' || overlay === 'off') return;
  const z = cam.z, vis = (x, y) => x >= tx0 && x <= tx1 && y >= ty0 && y <= ty1;
  if (overlay === 'traffic' && S.traffic) for (const [k, v] of S.traffic) { const x = KX(k), y = KY(k); if (!vis(x, y)) continue; const a = Math.min(1, v / 25); ctx.fillStyle = `hsla(${50 - a * 50},100%,55%,${(0.25 + a * 0.45).toFixed(2)})`; ctx.fillRect(wsx(x), wsy(y), z + 0.5, z + 0.5); }
  if (overlay === 'wet') for (const [k, w] of S.wet) { const x = KX(k), y = KY(k); if (!vis(x, y)) continue; ctx.fillStyle = `rgba(30,120,255,${(w * 0.6).toFixed(2)})`; ctx.fillRect(wsx(x), wsy(y), z + 0.5, z + 0.5); if (w > 0.82 && soakedCeiling(x, y)) { ctx.strokeStyle = '#ff5252'; ctx.lineWidth = 2; ctx.strokeRect(wsx(x) + 1, wsy(y) + 1, z - 2, z - 2); } }
  if (overlay === 'danger') for (const e of S.ents) { if (!e.def || e.dead || !e.def.hostile || !entVisible(e)) continue; const r = (e.def.sight || 3) + csz(e); const g = ctx.createRadialGradient(wsx(e.px + 0.5), wsy(e.py + 0.5), 0, wsx(e.px + 0.5), wsy(e.py + 0.5), r * z); g.addColorStop(0, 'rgba(255,40,40,.45)'); g.addColorStop(1, 'rgba(255,40,40,0)'); ctx.fillStyle = g; ctx.fillRect(wsx(e.px + 0.5) - r * z, wsy(e.py + 0.5) - r * z, r * z * 2, r * z * 2); }
  if (overlay === 'full') for (const [k, r] of S.rooms) { const x = KX(k), y = KY(k); if (!vis(x, y) || !roomOf(k)) continue; const R_ = ROOMS[r]; let f = null; if (R_.cap) f = itemTotal(k) / R_.cap; else if (R_.brood) f = (S.broodAt.get(k) || 0) / R_.brood; if (f === null) continue; ctx.fillStyle = `hsla(${120 - Math.min(1, f) * 120},80%,50%,.45)`; ctx.fillRect(wsx(x), wsy(y), z + 0.5, z + 0.5); }
  // legend
  const leg = { traffic: 'Traffic: yellow = some, red = busy', wet: 'Wet soil: blue = damp; red box = could cave in', danger: 'Danger: red = where enemies can reach', full: 'Room use: green = empty, red = full' }[overlay];
  if (leg) { ctx.font = '600 13px Nunito, sans-serif'; const w = ctx.measureText(leg).width + 20; ctx.fillStyle = 'rgba(251,253,245,.95)'; ctx.fillRect(CW / 2 - w / 2, CHh - 132, w, 24); ctx.fillStyle = '#1f3d1a'; ctx.textAlign = 'center'; ctx.fillText(leg, CW / 2, CHh - 115); ctx.textAlign = 'left'; }
}

// sandbox has goals too: the founding stage (with a fast-forward), then whatever the next tier needs
function sandboxGoals() {
  if (S.site === 'pick') return null;
  const q = queen();
  if (!workers().length && q && S.cfg.start === 'founding') {
    const ff = S.speed >= 8;
    return { title: 'Founding', items: [{ t: 'Dig a founding chamber', done: (S.stats.dug || 0) >= 4 }, { t: 'The queen lays eggs', done: S.stats.eggs >= 1 }, { t: 'Raise your first worker', done: false }],
      timer: ff ? 'Fast-forwarding until your first worker hatches' : 'This takes a couple of days. Watch, or skip ahead.', btn: ff ? ['Normal speed', 'S.speed = 1; S.ffFound = false; updateHud(true)'] : ['Fast-forward', 'S.paused = false; S.speed = 8; S.ffFound = true; updateHud(true)'] };
  }
  if (S.ffFound && workers().length) { S.ffFound = false; S.speed = 1; toast('Your first worker has hatched! Back to normal speed.', 'good', undefined, workers()[0]); }
  const nx = TIERS[tierOf() + 1]; if (!nx) return null;
  return { title: 'Next tier: ' + nx.n, items: nx.req.map(([t, f]) => ({ t, done: !!f() })).concat(typeof ideaGoalItems === 'function' ? ideaGoalItems() : []), timer: nx.perk ? 'Opens the way to: ' + nx.perk : '' };
}
