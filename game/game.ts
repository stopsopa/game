/**
 * Entry of the game: mount(element) and it plays. The only module which connects the simulation with the browser.
 *
 * 1. read settings.json
 * 2. find or create the canvas
 * 3. load everything
 * 4. every tick: intents -> step() -> sounds, every frame: draw()
 *
 *   import { mount } from "./game.js";
 *   const game = await mount(document.querySelector("#game"));
 *   game.setSpeed(2);
 */
import { preload } from "./assets/preload.ts";
import { createAudio } from "./audio/audio.ts";
import { STAGE, TICKS_PER_SECOND } from "./content/tuning.ts";
import { createInput } from "./input.ts";
import { createLoop } from "./loop.ts";
import { draw } from "./render/draw.ts";
import { fit, toLogical } from "./render/scale.ts";
import { loadSettings } from "./settings.ts";
import { createState, type GameEvent } from "./sim/state.ts";
import { step } from "./sim/step.ts";

export type MountOptions = {
  /** the same seed and the same moves give the same game. Default: random */
  seed?: number;
  /** level to start from, 1 - 9. Default: settings.json */
  level?: number;
  speed?: number;
  muted?: boolean;
  /** from 0 to 1. Default: 1 */
  volume?: number;
  /** figures of the player can go everywhere, not only to their side of the diagonal */
  freeMove?: boolean;
  /** width of the empty space around the field, to have where to move the pointer. In pixels of the field, 0 = none */
  extraSpace?: number;
  /** loading, from 0 to 1 */
  onProgress?: (done: number) => void;
  /** everything what happens in the game: throws, hits, levels, the end */
  onEvent?: (event: GameEvent) => void;
};

export type Game = {
  destroy: () => void;
  pause: () => void;
  resume: () => void;
  /** new game from the level given in options, also in the middle of the current one */
  restart: () => void;
  setSpeed: (speed: number) => void;
  setMuted: (muted: boolean) => void;
  /** from 0 to 1 */
  setVolume: (volume: number) => void;
  /** can be changed during the game */
  setFreeMove: (freeMove: boolean) => void;
  setExtraSpace: (extraSpace: number) => void;
};

function createCanvas(parent: HTMLElement): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.dataset.testid = "game-canvas";
  canvas.style.display = "block";
  canvas.style.width = "100%";
  canvas.style.aspectRatio = `${STAGE.width} / ${STAGE.height}`;
  parent.append(canvas);
  return canvas;
}

/** A canvas without a size in css grows with its backing store, which would never end with ResizeObserver. */
function pinSize(canvas: HTMLCanvasElement): void {
  const { width } = canvas;
  const before = canvas.clientWidth;
  canvas.width = width + 1;
  const isUnsized = canvas.clientWidth !== before;
  canvas.width = width;
  if (isUnsized) {
    canvas.style.width = `${STAGE.width}px`;
    canvas.style.aspectRatio = `${STAGE.width} / ${STAGE.height}`;
  }
}

export async function mount(target: HTMLCanvasElement | HTMLElement, options: MountOptions = {}): Promise<Game> {
  const settings = await loadSettings();
  const { seed = Math.floor(Math.random() * 2 ** 32), level = settings.level, speed = 1 } = options;
  const { muted = false, volume = 1, freeMove = false, extraSpace = 0, onProgress, onEvent } = options;
  const state = createState(seed, level, settings.roundEndPauseMs);
  state.freeMove = freeMove;

  const isGivenCanvas = target instanceof HTMLCanvasElement;
  const canvas = isGivenCanvas ? target : createCanvas(target);
  const context = canvas.getContext("2d");
  if (context === null) {
    throw new Error("canvas 2d is not available");
  }
  const removeCanvas = (): void => {
    if (!isGivenCanvas) {
      canvas.remove();
    }
  };

  const audioContext = new AudioContext();
  const { images, sounds } = await preload(audioContext, onProgress).catch((error: unknown) => {
    void audioContext.close();
    removeCanvas();
    throw error;
  });

  const audio = createAudio(audioContext, sounds);
  audio.setMuted(muted);
  audio.setVolume(volume);

  pinSize(canvas);
  const { touchAction } = canvas.style;
  // dragging a figure with a finger must not scroll the page
  canvas.style.touchAction = "none";

  let margin = 0;
  const setMargin = (value: number): void => {
    margin = Math.max(0, value);
    // size of a given canvas belongs to the page, there the field gets smaller instead
    if (!isGivenCanvas) {
      canvas.style.aspectRatio = `${STAGE.width + margin * 2} / ${STAGE.height + margin * 2}`;
    }
  };
  setMargin(extraSpace);

  const measure = () =>
    fit(STAGE, { width: canvas.clientWidth, height: canvas.clientHeight }, devicePixelRatio, margin);
  let view = measure();
  const render = (): void => draw(context, view, images, state);
  const resize = (): void => {
    view = measure();
    canvas.width = view.width;
    canvas.height = view.height;
    render();
  };

  const input = createInput(canvas, (x, y) => toLogical(view, x, y));
  const tick = (): void => {
    for (const event of step(state, input.take())) {
      if (event.type === "sound") {
        audio.play(event.name);
      }
      onEvent?.(event);
    }
  };
  const loop = createLoop({ ticksPerSecond: TICKS_PER_SECOND, tick, render });

  let paused = false;
  const unlock = (): void => {
    if (!paused) {
      audio.unlock();
    }
  };
  // touch counts as a gesture of the user only when it ends
  canvas.addEventListener("pointerdown", unlock);
  canvas.addEventListener("pointerup", unlock);

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  loop.setSpeed(speed);
  loop.start();

  return {
    pause() {
      paused = true;
      loop.stop();
      audio.suspend();
    },
    resume() {
      paused = false;
      // moves made during the pause don't count
      input.take();
      audio.unlock();
      loop.start();
    },
    restart() {
      state.restart = level;
    },
    setSpeed: loop.setSpeed,
    setMuted: audio.setMuted,
    setVolume: audio.setVolume,
    setFreeMove(value) {
      state.freeMove = value;
    },
    setExtraSpace(value) {
      setMargin(value);
      resize();
    },
    destroy() {
      loop.stop();
      observer.disconnect();
      input.destroy();
      canvas.removeEventListener("pointerdown", unlock);
      canvas.removeEventListener("pointerup", unlock);
      canvas.style.touchAction = touchAction;
      images.atlas.close();
      images.background.close();
      audio.destroy();
      removeCanvas();
    },
  };
}
