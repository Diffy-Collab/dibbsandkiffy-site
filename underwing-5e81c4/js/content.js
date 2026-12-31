// content.js — everything the game knows: flowers, comb areas, jobs, upgrades, threats, facts, chapters and challenges.
'use strict';
const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
const SDAYS = 6, YDAYS = 24;                 // same calendar as Six Legs Marching: 6-day seasons, 24-day years

// ---------- flowers ----------
// art: which flower head to paint. from/to: days of the year in bloom. n: how sweet, p: how much pollen. col: honey color, pol: pollen color
const FLOWERS = [
  { k: 'snowdrop', n: 'Snowdrop', art: 52, hue: 0, from: 22, to: 25, s: 0.3, p: 0.5, h: 26, col: '#f3e3b0', pol: '#f08a24', land: 'wood', f: 'One of the first meals of the year. Its pollen is bright orange.' },
  { k: 'willow', n: 'Willow', art: 60, hue: 60, from: 0, to: 4, s: 0.5, p: 1, tree: 'willow', col: '#e8c258', pol: '#f3d437', land: 'wet', f: 'Willow catkins feed hives with fresh pollen when little else is open.' },
  { k: 'primrose', n: 'Primrose', art: 19, hue: 52, from: 0, to: 5, s: 0.4, p: 0.5, h: 22, col: '#f2dc8a', pol: '#efe08a', land: 'wood', f: 'A woodland flower that opens before the trees grow their leaves.' },
  { k: 'marigold', n: 'Marsh marigold', art: 34, hue: 48, from: 0, to: 5, s: 0.5, p: 0.7, h: 30, col: '#edc04a', pol: '#f2b021', land: 'wet', f: 'Grows with its feet in water at the edge of ponds.' },
  { k: 'dandelion', n: 'Dandelion', art: 6, hue: 50, from: 0, to: 9, s: 0.6, p: 0.9, h: 30, col: '#f0b323', pol: '#f59a1b', land: 'meadow', f: 'Not a weed to a bee. It helps hives grow fast in spring.' },
  { k: 'bluebell', n: 'Bluebell', art: 2, hue: 20, from: 2, to: 7, s: 0.6, p: 0.3, h: 40, col: '#e9d9a0', pol: '#cfd8c0', land: 'wood', f: 'Carpets the forest floor before the leaves shade it.' },
  { k: 'apple', n: 'Apple blossom', art: 61, hue: 340, from: 2, to: 6, s: 0.75, p: 0.6, tree: 'apple', col: '#e7b659', pol: '#e9e3a4', land: 'garden', f: 'Most apple trees need pollen from a different kind of apple to make fruit.' },
  { k: 'forget', n: 'Forget-me-not', art: 17, hue: 205, from: 2, to: 9, s: 0.45, p: 0.3, h: 26, col: '#eedb9b', pol: '#e8e2b8', land: 'wet', f: 'The yellow ring in the middle fades once the nectar is gone.' },
  { k: 'locust', n: 'Black locust', art: 62, hue: 60, from: 4, to: 7, s: 1, p: 0.25, tree: 'locust', col: '#f8efc9', pol: '#d8cfa0', land: 'wood', f: 'Sold as acacia honey: very pale, and slow to turn solid.' },
  { k: 'buttercup', n: 'Buttercup', art: 14, hue: 50, from: 4, to: 11, s: 0.25, p: 0.6, h: 34, col: '#f0c94a', pol: '#f4cc33', land: 'meadow', f: 'Shiny petals flash in the sun and warm the middle of the flower.' },
  { k: 'allium', n: 'Wild onion', art: 29, hue: 10, from: 5, to: 9, s: 0.7, p: 0.4, h: 52, col: '#dcae5a', pol: '#c9c48a', land: 'garden', f: 'Onion honey smells of onion at first. The smell fades as it ages.' },
  { k: 'clover', n: 'White clover', art: 5, hue: 220, from: 5, to: 13, s: 0.85, p: 0.6, h: 24, col: '#f4dd95', pol: '#a98554', land: 'meadow', f: 'Each clover head is a bundle of dozens of tiny flowers.' },
  { k: 'poppy', n: 'Poppy', art: 4, hue: 8, from: 6, to: 11, s: 0, p: 1, h: 44, col: '#d9a040', pol: '#3b3446', land: 'meadow', f: 'No nectar at all, but plenty of pollen, and it is nearly black.' },
  { k: 'cornflower', n: 'Cornflower', art: 9, hue: 222, from: 6, to: 11, s: 0.7, p: 0.4, h: 44, col: '#dfd07a', pol: '#dcdcd2', land: 'meadow', f: 'Once common in wheat fields, now mostly planted on purpose.' },
  { k: 'linden', n: 'Linden', art: 63, hue: 70, from: 7, to: 10, s: 1, p: 0.4, tree: 'linden', col: '#ead98c', pol: '#dbe08a', land: 'garden', f: 'On a warm evening you can hear a blooming linden hum with bees.' },
  { k: 'lavender', n: 'Lavender', art: 53, hue: 265, from: 7, to: 12, s: 0.9, p: 0.2, h: 38, col: '#efd9a6', pol: '#c98a4a', land: 'garden', f: 'Bees work lavender rows from the bottom of each spike to the top.' },
  { k: 'fireweed', n: 'Fireweed', art: 24, hue: 320, from: 7, to: 12, s: 0.95, p: 0.35, h: 58, col: '#fbf4dc', pol: '#6f9a9c', land: 'heath', f: 'First to grow back after a fire. Its pollen is blue-green.' },
  { k: 'milkweed', n: 'Milkweed', art: 27, hue: 340, from: 7, to: 11, s: 0.85, p: 0, h: 52, col: '#f0dfae', pol: '#e8d48a', land: 'meadow', f: 'Its pollen comes in sticky bags that can trap a honey bee\'s foot.' },
  { k: 'coneflower', n: 'Coneflower', art: 11, hue: 330, from: 7, to: 14, s: 0.5, p: 0.5, h: 50, col: '#d99a3c', pol: '#d9892a', land: 'garden', f: 'Rings of tiny flowers open from the outside of the cone inward.' },
  { k: 'sunflower', n: 'Sunflower', art: 3, hue: 44, from: 8, to: 14, s: 0.65, p: 0.9, h: 84, col: '#f5b81f', pol: '#f2a51a', land: 'meadow', f: 'One head can hold over a thousand small flowers.' },
  { k: 'thistle', n: 'Thistle', art: 28, hue: 290, from: 8, to: 14, s: 0.75, p: 0.5, h: 52, col: '#e6cf8c', pol: '#dfe0d8', land: 'heath', f: 'Prickly to a cow, generous to a bee.' },
  { k: 'heather', n: 'Heather', art: 54, hue: 320, from: 11, to: 16, s: 0.9, p: 0.4, h: 32, col: '#b5601d', pol: '#8f8f86', land: 'heath', f: 'Heather honey sets like jelly and turns runny when you stir it.' },
  { k: 'goldenrod', n: 'Goldenrod', art: 50, hue: 48, from: 12, to: 17, s: 0.8, p: 0.9, h: 56, col: '#d8931f', pol: '#efa51e', land: 'meadow', f: 'Hives smell like old socks while goldenrod honey ripens.' },
  { k: 'stonecrop', n: 'Stonecrop', art: 36, hue: 50, from: 12, to: 17, s: 0.65, p: 0.5, h: 24, col: '#dfb04c', pol: '#e2c23a', land: 'heath', f: 'Stores water in its fat leaves, so it blooms through dry spells.' },
  { k: 'aster', n: 'Aster', art: 12, hue: 10, from: 12, to: 18, s: 0.6, p: 0.7, h: 40, col: '#e2c489', pol: '#e8b52c', land: 'garden', f: 'One of the last big meals before the frost.' },
  { k: 'ivy', n: 'Ivy', art: 51, hue: 80, from: 14, to: 19, s: 0.75, p: 0.8, h: 40, col: '#ecdcb0', pol: '#d8a62a', land: 'wood', f: 'Ivy honey sets so hard in the comb that bees need water to eat it.' },
];
FLOWERS.forEach((f, i) => { f.i = i; });
const FI = Object.fromEntries(FLOWERS.map(f => [f.k, f.i]));
const HONEY_SETS = [
  ['First light', ['willow', 'primrose', 'marigold', 'dandelion'], 'Spring brood grows 4% faster', { brood: 1.04 }],
  ['Shade and stream', ['bluebell', 'forget', 'snowdrop'], 'Bees fly 3% faster', { fly: 1.03 }],
  ['Orchard and avenue', ['apple', 'locust', 'linden'], 'Nectar ripens 6% faster', { ripe: 1.06 }],
  ['High summer', ['clover', 'cornflower', 'lavender', 'milkweed', 'sunflower'], 'Foragers carry 4% more', { load: 1.04 }],
  ['Wild heath', ['fireweed', 'thistle', 'heather', 'stonecrop'], 'Guards hit 6% harder', { atk: 1.06 }],
  ['Garden wall', ['allium', 'coneflower', 'aster'], 'Wisdom you earn is 4% bigger', { wis: 1.04 }],
  ['Last call', ['goldenrod', 'ivy'], 'Bees eat 4% less', { eat: 0.96 }],
];

