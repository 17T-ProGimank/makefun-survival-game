/* Ashenvale — gathering.js (Builder B)
 * Swing gathering at resource nodes and grown farm plots.
 * One swing = one hp off the node, +2 of its resource (+1 with a
 * stone axe, +1 more with a stone knife on bush/herb/mushroom).
 * Depleted rocks also yield coal; ponds never run out and give fish
 * with a rod (+2 during a fish run). Called by player.js
 * (AV_playerSwing) with the mouse world position; reach is 70 px.
 */
'use strict';

// Resource yielded by each node kind.
var AV_GATHER_YIELD = {
  tree: 'wood', rock: 'stone', flint: 'flint', bush: 'berry',
  mushroom: 'mushroom', herb: 'herb', reed: 'fiber', pond: 'fish'
};

var AV_GATHER_LABEL = {
  wood: 'wood', stone: 'stone', flint: 'flint', berry: 'berries',
  mushroom: 'mushrooms', herb: 'herbs', fiber: 'fiber', fish: 'fish'
};

function AV_gatherAt(world, wx, wy) {
  var p = world.player;
  var reach = AV_CONFIG.SWING_REACH;

  // --- grown farm plot first: harvest +3 berries, honour Green Thumb.
  var bestPlot = null, bestPlotD = reach * reach;
  for (var s = 0; s < world.structures.length; s++) {
    var st = world.structures[s];
    if (st.kind !== 'farmPlot' || !st.grown) continue;
    var pdx = st.x - wx, pdy = st.y - wy;
    var pd = pdx * pdx + pdy * pdy;
    if (pd < bestPlotD) { bestPlotD = pd; bestPlot = st; }
  }
  if (bestPlot) {
    world.inv.berry += 3;
    world.gathered++;
    bestPlot.grown = false;
    bestPlot.growT = 0;
    if (typeof world.farmHarvests === 'number') world.farmHarvests++;
    else world.farmHarvests = 1;
    AV_float(world, bestPlot.x, bestPlot.y - 20, '+3 berries', '#e23b3b');
    AV_toast(world, 'Harvested the farm plot. (+3 berries)');
    if (typeof AV_sfx === 'function') AV_sfx(world, 'gather');
    if (typeof AV_earnHonour === 'function') AV_earnHonour(world, 'greenthumb');
    return true;
  }

  // --- nearest live node within reach of the swing point ---
  var best = null, bestD = reach * reach;
  for (var i = 0; i < world.resources.length; i++) {
    var r = world.resources[i];
    if (r.hp <= 0 && r.kind !== 'pond') continue; // depleted (ponds never deplete)
    var dx = r.x - wx, dy = r.y - wy;
    var d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; best = r; }
  }

  if (!best) {
    // Swing whiffs: animation only.
    p.swingT = 0.25;
    return false;
  }

  // --- ponds need a rod ---
  if (best.kind === 'pond') {
    if (world.inv.rod <= 0) {
      AV_toast(world, 'You need a fishing rod to fish here.');
      p.swingT = 0.25;
      return false;
    }
    var fish = world.fishRunT > 0 ? 2 : 1;
    world.inv.fish += fish;
    world.fishCaught += fish;
    world.gathered++;
    if (world.fishRunT > 0) {
      if (typeof world.fishRunCatches === 'number') world.fishRunCatches++;
      else world.fishRunCatches = 1;
      if (typeof AV_earnHonour === 'function') AV_earnHonour(world, 'anglerluck');
    }
    AV_float(world, best.x, best.y - 20, '+' + fish + ' fish', '#3e9be8');
    AV_toast(world, 'Caught ' + fish + ' fish.');
    if (typeof AV_sfx === 'function') AV_sfx(world, 'gather');
    return true;
  }

  // --- ordinary node: one swing, one hp ---
  var amount = AV_CONFIG.GATHER_YIELD; // +2
  if (world.inv.axe > 0) amount += AV_CONFIG.AXE_BONUS; // +1
  if (world.inv.knife > 0 &&
      (best.kind === 'bush' || best.kind === 'herb' || best.kind === 'mushroom')) {
    amount += 1;
  }
  var item = AV_GATHER_YIELD[best.kind];
  world.inv[item] += amount;
  world.gathered++;
  best.hp -= 1;
  AV_float(world, best.x, best.y - 24, '+' + amount + ' ' + AV_GATHER_LABEL[item], '#ffffff');
  if (typeof AV_sfx === 'function') AV_sfx(world, 'gather');

  if (best.hp <= 0) {
    if (best.kind === 'rock') {
      // A depleted rock also yields coal (+1 extra during an emberstorm).
      var coal = world.weather === 'emberstorm' ? 2 : 1;
      world.inv.coal += coal;
      AV_float(world, best.x, best.y - 44, '+' + coal + ' coal', '#222222');
      AV_toast(world, 'The rock crumbles — and yields ' + coal + ' coal.');
    } else if (best.kind === 'tree') {
      AV_toast(world, 'The tree is felled.');
    } else if (best.kind === 'bush') {
      AV_toast(world, 'Picked the bush clean.');
    } else {
      AV_toast(world, 'Gathered the last of it.');
    }
  }
  return true;
}
