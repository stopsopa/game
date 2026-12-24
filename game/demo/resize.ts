/**
 * Handle in the corner of the demo page: drag it to make the game bigger or smaller.
 *
 * The box stays in the center of the page and takes more or less space on all sides.
 * Changes only the css variable --game-width, proportions come from the canvas and its sharpness from the
 * ResizeObserver in game.ts. A handle of our own instead of css `resize`: that one hides under the canvas in some
 * browsers and can't follow a corner of a centered element.
 */
const MIN_WIDTH = 240;
const CORRECTIONS = 5;

export type ResizeOptions = {
  handle: HTMLElement;
  /** element with the size of the game */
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
    // where the corner goes when the box gets wider depends on the page (centered or already touching the top of
    // the window), so instead of computing it: set a width, look how far the corner is, correct
    for (let i = 0; i < CORRECTIONS; i++) {
      const { right, bottom, width, height } = box.getBoundingClientRect();
      const x = event.clientX + grab.x - right;
      const y = event.clientY + grab.y - bottom;
      const slope = height / width;
      const wanted = width + (x * 0.5 + y * slope) / (0.25 + slope * slope);
      const extend = Number(getComputedStyle(target).getPropertyValue("--game-extend")) || 1;
      // the page limits the box to the window, don't let the variable run away further than that
      const limited = Math.min(Math.max(wanted, MIN_WIDTH), document.documentElement.clientWidth);
      target.style.setProperty("--game-width", `${(limited / extend).toFixed(2)}px`);
    }
  });
}
