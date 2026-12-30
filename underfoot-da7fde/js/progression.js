// progression.js — the "prepare, get graded, choose" loop.
// 1. A Coming up panel forecasts threats with a level (1-5), rough timing, a fuzzy readiness gauge and what helps.
// 2. Every threat ends with a report card (A-F) that pays research; an A earns a bonus perk pick.
// 3. Each new colony tier lets you choose 1 of 3 perks.
// 4. Research comes from what you do (fighting, exploring, digging, building, grades), not from a passive trickle.
// 5. The colony can't grow past each size until it has the rooms for it.
// 6. Threat levels climb with your tier, the season and each new year; winter is a test of your stores.
'use strict';

// ---------- levels ----------
const TH = {
  raid: { n: 'invasion', icon: 'fight', combat: ['raider', 'rmajor'] },
  rival: { n: 'rival raid', icon: 'fight', combat: ['raider'] },
  boss: { n: 'anteater', icon: 'fight', combat: ['anteater'] },
  army: { n: 'army ant swarm', icon: 'fight', combat: ['armyant'] },
  slave: { n: 'slave-maker raid', icon: 'fight', combat: ['slaver'] },
  peck: { n: 'woodpecker', icon: 'fight', combat: ['flicker'] },
  flood: { n: 'flood', icon: 'rain' }, hail: { n: 'hailstorm', icon: 'rain' }, heat: { n: 'heat wave', icon: 'sun' },
  drought: { n: 'drought', icon: 'sun' }, winter: { n: 'winter', icon: 'snow' },
};
const lvMul = lv => 0.4 + (lv || 3) * 0.2; // level 1 = 60% of the old strength, 3 = the same, 5 = 140%
function rollLv() {
  const yr = Math.floor(S.day / 24), se = season();
  if (S.mode === 'challenge') return clamp(Math.round(1 + (S.tier || 0) * 0.3 + yr * 0.9 + se * 0.2 + (R() - 0.5) * 1.2), 1, 5); // scored games keep their old rules
  // An old, big colony sees harder threats on average, but they always go up and down: it never sits at level 5.
  // A bad result makes the next ones smaller (easeN), and a level 4 or 5 is followed by something gentler.
  const X = x50(), base = Math.min(3.5, 1 + (S.tier || 0) * 0.25 + yr * 0.5 + se * 0.15) + ({ relaxed: -0.6, hard: 0.5 }[S.cfg.diff] || 0), v = Math.round(base + (R() - 0.5) * 3) - easeN();
  return clamp(Math.min(v, (X.lastLv || 0) >= 4 ? 3 : 5), 1, 5);
}
// how much easier threats are right now: one level for each recent bad fight, up to two. Good fights win it back.
const easeN = () => { const X = x50(); return Math.max(0, Math.min(2, X.ease || 0)); };
function easeLv(down, cap) { const X = x50(); for (const k in X.lv || {}) { const [kind, at] = k.split('@'); if ((['raid', 'rival', 'army', 'slave', 'boss', 'peck'].includes(kind)) || cap) X.lv[k] = clamp(Math.min(X.lv[k] - down, cap || 5), 1, 5); } }
function threatLv(kind, at) { // the same scheduled event always has the same level, from first forecast to arrival, unless a fight in between changes it
  const X = x50(); X.lv ||= {};
  if (X.lvV !== 2) { X.lvV = 2; if (S.mode !== 'challenge') { X.lv = {}; let e = 0; for (const g of (X.grades || []).slice(0, 5)) if (TH[g.kind] && TH[g.kind].combat && g.g >= 3) e++; X.ease = Math.min(2, e); X.lastLv = (X.grades || [])[0] ? X.grades[0].lv : 0; X.restT = S.t + 4 * DAY; } } // older saves had every threat stuck at level 5
  const k = kind + '@' + Math.round(at * 100) / 100;
  if (!X.lv[k]) { X.lv[k] = rollLv(); const ks = Object.keys(X.lv); if (ks.length > 40) delete X.lv[ks[0]]; }
  return X.lv[k];
}
function threatSide(kind, at) { // which side a raid comes from is settled early, so scouts can report it
  const X = x50(); X.sd ||= {}; const k = kind + '@' + Math.round(at * 100) / 100;
  if (!X.sd[k]) { X.sd[k] = R() < 0.5 ? -1 : 1; const ks = Object.keys(X.sd); if (ks.length > 40) delete X.sd[ks[0]]; }
  return X.sd[k];
}
const scoutSees = () => perkM('scout') > 1 || (typeof scoutsOut === 'function' && scoutsOut());
function droughtDue() { // droughts are scheduled now, so they can be forecast
  const X = x50(); if (X.drAt == null) X.drAt = S.t + DAY * (2 + R() * 6);
  if (S.t >= X.drAt) { const lv = threatLv('drought', X.drAt); X.drAt = null; return lv; } return 0;
}