// ---------- comb areas ----------
const ZONES = [
  { k: 'brood', n: 'Nursery', tier: 0, col: '#e58f5a', d: 'The queen lays here. Keep it in the warm heart of the comb.', where: 'Close to the middle', real: 1 },
  { k: 'honey', n: 'Honey comb', tier: 0, col: '#f2b32c', d: 'Nectar dries into honey here. Best up high and around the edge, where it also keeps the nest warm.', where: 'High up or at the edge', real: 1 },
  { k: 'pollen', n: 'Pollen pantry', tier: 0, col: '#c9a63a', d: 'Packed pollen, the protein that babies need. Nurses walk less when it touches the nursery.', where: 'Right beside the nursery', real: 1 },
  { k: 'resin', n: 'Resin nook', tier: 2, col: '#9b4a22', d: 'Holds sticky tree resin for building jobs.', where: 'Near the door', real: 1 },
  { k: 'dance', n: 'Dance floor', tier: 2, col: '#d46fa0', d: 'Dances here bring more followers, so good flowers fill up faster.', where: 'Near the door', real: 1, max: 14 },
  { k: 'rest', n: 'Sleeping comb', tier: 3, col: '#6f8fd0', d: 'Tired and hurt bees sleep here. Bees live longer and heal faster.', where: 'Far from the door', real: 1, max: 24 },
  { k: 'dry', n: 'Drying loft', tier: 3, col: '#e6cf6a', d: 'Fanned hard: nectar ripens twice as fast.', where: 'In the top third', real: 1, max: 24 },
  { k: 'heat', n: 'Heater cells', tier: 4, col: '#e0563a', d: 'Bees crawl inside and shiver, warming the babies on every side.', where: 'Inside the nursery', real: 1, max: 14 },
  { k: 'drone', n: 'Drone comb', tier: 4, col: '#8f7a5a', d: 'Bigger cells for drones. A hive with drones raises better princesses.', where: 'At the edge of the comb', real: 1, max: 16 },
  { k: 'guard', n: 'Guard post', tier: 5, col: '#c23b3b', d: 'Guards wait here between fights. They hit harder and arrive sooner.', where: 'Near the door', real: 1, max: 12 },
  { k: 'royal', n: 'Princess cells', tier: 5, col: '#b98ad8', d: 'Long hanging cells where larvae fed on royal jelly become queens.', where: 'Low down or at the edge', real: 1, max: 4 },
  { k: 'court', n: 'Royal court', tier: 6, col: '#ffd76a', d: 'A polished room for the queen. She lays 15% faster.', where: 'In the middle', real: 0, max: 10 },
  { k: 'glow', n: 'Glow comb', tier: 7, col: '#7fe0c8', d: 'Lit by friendly glow-worms, so house bees work all night.', where: 'Anywhere', real: 0, max: 12 },
  { k: 'cellar', n: 'Golden cellar', tier: 8, col: '#b9771a', d: 'Capped honey slowly turns to gold here. Each full cell earns wisdom every day.', where: 'In the bottom third', real: 0, max: 18 },
];
const ZI = Object.fromEntries(ZONES.map((z, i) => [z.k, i + 1])), zoneOf = c => c.z ? ZONES[c.z - 1].k : '';

