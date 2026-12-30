// upgrades.js — ten colony upgrades. Each gives a power and brings a catch, most taken from real ants.
// Unlock with research in the Upgrades screen, then switch each on or off. Two pairs are choose-one:
// Acid spray or Trap-jaws, and Night foragers or Winter fat (only one of a pair can be on at a time).
'use strict';
const UPGS = [
  { id: 'chute', name: 'Silk parachutes', cost: 60, fact: 'gliders',
    perk: 'Ants that fall, or that are high in trees and bushes with a load, float home on a silk thread. No daze, no dropped food.',
    catch: 'Floating ants draw dragonflies, which snatch ants out of the air. Two soldiers standing under the tree keep them away: plant a squad flag there. On windy days ants wait for a lull, then drift.', real: 'Gliding ants steer their falls back to the tree trunk.' },
  { id: 'raft', name: 'Flood rafts', cost: 70, fact: 'raft',
    perk: 'Flooded ants link into a floating raft instead of drowning, the queen included.',
    catch: 'Rafting ants can\'t dig or forage, and frogs pick them off the edges.', real: 'Fire ants do exactly this.' },
  { id: 'honey', name: 'Living honeypots', cost: 90, fact: 'repletes',
    perk: 'About one worker in 12 swells into living sugar storage, so the larders fill up far more slowly.',
    catch: 'Honeypots don\'t work, and raiders and anteaters go for them first. Their sugar is lost if they die.', real: 'Honeypot ants.' },
  { id: 'acid', name: 'Acid spray', cost: 100, pair: 'jaws', fact: 'formic',
    perk: 'Soldiers squirt formic acid at enemies from a few steps away.',
    catch: 'Every few shots cost a sugar, and the sour smell makes your aphids give 30% less honeydew.', real: 'Wood ants spray formic acid.' },
  { id: 'trap', name: 'Trap-jaws', cost: 100, pair: 'jaws', fact: 'trapjaw',
    perk: 'Ants snap their jaws to stun enemies, and badly hurt ants launch themselves out of danger.',
    catch: 'Those jaws grip food badly: ants carrying food move at half speed.', real: 'Trap-jaw ants have the fastest bite in the animal world.' },
  { id: 'last', name: 'Last stand', cost: 70, fact: 'exploding',
    perk: 'A soldier struck down in battle bursts and glues its attacker in place for a while.',
    catch: 'You lose that soldier every time.', real: 'The "exploding ants" of Borneo.' },
  { id: 'scent', name: 'Strong scent trails', cost: 50, fact: 'trail',
    perk: 'Trails are stronger and last longer, so foragers follow them much faster.',
    catch: 'Spiders and other hunters follow your trails, and rival raids come a day sooner.', real: 'Ants recruit nestmates with pheromone trails.' },
  { id: 'night', name: 'Night foragers', cost: 80, pair: 'clock', fact: 'nocturnal',
    perk: 'Big-eyed foragers keep full speed after dark and spot food from far away at night.',
    catch: 'Spiders come out to hunt at night, and on cold spring and autumn nights foragers still slow down.', real: 'Bull ants forage at night with huge eyes.' },
  { id: 'fat', name: 'Winter fat', cost: 80, pair: 'clock', fact: 'winter',
    perk: 'Ants stay active all winter, and the queen keeps laying and brood keep growing (at half pace).',
    catch: 'Everyone eats about 25% more all year to stay fattened up.', real: 'Ants store fat and natural antifreeze before winter.' },
  { id: 'major', name: 'Supermajors', cost: 140, fact: 'majors',
    perk: 'Giant workers carry two loads at once, and a supermajor standing in a tunnel blocks enemies from passing.',
    catch: 'Each one costs 4 extra food to raise (about three workers\' worth), and they are slow.', real: 'Big-headed ants plug the nest with their heads.' },
];
const UPG = Object.fromEntries(UPGS.map(u => [u.id, u]));
const upgOn = id => !!(S && S.upg && S.upg[id] === 2);
const upgOwn = id => !!(S && S.upg && S.upg[id] >= 1);

// new Antpedia pages
for (const f of [
  { id: 'gliders', cat: 'Body', t: 'Gliding ants', x: 'Some tree-living ants that fall off a branch don\'t just drop: they twist their bodies and steer their fall back to the trunk, landing safely and climbing home. Ants in this game use a silk thread instead, a little like spiderlings ballooning on the wind.' },
  { id: 'formic', cat: 'Body', t: 'Acid spray', x: 'Wood ants and their relatives can squirt formic acid from the tip of the abdomen, hitting an enemy from several body lengths away. The sharp smell is a warning that spreads through the nest.' },
  { id: 'trapjaw', cat: 'Body', t: 'Trap-jaws', x: 'Trap-jaw ants lock their jaws wide open and snap them shut in less than a thousandth of a second, the fastest moving body part known. Snapping against the ground can fling the ant through the air, away from danger.' },
  { id: 'exploding', cat: 'Castes', t: 'Exploding ants', x: 'In Borneo, some carpenter ant workers can burst their own body wall when attacked, spraying sticky, toxic glue over the enemy. They die doing it, but they save the colony.' },
  { id: 'nocturnal', cat: 'Senses', t: 'Night-shift ants', x: 'Australian bull ants and some other species forage at night. Their eyes are much bigger than a day ant\'s, with wide lenses that gather the dim light of the moon and stars.' },
  { id: 'majors', cat: 'Castes', t: 'Supermajors', x: 'In big-headed ants, a few workers grow into giants with huge heads and jaws. They crack hard seeds, carry heavy loads and use their heads to plug the nest entrance like a door.' },
  { id: 'dragonfly', cat: 'Neighbors', t: 'Dragonflies', x: 'Dragonflies are some of the best hunters in the insect world. They catch more than 9 out of 10 insects they chase, grabbing them in mid-air with their legs.' },
]) if (!FACT[f.id]) { FACTS.push(f); FACT[f.id] = f; }

