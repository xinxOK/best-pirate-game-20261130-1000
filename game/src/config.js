// Tide of the Black Gull: every tuning number in one place.
// The sea is a chart: canvas 1280x720, world 6000x6000, camera follows the Gull.
export const VIEW = { width: 1280, height: 720 };
export const WORLD = { size: 6000, islets: 5, rocks: 26, crates: 14 };

export const STEP = 1 / 60;

// Palette: a hand-drawn sea chart. Parchment, ink, deep teal, signal red.
export const PALETTE = {
  seaDeep: '#0d3b4c',
  sea: '#14586b',
  seaLight: '#1e7086',
  parchment: '#e8d9b0',
  parchmentDark: '#d9c493',
  ink: '#20242b',
  inkSoft: '#3c4450',
  sailBlack: '#23262e',
  sailCream: '#f2e8cf',
  enemySail: '#b3402e',
  enemySailLight: '#d95f43',
  gold: '#e8b93b',
  hull: '#7d5233',
  hullDark: '#54371f',
  foam: '#cfe8e2',
  danger: '#c0392b',
  good: '#3f7355',
};

export const WIND = {
  // Wind strength 0..1; it veers slowly, so no two minutes sail alike.
  baseStrength: 0.55,
  veerPerSecond: 0.012,
  gustPerSecond: 0.05,
  minStrength: 0.25,
  maxStrength: 0.95,
};

export const PLAYER = {
  name: 'Black Gull',
  maxHull: 100,
  maxSpeed: 165,
  turnRate: 1.55, // radians per second at full rudder
  accel: 60,
  drag: 0.55,
  cannonRange: 430,
  cannonCooldown: 1.15, // seconds, before crew cuts it
  volley: 3, // balls per broadside
  ballSpeed: 520,
  ballDamage: 14,
  crewStart: 6,
  crewMax: 14,
  cargoStart: 0,
  cargoMax: 12,
  hireCost: 25, // gold per crew
  repairCost: 20, // gold per 25 hull
  repairAmount: 25,
  cargoSlowdown: 0.045, // speed lost per cargo
  cargoGoldBonus: 0.12, // extra gold per cargo when a prize is taken
};

export const ENEMY = {
  sloop: { hull: 34, speed: 150, turnRate: 1.35, cooldown: 3.4, damage: 6, gold: 30, radius: 26 },
  brig: { hull: 70, speed: 118, turnRate: 1.0, cooldown: 4.4, damage: 9, gold: 65, radius: 34 },
  spawnDistance: 1050, // appears on the horizon
  keepDistance: 380, // preferred broadside range
  maxAlive: 4,
  spawnInterval: 9, // seconds between spawn checks
};

export const PICKUP = { crateRadius: 16, crateGold: 8 };
export const PORT = { radius: 190, sellPrice: 14 }; // gold per cargo sold at the friendly islet
export const SCORE = { perGold: 1, perSink: 40, perMinute: 5 };

// Screenshot scenes: how long the autopilot sails before the frame is taken.
export const SHOT = { startSeconds: 5, playSeconds: 26, exploreSeconds: 34, endLimitSeconds: 600 };
