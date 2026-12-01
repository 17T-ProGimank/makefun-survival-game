'use strict';
/* Emberwood — HUD: bars, missions, clock, score, inventory, craft panel,
   hints, crafting book and pause overlays. Canvas 2D, ember art.
   Uses ewClockText, ewIsNight, ewScore, ewMissionsDone, ewCraftableList,
   ewCanCraft, EW_RECIPES, EW_GOAL_DAY. Hit zones for main.js clicks are
   published on EW_HUD_ZONES. */

var EW_HUD_ZONES = { craft: [], eat: null, book: null };

var EW_HUD_FONT = 'system-ui, sans-serif';
var EW_HUD_CREAM = '#ffe9a8';
var EW_HUD_BRIGHT = '#fff3d0';
var EW_HUD_DIM = '#c9b48a';
var EW_HUD_AMBER = '#e8a33d';
var EW_HUD_PANEL = 'rgba(38,30,18,0.92)';

function ewHudPanel(ctx, x, y, w, h) {
  ctx.fillStyle = EW_HUD_PANEL;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = EW_HUD_AMBER;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function ewHudBar(ctx, x, y, w, h, frac, fill, label, text) {
  ctx.fillStyle = '#1a120a';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 7);
  ctx.fill();
  ctx.fillStyle = fill;
  if (frac > 0) {
    ctx.beginPath();
    ctx.roundRect(x + 2, y + 2, Math.max(0, (w - 4) * ewClamp(frac, 0, 1)), h - 4, 5);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(232,163,61,0.7)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 7);
  ctx.stroke();
  ctx.fillStyle = EW_HUD_BRIGHT;
  ctx.font = 'bold 13px ' + EW_HUD_FONT;
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 8, y + h - 5);
  ctx.textAlign = 'right';
  ctx.fillText(text, x + w - 8, y + h - 5);
  ctx.textAlign = 'left';
}

function ewHudRecipeName(id, r) {
  if (r && (r.name || r.title || r.label)) return r.name || r.title || r.label;
  var names = { 1: 'Campfire', 2: 'Lean-to', 3: 'Stone Axe', 4: 'Torch',
    5: 'Cooked Meal', 6: 'Spike Trap', 7: 'Healing Salve' };
  return names[id] || ('Recipe ' + id);
}

function ewHudRecipeCost(id, r) {
  var cost = (r && (r.cost || r.ingredients)) || null;
  if (!cost) {
    var fallback = { 1: { wood: 5, stone: 3 }, 2: { wood: 8, fiber: 4 },
      3: { wood: 2, stone: 2 }, 4: { wood: 1, fiber: 1 },
      5: { berry: 2, mushroom: 1 }, 6: { wood: 4, stone: 2 },
      7: { herb: 2, berry: 1 } };
    cost = fallback[id] || {};
  }
  var labels = { wood: 'wood', stone: 'stone', fiber: 'fiber',
    berry: 'berry', mushroom: 'shroom', herb: 'herb' };
  var parts = [], k;
  for (k in cost) {
    if (cost[k]) parts.push(cost[k] + ' ' + (labels[k] || k));
  }
  return parts.join(' · ');
}

function ewHudRecipeBlurb(id, r) {
  if (r && r.blurb) return r.blurb;
  var blurbs = {
    1: 'Light, warmth and safety. Wolves keep their distance.',
    2: 'A roof of boughs. Heals you, halves wolf bites, sheds rain.',
    3: 'Chop twice as fast and take an extra yield from every node.',
    4: 'A pocket of light that follows you through the night.',
    5: 'Needs a campfire nearby. Restores 45 hunger, 10 health.',
    6: 'Wooden spikes at your feet. A wolf that steps on them takes 25 damage.',
    7: 'A poultice of herb and berry. Restores 30 health at once.'
  };
  return blurbs[id] || '';
}

