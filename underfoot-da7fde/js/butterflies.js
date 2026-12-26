// butterflies.js — caterpillars grow, hang up as a chrysalis, and come out as butterflies that sip nectar and lay eggs.
// One game year is 24 days (6 per season), so the whole cycle is squeezed: about 3 days as a caterpillar,
// 1.5 days in the chrysalis (a chrysalis made in autumn waits for spring), about 4 days as a butterfly.
'use strict';
CDEF.chrysalis = { name: 'Chrysalis', hp: 16, atk: 0, spd: 0, zone: 'surface', prey: true, meat: 6, fact: 'butterfly', desc: 'A caterpillar rebuilding itself into a butterfly. Ants will eat it if they find it.' };
CDEF.butterfly = { name: 'Butterfly', hp: 10, atk: 0, spd: 2.6, zone: 'air', fly: true, hostile: false, meat: 2, fact: 'butterfly', desc: 'Sips nectar from flowers (a little less for your foragers) and lays eggs that hatch into caterpillars.' };
CSIZE.chrysalis = [2, 0];
CSIZE.butterfly = [2.3, 0];
const BFLY_SP = [ // wing colors: main, edge, spots
  { n: 'orange', a: '#f08a24', b: '#2a1a10', s: '#fff4dc' },
  { n: 'blue', a: '#5aa0f0', b: '#1d2f55', s: '#dff0ff' },
  { n: 'yellow', a: '#f6d64a', b: '#4a3a10', s: '#fffbe6' },
  { n: 'white', a: '#f4f1ea', b: '#6b6b6b', s: '#2b2b2b' },
];
const bflySp = c => (c.sp ?? (c.sp = c.id % BFLY_SP.length));
const BFLY = { cat: 3, pupa: 1.5, life: 4 };

// caterpillar: eat, grow, then pupate
AI.caterpillar = c => {
  if (c.t0 === undefined) c.t0 = S.t - R() * DAY * 1.5; // the ones already out in the world are part-grown
  bflySp(c);
  // gravity: nothing to hold on to underneath, so it drops (caterpillars can't fly)
  { const here = getT(c.x, c.y), below = getT(c.x, c.y + 1);
    if (here !== T.LEAF && here !== T.WOOD && !SOLID[below] && below !== T.LEAF && below !== T.WOOD && below !== T.WATER) { c.y++; c.py = c.y; c.path = null; return; } }
  if (S.t - c.t0 > DAY * BFLY.cat && season() !== 3 && !c.path) { pupate(c); return; }
  if (R() < 0.5) cWander(c, 15);
};
function pupate(c) {
  const ch = mkCreature('chrysalis', c.x, c.y, { found: c.found, sp: c.sp, t0: S.t, hang: hangSpot(c.x, c.y) });
  c.dead = true; c.gone = true; for (const q of S.squads || []) if (q.flag && q.flag.on === c.id) { q.flag.on = ch.id; q.flag.name = 'chrysalis'; } // a squad hunting it keeps going
  if (c.found && Math.abs(c.x - S.home.x) < 60) toast('A caterpillar has made its chrysalis.', 'fact', 'butterfly', ch);
  unlock('butterfly', 0.5);
}
// hang from a leaf, branch or ledge above if there is one; otherwise stand upright on a stem (swallowtails do this)
function hangSpot(x, y) { const t = getT(x, y - 1); return SOLID[t] || t === T.LEAF || t === T.WOOD; }

AI.chrysalis = c => {
  if (c.t0 === undefined) c.t0 = S.t;
  const sea = season();
  if (S.t - c.t0 > DAY * BFLY.pupa && (sea === 0 || sea === 1 || (sea === 2 && S.day % 6 < 3))) emerge(c);
};
function emerge(c) {
  const b = mkCreature('butterfly', c.x, c.y - (c.hang ? 0 : 1), { found: c.found, sp: c.sp, t0: S.t, eggs: 2 + Math.floor(R() * 2) });
  b.home = { x: c.x, y: c.y };
  c.dead = true; c.gone = true; S.stats.bfly = (S.stats.bfly || 0) + 1;
  if (c.found && Math.abs(c.x - S.home.x) < 60) toast('A butterfly came out of its chrysalis!', 'good', 'butterfly', b);
  unlock('butterfly');
}

