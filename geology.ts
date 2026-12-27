import type { watershed } from "./rivers.ts";

export type Formation =
  | "Mountain cave"
  | "Crystal cavern"
  | "Sea cave"
  | "Waterfall cave"
  | "Stone arch";
export type Site = {
  kind: Formation;
  x: number;
  z: number;
  dir: number;
  base: number;
  length: number;
  phase: number;
  id: string;
};
type Field = (x: number, z: number) => number;
// Distance reserved for the stone tablet at the end of a carved gallery.
export const muralInset = 1.72;
export const along = (s: Site, z: number) => (z - s.z) * s.dir;
const smooth = (t: number) => {
  t = Math.min(1, Math.max(0, t));
  return t * t * (3 - 2 * t);
};
export function span(s: Site, t: number) {
  const room = smooth((t - 2) / (s.length * 0.43));
  return (
    4 +
    room *
      ((s.kind === "Crystal cavern"
        ? 5.6
        : s.kind === "Waterfall cave"
          ? 1.2
          : 3.2) +
        0.55 * Math.sin(t * 0.57 + s.phase)) -
    smooth((t - s.length + 5) / 5) * 1.8
  );
}
export function bend(s: Site, t: number) {
  return (
    (s.kind === "Waterfall cave" ? 0.7 : 2.5) *
    Math.sin(t * 0.21 + s.phase) *
    smooth((t - 2) / 8)
  );
}
export function vault(s: Site, t: number) {
  return (
    5.9 +
    smooth(t / 12) *
      ((s.kind === "Crystal cavern" ? 5 : 2) +
        0.8 * Math.sin(0.63 * t + s.phase))
  );
}
// At the lip use the exact streamed vertices. The inner floor follows the
// same one-metre rows as the render mesh, without changing the roof above it.
export function caveBed(s: Site, t: number, x: number, land: Field) {
  const at = (d: number) => {
    const base = s.base,
      fade = smooth(d / 4);
    const target =
      s.kind === "Sea cave"
        ? -4.4 + 1.3 * Math.cos(d * 0.31)
        : s.kind === "Waterfall cave"
          ? base + 0.95
          : base - 2.8 * smooth(d / 13) + 0.36 * Math.sin(d * 0.67 + s.phase);
    return fade === 1 ? target : land(x, s.z) * (1 - fade) + fade * target;
  };
  const i = Math.floor(t);
  return at(i) + (at(i + 1) - at(i)) * (t - i);
}
export function geology(rivers: ReturnType<typeof watershed>, hash: Field) {
  const cache = new Map<string, Site[]>();
  function sites(i: number, j: number) {
    const key = i + "," + j;
    const old = cache.get(key);
    if (old) return old;
    const list: Site[] = [];
    const add = (
      kind: Formation,
      x: number,
      z: number,
      dir: number,
      base: number,
    ) => {
      const length =
        kind === "Stone arch"
          ? 0
          : kind === "Waterfall cave"
            ? 14
            : kind === "Crystal cavern"
              ? 30
              : 24;
      list.push({
        kind,
        x,
        z,
        dir,
        base,
        length,
        phase: hash(x, z) * 6.28,
        id: key + "/" + list.length,
      });
    };
    if (i === 0 && j === 0) {
      const shift = (k: number) => 2 * Math.round(hash(k, 512) * 4 - 2);
      add("Mountain cave", -100 + shift(71), -32, 1, 21);
      add("Crystal cavern", 98 + shift(72), -34, 1, 19);
      add("Sea cave", 104 + shift(73), -100, 1, -3.3);
      const p = rivers.greatFalls.pool;
      add("Waterfall cave", Math.round(p.x / 2) * 2, p.z, 1, p.level);
      add("Stone arch", -108 + shift(74), 70, -1, 1);
      add("Stone arch", -66, -112 + shift(75), -1, 18);
    } else {
      // One possible outcrop per remote basin. Leave the edges and all
      // watercourse footprints undisturbed. Prefer a naturally rising slope.
      const river = rivers.nearby(320 * i, 320 * j, 120)[0];
      for (let k = 0; k < 8; k++) {
        const x = i * 320 + 2 * Math.round(hash(i * 17 + k, j) * 112 - 56);
        const z = j * 320 + 2 * Math.round(hash(i, j * 11 + k) * 98 - 49);
        if (
          river?.rows.some(
            (r) => Math.abs(x - r.x) < 44 && Math.abs(z - r.z) < 62,
          )
        )
          continue;
        const h = rivers.height(x, z);
        const dir =
          rivers.height(x, z + 18) > rivers.height(x, z - 18) ? 1 : -1;
        const rise = rivers.height(x, z + dir * 18) - h;
        if (h > 15 && rise > 4)
          add(
            hash(x - 1, z) < 0.23 ? "Crystal cavern" : "Mountain cave",
            x,
            z,
            dir,
            h,
          );
        else if (
          h < -0.5 &&
          h > -5 &&
          rise > 4 &&
          rivers.height(x, z - dir * 12) < -1
        )
          add("Sea cave", x, z, dir, -3.3);
        else if ((h > 14 || Math.abs(h) < 1.5) && hash(x + 7, z) < 0.28)
          add("Stone arch", x, z, dir, h);
        if (list.length) break;
      }
    }
    if (cache.size >= 36) cache.delete(cache.keys().next().value!);
    cache.set(key, list);
    return list;
  }
  const cell = (x: number) => Math.floor(x / 320 + 0.5);
  let lastX = Infinity,
    lastZ = Infinity,
    local: Site[] = [];
  function at(x: number, z: number) {
    const i = cell(x),
      j = cell(z);
    if (lastX !== i || lastZ !== j) {
      lastX = i;
      lastZ = j;
      local = sites(i, j);
    }
    return local;
  }
  function nearby(x: number, z: number, radius: number) {
    const result: Site[] = [];
    for (let i = cell(x - radius); i <= cell(x + radius); i++)
      for (let j = cell(z - radius); j <= cell(z + radius); j++)
        for (const site of sites(i, j))
          if (Math.hypot(x - site.x, z - site.z) <= radius) result.push(site);
    return result;
  }
  function sculpt(x: number, z: number, h: number) {
    for (const s of at(x, z)) {
      const u = Math.abs(x - s.x);
      if (u > 24) continue;
      const t = along(s, z);
      if (t < -26 || t > s.length + 12) continue;
      if (s.kind === "Stone arch") {
        const weight =
          (1 - smooth((u - 10) / 10)) * (1 - smooth((Math.abs(t) - 3) / 10));
        h += weight * (s.base + 0.36 * Math.cos(u * 0.68) - h);
        continue;
      }
      if (s.kind === "Waterfall cave") {
        if (t >= 2 && t <= s.length + 8 && u < 13) {
          const slab = 1 - smooth((u - 8) / 5);
          h +=
            Math.max(0, s.base + 10.8 - h) *
            slab *
            (1 - smooth((t - s.length - 2) / 6));
        }
        continue;
      }
      const sea = s.kind === "Sea cave",
        rim = sea ? 10 : 14;
      const front = smooth((t + (sea ? 26 : 23)) / (sea ? 16 : 15));
      const width = t > 0 ? rim : 6 + smooth(-t / 8) * 4;
      const weight =
        front *
        (1 - smooth((u - width) / 10)) *
        (1 - smooth((t - s.length - 2) / 10));
      if (!weight) continue;
      const y =
        t > 0
          ? Math.max(
              h,
              s.base +
                (sea ? 16 : 13) +
                3.6 * Math.cos(u * 0.1) +
                1.4 * Math.sin(t * 0.23 + s.phase) +
                hash(x, z) * 1.4,
            )
          : s.base +
            (sea ? 0 : t * 0.1) +
            0.58 * hash(x, z) +
            smooth((u - 4) / 8) * smooth((t + 8) / 8) * 10;
      h += (y - h) * weight;
    }
    return h;
  }
  function opening(x: number, z: number) {
    return at(x, z).some(
      (s) =>
        s.length > 0 &&
        Math.abs(x - s.x) < 12 &&
        along(s, z) >= 0 &&
        along(s, z) <= 2,
    );
  }
  function clear(x: number, z: number) {
    return at(x, z).some(
      (s) =>
        Math.abs(x - s.x) < 11 &&
        along(s, z) > -13 &&
        along(s, z) < (s.length ? 3 : 6),
    );
  }
  return { nearby, at, sculpt, clear, opening };
}
