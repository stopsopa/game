/**
 * Figures: what both teams share (walking, falling) and the figure of the player.
 *
 * Player: press a figure to charge the meter, drag to move it, release to throw with the force of the meter.
 * One hit makes the figure dazed for a moment, the second one takes it out. Computer figures are in ai.ts.
 */
import { GREEN_CLIP, METER_CLIP, RED_CLIP } from "../content/clips.ts";
import { OUT_SOUNDS } from "../content/sounds.ts";
import { ARRIVE, GREEN, RED, RED_LINE, STAGE, TICKS_PER_SECOND } from "../content/tuning.ts";
import { throwBall } from "./ball.ts";
import { clampToSide, type Point } from "./bounds.ts";
import { advanceClip, createClip } from "./clip.ts";
import { clipContext, playSound, show, soundBusy, type Context } from "./context.ts";
import { random } from "./rng.ts";
import type { Figure, GreenFigure, RedFigure } from "./state.ts";

export function createRed(context: Context, start: Point): RedFigure {
  const { state } = context;
  const figure: RedFigure = {
    id: state.nextId++,
    team: "red",
    x: start.x + RED.enterOffset.x,
    y: start.y + RED.enterOffset.y,
    depth: ++state.nextDepth.live,
    hitPoints: RED.hitPoints,
    dead: false,
    walking: false,
    walkSpeed: RED.walkSpeed,
    target: { ...start },
    velocity: { x: 0, y: 0 },
    clip: createClip(RED_CLIP, clipContext(context)),
    dazed: 0,
    meter: createClip(METER_CLIP, clipContext(context)),
  };
  state.figures.push(figure);
  return figure;
}

export function createGreen(context: Context, at: Point, target: Point, walkSpeed: number): GreenFigure {
  const { state } = context;
  const figure: GreenFigure = {
    id: state.nextId++,
    team: "green",
    ...at,
    depth: ++state.nextDepth.live,
    hitPoints: GREEN.hitPoints,
    dead: false,
    walking: false,
    walkSpeed,
    target,
    velocity: { x: 0, y: 0 },
    clip: createClip(GREEN_CLIP, clipContext(context)),
    balling: 0,
    cocking: 0,
    down: false,
    hitTicks: 0,
  };
  state.figures.push(figure);
  return figure;
}

/** Shows a labelled pose of the figure. */
export function pose(context: Context, figure: Figure, label: string, play = false): void {
  if (figure.team === "red") {
    show(context, figure.clip, RED_CLIP, label, play, () => restartMeter(context, figure));
  } else {
    show(context, figure.clip, GREEN_CLIP, label, play);
  }
}

function restartMeter(context: Context, figure: RedFigure): void {
  figure.meter = createClip(METER_CLIP, clipContext(context));
}

export function animateFigure(context: Context, figure: Figure): void {
  if (figure.team === "red") {
    advanceClip(figure.meter, METER_CLIP, clipContext(context));
    advanceClip(figure.clip, RED_CLIP, clipContext(context, () => restartMeter(context, figure)));
  } else {
    advanceClip(figure.clip, GREEN_CLIP, clipContext(context));
  }
}

export function startWalk(context: Context, figure: Figure, target: Point): void {
  const distance = Math.hypot(target.x - figure.x, target.y - figure.y);
  const scale = distance > 0 ? figure.walkSpeed / distance : 0;
  figure.target = target;
  figure.velocity = { x: (target.x - figure.x) * scale, y: (target.y - figure.y) * scale };
  figure.walking = true;
  pose(context, figure, "walk", true);
}

export function hasArrived({ x, y, target }: Figure): boolean {
  return target === null || (Math.abs(x - target.x) < ARRIVE && Math.abs(y - target.y) < ARRIVE);
}

export function walk(context: Context, figure: Figure): void {
  figure.x += figure.velocity.x;
  figure.y += figure.velocity.y;
  if (!soundBusy(context)) {
    playSound(context, "step");
  }
}

/** Last hit: the figure stays on the ground, under everybody who is still standing. */
export function takeOut(context: Context, figure: Figure): void {
  const { state, events } = context;
  figure.dead = true;
  figure.depth = ++state.nextDepth.ground;
  pose(context, figure, "dead", true);
  const { name, ms } = OUT_SOUNDS[Math.floor(random(state.rng) * OUT_SOUNDS.length)]!;
  playSound(context, name);
  state.outSoundEnd = Math.max(state.outSoundEnd, state.tick + Math.ceil((ms * TICKS_PER_SECOND) / 1000));
  events.push({ type: "out", id: figure.id, team: figure.team });
}

/** Can the player use this figure now. */
export function isUsable(figure: RedFigure): boolean {
  return !figure.dead && !figure.walking && !figure.clip.flags.dazed;
}

export function isUnder({ x, y }: Point, figure: RedFigure): boolean {
  const { left, top, right, bottom } = RED.press;
  const dx = x - figure.x;
  const dy = y - figure.y;
  return dx >= left && dx <= right && dy >= top && dy <= bottom;
}

/** Player pressed the figure: bring it above the other ones and start charging. */
export function pressRed(context: Context, figure: RedFigure): void {
  const { state } = context;
  const highest = state.figures
    .filter((other) => other.team === "red" && !other.dead)
    .reduce<Figure>((top, other) => (other.depth > top.depth ? other : top), figure);
  [figure.depth, highest.depth] = [highest.depth, figure.depth];
  state.held = figure.id;
  pose(context, figure, "cock", true);
}

export function releaseRed(context: Context, figure: RedFigure): void {
  context.state.held = null;
  if (!isUsable(figure)) {
    return;
  }
  const { frame } = figure.meter;
  const force = frame > RED.meterMin ? frame / RED.meterFrames : RED.weakForce;
  throwBall(context, "red", force, figure.x, figure.y + RED.throwOffsetY, force < RED.ineffectiveForce);
  pose(context, figure, "toss");
}

export function hitRed(context: Context, figure: RedFigure): void {
  const { state, events } = context;
  // a hit takes the figure out of the hand of the player
  if (state.held === figure.id) {
    state.held = null;
  }
  figure.hitPoints--;
  events.push({ type: "hit", id: figure.id, team: "red", hitPoints: figure.hitPoints });
  if (figure.hitPoints === 0) {
    takeOut(context, figure);
    return;
  }
  figure.dazed = RED.dazedTicks;
  figure.clip.flags.dazed = true;
  pose(context, figure, "hitdazed", true);
  playSound(context, "hit1");
  playSound(context, "birds");
}

export function stepRed(context: Context, figure: RedFigure): void {
  const { state } = context;
  if (figure.dead) {
    return;
  }

  if (figure.walking) {
    if (hasArrived(figure)) {
      figure.walking = false;
      figure.target = null;
      pose(context, figure, "ready");
    } else {
      walk(context, figure);
    }
    return;
  }

  if (figure.target) {
    startWalk(context, figure, figure.target);
    return;
  }

  if (figure.dazed > 0) {
    figure.dazed--;
    if (figure.dazed === 0) {
      figure.clip.flags.dazed = false;
      pose(context, figure, "ready");
    }
  }

  if (state.held === figure.id) {
    const inside = {
      x: Math.min(Math.max(state.pointer.x, 0), STAGE.width),
      y: Math.min(Math.max(state.pointer.y, 0), STAGE.height),
    };
    Object.assign(figure, inside);
  }
  // every tick, not only while dragging: switching freeMove off brings back figures left on the other side
  if (!state.freeMove) {
    Object.assign(figure, clampToSide(RED_LINE, figure, "right"));
  }
}
