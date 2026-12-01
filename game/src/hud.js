'use strict';
/* Cinderhollow — hud.js (builder A)
   HUD: top bar, meters, inventory strip, missions panel, hint bar,
   crafting book overlay, title / pause / game-over / victory screens.
   Clock: a full in-game day maps to 24 clock hours starting 06:00,
   so time 0 = 06:00, dusk (100) = 22:40, night (110) = 00:20. */

var CH_INV_LABELS = {
  wood: 'Wood', stone: 'Stone', fiber: 'Fiber', flint: 'Flint',
  berry: 'Berries', mushroom: 'Mushroom', herb: 'Herb', fish: 'Fish',
  meat: 'Meat', hide: 'Hide', coal: 'Coal', meal: 'Meal',
  cookedFish: 'Cooked Fish', salve: 'Salve', bandage: 'Bandage',
  torch: 'Torch', lantern: 'Lantern', rod: 'Fishing Rod', cloak: 'Cloak',
  rope: 'Rope', waterskin: 'Waterskin', axe: 'Axe', snare: 'Snare',
  spikes: 'Spikes', beacon: 'Beacon', flare: 'Flare'
};

function chClockText(world) {
  /* 1 in-game minute = 10 clock minutes, day starts at 06:00. */
  var total = 360 + Math.floor(world.time) * 10;
  var hh = Math.floor(total / 60) % 24;
  var mm = total % 60;
  return (hh < 10 ? '0' + hh : '' + hh) + ':' + (mm < 10 ? '0' + mm : '' + mm);
}

function chWeatherName(world) {
  var w = world.weather || 'clear';
  return w.charAt(0).toUpperCase() + w.slice(1);
}

function chDrawMeter(ctx, x, y, w, label, value, max, color) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x, y, w, 26);
  ctx.fillStyle = '#222222';
  ctx.fillRect(x + 62, y + 7, w - 68, 12);
  ctx.fillStyle = color;
  var frac = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  ctx.fillRect(x + 62, y + 7, Math.round((w - 68) * frac), 12);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 6, y + 18);
  ctx.textAlign = 'right';
  ctx.fillText(String(Math.round(value)), x + w - 6, y + 18);
  ctx.textAlign = 'left';
}

