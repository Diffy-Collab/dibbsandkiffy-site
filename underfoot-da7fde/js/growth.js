// The humble start: in guided colonies the game opens with a queen and a couple of tools.
// New tools and screens appear as the colony grows, each with a one-line introduction, like gaining tools in Stardew Valley.
'use strict';
// id, where it lives (tool or side button), when it unlocks, what to tell the player
const UI_UNLOCKS = [
  ['room', 'tool', () => workers().length >= 1, 'Rooms', 'Paint chambers for the queen, eggs and food. Diggers clear them out.'],
  ['colony', 'side', () => workers().length >= 1, 'Colony', 'See your stores and customize your colony.'],
  ['erase', 'tool', () => workers().length >= 3, 'Erase', 'Take away marks and rooms you no longer want.'],
  ['trails', 'side', () => !!S.firstFood, 'Map views', 'See your ants\' scent trails, traffic, wet soil and danger.'],
  ['fill', 'tool', () => workers().length >= 5 || !!S.rain || S.stats.rainSurvived > 0, 'Wall', 'Pack soil into a block: stops floods and seals tunnels.'],
  ['flag', 'tool', () => S.ants.some(a => a.caste === 'soldier') || !!S.warned?.spider || !!S.warned?.raider, 'Rally', 'Send your soldiers to a spot.'],
  ['jobs', 'side', () => workers().length >= 10, 'Jobs', 'Choose how many workers forage, dig, nurse and haul.'],
  ['brush', 'tool', () => workers().length >= 10, 'Brush', 'Paint with a bigger brush.'],
  ['records', 'side', () => tierOf() >= 1, 'Records', 'Your tier, milestones, graphs, famous ants and curiosities.'],
  ['build', 'tool', () => tierOf() >= 2, 'Build', 'Gates, barricades, bridges, leaf nests and decorations.'],
  ['discover', 'side', () => tierOf() >= 2 || S.research >= 40, 'Discover', 'Spend research on new abilities.'],
  ['collect', 'side', () => tierOf() >= 1 && S.day >= 2, 'Seasons', 'Seasonal collections: gather what each season offers to restore and open parts of the world.'],
];
const SIDE_ID = { colony: 'bColony', jobs: 'bJobs', discover: 'bDisc', records: 'bRec', trails: 'bTrails', collect: 'bColl' };
const guided = () => S && S.cfg && S.cfg.guided && S.mode === 'sandbox';
function uiOK(id) { if (!guided()) return true; S.ui ||= {}; return !!S.ui[id]; }
// once a second: anything new to hand the player?
function growthTick() {
  if (!guided()) return;
  S.ui ||= {};
  let changed = false;
  for (const [id, kind, test, name, text] of UI_UNLOCKS) {
    if (S.ui[id] || !test()) continue;
    S.ui[id] = S.day + 1; changed = true;
    toast('New ' + (kind === 'tool' ? 'tool' : 'screen') + ': ' + name + '. ' + text, 'good');
    S.uiNew = { id, until: S.t + 25 };
  }
  if (changed) { buildTools(); refreshTools(); applySideGating(); }
}
function applySideGating() {
  for (const [id, el] of Object.entries(SIDE_ID)) { const b = $(el); if (!b) continue; b.classList.toggle('hidden', !uiOK(id)); b.classList.toggle('newpulse', !!(S.uiNew && S.uiNew.id === id && S.t < S.uiNew.until)); }
  for (const b of document.querySelectorAll('#tools .tool')) b.classList.toggle('newpulse', !!(S.uiNew && (S.uiNew.id === b.dataset.t || S.uiNew.id === 'land' && b.dataset.t === 'dig') && S.t < S.uiNew.until));
}
