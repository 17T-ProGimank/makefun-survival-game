'use strict';
/* Cinderhollow — player.js (builder A)
   Player creation, movement, gathering swing, eating and drinking. */

function chCreatePlayer() {
  return {
    x: CH_WORLD_W / 2,
    y: CH_WORLD_H / 2,
    tx: CH_WORLD_W / 2,
    ty: CH_WORLD_H / 2,
    movingToClick: false,
    dirX: 0,
    dirY: 1,
    swing: 0,
    swingTarget: null,
    swingKind: null,
    axe: false,
    torchLit: false,
    cloak: false,
    lantern: false,
    hurtFlash: 0,
    walkPhase: 0,
    speed: CH_PLAYER_SPEED
  };
}

function chPlayerStep(world, dt, input) {
  var p = world.player;
  if (!input) { input = {}; }
  if (!(dt > 0)) { return; }
  dt = Math.min(dt, 0.05);

  /* Gear syncs from inventory every frame so crafting pickups show up. */
  p.axe = world.inv.axe > 0;
  p.cloak = world.inv.cloak > 0;
  p.lantern = world.inv.lantern > 0;
  p.torchLit = world.inv.torch > 0;

  if (p.swing > 0) { p.swing -= dt; }
  if (p.hurtFlash > 0) { p.hurtFlash -= dt; }

  var kx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  var ky = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  var mx = 0;
  var my = 0;

  if (kx !== 0 || ky !== 0) {
    /* Keyboard overrides a click destination. */
    p.movingToClick = false;
    var len = Math.sqrt(kx * kx + ky * ky);
    mx = kx / len;
    my = ky / len;
  } else if (p.movingToClick) {
    var dx = p.tx - p.x;
    var dy = p.ty - p.y;
    var d = Math.sqrt(dx * dx + dy * dy);
    if (d < 7) {
      p.movingToClick = false;
    } else {
      mx = dx / d;
      my = dy / d;
    }
  }

  if (mx !== 0 || my !== 0) {
    p.x += mx * p.speed * dt;
    p.y += my * p.speed * dt;
    p.dirX = mx;
    p.dirY = my;
    p.walkPhase += dt * 10;
  }
  p.x = chClamp(p.x, 24, CH_WORLD_W - 24);
  p.y = chClamp(p.y, 24, CH_WORLD_H - 24);
}

var CH_GATHER_YIELD = {
  tree: { item: 'wood', n: 2, label: '+2 Wood', color: '#a9713f' },
  rock: { item: 'stone', n: 2, label: '+2 Stone', color: '#b8b8b8' },
  bush: { item: 'berry', n: 2, label: '+2 Berries', color: '#e05a6a' },
  mushroom: { item: 'mushroom', n: 2, label: '+2 Mushroom', color: '#e8e06a' },
  herb: { item: 'herb', n: 2, label: '+2 Herbs', color: '#7ac98a' },
  flint: { item: 'flint', n: 2, label: '+2 Flint', color: '#9a9a9a' },
  reed: { item: 'fiber', n: 2, label: '+2 Fiber', color: '#c9b458' }
};

