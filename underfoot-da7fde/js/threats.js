// The 50-idea expansion, part 2: threats. Slave-maker raids, army ant swarms, zombie-ant fungus,
// a woodpecker at the mound, and guests that move into the nest.
'use strict';
const ART2 = {};
const colonyReady = n => S && !S.demo && S.mode !== 'challenge' && S.site !== 'pick' && S.site !== 'scout' && workers().length >= n;
const edgeX = side => S.home.x + side * (70 + Math.floor(R() * 20));
const antArt = (caste, col, size) => (c, z) => { ctx.save(); ctx.rotate(0); antBody(ctx, { caste, enemy: true, id: c.id }, z * size, col, S.t * 14 + c.id); ctx.restore(); };

// ---------- 5. slave-maker raids: they come for your pupae ----------
x50fact('slavers', 'Enemies', 'Slave-maker ants', 'Some ants, like the Amazon ant Polyergus, cannot even feed themselves. Their jaws are sickles made for fighting. They raid other colonies, carry off the pupae, and the stolen ants grow up working for their kidnappers.');
CDEF.slaver = { name: 'Slave-maker ant', hp: 16, atk: 3.5, spd: 2.8, zone: 'raid', hostile: true, meat: 2, fact: 'slavers', desc: 'A raider with sickle-shaped jaws. It ignores your food and goes straight for your pupae.' };
CSIZE.slaver = [1.2, 0]; CLIMBERS.slaver = 1; ART2.slaver = antArt('soldier', '#9a2a18', 0.5);
AI.slaver = c => {
  const a = nearestAnt(c.px, c.py, 2.5); if (a && !c.loot && cPathTo(c, (x, y) => Math.abs(x - a.x) <= 1 && Math.abs(y - a.y) <= 1, 300)) { if (c.path.length > 3) c.path.length = 3; return; }
  if (c.loot) { if (Math.abs(c.x - c.nestX) < 3 && c.y < surf(c.x)) { c.dead = true; c.gone = true; return; } if (!cPathTo(c, (x, y) => Math.abs(x - c.nestX) < 3 && y < surf(x), 30000)) { c.dead = true; c.gone = true; } return; }
  const pup = S.brood.filter(b => b.stage === 'pupa' && !b.carried && !b.dead);
  const hit = pup.find(b => Math.abs(b.x - c.x) <= 1 && Math.abs(b.y - c.y) <= 1);
  if (hit) { hit.dead = true; c.loot = true; x50().stolen = (x50().stolen || 0) + 1; toast('A slave-maker grabbed one of your pupae! Stop it before it gets away.', 'bad', 'slavers', c); return; }
  if (pup.length) { const ks = new Set(pup.map(b => K(b.x, b.y))); if (cPathTo(c, (x, y, k) => ks.has(k), 6000)) return; }
  if (cPathTo(c, (x, y) => Math.abs(x - S.home.x) < 2 && Math.abs(y - surf(S.home.x)) < 3, 8000)) return; cWander(c, 10);
};
X50.ticks.push(() => {
  const X = x50(); if (X.classMode || !colonyReady(18) || !S.brood.some(b => b.stage === 'pupa')) return;
  X.slaveAt ??= S.t + DAY * (5 + R() * 4); if (S.t < X.slaveAt || isNight()) return;
  X.slaveAt = S.t + DAY * (7 + R() * 5); const side = R() < 0.5 ? -1 : 1, x0 = edgeX(side), n = 4 + Math.min(6, Math.floor(workers().length / 12));
  for (let i = 0; i < n; i++) { const x = x0 + side * i; const c = mkCreature('slaver', x, surf(x) - 1, { found: true }); if (c) c.nestX = x0 + side * 12; }
  toast('Slave-maker ants are marching in from the ' + (side < 0 ? 'left' : 'right') + '. They want your pupae. Send soldiers!', 'bad', 'slavers', { x: x0, y: surf(x0) }); unlock('slavers');
});

