// options.js — one Options screen with tabs: Looks, Game, Display, Interface, Sound and Controls (rebindable keys).
// It gathers settings that used to be spread across the menu and the Orders screen.
'use strict';

// ---------- key bindings ----------
const KB_DEF = [
  ['pause', 'Pause / resume', ' '], ['s1', 'Normal speed', '1'], ['s2', 'Speed 2×', '2'], ['s4', 'Speed 4×', '3'], ['s8', 'Speed 8×', '4'],
  ['up', 'Move view up', 'w'], ['left', 'Move view left', 'a'], ['down', 'Move view down', 's'], ['right', 'Move view right', 'd'],
  ['zin', 'Zoom in', '='], ['zout', 'Zoom out', '-'],
  ['look', 'Look tool', 'l'], ['dig', 'Dig tool', 'g'], ['wall', 'Wall tool', 'f'], ['rooms', 'Rooms tool', 'r'],
  ['jobs', 'Jobs screen', 'j'], ['disc', 'Discover screen', 'k'], ['map', 'Map views', 't'], ['home', 'Go to the queen', 'h'], ['photo', 'Photo mode', 'p'],
];
const KB = { def: Object.fromEntries(KB_DEF.map(([a, , k]) => [a, k])), b: {}, wait: null };
try { KB.b = JSON.parse(localStorage.getItem('uf_keys') || '{}'); } catch (e) { KB.b = {}; }
const kbKey = a => KB.b[a] ?? KB.def[a];
const kbName = k => k === ' ' ? 'Space' : k === 'arrowup' ? '↑' : k === 'arrowdown' ? '↓' : k === 'arrowleft' ? '←' : k === 'arrowright' ? '→' : k.length === 1 ? k.toUpperCase() : k[0].toUpperCase() + k.slice(1);
function kbSave() { try { localStorage.setItem('uf_keys', JSON.stringify(KB.b)); } catch (e) { } }
function kbRemap(e, type) {
  if (e._uf || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName || '')) return;
  const k = (e.key || '').toLowerCase();
  if (KB.wait && type === 'keydown') { e.preventDefault(); e.stopImmediatePropagation(); if (k !== 'escape') { const a = KB.wait, old = kbKey(a), other = KB_DEF.find(([b]) => b !== a && kbKey(b) === k); if (other) KB.b[other[0]] = old; KB.b[a] = k; for (const [b] of KB_DEF) if (KB.b[b] === KB.def[b]) delete KB.b[b]; kbSave(); } KB.wait = null; optionsScreen('keys'); return; }
  const act = KB_DEF.find(([a]) => kbKey(a) === k);
  if (act && KB.def[act[0]] !== k) { e.preventDefault(); e.stopImmediatePropagation(); const ev = new KeyboardEvent(type, { key: KB.def[act[0]], bubbles: true, cancelable: true, shiftKey: e.shiftKey }); ev._uf = 1; e.target.dispatchEvent(ev); return; }
  if (!act && KB_DEF.some(([a, , d]) => d === k && kbKey(a) !== k)) { e.stopImmediatePropagation(); } // a default key whose action moved elsewhere does nothing now
}
addEventListener('keydown', e => kbRemap(e, 'keydown'), true);
addEventListener('keyup', e => kbRemap(e, 'keyup'), true);

