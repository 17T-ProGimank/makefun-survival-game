'use strict';

// World state, growth, clock, scoring and the per-step simulation.
// No drawing and no browser access here: this file is pure simulation so
// the game logic can be stepped headlessly. Creature updates live in
// enemies.js and missions in missions.js; both are called from here at
// run time (classic scripts share one global scope).

// Event flags returned by ewStepWorld (and by ewResolveSwing).
var EW_EVENT_GATHER = 1;
var EW_EVENT_CRAFT = 2;
var EW_EVENT_HURT = 4;
var EW_EVENT_EAT = 8;
var EW_EVENT_DAWN = 16;
var EW_EVENT_DUSK = 32;
var EW_EVENT_OVER = 64;
var EW_EVENT_WOLF_GONE = 128;
var EW_EVENT_MISSION = 256;
var EW_EVENT_VICTORY = 512;

// The camp the player starts at: world centre. Nodes keep clear of it.
var EW_CAMP_X = EW_WORLD_W / 2;
var EW_CAMP_Y = EW_WORLD_H / 2;
var EW_NODE_CLEAR = 500;

function ewCreateWorld(seed) {
  var world = {
    seed: seed,
    rng: ewMulberry32(seed),
    day: 1,
    time: 0,
    weather: 'clear',
    weatherTimer: 30,
    health: EW_HEALTH_MAX,
    hunger: EW_HUNGER_MAX,
    score: 0,
    gathered: 0,
    craftedCount: 0,
    mealsCooked: 0,
    wolvesRepelled: 0,
    boarsDodged: 0,
    wispsBanished: 0,
    chops: 0,
    over: false,
    overReason: '',
    elapsed: 0,
    dawnCount: 0,
    victory: false,
    started: false,
    paused: false,
    muted: false,
    bookOpen: false,
    player: {
      x: EW_CAMP_X, y: EW_CAMP_Y,
      tx: EW_CAMP_X, ty: EW_CAMP_Y,
      movingToClick: false,
      dirX: 0, dirY: 1,
      swing: 0, swingTarget: null, swingKind: '',
      axe: false, torch: false,
      hurtFlash: 0, walkPhase: 0
    },
    inv: { wood: 0, stone: 0, fiber: 0, berry: 0, mushroom: 0, herb: 0,
           meal: 0, salve: 0, torch: 0 },
    resources: [],
    structures: [],
    wolves: [],
    wisps: [],
    boars: [],
    particles: [],
    floats: [],
    fireflies: [],
    grassTufts: [],
    dirtPatches: [],
    flowers: [],
    pond: { x: 0.24 * EW_WORLD_W, y: 0.72 * EW_WORLD_H, rx: 210, ry: 130 },
    hint: '',
    hintTimer: 0,
    duskWarned: false,
    missions: ewCreateMissions()
  };
  ewGrowWorld(world);
  ewSetHint(world, 'Gather wood and stone — build a campfire before nightfall.', 999);
  return world;
}

// Rebuild a world in place (same seed) so main.js can restart without
// dropping its reference to the world object.
function ewResetWorld(world) {
  var fresh = ewCreateWorld(world.seed);
  var key;
  for (key in fresh) world[key] = fresh[key];
}

function ewInPond(world, x, y, pad) {
  var dx = (x - world.pond.x) / (world.pond.rx + pad);
  var dy = (y - world.pond.y) / (world.pond.ry + pad);
  return dx * dx + dy * dy < 1;
}

function ewClearSpot(world, x, y) {
  if (ewDist(x, y, EW_CAMP_X, EW_CAMP_Y) < EW_NODE_CLEAR) return false;
  if (ewInPond(world, x, y, 60)) return false;
  return true;
}

function ewAddNode(world, kind) {
  var rng = world.rng;
  var x = 0;
  var y = 0;
  var tries = 0;
  do {
    x = ewRand(rng, 70, EW_WORLD_W - 70);
    y = ewRand(rng, 70, EW_WORLD_H - 70);
    tries++;
  } while (!ewClearSpot(world, x, y) && tries < 40);
  if (!ewClearSpot(world, x, y)) return;
  var hp = EW_NODE_HP[kind];
  world.resources.push({
    kind: kind, x: x, y: y, hp: hp, maxHp: hp,
    phase: rng() * Math.PI * 2, alive: true
  });
}

