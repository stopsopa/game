import { describe, it } from "node:test";
import assert from "node:assert";
import { GREEN_CLIP, METER_CLIP, type ClipDef } from "../content/clips.ts";
import { advanceClip, createClip, gotoFrame } from "./clip.ts";
import { createRng } from "./rng.ts";

const DEF: ClipDef = {
  frames: 6,
  labels: { start: 1, wait: 4 },
  actions: {
    2: [{ do: "set", flag: "seen", value: true }],
    3: [{ do: "goto", to: "start", play: true }],
    4: [{ do: "stop" }],
  },
};
const context = { rng: createRng(1) };

describe("clip", () => {
  it("plays, sets flags and loops with goto", () => {
    const clip = createClip(DEF, context);
    assert.deepStrictEqual(clip, { frame: 1, playing: true, flags: {} });
    advanceClip(clip, DEF, context);
    assert.deepStrictEqual(clip, { frame: 2, playing: true, flags: { seen: true } });
    advanceClip(clip, DEF, context);
    assert.strictEqual(clip.frame, 1);
  });

  it("stops on a label and starts over after the last frame", () => {
    const clip = createClip(DEF, context);
    gotoFrame(clip, DEF, "wait", true, context);
    advanceClip(clip, DEF, context);
    assert.strictEqual(clip.frame, 4);
    gotoFrame(clip, DEF, 6, true, context);
    advanceClip(clip, DEF, context);
    assert.strictEqual(clip.frame, 1);
  });

  it("throws on an unknown label", () => {
    assert.throws(() => gotoFrame(createClip(DEF, context), DEF, "nope", true, context), /no frame "nope"/);
  });

  it("the meter is full after 14 ticks and stays full", () => {
    const meter = createClip(METER_CLIP, context);
    for (let i = 0; i < 14; i++) {
      advanceClip(meter, METER_CLIP, context);
    }
    assert.strictEqual(meter.frame, 15);
    advanceClip(meter, METER_CLIP, context);
    assert.strictEqual(meter.frame, 15);
  });

  it("dead figure stops in one of the poses, celebrating one never stops", () => {
    const poses = new Set<number>();
    for (let seed = 0; seed < 100; seed++) {
      const local = { rng: createRng(seed) };
      const dead = createClip(GREEN_CLIP, local);
      gotoFrame(dead, GREEN_CLIP, "dead", true, local);
      for (let i = 0; i < 10; i++) {
        advanceClip(dead, GREEN_CLIP, local);
      }
      assert.strictEqual(dead.playing, false);
      poses.add(dead.frame);
    }
    assert.deepStrictEqual([...poses].sort(), [60, 61, 62, 63, 64]);

    const laughs: string[] = [];
    const local = { rng: createRng(1), playSound: (name: string) => laughs.push(name), soundBusy: () => false };
    const happy = createClip(GREEN_CLIP, local);
    gotoFrame(happy, GREEN_CLIP, "yea", true, local);
    for (let i = 0; i < 1000; i++) {
      advanceClip(happy, GREEN_CLIP, local);
      assert.ok(happy.frame >= 65 && happy.playing);
    }
    assert.deepStrictEqual([...new Set(laughs)].sort(), ["laugh", "laugh2"]);
  });
});