// the dragonfly: hunts floating ants
CDEF.dragonfly = { name: 'Dragonfly', hp: 30, atk: 0, spd: 4.6, zone: 'air', fly: true, hostile: false, meat: 3, fact: 'dragonfly', desc: 'A fast flying hunter. It snatches ants that float on silk parachutes, and sometimes ants high in the trees. Two soldiers under the tree keep it away.' };
// your answer to dragonflies: soldiers standing under the landing spot (a rally flag does it) scare them off
function dflyGuarded(a) { let n = 0; for (const s of S.ants) if (!s.dead && s.caste === 'soldier' && !s.falling && Math.abs(s.px - a.px) <= 12 && s.y <= surf(s.x) + 2 && ++n >= 2) return true; return false; }
CSIZE.dragonfly = [2.4, 0];
AI.dragonfly = c => {
  if (c.leave) { c.path = [K(c.x + (c.dir || 1), c.y - 1)]; c.pi = 0; if (c.y < surf(c.x) - 45) { c.dead = true; c.gone = true; } return; }
  let tg = null, bd = 40;
  if (!(c.full > S.t)) for (const a of S.ants) {
    if (a.dead) continue;
    const air = a.falling && a.falling.chute, high = !air && a.y < surf(a.x) - 7 && tAt(a.x, a.y) === T.LEAF && R() < 0.02;
    if (!air && !high) continue;
    const d = dist(a.px, a.py, c.px, c.py); if (d < bd && !dflyGuarded(a)) { bd = d; tg = a; }
  }
  if (tg && bd < 1.6) { killAnt(tg, 'eaten'); S.fx.push({ bird: true, x: tg.px, y: tg.py, t: 0.8 }); c.full = S.t + 18; unlock('dragonfly'); if (!S.flyWarn) { S.flyWarn = 1; toast('A dragonfly snatched a parachuting ant! Tap the dragonfly to post soldiers under the tree.', 'bad', 'dragonfly', c); } }
  const to = tg ? { x: tg.px, y: tg.py } : { x: c.patrol ?? (c.patrol = S.home.x + (R() - 0.5) * 70), y: landTop(Math.round(c.patrol)) - 13 };
  if (!tg && Math.abs(c.x - to.x) < 2) c.patrol = S.home.x + (R() - 0.5) * 70;
  let dx = Math.sign(Math.round(to.x) - c.x), dy = Math.sign(Math.round(to.y) - c.y); if (!tg && R() < 0.25) dy = R() < 0.5 ? -1 : 1; if (dx) c.dir = dx;
  const nx = c.x + dx, ny = c.y + dy; if (solid(nx, ny) || getT(nx, ny) === T.WATER) { c.path = [K(c.x, c.y - 1)]; c.pi = 0; return; }
  c.path = [K(nx, ny)]; c.pi = 0;
};
function artDragonfly(c, z) {
  const fl = Math.sin(S.t * 70 + c.id), bob = Math.sin(S.t * 5 + c.id) * z * 0.06;
  ctx.translate(0, bob);
  const wing = (bx, by, ang, len, wid, far) => { // one slender wing hinged at the thorax: veins, a dark spot near the tip, a faint shimmer
    ctx.save(); ctx.translate(bx, by); ctx.rotate(ang); ctx.scale(1, -1); const L = len * z, Wd = wid * z; // leading edge toward the head
    const gr = ctx.createLinearGradient(0, 0, L, 0); gr.addColorStop(0, far ? 'rgba(170,190,210,.32)' : 'rgba(215,238,255,.42)'); gr.addColorStop(0.6, far ? 'rgba(180,200,220,.22)' : 'rgba(225,245,255,.3)'); gr.addColorStop(1, far ? 'rgba(200,210,230,.18)' : 'rgba(240,230,255,.26)');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(0, -Wd * 0.15); ctx.bezierCurveTo(L * 0.25, -Wd * 1.05, L * 0.8, -Wd * 1.15, L, -Wd * 0.35); ctx.quadraticCurveTo(L * 1.03, Wd * 0.2, L * 0.9, Wd * 0.55); ctx.bezierCurveTo(L * 0.6, Wd * 0.95, L * 0.25, Wd * 0.8, 0, Wd * 0.18); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = far ? 'rgba(60,80,100,.35)' : 'rgba(50,70,90,.6)'; ctx.lineWidth = Math.max(0.7, z * 0.012); ctx.beginPath(); ctx.moveTo(0, -Wd * 0.15); ctx.bezierCurveTo(L * 0.25, -Wd * 1.05, L * 0.8, -Wd * 1.15, L, -Wd * 0.35); ctx.stroke(); // leading edge
    ctx.lineWidth = Math.max(0.5, z * 0.006); ctx.beginPath(); ctx.moveTo(L * 0.05, 0); ctx.quadraticCurveTo(L * 0.5, -Wd * 0.25, L * 0.92, -Wd * 0.1); ctx.stroke(); // main vein
    if (z >= 14) { ctx.strokeStyle = far ? 'rgba(60,80,100,.18)' : 'rgba(60,80,100,.3)'; for (let i = 1; i < 8; i++) { const u = i / 8; ctx.beginPath(); ctx.moveTo(L * u, -Wd * (0.75 - Math.abs(u - 0.5) * 0.5)); ctx.lineTo(L * (u + 0.03), Wd * (0.6 - Math.abs(u - 0.5) * 0.4)); ctx.stroke(); } } // cross veins
    ctx.fillStyle = far ? 'rgba(40,30,30,.4)' : 'rgba(30,20,20,.75)'; ctx.beginPath(); ctx.ellipse(L * 0.84, -Wd * 0.72, L * 0.05, Wd * 0.16, -0.08, 0, TAU); ctx.fill(); // pterostigma
    ctx.restore(); };
  const beat = S.t * 46 + c.id, fore = Math.sin(beat) * 0.6, hind = Math.sin(beat + 1.9) * 0.6, up = -Math.PI * 0.5 - 0.55; // fore and hind wings beat out of step
  wing(z * 0.07, -z * 0.05, up + hind + 0.18, 0.6, 0.12, true); wing(z * 0.15, -z * 0.06, up + fore + 0.18, 0.56, 0.11, true); // the far pair, behind the body
  dflyBody(z);
  wing(z * 0.07, -z * 0.05, up + hind, 0.62, 0.13, false); wing(z * 0.15, -z * 0.06, up + fore, 0.58, 0.12, false); // the near pair, in front
}

