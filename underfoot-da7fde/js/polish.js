// The 50-idea expansion, part 8: feel and polish. Raid drums under the music, crickets at night and the crunch of digging,
// phone vibration, colorblind and slow modes, Pip the guide ant, and a photo mode with filters and a share card.
'use strict';
const feel = k => !S || !S.x50 || S.x50['f_' + k] !== 0; // all on unless switched off
// ---------- 39 + 40. raid drums, crickets, digging crunch (synthesized, no files) ----------
let drumT = 0, chirpT = 0, digSeen = 0;
function sfxTone(f, dur, vol, type = 'sine', f2) { const c = SFX.ctx; if (!c || !SFX.master || (typeof ideaOn === 'function' && !ideaOn('sfx'))) return; const o = c.createOscillator(), g = c.createGain(), t = c.currentTime; o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(SFX.master); o.start(t); o.stop(t + dur + 0.05); }
function sfxNoise(dur, vol, freq) { const c = SFX.ctx; if (!c || !SFX.master || (typeof ideaOn === 'function' && !ideaOn('sfx'))) return; const n = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = vol; s.connect(f); f.connect(g); g.connect(SFX.master); s.start(); }
setInterval(() => { try { if (!S || S.demo || S.paused || !SFX.ctx) return; const now = performance.now();
  // drums while enemies are near the nest
  if (feel('music')) { const danger = S.ents.some(c => !c.dead && c.def && c.def.hostile && Math.abs(c.x - S.home.x) < 30 && Math.abs(c.y - surf(S.home.x)) < 25); if (danger && now - drumT > 520) { drumT = now; const beat = Math.floor(now / 520) % 4; sfxTone(beat === 0 ? 70 : 95, 0.25, beat === 0 ? 0.32 : 0.18, 'sine', 40); if (beat === 2) sfxNoise(0.08, 0.12, 1800); } }
  // crickets at night when looking above ground
  if (feel('ambient') && nightK() > 0.6 && season() !== 3 && cam.y < surf(Math.round(cam.x)) + 4 && now - chirpT > 1400 + Math.random() * 1600) { chirpT = now; for (let i = 0; i < 3; i++) setTimeout(() => sfxTone(4300 + Math.random() * 300, 0.05, 0.035, 'triangle'), i * 70); }
  // a soft crunch when ants dig near where you are looking
  if (feel('ambient') && S.stats && S.stats.dug > digSeen) { if (digSeen && Math.abs(cam.y - surf(Math.round(cam.x))) < 40 && Math.random() < 0.6) sfxNoise(0.07, 0.09, 700 + Math.random() * 500); digSeen = S.stats.dug; }
} catch (e) { } }, 130);

// ---------- 41. phone vibration ----------
(() => { const t0 = window.toast; window.toast = function (msg, kind) { try { if (feel('vibe') && navigator.vibrate && S && !S.demo) { if (kind === 'bad' && /raid|swarm|woodpecker|slave|lawnmower|flood|hail|attack/i.test(msg)) navigator.vibrate([90, 60, 90]); else if (/^Found: /.test(msg)) navigator.vibrate([25, 35, 25]); } } catch (e) { } return t0.apply(this, arguments); }; })();

