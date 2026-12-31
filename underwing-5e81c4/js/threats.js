// threats.js — forecasts, enemies, fights, and the report card afterwards.
'use strict';
const foeMul = () => mod('foe') * (1 + Math.min(0.5, (S.dyn || 0) * 0.12));
const FOE = {
  wasp: { hp: 36, dps: 5, r: 14, sp: 135 }, hornet: { hp: 165, dps: 13, r: 22, sp: 125 }, robber: { hp: 21, dps: 2.8, r: 11, sp: 150 }, moth: { hp: 14, dps: 0, r: 13, sp: 90 },
  bird: { hp: 60, dps: 0, r: 34, sp: 260 }, mouse: { hp: 150, dps: 7, r: 40, sp: 70 }, bear: { hp: 300, dps: 10, r: 80, sp: 60 },
};
const foeOut = f => f.x > DOOR.ix + 22 || f.k === 'bear' || f.k === 'bird';
function nearestFoe(b) { let best = null, bs = 1e9; for (const f of S.foes) { if (f.dead || f.leave || !f.near || (f.k === 'bird' && !S.alarm)) continue; if (f.k === 'moth' && isNight() && !S.up.night && hash(b.id, f.id, 1) > 0.5) continue; const s = dist(b.x, b.y, f.x, f.y) + (f.k === 'hornet' ? -60 : 0) + (f.eng || 0) * 9; if (s < bs) { bs = s; best = f; } } return best; }
function hitFoe(f, b) {
  const gp = b.role === 4 ? 1.25 + Math.min(0.35, zoneQ('guard') * 0.03) : 1, dmg = 2.5 * mod('atk') * gp * fitness(b) * 0.5 * 2, soft = f.k === 'bear' || f.k === 'mouse';
  f.hp -= f.k === 'hornet' && !f.ball ? dmg * 0.55 : soft ? dmg * 1.5 : dmg; f.hit = S.t; f.eng = (f.eng || 0) + 1; if (R() < 0.3) fx('sting', f.x + (R() - 0.5) * f.r, f.y + (R() - 0.5) * f.r);
  if (soft && !S.up.smooth && R() < 0.085) { killBee(b, 'fight'); inc('stings'); } if (f.hp <= 0) foeDown(f);
}
function foeDown(f) { if (f.dead) return; if (f.k === 'bear' || f.k === 'bird' || f.k === 'mouse') { f.leave = 1; f.beat = 1; say({ bear: 'The bear has had enough! It shuffles off', bird: 'The kingbird gives up', mouse: 'The mouse runs for it' }[f.k], 'good', { x: f.x, y: f.y }); } else { f.dead = 1; fx('foedown', f.x, f.y, { k: f.k }); } S.threat && (S.threat.killed = (S.threat.killed || 0) + 1); inc('foes'); }
function addFoe(k, i = 0, lv = 1) { const F = FOE[k], m = foeMul(), f = { id: S.nid++, k, r: F.r, hp: F.hp * m * (k === 'bear' ? 0.62 + lv * 0.2 : k === 'mouse' ? 0.8 + lv * 0.12 : k === 'bird' ? 0.7 + lv * 0.25 : 1), st: 'come', tm: 1 + i * 1.4, a: 0, i }; f.max = f.hp;
  if (k === 'bear') { f.x = DOOR.ox + 900; f.y = -190; } else if (k === 'bird') { f.x = 1100; f.y = -900; } else if (k === 'mouse') { f.x = DOOR.ox + 420; f.y = -30; } else { const s = hash(f.id, 1, 1) < 0.75 ? 1 : 0.4; f.x = DOOR.ox + 520 * s + i * 34; f.y = DOOR.y - 160 - hash(f.id, 2, 1) * 260; } S.foes.push(f); return f; }

