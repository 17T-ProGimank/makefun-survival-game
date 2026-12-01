'use strict';
/* Cinderhollow — missions.js (builder B)
   Five missions. chScore (builder A, world.js) adds +25 per completed
   mission, so this file only flips `done` and announces it. */

function chCreateMissions() {
  return [
    {
      id: 'm1', name: 'First Fire', desc: 'Craft a campfire.',
      done: false,
      check: function (w) {
        for (var i = 0; i < w.structures.length; i++) {
          if (w.structures[i].kind === 'campfire') { return true; }
        }
        return false;
      }
    },
    {
      id: 'm2', name: 'Roof Over Your Head', desc: 'Build the lean-to shelter.',
      done: false,
      check: function (w) {
        for (var i = 0; i < w.structures.length; i++) {
          if (w.structures[i].kind === 'shelter') { return true; }
        }
        return false;
      }
    },
    {
      id: 'm3', name: 'Fed and Watered', desc: 'Reach day 2 with hunger above 60 and thirst above 60.',
      done: false,
      /* Day 2+: meters start full on day 1, so this only counts once the
         player has survived a night and kept themselves fed and watered. */
      check: function (w) { return (w.day || 1) >= 2 && w.hunger > 60 && w.thirst > 60; }
    },
    {
      id: 'm4', name: 'Angler of the Hollow', desc: 'Catch 3 fish.',
      done: false,
      check: function (w) { return (w.stats && w.stats.fishCaught || 0) >= 3; }
    },
    {
      id: 'm5', name: 'Light the Beacon', desc: 'Light the rescue beacon.',
      done: false,
      check: function (w) {
        if (w.victory) { return true; }
        for (var i = 0; i < w.structures.length; i++) {
          if (w.structures[i].kind === 'beacon' && w.structures[i].lit) { return true; }
        }
        return false;
      }
    }
  ];
}

function chUpdateMissions(world) {
  if (!world.missions || world.missions.length === 0) {
    /* Normal play: builder A's chCreateWorld leaves missions empty, so
       create them lazily on the first stepped frame. */
    world.missions = chCreateMissions();
  }
  for (var i = 0; i < world.missions.length; i++) {
    var m = world.missions[i];
    if (!m.done && typeof m.check === 'function' && m.check(world)) {
      m.done = true;
      if (typeof chSetHint === 'function') {
        chSetHint(world, 'Mission complete: ' + m.name + ' (+25)', 4);
      }
      if (typeof chPlayCraft === 'function') { chPlayCraft(); }
      if (!world.log) { world.log = []; }
      world.log.unshift('Mission complete: ' + m.name);
      if (world.log.length > 6) { world.log.length = 6; }
    }
  }
}
