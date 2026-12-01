/* Ashenvale — world.js
 * World creation (deterministic from seed), the per-frame world step
 * (clock, meters, dawn, game over), and regrowth used by events.
 * Builder B owns: gathering.js, crafting.js, building.js,
 * missions.js, enemies.js, weather.js, events.js, audio.js, shots.js.
 * This file only calls into builder B through typeof guards.
 */
'use strict';

// ---- biome lookup -------------------------------------------------------

function AV_biomeAt(x, y) {
  var bs = AV_CONFIG.BIOMES;
  for (var i = 0; i < bs.length; i++) {
    var r = bs[i].rect;
    if (x >= r[0] && x < r[2] && y >= r[1] && y < r[3]) return bs[i];
  }
  return bs[1]; // Pinewood fallback (should never happen)
}

function AV_biomeIdAt(x, y) {
  return AV_biomeAt(x, y).id;
}

// Random point inside a biome rect, with a margin from the edges.
function AV_pointInBiome(rng, biomeId, margin) {
  var b = null;
  for (var i = 0; i < AV_CONFIG.BIOMES.length; i++) {
    if (AV_CONFIG.BIOMES[i].id === biomeId) b = AV_CONFIG.BIOMES[i];
  }
  if (!b) b = AV_CONFIG.BIOMES[1];
  var r = b.rect, m = margin || 40;
  return {
    x: AV_rand(rng, r[0] + m, r[2] - m),
    y: AV_rand(rng, r[1] + m, r[3] - m)
  };
}

// ---- inventory ----------------------------------------------------------

function AV_newInv() {
  return {
    wood: 0, stone: 0, fiber: 0, flint: 0, berry: 0, mushroom: 0,
    herb: 0, fish: 0, meat: 0, hide: 0, coal: 0, meal: 0,
    cookedFish: 0, salve: 0, bandage: 0, torch: 0, lantern: 0,
    rod: 0, cloak: 0, rope: 0, waterskin: 0, axe: 0, knife: 0,
    spear: 0, snare: 0, spikes: 0, beacon: 0, flare: 0, jerky: 0,
    jam: 0, tea: 0, charm: 0, wall: 0, farmPlot: 0, rack: 0, tower: 0
  };
}

// ---- world creation -----------------------------------------------------

function AV_createWorld(seed) {
  var rng = AV_Mulberry32(seed);
  var C = AV_CONFIG.COUNTS;
  var world = {
    seed: seed,
    rng: rng,
    width: AV_CONFIG.WORLD_W,
    height: AV_CONFIG.WORLD_H,
    // Clock: time 0..143 in-game minutes; 0 = 06:00 day 1.
    day: 1,
    time: 0,
    timePlayed: 0,
    // Weather / events (weather.js and events.js drive these)
    weather: 'clear',
    weatherT: 25,
    eventT: 45,
    eventName: '',
    eventTimer: 0,
    fishRunT: 0,
    // Player
    player: { x: 1400, y: 950, dir: 1, moving: false, swingT: 0, swingX: 0, swingY: 0 },
    moveTarget: null,
    mouse: { x: 640, y: 360, wx: 1400, wy: 950 },
    keys: {},
    // Meters 0..100
    health: 100, hunger: 100, thirst: 100, warmth: 100,
    inv: AV_newInv(),
    // World contents
    resources: [],   // {kind, x, y, hp, maxHp}
    structures: [],  // {kind, x, y, lit, hp, charges}
    wolves: [], wisps: [], boars: [], bears: [],
    boss: null,      // Hollow Stag
    particles: [],   // {x, y, vx, vy, life, maxLife, color, size}
    floats: [],      // {x, y, text, life, color}
    grass: [],       // {x, y, biome}
    flowers: [],     // {x, y, color}
    fireflies: [],   // {x, y, phase}
    dirt: [],        // {x, y, r}
    // Score counters
    score: 0,
    gathered: 0, crafted: 0, mealsCooked: 0, fishCaught: 0,
    wolvesRepelled: 0, boarsDodged: 0, wispsBanished: 0, bearsScared: 0,
    missionsDone: 0,
    missions: AV_CONFIG.MISSIONS.map(function (m) {
      return { id: m.id, name: m.name, done: false };
    }),
    // Endgame
    beaconLit: false,
    victory: false,
    over: false,
    overReason: '',
    // UI state
    bookOpen: false,
    buildMode: false,
    buildSel: 'wall',
    paused: false,
    muted: false,
    toasts: [],       // {text, t}
    biomeName: 'Ember Flats',
    biomeBannerT: 0,
    hint: 'Gather wood and stone before dusk. Press C to open the craft book.'
  };

  AV_generateResources(world, rng);
  AV_generateDecor(world, rng);
  AV_placeBoss(world, rng);
  return world;
}

