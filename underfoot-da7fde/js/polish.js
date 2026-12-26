// The 50-idea expansion, part 8: feel and polish. Raid drums under the music, crickets at night and the crunch of digging,
// phone vibration, colorblind and slow modes, Pip the guide ant, and a photo mode with filters and a share card.
'use strict';
const feel = k => ideaOn('f_' + k, true); // device settings (Options → Sound), all on unless switched off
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
function applyAccess() { const cb = ideaOn('cb', false); SQUADS.forEach((s, i) => { s.c = cb ? SQ_CB[i][0] : SQ_STD[i].c; s.rgb = cb ? SQ_CB[i][1] : SQ_STD[i].rgb; }); document.documentElement.classList.toggle('cbmode', !!cb); }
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
X50.ticks.push(() => { const X = x50(); if (S.mode !== 'sandbox' || !ideaOn('pip', true)) return; X.pip ||= {}; for (const [k, f, line] of PIP) { if (X.pip[k]) continue; if (!f()) break; X.pip[k] = 1; hostSay('pip', line); break; } });
X50.orders.push({ id: 'pip', title: 'Pip the guide', show: () => S.mode === 'sandbox', html: () => `Pip pops up with tips as your sandbox colony grows.<br>${ordBtn('Pip on', ideaOn('pip', true), "ideaSet('pip', true)")}${ordBtn('Pip off', !ideaOn('pip', true), "ideaSet('pip', false)")}${ordBtn('Replay the tips', false, "x50().pip={};ideaSet('pip', true)")}` });

// ---------- 44. photo mode ----------
const PFILT = [['none', 'Natural', ''], ['warm', 'Golden hour', 'saturate(1.25) sepia(.18) brightness(1.05)'], ['story', 'Storybook', 'sepia(.55) saturate(1.2) contrast(1.05)'], ['night', 'Moonlight', 'hue-rotate(195deg) saturate(.7) brightness(.85)'], ['bw', 'Black and white', 'grayscale(1) contrast(1.15)'], ['vivid', 'Vivid', 'saturate(1.6) contrast(1.1)']];
let photoF = 'none', photoOn = false;
let photoCam = null, photoLit = false; const PZ = [2.5, 130]; // much wider and much closer than normal play
const photoU = () => Math.round(1000 * Math.log(cam.z / PZ[0]) / Math.log(PZ[1] / PZ[0]));
function photoZoom(k) { cam.z = clamp(cam.z * k, PZ[0], PZ[1]); window.zoomT = performance.now(); photoSync(); }
function photoSlide(v) { cam.z = PZ[0] * Math.pow(PZ[1] / PZ[0], v / 1000); window.zoomT = performance.now(); }
function photoSync() { const s = $('photoZ'); if (s && document.activeElement !== s) s.value = photoU(); }
function photoNest() { let x0 = S.home.x - 8, x1 = S.home.x + 8, y0 = surf(S.home.x) - 8, y1 = y0 + 14; for (const L of S.roomLabels || []) for (const k of L.keys || []) { const x = KX(k), y = KY(k); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } cam.x = (x0 + x1) / 2; cam.y = (y0 + y1) / 2; cam.z = clamp(Math.min(CW / (x1 - x0 + 10), CHh / (y1 - y0 + 10)), PZ[0], 40); window.zoomT = performance.now(); photoSync(); }
function photoLight() { photoLit = !photoLit; LIGHT_ON = photoLit ? false : photoCam ? photoCam.light : LIGHT_ON; photoMode(true); }
// everything hidden for a phone's own screenshot; a tap brings the buttons back
function photoClean() { $('photoBar').classList.add('hidden'); const back = e => { e.preventDefault(); e.stopPropagation(); removeEventListener('click', back, true); if (photoOn) $('photoBar').classList.remove('hidden'); }; setTimeout(() => addEventListener('click', back, true), 50); }
function photoMode(on = !photoOn) { const cv = $('cv'), hud = $('hud'); if (!S || S.demo) return; if (on) {
    if (!photoOn) { photoCam = { x: cam.x, y: cam.y, z: cam.z, light: LIGHT_ON }; S._photoPause = S.paused; if (!S.share) S.paused = true; if (typeof setTool === 'function' && tool !== 'look') setTool('look'); inspect(null); } // opening it is what pauses, not picking a filter
    photoOn = true; document.body.classList.add('photo'); hud.classList.add('hidden'); let bar = $('photoBar'); if (!bar) { bar = document.createElement('div'); bar.id = 'photoBar'; document.body.appendChild(bar); }
    const keep = bar.querySelector('.pf') ? bar.querySelector('.pf').scrollLeft : 0;
    bar.innerHTML = `<div class="pz"><button onclick="photoZoom(1/1.35)" aria-label="Zoom out">−</button><input id="photoZ" type="range" min="0" max="1000" value="${photoU()}" aria-label="Zoom" oninput="photoSlide(+this.value)"><button onclick="photoZoom(1.35)" aria-label="Zoom in">+</button></div><div class="pf"><button onclick="photoNest()">Whole nest</button><button class="${photoLit ? 'on' : ''}" aria-pressed="${photoLit}" onclick="photoLight()">Light it up</button><i></i>${PFILT.map(([k, n]) => `<button class="${k === photoF ? 'on' : ''}" onclick="photoF='${k}';photoMode(true)">${n}</button>`).join('')}</div><div class="pa"><button class="btn sun" onclick="photoSave()">Save</button><button class="btn ghost" onclick="photoClean()">Hide buttons</button><button class="btn ghost" onclick="photoMode(false)">Done</button></div><small>${S.share ? '' : 'Time is paused. '}Hide the buttons to take your own screenshot. Tap to bring them back.</small>`; bar.querySelector('.pf').scrollLeft = keep; bar.classList.remove('hidden');
    cv.style.filter = (PFILT.find(f => f[0] === photoF) || PFILT[0])[2]; cv.classList.toggle('vign', photoF === 'story'); }
  else { if (!photoOn) return; photoOn = false; document.body.classList.remove('photo'); const bar = $('photoBar'); if (bar) bar.classList.add('hidden'); cv.style.filter = ''; cv.classList.remove('vign'); hud.classList.remove('hidden'); if (photoCam) { cam.x = photoCam.x; cam.y = photoCam.y; cam.z = photoCam.z; LIGHT_ON = photoCam.light; window.zoomT = performance.now(); } photoLit = false; photoCam = null; if (!S.share) S.paused = !!S._photoPause; updateHud(true); } }
