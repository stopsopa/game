/**
 * Overlays drawn over the field: texts, their positions and fades, areas which can be pressed.
 *
 * Fades are key points [frame of TITLES_CLIP, alpha], everything between is linear, which is what the
 * color transforms in decompiled_swftools/tags_full.txt add up to. Before the first point of a list alpha is 0.
 */
export type Fade = [frame: number, alpha: number][];
export type Rect = { left: number; top: number; right: number; bottom: number };

type Section = { from: number; to: number; veil: Fade; title: Fade; footer: Fade };

export const SECTIONS: Record<"greetings" | "level" | "lose" | "win" | "credits", Section> = {
  greetings: { from: 2, to: 73, veil: [[2, 1], [36, 0]], title: [[2, 0], [19, 1], [59, 1], [73, 0]], footer: [] },
  level: { from: 74, to: 165, veil: [], title: [[74, 0], [104, 1], [144, 1], [165, 0]], footer: [] },
  lose: { from: 166, to: 270, veil: [[166, 0], [197, 0.8]], title: [[166, 0], [225, 1]], footer: [[253, 0], [270, 1]] },
  win: { from: 271, to: 375, veil: [[271, 0.8]], title: [[271, 0], [330, 1]], footer: [[358, 0], [375, 1]] },
  credits: { from: 376, to: 420, veil: [[376, 0.8]], title: [[376, 1]], footer: [[376, 1]] },
};

export const FONT = '"Helvetica Neue", Helvetica, Arial, sans-serif';

export const TEXTS = {
  greetings: { text: "Seasons greetings", x: 192, y: 161, size: 30, color: "#ff3300" },
  /** the text itself comes from the table of levels */
  level: { x: 296, y: 161, size: 30, color: "#ff3300", align: "center" as const },
  over: { text: "Happy Holidays", x: 203, y: 162, size: 30, color: "#ff3300" },
  score: { x: 296, y: 311, size: 12, color: "#006699", align: "center" as const },
  credits: { text: "CREDITS", x: 19, y: 308, size: 12, color: "#999999" },
  again: { text: "PLAY AGAIN", x: 512, y: 308, size: 12, color: "#999999" },
};

/** Color around the field. */
export const OUTSIDE = "#e8eaed";

/** Top left corner of the picture with credits. */
export const CREDITS_AT = { x: 193, y: 82 };

/** Buttons of the footer, active from the first frame of its fade. */
export const CREDITS_BUTTON: Rect = { left: 8, top: 288, right: 88, bottom: 320 };
export const AGAIN_BUTTON: Rect = { left: 500, top: 288, right: 592, bottom: 320 };
