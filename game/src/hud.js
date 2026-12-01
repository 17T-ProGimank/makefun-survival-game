/* Ashenvale — hud.js
 * All screen-space UI: meter bars, inventory strip, day/time dial,
 * biome banner, weather label, mission list, toasts, build-mode
 * overlay, victory / game-over screens, hint line. The craft book
 * itself is drawn by crafting.js (builder B) via AV_drawCraftBook,
 * called here through a typeof guard.
 */
'use strict';

function AV_drawHUD(world, ctx) {
  var W = 1280, H = 720;

  // --- top bar background ---
  ctx.fillStyle = 'rgba(10, 12, 8, 0.72)';
  ctx.fillRect(0, 0, W, 46);
  ctx.fillStyle = 'rgba(10, 12, 8, 0.55)';
  ctx.fillRect(0, H - 30, W, 30);

  // --- meters: health / hunger / thirst / warmth ---
  var meters = [
    { label: 'HP', icon: '♥', color: '#e23b3b', v: world.health },
    { label: 'Hunger', icon: '🍖', color: '#f28c2e', v: world.hunger },
    { label: 'Thirst', icon: '💧', color: '#3e9be8', v: world.thirst },
    { label: 'Warmth', icon: '🔥', color: '#f2b544', v: world.warmth }
  ];
  ctx.font = 'bold 13px Verdana, sans-serif';
  ctx.textAlign = 'left';
  for (var m = 0; m < meters.length; m++) {
    var x = 14 + m * 190;
    var mt = meters[m];
    ctx.fillStyle = '#ffffff';
    ctx.fillText(mt.icon + ' ' + mt.label, x, 18);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.fillRect(x, 24, 130, 10);
    ctx.fillStyle = mt.color;
    ctx.fillRect(x, 24, 130 * AV_clamp(mt.v / 100, 0, 1), 10);
    ctx.fillStyle = '#ffffff';
    ctx.font = '11px Verdana, sans-serif';
    ctx.fillText(Math.round(mt.v), x + 136, 33);
    ctx.font = 'bold 13px Verdana, sans-serif';
  }

  // --- day / time dial (top-right of the bar) ---
  var clock = AV_clockString(world);
  var isNight = AV_isNight(world);
  var sunMoon = isNight ? '☾' : (AV_isDusk(world) ? '◐' : '☀');
  ctx.textAlign = 'right';
  ctx.fillStyle = '#f2b544';
  ctx.font = 'bold 17px Verdana, sans-serif';
  ctx.fillText(sunMoon + '  Day ' + world.day + ' — ' + clock, W - 16, 24);
  ctx.fillStyle = '#cfc9b8';
  ctx.font = '12px Verdana, sans-serif';
  var dayLabel = world.day > AV_CONFIG.DAYS_TO_SURVIVE ? 'Final night' :
    'Day ' + world.day + ' of ' + AV_CONFIG.DAYS_TO_SURVIVE;
  ctx.fillText(dayLabel + '  ·  Score ' + world.score, W - 16, 40);

  // --- weather label ---
  ctx.textAlign = 'left';
  ctx.fillStyle = '#cfc9b8';
  ctx.font = '13px Verdana, sans-serif';
  var wLabel = 'Weather: ' + world.weather;
  if (world.fishRunT > 0) wLabel += '  ·  🐟 Fish run! (' + Math.ceil(world.fishRunT) + 's)';
  if (world.eventName) wLabel += '  ·  ' + world.eventName;
  ctx.fillText(wLabel, 14, 66);

  // --- biome banner (on change) ---
  if (world.biomeBannerT > 0) {
    var biome = AV_biomeAt(world.player.x, world.player.y);
    ctx.textAlign = 'center';
    ctx.globalAlpha = AV_clamp(world.biomeBannerT, 0, 1);
    ctx.fillStyle = biome.text;
    ctx.font = 'bold 30px Georgia, serif';
    ctx.fillText(biome.name, W / 2, 110);
    ctx.font = 'italic 15px Georgia, serif';
    ctx.fillStyle = '#e8e4d8';
    ctx.fillText(AV_biomeHint(biome.id), W / 2, 134);
    ctx.globalAlpha = 1;
  }

  // --- mission list (top-right, under the bar) ---
  ctx.textAlign = 'left';
  ctx.font = '13px Verdana, sans-serif';
  var my = 84;
  ctx.fillStyle = 'rgba(10, 12, 8, 0.6)';
  ctx.fillRect(W - 330, 56, 316, 22 + world.missions.length * 20);
  ctx.fillStyle = '#f2b544';
  ctx.font = 'bold 13px Verdana, sans-serif';
  ctx.fillText('MISSIONS', W - 318, 74);
  ctx.font = '13px Verdana, sans-serif';
  for (var mi = 0; mi < world.missions.length; mi++) {
    var ms = world.missions[mi];
    ctx.fillStyle = ms.done ? '#7be382' : '#e8e4d8';
    ctx.fillText((ms.done ? '✓ ' : '○ ') + ms.name, W - 318, 94 + mi * 20);
  }

  // --- inventory strip (bottom) ---
  AV_drawInventoryStrip(world, ctx, W, H);

  // --- toasts ---
  ctx.textAlign = 'center';
  ctx.font = '14px Verdana, sans-serif';
  for (var t = 0; t < world.toasts.length; t++) {
    var toast = world.toasts[t];
    ctx.globalAlpha = AV_clamp(toast.t, 0, 1);
    ctx.fillStyle = 'rgba(10, 12, 8, 0.75)';
    var tw = ctx.measureText(toast.text).width + 24;
    ctx.fillRect(W / 2 - tw / 2, H - 108 - t * 28, tw, 24);
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(toast.text, W / 2, H - 91 - t * 28);
  }
  ctx.globalAlpha = 1;

  // --- hint line ---
  ctx.textAlign = 'center';
  ctx.fillStyle = '#cfc9b8';
  ctx.font = '13px Verdana, sans-serif';
  ctx.fillText(world.hint, W / 2, H - 10);

  // --- build-mode overlay ---
  if (world.buildMode) AV_drawBuildOverlay(world, ctx, W, H);

  // --- craft book (builder B draws it) ---
  if (world.bookOpen && typeof AV_drawCraftBook === 'function') {
    AV_drawCraftBook(world, ctx);
  } else if (world.bookOpen) {
    ctx.fillStyle = 'rgba(10, 12, 8, 0.85)';
    ctx.fillRect(W / 2 - 220, H / 2 - 120, 440, 240);
    ctx.fillStyle = '#f2b544';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Craft Book', W / 2, H / 2 - 88);
    ctx.fillStyle = '#e8e4d8';
    ctx.font = '14px Verdana, sans-serif';
    ctx.fillText('Crafting not loaded yet.', W / 2, H / 2 - 50);
  }

  // --- paused ---
  if (world.paused && !world.over) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 40px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', W / 2, H / 2);
    ctx.font = '16px Verdana, sans-serif';
    ctx.fillText('Press P to resume', W / 2, H / 2 + 34);
  }

  // --- victory / game over ---
  if (world.over) AV_drawEndScreen(world, ctx, W, H);
}

