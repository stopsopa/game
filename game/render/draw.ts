/**
 * State of the game -> canvas. Only reads the state.
 *
 * Order: background, everything on the field sorted by depth, overlay with texts.
 */
import { GREEN_FRAMES, METER, partsAt, RED_FRAMES, SHADOW_FRAMES } from "../content/sprites.ts";
import { CREDITS_AT, FONT, OUTSIDE, SECTIONS, TEXTS, type Fade } from "../content/titles.ts";
import { STAGE } from "../content/tuning.ts";
import type { Ball, Figure, GameState } from "../sim/state.ts";
import type { View } from "./scale.ts";
import { drawPart, type Images } from "./sprites.ts";

type Canvas = CanvasRenderingContext2D;
type Label = { text: string; x: number; y: number; size: number; color: string; align?: CanvasTextAlign };

export function draw(canvas: Canvas, view: View, images: Images, state: GameState): void {
  canvas.setTransform(1, 0, 0, 1, 0, 0);
  // seen only around the field: with extra space or when the element has other proportions
  canvas.fillStyle = OUTSIDE;
  canvas.fillRect(0, 0, view.width, view.height);
  canvas.setTransform(view.scale, 0, 0, view.scale, view.offsetX, view.offsetY);
  canvas.save();
  canvas.beginPath();
  // with extra space around the field everything what stands or flies there is visible too
  canvas.rect(...visibleArea(view));
  canvas.clip();

  // the picture is a bit wider than the field
  const { width, height } = STAGE;
  canvas.drawImage(images.background, 0, 0, width, height, 0, 0, width, height);
  const layers = [
    ...state.figures.map((figure) => ({
      depth: figure.depth,
      paint: () => drawFigure(canvas, images, figure, state.hover === figure.id),
    })),
    ...state.balls.map((ball) => ({ depth: ball.shadowDepth, paint: () => drawShadow(canvas, images, ball) })),
    ...state.balls
      .filter(({ landed }) => landed === 0)
      .map((ball) => ({
        depth: ball.depth,
        paint: () => drawPart(canvas, images.atlas, { sprite: "ball" }, ball.x, ball.y),
      })),
  ];
  for (const { paint } of layers.sort((a, b) => a.depth - b.depth)) {
    paint();
  }
  drawTitles(canvas, view, images, state);

  canvas.restore();
}

function visibleArea({ margin }: View): [x: number, y: number, width: number, height: number] {
  return [-margin, -margin, STAGE.width + margin * 2, STAGE.height + margin * 2];
}

function drawShadow(canvas: Canvas, images: Images, ball: Ball): void {
  for (const part of partsAt(SHADOW_FRAMES, ball.shadow.frame)) {
    drawPart(canvas, images.atlas, part, ball.shadowX, ball.shadowY);
  }
}

function drawFigure(canvas: Canvas, images: Images, figure: Figure, isHovered: boolean): void {
  const { x, y, clip } = figure;
  const parts = partsAt(figure.team === "red" ? RED_FRAMES : GREEN_FRAMES, clip.frame);
  parts.forEach((part, index) => {
    drawPart(canvas, images.atlas, part, x, y);
    if (index === 0 && isHovered) {
      drawPart(canvas, images.atlas, { sprite: "circle" }, x, y);
    }
  });

  if (figure.team === "red" && clip.flags.meter) {
    for (const { from, y: barY, w, h, color } of METER.bars) {
      if (figure.meter.frame >= from) {
        canvas.fillStyle = color;
        canvas.fillRect(x + METER.x, y + METER.y + barY, w, h);
      }
    }
  }
}

/** Alpha at the given frame, linear between the key points. */
export function fadeAt(fade: Fade, frame: number): number {
  const next = fade.findIndex(([at]) => at >= frame);
  if (next === -1) {
    return fade.at(-1)?.[1] ?? 0;
  }
  const [toFrame, toAlpha] = fade[next]!;
  if (toFrame === frame) {
    return toAlpha;
  }
  const from = fade[next - 1];
  if (from === undefined) {
    return 0;
  }
  return from[1] + ((toAlpha - from[1]) * (frame - from[0])) / (toFrame - from[0]);
}

function drawLabel(canvas: Canvas, { text, x, y, size, color, align = "left" }: Label, alpha: number): void {
  canvas.globalAlpha = alpha;
  canvas.fillStyle = color;
  canvas.font = `${size > 20 ? 200 : 400} ${size}px ${FONT}`;
  canvas.textAlign = align;
  canvas.textBaseline = "alphabetic";
  canvas.fillText(text, x, y);
  canvas.globalAlpha = 1;
}

function drawTitles(canvas: Canvas, view: View, images: Images, state: GameState): void {
  const { frame, flags } = state.titles;
  const section = Object.entries(SECTIONS).find(([, { from, to }]) => frame >= from && frame <= to);
  if (!flags.visible || !section) {
    return;
  }
  const [name, { veil, title, footer }] = section;

  canvas.globalAlpha = fadeAt(veil, frame);
  canvas.fillStyle = "#ffffff";
  canvas.fillRect(...visibleArea(view));
  canvas.globalAlpha = 1;

  const alpha = fadeAt(title, frame);
  if (name === "greetings") {
    drawLabel(canvas, TEXTS.greetings, alpha);
  }
  if (name === "level") {
    drawLabel(canvas, { ...TEXTS.level, text: state.levels[state.level - 1]?.title ?? "" }, alpha);
  }
  if (name === "lose" || name === "win") {
    drawLabel(canvas, TEXTS.over, alpha);
  }
  if (name === "credits") {
    drawPart(canvas, images.atlas, { sprite: "credits" }, CREDITS_AT.x, CREDITS_AT.y);
  }

  const footerAlpha = fadeAt(footer, frame);
  if (footerAlpha > 0) {
    drawLabel(canvas, { ...TEXTS.score, text: `SCORE: ${state.score}` }, footerAlpha);
    drawLabel(canvas, TEXTS.credits, footerAlpha);
    drawLabel(canvas, TEXTS.again, footerAlpha);
  }
}
