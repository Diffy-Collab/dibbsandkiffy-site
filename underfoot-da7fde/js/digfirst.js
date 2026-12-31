// digfirst.js — "Dig first": put some dig marks ahead of the rest. Marks you pick turn orange and diggers go there before anything else.
// If plain marks lie between the ants and your pick, the shortest way through them is dug first too.
'use strict';
let DFON = false; // the Dig first button, while the Dig tool is out
const dfMap = () => x50().dfirst ||= {};
const dfHas = k => !!(S && S.x50 && S.x50.dfirst && S.x50.dfirst[k]);
const dfAny = () => { const D = S && S.x50 && S.x50.dfirst; if (D) for (const k in D) return true; return false; };
function dfTip() { const X = x50(); if (X.dfTip) return; X.dfTip = 1; toast('Orange marks get dug first. Spare diggers keep working on the rest.', 'fact'); }
// everything marked that hangs together with this mark
function dfGroup(k0) { const G = new Set([k0]), q = [k0]; while (q.length && G.size < 4000) { const k = q.pop(), x = KX(k), y = KY(k); for (const [dx, dy] of N8) { const n = K(x + dx, y + dy); if (S.digs.has(n) && !G.has(n)) { G.add(n); q.push(n); } } } return G; }
function dfWhole(k0) { const F = dfFind(k0); if (F) { const on = !dfHas(k0); dfSet(F, on); if (on) dfTip(); return; } const D = dfMap(), on = !D[k0]; for (const k of dfGroup(k0)) { if (on) D[k] = 1; else delete D[k]; } computeDigReach(); if (on) dfTip(); }
// a buried find is one job: every bit of soil still covering it, marked or not
function dfFind(k) { const x = KX(k), y = KY(k); if (!(DIGT[getT(x, y)] > 0) || typeof bigThings !== 'function') return null; const o = bigThings(x, x, y, y).find(o => o.u && !o.hid && bigMaskOf(o)[(y - o.y0) * o.w + x - o.x0] && bigTouched(o)); return o ? dfSoil(o) : null; }
function dfSoil(o) { const M = bigMaskOf(o), L = []; for (let b = 0; b < o.h; b++) for (let a = 0; a < o.w; a++) { const x = o.x0 + a, y = o.y0 + b; if (M[b * o.w + a] && DIGT[getT(x, y)] > 0) L.push(K(x, y)); } return L; }
function dfSet(L, on) { const D = dfMap(); for (const k of L) { if (on) { S.digs.add(k); if (S.fills) S.fills.delete(k); D[k] = 1; } else delete D[k]; } computeDigReach(); }
function bigFirst(key, x, y) { const o = bigThings(x, x, y, y).find(q => q.key === key); if (!o) return; const L = dfSoil(o), on = !L.every(dfHas); dfSet(L, on); if (on) dfTip(); inspect(smallThingAt(x + 0.5, y + 0.5)); }
function dfToggle() { DFON = !DFON; if (DFON) { touchRub = false; dfTip(); } dfBar(); tbarSync(); }

// ---------- which marks to work on right now: the picked ones, and the shortest way to them ----------
{ const cr = window.computeDigReach; window.computeDigReach = function () { const r = cr.apply(this, arguments); S._dfNow = null; if (!dfAny()) return r; const D = S.x50.dfirst, Q = new Set((S.x50.bpQ) || []), want = [];
    for (const ks in D) { const k = +ks; if (S.digs.has(k)) { if (S.digOK.has(k)) want.push(k); } else if (!Q.has(k)) delete D[ks]; } if (!want.length) return r;
    const from = new Map(), q = []; for (const k of S.digOK) { const x = KX(k), y = KY(k); if (N4.some(([dx, dy]) => walk(x + dx, y + dy, false) && seen(x + dx, y + dy))) { from.set(k, null); q.push(k); } }
    for (let i = 0; i < q.length; i++) { const k = q[i], x = KX(k), y = KY(k); for (const [dx, dy] of N4) { const n = K(x + dx, y + dy); if (S.digOK.has(n) && !from.has(n)) { from.set(n, k); q.push(n); } } }
    const now = new Set(); for (let k of want) while (k !== null && k !== undefined && !now.has(k)) { now.add(k); k = from.get(k); }
    S._dfNow = now; return r; }; }
