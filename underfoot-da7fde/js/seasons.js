// seasons.js — the rest of the year's cycles. Creatures: butterflies leave in late autumn and come back in spring, frogs and
// wolf spiders sleep through winter, aphids die back and ants keep their eggs warm underground. World: ponds freeze,
// mushrooms follow autumn rain, grass dries out, plants drop their seeds. Colony: a winter huddle, one big spring
// mating flight, and a midday rest in summer.
'use strict';
x50fact('winterfauna', 'Prey', 'Where do they go in winter?', 'Frogs sit out the winter in mud or under logs, with their hearts barely beating. Many spiders seal themselves into a burrow. Some butterflies fly south, and others wait out the cold as a chrysalis. Earthworms dig down below the frost.');
x50fact('aphideggs', 'Food', 'Ants that babysit eggs', 'In autumn, some aphids lay tiny black eggs. Cornfield ants carry aphid eggs into their nest, keep them safe all winter and set the young aphids out on fresh roots and plants in spring.');
x50fact('icepond', 'Weather', 'Life under the ice', 'Ice floats, so a pond freezes from the top down. The water underneath stays liquid, and the animals in it survive.');
x50fact('huddle', 'Colony', 'The winter huddle', 'Many ants spend winter packed together in their deepest chambers. They barely move or eat. Wood ants even sunbathe in early spring and carry the warmth back inside.');
x50fact('toadstool', 'Plants', 'Mushrooms after rain', 'A mushroom is only the fruit of a fungus that lives as fine threads in the soil. After autumn rain it can push up in a day, spread its spores and rot away within a week.');
const toHexCol = c => c[0] === '#' ? c : '#' + (c.match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map(v => Math.round(+v).toString(16).padStart(2, '0')).join('');
const seaOn = () => S && S.home && !S.demo;
function grassDry() { if (!S) return 0; const p = seasonP(); return p > 0.5 ? sstep(0.66, 0.8, p) : 1 - sstep(0.01, 0.07, p); }
const once = (X, k, ...t) => { const y = Math.floor(S.day / 24); X.seaTold ||= {}; if (X.seaTold[k] === y) return; X.seaTold[k] = y; toast(...t); };

// ---------- the turf changes color with the year (a few steps, so the ground is only repainted now and then) ----------
const GRASS0 = [C_.grass.slice(), C_.grass2.slice()]; let grassStepN = 0;
X50.ticks.push(window.grassTurn = () => { if (!S.home) return; const n = Math.round(grassDry() * 4); if (n === grassStepN) return; grassStepN = n; const k = n / 4 * 0.85, to = [[176, 150, 96], [150, 124, 76]];
  [C_.grass, C_.grass2].forEach((c, i) => { for (let j = 0; j < 3; j++) c[j] = GRASS0[i][j] + (to[i][j] - GRASS0[i][j]) * k; });
  for (const c of W.chunks.values()) if (c.cv) { let top = false; for (let i = 0; i < CH && !top; i += 4) { const s = surf(c.cx * CH + i); top = s >= c.cy * CH - 1 && s <= c.cy * CH + CH; } if (top) { c.dirty = true; c.full = true; } } });

// ---------- sleeping through winter: frogs in mud, wolf spiders in sealed burrows ----------
const HIB = { frog: 1, spider: 1 };
const hibNow = c => { const p = seasonP(), j = hash(c.id, 81, 5) * 0.03; return p > 0.735 + j || p < 0.02 + j; };
X50.ticks.push(() => { if (!seaOn()) return; const X = x50(); let n = 0;
  for (const c of S.ents) { if (!HIB[c.kind] || c.dead || c.lair !== undefined) continue; if (hibNow(c)) { if (!c.hib) { c.hib = 1; c.path = null; c.lastHit = null; if (Math.abs(c.x - S.home.x) < 90) n++; } c.stuck = S.t + 3; } else if (c.hib) { delete c.hib; c.stuck = 0; } }
  if (n) { once(X, 'hib', 'It\'s getting cold: the frogs and wolf spiders are digging in for the winter.', 'fact', 'winterfauna'); unlock('winterfauna'); }
  for (const a of S.ants) if (a.target && a.target.hib) a.target = null; });
(() => { const dc = window.drawCreature; window.drawCreature = function (c, x, y, z) { if (!c.hib) return dc.apply(this, arguments);
  c._sx = x; c._sy = y + z * 0.3; c._sr = z * 0.9; c._st = S.t; const gy = y + z * 0.5, w = z * (c.kind === 'frog' ? 1.25 : 0.8), h = z * (c.kind === 'frog' ? 0.55 : 0.34); ctx.save();
  const g = ctx.createLinearGradient(0, gy - h, 0, gy); g.addColorStop(0, '#7a5636'); g.addColorStop(1, '#4a3220'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - w, gy + z * 0.05); for (let i = 0; i <= 10; i++) { const u = i / 10, b = Math.sin(u * Math.PI); ctx.lineTo(x - w + u * w * 2, gy - h * b * (0.85 + hash(c.id, i, 82) * 0.3)); } ctx.lineTo(x + w, gy + z * 0.05); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 9; i++) { ctx.fillStyle = i % 2 ? 'rgba(255,220,170,.25)' : 'rgba(30,15,5,.35)'; const u = hash(c.id, i, 83) * 1.6 - 0.8; ctx.beginPath(); ctx.arc(x + u * w, gy - h * (1 - u * u) * hash(c.id, i, 84) * 0.8, z * 0.045, 0, TAU); ctx.fill(); }
  if (c.kind === 'spider') { ctx.fillStyle = 'rgba(240,240,235,.8)'; ctx.beginPath(); ctx.ellipse(x, gy - h * 0.62, w * 0.36, h * 0.34, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(150,150,150,.6)'; ctx.lineWidth = Math.max(0.6, z * 0.015); ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; ctx.moveTo(x, gy - h * 0.62); ctx.lineTo(x + Math.cos(a) * w * 0.36, gy - h * 0.62 + Math.sin(a) * h * 0.34); } ctx.stroke(); }
  else { const br = 0.5 + 0.5 * Math.sin(S.t * 0.7 + c.id); ctx.fillStyle = '#5f8a3c'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(x + s * w * 0.22, gy - h * 1.02, z * 0.15, z * (0.09 + br * 0.015), 0, 0, TAU); ctx.fill(); } ctx.strokeStyle = '#20300f'; ctx.lineWidth = Math.max(0.8, z * 0.025); ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(x + s * w * 0.22 - z * 0.09, gy - h * 1.02); ctx.quadraticCurveTo(x + s * w * 0.22, gy - h * 0.96, x + s * w * 0.22 + z * 0.09, gy - h * 1.02); } ctx.stroke(); }
  if (z >= 9 && !(S.x50 && S.x50.snow > 0.9)) { ctx.fillStyle = 'rgba(235,240,255,.75)'; ctx.font = `700 ${Math.round(z * 0.42)}px Nunito,sans-serif`; const t = (S.t * 0.35 + c.id) % 1; ctx.globalAlpha = 1 - t; ctx.fillText('z', x + w * 0.4 + t * z * 0.3, gy - h - z * (0.2 + t * 0.6)); }
  ctx.restore(); }; })();

