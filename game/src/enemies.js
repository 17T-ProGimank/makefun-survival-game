/* Ashenvale — enemies.js (Builder B)
 * Wolves (night, alpha from day 3), wisps (night 2+), boars (day),
 * bears (day 4+, at most one), and the Hollow Stag boss (nights 6-7).
 * Traps: spikes 25 damage per step (3 charges), snare 20 damage then
 * consumed. Hide: wolf repel +1, boar dodge +2, bear scare +3,
 * stag repel +5.
 *
 * Spawn guard: one spawn per day-phase. phaseKey = day*10 + (night
 * ? 1 : 0). AV_stepEnemies spawns only when world.spawnStamp !==
 * phaseKey, then sets spawnStamp = phaseKey. shots.js sets
 * world.spawnStamp to the current phase after staging, so a staged
 * screenshot never respawns.
 *
 * AV_stepBuilding (building.js) is called at the top here because
 * AV_stepWorld does not call it anywhere else.
 */
'use strict';

function AV_addHide(world, n) {
  world.inv.hide += n;
  AV_float(world, world.player.x, world.player.y - 44, '+' + n + ' hide', '#d8b98a');
}

function AV_dist2(ax, ay, bx, by) {
  var dx = ax - bx, dy = ay - by;
  return dx * dx + dy * dy;
}

function AV_moveToward(e, tx, ty, speed, dt) {
  var dx = tx - e.x, dy = ty - e.y;
  var d = Math.sqrt(dx * dx + dy * dy);
  if (d < 1) return;
  e.x += dx / d * speed * dt;
  e.y += dy / d * speed * dt;
}

function AV_spawnPointNear(world, range) {
  var p = world.player;
  var a = world.rng() * Math.PI * 2;
  var r = range * (0.8 + world.rng() * 0.4);
  return {
    x: AV_clamp(p.x + Math.cos(a) * r, 40, world.width - 40),
    y: AV_clamp(p.y + Math.sin(a) * r, 40, world.height - 40)
  };
}

// ---- wolves --------------------------------------------------------------

function AV_spawnWolf(world, isAlpha) {
  var pt = AV_spawnPointNear(world, 360);
  world.wolves.push({
    kind: isAlpha ? 'alpha' : 'wolf',
    x: pt.x, y: pt.y,
    hp: isAlpha ? 40 : 25, maxHp: isAlpha ? 40 : 25,
    speed: isAlpha ? 95 : 75,
    state: 'orbit', t: 0, telegraph: 0, cool: 0,
    tx: pt.x, ty: pt.y
  });
}

function AV_nearTower(world, range) {
  var p = world.player;
  for (var i = 0; i < world.structures.length; i++) {
    var s = world.structures[i];
    if (s.kind === 'tower') {
      var dx = s.x - p.x, dy = s.y - p.y;
      if (dx * dx + dy * dy < range * range) return true;
    }
  }
  return false;
}

function AV_repelWolf(world, i, why) {
  world.wolves.splice(i, 1);
  world.wolvesRepelled++;
  AV_addHide(world, 1);
  AV_toast(world, 'A wolf is driven off' + (why ? ' (' + why + ')' : '') + '. (+1 hide)');
  if (typeof AV_sfx === 'function') AV_sfx(world, 'hit');
}

