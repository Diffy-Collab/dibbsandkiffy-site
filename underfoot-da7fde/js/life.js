// The 50-idea expansion, part 1: a shared base (saved state, a once-a-second tick, a drawing pass, the Orders screen)
// and real ant behavior: scent view, food sharing, warm pupae, day and night shifts, leaf sponges, seed planting.
'use strict';
const X50 = { ticks: [], draws: [], orders: [], fx: [] };
function x50() { S.x50 ||= {}; return S.x50; }
function x50fact(id, cat, t, x) { let f = FACTS.find(f => f.id === id); if (!f) { f = { id, cat, t, x }; FACTS.push(f); } FACT[id] ||= f; } // FACT is the lookup unlock() checks; without it these pages could never be unlocked
// saved with the game; older saves simply start empty
let TOLD = null; { const ns = window.newState; window.newState = function () { const r = ns.apply(this, arguments); if (TOLD && S) for (const k in TOLD) if (ONCE.test(k)) S[k] = TOLD[k]; return r; }; } // put back before anything in the save runs: loading already does one round of checks
const ONCE = /(Tip|Warn|Warned|Warn80|Told)$/; // tips and warnings that show once in a colony's life: kept in the save, so loading it doesn't repeat them
(() => {
  const ser = window.serialize; window.serialize = function () { const d = ser.apply(this, arguments); if (d) { d.x50 = S.x50 || {}; const T1 = {}; for (const k in S) if (ONCE.test(k) && S[k]) T1[k] = S[k]; d.x50.told = T1; } return d; };
  const res = window.restore; window.restore = function (d) { window._x50Hold = 1; TOLD = (d && d.x50 && d.x50.told) || (d && (d.ants || []).some(a => a.caste === 'major') ? { majorTip: 1 } : null); try { var r = res.apply(this, arguments); } finally { window._x50Hold = 0; TOLD = null; } S.x50 = (d && d.x50) || {}; const T1 = S.x50.told; if (T1) { for (const k in T1) if (ONCE.test(k)) S[k] = T1[k]; } else if (S.ants.some(a => a.caste === 'major')) S.majorTip = 1; return r; };
  const ct = window.colonyTick; window.colonyTick = function (...a) { const r = ct.apply(this, a); try { if (S && !S.demo && !window._x50Hold && S.t - (S.x50T || 0) >= 1) { S.x50T = S.t; for (const f of X50.ticks) { try { f(); } catch (e) { console.error(e); } } } } catch (e) { console.error(e); } return r; };
  // things that stand on the ground (bug hotel, weather vane, radio, memorial stones, dump, fence) are painted before the creatures, so nobody walks behind them
  const isBack = f => f.back ??= /X\.hotels\)|drawVane\(|S\.memorial \|\||X\.dump;|region !== 'backyard'|= X\.radio/.test(String(f));
  const de = window.drawEnts; window.drawEnts = function (tx0, tx1, ty0, ty1) { for (const f of X50.draws) if (isBack(f)) { try { f(tx0, tx1, ty0, ty1); } catch (e) { console.error(e); } } return de.apply(this, arguments); };
  const du = window.drawUpgrades; window.drawUpgrades = function (tx0, tx1, ty0, ty1) { const r = du ? du.apply(this, arguments) : undefined; for (const f of X50.draws) { if (isBack(f)) continue; try { f(tx0, tx1, ty0, ty1); } catch (e) { console.error(e); } } return r; };
})();
const nearTile = (x, y, tx0, tx1, ty0, ty1) => x >= tx0 - 1 && x <= tx1 + 1 && y >= ty0 - 1 && y <= ty1 + 1;
const isFighter = a => a.caste === 'soldier' || a.caste === 'major';

