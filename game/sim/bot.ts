/**
 * Scripted player: looks at the state, returns intents. Exists for simulation tests, which need somebody
 * able to win a whole game without a browser. Uses only press, move and release, but with superhuman speed.
 *
 * 1. moves all figures to the top right corner: balls fly down and to the right, so hardly any gets there
 * 2. charges the meter of one of them in the corner
 * 3. jumps to a place from which a full force throw meets the closest target, throws, goes back
 */
import { BALL, HIT, RED, RED_LINE, STAGE } from "../content/tuning.ts";
import { clampToSide, type Point } from "./bounds.ts";
import { isUsable } from "./figure.ts";
import type { GameState, GreenFigure, Intent } from "./state.ts";
import { greens, reds } from "./step.ts";

/** Ticks a full force ball needs to get to the target from the place chosen by aim(). */
const FLIGHT = 4;

function aim(target: GreenFigure): Point {
  const lead = target.walking ? FLIGHT : 0;
  const x = target.x + target.velocity.x * lead;
  const y = target.y + target.velocity.y * lead;
  const spot = {
    x: x - BALL.red.vx * FLIGHT,
    y: y + HIT.offsetY - RED.throwOffsetY - BALL.red.vy * FLIGHT,
  };
  const inside = {
    x: Math.min(Math.max(spot.x, 0), STAGE.width),
    y: Math.min(Math.max(spot.y, 0), STAGE.height),
  };
  const { x: allowed } = clampToSide(RED_LINE, inside, "right");
  // pushed to the right by the diagonal: go down as well, to stay on the line of the throw
  const shift = allowed - inside.x;
  const below = { x: allowed, y: Math.min(inside.y + shift / 2, STAGE.height) };
  return clampToSide(RED_LINE, below, "right");
}

const SHELTER: Point = { x: STAGE.width, y: 0 };

const isSheltered = ({ x, y }: Point): boolean => x === SHELTER.x && y === SHELTER.y;

export function playBot(state: GameState): Intent[] {
  const hide: Intent = { type: "move", ...SHELTER };
  const usable = reds(state).filter(isUsable);
  const exposed = usable.find((figure) => figure.id !== state.held && !isSheltered(figure));
  const held = usable.find(({ id }) => id === state.held);

  if (held === undefined) {
    const figure = exposed ?? usable[0];
    return figure ? [{ type: "press", x: figure.x, y: figure.y }, hide] : [];
  }

  if (exposed && isSheltered(held)) {
    return [{ type: "release" }, { type: "press", x: exposed.x, y: exposed.y }, hide];
  }

  if (held.meter.frame < RED.meterFrames) {
    return [hide];
  }

  if (!isSheltered(held)) {
    return [{ type: "release" }, { type: "press", x: held.x, y: held.y }, hide];
  }

  const [spot] = greens(state)
    .filter(({ dead, down, x, y }) => !dead && !down && x > 0 && y > 0)
    .map(aim)
    .sort((a, b) => a.x - b.x);
  return spot ? [{ type: "move", ...spot }] : [hide];
}
