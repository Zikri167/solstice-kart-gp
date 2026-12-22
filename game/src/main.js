// Solstice Kart GP — main loop and race state machine.
// States: menu (attract drive) -> countdown -> race -> results.
// Screenshot poses (?shot=1..4) freeze one staged moment of the real game.
'use strict';
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function startRace() {
  resetRace();
  G.state = 'countdown';
  G.countdown = 3.2;
  G.countShown = 9;
  G.paused = false;
  G.cameraZ = G.player.z - G.PLAYER_Z;
  AudioSys.unlock();
}
function update(dt) {
  G.animTime += dt;
  if (G.paused) return;
  if (G.state === 'menu') {
    G.attractZ += G.MAX_SPEED * 0.42 * dt;
    G.player.z = G.attractZ;
    G.player.offset = Math.sin(G.animTime * 0.35) * 0.35;
    G.player.speed = G.MAX_SPEED * 0.42;
    G.player.steerVis = Math.cos(G.animTime * 0.35) * 0.5;
    G.cameraZ = G.player.z - G.PLAYER_Z;
    // Rivals cruise ahead in the attract scene.
    G.karts.forEach((kart, i) => {
      if (kart.isPlayer) return;
      kart.z = G.attractZ + 2600 + i * 2400;
      kart.offset = Math.sin(G.animTime * 0.5 + i * 1.7) * 0.55;
      kart.speed = G.MAX_SPEED * 0.42;
    });
    updateEffects(dt);
    return;
  }
  if (G.state === 'countdown') {
    G.countdown -= dt;
    const shown = Math.ceil(G.countdown);
    if (shown !== G.countShown && shown >= 1 && shown <= 3) {
      G.countShown = shown;
      AudioSys.countBeep(false);
    }
    if (G.countdown <= 0) {
      G.state = 'race';
      showBanner('GO!', '#3fe06a', 1.0);
      AudioSys.countBeep(true);
    }
    G.cameraZ = G.player.z - G.PLAYER_Z;
    updateEffects(dt);
    return;
  }
  if (G.state === 'race' || G.state === 'results') {
    if (G.state === 'race') G.raceTime += dt;
    if (!G.player.finished) updatePlayer(dt);
    else {
      // Player coasts past the line while the field finishes.
      G.player.speed = Math.max(G.MAX_SPEED * 0.4, G.player.speed - G.MAX_SPEED * 0.2 * dt);
      advanceKart(G.player, dt);
    }
    for (const kart of G.karts) {
      if (!kart.isPlayer) updateAI(kart, dt);
      updateRoulette(kart, dt);
    }
    updateProjectiles(dt);
    updateCollisions();
    updatePositions();
    G.cameraZ = G.player.z - G.PLAYER_Z;
    if (G.resultsDelay > 0) {
      G.resultsDelay -= dt;
      if (G.resultsDelay <= 0 && G.state === 'race') {
        G.state = 'results';
        confettiBurst(90);
      }
    }
    if (G.state === 'results' && Math.random() < dt * 0.7) confettiBurst(14);
    updateEffects(dt);
  }
}
function render() {
  ctx.save();
  if (G.shake > 0) {
    ctx.translate((Math.random() - 0.5) * G.shake, (Math.random() - 0.5) * G.shake);
  }
  renderRoad(ctx);
  drawEffects(ctx);
  ctx.restore();
  if (G.state === 'menu') drawMenu(ctx);
  else if (G.state === 'results') drawResults(ctx);
  else {
    drawHUD(ctx);
    if (G.state === 'countdown') drawCountdown(ctx);
  }
  if (G.paused) drawPause(ctx);
}
let lastTs = 0;
function frame(ts) {
  requestAnimationFrame(frame);
  if (!lastTs) lastTs = ts;
  let dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;
  if (!G.frozen) {
    update(dt);
    AudioSys.update(dt);
  }
  render();
}

