// Pseudo-3D road renderer: project segment strips from the camera,
// paint grass, kerbs, asphalt, lane lines, the dirt shortcut, boost pads
// and the start gantry, then draw everything standing on the road
// back-to-front so nearer karts overlap farther ones.
'use strict';
function project(p, cameraX, cameraY, cameraZ) {
  p.camera.x = p.world.x - cameraX;
  p.camera.y = p.world.y - cameraY;
  p.camera.z = p.world.z - cameraZ;
  p.screen.scale = G.CAM_DEPTH / Math.max(1, p.camera.z);
  p.screen.x = Math.round(G.W / 2 + p.screen.scale * p.camera.x * G.W / 2);
  p.screen.y = Math.round(G.H / 2 - p.screen.scale * p.camera.y * G.H / 2);
  p.screen.w = Math.round(p.screen.scale * G.ROAD_W * G.W / 2);
}
function polygon(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4);
  ctx.closePath(); ctx.fill();
}
const ROAD_COLORS = {
  light: { road: '#5b5f73', grass: '#3fae5a', sand: '#f2c879', kerb: '#f4f6ff', lane: '#ffe97a' },
  dark: { road: '#53576b', grass: '#37994f', sand: '#e8b968', kerb: '#e33f2e', lane: null },
};
function renderRoad(ctx) {
  const player = G.player;
  const cameraZ = ((G.cameraZ % G.trackLength) + G.trackLength) % G.trackLength;
  const baseSegment = findSegment(cameraZ);
  const basePercent = (cameraZ % G.SEG) / G.SEG;
  const playerSegment = findSegment(player.z);
  const playerPercent = ((player.z % G.SEG) + G.SEG) % G.SEG / G.SEG;
  const playerY = lerp(playerSegment.p1.world.y, playerSegment.p2.world.y, playerPercent);
  const cameraY = G.CAM_H + playerY;
  const cameraX = player.offset * G.ROAD_W;

  drawBackdrop(ctx, backdropShift(baseSegment, basePercent));

  let maxy = G.H;
  let x = 0;
  let dx = -(baseSegment.curve * basePercent);
  const drawn = [];
  for (let n = 0; n < G.DRAW; n++) {
    const seg = G.segments[(baseSegment.index + n) % G.segments.length];
    const looped = seg.index < baseSegment.index;
    seg.fog = Math.pow(n / G.DRAW, 2) * 0.82;
    seg.clip = maxy;
    const camZ = cameraZ - (looped ? G.trackLength : 0);
    project(seg.p1, cameraX - x, cameraY, camZ);
    project(seg.p2, cameraX - x - dx, cameraY, camZ);
    x += dx;
    dx += seg.curve;
    seg.render = {
      x1: seg.p1.screen.x, y1: seg.p1.screen.y, w1: seg.p1.screen.w, s1: seg.p1.screen.scale,
      x2: seg.p2.screen.x, y2: seg.p2.screen.y, w2: seg.p2.screen.w, s2: seg.p2.screen.scale,
      clip: maxy,
    };
    if (seg.p1.camera.z <= G.CAM_DEPTH || seg.p2.screen.y >= seg.p1.screen.y || seg.p2.screen.y >= maxy) {
      continue;
    }
    drawSegmentStrip(ctx, seg);
    maxy = seg.p1.screen.y;
    drawn.push(seg);
  }
  // Entities back-to-front.
  for (let n = drawn.length - 1; n >= 0; n--) {
    const seg = drawn[n];
    drawSegmentEntities(ctx, seg);
  }
  drawPlayerKart(ctx);
  if (player.boostT > 0 || player.invincibleT > 0) drawSpeedLines(ctx);
}
// Parallax shift for the backdrop, from the curves ahead.
function backdropShift(baseSegment, basePercent) {
  let shift = 0, dx = -(baseSegment.curve * basePercent);
  for (let n = 0; n < 40; n++) {
    const seg = G.segments[(baseSegment.index + n) % G.segments.length];
    shift += dx * 0.55;
    dx += seg.curve * 0.55;
  }
  return clamp(shift, -420, 420);
}
function drawSegmentStrip(ctx, seg) {
  const c = Math.floor(seg.index / G.RUMBLE) % 2 === 0 ? ROAD_COLORS.light : ROAD_COLORS.dark;
  const r = seg.render;
  const x1 = r.x1, y1 = r.y1, w1 = r.w1, x2 = r.x2, y2 = r.y2, w2 = r.w2;
  // Ground: grass to the horizon line of this strip, sand shoulder band.
  ctx.fillStyle = c.grass;
  ctx.fillRect(0, y2, G.W, y1 - y2);
  polygon(ctx, x1 - w1 * 1.30, y1, x1 + w1 * 1.30, y1, x2 + w2 * 1.30, y2, x2 - w2 * 1.30, y2, c.sand);
  // Dirt shortcut strip on the outside of the east bend.
  if (seg.shortcut) {
    polygon(ctx, x1 + w1 * 1.02, y1, x1 + w1 * 2.42, y1, x2 + w2 * 2.42, y2, x2 + w2 * 1.02, y2,
      Math.floor(seg.index / G.RUMBLE) % 2 === 0 ? '#b07a45' : '#9c6a3a');
    // Tyre tracks in the dirt.
    polygon(ctx, x1 + w1 * 1.45, y1, x1 + w1 * 1.62, y1, x2 + w2 * 1.62, y2, x2 + w2 * 1.45, y2, 'rgba(90,55,25,0.55)');
    polygon(ctx, x1 + w1 * 1.95, y1, x1 + w1 * 2.12, y1, x2 + w2 * 2.12, y2, x2 + w2 * 1.95, y2, 'rgba(90,55,25,0.55)');
  }
  // Kerbs.
  const k1 = w1 * 0.14, k2 = w2 * 0.14;
  polygon(ctx, x1 - w1 - k1, y1, x1 - w1, y1, x2 - w2, y2, x2 - w2 - k2, y2, c.kerb);
  polygon(ctx, x1 + w1 + k1, y1, x1 + w1, y1, x2 + w2, y2, x2 + w2 + k2, y2, c.kerb);
  // Asphalt.
  polygon(ctx, x1 - w1, y1, x1 + w1, y1, x2 + w2, y2, x2 - w2, y2, c.road);
  // Start/finish chequer band on segment 0.
  if (seg.index === 0) {
    const cells = 8;
    for (let i = 0; i < cells; i++) {
      const fx1 = x1 - w1 + (2 * w1 * i) / cells, fx2 = x1 - w1 + (2 * w1 * (i + 1)) / cells;
      const gx1 = x2 - w2 + (2 * w2 * i) / cells, gx2 = x2 - w2 + (2 * w2 * (i + 1)) / cells;
      polygon(ctx, fx1, y1, fx2, y1, gx2, y2, gx1, y2, i % 2 === 0 ? '#ffffff' : '#17171f');
    }
  }
  // Lane lines.
  if (c.lane) {
    for (const laneX of [-0.34, 0.34]) {
      const lw1 = w1 * 0.022, lw2 = w2 * 0.022;
      polygon(ctx, x1 + w1 * laneX - lw1, y1, x1 + w1 * laneX + lw1, y1,
        x2 + w2 * laneX + lw2, y2, x2 + w2 * laneX - lw2, y2, c.lane);
    }
  }
  // Boost pad chevrons.
  for (const pad of G.boostPads) {
    if (seg.index >= pad.seg && seg.index <= pad.seg + 2) drawBoostPad(ctx, seg, pad.offset);
  }
  // Sunset fog toward the horizon.
  if (seg.fog > 0.02) {
    ctx.fillStyle = 'rgba(255,150,90,' + seg.fog.toFixed(3) + ')';
    ctx.fillRect(0, y2, G.W, y1 - y2);
  }
}
function drawBoostPad(ctx, seg, offset) {
  const r = seg.render;
  const cx1 = r.x1 + r.w1 * offset, cx2 = r.x2 + r.w2 * offset;
  const pw1 = r.w1 * 0.42, pw2 = r.w2 * 0.42;
  ctx.fillStyle = '#ff8a2e';
  polygon(ctx, cx1 - pw1, r.y1, cx1 + pw1, r.y1, cx2 + pw2, r.y2, cx2 - pw2, r.y2, '#ff8a2e');
  ctx.fillStyle = '#fff3b0';
  const midY1 = lerp(r.y1, r.y2, 0.45);
  polygon(ctx, cx1 - pw1 * 0.72, midY1, cx1, lerp(r.y1, r.y2, 0.92), cx1 + pw1 * 0.72, midY1,
    cx1, lerp(r.y1, r.y2, 0.18), '#fff3b0');
}
// Screen position of anything standing at absolute distance z, lateral
// offset. Returns null when behind the camera or beyond the draw range.
function screenPosAt(z, offset) {
  const dz = z - G.cameraZ;
  if (dz < 60 || dz > G.DRAW * G.SEG) return null;
  const seg = findSegment(z);
  if (!seg.render) return null;
  const pct = (((z % G.SEG) + G.SEG) % G.SEG) / G.SEG;
  const r = seg.render;
  const scale = lerp(r.s1, r.s2, pct);
  const roadX = lerp(r.x1, r.x2, pct);
  const roadW = lerp(r.w1, r.w2, pct);
  return {
    x: roadX + scale * offset * G.ROAD_W * G.W / 2,
    y: lerp(r.y1, r.y2, pct),
    scale: scale,
    roadW: roadW,
    clip: r.clip,
  };
}
function drawSegmentEntities(ctx, seg) {
  const r = seg.render;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, G.W, r.clip);
  ctx.clip();
  // Scenery sprites.
  for (const sprite of seg.sprites) {
    const sx = r.x1 + r.s1 * sprite.offset * G.ROAD_W * G.W / 2;
    const heights = { palm: 1500, lamp: 1250, stand: 1350, billboard: 1150, cone: 260, rock: 520, 'sign-shortcut': 1000, 'sign-drift': 1000, 'sign-items': 1000 };
    const worldH = heights[sprite.type] || 1300;
    const h = r.s1 * worldH * G.W / 2;
    if (h > 4 && h < 660) drawSprite(ctx, sprite, sx, r.y1, h);
  }
  // Start gantry over segment 0.
  if (seg.index === 0) drawGantry(ctx, seg);
  // Item boxes on this segment.
  for (const row of G.itemRows) {
    if (row.seg !== seg.index) continue;
    for (const box of row.boxes) {
      if (!box.active) continue;
      const bx = r.x1 + r.s1 * box.offset * G.ROAD_W * G.W / 2;
      const s = r.s1 * 540 * G.W / 2;
      if (s > 5 && s < 210) drawItemBox(ctx, bx, r.y1 - s * 0.95, s);
    }
  }
  // Slicks, projectiles and rival karts standing on this segment.
  for (const trap of G.traps) {
    if (segmentIndexAt(trap.z) !== seg.index) continue;
    const pos = screenPosAt(trap.z, trap.offset);
    if (pos) drawSlick(ctx, pos.x, pos.y, pos.roadW * 0.62);
  }
  for (const pr of G.projectiles) {
    if (segmentIndexAt(pr.z) !== seg.index) continue;
    const pos = screenPosAt(pr.z, pr.offset);
    if (pos) drawProjectile(ctx, pr, pos.x, pos.y - pos.roadW * 0.34, Math.max(10, pos.scale * 340 * G.W / 2));
  }
  for (const kart of G.karts) {
    if (kart.isPlayer) continue;
    if (segmentIndexAt(kart.z) !== seg.index) continue;
    const pos = screenPosAt(kart.z, kart.offset);
    if (!pos) continue;
    const w = pos.scale * 600 * G.W / 2;
    kart.screenX = pos.x; kart.screenY = pos.y; kart.screenScale = w / 330;
    drawKart(ctx, kart, pos.x, pos.y, w, {
      steer: kart.steerVis,
      driftDir: kart.driftDir,
      boosting: kart.boostT > 0,
      wings: kart.invincibleT > 0,
      spinAngle: kart.spinT > 0 ? (1.5 - kart.spinT) * 9 : 0,
      name: kart.racer.name,
    });
    if (kart.spinT > 0 && Math.random() < 0.4) starAt(pos.x, pos.y - w * 0.95, w / 330);
    if (kart.boostT > 0 && Math.random() < 0.7) flameAt(pos.x, pos.y - w * 0.1, w / 330);
  }
  ctx.restore();
}
function drawGantry(ctx, seg) {
  const r = seg.render;
  const leftX = r.x1 - r.w1 * 1.28, rightX = r.x1 + r.w1 * 1.28;
  const topY = r.y1 - r.w1 * 1.05;
  const postW = Math.max(4, r.w1 * 0.09);
  ctx.fillStyle = '#2c2c3e';
  ctx.fillRect(leftX - postW / 2, topY, postW, r.y1 - topY);
  ctx.fillRect(rightX - postW / 2, topY, postW, r.y1 - topY);
  // Chequered banner.
  const bannerH = r.w1 * 0.34;
  ctx.fillStyle = '#17171f';
  ctx.fillRect(leftX - postW, topY - bannerH, rightX - leftX + postW * 2, bannerH);
  const cells = 16;
  const bw = (rightX - leftX + postW * 2) / cells;
  for (let i = 0; i < cells; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#17171f';
    ctx.fillRect(leftX - postW + i * bw, topY - bannerH, bw, bannerH * 0.32);
    ctx.fillStyle = i % 2 === 0 ? '#17171f' : '#ffffff';
    ctx.fillRect(leftX - postW + i * bw, topY - bannerH * 0.32, bw, bannerH * 0.32);
  }
  ctx.fillStyle = '#ffd94d';
  ctx.font = '900 ' + bannerH * 0.52 + 'px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('START · FINISH', (leftX + rightX) / 2, topY - bannerH * 0.5);
  // Start lights hanging under the banner.
  const lights = G.state === 'countdown' ? Math.ceil(G.countdown) : 0;
  for (let i = 0; i < 3; i++) {
    const lx = (leftX + rightX) / 2 + (i - 1) * bannerH * 0.85;
    ctx.fillStyle = '#101018';
    ctx.beginPath(); ctx.arc(lx, topY + bannerH * 0.42, bannerH * 0.34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = G.state === 'race' ? '#3fe06a' : (lights >= 3 - i ? '#ff3b30' : '#5a2020');
    ctx.beginPath(); ctx.arc(lx, topY + bannerH * 0.42, bannerH * 0.25, 0, Math.PI * 2); ctx.fill();
  }
}
function drawPlayerKart(ctx) {
  const p = G.player;
  const speedPct = p.speed / G.MAX_SPEED;
  const bounce = Math.sin(G.animTime * 26) * 2.2 * speedPct;
  const x = G.W / 2 + p.steerVis * 34 - p.driftDir * 26;
  const y = G.H - 26 + bounce;
  p.screenX = x; p.screenY = y; p.screenScale = 1;
  drawKart(ctx, p, x, y, 348, {
    steer: p.steerVis,
    driftDir: p.driftDir,
    boosting: p.boostT > 0 || p.invincibleT > 0,
    wings: p.invincibleT > 0,
    spinAngle: p.spinT > 0 ? (1.5 - p.spinT) * 9 : 0,
  });
  if (p.boostT > 0 || p.invincibleT > 0) {
    flameAt(x - 58, y - 44, 1.6);
    flameAt(x + 58, y - 44, 1.6);
  }
  if (p.spinT > 0 && Math.random() < 0.5) starAt(x, y - 330, 1.4);
}
function drawSpeedLines(ctx) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + Math.sin(G.animTime * 7 + i) * 0.08;
    const r1 = 430 + ((G.animTime * 900 + i * 137) % 180);
    const cx = G.W / 2, cy = G.H * 0.52;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1 * 0.62);
    ctx.lineTo(cx + Math.cos(a) * (r1 + 90), cy + Math.sin(a) * (r1 + 90) * 0.62);
    ctx.stroke();
  }
  ctx.restore();
}
