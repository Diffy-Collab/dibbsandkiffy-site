// bees.js — every bee is a little person with an age, a job and a plan. Jobs shift with age, like in a real hive.
'use strict';
const WALK = 40, FLY = 150;
function addBee(k, age = 0, x, y) {
  const b = { id: S.nid++, k, age, life: k === 'q' ? 130 : (k === 'd' ? 7 : 8.2) * mod('life') * (0.86 + R() * 0.28), hp: k === 'q' ? 80 : 20, x: x ?? S.heart.x + (R() - 0.5) * 60, y: y ?? S.heart.y + (R() - 0.5) * 60, a: R() * TAU, role: 1, wp: [], tm: R(), next: 'think', out: false, ld: null, trips: 0, hue: R() };
  if (k === 'w') b.nm = BNAMES[b.id % BNAMES.length]; S.bees.push(b); return b;
}
function killBee(b, why, quiet) {
  if (b.dead) return; b.dead = 1; if (b.k === 'q' && !quiet) { S.stats.queens = (S.stats.queens || 0) + 1; say('The queen has died', 'bad', { x: b.x, y: b.y }); }
  if (why !== 'left') { inc('died'); if (S.threat && why !== 'age') S.threat.lost++; if (why === 'fight' || why === 'eaten') inc('fallen'); fx(b.out ? 'fall' : 'fade', b.x, b.y, { k: b.k, a: b.a }); }
}
const isAdult = b => b.k === 'w' && !b.dead;

// ---------- who does what ----------
// Demand is worked out from the hive, then the player's wish (0 to 4, 2 is normal) scales it. The youngest bees fill the first jobs.
function assignRoles() {
  const W = S.bees.filter(isAdult).sort((a, b) => a.age - b.age), n = W.length, T = S.T, D = [0, 0, 0, 0, 0, 0]; if (!n) return;
  const cold = season() === 3 || !canFly();
  D[0] = 0.5 + T.dirty / 5 + T.moth / 2 + S.mite / 30; D[1] = 1 + T.larva / 3.6 + T.egg * 0.04; D[2] = T.plan ? Math.min(n * 0.22, 2 + T.plan / 4) * (S.wax > 1.5 ? 1 : T.stock > 7 + n * 0.4 ? 1 : T.stock > 5 + n * 0.25 ? 0.4 : 0) : 0;
  D[3] = 1 + T.unripe / 5 + S.queue.length / 2; D[4] = S.tier < 1 ? 0.6 : 1 + n * 0.03 + (S.threat && THREATS[S.threat.k].combat ? 3 + n * 0.05 : 0); D[5] = Math.max(2, n * (cold ? 0.3 : 0.42));
  let sum = 0; for (let i = 0; i < 6; i++) { D[i] *= S.pri[i] === 0 ? 0 : [0, 0.45, 1, 1.7, 2.6][S.pri[i]]; sum += D[i]; } if (!sum) { D[5] = 1; sum = 1; }
  const over = sum > n, free = n - sum; if (over) for (let i = 0; i < 6; i++) D[i] *= n / sum; else D[S.pri[5] ? 5 : 3] += free;
  let acc = 0, j = 0; const cnt = [0, 0, 0, 0, 0, 0]; W.forEach((b, i) => { while (j < 5 && i + 0.5 >= acc + D[j]) acc += D[j++]; let r = b.lock ?? j; if (b.lock == null && b.role !== r && Math.abs(b.role - r) === 1 && Math.abs(i + 0.5 - acc) < 0.8 && D[b.role] > 0) r = b.role; b.role = r; cnt[r]++; });
  S.roles = cnt;
}
const fitness = b => { const J = JOBS[b.role], d = b.age < J.a ? J.a - b.age : b.age > J.b ? b.age - J.b : 0; return clamp(1 - d * 0.13, 0.55, 1) * (0.88 + S.mood / 420); }; // too young or too old for a job: slower

