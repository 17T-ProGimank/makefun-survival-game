/* Ashenvale — render.js
 * All world drawing: camera, biome ground, decor, resources,
 * structures, creatures, particles, day/night + weather overlays,
 * firelight and vignette. Big shapes and high contrast so the game
 * stays readable when shrunk. HUD lives in hud.js.
 */
'use strict';

var AV_VIEW_W = 1280;
var AV_VIEW_H = 720;

function AV_render(world) {
  var canvas = document.getElementById('game');
  if (!canvas) return;
  var ctx = canvas.getContext('2d');
  var p = world.player;

  // --- camera, centred on the player, clamped to the world ---
  var camX = AV_clamp(p.x - AV_VIEW_W / 2, 0, world.width - AV_VIEW_W);
  var camY = AV_clamp(p.y - AV_VIEW_H / 2, 0, world.height - AV_VIEW_H);
  ctx.save();
  ctx.clearRect(0, 0, AV_VIEW_W, AV_VIEW_H);

  // --- biome ground: draw each biome rect that intersects the view ---
  var bs = AV_CONFIG.BIOMES;
  for (var b = 0; b < bs.length; b++) {
    var r = bs[b].rect;
    var x0 = Math.max(r[0], camX), y0 = Math.max(r[1], camY);
    var x1 = Math.min(r[2], camX + AV_VIEW_W), y1 = Math.min(r[3], camY + AV_VIEW_H);
    if (x1 <= x0 || y1 <= y0) continue;
    ctx.fillStyle = bs[b].ground;
    ctx.fillRect(x0 - camX, y0 - camY, x1 - x0, y1 - y0);
    // Subtle checker pattern for texture.
    ctx.fillStyle = bs[b].groundAlt;
    var tile = 96;
    var sx = Math.floor(x0 / tile) * tile, sy = Math.floor(y0 / tile) * tile;
    for (var gx = sx; gx < x1; gx += tile) {
      for (var gy = sy; gy < y1; gy += tile) {
        if (((gx / tile) + (gy / tile)) % 2 === 0) {
          ctx.fillRect(gx - camX, gy - camY,
            Math.min(tile, x1 - gx), Math.min(tile, y1 - gy));
        }
      }
    }
    // Biome edge glow so regions read clearly.
    ctx.strokeStyle = bs[b].accent;
    ctx.globalAlpha = 0.25;
    ctx.lineWidth = 4;
    ctx.strokeRect(r[0] - camX, r[1] - camY, r[2] - r[0], r[3] - r[1]);
    ctx.globalAlpha = 1;
  }

  function X(wx) { return wx - camX; }
  function Y(wy) { return wy - camY; }
  function inView(wx, wy, m) {
    return wx > camX - m && wx < camX + AV_VIEW_W + m &&
           wy > camY - m && wy < camY + AV_VIEW_H + m;
  }

  // --- dirt patches ---
  for (var d = 0; d < world.dirt.length; d++) {
    var dt2 = world.dirt[d];
    if (!inView(dt2.x, dt2.y, 60)) continue;
    ctx.fillStyle = 'rgba(60, 42, 26, 0.55)';
    ctx.beginPath();
    ctx.ellipse(X(dt2.x), Y(dt2.y), dt2.r, dt2.r * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // --- grass tufts ---
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.lineWidth = 2;
  for (var g = 0; g < world.grass.length; g++) {
    var gr = world.grass[g];
    if (!inView(gr.x, gr.y, 20)) continue;
    ctx.beginPath();
    ctx.moveTo(X(gr.x) - 4, Y(gr.y));
    ctx.lineTo(X(gr.x) - 2, Y(gr.y) - 8);
    ctx.moveTo(X(gr.x), Y(gr.y));
    ctx.lineTo(X(gr.x), Y(gr.y) - 10);
    ctx.moveTo(X(gr.x) + 4, Y(gr.y));
    ctx.lineTo(X(gr.x) + 2, Y(gr.y) - 8);
    ctx.stroke();
  }

  // --- flowers ---
  for (var f = 0; f < world.flowers.length; f++) {
    var fl = world.flowers[f];
    if (!inView(fl.x, fl.y, 12)) continue;
    ctx.fillStyle = fl.color;
    ctx.beginPath();
    ctx.arc(X(fl.x), Y(fl.y), 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // --- resources ---
  for (var ri = 0; ri < world.resources.length; ri++) {
    var res = world.resources[ri];
    if (!inView(res.x, res.y, 60)) continue;
    AV_drawResource(ctx, res, X(res.x), Y(res.y));
  }

  // --- structures ---
  for (var s = 0; s < world.structures.length; s++) {
    var st = world.structures[s];
    if (!inView(st.x, st.y, 120)) continue;
    AV_drawStructure(ctx, st, X(st.x), Y(st.y), world);
  }

  // --- fireflies (Hollow Heart / Mire glow) ---
  var night = AV_isNight(world);
  for (var ff = 0; ff < world.fireflies.length; ff++) {
    var fly = world.fireflies[ff];
    if (!inView(fly.x, fly.y, 20)) continue;
    var tw = 0.5 + 0.5 * Math.sin(world.timePlayed * 2 + fly.phase);
    ctx.fillStyle = 'rgba(190, 255, 140, ' + (0.35 + 0.55 * tw) + ')';
    ctx.beginPath();
    ctx.arc(X(fly.x) + Math.sin(world.timePlayed + fly.phase) * 6,
            Y(fly.y) + Math.cos(world.timePlayed * 0.7 + fly.phase) * 4, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // --- creatures ---
  for (var w = 0; w < world.wolves.length; w++) AV_drawWolf(ctx, world.wolves[w], X, Y, world);
  for (var wi = 0; wi < world.wisps.length; wi++) AV_drawWisp(ctx, world.wisps[wi], X, Y, world);
  for (var bo = 0; bo < world.boars.length; bo++) AV_drawBoar(ctx, world.boars[bo], X, Y);
  for (var be = 0; be < world.bears.length; be++) AV_drawBear(ctx, world.bears[be], X, Y);
  if (world.boss) AV_drawBoss(ctx, world.boss, X, Y, world);

  // --- player: hooded figure ---
  AV_drawPlayer(ctx, p, X(p.x), Y(p.y));

  // --- swing arc ---
  if (p.swingT > 0) {
    ctx.strokeStyle = 'rgba(255, 240, 180, 0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(X(p.x), Y(p.y), 56, -0.6, 1.4);
    ctx.stroke();
  }

  // --- particles ---
  for (var pt = 0; pt < world.particles.length; pt++) {
    var pa = world.particles[pt];
    if (!inView(pa.x, pa.y, 20)) continue;
    ctx.globalAlpha = AV_clamp(pa.life / (pa.maxLife || 1), 0, 1);
    ctx.fillStyle = pa.color || '#ffffff';
    ctx.beginPath();
    ctx.arc(X(pa.x), Y(pa.y), pa.size || 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // --- floating texts ---
  ctx.font = 'bold 15px Verdana, sans-serif';
  ctx.textAlign = 'center';
  for (var fl2 = 0; fl2 < world.floats.length; fl2++) {
    var flo = world.floats[fl2];
    ctx.globalAlpha = AV_clamp(flo.life, 0, 1);
    ctx.fillStyle = flo.color;
    ctx.fillText(flo.text, X(flo.x), Y(flo.y));
  }
  ctx.globalAlpha = 1;

  // --- firelight: warm radial glow around lit fires ---
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (var fi = 0; fi < world.structures.length; fi++) {
    var fs = world.structures[fi];
    if (!fs.lit || (fs.kind !== 'campfire' && fs.kind !== 'lantern')) continue;
    var radius = fs.kind === 'campfire' ? 190 : 130;
    var grad = ctx.createRadialGradient(X(fs.x), Y(fs.y), 10, X(fs.x), Y(fs.y), radius);
    grad.addColorStop(0, 'rgba(255, 170, 60, 0.35)');
    grad.addColorStop(1, 'rgba(255, 170, 60, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(X(fs.x), Y(fs.y), radius, 0, Math.PI * 2);
    ctx.fill();
  }
  if (world.inv.torch > 0) {
    var tg = ctx.createRadialGradient(X(p.x), Y(p.y), 10, X(p.x), Y(p.y), 120);
    tg.addColorStop(0, 'rgba(255, 190, 80, 0.25)');
    tg.addColorStop(1, 'rgba(255, 190, 80, 0)');
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.arc(X(p.x), Y(p.y), 120, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // --- day / night overlay ---
  var dusk = AV_isDusk(world);
  if (night) {
    ctx.fillStyle = 'rgba(8, 10, 34, 0.55)';
    ctx.fillRect(0, 0, AV_VIEW_W, AV_VIEW_H);
  } else if (dusk) {
    ctx.fillStyle = 'rgba(120, 60, 20, 0.28)';
    ctx.fillRect(0, 0, AV_VIEW_W, AV_VIEW_H);
  }

  // --- weather overlay ---
  AV_drawWeatherOverlay(ctx, world);

  // --- vignette ---
  var vg = ctx.createRadialGradient(AV_VIEW_W / 2, AV_VIEW_H / 2, AV_VIEW_H * 0.45,
    AV_VIEW_W / 2, AV_VIEW_H / 2, AV_VIEW_H * 0.95);
  vg.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vg.addColorStop(1, 'rgba(0, 0, 0, 0.45)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, AV_VIEW_W, AV_VIEW_H);

  ctx.restore();
}

// ---- resource nodes: one distinct shape/colour per kind ---------------

function AV_drawResource(ctx, res, x, y) {
  var depleted = res.hp <= 0;
  ctx.globalAlpha = depleted ? 0.45 : 1;
  switch (res.kind) {
    case 'tree': // green triangle + trunk
      ctx.fillStyle = '#6b4a2a';
      ctx.fillRect(x - 4, y - 2, 8, 14);
      ctx.fillStyle = '#2f7a33';
      ctx.beginPath();
      ctx.moveTo(x, y - 42); ctx.lineTo(x - 18, y - 6); ctx.lineTo(x + 18, y - 6);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#3f9a44';
      ctx.beginPath();
      ctx.moveTo(x, y - 52); ctx.lineTo(x - 13, y - 22); ctx.lineTo(x + 13, y - 22);
      ctx.closePath(); ctx.fill();
      break;
    case 'rock': // grey boulder
      ctx.fillStyle = '#8d8d94';
      ctx.beginPath();
      ctx.moveTo(x - 16, y + 8); ctx.lineTo(x - 12, y - 12);
      ctx.lineTo(x + 8, y - 16); ctx.lineTo(x + 18, y + 4); ctx.lineTo(x + 10, y + 10);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#b9b9c0';
      ctx.beginPath();
      ctx.moveTo(x - 10, y - 10); ctx.lineTo(x + 4, y - 14); ctx.lineTo(x + 12, y - 2);
      ctx.lineTo(x - 2, y + 2);
      ctx.closePath(); ctx.fill();
      break;
    case 'bush': // shrub with red berries
      ctx.fillStyle = '#3f7a2e';
      ctx.beginPath(); ctx.arc(x - 8, y - 4, 10, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 8, y - 4, 10, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x, y - 12, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e23b3b';
      ctx.beginPath(); ctx.arc(x - 8, y - 8, 3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 6, y - 14, 3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 2, y - 4, 3, 0, Math.PI * 2); ctx.fill();
      break;
    case 'mushroom': // purple cap, pale stem
      ctx.fillStyle = '#efe6d0';
      ctx.fillRect(x - 3, y - 8, 6, 12);
      ctx.fillStyle = '#9b5de5';
      ctx.beginPath();
      ctx.arc(x, y - 8, 11, Math.PI, 0);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(x - 4, y - 12, 2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 4, y - 14, 2, 0, Math.PI * 2); ctx.fill();
      break;
    case 'herb': // small green sprig
      ctx.strokeStyle = '#7ee081';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, y + 4); ctx.lineTo(x, y - 12);
      ctx.moveTo(x, y - 4); ctx.lineTo(x - 7, y - 10);
      ctx.moveTo(x, y - 4); ctx.lineTo(x + 7, y - 10);
      ctx.stroke();
      break;
    case 'flint': // dark shard with ember glint
      ctx.fillStyle = '#3a3a42';
      ctx.beginPath();
      ctx.moveTo(x, y - 14); ctx.lineTo(x + 9, y + 2); ctx.lineTo(x - 9, y + 2);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#d97b29';
      ctx.beginPath(); ctx.arc(x, y - 4, 2.5, 0, Math.PI * 2); ctx.fill();
      break;
    case 'pond': // blue pool
      ctx.fillStyle = '#2f7fb8';
      ctx.beginPath();
      ctx.ellipse(x, y, 34, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6fb7e8';
      ctx.beginPath();
      ctx.ellipse(x - 6, y - 3, 22, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'reed': // tall green stalks by water
      ctx.strokeStyle = '#5da85a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x - 6, y + 6); ctx.lineTo(x - 8, y - 18);
      ctx.moveTo(x, y + 6); ctx.lineTo(x + 1, y - 22);
      ctx.moveTo(x + 6, y + 6); ctx.lineTo(x + 9, y - 16);
      ctx.stroke();
      break;
    default:
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // HP pips for multi-hit nodes.
  if (res.maxHp > 1 && res.hp > 0 && res.hp < res.maxHp) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(res.hp + '/' + res.maxHp, x, y - 46);
  }
}

// ---- structures ----------------------------------------------------------

function AV_drawStructure(ctx, st, x, y, world) {
  switch (st.kind) {
    case 'campfire': {
      ctx.fillStyle = '#6b4a2a';
      ctx.beginPath(); ctx.arc(x, y, 12, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#8a5a30';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x - 12, y - 4); ctx.lineTo(x + 12, y + 4);
      ctx.moveTo(x + 12, y - 4); ctx.lineTo(x - 12, y + 4);
      ctx.stroke();
      if (st.lit) {
        var flick = Math.sin(world.timePlayed * 9 + st.x) * 3;
        ctx.fillStyle = '#ff8c1a';
        ctx.beginPath();
        ctx.moveTo(x, y - 26 - flick); ctx.lineTo(x - 9, y - 2); ctx.lineTo(x + 9, y - 2);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ffd23e';
        ctx.beginPath();
        ctx.moveTo(x, y - 16 - flick); ctx.lineTo(x - 5, y - 2); ctx.lineTo(x + 5, y - 2);
        ctx.closePath(); ctx.fill();
      }
      break;
    }
    case 'leanto':
      ctx.fillStyle = '#7a5a34';
      ctx.beginPath();
      ctx.moveTo(x - 26, y + 12); ctx.lineTo(x - 20, y - 18); ctx.lineTo(x + 26, y - 18);
      ctx.lineTo(x + 26, y + 12);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#5a4023';
      ctx.fillRect(x - 26, y + 8, 52, 5);
      break;
    case 'wall':
      ctx.fillStyle = '#8a6a42';
      ctx.fillRect(x - 24, y - 14, 48, 22);
      ctx.fillStyle = '#6b4f2e';
      ctx.fillRect(x - 24, y - 14, 48, 5);
      break;
    case 'farmPlot':
      ctx.fillStyle = '#4a2f1d';
      ctx.fillRect(x - 24, y - 14, 48, 28);
      ctx.strokeStyle = '#2e1d10';
      ctx.lineWidth = 2;
      for (var r = -1; r <= 1; r++) {
        ctx.beginPath(); ctx.moveTo(x - 22, y + r * 9); ctx.lineTo(x + 22, y + r * 9); ctx.stroke();
      }
      if (st.grown) {
        ctx.strokeStyle = '#7ee081'; ctx.lineWidth = 3;
        for (var s = -2; s <= 2; s++) {
          ctx.beginPath(); ctx.moveTo(x + s * 9, y + 6); ctx.lineTo(x + s * 9, y - 8); ctx.stroke();
        }
      }
      break;
    case 'rack':
      ctx.strokeStyle = '#8a6a42';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x - 16, y + 10); ctx.lineTo(x - 16, y - 12);
      ctx.moveTo(x + 16, y + 10); ctx.lineTo(x + 16, y - 12);
      ctx.moveTo(x - 18, y - 6); ctx.lineTo(x + 18, y - 6);
      ctx.stroke();
      break;
    case 'tower':
      ctx.fillStyle = '#7a5a34';
      ctx.fillRect(x - 14, y - 34, 28, 44);
      ctx.fillStyle = '#5a4023';
      ctx.fillRect(x - 20, y - 40, 40, 10);
      break;
    case 'beacon':
      ctx.fillStyle = '#555';
      ctx.fillRect(x - 6, y - 40, 12, 44);
      ctx.fillStyle = '#8a8d94';
      ctx.beginPath(); ctx.arc(x, y - 44, 10, 0, Math.PI * 2); ctx.fill();
      if (st.lit) {
        ctx.fillStyle = '#ffd23e';
        ctx.beginPath(); ctx.arc(x, y - 44, 16, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255, 210, 62, 0.35)';
        ctx.beginPath(); ctx.arc(x, y - 44, 34, 0, Math.PI * 2); ctx.fill();
      }
      break;
    case 'lantern':
      ctx.fillStyle = '#3a3a42';
      ctx.fillRect(x - 3, y - 26, 6, 26);
      ctx.fillStyle = st.lit ? '#ffd23e' : '#8a8d94';
      ctx.fillRect(x - 8, y - 38, 16, 14);
      break;
    case 'snare':
      ctx.strokeStyle = '#c9b458';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, 12, 0, Math.PI * 2); ctx.stroke();
      break;
    case 'spikes':
      ctx.fillStyle = '#b9b9c0';
      for (var k = -1; k <= 1; k++) {
        ctx.beginPath();
        ctx.moveTo(x + k * 10 - 5, y + 6); ctx.lineTo(x + k * 10, y - 12); ctx.lineTo(x + k * 10 + 5, y + 6);
        ctx.closePath(); ctx.fill();
      }
      break;
    default:
      ctx.fillStyle = '#8a6a42';
      ctx.fillRect(x - 12, y - 12, 24, 24);
  }
}

// ---- creatures -----------------------------------------------------------

function AV_drawPlayer(ctx, p, x, y) {
  // Shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath(); ctx.ellipse(x, y + 14, 14, 5, 0, 0, Math.PI * 2); ctx.fill();
  // Cloak (hooded figure)
  ctx.fillStyle = '#4a3b2a';
  ctx.beginPath();
  ctx.moveTo(x, y - 26);
  ctx.lineTo(x - 13, y + 14);
  ctx.lineTo(x + 13, y + 14);
  ctx.closePath(); ctx.fill();
  // Hood
  ctx.fillStyle = '#2e2418';
  ctx.beginPath(); ctx.arc(x, y - 20, 9, 0, Math.PI * 2); ctx.fill();
  // Face + eyes, looking in facing direction
  ctx.fillStyle = '#e8c9a0';
  ctx.beginPath(); ctx.arc(x + p.dir * 2, y - 19, 5.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath(); ctx.arc(x + p.dir * 4, y - 20, 1.4, 0, Math.PI * 2); ctx.fill();
  // Belt
  ctx.fillStyle = '#c9a227';
  ctx.fillRect(x - 9, y + 2, 18, 3);
}

function AV_drawWolf(ctx, wolf, X, Y, world) {
  var x = X(wolf.x), y = Y(wolf.y);
  var big = wolf.kind === 'alpha';
  var s = big ? 1.5 : 1;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.beginPath(); ctx.ellipse(x, y + 10 * s, 16 * s, 5 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = big ? '#4a4a52' : '#7a7a82';
  ctx.beginPath(); ctx.ellipse(x, y, 20 * s, 11 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 18 * s, y - 6 * s, 8 * s, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); // ears
  ctx.moveTo(x + 14 * s, y - 12 * s); ctx.lineTo(x + 16 * s, y - 20 * s); ctx.lineTo(x + 20 * s, y - 12 * s);
  ctx.closePath(); ctx.fill();
  if (big) { // ash mane
    ctx.fillStyle = '#2e2e34';
    ctx.beginPath(); ctx.arc(x - 2 * s, y - 10 * s, 8 * s, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = big ? '#ff2e1f' : '#ffd23e'; // eyes
  ctx.beginPath(); ctx.arc(x + 20 * s, y - 8 * s, 2, 0, Math.PI * 2); ctx.fill();
  if (wolf.telegraph > 0) { // lunge telegraph flash
    ctx.strokeStyle = 'rgba(255, 46, 31, 0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y, 26 * s, 0, Math.PI * 2); ctx.stroke();
  }
}

function AV_drawWisp(ctx, wisp, X, Y, world) {
  var x = X(wisp.x), y = Y(wisp.y);
  var pulse = 0.6 + 0.4 * Math.sin(world.timePlayed * 4 + (wisp.phase || 0));
  ctx.fillStyle = 'rgba(155, 126, 222, ' + (0.35 * pulse) + ')';
  ctx.beginPath(); ctx.arc(x, y, 22 * pulse, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d3c2f5';
  ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1a1030';
  ctx.beginPath(); ctx.arc(x - 2.5, y - 1, 1.6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 2.5, y - 1, 1.6, 0, Math.PI * 2); ctx.fill();
}

function AV_drawBoar(ctx, boar, X, Y) {
  var x = X(boar.x), y = Y(boar.y);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.beginPath(); ctx.ellipse(x, y + 10, 16, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6b4a2a';
  ctx.beginPath(); ctx.ellipse(x, y, 20, 12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 19, y - 4, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#efe6d0';
  ctx.beginPath(); ctx.moveTo(x + 24, y - 8); ctx.lineTo(x + 30, y - 4); ctx.lineTo(x + 24, y - 1);
  ctx.closePath(); ctx.fill();
  if (boar.telegraph > 0) {
    ctx.strokeStyle = 'rgba(255, 180, 60, 0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y, 28, 0, Math.PI * 2); ctx.stroke();
  }
}

function AV_drawBear(ctx, bear, X, Y) {
  var x = X(bear.x), y = Y(bear.y);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath(); ctx.ellipse(x, y + 14, 24, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4a3220';
  ctx.beginPath(); ctx.ellipse(x, y, 30, 20, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 26, y - 12, 13, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); // ears
  ctx.arc(x + 18, y - 24, 5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 32, y - 24, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath(); ctx.arc(x + 30, y - 14, 2.2, 0, Math.PI * 2); ctx.fill();
  if (bear.telegraph > 0) {
    ctx.strokeStyle = 'rgba(255, 46, 31, 0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y, 40, 0, Math.PI * 2); ctx.stroke();
  }
}

// The Hollow Stag: large dark stag with ember antlers (boss, SE lair).
function AV_drawBoss(ctx, boss, X, Y, world) {
  var x = X(boss.x), y = Y(boss.y);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.beginPath(); ctx.ellipse(x, y + 18, 30, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#241a2e';
  ctx.beginPath(); ctx.ellipse(x, y, 34, 20, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 30, y - 14, 12, 0, Math.PI * 2); ctx.fill();
  // Ember antlers
  ctx.strokeStyle = boss.telegraph > 0 ? '#ff5a1f' : '#d97b29';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + 26, y - 24); ctx.lineTo(x + 18, y - 48); ctx.lineTo(x + 8, y - 58);
  ctx.moveTo(x + 18, y - 48); ctx.lineTo(x + 28, y - 56);
  ctx.moveTo(x + 34, y - 24); ctx.lineTo(x + 42, y - 48); ctx.lineTo(x + 52, y - 58);
  ctx.moveTo(x + 42, y - 48); ctx.lineTo(x + 32, y - 56);
  ctx.stroke();
  ctx.fillStyle = '#ff5a1f';
  ctx.beginPath(); ctx.arc(x + 8, y - 58, 3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 52, y - 58, 3, 0, Math.PI * 2); ctx.fill();
  // Ember eyes
  ctx.fillStyle = '#ff8c1a';
  ctx.beginPath(); ctx.arc(x + 34, y - 16, 2.5, 0, Math.PI * 2); ctx.fill();
  if (boss.telegraph > 0) {
    ctx.strokeStyle = 'rgba(255, 90, 31, 0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(x, y, 52, 0, Math.PI * 2); ctx.stroke();
  }
  // Boss HP bar
  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.fillRect(x - 40, y - 72, 80, 8);
  ctx.fillStyle = '#ff5a1f';
  ctx.fillRect(x - 39, y - 71, 78 * AV_clamp(boss.hp / boss.maxHp, 0, 1), 6);
}

// ---- weather overlay (rain / fog / ashfall / blizzard) -------------------

function AV_drawWeatherOverlay(ctx, world) {
  var w = world.weather;
  if (w === 'clear') return;
  var i, x, y;
  if (w === 'rain') {
    ctx.strokeStyle = 'rgba(160, 190, 230, 0.5)';
    ctx.lineWidth = 1.5;
    for (i = 0; i < 90; i++) {
      x = ((i * 137 + world.timePlayed * 700) % 1400) - 60;
      y = ((i * 211 + world.timePlayed * 900) % 820) - 50;
      ctx.beginPath();
      ctx.moveTo(x, y); ctx.lineTo(x - 8, y + 22);
      ctx.stroke();
    }
  } else if (w === 'fog') {
    ctx.fillStyle = 'rgba(200, 200, 210, 0.14)';
    ctx.fillRect(0, 0, AV_VIEW_W, AV_VIEW_H);
    ctx.fillStyle = 'rgba(220, 220, 230, 0.10)';
    for (i = 0; i < 5; i++) {
      ctx.fillRect(0, ((i * 160 + world.timePlayed * 12) % 800) - 40, AV_VIEW_W, 70);
    }
  } else if (w === 'ashfall') {
    for (i = 0; i < 60; i++) {
      x = (i * 173 + world.timePlayed * 30) % 1300;
      y = (i * 97 + world.timePlayed * 60) % 740;
      ctx.fillStyle = 'rgba(255, 140, 40, 0.75)';
      ctx.beginPath(); ctx.arc(x, y, 2.5, 0, Math.PI * 2); ctx.fill();
    }
  } else if (w === 'blizzard') {
    ctx.fillStyle = 'rgba(230, 240, 250, 0.16)';
    ctx.fillRect(0, 0, AV_VIEW_W, AV_VIEW_H);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.lineWidth = 2;
    for (i = 0; i < 120; i++) {
      x = ((i * 149 + world.timePlayed * 420) % 1400) - 60;
      y = ((i * 263 + world.timePlayed * 260) % 820) - 50;
      ctx.beginPath();
      ctx.moveTo(x, y); ctx.lineTo(x - 6, y + 10);
      ctx.stroke();
    }
  }
}
