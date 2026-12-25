// dock.js — one bottom dock that fits any screen: buttons that don't fit fold into a "More" button
// (most-used stay out front), and More opens a small grid with the rest. Nothing is ever cut off.
'use strict';
const DOCK_PRI = { // higher stays visible longer
  'look': 100, 'dig': 96, 'room': 90, 'fill': 86, 'build': 82, 'bAlerts': 78, 'bColony': 74, 'bJobs': 68, 'flag': 62, 'bDisc': 60,
  'erase': 56, 'spawn': 52, 'bRec': 48, 'bPedia': 44, 'brush': 40, 'bHome': 92, 'bTrails': 34, 'bSound': 30,
};
const DOCK_CORNER = (() => { try { return window.self !== window.top ? 48 : 2; } catch (e) { return 48; } })(); // the Claude page floats a round button in the bottom-right corner
const dockId = b => b.dataset.t || b.id;
function dockButtons() { return [...document.querySelectorAll('#tools .tool, #side .sbtn')].filter(b => !b.classList.contains('hidden')); }

function layoutDock() {
  const dock = $('dock'); if (!dock || dock.classList.contains('hidden') || !dock.offsetParent) return;
  let more = $('dockMore');
  if (!more) {
    more = document.createElement('button'); more.id = 'dockMore'; more.className = 'sbtn'; more.setAttribute('aria-label', 'More buttons');
    more.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg><span>More</span><i class="mdot hidden"></i>';
    more.onclick = e => { e.stopPropagation(); toggleDockMore(); };
    dock.appendChild(more);
  }
  const all = dockButtons(); all.forEach(b => b.classList.remove('ovf'));
  more.classList.add('hidden');
  const W0 = Math.min(window.innerWidth, document.documentElement.clientWidth || 1e9), avail = W0 - 16 - DOCK_CORNER * 2; // keep clear of the host's button in the bottom-right corner
  const bw = (all[0] && all[0].offsetWidth) || 58, gap = 3, chrome = 10 + 14; // dock padding + the divider
  const need = n => n * bw + (n - 1) * gap + chrome;
  if (need(all.length) <= avail && !['tools', 'side'].some(id => { const e = $(id); return e && e.scrollWidth > e.clientWidth + 1; })) { closeDockMore(); syncDockMore(); syncDock && syncDock(); return; }
  const order = [...all].sort((a, b) => (DOCK_PRI[dockId(a)] || 0) - (DOCK_PRI[dockId(b)] || 0)); // lowest priority first
  let shown = all.length + 1; // + the More button
  for (const b of order) { if (need(shown) <= avail) break; b.classList.add('ovf'); shown--; }
  more.classList.remove('hidden');
  // labels can be wider than the first button: keep folding until everything really fits
  const tight = () => dock.offsetWidth > W0 - 8 || ['tools', 'side'].some(id => { const e = $(id); return e && e.scrollWidth > e.clientWidth + 1; });
  for (const b of order) { if (!tight()) break; b.classList.add('ovf'); }
  syncDockMore(); syncDock && syncDock();
}
try { document.fonts.ready.then(() => layoutDock()); } catch (e) { } // the real letters can be wider than the stand-in ones
// More lights up when the tool in use, or an unread badge, is folded inside it
function syncDockMore() {
  const more = $('dockMore'); if (!more) return;
  const hid = dockButtons().filter(b => b.classList.contains('ovf'));
  more.classList.toggle('on', hid.some(b => b.classList.contains('tool') && b.classList.contains('on')));
  const dot = more.querySelector('.mdot'); if (dot) dot.classList.toggle('hidden', !hid.some(b => { const g = b.querySelector('.badge'); return g && !g.classList.contains('hidden') && g.textContent; }));
  if (!$('dockpop').classList.contains('hidden')) fillDockMore();
}
function fillDockMore() {
  const pop = $('dockpop'), hid = dockButtons().filter(b => b.classList.contains('ovf'));
  pop.innerHTML = hid.map(b => `<button class="${b.className.replace('ovf', '').trim()}" data-for="${dockId(b)}">${b.innerHTML}</button>`).join('');
  pop.querySelectorAll('button').forEach(nb => nb.onclick = e => {
    e.stopPropagation();
    const id = nb.dataset.for, orig = document.querySelector(`#tools .tool[data-t="${id}"]`) || $(id);
    closeDockMore(); if (orig) orig.click(); setTimeout(syncDockMore, 30);
  });
}
function toggleDockMore() { const pop = $('dockpop'); if (pop.classList.contains('hidden')) { fillDockMore(); pop.classList.remove('hidden'); } else closeDockMore(); }
function closeDockMore() { const pop = $('dockpop'); if (pop) pop.classList.add('hidden'); }

// re-fit whenever the screen size changes or buttons appear, disappear or change
window.addEventListener('resize', () => layoutDock());
document.addEventListener('pointerdown', e => { const pop = $('dockpop'); if (pop && !pop.classList.contains('hidden') && !pop.contains(e.target) && e.target.closest('#dockMore') === null) closeDockMore(); }, true);
setInterval(() => { if (S && !S.demo) syncDockMore(); }, 400);
{ // run after the functions that rebuild the dock's buttons
  const wrap = name => { const f = window[name]; if (typeof f !== 'function') return; window[name] = function (...a) { const r = f.apply(this, a); try { layoutDock(); } catch (e) {} return r; }; };
  setTimeout(() => { wrap('buildTools'); wrap('applySideGating'); wrap('enterGame'); }, 0);
}