addEventListener('wheel', () => { if (photoOn) setTimeout(photoSync, 0); }, { passive: true }); addEventListener('pointerup', () => { if (photoOn) photoSync(); });
async function photoSave() { const src = $('cv'), w = src.width, h = src.height, c = document.createElement('canvas'); c.width = w; c.height = h + Math.round(h * 0.1); const g = c.getContext('2d'); g.filter = (PFILT.find(f => f[0] === photoF) || PFILT[0])[2] || 'none'; g.drawImage(src, 0, 0); g.filter = 'none';
  if (photoF === 'story') { const v = g.createRadialGradient(w / 2, h / 2, h * 0.35, w / 2, h / 2, h * 0.8); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(40,20,0,.55)'); g.fillStyle = v; g.fillRect(0, 0, w, h); }
  const ch = c.height - h; g.fillStyle = '#1e130c'; g.fillRect(0, h, w, ch); g.fillStyle = '#ffd08a'; g.font = `800 ${Math.round(ch * 0.38)}px Gluten, Fredoka, sans-serif`; g.textBaseline = 'middle'; g.fillText((S.colony && S.colony.name) || 'My colony', ch * 0.4, h + ch / 2);
  g.fillStyle = '#cdb592'; g.font = `700 ${Math.round(ch * 0.26)}px Nunito, sans-serif`; g.textAlign = 'right'; g.fillText(`Year ${Math.floor(S.day / 24) + 1}, day ${S.day % 24 + 1} · ${S.ants.length} ants · Underfoot`, w - ch * 0.4, h + ch / 2);
  const data = c.toDataURL('image/png'), name = ((S.colony && S.colony.name) || 'colony').replace(/[^A-Za-z0-9 _-]/g, '').trim().replace(/ +/g, '-') + '-day' + (S.day + 1) + '.png';
  let dl = null; try { dl = await window.claude?.use?.('downloads'); } catch (e) { } if (dl) { try { await dl.save({ filename: name, data: await (await fetch(data)).blob() }); toast('Saved ' + name, 'good'); return; } catch (e) { } }
  try { const a = document.createElement('a'); a.href = data; a.download = name; document.body.appendChild(a); a.click(); a.remove(); toast('Saved ' + name, 'good'); } catch (e) { toastless('This browser blocked the download.'); } }
addEventListener('keydown', e => { if ((e.key === 'p' || e.key === 'P') && S && !S.demo && (photoOn || $('modal').classList.contains('hidden')) && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) photoMode(); if (e.key === 'Escape' && photoOn) photoMode(false); });
X50.orders.push({ id: 'photo', title: 'Photo mode', html: () => `Hide the menus, pick a filter and save a picture of your colony with its name and day on a card. Shortcut: P.<br><button class="btn sun" style="padding:6px 12px;min-height:0;font-size:13px;margin-top:4px" onclick="closeModal();photoMode(true)">Open photo mode</button>` });

// ---------- the ant walking along the title logo: drawn live so its legs step as it goes ----------
(() => { const ts = window.titleScreen; let raf = 0;
  window.titleScreen = function () { const r = ts.apply(this, arguments); try { cancelAnimationFrame(raf); const img = document.querySelector('#title img.t-ant'); if (!img) return r;
    const cv = document.createElement('canvas'), d = Math.min(3, window.devicePixelRatio || 1); cv.className = 't-ant'; cv.width = cv.height = Math.round(34 * d); img.replaceWith(cv); const g = cv.getContext('2d');
    let lastX = null, still = 0, face = 1, prevT = 0;
    const loop = t => { if (!cv.isConnected) return; const x = cv.getBoundingClientRect().left, dt = prevT ? t - prevT : 16; prevT = t; if (lastX !== null) { const dx = x - lastX; if (Math.abs(dx) < 0.02) still += dt; else { still = 0; face = dx > 0 ? 1 : -1; } } lastX = x;
      g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, 34, 34); if (still > 90) titleAntFront(g, t / 1000); else { g.save(); if (face > 0) { g.translate(34, 0); g.scale(-1, 1); } titleAnt(g, t / 1000); g.restore(); } raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop); } catch (e) { } return r; }; })();

