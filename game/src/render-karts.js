// Drawing karts from behind (big foreground player, perspective rivals),
// item boxes, projectiles, slicks and roadside scenery sprites.
// All shapes are drawn with canvas paths — no image assets.
'use strict';
function rr(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
// Draw one kart centred at (x, groundY) with body width w.
// opts: steer (-1..1), driftDir, boosting, spinAngle, wings, name, big
function drawKart(ctx, kart, x, groundY, w, opts) {
  const o = opts || {};
  const r = kart.racer;
  const u = w / 100; // unit
  ctx.save();
  ctx.translate(x, groundY);
  if (o.spinAngle) ctx.rotate(Math.sin(o.spinAngle) * 0.5);
  ctx.rotate((o.steer || 0) * 0.045 + (o.driftDir || 0) * -0.16);
  // Shadow
  ctx.fillStyle = 'rgba(24,10,40,0.38)';
  ctx.beginPath(); ctx.ellipse(0, 2 * u, 52 * u, 10 * u, 0, 0, Math.PI * 2); ctx.fill();
  // Phoenix wings behind the kart
  if (o.wings) {
    const flap = Math.sin(G.animTime * 10) * 8 * u;
    for (const side of [-1, 1]) {
      ctx.fillStyle = 'rgba(255,176,46,0.92)';
      ctx.beginPath();
      ctx.moveTo(side * 14 * u, -52 * u);
      ctx.quadraticCurveTo(side * 78 * u, -96 * u - flap, side * 92 * u, -58 * u - flap);
      ctx.quadraticCurveTo(side * 60 * u, -66 * u, side * 66 * u, -38 * u);
      ctx.quadraticCurveTo(side * 40 * u, -48 * u, side * 20 * u, -34 * u);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,217,77,0.9)';
      ctx.beginPath();
      ctx.moveTo(side * 16 * u, -48 * u);
      ctx.quadraticCurveTo(side * 58 * u, -76 * u - flap, side * 70 * u, -52 * u - flap);
      ctx.quadraticCurveTo(side * 40 * u, -52 * u, side * 22 * u, -36 * u);
      ctx.closePath(); ctx.fill();
    }
  }
  // Rear wheels (fat, with hubcaps and tread shine)
  for (const side of [-1, 1]) {
    const wx = side * 40 * u, wy = -17 * u;
    ctx.fillStyle = '#17171f';
    rr(ctx, wx - 13 * u, wy - 19 * u, 26 * u, 38 * u, 9 * u); ctx.fill();
    ctx.fillStyle = '#2c2c38';
    rr(ctx, wx - 13 * u, wy - 19 * u, 8 * u, 38 * u, 6 * u); ctx.fill();
    ctx.fillStyle = '#d9dee8';
    ctx.beginPath(); ctx.arc(wx, wy, 7.5 * u, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = r.trim;
    ctx.beginPath(); ctx.arc(wx, wy, 3.6 * u, 0, Math.PI * 2); ctx.fill();
  }
  // Front wheels peeking out
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#1d1d27';
    rr(ctx, side * 34 * u - 7 * u, -34 * u, 14 * u, 24 * u, 6 * u); ctx.fill();
  }
  // Chassis / body shell
  const bodyGrad = ctx.createLinearGradient(0, -58 * u, 0, -8 * u);
  bodyGrad.addColorStop(0, r.paint);
  bodyGrad.addColorStop(1, shade(r.paint, -38));
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-42 * u, -12 * u);
  ctx.quadraticCurveTo(-46 * u, -38 * u, -30 * u, -46 * u);
  ctx.lineTo(-16 * u, -52 * u);
  ctx.lineTo(16 * u, -52 * u);
  ctx.lineTo(30 * u, -46 * u);
  ctx.quadraticCurveTo(46 * u, -38 * u, 42 * u, -12 * u);
  ctx.quadraticCurveTo(0, -4 * u, -42 * u, -12 * u);
  ctx.closePath(); ctx.fill();
  // Racing stripe down the middle
  ctx.fillStyle = r.trim;
  ctx.beginPath();
  ctx.moveTo(-8 * u, -52 * u); ctx.lineTo(8 * u, -52 * u);
  ctx.lineTo(11 * u, -10 * u); ctx.lineTo(-11 * u, -10 * u);
  ctx.closePath(); ctx.fill();
  // Side pods
  for (const side of [-1, 1]) {
    ctx.fillStyle = shade(r.paint, -22);
    rr(ctx, side * 30 * u - 11 * u, -34 * u, 22 * u, 20 * u, 7 * u); ctx.fill();
    ctx.fillStyle = r.trim;
    rr(ctx, side * 30 * u - 11 * u, -34 * u, 22 * u, 6 * u, 3 * u); ctx.fill();
  }
  // Spoiler on struts
  ctx.fillStyle = '#23232e';
  ctx.fillRect(-22 * u, -70 * u, 6 * u, 20 * u);
  ctx.fillRect(16 * u, -70 * u, 6 * u, 20 * u);
  ctx.fillStyle = r.trim;
  rr(ctx, -33 * u, -78 * u, 66 * u, 11 * u, 6 * u); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  rr(ctx, -33 * u, -78 * u, 66 * u, 5 * u, 3 * u); ctx.fill();
  // Exhaust pipes + boost flames
  for (const side of [-1, 1]) {
    const ex = side * 17 * u, ey = -13 * u;
    if (o.boosting) {
      const fl = (26 + Math.sin(G.animTime * 42 + side * 2) * 9) * u;
      const fg = ctx.createLinearGradient(0, ey, 0, ey + fl);
      fg.addColorStop(0, '#fff3b0'); fg.addColorStop(0.45, '#ffb02e'); fg.addColorStop(1, 'rgba(255,60,30,0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.moveTo(ex - 7 * u, ey);
      ctx.quadraticCurveTo(ex, ey + fl * 1.25, ex + 7 * u, ey);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#3a3f4d';
    ctx.beginPath(); ctx.arc(ex, ey, 6.4 * u, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#101018';
    ctx.beginPath(); ctx.arc(ex, ey, 4.2 * u, 0, Math.PI * 2); ctx.fill();
  }
  // Seat back
  ctx.fillStyle = '#26263a';
  rr(ctx, -17 * u, -64 * u, 34 * u, 26 * u, 9 * u); ctx.fill();
  // Driver torso (suit) leaning with steering
  ctx.save();
  ctx.translate((o.steer || 0) * 5 * u, 0);
  ctx.fillStyle = r.suit;
  ctx.beginPath();
  ctx.moveTo(-16 * u, -44 * u);
  ctx.quadraticCurveTo(-17 * u, -72 * u, -8 * u, -78 * u);
  ctx.lineTo(8 * u, -78 * u);
  ctx.quadraticCurveTo(17 * u, -72 * u, 16 * u, -44 * u);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = r.trim;
  ctx.fillRect(-16 * u, -56 * u, 32 * u, 5 * u);
  // Arms reaching to the wheel
  ctx.strokeStyle = r.suit;
  ctx.lineWidth = 9 * u; ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 13 * u, -70 * u);
    ctx.quadraticCurveTo(side * 24 * u, -62 * u, side * 15 * u, -54 * u);
    ctx.stroke();
    ctx.fillStyle = r.skin;
    ctx.beginPath(); ctx.arc(side * 15 * u, -54 * u, 4.6 * u, 0, Math.PI * 2); ctx.fill();
  }
  // Steering wheel rim peeking over the seat
  ctx.strokeStyle = '#17171f'; ctx.lineWidth = 4.5 * u;
  ctx.beginPath(); ctx.arc(0, -56 * u, 13 * u, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
  // Helmet with stripe and shine
  const hy = -90 * u;
  const hg = ctx.createRadialGradient(-6 * u, hy - 8 * u, 4 * u, 0, hy, 24 * u);
  hg.addColorStop(0, shade(r.helmet, 46));
  hg.addColorStop(1, shade(r.helmet, -30));
  ctx.fillStyle = hg;
  ctx.beginPath(); ctx.arc(0, hy, 16.5 * u, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = r.trim;
  ctx.beginPath();
  ctx.moveTo(-5.5 * u, hy - 18.5 * u);
  ctx.quadraticCurveTo(0, hy - 21 * u, 5.5 * u, hy - 18.5 * u);
  ctx.lineTo(5.5 * u, hy + 15 * u);
  ctx.quadraticCurveTo(0, hy + 19 * u, -5.5 * u, hy + 15 * u);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath(); ctx.ellipse(-8 * u, hy - 9 * u, 6 * u, 3.6 * u, -0.6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.restore();
  // Name label above rivals
  if (o.name && w > 44) {
    ctx.save();
    ctx.font = '900 ' + Math.max(13, w * 0.16) + 'px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    const tw = ctx.measureText(o.name).width;
    const ly = groundY - w * 1.18;
    ctx.fillStyle = 'rgba(18,14,44,0.72)';
    rr(ctx, x - tw / 2 - 8, ly - w * 0.17, tw + 16, w * 0.23, 7); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(o.name, x, ly);
    ctx.restore();
  }
}
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = clamp((n >> 16) + amt, 0, 255);
  const g = clamp(((n >> 8) & 0xff) + amt, 0, 255);
  const b = clamp((n & 0xff) + amt, 0, 255);
  return 'rgb(' + r + ',' + g + ',' + b + ')';
}
// Item icons, drawn inside the HUD slot and over karts.
function drawItemIcon(ctx, itemId, x, y, s) {
  const item = G.ITEMS[itemId];
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = item.color;
  ctx.strokeStyle = item.color;
  if (itemId === 'boost') { // sun with rays
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + G.animTime * 1.5;
      ctx.lineWidth = s * 0.13; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * s * 0.52, Math.sin(a) * s * 0.52);
      ctx.lineTo(Math.cos(a) * s * 0.82, Math.sin(a) * s * 0.82);
      ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(0, 0, s * 0.42, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath(); ctx.arc(0, 0, s * 0.24, 0, Math.PI * 2); ctx.fill();
  } else if (itemId === 'shot') { // ember fireball
    ctx.beginPath();
    ctx.moveTo(s * 0.75, 0);
    ctx.quadraticCurveTo(s * 0.1, -s * 0.75, -s * 0.55, -s * 0.3);
    ctx.quadraticCurveTo(-s * 0.2, 0, -s * 0.75, s * 0.35);
    ctx.quadraticCurveTo(0, s * 0.7, s * 0.75, 0);
    ctx.fill();
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.arc(s * 0.28, 0, s * 0.3, 0, Math.PI * 2); ctx.fill();
  } else if (itemId === 'slick') { // tidepool droplet puddle
    ctx.beginPath(); ctx.ellipse(0, s * 0.28, s * 0.8, s * 0.34, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.85);
    ctx.quadraticCurveTo(s * 0.5, -s * 0.05, s * 0.34, s * 0.22);
    ctx.quadraticCurveTo(0, s * 0.45, -s * 0.34, s * 0.22);
    ctx.quadraticCurveTo(-s * 0.5, -s * 0.05, 0, -s * 0.85);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.ellipse(-s * 0.14, -s * 0.08, s * 0.1, s * 0.2, 0.3, 0, Math.PI * 2); ctx.fill();
  } else if (itemId === 'comet') { // comet with tail
    for (let i = 0; i < 3; i++) {
      ctx.globalAlpha = 0.85 - i * 0.25;
      ctx.lineWidth = s * (0.3 - i * 0.07); ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(s * 0.35, -s * 0.1 + i * s * 0.22);
      ctx.lineTo(-s * 0.85, s * 0.35 + i * s * 0.22);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.beginPath(); ctx.arc(s * 0.42, -s * 0.12, s * 0.42, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    drawStar(ctx, s * 0.42, -s * 0.12, s * 0.26);
  } else if (itemId === 'phoenix') { // wings
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(0, s * 0.45);
      ctx.quadraticCurveTo(side * s * 0.95, -s * 0.75, side * s * 0.88, -s * 0.05);
      ctx.quadraticCurveTo(side * s * 0.55, -s * 0.18, side * s * 0.62, s * 0.3);
      ctx.quadraticCurveTo(side * s * 0.3, s * 0.05, 0, s * 0.45);
      ctx.fill();
    }
    ctx.fillStyle = '#ff8a2e';
    ctx.beginPath(); ctx.arc(0, s * 0.1, s * 0.24, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
// Floating item box: glowing rounded cube with a bold question mark.
function drawItemBox(ctx, x, y, s) {
  const bob = Math.sin(G.animTime * 3.2 + x * 0.01) * s * 0.10;
  const squash = 0.82 + Math.abs(Math.sin(G.animTime * 2.4 + x * 0.02)) * 0.18;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.fillStyle = 'rgba(255,217,77,0.35)';
  ctx.beginPath(); ctx.arc(0, 0, s * 0.72, 0, Math.PI * 2); ctx.fill();
  const g = ctx.createLinearGradient(0, -s / 2, 0, s / 2);
  g.addColorStop(0, '#ffe97a'); g.addColorStop(0.55, '#ffb02e'); g.addColorStop(1, '#ff7a1a');
  ctx.fillStyle = g;
  rr(ctx, -s * squash / 2, -s / 2, s * squash, s, s * 0.18); ctx.fill();
  ctx.strokeStyle = '#fff7d6'; ctx.lineWidth = Math.max(2, s * 0.06);
  rr(ctx, -s * squash / 2, -s / 2, s * squash, s, s * 0.18); ctx.stroke();
  ctx.fillStyle = '#7a2d00';
  ctx.font = '900 ' + s * 0.72 + 'px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('?', 0, s * 0.04);
  ctx.restore();
}
function drawProjectile(ctx, pr, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  if (pr.homing) {
    ctx.fillStyle = 'rgba(180,107,255,0.35)'; ctx.beginPath(); ctx.arc(0, 0, s * 0.85, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#b46bff';
    ctx.beginPath(); ctx.arc(0, 0, s * 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    drawStar(ctx, 0, 0, s * 0.34);
    for (let i = 1; i <= 3; i++) {
      ctx.globalAlpha = 0.5 - i * 0.13;
      ctx.fillStyle = '#b46bff';
      ctx.beginPath(); ctx.arc(0, s * i * 0.55, s * (0.42 - i * 0.09), 0, Math.PI * 2); ctx.fill();
    }
  } else {
    ctx.fillStyle = 'rgba(255,138,46,0.35)'; ctx.beginPath(); ctx.arc(0, 0, s * 0.9, 0, Math.PI * 2); ctx.fill();
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, s * 0.6);
    g.addColorStop(0, '#fff3b0'); g.addColorStop(0.5, '#ff8a2e'); g.addColorStop(1, '#e33f2e');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, s * 0.55, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 0.55;
    ctx.beginPath(); ctx.arc(0, s * 0.8, s * 0.36, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
function drawSlick(ctx, x, y, w) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(24,90,160,0.88)';
  ctx.beginPath(); ctx.ellipse(0, 0, w / 2, w / 7.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(120,210,255,0.75)';
  ctx.beginPath(); ctx.ellipse(-w * 0.16, -w * 0.02, w * 0.2, w / 22, -0.15, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(w * 0.2, w * 0.015, w * 0.13, w / 30, 0.1, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
