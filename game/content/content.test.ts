/**
 * Data has no types strong enough to catch a typo in a frame range, so it is checked here.
 */
import { describe, it } from "node:test";
import assert from "node:assert";
import { existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { fadeAt } from "../render/draw.ts";
import { GREEN_CLIP, RED_CLIP, SHADOW_CLIP, SOUNDS_CLIP } from "./clips.ts";
import { LEVELS } from "./levels.ts";
import { OUT_SOUNDS, SOUNDS } from "./sounds.ts";
import { GREEN_FRAMES, IMAGES, RED_FRAMES, SHADOW_FRAMES } from "./sprites.ts";

describe("content", () => {
  it("every frame of a clip belongs to exactly one range of sprites", () => {
    for (const [ranges, { frames }] of [
      [RED_FRAMES, RED_CLIP],
      [GREEN_FRAMES, GREEN_CLIP],
      [SHADOW_FRAMES, SHADOW_CLIP],
    ] as const) {
      let next = 1;
      for (const [from, to] of ranges) {
        assert.strictEqual(from, next);
        next = to + 1;
      }
      assert.strictEqual(next, frames + 1);
    }
  });

  it("every sound of the timeline has a file, pictures exist", () => {
    assert.deepStrictEqual(Object.keys(SOUNDS), Object.keys(SOUNDS_CLIP.labels));
    for (const file of [...Object.values(SOUNDS).map((sound) => sound.file), ...Object.values(IMAGES)]) {
      assert.ok(existsSync(join(import.meta.dirname, "../assets", file)), file);
    }
  });

  it("lengths of sounds the next level waits for match the files (constant 16 kbit/s)", () => {
    for (const { name, ms } of OUT_SOUNDS) {
      const { size } = statSync(join(import.meta.dirname, "../assets", SOUNDS[name]!.file));
      assert.strictEqual((size * 8) / 16, ms, name);
    }
  });

  it("sizes of levels and entry points computed by the original", () => {
    assert.deepStrictEqual(LEVELS.map(({ starts }) => starts.length), [3, 5, 7, 9, 12, 12, 12, 12]);
    assert.deepStrictEqual(LEVELS[4]!.starts[0], { x: -220, y: -160, toX: 180, toY: 40 });
    assert.deepStrictEqual(LEVELS[5]!.starts[5], { x: -490, y: 250, toX: 230, toY: 250 });
    assert.deepStrictEqual(LEVELS[5]!.starts[6], { x: 470, y: -398, toX: 470, toY: 40 });
    assert.deepStrictEqual(LEVELS[6]!.starts[3], { x: 345, y: -350, toX: 345, toY: 135 });
    assert.deepStrictEqual(LEVELS[7]!.starts[0], { x: -165, y: -130, toX: 235, toY: 70 });
  });

  it("fades", () => {
    assert.strictEqual(fadeAt([], 5), 0);
    assert.strictEqual(fadeAt([[10, 0.5]], 9), 0);
    assert.strictEqual(fadeAt([[10, 0], [20, 1]], 15), 0.5);
    assert.strictEqual(fadeAt([[10, 0], [20, 1]], 30), 1);
  });
});
