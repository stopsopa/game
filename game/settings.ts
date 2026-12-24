/**
 * Loads game/settings.json: the central place for things worth changing without touching the code or building.
 * Read once by mount(), a reload of the page is enough to see a change.
 *
 * - level: level to start from, 1 - 9
 * - roundEndPauseMs: silence between the end of the sound of the last figure taken out and the next level or the
 *   final win. The length of that sound itself is always waited for, 0 means no extra pause
 * - password: asked for by the demo page before the game is shown, "" means no password. Everybody who knows the
 *   url of settings.json can read it
 * - googleAnalyticsId: measurement id "G-XXXXXXXXXX" for the demo page, "" turns Google Analytics off
 *
 * Numbers which decide how the game plays (speeds, hit points...) are in content/tuning.ts.
 */
export type Settings = { level: number; roundEndPauseMs: number; password: string; googleAnalyticsId: string };

export function parseSettings(data: unknown): Settings {
  const { level, roundEndPauseMs, password, googleAnalyticsId } = (data ?? {}) as Record<string, unknown>;
  if (typeof level !== "number" || !Number.isInteger(level) || level < 1) {
    throw new Error("settings.json: level has to be an integer from 1");
  }
  if (typeof roundEndPauseMs !== "number" || !Number.isFinite(roundEndPauseMs) || roundEndPauseMs < 0) {
    throw new Error("settings.json: roundEndPauseMs has to be a number, 0 or more");
  }
  if (typeof password !== "string") {
    throw new Error("settings.json: password has to be a text, \"\" for no password");
  }
  if (typeof googleAnalyticsId !== "string" || !/^(G-[A-Z0-9]+)?$/.test(googleAnalyticsId)) {
    throw new Error('settings.json: googleAnalyticsId has to look like "G-XXXXXXXXXX", "" turns it off');
  }
  return { level, roundEndPauseMs, password, googleAnalyticsId };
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
