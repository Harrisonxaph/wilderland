import {
  furnishings,
  heritage,
  fixture,
  fixtureCost,
  stores,
  farming,
  crossing,
  walkable,
  passive,
  watered,
} from "./homestead.ts";
import { fittings, type Improved } from "./equipment.ts";
import {
  give,
  info,
  items,
  near,
  recipes,
  type Item,
  type Position,
  type Stacks,
  type Station,
  type Survival,
} from "./provisions.ts";
import type { World, Changes, NodeData, Zone } from "./world.ts";

export const parts = {
  ...furnishings,
  foundation: "Foundation",
  floor: "Floor",
  wall: "Wall",
  window: "Window",
  door: "Door",
  roof: "Roof",
  stairs: "Stairs",
  fence: "Fence",
  chest: "Storage chest",
  bed: "Bed",
  plot: "Garden plot",
  fire: "Campfire",
  bench: "Workbench",
  forge: "Stone forge",
  still: "Herbal still",
};
export type Part = keyof typeof parts;
export type Material = "timber" | "stone";
export const crops = {
  moonleaf: { name: "Moon sorrel", minutes: 5, yield: 3 },
  apple: { name: "Orchard apple", minutes: 6, yield: 4 },
  root: { name: "Golden root", minutes: 4, yield: 4 },
  berry: { name: "Berries", minutes: 5, yield: 4 },
  leaf: { name: "Wild herbs", minutes: 4, yield: 3 },
  fiber: { name: "Fibre", minutes: 3, yield: 5 },
  poppy: { name: "Field poppy", minutes: 3, yield: 3 },
  frostleaf: { name: "Golden saxifrage", minutes: 5, yield: 2 },
  holly: { name: "Sea holly", minutes: 4, yield: 3 },
  iris: { name: "Water iris", minutes: 4, yield: 3 },
  cap: { name: "Copper cap", minutes: 4, yield: 3 },
  morel: { name: "Honey morel", minutes: 5, yield: 2 },
};
export type Crop = keyof typeof crops;
export const habitat: Partial<Record<Crop, Zone>> = {
  apple: "Woodland",
  root: "Meadows",
  poppy: "Meadows",
  frostleaf: "Mountains",
  iris: "Marshlands",
  cap: "Woodland",
  morel: "Woodland",
  holly: "Coastlands",
};
export const cropYield = (q: Piece) =>
  q.crop
    ? crops[q.crop].yield +
      (q.native ? 1 : 0) +
      (q.rich ? 2 : 0) +
      (q.watered ? 1 : 0)
    : 0;
export type Piece = Position & {
  id: number;
  kind: Part;
  mat: Material;
  dir: number;
  drop?: number;
  open?: boolean;
  animal?: "hare" | "hart";
  fed?: number;
  shown?: "scale" | "mail" | "coat";
  store?: Stacks;
  fitted?: true;
  label?: string;
  rich?: true;
  watered?: true;
  since?: number;
  native?: true;
  crop?: Crop;
  planted?: number;
  cleared?: string[];
};
export type Home = { pieces: Piece[]; serial: number; spawn?: number };
export type Point = { x: number; z: number };
export const station = (k: Part): k is Station =>
  k === "fire" || k === "bench" || k === "forge" || k === "still";
export const wall = (k: Part) => k === "wall" || k === "window" || k === "door";
export const attached = (k: Part) =>
  wall(k) || k === "roof" || k === "stairs" || k === "floor";
export const structural = (k: Part) =>
  attached(k) || k === "foundation" || k === "fence";
const dx = [0, 1, 0, -1],
  dz = [1, 0, -1, 0];
export const advance = (q: Point, dir: number, n: number) => ({
  x: q.x + n * dx[dir],
  z: q.z + n * dz[dir],
});
export const anchor = (q: Piece) =>
  wall(q.kind)
    ? advance(q, q.dir, 2)
    : q.kind === "stairs"
      ? advance(q, q.dir, 3)
      : q;
const same = (a: Point, b: Point) => a.x === b.x && a.z === b.z;
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
const inside = (q: Point, p: Point, r = 2) =>
  Math.abs(q.x - p.x) <= r && Math.abs(q.z - p.z) <= r;
const base = (list: Piece[], p: Point) =>
  list.find((q) => q.kind === "foundation" && same(q, p));
