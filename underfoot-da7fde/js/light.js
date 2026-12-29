// Underground light: darkness grows with depth, and ants, rooms, glow ants and the beacon carry pools of light.
// Also rock glints, dust motes in lit tunnels and summer fireflies.
let LC = null, LCg = null, LBuf = null, LImg = null, glintCache = { key: '', t: -9, list: [] };
const warmSpr = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,190,110,.55)'); gr.addColorStop(0.5, 'rgba(255,160,80,.18)'); gr.addColorStop(1, 'rgba(255,150,70,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return c; })();
const coolSpr = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, 'rgba(255,255,220,1)'); gr.addColorStop(0.25, 'rgba(230,255,140,.55)'); gr.addColorStop(1, 'rgba(200,255,100,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); return c; })();

let LIGHT_ON = true; try { LIGHT_ON = localStorage.getItem('uf_light') !== '0'; } catch (e) {}
function lightOn() { return LIGHT_ON; }
function setLight(v) { LIGHT_ON = !!v; try { localStorage.setItem('uf_light', v ? '1' : '0'); } catch (e) {} }
function nightDark() {
  return 0.4 * nightK(); // eases in through dusk and out through dawn (fireflies and the older overlay go by this)
}

function drawLighting(tx0, tx1, ty0, ty1) {
  LNightDone = false;
  if (!LIGHT_ON) return;
  const z = cam.z, tw = tx1 - tx0 + 1, th = ty1 - ty0 + 1;
  // is anything on screen underground at all?
  LNightDone = true;
  if (!LC || LC.width < tw || LC.height < th) { LC = document.createElement('canvas'); LC.width = tw + 16; LC.height = th + 16; LCg = LC.getContext('2d'); LImg = LCg.createImageData(LC.width, LC.height); LBuf = new Float32Array(LC.width * LC.height); }
  const W = LC.width, L = LBuf, vkey = tx0 + ',' + ty0 + ',' + tw + ',' + th;
  // the light map is rebuilt every third frame, or at once when the view moves
  let fresh = false; if (vkey !== LKey || ++LFrame % 3 === 0) { LKey = vkey; fresh = true; buildLight(tx0, ty0, tw, th, W, L); }
  ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'low'; ctx.globalCompositeOperation = 'multiply';
  if (z > 24) { // close up, step the tiny light map up through a finer canvas first so it stays a smooth gradient
    const K2 = 4; if (!LC2 || LC2.width < tw * K2 || LC2.height < th * K2) { LC2 = document.createElement('canvas'); LC2.width = (tw + 4) * K2; LC2.height = (th + 4) * K2; LC2g = LC2.getContext('2d'); fresh = true; }
    if (fresh || LC2z !== vkey) { LC2z = vkey; LC2g.clearRect(0, 0, tw * K2, th * K2); LC2g.imageSmoothingEnabled = true; LC2g.imageSmoothingQuality = 'high'; LC2g.drawImage(LC, 0, 0, tw, th, 0, 0, tw * K2, th * K2); }
    ctx.drawImage(LC2, 0, 0, tw * K2, th * K2, wsx(tx0), wsy(ty0), tw * z, th * z);
  } else ctx.drawImage(LC, 0, 0, tw, th, wsx(tx0), wsy(ty0), tw * z, th * z);
  ctx.globalCompositeOperation = 'source-over'; drawLightExtras(tx0, tx1, ty0, ty1, W);
  ctx.restore();
}
let LKey = '', LFrame = 0, LNightDone = false, LC2 = null, LC2g = null, LC2z = '';
function buildLight(tx0, ty0, tw, th, W, L) {
  const tx1 = tx0 + tw - 1, ty1 = ty0 + th - 1; L.fill(0, 0, W * th);
  const stamp = (cx, cy, R, s) => {
    const x0 = Math.max(0, Math.floor(cx - R - tx0)), x1 = Math.min(tw - 1, Math.ceil(cx + R - tx0)), y0 = Math.max(0, Math.floor(cy - R - ty0)), y1 = Math.min(th - 1, Math.ceil(cy + R - ty0));
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const dx = i + tx0 + 0.5 - cx, dy = j + ty0 + 0.5 - cy, d = Math.sqrt(dx * dx + dy * dy) / R; if (d < 1) { const q = j * W + i, v = s * (1 - d) * (1 - d * 0.5); L[q] = L[q] + v * (1 - L[q]); } }
  };
  const m = 6;
  for (const a of S.ants) if (a.px >= tx0 - m && a.px <= tx1 + m && a.py >= ty0 - m && a.py <= ty1 + m) {
    if (a.caste === 'glow') stamp(a.px + 0.5, a.py + 0.5, 6.5, 1); else stamp(a.px + 0.5, a.py + 0.5, a.caste === 'queen' ? 3.5 : 2.4, a.caste === 'queen' ? 0.8 : 0.55);
  }
  for (const [k, r] of S.rooms) { const x = KX(k), y = KY(k); if (x >= tx0 - 3 && x <= tx1 + 3 && y >= ty0 - 3 && y <= ty1 + 3 && roomOf(k)) stamp(x + 0.5, y + 0.5, r === 'glow' ? 5 : 2.6, r === 'glow' ? 0.9 : 0.35); }
  if (typeof dyeLights === 'function') dyeLights(stamp, tx0, tx1, ty0, ty1);
  if (typeof bigLights === 'function') bigLights(stamp, tx0, tx1, ty0, ty1); // big finds catch the light once uncovered
  for (const [x, y] of shroomLights(tx0, tx1)) stamp(x, y, 2.2, 0.75);
  if (typeof lairLights === 'function') lairLights(stamp, tx0, tx1, ty0, ty1); // lairart.js
  for (const e of S.ents) if (e.kind === 'aphid' || e.kind === 'raphid') { if (e.x >= tx0 && e.x <= tx1 && e.y >= ty0 && e.y <= ty1 && e.y > surf(e.x)) stamp(e.x + 0.5, e.y + 0.5, 1.4, 0.25); }
  // darkness per tile
  const d = LImg.data, deep = 0.66, nd = skyNight(), dk = skyWarm() * (1 - nd * 0.5) * (S.rain ? 0.3 : 1), wet = (S._ov || 0) * (S.rain && S.rain.snow ? 0.05 : 0.2);
  const sc = new Float32Array(tw); for (let i = 0; i < tw; i++) sc[i] = surf(tx0 + i);
  for (let j = 0; j < th; j++) { const y = ty0 + j;
    for (let i = 0; i < tw; i++) { const dd = y - sc[i]; const q = j * W + i, p = q * 4;
      // night above ground fades smoothly into the underground dark, so nothing standing at a ledge is half-shaded
      const un = dd > 0.5 ? (sstep(1, 13, dd) * deep + sstep(35, 100, dd) * 0.14) * (1 - L[q] * 0.92) : 0, top = 1 - sstep(0, 11, dd), ni = nd * top * (1 - L[q] * 0.5), du = dk * top;
      for (let c = 0; c < 3; c++) d[p + c] = 255 * (1 - un * SOILC[c]) * (1 - ni * NIGHTC[c]) * (1 - du * DUSKC[c]) * (1 - wet * top * (1.1 - c * 0.16)); d[p + 3] = 255; // this picture is multiplied over the scene
    } }
  LCg.putImageData(LImg, 0, 0, 0, 0, tw, th);
}
function drawLightExtras(tx0, tx1, ty0, ty1, W) {
  const z = cam.z;
  // warm room light on top
  ctx.globalCompositeOperation = 'lighter';
  if (S.roomLabels) for (const R0 of S.roomLabels) { if (R0.x < tx0 - 4 || R0.x > tx1 + 4 || R0.y < ty0 - 4 || R0.y > ty1 + 4 || R0.y < surf(R0.x)) continue;
    const r = (2.4 + Math.sqrt(R0.n) * 0.55) * z, fl = 0.85 + 0.15 * Math.sin(S.t * 3 + R0.x); ctx.globalAlpha = R0.r === 'glow' ? 0.3 : 0.45 * fl; ctx.drawImage(warmSpr, wsx(R0.x + 0.5) - r, wsy(R0.y + 1.1) - r, r * 2, r * 2); }
  // foxfire: rotting-log mushrooms glow softly at night
  for (const [x, y] of shroomLights(tx0, tx1)) { const r = z * 1.4, fl = 0.7 + 0.3 * Math.sin(S.t * 1.3 + x); ctx.globalAlpha = 0.55 * fl; ctx.drawImage(coolSpr, wsx(x) - r, wsy(y) - r, r * 2, r * 2); }
  ctx.globalAlpha = 1;
  drawGlints(tx0, tx1, ty0, ty1, W);
  drawMotes(tx0, tx1, ty0, ty1, W);
}