function AV_biomeHint(id) {
  switch (id) {
    case 'pine': return 'Tall pines, berries and game.';
    case 'frost': return 'Cold stone and wolf dens. Keep warm.';
    case 'mire': return 'Reeds, herbs and still ponds. Drink here.';
    case 'ember': return 'Flint and coal under an ash-grey sky.';
    case 'hollow': return 'Mushrooms, wisps… and something with ember antlers.';
    default: return '';
  }
}

// Inventory strip: small coloured icons + counts, only non-zero items
// plus the key tools even at zero (so the player sees what is missing).
function AV_drawInventoryStrip(world, ctx, W, H) {
  var colors = {
    wood: '#a9713a', stone: '#9a9aa2', fiber: '#c9b458', flint: '#3a3a42',
    berry: '#e23b3b', mushroom: '#9b5de5', herb: '#7ee081', fish: '#3e9be8',
    meat: '#c96a5a', hide: '#d8b98a', coal: '#222222', meal: '#f28c2e',
    cookedFish: '#e8a04a', salve: '#7be382', bandage: '#ffffff', torch: '#ff8c1a',
    lantern: '#ffd23e', rod: '#8a6a42', cloak: '#7a5a8a', rope: '#c9b458',
    waterskin: '#3e9be8', axe: '#b9b9c0', knife: '#c0c0c0', spear: '#8a6a42',
    snare: '#c9b458', spikes: '#b9b9c0', beacon: '#f2b544', flare: '#ff5a1f',
    jerky: '#a0522d', jam: '#c2185b', tea: '#8a6a42', charm: '#9b7ede',
    wall: '#8a6a42', farmPlot: '#4a2f1d', rack: '#8a6a42', tower: '#7a5a34'
  };
  var alwaysShow = ['axe', 'torch', 'rod', 'waterskin', 'cloak', 'beacon', 'flare'];
  var items = [];
  var keys = Object.keys(world.inv);
  for (var i = 0; i < keys.length; i++) {
    var k = keys[i];
    if (world.inv[k] > 0 || alwaysShow.indexOf(k) >= 0) items.push(k);
  }
  var x = 14, y = H - 62;
  ctx.font = '12px Verdana, sans-serif';
  ctx.textAlign = 'left';
  for (var j = 0; j < items.length; j++) {
    var name = items[j];
    var label = name + ' ×' + world.inv[name];
    var wpx = ctx.measureText(label).width + 26;
    if (x + wpx > W - 14) { x = 14; y -= 26; }
    ctx.fillStyle = 'rgba(10, 12, 8, 0.65)';
    ctx.fillRect(x, y, wpx, 22);
    ctx.fillStyle = colors[name] || '#ffffff';
    ctx.fillRect(x + 4, y + 5, 12, 12);
    ctx.fillStyle = world.inv[name] > 0 ? '#ffffff' : '#8a8a8a';
    ctx.fillText(label, x + 20, y + 16);
    x += wpx + 6;
  }
}

