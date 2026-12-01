'use strict';
/* Cinderhollow — shots.js (builder B)
   Deterministic staging for screenshots (?shot=day|night|craft|end).
   Uses only the public APIs: chCreateWorld-equivalent in-place reset,
   chGrowWorld, chCraft, chCreateMissions, chScore and chStepWorld.
   CH_SHOT_SEED (2026) is defined by builder A's config.js; staging
   re-seeds the world rng from it so every shot is reproducible.
   After staging, world.chSpawnStamp is set to the current day-phase so
   the auto-spawner in enemies.js does not re-populate a staged shot. */

function chStageReset(world) {
  world.seed = CH_SHOT_SEED;
  world.rng = chMulberry32(CH_SHOT_SEED);
  world.day = 1;
  world.time = 30;
  world.weather = 'clear';
  world.weatherTimer = 30;
  world.health = CH_HEALTH_MAX;
  world.hunger = CH_HUNGER_MAX;
  world.thirst = CH_THIRST_MAX;
  world.warmth = CH_WARMTH_MAX;
  world.score = 0;
  world.elapsed = 0;
  world.dawnCount = 0;
  world.victory = false;
  world.over = false;
  world.overReason = '';
  world.started = true;
  world.paused = false;
  world.bookOpen = false;
  world.muted = false;
  world.hint = '';
  world.hintTimer = 0;
  world.eventTimer = 40;
  world.lastEvent = '';
  world.fishRun = false;
  world.fishRunTimer = 0;
  world.player = {
    x: 1400, y: 950, tx: 1400, ty: 950, movingToClick: false,
    dirX: 1, dirY: 0, swing: 0, swingTarget: null, swingKind: '',
    axe: false, torchLit: false, cloak: false, lantern: false,
    hurtFlash: 0, walkPhase: 0, speed: 150
  };
  var keys = ['wood', 'stone', 'fiber', 'flint', 'berry', 'mushroom',
    'herb', 'fish', 'meat', 'hide', 'coal', 'meal', 'cookedFish',
    'salve', 'bandage', 'torch', 'lantern', 'rod', 'cloak', 'rope',
    'waterskin', 'axe', 'snare', 'spikes', 'beacon', 'flare'];
  world.inv = {};
  for (var i = 0; i < keys.length; i++) { world.inv[keys[i]] = 0; }
  world.resources = [];
  world.structures = [];
  world.wolves = [];
  world.wisps = [];
  world.boars = [];
  world.bears = [];
  world.particles = [];
  world.floats = [];
  world.fireflies = [];
  world.grassTufts = [];
  world.dirtPatches = [];
  world.flowers = [];
  world.missions = chCreateMissions();
  world.log = [];
  world.stats = {
    gathered: 0, craftedCount: 0, mealsCooked: 0, fishCaught: 0,
    wolvesRepelled: 0, boarsDodged: 0, wispsBanished: 0, bearsScared: 0,
    chops: 0, trapsSprung: 0
  };
  if (typeof chGrowWorld === 'function') {
    chGrowWorld(world);
  } else {
    chStageFallbackNodes(world);
  }
}

/* Fallback if builder A's chGrowWorld is unavailable: a small deterministic
   spread of nodes so the world is never empty. */
function chStageFallbackNodes(world) {
  var kinds = ['tree', 'tree', 'tree', 'rock', 'bush', 'herb', 'flint', 'pond', 'reed'];
  var hps = { tree: 3, rock: 3, bush: 1, herb: 1, flint: 2, pond: Infinity, reed: 1 };
  for (var i = 0; i < 40; i++) {
    var kind = kinds[i % kinds.length];
    world.resources.push({
      kind: kind,
      x: chRand(world.rng, 80, CH_WORLD_W - 80),
      y: chRand(world.rng, 80, CH_WORLD_H - 80),
      hp: hps[kind],
      alive: true
    });
  }
}

