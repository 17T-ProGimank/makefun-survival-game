/* Ashenvale — main.js
 * Boot, input (keyboard + mouse), and the requestAnimationFrame loop.
 * The ?shot=day|night|craft|end hook stages a deterministic screenshot
 * via AV_stageShot (shots.js, builder B) if present, renders one
 * frame, and stops the loop.
 */
'use strict';

var AV_world = null;
var AV_canvas = null;
var AV_ctx = null;
var AV_lastT = 0;
var AV_shotDone = false;

function AV_boot() {
  AV_canvas = document.getElementById('game');
  if (!AV_canvas) return;
  AV_ctx = AV_canvas.getContext('2d');
  AV_startGame();
  AV_bindInput();
  AV_lastT = performance.now();
  requestAnimationFrame(AV_loop);
}

function AV_startGame() {
  AV_world = AV_createWorld(AV_CONFIG.SHOT_SEED);
  AV_world.hint = 'Gather wood and stone before dusk. Press C to open the craft book.';
}

function AV_bindInput() {
  var K = AV_CONFIG.KEYS;

  window.addEventListener('keydown', function (ev) {
    if (!AV_world) return;
    var code = ev.code;
    AV_world.keys[code] = true;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].indexOf(code) >= 0) {
      ev.preventDefault();
    }
    if (ev.repeat) return;
    if (K.swing.indexOf(code) >= 0) AV_playerSwing(AV_world);
    if (K.eat.indexOf(code) >= 0) AV_eatBest(AV_world);
    if (K.drink.indexOf(code) >= 0) AV_drink(AV_world);
    if (K.craft.indexOf(code) >= 0) {
      AV_world.bookOpen = !AV_world.bookOpen;
      AV_world.buildMode = false;
    }
    if (K.build.indexOf(code) >= 0) {
      AV_world.buildMode = !AV_world.buildMode;
      AV_world.bookOpen = false;
    }
    if (K.pause.indexOf(code) >= 0) AV_world.paused = !AV_world.paused;
    if (K.mute.indexOf(code) >= 0) {
      AV_world.muted = !AV_world.muted;
      if (typeof AV_setMuted === 'function') AV_setMuted(AV_world.muted);
    }
    if (code === 'Escape') {
      AV_world.bookOpen = false;
      AV_world.buildMode = false;
    }
    // Build-mode selection 1-7 (handled by building.js if present).
    if (AV_world.buildMode && typeof AV_buildSelect === 'function') {
      AV_buildSelect(AV_world, code);
    }
    // Craft-book keys (handled by crafting.js if present).
    if (AV_world.bookOpen && typeof AV_craftKey === 'function') {
      AV_craftKey(AV_world, code);
    }
  });

  window.addEventListener('keyup', function (ev) {
    if (!AV_world) return;
    AV_world.keys[ev.code] = false;
  });

  AV_canvas.addEventListener('mousemove', function (ev) {
    if (!AV_world) return;
    var rect = AV_canvas.getBoundingClientRect();
    var mx = (ev.clientX - rect.left) * (AV_canvas.width / rect.width);
    var my = (ev.clientY - rect.top) * (AV_canvas.height / rect.height);
    AV_world.mouse.x = mx;
    AV_world.mouse.y = my;
    AV_updateMouseWorld(AV_world);
  });

  AV_canvas.addEventListener('mousedown', function (ev) {
    if (!AV_world || AV_world.over || AV_world.paused) return;
    var rect = AV_canvas.getBoundingClientRect();
    var mx = (ev.clientX - rect.left) * (AV_canvas.width / rect.width);
    var my = (ev.clientY - rect.top) * (AV_canvas.height / rect.height);
    AV_world.mouse.x = mx;
    AV_world.mouse.y = my;
    AV_updateMouseWorld(AV_world);
    if (AV_world.buildMode && typeof AV_buildPlace === 'function') {
      AV_buildPlace(AV_world, AV_world.mouse.wx, AV_world.mouse.wy);
      return;
    }
    // Click-to-move + swing at cursor.
    AV_world.moveTarget = { x: AV_world.mouse.wx, y: AV_world.mouse.wy };
    AV_playerSwing(AV_world);
  });
}

// Convert screen mouse coords to world coords using the camera.
function AV_updateMouseWorld(world) {
  var p = world.player;
  var camX = AV_clamp(p.x - 640, 0, world.width - 1280);
  var camY = AV_clamp(p.y - 360, 0, world.height - 720);
  world.mouse.wx = camX + world.mouse.x;
  world.mouse.wy = camY + world.mouse.y;
}

function AV_loop(t) {
  if (!AV_world) return;
  var dt = Math.min((t - AV_lastT) / 1000, 0.05);
  AV_lastT = t;

  // Screenshot hook: ?shot=day|night|craft|end
  var params = new URLSearchParams(window.location.search);
  var shot = params.get('shot');
  if (shot && !AV_shotDone) {
    AV_shotDone = true;
    if (typeof AV_stageShot === 'function') AV_stageShot(AV_world, shot);
    AV_render(AV_world);
    AV_drawHUD(AV_world, AV_ctx);
    return; // stop the loop — one staged frame only
  }

  if (!AV_world.paused && !AV_world.over) {
    AV_movePlayer(AV_world, dt, AV_world.keys);
    AV_stepWorld(AV_world, dt);
  }
  AV_render(AV_world);
  AV_drawHUD(AV_world, AV_ctx);
  requestAnimationFrame(AV_loop);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', AV_boot);
} else {
  AV_boot();
}
