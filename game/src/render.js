'use strict';
/* Emberwood — canvas 2D rendering: world, creatures, lighting, overlays.
   Classic script, loaded after enemies.js. Uses ewLightLevel, ewIsNight,
   ewIsDusk, ewClockText, ewScore, ewMissionsDone, EW_ constants. */

function ewCamera(world) {
  var x = world.player.x - EW_VIEW_W / 2;
  var y = world.player.y - EW_VIEW_H / 2;
  return {
    x: ewClamp(x, 0, EW_WORLD_W - EW_VIEW_W),
    y: ewClamp(y, 0, EW_WORLD_H - EW_VIEW_H)
  };
}

function ewEllipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function ewPoly(ctx, pts) {
  var i;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fill();
}

function ewRenderGround(world, ctx) {
  var i, t, p;
  ctx.fillStyle = '#4a7a3d';
  ctx.fillRect(0, 0, EW_WORLD_W, EW_WORLD_H);
  for (i = 0; i < 46; i++) {
    var r = ewMulberry32(world.seed + i * 31 + 7);
    ctx.fillStyle = (i % 2 === 0) ? '#557f3a' : '#3f6d38';
    ctx.globalAlpha = 0.55;
    ewEllipse(ctx, ewRand(r, 0, EW_WORLD_W), ewRand(r, 0, EW_WORLD_H),
      ewRand(r, 120, 300), ewRand(r, 80, 190));
  }
  ctx.globalAlpha = 1;
  for (i = 0; i < world.dirtPatches.length; i++) {
    p = world.dirtPatches[i];
    ctx.fillStyle = '#7a5a38';
    ewEllipse(ctx, p.x, p.y, p.rx || p.r || 60, p.ry || p.r || 40);
    ctx.fillStyle = '#6b4e2f';
    ewEllipse(ctx, p.x + 8, p.y + 6, (p.rx || p.r || 60) * 0.6, (p.ry || p.r || 40) * 0.55);
  }
  for (i = 0; i < world.flowers.length; i++) {
    p = world.flowers[i];
    ctx.fillStyle = p.color || ((i % 3 === 0) ? '#e8a33d' : (i % 3 === 1) ? '#e8f5a8' : '#c98a2e');
    ewEllipse(ctx, p.x, p.y, 4, 4);
    ctx.fillStyle = '#fff3d0';
    ewEllipse(ctx, p.x - 1, p.y - 1, 1.6, 1.6);
  }
  ctx.strokeStyle = '#3c7340';
  ctx.lineWidth = 2;
  for (i = 0; i < world.grassTufts.length; i++) {
    t = world.grassTufts[i];
    ctx.beginPath();
    ctx.moveTo(t.x - 5, t.y);
    ctx.lineTo(t.x - 7, t.y - 11);
    ctx.moveTo(t.x, t.y);
    ctx.lineTo(t.x, t.y - 13);
    ctx.moveTo(t.x + 5, t.y);
    ctx.lineTo(t.x + 7, t.y - 10);
    ctx.stroke();
  }
}

function ewRenderPond(world, ctx) {
  var p = world.pond;
  if (!p) return;
  ctx.fillStyle = '#6b4e2f';
  ewEllipse(ctx, p.x, p.y, p.rx + 14, p.ry + 12);
  ctx.fillStyle = '#3f7d8c';
  ewEllipse(ctx, p.x, p.y, p.rx, p.ry);
  ctx.fillStyle = '#2f6470';
  ewEllipse(ctx, p.x - 20, p.y + 12, p.rx * 0.62, p.ry * 0.58);
  ctx.strokeStyle = 'rgba(255,243,208,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, p.rx * 0.7, p.ry * 0.62, 0, 0.4, 2.2);
  ctx.stroke();
}

