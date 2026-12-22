// Rival AI: each driver holds a racing line, brakes for sharp curves,
// takes the dirt shortcut sometimes, dodges slicks, drifts through the
// big bends and spends items. Rubber-banding is gentle so the field
// stays in sight but a clean player run still wins.
'use strict';
function updateAI(kart, dt) {
  const seg = findSegment(kart.z + 1400); // look ahead into the curve
  const here = findSegment(kart.z);
  let top = G.MAX_SPEED * kart.racer.skill;
  top *= 1 - Math.min(0.34, Math.abs(seg.curve) * 0.045);
  // Gentle rubber-band around the player.
  const gap = G.player.z - kart.z;
  if (gap > 7000) top *= 1.055;
  else if (gap < -9000) top *= 0.945;
  if (kart.boostT > 0) top = G.MAX_SPEED * 1.30;
  if (kart.invincibleT > 0) top = Math.max(top, G.MAX_SPEED * 1.18);
  if (kart.spinT > 0) top = G.MAX_SPEED * 0.16;

  if (kart.speed < top) kart.speed += G.MAX_SPEED * 0.40 * dt;
  else kart.speed = Math.max(top, kart.speed - G.MAX_SPEED * 0.55 * dt);
  kart.speed = clamp(kart.speed, 0, G.MAX_SPEED * 1.34);

  // Steering target: racing line plus a personal lane, shortcut line for
  // the brave, and a swerve away from slicks just ahead.
  let target = clamp(-seg.curve * 0.13, -0.72, 0.72) + kart.aiLane * 0.35;
  const idx = segmentIndexAt(kart.z);
  const approachingShortcut = idx > G.shortcut.from - 26 && idx < G.shortcut.to;
  if (approachingShortcut && kart.racer.skill > 0.945) target = 1.62;
  for (const trap of G.traps) {
    const dz = trap.z - kart.z;
    if (dz > 0 && dz < 2600 && Math.abs(trap.offset - kart.offset) < 0.55) {
      target = trap.offset + (kart.offset < trap.offset ? -0.85 : 0.85);
    }
  }
  for (const other of G.karts) {
    if (other === kart) continue;
    const dz = other.z - kart.z;
    if (dz > 0 && dz < 1500 && Math.abs(other.offset - kart.offset) < 0.4) {
      target = other.offset + (kart.offset < other.offset ? -0.8 : 0.8);
    }
  }
  if (kart.spinT <= 0) {
    const rate = dt * 1.9 * (0.3 + kart.speed / G.MAX_SPEED);
    kart.offset += clamp(target - kart.offset, -rate, rate);
    kart.offset -= here.curve * Math.pow(kart.speed / G.MAX_SPEED, 2) * dt * 0.16;
    kart.offset = clamp(kart.offset, -2.3, 2.3);
    kart.steerVis = lerp(kart.steerVis, clamp((target - kart.offset) * 2, -1, 1), Math.min(1, dt * 6));
  }
  // Visual drift through the big bends, paying out a small boost.
  if (Math.abs(here.curve) > 3.1 && kart.speed > G.MAX_SPEED * 0.6 && kart.spinT <= 0) {
    kart.driftDir = Math.sign(here.curve);
    kart.driftCharge = Math.min(1.2, kart.driftCharge + dt);
    if (Math.random() < 0.6) smokeAt(kart.screenX, kart.screenY - 4, kart.screenScale, kart.driftDir);
  } else if (kart.driftDir !== 0) {
    if (kart.driftCharge > 0.7) kart.boostT = Math.max(kart.boostT, 0.8);
    kart.driftDir = 0; kart.driftCharge = 0;
  }
  // Spend items after a human-ish pause.
  if (kart.item && kart.spinT <= 0) {
    kart.aiUseT -= dt;
    if (kart.aiUseT <= 0) {
      useItem(kart);
      kart.aiUseT = 2.5 + Math.random() * 4;
    }
  }
  advanceKart(kart, dt);
}
