/**
 * Which sprites are drawn on which frame of a clip. Frame ranges and offsets come from the placements in
 * decompiled_swftools/tags_full.txt, pictures from game/assets/atlas.png (positions: atlas.ts).
 */
import type { SpriteName } from "./atlas.ts";

export type Part = {
  sprite: SpriteName;
  dx?: number;
  dy?: number;
  alpha?: number;
  /** darkens the snow instead of covering it, used by shadows and splashes */
  multiply?: boolean;
};

type Range = [from: number, to: number, parts: Part[]];

const shadow = (dx: number, dy: number): Part => ({ sprite: "shadow", dx, dy, multiply: true });

const RED_SHADOW = shadow(-2.6, -17.4);
const RED_WALK_SHADOW = shadow(-0.75, -14);
const RED_WALK_SHADOW_2 = shadow(-3.65, -13.85);
const GREEN_SHADOW = shadow(0.3, -15.6);
const GREEN_DOWN_SHADOW = shadow(-11.1, -17.1);

/** Shadow is the first part: the circle under the hovered figure is drawn right after it. */
export const RED_FRAMES: Range[] = [
  [1, 1, [RED_SHADOW, { sprite: "redRest" }]],
  [2, 2, [RED_SHADOW, { sprite: "redReady" }]],
  [3, 3, [RED_SHADOW, { sprite: "redCock" }]],
  [4, 4, [RED_SHADOW, { sprite: "redToss" }]],
  [5, 6, [RED_SHADOW, { sprite: "redHit" }]],
  [7, 9, [RED_SHADOW, { sprite: "redDazed1" }]],
  [10, 12, [RED_SHADOW, { sprite: "redDazed2" }]],
  [13, 15, [RED_SHADOW, { sprite: "redDazed3" }]],
  [16, 17, [RED_SHADOW, { sprite: "redHit" }]],
  [18, 19, [{ sprite: "redDead1" }]],
  [20, 20, [{ sprite: "redDead2" }]],
  [21, 23, [{ sprite: "redDead3" }]],
  [24, 25, [RED_WALK_SHADOW, { sprite: "redWalk1" }]],
  [26, 36, [RED_WALK_SHADOW_2, { sprite: "redWalk2" }]],
];

export const GREEN_FRAMES: Range[] = [
  [1, 3, [GREEN_SHADOW, { sprite: "greenWalk1" }]],
  [4, 6, [GREEN_SHADOW, { sprite: "greenWalk2" }]],
  [7, 7, [GREEN_SHADOW, { sprite: "greenReady" }]],
  [8, 8, [GREEN_SHADOW, { sprite: "greenBalling" }]],
  [9, 9, [GREEN_SHADOW, { sprite: "greenCock" }]],
  [10, 10, [GREEN_SHADOW, { sprite: "greenToss" }]],
  [11, 12, [GREEN_SHADOW, { sprite: "greenHit1" }]],
  [13, 25, [GREEN_SHADOW, { sprite: "greenHit2" }]],
  [26, 32, [GREEN_SHADOW, { sprite: "greenHit3" }]],
  [33, 34, [GREEN_SHADOW, { sprite: "greenDown1" }]],
  [35, 57, [GREEN_DOWN_SHADOW, { sprite: "greenDown2" }]],
  [58, 59, [GREEN_SHADOW, { sprite: "greenDown1" }]],
  [60, 61, [{ sprite: "greenDead1" }]],
  [62, 62, [{ sprite: "greenDead2" }]],
  [63, 63, [{ sprite: "greenDead3" }]],
  [64, 64, [{ sprite: "greenDead4" }]],
  [65, 68, [GREEN_SHADOW, { sprite: "greenYea1" }]],
  [69, 70, [GREEN_SHADOW, { sprite: "greenYea1", dy: -4 }]],
  [71, 73, [GREEN_SHADOW, { sprite: "greenYea1" }]],
  [74, 75, [GREEN_SHADOW, { sprite: "greenYea1", dy: -4 }]],
  [76, 80, [GREEN_SHADOW, { sprite: "greenYea1" }]],
  [81, 85, [GREEN_SHADOW, { sprite: "greenYea2" }]],
  [86, 98, [GREEN_SHADOW, { sprite: "greenYea3" }]],
];

export const SHADOW_FRAMES: Range[] = [
  [1, 1, [{ sprite: "ballShadow" }]],
  [2, 3, [{ sprite: "splash1", multiply: true }]],
  [4, 5, [{ sprite: "splash2", multiply: true }]],
  [6, 7, [{ sprite: "splash3", multiply: true }]],
  [8, 9, [{ sprite: "splash3", multiply: true, alpha: 0.6 }]],
  [10, 14, [{ sprite: "splash3", multiply: true, alpha: 0.3 }]],
  [15, 15, []],
];

export function partsAt(ranges: Range[], frame: number): Part[] {
  return ranges.find(([from, to]) => frame >= from && frame <= to)?.[2] ?? [];
}

/** Force meter next to the figure: bars appear one by one, each from its own frame. y is relative to the meter. */
export const METER = {
  x: 28.75,
  y: -4.65,
  bars: [
    { from: 1, y: 0, w: 8, h: 2, color: "#009300" },
    { from: 3, y: -3.2, w: 8, h: 2, color: "#009300" },
    { from: 5, y: -6.45, w: 8, h: 2, color: "#00b700" },
    { from: 7, y: -9.65, w: 8, h: 2, color: "#00b700" },
    { from: 9, y: -12.9, w: 8, h: 2, color: "#00b700" },
    { from: 11, y: -16.1, w: 8, h: 2, color: "#00b700" },
    { from: 13, y: -19.2, w: 8, h: 2, color: "#00b700" },
    { from: 15, y: -22.3, w: 8.7, h: 2.1, color: "#71ab6d" },
  ],
};

export const IMAGES = { atlas: "atlas.png", background: "background.jpg" };