AI.butterfly = c => {
  if (c.t0 === undefined) c.t0 = S.t;
  bflySp(c);
  // old age, or the first frost
  if (S.t - c.t0 > DAY * BFLY.life || season() === 3) { c.dead = true; c.gone = true; return; }
  // sipping nectar
  if (c.sip > S.t) { if (c.flower && c.flower.amt > 0.02) c.flower.amt -= 0.004; return; }
  // lay an egg on a plant: a tiny caterpillar appears below
  if (c.eggs > 0 && S.t - c.t0 > DAY * 0.8 && R() < 0.004 && season() < 2) {
    const x = c.x, s = surf(x), near = S.ents.filter(e => e.kind === 'caterpillar' && !e.dead && Math.abs(e.x - x) < 40).length;
    if (near < 5 && s < WL && getT(x, s - 1) === T.AIR && (S.ents.some(e => e.kind === 'flower' && Math.abs(e.x - x) < 4) || (typeof bushCover === 'function' && bushCover(x, s - 1)))) {
      c.eggs--; mkCreature('caterpillar', x, s - 1, { found: c.found, t0: S.t, sp: c.sp, small: true });
    }
  }
  // fly to flowers with nectar
  let best = null, bd = 45;
  for (const e of S.ents) if (e.kind === 'flower' && !e.dead && e.amt > 0.5 && Math.abs(e.x - c.home.x) < 90 && e !== c.lastFlower) { const d = dist(c.px, c.py, e.x, e.y); if (d < bd) { bd = d; best = e; } }
  if (best && bd < 1.5 && R() < 0.5) { c.sip = S.t + 1.5 + R() * 3.5; c.flower = best; c.lastFlower = best; c.tgt = null; return; }
  if (best && R() < 0.45) c.tgt = { x: best.x, y: best.y - 1 };
  else if (!c.tgt || (Math.abs(c.tgt.x - c.x) <= 1 && Math.abs(c.tgt.y - c.y) <= 1) || R() < 0.03) { // wander widely between flowers
    if (R() < 0.15) c.home = { x: c.x, y: c.y };
    const gx = Math.round(c.home.x + (R() - 0.5) * 90);
    c.tgt = { x: gx, y: Math.round(landTop(gx) - 3 - R() * 10) };
  }
  // fluttering flight: wobbles up and down on the way
  let dx = Math.sign(c.tgt.x - c.x), dy = Math.sign(c.tgt.y - c.y);
  if (R() < 0.3) dy = R() < 0.5 ? -1 : 1;
  if (dx) c.dir = dx;
  const bad = (x, y) => solid(x, y) || getT(x, y) === T.WATER || y < -60;
  let nx = c.x + dx, ny = c.y + dy;
  if (bad(nx, ny)) { ny = c.y - 1; if (bad(nx, ny)) { nx = c.x; if (bad(nx, ny)) { c.tgt = null; return; } } }
  c.path = [K(nx, ny)]; c.pi = 0;
};