function ewRenderNode(world, ctx, n) {
  var x = n.x, y = n.y, i;
  if (!n.alive) return;
  var chop = (n.hp < n.maxHp) ? 0.85 : 1;
  if (n.kind === 'tree') {
    ctx.fillStyle = '#5d4126';
    ctx.fillRect(x - 7, y - 6, 14, 26);
    ctx.fillStyle = '#2e5d33';
    ewPoly(ctx, [[x - 44 * chop, y - 4], [x, y - 78 * chop], [x + 44 * chop, y - 4]]);
    ctx.fillStyle = '#3c7340';
    ewPoly(ctx, [[x - 36 * chop, y - 34], [x, y - 100 * chop], [x + 36 * chop, y - 34]]);
    ctx.fillStyle = '#24492a';
    ewPoly(ctx, [[x - 27 * chop, y - 62], [x, y - 122 * chop], [x + 27 * chop, y - 62]]);
    ctx.fillStyle = '#c98a2e';
    ewEllipse(ctx, x - 18, y - 52, 5, 5);
    ewEllipse(ctx, x + 16, y - 40, 5, 5);
    ctx.fillStyle = '#a8542e';
    ewEllipse(ctx, x + 6, y - 74, 5, 5);
    ewEllipse(ctx, x - 8, y - 88, 4, 4);
  } else if (n.kind === 'rock') {
    ctx.fillStyle = '#6e6e75';
    ewPoly(ctx, [[x - 34, y + 14], [x - 26, y - 22], [x + 2, y - 34], [x + 30, y - 18], [x + 34, y + 14]]);
    ctx.fillStyle = '#8d8d94';
    ewPoly(ctx, [[x - 24, y + 10], [x - 18, y - 16], [x + 4, y - 26], [x + 22, y - 12], [x + 24, y + 10]]);
    ctx.fillStyle = '#b9b9c0';
    ewPoly(ctx, [[x - 12, y - 6], [x + 2, y - 20], [x + 14, y - 8], [x + 4, y + 2]]);
  } else if (n.kind === 'bush') {
    ctx.fillStyle = '#2e5d33';
    ewEllipse(ctx, x, y - 8, 36, 26);
    ctx.fillStyle = '#3c7340';
    ewEllipse(ctx, x - 10, y - 16, 24, 18);
    ewEllipse(ctx, x + 12, y - 12, 22, 16);
    ctx.fillStyle = '#c23b4e';
    for (i = 0; i < 6; i++) {
      var bx = x - 24 + (i % 3) * 22, by = y - 26 + Math.floor(i / 3) * 16;
      ewEllipse(ctx, bx, by, 5, 5);
    }
  } else if (n.kind === 'mushroom') {
    ctx.fillStyle = '#ffe9a8';
    ctx.fillRect(x - 5, y - 16, 10, 18);
    ctx.fillStyle = '#c65a3a';
    ctx.beginPath();
    ctx.arc(x, y - 14, 20, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff3d0';
    ewEllipse(ctx, x - 9, y - 22, 3, 3);
    ewEllipse(ctx, x + 8, y - 26, 3, 3);
    ewEllipse(ctx, x + 2, y - 18, 2.4, 2.4);
  } else if (n.kind === 'fern') {
    ctx.strokeStyle = '#3c7340';
    ctx.lineWidth = 4;
    for (i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + i * 10, y - 18, x + i * 15, y - 34 - Math.abs(i) * -2);
      ctx.stroke();
    }
    ctx.strokeStyle = '#7ec850';
    ctx.lineWidth = 2;
    for (i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + i * 8, y - 14, x + i * 12, y - 28);
      ctx.stroke();
    }
  } else if (n.kind === 'herb') {
    ctx.strokeStyle = '#7ec850';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x - 14, y); ctx.lineTo(x + 14, y);
    ctx.moveTo(x, y - 14); ctx.lineTo(x, y + 4);
    ctx.stroke();
    ctx.fillStyle = '#e8f5a8';
    ewEllipse(ctx, x - 10, y - 12, 4, 4);
    ewEllipse(ctx, x + 10, y - 12, 4, 4);
    ewEllipse(ctx, x, y - 18, 5, 5);
  }
}

