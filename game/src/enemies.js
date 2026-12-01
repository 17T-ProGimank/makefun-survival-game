'use strict';
/* Cinderhollow — enemies.js (builder B)
   Creature factories + steppers. All randomness flows through world.rng,
   so a seeded world is fully deterministic.
   CONTRACT DEVIATION (forced by builder A's world.js): wolf-vs-trap
   collisions are ALREADY implemented in chStepWorld (spikes 25 damage,
   snare 20 damage, trapsSprung++, wolf flees or is repelled). This file
   deliberately does NOT re-apply trap damage to wolves — doing so would
   double-charge traps and double-damage wolves every frame. chStepWolves
   only moves wolves that world.js set to 'flee' and removes them once
   they are far away (counted as repelled). Boar and bear traps ARE handled
   here, because world.js only checks traps against wolves.
   A second gap this file closes: builder A's chStepWorld never calls
   chSpawnNightCreatures, so nothing would ever spawn at nightfall.
   chMaybeSpawnNightCreatures (called from chStepWolves) fires it once per
   day-phase (daylight vs night) using a stamp on the world. Shots set the
   stamp themselves after staging so a staged shot is not re-populated. */

function chMakeWolf(world, x, y, alpha) {
  return {
    x: x, y: y,
    alpha: !!alpha,
    state: 'orbit',
    biteCooldown: 0,
    lungeTimer: 0,
    lungeX: x, lungeY: y,
    orbitDir: (world.rng() < 0.5 ? -1 : 1),
    orbitPhase: chRand(world.rng, 0, Math.PI * 2),
    walkPhase: 0,
    growlTimer: 0,
    trapCooldown: 0,
    speed: alpha ? 95 : 75,
    hp: alpha ? 40 : 25
  };
}

function chMakeWisp(world, x, y) {
  return {
    x: x, y: y,
    phase: chRand(world.rng, 0, Math.PI * 2),
    speed: 30,
    touchCooldown: 0
  };
}

function chMakeBoar(world, x, y) {
  return {
    x: x, y: y,
    state: 'graze',
    timer: chRand(world.rng, 2, 5),
    dirX: 1, dirY: 0,
    chargeX: 0, chargeY: 0,
    trapCooldown: 0,
    speed: 60,
    hp: 30
  };
}

function chMakeBear(world, x, y) {
  return {
    x: x, y: y,
    state: 'wander',
    timer: chRand(world.rng, 3, 5),
    dirX: 1, dirY: 0,
    trapCooldown: 0,
    speed: 35,
    hp: 60
  };
}

function chSpawnPosNear(world, minD, maxD) {
  var a = chRand(world.rng, 0, Math.PI * 2);
  var d = chRand(world.rng, minD, maxD);
  return {
    x: chClamp(world.player.x + Math.cos(a) * d, 60, CH_WORLD_W - 60),
    y: chClamp(world.player.y + Math.sin(a) * d, 60, CH_WORLD_H - 60)
  };
}

function chEdgePos(world) {
  var m = 80;
  var side = chRandInt(world.rng, 0, 3);
  if (side === 0) { return { x: chRand(world.rng, m, CH_WORLD_W - m), y: m }; }
  if (side === 1) { return { x: chRand(world.rng, m, CH_WORLD_W - m), y: CH_WORLD_H - m }; }
  if (side === 2) { return { x: m, y: chRand(world.rng, m, CH_WORLD_H - m) }; }
  return { x: CH_WORLD_W - m, y: chRand(world.rng, m, CH_WORLD_H - m) };
}

function chSpawnNightCreatures(world) {
  var day = world.day || 1;
  var isNight = world.time >= CH_NIGHT_START;
  var i;
  if (isNight) {
    var n = 2 + day;
    for (i = 0; i < n; i++) {
      var alpha = (day >= 3 && i === 0);
      var pos = chSpawnPosNear(world, 420, 620);
      world.wolves.push(chMakeWolf(world, pos.x, pos.y, alpha));
    }
    if (day >= 2) {
      var wp = chSpawnPosNear(world, 380, 560);
      world.wisps.push(chMakeWisp(world, wp.x, wp.y));
    }
  } else {
    /* Daylight: keep 2 boars wandering. */
    while (world.boars.length < 2) {
      var bp = chSpawnPosNear(world, 350, 600);
      world.boars.push(chMakeBoar(world, bp.x, bp.y));
    }
    /* Bear appears day 4+, max 1, near a map edge. */
    if (day >= 4 && world.bears.length < 1) {
      var edge = chEdgePos(world);
      world.bears.push(chMakeBear(world, edge.x, edge.y));
    }
  }
}

