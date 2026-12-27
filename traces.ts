import { discoveries, isWonder, type Wonder } from "./discoveries.ts";
import type { Zone } from "./world.ts";
import {
  sacredSites,
  devotional,
  type Devotion,
  type NaturalNode,
} from "./sanctuary.ts";
import { drownedSites, type Pier } from "./drowned.ts";
import type { Vector3 } from "three";

type Field = (x: number, z: number) => number;
export type Kind =
  | Wonder
  | Devotion
  | "steps"
  | "carving"
  | "statue"
  | "channel"
  | "quern"
  | "gauge"
  | "gate"
  | "court";
export type Trace = {
  id: string;
  kind: Kind;
  x: number;
  z: number;
  y: number;
  yaw: number;
  sin: number;
  cos: number;
  wear: number;
  levels: number[];
  piers?: Pier[];
  treads: { height: number; left: number; right: number }[];
};
// Side and approach radii in the local frame. Most monuments have
// a single upright base, while the bell spans two piers.
const bases: Partial<Record<Kind, [number, number]>> = {
  orrery: [1.21, 1.21],
  lanterns: [1.24, 1.22],
  hind: [1.12, 1.13],
  lotus: [1.08, 1.07],
  fossil: [1.44, 0.94],
  bell: [1.52, 0.82],
  font: [1.11, 1.06],
  shrine: [1.11, 1.06],
  carving: [1.48, 0.99],
  gauge: [0.78, 0.61],
};
const upright = [0.91, 0.84] as const;
export const stride = 0.58;
export function place(site: Trace, u: number, v: number) {
  return {
    x: site.x + site.cos * u + site.sin * v,
    z: site.z - site.sin * u + site.cos * v,
  };
}

