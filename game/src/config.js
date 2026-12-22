// Solstice Kart GP — shared constants, the eight racers and the item catalog.
// Everything in the game hangs off the single global G so the plain script
// files can cooperate without a build step or modules.
'use strict';
const G = {
  W: 1280, H: 720,
  SEG: 200,              // world length of one road segment
  RUMBLE: 3,             // segments per red/white kerb band
  ROAD_W: 2100,          // half-width of the road in world units
  CAM_H: 1150,           // camera height above the road
  CAM_DEPTH: 0.84,       // 1 / tan(fieldOfView / 2)
  DRAW: 96,             // segments drawn ahead of the camera
  MAX_SPEED: 12500,      // world units per second at full throttle
  LAPS: 3,
  state: 'menu',         // menu | countdown | race | results
  paused: false,
  frozen: false,         // screenshot pose: render one fixed moment
  animTime: 0,
  raceTime: 0,
  countdown: 0,
  countShown: 9,
  cameraZ: 0,
  attractZ: 0,
  segments: [],
  trackLength: 0,
  shortcut: { from: 0, to: 0 },
  itemRows: [],          // [{seg, boxes:[{offset, active, respawn}]}]
  boostPads: [],         // [{seg, offset}]
  karts: [],
  player: null,
  projectiles: [],
  traps: [],
  particles: [],
  floaters: [],
  banner: '',
  bannerT: 0,
  bannerColor: '#ffd94d',
  resultsDelay: 0,
  shake: 0,
  shot: 0,
};
G.PLAYER_Z = G.CAM_H * G.CAM_DEPTH; // camera sits this far behind the player kart

// Eight original racers: name, kart paint, helmet, suit and AI skill.
G.RACERS = [
  { name: 'YOU',   paint: '#ffcf3f', trim: '#e33f2e', helmet: '#e33f2e', suit: '#20306e', skin: '#f2b183', skill: 1.0 },
  { name: 'MIRA',  paint: '#2ec4b6', trim: '#0b5e57', helmet: '#ffffff', suit: '#0b5e57', skin: '#8d5a3b', skill: 0.972 },
  { name: 'KOBO',  paint: '#7b4dff', trim: '#ffd94d', helmet: '#ffd94d', suit: '#3a1d7a', skin: '#f2b183', skill: 0.961 },
  { name: 'SABLE', paint: '#23232e', trim: '#ff5d8f', helmet: '#ff5d8f', suit: '#23232e', skin: '#c98a5e', skill: 0.955 },
  { name: 'PIP',   paint: '#58c24a', trim: '#ffffff', helmet: '#58c24a', suit: '#1e5c17', skin: '#f7c9a0', skill: 0.948 },
  { name: 'ORIN',  paint: '#ff7a1a', trim: '#20306e', helmet: '#20306e', suit: '#8a3c00', skin: '#8d5a3b', skill: 0.941 },
  { name: 'LUX',   paint: '#f4f6ff', trim: '#2e7fe3', helmet: '#2e7fe3', suit: '#2e7fe3', skin: '#f2b183', skill: 0.934 },
  { name: 'VESK',  paint: '#c21847', trim: '#ffd94d', helmet: '#23232e', suit: '#6e0f2c', skin: '#c98a5e', skill: 0.926 },
];

// Five original items. Position decides the draw: leaders get defence,
// the back of the field gets the comeback wings.
G.ITEMS = {
  boost:   { id: 'boost',   name: 'SOLAR BOOST',   tag: 'BOOST',  color: '#ffb02e' },
  shot:    { id: 'shot',    name: 'EMBER SHOT',    tag: 'SHOT',   color: '#ff5a2e' },
  slick:   { id: 'slick',   name: 'TIDEPOOL SLICK', tag: 'SLICK', color: '#2e9fe3' },
  comet:   { id: 'comet',   name: 'HOMING COMET',  tag: 'COMET',  color: '#b46bff' },
  phoenix: { id: 'phoenix', name: 'PHOENIX WINGS', tag: 'WINGS',  color: '#ffd94d' },
};
G.ITEM_ORDER = ['boost', 'shot', 'slick', 'comet', 'phoenix'];

// Weighted item draw by race position (1st .. 8th).
G.ITEM_TABLE = [
  ['slick', 'slick', 'shot', 'boost'],
  ['slick', 'shot', 'shot', 'boost', 'comet'],
  ['shot', 'boost', 'comet', 'slick'],
  ['boost', 'comet', 'shot', 'boost'],
  ['boost', 'comet', 'boost', 'phoenix'],
  ['comet', 'boost', 'phoenix', 'comet'],
  ['phoenix', 'comet', 'boost', 'phoenix'],
  ['phoenix', 'phoenix', 'comet', 'boost'],
];

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;
const overlap = (x1, w1, x2, w2, pct) => {
  const half = (pct || 1) / 2;
  return !(x1 + w1 * half < x2 - w2 * half || x1 - w1 * half > x2 + w2 * half);
};
// Deterministic little RNG so scenery and poses are stable between runs.
G.rngState = 123456789;
function srand() {
  G.rngState = (G.rngState * 1103515245 + 12345) & 0x7fffffff;
  return G.rngState / 0x7fffffff;
}
function ordinal(n) {
  return n + (['th', 'st', 'nd', 'rd'][((n % 100) > 10 && (n % 100) < 14) ? 0 : Math.min(n % 10, 4)] || 'th');
}
function fmtTime(sec) {
  if (!isFinite(sec)) return '--:--.-';
  const m = Math.floor(sec / 60), s = sec - m * 60;
  return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1);
}
