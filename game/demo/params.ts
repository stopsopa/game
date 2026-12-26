/**
 * Switches of the demo page kept in the url, so a reload or a shared link gives the same setup.
 *
 * ?f=1    figures of the player move over the entire board
 * ?w=200  width of the empty border around the field, in pixels of the field. Without it: 50, ?w=0 for no border
 * ?x=2.5  speed of the game, 0.3 - 20. Without it: 1
 * ?m=1    no sound
 * ?v=40   volume of the sound, 0 - 100. Without it: 30
 */
import { createLocationStore } from "./queryparams/core/locationStore.js";
import { createQueryParams } from "./queryparams/core/queryParams.js";

/** End of the slider. */
export const MAX_SPACE = 300;

/** Text from the url -> width of the space. Throws when it is wrong, the library uses the default then. */
export function decodeSpace(text: string, max: number): number {
  const value = Number(text);
  if (text.trim() === "" || !Number.isFinite(value) || value < 0 || value > max) {
    throw new RangeError(`width of the space has to be a number from 0 to ${max}`);
  }
  return value;
}

export const MIN_SPEED = 0.3;
export const MAX_SPEED = 20;

/**
 * Place on the slider, 0 - 1 -> speed. Logarithmic: from 0.3 to 1 has to take a fair part of the slider, on a linear
 * one it would be a few pixels. One digit after the dot below 10, whole numbers above.
 */
export function positionToSpeed(position: number): number {
  const speed = MIN_SPEED * (MAX_SPEED / MIN_SPEED) ** Math.min(1, Math.max(0, position));
  const digits = speed < 10 ? 10 : 1;
  return Math.round(speed * digits) / digits;
}

export const speedToPosition = (speed: number): number =>
  Math.log(speed / MIN_SPEED) / Math.log(MAX_SPEED / MIN_SPEED);

/** Text from the url -> speed. Throws when it is wrong, the library uses the default then. */
export function decodeSpeed(text: string): number {
  const value = Number(text);
  if (text.trim() === "" || !Number.isFinite(value) || value < MIN_SPEED || value > MAX_SPEED) {
    throw new RangeError(`speed has to be a number from ${MIN_SPEED} to ${MAX_SPEED}`);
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

export const createParams = () =>
  createLocationStore(
    createQueryParams({
      freeMove: {
        default: false,
        key: "f",
        encode: (value) => (value ? "1" : "0"),
        decode: (value) => value === "1",
      },
      spaceWidth: {
        default: 50,
        key: "w",
        fastChanging: true,
        encode: (value) => String(value),
        decode: (value) => decodeSpace(value, MAX_SPACE),
      },
      speed: {
        default: 1,
        key: "x",
        fastChanging: true,
        encode: (value) => String(value),
        decode: decodeSpeed,
      },
      volume: {
        default: 30,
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
