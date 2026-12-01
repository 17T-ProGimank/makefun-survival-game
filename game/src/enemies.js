'use strict';
/* Emberwood — creatures: thornboars, gloomwolves, night wisps.
   Classic script, loaded after world.js / player.js (uses ewRand,
   ewRandInt, ewClamp, ewDist, ewNearestCampfire, ewTakeDamage,
   EW_ constants). No drawing here. */

function ewInPond(world, x, y) {
  var p = world.pond;
  if (!p) return false;
  var dx = (x - p.x) / (p.rx || 200);
  var dy = (y - p.y) / (p.ry || 120);
  return (dx * dx + dy * dy) < 1;
}

function ewPushOutOfPond(world, x, y) {
  var p = world.pond;
  if (!p || !ewInPond(world, x, y)) return { x: x, y: y };
  var dx = x - p.x, dy = y - p.y;
  var d = Math.sqrt(dx * dx + dy * dy) || 1;
  var rx = p.rx || 200, ry = p.ry || 120;
  var s = 1.05 / Math.sqrt((dx * dx) / (rx * rx) + (dy * dy) / (ry * ry));
  return { x: p.x + dx * s, y: p.y + dy * s };
}

function ewSpawnPointAt(world, distMin, distMax) {
  var x = world.player.x, y = world.player.y, i, a, d, px, py;
  for (i = 0; i < 10; i++) {
    a = ewRand(world.rng, 0, Math.PI * 2);
    d = ewRand(world.rng, distMin, distMax);
    px = ewClamp(world.player.x + Math.cos(a) * d, 60, EW_WORLD_W - 60);
    py = ewClamp(world.player.y + Math.sin(a) * d, 60, EW_WORLD_H - 60);
    if (!ewInPond(world, px, py)) return { x: px, y: py };
  }
  return { x: x, y: y };
}

/* ---- Thornboars ---- */

function ewSpawnBoar(world, x, y) {
  var p;
  if (typeof x !== 'number' || typeof y !== 'number') {
    p = ewSpawnPointAt(world, 320, 700);
    x = p.x; y = p.y;
  }
  var q = ewPushOutOfPond(world, x, y);
  world.boars.push({
    x: ewClamp(q.x, 40, EW_WORLD_W - 40),
    y: ewClamp(q.y, 40, EW_WORLD_H - 40),
    state: 'roam', timer: ewRand(world.rng, 0, 2),
    dirX: 1, dirY: 0, walkPhase: ewRand(world.rng, 0, 6),
    cooldown: 0, hitDone: false
  });
}

function ewUpdateBoars(world, dt) {
  var i, b, dx, dy, d, nx, ny;
  for (i = 0; i < world.boars.length; i++) {
    b = world.boars[i];
    if (b.cooldown > 0) b.cooldown -= dt;
    if (b.state === 'roam') {
      b.timer -= dt;
      if (b.timer <= 0) {
        var a = ewRand(world.rng, 0, Math.PI * 2);
        b.dirX = Math.cos(a); b.dirY = Math.sin(a);
        b.timer = ewRand(world.rng, 1.5, 3.5);
      }
      nx = b.x + b.dirX * 42 * dt;
      ny = b.y + b.dirY * 42 * dt;
      if (ewInPond(world, nx, ny)) {
        b.dirX = -b.dirX; b.dirY = -b.dirY;
        nx = b.x + b.dirX * 42 * dt; ny = b.y + b.dirY * 42 * dt;
      }
      b.x = ewClamp(nx, 40, EW_WORLD_W - 40);
      b.y = ewClamp(ny, 40, EW_WORLD_H - 40);
      b.walkPhase += dt * 5;
      dx = world.player.x - b.x; dy = world.player.y - b.y;
      d = Math.sqrt(dx * dx + dy * dy);
      if (d < 190 && b.cooldown <= 0 && !world.over) {
        b.state = 'telegraph';
        b.timer = 0.5;
        b.dirX = dx / (d || 1); b.dirY = dy / (d || 1);
      }
    } else if (b.state === 'telegraph') {
      b.timer -= dt;
      b.walkPhase += dt * 22;
      dx = world.player.x - b.x; dy = world.player.y - b.y;
      d = Math.sqrt(dx * dx + dy * dy) || 1;
      b.dirX = dx / d; b.dirY = dy / d;
      if (b.timer <= 0) {
        b.state = 'charge';
        b.timer = 0.9;
        b.hitDone = false;
      }
    } else if (b.state === 'charge') {
      b.timer -= dt;
      b.walkPhase += dt * 18;
      nx = b.x + b.dirX * 330 * dt;
      ny = b.y + b.dirY * 330 * dt;
      if (!ewInPond(world, nx, ny)) {
        b.x = ewClamp(nx, 40, EW_WORLD_W - 40);
        b.y = ewClamp(ny, 40, EW_WORLD_H - 40);
      }
      dx = world.player.x - b.x; dy = world.player.y - b.y;
      d = Math.sqrt(dx * dx + dy * dy);
      if (!b.hitDone && d < 42) {
        b.hitDone = true;
        ewTakeDamage(world, 8, b.x, b.y);
        b.state = 'roam';
        b.timer = ewRand(world.rng, 1.5, 3);
        b.cooldown = 2;
      } else if (b.timer <= 0) {
        b.state = 'roam';
        b.timer = ewRand(world.rng, 1.5, 3);
        b.cooldown = 2;
        if (!b.hitDone) world.boarsDodged += 1;
      }
    }
  }
}

