// lairs.js — enemy lairs deep underground: a dungeon that gets harder the deeper you go.
// 1 Spider den (shallowest) -> 2 Centipede nest -> 3 Rival ant fortress -> 4 The deep lair (a giant mole cricket).
// Each is a set of caves with sleeping guards and a boss. Leave it alone and it stays asleep: that's the player's
// choice. The moment your ants attack anything in it, the whole lair wakes, defends itself, and sends hunters up into
// your tunnels every few days until its boss falls. Beating the boss gives research, a relic for the collection, food,
// and cracks open the rock sealing off the next lair down.
'use strict';
CDEF.mole = { name: 'Giant mole cricket', hp: 520, atk: 16, spd: 1.2, zone: 'under', hostile: true, sight: 8, meat: 40, fact: 'molecricket', desc: 'A huge digging cricket with shovel-shaped front legs. It rules the deepest caves.' };
CSIZE.mole = [3.6, 0.3];
x50fact('molecricket', 'Creatures', 'Mole crickets', 'Mole crickets dig with front legs shaped like little shovels and spend almost their whole lives underground. Males even dig tunnels shaped like a horn to make their songs louder.');
x50fact('lairs', 'Colony', 'Enemies under the ground', 'Ant nests are full of danger from below: centipedes, spiders and rival colonies all hunt underground. Real ants seal off tunnels with soil to keep them out.');
if (typeof TROPHY !== 'undefined') TROPHY.mole = ['claw', 'Mole cricket claw'];
const LAIR = [
  { id: 'spider', name: 'Spider den', depth: [45, 65], guards: ['spider', 'spider', 'jumper', 'jumper'], boss: ['spider', 'Giant wolf spider', 5, 1.8, 1.7], res: 60, relic: ['silkorb', 'Silk orb', 'A ball of spider silk as big as an ant, wound tight around something that glitters.'] },
  { id: 'centipede', name: 'Centipede nest', depth: [80, 110], guards: ['centipede', 'centipede', 'centipede'], boss: ['centipede', 'Giant centipede', 5, 1.9, 1.5], res: 100, relic: ['chitin', 'Chitin plate', 'A shining plate of centipede armor, tough as stone and light as a leaf.'] },
  { id: 'fortress', name: 'Rival ant fortress', depth: [120, 160], guards: ['raider', 'raider', 'raider', 'rmajor', 'rmajor'], boss: ['rqueen', 'Fortress queen', 3, 1.6, 1.2], res: 150, relic: ['crown', 'Queen\'s wing-crown', 'The rival queen\'s shed wings, woven into a crown by her workers.'] },
  { id: 'deep', name: 'The deep lair', depth: [190, 240], guards: ['centipede', 'spider', 'centipede', 'spider'], boss: ['mole', 'Giant mole cricket', 1, 1.6, 1], res: 250, relic: ['amber', 'Ancient amber', 'A drop of golden amber with a tiny ant inside, millions of years old.'] },
];
for (const L of LAIR) if (!CURIOS.some(c => c[0] === L.relic[0])) CURIOS.push([L.relic[0], L.relic[1], 'u', 999, 0, L.res, L.relic[2]]);
function lairList() { const X = x50(); X.lairs ||= []; return X.lairs; }
let lairRockSet = null;
function lairRock() { if (lairRockSet) return lairRockSet; lairRockSet = new Set(); for (const l of (S.x50 && S.x50.lairs) || []) if (!l.open) for (const k of l.shell) lairRockSet.add(k); return lairRockSet; }
function lairPlace(i) {
  const D = LAIR[i], H = S.home.x, side = R() < 0.5 ? -1 : 1;
  for (let tries = 0; tries < 300; tries++) { const sd = tries % 2 ? side : -side, cx = H + sd * (60 + Math.floor(R() * 190)), cy = surf(cx) + D.depth[0] + Math.floor(R() * (D.depth[1] - D.depth[0]));
    // three or four overlapping chambers make an irregular cave
    const blobs = [[cx, cy, 5 + R() * 2, 2.6 + R()]]; for (let b = 0; b < 3; b++) { const p = blobs[Math.floor(R() * blobs.length)]; blobs.push([p[0] + (R() < 0.5 ? -1 : 1) * (4 + R() * 4), p[1] + (R() - 0.5) * 3, 3 + R() * 2.5, 2 + R() * 1.2]); }
    const air = new Set(); for (const [bx, by, rx, ry] of blobs) for (let y = Math.floor(by - ry); y <= Math.ceil(by + ry); y++) for (let x = Math.floor(bx - rx); x <= Math.ceil(bx + rx); x++) { const u = (x + 0.5 - bx) / rx, v = (y + 0.5 - by) / ry; if (u * u + v * v < 1) air.add(K(x, y)); }
    const shell = new Set(); if (i > 0) for (const k of air) { const x = KX(k), y = KY(k); for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const n = K(x + dx, y + dy); if (!air.has(n)) shell.add(n); } }
    let ok = true; for (const k of [...air, ...shell]) { const x = KX(k), y = KY(k), t = getT(x, y); if (!SOLID[t] || t === T.TROOT || t === T.RWOOD || seen(x, y) || W.mods.has(k) || y >= BEDY - 4) { ok = false; break; } }
    if (!ok) continue; if (lairList().some(l => Math.abs(l.cx - cx) < 40 && Math.abs(l.cy - cy) < 30)) continue; if (S.x50.mz && S.x50.mz.some(m => Math.abs(m.x - cx) < 30 && Math.abs(m.y - cy) < 20)) continue;
    for (const k of air) setT(KX(k), KY(k), T.AIR); for (const k of shell) setT(KX(k), KY(k), T.ROCK);
    const floor = [...air].filter(k => SOLID[getT(KX(k), KY(k) + 1)]), pick = () => floor[Math.floor(R() * floor.length)];
    const l = { i, cx, cy, keys: [...air], shell: [...shell], open: i === 0, found: false, awake: false, cleared: false, ids: [], boss: null, nextRaid: 0, x0: Math.min(...[...air].map(KX)), x1: Math.max(...[...air].map(KX)), y0: Math.min(...[...air].map(KY)), y1: Math.max(...[...air].map(KY)) };
    for (const g of D.guards) { const k = pick(), c = mkCreature(g, KX(k), KY(k), {}); c.lair = i; c.home = { x: KX(k), y: KY(k) }; c.stuck = 1e12; l.ids.push(c.id); }
    { const [kind, name, hpM, atkM, big] = D.boss, k = floor.sort((p, q) => Math.abs(KX(p) - cx) - Math.abs(KX(q) - cx))[0], c = mkCreature(kind, KX(k), KY(k), {}); c.lair = i; c.lairBoss = 1; c.bossName = name; c.bossHp = hpM; c.bossAtk = atkM; c.big = big; c.hp = c.maxHp = c.hp * hpM; c.home = { x: KX(k), y: KY(k) }; c.stuck = 1e12; lairBossDef(c); l.boss = c.id; }
    lairList().push(l); lairRockSet = null; return l; }
  return null;
}
function lairBossDef(c) { if (c.lairBoss && c.def === CDEF[c.kind]) c.def = { ...CDEF[c.kind], name: c.bossName, atk: CDEF[c.kind].atk * (c.bossAtk || 1), spd: Math.max(CDEF[c.kind].spd * 0.8, c.kind === 'rqueen' ? 0 : 0.8) }; }
const lairOf = c => c && c.lair !== undefined ? lairList()[c.lair === undefined ? -1 : lairList().findIndex(l => l.i === c.lair)] : null;
function lairWake(l, why) { if (l.awake || l.cleared) return; l.awake = true; l.nextRaid = S.t + DAY * (2 + R() * 2); for (const c of S.ents) if (c.lair === l.i && !c.dead) { c.stuck = 0; c.think = 0; }
  const D = LAIR[l.i]; toast(`You've disturbed the ${D.name.toLowerCase()}! Its guards are awake and will send hunters into your tunnels until the ${D.boss[1].toLowerCase()} falls.`, 'bad', undefined, { x: l.cx, y: l.cy });
  if (typeof chron === 'function') chron('danger', `Woke the ${D.name.toLowerCase()}`, { x: l.cx, y: l.cy }); }
