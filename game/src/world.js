// Emberwood: the world and its rules, with no drawing and no browser in
// it. It owns the state (player, resources, structures, creatures, time,
// hunger, health, score), grows the Hollow from a seed, and advances one
// fixed step. Screens and sound live elsewhere; step() returns what
// happened as bit flags so the caller can react.
'use strict';

var EW_EVENT_GATHER = 1;
var EW_EVENT_CRAFT = 2;
var EW_EVENT_HURT = 4;
var EW_EVENT_EAT = 8;
var EW_EVENT_DAWN = 16;
var EW_EVENT_DUSK = 32;
var EW_EVENT_OVER = 64;
var EW_EVENT_WOLF_GONE = 128;

/** Fresh world state for a seed. Nothing here allocates after this returns. */
function ewCreateWorld(seed) {
  var world = {
    seed: seed,
    rng: ewMulberry32(seed),
    day: 1,
    time: 0, // seconds into the current day (0..EW_DAY_LENGTH)
    weather: 'clear',
    weatherTimer: 0,
    health: EW_HEALTH_MAX,
    hunger: EW_HUNGER_MAX,
    score: 0,
    gathered: 0,
    craftedCount: 0,
    mealsCooked: 0,
    wolvesRepelled: 0,
    boarsDodged: 0,
    chops: 0,
    over: false,
    overReason: '',
    elapsed: 0,
    dawnCount: 0,
    player: {
      x: EW_WORLD_W / 2, y: EW_WORLD_H / 2,
      tx: EW_WORLD_W / 2, ty: EW_WORLD_H / 2, // click-to-move target
      movingToClick: false,
      dirX: 0, dirY: 1, // facing, for the swing and the build spot
      swing: 0, swingTarget: null, swingKind: '',
      axe: false, torch: false,
      hurtFlash: 0, walkPhase: 0,
    },
    inv: { wood: 0, stone: 0, fiber: 0, berry: 0, mushroom: 0, meal: 0, torch: 0 },
    resources: [],
    structures: [],
    wolves: [],
    boars: [],
    particles: [],
    floats: [],
    fireflies: [],
    grassTufts: [],
    dirtPatches: [],
    pond: { x: EW_WORLD_W * 0.24, y: EW_WORLD_H * 0.72, rx: 210, ry: 130 },
    hint: '',
    hintTimer: 0,
    duskWarned: false,
  };
  ewGrowWorld(world);
  ewSetHint(world, 'Gather wood and stone — build a campfire before nightfall.', 999);
  return world;
}

/** Grow trees, rocks, bushes, mushrooms and ferns from the world's seed. */
function ewGrowWorld(world) {
  var rng = world.rng;
  var i, x, y, kind, clear = 500;
  var cx = EW_WORLD_W / 2, cy = EW_WORLD_H / 2;
  function farFromCamp(nx, ny) {
    return ewDist(nx, ny, cx, cy) > clear;
  }
  function farFromPond(nx, ny) {
    return ewDist(nx, ny, world.pond.x, world.pond.y) / 1 > 260 &&
      Math.abs(nx - world.pond.x) / 230 + Math.abs(ny - world.pond.y) / 150 > 1.15;
  }
  function spot() {
    for (var tries = 0; tries < 40; tries += 1) {
      x = ewRand(rng, 90, EW_WORLD_W - 90);
      y = ewRand(rng, 90, EW_WORLD_H - 90);
      if (farFromCamp(x, y) && farFromPond(x, y)) return { x: x, y: y };
    }
    return { x: x, y: y };
  }
  function add(kind, count) {
    for (i = 0; i < count; i += 1) {
      var s = spot();
      world.resources.push({
        kind: kind, x: s.x, y: s.y,
        hp: EW_NODE_HP[kind], maxHp: EW_NODE_HP[kind],
        phase: rng() * Math.PI * 2, alive: true,
      });
    }
  }
  add('tree', 88);
  add('rock', 30);
  add('bush', 30);
  add('mushroom', 22);
  add('fern', 26);
  for (i = 0; i < 420; i += 1) {
    world.grassTufts.push({ x: ewRand(rng, 30, EW_WORLD_W - 30), y: ewRand(rng, 30, EW_WORLD_H - 30), phase: rng() * 6.28, tall: ewRand(rng, 4, 9) });
  }
  for (i = 0; i < 26; i += 1) {
    world.dirtPatches.push({ x: ewRand(rng, 120, EW_WORLD_W - 120), y: ewRand(rng, 120, EW_WORLD_H - 120), rx: ewRand(rng, 40, 130), ry: ewRand(rng, 24, 60), rot: ewRand(rng, 0, 3.14) });
  }
  for (i = 0; i < 40; i += 1) {
    world.fireflies.push({ x: ewRand(rng, 0, EW_WORLD_W), y: ewRand(rng, 0, EW_WORLD_H), phase: rng() * 6.28, speed: ewRand(rng, 0.3, 0.9) });
  }
  // Two thornboars roam the Hollow by day.
  ewSpawnBoar(world, ewRand(rng, 300, EW_WORLD_W - 300), ewRand(rng, 300, EW_WORLD_H - 300));
  ewSpawnBoar(world, ewRand(rng, 300, EW_WORLD_W - 300), ewRand(rng, 300, EW_WORLD_H - 300));
}