function ewGrowWorld(world) {
  var rng = world.rng;
  var i;
  var counts = { tree: 120, rock: 38, bush: 36, mushroom: 26, fern: 30, herb: 24 };
  var kind;
  for (kind in counts) {
    for (i = 0; i < counts[kind]; i++) ewAddNode(world, kind);
  }
  for (i = 0; i < 650; i++) {
    world.grassTufts.push({
      x: ewRand(rng, 20, EW_WORLD_W - 20),
      y: ewRand(rng, 20, EW_WORLD_H - 20),
      phase: rng() * Math.PI * 2
    });
  }
  for (i = 0; i < 30; i++) {
    world.dirtPatches.push({
      x: ewRand(rng, 60, EW_WORLD_W - 60),
      y: ewRand(rng, 60, EW_WORLD_H - 60),
      rx: ewRand(rng, 40, 120),
      ry: ewRand(rng, 25, 70)
    });
  }
  for (i = 0; i < 90; i++) {
    world.flowers.push({
      x: ewRand(rng, 20, EW_WORLD_W - 20),
      y: ewRand(rng, 20, EW_WORLD_H - 20),
      phase: rng() * Math.PI * 2
    });
  }
  for (i = 0; i < 40; i++) {
    world.fireflies.push({
      x: ewRand(rng, 20, EW_WORLD_W - 20),
      y: ewRand(rng, 20, EW_WORLD_H - 20),
      phase: rng() * Math.PI * 2
    });
  }
  // Two thornboars roam the Hollow from the start.
  for (i = 0; i < 2; i++) {
    var bx = 0;
    var by = 0;
    var tries = 0;
    do {
      bx = ewRand(rng, 100, EW_WORLD_W - 100);
      by = ewRand(rng, 100, EW_WORLD_H - 100);
      tries++;
    } while ((ewDist(bx, by, EW_CAMP_X, EW_CAMP_Y) < 450 ||
              ewInPond(world, bx, by, 40)) && tries < 40);
    ewSpawnBoar(world, bx, by);
  }
}

// 1 in full daylight, ramping down through dusk to a 0.20 floor at night.
function ewLightLevel(world) {
  if (world.time < EW_DAY_END) return 1;
  if (world.time < EW_DUSK_END) {
    return 1 - ((world.time - EW_DAY_END) / (EW_DUSK_END - EW_DAY_END)) * 0.8;
  }
  return 0.20;
}

function ewIsNight(world) {
  return world.time >= EW_DUSK_END;
}

function ewIsDusk(world) {
  return world.time >= EW_DAY_END && world.time < EW_DUSK_END;
}

// "Day 2 · 21:40" — the clock runs 08:00 at time 0 to 08:00 at time 150.
function ewClockText(world) {
  var h = EW_DAY_START_HOUR + (world.time / EW_DAY_LENGTH) * 24;
  h = h % 24;
  var hh = Math.floor(h);
  var mm = Math.floor((h - hh) * 60);
  return 'Day ' + world.day + ' · ' +
    (hh < 10 ? '0' + hh : '' + hh) + ':' +
    (mm < 10 ? '0' + mm : '' + mm);
}

function ewScore(world) {
  return (world.day - 1) * 100 +
    world.gathered * 2 +
    world.craftedCount * 25 +
    world.wolvesRepelled * 15 +
    world.mealsCooked * 10 +
    ewMissionsDone(world) * 25 +
    world.wispsBanished * 10;
}

function ewSetHint(world, text, seconds) {
  world.hint = text;
  world.hintTimer = seconds;
}

function ewAddFloat(world, x, y, text, color) {
  world.floats.push({ x: x, y: y, text: text, color: color, life: 1.4, maxLife: 1.4 });
}

