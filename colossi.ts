import type { Point } from "./depth.ts";
import type { NaturalNode } from "./sanctuary.ts";

type Field = (x: number, z: number) => number;
type Frame = Point & { sin: number; cos: number };
export function worldPoint(s: Frame, u: number, v: number) {
  return { x: s.x + s.cos * u + s.sin * v, z: s.z - s.sin * u + s.cos * v };
}
type Obstacle = { u: number; v: number; r: number };
export type Colossus = Frame & {
  kind: "skyhorn" | "longtusk";
  id: string;
  y: number;
  yaw: number;
  wear: number;
  solids: Obstacle[];
  ribs: { side: number; v: number; span: number; broken: boolean }[];
};
function footprint(s: Colossus, x: number, z: number, grass = false) {
  const u = (x - s.x) * s.cos - (z - s.z) * s.sin,
    v = (x - s.x) * s.sin + (z - s.z) * s.cos;
  if (!grass && Math.abs(u) < 1.9 && v > -16 && v < 10) return true;
  return s.solids.some(
    (b) => (u - b.u) ** 2 + (v - b.v) ** 2 < (b.r + (grass ? -0.4 : 0.55)) ** 2,
  );
}
// One candidate cluster per cell, well inside the boundary. Delay terrain
// checks until the player, a chunk or the renderer reaches the cluster.
const span = 1280,
  cell = (v: number) => Math.floor(v / span + 0.5);