function ewRenderStructure(world, ctx, s) {
  var i, x = s.x, y = s.y;
  if (s.kind === 'campfire') {
    var flick = Math.sin(world.elapsed * 9) * 0.12 + Math.sin(world.elapsed * 23) * 0.08;
    ctx.fillStyle = '#6e6e75';
    for (i = 0; i < 7; i++) {
      var a = (i / 7) * Math.PI * 2;
      ewEllipse(ctx, x + Math.cos(a) * 30, y + Math.sin(a) * 16, 8, 7);
    }
    ctx.strokeStyle = '#5d4126';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(x - 20, y + 6); ctx.lineTo(x + 20, y - 4);
    ctx.moveTo(x - 20, y - 4); ctx.lineTo(x + 20, y + 6);
    ctx.stroke();
    ctx.fillStyle = '#e85d26';
    ctx.beginPath();
    ctx.moveTo(x, y - 52 - flick * 30);
    ctx.quadraticCurveTo(x + 20, y - 18, x + 12, y + 2);
    ctx.quadraticCurveTo(x, y + 10, x - 12, y + 2);
    ctx.quadraticCurveTo(x - 20, y - 18, x, y - 52 - flick * 30);
    ctx.fill();
    ctx.fillStyle = '#ff9a3c';
    ctx.beginPath();
    ctx.moveTo(x, y - 40 - flick * 22);
    ctx.quadraticCurveTo(x + 13, y - 14, x + 8, y + 2);
    ctx.quadraticCurveTo(x, y + 8, x - 8, y + 2);
    ctx.quadraticCurveTo(x - 13, y - 14, x, y - 40 - flick * 22);
    ctx.fill();
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath();
    ctx.moveTo(x, y - 26 - flick * 14);
    ctx.quadraticCurveTo(x + 8, y - 10, x + 5, y + 2);
    ctx.quadraticCurveTo(x, y + 6, x - 5, y + 2);
    ctx.quadraticCurveTo(x - 8, y - 10, x, y - 26 - flick * 14);
    ctx.fill();
  } else if (s.kind === 'shelter') {
    ctx.fillStyle = '#5d4126';
    ewPoly(ctx, [[x - 52, y + 18], [x, y - 62], [x + 52, y + 18]]);
    ctx.fillStyle = '#3c7340';
    ewPoly(ctx, [[x - 44, y + 14], [x, y - 52], [x + 44, y + 14]]);
    ctx.strokeStyle = '#2e5d33';
    ctx.lineWidth = 5;
    for (i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * 18, y - 52 + Math.abs(i) * 14);
      ctx.lineTo(x + i * 22, y + 14);
      ctx.stroke();
    }
    ctx.fillStyle = '#3a2a4d';
    ewPoly(ctx, [[x - 34, y + 18], [x, y - 30], [x + 34, y + 18]]);
  } else if (s.kind === 'spikes') {
    ctx.fillStyle = '#5d4126';
    for (i = -2; i <= 2; i++) {
      var sx = x + i * 16;
      ewPoly(ctx, [[sx - 6, y + 10], [sx, y - 26 - Math.abs(i) * -3], [sx + 6, y + 10]]);
    }
    ctx.fillStyle = '#7a5a38';
    ewEllipse(ctx, x, y + 12, 40, 8);
  }
}