/* ---- Gloomwolves ---- */

function ewSpawnNightWolves(world) {
  var n = 3, i, p, alpha;
  for (i = 0; i < n; i++) {
    p = ewSpawnPointAt(world, 700, 900);
    world.wolves.push({
      x: p.x, y: p.y, alpha: false, state: 'stalk',
      biteCooldown: 0, lungeTimer: 0, lungeX: 0, lungeY: 0,
      orbitDir: (i % 2 === 0) ? 1 : -1,
      orbitPhase: ewRand(world.rng, 0, Math.PI * 2),
      walkPhase: ewRand(world.rng, 0, 6), growlTimer: 0,
      speed: 74
    });
  }
  if (world.day >= 2) {
    p = ewSpawnPointAt(world, 700, 900);
    world.wolves.push({
      x: p.x, y: p.y, alpha: true, state: 'stalk',
      biteCooldown: 0, lungeTimer: 0, lungeX: 0, lungeY: 0,
      orbitDir: 1, orbitPhase: ewRand(world.rng, 0, Math.PI * 2),
      walkPhase: 0, growlTimer: 0, speed: 88
    });
  }
}

function ewPlayerInFirelight(world) {
  if (world.player.torch) return true;
  var f = ewNearestCampfire(world, world.player.x, world.player.y, EW_CAMPFIRE_LIGHT);
  return !!f;
}

function ewUpdateWolves(world, dt) {
  var i, w, dx, dy, d, fire, fireDist, nx, ny, a, tx, ty, td;
  for (i = world.wolves.length - 1; i >= 0; i--) {
    w = world.wolves[i];
    if (w.state === 'gone') { world.wolves.splice(i, 1); continue; }
    if (w.biteCooldown > 0) w.biteCooldown -= dt;
    if (w.growlTimer > 0) w.growlTimer -= dt;
    dx = world.player.x - w.x; dy = world.player.y - w.y;
    d = Math.sqrt(dx * dx + dy * dy) || 1;
    fire = ewNearestCampfire(world, w.x, w.y, 100000);
    fireDist = w.alpha ? EW_ALPHA_FIRE_DISTANCE : EW_WOLF_FIRE_DISTANCE;

    if (!ewIsNight(world)) {
      w.state = 'flee';
    }

    if (w.state === 'stalk') {
      nx = w.x + (dx / d) * w.speed * dt;
      ny = w.y + (dy / d) * w.speed * dt;
      w.walkPhase += dt * 8;
      if (d < 430) w.state = 'orbit';
    } else if (w.state === 'orbit') {
      w.orbitPhase += dt * 0.55 * w.orbitDir;
      var radius = fireDist + 45;
      var ox = world.player.x + Math.cos(w.orbitPhase) * radius;
      var oy = world.player.y + Math.sin(w.orbitPhase) * radius;
      var ex = ox - w.x, ey = oy - w.y;
      var ed = Math.sqrt(ex * ex + ey * ey) || 1;
      var sp = 58;
      nx = w.x + (ex / ed) * sp * dt;
      ny = w.y + (ey / ed) * sp * dt;
      w.walkPhase += dt * 7;
      if (!ewPlayerInFirelight(world) && d < 260 && w.biteCooldown <= 0 && !world.over) {
        w.state = 'lunge';
        w.lungeTimer = 0.45;
        w.lungeX = world.player.x; w.lungeY = world.player.y;
      } else if (d > 520) {
        w.state = 'stalk';
      }
    } else if (w.state === 'lunge') {
      w.lungeTimer -= dt;
      w.walkPhase += dt * 20;
      nx = w.x; ny = w.y;
      if (w.lungeTimer <= 0) {
        tx = w.lungeX - w.x; ty = w.lungeY - w.y;
        td = Math.sqrt(tx * tx + ty * ty) || 1;
        nx = w.x + (tx / td) * 430 * dt;
        ny = w.y + (ty / td) * 430 * dt;
        w.walkPhase += dt * 14;
        var ndx = world.player.x - nx, ndy = world.player.y - ny;
        var nd = Math.sqrt(ndx * ndx + ndy * ndy);
        if (nd < 36 && w.biteCooldown <= 0) {
          ewTakeDamage(world, w.alpha ? 14 : 9, w.x, w.y);
          w.biteCooldown = 1.1;
          w.state = 'orbit';
          w.orbitPhase = Math.atan2(w.y - world.player.y, w.x - world.player.x);
          nx = w.x + (w.x - world.player.x) * 0.12;
          ny = w.y + (w.y - world.player.y) * 0.12;
        } else if (td < 26) {
          w.state = 'orbit';
          w.orbitPhase = Math.atan2(w.y - world.player.y, w.x - world.player.x);
        }
      }
    } else if (w.state === 'flee') {
      nx = w.x - (dx / d) * 150 * dt;
      ny = w.y - (dy / d) * 150 * dt;
      w.walkPhase += dt * 10;
      if (d > 950) { w.state = 'gone'; continue; }
    } else {
      nx = w.x; ny = w.y;
    }

    if (fire) {
      var fdx = nx - fire.x, fdy = ny - fire.y;
      var fd = Math.sqrt(fdx * fdx + fdy * fdy);
      if (fd < fireDist && fd > 0.01) {
        nx = fire.x + (fdx / fd) * fireDist;
        ny = fire.y + (fdy / fd) * fireDist;
      }
    }
    if (ewInPond(world, nx, ny)) {
      var q = ewPushOutOfPond(world, nx, ny);
      nx = q.x; ny = q.y;
    }
    w.x = ewClamp(nx, 40, EW_WORLD_W - 40);
    w.y = ewClamp(ny, 40, EW_WORLD_H - 40);
  }
}

