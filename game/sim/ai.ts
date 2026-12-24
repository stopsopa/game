/**
 * Computer figure: a random state machine walk -> balling (making a ball) -> cock (aiming) -> toss.
 *
 * It does not aim at anybody, difficulty comes only from the number of figures. The order of conditions in
 * stepGreen is the order of the original (GreenSnowDudie.as, frameloop) and matters: each branch ends the tick.
 */
import { GREEN, GREEN_LINE } from "../content/tuning.ts";
import { throwBall } from "./ball.ts";
import { clampToSide, type Point } from "./bounds.ts";
import { playSound, type Context } from "./context.ts";
import { hasArrived, pose, startWalk, takeOut, walk } from "./figure.ts";
import { random, type Rng } from "./rng.ts";
import type { GreenFigure } from "./state.ts";

export function randomDestination(rng: Rng): Point {
  const x = random(rng) * GREEN.wander.x;
  const y = random(rng) * GREEN.wander.y;
  return clampToSide(GREEN_LINE, { x, y }, "left");
}

export function hitGreen(context: Context, figure: GreenFigure): void {
  const { flags } = figure.clip;
  figure.walking = false;
  figure.cocking = 0;
  figure.balling = 0;
  figure.down = false;
  flags.justhit = false;
  flags.down = false;
  figure.hitPoints--;
  context.events.push({ type: "hit", id: figure.id, team: "green", hitPoints: figure.hitPoints });

  if (figure.hitPoints === 0) {
    takeOut(context, figure);
    return;
  }
  if (figure.hitPoints === 1) {
    figure.down = true;
    flags.down = true;
    pose(context, figure, "down", true);
  } else {
    flags.justhit = true;
    figure.hitTicks = GREEN.hitTicks;
    pose(context, figure, "hit", true);
  }
  playSound(context, "hit1");
}

/** All figures of the player are out: the computer celebrates. */
export function celebrate(context: Context, figure: GreenFigure): void {
  figure.dead = true;
  pose(context, figure, "yea", true);
}

export function stepGreen(context: Context, figure: GreenFigure): void {
  const { rng, titles } = context.state;
  const { flags } = figure.clip;

  if (figure.dead || flags.down) {
    return;
  }
  figure.down = false;

  if (flags.justhit) {
    figure.hitTicks--;
    if (figure.hitTicks < 0) {
      flags.justhit = false;
    }
    return;
  }

  if (figure.walking) {
    if (!hasArrived(figure)) {
      walk(context, figure);
      return;
    }
    pose(context, figure, "balling");
    if (titles.flags.visible) {
      figure.walkSpeed = GREEN.waitingSpeed;
      return;
    }
    figure.walking = false;
    figure.target = null;
    return;
  }

  if (figure.cocking > 0) {
    figure.cocking--;
    if (figure.cocking === GREEN.cocking.throwAt) {
      pose(context, figure, "toss");
      const force = GREEN.force.min + random(rng) * GREEN.force.spread;
      throwBall(context, "green", force, figure.x, figure.y + GREEN.throwOffsetY);
    }
    return;
  }

  const wantsToWalk = random(rng) > 1 - GREEN.walkChance;
  if (wantsToWalk || figure.target) {
    startWalk(context, figure, figure.target ?? randomDestination(rng));
    return;
  }

  if (titles.flags.visible) {
    return;
  }

  if (figure.balling > 0) {
    figure.balling--;
    if (figure.balling === 0) {
      pose(context, figure, "cock");
      figure.cocking = GREEN.cocking.min + Math.round(random(rng) * GREEN.cocking.spread);
    }
    return;
  }

  pose(context, figure, "balling");
  figure.balling = GREEN.balling.min + Math.round(random(rng) * GREEN.balling.spread);
}