// ---------- butterflies: caterpillars all spin up before the frost; adults leave ----------
(() => { const cat = AI.caterpillar, bf = AI.butterfly;
  AI.caterpillar = function (c) { if (seaOn() && seasonP() > 0.68 && c.lair === undefined && !c.path) { if (c.t0 === undefined) c.t0 = S.t; if (R() < 0.12 || seasonP() > 0.735) { pupate(c); return; } } return cat.apply(this, arguments); };
  AI.butterfly = function (c) { if (seaOn() && seasonP() > 0.64 && seasonP() < 0.95) { if (!c.leave) { c.leave = c.id % 5 === 0 ? -1 : 1; c.leaveT = S.t + R() * DAY * 0.8; c.lt1 = c.leaveT + 25; if (c.found && Math.abs(c.x - S.home.x) < 60) once(x50(), 'bfly', 'The butterflies are heading south for the winter. Their chrysalises stay behind and hatch in spring.', 'fact', 'winterfauna', c); } if (S.t > c.leaveT) return; } return bf.apply(this, arguments); }; })();
(() => { const uc = window.updateCreatures; window.updateCreatures = function (dt) { const r = uc.apply(this, arguments);
  for (const c of S.ents) if (c.leave && !c.dead && S.t > c.leaveT) { c.path = null; c.px += c.leave * 3.4 * dt; c.py -= (0.9 + Math.sin(S.t * 4 + c.id) * 1.4) * dt; c.ang = c.leave > 0 ? 0 : Math.PI; c.x = Math.round(c.px); c.y = Math.round(c.py); if (S.t > c.lt1 || season() === 3) { c.dead = true; c.gone = true; } } return r; }; })();
X50.ticks.push(() => { if (!seaOn() || S.cfg.noFood) return; if (season() === 3) for (const c of S.ents) if (c.kind === 'butterfly' && !c.dead) { c.dead = true; c.gone = true; } const X = x50(), yr = Math.floor(S.day / 24), p = seasonP(); if (p < 0.09 || p > 0.16 || X.bflyYr === yr || yr < 1) return; X.bflyYr = yr;
  for (let i = 0; i < 3; i++) { const x = Math.round(S.home.x - 45 - R() * 25), b = mkCreature('butterfly', x, surf(x) - 8, { t0: S.t, eggs: 2, sp: 0, found: true }); b.home = { x: S.home.x + Math.round((R() - 0.5) * 60), y: b.y }; } toast('The butterflies are back!', 'good', 'butterfly'); });

