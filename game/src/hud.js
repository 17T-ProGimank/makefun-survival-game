// Emberwood: the HUD and the screens. One clear job: everything drawn in
// screen space — health and hunger, the day clock, the inventory, the
// craft buttons, the hints, and the title, pause and game-over screens —
// in the same hand-drawn style as the world. It also owns the hit-testing
// for the buttons it draws.
'use strict';

var EW_HUD_BUTTONS = []; // rebuilt every HUD draw: {x, y, w, h, action}
var EW_FONT = 'Trebuchet MS, Verdana, sans-serif';

function ewPanel(ctx, x, y, w, h, alpha) {
  ctx.fillStyle = 'rgba(16, 26, 16,' + (alpha || 0.62) + ')';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 215, 106, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function ewBar(ctx, x, y, w, h, frac, fill, label, icon) {
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fill();
  ctx.fillStyle = fill;
  if (frac > 0.01) {
    ctx.beginPath();
    ctx.roundRect(x + 2, y + 2, (w - 4) * Math.max(0, Math.min(1, frac)), h - 4, (h - 4) / 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px ' + EW_FONT;
  ctx.textAlign = 'left';
  ctx.fillText(icon + ' ' + label, x + 8, y + h / 2 + 4);
}

/** Draw the playing HUD. Returns nothing; hit-test with ewHudHit(). */
function ewDrawHUD(ctx, world) {
  EW_HUD_BUTTONS = [];
  var p = world.player;

  // Top-left: health and hunger.
  ewPanel(ctx, 14, 12, 250, 64, 0.62);
  ewBar(ctx, 24, 20, 230, 18, world.health / EW_HEALTH_MAX, world.health < 30 ? '#e84a3c' : '#d94f43', Math.ceil(world.health) + ' HP', '♥');
  ewBar(ctx, 24, 46, 230, 18, world.hunger / EW_HUNGER_MAX, world.hunger < 25 ? '#e8a13c' : '#c98a2e', Math.ceil(world.hunger) + ' hunger', '●');
  if (world.hunger < 25) {
    ctx.fillStyle = '#ffb347';
    ctx.font = 'bold 12px ' + EW_FONT;
    ctx.textAlign = 'left';
    ctx.fillText('Hungry! Press Q to eat.', 24, 92);
  }

  // Top-centre: the day clock, the weather, and what to do next.
  var clockW = 300;
  ewPanel(ctx, EW_VIEW_W / 2 - clockW / 2, 12, clockW, 44, 0.62);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 17px ' + EW_FONT;
  ctx.textAlign = 'center';
  var weatherIcon = world.weather === 'rain' ? '☂ rain' : world.weather === 'fog' ? '≋ fog' : '☀ clear';
  ctx.fillText(ewClockText(world) + '  ·  ' + weatherIcon, EW_VIEW_W / 2, 30);
  ctx.fillStyle = '#cfe8c0';
  ctx.font = '13px ' + EW_FONT;
  var phase = ewIsNight(world) ? 'Night — stay in the firelight' : ewIsDusk(world) ? 'Dusk — night is coming' : 'Day ' + world.day + ' of the Hollow';
  ctx.fillText(phase, EW_VIEW_W / 2, 48);

  // Top-right: score and days survived.
  ewPanel(ctx, EW_VIEW_W - 214, 12, 200, 64, 0.62);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 16px ' + EW_FONT;
  ctx.textAlign = 'right';
  ctx.fillText('Score ' + world.score, EW_VIEW_W - 26, 34);
  ctx.fillStyle = '#cfe8c0';
  ctx.font = '13px ' + EW_FONT;
  ctx.fillText('Days survived: ' + (world.day - 1) + '  ·  Goal: Day ' + EW_GOAL_DAY, EW_VIEW_W - 26, 54);
  ctx.fillText('Wolves faced: ' + world.wolvesRepelled, EW_VIEW_W - 26, 70);
  EW_HUD_BUTTONS.push({ x: EW_VIEW_W - 214, y: 80, w: 200, h: 24, action: 'mute' });
  ctx.fillStyle = 'rgba(16, 26, 16, 0.55)';
  ctx.beginPath();
  ctx.roundRect(EW_VIEW_W - 214, 80, 200, 24, 8);
  ctx.fill();
  ctx.fillStyle = '#cfe8c0';
  ctx.font = '12px ' + EW_FONT;
  ctx.textAlign = 'center';
  ctx.fillText((ewMuted() ? '♪ muted (M)' : '♪ sound on (M)') + '  ·  P pause', EW_VIEW_W - 114, 96);

  // The hint line, under the clock.
  if (world.hintTimer > 0 && world.hint) {
    ctx.fillStyle = 'rgba(16, 26, 16, 0.55)';
    var hw = ctx.measureText(world.hint).width + 28;
    ctx.beginPath();
    ctx.roundRect(EW_VIEW_W / 2 - hw / 2, 64, hw, 26, 13);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.font = '13px ' + EW_FONT;
    ctx.textAlign = 'center';
    ctx.fillText(world.hint, EW_VIEW_W / 2, 82);
  }

  // Bottom-centre: the inventory, one slot per resource.
  var slots = [
    { key: 'wood', label: 'Wood', color: '#a8763e' },
    { key: 'stone', label: 'Stone', color: '#9a9aa2' },
    { key: 'fiber', label: 'Fiber', color: '#7fb069' },
    { key: 'berry', label: 'Berry', color: '#c23b4e' },
    { key: 'mushroom', label: 'Shroom', color: '#c65a3a' },
    { key: 'meal', label: 'Meal', color: '#e8a13c' },
  ];
  var slotW = 64, slotH = 56, gap = 6;
  var totalW = slots.length * slotW + (slots.length - 1) * gap;
  var startX = EW_VIEW_W / 2 - totalW / 2;
  var y0 = EW_VIEW_H - slotH - 14;
  for (var i = 0; i < slots.length; i += 1) {
    var sx = startX + i * (slotW + gap);
    var count = world.inv[slots[i].key] || 0;
    ctx.fillStyle = count > 0 ? 'rgba(24, 40, 24, 0.78)' : 'rgba(16, 26, 16, 0.5)';
    ctx.beginPath();
    ctx.roundRect(sx, y0, slotW, slotH, 8);
    ctx.fill();
    ctx.strokeStyle = count > 0 ? 'rgba(255, 215, 106, 0.55)' : 'rgba(255,255,255,0.15)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = slots[i].color;
    ctx.beginPath();
    ctx.arc(sx + slotW / 2, y0 + 17, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 15px ' + EW_FONT;
    ctx.textAlign = 'center';
    ctx.fillText(String(count), sx + slotW / 2, y0 + 38);
    ctx.fillStyle = '#cfe8c0';
    ctx.font = '10px ' + EW_FONT;
    ctx.fillText(slots[i].label, sx + slotW / 2, y0 + 50);
  }
  // Eat button, right of the inventory.
  var ex = startX + totalW + 10;
  ctx.fillStyle = 'rgba(24, 40, 24, 0.78)';
  ctx.beginPath();
  ctx.roundRect(ex, y0, 74, slotH, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 215, 106, 0.55)';
  ctx.stroke();
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 14px ' + EW_FONT;
  ctx.fillText('EAT [Q]', ex + 37, y0 + 24);
  ctx.fillStyle = '#cfe8c0';
  ctx.font = '11px ' + EW_FONT;
  ctx.fillText('best food', ex + 37, y0 + 40);
  EW_HUD_BUTTONS.push({ x: ex, y: y0, w: 74, h: slotH, action: 'eat' });

  // Bottom-right: the craft buttons, one per recipe, with their costs.
  var panelW = 246, panelH = 234;
  var cx = EW_VIEW_W - 10 - panelW, cy = EW_VIEW_H - 12 - panelH;
  ewPanel(ctx, cx, cy, panelW, panelH, 0.62);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 13px ' + EW_FONT;
  ctx.textAlign = 'left';
  ctx.fillText('CRAFT — click or press 1–5', cx + 10, cy + 16);
  for (var r = 0; r < EW_RECIPES.length; r += 1) {
    var recipe = EW_RECIPES[r];
    var by = cy + 26 + r * 34;
    var blocked = ewCanCraft(world, recipe.id);
    ctx.fillStyle = blocked ? 'rgba(0,0,0,0.35)' : 'rgba(255, 215, 106, 0.18)';
    ctx.beginPath();
    ctx.roundRect(cx + 10, by, 226, 28, 7);
    ctx.fill();
    ctx.strokeStyle = blocked ? 'rgba(255,255,255,0.12)' : 'rgba(255, 215, 106, 0.5)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = blocked ? '#9aa89a' : '#fff';
    ctx.font = 'bold 12px ' + EW_FONT;
    ctx.textAlign = 'left';
    ctx.fillText(recipe.key + ' · ' + recipe.name, cx + 18, by + 18);
    ctx.fillStyle = '#cfe8c0';
    ctx.font = '11px ' + EW_FONT;
    ctx.textAlign = 'right';
    var costText = [];
    for (var k in recipe.cost) costText.push(recipe.cost[k] + ' ' + k);
    ctx.fillText(costText.join(' · '), cx + 228, by + 18);
    EW_HUD_BUTTONS.push({ x: cx + 10, y: by, w: 226, h: 28, action: 'craft:' + recipe.id });
  }
  // Crafting book toggle, under the buttons, inside the panel.
  var bookY = cy + 26 + EW_RECIPES.length * 34 + 6;
  EW_HUD_BUTTONS.push({ x: cx + 10, y: bookY, w: 226, h: 22, action: 'book' });
  ctx.fillStyle = 'rgba(255, 215, 106, 0.14)';
  ctx.beginPath();
  ctx.roundRect(cx + 10, bookY, 226, 22, 7);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '12px ' + EW_FONT;
  ctx.textAlign = 'center';
  ctx.fillText('📖 Crafting book  [C]', cx + 123, bookY + 15);

  // Bottom-left: the controls, small and out of the way.
  ctx.fillStyle = 'rgba(16, 26, 16, 0.55)';
  ctx.beginPath();
  ctx.roundRect(14, EW_VIEW_H - 66, 208, 54, 8);
  ctx.fill();
  ctx.fillStyle = '#cfe8c0';
  ctx.font = '12px ' + EW_FONT;
  ctx.textAlign = 'left';
  ctx.fillText('WASD / arrows — move', 24, EW_VIEW_H - 48);
  ctx.fillText('Click — walk / gather · E — gather', 24, EW_VIEW_H - 32);
  ctx.fillText('Q — eat · 1–5 — craft · C — book', 24, EW_VIEW_H - 16);

  // Crafting book overlay, when open.
  if (world.bookOpen) ewDrawCraftBook(ctx, world);
}

/** Which HUD button, if any, sits under a screen point. */
function ewHudHit(x, y) {
  for (var i = EW_HUD_BUTTONS.length - 1; i >= 0; i -= 1) {
    var b = EW_HUD_BUTTONS[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b.action;
  }
  return null;
}

/** The crafting book: every recipe, its cost, and why it matters. */
function ewDrawCraftBook(ctx, world) {
  ctx.fillStyle = 'rgba(8, 14, 8, 0.72)';
  ctx.fillRect(0, 0, EW_VIEW_W, EW_VIEW_H);
  var w = 560, h = 420;
  var x0 = EW_VIEW_W / 2 - w / 2, y0 = EW_VIEW_H / 2 - h / 2;
  ewPanel(ctx, x0, y0, w, h, 0.94);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 24px ' + EW_FONT;
  ctx.textAlign = 'center';
  ctx.fillText('📖  The Forager’s Crafting Book', EW_VIEW_W / 2, y0 + 42);
  ctx.fillStyle = '#cfe8c0';
  ctx.font = '14px ' + EW_FONT;
  ctx.fillText('Gather in the day. Build before dark. Cook what you pick.', EW_VIEW_W / 2, y0 + 66);
  var y = y0 + 96;
  for (var i = 0; i < EW_RECIPES.length; i += 1) {
    var recipe = EW_RECIPES[i];
    var blocked = ewCanCraft(world, recipe.id);
    ctx.fillStyle = blocked ? 'rgba(255,255,255,0.06)' : 'rgba(255, 215, 106, 0.10)';
    ctx.beginPath();
    ctx.roundRect(x0 + 24, y, w - 48, 52, 8);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 15px ' + EW_FONT;
    ctx.textAlign = 'left';
    var costText = [];
    for (var k in recipe.cost) costText.push(recipe.cost[k] + ' ' + k);
    ctx.fillText(recipe.key + ' · ' + recipe.name + '   —   ' + costText.join(' + '), x0 + 38, y + 20);
    ctx.fillStyle = '#cfe8c0';
    ctx.font = '13px ' + EW_FONT;
    ctx.fillText(recipe.blurb, x0 + 38, y + 40);
    y += 60;
  }
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '13px ' + EW_FONT;
  ctx.textAlign = 'center';
  ctx.fillText('Press C or click anywhere to close the book.', EW_VIEW_W / 2, y0 + h - 18);
}

/** The title screen, drawn over a dimmed Hollow. */
function ewDrawTitle(ctx, world, best) {
  ctx.fillStyle = 'rgba(8, 14, 8, 0.55)';
  ctx.fillRect(0, 0, EW_VIEW_W, EW_VIEW_H);
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 64px ' + EW_FONT;
  ctx.textAlign = 'center';
  ctx.fillText('EMBERWOOD', EW_VIEW_W / 2, 190);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'italic 26px ' + EW_FONT;
  ctx.fillText('Survive the Hollow', EW_VIEW_W / 2, 232);
  ctx.fillStyle = '#e8f0d8';
  ctx.font = '16px ' + EW_FONT;
  ctx.fillText('You are Wren, a forager stranded in an autumn forest that does not want you here.', EW_VIEW_W / 2, 292);
  ctx.fillText('Gather wood, stone and food by day. Build a campfire before dark.', EW_VIEW_W / 2, 318);
  ctx.fillText('When night falls the gloomwolves hunt — and only firelight keeps them back.', EW_VIEW_W / 2, 344);
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 18px ' + EW_FONT;
  ctx.fillText('Reach Day ' + EW_GOAL_DAY + ' to master the Hollow.', EW_VIEW_W / 2, 382);
  ewPanel(ctx, EW_VIEW_W / 2 - 230, 410, 460, 108, 0.7);
  ctx.fillStyle = '#cfe8c0';
  ctx.font = '15px ' + EW_FONT;
  ctx.fillText('WASD / arrows — move      Click — walk & gather', EW_VIEW_W / 2, 438);
  ctx.fillText('E — gather      Q — eat      1–5 — craft      C — crafting book', EW_VIEW_W / 2, 464);
  ctx.fillText('P — pause      M — sound', EW_VIEW_W / 2, 490);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px ' + EW_FONT;
  var pulse = 0.65 + 0.35 * Math.sin(Date.now() / 350);
  ctx.globalAlpha = pulse;
  ctx.fillText('— Click or press ENTER to begin —', EW_VIEW_W / 2, 566);
  ctx.globalAlpha = 1;
  if (best > 0) {
    ctx.fillStyle = '#cfe8c0';
    ctx.font = '14px ' + EW_FONT;
    ctx.fillText('Best score so far: ' + best, EW_VIEW_W / 2, 600);
  }
}

/** The game-over screen, with the run's whole story. */
function ewDrawGameOver(ctx, world) {
  ctx.fillStyle = 'rgba(10, 8, 14, 0.72)';
  ctx.fillRect(0, 0, EW_VIEW_W, EW_VIEW_H);
  ctx.fillStyle = '#ff9a6a';
  ctx.font = 'bold 44px ' + EW_FONT;
  ctx.textAlign = 'center';
  ctx.fillText('THE HOLLOW CLAIMS YOU', EW_VIEW_W / 2, 170);
  ctx.fillStyle = '#e8f0d8';
  ctx.font = 'italic 18px ' + EW_FONT;
  ctx.fillText(world.overReason, EW_VIEW_W / 2, 208);
  ewPanel(ctx, EW_VIEW_W / 2 - 260, 240, 520, 230, 0.85);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 30px ' + EW_FONT;
  ctx.fillText('Score  ' + world.score, EW_VIEW_W / 2, 288);
  ctx.fillStyle = '#fff';
  ctx.font = '16px ' + EW_FONT;
  var lines = [
    'Days survived: ' + (world.day - 1) + '  (goal: Day ' + EW_GOAL_DAY + ')',
    'Resources gathered: ' + world.gathered,
    'Things crafted: ' + world.craftedCount + '  ·  Meals cooked: ' + world.mealsCooked,
    'Wolves faced down: ' + world.wolvesRepelled + '  ·  Boar charges dodged: ' + world.boarsDodged,
    'Time in the Hollow: ' + Math.floor(world.elapsed / 60) + 'm ' + Math.floor(world.elapsed % 60) + 's',
  ];
  for (var i = 0; i < lines.length; i += 1) {
    ctx.fillText(lines[i], EW_VIEW_W / 2, 326 + i * 26);
  }
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 20px ' + EW_FONT;
  var pulse = 0.65 + 0.35 * Math.sin(Date.now() / 350);
  ctx.globalAlpha = pulse;
  ctx.fillText('— Press R or click to wander again —', EW_VIEW_W / 2, 520);
  ctx.globalAlpha = 1;
}

/** The pause screen. */
function ewDrawPaused(ctx) {
  ctx.fillStyle = 'rgba(8, 14, 8, 0.6)';
  ctx.fillRect(0, 0, EW_VIEW_W, EW_VIEW_H);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 44px ' + EW_FONT;
  ctx.textAlign = 'center';
  ctx.fillText('PAUSED', EW_VIEW_W / 2, EW_VIEW_H / 2 - 10);
  ctx.fillStyle = '#cfe8c0';
  ctx.font = '16px ' + EW_FONT;
  ctx.fillText('Press P or Esc to keep surviving.', EW_VIEW_W / 2, EW_VIEW_H / 2 + 28);
}
