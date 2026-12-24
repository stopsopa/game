/**
 * Logical size of the game <-> size on the screen. One transform used by both the renderer and the input,
 * so what is drawn under the pointer is always what gets pressed.
 */
export type View = {
  /** size of the backing store of the canvas, in physical pixels */
  width: number;
  height: number;
  /** physical pixels per logical pixel */
  scale: number;
  /** margins when the element has different proportions, in physical pixels */
  offsetX: number;
  offsetY: number;
  /** empty space around the logical area, in logical pixels */
  margin: number;
  /** physical pixels per css pixel */
  ratio: number;
};

export type Size = { width: number; height: number };

/** `margin`: empty space to keep on every side of the logical area, in logical pixels. */
export function fit(logical: Size, css: Size, ratio: number, margin = 0): View {
  const width = Math.max(1, Math.round(css.width * ratio));
  const height = Math.max(1, Math.round(css.height * ratio));
  const scale = Math.min(width / (logical.width + margin * 2), height / (logical.height + margin * 2));
  return {
    width,
    height,
    scale,
    offsetX: (width - logical.width * scale) / 2,
    offsetY: (height - logical.height * scale) / 2,
    margin,
    ratio,
  };
}

/** Position in css pixels from the corner of the canvas -> logical position. */
export function toLogical({ scale, offsetX, offsetY, ratio }: View, x: number, y: number): { x: number; y: number } {
  return { x: (x * ratio - offsetX) / scale, y: (y * ratio - offsetY) / scale };
}
