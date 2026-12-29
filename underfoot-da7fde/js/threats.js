// The 50-idea expansion, part 2: threats. Slave-maker raids, army ant swarms, zombie-ant fungus,
// a woodpecker at the mound, and guests that move into the nest.
'use strict';
const ART2 = {};
const colonyReady = n => S && !S.demo && S.mode !== 'challenge' && S.site !== 'pick' && S.site !== 'scout' && workers().length >= n;
const edgeX = side => S.home.x + side * (70 + Math.floor(R() * 20));
const antArt = (caste, col, size) => (c, z) => { ctx.save(); ctx.rotate(0); antBody(ctx, { caste, enemy: true, id: c.id }, z * size, col, Math.sin(S.t * 14 + c.id)); /* a leg swing of -1..1, never the raw clock */ ctx.restore(); };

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
  const LV = threatLv('slave', X.slaveAt), SIDE = threatSide('slave', X.slaveAt); X.slaveAt = S.t + DAY * (7 + R() * 5); const side = SIDE, x0 = edgeX(side), n = Math.max(2, Math.round((4 + Math.min(6, Math.floor(workers().length / 12))) * lvMul(LV)));
  for (let i = 0; i < n; i++) { const x = x0 + side * i; const c = mkCreature('slaver', x, surf(x) - 1, { found: true }); if (c) c.nestX = x0 + side * 12; }
  threatBegin('slave', LV); toast('Level ' + LV + ' raid! Slave-maker ants are marching in from the ' + (side < 0 ? 'left' : 'right') + '. They want your pupae. Send soldiers!', 'bad', 'slavers', { x: x0, y: surf(x0) }); unlock('slavers');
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
  const nx = c.x + Math.sign(c.goX - c.x), ny = footY(nx) + (R() < 0.3 ? -1 : 0);
  if (!cPathTo(c, (x, y) => Math.abs(x - nx) <= 1 && y <= footY(x) && y >= footY(x) - 1, 300)) { c.path = [K(nx, footY(nx))]; c.pi = 0; }
};
X50.ticks.push(() => {
  const X = x50(); if (X.classMode || !colonyReady(12)) return;
  if (X.armyWarn && S.t >= X.armyWarn) { X.armyWarn = 0; const side = X.armySide, x0 = S.home.x + side * 80, goX = S.home.x - side * 90; for (let i = 0; i < Math.round(26 * lvMul(X.armyLv)); i++) { const x = x0 + side * Math.floor(i / 2); const c = mkCreature('armyant', x, surf(x) - 1, { found: true }); if (c) c.goX = goX; } threatBegin('army', X.armyLv || 3); toast('The army ant swarm has arrived! Keep your ants inside until it passes.', 'bad', 'army'); }
  X.armyAt ??= S.t + DAY * (9 + R() * 6); if (S.t < X.armyAt || season() === 3) return;
  X.armyLv = threatLv('army', X.armyAt); X.armySide = threatSide('army', X.armyAt); X.armyAt = S.t + DAY * (12 + R() * 8); X.armyWarn = S.t + DAY * 0.25;
  toast('Scouts smell a level ' + X.armyLv + ' army ant swarm coming from the ' + (X.armySide < 0 ? 'left' : 'right') + '! Wall off your entrance or call foragers home.', 'bad', 'army'); unlock('army');
});
// foragers flee while a swarm is near
(() => { const br = window.brain; window.brain = function (a) { if (a.caste === 'worker' && a.y < surf(a.x) && S.ents.some(c => c.kind === 'armyant' && !c.dead && Math.abs(c.x - a.x) < 12)) { if (goTo(a, (x, y) => underground(x, y) && Math.abs(x - S.home.x) < 8, null, 3000)) { a.goal = 'Fleeing the army ants'; return; } } return br.apply(this, arguments); }; })();

// ---------- 8. zombie-ant fungus, and a quarantine order ----------
x50fact('zombie', 'Enemies', 'Zombie-ant fungus', 'A fungus called Ophiocordyceps infects ants. It takes over the ant\'s body, makes it climb a plant and bite down, then grows a stalk out of its head that rains spores on ants below. Healthy colonies spot sick nestmates and carry them far away.');
X50.ticks.push(() => {
  const X = x50(); X.zomb ||= [];
  for (const z of X.zomb) if (z.y < surf(z.x) && getT(z.x, z.y) !== T.WOOD && z.y < gtop(z.x) - 1.5) z.y = Math.round(gtop(z.x)) - 1; // what she was on is gone, or it was only a leaf roof
  if (X.classMode || !colonyReady(10)) return;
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
  for (const zb of (S.x50 && S.x50.zomb) || []) if (z >= 8 && S.t - zb.t < DAY * 2 && nearTile(zb.x, zb.y, tx0 - 3, tx1 + 3, ty0 - 3, ty1 + 3)) drawSporeZone(zb, z);
  for (const a of S.ants) if (a.zomb && !a.dead && !a.hidden && nearTile(a.x, a.y, tx0, tx1, ty0, ty1)) drawSick(a, z);
  for (const zb of (S.x50 && S.x50.zomb) || []) if (nearTile(zb.x, zb.y, tx0, tx1, ty0, ty1)) drawZombie(zb, z);
});