function chDrawHud(world, ctx) {
  ctx.save();
  if (!world.started) {
    chDrawTitle(ctx, world);
    ctx.restore();
    return;
  }

  /* --- top bar --- */
  ctx.fillStyle = 'rgba(10,12,10,0.72)';
  ctx.fillRect(0, 0, CH_CANVAS_W, 46);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Day ' + world.day + ' / ' + CH_TOTAL_DAYS, 16, 30);
  ctx.fillStyle = '#ffffff';
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText(chClockText(world), 150, 30);
  ctx.fillText(chWeatherName(world), 250, 30);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd27a';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText('Score ' + world.score, CH_CANVAS_W - 16, 30);
  ctx.textAlign = 'left';

  /* --- meters --- */
  var mw = 210;
  var warmthColor = world.warmth < 40 ? '#4aa3ff' : '#ff9a3c';
  chDrawMeter(ctx, 16, 54, mw, 'Health', world.health, CH_HEALTH_MAX,
    world.health < 30 ? '#e04040' : '#58b368');
  chDrawMeter(ctx, 16 + mw + 10, 54, mw, 'Hunger', world.hunger, CH_HUNGER_MAX, '#e89a4a');
  chDrawMeter(ctx, 16 + (mw + 10) * 2, 54, mw, 'Thirst', world.thirst, CH_THIRST_MAX, '#4aa3d8');
  chDrawMeter(ctx, 16 + (mw + 10) * 3, 54, mw, 'Warmth', world.warmth, CH_WARMTH_MAX, warmthColor);

  /* --- missions panel (right side) --- */
  var px = CH_CANVAS_W - 264;
  var py = 96;
  ctx.fillStyle = 'rgba(10,12,10,0.62)';
  ctx.fillRect(px, py, 248, 34 + 5 * 26);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('Missions', px + 12, py + 22);
  ctx.font = '14px system-ui, sans-serif';
  if (!world.missions || world.missions.length === 0) {
    ctx.fillStyle = '#cccccc';
    ctx.fillText('No missions yet.', px + 12, py + 52);
  } else {
    for (var mi = 0; mi < Math.min(5, world.missions.length); mi++) {
      var m = world.missions[mi];
      var done = !!(m.done || m.completed);
      ctx.fillStyle = done ? '#7ac98a' : '#ffffff';
      var title = m.title || m.name || m.id || 'Mission';
      ctx.fillText((done ? '✓ ' : '○ ') + title, px + 12, py + 52 + mi * 26);
    }
  }

  /* --- inventory strip (bottom-left, only nonzero items) --- */
  var items = [];
  var keys = Object.keys(world.inv);
  for (var ki = 0; ki < keys.length; ki++) {
    var k = keys[ki];
    if (world.inv[k] > 0) {
      items.push((CH_INV_LABELS[k] || k) + ' ' + world.inv[k]);
    }
  }
  if (items.length > 0) {
    ctx.font = '13px system-ui, sans-serif';
    var perRow = 7;
    var rows = Math.ceil(items.length / perRow);
    var stripH = 8 + rows * 20 + 6;
    ctx.fillStyle = 'rgba(10,12,10,0.62)';
    ctx.fillRect(12, CH_CANVAS_H - 44 - stripH, 640, stripH);
    ctx.fillStyle = '#ffffff';
    for (var ii = 0; ii < items.length; ii++) {
      var col = ii % perRow;
      var row = Math.floor(ii / perRow);
      ctx.fillText(items[ii], 22 + col * 90, CH_CANVAS_H - 44 - stripH + 24 + row * 20);
    }
  }

  /* --- hint bar --- */
  if (world.hint && world.hintTimer > 0) {
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.textAlign = 'center';
    var hw = ctx.measureText(world.hint).width + 32;
    ctx.fillStyle = 'rgba(10,12,10,0.72)';
    ctx.fillRect((CH_CANVAS_W - hw) / 2, CH_CANVAS_H - 40, hw, 30);
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(world.hint, CH_CANVAS_W / 2, CH_CANVAS_H - 19);
    ctx.textAlign = 'left';
  }

  /* --- controls reminder (small, bottom-right) --- */
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('WASD move · E gather · Q eat · F drink · C craft · P pause · M mute', CH_CANVAS_W - 14, CH_CANVAS_H - 48);
  ctx.textAlign = 'left';

  if (world.bookOpen) { chDrawBook(ctx, world); }
  if (world.paused && !world.over && !world.victory) { chDrawPause(ctx); }
  /* Victory takes precedence: a lit beacon is a win even if the world
     was also marked over (staged victory screenshots set both). */
  if (world.victory) { chDrawVictory(ctx, world); }
  else if (world.over) { chDrawGameOver(ctx, world); }
  ctx.restore();
}

function chDrawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(8,12,10,0.88)';
  ctx.fillRect(0, 0, CH_CANVAS_W, CH_CANVAS_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 52px Georgia, serif';
  ctx.fillText('Cinderhollow', CH_CANVAS_W / 2, 190);
  ctx.fillStyle = '#ffffff';
  ctx.font = '28px Georgia, serif';
  ctx.fillText('Seven Days to the Beacon', CH_CANVAS_W / 2, 238);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillStyle = '#cccccc';
  ctx.fillText('Wren is stranded in a haunted hollow. Gather by day, survive the nights,', CH_CANVAS_W / 2, 300);
  ctx.fillText('and light the rescue beacon before the seventh dawn passes.', CH_CANVAS_W / 2, 328);
  ctx.fillStyle = '#ffffff';
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText('WASD / arrows — move      Click — walk there', CH_CANVAS_W / 2, 396);
  ctx.fillText('E — gather / chop      Q — eat      F — drink', CH_CANVAS_W / 2, 424);
  ctx.fillText('C — crafting book      1–9, 0 — craft      P — pause      M — mute', CH_CANVAS_W / 2, 452);
  ctx.fillStyle = '#ffd27a';
  ctx.font = 'bold 22px system-ui, sans-serif';
  var blink = (Math.floor(world.elapsed * 2) % 2 === 0) ? 'Press Enter or click to begin' : '';
  ctx.fillText(blink, CH_CANVAS_W / 2, 530);
  ctx.textAlign = 'left';
}