// ---- generation helpers -------------------------------------------------

function AV_addResource(world, kind, x, y) {
  var hp = AV_CONFIG.NODE_HP[kind];
  world.resources.push({ kind: kind, x: x, y: y, hp: hp, maxHp: hp });
}

function AV_scatter(world, rng, kind, count, biomeIds) {
  for (var i = 0; i < count; i++) {
    var biome = AV_pick(rng, biomeIds);
    var p = AV_pointInBiome(rng, biome, 50);
    AV_addResource(world, kind, p.x, p.y);
  }
}

function AV_generateResources(world, rng) {
  // Trees cluster in Pinewood with a few in the Mire and Hollow.
  AV_scatter(world, rng, 'tree', AV_CONFIG.COUNTS.tree,
    ['pine', 'pine', 'pine', 'pine', 'mire', 'hollow']);
  // Rocks cluster on Frost Ridge.
  AV_scatter(world, rng, 'rock', AV_CONFIG.COUNTS.rock,
    ['frost', 'frost', 'frost', 'ember', 'pine']);
  // Berry bushes: Pinewood and Mire.
  AV_scatter(world, rng, 'bush', AV_CONFIG.COUNTS.bush,
    ['pine', 'pine', 'mire', 'mire', 'hollow']);
  // Mushrooms: Hollow Heart.
  AV_scatter(world, rng, 'mushroom', AV_CONFIG.COUNTS.mushroom,
    ['hollow', 'hollow', 'hollow', 'pine']);
  // Herbs: Mire and Pinewood.
  AV_scatter(world, rng, 'herb', AV_CONFIG.COUNTS.herb,
    ['mire', 'mire', 'mire', 'pine']);
  // Flint: Ember Flats.
  AV_scatter(world, rng, 'flint', AV_CONFIG.COUNTS.flint,
    ['ember', 'ember', 'ember', 'frost']);
  // Ponds: Mire (they never run out).
  AV_scatter(world, rng, 'pond', AV_CONFIG.COUNTS.pond,
    ['mire', 'mire', 'mire', 'pine']);
  // Reeds: around the Mire ponds.
  AV_scatter(world, rng, 'reed', AV_CONFIG.COUNTS.reed,
    ['mire', 'mire', 'mire', 'hollow']);
}

function AV_generateDecor(world, rng) {
  var C = AV_CONFIG.COUNTS;
  var i, p, b;
  var biomeIds = ['pine', 'frost', 'mire', 'hollow', 'ember'];
  for (i = 0; i < C.grass; i++) {
    p = { x: AV_rand(rng, 30, world.width - 30), y: AV_rand(rng, 30, world.height - 30) };
    world.grass.push({ x: p.x, y: p.y, biome: AV_biomeIdAt(p.x, p.y) });
  }
  var flowerColors = ['#e86a8a', '#f2d15c', '#ffffff', '#c98ae8', '#f28c4a'];
  for (i = 0; i < C.flower; i++) {
    p = { x: AV_rand(rng, 30, world.width - 30), y: AV_rand(rng, 30, world.height - 30) };
    world.flowers.push({ x: p.x, y: p.y, color: AV_pick(rng, flowerColors) });
  }
  for (i = 0; i < C.firefly; i++) {
    b = AV_pick(rng, ['hollow', 'hollow', 'mire', 'pine']);
    p = AV_pointInBiome(rng, b, 60);
    world.fireflies.push({ x: p.x, y: p.y, phase: rng() * Math.PI * 2 });
  }
  for (i = 0; i < C.dirt; i++) {
    p = { x: AV_rand(rng, 60, world.width - 60), y: AV_rand(rng, 60, world.height - 60) };
    world.dirt.push({ x: p.x, y: p.y, r: AV_rand(rng, 18, 46) });
  }
}

// The Hollow Stag waits in its lair in the Hollow Heart (SE).
function AV_placeBoss(world, rng) {
  var p = AV_pointInBiome(rng, 'hollow', 120);
  world.boss = {
    kind: 'boss', x: p.x, y: p.y, hp: 120, maxHp: 120,
    speed: 60, state: 'idle', t: 0, telegraph: 0, cool: 0,
    tx: p.x, ty: p.y, awake: false
  };
}

