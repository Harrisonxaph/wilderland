import type { District } from "./depth.ts";

// Each district has a second, independently saved interior. Keep the order stable.
function wing(
  title: string,
  ink: number,
  emblem:
    | "ear"
    | "bell"
    | "root"
    | "hive"
    | "flue"
    | "bone"
    | "book"
    | "vial"
    | "shell"
    | "prism"
    | "orbit",
  route: 0 | 1 | 2,
  puzzle: "scales" | "stars" | "echo",
  lore: string,
) {
  return { title, ink, emblem, route, puzzle, lore };
}
export const wings = {
  Meadows: [
    wing(
      "Granary of the Last Sun",
      0xffc55c,
      "ear",
      0,
      "scales",
      "The last seed tithe was sealed above the flood line.",
    ),
    wing(
      "Abbey of Mute Bells",
      0xff9766,
      "bell",
      1,
      "echo",
      "The bell ropes end in knots made by children.",
    ),
  ],
  Woodland: [
    wing(
      "The Inverted Grove",
      0x92ef86,
      "root",
      2,
      "stars",
      "The gardeners grafted their escape route into living roots.",
    ),
    wing(
      "Amber Apiary",
      0xffaf35,
      "hive",
      0,
      "scales",
      "Amber combs preserve a generation of sleeping queens.",
    ),
  ],
  Mountains: [
    wing(
      "The Breathing Foundry",
      0xff673d,
      "flue",
      1,
      "scales",
      "A last casting still glows between the flues.",
    ),
    wing(
      "Ossuary of the First Giant",
      0xe6e0ab,
      "bone",
      2,
      "echo",
      "A rib cage too large to carry became the chapel roof.",
    ),
  ],
  Marshlands: [
    wing(
      "Reedbound Library",
      0x6be1bd,
      "book",
      0,
      "echo",
      "High shelves hold the names of the missing.",
    ),
    wing(
      "The Verdigris Still",
      0xc2ec43,
      "vial",
      2,
      "scales",
      "The healers bottled the marsh before it swallowed them.",
    ),
  ],
  Coastlands: [
    wing(
      "Sanctuary of the Conch",
      0x5ae4ff,
      "shell",
      1,
      "echo",
      "Each spiral marks a village lost to the sea.",
    ),
    wing(
      "Pearlglass Grotto",
      0x85b6ff,
      "prism",
      2,
      "stars",
      "Prisms carried the lighthouse beam underground.",
    ),
  ],
  Meridian: [
    wing(
      "The Broken Zenith",
      0xca8cff,
      "orbit",
      1,
      "stars",
      "The astronomers chained the sky here when the tide rose.",
    ),
  ],
};
export function wingOf(s: District) {
  const list = wings[s.style];
  return list[Math.floor(s.wear * 137) % list.length];
}

// A three-bit mechanism. The carved target is chosen before play, never zero.
// Stars flip adjoining lenses. Weights are independent. Echoes use the original bells.
export const setting = (s: District) => 1 + (Math.floor(s.wear * 113) % 7);
export const turnDial = (state: number, dial: number, linked: boolean) =>
  state ^ (linked ? [3, 7, 6][dial] : 1 << dial);
export const lit = (state: number) =>
  ["Sun", "Moon", "Tide"].filter((_, i) => state & (1 << i)).join(" + ") ||
  "dark";