// ---------- perks ----------
const PERKS = [ // small on purpose: perks stack, adding up each time you take one again
  ['atk', 'Sharper jaws', 'Soldiers hit 5% harder.', { atk: 1.05 }],
  ['def', 'Thicker armor', 'Every ant takes 4% less damage.', { def: 0.96 }],
  ['spd', 'Swift feet', 'Workers move 4% faster.', { spd: 1.04 }],
  ['hunger', 'Iron stomachs', 'Ants get hungry 4% more slowly.', { hunger: 0.96 }],
  ['brood', 'Busy nursery', 'Eggs, larvae and pupae grow 5% faster.', { brood: 1.05 }],
  ['lay', 'Fertile queen', 'The queen lays eggs 5% faster.', { lay: 1.05 }],
  ['heal', 'Field medics', 'Hurt ants heal 5% faster.', { heal: 1.05 }],
  ['dig', 'Strong mandibles', 'Digging is 5% faster.', { dig: 1.05 }],
  ['res', 'Curious minds', 'All research you earn is 5% bigger.', { res: 1.05 }],
  ['scout', 'Watchful scouts', 'Forecasts come earlier and say which side a threat comes from. Readiness reads clearer.', { scout: 1.5 }],
  ['room', 'Roomy halls', 'Each growth limit is 3% higher.', { room: 1.03 }],
];
// the first three of a kind count in full; after that each one adds a little less than the one before
const perkUnits = n => n <= 3 ? n : 3 + 4 * (1 - Math.pow(0.8, n - 3));
const perkPct = v => String(Math.round(v * 10) / 10);
const perkText = (P, n) => { const pc = Math.round(Math.abs(Object.values(P[3])[0] - 1) * 100), g = (perkUnits(n + 1) - perkUnits(n)) * pc; return P[0] === 'scout' ? P[2] : P[2].replace(/\d+%/, perkPct(g) + '%'); };
function perkPM() { const X = x50(), pm = {}; for (const [id, n] of Object.entries(X.perks || {})) { const P = PERKS.find(p => p[0] === id); if (!P) continue; for (const [k, v] of Object.entries(P[3])) pm[k] = k === 'scout' ? Math.max(pm[k] || 1, v) : Math.max(0.5, (pm[k] || 1) + (v - 1) * perkUnits(n)); } X.pm = pm; X.pmV = 3; } // stacks by adding (3 picks of +5% = +15%), never compounding; taking Watchful scouts again doesn't stretch forecasts further

// ---------- readiness: rough, never a number ----------
const roomN = k => (S.roomCount && S.roomCount[k]) || 0;
const soldiersN = () => S.ants.filter(a => !a.dead && (a.caste === 'soldier' || a.caste === 'major')).length;
function avgSquadLv() { try { const ids = sqIds(); if (!ids.length) return 1; return ids.reduce((s, i) => s + sqLvl(S.squads[i]), 0) / ids.length; } catch (e) { return 1; } }
function foodPerAnt() { return (S.tot ? S.tot.food : 0) / Math.max(1, S.ants.length); }
function readiness(kind, lv) {
  const f = []; const add = (w, v, t) => f.push({ w, v: clamp(v, 0, 1), t });
  const sol = soldiersN() * (1 + (avgSquadLv() - 1) * 0.15), gates = (S.gates ? S.gates.size : 0) + (S.pebbles && S.pebbles.size ? 1 : 0);
  if (kind === 'raid' || kind === 'rival') { add(0.6, sol / (lv * 6), 'More soldiers'); add(0.2, gates / 2, 'Gates or barricades at the doors'); add(0.2, roomN('barracks') ? 1 : 0, 'A barracks'); }
  else if (kind === 'boss') { add(0.7, sol / (lv * 5), 'More soldiers'); add(0.15, roomN('barracks') ? 1 : 0, 'A barracks'); add(0.15, roomN('rest') ? 1 : 0, 'A rest hall for the wounded'); }
  else if (kind === 'army') { add(0.45, gates / 2, 'Gates or barricades at the doors'); add(0.35, sol / (lv * 4), 'Soldiers on guard'); add(0.2, foodPerAnt() / 0.8, 'Food stored, so foragers can stay in'); }
  else if (kind === 'slave') { add(0.5, sol / (lv * 3), 'Soldiers near the brood'); add(0.3, roomN('pupae') ? 1 : 0, 'A pupa room deep inside'); add(0.2, gates / 1, 'A gate at the door'); }
  else if (kind === 'peck') { add(0.7, sol / (lv * 2), 'Soldiers ready to chase it'); add(0.3, roomN('barracks') ? 1 : 0, 'A barracks'); }
  else if (kind === 'flood') { add(0.4, gates / 2, 'Gates to seal the doors'); add(0.2, (S.awnings ? S.awnings.size : 0) / 2, 'Leaf canopies over doors'); add(0.25, broodHigh(), 'Nursery and larder away from the deepest tunnels'); add(0.15, (S.wheels || []).length, 'A water wheel to pump'); }
  else if (kind === 'hail') { add(0.5, (S.awnings ? S.awnings.size : 0) / 2, 'Leaf canopies for shelter'); add(0.3, foodPerAnt() / 0.8, 'Food stored, so foragers can stay in'); add(0.2, roomN('rest') ? 1 : 0, 'A rest hall'); }
  else if (kind === 'heat') { add(0.35, (S.awnings ? S.awnings.size : 0) / 2, 'Leaf canopies for shade'); add(0.4, foodPerAnt() / 0.8, 'Food stored for the hot hours'); add(0.25, (S.dews || []).length, 'A dew collector'); }
  else if (kind === 'drought') { add(0.5, foodPerAnt() / (0.6 + lv * 0.25), 'A big food store, seeds above all'); add(0.25, roomN('granary') ? 1 : 0, 'A granary'); add(0.25, (S.dews || []).length, 'A dew collector'); }
  else if (kind === 'winter') { add(0.6, foodPerAnt() / (0.6 + lv * 0.3), 'Lots of stored food'); add(0.25, roomN('winterhall') ? 1 : 0, 'A winter hall'); add(0.15, (S.thatch && S.thatch.length) || (typeof upgOn === 'function' && upgOn('fat')) ? 1 : 0, 'A thatch dome or Winter fat'); }
  const score = f.reduce((s, x) => s + x.w * x.v, 0);
  return { score, f, weakest: f.filter(x => x.v < 0.95).sort((a, b) => b.w * (1 - b.v) - a.w * (1 - a.v))[0] }; // what would help most, never something you already have
}
function broodHigh() { // are nursery and larder rooms clear of the very bottom of the nest?
  let deep = 0, hi = 0, n = 0; for (const [k] of S.rooms) { const y = KY(k) - surf(KX(k)); if (y > deep) deep = y; }
  for (const [k, r] of S.rooms) if (r === 'nursery' || r === 'store') { n++; if (KY(k) - surf(KX(k)) < deep * 0.75) hi++; }
  return n ? hi / n : 0;
}
const READY_W = ['Shaky', 'Fair', 'Solid'];
function readyWord(r, wob) { const s = clamp(r.score + (perkM('scout') > 1 ? 0 : wob * 0.12), 0, 1); return s < 0.38 ? 0 : s < 0.68 ? 1 : 2; }
function whenWord(days) { const sc = scoutSees(); if (sc) return days < 0.15 ? 'any moment' : 'in about ' + (Math.round(days * 2) / 2 || 0.5) + (days < 1.25 ? ' day' : ' days'); return days < 0.5 ? 'very soon' : days < 1.5 ? 'in about a day' : days < 3 ? 'in a couple of days' : 'in a few days'; }

