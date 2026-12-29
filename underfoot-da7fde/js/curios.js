// Curiosities: lost things, fossils and a few easter eggs hidden in the soil and lying around above ground.
// Buried ones show once their soil is explored and are found when a tunnel reaches them; surface ones when an ant walks by.
// Each kind found fills a page of the collection in Records and gives research.
'use strict';
// id, name, where, min depth (soil) , weight, research, note
const CURIOS = [
  ['cap', 'Bottle cap', 'u', 1, 12, 2, 'A rusty bottle cap. People drop things everywhere, and the soil keeps them.'],
  ['button', 'Lost button', 'u', 1, 9, 2, 'A four-hole button from someone\'s coat.'],
  ['coin', 'Old coin', 'u', 3, 10, 3, 'A worn copper coin, dropped long ago.'],
  ['marble', 'Glass marble', 'u', 2, 8, 3, 'A swirly glass marble, lost from a game.'],
  ['key', 'Rusty key', 'u', 3, 6, 4, 'Nobody remembers what it opened.'],
  ['spoon', 'Doll\'s spoon', 'u', 3, 5, 3, 'A tiny spoon. The perfect size for an ant feast.'],
  ['acorns', 'Acorn stash', 'u', 2, 8, 3, 'A squirrel buried these and forgot them. Many oak trees grow from acorns that squirrels forgot!'],
  ['brick', 'Toy brick', 'u', 2, 5, 3, 'A plastic building brick: a boulder to an ant.'],
  ['soldier', 'Tin soldier', 'u', 2, 4, 4, 'A little tin soldier. Your soldiers are braver.'],
  ['skull', 'Mouse skull', 'u', 4, 4, 4, 'Soil creatures cleaned these bones over many years.'],
  ['cicada', 'Sleeping cicada', 'u', 3, 4, 6, 'A cicada nymph. Some cicadas live underground for 13 or 17 years before they climb out to sing.'],
  ['shard', 'Pottery shard', 'u', 6, 6, 4, 'A painted piece of a very old pot.'],
  ['arrow', 'Stone arrowhead', 'u', 8, 5, 6, 'Chipped from flint by people thousands of years ago.'],
  ['ring', 'Gold ring', 'u', 5, 2, 10, 'A gold ring! Someone must have searched for this.'],
  ['capsule', 'Time capsule', 'u', 6, 1.5, 10, 'A sealed tin. The label says: "Open in 50 years."'],
  ['chest', 'Tiny treasure chest', 'u', 10, 1, 15, 'A chest the size of a seed, full of glittering beads. Storybook treasure!'],
  ['geode', 'Geode', 'u', 14, 3, 8, 'A plain round rock, split open to show sparkling crystals inside.'],
  ['tooth', 'Fossil shark tooth', 'u', 18, 3, 8, 'A fossil shark tooth. Long ago, this land was under the sea.'],
  ['amber', 'Ant in amber', 'u', 20, 1.5, 15, 'Tree resin hardened around an ant. Real amber holds ants about 100 million years old, so ants lived alongside dinosaurs!'],
  ['dino', 'Dinosaur bone', 'u', 25, 2, 12, 'A huge fossil bone. Ants were already around when this dinosaur was alive.'],
  ['meteor', 'Meteorite', 'u', 30, 0.7, 20, 'A rock that fell from space. Iron meteorites like this one stick to magnets.'],
  ['dice', 'Lost die', 'u', 2, 6, 2, 'A six-sided die from a board game. Rolled a six, then rolled away.'],
  ['thimble', 'Thimble', 'u', 2, 5, 3, 'A sewing thimble. It would make a fine ant bucket.'],
  ['potato', 'Forgotten potato', 'u', 2, 6, 2, 'A sprouting potato. Potatoes are swollen underground stems, packed with food for the plant.'],
  ['bone', 'Buried dog bone', 'u', 2, 5, 3, 'A dog buried this and forgot all about it.'],
  ['horseshoe', 'Rusty horseshoe', 'u', 3, 4, 4, 'An old iron horseshoe. Some people hang them up for luck.'],
  ['locket', 'Heart locket', 'u', 4, 2.5, 6, 'A tiny locket. Inside is a faded photo of a dog.'],
  ['watch', 'Pocket watch', 'u', 5, 2.5, 6, 'A pocket watch, stopped at ten past two. Ants keep time by the sun instead.'],
  ['bottle', 'Message in a bottle', 'u', 6, 2, 7, 'A little glass bottle with a rolled note: "Hello from 1987! Whoever finds this, have a great day."'],
  ['quartz', 'Quartz cluster', 'u', 12, 3, 6, 'Clear quartz crystals. Quartz is one of the most common minerals in the ground.'],
  ['ammonite', 'Ammonite fossil', 'u', 16, 2.5, 8, 'A coiled ammonite shell. Ammonites were sea animals related to squid, and died out with the dinosaurs.'],
  ['trilobite', 'Trilobite fossil', 'u', 22, 2, 10, 'A trilobite! These sea creatures crawled the ocean floor for almost 300 million years, long before ants.'],
  ['controller', 'Tiny game controller', 'u', 3, 1.2, 12, 'A thumb-sized game controller. Somebody\'s gaming stream went on a little too long.'],
  ['timer', 'Kitchen timer', 'u', 4, 1.2, 12, 'A tomato-shaped kitchen timer, still ticking. The sous vide must be nearly done.'],
  ['penguin', 'Chef penguin figurine', 'u', 4, 1.2, 12, 'A tiny penguin in a chef hat and a green apron. It looks oddly familiar...'],
  ['nibbles', 'Nibbles the hamster', 'u', 3, 1.2, 12, 'A little toy hamster. Time for a hamster break!'],
  ['book', 'Tiny storybook', 'u', 5, 1.2, 10, 'A thumb-sized picture book about two penguins called Dibbs and Kiffy.'],
  ['boat', 'Paper boat', 'o', 0, 5, 3, 'A folded paper boat, a little soggy. It sailed a long way from some puddle.'],
  ['pencil', 'Pencil stub', 'o', 0, 6, 2, 'A chewed pencil stub. Graphite is a soft form of carbon, the same element as diamond.'],
  ['acorncap', 'Acorn cap hat', 'o', 0, 7, 2, 'An acorn cap: the perfect hat for a fancy ant.'],
  ['glasses', 'Lost glasses', 'o', 0, 3, 4, 'A pair of glasses. Ants see the world as a mosaic through hundreds of tiny lenses in each eye.'],
  ['balloon', 'Popped balloon', 'o', 0, 3, 3, 'A burst party balloon. Balloons that drift away can hurt wildlife, so this one is better found.'],
  ['nest', 'Fallen bird\'s nest', 'o', 0, 2.5, 5, 'An old nest woven from grass and twigs. Birds build a new one most years.'],
  ['margarita', 'Tiny margarita', 'o', 0, 1.2, 12, 'A thimble-sized margarita with a slice of lime. Cheers, chat!'],
  ['pinecone', 'Pinecone', 'o', 0, 10, 2, 'Pinecones open in dry weather to let their seeds fly, and close up when it is damp.'],
  ['feather', 'Feather', 'o', 0, 9, 2, 'A bird lost a feather. Better that than finding one of your foragers.'],
  ['snail', 'Empty snail shell', 'o', 0, 8, 2, 'Some kinds of ants nest inside empty snail shells.'],
  ['penny', 'Shiny penny', 'o', 0, 6, 3, 'Heads up: lucky!'],
  ['sock', 'Lost sock', 'o', 0, 5, 3, 'So this is where the other sock went.'],
  ['car', 'Toy car', 'o', 0, 4, 4, 'A tiny red racing car. Faster than any beetle cart.'],
  ['ball', 'Lost ball', 'o', 0, 4, 3, 'A bouncy ball, far too big to roll home.'],
  ['teacup', 'Doll\'s teacup', 'o', 0, 3, 4, 'A tiny teacup. Your repletes could fill it with honeydew.'],
  ['egg', 'Robin\'s eggshell', 'o', 0, 3, 4, 'A broken blue eggshell. A chick hatched here this spring.'],
  ['gnome', 'Garden gnome', 'o', 0, 1.5, 8, 'A garden gnome, far from any garden. Who left it here?'],
  ['whisk', 'Tiny whisk', 'o', 0, 1.2, 10, 'A whisk small enough for a penguin chef. The cooking show must be nearby.'],
  ['fairy', 'Fairy ring', 'o', 0, 1, 12, 'A circle of mushrooms. Real fairy rings grow as one underground fungus spreads outward. The magic is storybook.'],
  // the third batch
  ['crayon', 'Broken crayon', 'u', 2, 7, 2, 'Half a green crayon. Crayons are colored wax, and wax is what bees build their honeycomb from.'],
  ['trex', 'Toy dinosaur', 'u', 2, 5, 3, 'A little plastic T. rex. The real bones are buried much deeper.'],
  ['yoyo', 'Lost yo-yo', 'u', 3, 4, 3, 'A yo-yo with a tangled string. It went down and never came back up.'],
  ['robot', 'Wind-up robot', 'u', 4, 2.5, 5, 'A tin wind-up robot. Real scientists build tiny robots that work together like an ant colony.'],
  ['mic', 'Tiny microphone', 'u', 3, 1.2, 12, 'A thumb-sized microphone. Testing, testing... is this thing on? Chat, can you hear me?'],
  ['wheel', 'Hamster wheel', 'u', 4, 1.2, 12, 'A tiny exercise wheel. Nibbles must have rolled it down here during a hamster break.'],
  ['compass', 'Pocket compass', 'u', 6, 2.5, 6, 'A brass compass that still points north. Desert ants check Earth\'s magnetic field to learn where home is.'],
  ['nugget', 'Gold nugget', 'u', 16, 1.5, 12, 'A real gold nugget, washed into the soil by an ancient river.'],
  ['fern', 'Fossil fern', 'u', 14, 3, 7, 'A fern pressed into stone. Ferns grew long before the first flowers, and long before ants.'],
  ['urchin', 'Fossil sea urchin', 'u', 18, 2.5, 8, 'A star-patterned sea urchin turned to stone. More proof this land was once under the sea.'],
  ['opal', 'Opal', 'u', 20, 1.2, 14, 'An opal flashing every color. Opals form from water seeping through rock, over thousands of years.'],
  ['mammoth', 'Mammoth tooth', 'u', 24, 1.5, 12, 'A huge ridged tooth from a woolly mammoth. Mammoths ground up grass with teeth like this during the Ice Age.'],
  ['duck', 'Rubber duck', 'o', 0, 4, 3, 'A yellow rubber duck. Quack. It floated in on the last big rain.'],
  ['plane', 'Paper airplane', 'o', 0, 5, 2, 'A folded paper airplane. Winged young queens fly much farther than this on their mating flight.'],
  ['lollipop', 'Dropped lollipop', 'o', 0, 4, 3, 'A sticky lollipop in the grass. Your foragers have already found it, of course.'],
  ['husk', 'Cicada shell', 'o', 0, 6, 3, 'The empty skin of a cicada. It crawled up from the soil, split its back and flew away as an adult.'],
  ['dandelion', 'Dandelion clock', 'o', 0, 6, 2, 'A fluffy dandelion seed head. Every seed has its own parachute, like your silk gliders.'],
  ['door', 'Fairy door', 'o', 0, 1.2, 10, 'A tiny painted door at the foot of a tree. Nobody answers when you knock.'],
  ['globe', 'Snow globe', 'o', 0, 1, 12, 'A snow globe with a tiny ant hill inside. Give it a shake!'],
  ['salsa', 'Tiny salsa jar', 'o', 0, 1.2, 12, 'A thimble-sized jar of salsa. Smells like salsa chicken night in the Diffy kitchen.'],
];
const CUR = Object.fromEntries(CURIOS.map(c => [c[0], { id: c[0], name: c[1], where: c[2], d: c[3], w: c[4], rw: c[5], note: c[6] }]));
const CUR_U = CURIOS.filter(c => c[2] === 'u').map(c => CUR[c[0]]), CUR_O = CURIOS.filter(c => c[2] === 'o').map(c => CUR[c[0]]);

