// artshots.js — the Rooms, Build and Decor menus show photographs of the real thing: each room, building and decoration was set up in a
// test colony, furnished and lived in, and photographed (test/studio.py). Anything newer than the photos falls back to its drawn picture.
'use strict';
const SHOTS = { r: 'queen nursery store midden spoil garden glow honey granary sun eggs pupae winterhall barn rest court barracks kitchen ranch', b: 'hw lift wheel sat rm gate thatch chimney pebble bridge beacon awning dew leafnest hotel pit resin post drain carton boom vane', d: 'mushroom cairn moss shell acorn feather crystal bones lantern statue fountain throne' }, SHOTV = 1;
for (const t in SHOTS) SHOTS[t] = new Set(SHOTS[t].split(' '));
const DRAWN = { r: window.roomArt, b: window.buildArt, d: window.decorArt };
// the photos load quietly as soon as the page opens. Until a photo is ready its card shows the drawn picture, so a card is never blank
const SHOTI = new Map(), shotURL = (t, k) => `art/${t}_${k}.webp?v=${SHOTV}`; // finished photos, kept in memory
const shot = (t, k) => SHOTI.has(t + ":" + k) ? SHOTI.get(t + ":" + k).src : DRAWN[t](k);
window.roomArt = k => shot('r', k); window.buildArt = k => shot('b', k); window.decorArt = k => shot('d', k);
function shotLoad(t, k, tries) { const im = new Image(), key = t + ':' + k; im.onload = async () => { try { await im.decode(); } catch (e) { } SHOTI.set(key, im); document.querySelectorAll(`img[data-art="${key}"][src]`).forEach(o => { o.src = im.src; }); }; im.onerror = () => { if (tries < 3) setTimeout(() => shotLoad(t, k, tries + 1), 4000 * (tries + 1)); }; im.src = shotURL(t, k) + (tries ? '&r=' + tries : ''); }
function shotsStart() { let d = 0; for (const t in SHOTS) for (const k of SHOTS[t]) setTimeout(() => shotLoad(t, k, 0), 200 + 25 * d++); }
if (document.readyState === 'complete') shotsStart(); else addEventListener('load', shotsStart);
