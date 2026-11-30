// Emberwood: the entry point. One clear job: own the screens (title,
// play, pause, game over), the loop, and the input — keyboard, mouse and
// the ?shot= scenes — and hand everything else to the files that do it.
'use strict';

var EW_SCREEN = 'title'; // title | play | paused | over
var EW_BEST = 0;
var EW_WORLD = null;
var EW_CANVAS = null;
var EW_CTX = null;
var EW_KEYS = {};
var EW_LAST_TIME = 0;
var EW_SHOT_SCREEN = null;

function ewBoot() {
  EW_CANVAS = document.getElementById('game');
  EW_CTX = EW_CANVAS.getContext('2d');
  EW_WORLD = ewCreateWorld(20261130);
  EW_WORLD.bookOpen = false;

  var params = new URLSearchParams(window.location.search);
  var shot = params.get('shot');
  if (shot) {
    // A screenshot scene: stage it, draw one frame, and stay still.
    EW_SHOT_SCREEN = ewStageShot(shot, EW_WORLD);
    EW_SCREEN = EW_SHOT_SCREEN === 'over' ? 'over' : 'play';
    ewResize();
    ewDrawFrame();
    document.title = 'Emberwood — shot ' + shot;
    return;
  }

  window.addEventListener('keydown', ewOnKeyDown);
  window.addEventListener('keyup', ewOnKeyUp);
  EW_CANVAS.addEventListener('mousedown', ewOnMouseDown);
  window.addEventListener('resize', ewResize);
  ewResize();
  ewSetStatus('Emberwood loaded. Press Enter or click to begin.');
  requestAnimationFrame(ewLoop);
}

/** Keep the canvas at its 1280x720 logical size, scaled by CSS. */
function ewResize() {
  EW_CANVAS.width = EW_VIEW_W;
  EW_CANVAS.height = EW_VIEW_H;
}

function ewSetStatus(text) {
  var el = document.getElementById('status');
  if (el) el.textContent = text;
}

/** One animation frame: advance the rules, then draw. */
function ewLoop(now) {
  requestAnimationFrame(ewLoop);
  var dt = Math.min(0.05, (now - EW_LAST_TIME) / 1000 || 0.016);
  EW_LAST_TIME = now;
  if (EW_SCREEN === 'play' && !EW_WORLD.bookOpen) {
    var events = ewStepWorld(EW_WORLD, dt);
    ewUpdatePlayer(EW_WORLD, {
      up: !!EW_KEYS['arrowup'] || !!EW_KEYS['w'],
      down: !!EW_KEYS['arrowdown'] || !!EW_KEYS['s'],
      left: !!EW_KEYS['arrowleft'] || !!EW_KEYS['a'],
      right: !!EW_KEYS['arrowright'] || !!EW_KEYS['d'],
    }, dt);
    if (EW_WORLD.player.swing > 0) {
      EW_WORLD.player.swing -= dt;
      if (EW_WORLD.player.swing <= 0) {
        var gathered = ewResolveSwing(EW_WORLD);
        if (gathered) ewSfxChop();
      }
    }
    if (events & EW_EVENT_DAWN) ewSfxDawn();
    if (events & EW_EVENT_DUSK) ewSfxDusk();
    if (events & EW_EVENT_HURT) ewSfxHurt();
    if (events & EW_EVENT_OVER) {
      EW_SCREEN = 'over';
      EW_BEST = Math.max(EW_BEST, EW_WORLD.score);
      ewSetStatus('Game over. Score ' + EW_WORLD.score + ', ' + (EW_WORLD.day - 1) + ' days survived.');
    }
  }
  ewDrawFrame();
}

/** Draw the current screen, whatever it is. */
function ewDrawFrame() {
  var ctx = EW_CTX;
  var world = EW_WORLD;
  var camera = ewCamera(world);
  ewDrawWorld(ctx, world, camera);
  if (EW_SCREEN === 'title') {
    ewDrawTitle(ctx, world, EW_BEST);
  } else if (EW_SCREEN === 'paused') {
    ewDrawHUD(ctx, world);
    ewDrawPaused(ctx);
  } else if (EW_SCREEN === 'over') {
    ewDrawHUD(ctx, world);
    ewDrawGameOver(ctx, world);
  } else {
    ewDrawHUD(ctx, world);
  }
}