const dfFree = k => S._dfNow.has(k) && S.digs.has(k) && !((S.busy.get(k) || 0) > S.t);
const dfNext = (x, y) => { if (!S._dfNow || !S._dfNow.size) return null; for (const [dx, dy] of N4) { const k = K(x + dx, y + dy); if (dfFree(k)) return k; } return null; };
{ const dn = window.digNeighbor; window.digNeighbor = function (x, y) { const k = dfNext(x, y); return k !== null ? k : dn.apply(this, arguments); };
  const DFG = 'Going to the dig-first spot', dj = JOBS.dig; JOBS.dig = function (a) {
    if (S.digs.size && S._dfNow && S._dfNow.size && !(a.dfT > S.t)) { let open = 0; for (const k of S._dfNow) if (dfFree(k)) { const x = KX(k), y = KY(k); if (N4.some(([dx, dy]) => walk(x + dx, y + dy, false))) open++; if (open > 7) break; }
      if (open) { let going = 0; for (const o of S.ants) if (o.goal === DFG && o !== a) going++; if (going < open * 4 + 2) { if (goTo(a, (x, y) => dfNext(x, y) !== null, () => doDig(a), 20000)) { a.goal = DFG; return true; } a.dfT = S.t + 8; } } }
    return dj.apply(this, arguments); }; }

// ---------- painting with Dig first on: new marks and marks you paint over turn orange. Start on an orange one to turn them back ----------
{ const ao = window.applyOne; window.applyOne = function (x, y) { if (tool !== 'dig' || !DFON || touchRub || strokeErase === true || !S) return ao.apply(this, arguments); const k = K(x, y), D = dfMap(); if (paintSet && paintSet.has(k)) return; const st = paintSet || {}; st.df ??= D[k] ? -1 : 1; strokeErase = false; { const F = !(st.fd && st.fd.has(k)) && dfFind(k); if (F) { const G = st.fd ||= new Set(); for (const q of F) G.add(q); dfSet(F, st.df > 0); } if (st.fd && st.fd.has(k)) { if (paintSet) paintSet.add(k); return; } } // one tap on a find takes all of it
    if (st.df < 0) { if (paintSet) paintSet.add(k); delete D[k]; return; } const r = ao.apply(this, arguments); if (S.digs.has(k)) D[k] = 1; return r; };
  const ps = window.previewState; window.previewState = function (x, y) { if (tool === 'dig' && DFON && S.digs.has(K(x, y))) return 'ok'; return ps.apply(this, arguments); };
  const st = window.setTool; window.setTool = function (t) { if (t !== 'dig') DFON = false; const r = st.apply(this, arguments); if (tool !== 'dig') DFON = false; dfBar(); return r; }; }

// ---------- the button, for a mouse. On a touch screen it sits in the tool bar (phone.js) ----------
function dfBar() { if (TOUCH) return; let el = $('dfbar'); if (!el) { el = document.createElement('div'); el.id = 'dfbar'; el.className = 'panel hidden'; el.innerHTML = '<button onclick="dfToggle()"><i></i><span><b>Dig first</b><small></small></span></button>'; $('hud').append(el); const s = document.createElement('style'); s.textContent = `#dfbar{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(var(--dockH,72px) + 16px);padding:5px;z-index:7}#dfbar.hidden{display:none}#dfbar button{display:flex;align-items:center;gap:9px;min-height:42px;padding:4px 14px 4px 9px;border-radius:9px;color:var(--txt);font:600 12px Nunito,sans-serif;text-align:left;background:linear-gradient(180deg,rgba(255,255,255,.12),rgba(0,0,0,.18));box-shadow:inset 0 0 0 1px rgba(0,0,0,.45)}#dfbar b{display:block;font-size:14px;color:#ffd27a}#dfbar i{width:26px;height:26px;border-radius:7px;border:2px solid #ffb347;background:rgba(255,140,30,.45) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6 12l6-6 6 6M6 19l6-6 6 6'/%3E%3C/svg%3E") center/18px no-repeat}#dfbar .on{background:linear-gradient(180deg,#ffd08a,#f59e0b);color:#2a1608}#dfbar .on b{color:#2a1608}`; document.head.append(s); }
  const on = !!S && !S.demo && tool === 'dig' && S.site !== 'pick'; el.classList.toggle('hidden', !on); const b = el.querySelector(':scope > button'); let sg = el.querySelector('.dsl'); if (!sg) { sg = document.createElement('span'); sg.className = 'dsl'; el.prepend(sg); } const sh = on && landUI() ? digSeg() : ''; if (sg._h !== sh) { sg._h = sh; sg.innerHTML = sh; } b.classList.toggle('on', DFON); b.setAttribute('aria-pressed', DFON); b.querySelector('small').textContent = DFON ? 'On: paint what matters most' : 'Off: marks are dug in any order'; }