// ---------- aphids: herds die back in the cold; ants carry their eggs in and set them out in spring ----------
const EGG_MAX = 40;
const eggRoomK = () => S.roomCount.barn > 0 ? 'barn' : S.roomCount.eggs > 0 ? 'eggs' : S.roomCount.nursery > 0 ? 'nursery' : null;
X50.ticks.push(() => { if (!seaOn() || S.cfg.noFood) return; const X = x50(), p = seasonP(); X.apheggs ||= 0; X.awild ||= [];
  if (p > 0.64 && p < 0.99) for (const e of S.ents) { if (e.kind !== 'aphids' || e.dead || e.root || e.y >= surf(e.x)) continue;
    if (e.eggs === undefined) e.eggs = Math.max(2, Math.round(e.n * 0.8)); e.n = Math.max(0, e.n - 14 / (DAY * 2.4));
    if (e.n < 0.6 || p > 0.75) { if (X.awild.length < 80) X.awild.push({ x: e.x, y: e.y, base: e.base, name: e.name, found: e.found }); e.dead = true; e.amt = 0; } }
  // workers fetch eggs from herds near the nest
  if (p > 0.64 && p < 0.75 && X.apheggs < EGG_MAX && eggRoomK() && S.facts.has('aphid') && R() < 0.35) { const h = S.ents.find(e => e.kind === 'aphids' && !e.dead && !e.root && e.found && e.eggs > 0 && Math.abs(e.x - S.home.x) < 60 && !(e.eggW > S.t));
    if (h) { let a = null, bd = 1e9; for (const o of S.ants) if (o.caste === 'worker' && !o.dead && !o.carry && !o.eggJob && o.hunger > 45) { const d = Math.abs(o.x - h.x) + Math.abs(o.y - h.y); if (d < bd) { bd = d; a = o; } } if (a) { h.eggW = S.t + 40; a.eggJob = { h: h.id, st: 0, until: S.t + 90 }; a.path = null; a.think = 0; } } }
  // spring: the eggs hatch and the young aphids go out on fresh plants
  if (p > 0.1 && p < 0.2) { const spots = () => S.ents.filter(o => !o.dead && (o.kind === 'flower' || o.kind === 'tree' || o.kind === 'berries') && Math.abs(o.x - S.home.x) < 55 && !S.ents.some(q => q.kind === 'aphids' && !q.dead && Math.abs(q.x - o.x) < 6));
    if (X.apheggs >= 1 && R() < 0.1) { const s = spots(); if (s.length) { const o = s[Math.floor(R() * s.length)], n = Math.min(X.apheggs, 6); X.apheggs -= n; const f = mkFood('aphids', o.x, o.y, { name: 'Aphids your ants raised', n: n + 1, amt: 2, found: true }); once(X, 'aph', 'The aphid eggs hatched! Your ants are setting the young aphids out on fresh plants.', 'good', 'aphideggs', f); } }
    if (X.awild.length && R() < 0.3) { const w = X.awild.shift(); if (R() < 0.55 && !S.ents.some(q => q.kind === 'aphids' && !q.dead && Math.abs(q.x - w.x) < 5)) mkFood('aphids', w.x, w.y, { name: w.name, n: 3, base: w.base, found: false }); } } });
(() => { const br = window.brain; window.brain = function (a) { const J = a.eggJob; if (!J) return br.apply(this, arguments);
  if (S.t > J.until || a.hunger < 25 || a.carry) { a.eggJob = null; return br.apply(this, arguments); }
  if (J.st === 0) { const h = S.ents.find(e => e.id === J.h && !e.dead); if (!h) { a.eggJob = null; return br.apply(this, arguments); }
    const near = (x, y) => Math.abs(x - h.x) <= 1 && Math.abs(y - h.y) <= 1; if (near(a.x, a.y)) { a.goal = 'Picking up aphid eggs'; J.n = Math.min(3, h.eggs); h.eggs -= J.n; h.eggW = 0; J.st = J.n > 0 ? 1 : 2; J.until = S.t + 120; a.act = { t: 1.5 }; return; }
    if (goTo(a, near, null, 14000)) { a.goal = 'Going to collect aphid eggs'; return; } }
  else if (J.st === 1) { const r = eggRoomK(); if (r && roomOf(K(a.x, a.y)) === r) { const X = x50(); X.apheggs = Math.min(EGG_MAX, (X.apheggs || 0) + J.n); a.eggJob = null; a.act = { t: 1 }; once(X, 'egg', `Your ants are storing aphid eggs in the ${ROOMS[r].name.toLowerCase()}. They'll keep them warm and set the young out in spring.`, 'good', 'aphideggs', { x: a.x, y: a.y }); unlock('aphideggs'); return; }
    if (r && goTo(a, (x, y, k) => roomOf(k) === r, null, 14000)) { a.goal = 'Carrying aphid eggs to the ' + ROOMS[r].name.toLowerCase(); return; } }
  a.eggJob = null; return br.apply(this, arguments); }; })();
