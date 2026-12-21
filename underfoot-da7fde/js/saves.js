// saves.js — save slots: an autosave plus 3 manual slots.
// Each save is kept on this device (localStorage) and, when signed in to Claude,
// in the player's private cloud storage so it follows them between devices.
// Saves can also be exported to a file and imported back.
'use strict';
const SLOT_IDS = ['auto', 's1', 's2', 's3'];
const SLOT_LABEL = { auto: 'Autosave', s1: 'Slot 1', s2: 'Slot 2', s3: 'Slot 3' };
const LKEY = id => 'underfoot-slot-' + id;
const Cloud = { db: null, uid: null, ready: false, tried: false };
const withTimeout = (p, ms = 9000) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej({ code: 'timeout' }), ms))]);

async function initCloud() {
  if (Cloud.tried) return Cloud.ready; Cloud.tried = true;
  try {
    const c = window.claude; if (!c || !c.use) return false;
    const [db, user] = await withTimeout(Promise.all([c.use('db'), c.use('user')]), 8000);
    if (!db || !user) return false;
    const id = await user.id(); if (!id) return false;
    Cloud.db = db; Cloud.uid = id; Cloud.ready = true;
  } catch (e) { Cloud.ready = false; if (e && e.code === 'timeout') Cloud.tried = false; }
  return Cloud.ready;
}
function cloudRef(id) { return Cloud.db.doc('data/users/' + Cloud.uid + '/save-' + id); }

// ---------- compression ----------
async function packText(str) {
  if (typeof CompressionStream === 'undefined') return { enc: 'json', d: str };
  const s = new Blob([str]).stream().pipeThrough(new CompressionStream('gzip'));
  return { enc: 'gz', d: b64(new Uint8Array(await new Response(s).arrayBuffer())) };
}
async function unpackText(z) {
  if (z.enc === 'json') return z.d;
  const s = new Blob([unb64(z.d)]).stream().pipeThrough(new DecompressionStream('gzip'));
  return await new Response(s).text();
}

// ---------- metadata ----------
function snapThumb() {
  try { const c = document.createElement('canvas'); c.width = 192; c.height = 108; const g = c.getContext('2d'); const sw = cv.width, sh = cv.height, r = Math.min(sw / 192, sh / 108); g.drawImage(cv, (sw - 192 * r) / 2, (sh - 108 * r) / 2, 192 * r, 108 * r, 0, 0, 192, 108); return c.toDataURL('image/jpeg', 0.62); } catch (e) { return ''; }
}
function slotMeta(name) {
  return { name: (name || S.colony.name).slice(0, 40), mode: S.mode, colony: S.colony.name, species: S.sp.name,
    year: Math.floor(S.day / 24) + 1, day: S.day % 24 + 1, season: SEASONS[season()], workers: workers().length,
    chapter: S.mode === 'campaign' ? (S.chapter || 0) + 1 : null, savedAt: Date.now(), v: 1 };
}
const safeThumb = t => typeof t === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(t) && t.length < 60000 ? t : '';

