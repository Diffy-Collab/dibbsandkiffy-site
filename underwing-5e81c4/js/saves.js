// saves.js — an autosave and three slots, kept on this device and, when signed in, in the player's private storage too. The newest copy wins.
'use strict';
const SLOTS = [['auto', 'Autosave'], ['s1', 'Slot 1'], ['s2', 'Slot 2'], ['s3', 'Slot 3']], LK = id => 'fwh-slot-' + id;
const Cloud = { db: null, uid: null, tried: false }; const soon = (p, ms = 9000) => Promise.race([p, new Promise((_, r) => setTimeout(() => r(new Error('timeout')), ms))]);
async function cloudOn() { if (Cloud.tried) return !!Cloud.db; Cloud.tried = true; try { const c = window.claude; if (!c || !c.use) return false; const [db, user] = await soon(Promise.all([c.use('db'), c.use('user')])); if (!db || !user) return false; const id = await soon(user.id()); if (!id) return false; Cloud.uid = id; Cloud.db = db; } catch (e) { Cloud.db = null; } return !!Cloud.db; }
const cref = id => Cloud.db.doc(`data/users/${Cloud.uid}/save-${id}`);
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); }, unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function pack(str) { if (typeof CompressionStream === 'undefined') return { e: 'json', d: str }; const s = new Blob([str]).stream().pipeThrough(new CompressionStream('gzip')); return { e: 'gz', d: b64(new Uint8Array(await new Response(s).arrayBuffer())) }; }
async function unpack(z) { if (z.e === 'json') return z.d; return new Response(new Blob([unb64(z.d)]).stream().pipeThrough(new DecompressionStream('gzip'))).text(); }
function thumb() { try { const c = document.createElement('canvas'); c.width = 200; c.height = 112; const g = c.getContext('2d'), r = Math.min(cv.width / 200, cv.height / 112), x = (cv.width - 200 * r) / 2, y = (cv.height - 112 * r) / 2; { const q = skyCv.width / cv.width; g.drawImage(skyCv, x * q, y * q, 200 * r * q, 112 * r * q, 0, 0, 200, 112); } g.drawImage(outCv, x, y, 200 * r, 112 * r, 0, 0, 200, 112); g.drawImage(cv, x, y, 200 * r, 112 * r, 0, 0, 200, 112); return c.toDataURL('image/jpeg', 0.6); } catch (e) { return ''; } }
const okThumb = t => typeof t === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(t) && t.length < 60000 ? t : '';
async function saveSlot(id) {
  if (!S || S.cfg.mode === 'challenge' || VIEW.title || S.over) return false; const meta = { name: S.name, y: yearN(), d: yday() + 1, s: SEASONS[season()], pop: S.pop, tier: S.tier, mode: S.cfg.mode, ch: S.ch, dyn: S.dyn, at: Date.now() }, th = thumb(), z = await pack(serialize()); let ok = false;
  try { localStorage.setItem(LK(id), JSON.stringify({ meta, z, th })); ok = true; } catch (e) { try { localStorage.setItem(LK(id), JSON.stringify({ meta, z })); ok = true; } catch (x) { } }
  if (await cloudOn()) try { const N = 190000, n = Math.ceil(z.d.length / N), ref = cref(id); if (n <= 1) await soon(ref.set({ meta, th, e: z.e, d: z.d, parts: 0 })); else { for (let i = 0; i < n; i++) await soon(ref.collection('parts').doc('p' + i).set({ d: z.d.slice(i * N, (i + 1) * N) })); await soon(ref.set({ meta, th, e: z.e, parts: n })); } ok = true; } catch (e) { }
  return ok;
}
const localSlot = id => { try { const s = localStorage.getItem(LK(id)); return s ? JSON.parse(s) : null; } catch (e) { return null; } };
async function cloudSlot(id, data) { if (!(await cloudOn())) return null; try { const ref = cref(id), q = await soon(ref.get()); if (!q.exists) return null; const o = q.data(), r = { meta: o.meta, th: o.th }; if (data) { let d = o.d || ''; if (o.parts) { d = ''; for (let i = 0; i < o.parts; i++) { const p = await soon(ref.collection('parts').doc('p' + i).get()); if (!p.exists) return null; d += p.data().d; } } r.z = { e: o.e, d }; } return r; } catch (e) { return null; } }
const newer = (a, b) => a && b ? ((b.meta.at || 0) > (a.meta.at || 0) ? b : a) : a || b;
async function listSlots() { const o = {}; await Promise.all(SLOTS.map(async ([id]) => { const r = newer(localSlot(id), await cloudSlot(id, false)); if (r) o[id] = { meta: r.meta, th: okThumb(r.th) }; })); return o; }
async function loadSlot(id) { const r = newer(localSlot(id), await cloudSlot(id, true)); if (!r || !r.z) throw new Error('Nothing saved here'); return restore(await unpack(r.z)); }
async function dropSlot(id) { try { localStorage.removeItem(LK(id)); } catch (e) { } if (await cloudOn()) try { await soon(cref(id).delete()); } catch (e) { } }