// ---------- jobs: bees move through them as they grow up ----------
const JOBS = [
  { k: 'clean', n: 'Cleaners', d: 'Scrub cells, carry out trash, groom off mites.', a: 0, b: 1.2 },
  { k: 'nurse', n: 'Nurses', d: 'Feed the babies and the queen.', a: 0.6, b: 3 },
  { k: 'build', n: 'Builders', d: 'Turn honey into wax and wax into comb.', a: 1.8, b: 4.2 },
  { k: 'keep', n: 'Keepers', d: 'Store nectar, fan it dry, cap the honey.', a: 2.2, b: 5 },
  { k: 'guard', n: 'Guards', d: 'Watch the door and fight.', a: 3, b: 7 },
  { k: 'forage', n: 'Foragers', d: 'Fetch nectar, pollen, water and resin.', a: 3.6, b: 99 },
];
const JI = Object.fromEntries(JOBS.map((j, i) => [j.k, i]));

// ---------- kinds of bee, homes, difficulty, queen traits ----------
const SPECIES = [
  { k: 'italian', n: 'Italian bee', lat: 'Apis mellifera ligustica', d: 'Golden and gentle. Big families, big appetites.', m: { lay: 1.12, eat: 1.08 }, c: ['#f0a92c', '#2a1a0e', '#e8b45a'] },
  { k: 'carni', n: 'Carniolan bee', lat: 'Apis mellifera carnica', d: 'Grey and thrifty. Grows fast in spring, eats little in winter.', m: { eat: 0.9, spring: 1.15 }, c: ['#8a6a48', '#1e1712', '#b8a78c'] },
  { k: 'dark', n: 'Dark forest bee', lat: 'Apis mellifera mellifera', d: 'Flies in cold and drizzle. Slower to grow.', m: { cold: 3, lay: 0.92, life: 1.08 }, c: ['#5a3a22', '#140d09', '#8a5f3a'] },
  { k: 'japan', n: 'Japanese honey bee', lat: 'Apis cerana japonica', d: 'Knows the heat ball from day one. Smaller loads.', m: { load: 0.92, ball: 1 }, c: ['#c98a3a', '#1a120c', '#a8804e'] },
  { k: 'giant', n: 'Giant honey bee', lat: 'Apis dorsata', d: 'Strong fighters that shimmer to scare wasps. Real ones nest in the open. Hard mode.', m: { atk: 1.35, shim: 1, eat: 1.15, lay: 0.95 }, c: ['#e08a1e', '#120b08', '#5a4028'] },
];
const SITES = [
  { k: 'oak', n: 'Old oak', d: 'A roomy, dry hollow at the edge of a meadow.', w: 1, h: 1, ins: 1, mix: { meadow: 4, wood: 2, wet: 1, garden: 1, heath: 1 } },
  { k: 'willow', n: 'Willow by the stream', d: 'Water at the door. A little damp and a little smaller.', w: 0.94, h: 0.92, ins: 0.92, wet: 1, mix: { wet: 4, meadow: 2, wood: 2, garden: 1, heath: 1 } },
  { k: 'chimney', n: 'Cottage chimney', d: 'Tall, narrow and warm, over a flower garden.', w: 0.76, h: 1.22, ins: 1.15, mix: { garden: 4, meadow: 3, wood: 1, wet: 1, heath: 1 } },
  { k: 'cliff', n: 'Cliff crack', d: 'Bears can\'t climb it. Cold wind, purple heath below.', w: 1.02, h: 0.9, ins: 0.86, nobear: 1, mix: { heath: 4, meadow: 2, wood: 2, wet: 1, garden: 1 } },
];
const DIFFS = [
  { k: 'relaxed', n: 'Relaxed', d: 'Kinder winters, gentler enemies', m: { eat: 0.85, foe: 0.7 } },
  { k: 'normal', n: 'Normal', d: 'The intended balance', m: {} },
  { k: 'hard', n: 'Hard', d: 'Hungry bees, fierce enemies', m: { eat: 1.12, foe: 1.35 } },
];
const TRAITS = [
  { k: 'fertile', n: 'Fertile', d: 'The queen lays 20% faster', m: { lay: 1.2 } },
  { k: 'swift', n: 'Swift', d: 'Bees fly 10% faster', m: { fly: 1.1 } },
  { k: 'gentle', n: 'Thrifty', d: 'Bees eat 10% less', m: { eat: 0.9 } },
  { k: 'brave', n: 'Brave', d: 'Guards hit 25% harder', m: { atk: 1.25 } },
  { k: 'clean', n: 'Tidy', d: 'Mites and moths do half the harm', m: { tidy: 0.5 } },
  { k: 'hardy', n: 'Hardy', d: 'Bees fly when it is 2 degrees colder', m: { cold: 2 } },
  { k: 'long', n: 'Long-lived', d: 'Bees live 12% longer', m: { life: 1.12 } },
  { k: 'crafty', n: 'Crafty', d: 'Comb goes up 25% faster', m: { build: 1.25 } },
];

// ---------- hive levels ----------
// need: [what, how much]. pop = bees, cells = comb built, honey = honey made so far, known = flower patches found
const TIERS = [
  { n: 'Newcomers', need: [], pic: 'cluster' },
  { n: 'First comb', need: [['cells', 45], ['honey', 8]], pic: 'comb' },
  { n: 'Little hive', need: [['pop', 38], ['known', 6]], pic: 'little' },
  { n: 'Growing hive', need: [['pop', 55], ['honey', 90], ['cells', 110]], pic: 'growing' },
  { n: 'Busy hive', need: [['pop', 75], ['known', 12], ['kinds', 3]], pic: 'busy' },
  { n: 'Strong hive', need: [['pop', 95], ['cells', 210], ['honey', 320]], pic: 'strong' },
  { n: 'Golden hive', need: [['honey', 650], ['kinds', 6], ['winters', 1]], pic: 'golden' },
  { n: 'Great hive', need: [['pop', 130], ['cells', 330], ['known', 20]], pic: 'great' },
  { n: 'Queen\'s realm', need: [['pop', 160], ['kinds', 10], ['jars', 4]], pic: 'realm' },
  { n: 'Bee city', need: [['pop', 200], ['honey', 2500], ['winters', 2]], pic: 'city' },
];
const NEEDN = { pop: 'Raise {n} bees', cells: 'Build {n} comb cells', honey: 'Make {n} honey', known: 'Find {n} flower patches', kinds: 'Make {n} kinds of honey', winters: 'Live through {n} winter', jars: 'Set aside {n} honey jars' };

