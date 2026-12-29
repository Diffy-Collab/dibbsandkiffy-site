// wander.js — ants in trees and bushes don't walk ruler-straight. Each one takes her own wandering way through leaves and up trunks,
// and drifts a little to one side or the other as she goes, so a busy branch looks like ants and not like a dotted line.
'use strict';
const treeT = (x, y) => { const t = tAt(x, y); return t === T.LEAF || t === T.WOOD; };
const wStep = (x, y, nx, ny, raft) => walk(nx, ny, raft) && (nx === x || ny === y || passT(tAt(nx, y), raft) || passT(tAt(x, ny), raft)) && !(W.anyWall && wallPlantHop(x, y, nx, ny));
// a jittery walk from one square to another: the same number of steps as a straight one, with the turns in a different order each time
function wLeg(x, y, tx, ty, raft, out) { let run = 0, dg = Math.random() < 0.5; while (x !== tx || y !== ty) { const ax = Math.abs(tx - x), ay = Math.abs(ty - y), sx = Math.sign(tx - x), sy = Math.sign(ty - y), n = Math.max(ax, ay), m = Math.min(ax, ay); if (out.length > 400) return false; if (run-- <= 0) { dg = Math.random() < m / n; run = Math.random() * 2.2 | 0; }
    const can = m > 0, must = m >= n, d = must || (dg && can), nx = d ? x + sx : ax >= ay ? x + sx : x, ny = d ? y + sy : ax >= ay ? y : y + sy; if (!wStep(x, y, nx, ny, raft) || !treeT(nx, ny)) return false; x = nx; y = ny; out.push(K(x, y)); } return true; }
function wander2(a) { const p = a.path, L = p.length; let i = 0, x = a.x, y = a.y; const out = []; let any = false;
  while (i < L) { let j = i; while (j < L && treeT(KX(p[j]), KY(p[j]))) j++; // a stretch through leaves or along a trunk
    if (j - i < 4) { const e = Math.max(j, i + 1); for (; i < e; i++) out.push(p[i]); x = KX(p[i - 1]); y = KY(p[i - 1]); continue; }
    while (i < j) { const n = Math.min(j - i, 4 + (Math.random() * 7 | 0)), e = p[i + n - 1], ex = KX(e), ey = KY(e); let got = null;
      if (n >= 3) for (let q = 0; q < 4 && !got; q++) { const dx = ex - x, dy = ey - y, l = Math.hypot(dx, dy) || 1, f = 0.3 + Math.random() * 0.4, s = (Math.random() * 2 - 1) * Math.min(3, n * 0.34), mx = Math.round(x + dx * f - dy / l * s), my = Math.round(y + dy * f + dx / l * s), o = []; if (treeT(mx, my) && wLeg(x, y, mx, my, a.raft, o) && wLeg(mx, my, ex, ey, a.raft, o) && o.length <= n * 1.5 + 1) got = o; }
      if (got) { for (const k of got) out.push(k); any = true; } else for (let q = i; q < i + n; q++) out.push(p[q]); x = ex; y = ey; i += n; } }
  if (any) a.path = out; }
{ const go = window.goTo; window.goTo = function (a, goal, then, limit) { const r = go.apply(this, arguments); if (r && a.path && a.path.length > 4 && !(PORTAL && a.path.length > 60)) { const e = a.path[a.path.length - 1]; if (treeT(a.x, a.y) || treeT(KX(e), KY(e)) || treeT(KX(a.path[a.path.length >> 1]), KY(a.path[a.path.length >> 1]))) wander2(a); } return r; };
  // a smooth drift inside each square: slow waves, different for every ant
  const hug = window.antHug; window.antHug = function (a) { if (a.flying || a.falling) return hug.apply(this, arguments); const t = getT(a.x, a.y); if (t !== T.LEAF && t !== T.WOOD) return hug.apply(this, arguments); const h = hug.apply(this, arguments), s = a.id * 1.7, u = a.px * 0.85, v = a.py * 0.85, k = 0.36; return [h[0] * 0.5 + k * (Math.sin(v * 0.9 + s) * 0.65 + Math.sin(u * 0.5 + v * 1.7 + s * 2.3) * 0.35), h[1] * 0.5 + k * (Math.sin(u * 0.9 + s * 1.3) * 0.65 + Math.sin(v * 0.5 - u * 1.6 + s) * 0.35), h[2]]; };
  // she faces the way she really moves, turning smoothly instead of snapping between eight directions
  const da = window.drawAnt; window.drawAnt = function (a) { if (!a.path || a.falling || a.flying || a.enemy || !(getT(a.x, a.y) === T.LEAF || getT(a.x, a.y) === T.WOOD)) { a._wa = undefined; return da.apply(this, arguments); }
    const X = a.px + (a.ox || 0), Y = a.py + (a.oy || 0), dx = X - (a._wx ?? X), dy = Y - (a._wy ?? Y), d = Math.hypot(dx, dy); if (d > 0.012 && d < 2) { const t = Math.atan2(dy, dx); if (a._wa === undefined) a._wa = t; else { let e = t - a._wa; e = Math.atan2(Math.sin(e), Math.cos(e)); a._wa += e * 0.35; } a._wx = X; a._wy = Y; } else if (a._wx === undefined || d >= 2) { a._wx = X; a._wy = Y; }
    if (a._wa === undefined) return da.apply(this, arguments); const g = a.ang; a.ang = a._wa; try { return da.apply(this, arguments); } finally { a.ang = g; } }; }