function pickCurio(list, h, depth) {
  const ok = list.filter(c => depth >= c.d); let tot = 0; for (const c of ok) tot += c.w;
  let r = h * tot; for (const c of ok) { r -= c.w; if (r <= 0) return c; } return ok[ok.length - 1];
}
// buried: at most one per 22x22 block of soil; above ground: at most one per 26 tiles of surface
const curCache = new Map();
// Treasures are meant to be special: about one block in five underground hides something, and the same thing never turns up twice near by.
// Anything a colony has already found stays where it is (older worlds were more crowded), except a second copy close to the first.
const CUR_KEY = (u, a, b) => u === 'u' ? 'u' + a + ',' + b : 'o' + a;
function curRaw(u, a, b) { // what a block of the old, crowded world would hold: [id, how strong its claim is]
  if (u === 'o') return hash(a, 7, W.seed + 505) < 0.4 ? [pickCurio(CUR_O, hash(a, 9, W.seed + 507), 0).id, hash(a, 7, W.seed + 505) < 0.3 ? 1 : 0, hash(a, 11, W.seed + 508)] : null;
  if (b < 0 || !(hash(a, b, W.seed + 501) < 0.42)) return null; const x = a * 22 + 2 + Math.floor(hash(a, b, W.seed + 502) * 18), d = b * 22 + 2 + Math.floor(hash(a, b, W.seed + 503) * 18) - surf(x); if (d < 1) return null;
  return [pickCurio(CUR_U, hash(a, b, W.seed + 504), d).id, hash(a, b, W.seed + 501) < 0.21 ? 1 : 0, hash(a, b, W.seed + 509)]; }
let curGotM = null; function curGotAt(k) { const G = (S && S.curioGot) || []; if (!curGotM || curGotM.S !== S || curGotM.n !== G.length) curGotM = { S, n: G.length, m: new Map(G.map((q, i) => [q, i])) }; return curGotM.m.get(k); }
function curHere(u, a, b) { const me = curRaw(u, a, b); if (!me) return false; const g = curGotAt(CUR_KEY(u, a, b)); if (g === undefined && !me[1]) return false;
  if (u === 'o') { const rank = q => { const o = curRaw('o', q, 0); if (!o) return -9; const h = curGotAt(CUR_KEY('o', q, 0)); return h !== undefined ? 1e6 - h : o[1] ? o[2] : -9; }, r0 = rank(a); for (let i = a - 5; i <= a + 5; i++) if (i !== a && rank(i) > r0) return false; } // above ground, one lost thing at a time: at least five stretches of open country between them
  const ra = u === 'u' ? 6 : 7, rb = u === 'u' ? 5 : 0; for (let i = a - ra; i <= a + ra; i++) for (let j = b - rb; j <= b + rb; j++) { if (i === a && j === b) continue; const o = curRaw(u, i, j); if (!o) continue; const h = curGotAt(CUR_KEY(u, i, j)); if (o[0] !== me[0]) { if (u === 'u' && g === undefined && Math.abs(i - a) < 3 && Math.abs(j - b) < 3 && (h !== undefined || (o[1] && o[2] > me[2]))) return false; continue; } // no two treasures side by side, whatever they are
    if (h !== undefined ? g === undefined || h < g : g === undefined && o[1] && o[2] > me[2]) return false; } return true; }