// ---------- forecast ----------
const lvMul = lv => 0.45 + lv * 0.22;
function rollLv() { const base = 1 + S.tier * 0.22 + (yearN() - 1) * 0.55 + (S.dyn || 0) * 0.2 + ({ relaxed: -0.6, hard: 0.5 }[S.cfg.diff] || 0) - (S.ease || 0); return clamp(Math.min(Math.round(base + (R() - 0.5) * 2.4), (S.lastLv || 0) >= 4 ? 3 : 5), 1, 5); }
function planThreats() {
  if (S.cfg.mode === 'challenge') return; const y = yday(), d = Math.floor(dayF());
  if (!S.coming.some(c => c.k === 'winter') && y >= 9 && y < 18) S.coming.push({ k: 'winter', at: (Math.floor(dayF() / YDAYS) * YDAYS + 18) * DAY, lv: clamp(yearN(), 1, 5) });
  if (S.coming.some(c => c.k !== 'winter') || S.threat || d < 5 || S.tier < 2) return;
  if (S.cfg.mode === 'campaign' && S.ch < 4) return;
  const at = S.t + DAY * (1.6 + R() * 1.3), s = Math.floor((at / DAY % YDAYS) / SDAYS); if (s === 3 && at / DAY % YDAYS < 18.5) return;
  let pool = Object.keys(THREATS).filter(k => k !== 'winter' && THREATS[k].s.includes(s)); if (S.cfg.peace) pool = pool.filter(k => !THREATS[k].combat && k !== 'mite');
  if (S.tier < 4) pool = pool.filter(k => k !== 'hornet'); if (S.tier < 5 || siteOf().nobear) pool = pool.filter(k => k !== 'bear'); if (S.tier < 3) pool = pool.filter(k => !['mite', 'bird', 'mouse'].includes(k)); pool = pool.filter(k => k !== S.lastTh); if (!pool.length) return;
  S.coming.push({ k: pick(pool), at, lv: rollLv() });
}
function readiness(k, lv) { // 0 to 1, shown as a rough gauge
  const g = S.roles[4], home = S.pop, gd = zoneQ('guard') * 0.02, dn = { wide: 0, mid: 0.12, tiny: 0.28 }[S.door], w = S.works, u = S.up, P = S.T.stock / Math.max(1, S.pop); let v = 0.5;
  if (k === 'wasp') v = g / (3 + lv * 2.2) * 0.65 + dn + gd + (w.moat ? 0.12 : 0) + (u.shim ? 0.08 : 0); else if (k === 'hornet') v = (hasSkill('ball') ? 0.45 : 0) + g / (6 + lv * 3) * 0.4 + dn + gd; else if (k === 'robber') v = g / (3 + lv * 2) * 0.6 + dn * 1.3 + gd;
  else if (k === 'bird') v = 0.4 + (hasSkill('shim') ? 0.35 : 0) + g / 20; else if (k === 'moth') v = S.roles[0] / 5 * 0.5 + (w.varnish ? 0.25 : 0) + dn + (u.night ? 0.3 : 0); else if (k === 'mouse') v = (S.door === 'tiny' ? 0.8 : 0.1) + g / 20 + (w.moat ? 0.2 : 0);
  else if (k === 'bear') v = home / (70 + lv * 26) * 0.6 + (w.brace ? 0.25 : 0) + (u.smooth ? 0.2 : 0); else if (k === 'mite') v = S.roles[0] / 5 * 0.45 + (u.tidy ? 0.35 : 0) + (w.varnish ? 0.2 : 0); else if (k === 'storm') v = 0.35 + (w.curtain ? 0.35 : 0) + Math.min(0.3, P * 0.3);
  else if (k === 'heat') v = 0.2 + (w.shelf ? 0.3 : 0) + (w.vent ? 0.2 : 0) + (u.fan ? 0.2 : 0) + S.water / 40; else if (k === 'cold') v = 0.25 + (w.curtain ? 0.25 : 0) + S.pop / 220 + (u.heater ? 0.2 : 0); else if (k === 'dearth') v = Math.min(1, P / 1.2) * 0.8 + 0.1; else if (k === 'winter') v = Math.min(1, S.T.stock / winterNeed()) * 0.8 + Math.min(0.2, S.pop / 400);
  return clamp(v, 0, 1);
}
const winterNeed = () => S.pop * 0.27 * 6 * mod('eat') * (S.up.fat ? 0.75 : 1) + 28 * (S.up.heater ? 0.5 : 1) + 8;