// ---------- things to build with resin ----------
const WORKS = [
  { k: 'perch', n: 'Landing step', tier: 1, resin: 4, wax: 3, d: 'Bees land and hand over their load faster.', real: 0 },
  { k: 'varnish', n: 'Resin varnish', tier: 2, resin: 10, wax: 0, d: 'Coats the walls. Keeps sickness, mites and moths down.', real: 1 },
  { k: 'curtain', n: 'Wind curtain', tier: 2, resin: 7, wax: 4, d: 'Keeps cold and rain out of the door.', real: 1 },
  { k: 'shelf', n: 'Water shelf', tier: 3, resin: 6, wax: 6, d: 'Holds 12 drops of water for hot days.', real: 0 },
  { k: 'vent', n: 'Air vent', tier: 3, resin: 8, wax: 2, d: 'Honey dries 25% faster and heat waves are easier. It shuts itself in winter.', real: 0 },
  { k: 'moat', n: 'Sticky moat', tier: 4, resin: 12, wax: 0, d: 'A ring of resin around the door. Slows wasps, mice and moths.', real: 1 },
  { k: 'brace', n: 'Comb braces', tier: 5, resin: 14, wax: 10, d: 'Comb survives bear swipes and heat far better.', real: 1 },
  { k: 'garden', n: 'Doorstep garden', tier: 5, resin: 6, wax: 6, d: 'Bees tuck seeds into the soil below. A new flower patch right by the door.', real: 0 },
  { k: 'bell', n: 'Bluebell alarm', tier: 6, resin: 10, wax: 8, d: 'Rings when trouble is near. Warnings come a day sooner.', real: 0 },
  { k: 'lamp', n: 'Firefly lantern', tier: 7, resin: 14, wax: 10, d: 'Lights the way home. Bees fly an hour longer at dawn and dusk.', real: 0 },
];

// ---------- skills bought with wisdom ----------
const BRANCHES = ['Forage', 'Hive', 'Family', 'Defense'];
const UPGRADES = [
  { k: 'mark', b: 0, c: 30, n: 'Scent marks', d: 'Bees mark empty flowers and skip them. They fill up 25% faster.', real: 1 },
  { k: 'basket', b: 0, c: 55, n: 'Deep baskets', d: 'Each pollen trip carries 40% more.', real: 0 },
  { k: 'wing', b: 0, c: 90, n: 'Long-range wings', d: 'Bees fly 18% faster.', real: 0 },
  { k: 'early', b: 0, c: 130, n: 'Warm-up shiver', d: 'Foragers warm their wing muscles first and fly when it is 3 degrees colder.', real: 1 },
  { k: 'sun', b: 0, c: 200, n: 'Sun compass', d: 'Dances pull in twice as many followers.', real: 1 },
  { k: 'chain', b: 1, c: 30, n: 'Hanging chains', d: 'Builders link legs in a curtain and build 40% faster.', real: 1 },
  { k: 'bread', b: 1, c: 55, n: 'Bee bread', d: 'Pollen packed with honey goes 30% further.', real: 1 },
  { k: 'fan', b: 1, c: 90, n: 'Fanning lines', d: 'Nectar ripens 40% faster and heat waves are easier.', real: 1 },
  { k: 'thrift', b: 1, c: 130, n: 'Thin walls', d: 'Comb costs 30% less wax.', real: 0 },
  { k: 'tidy', b: 1, c: 200, n: 'Hygienic bees', d: 'Cleaners smell sick cells and clear out mites and moths twice as fast.', real: 1 },
  { k: 'snug', b: 2, c: 30, n: 'Snug blankets', d: 'Bees cover the nursery. The warm part of the comb is 15% wider.', real: 1 },
  { k: 'jelly', b: 2, c: 55, n: 'Rich royal jelly', d: 'The queen lays 15% faster.', real: 0 },
  { k: 'fat', b: 2, c: 90, n: 'Fat winter bees', d: 'Autumn babies grow plump and eat 25% less in winter.', real: 1 },
  { k: 'heater', b: 2, c: 130, n: 'Heater bees', d: 'Holding the nest warm costs half the honey.', real: 1 },
  { k: 'twin', b: 2, c: 220, n: 'Mother and daughter', d: 'A daughter queen lays beside her mother: 30% more eggs. Real, but rare.', real: 1 },
  { k: 'alarm', b: 3, c: 30, n: 'Banana alarm', d: 'The sting alarm scent smells like bananas. Defenders gather 40% faster.', real: 1 },
  { k: 'ball', b: 3, c: 70, n: 'Heat ball', d: 'Bees swarm a hornet and cook it. Needs 14 bees.', real: 1 },
  { k: 'shim', b: 3, c: 90, n: 'Shimmer wave', d: 'A ripple of bodies startles wasps and birds. They give up sooner.', real: 1 },
  { k: 'smooth', b: 3, c: 150, n: 'Smooth stingers', d: 'Bees survive stinging a bear or a mouse.', real: 0 },
  { k: 'night', b: 3, c: 200, n: 'Night watch', d: 'Guards see in the dark. Moths and mice rarely get in.', real: 0 },
];

// ---------- perks: pick 1 of 3 at each new hive level ----------
const PERKS = [
  ['fly', 'Tailwind', 'Bees fly 4% faster', 1.04], ['load', 'Bigger honey stomach', 'Loads are 5% bigger', 1.05], ['lay', 'Happy queen', 'The queen lays 5% faster', 1.05],
  ['eat', 'Light eaters', 'Bees eat 4% less', 0.96], ['brood', 'Busy cradle', 'Babies grow 5% faster', 1.05], ['atk', 'Sharp stings', 'Guards hit 6% harder', 1.06],
  ['build', 'Wax makers', 'Comb goes up 7% faster', 1.07], ['ripe', 'Dry breeze', 'Nectar ripens 7% faster', 1.07], ['life', 'Good sleepers', 'Bees live 4% longer', 1.04],
  ['wis', 'Curious bees', 'Wisdom you earn is 5% bigger', 1.05], ['warm', 'Cozy cluster', 'The warm part of the comb is 4% wider', 1.04], ['bloom', 'Flower friends', 'Your visits help the meadow 12% more', 1.12],
];
const HEIRLOOMS = [
  ['wax', 'A ball of old wax', 'Start each new hive with 20 wax'], ['jar', 'The founder\'s jar', 'Start each new hive with 25 more honey'], ['seed', 'A pouch of seeds', 'New meadows start with bigger patches'],
  ['map', 'Dance map', 'Six flower patches are known from the start'], ['crown', 'Pressed flower crown', 'Queens lay 6% faster, forever'], ['drum', 'War drum', 'Guards hit 10% harder, forever'],
  ['quilt', 'Moss quilt', 'Warm comb is 8% wider, forever'], ['book', 'The queen\'s diary', 'Wisdom is 10% bigger, forever'],
];