function ewStartGame() {
  ewEnsureAudio();
  EW_WORLD = ewCreateWorld((Math.random() * 1e9) | 0);
  EW_WORLD.bookOpen = false;
  EW_SCREEN = 'play';
  ewSetStatus('Survive the Hollow. Gather by day, build before dark.');
}

function ewRestart() {
  ewStartGame();
}

function ewOnKeyDown(event) {
  var key = event.key.toLowerCase();
  EW_KEYS[key] = true;
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].indexOf(key) >= 0) {
    event.preventDefault();
  }
  if (EW_SCREEN === 'title') {
    if (key === 'enter' || key === ' ') ewStartGame();
    return;
  }
  if (EW_SCREEN === 'over') {
    if (key === 'r' || key === 'enter' || key === ' ') ewRestart();
    return;
  }
  if (key === 'p' || key === 'escape') {
    if (EW_WORLD.bookOpen) {
      EW_WORLD.bookOpen = false;
    } else {
      EW_SCREEN = EW_SCREEN === 'paused' ? 'play' : 'paused';
    }
    return;
  }
  if (EW_SCREEN !== 'play') return;
  if (key === 'm') {
    ewToggleMute();
    return;
  }
  if (key === 'c') {
    EW_WORLD.bookOpen = !EW_WORLD.bookOpen;
    return;
  }
  if (EW_WORLD.bookOpen) return;
  if (key === 'e') {
    var node = ewStartGather(EW_WORLD);
    if (node) ewSfxChop();
    return;
  }
  if (key === 'q') {
    if (ewEatFood(EW_WORLD)) ewSfxEat();
    return;
  }
  if (key >= '1' && key <= '5') {
    var recipe = EW_RECIPES[Number(key) - 1];
    if (recipe && ewCraft(EW_WORLD, recipe.id)) ewSfxCraft();
    return;
  }
}

function ewOnKeyUp(event) {
  EW_KEYS[event.key.toLowerCase()] = false;
}

/** Mouse: HUD buttons first, then gather-or-walk in the world. */
function ewOnMouseDown(event) {
  ewEnsureAudio();
  var rect = EW_CANVAS.getBoundingClientRect();
  var x = (event.clientX - rect.left) * (EW_VIEW_W / rect.width);
  var y = (event.clientY - rect.top) * (EW_VIEW_H / rect.height);
  if (EW_SCREEN === 'title') {
    ewStartGame();
    return;
  }
  if (EW_SCREEN === 'over') {
    ewRestart();
    return;
  }
  if (EW_SCREEN === 'paused') {
    EW_SCREEN = 'play';
    return;
  }
  if (EW_WORLD.bookOpen) {
    EW_WORLD.bookOpen = false;
    return;
  }
  var action = ewHudHit(x, y);
  if (action) {
    if (action === 'eat') {
      if (ewEatFood(EW_WORLD)) ewSfxEat();
    } else if (action === 'mute') {
      ewToggleMute();
    } else if (action === 'book') {
      EW_WORLD.bookOpen = true;
    } else if (action.indexOf('craft:') === 0) {
      if (ewCraft(EW_WORLD, action.slice(6))) ewSfxCraft();
    }
    return;
  }
  // In the world: click a nearby node to gather it, else walk there.
  var camera = ewCamera(EW_WORLD);
  var wx = x + camera.x, wy = y + camera.y;
  var node = ewNearestResource(EW_WORLD, wx, wy, 60);
  if (node && ewDist(EW_WORLD.player.x, EW_WORLD.player.y, node.x, node.y) <= EW_GATHER_RANGE) {
    if (ewStartGather(EW_WORLD)) ewSfxChop();
  } else {
    ewWalkTo(EW_WORLD, wx, wy);
  }
}

document.addEventListener('DOMContentLoaded', ewBoot);