// ---------- hooks called from the core game ----------
function upgNightSpeed(a) { if (!upgOn('night')) return 0.85; return season() !== 1 && a.y < surf(a.x) ? 0.8 : 1; }
function upgVictim(a, c) { // raiders and anteaters go for honeypots first
  if (!upgOn('honey') || !c || !(c.kind === 'raider' || c.kind === 'rmajor' || c.kind === 'anteater')) return a;
  let best = null, bd = 10; for (const r of S.ants) if (r.replete && !r.dead) { const d = dist(r.px, r.py, c.px, c.py); if (d < bd) { bd = d; best = r; } }
  if (best && best !== a && !S.potWarn) { S.potWarn = 1; toast('Raiders are going after your honeypot ants and their sugar!', 'bad', 'repletes', best); }
  return best || a;
}
function upgRaidTarget(c) {
  if (!upgOn('honey') || c.carry || R() < 0.5 || dist(c.x, c.y, S.home.x, surf(S.home.x)) > 40) return false;
  const pots = S.ants.filter(r => r.replete && !r.dead); if (!pots.length) return false;
  pots.sort((p, q) => dist(p.x, p.y, c.x, c.y) - dist(q.x, q.y, c.x, c.y));
  const r = pots[0]; if (cPathTo(c, (x, y) => Math.abs(x - r.x) <= 1 && Math.abs(y - r.y) <= 1, 2500)) { if (c.path.length > 6) c.path.length = 6; return true; }
  return false;
}
function upgDodge(a, c) { // trap-jaws: a badly hurt ant snaps itself out of reach
  if (!upgOn('trap') || a.caste === 'queen' || a.hp - c.def.atk > a.maxHp * 0.3 || R() > 0.5) return false;
  const dir = Math.sign(a.px - c.px) || (R() < 0.5 ? -1 : 1);
  for (const d of [4, 3, 2]) for (const dy of [0, -1, 1, -2]) { const x = a.x + dir * d, y = a.y + dy; if (walk(x, y, a.raft)) {
    S.upgFx.push({ snap: 1, x: a.px, y: a.py, x2: x, y2: y, t: 0.5 }); a.x = x; a.y = y; a.px = x; a.py = y; a.path = null; a.act = null; a.goal = 'Snapped away from danger'; unlock('trapjaw', 0.4); return true; } }
  return false;
}
function upgLastStand(a, c) {
  if (!upgOn('last') || a.caste !== 'soldier') return;
  c.stuck = S.t + 10; c.hp -= 20; c.lastHit = a;
  S.upgFx.push({ burst: 1, x: a.px, y: a.py, t: 1.2 }); emitCrumbs(a.x, a.y, 8, '#f2d16b'); unlock('exploding');
  if (!S.lastWarn) { S.lastWarn = 1; toast('A soldier made her last stand and glued the attacker in place!', 'fact', 'exploding', c); }
  if (c.hp <= 0 && !c.dead) creatureDie(c, a);
}
function upgTotals(tot) { // sugar held inside honeypot ants counts as stored sugar
  S.larderS = tot.s || 0; let n = 0; for (const a of S.ants) if (a.replete && !a.dead) n += a.belly || 0;
  tot.s = (tot.s || 0) + n; tot.food = (tot.food || 0) + n;
}
function upgBrain(a) {
  if (upgOn('raft') && tAt(a.x, a.y) === T.WATER && !S.sp.m.raft) { // rafting: float up and drift to dry ground, no work
    a.goal = 'Rafting'; unlock('raft', 0.3);
    if (tAt(a.x, a.y - 1) === T.WATER) { a.path = [K(a.x, a.y - 1)]; a.pi = 0; return true; }
    if (R() < 0.35) goTo(a, (x, y) => tAt(x, y) !== T.WATER && !SOLID[tAt(x, y)], null, 500);
    if (!a.path) a.act = { t: 1 };
    return true;
  }
  if (a.replete) {
    if (a.hunger < 30 && a.belly > 0) { a.belly--; a.hunger = Math.min(100, a.hunger + 45); }
    const k = K(a.x, a.y), r = roomOf(k);
    if (r === 'store' || r === 'honey' || r === 'queen') { a.goal = 'Holding sugar (' + (a.belly || 0) + ')'; a.act = { t: 3 }; return true; }
    if (goTo(a, (x, y, kk) => { const rr = roomOf(kk); return (rr === 'honey' || rr === 'store') && SOLID[tAt(x, y + 1)]; }, null, 9000)) { a.goal = 'Going to hang in the larder'; return true; }
    a.act = { t: 3 }; a.goal = 'Holding sugar (' + (a.belly || 0) + ')'; return true;
  }
  return false;
}
function spendSugar() { for (const [k, o] of S.items) if (o.s > 0) { const r = roomOf(k); if (r === 'store' || r === 'honey' || r === 'queen' || KY(k) >= surf(KX(k))) { itemTake(k, 's'); return true; } } for (const a of S.ants) if (a.replete && a.belly > 0) { a.belly--; return true; } return false; }

