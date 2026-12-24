/**
 * Loads and decodes every picture and sound before the first frame, so nothing is fetched during play.
 * Urls are relative to this module: the directory of the game works wherever it is served from.
 */
import { SOUNDS } from "../content/sounds.ts";
import { IMAGES } from "../content/sprites.ts";
import type { Images } from "../render/sprites.ts";

export type Assets = { images: Images; sounds: Map<string, AudioBuffer> };

async function load(file: string): Promise<Response> {
  const response = await fetch(new URL(`./${file}`, import.meta.url));
  if (!response.ok) {
    throw new Error(`can't load ${file}: ${response.status}`);
  }
  return response;
}

/** onProgress gets a number from 0 to 1. */
export async function preload(context: AudioContext, onProgress?: (done: number) => void): Promise<Assets> {
  const names = Object.keys(SOUNDS);
  const total = names.length + Object.keys(IMAGES).length;
  let ready = 0;

  const count = (): void => {
    ready++;
    onProgress?.(ready / total);
  };

  const loadImage = async (file: string): Promise<ImageBitmap> => {
    const response = await load(file);
    const blob = await response.blob();
    const bitmap = await createImageBitmap(blob);
    count();
    return bitmap;
  };

  const loadSound = async (name: string): Promise<[string, AudioBuffer]> => {
    const response = await load(SOUNDS[name]!.file);
    const bytes = await response.arrayBuffer();
    const buffer = await context.decodeAudioData(bytes);
    count();
    return [name, buffer];
  };

  const [atlas, background, sounds] = await Promise.all([
    loadImage(IMAGES.atlas),
    loadImage(IMAGES.background),
    Promise.all(names.map(loadSound)),
  ]);
  return { images: { atlas, background }, sounds: new Map(sounds) };
}