function chStageStock(world, stock) {
  for (var k in stock) {
    if (Object.prototype.hasOwnProperty.call(stock, k)) {
      world.inv[k] = stock[k];
    }
  }
}

/* Craft one recipe while facing (dx, dy) so the structure lands there. */
function chStageCraftAt(world, index, dx, dy) {
  world.player.dirX = dx;
  world.player.dirY = dy;
  return chCraft(world, index);
}

/* Campfire east, shelter west, lantern (optional) south of the player. */
function chStageCamp(world, withLantern) {
  chStageCraftAt(world, 0, 1, 0);
  chStageCraftAt(world, 1, -1, 0);
  if (withLantern) { chStageCraftAt(world, 13, 0, 1); }
}

function chStageWolf(world, dx, dy, alpha) {
  var w = chMakeWolf(world, world.player.x + dx, world.player.y + dy, !!alpha);
  world.wolves.push(w);
  return w;
}

function chStageWisp(world, dx, dy) {
  var s = chMakeWisp(world, world.player.x + dx, world.player.y + dy);
  world.wisps.push(s);
  return s;
}

function chStageBoar(world, dx, dy) {
  var b = chMakeBoar(world, world.player.x + dx, world.player.y + dy);
  world.boars.push(b);
  return b;
}

function chStageBear(world, dx, dy) {
  var b = chMakeBear(world, world.player.x + dx, world.player.y + dy);
  world.bears.push(b);
  return b;
}

function chStageNode(world, kind, dx, dy, hp) {
  var node = {
    kind: kind,
    x: chClamp(world.player.x + dx, 40, CH_WORLD_W - 40),
    y: chClamp(world.player.y + dy, 40, CH_WORLD_H - 40),
    hp: hp,
    alive: true
  };
  world.resources.push(node);
  return node;
}

/* Step the world a few frames (1/30s each) so poses settle, then clear
   any floats/particles the stepping produced. */
function chStageSettle(world, steps) {
  if (typeof chStepWorld === 'function') {
    for (var i = 0; i < steps; i++) { chStepWorld(world, 1 / 30); }
  }
  world.floats = [];
  world.particles = [];
}

function chStageMoveNearCampfire(world) {
  var cf = chNearestStructure(world, 'campfire', world.player.x, world.player.y, 100000);
  if (!cf) { return; }
  world.player.x = cf.x - 70;
  world.player.y = cf.y;
  world.player.tx = world.player.x;
  world.player.ty = world.player.y;
  world.player.dirX = 1;
  world.player.dirY = 0;
}