/** Reset the world to a fresh Hollow with the same seed. */
function ewResetWorld(world) {
  var fresh = ewCreateWorld(world.seed);
  var key;
  for (key in fresh) world[key] = fresh[key];
}

/** 0 = deep night, 1 = full daylight. */
function ewLightLevel(world) {
  var t = world.time;
  if (t < EW_DAY_END) return 1;
  if (t < EW_DUSK_END) return 1 - ((t - EW_DAY_END) / (EW_DUSK_END - EW_DAY_END)) * 0.88;
  if (t < EW_DAY_LENGTH - 10) return 0.12;
  return 0.12 + ((t - (EW_DAY_LENGTH - 10)) / 10) * 0.5;
}

function ewIsNight(world) { return world.time >= EW_DUSK_END; }
function ewIsDusk(world) { return world.time >= EW_DAY_END && world.time < EW_DUSK_END; }

/** Clock text for the HUD, e.g. "Day 2 · 21:40". */
function ewClockText(world) {
  var hours = EW_DAY_START_HOUR + (world.time / EW_DAY_LENGTH) * 16;
  var h = Math.floor(hours) % 24;
  var m = Math.floor((hours - Math.floor(hours)) * 60);
  return 'Day ' + world.day + ' · ' + (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
}

/** Current score: days are worth the most, then craft, then gathering. */
function ewScore(world) {
  return (world.day - 1) * 100 + world.gathered * 2 + world.craftedCount * 25 +
    world.wolvesRepelled * 15 + world.mealsCooked * 10;
}

function ewSetHint(world, text, seconds) {
  world.hint = text;
  world.hintTimer = seconds;
}

function ewAddFloat(world, x, y, text, color) {
  world.floats.push({ x: x, y: y, text: text, color: color || '#ffe9a8', life: 1.4, maxLife: 1.4 });
}

function ewBurst(world, x, y, count, color, speed) {
  for (var i = 0; i < count; i += 1) {
    var a = world.rng() * Math.PI * 2;
    var s = ewRand(world.rng, speed * 0.3, speed);
    world.particles.push({
      x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 20,
      life: ewRand(world.rng, 0.4, 0.9), maxLife: 0.9,
      color: color, size: ewRand(world.rng, 2, 4.5), kind: 'spark',
    });
  }
}

/** Nearest living resource to a point, within range, or null. */
function ewNearestResource(world, x, y, range) {
  var best = null, bestD = range;
  for (var i = 0; i < world.resources.length; i += 1) {
    var r = world.resources[i];
    if (!r.alive) continue;
    var d = ewDist(x, y, r.x, r.y);
    if (d < bestD) { bestD = d; best = r; }
  }
  return best;
}

function ewNearestCampfire(world, x, y, range) {
  for (var i = 0; i < world.structures.length; i += 1) {
    var s = world.structures[i];
    if (s.kind === 'campfire' && ewDist(x, y, s.x, s.y) <= range) return s;
  }
  return null;
}

function ewNearestShelter(world, x, y, range) {
  for (var i = 0; i < world.structures.length; i += 1) {
    var s = world.structures[i];
    if (s.kind === 'shelter' && ewDist(x, y, s.x, s.y) <= range) return s;
  }
  return null;
}

/** Advance the world one fixed step. Returns event flags. */
function ewStepWorld(world, dt) {
  var events = 0;
  if (world.over) return events;
  world.elapsed += dt;
  var prevTime = world.time;
  world.time += dt;

  // Dusk warning: the moment daylight starts to fail.
  if (!world.duskWarned && world.time >= EW_DAY_END - 12) {
    world.duskWarned = true;
    events |= EW_EVENT_DUSK;
    ewSetHint(world, 'Dusk is coming — get back to your campfire.', 6);
  }
  // Nightfall: the pack comes out.
  if (prevTime < EW_DUSK_END && world.time >= EW_DUSK_END) {
    ewSpawnNightWolves(world);
    ewSetHint(world, 'Night falls. The gloomwolves are hunting — stay in the firelight.', 7);
  }
  // Dawn: a new day, wolves flee, the Hollow regrows.
  if (world.time >= EW_DAY_LENGTH) {
    world.time -= EW_DAY_LENGTH;
    world.day += 1;
    world.dawnCount += 1;
    world.duskWarned = false;
    events |= EW_EVENT_DAWN;
    ewDawnRegrowth(world);
    ewSetHint(world, 'Day ' + world.day + ' dawns. You survived the night.', 6);
  }

  // Hunger and health.
  world.hunger = Math.max(0, world.hunger - EW_HUNGER_DRAIN * dt);
  var nearFire = ewNearestCampfire(world, world.player.x, world.player.y, EW_CAMPFIRE_LIGHT * 0.9);
  var inShelter = ewNearestShelter(world, world.player.x, world.player.y, 130);
  if (world.hunger <= 0) {
    world.health -= EW_HUNGER_EMPTY_DAMAGE * dt;
  } else if (world.hunger > 25) {
    if (inShelter) world.health = Math.min(EW_HEALTH_MAX, world.health + 2.2 * dt);
    else if (nearFire) world.health = Math.min(EW_HEALTH_MAX, world.health + 1.2 * dt);
  }
  if (world.player.hurtFlash > 0) world.player.hurtFlash -= dt;

  // Weather drifts: rain comes and goes, fog rolls in at dawn and dusk.
  world.weatherTimer -= dt;
  if (world.weatherTimer <= 0) {
    var roll = world.rng();
    world.weather = roll < 0.62 ? 'clear' : roll < 0.82 ? 'rain' : 'fog';
    world.weatherTimer = ewRand(world.rng, 25, 60);
  }

  ewUpdateWolves(world, dt);
  ewUpdateBoars(world, dt);
  ewUpdateParticles(world, dt);

  if (world.hintTimer > 0) world.hintTimer -= dt;
  world.score = ewScore(world);

  if (world.health <= 0) {
    world.health = 0;
    world.over = true;
    world.overReason = world.hunger <= 0
      ? 'Starved in the dark — the Hollow keeps what it catches.'
      : 'The Hollow claims another wanderer.';
    events |= EW_EVENT_OVER;
  }
  return events;
}

/** Dawn: wolves are counted repelled, dead nodes regrow, weather re-rolls. */
function ewDawnRegrowth(world) {
  var repelled = 0;
  for (var i = world.wolves.length - 1; i >= 0; i -= 1) {
    if (world.wolves[i].state !== 'gone') repelled += 1;
    world.wolves.splice(i, 1);
  }
  world.wolvesRepelled += repelled;
  for (var j = 0; j < world.resources.length; j += 1) {
    var r = world.resources[j];
    if (!r.alive && world.rng() < 0.6) {
      r.alive = true;
      r.hp = r.maxHp;
    }
  }
  world.weather = world.rng() < 0.7 ? 'clear' : 'fog';
  world.weatherTimer = ewRand(world.rng, 30, 60);
}

function ewUpdateParticles(world, dt) {
  var i, p;
  for (i = world.particles.length - 1; i >= 0; i -= 1) {
    p = world.particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 30 * dt;
    if (p.life <= 0) world.particles.splice(i, 1);
  }
  for (i = world.floats.length - 1; i >= 0; i -= 1) {
    var f = world.floats[i];
    f.life -= dt;
    f.y -= 26 * dt;
    if (f.life <= 0) world.floats.splice(i, 1);
  }
  // Campfire embers rise while a fire burns.
  for (i = 0; i < world.structures.length; i += 1) {
    var s = world.structures[i];
    if (s.kind === 'campfire' && world.rng() < dt * 14) {
      world.particles.push({
        x: s.x + ewRand(world.rng, -8, 8), y: s.y - 6,
        vx: ewRand(world.rng, -6, 6), vy: ewRand(world.rng, -46, -26),
        life: ewRand(world.rng, 0.5, 1.1), maxLife: 1.1,
        color: ewPick(world.rng, ['#ffd76a', '#ff9a3c', '#e85d26']),
        size: ewRand(world.rng, 1.5, 3.5), kind: 'ember',
      });
    }
  }
}
