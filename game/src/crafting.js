'use strict';
/* Cinderhollow — crafting.js (builder B)
   Recipes, craft checks and craft application. Plain classic script.
   Contract notes (builder A owns the rest):
   - Structures are placed 60px in front of the player (facing dir), nudged
     so two structures of the same kind never sit within 40px of each other.
   - "needs fire" means a LIT campfire within 200px (chNearestCampfire only
     returns lit campfires).
   - Hide drops: a repelled wolf +1 hide, a dodged boar +2 hide, a scared
     bear +3 hide (see enemies.js). Coal: every depleted rock node also
     yields +1 coal (gathering rule, applied in the gather path); flint
     nodes yield flint. Meat is not used by any recipe or by chEatBest —
     it is a dead resource in this build, so no recipe consumes it.
   - Gear flags (axe / torchLit / cloak / lantern) are synced from the
     inventory every frame by builder A's chPlayerStep, so every gear
     recipe writes the matching inv key as well as the player flag. */

var CH_RECIPES = [
  { id: 'campfire',  name: 'Campfire',       desc: 'A lit campfire: warmth, light, and a place to cook.',        cost: { wood: 5, stone: 3 },            needs: null,   key: '1' },
  { id: 'shelter',   name: 'Lean-to Shelter', desc: 'A lean-to that shelters you from the night cold.',         cost: { wood: 8, fiber: 4 },            needs: null,   key: '2' },
  { id: 'axe',       name: 'Stone Axe',      desc: 'Chop faster: +1 yield per swing.',                          cost: { wood: 3, stone: 2, fiber: 1 },  needs: null,   key: '3' },
  { id: 'torch',     name: 'Torch',          desc: 'Carried light. Wisps flee from it, wolves keep away.',      cost: { wood: 2, fiber: 1, coal: 1 },   needs: null,   key: '4' },
  { id: 'rod',       name: 'Fishing Rod',    desc: 'Catch fish at ponds.',                                       cost: { wood: 3, fiber: 2 },            needs: null,   key: '5' },
  { id: 'meal',      name: 'Cooked Meal',    desc: 'A warm cooked meal. Needs a lit campfire nearby.',          cost: { berry: 2, mushroom: 1 },        needs: 'fire', key: '6' },
  { id: 'cookedFish', name: 'Roast Fish',    desc: 'Roast fish over the fire. Needs a lit campfire nearby.',     cost: { fish: 1 },                       needs: 'fire', key: '7' },
  { id: 'waterskin', name: 'Waterskin',      desc: 'Drink anywhere with F.',                                     cost: { hide: 2, fiber: 1 },            needs: null,   key: '8' },
  { id: 'cloak',     name: 'Warm Cloak',     desc: 'Warmth drain halved.',                                       cost: { hide: 3, fiber: 2 },            needs: null,   key: '9' },
  { id: 'bandage',   name: 'Bandage',        desc: 'Heals +15 when crafted.',                                    cost: { fiber: 2, herb: 1 },            needs: null,   key: '0' },
  { id: 'salve',     name: 'Healing Salve',  desc: 'Heals +30 when crafted.',                                    cost: { herb: 2, mushroom: 1 },         needs: null,   key: null },
  { id: 'snare',     name: 'Snare Trap',     desc: 'Catches a wolf or boar that steps on it (20 damage).',       cost: { fiber: 3, wood: 2 },            needs: null,   key: null },
  { id: 'spikes',    name: 'Spike Trap',     desc: '3 charges, 25 damage to a creature that steps on it.',       cost: { wood: 4, stone: 2 },            needs: null,   key: null },
  { id: 'lantern',   name: 'Lantern',        desc: 'A lantern post: light and warmth. You carry its glow too.',  cost: { wood: 3, flint: 1, coal: 1 },   needs: null,   key: null },
  { id: 'rope',      name: 'Rope',           desc: 'Strong cord for the beacon.',                                cost: { fiber: 4 },                       needs: null,   key: null },
  { id: 'beacon',    name: 'Rescue Beacon',  desc: 'Needs a campfire within 200px. The way home.',              cost: { wood: 8, stone: 4, rope: 2, flint: 1 }, needs: null, key: null },
  { id: 'flare',     name: 'Signal Flare',   desc: 'Light the beacon and call the rescue.',                      cost: { wood: 1, coal: 1, fiber: 1 },   needs: null,   key: null }
];

/* Hotkeys: recipes 0..9 map to keys 1..9,0. Recipes 10..16 have no hotkey
   (key null) — they are crafted from the book UI only. */
function chRecipeIndexForKey(key) {
  for (var i = 0; i < CH_RECIPES.length; i++) {
    if (CH_RECIPES[i].key && CH_RECIPES[i].key === key) { return i; }
  }
  return -1;
}

/* Placement 60px in front of the player, facing direction. */
function chPlacePos(world) {
  var p = world.player;
  var dx = p.dirX || 0;
  var dy = p.dirY || 0;
  if (dx === 0 && dy === 0) { dx = 1; dy = 0; }
  var len = Math.sqrt(dx * dx + dy * dy) || 1;
  return { x: p.x + (dx / len) * 60, y: p.y + (dy / len) * 60 };
}

/* Nudge a placement so it does not sit within 40px of another structure
   of the same kind. Keeps the spot inside the world. */
function chNudgeSpot(world, kind, x, y) {
  var offs = [[0, 0], [55, 0], [-55, 0], [0, 55], [0, -55],
    [55, 55], [-55, -55], [55, -55], [-55, 55], [110, 0], [0, 110]];
  for (var i = 0; i < offs.length; i++) {
    var nx = chClamp(x + offs[i][0], 40, CH_WORLD_W - 40);
    var ny = chClamp(y + offs[i][1], 40, CH_WORLD_H - 40);
    var clash = false;
    for (var j = 0; j < world.structures.length; j++) {
      var s = world.structures[j];
      if (s.kind === kind && chDist(nx, ny, s.x, s.y) < 40) { clash = true; break; }
    }
    if (!clash) { return { x: nx, y: ny }; }
  }
  return { x: chClamp(x, 40, CH_WORLD_W - 40), y: chClamp(y, 40, CH_WORLD_H - 40) };
}

