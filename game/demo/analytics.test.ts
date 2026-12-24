import { describe, it } from "node:test";
import assert from "node:assert";
import { toHit } from "./analytics.ts";

describe("analytics", () => {
  it("reports levels and results, nothing else", () => {
    assert.deepStrictEqual(toHit({ type: "level", level: 3 }, 3), { name: "level_start", params: { level_name: "3" } });
    assert.deepStrictEqual(toHit({ type: "over", win: false, score: 120 }, 4), {
      name: "post_score",
      params: { score: 120, level: 4, win: false },
    });
    assert.strictEqual(toHit({ type: "sound", name: "step" }, 1), null);
  });
});