// ---------- what's coming ----------
function forecast() {
  const X = x50(), out = [], look = 6 * perkM('scout') * (typeof scoutsOut === 'function' && scoutsOut() ? 1.5 : 1), push = (kind, at, days, extra = {}) => { if (days < -0.05 || days > look) return; out.push({ kind, lv: threatLv(kind, at), days: Math.max(0, days), ...(['raid', 'boss', 'slave', 'army'].includes(kind) ? { side: threatSide(kind, at) } : {}), ...extra }); };
  const nW = workers().length, ba = typeof bossesAllowed === 'function' && bossesAllowed();
  if (X.classMode) return out;
  if (ba && nW >= 35 && !winter()) push('raid', S.nextInvasion, S.nextInvasion - dayOf(S.t));
  if (ba && nW >= 45 && !winter()) push('boss', S.nextBoss, S.nextBoss - dayOf(S.t));
  { const rv = rivalNear(); if (rv && rivalOn()) push('rival', S.nextRaid, S.nextRaid - dayOf(S.t), { side: Math.sign(rv.fx - S.home.x) || 1 }); }
  if (X.armyAt && typeof colonyReady === 'function' && colonyReady(12) && season() !== 3) push('army', X.armyAt, (X.armyAt - S.t) / DAY);
  if (X.armyWarn) out.push({ kind: 'army', lv: X.armyLv || 3, days: Math.max(0, (X.armyWarn - S.t) / DAY), side: X.armySide });
  if (X.slaveAt && colonyReady(18)) push('slave', X.slaveAt, (X.slaveAt - S.t) / DAY);
  if (X.peckAt && colonyReady(8)) push('peck', X.peckAt, (X.peckAt - S.t) / DAY);
  if (X.wx) push(X.wx.k, X.wx.at, (X.wx.at - S.t) / DAY);
  if (X.drAt != null && season() === 1) push('drought', X.drAt, (X.drAt - S.t) / DAY);
  if (season() === 2 && lateOn()) { const yr = Math.floor(S.day / 24); push('winter', yr, 18 - (dayOf(S.t)) % 24); }
  return out.sort((a, b) => a.days - b.days).slice(0, 4);
}

// ---------- the threat director: keeps threats apart so there is time to prepare ----------
const rivalNear = () => S.rival && S.rival.find(r => r.alive && Math.abs(r.fx - S.home.x) < 260);
const rivalOn = () => !S.cfg.peaceful && season() !== 3 && (S.mode !== 'campaign' || S.chapter >= 5);
function threatGap() { return ({ relaxed: 9, normal: 7, hard: 5 })[S.cfg.diff] || 7; } // in-game days between threats (a week on normal) // in-game days between threats
function moveKey(kind, from, to) { const X = x50(), a = kind + '@' + Math.round(from * 100) / 100, b = kind + '@' + Math.round(to * 100) / 100; for (const m of [X.lv, X.sd]) if (m && m[a] !== undefined && m[b] === undefined) { m[b] = m[a]; delete m[a]; } }
function spaceThreats() {
  const X = x50(); if (X.classMode || S.mode === 'challenge') return; const nW = workers().length, ba = typeof bossesAllowed === 'function' && bossesAllowed(), items = [];
  const dayItem = (kind, get, set) => items.push({ kind, t: dayT(get()), set: v => { const nd = Math.ceil(dayOf(v)); moveKey(kind, get(), nd); set(nd); } });
  const tItem = (kind, get, set) => items.push({ kind, t: get(), set: v => { moveKey(kind, get(), v); set(v); } });
  if (ba && nW >= 35 && !winter()) dayItem('raid', () => S.nextInvasion, v => S.nextInvasion = v);
  if (ba && nW >= 45 && !winter()) dayItem('boss', () => S.nextBoss, v => S.nextBoss = v);
  if (rivalNear() && rivalOn() && S.raidEvery === undefined) dayItem('rival', () => S.nextRaid, v => S.nextRaid = v); // campaign and challenge raid rhythms are left alone
  if (X.armyAt && !X.armyWarn && colonyReady(12) && season() !== 3) tItem('army', () => X.armyAt, v => X.armyAt = v);
  if (X.slaveAt && colonyReady(18)) tItem('slave', () => X.slaveAt, v => X.slaveAt = v);
  if (X.peckAt && colonyReady(8)) tItem('peck', () => X.peckAt, v => X.peckAt = v);
  if (X.wx) { const w = X.wx; if (w.told) items.push({ kind: w.k, t: w.at, fixed: 1 }); else tItem(w.k, () => w.at, v => w.at = v); } // once the radio has announced it, it stays put
  if (X.armyWarn) items.push({ kind: 'army', t: X.armyWarn, fixed: 1 });
  if (X.drAt != null) tItem('drought', () => X.drAt, v => X.drAt = v);
  if (X.exp && X.exp.lord) for (const l in X.exp.lord) { const st = X.exp.lord[l]; if (st.st === 'lair' && st.warn) items.push({ kind: 'lord', t: st.wake, fixed: 1 }); else if (st.st === 'march') items.push({ kind: 'lord', t: S.t, fixed: 1 }); } // nothing else lands on top of a land boss
  if (!items.length) return;
  const gap = threatGap() * DAY, calm = 1.5 * DAY, busy = (X.inc || []).some(i => i.kind !== 'winter');
  // winter counts as a threat too: nothing else lands close to the day it starts
  if (lateOn()) { const y0 = Math.floor(S.day / 24) * 24, ws = dayT(y0 + 18); items.push({ kind: 'winter', t: S.t <= ws + gap ? ws : ws + 24 * DAY, fixed: 1 }); }
  const start = Math.max((X.lastStartT ?? -1e9) + gap, (X.lastEndT ?? -1e9) + calm, busy ? S.t + calm : -1e9, X.restT ?? -1e9);
  const taken = items.filter(i => i.fixed).map(i => i.t);
  for (const it of items.filter(i => !i.fixed).sort((a, b) => a.t - b.t)) { // each one takes the first free slot at least a full gap from every other
    let tt = Math.max(it.t, start), guard = 0;
    while (guard++ < 40) { const hit = taken.find(o => Math.abs(o - tt) < gap); if (hit === undefined) break; tt = hit + gap; }
    if (tt !== it.t) { it.set(tt); it.t = tt; } taken.push(it.t); }
}

