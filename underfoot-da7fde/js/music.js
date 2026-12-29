// music.js — adaptive soundtrack. Two players crossfade between looping tracks chosen by what is
// happening (calm, weather, danger, trouble); a third plays short stingers over a ducked mix.
// Browsers only allow sound after the first tap or key press, so nothing plays before that.
'use strict';
const TRACK_NAMES = {
  'main-theme': 'Main Theme', 'sunny-surface': 'Sunny Surface', 'spring-morning': 'Spring Morning', 'cozy-nest': 'Cozy Nest',
  'night': 'Night', 'deep-caves': 'Deep Caves', 'rainstorm': 'Rainstorm', 'winter': 'Winter', 'danger-near': 'Danger Near',
  'raid': 'Raid', 'flood-emergency': 'Flood Emergency', 'colony-in-trouble': 'Colony in Trouble', 'game-over': 'Game Over',
  'goal-complete': 'Goal Complete', 'mating-flight': 'Mating Flight',
  'spring-bloom': 'Spring Bloom', 'summer-haze': 'Summer Haze', 'autumn-leaves': 'Autumn Leaves', 'winter-hush': 'Winter Hush',
  'wandering-trails': 'Wandering Trails', 'tunnel-hum': 'Tunnel Hum', 'starlit-meadow': 'Starlit Meadow', 'busy-colony': 'Busy Colony',
  'year-1': 'First Winters', 'year-2': 'The Colony Rises', 'year-3': 'Kingdom Below', 'year-4': 'Legend of the Meadow',
};
// the variety songs: once a calm song has played through, the next one comes from its pool (never the same one twice in a row)
const MUSIC_EXTRA = new Set(['spring-bloom', 'summer-haze', 'autumn-leaves', 'winter-hush', 'wandering-trails', 'tunnel-hum', 'starlit-meadow', 'busy-colony']);
function musicPool(base) {
  const sea = S && !S.demo ? season() : 0, big = S && !S.demo && S.ants && S.ants.length >= 25, seasonal = ['spring-bloom', 'summer-haze', 'autumn-leaves', 'winter-hush'][sea];
  const P = {
    'sunny-surface': ['sunny-surface', 'wandering-trails', seasonal, ...(big ? ['busy-colony'] : [])],
    'spring-morning': ['spring-morning', 'spring-bloom', 'wandering-trails'],
    'cozy-nest': ['cozy-nest', 'tunnel-hum', ...(big ? ['busy-colony'] : [])],
    'deep-caves': ['deep-caves', 'tunnel-hum'],
    'night': ['night', 'starlit-meadow'],
    'winter': ['winter', 'winter-hush'],
  }[base] || [base];
  return [...new Set(P)].filter(n => !MUSIC_EXTRA.has(n) || Music.have.has(n));
}
const PRIORITY = { raid: 90, 'flood-emergency': 85, 'colony-in-trouble': 80, 'danger-near': 70, 'mating-flight': 60, rainstorm: 50, winter: 40 };
const Music = { ctx: null, master: null, music: null, el: [], g: [], cur: -1, track: null, vol: 0.6, muted: false, started: false, lastSwitch: 0, sting: null, stingG: null, hold: null, have: new Set(), baseOf: {} };
// the variety songs shipped in the music folder (only these are ever chosen)
const MUSIC_HAVE = ['spring-bloom', 'summer-haze', 'autumn-leaves', 'winter-hush', 'wandering-trails', 'tunnel-hum', 'starlit-meadow', 'busy-colony'];
for (const n of MUSIC_HAVE) Music.have.add(n);

