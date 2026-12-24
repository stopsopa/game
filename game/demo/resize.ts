/**
 * Handle in the corner of the demo page: drag it to make the game bigger or smaller.
 *
 * Changes only the css variable --game-width, proportions come from the canvas and its sharpness from the
 * ResizeObserver in game.ts. A handle of our own instead of css `resize`: that one hides under the canvas in some
 * browsers and can't follow a corner of a centered element.
 */
const MIN_WIDTH = 240;

export type ResizeOptions = {
  handle: HTMLElement;
  /** element with the size of the game, horizontally centered on the page */
  box: HTMLElement;
  /** element which gets --game-width */
  target: HTMLElement;
};

export function makeResizable({ handle, box, target }: ResizeOptions): void {
  /** from the pointer to the corner, so the corner does not jump when grabbed */
  let grab = { x: 0, y: 0 };

  handle.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) {
      return;
    }
    event.preventDefault();
    handle.setPointerCapture(event.pointerId);
    const { right, bottom } = box.getBoundingClientRect();
    grab = { x: right - event.clientX, y: bottom - event.clientY };
  });

  handle.addEventListener("pointermove", (event) => {
    if (!handle.hasPointerCapture(event.pointerId)) {
      return;
    }
    const { left, top, width, height } = box.getBoundingClientRect();
    const x = event.clientX + grab.x - (left + width / 2);
    const y = event.clientY + grab.y - top;
    // per 1px of width the corner moves by half a pixel right (centered) and by `slope` down:
    // take the point of that path which is the closest to the pointer
    const slope = height / width;
    const wanted = (x * 0.5 + y * slope) / (0.25 + slope * slope);
    // the page limits the box to the window, don't let the variable run away further than that
    const available = document.documentElement.clientWidth;
    target.style.setProperty("--game-width", `${Math.round(Math.min(Math.max(wanted, MIN_WIDTH), available))}px`);
  });
}