// ---------- the Orders screen: colony-wide choices from every new system ----------
function ordersScreen() {
  const card = document.querySelector('#modal .ordcard'), st = card ? card.scrollTop : 0;
  const OP = { shifts: 'n:shifts', quar: 'n:quar', radio: 'n:radio', wt: 'n:water', squads: 'f:#e0503c', bp: 'n:plan', diet: 'n:diet', herd: 's:aphids', move: 'n:move', quiz: 'n:quiz', class: 'n:school', school: 'n:school', stream: 'n:stream', access: 'n:access', pip: 'n:pip', photo: 'n:photo', hosts: 'q:kiffy' }, EXTRA = ['quiz', 'class', 'school', 'stream', 'access', 'pip', 'photo', 'hosts'];
  const wrap = (t, id) => { if (id === 'rlv' || id === 'herd') return t; const i = t.search(/<span (class="seg"|style=)/); return i < 0 ? `<div>${t}</div>` : `<div>${t.slice(0, i)}</div>${t.slice(i)}`; };
  const sec = o => `<div class="ordsec ${o.id === 'rlv' ? 'full' : ''}">${o.id === 'rlv' ? '' : `<span class="pp">${o.id === 'hosts' ? '<span class="hostp"></span>' : pic(OP[o.id] || 't:4')}</span>`}<b>${o.title}</b><div class="ordb">${wrap(o.html(), o.id)}</div></div>`;
  const L = X50.orders.filter(o => !o.show || o.show()), grp = (t, l) => l.length ? `<h3>${t}</h3><div class="ordg">${l.map(sec).join('')}</div>` : '';
  modal(`<div class="card ordcard cw ordc">${cx()}<div class="sub">Colony</div><h2>Orders</h2><p class="lead">Your ants follow these until you change them.</p>${grp('Colony', L.filter(o => !EXTRA.includes(o.id) && o.id !== 'rlv'))}${grp('Rooms', L.filter(o => o.id === 'rlv'))}${grp('Extras', L.filter(o => EXTRA.includes(o.id)))}</div>`, { dismiss: true });
  const c2 = document.querySelector('#modal .ordcard'); if (c2) { c2.scrollTop = st; for (const h of c2.querySelectorAll('.hostp')) for (const w of ['dibbs', 'kiffy']) { const im = penguinImg(w); h.append(im.cloneNode ? im.cloneNode() : Object.assign(new Image(), { src: im })); } }
}
const ordBtn = (label, on, act, title) => `<button class="btn ${on ? 'sun' : 'ghost'}" style="padding:6px 12px;min-height:0;font-size:13px;margin:4px 6px 0 0" ${title ? `title="${title}"` : ''} onclick="${act};ordersScreen()">${label}</button>`;
(() => {
  const side = document.getElementById('side'), ref = document.getElementById('bUpg') || document.getElementById('bDisc');
  if (side && !document.getElementById('bOrd')) {
    const b = document.createElement('button'); b.className = 'sbtn hidden'; b.id = 'bOrd'; b.setAttribute('aria-label', 'Orders');
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4h6l1 2h3v15H5V6h3z"/><path d="M9 11h6M9 15h6"/></svg>Orders';
    b.onclick = () => ordersScreen(); if (ref && ref.nextSibling) side.insertBefore(b, ref.nextSibling); else side.appendChild(b);
  }
  if (typeof DOCK_PRI !== 'undefined') DOCK_PRI.bOrd = 57;
  setInterval(() => { try { const b = document.getElementById('bOrd'); if (!b || !S || S.demo) return; const on = workers().length >= 4; if (b.classList.contains('hidden') === on) { b.classList.toggle('hidden', !on); if (typeof layoutDock === 'function') layoutDock(); } } catch (e) { } }, 900);
})();

