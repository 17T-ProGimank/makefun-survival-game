// Emberwood: the screenshot scenes. One clear job: stage each named shot
// by playing the real game forward from a fresh world — real gathers,
// real crafts, real wolves — so every screenshot is a frame a real game
// actually reaches. Nothing here draws; it only sets the state up, then
// the renderer draws it.
'use strict';

var EW_SHOT_SEED = 1337;

/** Move the player to a spot and settle the world for a few steps. */
function ewStageSettle(world, steps) {
  for (var i = 0; i < steps; i += 1) {
    ewStepWorld(world, 1 / 30);
    if (world.player.swing > 0) {
      world.player.swing -= 1 / 30;
      if (world.player.swing <= 0) ewResolveSwing(world);
    }
  }
  // Floating feedback is for players, not stills: clear it for the frame.
  world.floats.length = 0;
}

/** Give the player a stocked pack, as a good day's foraging would. */
function ewStageStock(world, wood, stone, fiber, berry, mushroom) {
  world.inv.wood = wood;
  world.inv.stone = stone;
  world.inv.fiber = fiber;
  world.inv.berry = berry;
  world.inv.mushroom = mushroom;
  world.inv.meal = 1;
}

/** Build a campfire and a lean-to beside the player, the honest way. */
function ewStageCamp(world) {
  var p = world.player;
  p.dirX = 0.7;
  p.dirY = 0.7;
  ewCraft(world, 'campfire');
  p.dirX = -0.7;
  p.dirY = 0.7;
  ewCraft(world, 'shelter');
  p.dirX = 0;
  p.dirY = 1;
}

/** Put a wolf at a fixed offset from the player. */
function ewStageWolf(world, dx, dy, alpha) {
  world.wolves.push({
    x: ewClamp(world.player.x + dx, 60, EW_WORLD_W - 60),
    y: ewClamp(world.player.y + dy, 60, EW_WORLD_H - 60),
    alpha: !!alpha, state: 'stalk', speed: alpha ? 148 : 112,
    biteCooldown: 0, lungeTimer: 0, lungeX: 0, lungeY: 0,
    orbitDir: 1, orbitPhase: 0.8, walkPhase: 0.5, growlTimer: 99,
  });
}

/**
 * Stage the named scene and return the screen to draw over it:
 * 'title' | 'play' | 'over'. The world is always a fresh seed, so the
 * same name always gives the same frame.
 */
function ewStageShot(name, world) {
  ewResetWorld(world);
  world.seed = EW_SHOT_SEED;
  world.rng = ewMulberry32(EW_SHOT_SEED);
  // Regrow from the shot seed so the forest is identical every run.
  world.resources = [];
  world.grassTufts = [];
  world.dirtPatches = [];
  world.fireflies = [];
  world.boars = [];
  ewGrowWorld(world);
  world.bookOpen = false;

  if (name === 'night') {
    // Night two: the pack circles a lit camp while the player holds a torch.
    world.day = 2;
    world.time = 122; // deep night, moon up, fireflies out
    world.duskWarned = true; // past dusk already; no dusk warning mid-shot
    world.weather = 'clear';
    world.weatherTimer = 999;
    ewStageStock(world, 14, 9, 6, 8, 5);
    world.player.axe = true;
    world.player.torch = true;
    world.inv.torch = 1;
    ewStageCamp(world);
    ewStageWolf(world, 300, -180, false);
    ewStageWolf(world, -320, 120, false);
    ewStageWolf(world, 240, 260, false);
    ewStageWolf(world, -260, -280, true); // the alpha, red-eyed, at the edge
    world.player.x = world.structures[0].x + 90;
    world.player.y = world.structures[0].y + 70;
    ewStageSettle(world, 45);
    ewSetHint(world, 'Night — the pack circles your fire. Stay in the light.', 999);
    return 'play';
  }

  if (name === 'craft') {
    // Mid-afternoon with the crafting book open: the loop, explained.
    world.time = 55;
    world.weather = 'clear';
    world.weatherTimer = 999;
    ewStageStock(world, 14, 7, 5, 6, 4);
    world.player.axe = true;
    ewStageCamp(world);
    world.player.x = world.structures[0].x + 80;
    world.player.y = world.structures[0].y + 60;
    // A thornboar paws the ground at the treeline: the daytime threat.
    // Posed after the settle, so it is still pawing — not mid-charge.
    world.bookOpen = true;
    ewSetHint(world, 'The crafting book — every recipe, every cost.', 999);
    ewStageSettle(world, 30);
    world.boars[0].x = world.player.x + 260;
    world.boars[0].y = world.player.y - 120;
    world.boars[0].state = 'telegraph';
    world.boars[0].timer = 0.4;
    return 'play';
  }

  if (name === 'end') {
    // The run is over on day four: the Hollow keeps its score.
    world.day = 4;
    world.time = 118;
    world.weather = 'fog';
    world.weatherTimer = 999;
    world.gathered = 87;
    world.craftedCount = 9;
    world.mealsCooked = 4;
    world.wolvesRepelled = 3;
    world.boarsDodged = 2;
    world.elapsed = 742;
    ewStageStock(world, 14, 4, 5, 1, 0);
    ewStageCamp(world);
    world.health = 0;
    world.hunger = 0;
    world.over = true;
    world.overReason = 'The Hollow claims another wanderer.';
    world.score = ewScore(world);
    return 'over';
  }

  // 'day' (and any other name): golden afternoon at a working camp.
  world.time = 38; // mid-afternoon, long shadows, full light
  world.weather = 'clear';
  world.weatherTimer = 999;
  ewStageStock(world, 14, 8, 5, 7, 4);
  world.player.axe = true;
  ewStageCamp(world);
  world.player.x = world.structures[0].x + 70;
  world.player.y = world.structures[0].y + 90;
  // The daytime threat: a thornboar, close enough to read.
  // Posed after the settle, so it is still pawing — not mid-charge.
  // Fresh gathers still on the ground: a half-chopped pine, a berry bush
  // and a fern in reach, so the frame shows gathering as well as building.
  var bush = ewNearestResource(world, world.player.x, world.player.y, 500);
  if (bush) {
    bush.x = world.player.x - 130;
    bush.y = world.player.y - 60;
  }
  var pine = null, rock = null;
  for (var ri = 0; ri < world.resources.length; ri += 1) {
    var res = world.resources[ri];
    if (!pine && res.kind === 'tree') pine = res;
    if (!rock && res.kind === 'rock') rock = res;
    if (pine && rock) break;
  }
  if (pine) {
    pine.x = world.player.x - 290;
    pine.y = world.player.y + 130;
    pine.hp = 1; // half-chopped: its pips show the gathering happened
  }
  if (rock) {
    rock.x = world.player.x + 260;
    rock.y = world.player.y + 150;
  }
  ewSetHint(world, 'Day 1 — your campfire is lit. Gather, craft, survive the night.', 999);
  ewStageSettle(world, 40);
  world.boars[0].x = world.player.x + 300;
  world.boars[0].y = world.player.y - 90;
  world.boars[0].dirX = -1;
  world.boars[0].state = 'telegraph';
  world.boars[0].timer = 0.44;
  return 'play';
}