/* Fire chSpawnNightCreatures once per day-phase. Called from chStepWolves
   because builder A's chStepWorld never calls the spawner itself. */
function chMaybeSpawnNightCreatures(world) {
  var isNight = world.time >= CH_NIGHT_START;
  var stamp = world.day + (isNight ? 'N' : 'D');
  if (world.chSpawnStamp === stamp) { return; }
  world.chSpawnStamp = stamp;
  chSpawnNightCreatures(world);
}

function chKnockback(world, fromX, fromY, dist) {
  var p = world.player;
  var dx = p.x - fromX;
  var dy = p.y - fromY;
  var l = Math.sqrt(dx * dx + dy * dy) || 1;
  p.x = chClamp(p.x + (dx / l) * dist, 30, CH_WORLD_W - 30);
  p.y = chClamp(p.y + (dy / l) * dist, 30, CH_WORLD_H - 30);
  p.tx = p.x;
  p.ty = p.y;
}

function chHurtPlayer(world, dmg, fromX, fromY) {
  world.health = Math.max(0, world.health - dmg);
  world.player.hurtFlash = 1;
  chKnockback(world, fromX, fromY, 30);
  if (typeof chPlayHurt === 'function') { chPlayHurt(); }
}

/* A wolf driven off for good: +1 hide, counted as repelled. */
function chRepelWolf(world, index, w) {
  world.wolves.splice(index, 1);
  world.stats.wolvesRepelled += 1;
  world.inv.hide = (world.inv.hide || 0) + 1;
  if (typeof chAddFloat === 'function') {
    chAddFloat(world, w.x, w.y - 20, '+1 hide', '#e8c98a');
  }
}

function chStepWolves(world, dt) {
  if (world.paused || world.over || world.victory) { return; }
  if (!world.wolves) { world.wolves = []; }
  chMaybeSpawnNightCreatures(world);
  var p = world.player;
  for (var i = world.wolves.length - 1; i >= 0; i--) {
    var w = world.wolves[i];
    w.walkPhase += dt * 8;
    if (w.biteCooldown > 0) { w.biteCooldown -= dt; }
    if (w.growlTimer > 0) { w.growlTimer -= dt; }
    if (w.trapCooldown > 0) { w.trapCooldown -= dt; }
    var d = chDist(w.x, w.y, p.x, p.y);

    /* Trap damage is owned by builder A's chStepWorld — see header.
       Here we only handle a wolf that already fled (hp <= 0 is also
       removed by world.js, so this branch only sees trap survivors). */
    if (w.hp <= 0) { chRepelWolf(world, i, w); continue; }

    /* Light repels: a lit campfire or a lit torch within 90px. */
    var nearFire = chNearestCampfire(world, w.x, w.y, 90);
    var torchNear = p.torchLit && d < 90;
    if ((nearFire && nearFire.lit) || torchNear) {
      chRepelWolf(world, i, w);
      continue;
    }

    if (w.state === 'flee') {
      var fx = w.x - p.x;
      var fy = w.y - p.y;
      var fl = Math.sqrt(fx * fx + fy * fy) || 1;
      w.x += (fx / fl) * w.speed * 1.6 * dt;
      w.y += (fy / fl) * w.speed * 1.6 * dt;
      if (chDist(w.x, w.y, p.x, p.y) > 520) {
        /* Ran off for good. */
        world.wolves.splice(i, 1);
        world.stats.wolvesRepelled += 1;
        world.inv.hide = (world.inv.hide || 0) + 1;
        if (typeof chAddFloat === 'function') {
          chAddFloat(world, w.x, w.y - 20, '+1 hide', '#e8c98a');
        }
      }
      continue;
    }

    if (w.state === 'telegraph') {
      w.lungeTimer -= dt;
      if (w.lungeTimer <= 0) {
        w.state = 'lunge';
        w.lungeX = p.x;
        w.lungeY = p.y;
      }
    } else if (w.state === 'lunge') {
      var lx = w.lungeX - w.x;
      var ly = w.lungeY - w.y;
      var ll = Math.sqrt(lx * lx + ly * ly) || 1;
      var step = w.speed * 3.2 * dt;
      if (ll <= step) {
        w.x = w.lungeX;
        w.y = w.lungeY;
        w.state = 'orbit';
      } else {
        w.x += (lx / ll) * step;
        w.y += (ly / ll) * step;
      }
      if (chDist(w.x, w.y, p.x, p.y) < 34 && w.biteCooldown <= 0) {
        chHurtPlayer(world, 8, w.x, w.y);
        w.biteCooldown = 1.2;
        w.state = 'orbit';
      }
    } else {
      /* Orbit the player at ~140px until close enough to lunge. */
      w.orbitPhase += dt * w.orbitDir * 0.9;
      var tx = p.x + Math.cos(w.orbitPhase) * 140;
      var ty = p.y + Math.sin(w.orbitPhase) * 140;
      var ox = tx - w.x;
      var oy = ty - w.y;
      var ol = Math.sqrt(ox * ox + oy * oy) || 1;
      w.x += (ox / ol) * w.speed * dt;
      w.y += (oy / ol) * w.speed * dt;
      if (d < 110 && w.biteCooldown <= 0) {
        w.state = 'telegraph';
        w.lungeTimer = 0.5;
        if (typeof chAddFloat === 'function') {
          chAddFloat(world, w.x, w.y - 20, '!', '#ff5a5a');
        }
      }
    }
    w.x = chClamp(w.x, 20, CH_WORLD_W - 20);
    w.y = chClamp(w.y, 20, CH_WORLD_H - 20);
  }
}

