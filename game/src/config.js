// Emberwood — Survive the Hollow: tuning and constants.
// One clear job: every number the game balances on lives here, so a
// balance change never touches the rules, the drawing or the input.
'use strict';

var EW_VIEW_W = 1280;
var EW_VIEW_H = 720;
var EW_WORLD_W = 2600;
var EW_WORLD_H = 1800;

// One full day: 85s of daylight, 20s of dusk, 45s of night.
var EW_DAY_LENGTH = 150;
var EW_DAY_END = 85;
var EW_DUSK_END = 105;
var EW_DAY_START_HOUR = 8;

var EW_PLAYER_SPEED = 190;
var EW_PLAYER_RADIUS = 16;
var EW_GATHER_RANGE = 110;
var EW_SWING_SECONDS = 0.38;

var EW_HUNGER_DRAIN = 0.34; // per second: ~5 minutes from full to empty
var EW_HUNGER_EMPTY_DAMAGE = 2.5; // health per second while starving
var EW_HEALTH_MAX = 100;
var EW_HUNGER_MAX = 100;

var EW_CAMPFIRE_LIGHT = 270;
var EW_TORCH_LIGHT = 170;
var EW_LANTERN_LIGHT = 90;
var EW_WOLF_FIRE_DISTANCE = 285; // wolves hold outside campfire light
var EW_ALPHA_FIRE_DISTANCE = 225; // the alpha is bolder than the pack

var EW_GOAL_DAY = 5; // reach day 5 to master the Hollow

// Gathering yields: [normal, with stone axe].
var EW_YIELD = {
  tree: [2, 3],
  rock: [2, 3],
  bush: [3, 4],
  mushroom: [2, 3],
  fern: [2, 3],
};
var EW_NODE_HP = { tree: 3, rock: 3, bush: 2, mushroom: 1, fern: 1 };

var EW_RECIPES = [
  {
    id: 'campfire', key: '1', name: 'Campfire',
    cost: { wood: 5, stone: 3 },
    blurb: 'Light, warmth and safety. Wolves keep their distance.',
  },
  {
    id: 'shelter', key: '2', name: 'Lean-to',
    cost: { wood: 8, fiber: 4 },
    blurb: 'A roof of boughs. Heals you, halves wolf bites, sheds rain.',
  },
  {
    id: 'axe', key: '3', name: 'Stone Axe',
    cost: { wood: 2, stone: 2 },
    blurb: 'Chop twice as fast and take an extra yield from every node.',
  },
  {
    id: 'torch', key: '4', name: 'Torch',
    cost: { wood: 1, fiber: 1 },
    blurb: 'A pocket of light that follows you through the night.',
  },
  {
    id: 'meal', key: '5', name: 'Cooked Meal',
    cost: { berry: 2, mushroom: 1 },
    needsFire: true,
    blurb: 'Needs a campfire nearby. Restores 45 hunger, 10 health.',
  },
];

var EW_FOOD = {
  berry: { hunger: 12, health: 0 },
  mushroom: { hunger: 8, health: 2 },
  meal: { hunger: 45, health: 10 },
};

// Autumn ember palette: deep pine green, amber leaf, warm firelight.
var EW_COLORS = {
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
};
