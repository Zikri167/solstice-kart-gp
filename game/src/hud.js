// Heads-up display and screens: lap and position counters, standings,
// minimap, item slot with roulette, drift meter, speed, touch buttons,
// the title menu, countdown numbers, results table and pause overlay.
'use strict';
const FONT = '"Trebuchet MS", Verdana, sans-serif';
function panel(ctx, x, y, w, h, alpha) {
  ctx.fillStyle = 'rgba(18,14,44,' + (alpha || 0.66) + ')';
  rr(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 14); ctx.stroke();
}
function bigText(ctx, text, x, y, size, color, align) {
  ctx.save();
  ctx.font = '900 ' + size + 'px ' + FONT;
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(4, size / 9);
  ctx.strokeStyle = 'rgba(20,16,48,0.88)';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}
function drawHUD(ctx) {
  const p = G.player;
  G.buttons = [];
  // Lap counter, top-left.
  panel(ctx, 18, 16, 196, 76);
  bigText(ctx, 'LAP ' + kartLap(p) + '/' + G.LAPS, 116, 46, 40, '#ffffff');
  ctx.font = '700 19px ' + FONT; ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94d';
  ctx.fillText(fmtTime(G.raceTime), 116, 76);
  // Position, top-right, huge.
  panel(ctx, G.W - 224, 16, 206, 96);
  bigText(ctx, ordinal(p.pos), G.W - 140, 58, 64, p.pos === 1 ? '#ffd94d' : '#ffffff');
  ctx.font = '900 26px ' + FONT; ctx.fillStyle = '#bcd0ff';
  ctx.fillText('/ 8', G.W - 52, 74);
  // Standings, left.
  const sorted = updatePositions();
  panel(ctx, 18, 108, 178, 8 * 30 + 16);
  sorted.forEach((kart, i) => {
    const y = 108 + 24 + i * 30;
    if (kart.isPlayer) {
      ctx.fillStyle = 'rgba(255,217,77,0.30)';
      rr(ctx, 24, y - 14, 166, 27, 7); ctx.fill();
    }
    ctx.fillStyle = kart.racer.paint;
    rr(ctx, 32, y - 9, 20, 18, 4); ctx.fill();
    ctx.font = '900 19px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillStyle = kart.isPlayer ? '#ffd94d' : '#ffffff';
    ctx.fillText((i + 1) + '  ' + kart.racer.name, 60, y);
    if (kart.finished) {
      ctx.fillStyle = '#3fe06a';
      ctx.fillText('✓', 168, y);
    }
  });
  drawMinimap(ctx);
  drawItemSlot(ctx);
  drawDriftMeter(ctx);
  // Speed, bottom-right above the buttons.
  const kmh = Math.round((p.speed / G.MAX_SPEED) * 186);
  bigText(ctx, kmh + '', G.W - 118, G.H - 168, 58, '#ffffff');
  ctx.font = '900 20px ' + FONT; ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94d';
  ctx.fillText('km/h', G.W - 118, G.H - 132);
  // On-screen DRIFT / ITEM buttons (mouse + touch).
  drawButton(ctx, 'drift', G.W - 226, G.H - 104, 96, 84, 'DRIFT', Input.drifting() ? '#7df0ff' : '#2e7fe3');
  drawButton(ctx, 'item', G.W - 118, G.H - 104, 96, 84, 'ITEM', p.item ? '#ffb02e' : '#5a5a72');
  drawButton(ctx, 'pause', G.W - 76, 124, 58, 44, '❚❚', '#3a2a63');
  // Banner messages.
  if (G.bannerT > 0 && G.banner) {
    const scale = 1 + Math.max(0, G.bannerT - 1.55) * 0.7;
    bigText(ctx, G.banner, G.W / 2, 158, 62 * scale, G.bannerColor);
  }
  if (p.shortcutting && G.state === 'race') {
    bigText(ctx, 'SHORTCUT!', G.W / 2, 222, 36, '#ffb02e');
  }
}
function drawButton(ctx, id, x, y, w, h, label, color) {
  G.buttons.push({ id: id, x: x, y: y, w: w, h: h });
  ctx.save();
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.92;
  rr(ctx, x, y, w, h, 16); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 3;
  rr(ctx, x, y, w, h, 16); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 ' + (label.length > 2 ? 27 : 22) + 'px ' + FONT;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  ctx.restore();
}
function drawMinimap(ctx) {
  const cx = G.W - 122, cy = 300, rx = 92, ry = 66;
  panel(ctx, cx - rx - 14, cy - ry - 30, rx * 2 + 28, ry * 2 + 46, 0.55);
  ctx.font = '900 17px ' + FONT; ctx.textAlign = 'center';
  ctx.fillStyle = '#bcd0ff';
  ctx.fillText('SOLSTICE CIRCUIT', cx, cy - ry - 12);
  ctx.beginPath();
  G.minimapPts.forEach((pt, i) => {
    const x = cx + pt.x * rx * 0.82, y = cy + pt.y * ry * 0.95;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 7; ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.strokeStyle = '#53576b';
  ctx.lineWidth = 4;
  ctx.stroke();
  for (const kart of G.karts) {
    const frac = (((kart.z % G.trackLength) + G.trackLength) % G.trackLength) / G.trackLength;
    const pt = G.minimapPts[Math.floor(frac * G.minimapPts.length) % G.minimapPts.length];
    const x = cx + pt.x * rx * 0.82, y = cy + pt.y * ry * 0.95;
    ctx.fillStyle = kart.racer.paint;
    ctx.strokeStyle = kart.isPlayer ? '#ffffff' : 'rgba(18,14,44,0.8)';
    ctx.lineWidth = kart.isPlayer ? 3 : 1.5;
    ctx.beginPath(); ctx.arc(x, y, kart.isPlayer ? 8 : 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
}
function drawItemSlot(ctx) {
  const p = G.player;
  const x = 18, y = G.H - 122, w = 224, h = 104;
  panel(ctx, x, y, w, h, 0.72);
  G.buttons.push({ id: 'item', x: x, y: y, w: w, h: h });
  ctx.font = '900 17px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#bcd0ff';
  ctx.fillText('ITEM  [SPACE]', x + 16, y + 20);
  const shown = p.rouletteT > 0 ? p.rouletteItem : p.item;
  if (shown) {
    drawItemIcon(ctx, shown, x + 52, y + 64, 34);
    ctx.font = '900 24px ' + FONT;
    ctx.fillStyle = G.ITEMS[shown].color;
    const words = G.ITEMS[shown].name.split(' ');
    ctx.fillText(words[0], x + 96, y + 50);
    ctx.fillText(words.slice(1).join(' '), x + 96, y + 78);
    if (p.rouletteT > 0) {
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 16px ' + FONT;
      ctx.fillText('ROLLING…', x + 96, y + 20);
    }
  } else {
    ctx.font = '900 23px ' + FONT;
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillText('GRAB A ? BOX', x + 34, y + 64);
  }
}
function drawDriftMeter(ctx) {
  const p = G.player;
  const x = G.W / 2 - 190, y = 58, w = 380, h = 24;
  panel(ctx, x - 12, y - 38, w + 24, h + 52, 0.55);
  ctx.font = '900 18px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = p.driftReady ? '#7df0ff' : '#bcd0ff';
  ctx.fillText(p.driftReady ? 'DRIFT BOOST READY — RELEASE SHIFT!' : 'DRIFT  [HOLD SHIFT + STEER]', G.W / 2, y - 18);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  rr(ctx, x, y, w, h, 9); ctx.fill();
  const frac = clamp(p.driftCharge / 1.6, 0, 1);
  if (frac > 0) {
    const g = ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, '#2e7fe3'); g.addColorStop(0.4, '#7df0ff'); g.addColorStop(1, '#ffd94d');
    ctx.fillStyle = g;
    rr(ctx, x, y, Math.max(h, w * frac), h, 9); ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x + w * (0.55 / 1.6) - 2, y - 3, 4, h + 6);
}
function drawMenu(ctx) {
  G.buttons = [];
  const grad = ctx.createLinearGradient(0, 0, 0, G.H);
  grad.addColorStop(0, 'rgba(24,12,56,0.42)');
  grad.addColorStop(0.55, 'rgba(24,12,56,0.08)');
  grad.addColorStop(1, 'rgba(24,12,56,0.55)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, G.W, G.H);
  bigText(ctx, 'SOLSTICE', G.W / 2, 118, 118, '#ffd94d');
  bigText(ctx, 'KART GP', G.W / 2, 222, 118, '#ffffff');
  bigText(ctx, '8 racers · 3 laps · drift, items & a dirt shortcut at sunset', G.W / 2, 296, 29, '#ffe9c9');
  drawButton(ctx, 'start', G.W / 2 - 170, 348, 340, 92, '▶  START RACE', '#e3506e');
  panel(ctx, G.W / 2 - 430, 478, 860, 132, 0.62);
  ctx.font = '700 24px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('WASD / arrows drive · SHIFT drift (release = boost) · SPACE use item', G.W / 2, 512);
  ctx.fillText('Mouse: hold to steer & accelerate, click DRIFT / ITEM · P pause · R restart', G.W / 2, 550);
  ctx.fillStyle = '#ffd94d';
  ctx.font = '900 23px ' + FONT;
  ctx.fillText('Grab ? boxes — the further back you are, the stronger the item!', G.W / 2, 586);
  // Item legend row.
  G.ITEM_ORDER.forEach((id, i) => {
    const x = G.W / 2 - 320 + i * 160;
    drawItemIcon(ctx, id, x, 652, 27);
    ctx.font = '900 16px ' + FONT;
    ctx.fillStyle = G.ITEMS[id].color;
    ctx.fillText(G.ITEMS[id].tag, x, 692);
  });
}
function drawCountdown(ctx) {
  const n = Math.ceil(G.countdown);
  if (G.countdown > 0.15) {
    const frac = G.countdown - Math.floor(G.countdown);
    const scale = 1 + frac * 0.45;
    bigText(ctx, String(Math.min(3, n)), G.W / 2, 298, 162 * scale, '#ffffff');
    bigText(ctx, 'GET READY…', G.W / 2, 418, 40, '#ffd94d');
  }
}
function drawResults(ctx) {
  G.buttons = [];
  ctx.fillStyle = 'rgba(20,12,48,0.45)';
  ctx.fillRect(0, 0, G.W, G.H);
  const sorted = updatePositions();
  const playerPos = G.player.pos;
  bigText(ctx, playerPos === 1 ? '🏆 YOU WIN!' : 'FINISHED ' + ordinal(playerPos), G.W / 2, 86, 84,
    playerPos === 1 ? '#ffd94d' : '#ffffff');
  const x = G.W / 2 - 330, y = 142, w = 660;
  panel(ctx, x, y, w, 8 * 46 + 58, 0.82);
  ctx.font = '900 21px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#bcd0ff';
  ctx.fillText('POS', x + 28, y + 30);
  ctx.fillText('RACER', x + 130, y + 30);
  ctx.fillText('TIME', x + 470, y + 30);
  sorted.forEach((kart, i) => {
    const ry = y + 76 + i * 46;
    if (kart.isPlayer) {
      ctx.fillStyle = 'rgba(255,217,77,0.32)';
      rr(ctx, x + 14, ry - 21, w - 28, 42, 10); ctx.fill();
    }
    ctx.font = '900 30px ' + FONT;
    ctx.fillStyle = i === 0 ? '#ffd94d' : '#ffffff';
    ctx.fillText(ordinal(i + 1), x + 28, ry);
    ctx.fillStyle = kart.racer.paint;
    rr(ctx, x + 118, ry - 15, 34, 30, 7); ctx.fill();
    ctx.fillStyle = kart.isPlayer ? '#ffd94d' : '#ffffff';
    ctx.fillText(kart.racer.name, x + 166, ry);
    ctx.font = '700 27px ' + FONT;
    const time = kart.finished ? fmtTime(kart.finishTime)
      : fmtTime(G.raceTime + Math.max(0, (G.LAPS * G.trackLength - kart.z)) / (G.MAX_SPEED * 0.82));
    ctx.fillText(time, x + 470, ry);
  });
  drawButton(ctx, 'again', G.W / 2 - 170, y + 8 * 46 + 78, 340, 84, '↻  RACE AGAIN', '#e3506e');
}
function drawPause(ctx) {
  G.buttons = [];
  ctx.fillStyle = 'rgba(16,10,40,0.62)';
  ctx.fillRect(0, 0, G.W, G.H);
  bigText(ctx, 'PAUSED', G.W / 2, 240, 88, '#ffffff');
  drawButton(ctx, 'resume', G.W / 2 - 150, 330, 300, 80, '▶  RESUME', '#2e7fe3');
  drawButton(ctx, 'restart', G.W / 2 - 150, 438, 300, 80, '↻  RESTART', '#e3506e');
}
