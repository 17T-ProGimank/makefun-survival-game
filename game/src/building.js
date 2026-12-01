/* Ashenvale — building.js (Builder B)
 * Build mode (B key toggles, world.buildMode): keys 1-5 pick what to
 * place, a click places it on the 40 px grid at the mouse world
 * position, if within 300 px of the player and not on a resource
 * node or another structure. Consumes one inventory item.
 * Farm plots grow: AV_stepBuilding marks them grown after 60 s
 * (gathering.js harvests a grown plot for +3 berries).
 * NOTE: AV_stepWorld (world.js, Builder A) does not call
 * AV_stepBuilding, so AV_stepEnemies (enemies.js) calls it at its
 * top every step — the one place guaranteed to run each frame.
 */
'use strict';

var AV_BUILD_ITEMS = ['wall', 'farmPlot', 'rack', 'tower', 'spikes'];
var AV_BUILD_LABELS = {
  wall: 'Wooden Wall', farmPlot: 'Farm Plot', rack: 'Drying Rack',
  tower: 'Watchtower', spikes: 'Spike Trap'
};
var AV_BUILD_GRID = 40;
var AV_BUILD_RANGE = 300;
var AV_FARM_GROW_SECONDS = 60;
var AV_TOWER_REPEL_RANGE = 150;
var AV_RACK_RANGE = 200;

// `n` is the KeyboardEvent code ('Digit1' ...) or a plain digit '1'-'5'.
function AV_buildSelect(world, n) {
  var d = n;
  if (typeof d === 'string' && d.indexOf('Digit') === 0) d = d.slice(5);
  if (typeof d === 'string' && d.indexOf('Numpad') === 0) d = d.slice(6);
  var idx = parseInt(d, 10) - 1;
  if (isNaN(idx) || idx < 0 || idx >= AV_BUILD_ITEMS.length) return false;
  world.buildSel = AV_BUILD_ITEMS[idx];
  AV_toast(world, 'Placing: ' + AV_BUILD_LABELS[world.buildSel] +
    ' (have ' + (world.inv[world.buildSel] || 0) + ')');
  return true;
}

// Place the selected item. wx/wy default to the mouse world position
// (main.js passes them; called with one arg it uses world.mouse).
function AV_buildPlace(world, wx, wy) {
  if (typeof wx !== 'number') wx = world.mouse.wx;
  if (typeof wy !== 'number') wy = world.mouse.wy;
  var kind = world.buildSel || 'wall';
  if ((world.inv[kind] || 0) <= 0) {
    AV_toast(world, 'No ' + AV_BUILD_LABELS[kind] + ' in inventory — craft one first (C).');
    return false;
  }
  var p = world.player;
  var dx = wx - p.x, dy = wy - p.y;
  if (dx * dx + dy * dy > AV_BUILD_RANGE * AV_BUILD_RANGE) {
    AV_toast(world, 'Too far — build within 300 px of Ash.');
    return false;
  }
  // Snap to the 40 px grid.
  var gx = Math.round(wx / AV_BUILD_GRID) * AV_BUILD_GRID;
  var gy = Math.round(wy / AV_BUILD_GRID) * AV_BUILD_GRID;
  gx = AV_clamp(gx, 20, world.width - 20);
  gy = AV_clamp(gy, 20, world.height - 20);
  // Not on a resource node (incl. ponds) or another structure.
  for (var i = 0; i < world.resources.length; i++) {
    var r = world.resources[i];
    var rdx = r.x - gx, rdy = r.y - gy;
    if (rdx * rdx + rdy * rdy < 30 * 30) {
      AV_toast(world, 'Blocked — something grows there already.');
      return false;
    }
  }
  for (var j = 0; j < world.structures.length; j++) {
    var s = world.structures[j];
    var sdx = s.x - gx, sdy = s.y - gy;
    if (sdx * sdx + sdy * sdy < 30 * 30) {
      AV_toast(world, 'Blocked — something is built there already.');
      return false;
    }
  }
  world.inv[kind]--;
  var st = {
    kind: kind, x: gx, y: gy, lit: false, hp: 40,
    charges: kind === 'spikes' ? 3 : 0
  };
  if (kind === 'farmPlot') { st.grown = false; st.growT = 0; }
  world.structures.push(st);
  if (kind === 'wall') {
    if (typeof world.wallsPlaced === 'number') world.wallsPlaced++;
    else world.wallsPlaced = 1;
  }
  AV_toast(world, 'Placed ' + AV_BUILD_LABELS[kind] + '.');
  AV_float(world, gx, gy - 24, AV_BUILD_LABELS[kind], '#f2b544');
  if (typeof AV_sfx === 'function') AV_sfx(world, 'craft');
  return true;
}

// Farm-plot growth. Called from AV_stepEnemies every step (see header).
function AV_stepBuilding(world, dt) {
  for (var i = 0; i < world.structures.length; i++) {
    var st = world.structures[i];
    if (st.kind === 'farmPlot' && !st.grown) {
      st.growT = (st.growT || 0) + dt;
      if (st.growT >= AV_FARM_GROW_SECONDS) {
        st.grown = true;
        AV_float(world, st.x, st.y - 24, 'Grown!', '#7ee081');
        AV_toast(world, 'A farm plot is ready to harvest.');
      }
    }
  }
}