// ---------- start and finish ----------
function startThreat(k, lv) {
  const T = THREATS[k]; S.threat = { k, lv, t0: S.t, end: S.t + DAY * (T.combat ? 0.42 : k === 'winter' ? 6 : k === 'mite' ? 1.6 : k === 'dearth' ? 1.8 : k === 'storm' ? 0.55 : 1.1), lost: 0, lb: S.stats.lostBrood || 0, pop: S.pop, stole: 0, broke: 0 }; S.lastTh = k; S.lastLv = lv;
  if (T.combat) { const n = { wasp: 2 + lv * 2 + Math.floor(S.tier / 2), hornet: lv, robber: 4 + lv * 3 + Math.floor(S.tier / 2), moth: 1 + lv, bird: 1, mouse: 1, bear: 1 }[k]; for (let i = 0; i < n; i++) addFoe(T.foe, i, lv); }
  if (k === 'storm') S.wx = { k: 'storm', u: S.threat.end, wind: 0.95 }; if (k === 'heat') S.wx = { k: 'clear', u: S.threat.end, wind: 0.1 }; if (k === 'dearth') { S.dry = 1; S.wx = { k: 'clear', u: S.threat.end, wind: 0.2 }; } if (k === 'mite') S.mite = Math.max(S.mite, 28 + lv * 9);
  say(`${T.n}! Level ${lv}`, 'bad', { x: T.combat ? DOOR.ox + 90 : undefined, y: DOOR.y, threat: 1 }); sfx(T.combat ? 'alarm' : 'thunder'); if (hook.change) hook.change('threat');
}
function endThreat() {
  const H = S.threat; if (!H) return; S.threat = null; S.foes = S.foes.filter(f => f.leave && !f.dead); S.alarm = 0; S.dry = S.cfg.dry ? 1 : 0; const T = THREATS[H.k], lost = H.lost / Math.max(20, H.pop), bl = ((S.stats.lostBrood || 0) - H.lb) / Math.max(12, S.T.brood + 6), st = H.stole / 40 + H.broke / 26;
  let bad = lost * 3.4 + st * 0.9 + (T.combat ? 0 : bl * 1.4); if (H.k === 'winter') bad = lost * 1.5 + (S.T.stock < 5 ? 0.3 : 0); if (H.k === 'mite') bad = S.mite / 75 + lost; if (H.k === 'dearth') bad = S.T.stock < 6 ? 0.8 : lost * 2; bad /= 0.9 + H.lv * 0.05;
  const g = bad < 0.09 ? 0 : bad < 0.22 ? 1 : bad < 0.42 ? 2 : bad < 0.75 ? 3 : 4, wis = gainWis(H.lv * [10, 7, 4, 2, 0][g] + 2); S.ease = clamp((S.ease || 0) + (g >= 3 ? 1 : g <= 1 ? -1 : 0), 0, 2); S.beat[H.k] = (S.beat[H.k] || 0) + 1; inc('threats'); if (g === 0) { S.picks++; inc('aces'); }
  S.reports.unshift({ k: H.k, lv: H.lv, g, lost: H.lost, stole: Math.round(H.stole), broke: H.broke, wis, day: Math.floor(dayF()), nw: 1 }); if (S.reports.length > 20) S.reports.pop(); if (hook.change) hook.change('report'); sfx(g < 2 ? 'win' : 'sad');
}
function steal(n) { const g = useHoney(n); if (S.threat) S.threat.stole += g; return g; }

