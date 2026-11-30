// Emberwood: the threats. One clear job: the gloomwolves that hunt at
// night, and the thornboars that charge by day. Both are honest about
// firelight — wolves will not cross it, boars will not leave the daylight.
'use strict';

/** Spawn one wolf at the world's edge, away from the player. */
function ewSpawnWolf(world, alpha) {
  var p = world.player;
  var angle = world.rng() * Math.PI * 2;
  var x = ewClamp(p.x + Math.cos(angle) * ewRand(world.rng, 700, 950), 60, EW_WORLD_W - 60);
  var y = ewClamp(p.y + Math.sin(angle) * ewRand(world.rng, 700, 950), 60, EW_WORLD_H - 60);
  world.wolves.push({
    x: x, y: y, alpha: !!alpha,
    state: 'stalk', // stalk | lunge | flee
    speed: alpha ? 148 : 112,
    biteCooldown: 0, lungeTimer: 0, lungeX: 0, lungeY: 0,
    orbitDir: world.rng() < 0.5 ? -1 : 1,
    orbitPhase: world.rng() * 6.28,
    walkPhase: world.rng() * 6.28,
    growlTimer: ewRand(world.rng, 2, 6),
  });
}

/** Nightfall: the pack comes out — two wolves plus one per day survived. */
function ewSpawnNightWolves(world) {
  var count = Math.min(2 + world.day, 6);
  for (var i = 0; i < count; i += 1) ewSpawnWolf(world, false);
  if (world.day >= 2) ewSpawnWolf(world, true); // the alpha joins from night two
}

/** One wolf step: stalk, circle the firelight, lunge at the unwary. */
function ewUpdateWolves(world, dt) {
  var p = world.player;
  for (var i = 0; i < world.wolves.length; i += 1) {
    var w = world.wolves[i];
    if (w.biteCooldown > 0) w.biteCooldown -= dt;
    if (w.growlTimer > 0) w.growlTimer -= dt;
    w.walkPhase += dt * 9;
    var d = ewDist(w.x, w.y, p.x, p.y);
    var fire = ewNearestCampfire(world, p.x, p.y, EW_CAMPFIRE_LIGHT);
    var fireDist = w.alpha ? EW_ALPHA_FIRE_DISTANCE : EW_WOLF_FIRE_DISTANCE;
    var playerLit = !!fire;

    if (w.state === 'flee') {
      // Dawn sends the pack running for the treeline.
      var fx = w.x - EW_WORLD_W / 2, fy = w.y - EW_WORLD_H / 2;
      var fl = Math.max(1, Math.sqrt(fx * fx + fy * fy));
      w.x += (fx / fl) * 260 * dt;
      w.y += (fy / fl) * 260 * dt;
      if (w.x < 20 || w.x > EW_WORLD_W - 20 || w.y < 20 || w.y > EW_WORLD_H - 20) {
        world.wolves.splice(i, 1);
        i -= 1;
      }
      continue;
    }

    if (w.state === 'lunge') {
      w.lungeTimer -= dt;
      w.x += w.lungeX * 265 * dt;
      w.y += w.lungeY * 265 * dt;
      if (ewDist(w.x, w.y, p.x, p.y) < 30 && w.biteCooldown <= 0) {
        var sheltered = !!ewNearestShelter(world, p.x, p.y, 130);
        var damage = w.alpha ? 16 : 12;
        if (sheltered) damage = Math.ceil(damage / 2);
        ewHurtPlayer(world, damage, w.x, w.y);
        w.biteCooldown = 1.4;
        w.state = 'stalk';
      }
      if (w.lungeTimer <= 0) w.state = 'stalk';
      continue;
    }

    // Stalk: close in, but never cross the firelight.
    if (playerLit && d < fireDist + 60) {
      // Circle the fire's edge, pacing, waiting for a mistake.
      w.orbitPhase += w.orbitDir * dt * 0.55;
      var ox = p.x + Math.cos(w.orbitPhase) * (fireDist + 20);
      var oy = p.y + Math.sin(w.orbitPhase) * (fireDist + 20);
      var odx = ox - w.x, ody = oy - w.y;
      var od = Math.max(1, Math.sqrt(odx * odx + ody * ody));
      w.x += (odx / od) * w.speed * 0.7 * dt;
      w.y += (ody / od) * w.speed * 0.7 * dt;
    } else if (d > 170) {
      w.x += ((p.x - w.x) / d) * w.speed * dt;
      w.y += ((p.y - w.y) / d) * w.speed * dt;
    } else if (!playerLit && d < 150 && w.biteCooldown <= 0) {
      // Close, dark, unwary: lunge.
      w.state = 'lunge';
      w.lungeTimer = 0.55;
      w.lungeX = (p.x - w.x) / d;
      w.lungeY = (p.y - w.y) / d;
    } else {
      // Too close to bite yet — drift sideways, circling for an opening.
      w.orbitPhase += w.orbitDir * dt * 1.1;
      w.x += Math.cos(w.orbitPhase) * w.speed * 0.45 * dt;
      w.y += Math.sin(w.orbitPhase) * w.speed * 0.45 * dt;
    }
    if (w.growlTimer <= 0) {
      w.growlTimer = ewRand(world.rng, 4, 9);
      if (typeof ewSfxGrowl === 'function') ewSfxGrowl(d);
    }
  }
}

