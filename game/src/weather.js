/* Ashenvale — weather.js (Builder B)
 * Weather rolls every 20-45 s (world.weatherT counts down in
 * AV_stepWeather). Weights: clear 55, rain 20, fog 5, ashfall 12
 * (day 3+), blizzard 8 (day 5+), emberstorm 6 (day 4+).
 *
 * Warmth drain per second (the spec totals): clear 0, rain 0.8,
 * fog 0.2, ashfall 1.0, blizzard 2.5, emberstorm 0.5.
 * DOUBLE-COUNT CHECK: AV_stepWorld (world.js) already applies its
 * own warmth drain every step — night/dusk 1.2/s, blizzard +1.1/s,
 * rain +0.5/s, torch -0.5/s, cloak x0.55, shelter x0.5 — so this
 * file does NOT re-apply the full weather drain. It tops up only
 * the difference between the spec total and what world.js already
 * applied (rain +0.3, fog +0.2, ashfall +1.0, blizzard +1.4,
 * emberstorm +0.5), and only in the branch where world.js drains
 * (not near a lit fire, where warmth rises +6/s, and not on a
 * clear day, where it rises +0.8/s). The top-up is scaled by the
 * same cloak (x0.55), shelter (x0.5) and charm (x0.7) factors
 * world.js uses for its own drain.
 */
'use strict';

var AV_WEATHER_DRAIN = {
  clear: 0, rain: 0.8, fog: 0.2, ashfall: 1.0, blizzard: 2.5, emberstorm: 0.5
};

// What world.js already applies for this weather (per second).
var AV_WEATHER_BASE_DRAIN = {
  clear: 0, rain: 0.5, fog: 0, ashfall: 0, blizzard: 1.1, emberstorm: 0
};

var AV_WEATHER_LABEL = {
  clear: 'The sky clears.',
  rain: 'Rain begins to fall.',
  fog: 'Fog rolls in.',
  ashfall: 'Ash begins to fall.',
  blizzard: 'A blizzard howls in!',
  emberstorm: 'An emberstorm kindles — coal runs rich.'
};

function AV_weatherDrain(world) {
  return AV_WEATHER_DRAIN[world.weather] || 0;
}

function AV_rollWeather(world) {
  var day = world.day;
  var table = [
    ['clear', 55], ['rain', 20], ['fog', 5]
  ];
  if (day >= 3) table.push(['ashfall', 12]);
  if (day >= 5) table.push(['blizzard', 8]);
  if (day >= 4) table.push(['emberstorm', 6]);
  var total = 0;
  for (var i = 0; i < table.length; i++) total += table[i][1];
  var roll = world.rng() * total;
  var picked = 'clear';
  for (var j = 0; j < table.length; j++) {
    roll -= table[j][1];
    if (roll <= 0) { picked = table[j][0]; break; }
  }
  var wasBlizzard = world.weather === 'blizzard';
  world.weather = picked;
  world.weatherT = 20 + world.rng() * 25;
  if (picked !== 'clear' || wasBlizzard) {
    AV_toast(world, AV_WEATHER_LABEL[picked] || ('Weather: ' + picked));
  }
  // Surviving a blizzard to its end earns the Storm Rider honour.
  if (wasBlizzard && picked !== 'blizzard' && !world.over) {
    world.survivedBlizzard = true;
  }
}

function AV_stepWeather(world, dt) {
  if (world.over || world.paused) return;
  if (typeof world.weatherT !== 'number') world.weatherT = 25;
  world.weatherT -= dt;
  if (world.weatherT <= 0) AV_rollWeather(world);

  // Top-up warmth drain (see header for the double-count check).
  var extra = (AV_WEATHER_DRAIN[world.weather] || 0) -
    (AV_WEATHER_BASE_DRAIN[world.weather] || 0);
  if (extra <= 0) return;
  var nearFire = AV_nearLitFire(world, AV_CONFIG.FIRE_RANGE);
  var cold = AV_isNight(world) || AV_isDusk(world);
  var drains = !nearFire && (cold || world.weather !== 'clear');
  if (!drains) return;
  var factor = 1;
  if (world.inv.cloak > 0) factor *= 0.55;
  if (world.inv.charm > 0) factor *= 0.7;
  var nearShelter = AV_nearShelter(world, AV_CONFIG.SHELTER_RANGE);
  if (nearShelter && cold) factor *= 0.5;
  world.warmth = AV_clamp(world.warmth - extra * factor * dt, 0, 100);
}
