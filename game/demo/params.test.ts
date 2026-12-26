import { describe, it } from "node:test";
import assert from "node:assert";
import { decodeSpace, decodeVolume, maxSpace } from "./params.ts";

describe("params", () => {
  it("width of the space: only numbers from the range of the slider", () => {
    assert.strictEqual(decodeSpace("0", 300), 0);
    assert.strictEqual(decodeSpace("140", 300), 140);
    for (const wrong of ["", "abc", "-1", "301", "Infinity"]) {
      assert.throws(() => decodeSpace(wrong, 300), RangeError);
    }
  });

  it("volume: only numbers from 0 to 100", () => {
    assert.strictEqual(decodeVolume("0"), 0);
    assert.strictEqual(decodeVolume("100"), 100);
    for (const wrong of ["", "abc", "-1", "101", "Infinity"]) {
      assert.throws(() => decodeVolume(wrong), RangeError);
    }
  });

  it("the slider reaches the value from settings.json", () => {
    const settings = { level: 1, roundEndPauseMs: 0, password: "" };
    assert.strictEqual(maxSpace({ ...settings, extraSpace: 140 }), 300);
    assert.strictEqual(maxSpace({ ...settings, extraSpace: 500 }), 500);
  });
});
