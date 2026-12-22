// Kart state and physics: throttle, steering against the centrifugal push
// of curves, off-road drag, the dirt shortcut, drift charging that pays
// out as a boost, spins, laps and finishing. AI steering lives in ai.js,
// items in items.js.
'use strict';
function makeKart(racer, isPlayer) {
  return {
    racer: racer, isPlayer: isPlayer,
    z: 0, prevZ: 0, offset: 0, speed: 0,
    steerVis: 0, driftDir: 0, driftCharge: 0, driftReady: false,
    boostT: 0, spinT: 0, invincibleT: 0, invincibleVis: false,
    item: null, rouletteT: 0, rouletteItem: null,
    pos: 8, lap: 1, finished: false, finishTime: 0,
    aiUseT: 2 + Math.random() * 4, aiLane: (Math.random() - 0.5) * 0.9,
    screenX: 0, screenY: 0, screenScale: 1, bounce: Math.random() * 9,
    shortcutting: false,
  };
}
// Grid: two columns staggered behind the line, player at the back so the
// whole field is in view at the start and the comeback items matter.
function resetRace() {
  G.karts = G.RACERS.map((r, i) => makeKart(r, i === 0));
  G.player = G.karts[0];
  const order = [1, 2, 3, 4, 5, 6, 7, 0]; // grid slots front to back
  order.forEach((kartIdx, slot) => {
    const kart = G.karts[kartIdx];
    const row = Math.floor(slot / 2);
    kart.z = -650 - slot * 470;
    kart.prevZ = kart.z;
    kart.offset = slot % 2 === 0 ? -0.42 : 0.42;
    kart.pos = slot + 1;
  });
  G.projectiles = [];
  G.traps = [];
  G.particles = [];
  G.floaters = [];
  G.raceTime = 0;
  G.bannerT = 0;
  G.resultsDelay = 0;
  for (const row of G.itemRows) for (const box of row.boxes) { box.active = true; box.respawn = 0; }
  updatePositions();
}
function updatePositions() {
  const sorted = [...G.karts].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.z - a.z;
  });
  sorted.forEach((kart, i) => { kart.pos = i + 1; });
  return sorted;
}
function kartLap(kart) {
  return clamp(Math.floor(kart.z / G.trackLength) + 1, 1, G.LAPS);
}
function onShortcut(kart) {
  const idx = segmentIndexAt(kart.z);
  return idx >= G.shortcut.from && idx <= G.shortcut.to && kart.offset > 0.95 && kart.offset < 2.45;
}

function updatePlayer(dt) {
  const p = G.player;
  const seg = findSegment(p.z);
  const speedPct = p.speed / G.MAX_SPEED;
  const steer = p.spinT > 0 ? 0 : Input.steer();
  p.steerVis = lerp(p.steerVis, steer, Math.min(1, dt * 10));
  p.shortcutting = onShortcut(p);

  // Drift: hold Shift while steering at speed to charge; release for boost.
  const wantDrift = Input.drifting() && steer !== 0 && p.speed > G.MAX_SPEED * 0.42 && p.spinT <= 0;
  if (wantDrift) {
    if (p.driftDir === 0) p.driftDir = Math.sign(steer);
    p.driftCharge = Math.min(1.6, p.driftCharge + dt);
    if (p.driftCharge >= 0.55 && !p.driftReady) {
      p.driftReady = true;
      AudioSys.driftReady();
      floater('DRIFT BOOST READY!', G.W / 2, G.H - 210, '#7df0ff', 34);
    }
    smokeAt(p.screenX - p.driftDir * 90, p.screenY - 8, 1.5, p.driftDir);
    smokeAt(p.screenX + p.driftDir * 40, p.screenY - 4, 1.2, p.driftDir);
  } else if (p.driftDir !== 0) {
    if (p.driftCharge >= 0.55 && p.spinT <= 0) {
      p.boostT = Math.max(p.boostT, 0.85 + p.driftCharge * 0.75);
      showBanner('DRIFT BOOST!', '#7df0ff', 1.1);
      AudioSys.boost();
      sparkBurst(p.screenX, p.screenY - 30, '#7df0ff', 22, 1.4);
    }
    p.driftDir = 0; p.driftCharge = 0; p.driftReady = false;
  }

  // Longitudinal physics.
  const boosting = p.boostT > 0 || p.invincibleT > 0;
  const topSpeed = G.MAX_SPEED * (p.boostT > 0 ? 1.34 : p.invincibleT > 0 ? 1.22 : 1);
  if (p.spinT > 0) {
    p.speed = Math.max(G.MAX_SPEED * 0.16, p.speed - G.MAX_SPEED * 1.4 * dt);
  } else if (Input.gas() || boosting) {
    p.speed += (boosting ? G.MAX_SPEED * 0.85 : G.MAX_SPEED * 0.42) * dt;
  } else if (Input.brake()) {
    p.speed -= G.MAX_SPEED * 0.95 * dt;
  } else {
    p.speed -= G.MAX_SPEED * 0.16 * dt;
  }
  if (Input.brake() && p.spinT <= 0) p.speed -= G.MAX_SPEED * 0.5 * dt;
  const offRoad = Math.abs(p.offset) > 1.04 && !p.shortcutting;
  if (offRoad && p.speed > G.MAX_SPEED * 0.34) {
    p.speed -= G.MAX_SPEED * 0.85 * dt;
    if (Math.random() < 0.5) smokeAt(p.screenX, p.screenY - 6, 1.1, 0);
  }
  p.speed = clamp(p.speed, 0, topSpeed);
  if (!boosting && p.speed > G.MAX_SPEED) p.speed = Math.max(G.MAX_SPEED, p.speed - G.MAX_SPEED * 0.6 * dt);

  // Lateral physics: steering plus centrifugal push out of curves.
  const steerRate = dt * (p.driftDir !== 0 ? 2.9 : 2.15) * (0.35 + speedPct * 0.85);
  p.offset += steer * steerRate;
  p.offset -= seg.curve * speedPct * speedPct * dt * 0.19;
  if (Math.abs(p.offset) > 2.55) {
    p.offset = Math.sign(p.offset) * 2.55;
    p.speed *= 0.985;
    if (speedPct > 0.5) { G.shake = Math.max(G.shake, 3); }
  }
  advanceKart(p, dt);
  if (Input.itemPressed) { useItem(p); Input.itemPressed = false; }
}

