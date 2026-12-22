// faraway.js — animals and plants far from both the nest and the camera are set aside, so exploring doesn't make the
// game slower. They come back exactly as they were when you (or the colony) get near, and they're part of every save.
'use strict';
const FAR_IN = 210, FAR_OUT = 260; let farS = null, farL = [];
const FAR_KEEP = new Set(['raider', 'rmajor', 'slaver', 'armyant', 'anteater', 'guard', 'rqueen', 'flicker', 'butterfly', 'bee']);
const farList = () => { if (farS !== S) { farS = S; farL = []; } return farL; };
const nearAny = (x, r) => Math.abs(x - S.home.x) < r || Math.abs(x - cam.x) < r || (S.sats || []).some(s => Math.abs(x - s.x) < r);
X50.ticks.push(() => { if (!S.home || S.demo) return; const L = farList();
  if (L.length) { const back = []; farL = L.filter(e => nearAny(e.x, FAR_IN + 20) ? (back.push(e), false) : true); if (back.length) S.ents.push(...back); }
  if (S.t - (S._farT || 0) < 5 && S.t >= (S._farT || 0)) return; S._farT = S.t; if (S.ents.length < 500) return;
  const busy = new Set(); for (const a of S.ants) if (a.target) busy.add(a.target); for (const q of S.squads || []) if (q.flag && q.flag.on !== undefined) busy.add(q.flag.on);
  S.ents = S.ents.filter(e => { if (e.dead || e.lair !== undefined || FAR_KEEP.has(e.kind) || busy.has(e) || busy.has(e.id) || nearAny(e.x, FAR_OUT)) return true; farL.push(e); return false; }); });
// jump the camera somewhere far: bring things back at once instead of a second later
(() => { const dr = window.draw; window.draw = function () { if (S && !S.demo && farS === S && farL.length && Math.abs((S._farC ?? cam.x) - cam.x) > 15) { const back = []; farL = farL.filter(e => Math.abs(e.x - cam.x) < FAR_IN ? (back.push(e), false) : true); if (back.length) S.ents.push(...back); } if (S) S._farC = cam.x; return dr.apply(this, arguments); };
  const se = window.serialize; window.serialize = function () { if (!S || !farList().length) return se.apply(this, arguments); const keep = S.ents; S.ents = keep.concat(farL); try { return se.apply(this, arguments); } finally { S.ents = keep; } }; })();
