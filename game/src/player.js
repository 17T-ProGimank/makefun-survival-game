// Emberwood: the player. One clear job: moving Wren through the Hollow,
// swinging at what she gathers, and eating what she carries. It never
// draws and never decides the rules of the world — it calls them.
'use strict';

/**
 * Move the player one step. `input` carries the held keys
 * ({up, down, left, right}) and an optional click-to-move target that a
 * key press cancels. Returns true while the player is walking.
 */
function ewUpdatePlayer(world, input, dt) {
  var p = world.player;
  var mx = 0, my = 0;
  if (input.left) mx -= 1;
  if (input.right) mx += 1;
  if (input.up) my -= 1;
  if (input.down) my += 1;
  if (mx !== 0 || my !== 0) {
    p.movingToClick = false; // keys always win over click-to-move
  } else if (p.movingToClick) {
    var dx = p.tx - p.x, dy = p.ty - p.y;
    var d = Math.sqrt(dx * dx + dy * dy);
    if (d < 8) {
      p.movingToClick = false;
    } else {
      mx = dx / d;
      my = dy / d;
    }
  }
  if (mx !== 0 || my !== 0) {
    var len = Math.sqrt(mx * mx + my * my);
    mx /= len;
    my /= len;
    p.dirX = mx;
    p.dirY = my;
    p.x = ewClamp(p.x + mx * EW_PLAYER_SPEED * dt, 30, EW_WORLD_W - 30);
    p.y = ewClamp(p.y + my * EW_PLAYER_SPEED * dt, 30, EW_WORLD_H - 30);
    p.walkPhase += dt * 11;
    return true;
  }
  return false;
}

/** Point the player at a world position and walk there (click-to-move). */
function ewWalkTo(world, x, y) {
  var p = world.player;
  p.tx = ewClamp(x, 30, EW_WORLD_W - 30);
  p.ty = ewClamp(y, 30, EW_WORLD_H - 30);
  p.movingToClick = true;
}

/**
 * Start a swing at the nearest gatherable node. The swing resolves in
 * ewResolveSwing when its timer runs out, so a fast axe really feels fast.
 * Returns the node swung at, or null when nothing is in reach.
 */
function ewStartGather(world) {
  var p = world.player;
  if (p.swing > 0) return null;
  var node = ewNearestResource(world, p.x, p.y, EW_GATHER_RANGE);
  if (!node) return null;
  p.swingTarget = node;
  p.swingKind = node.kind;
  p.swing = p.axe ? EW_SWING_SECONDS * 0.5 : EW_SWING_SECONDS;
  p.dirX = (node.x - p.x) / Math.max(1, ewDist(p.x, p.y, node.x, node.y));
  p.dirY = (node.y - p.y) / Math.max(1, ewDist(p.x, p.y, node.x, node.y));
  return node;
}

/** Finish a swing: take the yield, wear the node down, count the score. */
function ewResolveSwing(world) {
  var p = world.player;
  var node = p.swingTarget;
  p.swingTarget = null;
  if (!node || !node.alive) return 0;
  var yieldCount = EW_YIELD[node.kind][p.axe ? 1 : 0];
  var key = node.kind === 'tree' ? 'wood'
    : node.kind === 'rock' ? 'stone'
    : node.kind === 'bush' ? 'berry'
    : node.kind === 'mushroom' ? 'mushroom' : 'fiber';
  world.inv[key] += yieldCount;
  world.gathered += yieldCount;
  world.chops += 1;
  node.hp -= 1;
  ewBurst(world, node.x, node.y - 10, 6, key === 'wood' ? '#c98a2e' : key === 'stone' ? '#b9b9c0' : '#c23b4e', 70);
  ewAddFloat(world, node.x, node.y - 26, '+' + yieldCount + ' ' + key, '#ffe9a8');
  if (node.hp <= 0) {
    node.alive = false;
    ewAddFloat(world, node.x, node.y - 44, node.kind === 'tree' ? 'Tree felled!' : 'Node spent — it regrows at dawn', '#ffd76a');
  }
  return EW_EVENT_GATHER;
}

/** Eat the best food on hand: a cooked meal, then berries, then mushrooms. */
function ewEatFood(world) {
  var inv = world.inv;
  var kind = inv.meal > 0 ? 'meal' : inv.berry > 0 ? 'berry' : inv.mushroom > 0 ? 'mushroom' : null;
  if (!kind) {
    ewSetHint(world, 'Nothing to eat — pick berries from the bushes.', 3);
    return 0;
  }
  inv[kind] -= 1;
  var food = EW_FOOD[kind];
  world.hunger = Math.min(EW_HUNGER_MAX, world.hunger + food.hunger);
  world.health = Math.min(EW_HEALTH_MAX, world.health + food.health);
  var label = kind === 'meal' ? 'Cooked Meal' : kind === 'berry' ? 'Berries' : 'Mushroom';
  ewAddFloat(world, world.player.x, world.player.y - 34, 'Ate ' + label + '  +' + food.hunger + ' hunger', '#a8e6a1');
  if (kind === 'meal') world.mealsCooked += 0; // meals are counted when cooked, not eaten
  return EW_EVENT_EAT;
}

/** Hurt the player: flash, knockback, and a floating damage number. */
function ewHurtPlayer(world, damage, fromX, fromY) {
  var p = world.player;
  if (world.over || p.hurtFlash > 0.25) return 0;
  world.health = Math.max(0, world.health - damage);
  p.hurtFlash = 0.5;
  var d = Math.max(1, ewDist(p.x, p.y, fromX, fromY));
  p.x = ewClamp(p.x + ((p.x - fromX) / d) * 26, 30, EW_WORLD_W - 30);
  p.y = ewClamp(p.y + ((p.y - fromY) / d) * 26, 30, EW_WORLD_H - 30);
  ewAddFloat(world, p.x, p.y - 34, '-' + damage + ' HP', '#ff7a6a');
  ewBurst(world, p.x, p.y, 8, '#ff7a6a', 90);
  return EW_EVENT_HURT;
}