function chStageShot(name, world) {
  chStageReset(world);
  var p = world.player;
  var result = 'play';
  /* The staged hint is applied AFTER the settle steps: stepping can
     complete a mission or log an event, which would overwrite it. */
  var hintText = '';

  if (name === 'night') {
    world.day = 5;
    world.time = 122;
    world.weather = 'clear';
    chStageStock(world, {
      wood: 18, stone: 8, fiber: 6, flint: 3, coal: 3, hide: 4,
      berry: 5, mushroom: 3, herb: 2
    });
    /* Torch, rod and cloak already owned. */
    p.torchLit = true;
    world.inv.torch = 1;
    world.inv.rod = 1;
    p.cloak = true;
    world.inv.cloak = 1;
    chStageCamp(world, true);
    chStageMoveNearCampfire(world);
    /* Staged inside the campfire/torch light (radii 230/175) so the pack
       reads against the night instead of vanishing into it. */
    chStageWolf(world, 200, -110, false);
    chStageWolf(world, -190, 120, false);
    chStageWolf(world, 150, 200, false);
    chStageWolf(world, -230, -150, true);
    chStageWisp(world, 150, -150);
    chStageWisp(world, -140, 170);
    hintText = 'Night 5 — the Ash Alpha hunts. Stay in the light.';
  } else if (name === 'craft') {
    world.day = 4;
    world.time = 55;
    world.weather = 'clear';
    chStageStock(world, { wood: 16, stone: 9, fiber: 8, flint: 5, coal: 3, hide: 4 });
    chStageCamp(world, false);
    chStageMoveNearCampfire(world);
    world.bookOpen = true;
    var bear = chStageBear(world, 320, -140);
    bear.state = 'rear';
    bear.timer = 0.8;
    var bd = chDist(bear.x, bear.y, p.x, p.y) || 1;
    bear.dirX = (p.x - bear.x) / bd;
    bear.dirY = (p.y - bear.y) / bd;
    hintText = 'The crafting book — seventeen recipes to outlast the Hollow.';
  } else if (name === 'end') {
    world.day = 7;
    world.time = 118;
    world.weather = 'fog';
    chStageStock(world, { wood: 30, stone: 14, fiber: 13, flint: 3, coal: 2, rope: 2 });
    chStageCamp(world, false);
    chStageCraftAt(world, 15, 0, -1);
    chCraft(world, 16);
    chStageMoveNearCampfire(world);
    world.stats.gathered = 120;
    world.stats.craftedCount = 16;
    world.stats.mealsCooked = 9;
    world.stats.fishCaught = 6;
    world.stats.wolvesRepelled = 5;
    world.stats.boarsDodged = 3;
    world.stats.wispsBanished = 4;
    world.stats.bearsScared = 1;
    for (var mi = 0; mi < world.missions.length; mi++) {
      world.missions[mi].done = true;
    }
    world.elapsed = 1180;
    world.dawnCount = 6;
    /* Victory only — setting over as well would show the game-over
       screen instead of the victory screen (hud.js checks victory first,
       but a victory shot should not be marked over at all). */
    world.victory = true;
    world.over = false;
    world.overReason = 'The beacon burns — rescue is coming.';
    hintText = 'Day 7 — the beacon is lit. You survived Cinderhollow.';
    result = 'over';
  } else {
    /* 'day' — and any unknown name falls back to the same staging. */
    world.day = 3;
    world.time = 38;
    world.weather = 'clear';
    chStageStock(world, {
      wood: 14, stone: 8, fiber: 5, berry: 7, mushroom: 4, herb: 3,
      flint: 4, coal: 2
    });
    /* Axe already owned (set directly: stock leaves too little wood to
       craft axe + campfire + shelter in one staging pass). */
    p.axe = true;
    world.inv.axe = 1;
    chStageCamp(world, false);
    chStageMoveNearCampfire(world);
    chStageNode(world, 'tree', 130, -40, 3);
    chStageNode(world, 'bush', 190, 60, 1);
    chStageNode(world, 'rock', -150, 30, 3);
    chStageNode(world, 'herb', 80, -110, 1);
    chStageNode(world, 'pond', -120, 130, Infinity);
    var boar = chStageBoar(world, 240, -70);
    boar.state = 'telegraph';
    boar.timer = 0.6;
    var od = chDist(boar.x, boar.y, p.x, p.y) || 1;
    boar.dirX = (p.x - boar.x) / od;
    boar.dirY = (p.y - boar.y) / od;
    boar.chargeX = p.x;
    boar.chargeY = p.y;
    hintText = 'Day 3 — your camp stands. Gather, craft, and ready the beacon.';
  }

  /* Suppress the auto-spawner for this staged phase. */
  world.chSpawnStamp = world.day + (world.time >= CH_NIGHT_START ? 'N' : 'D');

  if (result === 'over') {
    world.floats = [];
    world.particles = [];
  } else {
    chStageSettle(world, 15);
  }
  /* Re-apply the staged hint last: settle steps may have completed a
     mission or logged an event, either of which overwrites the hint. */
  if (hintText && typeof chSetHint === 'function') {
    chSetHint(world, hintText, 999);
  }
  if (typeof chScore === 'function') { world.score = chScore(world); }
  return result;
}