// Never take over the phone's sound: "ambient" tells it to play the game alongside whatever the player is already listening to.
// Not every browser has this, so on phones the songs also start switched off until the player asks for them.
try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch (e) { }
const isPhone = () => { try { return matchMedia('(pointer: coarse)').matches && !matchMedia('(any-hover: hover)').matches; } catch (e) { return false; } };
const musicOn = () => !Music.muted && Music.vol > 0;
function musicPrefs() { Music.muted = isPhone(); try { const p = JSON.parse(localStorage.getItem('underfoot-audio') || '{}'); if (typeof p.vol === 'number') Music.vol = p.vol; Music.muted = typeof p.muted === 'boolean' ? p.muted : isPhone(); Music.told = !!p.told; } catch (e) { } }
function saveMusicPrefs() { try { localStorage.setItem('underfoot-audio', JSON.stringify({ vol: Music.vol, muted: Music.muted, told: true })); } catch (e) { } }
function applyVolume() {
  const b = document.getElementById('bSound'); if (b) { b.classList.toggle('on', musicOn()); b.querySelector('span').textContent = musicOn() ? 'Sound' : 'Muted'; }
  if (musicOn() && !Music.started && Music.tapped) musicStart();
  if (!Music.master) return;
  const t = Music.ctx.currentTime;
  Music.master.gain.cancelScheduledValues(t); Music.master.gain.setTargetAtTime(musicOn() ? Music.vol : 0, t, 0.08);
  clearTimeout(Music.offT); if (musicOn()) musicWake(); else Music.offT = setTimeout(musicSleep, 400);
}
// off means off: a song playing at zero volume would still hold the phone's sound
function musicSleep() { if (!Music.ctx) return; for (const el of [...Music.el, Music.sting]) el.pause(); Music.ctx.suspend().catch(() => {}); }
function musicWake() {
  if (!Music.ctx || !musicOn() || document.hidden) return;
  if (Music.ctx.state !== 'running') Music.ctx.resume().catch(() => {}); // a phone call or another app can leave it "interrupted"
  const el = Music.el[Music.cur]; if (el && Music.track && el.paused && !el.ended) el.play().catch(() => {});
}
function musicInit() {
  musicPrefs();
  const unlock = () => { Music.tapped = true; if (!musicOn()) return; if (Music.started) musicWake(); else musicStart(); };
  addEventListener('pointerdown', unlock, true); addEventListener('click', unlock, true); addEventListener('keydown', unlock, true);
  const away = () => { musicSleep(); if (typeof SFX !== 'undefined' && SFX.ctx) SFX.ctx.suspend().catch(() => {}); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) away(); else { musicWake(); if (typeof SFX !== 'undefined' && SFX.ctx && ideaOn('sfx')) SFX.ctx.resume().catch(() => {}); } });
  addEventListener('pagehide', away);
  applyVolume();
}
function musicStart() {
  if (Music.started || !musicOn()) return;
  try { Music.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  const c = Music.ctx;
  Music.master = c.createGain(); Music.master.gain.value = Music.vol; Music.master.connect(c.destination);
  Music.music = c.createGain(); Music.music.connect(Music.master);
  for (let i = 0; i < 2; i++) {
    const el = new Audio(); el.loop = true; el.preload = 'auto';
    const g = c.createGain(); g.gain.value = 0;
    c.createMediaElementSource(el).connect(g); g.connect(Music.music);
    Music.el.push(el); Music.g.push(g);
  }
  Music.sting = new Audio(); Music.stingG = c.createGain(); c.createMediaElementSource(Music.sting).connect(Music.stingG); Music.stingG.connect(Music.master);
  Music.sting.onended = () => { const t = c.currentTime; Music.music.gain.cancelScheduledValues(t); Music.music.gain.setTargetAtTime(1, t, 0.6); };
  Music.started = true;
  c.resume().catch(() => {});
  musicUpdate(true);
}
function playTrack(name, fade = 2.5) {
  if (!Music.started || !musicOn() || document.hidden || Music.track === name) return;
  const c = Music.ctx, t = c.currentTime, nxt = Music.cur === 0 ? 1 : 0, old = Music.cur;
  const el = Music.el[nxt];
  el.src = 'music/' + name + '.mp3'; el.currentTime = 0; el.loop = name !== 'game-over' && name !== Music.year; el.onended = name === Music.year ? () => { if (Music.year === name) { Music.year = null; Music.lastSwitch = -1e9; musicUpdate(true); } } : null;
  el.play().catch(() => {});
  const gn = Music.g[nxt].gain; gn.cancelScheduledValues(t); gn.setValueAtTime(0, t); gn.linearRampToValueAtTime(1, t + fade);
  if (old >= 0) {
    const go = Music.g[old].gain; go.cancelScheduledValues(t); go.setValueAtTime(go.value, t); go.linearRampToValueAtTime(0, t + fade);
    const oel = Music.el[old];
    setTimeout(() => { if (Music.cur !== old) oel.pause(); }, fade * 1000 + 150);
  }
  Music.cur = nxt; Music.track = name; Music.lastSwitch = performance.now();
}
function stopMusic(fade = 1.5) {
  if (!Music.started || Music.cur < 0) return;
  const t = Music.ctx.currentTime, g = Music.g[Music.cur].gain, el = Music.el[Music.cur], idx = Music.cur;
  g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + fade);
  setTimeout(() => { if (Music.cur === idx) el.pause(); }, fade * 1000 + 150);
  Music.track = null;
}
// a short piece over the music, which dips while it plays
function playSting(name) {
  if (!Music.started || !musicOn() || document.hidden) return;
  Music.stingT = performance.now(); const t = Music.ctx.currentTime;
  Music.music.gain.cancelScheduledValues(t); Music.music.gain.setTargetAtTime(0.2, t, 0.25);
  Music.sting.src = 'music/' + name + '.mp3'; Music.sting.currentTime = 0; Music.sting.play().catch(() => {});
}

