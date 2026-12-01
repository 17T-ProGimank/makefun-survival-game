'use strict';
/* Cinderhollow — weather.js (builder B)
   Weather state machine. builder A's chStepWorld applies its own warmth
   tweaks for rain/blizzard directly; the drain helpers below are the
   canonical per-second modifiers for anything else that needs them
   (HUD readouts, future tuning). Rain also refills ponds visually — no
   gameplay effect, the ponds never run dry. */

var CH_WEATHER = {
  clear:    { name: 'Clear',    warmth: 0,   thirst: 0 },
  rain:     { name: 'Rain',     warmth: 0.8, thirst: -0.5 },
  ash:      { name: 'Ashfall',  warmth: 1.0, thirst: 0 },
  blizzard: { name: 'Blizzard', warmth: 2.5, thirst: 0 },
  fog:      { name: 'Fog',      warmth: 0.2, thirst: 0 }
};

function chStepWeather(world, dt) {
  if (world.paused || world.over || world.victory) { return; }
  if (typeof world.weatherTimer !== 'number') { world.weatherTimer = 30; }
  world.weatherTimer -= dt;
  if (world.weatherTimer > 0) { return; }
  var day = world.day || 1;
  var bag = [['clear', 55], ['rain', 20], ['fog', 5]];
  if (day >= 3) { bag.push(['ash', 12]); }
  if (day >= 5) { bag.push(['blizzard', 8]); }
  var total = 0;
  for (var i = 0; i < bag.length; i++) { total += bag[i][1]; }
  var roll = chRand(world.rng, 0, total);
  var pick = 'clear';
  for (var j = 0; j < bag.length; j++) {
    roll -= bag[j][1];
    if (roll <= 0) { pick = bag[j][0]; break; }
  }
  world.weather = pick;
  world.weatherTimer = chRand(world.rng, 20, 45);
}

function chWeatherName(world) {
  var w = CH_WEATHER[world.weather];
  return w ? w.name : 'Clear';
}

/* Per-second extra warmth drain caused by the weather (0 in clear). */
function chWeatherWarmthDrain(world) {
  var w = CH_WEATHER[world.weather];
  return w ? w.warmth : 0;
}

/* Per-second thirst-drain modifier: rain eases thirst (-0.5/s). */
function chWeatherThirstDrain(world) {
  var w = CH_WEATHER[world.weather];
  return w ? w.thirst : 0;
}
