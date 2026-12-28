import { wingOf } from "./wings.ts";
import type { Zone } from "./world.ts";
type Field = (x: number, z: number) => number;
export type Point = { x: number; z: number };
export const names = {
  Meadows: "Hearthfield",
  Woodland: "Yewfold",
  Mountains: "Cairnwatch",
  Coastlands: "Salt Ward",
  Marshlands: "Reed Court",
  Meridian: "The Meridian",
} as const;
export type Style = keyof typeof names;
export type Wall = {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  kind: "house" | "keep" | "post" | "apse" | "screen" | "rock";
};
export type District = Point & {
  id: string;
  y: number;
  zone: Zone;
  style: Style;
  turn: number;
  sn: number;
  cs: number;
  wear: number;
  walls: Wall[];
};
export type VaultSave = { id: string; u: number; v: number; wing?: boolean };
export const threshold = -5;
export function local(s: District, p: Point) {
  const dx = p.x - s.x,
    dz = p.z - s.z;
  return { x: dx * s.cs - dz * s.sn, z: dx * s.sn + dz * s.cs };
}
export function absolute(s: District, u: number, v: number) {
  return { x: s.x + u * s.cs + v * s.sn, z: s.z - u * s.sn + v * s.cs };
}
export function wall(
  x: number,
  z: number,
  w: number,
  d: number,
  h: number,
  kind: Wall["kind"],
): Wall {
  return { x, z, w, d, h, kind };
}
export function fort(s: District) {
  return s.style === "Mountains" || s.style === "Coastlands";
}
function plan(s: District) {
  const out = s.walls,
    strong = fort(s),
    rare = s.style === "Meridian";
  // The same masonry footprints drive art, camera and the walking capsule.
  for (const side of [-1, 1]) {
    const x = side * 7.9;
    for (const z of [-5.5, 4.7]) {
      const height = strong
        ? (z > 0 ? 6.6 : 8.9) + (s.wear - 0.5) * side * 2
        : 3.35;
      const kind = strong ? "keep" : "house";
      if (rare) {
        for (const i of [-1, 1])
          for (const j of [-1, 1])
            out.push(
              wall(
                x + 2 * i,
                z + 2 * j,
                1.28,
                1.28,
                5.5 + side * i + 1.5 * j,
                "post",
              ),
            );
        continue;
      }
      out.push(wall(x + side * 2.99, z, 0.52, 6.85, height, kind));
      for (const j of [-1, 1]) {
        out.push(
          wall(
            x,
            z + j * 3.23,
            5.64,
            0.52,
            height * (strong ? 1 : j === side ? 0.98 : 0.74),
            kind,
          ),
        );
        out.push(wall(x - side * 2.99, z + j * 2.4, 0.52, 2.1, height, kind));
      }
    }
    if (strong) {
      out.push(wall(side * 9.9, -0.4, 0.93, 3.8, 4, "keep"));
      out.push(wall(side * 3.73, 7.88, 2.45, 0.64, 4.6, "keep"));
    } else if (!rare) {
      out.push(wall(side * 8, -0.4, 2.3, 0.75, 1.17, "rock"));
    }
    out.push(wall(side * 2.65, -6, 1.83, 3.3, 4.7, "apse"));
    out.push(wall(side * 3.6, 1.1, 0.85, 0.85, 2.7, "post"));
  }
  out.push(wall(0, -6.55, 4, 1.9, 4.52, "apse"));
}
export function districts(
  hash: Field,
  height: Field,
  water: Field,
  zone: (x: number, z: number, y: number) => Zone,
  avoid: (x: number, z: number) => boolean,
  camp: readonly Point[],
) {
  const cache = new Map<string, District | null>();
  const stride = 160;
  function rollCell(i: number, j: number): District | null {
    const rand = (k: number) => hash(i * 1951 + k - 38312, j * 4111 + 6615);
    const inner = Math.max(Math.abs(i + 0.5), Math.abs(j + 0.5)) <= 1.5;
    if (!inner && rand(-1) > 0.46) return null;
    for (let k = 0; k < (inner ? 52 : 12); k++) {
      const x = stride * i + 26 + 2 * Math.floor(rand(k * 2) * 55),
        z = stride * j + 26 + 2 * Math.floor(rand(k * 2 + 1) * 55);
      if (Math.hypot(x, z) < 148) continue;
      const y = height(x, z);
      if (y < 0.71 || y > 48 || water(x, z) > 0) continue;
      let fits = true;
      // Keep the new building terrace off rivers, ridges and cliffs.
      for (const [a, b] of probes) {
        const h = height(x + a, z + b);
        if (Math.abs(h - y) > 4.8 || water(x + a, z + b) > 0 || h < -0.8) {
          fits = false;
          break;
        }
      }
      if (!fits || avoid(x, z)) continue;
      // Never move a district around a legacy camp. Leave the site empty.
      if (camp.some((p) => Math.max(Math.abs(p.x - x), Math.abs(p.z - z)) < 24))
        return null;
      const biome = zone(x, z, y);
      const turn = Math.round(
        Math.atan2(
          height(x - 8, z) - height(x + 8, z),
          height(x, z - 8) - height(x, z + 8),
        ) /
          (Math.PI / 2),
      );
      const s: District = {
        id: i + "," + j,
        x,
        z,
        y,
        zone: biome,
        style: rand(-2) < 0.095 ? "Meridian" : biome,
        turn,
        sn: Math.round(Math.sin((turn * Math.PI) / 2)),
        cs: Math.round(Math.cos((turn * Math.PI) / 2)),
        wear: rand(-3),
        walls: [],
      };
      plan(s);
      return s;
    }
    return null;
  }
  function cell(i: number, j: number) {
    const key = i + "," + j;
    if (!cache.has(key)) {
      if (cache.size >= 80) cache.delete(cache.keys().next().value!);
      cache.set(key, rollCell(i, j));
    }
    return cache.get(key);
  }
  let a = Infinity,
    b = Infinity,
    last: District | null | undefined;
  function at(x: number, z: number) {
    const i = Math.floor(x / stride),
      j = Math.floor(z / stride);
    if (a !== i || b !== j) {
      last = cell(i, j);
      a = i;
      b = j;
    }
    return last;
  }
  function nearby(x: number, z: number, d: number) {
    const out: District[] = [];
    for (
      let i = Math.floor((x - d) / stride);
      i <= Math.floor((x + d) / stride);
      i++
    )
      for (
        let j = Math.floor((z - d) / stride);
        j <= Math.floor((z + d) / stride);
        j++
      ) {
        const s = cell(i, j);
        if (s && Math.hypot(s.x - x, s.z - z) < d) out.push(s);
      }
    return out;
  }
  function clear(x: number, z: number, grass = false, margin = 15.5) {
    const s = at(x, z);
    return (
      !!s &&
      Math.max(Math.abs(s.x - x), Math.abs(s.z - z)) < (grass ? 11.8 : margin)
    );
  }
  function grade(x: number, z: number, h: number) {
    const s = at(x, z);
    if (!s) return h;
    const d = Math.max(Math.abs(s.x - x), Math.abs(s.z - z));
    if (d >= 21) return h;
    const t = Math.max(0, (d - 12) / 9);
    return s.y + (h - s.y) * t * t * (3 - 2 * t);
  }
  function collide(p: Point) {
    const s = at(p.x, p.z);
    if (!s || Math.max(Math.abs(s.x - p.x), Math.abs(s.z - p.z)) > 13) return;
    const q = local(s, p);
    if (separate(q, s.walls)) Object.assign(p, absolute(s, q.x, q.z));
  }
  return { cell, nearby, at, clear, grade, collide };
}
const probes = [
  [12, 0],
  [-12, 0],
  [0, 12],
  [0, -12],
  [12, 12],
  [-12, 12],
  [12, -12],
  [-12, -12],
  [6, 6],
  [6, -6],
  [-6, 6],
  [-6, -6],
];
export function separate(q: Point, walls: Wall[]) {
  const startX = q.x,
    startZ = q.z;
  let moved = false;
  for (let pass = 0; pass < 2; pass++) {
    let blocked = false;
    for (const w of walls) {
      const dx = q.x - w.x,
        dz = q.z - w.z;
      const a = w.w * 0.5 + 0.34 - Math.abs(dx),
        b = w.d * 0.5 + 0.34 - Math.abs(dz);
      if (a <= 1e-7 || b <= 1e-7) continue;
      if (a < b) q.x += dx < 0 ? -a : a;
      else q.z += dz < 0 ? -b : b;
      moved = blocked = true;
    }
    if (!blocked) return moved;
  }
  // Old saves can start in the overlap of two expanded footprints. Iterating
  // face projections can oscillate there. The closest point outside the union
  // must project onto a face or the intersection of two face boundaries.
  const xs = [startX],
    zs = [startZ];
  for (const w of walls) {
    const hw = w.w * 0.5 + 0.34,
      hd = w.d * 0.5 + 0.34;
    xs.push(w.x - hw, w.x + hw);
    zs.push(w.z - hd, w.z + hd);
  }
  xs.sort((a, b) => Math.abs(a - startX) - Math.abs(b - startX));
  zs.sort((a, b) => Math.abs(a - startZ) - Math.abs(b - startZ));
  let best = Infinity;
  for (const x of xs) {
    const dx2 = (x - startX) ** 2;
    if (dx2 >= best) break;
    for (const z of zs) {
      const distance = dx2 + (z - startZ) ** 2;
      if (distance >= best) break;
      if (
        walls.some(
          (w) =>
            Math.abs(x - w.x) < w.w * 0.5 + 0.34 - 1e-7 &&
            Math.abs(z - w.z) < w.d * 0.5 + 0.34 - 1e-7,
        )
      )
        continue;
      q.x = x;
      q.z = z;
      best = distance;
      break;
    }
  }
  return true;
}