export function colossi(
  hash: Field,
  floor: Field,
  water: Field,
  reserved: (x: number, z: number) => boolean,
  nodes: NaturalNode,
  camp: readonly Point[],
) {
  const cache = new Map<string, Colossus | null>();
  function choose(
    i: number,
    j: number,
    x0: number,
    z0: number,
  ): Colossus | null {
    const rand = (n: number) => hash(i * 5779 + 1594489, j * 7919 - 47481 + n);
    const id = "titan/" + i + "," + j;
    for (let n = 0; n < 64; n++) {
      const x = x0 + 2 * Math.round(148 * (rand(n * 3) - 0.5)),
        z = z0 + 2 * Math.round(148 * (rand(n * 3 + 1) - 0.5));
      const y = floor(x, z);
      if (y < 2) continue;
      // Place the spine along a contour, with the head on either end.
      const gx = floor(x + 9, z) - floor(x - 9, z),
        gz = floor(x, z + 9) - floor(x, z - 9);
      if (Math.hypot(gx, gz) > 6.7) continue;
      const yaw =
        Math.atan2(gz, -gx) + Math.PI * (rand(n * 3 + 2) > 0.5 ? 1 : 0);
      const s: Colossus = {
        x,
        y,
        z,
        id,
        cos: Math.cos(yaw),
        sin: Math.sin(yaw),
        yaw,
        kind: rand(-1) < 0.5 ? "skyhorn" : "longtusk",
        wear: rand(-2),
        ribs: [],
        solids: [],
      };
      function unsuitable(u: number, v: number, limit: number) {
        const p = worldPoint(s, u, v),
          h = floor(p.x, p.z);
        return h < 0.65 || Math.abs(h - y) > limit || water(p.x, p.z) > 0;
      }
      if (
        unsuitable(0, 17, 3.8) ||
        unsuitable(0, -18, 4) ||
        unsuitable(0, 27, 5.3) ||
        unsuitable(0, -36, 7) ||
        [-15, -4, 7, 17, 24].some(
          (v) => unsuitable(9, v, 6.6) || unsuitable(-9, v, 6.6),
        )
      )
        continue;
      // Reserve the skull, muzzle and tapering sacrum. Rib tips are individual
      // obstacles so the central aisle and gaps between ribs stay walkable.
      s.solids.push(
        { u: 0, v: 16, r: 6.25 },
        { u: 0, v: 22.3, r: 3.85 },
        { u: 0, v: 25.7, r: 2.5 },
      );
      for (let k = 0; k < 9; k++) {
        const v = 8.5 - k * 3.1;
        for (const side of [-1, 1]) {
          const width =
            7.6 +
            Math.sin((k / 8) * Math.PI) * 2.65 +
            0.65 * rand(361 + 2 * k + side);
          const broken = k !== 1 && k !== 6 && rand(311 + 2 * k + side) < 0.2;
          s.ribs.push({ side, v, span: width, broken });
          if (!broken) s.solids.push({ u: side * width, v: v - 1.1, r: 1.04 });
        }
      }
      for (let t = 0; t < 6; t++)
        s.solids.push({ u: tailX(s, t), v: -19 - t * 2.6, r: 2.1 - 0.21 * t });
      if (blocked(s) || reserved(x, z)) continue;
      // Old camps take precedence without rerolling the rest of the world.
      return camp.some((p) => footprint(s, p.x, p.z)) ? null : s;
    }
    return null;
  }
  function blocked(s: Colossus) {
    let hits = 0;
    // Prefer sites with few conflicts. The budget permits at most nine
    // suppressed nodes, with a higher cost for displacing a deposit.
    for (
      let i = Math.floor((s.x - 35) / 4.8);
      i <= Math.floor((s.x + 35) / 4.8);
      i++
    )
      for (
        let j = Math.floor((s.z - 35) / 4.8);
        j <= Math.floor((s.z + 35) / 4.8);
        j++
      ) {
        const dx = (i + hash(i, j)) * 4.8 - s.x,
          dz = (j + hash(i + 177, j)) * 4.8 - s.z;
        const u = dx * s.cos - dz * s.sin,
          v = dx * s.sin + dz * s.cos;
        if (Math.abs(u) > 13 || Math.abs(v) > 34) continue;
        if (!(
          (Math.abs(u) < 1.9 && v > -16 && v < 10) ||
          s.solids.some(
            (b) => (b.u - u) ** 2 + (b.v - v) ** 2 < (b.r + 0.6) ** 2,
          )
        ))
          continue;
        const node = nodes(i, j);
        if (node && (hits += node.tree ? 1 : 1.2) > 9) return true;
      }
    return false;
  }
  let lastI = Infinity,
    lastJ = Infinity,
    cx = 0,
    cz = 0,
    possible = false,
    found: Colossus | null | undefined;
  function resolve(i: number, j: number, x: number, z: number, d: number) {
    if (i !== lastI || j !== lastJ) {
      lastI = i;
      lastJ = j;
      found = undefined;
      possible = !!(i || j) && hash(i + 845242, j - 315746) < 0.47;
      cx = i * span + Math.round(456 * (hash(i + 845243, j - 315746) - 0.5));
      cz = j * span + Math.round(456 * (hash(i + 845244, j - 315746) - 0.5));
    }
    if (!possible || Math.abs(x - cx) > d + 148 || Math.abs(z - cz) > d + 148)
      return null;
    if (found === undefined) {
      const key = i + "," + j;
      found = cache.get(key);
      if (found === undefined) {
        found = choose(i, j, cx, cz);
        if (cache.size >= 20) cache.delete(cache.keys().next().value!);
        cache.set(key, found);
      }
    }
    return found;
  }
  function nearby(x: number, z: number, d: number) {
    const out: Colossus[] = [];
    for (let i = cell(x - d); i <= cell(x + d); i++)
      for (let j = cell(z - d); j <= cell(z + d); j++) {
        const s = resolve(i, j, x, z, d);
        if (s && (x - s.x) ** 2 + (z - s.z) ** 2 <= d * d) out.push(s);
      }
    return out;
  }
  function at(x: number, z: number) {
    const s = resolve(cell(x), cell(z), x, z, 46);
    return s && Math.abs(s.x - x) < 46 && Math.abs(s.z - z) < 46 ? s : null;
  }
  function clear(x: number, z: number, grass = false) {
    const s = at(x, z);
    if (!s) return false;
    return footprint(s, x, z, grass);
  }
  function collide(p: Point) {
    const s = at(p.x, p.z);
    if (!s) return;
    let u = (p.x - s.x) * s.cos - (p.z - s.z) * s.sin,
      v = (p.x - s.x) * s.sin + (p.z - s.z) * s.cos;
    let moved = false;
    for (const b of s.solids) {
      const a = u - b.u,
        c = v - b.v,
        d = Math.hypot(a, c);
      if (d < b.r - 1e-6) {
        u = b.u + b.r * (d ? a / d : 1);
        v = b.v + b.r * (d ? c / d : 0);
        moved = true;
      }
    }
    if (!moved) return;
    // At the seam of overlapping vertebrae a radial push from the next
    // joint can re-enter the previous joint. Exit the union laterally.
    if (
      s.solids.some((b) => (b.u - u) ** 2 + (b.v - v) ** 2 < (b.r - 1e-6) ** 2)
    ) {
      const dir = u < 0 ? -1 : 1;
      for (let i = 0; i < 2; i++)
        for (const b of s.solids) {
          const width = b.r * b.r - (b.v - v) ** 2;
          if (width > (u - b.u) ** 2) u = b.u + dir * Math.sqrt(width);
        }
    }
    Object.assign(p, worldPoint(s, u, v));
  }
  function sight(p: Point) {
    const s = at(p.x, p.z);
    if (!s) return;
    const u = (p.x - s.x) * s.cos - (p.z - s.z) * s.sin,
      v = (p.x - s.x) * s.sin + (p.z - s.z) * s.cos;
    if (
      (Math.abs(u) < 14 && v > -18 && v < 12) ||
      s.solids.some((b) => (u - b.u) ** 2 + (v - b.v) ** 2 < (b.r + 5) ** 2)
    )
      return s;
  }
  return { nearby, clear, collide, sight };
}
export const tailX = (s: Colossus, t: number) =>
  (s.wear > 0.5 ? 1 : -1) * t * t * 0.104;