function AV_stepWolves(world, dt) {
  var p = world.player;
  var nearFire = AV_nearLitFire(world, AV_CONFIG.REPEL_RANGE);
  var hasTorch = world.inv.torch > 0;
  var nearTower = AV_nearTower(world, AV_TOWER_REPEL_RANGE);
  for (var i = world.wolves.length - 1; i >= 0; i--) {
    var w = world.wolves[i];
    if (w.cool > 0) w.cool -= dt;
    var d = Math.sqrt(AV_dist2(w.x, w.y, p.x, p.y));

    // Repelled by light / fire / tower: flee, then count as repelled.
    var repellent = (nearFire && d < AV_CONFIG.REPEL_RANGE) ||
      (hasTorch && d < AV_CONFIG.REPEL_RANGE) ||
      (nearTower && d < 200);
    if (repellent || w.state === 'flee') {
      w.state = 'flee';
      var fx = w.x - p.x, fy = w.y - p.y;
      var fd = Math.sqrt(fx * fx + fy * fy) || 1;
      w.x += fx / fd * w.speed * 1.3 * dt;
      w.y += fy / fd * w.speed * 1.3 * dt;
      w.x = AV_clamp(w.x, 20, world.width - 20);
      w.y = AV_clamp(w.y, 20, world.height - 20);
      if (Math.sqrt(AV_dist2(w.x, w.y, p.x, p.y)) > 340) {
        AV_repelWolf(world, i, nearTower ? 'the watchtower' : 'the light');
      }
      continue;
    }

    if (w.state === 'telegraph') {
      w.telegraph -= dt;
      if (w.telegraph <= 0) {
        w.telegraph = 0;
        w.state = 'lunge';
        w.tx = p.x; w.ty = p.y;
      }
      continue;
    }
    if (w.state === 'lunge') {
      AV_moveToward(w, w.tx, w.ty, w.speed * 2.4, dt);
      var ld = Math.sqrt(AV_dist2(w.x, w.y, p.x, p.y));
      if (ld < 30) {
        AV_damagePlayer(world, 8, 'A wolf bites Ash');
        if (typeof AV_sfx === 'function') AV_sfx(world, 'hit');
        w.state = 'orbit'; w.cool = 1.2;
      } else if (Math.sqrt(AV_dist2(w.x, w.y, w.tx, w.ty)) < 12) {
        w.state = 'orbit'; w.cool = 1.2;
      }
      continue;
    }
    // Orbit at ~140 px, then telegraph a lunge when close and ready.
    var wantX = p.x + 140 * Math.cos(world.timePlayed * 0.5 + i * 2.1);
    var wantY = p.y + 140 * Math.sin(world.timePlayed * 0.5 + i * 2.1);
    AV_moveToward(w, wantX, wantY, w.speed, dt);
    if (d < 200 && w.cool <= 0) {
      w.state = 'telegraph';
      w.telegraph = 0.5;
    }
  }
}

// ---- wisps ----------------------------------------------------------------

function AV_stepWisps(world, dt) {
  var p = world.player;
  var nearFire = AV_nearLitFire(world, 120);
  var hasTorch = world.inv.torch > 0;
  for (var i = world.wisps.length - 1; i >= 0; i--) {
    var w = world.wisps[i];
    if (w.cool > 0) w.cool -= dt;
    var d = Math.sqrt(AV_dist2(w.x, w.y, p.x, p.y));
    if (nearFire || hasTorch) {
      // Flees the light; banished once it is far away.
      var fx = w.x - p.x, fy = w.y - p.y;
      var fd = Math.sqrt(fx * fx + fy * fy) || 1;
      w.x += fx / fd * 70 * dt;
      w.y += fy / fd * 70 * dt;
      if (Math.sqrt(AV_dist2(w.x, w.y, p.x, p.y)) > 420) {
        world.wisps.splice(i, 1);
        world.wispsBanished++;
        AV_toast(world, 'A wisp is banished by the light.');
      }
      continue;
    }
    AV_moveToward(w, p.x, p.y, 42, dt);
    if (d < 30 && w.cool <= 0) {
      world.warmth = AV_clamp(world.warmth - 6, 0, 100);
      AV_damagePlayer(world, 3, 'A wisp chills Ash');
      w.cool = 2;
      // Knocked back after the touch so it cannot drain every frame.
      w.x += (w.x - p.x) * 0.5;
      w.y += (w.y - p.y) * 0.5;
    }
  }
}

// ---- boars -----------------------------------------------------------------