// ---------- moving ----------
function goIn(b, x, y) { if (b.out) b.wp = [[DOOR.ox + 24, DOOR.y - 6], [DOOR.ix - 10, DOOR.y, 'i'], [x, y]]; else b.wp = [[x, y]]; }
function goOut(b, x, y) { if (!b.out) b.wp = [[DOOR.ix - 10, DOOR.y + (hash(b.id, 1, 1) - 0.5) * 12], [DOOR.ox + 20, DOOR.y - 4, 'o'], [x, y]]; else b.wp = [[x, y]]; }
const goCell = (b, c, next, tm) => { b.cell = c.i; goIn(b, c.x + (hash(b.id, 2, 2) - 0.5) * 6, c.y + (hash(b.id, 3, 2) - 0.5) * 6); b.next = next; b.tm = tm; };
function spot(b, R1) { for (let i = 0; i < 6; i++) { const a = R() * TAU, r = Math.sqrt(R()) * R1, x = S.heart.x + Math.cos(a) * r, y = S.heart.y + Math.sin(a) * r; if (inHollow(x, y, 16)) return [x, y]; } return [S.heart.x, S.heart.y]; }
function move(b, dt) {
  const w = b.wp[0], dx = w[0] - b.x, dy = w[1] - b.y, d = Math.hypot(dx, dy);
  const fly = b.out, sp = (fly ? FLY * mod('fly') * (b.k === 'd' ? 0.9 : 1) * (b.ld ? 0.88 : 1) * (b.weak ? 0.8 : 1) * (S.wx.wind > 0.6 ? 0.85 : 1) : WALK * (b.k === 'q' ? 0.7 : 1) * (S.threat && b.def ? 1.7 : 1) * (S.coreT < 18 ? 0.6 : 1)) * dt;
  b.a = Math.atan2(dy, dx); b.mv = 1;
  if (d <= sp) { b.x = w[0]; b.y = w[1]; if (w[2]) b.out = w[2] === 'o'; b.wp.shift(); } else { b.x += dx / d * sp; b.y += dy / d * sp; }
}
const canFly = () => S.temp >= coldLimit() && !['rain', 'storm', 'snow'].includes(S.wx.k) && (tod() < 0.64 + (S.works.lamp ? 0.05 : 0) && tod() > (S.works.lamp ? -1 : 0.025)) && S.wx.wind < 0.92;