const SICK_DAYS = 0.8, sickLeft = a => Math.max(0, DAY * SICK_DAYS - (S.t - a.zomb)) / DAY, sickWord = d => { const h = d * 24; return h < 1.5 ? 'about an hour' : `about ${Math.round(h)} hours`; };
// how far a dead one's spores reach: 3 squares each way, a drifting haze with a dashed edge
function drawSporeZone(zb, z) { const x = wsx(zb.x - 3), y = wsy(zb.y - 3), w = 7 * z, k = 0.75 + 0.25 * Math.sin(S.t * 1.6 + zb.x); ctx.save(); ctx.fillStyle = `rgba(200,205,90,${(0.07 * k).toFixed(3)})`; ctx.strokeStyle = `rgba(222,226,120,${(0.42 * k).toFixed(2)})`; ctx.lineWidth = Math.max(1, z * 0.035); ctx.setLineDash([z * 0.22, z * 0.2]); ctx.beginPath(); ctx.roundRect(x, y, w, w, z * 1.2); ctx.fill(); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = 'rgba(232,230,150,.6)';
  for (let i = 0; i < 12; i++) { const u = (hash(i, zb.x, 71) + S.t * 0.012 * (1 + i % 3)) % 1, v = (hash(i, zb.y, 72) + Math.sin(S.t * 0.4 + i) * 0.03 + 1) % 1; ctx.beginPath(); ctx.arc(x + u * w, y + v * w, Math.max(0.7, z * 0.022), 0, TAU); ctx.fill(); } ctx.restore(); }
