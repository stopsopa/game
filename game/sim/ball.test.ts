import { describe, it } from "node:test";
import assert from "node:assert";
import { isGone, stepBall, throwBall } from "./ball.ts";
import type { Context } from "./context.ts";
import { createState, type Ball } from "./state.ts";

const createContext = (): Context => ({ state: createState(1), events: [] });

/** Golden numbers: computed outside of this code from formulas of decompiled SnowBall.as. */
const RED_06 = [
  [380, 190], [360, 180], [340, 170], [320, 160], [300, 152.4], [280, 147.29], [260, 144.7465], [240, 144.8345],
];
const GREEN_05 = [
  [120, 60], [140, 70], [160, 80], [180, 90], [200, 100], [220, 110], [240, 120], [260, 130], [280, 141.5],
  [300, 154.575], [320, 169.2887], [340, 185.6954], [360, 203.8411],
];

function fly(context: Context, ball: Ball): number[][] {
  const trace: number[][] = [];
  while (ball.landed === 0) {
    stepBall(context, ball);
    if (ball.landed === 0) {
      trace.push([ball.x, ball.y]);
    }
  }
  return trace;
}

function assertTrace(actual: number[][], expected: number[][]): void {
  assert.strictEqual(actual.length, expected.length);
  actual.forEach(([x, y], tick) => {
    assert.strictEqual(x, expected[tick]![0]);
    assert.ok(Math.abs(y! - expected[tick]![1]!) < 1e-4, `tick ${tick}: ${y}`);
  });
}

describe("ball", () => {
  it("golden run: red, force 0.6", () => {
    const context = createContext();
    const ball = throwBall(context, "red", 0.6, 400, 200);
    assertTrace(fly(context, ball), RED_06);
    assert.deepStrictEqual(context.events.map(({ type }) => type), ["throw", "sound", "splat", "sound"]);
  });

  it("golden run: green, force 0.5, lands without a sound", () => {
    const context = createContext();
    const ball = throwBall(context, "green", 0.5, 100, 50);
    assertTrace(fly(context, ball), GREEN_05);
    assert.deepStrictEqual(context.events.map(({ type }) => type), ["throw", "sound", "splat"]);
  });

  it("full force never drops, the ball leaves the field", () => {
    const context = createContext();
    const ball = throwBall(context, "red", 1, 400, 200);
    for (let i = 1; i <= 169; i++) {
      stepBall(context, ball);
      assert.deepStrictEqual([ball.x, ball.y], [400 - 20 * i, 200 - 10 * i]);
      assert.strictEqual(ball.landed, 0);
    }
    assert.strictEqual(isGone(ball), false);
    stepBall(context, ball);
    assert.strictEqual(isGone(ball), true);
  });

  it("landed ball is harmless and disappears after the splash", () => {
    const context = createContext();
    const ball = throwBall(context, "red", 0.4, 400, 200);
    fly(context, ball);
    assert.strictEqual(ball.ineffective, true);
    let ticks = 0;
    while (!isGone(ball)) {
      stepBall(context, ball);
      ticks++;
    }
    assert.strictEqual(ticks, 50);
  });
});