// ---------- incidents and report cards ----------
function threatBegin(kind, lv) {
  const X = x50(); if (!S || S.demo || X.classMode || !lateOn()) return; X.inc ||= [];
  if (X.inc.some(i => i.kind === kind)) return;
  const r = readiness(kind, lv);
  if (kind !== 'winter') { X.lastStartT = S.t; X.lastLv = lv || 3; if (X.lastLv >= 4) easeLv(0, 3); }
  X.inc.push({ kind, lv: lv || 3, t0: S.t, ants: S.ants.length, lost: 0, stolen: X.stolen || 0, kills: S.stats.kills || 0, ready: readyWord(r, 0), tip: r.weakest ? r.weakest.t : '' });
}
function incOver(i) {
  const X = x50(), C = TH[i.kind] && TH[i.kind].combat, age = (S.t - i.t0) / DAY;
  if (age > (i.kind === 'winter' ? 8 : 3)) return 'time';
  if (C) return age > 0.02 && !S.ents.some(e => !e.dead && C.includes(e.kind)) ? 'won' : null;
  if (i.kind === 'flood' || i.kind === 'hail' || i.kind === 'heat') return X.wxOn ? null : 'won';
  if (i.kind === 'drought') return S.drought ? null : 'won';
  if (i.kind === 'winter') return season() !== 3 ? 'won' : null;
  return 'won';
}
const GRADES = ['A', 'B', 'C', 'D', 'F'], GRADE_COL = ['#f5c242', '#7bd389', '#e8b45a', '#e88a3a', '#e5533d'];
function gradeInc(i, how) {
  const X = x50(), stolen = (X.stolen || 0) - i.stolen, losses = i.lost + stolen; if (i.kind !== 'winter') X.lastEndT = S.t;
  const tol = Math.max(2, i.ants * (0.03 + i.lv * 0.015));
  let g = losses / tol < 0.25 ? 0 : losses / tol < 0.6 ? 1 : losses / tol < 1.1 ? 2 : losses / tol < 1.8 ? 3 : 4;
  if (how === 'time' && TH[i.kind].combat) g = Math.min(4, g + 1); // they never left
  const rw = Math.round(i.lv * [10, 7, 4, 2, 0][g] * perkM('res'));
  if (rw) S.research += rw;
  if (g === 0) { X.picks = (X.picks || 0) + 1; X.pickLater = 0; }
  if (TH[i.kind].combat) { // a beating buys time: the next fights are smaller, and nothing comes for a while
    if (g >= 3) { X.ease = Math.min(2, (X.ease || 0) + 1); easeLv(1, 3); X.restT = S.t + (threatGap() + 2) * DAY; if (S.raidEvery !== undefined && S.nextRaid < S.day + 4) { const to = S.day + 4; moveKey('rival', S.nextRaid, to); S.nextRaid = to; }
      toast('That one hurt. The attackers took losses too, so the next attack will be smaller, and you have time to rebuild.', 'fact'); }
    else if (g <= 1 && X.ease) X.ease--; }
  X.grades ||= []; X.grades.unshift({ kind: i.kind, lv: i.lv, g, day: S.day }); X.grades.length = Math.min(X.grades.length, 30);
  X.rq ||= []; X.rq.push({ kind: i.kind, lv: i.lv, g, lost: i.lost, stolen, kills: (S.stats.kills || 0) - i.kills, rw, ready: i.ready, tip: i.tip });
  try { playSting && playSting(g <= 1 ? 'goal-complete' : 'goal-new'); } catch (e) { }
}
// count losses while something is happening (not old age)
(() => { const ka = window.killAnt; window.killAnt = function (a, why) { try { const X = S && S.x50; if (X && X.inc && X.inc.length && a && !a.dead && why !== 'old') for (const i of X.inc) { if (i.kind === 'winter' && why !== 'starved' && why !== 'killed') continue; i.lost++; } } catch (e) { } return ka.apply(this, arguments); }; })();

// ---------- growth limits ----------
const GROW = [
  [30, () => roomN('store') && roomN('nursery'), 'a larder and a nursery', 'store'],
  [45, () => roomN('rest'), 'a rest hall', 'rest'],
  [65, () => roomN('granary'), 'a granary', 'granary'],
  [90, () => roomN('sun') || roomN('honey'), 'a sun chamber or honeypot vault', 'sun'],
  [125, () => roomN('winterhall'), 'a winter hall', 'winterhall'],
  [170, () => roomN('court'), 'a royal court', 'court'],
  [240, () => (S.sats || []).filter(s => typeof satReady !== 'function' || satReady(s)).length >= 2, '2 finished satellite nests', null],
];
function growthInfo() {
  const n = S.ants.filter(a => !a.dead && a.caste !== 'queen').length + S.brood.length;
  for (const [cap, ok, need, rk] of GROW) { const c = Math.round(cap * perkM('room')); if (!ok()) return { n, cap: c, need, locked: rk && typeof roomOK === 'function' && !roomOK(rk), rk }; }
  return { n, cap: Infinity, need: '' };
}
function growthBlocked() { if (!S || S.mode === 'challenge' || S.demo) return false; const g = growthInfo(); return g.n >= g.cap; }

