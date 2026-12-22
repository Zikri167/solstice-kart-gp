// The Solstice Circuit: a loop of road segments with curves, hills, a dirt
// shortcut that cuts the long east bend, item-box rows, boost pads and
// roadside scenery. Built once at load; rendering lives in render-road.js.
'use strict';

function lastY() {
  const n = G.segments.length;
  return n === 0 ? 0 : G.segments[n - 1].p2.world.y;
}
function addSegment(curve, y) {
  const n = G.segments.length;
  G.segments.push({
    index: n,
    curve: curve,
    p1: { world: { x: 0, y: lastY(), z: n * G.SEG }, camera: {}, screen: {} },
    p2: { world: { x: 0, y: y, z: (n + 1) * G.SEG }, camera: {}, screen: {} },
    sprites: [],
    render: null,
    fog: 0,
  });
}
function addRoad(enter, hold, leave, curve, dy) {
  const startY = lastY();
  const endY = startY + (dy || 0) * G.SEG;
  const total = enter + hold + leave;
  for (let n = 0; n < enter; n++) addSegment(curve * (n / enter), lerp(startY, endY, n / total));
  for (let n = 0; n < hold; n++) addSegment(curve, lerp(startY, endY, (enter + n) / total));
  for (let n = 0; n < leave; n++) addSegment(curve * (1 - n / leave), lerp(startY, endY, (enter + hold + n) / total));
}
const addStraight = (n) => addRoad(n, n, n, 0, 0);
const addCurve = (n, curve, dy) => addRoad(n, n, n, curve, dy || 0);
const addHill = (n, dy) => addRoad(n, n, n, 0, dy);

function buildTrack() {
  G.segments = [];
  // Start/finish straight under the gantry, then the circuit unfolds:
  // harbour sweeper, hill climb, S-bends, the long east bend (shortcut),
  // a downhill esses and the sunset straight back to the line.
  addStraight(14);            // start straight
  addCurve(16, 2.2, 6);       // harbour sweeper right, gentle climb
  addStraight(8);
  addCurve(14, -3.4, 10);     // cliff hairpin left, climbing
  addHill(12, 14);            // up to the lighthouse crest
  addCurve(12, 3.0, -8);      // crest sweeper, dropping
  addStraight(8);
  addCurve(12, -2.4, 0);      // S-bend left
  addCurve(12, 2.8, 4);       // S-bend right
  addStraight(10);
  addCurve(20, 4.2, 0);       // the long east bend — shortcut cuts this
  addStraight(8);
  addCurve(14, -3.8, -12);    // downhill esses left
  addCurve(12, 3.2, -6);      // esses right
  addHill(10, -8);            // down to the shore
  addCurve(14, -2.0, 0);      // shore bend
  addStraight(12);            // sunset straight
  addCurve(14, -3.0, 8);      // palm grove climb
  addHill(10, 10);            // ridge crest
  addCurve(16, 3.6, -10);     // ridge sweeper dropping
  addStraight(8);
  addCurve(12, -2.6, -8);     // harbour return left
  addCurve(12, 2.2, 0);       // harbour return right
  addCurve(18, -4.0, 6);      // the long lighthouse bend
  addStraight(10);
  addHill(12, -6);            // final descent
  addCurve(12, 2.6, 0);       // final kink onto the start straight

  // Close the loop vertically: ease every height back so the last segment
  // meets the first at y = 0.
  const n = G.segments.length;
  const endY = G.segments[n - 1].p2.world.y;
  for (let i = 0; i < n; i++) {
    const t = i / n;
    G.segments[i].p1.world.y -= endY * t;
    G.segments[i].p2.world.y -= endY * ((i + 1) / n);
  }
  G.trackLength = n * G.SEG;

  // The shortcut: a dirt strip on the outside (right) of the east bend.
  const eastStart = 358;
  const eastEnd = 408;
  G.shortcut = { from: eastStart, to: eastEnd };
  for (let i = eastStart; i <= eastEnd; i++) G.segments[i].shortcut = true;

  // Item-box rows: three floating boxes across the road, six rows a lap.
  G.itemRows = [];
  [0.055, 0.21, 0.36, 0.50, 0.70, 0.86].forEach((f) => {
    const seg = Math.floor(n * f);
    G.itemRows.push({
      seg: seg,
      boxes: [-0.58, 0, 0.58].map((offset) => ({ offset: offset, active: true, respawn: 0 })),
    });
  });
  // Boost pads: chevron plates, one racing-line pad per stretch.
  G.boostPads = [];
  [[0.13, -0.35], [0.30, 0.3], [0.44, 0], [(Math.floor(n * 0.50) - 4) / n, 0.62], [0.76, -0.3], [0.93, 0.25]].forEach(([f, offset]) => {
    G.boostPads.push({ seg: Math.floor(n * f), offset: offset });
  });

  decorateTrack(n);
}