// ---------- 42. accessibility: colorblind squads and a slow mode ----------
const SQ_STD = SQUADS.map(s => ({ ...s })), SQ_CB = [['#0072b2', '0,114,178'], ['#e69f00', '230,159,0'], ['#f0e442', '240,228,66'], ['#cc79a7', '204,121,167'], ['#56b4e9', '86,180,233'], ['#d55e00', '213,94,0'], ['#009e73', '0,158,115'], ['#ffffff', '255,255,255']];
function applyAccess() { const cb = S && S.x50 && S.x50.cb; SQUADS.forEach((s, i) => { s.c = cb ? SQ_CB[i][0] : SQ_STD[i].c; s.rgb = cb ? SQ_CB[i][1] : SQ_STD[i].rgb; }); document.documentElement.classList.toggle('cbmode', !!cb); }
(() => { const res = window.restore; window.restore = function () { const r = res.apply(this, arguments); applyAccess(); return r; }; })();
X50.orders.push({ id: 'access', title: 'Accessibility and feel', html: () => { const X = x50(); return `Colorblind-friendly squad colors, a slow mode for younger players (the game runs at 60% speed), and the new sounds and vibration.<br>
  ${ordBtn('Colorblind colors ' + (X.cb ? 'on' : 'off'), !!X.cb, 'x50().cb=x50().cb?0:1;applyAccess()')}${ordBtn('Slow mode ' + (X.slow ? 'on' : 'off'), !!X.slow, 'x50().slow=x50().slow?0:1')}
  ${ordBtn('Raid drums ' + (feel('music') ? 'on' : 'off'), feel('music'), "x50().f_music=feel('music')?0:1")}${ordBtn('Night and dig sounds ' + (feel('ambient') ? 'on' : 'off'), feel('ambient'), "x50().f_ambient=feel('ambient')?0:1")}${ordBtn('Vibration ' + (feel('vibe') ? 'on' : 'off'), feel('vibe'), "x50().f_vibe=feel('vibe')?0:1")}
  <br><small>Big text lives in the game menu's options.</small>`; } });

