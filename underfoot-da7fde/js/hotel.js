// hotel.js — a bug hotel that really has guests. 13 hollow stems (7 on top, 6 below) and a pine cone and straw bundle.
// Spring: mason bees move in, lay eggs in a stem and seal it with mud. Summer: leafcutter bees do the same with leaf discs.
// Autumn: the adult bees die off, and ladybugs and lacewings crowd into the cone and straw to sleep through winter.
// Winter: the sealed stems hold sleeping young bees. Next spring they chew out, and the ladybugs and lacewings fly off.
// More bees at home means more flowers get pollinated nearby, so they make nectar faster. A full hotel has no free stems.
'use strict';
var HOTEL_CUR = null;
const HT_N = 13, HT_LADY = 12, HT_LACE = 4, HT_REACH = 30;
function htInit(h) {
  if (h.tubes && h.tubes.length === HT_N) return h;
  h.tubes = Array(HT_N).fill(0); h.tt = Array(HT_N).fill(0); h.bees = 2; h.lady = 0; h.lace = 0; h.hatched = h.hatched || 0; h.sea = season(); h.left = 0;
  return h;
}
const htCount = (h, s) => h.tubes.filter(v => v === s).length;
const htSealed = h => htCount(h, 'm') + htCount(h, 'l');
const htFree = h => htCount(h, 0);
function htBoost(h) { const active = season() === 0 || season() === 1 ? Math.min(8, h.bees) : 0; return 0.006 + 0.004 * active; } // nectar added per second to each nearby flower
function htTick(h) {
  htInit(h); const sea = season(), dt = 1;
  if (h.sea !== sea) { // a new season
    if (sea === 0) { // spring: young bees chew out of the sealed stems, the winter guests fly off
      const n = htSealed(h); h.tubes = h.tubes.map(v => v === 'm' || v === 'l' ? 0 : v); h.bees = Math.min(10, h.bees + n); h.hatched += n;
      const lb = h.lady; h.left = lb; h.lady = 0; h.lace = 0;
      for (let i = 0; i < Math.min(2, Math.ceil(lb / 4)); i++) if (S.ents.filter(c => c.kind === 'ladybug' && !c.dead).length < 4) mkCreature('ladybug', h.x + (R() < 0.5 ? -2 : 2), landTop(h.x) - 4, {});
      if (n || lb) toast(`Spring at the bug hotel: ${n ? n + ' young bee' + (n === 1 ? '' : 's') + ' hatched' : 'no bees hatched'}${lb ? ` and ${lb} ladybug${lb === 1 ? '' : 's'} woke up and flew off` : ''}.`, 'fact', undefined, { x: h.x, y: surf(h.x) - 3 });
    }
    if (sea === 2) h.tubes = h.tubes.map(v => v === 'b' ? (R() < 0.5 ? 'm' : 'l') : v); // nesting bees finish up before the cold
    h.sea = sea;
  }
  if (sea === 0 || sea === 1) {
    if (R() < 0.004 * dt && h.bees < 10) h.bees++; // a wild bee finds the hotel
    const nesting = htCount(h, 'b');
    if (nesting < Math.ceil(h.bees / 2) && htFree(h) && R() < 0.02 * dt) { const free = h.tubes.map((v, i) => v === 0 ? i : -1).filter(i => i >= 0); const i = free[Math.floor(R() * free.length)]; h.tubes[i] = 'b'; h.tt[i] = S.t; }
    for (let i = 0; i < HT_N; i++) if (h.tubes[i] === 'b' && S.t - h.tt[i] > DAY * 0.8) h.tubes[i] = sea === 0 ? 'm' : 'l'; // eggs laid and sealed in
    if (S.ents.filter(c => c.kind === 'bee' && !c.dead).length < Math.min(4, Math.ceil(h.bees / 2)) && R() < 0.01) mkCreature('bee', h.x, landTop(h.x) - 3, {});
  } else if (sea === 2) {
    if (h.bees > 0 && R() < 0.006 * dt) h.bees--; // the adult bees' short lives end in autumn
    if (h.lady < HT_LADY && R() < 0.01 * dt) h.lady++;
    if (h.lace < HT_LACE && R() < 0.003 * dt) h.lace++;
  } else h.bees = 0;
}
// replace the old fixed boost with one that follows the bees
(() => { const i = X50.ticks.findIndex(f => String(f).includes('X.hotels') && String(f).includes('flower')); if (i >= 0) X50.ticks.splice(i, 1); })();
X50.ticks.push(() => { const X = S.x50; if (!X || !X.hotels || !X.hotels.length) return;
  for (const h of X.hotels) htTick(h);
  for (const e of S.ents) { if (e.kind !== 'flower' || e.dead) continue; let b = 0; for (const h of X.hotels) if (Math.abs(h.x - e.x) < HT_REACH) b = Math.max(b, htBoost(h)); if (b) e.amt = Math.min((e.amt || 0) + b, 7); }
  if (htSel) { const box = $('inspect'); if (box.classList.contains('hidden') || !box.querySelector('.hotelP')) htSel = null; else if (!box.matches(':hover')) patchHTML(box, htHTML(htSel)); }
});
// ---------- drawing: mud plugs, leaf plugs, a bee peeking out, ladybugs on the cone ----------
function hotelCap(cx, cy, i, r, z) {
  const st = HOTEL_CUR ? (HOTEL_CUR.tubes || [])[i] : (i % 3 === 1 ? 'm' : 0); if (!st) return;
  ctx.save();
  if (st === 'm') { ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fillStyle = rg2(cx, cy, 0.5, r, ['#a88a6a', '#7a5c40', '#5a4028'], -r * 0.3, -r * 0.3); ctx.fill(); ctx.strokeStyle = 'rgba(40,25,10,.6)'; ctx.lineWidth = Math.max(0.4, z * 0.01); ctx.stroke();
    ctx.fillStyle = 'rgba(40,25,10,.45)'; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(cx + (hash(i, k, 81) - 0.5) * r, cy + (hash(i, k, 82) - 0.5) * r, r * 0.15, 0, TAU); ctx.fill(); } }
  else if (st === 'l') { ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fillStyle = rg2(cx, cy, 0.5, r, ['#9ed070', '#5a9a3a', '#3a6a24'], -r * 0.3, -r * 0.3); ctx.fill(); ctx.strokeStyle = 'rgba(20,50,10,.6)'; ctx.lineWidth = Math.max(0.4, z * 0.01); ctx.stroke();
    ctx.strokeStyle = 'rgba(220,255,180,.5)'; ctx.beginPath(); ctx.moveTo(cx - r * 0.6, cy + r * 0.2); ctx.lineTo(cx + r * 0.6, cy - r * 0.2); ctx.stroke(); }
  else if (st === 'b') { const w = Math.sin(performance.now() / 300 + i) > 0.3; if (w) { ctx.beginPath(); ctx.arc(cx, cy + r * 0.1, r * 0.75, 0, TAU); ctx.fillStyle = '#2a1a0a'; ctx.fill(); ctx.fillStyle = '#f0c030'; ctx.fillRect(cx - r * 0.7, cy + r * 0.05, r * 1.4, r * 0.25);
      ctx.fillStyle = '#fff'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(cx + s * r * 0.3, cy - r * 0.15, r * 0.12, 0, TAU); ctx.fill(); } } }
  ctx.restore();
}
function hotelExtras(X0, Y0, W, H, z) {
  const h = HOTEL_CUR; if (!h || z < 6) return;
  const n = Math.min(8, h.lady || 0), cx = X0 + W * 0.52, cy = Y0 + z * 1.52; // ladybugs huddled on the pine cone
  for (let i = 0; i < n; i++) { const a = i * 2.4, rr = z * (0.1 + (i % 3) * 0.08), x = cx + Math.cos(a) * rr * 0.9, y = cy + Math.sin(a) * rr * 1.2, s = z * 0.075;
    ctx.beginPath(); ctx.ellipse(x, y, s, s * 0.85, a, 0, TAU); ctx.fillStyle = '#d8281c'; ctx.fill(); ctx.strokeStyle = '#3a0a06'; ctx.lineWidth = Math.max(0.4, z * 0.01); ctx.stroke();
    ctx.fillStyle = '#1a0a06'; ctx.beginPath(); ctx.arc(x + Math.cos(a) * s * 0.8, y + Math.sin(a) * s * 0.8, s * 0.45, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(x - s * 0.3, y, s * 0.18, 0, TAU); ctx.arc(x + s * 0.3, y + s * 0.1, s * 0.18, 0, TAU); ctx.fill(); }
  const m = Math.min(4, h.lace || 0), sx = X0 + W * 0.84, sy = Y0 + z * 1.4; // pale green lacewings tucked into the straw
  for (let i = 0; i < m; i++) { const x = sx + (i % 2 - 0.5) * z * 0.25, y = sy + Math.floor(i / 2) * z * 0.35; ctx.fillStyle = 'rgba(170,230,150,.85)'; ctx.beginPath(); ctx.ellipse(x, y, z * 0.16, z * 0.05, 0.3, 0, TAU); ctx.fill(); ctx.fillStyle = '#4a9a3a'; ctx.fillRect(x - z * 0.08, y - z * 0.012, z * 0.16, z * 0.025); }
}
// ---------- the info panel ----------
let htSel = null;
function htHTML(h) {
  htInit(h); const sea = season(), free = htFree(h), nest = htCount(h, 'b'), mud = htCount(h, 'm'), leaf = htCount(h, 'l'), full = free === 0;
  const fl = S.ents.filter(e => e.kind === 'flower' && !e.dead && Math.abs(e.x - h.x) < HT_REACH).length, boost = Math.round(htBoost(h) / 0.02 * 100);
  const doing = sea === 0 ? 'Spring: mason bees are moving in. Each one lays eggs in a stem and seals it with mud.' : sea === 1 ? 'Summer: leafcutter bees are nesting, sealing their stems with circles cut from leaves.' : sea === 2 ? 'Autumn: the adult bees are dying off. Ladybugs and lacewings are crowding in to sleep through the winter.' : 'Winter: everyone is asleep. Young bees wait inside the sealed stems for spring.';
  const cell = v => `<span title="${v === 'm' ? 'Sealed with mud: mason bee eggs inside' : v === 'l' ? 'Sealed with leaves: leafcutter bee eggs inside' : v === 'b' ? 'A bee is nesting here now' : 'Empty'}" style="display:inline-block;width:18px;height:18px;border-radius:50%;margin:1px;border:2px solid #d8b878;background:${v === 'm' ? '#7a5c40' : v === 'l' ? '#5a9a3a' : v === 'b' ? '#f0c030' : '#1a1008'}"></span>`;
  const row = (l, r) => `<div style="display:flex;justify-content:space-between;gap:10px;padding:2px 0;border-bottom:1px solid rgba(255,255,255,.1)"><span>${l}</span><b>${r}</b></div>`;
  return `<button class="x" aria-label="Close" onclick="inspect(null)">×</button><div class="hotelP"><h4>Bug hotel${full ? ' <span style="color:#ffb547">(full)</span>' : ''}</h4>
    <div style="font-size:13px;margin:2px 0 6px">${doing}</div>
    <div style="font-size:12px;opacity:.8">Hollow stems: ${HT_N - free} of ${HT_N} in use</div>
    <div style="margin:3px 0 6px;line-height:0">${h.tubes.slice(0, 7).map(cell).join('')}<br>${h.tubes.slice(7).map(cell).join('')}</div>
    ${row('🐝 Bees living here', sea === 3 ? 'none (winter)' : h.bees)}
    ${nest ? row('Nesting right now', nest) : ''}
    ${row('Stems sealed with eggs', mud + leaf + (mud && leaf ? ` (${mud} mud, ${leaf} leaf)` : ''))}
    ${row('🐞 Ladybugs asleep inside', h.lady + ' of ' + HT_LADY)}
    ${row('Lacewings asleep inside', h.lace + ' of ' + HT_LACE)}
    ${row('🌼 Flowers it helps', fl)}
    ${row('Nectar speed-up', sea >= 2 ? 'none until spring' : (boost > 0 ? '+' + boost + '%' : '0'))}
    ${row('Young bees hatched here', h.hatched || 0)}
    <div style="font-size:12px;margin-top:6px;opacity:.85">${full ? 'No free stems: more bees can\'t nest. Build another hotel at least 20 ant steps away. ' : ''}${h.lady ? 'In spring the ladybugs fly off, and ladybugs eat aphids, so keep soldiers near your aphid herds. ' : ''}More bees means more nectar for your foragers.</div>
    <button class="link" onclick="openPedia('bughotel')">Learn more</button>${razeBtn({ custom: 'Bug hotel', hotel: h })}</div>`;
}
(() => { const st = window.smallThingAt; window.smallThingAt = function (tx, ty) {
  const X = S.x50; if (X && X.hotels) for (const h of X.hotels) { const s = gtop(h.x); if (Math.abs(tx - h.x - 0.5) <= 1.4 && ty >= s - 4.6 && ty <= s + 0.4) return { custom: 'Bug hotel', hotel: h, x: Math.floor(tx), y: Math.floor(ty) }; }
  return st.apply(this, arguments); }; })();
(() => { const ins = window.inspect; window.inspect = function (o, refresh) {
  if (o && o.hotel) { const box = $('inspect'); S.sel = null; htSel = o.hotel; inspLast = htHTML(o.hotel); box.innerHTML = inspLast; box.classList.remove('hidden'); return; }
  if (!refresh) htSel = null; return ins.apply(this, arguments); }; })();
// ---------- ladybugs overwinter ----------
// from late autumn, ladybugs stop hunting aphids and look for a place to sleep through the cold: they fly to a bug
// hotel with room in its pine cone, or tuck themselves into leaf litter and bark. None are out in winter; in spring
// the ones in the hotel wake and fly off (see the spring code above), and new ones turn up as the weather warms.
X50.ticks.push(() => { if (!S.home) return; const P = seasonP(); if (P < 0.7) return; const X = S.x50 || {}, hotels = X.hotels || [];
  for (const c of S.ents) { if (c.kind !== 'ladybug' || c.dead || c.lair !== undefined) continue;
    let best = null, bd = 70; for (const h of hotels) { htInit(h); if ((h.lady || 0) >= HT_LADY) continue; const d = Math.abs(h.x - c.x); if (d < bd) { bd = d; best = h; } }
    if (best) { const tx = best.x + 0.5, ty = landTop(best.x) - 2.5, dx = tx - c.px, dy = ty - c.py, d = Math.hypot(dx, dy); c.path = null;
      if (d < 1.6 || (Math.abs(dx) < 1.6 && Math.abs(dy) < 4)) { c.dead = true; c.gone = true; best.lady = (best.lady || 0) + 1; addFx(best.x, landTop(best.x) - 3, 'zzz', '#ffd2d2'); continue; }
      const st = Math.min(d, 2.6); c.px += dx / d * st; c.py += dy / d * st; c.x = Math.round(c.px); c.y = Math.round(c.py); c.ang = Math.atan2(dy, dx); c.dir = dx < 0 ? -1 : 1; continue; }
    if (R() < (P >= 0.75 ? 0.25 : 0.05)) { c.dead = true; c.gone = true; if (seen(c.x, c.y)) addFx(c.x, c.y, 'tucked in', '#ffd2d2'); } // into the leaf litter for the winter
  } });
// while they're heading off to overwinter, ladybugs stop chasing aphids
(() => { const f = AI.ladybug; AI.ladybug = function (c) { if (seasonP() >= 0.7 && c.lair === undefined) { c.path = null; return; } return f.apply(this, arguments); }; })();
