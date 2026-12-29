// queen.js — the queen's own profile page. She doesn't forage, dig, haul or fight, so instead of skill stars it shows
// what she actually does: how fast she lays and what speeds it up or holds it back, how she's cared for,
// the family she has raised, the traits she passes on, and the milestones of her reign.
'use strict';
function queenLayInfo(a) {
  const qroom = (S.roomCount && S.roomCount.queen) > 0, fat = typeof upgOn === 'function' && upgOn('fat');
  const parts = [['Base pace', '5 eggs a day', 1]];
  const sp = (S.sp && S.sp.m && S.sp.m.lay) || 1; if (sp !== 1) parts.push([S.sp.name ? S.sp.name + ' queen' : 'Her species', pct(sp), sp]);
  if (hasTrait('fertile')) parts.push(['Fertile trait', '+25%', 1.25]);
  parts.push(qroom ? ['Royal chamber', '+30%', 1.3] : ['No royal chamber', 'build one for +30%', 1]);
  if (openR('queen') < 1) parts.push(['No wall beside the royal chamber', pct(openR('queen')), openR('queen')]);
  const pk = perkM('lay'); if (pk !== 1) parts.push(['Perks', pct(pk), pk]);
  const dm = S.cfg.layMul || 1; if (dm !== 1) parts.push(['Difficulty', pct(dm), dm]);
  if (winter()) parts.push(fat ? ['Winter (Winter fat upgrade)', 'half speed', 0.5] : ['Winter', 'she rests', 0]);
  const perDay = 5 * parts.slice(1).reduce((m, p) => m * p[2], 1);
  const cap = 6 + (S.nurseryCap || 0) + Math.floor(workers().length / 4);
  const founding = workers().length === 0 && S.colony.reserve > 0;
  const famine = !founding && workers().length > 6 && S.tot.food < Math.max(3, S.ants.length * 0.15);
  let status, good = false;
  if (a.dead) status = 'She has died.';
  else if (a.y < surf(a.x)) status = 'Above ground: she lays only once she is safe underground.';
  else if (winter() && !fat) status = 'Resting for the winter. She starts laying again in spring.';
  else if (typeof growthBlocked === 'function' && growthBlocked()) status = 'Waiting: the colony is at its size limit. Grow past it to let her lay again.';
  else if (famine) status = 'Laying slowly: food is short, so she holds back the way real queens do.';
  else if (S.brood.length >= cap) status = 'Waiting: the nurseries are full (' + S.brood.length + ' of ' + cap + '). More nursery room or more workers lets her lay.';
  else if (a.hunger <= 35 && !founding) status = 'Too hungry to lay. Workers need to bring her food.';
  else { status = founding ? 'Founding the colony: laying from her own body reserves.' : 'Laying eggs.'; good = true; }
  return { parts, perDay, cap, status, good, qroom };
}
function pct(m) { const p = Math.round((m - 1) * 100); return (p > 0 ? '+' : '') + p + '%'; }
function queenMilestones(a) {
  const M = [], e = S.stats.eggs || 0, Y = Math.floor(a.age / 24);
  M.push(['Founded the colony', 'She dug the first chamber and laid the first egg.']);
  for (const n of [10, 100, 500, 1000, 5000]) if (e >= n) M.push([n.toLocaleString() + ' eggs', n === 10 ? 'Her first little family.' : n === 100 ? 'A real colony now.' : n === 1000 ? 'A thousand daughters.' : 'A dynasty.']);
  if ((S.roomCount && S.roomCount.queen) > 0) M.push(['Moved into a royal chamber', 'Safe, soft and quiet, so she lays 30% faster.']);
  if ((S.roomCount && S.roomCount.court) > 0) M.push(['Holds a royal court', 'The grandest room in the nest.']);
  if (S.stats.winters) M.push([S.stats.winters + ' winter' + (S.stats.winters === 1 ? '' : 's') + ' survived', 'She rested through the cold with her colony around her.']);
  if (S.stats.flights) M.push([S.stats.flights + ' mating flight' + (S.stats.flights === 1 ? '' : 's'), 'Her young queens flew off to start colonies of their own.']);
  if (Y >= 1) M.push(['Year ' + (Y + 1) + ' of her reign', 'Real queens can live for decades.']);
  return M;
}
function queenProfile(a) {
  const L = queenLayInfo(a), daughters = S.ants.filter(o => !o.dead && o.caste !== 'queen'), brood = S.brood.length;
  const near = daughters.filter(o => Math.abs(o.x - a.x) <= 3 && Math.abs(o.y - a.y) <= 2).length;
  const fed = Math.round(clamp(a.hunger, 0, 100)), hp = Math.round(a.hp), mh = Math.round(a.maxHp);
  const byCaste = {}; for (const o of daughters) { const n = o.caste === 'worker' ? 'Workers' : o.caste === 'soldier' ? 'Soldiers' : o.caste === 'alate' ? 'Young queens' : CASTES[o.caste] ? CASTES[o.caste].name + 's' : 'Others'; byCaste[n] = (byCaste[n] || 0) + 1; }
  const oldest = daughters.slice().sort((p, q) => ageDays(q) - ageDays(p))[0], xpT = o => o.xp ? Object.values(o.xp).reduce((n, v) => n + v, 0) : 0, best = daughters.slice().sort((p, q) => xpT(q) - xpT(p))[0];
  const bar = (v, col) => `<div style="height:7px;border-radius:4px;background:rgba(0,0,0,.35);overflow:hidden;margin:3px 0 8px"><div style="height:100%;width:${clamp(v, 0, 100)}%;background:${col}"></div></div>`;
  const row = (l, r, dim) => `<div style="display:flex;justify-content:space-between;gap:12px;padding:4px 0;border-bottom:1px solid rgba(255,255,255,.12)${dim ? ';opacity:.6' : ''}"><span>${l}</span><b>${r}</b></div>`;
  const traits = (S.cfg.traits || []).map(t => TRAITS[t]).filter(Boolean);
  const ms = queenMilestones(a), story = (a.log || []).map(l => `<li><b>Day ${l.d}</b> ${esc(l.t)}</li>`).join('');
  return `<div class="card"><button class="close" onclick="closeModal()" aria-label="Close">×</button><div class="sub">Queen and mother of the colony</div><h2>👑 ${esc(antName(a))}</h2>
    <div class="stat"><div><b>${(S.stats.eggs || 0).toLocaleString()}</b>eggs laid</div><div><b>${daughters.length}</b>daughters alive</div><div><b>${L.perDay ? (L.perDay * DAY / BIO).toFixed(1) : '0'}</b>eggs a day</div><div><b>Year ${Math.floor(a.age / 24) + 1}</b>of her reign</div></div>
    <h3>Laying</h3><p style="font-size:14px;margin:4px 0 6px;color:${L.good ? '#9be38a' : '#ffcf7a'}">${L.status}</p>
    ${L.parts.map(p => row(p[0], p[1], p[2] === 1 && p[0] !== 'Base pace')).join('')}
    <div style="font-size:13px;margin-top:6px">Brood in the nest: <b>${brood}</b> of <b>${L.cap}</b> the nurseries can hold</div>${bar(brood / Math.max(1, L.cap) * 100, '#ffb547')}
    ${S.colony.royals > 0 ? `<p style="font-size:13px">👑 Her next ${S.colony.royals} egg${S.colony.royals === 1 ? ' becomes a young queen' : 's become young queens'}.</p>` : ''}
    <h3>Her care</h3>
    <div style="font-size:13px">Fed</div>${bar(fed, fed > 35 ? '#7ccf6a' : '#e8634a')}
    <div style="font-size:13px">Health ${hp}/${mh}</div>${bar(hp / Math.max(1, mh) * 100, hp > mh * 0.5 ? '#7ccf6a' : '#e8634a')}
    ${row('Attendants beside her now', near)}${row('Home', L.qroom ? 'Royal chamber' : queenHome() ? 'Royal chamber, still being set up' : 'No royal chamber yet')}
    <h3>Her family</h3>
    ${Object.entries(byCaste).sort((p, q) => q[1] - p[1]).map(([n, c]) => row(n, c)).join('')}${row('Brood (eggs, larvae, pupae)', brood)}
    ${oldest ? row('Oldest daughter', `<a href="javascript:void 0" onclick="profileScreen(${oldest.id})" style="color:inherit">${esc(antName(oldest))}</a>, ${ageDays(oldest).toFixed(0)} days`) : ''}
    ${best && xpT(best) > 0 ? row('Most skilled daughter', `<a href="javascript:void 0" onclick="profileScreen(${best.id})" style="color:inherit">${esc(antName(best))}</a>${bestSkill(best) ? ', ' + bestSkill(best) : ''}`) : ''}
    <h3>Passed to every daughter</h3>
    ${traits.length ? traits.map(([n, d]) => row(n, `<span style="font-weight:400;font-size:13px">${d}</span>`)).join('') : '<p style="font-size:13px">No traits yet. You get trait slots as the colony reaches higher tiers.</p>'}
    <h3>Her reign</h3><ul class="story">${ms.map(([t, d]) => `<li><b>${t}</b> ${d}</li>`).join('')}${story}</ul>
    <div class="row2"><input type="text" maxlength="18" value="${esc(antName(a))}" aria-label="Rename the queen" oninput="renameAnt(${a.id},this.value)"><button class="btn ghost" onclick="closeModal();inspect(S.ants.find(o=>o.id===${a.id}))">Back</button></div>
  </div>`;
}
(() => { const ps = window.profileScreen; window.profileScreen = function (id) {
  const a = S.ants.find(o => o.id === id); if (!a || a.caste !== 'queen') return ps.apply(this, arguments);
  modal(queenProfile(a), { dismiss: true }); }; })();
