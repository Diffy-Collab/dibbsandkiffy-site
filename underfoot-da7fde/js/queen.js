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
  const by = {}; for (const o of daughters) by[o.caste] = (by[o.caste] || 0) + 1;
  const NM = k => k === 'worker' ? 'Workers' : k === 'soldier' ? 'Soldiers' : k === 'alate' ? 'Young queens' : CASTES[k] ? CASTES[k].name + 's' : 'Others';
  const oldest = daughters.slice().sort((p, q) => ageDays(q) - ageDays(p))[0], xpT = o => o.xp ? Object.values(o.xp).reduce((n, v) => n + v, 0) : 0, best = daughters.slice().sort((p, q) => xpT(q) - xpT(p))[0];
  const traits = (S.cfg.traits || []).filter(t => TRAITS[t]), ms = queenMilestones(a), story = (a.log || []).map(l => `<li class="n"><b>Day ${l.d}</b> ${esc(l.t)}</li>`).join('');
  return `<div class="card cw">${cx()}${hero('p:lay', 'Queen and mother of the colony', esc(antName(a)))}
    ${tiles([tile('g:egg', (S.stats.eggs || 0).toLocaleString(), 'eggs laid'), tile('h:Workers', daughters.length, 'daughters alive'), tile('p:brood', L.perDay ? (L.perDay * DAY / BIO).toFixed(1) : '0', 'eggs a day'), tile('g:crown', 'Year ' + (Math.floor(a.age / 24) + 1), 'of her reign')])}
    <div class="pcs two" style="margin-top:12px"><div class="pc"><span class="pt2" style="align-items:stretch;gap:9px"><b style="text-align:center">Her care</b><span>Fed ${fed}%${mbar(fed, fed > 35 ? '#7ccf6a' : '#e8634a')}</span><span>Health ${hp} of ${mh}${mbar(hp / Math.max(1, mh) * 100, hp > mh * 0.5 ? '#7ccf6a' : '#e8634a')}</span><span>${near} ${near === 1 ? 'attendant' : 'attendants'} beside her · ${L.qroom ? 'In her royal chamber' : queenHome() ? 'Royal chamber still being set up' : 'No royal chamber yet'}</span></span></div>
      <div class="pc"><span class="pt2" style="align-items:stretch;gap:9px"><b style="text-align:center">Laying</b><span style="color:${L.good ? '#b9ec9a' : '#ffcf7a'};font-weight:700">${L.status}</span><span>Brood ${brood} of ${L.cap} the nurseries can hold${mbar(brood / Math.max(1, L.cap) * 100)}</span><span class="seg">${L.parts.map(p => `<i class="kc" style="font-style:normal;${p[2] === 1 && p[0] !== 'Base pace' ? 'opacity:.55' : ''}">${p[0]} ${p[1]}</i>`).join('')}</span><button class="btn sun" style="align-self:center" onclick="closeModal();broodPanel()">See the brood</button></span></div></div>
    ${S.colony.royals > 0 ? `<p class="lead" style="margin-top:8px">Her next ${S.colony.royals} egg${S.colony.royals === 1 ? ' becomes a young queen' : 's become young queens'}.</p>` : ''}
    <h3>Her family</h3><div class="pcs sm">${Object.entries(by).sort((p, q) => q[1] - p[1]).map(([k, c]) => pcd({ p: CASTE_PIC[k] || 'n:forage', t: NM(k), badge: c })).join('')}${pcd({ p: 'r:nursery', t: 'Brood', badge: brood })}</div>
    <div class="rws" style="grid-template-columns:repeat(auto-fill,minmax(230px,1fr));margin-top:10px">${oldest ? `<button class="rw go" onclick="profileScreen(${oldest.id})">${pic('n:old')}<div><small>Oldest daughter</small><b>${esc(antName(oldest))}</b><small>${ageDays(oldest).toFixed(0)} days</small></div></button>` : ''}${best && xpT(best) > 0 ? `<button class="rw go" onclick="profileScreen(${best.id})">${pic(antPic(best))}<div><small>Most skilled</small><b>${esc(antName(best))}</b><small>${bestSkill(best) || ''}</small></div></button>` : ''}</div>
    <h3>Passed to every daughter</h3>${traits.length ? `<div class="pcs">${traits.map(t => pcd({ p: TRAIT_PIC[t], t: TRAITS[t][0], d: TRAITS[t][1] })).join('')}</div>` : '<p class="lead">No traits yet. Higher tiers open slots.</p>'}
    <h3>Her reign</h3><ul class="chk now">${ms.map(([t, d]) => `<li class="n" title="${d}"><b>${t}</b></li>`).join('')}${story}</ul>
    <div class="row2"><input type="text" maxlength="18" value="${esc(antName(a))}" aria-label="Rename the queen" oninput="renameAnt(${a.id},this.value)"><button class="btn ghost" onclick="closeModal();inspect(S.ants.find(o=>o.id===${a.id}))">Back</button></div>
  </div>`;
}
(() => { const ps = window.profileScreen; window.profileScreen = function (id) {
  const a = S.ants.find(o => o.id === id); if (!a || a.caste !== 'queen') return ps.apply(this, arguments);
  modal(queenProfile(a), { dismiss: true }); }; })();
