import { occupied, type NaturalNode } from "./sanctuary.ts";
import type { Trace } from "./traces.ts";
import type { Zone } from "./world.ts";

export const wonders = {
  Meadows: "orrery",
  Woodland: "lanterns",
  Mountains: "hind",
  Marshlands: "lotus",
  Coastlands: "fossil",
} as const;
export type Wonder = (typeof wonders)[Zone] | "crown";
const types = new Set<string>([...Object.values(wonders), "crown"]);
export const isWonder = (kind: string): kind is Wonder => types.has(kind);

type Field = (x: number, z: number) => number;
// One pass for all biomes. A region can be missing any of them, so avoid
// separate unbounded searches or forcing an unsuitable site onto the terrain.
export function discoveries(
  i: number,
  j: number,
  hash: Field,
  floor: Field,
  water: Field,
  zone: (x: number, z: number, y: number) => Zone,
  excluded: (x: number, z: number) => boolean,
  nodes: NaturalNode,
  sites: Trace[],
) {
  const home = !i && !j;
  if (!home && hash(i - 9472, j + 7254) > 0.58) return;
  const found = new Set<Wonder>();
  const roll = (n: number) => hash(i * 2351 + n + 47025, j * 2167 - 12837);
  for (let k = 0; k < (home ? 2500 : 52) && found.size < (home ? 6 : 1); k++) {
    const dx = 2 * Math.round(138 * (roll(k * 3) - 0.5)),
      dz = 2 * Math.round(138 * (roll(k * 3 + 1) - 0.5));
    const x = 320 * i + dx,
      z = 320 * j + dz;
    if (dx * dx + dz * dz > 157 ** 2 || x * x + z * z < 55 ** 2) continue;
    const y = floor(x, z),
      wet = y < -4.86;
    if (wet ? y < -12 : y < 0.2) continue;
    const kind = wet ? "crown" : wonders[zone(x, z, y)];
    if (
      found.has(kind) ||
      sites.some(
        (s) =>
          (x - s.x) ** 2 + (z - s.z) ** 2 < (wet ? 22 : k < 550 ? 32 : 25) ** 2,
      )
    )
      continue;
    if (wet ? water(x, z) !== 0 : y < water(x, z) + 0.19) continue;
    const gx = floor(x + 2, z) - floor(x - 2, z),
      gz = floor(x, z + 2) - floor(x, z - 2);
    if (Math.hypot(gx, gz) > (wet ? 2.45 : 1.27) || excluded(x, z)) continue;
    const yaw =
      Math.atan2(wet ? gx : -gx, wet ? gz : -gz) +
      (roll(3 * k + 2) - 0.5) * 0.8;
    const cos = Math.cos(yaw),
      sin = Math.sin(yaw);
    if (!wet && occupied(x, z, sin, cos, hash, nodes)) continue;
    const approach = floor(x + 3 * sin, z + 3 * cos);
    if (
      wet ? approach > -3.4 : approach < water(x + 3 * sin, z + 3 * cos) + 0.03
    )
      continue;
    let stable = true;
    for (const a of [-1, 1])
      for (const b of [-0.8, 0.8]) {
        const u = x + a * cos + b * sin,
          v = z - a * sin + b * cos;
        if (
          Math.abs(floor(u, v) - y) > (wet ? 0.86 : 0.42) ||
          (!wet && floor(u, v) < water(u, v))
        )
          stable = false;
      }
    if (!stable) continue;
    sites.push({
      id: i + "," + j + "/" + kind,
      kind,
      x,
      y,
      z,
      yaw,
      cos,
      sin,
      wear: hash(x + 1789, z - 1237),
      levels: [],
      treads: [],
      ...(wet ? { piers: [{ x: 0, z: 0, r: 1.12, top: 3.26, base: 0 }] } : {}),
    });
    found.add(kind);
  }
}
