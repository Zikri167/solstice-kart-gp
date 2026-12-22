// Roadside scenery sprites and the sunset backdrop: gradient sky, low
// sun, mountain and city silhouettes, hot-air balloons, palms, lamps,
// grandstands full of fans, billboards, cones and direction signs.
'use strict';
let backdropCache = { key: null, canvas: null };
function drawBackdrop(ctx, curveShift) {
  const key = Math.round(curveShift / 24);
  if (backdropCache.key === key && backdropCache.canvas) {
    ctx.drawImage(backdropCache.canvas, 0, 0);
    return;
  }
  if (!backdropCache.canvas) {
    backdropCache.canvas = document.createElement('canvas');
    backdropCache.canvas.width = G.W;
    backdropCache.canvas.height = G.H;
  }
  const realCtx = ctx;
  ctx = backdropCache.canvas.getContext('2d');
  drawBackdropScene(ctx, key * 24);
  backdropCache.key = key;
  realCtx.drawImage(backdropCache.canvas, 0, 0);
}
function drawBackdropScene(ctx, curveShift) {
  const sky = ctx.createLinearGradient(0, 0, 0, G.H * 0.62);
  sky.addColorStop(0, '#2b1b5e');
  sky.addColorStop(0.38, '#7a2d7a');
  sky.addColorStop(0.68, '#e3506e');
  sky.addColorStop(0.9, '#ff9a3d');
  sky.addColorStop(1, '#ffc65c');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, G.W, G.H);
  // Sun low on the horizon with a halo, drifting against the curves.
  const sunX = G.W * 0.5 - curveShift * 0.35;
  const sunY = G.H * 0.485;
  const halo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 330);
  halo.addColorStop(0, 'rgba(255,230,160,0.95)');
  halo.addColorStop(0.35, 'rgba(255,170,80,0.45)');
  halo.addColorStop(1, 'rgba(255,140,70,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, G.W, G.H * 0.72);
  ctx.fillStyle = '#fff0bc';
  ctx.beginPath(); ctx.arc(sunX, sunY, 74, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.arc(sunX, sunY, 62, 0, Math.PI * 2); ctx.fill();
  // Clouds: flat sunset bands.
  ctx.fillStyle = 'rgba(255,160,150,0.5)';
  const cloudShift = -curveShift * 0.12;
  [[180, 92, 300], [760, 64, 380], [1080, 130, 260], [420, 168, 220]].forEach(([cx, cy, cw]) => {
    const x = ((cx + cloudShift) % (G.W + 420) + G.W + 420) % (G.W + 420) - 210;
    ctx.beginPath();
    ctx.ellipse(x, cy, cw / 2, 17, 0, 0, Math.PI * 2);
    ctx.ellipse(x + cw * 0.22, cy - 13, cw / 3.4, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  });
  // Hot-air balloons.
  drawBalloon(ctx, 210 - curveShift * 0.2, 150 + Math.sin(G.animTime * 0.4) * 7, 46, '#ff5d8f', '#ffd94d');
  drawBalloon(ctx, 1065 - curveShift * 0.25, 105 + Math.cos(G.animTime * 0.33) * 8, 36, '#2ec4b6', '#ffffff');
  drawBalloon(ctx, 905 - curveShift * 0.18, 215 + Math.sin(G.animTime * 0.5 + 2) * 6, 27, '#7b4dff', '#ff9a3d');
  // Far mountains.
  ctx.fillStyle = '#4a2566';
  ctx.beginPath();
  ctx.moveTo(0, G.H * 0.52);
  const mShift = -curveShift * 0.45;
  for (let i = 0; i <= 10; i++) {
    const x = (i / 10) * (G.W + 240) - 120 + (mShift % 240);
    const y = G.H * 0.52 - [70, 150, 95, 185, 110, 165, 85, 140, 100, 170, 90][i];
    ctx.lineTo(x, y);
    ctx.lineTo(x + 120, G.H * 0.52 - 42);
  }
  ctx.lineTo(G.W, G.H * 0.56); ctx.lineTo(0, G.H * 0.56);
  ctx.closePath(); ctx.fill();
  // City skyline with lit windows, nearer and darker.
  ctx.fillStyle = '#2c1747';
  const cShift = -curveShift * 0.8;
  let bx = -80 + (cShift % 160);
  let bi = 0;
  while (bx < G.W + 80) {
    const bw = 62 + ((bi * 47) % 54);
    const bh = 58 + ((bi * 83) % 118);
    ctx.fillRect(bx, G.H * 0.545 - bh, bw, bh + 30);
    ctx.fillStyle = 'rgba(255,214,120,0.9)';
    for (let wy = 0; wy < Math.floor(bh / 22); wy++) {
      for (let wx = 0; wx < Math.floor(bw / 20); wx++) {
        if ((bi * 7 + wy * 3 + wx * 5) % 3 !== 0) {
          ctx.fillRect(bx + 8 + wx * 20, G.H * 0.545 - bh + 10 + wy * 22, 7, 9);
        }
      }
    }
    ctx.fillStyle = '#2c1747';
    bx += bw + 14;
    bi++;
  }
  // Sea band glinting at the horizon edges.
  ctx.fillStyle = '#8a3a6e';
  ctx.fillRect(0, G.H * 0.535, G.W, G.H * 0.03);
}
function drawBalloon(ctx, x, y, s, c1, c2) {
  ctx.save();
  ctx.translate(x, y);
  for (let i = -2; i <= 2; i++) {
    ctx.fillStyle = i % 2 === 0 ? c1 : c2;
    ctx.beginPath();
    ctx.ellipse(i * s * 0.21, 0, s * 0.24, s * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(40,20,60,0.8)'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-s * 0.28, s * 0.5); ctx.lineTo(-s * 0.16, s * 0.86);
  ctx.moveTo(s * 0.28, s * 0.5); ctx.lineTo(s * 0.16, s * 0.86);
  ctx.stroke();
  ctx.fillStyle = '#7a4a21';
  ctx.fillRect(-s * 0.2, s * 0.86, s * 0.4, s * 0.3);
  ctx.restore();
}
// One roadside sprite at screen (x, groundY), height h.
function drawSprite(ctx, sprite, x, groundY, h) {
  const type = sprite.type;
  ctx.save();
  ctx.translate(x, groundY);
  if (type === 'palm') {
    const lean = ((sprite.seed || 1) % 5 - 2) * 0.06;
    ctx.rotate(lean);
    ctx.strokeStyle = '#8a5a33';
    ctx.lineWidth = h * 0.055; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(h * 0.1, -h * 0.55, h * 0.22, -h * 0.92);
    ctx.stroke();
    ctx.strokeStyle = '#1f9d63';
    ctx.lineWidth = h * 0.045;
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI * 0.95 + i * (Math.PI * 0.95 / 6);
      ctx.beginPath();
      ctx.moveTo(h * 0.22, -h * 0.92);
      ctx.quadraticCurveTo(
        h * 0.22 + Math.cos(a) * h * 0.34, -h * 0.92 + Math.sin(a) * h * 0.3 - h * 0.1,
        h * 0.22 + Math.cos(a) * h * 0.52, -h * 0.92 + Math.sin(a) * h * 0.3 + h * 0.14);
      ctx.stroke();
    }
    ctx.fillStyle = '#6e4525';
    ctx.beginPath(); ctx.arc(h * 0.18, -h * 0.88, h * 0.05, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(h * 0.27, -h * 0.87, h * 0.045, 0, Math.PI * 2); ctx.fill();
  } else if (type === 'lamp') {
    ctx.strokeStyle = '#2c2c3e'; ctx.lineWidth = h * 0.035; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -h); ctx.stroke();
    ctx.fillStyle = 'rgba(255,217,77,0.30)'; ctx.beginPath(); ctx.arc(0, -h, h * 0.16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffe97a';
    ctx.beginPath(); ctx.arc(0, -h, h * 0.075, 0, Math.PI * 2); ctx.fill();
  } else if (type === 'stand') {
    const w = h * 1.9;
    ctx.fillStyle = '#3a2a63';
    ctx.fillRect(-w / 2, -h * 0.72, w, h * 0.72);
    // Crowd rows of colourful dots.
    const cols = ['#ffd94d', '#ff5d8f', '#2ec4b6', '#ffffff', '#ff7a1a', '#7b4dff'];
    for (let row = 0; row < 5; row++) {
      for (let i = 0; i < 16; i++) {
        ctx.fillStyle = cols[(i * 3 + row * 5 + ((sprite.seed || 0) % 3)) % cols.length];
        const bob = Math.sin(G.animTime * 5 + i * 1.3 + row) * h * 0.008;
        ctx.beginPath();
        ctx.arc(-w / 2 + (i + 0.5) * (w / 16), -h * 0.64 + row * h * 0.13 + bob, h * 0.038, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Roof + banner
    ctx.fillStyle = '#e3506e';
    ctx.beginPath();
    ctx.moveTo(-w / 2 - h * 0.08, -h * 0.74);
    ctx.lineTo(0, -h * 1.02);
    ctx.lineTo(w / 2 + h * 0.08, -h * 0.74);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd94d';
    ctx.fillRect(-w / 2, -h * 0.16, w, h * 0.13);
    ctx.fillStyle = '#7a2d00';
    ctx.font = '900 ' + h * 0.105 + 'px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('SOLSTICE GP', 0, -h * 0.095);
  } else if (type === 'billboard') {
    const w = h * 1.7;
    ctx.fillStyle = '#4a3a2a';
    ctx.fillRect(-w * 0.32, -h * 0.42, h * 0.07, h * 0.42);
    ctx.fillRect(w * 0.25, -h * 0.42, h * 0.07, h * 0.42);
    const ads = [
      ['EMBER COLA', '#e33f2e', '#ffffff'],
      ['DRIFT!', '#20306e', '#7df0ff'],
      ['SOLSTICE GP', '#ffb02e', '#7a2d00'],
      ['MANGO MOTORS', '#1f9d63', '#ffffff'],
    ];
    const ad = ads[(sprite.seed || 0) % ads.length];
    ctx.fillStyle = ad[1];
    rr(ctx, -w / 2, -h, w, h * 0.6, h * 0.05); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = h * 0.03;
    rr(ctx, -w / 2, -h, w, h * 0.6, h * 0.05); ctx.stroke();
    ctx.fillStyle = ad[2];
    ctx.font = '900 ' + h * 0.21 + 'px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(ad[0], 0, -h * 0.7);
  } else if (type === 'cone') {
    ctx.fillStyle = '#ff6a1a';
    ctx.beginPath();
    ctx.moveTo(-h * 0.3, 0); ctx.lineTo(0, -h); ctx.lineTo(h * 0.3, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-h * 0.17, -h * 0.52, h * 0.34, h * 0.18);
    ctx.fillStyle = '#d94f04';
    ctx.fillRect(-h * 0.38, -h * 0.09, h * 0.76, h * 0.09);
  } else if (type === 'rock') {
    ctx.fillStyle = '#6e5a7a';
    ctx.beginPath();
    ctx.moveTo(-h * 0.55, 0); ctx.lineTo(-h * 0.3, -h * 0.55);
    ctx.lineTo(h * 0.08, -h * 0.8); ctx.lineTo(h * 0.5, -h * 0.34);
    ctx.lineTo(h * 0.58, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,200,170,0.5)';
    ctx.beginPath();
    ctx.moveTo(-h * 0.3, -h * 0.55); ctx.lineTo(h * 0.08, -h * 0.8);
    ctx.lineTo(h * 0.2, -h * 0.4); ctx.lineTo(-h * 0.05, -h * 0.3);
    ctx.closePath(); ctx.fill();
  } else if (type.indexOf('sign') === 0) {
    const labels = {
      'sign-shortcut': ['SHORTCUT', 'DIRT LINE >>', '#ffb02e'],
      'sign-drift': ['DRIFT', 'HOLD SHIFT', '#7df0ff'],
      'sign-items': ['ITEMS', 'GRAB A BOX!', '#ff5d8f'],
    };
    const label = labels[type];
    const w = h * 1.85;
    ctx.fillStyle = '#4a3a2a';
    ctx.fillRect(-h * 0.045, -h * 0.55, h * 0.09, h * 0.55);
    ctx.fillStyle = '#1d1440';
    rr(ctx, -w / 2, -h * 1.28, w, h * 0.78, h * 0.08); ctx.fill();
    ctx.strokeStyle = label[2]; ctx.lineWidth = h * 0.045;
    rr(ctx, -w / 2, -h * 1.28, w, h * 0.78, h * 0.08); ctx.stroke();
    ctx.fillStyle = label[2];
    ctx.font = '900 ' + h * 0.34 + 'px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label[0], 0, -h * 1.02);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 ' + h * 0.21 + 'px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(label[1], 0, -h * 0.68);
  }
  ctx.restore();
}