// ---- regrowth (used by events.js) ---------------------------------------

function AV_growWorld(world) {
  var rng = world.rng;
  var i, p;
  for (i = 0; i < 6; i++) {
    p = AV_pointInBiome(rng, AV_pick(rng, ['pine', 'mire']), 50);
    AV_addResource(world, 'bush', p.x, p.y);
  }
  for (i = 0; i < 5; i++) {
    p = AV_pointInBiome(rng, AV_pick(rng, ['mire', 'pine']), 50);
    AV_addResource(world, 'herb', p.x, p.y);
  }
}

// ---- time helpers -------------------------------------------------------

function AV_isNight(world) {
  return world.time >= AV_CONFIG.NIGHT_AT;
}

function AV_isDusk(world) {
  return world.time >= AV_CONFIG.DUSK_AT && world.time < AV_CONFIG.NIGHT_AT;
}

// Clock string: time 0 = 06:00, each in-game minute = 10 clock minutes.
function AV_clockString(world) {
  var mins = 360 + Math.floor(world.time) * 10;
  var h = Math.floor(mins / 60) % 24;
  var m = mins % 60;
  return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
}

// ---- nearby-structure helpers -------------------------------------------

function AV_nearLitFire(world, range) {
  var p = world.player;
  for (var i = 0; i < world.structures.length; i++) {
    var s = world.structures[i];
    if ((s.kind === 'campfire' || s.kind === 'lantern') && s.lit) {
      var dx = s.x - p.x, dy = s.y - p.y;
      if (dx * dx + dy * dy < range * range) return true;
    }
  }
  return false;
}

function AV_nearShelter(world, range) {
  var p = world.player;
  for (var i = 0; i < world.structures.length; i++) {
    var s = world.structures[i];
    if (s.kind === 'leanto') {
      var dx = s.x - p.x, dy = s.y - p.y;
      if (dx * dx + dy * dy < range * range) return true;
    }
  }
  return false;
}

function AV_nearPond(world, range) {
  var p = world.player;
  for (var i = 0; i < world.resources.length; i++) {
    var r = world.resources[i];
    if (r.kind === 'pond') {
      var dx = r.x - p.x, dy = r.y - p.y;
      if (dx * dx + dy * dy < range * range) return true;
    }
  }
  return false;
}

// ---- toasts / floats -----------------------------------------------------

function AV_toast(world, text) {
  world.toasts.push({ text: text, t: 4 });
  if (world.toasts.length > 4) world.toasts.shift();
}

function AV_float(world, x, y, text, color) {
  world.floats.push({ x: x, y: y, text: text, life: 1.2, color: color || '#ffffff' });
}

// ---- score ---------------------------------------------------------------

function AV_computeScore(world) {
  var S = AV_CONFIG.SCORE;
  var s = S.perDay * world.day
    + S.perGathered * world.gathered
    + S.perCrafted * world.crafted
    + S.perMeal * world.mealsCooked
    + S.perFish * world.fishCaught
    + S.perWolfRepelled * world.wolvesRepelled
    + S.perBoarDodged * world.boarsDodged
    + S.perWispBanished * world.wispsBanished
    + S.perBearScared * world.bearsScared
    + S.perMission * world.missionsDone
    + (world.victory ? S.victory : 0);
  world.score = s;
  return s;
}

// ---- the per-frame step ---------------------------------------------------

