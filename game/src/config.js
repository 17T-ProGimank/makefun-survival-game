'use strict';

// Emberwood — Survive the Hollow: shared constants.
// Every value here is part of the round-2 interface spec; builders B and C
// read the same spec, so do not rename or renumber anything in this file.

var EW_VIEW_W = 1280;
var EW_VIEW_H = 720;
var EW_WORLD_W = 2600;
var EW_WORLD_H = 1800;

// A day is 150 seconds of play. Day starts at 08:00; dusk begins at 85s
// (21:40 on the clock) and night at 105s.
var EW_DAY_LENGTH = 150;
var EW_DAY_END = 85;
var EW_DUSK_END = 105;
var EW_DAY_START_HOUR = 8;

// Player.
var EW_PLAYER_SPEED = 190;
var EW_PLAYER_RADIUS = 20;
var EW_GATHER_RANGE = 110;
var EW_SWING_SECONDS = 0.38;

// Survival.
var EW_HUNGER_DRAIN = 0.34;
var EW_HUNGER_EMPTY_DAMAGE = 2.5;
var EW_HEALTH_MAX = 100;
var EW_HUNGER_MAX = 100;

// Light and threat distances.
var EW_CAMPFIRE_LIGHT = 300;
var EW_TORCH_LIGHT = 200;
var EW_LANTERN_LIGHT = 90; // Unused; kept so the outline stays complete.
var EW_WOLF_FIRE_DISTANCE = 300;
var EW_ALPHA_FIRE_DISTANCE = 235;
var EW_WISP_FIRE_DISTANCE = 260;
var EW_WISP_TOUCH_DAMAGE = 6;

// Survive to the dawn of day 5 to win.
var EW_GOAL_DAY = 5;

// Yield per felled node: [without stone axe, with stone axe].
var EW_YIELD = {
  tree: [2, 3],
  rock: [2, 3],
  bush: [3, 4],
  mushroom: [2, 3],
  fern: [2, 3],
  herb: [2, 3]
};

// Swings to fell a node.
var EW_NODE_HP = {
  tree: 3,
  rock: 3,
  bush: 2,
  mushroom: 1,
  fern: 1,
  herb: 1
};

// Recipes, keyed 1-7 in HUD order. cost keys are inventory keys.
var EW_RECIPES = {
  1: { id: 1, kind: 'campfire', name: 'Campfire',
       cost: { wood: 5, stone: 3 },
       blurb: 'Light, warmth and safety. Wolves keep their distance.' },
  2: { id: 2, kind: 'shelter', name: 'Lean-to',
       cost: { wood: 8, fiber: 4 },
       blurb: 'A roof of boughs. Heals you, halves wolf bites, sheds rain.' },
  3: { id: 3, kind: 'axe', name: 'Stone Axe',
       cost: { wood: 2, stone: 2 },
       blurb: 'Chop twice as fast and take an extra yield from every node.' },
  4: { id: 4, kind: 'torch', name: 'Torch',
       cost: { wood: 1, fiber: 1 },
       blurb: 'A pocket of light that follows you through the night.' },
  5: { id: 5, kind: 'meal', name: 'Cooked Meal',
       cost: { berry: 2, mushroom: 1 }, needsFire: true,
       blurb: 'Needs a campfire nearby. Restores 45 hunger, 10 health.' },
  6: { id: 6, kind: 'spikes', name: 'Spike Trap',
       cost: { wood: 4, stone: 2 },
       blurb: 'Wooden spikes at your feet. A wolf that steps on them takes 25 damage.' },
  7: { id: 7, kind: 'salve', name: 'Healing Salve',
       cost: { herb: 2, berry: 1 },
       blurb: 'A poultice of herb and berry. Restores 30 health at once.' }
};

// Food values: {hunger, health} restored on eating.
var EW_FOOD = {
  berry: { hunger: 12, health: 0 },
  mushroom: { hunger: 8, health: 2 },
  meal: { hunger: 45, health: 10 },
  salve: { hunger: 0, health: 30 }
};

// Autumn-ember palette.
var EW_PALETTE = {
  grassA: '#4a7a3d',
  grassB: '#557f3a',
  grassC: '#3f6d38',
  dirt: '#7a5a38',
  dirtDark: '#6b4e2f',
  pond: '#3f7d8c',
  pondDeep: '#2f6470',
  trunk: '#5d4126',
  pine: '#2e5d33',
  pineDark: '#24492a',
  pineLight: '#3c7340',
  leafAmber: '#c98a2e',
  leafRed: '#a8542e',
  rock: '#8d8d94',
  rockDark: '#6e6e75',
  berry: '#c23b4e',
  mushroomCap: '#c65a3a',
  herbLeaf: '#7ec850',
  herbBloom: '#e8f5a8',
  fireCore: '#ffd76a',
  fireMid: '#ff9a3c',
  fireEdge: '#e85d26',
  nightSky: '#0b1026',
  duskSky: '#3a2a4d',
  playerCloak: '#7a4a2e',
  playerHood: '#5d3620',
  wolf: '#7d838e',
  wolfDark: '#5b606b',
  alpha: '#4a4a55',
  boar: '#6e4f35',
  wispCore: '#bfefff',
  wispGlow: '#6fd8ff'
};