function chStepWisps(world, dt) {
  if (world.paused || world.over || world.victory) { return; }
  if (!world.wisps) { world.wisps = []; }
  /* Wisps only exist at night — banish any that are left in daylight. */
  if (world.time < CH_NIGHT_START) {
    if (world.wisps.length > 0) {
      world.stats.wispsBanished += world.wisps.length;
      world.wisps.length = 0;
    }
    return;
  }
  var p = world.player;
  for (var i = world.wisps.length - 1; i >= 0; i--) {
    var s = world.wisps[i];
    s.phase += dt * 2;
    if (s.touchCooldown > 0) { s.touchCooldown -= dt; }
    var d = chDist(s.x, s.y, p.x, p.y);
    var nearFire = chNearestCampfire(world, s.x, s.y, 110);
    var litNear = (nearFire && nearFire.lit) || (p.torchLit && d < 110);
    var mx;
    var my;
    if (litNear) {
      mx = s.x - p.x;
      my = s.y - p.y;
    } else {
      mx = p.x - s.x;
      my = p.y - s.y;
    }
    var ml = Math.sqrt(mx * mx + my * my) || 1;
    var sp = litNear ? s.speed * 1.4 : s.speed;
    s.x += (mx / ml) * sp * dt + Math.cos(s.phase) * 14 * dt;
    s.y += (my / ml) * sp * dt + Math.sin(s.phase) * 14 * dt;
    if (chDist(s.x, s.y, p.x, p.y) < 30 && s.touchCooldown <= 0) {
      world.warmth = Math.max(0, world.warmth - 6);
      world.health = Math.max(0, world.health - 3);
      p.hurtFlash = 1;
      s.touchCooldown = 1;
      if (typeof chPlayHurt === 'function') { chPlayHurt(); }
      if (typeof chAddFloat === 'function') {
        chAddFloat(world, p.x, p.y - 24, 'The cold bites!', '#9fd8ff');
      }
    }
    s.x = chClamp(s.x, 20, CH_WORLD_W - 20);
    s.y = chClamp(s.y, 20, CH_WORLD_H - 20);
  }
}

