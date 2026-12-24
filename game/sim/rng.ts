/**
 * Seeded random numbers (mulberry32), the only source of randomness in the simulation.
 * The whole state is one integer kept in the state of the game, so a copy of the state replays identically.
 */
export type Rng = { seed: number };

export function createRng(seed: number): Rng {
  return { seed: seed >>> 0 };
}

/** Next number from [0, 1), a replacement for Math.random(). */
export function random(rng: Rng): number {
  rng.seed = (rng.seed + 0x6d2b79f5) >>> 0;
  let t = rng.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