const aphEgg = (x, y, r) => { ctx.fillStyle = '#17110c'; ctx.beginPath(); ctx.ellipse(x, y, r * 1.35, r, 0.3, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.65)'; ctx.beginPath(); ctx.arc(x - r * 0.4, y - r * 0.35, r * 0.3, 0, TAU); ctx.fill(); };
X50.draws.push((tx0, tx1, ty0, ty1) => { const X = S.x50, z = cam.z; if (!X || z < 7) return;
  for (const a of S.ants) if (a.eggJob && a.eggJob.st === 1 && a.px > tx0 && a.px < tx1 && a.py > ty0 && a.py < ty1) for (let i = 0; i < a.eggJob.n; i++) aphEgg(wsx(a.px + 0.5) + (i - 1) * z * 0.11, wsy(a.py + 0.28), z * 0.07);
  if (!(X.apheggs > 0)) return; const r = eggRoomK(), L = r && (S.roomLabels || []).find(l => l.r === r && l.keys); if (!L || L.x < tx0 - 5 || L.x > tx1 + 5 || L.y < ty0 - 8 || L.y > ty1 + 8) return;
  let fk = null, by = -1e9; for (const k of L.keys) { const x = KX(k), y = KY(k); if (SOLID[getT(x, y + 1)] && getT(x, y) === T.AIR && y * 100 - Math.abs(x - L.x) > by) { by = y * 100 - Math.abs(x - L.x); fk = k; } } if (fk === null) return;
  const x0 = wsx(KX(fk) + 0.5), y0 = wsy(KY(fk) + 1); let n = Math.min(24, Math.ceil(X.apheggs * 0.7)), row = 0; while (n > 0) { const w = Math.min(n, Math.max(1, 7 - row)); for (let i = 0; i < w; i++) aphEgg(x0 + (i - (w - 1) / 2) * z * 0.17, y0 - z * (0.08 + row * 0.12), z * 0.075); n -= w; row++; } });

// ---------- ponds freeze from the top; the ice holds ants (and everyone else) ----------
let iceTop = new Map(), iceT = -99;
function iceScan() { iceTop = new Map(); const ice = (S.x50 && S.x50.ice) || 0; if (ice <= 0.02) { S.ice = null; return; } const v = CW / 2 / cam.z + 12, rs = [[S.home.x - 130, S.home.x + 130], [cam.x - v, cam.x + v]];
  for (const [a, b] of rs) for (let x = Math.floor(a); x <= b; x++) { if (iceTop.has(x) || surf(x) < WL - 1) continue; const y = waterTopAt(x); if (y !== null) iceTop.set(x, y); }
  if (ice > 0.35) { S.ice = new Set(); for (const [x, y] of iceTop) S.ice.add(K(x, y - 1)); } else S.ice = null; }
X50.ticks.push(() => { if (!S.home) return; const X = x50(), p = seasonP(), cold = p > 0.765 && p < 0.95; X.ice = clamp((X.ice || 0) + (cold ? 1 / (DAY * 0.9) : -1 / (DAY * 0.6)), 0, 1); if (X.ice <= 0) { if (iceTop.size) iceScan(); return; }
  if (S.t - iceT > 4 || S.t < iceT) { iceT = S.t; iceScan(); const was = X.iceOn; X.iceOn = !!(S.ice && S.ice.size); if (X.iceOn && !was) { const x = [...iceTop.keys()].sort((a, b) => Math.abs(a - S.home.x) - Math.abs(b - S.home.x))[0]; if (Math.abs(x - S.home.x) < 130) once(X, 'ice', 'The ponds have frozen over. Ants can walk across the ice until spring.', 'fact', 'icepond', { x, y: iceTop.get(x) - 1 }); unlock('icepond'); } if (was && !X.iceOn && !cold && Math.abs((iceTop.keys().next().value ?? 9e9) - S.home.x) < 200) once(X, 'thaw', 'The ice on the ponds is breaking up. Ants can\'t cross it anymore.', 'fact', 'icepond'); } });
X50.draws.push((tx0, tx1) => { const X = S.x50, ice = (X && X.ice) || 0; if (ice <= 0.02 || !iceTop.size || cam.z < 3) return; const z = cam.z, th = z * (0.12 + 0.3 * ice), firm = ice > 0.35; ctx.save();
  let run = []; const flush = () => { if (!run.length) return; const x0 = wsx(run[0][0]) - 1, x1 = wsx(run[run.length - 1][0] + 1) + 1, y = wsy(run[0][1]); const g = ctx.createLinearGradient(0, y, 0, y + th); g.addColorStop(0, '#f2fbff'); g.addColorStop(0.35, '#c4e4f4'); g.addColorStop(1, 'rgba(120,180,215,.75)'); ctx.globalAlpha = Math.min(1, 0.45 + ice); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.lineTo(x1, y + th * 0.8);
    for (let i = run.length - 1; i >= 0; i--) ctx.lineTo(wsx(run[i][0] + 0.5), y + th * (0.8 + hash(run[i][0], 3, 841) * 0.35)); ctx.lineTo(x0, y + th * 0.8); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = Math.max(1, z * 0.05); ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
    if (z >= 7) { ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = Math.max(0.7, z * 0.025); ctx.beginPath(); for (const [x] of run) { const h = hash(x, 5, 841); if (h < 0.3) { const cx = wsx(x + h * 2); ctx.moveTo(cx, y); ctx.lineTo(cx + z * 0.12, y + th * 0.4); ctx.lineTo(cx - z * 0.05, y + th * 0.8); if (h < 0.12) { ctx.moveTo(cx + z * 0.12, y + th * 0.4); ctx.lineTo(cx + z * 0.4, y + th * 0.6); } } else if (h > 0.8) { ctx.moveTo(wsx(x + 0.6), y + th * 0.5); ctx.arc(wsx(x + 0.5), y + th * 0.5, z * 0.05, 0, TAU); } } ctx.stroke(); }
    run = []; };
  for (let x = Math.floor(tx0) - 1; x <= tx1 + 1; x++) { const y = iceTop.get(x); if (y === undefined || (!firm && hash(x >> 1, 7, 841) > ice * 2.6)) { flush(); continue; } const wy = waterSurfY(x, y); if (run.length && Math.abs(run[run.length - 1][1] - wy) > 0.4) flush(); run.push([x, run.length ? run[0][1] : wy]); } flush(); ctx.restore(); });

// ---------- autumn mushrooms ----------
const SHROOM = [['#b5713a', '#8a4e22', '#f1e2c4'], ['#d9a35a', '#a8702e', '#f6ead0'], ['#8d6a52', '#5e4432', '#e8dac4']], SH_LIFE = 1.7;
X50.ticks.push(() => { if (!seaOn() || S.cfg.noFood) return; const p = seasonP(), X = x50();
  for (const e of S.ents) if (e.kind === 'shroom' && !e.dead) { const age = (S.t - e.t0) / DAY; if (age > SH_LIFE || p > 0.78) { e.dead = true; e.amt = 0; S.humus && (S.humus[e.x] = (S.humus[e.x] || 0) + 0.2); } }
  const wet = (S.rain && !S.rain.snow) || (S.lastRainEnd && S.t - S.lastRainEnd < DAY * 0.9); if (p < 0.5 || p > 0.74 || !wet || R() > 0.05) return;
  if (S.ents.filter(e => e.kind === 'shroom' && !e.dead).length >= 14) return; const x = Math.round(S.home.x + (R() - 0.5) * 150), s = surf(x); if (s >= WL || Math.abs(x - S.home.x) < 5 || getT(x, s) !== T.GRASS || getT(x, s - 1) !== T.AIR || S.ents.some(e => e.food && !e.dead && Math.abs(e.x - x) < 2 && Math.abs(e.y - s) < 4)) return;
  const n = 1 + Math.floor(R() * 2.4), e = mkFood('shroom', x, s - 1, { name: 'Wild mushroom', food: 'f', amt: 3 + n * 2, max0: 3 + n * 2, finite: true, t0: S.t, n, sp: Math.floor(R() * 3), fact: 'toadstool' }); if (Math.abs(x - S.home.x) < 50) once(X, 'shroom', 'Mushrooms are popping up after the rain. They\'re food, but they rot in a day or two.', 'fact', 'toadstool', e); });
(() => { const df = window.drawFood; window.drawFood = function (e, x, y, z) { if (e.kind !== 'shroom') return df.apply(this, arguments);
  const age = (S.t - e.t0) / DAY, g = sstep(0, 0.35, age), rot = sstep(SH_LIFE - 0.45, SH_LIFE, age), gy = y + z * 0.5, eat = 0.55 + 0.45 * Math.min(1, e.amt / (e.max0 || 6)), C = SHROOM[e.sp || 0].map(c => mixHex(c, '#3a2c20', rot * 0.75)); ctx.save(); ctx.lineJoin = 'round';
  for (let i = e.n - 1; i >= 0; i--) { const sz = (i ? 0.62 + hash(e.id, i, 85) * 0.2 : 1) * eat, H = z * 1.9 * sz * (0.15 + 0.85 * g) * (1 - rot * 0.45), bx = x + (i ? (i % 2 ? 1 : -1) * z * (0.65 + hash(e.id, i, 86) * 0.25) : 0), ln = (hash(e.id, i, 87) - 0.5) * z * 0.3 * (1 + rot * 2), cw = z * 0.95 * sz * (0.35 + 0.65 * g), ch = z * 0.6 * sz * (0.6 + 0.4 * g) * (1 - rot * 0.35), sw = z * 0.17 * sz, tx = bx + ln, ty = gy - H;
    ctx.fillStyle = C[2]; ctx.beginPath(); ctx.moveTo(bx - sw * 1.4, gy + 1); ctx.quadraticCurveTo(bx - sw * 0.7, gy - H * 0.5, tx - sw * 0.8, ty); ctx.lineTo(tx + sw * 0.8, ty); ctx.quadraticCurveTo(bx + sw * 0.8, gy - H * 0.5, bx + sw * 1.4, gy + 1); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(70,45,20,.55)'; ctx.lineWidth = Math.max(0.8, z * 0.03); ctx.stroke();
    ctx.fillStyle = mixHex(C[2], '#7a5a3a', 0.35); ctx.beginPath(); ctx.ellipse(tx, ty, cw * 0.88, ch * 0.24, 0, 0, TAU); ctx.fill();
    if (z >= 10) { ctx.strokeStyle = 'rgba(80,50,25,.45)'; ctx.lineWidth = Math.max(0.5, z * 0.015); ctx.beginPath(); for (let k = -5; k <= 5; k++) { ctx.moveTo(tx + k * sw * 0.15, ty - ch * 0.05); ctx.lineTo(tx + k * cw * 0.16, ty + ch * 0.2 * Math.sqrt(1 - (k / 6) ** 2)); } ctx.stroke(); }
    const cg = ctx.createRadialGradient(tx - cw * 0.3, ty - ch * 0.7, 0, tx, ty - ch * 0.3, cw * 1.1); cg.addColorStop(0, mixHex(C[0], '#ffffff', 0.35)); cg.addColorStop(0.5, C[0]); cg.addColorStop(1, C[1]); ctx.fillStyle = cg; ctx.beginPath(); ctx.moveTo(tx - cw, ty + ch * 0.06); ctx.bezierCurveTo(tx - cw * 0.95, ty - ch * 1.05, tx + cw * 0.95, ty - ch * 1.05, tx + cw, ty + ch * 0.06); ctx.quadraticCurveTo(tx, ty - ch * 0.14, tx - cw, ty + ch * 0.06); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(60,30,10,.6)'; ctx.lineWidth = Math.max(0.8, z * 0.03); ctx.stroke(); }
  ctx.restore(); }; })();

// ---------- seed rain: ripe plants let go of their seeds from late summer into autumn ----------
const seedK = () => { const p = seasonP(); return sstep(0.44, 0.5, p) * (1 - sstep(0.66, 0.72, p)); };
X50.ticks.push(() => { if (!seaOn() || S.cfg.noFood || S.drought) return; const k = seedK(); if (k <= 0 || (S.rain && !S.wind) || R() > 0.035 * k * (S.wind ? 2 : 1)) return; if (S.ents.filter(e => e.kind === 'seeds' && !e.dead && Math.abs(e.x - S.home.x) < 90).length >= 12) return;
  const src = S.ents.filter(e => !e.dead && (e.kind === 'flower' || e.kind === 'nuts' || e.kind === 'haws' || e.kind === 'berries') && Math.abs(e.x - S.home.x) < 80); if (!src.length) return; const o = src[Math.floor(R() * src.length)], x = o.x + Math.round((R() - 0.5) * 8 + (S.wind ? S.wind.dir * 4 : 0)), s = surf(x);
  if (s >= WL || Math.abs(x - S.home.x) < 4 || getT(x, s - 1) !== T.AIR || S.ents.some(e => e.kind === 'seeds' && !e.dead && Math.abs(e.x - x) < 2)) return; const f = mkFood('seeds', x, s - 1, { amt: 2 + Math.floor(R() * 4 * (sm('seeds') || 1)) }); once(x50(), 'seed', 'Seed time! Plants are dropping their seeds. Seeds keep for ages, so it\'s the best season to fill a granary.', 'good', 'seeds', f); });
X50.draws.push(() => { if (!S.home || cam.z < 5) return; const k = seedK(); if (k <= 0.05 || S.rain || (typeof skyVisible === 'function' && !skyVisible())) return; const z = cam.z, n = Math.round(16 * k), wd = S.wind ? S.wind.dir : 1, sp = S.wind ? 3 : 0.9; ctx.save(); ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) { const span = CW / z + 20, wx = cam.x - span / 2 + ((((hash(i, 1, 851) * span + S.t * sp * wd * (0.6 + hash(i, 2, 851)) - cam.x) % span) + span) % span), s = landTop(Math.round(wx)), wy = s - 1 - (1 - ((hash(i, 3, 851) + S.t * 0.03) % 1)) * 16, x = wsx(wx), y = wsy(wy) + Math.sin(S.t * 1.4 + i) * z * 0.3, r = Math.max(2.5, z * 0.24); if (y < -20 || y > CHh + 20) continue;
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = Math.max(0.6, z * 0.018); ctx.beginPath(); for (let j = -3; j <= 3; j++) { ctx.moveTo(x, y); ctx.lineTo(x + Math.sin(j * 0.38) * r, y - Math.cos(j * 0.38) * r); } ctx.moveTo(x, y); ctx.lineTo(x, y + r * 0.9); ctx.stroke(); ctx.fillStyle = '#7a5630'; ctx.beginPath(); ctx.ellipse(x, y + r * 1.1, r * 0.13, r * 0.3, 0, 0, TAU); ctx.fill(); } ctx.restore(); });

// ---------- the winter huddle, and foraging that follows the season ----------
let hdlA = null, hdlT = -99;
function huddleSpot() { if (S.t - hdlT < 15 && S.t >= hdlT) return hdlA; hdlT = S.t; hdlA = null; let bs = -1e9; const W0 = { winterhall: 60, rest: 12, queen: 14, nursery: 10, barracks: 2 };
  for (const L of S.roomLabels || []) { if (!L.keys || W0[L.r] === undefined) continue; const d = L.y - surf(L.x), sc = W0[L.r] + Math.min(30, d) + Math.min(10, L.keys.length / 3); if (sc > bs) { let fl = null, fb = 1e9; for (const k of L.keys) { const x = KX(k), y = KY(k); if (getT(x, y) === T.AIR && SOLID[getT(x, y + 1)]) { const q = Math.abs(x - L.x) - y * 0.5; if (q < fb) { fb = q; fl = k; } } } if (fl !== null) { bs = sc; hdlA = { x: KX(fl), y: KY(fl), r: L.r }; } } } return hdlA; }
const foodLow = () => (S.tot ? S.tot.food : 0) < S.ants.length * 0.35, fatOn = id => typeof upgOn === 'function' && upgOn(id);
const midday = () => season() === 1 && !S.rain && tod() > 0.24 && tod() < 0.42;
// most turns in winter an ant simply goes and huddles, before looking for chores. Nurses take turns, soldiers keep watch,
// and nobody rests through an attack, a flood or a food shortage.
function goHuddle(a) { const h = huddleSpot(); if (!h) return false; const d = dist(a.x, a.y, h.x, h.y); if (d <= 3.4) { a.hud = S.t + 12; a.goal = 'Huddling to keep warm'; a.act = { t: 4 + R() * 5 }; return true; }
  if (goTo(a, (x, y) => dist(x, y, h.x, h.y) < 1.2 + (a.id % 5) * 0.5, null, 12000)) { a.goal = 'Joining the winter huddle'; return true; } return false; }
(() => { const br = window.brain; window.brain = function (a) { if (seaOn() && winter() && S.mode !== 'challenge' && !a.carry && !a.next && !a.eggJob && a.hunger >= 45 && a.caste !== 'queen' && a.caste !== 'soldier' && a.caste !== 'major' && a.caste !== 'alate' && tAt(a.x, a.y) !== T.WATER && !(a.swarmT > S.t) && !foodLow() && !(S.needNurse && a.job === 'nurse') && S.ants.length > 6 && !((S.x50 && S.x50.inc) || []).some(i => i.kind !== 'winter')
      && hash(a.id, Math.floor(S.t / 45), 90) < (a.job === 'nurse' ? 0.4 : S.digs.size && a.job === 'dig' ? 0.45 : fatOn('fat') ? 0.4 : 0.72) && goHuddle(a)) return; return br.apply(this, arguments); };
  const fo = JOBS.forage; JOBS.forage = function (a) { if (seaOn() && S.mode !== 'challenge' && S.ants.length > 6 && !foodLow()) {
      if (winter() && !fatOn('fat') && hash(a.id, S.day, 88) < 0.85) return false;
      if (midday() && underground(a.x, a.y) && !(S.awnings && S.awnings.size && hash(a.id, 1, 89) < 0.5)) { a.goal = 'Resting through the midday heat'; a.act = { t: 3 + R() * 3 }; if (R() < 0.05) once(x50(), 'noon', 'It\'s hot out. In summer, foragers rest at midday and work mornings, evenings and nights. Leaf canopies let some keep going.', 'fact', 'nocturnal'); return true; } }
    return fo.apply(this, arguments); };
  const un = window.upgNightSpeed; if (un) window.upgNightSpeed = function (a) { const v = un.apply(this, arguments); return season() === 1 ? Math.max(v, 1) : v; }; })(); // summer nights are warm: no slowdown
X50.ticks.push(() => { if (!seaOn() || !winter()) return; const H = S.ants.filter(a => !a.dead && a.hud > S.t); if (H.length < 4) return; const save = 100 / (2.3 * DAY) * 0.4 * Math.min(0.5, H.length * 0.03); for (const a of H) a.hunger = Math.min(100, a.hunger + save); once(x50(), 'hud', 'Your ants have gathered in a winter huddle. The bigger the huddle, the less food each ant needs.', 'fact', 'huddle', huddleSpot()); unlock('huddle'); });

// ---------- one big spring mating flight ----------
// the first clear morning from day 5 of spring on; ants all over the land fly on the same day
function matingDay() { const d = S.day % 24, T0 = tod(); if (S.rain || T0 < 0.08 || T0 > 0.45) return false; if (S.mode === 'challenge' || S.demo) return season() <= 1; const X = x50(), yr = Math.floor(S.day / 24); if (d < 4 || d > 7) return false; if (X.mateYr === yr) return X.mateDay === S.day; return true; }
X50.ticks.push(() => { if (!seaOn() || S.mode === 'challenge' || !matingDay()) return; const X = x50(), yr = Math.floor(S.day / 24); if (X.mateYr === yr || tod() < 0.12) return; X.mateYr = yr; X.mateDay = S.day; const n = S.ants.filter(a => a.caste === 'alate' && !a.dead).length;
  for (const a of S.ants) if (a.caste === 'alate') { a.path = null; a.act = null; a.think = 0; } toast(n ? `It's the day of the mating flight! ${n === 1 ? 'Your young queen is' : 'Your ' + n + ' young queens are'} taking to the sky with ants from all over.` : 'It\'s the day of the mating flight! Winged ants from all over are filling the sky. Raise young queens from the Colony screen and you can send some up too.', 'good', 'nuptial', { x: S.home.x, y: surf(S.home.x) - 6 }); });
(() => { const uf = window.updateFlyers; window.updateFlyers = function () { const f0 = S.stats.flights; const r = uf.apply(this, arguments); const n = S.stats.flights - f0; if (n > 0 && seaOn() && S.mode !== 'challenge' && typeof addResearch === 'function') addResearch(8 * n); return r; }; })();
X50.draws.push(() => { if (!seaOn() || cam.z < 4) return; const X = S.x50; if (!X || X.mateDay !== S.day || S.rain) return; const t = tod(), k = sstep(0.12, 0.17, t) * (1 - sstep(0.4, 0.47, t)); if (k <= 0 || (typeof skyVisible === 'function' && !skyVisible())) return; const z = cam.z, n = Math.round(46 * k); ctx.save();
  for (let i = 0; i < n; i++) { const span = CW / z + 16, wx0 = cam.x - span / 2 + (((hash(i, 1, 861) * span - cam.x) % span) + span) % span, u = (hash(i, 2, 861) + S.t * (0.035 + hash(i, 3, 861) * 0.03)) % 1, x = wsx(wx0 + Math.sin(u * 14 + i) * (0.8 + u * 2)), y = wsy(landTop(Math.round(wx0)) - 1 - u * 26); if (y < -10 || y > CHh) continue; const q = i % 4 === 0, r = Math.max(1.6, z * (q ? 0.17 : 0.11)), f = Math.sin(S.t * 40 + i * 3) * 0.6; ctx.globalAlpha = Math.min(1, u * 8, (1 - u) * 4);
    ctx.fillStyle = 'rgba(225,238,250,.75)'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(x + s * r * 0.5, y - r * 0.9, r * 1.5, r * 0.45, s * (-0.7 + f * 0.4), 0, TAU); ctx.fill(); }
    ctx.fillStyle = q ? '#6e2a16' : '#2a1a14'; ctx.beginPath(); ctx.ellipse(x - r * 0.8, y, r * 0.75, r * 0.5, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(x + r * 0.1, y, r * 0.38, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(x + r * 0.8, y - r * 0.05, r * 0.36, 0, TAU); ctx.fill(); } ctx.restore(); });

// ---------- leaf nests: checked once a day so each one still has a branch to stand on (canopy.js) ----------
X50.ticks.push(() => { if (!S.home || S.demo) return; const k = W.seed + '|' + S.day + '|' + (S.leafNests || []).length; if (k === nestChk && (S.nestK || !(S.leafNests || []).length)) return; nestChk = k; nestsSettle(); });

// ---------- aphid leaves and ants must hang on to something real ----------
const leafy = (x, y) => { const t = tAt(x, y); return t === T.LEAF || t === T.WOOD; };
function aphidHeld(x, y) { if (SOLID[tAt(x, y + 1)] || leafy(x, y) || (S.stems && S.stems.has(K(x, y)))) return true; for (const [dx, dy] of N4) if (leafy(x + dx, y + dy)) return true; return false; }
let holdT = -99; X50.ticks.push(() => { if (!S.home || S.demo || (S.t - holdT < 5 && S.t >= holdT)) return; holdT = S.t;
  for (const e of S.ents) { if (e.kind !== 'aphids' || e.dead || e.root || e.y >= surf(e.x) || Math.abs(e.x - S.home.x) > 260 || aphidHeld(e.x, e.y)) continue; const tr = leafTree(e.x, e.y); if (tr && leafF(tr) < 0.5) continue; /* a bare tree keeps its place for spring */
    let best = null, bd = 1e9; for (let dy = -7; dy <= 9; dy++) for (let dx = -9; dx <= 9; dx++) { const x = e.x + dx, y = e.y + dy, d = Math.abs(dx) + Math.abs(dy); if (d < bd && y < surf(x) && tAt(x, y) === T.LEAF) { bd = d; best = [x, y]; } }
    if (!best) { let y = e.y; while (y < surf(e.x) - 1 && !SOLID[tAt(e.x, y + 1)]) y++; best = [e.x, y]; } e.x = best[0]; e.y = best[1]; if (e.px !== undefined) { e.px = e.x; e.py = e.y; } }
  for (const a of S.ants) if (!a.dead && !a.falling && !a.flying && !a.path && a.caste !== 'queen' && a.y < surf(a.x) - 1 && tAt(a.x, a.y) === T.AIR && !walk(a.x, a.y, a.raft)) antFall(a, R() < 0.5 ? -1 : 1, 'Lost its grip'); });