export type Cell = {
  i: number;
  j: number;
  room:
    "entry" | "nave" | "passage" | "annex" | "sanctum" | "secret" | "gallery";
};
export const vaultName = (s: District) =>
  s.style === "Meridian"
    ? "The Night Orrery"
    : fort(s)
      ? "The Watchers’ Crypt"
      : s.style === "Marshlands"
        ? "The Silt Archive"
        : "The Root Halls";
export const stepY = (z: number) =>
  -Math.max(0, Math.min(8, -z)) * 0.25 -
  Math.max(0, Math.min(8, -z - 20)) * 0.22;
const tile = (i: number, j: number) => i * 100 + j;
export function layout(site: District, wing = false) {
  const theme = wing ? wingOf(site) : undefined;
  const key = wing ? "wing:" + site.id : site.id;
  const cells = new Map<number, Cell>(),
    walls: Wall[] = [];
  const hand = site.wear < 0.5 ? -1 : 1;
  function room(
    name: Cell["room"],
    x: number,
    z: number,
    w: number,
    d: number,
  ) {
    for (let i = x; i < x + w; i++)
      for (let j = z; j < z + d; j++)
        cells.set(tile(i * hand, j), { i: i * hand, j, room: name });
  }
  const hall = theme ? 1 : fort(site) || site.style === "Meridian" ? 2 : 1;
  const far = (site.wear * 13) % 1 < 0.5 ? 4 : 5;
  const cross = (site.wear * 19) % 1 < 0.5 ? 2 : 4;
  const niche = (site.wear * 37) % 1 < 0.5 ? 1 : 2;
  const offset = theme ? [2, -3, 5][theme.route] : 0;
  const bx = offset * 4 * hand;
  const branch = theme && theme.route !== 0 ? 5 : 1;
  if (theme) {
    room("entry", 0, 0, 1, 2);
    room("nave", -1, 2, 3, 3);
    room("gallery", -far, cross, far - 1, 1);
    room("annex", -far - 1, 2, 3, 3);
    room("gallery", 2, 3, 2, 1);
    room("annex", 3, 2, 3, 3);
    room("passage", 5, branch, 2, 1);
    room("secret", 7, branch, 2, 1);
    room("secret", 8, branch === 1 ? 2 : 4, 1, 1);
    // South loop, western switchback, or two unequal galleries around an abyss.
    if (theme.route === 0) {
      room("passage", -1, 5, 1, 3);
      room("gallery", 0, 7, 2, 1);
      room("gallery", 4, 5, 1, 4);
    } else if (theme.route === 1) {
      room("passage", -3, 4, 1, 3);
      room("gallery", 3, 5, 1, 5);
      room("gallery", -1, 9, 4, 1);
      room("annex", 0, 7, 2, 1);
      room("gallery", 1, 8, 1, 1);
    } else {
      room("passage", 3, 5, 1, 3);
      room("gallery", -far, 5, 1, 4);
      room("gallery", 1 - far, 8, far + 3, 1);
      room("annex", -2, 7, 2, 1);
    }
    room("sanctum", offset - 1, 7, 3, 3);
  } else {
    room("entry", 0, 0, 1, 2);
    room("nave", -1, 2, 3, 3);
    room("passage", 0, 5, 1, 2);
    room("sanctum", -hall, 7, 2 * hall + 1, 3);
    // One wing returns to the lowest hall. Its far door is invisible from
    // the stairs. The opposite wing hides a second turn behind a screen.
    room("gallery", -far, cross, far - 1, 1);
    room("annex", -far - 1, 2, 3, 3);
    room("gallery", -far, 5, 1, 3);
    room("gallery", -far, 8, far - hall, 1);
    room("gallery", 2, 3, 2, 1);
    room("annex", 3, 2, 2, 3);
    room("passage", 4, 1, 1, 1);
    room("passage", 5, 1, 1, 1);
    room("secret", 6, 1, 2, 2);
    // A dogleg behind the tide chest leads to a votive niche.
    // Its dead end faces the stairs on one floor and the apse on another.
    room("secret", 8, niche, 1, 1);
    room("secret", 8, niche === 1 ? 0 : 3, 1, 1);
    // Extend old floors only. A character saved on any legacy tile still has a floor.
    switch (site.style) {
      case "Coastlands":
      case "Marshlands":
        room("gallery", 4, 5, 1, 4);
        room("gallery", hall + 1, 8, 3 - hall, 1);
        if (site.style === "Marshlands") room("annex", 5, 7, 2, 2);
        break;
      case "Mountains":
        room("gallery", -far - 2, 3, 1, 4);
        room("annex", -far - 1, 6, 1, 1);
        break;
      case "Woodland":
        room("gallery", 6, 3, 1, 3);
        room("gallery", 4, 5, 2, 1);
        break;
      case "Meridian":
        room("gallery", 6, 3, 1, 6);
        room("gallery", 3, 8, 3, 1);
        break;
      case "Meadows":
        room("annex", -far - 2, 1, 3, 1);
        break;
    }
    // Extra walkable tiles only. A broken choir aisle or a longer drain
    // links the side chambers without changing older floors or the secret.
    const variant = Math.floor(site.wear * 137) % 4;
    if (variant === 1 || variant === 3) room("gallery", 2, 4, 1, 1);
    if (variant === 2 || variant === 3) {
      room("gallery", -far + 2, 3, far - 3, 1);
      room("gallery", -far + 1, 5, 1, 1);
    }
    if (
      (site.style === "Coastlands" || site.style === "Marshlands") &&
      variant === 3
    )
      room("gallery", 1, 6, 3, 1);
  }
  const cell = (x: number, z: number) =>
    Math.abs(x) > 40 || z > 0 || z < -40
      ? undefined
      : cells.get(tile(Math.round(x / 4), Math.floor(-z / 4)));
  for (const { i, j } of cells.values())
    for (const [a, b] of [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ]) {
      if (cells.has(tile(i + a, j + b)) || (!i && !j && b === -1)) continue;
      walls.push(
        wall(
          i * 4 + a * 2,
          -2 - j * 4 - b * 2,
          a ? 0.36 : 4.36,
          b ? 0.36 : 4.36,
          6.8,
          "keep",
        ),
      );
    }
  if (!theme) walls.push(wall(15 * hand, -9.6, 2.8, 0.54, 4.1, "screen"));
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      walls.push(wall(a * 3.86, -14 + b * 3.93, 1.08, 1.08, 6.54, "post"));
      walls.push(
        wall(
          bx + a * (hall * 4 - 0.48),
          -34 + b * 3.61,
          1.18,
          1.18,
          6.54,
          "post",
        ),
      );
    }
  walls.push(wall(bx, -37.4, 3.1, 1.68, 2.1, "apse"));
  // Keep encounter sockets in the same local coordinates as the collision plan.
  const anchors = {
    encounter: { x: 0, z: -14 },
    boss: { x: bx, z: -34 },
    treasure: theme
      ? { x: 28 * hand, z: -2 - branch * 4 }
      : { x: 26 * hand, z: -8 },
    gathering: { x: far * -4 * hand, z: -14 },
    crafting: { x: 16 * hand, z: -16 },
  };
  return {
    theme,
    key,
    branch,
    site,
    cells,
    cell,
    walls,
    hand,
    hall,
    far,
    niche,
    anchors,
  };
}
export type Layout = ReturnType<typeof layout>;