function chStepBoars(world, dt) {
  if (world.paused || world.over || world.victory) { return; }
  if (!world.boars) { world.boars = []; }
  /* Boars only in daylight — they bed down at night. */
  if (world.time >= CH_NIGHT_START) {
    world.boars.length = 0;
    return;
  }
  var p = world.player;
  for (var i = world.boars.length - 1; i >= 0; i--) {
    var b = world.boars[i];
    if (b.timer > 0) { b.timer -= dt; }
    if (b.trapCooldown > 0) { b.trapCooldown -= dt; }
    var d = chDist(b.x, b.y, p.x, p.y);

    /* Traps (world.js only checks wolves): spikes 25, snare catches. */
    if (b.trapCooldown <= 0) {
      var caught = false;
      for (var j = world.structures.length - 1; j >= 0; j--) {
        var s = world.structures[j];
        if (chDist(b.x, b.y, s.x, s.y) > 42) { continue; }
        if (s.kind === 'spikes' && (s.charges || 0) > 0) {
          s.charges -= 1;
          b.hp -= 25;
          b.trapCooldown = 1;
          world.stats.trapsSprung += 1;
          if (typeof chAddParticles === 'function') {
            chAddParticles(world, b.x, b.y, 8, '#c9a25e');
          }
        } else if (s.kind === 'snare' && s.armed) {
          s.armed = false;
          world.structures.splice(j, 1);
          b.hp = 0;
          b.trapCooldown = 1;
          world.stats.trapsSprung += 1;
          caught = true;
          if (typeof chAddParticles === 'function') {
            chAddParticles(world, b.x, b.y, 8, '#b08954');
          }
        }
        break;
      }
      if (b.hp <= 0) {
        world.boars.splice(i, 1);
        world.stats.boarsDodged += 1;
        world.inv.hide = (world.inv.hide || 0) + 2;
        if (typeof chAddFloat === 'function') {
          chAddFloat(world, b.x, b.y - 20, caught ? 'Snare caught a boar! +2 hide' : '+2 hide', '#e8c98a');
        }
        continue;
      }
    }

    if (b.state === 'graze') {
      b.x += b.dirX * 12 * dt;
      b.y += b.dirY * 12 * dt;
      if (b.timer <= 0) {
        if (d < 320) {
          b.state = 'telegraph';
          b.timer = 0.6;
          b.dirX = (p.x - b.x) / (d || 1);
          b.dirY = (p.y - b.y) / (d || 1);
          /* Aim point: where the player stood when the boar committed.
             The dodge is judged against this fixed point, so sidestepping
             during the telegraph is what saves the player. */
          b.chargeX = p.x;
          b.chargeY = p.y;
          if (typeof chAddFloat === 'function') {
            chAddFloat(world, b.x, b.y - 20, '!', '#ff5a5a');
          }
        } else {
          b.timer = chRand(world.rng, 2, 4);
          var a = chRand(world.rng, 0, Math.PI * 2);
          b.dirX = Math.cos(a);
          b.dirY = Math.sin(a);
        }
      }
    } else if (b.state === 'telegraph') {
      if (b.timer <= 0) {
        b.state = 'charge';
        b.timer = 2.5;
      }
    } else if (b.state === 'charge') {
      b.x += b.dirX * 230 * dt;
      b.y += b.dirY * 230 * dt;
      var cx = (typeof b.chargeX === 'number' && (b.chargeX !== 0 || b.chargeY !== 0)) ? b.chargeX : p.x;
      var cy = (typeof b.chargeY === 'number' && (b.chargeX !== 0 || b.chargeY !== 0)) ? b.chargeY : p.y;
      var along = (b.x - cx) * b.dirX + (b.y - cy) * b.dirY;
      if (chDist(b.x, b.y, p.x, p.y) < 36) {
        chHurtPlayer(world, 10, b.x, b.y);
        b.state = 'graze';
        b.timer = chRand(world.rng, 2, 4);
      } else if (along > 60) {
        /* Charged past the player — dodged. The boar flees. */
        world.boars.splice(i, 1);
        world.stats.boarsDodged += 1;
        world.inv.hide = (world.inv.hide || 0) + 2;
        if (typeof chAddFloat === 'function') {
          chAddFloat(world, b.x, b.y - 20, 'Dodged! +2 hide', '#e8c98a');
        }
        continue;
      } else if (b.timer <= 0) {
        b.state = 'graze';
        b.timer = chRand(world.rng, 2, 4);
      }
    }
    b.x = chClamp(b.x, 20, CH_WORLD_W - 20);
    b.y = chClamp(b.y, 20, CH_WORLD_H - 20);
  }
}