function AV_stepWorld(world, dt) {
  if (world.over || world.paused) return;
  world.timePlayed += dt;

  // --- clock ---
  world.time += dt * AV_CONFIG.DAY_MINUTES / AV_CONFIG.DAY_REAL_SECONDS;
  if (world.time >= AV_CONFIG.DAY_MINUTES) {
    world.time -= AV_CONFIG.DAY_MINUTES;
    world.day += 1;
    world.health = AV_clamp(world.health + AV_CONFIG.DAWN_HEAL, 0, 100);
    world.wisps.length = 0; // wisps vanish at dawn
    AV_toast(world, 'Dawn of day ' + world.day + ' — you feel a little stronger. (+10 health)');
    if (typeof AV_onDawn === 'function') AV_onDawn(world);
    if (world.day > AV_CONFIG.DAYS_TO_SURVIVE && !world.beaconLit) {
      world.over = true;
      world.overReason = 'The seventh night passed and the beacon was never lit.';
      AV_computeScore(world);
      return;
    }
  }

  // --- biome banner ---
  var biome = AV_biomeAt(world.player.x, world.player.y);
  if (biome.name !== world.biomeName) {
    world.biomeName = biome.name;
    world.biomeBannerT = 3;
  }
  if (world.biomeBannerT > 0) world.biomeBannerT -= dt;

  // --- meters ---
  var night = AV_isNight(world);
  var dusk = AV_isDusk(world);
  var cold = night || dusk;
  var hasCloak = world.inv.cloak > 0;
  var hasTorch = world.inv.torch > 0;
  var nearFire = AV_nearLitFire(world, AV_CONFIG.FIRE_RANGE);
  var nearShelter = AV_nearShelter(world, AV_CONFIG.SHELTER_RANGE);

  world.hunger = AV_clamp(world.hunger - AV_CONFIG.DRAIN_HUNGER * dt, 0, 100);
  var thirstDrain = AV_CONFIG.DRAIN_THIRST;
  if (world.weather === 'rain') thirstDrain -= 0.5; // rain eases thirst
  world.thirst = AV_clamp(world.thirst - thirstDrain * dt, 0, 100);

  var warmthDrain = 0;
  if (cold) warmthDrain += AV_CONFIG.DRAIN_WARMTH_NIGHT;
  if (world.weather === 'blizzard') warmthDrain += AV_CONFIG.DRAIN_WARMTH_BLIZZARD;
  if (world.weather === 'rain') warmthDrain += AV_CONFIG.DRAIN_WARMTH_RAIN;
  if (hasTorch) warmthDrain = Math.max(0, warmthDrain - 0.5);
  if (hasCloak) warmthDrain *= 0.55;
  if (nearShelter && cold) warmthDrain *= 0.5;
  if (nearFire) {
    world.warmth = AV_clamp(world.warmth + AV_CONFIG.FIRE_WARMTH_RATE * dt, 0, 100);
  } else if (!cold && world.weather === 'clear') {
    world.warmth = AV_clamp(world.warmth + AV_CONFIG.CLEAR_DAY_WARMTH_RATE * dt, 0, 100);
  } else {
    world.warmth = AV_clamp(world.warmth - warmthDrain * dt, 0, 100);
  }

  // Starving / parched / freezing drains health; otherwise regen.
  if (world.hunger <= 0) world.health -= 2 * dt;
  if (world.thirst <= 0) world.health -= 2.5 * dt;
  if (world.warmth <= 0) world.health -= 2 * dt;
  if (world.hunger > 50 && world.thirst > 50 && world.warmth > 50) {
    world.health = AV_clamp(world.health + AV_CONFIG.REGEN_RATE * dt, 0, 100);
  }
  if (nearShelter && cold) {
    world.health = AV_clamp(world.health + AV_CONFIG.SHELTER_HEAL_RATE * dt, 0, 100);
  }
  world.health = AV_clamp(world.health, 0, 100);

  // --- timers ---
  if (world.fishRunT > 0) world.fishRunT -= dt;
  if (world.eventTimer > 0) world.eventTimer -= dt;
  for (var i = world.toasts.length - 1; i >= 0; i--) {
    world.toasts[i].t -= dt;
    if (world.toasts[i].t <= 0) world.toasts.splice(i, 1);
  }
  for (var j = world.floats.length - 1; j >= 0; j--) {
    world.floats[j].life -= dt;
    world.floats[j].y -= 24 * dt;
    if (world.floats[j].life <= 0) world.floats.splice(j, 1);
  }
  // Particles (builder B spawns them; step them here so they fade).
  for (var k = world.particles.length - 1; k >= 0; k--) {
    var pt = world.particles[k];
    pt.life -= dt;
    pt.x += (pt.vx || 0) * dt;
    pt.y += (pt.vy || 0) * dt;
    if (pt.life <= 0) world.particles.splice(k, 1);
  }
  if (world.player.swingT > 0) world.player.swingT -= dt;

  // --- builder B systems (guarded; game still runs without them) ---
  if (typeof AV_stepWeather === 'function') AV_stepWeather(world, dt);
  if (typeof AV_stepEvents === 'function') AV_stepEvents(world, dt);
  if (typeof AV_stepEnemies === 'function') AV_stepEnemies(world, dt);
  if (typeof AV_checkMissions === 'function') AV_checkMissions(world);

  // --- death / victory ---
  if (world.health <= 0) {
    world.over = true;
    world.overReason = 'Ash did not survive the wilds.';
    AV_computeScore(world);
    return;
  }
  if (world.victory) {
    world.over = true;
    world.overReason = 'victory';
    AV_computeScore(world);
    return;
  }
  AV_computeScore(world);
}
