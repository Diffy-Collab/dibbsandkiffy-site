// sendoff.js — "Send them off": the player decides when the young queens leave. They still join the big spring flight on their own.
'use strict';
const yqAll = () => S.ants.filter(a => a.caste === 'alate' && !a.dead);
// wings only work in warm, dry daylight. Null when they can go, otherwise what they are waiting for
function yqWait() { if (season() > 1) return 'cold'; if (S.rain) return 'rain'; const t = tod(); return t < 0.05 || t > 0.5 ? 'night' : null; }
const yqDays = () => { const d = 24 - S.day % 24; return `${d} day${d === 1 ? '' : 's'}`; };
const YQW = { cold: () => `It's too cold to fly. Spring comes in ${yqDays()}.`, rain: () => 'Wet wings can\'t fly. They\'ll go when the rain stops.', night: () => 'It\'s dark. They\'ll go in the morning.' };
function yqSend() { const L = yqAll(), X = x50(); if (!L.length) return; X.flyQ = 1; const w = yqWait(), one = L.length === 1; for (const a of L) if (!a.flying) { a.path = null; a.next = null; a.act = null; a.think = 0; }
  toast(w ? `${one ? 'She\'s' : 'They\'re'} ready to go. ${YQW[w]().replace('They\'ll', one ? 'She\'ll' : 'They\'ll')}` : `${one ? 'Your young queen is' : `Your ${L.length} young queens are`} heading out to fly!`, 'good', 'nuptial', { x: S.home.x, y: surf(S.home.x) - 5 }); yqShow(); }
function yqStay() { x50().flyQ = 0; for (const a of yqAll()) if (!a.flying) { a.path = null; a.next = null; a.think = 0; } yqShow(); }
function yqShow() { if (S.sel && S.sel.caste === 'alate') inspect(S.sel, true); if (document.querySelector('.yqc')) colonyPanel(); }
const yqBtn = cls => { const n = yqAll().length, q = S.x50 && S.x50.flyQ; return q ? `<button class="btn ghost ${cls}" onclick="event.stopPropagation();yqStay()">Keep ${n === 1 ? 'her' : 'them'} home</button>` : `<button class="btn sun ${cls}" onclick="event.stopPropagation();yqSend()">Send ${n === 1 ? 'her' : `all ${n}`} off</button>`; };
const yqLine = () => { const w = yqWait(), q = S.x50 && S.x50.flyQ, one = yqAll().length === 1; return w ? YQW[w]().replace('They\'ll', q ? one ? 'She\'ll' : 'They\'ll' : one ? 'She could' : 'They could') : q ? (one ? 'On her way out to fly.' : 'On their way out to fly.') : `Clear and warm: ${one ? 'she' : 'they'} can fly now.`; };

{ const ab = window.alateBrain; window.alateBrain = function (a) { if (a.flying) return; if (S.x50 && S.x50.flyQ && !yqWait()) { if (a.y < surf(a.x)) { a.flying = true; a.goal = 'Flying off to start a colony!'; return; }
      if (!(a.yqT > S.t)) { if (goTo(a, (x, y) => y < surf(x), null, 40000)) { a.goal = 'Heading out to fly'; a.yqF = 0; return; } a.yqT = S.t + 4; a.yqF = (a.yqF || 0) + 1; if (a.yqF > 6 && !(S.x50.yqShut > S.t)) /* doors stay shut a little while after rain */ { S.x50.yqShut = S.t + 120; toast('A young queen can\'t find a way outside. Open a door or dig a tunnel up to the surface.', 'bad', undefined, a); } } }
    ab.apply(this, arguments); if (/^Waiting for the spring/.test(a.goal)) a.goal = S.x50 && S.x50.flyQ ? 'Ready to fly, waiting for good weather' : 'Ready to fly. Send her off whenever you like'; }; }
