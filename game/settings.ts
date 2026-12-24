/**
 * Loads game/settings.json: the central place for things worth changing without touching the code or building.
 * Read once by mount(), a reload of the page is enough to see a change.
 *
 * - level: level to start from, 1 - 9
 * - roundEndPauseMs: silence between the end of the sound of the last figure taken out and the next level or the
 *   final win. The length of that sound itself is always waited for, 0 means no extra pause
 * - extraSpace: width of the empty space around the field when it is turned on (mount() option, checkbox of the demo
 *   page), in pixels of the field, which is 592 x 320
 * - password: asked for by the demo page before the game is shown, "" means no password. Everybody who knows the
 *   url of settings.json can read it
 *
 * Numbers which decide how the game plays (speeds, hit points...) are in content/tuning.ts.
 */
export type Settings = { level: number; roundEndPauseMs: number; extraSpace: number; password: string };

export function parseSettings(data: unknown): Settings {
  const { level, roundEndPauseMs, extraSpace, password } = (data ?? {}) as Record<string, unknown>;
  if (typeof level !== "number" || !Number.isInteger(level) || level < 1) {
    throw new Error("settings.json: level has to be an integer from 1");
  }
  if (typeof roundEndPauseMs !== "number" || !Number.isFinite(roundEndPauseMs) || roundEndPauseMs < 0) {
    throw new Error("settings.json: roundEndPauseMs has to be a number, 0 or more");
  }
  if (typeof extraSpace !== "number" || !Number.isFinite(extraSpace) || extraSpace < 0) {
    throw new Error("settings.json: extraSpace has to be a number, 0 or more");
  }
  if (typeof password !== "string") {
    throw new Error("settings.json: password has to be a text, \"\" for no password");
  }
  return { level, roundEndPauseMs, extraSpace, password };
}

export async function loadSettings(): Promise<Settings> {
  // no-cache: always ask the server if the file has changed
  const response = await fetch(new URL("./settings.json", import.meta.url), { cache: "no-cache" });
  if (!response.ok) {
    throw new Error(`can't load settings.json: ${response.status}`);
  }
  const data: unknown = await response.json();
  return parseSettings(data);
}
