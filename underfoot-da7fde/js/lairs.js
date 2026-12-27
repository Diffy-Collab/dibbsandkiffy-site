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
// rock nobody can chew: say why, once in a while, instead of quietly dropping the mark
let shutT = -1e9; const denBefore = l => LAIR[l.i - 1] ? LAIR[l.i - 1].name.toLowerCase() : 'den above it';
function rockShut(k, x, y) { const den = lairRock().has(k), mz = !den && mzRock().has(k); if (!den && !mz) return false; if (performance.now() - shutT < 5000) return true; shutT = performance.now(); // one message per stroke
  const l = den && lairList().find(l => !l.open && l.shell.includes(k)); toast(l ? `This rock seals the ${LAIR[l.i].name.toLowerCase()}, and nothing can chew it. Beat the ${denBefore(l)} first and it will crack open.` : 'This stone is too hard to chew. Look for the crack that leads in.', 'bad', undefined, { x, y }); return true; }
function lairRock() { if (lairRockSet) return lairRockSet; lairRockSet = new Set(); for (const l of (S.x50 && S.x50.lairs) || []) if (!l.open) for (const k of l.shell) lairRockSet.add(k); return lairRockSet; }
function lairFill(l) { const i = l.i, D = LAIR[i], floor = l.keys.filter(k => getT(KX(k), KY(k)) === T.AIR && SOLID[getT(KX(k), KY(k) + 1)]), pick = () => floor[Math.floor(R() * floor.length)]; if (!floor.length) return false; l.ids = [];
  for (const g of D.guards) { const k = pick(), c = mkCreature(g, KX(k), KY(k), {}); c.lair = i; c.home = { x: KX(k), y: KY(k) }; c.stuck = 1e12; l.ids.push(c.id); }
  const [kind, name, hpM, atkM, big] = D.boss, k = floor.sort((p, q) => Math.abs(KX(p) - l.cx) - Math.abs(KX(q) - l.cx))[0], c = mkCreature(kind, KX(k), KY(k), {}); c.lair = i; c.lairBoss = 1; c.bossName = name; c.bossHp = hpM; c.bossAtk = atkM; c.big = big; c.hp = c.maxHp = c.hp * hpM; c.home = { x: KX(k), y: KY(k) }; c.stuck = 1e12; lairBossDef(c); l.boss = c.id; return true; }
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
    const l = { i, cx, cy, keys: [...air], shell: [...shell], open: i === 0, found: false, awake: false, cleared: false, ids: [], boss: null, nextRaid: 0, x0: Math.min(...[...air].map(KX)), x1: Math.max(...[...air].map(KX)), y0: Math.min(...[...air].map(KY)), y1: Math.max(...[...air].map(KY)) };
    lairFill(l);
    lairList().push(l); lairRockSet = null; return l; }
  return null;
}
function lairBossDef(c) { if (c.lairBoss && c.def === CDEF[c.kind]) c.def = { ...CDEF[c.kind], name: c.bossName, atk: CDEF[c.kind].atk * (c.bossAtk || 1), spd: Math.max(CDEF[c.kind].spd * 0.8, c.kind === 'rqueen' ? 0 : 0.8) }; }
const lairOf = c => c && c.lair !== undefined ? lairList()[c.lair === undefined ? -1 : lairList().findIndex(l => l.i === c.lair)] : null;
function lairWake(l, why) { if (l.awake || l.cleared) return; l.awake = true; l.nextRaid = S.t + DAY * (2 + R() * 2); for (const c of S.ents) if (c.lair === l.i && !c.dead) { c.stuck = 0; c.think = 0; }
  const D = LAIR[l.i]; toast(`You've disturbed the ${D.name.toLowerCase()}! Its guards are awake and will send hunters into your tunnels until the ${D.boss[1].toLowerCase()} falls.`, 'bad', undefined, { x: l.cx, y: l.cy });
  if (typeof chron === 'function') chron('danger', `Woke the ${D.name.toLowerCase()}`, { x: l.cx, y: l.cy }); }
