/**
 * Timelines of the original movie clips as data: labels and what happens on frames.
 *
 * Game logic of the original depends on the animations (charge meter, "is lying", "sound channel busy"), so the
 * simulation runs these timelines without drawing them. Frame numbers start from 1, like in
 * decompiled_swftools/tags.txt, which is where the labels come from. Actions come from
 * decompiled/scripts/DefineSprite_*.
 */
export type ClipAction =
  | { do: "stop" }
  | { do: "goto"; to: string | number; play: boolean }
  /** jump forward by a random number of frames from 0 to `spread` */
  | { do: "jump"; spread: number; rounding: "round" | "floor"; play: boolean }
  | { do: "set"; flag: string; value: boolean }
  /** start the child clip (charge meter) from the beginning */
  | { do: "restartChild" }
  | { do: "sound"; name: string }
  /** with the given chance play one of the sounds, only when nothing else is playing */
  | { do: "maybeSound"; chance: number; names: [string, string] };

export type ClipDef = {
  frames: number;
  labels: Record<string, number>;
  actions: Record<number, ClipAction[]>;
};

const stop: ClipAction = { do: "stop" };
const goto = (to: string | number, play: boolean): ClipAction => ({ do: "goto", to, play });
const set = (flag: string, value: boolean): ClipAction => ({ do: "set", flag, value });

export const RED_CLIP: ClipDef = {
  frames: 36,
  labels: { rest: 1, ready: 2, cock: 3, toss: 4, hitdazed: 5, dazed: 7, dead: 16, walk: 24 },
  actions: {
    1: [set("meter", false), stop],
    2: [set("meter", false), set("dazed", false), stop],
    3: [{ do: "restartChild" }, set("meter", true), stop],
    4: [set("meter", false), stop],
    7: [set("meter", false)],
    15: [goto("dazed", true)],
    16: [set("meter", false)],
    18: [{ do: "jump", spread: 3, rounding: "round", play: false }],
    27: [goto("walk", true)],
  },
};

export const METER_CLIP: ClipDef = { frames: 15, labels: {}, actions: { 15: [stop] } };

export const GREEN_CLIP: ClipDef = {
  frames: 98,
  labels: {
    walk: 1,
    ready: 7,
    balling: 8,
    cock: 9,
    toss: 10,
    hit: 11,
    midrecover: 17,
    down: 33,
    dead: 58,
    yea: 65,
    yealoop: 74,
  },
  actions: {
    6: [goto("walk", true)],
    7: [stop],
    8: [stop],
    9: [stop],
    10: [stop],
    11: [set("justhit", true)],
    17: [set("justhit", true), set("down", false)],
    31: [set("justhit", false), set("down", false), goto("walk", true)],
    36: [set("down", true)],
    57: [goto("midrecover", true)],
    60: [{ do: "jump", spread: 4, rounding: "round", play: false }],
    74: [{ do: "jump", spread: 21, rounding: "floor", play: true }],
    78: [{ do: "maybeSound", chance: 0.5, names: ["laugh", "laugh2"] }, goto("yealoop", false)],
    98: [goto("yealoop", false)],
  },
};

export const SHADOW_CLIP: ClipDef = { frames: 15, labels: { land: 2 }, actions: { 1: [stop], 15: [stop] } };

/** Overlays: intro of a level, game over, credits. Flag `visible` also makes computer figures wait. */
export const TITLES_CLIP: ClipDef = {
  frames: 422,
  labels: { hidden: 1, seasonsgreetings: 2, levelx: 74, gameoverlose: 166, gameoverwin: 271, credits: 376 },
  actions: {
    1: [set("visible", false), stop],
    2: [set("visible", true)],
    73: [goto(1, false)],
    74: [set("visible", true), { do: "sound", name: "goodbadugly" }],
    165: [goto(1, false)],
    166: [set("visible", true)],
    270: [stop],
    271: [set("visible", true)],
    290: [{ do: "sound", name: "halaluja" }],
    375: [stop],
    376: [set("visible", true)],
    420: [stop],
  },
};

const toSilence = [goto(1, false)];

/** Timeline used as a sound player: a label starts a sound, frame 1 means that nothing is playing. */
export const SOUNDS_CLIP: ClipDef = {
  frames: 355,
  labels: {
    step: 2,
    goodbadugly: 10,
    throw: 54,
    longthrow: 60,
    hit1: 82,
    kids1: 93,
    kids2: 105,
    kids3: 120,
    laugh: 141,
    splat: 196,
    birds: 204,
    halaluja: 234,
    laugh2: 277,
  },
  actions: {
    1: [stop],
    9: toSilence,
    53: toSilence,
    59: toSilence,
    81: toSilence,
    92: toSilence,
    104: toSilence,
    119: toSilence,
    140: toSilence,
    195: toSilence,
    203: toSilence,
    233: toSilence,
    276: toSilence,
    355: toSilence,
  },
};
