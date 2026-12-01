'use strict';
/* Cinderhollow — Seven Days to the Beacon (round 3, builder A core engine)
   config.js — shared constants. Plain classic script, no modules/imports. */

var CH_WORLD_W = 2800;
var CH_WORLD_H = 1900;
var CH_HEALTH_MAX = 100;
var CH_HUNGER_MAX = 100;
var CH_THIRST_MAX = 100;
var CH_WARMTH_MAX = 100;
var CH_DAY_MINUTES = 144;
var CH_DUSK_START = 100;
var CH_NIGHT_START = 110;
var CH_TOTAL_DAYS = 7;

/* Deterministic seed used for staged screenshots (?shot=...) so the
   same shot always renders the same world. Normal play uses a random seed. */
var CH_SHOT_SEED = 2026;

/* Tuning shared by the core engine. */
var CH_PLAYER_SPEED = 150;
var CH_GATHER_RANGE = 70;
var CH_DAY_REAL_SECONDS = 150;
var CH_CANVAS_W = 1280;
var CH_CANVAS_H = 720;
