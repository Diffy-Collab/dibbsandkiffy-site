// ideas.js — 20 additions: minimap, photo mode, sound, storms, rainbows, mist, shooting stars, dew, ant moods,
// a day dial, seasonal goals, a year in review, pause-when-away, tooltips, larger text, 8x speed, daily tasks,
// bees, summer fluff and follow-cam. Each hooks in lightly and is guarded so one failing can't stop the game.
'use strict';
const IDEAS = { set: {} };
try { IDEAS.set = JSON.parse(localStorage.getItem('uf_ideas') || '{}'); } catch (e) {}
const ideaOn = (k, d = true) => IDEAS.set[k] === undefined ? d : !!IDEAS.set[k];
function ideaSet(k, v) { IDEAS.set[k] = !!v; try { localStorage.setItem('uf_ideas', JSON.stringify(IDEAS.set)); } catch (e) {} applyIdeaSettings(); }
function applyIdeaSettings() {
  document.documentElement.classList.toggle('bigtext', ideaOn('bigtext', false));
  const mm = $('minimap'); if (mm) mm.classList.toggle('hidden', !ideaOn('minimap', window.innerWidth > 640) || !S || S.demo);
  if (SFX.master) { SFX.master.gain.value = ideaOn('sfx') ? 0.5 : 0; if (!ideaOn('sfx')) SFX.ctx.suspend().catch(() => {}); else if (!document.hidden) SFX.ctx.resume().catch(() => {}); }
}

// ---------- 3. sound: synthesised effects and an ambient soundscape (no files needed) ----------
const SFX = { ctx: null, master: null, rainG: null, windG: null };
function sfxInit() {
  if (SFX.ctx || !ideaOn('sfx')) return; try { SFX.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  const c = SFX.ctx; SFX.master = c.createGain(); SFX.master.gain.value = ideaOn('sfx') ? 0.5 : 0; SFX.master.connect(c.destination);
  const noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const loop = (freq, q, type) => { const s = c.createBufferSource(); s.buffer = noise; s.loop = true; const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(f); f.connect(g); g.connect(SFX.master); s.start(); return g; };
  SFX.rainG = loop(1800, 0.4, 'bandpass'); SFX.windG = loop(400, 0.7, 'lowpass');
}
addEventListener('pointerdown', () => { sfxInit(); if (SFX.ctx && ideaOn('sfx') && SFX.ctx.state !== 'running') SFX.ctx.resume().catch(() => {}); }, true);
function tone(freq, dur, type = 'sine', vol = 0.15, slide = 0, delay = 0) {
  const c = SFX.ctx; if (!c || !ideaOn('sfx') || document.hidden) return;
  const t0 = c.currentTime + delay, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t0); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); o.connect(g); g.connect(SFX.master); o.start(t0); o.stop(t0 + dur + 0.02);
}
function noiseBurst(dur, freq, vol, delay = 0) {
  const c = SFX.ctx; if (!c || !ideaOn('sfx')) return; const t0 = c.currentTime + delay, len = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2); const s = c.createBufferSource(); s.buffer = b; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq; const g = c.createGain(); g.gain.value = vol; s.connect(f); f.connect(g); g.connect(SFX.master); s.start(t0);
}
const sfx = {
  good: () => { tone(660, 0.18, 'triangle', 0.09); tone(990, 0.22, 'triangle', 0.07, 0, 0.09); },
  bad: () => { tone(300, 0.25, 'sawtooth', 0.05, 0.7); },
  fact: () => { tone(880, 0.12, 'sine', 0.06); },
  wish: () => { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.3, 'sine', 0.06, 0, i * 0.08)); },
  thunder: d => { noiseBurst(2.2, 160, 0.5, d); noiseBurst(1.4, 90, 0.35, d + 0.3); },
  bird: () => { const b = 2200 + Math.random() * 1600; tone(b, 0.07, 'sine', 0.035, 1.25); tone(b * 1.1, 0.06, 'sine', 0.03, 0.9, 0.09); if (Math.random() < 0.5) tone(b * 0.95, 0.08, 'sine', 0.03, 1.3, 0.2); },
  cricket: () => { for (let i = 0; i < 3; i++) tone(4300 + Math.random() * 300, 0.035, 'square', 0.012, 1, i * 0.06); },
};

// ---------- per game-second: ambience, bees, sky events, goals ----------
function ideasTick() {
  if (!S || S.demo) return;
  const day = nightK() < 0.4, onTop = typeof skyVisible === 'function' && skyVisible();
  if (SFX.ctx) {
    const rv = S.rain && !S.rain.snow && onTop ? 0.13 : S.rain && !S.rain.snow ? 0.04 : 0;
    SFX.rainG.gain.setTargetAtTime(ideaOn('sfx') ? rv : 0, SFX.ctx.currentTime, 0.6);
    SFX.windG.gain.setTargetAtTime(ideaOn('sfx') && S.wind && onTop ? 0.18 : 0, SFX.ctx.currentTime, 0.8);
    if (onTop && !S.rain) { if (day && season() < 3 && Math.random() < 0.35) sfx.bird(); else if (!day && season() < 3 && Math.random() < 0.5) sfx.cricket(); }
  }
  beesTick();
  bushLeafCheck();
  foodGravity();
  if (S.rain && S.rain.storm && Math.random() < 0.12) { S.flash = { t: S.t, x: Math.random() }; sfx.thunder(0.4 + Math.random() * 1.2); }
  if (!day) { const n = Math.floor(dayOf(S.t)); if (S.starD !== n) { S.starD = n; S.starAt = Math.random() < 0.4 ? S.t + (0.02 + Math.random() * 0.2) * DAY : Infinity; } // at most one a night, on about 2 nights in 5
    if (S.t >= S.starAt && !S.star) { S.starAt = Infinity; const sh = skyShare(); if (!S.rain && sh > 0.3) { const l = Math.random() < 0.5, s = Math.random(); S.star = { t0: performance.now(), x: l ? 0.45 + Math.random() * 0.45 : 0.1 + Math.random() * 0.45, y: (0.03 + Math.random() * 0.2) * sh, a: l ? Math.PI - (0.12 + s * s * 1.1) : 0.12 + s * s * 1.1, len: 60 + Math.random() * 90, far: 200 + Math.random() * 240, ms: 700 + Math.random() * 700, w: 1.4 + Math.random() * 1.5 }; } } }
  goalsTick();
  fetchTick();
}
// ---------- 17 + 11. daily task and seasonal goals ----------
const DAILY = [['Dig 15 mouthfuls', b => S.stats.dug - b.dug >= 15], ['Bring home 20 food', b => S.stats.stored - b.stored >= 20], ['Raise 2 ants', b => S.stats.born - b.born >= 2],
  ['Find a new food source', b => S.stats.found - b.found >= 1], ['Defeat a creature', b => S.stats.kills - b.kills >= 1], ['Collect 5 honeydew', b => (S.stats.honey || 0) - (b.honey || 0) >= 5]];
