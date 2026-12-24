import { describe, it } from "node:test";
import assert from "node:assert";
import { createLoop } from "./loop.ts";

function setup() {
  let callback: ((now: number) => void) | null = null;
  const counts = { ticks: 0, renders: 0 };
  const loop = createLoop({
    ticksPerSecond: 20,
    tick: () => counts.ticks++,
    render: () => counts.renders++,
    schedule: (next) => {
      callback = next;
      return 1;
    },
    cancel: () => {
      callback = null;
    },
  });
  return { loop, counts, frame: (now: number) => callback?.(now) };
}

describe("loop", () => {
  it("20 ticks per second at any frame rate", () => {
    for (const fps of [30, 60, 144]) {
      const { loop, counts, frame } = setup();
      loop.start();
      for (let i = 0; i <= fps * 10; i++) {
        frame((i * 1000) / fps);
      }
      assert.ok(Math.abs(counts.ticks - 200) <= 1, `${fps} fps: ${counts.ticks}`);
      assert.strictEqual(counts.renders, fps * 10 + 1);
    }
  });

  it("speed multiplies ticks, also by a fraction", () => {
    for (const [speed, expected] of [[10, 200], [0.5, 10]] as const) {
      const { loop, counts, frame } = setup();
      loop.setSpeed(speed);
      loop.start();
      for (let now = 0; now <= 1000; now += 10) {
        frame(now);
      }
      assert.strictEqual(counts.ticks, expected);
    }
    assert.throws(() => setup().loop.setSpeed(0), RangeError);
  });

  it("does not catch up after a long break or a pause", () => {
    const { loop, counts, frame } = setup();
    loop.start();
    frame(0);
    frame(60000);
    assert.strictEqual(counts.ticks, 5);
    loop.stop();
    frame(70000);
    loop.start();
    loop.start();
    frame(90000);
    assert.strictEqual(counts.ticks, 5);
    frame(90050);
    assert.strictEqual(counts.ticks, 6);
  });
});