// ---------- threats ----------
const THREATS = {
  wasp: { n: 'Wasp raid', foe: 'wasp', s: [1, 2], combat: 1, tip: ['More guards', 'A narrow door', 'A sticky moat', 'A guard post'], d: 'Yellow jackets want honey and babies.' },
  hornet: { n: 'Hornet attack', foe: 'hornet', s: [1, 2], combat: 1, tip: ['The Heat ball skill', 'More guards', 'A narrow door', 'A guard post'], d: 'Each hornet is worth ten wasps. One bee can\'t win. A crowd can.' },
  robber: { n: 'Robber bees', foe: 'robber', s: [1, 2], combat: 1, tip: ['A narrow door', 'More guards', 'Capped honey'], d: 'A hungry hive next door is after your open nectar.' },
  bird: { n: 'Hungry kingbird', foe: 'bird', s: [0, 1], combat: 1, tip: ['Call foragers home', 'The Shimmer wave skill', 'More guards'], d: 'It snaps up foragers in the air near the door.' },
  moth: { n: 'Wax moths', foe: 'moth', s: [1, 2], combat: 1, tip: ['More cleaners', 'Resin varnish', 'A narrow door'], d: 'They sneak in at night and their grubs chew the comb.' },
  mouse: { n: 'House mouse', foe: 'mouse', s: [2], combat: 1, tip: ['A tiny door', 'A sticky moat', 'More guards'], d: 'It wants a warm nest, full of honey, for the winter.' },
  bear: { n: 'Black bear', foe: 'bear', s: [0, 2], combat: 1, boss: 1, tip: ['Sound the alarm', 'Comb braces', 'Lots of bees at home', 'The Smooth stingers skill'], d: 'It will rip the wall open. Sting its nose until it gives up.' },
  mite: { n: 'Mite outbreak', s: [1, 2], tip: ['More cleaners', 'The Hygienic bees skill', 'Resin varnish'], d: 'Tiny mites hide with the babies and weaken new bees.' },
  storm: { n: 'Thunderstorm', s: [0, 1, 2], tip: ['A wind curtain', 'Food in store'], d: 'Nobody flies. Rain washes nectar out of the flowers.' },
  heat: { n: 'Heat wave', s: [1], tip: ['A water shelf', 'An air vent', 'The Fanning lines skill'], d: 'Wax goes soft and babies overheat. Bees need water.' },
  cold: { n: 'Cold snap', s: [0, 2], tip: ['A wind curtain', 'Lots of bees at home', 'A compact nursery'], d: 'Bees must shiver to keep the nursery warm.' },
  dearth: { n: 'Dry spell', s: [1], tip: ['Honey in store', 'More patches found'], d: 'Flowers stop making nectar until it rains.' },
  winter: { n: 'Winter', s: [3], tip: ['Lots of honey', 'A big cluster of bees', 'A wind curtain', 'The Fat winter bees skill'], d: 'Six days without flowers. The whole hive lives on its honey.' },
};

// ---------- story events with a choice ----------
const EVENTS = [
  { k: 'bumble', s: [0, 1], pic: 'e:bumble', t: 'A soggy bumble bee', d: 'She is lost, wet and very polite. May she stay the night?', o: [['Let her in', '-3 honey, she shows you a flower patch', s => { useHoney(3); revealPatch(); }], ['Point her to the hedge', 'She thanks you. +4 wisdom', s => gainWis(4)]] },
  { k: 'drift', s: [0, 1, 2], pic: 'e:drift', t: 'Drifters at the door', d: 'Five bees from another hive have lost their way. They carry full loads.', o: [['Welcome them', '5 new foragers join', s => { for (let i = 0; i < 5; i++) addBee('w', 4 + R()); }], ['Take the loads, send them home', '+6 nectar', s => { for (let i = 0; i < 6; i++) storeNectar(pick(bloomIdx()), 1); }]] },
  { k: 'gnome', s: [0, 1, 2], pic: 'e:gnome', t: 'The garden gnome talks', d: '"I will trade you seeds for a story," he says. Or was it the wind?', o: [['Tell a story', '-8 wisdom, a new patch grows', s => { S.wis = Math.max(0, S.wis - 8); sproutPatch(); }], ['Say good day', '+2 wisdom', s => gainWis(2)]] },
  { k: 'glow', s: [1], pic: 'e:glow', t: 'A glow-worm choir', d: 'Little green lights gather under the entrance. They seem to be waiting for an audience.', o: [['Listen all night', 'Everyone sleeps well: bees feel a day younger', s => { for (const b of S.bees) if (b.k === 'w') b.age = Math.max(0, b.age - 1); }], ['Ask for a lamp', '+6 resin', s => { S.resin += 6; }]] },
  { k: 'orchard', s: [0], pic: 'e:orchard', t: 'The farmer\'s orchard', d: 'The apple trees are late. The farmer hopes for bees.', o: [['Send a team', '8 foragers are busy today. The meadow blooms better', s => { for (const p of S.patches) p.pol += 6; S.mood = Math.min(100, S.mood + 6); let n = 8; for (const b of S.bees) if (n && b.role === 5 && !b.out) { b.busy = S.t + DAY * 0.4; n--; } }], ['Stay home', 'Nothing changes', s => {}]] },
  { k: 'drum', s: [2], pic: 'e:drum', t: 'The drones are eating a lot', d: 'Autumn is here and the drones still want breakfast. In real hives the workers push them out.', o: [['Show them the door', 'Drones leave, bees eat less', s => { for (const b of S.bees) if (b.k === 'd') killBee(b, 'left'); }], ['One last feast', '-10 honey, spirits rise', s => { useHoney(10); S.mood = Math.min(100, S.mood + 15); }]] },
  { k: 'ice', s: [3], pic: 'e:ice', t: 'Icicles over the door', d: 'They sparkle, but they might seal the hive shut.', o: [['Chip them away', '3 brave bees catch a cold', s => { let n = 3; for (const b of S.bees) if (n && b.k === 'w') { b.hp *= 0.4; n--; } }], ['Wait for the sun', 'The air gets stale. Spirits drop', s => { S.mood = Math.max(0, S.mood - 10); }]] },
  { k: 'dream', s: [3], pic: 'e:dream', t: 'A long winter dream', d: 'The whole cluster hums one low note. What do they dream about?', o: [['Flowers', 'Next spring\'s patches grow bigger', s => { for (const p of S.patches) p.pol += 5; }], ['The old days', '+12 wisdom', s => gainWis(12)]] },
  { k: 'resin', s: [0, 1, 2], pic: 'e:resin', t: 'A wounded pine', d: 'Lightning split a pine nearby. Fresh resin is running down the bark.', o: [['Gather it', '+10 resin', s => { S.resin += 10; }], ['Patch the bark first', '+5 resin, +5 wisdom', s => { S.resin += 5; gainWis(5); }]] },
  { k: 'penguin', s: [3, 2], pic: 'e:penguin', t: 'Two penguins with a picnic', d: 'One wears green, one wears orange. They would love a little honey for their toast.', o: [['Share a jar', '-12 honey, +25 wisdom', s => { useHoney(12); gainWis(25); S.x.penguins = 1; }], ['Wave from the door', 'They wave back. Spirits rise', s => { S.mood = Math.min(100, S.mood + 8); }]] },
  { k: 'queenpipe', s: [0, 1], pic: 'e:pipe', t: 'The queen is singing', d: 'Queens really do sing. It is called piping: a long toot, then short ones.', o: [['Sing along', 'Everyone cheers up', s => { S.mood = Math.min(100, S.mood + 12); }], ['Write it down', '+6 wisdom', s => gainWis(6)]] },
  { k: 'kid', s: [1], pic: 'e:kid', t: 'A child with a saucer', d: 'She left a dish of water with pebbles for you to stand on.', o: [['Drink', '+10 water', s => { S.water += 10; }], ['Leave a thank-you dance', '+3 wisdom, spirits rise', s => { gainWis(3); S.mood = Math.min(100, S.mood + 6); }]] },
];