function edge(list: Piece[], p: Point, dir: number) {
  const a = advance(p, dir, 2);
  return list.find(
    (q) => wall(q.kind) && q.dir % 2 === dir % 2 && same(anchor(q), a),
  );
}
export const cropSeconds = (q: Piece) =>
  q.crop ? crops[q.crop].minutes * (q.kind === "glass" ? 36 : 60) : 0;
export function grow(q: Piece, now = Date.now()) {
  return !q.crop
    ? 0
    : Math.min(1, Math.max(0, (now - q.planted!) / (cropSeconds(q) * 1000)));
}
export function transferable(id: Item) {
  return !info(id).station && !info(id).slot;
}
function validStacks(v: Stacks) {
  return (
    !!v &&
    typeof v === "object" &&
    !Array.isArray(v) &&
    Object.entries(v).every(
      ([k, n]) =>
        Object.hasOwn(items, k) &&
        transferable(k as Item) &&
        Number.isSafeInteger(n) &&
        n > 0,
    )
  );
}
export function validHome(h: Home) {
  if (
    !h ||
    !Array.isArray(h.pieces) ||
    h.pieces.length > 4096 ||
    !Number.isSafeInteger(h.serial) ||
    h.serial < 0 ||
    h.serial >= Number.MAX_SAFE_INTEGER
  )
    return false;
  const ids = new Set<number>(),
    slots = new Set<string>();
  for (const q of h.pieces) {
    if (
      !q ||
      !Number.isSafeInteger(q.id) ||
      q.id <= 0 ||
      q.id > h.serial ||
      ids.has(q.id) ||
      typeof q.kind !== "string" ||
      !Object.hasOwn(parts, q.kind) ||
      !["stone", "timber"].includes(q.mat) ||
      ![0, 1, 2, 3].includes(q.dir) ||
      ![q.x, q.z].every((n) => Number.isInteger(n) && Math.abs(n) < 1e7) ||
      !Number.isFinite(q.y) ||
      Math.abs(q.y) > 10000 ||
      (stores(q.kind) ? !validStacks(q.store!) : q.store !== undefined) ||
      (q.label !== undefined &&
        (typeof q.label !== "string" || q.label.length > 100)) ||
      (q.since !== undefined &&
        (!passive(q.kind) || !Number.isSafeInteger(q.since) || q.since < 0)) ||
      (q.rich !== undefined && (!q.crop || q.rich !== true)) ||
      (q.watered !== undefined && (!q.crop || q.watered !== true)) ||
      (q.fitted !== undefined &&
        (q.fitted !== true || !Object.hasOwn(fittings, q.kind))) ||
      (q.open !== undefined &&
        ((q.kind !== "door" && q.kind !== "gate") ||
          typeof q.open !== "boolean")) ||
      (q.shown !== undefined &&
        (q.kind !== "stand" || !["mail", "scale", "coat"].includes(q.shown))) ||
      (q.animal !== undefined &&
        (q.kind !== "pen" || !["hare", "hart"].includes(q.animal))) ||
      (q.fed !== undefined &&
        (!q.animal || !Number.isSafeInteger(q.fed) || q.fed < 0)) ||
      (q.drop !== undefined &&
        (!Number.isFinite(q.drop) || q.drop < 0 || q.drop > 3)) ||
      ((q.kind === "foundation" || q.kind === "stairs") &&
        q.drop === undefined) ||
      (q.cleared !== undefined &&
        (!Array.isArray(q.cleared) ||
          q.cleared.length > 64 ||
          q.cleared.some(
            (id) => typeof id !== "string" || !/^[-]?\d+,[-]?\d+:\d+$/.test(id),
          ))) ||
      (q.native !== undefined &&
        (q.native !== true || !q.crop || !Object.hasOwn(habitat, q.crop))) ||
      ((q.crop !== undefined || q.planted !== undefined) &&
        (!farming(q.kind) ||
          typeof q.crop !== "string" ||
          !Object.hasOwn(crops, q.crop) ||
          !Number.isSafeInteger(q.planted) ||
          q.planted! < 0))
    )
      return false;
    const a = anchor(q);
    const slot = [a.x, a.z, wall(q.kind) ? "edge" + (q.dir % 2) : q.kind].join(
      ",",
    );
    if (slots.has(slot)) return false;
    slots.add(slot);
    ids.add(q.id);
  }
  for (const q of h.pieces) {
    if (attached(q.kind) && !supported(q, local(h, q.x, q.z))) return false;
  }
  return (
    h.spawn === undefined ||
    h.pieces.some((q) => q.kind === "bed" && q.id === h.spawn)
  );
}
// Spatial indices are derived, never serialized. Each piece is indexed in
// every 16 m cell reached by its footprint, including across world seams.
const indices = new WeakMap<Home, Map<string, Piece[]>>();
const cell = (n: number) => Math.floor(n / 16);
export function local(h: Home | undefined, x: number, z: number) {
  if (!h?.pieces.length) return empty;
  let map = indices.get(h);
  if (!map) {
    map = new Map();
    for (const q of h.pieces) {
      for (let i = cell(q.x - 9); i <= cell(q.x + 9); i++)
        for (let j = cell(q.z - 9); j <= cell(q.z + 9); j++) {
          const key = i + "," + j;
          let list = map.get(key);
          if (!list) map.set(key, (list = []));
          list.push(q);
        }
    }
    indices.set(h, map);
  }
  return map.get(cell(x) + "," + cell(z)) ?? empty;
}
const empty: Piece[] = [];
export const heldNodes = (h?: Home) =>
  new Set(h?.pieces.flatMap((q) => q.cleared ?? []));
