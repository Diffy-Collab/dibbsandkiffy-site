// newsongs.js — the fourteen songs added on Dec 31, 2026, and the moments they belong to.
'use strict';
Object.assign(TRACK_NAMES, { 'theme-march': 'Theme March', 'story-won': 'Winning the Story', 'giant-in-the-dark': 'Giant in the Dark', 'war-in-the-treetops': 'War in the Treetops', 'among-the-giants': 'Among the Giants', 'fire-mountain': 'Fire Mountain', 'salt-and-tide': 'Salt and Tide', 'ice-and-fog': 'Ice and Fog', 'festival-night': 'Festival Night', supercolony: 'Supercolony', 'pip-shows-the-way': 'Pip Shows the Way', 'snow-on-the-meadow': 'Snow on the Meadow', 'desert-sun': 'Desert Sun', 'jungle-canopy': 'Jungle Canopy' });
Object.assign(PRIORITY, { 'war-in-the-treetops': 95, 'giant-in-the-dark': 92, 'theme-march': 65, 'festival-night': 55, 'pip-shows-the-way': 56 });
MUSIC_EXTRA.add('supercolony'); Music.have.add('supercolony');
const LAND_SONG = { redwood: 'among-the-giants', shroom: 'among-the-giants', volcano: 'fire-mountain', tar: 'fire-mountain', ocean: 'salt-and-tide', glacier: 'ice-and-fog', bog: 'ice-and-fog', desert: 'desert-sun', jungle: 'jungle-canopy' };
// December to February the title screen plays its snowy version
const titleSong = (m = new Date().getMonth()) => m === 11 || m < 2 ? 'snow-on-the-meadow' : 'main-theme';
// Pip's own tune: a new colony's first days, for as long as he still has beginner tips to give
function pipTune() { const X = S.x50; if (S.mode !== 'sandbox' || S.day >= 3 || !X || !X.pip || !ideaOn('pip', true)) return false; return ['dig', 'worker', 'food'].some(k => !X.pip[k]); }
// a boss that is awake, with your soldiers on it or your eyes on it
function bossFight() { const near = (x, y, r) => Math.abs(cam.x - x) < r && Math.abs(cam.y - y) < r, lair = typeof lairList === 'function' ? lairList() : [], march = typeof lordMarching === 'function' && S.x50 ? lordMarching() : null, lord = march ? lordEnt(march) : null;
  for (const c of S.ents) { if (c.dead) continue; const den = c.lairBoss && c.lair !== undefined && (lair.find(l => l.i === c.lair) || {}).awake; if (!(c.called && c.lairBoss) && !den && c !== lord) continue; if (near(c.x, c.y, 24) || nearestAnt(c.x, c.y, 9, isFighter)) return true; }
  return false; }
function treeWar() { const Q = sky(); if (!Q) return false; const C = S.x50.call; if (!(Q.st === 1 && Q.up) && !(C && C.sky)) return false; return skyUp(Math.round(cam.x), Math.round(cam.y)) || S.ants.some(a => !a.dead && isFighter(a) && skyUp(a.x, a.y)); }
// soldiers setting out: the march plays for a little over a minute after a flag is planted, or until trouble starts
let marchKey = '', marchT = -1e9, marchS = null;
function marchOn() { const key = (S.squads || []).map(q => q.flag ? Math.round(q.flag.x) + ',' + Math.round(q.flag.y) : '').join('|'), now = performance.now(); if (marchS !== S) { marchS = S; marchKey = key; marchT = -1e9; }
  if (key !== marchKey) { const was = marchKey.split('|'); if (key.split('|').some((k, i) => k && k !== was[i] && !(S.squads[i].flag.on !== undefined && was[i]))) marchT = now; marchKey = key; } if (!key.replace(/\|/g, '')) marchT = -1e9; return now - marchT < 75000 && fighters().length >= 5; }
{ const mp = window.musicPick, pl = window.musicPool;
  window.musicPick = function () { if (!S || S.demo) return titleSong(); if (Music.hold || (Music.year && Music.yearOpen)) return mp.apply(this, arguments); const march = marchOn(); if (treeWar()) return 'war-in-the-treetops'; if (bossFight()) return 'giant-in-the-dark';
    const b = mp.apply(this, arguments); if ((PRIORITY[b] || 10) >= 60 || b === Music.year) return b; if (march) return 'theme-march'; if (pipTune() && b !== 'rainstorm') return 'pip-shows-the-way'; const F = S.x50 && S.x50.fest; if (F && S.t < F.until && cam.y < surf(Math.round(cam.x)) + 30) return 'festival-night';
    const L = typeof rareAt === 'function' && rareAt(Math.round(cam.x)); if (L && LAND_SONG[L.k] && cam.y < surf(Math.round(cam.x)) + 30) return LAND_SONG[L.k]; if (b === 'rainstorm') return b; if (!L && LAND_SONG[LAND] && (b === 'sunny-surface' || b === 'spring-morning' || (b === 'cozy-nest' && cam.y < surf(Math.round(cam.x)) + 12))) return LAND_SONG[LAND]; return b; };
  // in a rare land its own song comes first, mixed with the traveling song so a colony living there never hears just one
  window.musicPool = function (base) { const song = Object.values(LAND_SONG).includes(base); if (song) return [base, 'wandering-trails', isNight() ? 'starlit-meadow' : 'tunnel-hum']; const P = pl.apply(this, arguments); return S && !S.demo && S.ants && S.ants.length >= 90 && (base === 'cozy-nest' || base === 'sunny-surface') ? [...P, 'supercolony'] : P; }; }