// ---------- research only from your actions ----------
window.researchTick = function () { }; // no more passive trickle
(() => { const ar = window.addResearch; window.addResearch = function (n, why) { return ar.call(this, Math.round(n * perkM('res') * 10) / 10, why); }; })();
// a colony saved while raids came every day gets four quiet days first, right after loading
X50.ticks.push(() => { if (!S || S.demo || S.mode === 'challenge' || S.near || S.x50 && S.x50.raidFix) return; const X = x50(); X.raidFix = 1; if (S.day > 1 && S.nextRaid < S.day + 4) { S.nextRaid = S.day + 4; } threatLv('rival', S.nextRaid); });
function actionResearch() {
  const X = x50(); X.ar ||= { dug: S.stats.dug || 0, found: S.stats.found || 0, rooms: Object.keys(S.roomCount || {}).filter(k => S.roomCount[k] > 0), exL: S.home.x, exR: S.home.x }; const A = X.ar;
  const dug = S.stats.dug || 0; if (dug - A.dug >= 40) { A.dug += 40; addResearch(2); }
  const fd = S.stats.found || 0; if (fd > A.found) { addResearch(fd - A.found); A.found = fd; }
  for (const k of Object.keys(S.roomCount || {})) if (S.roomCount[k] > 0 && !A.rooms.includes(k)) { A.rooms.push(k); addResearch(4, true); toast('New kind of room: ' + (ROOMS[k] ? ROOMS[k].name : k) + ' (+4 research)', 'good'); }
  let lo = A.exL, hi = A.exR; for (const a of S.ants) if (!a.dead && a.y < surf(a.x) + 2) { if (a.x < lo) lo = a.x; if (a.x > hi) hi = a.x; }
  while (lo <= A.exL - 12) { A.exL -= 12; addResearch(3); if (!X.exTold) { X.exTold = 1; toast('Your scouts mapped new ground (+3 research). Exploring further keeps paying off.', 'good'); } }
  while (hi >= A.exR + 12) { A.exR += 12; addResearch(3); }
}

// ---------- the main tick ----------
X50.ticks.push(() => {
  if (!S || S.demo || S.mode === 'challenge') return; const X = x50();
  if (!X.pm || X.pmV !== 3) perkPM(); // older saves get the new, smaller perk values
  // a new tier: choose a perk
  const t = S.tier || 0; if (X.tierSeen == null) { X.tierSeen = t; X.picks = (X.picks || 0) + Math.min(t, 3); } if (t > X.tierSeen) { X.picks = (X.picks || 0) + (t - X.tierSeen); X.tierSeen = t; X.pickLater = 0; }
  // winter is a test
  const se = season(); if (se === 3 && X.lastSe === 2) threatBegin('winter', threatLv('winter', Math.floor(S.day / 24))); X.lastSe = se;
  // report cards
  if (X.inc && X.inc.length) X.inc = X.inc.filter(i => { const how = incOver(i); if (how) { gradeInc(i, how); return false; } return true; });
  // growth limit reached
  const gi = growthInfo(); X.capN = gi.cap !== Infinity && gi.n >= gi.cap ? (X.capN || 0) + 1 : 0; if (X.capN > 5 && X.capTold !== gi.cap) { X.capTold = gi.cap; toast('Your colony is full at ' + gi.cap + '! Build ' + gi.need + ' so the queen can keep laying.', 'bad'); }
  actionResearch(); spaceThreats();
});
// pop report cards and perk picks when nothing else is open
setInterval(() => { try {
  if (!S || S.demo || !$('modal').classList.contains('hidden')) return; const X = S.x50; if (!X) return;
  if (X.rq && X.rq.length) return showReport(X.rq.shift());
  if (X.picks > 0 && !X.pickLater) showPerks();
} catch (e) { } }, 900);