function curiosIn(tx0, tx1, ty0, ty1) {
  const out = [];
  for (let bx = Math.floor(tx0 / 22); bx <= Math.floor(tx1 / 22); bx++) for (let by = Math.max(0, Math.floor(ty0 / 22)); by <= Math.floor(ty1 / 22); by++) {
    const key = 'u' + bx + ',' + by; let c = curCache.get(key);
    if (c === undefined) {
      c = null;
      if (curHere('u', bx, by)) {
        const x = bx * 22 + 2 + Math.floor(hash(bx, by, W.seed + 502) * 18), y = by * 22 + 2 + Math.floor(hash(bx, by, W.seed + 503) * 18), d = y - surf(x);
        if (d >= 1 && y < BEDY - 2) { c = { k: key, x, y, c: pickCurio(CUR_U, hash(bx, by, W.seed + 504), d), u: true }; bigFitU(c, bx, by); } // bigfinds.js gives it a footprint
      }
      curCache.set(key, c);
    }
    if (c) out.push(c);
  }
  for (let sx = Math.floor(tx0 / 26); sx <= Math.floor(tx1 / 26); sx++) {
    const key = 'o' + sx; let c = curCache.get(key);
    if (c === undefined) {
      c = null;
      if (curHere('o', sx, 0)) { const x = sx * 26 + 2 + Math.floor(hash(sx, 8, W.seed + 506) * 22), s = surf(x); if (s < WL - 1) { c = { k: key, x, y: s - 1, c: pickCurio(CUR_O, hash(sx, 9, W.seed + 507), 0), u: false }; bigFitO(c, sx); } }
      curCache.set(key, c);
    }
    if (c) bigFitOY(c); // sits on the ground as it is now
    if (c && c.y >= ty0 - 2 && c.y0 <= ty1 + 2) out.push(c);
  }
  return out;
}
function curioExposed(o) {
  return bigTouched(o);
}
// once a second: anything newly reached near the colony?
function curioTick() {
  if (!S.home) return;
  S.curios ||= {}; S.curioGot ||= [];
  const got = new Set(S.curioGot), hx = S.home.x, near = [];
  let minX = 1e9, maxX = -1e9, maxY = -1e9;
  for (const a of S.ants) { if (a.x < minX) minX = a.x; if (a.x > maxX) maxX = a.x; if (a.y > maxY) maxY = a.y; }
  if (minX > maxX) return;
  for (const o of curiosIn(minX - 3, maxX + 3, surf(hx) - 30, maxY + 3)) {
    if (got.has(o.k)) continue;
    let hit = false;
    if (o.u) hit = S.ants.some(a => bigNear(o, a)) && curioExposed(o);
    else hit = S.ants.some(a => bigNear(o, a, 1));
    if (!hit) continue;
    S.curioGot.push(o.k); got.add(o.k);
    const first = !S.curios[o.c.id]; S.curios[o.c.id] = S.curios[o.c.id] || S.day + 1;
    if (first) { addResearch(o.c.rw); toast('Found: ' + o.c.name + '! (+' + o.c.rw + ' research) ' + o.c.note, 'good', undefined, { x: o.x, y: o.y }); }
    else toast('Found another ' + o.c.name.toLowerCase() + '.', '', undefined, { x: o.x, y: o.y });
    S.fx.push({ x: o.x, y: o.y - 0.5, txt: '★', col: '#ffe066', t: 1.4 });
  }
}
function drawCurios(tx0, tx1, ty0, ty1) {
  const z = cam.z; if (z < 7 || !W.seed && W.seed !== 0) return;
  const got = new Set(S.curioGot || []);
  for (const o of curiosIn(tx0, tx1, ty0, ty1)) {
    if (o.u && !seen(o.x, o.y)) continue;
    const x = wsx(o.x + 0.5), y = wsy(o.y + (o.u ? 0.5 : 1));
    ctx.save(); if (o.u && !curioExposed(o)) ctx.globalAlpha = 0.75; // still half buried
    drawCurio(o.c.id, x, y, z, o.x * 7 + o.y);
    ctx.restore();
  }
}
// a twinkle on anything not yet found, drawn over the underground dark so explorers can spot it
const o0 = o => ({ id: o.c.id, key: o.k, x0: o.x0, y0: o.y0, w: o.w, h: o.h, u: o.u });
function drawCurioSparkles(tx0, tx1, ty0, ty1) {
  const z = cam.z; if (z < 7) return;
  const got = new Set(S.curioGot || []);
  for (const o of curiosIn(tx0, tx1, ty0, ty1)) {
    if (got.has(o.k) || (o.u && !bigSeen(o0(o)))) continue;
    const tk = S.t * 0.7 + o.x * 1.7, tw = Math.max(0, Math.sin(tk * Math.PI)); if (tw < 0.2) continue; const qx = o.x0 + 0.5 + hash(Math.floor(tk), o.x, 9) * (o.w - 1), qy = o.y0 + 0.5 + hash(Math.floor(tk), o.y, 8) * (o.h - 1); if (o.u && !seen(Math.floor(qx), Math.floor(qy))) continue; // twinkles wander over the whole thing
    const x = wsx(qx), y = wsy(qy), r = z * (0.2 + tw * 0.3);
    ctx.globalAlpha = tw; ctx.fillStyle = '#fff6c8';
    ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r * 0.2, y - r * 0.2); ctx.lineTo(x + r, y); ctx.lineTo(x + r * 0.2, y + r * 0.2); ctx.lineTo(x, y + r); ctx.lineTo(x - r * 0.2, y + r * 0.2); ctx.lineTo(x - r, y); ctx.lineTo(x - r * 0.2, y - r * 0.2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
// ---------- the art: small, hand-made shapes ----------
function drawCurio(id, x, y, z, seed) {
  const c = ctx, E = (cx, cy, rx, ry, col, rot = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(cx, cy, Math.max(0.5, rx), Math.max(0.5, ry), rot, 0, 7); c.fill(); };
  const R = (cx, cy, w, h, col) => { c.fillStyle = col; c.fillRect(cx - w / 2, cy - h / 2, w, h); };
  const L = (pts, col, w) => { c.strokeStyle = col; c.lineWidth = Math.max(1, w); c.lineCap = 'round'; c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.stroke(); };
  const s = z, shine = (cx, cy, r) => E(cx - r * 0.3, cy - r * 0.35, r * 0.3, r * 0.15, 'rgba(255,255,255,.6)', -0.4);
  switch (id) {
    case 'cap': E(x, y, s * 0.4, s * 0.12, '#b5543a'); for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI; E(x + Math.cos(a) * s * 0.4, y + s * 0.02, s * 0.05, s * 0.08, '#8e3f2a'); } E(x, y - s * 0.03, s * 0.28, s * 0.06, '#d9a84a'); break;
    case 'button': E(x, y, s * 0.3, s * 0.3, '#3b6fa0'); E(x, y, s * 0.22, s * 0.22, '#4f86ba'); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) E(x + a * s * 0.07, y + b * s * 0.07, s * 0.035, s * 0.035, '#1f3550'); break;
    case 'coin': E(x, y, s * 0.32, s * 0.32, '#a8693a'); E(x, y, s * 0.24, s * 0.24, '#c58a4e'); E(x - s * 0.02, y, s * 0.1, s * 0.13, '#8e5530'); shine(x, y, s * 0.3); break;
    case 'marble': { const g = c.createRadialGradient(x - s * 0.1, y - s * 0.1, 1, x, y, s * 0.3); g.addColorStop(0, '#e6fbff'); g.addColorStop(0.5, '#4fb6d8'); g.addColorStop(1, '#1f5f7a'); c.fillStyle = g; c.beginPath(); c.arc(x, y, s * 0.28, 0, 7); c.fill(); L([x - s * 0.18, y + s * 0.05, x, y - s * 0.08, x + s * 0.16, y + s * 0.1], '#ff7b54', s * 0.06); shine(x, y, s * 0.28); break; }
    case 'key': E(x - s * 0.3, y, s * 0.18, s * 0.18, '#8a5a32'); E(x - s * 0.3, y, s * 0.08, s * 0.08, 'rgba(0,0,0,.45)'); R(x + s * 0.08, y, s * 0.6, s * 0.08, '#8a5a32'); R(x + s * 0.3, y + s * 0.08, s * 0.06, s * 0.14, '#8a5a32'); R(x + s * 0.18, y + s * 0.07, s * 0.05, s * 0.1, '#8a5a32'); break;
    case 'spoon': E(x - s * 0.25, y, s * 0.16, s * 0.1, '#c9ced6'); R(x + s * 0.12, y, s * 0.5, s * 0.06, '#b6bcc6'); shine(x - s * 0.25, y, s * 0.12); break;
    case 'acorns': for (let i = 0; i < 4; i++) { const ax = x + (i - 1.5) * s * 0.28, ay = y + (i % 2) * s * 0.12; E(ax, ay + s * 0.05, s * 0.12, s * 0.16, '#a8742e'); E(ax, ay - s * 0.08, s * 0.14, s * 0.08, '#6a4a28'); } break;
    case 'brick': R(x, y, s * 0.7, s * 0.34, '#d93b30'); for (let i = 0; i < 4; i++) { E(x - s * 0.26 + i * s * 0.17, y - s * 0.2, s * 0.06, s * 0.035, '#f05a4a'); } R(x, y + s * 0.12, s * 0.7, s * 0.08, '#a82a22'); break;
    case 'soldier': R(x, y + s * 0.18, s * 0.28, s * 0.08, '#7a7f88'); R(x, y, s * 0.16, s * 0.32, '#3a4f9a'); E(x, y - s * 0.24, s * 0.08, s * 0.08, '#d9b48a'); R(x, y - s * 0.34, s * 0.1, s * 0.12, '#222'); L([x + s * 0.1, y + s * 0.1, x + s * 0.14, y - s * 0.4], '#9a9aa2', s * 0.03); break;
    case 'skull': E(x, y, s * 0.3, s * 0.2, '#ece4d2'); E(x + s * 0.22, y + s * 0.05, s * 0.16, s * 0.1, '#e2d8c2'); E(x - s * 0.02, y - s * 0.02, s * 0.06, s * 0.06, '#5a4a3a'); for (let i = 0; i < 3; i++) R(x + s * 0.3 + i * s * 0.03, y + s * 0.12, s * 0.02, s * 0.06, '#f4eee0'); break;
    case 'cicada': E(x, y, s * 0.32, s * 0.18, '#b48a52', 0.2); for (let i = -2; i <= 2; i++) L([x + i * s * 0.1, y - s * 0.12, x + i * s * 0.1, y + s * 0.12], 'rgba(90,60,30,.5)', 1); E(x + s * 0.3, y - s * 0.02, s * 0.1, s * 0.09, '#8e6a3c'); E(x + s * 0.33, y - s * 0.05, s * 0.03, s * 0.03, '#2a1c10'); for (const k of [-1, 0, 1]) L([x + k * s * 0.12, y + s * 0.15, x + k * s * 0.12 + s * 0.08, y + s * 0.3], '#7a5a30', s * 0.04); break;
    case 'shard': c.fillStyle = '#c4724a'; c.beginPath(); c.moveTo(x - s * 0.35, y - s * 0.1); c.lineTo(x + s * 0.1, y - s * 0.3); c.lineTo(x + s * 0.38, y + s * 0.05); c.lineTo(x - s * 0.05, y + s * 0.28); c.fill(); L([x - s * 0.25, y - s * 0.02, x + s * 0.28, y - s * 0.08], '#2a1a14', s * 0.05); L([x - s * 0.18, y + s * 0.1, x + s * 0.22, y + s * 0.05], '#e8d2a0', s * 0.04); break;
    case 'arrow': c.fillStyle = '#4a4a52'; c.beginPath(); c.moveTo(x + s * 0.4, y); c.lineTo(x - s * 0.2, y - s * 0.22); c.lineTo(x - s * 0.1, y); c.lineTo(x - s * 0.2, y + s * 0.22); c.fill(); for (let i = 0; i < 4; i++) E(x - s * 0.05 + i * s * 0.1, y + (i % 2 ? 0.05 : -0.05) * s, s * 0.04, s * 0.025, 'rgba(255,255,255,.18)'); break;
    case 'ring': c.strokeStyle = '#f1c232'; c.lineWidth = Math.max(1.5, s * 0.08); c.beginPath(); c.ellipse(x, y, s * 0.24, s * 0.14, 0, 0, 7); c.stroke(); E(x, y - s * 0.16, s * 0.08, s * 0.07, '#5ad1ff'); shine(x, y - s * 0.16, s * 0.08); break;
    case 'capsule': R(x, y, s * 0.5, s * 0.6, '#8a949e'); R(x, y - s * 0.26, s * 0.56, s * 0.1, '#6a747e'); R(x, y + s * 0.02, s * 0.36, s * 0.18, '#efe6c8'); L([x - s * 0.12, y, x + s * 0.12, y], '#5a4a3a', 1); break;
    case 'chest': R(x, y + s * 0.06, s * 0.6, s * 0.34, '#8a5328'); c.fillStyle = '#a86a36'; c.beginPath(); c.ellipse(x, y - s * 0.1, s * 0.3, s * 0.16, 0, Math.PI, 0); c.fill(); R(x, y - s * 0.1, s * 0.6, s * 0.04, '#e0b43a'); R(x, y, s * 0.08, s * 0.12, '#e0b43a'); for (let i = 0; i < 5; i++) E(x - s * 0.2 + i * s * 0.1, y - s * 0.16, s * 0.04, s * 0.04, ['#ff5d73', '#5ad1ff', '#ffe066', '#9be15d', '#c38bff'][(i + seed) % 5]); break;
    case 'geode': E(x, y, s * 0.42, s * 0.34, '#8a8478'); E(x, y, s * 0.3, s * 0.24, '#5b4a8a'); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; c.fillStyle = i % 2 ? '#b9a6f0' : '#e6dcff'; c.beginPath(); c.moveTo(x + Math.cos(a) * s * 0.28, y + Math.sin(a) * s * 0.22); c.lineTo(x + Math.cos(a + 0.3) * s * 0.06, y + Math.sin(a + 0.3) * s * 0.05); c.lineTo(x + Math.cos(a - 0.3) * s * 0.06, y + Math.sin(a - 0.3) * s * 0.05); c.fill(); } break;
    case 'tooth': c.fillStyle = '#5a5a5e'; c.beginPath(); c.moveTo(x - s * 0.28, y + s * 0.2); c.quadraticCurveTo(x - s * 0.05, y - s * 0.1, x + s * 0.02, y - s * 0.38); c.quadraticCurveTo(x + s * 0.1, y - s * 0.1, x + s * 0.28, y + s * 0.2); c.fill(); R(x, y + s * 0.22, s * 0.6, s * 0.1, '#8a7a62'); shine(x, y - s * 0.05, s * 0.2); break;
    case 'amber': { c.fillStyle = 'rgba(232,150,40,.9)'; c.beginPath(); c.ellipse(x, y, s * 0.42, s * 0.3, 0.3, 0, 7); c.fill(); c.save(); c.translate(x, y); c.scale(0.5, 0.5); antBody(c, { caste: 'worker' }, s * 0.9, '#3a2410', 0.4); c.restore(); E(x, y, s * 0.42, s * 0.3, 'rgba(255,200,90,.35)', 0.3); shine(x, y, s * 0.35); break; }
    case 'dino': L([x - s * 0.6, y, x + s * 0.6, y], '#e4d6b4', s * 0.22); for (const sx of [-1, 1]) { E(x + sx * s * 0.62, y - s * 0.1, s * 0.16, s * 0.14, '#e4d6b4'); E(x + sx * s * 0.62, y + s * 0.1, s * 0.16, s * 0.14, '#e4d6b4'); } L([x - s * 0.4, y - s * 0.04, x + s * 0.4, y - s * 0.04], 'rgba(255,255,255,.3)', s * 0.04); break;
    case 'meteor': E(x, y, s * 0.36, s * 0.3, '#3e3a3a'); for (let i = 0; i < 6; i++) E(x + (hash(i, seed, 3) - 0.5) * s * 0.5, y + (hash(i, seed, 4) - 0.5) * s * 0.4, s * 0.06, s * 0.05, '#25221f'); E(x - s * 0.12, y - s * 0.12, s * 0.1, s * 0.05, 'rgba(200,210,230,.5)'); break;
    case 'penguin': // a little Diffy-style chef penguin
      E(x, y + s * 0.05, s * 0.22, s * 0.3, '#1f3a2e'); E(x, y + s * 0.1, s * 0.15, s * 0.22, '#f4f0e6'); R(x, y + s * 0.14, s * 0.24, s * 0.22, '#2e7d32'); E(x, y - s * 0.24, s * 0.15, s * 0.14, '#1f3a2e'); E(x - s * 0.05, y - s * 0.26, s * 0.03, s * 0.03, '#fff'); E(x + s * 0.06, y - s * 0.2, s * 0.08, s * 0.035, '#f0a030');
      E(x, y - s * 0.42, s * 0.14, s * 0.1, '#ffffff'); R(x, y - s * 0.35, s * 0.2, s * 0.05, '#f4f4f4'); break;
    case 'nibbles': E(x, y, s * 0.34, s * 0.24, '#e8b77a'); E(x + s * 0.06, y + s * 0.05, s * 0.2, s * 0.14, '#fff1dc'); E(x - s * 0.2, y - s * 0.2, s * 0.08, s * 0.08, '#d59a5c'); E(x + s * 0.2, y - s * 0.2, s * 0.08, s * 0.08, '#d59a5c'); E(x - s * 0.08, y - s * 0.05, s * 0.035, s * 0.035, '#1a1210'); E(x + s * 0.1, y - s * 0.05, s * 0.035, s * 0.035, '#1a1210'); E(x + s * 0.01, y + s * 0.03, s * 0.03, s * 0.02, '#e07a8a'); break;
    case 'book': R(x, y, s * 0.6, s * 0.42, '#2e7d32'); R(x + s * 0.02, y, s * 0.52, s * 0.36, '#f4ecd8'); R(x, y, s * 0.6, s * 0.06, '#1b5e20'); E(x - s * 0.12, y - s * 0.02, s * 0.08, s * 0.1, '#1f3a2e'); E(x + s * 0.12, y - s * 0.02, s * 0.08, s * 0.1, '#1f3a2e'); E(x - s * 0.12, y + s * 0.01, s * 0.05, s * 0.06, '#fff'); E(x + s * 0.12, y + s * 0.01, s * 0.05, s * 0.06, '#fff'); break;
    case 'pinecone': for (let i = 0; i < 6; i++) { const yy = y - i * s * 0.1, w = s * (0.22 - Math.abs(i - 2) * 0.03); for (let j = -1; j <= 1; j++) E(x + j * w * 0.6, yy, w * 0.4, s * 0.06, i % 2 ? '#8a5a32' : '#6e4426'); } break;
    case 'feather': L([x - s * 0.45, y, x + s * 0.45, y - s * 0.2], '#e8e2d6', s * 0.03); c.fillStyle = '#9db6d8'; c.beginPath(); c.moveTo(x - s * 0.35, y); c.quadraticCurveTo(x, y - s * 0.35, x + s * 0.42, y - s * 0.2); c.quadraticCurveTo(x, y + s * 0.05, x - s * 0.35, y); c.fill(); break;
    case 'snail': c.strokeStyle = '#c89b5a'; c.lineWidth = Math.max(1, s * 0.12); c.beginPath(); for (let a = 0; a < 12; a += 0.3) { const r = s * 0.03 * a; c.lineTo(x + Math.cos(a) * r * 0.9, y - s * 0.2 + Math.sin(a) * r * 0.8); } c.stroke(); break;
    case 'penny': E(x, y - s * 0.04, s * 0.26, s * 0.08, '#c8763e'); E(x, y - s * 0.07, s * 0.2, s * 0.05, '#e39a5c'); break;
    case 'sock': c.fillStyle = '#e8545e'; c.beginPath(); c.moveTo(x - s * 0.5, y - s * 0.12); c.lineTo(x + s * 0.1, y - s * 0.12); c.quadraticCurveTo(x + s * 0.5, y - s * 0.12, x + s * 0.45, y); c.lineTo(x - s * 0.5, y); c.fill(); R(x - s * 0.42, y - s * 0.06, s * 0.1, s * 0.12, '#ffffff'); R(x - s * 0.22, y - s * 0.06, s * 0.1, s * 0.12, '#ffffff'); break;
    case 'car': R(x, y - s * 0.2, s * 0.9, s * 0.22, '#d8302a'); R(x - s * 0.05, y - s * 0.36, s * 0.4, s * 0.14, '#b0201c'); R(x - s * 0.05, y - s * 0.36, s * 0.3, s * 0.08, '#a8dcf0'); for (const k of [-0.28, 0.28]) { E(x + k * s, y - s * 0.08, s * 0.1, s * 0.1, '#222'); E(x + k * s, y - s * 0.08, s * 0.04, s * 0.04, '#bbb'); } break;
    case 'ball': { const g = c.createRadialGradient(x - s * 0.12, y - s * 0.42, 1, x, y - s * 0.3, s * 0.32); g.addColorStop(0, '#ffe7a0'); g.addColorStop(1, '#ff8a2a'); c.fillStyle = g; c.beginPath(); c.arc(x, y - s * 0.3, s * 0.3, 0, 7); c.fill(); L([x - s * 0.28, y - s * 0.35, x + s * 0.28, y - s * 0.25], '#fff', s * 0.05); break; }
    case 'teacup': E(x, y - s * 0.02, s * 0.25, s * 0.05, '#f4f0ea'); c.fillStyle = '#f4f0ea'; c.beginPath(); c.moveTo(x - s * 0.2, y - s * 0.3); c.lineTo(x + s * 0.2, y - s * 0.3); c.lineTo(x + s * 0.13, y - s * 0.06); c.lineTo(x - s * 0.13, y - s * 0.06); c.fill(); c.strokeStyle = '#f4f0ea'; c.lineWidth = Math.max(1, s * 0.04); c.beginPath(); c.arc(x + s * 0.22, y - s * 0.2, s * 0.07, -1.5, 1.5); c.stroke(); L([x - s * 0.17, y - s * 0.22, x + s * 0.17, y - s * 0.22], '#6fa8dc', s * 0.03); break;
    case 'egg': c.fillStyle = '#8fd3e8'; c.beginPath(); c.ellipse(x - s * 0.12, y - s * 0.15, s * 0.16, s * 0.2, 0.3, 0, Math.PI * 1.3); c.fill(); c.beginPath(); c.ellipse(x + s * 0.2, y - s * 0.1, s * 0.13, s * 0.14, -0.5, 3.6, 6.9); c.fill(); break;
    case 'gnome': R(x, y - s * 0.3, s * 0.36, s * 0.44, '#3a6fd0'); E(x, y - s * 0.58, s * 0.14, s * 0.12, '#f1c8a0'); E(x, y - s * 0.45, s * 0.16, s * 0.14, '#ffffff'); c.fillStyle = '#d8302a'; c.beginPath(); c.moveTo(x - s * 0.16, y - s * 0.64); c.lineTo(x + s * 0.05, y - s * 1.05); c.lineTo(x + s * 0.16, y - s * 0.64); c.fill(); R(x, y - s * 0.06, s * 0.4, s * 0.1, '#4a3424'); break;
    case 'whisk': L([x - s * 0.5, y - s * 0.05, x - s * 0.1, y - s * 0.12], '#7a5434', s * 0.08); for (let k = -1; k <= 1; k++) { c.strokeStyle = '#c9ced6'; c.lineWidth = 1; c.beginPath(); c.ellipse(x + s * 0.18, y - s * 0.16, s * 0.3, s * (0.06 + Math.abs(k) * 0.05), -0.12, 0, 7); c.stroke(); } break;
    default: drawCurioMore(id, x, y, z, seed, E, R, L, shine); break;
    case 'fairy': for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI, mx = x + Math.cos(a) * s * 1.6, my = y - Math.sin(a) * s * 0.18; c.fillStyle = '#f2ead8'; c.fillRect(mx - 1, my - s * 0.25, 2, s * 0.25); E(mx, my - s * 0.25, s * 0.14, s * 0.08, i % 2 ? '#c98a3a' : '#e8c48a'); } break;
  }
}
// collection page
function curiosHTML() {
  S.curios ||= {};
  const n = CURIOS.filter(c => S.curios[c[0]]).length;
  return `<p>${n} of ${CURIOS.length} found. Buried things show up once tunnels explore their soil; dig next to them. Others lie around on the ground for foragers to stumble on.</p>
    <div class="curgrid">${CURIOS.map(c => { const f = S.curios[c[0]]; return `<div class="cur ${f ? '' : 'q'}"><canvas data-cur="${c[0]}" width="112" height="80"></canvas><b>${f ? esc(c[1]) : '???'}</b><small>${f ? esc(c[6]) : c[2] === 'u' ? (c[3] >= 14 ? 'Buried very deep' : c[3] >= 6 ? 'Buried deep' : 'Buried in the soil') : 'Somewhere above ground'}</small></div>`; }).join('')}</div>`;
}
function paintCurios() {
  for (const cv of document.querySelectorAll('canvas[data-cur]')) {
    const g = cv.getContext('2d'), id = cv.dataset.cur, prev = ctx; g.clearRect(0, 0, cv.width, cv.height);
    ctx = g; try { const big = id === 'dino' || id === 'fairy' ? 0.55 : 1; drawCurio(id, 56, CUR[id].where === 'u' ? 40 : 64, 64 * big, 3); } finally { ctx = prev; }
    if (!S.curios[id]) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#5b6b4a'; g.fillRect(0, 0, cv.width, cv.height); g.globalCompositeOperation = 'source-over'; }
  }
}

