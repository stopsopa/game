import { describe, it } from "node:test";
import assert from "node:assert";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseSettings } from "./settings.ts";
import { createState } from "./sim/state.ts";

describe("settings", () => {
  it("settings.json is valid and accepted by the game", () => {
    const settings = parseSettings(JSON.parse(readFileSync(join(import.meta.dirname, "settings.json"), "utf8")));
    createState(1, settings.level, settings.roundEndPauseMs);
  });

  it("wrong values are refused with the name of the setting", () => {
    assert.throws(() => parseSettings(null), /level/);
    assert.throws(() => parseSettings({ level: 1.5, roundEndPauseMs: 0 }), /level/);
    assert.throws(() => parseSettings({ level: 1 }), /roundEndPauseMs/);
    assert.throws(() => parseSettings({ level: 1, roundEndPauseMs: -1 }), /roundEndPauseMs/);
    assert.throws(() => parseSettings({ level: 1, roundEndPauseMs: 0 }), /password/);
    for (const googleAnalyticsId of [undefined, "UA-123", "G-abc"]) {
      const settings = { level: 1, roundEndPauseMs: 0, password: "", googleAnalyticsId };
      assert.throws(() => parseSettings(settings), /googleAnalyticsId/);
    }
  });
});
