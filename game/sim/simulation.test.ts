/**
 * Whole games played in sped up time: a seed + a function giving intents, thousands of ticks.
 */
import { describe, it } from "node:test";
import assert from "node:assert";
import { AGAIN_BUTTON, CREDITS_BUTTON } from "../content/titles.ts";
import { OUT_SOUNDS } from "../content/sounds.ts";
import { LEVEL_COUNT, LEVELS } from "../content/levels.ts";
import { RED_LINE } from "../content/tuning.ts";
import { playBot } from "./bot.ts";
import { lineX } from "./bounds.ts";
import { createState, type GameEvent, type GameState, type Intent } from "./state.ts";
import { greens, reds, step } from "./step.ts";

type Player = (state: GameState) => Intent[];
const idle: Player = () => [];

/** A seed with which the bot wins all levels. */
const WINNING_SEED = 11;

function checkInvariants(state: GameState): void {
  for (const figure of state.figures) {
    assert.ok(Number.isFinite(figure.x) && Number.isFinite(figure.y));
    assert.ok(figure.hitPoints >= 0);
    assert.ok(figure.dead || figure.hitPoints > 0);
    if (figure.team === "red") {
      assert.ok(figure.dazed >= 0);
      assert.ok(figure.target !== null || figure.x >= lineX(RED_LINE, figure.y) - 1e-9);
    } else {
      assert.ok(figure.balling >= 0 && figure.cocking >= 0);
    }
  }
  for (const ball of state.balls) {
    assert.ok(!ball.dead);
    assert.ok(ball.landed === 0 || ball.ineffective, "no live ball after it landed");
    assert.ok(ball.landed <= 50);
  }
  const depths = state.figures.map(({ depth }) => depth);
  assert.strictEqual(new Set(depths).size, depths.length);
}

function play(state: GameState, player: Player, limit = 20000): GameEvent[] {
  const events: GameEvent[] = [];
  for (let i = 0; i < limit && (state.over === null || state.restart !== null); i++) {
    events.push(...step(state, player(state)));
    checkInvariants(state);
  }
  assert.notStrictEqual(state.over, null, "the game has to end");
  return events;
}

function wait(state: GameState, ticks: number): void {
  for (let i = 0; i < ticks; i++) {
    step(state);
  }
}

const pressOn = ({ left, top }: { left: number; top: number }): Intent => ({ type: "press", x: left + 5, y: top + 5 });

