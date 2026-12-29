// yearsong.js — the Year in Review grows with the colony. Four ages, each with its own song and a grander page.
'use strict';
const AGES = [
  { from: 1, song: 'year-1', n: 'First Winters', t: 'Small, brave and still here.' },
  { from: 7, song: 'year-2', n: 'The Colony Rises', t: 'The meadow is starting to notice.' },
  { from: 13, song: 'year-3', n: 'Kingdom Below', t: 'An empire under the grass.' },
  { from: 20, song: 'year-4', n: 'Legend of the Meadow', t: 'Some colonies are remembered forever.' } ];
const YEAR_HAVE = new Set(['year-1', 'year-2', 'year-3', 'year-4']);
const ageOf = y => { let a = 0; AGES.forEach((g, i) => { if (y >= g.from) a = i; }); return a; };
function yearSong(y) { const s = AGES[ageOf(y)].song; Music.year = YEAR_HAVE.has(s) ? s : 'mating-flight'; Music.yearOpen = true; if (Music.track === Music.year) Music.track = null; musicUpdate(true); }
(() => { const yr = window.yearReview, cm = window.closeModal;
  window.yearReview = function () { const all = snap(), y = Math.max(1, Math.floor(S.day / 24)), a = ageOf(y); yr.apply(this, arguments); const card = document.querySelector('#modal .journal'); if (!card) return; card.classList.add('age' + (a + 1)); yearSong(y);
    const rb = card.querySelector('.j-ribbon'); rb.insertAdjacentHTML('afterend', `<div class="j-age"><b>${AGES[a].n}</b><i>${AGES[a].t}</i></div>`);
    const N = v => Math.round(v).toLocaleString('en-US'), story = card.querySelector('.j-story');
    if (a >= 1) story.insertAdjacentHTML('beforebegin', `<div class="j-saga"><b>All ${y} years together</b><span>${N(all.born)} ants raised</span><span>${N(all.stored)} food stored</span><span>${N(all.dug)} mouthfuls dug</span><span>${N(all.kills)} creatures beaten</span></div>`);
    const H = [...(S.memorial || [])].sort((p, q) => (q.kills || 0) - (p.kills || 0)).slice(0, a >= 3 ? 5 : 3); if (a >= 2 && H.length) story.insertAdjacentHTML('beforebegin', `<div class="j-saga heroes"><b>Heroes of the colony</b>${H.map(h => `<span>${esc(h.name)}${h.kills ? ' · ' + h.kills + ' beaten' : ''}</span>`).join('')}</div>`);
    const fx = document.createElement('div'); fx.className = 'j-fx'; fx.setAttribute('aria-hidden', 'true'); const n = [10, 22, 36, 60][a], C = [['#e8a04a', '#c9622e'], ['#e8a04a', '#8fc454', '#f6d978'], ['#f6d978', '#b48adf', '#7ec8e8'], ['#ffe9a0', '#ffd35c', '#fff6d8', '#ffb547']][a];
    for (let i = 0; i < n; i++) { const R1 = Math.random; fx.insertAdjacentHTML('beforeend', `<i style="left:${R1() * 100}%;background:${C[i % C.length]};animation-delay:${-R1() * 9}s;animation-duration:${6 + R1() * 6}s;width:${5 + R1() * 6}px;height:${8 + R1() * 7}px"></i>`); } card.parentNode.insertBefore(fx, card); };
  window.closeModal = function () { Music.yearOpen = false; return cm.apply(this, arguments); };
  const rs = window.restore; window.restore = function () { Music.year = null; Music.yearOpen = false; return rs.apply(this, arguments); };
  const st = document.createElement('style'); st.textContent = `
.j-age{text-align:center;margin:2px 0 4px}.j-age b{display:block;font-size:22px;color:#7a3a10;letter-spacing:.5px}.j-age i{font-size:15px;color:#5a3a1c}
.j-saga{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin:10px 0;padding:10px;border-radius:10px;background:rgba(120,76,30,.12);border:1px dashed rgba(110,70,30,.45)}.j-saga b{flex:1 0 100%;text-align:center;color:#6a3410}.j-saga span{padding:4px 10px;border-radius:99px;background:rgba(90,54,20,.14);color:#3b220f;font-size:13.5px}
.journal{position:relative;z-index:1}.age2.journal{box-shadow:0 0 0 2px #c99a3e,0 0 40px rgba(232,160,74,.35)}.age3.journal{box-shadow:0 0 0 3px #d9b24e,0 0 0 7px #4a2f6a,0 0 60px rgba(180,138,223,.55)}.age4.journal{box-shadow:0 0 0 3px #ffe08a,0 0 0 8px #8a5a14,0 0 0 10px #ffd35c,0 0 110px rgba(255,211,92,.8)}
.age3 .j-age b{font-size:27px}.age4 .j-age b{font-size:32px;background:linear-gradient(100deg,#8a4a08 20%,#e0a020 45%,#8a4a08 70%);background-size:220% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:jshine 4s linear infinite}
@keyframes jshine{from{background-position:200% 0}to{background-position:-20% 0}}
.j-fx{position:absolute;inset:0;overflow:hidden;pointer-events:none}.j-fx i{position:absolute;top:-20px;border-radius:60% 0;opacity:.85;animation:jfall linear infinite}@keyframes jfall{to{transform:translate(40px,105vh) rotate(540deg)}}
@media (prefers-reduced-motion:reduce){.j-fx{display:none}.age4 .j-age b{animation:none}}`; document.head.append(st); })();