function chResolveSwing(world) {
  var p = world.player;
  var target = p.swingTarget;
  if (!target || !target.alive) { return false; }
  if (chDist(p.x, p.y, target.x, target.y) > CH_GATHER_RANGE) {
    chSetHint(world, 'Too far away — move closer.', 2);
    return false;
  }

  p.swing = 0.35;
  p.swingKind = target.kind;

  if (target.kind === 'pond') {
    if (world.inv.rod <= 0) {
      chSetHint(world, 'Need a fishing rod to fish here.', 3);
      return false;
    }
    /* A fish run doubles the catch while it lasts (events.js). */
    var catchN = world.fishRun ? 2 : 1;
    world.inv.fish += catchN;
    world.stats.fishCaught += catchN;
    world.stats.gathered += 1;
    chAddFloat(world, target.x, target.y - 14, '+' + catchN + ' Fish', '#7ab8e8');
    chAddParticles(world, target.x, target.y, 8, '#7ab8e8');
    if (typeof chPlaySplash === 'function') { chPlaySplash(); }
    return true;
  }

  var y = CH_GATHER_YIELD[target.kind];
  if (!y) { return false; }
  /* A stone axe adds +1 yield to every swing (crafting.js). */
  var amount = y.n + (p.axe ? 1 : 0);
  world.inv[y.item] += amount;
  world.stats.gathered += 1;
  world.stats.chops += 1;
  target.hp -= 1;
  if (target.hp <= 0) {
    target.alive = false;
    /* A depleted rock also yields a lump of coal (crafting economy). */
    if (target.kind === 'rock') {
      world.inv.coal += 1;
      chAddFloat(world, target.x, target.y - 30, '+1 Coal', '#8a8a8a');
    }
  }
  chAddFloat(world, target.x, target.y - 16, '+' + amount + ' ' + y.label.slice(3), y.color);
  chAddParticles(world, target.x, target.y, 7, y.color);
  if (typeof chPlayChop === 'function') { chPlayChop(); }
  else if (typeof chPlayPickup === 'function') { chPlayPickup(); }
  return true;
}

function chEatBest(world) {
  var inv = world.inv;
  if (inv.meal > 0) {
    inv.meal -= 1;
    world.hunger = Math.min(CH_HUNGER_MAX, world.hunger + 35);
    chAddFloat(world, world.player.x, world.player.y - 26, '+35 Hunger', '#ffb84d');
    if (typeof chPlayPickup === 'function') { chPlayPickup(); }
    return true;
  }
  if (inv.cookedFish > 0) {
    inv.cookedFish -= 1;
    world.hunger = Math.min(CH_HUNGER_MAX, world.hunger + 30);
    world.health = Math.min(CH_HEALTH_MAX, world.health + 5);
    chAddFloat(world, world.player.x, world.player.y - 26, '+30 Hunger  +5 Health', '#ffb84d');
    if (typeof chPlayPickup === 'function') { chPlayPickup(); }
    return true;
  }
  if (inv.berry > 0) {
    inv.berry -= 1;
    world.hunger = Math.min(CH_HUNGER_MAX, world.hunger + 8);
    chAddFloat(world, world.player.x, world.player.y - 26, '+8 Hunger', '#e05a6a');
    if (typeof chPlayPickup === 'function') { chPlayPickup(); }
    return true;
  }
  if (inv.mushroom > 0) {
    inv.mushroom -= 1;
    world.hunger = Math.min(CH_HUNGER_MAX, world.hunger + 6);
    world.health = Math.max(0, world.health - 2);
    chAddFloat(world, world.player.x, world.player.y - 26, '+6 Hunger  -2 Health', '#e8e06a');
    if (typeof chPlayPickup === 'function') { chPlayPickup(); }
    return true;
  }
  chSetHint(world, 'Nothing to eat — gather berries or cook a meal.', 3);
  return false;
}

function chDrink(world) {
  var p = world.player;
  for (var i = 0; i < world.resources.length; i++) {
    var r = world.resources[i];
    if (r.kind === 'pond' && r.alive && chDist(p.x, p.y, r.x, r.y) < 90) {
      world.thirst = CH_THIRST_MAX;
      chAddFloat(world, p.x, p.y - 26, 'Drank fresh water', '#7ab8e8');
      if (typeof chPlaySplash === 'function') { chPlaySplash(); }
      return true;
    }
  }
  if (world.inv.waterskin > 0) {
    world.thirst = CH_THIRST_MAX;
    chAddFloat(world, p.x, p.y - 26, 'Drank from waterskin', '#7ab8e8');
    if (typeof chPlaySplash === 'function') { chPlaySplash(); }
    return true;
  }
  chSetHint(world, 'Find a pond to drink, or craft a waterskin.', 3);
  return false;
}