// ---------- 43. Pip, the guide ant (sandbox tutorial) ----------
HOST.pip = { n: 'Pip', scarf: '#7bd389' };
penguinArt.pip = (() => { const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'); g.save(); g.translate(50, 54); try { antBody(g, { caste: 'worker', id: 7 }, 80, '#6a3a1e', 0.4); } catch (e) { } g.restore(); g.fillStyle = '#7bd389'; g.beginPath(); g.moveTo(60, 30); g.lineTo(76, 22); g.lineTo(72, 34); g.closePath(); g.fill(); return c.toDataURL(); })();
const PIP = [
  ['start', () => S.mode === 'sandbox' && S.site !== 'pick' && S.site !== 'scout', 'Hi, I\'m Pip! I\'ll show you the ropes. Your queen needs a home first: pick Dig and paint a tunnel down into the soil.'],
  ['dig', () => (S.stats.dug || 0) >= 6, 'Nice digging! Now pick Rooms and paint a nursery deep down. Babies grow faster there.'],
  ['worker', () => workers().length >= 2, 'Your first workers! They find food on their own. Paint a larder so they have somewhere to put it.'],
  ['food', () => (S.stats.stored || 0) >= 5, 'Food is coming in. Keep an eye on the top bar: sugar feeds adults, meat and seeds feed the larvae.'],
  ['soldier', () => fighters().length >= 1, 'A soldier hatched! Pick Rally to send squads where they\'re needed. Tap Squads there to see their levels.'],
  ['orders', () => workers().length >= 6, 'Big colonies need plans. Check Orders for shifts, room upgrades and the weather radio, and the Journal for your colony\'s story.'],
];
X50.ticks.push(() => { const X = x50(); if (S.mode !== 'sandbox' || X.pipOff) return; X.pip ||= {}; for (const [k, f, line] of PIP) { if (X.pip[k]) continue; if (!f()) break; X.pip[k] = 1; hostSay('pip', line); break; } });
X50.orders.push({ id: 'pip', title: 'Pip the guide', show: () => S.mode === 'sandbox', html: () => `Pip pops up with tips as your sandbox colony grows.<br>${ordBtn('Pip on', !x50().pipOff, 'x50().pipOff=0')}${ordBtn('Pip off', !!x50().pipOff, 'x50().pipOff=1')}${ordBtn('Replay the tips', false, 'x50().pip={};x50().pipOff=0')}` });

// ---------- 44. photo mode ----------
const PFILT = [['none', 'Natural', ''], ['warm', 'Golden hour', 'saturate(1.25) sepia(.18) brightness(1.05)'], ['story', 'Storybook', 'sepia(.55) saturate(1.2) contrast(1.05)'], ['night', 'Moonlight', 'hue-rotate(195deg) saturate(.7) brightness(.85)'], ['bw', 'Black and white', 'grayscale(1) contrast(1.15)'], ['vivid', 'Vivid', 'saturate(1.6) contrast(1.1)']];
let photoF = 'none', photoOn = false;
function photoMode(on = !photoOn) { photoOn = on; const cv = $('cv'), hud = $('hud'); if (on) { if (S) { S._photoPause = S.paused; S.paused = true; } hud.classList.add('hidden'); let bar = $('photoBar'); if (!bar) { bar = document.createElement('div'); bar.id = 'photoBar'; document.body.appendChild(bar); }
    bar.innerHTML = `<b>Photo mode</b><div class="pf">${PFILT.map(([k, n]) => `<button class="${k === photoF ? 'on' : ''}" onclick="photoF='${k}';photoMode(true)">${n}</button>`).join('')}</div><div class="pa"><button class="btn sun" onclick="photoSave()">Save picture</button><button class="btn ghost" onclick="photoMode(false)">Done</button></div><small>Drag to move, pinch or scroll to zoom. Time is paused.</small>`; bar.classList.remove('hidden');
    cv.style.filter = (PFILT.find(f => f[0] === photoF) || PFILT[0])[2]; cv.classList.toggle('vign', photoF === 'story'); }
  else { const bar = $('photoBar'); if (bar) bar.classList.add('hidden'); cv.style.filter = ''; cv.classList.remove('vign'); hud.classList.remove('hidden'); if (S) S.paused = !!S._photoPause; } }
async function photoSave() { const src = $('cv'), w = src.width, h = src.height, c = document.createElement('canvas'); c.width = w; c.height = h + Math.round(h * 0.1); const g = c.getContext('2d'); g.filter = (PFILT.find(f => f[0] === photoF) || PFILT[0])[2] || 'none'; g.drawImage(src, 0, 0); g.filter = 'none';
  if (photoF === 'story') { const v = g.createRadialGradient(w / 2, h / 2, h * 0.35, w / 2, h / 2, h * 0.8); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(40,20,0,.55)'); g.fillStyle = v; g.fillRect(0, 0, w, h); }
  const ch = c.height - h; g.fillStyle = '#1e130c'; g.fillRect(0, h, w, ch); g.fillStyle = '#ffd08a'; g.font = `800 ${Math.round(ch * 0.38)}px Gluten, Fredoka, sans-serif`; g.textBaseline = 'middle'; g.fillText((S.colony && S.colony.name) || 'My colony', ch * 0.4, h + ch / 2);
  g.fillStyle = '#cdb592'; g.font = `700 ${Math.round(ch * 0.26)}px Nunito, sans-serif`; g.textAlign = 'right'; g.fillText(`Year ${Math.floor(S.day / 24) + 1}, day ${S.day % 24 + 1} · ${S.ants.length} ants · Underfoot`, w - ch * 0.4, h + ch / 2);
  const data = c.toDataURL('image/png'), name = ((S.colony && S.colony.name) || 'colony').replace(/[^A-Za-z0-9 _-]/g, '').trim().replace(/ +/g, '-') + '-day' + (S.day + 1) + '.png';
  let dl = null; try { dl = await window.claude?.use?.('downloads'); } catch (e) { } if (dl) { try { await dl.save({ filename: name, data: await (await fetch(data)).blob() }); toast('Saved ' + name, 'good'); return; } catch (e) { } }
  try { const a = document.createElement('a'); a.href = data; a.download = name; document.body.appendChild(a); a.click(); a.remove(); toast('Saved ' + name, 'good'); } catch (e) { toastless('This browser blocked the download.'); } }
addEventListener('keydown', e => { if ((e.key === 'p' || e.key === 'P') && S && !S.demo && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) photoMode(); if (e.key === 'Escape' && photoOn) photoMode(false); });
X50.orders.push({ id: 'photo', title: 'Photo mode', html: () => `Hide the menus, pick a filter and save a picture of your colony with its name and day on a card. Shortcut: P.<br><button class="btn sun" style="padding:6px 12px;min-height:0;font-size:13px;margin-top:4px" onclick="closeModal();photoMode(true)">Open photo mode</button>` });
