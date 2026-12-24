/**
 * Ball against figure: a box test, no physics. A ball hits only the other team and only one figure.
 */
import { HIT } from "../content/tuning.ts";
import type { Ball, Figure } from "./state.ts";

export function touches(ball: { x: number; y: number }, figure: { x: number; y: number }): boolean {
  return Math.abs(ball.x - figure.x) < HIT.x && Math.abs(ball.y - (figure.y + HIT.offsetY)) < HIT.y;
}

export function canHit(ball: Ball, figure: Figure): boolean {
  if (ball.dead || ball.ineffective || ball.team === figure.team || figure.dead) {
    return false;
  }
  if (figure.team === "green" && figure.down) {
    return false;
  }
  return touches(ball, figure);
}
