// Gobble Getaway: every tuning number in one place, so the feel of a run can be balanced here.

/** The fixed canvas the game draws on; the page scales it to fit the window. */
export const VIEW = { width: 1280, height: 720 };

/** One simulation step, in seconds. The loop always advances the world in steps of this size. */
export const STEP = 1 / 60;

/** World scale: how many pixels make one metre of the run. */
export const PX_PER_M = 32;

/** The floor line every actor stands on, in canvas pixels. */
export const GROUND_Y = 600;

/** Where the turkey sits across the screen while the world scrolls past it. */
export const TURKEY_SCREEN_X = 420;

export const TURKEY = {
  width: 54,
  height: 70,
  duckHeight: 38,
  gravity: 2700,
  jumpSpeed: 960,
  flapSpeed: 760,
  glideFall: 170,
  fastFall: 2200,
  lives: 3,
  maxLives: 4,
  hurtSeconds: 1.4,
  stumbleSeconds: 0.55,
  stumbleSpeed: 0.45,
  mudSpeed: 0.6,
  sprintBoost: 1.32,
  sprintDrain: 0.42,
  sprintRegen: 0.2,
  boostSeconds: 2.4,
  boostSpeed: 1.45,
};

export const FARMER = {
  startGap: 15,
  maxGap: 30,
  /** How much faster than the turkey's base pace the farmer runs, so standing still is never safe. */
  paceEdge: 1.045,
  grabGap: 0.6,
  regrabGap: 11,
  throwGap: 19,
  throwEvery: [3.2, 5.6],
  throwWarn: 0.75,
  closeAlertGap: 6,
  searchWalk: 3.4,
  searchStandGap: 2.2,
  lookSeconds: [0.9, 1.9],
  searchRate: 0.42,
  searchDecay: 0.18,
  confusedSeconds: 2.6,
  slipBonusGap: 9,
  tripSeconds: 1.1,
};

/** Where the farmer is drawn: this many pixels behind the turkey, plus so many a metre of gap. */
export const FARMER_SCREEN = { base: 24, perMetre: 18 };

export const KNIFE = { width: 64, height: 14, speed: 460, lowY: GROUND_Y - 24, highY: GROUND_Y - 66 };

/** The three stages of the escape, each one longer, faster and meaner than the last. */
export const STAGES = [
  { id: 'farmyard', name: 'Hollis Farmyard', from: 0, to: 520, speed: 8.2 },
  { id: 'barn', name: 'The Red Barn', from: 520, to: 1060, speed: 9.4 },
  { id: 'kitchen', name: 'The Hot Kitchen', from: 1060, to: 1600, speed: 10.6 },
];

/** The back door out of the kitchen: reach it and the turkey is free. */
export const ESCAPE_M = 1600;

export const SCORE = {
  perMetre: 1,
  corn: 10,
  golden: 50,
  pie: 25,
  closeCall: 40,
  slipAway: 150,
  escape: 1000,
  perLife: 300,
  stars: [4200, 5600],
};

export const OVEN = { closed: 1.5, warn: 0.65, blast: 0.95, flameHeight: 92, width: 150 };
