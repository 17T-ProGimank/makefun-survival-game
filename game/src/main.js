'use strict';
/* Cinderhollow — main.js (builder A)
   Input handling + game loop. Calls chPlayerStep then chStepWorld,
   then chRender, every animation frame (dt clamped to 0.05).
   ?shot=day|night|craft|end stages a screenshot scene via builder B's
   chStageShot, once, before the loop starts. */

var chWorld = null;
var chInput = { up: false, down: false, left: false, right: false };
var chLastTime = 0;
var chShotDone = false;

function chNewWorld() {
  var params = new URLSearchParams(window.location.search);
  var shot = params.get('shot');
  var seed = shot ? CH_SHOT_SEED : ((Math.random() * 1000000000) | 0);
  var world = chCreateWorld(seed);
  if (typeof chInitMissions === 'function') { chInitMissions(world); }
  return world;
}

function chStartGame() {
  if (!chWorld || chWorld.started) { return; }
  chInitAudio();
  chWorld.started = true;
  chSetHint(chWorld, 'Gather wood, stone and berries before nightfall. Press C to craft.', 6);
}

function chRestart() {
  chWorld = chNewWorld();
  chInput = { up: false, down: false, left: false, right: false };
  chStartGame();
}

function chNearestNodeNear(world, x, y, maxD) {
  var best = null;
  var bestD = maxD;
  for (var i = 0; i < world.resources.length; i++) {
    var r = world.resources[i];
    if (!r.alive) { continue; }
    var d = chDist(x, y, r.x, r.y);
    if (d <= bestD) { best = r; bestD = d; }
  }
  return best;
}

function chTryGather() {
  if (!chWorld || !chWorld.started || chWorld.paused || chWorld.over || chWorld.victory) { return; }
  var p = chWorld.player;
  var node = chNearestNodeNear(chWorld, p.x, p.y, CH_GATHER_RANGE);
  if (!node) {
    chSetHint(chWorld, 'Nothing to gather nearby.', 2);
    return;
  }
  p.swingTarget = node;
  chResolveSwing(chWorld);
}

function chOnKeyDown(e) {
  if (!chWorld) { return; }
  var k = e.key;
  if (k === 'ArrowUp' || k === 'ArrowDown' || k === 'ArrowLeft' || k === 'ArrowRight') {
    e.preventDefault();
  }
  chInitAudio();

  if (k === 'Enter') {
    if (!chWorld.started) { chStartGame(); }
    return;
  }
  if (k === 'r' || k === 'R') {
    if (chWorld.over || chWorld.victory) { chRestart(); }
    return;
  }
  if (!chWorld.started) {
    if (k === ' ' || k === 'Spacebar') { chStartGame(); }
    return;
  }
  if (k === 'm' || k === 'M') {
    chWorld.muted = !chWorld.muted;
    chAudioMuted = chWorld.muted;
    chSetHint(chWorld, chWorld.muted ? 'Sound muted.' : 'Sound on.', 2);
    return;
  }
  if (k === 'p' || k === 'P' || k === 'Escape') {
    if (!chWorld.over && !chWorld.victory) {
      chWorld.paused = !chWorld.paused;
      chWorld.bookOpen = false;
    }
    return;
  }
  if (chWorld.paused) { return; }
  if (k === 'c' || k === 'C') {
    chWorld.bookOpen = !chWorld.bookOpen;
    return;
  }
  if (chWorld.bookOpen && k >= '0' && k <= '9') {
    chCraftKey(parseInt(k, 10));
    return;
  }
  if (k >= '0' && k <= '9') {
    chCraftKey(parseInt(k, 10));
    return;
  }

  switch (k) {
    case 'w': case 'W': case 'ArrowUp': chInput.up = true; break;
    case 's': case 'S': case 'ArrowDown': chInput.down = true; break;
    case 'a': case 'A': case 'ArrowLeft': chInput.left = true; break;
    case 'd': case 'D': case 'ArrowRight': chInput.right = true; break;
    case 'e': case 'E': chTryGather(); break;
    case 'q': case 'Q': chEatBest(chWorld); break;
    case 'f': case 'F': chDrink(chWorld); break;
    default: break;
  }
}

function chCraftKey(digit) {
  /* Keys 1-9,0 map to recipe indexes 0-9 (0 = 10th recipe). */
  var idx = digit === 0 ? 9 : digit - 1;
  if (typeof chCraft === 'function') {
    chCraft(chWorld, idx);
  } else {
    console.error('main: chCraft is missing (crafting.js not loaded)');
  }
}

function chOnKeyUp(e) {
  var k = e.key;
  switch (k) {
    case 'w': case 'W': case 'ArrowUp': chInput.up = false; break;
    case 's': case 'S': case 'ArrowDown': chInput.down = false; break;
    case 'a': case 'A': case 'ArrowLeft': chInput.left = false; break;
    case 'd': case 'D': case 'ArrowRight': chInput.right = false; break;
    default: break;
  }
}

function chOnCanvasClick(e) {
  if (!chWorld) { return; }
  chInitAudio();
  if (!chWorld.started) {
    chStartGame();
    return;
  }
  if (chWorld.bookOpen) {
    chWorld.bookOpen = false;
    return;
  }
  if (chWorld.paused || chWorld.over || chWorld.victory) { return; }
  var canvas = document.getElementById('game');
  if (!canvas) { return; }
  var rect = canvas.getBoundingClientRect();
  var sx = (e.clientX - rect.left) * (CH_CANVAS_W / rect.width);
  var sy = (e.clientY - rect.top) * (CH_CANVAS_H / rect.height);
  var wx = sx + (chWorld.camX || 0);
  var wy = sy + (chWorld.camY || 0);
  var p = chWorld.player;
  var node = chNearestNodeNear(chWorld, wx, wy, 48);
  if (node && chDist(p.x, p.y, node.x, node.y) <= CH_GATHER_RANGE) {
    p.swingTarget = node;
    chResolveSwing(chWorld);
    return;
  }
  p.tx = chClamp(wx, 24, CH_WORLD_W - 24);
  p.ty = chClamp(wy, 24, CH_WORLD_H - 24);
  p.movingToClick = true;
}

function chLoop(t) {
  if (!chLastTime) { chLastTime = t; }
  var dt = Math.min((t - chLastTime) / 1000, 0.05);
  chLastTime = t;
  if (chWorld && chWorld.started && !chWorld.paused && !chWorld.over && !chWorld.victory) {
    chPlayerStep(chWorld, dt, chInput);
    chStepWorld(chWorld, dt);
  }
  if (chWorld) { chRender(chWorld); }
  window.requestAnimationFrame(chLoop);
}

function chMain() {
  chWorld = chNewWorld();
  var params = new URLSearchParams(window.location.search);
  var shot = params.get('shot');
  if (shot && !chShotDone) {
    chShotDone = true;
    if (typeof chStageShot === 'function') {
      chStageShot(shot, chWorld);
    } else {
      console.error('main: chStageShot is missing (shots.js not loaded) for shot=' + shot);
    }
  }
  document.addEventListener('keydown', chOnKeyDown);
  document.addEventListener('keyup', chOnKeyUp);
  var canvas = document.getElementById('game');
  if (canvas) { canvas.addEventListener('click', chOnCanvasClick); }
  window.requestAnimationFrame(chLoop);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', chMain);
} else {
  chMain();
}