// ---------- things to find in the meadow ----------
const FINDS = [
  ['boot', 'Lost boot', 'Home to a very smug snail.'], ['skep', 'Straw skep', 'The basket hives people used before wooden boxes.'], ['gnome', 'Garden gnome', 'He has not blinked since 1974.'], ['can', 'Watering can', 'Drips just enough to drink.'],
  ['bike', 'Rusty bicycle', 'Bindweed is winning.'], ['bench', 'Wooden bench', 'Someone carved D + K on it.'], ['well', 'Wishing well', 'Eleven coins and one confused frog.'], ['kite', 'Tangled kite', 'It almost got away.'],
  ['scare', 'Scarecrow', 'The crows use him as a chair.'], ['hotel', 'Bee hotel', 'Your solitary cousins live here, one room each.'], ['whisk', 'Tiny whisk', 'Property of a certain penguin chef.'], ['timer', 'Tomato timer', 'Still ticking. Nobody knows why.'],
  ['stones', 'Old stone ring', 'Warm on cold mornings.'], ['plane', 'Toy airplane', 'Four wings, like you.'], ['mail', 'Crooked mailbox', 'Addressed to "Whoever hums".'], ['pengs', 'Two penguin statues', 'One in green, one in orange. They look like they are dancing.'],
];

// ---------- bee facts ----------
// [title, text, picture, real?, how you unlock it]
const FACTS = [
  ['One bee, one spoon', 'A worker makes about a twelfth of a teaspoon of honey in her whole life.', 'n:spoon', 1, 'start'],
  ['Four wings', 'Bees have four wings. Tiny hooks zip the front and back wings together in flight.', 'n:wings', 1, 'start'],
  ['All sisters', 'Every worker is a female. Drones are the males, and they can\'t sting.', 'n:sisters', 1, 'start'],
  ['Why six sides?', 'Hexagons fit together with no gaps and hold the most honey for the least wax.', 'n:hex', 1, 'cells:20'],
  ['Wax from the belly', 'Young bees sweat little flakes of wax from glands under the belly, then chew them soft.', 'n:wax', 1, 'cells:40'],
  ['Honey for wax', 'Making wax is expensive. Bees eat several pounds of honey to make one pound of it.', 'n:wax2', 1, 'cells:90'],
  ['21 days', 'Egg for 3 days, larva for 6, then 12 days behind a wax door. A worker is ready in 21 days.', 'n:brood', 1, 'born:1'],
  ['Jobs by age', 'A worker cleans first, then nurses, builds, stores and guards. The oldest bees fly for food.', 'n:jobs', 1, 'born:8'],
  ['Royal jelly', 'Every larva gets royal jelly at first. The one that keeps getting it becomes a queen.', 'n:jelly', 1, 'tier:5'],
  ['The waggle dance', 'The angle of the dance points to the flowers, measured from the sun. A longer waggle means farther away.', 'n:waggle', 1, 'dance:1'],
  ['Straight up is the sun', 'Comb hangs straight down in the dark. On it, "up" stands for "toward the sun".', 'n:sun', 1, 'dance:3'],
  ['The round dance', 'When flowers are very close, bees just run in little circles.', 'n:round', 1, 'dance:6'],
  ['Nectar to honey', 'Nectar is mostly water. Bees fan it with their wings until it is under a fifth water, then seal it.', 'n:fan', 1, 'honey:5'],
  ['Honey keeps', 'Sealed honey can stay good for a very long time. It is too dry and too sour for germs.', 'n:jar', 1, 'honey:60'],
  ['Bee bread', 'Bees pack pollen with honey and let it ferment. The result is called bee bread.', 'n:bread', 1, 'pollen:15'],
  ['Pollen baskets', 'Bees carry pollen in baskets on their back legs. Its color tells you the flower.', 'n:basket', 1, 'pollen:3'],
  ['Faithful to one flower', 'On one trip a honey bee sticks to one kind of flower. That is why she is such a good pollinator.', 'n:faith', 1, 'trips:80'],
  ['A warm nursery', 'Bees hold the nursery between about 33 and 36 degrees Celsius, summer and winter.', 'n:warm', 1, 'born:20'],
  ['Heater bees', 'Some bees crawl into empty cells and shiver, warming the babies on all sides.', 'n:heater', 1, 'tier:4'],
  ['Water carriers', 'On hot days bees spread drops of water and fan them. The hive cools as the water dries.', 'n:water', 1, 'water:4'],
  ['Resin glue', 'Bees collect tree resin to seal cracks. It is called propolis, and it slows down germs.', 'n:resin', 1, 'resin:3'],
  ['Wrapped mice', 'If a mouse dies in the hive, bees can\'t carry it out. They seal it in resin instead.', 'n:mouse', 1, 'beat:mouse'],
  ['The heat ball', 'Japanese honey bees surround a hornet with heat, around 46 degrees Celsius, and stale air. The bees can stand more heat than she can.', 'n:ball', 1, 'beat:hornet'],
  ['Barbed stinger', 'A worker\'s stinger has barbs. It stays in thick skin, so she dies after stinging a mammal.', 'n:sting', 1, 'beat:bear'],
  ['Banana warning', 'The alarm scent bees give off when they sting smells like bananas to us.', 'n:banana', 1, 'beat:wasp'],
  ['Robbing', 'Strong hives sometimes steal honey from weak ones, mostly when flowers are scarce.', 'n:rob', 1, 'beat:robber'],
  ['Wax moths', 'Wax moth caterpillars eat old comb and leave silk tunnels behind.', 'n:moth', 1, 'beat:moth'],
  ['Varroa mites', 'This mite came to our honey bees from an Asian cousin. It is one of their biggest problems today.', 'n:mite', 1, 'beat:mite'],
  ['The winter ball', 'In winter bees huddle around the queen and shiver. They take turns on the cold outside.', 'n:cluster', 1, 'season:3'],
  ['Winter bees', 'A summer bee lives about six weeks. A bee born in autumn can live for months.', 'n:winterbee', 1, 'season:2'],
  ['Clean flights', 'Bees hold it all winter. On the first warm day everyone rushes out to go.', 'n:flight', 1, 'winters:1'],
  ['Goodbye, drones', 'In autumn the workers push the drones out. Drones don\'t work, and winter honey is precious.', 'n:drone', 1, 'season:2b'],
  ['Swarming', 'When a hive gets crowded, the old queen leaves with about half the bees. That is how hives have babies.', 'n:swarm', 1, 'tier:6'],
  ['A vote by dancing', 'Scouts from a swarm dance for the best hollow. When enough agree on one, everybody goes.', 'n:vote', 1, 'dynasty:1'],
  ['The singing queen', 'A new queen toots, and princesses still in their cells quack back. It is called piping.', 'n:pipe', 1, 'princess:1'],
  ['Mating flights', 'A young queen flies out to meet drones high in the air, then lays eggs for years.', 'n:mating', 1, 'princess:1b'],
  ['Eggs by the thousand', 'At her peak a queen can lay over a thousand eggs a day.', 'n:queen', 1, 'pop:60'],
  ['Colors we can\'t see', 'Bees see ultraviolet light. Many petals have hidden landing marks. Red looks dark to them.', 'n:uv', 1, 'known:5'],
  ['Thank a bee', 'Many fruits, nuts and vegetables grow better, or only grow, when insects visit the flowers.', 'n:fruit', 1, 'bloom:1'],
  ['Twenty thousand kinds', 'There are about 20,000 kinds of bee. Most live alone and make no honey.', 'n:kinds', 1, 'find:hotel'],
  ['Straw hives', 'People kept bees in upside-down straw baskets called skeps for centuries.', 'n:skep', 1, 'find:skep'],
  ['Far flyers', 'Most foraging happens within a few miles, but bees have been tracked more than 6 miles from home.', 'n:far', 1, 'known:16'],
  ['Honey of one flower', 'If one flower rules the meadow, the honey tastes of it. Heather honey sets like jelly.', 'n:shelf', 1, 'kinds:2'],
  ['Glow comb', 'Storybook time: glow-worms do not light real hives. Real bees work in the dark, by touch and smell.', 'n:glow', 0, 'tier:7'],
  ['Golden cellar', 'Storybook time: honey doesn\'t turn to gold. It does get darker with age.', 'n:cellar', 0, 'tier:8'],
];

