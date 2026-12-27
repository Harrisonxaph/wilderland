import type { Trace } from "./traces.ts";

type Field = (x: number, z: number) => number;
type Point = { x: number; z: number };
export const sacred = ["shrine", "bell", "font"] as const;
export type Devotion = (typeof sacred)[number];
export const devotional = (kind: string): kind is Devotion =>
  kind === "shrine" || kind === "font" || kind === "bell";

export type NaturalNode = (
  a: number,
  b: number,
) => { tree: boolean; s: number } | undefined;
// Reject sites over seeded nodes even when those nodes are depleted.
function occupied(
  x: number,
  z: number,
  sin: number,
  cos: number,
  hash: Field,
  node: NaturalNode,
) {
  const i = Math.floor(x / 4.8),
    j = Math.floor(z / 4.8);
  for (let a = i - 1; a <= i + 1; a++)
    for (let b = j - 1; b <= j + 1; b++) {
      const dx = (a + hash(a, b)) * 4.8 - x,
        dz = (b + hash(a + 177, b)) * 4.8 - z;
      if (dx * dx + dz * dz > 4.8 ** 2) continue;
      const n = node(a, b);
      if (!n) continue;
      if (dx * dx + dz * dz < 2.65 ** 2) return true;
      const u = dx * cos - dz * sin,
        v = dx * sin + dz * cos;
      if (Math.abs(u) < 0.7 + n.s * (n.tree ? 0.18 : 0.79) && v > 0 && v < 3.6)
        return true;
    }
  return false;
}

// Append only after the older traces, including submerged sites, have settled.
// A pre-existing player camp wins any conflict with the new layer.
export function sacredSites(
  i: number,
  j: number,
  hash: Field,
  floor: Field,
  water: Field,
  excluded: (x: number, z: number) => boolean,
  result: Trace[],
  camp: readonly Point[],
  node: NaturalNode,
) {
  const home = i === 0 && j === 0;
  if (!home && hash(i + 3015, j - 9472) > 0.29) return;
  function find(kind: Devotion, index: number) {
    const roll = (n: number) =>
      hash(i * 8753 + n + index * 3217, j * 2713 - 71235);
    for (let k = 0; k < (home ? 920 : 72); k++) {
      const dx = 2 * Math.round(138 * (roll(3 * k) - 0.5)),
        dz = 2 * Math.round(138 * (roll(3 * k + 1) - 0.5));
      if (Math.hypot(dx, dz) > 157) continue;
      const x = 320 * i + dx,
        z = 320 * j + dz;
      if (
        Math.hypot(x, z) < 59 ||
        result.some((s) => Math.hypot(s.x - x, s.z - z) < (k < 270 ? 52 : 39))
      )
        continue;
      const y = floor(x, z);
      if (y < water(x, z) + 0.45 || y > 32) continue;
      // Seek a low font and an upland bell first. The wider search keeps
      // less typical seeds viable without moving a single contour.
      if (
        k < 95 &&
        home &&
        (kind === "font" ? y > 6 : kind === "bell" ? y < 13 : y > 16)
      )
        continue;
      const gx = (floor(x + 2, z) - floor(x - 2, z)) * 0.25,
        gz = (floor(x, z + 2) - floor(x, z - 2)) * 0.25;
      if (Math.hypot(gx, gz) > 0.255) continue;
      const yaw = Math.atan2(-gx, -gz) + (roll(3 * k + 2) - 0.5) * 0.8;
      const sin = Math.sin(yaw),
        cos = Math.cos(yaw);
      if (occupied(x, z, sin, cos, hash, node) || excluded(x, z)) continue;
      const u = x + sin * 3.4,
        v = z + cos * 3.4;
      if (floor(u, v) < water(u, v) + 0.08 || Math.abs(floor(u, v) - y) > 1.35)
        continue;
      let steady = true;
      for (const a of [-1, 1])
        for (const b of [-0.65, 0.65]) {
          const ax = x + a * cos + b * sin,
            az = z - a * sin + b * cos;
          if (
            Math.abs(floor(ax, az) - y) > 0.29 ||
            floor(ax, az) < water(ax, az) + 0.05
          )
            steady = false;
        }
      if (!steady) continue;
      result.push({
        kind,
        x,
        y,
        z,
        yaw,
        sin,
        cos,
        wear: roll(3011),
        levels: [],
        treads: [],
        id: i + "," + j + "/" + kind,
      });
      return;
    }
  }
  const first = result.length;
  if (home) sacred.forEach(find);
  else find(sacred[Math.floor(hash(i - 359, j + 5107) * 3)], 0);
  // Suppress a conflicting discovery, without rerolling its neighbours.
  for (let n = result.length - 1; n >= first; n--)
    if (
      camp.some((p) => Math.hypot(p.x - result[n].x, p.z - result[n].z) < 2.65)
    )
      result.splice(n, 1);
}