export function spawnPoint(h?: Home) {
  const bed = h?.pieces.find((q) => q.id === h.spawn && q.kind === "bed");
  return bed ? { x: bed.x, z: bed.z, yaw: (bed.dir * Math.PI) / 2 } : undefined;
}
const costs: Record<
  Exclude<Part, Station | keyof typeof furnishings>,
  [number, number, number?]
> = {
  foundation: [4, 5],
  floor: [2, 3],
  wall: [3, 4],
  door: [4, 4],
  window: [3, 3],
  stairs: [2, 3],
  roof: [3, 4, 3],
  fence: [2, 2],
  chest: [4, 0, 1],
  bed: [3, 0, 3],
  plot: [2, 0],
};
export function cost(k: Part, mat: Material): Stacks {
  if (fixture(k)) return fixtureCost[k];
  if (station(k)) return recipes.find((r) => r.out === k)!.inputs;
  const [wood, rock, straw] = costs[k],
    stone = mat === "stone" && rock > 0;
  return {
    ...(stone ? { stone: rock } : { log: wood }),
    ...(straw ? { fiber: straw } : {}),
    ...(stone && k === "door" ? { log: 2 } : {}),
  };
}
// Position and facing never change after placement. Reuse bounds for flora,
// avatar movement and projectile queries even as a door opens or crops grow.
type Box = { x: number; z: number; a: number; b: number };
const bounds = new WeakMap<Piece, Box>();
export function footprint(q: Piece): Box {
  const known = bounds.get(q);
  if (known) return known;
  const k = q.kind;
  let w = 1.28,
    d = 1.28;
  if (crossing(k)) {
    w = 2;
    d = 4;
  } else if (["palisade", "spikes", "gate", "tripwire", "trench"].includes(k)) {
    w = 2;
    d = 0.38;
  } else if (k === "tower" || k === "gallery") {
    w = 2;
    d = 4;
  } else if (
    ["berm", "bivvy", "pen", "platform", "balcony", "cellar"].includes(k) ||
    k === "path" ||
    k === "glass"
  ) {
    w = d = 1.98;
  } else if (k === "border" || k === "channel") {
    w = 2;
    d = 0.46;
  } else if (k === "lamp" || k === "vase" || k === "sign") {
    w = d = 0.65;
  } else if (k === "foundation" || k === "floor" || k === "roof") w = d = 4;
  else if (wall(k)) {
    w = 4;
    d = 0.22;
  } else if (k === "fence") {
    w = 2;
    d = 0.18;
  } else if (k === "stairs") {
    w = 1.88;
    d = 2;
  } else if (k === "bed") {
    w = 1.25;
    d = 1.96;
  } else if (k === "plot") {
    w = d = 1.86;
  } else if (k === "chest") {
    w = 1.28;
    d = 0.79;
  } else if (k === "bench") {
    w = 1.7;
    d = 1.1;
  }
  const c = anchor(q);
  const b = {
    x: c.x,
    z: c.z,
    a: (q.dir % 2 ? d : w) * 0.5,
    b: (q.dir % 2 ? w : d) * 0.5,
  };
  bounds.set(q, b);
  return b;
}
function overlap(a: Box, b: Box, pad = 0) {
  return (
    Math.abs(a.x - b.x) < a.a + b.a + pad &&
    Math.abs(a.z - b.z) < a.b + b.b + pad
  );
}
function contains(b: Box, p: Point, pad = 0) {
  return Math.abs(b.x - p.x) < b.a + pad && Math.abs(b.z - p.z) < b.b + pad;
}
export function occupies(h: Home | undefined, x: number, z: number, pad = 0) {
  const p = { x, z };
  for (const q of local(h, x, z)) {
    if (
      (q.kind === "foundation" || !attached(q.kind) || q.kind === "stairs") &&
      contains(footprint(q), p, pad)
    )
      return true;
  }
  return false;
}
function doorway(q: Piece, p: Point, pad: number) {
  const a = anchor(q);
  return (
    (q.kind === "door" || q.kind === "gate") &&
    q.open &&
    Math.abs(q.dir % 2 ? p.z - a.z : p.x - a.x) < 0.84 - pad
  );
}
export function obstructs(
  h: Home | undefined,
  x: number,
  y: number,
  z: number,
  feet: boolean,
  ignore?: Piece,
) {
  const p = { x, z };
  for (const q of local(h, x, z)) {
    if (q === ignore || !inside(q, p, 5)) continue;
    const k = q.kind;
    if (k === "gallery" || k === "balcony" || k === "parapet") {
      const along = (x - q.x) * dx[q.dir] + (z - q.z) * dz[q.dir];
      const across = Math.abs((x - q.x) * dz[q.dir] - (z - q.z) * dx[q.dir]);
      const span = k === "balcony" ? 1 : 2;
      const bridge = k === "parapet",
        pad = feet ? 0.22 : 0.04;
      const side =
        Math.abs(across - 0.86) < 0.1 + pad &&
        Math.abs(along) < span + pad &&
        (bridge || along >= span * 0.18 - pad);
      const end =
        !bridge &&
        Math.abs(along - (span - 0.1)) < 0.08 + pad &&
        across < 0.93 + pad;
      if (
        (side || end) &&
        (feet || y - q.y < (bridge ? 0.78 : k === "gallery" ? 3.18 : 1.85))
      )
        return true;
    }
    if (
      walkable(k) ||
      k === "plot" ||
      k === "stairs" ||
      k === "floor" ||
      k === "bed" ||
      k === "roof"
    )
      continue;
    if (k === "foundation" && (feet || y >= q.y)) continue;
    const pad = feet ? 0.28 : 0.03;
    if (!contains(footprint(q), p, pad) || doorway(q, p, pad)) continue;
    if (
      !feet &&
      y >
        q.y +
          (wall(k) || k === "palisade" || k === "gate"
            ? 3
            : k === "fence"
              ? 1.24
              : 1.04)
    )
      continue;
    return true;
  }
  return false;
}
export function canReach(h: Home | undefined, p: Position, q: Piece) {
  return reachable(h, p, q, 2.95);
}
export function reachable(
  h: Home | undefined,
  p: Position,
  q: Position,
  range: number,
) {
  const piece = "kind" in q ? (q as Piece) : undefined;
  const a = piece ? anchor(piece) : q,
    d = dist(p, a);
  if (d > range || Math.abs(p.y - q.y) > 1.65) return false;
  for (let i = 0.18; i < d - 0.12; i += 0.2)
    if (
      obstructs(
        h,
        p.x + ((a.x - p.x) * i) / d,
        p.y + 1.18,
        p.z + ((a.z - p.z) * i) / d,
        false,
        piece,
      )
    )
      return false;
  return true;
}
export function surface(
  h: Home | undefined,
  x: number,
  z: number,
  ground: number,
) {
  let level = ground;
  for (const q of local(h, x, z)) {
    if (crossing(q.kind) && contains(footprint(q), { x, z }, 0.02))
      level = Math.max(level, q.y);
    if (q.kind === "foundation" && inside(q, { x, z }))
      level = Math.max(level, q.y);
    if (q.kind === "floor" && inside(q, { x, z }))
      level = Math.max(level, q.y + 0.046);
    if (q.kind === "bed" && contains(footprint(q), { x, z }))
      level = Math.max(level, q.y + 0.65);
    if (
      ["tower", "gallery", "balcony", "platform", "berm"].includes(q.kind) &&
      contains(footprint(q), { x, z })
    ) {
      const along = (x - q.x) * dx[q.dir] + (z - q.z) * dz[q.dir];
      const rise =
        q.kind === "tower" || q.kind === "gallery"
          ? Math.min(2.25, (along + 2) * 0.95)
          : q.kind === "platform" || q.kind === "balcony"
            ? Math.min(0.95, (along + 1) * 0.96)
            : 0.5 * (1 - Math.abs(along));
      level = Math.max(level, q.y + rise);
    }
    if (q.kind === "plot" && contains(footprint(q), { x, z }))
      level = Math.max(level, q.y + 0.17);
    if (q.kind === "stairs" && contains(footprint(q), { x, z }, 0.02)) {
      const t = Math.max(
        0,
        Math.min(1, ((x - q.x) * dx[q.dir] + (z - q.z) * dz[q.dir] - 2) / 2),
      );
      level = Math.max(level, q.y - t * q.drop!);
    }
  }
  return level;
}
export function moveHome(
  h: Home | undefined,
  p: Position,
  oldX: number,
  oldZ: number,
) {
  if (!h?.pieces.length) return;
  const blocks = (x: number, z: number) =>
    obstructs(h, x, p.y, z, true) ||
    local(h, x, z).some(
      (q) =>
        q.kind === "foundation" &&
        inside(q, { x, z }) &&
        !inside(q, { x: oldX, z: oldZ }) &&
        p.y < q.y - 0.64,
    );
  if (blocks(p.x, p.z)) {
    if (!blocks(oldX, p.z)) p.x = oldX;
    else if (!blocks(p.x, oldZ)) p.z = oldZ;
    else {
      p.x = oldX;
      p.z = oldZ;
    }
  }
}
function supported(q: Piece, list: Piece[]) {
  if (!attached(q.kind)) return true;
  if (base(list, q)?.y !== q.y) return false;
  if (q.kind !== "roof") return true;
  return [0, 1].some((d) => edge(list, q, d) && edge(list, q, d + 2));
}
// Walk connected rooms until we find daylight through a missing roof,
// an open doorway or an unframed exterior side.
export function sheltered(h: Home | undefined, p: Point) {
  return shelterGap(h, p) === "";
}
export function shelterGap(h: Home | undefined, p: Point) {
  if (
    local(h, p.x, p.z).some(
      (q) => q.kind === "bivvy" && contains(footprint(q), p),
    )
  )
    return "";
  const start = local(h, p.x, p.z).find(
    (q) => q.kind === "foundation" && inside(q, p),
  );
  if (!start) return "Needs a foundation";
  const todo = [start],
    seen = new Set(todo);
  for (const q of todo) {
    const list = local(h, q.x, q.z);
    const where = " at " + Math.round(q.x) + ", " + Math.round(q.z);
    if (!list.some((r) => r.kind === "roof" && same(q, r)))
      return "Missing roof" + where;
    for (let d = 0; d < 4; d++) {
      const e = edge(list, q, d);
      if (e && !e.open) continue;
      const next = base(list, advance(q, d, 4));
      if (!next)
        return (
          (e?.open
            ? "Open door"
            : "Open " + ["south", "east", "north", "west"][d] + " edge") + where
        );
      if (!seen.has(next)) {
        seen.add(next);
        todo.push(next);
      }
    }
  }
  return "";
}
export type Plan = { piece: Piece; reason: string; price: Stacks };
export function plan(
  l: Survival,
  w: World,
  changes: Changes,
  nodes: NodeData[],
  p: Position,
  point: Point,
  k: Part,
  material: Material,
  dir: number,
): Plan {
  const mat = structural(k) ? material : "timber",
    price = cost(k, mat),
    h = l.home;
  const q: Piece = {
    x: Math.round(point.x),
    z: Math.round(point.z),
    y: 0,
    kind: k,
    mat,
    dir,
    id: (h?.serial ?? 0) + 1,
  };
  if (stores(k)) q.store = {};
  if (passive(k)) q.since = Date.now();
  const fail = (reason: string) => ({ piece: q, reason, price });
  const planId = fixture(k) ? heritage[k] : undefined;
  if (planId !== undefined && !changes["annal:" + planId])
    return fail(
      "Read the brass dial · " +
        ["old landmark", "ruined district", "stone arch", "cave"][planId],
    );
  const list = local(h, q.x, q.z);
  const centers = list
    .filter((r) => r.kind === "foundation")
    .sort((a, b) => dist(a, q) - dist(b, q));
  const nearest = centers[0];
  if (attached(k) && nearest && inside(nearest, q, 2)) {
    q.x = nearest.x;
    q.z = nearest.z;
  } else if (k === "foundation" && nearest) {
    for (const r of centers) {
      const spot = [0, 1, 2, 3]
        .map((d) => advance(r, d, 4))
        .find((a) => dist(a, q) <= 1.05);
      if (spot) {
        Object.assign(q, spot);
        break;
      }
    }
  }
  const ground = w.floorAt(q.x, q.z),
    deck = centers.find((r) => inside(r, q, 1.99));
  q.y = deck?.y ?? ground;
  if (k === "foundation") q.drop = 0.45;
  if (k === "stairs") q.drop = 0.6;
  if (!l.hp || dist(q, p) > 9) return fail("Build within 9 m");
  if ((h?.pieces.length ?? 0) >= 4096)
    return fail("World structure limit reached");
  if (attached(k) && !base(list, q)) return fail("Snap to a foundation");
  if (!supported(q, list)) return fail("Needs two opposite walls");
  if (wall(k) && edge(list, q, dir)) return fail("Edge already framed");
  if (k === "stairs") {
    const side = edge(list, q, dir);
    if (side && side.kind !== "door") return fail("Stairs need an opening");
  }
  if (
    k === "foundation" &&
    centers.some((r) => Math.abs(q.x - r.x) < 4 && Math.abs(q.z - r.z) < 4)
  )
    return fail("Foundations overlap");
  const b = footprint(q);
  const onDeck =
    deck &&
    !structural(k) &&
    !farming(k) &&
    !crossing(k) &&
    !["path", "trap", "channel", "orchard", "well", "cellar"].includes(k);
  if (
    onDeck &&
    (Math.abs(q.x - deck.x) + b.a > 1.92 || Math.abs(q.z - deck.z) + b.b > 2.01)
  )
    return fail("Fit inside the floor");
  for (const r of list) {
    if (
      k === r.kind &&
      same(r, q) &&
      ((!wall(k) && k !== "stairs") || r.dir === dir)
    )
      return fail("Already built");
    if (k === "door" || r.kind === "door") {
      const entry = k === "door" ? q : r,
        other = k === "door" ? r : q;
      if (
        (fixture(other.kind) && !walkable(other.kind)) ||
        other.kind === "chest" ||
        station(other.kind) ||
        other.kind === "fence"
      ) {
        const passage = {
          ...footprint(entry),
          a: entry.dir % 2 ? 1.15 : 0.33,
          b: entry.dir % 2 ? 0.33 : 1.15,
        };
        if (overlap(passage, footprint(other)))
          return fail("Keep the doorway clear");
      }
    }
    if (
      k === "floor" ||
      k === "roof" ||
      r.kind === "roof" ||
      r.kind === "floor"
    )
      continue;
    if (r.kind === "foundation" && (attached(k) || onDeck)) {
      if (k !== "stairs" || !overlap(b, footprint(r))) continue;
    }
    if (k === "foundation" && wall(r.kind)) continue;
    if (wall(k) && wall(r.kind)) continue;
    if ((wall(k) && r.kind === "stairs") || (wall(r.kind) && k === "stairs")) {
      const side = k === "stairs" ? r : q,
        step = k === "stairs" ? q : r;
      if (same(side, step) && (side.dir !== step.dir || side.kind === "door"))
        continue;
    }
    if (
      overlap(
        b,
        footprint(r),
        k === "fence" && r.kind === "fence" ? -0.1 : -0.025,
      )
    )
      return fail("Another piece is in the way");
  }
  if (
    (wall(k) ||
      k === "fence" ||
      k === "chest" ||
      station(k) ||
      (fixture(k) && !walkable(k))) &&
    contains(b, p, 0.36)
  )
    return fail("Step clear of the preview");

  if (Object.values(l.stations).some((r) => contains(b, r, 0.94)))
    return fail("Move the portable station");
  if (!attached(k) || k === "stairs") {
    let low = Infinity,
      high = -Infinity,
      water = -Infinity,
      bank = false,
      wet = false;
    for (const u of [-1, 0, 1])
      for (const v of [-1, 0, 1]) {
        const x = b.x + u * b.a,
          z = b.z + v * b.b,
          y = w.floorAt(x, z);
        const sy = w.surfaceAt(x, z);
        water = Math.max(water, sy);
        if (y < sy + 0.04) {
          wet = true;
          if (!crossing(k) && k !== "trap") return fail("Needs dry ground");
        } else if (y >= sy + 0.04) bank = true;
        if (
          w.ruins.clear(x, z, false, 20) ||
          w.history.clear(x, z) ||
          w.islands?.reserved(x, z) ||
          w.land.clear(x, z) ||
          w.formations.clear(x, z)
        )
          return fail("Preserve the landmark");
        low = Math.min(low, y);
        high = Math.max(high, y);
      }
    if (crossing(k)) {
      const adjacent = list.filter(
        (r) => crossing(r.kind) && overlap(footprint(r), b, 0.06),
      );
      if (!bank && !adjacent.length)
        return fail("Start at a bank or existing span");
      q.y = Math.max(water + 0.32, high + 0.075);
      if (adjacent.length && adjacent.every((r) => Math.abs(r.y - q.y) > 0.52))
        return fail("Find a gentler crossing");
      if (q.y - low > 9 || q.y - water > 1.8)
        return fail("Piles need a shallower bed");
      q.drop = Math.min(3, q.y - low);
    } else if (k === "trap") {
      if (
        !wet ||
        ground >= w.surfaceAt(q.x, q.z) ||
        (!bank && water - ground > 1.35)
      )
        return fail("Set in the shallows");
      q.y = w.surfaceAt(q.x, q.z);
    } else if (k === "foundation") {
      const neighbors = centers.filter((r) => dist(r, q) === 4);
      q.y = neighbors[0]?.y ?? high + 0.24;
      q.drop = q.y - low;
      if (
        neighbors.some((r) => Math.abs(r.y - q.y) > 0.01) ||
        q.y < high + 0.035 ||
        q.drop > 2.45
      )
        return fail("Uneven ground · move uphill");
    } else if (k === "stairs") {
      const foot = advance(q, dir, 4);
      q.drop = q.y - w.floorAt(foot.x, foot.z);
      if (q.drop < 0.11 || q.drop > 2.45 || high > q.y + 0.08)
        return fail("Turn toward lower ground");
    } else if (!onDeck && high - low > (k === "fence" ? 0.78 : 0.48))
      return fail("Choose more level ground");
    const cleared: string[] = [];
    for (const n of nodes) {
      if (!contains(b, n, n.s * (n.tree ? 0.23 : 0.78) + 0.09)) continue;
      if (!changes[n.id])
        return fail(n.tree ? "Cut the tree first" : "Mine the deposit first");
      cleared.push(n.id);
    }
    if (cleared.length) q.cleared = cleared;
  }
  const tool = mat === "stone" ? "pick" : "axe";
  if (!l.gear[tool])
    return fail(tool === "axe" ? "Equip a hatchet" : "Equip a pick");
  if (station(k)) {
    const r = recipes.find((r) => r.out === k)!;
    if (r.at && !near(l, p, r.at)) return fail("Work near a bench");
  }
  for (const [id, n] of Object.entries(price))
    if ((l.bag[id as Item] ?? 0) < n)
      return fail("Need " + items[id as Item].name.toLowerCase());
  return fail("");
}
export function build(
  l: Survival,
  ...args: Parameters<typeof plan> extends [Survival, ...infer R] ? R : never
) {
  const result = plan(l, ...args);
  if (result.reason) return result;
  const h = (l.home ??= { serial: 0, pieces: [] });
  for (const [id, n] of Object.entries(result.price)) give(l, { [id]: -n });
  h.pieces.push(result.piece);
  h.serial++;
  indices.delete(h);
  return result;
}
export function removal(l: Survival, q: Piece) {
  const h = l.home;
  if (!h?.pieces.includes(q)) return "Select a structure";
  if (q.store && Object.keys(q.store).length) return "Empty the chest first";
  if (q.animal) return "Release the animal first";
  if (q.crop) return "Harvest the crop first";
  const list = local(h, q.x, q.z).filter((r) => r !== q);
  if (list.some((r) => !supported(r, list) && dist(r, q) <= 4))
    return "Remove supported pieces first";
  if (
    q.kind === "foundation" &&
    list.some((r) => !structural(r.kind) && inside(q, r, 1.99))
  )
    return "Move the furnishings first";
  return "";
}
export function demolish(l: Survival, q: Piece) {
  const reason = removal(l, q);
  if (reason) return reason;
  const h = l.home!;
  h.pieces.splice(h.pieces.indexOf(q), 1);
  indices.delete(h);
  if (h.spawn === q.id) delete h.spawn;
  if (q.fitted) give(l, { [fittings[q.kind as Improved]]: 1 });
  give(l, cost(q.kind, q.mat));
  return "";
}
export function toggleDoor(h: Home, q: Piece, p: Point) {
  if (
    (q.kind !== "door" && q.kind !== "gate") ||
    !h.pieces.includes(q) ||
    (q.open && contains(footprint(q), p, 0.33))
  )
    return false;
  q.open = !q.open;
  return true;
}
export function transfer(l: Survival, q: Piece, id: Item, n: number) {
  if (
    !l.home?.pieces.includes(q) ||
    !q.store ||
    !transferable(id) ||
    !Number.isSafeInteger(n) ||
    !n
  )
    return false;
  const bag = (l.bag[id] ?? 0) - n,
    box = (q.store[id] ?? 0) + n;
  if (
    bag < 0 ||
    box < 0 ||
    !Number.isSafeInteger(bag) ||
    !Number.isSafeInteger(box)
  )
    return false;
  if (box) q.store[id] = box;
  else delete q.store[id];
  give(l, { [id]: -n });
  return true;
}
export function tend(
  l: Survival,
  q: Piece,
  id: Crop,
  now = Date.now(),
  zone?: Zone,
) {
  if (!farming(q.kind) || !l.home?.pieces.includes(q)) return false;
  if (q.crop) {
    if (grow(q, now) < 1 || id !== q.crop) return false;
    give(l, { [id]: cropYield(q) });
    delete q.native;
    delete q.watered;
    delete q.rich;
    delete q.crop;
    delete q.planted;
    l.harvests++;
  } else {
    if (!l.bag[id]) return false;
    give(l, { [id]: -1 });
    q.crop = id;
    if (watered(local(l.home, q.x, q.z), q)) q.watered = true;
    if (zone && habitat[id] === zone) q.native = true;
    q.planted = now;
  }
  return true;
}