function chStepBears(world, dt) {
  if (world.paused || world.over || world.victory) { return; }
  if (!world.bears) { world.bears = []; }
  /* Bears only from day 4. */
  if (world.day < 4) {
    world.bears.length = 0;
    return;
  }
  var p = world.player;
  for (var i = world.bears.length - 1; i >= 0; i--) {
    var b = world.bears[i];
    if (b.timer > 0) { b.timer -= dt; }
    if (b.trapCooldown > 0) { b.trapCooldown -= dt; }
    var d = chDist(b.x, b.y, p.x, p.y);

    /* Spikes hurt bears too (world.js only checks wolves): 40 damage. */
    if (b.trapCooldown <= 0) {
      for (var j = world.structures.length - 1; j >= 0; j--) {
        var s = world.structures[j];
        if (s.kind === 'spikes' && (s.charges || 0) > 0 &&
            chDist(b.x, b.y, s.x, s.y) < 40) {
          s.charges -= 1;
          b.hp -= 40;
          b.trapCooldown = 1;
          world.stats.trapsSprung += 1;
          if (typeof chAddParticles === 'function') {
            chAddParticles(world, b.x, b.y, 10, '#c9a25e');
          }
          break;
        }
      }
    }
    if (b.hp <= 0) {
      world.bears.splice(i, 1);
      world.stats.bearsScared += 1;
      world.inv.hide = (world.inv.hide || 0) + 3;
      if (typeof chAddFloat === 'function') {
        chAddFloat(world, b.x, b.y - 20, 'Bear driven off! +3 hide', '#e8c98a');
      }
      continue;
    }

    /* Torch + lantern + a lit campfire nearby keeps the bear at bay. */
    var nearFire = chNearestCampfire(world, p.x, p.y, 150);
    if (p.torchLit && p.lantern && nearFire && nearFire.lit && d < 220) {
      var ax = b.x - p.x;
      var ay = b.y - p.y;
      var al = Math.sqrt(ax * ax + ay * ay) || 1;
      b.x += (ax / al) * b.speed * 1.2 * dt;
      b.y += (ay / al) * b.speed * 1.2 * dt;
      b.state = 'wander';
    } else if (b.state === 'rear') {
      if (b.timer <= 0) {
        b.state = 'charge';
        b.timer = 1.6;
        b.dirX = (p.x - b.x) / (d || 1);
        b.dirY = (p.y - b.y) / (d || 1);
      }
    } else if (b.state === 'charge') {
      b.x += b.dirX * 170 * dt;
      b.y += b.dirY * 170 * dt;
      if (chDist(b.x, b.y, p.x, p.y) < 40) {
        chHurtPlayer(world, 18, b.x, b.y);
        b.state = 'wander';
        b.timer = chRand(world.rng, 3, 5);
      } else if (b.timer <= 0) {
        b.state = 'wander';
        b.timer = chRand(world.rng, 2, 4);
      }
    } else {
      /* Wander; rear up if the player comes within 220px. */
      if (b.timer <= 0) {
        if (d < 220) {
          b.state = 'rear';
          b.timer = 0.8;
          if (typeof chAddFloat === 'function') {
            chAddFloat(world, b.x, b.y - 20, '!', '#ff5a5a');
          }
        } else {
          var a = chRand(world.rng, 0, Math.PI * 2);
          b.dirX = Math.cos(a);
          b.dirY = Math.sin(a);
          b.timer = chRand(world.rng, 3, 6);
        }
      }
      b.x += (b.dirX || 0) * b.speed * dt;
      b.y += (b.dirY || 0) * b.speed * dt;
    }
    b.x = chClamp(b.x, 20, CH_WORLD_W - 20);
    b.y = chClamp(b.y, 20, CH_WORLD_H - 20);
  }
}
