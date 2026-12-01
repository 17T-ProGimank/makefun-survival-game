'use strict';

// Missions: three named goals shown in the HUD. Each fresh completion
// floats its title, sets a hint, and is worth 25 score via ewScore
// (missionsDone * 25), so the score is recomputed every step.

function ewCreateMissions() {
  return [
    { id: 'fire', title: 'Kindle the First Fire',
      blurb: 'Build a campfire before dark.', done: false },
    { id: 'roof', title: 'Raise a Roof',
      blurb: 'Build a lean-to.', done: false },
    { id: 'night', title: 'Outlast the First Night',
      blurb: 'See the dawn of Day 2.', done: false }
  ];
}

function ewHasStructure(world, kind) {
  var i;
  for (i = 0; i < world.structures.length; i++) {
    if (world.structures[i].kind === kind) return true;
  }
  return false;
}

// Check every mission; on each fresh completion mark it done, float the
// title and return EW_EVENT_MISSION (0 when nothing new completed).
function ewCheckMissions(world) {
  var events = 0;
  var i;
  var m;
  for (i = 0; i < world.missions.length; i++) {
    m = world.missions[i];
    if (m.done) continue;
    var done = false;
    if (m.id === 'fire') done = ewHasStructure(world, 'campfire');
    else if (m.id === 'roof') done = ewHasStructure(world, 'shelter');
    else if (m.id === 'night') done = world.day >= 2;
    if (!done) continue;
    m.done = true;
    ewAddFloat(world, world.player.x, world.player.y - 52,
      'Mission done: ' + m.title, '#ffd76a');
    ewSetHint(world, m.title + ' — done.', 4);
    events |= EW_EVENT_MISSION;
  }
  return events;
}

function ewMissionsDone(world) {
  var n = 0;
  var i;
  for (i = 0; i < world.missions.length; i++) {
    if (world.missions[i].done) n++;
  }
  return n;
}