// ---------- 6. an army ant swarm sweeps across the surface ----------
x50fact('army', 'Enemies', 'Army ants', 'Army ants never build a nest. Hundreds of thousands march together in a raiding swarm, eating almost every small animal in their path. Other ants flee, block their doors or carry their brood away as the swarm passes.');
CDEF.armyant = { name: 'Army ant', hp: 6, atk: 1.6, spd: 3.2, zone: 'raid', hostile: true, meat: 1, fact: 'army', desc: 'Part of a marching swarm that eats everything small in its path. It passes over in a few hours. Keeping ants inside is often the smart move.' };
CSIZE.armyant = [0.9, 0]; ART2.armyant = antArt('worker', '#3a2214', 0.4);
AI.armyant = c => {
  const prey = nearestCreature(c.px, c.py, 1.6, o => o !== c && !o.dead && o.def && !o.def.fly && o.kind !== 'armyant' && (o.def.prey || o.kind === 'caterpillar'));
  if (prey && R() < 0.2) { prey.hp -= 4; if (prey.hp <= 0) prey.dead = true; }
  const a = nearestAnt(c.px, c.py, 2); if (a && a.y < surf(a.x) + 1 && cPathTo(c, (x, y) => Math.abs(x - a.x) <= 1 && Math.abs(y - a.y) <= 1, 200)) { if (c.path.length > 2) c.path.length = 2; return; }
  if (Math.abs(c.x - c.goX) < 3) { c.dead = true; c.gone = true; return; }
  const nx = c.x + Math.sign(c.goX - c.x), ny = surf(nx) - 1 + (R() < 0.3 ? -1 : 0);
  if (!cPathTo(c, (x, y) => Math.abs(x - nx) <= 1 && y < surf(x) && y >= surf(x) - 2, 300)) { c.path = [K(nx, surf(nx) - 1)]; c.pi = 0; }
};
X50.ticks.push(() => {
  const X = x50(); if (X.classMode || !colonyReady(12)) return;
  if (X.armyWarn && S.t >= X.armyWarn) { X.armyWarn = 0; const side = X.armySide, x0 = S.home.x + side * 80, goX = S.home.x - side * 90; for (let i = 0; i < 26; i++) { const x = x0 + side * Math.floor(i / 2); const c = mkCreature('armyant', x, surf(x) - 1, { found: true }); if (c) c.goX = goX; } toast('The army ant swarm has arrived! Keep your ants inside until it passes.', 'bad', 'army'); }
  X.armyAt ??= S.t + DAY * (9 + R() * 6); if (S.t < X.armyAt || season() === 3) return;
  X.armyAt = S.t + DAY * (12 + R() * 8); X.armySide = R() < 0.5 ? -1 : 1; X.armyWarn = S.t + DAY * 0.25;
  toast('Scouts smell an army ant swarm coming from the ' + (X.armySide < 0 ? 'left' : 'right') + '! Wall off your entrance or call foragers home.', 'bad', 'army'); unlock('army');
});
// foragers flee while a swarm is near
(() => { const br = window.brain; window.brain = function (a) { if (a.caste === 'worker' && a.y < surf(a.x) && S.ents.some(c => c.kind === 'armyant' && !c.dead && Math.abs(c.x - a.x) < 12)) { if (goTo(a, (x, y) => underground(x, y) && Math.abs(x - S.home.x) < 8, null, 3000)) { a.goal = 'Fleeing the army ants'; return; } } return br.apply(this, arguments); }; })();

