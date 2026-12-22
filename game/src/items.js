// Items: floating item boxes, the roulette draw weighted by position,
// and the five effects — solar boost, ember shot, tidepool slick,
// homing comet and the phoenix-wings comeback.
'use strict';
function drawItemFor(kart) {
  const table = G.ITEM_TABLE[clamp(kart.pos, 1, 8) - 1];
  return table[Math.floor(Math.random() * table.length)];
}
function checkPickups(kart) {
  if (kart.item || kart.rouletteT > 0 || kart.finished) return;
  for (const row of G.itemRows) {
    if (!crossed(kart.prevZ, kart.z, row.seg * G.SEG)) continue;
    for (const box of row.boxes) {
      if (box.active && Math.abs(kart.offset - box.offset) < 0.42) {
        box.active = false;
        box.respawn = 6;
        kart.rouletteT = 0.9;
        kart.rouletteItem = 'boost';
        if (kart.isPlayer) AudioSys.pickup();
        return;
      }
    }
  }
}
function checkBoostPads(kart) {
  if (kart.spinT > 0) return;
  for (const pad of G.boostPads) {
    if (crossed(kart.prevZ, kart.z, pad.seg * G.SEG) && Math.abs(kart.offset - pad.offset) < 0.48) {
      kart.boostT = Math.max(kart.boostT, 1.15);
      if (kart.isPlayer) {
        floater('BOOST PAD!', G.W / 2, G.H - 250, '#ffb02e', 32);
        AudioSys.boost();
      }
      sparkBurst(kart.screenX, kart.screenY - 20, '#ffb02e', 14, kart.screenScale);
    }
  }
}
function updateRoulette(kart, dt) {
  if (kart.rouletteT <= 0) return;
  kart.rouletteT -= dt;
  const idx = Math.floor(G.animTime * 14) % G.ITEM_ORDER.length;
  kart.rouletteItem = G.ITEM_ORDER[idx];
  if (kart.isPlayer && Math.random() < 0.35) AudioSys.rouletteTick();
  if (kart.rouletteT <= 0) {
    kart.item = drawItemFor(kart);
    if (kart.isPlayer) {
      floater('+ ' + G.ITEMS[kart.item].name, 150, G.H - 150, G.ITEMS[kart.item].color, 30);
      AudioSys.pickup();
    }
  }
}
function useItem(kart) {
  if (!kart.item || kart.spinT > 0 || G.state !== 'race') return;
  const item = kart.item;
  kart.item = null;
  if (item === 'boost') {
    kart.boostT = Math.max(kart.boostT, 1.9);
    if (kart.isPlayer) { showBanner('SOLAR BOOST!', '#ffb02e', 1.1); AudioSys.boost(); }
  } else if (item === 'shot' || item === 'comet') {
    G.projectiles.push({
      owner: kart, homing: item === 'comet',
      z: kart.z + 700, offset: kart.offset,
      speed: G.MAX_SPEED * (item === 'comet' ? 1.38 : 1.55),
      life: 4.5, spin: 0,
    });
    if (kart.isPlayer) {
      floater(item === 'comet' ? 'HOMING COMET AWAY!' : 'EMBER SHOT!', G.W / 2, 250,
        G.ITEMS[item].color, 34);
      AudioSys.fire();
    }
  } else if (item === 'slick') {
    G.traps.push({ owner: kart, z: kart.z - 800, offset: kart.offset, life: 26 });
    if (kart.isPlayer) { floater('SLICK DROPPED!', G.W / 2, 250, '#2e9fe3', 32); AudioSys.blip(300, 0.15); }
  } else if (item === 'phoenix') {
    kart.invincibleT = 6.5;
    kart.boostT = Math.max(kart.boostT, 2.2);
    if (kart.isPlayer) { showBanner('PHOENIX WINGS!', '#ffd94d', 1.6); AudioSys.fanfare(); }
    sparkBurst(kart.screenX, kart.screenY - 60, '#ffd94d', 30, kart.screenScale);
  }
}
function updateProjectiles(dt) {
  for (const pr of G.projectiles) {
    pr.life -= dt;
    pr.spin += dt * 9;
    if (pr.homing) {
      let target = null, best = 16000;
      for (const kart of G.karts) {
        if (kart === pr.owner || kart.finished) continue;
        const dz = kart.z - pr.z;
        if (dz > 0 && dz < best) { best = dz; target = kart; }
      }
      if (target) pr.offset += clamp(target.offset - pr.offset, -dt * 2.6, dt * 2.6);
    }
    pr.z += pr.speed * dt;
    for (const kart of G.karts) {
      if (kart === pr.owner || kart.finished) continue;
      if (Math.abs(kart.z - pr.z) < 460 && Math.abs(kart.offset - pr.offset) < 0.40) {
        if (kart.invincibleT <= 0) {
          spinKart(kart, pr.owner);
          sparkBurst(kart.screenX, kart.screenY - 50, pr.homing ? '#b46bff' : '#ff8a2e', 26, kart.screenScale);
        }
        pr.life = 0;
        break;
      }
    }
  }
  G.projectiles = G.projectiles.filter((pr) => pr.life > 0);
  for (const trap of G.traps) trap.life -= dt;
  G.traps = G.traps.filter((trap) => trap.life > 0);
  for (const row of G.itemRows) {
    for (const box of row.boxes) {
      if (!box.active) {
        box.respawn -= dt;
        if (box.respawn <= 0) box.active = true;
      }
    }
  }
}
function checkTraps(kart) {
  if (kart.spinT > 0 || kart.invincibleT > 0) return;
  for (const trap of G.traps) {
    if (trap.owner === kart) continue;
    if (Math.abs(kart.z - trap.z) < 420 && Math.abs(kart.offset - trap.offset) < 0.38) {
      trap.life = 0;
      spinKart(kart, trap.owner);
      sparkBurst(kart.screenX, kart.screenY - 30, '#2e9fe3', 20, kart.screenScale);
      return;
    }
  }
}
