/**
 * Snowball and its shadow.
 *
 * Flight is flat: a ball moves along a straight diagonal until it has covered a distance given by its force, then
 * its vertical speed changes and it falls towards the shadow. A red ball thrown with full force never drops.
 */
import { SHADOW_CLIP } from "../content/clips.ts";
import { BALL } from "../content/tuning.ts";
import { createClip } from "./clip.ts";
import { clipContext, playSound, show, type Context } from "./context.ts";
import type { Ball, Team } from "./state.ts";

export function throwBall(context: Context, team: Team, force: number, x: number, y: number, ineffective = false): Ball {
  const { state, events } = context;
  const { vx, vy } = BALL[team];
  const ball: Ball = {
    id: state.nextId++,
    team,
    force,
    x,
    y,
    vx,
    vy,
    originX: x,
    shadowX: x,
    shadowY: y + BALL.shadowOffsetY,
    depth: ++state.nextDepth.live,
    shadowDepth: ++state.nextDepth.shadow,
    shadow: createClip(SHADOW_CLIP, clipContext(context)),
    ineffective,
    landed: 0,
    dead: false,
  };
  state.balls.push(ball);
  events.push({ type: "throw", team, force, x, y });
  playSound(context, force >= 1 ? "longthrow" : "throw");
  return ball;
}

export function isGone(ball: Ball): boolean {
  return ball.dead || Math.abs(ball.x) > BALL.limit || Math.abs(ball.y) > BALL.limit;
}

export function stepBall(context: Context, ball: Ball): void {
  const { dropDistance, dropBase, ineffectiveVy, landVy, vx, vy } = BALL[ball.team];

  if (ball.landed > 0) {
    ball.landed++;
    ball.dead = ball.landed > BALL.landedTicks;
    return;
  }

  if (ball.vy > ineffectiveVy) {
    ball.ineffective = true;
  }

  if (ball.vy > landVy) {
    ball.landed = 1;
    show(context, ball.shadow, SHADOW_CLIP, "land", true);
    context.events.push({ type: "splat", team: ball.team, x: ball.shadowX, y: ball.shadowY });
    if (ball.team === "red") {
      playSound(context, "splat");
    }
    return;
  }

  if (ball.force < 1 && Math.abs(ball.originX - ball.x) > ball.force * dropDistance) {
    ball.vy += dropBase - ball.force;
    ball.force -= ball.force * BALL.forceDecay;
  }

  ball.x += ball.vx;
  ball.y += ball.vy;
  ball.shadowX += vx;
  ball.shadowY += vy;
}
