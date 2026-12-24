/**
 * Builds game/assets and game/content/atlas.ts from decompiled/.
 *
 * The original keeps figures on two big sheets and shows them through elliptical masks, small effects are separate
 * files. This script cuts everything out, packs it into one picture and writes down where each sprite is and how far
 * it lies from the origin of its clip. The result is committed, the script is needed again only when graphics change.
 *
 * 1. cut poses out of the sheets (geometry: matrices from decompiled_swftools/tags_full.txt)
 * 2. add small pictures, trim transparent borders
 * 3. pack in rows, write atlas.png and atlas.ts
 * 4. copy the background and sounds
 *
 * Usage:
 *   node scripts/atlas.ts     # or: xx atlas. Overwrites game/assets/* and game/content/atlas.ts
 */
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { SOUNDS } from "../game/content/sounds.ts";
import { createBitmap, decodePng, encodePng, type Bitmap } from "./png.ts";

const ROOT = join(import.meta.dirname, "..");
const SOURCE = join(ROOT, "decompiled");
const ASSETS = join(ROOT, "game/assets");
const ATLAS_WIDTH = 512;
const GAP = 1;
/** Diameter of the circle used as a mask (shape 9). */
const MASK = 53;

type Sprite = { name: string; bitmap: Bitmap; ox: number; oy: number };

/** mask: scale x, scale y, x, y. sheet: position of the sheet inside the pose. at: position of the pose in the clip. */
type Pose = [name: string, mask: [number, number, number, number], sheet: [number, number], at: [number, number]];

const RED_SHEET = { file: "images/11.png", x: -58.95, y: -17.95 };
const RED_POSES: Pose[] = [
  ["redRest", [0.821, 0.816, -11, -3.8], [-47, -1.05], [-14, -30.5]],
  ["redReady", [0.821, 0.816, -11, -3.8], [-89, -1.1], [-13, -31]],
  ["redCock", [1, 1, -9.8, -8.15], [-25.05, -81.05], [-10.4, -30.65]],
  ["redToss", [0.821, 0.816, -11, -3.8], [-91.05, -80.05], [-12.65, -31.65]],
  ["redHit", [0.821, 0.816, -5.5, -8.75], [-140.1, -6.05], [-9.4, -23.9]],
  ["redDazed1", [1, 1, -9.8, -8.15], [-199.05, 7], [-18.65, -38.65]],
  ["redDazed2", [1, 1, -9.8, -8.15], [-253.05, 7.95], [-21.9, -39.4]],
  ["redDazed3", [1, 1, -9.8, -8.15], [-309.1, 4.9], [-20.4, -35.4]],
  ["redDead1", [1.475, 0.816, -4.95, -7.45], [-149.05, -91.15], [-9.4, -12.4]],
  ["redDead2", [1.527, 1.097, -2.9, -2.75], [-231, -83.1], [-1.9, -17.4]],
  ["redDead3", [1.37, 1.302, -8.1, -6.15], [-317.05, -80.05], [9.6, -19.4]],
  ["redWalk1", [0.821, 0.816, -11, -3.8], [44.95, -1.05], [-14.25, -29.3]],
  ["redWalk2", [1, 1, -9.8, -8.15], [0, 0], [-17.15, -29.15]],
];