function lairClear(l) { if (l.cleared) return; l.cleared = true; l.awake = false; const D = LAIR[l.i], first = !(S.curios && S.curios[D.relic[0]]);
  S.curios ||= {}; if (first) S.curios[D.relic[0]] = S.day + 1; addResearch(D.res); for (let i = 0; i < 10; i++) itemAdd(K(l.cx, l.cy), i % 3 ? 'p' : 'e');
  toast(`The ${D.boss[1].toLowerCase()} is beaten and the ${D.name.toLowerCase()} is yours! +${D.res} research, a ${D.relic[1].toLowerCase()} and a cache of food.`, 'good', undefined, { x: l.cx, y: l.cy });
  if (typeof chron === 'function') chron('colony', `Cleared the ${D.name.toLowerCase()}`, { x: l.cx, y: l.cy });
  for (const c of S.ents) if (c.lair === l.i && !c.dead) { c.lair = undefined; c.stuck = 0; } // any guards left behave like normal creatures now
  const next = lairList().find(o => o.i === l.i + 1); if (next && !next.open) { next.open = true; for (const k of next.shell) setT(KX(k), KY(k), T.DIRT); lairRockSet = null; setTimeout(() => toast(`Deep below, the ground rumbles. The rock sealing off the ${LAIR[next.i].name.toLowerCase()} has cracked open.`, 'fact', undefined, { x: next.cx, y: next.cy }), 1500); }
}
// raiders from an awake lair come up from the deep end of your tunnels
function lairRaid(l) { const D = LAIR[l.i]; let best = null; for (const a of S.ants) if (!a.dead && a.y >= surf(a.x) && (!best || a.y > best.y)) best = a; if (!best) return;
  const n = 2 + Math.floor(R() * 2) + (l.i >= 2 ? 1 : 0); for (let i = 0; i < n; i++) { const kind = D.guards[Math.floor(R() * D.guards.length)]; let x = best.x + Math.round((R() - 0.5) * 6), y = best.y; for (let t = 0; t < 20 && getT(x, y) !== T.AIR; t++) { x = best.x + Math.round((R() - 0.5) * 6); y = best.y; }
    if (getT(x, y) !== T.AIR) { x = best.x; y = best.y; } const c = mkCreature(kind, x, y, {}); c.lairRaid = l.i; }
  toast(`Hunters from the ${D.name.toLowerCase()} have come up into your deepest tunnels!`, 'bad', undefined, { x: best.x, y: best.y }); }
