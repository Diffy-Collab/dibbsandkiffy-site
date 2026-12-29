// util.js — math helpers, noise, packed tile keys
'use strict';
const $ = id => document.getElementById(id);
const CH = 32;                 // chunk size in tiles
const KOFF = 1048576, KH = 8192, KYO = 4096;
function K(x, y) { return (x + KOFF) * KH + (y + KYO); }
function KX(k) { return Math.floor(k / KH) - KOFF; }
function KY(k) { return (k % KH) - KYO; }

function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function lerp(a, b, t) { return a + (b - a) * t; }
function sstep(a, b, x) { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
function dist(ax, ay, bx, by) { const dx = ax - bx, dy = ay - by; return Math.sqrt(dx * dx + dy * dy); }

function hash(i, j, s) {
  let h = (Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263) + Math.imul(s | 0, 982451653)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function vn1(x, s) {
  const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
  return lerp(hash(i, 0, s), hash(i + 1, 0, s), u);
}
function vn2(x, y, s) {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = lerp(hash(i, j, s), hash(i + 1, j, s), u);
  const b = lerp(hash(i, j + 1, s), hash(i + 1, j + 1, s), u);
  return lerp(a, b, v);
}
function fbm1(x, s, o) { let v = 0, a = 0.5, f = 1, n = 0; for (let i = 0; i < o; i++) { v += vn1(x * f, s + i * 17) * a; n += a; a *= 0.5; f *= 2; } return v / n; }

// small seeded RNG
function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
let RNG = null; const R = () => RNG ? RNG() : Math.random(); // a match builds its map from a shared seed (match.js)
function pick(a) { return a[Math.floor(R() * a.length)]; }
function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

// which placed things are mirrored left to right (see flip.js)
function isFlip(key) { return !!(S && S.x50 && S.x50.flips && S.x50.flips[key]); }

// update a panel in place: only what really changed is touched, so pictures don't reload (that made them flicker) and buttons stay put
function patchHTML(el, html) { const t = document.createElement('template'); t.innerHTML = html; const names = n => [...n.attributes].map(a => a.name).sort().join();
  const go = (A, B) => { const a = [...A.childNodes], b = [...B.childNodes]; b.forEach((n, i) => { const o = a[i]; if (!o) return A.appendChild(n); if (n.nodeName === 'CANVAS' && o.nodeName === 'CANVAS' && n.dataset.pic === o.dataset.pic) return; if (n.nodeName === 'CANVAS' || o.nodeType !== n.nodeType || o.nodeName !== n.nodeName || (n.nodeType === 1 && names(o) !== names(n))) return o.replaceWith(n); if (n.nodeType !== 1) { if (o.data !== n.data) o.data = n.data; return; } for (const x of n.attributes) if (o.getAttribute(x.name) !== x.value) o.setAttribute(x.name, x.value); go(o, n); }); for (let i = b.length; i < a.length; i++) a[i].remove(); }; go(el, t.content); }