// ---------- plans ----------
const DO = {
  think(b) {
    b.def = 0; if (b.busy > S.t) { b.tm = 4; return; }
    if (b.k === 'q') return DO.queen(b); if (b.k === 'd') return DO.drone(b);
    if (wantsFight(b)) return DO.fight(b);
    if (b.out) { goIn(b, ...spot(b, 80)); b.next = 'think'; b.tm = 0.5; return; }
    const night = isNight(), glow = zoneN('glow') ? 0.6 : 0, tired = b.hp < 12 || (night && b.role !== 1 && hash(b.id, Math.floor(dayF() * 8), 4) > 0.45 + glow);
    if (tired || (season() === 3 && b.role !== 1 && hash(b.id, Math.floor(dayF() * 6), 5) > 0.25)) return DO.sleep(b);
    [DO.clean, DO.nurse, DO.build, DO.keep, DO.guard, DO.forage][b.role](b);
  },
  sleep(b) { const cold = S.temp < 16, z = cold ? null : S.cells.filter(c => c.b >= 1 && c.z === ZI.rest); if (z && z.length) { const c = z[b.id % z.length]; goCell(b, c, 'wake', 10); b.bed = 1; } else { goIn(b, ...spot(b, cold ? S.warmR * 0.62 : S.warmR * 0.95)); b.next = 'wake'; b.tm = 9 + R() * 5; b.bed = 0; } b.zz = 1; },
  wake(b) { b.hp = Math.min(20, b.hp + (b.bed ? 5 : 1.6)); if (b.bed) b.age = Math.max(0, b.age - 10 / DAY * 0.45); b.zz = 0; b.next = 'think'; b.tm = 0.2; },
  idle(b) { goIn(b, ...spot(b, S.warmR * 0.9)); b.next = 'think'; b.tm = 2 + R() * 3; },

  clean(b) {
    let best = null, bs = 1e9; for (const c of S.cells) if ((c.dirty || c.moth) && !(c.res > S.t)) { const s = dist(c.x, c.y, b.x, b.y) - (c.moth ? 120 : 0); if (s < bs) { bs = s; best = c; } }
    if (best) { best.res = S.t + 14; return goCell(b, best, 'cleaned', (best.moth ? 5 : 2.6) / fitness(b)); }
    if (S.mite > 4) { b.next = 'groom'; goIn(b, ...spot(b, S.warmR * 0.6)); b.tm = 4; return; } DO.idle(b);
  },
  cleaned(b) { const c = S.cells[b.cell]; if (c.moth) { c.moth = 0; inc('moths'); } c.dirty = 0; c.res = 0; S.dirtyV++; b.next = 'think'; b.tm = 0.1; },
  groom(b) { S.mite = Math.max(0, S.mite - 0.1 / Math.max(0.35, mod('tidy')) * fitness(b)); fx('groom', b.x, b.y); b.next = 'think'; b.tm = 0.2; },

  nurse(b) {
    if (S.T.hungry && S.T.stock > 0) { const pc = S.T.pollen > 0 ? S.cells.filter(c => c.c === 'b' && c.v > 0).sort((p, q) => dist(p.x, p.y, b.x, b.y) - dist(q.x, q.y, b.x, b.y))[0] : null;
      if (pc) return goCell(b, pc, 'gotfood', 1.2 / fitness(b)); if (hash(b.id, S.t | 0, 1) < 0.3) return goIn(b, ...spot(b, 60)), b.next = 'feedthin', b.tm = 2; }
    const q = queen(); if (q && R() < 0.3) { goIn(b, q.x + (R() - 0.5) * 30, q.y + (R() - 0.5) * 30); b.next = 'think'; b.tm = 3; return; } DO.idle(b);
  },
  gotfood(b) { const u = 0.1 * 3 / (S.up.bread ? 1.3 : 1), c = S.cells[b.cell]; if (c.c === 'b') { c.v -= u; if (c.v <= 0.01) { c.c = ''; c.v = 0; c.f = -1; } S.dirtyV++; } useHoney(0.1); b.food = 3; DO.feedgo(b); },
  feedthin(b) { b.food = 1; DO.feedgo(b); }, // no pollen: nurses make a little food from their own bodies
  feedgo(b) { let best = null, bs = 1e9; for (const c of S.cells) if (c.c === 'l' && c.h > 0.3 && !(c.res > S.t)) { const s = dist(c.x, c.y, b.x, b.y) - c.h * 70; if (s < bs) { bs = s; best = c; } } if (!best || b.food <= 0) { b.next = 'think'; b.tm = 0.2; return; } best.res = S.t + 7; goCell(b, best, 'fed', 0.9 / fitness(b)); },
  fed(b) { const c = S.cells[b.cell]; if (c.c === 'l') { c.h = Math.max(0, c.h - 1); c.res = 0; } b.food--; DO.feedgo(b); },

  build(b) {
    let best = null, bs = 1e9; for (const c of S.cells) if (c.plan && c.b < 1 && !(c.res > S.t) && canBuild(c)) { const s = dist(c.x, c.y, S.heart.x, S.heart.y) * 0.5 + dist(c.x, c.y, b.x, b.y) - c.b * 120; if (s < bs) { bs = s; best = c; } }
    if (!best) return DO.idle(b); const cost = 0.34 * (S.up.thrift ? 0.7 : 1);
    if (S.wax < cost) { if (S.T.stock < 5 + S.pop * 0.25) return DO.idle(b); const up = best; goIn(b, up.x + (R() - 0.5) * 26, up.y - 14 + (R() - 0.5) * 16); if (!inHollow(b.wp[b.wp.length - 1][0], b.wp[b.wp.length - 1][1], 12)) goIn(b, best.x, best.y); b.next = 'waxed'; b.tm = 5 / fitness(b); b.hang = 1; return; }
    S.wax -= cost; best.res = S.t + 12; goCell(b, best, 'built', 2.4 / fitness(b) / mod('build'));
  },
  waxed(b) { b.hang = 0; if (useHoney(0.32) > 0.2) S.wax += 1.0; b.next = 'think'; b.tm = 0.1; },
  built(b) { const c = S.cells[b.cell]; c.res = 0; if (c.plan) { c.b += 0.3334; fx('flake', c.x, c.y); if (c.b >= 0.999) { c.b = 1; c.plan = 0; c.nw = S.t; inc('built'); sfx('tick', 0.3); } S.dirtyV++; } b.next = 'think'; b.tm = 0.1; },

  keep(b) {
    if (S.queue.length) { const l = S.queue[0], c = nectarCell(l.f); if (c) { S.queue.shift(); b.ld = l; if (!c.c) c.res = S.t + 15; b.cell = c.i; goIn(b, DOOR.ix - 34 + (R() - 0.5) * 20, DOOR.y + (R() - 0.5) * 30); b.next = 'take'; b.tm = 0.7; return; } if (!(S.fullT > S.t)) { S.fullT = S.t + DAY * 0.7; say('No room for nectar. Mark more honey cells', 'bad', { open: 'comb' }); } }
    let best = null, bs = 1e9; for (const c of S.cells) if (c.c === 'n' || (c.c === 'h' && !c.cap && c.v > CELLCAP * 0.72)) { const s = dist(c.x, c.y, b.x, b.y) + ((c.fan || 0) > S.t ? 90 : 0) - (c.c === 'h' ? 100 : 0); if (s < bs && !(c.c === 'h' && c.res > S.t)) { bs = s; best = c; } }
    if (best && best.c === 'h') { best.res = S.t + 9; return goCell(b, best, 'capped', 2.5 / fitness(b)); }
    if (best) { best.fan = S.t + 6; goCell(b, best, 'fanned', 5); b.fan = 1; return; } DO.idle(b);
  },
  take(b) { goCell(b, S.cells[b.cell], 'store', 1.6 / fitness(b)); },
  store(b) { if (b.ld) { let s = storeNectar(b.ld.f, b.ld.v, S.cells[b.cell]); if (s < b.ld.v - 0.02) s += storeNectar(b.ld.f, b.ld.v - s); inc('nectarStored', s); } b.ld = null; b.next = 'think'; b.tm = 0.1; },
  fanned(b) { b.fan = 0; b.next = 'think'; b.tm = 0.1; },
  capped(b) { const c = S.cells[b.cell]; if (c.c === 'h' && !c.cap) { c.cap = 1; inc('capped'); S.dirtyV++; sfx('tick', 0.2); } c.res = 0; b.next = 'think'; b.tm = 0.1; },

  guard(b) { const gp = S.cells.filter(c => c.b >= 1 && c.z === ZI.guard); if (gp.length && (b.id % 3)) { const c = gp[b.id % gp.length]; goCell(b, c, 'think', 6 + R() * 4); } else { const o = !isNight() && S.temp > 8 && S.wx.k !== 'rain' && S.wx.k !== 'snow' && S.wx.k !== 'storm' && b.id % 2; if (o) { goOut(b, DOOR.ox + 6 + (b.id % 5) * 4, DOOR.y + 10 + (b.id % 3) * 2); b.perch = 1; } else goIn(b, DOOR.ix - 14 - R() * 26, DOOR.y + (R() - 0.5) * 36); b.next = 'think'; b.tm = 5 + R() * 4; } },

  drone(b) { if (canFly() && season() < 2 && tod() > 0.25 && tod() < 0.5 && R() < 0.4) { goOut(b, 200 + R() * 500, -900 - R() * 300); b.next = 'think'; b.tm = 3; } else { goIn(b, ...spot(b, S.warmR)); b.next = 'think'; b.tm = 5 + R() * 5; } },
  queen(b) {
    if (S.layQ >= 1) { const c = layCell(b); if (c) { S.layQ--; c.res = S.t + 20; goCell(b, c, 'lay', 1.3); return; } S.layQ = Math.min(S.layQ, 3); if (!(S.crampT > S.t) && S.T.free < 3 && layRate() > 5) { S.crampT = S.t + DAY * 1.2; say('The queen can\'t find an empty nursery cell', 'info', { x: b.x, y: b.y, open: 'comb' }); } }
    goIn(b, ...spot(b, 46)); b.next = 'think'; b.tm = 2 + R() * 2;
  },
  lay(b) { const c = S.cells[b.cell]; if (!c.c && c.b >= 1) { c.c = 'e'; c.p = 0; c.h = 0; c.d = c.wantD ? 1 : 0; c.wantD = 0; c.ch = 0; inc('eggs'); S.dirtyV++; } c.res = 0; b.next = 'think'; b.tm = 0.3; },

  // ---------- foraging ----------
  forage(b) {
    if (!canFly() || S.recall) { if (S.queue.length > 3) return DO.keep(b); return DO.idle(b); }
    if (S.queue.length >= queueCap()) { b.tm = 3; b.next = 'think'; S.jam = S.t; if (R() < 0.5) return DO.keep(b); return; } // nobody free to take nectar: help out
    const sc = needScout() && S.scouts < Math.max(1, Math.min(4, S.pop / 40)); if (sc) return DO.scout(b);
    const p = choosePatch(); if (!p) { if (S.scouts < 2) return DO.scout(b); return DO.idle(b); }
    b.pt = p.id; b.want = p.want; b.vis = 0; const h = headPos(p, R() * 99 | 0); goOut(b, h[0], h[1]); b.next = 'sip'; b.tm = 2.2; b.fl = 1;
  },
  sip(b) {
    const p = S.patches.find(q => q.id === b.pt); if (!p) { b.next = 'home'; b.tm = 0; return; } b.vis++;
    const F = FLOWERS[p.f]; p.pol += 0.34 * mod('bloom'); if (p.spider && R() < 0.035) { killBee(b, 'eaten'); say('A crab spider caught a forager', 'bad', { x: p.x, y: -30, patch: p.id }); return; }
    if (b.vis >= (S.up.mark ? 3 : 4)) {
      if (b.want === 'n') { const g = Math.min(p.st, 1); p.st -= g; if (g > 0.05) b.ld = { k: 'n', f: p.f, v: g * F.s * mod('load') * 1.02 }; }
      else if (b.want === 'p') { const g = Math.min(p.sp, 1); p.sp -= g; if (g > 0.05) b.ld = { k: 'p', f: p.f, v: g * 1.0 * (S.up.basket ? 1.4 : 1) * mod('load') }; }
      b.next = 'home'; b.tm = 0.1; return;
    }
    const h = headPos(p, (b.id * 7 + b.vis * 13)); b.wp = [[h[0], h[1]]]; b.next = 'sip'; b.tm = 1.8;
  },
  water(b) { if (b.want === 'w') b.ld = { k: 'w', v: 1 }; else b.ld = { k: 'r', v: 1 }; b.next = 'home'; b.tm = 0.1; },
  home(b) { goIn(b, DOOR.ix - 26 + (R() - 0.5) * 24, DOOR.y + (R() - 0.5) * 34); b.next = 'unload'; b.tm = S.works.perch ? 0.4 : 1.1; b.trips++; inc('trips'); b.age += 0.012; },
  unload(b) {
    const l = b.ld; b.fl = 0; if (!l) { b.next = 'think'; b.tm = 1; return; } const p = S.patches.find(q => q.id === b.pt);
    if (l.k === 'n') { if (S.queue.length >= queueCap()) { b.tm = 1.2; b.wait = (b.wait || 0) + 1; if (b.wait > 14) { b.ld = null; b.wait = 0; } return; } S.queue.push(l); inc('nectar'); b.wait = 0; b.ld = null; }
    else if (l.k === 'p') { const c = pollenCell(); if (!c) { b.ld = null; if (!(S.pfT > S.t)) { S.pfT = S.t + DAY; say('The pollen pantry is full', 'info', { open: 'comb' }); } } else { goCell(b, c, 'pack', 1.4); return; } }
    else if (l.k === 'w') { S.water = Math.min(S.waterCap, S.water + 1); inc('waterIn'); b.ld = null; } else { S.resin = Math.min(S.resinCap, S.resin + 1); inc('resinIn'); b.ld = null; }
    DO.maybeDance(b, p);
  },
  pack(b) { const c = S.cells[b.cell], l = b.ld; if (l && (c.c === 'b' || !c.c) && c.b >= 1) { if (!c.c) { c.c = 'b'; c.v = 0; } c.v = Math.min(CELLCAP, c.v + l.v); c.f = l.f; inc('pollenIn'); S.dirtyV++; } b.ld = null; DO.maybeDance(b, S.patches.find(q => q.id === b.pt)); },
  maybeDance(b, p) {
    const pr = p ? profit(p) : 0; if (p && pr > 0.32 && R() < 0.34 && S.dancers < 6) { const z = S.cells.filter(c => c.b >= 1 && c.z === ZI.dance); const [x, y] = z.length ? [z[b.id % z.length].x, z[b.id % z.length].y] : [DOOR.ix - 40 - R() * 34, DOOR.y + (R() - 0.5) * 70]; goIn(b, x, y); b.next = 'danced'; b.tm = 5; b.dance = p.id; return; }
    b.next = 'think'; b.tm = 1 + R();
  },
  danced(b) { const p = S.patches.find(q => q.id === b.dance); if (p) { p.dance = Math.min(3, (p.dance || 0) + 0.5 * (1 + Math.min(1, zoneQ('dance') * 0.09)) * (S.up.sun ? 2 : 1)); } inc('dances'); b.dance = 0; b.next = 'think'; b.tm = 0.5; },

  // ---------- scouting ----------
  scout(b) { S.scouts++; b.sc = 1; const side = S.seenR < S.seenL ? 1 : S.seenL < S.seenR ? -1 : R() < 0.5 ? 1 : -1, far = (side > 0 ? S.seenR : S.seenL) + 170 + R() * 190; b.sd = side; b.sx = Math.min(far, WORLD_R); goOut(b, side * b.sx, -120 - R() * 120); b.next = 'scouted'; b.tm = 2.5; b.fl = 1; },
  scouted(b) { goIn(b, DOOR.ix - 40, DOOR.y + (R() - 0.5) * 40); b.next = 'report'; b.tm = 1; b.trips++; inc('trips'); },
  report(b) {
    b.fl = 0; b.sc = 0; if (b.sd > 0) S.seenR = Math.max(S.seenR, b.sx); else S.seenL = Math.max(S.seenL, b.sx);
    const nw = S.patches.filter(p => !p.known && (p.x > 0 ? p.x <= S.seenR : -p.x <= S.seenL)); let any = null; for (const p of nw) { p.known = 1; inc('known'); if (blooming(p)) any = any || p; }
    for (const F of S.finds) if (!F.on && (F.x > 0 ? F.x <= S.seenR : -F.x <= S.seenL)) { F.on = 1; say(`A scout saw something odd: ${FINDS[F.i][1].toLowerCase()}`, 'good', { x: F.x, y: -40, find: F.i }); }
    if (any) { goIn(b, DOOR.ix - 44, DOOR.y); b.next = 'danced'; b.tm = 8; b.dance = any.id; S.scoutDance = { p: any.id, t: S.t, b: b.id }; say(`A scout is dancing about ${FLOWERS[any.f].n.toLowerCase()}`, 'info', { dance: any.id }); if (hook.change) hook.change('dance'); return; }
    b.next = 'think'; b.tm = 1;
  },

  // ---------- fighting ----------
  fight(b) { const f = nearestFoe(b); if (!f) { b.def = 0; b.next = 'think'; b.tm = 0.3; return; } b.def = 1; b.zz = 0; b.fan = 0; const o = foeOut(f), jx = (hash(b.id, 5, 1) - 0.5) * f.r * 1.5, jy = (hash(b.id, 6, 1) - 0.5) * f.r * 1.3; if (o) goOut(b, f.x + jx, f.y + jy); else goIn(b, f.x + jx, f.y + jy); b.foe = f.id; b.next = 'sting'; b.tm = 0.25; },
  sting(b) { const f = S.foes.find(q => q.id === b.foe && !q.dead); if (!f) { b.next = 'think'; b.tm = 0.1; return; } if (dist(b.x, b.y, f.x, f.y) > f.r + 16) return DO.fight(b); hitFoe(f, b); if (!b.dead) { b.next = 'sting'; b.tm = 0.5; } },
};
const queueCap = () => (S.works.perch ? 12 : 7) * (S.door === 'wide' ? 1.4 : S.door === 'tiny' ? 0.6 : 1);
const wantsFight = b => S.foes.length && b.k === 'w' && b.hp > 5 && (b.role === 4 || (S.alarm && b.role !== 1 && b.age > 1.2)) && !!nearestFoe(b);

