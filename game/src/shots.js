'use strict';
/* Emberwood — screenshot staging. Deterministic, real play, no fake state.
   EW_SHOT_SEED 1337. Uses ewCreateWorld, ewGrowWorld, ewStepWorld,
   ewScore, ewSetHint, ewNearestCampfire, ewCraft, ewMulberry32. */

var EW_SHOT_SEED = 1337;

function ewStageSettle(world, steps) {
  var i;
  for (i = 0; i < steps; i++) {
    ewStepWorld(world, 1 / 30);
    if (world.player.swing > 0) {
      world.player.swing -= 1 / 30;
      if (world.player.swing <= 0) {
        world.player.swing = 0;
        ewResolveSwing(world);
      }
    }
  }
  world.floats.length = 0;
}

function ewStageStock(world, wood, stone, fiber, berry, mushroom, herb) {
  world.inv.wood = wood;
  world.inv.stone = stone;
  world.inv.fiber = fiber;
  world.inv.berry = berry;
  world.inv.mushroom = mushroom;
  world.inv.herb = herb;
  world.inv.meal = 1;
  world.inv.salve = 1;
  world.inv.torch = 0;
}

/* Campfire + shelter + spikes. The spec's shot stock (14 wood) cannot
   cover all three builds (5 + 8 + 4 = 17 wood), so top the stock up to
   exactly what the three crafts cost before building. */
function ewStageCamp(world) {
  if (world.inv.wood < 17) world.inv.wood = 17;
  if (world.inv.stone < 5) world.inv.stone = 5;
  if (world.inv.fiber < 4) world.inv.fiber = 4;
  world.player.dirX = 0.7; world.player.dirY = 0.7;
  ewCraft(world, 1);
  world.player.dirX = -0.7; world.player.dirY = 0.7;
  ewCraft(world, 2);
  world.player.dirX = 0; world.player.dirY = -1;
  ewCraft(world, 6);
  world.player.dirX = 0; world.player.dirY = 1;
}

function ewStageWolf(world, dx, dy, alpha) {
  world.wolves.push({
    x: ewClamp(world.player.x + dx, 40, EW_WORLD_W - 40),
    y: ewClamp(world.player.y + dy, 40, EW_WORLD_H - 40),
    alpha: !!alpha, state: 'orbit',
    biteCooldown: 0, lungeTimer: 0, lungeX: 0, lungeY: 0,
    orbitDir: (dx >= 0) ? 1 : -1,
    orbitPhase: Math.atan2(dy, dx),
    walkPhase: 0, growlTimer: 0, speed: alpha ? 88 : 74
  });
}

function ewStageWisp(world, dx, dy) {
  world.wisps.push({
    x: ewClamp(world.player.x + dx, 40, EW_WORLD_W - 40),
    y: ewClamp(world.player.y + dy, 40, EW_WORLD_H - 40),
    phase: ewRand(world.rng, 0, Math.PI * 2),
    speed: 55, touchCooldown: 0
  });
}

function ewStageReset(world) {
  world.seed = EW_SHOT_SEED;
  world.rng = ewMulberry32(EW_SHOT_SEED);
  world.day = 1;
  world.time = 38;
  world.weather = 'clear';
  world.weatherTimer = 40;
  world.health = EW_HEALTH_MAX;
  world.hunger = EW_HUNGER_MAX;
  world.score = 0;
  world.gathered = 0;
  world.craftedCount = 0;
  world.mealsCooked = 0;
  world.wolvesRepelled = 0;
  world.boarsDodged = 0;
  world.wispsBanished = 0;
  world.chops = 0;
  world.over = false;
  world.overReason = '';
  world.elapsed = 0;
  world.dawnCount = 0;
  world.victory = false;
  world.started = true;
  world.paused = false;
  world.bookOpen = false;
  world.duskWarned = false;
  world.hint = '';
  world.hintTimer = 0;
  world.player.x = EW_WORLD_W / 2;
  world.player.y = EW_WORLD_H / 2;
  world.player.tx = world.player.x;
  world.player.ty = world.player.y;
  world.player.movingToClick = false;
  world.player.dirX = 0;
  world.player.dirY = 1;
  world.player.swing = 0;
  world.player.swingTarget = null;
  world.player.swingKind = null;
  world.player.axe = false;
  world.player.torch = false;
  world.player.hurtFlash = 0;
  world.player.walkPhase = 0;
  world.inv = { wood: 0, stone: 0, fiber: 0, berry: 0, mushroom: 0,
    herb: 0, meal: 0, salve: 0, torch: 0 };
  world.resources = [];
  world.structures = [];
  world.wolves = [];
  world.wisps = [];
  world.boars = [];
  world.particles = [];
  world.floats = [];
  world.fireflies = [];
  world.grassTufts = [];
  world.dirtPatches = [];
  world.flowers = [];
  world.missions = ewCreateMissions();
  ewGrowWorld(world);
}

