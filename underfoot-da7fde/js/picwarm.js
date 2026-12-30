// picwarm.js — card pictures are painted before they're needed and kept on this device, so screens open with everything already there.
'use strict';
{ const DBN = 'uf-pics', AGE = 3 * 864e5, ver = (() => { let h = 7; for (const s of document.scripts) for (const c of s.getAttribute('src') || '') h = (h * 31 + c.charCodeAt(0)) | 0; return h; })();
  let db = null, sig = '', used = 0; const sigOf = () => S && S.cfg ? JSON.stringify(S.cfg.look || 0) + (S.sp ? S.sp.id : '') : ''; // your ants' colors show in the pictures
  const op = (mode, f) => { try { if (db) f(db.transaction('p', mode).objectStore('p')); } catch (e) { } };
  const load = () => { const at = sig, now = Date.now(), pre = ver + '|' + at + '|'; op('readwrite', st => { st.openCursor().onsuccess = e => { const c = e.target.result; if (!c) return; if (now - c.value.t > AGE || !String(c.key).startsWith(ver + '|')) c.delete(); else if (at === sig && String(c.key).startsWith(pre)) { const k = String(c.key).slice(pre.length); if (!PIC_URL.has(k)) PIC_URL.set(k, c.value.u); } c.continue(); }; }); };
  try { const q = indexedDB.open(DBN, 1); q.onupgradeneeded = () => q.result.createObjectStore('p'); q.onsuccess = () => { db = q.result; load(); }; q.onerror = () => { }; } catch (e) { }
  const fresh = () => { const s = sigOf(); if (s === sig) return; sig = s; PIC_URL.clear(); for (const o of [PK_ICON, UPG_ICON]) for (const k in o) delete o[k]; load(); };
  const ps = window.picSrc; window.picSrc = function (key) { fresh(); const h = PIC_URL.get(key); if (h) return h; const u = ps.apply(this, arguments); if (u && /^data:/.test(u)) { PIC_URL.set(key, u); op('readwrite', st => st.put({ u, t: Date.now() }, ver + '|' + sig + '|' + key)); } return u; };
  const md = window.modal; window.modal = function () { fresh(); return md.apply(this, arguments); };
  // perk pictures first, one every few seconds of play. The rest are painted while a menu is open and you're not touching anything.
  const perk = Object.keys(PKA.P).map(k => 'p:' + k), rest = [...UPGS.map(u => 'u:' + u.id), ...Array.from({ length: 10 }, (_, i) => 't:' + i), ...Object.keys(SCN.P).map(k => 'n:' + k)];
  setInterval(() => { if (!S || S.demo || document.hidden || performance.now() - lastInput < 700) return; const m = $('modal'), open = m && !m.classList.contains('hidden'); if (open && m.querySelector('img[data-pic]')) return; used++; if (!open && used % 6) return; fresh(); const k = perk.find(q => !PIC_URL.has(q)) || (open || S.paused ? rest.find(q => !PIC_URL.has(q)) : null); if (k) picSrc(k); }, 400); }
