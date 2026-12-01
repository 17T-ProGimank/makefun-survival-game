'use strict';
/* Emberwood — input + fixed-timestep loop. Classic script, loaded last.
   ?shot= stages a screenshot shot once at load (started, no title).
   Otherwise the title screen waits for Enter / click. */

var EW_DT = 1 / 30;
var EW_MAX_STEPS = 5;

var ewCanvas = document.getElementById('game');
var ewCtx = ewCanvas.getContext('2d');
var ewStatus = document.getElementById('status');
var ewAudioObj = ewAudio();

var ewShotName = null;
try {
  ewShotName = new URLSearchParams(location.search).get('shot');
} catch (e) { ewShotName = null; }

var ewSeed = (Date.now() % 100000) + 1;
var world = ewCreateWorld(ewSeed);
world.muted = false;

var ewKeys = {};
var ewLastStatus = '';
var ewShotResult = null;

if (ewShotName) {
  ewShotResult = ewStageShot(ewShotName, world);
  world.started = true;
  world.muted = false;
}

function ewNewSeed() {
  return (Date.now() % 100000) + 1 + Math.floor(Math.random() * 1000);
}

function ewRestart() {
  world = ewCreateWorld(ewNewSeed());
  world.muted = ewAudioObj.muted;
  if (ewShotName) {
    ewShotResult = ewStageShot(ewShotName, world);
    world.started = true;
  } else {
    world.started = false;
  }
  ewKeys = {};
  ewLastStatus = '';
}

function ewPlayEventSounds(events) {
  if (!events) return;
  if (events & EW_EVENT_GATHER) ewAudioObj.gather();
  if (events & EW_EVENT_CRAFT) ewAudioObj.craft();
  if (events & EW_EVENT_HURT) ewAudioObj.hurt();
  if (events & EW_EVENT_EAT) ewAudioObj.eat();
  if (events & EW_EVENT_DAWN) ewAudioObj.dawn();
  if (events & EW_EVENT_DUSK) ewAudioObj.dusk();
  if (events & EW_EVENT_MISSION) ewAudioObj.mission();
  if (events & EW_EVENT_VICTORY) ewAudioObj.victory();
  if (events & EW_EVENT_OVER) ewAudioObj.gameover();
}

function ewMoveInput() {
  var ix = 0, iy = 0;
  if (ewKeys['arrowleft'] || ewKeys['a']) ix -= 1;
  if (ewKeys['arrowright'] || ewKeys['d']) ix += 1;
  if (ewKeys['arrowup'] || ewKeys['w']) iy -= 1;
  if (ewKeys['arrowdown'] || ewKeys['s']) iy += 1;
  return { x: ix, y: iy };
}

function ewStepOnce(dt) {
  if (!world.started || world.paused || world.over || world.bookOpen) return;
  var mv = ewMoveInput();
  ewMovePlayer(world, dt, mv.x, mv.y);
  var events = 0;
  if (world.player.swing > 0) {
    world.player.swing -= dt;
    if (world.player.swing <= 0) {
      world.player.swing = 0;
      events |= ewResolveSwing(world);
    }
  }
  events |= ewStepWorld(world, dt);
  ewPlayEventSounds(events);
}

function ewUpdateStatus() {
  if (!ewStatus) return;
  var text = (world.hint || '') + ' · Score ' + ewScore(world) +
    ' · Day ' + world.day + ' · ' + ewClockText(world);
  if (text !== ewLastStatus) {
    ewLastStatus = text;
    ewStatus.textContent = text;
  }
}

function ewFrame() {
  ewCtx.clearRect(0, 0, EW_VIEW_W, EW_VIEW_H);
  if (!world.started) {
    ewRender(world, ewCtx);
    ewRenderTitle(world, ewCtx);
  } else if (world.over) {
    ewRender(world, ewCtx);
    if (world.victory) ewRenderVictory(world, ewCtx);
    else ewRenderGameOver(world, ewCtx);
  } else {
    ewRender(world, ewCtx);
    ewDrawHUD(world, ewCtx);
  }
  ewUpdateStatus();
}

var ewLastTime = 0;
var ewAccumulator = 0;
function ewLoop(t) {
  requestAnimationFrame(ewLoop);
  if (!ewLastTime) ewLastTime = t;
  var frameDt = (t - ewLastTime) / 1000;
  ewLastTime = t;
  if (frameDt > 0.25) frameDt = 0.25;
  ewAccumulator += frameDt;
  var steps = 0;
  while (ewAccumulator >= EW_DT && steps < EW_MAX_STEPS) {
    ewStepOnce(EW_DT);
    ewAccumulator -= EW_DT;
    steps++;
  }
  if (steps >= EW_MAX_STEPS) ewAccumulator = 0;
  ewFrame();
}