// once a den is beaten, the next one opens: checked all the time, so a den can never stay locked by mistake
function lairUnlock() { for (const n of lairList()) { if (n.i === 0 || n.cracked) continue; const p = lairList().find(o => o.i === n.i - 1); if (!n.open && !(p && p.cleared)) continue; const fresh = !n.open; n.open = true; n.cracked = 1; for (const k of n.shell || []) if (getT(KX(k), KY(k)) === T.ROCK) setT(KX(k), KY(k), T.DIRT); lairRockSet = null;
  if (fresh) setTimeout(() => toast(`Deep below, the ground rumbles. The rock sealing off the ${LAIR[n.i].name.toLowerCase()} has crumbled to soil. Dig a tunnel to it to get in.`, 'fact', undefined, { x: n.cx, y: n.cy }), 1500); } }
function lairClear(l) { if (l.cleared) return; l.cleared = true; l.awake = false; const D = LAIR[l.i], first = !(S.curios && S.curios[D.relic[0]]);
  S.curios ||= {}; if (first) S.curios[D.relic[0]] = S.day + 1; addResearch(D.res); for (let i = 0; i < 10; i++) itemAdd(K(l.cx, l.cy), i % 3 ? 'p' : 'e');
  toast(`The ${D.boss[1].toLowerCase()} is beaten and the ${D.name.toLowerCase()} is yours! +${D.res} research, a ${D.relic[1].toLowerCase()} and a cache of food.`, 'good', undefined, { x: l.cx, y: l.cy });
  if (typeof chron === 'function') chron('colony', `Cleared the ${D.name.toLowerCase()}`, { x: l.cx, y: l.cy });
  for (const c of S.ents) if (c.lair === l.i && !c.dead) { c.lair = undefined; c.stuck = 0; } // any guards left behave like normal creatures now
  lairUnlock();
}
// a sealed den stays asleep, unhurt and in its own cave, whatever happened to it before
function lairSleep(l) { l.awake = false; l.nextRaid = 0; const has = new Set(l.keys); for (const c of S.ents) if (c.lair === l.i && !c.dead) { if (c.stuck < S.t + 1e9) { c.stuck = 1e12; c.path = null; c.tr = null; l.spread = 0; } c.hp = c.maxHp; c.lastHit = null; if (!has.has(K(c.x, c.y)) && c.home) { c.x = c.px = c.home.x; c.y = c.py = c.home.y; l.spread = 0; } } }
// raiders from an awake lair come up from the deep end of your tunnels
function lairRaid(l) { const D = LAIR[l.i]; let best = null; for (const a of S.ants) if (!a.dead && a.y >= surf(a.x) && (!best || a.y > best.y)) best = a; if (!best) return;
  const n = 2 + Math.floor(R() * 2) + (l.i >= 2 ? 1 : 0); for (let i = 0; i < n; i++) { const kind = D.guards[Math.floor(R() * D.guards.length)]; let x = best.x + Math.round((R() - 0.5) * 6), y = best.y; for (let t = 0; t < 20 && getT(x, y) !== T.AIR; t++) { x = best.x + Math.round((R() - 0.5) * 6); y = best.y; }
    if (getT(x, y) !== T.AIR) { x = best.x; y = best.y; } const c = mkCreature(kind, x, y, {}); c.lairRaid = l.i; }
  toast(`Hunters from the ${D.name.toLowerCase()} have come up into your deepest tunnels!`, 'bad', undefined, { x: best.x, y: best.y }); }