const curCount = () => Object.keys(S.curios || {}).length;
const SEASON_GOALS = [
  [['Raise 6 ants', b => S.stats.born - b.born >= 6], ['Find 3 kinds of flower', () => new Set(S.ents.filter(e => e.kind === 'flower' && e.found && e.ft !== undefined).map(e => e.ft)).size >= 3], ['Watch a butterfly come out', b => (S.stats.bfly || 0) - (b.bfly || 0) >= 1], ['Dig 40 mouthfuls', b => S.stats.dug - b.dug >= 40]],
  [['Bring home 80 food', b => S.stats.stored - b.stored >= 80], ['Collect 20 honeydew', b => (S.stats.honey || 0) - (b.honey || 0) >= 20], ['Defeat 2 creatures', b => S.stats.kills - b.kills >= 2], ['Weather a storm', b => (S.stats.rainSurvived || 0) - (b.rainSurvived || 0) >= 1]],
  [['Bring home 60 food', b => S.stats.stored - b.stored >= 60], ['Find a curiosity', b => curCount() - (b.cur || 0) >= 1], ['Have 20 workers', () => workers().length >= 20], ['Keep 30 food in store', () => (S.tot.food || 0) >= 30]],
  [['Keep 25 food in store', () => (S.tot.food || 0) >= 25], ['Keep the nest clean', () => S.colony.health >= 80], ['Keep the queen well', () => { const q = queen(); return q && q.hp > q.maxHp * 0.8; }], ['No ant starves all winter', b => S.day % 24 === 23 && (S.stats.starve || 0) === (b.starve || 0)]],
];
const snap = () => ({ dug: S.stats.dug, stored: S.stats.stored, born: S.stats.born, found: S.stats.found, kills: S.stats.kills, honey: S.stats.honey || 0, bfly: S.stats.bfly || 0, rainSurvived: S.stats.rainSurvived || 0, starve: S.stats.starve || 0, cur: curCount(), deaths: S.stats.deaths });
function goalsTick() {
  if (S.mode !== 'sandbox' || S.site === 'pick') return;
  if (S.dayTask === undefined || S.dayTaskDay !== S.day) { S.dayTaskDay = S.day; S.dayTask = Math.floor(hash(S.day, 3, W.seed) * DAILY.length); S.dayBase = snap(); S.dayDone = false; }
  if (!S.dayDone && DAILY[S.dayTask][1](S.dayBase)) { S.dayDone = true; addResearch(4); toast('Daily task done: ' + DAILY[S.dayTask][0] + ' (+4 research)', 'good'); }
  const se = season(), sk = Math.floor(S.day / 6);
  if (S.seasonKey !== sk) { S.seasonKey = sk; S.seasonBase = snap(); S.seasonDone = [false, false, false, false]; if (S.day > 0) toast(['Spring', 'Summer', 'Autumn', 'Winter'][se] + ' goals are up: see the panel at the top left.', 'fact'); }
  SEASON_GOALS[se].forEach(([t, f], i) => { if (!S.seasonDone[i] && f(S.seasonBase)) { S.seasonDone[i] = true; addResearch(6); toast('Season goal: ' + t + ' (+6 research)', 'good');
    if (S.seasonDone.every(Boolean)) { addResearch(20); S.stats.seasonsDone = (S.stats.seasonsDone || 0) + 1; toast('All ' + ['spring', 'summer', 'autumn', 'winter'][se] + ' goals done! +20 research', 'good'); } } });
}
function ideaGoalItems() {
  if (S.mode !== 'sandbox' || S.dayTask === undefined) return [];
  const se = season(), out = [{ t: 'Today: ' + DAILY[S.dayTask][0], done: !!S.dayDone }];
  SEASON_GOALS[se].forEach(([t], i) => out.push({ t: ['Spring', 'Summer', 'Autumn', 'Winter'][se] + ': ' + t, done: !!(S.seasonDone && S.seasonDone[i]) }));
  return out;
}
// ---------- 12. year in review ----------
function ideasDaily() {
  if (!S || S.demo || S.mode === 'challenge') return;
  S.maxW = Math.max(S.maxW || 0, workers().length);
  if (S.day > 0 && S.day % 24 === 0 && S.lastReview !== S.day) { S.lastReview = S.day; setTimeout(yearReview, 300); }
  if (!S.yearBase) S.yearBase = snap();
}
function yearReview() {
  const b = S.yearBase || snap(), y = Math.floor(S.day / 24), n = snap();
  const best = [...S.ants].filter(a => a.caste !== 'queen').sort((a, c) => ((c.loads || 0) + (c.kills || 0) * 5) - ((a.loads || 0) + (a.kills || 0) * 5))[0];
  const score = (n.born - b.born) + (n.stored - b.stored) / 4 + (n.kills - b.kills) * 2 + (n.cur - b.cur) * 3, stars = score > 160 ? 3 : score > 60 ? 2 : 1;
  const d = { born: n.born - b.born, lost: n.deaths - b.deaths, food: n.stored - b.stored, dug: n.dug - b.dug, kills: n.kills - b.kills, cur: n.cur - b.cur };
  const stamp = (ic, v, l) => `<div class="stamp"><img src="${gIcon(ic)}" alt=""><b>${typeof v === 'number' ? v.toLocaleString('en-US') : esc(v)}</b><i>${l}</i></div>`;
  const story = yearStory(d, best, stars);
  modal(`<div class="card journal"><button class="close" onclick="closeModal()" aria-label="Close">×</button>
    <div class="j-ribbon"><span>Year ${y} in review</span></div>
    <h2>${esc(S.cfg.name || 'Your colony')}</h2>
    <div class="j-stars">${[0, 1, 2].map(i => `<img src="${gIcon(i < stars ? 'star' : 'star0')}" alt="${i < stars ? '★' : '☆'}" style="animation-delay:${0.15 + i * 0.22}s">`).join('')}</div>
    <div class="j-stamps">${stamp('egg', d.born, 'ants raised')}${stamp('lost', d.lost, 'ants lost')}${stamp('food', d.food, 'food brought home')}${stamp('dig', d.dug, 'mouthfuls dug')}${stamp('fight', d.kills, 'creatures beaten')}${stamp('curio', d.cur, 'treasures found')}${stamp('crowd', S.maxW || workers().length, 'most workers at once')}${stamp('flag', TIERS[tierOf()].n, 'colony tier')}</div>
    ${best ? `<div class="j-hero"><div class="j-medal"><img src="${hudIcon(best.caste === 'soldier' ? 'Soldiers' : 'Workers')}" alt=""></div><div><div class="j-hl">Ant of the year</div><div class="j-name">${esc(antName(best))}</div><div class="j-feat">${(best.loads || 0).toLocaleString('en-US')} loads carried${best.kills ? ' · ' + best.kills + ' creatures beaten' : ''}${best.dug ? ' · ' + best.dug + ' mouthfuls dug' : ''}</div></div></div>` : ''}
    <div class="j-story">${story.map(s => `<p>${esc(s)}</p>`).join('')}</div>
    <div class="row2"><button class="btn plank" onclick="closeModal()">On to Year ${y + 1} <span class="arr">➜</span></button></div></div>`);
  S.yearBase = snap(); S.maxW = workers().length; sfx.good();
}
// ---------- 18. bees ----------
CDEF.bee = { name: 'Honeybee', hp: 8, atk: 0, spd: 3, zone: 'air', fly: true, hostile: false, meat: 1, fact: 'bee', desc: 'Visits flowers for nectar and pollen. Bees and ants are cousins: both come from wasp-like ancestors.' };
CSIZE.bee = [1.4, 0];
function beesTick() {
  const day = nightK() < 0.3, warm = season() === 0 || season() === 1, bees = S.ents.filter(e => e.kind === 'bee' && !e.dead);
  if (!day || !warm) { for (const b of bees) if (Math.random() < 0.2) { b.dead = true; b.gone = true; } return; }
  if (bees.length < 4 && Math.random() < 0.08) { const fl = S.ents.filter(e => e.kind === 'flower' && !e.dead && Math.abs(e.x - cam.x) < 70); if (fl.length) { const f = fl[Math.floor(Math.random() * fl.length)]; mkCreature('bee', f.x + (Math.random() < 0.5 ? -20 : 20), f.y - 6, { found: true }); } }
}
AI.bee = c => {
  if (c.sip > S.t) return;
  let best = null, bd = 60; for (const e of S.ents) if (e.kind === 'flower' && !e.dead && e !== c.last) { const d = dist(c.px, c.py, e.x, e.y); if (d < bd) { bd = d; best = e; } }
  if (best && bd < 1.5) { c.sip = S.t + 1 + Math.random() * 2; c.last = best; unlock('bee', 0.3); return; }
  const tg = best ? { x: best.x, y: best.y - 1 } : { x: c.x + (Math.random() < 0.5 ? -8 : 8), y: c.y };
  let dx = Math.sign(tg.x - c.x), dy = Math.sign(tg.y - c.y); if (Math.random() < 0.3) dy = Math.random() < 0.5 ? -1 : 1; if (dx) c.dir = dx;
  const nx = c.x + dx, ny = c.y + dy; if (solid(nx, ny) || getT(nx, ny) === T.WATER) { c.path = [K(c.x, c.y - 1)]; c.pi = 0; return; }
  c.path = [K(nx, ny)]; c.pi = 0;
};
function artBee(c, z) {
  const fl = Math.sin(S.t * 60 + c.id) * 0.5 + 0.5;
  ctx.translate(0, Math.sin(S.t * 7 + c.id) * z * 0.08);
  ctx.fillStyle = `rgba(230,240,255,${(0.35 + fl * 0.3).toFixed(2)})`; ctx.beginPath(); ctx.ellipse(-z * 0.02, -z * 0.2, z * 0.16, z * (0.06 + fl * 0.06), -0.5, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(z * 0.06, -z * 0.18, z * 0.12, z * (0.05 + fl * 0.04), -0.3, 0, TAU); ctx.fill();
  gEll(-z * 0.08, 0, z * 0.17, z * 0.12, 0, '#f2b628', '#8a5a08');
  ctx.fillStyle = '#2a1a08'; for (const sx of [-0.14, -0.05]) { ctx.beginPath(); ctx.ellipse(sx * z, 0, z * 0.03, z * 0.11, 0, 0, TAU); ctx.fill(); }
  gEll(z * 0.1, -z * 0.01, z * 0.08, z * 0.08, 0, '#5a3a18', '#24140a'); gEll(z * 0.19, 0, z * 0.055, z * 0.055, 0, '#2a1a0c', '#0c0604');
  ctx.fillStyle = 'rgba(255,240,200,.35)'; ctx.beginPath(); ctx.arc(z * 0.1, -z * 0.04, z * 0.05, 0, TAU); ctx.fill();
}

// ---------- 4-8, 19. sky and air: lightning, rainbow, mist, shooting stars, dew, summer fluff ----------
function drawRainbow() {
  if (!S.lastRainEnd || S.rain) return; const age = (S.t - S.lastRainEnd) / DAY; if (age > 0.18 || nightK() > 0.3) return;
  const a = Math.min(1, age / 0.03, (0.18 - age) / 0.06) * 0.32 * (1 - nightK());
  const cx = CW * 0.62, cy = CHh * 0.95, r = Math.min(CW, CHh) * 0.75;
  ctx.save(); ctx.globalAlpha = a; ctx.lineWidth = r * 0.025;
  ['#ff4b4b', '#ff9a3c', '#ffe14a', '#5fd36a', '#4ab0ff', '#6a6aff', '#b25cff'].forEach((c, i) => { ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(cx, cy, r - i * r * 0.025, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke(); });
  ctx.restore();
}
function drawMist() {
  const t = tod(); if (t > 0.18 || S.rain) return; const a = (t < 0.04 ? t / 0.04 : 1) * (1 - sstep(0.1, 0.18, t)) * 0.5;
  if (a <= 0.01) return; const base = wsy(surf(Math.round(cam.x))), g = ctx.createLinearGradient(0, base - 90, 0, base + 20);
  g.addColorStop(0, 'rgba(235,240,248,0)'); g.addColorStop(0.6, `rgba(235,240,248,${a.toFixed(2)})`); g.addColorStop(1, 'rgba(235,240,248,0)');
  ctx.fillStyle = g; ctx.fillRect(0, base - 90, CW, 110);
}
// clip drawing to the open sky above the ground, so sky effects never show over the nest
function clipToSky() {
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(CW, 0);
  for (let sx = CW; sx >= -8; sx -= 8) { const wx = cam.x + (sx - CW / 2) / cam.z; ctx.lineTo(sx, Math.min(CHh, wsy(gtop(Math.floor(wx))) - 2)); }
  ctx.closePath(); ctx.clip();
}
// how much of the screen is sky: the average height of the ground line, as a share of the screen
function skyShare() { let s = 0, n = 0; for (let sx = 0; sx <= CW; sx += CW / 12) { const wx = cam.x + (sx - CW / 2) / cam.z; s += clamp(wsy(surf(Math.floor(wx))) / CHh, 0, 1); n++; } return s / n; }
function drawAmbientFx() {
  if (!S || S.demo) return;
  // follow-cam
  if (S.follow) { const f = S.follow; if (f.dead || !S.ents.concat(S.ants).includes(f)) S.follow = null; else { cam.x += (f.px + 0.5 - cam.x) * 0.12; cam.y += (f.py + 0.5 - cam.y) * 0.12; } }
  const sky = typeof skyVisible !== 'function' || skyVisible();
  // lightning flash and bolt
  if (S.flash && S.t - S.flash.t < 0.5 && sky) { ctx.save(); clipToSky(); const k = 1 - (S.t - S.flash.t) / 0.5; ctx.fillStyle = `rgba(235,240,255,${(0.35 * k * k).toFixed(2)})`; ctx.fillRect(0, 0, CW, CHh);
    if (k > 0.6) { ctx.strokeStyle = `rgba(255,255,255,${k.toFixed(2)})`; ctx.lineWidth = 2.5; ctx.beginPath(); let x = CW * S.flash.x, y = 0; ctx.moveTo(x, y); for (let i = 0; i < 9; i++) { x += (hash(i, Math.floor(S.flash.t * 10), 5) - 0.5) * 60; y += CHh * 0.06; ctx.lineTo(x, y); } ctx.stroke(); } ctx.restore(); }
  if (!sky) return;
  ctx.save(); clipToSky();
  // shooting star
  if (S.star) { const s = S.star, k = (performance.now() - s.t0) / (s.ms || 900), D = s.far || 300, Q = s.len || 90; if (!(k > -0.2 && k <= 1.4)) S.star = null; else { const x0 = s.x * CW, y0 = s.y * CHh, x = x0 + Math.cos(s.a) * k * D, y = y0 + Math.sin(s.a) * k * D, al = Math.min(1, (1.4 - k) * 2) * clamp((wsy(surf(Math.round(cam.x))) * 0.4 - y) / 45, 0, 1); // it burns out before it reaches the hills
    const g = ctx.createLinearGradient(x - Math.cos(s.a) * Q, y - Math.sin(s.a) * Q, x, y); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, `rgba(255,250,220,${al.toFixed(2)})`);
    ctx.strokeStyle = g; ctx.lineWidth = s.w || 2.2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - Math.cos(s.a) * Q, y - Math.sin(s.a) * Q); ctx.lineTo(x, y); ctx.stroke(); s.hx = x; s.hy = y; } }
  // dew sparkles on grass in the early morning
  const t = tod();
  if (t > 0.03 && t < 0.2 && !S.rain && season() < 3 && cam.z >= 8) { const x0 = Math.floor(cam.x - CW / 2 / cam.z), x1 = Math.ceil(cam.x + CW / 2 / cam.z), a = (1 - sstep(0.12, 0.2, t));
    for (let x = x0; x <= x1; x++) { if (hash(x, 4, 707) > 0.35) continue; const tw = Math.sin(S.t * 3 + x * 1.7) * 0.5 + 0.5; if (tw < 0.55) continue; const sx = wsx(x + hash(x, 5, 707)), sy = wsy(surf(x)) - cam.z * (0.3 + hash(x, 6, 707) * 0.6);
      ctx.fillStyle = `rgba(255,255,255,${(a * (tw - 0.5) * 1.6).toFixed(2)})`; ctx.beginPath(); ctx.arc(sx, sy, Math.max(1, cam.z * 0.06), 0, TAU); ctx.fill(); } }
  // drifting dandelion fluff on summer days
  if (season() === 1 && nightK() < 0.3 && !S.rain) for (let i = 0; i < 14; i++) { const sp = 18 + hash(i, 2, 708) * 26, x = wrapX(hash(i, 1, 708) * (CW + 80) + S.t * sp), y = wrapY(hash(i, 3, 708) * (CHh + 80)) + Math.sin(S.t * 0.8 + i) * 18;
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1; for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + S.t * 0.4; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * 4, y + Math.sin(a) * 4); ctx.stroke(); } }
  ctx.restore();
}
// tap a shooting star to make a wish
addEventListener('pointerdown', e => { if (!S || !S.star || S.star.hx === undefined) return; const r = cv.getBoundingClientRect(); if (Math.hypot(e.clientX - r.left - S.star.hx, e.clientY - r.top - S.star.hy) < 45) { S.star = null; addResearch(5); sfx.wish(); toast('You wished on a shooting star! +5 research', 'good'); S.stats.wishes = (S.stats.wishes || 0) + 1; } }, true);

