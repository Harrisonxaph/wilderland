import type { Conditions } from "./habitats.ts";
export type { Conditions } from "./habitats.ts";
import { grant, wear } from "./equipment.ts";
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
import {
  disturb,
  type Changes,
  type World,
  type Zone,
  type NodeData,
} from "./world.ts";
import type { ResourceSite } from "./resources.ts";
export type Target =
  | ResourceSite
  | ({ tag: "water"; region: Zone; label: string; id: string } & Position);
export const fishing = (s: Target) => s.tag === "water";
// Grade follows the outcrop after unloading and regrowth.
export function richVein(s: Target) {
  if (s.tag !== "ore" && s.tag !== "crystal") return false;
  let n = 17;
  for (const c of s.id) n = (Math.imul(31, n) + c.charCodeAt(0)) | 0;
  return Math.abs(n) % 7 === 0;
}
// Purity and species are properties of the persistent resource site, never a reroll.
export function special(t: Target) {
  let h = 5381;
  for (const c of t.id) h = Math.imul(h, 33) ^ c.charCodeAt(0);
  if (t.tag === "ore" || t.tag === "crystal")
    return richVein(t) ? "argent" : undefined;
  if (
    t.tag === "wood" &&
    !["Windfall", "Resin tangle", "Stump"].includes(t.label) &&
    Math.abs(h) % 9 === 0
  )
    return "heartwood";
  if (t.tag === "herb" && Math.abs(h) % 5 === 0) return "moonleaf";
}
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
      // Elevated channels run shallower than the ocean and the lowland pools.
      if (
        p.y - y > 2.6 ||
        w.floorAt(x, z) > y - (y > 0 && w.rivers.section(x, z) ? 0.38 : 0.8)
      )
        continue;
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
      if (clear)
        return {
          tag: "water",
          region: w.zone(p.x, p.z, p.y),
          x,
          y,
          z,
          id,
          label: "Fishing spot",
        };
    }
}
export const shoals = {
  Meadows: { id: "dace", best: "day" },
  Woodland: { id: "trout", best: "rain" },
  Mountains: { id: "char", best: "day" },
  Marshlands: { id: "eel", best: "night" },
  Coastlands: { id: "bass", best: "rain" },
} as const;

