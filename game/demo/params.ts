/**
 * Switches of the demo page kept in the url, so a reload or a shared link gives the same setup.
 *
 * ?f=1   figures of the player move over the entire board
 * ?s=1   empty space around the field
 * ?m=1   no sound
 */
import { createLocationStore } from "./queryparams/core/locationStore.js";
import { createQueryParams } from "./queryparams/core/queryParams.js";

export const params = createLocationStore(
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
    muted: {
      default: false,
      key: "m",
      encode: (value) => (value ? "1" : "0"),
      decode: (value) => value === "1",
    },
  }),
);
