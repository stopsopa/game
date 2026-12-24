import { describe, it } from "node:test";
import assert from "node:assert";
import { GREEN_CLIP, TITLES_CLIP } from "../content/clips.ts";
import { hitGreen, stepGreen } from "./ai.ts";
import { show, type Context } from "./context.ts";
import { animateFigure, createGreen } from "./figure.ts";
import { createState } from "./state.ts";

const LABELS = Object.fromEntries(Object.entries(GREEN_CLIP.labels).map(([name, frame]) => [frame, name]));

function setup(seed = 1, target = { x: 60, y: 50 }) {
  const context: Context = { state: createState(seed), events: [] };
  const figure = createGreen(context, { x: 50, y: 50 }, target, 5);
  const tick = (): void => {
    animateFigure(context, figure);
    stepGreen(context, figure);
  };
  return { context, figure, tick };
}

describe("computer figure", () => {
  it("walks, makes a ball, aims, throws. Timers stay in their ranges", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const { context, figure, tick } = setup(seed);
      const poses: string[] = [];
      let maxBalling = 0;
      let maxCocking = 0;
      for (let i = 0; i < 3000; i++) {
        tick();
        assert.ok(figure.balling >= 0 && figure.cocking >= 0);
        maxBalling = Math.max(maxBalling, figure.balling);
        maxCocking = Math.max(maxCocking, figure.cocking);
        const pose = figure.walking ? "walk" : LABELS[figure.clip.frame];
        if (pose && pose !== poses.at(-1)) {
          poses.push(pose);
        }
      }
      assert.ok(maxBalling <= 60 && maxCocking <= 45);
      poses.forEach((pose, index) => {
        const previous = poses[index - 1];
        if (pose === "toss") {
          assert.strictEqual(previous, "cock");
        }
        if (pose === "cock") {
          assert.strictEqual(previous, "balling");
        }
      });
      const forces = context.events.flatMap((event) => (event.type === "throw" ? [event.force] : []));
      assert.ok(forces.length > 0);
      assert.ok(forces.every((force) => force >= 0.3 && force <= 0.9));
    }
  });

  it("waits with throwing until the title disappears", () => {
    const { context, figure, tick } = setup();
    show(context, context.state.titles, TITLES_CLIP, "levelx", true);
    for (let i = 0; i < 500; i++) {
      tick();
    }
    assert.strictEqual(figure.walkSpeed, 3);
    assert.ok(!context.events.some(({ type }) => type === "throw"));
    show(context, context.state.titles, TITLES_CLIP, "hidden", false);
    for (let i = 0; i < 500; i++) {
      tick();
    }
    assert.ok(context.events.some(({ type }) => type === "throw"));
  });

  it("three hits: stunned, lies down and can't be hit, out", () => {
    const { context, figure, tick } = setup(1, { x: 400, y: 50 });
    tick();
    assert.strictEqual(figure.walking, true);

    hitGreen(context, figure);
    assert.strictEqual(figure.hitPoints, 2);
    const { x } = figure;
    for (let i = 0; i < 15; i++) {
      tick();
    }
    assert.strictEqual(figure.x, x);
    for (let i = 0; i < 20; i++) {
      tick();
    }
    assert.ok(figure.x > x, "goes on with the interrupted walk");

    hitGreen(context, figure);
    assert.strictEqual(figure.down, true);
    let ticksDown = 0;
    while (figure.down) {
      tick();
      ticksDown++;
    }
    assert.strictEqual(ticksDown, 24);

    hitGreen(context, figure);
    assert.strictEqual(figure.dead, true);
    assert.strictEqual(context.events.filter(({ type }) => type === "out").length, 1);
  });

  it("gives up being stunned when the animation takes too long", () => {
    const { context, figure } = setup();
    hitGreen(context, figure);
    for (let i = 0; i < 51; i++) {
      stepGreen(context, figure);
    }
    assert.strictEqual(figure.clip.flags.justhit, false);
  });
});
