'use strict';
/* Cinderhollow — world.js (builder A)
   World creation, deterministic growth, the per-frame step, scoring and
   small shared helpers. Subsystems owned by builder B (weather, events,
   enemies, missions) are called here through typeof guards so a missing
   file fails loudly in the console instead of silently doing nothing. */

function chCreateWorld(seed) {
  var s = (typeof seed === 'number' && isFinite(seed)) ? seed : CH_SHOT_SEED;
  var world = {
    seed: s,
    rng: chMulberry32(s),
    day: 1,
    time: 0,
    weather: 'clear',
    weatherTimer: 30,
    health: CH_HEALTH_MAX,
    hunger: CH_HUNGER_MAX,
    thirst: CH_THIRST_MAX,
    warmth: CH_WARMTH_MAX,
    score: 0,
    elapsed: 0,
    dawnCount: 0,
    victory: false,
    over: false,
    overReason: '',
    started: false,
    paused: false,
    bookOpen: false,
    muted: false,
    hint: '',
    hintTimer: 0,
    player: chCreatePlayer(),
    inv: {
      wood: 0, stone: 0, fiber: 0, flint: 0, berry: 0, mushroom: 0,
      herb: 0, fish: 0, meat: 0, hide: 0, coal: 0, meal: 0,
      cookedFish: 0, salve: 0, bandage: 0, torch: 0, lantern: 0,
      rod: 0, cloak: 0, rope: 0, waterskin: 0, axe: 0, snare: 0,
      spikes: 0, beacon: 0, flare: 0
    },
    resources: [],
    structures: [],
    wolves: [],
    wisps: [],
    boars: [],
    bears: [],
    particles: [],
    floats: [],
    fireflies: [],
    grassTufts: [],
    dirtPatches: [],
    flowers: [],
    missions: [],
    log: [],
    stats: {
      gathered: 0, craftedCount: 0, mealsCooked: 0, fishCaught: 0,
      wolvesRepelled: 0, boarsDodged: 0, wispsBanished: 0, bearsScared: 0,
      chops: 0, trapsSprung: 0
    },
    camX: 0,
    camY: 0
  };
  chGrowWorld(world);
  return world;
}

function chGrowWorld(world) {
  var rng = world.rng;
  var cx = CH_WORLD_W / 2;
  var cy = CH_WORLD_H / 2;
  var placed = [];

  function chFarEnough(x, y, minD) {
    if (chDist(x, y, cx, cy) < 120) { return false; }
    for (var i = 0; i < placed.length; i++) {
      if (chDist(x, y, placed[i].x, placed[i].y) < minD) { return false; }
    }
    return true;
  }

  function chPlaceSpot(minD) {
    for (var tries = 0; tries < 24; tries++) {
      var x = chRand(rng, 60, CH_WORLD_W - 60);
      var y = chRand(rng, 60, CH_WORLD_H - 60);
      if (chFarEnough(x, y, minD)) {
        placed.push({ x: x, y: y });
        return { x: x, y: y };
      }
    }
    /* Loose fallback: accept the last tried spot so counts stay exact. */
    var fx = chRand(rng, 60, CH_WORLD_W - 60);
    var fy = chRand(rng, 60, CH_WORLD_H - 60);
    placed.push({ x: fx, y: fy });
    return { x: fx, y: fy };
  }

  function chAddNode(kind, hp) {
    var spot = chPlaceSpot(kind === 'pond' ? 90 : 40);
    world.resources.push({ kind: kind, x: spot.x, y: spot.y, hp: hp, alive: true });
  }

  var i;
  for (i = 0; i < 130; i++) { chAddNode('tree', 3); }
  for (i = 0; i < 40; i++) { chAddNode('rock', 3); }
  for (i = 0; i < 38; i++) { chAddNode('bush', 1); }
  for (i = 0; i < 28; i++) { chAddNode('mushroom', 1); }
  for (i = 0; i < 26; i++) { chAddNode('herb', 1); }
  for (i = 0; i < 18; i++) { chAddNode('flint', 2); }
  for (i = 0; i < 8; i++) { chAddNode('pond', Infinity); }
  for (i = 0; i < 34; i++) { chAddNode('reed', 1); }

  for (i = 0; i < 650; i++) {
    world.grassTufts.push({
      x: chRand(rng, 20, CH_WORLD_W - 20),
      y: chRand(rng, 20, CH_WORLD_H - 20),
      h: chRand(rng, 5, 11),
      lean: chRand(rng, -0.4, 0.4)
    });
  }
  var chFlowerColors = ['#e8e06a', '#d96a8a', '#e8e8e8', '#c98ad9', '#e89a4a'];
  for (i = 0; i < 90; i++) {
    world.flowers.push({
      x: chRand(rng, 20, CH_WORLD_W - 20),
      y: chRand(rng, 20, CH_WORLD_H - 20),
      color: chPick(rng, chFlowerColors)
    });
  }
  for (i = 0; i < 40; i++) {
    world.fireflies.push({
      x: chRand(rng, 40, CH_WORLD_W - 40),
      y: chRand(rng, 40, CH_WORLD_H - 40),
      phase: chRand(rng, 0, Math.PI * 2),
      speed: chRand(rng, 0.4, 1.2)
    });
  }
  for (i = 0; i < 30; i++) {
    world.dirtPatches.push({
      x: chRand(rng, 60, CH_WORLD_W - 60),
      y: chRand(rng, 60, CH_WORLD_H - 60),
      r: chRand(rng, 26, 70)
    });
  }
}