// ---------- read / write ----------
async function writeSlot(id, name) {
  const data = serialize();
  if (!data) return { ok: false, why: 'Challenges can\'t be saved.' };
  const z = await packText(JSON.stringify(data));
  const meta = { ...slotMeta(name), bytes: z.d.length };
  const thumb = snapThumb();
  return storeSlot(id, meta, z, thumb);
}
async function storeSlot(id, meta, z, thumb) {
  let local = false, cloud = false;
  try { localStorage.setItem(LKEY(id), JSON.stringify({ meta, z, thumb })); local = true; }
  catch (e) { try { localStorage.setItem(LKEY(id), JSON.stringify({ meta, z })); local = true; } catch (e2) { } }
  if (await initCloud()) {
    try {
      const ref = cloudRef(id), CHN = 190000, parts = Math.ceil(z.d.length / CHN);
      if (parts <= 1) await withTimeout(ref.set({ meta, thumb: thumb || '', enc: z.enc, d: z.d, parts: 0 }));
      else {
        for (let i = 0; i < parts; i++) await withTimeout(ref.collection('parts').doc('p' + i).set({ d: z.d.slice(i * CHN, (i + 1) * CHN) }));
        await withTimeout(ref.set({ meta, thumb: thumb || '', enc: z.enc, parts }));
      }
      cloud = true;
    } catch (e) { cloud = false; }
  }
  return { ok: local || cloud, local, cloud };
}
function readLocal(id) { try { const s = localStorage.getItem(LKEY(id)); return s ? JSON.parse(s) : null; } catch (e) { return null; } }
async function readCloud(id, withData) {
  if (!(await initCloud())) return null;
  try {
    const ref = cloudRef(id), snap = await withTimeout(ref.get());
    if (!snap.exists) return null;
    const o = snap.data(); const rec = { meta: o.meta, thumb: o.thumb };
    if (withData) {
      let d = o.d || '';
      if (o.parts) { d = ''; for (let i = 0; i < o.parts; i++) { const p = await withTimeout(ref.collection('parts').doc('p' + i).get()); d += p.exists ? p.data().d : ''; } }
      rec.z = { enc: o.enc, d };
    }
    return rec;
  } catch (e) { return null; }
}
// newest copy wins
async function readSlot(id) {
  const l = readLocal(id), c = await readCloud(id, true);
  if (l && c) return (c.meta.savedAt || 0) > (l.meta.savedAt || 0) ? c : l;
  return l || c;
}
async function listSlots() {
  const out = {};
  const cl = (await initCloud()) ? await Promise.all(SLOT_IDS.map(id => readCloud(id, false))) : SLOT_IDS.map(() => null);
  SLOT_IDS.forEach((id, i) => {
    const l = readLocal(id), c = cl[i];
    if (!l && !c) return;
    const best = l && c ? ((c.meta.savedAt || 0) > (l.meta.savedAt || 0) ? c : l) : (l || c);
    out[id] = { meta: best.meta, thumb: safeThumb(best.thumb), where: l && c ? 'both' : l ? 'device' : 'cloud' };
  });
  return out;
}
async function deleteSlot(id) {
  try { localStorage.removeItem(LKEY(id)); } catch (e) { }
  if (await initCloud()) {
    try {
      const ref = cloudRef(id), snap = await withTimeout(ref.get());
      if (snap.exists && snap.data().parts) for (let i = 0; i < snap.data().parts; i++) await withTimeout(ref.collection('parts').doc('p' + i).delete());
      await withTimeout(ref.delete());
    } catch (e) { }
  }
}
async function loadSlot(id) {
  const rec = await readSlot(id);
  if (!rec || !rec.z) throw new Error('Save not found');
  const d = JSON.parse(await unpackText(rec.z));
  stopDemo(); restore(d); enterGame();
  toast('Loaded "' + rec.meta.name + '".', 'good');
}
// the old single save from earlier versions becomes the autosave
function migrateOldSave() {
  try {
    const old = localStorage.getItem('underfoot-save-v1');
    if (!old || localStorage.getItem(LKEY('auto'))) return;
    const d = JSON.parse(old);
    const meta = { name: d.colony ? d.colony.name : 'Colony', mode: d.cfg.mode, colony: d.colony ? d.colony.name : 'Colony', year: Math.floor(Math.floor(d.t / DAY) / 24) + 1, day: Math.floor(d.t / DAY) % 24 + 1, season: '', workers: (d.ants || []).filter(a => a.caste === 'worker').length, savedAt: Date.now(), v: 1 };
    localStorage.setItem(LKEY('auto'), JSON.stringify({ meta, z: { enc: 'json', d: old } }));
    localStorage.removeItem('underfoot-save-v1');
  } catch (e) { }
}
function anyLocalSave() { return SLOT_IDS.some(id => { try { return !!localStorage.getItem(LKEY(id)); } catch (e) { return false; } }); }

