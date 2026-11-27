// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.
// Turkey Run: a side-scrolling escape runner. The turkey runs from the farmer; jump the
// fences, hay bales, ovens and knives, duck the low branches, grab the corn, and reach the
// forest 1500 m away to escape.

export const FIELD = { width: 1280, height: 720, groundY: 620 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Pixels of scrolling per metre of distance. */
export const PX_PER_M = 20;

export const PLAYER = {
  width: 62,
  height: 54,
  duckHeight: 30,
  x: 200,
  jumpVel: -1080,
  gravity: 2800,
  invulnerable: 1.5,
};

export const LIVES = 3;

/** Metres to the forest: reach it and the turkey escapes (win). */
export const GOAL_DISTANCE = 1500;

export const SPEED = { start: 300, max: 580, ramp: 7 };

export const FARMER = {
  startGap: 250,
  catchGap: 48,
  creep: 10,
  fallback: 16,
  stumble: 62,
  cornPush: 12,
};

export const OBSTACLE = { interval: 1.5, intervalJitter: 0.5 };

export const CORN = {
  size: 26,
  points: 10,
  goldenPoints: 25,
  goldenChance: 0.18,
  interval: 1.05,
  intervalJitter: 0.7,
};

/** Seconds of play per level, and the last level: speed and spawn rates stop growing there. */
export const LEVEL = { seconds: 12, max: 12 };

/** How many obstacles, corn and particles can exist at once; pools are allocated once, at boot. */
export const POOL_SIZE = 64;
export const PARTICLE_POOL = 48;

export const PALETTE = {
  backdrop: '#2b1a12',
  skyTop: '#ff8c42',
  skyMid: '#ffb347',
  skyLow: '#ffe29a',
  sun: '#fff3c4',
  cloud: '#fff1d6',
  hillFar: '#8a5a6e',
  hillNear: '#6e4a3a',
  barn: '#b3402e',
  barnRoof: '#7e2a1e',
  ground: '#7a4a26',
  groundTop: '#4d7a2e',
  dirt: '#8a5a30',
  fence: '#6e4520',
  hay: '#e8b23c',
  hayDark: '#c98f1f',
  oven: '#5a5f6a',
  ovenFire: '#ff7a1a',
  branch: '#5a3a1a',
  leaf: '#e8702a',
  leaf2: '#f2c94c',
  knife: '#d7dce4',
  knifeHandle: '#7a4a26',
  corn: '#f2c94c',
  cornHusk: '#4d7a2e',
  golden: '#ffd700',
  player: '#8a5230',
  playerDark: '#6e3f22',
  tail: ['#a0522d', '#d2691e', '#e8a33c', '#c96a2e'],
  head: '#e8d8c0',
  beak: '#e8a33c',
  wattle: '#e5534b',
  farmerShirt: '#c0392b',
  farmerPants: '#2e5a8a',
  farmerHat: '#e8c96a',
  panel: '#2b1a12',
  panelEdge: '#e8a33c',
  text: '#fff6e0',
  muted: '#e8c9a0',
  danger: '#ff5a3c',
  heart: '#ff5a6e',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'turkey-run.best';