// Reuse the placement validator on a private view with the source removed.
// Contents, timers, animal and spawn identity survive the single commit.
export const movable = (q: Piece) =>
  !structural(q.kind) &&
  !station(q.kind) &&
  !q.crop &&
  ![
    "gate",
    "palisade",
    "tower",
    "gallery",
    "bridge",
    "parapet",
    "pier",
    "trap",
  ].includes(q.kind);
export function relocate(
  source: Piece,
  commit: boolean,
  ...args: Parameters<typeof plan>
): Plan {
  const [l, w, changes, nodes, p, target, , , dir] = args,
    h = l.home;
  const invalid = (reason: string) => ({ reason, piece: source, price: {} });
  if (
    !movable(source) ||
    !h?.pieces.includes(source) ||
    !canReach(h, p, source)
  )
    return invalid("Move closer to a furnishing");
  const home = { ...h, pieces: h.pieces.filter((q) => q !== source) };
  const sim = { ...l, home, bag: { ...l.bag } };
  for (const [id, n] of Object.entries(cost(source.kind, source.mat)) as [
    Item,
    number,
  ][])
    sim.bag[id] = (sim.bag[id] ?? 0) + n;
  const result = plan(
    sim,
    w,
    changes,
    nodes,
    p,
    target,
    source.kind,
    source.mat,
    dir,
  );
  const piece = {
    ...source,
    ...result.piece,
    id: source.id,
    cleared: result.piece.cleared,
  };
  if (source.store) piece.store = source.store;
  if (source.since !== undefined) piece.since = source.since;
  if (!result.reason && commit) {
    home.pieces.push(piece);
    if (!validHome(home))
      return invalid("This location would leave an unsupported structure");
    Object.assign(source, piece);
    indices.delete(h);
    h.serial++;
  }
  return { ...result, piece, price: {} };
}