function ewRenderBoar(world, ctx, b) {
  var x = b.x, y = b.y, leg = Math.sin(b.walkPhase) * 6;
  var dir = (b.dirX < 0) ? -1 : 1;
  ctx.fillStyle = '#6e4f35';
  ewEllipse(ctx, x, y - 16, 34, 22);
  ewEllipse(ctx, x + dir * 30, y - 22, 15, 13);
  ctx.fillStyle = '#5d4126';
  ewEllipse(ctx, x + dir * 42, y - 20, 8, 6);
  ctx.fillStyle = '#fff3d0';
  ewPoly(ctx, [[x + dir * 34, y - 30], [x + dir * 40, y - 26], [x + dir * 34, y - 24]]);
  ctx.fillStyle = '#4a3826';
  ctx.fillRect(x - 24 + leg, y + 2, 8, 14);
  ctx.fillRect(x + 16 - leg, y + 2, 8, 14);
  ctx.fillRect(x - 8 - leg, y + 2, 8, 14);
  ctx.fillRect(x + 26 + leg, y + 2, 8, 14);
  ctx.fillStyle = '#4a3826';
  ewEllipse(ctx, x - dir * 34, y - 18, 6, 10);
  if (b.state === 'telegraph') {
    ctx.fillStyle = '#ff5a4a';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', x, y - 62);
  }
}

function ewRenderWolf(world, ctx, w) {
  var x = w.x, y = w.y, s = w.alpha ? 1.25 : 1;
  var leg = Math.sin(w.walkPhase) * 7;
  var dir = (world.player.x >= w.x) ? 1 : -1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir * s, s);
  ctx.fillStyle = w.alpha ? '#4a4a55' : '#7d838e';
  ewEllipse(ctx, 0, -18, 36, 20);
  ctx.fillStyle = w.alpha ? '#3a3a44' : '#5b606b';
  ewEllipse(ctx, -34, -26, 16, 9);
  ewPoly(ctx, [[26, -34], [32, -52], [40, -32]]);
  ewPoly(ctx, [[14, -36], [18, -52], [26, -34]]);
  ctx.fillStyle = w.alpha ? '#4a4a55' : '#7d838e';
  ctx.fillRect(-26 + leg, 0, 9, 16);
  ctx.fillRect(16 - leg, 0, 9, 16);
  ctx.fillRect(-8 - leg, 0, 9, 16);
  ctx.fillRect(28 + leg, 0, 9, 16);
  var eye = w.alpha ? '#ff3b30' : '#ffd76a';
  var glow = w.alpha ? 'rgba(255,59,48,0.55)' : 'rgba(255,215,106,0.55)';
  ctx.fillStyle = glow;
  ewEllipse(ctx, 34, -30, 9, 9);
  ewEllipse(ctx, 24, -30, 9, 9);
  ctx.fillStyle = eye;
  ewEllipse(ctx, 34, -30, 4, 4);
  ewEllipse(ctx, 24, -30, 4, 4);
  ctx.restore();
}

function ewRenderWisp(world, ctx, s) {
  var bob = Math.sin(s.phase) * 8;
  var x = s.x, y = s.y + bob;
  var g = ctx.createRadialGradient(x, y, 2, x, y, 52);
  g.addColorStop(0, 'rgba(191,239,255,0.95)');
  g.addColorStop(0.35, 'rgba(111,216,255,0.5)');
  g.addColorStop(1, 'rgba(111,216,255,0)');
  ctx.fillStyle = g;
  ewEllipse(ctx, x, y, 52, 52);
  ctx.fillStyle = 'rgba(111,216,255,0.35)';
  ewEllipse(ctx, x - Math.cos(s.phase) * 26, y - bob * 0.5 + 12, 12, 12);
  ewEllipse(ctx, x - Math.cos(s.phase) * 44, y + 20, 8, 8);
  ctx.fillStyle = '#ffffff';
  ewEllipse(ctx, x, y, 11, 11);
  ctx.fillStyle = '#bfefff';
  ewEllipse(ctx, x, y, 6, 6);
}