// ---------- 9. ant moods ----------
function drawAntMoods(tx0, tx1, ty0, ty1) {
  if (cam.z < 14) return; let n = 0;
  for (const a of S.ants) { if (n > 14 || a.hidden || a.zomb || a.px < tx0 || a.px > tx1 || a.py < ty0 || a.py > ty1) continue;
    const icon = a.goal && /Fight|Attack|Defend|Chas/.test(a.goal) ? '!' : a.hunger < 22 ? 'food' : (nightK() > 0.8 || winter()) && !a.path ? 'z' : null; if (!icon) continue; n++;
    const x = wsx(a.px + 0.5), y = wsy(a.py) - cam.z * 0.55, b = Math.sin(S.t * 3 + a.id) * 2;
    ctx.fillStyle = 'rgba(20,14,10,.6)'; ctx.beginPath(); ctx.arc(x, y + b, cam.z * 0.2, 0, TAU); ctx.fill();
    ctx.fillStyle = icon === '!' ? '#ff6b5b' : icon === 'z' ? '#bcd0ff' : '#ffc53d'; ctx.font = '800 ' + Math.round(cam.z * 0.26) + 'px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(icon === 'food' ? '•' : icon, x, y + b + 0.5); if (icon === 'food') { ctx.beginPath(); ctx.arc(x, y + b, cam.z * 0.08, 0, TAU); ctx.fill(); } }
}
// ---------- 1. minimap ----------
function drawMinimap() {
  const m = $('minimap'); if (!m || m.classList.contains('hidden') || !S || S.demo) return;
  const g = m.getContext('2d'), W2 = m.width, H2 = m.height, span = 260, x0 = Math.round(cam.x - span / 2), sy0 = surf(Math.round(cam.x)) - 18, scY = 1.3;
  g.clearRect(0, 0, W2, H2);
  for (let i = 0; i < W2; i++) { const x = x0 + Math.floor(i * span / W2), s = surf(x), py = (s - sy0) * scY;
    g.fillStyle = biome(x) === 'pond' && s >= WL - 1 ? '#3d78a8' : '#3b2a1c'; g.fillRect(i, Math.max(0, py), 1, H2);
    g.fillStyle = '#6aa84f'; g.fillRect(i, Math.max(0, py) - 1, 1, 2); }
  for (const [k, r] of S.rooms) { const x = KX(k), y = KY(k); if (x < x0 || x > x0 + span) continue; g.fillStyle = (ROOMS[r] && ROOMS[r].col) || '#e0c080'; g.fillRect((x - x0) * W2 / span, (y - sy0) * scY, 1.5, 1.5); }
  g.fillStyle = 'rgba(255,215,120,.9)'; for (const a of S.ants) { if (a.x < x0 || a.x > x0 + span || a.caste === 'queen') continue; g.fillRect((a.x - x0) * W2 / span, (a.y - sy0) * scY, 1, 1); }
  const q = queen(); if (q) { g.fillStyle = '#ff8ad8'; g.beginPath(); g.arc((q.x - x0) * W2 / span, (q.y - sy0) * scY, 2.5, 0, TAU); g.fill(); }
  const vw = CW / cam.z * W2 / span, vh = CHh / cam.z * scY; g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1; g.strokeRect(W2 / 2 - vw / 2, (cam.y - sy0) * scY - vh / 2, vw, vh);
  m.dataset.x0 = x0; m.dataset.sy0 = sy0;
}
function minimapTap(e) { const m = $('minimap'), r = m.getBoundingClientRect(), span = 260; const pd = 6, w = r.width - 2 * pd, h = r.height - 2 * pd; cam.x = +m.dataset.x0 + clamp((e.clientX - r.left - pd) / w, 0, 1) * span; cam.y = +m.dataset.sy0 + clamp((e.clientY - r.top - pd) / h, 0, 1) * m.height / 1.3; S.follow = null; }
// ---------- 10. day dial: a little sky clock ----------
// tod 0 is first light; full day by 0.16, dusk from 0.55, full night by 0.78 (matches nightK)
const nkAt = t => t < 0.16 ? 1 - sstep(0, 0.16, t) : t < 0.55 ? 0 : t < 0.78 ? sstep(0.55, 0.78, t) : 1;
function dayPhase(t = tod()) { return t < 0.08 ? 'Dawn' : t < 0.25 ? 'Morning' : t < 0.4 ? 'Midday' : t < 0.55 ? 'Afternoon' : t < 0.66 ? 'Dusk' : t < 0.78 ? 'Evening' : t < 0.92 ? 'Night' : 'Before dawn'; }
// The colony card's background: a painting of the season that follows the time of day. The sun crosses
// left to right during the day, the moon at night; stars, dusk glow, rain and snow show up too.
const SUNUP = 0.08, SUNDOWN = 0.665;
const CARD = { key: '', land: null, tint: null };
// the land is painted once per season and card size; time of day then tints it
function cardLand(se, W, H, dpr) {
  const c = document.createElement('canvas'); c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.lineCap = g.lineJoin = 'round';
  const h = (i, s) => hash(i, s, 77), hz = H * 0.58, win = se === 3;
  const P = [{ m1: '#b9d8e8', m2: '#9cc79a', hill: '#86c35a', hill2: '#6fb246', near: '#5aa63a', blade: '#3f8a2a', crowns: ['#ffc8dc', '#ffe2ee', '#f7a8c8', '#8ccf5a'], flowers: ['#ffffff', '#ffd23f', '#ff8fb8', '#b38cff'] },
    { m1: '#a9cce0', m2: '#7fb56a', hill: '#5fa83c', hill2: '#4d9a32', near: '#3f8a2a', blade: '#2f7022', crowns: ['#3f8a2c', '#4f9a34', '#2f7a22', '#5cab3c'], flowers: ['#ffd23f', '#ffffff', '#ff6b5b'] },
    { m1: '#c8c0b0', m2: '#b8a060', hill: '#a99a42', hill2: '#968a38', near: '#8a7a30', blade: '#6e5e22', crowns: ['#e8862a', '#c9462a', '#e6b23a', '#a83a1a'], flowers: ['#c9462a', '#e8862a', '#8a5a2a'] },
    { m1: '#d8e2ec', m2: '#e8eef5', hill: '#f2f6fa', hill2: '#e6edf4', near: '#f7fafc', blade: '#c9d4de', crowns: null, flowers: ['#ffffff'] }][se];
  // far mountains with snowy caps
  g.fillStyle = P.m1; g.beginPath(); g.moveTo(0, hz); for (let x = 0; x <= W; x += 4) g.lineTo(x, hz - H * 0.16 - Math.abs(Math.sin(x / W * 7 + 1.3)) * H * 0.12 - Math.sin(x / W * 17) * H * 0.02); g.lineTo(W, hz); g.fill();
  g.fillStyle = 'rgba(255,255,255,.75)'; for (let x = 0; x <= W; x += 4) { const y = hz - H * 0.16 - Math.abs(Math.sin(x / W * 7 + 1.3)) * H * 0.12 - Math.sin(x / W * 17) * H * 0.02; if (y < hz - H * 0.25) g.fillRect(x, y, 4, (hz - H * 0.25 - y) * 0.7 + 1); }
  // rolling hills with a tree line
  const hillY = x => hz - H * 0.04 - Math.sin(x / W * 5 + 0.5) * H * 0.05 - Math.sin(x / W * 13) * H * 0.012;
  g.fillStyle = P.m2; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 4) g.lineTo(x, hillY(x)); g.lineTo(W, H); g.fill();
  for (let i = 0; i < 70; i++) { const x = h(i, 1) * W, y = hillY(x) + 1, s = H * (0.018 + h(i, 2) * 0.02); // distant trees
    if (win) { g.strokeStyle = 'rgba(120,100,90,.55)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - s * 2); g.stroke(); }
    else if (h(i, 3) < 0.3) { g.fillStyle = mixHex(P.m2, '#1f4a2a', 0.45); g.beginPath(); g.moveTo(x - s * 0.7, y); g.lineTo(x, y - s * 2.4); g.lineTo(x + s * 0.7, y); g.fill(); }
    else { g.fillStyle = mixHex(P.crowns[i % P.crowns.length], P.m2, 0.45); g.beginPath(); g.arc(x, y - s, s, 0, 7); g.fill(); } }
  // middle meadow
  const midY = x => hz + H * 0.05 - Math.sin(x / W * 3.2 + 2.2) * H * 0.045;
  g.fillStyle = P.hill; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 4) g.lineTo(x, midY(x)); g.lineTo(W, H); g.fill();
  for (let i = 0; i < 120; i++) { const x = h(i, 4) * W, y = midY(x) + 2 + h(i, 5) * H * 0.1; g.fillStyle = `rgba(${h(i, 6) < 0.5 ? '255,255,255' : '0,40,0'},${win ? 0.15 : 0.08})`; g.fillRect(x, y, 2, 1); }
  // a little stream winding down (frozen in winter)
  g.strokeStyle = win ? '#cfe3f2' : '#5fb0e6'; g.lineWidth = H * 0.035; g.beginPath(); g.moveTo(W * 0.3, midY(W * 0.3) + 2); g.bezierCurveTo(W * 0.36, hz + H * 0.16, W * 0.22, hz + H * 0.22, W * 0.3, H + 4); g.stroke();
  g.strokeStyle = win ? 'rgba(255,255,255,.7)' : 'rgba(220,240,255,.7)'; g.lineWidth = 1; g.beginPath(); g.moveTo(W * 0.305, midY(W * 0.3) + 4); g.bezierCurveTo(W * 0.355, hz + H * 0.16, W * 0.225, hz + H * 0.22, W * 0.305, H + 4); g.stroke();
  // near hill with grass blades
  const nearY = x => hz + H * 0.17 - Math.sin(x / W * 2.6 + 0.7) * H * 0.05;
  g.fillStyle = P.hill2; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 4) g.lineTo(x, nearY(x)); g.lineTo(W, H); g.fill();
  g.fillStyle = P.near; g.fillRect(0, H * 0.93, W, H * 0.07);
  g.strokeStyle = P.blade; g.lineWidth = 0.9; g.beginPath(); for (let i = 0; i < 260; i++) { const x = h(i, 7) * W, y = nearY(x) + 1 + h(i, 8) * (H - nearY(x)), l = 2 + h(i, 9) * 4; g.moveTo(x, y); g.lineTo(x + (h(i, 10) - 0.5) * 2, y - l); } g.stroke();
  if (win) { g.fillStyle = 'rgba(255,255,255,.9)'; for (let i = 0; i < 14; i++) { const x = h(i, 11) * W, y = nearY(x) + 2 + h(i, 12) * H * 0.2; g.beginPath(); g.ellipse(x, y, 3 + h(i, 13) * 5, 1.4, 0, 0, 7); g.fill(); } g.fillStyle = 'rgba(150,170,190,.5)'; for (let i = 0; i < 9; i++) { const x = W * 0.38 + i * 7, y = nearY(W * 0.38 + i * 7) + 6 + (i % 2) * 2; g.beginPath(); g.ellipse(x, y, 1.4, 0.8, 0, 0, 7); g.fill(); } } // drifts and tiny footprints
  // flowers, mushrooms, fallen leaves
  for (let i = 0; i < (win ? 0 : 34); i++) { const x = h(i, 14) * W, y = nearY(x) + 3 + h(i, 15) * (H - nearY(x) - 4), c = P.flowers[i % P.flowers.length];
    if (se === 2 && i % 5 === 0) { g.fillStyle = '#efe4d0'; g.fillRect(x - 0.6, y - 3, 1.2, 3); g.fillStyle = i % 10 ? '#c0392b' : '#a0522d'; g.beginPath(); g.ellipse(x, y - 3, 2.4, 1.5, 0, Math.PI, 0); g.fill(); g.fillStyle = '#fff'; g.fillRect(x - 1, y - 4, 0.8, 0.8); }
    else if (se === 2) { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, 1.8, 0.9, h(i, 16) * 3, 0, 7); g.fill(); }
    else { g.strokeStyle = P.blade; g.lineWidth = 0.7; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 3.5); g.stroke(); g.fillStyle = c; for (let k = 0; k < 5; k++) { const a = k / 5 * 6.28; g.beginPath(); g.arc(x + Math.cos(a) * 1.1, y - 3.5 + Math.sin(a) * 1.1, 0.9, 0, 7); g.fill(); } g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(x, y - 3.5, 0.7, 0, 7); g.fill(); } }
  // pebbles
  for (let i = 0; i < 6; i++) { const x = W * (0.4 + h(i, 17) * 0.55), y = H * (0.9 + h(i, 18) * 0.07); g.fillStyle = win ? '#cfd8e0' : '#a8a198'; g.beginPath(); g.ellipse(x, y, 2 + h(i, 19) * 2, 1.2 + h(i, 20), 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.ellipse(x - 0.6, y - 0.5, 0.8, 0.4, 0, 0, 7); g.fill(); }
  // the big tree on the right, with bark, branches and a full crown
  const tx = W * 0.84, ty = nearY(tx) + 2, th = H * 0.62, tw = H * 0.05;
  const bark = g.createLinearGradient(tx - tw, 0, tx + tw, 0); bark.addColorStop(0, '#3a2414'); bark.addColorStop(0.5, '#6a4426'); bark.addColorStop(1, '#3a2414');
  g.fillStyle = bark; g.beginPath(); g.moveTo(tx - tw * 1.6, ty); g.quadraticCurveTo(tx - tw, ty - th * 0.3, tx - tw * 0.6, ty - th * 0.6); g.lineTo(tx + tw * 0.6, ty - th * 0.6); g.quadraticCurveTo(tx + tw, ty - th * 0.3, tx + tw * 1.6, ty); g.fill();
  g.strokeStyle = 'rgba(30,16,6,.5)'; g.lineWidth = 0.7; for (let i = 0; i < 6; i++) { const x = tx + (h(i, 21) - 0.5) * tw * 1.2; g.beginPath(); g.moveTo(x, ty - 2); g.lineTo(x + (h(i, 22) - 0.5) * 2, ty - th * 0.5); g.stroke(); }
  g.strokeStyle = '#4a2e18'; for (const [a, l, w] of [[-0.9, 0.42, 2.6], [-0.35, 0.5, 2.8], [0.25, 0.46, 2.6], [0.8, 0.4, 2.2], [-0.6, 0.3, 1.6], [0.55, 0.32, 1.6]]) { g.lineWidth = w * H / 120; g.beginPath(); const sx = tx, sy = ty - th * 0.55, ex = sx + Math.sin(a) * th * l, ey = sy - Math.cos(a) * th * l; g.moveTo(sx, sy); g.quadraticCurveTo((sx + ex) / 2 + Math.sin(a) * 3, (sy + ey) / 2 + 3, ex, ey); g.stroke();
    if (!P.crowns) { g.lineWidth = 0.8; g.beginPath(); g.moveTo(ex, ey); g.lineTo(ex + Math.sin(a + 0.5) * 5, ey - 5); g.moveTo(ex, ey); g.lineTo(ex + Math.sin(a - 0.5) * 5, ey - 5); g.stroke(); g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.ellipse((sx + ex) / 2, (sy + ey) / 2 - 1.5, 3, 1, a * 0.3, 0, 7); g.fill(); } }
  if (P.crowns) { const cy = ty - th * 0.82, r = th * 0.36;
    const base = P.crowns[se === 0 ? 3 : 0]; g.fillStyle = mixHex(se === 0 ? '#e8a8c4' : base, '#000000', 0.35); g.beginPath(); g.ellipse(tx, cy + r * 0.1, r * 1.2, r * 0.82, 0, 0, 7); g.fill(); // the shaded mass
    for (let L = 0; L < 3; L++) for (let i = 0; i < 70; i++) { const a = h(i + L * 100, 23) * 6.28, d = Math.sqrt(h(i + L * 100, 24)) * r * (1 - L * 0.18), x = tx + Math.cos(a) * d * 1.2, y = cy + Math.sin(a) * d * 0.8 - L * r * 0.06, rr = r * (0.09 + h(i + L * 100, 25) * 0.08), lit = (Math.cos(a + 2.2) * 0.5) * (d / r) + L * 0.18 - 0.1;
      g.fillStyle = mixHex(P.crowns[(i + L) % P.crowns.length], lit > 0 ? '#ffffff' : '#000000', Math.min(0.45, Math.abs(lit) * (lit > 0 ? 0.5 : 0.6))); g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); }
    if (se === 0) { g.fillStyle = 'rgba(255,255,255,.9)'; for (let i = 0; i < 26; i++) { const a = h(i, 26) * 6.28, d = Math.sqrt(h(i, 27)) * r; g.beginPath(); g.arc(tx + Math.cos(a) * d * 1.25, cy + Math.sin(a) * d * 0.85, 1, 0, 7); g.fill(); } }
    if (se === 2) { g.fillStyle = '#e8862a'; for (let i = 0; i < 14; i++) { g.beginPath(); g.ellipse(tx + (h(i, 28) - 0.5) * th * 0.9, ty + 1 + h(i, 29) * 3, 1.6, 0.8, h(i, 30) * 3, 0, 7); g.fill(); } } }
  // a bush, and the ant hill with its doorway
  const bx = W * 0.62, by = nearY(bx) + 3; for (let i = 0; i < 9; i++) { g.fillStyle = win ? (i % 3 ? '#e8eef5' : '#b8c8d4') : mixHex(P.crowns[(i + 1) % P.crowns.length], P.hill2, se === 0 ? 0.6 : 0.2); g.beginPath(); g.arc(bx + (h(i, 31) - 0.5) * H * 0.16, by - H * 0.03 - h(i, 32) * H * 0.05, H * 0.035, 0, 7); g.fill(); }
  const mx = W * 0.5, my = nearY(mx) + 3; const mg = g.createRadialGradient(mx - H * 0.03, my - H * 0.06, 1, mx, my, H * 0.14); mg.addColorStop(0, win ? '#ffffff' : '#d08a50'); mg.addColorStop(1, win ? '#cdd8e2' : '#8a5430');
  g.fillStyle = mg; g.beginPath(); g.ellipse(mx, my, H * 0.13, H * 0.075, 0, Math.PI, 0); g.fill(); g.fillStyle = win ? 'rgba(150,170,190,.5)' : 'rgba(60,30,12,.35)'; for (let i = 0; i < 10; i++) { g.fillRect(mx + (h(i, 33) - 0.5) * H * 0.2, my - h(i, 34) * H * 0.06, 1, 1); }
  g.fillStyle = '#2a160a'; g.beginPath(); g.ellipse(mx, my - H * 0.055, H * 0.02, H * 0.012, 0, 0, 7); g.fill();
  return c;
}
function drawDayDial() {
  const ck = $('clock'); if (!ck || !S) return;
  let cv2 = $('cardArt'); if (!cv2) { cv2 = document.createElement('canvas'); cv2.id = 'cardArt'; ck.prepend(cv2); const dd = $('dayDial'); if (dd) dd.style.display = 'none'; }
  const dpr = Math.min(2, window.devicePixelRatio || 1), W = ck.clientWidth, H = ck.clientHeight; if (!W || !H) return;
  if (cv2.width !== Math.round(W * dpr) || cv2.height !== Math.round(H * dpr)) { cv2.width = Math.round(W * dpr); cv2.height = Math.round(H * dpr); }
  if (!CARD.base) CARD.base = document.createElement('canvas'); if (CARD.base.width !== cv2.width || CARD.base.height !== cv2.height) { CARD.base.width = cv2.width; CARD.base.height = cv2.height; }
  const g = CARD.base.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
  const t = tod(), nk = nightK(), dk = duskK(), se = season(), hz = H * 0.58;
  const key = se + '|' + W + '|' + H + '|' + dpr; if (CARD.key !== key) { CARD.key = key; CARD.land = cardLand(se, W, H, dpr); CARD.tint = document.createElement('canvas'); CARD.tint.width = CARD.land.width; CARD.tint.height = CARD.land.height; }
  // sky
  const sky = g.createLinearGradient(0, 0, 0, hz);
  sky.addColorStop(0, mixHex(mixHex(['#7cc6f2', '#5ab8f0', '#8fb8d4', '#a8c2d8'][se], '#0b1230', nk), '#5a4a8a', dk * 0.5));
  sky.addColorStop(1, mixHex(mixHex(['#e6f6ff', '#d8f0ff', '#f3dcb8', '#eef3f8'][se], '#25305e', nk), '#ff9a5a', dk * 0.85));
  g.fillStyle = sky; g.fillRect(0, 0, W, hz + 4);
  if (nk > 0.25) { for (let i = 0; i < 40; i++) { const x = hash(i, 1, 61) * W, y = hash(i, 2, 61) * hz * 0.85, r = 0.4 + hash(i, 3, 61) * 0.9, tw = 0.6 + 0.4 * Math.sin(S.t * 3 + i); g.fillStyle = `rgba(255,255,255,${Math.min(0.95, (nk - 0.25) * 1.3 * tw).toFixed(2)})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } }
  // sun by day, moon by night, each crossing left to right
  const day = t >= SUNUP && t < SUNDOWN, f = day ? (t - SUNUP) / (SUNDOWN - SUNUP) : (((t - SUNDOWN) + 1) % 1) / (1 - SUNDOWN + SUNUP);
  const bx = W * (0.08 + f * 0.84), by = hz + 4 - Math.sin(f * Math.PI) * hz * 0.8, br = Math.max(6, H * 0.07);
  if (day) { const gl2 = g.createRadialGradient(bx, by, 1, bx, by, br * 4.5); gl2.addColorStop(0, `rgba(255,236,160,${(0.6 - dk * 0.2).toFixed(2)})`); gl2.addColorStop(1, 'rgba(255,236,160,0)'); g.fillStyle = gl2; g.fillRect(bx - br * 5, by - br * 5, br * 10, br * 10);
    g.strokeStyle = `rgba(255,230,140,${(0.5 - dk * 0.3).toFixed(2)})`; g.lineWidth = 1.2; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28 + S.t * 0.15; g.beginPath(); g.moveTo(bx + Math.cos(a) * br * 1.3, by + Math.sin(a) * br * 1.3); g.lineTo(bx + Math.cos(a) * br * 1.8, by + Math.sin(a) * br * 1.8); g.stroke(); }
    const sg = g.createRadialGradient(bx - br * 0.3, by - br * 0.3, 1, bx, by, br); sg.addColorStop(0, '#fffbe0'); sg.addColorStop(1, dk > 0.3 ? '#ff8a3a' : '#ffc53d'); g.fillStyle = sg; g.beginPath(); g.arc(bx, by, br, 0, 7); g.fill(); }
  else { const gl2 = g.createRadialGradient(bx, by, 1, bx, by, br * 4); gl2.addColorStop(0, 'rgba(220,230,255,.35)'); gl2.addColorStop(1, 'rgba(220,230,255,0)'); g.fillStyle = gl2; g.fillRect(bx - br * 4, by - br * 4, br * 8, br * 8);
    const ph = (S.day % 8) / 8; g.fillStyle = '#f2f4ff'; g.beginPath(); g.arc(bx, by, br * 0.9, 0, 7); g.fill(); g.fillStyle = 'rgba(180,190,220,.55)'; for (const [ox, oy, r] of [[-0.3, 0.2, 0.16], [0.25, -0.25, 0.12], [0.1, 0.35, 0.1]]) { g.beginPath(); g.arc(bx + ox * br, by + oy * br, r * br, 0, 7); g.fill(); }
    // the moon's dark side shows the sky (and its glow) behind it
    g.save(); g.beginPath(); g.arc(bx + br * (0.75 + ph * 0.9) * (ph < 0.5 ? 1 : -1), by - br * 0.1, br * 0.86, 0, 7); g.clip(); g.fillStyle = sky; g.fillRect(bx - br * 2, by - br * 2, br * 4, br * 4); g.fillStyle = gl2; g.fillRect(bx - br * 2, by - br * 2, br * 4, br * 4); g.restore(); }
  // clouds drift
  g.fillStyle = `rgba(255,255,255,${(0.8 - nk * 0.6).toFixed(2)})`; for (let i = 0; i < 4; i++) { const cx = ((hash(i, 4, 61) * W + S.t * (1.5 + i)) % (W + 80)) - 40, cy = hz * (0.15 + hash(i, 5, 61) * 0.35), s = H * (0.045 + hash(i, 6, 61) * 0.035); for (const [ox, oy, r] of [[0, 0, 1], [1.1, 0.25, 0.8], [-1.1, 0.3, 0.75], [0.4, -0.45, 0.7], [-0.4, -0.3, 0.6]]) { g.beginPath(); g.arc(cx + ox * s, cy + oy * s, r * s, 0, 7); g.fill(); } }
  // the land, tinted for the time of day
  const tg = CARD.tint.getContext('2d'); tg.globalCompositeOperation = 'copy'; tg.drawImage(CARD.land, 0, 0); tg.globalCompositeOperation = 'source-atop';
  if (nk > 0.01) { tg.fillStyle = `rgba(14,20,48,${(nk * 0.62).toFixed(3)})`; tg.fillRect(0, 0, CARD.tint.width, CARD.tint.height); }
  if (dk > 0.01) { tg.fillStyle = `rgba(255,140,70,${(dk * 0.16).toFixed(3)})`; tg.fillRect(0, 0, CARD.tint.width, CARD.tint.height); }
  g.drawImage(CARD.tint, 0, 0, W, H);
  CARD.p = { W, H, dpr, hz, nk, se, day, rain: S.rain ? (S.rain.snow ? 'snow' : 'rain') : '' }; cardFrame(true);
  const left = t < 0.55 ? (0.55 - t) : t < 0.78 ? 0 : 1 - t, secs = Math.round(left * DAY / Math.max(1, S.speed || 1));
  cv2.title = dayPhase(t) + (t < 0.55 ? ' · dusk in ' : t < 0.78 ? ' · night is falling' : ' · dawn in ') + (t >= 0.55 && t < 0.78 ? '' : secs >= 60 ? Math.floor(secs / 60) + 'm ' + (secs % 60) + 's' : secs + 's');
}

// the moving parts of the season card run smoothly (about 30 frames a second) over the painted scene
let cardLast = 0;
function cardFrame(force) {
  const cv2 = $('cardArt'), P0 = CARD.p; if (!cv2 || !P0 || !CARD.base) return;
  const now = performance.now(); if (!force && now - cardLast < 33) return; cardLast = now;
  const { W, H, dpr, hz, nk, se, day, rain } = P0, T = now / 1000, g = cv2.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv2.width, cv2.height); g.drawImage(CARD.base, 0, 0); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  // birds by day in spring and summer
  if (day && se < 2 && !rain) { g.strokeStyle = 'rgba(40,40,60,.7)'; g.lineWidth = 0.9; for (let i = 0; i < 3; i++) { const x = ((T * (6 + i) + i * 70) % (W + 40)) - 20, y = hz * (0.3 + i * 0.12) + Math.sin(T * 2 + i) * 2, w = 2.6, fl = Math.sin(T * 9 + i) * 1.2; g.beginPath(); g.moveTo(x - w, y - fl); g.quadraticCurveTo(x - w / 2, y - 1.5, x, y); g.quadraticCurveTo(x + w / 2, y - 1.5, x + w, y - fl); g.stroke(); } }
  // little life: ants walking to the hill, butterflies, fireflies, falling leaves, snow and rain
  const nearY = x => hz + H * 0.17 - Math.sin(x / W * 2.6 + 0.7) * H * 0.05;
  if (!rain || !rain === 'snow') { g.fillStyle = nk > 0.6 ? 'rgba(30,20,12,.7)' : '#2a160a'; for (let i = 0; i < 5; i++) { const u = ((T * 0.025 + i * 0.2) % 1), x = W * (0.5 + 0.08 + u * 0.26), y = nearY(x) + 4 + Math.sin(u * 9) * 1; g.beginPath(); g.ellipse(x, y, 1.6, 0.9, 0, 0, 7); g.fill(); g.beginPath(); g.arc(x - 1.6, y - 0.2, 0.7, 0, 7); g.fill(); } }
  if (se === 0 && day && !rain) for (let i = 0; i < 2; i++) { const x = W * (0.45 + i * 0.2) + Math.sin(T * 0.7 + i * 3) * W * 0.08, y = hz + Math.cos(T * 1.1 + i) * H * 0.06, fl = Math.abs(Math.sin(T * 12 + i)); g.fillStyle = i ? '#ffd23f' : '#ff8fb8'; g.beginPath(); g.ellipse(x - 1.2, y, 1.6 * fl + 0.3, 1.4, 0, 0, 7); g.ellipse(x + 1.2, y, 1.6 * fl + 0.3, 1.4, 0, 0, 7); g.fill(); }
  if (se === 1 && nk > 0.4) for (let i = 0; i < 9; i++) { const x = W * (0.35 + hash(i, 60, 61) * 0.6) + Math.sin(T * 0.8 + i) * 6, y = hz + H * (0.05 + hash(i, 61, 61) * 0.25) + Math.cos(T + i * 2) * 3, a = 0.5 + 0.5 * Math.sin(T * 4 + i * 1.7); const fg = g.createRadialGradient(x, y, 0, x, y, 4); fg.addColorStop(0, `rgba(230,255,140,${a.toFixed(2)})`); fg.addColorStop(1, 'rgba(230,255,140,0)'); g.fillStyle = fg; g.fillRect(x - 4, y - 4, 8, 8); }
  if (rain) { if (rain === 'snow' || se === 3) { g.fillStyle = 'rgba(255,255,255,.9)'; for (let i = 0; i < 50; i++) { const x = (hash(i, 50, 61) * W + Math.sin(T + i) * 4) % W, y = (hash(i, 51, 61) * H + T * (8 + i % 5)) % H; g.beginPath(); g.arc(x, y, 0.6 + (i % 3) * 0.4, 0, 7); g.fill(); } }
    else { g.strokeStyle = 'rgba(200,220,255,.45)'; g.lineWidth = 1; g.beginPath(); for (let i = 0; i < 50; i++) { const x = (hash(i, 52, 61) * W + T * 20) % W, y = (hash(i, 53, 61) * H + T * 90) % H; g.moveTo(x, y); g.lineTo(x - 2, y + 6); } g.stroke(); } }
  else if (se === 2) { for (let i = 0; i < 7; i++) { g.fillStyle = ['#e8862a', '#c9462a', '#e6b23a'][i % 3]; const x = (hash(i, 54, 61) * W + T * 6) % W, y = (hash(i, 55, 61) * H * 0.6 + T * 5 + i * 9) % (H * 0.9); g.beginPath(); g.ellipse(x, y, 2, 1, T + i, 0, 7); g.fill(); } }
  else if (se === 3) { g.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 18; i++) { const x = (hash(i, 56, 61) * W + Math.sin(T * 0.8 + i) * 3) % W, y = (hash(i, 57, 61) * H + T * (3 + i % 3)) % H; g.beginPath(); g.arc(x, y, 0.7, 0, 7); g.fill(); } }
  // shade behind the words so they stay easy to read
  const sh = g.createLinearGradient(0, 0, W * 0.72, 0); sh.addColorStop(0, 'rgba(20,12,6,.72)'); sh.addColorStop(0.55, 'rgba(20,12,6,.38)'); sh.addColorStop(1, 'rgba(20,12,6,0)'); g.fillStyle = sh; g.fillRect(0, 0, W, H);
}
(function cardLoop() { try { if (S && !S.demo && document.visibilityState !== 'hidden' && !$('hud').classList.contains('hidden')) cardFrame(); } catch (e) {} requestAnimationFrame(cardLoop); })();
// ---------- overall colony score ----------
function colonyScore() {
  const live = S.ants.filter(a => !a.dead && a.caste !== 'queen'), q = queen(), st = S.stats, food = (S.tot && S.tot.food) || 0;
  let roomSq = 0; for (const [k] of S.rooms) if (getT(KX(k), KY(k)) === T.AIR) roomSq++;
  const curios = Object.keys(S.curios || {}).length, facts = S.facts ? S.facts.size : 0, techs = Object.keys(S.tech || {}).length, health = colonyHealthShown();
  const parts = [
    ['Ants', live.length, live.length * 10], ['Brood growing', S.brood.length, S.brood.length * 3], ['Queen alive', q ? 'yes' : 'no', q ? 100 : 0],
    ['Food in store', food, food], ['Room spaces', roomSq, roomSq * 2], ['Tunnels dug', st.dug, Math.round(st.dug * 0.25)], ['Deepest dig', st.maxDepth || 0, (st.maxDepth || 0) * 2],
    ['Discoveries bought', techs, techs * 25], ['Antpedia pages', facts, facts * 5], ['Curiosities found', curios, curios * 15], ['Creatures beaten', st.kills, st.kills * 6],
    ['Winters survived', st.winters, st.winters * 200], ['Days lived', S.day, S.day * 5],
  ];
  const sub = parts.reduce((a, p) => a + p[2], 0), mult = 0.6 + 0.4 * clamp(health, 0, 100) / 100;
  return { parts, sub, mult, health, total: Math.round(sub * mult) };
}
const SCORE_MS = [250, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000];
function scoreTick() {
  if (!S || S.demo || S.site === 'pick' || !$('scoreVal')) return;
  const sc = colonyScore().total, prev = S.scoreShown || sc; S.scoreShown = sc;
  $('scoreVal').textContent = sc.toLocaleString();
  if (sc > prev) { const u = $('scoreUp'); u.textContent = '▲'; clearTimeout(scoreTick.t); scoreTick.t = setTimeout(() => { u.textContent = ''; }, 1500); }
  if (sc > (S.bestScore || 0)) S.bestScore = sc;
  S.scoreMs = S.scoreMs || 0; while (S.scoreMs < SCORE_MS.length && sc >= SCORE_MS[S.scoreMs]) { if (S.t > 5) toast('Colony score passed ' + SCORE_MS[S.scoreMs].toLocaleString() + '! ★', 'good'); S.scoreMs++; }
}
function scoreScreen() {
  const c = colonyScore(), mx = Math.max(...c.parts.map(p => p[2]), 1);
  modal(`<div class="card cm">${cx()}${hero('n:weekly', 'Colony score', `★ ${c.total.toLocaleString()}`, `<small>Best so far: ${(S.bestScore || c.total).toLocaleString()}</small>`)}
    <div class="rws">${c.parts.map(([l, v, p]) => `<div class="rw">${pic(SCORE_PIC[l] || 'g:medal', 'ti')}<div><b>${l}</b> <small style="display:inline">${typeof v === 'number' ? v.toLocaleString() : v}</small>${mbar(p / mx * 100, 'linear-gradient(90deg,#f59e0b,#ffd874)')}</div><span class="num">${p.toLocaleString()}</span></div>`).join('')}
    <div class="rw">${pic('h:Health', 'ti')}<div><b>Health</b> <small style="display:inline">${c.health}%</small><small>A sick or hungry colony loses up to 40%.</small></div><span class="num">× ${c.mult.toFixed(2)}</span></div></div>
    <div class="row2"><button class="btn sun" onclick="closeModal()">Back to the colony</button></div></div>`);
}
// (photo mode: polish.js)
// ---------- 20. follow ----------
function followSel() { if (S.sel) { S.follow = S.sel; toast('Following ' + (S.sel.caste ? (S.sel.caste === 'queen' ? 'the queen' : antName(S.sel)) : S.sel.def.name) + '. Drag the view to stop.', 'fact'); } }
addEventListener('pointerdown', e => { if (S && S.follow && e.target === cv && e.button !== 0) S.follow = null; }, true);
addEventListener('pointermove', e => { if (S && S.follow && e.buttons && e.target === cv && (Math.abs(e.movementX) + Math.abs(e.movementY) > 3)) S.follow = null; }, true);
addEventListener('keydown', e => { const k = e.key.toLowerCase(); if (S && ['w', 'a', 's', 'd', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(k)) S.follow = null; if (k === '4' && S && !S.demo) { S.paused = false; S.speed = 8; updateHud(true); } });
// ---------- 13. pause when away ----------
document.addEventListener('visibilitychange', () => {
  if (!S || S.demo || S.over) return;
  if (document.hidden) { if (ideaOn('awaypause') && !S.paused && !S.near && !S.share) { S.paused = true; S.awayPaused = true; } }
  else if (S.awayPaused) { S.awayPaused = false; updateHud(true); toast('Welcome back! The game paused while you were away. Press play to carry on.', 'fact'); }
});
// ---------- 14. tooltips ----------
const TIPS = { look: 'Look (L, Esc)', dig: 'Dig (G)', fill: 'Wall (F): pack soil into open space to seal tunnels, slow water and brace wet ceilings', room: 'Rooms (R)', build: 'Build', flag: 'Rally soldiers', erase: 'Erase', spawn: 'Spawn (sandbox)', brush: 'Brush size',
  bColony: 'Colony', bJobs: 'Jobs (J)', bDisc: 'Discover (K)', bRec: 'Records', bAlerts: 'Alerts', bPedia: 'Antpedia', bTrails: 'Map views (T)', bSound: 'Music on or off', bHome: 'Back to the queen (H)' };
function applyTips() { document.querySelectorAll('#tools .tool').forEach(b => { b.title = TIPS[b.dataset.t] || ''; }); document.querySelectorAll('#side .sbtn').forEach(b => { if (TIPS[b.id]) b.title = TIPS[b.id]; }); }

// ---------- hooks into the game ----------
setTimeout(() => {
  const wrapAfter = (name, f) => { const o = window[name]; if (typeof o !== 'function') return; window[name] = function (...a) { const r = o.apply(this, a); try { f(...a); } catch (e) { console.warn(e); } return r; }; };
  wrapAfter('colonyTick', () => { if (S && !S.demo && S.t - (S.ideaT || 0) >= 1) { S.ideaT = S.t; ideasTick(); } });
  wrapAfter('newDay', ideasDaily);
  wrapAfter('startRain', (len, snow) => { if (!snow && season() === 1 && Math.random() < 0.5 || (!snow && Math.random() < 0.15)) { S.rain.storm = true; } });
  wrapAfter('toast', (m, k) => { if (k === 'good') sfx.good(); else if (k === 'bad') sfx.bad(); else if (k === 'fact') sfx.fact(); });
  wrapAfter('buildTools', applyTips);
  wrapAfter('enterGame', () => { applyIdeaSettings(); applyTips(); });
  setInterval(() => { try { if (SFX.ctx && S && (!S.rain || S.rain.snow || S.demo)) SFX.rainG.gain.setTargetAtTime(0, SFX.ctx.currentTime, 0.4); const mm = $('minimap'); if (mm) mm.classList.toggle('hidden', !ideaOn('minimap', window.innerWidth > 640) || !S || S.demo || $('hud').classList.contains('hidden')); drawMinimap(); drawDayDial(); IDEAS.tk = (IDEAS.tk || 0) + 1; if (IDEAS.tk % 4 === 0) scoreTick(); { const ck = $('clock'), gl = $('goals'), hud = $('hud'); if (ck && gl && hud && !hud.classList.contains('hidden') && !UILAY.pos.goals) { const cr = ck.getBoundingClientRect(), hr0 = hud.getBoundingClientRect(), chb = $('chips').getBoundingClientRect(), under = !UILAY.pos.chips && chb.top >= cr.bottom - 4 && chb.left < cr.right; const top = Math.round((under ? chb.bottom : cr.bottom) - hr0.top + 8), lf = Math.round(cr.left - hr0.left); if (gl._top !== top || gl._lf !== lf) { gl._top = top; gl._lf = lf; gl.style.top = (top / (UILAY.z || 1)) + 'px'; gl.style.left = (lf / (UILAY.z || 1)) + 'px'; } const gw = Math.round(cr.width / (UILAY.z || 1)); if (!under && gl._w !== gw) { gl._w = gw; gl.style.width = gw + 'px'; } else if (under && gl._w) { gl._w = 0; gl.style.width = ''; } } } { const sp = $('speed'), mm2 = $('minimap'), hud2 = $('hud'); if (sp && mm2 && !UILAY.pos.minimap && !hud2.classList.contains('hidden')) { const sr = sp.getBoundingClientRect(), hr = hud2.getBoundingClientRect(), zz = UILAY.z || 1, tp = Math.round((sr.bottom - hr.top + 8) / zz), rt = Math.round((hr.right - sr.right) / zz); if (mm2._top !== tp || mm2._rt !== rt) { mm2._top = tp; mm2._rt = rt; mm2.style.top = tp + 'px'; mm2.style.right = rt + 'px'; mm2.style.left = 'auto'; } } } } catch (e) {} }, 250);
  const mm = $('minimap'); if (mm) mm.addEventListener('pointerdown', e => e.stopPropagation());
  applyIdeaSettings();
}, 0);

// ---------- leafy title screen (optional) ----------
const leafyOn = () => ideaOn('leafmenu', true);
function leafSvg(fill, edge, vein) { return `<svg viewBox="0 0 40 40"><path d="M4 36 C4 16 16 4 36 4 C36 24 24 36 4 36Z" fill="${fill}" stroke="${edge}" stroke-width="1.5"/><path d="M5 35 L33 7 M12 28 L12 19 M12 28 L21 28 M19 21 L19 13 M19 21 L27 21" stroke="${vein}" stroke-width="1.2" fill="none" opacity=".8"/></svg>`; }
function leafyTitle() {
  const ti = $('title'); if (!ti || ti.classList.contains('leafy')) return; ti.classList.add('leafy');
  const se = S && S.t ? season() : 0;
  const pal = [[['#7cc24a', '#2d5a16', '#d8f0b0'], ['#9bd65e', '#3a6a1c', '#e6f8c4']], [['#4f9a34', '#1f4410', '#bfe29a'], ['#3f8a2c', '#183a0c', '#b0d890']],
    [['#e8862a', '#7a3a0a', '#ffd9a0'], ['#c9462a', '#5a1a0a', '#ffc0a0'], ['#e6b23a', '#6a4a0a', '#fff0b0']], [['#a88560', '#4a3420', '#e0cdb0']]][se];
  const leafP = (x, y, s, r, c) => `<g transform="translate(${x} ${y}) rotate(${r})"><g class="leaf"><path d="M0 0 C${6 * s} ${-9 * s} ${20 * s} ${-9 * s} ${28 * s} 0 C${20 * s} ${9 * s} ${6 * s} ${9 * s} 0 0Z" fill="${c[0]}" stroke="${c[1]}" stroke-width="1.4"/><path d="M1 0 L${25 * s} 0 M${9 * s} 0 l${4 * s} ${-4 * s} M${9 * s} 0 l${4 * s} ${4 * s} M${16 * s} 0 l${4 * s} ${-3.5 * s} M${16 * s} 0 l${4 * s} ${3.5 * s}" stroke="${c[2]}" stroke-width="1" opacity=".8" fill="none"/></g></g>`;
  const sprig = cls => { const c = i => pal[i % pal.length]; return `<svg class="lf-sprig ${cls}" viewBox="0 0 170 120" overflow="visible"><path d="M14 110 C24 70 50 40 96 26 C120 19 140 22 158 32" fill="none" stroke="#5a3a1c" stroke-width="3.2" stroke-linecap="round"/>
    ${leafP(30, 80, 1.15, -130, c(0))}${leafP(40, 68, 1, 20, c(1))}${leafP(62, 46, 1.1, -110, c(0))}${leafP(78, 36, 0.95, 30, c(1))}${leafP(104, 25, 1, -80, c(0))}${leafP(126, 22, 0.85, 40, c(1))}${leafP(150, 28, 0.8, -40, c(0))}</svg>`; };
  ti.insertAdjacentHTML('afterbegin', '<div class="lf-wrap">' + sprig('l') + sprig('r') + '</div>');
  const fall = document.createElement('div'); fall.className = 'lf-fall';
  for (let i = 0; i < (se === 3 ? 4 : 9); i++) { const c = pal[i % pal.length], d = 9 + (i * 3.7) % 8; fall.insertAdjacentHTML('beforeend', leafSvg(c[0], c[1], c[2]).replace('<svg', `<svg style="left:${(i * 11.3 + 4) % 96}%;animation-duration:${d}s;animation-delay:${-(i * 2.3) % d}s;width:${20 + (i * 7) % 14}px;height:${20 + (i * 7) % 14}px"`)); }
  $('modal').prepend(fall);
  const obs = new MutationObserver(() => { if (!document.getElementById('title')) { fall.remove(); obs.disconnect(); } }); obs.observe($('modal'), { childList: true, subtree: true });
}

// ---------- everything small can be hovered (mouse) or tapped ----------
// curiosities, decorations, things you built: tapping them opens the info panel
function smallThingAt(tx, ty) {
  const x = Math.floor(tx), y = Math.floor(ty), got = new Set(S.curioGot || []);
  if (S.decor) for (const d of S.decor) if (!d.b && Math.abs(d.x + 0.5 - tx) <= 0.5 * (d.s || 1) && (d.s > 1 ? d.y + 1 - ty >= 0 && d.y + 1 - ty < d.s : Math.abs(d.y - y) <= 1) && DECOR[d.k]) return { custom: DECOR[d.k][0], desc: haulKeep(d) ? CUR[d.k.slice(4)].note : 'A decoration you placed. It makes the colony feel like home. Use Build > Remove to take it away.', find: haulKeep(d) ? d.k.slice(4) : null, extra: (haulKeep(d) && TS_OF[d.k.slice(4)] && tsHas(d.k.slice(4)) ? findSet(TS_OF[d.k.slice(4)], d.k.slice(4)) : '') + haulBtns('decor', d.x + ',' + d.y), x: d.x, y: d.y, fk: 'd:' + d.x + ',' + d.y };
  if (S.silk && S.silk.has(K(x, y - 1)) && ty - y < 0.45 && !SOLID[getT(x, y)]) return { custom: 'Weaver silk', desc: 'Weaver ants spun silk across this ceiling to hold it up. A braced ceiling won\'t cave in, even when the soil is soaked.', x, y };
  const k = K(x, y), bt = S.gates && S.gates.has(k) ? 'gate' : S.pebbles && S.pebbles.has(k) ? 'pebble' : S.cartons && S.cartons.has(k) ? 'carton' : S.bridges && S.bridges.has(k) ? 'bridge' : S.awnings && S.awnings.has(k) ? 'awning'
    : S.chimneys && S.chimneys.some(c => Math.abs(c.x - x) <= 1 && Math.abs(gtop(c.x) - 1 - y) <= 2) ? 'chimney' : S.dews && S.dews.some(d => Math.abs(d.x - x) <= 1 && Math.abs(gtop(d.x) - 1 - y) <= 2) ? 'dew'
    : S.thatch && S.thatch.some(t => thatchHit(t, x, y)) ? 'thatch' : S.beacon && Math.abs(S.beacon.x - x) <= 1 && Math.abs(S.beacon.y - y) <= 2 ? 'beacon' : null;
  if (bt && BUILDS[bt]) return { custom: BUILDS[bt][0], desc: BUILDS[bt][2].replace(/^(Tap|Paint)[^.]*\.\s*(\([^)]*\)\.?\s*)?/, ''), x, y };
  return null;
}
// a find, the radio or a decoration right under the pointer wins over food lying next to it
function findAt(tx, ty, over) { const q = smallThingAt(tx, ty); if (q && q.big && q.custom !== 'Something buried' && (!over || over.kind === 'flower' || over.kind === 'tree')) return q; /* a big find covers the plants behind it */ return q && q.extra && Math.abs(q.x + 0.5 - tx) < 0.7 && Math.abs(q.y + 0.5 - ty) < 0.8 ? q : null; }
// a short name for whatever is under the pointer
function hoverLabel(tx, ty) {
  let best = null, bd = 0.95;
  for (const a of S.ants) { if (a.hidden) continue; const d = Math.min(dist(tx, ty, a.px + 0.5, a.py + 0.5), dist(tx, ty, a.px + 0.5, a.py - 0.1) + 0.15); if (d < bd) { bd = d; best = a; } }
  for (const e of S.ents) { if (e.dead || (typeof entVisible === 'function' && !entVisible(e))) continue; const big = e.def ? (csz(e) - 1) * 0.5 : e.kind === 'flower' || e.kind === 'carcass' ? 0.8 : 0, dd = drawnDist(e, tx, ty), d0 = dist(tx, ty, (e.px ?? e.x) + 0.5, (e.py ?? e.y) + 0.5) - big, d = dd !== null ? Math.min(dd, d0) : d0; if (d < bd) { bd = d; best = e; } }
  if (!(best && !best.food)) { const q = findAt(tx, ty, best); if (q) return [esc(q.custom), 'Tap for details']; }
  if (best && best.caste) { const mood = best.goal && /Fight|Attack|Defend|Chas/.test(best.goal) ? 'fighting' : best.hunger < 22 ? 'hungry' : null;
    return [best.caste === 'queen' ? 'The queen' : esc(antName(best)), (best.caste === 'queen' ? '' : (best.caste === 'soldier' ? 'Soldier' : CASTES[best.caste] ? CASTES[best.caste].name : 'Worker') + ' · ') + esc(best.goal || '') + (mood ? ' · ' + mood : '')]; }
  if (best) { const nm = best.def ? best.def.name : best.kind === 'flower' && FLOWER_NAMES[best.ft] ? FLOWER_NAMES[best.ft] : best.name || best.kind;
    return [esc(nm), best.def ? (best.def.hostile ? 'Dangerous: soldiers will fight it' : best.def.prey ? 'Prey: send soldiers to hunt it for meat' : '') : best.food ? 'Food: send foragers' : '']; }
  for (const b of S.brood) if (!b.carried && dist(tx, ty, b.x + 0.5, b.y + 0.5) < 0.7) return [(b.royal ? 'Royal ' : '') + b.stage[0].toUpperCase() + b.stage.slice(1), b.stage === 'larva' ? 'Needs meat to grow' : b.stage === 'egg' ? 'Hatches into a larva' : 'Becomes a new ant'];
  const sm = smallThingAt(tx, ty); if (sm) return [esc(sm.custom), 'Tap for details'];
  if (typeof bushPick === 'function') { const bu = bushPick(tx, ty); if (bu) { const m = /<h4>(.*?)<\/h4>/.exec(bushInspectHTML(bu.bush) || ''); if (m) return [m[1], 'Tap for details']; } }
  const x = Math.floor(tx), y = Math.floor(ty); if (!seen(x, y)) return null;
  const r = S.rooms.get(K(x, y)), it = S.items.get(K(x, y)), t = getT(x, y);
  const items = it ? Object.entries(it).filter(([, n]) => n > 0).map(([c, n]) => n + ' ' + ITEM[c]).join(', ') : '';
  if (r && (r === 'midden' || (typeof PILE_ROOMS !== 'undefined' && PILE_ROOMS[r])) && roomOf(K(x, y))) { // one room, one pile: show the whole room's stock
    const sum = {}; for (const k of roomTiles(x, y, r)) { const o = S.items.get(k); if (o) for (const c in o) if (o[c] > 0) sum[c] = (sum[c] || 0) + o[c]; }
    const all = Object.entries(sum).map(([c, n]) => n + ' ' + ITEM[c]).join(', '), L = (S.roomLabels || []).find(l => l.r === r && l.keys && l.keys.includes(K(x, y))), fp = L ? roomFill(L) : null;
    return [ROOMS[r].name, (all || 'Empty') + (fp && fp.cap ? ' · ' + Math.round(fp.p * 100) + '% full' : '')]; }
  if (r) return [ROOMS[r].name, items || (ROOMS[r].holds ? 'Empty' : '')];
  if (items) return ['Dropped here', items];
  if (t === T.AIR || t === T.LEAF || t === T.WOOD) return null;
  return [TNAME[t] || '', ''];
}
(() => {
  const tip = document.createElement('div'); tip.id = 'hoverTip'; tip.className = 'hidden'; document.body.appendChild(tip);
  let lx = 0, ly = 0, pend = false, last = '';
  const hide = () => { tip.classList.add('hidden'); last = ''; };
  const upd = () => { pend = false;
    if (!S || S.demo || !$('modal').classList.contains('hidden') || S.site === 'pick' || tool !== 'look') return hide();
    const r = cv.getBoundingClientRect(), tx = cam.x + (lx - r.left - CW / 2) / cam.z, ty = cam.y + (ly - r.top - CHh / 2) / cam.z;
    let L = hoverLabel(tx, ty); if (!L || !L[0]) return hide();
    // the room's own plaque pops up at this zoom, so the tooltip only adds what's stored there
    if (cam.z >= 12 && S.rooms.get(K(Math.floor(tx), Math.floor(ty))) && (S.roomLabels || []).some(l => l.keys && l.keys.includes(K(Math.floor(tx), Math.floor(ty))))) { const rest = (L[1] || '').replace(/\s*·\s*\d+% full/, ''); if (!rest || rest === 'Empty') return hide(); L = ['Stored here', rest]; }
    const h = `<b>${L[0]}</b>${L[1] ? `<span>${L[1]}</span>` : ''}`; if (h !== last) { tip.innerHTML = h; last = h; }
    tip.classList.remove('hidden'); const w = tip.offsetWidth; tip.style.left = Math.min(innerWidth - w - 8, lx + 14) + 'px'; tip.style.top = Math.max(8, ly - 46) + 'px'; };
  addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || e.buttons || e.target !== cv) return hide(); lx = e.clientX; ly = e.clientY; if (!pend) { pend = true; requestAnimationFrame(upd); } });
  addEventListener('pointerdown', hide, true); cv && cv.addEventListener('pointerleave', hide);
  setInterval(() => { if (!tip.classList.contains('hidden') && !pend) { pend = true; requestAnimationFrame(upd); } }, 400);
})();

// ---------- brush preview: with Dig, Wall, Rooms or Erase picked, outline the squares a click would mark ----------
let hoverPt = null;
addEventListener('pointermove', e => { hoverPt = e.pointerType === 'mouse' && e.target === cv ? { x: e.clientX, y: e.clientY } : null; });
addEventListener('pointerout', e => { if (e.target === cv) hoverPt = null; });
function previewState(x, y) {
  if (tool === 'dye') return dyeState(x, y) ? 'ok' : SOLID[getT(x, y)] || underground(x, y) ? 'no' : 'none';
  const k = K(x, y), t = getT(x, y), under = y >= surf(x);
  if (tool === 'erase') return S.digs.has(k) || S.fills.has(k) || S.chews.has(k) || S.rooms.has(k) || planAt(k) !== undefined || S.hw.has(k) || S.lift.has(k) ? 'del' : 'none';
  if (tool === 'dig') { if (S.digs.has(k) || S.chews.has(k)) return 'del'; if (under && !seen(x, y)) return 'ok'; if (DIGT[t] && y > -40) return 'ok'; if ((t === T.ROCK || t === T.TROOT) && hasTech('chewer') && under) return 'ok'; return SOLID[t] ? 'no' : 'none'; }
  if (tool === 'fill') { if (S.fills.has(k)) return 'del'; return t === T.AIR || t === T.WATER || t === T.LEAF ? 'ok' : 'none'; }
  if (tool === 'room') { if (S.rooms.get(k) === roomType || planAt(k) === roomType) return 'del'; if (!under || t === T.WATER) return 'no'; return t === T.AIR || DIGT[t] ? 'ok' : 'no'; }
  return null;
}
function drawBrushPreview() {
  if (tool === 'flag' && S && !S.demo && $('modal').classList.contains('hidden')) { drawSoldierMarks(); if (hoverPt && !(typeof gesture !== 'undefined' && gesture && gesture.type === 'pinch')) drawFlagPreview(); return; }
  if (tool === 'build' && hoverPt && S && !S.demo && $('modal').classList.contains('hidden') && !(typeof gesture !== 'undefined' && gesture && gesture.type === 'pinch')) return drawBuildPreview();
  if (!hoverPt || !S || S.demo || !['dig', 'fill', 'room', 'erase', 'dye'].includes(tool) || !$('modal').classList.contains('hidden')) return;
  if (typeof gesture !== 'undefined' && gesture && gesture.type === 'pinch') return;
  const z = cam.z, w = worldAt(hoverPt.x, hoverPt.y), x0 = Math.floor(w.x), y0 = Math.floor(w.y);
  const first = previewState(x0, y0), unmark = first === 'del';
  const col = tool === 'dig' ? [255, 196, 90] : tool === 'fill' ? [120, 220, 255] : tool === 'erase' ? [255, 110, 110] : tool === 'dye' ? dyeRGB(dyePick.c) : (() => { const c = (ROOMS[roomType] || {}).col || '#ffd166'; return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; })();
  const pulse = 0.75 + Math.sin(performance.now() / 260) * 0.25;
  ctx.save(); ctx.lineWidth = 2;
  for (let j = 0; j < brush; j++) for (let i = 0; i < brush; i++) {
    const x = x0 + i, y = y0 + j, st = previewState(x, y), sx = wsx(x), sy = wsy(y);
    // the first square sets the stroke: starting on a marked square unmarks, so show that
    const show = unmark ? st === 'del' : st === 'ok' || st === 'no' || (tool !== 'erase' && st !== 'del' && st !== 'none');
    if (!show) { ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.setLineDash([2, 3]); ctx.strokeRect(sx + 1.5, sy + 1.5, z - 3, z - 3); continue; }
    if (st === 'no') { ctx.setLineDash([]); ctx.strokeStyle = 'rgba(255,90,90,.85)'; ctx.strokeRect(sx + 1.5, sy + 1.5, z - 3, z - 3); ctx.beginPath(); ctx.moveTo(sx + z * 0.28, sy + z * 0.28); ctx.lineTo(sx + z * 0.72, sy + z * 0.72); ctx.moveTo(sx + z * 0.72, sy + z * 0.28); ctx.lineTo(sx + z * 0.28, sy + z * 0.72); ctx.stroke(); continue; }
    const c = unmark || tool === 'erase' ? [255, 110, 110] : col;
    ctx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${(0.22 * pulse).toFixed(2)})`; ctx.beginPath(); ctx.roundRect(sx + 1, sy + 1, z - 2, z - 2, z * 0.18); ctx.fill();
    ctx.setLineDash(unmark ? [4, 3] : []); ctx.strokeStyle = `rgba(${c[0]},${c[1]},${c[2]},.95)`; ctx.beginPath(); ctx.roundRect(sx + 1.5, sy + 1.5, z - 3, z - 3, z * 0.18); ctx.stroke();
    if (unmark && z >= 14) { ctx.setLineDash([]); ctx.beginPath(); ctx.moveTo(sx + z * 0.32, sy + z / 2); ctx.lineTo(sx + z * 0.68, sy + z / 2); ctx.stroke(); }
  }
  if (tool === 'room' && typeof roomAdvice === 'function') { const ad = roomAdvice(roomType); if (ad) { const txt = (ROOMS[roomType].name) + ': ' + ad.have + ' of ~' + ad.want + ' spaces', sx = wsx(x0 + brush) + 8, sy = wsy(y0) + 2;
    ctx.font = '700 12px Nunito, sans-serif'; const w = ctx.measureText(txt).width + 14; ctx.setLineDash([]); ctx.fillStyle = 'rgba(20,13,8,.85)'; ctx.beginPath(); ctx.roundRect(sx, sy, w, 22, 8); ctx.fill(); ctx.fillStyle = ad.col; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(txt, sx + 7, sy + 11.5); } }
  ctx.restore();
}

// Rally tool: every soldier glows so you can watch them move in; those heading for the flag trail a dotted line to it,
// and soldiers off screen show as arrows at the edge
function drawSoldierMarks() {
  const z = cam.z, pu = 0.5 + 0.5 * Math.sin(performance.now() / 220), sol = S.ants.filter(a => !a.dead && (a.caste === 'soldier' || a.caste === 'major'));
  sqInit(); const sel = sqIds(), fpos = S.squads.map(sq => { const f = sq.flag; if (!f) return null; const fl = f.on !== undefined ? S.ents.find(e => e.id === f.on && !e.dead) : null; return fl ? [fl._sx ?? wsx(fl.px + 0.5), fl._sy ?? wsy(fl.py + 0.5)] : [wsx(f.x + 0.5), wsy(f.y + 0.5)]; });
  ctx.save(); const off = { l: 0, r: 0, t: 0, b: 0 }, offA = { l: [], r: [], t: [], b: [] };
  for (const a of sol) {
    const x = wsx(a.px + 0.5), y = wsy(a.py + 0.5);
    if (x < -10 || x > CW + 10 || y < -10 || y > CHh + 10) { const sd = x < 0 ? 'l' : x > CW ? 'r' : y < 0 ? 't' : 'b'; off[sd]++; offA[sd].push(a); continue; }
    const sq = sqOf(a), SC = SQUADS[sq], mine = sel.includes(sq), fp = fpos[sq], going = fp && /rally|marked/i.test(a.goal || ''), fx = fp ? fp[0] : 0, fy = fp ? fp[1] : 0;
    ctx.globalAlpha = mine ? 1 : 0.35;
    if (going) { ctx.strokeStyle = `rgba(${SC.rgb},.5)`; ctx.lineWidth = 1.5; ctx.setLineDash([3, 5]); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(fx, fy); ctx.stroke(); ctx.setLineDash([]); }
    const r = Math.max(7, z * 0.72) * (a.caste === 'major' ? 1.4 : 1), gy = y + r * 0.42, rx = r * 1.05, ry = r * 0.34, rot = performance.now() / 900;
    // RTS-style selection: a flat ellipse on the ground under the soldier, drawn as four turning corner brackets
    ctx.fillStyle = `rgba(${SC.rgb},.14)`; ctx.beginPath(); ctx.ellipse(x, gy, rx, ry, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = 3.2; ctx.lineCap = 'round'; for (let q = 0; q < 4; q++) { const a0 = rot + q * Math.PI / 2; ctx.beginPath(); ctx.ellipse(x, gy, rx, ry, 0, a0, a0 + 0.75); ctx.stroke(); }
    ctx.strokeStyle = `rgba(${SC.rgb},${(0.8 + pu * 0.2).toFixed(2)})`; ctx.lineWidth = 1.8; for (let q = 0; q < 4; q++) { const a0 = rot + q * Math.PI / 2; ctx.beginPath(); ctx.ellipse(x, gy, rx, ry, 0, a0, a0 + 0.75); ctx.stroke(); }
    // a little squad pennant above, waving
    const s = Math.max(4, z * 0.2), px = x - s * 0.3, top = y - r - s * 1.6 + Math.sin(performance.now() / 300 + a.id) * 1.2, wv = Math.sin(performance.now() / 160 + a.id);
    ctx.strokeStyle = '#2a1a0e'; ctx.lineWidth = Math.max(1.2, s * 0.18); ctx.beginPath(); ctx.moveTo(px, top + s * 1.7); ctx.lineTo(px, top); ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.beginPath(); ctx.moveTo(px, top - 0.5); ctx.quadraticCurveTo(px + s * 0.9, top + s * 0.1 + wv * s * 0.12, px + s * 1.8, top + s * 0.45 + wv * s * 0.2); ctx.quadraticCurveTo(px + s * 0.9, top + s * 0.75 + wv * s * 0.12, px, top + s * 1.0 + 0.5); ctx.fill();
    ctx.fillStyle = SC.c; ctx.beginPath(); ctx.moveTo(px, top); ctx.quadraticCurveTo(px + s * 0.9, top + s * 0.1 + wv * s * 0.12, px + s * 1.7, top + s * 0.45 + wv * s * 0.2); ctx.quadraticCurveTo(px + s * 0.9, top + s * 0.72 + wv * s * 0.12, px, top + s * 0.95); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.moveTo(px, top); ctx.quadraticCurveTo(px + s * 0.8, top + s * 0.1 + wv * s * 0.12, px + s * 1.5, top + s * 0.4 + wv * s * 0.2); ctx.lineTo(px, top + s * 0.3); ctx.fill();
    ctx.fillStyle = '#f2c26a'; ctx.beginPath(); ctx.arc(px, top, Math.max(1.2, s * 0.16), 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;
  }
  // arrows at the screen edge for soldiers out of view: tap one to fly the camera to them
  const hp = typeof hoverPt !== 'undefined' ? hoverPt : null, now = performance.now(); window._offArrows = [];
  const arrow = (x, y, ang, n, list) => {
    let near = list[0], bd = 1e9; for (const a of list) { const d = Math.hypot(a.px - cam.x, a.py - cam.y); if (d < bd) { bd = d; near = a; } }
    const SC = SQUADS[sqOf(near)] || SQUADS[0], hov = hp && Math.hypot(hp.x - x, hp.y - y) < 20, r = hov ? 17 : 15, ring = (now / 1100) % 1;
    window._offArrows.push({ x, y, ant: near, n });
    ctx.save(); ctx.translate(x, y);
    ctx.globalAlpha = (1 - ring) * 0.55; ctx.strokeStyle = SC.c; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, r + ring * 12, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; // soft pulse
    const bg = ctx.createRadialGradient(-4, -5, 2, 0, 0, r); bg.addColorStop(0, hov ? '#4a3524' : '#3a281a'); bg.addColorStop(1, 'rgba(20,13,8,.92)');
    ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill(); ctx.strokeStyle = SC.c; ctx.lineWidth = hov ? 3 : 2; ctx.stroke();
    ctx.rotate(ang); const nudge = Math.sin(now / 260) * 1.5; ctx.fillStyle = SC.c; ctx.beginPath(); ctx.moveTo(r - 4 + nudge, 0); ctx.lineTo(r - 11 + nudge, -6); ctx.lineTo(r - 11 + nudge, 6); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#fff3e6'; ctx.font = '800 12px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(n, x - Math.cos(ang) * 4, y - Math.sin(ang) * 4);
    if (hov) { const txt = 'Show ' + (n === 1 ? 'this soldier' : 'these ' + n + ' soldiers'); ctx.font = '700 12px Nunito, sans-serif'; const tw = ctx.measureText(txt).width + 16, tx = clamp(x - tw / 2, 6, CW - tw - 6), ty = y + (ang === Math.PI / 2 ? -46 : 24);
      ctx.fillStyle = 'rgba(20,13,8,.9)'; ctx.beginPath(); ctx.roundRect(tx, ty, tw, 22, 8); ctx.fill(); ctx.strokeStyle = SC.c; ctx.lineWidth = 1; ctx.stroke(); ctx.fillStyle = '#ffe9d6'; ctx.fillText(txt, tx + tw / 2, ty + 11.5); }
  };
  if (off.l) arrow(24, CHh / 2, Math.PI, off.l, offA.l); if (off.r) arrow(CW - 24, CHh / 2, 0, off.r, offA.r); if (off.t) arrow(CW / 2, 150, -Math.PI / 2, off.t, offA.t); if (off.b) arrow(CW / 2, CHh - 110, Math.PI / 2, off.b, offA.b);
  ctx.restore();
}
// Rally tool: pointing at an animal shows the flag will ride on it; elsewhere a ghost flag
function drawFlagPreview() {
  const z = cam.z, w = worldAt(hoverPt.x, hoverPt.y), c = typeof creatureAtPoint === 'function' ? creatureAtPoint(w.x, w.y) : null;
  ctx.save();
  if (c) { const cx = c._sx ?? wsx(c.px + 0.5), cy = c._sy ?? wsy(c.py + 0.5), rr = (c._sr || z * (0.6 + csz(c) * 0.4)) * 1.2, on = (sqInit(), sqIds().some(j => S.squads[j].flag && S.squads[j].flag.on === c.id));
    ctx.strokeStyle = `rgba(${(SQUADS[S.sqSel] || SQUADS[0]).rgb},.9)`; ctx.lineWidth = 2; ctx.setLineDash([6, 4]); ctx.beginPath(); ctx.arc(cx, cy, rr, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    const txt = on ? 'Take the flag off the ' + c.def.name.toLowerCase() : (c.def.hostile ? 'Attack the ' : 'Hunt the ') + c.def.name.toLowerCase() + (typeof matchupWord === 'function' ? ' · ' + matchupWord(S.sqSel, c) : '');
    ctx.font = '700 12px Nunito, sans-serif'; const tw = ctx.measureText(txt).width + 16; ctx.fillStyle = 'rgba(20,13,8,.88)'; ctx.beginPath(); ctx.roundRect(cx - tw / 2, cy - rr - 30, tw, 22, 8); ctx.fill(); ctx.strokeStyle = `rgba(${(SQUADS[S.sqSel] || SQUADS[0]).rgb},.8)`; ctx.lineWidth = 1; ctx.stroke(); ctx.fillStyle = '#ffd5cf'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, cx, cy - rr - 18.5); }
  else { const x = Math.floor(w.x), y = Math.floor(w.y), fx = wsx(x + 0.5), fy = wsy(y + 1); ctx.globalAlpha = 0.5; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx, fy - z * 2); ctx.stroke(); ctx.fillStyle = (SQUADS[S.sqSel] || SQUADS[0]).c; ctx.beginPath(); ctx.moveTo(fx, fy - z * 2); ctx.lineTo(fx + z * 1.1, fy - z * 1.6); ctx.lineTo(fx, fy - z * 1.2); ctx.fill(); }
  ctx.restore();
}
// Build tool: a ghost of the building where it will actually go (chimneys and dew collectors snap to the ground),
// green when it can go there, red with the reason when it can't, and the cost
function buildPlan(x, y) {
  const s = landTop(x), tt = getT(x, y), t = S.tot || {}, food = (t.s || 0) + (t.p || 0) + (t.e || 0) + (t.f || 0);
  const cost = (n, nm) => food < n ? 'Needs ' + n + ' food (you have ' + food + ')' : null;
  const bt = buildType, nm = bt.startsWith('decor:') ? ((DECOR[bt.slice(6)] || [])[0] || 'Decoration') : (BUILDS[bt] || [''])[0];
  const P = (box, why, price, shape) => ({ box, ok: !why, why, label: nm + (price ? ' · ' + price + ' food' : ''), shape });
  if (bt === 'chimney') return P([x - 0.45, s - 2.35, 1.9, 2.35], s >= WL ? 'Pick dry ground' : S.chimneys.some(c => Math.abs(c.x - x) < 6) ? 'Too close to another chimney' : cost(6), 6, 'chimney');
  if (bt === 'dew') return P([x - 0.65, s - 2.3, 2.3, 2.3], s >= WL ? 'Pick dry ground' : cost(8), 8, 'dew');
  if (bt === 'thatch') { let m = 0; for (let dx = -4; dx <= 4; dx++) m += S.mounds[x + dx] || 0; return P([x - 1.6, s - 2.6, 4.2, 2.8], !m ? 'Point at an ant hill' : thatchAt(x) ? 'This hill already has one' : cost(12), 12, 'dome'); }
  if (bt === 'beacon') return P([x, s - 3.2, 1, 3.2], y >= s ? 'Place it above ground' : null, 0, 'plume');
  if (bt === 'gate') { const sp = gateSpan(x, y), xs = (sp || [K(x, y)]).map(KX), ys = (sp || [K(x, y)]).map(KY), bx = Math.min(...xs), by = Math.min(...ys); return P([bx, by, Math.max(...xs) - bx + 1, Math.max(...ys) - by + 1], tt !== T.AIR && tt !== T.WATER ? 'Point at an open tunnel' : !sp ? 'Too wide: 3 ants at most' : S.gates.has(K(x, y)) ? 'Already a gate here' : cost(4), 4, 'ring'); }
  if (bt === 'wheel') return P([x - 0.35, y - 0.35, 1.7, 1.7], !openTile(x, y) && tt !== T.WATER ? 'Pick an open spot' : S.wheels.length >= 8 ? 'You have 8 wheels already' : S.wheels.some(w => Math.abs(w.x - x) < 2 && Math.abs(w.y - y) < 2) ? 'Too close to another wheel' : cost(6), 6, 'ring');
  if (bt === 'sat') { const hx = S.home.x; return P([x - 2, s - 1, 5, 4], Math.abs(x - hx) < 24 ? 'At least 24 steps from home' : Math.abs(x - hx) > 170 ? 'Too far from home' : s >= WL ? 'Pick dry ground' : S.sats.some(o => Math.abs(o.x - x) < 20) ? 'Too close to another satellite nest' : S.sats.length >= 4 ? 'You have 4 already' : cost(25), 25, 'box'); }
  if (bt.startsWith('decor:')) { let yy = y; while (yy < y + 30 && !solid(x, yy + 1)) yy++; return P([x, yy, 1, 1], tt !== T.AIR ? 'Pick an open spot' : null, 0, 'box'); }
  if (bt === 'hotel') { const hs = (S.x50 && S.x50.hotels) || []; return P([x - 0.6, s - 2.2, 2.2, 2.2], s >= WL - 1 || getT(x, s - 1) !== T.AIR ? 'Pick dry, open ground' : hs.some(h => Math.abs(h.x - x) < 20) ? 'Too close to another bug hotel' : cost(10), 10, 'box'); }
  if (bt === 'leafnest') { const sp = leafSpot(x, y); return P(sp ? [sp.x - 1, sp.y - 1, 3, 2] : [x, y, 1, 1], !sp ? 'Point at leaves high in a tree' : (S.leafNests || []).some(n => Math.abs(n.x - sp.x) < 8 && Math.abs(n.y - sp.y) < 8) ? 'Too close to another leaf nest' : cost(15), 15, 'dome'); }
  return null; // painted builds (highways, lifts, pebbles, bridges, awnings, remove) use squares
}
function paintOK(x, y) {
  const t = getT(x, y), bt = buildType;
  if (bt === 'rm') return 'del';
  if (bt === 'pebble') return t === T.AIR ? 'ok' : 'no'; if (bt === 'carton') return (t === T.AIR || t === T.WATER) && kit().paste >= 1 ? 'ok' : 'no';
  if (bt === 'bridge') return t === T.AIR || t === T.WATER ? 'ok' : 'no';
  if (bt === 'awning') return t === T.AIR && y < surf(x) ? 'ok' : 'no';
  return openTile(x, y) || t === T.WATER ? 'ok' : 'no';
}
function drawBuildPreview() {
  const z = cam.z, w = worldAt(hoverPt.x, hoverPt.y), x = Math.floor(w.x), y = Math.floor(w.y), pulse = 0.75 + Math.sin(performance.now() / 260) * 0.25;
  ctx.save(); ctx.lineWidth = 2;
  const plan = buildPlan(x, y);
  if (!plan) {
    for (let j = 0; j < brush; j++) for (let i = 0; i < brush; i++) { const st = paintOK(x + i, y + j), sx = wsx(x + i), sy = wsy(y + j), c = st === 'ok' ? [255, 196, 90] : [255, 100, 90];
      ctx.fillStyle = `rgba(${c},${(0.2 * pulse).toFixed(2)})`; ctx.strokeStyle = `rgba(${c},.9)`; ctx.setLineDash(st === 'del' ? [4, 3] : []);
      ctx.beginPath(); ctx.roundRect(sx + 1.5, sy + 1.5, z - 3, z - 3, z * 0.18); ctx.fill(); ctx.stroke(); }
    ctx.restore(); return;
  }
  const [bx, by, bw, bh] = plan.box, c = plan.ok ? [130, 230, 120] : [255, 100, 90], X = wsx(bx), Y = wsy(by), Wd = bw * z, Ht = bh * z;
  ctx.fillStyle = `rgba(${c},${(0.16 * pulse).toFixed(2)})`; ctx.strokeStyle = `rgba(${c},.9)`; ctx.setLineDash([6, 4]);
  ctx.beginPath(); ctx.roundRect(X, Y, Wd, Ht, Math.min(10, z * 0.25)); ctx.fill(); ctx.stroke(); ctx.setLineDash([]);
  // a faint silhouette of the building itself
  ctx.fillStyle = `rgba(${c},${(0.35 * pulse).toFixed(2)})`; ctx.beginPath(); const mx = X + Wd / 2, base = Y + Ht;
  if (plan.shape === 'chimney') { ctx.moveTo(mx - z * 0.9, base); ctx.lineTo(mx - z * 0.45, base - z * 2.2); ctx.lineTo(mx + z * 0.45, base - z * 2.2); ctx.lineTo(mx + z * 0.9, base); }
  else if (plan.shape === 'dew') { ctx.moveTo(mx - z * 1.1, base - z * 2.2); ctx.quadraticCurveTo(mx, base - z * 1.2, mx + z * 1.1, base - z * 2.2); ctx.quadraticCurveTo(mx, base - z * 1.7, mx - z * 1.1, base - z * 2.2); ctx.rect(mx - z * 0.06, base - z * 1.6, z * 0.12, z * 1.6); }
  else if (plan.shape === 'dome') ctx.ellipse(mx, base, Wd / 2, Ht * 0.9, 0, Math.PI, 0);
  else if (plan.shape === 'plume') { ctx.arc(mx, base - z * 2.2, z * 0.45, 0, 7); ctx.rect(mx - z * 0.04, base - z * 1.4, z * 0.08, z * 1.4); }
  else if (plan.shape === 'ring') ctx.arc(mx, Y + Ht / 2, Math.min(Wd, Ht) * 0.4, 0, 7);
  ctx.fill();
  if (plan.box[1] + plan.box[3] !== y + 1 && Math.abs(by + bh - (y + 0.5)) > 1.2) { ctx.strokeStyle = `rgba(${c},.5)`; ctx.setLineDash([2, 4]); ctx.beginPath(); ctx.moveTo(wsx(w.x), wsy(w.y)); ctx.lineTo(mx, base); ctx.stroke(); ctx.setLineDash([]); } // it snaps to here
  const txt = plan.ok ? plan.label : plan.why; ctx.font = '700 12px Nunito, sans-serif'; const tw = ctx.measureText(txt).width + 16, lx = mx - tw / 2, ly = Y - 30;
  ctx.fillStyle = 'rgba(20,13,8,.88)'; ctx.beginPath(); ctx.roundRect(lx, ly, tw, 22, 8); ctx.fill(); ctx.strokeStyle = `rgba(${c},.8)`; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = plan.ok ? '#f6ecdc' : '#ffb0a4'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, mx, ly + 11.5);
  ctx.restore();
}

// when bushes lose their leaves (late autumn) or leaf out again (spring), their climbable leaf tiles follow,
// and any ant left standing on bare air drops to the ground
function bushLeafCheck() {
  const bare = bushBareNow(); if (W.bushBare === undefined) { W.bushBare = bare; return; } if (W.bushBare === bare) return; W.bushBare = bare;
  let x0 = 1e9, x1 = -1e9; for (const k of W.chunks.keys()) { const cx = Math.floor(k / 131072) - 65536; if (isFinite(cx)) { x0 = Math.min(x0, cx * CH); x1 = Math.max(x1, cx * CH + CH); } }
  if (x0 > x1) return;
  for (const j of bushSlots(x0, x1)) { const b = bushInfo(j); if (b) retileBush(b); }
  for (const g of treeSlots(x0, x1)) { const t = treeInfo(g); if (!t || t.sp === 'pine' || (TREE_SP[t.sp] && TREE_SP[t.sp].ever)) continue; // leafy crowns come and go with the season
    const tx0 = Math.floor(t.cx - t.rx * 1.5 - 6), tx1 = Math.ceil(t.cx + t.rx * 1.5 + 6), ty0 = Math.floor(t.s - t.H - t.ry * 1.6 - 1), ty1 = t.s;
    for (let y = ty0; y <= ty1; y++) for (let x = tx0; x <= tx1; x++) { const cx = Math.floor(x / CH), cy = Math.floor(y / CH), c = W.chunks.get(ckey(cx, cy)); if (!c || W.mods.has(K(x, y))) continue; const i = (y - cy * CH) * CH + (x - cx * CH), v = c.t[i]; if (v !== T.AIR && v !== T.LEAF) continue; const nv = gen(x, y); if (nv !== v && (nv === T.AIR || nv === T.LEAF)) { c.t[i] = nv; markTile(x, y); } } }
  foodGravity();
  for (const a of S.ants) { if (a.falling || a.flying || a.caste === 'queen' || a.y >= surf(a.x)) continue;
    const here = tAt(a.x, a.y), below = tAt(a.x, a.y + 1);
    if (here === T.AIR && !SOLID[below] && below !== T.LEAF && below !== T.WOOD && below !== T.WATER) antFall(a, R() < 0.5 ? -1 : 1, 'Fell as the bush lost its leaves'); }
}

// ---------- movable panels and interface style ----------
// drag the minimap, goals, colony card, resource bar, speed buttons or the info panel anywhere; positions are remembered.
// A press that moves less than a few pixels is still an ordinary tap, so buttons and the goals toggle keep working.
const UILAY = { pos: {}, opt: { size: 'normal', style: 'glass', op: 64, lock: false } };
try { Object.assign(UILAY, JSON.parse(localStorage.getItem('uf_layout') || '{}')); UILAY.opt = Object.assign({ size: 'normal', style: 'glass', op: 64, lock: false }, UILAY.opt || {}); UILAY.pos = UILAY.pos || {}; } catch (e) {}
if ((UILAY.v || 0) < 2) { delete UILAY.pos.minimap; delete UILAY.pos.goals; UILAY.v = 2; try { localStorage.setItem('uf_layout', JSON.stringify(UILAY)); } catch (e) {} }
if (IDEAS.set.bigtext && UILAY.opt.size === 'normal' && !UILAY.opt.sizeSet) UILAY.opt.size = 'large';
const MOVABLE = ['minimap', 'goals', 'clock', 'chips', 'speed', 'inspect'];
function saveLayout() { try { localStorage.setItem('uf_layout', JSON.stringify(UILAY)); } catch (e) {} }
// on a phone the panels have fixed places: a swipe there means scrolling the bar, not moving the panel
const pinnedUI = () => document.body.classList.contains('ph');
function placePanel(id) {
  const el = $(id), p = pinnedUI() ? null : UILAY.pos[id]; if (!el) return;
  if (!p) { el.classList.remove('moved'); el.style.left = el.style.top = el.style.right = el.style.bottom = ''; if (id !== 'goals') el.style.position = ''; return; }
  const w = (el.offsetWidth || 120) * (UILAY.z || 1), h = (el.offsetHeight || 40) * (UILAY.z || 1), x = clamp(p.x, 0, Math.max(0, innerWidth - Math.min(w, innerWidth))), y = clamp(p.y, 0, Math.max(0, innerHeight - Math.min(h, 60)));
  const zz = UILAY.z || 1; el.classList.add('moved'); el.style.position = 'fixed'; el.style.left = (x / zz) + 'px'; el.style.top = (y / zz) + 'px'; el.style.right = 'auto'; el.style.bottom = 'auto';
}
function applyLayout() { for (const id of MOVABLE) placePanel(id); }
const UI_STYLES = { glass: [22, 15, 10, 'rgba(255,220,170,.15)'], soil: [58, 38, 24, 'rgba(255,200,140,.28)'], leaf: [20, 44, 24, 'rgba(170,240,160,.25)'], midnight: [10, 14, 30, 'rgba(160,190,255,.22)'], ember: [52, 20, 14, 'rgba(255,160,110,.28)'] };
function applyUIStyle() {
  const o = UILAY.opt, st = UI_STYLES[o.style] || UI_STYLES.glass, a = clamp(o.op, 30, 100) / 100, r = document.documentElement.style;
  r.setProperty('--glass', `rgba(${st[0]},${st[1]},${st[2]},${a.toFixed(2)})`); r.setProperty('--glass2', `rgba(${st[0] + 8},${st[1] + 6},${st[2] + 4},${Math.min(1, a + 0.29).toFixed(2)})`); r.setProperty('--line', st[3]);
  const z = { small: 0.86, normal: 1, large: 1.14, xl: 1.3 }[o.size] || 1;
  document.documentElement.classList.toggle('bigtext', ideaOn('bigtext', false));
  UILAY.z = z; for (const id of ['clock', 'chips', 'speed', 'goals', 'minimap', 'inspect', 'side', 'toasts']) { const el = $(id); if (el) el.style.zoom = z === 1 ? '' : z; }
  document.documentElement.classList.toggle('uilock', !!o.lock);
  applyLayout();
}
function uiOpt(k, v) { UILAY.opt[k] = v; if (k === 'size') UILAY.opt.sizeSet = 1; saveLayout(); applyUIStyle(); }
function resetLayout() { UILAY.pos = {}; saveLayout(); applyLayout(); toast('Panels are back in their usual places.', 'good'); }
(() => {
  let d = null;
  const skip = t => t.closest('button, input, select, textarea, a, .chip[role=button], .stat[role=button], #scoreChip, .bar');
  addEventListener('pointerdown', e => {
    if (UILAY.opt.lock || e.button !== 0) return;
    const el = MOVABLE.map(id => $(id)).find(p => p && p.contains(e.target)); if (!el || el.classList.contains('hidden')) return;
    if (el.id !== 'minimap' && skip(e.target)) return;
    const r = el.getBoundingClientRect(); d = { el, id: el.id, sx: e.clientX, sy: e.clientY, ox: r.left, oy: r.top, moved: false, ev: e };
  }, true);
  addEventListener('pointermove', e => {
    if (!d) return; if (pinnedUI()) { if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 7) d = null; return; } const dx = e.clientX - d.sx, dy = e.clientY - d.sy;
    if (!d.moved && Math.hypot(dx, dy) < 7) return;
    if (!d.moved) { d.moved = true; d.el.classList.add('dragging'); }
    UILAY.pos[d.id] = { x: d.ox + dx, y: d.oy + dy }; placePanel(d.id); e.preventDefault();
  }, true);
  addEventListener('pointerup', e => {
    if (!d) return; const was = d; d = null;
    if (was.moved) { was.el.classList.remove('dragging'); saveLayout(); const stop = ev => { ev.stopPropagation(); ev.preventDefault(); removeEventListener('click', stop, true); }; addEventListener('click', stop, true); setTimeout(() => removeEventListener('click', stop, true), 50); }
    else if (was.id === 'minimap') minimapTap(was.ev);
  }, true);
  addEventListener('pointercancel', () => { if (d) { d.el.classList.remove('dragging'); if (d.moved) saveLayout(); d = null; } }, true); // the browser took the finger over to scroll
  addEventListener('resize', () => applyLayout());
  { let was = null; new MutationObserver(() => { const n = pinnedUI(); if (n !== was) { was = n; applyLayout(); } }).observe(document.body, { attributes: true, attributeFilter: ['class'] }); }
  setTimeout(applyUIStyle, 0);
})();
function interfaceHTML() {
  const o = UILAY.opt, sel = (k, opts) => `<select onchange="uiOpt('${k}', this.value)" style="font:inherit;padding:4px 8px;border-radius:8px;background:var(--tile2);color:var(--txt);border:1px solid var(--line)">${opts.map(([v, l]) => `<option value="${v}" ${o[k] === v ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
  const row = (l, c) => `<label style="display:flex;gap:10px;align-items:center;justify-content:space-between;font-size:15px;margin:6px 0">${l}${c}</label>`;
  return `<h3>Interface</h3>${row('Panel size', sel('size', [['small', 'Small'], ['normal', 'Normal'], ['large', 'Large'], ['xl', 'Extra large']]))}${row('Panel style', sel('style', [['glass', 'Glass'], ['soil', 'Soil'], ['leaf', 'Leaf'], ['midnight', 'Midnight'], ['ember', 'Ember']]))}
    ${row('How solid panels look', `<input type="range" min="30" max="100" value="${o.op}" oninput="uiOpt('op', +this.value)" style="width:150px">`)}
    <label style="display:flex;gap:8px;align-items:center;font-size:15px;margin:4px 0"><input type="checkbox" ${o.lock ? 'checked' : ''} onchange="uiOpt('lock', this.checked)"> Lock panels in place</label>
    <p style="font-size:13px;opacity:.8;margin:4px 0">Drag the minimap, goals, colony card, resource bar, speed buttons or the info panel to move them.</p>
    <div class="row2"><button class="btn ghost" onclick="resetLayout()">Put panels back</button></div>`;
}

// ---------- collect a curiosity on purpose: the nearest free worker walks over and picks it up ----------
function collectCurio(x, y) {
  const o = curiosIn(x - 1, x + 1, y - 1, y + 1).find(c => c.x === x && c.y === y); if (!o) return;
  if ((S.curioGot || []).includes(o.k)) { toast('That one is already in your collection.'); return; }
  const free = S.ants.filter(a => a.caste === 'worker' && !a.dead && !a.carry && !(typeof antBusy === 'function' && antBusy(a))).sort((a, b) => dist(a.x, a.y, x, y) - dist(b.x, b.y, x, y));
  for (const a of free.slice(0, 6)) if (goTo(a, (gx, gy) => bigNear(o, { x: gx, y: gy }, 1), null, 12000)) { a.goal = 'Fetching the ' + o.c.name.toLowerCase(); S.fetch = { k: o.k, x, y, id: a.id, t: S.t }; inspect(null); toast(antName(a) + ' is on the way to get the ' + o.c.name.toLowerCase() + '.', 'fact', undefined, a); return; }
  toast('No worker can reach it right now. Dig a tunnel or path toward it first.', 'bad');
}
function fetchTick() {
  const f = S.fetch; if (!f) return;
  if ((S.curioGot || []).includes(f.k) || S.t - f.t > 120) { S.fetch = null; return; }
  const a = S.ants.find(b => b.id === f.id && !b.dead); if (!a) { S.fetch = null; return; }
  const fo = curiosIn(f.x, f.x, f.y, f.y).find(c => c.k === f.k); if (!fo) { S.fetch = null; return; } if (!a.path && !bigNear(fo, a) && !(typeof antBusy === 'function' && antBusy(a))) { if (goTo(a, (gx, gy) => bigNear(fo, { x: gx, y: gy }, 1), null, 12000)) a.goal = 'Fetching a curiosity'; }
}

// food left hanging in the air (on leaves that fell, or dropped mid-climb) drops to whatever is below it, so ants
// don't crowd under something they can never reach
function foodGravity() {
  // aphid herds cling to leaves and twigs; when the leaves fall (or are cut away) the aphids drop with them
  for (const e of S.ents) {
    if (e.dead || e.kind !== 'aphids') continue;
    const holds = (x, y) => { const tt = getT(x, y); return tt === T.LEAF || tt === T.WOOD || solid(x, y) || (S.stems && S.stems.has(K(x, y))); };
    let ok = holds(e.x, e.y); for (let d = 0; d < 8 && !ok; d++) ok = holds(e.x + N8[d][0], e.y + N8[d][1]);
    if (ok) continue;
    let y = e.y, n = 0; while (n++ < 80 && !solid(e.x, y + 1) && getT(e.x, y + 1) !== T.WATER && getT(e.x, y + 1) !== T.LEAF && getT(e.x, y + 1) !== T.WOOD) y++;
    if (getT(e.x, y + 1) === T.WATER) { e.dead = true; continue; } // into the pond: washed away
    if (y !== e.y) { e.fallFrom = e.y; e.y = y; if (e.py !== undefined) e.py = y; e._dc = null; if (winter()) e.amt = Math.min(e.amt, 1); if (!S.aphidFallTip && e.found) { S.aphidFallTip = 1; toast('The leaves fell, and the aphid herd fell with them.', '', 'aphid', e); } }
  }
  for (const e of S.ents) {
    if (e.dead || !e.food || e.kind === 'flower' || e.kind === 'aphids' || e.kind === 'tree' || e.kind === 'berries' || e.kind === 'nuts' || e.kind === 'haws') continue;
    if (e.y >= surf(e.x) && getT(e.x, e.y) === T.AIR && solid(e.x, e.y + 1)) continue;
    const below = getT(e.x, e.y + 1); if (solid(e.x, e.y + 1) || below === T.LEAF || below === T.WOOD || below === T.WATER || (S.stems && S.stems.has(K(e.x, e.y + 1)))) continue;
    let y = e.y, n = 0; while (n++ < 60 && !solid(e.x, y + 1) && getT(e.x, y + 1) !== T.WATER && getT(e.x, y + 1) !== T.LEAF) y++;
    if (y !== e.y) { e.y = y; if (e.py !== undefined) e.py = y; e._dc = null; S.roomsDirty = true; }
  }
}

// tapping an off-screen soldier arrow glides the camera to the nearest of those soldiers
function offArrowAt(sx, sy) { if (tool !== 'flag') return null; return (window._offArrows || []).find(o => Math.hypot(o.x - sx, o.y - sy) < 22) || null; }
function glideCam(x, y) { const x0 = cam.x, y0 = cam.y, t0 = performance.now(); S.follow = null;
  const step = () => { const u = Math.min(1, (performance.now() - t0) / 500), k = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; cam.x = x0 + (x - x0) * k; cam.y = y0 + (y - y0) * k; if (u < 1) requestAnimationFrame(step); }; step(); }
