import type { Vector3 } from "three";

type Field = (x: number, z: number) => number;
type Kind = "steps" | "carving" | "statue";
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
  treads: { height: number; left: number; right: number }[];
};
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
) {
  const cache = new Map<string, Trace[]>();
  function sites(i: number, j: number) {
    const key = i + "," + j,
      old = cache.get(key);
    if (old) return old;
    const result: Trace[] = [];
    function find(kind: Kind, index: number, cx: number, cz: number) {
      const roll = (n: number) =>
        hash(3571 * i + 711 * index + n, 6191 * j + 1739);
      for (let k = 0; k < (index ? 160 : 38); k++) {
        const reach = index && k < 32 ? 32 : 116;
        const x =
          2 * Math.round((k < 32 ? cx : 0) / 2 + reach * (roll(3 * k) - 0.5)) +
          320 * i;
        const z =
          2 *
            Math.round(
              (k < 32 ? cz : 0) / 2 + reach * (roll(3 * k + 1) - 0.5),
            ) +
          320 * j;
        if (
          Math.hypot(x, z) < 51 ||
          result.some((r) => Math.hypot(r.x - x, r.z - z) < 54) ||
          excluded(x, z)
        )
          continue;
        const y = floor(x, z);
        if (y < water(x, z) + 1 || y > 32) continue;
        const gx = (floor(x + 2, z) - floor(x - 2, z)) * 0.25,
          gz = (floor(x, z + 2) - floor(x, z - 2)) * 0.25;
        const slope = Math.hypot(gx, gz);
        if (kind === "steps" ? slope < 0.21 || slope > 0.43 : slope > 0.29)
          continue;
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
        };
        const at = (u: number, v: number) => {
          const a = place(site, u, v);
          return floor(a.x, a.z);
        };
        const base = place(site, 0, 4.6);
        if (
          at(0, 4.6) < water(base.x, base.z) + 0.18 ||
          Math.abs(at(0, 4.6) - y) > 2.6
        )
          continue;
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
    } else if (hash(i + 11843, j) < 0.57) {
      const kind = (["steps", "carving", "statue"] as const)[
        Math.floor(hash(i, j + 545) * 3)
      ];
      find(kind, 0, 0, 0);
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
  function nearby(x: number, z: number, d: number) {
    const result: Trace[] = [];
    for (let i = cell(x - d); i <= cell(x + d); i++)
      for (let j = cell(z - d); j <= cell(z + d); j++)
        for (const s of sites(i, j))
          if (Math.hypot(s.x - x, s.z - z) < d) result.push(s);
    return result;
  }
  function clear(x: number, z: number, grass = false) {
    for (const s of at(x, z)) {
      const a = x - s.x,
        b = z - s.z;
      if (Math.abs(a) > 6 || Math.abs(b) > 6) continue;
      const u = Math.abs(a * s.cos - b * s.sin),
        v = a * s.sin + b * s.cos;
      if (s.kind === "steps") {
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
      if (s.kind !== "steps" || Math.abs(x - s.x) > 4 || Math.abs(z - s.z) > 4)
        continue;
      const u = (x - s.x) * s.cos - (z - s.z) * s.sin;
      const v = (x - s.x) * s.sin + (z - s.z) * s.cos;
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
  function avoid(p: Vector3) {
    for (const s of at(p.x, p.z)) {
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
      const a = s.kind === "statue" ? 0.91 : 1.48,
        b = s.kind === "statue" ? 0.84 : 0.99;
      const u = ((p.x - s.x) * s.cos - (p.z - s.z) * s.sin) / a;
      const v = ((p.x - s.x) * s.sin + (p.z - s.z) * s.cos) / b;
      const d = Math.hypot(u, v);
      if (d < 1) {
        const q = place(s, d ? (u * a) / d : 0, d ? (v * b) / d : b);
        p.x = q.x;
        p.z = q.z;
      }
    }
  }
  return { nearby, clear, ground, avoid };
}