// ---------- art ----------
function artChrysalis(c, z) {
  const sp = BFLY_SP[bflySp(c)], age = clamp((S.t - (c.t0 || S.t)) / (DAY * BFLY.pupa), 0, 1);
  // color shifts toward the wing color showing through just before it opens
  const body = mixHex('#6fae3c', sp.a, age > 0.75 ? (age - 0.75) * 2.4 : 0);
  const sway = Math.sin(S.t * 1.3 + c.id) * 0.06;
  ctx.rotate(sway);
  if (c.hang) {
    line([0, -z * 0.5, 0, -z * 0.38], Math.max(1, z * 0.02), 'rgba(240,240,230,.85)'); // silk pad
    ctx.translate(0, -z * 0.08);
    gEll(0, 0, z * 0.12, z * 0.28, 0, body, '#2f5a17', -0.3, -0.5);
    gEll(0, -z * 0.27, z * 0.06, z * 0.06, 0, body, '#2f5a17');
  } else {
    line([-z * 0.05, z * 0.45, -z * 0.03, -z * 0.15], Math.max(1, z * 0.03), '#5d8a35'); // the stem it's girdled to
    line([-z * 0.12, z * 0.02, z * 0.1, -z * 0.02], Math.max(1, z * 0.012), 'rgba(240,240,230,.8)'); // silk girdle
    gEll(z * 0.05, 0, z * 0.11, z * 0.27, 0.12, body, '#2f5a17', -0.3, -0.5);
  }
  // wing-case lines and a gold dotted band
  ctx.strokeStyle = 'rgba(30,60,20,.45)'; ctx.lineWidth = Math.max(1, z * 0.012);
  ctx.beginPath(); ctx.moveTo(-z * 0.08, -z * 0.05); ctx.quadraticCurveTo(z * 0.02, z * 0.12, z * 0.08, z * 0.2); ctx.stroke();
  ctx.fillStyle = '#ffd24a';
  for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.arc(i * z * 0.035 + (c.hang ? 0 : z * 0.05), -z * 0.12, Math.max(0.8, z * 0.014), 0, TAU); ctx.fill(); }
}
function artButterfly(c, z) {
  const sp = BFLY_SP[bflySp(c)], sipping = c.sip > S.t;
  // side view: wings swing from high over the back down to below the body and back up
  const ph = S.t * 11 + c.id * 1.7, flap = sipping ? 0.85 + Math.sin(S.t * 1.5 + c.id) * 0.12 : Math.cos(ph) * 0.8 + 0.2;
  ctx.translate(0, Math.sin(S.t * 5 + c.id) * z * 0.1);
  const wing = (fore, far) => {
    const sy = Math.sign(flap) * Math.max(0.12, Math.abs(flap)); // negative = wings below the body
    ctx.save(); ctx.scale(1.3, 1.3 * sy * (far ? 0.88 : 1));
    ctx.globalAlpha = far ? 0.75 : 1;
    ctx.beginPath();
    if (fore) { ctx.moveTo(0, 0); ctx.bezierCurveTo(z * 0.1, -z * 0.45, z * 0.55, -z * 0.5, z * 0.45, -z * 0.12); ctx.closePath(); }
    else { ctx.moveTo(-z * 0.02, 0); ctx.bezierCurveTo(-z * 0.05, -z * 0.4, -z * 0.42, -z * 0.35, -z * 0.28, -z * 0.05); ctx.closePath(); }
    ctx.fillStyle = sp.a; ctx.fill();
    ctx.lineWidth = Math.max(1, z * 0.03); ctx.strokeStyle = sp.b; ctx.stroke();
    // veins and spots
    ctx.lineWidth = Math.max(0.7, z * 0.01); ctx.strokeStyle = sp.b; ctx.globalAlpha *= 0.55;
    ctx.beginPath(); if (fore) { ctx.moveTo(0, 0); ctx.lineTo(z * 0.32, -z * 0.38); ctx.moveTo(0, 0); ctx.lineTo(z * 0.42, -z * 0.2); } else { ctx.moveTo(0, 0); ctx.lineTo(-z * 0.25, -z * 0.28); } ctx.stroke();
    ctx.globalAlpha = far ? 0.75 : 1; ctx.fillStyle = sp.s;
    if (fore) { ctx.beginPath(); ctx.arc(z * 0.38, -z * 0.3, Math.max(1, z * 0.03), 0, TAU); ctx.arc(z * 0.3, -z * 0.38, Math.max(1, z * 0.022), 0, TAU); ctx.fill(); }
    else { ctx.beginPath(); ctx.arc(-z * 0.22, -z * 0.12, Math.max(1, z * 0.028), 0, TAU); ctx.fill(); }
    ctx.restore();
  };
  ctx.save(); ctx.translate(-z * 0.03, 0); wing(true, true); wing(false, true); ctx.restore(); // far wings
  // body: thorax, long abdomen, head, clubbed antennae
  gEll(-z * 0.12, z * 0.03, z * 0.17, z * 0.045, 0.1, '#3a2e28', '#120c0a');
  gEll(z * 0.04, 0, z * 0.07, z * 0.06, 0, '#4a3c34', '#140e0c');
  gEll(z * 0.12, -z * 0.02, z * 0.045, z * 0.045, 0, '#3a2e28', '#120c0a');
  line([z * 0.14, -z * 0.05, z * 0.26, -z * 0.22], Math.max(1, z * 0.012), '#1a1210');
  line([z * 0.13, -z * 0.05, z * 0.22, -z * 0.24], Math.max(1, z * 0.012), '#1a1210');
  ctx.fillStyle = '#1a1210'; ctx.beginPath(); ctx.arc(z * 0.26, -z * 0.22, Math.max(1, z * 0.018), 0, TAU); ctx.arc(z * 0.22, -z * 0.24, Math.max(1, z * 0.018), 0, TAU); ctx.fill();
  wing(true, false); wing(false, false); // near wings on top
}
