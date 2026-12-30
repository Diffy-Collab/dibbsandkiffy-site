// golink.js — a message about something new takes you to it: a new room opens the Rooms menu with that room picked, a new building
// opens the Build menu, a new tool or screen opens itself. The Log's Go button does the same.
'use strict';
{ const byName = (o, f, n) => Object.keys(o).find(k => f(o[k]) === n);
  const tool1 = t => uiOK(t) && (t !== 'build' || anyBuild());
  window.msgDest = function (m) { m = String(m); let q, k;
    if ((q = /^New room: ([^.]+)\./.exec(m)) && (k = byName(ROOMS, r => r.name, q[1]))) return 'go:room:' + k;
    if ((q = /^New building: ([^.]+)\./.exec(m)) && (k = byName(BUILDS, b => b[0], q[1]))) return 'go:build:' + k;
    if ((q = /^(.+) unlocked$/.exec(m))) { if ((k = byName(ROOMS, r => r.name, q[1]))) return 'go:room:' + k; if ((k = byName(BUILDS, b => b[0], q[1]))) return 'go:build:' + k; }
    if ((q = /^New (tool|screen): ([^.]+)\./.exec(m))) { const u = UI_UNLOCKS.find(u => u[3] === q[2]); if (u && u[0] !== 'brush') return 'go:' + u[1] + ':' + u[0]; }
    if ((q = /^Discovered: (.+)!$/.exec(m))) { const t = TECH.find(t => t.name === q[1]); if (t) { if ((k = Object.keys(BUILDS).find(b => BUILDS[b][1] === t.id))) return 'go:build:' + k; if (ROOMS[t.id]) return 'go:room:' + t.id; if (Object.keys(CASTES).some(c => CASTES[c].tech === t.id)) return 'go:side:jobs'; } }
    if (/^Set how many of the new caste/.test(m)) return 'go:side:jobs';
    return null; };
  const verb = d => { const [, k] = d.split(':'); return k === 'room' ? ' Tap to paint it' : k === 'build' ? ' Tap to build it' : ' Tap to open'; };
  const t0 = window.toast; window.toast = function (msg, kind, fact, at) { return t0.call(this, msg, kind, fact, at || msgDest(msg) || undefined); };
  const ts = window.toastShow; window.toastShow = function (msg, kind, fact, at) { const r = ts.apply(this, arguments); if (typeof at === 'string' && at.startsWith('go:')) { const e = $('toasts').firstElementChild, s = e && e.querySelector('small'); if (s) s.textContent = verb(at); } return r; };
  const show = (box, sel) => { const c = $(box) && $(box).querySelector(sel); if (!c) return; c.scrollIntoView({ block: 'nearest', inline: 'nearest' }); c.classList.remove('gonew'); void c.offsetWidth; c.classList.add('gonew'); setTimeout(() => c.classList.remove('gonew'), 3200); };
  const ga = window.goAlert; window.goAlert = function (e) { const at = e && e.at; if (typeof at !== 'string' || !at.startsWith('go:')) return ga.apply(this, arguments);
    const [, kind, id] = at.split(':'); closeModal(); if (typeof closeDockMore === 'function') closeDockMore();
    if (kind === 'side') { const b = $(SIDE_ID[id]); if (b) b.click(); return; }
    const t = kind === 'tool' ? id : kind; if (!tool1(t)) return;
    if (kind === 'room' && roomOK(id)) roomType = id; if (kind === 'build' && BUILDS[id] && buildOK(id)) { buildTab = 'build'; buildType = id; }
    tool = t; buildTools(); if (kind !== 'tool') show(kind === 'room' ? 'roompick' : 'buildpick', `[data-${kind === 'room' ? 'r' : 'b'}="${id}"]`); };
  const st = document.createElement('style'); st.textContent = '.pcard.gonew{animation:gonew .55s ease-in-out 5 alternate}@keyframes gonew{to{box-shadow:0 0 0 3px #ffd257,0 0 24px 6px rgba(255,210,87,.75)}}@media (prefers-reduced-motion:reduce){.pcard.gonew{animation:none;box-shadow:0 0 0 3px #ffd257}}'; document.head.append(st); }
// the bottom buttons are fitted to the screen last, after everything else that rebuilds them
addEventListener('load', () => setTimeout(() => { const bt = window.buildTools; window.buildTools = function () { const r = bt.apply(this, arguments); try { layoutDock(); } catch (e) { } return r; }; }, 0));
