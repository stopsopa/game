import { describe, it } from "node:test";
import assert from "node:assert";
import { RED_LINE } from "../content/tuning.ts";
import { lineX } from "./bounds.ts";
import { hitRed, isUsable } from "./figure.ts";
import { createState, type GameEvent, type GameState, type Intent } from "./state.ts";
import { reds, step } from "./step.ts";

/** Game with red figures standing in place. Computer figures are moved far away and never act. */
function ready(): GameState {
  const state = createState(1);
  step(state);
  while (!reds(state).every(isUsable) || reds(state).some(({ target }) => target !== null)) {
    step(state);
  }
  for (const figure of state.figures) {
    if (figure.team === "green") {
      Object.assign(figure, { x: -2000, y: -2000, walking: true, target: { x: 0, y: 0 }, velocity: { x: 0, y: 0 } });
    }
  }
  return state;
}

function run(state: GameState, ticks: number, intents: Intent[] = []): GameEvent[] {
  const events = step(state, intents);
  for (let i = 1; i < ticks; i++) {
    events.push(...step(state));
  }
  return events;
}

const press = ({ x, y }: { x: number; y: number }): Intent => ({ type: "press", x, y });

describe("figure of the player", () => {
  it("walks in from the bottom right corner to its place", () => {
    const [first] = reds(ready());
    assert.ok(Math.abs(first!.x - 450) < 10 && Math.abs(first!.y - 200) < 10);
  });

  for (const { ticks, force, ineffective } of [
    { ticks: 1, force: 0.001, ineffective: true },
    { ticks: 4, force: 5 / 15, ineffective: false },
    { ticks: 10, force: 11 / 15, ineffective: false },
    { ticks: 30, force: 1, ineffective: false },
  ]) {
    it(`held for ${ticks} ticks throws with force ${force.toFixed(3)}`, () => {
      const state = ready();
      const [figure] = reds(state);
      run(state, ticks, [press(figure!)]);
      assert.strictEqual(state.held, figure!.id);
      const events = run(state, 1, [{ type: "release" }]);
      const thrown = events.find((event) => event.type === "throw");
      assert.deepStrictEqual(thrown, { type: "throw", team: "red", force, x: figure!.x, y: figure!.y - 35 });
      assert.strictEqual(state.balls[0]!.ineffective, ineffective);
      assert.strictEqual(state.held, null);
    });
  }

  it("follows the pointer but never crosses the line or the edge", () => {
    const state = ready();
    const [figure] = reds(state);
    run(state, 1, [press(figure!), { type: "move", x: 500, y: 250 }]);
    assert.deepStrictEqual([figure!.x, figure!.y], [500, 250]);
    run(state, 1, [{ type: "move", x: 0, y: 100 }]);
    assert.deepStrictEqual([figure!.x, figure!.y], [lineX(RED_LINE, 100), 100]);
    run(state, 1, [{ type: "move", x: 9999, y: -50 }]);
    assert.deepStrictEqual([figure!.x, figure!.y], [592, 0]);
  });

  it("freeMove: goes over the entire board, comes back to its side when switched off", () => {
    const state = ready();
    const [figure] = reds(state);
    state.freeMove = true;
    run(state, 1, [press(figure!), { type: "move", x: 50, y: 100 }]);
    run(state, 3, [{ type: "release" }]);
    assert.deepStrictEqual([figure!.x, figure!.y], [50, 100]);
    run(state, 1, [press(figure!), { type: "move", x: -50, y: 400 }]);
    assert.deepStrictEqual([figure!.x, figure!.y], [0, 320]);
    run(state, 1, [{ type: "move", x: 50, y: 100 }]);
    run(state, 1, [{ type: "release" }]);
    state.freeMove = false;
    run(state, 1);
    assert.deepStrictEqual([figure!.x, figure!.y], [lineX(RED_LINE, 100), 100]);
  });

  it("pressed figure goes above the others", () => {
    const state = ready();
    const [figure, ...others] = reds(state);
    run(state, 1, [press(figure!)]);
    assert.ok(others.every(({ depth }) => depth < figure!.depth));
  });

  it("shows the circle under the pointer, goes back to the pose ready after it leaves", () => {
    const state = ready();
    const [figure] = reds(state);
    run(state, 1, [press(figure!)]);
    run(state, 2, [{ type: "release" }]);
    assert.strictEqual(state.hover, figure!.id);
    assert.strictEqual(figure!.clip.frame, 4);
    run(state, 1, [{ type: "move", x: 0, y: 0 }]);
    assert.strictEqual(state.hover, null);
    assert.strictEqual(figure!.clip.frame, 2);
  });

  it("first hit: dazed for 40 ticks and dropped, second one: out", () => {
    const state = ready();
    const [figure] = reds(state);
    run(state, 1, [press(figure!)]);
    const events: GameEvent[] = [];
    hitRed({ state, events }, figure!);
    assert.strictEqual(state.held, null);
    assert.deepStrictEqual(events, [
      { type: "hit", id: figure!.id, team: "red", hitPoints: 1 },
      { type: "sound", name: "hit1" },
      { type: "sound", name: "birds" },
    ]);
    run(state, 39, [press(figure!)]);
    assert.strictEqual(state.held, null);
    assert.strictEqual(isUsable(figure!), false);
    run(state, 1);
    assert.strictEqual(isUsable(figure!), true);

    hitRed({ state, events }, figure!);
    assert.strictEqual(figure!.dead, true);
    assert.deepStrictEqual(events.at(-1), { type: "out", id: figure!.id, team: "red" });
    assert.ok(reds(state).every((other) => other === figure || other.depth > figure!.depth));
  });
});
