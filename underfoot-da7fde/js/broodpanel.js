// broodpanel.js — "why aren't I getting more ants?" Tap Brood in the top bar (or Brood on the queen's page) to see
// eggs, larvae and pupae moving toward adulthood, what's holding each step up, and a button that fixes it.
// When growth has stalled for a while the Brood number shows a "!" so players know where to look.
'use strict';
function broodReport() {
  const B = S.brood.filter(b => !b.dead), eggs = B.filter(b => b.stage === 'egg'), lar = B.filter(b => b.stage === 'larva'), pup = B.filter(b => b.stage === 'pupa');
  const q = queen(), nW = workers().length, t = S.tot || {}, food = (t.s || 0) + (t.p || 0) + (t.e || 0) + (t.f || 0), protein = (t.p || 0) + (t.e || 0) + (t.f || 0);
  const nurses = S.ants.filter(a => !a.dead && a.caste === 'worker' && a.job === 'nurse').length, needN = Math.ceil(1 + lar.length / 6);
  const hungry = lar.filter(b => b.hunger < 40), starving = lar.filter(b => b.hunger <= 5), waitingFed = lar.filter(b => b.t > 1 && b.fed < 2);
  const wint = winter(), warm = (S.thatch && S.thatch.length) || (typeof upgOn === 'function' && upgOn('fat')), frozen = wint && !warm;
  const L = typeof queenLayInfo === 'function' && q ? queenLayInfo(q) : null, gi = typeof growthInfo === 'function' ? growthInfo() : { cap: Infinity };
  const out = []; // [severity 2 bad / 1 warn, text, fix label, fix code]
  if (frozen) out.push([2, 'It\'s winter: brood stops growing until spring.', hasTechOrBuild('thatch') ? 'Build a thatch dome' : null, "closeModal();buildType='thatch';setTool('build')", 'A thatch dome over the entrance (or the Winter fat upgrade) keeps them growing slowly.']);
  else if (wint) out.push([1, 'Winter: brood grows slowly until spring.', null, null]);
  if (starving.length) out.push([2, `${starving.length} larva${starving.length === 1 ? ' is' : 'e are'} starving and could die.`, food < 3 ? 'Send ants to forage' : 'Assign nurses', food < 3 ? "closeModal();jobsScreen()" : "closeModal();jobsScreen()"]);
  if (hungry.length && food < Math.max(3, lar.length * 0.5)) out.push([2, `${hungry.length} larva${hungry.length === 1 ? ' is' : 'e are'} hungry and the larders are nearly empty. Larvae need food, meat or seeds most of all, before they can turn into pupae.`, 'Send more foragers', "closeModal();jobsScreen()"]);
  else if (lar.length && protein < 2 && !frozen) out.push([1, 'Larvae grow on meat, seeds or fungus, and you have almost none. Sugar alone keeps them alive but slow.', 'Forage for meat', "closeModal();jobsScreen()"]);
  if (lar.length && nurses < needN && nW >= 3) out.push([hungry.length ? 2 : 1, `Only ${nurses} nurse${nurses === 1 ? '' : 's'} for ${lar.length} larvae. About ${needN} would keep them all fed.`, 'Assign nurses', "closeModal();jobsScreen()"]);
  if (waitingFed.length) out.push([1, `${waitingFed.length} larva${waitingFed.length === 1 ? ' is' : 'e are'} big enough but still waiting for a second feeding.`, null, null]);
  if (L && !L.good && !frozen) out.push([1, 'Queen: ' + L.status, /nurseries are full/.test(L.status) ? 'Paint more nursery' : /size limit/.test(L.status) ? 'See what the colony needs' : null, /nurseries are full/.test(L.status) ? "closeModal();roomType='nursery';setTool('room')" : /size limit/.test(L.status) ? "closeModal()" : null]);
  if (gi.cap !== Infinity && gi.n >= gi.cap) out.push([2, `The colony is at its size limit (${gi.n} of ${gi.cap}). ${gi.need ? 'To grow past it: ' + gi.need + '.' : ''}`, null, null]);
  if (S.colony.health < 40) out.push([1, 'Colony health is low, so brood grows 30% slower. Keep trash in the midden and the dead out of the tunnels.', null, null]);
  const loose = B.filter(b => !b.carried && !(S.rooms.get(K(b.x, b.y)) && /nursery|eggs|pupae/.test(S.rooms.get(K(b.x, b.y))))).length;
  if (loose >= 3) out.push([1, `${loose} brood are lying outside the nursery rooms, where they grow slower.`, 'Paint more nursery', "closeModal();roomType='nursery';setTool('room')"]);
  // when the next ant comes out
  const rate = frozen ? 0 : (wint ? 0.3 : 1) * (S.colony.health < 40 ? 0.7 : 1) * (typeof perkM === 'function' ? perkM('brood') : 1);
  const next = pup.length && rate ? Math.min(...pup.map(b => (0.6 - b.t) / rate)) : null;
  return { eggs: eggs.length, lar: lar.length, pup: pup.length, out, next, hungry: hungry.length, nurses, needN, stalled: frozen || starving.length > 0 || out.some(o => o[0] === 2) };
}
function hasTechOrBuild(k) { return typeof buildOK === 'function' && buildOK(k); }
function broodPanel() {
  const r = broodReport(), when = d => d == null ? '—' : d < 0.05 ? 'any moment' : d < 1 ? `in about ${Math.max(1, Math.round(d * 24))} hour${Math.round(d * 24) === 1 ? '' : 's'}` : `in about ${(Math.round(d * 2) / 2)} day${d >= 1.5 ? 's' : ''}`;
  const step = (n, label, sub, col) => `<div style="flex:1;text-align:center;background:rgba(0,0,0,.25);border:1px solid rgba(232,186,110,.25);border-radius:10px;padding:8px 4px"><div style="font:800 24px Fredoka,sans-serif;color:${col}">${n}</div><div style="font-weight:700">${label}</div><div style="font-size:12px;opacity:.8">${sub}</div></div>`;
  const arrow = '<div style="align-self:center;font-size:18px;opacity:.6">→</div>';
  const rows = r.out.length ? r.out.sort((a, b) => b[0] - a[0]).map(([sev, txt, lab, code, more]) => `<div style="display:flex;gap:10px;align-items:center;padding:8px 10px;margin:6px 0;border-radius:10px;background:${sev === 2 ? 'rgba(150,30,20,.35)' : 'rgba(120,90,20,.28)'};border:1px solid ${sev === 2 ? '#e5533d' : 'rgba(232,186,110,.4)'}"><span style="font-size:18px">${sev === 2 ? '⚠️' : '💡'}</span><span style="flex:1;font-size:14px">${esc(txt)}${more ? `<br><small style="opacity:.85">${esc(more)}</small>` : ''}</span>${lab ? `<button class="btn" style="min-height:34px;font-size:13px;white-space:nowrap" onclick="${code}">${esc(lab)}</button>` : ''}</div>`).join('')
    : '<p style="color:#9be38a;font-size:14px">✓ Nothing is holding your brood back. New ants are on the way.</p>';
  modal(`<div class="card"><button class="close" onclick="closeModal()" aria-label="Close">×</button><div class="sub">Where new ants come from</div><h2>Brood</h2>
    <p style="font-size:13px;margin:2px 0 8px">The queen lays eggs. Eggs hatch into larvae, nurses feed each larva twice, and then it spins a cocoon (a pupa) and comes out as a new ant.</p>
    <div style="display:flex;gap:6px">${step(r.eggs, 'Eggs', 'hatch on their own', '#f6e6c8')}${arrow}${step(r.lar, 'Larvae', r.hungry ? r.hungry + ' hungry' : 'need feeding', r.hungry ? '#ff8a6a' : '#f6e6c8')}${arrow}${step(r.pup, 'Pupae', 'next ant ' + when(r.next), '#f6e6c8')}</div>
    <div style="font-size:13px;margin:8px 0 2px">Nurses: <b>${r.nurses}</b> (about ${r.needN} needed)</div>
    <h3 style="margin-top:10px">${r.out.some(o => o[0] === 2) ? 'What\'s holding things up' : 'Tips'}</h3>${rows}
    <div class="row2"><button class="btn ghost" onclick="closeModal();profileScreen(queen().id)">The queen</button><button class="btn ghost" onclick="closeModal();jobsScreen()">Jobs</button></div></div>`, { dismiss: true });
}
// tap Brood in the top bar to open it
document.addEventListener('click', e => { const st = e.target.closest && e.target.closest('#chips .stat[data-k="Brood"]'); if (st && S && !S.demo) { e.stopPropagation(); broodPanel(); } }, true);
// a "!" on the Brood number when growth has stalled for a while
(() => { const css = document.createElement('style'); css.textContent = '#chips .stat[data-k="Brood"]{cursor:pointer}#chips .stat[data-k="Brood"].bstall::after{content:"!";position:absolute;top:-4px;right:-4px;width:16px;height:16px;border-radius:50%;background:#e5533d;color:#fff;font:800 11px/16px Nunito,sans-serif;text-align:center;box-shadow:0 0 8px rgba(229,83,61,.8)}#chips .stat[data-k="Brood"]{position:relative}'; document.head.appendChild(css); })();
X50.ticks.push(() => { if (S.demo) return; const X = x50(); if (S.t - (X.brT || 0) < 5 && S.t >= (X.brT || 0)) return; X.brT = S.t; const r = broodReport();
  X.bStall = r.stalled ? (X.bStall || S.t) : 0; const on = X.bStall && S.t - X.bStall > DAY * 0.3;
  const st = document.querySelector('#chips .stat[data-k="Brood"]'); if (st) st.classList.toggle('bstall', !!on);
  if (on && !X.bTold) { X.bTold = 1; toast('Your brood has stopped growing. Tap Brood in the top bar to see why.', 'bad'); } if (!r.stalled) X.bTold = 0; });
// and from the queen's page
(() => { const qp = window.queenProfile; if (!qp) return; window.queenProfile = function (a) { return qp.apply(this, arguments).replace('<h3>Laying</h3>', '<button class="btn" style="width:100%;margin:6px 0 2px" onclick="closeModal();broodPanel()">Brood: eggs, larvae and pupae</button><h3>Laying</h3>'); }; })();