// ---------- export / import ----------
async function exportSlot(id) {
  const rec = await readSlot(id); if (!rec || !rec.z) return toastless('Nothing to export in that slot.');
  return exportRec(rec);
}
async function exportNow() { // back up the colony being played right now, no slot needed
  const data = serialize(); if (!data) return toastless('Challenges can\'t be backed up.');
  const z = await packText(JSON.stringify(data)); return exportRec({ meta: { ...slotMeta(S.colony.name), bytes: z.d.length }, z });
}
async function exportRec(rec) {
  const text = JSON.stringify({ underfoot: 1, meta: rec.meta, z: rec.z });
  const fname = (rec.meta.colony || 'colony').replace(/[^A-Za-z0-9 _-]/g, '').trim().replace(/ +/g, '-') + '-year' + rec.meta.year + '-day' + rec.meta.day + '.underfoot.json';
  let dl = null; try { dl = await window.claude?.use?.('downloads'); } catch (e) { }
  if (dl) { try { await dl.save({ filename: fname, data: text }); toast('Backed up to ' + fname, 'good'); return; } catch (e) { } }
  try { // on the website: a normal file download
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' })), a = document.createElement('a'); a.href = url; a.download = fname; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
    toast('Backed up to ' + fname + '. Keep that file somewhere safe; "Load a backup file" brings it back.', 'good'); return; } catch (e) { }
  try { await navigator.clipboard.writeText(text); toast('Save copied to the clipboard. Paste it into a text file to keep it.', 'good'); }
  catch (e) { toastless('This browser blocked the export.'); }
}
async function importText(text) {
  const o = JSON.parse(text);
  if (!o || o.underfoot !== 1 || !o.z || typeof o.z.d !== 'string') throw new Error('Not an Underfoot save file');
  const d = JSON.parse(await unpackText(o.z));
  if (!d || !d.v || !d.ants || !d.cfg) throw new Error('Save file is damaged');
  return { meta: { ...(o.meta || {}), savedAt: Date.now() }, z: o.z };
}