function ewBurst(world, x, y, color, n, kind) {
  var rng = world.rng;
  var i;
  for (i = 0; i < n; i++) {
    var life = ewRand(rng, 0.4, 0.9);
    world.particles.push({
      x: x, y: y,
      vx: ewRand(rng, -60, 60),
      vy: ewRand(rng, -90, -20),
      life: life, maxLife: life,
      color: color, size: ewRand(rng, 2, 4), kind: kind
    });
  }
}

function ewNearestResource(world, x, y, range) {
  var best = null;
  var bestD = range;
  var i;
  var r;
  var d;
  for (i = 0; i < world.resources.length; i++) {
    r = world.resources[i];
    if (!r.alive) continue;
    d = ewDist(x, y, r.x, r.y);
    if (d <= bestD) {
      best = r;
      bestD = d;
    }
  }
  return best;
}

function ewNearestOfKind(world, kind, x, y, range) {
  var best = null;
  var bestD = range;
  var i;
  var s;
  var d;
  for (i = 0; i < world.structures.length; i++) {
    s = world.structures[i];
    if (s.kind !== kind) continue;
    d = ewDist(x, y, s.x, s.y);
    if (d <= bestD) {
      best = s;
      bestD = d;
    }
  }
  return best;
}

function ewNearestCampfire(world, x, y, range) {
  return ewNearestOfKind(world, 'campfire', x, y, range);
}

function ewNearestShelter(world, x, y, range) {
  return ewNearestOfKind(world, 'shelter', x, y, range);
}

function ewNearestSpikes(world, x, y, range) {
  return ewNearestOfKind(world, 'spikes', x, y, range);
}

function ewRollWeather(world) {
  var roll = world.rng();
  if (roll < 0.62) world.weather = 'clear';
  else if (roll < 0.82) world.weather = 'rain';
  else world.weather = 'fog';
  world.weatherTimer = ewRand(world.rng, 25, 60);
}

// Dead nodes have a 60% chance to grow back at dawn.
function ewDawnRegrowth(world) {
  var i;
  var r;
  for (i = 0; i < world.resources.length; i++) {
    r = world.resources[i];
    if (!r.alive && world.rng() < 0.6) {
      r.alive = true;
      r.hp = r.maxHp;
    }
  }
}

function ewUpdateParticles(world, dt) {
  var i;
  var p;
  for (i = world.particles.length - 1; i >= 0; i--) {
    p = world.particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      world.particles.splice(i, 1);
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.kind === 'ember') p.vy -= 30 * dt;
  }
  for (i = world.floats.length - 1; i >= 0; i--) {
    var f = world.floats[i];
    f.life -= dt;
    f.y -= 22 * dt;
    if (f.life <= 0) world.floats.splice(i, 1);
  }
  // Embers rise from every lit campfire.
  var s;
  for (i = 0; i < world.structures.length; i++) {
    s = world.structures[i];
    if (s.kind !== 'campfire') continue;
    if (world.rng() < dt * 6) {
      var life = ewRand(world.rng, 0.8, 1.6);
      world.particles.push({
        x: s.x + ewRand(world.rng, -8, 8),
        y: s.y - 6,
        vx: ewRand(world.rng, -6, 6),
        vy: ewRand(world.rng, -46, -24),
        life: life, maxLife: life,
        color: ewPick(world.rng, [EW_PALETTE.fireCore, EW_PALETTE.fireMid, EW_PALETTE.fireEdge]),
        size: ewRand(world.rng, 2, 3.5),
        kind: 'ember'
      });
    }
  }
}

