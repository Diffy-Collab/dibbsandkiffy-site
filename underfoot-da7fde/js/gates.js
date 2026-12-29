// gates.js — door-head gates seen from the side. A guard with a flat, shield-shaped head plugs the tunnel; when the way is open she
// waits in a niche in the wall. Tapping a gate opens its controls: let the guards decide, hold it open, or keep it shut.
'use strict';
const gateModes = () => { const X = x50(); return X.gates ||= {}; };
const gOpen = (x, y) => !SOLID[getT(x, y)];
// which way the tunnel runs here: through the narrower side. The gate plugs across it.
function gateAxis(x, y) { const run = (dx, dy) => { let n = 0; while (n < 5 && gOpen(x + dx * (n + 1), y + dy * (n + 1))) n++; return n; }; const w = run(-1, 0) + run(1, 0) + 1, h = run(0, -1) + run(0, 1) + 1; return { vert: h >= w, w, h }; }
// every square needed to close the opening, or null when it's more than 3 wide
function gateSpan(x, y) { const A = gateAxis(x, y), d = A.vert ? [1, 0] : [0, 1], out = [K(x, y)]; for (const s of [-1, 1]) for (let i = 1; i < 4 && gOpen(x + d[0] * i * s, y + d[1] * i * s); i++) out.push(K(x + d[0] * i * s, y + d[1] * i * s)); return out.length > 3 ? null : out; }
// the squares of one gate, joined up
function gateGroup(k) { const out = new Set([k]), q = [k]; for (const c of q) for (const [dx, dy] of N4) { const n = K(KX(c) + dx, KY(c) + dy); if (S.gates.has(n) && !out.has(n)) { out.add(n); q.push(n); } } return [...out]; }
const GP = new Map(), GINFO = new Map(); // how far shut each guard is, and which way she faces
function gateInfo(k) { let g = GINFO.get(k); if (g && S.t - g.t < 20 && S.t >= g.t) return g; const x = KX(k), y = KY(k), A = gOpen(x, y) ? gateAxis(x, y) : { vert: false }; let dir = A.vert ? -Math.PI / 2 : 0;
  if (!A.vert && gOpen(x, y)) { const keep = pathBudget; pathBudget = 9000; let p = null; try { p = bfs(x, y, (a, b) => b < surf(a), 9000); } catch (e) { } pathBudget = keep; const s = p && p.length ? KX(p[Math.min(2, p.length - 1)]) - x : 0; if (s < 0) dir = Math.PI; }
  // the wall she steps back into: local 'down' is the floor of a level tunnel, or a side of a shaft
  const a = A.vert ? [x + 1, y] : [x, y + 1], b = A.vert ? [x - 1, y] : [x, y - 1], up = !gOpen(b[0], b[1]), dn = !gOpen(a[0], a[1]);
  g = { t: S.t, vert: A.vert, dir, up, dn, side: dn ? 1 : up ? -1 : 0 }; if (isFlip('g:' + k)) { if (up && dn) g.side = -g.side; else { g.dir += Math.PI; if (g.dir > Math.PI + 0.01) g.dir -= TAU; if (g.vert) { g.side = -g.side; const q = g.up; g.up = g.dn; g.dn = q; } } } // flipped: her pocket goes in the other wall, or, with only one wall to use, she faces the other way
  if (GINFO.size > 500) GINFO.clear(); GINFO.set(k, g); return g; }
function gateDraw(k, cx, cy, z) { const g = gateInfo(k), real = S.gateSet && S.gateSet.has(k); let want = !real || (S.gateClosed && S.gateClosed.has(k)) ? 1 : 0;
  // nestmates tap her on the head and she lets them by
  if (real && want && gatePassing(k)) want = 0;
  let o = GP.get(k); const now = performance.now(); if (!o) GP.set(k, o = { p: want, at: now, hit: 0 }); const dt = clamp((now - o.at) / 1000, 0, 0.1); o.at = now; const was = o.p;
  o.p = want > o.p ? Math.min(want, o.p + dt / 0.7) : Math.max(want, o.p - dt / 0.9); if (was < 1 && o.p >= 1) o.hit = now; // she takes most of a second to swing round
  gateArt(cx, cy, z, g, o.p, S.t, k % 997);
  const h = (now - o.hit) / 700; if (o.hit && h < 1) { ctx.save(); ctx.translate(cx, cy); ctx.rotate(g.dir); for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1, u = hash(i, 3, 77), x = z * (0.2 + h * (0.2 + u * 0.55)), y = s * z * (0.46 - h * u * 0.4); ctx.globalAlpha = (1 - h) * 0.8; ctx.fillStyle = i % 3 ? '#8a5a34' : '#c49a6a'; ctx.beginPath(); ctx.arc(x, y, z * (0.025 + u * 0.03), 0, TAU); ctx.fill(); } ctx.restore(); } }
