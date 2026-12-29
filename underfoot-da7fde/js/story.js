// The 50-idea expansion, part 5: story and records. Dibbs and Kiffy host the campaign like a nature show, a fact of the day,
// a Journal screen (the queen's diary, a naturalist's sketchbook, the family tree of queens, the memorial garden),
// pebble markers for fallen heroes, and a challenge editor with shareable codes.
'use strict';
// ---------- 36. Dibbs and Kiffy, nature-show hosts ----------
const HOST = { kiffy: { n: 'Kiffy', scarf: '#4fbf5a' }, dibbs: { n: 'Dibbs', scarf: '#f2803a' } };
const penguinArt = {};
function penguinImg(who) { if (penguinArt[who]) return penguinArt[who]; const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'), s = HOST[who].scarf;
  g.fillStyle = '#1e2430'; g.beginPath(); g.ellipse(48, 56, 34, 38, 0, 0, TAU); g.fill(); g.fillStyle = '#fbf6ea'; g.beginPath(); g.ellipse(48, 64, 22, 28, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(48, 42, 24, 20, 0, 0, TAU); g.fill();
  g.fillStyle = '#1e2430'; g.beginPath(); g.ellipse(48, 24, 30, 16, 0, Math.PI, 0); g.fill(); g.beginPath(); g.moveTo(18, 26); g.quadraticCurveTo(48, 40, 78, 26); g.lineTo(78, 20); g.lineTo(18, 20); g.fill();
  g.fillStyle = '#1a1a1a'; for (const x of [38, 58]) { g.beginPath(); g.arc(x, 40, 4.5, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 1.5, 38.5, 1.6, 0, TAU); g.fill(); g.fillStyle = '#1a1a1a'; }
  g.fillStyle = '#ff9a2a'; g.beginPath(); g.moveTo(41, 47); g.quadraticCurveTo(48, 58, 55, 47); g.quadraticCurveTo(48, 44, 41, 47); g.fill(); g.fillStyle = 'rgba(255,130,130,.45)'; for (const x of [30, 66]) { g.beginPath(); g.ellipse(x, 50, 5, 3, 0, 0, TAU); g.fill(); }
  g.fillStyle = s; g.beginPath(); g.moveTo(20, 62); g.quadraticCurveTo(48, 74, 76, 62); g.lineTo(76, 70); g.quadraticCurveTo(48, 82, 20, 70); g.fill(); g.beginPath(); g.moveTo(58, 72); g.lineTo(70, 92); g.lineTo(60, 92); g.lineTo(52, 74); g.fill();
  return (penguinArt[who] = c.toDataURL()); }
const HOST_LINES = [
  [['kiffy', 'Welcome to Underfoot! Down there is a brand-new queen, all alone, about to start an empire.'], ['dibbs', 'She seals herself in and lives off her own body fat until her first workers hatch. Tough lady.']],
  [['dibbs', 'Her first daughters are up! Time to send the bravest ones outside to find food.'], ['kiffy', 'Watch the trails. Every ant that finds food leaves a scent line for the others to follow.']],
  [['kiffy', 'A real home needs rooms. Nurseries for the babies, a larder for snacks...'], ['dibbs', '...and a trash heap. Ants are tidier than most people I know.']],
  [['dibbs', 'Aphids! The ants guard them like tiny cows and drink the sweet honeydew they make.'], ['kiffy', 'Keep an eye out for ladybugs. To a ladybug, an aphid herd is an all-you-can-eat buffet.']],
  [['kiffy', 'Rain and cold are coming. Plug the entrances and stock up before winter.'], ['dibbs', 'In the cold, ants slow down and huddle deep underground. No snowball fights for them.']],
  [['dibbs', 'Uh-oh. A rival colony wants this land. Time to raise some soldiers.'], ['kiffy', 'Rally flags send your squads where you need them. Pick your battles!']],
  [['kiffy', 'The big moment: winged young queens, ready for their mating flight.'], ['dibbs', 'Each one could start a colony of her own. This is how ant dynasties begin.']],
];
const EVENT_LINES = { rain: ['dibbs', 'Here comes the rain! Low tunnels can flood fast. Walls and gates save lives.'], slavers: ['kiffy', 'Slave-makers! They don\'t want food, they want your babies. Send soldiers!'], army: ['dibbs', 'An army ant swarm. Nature\'s steamroller. Best to keep everyone inside.'], flicker: ['kiffy', 'A woodpecker on the ant hill! It licks up ants with a sticky tongue. Get the soldiers out!'], zombie: ['dibbs', 'Zombie-ant fungus. Creepy, and very real. Quarantine is your friend.'], egg: ['kiffy', 'The first egg! In a few days that little speck will be a worker.'], winter: ['dibbs', 'Winter. The colony rests, ration the food and wait for spring.'] };
let hostQ = [], hostOn = false;
function hostSay(who, line) { hostQ.push([who, line]); if (!hostOn) hostNext(); }
function hostNext() { const el = document.getElementById('hostCard'); const nx = hostQ.shift(); if (!nx) { hostOn = false; if (el) el.classList.add('hidden'); return; } hostOn = true;
  let c = el; if (!c) { c = document.createElement('div'); c.id = 'hostCard'; c.className = 'hidden'; c.onclick = () => { clearTimeout(c._t); hostNext(); }; document.getElementById('hud').appendChild(c); }
  c.innerHTML = `<img src="${penguinImg(nx[0])}" alt=""><div><b style="color:${HOST[nx[0]].scarf}">${HOST[nx[0]].n}</b><p>${nx[1]}</p><small>Tap to continue</small></div>`; c.classList.remove('hidden'); clearTimeout(c._t); c._t = setTimeout(hostNext, 9000); }
const hostsOn = () => S && !S.demo && (S.mode === 'campaign' ? (S.x50 ? S.x50.hosts !== 0 : true) : !!(S.x50 && S.x50.hosts === 1));
(() => { const bc = window.beginChapter; window.beginChapter = function () { const r = bc.apply(this, arguments); try { if (hostsOn()) for (const [w, l] of HOST_LINES[S.chapter] || []) hostSay(w, l); } catch (e) { } return r; };
  const un = window.unlock; window.unlock = function (id) { const had = S && S.facts && S.facts.has(id); const r = un.apply(this, arguments); try { const map = { rain: 'rain', slavers: 'slavers', army: 'army', flicker: 'flicker', zombie: 'zombie', egg: 'egg' }; if (!had && map[id] && hostsOn() && !(S.x50 && (S.x50.hostSaid || {})[id])) { x50().hostSaid ||= {}; x50().hostSaid[id] = 1; hostSay(...EVENT_LINES[map[id]]); } } catch (e) { } return r; }; })();
X50.ticks.push(() => { if (season() === 3 && hostsOn() && !(x50().hostSaid || {}).winter) { x50().hostSaid ||= {}; x50().hostSaid.winter = 1; hostSay(...EVENT_LINES.winter); } });
X50.orders.push({ id: 'hosts', title: 'Nature-show hosts', html: () => `Dibbs and Kiffy pop up to explain big moments, like hosts of a nature show. Always on in the campaign unless you turn them off.<br>${ordBtn('Off', !hostsOn(), 'x50().hosts=0')}${ordBtn('On', hostsOn(), 'x50().hosts=1')}` });

// ---------- 34. a fact of the day ----------
X50.ticks.push(() => { const X = x50(), d = S.day; if (X.factDay === d || tod() < 0.1 || tod() > 0.2 || !colonyReady(2)) return; X.factDay = d;
  const left = FACTS.filter(f => !S.facts.has(f.id)); if (!left.length) return; const f = left[Math.floor(R() * left.length)]; S.facts.add(f.id); addResearch(1); toast('Fact of the day: ' + f.t + '. Tap to read it. (+1 research)', 'fact', f.id); });

// ---------- 24. the family tree: every young queen that flies off becomes a daughter colony ----------
const QNAMES = ['Clover', 'Briar', 'Juniper', 'Hazel', 'Saffron', 'Willow', 'Marigold', 'Tansy', 'Bramble', 'Fennel', 'Poppy', 'Sorrel', 'Ivy', 'Nettle', 'Thistle', 'Rue', 'Yarrow', 'Linden', 'Sage', 'Aster'];
(() => { const uf = window.updateFlyers; window.updateFlyers = function () { const f0 = (S.stats && S.stats.flights) || 0; const r = uf.apply(this, arguments); const f1 = (S.stats && S.stats.flights) || 0;
  if (f1 > f0) { const X = x50(); X.family ||= []; for (let i = f0; i < f1; i++) X.family.push({ n: 'Queen ' + QNAMES[(X.family.length * 7 + (W.seed | 0)) % QNAMES.length], t: S.t, seed: Math.floor(R() * 1e6), dir: R() < 0.5 ? 'east' : 'west' }); } return r; }; })();
function daughterFate(d) { const age = (dayOf(S.t) - dayOf(d.t)) / 24, h = hash(d.seed, 1, 9); if (age < 0.15) return ['Founding her first chamber', 1];
  if (h < 0.35 && age > 0.3) return ['Lost in her first season. Most young queens never make it, even in the wild', 0];
  const ants = Math.round(20 + Math.min(age, 4) * (300 + h * 900)), gd = age > 1.5 ? Math.floor((age - 1) * (1 + h * 3)) : 0; return [`Thriving, about ${ants} ants${gd ? `, with ${gd} daughter colon${gd === 1 ? 'y' : 'ies'} of her own` : ''}`, 2 + gd]; }

// ---------- 37. the queen's diary: a page at the end of every season ----------
const SEASON_NAME = ['spring', 'summer', 'autumn', 'winter'];
X50.ticks.push(() => { const X = x50(), se = season(), yr = Math.floor(S.day / 24) + 1; X.diary ||= []; if (X.diarySe === undefined) { X.diarySe = se; X.diaryBase = { ...S.stats, ants: S.ants.length }; return; }
  if (X.diarySe === se || !colonyReady(1)) return; const b = X.diaryBase || {}, st = S.stats, last = SEASON_NAME[X.diarySe], d = k => (st[k] || 0) - (b[k] || 0);
  const lines = [];
  lines.push(pick(['Another ' + last + ' is behind us.', 'The ' + last + ' has ended.', 'So ends my ' + last + '.']));
  if (d('born') > 0) lines.push(`${d('born')} daughter${d('born') === 1 ? '' : 's'} hatched this ${last}. I know each of them by smell.`);
  if (d('stored') > 0) lines.push(`My foragers carried home ${d('stored')} loads of food${d('stored') > 80 ? '. The larders are bursting' : ''}.`);
  if (d('deaths') > 0) lines.push(`We lost ${d('deaths')}. The workers carried them to the trash heap, as ants always have.`);
  if (d('kills') > 0) lines.push(`Our soldiers won ${d('kills')} fight${d('kills') === 1 ? '' : 's'}.`);
  if (d('dug') > 20) lines.push(`The tunnels grew by ${d('dug')} mouthfuls of soil. Our home is a city now.`);
  if (d('flights') > 0) lines.push(`${d('flights')} of my daughters flew away to start colonies of their own. Fly well, little queens.`);
  lines.push(pick(se === 3 ? ['Winter comes. We will huddle deep and wait.', 'The cold is coming. I can feel it in the soil.'] : se === 0 ? ['Spring at last. Time to lay.', 'The ground is warm again. Let the eggs come.'] : ['There is work to do.', 'The colony hums. I am content.', 'I wonder what tomorrow brings.']));
  X.diary.push({ y: yr - (X.diarySe === 3 ? 1 : 0) || 1, se: last, text: lines.join(' '), ants: S.ants.length }); X.diarySe = se; X.diaryBase = { ...S.stats, ants: S.ants.length };
  if (X.diary.length === 1) toast('The queen wrote her first diary page. Read it in the Journal.', 'good'); });

// ---------- 31. the naturalist's sketchbook ----------
const SKETCH = [['troph', 'Sharing food', 'heart'], ['scents', 'Scent trails', 'wave'], ['tools', 'Leaf sponges', 'leaf'], ['myrmeco', 'Ant gardeners', 'flower'], ['pupawarm', 'Warm pupae', 'sun'], ['shifts', 'Night shift', 'moon'],
  ['sparring', 'Sparring', 'star'], ['traffic', 'Traffic', 'lanes'], ['herding', 'Aphid ranchers', 'drop'], ['moving', 'Moving day', 'arrow'], ['diet', 'Balanced diet', 'seed'], ['guests', 'Nest guests', 'cricket'],
  ['slavers', 'Slave-makers', 'jaws'], ['army', 'Army ants', 'swarm'], ['zombie', 'Zombie fungus', 'stalk'], ['flicker', 'Woodpecker', 'beak'], ['weather', 'Storm sense', 'cloud'], ['groundwater', 'Water table', 'wave2'],
  ['picnic', 'Living near people', 'basket'], ['bughotel', 'Bug hotel', 'house'], ['rain', 'Floods', 'cloud'], ['aphid', 'Aphids', 'drop'], ['nuptial', 'Mating flight', 'wings'], ['queen', 'The queen', 'crown']];
const sketchCache = {};
function sketchImg(sym, on) { const key = sym + on; if (sketchCache[key]) return sketchCache[key]; const c = document.createElement('canvas'); c.width = 120; c.height = 90; const g = c.getContext('2d');
  g.strokeStyle = on ? '#5a3a1e' : 'rgba(90,58,30,.25)'; g.lineWidth = 1.6; g.lineCap = 'round'; const L = (pts) => { g.beginPath(); g.moveTo(pts[0] + (Math.random() - 0.5), pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i] + (Math.random() - 0.5) * 0.8, pts[i + 1] + (Math.random() - 0.5) * 0.8); g.stroke(); };
  const E = (x, y, rx, ry) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.stroke(); };
  E(34, 56, 11, 8); E(52, 54, 6, 5); E(64, 50, 7, 6); for (const [x, s] of [[46, -1], [52, 0], [56, 1]]) { L([x, 56, x - 6 + s * 4, 68, x - 8 + s * 6, 72]); L([x, 52, x - 4 + s * 4, 42]); } L([68, 46, 76, 36, 80, 38]); L([66, 46, 72, 34]); // a little ant
  const sx = 90, sy = 30; g.lineWidth = 2;
  ({ heart: () => { g.beginPath(); g.moveTo(sx, sy + 10); g.bezierCurveTo(sx - 16, sy - 2, sx - 6, sy - 14, sx, sy - 4); g.bezierCurveTo(sx + 6, sy - 14, sx + 16, sy - 2, sx, sy + 10); g.stroke(); }, wave: () => L([sx - 14, sy, sx - 7, sy - 6, sx, sy, sx + 7, sy + 6, sx + 14, sy]), wave2: () => { L([sx - 14, sy - 4, sx - 7, sy - 8, sx, sy - 4, sx + 7, sy, sx + 14, sy - 4]); L([sx - 14, sy + 4, sx - 7, sy, sx, sy + 4, sx + 7, sy + 8, sx + 14, sy + 4]); },
    leaf: () => { g.beginPath(); g.ellipse(sx, sy, 12, 6, -0.5, 0, TAU); g.stroke(); L([sx - 9, sy + 5, sx + 9, sy - 5]); }, flower: () => { for (let i = 0; i < 5; i++) E(sx + Math.cos(i * 1.26) * 7, sy + Math.sin(i * 1.26) * 7, 4, 4); E(sx, sy, 3, 3); }, sun: () => { E(sx, sy, 6, 6); for (let i = 0; i < 8; i++) L([sx + Math.cos(i * 0.785) * 9, sy + Math.sin(i * 0.785) * 9, sx + Math.cos(i * 0.785) * 13, sy + Math.sin(i * 0.785) * 13]); },
    moon: () => { g.beginPath(); g.arc(sx, sy, 10, 0.6, Math.PI * 1.6 + 0.6); g.quadraticCurveTo(sx - 2, sy, sx + 8, sy + 6); g.stroke(); }, star: () => { g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 5 : 12, a = i * 0.628 - 1.57; g.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r); } g.closePath(); g.stroke(); }, lanes: () => { L([sx - 14, sy - 5, sx + 14, sy - 5]); L([sx - 14, sy + 5, sx + 14, sy + 5]); L([sx - 4, sy, sx + 4, sy]); },
    drop: () => { g.beginPath(); g.moveTo(sx, sy - 12); g.quadraticCurveTo(sx + 9, sy + 2, sx, sy + 8); g.quadraticCurveTo(sx - 9, sy + 2, sx, sy - 12); g.stroke(); }, arrow: () => { L([sx - 12, sy, sx + 12, sy]); L([sx + 5, sy - 7, sx + 12, sy, sx + 5, sy + 7]); }, seed: () => { E(sx - 4, sy, 5, 8); E(sx + 6, sy + 2, 4, 6); },
    cricket: () => { E(sx, sy, 10, 5); L([sx - 6, sy + 3, sx - 12, sy - 6, sx - 16, sy + 6]); L([sx + 8, sy - 2, sx + 16, sy - 10]); }, jaws: () => { g.beginPath(); g.arc(sx - 4, sy, 9, -1.2, 1.2); g.stroke(); g.beginPath(); g.arc(sx + 4, sy, 9, Math.PI - 1.2, Math.PI + 1.2); g.stroke(); },
    swarm: () => { for (let i = 0; i < 7; i++) E(sx - 14 + i * 5, sy + Math.sin(i) * 4, 2, 1.5); }, stalk: () => { L([sx, sy + 12, sx + 2, sy - 2, sx - 1, sy - 10]); E(sx - 1, sy - 12, 3, 4); }, beak: () => { E(sx - 4, sy, 8, 8); L([sx + 4, sy - 2, sx + 16, sy + 1, sx + 4, sy + 3]); },
    cloud: () => { E(sx - 6, sy, 7, 5); E(sx + 4, sy - 3, 8, 6); E(sx + 10, sy + 1, 6, 4); for (let i = 0; i < 3; i++) L([sx - 6 + i * 7, sy + 8, sx - 8 + i * 7, sy + 13]); }, basket: () => { g.strokeRect(sx - 10, sy - 4, 20, 13); g.beginPath(); g.arc(sx, sy - 4, 8, Math.PI, 0); g.stroke(); },
    house: () => { g.strokeRect(sx - 9, sy - 4, 18, 14); L([sx - 12, sy - 4, sx, sy - 13, sx + 12, sy - 4]); E(sx - 4, sy + 1, 2, 2); E(sx + 4, sy + 1, 2, 2); E(sx, sy + 6, 2, 2); }, wings: () => { g.beginPath(); g.ellipse(sx - 6, sy, 10, 4, -0.4, 0, TAU); g.stroke(); g.beginPath(); g.ellipse(sx + 6, sy, 10, 4, 0.4, 0, TAU); g.stroke(); },
    crown: () => L([sx - 11, sy + 6, sx - 11, sy - 6, sx - 5, sy, sx, sy - 9, sx + 5, sy, sx + 11, sy - 6, sx + 11, sy + 6, sx - 11, sy + 6]) })[sym]?.();
  return (sketchCache[key] = c.toDataURL()); }