function beeTick(dt) {
  S.scouts = 0; S.dancers = 0; let pop = 0; for (const b of S.bees) { if (b.sc) S.scouts++; if (b.dance && !b.wp.length) S.dancers++; if (b.k !== 'q') pop++; } S.pop = pop;
  const winter = season() === 3, ag = dt / DAY;
  for (const b of S.bees) {
    if (b.dead) continue; b.mv = 0; b.age += ag * (b.k === 'q' ? 1 : winter ? 0.22 : b.wb ? 0.5 : 1);
    if (b.k !== 'q' && b.age > b.life) { killBee(b, 'age'); continue; }
    if (b.k === 'q' && b.age > b.life) { killBee(b, 'age'); continue; }
    if (b.hp <= 0) { killBee(b, 'fight'); continue; }
    if (b.hp < 20 && b.k !== 'q') b.hp = Math.min(20, b.hp + ag * 6);
    if ((S.alarm || b.role === 4) && S.foes.length && !b.def && !b.out && b.k === 'w' && wantsFight(b)) { if (b.cell != null && S.cells[b.cell]) S.cells[b.cell].res = 0; if (b.ld && b.role === 3) { S.queue.unshift(b.ld); b.ld = null; } DO.fight(b); }
    if (b.out && b.fl && (S.recall || !canFly()) && b.next !== 'home' && b.next !== 'unload' && !b.back) { b.back = 1; if (b.sc) b.next = 'scouted'; else { b.next = 'home'; } b.wp = []; b.tm = 0; }
    if (!b.fl) b.back = 0;
    if (b.wp.length) move(b, dt); else { b.tm -= dt; if (b.tm <= 0) { const f = DO[b.next] || DO.think; f(b); } }
  }
  if (S.bees.some(b => b.dead)) S.bees = S.bees.filter(b => !b.dead);
}