X50.ticks.push(() => { const X = S.x50; if (X && X.flyQ && !yqAll().length) X.flyQ = 0; });
// the big spring flight pays double: that's when everyone is in the air
{ const uf = window.updateFlyers; window.updateFlyers = function () { const f0 = S.stats.flights, r = uf.apply(this, arguments), n = S.stats.flights - f0; if (n > 0 && S.x50 && S.x50.mateDay === S.day && S.mode !== 'challenge' && typeof addResearch === 'function') addResearch(8 * n); return r; }; }

// ---------- where the button shows: under Coming up, on her card, on the royal court and in the Colony screen ----------
{ const xr = window.xpRow; window.xpRow = function () { const n = yqAll().length, r = xr.apply(this, arguments) || ''; if (!n || season() > 1) return r; return `<div class="trow"><div class="tl">${n === 1 ? 'A young queen' : n + ' young queens'}</div><div class="alw">${yqLine()}</div><div class="albs">${yqBtn('yqb')}</div></div>` + r; };
  const st = document.createElement('style'); st.textContent = '.yqb{min-height:44px;width:100%;margin-top:6px;padding:6px 12px;font-size:15px}.yqrow{display:flex;align-items:center;gap:14px;margin:12px 0 0;padding:8px 14px 8px 8px;border-radius:14px;background:linear-gradient(180deg,#3a2314,#24140a);box-shadow:0 0 0 2px #1c0f06,0 0 0 3.5px #a8763a,0 5px 10px rgba(0,0,0,.4)}.yqrow .pcx{width:132px;height:80px;object-fit:cover;border-radius:9px;flex:none}.yqt{flex:1;min-width:0}.yqt b{font:700 19px/1.2 Gluten,Fredoka,sans-serif;color:#ffd968}.yqt em{display:inline-block;margin-left:6px;padding:2px 9px;border-radius:99px;background:linear-gradient(180deg,#ffe08a,#e0a02c);color:#3a1c04;font:800 13px/1.3 Nunito,sans-serif;vertical-align:2px}.yqt p{margin:3px 0 0;font-size:14px;line-height:1.35}.yqbs{display:flex;gap:9px;flex:none}.yqbs .btn{min-height:46px;margin:0;white-space:nowrap}@media (max-width:640px){.yqrow{flex-wrap:wrap;gap:8px 12px;padding:8px}.yqrow .pcx{width:92px;height:62px}.yqbs{flex:1 1 100%}.yqbs .btn{flex:1 1 auto;padding:6px 10px}}.yqn{margin:6px 0 2px;font-size:13.5px;line-height:1.35}'; document.head.append(st);
  const re = window.roomExtra; window.roomExtra = function (o) { return o.room === 'court' && yqAll().length ? `<div class="yqn">${yqLine()}</div>${yqBtn('yqb')}` : re.apply(this, arguments); }; }
const yqCard = () => `<div class="yqn">${yqLine()}</div>${yqBtn('yqb')}<div class="yqn">Each one that flies off brings 8 research, or 16 on the big spring flight day.</div>`;

// ---------- winning the story: say so plainly, and let them keep the colony ----------
function storyOn() { S.over = false; x50().won = 1; S.mode = 'sandbox'; S.chapter = undefined; S.chBase = null; S.chDone = []; S.raidEvery = undefined; if (!(S.nextRaid > S.day + 3)) S.nextRaid = S.day + 4; Music.hold = null; closeModal(); S.paused = false; if (typeof buildTools === 'function') buildTools(); updateHud(true); musicUpdate(true); saveGame();
  toast('The story is done, and the colony is yours. Play on as long as you like!', 'good'); }
{ const eg = window.endGame; window.endGame = function (win, msg, stars) { const story = win && !S.over && S.mode === 'campaign'; if (!story) return eg.apply(this, arguments);
    const r = eg.call(this, win, msg, stars); x50().won = 1; Music.hold = WIN_SONG; musicUpdate(true); finScreen(); return r; }; }
X50.ticks.push(() => { if (S.mode === 'campaign' && S.chapter >= CHAPTERS.length && !S.over && !S.demo) storyOn(); });
