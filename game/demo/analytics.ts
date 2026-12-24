/**
 * Google Analytics of the demo page: visits, started levels, results of games.
 *
 * Turned on by "googleAnalyticsId" in game/settings.json, with "" nothing is loaded from Google at all.
 * Not used on localhost, so development does not spoil the statistics. The game itself knows nothing about it:
 * everything comes from onEvent of mount().
 */
import { loadSettings } from "../settings.ts";
import type { GameEvent } from "../sim/state.ts";

type Hit = { name: string; params: Record<string, string | number | boolean> };

const LOCAL = ["localhost", "127.0.0.1", "[::1]"];

/** Names are the ones recommended by Google Analytics for games, it has ready reports for them. */
export function toHit(event: GameEvent, level: number): Hit | null {
  if (event.type === "level") {
    return { name: "level_start", params: { level_name: String(event.level) } };
  }
  if (event.type === "over") {
    return { name: "post_score", params: { score: event.score, level, win: event.win } };
  }
  return null;
}

/** Returns a function for onEvent of mount(). */
export async function startAnalytics(): Promise<(event: GameEvent) => void> {
  const { googleAnalyticsId: id } = await loadSettings();
  if (id === "" || LOCAL.includes(location.hostname)) {
    return () => {};
  }

  const layer: unknown[] = ((window as unknown as { dataLayer?: unknown[] }).dataLayer ??= []);
  // the script of Google accepts only the object `arguments` here, an array is ignored
  const gtag: (...args: unknown[]) => void = function () {
    layer.push(arguments);
  };
  gtag("js", new Date());
  gtag("config", id);

  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
  document.head.append(script);

  let level = 0;
  return (event) => {
    if (event.type === "level") {
      level = event.level;
    }
    const hit = toHit(event, level);
    if (hit) {
      gtag("event", hit.name, hit.params);
    }
  };
}