describe("simulation", () => {
  it("the same seed and intents give the same game", () => {
    const a = createState(11);
    const b = createState(11);
    assert.deepStrictEqual(play(a, playBot), play(b, playBot));
    assert.deepStrictEqual(a, b);
  });

  it("a copy of the state in the middle of a game continues identically", () => {
    const a = createState(5);
    wait(a, 700);
    const b = structuredClone(a);
    assert.deepStrictEqual(play(a, idle), play(b, idle));
    assert.deepStrictEqual(a, b);
  });

  it("no input loses on the first level", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const state = createState(seed);
      const events = play(state, idle);
      assert.strictEqual(state.over, "lose");
      assert.strictEqual(state.level, 1);
      assert.strictEqual(state.score, 0);
      assert.strictEqual(events.filter(({ type }) => type === "over").length, 1);
    }
  });

  it("bot goes through all levels and wins", () => {
    const state = createState(WINNING_SEED);
    const events = play(state, playBot);
    assert.strictEqual(state.over, "win");
    const levels = events.flatMap((event) => (event.type === "level" ? [event.level] : []));
    assert.deepStrictEqual(levels, [1, 2, 3, 4, 5, 6, 7, 8, 9]);

    const hits = events.filter((event) => event.type === "hit" && event.team === "green").length;
    const everybody = LEVELS.reduce((sum, { starts }) => sum + starts.length, 50);
    assert.strictEqual(hits, everybody * 3);
    const bonus = Math.round(1800 - (state.tick - state.startTick) / 20);
    assert.strictEqual(state.score, hits * 10 + bonus);
  });

  it("next level and the final win wait until the sound of the last figure ends", () => {
    const state = createState(WINNING_SEED);
    let soundEnd = 0;
    let transitions = 0;
    while (state.over === null) {
      for (const event of step(state, playBot(state))) {
        const isNext = (event.type === "level" && event.level > 1) || event.type === "over";
        if (isNext) {
          transitions++;
          assert.strictEqual(state.tick, Math.ceil(soundEnd));
        }
        const sound = event.type === "sound" && OUT_SOUNDS.find(({ name }) => name === event.name);
        if (sound) {
          soundEnd = Math.max(soundEnd, state.tick + sound.ms / 50);
        }
      }
    }
    assert.strictEqual(transitions, 9);
  });

  it("roundEndPauseMs is added after that sound", () => {
    const state = createState(1, 1, 1500);
    step(state);
    for (const figure of greens(state)) {
      figure.dead = true;
    }
    state.outSoundEnd = state.tick + 3;
    wait(state, 32);
    assert.strictEqual(state.level, 1);
    step(state);
    assert.strictEqual(state.level, 2);
  });

  it("all figures of the player lost while waiting for the next level: the level is still won", () => {
    const state = createState(1);
    step(state);
    for (const figure of state.figures) {
      figure.dead = true;
    }
    state.outSoundEnd = state.tick + 3;
    wait(state, 2);
    assert.deepStrictEqual([state.level, state.over], [1, null]);
    step(state);
    assert.deepStrictEqual([state.level, state.over], [2, null]);
  });

  it("restart in the middle of a game leaves nothing from the old one", () => {
    const state = createState(1, 5);
    while (state.balls.length === 0) {
      step(state);
    }
    state.restart = 1;
    step(state);
    assert.deepStrictEqual([state.level, state.score, state.restart], [1, 0, null]);
    assert.deepStrictEqual(state.balls, []);
    assert.strictEqual(state.figures.length, 6);
  });

  it("random clicking breaks nothing", () => {
    for (let seed = 1; seed <= 5; seed++) {
      const state = createState(seed, 5);
      let n = seed;
      const chaos: Player = () => {
        n = (n * 48271) % 2147483647;
        const at = { x: (n % 800) - 100, y: ((n >> 8) % 500) - 100 };
        return ([[{ type: "press", ...at }], [{ type: "move", ...at }], [{ type: "release" }], []] as Intent[][])[n % 4]!;
      };
      play(state, chaos);
    }
  });

  it("every level can be started directly, wrong ones are refused", () => {
    for (let level = 1; level <= LEVEL_COUNT; level++) {
      const state = createState(1, level);
      step(state);
      assert.strictEqual(state.level, level);
      assert.strictEqual(reds(state).length, 3);
      assert.strictEqual(greens(state).length, state.levels[level - 1]!.starts.length);
    }
    assert.throws(() => createState(1, 0), RangeError);
    assert.throws(() => createState(1, 10), RangeError);
  });

  it("after the end: credits, then play again starts from level 1", () => {
    const state = createState(1);
    play(state, idle);
    step(state, [pressOn(AGAIN_BUTTON)]);
    assert.strictEqual(state.restart, null, "the button does not work before it is visible");

    wait(state, 120);
    step(state, [{ type: "press", x: 296, y: 160 }]);
    assert.strictEqual(state.titles.frame, 270);
    step(state, [pressOn(CREDITS_BUTTON)]);
    assert.strictEqual(state.titles.frame, 376);
    wait(state, 100);
    assert.strictEqual(state.titles.frame, 420);

    step(state, [pressOn(AGAIN_BUTTON)]);
    const events = step(state);
    assert.deepStrictEqual(events[0], { type: "level", level: 1 });
    assert.strictEqual(state.over, null);
    assert.strictEqual(state.score, 0);
    assert.strictEqual(greens(state).filter(({ dead }) => !dead).length, 3);
  });
});
