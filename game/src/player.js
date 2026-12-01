/* Ashenvale — player.js
 * Movement, swinging (delegates to gathering.js via a typeof guard),
 * eating, drinking, damage and healing.
 */
'use strict';

// Move with WASD/arrows, or toward a click target. Clamped to the world.
function AV_movePlayer(world, dt, keys) {
  var p = world.player;
  var dx = 0, dy = 0;
  var K = AV_CONFIG.KEYS;
  function down(list) {
    for (var i = 0; i < list.length; i++) if (keys[list[i]]) return true;
    return false;
  }
  if (down(K.left)) dx -= 1;
  if (down(K.right)) dx += 1;
  if (down(K.up)) dy -= 1;
  if (down(K.down)) dy += 1;

  if (dx === 0 && dy === 0 && world.moveTarget) {
    var tx = world.moveTarget.x - p.x, ty = world.moveTarget.y - p.y;
    var dist = Math.sqrt(tx * tx + ty * ty);
    if (dist < 8) {
      world.moveTarget = null;
    } else {
      dx = tx / dist; dy = ty / dist;
    }
  }

  var len = Math.sqrt(dx * dx + dy * dy);
  p.moving = len > 0;
  if (len > 0) {
    dx /= len; dy /= len;
    if (dx !== 0) p.dir = dx > 0 ? 1 : -1;
    p.x = AV_clamp(p.x + dx * AV_CONFIG.PLAYER_SPEED * dt, 16, world.width - 16);
    p.y = AV_clamp(p.y + dy * AV_CONFIG.PLAYER_SPEED * dt, 16, world.height - 16);
  }
}

// Swing at the nearest node / creature in reach. The gather itself
// lives in gathering.js (builder B); guarded so the game runs alone.
function AV_playerSwing(world) {
  var p = world.player;
  p.swingT = 0.25;
  p.swingX = world.mouse.wx;
  p.swingY = world.mouse.wy;
  if (typeof AV_gatherAt === 'function') {
    AV_gatherAt(world, world.mouse.wx, world.mouse.wy);
  }
}

// Eat the best food on hand. Priority: meal, cooked fish, berry,
// mushroom (raw mushroom is filling but costs 2 health).
function AV_eatBest(world) {
  var inv = world.inv;
  if (inv.meal > 0) {
    inv.meal--;
    world.hunger = AV_clamp(world.hunger + 35, 0, 100);
    AV_toast(world, 'Ate a cooked meal. (+35 hunger)');
  } else if (inv.cookedFish > 0) {
    inv.cookedFish--;
    world.hunger = AV_clamp(world.hunger + 30, 0, 100);
    world.health = AV_clamp(world.health + 5, 0, 100);
    AV_toast(world, 'Ate roast fish. (+30 hunger, +5 health)');
  } else if (inv.berry > 0) {
    inv.berry--;
    world.hunger = AV_clamp(world.hunger + 8, 0, 100);
    AV_toast(world, 'Ate berries. (+8 hunger)');
  } else if (inv.mushroom > 0) {
    inv.mushroom--;
    world.hunger = AV_clamp(world.hunger + 6, 0, 100);
    world.health = AV_clamp(world.health - 2, 0, 100);
    AV_toast(world, 'Ate a raw mushroom. (+6 hunger, -2 health)');
  } else if (inv.jerky > 0) {
    inv.jerky--;
    world.hunger = AV_clamp(world.hunger + 18, 0, 100);
    AV_toast(world, 'Ate jerky. (+18 hunger)');
  } else {
    AV_toast(world, 'Nothing to eat. Gather berries or cook a meal.');
  }
}

// Drink: at a pond (within range) or anywhere with a waterskin.
function AV_drink(world) {
  if (AV_nearPond(world, AV_CONFIG.DRINK_RANGE)) {
    world.thirst = AV_clamp(world.thirst + 40, 0, 100);
    AV_toast(world, 'Drank from the pond. (+40 thirst)');
  } else if (world.inv.waterskin > 0) {
    world.thirst = AV_clamp(world.thirst + 40, 0, 100);
    AV_toast(world, 'Drank from the waterskin. (+40 thirst)');
  } else {
    AV_toast(world, 'No water here. Find a pond in the Mire, or craft a waterskin.');
  }
}

function AV_damagePlayer(world, n, cause) {
  if (world.over) return;
  world.health = AV_clamp(world.health - n, 0, 100);
  AV_float(world, world.player.x, world.player.y - 30, '-' + n, '#ff6b5e');
  if (cause) AV_toast(world, cause + ' (-' + n + ' health)');
}

function AV_healPlayer(world, n) {
  world.health = AV_clamp(world.health + n, 0, 100);
  AV_float(world, world.player.x, world.player.y - 30, '+' + n, '#7be382');
}