// ---------- screen ----------
let slotMode = 'load', pendingImport = null, armed = null;
async function slotScreen(mode) {
  slotMode = mode; armed = null;
  const inGame = S && !S.demo;
  modal(`<div class="card"><button class="close" onclick="${inGame ? 'closeModal()' : 'titleScreen()'}" aria-label="Close">×</button>
    <div class="sub">${mode === 'save' ? 'Save game' : mode === 'import' ? 'Import a save' : 'Load game'}</div><h2>${mode === 'save' ? 'Save your colony' : mode === 'import' ? 'Pick a slot for it' : 'Your saves'}</h2>
    <p id="slotNote" style="font-size:14px">Loading saves…</p>
    ${mode === 'save' ? `<div class="row2" style="margin-top:6px;align-items:center"><label for="saveName" style="font-weight:600">Name</label><input type="text" id="saveName" maxlength="40" value="${esc(S.colony.name + ' · Day ' + (S.day % 24 + 1))}" style="flex:1;min-width:160px"></div>` : ''}
    <div id="slotList"></div>
    ${mode !== 'import' ? `<div class="row2">${mode === 'save' ? `<button class="btn ghost" id="bakNow">Back up this colony to a file</button>` : ''}<label class="btn ghost" style="cursor:pointer">Load a backup file<input type="file" accept=".json,application/json,text/plain" id="impFile" style="display:none"></label></div>` : ''}
    </div>`, { dismiss: inGame });
  const bn = $('bakNow'); if (bn) bn.onclick = async () => { bn.disabled = true; bn.textContent = 'Backing up…'; try { await exportNow(); } finally { bn.disabled = false; bn.textContent = 'Back up this colony to a file'; } };
  const f = $('impFile'); if (f) f.onchange = async () => {
    const file = f.files[0]; if (!file) return;
    try { pendingImport = await importText(await file.text()); slotScreen('import'); }
    catch (e) { toastless('That file isn\'t a working Underfoot save.'); }
  };
  const list = await listSlots();
  if (!$('slotList')) return;
  $('slotNote').textContent = Cloud.ready ? 'Saves are kept on this device and in your account, so they follow you to your other devices.' : 'Saves are kept in this browser on this device. Tap Back up to download a copy, so clearing your browser or switching phones never costs you your colony.';
  renderSlots(list);
}
function ago(t) { const s = (Date.now() - t) / 1000; return s < 60 ? 'just now' : s < 3600 ? Math.round(s / 60) + ' min ago' : s < 86400 ? Math.round(s / 3600) + ' h ago' : Math.round(s / 86400) + ' days ago'; }
function renderSlots(list) {
  const ids = slotMode === 'save' || slotMode === 'import' ? ['s1', 's2', 's3'] : SLOT_IDS;
  $('slotList').innerHTML = ids.map(id => {
    const s = list[id], m = s && s.meta;
    const info = m ? `<b>${esc(m.name)}</b><br><span style="font-size:13px;color:var(--dim)">${m.mode === 'campaign' ? 'Campaign' + (m.chapter ? ', chapter ' + m.chapter : '') : 'Sandbox'} · Year ${m.year}, day ${m.day}${m.season ? ' · ' + esc(m.season) : ''} · ${m.workers} workers<br>Saved ${ago(m.savedAt)}${s.where === 'cloud' ? ' · in your account' : ''}</span>` : `<b>Empty</b>`;
    const btns = [];
    if (slotMode === 'save') btns.push(`<button class="btn sun" data-act="save" data-id="${id}">${m ? 'Overwrite' : 'Save here'}</button>`);
    if (slotMode === 'import') btns.push(`<button class="btn sun" data-act="imp" data-id="${id}">${m ? 'Replace' : 'Put it here'}</button>`);
    if (slotMode === 'load' && m) btns.push(`<button class="btn sun" data-act="load" data-id="${id}">Load</button>`);
    if (m && slotMode !== 'import') { btns.push(`<button class="btn ghost" data-act="exp" data-id="${id}">Back up</button>`); btns.push(`<button class="btn ghost" data-act="del" data-id="${id}">Delete</button>`); }
    return `<div class="chal" style="align-items:center;flex-wrap:wrap"><div style="width:120px;height:68px;border-radius:10px;background:#3b281b;flex:none;overflow:hidden">${s && s.thumb ? `<img alt="" src="${s.thumb}" style="width:100%;height:100%;object-fit:cover">` : ''}</div>
      <div style="flex:1;min-width:150px"><span class="sub">${SLOT_LABEL[id]}</span><br>${info}</div><div class="row2" style="margin:0">${btns.join('')}</div></div>`;
  }).join('');
  $('slotList').querySelectorAll('[data-act]').forEach(b => b.onclick = () => slotAction(b, list));
}
async function slotAction(b, list) {
  const id = b.dataset.id, act = b.dataset.act, key = act + id;
  const needConfirm = (act === 'save' && list[id]) || act === 'del' || (act === 'imp' && list[id]) || (act === 'load' && S && !S.demo && !S.over);
  if (needConfirm && armed !== key) {
    armed = key;
    b.textContent = act === 'del' ? 'Tap again to delete' : act === 'load' ? 'Tap again (unsaved progress is lost)' : 'Tap again to replace';
    return;
  }
  b.disabled = true; b.textContent = 'Working…';
  try {
    if (act === 'save') { const r = await writeSlot(id, $('saveName') ? $('saveName').value.trim() : ''); if (!r.ok) throw new Error(r.why || 'Could not save'); closeModal(); toast('Saved to ' + SLOT_LABEL[id] + (r.cloud ? ' (this device and your account).' : ' (this device).'), 'good'); return; }
    if (act === 'load') { await loadSlot(id); return; }
    if (act === 'del') { await deleteSlot(id); slotScreen(slotMode); return; }
    if (act === 'exp') { await exportSlot(id); b.disabled = false; b.textContent = 'Back up'; return; }
    if (act === 'imp' && pendingImport) { const p = pendingImport; pendingImport = null; await storeSlot(id, p.meta, p.z, ''); slotScreen('load'); return; }
  } catch (e) { console.error(e); toastless(act === 'load' ? 'That save couldn\'t be loaded.' : 'Something went wrong: ' + (e.message || 'please try again') + '.'); }
}
async function continueNewest() {
  const list = await listSlots();
  let best = null; for (const id in list) if (!best || list[id].meta.savedAt > list[best].meta.savedAt) best = id;
  if (!best) return toastless('No saves yet.');
  try { await loadSlot(best); } catch (e) { toastless('That save couldn\'t be loaded.'); }
}