// ---------- the screen ----------
let optTab = 'looks';
const inGame = () => !!(S && !S.demo);
// panel look: the framed panels wear a wood-grain texture, so the solidity slider and the style tint have to reach the texture too
const PANEL = { src: GTEX.grain, img: null, key: '' };
function panelLook() {
  if (!PANEL.img) { PANEL.img = new Image(); PANEL.img.onload = panelLook; PANEL.img.src = PANEL.src; return; } if (!PANEL.img.complete || !PANEL.img.naturalWidth) return;
  const o = UILAY.opt, st = UI_STYLES[o.style] || UI_STYLES.glass, a = clamp(o.op, 30, 100) / 100, key = o.style + a; if (key === PANEL.key) return; PANEL.key = key;
  const w = PANEL.img.naturalWidth, h = PANEL.img.naturalHeight, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.globalAlpha = a * 0.4; g.drawImage(PANEL.img, 0, 0); // faint, so it never fights with the words
  if (o.style && o.style !== 'glass') { g.globalAlpha = 1; g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(${Math.min(255, st[0] * 2.4)},${Math.min(255, st[1] * 2.4)},${Math.min(255, st[2] * 2.4)},.5)`; g.fillRect(0, 0, w, h); }
  const r = document.documentElement.style; r.setProperty('--tex-hud', `url(${c.toDataURL()})`); // only the in-game panels, never menus or cards
  r.setProperty('--hud2', `rgba(${st[0] + 8},${st[1] + 6},${st[2] + 4},${a.toFixed(2)})`);
  r.setProperty('--pblur', (1 + Math.max(0, a - 0.3) / 0.7 * 13).toFixed(1) + 'px'); // see-through panels blur less, so the world really shows
  const tr = $('trials'); if (tr) tr.style.zoom = (UILAY.z || 1) === 1 ? '' : UILAY.z;
}
(() => { const au = window.applyUIStyle; window.applyUIStyle = function () { const r = au.apply(this, arguments); try { panelLook(); } catch (e) { } return r; }; try { panelLook(); } catch (e) { } })();
function optRow(label, on, act, note = '', off = false) {
  return `<label class="orow ${off ? 'off' : ''}"><span><b>${label}</b>${note ? `<small>${note}</small>` : ''}</span><input type="checkbox" ${on ? 'checked' : ''} ${off ? 'disabled' : ''} onchange="${act};optionsScreen()"></label>`;
}
function optionsScreen(tab) {
  if (tab) optTab = tab; const g = inGame(), needGame = g ? '' : 'Start or load a colony to change this.';
  const tabs = [['looks', 'Looks'], ['game', 'Game'], ['display', 'Display'], ['ui', 'Interface'], ['sound', 'Sound'], ['keys', 'Controls']];
  let body = '';
  if (optTab === 'looks') body = `<p class="onote">Looks only. Pick a tint when you start a new colony.</p>` +
    PACKS.map(p => `<div class="ordsec"><b>${p.n}</b><div class="ordb">${p.d}<div style="display:flex;gap:8px;margin:8px 0">${p.tints.map(([, n, c]) => `<span title="${n}" style="width:30px;height:30px;border-radius:50%;background:${c};border:2px solid rgba(255,255,255,.4)"></span>`).join('')}</div>${packOwned(p.id) ? '<b style="color:#7bd389">Owned</b>' : `<button class="btn sun mini" onclick="packUnlockQuiet('${p.id}')">${EDITION.shopFree ? 'Unlock (free in this test build)' : 'Unlock'}</button>`}</div></div>`).join('');
  else if (optTab === 'game') {
    body = optRow('Pause when I leave the game', ideaOn('awaypause'), "ideaSet('awaypause', this.checked)", 'Stops the clock when you switch tabs or apps.') +
      optRow('Slow mode', ideaOn('slow', false), "ideaSet('slow', this.checked)", 'The whole game runs at 60% speed. Good for younger players.') +
      optRow('Pip the guide', ideaOn('pip', true), "ideaSet('pip', this.checked)", 'Tips from Pip in sandbox games.') +
      `<p class="onote">Autosaves every in-game day.</p>`; }
  else if (optTab === 'display') {
    body = optRow('Underground darkness and lights', lightOn(), 'setLight(this.checked)') +
      optRow('Numbers on health bars', barNumsOn(), 'setBarNums(this.checked)') +
      optRow('Show the minimap', ideaOn('minimap', innerWidth > 640), "ideaSet('minimap', this.checked)") +
      optRow('Show the Coming up panel', ideaOn('trials', true), "ideaSet('trials', this.checked)", 'Threat forecasts, readiness and colony size.') +
      optRow('Job outfits', ideaOn('jobgear', false), "ideaSet('jobgear', this.checked);antSpr.clear()", 'Ants wear a little something for their job: nurse caps, hard hats, leaf satchels, baskets, helmets and more.') +
      optRow('Larger text', ideaOn('bigtext', false), "ideaSet('bigtext', this.checked)") +
      optRow('Colorblind-friendly squad colors', ideaOn('cb', false), "ideaSet('cb', this.checked);applyAccess()") +
      optRow('Leafy title screen', ideaOn('leafmenu', true), "ideaSet('leafmenu', this.checked)"); }
  else if (optTab === 'ui') { const o = UILAY.opt;
    const seg = (k, opts) => `<div class="oseg">${opts.map(([v, l, sw]) => `<button class="${o[k] === v ? 'on' : ''}" onclick="uiOpt('${k}','${v}');optionsScreen('ui')">${sw ? `<i style="background:${sw}"></i>` : ''}${l}</button>`).join('')}</div>`;
    body = `<div class="hudscene"><div class="hudprev" style="zoom:${UILAY.z || 1}"><b>Preview</b><span>Workers <b>42</b></span><span>Food <b>120</b></span><span>Research <b>58</b></span></div></div>
      <div class="ogrp"><b>Panel size</b>${seg('size', [['small', 'Small'], ['normal', 'Normal'], ['large', 'Large'], ['xl', 'Extra large']])}</div>
      <div class="ogrp"><b>Panel style</b>${seg('style', [['glass', 'Glass', '#3a2a1c'], ['soil', 'Soil', '#8a5a34'], ['leaf', 'Leaf', '#3f7a3a'], ['midnight', 'Midnight', '#2a3460'], ['ember', 'Ember', '#8a3a24']])}</div>
      <div class="orow"><span><b>How solid panels look</b><small>Lower lets the world show through.</small></span><input type="range" min="30" max="100" value="${o.op}" oninput="uiOpt('op', +this.value)"></div>
      ${optRow('Lock panels in place', !!o.lock, "uiOpt('lock', this.checked)", 'Drag the minimap, goals, colony card, resource bar, speed buttons or info panel to move them.')}
      <div class="row2"><button class="btn ghost" onclick="resetLayout();optionsScreen('ui')">Put panels back</button></div>`; }
  else if (optTab === 'sound') { const v = Math.round(Music.vol * 100);
    body = optRow('Game music', musicOn(), "Music.muted=!this.checked;if(this.checked&&!Music.vol)Music.vol=0.6;saveMusicPrefs();applyVolume();optionsScreen('sound')", isPhone() ? 'Off to start with on phones, so it never plays over your own music.' : '') + `<div class="orow"><span><b>Music volume</b></span><input type="range" min="0" max="100" value="${v}" oninput="Music.vol=this.value/100;Music.muted=false;saveMusicPrefs();applyVolume();this.nextElementSibling.textContent=this.value+'%'"><b>${v}%</b></div>
      <p class="onote">${Music.track ? 'Now playing: ' + TRACK_NAMES[Music.track] : musicOn() ? 'Music starts after your first tap.' : 'The game\'s music is off.'}</p>` +
      optRow('Sound effects and nature sounds', ideaOn('sfx', true), "ideaSet('sfx', this.checked)") +
      optRow('Raid drums', feel('music'), "ideaSet('f_music', this.checked)") +
      optRow('Night and digging sounds', feel('ambient'), "ideaSet('f_ambient', this.checked)") +
      optRow('Phone vibration', feel('vibe'), "ideaSet('f_vibe', this.checked)", 'On phones that support it.'); }
  else if (optTab === 'keys') body = `<p class="onote">Click to change - Esc to cancel</p>
    <div class="kbgrid">${KB_DEF.map(([a, n]) => `<span>${n}</span><button class="kbk ${KB.wait === a ? 'wait' : ''} ${KB.b[a] !== undefined ? 'chg' : ''}" onclick="KB.wait='${a}';optionsScreen('keys')">${KB.wait === a ? 'Press a key…' : kbName(kbKey(a))}</button>`).join('')}</div>
    <div class="row2"><button class="btn ghost" onclick="KB.b={};kbSave();optionsScreen('keys')">Reset all keys</button></div>`;
  modal(`<div class="card optcard"><button class="close" onclick="${g ? 'closeModal()' : 'titleScreen()'}" aria-label="Close">×</button><div class="sub">Settings</div><h2>Options</h2>
    <div class="otabs">${tabs.map(([k, n]) => `<button class="${optTab === k ? 'on' : ''}" onclick="KB.wait=null;optionsScreen('${k}')">${n}</button>`).join('')}</div><div class="obody">${body}</div>
    ${g ? '<div class="row2"><button class="btn ghost" onclick="menuScreen()">Back to the menu</button></div>' : ''}</div>`, { dismiss: true });
}
function packUnlockQuiet(id) { const u = unlocks(); u[id] = 1; try { localStorage.setItem('uf_unlocks', JSON.stringify(u)); } catch (e) { } toast('Unlocked ' + PACKS.find(p => p.id === id).n + '! Pick it when you found a new colony.', 'good'); optionsScreen('looks'); }
window.shopScreen = () => optionsScreen('looks'); // old links to the Looks shop open this tab

(() => {
  const css = document.createElement('style'); css.textContent = `
.optcard{max-width:620px;width:min(620px,94vw)}
.otabs{display:flex;flex-wrap:wrap;gap:4px;margin:8px 0 10px;border-bottom:1px solid rgba(232,186,110,.25);padding-bottom:6px}
.otabs button{font:700 14px Gluten,Fredoka,sans-serif;padding:7px 12px;border-radius:10px 10px 4px 4px;border:1px solid rgba(232,186,110,.3);background:rgba(0,0,0,.25);color:var(--txt);cursor:pointer}
.otabs button.on{background:linear-gradient(180deg,#f5c242,#c98a1a);color:#2a1608;border-color:#f5c242}
.obody{max-height:min(56vh,520px);overflow:auto;padding-right:4px}
.orow{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:8px 10px;margin:5px 0;border-radius:10px;background:rgba(0,0,0,.2);font-size:15px;cursor:pointer}
.orow small{display:block;font-size:12.5px;color:var(--dim);font-weight:400;margin-top:2px}.orow.off{opacity:.55;cursor:default}
.orow input[type=checkbox]{width:20px;height:20px;accent-color:#f5c242;flex:0 0 auto}.orow input[type=range]{flex:0 0 220px;width:220px}.orow>span{flex:1}
.onote{font-size:13.5px;color:var(--dim);margin:6px 2px}
.kbgrid{display:grid;grid-template-columns:1fr auto;gap:6px 14px;align-items:center;font-size:15px;margin:6px 0}
.kbk{min-width:92px;padding:6px 10px;border-radius:8px;border:1px solid rgba(232,186,110,.45);background:rgba(0,0,0,.35);color:var(--sun);font:700 14px Nunito,sans-serif;cursor:pointer;box-shadow:inset 0 -3px 0 rgba(0,0,0,.35)}
#chips,#speed,#goals,#dock,#minimap,#inspect,#trials,.hudprev{background:var(--tex-hud,var(--tex-grain)) 0 0/300px,radial-gradient(circle at 7px 7px,#f0c983 0 1.6px,#7a5a2c 2.2px,transparent 2.8px),radial-gradient(circle at calc(100% - 7px) 7px,#f0c983 0 1.6px,#7a5a2c 2.2px,transparent 2.8px),radial-gradient(circle at 7px calc(100% - 7px),#f0c983 0 1.6px,#7a5a2c 2.2px,transparent 2.8px),radial-gradient(circle at calc(100% - 7px) calc(100% - 7px),#f0c983 0 1.6px,#7a5a2c 2.2px,transparent 2.8px),linear-gradient(180deg,rgba(255,236,200,.07),rgba(0,0,0,.12)),var(--hud2,var(--glass2));
  border:1px solid rgba(0,0,0,.65);border-radius:12px;box-shadow:inset 0 0 0 1px rgba(232,186,110,.42),inset 0 0 0 3px rgba(0,0,0,.28),inset 0 1px 0 3px rgba(255,236,200,.05),0 6px 18px rgba(0,0,0,.45);-webkit-font-smoothing:antialiased;-webkit-backdrop-filter:blur(var(--pblur,14px)) saturate(1.2);backdrop-filter:blur(var(--pblur,14px)) saturate(1.2)}
.ogrp{margin:8px 0 10px}.ogrp>b{display:block;font-size:15px;margin:0 0 5px}
.oseg{display:flex;flex-wrap:wrap;gap:5px}.oseg button{display:inline-flex;align-items:center;gap:6px;padding:7px 12px;border-radius:9px;border:1px solid rgba(232,186,110,.35);background:rgba(0,0,0,.3);color:var(--txt);font:700 14px Nunito,sans-serif;cursor:pointer}
.oseg button.on{background:linear-gradient(180deg,#f5c242,#c98a1a);color:#2a1608;border-color:#f5c242}.oseg button i{width:14px;height:14px;border-radius:4px;border:1px solid rgba(255,255,255,.4)}
.hudscene{height:86px;border-radius:12px;margin:4px 0 10px;display:grid;place-items:center;background:linear-gradient(180deg,#7cc8ff 0,#c9ecff 48%,#5fae3e 48%,#4a8a30 60%,#7a4e2c 60%,#5a3820);position:relative;overflow:hidden}
.hudscene:before{content:'';position:absolute;left:12%;top:12px;width:70px;height:22px;border-radius:20px;background:#fff;box-shadow:120px 8px 0 -2px #fff,260px -2px 0 2px #fff}
.hudprev{position:relative;display:flex;gap:14px;align-items:center;padding:9px 14px;font-size:14px;color:var(--txt)}.hudprev>b{color:var(--sun);font:700 13px Gluten,Fredoka,sans-serif}.hudprev span b{color:#fff}
.kbk.chg{color:#9be29b}.kbk.wait{background:#5a3a10;color:#fff;animation:pkp 1s infinite}`;
  css.textContent += `
.card.pmenu{width:min(370px,100%)}.pmenu .row2{gap:11px;margin-top:12px}.pmenu .btn{min-height:50px;font-size:18px}.pmenu .btn.sun{min-height:56px;font-size:21px;margin-bottom:4px}.pmenu p{text-align:center}
@media (max-height:480px){.card.pmenu{width:min(560px,100%)}.pmenu .row2{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin-top:8px}.card.pmenu .row2[style*="column"]>.btn{max-width:none!important;min-height:44px;align-self:auto}.pmenu .btn.sun{grid-column:1/-1;min-height:46px}}
/* a stack of buttons never stretches across a wide card, and each plank shows a different piece of wood */
.card .row2[style*="column"]>.btn{width:100%;max-width:340px;align-self:center}
.card .row2[style*="column"]>.btn.ghost:nth-child(3n){background-position:0 0,-140px 60px}.card .row2[style*="column"]>.btn.ghost:nth-child(3n+1){background-position:0 0,90px -110px}.card .row2[style*="column"]>.btn.ghost:nth-child(4n){background-position:0 0,-300px 170px}.card .row2[style*="column"]>.btn.ghost:nth-child(5n){background-position:0 0,210px 20px}`;
  document.head.appendChild(css);
  // the in-game menu: one Options button instead of the long list of settings
  window.menuScreen = function () {
    modal(`<div class="card pmenu"><button class="close" onclick="closeModal()" aria-label="Close">×</button><div class="sub">Paused</div><h2>Menu</h2>
    <div class="mens" style="margin-top:8px">
      <button class="btn sun wide" onclick="closeModal()">Resume</button>
      ${pcd({ p: 'n:access', t: 'Options', act: 'optionsScreen()' })}${pcd({ p: 'p:room', t: 'How to play', act: 'helpScreen()' })}
      ${pcd({ p: 't:6', t: 'Map', act: 'bigMap()' })}${pcd({ p: 'n:photo', t: 'Photo mode', act: 'closeModal();photoMode(true)' })}
      ${S.mode !== 'challenge' ? pcd({ p: 'r:store', t: 'Save game', act: "slotScreen('save')" }) : pcd({ p: 'n:weekly', t: 'Restart challenge', act: 'playChallenge(S.chal.id)' })}${pcd({ p: 'r:granary', t: 'Load game', act: "slotScreen('load')" })}
      <button class="btn ghost wide" onclick="saveGame();titleScreen()">Main menu</button>
    </div><p style="font-size:13px;margin-top:12px;text-align:center">Your colony saves itself every in-game day.</p></div>`, { dismiss: true });
  };
  try { const m = $('menuBtn'); if (m) m.onclick = () => menuScreen(); } catch (e) { }
  // the accessibility settings moved to Options
  const i = X50.orders.findIndex(o => o.id === 'access'); if (i >= 0) X50.orders.splice(i, 1);
})();

// ---------- the Rooms and Build pickers: one row of cards, scrolling left to right ----------
(() => {
  const css = document.createElement('style'); css.textContent = `
#roompick:not(.hidden),#buildpick:not(.hidden){display:flex!important;flex-direction:column;gap:6px;width:min(940px,calc(100vw - 16px));max-height:none!important;overflow:visible!important}
#roompick .prow,#buildpick .prow{align-self:stretch;width:100%;min-width:0;max-width:100%;box-sizing:border-box;display:flex;gap:6px;overflow-x:auto;overflow-y:hidden;padding:2px 2px 6px;scroll-snap-type:x proximity;scrollbar-width:thin;scrollbar-color:#c98a1a rgba(0,0,0,.3)}
#roompick .prow::-webkit-scrollbar,#buildpick .prow::-webkit-scrollbar{height:6px}#roompick .prow::-webkit-scrollbar-thumb,#buildpick .prow::-webkit-scrollbar-thumb{background:#c98a1a;border-radius:3px}
#roompick .prow>*,#buildpick .prow>*{flex:0 0 118px;scroll-snap-align:start}
#roompick .ptabs,#buildpick .ptabs{width:100%;align-self:stretch}#roompick:not(.hidden)>*,#buildpick:not(.hidden)>*{align-self:stretch}`;
  document.head.appendChild(css);
  const wrap = el => { if (!el) return; const cards = [...el.children].filter(c => c.matches('button.pcard, button[data-r], button[data-b], button[data-d]')); if (!cards.length) return;
    let row = el.querySelector(':scope > .prow'); if (!row) { row = document.createElement('div'); row.className = 'prow'; row.addEventListener('wheel', e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && row.scrollWidth > row.clientWidth) { row.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false }); }
    el.insertBefore(row, cards[0]); for (const c of cards) row.appendChild(c);
    const on = row.querySelector('.on'); if (on && !row._seen) { row._seen = 1; on.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } };
  for (const id of ['roompick', 'buildpick']) { const el = $(id); if (!el) continue; new MutationObserver(() => wrap(el)).observe(el, { childList: true }); wrap(el); }
})();
