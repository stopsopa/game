/**
 * Tuning constants of the game: every number which decides how it plays.
 *
 * Taken from the classes in decompiled/scripts/__Packages. Units are logical pixels and ticks (20 per second).
 * Kept away from sim/ so the balance can be changed without touching the engine.
 */
export const STAGE = { width: 592, height: 320 };

export const TICKS_PER_SECOND = 20;

/** Diagonals which split the field, from (x1, y1) to (x2, y2). Red stays on the right side, green on the left. */
export const RED_LINE = { x1: 592, y1: 0, x2: 0, y2: 320 };
export const GREEN_LINE = { x1: 610, y1: 0, x2: 0, y2: 340 };

/** Collision of a ball with a figure: a box around the point `offsetY` from the origin of the figure. */
export const HIT = { x: 30, y: 30, offsetY: -20 };

/** A walking figure has arrived when it is closer than this on both axes. */
export const ARRIVE = 10;

export const BALL = {
  shadowOffsetY: 35,
  /** ticks between landing and removal, long enough for the splash animation */
  landedTicks: 50,
  /** distance from 0 at which a ball which never drops is forgotten */
  limit: 2999,
  forceDecay: 0.15,
  red: { vx: -20, vy: -10, dropDistance: 100, dropBase: 3, ineffectiveVy: -3, landVy: -2 },
  green: { vx: 20, vy: 10, dropDistance: 300, dropBase: 2, ineffectiveVy: 17, landVy: 18 },
};

export const RED = {
  hitPoints: 2,
  walkSpeed: 5,
  dazedTicks: 40,
  throwOffsetY: -35,
  /** the meter has to be past this frame, otherwise the throw is only a drop */
  meterMin: 4,
  meterFrames: 15,
  weakForce: 0.001,
  ineffectiveForce: 0.1,
  /** where the three figures stop, and how far from there they enter */
  starts: [
    { x: 450, y: 200 },
    { x: 420, y: 260 },
    { x: 310, y: 250 },
  ],
  enterOffset: { x: 200, y: 100 },
  /** area which can be pressed, relative to the figure. Bigger than the picture, to be usable with a finger */
  press: { left: -28, top: -42, right: 28, bottom: 16 },
};

export const GREEN = {
  hitPoints: 3,
  walkSpeed: 5,
  /** speed after arriving while the title of the level is still visible */
  waitingSpeed: 3,
  hitTicks: 50,
  throwOffsetY: -15,
  walkChance: 0.025,
  wander: { x: 500, y: 300 },
  balling: { min: 10, spread: 50 },
  cocking: { min: 15, spread: 30, throwAt: 10 },
  force: { min: 0.3, spread: 0.6 },
};

export const SCORE = {
  hit: 10,
  /** winning faster than this gives one point per second left */
  bonusSeconds: 1800,
};

/** First free depth of each layer. Bigger is drawn later: shadows, figures lying dead, everything alive. */
export const DEPTH = { shadow: 550, ground: 1200, live: 19200 };
