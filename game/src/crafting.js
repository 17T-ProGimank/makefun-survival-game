/* Ashenvale — crafting.js (Builder B)
 * 28 recipes in AV_RECIPES, the craft book overlay, and the
 * number-key crafting (keys 1-9, 0 craft the recipes on the current
 * book page, 10 per page; ArrowLeft / ArrowRight turn the page).
 * "Needs fire" = a lit campfire within 200 px (AV_nearLitFire).
 * "Needs rack" = a drying rack structure within 200 px.
 * "Needs beacon" = a placed (unlit) beacon structure.
 * Placement recipes put their structure at the player; the wall /
 * farm plot / rack / tower recipes give inventory items that build
 * mode (building.js) places on the 40 px grid.
 */
'use strict';

var AV_RECIPES = [
  { id: 'axe',     name: 'Stone Axe',      cost: { wood: 3, stone: 2, fiber: 1 }, desc: '+1 yield per swing', effect: 'axe' },
  { id: 'knife',   name: 'Stone Knife',    cost: { stone: 2, fiber: 1 }, desc: '+1 on bush, herb, mushroom', effect: 'knife' },
  { id: 'spear',   name: 'Spear',          cost: { wood: 4, flint: 2 }, desc: 'A long hunting spear', effect: 'spear' },
  { id: 'rod',     name: 'Fishing Rod',    cost: { wood: 3, fiber: 2 }, desc: 'Fish at ponds', effect: 'rod' },
  { id: 'torch',   name: 'Torch',          cost: { wood: 2, fiber: 1, coal: 1 }, desc: 'Carried light; wolves keep away', effect: 'torch' },
  { id: 'lantern', name: 'Lantern',        cost: { wood: 3, flint: 1, coal: 1 }, desc: 'A lit light post at your feet', effect: 'lantern' },
  { id: 'campfire', name: 'Campfire',      cost: { wood: 5, stone: 3 }, desc: 'Lit fire at your feet: warmth, light, cooking', effect: 'campfire' },
  { id: 'leanto',  name: 'Lean-to Shelter', cost: { wood: 8, fiber: 4 }, desc: 'Shelter at your feet: halves night cold', effect: 'leanto' },
  { id: 'wall',    name: 'Wooden Wall',    cost: { wood: 4 }, desc: 'Place in build mode (B)', effect: 'wall' },
  { id: 'farmplot', name: 'Farm Plot',     cost: { wood: 3, fiber: 2 }, desc: 'Place in build mode; grows berries in 60 s', effect: 'farmPlot' },
  { id: 'rack',    name: 'Drying Rack',    cost: { wood: 4, fiber: 2 }, desc: 'Place in build mode; enables jerky', effect: 'rack' },
  { id: 'tower',   name: 'Watchtower',     cost: { wood: 10, stone: 6 }, desc: 'Place in build mode; wolves keep away within 150 px', effect: 'tower' },
  { id: 'spikes',  name: 'Spike Trap',     cost: { wood: 4, stone: 2 }, desc: 'Spikes at your feet, 3 charges, 25 damage', effect: 'spikes' },
  { id: 'snare',   name: 'Snare Trap',     cost: { fiber: 3, wood: 2 }, desc: 'Snare at your feet, 20 damage, consumed', effect: 'snare' },
  { id: 'meal',    name: 'Cooked Meal',    cost: { berry: 2, mushroom: 1 }, needsFire: true, desc: 'Hearty food (+35 hunger when eaten)', effect: 'meal' },
  { id: 'roastfish', name: 'Roast Fish',   cost: { fish: 1 }, needsFire: true, desc: 'Roast fish (+30 hunger, +5 health when eaten)', effect: 'cookedFish' },
  { id: 'jerky',   name: 'Jerky',          cost: { meat: 1 }, needsRack: true, desc: 'Dried meat (+18 hunger when eaten)', effect: 'jerky' },
  { id: 'jam',     name: 'Berry Jam',      cost: { berry: 3, herb: 1 }, desc: 'Sweet preserves (counts as a meal)', effect: 'jam' },
  { id: 'tea',     name: 'Herbal Tea',     cost: { herb: 2, mushroom: 1 }, needsFire: true, desc: 'Warm drink (+15 warmth, +10 health)', effect: 'tea' },
  { id: 'bandage', name: 'Bandage',        cost: { fiber: 2, herb: 1 }, desc: 'Heals +15 now', effect: 'bandage' },
  { id: 'salve',   name: 'Healing Salve',  cost: { herb: 2, mushroom: 1 }, desc: 'Heals +30 now', effect: 'salve' },
  { id: 'charm',   name: 'Ember Charm',    cost: { coal: 2, flint: 1, fiber: 1 }, desc: 'Warmth drain x0.7 while held', effect: 'charm' },
  { id: 'cloak',   name: 'Warm Cloak',     cost: { hide: 3, fiber: 2 }, desc: 'Warmth drain halved', effect: 'cloak' },
  { id: 'waterskin', name: 'Waterskin',    cost: { hide: 2, fiber: 1 }, desc: 'Drink anywhere (F)', effect: 'waterskin' },
  { id: 'rope',    name: 'Rope',           cost: { fiber: 4 }, desc: 'Cord for the beacon', effect: 'rope' },
  { id: 'beacon',  name: 'Rescue Beacon',  cost: { wood: 8, stone: 4, rope: 2, flint: 1 }, needsFire: true, desc: 'Beacon structure at your feet (unlit)', effect: 'beacon' },
  { id: 'flare',   name: 'Signal Flare',   cost: { wood: 1, coal: 1, fiber: 1 }, needsBeacon: true, desc: 'Lights the beacon — rescue, victory!', effect: 'flare' },
  { id: 'frostsalve', name: 'Frost Salve', cost: { herb: 2, coal: 1 }, desc: 'Warmth +25 now', effect: 'frostsalve' }
];

