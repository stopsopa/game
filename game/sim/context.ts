/**
 * State of the game + events collected during the current tick, handed to every function of the simulation.
 * Holds the few operations which figures, balls and the main step all need.
 */
import { SOUNDS_CLIP, type ClipDef } from "../content/clips.ts";
import { gotoFrame, type ClipContext, type ClipState } from "./clip.ts";
import type { GameEvent, GameState } from "./state.ts";

export type Context = { state: GameState; events: GameEvent[] };

export function soundBusy({ state }: Context): boolean {
  return state.sounds.frame !== 1;
}

/** Starts a sound. The same sound requested again in the same tick is played once, as in Flash. */
export function playSound(context: Context, name: string): void {
  const { state, events } = context;
  if (state.sounds.frame === SOUNDS_CLIP.labels[name]) {
    return;
  }
  gotoFrame(state.sounds, SOUNDS_CLIP, name, true, { rng: state.rng });
  events.push({ type: "sound", name });
}

export function clipContext(context: Context, restartChild?: () => void): ClipContext {
  return {
    rng: context.state.rng,
    playSound: (name) => playSound(context, name),
    soundBusy: () => soundBusy(context),
    restartChild,
  };
}

export function show(
  context: Context,
  clip: ClipState,
  def: ClipDef,
  target: string,
  play: boolean,
  restartChild?: () => void,
): void {
  gotoFrame(clip, def, target, play, clipContext(context, restartChild));
}