X50.ticks.push(() => { if (!S.home || S.demo || S.mode === 'challenge') return; const L = lairList();
  if (workers().length >= 15 && L.length < LAIR.length) { const X = x50(); if (!X.lairTry || S.t >= X.lairTry) { X.lairTry = S.t + DAY; lairPlace(L.length); } }
  const rock = lairRock(); if (S.chews) for (const k of [...S.chews]) if (rock.has(k)) S.chews.delete(k);
  for (const c of S.ents) if (c.lairBoss) lairBossDef(c);
  for (const l of L) {
    if (!l.found) { let s = false; for (const k of l.keys) if (seen(KX(k), KY(k))) { s = true; break; } if (!s && !l.open) for (const k of l.shell) if (seen(KX(k), KY(k))) { s = true; break; }
      if (s) { l.found = true; for (const k of l.keys) reveal(KX(k), KY(k), 1); const D = LAIR[l.i]; unlock('lairs');
        toast(l.open ? `Your ants found a ${D.name.toLowerCase()}! Its guards are asleep. Leave it alone, or attack it for its treasure, but once you do, it will fight back.` : `Your ants found a sealed ${D.name.toLowerCase()} behind solid rock. Clear the ${LAIR[l.i - 1].name.toLowerCase()} to open the way.`, 'fact', undefined, { x: l.cx, y: l.cy });
        if (typeof chron === 'function') chron('find', `Found the ${D.name.toLowerCase()}`, { x: l.cx, y: l.cy }); } }
    if (l.cleared) continue;
    if (!l.awake) { for (const c of S.ents) if (c.lair === l.i && !c.dead && (c.hp < c.maxHp - 0.5 || (c.lastHit && c.lastHit.caste))) { lairWake(l); break; } }
    const boss = S.ents.find(c => c.id === l.boss); if (!boss || boss.dead) { lairClear(l); continue; }
    if (l.awake && S.t >= l.nextRaid) { l.nextRaid = S.t + DAY * (3 + R() * 2); lairRaid(l); }
  }
});
// guards stay home and defend it; hunters sent up hunt anything nearby
const lairAI = (c) => { const l = lairList().find(o => o.i === c.lair); if (!l || !l.awake) return; const a = nearestAnt(c.px, c.py, 9, a => dist(a.x, a.y, c.home.x, c.home.y) < 12);
  if (a && cPathTo(c, (x, y) => Math.abs(x - a.x) <= 1 && Math.abs(y - a.y) <= 1, 600)) { if (c.path.length > 6) c.path.length = 6; return; } if (c.kind !== 'rqueen') cWander(c, 3); };