function chSetHint(world, text, secs) {
  world.hint = text || '';
  world.hintTimer = (typeof secs === 'number') ? secs : 3;
}

function chNearestCampfire(world, x, y, maxD) {
  var best = null;
  var bestD = maxD;
  for (var i = 0; i < world.structures.length; i++) {
    var s = world.structures[i];
    if (s.kind !== 'campfire' || !s.lit) { continue; }
    var d = chDist(x, y, s.x, s.y);
    if (d <= bestD) { best = s; bestD = d; }
  }
  return best;
}

function chNearestStructure(world, kind, x, y, maxD) {
  var best = null;
  var bestD = maxD;
  for (var i = 0; i < world.structures.length; i++) {
    var s = world.structures[i];
    if (s.kind !== kind) { continue; }
    var d = chDist(x, y, s.x, s.y);
    if (d <= bestD) { best = s; bestD = d; }
  }
  return best;
}

function chAddFloat(world, x, y, text, color) {
  world.floats.push({ x: x, y: y, text: text, color: color || '#ffffff', life: 1.4, maxLife: 1.4 });
}

function chAddParticles(world, x, y, n, color) {
  for (var i = 0; i < n; i++) {
    var a = world.rng() * Math.PI * 2;
    var sp = chRand(world.rng, 20, 90);
    world.particles.push({
      x: x, y: y,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 20,
      life: chRand(world.rng, 0.35, 0.8), maxLife: 0.8,
      color: color || '#ffffff', size: chRand(world.rng, 2, 4.5)
    });
  }
}

function chMissionsDone(world) {
  var n = 0;
  for (var i = 0; i < world.missions.length; i++) {
    if (world.missions[i].done || world.missions[i].completed) { n++; }
  }
  return n;
}

function chScore(world) {
  var s = world.stats;
  var total = 100 * world.day
    + 10 * s.gathered
    + 25 * s.craftedCount
    + 15 * s.mealsCooked
    + 20 * s.fishCaught
    + 30 * s.wolvesRepelled
    + 15 * s.boarsDodged
    + 20 * s.wispsBanished
    + 40 * s.bearsScared
    + 25 * chMissionsDone(world)
    + (world.victory ? 500 : 0);
  return Math.round(total);
}