const GREEN_SHEET = { file: "images/49.png", x: -380, y: -76.15 };
const GREEN_POSES: Pose[] = [
  ["greenWalk1", [1, 1, -15.7, -10.55], [193.85, 58.2], [-10.9, -28.9]],
  ["greenWalk2", [1, 1, -10.5, -8.65], [247.2, 58.15], [-13.65, -30.4]],
  ["greenReady", [1, 1, -10.2, -11.25], [141.95, 58.15], [-12.15, -30.4]],
  ["greenBalling", [0.802, 0.802, -12.7, -8.45], [88.05, 53.15], [-10.65, -25.65]],
  ["greenCock", [1, 1, -7, -10.5], [47.95, 57.2], [-24.4, -29.65]],
  ["greenToss", [1, 1, -12.45, -13.8], [-13.05, 56.2], [-11.4, -28.4]],
  ["greenHit1", [1, 1, -10.2, -11.25], [353.95, 1.2], [-14.65, -29.15]],
  ["greenHit2", [1, 1, -10.2, -11.25], [306, 1.15], [-13.4, -28.9]],
  ["greenHit3", [1, 1, -10.2, -11.25], [256.1, 1.2], [-13.65, -28.9]],
  ["greenDown1", [1, 1, -10.2, -11.25], [353.95, 1.2], [-16.65, -30.15]],
  ["greenDown2", [1, 1, -10.2, -11.25], [210.05, 0.15], [-29.15, -29.15]],
  ["greenDead1", [1.192, 1.192, -3.95, -11.75], [243.1, -65.65], [-39.65, -34.9]],
  ["greenDead2", [1.58, 1.338, -11.65, -18.1], [336.15, -69.15], [-39.65, -31.65]],
  ["greenDead3", [1.388, 1, -2.3, -6.5], [160.25, -68.75], [-58.15, -31.4]],
  ["greenDead4", [1, 1, -1.65, -10.7], [62.95, -68.85], [-38.15, -31.15]],
  ["greenYea1", [1, 1, -3.95, -12.75], [136.1, -1.85], [-24, -30.05]],
  ["greenYea2", [1, 1, -7, -8.55], [68, -0.85], [-22.4, -31.65]],
  ["greenYea3", [1, 1, -4.9, -6.55], [0, 0], [-23.9, -31.65]],
];

/** Pictures used whole. Offsets of `shadow` are relative to the clip it is placed in (content/sprites.ts). */
const PICTURES: [name: string, file: string, ox: number, oy: number][] = [
  ["shadow", "images/3.png", -10, -7.8],
  ["circle", "images/6.png", -30.45, -30.95],
  ["ball", "sprites/DefineSprite_35_snowball/1.png", -5.05, -4.95],
  ["ballShadow", "sprites/DefineSprite_48_snowballshadow/1.png", -9.45, -9.95],
  ["splash1", "sprites/DefineSprite_40/1.png", -8.05, -3.25],
  ["splash2", "sprites/DefineSprite_43/1.png", -8.2, -9.95],
  ["splash3", "buttons/DefineButton2_46/1_up.png", -9.45, -6.7],
  ["credits", "sprites/DefineSprite_109/1.png", 0, 0],
];

const read = (file: string): Bitmap => decodePng(readFileSync(join(SOURCE, file)));

function copy(from: Bitmap, sx: number, sy: number, to: Bitmap, dx: number, dy: number, width: number, height: number) {
  for (let y = 0; y < height; y++) {
    const start = ((sy + y) * from.width + sx) * 4;
    to.data.set(from.data.subarray(start, start + width * 4), ((dy + y) * to.width + dx) * 4);
  }
}

function cut(sheet: Bitmap, origin: { x: number; y: number }, [name, mask, sheetAt, at]: Pose): Sprite {
  const [scaleX, scaleY, maskX, maskY] = mask;
  const radiusX = (MASK * scaleX) / 2;
  const radiusY = (MASK * scaleY) / 2;
  // from here on in pixels of the sheet
  const shiftX = origin.x + sheetAt[0];
  const shiftY = origin.y + sheetAt[1];
  const centerX = maskX - shiftX + radiusX;
  const centerY = maskY - shiftY + radiusY;
  const left = Math.max(0, Math.floor(centerX - radiusX));
  const top = Math.max(0, Math.floor(centerY - radiusY));
  const right = Math.min(sheet.width, Math.ceil(centerX + radiusX));
  const bottom = Math.min(sheet.height, Math.ceil(centerY + radiusY));

  const bitmap = createBitmap(right - left, bottom - top);
  copy(sheet, left, top, bitmap, 0, 0, bitmap.width, bitmap.height);
  for (let y = 0; y < bitmap.height; y++) {
    for (let x = 0; x < bitmap.width; x++) {
      const distance = Math.hypot((left + x + 0.5 - centerX) / radiusX, (top + y + 0.5 - centerY) / radiusY);
      if (distance > 1) {
        bitmap.data[(y * bitmap.width + x) * 4 + 3] = 0;
      }
    }
  }
  return { name, bitmap, ox: at[0] + shiftX + left, oy: at[1] + shiftY + top };
}