// ---------- 1. scent view: food trails (gold), the way home (blue), danger (red) ----------
x50fact('scents', 'Colony', 'A language of smells', 'Ants talk mostly with pheromones, scent chemicals. One smell marks a trail to food, another means "danger, come and help", and the nest itself has a smell that guides ants home. A single ant can make more than ten different signals.');
X50.ticks.push(() => {
  S.scH ||= new Map(); S.scD ||= new Map();
  for (const a of S.ants) if (!a.dead && !a.carry && !a.flying) { const k = K(a.x, a.y); S.scH.set(k, Math.min(1, (S.scH.get(k) || 0) + 0.18)); }
  for (const c of S.ents) { if (c.dead || !c.def || !c.def.hostile || Math.abs(c.x - S.home.x) > 160) continue; if (!nearestAnt(c.px, c.py, 4)) continue;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const k = K(c.x + dx, c.y + dy); S.scD.set(k, Math.min(1, (S.scD.get(k) || 0) + 0.5)); } }
  for (const m of [S.scH, S.scD]) for (const [k, v] of m) { const nv = v * (m === S.scD ? 0.86 : 0.9); if (nv < 0.05) m.delete(k); else m.set(k, nv); }
});
(() => { const kd = window.killAnt; window.killAnt = function (a, why) { try { if (S.scD && a) for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) S.scD.set(K(a.x + dx, a.y + dy), 1); } catch (e) { } return kd.apply(this, arguments); }; })();
(() => { const tt = window.toggleTrails; window.toggleTrails = function () { const r = tt.apply(this, arguments); if (showTrails && !x50().scentTold) { x50().scentTold = 1; toast('Scent view: gold trails lead to food, blue ones lead home, red means danger.', 'fact', 'scents'); unlock('scents'); } return r; }; })();
const ALARM_PUFF = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,70,55,1)'); gr.addColorStop(0.45, 'rgba(255,60,50,.45)'); gr.addColorStop(1, 'rgba(255,50,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return c; })();
X50.draws.push((tx0, tx1, ty0, ty1) => {
  if (!showTrails || cam.z < 5 || !S.scH) return; const z = cam.z, pu = 0.6 + 0.4 * Math.sin(S.t * 5);
  ctx.save();
  for (const [k, v] of S.scH) { const x = KX(k), y = KY(k); if (!nearTile(x, y, tx0, tx1, ty0, ty1) || (S.pher && S.pher.get(k) > 0.2)) continue; ctx.fillStyle = `rgba(110,180,255,${(v * 0.35).toFixed(2)})`; ctx.beginPath(); ctx.arc(wsx(x + 0.5), wsy(y + 0.75), z * 0.09, 0, TAU); ctx.fill(); }
  // alarm scent: soft overlapping red haze (one blurred puff per tile) that breathes, instead of a grid of hard red dots
  for (const [k, v] of S.scD) { const x = KX(k), y = KY(k); if (!nearTile(x, y, tx0, tx1, ty0, ty1)) continue; ctx.globalAlpha = Math.min(1, v * 0.22 * pu); const r = z * 1.1; ctx.drawImage(ALARM_PUFF, wsx(x + 0.5) - r, wsy(y + 0.5) - r, r * 2, r * 2); }
  ctx.globalAlpha = 1;
  ctx.restore();
});

// ---------- 2. food passed mouth to mouth ----------
X50.ticks.push(() => {
  for (const r of S.ants) { if (r.dead || r.carry || r.hunger > 45 || r.caste === 'queen' || (r.shareT || 0) > S.t) continue;
    const g = S.ants.find(o => o !== r && !o.dead && (o.carry === 's' || o.replete || o.hunger > 85) && o.hunger > 50 && Math.abs(o.px - r.px) < 1.4 && Math.abs(o.py - r.py) < 1.2);
    if (!g) continue;
    r.hunger = Math.min(100, r.hunger + 30); g.hunger = Math.max(30, g.hunger - 8); r.shareT = S.t + 12; r.goal = 'Sharing food with a nestmate';
    X50.fx.push({ k: 'share', a: g, b: r, t: 1.4, t0: 1.4 }); S.stats.shared = (S.stats.shared || 0) + 1;
    if (!x50().shareTold) { x50().shareTold = 1; toast('Two ants are sharing food mouth to mouth. Real ants pass liquid food around the whole colony this way.', 'fact', 'troph', r); unlock('troph'); }
  }
});

