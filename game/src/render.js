// Emberwood: the renderer. One clear job: turn the world into a picture —
// the autumn forest, its creatures, the firelight, and the weather — in
// one hand-drawn canvas style. It never changes the rules, only shows them.
'use strict';

var EW_LIGHT_CANVAS = null;

/** Camera: follow the player, clamped to the Hollow's edges. */
function ewCamera(world) {
  return {
    x: ewClamp(world.player.x - EW_VIEW_W / 2, 0, EW_WORLD_W - EW_VIEW_W),
    y: ewClamp(world.player.y - EW_VIEW_H / 2, 0, EW_WORLD_H - EW_VIEW_H),
  };
}

/** Draw the whole world frame: ground, pond, nodes, buildings, creatures. */
function ewDrawWorld(ctx, world, camera) {
  var light = ewLightLevel(world);
  var t = world.time;
  ctx.save();
  ctx.translate(-camera.x, -camera.y);

  ewDrawGround(ctx, world, camera, light, t);
  ewDrawPond(ctx, world);

  // Painter's order: everything that stands on the ground, sorted by feet.
  var drawables = [];
  var i;
  for (i = 0; i < world.resources.length; i += 1) {
    var r = world.resources[i];
    if (r.alive) drawables.push({ y: r.y, kind: 'resource', item: r });
  }
  for (i = 0; i < world.structures.length; i += 1) {
    drawables.push({ y: world.structures[i].y, kind: 'structure', item: world.structures[i] });
  }
  for (i = 0; i < world.boars.length; i += 1) {
    drawables.push({ y: world.boars[i].y, kind: 'boar', item: world.boars[i] });
  }
  for (i = 0; i < world.wolves.length; i += 1) {
    drawables.push({ y: world.wolves[i].y, kind: 'wolf', item: world.wolves[i] });
  }
  drawables.push({ y: world.player.y, kind: 'player', item: world.player });
  drawables.sort(function (a, b) { return a.y - b.y; });
  for (i = 0; i < drawables.length; i += 1) {
    var d = drawables[i];
    if (d.kind === 'resource') ewDrawResource(ctx, d.item, world);
    else if (d.kind === 'structure') ewDrawStructure(ctx, d.item, world);
    else if (d.kind === 'boar') ewDrawBoar(ctx, d.item, world);
    else if (d.kind === 'wolf') ewDrawWolf(ctx, d.item, world);
    else ewDrawPlayer(ctx, world);
  }

  ewDrawParticles(ctx, world);
  ewDrawFloats(ctx, world);
  ctx.restore();

  // Light and weather sit above the world, in screen space.
  ewDrawLighting(ctx, world, camera, light);
  ewDrawWeather(ctx, world, camera, light, t);
}