function ewRenderPlayer(world, ctx) {
  var p = world.player, x = p.x, y = p.y;
  var leg = p.movingToClick ? Math.sin(p.walkPhase) * 6 : 0;
  var bob = p.movingToClick ? Math.abs(Math.sin(p.walkPhase)) * -3 : 0;
  ctx.fillStyle = '#4a3826';
  ctx.fillRect(x - 18 + leg, y + 8, 10, 18);
  ctx.fillRect(x + 8 - leg, y + 8, 10, 18);
  ctx.fillStyle = '#7a4a2e';
  ewEllipse(ctx, x, y - 8 + bob, 27, 30);
  ctx.fillStyle = '#5d3620';
  ewEllipse(ctx, x, y - 34 + bob, 20, 20);
  ctx.fillStyle = '#e8b98a';
  ewEllipse(ctx, x + (p.dirX || 0) * 4, y - 32 + bob, 11, 12);
  ctx.fillStyle = '#5d3620';
  ctx.beginPath();
  ctx.arc(x, y - 38 + bob, 15, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd76a';
  ctx.fillRect(x - 13, y + 2 + bob, 26, 5);
  if (p.swing > 0 && p.swingTarget) {
    var t = p.swingTarget;
    var sa = Math.atan2(t.y - y, t.x - x);
    var prog = 1 - (p.swing / EW_SWING_SECONDS);
    var aa = sa - 1.1 + prog * 2.2;
    ctx.strokeStyle = 'rgba(255,243,208,0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y - 10, 52, aa - 0.3, aa + 0.3);
    ctx.stroke();
    ctx.strokeStyle = '#5d4126';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x, y - 10);
    ctx.lineTo(x + Math.cos(aa) * 52, y - 10 + Math.sin(aa) * 52);
    ctx.stroke();
    ctx.fillStyle = '#8d8d94';
    ewPoly(ctx, [
      [x + Math.cos(aa) * 52, y - 10 + Math.sin(aa) * 52],
      [x + Math.cos(aa + 0.5) * 62, y - 10 + Math.sin(aa + 0.5) * 62],
      [x + Math.cos(aa - 0.5) * 62, y - 10 + Math.sin(aa - 0.5) * 62]
    ]);
  } else if (p.axe) {
    ctx.strokeStyle = '#5d4126';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x + 20, y - 6);
    ctx.lineTo(x + 34, y - 30);
    ctx.stroke();
    ctx.fillStyle = '#8d8d94';
    ewEllipse(ctx, x + 36, y - 32, 8, 6);
  }
}