// the second batch of curiosities
function drawCurioMore(id, x, y, z, seed, E, R, L, shine) {
  const c = ctx, s = z;
  const poly = (pts, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.fill(); };
  switch (id) {
    case 'dice': { R(x, y, s * 0.46, s * 0.46, '#f6f2ea'); poly([x - s * 0.23, y - s * 0.23, x - s * 0.1, y - s * 0.34, x + s * 0.34, y - s * 0.34, x + s * 0.23, y - s * 0.23], '#e2ddd2'); poly([x + s * 0.23, y - s * 0.23, x + s * 0.34, y - s * 0.34, x + s * 0.34, y + s * 0.12, x + s * 0.23, y + s * 0.23], '#cfc9bc');
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]]) E(x + a * s * 0.11, y + b * s * 0.12, s * 0.04, s * 0.04, '#2a2a2a'); break; }
    case 'thimble': { c.fillStyle = '#b8bec8'; c.beginPath(); c.moveTo(x - s * 0.2, y + s * 0.2); c.lineTo(x - s * 0.15, y - s * 0.18); c.quadraticCurveTo(x, y - s * 0.3, x + s * 0.15, y - s * 0.18); c.lineTo(x + s * 0.2, y + s * 0.2); c.fill();
      for (let i = 0; i < 5; i++) for (let j = -2; j <= 2; j++) E(x + j * s * 0.06, y - s * 0.12 + i * s * 0.07, s * 0.015, s * 0.015, '#7d8590'); E(x, y + s * 0.2, s * 0.2, s * 0.05, '#9aa2ad'); shine(x - s * 0.08, y - s * 0.05, s * 0.12); break; }
    case 'potato': { E(x, y, s * 0.36, s * 0.24, '#b58a55', 0.2); for (let i = 0; i < 6; i++) E(x + (hash(i, 7, 1) - 0.5) * s * 0.5, y + (hash(i, 7, 2) - 0.5) * s * 0.3, s * 0.03, s * 0.025, '#7a5a32');
      L([x + s * 0.25, y - s * 0.1, x + s * 0.32, y - s * 0.32, x + s * 0.4, y - s * 0.38], '#e9e4c8', s * 0.04); L([x - s * 0.2, y - s * 0.12, x - s * 0.28, y - s * 0.3], '#e9e4c8', s * 0.035); break; }
    case 'bone': { R(x, y, s * 0.6, s * 0.14, '#efe6d2'); for (const sx of [-1, 1]) for (const sy of [-1, 1]) E(x + sx * s * 0.32, y + sy * s * 0.08, s * 0.1, s * 0.09, '#efe6d2'); L([x - s * 0.25, y - s * 0.03, x + s * 0.25, y - s * 0.03], 'rgba(255,255,255,.6)', s * 0.03); break; }
    case 'horseshoe': { c.strokeStyle = '#7a4a2a'; c.lineWidth = Math.max(2, s * 0.13); c.lineCap = 'butt'; c.beginPath(); c.arc(x, y, s * 0.24, Math.PI * 0.85, Math.PI * 2.15); c.stroke();
      for (let i = 0; i < 6; i++) { const a = Math.PI * (0.95 + i * 0.22); E(x + Math.cos(a) * s * 0.24, y + Math.sin(a) * s * 0.24, s * 0.025, s * 0.025, '#3a2414'); } break; }
    case 'locket': { L([x - s * 0.3, y - s * 0.35, x, y - s * 0.12, x + s * 0.3, y - s * 0.35], '#d4a520', s * 0.025);
      c.fillStyle = '#e8b830'; c.beginPath(); c.moveTo(x, y + s * 0.2); c.bezierCurveTo(x - s * 0.3, y, x - s * 0.18, y - s * 0.22, x, y - s * 0.08); c.bezierCurveTo(x + s * 0.18, y - s * 0.22, x + s * 0.3, y, x, y + s * 0.2); c.fill(); shine(x - s * 0.06, y - s * 0.05, s * 0.1); break; }
    case 'watch': { L([x, y - s * 0.3, x + s * 0.25, y - s * 0.45, x + s * 0.45, y - s * 0.4], '#c9a030', s * 0.025); E(x, y, s * 0.28, s * 0.28, '#c9a030'); E(x, y, s * 0.22, s * 0.22, '#f8f3e4'); E(x, y - s * 0.3, s * 0.05, s * 0.05, '#c9a030');
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; E(x + Math.cos(a) * s * 0.17, y + Math.sin(a) * s * 0.17, s * 0.012, s * 0.012, '#3a3a3a'); } L([x, y, x + s * 0.04, y - s * 0.12], '#222', s * 0.025); L([x, y, x + s * 0.12, y + s * 0.02], '#222', s * 0.02); break; }
    case 'bottle': { c.save(); c.translate(x, y); c.rotate(-0.35); E(0, 0, s * 0.32, s * 0.15, 'rgba(160,220,200,.55)'); R(s * 0.38, 0, s * 0.16, s * 0.1, 'rgba(160,220,200,.6)'); R(s * 0.48, 0, s * 0.06, s * 0.12, '#a07a4a');
      R(-s * 0.02, 0, s * 0.3, s * 0.1, '#f2e8c8'); L([-s * 0.12, 0, s * 0.08, 0], 'rgba(120,90,50,.6)', 1); E(-s * 0.1, -s * 0.07, s * 0.14, s * 0.03, 'rgba(255,255,255,.55)'); c.restore(); break; }
    case 'quartz': { for (const [ox, h, w, r] of [[0, 0.62, 0.13, 0], [-0.17, 0.42, 0.1, -0.35], [0.18, 0.48, 0.11, 0.3], [-0.06, 0.32, 0.08, -0.15], [0.09, 0.3, 0.08, 0.2]]) {
        c.save(); c.translate(x + ox * s, y + s * 0.2); c.rotate(r); poly([-w * s, 0, -w * s, -h * s * 0.8, 0, -h * s, w * s, -h * s * 0.8, w * s, 0], 'rgba(235,240,255,.88)'); poly([0, 0, 0, -h * s, w * s, -h * s * 0.8, w * s, 0], 'rgba(200,210,235,.9)'); c.restore(); }
      E(x, y + s * 0.22, s * 0.36, s * 0.08, '#8a8478'); break; }
    case 'ammonite': { E(x, y, s * 0.36, s * 0.34, '#a89a80'); c.strokeStyle = '#6e624c'; c.lineWidth = Math.max(1, s * 0.035); c.beginPath(); for (let a = 0; a < 16; a += 0.2) { const r = s * 0.022 * a; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.stroke();
      for (let i = 0; i < 14; i++) { const a = i / 14 * TAU * 2.2 + 2, r = s * 0.022 * (a * 1.0 + 2); if (r > s * 0.34) continue; L([x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7, x + Math.cos(a) * r, y + Math.sin(a) * r], 'rgba(90,78,58,.6)', 1); } break; }
    case 'trilobite': { E(x, y, s * 0.24, s * 0.36, '#6e665c'); E(x, y - s * 0.26, s * 0.24, s * 0.14, '#7d7468'); E(x - s * 0.1, y - s * 0.27, s * 0.04, s * 0.03, '#4a443c'); E(x + s * 0.1, y - s * 0.27, s * 0.04, s * 0.03, '#4a443c');
      for (let i = 0; i < 8; i++) { const yy = y - s * 0.12 + i * s * 0.055; L([x - s * 0.22 + Math.abs(i - 4) * s * 0.01, yy, x + s * 0.22 - Math.abs(i - 4) * s * 0.01, yy], 'rgba(40,36,30,.55)', 1); }
      L([x - s * 0.08, y - s * 0.14, x - s * 0.06, y + s * 0.3], 'rgba(40,36,30,.5)', 1); L([x + s * 0.08, y - s * 0.14, x + s * 0.06, y + s * 0.3], 'rgba(40,36,30,.5)', 1); break; }
    case 'controller': { c.fillStyle = '#2f2f38'; c.beginPath(); c.moveTo(x - s * 0.38, y - s * 0.05); c.quadraticCurveTo(x - s * 0.42, y + s * 0.22, x - s * 0.26, y + s * 0.2); c.lineTo(x - s * 0.12, y + s * 0.08); c.lineTo(x + s * 0.12, y + s * 0.08); c.lineTo(x + s * 0.26, y + s * 0.2); c.quadraticCurveTo(x + s * 0.42, y + s * 0.22, x + s * 0.38, y - s * 0.05); c.quadraticCurveTo(x, y - s * 0.2, x - s * 0.38, y - s * 0.05); c.fill();
      R(x - s * 0.22, y - s * 0.02, s * 0.12, s * 0.04, '#9aa0aa'); R(x - s * 0.22, y - s * 0.02, s * 0.04, s * 0.12, '#9aa0aa');
      E(x + s * 0.2, y - s * 0.07, s * 0.035, s * 0.035, '#43a047'); E(x + s * 0.27, y - s * 0.01, s * 0.035, s * 0.035, '#e53935'); E(x + s * 0.13, y - s * 0.01, s * 0.035, s * 0.035, '#1e88e5'); E(x + s * 0.2, y + s * 0.05, s * 0.035, s * 0.035, '#fdd835'); break; }
    case 'timer': { E(x, y + s * 0.02, s * 0.3, s * 0.26, '#e53935'); E(x - s * 0.08, y - s * 0.06, s * 0.1, s * 0.06, 'rgba(255,255,255,.35)'); c.fillStyle = '#43a047'; for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.5; c.beginPath(); c.ellipse(x + Math.cos(a) * s * 0.08, y - s * 0.22 + Math.sin(a) * s * 0.03, s * 0.08, s * 0.03, a, 0, TAU); c.fill(); }
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; L([x + Math.cos(a) * s * 0.2, y + s * 0.02 + Math.sin(a) * s * 0.17, x + Math.cos(a) * s * 0.24, y + s * 0.02 + Math.sin(a) * s * 0.2], '#fff', 1); } break; }
    case 'boat': { poly([x - s * 0.42, y - s * 0.12, x + s * 0.42, y - s * 0.12, x + s * 0.26, y + s * 0.02, x - s * 0.26, y + s * 0.02], '#f2efe6'); poly([x - s * 0.12, y - s * 0.12, x, y - s * 0.5, x + s * 0.12, y - s * 0.12], '#e2ddd0');
      L([x, y - s * 0.5, x, y - s * 0.12], 'rgba(120,110,90,.5)', 1); L([x - s * 0.42, y - s * 0.12, x + s * 0.42, y - s * 0.12], 'rgba(120,110,90,.4)', 1); break; }
    case 'pencil': { c.save(); c.translate(x, y - s * 0.08); c.rotate(-0.15); R(0, 0, s * 0.5, s * 0.12, '#f4c430'); poly([s * 0.25, -s * 0.06, s * 0.4, 0, s * 0.25, s * 0.06], '#e8c9a0'); poly([s * 0.35, -s * 0.02, s * 0.4, 0, s * 0.35, s * 0.02], '#3a3a3a');
      R(-s * 0.28, 0, s * 0.08, s * 0.12, '#b0b6be'); R(-s * 0.35, 0, s * 0.08, s * 0.12, '#f08aa0'); L([-s * 0.22, -s * 0.02, s * 0.22, -s * 0.02], 'rgba(255,255,255,.4)', 1); c.restore(); break; }
    case 'acorncap': { E(x, y - s * 0.08, s * 0.26, s * 0.14, '#8a6238'); for (let i = 0; i < 4; i++) for (let j = -3; j <= 3; j++) E(x + j * s * 0.06, y - s * 0.16 + i * s * 0.04, s * 0.025, s * 0.02, i % 2 ? '#6e4a28' : '#a07448'); L([x, y - s * 0.22, x + s * 0.04, y - s * 0.32], '#5a3a1c', s * 0.04); break; }
    case 'glasses': { c.strokeStyle = '#2a2a2a'; c.lineWidth = Math.max(1, s * 0.04); for (const sx of [-1, 1]) { c.fillStyle = 'rgba(200,230,255,.35)'; c.beginPath(); c.ellipse(x + sx * s * 0.17, y - s * 0.1, s * 0.13, s * 0.1, 0, 0, TAU); c.fill(); c.stroke(); }
      L([x - s * 0.04, y - s * 0.12, x + s * 0.04, y - s * 0.12], '#2a2a2a', s * 0.03); L([x + s * 0.3, y - s * 0.12, x + s * 0.45, y - s * 0.02], '#2a2a2a', s * 0.03); break; }
    case 'balloon': { c.fillStyle = '#e53975'; c.beginPath(); c.moveTo(x - s * 0.35, y); c.quadraticCurveTo(x - s * 0.2, y - s * 0.18, x, y - s * 0.08); c.quadraticCurveTo(x + s * 0.12, y - s * 0.2, x + s * 0.28, y - s * 0.04); c.quadraticCurveTo(x + s * 0.1, y + s * 0.02, x - s * 0.35, y); c.fill();
      E(x + s * 0.3, y - s * 0.04, s * 0.04, s * 0.03, '#c42a60'); L([x + s * 0.32, y - s * 0.03, x + s * 0.45, y + s * 0.01, x + s * 0.5, y - s * 0.05], 'rgba(240,240,240,.8)', 1); break; }
    case 'nest': { E(x, y - s * 0.12, s * 0.5, s * 0.22, '#7a5a32'); E(x, y - s * 0.2, s * 0.38, s * 0.12, '#3e2c18'); for (let i = 0; i < 22; i++) { const a = hash(i, 3, 5) * TAU, r = s * (0.36 + hash(i, 4, 5) * 0.16); L([x + Math.cos(a) * r * 0.7, y - s * 0.12 + Math.sin(a) * r * 0.3, x + Math.cos(a + 0.6) * r, y - s * 0.12 + Math.sin(a + 0.6) * r * 0.45], i % 2 ? '#a07a48' : '#c9a46a', 1.2); } break; }
    case 'margarita': { poly([x - s * 0.28, y - s * 0.42, x + s * 0.28, y - s * 0.42, x + s * 0.04, y - s * 0.2, x - s * 0.04, y - s * 0.2], 'rgba(200,240,170,.85)'); poly([x - s * 0.28, y - s * 0.42, x + s * 0.28, y - s * 0.42, x + s * 0.24, y - s * 0.38, x - s * 0.24, y - s * 0.38], 'rgba(255,255,255,.85)');
      R(x, y - s * 0.1, s * 0.03, s * 0.2, 'rgba(220,240,240,.85)'); E(x, y, s * 0.14, s * 0.035, 'rgba(220,240,240,.85)');
      E(x + s * 0.26, y - s * 0.42, s * 0.1, s * 0.1, '#7cb342'); E(x + s * 0.26, y - s * 0.42, s * 0.075, s * 0.075, '#dcedc8'); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; L([x + s * 0.26, y - s * 0.42, x + s * 0.26 + Math.cos(a) * s * 0.07, y - s * 0.42 + Math.sin(a) * s * 0.07], '#9ccc65', 1); } break; }
    default: drawCurioThird(id, x, y, z, seed, E, R, L, shine, poly); break;
  }
}