// rock and mineral glints, like ore catching a flashlight
function drawGlints(tx0, tx1, ty0, ty1, W) {
  const z = cam.z; if (z < 7) return;
  const key = tx0 + ',' + ty0 + ',' + tx1 + ',' + ty1;
  if (glintCache.key !== key || S.t - glintCache.t > 2) {
    const list = [];
    for (let y = ty0; y <= ty1; y++) for (let x = tx0; x <= tx1; x++) {
      const h = hash(x, y, 801); if (h > 0.3) continue;
      const tt = tAt(x, y); if (tt !== T.ROCK && tt !== T.CLAY && tt !== T.SAND) continue;
      if (y < surf(x) + 2 || !seen(x, y)) continue;
      list.push([x, y, h]);
    }
    glintCache = { key, t: S.t, list };
  }
  for (const [x, y, h] of glintCache.list) {
    const lt = LBuf[(y - ty0) * W + (x - tx0)] || 0; if (lt < 0.12) continue; // only rock that light is falling on
    const ph = Math.sin(S.t * (0.8 + h * 6) + h * 90); if (ph < 0.82) continue;
    const k = (ph - 0.82) / 0.18, gx = wsx(x + 0.2 + hash(x, y, 802) * 0.6), gy = wsy(y + 0.2 + hash(x, y, 803) * 0.6), r = z * (0.12 + 0.18 * k);
    ctx.globalAlpha = k * Math.min(1, lt * 1.6); ctx.fillStyle = tAt(x, y) === T.ROCK ? '#e8f4ff' : '#fff0c8';
    ctx.beginPath(); ctx.moveTo(gx, gy - r); ctx.lineTo(gx + r * 0.18, gy - r * 0.18); ctx.lineTo(gx + r, gy); ctx.lineTo(gx + r * 0.18, gy + r * 0.18); ctx.lineTo(gx, gy + r); ctx.lineTo(gx - r * 0.18, gy + r * 0.18); ctx.lineTo(gx - r, gy); ctx.lineTo(gx - r * 0.18, gy - r * 0.18); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// slow dust in lit tunnels
function drawMotes(tx0, tx1, ty0, ty1, W) {
  const z = cam.z, tw = tx1 - tx0 + 1, th = ty1 - ty0 + 1; if (z < 8) return;
  ctx.fillStyle = 'rgba(255,236,200,.7)';
  for (let i = 0; i < 90; i++) {
    const sw = CW / z + 2, sh = CHh / z + 2, md = (v, n) => (v % n + n) % n; // spots in the world, not on the screen
    const wx = cam.x - sw / 2 + md((hash(i, 7, 810) + S.t * 0.004 * (0.5 + hash(i, 8, 810))) * sw - cam.x, sw), wy = cam.y - sh / 2 + md((hash(i, 9, 810) + Math.sin(S.t * 0.3 + i) * 0.004 + S.t * 0.0015) * sh - cam.y, sh), ix = Math.floor(wx), iy = Math.floor(wy);
    if (iy < surf(ix) + 1 || tAt(ix, iy) !== T.AIR) continue;
    const l = LBuf[(iy - ty0) * W + (ix - tx0)] || 0; if (l < 0.2) continue;
    ctx.globalAlpha = Math.min(1, l) * (0.4 + 0.4 * Math.sin(S.t * 2 + i)); ctx.fillRect(wsx(wx), wsy(wy), Math.max(1, z * 0.05), Math.max(1, z * 0.05));
  }
  ctx.globalAlpha = 1;
}

// fireflies over the grass on warm nights
function drawFireflies(tx0, tx1) {
  const dark = nightDark(), se = season(); if (dark < 0.15 || se === 3 || S.rain) return;
  const z = cam.z, many = se === 1 ? 0.9 : se === 0 ? 0.42 : 0.24, C = 3;
  // each firefly lives over its own few squares of meadow, so it stays there when you scroll away and back
  const top = x => Math.min(landTop(x - 1), landTop(x), landTop(x + 1));
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = Math.floor(tx0 / C) - 2; i <= Math.ceil(tx1 / C) + 2; i++) {
    if (hash(i, 4, 820) > many) continue;
    const bx = i * C + hash(i, 1, 820) * C + Math.sin(S.t * 0.13 + i * 1.7) * 3, fx = Math.floor(bx), u = bx - fx;
    const gy = top(fx) * (1 - u) + top(fx + 1) * u - 1.2 - hash(i, 2, 820) * 7 + Math.sin(S.t * 0.4 + i * 2) * 0.8;
    const blink = Math.sin(S.t * (1.1 + hash(i, 3, 820)) + i * 7); if (blink < 0.2) continue;
    const a = (blink - 0.2) / 0.8 * (dark / 0.4), r = z * 0.6;
    ctx.globalAlpha = a; ctx.drawImage(coolSpr, wsx(bx) - r, wsy(gy) - r, r * 2, r * 2);
  }
  ctx.restore();
}