function showReport(r) {
  const T = TH[r.kind], G = GRADES[r.g], col = GRADE_COL[r.g];
  const say = ['Flawless. The colony barely noticed.', 'Well handled.', 'You got through it, with some losses.', 'That one hurt.', 'The colony took a beating.'][r.g], nm = T.n[0].toUpperCase() + T.n.slice(1);
  modal(`<div class="card rcard"><div class="hero">${pic(TH_PIC[r.kind] || 'n:raid')}<div class="ht"><div class="sub">Report card · level ${r.lv}</div><h2>${esc(nm)}</h2></div><div class="seal" style="--gc:${col}"><span>${G}</span></div></div>
    <p class="lead" style="font-size:16px">${say}</p>
    ${tiles([tile('g:lost', r.lost, 'ants lost', r.lost ? 'bad' : 'good'), r.stolen ? tile('r:pupae', r.stolen, 'pupae stolen', 'bad') : '', T.combat ? tile('g:fight', Math.max(0, r.kills), 'enemies beaten') : '', r.sol ? tile('p:def', `${r.eng}/${r.sol}`, 'soldiers in the fight', r.eng < r.sol * 0.5 ? 'bad' : 'good') : tile('p:def', READY_W[r.ready] || READY_W[READY_W.length - 1], 'how ready you were')])}
    <div class="rpill"><img src="${hudIcon('Research')}" alt="">${r.rw ? `+${r.rw} research` : 'No research this time'}</div>${r.g === 0 ? '<p class="okk" style="font-size:15px;margin:4px 0">Top marks! You get a bonus perk.</p>' : ''}
    ${r.g > 0 && r.tip ? `<div class="rw" style="margin-top:8px">${pic('n:pip')}<div><b>Next time</b><small style="font-size:14px">${esc(r.tip)}${/[.!?]$/.test(r.tip) ? '' : '.'}</small></div></div>` : ''}
    <div class="row2"><button class="btn sun" onclick="closeModal()">${r.g === 0 ? 'Collect and choose' : 'Collect'}</button>${r.g > 0 && r.act && r.act.length ? `<button class="btn ghost" onclick="${r.act[1]}">${esc(r.act[0])}</button>` : ''}</div></div>`, { dismiss: true });
}
const winkAnt = `<svg viewBox="0 0 96 84" aria-hidden="true"><defs><radialGradient id="wka" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#e8925a"/><stop offset=".55" stop-color="#b4552a"/><stop offset="1" stop-color="#6a2a12"/></radialGradient></defs><g fill="none" stroke="#3a1608" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="M36 26Q30 12 16 11"/><path class="wkt" d="M60 26Q66 10 82 12"/></g><g fill="none" stroke="#b4552a" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"><path d="M36 26Q30 12 16 11"/><path class="wkt" d="M60 26Q66 10 82 12"/></g><path d="M48 18C70 18 82 32 80 50C78 68 64 78 48 78C32 78 18 68 16 50C14 32 26 18 48 18Z" fill="url(#wka)" stroke="#3a1608" stroke-width="3"/><path d="M26 34Q34 23 50 23" fill="none" stroke="#ffd2a8" stroke-width="3.5" stroke-linecap="round" opacity=".6"/><ellipse cx="33" cy="47" rx="8.5" ry="10.5" fill="#1a0c08"/><circle cx="36" cy="43" r="3.4" fill="#fff"/><circle cx="30.5" cy="51" r="1.6" fill="#fff" opacity=".7"/><path class="wke" d="M55 49Q63 41 72 48" fill="none" stroke="#1a0c08" stroke-width="4.4" stroke-linecap="round"/><path d="M36 63Q49 73 63 61" fill="none" stroke="#2a0e06" stroke-width="3.6" stroke-linecap="round"/><ellipse cx="24" cy="60" rx="5" ry="3" fill="#ff9a7a" opacity=".55"/><ellipse cx="73" cy="59" rx="5" ry="3" fill="#ff9a7a" opacity=".55"/></svg>`;
function showPerks() {
  const X = x50(); const own = X.perks || {}; const pool = PERKS.slice(); const pick = [];
  if (performance.now() - (Music.stingT || -1e9) > 15000) playSting('goal-complete'); // once, as the choice opens (the new-tier fanfare may be playing already)
  X.offer ||= null; if (!X.offer) { while (pick.length < 3 && pool.length) pick.push(pool.splice(Math.floor(R() * pool.length), 1)[0][0]); X.offer = pick; }
  { const s = X.offer.indexOf('scout'); if (s >= 0 && own.scout) { const left = PERKS.filter(p => !X.offer.includes(p[0])); X.offer[s] = left[Math.floor(R() * left.length)][0]; } } // Watchful scouts does nothing more the second time, so it isn't offered again
  const cards = X.offer.map(id => { const P = PERKS.find(p => p[0] === id); const n = own[id] || 0, pc = Math.round(Math.abs(Object.values(P[3])[0] - 1) * 100); return `<button class="perkc" data-p="${id}"><span class="pkpic"><img src="${perkIcon(id)}" alt="">${n ? `<em>×${n}</em>` : ''}</span><span class="pktx"><b>${esc(P[1])}</b><span class="pkd">${esc(perkText(P, n))}</span>${n ? `<i>${perkPct(perkUnits(n) * pc)}% → ${perkPct(perkUnits(n + 1) * pc)}%</i>` : ''}</span></button>`; }).join('');
  modal(`<div class="card pkcard"><h2 class="pkh">New perk${X.picks > 1 ? `<em>×${X.picks}</em>` : ''}</h2><div class="perks">${cards}</div>
    <div class="pkft"><div class="pkwk">${winkAnt}<span>Yes, they stack</span></div><button class="btn ghost" id="pkLater">Decide later</button></div></div>`);
  document.querySelectorAll('.perkc').forEach(b => b.onclick = () => { const X = x50(); X.perks ||= {}; X.perks[b.dataset.p] = (X.perks[b.dataset.p] || 0) + 1; X.picks = Math.max(0, X.picks - 1); X.offer = null; perkPM(); closeModal(); const P = PERKS.find(p => p[0] === b.dataset.p); toast('Perk chosen: ' + P[1] + '. ' + perkText(P, X.perks[P[0]] - 1), 'good'); });
  $('pkLater').onclick = () => { x50().pickLater = 1; closeModal(); };
}

