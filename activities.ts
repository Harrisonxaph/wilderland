import { occupies } from "./settlement.ts";
import {
  distance,
  give,
  info,
  items,
  type Position,
  type Station,
  type Stacks,
  type Survival,
  type Item,
} from "./provisions.ts";
import { disturb, type Changes, type World, type NodeData } from "./world.ts";
import type { ResourceSite } from "./resources.ts";
export type Target =
  ResourceSite | ({ tag: "water"; label: string; id: string } & Position);
export const fishing = (s: Target) => s.tag === "water";
export function actionName(s: Target) {
  switch (s.tag) {
    case "water":
      return "Cast";
    case "wood":
      return "Chop";
    case "crystal":
    case "ore":
      return "Mine";
    default:
      return "Gather";
  }
}
export function tool(l: Survival, t: Target) {
  if (t.tag === "water") return l.gear.rod;
  if (t.tag === "wood") return l.gear.axe;
  if (t.tag === "ore" || t.tag === "crystal") return l.gear.pick;
}
export function catchSpot(
  w: World,
  p: Position,
  yaw: number,
  changes: Changes,
  impact: (x: number, y: number, z: number) => boolean = (x, h, z) =>
    w.floorAt(x, z) >= h,
): Target | undefined {
  for (const a of [0, 0.45, -0.45, 0.9, -0.9])
    for (const d of [2.4, 4, 5.6]) {
      const x = p.x - Math.sin(yaw + a) * d,
        z = p.z - Math.cos(yaw + a) * d;
      const y = w.surfaceAt(x, z);
      if (p.y - y > 2.6 || w.floorAt(x, z) > y - 0.8) continue;
      const id = "shoal:" + Math.floor(x / 7) + "," + Math.floor(z / 7);
      if (changes[id]) continue;
      // The line from the raised hand must clear the bank, rocks and camp.
      let clear = true;
      for (let k = 1; k < 16; k++) {
        const t = k / 16,
          u = p.x + (x - p.x) * t,
          v = p.z + (z - p.z) * t,
          h = (p.y + 1.6) * (1 - t) + y * t;
        if (impact(u, h, v)) {
          clear = false;
          break;
        }
      }
      if (clear) return { tag: "water", x, y, z, id, label: "Fishing spot" };
    }
}
export function yieldFor(t: Target, l: Survival): Stacks {
  const rich = l.gear.pick === "steelpick",
    n = rich ? 4 : 2;
  switch (t.tag) {
    case "water":
      return { fish: l.gear.rod === "reel" ? 2 : 1 };
    case "wood":
      return { log: l.gear.axe === "steelaxe" ? 7 : 4, fiber: 2 };
    case "ore": {
      const ore: Item =
        t.label === "Quartz"
          ? "quartz"
          : t.label === "Copper"
            ? "copper"
            : t.label === "Salt"
              ? "salt"
              : "iron";
      return { stone: rich ? 5 : 3, [ore]: n };
    }
    case "crystal":
      return { crystal: rich ? 3 : 1, stone: 2 };
    case "fruit":
      return { berry: 3 };
    case "fungus":
      return { cap: 2 };
    case "fibre":
      return { fiber: 3 };
    case "shell":
      return { shell: 2 };
    default:
      return t.label === "Cattail" ? { fiber: 2, leaf: 1 } : { leaf: 2 };
  }
}
export const describe = (s: Stacks) =>
  Object.entries(s)
    .map(([id, n]) => n + " × " + items[id as Item].name)
    .join(" · ");
export type Work = {
  target: Target;
  start: Position;
  elapsed: number;
  duration: number;
  window: number;
};
export function begin(
  t: Target,
  l: Survival,
  p: Position,
  roll: number,
): Work | undefined {
  const id = tool(l, t),
    cast = fishing(t),
    heavy = id && !cast;
  const energy = cast ? 8 : heavy ? 15 : 4;
  if (l.energy < energy) return;
  l.energy -= energy;
  const duration = cast
    ? 1.6 + roll * 1.9
    : heavy
      ? id === "steelpick" || id === "steelaxe"
        ? 0.81
        : 1.55
      : 0.46;
  return {
    target: t,
    start: { x: p.x, y: p.y, z: p.z },
    elapsed: 0,
    duration,
    window: id === "reel" ? 3.2 : 1.95,
  };
}
export function advance(
  job: Work,
  dt: number,
  l: Survival,
  p: Position,
  changes: Changes,
  land: boolean,
  reel = false,
  now = Date.now(),
) {
  const t = job.target,
    cast = fishing(t);
  job.elapsed += dt;
  if (
    !land ||
    distance(job.start, p) > (cast ? 0.85 : 1) ||
    (!cast && distance(p, t) > 3.25) ||
    changes[t.id]
  )
    return "Interrupted";
  if (job.elapsed < job.duration) return reel && cast ? "Too soon" : undefined;
  if (cast) {
    if (job.elapsed > job.duration + job.window) return "The fish got away";
    if (!reel) return;
    changes[t.id] = now + 45000;
  } else if ("timer" in t) disturb(changes, t.id, t.timer, now);
  const loot = yieldFor(t, l);
  give(l, loot);
  l.harvests++;
  return describe(loot);
}
// Check underlying nodes even during their cooldown. The station must
// remain usable when the tree or mineral grows back.
export function sites(
  l: Survival,
  id: Station,
  w: World,
  p: Position,
  yaw: number,
  nodes: NodeData[],
) {
  const choices: Position[] = [];
  if (!l.bag[id] || l.stations[id]) return choices;
  for (let i = 0; i < 16; i++) {
    const turn = (i * Math.PI) / 8;
    const x = p.x - 2.15 * Math.sin(yaw + turn),
      z = p.z - 2.15 * Math.cos(yaw + turn),
      y = w.floorAt(x, z);
    const spot = { x, y, z };
    if (
      Math.abs(p.y - y) > 1 ||
      occupies(l.home, x, z, 1) ||
      w.land.clear(x, z) ||
      w.history.clear(x, z) ||
      w.ruins.clear(x, z, false, 24) ||
      w.formations.clear(x, z)
    )
      continue;
    if (
      Object.values(l.stations).some((q) => distance(spot, q) < 1.9) ||
      nodes.some(
        (n) => Math.hypot(n.x - x, n.z - z) < 1 + n.s * (n.tree ? 0.25 : 0.76),
      )
    )
      continue;
    if (
      [
        [0, 0],
        [0.69, 0.55],
        [-0.69, 0.55],
        [0.69, -0.55],
        [-0.69, -0.55],
      ].some(([u, v]) => {
        const h = w.floorAt(x + u, z + v);
        return h < w.surfaceAt(x + u, z + v) + 0.06 || Math.abs(h - y) > 0.32;
      })
    )
      continue;
    choices.push(spot);
  }
  return choices;
}
export function deploy(
  l: Survival,
  id: Station,
  w: World,
  p: Position,
  yaw: number,
  nodes: NodeData[],
  index = 0,
) {
  const spot = sites(l, id, w, p, yaw, nodes)[index];
  if (!spot) return false;
  give(l, { [id]: -1 });
  l.stations[id] = spot;
  return true;
}
export function pack(l: Survival, id: Station, p: Position) {
  const q = l.stations[id];
  if (!q || distance(p, q) > 4) return false;
  delete l.stations[id];
  give(l, { [id]: 1 });
  return true;
}