function ewRenderParticles(world, ctx) {
  var i, pt, f;
  for (i = 0; i < world.particles.length; i++) {
    pt = world.particles[i];
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ewEllipse(ctx, pt.x, pt.y, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (i = 0; i < world.floats.length; i++) {
    f = world.floats[i];
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.fillStyle = f.color || '#ffe9a8';
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function ewRenderFireflies(world, ctx) {
  var i, f;
  if (!ewIsNight(world)) return;
  for (i = 0; i < world.fireflies.length; i++) {
    f = world.fireflies[i];
    var fx = f.x + Math.sin(world.elapsed * 0.7 + i * 1.7) * 14;
    var fy = f.y + Math.cos(world.elapsed * 0.5 + i * 2.3) * 10;
    ctx.fillStyle = 'rgba(216,255,122,0.9)';
    ewEllipse(ctx, fx, fy, 3, 3);
    ctx.fillStyle = 'rgba(216,255,122,0.25)';
    ewEllipse(ctx, fx, fy, 8, 8);
  }
}

function ewLightGlow(ctx, x, y, radius, color) {
  var g = ctx.createRadialGradient(x, y, 8, x, y, radius);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(255,154,60,0)');
  ctx.fillStyle = g;
  ewEllipse(ctx, x, y, radius, radius);
}

function ewRender(world, ctx) {
  var cam = ewCamera(world);
  var i, s;
  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  ewRenderGround(world, ctx);
  ewRenderPond(world, ctx);
  for (i = 0; i < world.resources.length; i++) ewRenderNode(world, ctx, world.resources[i]);
  for (i = 0; i < world.structures.length; i++) ewRenderStructure(world, ctx, world.structures[i]);
  for (i = 0; i < world.boars.length; i++) ewRenderBoar(world, ctx, world.boars[i]);
  for (i = 0; i < world.wolves.length; i++) ewRenderWolf(world, ctx, world.wolves[i]);
  for (i = 0; i < world.wisps.length; i++) ewRenderWisp(world, ctx, world.wisps[i]);
  ewRenderPlayer(world, ctx);
  ewRenderParticles(world, ctx);
  ewRenderFireflies(world, ctx);
  ctx.restore();

  var light = ewLightLevel(world);
  var alpha = ewClamp((1 - light) / 0.8, 0, 1) * 0.80;
  if (alpha > 0.01) {
    ctx.fillStyle = 'rgba(11,16,38,' + alpha.toFixed(3) + ')';
    ctx.fillRect(0, 0, EW_VIEW_W, EW_VIEW_H);
  }
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (i = 0; i < world.structures.length; i++) {
    s = world.structures[i];
    if (s.kind === 'campfire') {
      ewLightGlow(ctx, s.x - cam.x, s.y - cam.y, EW_CAMPFIRE_LIGHT,
        'rgba(255,154,60,0.34)');
    }
  }
  if (world.player.torch) {
    ewLightGlow(ctx, world.player.x - cam.x, world.player.y - cam.y,
      EW_TORCH_LIGHT, 'rgba(255,190,90,0.30)');
  }
  for (i = 0; i < world.wisps.length; i++) {
    s = world.wisps[i];
    ewLightGlow(ctx, s.x - cam.x, s.y - cam.y, 70, 'rgba(111,216,255,0.22)');
  }
  ctx.restore();

  if (ewIsNight(world) || ewIsDusk(world)) {
    var mx = EW_VIEW_W - 150, my = 92;
    ctx.fillStyle = '#f5edd0';
    ewEllipse(ctx, mx, my, 34, 34);
    ctx.fillStyle = '#ddd2ae';
    ewEllipse(ctx, mx - 10, my - 6, 7, 7);
    ewEllipse(ctx, mx + 8, my + 10, 5, 5);
    ewEllipse(ctx, mx + 12, my - 12, 4, 4);
  }

  if (world.weather === 'rain') {
    ctx.strokeStyle = 'rgba(190,210,235,0.5)';
    ctx.lineWidth = 2;
    var r;
    for (r = 0; r < 90; r++) {
      var rx = ((r * 137 + world.elapsed * 420) % (EW_VIEW_W + 60)) - 30;
      var ry = (r * 89 + world.elapsed * 640) % (EW_VIEW_H + 40);
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 9, ry + 22);
      ctx.stroke();
    }
  }
  if (world.weather === 'fog') {
    var k;
    for (k = 0; k < 7; k++) {
      var fx2 = ((k * 271 + world.elapsed * 12) % (EW_VIEW_W + 320)) - 160;
      var fy2 = 90 + ((k * 173) % 480);
      var fg = ctx.createRadialGradient(fx2, fy2, 10, fx2, fy2, 190);
      fg.addColorStop(0, 'rgba(220,228,235,0.16)');
      fg.addColorStop(1, 'rgba(220,228,235,0)');
      ctx.fillStyle = fg;
      ewEllipse(ctx, fx2, fy2, 190, 190);
    }
  }

  if (world.player.hurtFlash > 0) {
    ctx.strokeStyle = 'rgba(255,40,30,' + (world.player.hurtFlash * 1.6).toFixed(3) + ')';
    ctx.lineWidth = 26;
    ctx.strokeRect(0, 0, EW_VIEW_W, EW_VIEW_H);
  }
}

function ewRenderPanel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(20,16,10,0.82)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = '#e8a33d';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function ewRenderStatsBox(world, ctx, cx, y) {
  var w = 460, x = cx - w / 2, h = 300;
  var days = world.victory ? EW_GOAL_DAY : Math.max(0, world.day - 1);
  var mm = Math.floor(world.elapsed / 60);
  var ss = Math.floor(world.elapsed % 60);
  var time = (mm < 10 ? '0' : '') + mm + ':' + (ss < 10 ? '0' : '') + ss;
  ewRenderPanel(ctx, x, y, w, h);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 19px system-ui, sans-serif';
  var rows = [
    ['Score', '' + ewScore(world)],
    ['Days survived', days + '  (goal: Day ' + EW_GOAL_DAY + ')'],
    ['Resources gathered', '' + world.gathered],
    ['Things crafted', '' + world.craftedCount],
    ['Meals cooked', '' + world.mealsCooked],
    ['Wolves faced down', '' + world.wolvesRepelled],
    ['Wisps banished', '' + world.wispsBanished],
    ['Missions done', ewMissionsDone(world) + ' / 3'],
    ['Boar charges dodged', '' + world.boarsDodged],
    ['Time in the Hollow', time]
  ];
  var i;
  for (i = 0; i < rows.length; i++) {
    var ry = y + 32 + i * 27;
    ctx.fillStyle = '#c9b48a';
    ctx.fillText(rows[i][0], x + 22, ry);
    ctx.fillStyle = '#fff3d0';
    ctx.textAlign = 'right';
    ctx.fillText(rows[i][1], x + w - 22, ry);
    ctx.textAlign = 'left';
  }
}

function ewRenderTitle(world, ctx) {
  ewRenderPanel(ctx, 290, 92, 700, 536);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e8a33d';
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.fillText('EMBERWOOD', 640, 168);
  ctx.fillStyle = '#fff3d0';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('— Survive the Hollow —', 640, 208);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillText('You are Wren, a forager lost in an autumn wood.', 640, 258);
  ctx.fillText('Gather wood, stone and food by day.', 640, 288);
  ctx.fillText('Build a campfire before dark — and keep', 640, 318);
  ctx.fillText('the gloomwolves out of the firelight.', 640, 348);
  ctx.fillStyle = '#e8a33d';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('Survive to the dawn of Day 5  ·  3 missions  ·  7 crafts', 640, 398);
  ctx.fillStyle = '#c9b48a';
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText('WASD / arrows — move   ·   Click — walk / gather   ·   E — gather', 640, 448);
  ctx.fillText('Q — eat   ·   1–7 — craft   ·   C — crafting book   ·   P — pause   ·   M — sound', 640, 476);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 22px system-ui, sans-serif';
  var blink = (Math.floor(world.elapsed * 2) % 2 === 0);
  if (blink) ctx.fillText('Press Enter or click to begin', 640, 540);
  ctx.textAlign = 'left';
}

function ewRenderGameOver(world, ctx) {
  ctx.fillStyle = 'rgba(11,16,38,0.62)';
  ctx.fillRect(0, 0, EW_VIEW_W, EW_VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff6a4a';
  ctx.font = 'bold 46px system-ui, sans-serif';
  ctx.fillText('THE HOLLOW CLAIMS YOU', 640, 92);
  ctx.fillStyle = '#fff3d0';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(world.overReason || '', 640, 130);
  ewRenderStatsBox(world, ctx, 640, 158);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.fillText('— Press R or click to wander again —', 640, 512);
  ctx.textAlign = 'left';
}

function ewRenderVictory(world, ctx) {
  ctx.fillStyle = 'rgba(20,32,18,0.66)';
  ctx.fillRect(0, 0, EW_VIEW_W, EW_VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 46px system-ui, sans-serif';
  ctx.fillText('MASTER OF THE HOLLOW', 640, 92);
  ctx.fillStyle = '#fff3d0';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(world.overReason || 'Five dawns survived.', 640, 130);
  ewRenderStatsBox(world, ctx, 640, 158);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.fillText('— Press R to wander again —', 640, 512);
  ctx.textAlign = 'left';
}
