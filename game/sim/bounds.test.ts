import { describe, it } from "node:test";
import assert from "node:assert";
import { GREEN_LINE, RED_LINE } from "../content/tuning.ts";
import { clampToSide, lineX } from "./bounds.ts";
import { randomDestination } from "./ai.ts";
import { createRng } from "./rng.ts";

describe("bounds", () => {
  it("x of the line", () => {
    assert.strictEqual(lineX(RED_LINE, 0), 592);
    assert.strictEqual(lineX(RED_LINE, 160), 296);
    assert.strictEqual(lineX(RED_LINE, 320), 0);
  });

  it("pushes to the allowed side, keeps y", () => {
    assert.deepStrictEqual(clampToSide(RED_LINE, { x: 10, y: 160 }, "right"), { x: 296, y: 160 });
    assert.deepStrictEqual(clampToSide(RED_LINE, { x: 10, y: 160 }, "left"), { x: 10, y: 160 });
    assert.deepStrictEqual(clampToSide(RED_LINE, { x: 400, y: 160 }, "right"), { x: 400, y: 160 });
    assert.deepStrictEqual(clampToSide(RED_LINE, { x: 400, y: 160 }, "left"), { x: 296, y: 160 });
  });

  it("computer never chooses a destination on the other side", () => {
    const rng = createRng(3);
    for (let i = 0; i < 1000; i++) {
      const { x, y } = randomDestination(rng);
      assert.ok(x >= 0 && x <= lineX(GREEN_LINE, y) + 1e-9);
      assert.ok(y >= 0 && y <= 300);
    }
  });
});
