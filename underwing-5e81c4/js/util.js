// util.js — math, noise, random numbers and small page helpers. No game rules in here.
'use strict';
const TAU = Math.PI * 2, HAS_DOM = typeof document !== 'undefined';
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
function hash(i, j, s) {
  let h = (Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263) + Math.imul(s | 0, 982451653)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296;
}
function vn1(x, s) { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(hash(i, 0, s), hash(i + 1, 0, s), u); }
function vn2(x, y, s) {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  return lerp(lerp(hash(i, j, s), hash(i + 1, j, s), u), lerp(hash(i, j + 1, s), hash(i + 1, j + 1, s), u), v);
}
function fbm1(x, s, o) { let v = 0, a = 0.5, f = 1, n = 0; for (let i = 0; i < o; i++) { v += vn1(x * f, s + i * 17) * a; n += a; a *= 0.5; f *= 2; } return v / n; }
function fbm2(x, y, s, o) { let v = 0, a = 0.5, f = 1, n = 0; for (let i = 0; i < o; i++) { v += vn2(x * f, y * f, s + i * 17) * a; n += a; a *= 0.5; f *= 2; } return v / n; }
function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
let RNG = null; const R = () => RNG ? RNG() : Math.random();
const pick = a => a[Math.floor(R() * a.length)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1) + 'k' : String(Math.round(n));
const hex2 = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const mixC = (a, b, k) => { const A = hex2(a), B = hex2(b); return '#' + A.map((v, i) => clamp(Math.round(v + (B[i] - v) * k), 0, 255).toString(16).padStart(2, '0')).join(''); };
const rgba = (c, a) => { const A = hex2(c); return `rgba(${A[0]},${A[1]},${A[2]},${a})`; };

// update a panel in place, so pictures don't flicker and buttons stay under the finger
function patchHTML(el, html) {
  if (el._h === html) return; el._h = html;
  const t = document.createElement('template'); t.innerHTML = html;
  const go = (A, B) => {
    const a = [...A.childNodes], b = [...B.childNodes];
    b.forEach((n, i) => { const o = a[i]; if (!o) return A.appendChild(n);
      if (o.nodeName === n.nodeName && n.dataset && n.dataset.pic && n.dataset.pic === o.dataset.pic && n.className === o.className) return;
      if (n.nodeName === 'CANVAS' || (n.dataset && n.dataset.pic) || o.nodeType !== n.nodeType || o.nodeName !== n.nodeName) return o.replaceWith(n);
      if (n.nodeType !== 1) { if (o.data !== n.data) o.data = n.data; return; }
      for (const x of [...o.attributes]) if (!n.hasAttribute(x.name)) o.removeAttribute(x.name);
      for (const x of n.attributes) if (o.getAttribute(x.name) !== x.value) o.setAttribute(x.name, x.value);
      go(o, n); });
    for (let i = b.length; i < a.length; i++) a[i].remove();
  };
  go(el, t.content);
}
