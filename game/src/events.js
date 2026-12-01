'use strict';
/* Cinderhollow — events.js (builder B)
   Timed random events, every 35–60s, never repeating the last event.
   Each event logs to world.log (max 6, newest first) and sets a hint.
   NOTE on 'fishrun': this file sets world.fishRun for 30s; the doubled
   pond yield itself lives in builder A's chResolveSwing (player.js),
   which does not currently read world.fishRun — see report. The flag,
   timer and log/hint behaviour here are complete either way. */

function chStepEvents(world, dt) {
  if (world.paused || world.over || world.victory) { return; }
  if (typeof world.eventTimer !== 'number') { world.eventTimer = 40; }
  if (typeof world.fishRunTimer !== 'number') { world.fishRunTimer = 0; }
  if (world.fishRun) {
    world.fishRunTimer -= dt;
    if (world.fishRunTimer <= 0) {
      world.fishRun = false;
      world.fishRunTimer = 0;
    }
  }
  world.eventTimer -= dt;
  if (world.eventTimer > 0) { return; }
  world.eventTimer = chRand(world.rng, 35, 60);
  var cands = [
    { kind: 'pack', w: 25 },
    { kind: 'fishrun', w: 20 },
    { kind: 'bloom', w: 20 },
    { kind: 'ashfall', w: 15 },
    { kind: 'herbBloom', w: 10 }
  ];
  if ((world.day || 1) >= 4) { cands.push({ kind: 'coldSnap', w: 10 }); }
  var pool = [];
  for (var i = 0; i < cands.length; i++) {
    if (cands[i].kind !== world.lastEvent) { pool.push(cands[i]); }
  }
  if (pool.length === 0) { pool = cands; }
  var total = 0;
  for (var j = 0; j < pool.length; j++) { total += pool[j].w; }
  var roll = chRand(world.rng, 0, total);
  var pick = pool[0].kind;
  for (var k = 0; k < pool.length; k++) {
    roll -= pool[k].w;
    if (roll <= 0) { pick = pool[k].kind; break; }
  }
  chTriggerEvent(world, pick);
}

function chTriggerEvent(world, kind) {
  world.lastEvent = kind;
  var msg = '';
  var i;
  var n;
  if (kind === 'pack') {
    if (world.time >= CH_NIGHT_START) {
      for (i = 0; i < 2; i++) {
        var pos = chSpawnPosNear(world, 380, 560);
        world.wolves.push(chMakeWolf(world, pos.x, pos.y, false));
      }
    } else {
      var bp = chSpawnPosNear(world, 350, 550);
      world.boars.push(chMakeBoar(world, bp.x, bp.y));
    }
    msg = 'Howls on the wind — the pack grows!';
  } else if (kind === 'fishrun') {
    world.fishRun = true;
    world.fishRunTimer = 30;
    msg = 'The fish are biting — ponds are rich!';
  } else if (kind === 'bloom') {
    n = 0;
    for (i = 0; i < world.resources.length && n < 6; i++) {
      var r = world.resources[i];
      if (r.kind === 'bush' && !r.alive) {
        r.alive = true;
        r.hp = 1;
        n++;
      }
    }
    msg = 'Berry bushes burst with fruit!';
  } else if (kind === 'ashfall') {
    world.weather = 'ash';
    world.weatherTimer = 25;
    msg = 'Ash falls from a grey sky.';
  } else if (kind === 'coldSnap') {
    world.weather = 'blizzard';
    world.weatherTimer = 20;
    msg = 'A cold snap bites — blizzard!';
  } else if (kind === 'herbBloom') {
    n = 0;
    for (i = 0; i < world.resources.length && n < 5; i++) {
      var h = world.resources[i];
      if (h.kind === 'herb' && !h.alive) {
        h.alive = true;
        h.hp = 1;
        n++;
      }
    }
    msg = 'Healing herbs bloom across the Hollow.';
  } else {
    msg = 'Something stirs in the Hollow.';
  }
  if (!world.log) { world.log = []; }
  world.log.unshift(msg);
  if (world.log.length > 6) { world.log.length = 6; }
  if (typeof chSetHint === 'function') { chSetHint(world, msg, 4); }
}
