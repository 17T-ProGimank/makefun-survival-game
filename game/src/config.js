/* Ashenvale — config.js
 * STYLE: one global object, `var AV_CONFIG = {...}`. Every other file
 * reads constants from AV_CONFIG (never re-declares them). All globals
 * and functions in this game carry the AV_ prefix.
 */
'use strict';

var AV_CONFIG = {
  // World
  WORLD_W: 2800,
  WORLD_H: 1900,
  SHOT_SEED: 2027,

  // Time: one in-game day = 144 in-game minutes = 150 real seconds.
  // Clock starts 06:00 day 1; 1 in-game minute = 10 clock minutes.
  // Dusk starts at time 100 (22:40), night at time 110 (00:20).
  DAY_MINUTES: 144,
  DAY_REAL_SECONDS: 150,
  DUSK_AT: 100,
  NIGHT_AT: 110,
  DAYS_TO_SURVIVE: 7,

  // Meters
  METER_MAX: 100,
  DAWN_HEAL: 10,

  // Player
  PLAYER_SPEED: 150,
  SWING_REACH: 70,

  // Meter drains (per real second)
  DRAIN_HUNGER: 0.9,
  DRAIN_THIRST: 1.1,
  DRAIN_WARMTH_NIGHT: 1.2,
  DRAIN_WARMTH_BLIZZARD: 1.1,
  DRAIN_WARMTH_RAIN: 0.5,
  REGEN_RATE: 1.2,
  SHELTER_HEAL_RATE: 0.8,
  FIRE_WARMTH_RATE: 6,
  CLEAR_DAY_WARMTH_RATE: 0.8,

  // Gathering
  GATHER_YIELD: 2,
  AXE_BONUS: 1,
  NODE_HP: { tree: 3, rock: 3, flint: 2, bush: 1, mushroom: 1, herb: 1, reed: 1, pond: Infinity },
  DRINK_RANGE: 90,
  FIRE_RANGE: 200,
  SHELTER_RANGE: 120,
  REPEL_RANGE: 90,

  // Key bindings
  KEYS: {
    up: ['KeyW', 'ArrowUp'],
    down: ['KeyS', 'ArrowDown'],
    left: ['KeyA', 'ArrowLeft'],
    right: ['KeyD', 'ArrowRight'],
    swing: ['KeyE'],
    eat: ['KeyQ'],
    drink: ['KeyF'],
    craft: ['KeyC'],
    build: ['KeyB'],
    pause: ['KeyP'],
    mute: ['KeyM']
  },

  // Biomes. Ember Flats is checked first (it overlaps the quadrants).
  BIOMES: [
    { id: 'ember',  name: 'Ember Flats',  rect: [1050, 700, 1750, 1200],
      ground: '#4a3f35', groundAlt: '#55463a', accent: '#d97b29', text: '#f2b544' },
    { id: 'pine',   name: 'Pinewood',     rect: [0, 0, 1400, 950],
      ground: '#2e4d2a', groundAlt: '#35592f', accent: '#7fb069', text: '#b7e39a' },
    { id: 'frost',  name: 'Frost Ridge',  rect: [1400, 0, 2800, 950],
      ground: '#8fa3ad', groundAlt: '#9db0ba', accent: '#e8f0f5', text: '#eaf4fb' },
    { id: 'mire',   name: 'Mire',         rect: [0, 950, 1400, 1900],
      ground: '#3a4a2f', groundAlt: '#425437', accent: '#6b8e5a', text: '#cfe3a8' },
    { id: 'hollow', name: 'Hollow Heart', rect: [1400, 950, 2800, 1900],
      ground: '#2a2138', groundAlt: '#322845', accent: '#9b7ede', text: '#d3c2f5' }
  ],

  // Deterministic world counts (seed 2027)
  COUNTS: {
    tree: 130, rock: 40, bush: 38, mushroom: 28, herb: 26, flint: 18,
    pond: 8, reed: 34, grass: 650, flower: 90, firefly: 40, dirt: 30
  },

  // Score weights
  SCORE: {
    perDay: 100, perGathered: 10, perCrafted: 25, perMeal: 15,
    perFish: 20, perWolfRepelled: 30, perBoarDodged: 15,
    perWispBanished: 20, perBearScared: 40, perMission: 25,
    victory: 500
  },

  // Missions (+25 score each)
  MISSIONS: [
    { id: 'fire',    name: 'First Fire — craft a campfire' },
    { id: 'roof',    name: 'Roof Over Your Head — build the lean-to' },
    { id: 'fed',     name: 'Fed and Watered — reach day 2 above 60 hunger & thirst' },
    { id: 'angler',  name: 'Angler of the Hollow — catch 3 fish' },
    { id: 'beacon',  name: 'Light the Beacon — light the rescue beacon' }
  ]
};
