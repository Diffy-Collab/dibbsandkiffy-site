/* Twenty Towns: the screen, the controls and the sound. The rules live in rules.js, the painting in world.js. */
{
  const G = self.Rules, A = self.Art, $ = id => document.getElementById(id), C = $('c'), g = C.getContext('2d'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const store = { get(k) { try { return JSON.parse(localStorage.getItem('tt_' + k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem('tt_' + k, JSON.stringify(v)); } catch (e) { /* private window */ } } };
  let s = null, w = null, seed = 0, daily = '', acts = [], snaps = [], sel = null, armed = false, title = true, arriving = new Map(), floats = [], season = 's', wipe = null, cam = { x: 0, y: 0, z: 1 }, vw = 0, vh = 0, dpr = 1, busy = false, puffs = [], clock = 0, repOpen = false;
  let muted = !!store.get('mute'), help = !!store.get('help'), skipping = false;

  /* ---------- sound, all made on the spot ---------- */
  let ac = null; const audio = () => { if (muted) return null; try { ac = ac || new (self.AudioContext || self.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume().catch(() => {}); return ac; } catch (e) { return null; } };
  function tone(f, len, vol, type, at, slide) { const a = audio(); if (!a) return; const o = a.createOscillator(), v = a.createGain(), t = a.currentTime + (at || 0); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + len); v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(vol, t + .008); v.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(v).connect(a.destination); o.start(t); o.stop(t + len + .05); }
  function knock(at, vol) { const a = audio(); if (!a) return; const b = a.createBuffer(1, a.sampleRate * .09, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 5); const n = a.createBufferSource(), f = a.createBiquadFilter(), v = a.createGain(); n.buffer = b; f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 2.5; v.gain.value = vol || .5; n.connect(f).connect(v).connect(a.destination); n.start(a.currentTime + (at || 0)); }
  const snd = {
    tap: () => tone(520, .07, .05, 'triangle'), no: () => tone(190, .16, .08, 'triangle', 0, 140),
    build: () => { [0, .13, .26].forEach(t => knock(t, .6)); tone(392, .3, .06, 'triangle', .42); tone(587, .4, .06, 'triangle', .52); },
    turn: () => { tone(330, .12, .05, 'triangle'); tone(440, .16, .05, 'triangle', .07); }, coin: () => { tone(1320, .12, .05, 'sine'); tone(1760, .25, .05, 'sine', .07); },
    bell: () => [[1, 5, .22], [2, 4, .12], [2.4, 3.2, .1], [3, 2.4, .07], [4.2, 1.6, .05], [5.4, 1, .04]].forEach(([k, l, v]) => { tone(220 * k, l, v); tone(220.8 * k, l, v * .6, 'sine', 1.1); }),
    horn: () => { tone(147, .7, .1, 'sawtooth', 0, 150); tone(220, .8, .07, 'sawtooth', .35, 222); }, prize: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .35, .07, 'triangle', i * .09)),
    win: () => [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, .6, .08, 'triangle', i * .13)), lose: () => [392, 349, 294, 262].forEach((f, i) => tone(f, .5, .07, 'triangle', i * .17)),
  };

  /* ---------- playing ---------- */
  const today = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
  const act = a => a[0] === 'f' ? !!G.found(s, 0, a[1]) : a[0] === 'g' ? G.guard(s, 0, a[1]) : a[0] === 'm' ? G.market(s, 0, a[1]) : a[0] === 'w' ? G.shop(s, 0, a[1], a[2]) : a[0] === 'x' ? G.raid(s, a[1]) : a[0] === 't' ? G.trade(s, a[1]) : a[0] === 'k' ? G.trek(s, a[1]) : a[0] === 'r' ? G.ring(s, 0) && (a[1] == null || G.guess(s, a[1])) : (G.endTurn(s), true);
  function rebuild() { s = G.newGame(seed); snaps = [G.clone(s)]; for (const a of acts) { act(a); if (a[0] === 'e' && !s.over && !s.sides[0].rung) snaps.push(G.clone(s)); } s.log = []; }
  const keep = () => store.set('game2', s && !s.over ? { seed, daily, acts } : null);
  function begin(sd, day, list) {
    seed = sd; daily = day || ''; acts = list || []; rebuild(); arriving.clear(); floats = []; puffs = []; sel = null; armed = false; skipping = false; wipe = null; repOpen = false; season = s.sides[0].rung ? 'a' : 's';
    if (w) w.free(); w = A.World(s, mapScale()); w.bake(s, season); title = false; ['title', 'rep', 'how'].forEach(i => $(i).hidden = true); $('hud').hidden = false; size(); home(true); keep(); draw(); hint(); paint();
  }
  const mapScale = () => { const m = Math.min(screen.width, screen.height); return m < 600 ? .62 : (devicePixelRatio > 1.4 ? 1 : .86); };
  function show() {   // demo island behind the title
    title = true; seed = 20 + today() % 7; s = G.newGame(seed); G.playOut(s, 14); s.over = false; if (w) w.free(); w = A.World(s, mapScale()); season = 's'; wipe = null; arriving.clear(); w.bake(s, 's'); $('hud').hidden = true; $('title').hidden = false; $('rep').hidden = true; $('how').hidden = true;
    const sv = store.get('game2'), b = store.get('best'), d = store.get('day' + today()), T = G.newGame(today()); $('cont').hidden = !sv;
    if (sv) { const e = (sv.acts || []).filter(a => a[0] === 'e').length + 1; $('contt').textContent = `${sv.daily ? 'Today’s island' : 'Your island'}, turn ${e}`; }
    $('dayt').textContent = d ? `Your best today: ${n0(d)} gold` : `${T.weather.name}, against ${T.rival.name}`; $('randt').textContent = b ? `Your best ever: ${n0(b)} gold` : 'A new map every time';
    size(); aim();
  }
  function aim() { const z = Math.max(vw / w.W * 1.15, vh / w.H * 1.1); cam.z = z; const p = w.at(s.map.starts[0]); cam.x = vw > 700 ? w.W * .36 : p.x; cam.y = vw > 700 ? w.H * .5 : p.y + vh * .16 / z; clampCam();
  }
  const turnsN = n => `${n} turn${n === 1 ? '' : 's'}`;
  const towns = n => `${n} town${n === 1 ? '' : 's'}`;
  const n0 = n => Math.round(n).toLocaleString('en-US');
  function doAct(a, quiet) {
    if (busy || s.over) return false; const n = s.log.length; if (!act(a)) { snd.no(); return false; } acts.push(a); keep(); events(s.log.slice(n)); s.log = []; if (!quiet) draw(); return true;
  }
  function events(list) {
    for (const e of list) {
      if (e.t === 'found') travel(e.i, e.k);
      if (e.t === 'ruin') { floatAt(e.i, '+' + G.TUNE.ruin, e.k); if (!e.k) say(`Old ruins! You found ${G.TUNE.ruin} gold.`); }
      if (e.t === 'prize') { if (!e.k) { snd.prize(); say(`${e.name}: you win ${G.TUNE.prize} gold!`); } else say(`${s.rival.name} was ${low(e.name)} and wins ${G.TUNE.prize} gold.`); }
      if (e.t === 'fair') say(e.k ? `${s.rival.name} rang first at the Royal Fair. The 25% bonus is gone.` : 'First at the Royal Fair! You earn 25% more until the end.', 5200);
      if (e.t === 'ring' && e.k) { snd.bell(); say(`${s.rival.name} has rung the bell.`); }
      if (e.t === 'warn') { snd.horn(); say('Raiders are coming! You have this turn and the next to build a watchtower near the marked town.', 6500); }
      const unit = e.u === 'coins' ? 'gold' : 'supplies';
      if (e.t === 'held') { if (e.k) { say(`${s.rival.name} had a tower ready. Your raiders came home with nothing.`, 5200); snd.no(); } else { say('Your watchtower drove the raiders off.'); snd.prize(); } }
      if (e.t === 'raided') { if (e.k) { say(`Raid won! You took ${e.l} ${unit}, and that town makes nothing for 3 turns.`, 5600); floatAt(e.i, '+' + e.l, e.u === 'coins' ? 'c' : 'g'); snd.prize(); } else { say(`A town was raided. You lost ${e.l} ${unit} and it needs 3 turns to recover.`, 5200); snd.no(); } }
      if (e.t === 'sent') { snd.horn(); say(`Your raiders are on the way. They arrive at the end of next turn.`); }
      if (e.t === 'traded') { floatAt(s.map.starts[0], '+' + e.l, 'c'); say(`Your caravan is home with ${e.l} gold.`); snd.coin(); }
      if (e.t === 'trekked') { floatAt(e.i, e.l ? '+' + e.l : 'Nothing', 'c'); say(e.l ? `Your explorers came back with ${e.l} gold.` : 'Your explorers found nothing but snow.'); e.l ? snd.prize() : snd.no(); }
      if (e.t === 'guess') say(`You said ${n0(e.n)}. It’s really ${n0(e.real)}. ${e.gold === 40 ? 'Spot on: 40 gold!' : e.gold ? 'Close: 20 gold.' : 'Too far off for a bonus.'}`, 7000);
    }
  }
  const low = t => t.charAt(0).toLowerCase() + t.slice(1);
  function travel(i, k) { const r = w.roads(s).find(o => o.i === i); arriving.set(i, { t0: clock, k, P: r && r.dry ? r.P.slice().reverse() : null, from: r ? r.from : i, len: calm ? 1 : 900 }); w.bake(s, season, new Set(arriving.keys())); }
  function endTurn() {
    if (busy || s.over) return; const rung = !!s.sides[0].rung;
    s.sides[0].towns.forEach(t => { if (!t.hurt) { const y = G.townYield(s, t); floatAt(t.i, '+' + (rung ? y.pay : y.grow), rung ? 'c' : 'g', Math.random() * 260); } });
    sel = null; armed = false; if (!doAct(['e'], true)) return; if (!s.over && !s.sides[0].rung) snaps.push(G.clone(s)); rung ? snd.coin() : snd.turn(); w.bake(s, season, new Set(arriving.keys())); draw();
    if (s.over) { busy = true; setTimeout(() => { busy = false; report(); }, calm ? 100 : 1300); } else if (s.turn === s.fair.turn && s.fair.by < 0) say('The Royal Fair is open. First to ring the bell earns 25% more.', 5200); else if (!$('say').textContent) hint();
  }
  // nothing worth stopping for? run turns until there is
  const idle = () => { const p = s.sides[0], pr = G.price(s, 0); if (s.over || s.raid || armed) return false; if (p.rung) { const free = p.towns.some(t => !t.market), c = Math.min(free ? G.marketCost(s, 0) : 1e9, p.towns.some((t, n) => G.canShop(s, 0, n, 'harbor') || G.canShop(s, 0, n, 'mine')) ? G.shopCost(s, 0) : 1e9); return p.coins < c; } return !pr.ok && G.sites(s, 0).length > 0; };
  function skip() { if (skipping || !idle()) return; skipping = true; draw(); let n = 0; const step = () => { if (!skipping) return; const quiet = $('say').textContent; endTurn(); n++; const news = $('say').textContent !== quiet; if (s.over || !idle() || news || n > 12) { skipping = false; if (!s.over) draw(); } else setTimeout(step, calm ? 60 : 420); }; step(); }
  function ring() {
    if (busy || s.over || s.sides[0].rung) return; if (!armed) { armed = true; sel = null; skipping = false; snd.tap(); draw(); if (!help) fitTowns(); if (!help && vw > 900) $('gs').focus(); return; }
    let a = ['r']; if (!help) { const v = parseInt($('gs').value, 10); if (!(v >= 0)) { snd.no(); say('Add up the yellow numbers on your towns and type the total first.'); $('gs').focus(); return; } a = ['r', Math.min(v, 99999)]; }
    armed = false; if (!doAct(a, true)) return; snd.bell(); w.bake(s, 'a'); const p = w.at(s.map.starts[0]); wipe = { x: p.x, y: p.y, t0: clock }; season = 'a'; if (!$('say').textContent) say('Harvest time! Every town now pays gold.', 5600); draw();
  }
  let sayT = 0; function say(t, ms) { $('say').textContent = t; clearTimeout(sayT); sayT = setTimeout(() => { $('say').textContent = ''; }, ms || 4000); }
  function hint() { if (s.turn === 1 && !store.get('seen')) { store.set('seen', 1); $('how').hidden = false; } if (s.turn === 1) say(`${s.weather.name}. ${s.weather.text}`, 6500); }
  function floatAt(i, text, kind, wait) { const p = w.at(i); floats.push({ x: p.x, y: p.y - 60 * w.K / 88, text, c: kind === 'g' ? '#c9f58f' : kind === 1 ? '#ffb3a1' : '#ffd75e', t0: clock + (wait || 0) }); }

  /* ---------- panels ---------- */
  const bestMarket = () => { const p = s.sides[0]; let b = -1, v = 0; p.towns.forEach((t, n) => { if (!t.market && !t.hurt) { const a = G.marketAdd(baseP(t)); if (a > v) { v = a; b = n; } } }); return { n: b, add: v }; };
  const baseP = t => G.townYield(s, Object.assign({}, t, { market: false })).pay, left = () => s.turns - s.turn + 1;
  function harvest() { const c = G.clone(s), p = c.sides[0]; if (!p.rung) G.ring(c, 0); return G.income(c, 0).pay; }
  function draw() {
    const p = s.sides[0], q = s.sides[1], inc = G.income(s, 0), rung = !!p.rung;
    $('ycoin').innerHTML = n0(p.coins) + (rung ? ` <i>+${n0(inc.pay)}</i>` : ''); $('ysup').innerHTML = `${n0(p.supplies)} <i>+${inc.grow}</i>`; $('supw').style.display = rung ? 'none' : ''; $('ytown').textContent = towns(p.towns.length);
    $('rname').textContent = s.rival.name; $('rname').title = s.rival.text; $('rcoin').textContent = n0(q.coins); $('rtown').textContent = towns(q.towns.length);
    $('turn').textContent = `Turn ${s.turn} of ${s.turns}`; $('wx').textContent = s.weather.name; $('wx').title = s.weather.text;
    let h = ''; for (let i = 1; i <= s.turns; i++) { const pic = i === s.fair.turn && s.fair.by < 0 ? 'fair' : i === p.rung ? 'blue' : i === q.rung ? 'red' : ''; h += `<i class="${i === s.turn ? 'n' : i < s.turn ? (p.rung && i >= p.rung ? 'h' : 'd') : ''}">${pic ? `<img src="img/${pic}.webp" alt="${pic === 'fair' ? 'Royal Fair opens' : 'Bell rung'}">` : ''}</i>`; } $('tl').innerHTML = h;
    $('goals').innerHTML = s.prizes.map(z => `<p class="${z.by < 0 ? '' : 'x'}"><span>${z.name}</span><em>${z.by < 0 ? '+' + G.TUNE.prize : z.by ? 'Rival' : 'You'}</em></p>`).join('') + `<p><span>${s.rival.name}</span></p><p style="border:0;padding-top:0;color:#ecd9b8">${s.rival.text}</p>`;
    const last = acts[acts.length - 1]; $('rsup').textContent = n0(q.supplies); $('rsupw').style.display = q.rung ? 'none' : ''; $('skip').hidden = !idle() || skipping; $('undo').disabled = !last || last[0] === 'e' || last[0] === 'r' || s.over;
    const hv = harvest(), fair = s.turn >= s.fair.turn && s.fair.by < 0, B = $('bell'); B.disabled = rung || s.over;
    B.innerHTML = `<img src="img/bell.webp" alt=""><span><b>${rung ? 'Bell rung' : armed ? 'Tap to ring' : 'Ring the bell'}</b><small>${rung ? `turn ${p.rung}` : fair ? 'The fair is open' : help ? `${n0(hv)} gold a turn` : 'Only once'}</small></span>`;
    $('end').textContent = s.turn === s.turns ? 'Finish' : 'End turn'; panel(hv, fair);
  }
  function box(ic, h, t, btn) { $('act').innerHTML = `<img class="ic" src="img/${ic}.webp" alt=""><div class="tx"><h3>${h}</h3><p>${t}</p></div><div class="row">${btn || ''}</div>`; }
  function panel(hv, fair) {
    const p = s.sides[0], rung = !!p.rung, c = G.price(s, 0);
    const fairT = fair ? 'You’d win the fair bonus, 25% more. ' : s.fair.by < 0 && s.fair.turn > s.turn ? `The fair opens in ${s.fair.turn - s.turn} turns. ` : '', unit = rung ? 'gold' : 'supplies', have = p[G.purse(s, 0)], chip = (id, ic, name, cost, why, go) => `<button class="b chip${go ? ' go' : ''}" id="${id}" ${why || have < cost ? 'disabled' : ''}><img src="img/${ic}.webp" alt=""><span>${name}<small>${cost} ${unit}</small></span></button>`, on = (id, f) => { if ($(id)) $(id).onclick = f; };
    const rebake = () => w.bake(s, season, new Set(arriving.keys()));
    if (armed) {
      if (help) box('bell', 'Ring it now?', `<b class="c">${n0(hv)}</b> gold a turn for ${turnsN(left())} is about <b class="c">${n0(hv * left())}</b>, before markets. ${fairT}No more new towns.`, '<button class="b" id="x">Not yet</button>');
      else box('bell', 'What will you earn a turn?', `Add up the yellow numbers on your towns${fair ? ', then add 25% for the fair' : ''}. Within 5% wins 40 gold, within 15% wins 20. ${turnsN(left())} left, so is it time? ${fair ? '' : fairT}`, '<input id="gs" type="text" inputmode="numeric" maxlength="5" autocomplete="off" aria-label="Your total, gold a turn"><button class="b" id="x">Not yet</button>');
      on('x', () => { armed = false; draw(); }); return;
    }
    if (sel != null && s.townAt[sel] === 0) {
      const n = p.towns.findIndex(t => t.i === sel), t = p.towns[n], y = G.townYield(s, t), mc = G.marketCost(s, 0), add = G.marketAdd(baseP(t)), sc = G.shopCost(s, 0), cnt = id => G.landIn(s, t, id); let b = '';
      if (rung && !t.market) b += chip('mk', 'market', 'Market', mc, '', 1);
      for (const id in G.SHOPS) if (G.canShop(s, 0, n, id)) b += chip('s_' + id, id, G.SHOPS[id].name, sc); if (!t.guard) b += chip('gd', 'tower', 'Watchtower', G.TUNE.guard);
      const what = t.hurt ? `Raided. Back to work in ${t.hurt} turn${t.hurt > 1 ? 's' : ''}. ` : rung ? `Pays <b class="c">${y.pay}</b> a turn. ` : `Makes <b class="g">${y.grow}</b> supplies now, <b class="c">${y.pay}</b> gold after the bell. `;
      const tip = help ? [rung && !t.market ? `Market: +${add} a turn, ${n0(add * left())} by the end.` : '', ...['mill', 'harbor', 'mine'].filter(id => G.canShop(s, 0, n, id)).map(id => `${G.SHOPS[id].name}: +${cnt(id)}.`)].join(' ') : (rung && !t.market ? 'A market adds half of what the town pays. ' : '') + Object.keys(G.SHOPS).filter(id => G.canShop(s, 0, n, id)).map(id => `${G.SHOPS[id].name}: ${id === 'mill' ? '+1 supply for each forest' : `+1 gold for each ${id === 'mine' ? 'hills' : 'water'}${rung ? '' : ', after the bell'}`}.`).join(' ') + (rung ? ` ${turnsN(left())} left.` : '');
      box(t.shop || (t.market ? 'market' : 'town'), n ? (t.shop ? `Your ${G.SHOPS[t.shop].name.toLowerCase()} town` : 'Your town') : 'Your first town', what + (G.safe(s, 0, n) ? 'Guarded. ' : '') + tip, b);
      on('mk', () => { if (doAct(['m', n])) { snd.build(); floatAt(sel, 'Market', 'c'); rebake(); } }); on('gd', () => { if (doAct(['g', n])) { snd.build(); rebake(); if (s.raid && G.safe(s, 0, p.towns.findIndex(o => o.i === s.raid.i))) say('That covers the town in danger.'); draw(); } });
      for (const id in G.SHOPS) on('s_' + id, () => { if (doAct(['w', n, id])) { snd.build(); floatAt(sel, G.SHOPS[id].name, 'c'); rebake(); } }); return;
    }
    if (sel != null && s.townAt[sel] === 1) {
      const q = s.sides[1], t = q.towns.find(o => o.i === sel), n = q.towns.indexOf(t), y = G.townYield(s, t), wr = G.whyNoRaid(s, sel), wt = G.whyNoTrade(s, sel), d = G.tradeDist(s, sel), rate = G.tradeRate(s);
      const safeT = G.safe(s, 1, n), raidT = wr ? wr : safeT ? 'A tower guards it, so a raid would fail.' : `A raid takes two turns of what it makes, if no tower goes up first.`, tradeT = wt ? wt : help ? `A caravan earns ${d * rate} gold in ${G.tradeTurns(d)} turns.` : `A caravan earns ${rate} gold for each of the ${d} spaces from your first town, back in ${G.tradeTurns(d)} turns.`;
      box('red', `${s.rival.name}’s town`, `Makes <b class="${q.rung ? 'c' : 'g'}">${q.rung ? y.pay : y.grow}</b> a turn. ${raidT} ${tradeT}`, chip('rd', 'raid', 'Raid', G.raidCost(s), wr, 1) + chip('td', 'trade', 'Trade', G.TUNE.trade, wt)); $('act').querySelector('h3').title = s.rival.text;
      on('rd', () => { if (doAct(['x', sel])) draw(); }); on('td', () => { if (doAct(['t', sel])) { snd.turn(); say(`Your caravan sets off. It’s back at the end of turn ${s.trade.at}.`); } }); return;
    }
    if (sel != null && !rung && G.canSite(s, 0, sel)) {
      const own = G.siteOwn(s, sel), y = G.yields(s, own, s.turn), ru = own.some(j => s.map.tiles[j].extra === 'ruin' && !s.ruins[j]);
      box('town', 'Found a town here', (help ? `<b class="g">+${y.grow + G.TUNE.townGrow}</b> supplies a turn now, <b class="c">+${y.pay + G.TUNE.townPay}</b> gold after the bell.` : 'Add it up: <b class="g">green</b> is supplies now, <b class="c">yellow</b> is gold after the bell. The town adds 1 of each.') + `${ru ? ` Ruins hold ${G.TUNE.ruin} gold.` : ''}${c.coins && c.ok ? ` Uses ${c.supplies} supplies and ${c.coins} gold.` : ''}`, `<button class="b go" id="fd" ${c.ok ? '' : 'disabled'}>${c.ok ? `Found, ${c.cost}` : `Need ${c.cost}`}</button>`);
      $('fd').onclick = found; return;
    }
    if (sel != null && s.map.tiles[sel].land === 'peak') {
      const why = G.whyNoTrek(s, sel), ev = G.TREK.reduce((a, o) => a + o.odds * o.gold / 100, 0); box('trek', 'Mountain', why || `Explorers take ${G.TUNE.trekTurns} turns. ${G.TREK.map(o => `${o.odds}% ${o.gold ? o.gold + ' gold' : 'nothing'}`).join(', ')}.${help ? ` That averages ${ev} gold.` : ''}`, chip('tk', 'trek', 'Explore', G.TUNE.trek, why, 1)); on('tk', () => { if (doAct(['k', sel])) { snd.turn(); say(`Your explorers head up. They’re back at the end of turn ${s.trek.at}.`); } }); return;
    }
    if (sel != null && !s.townAt[sel]) { const t = s.map.tiles[sel], l = G.LAND[t.land], y = G.yields(s, [sel], s.turn), nm = t.extra === 'vein' ? 'Gold vein' : t.extra === 'fish' ? 'Fishing water' : t.extra === 'ruin' && !s.ruins[sel] ? 'Old ruins' : l.name; box(t.extra === 'vein' ? 'coin' : 'supplies', nm, `Gives <b class="g">${y.grow}</b> supplies now and <b class="c">${y.pay}</b> gold after the bell.${s.owner[sel] < 0 ? (rung ? '' : ' Too far, too close to a town, or can’t be built on.') : s.owner[sel] ? ' Owned by your rival.' : ' Yours.'}`); return; }
    if (rung) {
      const m = bestMarket(), mc = G.marketCost(s, 0), back = m.add * left();
      if (help && m.n >= 0) { const good = back > mc; box('market', good ? 'Buy a market?' : 'Markets no longer pay off', `Best spot: <b class="c">+${m.add}</b> a turn, ${n0(back)} by the end. Costs ${mc}.`, chip('mb', 'market', 'Buy', mc, '', good)); on('mb', () => { const i = p.towns[m.n].i; if (doAct(['m', m.n])) { snd.build(); floatAt(i, 'Market', 'c'); rebake(); } }); return; }
      box('market', m.n < 0 ? 'Every town has a market' : 'Spend it or keep it?', `${m.n < 0 ? '' : `The next market costs <b class="c">${mc}</b> and adds half of what its town pays. `}The next harbor or mine costs <b class="c">${G.shopCost(s, 0)}</b>. ${turnsN(left())} left. Tap a town to build, or a rival town to raid.`); return;
    }
    const open = G.sites(s, 0).length; box('town', open ? (c.ok ? 'Your move' : 'Saving up for a town') : 'No room left to grow', (open ? `The next town costs <b class="g">${c.cost}</b>. You have ${p.supplies} supplies and ${p.coins} gold. ` : 'Ring the bell when you’re ready. ') + 'Tap a ring to found, your towns to build, a rival town to raid or trade, or a mountain to explore.');
  }
  function found() { const i = sel; if (i == null) return; skipping = false; if (doAct(['f', i], true)) { snd.build(); sel = null; draw(); } }
  function undo() { const l = acts[acts.length - 1]; if (!l || l[0] === 'e' || l[0] === 'r' || busy) return; acts.pop(); rebuild(); arriving.clear(); floats = []; sel = null; armed = false; keep(); w.bake(s, season); snd.tap(); draw(); }

  /* ---------- the end ---------- */
  function report() {
    repOpen = true; const you = s.sides[0].coins, foe = s.sides[1].coins, rung = s.sides[0].rung || s.turns, bars = [];
    for (let t = 1; t <= s.turns; t++) { const from = snaps[Math.min(t, snaps.length) - 1]; bars.push({ t, v: t === s.sides[0].rung ? you : G.playOut(G.clone(from), t).sides[0].coins, you: t === s.sides[0].rung }); }
    const top = bars.reduce((a, b) => b.v > a.v ? b : a), pct = you / top.v, stars = you <= foe && pct < .8 ? 0 : pct >= .95 ? 3 : pct >= .8 ? 2 : 1, win = you > foe; void rung;
    if (win) snd.win(); else snd.lose(); const best = store.get('best') || 0; if (you > best) store.set('best', you); if (daily) { const d = store.get('day' + daily) || 0; if (you > d) store.set('day' + daily, you); } keep();
    const star = on => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 3 6.6 7.1.8-5.300 4.800 1.500 7L12 17.600 5.700 21.200l1.500-7L1.900 9.400 9 8.600z" fill="${on ? '#ffc02e' : '#e6d3a8'}" stroke="${on ? '#8a4f0c' : '#b98f58'}" stroke-width="1.500" stroke-linejoin="round"/></svg>`;
    const lo = Math.max(1, bars.findIndex(b => b.v > top.v * .2)), shown = bars.slice(lo - 1, Math.min(bars.length, Math.max(top.t, s.sides[0].rung || 0) + 7));
    const txt = !s.sides[0].rung ? `You never rang the bell. Ringing on turn ${top.t} would have made about ${n0(top.v)} gold.` : top.t === s.sides[0].rung || pct > .995 ? 'You rang at the best moment there was. No other turn would have paid more.' : `Ringing on turn ${top.t} instead of ${s.sides[0].rung} would have made about ${n0(top.v)} gold, ${n0(top.v - you)} more.`;
    $('rep').innerHTML = `<div class="p card"><h2>${win ? 'You win!' : you === foe ? 'A tie!' : `${s.rival.name} wins`}</h2><div class="stars" role="img" aria-label="${stars} of 3 stars">${[1, 2, 3].map(k => star(k <= stars)).join('')}</div><div class="sc"><div><img src="img/blue.webp" alt=""><span><b>${n0(you)}</b><small>You, ${towns(s.sides[0].towns.length)}</small></span></div><div><img src="img/red.webp" alt=""><span><b>${n0(foe)}</b><small>${s.rival.name}, ${towns(s.sides[1].towns.length)}</small></span></div></div>
      <h3 style="font-size:20px">If you’d rung on another turn</h3><div id="bars">${shown.map(b => `<div class="${b.you ? 'you k' : b === top ? 'top k' : b.t % 5 || Math.abs(b.t - top.t) < 2 || Math.abs(b.t - (s.sides[0].rung || -9)) < 2 ? '' : 'k'}" title="Turn ${b.t}: ${n0(b.v)} gold"><i style="height:${Math.max(2, b.v / top.v * 100)}%"></i><span>${b.t}</span></div>`).join('')}</div><p>${txt} <span style="color:var(--soft)">Yellow is you. Green is the best turn. The computer plays out the other turns.</span></p>
      <div class="row"><button class="b go" id="again">Try this island again</button><button class="b" id="next">New island</button><button class="b" id="look">See the map</button></div></div>`;
    $('rep').hidden = false; $('again').onclick = () => begin(seed, daily); $('next').onclick = () => begin(newSeed()); $('look').onclick = () => { $('rep').hidden = true; $('act').innerHTML = '<div class="tx"><h3>The final map</h3></div><button class="b go" id="bk">Back to results</button>'; $('bk').onclick = () => { $('rep').hidden = false; }; };
  }
  const newSeed = () => 1000 + Math.floor(Math.random() * 9e6);

  /* ---------- camera ---------- */
  function size() { dpr = Math.min(devicePixelRatio || 1, 2); vw = innerWidth; vh = innerHeight; C.width = vw * dpr; C.height = vh * dpr; }
  const minZ = () => Math.min(vw / (w.W * .80), vh / (w.H * .84));
  function clampCam() { cam.z = Math.max(minZ() * .92, Math.min(1.5 * 88 / w.K, cam.z)); const hx = vw / 2 / cam.z, hy = vh / 2 / cam.z, mx = w.W * .10, my = w.H * .16; cam.x = hx * 2 > w.W + mx * 2 ? w.W / 2 : Math.max(hx - mx, Math.min(w.W - hx + mx, cam.x)); cam.y = hy * 2 > w.H + my * 2 ? w.H / 2 : Math.max(hy - my, Math.min(w.H - hy + my, cam.y)); }
  function home() { const f = Math.min(vw / (w.W * .80), (vh - 190) / (w.H * .80)), z = Math.max(f, 30 / w.K); cam.z = z; const p = w.at(s.map.starts[0]); if (z > f * 1.12) { cam.x = p.x; cam.y = p.y; } else { cam.x = w.W / 2; cam.y = w.H / 2 + 6 / z; } clampCam(); }
  function fitTowns() {   // show every town of yours in the space between the panels
    const P = s.sides[0].towns.map(t => w.at(t.i)), x0 = Math.min(...P.map(p => p.x)) - w.K, x1 = Math.max(...P.map(p => p.x)) + w.K, y0 = Math.min(...P.map(p => p.y)) - w.K * 1.2, y1 = Math.max(...P.map(p => p.y)) + w.K * .7, a = $('top').getBoundingClientRect().bottom + 6, b = $('bot').getBoundingClientRect().top - 22, l = vw > 640 ? 80 : 58;
    cam.z = Math.min(cam.z, (vw - l - 14) / (x1 - x0), Math.max(120, b - a) / (y1 - y0)); cam.x = (x0 + x1) / 2 - (l - 14) / 2 / cam.z; cam.y = (y0 + y1) / 2 - ((a + b) / 2 - vh / 2) / cam.z;
  }
  const toMap = (x, y) => [(x - vw / 2) / cam.z + cam.x, (y - vh / 2) / cam.z + cam.y];
  const ptr = new Map(); let moved = 0, pinch = 0;
  C.addEventListener('pointerdown', e => { if (title) return; ptr.set(e.pointerId, [e.clientX, e.clientY]); try { C.setPointerCapture(e.pointerId); } catch (x) { /* old browser */ } if (ptr.size === 1) moved = 0; pinch = 0; });
  C.addEventListener('pointermove', e => {
    const p = ptr.get(e.pointerId); if (!p) { hover = !title && e.pointerType === 'mouse' ? near(e.clientX, e.clientY) : -1; return; }
    if (ptr.size === 1) { const dx = e.clientX - p[0], dy = e.clientY - p[1]; moved += Math.hypot(dx, dy); if (moved > 7) { cam.x -= dx / cam.z; cam.y -= dy / cam.z; clampCam(); } ptr.set(e.pointerId, [e.clientX, e.clientY]); }
    else { ptr.set(e.pointerId, [e.clientX, e.clientY]); const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); moved = 99; if (pinch) zoomAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, d / pinch); pinch = d; }
  });
  const up = e => { if (!ptr.has(e.pointerId)) return; ptr.delete(e.pointerId); pinch = 0; if (e.type === 'pointerup' && moved <= 7 && !ptr.size) tap(e.clientX, e.clientY); }; C.addEventListener('pointerup', up); C.addEventListener('pointercancel', up);
  C.addEventListener('wheel', e => { e.preventDefault(); if (!title) zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * .0014)); }, { passive: false });
  function zoomAt(x, y, k) { const a = toMap(x, y); cam.z *= k; clampCam(); const b = toMap(x, y); cam.x += a[0] - b[0]; cam.y += a[1] - b[1]; clampCam(); }
  let hover = -1;
  function near(x, y) {   // a tap near a ring or a town counts as a tap on it
    const [mx, my] = toMap(x, y), i = w.pick(mx, my); if (i >= 0 && (s.townAt[i] != null || (!s.sides[0].rung && G.canSite(s, 0, i)))) return i;
    let b = -1, bd = 26 / cam.z; const c = s.sides[0].rung ? [] : G.sites(s, 0); for (const j of c.concat(Object.keys(s.townAt).map(Number))) { const p = w.at(j), d = Math.hypot(p.x - mx, p.y - my); if (d < bd) { bd = d; b = j; } } return b >= 0 ? b : i;
  }
  function tap(x, y) { if (busy || title) return; skipping = false; const i = near(x, y); armed = false; if (i >= 0 && i === sel && !s.sides[0].rung && G.canSite(s, 0, i) && G.price(s, 0).ok) { found(); return; } sel = i >= 0 && i !== sel ? i : null; snd.tap(); if (!s.over) draw(); }

  /* ---------- drawing a frame ---------- */
  const puff = (() => { const c = document.createElement('canvas'); c.width = c.height = 48; const x = c.getContext('2d'), r = x.createRadialGradient(24, 24, 2, 24, 24, 24); r.addColorStop(0, 'rgba(255,255,255,.85)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, 48, 48); return c; })();
  const shade = (() => { const c = document.createElement('canvas'); c.width = 420; c.height = 260; const x = c.getContext('2d'), r = G.rng(8); for (let i = 0; i < 26; i++) { const a = 90 + r() * 240, b = 80 + r() * 100, q = 35 + r() * 45, k = x.createRadialGradient(a, b, 1, a, b, q); k.addColorStop(0, 'rgba(8,30,50,.16)'); k.addColorStop(1, 'rgba(8,30,50,0)'); x.fillStyle = k; x.fillRect(0, 0, 420, 260); } return c; })();
  const sea = document.createElement('canvas'), sg = sea.getContext('2d', { alpha: false }), scn = document.createElement('canvas'), sc2 = scn.getContext('2d'); let wp = null, wpFor = null, seaKey = '', seaN = 0, scnKey = '', stillN = 0;
  function drawSea(t, K, W, H) {
    const q = .5, S = cam.z * dpr * q, cw = Math.ceil(C.width * q), ch = Math.ceil(C.height * q), g = sg; if (sea.width !== cw || sea.height !== ch) { sea.width = cw; sea.height = ch; } g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#14607a'; g.fillRect(0, 0, cw, ch); g.setTransform(S, 0, 0, S, cw / 2 - cam.x * S, ch / 2 - cam.y * S); g.imageSmoothingQuality = 'low'; const [x0, y0] = toMap(0, 0), [x1, y1] = toMap(vw, vh);
    if (wpFor !== w) { wp = g.createPattern(w.water, 'repeat'); wpFor = w; } const ws = 5 * K / w.water.width;
    g.fillStyle = wp; wp.setTransform(new DOMMatrix([ws, 0, 0, ws, calm ? 0 : t * K * .06, calm ? 0 : t * K * .035])); g.fillRect(x0, y0, x1 - x0, y1 - y0);
    if (!calm) { g.globalAlpha = .45; wp.setTransform(new DOMMatrix([ws * 1.37, 0, 0, ws * 1.37, -t * K * .05, t * K * .045])); g.fillRect(x0, y0, x1 - x0, y1 - y0); g.globalAlpha = 1; }
    const L = Math.round(cw / 2 - cam.x * S), T = Math.round(ch / 2 - cam.y * S), R = Math.round(L + W * S), D = Math.round(T + H * S); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = 'rgba(14,36,72,.643)'; // edges land on whole pixels, so no seam shows in the open sea
    const rect = (x, y, x2, y2) => { if (x2 > x && y2 > y) g.fillRect(x, y, x2 - x, y2 - y); }, cl = (v, m) => Math.max(0, Math.min(m, v)); rect(0, 0, cw, cl(T, ch)); rect(0, cl(D, ch), cw, ch); rect(0, cl(T, ch), cl(L, cw), cl(D, ch)); rect(cl(R, cw), cl(T, ch), cw, cl(D, ch)); g.drawImage(w.depth, L, T, R - L, D - T);
    for (let k = 0; k < 3; k++) { const a = (t * .16 + k / 3) % 1, br = 1 + (1 - a) * .012, fw = (R - L) * br, fh = (D - T) * br; g.globalAlpha = k ? .55 * Math.sin(Math.PI * a) : .85; g.drawImage(w.foam[k], (L + R - fw) / 2, (T + D - fh) / 2, fw, fh); } g.globalAlpha = 1;
  }
  function island(img, K, W, H, S) {   // only the part on screen, and a ready-made copy while the view is still
    const key = [cam.x, cam.y, cam.z, C.width, C.height, w.stamp, season, seed].join(); stillN = key === seaKey ? stillN + 1 : 0; seaKey = key;
    const cut = (c, q) => { const [x0, y0] = toMap(0, 0), [x1, y1] = toMap(vw, vh), a = Math.max(0, Math.floor(x0)), b = Math.max(0, Math.floor(y0)), e = Math.min(W, Math.ceil(x1)), f = Math.min(H, Math.ceil(y1)); c.imageSmoothingQuality = q; if (e > a && f > b) c.drawImage(img, a, b, e - a, f - b, a, b, e - a, f - b); };
    if (stillN < 2) { cut(g, 'low'); return; }
    if (scnKey !== key) { if (scn.width !== C.width || scn.height !== C.height) { scn.width = C.width; scn.height = C.height; } sc2.setTransform(1, 0, 0, 1, 0, 0); sc2.clearRect(0, 0, scn.width, scn.height); sc2.setTransform(S, 0, 0, S, C.width / 2 - cam.x * S, C.height / 2 - cam.y * S); cut(sc2, 'medium'); scnKey = key; }
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(scn, 0, 0); g.restore();
  }
  function paint() {
    const K = w.K, W = w.W, H = w.H, t = clock / 1000, S = cam.z * dpr; if (!sea.width || stillN < 2 || seaN++ % 3 === 0 || wpFor !== w) drawSea(t, K, W, H);
    g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingQuality = 'low'; g.drawImage(sea, 0, 0, C.width, C.height); g.setTransform(S, 0, 0, S, C.width / 2 - cam.x * S, C.height / 2 - cam.y * S);
    for (const m of s.map.tiles) if (m.extra === 'fish') { const p = w.at(m.i); w.sprite(g, 'fish', p.x, p.y + Math.sin(t * 1.7 + m.i) * 3 * K / 88, 1.15); }
    for (let k = 0; k < 3; k++) { const a = t * (.018 + k * .004) * (k % 2 ? -1 : 1) + k * 2.2, R = [.455, .47, .44][k], x = W / 2 + Math.cos(a) * W * R, y = H / 2 + Math.sin(a) * H * R, d = -Math.sin(a) * (k % 2 ? -1 : 1) > 0 ? 'r' : 'l'; w.sprite(g, 'boat_' + d, x, y + Math.sin(t * 1.4 + k) * 2.5 * K / 88, 1.15); }
    if (wipe) { const a = (clock - wipe.t0) / (calm ? 1 : 2600), r = a * a * (3 - 2 * a) * W; g.drawImage(w.canvas.s, 0, 0); if (a >= 1) { wipe = null; g.drawImage(w.canvas.a, 0, 0); } else { g.save(); g.beginPath(); g.ellipse(wipe.x, wipe.y, r, r * A.TILT, 0, 0, 7); g.clip(); g.drawImage(w.canvas.a, 0, 0); g.restore(); g.strokeStyle = 'rgba(255,220,120,.35)'; for (const q of [34, 18, 6]) { g.lineWidth = q * K / 88; g.beginPath(); g.ellipse(wipe.x, wipe.y, r, r * A.TILT, 0, 0, 7); g.stroke(); } } }
    else island(w.canvas[season], K, W, H, S);
    if (!title && !s.over) marks(t, K);
    // carts on the road, then the town pops up
    let done = false; for (const [i, a] of arriving) { const u = (clock - a.t0) / a.len, p = w.at(i), z = a.k ? 'r' : 'b'; if (u >= 1.45) { arriving.delete(i); done = true; } if (u < 1 && a.P) { const f = u * (a.P.length - 1), n = Math.floor(f), A1 = a.P[n], B1 = a.P[Math.min(n + 1, a.P.length - 1)], q = f - n, x = w.X(A1[0] + (B1[0] - A1[0]) * q), y = w.Y(A1[1] + (B1[1] - A1[1]) * q); w.sprite(g, `wagon_${z}_${B1[0] >= A1[0] ? 'r' : 'l'}`, x, y + Math.abs(Math.sin(clock * .02)) * -1.5, 1.1); } else if (u < 1) { const o = w.at(a.from); w.sprite(g, `boat_${p.x > o.x ? 'r' : 'l'}`, o.x + (p.x - o.x) * u, o.y + (p.y - o.y) * u, 1.1); } else { const v = Math.min(1, (u - 1) / .4), e = 1 + Math.sin(v * 9) * (1 - v) * .16, h = v < .25 ? v * 4 : 1; w.sprite(g, `small${i % 3}_${z}`, p.x, p.y, 1.34 * h * e); } }
    if (done) w.bake(s, season, new Set(arriving.keys()));
    if (!title && !s.over) {
      const near2 = (i, k) => { const p = w.at(i); return s.sides[k].towns.map(o => w.at(o.i)).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0]; };
      const march = (i, e, col, spr, f) => { const p = w.at(i); g.strokeStyle = col; g.lineWidth = K * .06; g.setLineDash([K * .16, K * .12]); g.lineDashOffset = -t * K * .3; g.beginPath(); g.moveTo(e.x, e.y); g.lineTo(p.x, p.y); g.stroke(); g.setLineDash([]); g.beginPath(); g.ellipse(p.x, p.y, K * (.98 + Math.sin(t * 5) * .05), K * (.98 + Math.sin(t * 5) * .05) * A.TILT, 0, 0, 7); g.stroke(); w.sprite(g, spr, e.x + (p.x - e.x) * f, e.y + (p.y - e.y) * f + Math.abs(Math.sin(t * 7)) * -2, 1.25); };
      if (s.raid) march(s.raid.i, near2(s.raid.i, 1), '#ff4a2e', 'raiders', s.raid.at > s.turn ? .35 : .65); if (s.my) march(s.my.i, near2(s.my.i, 0), '#6fb4ff', 'raiders_b', s.my.at > s.turn ? .35 : .65);
      if (s.trade) { const a = w.at(s.map.starts[0]), b2 = w.at(s.trade.i), n = s.trade.at - s.trade.t0 + 1, u = (s.turn - s.trade.t0 + .5) / n * 2, out = u < 1, f = out ? u : 2 - u, x = a.x + (b2.x - a.x) * f, y = a.y + (b2.y - a.y) * f, d = (b2.x > a.x) === out ? 'r' : 'l', wet = s.map.tiles[Math.max(0, w.pick(x, y))].land === 'water'; g.strokeStyle = 'rgba(255,214,110,.8)'; g.lineWidth = K * .035; g.setLineDash([K * .1, K * .14]); g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b2.x, b2.y); g.stroke(); g.setLineDash([]); w.sprite(g, wet ? 'boat_' + d : 'wagon_b_' + d, x, y + Math.sin(t * 5) * 1.2, 1.35); }
      if (s.trek) { const p = w.at(s.trek.i); w.sprite(g, 'camp', p.x, p.y + K * .62, 1.25); }
    }
    // smoke
    if (!calm) { if (puffs.length < 70 && Math.random() < .22) { const all = s.sides[0].towns.concat(s.sides[1].towns), o = all[Math.floor(Math.random() * all.length)]; if (!arriving.has(o.i)) { const p = w.at(o.i); puffs.push({ x: p.x + (Math.random() * .7 - .25) * K, y: p.y - K * (.45 + Math.random() * .2), t0: clock, h: o.hurt }); } } }
    puffs = puffs.filter(o => clock - o.t0 < 3400); for (const o of puffs) { const a = (clock - o.t0) / 3400, r = K * (.07 + a * .28) * (o.h ? 1.7 : 1); g.globalAlpha = (1 - a) * (o.h ? .8 : .42) * Math.min(1, a * 8); if (o.h) g.filter = 'none'; g.drawImage(puff, o.x + a * K * .42 - r, o.y - a * K * .75 - r, r * 2, r * 2); } g.globalAlpha = 1;
    for (const p of s.sides) for (const o of p.towns) if (o.hurt) { const q = w.at(o.i); for (let k = 0; k < 3; k++) { const f = .8 + Math.sin(t * 11 + k * 2 + o.i) * .2, x = q.x + (k - 1) * K * .3, y = q.y - K * (.12 + (k % 2) * .18), r = g.createRadialGradient(x, y, 1, x, y, K * .24 * f); r.addColorStop(0, 'rgba(255,240,150,.95)'); r.addColorStop(.35, 'rgba(255,140,30,.75)'); r.addColorStop(1, 'rgba(255,60,10,0)'); g.fillStyle = r; g.fillRect(x - K * .3, y - K * .3, K * .6, K * .6); } }
    // cloud shadows and gulls
    if (!calm) { for (let k = 0; k < 4; k++) { const cw = K * 7, x = ((t * K * .22 * (1 + k * .13) + k * W * .31) % (W + cw * 2)) - cw, y = H * (.05 + k * .22); g.drawImage(shade, x, y, cw, cw * .62); } g.strokeStyle = '#fff'; g.lineWidth = K * .025; g.lineCap = 'round'; for (let k = 0; k < 6; k++) { const a = t * .11 + k * .33 + (k > 2 ? 2.4 : 0), x = W * (.5 + Math.cos(a) * (.33 + (k % 3) * .02)), y = H * (.42 + Math.sin(a * 1.3) * .28) + (k % 3) * K * .2, f = Math.sin(t * 6 + k * 1.7) * .09, z = K * .13; g.beginPath(); g.moveTo(x - z, y - f * K); g.quadraticCurveTo(x - z * .4, y - K * .06 - f * K * .3, x, y); g.quadraticCurveTo(x + z * .4, y - K * .06 - f * K * .3, x + z, y - f * K); g.stroke(); } }
    // numbers that float up
    floats = floats.filter(o => clock - o.t0 < 1500); g.textAlign = 'center'; g.lineJoin = 'round'; for (const o of floats) { const a = (clock - o.t0) / 1500; if (a < 0) continue; const z = 19 / cam.z; g.globalAlpha = Math.min(1, (1 - a) * 2.5); g.font = `400 ${z}px "Bagel Fat One",sans-serif`; g.lineWidth = z * .26; g.strokeStyle = '#12302f'; g.strokeText(o.text, o.x, o.y - a * 34 / cam.z); g.fillStyle = o.c; g.fillText(o.text, o.x, o.y - a * 34 / cam.z); } g.globalAlpha = 1;
  }
  function marks(t, K) {
    const rung = !!s.sides[0].rung, ok = !rung && G.price(s, 0).ok, ring = (i, r, c, wd) => { const p = w.at(i); g.strokeStyle = c; g.lineWidth = wd; g.beginPath(); g.ellipse(p.x, p.y, r, r * A.TILT, 0, 0, 7); g.stroke(); };
    if (!rung) { const list = G.sites(s, 0), z = Math.max(K * .20, 7 / cam.z); for (const i of list) { const p = w.at(i), b = calm ? 1 : 1 + Math.sin(t * 2.6 + i) * .07; g.globalAlpha = ok ? 1 : .5; g.fillStyle = 'rgba(10,40,45,.45)'; g.beginPath(); g.ellipse(p.x, p.y + z * .14, z * 1.12 * b, z * 1.12 * b * A.TILT, 0, 0, 7); g.fill(); ring(i, z * b, '#fff', z * .30); if (ok) { g.fillStyle = '#ffc94d'; g.beginPath(); g.ellipse(p.x, p.y, z * .42, z * .42 * A.TILT, 0, 0, 7); g.fill(); } } g.globalAlpha = 1; }
    if (!help && sel == null && (armed || rung)) label(s.sides[0].towns, t2 => armed || !t2.market ? G.townYield(s, t2).pay * (t2.hurt ? 0 : 1) : null);
    const f = sel != null ? sel : hover; if (f >= 0 && f != null) {
      if (!rung && G.canSite(s, 0, f)) { for (const j of G.siteOwn(s, f)) { w.hex(g, j, .96); g.fillStyle = 'rgba(255,244,190,.30)'; g.fill(); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = K * .025; g.stroke(); const y = G.yields(s, [j], s.turn), p = w.at(j), z = Math.max(13 / cam.z, K * .22); if (cam.z * K > 15) { g.font = `800 ${z}px Figtree,sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round'; [[y.grow, '#c9f58f', -.55], [y.pay, '#ffd75e', .55]].forEach(([v, c, o]) => { if (!v) return; g.lineWidth = z * .3; g.strokeStyle = '#10302f'; g.strokeText(v, p.x + o * z, p.y + z * 1.5); g.fillStyle = c; g.fillText(v, p.x + o * z, p.y + z * 1.5); }); } } if (sel === f) { g.globalAlpha = .72; const p = w.at(f); w.sprite(g, `small${f % 3}_b`, p.x, p.y, 1.34); g.globalAlpha = 1; } }
      else if (sel === f) { const k = s.townAt[f]; if (k != null) { const o = s.sides[k].towns.find(q => q.i === f); for (const j of o.own) { w.hex(g, j, .96); g.fillStyle = 'rgba(255,255,255,.22)'; g.fill(); } } else { w.hex(g, f, .96); g.strokeStyle = '#fff'; g.lineWidth = K * .05; g.stroke(); } }
    }
  }
  function label(list, val) { const z = Math.max(16 / cam.z, w.K * .26); g.font = `800 ${z}px Figtree,sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round'; for (const o of list) { const v = val(o); if (v == null) continue; const p = w.at(o.i), y = p.y - w.K * .30; g.fillStyle = 'rgba(13,58,66,.92)'; const b = g.measureText(v).width / 2 + z * .4; g.beginPath(); g.roundRect ? g.roundRect(p.x - b, y - z * .95, b * 2, z * 1.3, z * .35) : g.rect(p.x - b, y - z * .95, b * 2, z * 1.3); g.fill(); g.fillStyle = '#ffd75e'; g.fillText(v, p.x, y); } }
  let lastT = 0; function loop(n) { requestAnimationFrame(loop); const d = Math.min(60, n - lastT); lastT = n; clock += d; if (w && s && w.canvas) paint(); }

  /* ---------- buttons ---------- */
  const sndIcon = () => { $('snd').innerHTML = `<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z"/>${muted ? '<path d="m17 9 5 6m0-6-5 6"/>' : '<path d="M17 8.500a5 5 0 0 1 0 7M19.500 6a9 9 0 0 1 0 12"/>'}</svg>`; $('snd').setAttribute('aria-label', muted ? 'Turn sound on' : 'Turn sound off'); };
  $('end').onclick = () => { skipping = false; endTurn(); }; $('skip').onclick = skip; const helpBtn = () => { $('helpb').textContent = help ? 'Math help is on' : 'Math help is off'; $('helpb').setAttribute('aria-pressed', help); }; helpBtn(); $('helpb').onclick = () => { help = !help; store.set('help', help); helpBtn(); snd.tap(); if (!title && s && !s.over) { armed = false; draw(); } }; $('bell').onclick = ring; $('undo').onclick = undo; $('menu').onclick = () => { $('quit').hidden = false; $('how').hidden = false; }; $('learn').onclick = () => { snd.tap(); $('quit').hidden = true; $('how').hidden = false; }; $('hok').onclick = () => { $('how').hidden = true; $('quit').hidden = false; }; $('quit').onclick = show; $('goalb').onclick = () => $('goals').classList.toggle('open');
  $('snd').onclick = () => { muted = !muted; store.set('mute', muted); sndIcon(); snd.coin(); }; $('daily').onclick = () => begin(today(), String(today())); $('fresh').onclick = () => begin(newSeed()); $('cont').onclick = () => { const v = store.get('game2'); if (v) begin(v.seed, v.daily, v.acts); };
  addEventListener('keydown', e => { if (title && !$('how').hidden && e.key === 'Escape') { $('how').hidden = true; return; } if (title || !$('rep').hidden) return; if (!$('how').hidden) { if (e.key === 'Escape') $('how').hidden = true; return; } if (e.target.id === 'gs') { if (e.key === 'Enter') ring(); else if (e.key === 'Escape') { armed = false; draw(); } return; } if (e.target.closest && e.target.closest('button') && (e.key === 'Enter' || e.key === ' ')) return; if (e.key === 'Enter') sel != null && G.canSite(s, 0, sel) && !s.sides[0].rung ? found() : endTurn(); else if (e.key === 'Escape') { sel = null; armed = false; if (!s.over) draw(); } else if (e.key === 'z') undo(); else if (e.key.startsWith('Arrow')) { cam.x += (e.key === 'ArrowRight') * 80 / cam.z - (e.key === 'ArrowLeft') * 80 / cam.z; cam.y += (e.key === 'ArrowDown') * 80 / cam.z - (e.key === 'ArrowUp') * 80 / cam.z; clampCam(); } });
  addEventListener('resize', () => { size(); if (w) { title ? aim() : clampCam(); } });
  self.TT = { get s() { return s; }, get w() { return w; }, get cam() { return cam; }, acts: () => acts, begin, G, screen: i => { const p = w.at(i); return [(p.x - cam.x) * cam.z + vw / 2, (p.y - cam.y) * cam.z + vh / 2]; } };
  const boot = data => { sndIcon(); size(); A.load(p => { $('load').querySelector('i').style.width = p * 100 + '%'; }).then(() => { if (data && data.acts) begin(data.seed, data.daily, data.acts); else show(); $('load').style.opacity = 0; setTimeout(() => $('load').remove(), 520); requestAnimationFrame(loop); }).catch(e => { $('load').innerHTML = '<h1>Twenty Towns</h1><p>The artwork didn’t load. Please reload the page.</p>'; console.error(e); }); };
  const hot = self.claude && self.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => title || !s || s.over ? {} : { seed, daily, acts }); if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data);
}
