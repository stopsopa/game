/**
 * Draws single sprites from the atlas. Knows nothing about the game, only about pictures and their offsets.
 */
import { ATLAS } from "../content/atlas.ts";
import type { Part } from "../content/sprites.ts";

export type Images = { atlas: ImageBitmap; background: ImageBitmap };

export function drawPart(canvas: CanvasRenderingContext2D, atlas: ImageBitmap, part: Part, x: number, y: number): void {
  const { sprite, dx = 0, dy = 0, alpha = 1, multiply = false } = part;
  const frame = ATLAS[sprite];
  canvas.globalAlpha = alpha;
  canvas.globalCompositeOperation = multiply ? "multiply" : "source-over";
  canvas.drawImage(
    atlas,
    frame.x,
    frame.y,
    frame.w,
    frame.h,
    x + dx + frame.ox,
    y + dy + frame.oy,
    frame.w,
    frame.h,
  );
  canvas.globalAlpha = 1;
  canvas.globalCompositeOperation = "source-over";
}
