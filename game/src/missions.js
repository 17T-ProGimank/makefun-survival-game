/* Ashenvale — missions.js (Builder B)
 * 7 missions (+25 score each — AV_computeScore counts
 * world.missionsDone, so completing one is just marking it done and
 * incrementing missionsDone) and 12 honours (world.honours, shown
 * on the end screen data; AV_checkHonours runs from AV_checkMissions,
 * which AV_stepWorld calls every step).
 * NOTE: AV_CONFIG.MISSIONS (config.js, Builder A) lists only 5
 * missions, so AV_checkMissions appends the two missing ones
 * ('walls', 'stag') to world.missions the first time it runs.
 */
'use strict';

var AV_MISSIONS = [
  { id: 'fire',   name: 'First Fire — craft a campfire', desc: 'Craft a campfire' },
  { id: 'roof',   name: 'Roof Over Your Head — build the lean-to', desc: 'Build the lean-to' },
  { id: 'fed',    name: 'Fed and Watered — day 2 above 60', desc: 'Reach day 2 with hunger and thirst above 60' },
  { id: 'angler', name: 'Angler of the Hollow — catch 3 fish', desc: 'Catch 3 fish' },
  { id: 'walls',  name: 'Wall the Camp — place 4 walls', desc: 'Place 4 wooden walls' },
  { id: 'stag',   name: "Stag's Bane — repel the Hollow Stag", desc: 'Repel the Hollow Stag boss' },
  { id: 'beacon', name: 'Light the Beacon — light the rescue beacon', desc: 'Light the rescue beacon' }
];

var AV_HONOURS = [
  { id: 'firstblood',  name: 'First Blood',   desc: 'Repel a wolf' },
  { id: 'trapper',     name: 'Trapper',       desc: 'A trap catches something' },
  { id: 'greenthumb',  name: 'Green Thumb',   desc: 'Harvest a grown farm plot' },
  { id: 'anglerluck',  name: "Angler's Luck", desc: 'Catch a fish during a fish run' },
  { id: 'nightowl',    name: 'Night Owl',     desc: 'Survive night 3' },
  { id: 'bearscare',   name: 'Bear Scare',    desc: 'Scare a bear' },
  { id: 'fivebiomes',  name: 'Five Biomes',   desc: 'Visit all 5 biomes' },
  { id: 'mastercrafter', name: 'Master Crafter', desc: 'Craft 15 different recipes' },
  { id: 'fullbelly',   name: 'Full Belly',    desc: 'All meters above 80 at once' },
  { id: 'stormrider',  name: 'Storm Rider',   desc: 'Survive a blizzard' },
  { id: 'stagslayer',  name: 'Stag Slayer',   desc: 'Repel the Hollow Stag' },
  { id: 'beaconkeeper', name: 'Beacon Keeper', desc: 'Light the beacon — victory' }
];

function AV_ensureMissionExtras(world) {
  if (!world.craftedIds) world.craftedIds = [];
  if (!world.biomesVisited) world.biomesVisited = [];
  if (typeof world.wallsPlaced !== 'number') world.wallsPlaced = 0;
  if (typeof world.trapCatches !== 'number') world.trapCatches = 0;
  if (typeof world.farmHarvests !== 'number') world.farmHarvests = 0;
  if (typeof world.fishRunCatches !== 'number') world.fishRunCatches = 0;
  if (typeof world.stagRepelled !== 'boolean') world.stagRepelled = false;
  if (typeof world.survivedBlizzard !== 'boolean') world.survivedBlizzard = false;
  if (!world.honours) {
    world.honours = AV_HONOURS.map(function (h) {
      return { id: h.id, name: h.name, desc: h.desc, earned: false };
    });
  }
  // Append the two missions config.js does not list, and use this
  // file's display names for all seven (config.js lists only five,
  // with a longer 'fed' name that overflows the HUD mission panel).
  for (var i = 0; i < AV_MISSIONS.length; i++) {
    var found = false;
    for (var j = 0; j < world.missions.length; j++) {
      if (world.missions[j].id === AV_MISSIONS[i].id) {
        found = true;
        world.missions[j].name = AV_MISSIONS[i].name;
      }
    }
    if (!found) {
      world.missions.push({ id: AV_MISSIONS[i].id, name: AV_MISSIONS[i].name, done: false });
    }
  }
}

function AV_hasStructure(world, kind) {
  for (var i = 0; i < world.structures.length; i++) {
    if (world.structures[i].kind === kind) return true;
  }
  return false;
}

function AV_completeMission(world, id) {
  for (var i = 0; i < world.missions.length; i++) {
    if (world.missions[i].id === id && !world.missions[i].done) {
      world.missions[i].done = true;
      world.missionsDone++;
      var def = null;
      for (var j = 0; j < AV_MISSIONS.length; j++) {
        if (AV_MISSIONS[j].id === id) def = AV_MISSIONS[j];
      }
      AV_toast(world, 'Mission complete: ' + (def ? def.name : id) + ' (+25)');
      AV_float(world, world.player.x, world.player.y - 40, 'Mission +25', '#7be382');
      return true;
    }
  }
  return false;
}

function AV_checkMissions(world) {
  AV_ensureMissionExtras(world);
  if (AV_hasStructure(world, 'campfire')) AV_completeMission(world, 'fire');
  if (AV_hasStructure(world, 'leanto')) AV_completeMission(world, 'roof');
  if (world.day >= 2 && world.hunger > 60 && world.thirst > 60) {
    AV_completeMission(world, 'fed');
  }
  if (world.fishCaught >= 3) AV_completeMission(world, 'angler');
  if (world.wallsPlaced >= 4) AV_completeMission(world, 'walls');
  if (world.stagRepelled) AV_completeMission(world, 'stag');
  if (world.beaconLit) AV_completeMission(world, 'beacon');
  AV_checkHonours(world);
}

function AV_earnHonour(world, id) {
  AV_ensureMissionExtras(world);
  for (var i = 0; i < world.honours.length; i++) {
    if (world.honours[i].id === id && !world.honours[i].earned) {
      world.honours[i].earned = true;
      AV_toast(world, 'Honour earned: ' + world.honours[i].name + ' — ' + world.honours[i].desc);
      return true;
    }
  }
  return false;
}

function AV_checkHonours(world) {
  AV_ensureMissionExtras(world);
  // Track the biome the player is standing in.
  var biomeId = AV_biomeIdAt(world.player.x, world.player.y);
  if (world.biomesVisited.indexOf(biomeId) < 0) world.biomesVisited.push(biomeId);

  if (world.wolvesRepelled >= 1) AV_earnHonour(world, 'firstblood');
  if (world.trapCatches >= 1) AV_earnHonour(world, 'trapper');
  if (world.farmHarvests >= 1) AV_earnHonour(world, 'greenthumb');
  if (world.fishRunCatches >= 1) AV_earnHonour(world, 'anglerluck');
  if (world.day >= 4) AV_earnHonour(world, 'nightowl');
  if (world.bearsScared >= 1) AV_earnHonour(world, 'bearscare');
  if (world.biomesVisited.length >= 5) AV_earnHonour(world, 'fivebiomes');
  if (world.craftedIds.length >= 15) AV_earnHonour(world, 'mastercrafter');
  if (world.health > 80 && world.hunger > 80 && world.thirst > 80 && world.warmth > 80) {
    AV_earnHonour(world, 'fullbelly');
  }
  if (world.survivedBlizzard) AV_earnHonour(world, 'stormrider');
  if (world.stagRepelled) AV_earnHonour(world, 'stagslayer');
  if (world.victory) AV_earnHonour(world, 'beaconkeeper');
}