// Build-mode: grid overlay + placement ghost at the mouse.
function AV_drawBuildOverlay(world, ctx, W, H) {
  ctx.fillStyle = 'rgba(242, 181, 68, 0.9)';
  ctx.font = 'bold 16px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BUILD MODE — placing: ' + world.buildSel + '  (B to exit, 1-7 to choose)',
    W / 2, 92);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 1;
  for (var gx = 0; gx < W; gx += 40) {
    ctx.beginPath(); ctx.moveTo(gx, 46); ctx.lineTo(gx, H - 70); ctx.stroke();
  }
  for (var gy = 46; gy < H - 70; gy += 40) {
    ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke();
  }
  // Ghost at the mouse position.
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = '#f2b544';
  ctx.fillRect(world.mouse.x - 20, world.mouse.y - 14, 40, 28);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#ffffff';
  ctx.font = '12px Verdana, sans-serif';
  ctx.fillText(world.buildSel, world.mouse.x, world.mouse.y - 20);
}

// Victory / game-over screen with the score breakdown.
function AV_drawEndScreen(world, ctx, W, H) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.78)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  var win = world.victory;
  ctx.fillStyle = win ? '#f2b544' : '#e23b3b';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText(win ? 'THE EMBER BEACON BURNS' : 'ASH DID NOT SURVIVE', W / 2, 150);
  ctx.fillStyle = '#e8e4d8';
  ctx.font = 'italic 18px Georgia, serif';
  ctx.fillText(win
    ? 'Rescue is coming. Five biomes, one last ember — and you made it.'
    : world.overReason, W / 2, 190);

  var S = AV_CONFIG.SCORE;
  var rows = [
    ['Days survived', S.perDay + ' × ' + world.day, S.perDay * world.day],
    ['Gathered', S.perGathered + ' × ' + world.gathered, S.perGathered * world.gathered],
    ['Crafted', S.perCrafted + ' × ' + world.crafted, S.perCrafted * world.crafted],
    ['Meals cooked', S.perMeal + ' × ' + world.mealsCooked, S.perMeal * world.mealsCooked],
    ['Fish caught', S.perFish + ' × ' + world.fishCaught, S.perFish * world.fishCaught],
    ['Wolves repelled', S.perWolfRepelled + ' × ' + world.wolvesRepelled, S.perWolfRepelled * world.wolvesRepelled],
    ['Boars dodged', S.perBoarDodged + ' × ' + world.boarsDodged, S.perBoarDodged * world.boarsDodged],
    ['Wisps banished', S.perWispBanished + ' × ' + world.wispsBanished, S.perWispBanished * world.wispsBanished],
    ['Bears scared', S.perBearScared + ' × ' + world.bearsScared, S.perBearScared * world.bearsScared],
    ['Missions done', S.perMission + ' × ' + world.missionsDone, S.perMission * world.missionsDone]
  ];
  if (win) rows.push(['Victory bonus', '', S.victory]);
  ctx.font = '15px Verdana, sans-serif';
  var y = 240;
  for (var i = 0; i < rows.length; i++) {
    ctx.fillStyle = '#e8e4d8';
    ctx.textAlign = 'left';
    ctx.fillText(rows[i][0], W / 2 - 220, y);
    ctx.textAlign = 'right';
    ctx.fillText(String(rows[i][2]), W / 2 + 220, y);
    y += 24;
  }
  ctx.fillStyle = '#f2b544';
  ctx.font = 'bold 26px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TOTAL SCORE: ' + world.score, W / 2, y + 18);
  ctx.fillStyle = '#cfc9b8';
  ctx.font = '14px Verdana, sans-serif';
  ctx.fillText('Refresh the page to play again.', W / 2, y + 52);
}
