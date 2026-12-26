import { describe, it } from "node:test";
import assert from "node:assert";
import { decodeSpace, decodeSpeed, decodeVolume, positionToSpeed, speedToPosition } from "./params.ts";

describe("params", () => {
  it("width of the space: only numbers from the range of the slider", () => {
    assert.strictEqual(decodeSpace("0", 300), 0);
    assert.strictEqual(decodeSpace("140", 300), 140);
    for (const wrong of ["", "abc", "-1", "301", "Infinity"]) {
      assert.throws(() => decodeSpace(wrong, 300), RangeError);
    }
  });

  it("speed: only numbers from 0.3 to 20", () => {
    assert.strictEqual(decodeSpeed("0.3"), 0.3);
    assert.strictEqual(decodeSpeed("20"), 20);
    for (const wrong of ["", "abc", "0", "0.2", "21", "Infinity"]) {
      assert.throws(() => decodeSpeed(wrong), RangeError);
    }
  });

  it("slider of the speed: both ends, rounding, the way back", () => {
    assert.strictEqual(positionToSpeed(0), 0.3);
    assert.strictEqual(positionToSpeed(1), 20);
    assert.strictEqual(positionToSpeed(-1), 0.3);
    assert.strictEqual(positionToSpeed(2), 20);
    for (const speed of [0.3, 1, 2.5, 10, 20]) {
      assert.strictEqual(positionToSpeed(speedToPosition(speed)), speed);
    }
  });

  it("volume: only numbers from 0 to 100", () => {
    assert.strictEqual(decodeVolume("0"), 0);
    assert.strictEqual(decodeVolume("100"), 100);
    for (const wrong of ["", "abc", "-1", "101", "Infinity"]) {
      assert.throws(() => decodeVolume(wrong), RangeError);
    }
  });
});