var AV_CRAFT_PER_PAGE = 10;

function AV_craftPageCount() {
  return Math.ceil(AV_RECIPES.length / AV_CRAFT_PER_PAGE);
}

function AV_nearRack(world, range) {
  var p = world.player;
  for (var i = 0; i < world.structures.length; i++) {
    var s = world.structures[i];
    if (s.kind === 'rack') {
      var dx = s.x - p.x, dy = s.y - p.y;
      if (dx * dx + dy * dy < range * range) return true;
    }
  }
  return false;
}

function AV_hasBeacon(world) {
  for (var i = 0; i < world.structures.length; i++) {
    if (world.structures[i].kind === 'beacon') return true;
  }
  return false;
}

function AV_canCraft(world, recipe) {
  var keys = Object.keys(recipe.cost);
  for (var i = 0; i < keys.length; i++) {
    var k = keys[i];
    if ((world.inv[k] || 0) < recipe.cost[k]) return false;
  }
  if (recipe.needsFire && !AV_nearLitFire(world, AV_CONFIG.FIRE_RANGE)) return false;
  if (recipe.needsRack && !AV_nearRack(world, AV_CONFIG.FIRE_RANGE)) return false;
  if (recipe.needsBeacon && !AV_hasBeacon(world)) return false;
  return true;
}

function AV_costString(recipe) {
  var parts = [];
  var keys = Object.keys(recipe.cost);
  for (var i = 0; i < keys.length; i++) parts.push(recipe.cost[keys[i]] + ' ' + keys[i]);
  if (recipe.needsFire) parts.push('needs lit fire');
  if (recipe.needsRack) parts.push('needs drying rack');
  if (recipe.needsBeacon) parts.push('needs beacon placed');
  return parts.join(' + ');
}

function AV_placeStructure(world, kind, lit, extra) {
  var p = world.player;
  var st = { kind: kind, x: p.x, y: p.y, lit: !!lit, hp: 40, charges: 3 };
  if (extra) for (var k in extra) st[k] = extra[k];
  world.structures.push(st);
  return st;
}

function AV_craft(world, id) {
  var recipe = null;
  for (var i = 0; i < AV_RECIPES.length; i++) {
    if (AV_RECIPES[i].id === id) recipe = AV_RECIPES[i];
  }
  if (!recipe) return false;
  if (!AV_canCraft(world, recipe)) {
    AV_toast(world, 'Cannot craft ' + recipe.name + ' — missing: ' + AV_costString(recipe));
    return false;
  }
  var keys = Object.keys(recipe.cost);
  for (var j = 0; j < keys.length; j++) world.inv[keys[j]] -= recipe.cost[keys[j]];

  var p = world.player;
  switch (recipe.effect) {
    case 'campfire':
      AV_placeStructure(world, 'campfire', true);
      break;
    case 'leanto':
      AV_placeStructure(world, 'leanto', false);
      break;
    case 'lantern':
      world.inv.lantern++;
      AV_placeStructure(world, 'lantern', true);
      break;
    case 'spikes':
      AV_placeStructure(world, 'spikes', false);
      break;
    case 'snare':
      AV_placeStructure(world, 'snare', false, { charges: 1 });
      break;
    case 'beacon':
      AV_placeStructure(world, 'beacon', false);
      break;
    case 'flare': {
      var lit = null;
      for (var b = 0; b < world.structures.length; b++) {
        if (world.structures[b].kind === 'beacon') lit = world.structures[b];
      }
      if (lit) lit.lit = true;
      world.beaconLit = true;
      world.victory = true;
      break;
    }
    case 'bandage':
      world.inv.bandage++;
      AV_healPlayer(world, 15);
      break;
    case 'salve':
      world.inv.salve++;
      AV_healPlayer(world, 30);
      break;
    case 'tea':
      world.inv.tea++;
      world.warmth = AV_clamp(world.warmth + 15, 0, 100);
      AV_healPlayer(world, 10);
      break;
    case 'frostsalve':
      world.warmth = AV_clamp(world.warmth + 25, 0, 100);
      break;
    case 'meal':
      world.inv.meal++;
      world.mealsCooked++;
      break;
    case 'roastfish':
      world.inv.cookedFish++;
      world.mealsCooked++;
      break;
    case 'jam':
      world.inv.jam++;
      world.mealsCooked++;
      break;
    default:
      // axe, knife, spear, rod, torch, wall, farmPlot, rack, tower,
      // jerky, charm, cloak, waterskin, rope: inventory items.
      world.inv[recipe.effect]++;
      break;
  }

  world.crafted++;
  if (!world.craftedIds) world.craftedIds = [];
  if (world.craftedIds.indexOf(recipe.id) < 0) world.craftedIds.push(recipe.id);
  AV_toast(world, 'Crafted ' + recipe.name + '.');
  AV_float(world, p.x, p.y - 30, recipe.name + '!', '#f2b544');
  if (typeof AV_sfx === 'function') AV_sfx(world, 'craft');
  return true;
}