// ---------- once a second ----------
function upgTick() {
  if (!S || S.demo) return;
  S.upgFx ||= [];
  const hostiles = S.ents.filter(e => e.def && e.def.hostile && !e.dead);
  // parachutes: loaded ants high up jump and float home; dragonflies come while parachutes are in use
  const flies = S.ents.filter(e => e.kind === 'dragonfly' && !e.dead);
  if (upgOn('chute')) {
    for (const a of S.ants) if (!a.dead && a.carry && !a.falling && a.caste !== 'queen' && a.y < surf(a.x) - 7 && (tAt(a.x, a.y) === T.LEAF || tAt(a.x, a.y) === T.WOOD) && R() < 0.12 && chuteCalm(a)) antFall(a, Math.sign(S.home.x - a.x) || 1, 'Parachuting home');
    const floating = S.ants.filter(a => a.falling && a.falling.chute).length, want = season() === 3 || nightK() > 0.5 ? 0 : Math.min(3, 1 + Math.floor(floating / 2));
    if (flies.filter(f => !f.leave).length < want && R() < 0.06) { const x = S.home.x + (R() < 0.5 ? -1 : 1) * (30 + R() * 25); mkCreature('dragonfly', Math.round(x), surf(Math.round(x)) - 16, { found: true }); }
    else if (flies.length > want) { const f = flies.find(f => !f.leave); if (f && R() < 0.05) f.leave = true; }
  } else for (const f of flies) f.leave = true;
  // rafts: every ant can float; frogs snap up rafting ants nearby
  const rafty = upgOn('raft') || !!S.sp.m.raft;
  for (const a of S.ants) a.raft = rafty;
  if (upgOn('raft')) for (const f of S.ents) if (f.kind === 'frog' && !f.dead && !(f.cd > 0) && R() < 0.35) {
    const a = S.ants.find(a => !a.dead && a.caste !== 'queen' && tAt(a.x, a.y) === T.WATER && dist(a.px, a.py, f.px, f.py) < 9);
    if (a) { f.cd = 3; S.fx.push({ tongue: true, x: f.px, y: f.py, x2: a.px, y2: a.py, t: 0.35 }); killAnt(a, 'eaten'); }
  }
  // honeypots: keep about one in 12 workers as living storage
  const pots = S.ants.filter(a => a.replete && !a.dead);
  if (upgOn('honey')) {
    const ws = workers(), want = Math.min(8, Math.floor(ws.length / 12));
    if (pots.length < want) { const c = ws.filter(a => !a.replete && !a.carry && !a.lock && !a.falling).sort((p, q) => (q.y >= surf(q.x)) - (p.y >= surf(p.x)) || q.hunger - p.hunger)[0]; if (c) { c.replete = 1; c.belly = 0; c.goal = 'Becoming a honeypot'; if (!S.potTip) { S.potTip = 1; toast('A worker is swelling into a living honeypot. She will hold sugar for the colony.', 'fact', 'repletes', c); } } }
    else if (pots.length > want + 1) { const p = pots[0]; if (p.belly > 0) itemAdd(K(p.x, p.y), 's', p.belly); p.replete = 0; p.belly = 0; }
    for (const p of pots) { const r = roomOf(K(p.x, p.y)); if (r !== 'store' && r !== 'honey' && r !== 'queen') continue;
      if ((S.larderS || 0) < 4 && p.belly > 0) { p.belly--; itemAdd(K(p.x, p.y), 's'); continue; } // larders low: give some back
      if (p.belly < 10) for (let dx = -5; dx <= 5 && p.belly < 10; dx++) for (let dy = -3; dy <= 3; dy++) { const k = K(p.x + dx, p.y + dy); if (itemHas(k, 's') && roomOf(k) && itemTake(k, 's')) { p.belly++; break; } }
    }
  } else for (const p of pots) { if (p.belly > 0) itemAdd(K(p.x, p.y), 's', p.belly); p.replete = 0; p.belly = 0; }
  // acid spray: soldiers shoot enemies a few steps away; it costs sugar
  if (upgOn('acid') && hostiles.length) for (const a of S.ants) {
    if (a.dead || a.caste !== 'soldier' || antBusy(a)) continue;
    let c = null, bd = 3.8; for (const e of hostiles) { if (e.dead) continue; const d = dist(a.px, a.py, e.px, e.py); if (d < bd) { bd = d; c = e; } }
    if (!c) continue;
    S.acidDebt = (S.acidDebt || 0) + 0.25; if (S.acidDebt >= 1) { if (!spendSugar()) { S.acidDebt = 1; continue; } S.acidDebt -= 1; }
    c.hp -= 4; c.lastHit = a; S.upgFx.push({ acid: 1, x: a.px, y: a.py, x2: c.px, y2: c.py, t: 0.45 }); unlock('formic', 0.25);
    if (c.hp <= 0) creatureDie(c, a);
  }
  // trap-jaws: enemies being bitten get stunned now and then
  if (upgOn('trap')) for (const c of hostiles) {
    if (c.dead || c.stuck > S.t) continue;
    if (S.ants.some(a => a.target === c && dist(a.px, a.py, c.px, c.py) < 1.2 + 0.5 * csz(c)) && R() < 0.3) { c.stuck = S.t + 1.4; S.upgFx.push({ stun: 1, c, t: 1.4 }); unlock('trapjaw', 0.2); }
  }
  // strong trails: hunters sniff them out and follow them toward the nest
  if (upgOn('scent')) for (const c of hostiles) {
    if (c.dead || c.path || c.full > S.t || c.kind === 'raider' || c.kind === 'rmajor' || c.kind === 'anteater' || c.def.zone === 'pit' || c.def.zone === 'bank' || R() > 0.25) continue;
    let best = null, bd = 30; for (const [k, v] of S.pher) { if (v < 0.5) continue; const x = KX(k), y = KY(k), d = Math.abs(x - c.x) + Math.abs(y - c.y); if (d < bd && d > 2) { bd = d; best = [x, y]; } }
    if (best && cPathTo(c, (x, y) => Math.abs(x - best[0]) <= 1 && Math.abs(y - best[1]) <= 1, 2000) && c.path.length > 6) c.path.length = 6;
  }
  // night foragers: spot food far away at night; spiders come out to hunt
  if (upgOn('night') && isNight()) {
    for (const a of S.ants) if (!a.dead && a.job === 'forage' && a.y < surf(a.x) && R() < 0.3) discoverNear(a.x, a.y, 14);
    const sp = S.ents.filter(e => e.kind === 'spider' && !e.dead && Math.abs(e.x - S.home.x) < 60).length;
    if (sp < 3 && R() < 1 / 70) { const f = S.ants.find(a => !a.dead && a.job === 'forage' && a.y < surf(a.x) - 0); if (f) { const x = f.x + (R() < 0.5 ? -9 : 9); mkCreature('spider', x, surf(x) - 1, { found: true }); unlock('nocturnal', 0.5); } }
  }
  // supermajors in tunnels plug them against invaders
  S.majorBlock = new Set(); for (const a of S.ants) if (a.caste === 'major' && !a.dead && a.y > surf(a.x)) S.majorBlock.add(K(a.x, a.y));
  if (upgOn('major') && !S.majorTip && S.ants.some(a => a.caste === 'major')) { S.majorTip = 1; const m = S.ants.find(a => a.caste === 'major'); toast('Your first supermajor has hatched! She carries two loads at once.', 'good', 'majors', m); }
}