// ---------- 3. pupae kept warm by day, deep and steady by night ----------
x50fact('pupawarm', 'Life cycle', 'Moving the babies', 'Nurse ants carry pupae up to warm chambers near the sun-heated surface during the day, and back down to deeper, steadier rooms at night. Warmth helps the pupae develop faster.');
(() => {
  const bm = window.broodMult, bf = window.bestFreeMult;
  const warmK = (stage, x, y) => { if (stage !== 'pupa') return 1; const d = y - surf(x); return !isNight() ? (d <= 7 ? 1.2 : 1) : (d >= 10 ? 1.1 : 1); };
  window.broodMult = function (stage, room, x, y) { return bm.apply(this, arguments) * (room && BROODROOM[room] ? warmK(stage, x, y) : 1); };
  window.bestFreeMult = function (stage) { const m = bf.apply(this, arguments); if (stage !== 'pupa') return m; return m * (!isNight() ? (S.warmFree ? 1.2 : 1) : (S.deepFree ? 1.1 : 1)); };
})();
X50.ticks.push(() => {
  let wf = false, df = false;
  if (S.broodAt) for (const [k, r] of S.rooms) { if (!BROODROOM[r] || !roomOf(k) || getT(KX(k), KY(k)) !== T.AIR) continue; if ((S.broodAt.get(k) || 0) >= (ROOMS[r].brood || 0)) continue; const d = KY(k) - surf(KX(k)); if (d <= 7) wf = true; if (d >= 10) df = true; if (wf && df) break; }
  if ((S.warmFree !== wf || S.deepFree !== df) && S.brood.some(b => b.stage === 'pupa') && !x50().pupaTold && wf && df) { x50().pupaTold = 1; toast('Nurses now carry pupae up to warm rooms by day and down to deep rooms at night.', 'fact', 'pupawarm'); unlock('pupawarm'); }
  S.warmFree = wf; S.deepFree = df;
});

// ---------- 9. seeds the ants drop sprout into flowers near the nest ----------
x50fact('myrmeco', 'Plants', 'Ant gardeners', 'Many plants put a tasty fatty snack on their seeds just for ants. The ants carry the seed home, eat the snack and throw the seed on their trash heap, where it sprouts. Some violets and trilliums depend on ants to spread.');
X50.ticks.push(() => {
  const d = S.day, X = x50(); if (X.seedDay === d) return; if (tod() < 0.12 || tod() > 0.3 || season() === 3) return; X.seedDay = d;
  const has = (S.tot.e || 0) > 0 || (S.roomCount && S.roomCount.midden > 0); if (!has || R() > 0.55) return;
  for (let tries = 0; tries < 8; tries++) { const x = S.home.x + Math.round((R() - 0.5) * 28), s = surf(x); if (Math.abs(x - S.home.x) < 3 || getT(x, s - 1) !== T.AIR || s >= WL - 1) continue;
    const f = mkFood('flower', x, s - 1, { amt: 3, found: true, planted: true }); if (!f) continue;
    X.planted = (X.planted || 0) + 1;
    if (!X.seedTold) { X.seedTold = 1; toast('A flower sprouted from a seed your ants dropped. Ants plant gardens without meaning to!', 'good', 'myrmeco', { x, y: s - 1 }); unlock('myrmeco'); }
    break; }
});

