/**
 * Pointer events (mouse, touch, pen) -> intents in logical coordinates.
 *
 * Intents wait here until the next tick takes them: the simulation never sees events of the browser. Only one
 * pointer plays at a time, other fingers are ignored.
 */
import type { Intent } from "./sim/state.ts";

export type Input = { take: () => Intent[]; destroy: () => void };

/** Far from the field, tells the simulation that nothing is under the pointer. */
const NOWHERE: Intent = { type: "move", x: -1000, y: -1000 };

export function createInput(
  canvas: HTMLCanvasElement,
  toLogical: (x: number, y: number) => { x: number; y: number },
): Input {
  const listeners = new AbortController();
  const { signal } = listeners;
  let intents: Intent[] = [];
  let active: number | null = null;

  const locate = (event: PointerEvent): { x: number; y: number } => {
    const { left, top } = canvas.getBoundingClientRect();
    return toLogical(event.clientX - left, event.clientY - top);
  };

  const move = (event: PointerEvent): void => {
    const intent: Intent = { type: "move", ...locate(event) };
    // only the last position before a tick matters
    if (intents.at(-1)?.type === "move") {
      intents.pop();
    }
    intents.push(intent);
  };

  const release = (event: PointerEvent): void => {
    if (event.pointerId !== active) {
      return;
    }
    active = null;
    intents.push({ type: "release" });
    if (event.pointerType !== "mouse") {
      intents.push(NOWHERE);
    }
  };

  canvas.addEventListener(
    "pointerdown",
    (event) => {
      if (active !== null || event.button !== 0) {
        return;
      }
      event.preventDefault();
      active = event.pointerId;
      canvas.setPointerCapture(event.pointerId);
      intents.push({ type: "press", ...locate(event) });
    },
    { signal },
  );
  canvas.addEventListener(
    "pointermove",
    (event) => {
      // no button is down anymore: the release happened where the browser did not tell us about it
      // (outside of the window), without this the figure would stick to the mouse
      if (event.buttons === 0) {
        release(event);
      }
      if (active === null || active === event.pointerId) {
        move(event);
      }
    },
    { signal },
  );
  canvas.addEventListener("pointerup", release, { signal });
  canvas.addEventListener("pointercancel", release, { signal });
  canvas.addEventListener("lostpointercapture", release, { signal });
  canvas.addEventListener(
    "pointerleave",
    () => {
      if (active === null) {
        intents.push(NOWHERE);
      }
    },
    { signal },
  );

  // holding a finger is a move in this game, for a phone it means: select text, show the magnifier or a menu.
  // Pointer events come anyway. Has to be passive: false, otherwise preventDefault is ignored
  const prevent = (event: Event): void => event.preventDefault();
  canvas.addEventListener("touchstart", prevent, { signal, passive: false });
  canvas.addEventListener("contextmenu", prevent, { signal });

  return {
    take() {
      const taken = intents;
      intents = [];
      return taken;
    },
    destroy() {
      listeners.abort();
    },
  };
}
