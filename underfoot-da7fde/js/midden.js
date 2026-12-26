// midden.js — emptying a midden, like emptying a landfill in Cities: Skylines. Tap a midden and choose Empty midden:
// it stops taking new trash, and workers carry what's in it up and out to a refuse pile on the surface, away from
// the entrance, where it slowly breaks down into the soil (real ants keep refuse piles outside the nest too).
// When it's empty, emptying stops by itself and the midden starts filling again.
'use strict';
function mEmptyList() { const X = x50(); X.mEmpty ||= []; return X.mEmpty; }
function middenLabelAt(k) { return (S.roomLabels || []).find(L => L.r === 'midden' && L.keys && L.keys.includes(k)) || null; }
let mEmptyKeys = new Set();
function mEmptyRefresh() { const s = new Set(), X = S.x50; if (X && X.mEmpty && X.mEmpty.length) { const keep = [];
    for (const a of X.mEmpty) { const L = middenLabelAt(a); if (!L) continue; keep.push(a); for (const k of L.keys) s.add(k); } X.mEmpty = keep; }
  mEmptyKeys = s; }
function mEmptyLeft(L) { let n = 0; for (const k of L.keys) { const o = S.items.get(k); if (o) n += (o.w || 0) + (o.c || 0); } return n; }
function dumpSpot() { // a dry, flat spot on the surface about 20 tiles from the entrance, picked once
  const X = x50(); if (X.dump && X.dump.x !== undefined) return X.dump;
  const H = S.home.x; let best = null;
  for (const side of [1, -1]) for (let d = 18; d < 40; d++) { const x = H + side * d, s = surf(x); if (s >= WL || getT(x, s - 1) !== T.AIR || Math.abs(surf(x - 1) - s) > 1 || Math.abs(surf(x + 1) - s) > 1) continue; best = x; break; }
  X.dump = { x: best ?? H + 20, n: 0 }; return X.dump;
}
function startEmpty(k) { const L = middenLabelAt(k); if (!L) return; const a = L.keys.slice().sort((p, q) => p - q)[0]; const E = mEmptyList(); if (!E.includes(a)) E.push(a); mEmptyRefresh(); dumpSpot();
  toast('Emptying the midden. Workers will carry its trash out to a refuse pile on the surface.', 'good', undefined, { x: L.x, y: Math.round(L.y) + 1 }); if (typeof chron === 'function') chron('colony', 'Started emptying a midden'); inspect(null); }
function stopEmpty(k) { const L = middenLabelAt(k); const X = x50(); if (L) X.mEmpty = mEmptyList().filter(a => !L.keys.includes(a)); mEmptyRefresh(); inspect(null); }
// new trash doesn't go into a midden that's being emptied
(() => { const ch = window.canHold; window.canHold = function (k, c) { if ((c === 'w' || c === 'c') && mEmptyKeys.has(k)) return false; return ch.apply(this, arguments); }; })();
function goDump(a, c) { const D = dumpSpot();
  return goTo(a, (x, y) => Math.abs(x - D.x) <= 1 && y < landTop(x) && y >= landTop(x) - 2, () => { D.n++; a.carry = null; a.mEmp = 0; if (c === 'c') S.stats.buried = (S.stats.buried || 0) + 1; }, 12000); }
function emptyTask(a) {
  if (!mEmptyKeys.size || a.carry || a.caste !== 'worker') return false;
  if (goTo(a, (x, y, k) => mEmptyKeys.has(k) && itemHas(k, 'cw'), () => { const k = K(a.x, a.y), c = itemHas(k, 'cw'); if (!c || !itemTake(k, c)) return;
      a.carry = c; a.mEmp = 1; if (goDump(a, c)) a.goal = 'Carrying ' + ITEM[c] + ' out to the refuse pile'; else { itemAdd(k, c); a.carry = null; a.mEmp = 0; } }, 8000)) { a.goal = 'Emptying the midden'; gainXP(a, 'haul'); return true; }
  return false;
}
(() => { for (const j of ['haul', 'dig', 'forage', 'nurse']) { const f = JOBS[j]; JOBS[j] = function (a) { if (mEmptyKeys.size && R() < (j === 'haul' ? 0.8 : 0.25) && emptyTask(a)) return true; return f.apply(this, arguments); }; } })();
// if every midden is being emptied, fresh trash goes straight out to the refuse pile instead of piling up in the tunnels
(() => { const dv = window.deliver; window.deliver = function (a) { const c = a.carry;
  if ((c === 'w' || c === 'c') && mEmptyKeys.size) { let room = false; for (const [k, r] of S.rooms) if (r === 'midden' && !mEmptyKeys.has(k) && canHold(k, c)) { room = true; break; }
    if (!room && goDump(a, c)) { a.goal = 'Carrying ' + ITEM[c] + ' out to the refuse pile'; return true; } }
  return dv.apply(this, arguments); }; })();