// the third batch
function drawCurioThird(id, x, y, z, seed, E, R, L, shine, poly) {
  const c = ctx, s = z, star = (cx, cy, r, n, col) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * TAU - Math.PI / 2, rr = i % 2 ? r * 0.45 : r; c.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } c.closePath(); c.fill(); };
  switch (id) {
    case 'crayon': { c.save(); c.translate(x, y); c.rotate(-0.25); R(0, 0, s * 0.46, s * 0.13, '#3aa84a'); R(-s * 0.06, 0, s * 0.22, s * 0.135, '#f4f0e2'); L([-s * 0.15, -s * 0.03, s * 0.03, -s * 0.03], '#3aa84a', 1); poly([s * 0.23, -s * 0.065, s * 0.36, 0, s * 0.23, s * 0.065], '#2f8f3c'); poly([-s * 0.23, -s * 0.065, -s * 0.27, -s * 0.02, -s * 0.22, s * 0.02, -s * 0.26, s * 0.065], '#3aa84a'); L([-s * 0.2, -s * 0.045, s * 0.2, -s * 0.045], 'rgba(255,255,255,.35)', 1); c.restore(); break; }
    case 'trex': { const g = '#5cae4a', d = '#3e8a34'; E(x, y, s * 0.24, s * 0.13, g); poly([x + s * 0.18, y - s * 0.06, x + s * 0.42, y + s * 0.05, x + s * 0.2, y + s * 0.08], g); E(x - s * 0.24, y - s * 0.16, s * 0.12, s * 0.09, g); E(x - s * 0.3, y - s * 0.12, s * 0.08, s * 0.05, g); E(x - s * 0.26, y - s * 0.19, s * 0.02, s * 0.02, '#222');
      L([x - s * 0.36, y - s * 0.11, x - s * 0.24, y - s * 0.1], d, 1); R(x - s * 0.07, y + s * 0.15, s * 0.07, s * 0.14, d); R(x + s * 0.08, y + s * 0.15, s * 0.07, s * 0.14, d); L([x - s * 0.13, y - s * 0.02, x - s * 0.18, y + s * 0.04], d, Math.max(1, s * 0.03)); for (let i = 0; i < 4; i++) poly([x - s * 0.1 + i * s * 0.08, y - s * 0.12, x - s * 0.06 + i * s * 0.08, y - s * 0.2, x - s * 0.02 + i * s * 0.08, y - s * 0.12], d); shine(x - s * 0.05, y - s * 0.05, s * 0.1); break; }
    case 'yoyo': { E(x, y, s * 0.27, s * 0.27, '#d8302a'); E(x, y, s * 0.2, s * 0.2, '#f04a3a'); E(x, y, s * 0.06, s * 0.06, '#f6f2ea'); shine(x - s * 0.08, y - s * 0.1, s * 0.12); c.strokeStyle = '#f2ead8'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); for (let i = 0; i < 10; i++) c.quadraticCurveTo(x + s * (0.2 + i * 0.03), y - s * 0.3 + Math.sin(i) * s * 0.15, x + s * (0.3 + hash(i, 1, 2) * 0.15), y + (hash(i, 2, 2) - 0.5) * s * 0.4); c.stroke(); break; }
    case 'robot': { R(x, y + s * 0.04, s * 0.3, s * 0.28, '#9aa4b0'); R(x, y + s * 0.04, s * 0.2, s * 0.12, '#c33a2a'); R(x, y - s * 0.22, s * 0.24, s * 0.18, '#b6bfca'); E(x - s * 0.06, y - s * 0.23, s * 0.035, s * 0.035, '#ffd54a'); E(x + s * 0.06, y - s * 0.23, s * 0.035, s * 0.035, '#ffd54a'); L([x, y - s * 0.31, x, y - s * 0.4], '#6a727c', 1); E(x, y - s * 0.41, s * 0.03, s * 0.03, '#e53935');
      R(x - s * 0.2, y + s * 0.04, s * 0.06, s * 0.2, '#7a838e'); R(x + s * 0.2, y + s * 0.04, s * 0.06, s * 0.2, '#7a838e'); R(x - s * 0.07, y + s * 0.25, s * 0.07, s * 0.12, '#6a727c'); R(x + s * 0.07, y + s * 0.25, s * 0.07, s * 0.12, '#6a727c'); L([x + s * 0.15, y + s * 0.04, x + s * 0.26, y + s * 0.04], '#c9a030', Math.max(1, s * 0.03)); E(x + s * 0.28, y + s * 0.01, s * 0.03, s * 0.06, '#c9a030'); E(x + s * 0.28, y + s * 0.07, s * 0.03, s * 0.06, '#c9a030'); shine(x - s * 0.06, y - s * 0.02, s * 0.1); break; }
    case 'mic': { E(x, y - s * 0.16, s * 0.13, s * 0.15, '#4a4f58'); for (let i = -2; i <= 2; i++) L([x - s * 0.11, y - s * 0.16 + i * s * 0.045, x + s * 0.11, y - s * 0.16 + i * s * 0.045], 'rgba(20,20,24,.6)', 1); R(x, y - s * 0.02, s * 0.15, s * 0.04, '#2e7d32'); R(x, y + s * 0.13, s * 0.07, s * 0.26, '#2a2d33'); E(x, y + s * 0.26, s * 0.06, s * 0.03, '#1e2126'); shine(x - s * 0.05, y - s * 0.22, s * 0.07); break; }
    case 'wheel': { c.strokeStyle = '#4fb6d8'; c.lineWidth = Math.max(1.5, s * 0.05); c.beginPath(); c.arc(x, y - s * 0.04, s * 0.26, 0, TAU); c.stroke(); c.beginPath(); c.arc(x, y - s * 0.04, s * 0.2, 0, TAU); c.stroke(); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; L([x + Math.cos(a) * s * 0.2, y - s * 0.04 + Math.sin(a) * s * 0.2, x + Math.cos(a) * s * 0.26, y - s * 0.04 + Math.sin(a) * s * 0.26], '#2f8fb0', 1); }
      E(x, y - s * 0.04, s * 0.04, s * 0.04, '#d8302a'); poly([x - s * 0.04, y - s * 0.04, x + s * 0.04, y - s * 0.04, x + s * 0.14, y + s * 0.3, x - s * 0.14, y + s * 0.3], '#d8302a'); break; }
    case 'compass': { E(x, y, s * 0.3, s * 0.3, '#b8892e'); E(x, y, s * 0.24, s * 0.24, '#f6eed8'); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; L([x + Math.cos(a) * s * 0.18, y + Math.sin(a) * s * 0.18, x + Math.cos(a) * s * 0.22, y + Math.sin(a) * s * 0.22], '#5a4a2a', 1); }
      poly([x, y - s * 0.19, x + s * 0.045, y, x - s * 0.045, y], '#d8302a'); poly([x, y + s * 0.19, x + s * 0.045, y, x - s * 0.045, y], '#3a3a40'); E(x, y, s * 0.025, s * 0.025, '#c9a030'); E(x, y - s * 0.31, s * 0.05, s * 0.04, '#b8892e'); shine(x - s * 0.1, y - s * 0.1, s * 0.1); break; }
    case 'nugget': { c.fillStyle = '#d9a520'; c.beginPath(); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, r = s * (0.18 + hash(i, seed, 41) * 0.12); c.lineTo(x + Math.cos(a) * r * 1.2, y + Math.sin(a) * r * 0.8); } c.closePath(); c.fill(); for (let i = 0; i < 6; i++) E(x + (hash(i, 3, 42) - 0.5) * s * 0.34, y + (hash(i, 4, 42) - 0.5) * s * 0.2, s * 0.04, s * 0.03, i % 2 ? '#ffe27a' : '#a8780e'); shine(x - s * 0.08, y - s * 0.06, s * 0.1); break; }
    case 'fern': { E(x, y, s * 0.42, s * 0.3, '#8a8478'); c.strokeStyle = 'rgba(50,44,36,.65)'; c.lineWidth = Math.max(1, s * 0.025); c.beginPath(); c.moveTo(x - s * 0.3, y + s * 0.18); c.quadraticCurveTo(x, y, x + s * 0.3, y - s * 0.2); c.stroke();
      for (let i = 1; i < 9; i++) { const u = i / 9, px = x - s * 0.3 + u * s * 0.6, py = y + s * 0.18 - u * s * 0.38 + Math.sin(u * Math.PI) * s * 0.05, l = s * 0.13 * (1 - u * 0.6); for (const d of [-1, 1]) L([px, py, px - l * 0.4, py + d * l], 'rgba(50,44,36,.55)', 1); } break; }
    case 'urchin': { E(x, y, s * 0.3, s * 0.26, '#c8b890'); E(x, y + s * 0.03, s * 0.3, s * 0.2, '#b8a87e'); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - Math.PI / 2; for (let k = 1; k < 5; k++) E(x + Math.cos(a) * s * 0.05 * k, y - s * 0.02 + Math.sin(a) * s * 0.045 * k, s * 0.018, s * 0.018, '#7a6a48'); } E(x, y - s * 0.02, s * 0.03, s * 0.03, '#6a5a3a'); break; }
    case 'opal': { const g = c.createLinearGradient(x - s * 0.3, y - s * 0.2, x + s * 0.3, y + s * 0.2); g.addColorStop(0, '#7af0e8'); g.addColorStop(0.3, '#a8a0ff'); g.addColorStop(0.55, '#ff9ad0'); g.addColorStop(0.8, '#ffe07a'); g.addColorStop(1, '#7ae8a0'); c.fillStyle = g; c.beginPath(); c.ellipse(x, y, s * 0.3, s * 0.2, 0.2, 0, TAU); c.fill();
      for (let i = 0; i < 7; i++) E(x + (hash(i, 5, 43) - 0.5) * s * 0.4, y + (hash(i, 6, 43) - 0.5) * s * 0.24, s * 0.05, s * 0.025, `hsla(${Math.round((i * 53 + performance.now() / 20) % 360)},90%,75%,.8)`); shine(x - s * 0.1, y - s * 0.07, s * 0.1); break; }
    case 'mammoth': { y -= s * 0.08; R(x, y, s * 0.62, s * 0.34, '#d8c8a2'); R(x, y + s * 0.15, s * 0.62, s * 0.06, '#b8a47a'); for (let i = 0; i < 9; i++) L([x - s * 0.27 + i * s * 0.068, y - s * 0.15, x - s * 0.25 + i * s * 0.068, y + s * 0.12], 'rgba(110,90,60,.55)', Math.max(1, s * 0.02)); poly([x - s * 0.3, y + s * 0.17, x - s * 0.04, y + s * 0.17, x - s * 0.12, y + s * 0.4, x - s * 0.22, y + s * 0.36], '#b39a70'); poly([x + s * 0.02, y + s * 0.17, x + s * 0.3, y + s * 0.17, x + s * 0.24, y + s * 0.38, x + s * 0.12, y + s * 0.42], '#b39a70'); E(x, y - s * 0.17, s * 0.31, s * 0.04, '#efe2c0'); break; }
    case 'duck': { E(x, y - s * 0.12, s * 0.28, s * 0.16, '#ffd02a'); E(x - s * 0.04, y - s * 0.1, s * 0.16, s * 0.08, '#f5b800'); E(x + s * 0.16, y - s * 0.32, s * 0.13, s * 0.13, '#ffd02a'); E(x + s * 0.2, y - s * 0.35, s * 0.025, s * 0.025, '#222'); poly([x + s * 0.27, y - s * 0.32, x + s * 0.4, y - s * 0.3, x + s * 0.27, y - s * 0.26], '#ff7a1a'); poly([x - s * 0.26, y - s * 0.16, x - s * 0.36, y - s * 0.26, x - s * 0.22, y - s * 0.2], '#ffd02a'); shine(x + s * 0.12, y - s * 0.38, s * 0.06); break; }
    case 'plane': { poly([x - s * 0.42, y - s * 0.12, x + s * 0.4, y - s * 0.3, x - s * 0.1, y - s * 0.08], '#f4f2ec'); poly([x - s * 0.42, y - s * 0.12, x + s * 0.4, y - s * 0.3, x - s * 0.18, y - s * 0.02], '#dedad0'); poly([x - s * 0.1, y - s * 0.08, x + s * 0.4, y - s * 0.3, x - s * 0.04, y - s * 0.02], '#ccc8bc'); L([x - s * 0.42, y - s * 0.12, x + s * 0.4, y - s * 0.3], 'rgba(120,110,90,.4)', 1); break; }
    case 'lollipop': { L([x - s * 0.3, y - s * 0.02, x + s * 0.08, y - s * 0.12], '#f4f0e8', Math.max(1.5, s * 0.04)); E(x + s * 0.2, y - s * 0.18, s * 0.16, s * 0.16, '#e84a8a'); c.strokeStyle = '#ffe0ee'; c.lineWidth = Math.max(1, s * 0.03); c.beginPath(); for (let a = 0; a < 12; a += 0.3) { const r = s * 0.012 * a; c.lineTo(x + s * 0.2 + Math.cos(a) * r, y - s * 0.18 + Math.sin(a) * r); } c.stroke(); shine(x + s * 0.15, y - s * 0.23, s * 0.06); break; }
    case 'husk': { c.save(); c.globalAlpha = 0.85; E(x, y - s * 0.14, s * 0.26, s * 0.14, '#c49a5a'); E(x + s * 0.24, y - s * 0.16, s * 0.1, s * 0.1, '#b8894a'); for (let i = -2; i <= 2; i++) L([x + i * s * 0.08, y - s * 0.24, x + i * s * 0.08, y - s * 0.04], 'rgba(110,70,30,.45)', 1); L([x - s * 0.1, y - s * 0.27, x + s * 0.1, y - s * 0.27], 'rgba(255,240,210,.6)', 1);
      for (const [a, b] of [[-0.12, 1], [0.04, 1], [0.16, 1]]) { L([x + a * s, y - s * 0.04, x + a * s - s * 0.06, y + s * 0.02, x + a * s - s * 0.02, y + s * 0.05], '#a87a3a', 1); } c.restore(); break; }
    case 'dandelion': { L([x, y, x + s * 0.03, y - s * 0.55], '#6a9a3a', Math.max(1, s * 0.03)); c.strokeStyle = 'rgba(250,250,245,.85)'; c.lineWidth = 1; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; c.beginPath(); c.moveTo(x + s * 0.03, y - s * 0.6); c.lineTo(x + s * 0.03 + Math.cos(a) * s * 0.2, y - s * 0.6 + Math.sin(a) * s * 0.2); c.stroke(); E(x + s * 0.03 + Math.cos(a) * s * 0.2, y - s * 0.6 + Math.sin(a) * s * 0.2, s * 0.025, s * 0.025, 'rgba(255,255,250,.8)'); } E(x + s * 0.03, y - s * 0.6, s * 0.04, s * 0.04, '#b8a07a'); break; }
    case 'door': { c.fillStyle = '#7a3a8a'; c.beginPath(); c.moveTo(x - s * 0.18, y); c.lineTo(x - s * 0.18, y - s * 0.34); c.arc(x, y - s * 0.34, s * 0.18, Math.PI, 0); c.lineTo(x + s * 0.18, y); c.closePath(); c.fill(); c.strokeStyle = '#f2c232'; c.lineWidth = Math.max(1, s * 0.03); c.stroke();
      for (const d of [-1, 1]) L([x + d * s * 0.06, y - s * 0.02, x + d * s * 0.06, y - s * 0.4], 'rgba(40,10,50,.5)', 1); E(x + s * 0.1, y - s * 0.2, s * 0.025, s * 0.025, '#f2c232'); E(x, y - s * 0.38, s * 0.05, s * 0.05, '#ffe7a0'); star(x - s * 0.28, y - s * 0.5, s * 0.05, 4, 'rgba(255,240,170,.9)'); star(x + s * 0.3, y - s * 0.36, s * 0.04, 4, 'rgba(255,240,170,.8)'); break; }
    case 'globe': { R(x, y - s * 0.05, s * 0.36, s * 0.1, '#7a4a2a'); const gg = c.createRadialGradient(x - s * 0.08, y - s * 0.4, 1, x, y - s * 0.3, s * 0.26); gg.addColorStop(0, 'rgba(230,245,255,.75)'); gg.addColorStop(1, 'rgba(150,200,240,.45)'); c.fillStyle = gg; c.beginPath(); c.arc(x, y - s * 0.3, s * 0.24, 0, TAU); c.fill();
      E(x, y - s * 0.12, s * 0.15, s * 0.07, '#c47d48'); E(x, y - s * 0.16, s * 0.08, s * 0.05, '#c47d48'); E(x, y - s * 0.19, s * 0.02, s * 0.015, '#2a1a0e'); for (let i = 0; i < 12; i++) { const u = (hash(i, 7, 44) + performance.now() / 4000 * (0.3 + hash(i, 8, 44) * 0.4)) % 1; E(x + (hash(i, 9, 44) - 0.5) * s * 0.36, y - s * 0.5 + u * s * 0.36, s * 0.015, s * 0.015, '#fff'); } shine(x - s * 0.1, y - s * 0.4, s * 0.06); break; }
    case 'salsa': { R(x, y - s * 0.18, s * 0.3, s * 0.32, 'rgba(230,240,240,.55)'); R(x, y - s * 0.14, s * 0.26, s * 0.24, '#d8402c'); for (let i = 0; i < 6; i++) E(x + (hash(i, 1, 45) - 0.5) * s * 0.2, y - s * 0.14 + (hash(i, 2, 45) - 0.5) * s * 0.18, s * 0.025, s * 0.02, i % 2 ? '#7cb342' : '#f2d24a'); R(x, y - s * 0.36, s * 0.32, s * 0.07, '#2e7d32'); R(x, y - s * 0.17, s * 0.2, s * 0.08, '#f6eed8'); L([x - s * 0.06, y - s * 0.17, x + s * 0.06, y - s * 0.17], '#d8402c', 1); shine(x - s * 0.1, y - s * 0.22, s * 0.06); break; }
  }
}