function gateArt(cx, cy, z, g, p, t, seed) {
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(g.dir); if (g.dir === Math.PI) ctx.scale(1, -1); // feet down
  const flip = g.vert && g.side ? g.side : 1, sd = g.side === 0 ? 0 : g.vert ? g.side : g.side, ow = Math.max(0.7, z * 0.025); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // the pocket behind the door, dug straight into the tunnel wall and open to it
  if (sd) { const w0 = sd * z * 0.36, w1 = sd * z * 1.82, m = sd * z * 1.3; ctx.beginPath(); ctx.moveTo(z * 0.22, w0); ctx.bezierCurveTo(z * 0.1, sd * z * 0.7, z * 0.17, sd * z * 1.0, z * 0.12, m); ctx.bezierCurveTo(z * 0.08, w1, -z * 0.72, w1, -z * 0.76, m); ctx.bezierCurveTo(-z * 0.8, sd * z * 1.0, -z * 0.74, sd * z * 0.7, -z * 0.88, w0); ctx.closePath();
    const gr = ctx.createLinearGradient(0, w0, 0, w1); gr.addColorStop(0, 'rgba(34,20,14,.55)'); gr.addColorStop(0.3, 'rgba(26,15,10,.95)'); gr.addColorStop(1, 'rgba(20,11,7,1)'); ctx.fillStyle = gr; ctx.fill(); }
  // a collar of packed mud pellets that narrows the tunnel so her head fits it exactly
  for (const s of [-1, 1]) { if (s < 0 ? !g.up && !(g.vert && g.up) : !g.dn) { continue; } const w = s * z * 0.5; ctx.fillStyle = '#7a4a28'; ctx.beginPath(); ctx.moveTo(-z * 0.1, w + s); ctx.quadraticCurveTo(z * 0.1, w - s * z * 0.13, z * 0.34, w + s); ctx.closePath(); ctx.fill();
    for (let i = 0; i < 9; i++) { const u = i / 8, bx = -z * 0.06 + u * z * 0.36, by = w - s * Math.sin(u * Math.PI) * z * 0.035, r = z * (0.026 + hash(seed, i + (s > 0 ? 9 : 0), 71) * 0.02); ctx.fillStyle = ['#8a5a34', '#6e4426', '#9c6c42'][i % 3]; ctx.beginPath(); ctx.ellipse(bx, by, r * 1.1, r, 0, 0, TAU); ctx.fill(); } }
  // the guard is the door: hinged at the wall, she swings across the tunnel to shut it, and back until her shield lies flat along the wall
  const e = p * p * (3 - 2 * p), q = 1 - e, bob = Math.sin(t * 2 + seed) * z * 0.006;
  if (sd) { ctx.translate(z * 0.17, sd * z * 0.49); ctx.rotate(-sd * q * Math.PI / 2); ctx.scale(1 - q * 0.08, 1 - q * 0.08); ctx.translate(-z * 0.17, -sd * z * 0.49 + bob); } else { ctx.translate(-z * 0.5 * q, bob); ctx.scale(1 - q * 0.4, 1 - q * 0.4); ctx.globalAlpha = 0.55 + 0.45 * e; }
  ctx.scale(1, flip);
  const C = ['#b5682f', '#7a3d18', '#3a1a08'], O = '#241006', gx = r0 => { const gr = ctx.createLinearGradient(0, -r0, 0, r0); gr.addColorStop(0, C[0]); gr.addColorStop(0.5, C[1]); gr.addColorStop(1, C[2]); return gr; };
  const blob = (x, y, rx, ry, a = 0) => { ctx.fillStyle = gx(ry); ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = O; ctx.lineWidth = ow; ctx.stroke(); ctx.fillStyle = 'rgba(255,225,180,.28)'; ctx.beginPath(); ctx.ellipse(-rx * 0.15, -ry * 0.45, rx * 0.5, ry * 0.2, 0, 0, TAU); ctx.fill(); ctx.restore(); };
  // six bent legs braced against the tunnel
  for (const [lx, fx, up2] of [[-0.3, -0.12, 0], [-0.42, -0.5, 0], [-0.54, -0.86, 0], [-0.32, -0.16, 1], [-0.46, -0.58, 1]]) { const fy = up2 ? -z * 0.44 : z * 0.45, sy = up2 ? -z * 0.06 : z * 0.06; ctx.strokeStyle = O; ctx.lineWidth = Math.max(1, z * 0.055); ctx.beginPath(); ctx.moveTo(lx * z, sy); ctx.quadraticCurveTo((lx + fx) / 2 * z - z * 0.1, fy * 0.45, fx * z, fy); ctx.stroke(); ctx.strokeStyle = up2 ? C[2] : C[1]; ctx.lineWidth = Math.max(0.6, z * 0.03); ctx.stroke(); }
  blob(-z * 0.88, z * 0.02, z * 0.24, z * 0.19, 0.08); ctx.strokeStyle = 'rgba(30,12,4,.5)'; ctx.lineWidth = Math.max(0.6, z * 0.018); for (const v of [-0.96, -0.84]) { ctx.beginPath(); ctx.ellipse(v * z, z * 0.02, z * 0.04, z * 0.165, 0, -1.4, 1.4); ctx.stroke(); }
  blob(-z * 0.62, z * 0.03, z * 0.07, z * 0.08); blob(-z * 0.4, 0, z * 0.18, z * 0.13);
  // the shield: a thick saucer seen from the side, its flat face turned to the outside
  const H = z * 0.49; ctx.beginPath(); ctx.moveTo(z * 0.17, -H); ctx.quadraticCurveTo(z * 0.24, 0, z * 0.17, H); ctx.quadraticCurveTo(z * 0.02, H * 1.02, -z * 0.12, H * 0.5); ctx.quadraticCurveTo(-z * 0.26, 0, -z * 0.12, -H * 0.5); ctx.quadraticCurveTo(z * 0.02, -H * 1.02, z * 0.17, -H); ctx.closePath(); ctx.fillStyle = gx(H); ctx.fill(); ctx.strokeStyle = O; ctx.lineWidth = ow * 1.2; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(z * 0.17, -H); ctx.quadraticCurveTo(z * 0.24, 0, z * 0.17, H); ctx.quadraticCurveTo(z * 0.1, 0, z * 0.17, -H); ctx.fillStyle = '#d99a5a'; ctx.fill(); ctx.strokeStyle = 'rgba(36,16,6,.7)'; ctx.lineWidth = Math.max(0.5, ow * 0.7); ctx.stroke(); // the pale worn rim
  if (z >= 12) { ctx.fillStyle = 'rgba(36,16,6,.35)'; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(-z * 0.05 + hash(seed, i, 75) * z * 0.15, (hash(seed, i, 76) - 0.5) * H * 1.3, z * 0.013, 0, TAU); ctx.fill(); } }
  ctx.fillStyle = 'rgba(255,225,180,.3)'; ctx.beginPath(); ctx.ellipse(z * 0.01, -H * 0.55, z * 0.09, z * 0.05, -0.5, 0, TAU); ctx.fill();
  const bl = Math.sin(t * 0.7 + seed) > 0.985 ? 0.15 : 1; ctx.fillStyle = '#120803'; ctx.beginPath(); ctx.ellipse(-z * 0.06, -z * 0.09, z * 0.05, z * 0.06 * bl, 0, 0, TAU); ctx.fill(); if (bl === 1) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-z * 0.045, -z * 0.115, Math.max(0.5, z * 0.017), 0, TAU); ctx.fill(); }
  // a stubby antenna, feeling for nestmates
  const w = Math.sin(t * 3 + seed) * z * 0.04; ctx.strokeStyle = O; ctx.lineWidth = Math.max(0.8, z * 0.035); ctx.beginPath(); ctx.moveTo(z * 0.03, z * 0.08); ctx.lineTo(z * 0.12, z * 0.2); ctx.lineTo(z * 0.25, z * 0.17 + w); ctx.stroke();
  ctx.restore(); }