// a crisp little side-view ant, facing left, walking with the alternating tripod gait real ants use
function titleAnt(g, t) {
  const w = t * 11, body = '#2e1c12', hi = 'rgba(255,220,180,.35)', bob = Math.abs(Math.sin(w)) * 0.6;
  const leg = (x, y, phase, far) => { const s = Math.sin(w + phase), lift = Math.max(0, Math.cos(w + phase)) * 2.2, kx = x - 1 + s * 1.5, ky = y + 4.5 - lift * 0.5, fx = x + s * 4.2, fy = 27.5 - lift;
    g.strokeStyle = far ? '#5a3a26' : body; g.lineWidth = far ? 1.1 : 1.4; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(kx, ky); g.lineTo(fx, fy); g.stroke(); };
  // far legs first (opposite phase), then the body, then near legs
  [[13, 0], [16, Math.PI], [19, 0]].forEach(([x, p]) => leg(x, 19 - bob, p + Math.PI, true));
  g.save(); g.translate(0, -bob);
  g.fillStyle = body; g.beginPath(); g.ellipse(25, 16.5, 6.2, 4.6, -0.25, 0, TAU); g.fill(); // gaster
  g.fillStyle = hi; g.beginPath(); g.ellipse(24, 14.4, 3, 1.3, -0.3, 0, TAU); g.fill();
  g.fillStyle = body; g.beginPath(); g.ellipse(19.2, 18.4, 1.4, 1.6, 0, 0, TAU); g.fill(); // waist
  g.beginPath(); g.ellipse(15.5, 17.6, 3.8, 2.4, 0.15, 0, TAU); g.fill(); // thorax
  g.fillStyle = hi; g.beginPath(); g.ellipse(15, 16.3, 2, 0.8, 0.1, 0, TAU); g.fill();
  g.fillStyle = body; g.beginPath(); g.ellipse(9.2, 16.2, 3.6, 3.1, -0.2, 0, TAU); g.fill(); // head
  g.fillStyle = '#0c0705'; g.beginPath(); g.arc(8.2, 15.4, 1, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.arc(7.9, 15.1, 0.35, 0, TAU); g.fill();
  g.strokeStyle = body; g.lineWidth = 1.1; g.lineCap = 'round'; g.beginPath(); g.moveTo(5.8, 17.6); g.lineTo(4.4, 19); g.stroke(); // mandible
  const aw = Math.sin(t * 6) * 1.2, aw2 = Math.sin(t * 6 + 1.3) * 1.2; // antennae: elbowed, waving
  g.lineWidth = 0.9; g.beginPath(); g.moveTo(9, 13.4); g.lineTo(7.4, 9.6); g.lineTo(3.2 + aw, 8.8 + aw * 0.4); g.stroke();
  g.strokeStyle = '#5a3a26'; g.beginPath(); g.moveTo(10, 13.6); g.lineTo(9.2, 9.4); g.lineTo(5.6 + aw2, 7.6 + aw2 * 0.4); g.stroke();
  g.restore();
  [[13, Math.PI], [16, 0], [19, Math.PI]].forEach(([x, p]) => leg(x, 19 - bob, p, false));
}

// the same ant seen head-on, for the moment it turns around: antennae up, legs stepping in place
function titleAntFront(g, t) {
  const w = t * 11, body = '#2e1c12', far = '#5a3a26', hi = 'rgba(255,220,180,.35)', bob = Math.abs(Math.sin(w)) * 0.5;
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (const side of [-1, 1]) for (let i = 0; i < 3; i++) { const lift = Math.max(0, Math.sin(w + (i % 2 ? Math.PI : 0) + (side > 0 ? Math.PI : 0))) * 2, ax = 17 + side * 2.5, ay = 19 + i * 0.8 - bob, kx = 17 + side * (6 + i), ky = 17 + i * 1.6 - lift, fx = 17 + side * (9 + i * 1.4), fy = 27.5 - lift;
    g.strokeStyle = i === 1 ? body : far; g.lineWidth = i === 1 ? 1.4 : 1.1; g.beginPath(); g.moveTo(ax, ay); g.lineTo(kx, ky); g.lineTo(fx, fy); g.stroke(); }
  g.save(); g.translate(0, -bob);
  g.fillStyle = far; g.beginPath(); g.ellipse(17, 21, 5.6, 4, 0, 0, TAU); g.fill(); // the gaster, peeking out behind
  g.fillStyle = body; g.beginPath(); g.ellipse(17, 19.5, 3.2, 2.6, 0, 0, TAU); g.fill(); // thorax
  g.beginPath(); g.ellipse(17, 14.5, 4.4, 4, 0, 0, TAU); g.fill(); // head
  g.fillStyle = hi; g.beginPath(); g.ellipse(16, 12.6, 2, 0.9, -0.2, 0, TAU); g.fill();
  g.fillStyle = '#0c0705'; for (const s of [-1, 1]) { g.beginPath(); g.arc(17 + s * 2.6, 14.2, 1.1, 0, TAU); g.fill(); } g.fillStyle = 'rgba(255,255,255,.6)'; for (const s of [-1, 1]) { g.beginPath(); g.arc(17 + s * 2.6 - 0.3, 13.9, 0.35, 0, TAU); g.fill(); }
  g.strokeStyle = body; g.lineWidth = 1.1; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(17 + s * 1.2, 17.8); g.lineTo(17 + s * 0.4, 19.4); g.stroke(); } // mandibles
  g.lineWidth = 0.9; for (const s of [-1, 1]) { const aw = Math.sin(t * 6 + (s > 0 ? 1.3 : 0)) * 1.2; g.beginPath(); g.moveTo(17 + s * 1.6, 11); g.lineTo(17 + s * 3.4, 7.4); g.lineTo(17 + s * (6.6 + aw), 6 + aw * 0.4); g.stroke(); } // antennae
  g.restore();
}