function chDrawBook(ctx, world) {
  ctx.fillStyle = 'rgba(0,0,0,0.72)';
  ctx.fillRect(0, 0, CH_CANVAS_W, CH_CANVAS_H);
  var bw = 720;
  var bh = 560;
  var bx = (CH_CANVAS_W - bw) / 2;
  var by = (CH_CANVAS_H - bh) / 2;
  ctx.fillStyle = '#1d2416';
  ctx.fillRect(bx, by, bw, bh);
  ctx.strokeStyle = '#c9a25e';
  ctx.lineWidth = 2;
  ctx.strokeRect(bx, by, bw, bh);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Crafting Book', CH_CANVAS_W / 2, by + 40);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = '#cccccc';
  ctx.fillText('Press a number key to craft · C to close', CH_CANVAS_W / 2, by + 64);
  ctx.textAlign = 'left';

  var recipes = (typeof CH_RECIPES !== 'undefined' && CH_RECIPES) ? CH_RECIPES : [];
  if (recipes.length === 0) {
    ctx.fillStyle = '#ffffff';
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('No recipes loaded.', bx + 24, by + 110);
    return;
  }
  /* 17 recipes at 26px a row: by+92 + 16*26 = by+508, inside by+560. */
  for (var i = 0; i < recipes.length; i++) {
    var r = recipes[i];
    var y = by + 92 + i * 26;
    if (y > by + bh - 16) { break; }
    var cost = r.cost || r.ingredients || r.needs || {};
    var costParts = [];
    var afford = true;
    var ck = Object.keys(cost);
    for (var ci = 0; ci < ck.length; ci++) {
      var need = cost[ck[ci]];
      costParts.push((CH_INV_LABELS[ck[ci]] || ck[ci]) + ' ' + need);
      if ((world.inv[ck[ci]] || 0) < need) { afford = false; }
    }
    /* Hotkeyed recipes show their key; book-only recipes show none. */
    var keyLabel = (typeof r.key !== 'undefined' && r.key) ? '[' + r.key + '] ' : '';
    ctx.fillStyle = afford ? '#7ac98a' : '#999999';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(keyLabel + (r.name || r.id || 'Recipe'), bx + 24, y);
    ctx.fillStyle = afford ? '#e8e8e8' : '#888888';
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText(costParts.join('  +  '), bx + 320, y);
  }
}

function chDrawPause(ctx) {
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(0, 0, CH_CANVAS_W, CH_CANVAS_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px Georgia, serif';
  ctx.fillText('Paused', CH_CANVAS_W / 2, 340);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText('Press P or Esc to resume', CH_CANVAS_W / 2, 384);
  ctx.textAlign = 'left';
}

function chDrawStats(ctx, world, y) {
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Days survived: ' + world.day + '    Score: ' + world.score, CH_CANVAS_W / 2, y);
  ctx.fillText('Gathered: ' + world.stats.gathered + '    Crafted: ' + world.stats.craftedCount +
    '    Meals: ' + world.stats.mealsCooked + '    Fish: ' + world.stats.fishCaught, CH_CANVAS_W / 2, y + 30);
  ctx.fillText('Wolves repelled: ' + world.stats.wolvesRepelled + '    Wisps banished: ' + world.stats.wispsBanished +
    '    Missions done: ' + chMissionsDone(world), CH_CANVAS_W / 2, y + 60);
}

function chDrawGameOver(ctx, world) {
  ctx.fillStyle = 'rgba(10,4,4,0.82)';
  ctx.fillRect(0, 0, CH_CANVAS_W, CH_CANVAS_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e05a5a';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText('Wren did not survive', CH_CANVAS_W / 2, 250);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(world.overReason || 'The hollow claimed another traveller.', CH_CANVAS_W / 2, 300);
  chDrawStats(ctx, world, 360);
  ctx.fillStyle = '#ffd27a';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('Press R to try again', CH_CANVAS_W / 2, 480);
  ctx.textAlign = 'left';
}

function chDrawVictory(ctx, world) {
  ctx.fillStyle = 'rgba(8,14,10,0.82)';
  ctx.fillRect(0, 0, CH_CANVAS_W, CH_CANVAS_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText('The beacon is lit!', CH_CANVAS_W / 2, 250);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('A ship on the horizon turns toward the light. Wren is going home.', CH_CANVAS_W / 2, 300);
  chDrawStats(ctx, world, 360);
  ctx.fillStyle = '#ffd27a';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('Press R to play again', CH_CANVAS_W / 2, 480);
  ctx.textAlign = 'left';
}