// ---------- drawing: parachutes, honeypot bellies, acid, snaps, bursts, stunned enemies ----------
function drawUpgrades(tx0, tx1, ty0, ty1) {
  if (!S) return; S.upg ||= {};
  const z = cam.z, vis = (x, y) => x >= tx0 - 2 && x <= tx1 + 2 && y >= ty0 - 3 && y <= ty1 + 2;
  for (const a of S.ants) {
    if (a.dead || a.hidden || !vis(a.px, a.py)) continue;
    if (a.falling && a.falling.chute) drawChute(a, z);
    if (a.replete && z >= 5) { // a honeypot ant: small head and thorax in front, a swollen see-through amber belly behind with its dark plates stretched apart
      const dir = Math.cos(a.ang || 0) < 0 ? 1 : -1, cx = wsx(a.px + 0.5), cy = wsy(a.py + 0.6), full = Math.min(10, a.belly || 0) / 10, r = z * (0.2 + full * 0.14), bx = cx + dir * (z * 0.12 + r * 0.95), by = cy - r * 0.15;
      ctx.save(); ctx.lineCap = 'round';
      // legs: thin, splayed under the thorax (the belly is too heavy to lift)
      ctx.strokeStyle = '#2a1a10'; ctx.lineWidth = Math.max(0.8, z * 0.035); const step = Math.sin(S.t * 6 + a.id) * z * 0.03;
      for (const k of [-1, 0, 1]) { const lx = cx - dir * k * z * 0.07; ctx.beginPath(); ctx.moveTo(lx, cy); ctx.lineTo(lx - dir * k * z * 0.12 + step * k, cy + z * 0.14); ctx.lineTo(lx - dir * k * z * 0.2, cy + z * 0.24); ctx.stroke(); }
      // the swollen belly
      const g = ctx.createRadialGradient(bx - r * 0.3, by - r * 0.35, r * 0.08, bx, by, r * 1.1); g.addColorStop(0, 'rgba(255,240,170,.97)'); g.addColorStop(0.45, 'rgba(244,176,52,.93)'); g.addColorStop(1, 'rgba(150,78,12,.95)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(bx, by, r * 1.05, r * 0.95, 0, 0, TAU); ctx.fill();
      ctx.save(); ctx.beginPath(); ctx.ellipse(bx, by, r * 1.05, r * 0.95, 0, 0, TAU); ctx.clip();
      ctx.fillStyle = 'rgba(48,28,14,.82)'; // the hard plates, now small islands on the stretched skin
      for (let i = 0; i < 4; i++) { const px = bx + dir * r * (-0.62 + i * 0.42); ctx.beginPath(); ctx.ellipse(px, by - r * 0.62, r * 0.13, r * 0.3, 0, 0, TAU); ctx.fill(); }
      ctx.fillStyle = 'rgba(255,220,120,.25)'; ctx.beginPath(); ctx.ellipse(bx + dir * r * 0.2, by + r * 0.35, r * 0.7, r * 0.35, 0, 0, TAU); ctx.fill(); // glow of the honey inside
      ctx.restore();
      ctx.strokeStyle = 'rgba(110,56,10,.55)'; ctx.lineWidth = Math.max(0.6, z * 0.02); ctx.beginPath(); ctx.ellipse(bx, by, r * 1.05, r * 0.95, 0, 0, TAU); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.ellipse(bx - dir * r * 0.3, by - r * 0.45, r * 0.32, r * 0.14, -0.4 * dir, 0, TAU); ctx.fill();
      // waist, thorax, head and antennae, drawn over the belly so the ant always reads as an ant
      const th = cx - dir * z * 0.06, hx = cx - dir * z * 0.27, hy = cy - z * 0.08;
      ctx.fillStyle = '#4a2c18'; ctx.beginPath(); ctx.arc(cx + dir * z * 0.08, cy - z * 0.02, z * 0.05, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(th, cy - z * 0.03, z * 0.13, z * 0.08, -0.15 * dir, 0, TAU); ctx.fill();
      ctx.fillStyle = '#3a2212'; ctx.beginPath(); ctx.ellipse(hx, hy, z * 0.11, z * 0.1, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,220,180,.35)'; ctx.beginPath(); ctx.arc(hx + dir * z * 0.02, hy - z * 0.04, z * 0.03, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#2a1a10'; ctx.lineWidth = Math.max(0.7, z * 0.025); const wv = Math.sin(S.t * 4 + a.id) * z * 0.03;
      ctx.beginPath(); ctx.moveTo(hx - dir * z * 0.06, hy - z * 0.06); ctx.lineTo(hx - dir * z * 0.12, hy - z * 0.2 + wv); ctx.lineTo(hx - dir * z * 0.24, hy - z * 0.2 + wv); ctx.stroke();
      ctx.restore();
    }
  }
  // the moment an ant dies: she flips onto her back and fades; swallowed ants leave a little puff
  if (S.deathFx && S.deathFx.length) { S.deathFx = S.deathFx.filter(f => (f.t += 1 / 60) < 2.6);
    for (const f of S.deathFx) { if (!vis(f.x, f.y)) continue; const x = wsx(f.x + 0.5), y = wsy(f.y + 0.75), a = 1 - f.t / 2.6;
      if (f.eaten) { ctx.fillStyle = `rgba(230,220,200,${(a * 0.6).toFixed(2)})`; for (let i = 0; i < 6; i++) { const an = i / 6 * TAU, r = z * (0.2 + f.t * 0.35); ctx.beginPath(); ctx.arc(x + Math.cos(an) * r, y - z * 0.2 + Math.sin(an) * r * 0.6 - f.t * z * 0.2, z * 0.07 * a + 0.5, 0, TAU); ctx.fill(); } continue; }
      if (z < 5) continue; ctx.save(); ctx.globalAlpha = Math.min(1, a * 1.3) * 0.85; ctx.translate(x, y - Math.min(1, f.t * 3) * z * 0.12); ctx.scale(Math.cos(f.ang) < 0 ? -1 : 1, -1); deadBody(f, z); ctx.restore(); } }
  S.upgFx = (S.upgFx || []).filter(f => (f.t -= 1 / 60) > 0);
  for (const f of S.upgFx) {
    if (f.acid) { const x = wsx(f.x + 0.5), y = wsy(f.y + 0.4), x2 = wsx(f.x2 + 0.5), y2 = wsy(f.y2 + 0.4); ctx.strokeStyle = `rgba(200,255,120,${(f.t * 1.6).toFixed(2)})`; ctx.lineWidth = Math.max(1, z * 0.05); ctx.setLineDash([z * 0.12, z * 0.1]); ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo((x + x2) / 2, Math.min(y, y2) - z * 0.6, x2, y2); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = 'rgba(200,255,120,.5)'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(x2 + (hash(i, f.x | 0, 3) - 0.5) * z * 0.6, y2 + (hash(i, 7, 3) - 0.5) * z * 0.4, z * 0.06, 0, TAU); ctx.fill(); } }
    else if (f.snap) { ctx.strokeStyle = `rgba(255,255,255,${f.t.toFixed(2)})`; ctx.lineWidth = Math.max(1, z * 0.04); ctx.beginPath(); ctx.moveTo(wsx(f.x + 0.5), wsy(f.y + 0.5)); ctx.quadraticCurveTo(wsx((f.x + f.x2) / 2 + 0.5), wsy(Math.min(f.y, f.y2) - 1.2), wsx(f.x2 + 0.5), wsy(f.y2 + 0.5)); ctx.stroke(); }
    else if (f.burst) { const x = wsx(f.x + 0.5), y = wsy(f.y + 0.5), r = z * (1.4 - f.t) * 1.2; ctx.fillStyle = `rgba(245,214,110,${(f.t * 0.6).toFixed(2)})`; ctx.beginPath(); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, rr = r * (i % 2 ? 0.55 : 1); ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); }
    else if (f.stun && f.c && !f.c.dead) { const x = wsx(f.c.px + 0.5), y = wsy(f.c.py) - z * 0.6; ctx.fillStyle = '#ffe066'; for (let i = 0; i < 3; i++) { const a = S.t * 6 + i * 2.1; ctx.font = `${Math.max(8, z * 0.4)}px sans-serif`; ctx.fillText('✦', x + Math.cos(a) * z * 0.5, y + Math.sin(a) * z * 0.15); } }
  }
  // glue under a stuck enemy; never under one that's only asleep (lairs, winter) or still undiscovered
  for (const c of S.ents) if (c.stuck > S.t && c.stuckGlue !== false && c.lair === undefined && !c.hib && vis(c.px, c.py) && !c.dead && entVisible(c) && S.upgFx.every(f => f.c !== c)) { const x = wsx(c.px + 0.5), y = wsy(c.py + 0.8); ctx.fillStyle = 'rgba(240,210,100,.55)'; ctx.beginPath(); ctx.ellipse(x, y, z * 0.9 * csz(c) * 0.5 + z * 0.3, z * 0.3, 0, 0, TAU); ctx.fill(); }
}

