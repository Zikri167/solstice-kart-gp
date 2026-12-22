// Screen-space juice: tyre smoke, boost flames, sparks, spin stars,
// confetti and floating labels. Particles are spawned at a kart's last
// rendered screen position, so they hug the kart that made them.
'use strict';
function spawnParticle(p) {
  if (G.particles.length > 700) G.particles.shift();
  G.particles.push(Object.assign({
    x: 0, y: 0, vx: 0, vy: 0, life: 0.6, maxLife: 0.6,
    size: 8, color: '#ffffff', type: 'smoke', rot: 0, vr: 0,
  }, p));
}
function smokeAt(x, y, scale, driftDir) {
  spawnParticle({
    x: x + (Math.random() - 0.5) * 90 * scale, y: y - 6 * scale,
    vx: -driftDir * 130 * scale + (Math.random() - 0.5) * 60,
    vy: -40 - Math.random() * 70,
    life: 0.55, maxLife: 0.55, size: (16 + Math.random() * 20) * scale,
    color: 'rgba(235,238,245,0.75)', type: 'smoke',
  });
}
function flameAt(x, y, scale) {
  spawnParticle({
    x: x + (Math.random() - 0.5) * 60 * scale, y: y,
    vx: (Math.random() - 0.5) * 40, vy: 260 * scale + Math.random() * 160,
    life: 0.28, maxLife: 0.28, size: (14 + Math.random() * 22) * scale,
    color: ['#ffd94d', '#ff8a2e', '#ff5a2e'][Math.floor(Math.random() * 3)], type: 'flame',
  });
}
function sparkBurst(x, y, color, count, scale) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2, sp = (90 + Math.random() * 260) * (scale || 1);
    spawnParticle({
      x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 90,
      life: 0.5, maxLife: 0.5, size: 4 + Math.random() * 5, color: color, type: 'spark',
    });
  }
}
function starAt(x, y, scale) {
  spawnParticle({
    x: x + (Math.random() - 0.5) * 70 * scale, y: y,
    vx: (Math.random() - 0.5) * 90, vy: -120 * scale,
    life: 0.8, maxLife: 0.8, size: 13 * scale, color: '#ffd94d', type: 'star',
    rot: Math.random() * 6, vr: 7,
  });
}
function confettiBurst(count) {
  const colors = ['#ffd94d', '#ff5d8f', '#2ec4b6', '#7b4dff', '#ff7a1a', '#58c24a'];
  for (let i = 0; i < count; i++) {
    spawnParticle({
      x: Math.random() * G.W, y: -30 - Math.random() * 260,
      vx: (Math.random() - 0.5) * 90, vy: 130 + Math.random() * 190,
      life: 3.4, maxLife: 3.4, size: 7 + Math.random() * 8,
      color: colors[i % colors.length], type: 'confetti',
      rot: Math.random() * 6, vr: (Math.random() - 0.5) * 11,
    });
  }
}
function floater(text, x, y, color, size) {
  G.floaters.push({ text: text, x: x, y: y, color: color || '#ffffff', size: size || 30, life: 1.5 });
}
function showBanner(text, color, dur) {
  G.banner = text;
  G.bannerColor = color || '#ffd94d';
  G.bannerT = dur || 1.8;
}
function updateEffects(dt) {
  for (const p of G.particles) {
    p.life -= dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.rot += p.vr * dt;
    if (p.type === 'smoke') { p.size += 46 * dt; p.vy -= 60 * dt; }
    if (p.type === 'confetti') { p.vx += Math.sin(G.animTime * 4 + p.rot) * 26 * dt; }
    if (p.type === 'spark') p.vy += 520 * dt;
  }
  G.particles = G.particles.filter((p) => p.life > 0);
  for (const f of G.floaters) { f.life -= dt; f.y -= 44 * dt; }
  G.floaters = G.floaters.filter((f) => f.life > 0);
  if (G.bannerT > 0) G.bannerT -= dt;
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 26);
}
function drawEffects(ctx) {
  for (const p of G.particles) {
    const a = clamp(p.life / p.maxLife, 0, 1);
    ctx.save();
    ctx.globalAlpha = p.type === 'smoke' ? a * 0.55 : a;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillStyle = p.color;
    if (p.type === 'confetti') {
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
    } else if (p.type === 'star') {
      drawStar(ctx, 0, 0, p.size);
    } else if (p.type === 'flame') {
      ctx.beginPath();
      ctx.moveTo(0, p.size);
      ctx.quadraticCurveTo(p.size * 0.55, 0, 0, -p.size * 0.7);
      ctx.quadraticCurveTo(-p.size * 0.55, 0, 0, p.size);
      ctx.fill();
    } else {
      ctx.beginPath(); ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  ctx.textAlign = 'center';
  for (const f of G.floaters) {
    ctx.save();
    ctx.globalAlpha = clamp(f.life, 0, 1);
    ctx.font = '900 ' + f.size + 'px "Trebuchet MS", Verdana, sans-serif';
    ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(20,16,48,0.85)';
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
    ctx.restore();
  }
}
function drawStar(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fill();
}