X50.ticks.push(() => { mEmptyRefresh(); const X = S.x50; if (!X) return;
  if (X.mEmpty && X.mEmpty.length) for (const a of X.mEmpty.slice()) { const L = middenLabelAt(a); if (L && mEmptyLeft(L) === 0 && !S.ants.some(b => b.mEmp && b.carry)) { X.mEmpty = X.mEmpty.filter(o => o !== a); toast('The midden is empty. It will take trash again.', 'good', undefined, { x: L.x, y: Math.round(L.y) + 1 }); if (typeof chron === 'function') chron('colony', 'Finished emptying a midden'); } }
  if (X.dump && X.dump.n > 0 && R() < 1 / (BIO * 0.15)) X.dump.n--; // the refuse pile breaks down into soil
});
// ---------- the midden's info panel ----------
(() => { const ins = window.inspect; window.inspect = function (o, refresh) { const r = ins.apply(this, arguments);
  if (o && o.room === 'midden' && !refresh) { const k = K(o.x, o.y), L = middenLabelAt(k); if (L) { const on = L.keys.some(q => mEmptyKeys.has(q)), f = roomFill(L), left = mEmptyLeft(L), box = $('inspect');
    box.insertAdjacentHTML('beforeend', on ? `<div style="margin-top:6px">Emptying: <b>${left}</b> piece${left === 1 ? '' : 's'} of trash left. It takes no new trash until it's empty.</div><button class="btn ghost" style="margin-top:6px;width:100%" onclick="stopEmpty(${k})">Stop emptying</button>`
      : `<div style="margin-top:6px">Emptying it sends workers to carry the trash out to a refuse pile on the surface. It takes no new trash until it's empty.</div><button class="btn" style="margin-top:6px;width:100%" onclick="startEmpty(${k})" ${left ? '' : 'disabled'}>Empty midden</button>`); } }
  return r; }; })();
(() => { const st = window.smallThingAt; window.smallThingAt = function (tx, ty) { const D = S.x50 && S.x50.dump;
  if (D && D.n > 0 && Math.abs(tx - D.x - 0.5) < 1.4 && ty < gtop(D.x) + 0.3 && ty > gtop(D.x) - 1.6) return { custom: 'Refuse pile', desc: `Trash carried out of the midden: ${D.n} piece${D.n === 1 ? '' : 's'}. It slowly breaks down into the soil. Real ants keep piles like this outside the nest.`, x: Math.floor(tx), y: Math.floor(ty) };
  return st.apply(this, arguments); }; })();
// ---------- drawing: the refuse pile on the surface, and an "Emptying" tag under the midden's name ----------
X50.draws.push((tx0, tx1) => { const X = S.x50; if (!X) return; const z = cam.z;
  const D = X.dump; if (D && D.n > 0 && D.x > tx0 - 4 && D.x < tx1 + 4 && z >= 4) { const s = gtop(D.x), cx = wsx(D.x + 0.5), by = wsy(s), h = z * Math.min(1.6, 0.3 + Math.sqrt(D.n) * 0.16), w = h * 2.2;
    ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(cx, by, w * 0.6, h * 0.15, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx - w / 2, by); ctx.bezierCurveTo(cx - w * 0.3, by - h * 0.9, cx + w * 0.25, by - h * 1.05, cx + w / 2, by); ctx.closePath();
    const g = ctx.createLinearGradient(0, by - h, 0, by); g.addColorStop(0, '#a89070'); g.addColorStop(1, '#5e4e3a'); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = 'rgba(40,28,16,.6)'; ctx.lineWidth = Math.max(1, z * 0.03); ctx.stroke(); ctx.clip();
    for (let i = 0; i < Math.min(60, 8 + D.n * 2); i++) { const u = hash(i, D.x, 951), v = hash(D.x, i, 952), px = cx - w / 2 + u * w, py = by - v * h, r = z * (0.03 + hash(i, 5, 953) * 0.04), c = hash(i, 6, 954);
      ctx.fillStyle = c < 0.3 ? '#cdbb90' : c < 0.6 ? '#3e3328' : c < 0.8 ? '#5f6a42' : '#7a3a26'; ctx.beginPath(); ctx.ellipse(px, py, r * 1.5, r * 0.8, u * 6, 0, TAU); ctx.fill(); }
    ctx.restore(); }
  if (mEmptyKeys.size && z >= 5) for (const L of S.roomLabels || []) if (L.r === 'midden' && L.keys.some(k => mEmptyKeys.has(k)) && L.x > tx0 - 10 && L.x < tx1 + 10) {
    const x = wsx(L.x + 0.5), y = wsy(L.y) + (z >= 9 ? 34 : 24), t = 'Emptying'; ctx.save(); ctx.font = '700 10px Nunito, sans-serif'; const w = ctx.measureText(t).width + 14;
    ctx.fillStyle = 'rgba(40,24,8,.8)'; ctx.beginPath(); ctx.roundRect(x - w / 2, y - 8, w, 15, 7); ctx.fill(); ctx.fillStyle = '#ffd27a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t, x, y); ctx.restore(); }
});
