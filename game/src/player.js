'use strict';

// Player movement, gathering swings, eating and damage.
// Wren the forager: WASD/arrows or click-to-move, E (or a click on a node)
// to gather, Q to eat.

// Move by a keyboard vector (ix, iy in -1..1) or toward a click target.
// Clamped to the world and kept out of the pond ellipse.
function ewMovePlayer(world, dt, ix, iy) {
  var p = world.player;
  var mx = 0;
  var my = 0;
  var moving = false;
  if (ix !== 0 || iy !== 0) {
    var len = Math.sqrt(ix * ix + iy * iy);
    mx = ix / len;
    my = iy / len;
    p.movingToClick = false;
    moving = true;
  } else if (p.movingToClick) {
    var dx = p.tx - p.x;
    var dy = p.ty - p.y;
    var d = Math.sqrt(dx * dx + dy * dy);
    if (d <= 6) {
      p.movingToClick = false;
    } else {
      mx = dx / d;
      my = dy / d;
      moving = true;
    }
  }
  if (moving) {
    p.x += mx * EW_PLAYER_SPEED * dt;
    p.y += my * EW_PLAYER_SPEED * dt;
    p.dirX = mx;
    p.dirY = my;
    p.walkPhase += dt * 10;
  }
  p.x = ewClamp(p.x, EW_PLAYER_RADIUS, EW_WORLD_W - EW_PLAYER_RADIUS);
  p.y = ewClamp(p.y, EW_PLAYER_RADIUS, EW_WORLD_H - EW_PLAYER_RADIUS);
  // Push out of the pond ellipse.
  var pond = world.pond;
  var nx = (p.x - pond.x) / pond.rx;
  var ny = (p.y - pond.y) / pond.ry;
  var q = nx * nx + ny * ny;
  if (q < 1 && q > 0.000001) {
    var s = 1 / Math.sqrt(q);
    p.x = pond.x + nx * s * pond.rx;
    p.y = pond.y + ny * s * pond.ry;
  }
  if (p.swing > 0) p.swing -= dt;
}

// Start a gather swing at the nearest living node in range.
// Does nothing when already swinging or when nothing is in reach.
function ewStartSwing(world) {
  var p = world.player;
  if (p.swing > 0) return;
  var node = ewNearestResource(world, p.x, p.y, EW_GATHER_RANGE);
  if (node === null) return;
  p.swing = EW_SWING_SECONDS;
  p.swingTarget = node;
  p.swingKind = node.kind;
  var dx = node.x - p.x;
  var dy = node.y - p.y;
  var d = Math.sqrt(dx * dx + dy * dy);
  if (d > 0.001) {
    p.dirX = dx / d;
    p.dirY = dy / d;
  }
}

// Resolve a finished swing: damage the node, and on a fell grant the yield.
// Returns EW_EVENT_GATHER when something was harvested, else 0.
function ewResolveSwing(world) {
  var p = world.player;
  var node = p.swingTarget;
  p.swingTarget = null;
  p.swingKind = '';
  if (!node || !node.alive) return 0;
  node.hp -= p.axe ? 2 : 1;
  world.chops += 1;
  var colors = {
    tree: EW_PALETTE.leafAmber,
    rock: EW_PALETTE.rock,
    bush: EW_PALETTE.berry,
    mushroom: EW_PALETTE.mushroomCap,
    fern: EW_PALETTE.herbLeaf,
    herb: EW_PALETTE.herbBloom
  };
  ewBurst(world, node.x, node.y - 10, colors[node.kind] || '#ffffff', 8, 'spark');
  if (node.hp > 0) return 0;
  node.alive = false;
  var yields = EW_YIELD[node.kind];
  var amount = yields[p.axe ? 1 : 0];
  var invKey = { tree: 'wood', rock: 'stone', bush: 'berry',
                 mushroom: 'mushroom', fern: 'fiber', herb: 'herb' }[node.kind];
  world.inv[invKey] += amount;
  world.gathered += amount;
  ewAddFloat(world, node.x, node.y - 30, '+' + amount + ' ' + invKey, '#ffe9a8');
  return EW_EVENT_GATHER;
}

// Eat the best food on hand: salve first when hurt, then meal, then berry,
// then mushroom. Applies EW_FOOD and returns EW_EVENT_EAT, or 0.
function ewEatBest(world) {
  var inv = world.inv;
  var key = null;
  if (world.health < 70 && inv.salve > 0) key = 'salve';
  else if (inv.meal > 0) key = 'meal';
  else if (inv.berry > 0) key = 'berry';
  else if (inv.mushroom > 0) key = 'mushroom';
  if (key === null) return 0;
  var food = EW_FOOD[key];
  inv[key] -= 1;
  world.hunger = Math.min(EW_HUNGER_MAX, world.hunger + food.hunger);
  world.health = Math.min(EW_HEALTH_MAX, world.health + food.health);
  var label = key === 'salve' ? '+30 health' : '+' + food.hunger + ' hunger';
  ewAddFloat(world, world.player.x, world.player.y - 34, label, '#a8e07a');
  ewBurst(world, world.player.x, world.player.y - 10, '#a8e07a', 6, 'spark');
  return EW_EVENT_EAT;
}

// Damage the player, halved by a lean-to within 130px. Knocks the player
// 26px away from the source. Returns EW_EVENT_HURT.
function ewTakeDamage(world, amount, fromX, fromY) {
  var p = world.player;
  if (ewNearestShelter(world, p.x, p.y, 130) !== null) amount = amount / 2;
  world.health -= amount;
  p.hurtFlash = 0.35;
  var dx = p.x - fromX;
  var dy = p.y - fromY;
  var d = Math.sqrt(dx * dx + dy * dy);
  if (d > 0.001) {
    p.x = ewClamp(p.x + (dx / d) * 26, EW_PLAYER_RADIUS, EW_WORLD_W - EW_PLAYER_RADIUS);
    p.y = ewClamp(p.y + (dy / d) * 26, EW_PLAYER_RADIUS, EW_WORLD_H - EW_PLAYER_RADIUS);
  }
  return EW_EVENT_HURT;
}
