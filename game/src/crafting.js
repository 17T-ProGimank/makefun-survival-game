// Emberwood: crafting. One clear job: the five recipes, what they cost,
// what they need, and what they build. Gathering pays for crafting, and
// crafting answers the night — that loop is the game.
'use strict';

/** The recipe for an id, or null. */
function ewRecipe(id) {
  for (var i = 0; i < EW_RECIPES.length; i += 1) {
    if (EW_RECIPES[i].id === id) return EW_RECIPES[i];
  }
  return null;
}

/** Can this be crafted right now? Returns '' when yes, else the reason. */
function ewCanCraft(world, id) {
  var recipe = ewRecipe(id);
  if (!recipe) return 'No such recipe.';
  if (id === 'axe' && world.player.axe) return 'You already carry a stone axe.';
  if (id === 'torch' && world.player.torch) return 'Your torch is already lit.';
  var key;
  for (key in recipe.cost) {
    if ((world.inv[key] || 0) < recipe.cost[key]) return 'Need ' + recipe.cost[key] + ' ' + key + '.';
  }
  if (recipe.needsFire && !ewNearestCampfire(world, world.player.x, world.player.y, 220)) {
    return 'Needs a campfire nearby.';
  }
  if ((id === 'campfire' || id === 'shelter') && world.structures.length >= 12) {
    return 'The Hollow holds no more buildings.';
  }
  return '';
}

/**
 * Craft a recipe: pay the cost, place the structure or pocket the item.
 * Returns an event flag (0 when it could not be crafted).
 */
function ewCraft(world, id) {
  var reason = ewCanCraft(world, id);
  if (reason) {
    ewSetHint(world, reason, 3);
    return 0;
  }
  var recipe = ewRecipe(id);
  var key;
  for (key in recipe.cost) world.inv[key] -= recipe.cost[key];
  var p = world.player;
  if (id === 'campfire' || id === 'shelter') {
    var bx = ewClamp(p.x + p.dirX * 70, 60, EW_WORLD_W - 60);
    var by = ewClamp(p.y + p.dirY * 70, 60, EW_WORLD_H - 60);
    world.structures.push({ kind: id, x: bx, y: by, phase: world.rng() * 6.28 });
    ewAddFloat(world, bx, by - 40, id === 'campfire' ? 'Campfire built!' : 'Lean-to raised!', '#ffd76a');
    ewBurst(world, bx, by, 12, '#ffd76a', 80);
    if (id === 'campfire') ewSetHint(world, 'The fire is lit. Its light is the only safe place tonight.', 5);
  } else if (id === 'axe') {
    p.axe = true;
    ewAddFloat(world, p.x, p.y - 34, 'Stone Axe crafted — gather twice as fast!', '#ffd76a');
  } else if (id === 'torch') {
    p.torch = true;
    world.inv.torch += 1;
    ewAddFloat(world, p.x, p.y - 34, 'Torch lit — it follows you into the dark.', '#ffd76a');
  } else if (id === 'meal') {
    world.inv.meal += 1;
    world.mealsCooked += 1;
    ewAddFloat(world, p.x, p.y - 34, 'Cooked Meal ready — press Q to eat.', '#a8e6a1');
  }
  world.craftedCount += 1;
  return EW_EVENT_CRAFT;
}
