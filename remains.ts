import { occupied, type NaturalNode } from "./sanctuary.ts";
import type { Zone } from "./world.ts";
import type { Point } from "./depth.ts";

export const species = {
  Meadows: "longhorn",
  Woodland: "elderhart",
  Mountains: "torhorn",
  Marshlands: "bogfang",
  Coastlands: "strandjaw",
} as const;
export type Remain = (typeof species)[Zone] | "abyssal";
export type BoneSite = Point & {
  kind: Remain;
  y: number;
  id: string;
  wear: number;
  cos: number;
  sin: number;
  yaw: number;
  deep: boolean;
};
type Field = (x: number, z: number) => number;
// This final layer never participates in location selection for older sites.
// The central basin searches for one specimen of each available species.
// Elsewhere remains are less common, with no forced biome substitution.
export function remains(
  hash: Field,
  floor: Field,
  water: Field,
  zone: (x: number, z: number, y: number) => Zone,
  excluded: (x: number, z: number) => boolean,
  nodes: NaturalNode,
  camp: readonly Point[],
) {
  const cache = new Map<string, BoneSite[]>();
  const reserved = new WeakMap<BoneSite[], BoneSite[]>();
  const cell = (x: number) => Math.floor(x / 320 + 0.5);
  function roll(i: number, j: number) {
    const key = i + "," + j,
      previous = cache.get(key);
    if (previous) return previous;
    const found: BoneSite[] = [];
    const home = !i && !j;
    const rand = (n: number) => hash(i * 6217 - 774321 + n, j * 7141 + 81352);
    const target = home ? 6 : rand(-1) < 0.64 ? 1 : 0;
    for (let n = 0; n < (home ? 1250 : 37) && found.length < target; n++) {
      const dx = Math.round(134 * (rand(3 * n) - 0.5)) * 2,
        dz = Math.round(134 * (rand(3 * n + 1) - 0.5)) * 2;
      const x = i * 320 + dx,
        z = j * 320 + dz;
      if (home && (x * x + z * z < 53 ** 2 || x * x + z * z > 155 ** 2))
        continue;
      const y = floor(x, z),
        deep = y < -5.3;
      if (deep ? y < -11.5 : y < 0.29) continue;
      const kind = deep ? "abyssal" : species[zone(x, z, y)];
      if (
        found.some(
          (s) =>
            s.kind === kind ||
            Math.hypot(s.x - x, s.z - z) < (n < 400 ? 35 : 23),
        )
      )
        continue;
      if (water(x, z) > 0 || excluded(x, z)) continue;
      const gx = floor(x + 2, z) - floor(x - 2, z),
        gz = floor(x, z + 2) - floor(x, z - 2);
      if (Math.hypot(gx, gz) > (deep ? 1.52 : 1.27)) continue;
      const yaw = Math.atan2(-gx, -gz) + (rand(3 * n + 2) - 0.5) * 0.87,
        cos = Math.cos(yaw),
        sin = Math.sin(yaw);
      if (!deep && occupied(x, z, sin, cos, hash, nodes)) continue;
      if (!deep && floor(x + sin * 3.1, z + cos * 3.1) < 0.09) continue;
      // The cranium rests against the slope. Reject excessive burial and
      // exposed roots of the ribs at either side of the spine.
      if (
        [
          [-1, 0],
          [1, 0],
          [0, 1.3],
          [0, -1.7],
          [-0.87, -1.45],
          [0.87, -1.45],
        ].some(([u, v]) => {
          const a = x + cos * u + sin * v,
            b = z - sin * u + cos * v,
            h = floor(a, b);
          return Math.abs(h - y) > (deep ? 0.65 : 0.51) || (!deep && h < 0.08);
        })
      )
        continue;
      found.push({
        kind,
        x,
        y,
        z,
        yaw,
        cos,
        sin,
        deep,
        id: key + "/" + kind,
        wear: hash(x - 3791, z + 874),
      });
    }
    // Suppress a conflicting specimen only after rolling all other positions.
    const list = found.filter((s) =>
      camp.every((p) => Math.hypot(s.x - p.x, s.z - p.z) >= 2.65),
    );
    if (cache.size >= 24) cache.delete(cache.keys().next().value!);
    reserved.set(list, found);
    cache.set(key, list);
    return list;
  }
  let a = Infinity,
    b = Infinity,
    list: BoneSite[] = [];
  function at(x: number, z: number) {
    const i = cell(x),
      j = cell(z);
    if (i !== a || j !== b) {
      a = i;
      b = j;
      list = roll(i, j);
    }
    return list;
  }
  function nearby(x: number, z: number, d: number, includeReserved = false) {
    const out: BoneSite[] = [];
    for (let i = cell(x - d); i <= cell(x + d); i++)
      for (let j = cell(z - d); j <= cell(z + d); j++)
        for (const s of includeReserved
          ? reserved.get(roll(i, j))!
          : roll(i, j))
          if ((x - s.x) ** 2 + (z - s.z) ** 2 < d * d) out.push(s);
    return out;
  }
  function clear(x: number, z: number, grass = false) {
    const r = grass ? 1.68 : 2.65;
    for (const s of at(x, z))
      if ((s.x - x) ** 2 + (s.z - z) ** 2 < r * r) return true;
    return false;
  }
  // One capsule along the spine. Leave room to walk around the antlers,
  // and let swimmers pass above the seabed specimens.
  function separate(p: Point, depth = 0) {
    for (const s of at(p.x, p.z)) {
      if (
        Math.abs(p.x - s.x) > 4 ||
        Math.abs(p.z - s.z) > 4 ||
        (s.deep && depth <= -s.y - 2.86)
      )
        continue;
      const v = Math.max(
        -1.26,
        Math.min(0.5, (p.x - s.x) * s.sin + (p.z - s.z) * s.cos),
      );
      const x = s.x + s.sin * v,
        z = s.z + s.cos * v;
      const dx = p.x - x,
        dz = p.z - z,
        d = Math.hypot(dx, dz),
        r = s.deep ? 1.62 : 1.14;
      if (d < r - 1e-7) {
        p.x = x + r * (d ? dx / d : s.cos);
        p.z = z + r * (d ? dz / d : -s.sin);
      }
    }
  }
  function diveBed(x: number, z: number, bed: number) {
    for (const s of at(x, z))
      if (s.deep) {
        const u = (x - s.x) * s.cos - (z - s.z) * s.sin,
          v = (x - s.x) * s.sin + (z - s.z) * s.cos;
        if (
          u * u + (v - Math.max(-1.26, Math.min(0.5, v))) ** 2 <
          1.62 ** 2 - 1e-6
        )
          return Math.max(bed, s.y + 2.1);
      }
    return bed;
  }
  return { nearby, clear, separate, diveBed };
}