function AV_stepBoars(world, dt) {
  var p = world.player;
  for (var i = world.boars.length - 1; i >= 0; i--) {
    var b = world.boars[i];
    if (b.cool > 0) b.cool -= dt;
    var d = Math.sqrt(AV_dist2(b.x, b.y, p.x, p.y));
    if (b.state === 'telegraph') {
      b.telegraph -= dt;
      if (b.telegraph <= 0) {
        b.telegraph = 0;
        b.state = 'charge';
        b.tx = p.x; b.ty = p.y; // fixed aim point
        b.scored = false;
      }
      continue;
    }
    if (b.state === 'charge') {
      AV_moveToward(b, b.tx, b.ty, 230, dt);
      if (Math.sqrt(AV_dist2(b.x, b.y, b.tx, b.ty)) < 14 && !b.scored) {
        b.scored = true;
        var pd = Math.sqrt(AV_dist2(p.x, p.y, b.tx, b.ty));
        if (pd < 60) {
          AV_damagePlayer(world, 10, 'A boar gores Ash');
          if (typeof AV_sfx === 'function') AV_sfx(world, 'hit');
        } else {
          world.boarsDodged++;
          AV_addHide(world, 2);
          AV_toast(world, 'Dodged the boar\'s charge! (+2 hide)');
        }
        b.state = 'wander'; b.cool = 2.5;
      }
      continue;
    }
    // Wander: slow drift toward a random nearby point.
    b.t -= dt;
    if (b.t <= 0) {
      b.t = 2 + world.rng() * 3;
      b.tx = AV_clamp(b.x + (world.rng() - 0.5) * 300, 40, world.width - 40);
      b.ty = AV_clamp(b.y + (world.rng() - 0.5) * 300, 40, world.height - 40);
    }
    AV_moveToward(b, b.tx, b.ty, 34, dt);
    if (d < 180 && b.cool <= 0) {
      b.state = 'telegraph';
      b.telegraph = 0.6;
    }
  }
}

// ---- bears ------------------------------------------------------------------

function AV_stepBears(world, dt) {
  var p = world.player;
  for (var i = world.bears.length - 1; i >= 0; i--) {
    var bear = world.bears[i];
    if (bear.cool > 0) bear.cool -= dt;
    var d = Math.sqrt(AV_dist2(bear.x, bear.y, p.x, p.y));
    if (bear.state === 'telegraph') {
      bear.telegraph -= dt;
      if (bear.telegraph <= 0) {
        bear.telegraph = 0;
        bear.state = 'charge';
        bear.tx = p.x; bear.ty = p.y;
        bear.scored = false;
      }
      continue;
    }
    if (bear.state === 'charge') {
      AV_moveToward(bear, bear.tx, bear.ty, 200, dt);
      if (Math.sqrt(AV_dist2(bear.x, bear.y, bear.tx, bear.ty)) < 16 && !bear.scored) {
        bear.scored = true;
        if (Math.sqrt(AV_dist2(p.x, p.y, bear.tx, bear.ty)) < 60) {
          AV_damagePlayer(world, 18, 'A bear mauls Ash');
          if (typeof AV_sfx === 'function') AV_sfx(world, 'hit');
        } else {
          AV_toast(world, 'The bear\'s charge misses!');
        }
        bear.state = 'wander'; bear.cool = 3;
      }
      continue;
    }
    bear.t -= dt;
    if (bear.t <= 0) {
      bear.t = 3 + world.rng() * 3;
      bear.tx = AV_clamp(bear.x + (world.rng() - 0.5) * 260, 40, world.width - 40);
      bear.ty = AV_clamp(bear.y + (world.rng() - 0.5) * 260, 40, world.height - 40);
    }
    AV_moveToward(bear, bear.tx, bear.ty, 30, dt);
    if (d < 220 && bear.cool <= 0) {
      bear.state = 'telegraph'; // rears up
      bear.telegraph = 0.8;
    }
  }
}

// ---- the Hollow Stag (boss) --------------------------------------------------

function AV_stepBoss(world, dt) {
  var boss = world.boss;
  if (!boss || !boss.awake) return;
  var p = world.player;
  if (boss.cool > 0) boss.cool -= dt;
  var d = Math.sqrt(AV_dist2(boss.x, boss.y, p.x, p.y));
  if (boss.state === 'telegraph') {
    boss.telegraph -= dt;
    if (boss.telegraph <= 0) {
      boss.telegraph = 0;
      boss.state = 'charge';
      boss.tx = p.x; boss.ty = p.y;
      boss.scored = false;
    }
    return;
  }
  if (boss.state === 'charge') {
    AV_moveToward(boss, boss.tx, boss.ty, 300, dt);
    if (Math.sqrt(AV_dist2(boss.x, boss.y, boss.tx, boss.ty)) < 16 && !boss.scored) {
      boss.scored = true;
      if (Math.sqrt(AV_dist2(p.x, p.y, boss.tx, boss.ty)) < 60) {
        AV_damagePlayer(world, 25, 'The Hollow Stag gores Ash');
        if (typeof AV_sfx === 'function') AV_sfx(world, 'hit');
      } else {
        AV_toast(world, 'The Stag\'s charge misses!');
      }
      boss.state = 'hunt'; boss.cool = 2.5;
    }
    return;
  }
  // Hunt: close on the player, then telegraph a charge.
  AV_moveToward(boss, p.x, p.y, boss.speed, dt);
  if (d < 260 && boss.cool <= 0) {
    boss.state = 'telegraph';
    boss.telegraph = 0.8;
  }
}