// ---------- campaign ----------
const CHAPTERS = [
  { t: 'A hollow of their own', pic: 'n:swarm', say: ['Hi! I\'m Dot. Our swarm flew all morning, and look: an empty oak.', 'We have a queen, two dozen sisters and full bellies. We need comb before anything else.'],
    goals: [['cells', 30, 'Build 30 comb cells'], ['zone:brood', 12, 'Mark 12 nursery cells'], ['zone:honey', 8, 'Mark 8 honey cells']], after: 'It smells like home already.' },
  { t: 'Read the dance', pic: 'n:waggle', say: ['Scouts are out looking for flowers. When one comes back dancing, watch her closely.', 'The dance is a map. Get it right and foragers find the spot faster.'],
    goals: [['read', 1, 'Read a dance correctly'], ['known', 5, 'Know 5 flower patches'], ['nectar', 15, 'Bring home 15 loads of nectar']], after: 'The first drops are drying.' },
  { t: 'Twenty-one days', pic: 'n:brood', say: ['The first eggs are in. Babies need warmth, honey and lots of pollen.', 'We are getting old, Your Majesty. The next sisters must be ready before we go.'],
    goals: [['born', 20, 'Raise 20 new bees'], ['zone:pollen', 5, 'Mark 5 pollen cells'], ['pop', 40, 'Reach 40 bees']], after: 'Fuzzy little faces everywhere.' },
  { t: 'Gold in the walls', pic: 'n:jar', say: ['Summer is short. Winter is six days with no flowers at all.', 'Fill the comb. Cap it. Then fill some more.'],
    goals: [['honey', 150, 'Make 150 honey'], ['kinds', 2, 'Make 2 kinds of honey'], ['pop', 60, 'Reach 60 bees']], after: 'The walls glow when the sun comes in.' },
  { t: 'Yellow jackets', pic: 't:wasp', say: ['Bad news from the door. Wasps have smelled our honey.', 'Post guards, make the door smaller, and sound the alarm if it gets rough.'], spawn: 'wasp',
    goals: [['beat:wasp', 1, 'Drive off the wasp raid'], ['role:guard', 5, 'Have 5 guards']], after: 'They won\'t forget that door.' },
  { t: 'The long quiet', pic: 'n:cluster', say: ['The last asters are fading. Look at the stores and count.', 'When the snow comes we huddle, shiver and wait for each other.'],
    goals: [['stock', 90, 'Have 90 honey in store'], ['winters', 1, 'Live through the winter']], after: 'Snowdrops! Snowdrops by the wall!' },
  { t: 'Something big', pic: 't:bear', say: ['The ground shook last night. There are claw marks on the bark.', 'It is a bear. We can\'t beat it. We can make it very sorry.'], spawn: 'bear',
    goals: [['beat:bear', 1, 'Make the bear give up'], ['tier', 5, 'Reach Strong hive']], after: 'My stinger hand is still shaking.' },
  { t: 'Half of everything', pic: 'n:vote', say: ['Listen: a princess is singing in her cell. The hive is full, and it is time.', 'The old queen leaves with half of us. That is how a hive has a daughter.'],
    goals: [['zoneb:royal', 1, 'Build a princess cell'], ['princess', 1, 'Raise a princess'], ['dynasty', 1, 'Send out a swarm']], after: 'Listen to them hum. There goes home. Here comes home.' },
];