// a fallen ant is painted grey once per size and reused: a live filter on the big canvas made battles stutter
const DEADB = new Map();
function deadBody(f, z) { const c = f.caste === 'major' ? 'soldier' : f.caste, L = Math.max(6, Math.round(z * (c === 'soldier' ? 1.05 : 0.8) * f.big / 3) * 3), k = c + L; let b = DEADB.get(k); if (!b) { if (DEADB.size > 24) DEADB.clear(); b = document.createElement('canvas'); b.width = b.height = Math.ceil(L * 3.4 * DPR); const g = b.getContext('2d'); g.scale(DPR, DPR); g.translate(L * 1.7, L * 1.7); antBody(g, { caste: c, id: 1 }, L, '#1f1610', 0); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(70,66,62,.42)'; g.fillRect(0, 0, b.width, b.height); DEADB.set(k, b); } ctx.drawImage(b, -L * 1.7, -L * 1.7, L * 3.4, L * 3.4); }
// ---------- the Upgrades screen ----------
const UPG_ICON = {};
// the top of the screen: your research as a glowing gem plate, a lamp for each upgrade (dark, owned, switched on), and how close the next one is
function upgHead() { const n = Math.floor(S.research), own = UPGS.filter(u => upgOwn(u.id)), next = UPGS.filter(u => !upgOwn(u.id)).sort((a, b) => a.cost - b.cost)[0], onN = own.filter(u => upgOn(u.id)).length, k = next ? Math.min(1, n / next.cost) : 1;
  return `<div class="uhd"><div class="ures" role="img" aria-label="${n} research"><i class="ugl"></i><img src="${hudIcon('Research')}" alt=""><b>${n.toLocaleString('en-US')}</b></div>
    <div class="ulm" role="img" aria-label="${own.length} of ${UPGS.length} unlocked, ${onN} switched on">${UPGS.map(u => `<i class="${upgOn(u.id) ? 'on' : upgOwn(u.id) ? 'own' : ''}" title="${u.name}"></i>`).join('')}</div>
    ${next ? `<div class="unx${k >= 1 ? ' ok' : ''}" role="img" aria-label="Next: ${next.name}, ${next.cost} research">${pic('u:' + next.id)}<div><b>${next.name}</b><span class="ubar"><i style="width:${Math.round(k * 100)}%"></i><em>${Math.min(n, next.cost)} / ${next.cost}</em></span></div></div>` : ''}</div>`; }
{ const st = document.createElement('style'); st.textContent = `.uhd{display:flex;flex-wrap:wrap;align-items:center;gap:12px 16px;margin:16px 0 16px 6px}
.ures{position:relative;display:flex;align-items:center;gap:10px;height:58px;padding:0 20px 0 62px;border-radius:14px;background:linear-gradient(180deg,#6a4322,#3a2110 55%,#2a160a);box-shadow:0 0 0 2px #1c0f06,0 0 0 4px #c8923f,0 6px 14px rgba(0,0,0,.5),inset 0 2px 0 rgba(255,220,150,.28)}
.ures img{position:absolute;left:-4px;top:-5px;width:66px;height:66px;background:none!important;box-shadow:none!important;border:0!important;filter:drop-shadow(0 3px 4px rgba(0,0,0,.6))}.ures b{font:700 34px/1 Fredoka,sans-serif;color:#ffe9a8;text-shadow:0 2px 0 #4a2408,0 0 14px rgba(255,200,90,.55)}
.ugl{position:absolute;left:-14px;top:-16px;width:88px;height:88px;border-radius:50%;background:radial-gradient(circle,rgba(255,214,110,.6),rgba(255,190,70,.18) 45%,transparent 70%);animation:ugl 2.6s ease-in-out infinite}@keyframes ugl{50%{transform:scale(1.12);opacity:.65}}@media (prefers-reduced-motion:reduce){.ugl{animation:none}}
.ulm{display:flex;flex-wrap:wrap;gap:6px;padding:11px 14px;border-radius:14px;background:rgba(0,0,0,.34);box-shadow:inset 0 2px 5px rgba(0,0,0,.5),0 0 0 1px rgba(200,146,63,.35)}.ulm i{width:20px;height:20px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#5a4632,#241509);box-shadow:0 0 0 2px #7a5228}.ulm i.own{background:radial-gradient(circle at 35% 30%,#e8c98a,#8a6430)}.ulm i.on{background:radial-gradient(circle at 35% 30%,#f2ffd0,#9be04a 45%,#4f8f1e);box-shadow:0 0 0 2px #c8923f,0 0 10px 2px rgba(160,235,80,.7)}
.unx{display:flex;align-items:center;gap:10px;flex:1 1 220px;min-width:200px;max-width:360px;padding:6px 14px 6px 6px;border-radius:14px;background:rgba(0,0,0,.34);box-shadow:0 0 0 1px rgba(200,146,63,.35)}.unx>.pcx,.unx>img,.unx>canvas{width:64px!important;height:46px!important;border-radius:9px;object-fit:cover;flex:none}.unx>div{flex:1;min-width:0}.unx b{display:block;font:600 15px Fredoka,sans-serif;color:#ffd27a}.unx.ok{box-shadow:0 0 0 2px #9be04a,0 0 14px rgba(160,235,80,.35)}
.ubar{position:relative;display:block;height:17px;margin-top:3px;border-radius:9px;background:rgba(0,0,0,.5);overflow:hidden}.ubar i{position:absolute;inset:0 auto 0 0;border-radius:9px;background:linear-gradient(180deg,#ffd97a,#d8901c)}.unx.ok .ubar i{background:linear-gradient(180deg,#c6f07a,#5fa52a)}.ubar em{position:absolute;inset:0;font:700 11.5px/17px Nunito,sans-serif;text-align:center;color:#fff;text-shadow:0 1px 2px #000}
.upgs{grid-template-columns:repeat(3,1fr)!important}.uvsl{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin:20px 0 4px}
.uvs{position:relative;display:grid;grid-template-columns:1fr 1fr;border-radius:18px;overflow:hidden;background:linear-gradient(180deg,#4a2e1a,#1e110a);box-shadow:0 0 0 2px #1c0f06,0 0 0 4px #c8923f,0 8px 18px rgba(0,0,0,.5)}
.uvh{display:flex;flex-direction:column;padding:0 11px 10px;min-width:0;transition:filter .2s,background .2s;filter:saturate(.35) brightness(.62)}.uvh.on{filter:none;background:radial-gradient(ellipse 100% 70% at 50% 20%,rgba(155,224,74,.22),transparent)}.uvs.n .uvh{filter:none}.uvh+.uvo+.uvh{border-left:2px solid rgba(200,146,63,.55)}
.uvp{position:relative;display:block;margin:0 -11px 10px;height:118px;overflow:hidden}.uvp .pcx{width:100%;height:100%;object-fit:cover;object-position:50% 45%}.uvc{position:absolute;top:8px;right:8px;width:30px;height:30px;display:grid;place-items:center;border-radius:50%;background:#6cb52e;color:#fff;font:800 18px/1 Nunito,sans-serif;font-style:normal;box-shadow:0 0 0 2px #1c0f06,0 0 12px rgba(155,224,74,.8)}.uvh:first-child .uvc{right:auto;left:8px}
.uvh>b{font:700 18px/1.15 Gluten,Fredoka,sans-serif;color:#ffd968;text-align:center;margin-bottom:7px}.uvh .ug,.uvh .ub2{display:block;position:relative;padding-left:17px;margin-bottom:5px;font-size:13.5px;line-height:1.32}.uvh .ug{color:#c9f0a0}.uvh .ub2{color:#ffbfa8}.uvh .ug::before,.uvh .ub2::before{position:absolute;left:0;font-weight:800;content:'+'}.uvh .ub2::before{content:'!'}.uvh .umore{margin-top:auto;text-align:center}.uvh .umore p{text-align:left}
.uvo{position:absolute;left:50%;top:86px;z-index:2;display:grid;place-items:center;width:54px;height:54px;margin-left:-27px;border-radius:50%;font:800 20px Fredoka,sans-serif;color:#3a1f06;background:radial-gradient(circle at 38% 28%,#fff6c4,#f7c948 50%,#b87714);box-shadow:0 0 0 3px #2a1406,0 5px 12px rgba(0,0,0,.65)}
.usl{grid-column:1/-1;position:relative;display:grid;grid-template-columns:1fr 1fr;margin:2px 11px 12px;height:50px;border-radius:25px;background:#120a05;box-shadow:inset 0 3px 7px rgba(0,0,0,.8),0 0 0 2px rgba(200,146,63,.7)}.usl>i{position:absolute;top:4px;bottom:4px;left:4px;width:calc(50% - 6px);border-radius:21px;background:linear-gradient(180deg,#a5e052,#5c9e24);box-shadow:0 2px 6px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,255,255,.5);transition:left .25s cubic-bezier(.3,1.3,.5,1)}.usl.r>i{left:calc(50% + 2px)}.usl.n>i{display:none}.usl button{position:relative;z-index:1;display:flex;align-items:center;justify-content:center;min-width:0;padding:0 8px;background:none!important;box-shadow:none!important;border:0;font:700 14.5px/1.1 Nunito,sans-serif;color:#cbb690;cursor:pointer}.usl button.on{color:#16300a}.usl button.buy{color:#ffe08a}.usl button.buy:disabled{opacity:.45}.usl .ubi{width:24px;height:24px;margin:0 6px 0 0!important;background:none!important}
@media (max-width:820px){.uvsl{grid-template-columns:1fr}}@media (max-width:640px){.upgs{grid-template-columns:1fr 1fr!important}.uvp{height:96px}.uvo{top:66px;width:48px;height:48px;margin-left:-24px;font-size:18px}}
.btn .ubi{width:24px;height:24px;margin:-4px 6px -6px -4px;background:none!important;vertical-align:baseline}@media (max-width:640px){.ures{height:50px;padding:0 16px 0 54px}.ures img{width:58px;height:58px}.ures b{font-size:28px}.ulm{padding:9px 11px;gap:5px}.ulm i{width:17px;height:17px}}`; document.head.append(st); }
// the pictures are painted in upgart.js
function upgScreen() {
  S.upg ||= {};
  const card = u => {
    const st = S.upg[u.id] || 0, on = st === 2, [good, bad] = UPG_SHORT[u.id] || [u.perk, u.catch], other = u.pair && UPGS.find(o => o.pair === u.pair && o.id !== u.id);
    const btn = st === 0 ? `<button class="btn ${S.research >= u.cost ? 'sun' : 'ghost'}" ${S.research >= u.cost ? '' : 'disabled'} aria-label="Unlock ${u.name} for ${u.cost} research" onclick="buyUpg('${u.id}')"><img class="ubi" src="${hudIcon('Research')}" alt="">${u.cost}</button>`
      : `<button class="upg-sw ${on ? 'on' : ''}" role="switch" aria-checked="${on}" aria-label="${u.name}" onclick="setUpg('${u.id}', ${!on})"><i></i><span>${on ? 'On' : 'Off'}</span></button>`;
    return `<div class="pc upg ${on ? 'own' : st ? '' : S.research >= u.cost ? '' : 'dim'}" data-u="${u.id}"><span class="pp">${pic('u:' + u.id)}</span><span class="pt2"><b>${u.name}</b><span class="ug">${esc(good)}</span><span class="ub2">${esc(bad)}</span><details class="umore"><summary>More</summary><p>${esc(u.perk)}</p><p>${esc(u.catch)}</p><p><i>${esc(u.real)}</i></p></details><span class="pf">${btn}</span></span></div>`;
  };
  // two rivals share one switch, and it can only point at one of them
  const versus = (a, b) => { const st = upgOn(a.id) ? 'l' : upgOn(b.id) ? 'r' : 'n', side = (u, o) => { const [good, bad] = UPG_SHORT[u.id], on = upgOn(u.id); return `<div class="uvh${on ? ' on' : ''}" data-u="${u.id}"><span class="uvp">${pic('u:' + u.id)}${on ? '<i class="uvc">✓</i>' : ''}</span><b>${u.name}</b><span class="ug">${esc(good)}</span><span class="ub2">${esc(bad)}</span><details class="umore"><summary>More</summary><p>${esc(u.perk)}</p><p>${esc(u.catch)}</p><p><i>${esc(u.real)}</i></p></details></div>`; },
    but = (u, o) => { const own = upgOwn(u.id), on = upgOn(u.id), can = S.research >= u.cost, ask = upgAsk === u.id; return own ? `<button class="${on ? 'on' : ''}" aria-pressed="${on}" onclick="setUpg('${u.id}', ${!on})">${u.name}</button>` : `<button class="buy" ${can ? '' : 'disabled'} aria-label="Unlock ${u.name} for ${u.cost} research.${upgOn(o.id) ? ' ' + o.name + ' switches off.' : ''}" onclick="${upgOn(o.id) && !ask ? `upgAsk='${u.id}';upgRedraw()` : `buyUpg('${u.id}')`}">${ask ? `Turn off ${o.name}?` : `<img class="ubi" src="${hudIcon('Research')}" alt="">${u.cost}`}</button>`; };
    return `<div class="uvs ${st}" role="group" aria-label="${a.name} or ${b.name}, one at a time">${side(a, b)}<span class="uvo">OR</span>${side(b, a)}<div class="usl ${st}"><i></i>${but(a, b)}${but(b, a)}</div></div>`; };
  modal(`<div class="card cw upgcard">${cx()}<div class="sub">Colony upgrades</div><h2>Upgrades</h2>
    ${upgHead()}
    <div class="pcs upgs">${UPGS.filter(u => !u.pair).map(card).join('')}</div>
    <div class="uvsl">${UPGS.filter((u, i) => u.pair && UPGS.findIndex(o => o.pair === u.pair) === i).map(u => versus(u, UPGS.find(o => o.pair === u.pair && o !== u))).join('')}</div></div>`);
}
let upgAsk = ''; // the rival upgrade you tapped once: tap again to swap
function upgRedraw() { const m = $('modal'), c = document.querySelector('#modal .upgcard'), a = c ? c.scrollTop : 0, b = m ? m.scrollTop : 0; upgScreen(); const c2 = document.querySelector('#modal .upgcard'); if (c2) c2.scrollTop = a; if (m) m.scrollTop = b; }
function buyUpg(id) {
  upgAsk = '';
  S.upg ||= {}; const u = UPG[id]; if (!u || upgOwn(id) || S.research < u.cost) return;
  S.research -= u.cost; S.upg[id] = 1; setUpg(id, true);
}
function setUpg(id, on) {
  const u = UPG[id]; if (!u || !upgOwn(id)) return;
  if (on && u.pair) for (const o of UPGS) if (o.pair === u.pair && o.id !== id && upgOn(o.id)) S.upg[o.id] = 1;
  S.upg[id] = on ? 2 : 1;
  if (on && id === 'major') { S.colony.caste ||= {}; if (!S.colony.caste.major) S.colony.caste.major = 8; toast('Set how many supermajors to raise in the Jobs screen.', 'fact'); }
  if (on && u.fact) unlock(u.fact, 1);
  toast(u.name + (on ? ' switched on.' : ' switched off.'), on ? 'good' : '');
  upgTick(); updateHud(true);
  // redraw the screen without losing your place in the list
  const card = document.querySelector('#modal .upgcard'), m = $('modal'), st = card ? card.scrollTop : 0, mt = m ? m.scrollTop : 0;
  upgScreen();
  const card2 = document.querySelector('#modal .upgcard'); if (card2) card2.scrollTop = st; if (m) m.scrollTop = mt;
  const row = document.querySelector(`#modal [data-u="${id}"]`); if (row) { row.classList.add('flash'); setTimeout(() => row.classList.remove('flash'), 700); }
}
// the dock button and the once-a-second tick
(() => {
  const side = document.getElementById('side'), disc = document.getElementById('bDisc');
  if (side && !document.getElementById('bUpg')) {
    const b = document.createElement('button'); b.className = 'sbtn hidden'; b.id = 'bUpg'; b.setAttribute('aria-label', 'Upgrades');
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z"/></svg>Upgrades<span class="badge hidden" id="upgBadge">!</span>';
    b.onclick = () => { upgAsk = ''; window.upgScreen(); }; if (disc && disc.nextSibling) side.insertBefore(b, disc.nextSibling); else side.appendChild(b);
  }
  if (typeof DOCK_PRI !== 'undefined') DOCK_PRI.bUpg = 58;
  if (typeof TIPS !== 'undefined') TIPS.bUpg = 'Upgrades';
  setInterval(() => { try { const b = document.getElementById('bUpg'); if (!b || !S || S.demo) return; const on = lateOn() && uiOK('discover'); if (b.classList.contains('hidden') === on) { b.classList.toggle('hidden', !on); if (typeof layoutDock === 'function') layoutDock(); }
    const bd = document.getElementById('upgBadge'); if (bd) bd.classList.toggle('hidden', !on || !UPGS.some(u => !upgOwn(u.id) && S.research >= u.cost) || !!S.upgSeen); } catch (e) {} }, 700);
  const prev = window.upgScreen; window.upgScreen = () => { S.upgSeen = 1; prev(); };
  const o = window.colonyTick; if (typeof o === 'function') window.colonyTick = function (...a) { const r = o.apply(this, a); try { if (S && !S.demo && S.t - (S.upgT || 0) >= 1) { S.upgT = S.t; upgTick(); } } catch (e) { console.error(e); } return r; };
})();