function ewDrawGround(ctx, world, camera, light, t) {
  var g = ctx.createLinearGradient(0, camera.y, 0, camera.y + EW_VIEW_H);
  var dayTop = '#5d8a45', dayBottom = '#476b34';
  var nightTop = '#1d2f22', nightBottom = '#16241a';
  function mix(a, b, k) {
    var pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    var r = Math.round(((pa >> 16) & 255) * (1 - k) + ((pb >> 16) & 255) * k);
    var gg = Math.round(((pa >> 8) & 255) * (1 - k) + ((pb >> 8) & 255) * k);
    var bb = Math.round((pa & 255) * (1 - k) + (pb & 255) * k);
    return 'rgb(' + r + ',' + gg + ',' + bb + ')';
  }
  var k = 1 - light;
  g.addColorStop(0, mix(dayTop, nightTop, k));
  g.addColorStop(1, mix(dayBottom, nightBottom, k));
  ctx.fillStyle = g;
  ctx.fillRect(camera.x, camera.y, EW_VIEW_W, EW_VIEW_H);

  // Dusk warms the whole Hollow orange for a few minutes.
  if (ewIsDusk(world)) {
    var duskK = Math.sin(((t - EW_DAY_END) / (EW_DUSK_END - EW_DAY_END)) * Math.PI);
    ctx.fillStyle = 'rgba(214, 110, 48,' + (duskK * 0.16).toFixed(3) + ')';
    ctx.fillRect(camera.x, camera.y, EW_VIEW_W, EW_VIEW_H);
  }

  // Dirt patches.
  ctx.fillStyle = EW_COLORS.dirt;
  for (var i = 0; i < world.dirtPatches.length; i += 1) {
    var dp = world.dirtPatches[i];
    if (dp.x < camera.x - 150 || dp.x > camera.x + EW_VIEW_W + 150) continue;
    ctx.save();
    ctx.translate(dp.x, dp.y);
    ctx.rotate(dp.rot);
    ctx.beginPath();
    ctx.ellipse(0, 0, dp.rx, dp.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Grass tufts: two strokes each, swaying a little with the wind.
  ctx.strokeStyle = 'rgba(30, 70, 30, 0.55)';
  ctx.lineWidth = 1.6;
  var sway = Math.sin(t * 1.4) * 1.5;
  for (var j = 0; j < world.grassTufts.length; j += 1) {
    var gt = world.grassTufts[j];
    if (gt.x < camera.x - 20 || gt.x > camera.x + EW_VIEW_W + 20) continue;
    if (gt.y < camera.y - 20 || gt.y > camera.y + EW_VIEW_H + 20) continue;
    ctx.beginPath();
    ctx.moveTo(gt.x, gt.y);
    ctx.lineTo(gt.x - 3 + sway, gt.y - gt.tall);
    ctx.moveTo(gt.x + 3, gt.y);
    ctx.lineTo(gt.x + 5 + sway, gt.y - gt.tall * 0.8);
    ctx.stroke();
  }
  // The world's edge: a dark treeline hems the Hollow in.
  ctx.strokeStyle = 'rgba(20, 45, 22, 0.9)';
  ctx.lineWidth = 26;
  ctx.strokeRect(13, 13, EW_WORLD_W - 26, EW_WORLD_H - 26);
}

function ewDrawPond(ctx, world) {
  var pond = world.pond;
  ctx.fillStyle = EW_COLORS.pondDeep;
  ctx.beginPath();
  ctx.ellipse(pond.x, pond.y, pond.rx, pond.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = EW_COLORS.pond;
  ctx.beginPath();
  ctx.ellipse(pond.x, pond.y, pond.rx - 14, pond.ry - 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(pond.x - 30, pond.y - 18, 60, 16, -0.3, 0.2, 2.4);
  ctx.stroke();
  // Reeds at the pond's edge.
  ctx.strokeStyle = '#3a6b2f';
  ctx.lineWidth = 2;
  for (var i = 0; i < 9; i += 1) {
    var a = (i / 9) * Math.PI * 2;
    var rx = pond.x + Math.cos(a) * (pond.rx - 4);
    var ry = pond.y + Math.sin(a) * (pond.ry - 4);
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx + 4, ry - 16);
    ctx.stroke();
  }
}

function ewDrawResource(ctx, r, world) {
  var bob = Math.sin(world.time * 2 + r.phase) * 1.5;
  if (r.kind === 'tree') {
    var h = 74;
    ctx.fillStyle = EW_COLORS.trunk;
    ctx.fillRect(r.x - 5, r.y - 26, 10, 26);
    var tiers = [[-30, 30], [-24, 24], [-17, 18]];
    var colors = [EW_COLORS.pineDark, EW_COLORS.pine, EW_COLORS.pineLight];
    for (var i = 0; i < 3; i += 1) {
      ctx.fillStyle = colors[i];
      ctx.beginPath();
      ctx.moveTo(r.x - tiers[i][1], r.y - 22 - i * 18);
      ctx.lineTo(r.x, r.y - 22 - i * 18 - 26);
      ctx.lineTo(r.x + tiers[i][1], r.y - 22 - i * 18);
      ctx.closePath();
      ctx.fill();
    }
    // Amber leaves caught in the branches.
    ctx.fillStyle = EW_COLORS.leafAmber;
    ctx.beginPath();
    ctx.arc(r.x - 14, r.y - 52, 3, 0, Math.PI * 2);
    ctx.arc(r.x + 12, r.y - 38, 3, 0, Math.PI * 2);
    ctx.fill();
    if (r.hp < r.maxHp) ewDrawHpPips(ctx, r.x, r.y - h - 6, r.hp, r.maxHp);
  } else if (r.kind === 'rock') {
    ctx.fillStyle = EW_COLORS.rockDark;
    ctx.beginPath();
    ctx.moveTo(r.x - 20, r.y);
    ctx.lineTo(r.x - 12, r.y - 22);
    ctx.lineTo(r.x + 8, r.y - 26);
    ctx.lineTo(r.x + 20, r.y - 6);
    ctx.lineTo(r.x + 14, r.y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = EW_COLORS.rock;
    ctx.beginPath();
    ctx.moveTo(r.x - 12, r.y - 20);
    ctx.lineTo(r.x + 8, r.y - 24);
    ctx.lineTo(r.x + 16, r.y - 8);
    ctx.lineTo(r.x - 8, r.y - 4);
    ctx.closePath();
    ctx.fill();
    if (r.hp < r.maxHp) ewDrawHpPips(ctx, r.x, r.y - 34, r.hp, r.maxHp);
  } else if (r.kind === 'bush') {
    ctx.fillStyle = '#2f6b2a';
    ctx.beginPath();
    ctx.arc(r.x - 12, r.y - 6, 12, 0, Math.PI * 2);
    ctx.arc(r.x + 10, r.y - 8, 13, 0, Math.PI * 2);
    ctx.arc(r.x, r.y - 16, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = EW_COLORS.berry;
    for (var b = 0; b < 5; b += 1) {
      var ba = r.phase + b * 1.3;
      ctx.beginPath();
      ctx.arc(r.x + Math.cos(ba) * 11, r.y - 10 + Math.sin(ba) * 7 + bob * 0.3, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    if (r.hp < r.maxHp) ewDrawHpPips(ctx, r.x, r.y - 32, r.hp, r.maxHp);
  } else if (r.kind === 'mushroom') {
    for (var m = 0; m < 3; m += 1) {
      var mx = r.x - 10 + m * 10;
      ctx.fillStyle = '#e8dcc0';
      ctx.fillRect(mx - 2, r.y - 8, 4, 8);
      ctx.fillStyle = EW_COLORS.mushroomCap;
      ctx.beginPath();
      ctx.arc(mx, r.y - 8, 7, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#f5ead0';
      ctx.fillRect(mx - 3, r.y - 10, 2, 2);
      ctx.fillRect(mx + 2, r.y - 11, 2, 2);
    }
  } else if (r.kind === 'fern') {
    ctx.strokeStyle = '#4d8a3f';
    ctx.lineWidth = 2;
    for (var f = 0; f < 5; f += 1) {
      var fa = -0.9 + f * 0.45;
      ctx.beginPath();
      ctx.moveTo(r.x, r.y);
      ctx.quadraticCurveTo(r.x + Math.sin(fa) * 8, r.y - 12, r.x + Math.sin(fa) * 18, r.y - 22 - Math.abs(f - 2) * -2);
      ctx.stroke();
    }
  }
}

function ewDrawHpPips(ctx, x, y, hp, maxHp) {
  for (var i = 0; i < maxHp; i += 1) {
    ctx.fillStyle = i < hp ? '#ffd76a' : 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.arc(x - (maxHp - 1) * 5 + i * 10, y, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function ewDrawStructure(ctx, s, world) {
  if (s.kind === 'campfire') {
    // Stone ring.
    ctx.fillStyle = EW_COLORS.rock;
    for (var i = 0; i < 7; i += 1) {
      var a = (i / 7) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(s.x + Math.cos(a) * 20, s.y + Math.sin(a) * 9, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Crossed logs.
    ctx.strokeStyle = EW_COLORS.trunk;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(s.x - 12, s.y + 4);
    ctx.lineTo(s.x + 12, s.y - 4);
    ctx.moveTo(s.x + 12, s.y + 4);
    ctx.lineTo(s.x - 12, s.y - 4);
    ctx.stroke();
    // Flame: three flickering tongues.
    var flick = Math.sin(world.time * 9 + s.phase) * 2 + Math.sin(world.time * 23 + s.phase * 2) * 1.2;
    var flames = [
      { h: 30 + flick, w: 12, color: EW_COLORS.fireEdge },
      { h: 22 + flick * 0.8, w: 9, color: EW_COLORS.fireMid },
      { h: 14 + flick * 0.6, w: 6, color: EW_COLORS.fireCore },
    ];
    for (var f = 0; f < 3; f += 1) {
      var fl = flames[f];
      ctx.fillStyle = fl.color;
      ctx.beginPath();
      ctx.moveTo(s.x - fl.w, s.y - 4);
      ctx.quadraticCurveTo(s.x - fl.w * 0.6, s.y - fl.h * 0.7, s.x + flick * 0.5, s.y - fl.h);
      ctx.quadraticCurveTo(s.x + fl.w * 0.6, s.y - fl.h * 0.7, s.x + fl.w, s.y - 4);
      ctx.closePath();
      ctx.fill();
    }
  } else if (s.kind === 'shelter') {
    // Lean-to: an A-frame of poles under a thatch of amber leaves.
    ctx.strokeStyle = EW_COLORS.trunk;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(s.x - 30, s.y + 6);
    ctx.lineTo(s.x, s.y - 34);
    ctx.lineTo(s.x + 30, s.y + 6);
    ctx.moveTo(s.x - 18, s.y + 6);
    ctx.lineTo(s.x - 6, s.y - 20);
    ctx.moveTo(s.x + 18, s.y + 6);
    ctx.lineTo(s.x + 6, s.y - 20);
    ctx.stroke();
    ctx.fillStyle = EW_COLORS.leafAmber;
    ctx.beginPath();
    ctx.moveTo(s.x - 34, s.y - 2);
    ctx.lineTo(s.x, s.y - 40);
    ctx.lineTo(s.x + 34, s.y - 2);
    ctx.lineTo(s.x + 22, s.y - 2);
    ctx.lineTo(s.x, s.y - 30);
    ctx.lineTo(s.x - 22, s.y - 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = EW_COLORS.leafRed;
    ctx.beginPath();
    ctx.moveTo(s.x - 20, s.y - 12);
    ctx.lineTo(s.x, s.y - 34);
    ctx.lineTo(s.x + 20, s.y - 12);
    ctx.closePath();
    ctx.fill();
    // A bedroll inside, where the healing happens.
    ctx.fillStyle = '#7a5a38';
    ctx.fillRect(s.x - 14, s.y + 2, 28, 6);
  }
}

function ewDrawWolf(ctx, w, world) {
  var bob = Math.abs(Math.sin(w.walkPhase)) * 2;
  var size = w.alpha ? 1.35 : 1;
  ctx.save();
  ctx.translate(w.x, w.y - bob);
  ctx.scale(size, size);
  var dir = world.player.x >= w.x ? 1 : -1;
  ctx.scale(dir, 1);
  // Tail, body, head, ears — one grey shape with a darker back.
  ctx.fillStyle = w.alpha ? EW_COLORS.alpha : EW_COLORS.wolf;
  ctx.beginPath();
  ctx.moveTo(-16, -6);
  ctx.quadraticCurveTo(-26, -12, -24, -2);
  ctx.quadraticCurveTo(-20, 2, -14, 0);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, -8, 17, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = w.alpha ? '#3a3a44' : EW_COLORS.wolfDark;
  ctx.beginPath();
  ctx.ellipse(-2, -12, 14, 5, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(15, -14, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(10, -20);
  ctx.lineTo(13, -27);
  ctx.lineTo(17, -20);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(16, -20);
  ctx.lineTo(20, -27);
  ctx.lineTo(23, -19);
  ctx.closePath();
  ctx.fill();
  // Snout and legs.
  ctx.fillStyle = w.alpha ? EW_COLORS.alpha : EW_COLORS.wolf;
  ctx.beginPath();
  ctx.moveTo(20, -16);
  ctx.lineTo(28, -12);
  ctx.lineTo(20, -9);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = w.alpha ? EW_COLORS.alpha : EW_COLORS.wolf;
  ctx.lineWidth = 3;
  var step = Math.sin(w.walkPhase) * 4;
  ctx.beginPath();
  ctx.moveTo(-10, -2);
  ctx.lineTo(-10 + step, 6);
  ctx.moveTo(8, -2);
  ctx.lineTo(8 - step, 6);
  ctx.stroke();
  // Eyes glow — amber for the pack, red for the alpha.
  ctx.fillStyle = w.alpha ? '#ff4a3c' : '#ffd76a';
  ctx.beginPath();
  ctx.arc(16, -16, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (w.state === 'lunge') {
    ctx.fillStyle = '#ff4a3c';
    ctx.font = 'bold 13px Trebuchet MS, Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', w.x, w.y - 34);
  }
}

function ewDrawBoar(ctx, b, world) {
  var bob = Math.abs(Math.sin(b.walkPhase)) * 1.5;
  ctx.save();
  ctx.translate(b.x, b.y - bob);
  ctx.scale(b.dirX, 1);
  ctx.fillStyle = EW_COLORS.boar;
  ctx.beginPath();
  ctx.ellipse(0, -8, 18, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(17, -12, 9, 0, Math.PI * 2);
  ctx.fill();
  // Bristled back and snout.
  ctx.strokeStyle = '#4a3421';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-14, -16);
  ctx.lineTo(-8, -24);
  ctx.lineTo(-2, -17);
  ctx.lineTo(4, -24);
  ctx.lineTo(10, -17);
  ctx.stroke();
  ctx.fillStyle = '#8a6a48';
  ctx.beginPath();
  ctx.ellipse(25, -10, 4, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  // Tusks.
  ctx.strokeStyle = '#f5ead0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(22, -6);
  ctx.quadraticCurveTo(27, -10, 26, -14);
  ctx.stroke();
  ctx.strokeStyle = EW_COLORS.boar;
  ctx.lineWidth = 3;
  var step = Math.sin(b.walkPhase) * 3;
  ctx.beginPath();
  ctx.moveTo(-10, 0);
  ctx.lineTo(-10 + step, 8);
  ctx.moveTo(9, 0);
  ctx.lineTo(9 - step, 8);
  ctx.stroke();
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(18, -14, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (b.state === 'telegraph') {
    ctx.fillStyle = '#ff4a3c';
    ctx.font = 'bold 15px Trebuchet MS, Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', b.x, b.y - 36);
  }
}

function ewDrawPlayer(ctx, world) {
  var p = world.player;
  var bob = Math.abs(Math.sin(p.walkPhase)) * 2;
  var swing = p.swing > 0 ? Math.sin((1 - p.swing / EW_SWING_SECONDS) * Math.PI) : 0;
  ctx.save();
  ctx.translate(p.x, p.y - bob);
  // Hurt flash: a red ring.
  if (p.hurtFlash > 0) {
    ctx.strokeStyle = 'rgba(255, 74, 60,' + (p.hurtFlash * 1.4).toFixed(2) + ')';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -14, 24, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 13, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cloak.
  ctx.fillStyle = EW_COLORS.playerCloak;
  ctx.beginPath();
  ctx.moveTo(-11, 2);
  ctx.quadraticCurveTo(-13, -16, 0, -20);
  ctx.quadraticCurveTo(13, -16, 11, 2);
  ctx.closePath();
  ctx.fill();
  // Hood and face shadow.
  ctx.fillStyle = EW_COLORS.playerHood;
  ctx.beginPath();
  ctx.arc(0, -22, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2a1a10';
  ctx.beginPath();
  ctx.arc(p.dirX * 2, -21, 5.5, 0, Math.PI * 2);
  ctx.fill();
  // Eyes: two warm dots in the dark of the hood.
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath();
  ctx.arc(p.dirX * 2 - 2, -21, 1.2, 0, Math.PI * 2);
  ctx.arc(p.dirX * 2 + 2, -21, 1.2, 0, Math.PI * 2);
  ctx.fill();
  // The swing: an axe arc when gathering, a hand reaching otherwise.
  if (swing > 0) {
    ctx.save();
    ctx.rotate((p.dirX >= 0 ? 1 : -1) * swing * 1.2 - 0.6);
    ctx.strokeStyle = '#8a6a48';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(p.dirX * 10, -12);
    ctx.lineTo(p.dirX * 22, -22);
    ctx.stroke();
    if (p.axe) {
      ctx.fillStyle = '#b9b9c0';
      ctx.beginPath();
      ctx.moveTo(p.dirX * 22, -22);
      ctx.lineTo(p.dirX * 30, -18);
      ctx.lineTo(p.dirX * 24, -12);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
  // A lit torch in the off-hand at night.
  if (p.torch && ewLightLevel(world) < 0.6) {
    var flick = Math.sin(world.time * 11) * 1.5;
    ctx.fillStyle = EW_COLORS.fireMid;
    ctx.beginPath();
    ctx.arc(-p.dirX * 14, -16 + flick * 0.3, 4 + flick * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function ewDrawParticles(ctx, world) {
  for (var i = 0; i < world.particles.length; i += 1) {
    var p = world.particles[i];
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Fireflies drift through the dark.
  if (ewLightLevel(world) < 0.5) {
    for (var j = 0; j < world.fireflies.length; j += 1) {
      var f = world.fireflies[j];
      var glow = 0.4 + 0.6 * Math.abs(Math.sin(world.time * f.speed + f.phase));
      ctx.globalAlpha = glow * 0.9;
      ctx.fillStyle = '#d8f79a';
      ctx.beginPath();
      ctx.arc(f.x + Math.sin(world.time * 0.3 + f.phase) * 14, f.y + Math.cos(world.time * 0.23 + f.phase) * 10, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

function ewDrawFloats(ctx, world) {
  ctx.font = 'bold 14px Trebuchet MS, Verdana, sans-serif';
  ctx.textAlign = 'center';
  for (var i = 0; i < world.floats.length; i += 1) {
    var f = world.floats[i];
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life / 0.6));
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

/** Night darkness with holes of warm light punched around fires and torches. */
function ewDrawLighting(ctx, world, camera, light) {
  var darkness = (1 - light) * 0.86;
  if (darkness <= 0.01 && !ewIsDusk(world)) return;
  if (!EW_LIGHT_CANVAS) {
    EW_LIGHT_CANVAS = document.createElement('canvas');
    EW_LIGHT_CANVAS.width = EW_VIEW_W;
    EW_LIGHT_CANVAS.height = EW_VIEW_H;
  }
  var lc = EW_LIGHT_CANVAS.getContext('2d');
  lc.clearRect(0, 0, EW_VIEW_W, EW_VIEW_H);
  lc.fillStyle = 'rgba(8, 10, 32,' + darkness.toFixed(3) + ')';
  lc.fillRect(0, 0, EW_VIEW_W, EW_VIEW_H);
  lc.globalCompositeOperation = 'destination-out';
  function hole(wx, wy, radius, strength) {
    var sx = wx - camera.x, sy = wy - camera.y;
    var g = lc.createRadialGradient(sx, sy, 10, sx, sy, radius);
    g.addColorStop(0, 'rgba(0,0,0,' + strength + ')');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    lc.fillStyle = g;
    lc.beginPath();
    lc.arc(sx, sy, radius, 0, Math.PI * 2);
    lc.fill();
  }
  var rainDim = world.weather === 'rain' ? 0.85 : 1;
  for (var i = 0; i < world.structures.length; i += 1) {
    var s = world.structures[i];
    if (s.kind === 'campfire') hole(s.x, s.y, EW_CAMPFIRE_LIGHT * rainDim, 0.96);
  }
  var p = world.player;
  hole(p.x, p.y, EW_LANTERN_LIGHT, 0.55);
  if (p.torch) hole(p.x, p.y, EW_TORCH_LIGHT, 0.85);
  lc.globalCompositeOperation = 'source-over';
  ctx.drawImage(EW_LIGHT_CANVAS, 0, 0);
  // Warm fire glow on top of the dark, so the fire itself reads.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (var j = 0; j < world.structures.length; j += 1) {
    var s2 = world.structures[j];
    if (s2.kind !== 'campfire') continue;
    var sx = s2.x - camera.x, sy = s2.y - camera.y;
    var flick = 0.85 + Math.sin(world.time * 9 + s2.phase) * 0.08;
    var g2 = ctx.createRadialGradient(sx, sy, 4, sx, sy, 120 * flick);
    g2.addColorStop(0, 'rgba(255, 154, 60, 0.28)');
    g2.addColorStop(1, 'rgba(255, 154, 60, 0)');
    ctx.fillStyle = g2;
    ctx.beginPath();
    ctx.arc(sx, sy, 120 * flick, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Rain streaks, drifting fog, and the stars that only show at night. */
function ewDrawWeather(ctx, world, camera, light, t) {
  if (light < 0.4) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (var i = 0; i < 46; i += 1) {
      var sx = ((i * 173 + 311) % EW_WORLD_W) - camera.x * 0.2;
      var sy = ((i * 97 + 57) % EW_WORLD_H) - camera.y * 0.2;
      var tw = 0.5 + 0.5 * Math.sin(t * 0.7 + i * 2.4);
      if (tw < 0.3) continue;
      ctx.globalAlpha = tw * 0.8;
      ctx.fillRect(((sx % EW_VIEW_W) + EW_VIEW_W) % EW_VIEW_W, ((sy % EW_VIEW_H) + EW_VIEW_H) % EW_VIEW_H, 2, 2);
    }
    ctx.globalAlpha = 1;
    // Moon, high over the open ground between the clock and the score.
    ctx.fillStyle = '#f5ead0';
    ctx.beginPath();
    ctx.arc(EW_VIEW_W - 320, 92, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(8, 10, 32, 0.25)';
    ctx.beginPath();
    ctx.arc(EW_VIEW_W - 328, 86, 6, 0, Math.PI * 2);
    ctx.arc(EW_VIEW_W - 310, 100, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  if (world.weather === 'rain') {
    ctx.strokeStyle = 'rgba(174, 194, 224, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (var r = 0; r < 90; r += 1) {
      var rx = (r * 137 + t * 340) % (EW_VIEW_W + 40) - 20;
      var ry = (r * 89 + t * 620) % (EW_VIEW_H + 40) - 20;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 5, ry + 13);
    }
    ctx.stroke();
  }
  if (world.weather === 'fog') {
    for (var f = 0; f < 7; f += 1) {
      var fx = ((f * 331 + t * 12) % (EW_VIEW_W + 500)) - 250;
      var fy = (f * 173) % EW_VIEW_H;
      var fg = ctx.createRadialGradient(fx, fy, 10, fx, fy, 260);
      fg.addColorStop(0, 'rgba(210, 220, 210, 0.13)');
      fg.addColorStop(1, 'rgba(210, 220, 210, 0)');
      ctx.fillStyle = fg;
      ctx.fillRect(fx - 260, fy - 260, 520, 520);
    }
  }
  // A red vignette while the player is hurt.
  if (world.player.hurtFlash > 0) {
    var vg = ctx.createRadialGradient(EW_VIEW_W / 2, EW_VIEW_H / 2, EW_VIEW_H * 0.35, EW_VIEW_W / 2, EW_VIEW_H / 2, EW_VIEW_H * 0.75);
    vg.addColorStop(0, 'rgba(255, 40, 30, 0)');
    vg.addColorStop(1, 'rgba(255, 40, 30,' + (world.player.hurtFlash * 0.55).toFixed(3) + ')');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, EW_VIEW_W, EW_VIEW_H);
  }
}
