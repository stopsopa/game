/**
 * Keeps figures on their side of the diagonal which splits the field.
 * Only x is corrected: a figure pushed over the line slides along it, exactly as in the original (`checkline`).
 */
export type Line = { x1: number; y1: number; x2: number; y2: number };
export type Point = { x: number; y: number };

export function lineX({ x1, y1, x2, y2 }: Line, y: number): number {
  return ((y - y1) * (x2 - x1)) / (y2 - y1) + x1;
}

export function clampToSide(line: Line, { x, y }: Point, side: "left" | "right"): Point {
  const limit = lineX(line, y);
  return { x: side === "right" ? Math.max(x, limit) : Math.min(x, limit), y };
}
