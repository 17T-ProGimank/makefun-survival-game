/* Ashenvale — shots.js (Builder B)
 * Deterministic screenshot staging for ?shot=day|night|craft|end.
 * Resets the world in place (Object.assign with a fresh
 * AV_createWorld(2027)), then stages the scene with direct field
 * sets and the public APIs only. After staging, world.spawnStamp is
 * set to the current day-phase so AV_stepEnemies never respawns
 * during the staged frame.
 *
 * Staged scores (score = 100*day + 10*gathered + 25*crafted
 * + 15*mealsCooked + 20*fishCaught + 30*wolvesRepelled
 * + 15*boarsDodged + 20*wispsBanished + 40*bearsScared
 * + 25*missionsDone + 500 if victory):
 *   day:   300 + 50 + 75 + 50 = 475
 *   night: 600 + 80 + 100 + 60 + 75 = 915
 *   craft: 400 + 60 + 150 + 50 = 660
 *   end:   700 + 1200 + 400 + 135 + 120 + 150 + 45 + 80 + 40 + 175 + 500 = 3545
 */
'use strict';

function AV_stageReset(world) {
  Object.assign(world, AV_createWorld(AV_CONFIG.SHOT_SEED));
  if (typeof AV_ensureMissionExtras === 'function') AV_ensureMissionExtras(world);
}

function AV_stageStructure(world, kind, x, y, lit, extra) {
  var st = { kind: kind, x: x, y: y, lit: !!lit, hp: 40, charges: 3 };
  if (extra) for (var k in extra) st[k] = extra[k];
  world.structures.push(st);
  return st;
}

function AV_stageMissionDone(world, id) {
  for (var i = 0; i < world.missions.length; i++) {
    if (world.missions[i].id === id) world.missions[i].done = true;
  }
}

function AV_stageHonour(world, id) {
  if (!world.honours) return;
  for (var i = 0; i < world.honours.length; i++) {
    if (world.honours[i].id === id) world.honours[i].earned = true;
  }
}

function AV_stageFinish(world) {
  AV_computeScore(world);
  world.spawnStamp = world.day * 10 + (AV_isNight(world) ? 1 : 0);
  world.started = true;
  world.paused = false;
}

