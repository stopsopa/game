import { describe, it } from "node:test";
import assert from "node:assert";
import { throwBall } from "./ball.ts";
import { canHit, touches } from "./collision.ts";
import type { Context } from "./context.ts";
import { createGreen, createRed } from "./figure.ts";
import { createState } from "./state.ts";

function setup() {
  const context: Context = { state: createState(1), events: [] };
  const green = createGreen(context, { x: 100, y: 100 }, { x: 100, y: 100 }, 5);
  const red = createRed(context, { x: 100, y: 100 });
  Object.assign(red, { x: 100, y: 100 });
  return { context, green, red };
}

describe("collision", () => {
  it("box 30x30 around the middle of the figure, edges excluded", () => {
    const figure = { x: 100, y: 100 };
    assert.ok(touches({ x: 129, y: 80 }, figure));
    assert.ok(touches({ x: 100, y: 51 }, figure));
    assert.ok(!touches({ x: 130, y: 80 }, figure));
    assert.ok(!touches({ x: 100, y: 50 }, figure));
  });

  it("only the other team", () => {
    const { context, green, red } = setup();
    const ball = throwBall(context, "red", 1, 100, 80);
    assert.ok(canHit(ball, green));
    assert.ok(!canHit(ball, red));
    assert.ok(canHit(throwBall(context, "green", 1, 100, 80), red));
  });

  it("not when the figure is dead or lies down, or the ball is dead or ineffective", () => {
    const { context, green } = setup();
    const ball = throwBall(context, "red", 1, 100, 80);
    assert.ok(!canHit(ball, { ...green, dead: true }));
    assert.ok(!canHit(ball, { ...green, down: true }));
    assert.ok(!canHit({ ...ball, dead: true }, green));
    assert.ok(!canHit({ ...ball, ineffective: true }, green));
  });
});