function trim({ name, bitmap, ox, oy }: Sprite): Sprite {
  let left = bitmap.width;
  let top = bitmap.height;
  let right = 0;
  let bottom = 0;
  for (let y = 0; y < bitmap.height; y++) {
    for (let x = 0; x < bitmap.width; x++) {
      if (bitmap.data[(y * bitmap.width + x) * 4 + 3]! > 0) {
        left = Math.min(left, x);
        right = Math.max(right, x + 1);
        top = Math.min(top, y);
        bottom = Math.max(bottom, y + 1);
      }
    }
  }
  if (right === 0) {
    throw new Error(`sprite "${name}" is empty`);
  }
  const trimmed = createBitmap(right - left, bottom - top);
  copy(bitmap, left, top, trimmed, 0, 0, trimmed.width, trimmed.height);
  return { name, bitmap: trimmed, ox: ox + left, oy: oy + top };
}

function pack(sprites: Sprite[]) {
  let x = 0;
  let y = 0;
  let rowHeight = 0;
  const placed = [...sprites]
    .sort((a, b) => b.bitmap.height - a.bitmap.height)
    .map((sprite) => {
      const { width, height } = sprite.bitmap;
      if (x + width > ATLAS_WIDTH) {
        x = 0;
        y += rowHeight + GAP;
        rowHeight = 0;
      }
      const position = { sprite, x, y };
      x += width + GAP;
      rowHeight = Math.max(rowHeight, height);
      return position;
    });
  const atlas = createBitmap(ATLAS_WIDTH, y + rowHeight);
  for (const { sprite, x: left, y: top } of placed) {
    copy(sprite.bitmap, 0, 0, atlas, left, top, sprite.bitmap.width, sprite.bitmap.height);
  }
  return { atlas, placed };
}

const redSheet = read(RED_SHEET.file);
const greenSheet = read(GREEN_SHEET.file);
const sprites = [
  ...RED_POSES.map((pose) => cut(redSheet, RED_SHEET, pose)),
  ...GREEN_POSES.map((pose) => cut(greenSheet, GREEN_SHEET, pose)),
  ...PICTURES.map(([name, file, ox, oy]) => ({ name, bitmap: read(file), ox, oy })),
].map(trim);
const { atlas, placed } = pack(sprites);

mkdirSync(ASSETS, { recursive: true });
writeFileSync(join(ASSETS, "atlas.png"), encodePng(atlas));

const round = (value: number): number => Math.round(value * 100) / 100;
const lines = placed.map(({ sprite: { name, bitmap, ox, oy }, x, y }) => {
  return `  ${name}: { x: ${x}, y: ${y}, w: ${bitmap.width}, h: ${bitmap.height}, ox: ${round(ox)}, oy: ${round(oy)} },`;
});
writeFileSync(
  join(ROOT, "game/content/atlas.ts"),
  `/**
 * Positions of sprites in game/assets/atlas.png. Generated by scripts/atlas.ts (xx atlas), don't edit.
 * x, y, w, h: rectangle in the picture. ox, oy: its top left corner relative to the origin of the drawn object.
 */
export const ATLAS = {
${lines.join("\n")}
};

export type SpriteName = keyof typeof ATLAS;
`,
);

copyFileSync(join(SOURCE, "images/111.jpg"), join(ASSETS, "background.jpg"));
for (const { id, file } of Object.values(SOUNDS)) {
  const target = join(ASSETS, file);
  mkdirSync(dirname(target), { recursive: true });
  copyFileSync(join(SOURCE, `sounds/${id}.mp3`), target);
}

console.log(`atlas ${atlas.width}x${atlas.height}, ${placed.length} sprites, ${Object.keys(SOUNDS).length} sounds`);
