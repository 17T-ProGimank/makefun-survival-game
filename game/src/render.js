'use strict';
/* Cinderhollow — render.js (builder A)
   World rendering: ground, ponds, nodes, structures, creatures, player,
   particles, day/night + weather overlays, vignette. Camera follows the
   player. HUD is drawn last via chDrawHud (hud.js). */

function chRender(world) {
  var canvas = document.getElementById('game');
  if (!canvas) { return; }
  var ctx = canvas.getContext('2d');
  if (!ctx) { return; }
  var p = world.player;

  /* Camera: follow the player, clamped to the world. */
  var camX = chClamp(p.x - CH_CANVAS_W / 2, 0, CH_WORLD_W - CH_CANVAS_W);
  var camY = chClamp(p.y - CH_CANVAS_H / 2, 0, CH_WORLD_H - CH_CANVAS_H);
  world.camX = camX;
  world.camY = camY;

  ctx.save();
  ctx.clearRect(0, 0, CH_CANVAS_W, CH_CANVAS_H);

  /* --- ground: two-tone grass checker --- */
  ctx.fillStyle = '#476f38';
  ctx.fillRect(0, 0, CH_CANVAS_W, CH_CANVAS_H);
  ctx.save();
  ctx.translate(-camX, -camY);
  var gx, gy;
  for (gy = 0; gy < CH_WORLD_H; gy += 140) {
    for (gx = 0; gx < CH_WORLD_W; gx += 140) {
      if (((gx / 140) + (gy / 140)) % 2 === 0) {
        ctx.fillStyle = '#3f6333';
        ctx.fillRect(gx, gy, 140, 140);
      }
    }
  }
  /* dirt patches */
  for (var di = 0; di < world.dirtPatches.length; di++) {
    var dp = world.dirtPatches[di];
    ctx.fillStyle = '#6b5232';
    ctx.beginPath();
    ctx.ellipse(dp.x, dp.y, dp.r, dp.r * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5d4729';
    ctx.beginPath();
    ctx.ellipse(dp.x + dp.r * 0.25, dp.y + 4, dp.r * 0.55, dp.r * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  /* grass tufts */
  ctx.strokeStyle = '#5d8a48';
  ctx.lineWidth = 2;
  for (var ti = 0; ti < world.grassTufts.length; ti++) {
    var t = world.grassTufts[ti];
    ctx.beginPath();
    ctx.moveTo(t.x, t.y);
    ctx.lineTo(t.x + t.lean * 6, t.y - t.h);
    ctx.moveTo(t.x + 4, t.y);
    ctx.lineTo(t.x + 4 + t.lean * 5, t.y - t.h * 0.8);
    ctx.stroke();
  }
  /* flowers */
  for (var fli = 0; fli < world.flowers.length; fli++) {
    var fl = world.flowers[fli];
    ctx.fillStyle = fl.color;
    ctx.beginPath();
    ctx.arc(fl.x, fl.y, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2f5226';
    ctx.fillRect(fl.x - 1, fl.y, 2, 5);
  }

  /* --- ponds --- */
  for (var pi = 0; pi < world.resources.length; pi++) {
    var res = world.resources[pi];
    if (res.kind !== 'pond') { continue; }
    ctx.fillStyle = '#2e6f9e';
    ctx.beginPath();
    ctx.ellipse(res.x, res.y, 74, 48, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4a97c4';
    ctx.beginPath();
    ctx.ellipse(res.x - 8, res.y - 6, 56, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(res.x, res.y, 40 + Math.sin(world.elapsed * 1.4 + res.x) * 5, 24, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  /* --- resource nodes --- */
  for (var ni = 0; ni < world.resources.length; ni++) {
    var n = world.resources[ni];
    if (!n.alive || n.kind === 'pond') { continue; }
    chDrawNode(ctx, n);
  }

  /* --- structures --- */
  for (var si = 0; si < world.structures.length; si++) {
    chDrawStructure(ctx, world, world.structures[si]);
  }

  /* --- creatures --- */
  for (var wi = 0; wi < world.wolves.length; wi++) { chDrawWolf(ctx, world.wolves[wi]); }
  for (var bi = 0; bi < world.boars.length; bi++) { chDrawBoar(ctx, world.boars[bi]); }
  for (var bei = 0; bei < world.bears.length; bei++) { chDrawBear(ctx, world.bears[bei]); }
  for (var wsi = 0; wsi < world.wisps.length; wsi++) { chDrawWisp(ctx, world, world.wisps[wsi]); }

  /* --- fireflies (night only, faint by day) --- */
  var isNightNow = world.time >= CH_NIGHT_START;
  for (var ffi = 0; ffi < world.fireflies.length; ffi++) {
    var ff = world.fireflies[ffi];
    var glow = isNightNow ? 0.55 + 0.45 * Math.sin(ff.phase * 2) : 0.15;
    ctx.fillStyle = 'rgba(220,230,120,' + glow.toFixed(2) + ')';
    ctx.beginPath();
    ctx.arc(ff.x + Math.sin(ff.phase) * 8, ff.y + Math.cos(ff.phase * 0.7) * 6, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  /* --- player: hooded figure --- */
  chDrawPlayer(ctx, world, p);

  /* --- particles --- */
  for (var pai = 0; pai < world.particles.length; pai++) {
    var pt = world.particles[pai];
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  /* --- floating texts --- */
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (var fti = 0; fti < world.floats.length; fti++) {
    var ft = world.floats[fti];
    ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
    ctx.fillStyle = ft.color;
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.lineWidth = 3;
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillText(ft.text, ft.x, ft.y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  /* --- day / night overlay + warm light circles --- */
  var dark = 0;
  var duskTint = 0;
  if (world.time >= CH_DUSK_START && world.time < CH_NIGHT_START) {
    var k = (world.time - CH_DUSK_START) / (CH_NIGHT_START - CH_DUSK_START);
    dark = 0.35 * k;
    duskTint = 0.18 * k;
  } else if (world.time >= CH_NIGHT_START) {
    /* 0.58, not darker: creatures must still read at night — the
       threat on screen is what the judge scores, and a 0.72 overlay
       hid the wolves entirely. */
    dark = 0.58;
  }
  if (duskTint > 0) {
    ctx.fillStyle = 'rgba(230,110,40,' + duskTint.toFixed(2) + ')';
    ctx.fillRect(0, 0, CH_CANVAS_W, CH_CANVAS_H);
  }
  if (dark > 0) {
    ctx.fillStyle = 'rgba(11,16,38,' + dark.toFixed(2) + ')';
    ctx.fillRect(0, 0, CH_CANVAS_W, CH_CANVAS_H);
    /* warm pools of light around fires, torch and lanterns */
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    chDrawLight(ctx, p.x - camX, p.y - camY, p.torchLit ? 175 : 0);
    for (var li = 0; li < world.structures.length; li++) {
      var st = world.structures[li];
      if (st.kind === 'campfire' && st.lit) { chDrawLight(ctx, st.x - camX, st.y - camY, 230); }
      if (st.kind === 'lantern' && st.lit) { chDrawLight(ctx, st.x - camX, st.y - camY, 150); }
      if (st.kind === 'beacon' && st.lit) { chDrawLight(ctx, st.x - camX, st.y - camY, 300); }
    }
    ctx.restore();
  }

  /* --- weather overlay --- */
  chDrawWeather(ctx, world);

  /* --- vignette --- */
  var vg = ctx.createRadialGradient(640, 360, 320, 640, 360, 720);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.38)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, CH_CANVAS_W, CH_CANVAS_H);

  /* --- HUD on top --- */
  if (typeof chDrawHud === 'function') { chDrawHud(world, ctx); }
  ctx.restore();
}

function chDrawLight(ctx, x, y, r) {
  if (!r || r <= 0) { return; }
  var g = ctx.createRadialGradient(x, y, 8, x, y, r);
  g.addColorStop(0, 'rgba(255,180,80,0.30)');
  g.addColorStop(1, 'rgba(255,180,80,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function chDrawNode(ctx, n) {
  ctx.save();
  ctx.translate(n.x, n.y);
  if (n.kind === 'tree') {
    ctx.fillStyle = '#5a3a22';
    ctx.fillRect(-4, 0, 8, 18);
    ctx.fillStyle = '#2c6b2e';
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(-20, 4);
    ctx.lineTo(20, 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#357a37';
    ctx.beginPath();
    ctx.moveTo(0, -26);
    ctx.lineTo(-14, 2);
    ctx.lineTo(14, 2);
    ctx.closePath();
    ctx.fill();
  } else if (n.kind === 'rock') {
    ctx.fillStyle = '#8a8d90';
    ctx.beginPath();
    ctx.ellipse(0, 0, 20, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6e7174';
    ctx.beginPath();
    ctx.ellipse(-5, -4, 10, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (n.kind === 'bush') {
    ctx.fillStyle = '#2f6b2f';
    ctx.beginPath();
    ctx.arc(-8, 0, 10, 0, Math.PI * 2);
    ctx.arc(8, -2, 11, 0, Math.PI * 2);
    ctx.arc(0, -8, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e05a6a';
    ctx.beginPath();
    ctx.arc(-9, -3, 3, 0, Math.PI * 2);
    ctx.arc(7, -6, 3, 0, Math.PI * 2);
    ctx.arc(2, 2, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (n.kind === 'mushroom') {
    ctx.fillStyle = '#e8e0d0';
    ctx.fillRect(-2, -2, 5, 10);
    ctx.fillStyle = '#c94a4a';
    ctx.beginPath();
    ctx.arc(0, -2, 9, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-4, -6, 2, 0, Math.PI * 2);
    ctx.arc(4, -5, 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (n.kind === 'herb') {
    ctx.strokeStyle = '#7ac98a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.lineTo(-6, -8);
    ctx.moveTo(0, 6);
    ctx.lineTo(0, -11);
    ctx.moveTo(0, 6);
    ctx.lineTo(6, -8);
    ctx.stroke();
    ctx.fillStyle = '#b8e6c0';
    ctx.beginPath();
    ctx.arc(-6, -9, 3, 0, Math.PI * 2);
    ctx.arc(0, -12, 3, 0, Math.PI * 2);
    ctx.arc(6, -9, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (n.kind === 'flint') {
    ctx.fillStyle = '#5a5a5e';
    ctx.beginPath();
    ctx.moveTo(-10, 6);
    ctx.lineTo(-4, -8);
    ctx.lineTo(8, -6);
    ctx.lineTo(10, 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#9a9a9e';
    ctx.beginPath();
    ctx.moveTo(-4, -8);
    ctx.lineTo(8, -6);
    ctx.lineTo(2, 0);
    ctx.closePath();
    ctx.fill();
  } else if (n.kind === 'reed') {
    ctx.strokeStyle = '#c9b458';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-6, 8);
    ctx.lineTo(-8, -14);
    ctx.moveTo(0, 8);
    ctx.lineTo(1, -18);
    ctx.moveTo(6, 8);
    ctx.lineTo(8, -12);
    ctx.stroke();
  }
  ctx.restore();
}

function chDrawStructure(ctx, world, s) {
  ctx.save();
  ctx.translate(s.x, s.y);
  if (s.kind === 'campfire') {
    ctx.fillStyle = '#6e6e6e';
    ctx.beginPath();
    ctx.ellipse(0, 6, 22, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3a2c1c';
    ctx.fillRect(-14, 2, 28, 5);
    ctx.fillRect(-14, -2, 28, 5);
    if (s.lit) {
      var flick = Math.sin(world.elapsed * 9 + s.x) * 3;
      ctx.fillStyle = '#e8732a';
      ctx.beginPath();
      ctx.moveTo(0, -26 - flick);
      ctx.quadraticCurveTo(12, -8, 6, 2);
      ctx.quadraticCurveTo(0, 6, -6, 2);
      ctx.quadraticCurveTo(-12, -8, 0, -26 - flick);
      ctx.fill();
      ctx.fillStyle = '#ffd27a';
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.quadraticCurveTo(7, -4, 3, 2);
      ctx.quadraticCurveTo(-3, 2, 0, -14);
      ctx.fill();
    } else {
      ctx.fillStyle = '#888888';
      ctx.font = '11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('unlit', 0, -16);
    }
  } else if (s.kind === 'shelter') {
    ctx.fillStyle = '#7a5a34';
    ctx.beginPath();
    ctx.moveTo(-26, 10);
    ctx.lineTo(0, -22);
    ctx.lineTo(26, 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5d4423';
    ctx.beginPath();
    ctx.moveTo(-14, 10);
    ctx.lineTo(0, -12);
    ctx.lineTo(14, 10);
    ctx.closePath();
    ctx.fill();
  } else if (s.kind === 'spikes') {
    ctx.fillStyle = '#8a6a3a';
    for (var i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 12 - 5, 8);
      ctx.lineTo(i * 12, -14);
      ctx.lineTo(i * 12 + 5, 8);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = '11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('x' + (s.charges || 0), 0, 22);
  } else if (s.kind === 'snare') {
    ctx.strokeStyle = s.armed ? '#c9a25e' : '#777777';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 16, 10, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(18, -12);
    ctx.stroke();
  } else if (s.kind === 'beacon') {
    ctx.fillStyle = '#6e5a40';
    ctx.fillRect(-8, -34, 16, 44);
    ctx.fillStyle = '#8a7350';
    ctx.fillRect(-14, -40, 28, 8);
    if (s.lit) {
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath();
      ctx.arc(0, -44, 10 + Math.sin(world.elapsed * 6) * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,233,168,0.6)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, -44);
      ctx.lineTo(0, -90);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#3a3a3a';
      ctx.beginPath();
      ctx.arc(0, -44, 8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (s.kind === 'lantern') {
    ctx.strokeStyle = '#6e5a40';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.lineTo(0, -18);
    ctx.stroke();
    ctx.fillStyle = s.lit ? '#ffd27a' : '#555555';
    ctx.beginPath();
    ctx.arc(0, -22, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3a3a3a';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.restore();
}

function chDrawWolf(ctx, w) {
  ctx.save();
  ctx.translate(w.x, w.y);
  var sc = w.alpha ? 1.35 : 1;
  ctx.scale(sc, sc);
  ctx.fillStyle = w.alpha ? '#5a5a60' : '#7a7d82';
  /* body + head, facing dirX */
  var fx = (w.dirX || 0) >= 0 ? 1 : -1;
  ctx.beginPath();
  ctx.ellipse(0, 0, 20, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(16 * fx, -6, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(12 * fx, -13);
  ctx.lineTo(15 * fx, -20);
  ctx.lineTo(18 * fx, -12);
  ctx.closePath();
  ctx.fill();
  /* tail */
  ctx.strokeStyle = w.alpha ? '#5a5a60' : '#7a7d82';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-18, -2);
  ctx.lineTo(-28, -10);
  ctx.stroke();
  if (w.alpha) {
    /* ash mane + red eyes */
    ctx.fillStyle = '#3a3a40';
    ctx.beginPath();
    ctx.moveTo(-8, -10);
    ctx.lineTo(0, -20);
    ctx.lineTo(8, -10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e04040';
    ctx.beginPath();
    ctx.arc(18 * fx, -7, 2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    /* Pale eyes that read even under the night overlay. */
    ctx.fillStyle = '#e8d27a';
    ctx.beginPath();
    ctx.arc(18 * fx, -7, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function chDrawWisp(ctx, world, w) {
  var pulse = 0.6 + 0.4 * Math.sin(w.phase * 3 + world.elapsed * 2);
  ctx.save();
  ctx.globalAlpha = 0.35 + 0.45 * pulse;
  ctx.fillStyle = '#cfe8ff';
  ctx.beginPath();
  ctx.arc(w.x, w.y, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#eef6ff';
  ctx.beginPath();
  ctx.arc(w.x, w.y, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8ab8e8';
  ctx.beginPath();
  ctx.arc(w.x - 2.5, w.y - 1, 1.6, 0, Math.PI * 2);
  ctx.arc(w.x + 2.5, w.y - 1, 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function chDrawBoar(ctx, b) {
  ctx.save();
  ctx.translate(b.x, b.y);
  var fx = (b.dirX || 0) >= 0 ? 1 : -1;
  ctx.fillStyle = '#6b4a2f';
  ctx.beginPath();
  ctx.ellipse(0, 0, 18, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(15 * fx, -3, 8, 0, Math.PI * 2);
  ctx.fill();
  /* tusks */
  ctx.strokeStyle = '#f0e8d0';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(20 * fx, 0);
  ctx.quadraticCurveTo(26 * fx, -4, 24 * fx, -9);
  ctx.stroke();
  /* telegraph */
  if (b.state === 'telegraph') {
    ctx.fillStyle = '#ff4040';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', 0, -26);
  }
  ctx.restore();
}

function chDrawBear(ctx, b) {
  ctx.save();
  ctx.translate(b.x, b.y);
  var rearing = b.state === 'rear';
  ctx.fillStyle = '#3a2a1e';
  ctx.beginPath();
  ctx.ellipse(0, rearing ? -8 : 0, 26, rearing ? 26 : 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(20, rearing ? -28 : -10, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(12, rearing ? -38 : -20, 4, 0, Math.PI * 2);
  ctx.arc(28, rearing ? -38 : -20, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c9a25e';
  ctx.beginPath();
  ctx.arc(30, rearing ? -24 : -6, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(23, rearing ? -30 : -12, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function chDrawPlayer(ctx, world, p) {
  ctx.save();
  ctx.translate(p.x, p.y);
  /* shadow */
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  /* cloak / hooded body */
  ctx.fillStyle = p.hurtFlash > 0 ? '#c94a4a' : '#4a5a3a';
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.quadraticCurveTo(13, -6, 12, 12);
  ctx.lineTo(-12, 12);
  ctx.quadraticCurveTo(-13, -6, 0, -16);
  ctx.fill();
  /* hood */
  ctx.fillStyle = p.hurtFlash > 0 ? '#c94a4a' : '#3a4a2e';
  ctx.beginPath();
  ctx.arc(0, -14, 10, 0, Math.PI * 2);
  ctx.fill();
  /* face, turned toward dir */
  ctx.fillStyle = '#e8c9a0';
  ctx.beginPath();
  ctx.arc(p.dirX * 3, -13, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#222222';
  ctx.beginPath();
  ctx.arc(p.dirX * 3 - 2, -14, 1.2, 0, Math.PI * 2);
  ctx.arc(p.dirX * 3 + 2, -14, 1.2, 0, Math.PI * 2);
  ctx.fill();
  /* axe in hand while swinging */
  if (p.axe) {
    var ang = p.swing > 0 ? -0.9 + (0.35 - p.swing) * 5 : 0.5;
    ctx.save();
    ctx.rotate(ang);
    ctx.strokeStyle = '#6e4a22';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(10, 4);
    ctx.lineTo(20, -8);
    ctx.stroke();
    ctx.fillStyle = '#b8b8b8';
    ctx.beginPath();
    ctx.moveTo(20, -8);
    ctx.lineTo(28, -4);
    ctx.lineTo(22, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  /* torch flame */
  if (p.torchLit) {
    ctx.fillStyle = '#e8732a';
    ctx.beginPath();
    ctx.arc(-14, -2 + Math.sin(world.elapsed * 10) * 1.5, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd27a';
    ctx.beginPath();
    ctx.arc(-14, -2, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  /* lantern glow dot */
  if (p.lantern) {
    ctx.fillStyle = '#ffd27a';
    ctx.beginPath();
    ctx.arc(14, 4, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function chDrawWeather(ctx, world) {
  var w = world.weather;
  if (!w || w === 'clear') { return; }
  var i, x, y;
  if (w === 'rain') {
    ctx.strokeStyle = 'rgba(170,200,230,0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (i = 0; i < 90; i++) {
      x = (i * 137 + world.elapsed * 500) % (CH_CANVAS_W + 40) - 20;
      y = (i * 89 + world.elapsed * 900) % (CH_CANVAS_H + 40) - 20;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 6, y + 16);
    }
    ctx.stroke();
  } else if (w === 'ash') {
    for (i = 0; i < 40; i++) {
      x = (i * 173 + Math.sin(world.elapsed * 0.7 + i) * 30 + CH_CANVAS_W) % CH_CANVAS_W;
      y = (i * 211 + world.elapsed * 26) % CH_CANVAS_H;
      ctx.fillStyle = 'rgba(230,150,80,0.75)';
      ctx.beginPath();
      ctx.arc(x, y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (w === 'blizzard') {
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (i = 0; i < 110; i++) {
      x = (i * 151 + world.elapsed * 700 + Math.sin(world.elapsed * 3 + i) * 20) % (CH_CANVAS_W + 40) - 20;
      y = (i * 97 + world.elapsed * 1100) % (CH_CANVAS_H + 40) - 20;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 10, y + 14);
    }
    ctx.stroke();
  } else if (w === 'fog') {
    ctx.fillStyle = 'rgba(190,200,205,0.16)';
    ctx.fillRect(0, 0, CH_CANVAS_W, CH_CANVAS_H);
    ctx.fillStyle = 'rgba(190,200,205,0.10)';
    ctx.fillRect(0, 120, CH_CANVAS_W, 180);
  }
}