/** Spawn a thornboar — the Hollow's daytime hazard. */
function ewSpawnBoar(world, x, y) {
  world.boars.push({
    x: x, y: y, state: 'wander', // wander | telegraph | charge | rest
    tx: x, ty: y, chargeX: 0, chargeY: 0,
    timer: ewRand(world.rng, 2, 6), cooldown: 0,
    walkPhase: world.rng() * 6.28, dirX: 1,
  });
}

/** One boar step: wander, paw the ground, charge, then think better of it. */
function ewUpdateBoars(world, dt) {
  var p = world.player;
  var night = ewIsNight(world);
  for (var i = 0; i < world.boars.length; i += 1) {
    var b = world.boars[i];
    b.walkPhase += dt * 7;
    if (b.cooldown > 0) b.cooldown -= dt;
    if (night) {
      // Boars bed down at night: still, harmless, asleep in the grass.
      b.state = 'rest';
      continue;
    }
    if (b.state === 'rest') b.state = 'wander';
    var d = ewDist(b.x, b.y, p.x, p.y);
    if (b.state === 'wander') {
      b.timer -= dt;
      if (b.timer <= 0) {
        var a = world.rng() * Math.PI * 2;
        b.tx = ewClamp(b.x + Math.cos(a) * 260, 60, EW_WORLD_W - 60);
        b.ty = ewClamp(b.y + Math.sin(a) * 260, 60, EW_WORLD_H - 60);
        b.timer = ewRand(world.rng, 3, 7);
      }
      var dx = b.tx - b.x, dy = b.ty - b.y;
      var dd = Math.sqrt(dx * dx + dy * dy);
      if (dd > 12) {
        b.x += (dx / dd) * 46 * dt;
        b.y += (dy / dd) * 46 * dt;
        b.dirX = dx >= 0 ? 1 : -1;
      }
      if (d < 150 && b.cooldown <= 0) {
        b.state = 'telegraph';
        b.timer = 0.45;
        if (typeof ewSfxSnort === 'function') ewSfxSnort();
      }
    } else if (b.state === 'telegraph') {
      b.timer -= dt;
      if (b.timer <= 0) {
        b.state = 'charge';
        b.timer = 1.05;
        var cd = Math.max(1, d);
        b.chargeX = (p.x - b.x) / cd;
        b.chargeY = (p.y - b.y) / cd;
      }
    } else if (b.state === 'charge') {
      b.timer -= dt;
      b.x += b.chargeX * 285 * dt;
      b.y += b.chargeY * 285 * dt;
      b.dirX = b.chargeX >= 0 ? 1 : -1;
      if (ewDist(b.x, b.y, p.x, p.y) < 32) {
        ewHurtPlayer(world, 8, b.x, b.y);
        world.boarsDodged += 0;
        b.state = 'wander';
        b.cooldown = 8;
        b.timer = 4;
      } else if (b.timer <= 0) {
        b.state = 'wander';
        b.cooldown = 8;
        b.timer = ewRand(world.rng, 4, 8);
        world.boarsDodged += 1;
      }
    }
    b.x = ewClamp(b.x, 40, EW_WORLD_W - 40);
    b.y = ewClamp(b.y, 40, EW_WORLD_H - 40);
  }
}