// ---------- controls ----------
function gateAt(tx, ty) { let best = null, bd = 0.8; for (const k of S.gates || []) { const d = Math.max(Math.abs(tx - KX(k) - 0.5), Math.abs(ty - KY(k) - 0.5)); if (d < bd) { bd = d; best = k; continue; } if (best === null && (!S.gateClosed || !S.gateClosed.has(k))) { const g = gateInfo(k), u = g.vert ? (tx - KX(k) - 0.5) * g.side * (g.dir > 0 ? -1 : 1) : (ty - KY(k) - 0.5) * g.side, v = g.vert ? Math.abs(ty - KY(k) - (g.dir > 0 ? 0.2 : 0.8)) : Math.abs(tx - KX(k) - 0.5); if (g.side && u > 0 && u < 1.8 && v < 0.6) best = k; } } return best; }
function gateSet(k, m) { const M = gateModes(); for (const c of gateGroup(k)) { if (m === 'auto') delete M[c]; else M[c] = m; } nestTick(); toast(m === 'open' ? 'The guard will hold this gate open, even in rain or a raid.' : m === 'shut' ? 'The guard will keep this gate shut. Your own ants can still pass.' : 'The guard decides: she shuts for rain and enemies.', m === 'open' ? 'fact' : 'good'); inspect(gateCard(k)); }
function gateWiden(k) { const sp = gateSpan(KX(k), KY(k)); if (!sp) { toast('This opening is too wide to guard. Pick a spot no more than 3 ants wide.'); return; } const m = gateModes()[k]; for (const c of sp) { S.gates.add(c); if (m) gateModes()[c] = m; } GINFO.clear(); nestTick(); toast('More guards joined, so the whole opening is covered.', 'good'); inspect(gateCard(k)); }
function gateCard(k) { const x = KX(k), y = KY(k), m = gateModes()[k] || 'auto', shut = S.gateClosed && S.gateClosed.has(k), sp = gateSpan(x, y), gap = !sp || sp.some(c => !S.gates.has(c)), n = gateGroup(k).length;
  const why = m === 'shut' ? 'Shut, because you told her to keep it closed.' : m === 'open' ? 'Held open, because you told her to.' : shut ? (S.gateWhy === 'rain' ? 'Shut to keep the rain out.' : 'Shut: enemies are close!') : 'Open. She shuts it by herself when rain or enemies come.';
  const b = (v, l) => `<button class="btn ${m === v ? '' : 'ghost'}" style="flex:1;min-height:44px;padding:8px 4px" aria-pressed="${m === v}" onclick="gateSet(${k},'${v}')">${l}</button>`;
  return { custom: 'Door-head gate', gate: k, desc: `${why} ${n > 1 ? n + ' guards block' : 'A guard blocks'} the tunnel with ${n > 1 ? 'their' : 'her'} flat head${n > 1 ? 's' : ''}. Water and enemies can't get past a shut gate, but your own ants can.${gap ? ' This opening is wider than the gate, so things can slip around it.' : ''}`, extra: `<div style="display:flex;gap:6px;margin-top:8px">${b('auto', 'Auto')}${b('open', 'Open')}${b('shut', 'Shut')}</div>`, act: gap && sp ? ['Add guards to fill the gap', `gateWiden(${k})`] : null, fact: 'doorhead', x, y }; }
(() => { const hl = window.hoverLabel; window.hoverLabel = function (tx, ty) { const k = S.gates && S.gates.size ? gateAt(tx, ty) : null; if (k !== null) return ['Door-head gate', (S.gateClosed && S.gateClosed.has(k) ? 'Shut' : 'Open') + '. Tap to control it']; return hl.apply(this, arguments); };
  const st = window.smallThingAt; window.smallThingAt = function (tx, ty) { const k = S.gates && S.gates.size ? gateAt(tx, ty) : null; return k !== null ? gateCard(k) : st.apply(this, arguments); };
  // a busy doorway always has ants in it, so a tap here means the gate
  const pa = window.pickAt; window.pickAt = function (tx, ty) { if (S.site !== 'pick' && S.gates && S.gates.size) { const k = gateAt(tx, ty); if (k !== null) { inspect(gateCard(k)); return; } } return pa.apply(this, arguments); };
  const rs = window.restore; window.restore = function () { GP.clear(); GINFO.clear(); S.gateClosed = new Set(); return rs.apply(this, arguments); }; })();
X50.ticks.push(() => { S.gateSet = new Set(S.gates); const M = gateModes(); for (const k in M) if (!S.gates.has(+k)) delete M[k]; });
