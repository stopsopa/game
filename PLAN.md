# PLAN

## 1. Source material

Maps: [decompiled/MAP.md](decompiled/MAP.md), [decompiled_swftools/MAP.md](decompiled_swftools/MAP.md).

| Tool | Gives | Output |
| --- | --- | --- |
| JPEXS FFDec | readable AS2, pngs of every clip frame, svg shapes, mp3 | `decompiled/` |
| swftools (`swfdump`, `swfextract`) | header, tags, frame labels, placements, bytecode | `decompiled_swftools/` |

resolution: 592x320, 20 fps, AS2, logic counted in frames, state partly kept in clips (see MAP).

## 2. Setup

- node `24.12.0` in `.nvmrc` and `.tool-versions`.
- TypeScript 7, no bundler. Sources import siblings as `./x.ts`:
  node runs them directly (type stripping) for tests, `tsc` rewrites to `./x.js` for the browser (`rewriteRelativeImportExtensions`).
- `tsconfig.json`: typecheck, tests included. `tsconfig.build.json`: emits `x.js` next to every `x.ts`, tests excluded. Emitted js is gitignored.
- `xx.ts`:

| Command | What |
| --- | --- |
| `xx help` | link to GitHub, local url, list of commands |
| `xx dev` | python http server from the root of the project (`PORT`, default 4286) + `tsc --watch` |
| `xx build` | `game/**/*.ts` → `*.js` in place, esm |
| `xx type` / `xx "type watch"` | typecheck once / in watch mode |
| `xx test [file]` | `node --test`, tests written in TypeScript |
| `xx atlas` | `decompiled/` → `game/assets/`, `game/content/atlas.ts` |
| `xx coverage` | the same with `--experimental-test-coverage` |

## 3. Architecture of `game/`

One entry: `game/game.ts`, everything else imported from it with native esm, assets resolved relative to the module
(`new URL("./assets/x.png", import.meta.url)`), so the directory works wherever it is served from.

```ts
mount(target: HTMLCanvasElement | HTMLElement, options?): Promise<{ destroy; pause; resume; setSpeed }>;
```

Given a `<div>` it creates the `<canvas>` itself.

```
game/
  game.ts            mount: preload → state → loop
  index.html         demo page
  settings.json      central settings, loaded by mount (settings.ts)
  loop.ts            fixed timestep accumulator, speed multiplier
  input.ts           pointer events → intents in logical coordinates
  sim/               pure logic, no DOM, no time, no Math.random
    state.ts         types + createState(seed)
    rng.ts           seeded generator, its state is part of the game state
    step.ts          step(state, intents) → events
    figure.ts  ai.ts  ball.ts  collision.ts  bounds.ts
    clip.ts          headless timeline: labels, stop / play / goto, flags set on frames
  content/           data only: levels, tuning constants, sprite manifest, sound manifest
  render/
    scale.ts         logical size ↔ size on the screen
    sprites.ts       decoded bitmaps
    draw.ts          state → canvas, sorted by depth
  audio/audio.ts     Web Audio
  assets/preload.ts  loads everything before the first frame
```

Rules:

1. **Fixed tick, frame counters.** 20 ticks per second. `step()` advances exactly one tick, all timers are integers. Rendering may interpolate, logic never sees real time.
2. **Simulation is deterministic and pure.** Input: state + list of intents (`press x y`, `move x y`, `release`). Output: mutated state + events (`throw`, `splat`, `hit`, `out`, `level`, `over`). Random numbers from a seeded generator kept in the state. The same seed and intents always give the same game.
3. **Speed lives in the loop.** x10 = loop calls `step()` ten times per tick of the clock; tests call it in a plain `for`.
4. **Clips as data.** Where logic depends on an animation (charge meter, "is lying", "sound channel busy"), the simulation runs a headless timeline (`clip.ts`: frame number, labels, actions per frame). Renderer only draws the frame the simulation says.
5. **Content is swappable.** Sprites, sounds, level tables and tuning constants live only in `content/` and `assets/`; engine code holds none of them.
6. **Scaling.** Fixed logical resolution. Canvas backing store = size in css × `devicePixelRatio`, one transform, `ResizeObserver` on the element. Pointer coordinates go back through the same transform.
7. **Precaching.** `preload()` fetches every sprite and sound, decodes sprites with `createImageBitmap` and sounds with `decodeAudioData`, reports progress, resolves when all is in memory. Small frames are packed into atlases by a build script. Nothing is loaded during play.
8. **Sound.** Web Audio: one `AudioContext`, one `AudioBufferSourceNode` per event, no worklet, no worker. Context is resumed on the first pointer gesture.
9. **Renderer and audio are read only.** They read state and events, never change them.

## 4. Tests

`node:test` + `node:assert`, files `game/**/*.test.ts` next to the code, run with type stripping, coverage built in.

| Level | What |
| --- | --- |
| unit | `bounds` (clamp to a side of the diagonal), `ball` (flight, drop, landing), `collision`, hit point transitions, `clip` (labels, stop, goto), `rng`, `scale`, `loop` accumulator with a fake clock |
| state machines | figure and ai with a fixed seed: sequence of states and timers |
| simulation | whole games in sped up time: scripted intents + seed, thousands of ticks. Asserts: two runs are `deepStrictEqual`; invariants on every tick (figures inside their side, no live ball after it landed, counters ≥ 0); a bot wins a game; no input loses a game |
| golden runs | traces of positions per tick compared with numbers derived from the decompiled formulas |

Target: `sim/` close to 100% lines. DOM modules (`render`, `audio`, `input`, `game.ts`) thin, checked by hand in the browser.

## 5. Roadmap

1. ~~Setup: xx.ts, TypeScript, build, watch, server, test runner~~
2. ~~Decompilation review, second dump, MAPs~~
3. ~~`sim/` with tests (rng, bounds, ball, collision, clip, figure, ai, step)~~
4. ~~Simulation tests in sped up time, coverage~~
5. ~~`loop`, `scale`, `input`, `render`, `audio`, `preload`, `game.ts`, `index.html`~~
6. ~~Atlas build script~~
7. ~~Content modules from `decompiled/`, golden runs~~
8. ~~GitHub Actions: checkout → node from `.nvmrc` → install → `type` → `test` → `build` → upload `game/` → deploy to GitHub Pages~~
