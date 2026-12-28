// flip.js — mirror anything that faces a side: door guards, decorations, bug hotels, dew collectors and traps.
// Flip before placing (the button in the Build menu, or X), or tap something already built and press Flip.
'use strict';
let flipOn = false;
const FLIP_TYPES = new Set(['gate', 'hotel', 'dew']);
const canFlip = t => t.startsWith('decor:') || FLIP_TYPES.has(t) || ['pit', 'resin', 'post'].includes(t);
function flipSet(keys, on) { const F = x50().flips ||= {}; for (const k of keys) { if (on) F[k] = 1; else delete F[k]; if (k.startsWith('g:')) GINFO.delete(+k.slice(2)); } }
function flipToggle() { flipOn = !flipOn; if (typeof sfx !== 'undefined') sfx.fact(); fillBuildPick(); refreshTools(); }
const FLIPSVG = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v18" stroke-dasharray="2 3"/><path d="M8 7l-5 10h5zM16 7l5 10h-5z"/></svg>';
// what a new site will hold, as flip keys
function flipKeysOf(add) { const A = add.arrs || {}, out = []; for (const k of (add.sets && add.sets.gates) || []) out.push('g:' + k); for (const o of A.dews || []) out.push('dew:' + o.x); for (const o of A.decor || []) out.push('decor:' + o.x + ',' + o.k); for (const o of add.hotels || []) out.push('hotel:' + o.x); for (const o of add.traps || []) out.push('trap:' + o.x + ',' + o.k); return out; }
(() => { const bt = window.buildTapAt; window.buildTapAt = function () { const X = x50(), had = new Set((X.bsites || []).map(s => s.id)), r = bt.apply(this, arguments); if (canFlip(buildType)) for (const s of X.bsites || []) if (!had.has(s.id)) flipSet(flipKeysOf(s.add), flipOn); return r; };
  // the button above the build cards
  const fb = window.fillBuildPick; window.fillBuildPick = function () { fb.apply(this, arguments); const el = $('buildpick'); let b = $('flipBtn'); if (!b || !el.contains(b)) { b = document.createElement('button'); b.id = 'flipBtn'; b.className = 'flipbtn'; const t = el.querySelector('.ptabs'); if (t) t.append(b); else el.prepend(b); } b.onclick = e => { e.stopPropagation(); flipToggle(); }; flipLook(); };
  const rt = window.refreshTools; window.refreshTools = function () { const r = rt.apply(this, arguments); flipLook(); return r; }; })();
function flipLook() { const b = $('flipBtn'); if (!b) return; const ok = canFlip(buildType); b.style.display = ok ? '' : 'none'; b.classList.toggle('on', flipOn); b.setAttribute('aria-pressed', flipOn); b.title = 'Mirror it left to right (' + kbName(kbKey('flip')) + ')'; const h = FLIPSVG + `<span>${flipOn ? 'Flipped' : 'Flip'}</span>`; if (b._h !== h) { b._h = h; b.innerHTML = h; } }
KB_DEF.push(['flip', 'Flip a building before placing it', 'x']); KB.def.flip = 'x';
addEventListener('keydown', e => { if (e.key.toLowerCase() === 'x' && S && !S.demo && tool === 'build' && canFlip(buildType) && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName || '')) flipToggle(); });
// a see-through picture of the thing itself, facing the way it will go
(() => { const dp = window.drawBuildPreview; window.drawBuildPreview = function () { dp.apply(this, arguments); if (!canFlip(buildType)) return; const z = cam.z, w = worldAt(hoverPt.x, hoverPt.y), x = Math.floor(w.x); let y = Math.floor(w.y); const cx = wsx(x + 0.5); ctx.save(); ctx.globalAlpha = 0.65; const mir = () => { if (flipOn) { ctx.translate(2 * cx, 0); ctx.scale(-1, 1); } };
  try { if (buildType.startsWith('decor:')) { if (getT(x, y) === T.AIR) { let n = 0; while (n++ < 30 && !solid(x, y + 1)) y++; mir(); decorPiece(buildType.slice(6), cx, wsy(y + 1), z * decSz, S.t); } }
    else if (buildType === 'hotel') { ctx.translate(cx, wsy(gtop(x))); if (flipOn) ctx.scale(-1, 1); HOTEL_CUR = { tubes: [], bees: 0 }; hotelArt(z * BBS.hotel, 0); HOTEL_CUR = null; }
    else if (buildType === 'gate' && gOpen(x, y)) { const sp = gateSpan(x, y); if (sp) for (const k of sp) { const F = x50().flips ||= {}, was = F['g:' + k]; flipSet(['g:' + k], flipOn); const g = gateInfo(k); gateArt(wsx(KX(k) + 0.5), wsy(KY(k) + 0.5), z, g, 0.45 + 0.45 * Math.sin(performance.now() / 700), S.t, k % 997); flipSet(['g:' + k], was); } } } catch (e) { } ctx.restore(); }; })();
// ---------- flipping something that's already there ----------
function flipKeyAt(o) { if (!o || !S.x50) return null; if (o.gate !== undefined) return gateGroup(o.gate).map(k => 'g:' + k); if (o.hotel) return ['hotel:' + o.hotel.x]; if (!o.custom || o.x === undefined) return null; const near = (p, r = 1) => Math.abs(p.x - o.x) <= r;
  for (const d of S.decor || []) if (d.x === o.x && Math.abs(d.y - o.y) <= 1 && DECOR[d.k] && o.custom === DECOR[d.k][0]) return ['decor:' + d.x + ',' + d.k]; if (o.custom === BUILDS.dew[0]) { const d = S.dews.find(d => near(d)); if (d) return ['dew:' + d.x]; }
  for (const t of S.x50.traps || []) if (near(t) && BUILDS[t.k] && o.custom === BUILDS[t.k][0]) return ['trap:' + t.x + ',' + t.k]; return null; }
(() => { const ins = window.inspect; window.inspect = function (o) { const r = ins.apply(this, arguments), K2 = flipKeyAt(o); if (!K2) return r; const box = $('inspect'); if (box.classList.contains('hidden') || box.querySelector('.flipbtn')) return r;
  const b = document.createElement('button'); b.className = 'btn ghost flipbtn'; b.innerHTML = FLIPSVG + '<span>Flip</span>'; b.onclick = () => { flipSet(K2, !isFlip(K2[0])); if (typeof sfx !== 'undefined') sfx.fact(); }; box.append(b); return r; };
  const st = document.createElement('style'); st.textContent = `.flipbtn{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:40px}.ptabs .flipbtn.on{outline:2px solid #ffd35c;outline-offset:-2px}#inspect .flipbtn{width:100%;margin-top:8px;min-height:44px}`; document.head.append(st); })();
// the hotel's panel redraws itself, so its button is part of the panel
(() => { const hh = window.htHTML; if (!hh) return; window.htHTML = function (h) { return hh.apply(this, arguments) + `<button class="btn ghost flipbtn" onclick="flipSet(['hotel:${h.x}'],!isFlip('hotel:${h.x}'))">${FLIPSVG}<span>Flip</span></button>`; }; })();
