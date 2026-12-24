import { describe, it } from "node:test";
import assert from "node:assert";
import { fit, toLogical } from "./scale.ts";

const STAGE = { width: 592, height: 320 };

describe("scale", () => {
  it("backing store is css size x devicePixelRatio", () => {
    const view = fit(STAGE, { width: 1184, height: 640 }, 2);
    assert.deepStrictEqual(view, { width: 2368, height: 1280, scale: 4, offsetX: 0, offsetY: 0, margin: 0, ratio: 2 });
    assert.deepStrictEqual(toLogical(view, 592, 320), { x: 296, y: 160 });
  });

  it("other proportions: centered with margins, corners map to corners", () => {
    const view = fit(STAGE, { width: 592, height: 420 }, 1);
    assert.strictEqual(view.offsetY, 50);
    assert.deepStrictEqual(toLogical(view, 0, 50), { x: 0, y: 0 });
    assert.deepStrictEqual(toLogical(view, 592, 370), { x: 592, y: 320 });
  });

  it("margin: the field stays in the middle, space around it has positions outside of the field", () => {
    const view = fit(STAGE, { width: 712, height: 440 }, 1, 60);
    assert.deepStrictEqual([view.scale, view.offsetX, view.offsetY], [1, 60, 60]);
    assert.deepStrictEqual(toLogical(view, 60, 60), { x: 0, y: 0 });
    assert.deepStrictEqual(toLogical(view, 712, 440), { x: 652, y: 380 });
  });

  it("hidden element does not break it", () => {
    const view = fit(STAGE, { width: 0, height: 0 }, 1);
    assert.ok(view.width === 1 && view.height === 1 && view.scale > 0);
  });
});