function ewHudRecipes(world) {
  var list = null, i, id;
  try { list = ewCraftableList(world); } catch (e) { list = null; }
  var out = [];
  for (i = 0; i < 7; i++) {
    id = i + 1;
    var r = EW_RECIPES ? (EW_RECIPES[id] || EW_RECIPES[i]) : null;
    var afford = false;
    if (list && list[i]) {
      afford = !!(list[i].affordable || list[i].canCraft || list[i].can);
      if (list[i].recipe) r = list[i].recipe;
      else if (list[i].name) r = list[i];
    } else {
      try { afford = ewCanCraft(world, id); } catch (e2) { afford = false; }
    }
    out.push({ id: id, recipe: r, affordable: afford });
  }
  return out;
}

function ewDrawHUD(world, ctx) {
  var i;
  EW_HUD_ZONES.craft = [];
  EW_HUD_ZONES.eat = null;
  EW_HUD_ZONES.book = null;
  ctx.textAlign = 'left';

  /* Top-left: HP + hunger */
  ewHudPanel(ctx, 12, 12, 300, 66);
  ewHudBar(ctx, 24, 22, 276, 18, world.health / EW_HEALTH_MAX,
    '#c23b4e', '♥ HP', Math.max(0, Math.ceil(world.health)) + ' HP');
  ewHudBar(ctx, 24, 48, 276, 18, world.hunger / EW_HUNGER_MAX,
    '#e8a33d', '● Hunger', Math.max(0, Math.ceil(world.hunger)) + ' hunger');

  /* Missions panel, below the bars */
  ewHudPanel(ctx, 12, 86, 300, 96);
  ctx.fillStyle = EW_HUD_AMBER;
  ctx.font = 'bold 15px ' + EW_HUD_FONT;
  ctx.fillText('MISSIONS', 24, 106);
  ctx.font = '16px ' + EW_HUD_FONT;
  for (i = 0; i < world.missions.length && i < 3; i++) {
    var m = world.missions[i];
    ctx.fillStyle = m.done ? EW_HUD_AMBER : EW_HUD_DIM;
    ctx.fillText((m.done ? '✓ ' : '○ ') + m.title, 24, 130 + i * 22);
  }

  /* Top-centre: clock */
  var clockW = 360, clockX = (EW_VIEW_W - clockW) / 2;
  ewHudPanel(ctx, clockX, 12, clockW, 58);
  ctx.textAlign = 'center';
  ctx.fillStyle = EW_HUD_BRIGHT;
  ctx.font = 'bold 20px ' + EW_HUD_FONT;
  var icon = ewIsNight(world) ? '☾' : '☀';
  ctx.fillText(ewClockText(world) + ' · ' + icon + ' ' + (world.weather || 'clear'),
    EW_VIEW_W / 2, 36);
  ctx.fillStyle = EW_HUD_DIM;
  ctx.font = '15px ' + EW_HUD_FONT;
  ctx.fillText(ewIsNight(world) ? 'Night — stay in the firelight'
    : ('Day ' + world.day + ' of the Hollow'), EW_VIEW_W / 2, 58);
  ctx.textAlign = 'left';

  /* Top-right: score */
  ewHudPanel(ctx, 968, 12, 300, 92);
  ctx.fillStyle = EW_HUD_BRIGHT;
  ctx.font = 'bold 20px ' + EW_HUD_FONT;
  ctx.fillText('Score ' + ewScore(world), 980, 36);
  ctx.fillStyle = EW_HUD_CREAM;
  ctx.font = '15px ' + EW_HUD_FONT;
  ctx.fillText('Days survived: ' + Math.max(0, world.day - 1) + ' · Goal: Day ' + EW_GOAL_DAY, 980, 58);
  ctx.fillText('Wolves faced: ' + world.wolvesRepelled, 980, 78);
  ctx.fillText('Missions: ' + ewMissionsDone(world) + '/3', 1130, 78);
  ewHudPanel(ctx, 968, 110, 300, 26);
  ctx.fillStyle = EW_HUD_DIM;
  ctx.font = '14px ' + EW_HUD_FONT;
  ctx.fillText((world.muted ? '♪ sound off (M)' : '♪ sound on (M)') + ' · P pause', 980, 128);

  /* Right: craft panel (x 968..1268, aligned under the score panel;
     300px wide so the longest row, "7 · Healing Salve — 2 herb · 1 berry",
     fits inside at 14px instead of running off the canvas edge). */
  var recipes = ewHudRecipes(world);
  var craftX = 968, craftY = 146, craftW = 300, rowH = 30;
  var craftH = 34 + recipes.length * rowH + 30;
  ewHudPanel(ctx, craftX, craftY, craftW, craftH);
  ctx.fillStyle = EW_HUD_AMBER;
  ctx.font = 'bold 15px ' + EW_HUD_FONT;
  ctx.fillText('CRAFT — click or press 1–7', craftX + 12, craftY + 22);
  for (i = 0; i < recipes.length; i++) {
    var ry = craftY + 34 + i * rowH;
    var rec = recipes[i];
    if (rec.affordable) {
      ctx.fillStyle = 'rgba(232,163,61,0.22)';
      ctx.beginPath();
      ctx.roundRect(craftX + 6, ry - 15, craftW - 12, 26, 6);
      ctx.fill();
    }
    ctx.fillStyle = rec.affordable ? EW_HUD_BRIGHT : EW_HUD_DIM;
    ctx.font = (rec.affordable ? 'bold ' : '') + '14px ' + EW_HUD_FONT;
    ctx.fillText(rec.id + ' · ' + ewHudRecipeName(rec.id, rec.recipe) + ' — ' +
      ewHudRecipeCost(rec.id, rec.recipe), craftX + 12, ry + 3);
    EW_HUD_ZONES.craft.push({ x: craftX + 6, y: ry - 15, w: craftW - 12, h: 26, id: rec.id });
  }
  var bookY = craftY + craftH - 24;
  ctx.fillStyle = EW_HUD_AMBER;
  ctx.font = '15px ' + EW_HUD_FONT;
  ctx.fillText('📖 Crafting book [C]', craftX + 12, bookY + 4);
  EW_HUD_ZONES.book = { x: craftX, y: bookY - 14, w: craftW, h: 24 };

  /* Bottom-centre: inventory, 9 slots + EAT */
  var slots = [
    ['Wood', 'wood', '#8a6a3d'], ['Stone', 'stone', '#8d8d94'],
    ['Fiber', 'fiber', '#7ec850'], ['Berry', 'berry', '#c23b4e'],
    ['Shroom', 'mushroom', '#c65a3a'], ['Herb', 'herb', '#e8f5a8'],
    ['Meal', 'meal', '#ffd76a'], ['Salve', 'salve', '#6fd8ff'],
    ['Torch', 'torch', '#ff9a3c']
  ];
  var slotW = 62, slotH = 62, gap = 6;
  var invW = slots.length * slotW + (slots.length - 1) * gap;
  var eatW = 74;
  var totalW = invW + gap + eatW;
  var invX = (EW_VIEW_W - totalW) / 2, invY = EW_VIEW_H - 12 - slotH;
  for (i = 0; i < slots.length; i++) {
    var sx = invX + i * (slotW + gap);
    ewHudPanel(ctx, sx, invY, slotW, slotH);
    ctx.fillStyle = slots[i][2];
    ewEllipse(ctx, sx + slotW / 2, invY + 20, 8, 8);
    ctx.fillStyle = EW_HUD_BRIGHT;
    ctx.font = 'bold 17px ' + EW_HUD_FONT;
    ctx.textAlign = 'center';
    ctx.fillText('' + (world.inv[slots[i][1]] || 0), sx + slotW / 2, invY + 46);
    ctx.fillStyle = EW_HUD_DIM;
    ctx.font = '12px ' + EW_HUD_FONT;
    ctx.fillText(slots[i][0], sx + slotW / 2, invY + 57);
  }
  var eatX = invX + invW + gap;
  ctx.fillStyle = 'rgba(232,163,61,0.30)';
  ctx.beginPath();
  ctx.roundRect(eatX, invY, eatW, slotH, 10);
  ctx.fill();
  ctx.strokeStyle = EW_HUD_AMBER;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = EW_HUD_BRIGHT;
  ctx.font = 'bold 16px ' + EW_HUD_FONT;
  ctx.textAlign = 'center';
  ctx.fillText('EAT', eatX + eatW / 2, invY + 28);
  ctx.fillText('[Q]', eatX + eatW / 2, invY + 48);
  EW_HUD_ZONES.eat = { x: eatX, y: invY, w: eatW, h: slotH };
  ctx.textAlign = 'left';

  /* Bottom-left: controls hint */
  ctx.fillStyle = EW_HUD_DIM;
  ctx.font = '13px ' + EW_HUD_FONT;
  ctx.fillText('WASD / arrows — move', 12, EW_VIEW_H - 66);
  ctx.fillText('Click — walk / gather · E — gather', 12, EW_VIEW_H - 48);
  ctx.fillText('Q — eat · 1–7 — craft · C — book', 12, EW_VIEW_H - 30);
  ctx.fillText('P — pause · M — sound · R — restart', 12, EW_VIEW_H - 12);

  /* Centre hint line under the clock */
  if (world.hint && world.hintTimer > 0) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#1a120a';
    ctx.font = '16px ' + EW_HUD_FONT;
    var hw = ctx.measureText(world.hint).width + 28;
    ewHudPanel(ctx, (EW_VIEW_W - hw) / 2, 78, hw, 28);
    ctx.fillStyle = EW_HUD_CREAM;
    ctx.fillText(world.hint, EW_VIEW_W / 2, 97);
    ctx.textAlign = 'left';
  }

  if (world.bookOpen) ewDrawBook(world, ctx);
  if (world.paused && world.started && !world.over) ewDrawPause(world, ctx);
}