const raidAI = (c) => { const a = nearestAnt(c.px, c.py, 12); if (a && cPathTo(c, (x, y) => Math.abs(x - a.x) <= 1 && Math.abs(y - a.y) <= 1, 900)) { if (c.path.length > 5) c.path.length = 5; return; } cWander(c, 8); };
for (const k of ['spider', 'jumper', 'centipede', 'raider', 'rmajor', 'rqueen', 'mole']) { const f = AI[k]; AI[k] = function (c) { if (c.lair !== undefined) return lairAI(c); if (c.lairRaid !== undefined) return raidAI(c); return f ? f.apply(this, arguments) : cWander(c); }; }
// the walls sealing off a deeper lair can't be dug or chewed until the one above is cleared
(() => { const dn = window.digNeighbor; if (dn) window.digNeighbor = function (x, y) { const k = dn.apply(this, arguments); if (k !== null && k !== undefined && lairRock().has(k)) { S.digs.delete(k); return null; } return k; }; })();
// ---------- drawing: bosses drawn bigger, the mole cricket, and a few lair details ----------
(() => { const dc = window.drawCreature; window.drawCreature = function (c, x, y, z) {
  if (c.kind === 'mole') { drawMole(c, x, y, z); return; }
  if (!c.big) return dc.apply(this, arguments); ctx.save(); ctx.translate(x, y); ctx.scale(c.big, c.big); ctx.translate(-x, -y); try { dc.apply(this, arguments); } finally { ctx.restore(); }
  if (c.stuck > S.t + 1e9 && z >= 8) { ctx.fillStyle = 'rgba(230,230,255,.7)'; ctx.font = `700 ${Math.max(8, z * 0.3)}px Nunito, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('z', x + z * 0.6 + Math.sin(S.t) * 2, y - z * 1.2 - (S.t * 6 % 10)); } }; })();
function drawMole(c, x, y, z) { // a giant mole cricket: velvety brown body, a hard shield behind the head, shovel front legs
  const s = z * 1.6 * (c.big || 1), flip = Math.cos(c.ang || 0) < 0 ? -1 : 1, dig = Math.sin(S.t * 6 + c.id) * 0.25;
  ctx.save(); ctx.translate(x, y + z * 0.3); ctx.scale(flip, 1); ctx.lineJoin = ctx.lineCap = 'round';
  ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(0, s * 0.32, s * 1.1, s * 0.14, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#3a2410'; ctx.lineWidth = Math.max(1.5, s * 0.07); for (const [ax, ay] of [[-0.3, 0.1], [-0.6, 0.12]]) { ctx.beginPath(); ctx.moveTo(s * ax, s * ay); ctx.lineTo(s * (ax - 0.25), s * 0.3); ctx.lineTo(s * (ax - 0.4), s * 0.32); ctx.stroke(); } // back legs
  const bg = ctx.createLinearGradient(0, -s * 0.35, 0, s * 0.3); bg.addColorStop(0, '#a07850'); bg.addColorStop(1, '#4a3018'); ctx.fillStyle = bg;
  ctx.beginPath(); ctx.ellipse(-s * 0.45, 0, s * 0.62, s * 0.3, 0.05, 0, TAU); ctx.fill(); ctx.strokeStyle = '#2a1808'; ctx.lineWidth = Math.max(1, s * 0.03); ctx.stroke(); // abdomen
  ctx.strokeStyle = 'rgba(40,24,8,.5)'; for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.ellipse(-s * 0.45 - s * 0.5 + i * s * 0.22, 0, s * 0.05, s * 0.27, 0, -1.2, 1.2); ctx.stroke(); }
  ctx.fillStyle = '#c8a878'; ctx.beginPath(); ctx.ellipse(-s * 0.55, -s * 0.12, s * 0.35, s * 0.08, 0.1, 0, TAU); ctx.globalAlpha = 0.5; ctx.fill(); ctx.globalAlpha = 1; // folded wings
  const sg = ctx.createRadialGradient(s * 0.15, -s * 0.1, 0, s * 0.2, 0, s * 0.35); sg.addColorStop(0, '#8a6038'); sg.addColorStop(1, '#3a2410'); ctx.fillStyle = sg;
  ctx.beginPath(); ctx.ellipse(s * 0.22, -s * 0.02, s * 0.32, s * 0.26, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#1a1008'; ctx.stroke(); // the shield
  ctx.fillStyle = '#4a3018'; ctx.beginPath(); ctx.ellipse(s * 0.55, s * 0.02, s * 0.14, s * 0.12, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#100808'; ctx.beginPath(); ctx.arc(s * 0.6, -s * 0.03, s * 0.035, 0, TAU); ctx.fill(); // head and eye
  ctx.strokeStyle = '#5a3a1a'; ctx.lineWidth = Math.max(0.8, s * 0.015); ctx.beginPath(); ctx.moveTo(s * 0.65, -s * 0.05); ctx.quadraticCurveTo(s * 0.95, -s * 0.3, s * 1.15, -s * 0.2); ctx.stroke(); // feeler
  ctx.save(); ctx.translate(s * 0.45, s * 0.12); ctx.rotate(dig); ctx.fillStyle = '#6a4420'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(s * 0.3, s * 0.12); ctx.lineTo(s * 0.42, s * 0.04); for (let i = 0; i < 4; i++) { ctx.lineTo(s * (0.46 + i * 0.02), s * (0.1 + i * 0.06)); ctx.lineTo(s * (0.38 + i * 0.02), s * (0.12 + i * 0.06)); } ctx.lineTo(s * 0.2, s * 0.3); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#2a1808'; ctx.lineWidth = Math.max(1, s * 0.025); ctx.stroke(); ctx.restore(); // shovel leg
  ctx.restore();
  if (c.hp < c.maxHp && z > 6) { const hy = y - s * 0.5; ctx.fillStyle = '#300'; ctx.fillRect(x - s * 0.6, hy, s * 1.2, 4); ctx.fillStyle = '#ff5b5b'; ctx.fillRect(x - s * 0.6, hy, s * 1.2 * Math.max(0, c.hp / c.maxHp), 4); }
}
X50.draws.push((tx0, tx1, ty0, ty1) => { const L = S.x50 && S.x50.lairs; if (!L || !L.length || cam.z < 5) return; const z = cam.z;
  for (const l of L) { if (!l.found || l.x1 < tx0 - 2 || l.x0 > tx1 + 2 || l.y1 < ty0 - 2 || l.y0 > ty1 + 2) continue; ctx.save(); ctx.lineCap = 'round';
    if (l.i === 0) { ctx.strokeStyle = 'rgba(240,240,250,.35)'; ctx.lineWidth = Math.max(0.6, z * 0.02); for (let n = 0; n < 6; n++) { const k = l.keys[Math.floor(hash(n, l.cx, 31) * l.keys.length)], x = KX(k), y = KY(k); const cx = wsx(x + 0.5), cy = wsy(y + 0.5), r = z * (1 + hash(n, 2, 32)); for (let s = 0; s < 6; s++) { const a = s / 6 * TAU; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); ctx.stroke(); } for (let ring = 1; ring <= 3; ring++) { ctx.beginPath(); for (let s = 0; s <= 6; s++) { const a = s / 6 * TAU; ctx.lineTo(cx + Math.cos(a) * r * ring / 3, cy + Math.sin(a) * r * ring / 3); } ctx.stroke(); } } } // cobwebs
    else if (l.i === 1) { ctx.fillStyle = 'rgba(200,150,90,.35)'; for (let n = 0; n < 8; n++) { const k = l.keys[Math.floor(hash(n, l.cx, 33) * l.keys.length)]; if (SOLID[getT(KX(k), KY(k) + 1)]) { ctx.beginPath(); ctx.ellipse(wsx(KX(k) + 0.5), wsy(KY(k) + 1) - z * 0.06, z * 0.4, z * 0.06, 0, 0, TAU); ctx.fill(); } } } // shed husks
    else if (l.i === 2) { ctx.fillStyle = 'rgba(160,40,30,.5)'; const k = l.keys.slice().sort((p, q) => KY(p) - KY(q))[0], x = wsx(KX(k) + 0.5), y = wsy(KY(k)); ctx.beginPath(); ctx.moveTo(x - z * 0.3, y); ctx.lineTo(x + z * 0.3, y); ctx.lineTo(x + z * 0.3, y + z * 0.7); ctx.lineTo(x, y + z * 0.5); ctx.lineTo(x - z * 0.3, y + z * 0.7); ctx.fill(); } // the fortress banner
    else { const gl = ctx.createRadialGradient(wsx(l.cx), wsy(l.cy), 0, wsx(l.cx), wsy(l.cy), z * 6); gl.addColorStop(0, 'rgba(255,180,60,.14)'); gl.addColorStop(1, 'rgba(255,180,60,0)'); ctx.fillStyle = gl; ctx.fillRect(wsx(l.cx) - z * 6, wsy(l.cy) - z * 6, z * 12, z * 12); } // amber glow
    ctx.restore(); }
});
// tapping inside a lair tells you about it
(() => { const st = window.smallThingAt; window.smallThingAt = function (tx, ty) { const L = S.x50 && S.x50.lairs; if (L) for (const l of L) { if (!l.found || tx < l.x0 - 1 || tx > l.x1 + 2 || ty < l.y0 - 1 || ty > l.y1 + 2) continue; if (!l.keys.includes(K(Math.floor(tx), Math.floor(ty))) && l.open) continue; const D = LAIR[l.i], left = S.ents.filter(c => c.lair === l.i && !c.dead && !c.lairBoss).length;
    const desc = l.cleared ? `Cleared. Your colony beat the ${D.boss[1].toLowerCase()} here.` : !l.open ? `Sealed behind solid rock. Clear the ${LAIR[l.i - 1].name.toLowerCase()} to open it.` : l.awake ? `Awake! ${left} guard${left === 1 ? '' : 's'} and the ${D.boss[1].toLowerCase()} are fighting back, and hunters come up into your tunnels every few days until the boss falls.` : `Asleep: ${left} guard${left === 1 ? '' : 's'} and a ${D.boss[1].toLowerCase()}. Leave it alone and it stays quiet. Attack anything in it and the whole lair wakes up. Beating the boss gives research, a relic and food.`;
    return { custom: D.name, desc, x: Math.floor(tx), y: Math.floor(ty) }; } return st.apply(this, arguments); }; })();
// deep lairs sit in near-total darkness, so once found their outline and name are drawn over the dark, like a map:
// red while awake, grey while sealed, gold once cleared
const lairLines = new Map();
function lairLine(l) { let o = lairLines.get(l); if (o) return o; const inside = new Set(l.keys), p = new Path2D(), v = (x, y) => inside.has(K(x, y)) ? 1 : 0;
  for (let y = l.y0 - 1; y <= l.y1; y++) for (let x = l.x0 - 1; x <= l.x1; x++) { const a = v(x, y), b = v(x + 1, y), c = v(x + 1, y + 1), d = v(x, y + 1), n = a * 8 + b * 4 + c * 2 + d; if (!n || n === 15) continue;
    const T_ = [x + 1, y + 0.5], R_ = [x + 1.5, y + 1], B_ = [x + 1, y + 1.5], L_ = [x + 0.5, y + 1], seg = (P, Q) => { p.moveTo(P[0], P[1]); p.lineTo(Q[0], Q[1]); };
    switch (n) { case 1: case 14: seg(L_, B_); break; case 2: case 13: seg(B_, R_); break; case 3: case 12: seg(L_, R_); break; case 4: case 11: seg(T_, R_); break; case 5: seg(L_, T_); seg(B_, R_); break; case 6: case 9: seg(T_, B_); break; case 7: case 8: seg(L_, T_); break; case 10: seg(T_, R_); seg(L_, B_); break; } }
  o = p; lairLines.set(l, o); return o; }
(() => { const dl = window.drawLighting; window.drawLighting = function (tx0, tx1, ty0, ty1) { const r = dl.apply(this, arguments); const L = S && S.x50 && S.x50.lairs; if (!L || !L.length || cam.z < 2) return r;
  for (const l of L) { if (!l.found || l.x1 < tx0 - 2 || l.x0 > tx1 + 2 || l.y1 < ty0 - 2 || l.y0 > ty1 + 2) continue; const z = cam.z, col = l.cleared ? '255,215,120' : !l.open ? '190,190,200' : l.awake ? '255,110,90' : '255,225,170';
    ctx.save(); ctx.setTransform(z * DPR, 0, 0, z * DPR, wsx(0) * DPR, wsy(0) * DPR); ctx.strokeStyle = `rgba(${col},.5)`; ctx.lineWidth = 2 / z; ctx.lineJoin = ctx.lineCap = 'round'; if (!l.open) ctx.setLineDash([4 / z, 3 / z]); ctx.stroke(lairLine(l)); ctx.restore();
    if (z >= 5) { const D = LAIR[l.i], t = D.name + (l.cleared ? ' (cleared)' : !l.open ? ' (sealed)' : l.awake ? ' (awake!)' : ' (asleep)'), x = wsx(l.cx + 0.5), y = wsy(l.y0) - 8; ctx.save(); ctx.font = '700 11px Nunito, sans-serif'; const w = ctx.measureText(t).width + 16;
      ctx.fillStyle = 'rgba(30,18,8,.85)'; ctx.beginPath(); ctx.roundRect(x - w / 2, y - 10, w, 18, 6); ctx.fill(); ctx.strokeStyle = `rgba(${col},.8)`; ctx.lineWidth = 1.2; ctx.stroke(); ctx.fillStyle = `rgb(${col})`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t, x, y); ctx.restore(); } }
  return r; }; })();