// ---------- the Coming up panel ----------
(() => {
  const css = document.createElement('style'); css.textContent = `
#trials{position:absolute;right:max(8px,env(safe-area-inset-right));top:200px;width:min(252px,46vw);padding:9px 11px 10px;font-size:13px;z-index:5;color:var(--txt)}
#trials h3{margin:0 0 4px;font-size:14px;font-weight:700;color:var(--sun);display:flex;align-items:center;gap:6px;cursor:pointer}
#trials h3 .chev{transition:transform .2s;font-size:11px}#trials.min h3 .chev{transform:rotate(-90deg)}#trials.min .tbody{display:none}
#trials .trow{display:block;width:100%;text-align:left;background:rgba(0,0,0,.22);border:1px solid rgba(232,186,110,.22);border-radius:9px;padding:6px 8px;margin:5px 0 0;color:inherit;font:inherit;cursor:pointer}
#trials .trow.now{border-color:#e5533d;background:rgba(120,20,10,.35)}
#trials .tl{display:flex;align-items:center;gap:6px;font-weight:700}#trials .lv{display:inline-flex;gap:2px}#trials .lv i{width:6px;height:10px;border-radius:2px;background:rgba(255,255,255,.15)}#trials .lv i.on{background:#e86a4a}
#trials .ts{color:var(--dim);font-size:12px;margin-top:2px;display:flex;justify-content:space-between;gap:6px}
#trials .rd{display:inline-flex;gap:2px;align-items:center}#trials .rd i{width:12px;height:5px;border-radius:3px;background:rgba(255,255,255,.15)}
#trials .tips{margin:5px 0 0;padding:0;list-style:none;font-size:12px}#trials .tips li{margin:2px 0;color:#e9dcc6}#trials .tips li.ok{color:#9be29b}#trials .tips li:before{content:'• '}#trials .tips li.ok:before{content:'✓ '}
#trials .grow{margin-top:7px;font-size:12px}#trials .gbar{height:5px;border-radius:3px;background:rgba(0,0,0,.45);overflow:hidden;margin:3px 0}#trials .gbar i{display:block;height:100%;background:linear-gradient(90deg,#7bd389,#cfe86a)}#trials .gbar.full i{background:#e5533d}
#trials .pk{margin-top:7px;width:100%;min-height:32px;font-size:13px;animation:pkp 1.6s ease-in-out infinite}@keyframes pkp{50%{box-shadow:0 0 14px rgba(245,194,66,.7)}}
#trials .calm{color:var(--dim);font-size:12px;margin:4px 0 0}
.rcard{max-width:420px}.rtop{display:flex;gap:14px;align-items:center;margin:4px 0 8px}.rtop h2{margin:0}.rtop .say{margin:4px 0 0;font-size:14px;color:var(--dim)}
.seal{flex:0 0 74px;height:74px;border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle at 35% 30%,rgba(255,255,255,.55),transparent 45%),var(--gc);box-shadow:inset 0 -6px 0 rgba(0,0,0,.25),0 0 0 4px rgba(0,0,0,.35),0 0 0 6px var(--gc),0 6px 18px rgba(0,0,0,.5);transform:rotate(-8deg);animation:stamp .45s cubic-bezier(.2,1.6,.4,1)}
.seal span{font:900 44px Gluten,Fredoka,sans-serif;color:#2a1608;text-shadow:0 2px 0 rgba(255,255,255,.35)}@keyframes stamp{0%{transform:scale(2.2) rotate(-20deg);opacity:0}100%{transform:scale(1) rotate(-8deg);opacity:1}}
.rrows{display:grid;gap:4px;margin:6px 0}.rrows div{display:flex;justify-content:space-between;background:rgba(0,0,0,.2);border-radius:8px;padding:5px 10px;font-size:14px}
.rreward{margin:8px 0 4px;font-weight:700;color:#cfe86a}.rtip{font-size:14px;margin:6px 0}
.card.pkcard{width:min(780px,100%);max-width:780px}.pkh em{display:inline-block;margin-left:10px;padding:1px 11px;border-radius:99px;font:800 17px Fredoka,sans-serif;font-style:normal;color:#3a1f06;background:radial-gradient(circle at 38% 28%,#fff6c4,#f7c948 55%,#b87714);vertical-align:middle}.pkft{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:4px}.pkwk{display:flex;align-items:center;gap:12px}.pkwk svg{width:58px;height:51px;flex:none;filter:drop-shadow(0 3px 4px rgba(0,0,0,.5))}.pkwk span{position:relative;padding:8px 15px;border-radius:14px;background:#fff3d6;color:#3a2010;font:700 15px Nunito,sans-serif}.pkwk span::before{content:'';position:absolute;left:-8px;top:50%;margin-top:-7px;border:7px solid transparent;border-right-color:#fff3d6;border-left:0}.wkt{transform-origin:60px 26px;animation:wkt 2.4s ease-in-out infinite}@keyframes wkt{0%,70%,100%{transform:none}80%{transform:rotate(9deg)}90%{transform:rotate(-5deg)}}@media (prefers-reduced-motion:reduce){.wkt{animation:none}}.perks{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin:12px 0 14px}
.perkc{position:relative;display:flex;flex-direction:column;padding:7px;border-radius:16px;border:2px solid #1c0f06;background:linear-gradient(180deg,#5d3d23,#38220f 55%,#24150a);color:var(--txt);font:inherit;cursor:pointer;text-align:center;overflow:hidden;box-shadow:inset 0 0 0 1.5px #c9964a,inset 0 0 0 4px rgba(0,0,0,.35),0 5px 0 #150a04,0 12px 22px rgba(0,0,0,.5);transition:transform .16s,box-shadow .16s,filter .16s;animation:pkin .38s cubic-bezier(.2,1.3,.4,1) backwards}
.perkc:nth-child(2){animation-delay:.07s}.perkc:nth-child(3){animation-delay:.14s}@keyframes pkin{0%{transform:translateY(26px) scale(.94);opacity:0}}
.perkc:hover,.perkc:focus-visible{transform:translateY(-5px);outline:none;filter:brightness(1.08);box-shadow:inset 0 0 0 2.5px #ffd874,inset 0 0 0 5px rgba(0,0,0,.3),0 5px 0 #150a04,0 0 26px rgba(255,196,80,.5),0 16px 26px rgba(0,0,0,.55)}.perkc:active{transform:translateY(2px)}
.pkpic{position:relative;display:block;border-radius:11px;box-shadow:0 0 0 2px #1c0f06,0 0 0 3.5px #a8763a;flex:none}.pkpic img{display:block;width:100%;aspect-ratio:312/216;object-fit:cover;border-radius:11px}.pkpic::after{content:'';position:absolute;inset:0;border-radius:11px;box-shadow:inset 0 2px 8px rgba(0,0,0,.55),inset 0 -1px 0 rgba(255,230,170,.25);pointer-events:none}
.pkpic em{position:absolute;right:-1px;bottom:-11px;z-index:1;min-width:34px;height:34px;padding:0 5px;box-sizing:border-box;border-radius:17px;display:grid;place-items:center;font:800 16px Fredoka,sans-serif;color:#3a1f06;background:radial-gradient(circle at 38% 28%,#fff6c4,#f7c948 50%,#b87714);border:2px solid #2a1406;box-shadow:0 3px 7px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,255,255,.7)}
.pktx{display:flex;flex-direction:column;align-items:center;gap:6px;padding:15px 6px 8px;flex:1}.perkc b{font:700 19px/1.15 Gluten,Fredoka,sans-serif;color:#ffd968;text-shadow:0 2px 0 #1c0f06}.pkd{font-size:14px;line-height:1.35;color:#f6e9d2}
.perkc i{margin-top:auto;font-style:normal;font-weight:700;font-size:12.5px;color:#cdf5a4;background:rgba(0,0,0,.36);border-radius:999px;padding:4px 11px}
@media (max-width:640px){.perks{grid-template-columns:1fr;gap:11px}.perkc{flex-direction:row;text-align:left;align-items:stretch}.pkpic{width:44%;max-width:200px;align-self:center}.pkpic em{bottom:-3px;right:-3px}.pktx{align-items:flex-start;justify-content:center;padding:4px 4px 4px 13px;gap:5px}.perkc b{font-size:18px}.pkd{font-size:13.5px}.perkc i{margin-top:2px}}
@media (max-height:470px) and (min-width:641px){.pkcard{padding:12px 20px}.pkcard h2+p{display:none}.perks{margin:6px 0 8px}.pkpic img{aspect-ratio:312/140}.pktx{padding:11px 4px 4px;gap:3px}.perkc b{font-size:16px}.pkd{font-size:12.5px;line-height:1.25}.perkc i{padding:2px 9px}}
@media (prefers-reduced-motion:reduce){.perkc{animation:none;transition:none}}`;
  document.head.appendChild(css);
  const el = document.createElement('div'); el.id = 'trials'; el.className = 'panel hidden'; document.body.appendChild(el);
  el.addEventListener('click', e => {
    if (e.target.closest('h3')) { el.classList.toggle('min'); try { localStorage.setItem('uf_trialsMin', el.classList.contains('min') ? '1' : '0'); } catch (er) { } return; }
    if (e.target.closest('.pk')) { x50().pickLater = 0; showPerks(); return; }
    const r = e.target.closest('.trow'); if (r) { const X = x50(); const isOpen = !!r.querySelector('.tips'); X.trOpen = isOpen ? 'none' : r.dataset.k; drawTrials(true); }
  });
  try { if (localStorage.getItem('uf_trialsMin') === '1' || (localStorage.getItem('uf_trialsMin') === null && innerWidth <= 640)) el.classList.add('min'); } catch (e) { }
  setInterval(() => { try { drawTrials(); } catch (e) { } }, 1000);
})();
let trialsKey = '';
function drawTrials(force) {
  const el = $('trials'); if (!el) return;
  if (!S || S.demo || S.mode === 'challenge' || S.site === 'pick' || S.site === 'scout') { el.classList.add('hidden'); return; }
  const X = x50(), mm = $('minimap'); if (mm && !mm.classList.contains('hidden')) { const r = mm.getBoundingClientRect(); if (r.height) { el.style.top = Math.round(r.bottom + 8) + 'px'; el.style.right = Math.max(8, Math.round(innerWidth - r.right)) + 'px'; } }
  const lvp = lv => `<span class="lv">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= lv ? 'on' : ''}"></i>`).join('')}</span>`;
  const rdp = w => `<span class="rd">${[0, 1, 2].map(i => `<i style="background:${i <= w ? ['#e5533d', '#e8b45a', '#7bd389'][w] : ''}"></i>`).join('')} ${READY_W[w]}</span>`;
  const rows = [];
  for (const i of X.inc || []) rows.push(alRow(i, lvp)); // alarm.js: where they are, what they want, what to do
  const WIN = scoutSees() ? 4 : 3; // only the next threat shows, and only once it is close
  for (const f of (X.inc && X.inc.length ? [] : forecast().filter(f => f.days <= (typeof fcWindow === 'function' ? fcWindow(f, WIN) : WIN)).sort((a, b) => a.days - b.days).slice(0, 1))) { if ((X.inc || []).some(i => i.kind === f.kind)) continue;
    rows.push(fcRow(f, lvp, rdp, rows.length === 0)); } // forecast.js: how much it says depends on what the colony has found, built and researched
  if (typeof enRow === 'function') { const er = enRow(); if (er) rows.push(er); }
  if (typeof xpRow === 'function') { const xr = xpRow(); if (xr) rows.push(xr); } // worldmap.js: scouts, outposts and land bosses
  const gi = growthInfo(), gp = gi.cap === Infinity ? 1 : Math.min(1, gi.n / gi.cap);
  const grow = gi.cap === Infinity ? '' : `<div class="grow"><div style="display:flex;justify-content:space-between"><span>Ants and brood</span><b>${gi.n} / ${gi.cap}</b></div><div class="gbar ${gp >= 1 ? 'full' : ''}"><i style="width:${(gp * 100).toFixed(0)}%"></i></div><span style="color:var(--dim)">${gp >= 1 ? 'Full! ' : ''}Build ${esc(gi.need)} to grow past ${gi.cap}.${gi.locked ? ulGrowText(gi.rk) : ''}</span></div>`;
  const pk = X.picks > 0 ? `<button class="btn pk">★ Choose a perk${X.picks > 1 ? ' (' + X.picks + ')' : ''}</button>` : '';
  const html = `<h3><span class="chev">▾</span>Coming up</h3><div class="tbody">${rows.join('') || '<p class="calm">All quiet for now. Scouts will warn you when something is on the way.</p>'}${grow}${pk}</div>`;
  if (html !== trialsKey || force) { trialsKey = html; el.innerHTML = html; }
  el.classList.toggle('hidden', !lateOn() || !(typeof ideaOn === 'function' ? ideaOn('trials', true) : true));
}
x50fact('reports', 'Colony', 'Getting ready', 'Real ant colonies prepare for hard times: they stockpile seeds before a drought, plug their doors before rain and keep soldiers near the entrance when raiders are about. Colonies that prepare well lose far fewer ants.');
