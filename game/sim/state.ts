/**
 * Shape of the whole state of a game and the function creating it.
 *
 * Plain data only (no classes, no functions), so a state can be cloned, compared in tests and serialised.
 */
import { SOUNDS_CLIP, TITLES_CLIP } from "../content/clips.ts";
import { BONUS, LEVELS, LEVEL_COUNT, type Level } from "../content/levels.ts";
import { DEPTH, TICKS_PER_SECOND } from "../content/tuning.ts";
import type { Point } from "./bounds.ts";
import { createClip, type ClipState } from "./clip.ts";
import { createRng, random, type Rng } from "./rng.ts";

export type Team = "red" | "green";

/** What the player does, in logical coordinates. */
export type Intent = { type: "press"; x: number; y: number } | { type: "move"; x: number; y: number } | { type: "release" };

/** What happened during a tick, for audio, effects and tests. */
export type GameEvent =
  | { type: "throw"; team: Team; force: number; x: number; y: number }
  | { type: "splat"; team: Team; x: number; y: number }
  | { type: "hit"; id: number; team: Team; hitPoints: number }
  | { type: "out"; id: number; team: Team }
  | { type: "level"; level: number }
  | { type: "over"; win: boolean; score: number }
  | { type: "sound"; name: string };

type FigureBase = {
  id: number;
  x: number;
  y: number;
  depth: number;
  hitPoints: number;
  dead: boolean;
  walking: boolean;
  walkSpeed: number;
  /** where to go. Stays set when a hit interrupts the walk, the figure resumes it later */
  target: Point | null;
  velocity: Point;
  clip: ClipState;
};

export type RedFigure = FigureBase & {
  team: "red";
  /** ticks left, the flag `dazed` of the clip says if the figure can be used */
  dazed: number;
  meter: ClipState;
};

export type GreenFigure = FigureBase & {
  team: "green";
  balling: number;
  cocking: number;
  /** can't be hit. Set by the logic, cleared one tick after the clip says that the figure got up */
  down: boolean;
  /** limit of the time spent in the "hit" animation */
  hitTicks: number;
};

export type Figure = RedFigure | GreenFigure;

export type Ball = {
  id: number;
  team: Team;
  force: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  originX: number;
  shadowX: number;
  shadowY: number;
  depth: number;
  shadowDepth: number;
  shadow: ClipState;
  /** can't hit anybody anymore: too weak or too close to the ground */
  ineffective: boolean;
  /** 0 in the air, then ticks since landing */
  landed: number;
  dead: boolean;
};

export type GameState = {
  tick: number;
  rng: Rng;
  /** all levels of this game, the last one is random */
  levels: Level[];
  /** number of the current level, from 1. 0 before the first tick */
  level: number;
  /** level to start a new game from on the next tick */
  restart: number | null;
  startTick: number;
  score: number;
  over: "win" | "lose" | null;
  /** tick at which sounds of figures taken out have ended, a finished level waits for it */
  outSoundEnd: number;
  /** additional ticks of waiting after that sound */
  roundEndPause: number;
  figures: Figure[];
  balls: Ball[];
  sounds: ClipState;
  titles: ClipState;
  /** figures of the player are not kept on their side of the diagonal */
  freeMove: boolean;
  pointer: Point;
  /** id of the figure held by the player */
  held: number | null;
  /** id of the figure under the pointer */
  hover: number | null;
  nextId: number;
  nextDepth: { shadow: number; ground: number; live: number };
};

export function createState(seed: number, level = 1, roundEndPauseMs = 0): GameState {
  if (!Number.isInteger(level) || level < 1 || level > LEVEL_COUNT) {
    throw new RangeError(`level has to be an integer from 1 to ${LEVEL_COUNT}`);
  }
  const rng = createRng(seed);
  return {
    tick: 0,
    rng,
    levels: [...structuredClone(LEVELS), createBonus(rng)],
    level: 0,
    restart: level,
    startTick: 0,
    score: 0,
    over: null,
    outSoundEnd: 0,
    roundEndPause: Math.ceil((roundEndPauseMs * TICKS_PER_SECOND) / 1000),
    figures: [],
    balls: [],
    sounds: createClip(SOUNDS_CLIP, { rng }),
    titles: createClip(TITLES_CLIP, { rng }),
    freeMove: false,
    pointer: { x: -1000, y: -1000 },
    held: null,
    hover: null,
    nextId: 1,
    nextDepth: { ...DEPTH },
  };
}

function createBonus(rng: Rng): Level {
  const { title, speed, count, area, entry } = BONUS;
  const starts = Array.from({ length: count }, (_, index) => {
    const toX = area.x + random(rng) * area.width;
    const toY = area.y + random(rng) * area.height;
    const [x, y] = entry(toX, toY, index);
    return { x, y, toX, toY };
  });
  return { title, speed, starts };
}
