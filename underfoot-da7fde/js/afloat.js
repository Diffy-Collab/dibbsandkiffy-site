// afloat.js — nothing gets stuck at the bottom of a pond: raids start on top of the water and cross it, and anything that falls in comes back up.
'use strict';
const BUGLIKE = k => !/^(frog|flicker|bird|robin|shrew|anteater|lizard|newt|toad|snail|slug)$/.test(k || '');
function floats(c) { return c.def.zone === 'raid' || c.kind === 'anteater'; }
// where feet go at this spot: the ground, or the top of the water
function footY(x) { let y = surf(x) - 1, n = 0; while (tAt(x, y) === T.WATER && n++ < 60) y--; return y; }
const SWIMS = c => c.def.fly || c.def.swim || /fish|tadpole|strider|diving|newt|snail|larva|nymph|leech|crayfish/.test(c.kind);
{ const mk = window.mkCreature; window.mkCreature = function (kind, x, y, o) { const d = CDEF[kind]; if (d && d.zone === 'raid' || kind === 'anteater') { if (getT(x, y) === T.WATER) y = footY(x); } return mk.call(this, kind, x, y, o); }; }
X50.ticks.push(() => { if (typeof shGuest === 'function' && shGuest()) return;
  for (const c of S.ents) { if (c.dead || !c.def || SWIMS(c) || getT(c.x, c.y) !== T.WATER || !(floats(c) || c.def.zone === 'surface' || c.def.hostile)) continue;
    let y = c.y; while (tAt(c.x, y) === T.WATER && c.y - y < 60) y--; if (SOLID[tAt(c.x, y)]) continue; // under a roof: leave it to the flood rules
    if (floats(c)) { c.y = y; c.py = y; c.px = c.x; c.path = null; continue; }
    for (let d = 1; d < 40; d++) { const s = [c.x - d, c.x + d].find(q => tAt(q, surf(q) - 1) !== T.WATER && surf(q) <= y + 3); if (s !== undefined) { c.x = c.px = s; c.y = c.py = surf(s) - 1; c.path = null; if (c.home && getT(c.home.x, c.home.y) === T.WATER) c.home = { x: c.x, y: c.y }; break; } } } });