function AV_stageShot(world, name) {
  AV_stageReset(world);
  var p = world.player;

  if (name === 'day') {
    // Day 3, 12:20, Pinewood camp.
    world.day = 3; world.time = 38; world.weather = 'clear';
    p.x = 700; p.y = 470;
    AV_stageStructure(world, 'campfire', 660, 470, true);
    AV_stageStructure(world, 'leanto', 770, 440, false);
    AV_stageStructure(world, 'wall', 620, 540, false);
    AV_stageStructure(world, 'wall', 700, 540, false);
    AV_stageStructure(world, 'wall', 780, 540, false);
    AV_stageStructure(world, 'wall', 620, 400, false);
    AV_stageStructure(world, 'farmPlot', 830, 520, false, { grown: true, growT: 60 });
    AV_stageStructure(world, 'rack', 860, 450, false);
    world.inv.wood = 20; world.inv.stone = 15; world.inv.fiber = 10;
    world.inv.berry = 6; world.inv.fish = 3; world.inv.meal = 2;
    world.boars.push({
      kind: 'boar', x: 900, y: 470, hp: 30, maxHp: 30,
      speed: 34, state: 'wander', t: 2, telegraph: 0, cool: 0,
      tx: 900, ty: 470, scored: false
    });
    world.gathered = 5; world.crafted = 3;
    AV_stageMissionDone(world, 'fire');
    AV_stageMissionDone(world, 'roof');
    world.missionsDone = 2;
    world.hint = 'Day 3 — the camp holds. Gather, craft, and keep the fire lit.';
  } else if (name === 'night') {
    // Day 6, 02:20, Ember Flats, the Stag in the firelight.
    world.day = 6; world.time = 122; world.weather = 'clear';
    p.x = 1400; p.y = 950;
    AV_stageStructure(world, 'campfire', 1350, 920, true);
    world.inv.torch = 1;
    world.inv.wood = 12; world.inv.stone = 8; world.inv.fiber = 6;
    world.boss.x = 1650; world.boss.y = 950;
    world.boss.hp = 120; world.boss.maxHp = 120;
    world.boss.awake = true; world.boss.state = 'hunt';
    world.boss.speed = 110; world.boss.telegraph = 0.8;
    world.boss.cool = 0; world.boss.spikeHits = 0; world.boss.dmgTaken = 0;
    world.wolves.push(
      { kind: 'alpha', x: 1290, y: 890, hp: 40, maxHp: 40, speed: 95,
        state: 'orbit', t: 0, telegraph: 0, cool: 0, tx: 1290, ty: 890 },
      { kind: 'wolf', x: 1490, y: 1010, hp: 25, maxHp: 25, speed: 75,
        state: 'orbit', t: 0, telegraph: 0, cool: 0, tx: 1490, ty: 1010 },
      { kind: 'wolf', x: 1450, y: 870, hp: 25, maxHp: 25, speed: 75,
        state: 'orbit', t: 0, telegraph: 0, cool: 0, tx: 1450, ty: 870 }
    );
    world.wisps.push(
      { x: 1250, y: 1010, cool: 0, phase: 0.5 },
      { x: 1560, y: 900, cool: 0, phase: 2.1 }
    );
    world.gathered = 8; world.crafted = 4; world.wolvesRepelled = 2;
    AV_stageMissionDone(world, 'fire');
    AV_stageMissionDone(world, 'roof');
    AV_stageMissionDone(world, 'fed');
    world.missionsDone = 3;
    world.hint = 'Night 6 — the Hollow Stag is awake. Hold the firelight.';
  } else if (name === 'craft') {
    // Day 4, 15:10, the craft book open with a stocked pack.
    world.day = 4; world.time = 55; world.weather = 'clear';
    world.bookOpen = true;
    world.bookPage = 0;
    p.x = 700; p.y = 470;
    AV_stageStructure(world, 'campfire', 640, 470, true);
    AV_stageStructure(world, 'rack', 770, 470, false);
    AV_stageStructure(world, 'beacon', 840, 470, false);
    world.inv.wood = 40; world.inv.stone = 30; world.inv.fiber = 30;
    world.inv.flint = 10; world.inv.berry = 10; world.inv.mushroom = 8;
    world.inv.herb = 10; world.inv.fish = 5; world.inv.meat = 4;
    world.inv.hide = 10; world.inv.coal = 10; world.inv.rope = 4;
    world.gathered = 6; world.crafted = 6;
    AV_stageMissionDone(world, 'fire');
    AV_stageMissionDone(world, 'roof');
    world.missionsDone = 2;
    world.hint = 'The craft book is open — 28 recipes. Keys 1-9, 0 craft.';
  } else if (name === 'end') {
    // Day 7, 01:40 — victory. The beacon burns, the score is staged.
    world.day = 7; world.time = 118; world.weather = 'clear';
    p.x = 700; p.y = 520;
    AV_stageStructure(world, 'campfire', 640, 470, true);
    AV_stageStructure(world, 'leanto', 780, 440, false);
    AV_stageStructure(world, 'beacon', 700, 430, true);
    world.beaconLit = true;
    world.victory = true;
    world.over = true;
    world.overReason = 'victory';
    world.gathered = 120; world.crafted = 16; world.mealsCooked = 9;
    world.fishCaught = 6; world.wolvesRepelled = 5; world.boarsDodged = 3;
    world.wispsBanished = 4; world.bearsScared = 1;
    world.missionsDone = 7;
    for (var m = 0; m < world.missions.length; m++) world.missions[m].done = true;
    var honours = ['firstblood', 'trapper', 'anglerluck', 'nightowl', 'stagslayer', 'beaconkeeper'];
    for (var h = 0; h < honours.length; h++) AV_stageHonour(world, honours[h]);
    world.health = 92; world.hunger = 88; world.thirst = 85; world.warmth = 90;
    world.hint = 'The Ember Beacon burns — rescue is coming.';
  } else {
    // Unknown shot name: leave the fresh day-1 world as-is.
    world.hint = 'Ashenvale — survive 7 days and light the Ember Beacon.';
  }

  AV_stageFinish(world);
  return world;
}
