// artshots.js — the Rooms, Build and Decor menus show photographs of the real thing: each room, building and decoration was set up in a
// test colony, furnished and lived in, and photographed (test/studio.py). Anything newer than the photos falls back to its drawn picture.
'use strict';
const SHOTS = { r: 'queen nursery store midden spoil garden glow honey granary sun eggs pupae winterhall barn rest court barracks kitchen ranch', b: 'hw lift wheel sat rm gate thatch chimney pebble bridge beacon awning dew leafnest hotel pit resin post drain carton boom vane', d: 'mushroom cairn moss shell acorn feather crystal bones lantern statue fountain throne' }, SHOTV = 1, SHOTX = new Set();
for (const t in SHOTS) SHOTS[t] = new Set(SHOTS[t].split(' '));
const DRAWN = { r: window.roomArt, b: window.buildArt, d: window.decorArt };
const shot = (t, k) => SHOTS[t].has(k) && !SHOTX.has(t + k) ? `art/${t}_${k}.webp?v=${SHOTV}` : DRAWN[t](k);
window.roomArt = k => shot('r', k); window.buildArt = k => shot('b', k); window.decorArt = k => shot('d', k);
// a photo that can't load (no connection, say) is swapped for the drawn picture
document.addEventListener('error', e => { const im = e.target, m = im && im.tagName === 'IMG' && /art\/([rbd])_(\w+)\.webp/.exec(im.src); if (!m || SHOTX.has(m[1] + m[2])) return; SHOTX.add(m[1] + m[2]); const src = DRAWN[m[1]](m[2]); if (src) im.src = src; }, true);