// ---------- 10. leaf sponges: some foragers soak up sugar with a bit of leaf and carry home twice as much ----------
x50fact('tools', 'Food', 'Ants that use tools', 'Some ants drop bits of leaf, soil or wood into sweet liquid, let it soak in, and carry the soggy sponge home. They bring back far more than they could swallow. It is one of the few kinds of tool use known in insects.');
X50.ticks.push(() => {
  for (const a of S.ants) { if (a.carry !== 's') { a.spongeChk = false; a.sponge = false; continue; } if (a.spongeChk) continue; a.spongeChk = true;
    if (a.caste === 'worker' && !a.carry2 && R() < 0.18) { a.carry2 = 1; a.sponge = true; if (!x50().toolTold) { x50().toolTold = 1; toast('A forager soaked a leaf bit in sugar to carry home twice as much. Ants use tools!', 'fact', 'tools', a); unlock('tools'); } } }
});
X50.draws.push((tx0, tx1, ty0, ty1) => {
  if (cam.z < 7) return; const z = cam.z;
  for (const a of S.ants) { if (!a.sponge || a.dead || !nearTile(a.x, a.y, tx0, tx1, ty0, ty1)) continue; const L = z * 0.45, hx = wsx(a.px + 0.5) + Math.cos(a.ang) * L * 0.75, hy = wsy(a.py + 0.5) + Math.sin(a.ang) * L * 0.75;
    ctx.fillStyle = '#6f9a34'; ctx.beginPath(); ctx.ellipse(hx, hy - z * 0.05, z * 0.13, z * 0.08, a.ang + 0.6, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,210,90,.85)'; ctx.beginPath(); ctx.arc(hx + z * 0.03, hy - z * 0.02, z * 0.04, 0, TAU); ctx.fill(); }
});

// ---------- 11. day and night shifts ----------
x50fact('shifts', 'Colony', 'Ants on shifts', 'Ants rest in many short naps, hundreds a day, instead of one long sleep. In a colony some ants are always awake, so the nest never fully stops. Some species even forage mostly at night to avoid heat and hunters.');
const onShift = a => { const X = S.x50; if (!X || !X.shifts || a.caste !== 'worker') return true; const night = isNight(); return (a.id % 2 === 0) !== night; };
(() => {
  const br = window.brain; window.brain = function (a, q) {
    if (S.x50 && S.x50.shifts && a.caste === 'worker' && !a.carry && !a.cb && !onShift(a) && underground(a.x, a.y) && a.hunger > 40 && !(S.scD && S.scD.get(K(a.x, a.y)) > 0.3)) {
      if (!roomOf(K(a.x, a.y)) && S.roomCount && S.roomCount.rest > 0 && goTo(a, (x, y, k) => roomOf(k) === 'rest', null, 3000)) { a.goal = 'Heading to rest between shifts'; return; }
      a.goal = 'Resting between shifts'; a.act = { t: 2 }; a.rested = Math.min(1, (a.rested || 0) + 0.2); return; }
    return br.apply(this, arguments);
  };
  const ns = window.upgNightSpeed; window.upgNightSpeed = function (a) { const v = ns ? ns.apply(this, arguments) : 1; return S.x50 && S.x50.shifts && a && a.caste === 'worker' && onShift(a) ? Math.max(v, 1.12) : v; };
})();
X50.orders.push({ id: 'shifts', title: 'Day and night shifts', html: () => `Two crews take turns, so work never stops. Rested ants work a little faster.<span class="seg">${ordBtn('One crew', !x50().shifts, "x50().shifts=0")}${ordBtn('Day and night', !!x50().shifts, "x50().shifts=1;unlock('shifts')")}</span>` });

// ---------- drawing for short effects ----------
X50.draws.push(() => {
  const z = cam.z; X50.fx = X50.fx.filter(f => (f.t -= 1 / 60) > 0);
  for (const f of X50.fx) {
    if (f.k === 'share' && z >= 6) { const ax = wsx(f.a.px + 0.5), ay = wsy(f.a.py + 0.5), bx = wsx(f.b.px + 0.5), by = wsy(f.b.py + 0.5), u = 1 - f.t / f.t0;
      ctx.fillStyle = 'rgba(255,205,80,.9)'; for (let i = 0; i < 3; i++) { const v = (u * 2 + i / 3) % 1; ctx.beginPath(); ctx.arc(ax + (bx - ax) * v, ay + (by - ay) * v - Math.sin(v * Math.PI) * z * 0.2, z * 0.05, 0, TAU); ctx.fill(); }
      ctx.fillStyle = `rgba(255,120,150,${(f.t / f.t0).toFixed(2)})`; const hx = (ax + bx) / 2, hy = (ay + by) / 2 - z * 0.45 - u * z * 0.3, s = z * 0.09; ctx.beginPath(); ctx.moveTo(hx, hy + s); ctx.bezierCurveTo(hx - s * 2, hy - s * 0.5, hx - s * 0.6, hy - s * 2, hx, hy - s * 0.6); ctx.bezierCurveTo(hx + s * 0.6, hy - s * 2, hx + s * 2, hy - s * 0.5, hx, hy + s); ctx.fill(); }
    if (f.draw) f.draw(f, z);
  }
});
