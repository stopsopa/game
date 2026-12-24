import { describe, it } from "node:test";
import assert from "node:assert";
import { createInput } from "./input.ts";

/** The few things createInput needs from a canvas, so it works without a browser. */
function setup() {
  const canvas = Object.assign(new EventTarget(), {
    getBoundingClientRect: () => ({ left: 0, top: 0 }),
    setPointerCapture: () => {},
  });
  const input = createInput(canvas as unknown as HTMLCanvasElement, (x, y) => ({ x, y }));
  const fire = (type: string, x: number, y: number, buttons: number, pointerType = "mouse"): void => {
    canvas.dispatchEvent(
      Object.assign(new Event(type), { clientX: x, clientY: y, buttons, button: 0, pointerId: 1, pointerType }),
    );
  };
  return { canvas, input, fire };
}

describe("input", () => {
  it("press, drag, release. Moves between ticks are merged", () => {
    const { input, fire } = setup();
    fire("pointerdown", 1, 1, 1);
    fire("pointermove", 2, 2, 1);
    fire("pointermove", 3, 3, 1);
    fire("pointerup", 3, 3, 0);
    fire("lostpointercapture", 3, 3, 0);
    assert.deepStrictEqual(input.take(), [
      { type: "press", x: 1, y: 1 },
      { type: "move", x: 3, y: 3 },
      { type: "release" },
    ]);
    assert.deepStrictEqual(input.take(), []);
  });

  it("missed release: coming back without a pressed button releases before the figure is moved", () => {
    const { input, fire } = setup();
    fire("pointerdown", 1, 1, 1);
    input.take();
    fire("pointermove", 50, 50, 0);
    assert.deepStrictEqual(input.take(), [{ type: "release" }, { type: "move", x: 50, y: 50 }]);
    fire("pointerdown", 50, 50, 1);
    assert.deepStrictEqual(input.take(), [{ type: "press", x: 50, y: 50 }]);
  });

  it("holding a finger does not start selecting or open a menu", () => {
    const { canvas } = setup();
    for (const type of ["touchstart", "contextmenu"]) {
      const event = new Event(type, { cancelable: true });
      canvas.dispatchEvent(event);
      assert.strictEqual(event.defaultPrevented, true, type);
    }
  });

  it("lifted finger is not over the field anymore", () => {
    const { input, fire } = setup();
    fire("pointerdown", 1, 1, 1, "touch");
    fire("pointerup", 1, 1, 0, "touch");
    assert.deepStrictEqual(input.take().slice(1), [{ type: "release" }, { type: "move", x: -1000, y: -1000 }]);
  });
});
