/**
 * Headless timeline: plays a movie clip described in content/clips.ts without drawing anything.
 *
 * The original keeps part of the game state in its animations. Running them here, one frame per tick, makes that
 * state available to the logic and to tests, and the renderer only draws the frame it is told to.
 */
import type { ClipAction, ClipDef } from "../content/clips.ts";
import { random, type Rng } from "./rng.ts";

export type ClipState = { frame: number; playing: boolean; flags: Record<string, boolean> };

/** What actions of a clip may need from the outside. */
export type ClipContext = {
  rng: Rng;
  playSound?: (name: string) => void;
  soundBusy?: () => boolean;
  restartChild?: () => void;
};

/** A new clip stands on frame 1 with the actions of that frame done. */
export function createClip(def: ClipDef, context: ClipContext): ClipState {
  const clip: ClipState = { frame: 1, playing: true, flags: {} };
  runActions(clip, def, context);
  return clip;
}

/** Jump to a label or a frame. Going to the current frame does not run its actions again, as in Flash. */
export function gotoFrame(
  clip: ClipState,
  def: ClipDef,
  target: string | number,
  play: boolean,
  context: ClipContext,
): void {
  const frame = typeof target === "number" ? target : def.labels[target];
  if (frame === undefined || frame < 1 || frame > def.frames) {
    throw new Error(`clip has no frame "${target}"`);
  }
  clip.playing = play;
  if (frame === clip.frame) {
    return;
  }
  clip.frame = frame;
  runActions(clip, def, context);
}

/** One tick: move to the next frame, after the last one start from the beginning. */
export function advanceClip(clip: ClipState, def: ClipDef, context: ClipContext): void {
  if (!clip.playing) {
    return;
  }
  gotoFrame(clip, def, clip.frame === def.frames ? 1 : clip.frame + 1, true, context);
}

function runActions(clip: ClipState, def: ClipDef, context: ClipContext): void {
  for (const action of def.actions[clip.frame] ?? []) {
    runAction(clip, def, action, context);
  }
}

function runAction(clip: ClipState, def: ClipDef, action: ClipAction, context: ClipContext): void {
  switch (action.do) {
    case "stop":
      clip.playing = false;
      break;
    case "goto":
      gotoFrame(clip, def, action.to, action.play, context);
      break;
    case "jump": {
      const by = Math[action.rounding](random(context.rng) * action.spread);
      gotoFrame(clip, def, clip.frame + by, action.play, context);
      break;
    }
    case "set":
      clip.flags[action.flag] = action.value;
      break;
    case "restartChild":
      context.restartChild?.();
      break;
    case "sound":
      context.playSound?.(action.name);
      break;
    case "maybeSound":
      if (!context.soundBusy?.() && random(context.rng) < action.chance) {
        context.playSound?.(action.names[random(context.rng) < 0.5 ? 0 : 1]);
      }
      break;
  }
}
