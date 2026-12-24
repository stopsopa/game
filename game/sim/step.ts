/**
 * One tick of the game, the only entry to the simulation.
 *
 * 1. start a new game when requested
 * 2. every timeline moves by one frame
 * 3. intents of the player
 * 4. next level / end of the game
 * 5. balls: collisions, movement
 * 6. figures
 * 7. balls which are gone are removed
 *
 * Steps 4-7 follow `frameloop` of Snowcraft1Rewrite.as. Three things are deliberately different:
 * - the original removes balls by indexes which shift during the removal and sometimes drops a wrong ball,
 * - there a figure released outside of its own shape sticks to the mouse, here every release throws,
 * - there the next level starts right after the last hit and its tune covers the sound of the last figure.
 */
import { SHADOW_CLIP, SOUNDS_CLIP, TITLES_CLIP } from "../content/clips.ts";
import { AGAIN_BUTTON, CREDITS_BUTTON, SECTIONS, type Rect } from "../content/titles.ts";
import { RED, SCORE, TICKS_PER_SECOND } from "../content/tuning.ts";
import { celebrate, hitGreen, stepGreen } from "./ai.ts";
import { isGone, stepBall } from "./ball.ts";
import type { Point } from "./bounds.ts";
import { advanceClip } from "./clip.ts";
import { canHit } from "./collision.ts";
import { clipContext, show, type Context } from "./context.ts";
import {
  animateFigure,
  createGreen,
  createRed,
  hitRed,
  isUnder,
  isUsable,
  pose,
  pressRed,
  releaseRed,
  stepRed,
} from "./figure.ts";
import type { GameEvent, GameState, GreenFigure, Intent, RedFigure } from "./state.ts";

export function step(state: GameState, intents: readonly Intent[] = []): GameEvent[] {
  const context: Context = { state, events: [] };
  state.tick++;

  if (state.restart !== null) {
    startGame(context, state.restart);
  }

  animate(context);
  for (const intent of intents) {
    applyIntent(context, intent);
  }
  updateHover(context);
  checkProgress(context);
  stepBalls(context);
  for (const figure of state.figures) {
    if (figure.team === "red") {
      stepRed(context, figure);
    } else {
      stepGreen(context, figure);
    }
  }
  state.balls = state.balls.filter((ball) => !isGone(ball));

  return context.events;
}

export function reds(state: GameState): RedFigure[] {
  return state.figures.filter((figure) => figure.team === "red");
}

export function greens(state: GameState): GreenFigure[] {
  return state.figures.filter((figure) => figure.team === "green");
}

function startGame(context: Context, level: number): void {
  const { state } = context;
  state.restart = null;
  state.startTick = state.tick;
  state.score = 0;
  state.over = null;
  state.balls = [];
  show(context, state.titles, TITLES_CLIP, "hidden", false);
  startLevel(context, level);
}

function startLevel(context: Context, level: number): void {
  const { state, events } = context;
  const { starts, speed } = state.levels[level - 1]!;
  state.level = level;
  state.figures = [];
  state.held = null;
  state.hover = null;
  events.push({ type: "level", level });
  show(context, state.titles, TITLES_CLIP, level === 1 ? "seasonsgreetings" : "levelx", true);
  for (const start of RED.starts) {
    createRed(context, start);
  }
  for (const { x, y, toX, toY } of starts) {
    createGreen(context, { x, y }, { x: toX, y: toY }, speed);
  }
}

function animate(context: Context): void {
  const { state } = context;
  advanceClip(state.sounds, SOUNDS_CLIP, clipContext(context));
  advanceClip(state.titles, TITLES_CLIP, clipContext(context));
  for (const figure of state.figures) {
    animateFigure(context, figure);
  }
  for (const ball of state.balls) {
    advanceClip(ball.shadow, SHADOW_CLIP, clipContext(context));
  }
}

function applyIntent(context: Context, intent: Intent): void {
  const { state } = context;
  if (intent.type === "release") {
    const held = reds(state).find(({ id }) => id === state.held);
    if (held) {
      releaseRed(context, held);
      // the pose of the throw stays until the pointer comes back over the figure and leaves it
      state.hover = null;
    }
    return;
  }

  state.pointer = { x: intent.x, y: intent.y };
  if (intent.type === "move" || pressFooter(context)) {
    return;
  }
  const figure = usableUnder(state, state.pointer);
  if (figure) {
    pressRed(context, figure);
  }
}

function usableUnder(state: GameState, point: Point): RedFigure | undefined {
  return reds(state)
    .filter((figure) => isUsable(figure) && isUnder(point, figure))
    .sort((a, b) => b.depth - a.depth)[0];
}

/** Buttons under the summary of a finished game. */
function pressFooter(context: Context): boolean {
  const { state } = context;
  const { frame } = state.titles;
  const isFooterShown = Object.values(SECTIONS).some(
    ({ from, to, footer }) => frame >= from && frame <= to && footer.length > 0 && frame >= footer[0]![0],
  );
  if (state.over === null || !isFooterShown) {
    return false;
  }
  if (isInside(state.pointer, AGAIN_BUTTON)) {
    state.restart = 1;
    return true;
  }
  if (isInside(state.pointer, CREDITS_BUTTON)) {
    show(context, state.titles, TITLES_CLIP, "credits", true);
    return true;
  }
  return false;
}

export function isInside({ x, y }: Point, { left, top, right, bottom }: Rect): boolean {
  return x >= left && x <= right && y >= top && y <= bottom;
}

function updateHover(context: Context): void {
  const { state } = context;
  if (state.held !== null) {
    state.hover = state.held;
    return;
  }
  const next = usableUnder(state, state.pointer)?.id ?? null;
  if (next === state.hover) {
    return;
  }
  const left = reds(state).find(({ id }) => id === state.hover);
  if (left && isUsable(left)) {
    pose(context, left, "ready");
  }
  state.hover = next;
}

function checkProgress(context: Context): void {
  const { state } = context;
  if (state.over === null && greens(state).every(({ dead }) => dead)) {
    // the level is won: let the last figure be heard, balls still in the air can't turn it into a defeat
    if (state.tick < state.outSoundEnd + state.roundEndPause) {
      return;
    }
    if (state.level === state.levels.length) {
      finish(context, true);
    } else {
      startLevel(context, state.level + 1);
    }
  }
  if (state.over === null && reds(state).every(({ dead }) => dead)) {
    for (const figure of greens(state)) {
      if (!figure.dead) {
        celebrate(context, figure);
      }
    }
    finish(context, false);
  }
}

function finish(context: Context, win: boolean): void {
  const { state, events } = context;
  if (win) {
    const seconds = (state.tick - state.startTick) / TICKS_PER_SECOND;
    state.score += Math.max(0, Math.round(SCORE.bonusSeconds - seconds));
  }
  state.over = win ? "win" : "lose";
  show(context, state.titles, TITLES_CLIP, win ? "gameoverwin" : "gameoverlose", true);
  events.push({ type: "over", win, score: state.score });
}

function stepBalls(context: Context): void {
  const { state } = context;
  for (const ball of state.balls) {
    const figure = state.figures.find((candidate) => canHit(ball, candidate));
    if (figure) {
      ball.dead = true;
      if (figure.team === "green") {
        state.score += SCORE.hit;
        hitGreen(context, figure);
      } else {
        hitRed(context, figure);
      }
    }
    if (!isGone(ball)) {
      stepBall(context, ball);
    }
  }
}