// Number keys 1-9, 0 craft the recipes on the current book page;
// ArrowLeft / ArrowRight (or PageUp / PageDown) turn the page.
// `digit` is the KeyboardEvent code ('Digit1' ...) or a plain digit.
function AV_craftKey(world, digit) {
  if (typeof world.bookPage !== 'number') world.bookPage = 0;
  var pages = AV_craftPageCount();
  if (digit === 'ArrowLeft' || digit === 'PageUp') {
    world.bookPage = (world.bookPage + pages - 1) % pages;
    return true;
  }
  if (digit === 'ArrowRight' || digit === 'PageDown') {
    world.bookPage = (world.bookPage + 1) % pages;
    return true;
  }
  var d = digit;
  if (typeof d === 'string' && d.indexOf('Digit') === 0) d = d.slice(5);
  if (typeof d === 'string' && d.indexOf('Numpad') === 0) d = d.slice(6);
  var slot = d === '0' ? 9 : (parseInt(d, 10) - 1);
  if (isNaN(slot) || slot < 0 || slot > 9) return false;
  var idx = world.bookPage * AV_CRAFT_PER_PAGE + slot;
  if (idx >= AV_RECIPES.length) return false;
  return AV_craft(world, AV_RECIPES[idx].id);
}

// ---- the craft book overlay (called from hud.js when bookOpen) --------

function AV_drawCraftBook(world, ctx) {
  var W = 1280, H = 720;
  if (typeof world.bookPage !== 'number') world.bookPage = 0;
  var pages = AV_craftPageCount();
  if (world.bookPage >= pages) world.bookPage = 0;

  var pw = 920, ph = 560, px = (W - pw) / 2, py = (H - ph) / 2;
  ctx.fillStyle = 'rgba(8, 10, 6, 0.92)';
  ctx.fillRect(px, py, pw, ph);
  ctx.strokeStyle = '#f2b544';
  ctx.lineWidth = 3;
  ctx.strokeRect(px, py, pw, ph);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#f2b544';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText('Craft Book — Ash\'s Recipes', W / 2, py + 40);
  ctx.fillStyle = '#cfc9b8';
  ctx.font = '14px Verdana, sans-serif';
  ctx.fillText('Keys 1-9, 0 craft · Arrow keys turn pages · C closes',
    W / 2, py + 64);

  var start = world.bookPage * AV_CRAFT_PER_PAGE;
  var y = py + 92;
  ctx.textAlign = 'left';
  for (var i = 0; i < AV_CRAFT_PER_PAGE; i++) {
    var idx = start + i;
    if (idx >= AV_RECIPES.length) break;
    var r = AV_RECIPES[idx];
    var can = AV_canCraft(world, r);
    var rowY = y + i * 42;
    if (can) {
      ctx.fillStyle = 'rgba(123, 227, 130, 0.16)';
      ctx.fillRect(px + 16, rowY - 18, pw - 32, 36);
    }
    ctx.fillStyle = can ? '#7be382' : '#8a8a8a';
    ctx.font = 'bold 15px Verdana, sans-serif';
    var num = (i === 9) ? '0' : String(i + 1);
    ctx.fillText('[' + num + ']', px + 28, rowY + 4);
    ctx.fillStyle = can ? '#ffffff' : '#b8b4a8';
    ctx.fillText(r.name, px + 84, rowY + 4);
    ctx.fillStyle = can ? '#ffe9a8' : '#8a8a8a';
    ctx.font = '13px Verdana, sans-serif';
    ctx.fillText(AV_costString(r), px + 300, rowY + 4);
    ctx.fillStyle = '#cfc9b8';
    ctx.fillText(r.desc, px + 620, rowY + 4);
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#f2b544';
  ctx.font = 'bold 15px Verdana, sans-serif';
  var dots = '';
  for (var pg = 0; pg < pages; pg++) dots += (pg === world.bookPage ? '● ' : '○ ');
  ctx.fillText('Page ' + (world.bookPage + 1) + ' of ' + pages + '  ' + dots,
    W / 2, py + ph - 22);
}