// ---------- 8. zombie-ant fungus, and a quarantine order ----------
x50fact('zombie', 'Enemies', 'Zombie-ant fungus', 'A fungus called Ophiocordyceps infects ants. It takes over the ant\'s body, makes it climb a plant and bite down, then grows a stalk out of its head that rains spores on ants below. Healthy colonies spot sick nestmates and carry them far away.');
X50.ticks.push(() => {
  const X = x50(); X.zomb ||= []; if (X.classMode || !colonyReady(10)) return;
  const quar = !!X.quar, wet = S.rain || season() === 1;
  for (const a of S.ants) { if (a.dead) continue;
    if (!a.zomb && a.caste === 'worker' && a.y < surf(a.x) && wet && season() !== 3 && (X.zLast || 0) + DAY * 2 < S.t && R() < 0.00025) { a.zomb = S.t; X.zLast = S.t; if (!X.zTold) { X.zTold = 1; toast(antName(a) + ' has caught zombie-ant fungus! Turn on Quarantine in Orders to stop it spreading.', 'bad', 'zombie', a); unlock('zombie'); } }
    if (a.zomb && S.t - a.zomb > DAY * 0.8) { X.zomb.push({ x: a.x, y: a.y, t: S.t, top: a.y < surf(a.x) }); killAnt(a, 'fungus'); continue; }
    if (!a.zomb && a.caste !== 'queen') for (const z of X.zomb) if (S.t - z.t < DAY * 2 && Math.abs(z.x - a.x) <= 3 && Math.abs(z.y - a.y) <= 3 && R() < (quar ? 0.0015 : 0.008)) { a.zomb = S.t; break; } }
  X.zomb = X.zomb.filter(z => S.t - z.t < DAY * 3 && !(quar && Math.abs(z.x - S.home.x) < 30 && S.t - z.t > DAY * 0.25 && (z.gone = true)));
});
(() => { const br = window.brain; window.brain = function (a) { if (a.zomb && S.x50 && S.x50.quar && underground(a.x, a.y) && a.caste !== 'queen') { if (goTo(a, (x, y) => y < surf(x) && Math.abs(x - S.home.x) > 14, null, 6000)) { a.goal = 'Kept out of the nest (sick)'; return; } } if (a.zomb && S.t - a.zomb > DAY * 0.5 && a.y < surf(a.x)) { a.goal = 'Climbing, under the fungus\'s control'; if (goTo(a, (x, y) => y < surf(x) - 2, null, 400)) return; } return br.apply(this, arguments); }; })();
X50.orders.push({ id: 'quar', title: 'Quarantine', show: () => (x50().zTold || 0) > 0, html: () => `Sick ants are kept out of the nest and fungus-killed bodies are carried far away fast. Spreading drops by about five times.<br>${ordBtn('Off', !x50().quar, 'x50().quar=0')}${ordBtn('Quarantine on', !!x50().quar, 'x50().quar=1')}` });
X50.draws.push((tx0, tx1, ty0, ty1) => {
  const z = cam.z; if (z < 5) return;
  for (const a of S.ants) if (a.zomb && !a.dead && nearTile(a.x, a.y, tx0, tx1, ty0, ty1)) { ctx.fillStyle = 'rgba(200,190,120,.75)'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(wsx(a.px + 0.3 + i * 0.2), wsy(a.py + 0.45), z * 0.05, 0, TAU); ctx.fill(); } }
  for (const zb of (S.x50 && S.x50.zomb) || []) { if (!nearTile(zb.x, zb.y, tx0, tx1, ty0, ty1)) continue; const x = wsx(zb.x + 0.5), y = wsy(zb.y + 0.85), g = Math.min(1, (S.t - zb.t) / (DAY * 0.4));
    ctx.save(); ctx.translate(x, y); ctx.fillStyle = '#2a1a10'; for (const [dx, r] of [[-0.18, 0.1], [0, 0.07], [0.15, 0.08]]) { ctx.beginPath(); ctx.arc(dx * z, 0, r * z, 0, TAU); ctx.fill(); }
    ctx.strokeStyle = '#d8cc98'; ctx.lineWidth = Math.max(1, z * 0.05); ctx.beginPath(); ctx.moveTo(z * 0.15, -z * 0.04); ctx.quadraticCurveTo(z * 0.25, -z * 0.4 * g, z * 0.2, -z * 0.75 * g); ctx.stroke();
    ctx.fillStyle = '#e8b060'; ctx.beginPath(); ctx.ellipse(z * 0.2, -z * 0.75 * g, z * 0.07, z * 0.1, 0, 0, TAU); ctx.fill();
    if (z >= 10) { ctx.fillStyle = 'rgba(240,220,150,.6)'; for (let i = 0; i < 5; i++) { const u = (S.t * 0.4 + i / 5) % 1; ctx.beginPath(); ctx.arc(z * (0.2 + Math.sin(i * 2 + S.t) * 0.3), -z * 0.75 * g + u * z * 1.4, z * 0.025, 0, TAU); ctx.fill(); } }
    ctx.restore(); }
});