X50.ticks.push(() => { if (!S.home || S.demo || S.mode === 'challenge') return; const L = lairList();
  if (workers().length >= 15 && L.length < LAIR.length) { const X = x50(); if (!X.lairTry || S.t >= X.lairTry) { X.lairTry = S.t + DAY; lairPlace(L.length); } }
  // older versions could empty the spider den by mistake before anyone had even found it. Put the spiders back, unless the next den is already done with
  { const l = L[0]; if (l && l.i === 0 && !l.checked) { l.checked = 1; const n = L[1]; if (l.cleared && !l.found && !(n && (n.found || n.cleared)) && !(S.x50.call && S.x50.call.id === 'b0') && lairFill(l)) { l.cleared = l.awake = false; if (n && n.shell) { n.open = false; n.cracked = 0; for (const k of n.shell) if (getT(KX(k), KY(k)) === T.DIRT) setT(KX(k), KY(k), T.ROCK); } lairRockSet = null; } } }
  lairUnlock();
  const rock = lairRock(); if (S.chews) for (const k of [...S.chews]) if (rock.has(k)) { rockShut(k, KX(k), KY(k)); S.chews.delete(k); }
  for (const c of S.ents) if (c.lairBoss) lairBossDef(c);
  for (const l of L) {
    if (!l.found) { let s = false; for (const k of l.keys) if (seen(KX(k), KY(k))) { s = true; break; } if (!s && !l.open) for (const k of l.shell) if (seen(KX(k), KY(k))) { s = true; break; }
      if (s) { l.found = true; for (const k of l.keys) reveal(KX(k), KY(k), 1); const D = LAIR[l.i]; unlock('lairs');
        toast(l.open ? `Your ants found a ${D.name.toLowerCase()}! Its guards are asleep. Leave it alone, or attack it for its treasure, but once you do, it will fight back.` : `Your ants found a sealed ${D.name.toLowerCase()} behind solid rock. Clear the ${LAIR[l.i - 1].name.toLowerCase()} to open the way.`, 'fact', undefined, { x: l.cx, y: l.cy });
        if (typeof chron === 'function') chron('find', `Found the ${D.name.toLowerCase()}`, { x: l.cx, y: l.cy }); } }
    if (l.cleared) continue;
    if (!l.open) { const has = new Set(l.keys); if (S.ants.some(a => !a.dead && !a.enemy && has.has(K(a.x, a.y)))) { l.open = true; l.cracked = 1; lairRockSet = null; toast(`Your ants broke into the ${LAIR[l.i].name.toLowerCase()}!`, 'bad', undefined, { x: l.cx, y: l.cy }); } else { lairSleep(l); continue; } } // your ants are already inside: it's open, whatever the rock says // nothing gets in or out through solid rock, so nobody in there wakes up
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
  if (c.stuck > S.t + 1e9 && z >= 8 && c.kind !== 'centipede') { ctx.fillStyle = 'rgba(230,230,255,.7)'; ctx.font = `700 ${Math.max(8, z * 0.3)}px Nunito, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('z', x + z * 0.6 + Math.sin(S.t) * 2, y - z * 1.2 - (S.t * 6 % 10)); } }; })();
// a giant mole cricket: velvet fur, a barrel shield, short veined wings over a ringed belly, two tail feelers and toothed shovel claws.
// It walks, digs at the air while it fights, and its shield cracks and its eyes redden as it gets hurt.
function drawMole(c, x, y, z) {
  const s = z * 2.7 * (c.big || 1), flip = Math.cos(c.ang || 0) < 0 ? -1 : 1, t = S.t, id = c.id || 1, H = (a, b) => hash(a, b, 1901), asleep = c.stuck > t + 1e9, moving = !!(c.path && c.pi < c.path.length), hurt = 1 - clamp(c.hp / c.maxHp, 0, 1), fight = !asleep && !moving && c.lastHit && hurt > 0, fine = s > 26, ink = '#170c05';
  const P = (pts, f, w = 0.026, st = ink) => { ctx.beginPath(); pts.forEach((p, i) => p.length === 2 ? ctx[i ? 'lineTo' : 'moveTo'](p[0] * s, p[1] * s) : p.length === 4 ? ctx.quadraticCurveTo(p[0] * s, p[1] * s, p[2] * s, p[3] * s) : ctx.bezierCurveTo(...p.map(v => v * s))); if (f) { ctx.closePath(); ctx.fillStyle = f; ctx.fill(); } if (w) { ctx.strokeStyle = st; ctx.lineWidth = Math.max(0.7, w * s); ctx.stroke(); } };
  const E = (ex, ey, rx, ry, f, a = 0, w = 0) => { ctx.beginPath(); ctx.ellipse(ex * s, ey * s, rx * s, ry * s, a, 0, TAU); if (f) { ctx.fillStyle = f; ctx.fill(); } if (w) { ctx.strokeStyle = ink; ctx.lineWidth = Math.max(0.7, w * s); ctx.stroke(); } };
  const G = (y0, y1, ...cs) => { const g = ctx.createLinearGradient(0, y0 * s, 0, y1 * s); cs.forEach((v, i) => g.addColorStop(i / (cs.length - 1), v)); return g; };
  const hairs = (n, seed, at, col, len) => { if (!fine) return; ctx.strokeStyle = col; ctx.lineWidth = Math.max(0.5, s * 0.009); ctx.beginPath(); for (let i = 0; i < n; i++) { const [hx, hy, a] = at(H(i, seed), H(i, seed + 1)), l = len * (0.6 + H(i, seed + 2) * 0.7); ctx.moveTo(hx * s, hy * s); ctx.lineTo((hx + Math.cos(a) * l) * s, (hy + Math.sin(a) * l) * s); } ctx.stroke(); };
  // near a wall it's drawn shifted back into the cave, so it never sticks through rock
  if (c.lairBoss) { const open = d => { let n = 0; while (n < 4 && !SOLID[getT(c.x + d * (n + 1), c.y)]) n++; return n + 0.5; }, need = 3.1 * (c.big || 1), l = open(-1), r = open(1), sh = r < need && l > need ? -Math.min(need - r, l - need + 1) : l < need && r > need ? Math.min(need - l, r - need + 1) : 0; c.dsh = (c.dsh ?? sh) + (sh - (c.dsh ?? sh)) * 0.12; x += c.dsh * z; }
  const br = Math.sin(t * (asleep ? 1.1 : 2.6) + id) * 0.012, dig = asleep ? 0.12 : Math.sin(t * (fight ? 11 : 5) + id) * (fight ? 0.42 : 0.2), step = o => moving ? Math.sin(t * 9 + o) : fight ? Math.sin(t * 3 + o) * 0.25 : 0;
  ctx.save(); ctx.translate(x, y + z * 0.5 - s * 0.33); ctx.scale(flip, 1); ctx.lineJoin = ctx.lineCap = 'round';
  E(0, 0.33, 1.15, 0.1, 'rgba(0,0,0,.28)'); E(0.05, 0.325, 0.8, 0.06, 'rgba(0,0,0,.25)');
  // the two long tail feelers
  for (const d of [0, 1]) { const w = Math.sin(t * 1.9 + d * 1.7 + id) * 0.04; P([[-1.02, 0.02 + d * 0.05], [-1.2, -0.1 + d * 0.1, -1.44, -0.14 + d * 0.24 + w]], null, 0.045); P([[-1.02, 0.02 + d * 0.05], [-1.2, -0.1 + d * 0.1, -1.44, -0.14 + d * 0.24 + w]], null, 0.022, '#a8743e'); if (fine) hairs(16, 20 + d, u => { const q = 1 - u; return [-1.02 * q * q - 2.4 * q * u - 1.44 * u * u, (0.02 + d * 0.05) * q * q + 2 * (-0.1 + d * 0.1) * q * u + (-0.14 + d * 0.24 + w) * u * u, (u * 400 | 0) % 2 ? -2 : 2]; }, 'rgba(214,170,110,.55)', 0.07); }
  // walking legs: thigh, shin with spurs, hooked foot. far side first and darker
  const leg = (hx, hy, kx, ky, fx, o, far, fat) => { const m = step(o), lift = Math.max(0, moving ? Math.cos(t * 9 + o) : 0) * 0.07, K0 = [hx + kx + m * 0.05, ky - lift], F = [hx + fx + m * 0.12, 0.31 - lift], A = far ? '#4a2c14' : '#8f5c2e', B = far ? '#2c1809' : '#54310f'; const nx = -(K0[1] - hy), ny = K0[0] - hx, L = Math.hypot(nx, ny) || 1, ux = nx / L * fat, uy = ny / L * fat; P([[hx + ux, hy + uy], [(hx + K0[0]) / 2 + ux * 1.7, (hy + K0[1]) / 2 + uy * 1.7, K0[0] + ux * 0.5, K0[1] + uy * 0.5], [K0[0] - ux * 0.5, K0[1] - uy * 0.5], [(hx + K0[0]) / 2 - ux * 1.5, (hy + K0[1]) / 2 - uy * 1.5, hx - ux, hy - uy], [hx - (K0[0] - hx) * 0.3, hy - (K0[1] - hy) * 0.3, hx + ux, hy + uy]], G(-0.1, 0.3, A, B), 0.022); P([K0, F], null, 0.075); P([K0, F], null, 0.045, A); if (fine && !far) for (let i = 1; i < 4; i++) { const u = i / 4, px = K0[0] + (F[0] - K0[0]) * u, py = K0[1] + (F[1] - K0[1]) * u; P([[px, py], [px + (fx < 0 ? -0.05 : 0.05), py + 0.035]], null, 0.018, '#d8a868'); } P([F, [F[0] + (fx < 0 ? -0.05 : 0.05), 0.33], [F[0] + (fx < 0 ? -0.12 : 0.12), 0.32]], null, 0.03, far ? B : '#3a2010'); };
  leg(-0.42, 0.1, -0.24, -0.02, -0.4, 2.4, 1, 0.07); leg(-0.05, 0.12, 0.1, 0.16, 0.18, 0.6, 1, 0.05);
  // shovel claws: a thick arm, a broad toothed blade and a small thumb. The near one is drawn over the head later
  const shovel = far => { ctx.save(); ctx.translate((far ? 0.46 : 0.26) * s, (far ? 0.05 : 0.13) * s); ctx.rotate((far ? -dig * 0.9 - 0.2 : dig * 0.8) + 0.05); if (!far) ctx.scale(0.88, 0.88); const A = far ? '#6a4320' : '#c58a4c', B = far ? '#331b09' : '#5e3513', T0 = far ? '#7c6238' : '#f3dda6', T1 = far ? '#3e2a12' : '#8a5a24';
    P([[-0.02, -0.12], [0.1, -0.17, 0.22, -0.08], [0.27, 0.04, 0.18, 0.12], [0.06, 0.17, -0.04, 0.11], [-0.14, 0.0, -0.02, -0.12]], G(-0.15, 0.14, A, B)); // arm
    for (let i = 0; i < 4; i++) { const a = -0.42 + i * 0.36, ox = 0.4 + Math.cos(a) * 0.1, oy = 0.05 + Math.sin(a) * 0.15, l = 0.2 - i * 0.022, nx = -Math.sin(a) * 0.055, ny = Math.cos(a) * 0.055; P([[ox + nx, oy + ny], [ox + Math.cos(a) * l * 0.6 + nx * 0.8, oy + Math.sin(a) * l * 0.6 + ny * 0.8, ox + Math.cos(a + 0.22) * l, oy + Math.sin(a + 0.22) * l], [ox + Math.cos(a) * l * 0.5 - nx, oy + Math.sin(a) * l * 0.5 - ny, ox - nx, oy - ny]], G(oy - 0.1, oy + 0.16, T0, T1), 0.02); } // four digging teeth
    P([[0.14, -0.1], [0.3, -0.2, 0.46, -0.08], [0.56, 0.04, 0.46, 0.18], [0.32, 0.26, 0.18, 0.16], [0.1, 0.04, 0.14, -0.1]], G(-0.18, 0.24, A, B)); P([[0.2, -0.07], [0.31, -0.13, 0.42, -0.06]], null, 0.03, far ? 'rgba(200,150,90,.25)' : 'rgba(255,226,170,.6)'); P([[0.2, 0.05], [0.32, 0.12, 0.44, 0.07]], null, 0.018, 'rgba(40,18,4,.55)');
    if (!far) { hairs(16, 60, (u, v) => [0.16 + u * 0.26, 0.17 + Math.sin(u * 3.1) * 0.05, 1.2 + v * 0.7], 'rgba(226,180,116,.7)', 0.07); for (let i = 0; i < 5; i++) E(0.26 + H(i, 71) * 0.24, 0.0 + H(i, 72) * 0.14, 0.012 + H(i, 73) * 0.012, 0.01, 'rgba(58,32,14,.6)'); } // soil stuck to the blade
    ctx.restore(); };
  shovel(1);
  // belly: ringed, softer below, breathing
  const ab = [[-0.02, -0.2], [-0.3, -0.35 - br, -0.66, -0.3 - br], [-0.98, -0.22, -1.08, 0.02], [-1.0, 0.2, -0.68, 0.27 + br], [-0.3, 0.32 + br, 0, 0.2]]; P(ab, G(-0.34, 0.3, '#8a5a30', '#b98350', '#7a4b24', '#3c210c'), 0); ctx.save(); P(ab, null, 0); ctx.clip();
  for (let i = 0; i < 7; i++) { const bx = -0.2 - i * 0.125; P([[bx, -0.4], [bx - 0.09, 0, bx + 0.01, 0.4]], null, 0.03, 'rgba(38,18,6,.62)'); P([[bx - 0.035, -0.4], [bx - 0.125, 0, bx - 0.025, 0.4]], null, 0.02, 'rgba(240,196,132,.3)'); E(bx - 0.1, 0.13, 0.016, 0.024, 'rgba(24,10,2,.75)'); } // rings and breathing holes
  hairs(70, 80, (u, v) => [-0.15 - u * 0.85, -0.05 + v * 0.3, 2.3 + v * 0.4], 'rgba(228,182,120,.35)', 0.06); ctx.fillStyle = 'rgba(20,8,0,.3)'; ctx.fillRect(-1.2 * s, 0.16 * s, 1.4 * s, 0.3 * s); ctx.restore(); P(ab, null, 0.03);
  leg(-0.36, 0.1, -0.3, -0.06, -0.5, 0, 0, 0.09); 
  // wings: long hind wings rolled to a point, short veined front wings on top
  P([[-0.1, -0.24], [-0.6, -0.4, -1.2, -0.12], [-0.7, -0.2, -0.16, -0.12]], G(-0.38, -0.1, '#e6cfa2', '#94703e'), 0.02); P([[-0.2, -0.24], [-0.65, -0.32, -1.1, -0.14]], null, 0.012, 'rgba(70,40,14,.6)');
  const fw = [[0.02, -0.26], [-0.18, -0.42, -0.5, -0.36], [-0.68, -0.3, -0.72, -0.18], [-0.5, -0.02, -0.2, 0.0], [-0.02, -0.02, 0.02, -0.26]]; P(fw, G(-0.4, 0, '#dcae70', '#9a6732', '#5f3a16'), 0.026); if (fine) { ctx.save(); P(fw, null, 0); ctx.clip(); for (let i = 0; i < 5; i++) P([[0, -0.24 + i * 0.035], [-0.3, -0.4 + i * 0.09, -0.74, -0.26 + i * 0.07]], null, 0.014, 'rgba(62,32,10,.65)'); for (let i = 0; i < 6; i++) P([[-0.1 - i * 0.1, -0.4], [-0.15 - i * 0.1, -0.2, -0.08 - i * 0.1, 0]], null, 0.009, 'rgba(62,32,10,.42)'); P([[-0.04, -0.3], [-0.24, -0.37, -0.48, -0.33]], null, 0.026, 'rgba(255,236,190,.55)'); ctx.restore(); }
  leg(0.08, 0.13, 0.06, 0.2, 0.12, 3.4, 0, 0.055);
  // the shield: a velvet barrel with a pale rim
  const sh = [[-0.13, -0.26], [0.1, -0.46 - br, 0.38, -0.32], [0.56, -0.16, 0.52, 0.06], [0.42, 0.24, 0.14, 0.25], [-0.14, 0.24, -0.17, 0.0], [-0.18, -0.16, -0.13, -0.26]]; { const g = ctx.createRadialGradient(0.14 * s, -0.22 * s, 0, 0.2 * s, -0.04 * s, 0.46 * s); g.addColorStop(0, '#d29a5c'); g.addColorStop(0.35, '#94602f'); g.addColorStop(0.75, '#54300f'); g.addColorStop(1, '#2c1606'); P(sh, g, 0); } ctx.save(); P(sh, null, 0); ctx.clip();
  hairs(120, 100, (u, v) => { const px = -0.15 + u * 0.66, py = -0.36 + v * 0.58; return [px, py, 2.6 - (py + 0.1) * 1.4]; }, 'rgba(244,200,138,.3)', 0.055); hairs(60, 130, (u, v) => [-0.15 + u * 0.66, -0.1 + v * 0.34, 2.4], 'rgba(20,8,0,.35)', 0.05); P([[-0.1, -0.24], [-0.16, 0, -0.1, 0.24]], null, 0.045, 'rgba(236,190,124,.42)'); P([[0.47, -0.2], [0.54, 0, 0.42, 0.2]], null, 0.035, 'rgba(236,190,124,.35)'); E(0.14, -0.05, 0.075, 0.13, 'rgba(24,10,2,.34)', 0.15); E(0.12, -0.08, 0.05, 0.09, 'rgba(230,176,108,.25)', 0.15); // the dark heart-mark real ones have
  if (hurt > 0.3) { P([[0.2, -0.4], [0.14, -0.28], [0.24, -0.2], [0.17, -0.08]], null, 0.03, '#140802'); P([[0.24, -0.2], [0.34, -0.16]], null, 0.022, '#140802'); } if (hurt > 0.6) { P([[0.42, -0.24], [0.34, -0.06], [0.44, 0.04], [0.36, 0.18]], null, 0.03, '#140802'); P([[0.0, 0.24], [0.04, 0.1], [-0.04, 0.02]], null, 0.026, '#140802'); P([[0.21, -0.38], [0.155, -0.28], [0.25, -0.2]], null, 0.01, '#ffb070'); } ctx.restore(); P(sh, null, 0.032); P([[0.0, -0.32], [0.14, -0.4, 0.3, -0.31]], null, 0.03, 'rgba(255,230,180,.45)');
  // head: beads for eyes, feeler joints, working jaws and mouth feelers
  const hd = [[0.44, -0.18], [0.6, -0.26, 0.72, -0.13], [0.8, 0.0, 0.72, 0.13], [0.6, 0.2, 0.46, 0.14]]; for (const d of [1, 0]) { const w = Math.sin(t * 2.4 + d * 1.3 + id) * 0.05, a = [[0.66, -0.13], [0.84, -0.34 - d * 0.05, 1.04 + d * 0.04, -0.3 - d * 0.06 + w], [1.18, -0.27 + w, 1.26 + d * 0.05, -0.12 - d * 0.1 + w * 2]]; P(a, null, 0.038, d ? '#2c1808' : ink); P(a, null, 0.018, d ? '#6e4822' : '#c08a4a'); }
  const jaw = asleep ? 0 : Math.max(0, Math.sin(t * (fight ? 9 : 2.6))) * 0.05; for (const d of [1, 0]) P([[0.68, 0.06], [0.86, 0.04 + d * 0.04 - jaw * (d ? -1 : 1), 0.83, 0.17 + d * 0.02 + jaw * d], [0.76, 0.18, 0.66, 0.13]], d ? '#2a1206' : '#7a2e10', 0.02);
  P(hd, G(-0.24, 0.2, '#a8713c', '#6b4119', '#331a08'), 0.03); hairs(26, 160, (u, v) => [0.48 + u * 0.22, -0.16 + v * 0.26, 2.7], 'rgba(244,200,138,.35)', 0.045); for (const d of [0, 1]) { const w = Math.sin(t * 6 + d * 2) * 0.03; P([[0.68, 0.13], [0.78, 0.2 + w, 0.75 - d * 0.08, 0.28 + w]], null, 0.03); P([[0.68, 0.13], [0.78, 0.2 + w, 0.75 - d * 0.08, 0.28 + w]], null, 0.015, '#d8a868'); }
  if (asleep) P([[0.58, -0.05], [0.64, 0.0, 0.7, -0.05]], null, 0.026); else { if (hurt > 0.6) { const g = ctx.createRadialGradient(0.645 * s, -0.06 * s, 0, 0.645 * s, -0.06 * s, 0.17 * s); g.addColorStop(0, 'rgba(255,70,30,.6)'); g.addColorStop(1, 'rgba(255,40,10,0)'); E(0.645, -0.06, 0.17, 0.17, g); } E(0.645, -0.06, 0.06, 0.066, hurt > 0.6 ? '#a8200c' : '#0c0504', 0.2, 0.014); E(0.625, -0.085, 0.018, 0.02, 'rgba(255,255,255,.9)'); E(0.66, -0.035, 0.012, 0.01, 'rgba(255,190,130,.55)'); E(0.57, -0.155, 0.018, 0.014, '#f6d490', 0, 0.008); }
  shovel(0);
  if (fight && fine) for (let i = 0; i < 7; i++) { const u = (t * 1.7 + i / 7) % 1, a = -1.9 + H(i, 180) * 1.5; E(0.85 + Math.cos(a) * u * 0.55, 0.22 + Math.sin(a) * u * 0.5 + u * u * 0.45, 0.026 * (1 - u * 0.5), 0.02, ['#6b4424', '#8a5e34', '#3f2510'][i % 3], a); } // flying soil
  ctx.restore();
  if (c.hp < c.maxHp && z > 6) { const hy = y - s * 0.56; ctx.fillStyle = '#300'; ctx.fillRect(x - s * 0.6, hy, s * 1.2, 4); ctx.fillStyle = '#ff5b5b'; ctx.fillRect(x - s * 0.6, hy, s * 1.2 * Math.max(0, c.hp / c.maxHp), 4); }
}
// (webs, husks, banners and crystals: lairart.js)
// tapping inside a lair tells you about it
(() => { const st = window.smallThingAt; window.smallThingAt = function (tx, ty) { const L = S.x50 && S.x50.lairs; if (L) for (const l of L) { if (!l.found || tx < l.x0 - 1 || tx > l.x1 + 2 || ty < l.y0 - 1 || ty > l.y1 + 2) continue; if (!l.keys.includes(K(Math.floor(tx), Math.floor(ty))) && l.open) continue; const D = LAIR[l.i], left = S.ents.filter(c => c.lair === l.i && !c.dead && !c.lairBoss).length;
    const desc = l.cleared ? `Cleared. Your colony beat the ${D.boss[1].toLowerCase()} here.` : !l.open ? `Sealed behind solid rock. Clear the ${LAIR[l.i - 1].name.toLowerCase()} to open it.` : l.awake ? `Awake! ${left} guard${left === 1 ? '' : 's'} and the ${D.boss[1].toLowerCase()} are fighting back, and hunters come up into your tunnels every few days until the boss falls.` : `Asleep: ${left} guard${left === 1 ? '' : 's'} and a ${D.boss[1].toLowerCase()}. Leave it alone and it stays quiet. Attack anything in it and the whole lair wakes up. Beating the boss gives research, a relic and food.`;
    return { custom: D.name, desc, x: Math.floor(tx), y: Math.floor(ty) }; } return st.apply(this, arguments); }; })();
// deep lairs sit in near-total darkness, so once found their outline is drawn over the dark, like a map:
// red while awake, grey while sealed, gold once cleared
(() => { const dl = window.drawLighting; window.drawLighting = function (tx0, tx1, ty0, ty1) { const r = dl.apply(this, arguments); const L = S && S.x50 && S.x50.lairs; if (!L || !L.length || cam.z < 2) return r;
  for (const l of L) { if (!l.found || l.x1 < tx0 - 2 || l.x0 > tx1 + 2 || l.y1 < ty0 - 2 || l.y0 > ty1 + 2) continue; const z = cam.z, col = l.cleared ? '255,215,120' : !l.open ? '190,190,200' : l.awake ? '255,110,90' : '255,225,170';
    ctx.save(); ctx.setTransform(z * DPR, 0, 0, z * DPR, wsx(0) * DPR, wsy(0) * DPR); ctx.strokeStyle = `rgba(${col},${!l.open ? 0.4 : z > 13 ? 0.16 : 0.45})`; ctx.lineWidth = 2 / z; ctx.lineJoin = ctx.lineCap = 'round'; if (!l.open) ctx.setLineDash([4 / z, 3 / z]); ctx.stroke(denInfo(l).line); ctx.restore();
  }
  return r; }; })();