function ewStepWorld(world, dt) {
  if (world.over) return 0;
  var events = 0;
  var prevTime = world.time;
  world.time += dt;
  world.elapsed += dt;

  // Hint expiry.
  if (world.hintTimer > 0) {
    world.hintTimer -= dt;
    if (world.hintTimer <= 0) world.hint = '';
  }

  // Dusk warning, twelve seconds before the light starts to go.
  if (!world.duskWarned && world.time >= EW_DAY_END - 12) {
    world.duskWarned = true;
    ewSetHint(world, 'Night is coming — get to your fire.', 6);
    events |= EW_EVENT_DUSK;
  }

  // Dusk ends: the night creatures come out.
  if (prevTime < EW_DUSK_END && world.time >= EW_DUSK_END) {
    ewSpawnNightWolves(world);
    if (world.day >= 2) ewSpawnNightWisps(world);
  }

  // Day rollover at dawn.
  if (world.time >= EW_DAY_LENGTH) {
    world.time -= EW_DAY_LENGTH;
    world.day += 1;
    world.dawnCount += 1;
    world.duskWarned = false;
    world.wolvesRepelled += world.wolves.length;
    world.wolves = [];
    world.wispsBanished += world.wisps.length;
    world.wisps = [];
    ewDawnRegrowth(world);
    ewRollWeather(world);
    events |= EW_EVENT_DAWN;
    events |= ewCheckMissions(world);
    if (world.day >= EW_GOAL_DAY) {
      world.victory = true;
      world.over = true;
      world.overReason = 'Master of the Hollow — five dawns survived.';
      events |= EW_EVENT_VICTORY;
    }
  }

  // Hunger drains all day; an empty belly eats health.
  world.hunger -= EW_HUNGER_DRAIN * dt;
  if (world.hunger <= 0) {
    world.hunger = 0;
    world.health -= EW_HUNGER_EMPTY_DAMAGE * dt;
  }

  // Slow healing by firelight or under a roof, while not too hungry.
  if (world.hunger > 25 && world.health > 0 && world.health < EW_HEALTH_MAX) {
    var nearFire = ewNearestCampfire(world, world.player.x, world.player.y, EW_CAMPFIRE_LIGHT) !== null;
    var inShelter = ewNearestShelter(world, world.player.x, world.player.y, 130) !== null;
    if (inShelter) world.health = Math.min(EW_HEALTH_MAX, world.health + 2.2 * dt);
    else if (nearFire) world.health = Math.min(EW_HEALTH_MAX, world.health + 1.2 * dt);
  }

  // Weather drifts on a 25–60s timer.
  world.weatherTimer -= dt;
  if (world.weatherTimer <= 0) ewRollWeather(world);

  // Creature and particle updates live in enemies.js / here.
  ewUpdateWolves(world, dt);
  ewUpdateWisps(world, dt);
  ewUpdateBoars(world, dt);
  ewUpdateParticles(world, dt);

  // Spike traps: a wolf that steps on one takes 25 damage and the trap
  // loses a charge; at 0 charges it breaks. A wolf at 0 hp is gone.
  var i;
  var j;
  var s;
  var w;
  for (i = world.structures.length - 1; i >= 0; i--) {
    s = world.structures[i];
    if (s.kind !== 'spikes') continue;
    for (j = world.wolves.length - 1; j >= 0; j--) {
      w = world.wolves[j];
      if (w.state === 'gone' || w.state === 'flee') continue;
      if (ewDist(w.x, w.y, s.x, s.y) > 42) continue;
      if (typeof w.hp !== 'number') w.hp = w.alpha ? 60 : 40;
      w.hp -= 25;
      s.charges -= 1;
      ewAddFloat(world, w.x, w.y - 24, '-25', '#ff6a4a');
      ewBurst(world, w.x, w.y, '#c98a2e', 6, 'spark');
      if (w.hp <= 0) {
        w.state = 'gone';
        world.wolves.splice(j, 1);
        world.wolvesRepelled += 1;
        events |= EW_EVENT_WOLF_GONE;
      }
      if (s.charges <= 0) break;
    }
    if (s.charges <= 0) world.structures.splice(i, 1);
  }

  // Hurt flash fades.
  if (world.player.hurtFlash > 0) world.player.hurtFlash -= dt;

  // Score is recomputed every step (missions feed into it).
  world.score = ewScore(world);

  // Death: starved, or claimed by the Hollow.
  if (world.health <= 0) {
    world.health = 0;
    world.over = true;
    world.overReason = world.hunger <= 0
      ? 'You starved in the Hollow.'
      : 'The Hollow claims another wanderer.';
    events |= EW_EVENT_OVER;
  }

  return events;
}