/* ---- Night wisps ---- */

function ewSpawnNightWisps(world) {
  var i, p;
  for (i = 0; i < 2; i++) {
    p = ewSpawnPointAt(world, 500, 700);
    world.wisps.push({
      x: p.x, y: p.y,
      phase: ewRand(world.rng, 0, Math.PI * 2),
      speed: 55, touchCooldown: 0
    });
  }
}

function ewUpdateWisps(world, dt) {
  var i, s, dx, dy, d, speed, fire, fdx, fdy, fd;
  for (i = 0; i < world.wisps.length; i++) {
    s = world.wisps[i];
    if (s.touchCooldown > 0) s.touchCooldown -= dt;
    s.phase += dt * 2.2;
    dx = world.player.x - s.x; dy = world.player.y - s.y;
    d = Math.sqrt(dx * dx + dy * dy) || 1;
    speed = (world.day >= 3) ? 70 : 55;
    fire = ewNearestCampfire(world, s.x, s.y, EW_WISP_FIRE_DISTANCE);
    var fleeing = !!fire;
    var fx = 0, fy = 0;
    if (fire) { fx = s.x - fire.x; fy = s.y - fire.y; }
    if (world.player.torch && d < EW_TORCH_LIGHT) {
      fleeing = true; fx = s.x - world.player.x; fy = s.y - world.player.y;
    }
    if (fleeing) {
      var fl = Math.sqrt(fx * fx + fy * fy) || 1;
      s.x += (fx / fl) * 90 * dt;
      s.y += (fy / fl) * 90 * dt;
    } else if (ewIsNight(world)) {
      var bobX = Math.cos(s.phase) * 22;
      var bobY = Math.sin(s.phase * 1.3) * 22;
      var tx = world.player.x + bobX - s.x;
      var ty = world.player.y + bobY - s.y;
      var tl = Math.sqrt(tx * tx + ty * ty) || 1;
      s.x += (tx / tl) * speed * dt;
      s.y += (ty / tl) * speed * dt;
    }
    s.x = ewClamp(s.x, 40, EW_WORLD_W - 40);
    s.y = ewClamp(s.y, 40, EW_WORLD_H - 40);
    dx = world.player.x - s.x; dy = world.player.y - s.y;
    d = Math.sqrt(dx * dx + dy * dy);
    if (d < 26 && s.touchCooldown <= 0 && !world.over && ewIsNight(world)) {
      ewTakeDamage(world, EW_WISP_TOUCH_DAMAGE, s.x, s.y);
      s.touchCooldown = 1.2;
    }
  }
}