// Repelled by 3 spike hits or 60 trap damage in total.
function AV_checkBossRepel(world) {
  var boss = world.boss;
  if (!boss || !boss.awake) return;
  if ((boss.spikeHits || 0) >= 3 || (boss.dmgTaken || 0) >= 60) {
    boss.awake = false;
    boss.state = 'idle';
    boss.hp = boss.maxHp;
    boss.telegraph = 0;
    if (typeof world.stagRepelled !== 'boolean') world.stagRepelled = false;
    if (!world.stagRepelled) {
      world.stagRepelled = true;
      AV_addHide(world, 5);
      AV_toast(world, 'The Hollow Stag is repelled! (+5 hide)');
      if (typeof AV_sfx === 'function') AV_sfx(world, 'victory');
    }
  }
}

// ---- traps -------------------------------------------------------------------

function AV_stepTraps(world) {
  // One creature list at a time; a trap step damages the first
  // creature within 25 px. Spikes lose a charge per step (3 total);
  // a snare is consumed by one step.
  function checkList(list, isBoss) {
    for (var s = world.structures.length - 1; s >= 0; s--) {
      var st = world.structures[s];
      if (st.kind !== 'spikes' && st.kind !== 'snare') continue;
      if (st.kind === 'spikes' && (st.charges || 0) <= 0) continue;
      for (var c = 0; c < list.length; c++) {
        var cr = list[c];
        var d = Math.sqrt(AV_dist2(cr.x, cr.y, st.x, st.y));
        if (d > 25) continue;
        var dmg = st.kind === 'spikes' ? 25 : 20;
        cr.hp -= dmg;
        if (cr.kind === 'bear' && st.kind === 'spikes') {
          cr.spikeDmg = (cr.spikeDmg || 0) + dmg; // 40+ spike damage scares it off
        }
        if (typeof world.trapCatches !== 'number') world.trapCatches = 0;
        world.trapCatches++;
        if (st.kind === 'spikes') {
          st.charges--;
          if (st.charges <= 0) world.structures.splice(s, 1);
        } else {
          world.structures.splice(s, 1);
        }
        if (isBoss) {
          cr.spikeHits = (cr.spikeHits || 0) + (st.kind === 'spikes' ? 1 : 0);
          cr.dmgTaken = (cr.dmgTaken || 0) + dmg;
          AV_checkBossRepel(world);
          return;
        }
        if (cr.hp <= 0) {
          if (cr.kind === 'bear') {
            list.splice(c, 1);
            world.bearsScared++;
            AV_addHide(world, 3);
            AV_toast(world, 'A bear is driven off by the traps! (+3 hide)');
          } else if (cr.kind === 'boar') {
            list.splice(c, 1);
            world.inv.meat += 2;
            AV_addHide(world, 1);
            AV_toast(world, 'A boar falls to a trap. (+2 meat, +1 hide)');
          } else {
            // Wolf (or alpha).
            var idx = list.indexOf(cr);
            if (idx >= 0) list.splice(idx, 1);
            world.wolvesRepelled++;
            AV_addHide(world, 1);
            AV_toast(world, 'A wolf falls to a trap. (+1 hide)');
          }
          if (typeof AV_earnHonour === 'function') AV_earnHonour(world, 'trapper');
        }
        return; // one step per trap per frame
      }
    }
  }
  checkList(world.wolves, false);
  checkList(world.boars, false);
  checkList(world.bears, false);
  // Bear scare by spike damage alone (40+), even if it survives.
  for (var i = world.bears.length - 1; i >= 0; i--) {
    var bear = world.bears[i];
    if ((bear.spikeDmg || 0) >= 40) {
      world.bears.splice(i, 1);
      world.bearsScared++;
      AV_addHide(world, 3);
      AV_toast(world, 'A bear is scared off by the spikes! (+3 hide)');
    }
  }
  if (world.boss && world.boss.awake) checkList([world.boss], true);
}

