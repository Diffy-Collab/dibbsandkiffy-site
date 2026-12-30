// treasuresets.js — treasures belong to sets. Two pieces start a set's bonus, half the set makes it stronger, and the whole set gives all
// of it. Bonuses last for the rest of the colony's life. Spare copies can be swapped for a piece you're missing.
'use strict';
const TSETS = [ // id, name, bonus in words (# is the percent), what it changes, 1 for more or -1 for less, the pieces
  ['toybox', 'The toy box', 'Eggs, larvae and pupae grow #% faster', 'brood', 1, ['brick', 'soldier', 'trex', 'robot', 'car', 'duck']],
  ['play', 'Playground', 'Workers move #% faster', 'spd', 1, ['marble', 'dice', 'yoyo', 'crayon', 'ball', 'balloon', 'plane', 'boat']],
  ['pocket', 'Lost pockets', 'Digging is #% faster', 'dig', 1, ['button', 'cap', 'coin', 'penny', 'key', 'watch', 'compass', 'glasses', 'pencil', 'sock']],
  ['wood', 'Under the trees', 'Ants get hungry #% more slowly', 'hunger', -1, ['acorns', 'acorncap', 'pinecone', 'dandelion', 'potato']],
  ['wild', 'Animal signs', 'Hurt ants heal #% faster', 'heal', 1, ['skull', 'bone', 'cicada', 'husk', 'egg', 'nest', 'feather', 'snail']],
  ['past', 'Long ago', 'Soldiers hit #% harder', 'atk', 1, ['shard', 'arrow', 'horseshoe', 'thimble', 'bottle', 'capsule']],
  ['fossil', 'Fossils', 'All research you earn is #% bigger', 'res', 1, ['tooth', 'dino', 'ammonite', 'trilobite', 'fern', 'urchin', 'mammoth', 'amber']],
  ['gems', 'Gems and gold', 'The queen lays eggs #% faster', 'lay', 1, ['ring', 'locket', 'geode', 'quartz', 'nugget', 'opal', 'meteor']],
  ['kitchen', 'The Diffy kitchen', 'Ants get hungry #% more slowly', 'hunger', -1, ['spoon', 'teacup', 'timer', 'penguin', 'whisk', 'margarita', 'salsa']],
  ['stream', 'On the air', 'Workers move #% faster', 'spd', 1, ['controller', 'mic', 'nibbles', 'wheel']],
  ['story', 'Storybook', 'Eggs, larvae and pupae grow #% faster', 'brood', 1, ['chest', 'book', 'lollipop', 'gnome', 'door', 'globe', 'fairy']],
  ['relics', 'Lairs and mazes', 'Every ant takes #% less damage', 'def', -1, ['silkorb', 'chitin', 'crown', 'idol', 'crystal']],
  ['giants', 'The giants', 'Each growth limit is #% higher', 'room', 1, Object.keys(GIANTS).map(k => 'g:' + k)],
];
const TS_PCT = [0, 2, 4, 6], TS_NEED = 3, TS_OF = {}; for (const t of TSETS) for (const id of t[5]) TS_OF[id] = t;
const tsC = id => { if (CUR[id]) return CUR[id]; const c = CURIOS.find(q => q[0] === id); return { id, name: c[1], where: c[2], d: c[3], note: c[6] }; }; // prizes from lairs and mazes join the list later than the rest
const tsHas = id => id[1] === ':' ? !!(((S.x50 && S.x50.giants) || []).find(g => g.k === id.slice(2)) || {}).f : !!(S.curios && S.curios[id]);
const tsSteps = t => [2, Math.max(3, Math.ceil(t[5].length / 2)), t[5].length];
const tsCount = t => t[5].filter(tsHas).length, tsStep = t => { const n = tsCount(t); return tsSteps(t).filter(k => n >= k).length; };
const tsWords = (t, s) => t[2].replace('#', TS_PCT[s]);
// every copy after the first is a spare
const TS_FIXED = new Set(['silkorb', 'chitin', 'crown', 'idol', 'crystal']);
function tsSpares() { const X = x50(), own = CURIOS.filter(c => !TS_FIXED.has(c[0]) && S.curios && S.curios[c[0]]).length, tr = X.tsTrades || 0; return Math.max(0, (S.curioGot || []).length - (own - tr) - tr * TS_NEED); }
function tsTrade(id) { const t = TS_OF[id]; if (!t || tsHas(id) || TS_FIXED.has(id) || id[1] === ':' || tsSpares() < TS_NEED) return; const X = x50(); X.tsTrades = (X.tsTrades || 0) + 1; S.curios[id] = S.day + 1; toast(`Swapped ${TS_NEED} spares for: ${tsC(id).name}.`, 'good'); tsCheck(); recordsScreen('curios'); }
{ let last = null; // the bonuses join the perks, and stack with them
  const pp = window.perkPM; window.perkPM = function () { const r = pp.apply(this, arguments), pm = x50().pm; for (const t of TSETS) { const s = tsStep(t); if (s) pm[t[3]] = Math.max(0.5, (pm[t[3]] || 1) + t[4] * TS_PCT[s] / 100); } return r; };
  window.tsCheck = function () { if (!S || !S.home || S.demo || !S.x50) return; const X = x50(), now = TSETS.map(tsStep), sig = now.join(''); if (last && last.S === S && last.sig === sig) return; const fresh = !X.ts; X.ts ||= {}; perkPM(); last = { S, sig }; let n = 0;
    TSETS.forEach((t, i) => { const had = X.ts[t[0]] || 0; if (now[i] <= had) return; X.ts[t[0]] = now[i]; n++; if (fresh) return; const done = now[i] === 3; toast(`${done ? 'Set complete' : 'Treasure set'}: ${t[1]}${done ? '!' : ` (${tsCount(t)} of ${t[5].length}).`} ${tsWords(t, now[i])}, for good.`, 'good'); if (done) S.fx.push({ x: S.home.x, y: surf(S.home.x) - 3, txt: '★ ' + t[1] + ' ★', col: '#ffe066', t: 3 }); });
    if (fresh && n) toast(`Treasures now belong to sets, and yours already give ${n} lasting ${n === 1 ? 'bonus' : 'bonuses'}. See Records, Curiosities.`, 'good'); };
  X50.ticks.push(() => tsCheck()); }
