'use strict';

// Crafting: 7 recipes. Structures are built at a spot 46px out in the
// direction the player faces; food and tools go straight into the pack.

function ewBuildSpot(world) {
  var p = world.player;
  return { x: p.x + p.dirX * 46, y: p.y + p.dirY * 46 };
}

function ewCanCraft(world, recipeId) {
  var recipe = EW_RECIPES[recipeId];
  if (!recipe) return false;
  var inv = world.inv;
  var key;
  for (key in recipe.cost) {
    if ((inv[key] || 0) < recipe.cost[key]) return false;
  }
  // One axe, one torch: already owned means no second one.
  if (recipe.kind === 'axe' && world.player.axe) return false;
  if (recipe.kind === 'torch' && world.player.torch) return false;
  // A meal needs a campfire within 320px.
  if (recipe.needsFire &&
      ewNearestCampfire(world, world.player.x, world.player.y, 320) === null) return false;
  // Structures need a buildable spot: inside the world, out of the pond.
  if (recipe.kind === 'campfire' || recipe.kind === 'shelter' || recipe.kind === 'spikes') {
    var spot = ewBuildSpot(world);
    if (spot.x < 20 || spot.x > EW_WORLD_W - 20 ||
        spot.y < 20 || spot.y > EW_WORLD_H - 20) return false;
    if (ewInPond(world, spot.x, spot.y, 0)) return false;
  }
  return true;
}

// Craft recipeId. Returns true on success, false when it cannot be made.
// On success returns EW_EVENT_CRAFT via the caller-visible event flag:
// ewCraft itself returns true/false; callers OR in EW_EVENT_CRAFT.
function ewCraft(world, recipeId) {
  if (!ewCanCraft(world, recipeId)) return false;
  var recipe = EW_RECIPES[recipeId];
  var key;
  for (key in recipe.cost) world.inv[key] -= recipe.cost[key];
  var spot;
  if (recipe.kind === 'campfire' || recipe.kind === 'shelter') {
    spot = ewBuildSpot(world);
    world.structures.push({ kind: recipe.kind, x: spot.x, y: spot.y });
  } else if (recipe.kind === 'spikes') {
    spot = ewBuildSpot(world);
    world.structures.push({ kind: 'spikes', x: spot.x, y: spot.y, charges: 3 });
  } else if (recipe.kind === 'axe') {
    world.player.axe = true;
  } else if (recipe.kind === 'torch') {
    world.player.torch = true;
    world.inv.torch = 1;
  } else if (recipe.kind === 'meal') {
    world.inv.meal += 1;
    world.mealsCooked += 1;
  } else if (recipe.kind === 'salve') {
    world.inv.salve += 1;
  }
  world.craftedCount += 1;
  var p = world.player;
  ewBurst(world, p.x, p.y - 10, EW_PALETTE.fireMid, 10, 'spark');
  ewAddFloat(world, p.x, p.y - 34, recipe.name + ' crafted', '#ffe9a8');
  ewCheckMissions(world);
  return true;
}

// The 7 recipes with affordable flags, for the HUD and the crafting book.
function ewCraftableList(world) {
  var list = [];
  var id;
  for (id = 1; id <= 7; id++) {
    var recipe = EW_RECIPES[id];
    list.push({
      id: recipe.id,
      kind: recipe.kind,
      name: recipe.name,
      cost: recipe.cost,
      blurb: recipe.blurb,
      needsFire: !!recipe.needsFire,
      affordable: ewCanCraft(world, id)
    });
  }
  return list;
}