// ---------- 15. a woodpecker digs into the mound ----------
x50fact('flicker', 'Enemies', 'Woodpeckers that eat ants', 'The northern flicker is a woodpecker that hunts on the ground. Ants are its favorite food: it digs into ant hills with its beak and laps up ants and brood with a long, sticky tongue.');
CDEF.flicker = { name: 'Flicker (woodpecker)', hp: 60, atk: 0, spd: 0, zone: 'surface', hostile: true, meat: 0, fact: 'flicker', desc: 'A ground-feeding woodpecker digging into your ant hill for a meal. Enough bites from your soldiers will scare it away.' };
CSIZE.flicker = [3, 0.5];
AI.flicker = c => {
  c.path = null; if (c.hp < c.maxHp * 0.55 || S.t > c.until) { c.dead = true; c.gone = true; toast(c.hp < c.maxHp * 0.55 ? 'Your soldiers drove the woodpecker off!' : 'The woodpecker flew away, full.', c.hp < c.maxHp * 0.55 ? 'good' : ''); return; }
  c.peck = (c.peck || 0) + 1; if (c.peck % 3) return;
  const a = nearestAnt(c.px, c.py + 1, 3.2, a => a.caste !== 'queen'); if (a) { killAnt(a, 'eaten'); addFx(a.x, a.y, 'peck!', '#ff6b5b'); }
  const mx = Math.round(c.x); for (let dx = -3; dx <= 3; dx++) if ((S.mounds[mx + dx] || 0) > 0) { S.mounds[mx + dx] = Math.max(0, S.mounds[mx + dx] - 1); break; }
};
ART2.flicker = (c, z) => { const pk = Math.sin(S.t * 14) > 0.3 ? 0.25 : 0; ctx.save(); ctx.translate(0, -z * 0.6);
  ctx.fillStyle = '#b89a78'; ctx.beginPath(); ctx.ellipse(0, 0, z * 0.9, z * 0.55, -0.15, 0, TAU); ctx.fill(); // body
  ctx.fillStyle = '#6a5240'; for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.ellipse(-z * 0.3 + (i % 4) * z * 0.25, -z * 0.15 + Math.floor(i / 4) * z * 0.25, z * 0.12, z * 0.05, 0, 0, TAU); ctx.fill(); } // barred back
  ctx.fillStyle = '#5a4434'; ctx.beginPath(); ctx.moveTo(-z * 0.8, -z * 0.1); ctx.lineTo(-z * 1.5, z * 0.15); ctx.lineTo(-z * 0.7, z * 0.2); ctx.fill(); // tail
  ctx.fillStyle = '#f2e6d0'; ctx.beginPath(); ctx.ellipse(z * 0.2, z * 0.25, z * 0.5, z * 0.28, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#2a2a2a'; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(-z * 0.1 + i * z * 0.1, z * (0.2 + (i % 2) * 0.12), z * 0.035, 0, TAU); ctx.fill(); } // spotted belly
  ctx.save(); ctx.translate(z * 0.85, -z * 0.15 + pk * z); ctx.rotate(pk * 1.6); ctx.fillStyle = '#c4a888'; ctx.beginPath(); ctx.arc(0, 0, z * 0.34, 0, TAU); ctx.fill(); ctx.fillStyle = '#d8322a'; ctx.beginPath(); ctx.arc(-z * 0.12, -z * 0.18, z * 0.1, 0, TAU); ctx.fill();
  ctx.fillStyle = '#222'; ctx.beginPath(); ctx.moveTo(z * 0.25, -z * 0.05); ctx.lineTo(z * 0.8, z * 0.02); ctx.lineTo(z * 0.25, z * 0.08); ctx.fill(); ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(z * 0.08, -z * 0.06, z * 0.05, 0, TAU); ctx.fill(); ctx.restore();
  ctx.strokeStyle = '#6a5a4a'; ctx.lineWidth = Math.max(1, z * 0.06); for (const d of [-0.15, 0.15]) { ctx.beginPath(); ctx.moveTo(d * z, z * 0.45); ctx.lineTo(d * z + z * 0.05, z * 0.65); ctx.stroke(); } ctx.restore(); };
