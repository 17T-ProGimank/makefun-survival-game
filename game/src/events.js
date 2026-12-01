/* Ashenvale — events.js (Builder B)
 * A random world event every 35-60 s (world.eventT counts down),
 * never twice in a row. Ten events; day-gated ones (cold snap
 * day 4+, ashfall day 3+) are only picked once their day arrives.
 * Timed events set world.eventTimer; AV_stepEvents clears
 * world.eventName when the timer runs out (world.js decrements
 * eventTimer before calling this).
 */
'use strict';

var AV_EVENTS = [
  { id: 'surge',    name: 'Wolf-pack surge',  desc: 'Two more wolves close in!' },
  { id: 'fishrun',  name: 'Fish run',         desc: 'The ponds boil with fish for 30 s!' },
  { id: 'berry',    name: 'Berry bloom',      desc: 'New berry bushes sprout.' },
  { id: 'herb',     name: 'Herb bloom',       desc: 'New herbs sprout.' },
  { id: 'ashfall',  name: 'Ashfall',          desc: 'Ash falls for 25 s.', day: 3 },
  { id: 'coldsnap', name: 'Cold snap',        desc: 'A blizzard grips the hollow for 20 s.', day: 4 },
  { id: 'embershower', name: 'Ember shower',  desc: 'Fresh flint glitters in the ash.' },
  { id: 'mushroom', name: 'Mushroom bloom',   desc: 'New mushrooms sprout.' },
  { id: 'warmwind', name: 'Warm wind',        desc: 'A warm wind lifts the chill. (+10 warmth)' },
  { id: 'deer',     name: 'Deer herd',        desc: 'A deer herd passes — +2 meat.' }
];

function AV_regrow(world, kind, count, biomeIds) {
  for (var i = 0; i < count; i++) {
    var p = AV_pointInBiome(world.rng, AV_pick(world.rng, biomeIds), 50);
    AV_addResource(world, kind, p.x, p.y);
  }
}

function AV_fireEvent(world, ev) {
  world.lastEvent = ev.id;
  world.eventName = ev.name;
  switch (ev.id) {
    case 'surge':
      if (typeof AV_spawnWolf === 'function') {
        AV_spawnWolf(world, false);
        AV_spawnWolf(world, false);
      }
      world.eventTimer = 8;
      break;
    case 'fishrun':
      world.fishRunT = 30;
      world.eventTimer = 30;
      break;
    case 'berry':
      AV_growWorld(world); // 6 bushes + 5 herbs, per world.js
      world.eventTimer = 8;
      break;
    case 'herb':
      AV_regrow(world, 'herb', 5, ['mire', 'mire', 'pine']);
      world.eventTimer = 8;
      break;
    case 'ashfall':
      world.weather = 'ashfall';
      world.weatherT = 25;
      world.eventTimer = 25;
      break;
    case 'coldsnap':
      world.weather = 'blizzard';
      world.weatherT = 20;
      world.eventTimer = 20;
      break;
    case 'embershower':
      AV_regrow(world, 'flint', 4, ['ember', 'ember', 'frost']);
      world.eventTimer = 8;
      break;
    case 'mushroom':
      AV_regrow(world, 'mushroom', 6, ['hollow', 'hollow', 'pine']);
      world.eventTimer = 8;
      break;
    case 'warmwind':
      world.warmth = AV_clamp(world.warmth + 10, 0, 100);
      world.weather = 'clear';
      world.eventTimer = 8;
      break;
    case 'deer':
      world.inv.meat += 2;
      world.eventTimer = 8;
      break;
  }
  AV_toast(world, ev.name + ' — ' + ev.desc);
}

function AV_stepEvents(world, dt) {
  if (world.over || world.paused) return;
  // Clear a finished event's name (timer is decremented by world.js).
  if (world.eventTimer <= 0 && world.eventName) world.eventName = '';
  if (typeof world.eventT !== 'number') world.eventT = 45;
  world.eventT -= dt;
  if (world.eventT > 0) return;
  world.eventT = 35 + world.rng() * 25;
  // Eligible events: day-gated ones only after their day, and never
  // the same event twice in a row.
  var eligible = [];
  for (var i = 0; i < AV_EVENTS.length; i++) {
    var ev = AV_EVENTS[i];
    if (ev.day && world.day < ev.day) continue;
    if (ev.id === world.lastEvent) continue;
    eligible.push(ev);
  }
  if (eligible.length === 0) return;
  AV_fireEvent(world, AV_pick(world.rng, eligible));
}