// ---------- 25. the memorial garden: a pebble marker for each fallen hero ----------
X50.draws.push((tx0, tx1) => { const m = (S.memorial || []).filter(e => (e.kills || 0) > 0 || e.best).slice(0, 8); if (!m.length || cam.z < 5) return; const z = cam.z;
  m.forEach((e, i) => { const x = S.home.x - 7 - i * 1.4; if (x < tx0 - 2 || x > tx1 + 2) return; const sx = wsx(x + 0.5), sy = wsy(gtop(Math.floor(x)));
    // a little cairn of shaded pebbles (the same stones as the decor cairn), moss at its foot, and a flower left beside it
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(sx, sy, z * 0.42, z * 0.1, 0, 0, TAU); ctx.fill();
    const sd = 700 + i * 7; if (typeof stone === 'function') { for (const [ox, oy, r, s] of [[-0.14, -0.14, 0.2, 1], [0.16, -0.12, 0.17, 2], [0.0, -0.38, 0.15, 3], [0.02, -0.56, 0.1, 4]]) stone(sx + ox * z, sy + oy * z, r * z, sd + s, 0.62); }
    ctx.fillStyle = 'rgba(110,170,60,.85)'; for (let k = 0; k < 7; k++) { ctx.beginPath(); ctx.arc(sx - z * 0.32 + hash(k, i, 96) * z * 0.64, sy - z * 0.03 - hash(k, 2, 96) * z * 0.08, z * (0.02 + hash(k, 3, 96) * 0.02), 0, TAU); ctx.fill(); }
    const fx = sx + z * 0.4, fy = sy - z * 0.5, col = ['#ff8ab0', '#ffd24a', '#b48aff', '#ffffff'][i % 4];
    ctx.strokeStyle = '#4f8a34'; ctx.lineWidth = Math.max(1, z * 0.035); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(sx + z * 0.34, sy); ctx.quadraticCurveTo(sx + z * 0.44, sy - z * 0.25, fx, fy); ctx.stroke();
    ctx.fillStyle = '#5aa83a'; ctx.beginPath(); ctx.ellipse(sx + z * 0.42, sy - z * 0.2, z * 0.09, z * 0.035, -0.6, 0, TAU); ctx.fill();
    ctx.fillStyle = col; for (let p = 0; p < 5; p++) { const an = p / 5 * TAU + i; ctx.beginPath(); ctx.ellipse(fx + Math.cos(an) * z * 0.07, fy + Math.sin(an) * z * 0.07, z * 0.065, z * 0.04, an, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#e8a820'; ctx.beginPath(); ctx.arc(fx, fy, z * 0.035, 0, TAU); ctx.fill(); }); });
// tapping a marker says who it's for
(() => { const st = window.smallThingAt; window.smallThingAt = function (tx, ty) { const m = (S.memorial || []).filter(e => (e.kills || 0) > 0 || e.best).slice(0, 8);
  for (let i = 0; i < m.length; i++) { const x = S.home.x - 7 - i * 1.4, s = gtop(Math.floor(x)); if (Math.abs(tx - x - 0.5) < 0.6 && ty > s - 1 && ty < s + 0.3) { const e = m[i]; return { custom: 'In memory of ' + e.name, desc: `A ${e.caste}${e.best ? ', best at ' + e.best : ''}. ${e.kills ? 'Beat ' + e.kills + ' enem' + (e.kills === 1 ? 'y' : 'ies') + '. ' : ''}${e.loads ? 'Carried ' + e.loads + ' loads. ' : ''}Died on day ${e.day}${e.why ? ' (' + e.why + ')' : ''}. Your colony's heroes get a marker here in the memorial garden.`, x: Math.floor(tx), y: Math.floor(ty) }; } }
  return st.apply(this, arguments); }; })();

// ---------- the Journal screen ----------
let jTab = 'diary';
function journalScreen(tab) { if (tab) jTab = tab; const X = x50(), tabs = [['diary', "Queen's diary"], ['sketch', 'Sketchbook'], ['family', 'Family tree'], ['memorial', 'Memorial']];
  let body = '';
  if (jTab === 'diary') body = (X.diary || []).length ? X.diary.slice().reverse().map(p => `<div class="jpage"><h4>Year ${p.y}, ${p.se}</h4><p>${p.text}</p><small>${p.ants} ants in the colony</small></div>`).join('') : '<p class="jempty">The queen writes a page at the end of every season. Check back when this one ends.</p>';
  if (jTab === 'sketch') { const got = SKETCH.filter(s => S.facts.has(s[0])).length; body = `<p style="margin:0 0 8px">${got} of ${SKETCH.length} behaviors sketched. Watch your colony to fill the book.</p><div class="sketchgrid">${SKETCH.map(([id, n, sym]) => { const on = S.facts.has(id); return `<button class="sk ${on ? '' : 'off'}" ${on ? `onclick="closeModal();openPedia('${id}')"` : 'disabled'}><img src="${sketchImg(sym, on)}" alt=""><span>${on ? n : '???'}</span></button>`; }).join('')}</div>`; }
  if (jTab === 'family') { const q = queen(), fam = X.family || []; body = `<div class="ftree"><div class="fq"><b>${esc((q && q.name) || S.cfg.queenName || 'The queen')}</b><small>Founder · ${(S.day / 24).toFixed(1)} years</small></div>${fam.length ? `<div class="fkids">${fam.map(d => { const [txt, n] = daughterFate(d); return `<div class="fk ${n === 0 ? 'lost' : ''}"><b>${esc(d.n)}</b><small>Flew ${d.dir}, year ${Math.floor(dayOf(d.t) / 24) + 1}</small><p>${txt}</p>${n > 2 ? `<i>${'●'.repeat(Math.min(6, n - 2))}</i>` : ''}</div>`; }).join('')}</div>` : '<p class="jempty">No daughter colonies yet. Raise winged young queens (a royal court helps) and let them fly in spring or summer.</p>'}</div>`; }
  if (jTab === 'memorial') { const m = S.memorial || []; body = m.length ? `<p style="margin:0 0 8px">Heroes get a pebble marker in the memorial garden, just west of your ant hill.</p>` + m.map(e => `<div class="jrow"><div class="jn"><b>${esc(e.name)}</b><small>${e.best || e.caste} · lived ${e.age} days${e.kills ? ' · ' + e.kills + ' kills' : ''}${e.loads ? ' · ' + e.loads + ' loads' : ''}</small></div><div>${esc(e.why || '')}</div></div>`).join('') : '<p class="jempty">No one has fallen yet.</p>'; }
  modal(`<div class="card journal jcard" style="max-width:660px"><button class="close" onclick="closeModal()" aria-label="Close">×</button><div class="sub">Colony</div><h2>Journal</h2><div class="jtabs">${tabs.map(([k, n]) => `<button class="${k === jTab ? 'on' : ''}" onclick="journalScreen('${k}')">${n}</button>`).join('')}</div>${body}</div>`, { dismiss: true }); }
(() => { const side = document.getElementById('side'), ref = document.getElementById('bOrd'); if (side && !document.getElementById('bJour')) { const b = document.createElement('button'); b.className = 'sbtn hidden'; b.id = 'bJour'; b.setAttribute('aria-label', 'Journal');
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/></svg>Journal'; b.onclick = () => journalScreen(); if (ref && ref.nextSibling) side.insertBefore(b, ref.nextSibling); else side.appendChild(b); }
  if (typeof DOCK_PRI !== 'undefined') DOCK_PRI.bJour = 56;
  setInterval(() => { try { const b = document.getElementById('bJour'); if (!b || !S || S.demo) return; const on = workers().length >= 2; if (b.classList.contains('hidden') === on) { b.classList.toggle('hidden', !on); if (typeof layoutDock === 'function') layoutDock(); } } catch (e) { } }, 1000); })();

// ---------- 38. the challenge editor: build a scenario, play it, share it as a code ----------
const CE_DEF = { t: 'My challenge', sp: 'garden', w: 12, goal: 'food', n: 60, days: 4, spiders: 2, rain: 0 };
function ceRead() { const g = id => document.getElementById(id); return { t: (g('ceT').value || 'My challenge').slice(0, 40), sp: g('ceSp').value, w: +g('ceW').value, goal: g('ceG').value, n: +g('ceN').value, days: +g('ceD').value, spiders: +g('ceS').value, rain: +g('ceR').value }; }
const ceCode = c => 'UF1-' + btoa(unescape(encodeURIComponent(JSON.stringify(c)))).replace(/=+$/, '');
function ceParse(code) { try { const s = code.trim().replace(/^UF1-/, ''); const c = JSON.parse(decodeURIComponent(escape(atob(s)))); return { ...CE_DEF, ...c, w: clamp(+c.w || 12, 2, 40), n: clamp(+c.n || 60, 5, 500), days: clamp(+c.days || 4, 1, 12), spiders: clamp(+c.spiders || 0, 0, 8), rain: c.rain ? 1 : 0, sp: ['garden', 'fire', 'harvester', 'leafcutter'].includes(c.sp) ? c.sp : 'garden', goal: ['food', 'ants', 'survive'].includes(c.goal) ? c.goal : 'food', t: String(c.t || 'Shared challenge').slice(0, 40) }; } catch (e) { return null; } }
function cePlay(c) { const goalTxt = c.goal === 'food' ? 'Bring home ' + c.n + ' food' : c.goal === 'ants' ? 'Grow to ' + c.n + ' ants' : 'Survive ' + c.days + ' days with the queen and 6 workers';
  const i = CHALLENGES.findIndex(x => x.id === 'custom'); if (i >= 0) CHALLENGES.splice(i, 1);
  CHALLENGES.push({ id: 'custom', title: c.t, desc: 'A custom challenge. ' + goalTxt + ' in ' + c.days + ' days.' + (c.spiders ? ' ' + c.spiders + ' spiders prowl nearby.' : '') + (c.rain ? ' Heavy rain is coming.' : ''), goal: goalTxt, limit: c.days, stars: [c.days * 0.5, c.days * 0.8], custom: true,
    cfg: { start: 'colony', workers: c.w, species: c.sp }, setup() { for (let k = 0; k < c.spiders; k++) { const dx = (k % 2 ? 1 : -1) * (16 + k * 7); mkCreature('spider', S.home.x + dx, surf(S.home.x + dx) - 1, { found: true }); } if (c.rain) { startRain(BIO * 1.5, false); S.rain.heavy = 3; } },
    win: () => c.goal === 'food' ? S.stats.stored >= c.n : c.goal === 'ants' ? S.ants.length >= c.n : dayOf(S.t) >= c.days - 0.05 && workers().length >= 6, lose: () => !queen() || (c.goal === 'survive' && workers().length < 6), loseMsg: 'Your colony didn\'t make it.' });
  playChallenge('custom'); }
function ceScreen(pre) { const c = pre || CE_DEF, sel = (id, opts, v) => `<select id="${id}">${opts.map(([k, n]) => `<option value="${k}" ${String(k) === String(v) ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
  modal(`<div class="card cecard" style="max-width:560px"><button class="close" onclick="challengeScreen()" aria-label="Back">×</button><div class="sub">Challenges</div><h2>Make a challenge</h2>
    <div class="ceform"><label>Name<input id="ceT" maxlength="40" value="${esc(c.t)}"></label>
    <label>Species${sel('ceSp', [['garden', 'Black garden ant'], ['fire', 'Fire ant'], ['harvester', 'Harvester ant'], ['leafcutter', 'Leafcutter ant']], c.sp)}</label>
    <label>Starting workers<input id="ceW" type="number" min="2" max="40" value="${c.w}"></label>
    <label>Goal${sel('ceG', [['food', 'Bring home food'], ['ants', 'Grow the colony'], ['survive', 'Survive']], c.goal)}</label>
    <label>Goal amount<input id="ceN" type="number" min="5" max="500" value="${c.n}"></label>
    <label>Days allowed<input id="ceD" type="number" min="1" max="12" value="${c.days}"></label>
    <label>Spiders<input id="ceS" type="number" min="0" max="8" value="${c.spiders}"></label>
    <label>Weather${sel('ceR', [[0, 'Calm'], [1, 'Heavy rain']], c.rain)}</label></div>
    <div class="row2"><button class="btn sun" onclick="cePlay(ceRead())">Play it</button><button class="btn ghost" onclick="const k=ceCode(ceRead());navigator.clipboard&&navigator.clipboard.writeText(k).catch(()=>{});document.getElementById('ceOut').value=k;document.getElementById('ceOut').select()">Get share code</button></div>
    <label style="display:block;margin-top:10px;font-weight:700">Share code<input id="ceOut" readonly placeholder="Tap Get share code" style="width:100%"></label>
    <label style="display:block;margin-top:10px;font-weight:700">Play a friend's code<span style="display:flex;gap:6px"><input id="ceIn" placeholder="UF1-..." style="flex:1"><button class="btn ghost mini" onclick="const c=ceParse(document.getElementById('ceIn').value);if(c)ceScreen(c);else toastless('That code didn\\'t work. Check it was copied whole.')">Load</button></span></label></div>`, { pause: false }); }
(() => { const cs = window.challengeScreen; window.challengeScreen = function () { const r = cs.apply(this, arguments); const card = document.querySelector('#modal .card'); if (card) card.querySelectorAll('button.chal').forEach(b => { if ((b.getAttribute('onclick') || '').includes("'custom'")) b.remove(); }); if (card && !card.querySelector('.cebtn')) { const b = document.createElement('button'); b.className = 'chal cebtn'; b.innerHTML = '<div><b>+ Make your own challenge</b><br>Pick the species, goal, time, spiders and weather. Share it with friends as a code.</div><span class="st">✎</span>'; b.onclick = () => ceScreen(); card.appendChild(b); } return r; }; })();