X50.ticks.push(() => {
  const X = x50(); if (X.classMode || !colonyReady(8)) return; let m = 0, mx = S.home.x; for (const k in S.mounds) { m += S.mounds[k]; }
  if (m < 30 || isNight() || (season() !== 2 && season() !== 3 && R() < 0.5)) return;
  X.peckAt ??= S.t + DAY * (6 + R() * 5); if (S.t < X.peckAt) return; X.peckAt = S.t + DAY * (8 + R() * 6);
  let best = 0; for (const k in S.mounds) if (S.mounds[k] > best) { best = S.mounds[k]; mx = +k; }
  const c = mkCreature('flicker', mx + 1, surf(mx + 1) - 1, { found: true }); if (c) c.until = S.t + DAY * 0.3;
  toast('A woodpecker landed on your ant hill and is digging for ants! Send soldiers to chase it off.', 'bad', 'flicker', c); unlock('flicker');
});

// ---------- 7. guests that move into the nest ----------
x50fact('guests', 'Neighbors', 'Ant guests', 'Thousands of other creatures live inside ant nests. Tiny ant crickets eat scraps and grease on the ants\' bodies. Some rove beetles smell exactly like ants and beg food or steal larvae, and the ants never notice.');
CDEF.cricket = { name: 'Ant cricket', hp: 6, atk: 0, spd: 1.8, zone: 'home', hostile: false, meat: 1, fact: 'guests', desc: 'A tiny wingless cricket living in your nest. It eats scraps from the trash heap, so the midden fills up more slowly. Your ants put up with it.' };
CDEF.rove = { name: 'Rove beetle', hp: 10, atk: 0, spd: 2.2, zone: 'home', hostile: false, meat: 2, fact: 'guests', desc: 'A beetle that smells just like your ants, so they ignore it. It quietly steals food. Tap it to expose it, and your soldiers will chase it out.' };
CDEF.rove2 = { ...CDEF.rove, name: 'Rove beetle (exposed)', prey: true, desc: 'Exposed! Your ants can smell it now and will attack it.' };
CSIZE.cricket = [1, 0]; CSIZE.rove = [1.3, 0]; CSIZE.rove2 = [1.3, 0]; CLIMBERS.cricket = 1; CLIMBERS.rove = 1; CLIMBERS.rove2 = 1;
const guestWander = c => { if (!c.path || c.pi >= c.path.length) { if (!cPathTo(c, (x, y, k) => roomOf(k) && dist(x, y, c.x, c.y) > 3 && R() < 0.05, 1500)) cWander(c, 6); } };
AI.cricket = c => { guestWander(c); const k = K(c.x, c.y), o = S.items.get(k); if (o && o.w > 0 && R() < 0.05) { o.w--; x50().cricketAte = (x50().cricketAte || 0) + 1; } };
AI.rove = c => { guestWander(c); const k = K(c.x, c.y), code = itemHas(k, 'spe'); if (code && R() < 0.04) { S.items.get(k)[code]--; c.stole = (c.stole || 0) + 1; if (c.stole === 3) toast('Food keeps disappearing from your stores. Something sneaky lives in the nest...', 'bad', 'guests'); } };
AI.rove2 = c => { if (!cPathTo(c, (x, y) => y < surf(x) - 1 && Math.abs(x - S.home.x) > 20, 8000)) cWander(c); if (c.y < surf(c.x) && Math.abs(c.x - S.home.x) > 18) { c.dead = true; c.gone = true; } };
ART2.cricket = (c, z) => { ctx.fillStyle = '#b8946a'; ctx.beginPath(); ctx.ellipse(0, 0, z * 0.32, z * 0.18, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#9a7650'; ctx.beginPath(); ctx.arc(z * 0.3, -z * 0.03, z * 0.12, 0, TAU); ctx.fill(); ctx.strokeStyle = '#8a6a48'; ctx.lineWidth = Math.max(1, z * 0.04);
  ctx.beginPath(); ctx.moveTo(-z * 0.1, z * 0.05); ctx.lineTo(-z * 0.35, -z * 0.15 + Math.sin(S.t * 6 + c.id) * z * 0.05); ctx.lineTo(-z * 0.45, z * 0.15); ctx.stroke(); ctx.beginPath(); ctx.moveTo(z * 0.38, -z * 0.08); ctx.quadraticCurveTo(z * 0.6, -z * 0.35, z * 0.75, -z * 0.2); ctx.stroke(); };
ART2.rove = ART2.rove2 = (c, z) => { ctx.fillStyle = c.kind === 'rove2' ? '#5a2a1a' : '#3a2416'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.ellipse(-z * 0.35 + i * z * 0.13, 0, z * 0.09, z * 0.12 - i * z * 0.005, 0, 0, TAU); ctx.fill(); } // long bendy abdomen
  ctx.fillStyle = '#6a3a1e'; ctx.beginPath(); ctx.ellipse(z * 0.22, 0, z * 0.12, z * 0.13, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#2a1a10'; ctx.beginPath(); ctx.arc(z * 0.38, 0, z * 0.09, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,230,190,.3)'; ctx.beginPath(); ctx.ellipse(z * 0.18, -z * 0.06, z * 0.07, z * 0.03, 0, 0, TAU); ctx.fill(); };
X50.ticks.push(() => {
  const X = x50(); if (!colonyReady(15) || !S.roomCount) return; const rooms = Object.values(S.roomCount).reduce((a, b) => a + b, 0); if (rooms < 3) return;
  X.guestAt ??= S.t + DAY * (3 + R() * 3); if (S.t < X.guestAt) return; X.guestAt = S.t + DAY * (5 + R() * 4);
  const kind = S.ents.some(c => c.kind === 'cricket' && !c.dead) ? 'rove' : (R() < 0.6 ? 'cricket' : 'rove'); if (S.ents.filter(c => (c.kind === kind) && !c.dead).length >= 2) return;
  const ks = [...S.rooms.keys()].filter(k => roomOf(k) && getT(KX(k), KY(k)) === T.AIR); if (!ks.length) return; const k = ks[Math.floor(R() * ks.length)];
  const c = mkCreature(kind, KX(k), KY(k), { found: true });
  if (c && kind === 'cricket' && !X.crTold) { X.crTold = 1; toast('A tiny ant cricket moved into your nest. It eats trash, so it\'s welcome!', 'good', 'guests', c); unlock('guests'); }
});
// tapping a hidden rove beetle exposes it
(() => { const ins = window.inspect; window.inspect = function (o, refresh) { if (o && o.kind === 'rove' && !o.dead && !refresh) { o.kind = 'rove2'; o.def = CDEF.rove2; toast('Exposed! It was a rove beetle stealing your food. Your ants can smell it now.', 'good', 'guests', o); unlock('guests'); } return ins.apply(this, arguments); }; })();

// a pupa carried off by a slave-maker
X50.draws.push((tx0, tx1, ty0, ty1) => { const z = cam.z; if (z < 5) return; for (const c of S.ents) if (c.kind === 'slaver' && c.loot && !c.dead && nearTile(c.x, c.y, tx0, tx1, ty0, ty1)) { ctx.fillStyle = '#f2e6c8'; ctx.beginPath(); ctx.ellipse(wsx(c.px + 0.5) + Math.cos(c.ang || 0) * z * 0.45, wsy(c.py + 0.35), z * 0.2, z * 0.12, c.ang || 0, 0, TAU); ctx.fill(); } });