// a living ant with the fungus: pale fuzz creeping over her, spores drifting off, and a little toadstool sign over her head
function drawSick(a, z) { const p = clamp((S.t - a.zomb) / (DAY * SICK_DAYS), 0, 1), x = wsx(a.px + 0.5 + (a.ox || 0)), y = wsy(a.py + 0.5 + (a.oy || 0)), c = Math.cos(a.ang || 0), s = Math.sin(a.ang || 0); ctx.save(); ctx.lineCap = 'round';
  { const g = ctx.createRadialGradient(x, y, 0, x, y, z * 0.62); g.addColorStop(0, `rgba(214,220,90,${(0.3 + 0.08 * Math.sin(S.t * 2.4 + a.id)).toFixed(2)})`); g.addColorStop(1, 'rgba(214,220,90,0)'); ctx.fillStyle = g; ctx.fillRect(x - z * 0.62, y - z * 0.62, z * 1.24, z * 1.24); } // a sickly glow
  if (z >= 9) for (const [u, r] of [[-0.27, 0.085], [-0.13, 0.05], [0.05, 0.045], [0.24, 0.05]]) { const X = x + c * u * z, Y = y + s * u * z, R0 = r * z * (0.75 + p * 0.45); ctx.fillStyle = `rgba(226,230,170,${(0.4 + p * 0.3).toFixed(2)})`; ctx.beginPath(); ctx.arc(X, Y, R0, 0, TAU); ctx.fill(); ctx.strokeStyle = `rgba(244,244,210,${(0.55 + p * 0.35).toFixed(2)})`; ctx.lineWidth = Math.max(0.6, z * 0.016); ctx.beginPath(); for (let i = 0; i < 9; i++) { const q = i / 9 * TAU + a.id, l = R0 * (1.2 + hash(i, a.id, 73) * 0.6); ctx.moveTo(X + Math.cos(q) * R0 * 0.7, Y + Math.sin(q) * R0 * 0.7); ctx.lineTo(X + Math.cos(q) * l, Y + Math.sin(q) * l); } ctx.stroke(); }
  if (z >= 9) { ctx.fillStyle = 'rgba(224,222,120,.8)'; for (let i = 0; i < 5; i++) { const u = (S.t * 0.45 + i * 0.2 + a.id * 0.13) % 1; ctx.globalAlpha = Math.sin(u * Math.PI) * 0.8; ctx.beginPath(); ctx.arc(x + Math.sin(i * 2.4 + S.t) * z * 0.3, y - u * z * 0.55, Math.max(0.7, z * 0.028), 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
  const r = clamp(z * 0.24, 6, 17), bx = x, by = y - z * 0.45 - r * 1.25 + Math.sin(S.t * 2.4 + a.id) * 1.5; ctx.fillStyle = 'rgba(32,34,10,.92)'; ctx.strokeStyle = '#d9dd62'; ctx.lineWidth = Math.max(1.2, r * 0.13); ctx.beginPath(); ctx.arc(bx, by, r, 0, TAU); ctx.fill(); ctx.stroke(); // the sign
  ctx.fillStyle = '#f4efd2'; ctx.beginPath(); ctx.roundRect(bx - r * 0.17, by - r * 0.05, r * 0.34, r * 0.6, r * 0.12); ctx.fill(); ctx.fillStyle = '#d9dd62'; ctx.beginPath(); ctx.ellipse(bx, by, r * 0.62, r * 0.56, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#4a4e14'; for (const [ox, oy] of [[-0.28, -0.16], [0.05, -0.34], [0.32, -0.14]]) { ctx.beginPath(); ctx.arc(bx + ox * r, by + oy * r, r * 0.1, 0, TAU); ctx.fill(); } ctx.restore(); }
// her card says what's wrong and what to do; a count goes out once a day while it's spreading
function sickCard(a) { const on = !!x50().quar; return `<div style="margin:6px 0;padding:8px 10px;border-radius:9px;background:rgba(200,205,70,.16);border:1px solid rgba(217,221,98,.6)"><b style="color:#e6ea7a">Sick: zombie-ant fungus</b><div style="font-size:13px;margin-top:2px">There is no cure. She has ${sickWord(sickLeft(a))} left. After that, her body can infect ants within 3 ant steps. ${on ? 'Quarantine is on, so she is kept out of the nest.' : 'Turn on Quarantine to keep her out of the nest.'}</div>${on ? '' : `<button class="btn" style="margin-top:6px;width:100%;min-height:44px" onclick="x50().quar=1;toast('Quarantine is on.');inspect(null)">Turn on Quarantine</button>`}<button class="link" onclick="openPedia('zombie')">Learn more</button></div>`; }
X50.ticks.push(() => { const X = S.x50; if (!X || X.quar || !X.zTold) return; const n = S.ants.filter(a => a.zomb && !a.dead).length; if (n < 2 || S.t - (X.zWarn || -1e9) < DAY) return; X.zWarn = S.t; toast(`${n} ants are sick with zombie-ant fungus. Look for the toadstool sign, and turn on Quarantine in Orders.`, 'bad', 'zombie', S.ants.find(a => a.zomb && !a.dead)); });
(() => { const hl = window.hoverLabel; if (hl) window.hoverLabel = function (tx, ty) { for (const a of S.ants) if (a.zomb && !a.dead && Math.abs(tx - a.px - 0.5) < 0.6 && Math.abs(ty - a.py - 0.5) < 0.6) return ['Sick ant', 'Zombie-ant fungus. Tap for what to do']; return hl.apply(this, arguments); }; })();
// an ant taken by the fungus: her jaws lock onto something, and the fungus grows out of her. No two look alike: 6 kinds of growth
// (Ophiocordyceps really does come in many shapes), 4 things to hold above ground and 4 below, and her own tilt, size and color.
const ZTINT = [['#6e5228', '#d9c48c', '#8a4a22', '#c98a4a'], ['#5a3a30', '#e0a890', '#9a3a2a', '#e88a5a'], ['#4e4a3a', '#cfd0a8', '#6a6a2e', '#b8b45a'], ['#5a4048', '#e6c8c8', '#7a2e4a', '#d07a90'], ['#3e4a44', '#b8d0c0', '#3a6a58', '#8ac0a0'], ['#6a4a1a', '#f0c860', '#b06a1a', '#ffd27a']];
const zombV = zb => Math.floor(hash(zb.x, zb.y, 67 + (Math.round(zb.t) % 97)) * 6);
function drawZombie(zb, z) {
  const x = wsx(zb.x + 0.5), y = wsy(zb.y + 0.6), g = clamp((S.t - zb.t) / (DAY * 0.4), 0.08, 1), h = hash(zb.x, zb.y, 61), h2 = hash(zb.x, zb.y, 62), v = zombV(zb), f = h2 < 0.5 ? -1 : 1, L = z * (0.74 + h * 0.18), bark = getT(zb.x, zb.y) === T.WOOD, under = zb.y >= gtop(zb.x), sx = z * 0.16, out = snowK() > 0.4 && !under;
  const [cD, cL, cB, cS] = ZTINT[(v + Math.floor(h * 3)) % 6], hold = Math.floor(hash(zb.x, zb.y, 63) * 4), th = Math.max(0.6, z * 0.022); ctx.save(); ctx.translate(x, y); ctx.scale(f, 1); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const P = (c, w, pts) => { ctx.strokeStyle = c; ctx.lineWidth = Math.max(0.8, z * w); ctx.beginPath(); ctx.moveTo(pts[0] * z, pts[1] * z); for (let i = 2; i < pts.length; i += 4) ctx.quadraticCurveTo(pts[i] * z, pts[i + 1] * z, pts[i + 2] * z, pts[i + 3] * z); ctx.stroke(); }, two = (a, b, w, pts) => { P(a, w, pts); P(b, w * 0.58, pts); }, dot = (c, px, py, r, ry = r, a = 0) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(px * z, py * z, Math.max(0.4, r * z), Math.max(0.4, ry * z), a, 0, TAU); ctx.fill(); };
  const leaf = (lx, ly, a, n) => { ctx.save(); ctx.translate(lx, ly); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(n * 0.45, -n * 0.34, n, 0); ctx.quadraticCurveTo(n * 0.45, n * 0.34, 0, 0); const gr = ctx.createLinearGradient(0, -n * 0.25, 0, n * 0.25); gr.addColorStop(0, out ? '#a89868' : '#8cc152'); gr.addColorStop(1, out ? '#6e5c3a' : '#3f7a2a'); ctx.fillStyle = gr; ctx.fill(); ctx.strokeStyle = 'rgba(25,45,12,.7)'; ctx.lineWidth = th; ctx.stroke(); ctx.strokeStyle = 'rgba(235,250,190,.55)'; ctx.lineWidth = Math.max(0.5, z * 0.016); ctx.beginPath(); ctx.moveTo(n * 0.08, 0); ctx.lineTo(n * 0.88, 0); ctx.stroke(); ctx.restore(); };
  // ---- what she's holding
  if (bark) { ctx.fillStyle = '#3a2210'; ctx.beginPath(); ctx.ellipse(-z * 0.02, z * 0.62, z * 0.13, z * 0.17, 0.2, 0, TAU); ctx.fill(); ctx.fillStyle = '#7d5230'; ctx.beginPath(); ctx.ellipse(0, z * 0.6, z * 0.08, z * 0.11, 0.2, 0, TAU); ctx.fill(); // a twig from a knot in the bark
    for (const [c, w] of [['#2e1a0c', 0.13], ['#80552f', 0.075]]) P(c, w, [0, 0.6, 0.3, 0.42, 0.3, -0.1, 0.28, -0.5, 0.46, -0.8]);
    leaf(sx + z * 0.29, -z * 0.78, -1.15, z * (0.5 + h * 0.25)); if (hold !== 1) leaf(sx + z * 0.13, -z * 0.42, -0.35, z * 0.55); if (hold > 1) leaf(z * 0.2, z * 0.36, 0.25, z * 0.5); }
  else if (under) { // in a tunnel: a root thread, a pale sprout, a mossy pebble or a cluster of little mushrooms
    if (hold === 0) { two('#4a2e18', '#b08a5a', 0.1, [0.05, 0.55, 0.3, 0.2, 0.2, -0.15, 0.12, -0.6, 0.4, -0.95]); for (const [a, b, c, d] of [[0.22, -0.1, 0.5, -0.02], [0.2, -0.45, -0.02, -0.62], [0.2, 0.25, 0.42, 0.4]]) P('#a07a4c', 0.035, [a, b, (a + c) / 2, b, c, d]); }
    else if (hold === 1) { two('#8a9a5a', '#e6eec0', 0.09, [0, 0.5, 0.26, 0.2, 0.2, -0.25, 0.14, -0.6, 0.34, -0.72]); ctx.save(); ctx.globalAlpha = 0.9; leaf(z * 0.33, -z * 0.72, -0.9, z * 0.36); leaf(z * 0.33, -z * 0.7, 0.25, z * 0.3); ctx.restore(); }
    else if (hold === 2) { dot('#4a4640', 0.16, 0.34, 0.34, 0.24); dot('#7c766a', 0.12, 0.28, 0.27, 0.16, -0.1); dot('rgba(255,255,255,.18)', 0.04, 0.21, 0.1, 0.05, -0.3); for (let i = 0; i < 7; i++) dot(i % 2 ? '#7aa84a' : '#567f34', -0.1 + i * 0.075, 0.18 - Math.sin(i / 6 * Math.PI) * 0.07, 0.06, 0.05); }
    else for (const [mx, mh, r, c] of [[0.34, 0.62, 0.15, '#c98a5a'], [0.12, 0.42, 0.12, '#dca878'], [0.5, 0.34, 0.1, '#b87a4c']]) { P('#e8dcc0', 0.06, [mx, 0.5, mx - 0.03, 0.5 - mh * 0.5, mx, 0.5 - mh]); ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(mx * z, (0.5 - mh) * z, r * z, r * 0.8 * z, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(70,35,15,.6)'; ctx.lineWidth = th; ctx.stroke(); dot('rgba(255,255,255,.35)', mx - r * 0.35, 0.5 - mh - r * 0.45, r * 0.22, r * 0.14, -0.4); } }
  else { const gy = wsy(gtop(zb.x)) - y, top = -z * (0.9 + h * 0.5), bx = -z * 0.1, w = z * 0.11; const gr = ctx.createLinearGradient(-w, 0, w * 3, 0); gr.addColorStop(0, out ? '#8a7a4c' : ['#4c8a30', '#3f7a34', '#5a8a2a', '#4a7a40'][hold]); gr.addColorStop(1, out ? '#c2b280' : ['#9ccc58', '#84bc60', '#b4cc5a', '#a0c880'][hold]);
    const blade = (o, t2, lean, k) => { ctx.beginPath(); ctx.moveTo(bx + o - w * k, gy); ctx.quadraticCurveTo(sx + o - z * 0.08, gy * 0.35, sx + o + lean, t2); ctx.quadraticCurveTo(sx + o + z * 0.14 * k, gy * 0.35, bx + o + w * 1.3 * k, gy); ctx.closePath(); ctx.fillStyle = gr; ctx.fill(); ctx.strokeStyle = 'rgba(25,45,12,.65)'; ctx.lineWidth = th; ctx.stroke(); }; // grass rooted in the ground below: one blade, two, a bent tip, or a flower stem with leaves
    if (hold === 1) blade(z * 0.2, top * 0.55, z * 0.5, 0.8); if (hold === 3) { for (const [c, q] of [['#2f5a1e', 0.1], ['#7db04a', 0.06]]) { ctx.strokeStyle = c; ctx.lineWidth = z * q; ctx.beginPath(); ctx.moveTo(bx, gy); ctx.quadraticCurveTo(sx, gy * 0.4, sx + z * 0.06, top); ctx.stroke(); } leaf(sx, -z * 0.35, -0.5, z * 0.5); leaf(sx - z * 0.02, z * 0.2, 0.3, z * 0.46); dot('#d8a0c8', 0.22, top / z, 0.1, 0.13); dot('#8a4a78', 0.22, top / z + 0.07, 0.07, 0.05); } else { blade(0, top, hold === 2 ? z * 0.62 : z * 0.34, 1); if (hold === 2) P(out ? '#8a7a4c' : '#5a8a2a', 0.07, [0.78, top / z, 0.98, top / z + 0.06, 1.0, top / z + 0.3]); } }
  // ---- the ant, her jaws locked on
  const dead = { caste: v === 4 ? 'soldier' : 'worker', id: 3 + v, enemy: false }, tilt = [-0.95, -0.6, -1.25, -0.8, -1.05, -0.4][v]; ctx.save(); ctx.translate(-z * 0.02, z * 0.08); ctx.rotate(tilt); antBody(ctx, dead, L, mixHex(shadeCol(antColor(dead), 0.8), ['#6a5a44', '#5a3020', '#57563a', '#4a3038', '#46524a', '#7a5a20'][v], 0.35 * g), 0.3); ctx.restore();
  ctx.strokeStyle = 'rgba(236,226,190,.75)'; ctx.lineWidth = th; for (let i = 0; i < 4; i++) { const a = -2.4 + i * 0.75, px = z * (-0.12 + i * 0.07), py = z * (0.2 - i * 0.12); ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + Math.cos(a) * z * 0.12, py + Math.sin(a) * z * 0.12); ctx.stroke(); } // threads at her joints
  // ---- the fungus
  const hx = 0.1, hy = -0.2, k = clamp((g - 0.4) / 0.6, 0, 1); let tip = [-0.2, hy - 0.5];
  if (v === 0) { const tx = -0.34 * g, ty = hy - 0.62 * g; two(cD, cL, 0.085, [hx, hy, hx + 0.02, ty, tx, ty]); tip = [tx * 0.65 + 0.03, ty + 0.03]; if (k) dot(cB, tip[0], tip[1], 0.1 * k, 0.075 * k, -0.2); } // one long stalk with a spore cap partway along
  else if (v === 1) { for (const [ex, ey] of [[-0.42, -0.62], [0.02, -0.95], [-0.2, -0.36]]) { const X1 = hx + (ex - hx) * g, Y1 = hy + (ey - hy) * g; two(cD, cL, 0.07, [hx, hy, hx - 0.04, Y1, X1, Y1]); if (k) { dot(cB, X1, Y1, 0.085 * k); dot(cS, X1 - 0.02, Y1 - 0.025, 0.035 * k); } } tip = [-0.2, -0.7]; } // three thin stalks, each with a round head
  else if (v === 2) { const X1 = -0.16 * g, Y1 = hy - 0.72 * g; two(cD, cL, 0.1, [hx, hy, hx + 0.02, (hy + Y1) / 2, X1, Y1]); if (k) { ctx.save(); ctx.translate(X1 * z, Y1 * z); ctx.rotate(-0.25); dot(cB, 0, -0.12 * k, 0.11 * k, 0.24 * k); for (let i = 0; i < 9; i++) dot(cS, Math.cos(i * 2.4) * 0.07 * k, -0.12 * k + (i / 8 - 0.5) * 0.36 * k, 0.018); ctx.restore(); } tip = [X1, Y1 - 0.2 * k]; } // a fat club, bumpy like a corn dog
  else if (v === 3) { const br = (bx0, by0, a, l, n) => { const X1 = bx0 + Math.cos(a) * l * g, Y1 = by0 + Math.sin(a) * l * g; two(cD, cL, 0.03 + n * 0.018, [bx0, by0, (bx0 + X1) / 2 + 0.03, (by0 + Y1) / 2, X1, Y1]); if (n) { br(X1, Y1, a - 0.5, l * 0.7, n - 1); br(X1, Y1, a + 0.55, l * 0.62, n - 1); } else if (k) dot(cS, X1, Y1, 0.035 * k); }; br(hx, hy, -1.95, 0.34, 3); tip = [-0.1, -0.95]; } // antlers that keep forking
  else if (v === 4) { for (let i = 0; i < 6; i++) { const a = -2.7 + i * 0.36, l = (0.42 + (i % 2) * 0.14) * g, ox = -0.18 + i * 0.05, oy = 0.02 - i * 0.05; two(cD, cL, 0.055, [ox, oy, ox + Math.cos(a) * l * 0.6, oy + Math.sin(a) * l * 0.4, ox + Math.cos(a) * l, oy + Math.sin(a) * l]); if (k) dot(cB, ox + Math.cos(a) * l, oy + Math.sin(a) * l, 0.045 * k, 0.06 * k, a + 1.57); } tip = [-0.35, -0.5]; } // a crest of short spikes down her back
  else { let px = hx, py = hy; const n = Math.ceil(7 * g); for (let i = 0; i < n; i++) { const a = -1.7 - i * 0.2, X1 = px + Math.cos(a) * 0.13, Y1 = py + Math.sin(a) * 0.13; two(cD, cL, 0.05, [px, py, px, py, X1, Y1]); px = X1; py = Y1; } if (k) { dot(cB, px, py, 0.17 * k, 0.1 * k, -0.4); ctx.strokeStyle = cS; ctx.lineWidth = th; ctx.beginPath(); for (let i = -2; i <= 2; i++) { ctx.moveTo((px + i * 0.05) * z, (py + 0.02) * z); ctx.lineTo((px + i * 0.06) * z, (py + 0.09 * k) * z); } ctx.stroke(); dot('rgba(255,255,255,.3)', px - 0.05, py - 0.04, 0.05 * k, 0.025 * k, -0.4); } tip = [px, py]; } // a curling stem with a little hood
  if ((v === 0 || v === 2) && k > 0.5) for (let i = 0; i < 5; i++) dot(cS, tip[0] + Math.cos(i * 1.26) * 0.055 * k, tip[1] + Math.sin(i * 1.26) * 0.04 * k, 0.014);
  if (z >= 14 && g >= 1) { ctx.fillStyle = 'rgba(240,222,165,.5)'; for (let i = 0; i < 4; i++) { const u = (S.t * 0.22 + i / 4 + h) % 1; ctx.globalAlpha = (1 - u) * 0.8; ctx.beginPath(); ctx.arc(tip[0] * z + Math.sin(i * 2 + S.t * 0.7) * z * 0.07, (tip[1] + 0.1 + u * 0.8) * z, Math.max(0.5, z * 0.018), 0, TAU); ctx.fill(); } } // spores drift down onto the ants below
  ctx.restore(); }
// tap one to learn what it is and what to do about it
(() => { const st = window.smallThingAt; window.smallThingAt = function (tx, ty) { const Z = (S.x50 && S.x50.zomb) || []; for (const q of Z) if (Math.abs(tx - q.x - 0.5) < 0.9 && ty > q.y - 0.9 && ty < q.y + 1.3) { const left = Math.max(0, DAY * 2 - (S.t - q.t)) / DAY, on = !!x50().quar;
  return { custom: 'Zombie-ant fungus', desc: `This ant was killed by a fungus that took over her body. ${left > 0 ? `It can still infect ants within 3 ant steps for about ${left < 1 ? 'a few more hours' : Math.ceil(left) + ' more days'}.` : 'It is dried out and can\'t infect anyone now.'} ${on ? 'Quarantine is on: bodies near the nest are cleared away fast.' : 'Turn on Quarantine so sick ants stay out and bodies near the nest get cleared away fast.'}`, act: [on ? 'Turn Quarantine off' : 'Turn on Quarantine', `x50().quar=${on ? 0 : 1};inspect(null);toast('Quarantine is ${on ? 'off' : 'on'}.')`], fact: 'zombie', x: q.x, y: q.y }; } return st.apply(this, arguments); }; })();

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
ART2.flicker = (c, z) => { // a northern flicker: barred brown back, spotted belly, black bib, red nape, stiff tail; it pecks into the ground
  const g = ctx, cyc = (S.t * 2.6 + (c.id % 7) * 0.13) % 1, strike = cyc < 0.18 ? Math.sin(cyc / 0.18 * Math.PI) : 0, lean = strike * 0.22, feet = z * 0.48;
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  // legs and toes (two forward, two back)
  g.strokeStyle = '#6e6a66'; g.lineWidth = Math.max(1.2, z * 0.06); for (const lx of [0.05, 0.22]) { g.beginPath(); g.moveTo(lx * z, z * 0.05); g.lineTo(lx * z + z * 0.06, feet); g.stroke(); g.lineWidth = Math.max(1, z * 0.04); g.beginPath(); g.moveTo(lx * z + z * 0.06, feet); g.lineTo(lx * z + z * 0.24, feet); g.moveTo(lx * z + z * 0.06, feet); g.lineTo(lx * z - z * 0.1, feet); g.stroke(); g.lineWidth = Math.max(1.2, z * 0.06); }
  g.rotate(-lean * 0.35); // the whole body tips forward a little on each peck
  // stiff, pointed tail braced on the ground, with yellow feather shafts
  for (let i = 0; i < 4; i++) { const a = 0.55 + i * 0.07, L = z * (0.85 - i * 0.05); g.save(); g.translate(-z * 0.62, z * 0.02); g.rotate(a);
    g.fillStyle = i % 2 ? '#2a1e16' : '#3a2a1e'; g.beginPath(); g.moveTo(0, -z * 0.07); g.lineTo(-L, -z * 0.01); g.lineTo(-L - z * 0.06, z * 0.02); g.lineTo(0, z * 0.07); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(240,200,60,.85)'; g.lineWidth = Math.max(0.7, z * 0.018); g.beginPath(); g.moveTo(0, 0); g.lineTo(-L * 0.92, z * 0.005); g.stroke(); g.restore(); }
  // white rump flash
  g.fillStyle = '#f4f0e6'; g.beginPath(); g.ellipse(-z * 0.58, -z * 0.12, z * 0.14, z * 0.1, -0.5, 0, TAU); g.fill();
  // body: buff belly with black spots
  g.save(); g.translate(0, -z * 0.32); g.rotate(-0.42);
  const bg = g.createLinearGradient(0, -z * 0.45, 0, z * 0.45); bg.addColorStop(0, '#e9d6b0'); bg.addColorStop(1, '#cdb184');
  g.fillStyle = bg; g.beginPath(); g.ellipse(0, 0, z * 0.78, z * 0.42, 0, 0, TAU); g.fill();
  g.save(); g.beginPath(); g.ellipse(0, 0, z * 0.78, z * 0.42, 0, 0, TAU); g.clip(); g.fillStyle = '#1c1612';
  for (let i = 0; i < 26; i++) { const sx = (hash(i, 3, 51) - 0.5) * z * 1.3, sy = z * (0.02 + hash(i, 4, 51) * 0.38); g.beginPath(); g.ellipse(sx, sy, z * 0.045, z * 0.05, 0, 0, TAU); g.fill(); }
  g.restore();
  // folded wing: barred brown, darker primaries with pale edges
  const wg = g.createLinearGradient(-z * 0.8, -z * 0.4, z * 0.5, z * 0.1); wg.addColorStop(0, '#6e5236'); wg.addColorStop(0.5, '#9a7a56'); wg.addColorStop(1, '#a8885e');
  g.fillStyle = wg; g.beginPath(); g.moveTo(z * 0.55, -z * 0.28); g.bezierCurveTo(z * 0.2, -z * 0.5, -z * 0.5, -z * 0.45, -z * 1.02, -z * 0.02); g.bezierCurveTo(-z * 0.55, z * 0.1, -z * 0.1, z * 0.08, z * 0.38, z * 0.02); g.closePath(); g.fill();
  g.save(); g.clip(); g.strokeStyle = '#2a1e14'; g.lineWidth = Math.max(1, z * 0.04); for (let i = 0; i < 9; i++) { const x = z * (0.45 - i * 0.15); g.beginPath(); g.moveTo(x, -z * 0.5); g.quadraticCurveTo(x - z * 0.06, -z * 0.15, x - z * 0.02, z * 0.12); g.stroke(); } g.restore();
  for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#2e2218' : '#3c2c1e'; g.beginPath(); g.moveTo(-z * (0.38 + i * 0.12), -z * (0.2 - i * 0.03)); g.quadraticCurveTo(-z * (0.75 + i * 0.07), -z * (0.12 - i * 0.04), -z * (1.0 + i * 0.01), -z * (0.0 - i * 0.015)); g.quadraticCurveTo(-z * (0.7 + i * 0.07), z * 0.02, -z * (0.34 + i * 0.12), -z * (0.08 - i * 0.03)); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(230,210,170,.6)'; g.lineWidth = Math.max(0.6, z * 0.012); g.stroke(); }
  g.restore();
  // black bib on the chest
  g.fillStyle = '#16110e'; g.beginPath(); g.ellipse(z * 0.5, -z * 0.58, z * 0.2, z * 0.08, -1.1, 0, TAU); g.fill();
  // head and neck, swinging down to peck
  g.save(); g.translate(z * 0.48, -z * 0.72); g.rotate(strike * 1.15);
  const hg = g.createRadialGradient(z * 0.2, -z * 0.32, z * 0.04, z * 0.22, -z * 0.24, z * 0.34); hg.addColorStop(0, '#e3c8a2'); hg.addColorStop(1, '#c4a47c');
  g.fillStyle = hg; g.beginPath(); g.ellipse(z * 0.22, -z * 0.24, z * 0.29, z * 0.26, -0.2, 0, TAU); g.fill(); // tan face
  g.fillStyle = '#8f8c88'; g.beginPath(); g.ellipse(z * 0.18, -z * 0.36, z * 0.26, z * 0.15, -0.2, Math.PI, 0); g.fill(); // gray cap
  g.fillStyle = '#e0302a'; g.beginPath(); g.ellipse(-z * 0.04, -z * 0.3, z * 0.09, z * 0.06, -0.6, 0, TAU); g.fill(); // red nape crescent
  g.strokeStyle = '#1a1412'; g.lineWidth = Math.max(1.2, z * 0.06); g.beginPath(); g.moveTo(z * 0.4, -z * 0.18); g.quadraticCurveTo(z * 0.3, -z * 0.06, z * 0.16, -z * 0.04); g.stroke(); // black mustache
  g.fillStyle = '#f2ead8'; g.beginPath(); g.arc(z * 0.3, -z * 0.29, z * 0.06, 0, TAU); g.fill(); g.fillStyle = '#0e0a08'; g.beginPath(); g.arc(z * 0.31, -z * 0.29, z * 0.045, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.arc(z * 0.3, -z * 0.31, z * 0.015, 0, TAU); g.fill();
  const bk = g.createLinearGradient(z * 0.45, -z * 0.3, z * 0.95, -z * 0.18); bk.addColorStop(0, '#3a3634'); bk.addColorStop(1, '#151313');
  g.fillStyle = bk; g.beginPath(); g.moveTo(z * 0.44, -z * 0.33); g.quadraticCurveTo(z * 0.75, -z * 0.3, z * 0.98, -z * 0.2); g.quadraticCurveTo(z * 0.72, -z * 0.16, z * 0.44, -z * 0.17); g.closePath(); g.fill(); // long, slightly curved beak
  g.restore();
  g.restore();
  // dirt flying where the beak strikes
  if (strike > 0.75) { g.fillStyle = '#7a5434'; for (let i = 0; i < 6; i++) { const u = (S.t * 4 + i / 6) % 1, a = -0.4 - hash(i, c.id, 52) * 2.2; g.beginPath(); g.arc(z * 1.05 + Math.cos(a) * u * z * 0.6, feet - z * 0.05 + Math.sin(a) * u * z * 0.5 + u * u * z * 0.4, z * 0.035, 0, TAU); g.fill(); } }
};
X50.ticks.push(() => {
  const X = x50(); if (X.classMode || !colonyReady(8)) return; let m = 0, mx = S.home.x; for (const k in S.mounds) { m += S.mounds[k]; }
  if (isNight() || (!MT() && (m < 30 || (season() !== 2 && season() !== 3 && R() < 0.5)))) return; // in a match it comes on its day, whoever has dug more
  X.peckAt ??= S.t + DAY * (6 + R() * 5); if (S.t < X.peckAt) return; const LV = threatLv('peck', X.peckAt); X.peckAt = S.t + DAY * (8 + R() * 6);
  let best = 0; for (const k in S.mounds) if (S.mounds[k] > best) { best = S.mounds[k]; mx = +k; }
  const c = mkCreature('flicker', mx + 1, surf(mx + 1) - 1, { found: true }); if (c) { c.until = S.t + DAY * 0.3 * lvMul(LV); c.maxHp = Math.round(c.maxHp * lvMul(LV)); c.hp = c.maxHp; threatBegin('peck', LV); }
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
ART2.rove = ART2.rove2 = (c, z) => { // an ant-nest rove beetle (like Lomechusa): short wing covers, a long ringed belly with golden hair tufts, curled up like a scorpion when exposed
  const g = ctx, ex = c.kind === 'rove2', ph = S.t * 9 + c.id, curl = ex ? 0.75 + Math.sin(S.t * 3 + c.id) * 0.08 : 0.18 + Math.sin(S.t * 2 + c.id) * 0.04;
  const base = ex ? '#8a3a1c' : '#6a3418', dark = ex ? '#4a1a0c' : '#3a1c0e', lite = ex ? '#d0743a' : '#b0602c';
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  // legs: three pairs, far side darker and behind, a scurrying tripod gait
  const legs = far => { g.strokeStyle = far ? '#2a140a' : '#3e2010'; g.lineWidth = Math.max(0.8, z * 0.035);
    for (let i = 0; i < 3; i++) { const hx = z * (0.26 - i * 0.09), sw = Math.sin(ph + i * 2.1 + (far ? Math.PI : 0)) * z * 0.05, kx = hx + (i - 1) * z * 0.08 + sw, fx = kx + (i - 1) * z * 0.07 + sw;
      g.beginPath(); g.moveTo(hx, z * 0.03); g.lineTo(kx, z * 0.12 - (far ? z * 0.02 : 0)); g.lineTo(fx, z * 0.21); g.stroke(); } };
  legs(true);
  // the abdomen: rings that curve up and back, each one a little smaller, with golden tufts at the sides
  const n = 6; let x = -z * 0.02, y = 0, ang = Math.PI; const ring = [];
  for (let i = 0; i < n; i++) { const r = z * (0.1 - i * 0.008); ang -= curl * 0.32; x += Math.cos(ang) * z * 0.095; y += Math.sin(ang) * z * 0.095 * -1; ring.push([x, y, r, ang]); }
  for (let i = n - 1; i >= 0; i--) { const [rx, ry, r, a2] = ring[i]; const gr = g.createRadialGradient(rx - r * 0.3, ry - r * 0.4, r * 0.1, rx, ry, r * 1.1); gr.addColorStop(0, lite); gr.addColorStop(0.55, base); gr.addColorStop(1, dark);
    g.fillStyle = gr; g.beginPath(); g.ellipse(rx, ry, r * 0.95, r, -a2, 0, TAU); g.fill(); g.strokeStyle = dark; g.lineWidth = Math.max(0.6, z * 0.015); g.stroke();
    if (i >= 1 && i <= 4 && z >= 8) { g.strokeStyle = 'rgba(245,200,90,.85)'; g.lineWidth = Math.max(0.6, z * 0.014); for (const s2 of [-1, 1]) { g.beginPath(); g.moveTo(rx, ry + s2 * r * 0.8); g.lineTo(rx + Math.cos(a2 + s2 * 1.2) * r * 0.7, ry - Math.sin(a2 + s2 * 1.2) * r * 0.7 + s2 * r * 0.6); g.stroke(); } } }
  // a gland at the tip, pale and shining when it curls up to warn
  const tip = ring[n - 1]; g.fillStyle = ex ? 'rgba(255,230,150,.9)' : 'rgba(220,170,110,.6)'; g.beginPath(); g.arc(tip[0] + Math.cos(tip[3]) * tip[2] * 0.7, tip[1] - Math.sin(tip[3]) * tip[2] * 0.7, Math.max(0.8, z * 0.025), 0, TAU); g.fill();
  // short wing covers (elytra) over the front of the body, with a seam and a shine
  const eg = g.createLinearGradient(0, -z * 0.14, 0, z * 0.08); eg.addColorStop(0, lite); eg.addColorStop(0.5, base); eg.addColorStop(1, dark);
  g.fillStyle = eg; g.beginPath(); g.moveTo(-z * 0.06, -z * 0.11); g.quadraticCurveTo(z * 0.08, -z * 0.16, z * 0.16, -z * 0.1); g.lineTo(z * 0.17, z * 0.06); g.quadraticCurveTo(z * 0.05, z * 0.09, -z * 0.07, z * 0.05); g.closePath(); g.fill(); g.strokeStyle = dark; g.lineWidth = Math.max(0.6, z * 0.018); g.stroke();
  g.beginPath(); g.moveTo(z * 0.05, -z * 0.14); g.lineTo(z * 0.04, z * 0.07); g.stroke();
  g.fillStyle = 'rgba(255,235,200,.35)'; g.beginPath(); g.ellipse(z * 0.06, -z * 0.09, z * 0.07, z * 0.022, -0.1, 0, TAU); g.fill();
  // pronotum (the shield behind the head)
  const pg2 = g.createRadialGradient(z * 0.24, -z * 0.06, z * 0.01, z * 0.25, -z * 0.02, z * 0.11); pg2.addColorStop(0, lite); pg2.addColorStop(1, base);
  g.fillStyle = pg2; g.beginPath(); g.ellipse(z * 0.25, -z * 0.02, z * 0.085, z * 0.095, 0, 0, TAU); g.fill(); g.strokeStyle = dark; g.stroke();
  legs(false);
  // head, eye, jaws and beaded antennae
  g.fillStyle = dark; g.beginPath(); g.ellipse(z * 0.38, -z * 0.01, z * 0.075, z * 0.068, 0, 0, TAU); g.fill();
  g.fillStyle = '#120804'; g.beginPath(); g.arc(z * 0.4, -z * 0.03, z * 0.022, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.arc(z * 0.405, -z * 0.037, Math.max(0.4, z * 0.007), 0, TAU); g.fill();
  g.strokeStyle = '#2a1206'; g.lineWidth = Math.max(0.7, z * 0.02); g.beginPath(); g.moveTo(z * 0.44, z * 0.02); g.quadraticCurveTo(z * 0.5, z * 0.03, z * 0.5, z * 0.06); g.stroke();
  const wv = Math.sin(S.t * 5 + c.id) * z * 0.02; g.strokeStyle = dark; g.lineWidth = Math.max(0.7, z * 0.018); g.beginPath(); g.moveTo(z * 0.42, -z * 0.05); g.quadraticCurveTo(z * 0.5, -z * 0.17 + wv, z * 0.6, -z * 0.15 + wv); g.stroke();
  if (z >= 10) { g.fillStyle = dark; for (let k = 1; k <= 4; k++) { const u = k / 4; g.beginPath(); g.arc(z * (0.42 + 0.18 * u), -z * (0.05 + 0.1 * Math.sin(u * 1.4)) + wv * u, Math.max(0.6, z * (0.012 + u * 0.008)), 0, TAU); g.fill(); } }
  g.restore();
};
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