// ---------- enemies ----------
function foeTick(dt) {
  const def = {}; for (const b of S.bees) if (b.next === 'sting' && !b.wp.length && b.foe) def[b.foe] = (def[b.foe] || 0) + 1;
  for (const f of S.foes) {
    if (f.dead) continue; const F = FOE[f.k], n = f.eng = def[f.id] || 0; f.near = f.leave ? 0 : f.k === 'bear' ? f.st !== 'come' : f.x < DOOR.ox + 260; f.tm -= dt; f.mv = 0;
    const to = (x, y, sp = F.sp) => { const dx = x - f.x, dy = y - f.y, d = Math.hypot(dx, dy); if (d < sp * dt + 1) { f.x = x; f.y = y; return true; } f.a = Math.atan2(dy, dx); f.dir = dx < 0 ? -1 : 1; f.x += dx / d * sp * dt; f.y += dy / d * sp * dt; f.mv = 1; return false; };
    if (f.leave) { f.gone = (f.gone || 0) + dt; const out = f.x > DOOR.ix && (f.x < DOOR.ox + 20) || foeOut(f); if (!out) { if (Math.abs(f.y - DOOR.y) > 12 && f.x < DOOR.ix - 30) to(DOOR.ix - 20, DOOR.y); else to(DOOR.ox + 40, DOOR.y); } else if (f.k === 'mouse' && f.y < -30 && f.x > DOOR.ox) to(f.x + 20, 0, 220); else to(DOOR.ox + 1400, f.k === 'bear' ? -190 : f.k === 'mouse' ? -10 : -900); if (f.x > DOOR.ox + 1250 || f.gone > 30) f.dead = 1; continue; }
    // bites
    if (n && F.dps) { f.bite = (f.bite || 0) + dt * F.dps * foeMul() * (S.door === 'tiny' ? 0.75 : 1) * (n > 4 ? 1.25 : 1); if (f.bite > 5) { const v = S.bees.find(b => b.foe === f.id && b.next === 'sting' && !b.wp.length && !b.dead); if (v) v.hp -= f.bite; f.bite = 0; } }
    if (f.k === 'hornet' && hasSkill('ball') && n >= 9 && S.pop >= 14) { f.ball = (f.ball || 0) + dt * (1 + n / 20); if (f.ball > 7) { S.x.balls = (S.x.balls || 0) + 1; inc('balls'); say('Cooked! The heat ball worked', 'good', { x: f.x, y: f.y }); foeDown(f); continue; } } else if (f.ball) f.ball = Math.max(0, f.ball - dt);
    const scare = hasSkill('shim') ? 1.6 : 1, slow = S.works.moat ? 1.6 : 1;
    if (['wasp', 'hornet', 'robber', 'moth'].includes(f.k)) {
      if (f.st === 'come') { if (f.k === 'moth' && !isNight() && !f.day) { f.x = Math.max(f.x, DOOR.ox + 300); if (f.tm < -DAY * 0.2) f.day = 1; continue; } if (f.tm < 0 && to(DOOR.ox + 34 + (f.i % 4) * 13, DOOR.y - 14 - (f.i % 3) * 16)) { f.st = 'door'; f.tm = (f.k === 'robber' ? 2.5 : f.k === 'moth' ? 2 : 5) * slow * (S.door === 'tiny' ? 2 : S.door === 'mid' ? 1.3 : 0.8); } }
      else if (f.st === 'door') { f.y += Math.sin(S.t * 5 + f.i) * 0.6; if (n >= 2 && f.k !== 'robber') f.tm += dt * 0.75; if (f.tm < 0) { f.st = 'in'; f.wp = 0; } else if (S.t - S.threat?.t0 > DAY * 0.3 * (f.k === 'wasp' ? 1 / scare : 1)) f.leave = 1; }
      else if (f.st === 'in') { if (!f.wp) { if (to(DOOR.ix - 20, DOOR.y, F.sp * 0.6)) { f.wp = 1; const L = f.k === 'moth' ? S.cells.filter(c => c.b >= 1 && !c.c && !c.moth) : S.cells.filter(c => (f.k === 'hornet' ? c.c === 'l' || c.c === 'p' : 0) || c.c === 'n' || (c.c === 'h' && f.k !== 'robber') || (c.c === 'h' && !c.cap)); const c = L.length ? L.sort((a, b) => dist(a.x, a.y, f.x, f.y) - dist(b.x, b.y, f.x, f.y))[Math.floor(R() * Math.min(8, L.length))] : null; f.cell = c ? c.i : -1; if (!c) f.leave = 1; } }
        else { const c = S.cells[f.cell]; if (to(c.x, c.y, F.sp * 0.42)) { f.st = 'eat'; f.tm = f.k === 'moth' ? 5 : 3.4; } } }
      else if (f.st === 'eat') { if (f.tm < 0) { const c = S.cells[f.cell]; if (f.k === 'moth') { if (c.b >= 1 && !c.c) { c.moth = 1; S.dirtyV++; if (S.threat) S.threat.broke++; } } else if (c.c === 'l' || c.c === 'p') { loseBrood(c, 'x'); if (S.threat) S.threat.stole += 1; } else steal(f.k === 'robber' ? 1.6 : f.k === 'hornet' ? 3.5 : 2.4); f.eat = (f.eat || 0) + 1; if (f.eat >= (f.k === 'hornet' ? 5 : 2)) f.leave = 1; else { f.st = 'in'; f.wp = 0; f.wp = 1; const L = S.cells.filter(q => f.k === 'moth' ? q.b >= 1 && !q.c && !q.moth : q.c === 'n' || q.c === 'h'); if (L.length) f.cell = pick(L).i; else f.leave = 1; } } }
    } else if (f.k === 'bird') {
      const t = S.t * 0.9 + f.id; if (f.st === 'come') { if (to(DOOR.ox + 420, -760)) f.st = 'hunt'; } else { if (!f.tg || !S.bees.some(b => b.id === f.tg && b.out)) { f.x += Math.cos(t) * 90 * dt; f.y += Math.sin(t * 1.7) * 60 * dt; if (f.tm < 0) { const v = S.bees.filter(b => b.out && b.k !== 'q' && b.x > DOOR.ox + 60 && b.x < 1500); if (v.length) f.tg = pick(v).id; else f.bored = (f.bored || 0) + 3; f.tm = 3.5 * scare + R() * 3; } } else { const b = S.bees.find(b => b.id === f.tg); if (to(b.x, b.y, 420)) { killBee(b, 'eaten'); f.tg = 0; f.tm = 5 * scare; fx('snap', f.x, f.y); } } f.hp -= dt * (hasSkill('shim') ? 0.9 : 0.35) * (S.recall ? 2 : 1); if (f.hp <= 0) foeDown(f); }
    } else if (f.k === 'mouse') {
      if (f.st === 'come') { if (to(DOOR.ox + 26, DOOR.y + 8)) { f.st = 'door'; f.tm = 7 * slow; } } else if (f.st === 'door') { if (S.door === 'tiny') { if (f.tm < -4) { say('The door is too small for the mouse!', 'good', { x: f.x, y: f.y }); foeDown(f); } } else if (f.tm < 0) f.st = 'in'; } else if (f.st === 'in') { if (!f.wp) { if (to(DOOR.ix - 30, DOOR.y, 60)) f.wp = 1; } else if (to(HC.x + 40, HC.y + 288 * siteOf().h * 0.72, 60)) { f.st = 'eat'; f.tm = 4; } } else if (f.tm < 0) { steal(2.6); f.tm = 5; const c = S.cells.filter(c => c.b >= 1 && dist(c.x, c.y, f.x, f.y) < 90)[0]; if (c && R() < 0.4) { breakCell(c); if (S.threat) S.threat.broke++; } }
    } else if (f.k === 'bear') {
      if (f.st === 'come') { if (to(DOOR.ox + 88, -190, 85)) { f.st = 'claw'; f.tm = 6; } } else if (f.tm < 0) { f.sw = S.t; f.tm = 8.5; f.n = (f.n || 0) + 1; const lv = S.threat ? S.threat.lv : 1, k = Math.round((3 + lv * 1.3) * (S.works.brace ? 0.45 : 1)); const L = S.cells.filter(c => c.b >= 1).sort((a, b) => dist(a.x, a.y, DOOR.ix, DOOR.y + 40) - dist(b.x, b.y, DOOR.ix, DOOR.y + 40)).slice(0, k * 2); for (let i = 0; i < k && L.length; i++) { const c = L.splice(Math.floor(R() * L.length), 1)[0]; if ((c.c === 'n' || c.c === 'h') && S.threat) S.threat.stole += c.v; breakCell(c); if (S.threat) S.threat.broke++; } fx('shake', f.x, f.y); sfx('thud'); if (f.n >= 9) { f.leave = 1; say('The bear is full. It wanders off', 'info'); } }
    }
  }
  if (S.foes.some(f => f.dead)) S.foes = S.foes.filter(f => !f.dead);
}
function threatTick(dt) {
  if (S.foes.length) foeTick(dt); const H = S.threat;
  if (H) { const T = THREATS[H.k]; if (H.k === 'mite' ? S.mite < 7 || S.t > H.end : T.combat ? !S.foes.some(f => !f.leave) || S.t > H.end : S.t > H.end) { if (T.combat) for (const f of S.foes) f.leave = 1; endThreat(); } }
  else { const c = S.coming.filter(c => S.t >= c.at)[0]; if (c) { S.coming.splice(S.coming.indexOf(c), 1); startThreat(c.k, c.lv); } }
  // mites grow with the nursery, and more of them ride in on drones and foragers in late summer
  const y = yday(); if (S.tier >= 3 && !S.cfg.peace) S.mite = clamp(S.mite + dt / DAY * (S.T.brood * 0.028 * mod('tidy') * (y > 8 && y < 17 ? 1.4 : 0.8) + S.mite * 0.05 - 0.6), 0, 100);
}