// Shared movement: distance, shortcut bonus, lap/finish bookkeeping,
// pickups, boost pads and timers for every kart.
function advanceKart(kart, dt) {
  kart.prevZ = kart.z;
  let dz = kart.speed * dt;
  kart.shortcutting = onShortcut(kart);
  if (kart.shortcutting) dz *= 1.38; // the dirt line really is shorter
  kart.z += dz;
  if (kart.boostT > 0) kart.boostT -= dt;
  if (kart.spinT > 0) kart.spinT -= dt;
  if (kart.invincibleT > 0) kart.invincibleT -= dt;
  kart.invincibleVis = kart.invincibleT > 0;

  const newLap = kartLap(kart);
  if (newLap > kart.lap && !kart.finished) {
    kart.lap = newLap;
    if (kart.isPlayer && G.state === 'race') {
      if (newLap === G.LAPS) { showBanner('FINAL LAP!', '#ffd94d', 2.0); AudioSys.fanfare(); }
      else { showBanner('LAP ' + newLap + ' / ' + G.LAPS, '#ffffff', 1.6); AudioSys.blip(740, 0.14); }
    }
  }
  if (!kart.finished && kart.z >= G.LAPS * G.trackLength) {
    kart.finished = true;
    kart.finishTime = G.raceTime;
    if (kart.isPlayer) {
      updatePositions();
      showBanner('FINISH — ' + ordinal(kart.pos) + '!', '#ffd94d', 2.6);
      AudioSys.fanfare();
      confettiBurst(130);
      G.resultsDelay = 2.4;
    }
  }
  checkPickups(kart);
  checkBoostPads(kart);
  checkTraps(kart);
}

// Kart-to-kart contact: gentle shoving, or a spin if one has phoenix wings.
function updateCollisions() {
  for (let i = 0; i < G.karts.length; i++) {
    for (let j = i + 1; j < G.karts.length; j++) {
      const a = G.karts[i], b = G.karts[j];
      if (Math.abs(a.z - b.z) < 420 && Math.abs(a.offset - b.offset) < 0.34) {
        const push = (a.offset < b.offset ? -1 : 1) * 0.012;
        a.offset += push; b.offset -= push;
        if (a.invincibleT > 0 && b.spinT <= 0) spinKart(b, a);
        else if (b.invincibleT > 0 && a.spinT <= 0) spinKart(a, b);
        else {
          const slower = a.speed < b.speed ? a : b;
          const faster = slower === a ? b : a;
          faster.speed = Math.max(slower.speed, faster.speed - G.MAX_SPEED * 0.10);
          if (a.isPlayer || b.isPlayer) { G.shake = Math.max(G.shake, 2.5); AudioSys.thud(); }
        }
      }
    }
  }
}
function spinKart(kart, byKart) {
  if (kart.invincibleT > 0 || kart.spinT > 0) return;
  kart.spinT = 1.5;
  kart.driftDir = 0; kart.driftCharge = 0; kart.driftReady = false;
  for (let i = 0; i < 6; i++) starAt(kart.screenX, kart.screenY - 90 * kart.screenScale, kart.screenScale);
  if (kart.isPlayer) {
    showBanner('SPUN OUT!', '#ff5d8f', 1.4);
    G.shake = 7;
    AudioSys.spin();
  } else if (byKart && byKart.isPlayer) {
    floater('HIT ' + kart.racer.name + '!', G.W / 2, 240, '#ffd94d', 36);
    AudioSys.thud();
  }
}