function ewDrawBook(world, ctx) {
  var w = 780, h = 540, x = (EW_VIEW_W - w) / 2, y = (EW_VIEW_H - h) / 2;
  ctx.fillStyle = 'rgba(11,16,38,0.55)';
  ctx.fillRect(0, 0, EW_VIEW_W, EW_VIEW_H);
  ewHudPanel(ctx, x, y, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = EW_HUD_AMBER;
  ctx.font = 'bold 28px ' + EW_HUD_FONT;
  ctx.fillText("📖 The Forager's Crafting Book", EW_VIEW_W / 2, y + 44);
  ctx.fillStyle = EW_HUD_DIM;
  ctx.font = '16px ' + EW_HUD_FONT;
  ctx.fillText('Gather in the day. Build before dark. Cook what you pick.', EW_VIEW_W / 2, y + 72);
  var recipes = ewHudRecipes(world);
  var i, ry;
  ctx.textAlign = 'left';
  for (i = 0; i < recipes.length; i++) {
    var rec = recipes[i];
    ry = y + 108 + i * 54;
    ctx.fillStyle = rec.affordable ? EW_HUD_AMBER : EW_HUD_BRIGHT;
    ctx.font = 'bold 18px ' + EW_HUD_FONT;
    ctx.fillText(rec.id + ' · ' + ewHudRecipeName(rec.id, rec.recipe) + '  —  ' +
      ewHudRecipeCost(rec.id, rec.recipe), x + 30, ry);
    ctx.fillStyle = EW_HUD_DIM;
    ctx.font = '15px ' + EW_HUD_FONT;
    ctx.fillText(ewHudRecipeBlurb(rec.id, rec.recipe), x + 30, ry + 22);
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = EW_HUD_CREAM;
  ctx.font = '16px ' + EW_HUD_FONT;
  ctx.fillText('Press C or click anywhere to close the book.', EW_VIEW_W / 2, y + h - 22);
  ctx.textAlign = 'left';
}

function ewDrawPause(world, ctx) {
  var w = 420, h = 150, x = (EW_VIEW_W - w) / 2, y = (EW_VIEW_H - h) / 2;
  ctx.fillStyle = 'rgba(11,16,38,0.5)';
  ctx.fillRect(0, 0, EW_VIEW_W, EW_VIEW_H);
  ewHudPanel(ctx, x, y, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = EW_HUD_BRIGHT;
  ctx.font = 'bold 30px ' + EW_HUD_FONT;
  ctx.fillText('Paused', EW_VIEW_W / 2, y + 58);
  ctx.fillStyle = EW_HUD_DIM;
  ctx.font = '17px ' + EW_HUD_FONT;
  ctx.fillText('Press P to carry on', EW_VIEW_W / 2, y + 96);
  ctx.textAlign = 'left';
}