// Choose existing slopes. Keep terrain, navigation and map samples intact.
// The local positive Z axis faces downhill, towards the approach.
export function traces(
  hash: Field,
  floor: Field,
  water: Field,
  excluded: (x: number, z: number) => boolean,
  camp: readonly { x: number; z: number }[],
  node: NaturalNode,
  zone: (x: number, z: number, y: number) => Zone,
) {
  const cache = new Map<string, Trace[]>();
  // Keep the original reservation when a saved camp hides a trace. Later
  // layers can respect this footprint even after the player packs up.
  const reserved = new WeakMap<Trace[], Trace[]>();
  function sites(i: number, j: number) {
    const key = i + "," + j,
      old = cache.get(key);
    if (old) return old;
    const result: Trace[] = [];
    function find(kind: Kind, index: number, cx: number, cz: number) {
      const roll = (n: number) =>
        hash(3571 * i + 711 * index + n, 6191 * j + 1739);
      const shore = kind === "gauge";
      const attempts = kind === "quern" || kind === "channel" ? 72 : 32;
      for (let k = 0; k < (index ? 160 : 38); k++) {
        const reach = index && k < attempts ? 32 : 116;
        const x =
          2 *
            Math.round(
              (k < attempts ? cx : 0) / 2 + reach * (roll(3 * k) - 0.5),
            ) +
          320 * i;
        const z =
          2 *
            Math.round(
              (k < attempts ? cz : 0) / 2 + reach * (roll(3 * k + 1) - 0.5),
            ) +
          320 * j;
        if (
          Math.hypot(x, z) < 51 ||
          result.some((r) => Math.hypot(r.x - x, r.z - z) < 54) ||
          excluded(x, z)
        )
          continue;
        const y = floor(x, z);
        if (
          shore
            ? y < 0.03 || y > 0.54 || water(x, z) > 0
            : y < water(x, z) + 1 || y > (kind === "quern" ? 16 : 32)
        )
          continue;
        const gx = (floor(x + 2, z) - floor(x - 2, z)) * 0.25,
          gz = (floor(x, z + 2) - floor(x, z - 2)) * 0.25;
        const slope = Math.hypot(gx, gz);
        if (kind === "steps" ? slope < 0.21 || slope > 0.43 : slope > 0.29)
          continue;
        if (kind === "quern" && slope > 0.205) continue;
        if (kind === "channel" && slope < 0.095) continue;
        const yaw =
          Math.atan2(-gx, -gz) +
          (kind === "steps" ? 0 : (roll(3 * k + 2) - 0.5) * 0.8);
        const site: Trace = {
          id: key + "/" + kind,
          kind,
          x,
          z,
          y,
          yaw,
          cos: Math.cos(yaw),
          sin: Math.sin(yaw),
          wear: roll(739),
          treads: [],
          levels: [],
        };
        const at = (u: number, v: number) => {
          const a = place(site, u, v);
          return floor(a.x, a.z);
        };
        if (shore) {
          if (at(0, 3.8) > -0.13 || at(0, -2) < 0.36) continue;
          result.push(site);
          return;
        }
        const base = place(site, 0, 4.6);
        if (
          at(0, 4.6) < water(base.x, base.z) + 0.18 ||
          Math.abs(at(0, 4.6) - y) > 2.6
        )
          continue;
        if (kind === "quern") {
          // A field boundary follows the contour behind the grinding stone.
          for (let m = -3; m <= 3; m++)
            site.levels.push(at(m * 0.78, -0.91) - y);
          if (site.levels.some((d) => Math.abs(d) > 0.56)) continue;
        }
        if (kind === "channel") {
          // The bed of a broken gravity channel falls toward the last stone.
          for (let m = 0; m < 6; m++)
            site.levels.push(at(0, (m - 2.5) * 0.8) - y + 0.25);
          if (
            site.levels.some(
              (d, m) =>
                m &&
                (d >= site.levels[m - 1] - 0.01 ||
                  site.levels[m - 1] - d > 0.27),
            )
          )
            continue;
        }
        if (kind === "steps") {
          // End the stair where the slope breaks. No tall exposed foundations.
          for (let m = 0; m < 10; m++) {
            const v = (4.5 - m) * stride;
            const h = at(0, v),
              a = at(-0.86, v),
              b = at(0.86, v);
            const height = Math.max(h + 0.15, a + 0.055, b + 0.055);
            const rise = height - (site.treads.at(-1)?.height ?? height - 0.15);
            if (
              rise < 0.066 ||
              rise > 0.295 ||
              height - Math.min(a, b, h) > 0.43
            )
              break;
            site.treads.push({
              height,
              left: -0.81 - 0.22 * roll(740 + m),
              right: 0.79 + 0.21 * roll(760 + m),
            });
          }
          if (site.treads.length < 8) continue;
          // These chipped ends affect both the silhouette and footing.
          site.treads[3].left += 0.36;
          site.treads[site.treads.length - 2].right -= 0.33;
        }
        result.push(site);
        return;
      }
    }
    if (!i && !j) {
      find("steps", 1, -68, 12);
      find("statue", 2, -40, -74);
      find("carving", 3, 74, 22);
      find("gauge", 4, 52, -104);
      find("quern", 5, -42, 116);
      find("channel", 6, 46, -32);
    } else if (hash(i + 11843, j) < 0.57) {
      const kind = (["steps", "carving", "statue"] as const)[
        Math.floor(hash(i, j + 545) * 3)
      ];
      find(kind, 0, 0, 0);
    } else if (hash(i + 11843, j) < 0.83) {
      // Keep all older traces in place. Only search previously empty basins.
      const k = hash(i + 844, j);
      find(k < 0.35 ? "channel" : k < 0.7 ? "quern" : "gauge", 0, 0, 0);
    }
    drownedSites(i, j, hash, floor, excluded, result);
    const first = result.length;
    sacredSites(i, j, hash, floor, water, excluded, result, node);
    discoveries(i, j, hash, floor, water, zone, excluded, node, result);
    // Filter after both passes so packing a legacy camp never rerolls neighbours.
    for (let n = result.length - 1; n >= first; n--)
      if (
        camp.some(
          (p) => Math.hypot(p.x - result[n].x, p.z - result[n].z) < 2.65,
        )
      ) {
        if (!reserved.has(result)) reserved.set(result, result.slice());
        result.splice(n, 1);
      }
    if (cache.size >= 24) cache.delete(cache.keys().next().value!);
    cache.set(key, result);
    return result;
  }
  const cell = (x: number) => Math.floor(x / 320 + 0.5);
  let lastX = Infinity,
    lastZ = Infinity,
    local: Trace[] = [];
  function at(x: number, z: number) {
    const a = cell(x),
      b = cell(z);
    if (lastX !== a || lastZ !== b) {
      lastX = a;
      lastZ = b;
      local = sites(a, b);
    }
    return local;
  }
  function nearby(x: number, z: number, d: number, includeReserved = false) {
    const result: Trace[] = [];
    for (let i = cell(x - d); i <= cell(x + d); i++)
      for (let j = cell(z - d); j <= cell(z + d); j++) {
        const list = sites(i, j);
        for (const s of includeReserved ? (reserved.get(list) ?? list) : list)
          if (Math.hypot(s.x - x, s.z - z) < d) result.push(s);
      }
    return result;
  }
  function clear(x: number, z: number, grass = false) {
    for (const s of at(x, z)) {
      const a = x - s.x,
        b = z - s.z;
      if (Math.abs(a) > 6 || Math.abs(b) > 6) continue;
      const u = Math.abs(a * s.cos - b * s.sin),
        v = a * s.sin + b * s.cos;
      if (devotional(s.kind) || isWonder(s.kind)) {
        if (
          grass
            ? u < (s.kind === "bell" ? 1.19 : 0.86) && Math.abs(v) < 0.67
            : a * a + b * b < 2.65 ** 2
        )
          return true;
        continue;
      }
      if (s.piers) {
        if (u < 1.38 && v > -3.4 && v < 4.25) return true;
        if (s.kind === "court" && u < 2.8 && Math.abs(v + 1.62) < 1.17)
          return true;
        if (
          s.piers.some(
            (p) => Math.hypot(u - Math.abs(p.x), v - p.z) < p.r + 0.35,
          )
        )
          return true;
      } else if (s.kind === "channel") {
        if (u < (grass ? 0.52 : 1.55) && Math.abs(v) < (grass ? 2.36 : 3.64))
          return true;
      } else if (s.kind === "quern") {
        if (
          (u < (grass ? 2.7 : 3.55) &&
            Math.abs(v + 0.91) < (grass ? 0.27 : 1.02)) ||
          (u < (grass ? 0.61 : 1.8) && Math.abs(v) < (grass ? 0.61 : 3.12))
        )
          return true;
      } else if (s.kind === "steps") {
        if (
          u < (grass ? 0.71 : 1.75) &&
          v > (5 - s.treads.length) * stride - (grass ? 0 : 0.8) &&
          v < (grass ? 2.9 : 4.25)
        )
          return true;
      } else if (
        u < (grass ? 0.5 : 1.85) &&
        v > (grass ? -0.38 : -1.6) &&
        v < (grass ? 0.39 : 3.3)
      )
        return true;
    }
    return false;
  }
  function ground(x: number, z: number, h: number) {
    for (const s of at(x, z)) {
      if (
        (s.kind !== "steps" && s.kind !== "channel") ||
        Math.abs(x - s.x) > 4 ||
        Math.abs(z - s.z) > 4
      )
        continue;
      const u = (x - s.x) * s.cos - (z - s.z) * s.sin;
      const v = (x - s.x) * s.sin + (z - s.z) * s.cos;
      if (s.kind === "channel") {
        // Blend both sloping blocks at a joint without dipping toward the soil.
        let rise = 0,
          weight = 0;
        for (let i = 0; i < s.levels.length; i++) {
          const offset = v - (i - 2.5) * 0.8;
          const leftEdge = i === 4 ? -0.24 : -0.52;
          const margin = Math.min(
            u - leftEdge,
            0.52 - u,
            0.4 - Math.abs(offset),
          );
          if (margin < -0.09) continue;
          const rim = Math.max(0, Math.min(1, (Math.abs(u) - 0.16) / 0.14));
          const top = s.y + s.levels[i] + rim * 0.15 - offset * (0.035 / 0.395);
          const f = Math.min(1, 0.5 + margin / 0.18);
          rise += f * (top - h);
          weight += f;
        }
        h += Math.max(0, rise / Math.max(1, weight));
        continue;
      }
      // Blend over the bevel at each riser to prevent sudden camera steps.
      const t = 5 - v / stride;
      const base = h;
      let top = base,
        weight = 0;
      for (let i = Math.floor(t) - 1; i <= Math.floor(t) + 1; i++) {
        const slab = s.treads[i];
        if (!slab) continue;
        const margin = Math.min(
          u - slab.left,
          slab.right - u,
          (t - i) * stride,
          (i + 1 - t) * stride,
        );
        const f = Math.max(0, Math.min(1, 0.5 + margin / 0.22));
        top += f * (slab.height - base);
        weight += f;
      }
      h = Math.max(base, base + (top - base) / Math.max(1, weight));
    }
    return h;
  }
  // The courtyard tablet and jar ledges form a continuous barrier.
  function nearestU(p: Pier, u: number, site: Trace) {
    return site.kind !== "crown" && p.x === 0
      ? Math.max(-1.72, Math.min(1.72, u))
      : p.x;
  }
  // Only the central dive probe uses pier tops. Ignore them for the long
  // head and boot probes so turning beside a pier cannot lift the swimmer.
  function diveBed(x: number, z: number, bed: number) {
    for (const s of at(x, z)) {
      if (!s.piers || Math.abs(x - s.x) > 6 || Math.abs(z - s.z) > 6) continue;
      const u = (x - s.x) * s.cos - (z - s.z) * s.sin,
        v = (x - s.x) * s.sin + (z - s.z) * s.cos;
      for (const pier of s.piers) {
        if (
          Math.hypot(u - nearestU(pier, u, s), v - pier.z) <
          pier.r + 0.76 - 1e-6
        )
          bed = Math.max(bed, s.y + pier.top);
      }
    }
    return bed;
  }
  function avoid(p: Vector3, depth = 0) {
    for (const s of at(p.x, p.z)) {
      if (s.piers) {
        if (!depth || Math.abs(p.x - s.x) > 6 || Math.abs(p.z - s.z) > 6)
          continue;
        for (const pier of s.piers) {
          if (depth <= -s.y - pier.top - 0.76 + 1e-5) continue;
          const q = place(
              s,
              nearestU(pier, (p.x - s.x) * s.cos - (p.z - s.z) * s.sin, s),
              pier.z,
            ),
            dx = p.x - q.x,
            dz = p.z - q.z,
            d = Math.hypot(dx, dz),
            r = pier.r + 0.76;
          if (d < r) {
            p.x = q.x + r * (d ? dx / d : s.sin);
            p.z = q.z + r * (d ? dz / d : s.cos);
          }
        }
        continue;
      }
      if (Math.abs(p.x - s.x) > 4 || Math.abs(p.z - s.z) > 4) continue;
      if (s.kind === "steps") {
        const post = place(s, -1.13, 3.5 * stride);
        const dx = p.x - post.x,
          dz = p.z - post.z,
          d = Math.hypot(dx, dz);
        if (d < 0.47) {
          p.x = post.x + (d ? dx / d : s.cos) * 0.47;
          p.z = post.z + (d ? dz / d : -s.sin) * 0.47;
        }
        continue;
      }
      if (s.kind === "channel") {
        const x = (p.x - s.x) * s.cos - (p.z - s.z) * s.sin,
          z = (p.x - s.x) * s.sin + (p.z - s.z) * s.cos;
        const a = Math.max(-0.51, Math.min(0.51, x)),
          d = Math.hypot(x - a, z + 2.61);
        if (d < 0.58) {
          const q = place(
            s,
            d ? a + (0.58 * (x - a)) / d : a,
            -2.61 + (d ? (0.58 * (z + 2.61)) / d : 0.58),
          );
          p.x = q.x;
          p.z = q.z;
        }
        continue;
      }
      if (s.kind === "quern") {
        const x = (p.x - s.x) * s.cos - (p.z - s.z) * s.sin,
          z = (p.x - s.x) * s.sin + (p.z - s.z) * s.cos;
        const a = Math.max(-2.51, Math.min(2.51, x));
        const d = Math.hypot(x - a, z + 0.91);
        if (d < 0.58) {
          const q = place(
            s,
            d ? a + (0.58 * (x - a)) / d : a,
            -0.91 + (d ? (0.58 * (z + 0.91)) / d : 0.58),
          );
          p.x = q.x;
          p.z = q.z;
        }
      }
      const [a, b] = bases[s.kind] ?? upright;
      const u = ((p.x - s.x) * s.cos - (p.z - s.z) * s.sin) / a;
      const v = ((p.x - s.x) * s.sin + (p.z - s.z) * s.cos) / b;
      const d = Math.hypot(u, v);
      if (d < 1) {
        // At the mill's back corners, slide sideways along the field wall.
        // Radial separation alone could push the player back into the wall.
        const q =
          s.kind === "quern" && v < 0
            ? place(s, (u < 0 ? -a : a) * Math.sqrt(1 - v * v), v * b)
            : place(s, d ? (u * a) / d : 0, d ? (v * b) / d : b);
        p.x = q.x;
        p.z = q.z;
      }
    }
  }
  return { nearby, clear, ground, avoid, diveBed };
}