function chStepWorld(world, dt) {
  if (!world.started || world.paused || world.over || world.victory) { return; }
  if (!(dt > 0)) { return; }
  dt = Math.min(dt, 0.05);
  world.elapsed += dt;

  /* --- clock: a day lasts ~150 real seconds --- */
  world.time += dt * (CH_DAY_MINUTES / CH_DAY_REAL_SECONDS);
  if (world.time >= CH_DAY_MINUTES) {
    world.time -= CH_DAY_MINUTES;
    world.day += 1;
    world.dawnCount += 1;
    world.health = Math.min(CH_HEALTH_MAX, world.health + 10);
    world.wisps.length = 0;
    world.log.push('Day ' + world.day + ' dawns');
    chSetHint(world, 'Day ' + world.day + ' dawns — the beacon waits.', 4);
    if (world.day > CH_TOTAL_DAYS) {
      world.over = true;
      world.overReason = 'The seventh night passed and the beacon was never lit — the rescue ship sailed on by.';
      world.score = chScore(world);
      return;
    }
  }

  if (world.hintTimer > 0) {
    world.hintTimer -= dt;
    if (world.hintTimer <= 0) { world.hint = ''; }
  }
  if (world.player.hurtFlash > 0) { world.player.hurtFlash -= dt; }

  /* --- builder-B subsystems: fail loudly if a file is missing --- */
  if (typeof chStepWeather === 'function') { chStepWeather(world, dt); }
  else { console.error('chStepWorld: chStepWeather is missing (weather.js not loaded)'); }
  if (typeof chStepEvents === 'function') { chStepEvents(world, dt); }
  else { console.error('chStepWorld: chStepEvents is missing (events.js not loaded)'); }
  if (typeof chStepWolves === 'function') { chStepWolves(world, dt); }
  else { console.error('chStepWorld: chStepWolves is missing (enemies.js not loaded)'); }
  if (typeof chStepWisps === 'function') { chStepWisps(world, dt); }
  else { console.error('chStepWorld: chStepWisps is missing (enemies.js not loaded)'); }
  if (typeof chStepBoars === 'function') { chStepBoars(world, dt); }
  else { console.error('chStepWorld: chStepBoars is missing (enemies.js not loaded)'); }
  if (typeof chStepBears === 'function') { chStepBears(world, dt); }
  else { console.error('chStepWorld: chStepBears is missing (enemies.js not loaded)'); }
  if (typeof chUpdateMissions === 'function') { chUpdateMissions(world); }
  else { console.error('chStepWorld: chUpdateMissions is missing (missions.js not loaded)'); }

  var p = world.player;
  var isNight = world.time >= CH_NIGHT_START;
  var isDusk = world.time >= CH_DUSK_START && world.time < CH_NIGHT_START;

  /* --- warmth: fire, torch and cloak blunt the night cold --- */
  var nearFire = chNearestCampfire(world, p.x, p.y, 220);
  var nearLantern = chNearestStructure(world, 'lantern', p.x, p.y, 170);
  /* A lean-to shelter within 120px halves the night-cold drain and
     lets the player slowly recover while sheltering (crafting.js). */
  var nearShelter = chNearestStructure(world, 'shelter', p.x, p.y, 120);
  var warmed = !!nearFire || !!(nearLantern && nearLantern.lit);
  if (warmed) {
    world.warmth = Math.min(CH_WARMTH_MAX, world.warmth + 6 * dt);
  } else if (isNight || isDusk) {
    var drain = 1.2;
    if (p.torchLit) { drain = 0.5; }
    if (p.cloak) { drain *= 0.55; }
    if (nearShelter) { drain *= 0.5; }
    if (world.weather === 'blizzard') { drain += 1.1; }
    else if (world.weather === 'rain') { drain += 0.5; }
    world.warmth -= drain * dt;
  } else if (world.weather === 'blizzard') {
    world.warmth -= 0.8 * dt;
  } else if (world.weather === 'rain') {
    world.warmth -= 0.3 * dt;
  } else {
    world.warmth = Math.min(CH_WARMTH_MAX, world.warmth + 0.8 * dt);
  }
  world.warmth = chClamp(world.warmth, 0, CH_WARMTH_MAX);

  /* --- hunger / thirst drains --- */
  world.hunger = chClamp(world.hunger - 0.9 * dt, 0, CH_HUNGER_MAX);
  world.thirst = chClamp(world.thirst - 1.1 * dt, 0, CH_THIRST_MAX);

  /* --- starving, parched or freezing hurts; fed and warm heals --- */
  if (world.hunger <= 0) { world.health -= 2 * dt; }
  if (world.thirst <= 0) { world.health -= 2.5 * dt; }
  if (world.warmth <= 0) { world.health -= 2 * dt; }
  if (world.hunger > 50 && world.thirst > 50 && world.warmth > 50 && world.health > 0) {
    world.health = Math.min(CH_HEALTH_MAX, world.health + 1.2 * dt);
  }
  /* Sheltering at night slowly mends the player. */
  if (nearShelter && (isNight || isDusk) && world.health > 0) {
    world.health = Math.min(CH_HEALTH_MAX, world.health + 0.8 * dt);
  }
  world.health = chClamp(world.health, 0, CH_HEALTH_MAX);

  /* --- campfire fuel burn --- */
  for (var i = 0; i < world.structures.length; i++) {
    var st = world.structures[i];
    if (st.kind === 'campfire' && st.lit) {
      st.fuel = (typeof st.fuel === 'number' ? st.fuel : 100) - 0.4 * dt;
      if (st.fuel <= 0) {
        st.fuel = 0;
        st.lit = false;
        world.log.push('A campfire burned out');
        chSetHint(world, 'A campfire burned out — feed it wood.', 3);
      }
    }
  }

  /* --- traps: spikes and snares hurt wolves that blunder into them --- */
  for (var si = 0; si < world.structures.length; si++) {
    var trap = world.structures[si];
    if (trap.kind === 'spikes' && trap.charges > 0) {
      for (var wi = world.wolves.length - 1; wi >= 0; wi--) {
        var w = world.wolves[wi];
        if (chDist(w.x, w.y, trap.x, trap.y) < 46) {
          trap.charges -= 1;
          w.hp -= 25;
          world.stats.trapsSprung += 1;
          chAddParticles(world, w.x, w.y, 10, '#c9a25e');
          if (w.hp <= 0) {
            world.wolves.splice(wi, 1);
            world.stats.wolvesRepelled += 1;
            chAddFloat(world, w.x, w.y, 'Wolf driven off!', '#ffd27a');
          } else {
            w.state = 'flee';
          }
          break;
        }
      }
    } else if (trap.kind === 'snare' && trap.armed) {
      for (var wj = world.wolves.length - 1; wj >= 0; wj--) {
        var w2 = world.wolves[wj];
        if (chDist(w2.x, w2.y, trap.x, trap.y) < 42) {
          trap.armed = false;
          w2.hp -= 20;
          world.stats.trapsSprung += 1;
          chAddParticles(world, w2.x, w2.y, 10, '#b08954');
          if (w2.hp <= 0) {
            world.wolves.splice(wj, 1);
            world.stats.wolvesRepelled += 1;
            chAddFloat(world, w2.x, w2.y, 'Snare caught a wolf!', '#ffd27a');
          } else {
            w2.state = 'flee';
          }
          break;
        }
      }
    }
  }

  /* --- beacon win check --- */
  for (var bi = 0; bi < world.structures.length; bi++) {
    if (world.structures[bi].kind === 'beacon' && world.structures[bi].lit) {
      world.victory = true;
      world.log.push('The beacon is lit — rescue is coming');
      if (typeof chPlayWin === 'function') { chPlayWin(); }
      break;
    }
  }

  /* --- particles / floats / fireflies --- */
  for (var pi = world.particles.length - 1; pi >= 0; pi--) {
    var pt = world.particles[pi];
    pt.life -= dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    if (pt.life <= 0) { world.particles.splice(pi, 1); }
  }
  for (var fi = world.floats.length - 1; fi >= 0; fi--) {
    var fl = world.floats[fi];
    fl.life -= dt;
    fl.y -= 22 * dt;
    if (fl.life <= 0) { world.floats.splice(fi, 1); }
  }
  for (var gi = 0; gi < world.fireflies.length; gi++) {
    world.fireflies[gi].phase += dt * world.fireflies[gi].speed;
  }

  /* --- death checks --- */
  if (world.health <= 0) {
    world.health = 0;
    world.over = true;
    if (world.hunger <= 0) { world.overReason = 'Wren starved in the hollow.'; }
    else if (world.thirst <= 0) { world.overReason = 'Wren died of thirst.'; }
    else if (world.warmth <= 0) { world.overReason = 'Wren froze on a cold night.'; }
    else { world.overReason = 'Wren did not survive the hollow.'; }
    world.log.push('Wren fell: ' + world.overReason);
  }

  world.score = chScore(world);
}