function ewStartGame() {
  if (world.started) return;
  ewAudioObj.ensure();
  world.started = true;
}

function ewToggleMute() {
  ewAudioObj.muted = !ewAudioObj.muted;
  world.muted = ewAudioObj.muted;
  if (!ewAudioObj.muted) ewAudioObj.ensure();
}

function ewCanvasPoint(e) {
  var rect = ewCanvas.getBoundingClientRect();
  var sx = ewCanvas.width / rect.width;
  var sy = ewCanvas.height / rect.height;
  return {
    x: (e.clientX - rect.left) * sx,
    y: (e.clientY - rect.top) * sy
  };
}

function ewInRect(px, py, r) {
  return r && px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

function ewHandleClick(e) {
  ewAudioObj.ensure();
  var pt = ewCanvasPoint(e);
  if (!world.started) { ewStartGame(); return; }
  if (world.over) { ewRestart(); return; }
  if (world.bookOpen) { world.bookOpen = false; return; }
  if (world.paused) return;
  var i, z;
  for (i = 0; i < EW_HUD_ZONES.craft.length; i++) {
    z = EW_HUD_ZONES.craft[i];
    if (ewInRect(pt.x, pt.y, z)) {
      var ev = 0;
      if (ewCraft(world, z.id)) ev |= EW_EVENT_CRAFT;
      ewPlayEventSounds(ev);
      return;
    }
  }
  if (ewInRect(pt.x, pt.y, EW_HUD_ZONES.eat)) {
    var ev2 = ewEatBest(world);
    ewPlayEventSounds(ev2);
    return;
  }
  if (ewInRect(pt.x, pt.y, EW_HUD_ZONES.book)) {
    world.bookOpen = true;
    return;
  }
  var cam = ewCamera(world);
  var wx = pt.x + cam.x, wy = pt.y + cam.y;
  var node = ewNearestResource(world, wx, wy, EW_GATHER_RANGE);
  if (node) {
    var dx = node.x - world.player.x, dy = node.y - world.player.y;
    var d = Math.sqrt(dx * dx + dy * dy);
    if (d <= EW_GATHER_RANGE && world.player.swing <= 0) {
      world.player.swing = EW_SWING_SECONDS;
      world.player.swingTarget = node;
      world.player.swingKind = node.kind;
      world.player.dirX = dx / (d || 1);
      world.player.dirY = dy / (d || 1);
      return;
    }
  }
  world.player.tx = wx;
  world.player.ty = wy;
  world.player.movingToClick = true;
}

document.addEventListener('keydown', function (e) {
  var k = (e.key || '').toLowerCase();
  if (k === 'arrowup' || k === 'arrowdown' || k === 'arrowleft' ||
      k === 'arrowright' || k === ' ') {
    e.preventDefault();
  }
  if (e.repeat) {
    ewKeys[k] = true;
    return;
  }
  ewKeys[k] = true;
  ewAudioObj.ensure();
  if (k === 'enter') {
    if (!world.started) ewStartGame();
    else if (world.over) ewRestart();
    return;
  }
  if (k === 'r') {
    if (world.over || world.victory) ewRestart();
    return;
  }
  if (!world.started) return;
  if (k === 'm') { ewToggleMute(); return; }
  if (world.over) return;
  if (k === 'p' || k === 'escape') {
    if (!world.bookOpen) world.paused = !world.paused;
    else world.bookOpen = false;
    return;
  }
  if (k === 'c') {
    if (!world.paused) world.bookOpen = !world.bookOpen;
    return;
  }
  if (world.paused || world.bookOpen) return;
  if (k === 'e') { ewStartSwing(world); return; }
  if (k === 'q') {
    var ev = ewEatBest(world);
    ewPlayEventSounds(ev);
    return;
  }
  if (k >= '1' && k <= '7') {
    var id = parseInt(k, 10);
    if (ewCraft(world, id)) ewPlayEventSounds(EW_EVENT_CRAFT);
    return;
  }
});

document.addEventListener('keyup', function (e) {
  var k = (e.key || '').toLowerCase();
  ewKeys[k] = false;
});

ewCanvas.addEventListener('click', ewHandleClick);

requestAnimationFrame(ewLoop);
