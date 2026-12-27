import type { Trace } from "./traces.ts";

type Field = (x: number, z: number) => number;
export type Pier = {
  x: number;
  z: number;
  base: number;
  top: number;
  r: number;
};

// Search the existing bed after dry sites have been placed. The front faces
// shallower water, so a diver coming down the slope sees the carvings first.
export function drownedSites(
  i: number,
  j: number,
  hash: Field,
  floor: Field,
  excluded: (x: number, z: number) => boolean,
  sites: Trace[],
) {
  const home = !i && !j;
  if (!home && hash(i + 9101, j + 517) > 0.29) return;
  function find(kind: "gate" | "court", cx: number, cz: number) {
    const gate = kind === "gate";
    const roll = (n: number) =>
      hash(i * 3581 + n + (gate ? 944 : 1971), j * 6253 - 343);
    for (let k = 0; k < (home ? 112 : 20); k++) {
      const local = home && k < 48;
      const x =
        320 * i +
        2 *
          Math.round(
            ((local ? cx : 0) + (roll(2 * k) - 0.5) * (local ? 36 : 246)) / 2,
          );
      const z =
        320 * j +
        2 *
          Math.round(
            ((local ? cz : 0) + (roll(2 * k + 1) - 0.5) * (local ? 36 : 246)) /
              2,
          );
      if (
        Math.hypot(x, z) < 53 ||
        sites.some((s) => Math.hypot(s.x - x, s.z - z) < 36)
      )
        continue;
      const y = floor(x, z);
      if (y > (gate ? -5.25 : -4.12) || y < -11 || excluded(x, z)) continue;
      const yaw = Math.atan2(
        floor(x + 4, z) - floor(x - 4, z),
        floor(x, z + 4) - floor(x, z - 4),
      );
      const piers: Pier[] = [];
      const s: Trace = {
        id: i + "," + j + "/" + kind,
        kind,
        x,
        z,
        y,
        yaw,
        cos: Math.cos(yaw),
        sin: Math.sin(yaw),
        wear: roll(888),
        levels: [],
        treads: [],
        piers,
      };
      function bed(u: number, v: number) {
        return floor(x + u * s.cos + v * s.sin, z - u * s.sin + v * s.cos) - y;
      }
      // A broken paved lane runs between the piers. Avoid sharp drops,
      // cliffs and sites too shallow for surface swimmers to cross freely.
      for (let m = -3; m <= 4; m++) s.levels.push(bed(0, m * 0.96));
      if (
        s.levels.some(
          (h, m) =>
            Math.abs(h) > 0.98 || (m && Math.abs(h - s.levels[m - 1]) > 0.32),
        )
      )
        continue;
      function pier(u: number, v: number, top: number, r: number) {
        piers.push({ x: u, z: v, base: bed(u, v), top, r });
      }
      if (gate) {
        for (const side of [-1, 1]) {
          pier(side * 2.06, 0, side < 0 ? 3.9 : 3.6, 0.69);
          pier(
            side * 2.18,
            3.52,
            bed(side * 2.18, 3.52) + (side < 0 ? 0.69 : 1.55),
            0.5,
          );
        }
      } else {
        pier(0, -1.62, 2.56, 0.47);
        pier(-2.31, 0.63, 1.83, 0.53);
        pier(2.31, 0.63, 0.94, 0.53);
      }
      if (
        piers.some(
          (p) =>
            Math.abs(p.base) > 0.68 || p.top - p.base < 0.5 || y + p.top > -1.6,
        )
      )
        continue;
      sites.push(s);
      return;
    }
  }
  if (home || hash(i - 131, j + 318) < 0.5) find("gate", -114, -98);
  if (home || !sites.some((s) => s.piers)) find("court", -100, 114);
}