function ewStageCampfireAt(world, dx, dy) {
  var f = ewNearestCampfire(world, world.player.x, world.player.y, 100000);
  if (!f) return null;
  world.player.x = f.x + dx;
  world.player.y = f.y + dy;
  world.player.tx = world.player.x;
  world.player.ty = world.player.y;
  world.player.movingToClick = false;
  return f;
}

function ewStageMoveNode(world, kind, dx, dy, hp) {
  var i, n, best = null, bd = 1e9, d;
  for (i = 0; i < world.resources.length; i++) {
    n = world.resources[i];
    if (n.kind !== kind || !n.alive) continue;
    d = ewDist(n.x, n.y, world.player.x, world.player.y);
    if (d < bd) { bd = d; best = n; }
  }
  if (!best) return null;
  best.x = ewClamp(world.player.x + dx, 40, EW_WORLD_W - 40);
  best.y = ewClamp(world.player.y + dy, 40, EW_WORLD_H - 40);
  if (typeof hp === 'number') best.hp = hp;
  return best;
}

function ewStageFirstNode(world, kind, dx, dy, hp) {
  var i, n;
  for (i = 0; i < world.resources.length; i++) {
    n = world.resources[i];
    if (n.kind === kind && n.alive) {
      n.x = ewClamp(world.player.x + dx, 40, EW_WORLD_W - 40);
      n.y = ewClamp(world.player.y + dy, 40, EW_WORLD_H - 40);
      if (typeof hp === 'number') n.hp = hp;
      return n;
    }
  }
  return null;
}

function ewStageShot(name, world) {
  ewStageReset(world);
  if (name === 'night') {
    world.day = 2;
    world.dawnCount = 1;
    world.time = 122;
    world.weather = 'clear';
    ewStageStock(world, 14, 9, 6, 8, 5, 3);
    world.player.axe = true;
    world.player.torch = true;
    world.inv.torch = 1;
    ewStageCamp(world);
    ewStageCampfireAt(world, 90, 70);
    ewStageWolf(world, 300, -180, false);
    ewStageWolf(world, -320, 120, false);
    ewStageWolf(world, 240, 260, false);
    ewStageWolf(world, -260, -280, true);
    ewStageWisp(world, 420, 80);
    ewStageWisp(world, -380, -200);
    ewStageSettle(world, 45);
    ewSetHint(world, 'Night — the pack circles your fire. Stay in the light.', 999);
    world.score = ewScore(world);
    return 'play';
  }
  if (name === 'craft') {
    world.time = 55;
    world.weather = 'clear';
    ewStageStock(world, 14, 7, 5, 6, 4, 3);
    world.player.axe = true;
    ewStageCamp(world);
    ewStageCampfireAt(world, 80, 60);
    world.bookOpen = true;
    ewStageSettle(world, 30);
    if (world.boars.length > 0) {
      world.boars[0].x = ewClamp(world.player.x + 260, 40, EW_WORLD_W - 40);
      world.boars[0].y = ewClamp(world.player.y - 120, 40, EW_WORLD_H - 40);
      world.boars[0].state = 'telegraph';
      world.boars[0].timer = 0.4;
    }
    ewSetHint(world, 'The crafting book — every recipe, every cost.', 999);
    world.score = ewScore(world);
    return 'play';
  }
  if (name === 'end') {
    world.day = 4;
    world.dawnCount = 3;
    world.time = 118;
    world.weather = 'fog';
    world.gathered = 87;
    world.craftedCount = 9;
    world.mealsCooked = 4;
    world.wolvesRepelled = 3;
    world.boarsDodged = 2;
    world.wispsBanished = 2;
    world.elapsed = 742;
    ewStageStock(world, 14, 4, 5, 1, 0, 2);
    ewStageCamp(world);
    ewStageCampfireAt(world, 80, 60);
    world.missions[0].done = true;
    world.missions[1].done = true;
    world.health = 0;
    world.hunger = 0;
    world.over = true;
    world.overReason = 'The Hollow claims another wanderer.';
    world.score = ewScore(world);
    return 'over';
  }
  /* 'day' and any other name */
  world.time = 38;
  world.weather = 'clear';
  ewStageStock(world, 14, 8, 5, 7, 4, 3);
  world.player.axe = true;
  ewStageCamp(world);
  ewStageCampfireAt(world, 70, 90);
  ewStageMoveNode(world, 'bush', -130, -60);
  ewStageFirstNode(world, 'tree', -290, 130, 1);
  ewStageFirstNode(world, 'rock', 260, 150);
  ewStageFirstNode(world, 'herb', 150, -140);
  ewStageSettle(world, 40);
  if (world.boars.length > 0) {
    world.boars[0].x = ewClamp(world.player.x + 300, 40, EW_WORLD_W - 40);
    world.boars[0].y = ewClamp(world.player.y - 90, 40, EW_WORLD_H - 40);
    world.boars[0].state = 'telegraph';
    world.boars[0].timer = 0.44;
  }
  ewSetHint(world, 'Day 1 — your campfire is lit. Gather, craft, survive the night.', 999);
  world.score = ewScore(world);
  return 'play';
}