// ---- Screenshot poses: staged moments of the real simulation ----
function poseShot(n) {
  resetRace();
  G.frozen = true;
  G.animTime = 12.4;
  const p = G.player;
  const place = (kart, dz, offset, speedPct) => {
    kart.z = p.z + dz;
    kart.prevZ = kart.z;
    kart.offset = offset;
    kart.speed = G.MAX_SPEED * (speedPct || 0.9);
  };
  if (n === 1) {
    // Cover: lap 2, 3rd place, drift boost firing, rivals ahead,
    // item boxes and a boost pad in view, solar boost in the slot.
    G.state = 'race';
    const itemSeg = G.itemRows[3].seg;
    p.z = G.trackLength + (itemSeg - 10) * G.SEG;
    p.offset = -0.28; p.speed = G.MAX_SPEED * 1.18;
    p.boostT = 1.4; p.driftDir = 1; p.driftCharge = 1.2; p.driftReady = true;
    p.steerVis = 0.8; p.item = 'boost'; p.lap = 2;
    G.raceTime = 27.8;
    place(G.karts[1], 2100, 0.34, 0.97);   // MIRA ahead right
    place(G.karts[2], 4700, -0.72, 0.96);  // KOBO further ahead
    place(G.karts[3], -2600, 0.5, 0.95);
    place(G.karts[4], -5200, -0.45, 0.94);
    place(G.karts[5], -8400, 0.2, 0.93);
    place(G.karts[6], -11800, -0.2, 0.92);
    place(G.karts[7], -15400, 0.45, 0.91);
    showBanner('DRIFT BOOST!', '#7df0ff', 2.0);
    for (let i = 0; i < 26; i++) smokeAt(560 + Math.random() * 170, 688 - Math.random() * 26, 1.5, 1);
    for (let i = 0; i < 16; i++) flameAt(580 + Math.random() * 120, 650 + Math.random() * 40, 1.7);
  } else if (n === 2) {
    // Grid: eight karts under the gantry, countdown at 2.
    G.state = 'countdown';
    G.countdown = 1.45;
    p.z = -5600; p.prevZ = p.z; p.offset = 0; p.speed = 0;
    place(G.karts[1], 5200, -0.88, 0);
    place(G.karts[2], 4600, 0.78, 0);
    place(G.karts[3], 3900, -0.45, 0);
    place(G.karts[4], 3300, 0.45, 0);
    place(G.karts[5], 2600, -0.50, 0);
    place(G.karts[6], 1900, 0.55, 0);
    place(G.karts[7], 1200, -0.68, 0);
    G.karts.forEach((kart) => { kart.speed = 0; });
  } else if (n === 3) {
    // Final lap on the dirt shortcut, drift charged, homing comet ready,
    // rival and shortcut cones ahead.
    G.state = 'race';
    p.z = 2 * G.trackLength + (G.shortcut.from + 9) * G.SEG;
    p.offset = 1.58; p.speed = G.MAX_SPEED * 1.02;
    p.driftDir = 1; p.driftCharge = 1.45; p.driftReady = true;
    p.steerVis = 0.85; p.item = 'comet'; p.lap = 3;
    G.raceTime = 46.5;
    place(G.karts[1], 2500, 0.42, 0.97);
    place(G.karts[2], -1900, -0.4, 0.96);
    place(G.karts[3], -4700, 0.5, 0.95);
    place(G.karts[4], -7600, -0.3, 0.94);
    place(G.karts[5], -10800, 0.25, 0.93);
    place(G.karts[6], -14200, -0.5, 0.92);
    place(G.karts[7], -17800, 0.1, 0.91);
    G.projectiles.push({
      owner: p, homing: true, z: p.z + 1500, offset: 1.05,
      speed: G.MAX_SPEED * 1.38, life: 4, spin: 1,
    });
    showBanner('FINAL LAP!', '#ffd94d', 2.0);
    for (let i = 0; i < 30; i++) smokeAt(545 + Math.random() * 200, 692 - Math.random() * 30, 1.6, 1);
    floater('SHORTCUT!', G.W / 2, 238, '#ffb02e', 40);
  } else if (n === 4) {
    // Results: player wins, full table, confetti over the sunset straight.
    G.state = 'results';
    p.z = 3 * G.trackLength + 5200;
    p.offset = 0; p.speed = G.MAX_SPEED * 0.5;
    p.finished = true; p.finishTime = 52.4; p.lap = 3;
    G.raceTime = 52.4;
    const gaps = [0, 2.8, 5.1, 8.4, 11.9, 15.2, 19.6, 24.3];
    G.karts.forEach((kart, i) => {
      if (kart.isPlayer) return;
      kart.z = p.z - 1800 - i * 2600;
      kart.offset = (i % 2 === 0 ? -0.4 : 0.4);
      kart.speed = G.MAX_SPEED * 0.8;
      kart.finished = true;
      kart.finishTime = 52.4 + gaps[i] * 0.55;
      kart.lap = 3;
    });
    confettiBurst(220);
    for (const pt of G.particles) pt.y = Math.random() * G.H * 0.85;
  }
  G.cameraZ = p.z - G.PLAYER_Z;
  updatePositions();
  // One warm render so screen positions exist for effects, then freeze.
  render();
}

buildTrack();
resetRace();
G.state = 'menu';
G.attractZ = G.trackLength * 0.08;
initInput(canvas);
const shotParam = new URLSearchParams(location.search).get('shot');
if (shotParam) {
  G.shot = parseInt(shotParam, 10) || 0;
  if (G.shot >= 1 && G.shot <= 4) poseShot(G.shot);
}
// Test hooks (also handy for curious players in the console).
window.__game = G;
window.__startRace = startRace;
window.__useItem = () => useItem(G.player);
requestAnimationFrame(frame);
