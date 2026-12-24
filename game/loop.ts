/**
 * Fixed timestep loop: turns irregular frames of the browser into 20 even ticks per second.
 *
 * Speed belongs here and not to the simulation: x10 means ten calls of tick() per tick of the clock, so every speed
 * plays exactly the same game. The clock and the scheduler are injected, tests drive the loop by hand.
 */
export type LoopOptions = {
  ticksPerSecond: number;
  tick: () => void;
  render: () => void;
  /** calls back with the time in ms, returns a handle for cancel */
  schedule?: (callback: (now: number) => void) => number;
  cancel?: (handle: number) => void;
};

export type Loop = {
  start: () => void;
  stop: () => void;
  setSpeed: (speed: number) => void;
};

/** After a long break (hidden tab) the game continues from where it was instead of catching up. */
const MAX_TICKS_BEHIND = 5;

export function createLoop({
  ticksPerSecond,
  tick,
  render,
  schedule = (callback) => requestAnimationFrame(callback),
  cancel = (handle) => cancelAnimationFrame(handle),
}: LoopOptions): Loop {
  const interval = 1000 / ticksPerSecond;
  let speed = 1;
  let handle: number | null = null;
  let last: number | null = null;
  let behind = 0;
  /** part of a tick left by speeds which are not integers */
  let owed = 0;

  const frame = (now: number): void => {
    handle = schedule(frame);
    behind = Math.min(behind + (now - (last ?? now)), interval * MAX_TICKS_BEHIND);
    last = now;
    while (behind >= interval) {
      behind -= interval;
      owed += speed;
      while (owed >= 1) {
        owed -= 1;
        tick();
      }
    }
    render();
  };

  return {
    start() {
      if (handle === null) {
        last = null;
        handle = schedule(frame);
      }
    },
    stop() {
      if (handle !== null) {
        cancel(handle);
        handle = null;
      }
    },
    setSpeed(value) {
      if (!Number.isFinite(value) || value <= 0) {
        throw new RangeError("speed has to be a positive number");
      }
      speed = value;
      owed = 0;
    },
  };
}