// ---- spawning ---------------------------------------------------------------

function AV_stepSpawns(world) {
  var night = AV_isNight(world);
  var phaseKey = world.day * 10 + (night ? 1 : 0);
  if (world.spawnStamp === phaseKey) return; // already spawned this phase
  world.spawnStamp = phaseKey;

  if (night) {
    // Nightfall: 2 + day wolves; the first is an alpha from day 3.
    var n = 2 + world.day;
    for (var i = 0; i < n; i++) {
      AV_spawnWolf(world, world.day >= 3 && i === 0);
    }
    // Wisps from night 2.
    if (world.day >= 2) {
      var wpt = AV_spawnPointNear(world, 300);
      world.wisps.push({
        x: wpt.x, y: wpt.y, cool: 0,
        phase: world.rng() * Math.PI * 2
      });
      if (world.day >= 4) {
        var wpt2 = AV_spawnPointNear(world, 300);
        world.wisps.push({
          x: wpt2.x, y: wpt2.y, cool: 0,
          phase: world.rng() * Math.PI * 2
        });
      }
    }
    // The Hollow Stag wakes on nights 6 and 7, at its Hollow Heart lair.
    if ((world.day === 6 || world.day === 7) && world.boss && !world.boss.awake &&
        !world.stagRepelled) {
      var lair = AV_pointInBiome(world.rng, 'hollow', 120);
      world.boss.x = lair.x; world.boss.y = lair.y;
      world.boss.hp = world.boss.maxHp;
      world.boss.spikeHits = 0; world.boss.dmgTaken = 0;
      world.boss.awake = true;
      world.boss.state = 'hunt';
      world.boss.speed = 110;
      AV_toast(world, 'Something with ember antlers stirs in the Hollow Heart…');
    }
  } else {
    // Day: 2 boars wander.
    while (world.boars.length < 2) {
      var bpt = AV_spawnPointNear(world, 320);
      world.boars.push({
        kind: 'boar', x: bpt.x, y: bpt.y, hp: 30, maxHp: 30,
        speed: 34, state: 'wander', t: 0, telegraph: 0, cool: 0,
        tx: bpt.x, ty: bpt.y, scored: false
      });
    }
    // At most one bear, from day 4.
    if (world.day >= 4 && world.bears.length === 0) {
      var bept = AV_spawnPointNear(world, 380);
      world.bears.push({
        kind: 'bear', x: bept.x, y: bept.y, hp: 60, maxHp: 60,
        speed: 30, state: 'wander', t: 0, telegraph: 0, cool: 0,
        tx: bept.x, ty: bept.y, scored: false, spikeDmg: 0
      });
      AV_toast(world, 'A bear lumbers out of the treeline…');
    }
  }
}

// ---- main step ---------------------------------------------------------------

function AV_stepEnemies(world, dt) {
  if (typeof AV_stepBuilding === 'function') AV_stepBuilding(world, dt);
  if (world.over) return;
  // Remember how many wisps are out so dawn can count them banished.
  if (AV_isNight(world)) world._wispsSeen = world.wisps.length;
  AV_stepSpawns(world);
  AV_stepWolves(world, dt);
  AV_stepWisps(world, dt);
  AV_stepBoars(world, dt);
  AV_stepBears(world, dt);
  AV_stepBoss(world, dt);
  AV_stepTraps(world);
}

// Dawn: wisps left out are banished; an unrepelled Stag withdraws.
function AV_onDawn(world) {
  if (typeof world._wispsSeen === 'number' && world._wispsSeen > 0) {
    world.wispsBanished += world._wispsSeen;
    world._wispsSeen = 0;
  }
  if (world.boss && world.boss.awake && !world.stagRepelled) {
    world.boss.awake = false;
    world.boss.state = 'idle';
    world.boss.telegraph = 0;
    var lair = AV_pointInBiome(world.rng, 'hollow', 120);
    world.boss.x = lair.x; world.boss.y = lair.y;
    AV_toast(world, 'The Hollow Stag melts back into the Hollow Heart…');
  }
}