// ---------- challenges ----------
const CHALLENGES = [
  { k: 'rush', n: 'Honey rush', pic: 'n:jar', d: 'The linden trees are blooming. Make as much honey as you can in 3 days.', day: 7, days: 3, bees: 60, score: 'honeyMade', unit: 'honey', stars: [30, 48, 65], cells: 170 },
  { k: 'cold', n: 'Frost at the door', pic: 'n:cluster', d: 'Late autumn, thin stores. Keep as many bees alive as you can until day 5.', day: 17, days: 5, bees: 70, honey: 72, score: 'pop', unit: 'bees', stars: [25, 38, 48], cells: 120 },
  { k: 'wasps', n: 'Hold the door', pic: 't:wasp', d: 'Four wasp raids in three days, each one bigger.', day: 9, days: 3, bees: 60, honey: 60, script: [['wasp', 0.4, 1], ['wasp', 1, 3], ['wasp', 1.7, 5], ['wasp', 2.4, 7]], score: 'pop', unit: 'bees', stars: [38, 60, 78], cells: 130 },
  { k: 'nursery', n: 'Baby boom', pic: 'n:brood', d: 'Raise as many babies as you can in 5 spring days.', day: 1, days: 5, bees: 34, honey: 40, score: 'born', unit: 'babies', stars: [30, 44, 56], cells: 60 },
  { k: 'comb', n: 'Wax and wonder', pic: 'n:hex', d: 'Start with one row of comb. Build all you can in 3 days.', day: 6, days: 3, bees: 60, honey: 60, score: 'built', unit: 'cells', stars: [30, 45, 60], cells: 14 },
  { k: 'dry', n: 'Not a drop', pic: 'n:water', d: 'A dry summer with little nectar. Finish with as much honey as you can after 4 days.', day: 7, days: 4, bees: 60, honey: 70, dry: 1, score: 'stock', unit: 'honey', stars: [50, 75, 100], cells: 130 },
  { k: 'hornet', n: 'The heat ball', pic: 'n:ball', d: 'Hornets come three times. Cook them.', day: 10, days: 2.5, bees: 70, honey: 60, script: [['hornet', 0.4, 1], ['hornet', 1.1, 2], ['hornet', 1.8, 3]], up: ['ball'], score: 'pop', unit: 'bees', stars: [36, 65, 88], cells: 130 },
  { k: 'dance', n: 'Dance school', pic: 'n:waggle', d: 'Ten dances, each quicker than the last. How many can you read?', quiz: 10, unit: 'dances', stars: [5, 7, 9] },
];

// ---------- goals for a day and a season ----------
const DAILY = [
  ['nectar', [12, 25, 45], 'Bring home {n} loads of nectar', [0, 1, 2]], ['pollenIn', [6, 12, 20], 'Bring home {n} loads of pollen', [0, 1, 2]], ['born', [4, 8, 14], 'Raise {n} babies', [0, 1]],
  ['built', [10, 18, 24], 'Build {n} cells', [0, 1, 2]], ['capped', [3, 6, 10], 'Cap {n} honey cells', [1, 2]], ['read', [1, 1, 2], 'Read {n} dance right', [0, 1, 2]], ['waterIn', [3, 5, 8], 'Fetch {n} drops of water', [1]], ['resinIn', [2, 4, 6], 'Fetch {n} lumps of resin', [0, 1, 2]],
];
const SEASONAL = [
  [['born', 30, 'Raise 30 babies'], ['known+', 3, 'Find 3 new patches'], ['built', 50, 'Build 50 cells']],
  [['honeyMade', 120, 'Make 120 honey'], ['kinds+', 1, 'Make a new kind of honey'], ['pollenIn', 50, 'Bring home 50 pollen']],
  [['honeyMade', 80, 'Make 80 honey'], ['resinIn', 6, 'Fetch 6 resin'], ['threats', 1, 'See off a threat']],
  [['days', 6, 'Reach spring'], ['event', 1, 'Answer a winter visitor']],
];
const MILESTONES = [
  ['born', 10, 'First ten', 5], ['born', 100, 'A hundred sisters', 15], ['born', 500, 'Five hundred sisters', 40], ['trips', 100, '100 flights', 5], ['trips', 1000, '1,000 flights', 20], ['trips', 5000, '5,000 flights', 50],
  ['honeyMade', 100, 'First hundred honey', 10], ['honeyMade', 1000, 'A thousand honey', 30], ['kinds', 3, 'Three flavors', 10], ['kinds', 8, 'Eight flavors', 25], ['kinds', 15, 'Fifteen flavors', 50],
  ['read', 3, 'Dance student', 8], ['read', 12, 'Dance teacher', 25], ['threats', 3, 'Safe door', 10], ['threats', 12, 'Fortress', 35], ['winters', 1, 'First winter', 20], ['winters', 3, 'Three winters', 40],
  ['finds', 5, 'Curious scouts', 10], ['finds', 16, 'Seen it all', 40], ['bloomed', 5, 'Green thumb', 15], ['bloomed', 20, 'Meadow maker', 40], ['jars', 3, 'Full shelf', 15], ['dynasty', 1, 'A daughter hive', 60], ['dynasty', 3, 'A dynasty', 120],
];
if (typeof module !== 'undefined') module.exports = {};
