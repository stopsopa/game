import { describe, it } from "node:test";
import assert from "node:assert";
import { createRng, random } from "./rng.ts";

describe("rng", () => {
  it("the same seed gives the same numbers", () => {
    const a = createRng(7);
    const b = createRng(7);
    for (let i = 0; i < 100; i++) {
      assert.strictEqual(random(a), random(b));
    }
  });

  it("numbers are in [0, 1) and spread evenly", () => {
    const rng = createRng(1);
    const numbers = Array.from({ length: 10000 }, () => random(rng));
    assert.ok(numbers.every((n) => n >= 0 && n < 1));
    const average = numbers.reduce((sum, n) => sum + n, 0) / numbers.length;
    assert.ok(Math.abs(average - 0.5) < 0.02);
  });
});