// the panel on a find says which set it's part of
{ const bi = window.bigInfo; window.bigInfo = function (o) { const r = bi.apply(this, arguments), id = o.kind === 'giant' ? 'g:' + o.q.k : o.id, t = TS_OF[id]; if (t && r.find && tsHas(id)) r.extra = findSet(t, id) + (r.extra || ''); return r; }; }
// ---------- the collection page, one shelf per set ----------
{ const where = id => { if (id[1] === ':') { const g = ((S.x50 && S.x50.giants) || []).find(q => q.k === id.slice(2)); return g && g.hint ? 'Look for the ! marker' : 'Somewhere far below'; } if (typeof xpWhere === 'function' && xpWhere(id)) return xpWhere(id); if (['idol', 'crystal'].includes(id)) return 'At the heart of a maze'; if (TS_FIXED.has(id)) return 'Guarded in a monster lair'; const c = tsC(id); return c.where === 'u' ? (c.d >= 14 ? 'Buried very deep' : c.d >= 6 ? 'Buried deep' : 'Buried in the soil') : 'Somewhere above ground'; };
  const note = id => { if (id[1] !== ':') return tsC(id).note; const g = S.x50.giants.find(q => q.k === id.slice(2)); return (g.st >= 4 ? 'All dug out! ' : g.st ? `Over ${g.st * 25}% dug out. ` : '') + GIANTS[g.k][4]; };
  window.curiosHTML = function () { S.curios ||= {}; const sp = tsSpares(), all = TSETS.reduce((n, t) => n + t[5].length, 0), have = TSETS.reduce((n, t) => n + tsCount(t), 0), done = TSETS.filter(t => tsStep(t) === 3).length;
    const list = TSETS.map((t, i) => [t, i, tsStep(t), tsCount(t)]).sort((a, b) => b[3] / b[0][5].length - a[3] / a[0][5].length || a[1] - b[1]);
    return `${tiles([tile('g:curio', `${have} of ${all}`, 'treasures found'), tile('g:medal', `${done} of ${TSETS.length}`, 'sets finished'), tile('d:shell', `${sp} of ${TS_NEED}`, 'spares for a swap')])}<p class="lead">2 pieces start a set's bonus, half makes it stronger, all gives the most. It lasts for good. ${sp >= TS_NEED ? `Swap ${TS_NEED} spares for any missing piece.` : 'Second copies are spares.'}</p>` + list.map(([t, , s, n]) => { const N = t[5].length, st = tsSteps(t), nx = s < 3 ? st[s] - n : 0;
      return `<section class="tset${s === 3 ? ' full' : ''}"><header><b>${t[1]}</b><span>${n} of ${N}</span></header><div class="tbar"><i style="width:${n / N * 100}%"></i>${st.slice(0, 2).map(k => `<u style="left:${k / N * 100}%"></u>`).join('')}</div><p>${s ? `<b>${tsWords(t, s)}.</b> ` : ''}${s === 3 ? 'Set complete!' : `Find ${nx} more: ${tsWords(t, s + 1).replace(/^./, c => s ? c.toLowerCase() : c)}.`}</p>
      <div class="curgrid${t[0] === 'giants' ? ' tbig' : ''}">${t[5].map(id => { const f = tsHas(id), g = id[1] === ':', q = fsz(id); return `<div class="cur ${f ? 'fnd' : 'q'}" ${f ? 'onclick="this.classList.toggle(\'open\')"' : ''}>${f ? `<em class="csz">${q[0]} × ${q[1]}</em>` : ''}<canvas ${g ? `data-giant="${id.slice(2)}" width="220" height="120"` : `data-cur="${id}" width="112" height="80"`}></canvas><b>${f ? esc(g ? GIANTS[id.slice(2)][0] : tsC(id).name) : '???'}</b><small>${f ? esc(note(id)) : where(id)}</small>${!f && !g && !TS_FIXED.has(id) && sp >= TS_NEED ? `<button class="btn tswap" onclick="tsTrade('${id}')">Swap ${TS_NEED} spares</button>` : ''}</div>`; }).join('')}</div></section>`; }).join(''); };
  const css = document.createElement('style'); css.textContent = '.tset{margin:12px 0;padding:12px;border-radius:14px;border:1px solid var(--line);background:rgba(0,0,0,.16)}.tset.full{border-color:#e8b03c;box-shadow:inset 0 0 0 1px #e8b03c}.tset header{display:flex;justify-content:space-between;align-items:baseline;gap:10px}.tset header b{font-size:17px}.tset p{margin:8px 0 2px;font-size:14px}.tbar{position:relative;height:10px;margin-top:8px;border-radius:6px;background:rgba(0,0,0,.38);overflow:hidden}.tbar i{display:block;height:100%;border-radius:6px;background:linear-gradient(#ffdc86,#e79a24)}.tbar u{position:absolute;top:0;bottom:0;width:2px;margin-left:-1px;background:rgba(255,240,205,.75)}.tbig{grid-template-columns:repeat(auto-fill,minmax(180px,1fr))}.tbig .cur canvas{width:100%;height:auto}.tswap{margin-top:auto;padding:6px 10px;min-height:44px;font-size:13px}'; document.head.appendChild(css); }