// what should be playing right now
function musicPick() {
  if (!S || S.demo) return 'main-theme';
  if (Music.hold) return Music.hold;
  if (Music.year && Music.yearOpen) return Music.year;
  const h = S.home, nearHome = (x, y, r) => Math.abs(x - h.x) < r && Math.abs(y - h.y) < r;
  if (S.ents.some(e => (e.kind === 'raider' || e.kind === 'rmajor' || e.kind === 'anteater') && !e.dead && nearHome(e.x, e.y, 45))) return 'raid';
  let wet = 0; for (const [k, m] of W.M) { if (m < 0.5) continue; const x = KX(k), y = KY(k); if (y >= surf(x) && nearHome(x, y, 30) && gen(x, y) !== T.WATER) wet++; if (wet > 18) break; }
  if (wet > 18) return 'flood-emergency';
  const q = queen(), nW = workers().length;
  if (S.colony.health < 35 || (q && q.hp < q.maxHp * 0.5) || (nW < 3 && S.stats.born > 3) || (S.tot.food === 0 && S.ants.length > 4 && S.tot.larvae > 0)) return 'colony-in-trouble';
  const threat = c => !c.dead && c.def && c.def.hostile && c.kind !== 'rqueen' && c.kind !== 'guard' && c.kind !== 'antlion' && c.kind !== 'frog';
  if (nearestCreature(cam.x, cam.y, 22, threat) || nearestCreature(h.x, h.y, 25, threat)) return 'danger-near';
  if (Music.year) return Music.year; // the year's song plays on after the review closes, unless there's trouble
  if (S.ants.some(a => a.flying)) return 'mating-flight';
  if (S.rain && !S.rain.snow) return 'rainstorm';
  if (winter()) return 'winter';
  const camSurf = surf(Math.round(cam.x));
  if (cam.y > camSurf + 30) return 'deep-caves';
  if (cam.y > camSurf + 4) return 'cozy-nest';
  if (isNight()) return 'night';
  if (season() === 0 && tod() < 0.3) return 'spring-morning';
  return 'sunny-surface';
}
let musicT = 0;
function musicUpdate(force) {
  if (!musicOn() && !Music.told && isPhone() && S && !S.demo && S.t > 20) { saveMusicPrefs(); Music.told = true; toast('The game\'s music is off so your own music can keep playing. Turn it on in Options, under Sound.', 'fact'); }
  if (!Music.started || !musicOn() || document.hidden) return;
  musicT -= 1; if (!force && musicT > 0) return; musicT = 30;
  const base = musicPick(), pool = musicPool(base), curBase = Music.baseOf[Music.track] || Music.track;
  let want = base;
  if (pool.includes(Music.track)) {
    // same mood: keep the song until it has played through, then move on to another from the pool
    const el = Music.el[Music.cur], dur = el && isFinite(el.duration) && el.duration > 0 ? el.duration : 150, played = (performance.now() - Music.lastSwitch) / 1000;
    if (pool.length < 2 || played < dur - 4) return;
    const others = pool.filter(n => n !== Music.track); want = others[Math.floor(Math.random() * others.length)];
    Music.baseOf[want] = base; playTrack(want, 4); return;
  }
  if (base === curBase && !pool.includes(Music.track)) { /* the pool changed (e.g. new season): fall through to pick */ }
  if (pool.length > 1) { want = Math.random() < 0.5 ? base : pool[1 + Math.floor(Math.random() * (pool.length - 1))]; }
  Music.baseOf[want] = base;
  if (want === Music.track) return;
  const pw = PRIORITY[base] || 10, pc = PRIORITY[curBase] || 10;
  const since = performance.now() - Music.lastSwitch;
  // a weather or danger track ends soon after its reason does (rain stops, raiders leave); calm tracks hold longer so they don't flip-flop
  const held = pc > 10 && pw < pc ? since < 6000 : since < (pc >= 70 ? 12000 : 25000);
  if (!force && held && pw <= pc) return;          // danger can always cut in
  playTrack(want, pw > pc && pw >= 70 ? 1 : pc > 10 && pw < pc ? 4 : 2.5);
}