// Roadside scenery, placed deterministically: palms and lamps everywhere,
// grandstands and billboards near the start, cones guarding the shortcut.
function decorateTrack(n) {
  G.rngState = 987654321;
  for (let i = 0; i < n; i++) {
    const seg = G.segments[i];
    const nearStart = i < 26 || i > n - 14;
    if (nearStart && i % 5 === 0) {
      seg.sprites.push({ type: 'stand', offset: -3.0 });
      seg.sprites.push({ type: 'stand', offset: 3.0 });
    }
    if (i % 14 === 4) seg.sprites.push({ type: 'billboard', offset: (i % 28 === 4 ? -2.75 : 2.75), seed: i });
    if (i % 5 === 2) seg.sprites.push({ type: 'palm', offset: -1.9 - srand() * 1.6, seed: i * 3 + 1 });
    if (i % 6 === 3) seg.sprites.push({ type: 'palm', offset: 1.9 + srand() * 1.6, seed: i * 5 + 2 });
    if (i % 11 === 6) seg.sprites.push({ type: 'lamp', offset: (i % 22 === 6 ? -1.45 : 1.45) });
    if (i % 17 === 8) seg.sprites.push({ type: 'rock', offset: (srand() > 0.5 ? 1 : -1) * (2.2 + srand() * 2) });
    if (seg.shortcut && i % 3 === 0) seg.sprites.push({ type: 'cone', offset: 2.35 });
    if (i === G.shortcut.from - 6 || i === G.shortcut.from + 24) seg.sprites.push({ type: 'sign-shortcut', offset: 2.75 });
    if (i === Math.floor(n * 0.30)) seg.sprites.push({ type: 'sign-drift', offset: -1.8 });
    if (i === Math.floor(n * 0.82)) seg.sprites.push({ type: 'sign-items', offset: 1.8 });
  }
}

function findSegment(z) {
  const zz = ((z % G.trackLength) + G.trackLength) % G.trackLength;
  return G.segments[Math.floor(zz / G.SEG) % G.segments.length];
}
function segmentIndexAt(z) {
  const zz = ((z % G.trackLength) + G.trackLength) % G.trackLength;
  return Math.floor(zz / G.SEG) % G.segments.length;
}
// Did a kart travelling prevZ -> newZ (absolute distance) cross the track
// position targetZ (0..trackLength) during this step, on any lap?
function crossed(prevZ, newZ, targetZ) {
  const lapBase = Math.floor(prevZ / G.trackLength) * G.trackLength;
  for (let k = -1; k <= 1; k++) {
    const t = lapBase + k * G.trackLength + targetZ;
    if (prevZ < t && newZ >= t) return true;
  }
  return false;
}
// Minimap outline: a closed wiggly loop, points by progress fraction.
G.minimapPts = (() => {
  const pts = [];
  for (let i = 0; i < 240; i++) {
    const t = (i / 240) * Math.PI * 2;
    const r = 1 + 0.22 * Math.sin(t * 3 + 0.7) + 0.12 * Math.sin(t * 5);
    pts.push({ x: Math.cos(t) * r, y: Math.sin(t) * r * 0.72 });
  }
  return pts;
})();