function chCanCraft(world, i) {
  var r = CH_RECIPES[i];
  if (!r || !world || !world.inv || !world.player) { return false; }
  var k;
  for (k in r.cost) {
    if ((world.inv[k] || 0) < r.cost[k]) { return false; }
  }
  if (r.needs === 'fire') {
    var fire = chNearestCampfire(world, world.player.x, world.player.y, 200);
    if (!fire || !fire.lit) { return false; }
  }
  if (r.id === 'beacon') {
    /* One beacon only, and it needs a lit campfire within 200px. */
    if (chNearestStructure(world, 'beacon', world.player.x, world.player.y, 100000)) { return false; }
    if (!chNearestCampfire(world, world.player.x, world.player.y, 200)) { return false; }
  }
  if (r.id === 'flare') {
    /* Flare needs an unlit beacon already built. */
    var b = chNearestStructure(world, 'beacon', world.player.x, world.player.y, 100000);
    if (!b || b.lit) { return false; }
  }
  /* Unique gear, once each. */
  if (r.id === 'axe' && (world.player.axe || (world.inv.axe || 0) > 0)) { return false; }
  if (r.id === 'rod' && (world.inv.rod || 0) > 0) { return false; }
  if (r.id === 'cloak' && (world.player.cloak || (world.inv.cloak || 0) > 0)) { return false; }
  if (r.id === 'waterskin' && (world.inv.waterskin || 0) > 0) { return false; }
  if (r.id === 'lantern' && (world.player.lantern || (world.inv.lantern || 0) > 0)) { return false; }
  return true;
}

function chCraft(world, i) {
  if (!chCanCraft(world, i)) { return false; }
  var r = CH_RECIPES[i];
  var k;
  for (k in r.cost) { world.inv[k] -= r.cost[k]; }
  var p = world.player;
  var spot;
  var beacon;
  switch (r.id) {
    case 'campfire':
      spot = chNudgeSpot(world, 'campfire', chPlacePos(world).x, chPlacePos(world).y);
      world.structures.push({ kind: 'campfire', x: spot.x, y: spot.y, lit: true, fuel: 100 });
      break;
    case 'shelter':
      spot = chNudgeSpot(world, 'shelter', chPlacePos(world).x, chPlacePos(world).y);
      world.structures.push({ kind: 'shelter', x: spot.x, y: spot.y });
      break;
    case 'axe':
      p.axe = true;
      world.inv.axe = 1;
      break;
    case 'torch':
      p.torchLit = true;
      world.inv.torch = 1;
      break;
    case 'rod':
      world.inv.rod = 1;
      break;
    case 'meal':
      world.inv.meal = (world.inv.meal || 0) + 1;
      world.stats.mealsCooked += 1;
      break;
    case 'cookedFish':
      world.inv.cookedFish = (world.inv.cookedFish || 0) + 1;
      world.stats.mealsCooked += 1;
      break;
    case 'waterskin':
      world.inv.waterskin = 1;
      break;
    case 'cloak':
      p.cloak = true;
      world.inv.cloak = 1;
      break;
    case 'bandage':
      world.inv.bandage = (world.inv.bandage || 0) + 1;
      world.health = Math.min(CH_HEALTH_MAX, world.health + 15);
      break;
    case 'salve':
      world.inv.salve = (world.inv.salve || 0) + 1;
      world.health = Math.min(CH_HEALTH_MAX, world.health + 30);
      break;
    case 'snare':
      spot = chNudgeSpot(world, 'snare', chPlacePos(world).x, chPlacePos(world).y);
      world.structures.push({ kind: 'snare', x: spot.x, y: spot.y, armed: true });
      break;
    case 'spikes':
      spot = chNudgeSpot(world, 'spikes', chPlacePos(world).x, chPlacePos(world).y);
      world.structures.push({ kind: 'spikes', x: spot.x, y: spot.y, charges: 3 });
      break;
    case 'lantern':
      spot = chNudgeSpot(world, 'lantern', chPlacePos(world).x, chPlacePos(world).y);
      world.structures.push({ kind: 'lantern', x: spot.x, y: spot.y, lit: true });
      p.lantern = true;
      world.inv.lantern = 1;
      break;
    case 'rope':
      world.inv.rope = (world.inv.rope || 0) + 1;
      break;
    case 'beacon':
      spot = chNudgeSpot(world, 'beacon', chPlacePos(world).x, chPlacePos(world).y);
      world.structures.push({ kind: 'beacon', x: spot.x, y: spot.y, lit: false });
      break;
    case 'flare':
      beacon = chNearestStructure(world, 'beacon', p.x, p.y, 100000);
      if (beacon) { beacon.lit = true; }
      world.victory = true;
      world.overReason = 'The beacon burns — rescue is coming. You survived the Hollow.';
      break;
    default:
      break;
  }
  if (!world.stats) { world.stats = {}; }
  world.stats.craftedCount = (world.stats.craftedCount || 0) + 1;
  if (typeof chAddFloat === 'function') {
    chAddFloat(world, p.x, p.y - 24, r.name + ' crafted!', '#ffd27a');
  }
  if (typeof chPlayCraft === 'function') { chPlayCraft(); }
  if (typeof chSetHint === 'function') { chSetHint(world, r.name + ' — ' + r.desc, 3); }
  return true;
}
