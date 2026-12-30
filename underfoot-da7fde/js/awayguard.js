// awayguard.js — two things. When nobody has touched the game for two minutes, squads without orders guard the nest by themselves and
// go after anything that comes near. And after a fight, the report card looks at what really happened before it gives advice.
'use strict';
let lastTouch = performance.now(), awayOn = false;
for (const ev of ['pointerdown', 'keydown', 'wheel', 'touchstart']) addEventListener(ev, () => { lastTouch = performance.now(); if (awayOn) awayEnd(); }, { capture: true, passive: true });
const AWAY_MS = 120000, awayNow = () => performance.now() - lastTouch > AWAY_MS;
const awayFoe = () => S.home ? nearestCreature(S.home.x, S.home.y, 30, c => !c.dead && c.def && c.def.hostile && !(c.stuck > S.t + 1e6) && !(c.gaveUp > S.t)) : null;
function awayStart() { let n = 0; (S.squads || []).forEach((q, i) => { if (!q || q.flag || dutyOf(q) !== 'free' || !sqMembers(i).length) return; q.duty = { k: n % 3 === 1 ? 'pbelow' : 'pabove', auto: 1 }; for (const a of sqMembers(i)) a.pt = null; n++; }); awayOn = true; if (n) x50().away = { t: S.t, n, kills: S.stats.kills || 0 }; }
function awayEnd() { awayOn = false; if (!S || !S.squads) return; const A = S.x50 && S.x50.away; let n = 0; for (const q of S.squads) if (q && q.duty && q.duty.auto) { q.duty = { k: 'free' }; n++; } if (A && n) { const k = (S.stats.kills || 0) - A.kills; if (k > 0) toast(`While you were away, your soldiers kept watch and beat ${k} ${k === 1 ? 'enemy' : 'enemies'}.`, 'good'); } if (S.x50) S.x50.away = null; }
X50.ticks.push(() => { if (S.demo || S.mode === 'challenge' || S.mode === 'match') return; if (!awayOn && awayNow()) awayStart(); else if (!awayOn && S.squads && S.squads.some(q => q && q.duty && q.duty.auto)) awayEnd(); });
{ const sb = window.soldierBrain; window.soldierBrain = function (a) { const q = S.squads && sqQ(sqOf(a)); if (q && q.duty && q.duty.auto && !q.flag && !a.retreat && a.hp > a.maxHp * (q.fall ?? 0.35)) { const c = awayFoe(); if (c && chase(a, c, 'Defending the nest from the ' + c.def.name.toLowerCase())) return; } return sb.apply(this, arguments); }; }

// ---------- what really happened in a fight ----------
X50.ticks.push(() => { const X = S.x50; if (!X || !X.inc) return; for (const i of X.inc) { const C = TH[i.kind] && TH[i.kind].combat; if (!C) continue; const F = fighters(); i.sol = Math.max(i.sol || 0, F.length); i.away ??= performance.now() - lastTouch > 60000; i.duty ??= (S.squads || []).some((q, k) => q && (q.flag || (dutyOf(q) !== 'free' && dutyOf(q) !== 'scout')) && sqMembers(k).length); if (!i.duty && (S.squads || []).some(q => q && q.flag)) i.duty = true;
    const foes = S.ents.filter(e => !e.dead && C.includes(e.kind)); if (!foes.length) continue; i.eng ||= {}; for (const a of F) if (!i.eng[a.id] && foes.some(e => Math.abs(e.px - a.px) < 6 && Math.abs(e.py - a.py) < 6)) i.eng[a.id] = 1; } });
// the advice: [words, button label, what the button does]
function fightAdvice(i) { const T1 = TH[i.kind], n = i.sol || soldiersN(), eng = Object.keys(i.eng || {}).length, want = Math.ceil(i.lv * ({ boss: 5, raid: 6, rival: 6, army: 4, slave: 3, peck: 2 }[i.kind] || 4) / (1 + (avgSquadLv() - 1) * 0.15)), sq = ['Set a patrol', "closeModal();sqScreen()"];
  if (!T1 || !T1.combat) return null; if (!n) return ['You had no soldiers. Raise some first.', 'Open jobs', "closeModal();jobsScreen&&jobsScreen()"];
  if (!i.duty && eng < n * 0.6) return [`No squad was on patrol or guard${i.away ? ' while you were away' : ''}, so ${eng ? `only ${eng} of your ${n} soldiers joined in` : `none of your ${n} soldiers joined in`}. Put one squad on patrol.`, ...sq];
  if (eng < n * 0.5) return [`Only ${eng} of your ${n} soldiers reached the fight. Plant a rally flag on the enemy, or guard the door.`, ...sq];
  if (n < want) return [`You had ${n} soldiers. About ${want} would be safe at level ${i.lv}.`];
  if (!i.duty) return ['No squad was on patrol. One near the nest would meet the enemy sooner.', ...sq];
  const r = readiness(i.kind, i.lv), w = r.f.filter(q => q.v < 0.95).sort((a, b) => b.w * (1 - b.v) - a.w * (1 - a.v))[0]; if (w) return [w.t + ' would help.'];
  return ['You had enough soldiers and rooms. Use squad abilities during the fight, and let the wounded fall back early.', 'Open squads', "closeModal();sqScreen()"]; }
{ const gi = window.gradeInc; window.gradeInc = function (i, how) { const n0 = (S.x50.rq || []).length, r = gi.apply(this, arguments); try { const q = S.x50.rq[S.x50.rq.length - 1]; if (S.x50.rq.length > n0 && q) { const a = fightAdvice(i); q.eng = Object.keys(i.eng || {}).length; q.sol = i.sol || 0; if (a) { q.tip = a[0]; q.act = a.slice(1); if (q.sol && !i.duty && q.ready === 2) q.ready = 1; } else if (q.tip) { const rd = readiness(i.kind, i.lv).f.find(f => f.t === q.tip); if (rd && rd.v >= 0.95) q.tip = ''; } } } catch (e) { console.error('report', e); } return r; }; }

// ---------- saving: an ant or creature that points at another live one (brood being carried, say) could make a loop that no save can hold ----------
{ const se = window.serialize; window.serialize = function () { const d = se.apply(this, arguments); if (!d || !S) return d; const live = new Set([...S.ants, ...S.ents, ...S.brood]); for (const l of [d.ants, d.ents, d.brood]) for (const o of l || []) for (const k in o) { const v = o[k]; if (v && typeof v === 'object' && live.has(v)) { const q = {}; for (const j in v) if (!(v[j] && typeof v[j] === 'object' && live.has(v[j])) && j !== 'path' && j !== 'def' && typeof v[j] !== 'function') q[j] = v[j]; o[k] = q; } } return d; }; }
