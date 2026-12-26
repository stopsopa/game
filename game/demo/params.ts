/**
 * Switches of the demo page kept in the url, so a reload or a shared link gives the same setup.
 *
 * ?f=1    figures of the player move over the entire board
 * ?s=1    empty space around the field
 * ?w=200  width of that space, without it: extraSpace from settings.json
 * ?m=1    no sound
 * ?v=40   volume of the sound, 0 - 100
 */
import type { Settings } from "../settings.ts";
import { createLocationStore } from "./queryparams/core/locationStore.js";
import { createQueryParams } from "./queryparams/core/queryParams.js";

/** End of the slider, unless settings.json asks for more. */
const MAX_SPACE = 300;

export const maxSpace = ({ extraSpace }: Settings): number => Math.max(MAX_SPACE, extraSpace);

/** Text from the url -> width of the space. Throws when it is wrong, the library uses the default then. */
export function decodeSpace(text: string, max: number): number {
  const value = Number(text);
  if (text.trim() === "" || !Number.isFinite(value) || value < 0 || value > max) {
    throw new RangeError(`width of the space has to be a number from 0 to ${max}`);
  }
  return value;
}

/** Text from the url -> volume in percents. Throws when it is wrong, the library uses the default then. */
export function decodeVolume(text: string): number {
  const value = Number(text);
  if (text.trim() === "" || !Number.isFinite(value) || value < 0 || value > 100) {
    throw new RangeError("volume has to be a number from 0 to 100");
  }
  return value;
}

export const createParams = (settings: Settings) =>
  createLocationStore(
    createQueryParams({
      freeMove: {
        default: false,
        key: "f",
        encode: (value) => (value ? "1" : "0"),
        decode: (value) => value === "1",
      },
      extraSpace: {
        default: false,
        key: "s",
        encode: (value) => (value ? "1" : "0"),
        decode: (value) => value === "1",
      },
      spaceWidth: {
        default: settings.extraSpace,
        key: "w",
        fastChanging: true,
        encode: (value) => String(value),
        decode: (value) => decodeSpace(value, maxSpace(settings)),
      },
      volume: {
        default: 100,
        key: "v",
        fastChanging: true,
        encode: (value) => String(value),
        decode: decodeVolume,
      },
      muted: {
        default: false,
        key: "m",
        encode: (value) => (value ? "1" : "0"),
        decode: (value) => value === "1",
      },
    }),
  );
