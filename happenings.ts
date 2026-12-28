import type { World, Changes, Zone } from "./world.ts";
import type { Point } from "./depth.ts";
import { range } from "./marine.ts";
import {
  give,
  items,
  type Survival,
  type Item,
  type Position,
  type Stacks,
} from "./provisions.ts";
import { fragment } from "./cartography.ts";
import { grant } from "./equipment.ts";

export const happenings = {
  meteor: [
    "Fallen star",
    "Sparks drift from a cooling stone",
    "Mine the stone",
    0xff8848,
  ],
  migration: [
    "Seasonal crossing",
    "A line of fresh tracks",
    "Gather shed fleece",
    0xffdb89,
  ],
  bloom: [
    "Moonflower tide",
    "Pale petals ride the air",
    "Pick moonflowers",
    0xe097ff,
  ],
  drift: [
    "Storm salvage",
    "A torn sail catches the light",
    "Salvage the spars",
    0xf8bb68,
  ],
  elite: [
    "The gilded trail",
    "A crowned hunter is roaming",
    "Read the spoor",
    0xffce47,
  ],
  veil: [
    "The turquoise gale",
    "A sea wind sings through the grass",
    "Catch the wind",
    0x6dffdf,
  ],
  echo: [
    "Awakening",
    "The old stones answer one another",
    "Trace the rune",
    0xaaafff,
  ],
} as const;
export type Happening = keyof typeof happenings;
export type Flare = Position & {
  kind: Happening;
  id: string;
  start: number;
  end: number;
  zone: Zone;
};
const inland: Record<Zone, Happening[]> = {
  Meadows: ["migration", "bloom", "veil", "elite", "migration", "meteor"],
  Woodland: ["bloom", "migration", "elite", "veil", "echo", "migration"],
  Mountains: ["meteor", "migration", "veil", "elite", "echo", "meteor"],
  Marshlands: ["bloom", "veil", "migration", "echo", "elite", "bloom"],
  Coastlands: ["drift", "veil", "migration", "drift", "echo", "elite"],
};
// Time is accumulated in world hours. Reloading or going offline cannot run a simulation.
export function schedule(
  w: World,
  i: number,
  j: number,
  time: number,
): Flare | undefined {
  const phase = w.hash(i + 792, j - 36) * 4,
    slot = Math.floor((time + phase) / 4);
  const start = slot * 4 - phase,
    end = start + 1.6 + w.hash(i + slot, j + 177) * 1.25;
  if (time >= end || w.hash(i * 17 + slot, j * 23) < 0.17) return;
  const s = w.islands.cell(i, j);
  const id = "sign:" + i + "," + j + ":" + slot;
  for (let k = 0; k < 5; k++) {
    const x = s
      ? s.x - (s.kind === "wreck" ? 3 : 0.84)
      : i * 112 + 12 + 88 * w.hash(i + 31 * k, j + slot * 79);
    const z = s
      ? s.z + 3
      : j * 112 + 12 + 88 * w.hash(i + slot * 23, j - 41 * k);
    const y = w.floorAt(x, z);
    if (
      y < w.surfaceAt(x, z) + 0.15 ||
      w.history.clear(x, z) ||
      Math.abs(y - w.floorAt(x + 1, z)) > 0.65 ||
      w.formations.clear(x, z) ||
      Math.hypot(x, z) < 62
    )
      continue;
    const zone = s ? "Coastlands" : w.zone(x, z, y);
    const kinds = inland[zone];
    const kind =
      kinds[
        (slot + Math.floor(w.hash(i - 69, j + 345) * kinds.length)) %
          kinds.length
      ];
    if (
      kind === "drift" &&
      !s &&
      ![0, 1, 2, 3].some(
        (a) =>
          w.floorAt(x + Math.cos(a * 1.57) * 10, z + Math.sin(a * 1.57) * 10) <
          0,
      )
    )
      continue;
    return { id, x, y, z, zone, start, end, kind };
  }
}
export function signals(w: World, p: Point, time: number) {
  const events: Flare[] = [];
  const a = Math.floor(p.x / 112),
    b = Math.floor(p.z / 112);
  for (let i = a - 1; i <= a + 1; i++)
    for (let j = b - 1; j <= b + 1; j++) {
      const e = schedule(w, i, j, time);
      if (e && range(p, e) < 58) events.push(e);
    }
  return events.sort((a, b) => range(a, p) - range(b, p)).slice(0, 2);
}
export const falling = (e: Flare, time: number) =>
  e.kind === "meteor" && time < e.start + 0.22;
export function collect(
  e: Flare,
  l: Survival,
  p: Point,
  time: number,
  c: Changes,
) {
  if (
    !l.hp ||
    range(p, e) > 3.4 ||
    time < e.start ||
    time >= e.end ||
    c[e.id] ||
    falling(e, time)
  )
    return "";
  let loot: Stacks = {};
  switch (e.kind) {
    case "meteor":
      if (!l.gear.pick) return "Equip a pick";
      loot = { starOre: 1, iron: l.gear.pick === "steelpick" ? 3 : 1 };
      break;
    case "bloom":
      loot = { leaf: 3, cap: 2, mirePearl: 1 };
      break;
    case "drift":
      loot = { willow: 2, pitch: 1, cord: 1 };
      fragment(c, e.id);
      break;
    case "migration":
      loot = { fiber: 3, fur: 1 };
      break;
    case "echo":
      fragment(c, e.id);
      loot = { votive: 1 };
      break;
    case "elite":
      grant(l, "focus", 90);
      break;
    case "veil":
      grant(l, "endurance", 120);
      break;
  }
  give(l, loot);
  c[e.id] = Number.MAX_SAFE_INTEGER;
  return (
    Object.keys(loot)
      .map((id) => items[id as Item].name + " ×" + loot[id as Item])
      .join(" · ") ||
    (e.kind === "elite" ? "Sure hands · 90s" : "Steady breath · 120s")
  );
}