const fair = { night: false, rain: 0 };
function fishingPlan(
  t: Extract<Target, { tag: "water" }>,
  l: Survival,
  weather: Conditions,
) {
  const { id, best } = shoals[t.region];
  // Target one fish anywhere with a tied fly. Native bait and spinners
  // retain their weather bonus and faster bites.
  if (l.gear.rod === "flyRod") {
    const chosen = l.fly ?? "dace";
    return {
      bait: false,
      match: false,
      loot: { [chosen]: 1 } as Stacks,
      species: items[chosen].name,
    };
  }
  const spinner = l.gear.rod === "spinner",
    reel = l.gear.rod === "reel";
  const bait = !spinner && !!l.baited && !!l.bag.bait;
  const match =
    best === "rain"
      ? weather.rain > 0.25
      : best === "night"
        ? weather.night
        : !weather.night;
  const loot: Stacks =
    bait || spinner
      ? { [id]: match ? 2 : 1, ...(reel ? { fish: 1 } : {}) }
      : { fish: reel ? 2 : 1 };
  if (
    l.gear.vessel === "boat" &&
    l.fleet?.boat?.state === "anchored" &&
    Math.hypot(l.fleet.boat.x - t.x, l.fleet.boat.z - t.z) < 7
  )
    loot.fish = (loot.fish ?? 0) + 1;
  return {
    bait,
    match,
    loot,
    species: bait || spinner ? items[id].name : "Fish",
  };
}
export function lineLabel(t: Target, l: Survival, weather: Conditions) {
  if (t.tag !== "water") return "Fish";
  const { species, bait, match } = fishingPlan(t, l, weather);
  return species + (bait ? " · bait" : "") + (match ? " ✦" : "");
}
// The source labels correspond to the existing deterministic regional meshes.
export function requirementFor(t: Target, l: Survival) {
  const id = tool(l, t);
  if (t.tag === "water" && !id) return "Equip a rod";
  if (t.tag === "wood" && !id) return "Equip a hatchet";
  if ((t.tag === "ore" || t.tag === "crystal") && !id) return "Equip a pick";
  if ((t.label === "Oak" || t.label === "Dwarf spruce") && id === "axe")
    return "Needs an iron or bronze axe";
  if ((t.tag === "crystal" || t.label === "Magnetite") && id === "pick")
    return "Needs an iron or bronze pick";
  return "";
}
export function yieldFor(
  t: Target,
  l: Survival,
  weather: Conditions = fair,
): Stacks {
  const rich = l.gear.pick === "steelpick",
    fine = l.gear.pick === "bronzePick";
  const bulk = rich ? 4 : 2,
    delicate = fine ? 5 : bulk;
  switch (t.tag) {
    case "water":
      return fishingPlan(t, l, weather).loot;
    case "wood": {
      if (t.label === "Stump") return { log: 1, pitch: 1 };
      const axe = l.gear.axe;
      if (t.label === "Windfall" || t.label === "Resin tangle") {
        const n = axe === "bronzeAxe" ? 2 : 1;
        return {
          log: axe === "steelaxe" ? 4 : 2,
          fiber: 1,
          ...(t.label === "Windfall"
            ? { oakHeart: n, spruce: n }
            : { willow: n, pitch: n }),
        };
      }
      const wood: Item =
        t.label === "Willow"
          ? "willow"
          : t.label === "Dwarf spruce"
            ? "spruce"
            : t.label === "Oak" || t.label === "Field oak"
              ? "oakHeart"
              : "pitch";
      const extra = axe === "bronzeAxe" ? 2 : 0;
      return {
        log: axe === "steelaxe" ? 7 : axe === "bronzeAxe" ? 5 : 4,
        fiber: 2,
        [wood]: (t.label === "Oak" || t.label === "Shore pine" ? 2 : 1) + extra,
      };
    }
    case "ore": {
      const stone = rich ? 5 : fine ? 2 : 3;
      switch (t.label) {
        case "Mixed seam":
          return {
            stone: rich ? 3 : 2,
            iron: rich ? 3 : 2,
            copper: rich ? 2 : 1,
            tin: fine ? 2 : 1,
          };
        case "Shellstone":
          return {
            stone: rich ? 3 : 2,
            quartz: 1,
            salt: 1,
            shell: 1,
            ...(rich || fine ? { crystal: fine ? 2 : 1 } : {}),
          };
        case "Quartz":
          return { stone, quartz: delicate };
        case "Salt":
          return { stone, salt: delicate };
        case "Copper":
          return { stone, copper: bulk };
        case "Bog iron":
          return { stone, iron: bulk, tin: fine ? 3 : 2 };
        case "Magnetite":
          return { stone, iron: rich ? 7 : 4 };
        default:
          return { stone, iron: bulk + 1 };
      }
    }
    case "crystal":
      return { crystal: fine ? 5 : rich ? 3 : 1, stone: 2 };
    case "fruit":
      return { berry: 3 };
    case "fungus":
      return t.label === "Honey morel" ? { morel: 2 } : { cap: 2 };
    case "fibre":
      return { fiber: 3 };
    case "shell":
      return { shell: 2 };
    default:
      switch (t.label) {
        case "Field poppy":
          return { poppy: 2, leaf: 1 };
        case "Golden saxifrage":
          return { frostleaf: 2, leaf: 1 };
        case "Water iris":
          return { iris: 2, leaf: 1 };
        case "Sea holly":
          return { holly: 2, leaf: 1 };
        case "Cattail":
          return { fiber: 2, leaf: 1 };
        default:
          return { leaf: 2 };
      }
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
  loot: Stacks;
  catchNote?: NonNullable<Survival["catches"]>[number];
  implement?: Item;
};
export function begin(
  t: Target,
  l: Survival,
  p: Position,
  roll: number,
  weather: Conditions = fair,
): Work | undefined {
  if (requirementFor(t, l) || !l.hp) return;
  const id = tool(l, t),
    cast = fishing(t),
    heavy = id && !cast;
  const bronze = id === "bronzePick" || id === "bronzeAxe";
  const energy = cast ? 8 : heavy ? (bronze ? 10 : 15) : 4;
  if (l.energy < energy) return;
  const line = t.tag === "water" ? fishingPlan(t, l, weather) : undefined;
  const loot = line?.loot ?? yieldFor(t, l);
  const extra = (id: Item) => (loot[id] = (loot[id] ?? 0) + 1);
  const grade = special(t);
  if (grade === "argent") loot.argent = l.gear.pick === "pick" ? 1 : 2;
  if (grade === "heartwood")
    loot.heartwood = l.gear.axe === "bronzeAxe" ? 2 : 1;
  if (grade === "moonleaf" && (weather.night || weather.rain > 0.25))
    loot.moonleaf = 2;
  if (
    line &&
    ((weather.night && l.gear.hook === "silverFly") ||
      ((line.bait || id === "spinner") &&
        ((weather.night && weather.rain > 0.25) ||
          (line.match && roll < 0.25))))
  )
    extra("glassfin");
  if (l.gear.neck === "quarrySeal" && heavy) {
    if (t.tag === "wood") extra("log");
    else if (t.tag === "ore") extra("stone");
  }
  if (l.gear.neck === "threadCharm") {
    if (t.tag === "herb") extra("root");
    if (t.tag === "fungus") extra(loot.cap ? "cap" : "morel");
  }
  if (line?.match && l.gear.hook === "shoreHook") extra("fish");
  if (t.tag === "herb") {
    extra("root");
    if (t.label === "Field poppy") extra("honey");
    if (weather.season === "Spring") extra("leaf");
  }
  if (t.tag === "fruit") {
    extra("apple");
    if (weather.season === "Summer") extra("berry");
  }
  if (
    t.tag === "fungus" &&
    (weather.rain > 0.25 || weather.season === "Autumn")
  )
    extra(loot.cap ? "cap" : "morel");
  if (
    (l.gear.carry === "basket" && ["fruit", "fungus"].includes(t.tag)) ||
    weather.bonus === t.tag
  )
    extra(Object.keys(loot)[0] as Item);
  if (richVein(t) && l.gear.pick !== "pick") {
    const ore = (Object.keys(loot) as Item[]).find((id) => id !== "stone");
    if (ore) extra(ore);
  }
  if (l.gear.lens && loot.quartz) extra("quartz");
  if (t.tag === "water" && weather.season === "Winter" && loot.fish)
    extra("fish");
  l.energy -= energy;
  if (line?.bait) give(l, { bait: -1 });
  const duration = line
    ? (l.effects?.scent ? 0.8 : 1.6) +
      roll * 1.9 * (line.match ? 0.55 : 1) * (line.bait ? 0.7 : 1)
    : (heavy
        ? id === "steelpick" || id === "steelaxe"
          ? 0.81
          : bronze
            ? 1.1
            : 1.55
        : 0.46) *
      (l.effects?.focus ? 0.65 : 1) *
      (l.effects?.rested ? 0.86 : 1);
  return {
    target: t,
    loot,
    catchNote:
      t.tag === "water" && line && id
        ? {
            fish: Object.keys(line.loot)[0] as Item,
            region: t.region,
            rod: id,
            night: weather.night,
            bait: line.bait,
            rain: weather.rain > 0.25,
          }
        : undefined,
    implement: id,
    start: { x: p.x, y: p.y, z: p.z },
    elapsed: 0,
    duration,
    window:
      (id === "reel" ? 3.2 : id === "spinner" ? 1.5 : 1.95) +
      (l.gear.hook === "shoreHook" ? -0.35 : l.gear.hook ? 1 : 0),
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
    if (job.catchNote) {
      const note = job.catchNote;
      l.catches = [
        note,
        ...(l.catches ?? []).filter(
          (t) => t.fish !== note.fish || t.region !== note.region,
        ),
      ].slice(0, 12);
    }
    changes[t.id] = now + 45000;
  } else if (t.label === "Stump")
    changes[t.id] = changes[t.id.slice(6)] ?? now + 1000;
  else if ("timer" in t) disturb(changes, t.id, t.timer, now);
  const loot = job.loot;
  const broken = wear(l, job.implement);
  if (loot.iris) grant(l, "poison", 40);
  give(l, loot);
  l.harvests++;
  return (
    describe(loot) +
    (broken
      ? " · Worn out · Repair at forge"
      : loot.iris && l.effects?.poison
        ? " · Poisoned!"
        : "")
  );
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
