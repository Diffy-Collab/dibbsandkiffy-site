// ---------- the title lettering: soft honey swirls and little bubbles ----------
let honeyTex = null;
function honeyURL() {
  if (honeyTex) return honeyTex; const w = 760, h = 128, c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2; const g = c.getContext('2d'); g.scale(2, 2); g.lineCap = 'round';
  let q = 7; const r = () => (q = (q * 16807) % 2147483647) / 2147483647, top = h * .2, base = h * .86;
  for (let j = 0; j < 7; j++) { g.strokeStyle = j % 2 ? 'rgba(255,240,170,.22)' : 'rgba(170,84,6,.17)'; g.lineWidth = 4 + r() * 5; g.beginPath(); const y = h * (.3 + j * .09); for (let x = 0; x <= w; x += 8) g.lineTo(x, y + Math.sin(x * .018 + j * 1.7) * 6 + Math.sin(x * .05 + j) * 2); g.stroke(); }
  for (let i = 0; i < 150; i++) { const x = r() * w, y = top + r() * (base - top), a = 1 + r() * r() * 5; g.fillStyle = 'rgba(255,246,200,.16)'; g.beginPath(); g.arc(x, y, a, 0, 7); g.fill(); g.strokeStyle = 'rgba(130,62,4,.3)'; g.lineWidth = .8; g.beginPath(); g.arc(x, y, a, .2, 2.6); g.stroke(); g.fillStyle = 'rgba(255,255,240,.75)'; g.beginPath(); g.arc(x - a * .35, y - a * .4, Math.max(.5, a * .22), 0, 7); g.fill(); }
  return (honeyTex = c.toDataURL());
}
(() => { const ts = window.titleScreen; window.titleScreen = function () { const r = ts.apply(this, arguments); try { const h = document.querySelector('#title h1'); if (h) { const b = getComputedStyle(h).backgroundImage; if (/gradient/.test(b) && !/url\(/.test(b)) { h.style.setProperty('background-image', 'url(' + honeyURL() + '),' + b, 'important'); h.style.setProperty('background-size', '100% 100%', 'important'); } } } catch (e) { } return r; }; })();