// ---------- orange marks ----------
X50.draws.push((tx0, tx1, ty0, ty1) => { if (!dfAny() || cam.z < 3) return; const z = cam.z, D = S.x50.dfirst, pu = 0.75 + 0.25 * Math.sin(performance.now() / 320); ctx.save(); ctx.lineCap = ctx.lineJoin = 'round';
  for (const ks in D) { const k = +ks, x = KX(k), y = KY(k); if (x < tx0 || x > tx1 || y < ty0 || y > ty1 || !S.digs.has(k)) continue; const X = wsx(x), Y = wsy(y), c = X + z / 2, h = Y + z / 2;
    ctx.fillStyle = `rgba(255,140,30,${0.42 * pu})`; ctx.strokeStyle = '#ffb347'; ctx.lineWidth = Math.max(1.2, z * 0.09); ctx.beginPath(); ctx.roundRect(X + 1.5, Y + 1.5, Math.max(1, z - 3), Math.max(1, z - 3), z * 0.3); ctx.fill(); ctx.stroke();
    if (z >= 11) { ctx.beginPath(); for (const o of [0.04, 0.24]) { ctx.moveTo(c - z * 0.18, h + z * o); ctx.lineTo(c, h + z * (o - 0.2)); ctx.lineTo(c + z * 0.18, h + z * o); } ctx.strokeStyle = 'rgba(60,25,0,.7)'; ctx.lineWidth = z * 0.16; ctx.stroke(); ctx.strokeStyle = '#fff4dc'; ctx.lineWidth = z * 0.08; ctx.stroke(); } }
  ctx.restore(); });

// ---------- right-click or long-press a mark ----------
{ const qi = window.qmItems; window.qmItems = function (x, y) { const r = qi.apply(this, arguments), k = K(x, y); if (S.digs.has(k)) { const i = r.items.findIndex(o => o[0] === 'Cancel digging here'); r.items.splice(Math.max(0, i), 0, [dfHas(k) ? 'No rush on this' : 'Dig this first', () => { dfWhole(k); qmClose(); }]); } return r; }; }

// ---------- on the card of a find: Dig it out, or dig it before everything else ----------
{ const bi = window.bigInfo; window.bigInfo = function (o, x, y) { const r = bi.apply(this, arguments); if (r && r.extra && o.u && /onclick="bigDig\(/.test(r.extra)) { const L = dfSoil(o), on = L.length && L.every(dfHas); r.extra = r.extra.replace(/<button class="btn" style="width:100%;margin-top:8px" (onclick="bigDig\([^"]*\)")>Dig it out<\/button>/, `<div style="display:flex;gap:6px;margin-top:8px"><button class="btn" style="flex:1" $1>Dig it out</button><button class="btn ${on ? 'ghost' : 'sun'}" style="flex:1" aria-pressed="${!!on}" onclick="bigFirst('${o.key}',${x},${y})">${on ? 'No rush' : 'Dig it first'}</button></div>`); } return r; }; }
