/**
 * Sound manifest: name of a sound (label of SOUNDS_CLIP) -> file in game/assets/sounds.
 * `id` is the id of the sound in the original swf, scripts/atlas.ts copies files by it.
 */
export const SOUNDS: Record<string, { id: number; file: string }> = {
  step: { id: 72, file: "sounds/step.mp3" },
  goodbadugly: { id: 73, file: "sounds/goodbadugly.mp3" },
  throw: { id: 74, file: "sounds/throw.mp3" },
  longthrow: { id: 75, file: "sounds/longthrow.mp3" },
  hit1: { id: 76, file: "sounds/hit1.mp3" },
  kids1: { id: 77, file: "sounds/kids1.mp3" },
  kids2: { id: 78, file: "sounds/kids2.mp3" },
  kids3: { id: 79, file: "sounds/kids3.mp3" },
  laugh: { id: 80, file: "sounds/laugh.mp3" },
  splat: { id: 81, file: "sounds/splat.mp3" },
  birds: { id: 82, file: "sounds/birds.mp3" },
  halaluja: { id: 83, file: "sounds/halaluja.mp3" },
  laugh2: { id: 84, file: "sounds/laugh2.mp3" },
};

/** Sounds of a figure taken out, with the length of the file. The next level waits until the last one ends. */
export const OUT_SOUNDS = [
  { name: "kids1", ms: 728 },
  { name: "kids2", ms: 832 },
  { name: "kids3", ms: 1040 },
];
