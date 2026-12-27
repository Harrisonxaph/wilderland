import { local, validHome, type Home } from "./settlement.ts";
import type { Zone } from "./world.ts";

export type Slot = "weapon" | "axe" | "pick" | "coat" | "rod";
export type Station = "fire" | "bench" | "forge" | "still";
export type Position = { x: number; y: number; z: number };
type Definition = {
  name: string;
  icon: string;
  hint: string;
  slot?: Slot;
  use?: [number, number, number];
  station?: Station;
};
function item(
  name: string,
  icon: string,
  hint: string,
  slot?: Slot,
): Definition {
  return { name, icon, hint, slot };
}
function meal(
  name: string,
  icon: string,
  food: number,
  hp: number,
  energy: number,
): Definition {
  return {
    name,
    icon,
    hint: [
      [food, "food"],
      [hp, "health"],
      [energy, "stamina"],
    ]
      .filter(([n]) => n)
      .map(([n, k]) => "+" + n + " " + k)
      .join(" · "),
    use: [food, hp, energy],
  };
}
function kit(name: string, station: Station, hint: string): Definition {
  return { name, station, icon: station, hint };
}
export const items = {
  log: item("Timber", "log", "Cut trees with a hatchet."),
  stone: item("Stone", "rock", "Mine any deposit."),
  quartz: item("Quartz", "gem", "Meadow deposits · alchemy"),
  copper: item("Copper", "ore", "Woodland deposits · crafting"),
  iron: item("Iron ore", "ore", "Mountain or marsh deposits · smelting"),
  salt: item("Sea salt", "gem", "Shore deposits · cooking"),
  crystal: item("Amethyst", "gem", "Mountain outcrops · alchemy"),
  shell: item("Shell", "shell", "Low beaches · arrowheads"),
  leaf: item("Wild herbs", "leaf", "Wildflowers and irises · alchemy"),
  fiber: item("Fibre", "coil", "Cattails, sedge and woodland bark."),
  berry: meal("Berries", "berry", 14, 3, 8),
  cap: item("Copper cap", "cap", "Woodland mushrooms · cook first"),
  fish: item("River fish", "fish", "Reel in a bite from the bank."),
  meat: item("Game meat", "meat", "Hunt deer or wolves · cook first"),
  hide: item("Hide", "hide", "Hunt deer or wolves · tailoring"),
  ingot: item("Iron bar", "bar", "Smelt iron ore with timber."),
  arrow: item("Arrows", "arrow", "Equip a bow to use these."),
  bread: meal("Trail bread", "bread", 32, 10, 12),
  roast: meal("Roast game", "meat", 53, 22, 18),
  grilled: meal("Grilled fish", "fish", 45, 17, 28),
  stew: meal("Woodland stew", "bowl", 58, 26, 24),
  ration: meal("Salted fish", "fish", 64, 24, 32),
  tonic: meal("Healing draught", "flask", 0, 55, 0),
  cordial: meal("Sun cordial", "flask", 0, 8, 82),
  elixir: meal("Mountain elixir", "flask", 0, 80, 70),
  knife: item("Flint knife", "sword", "Quick strikes · 14 damage", "weapon"),
  sword: item("Iron sword", "sword", "Longer reach · 33 damage", "weapon"),
  bow: item("Hunting bow", "bow", "Ranged · 26 damage · uses arrows", "weapon"),
  longbow: item(
    "Ash longbow",
    "bow",
    "Ranged · 44 damage · uses arrows",
    "weapon",
  ),
  coat: item(
    "Hide mantle",
    "hide",
    "Insulates against cold · softens bites",
    "coat",
  ),
  mail: item(
    "Iron brigandine",
    "hide",
    "Lined armour · halves bite damage",
    "coat",
  ),
  axe: item("Flint hatchet", "axe", "Cut timber · 4 per tree", "axe"),
  steelaxe: item("Iron hatchet", "axe", "Faster cuts · 7 per tree", "axe"),
  pick: item("Stone pick", "pick", "Break mineral deposits", "pick"),
  steelpick: item("Iron pick", "pick", "Faster mining · extra ore", "pick"),
  rod: item(
    "Willow rod",
    "rod",
    "Cast towards deep water from dry land.",
    "rod",
  ),
  reel: item("Copper reel", "rod", "Longer bite window · two fish", "rod"),
  fire: kit("Campfire", "fire", "Cook meals and warm up within 4 m."),
  bench: kit("Workbench", "bench", "Make bows, tackle and clothing."),
  forge: kit("Stone forge", "forge", "Smelt iron and forge equipment."),
  still: kit("Herbal still", "still", "Brew herbs into medicine and cordials."),
} satisfies Record<string, Definition>;
export type Item = keyof typeof items;
export const info = (id: Item): Definition => items[id];
export type Stacks = Partial<Record<Item, number>>;
export type Survival = {
  bag: Stacks;
  gear: Partial<Record<Slot, Item>>;
  hp: number;
  food: number;
  energy: number;
  chill: number;
  stations: Partial<Record<Station, Position>>;
  harvests: number;
  home?: Home;
};
const clamp = (n: number) => Math.max(0, Math.min(100, n));
export function restore(raw?: Survival): Survival {
  const life: Survival = {
    bag: { knife: 1, axe: 1, pick: 1, rod: 1, bread: 2 },
    gear: { weapon: "knife", axe: "axe", pick: "pick", rod: "rod" },
    hp: 100,
    energy: 100,
    food: 90,
    chill: 0,
    stations: {},
    harvests: 0,
  };
  if (!raw?.bag) return life;
  if (raw.home && validHome(raw.home)) life.home = structuredClone(raw.home);
  delete life.bag.bread; // Starter rations are granted only once.
  for (const id of Object.keys(items) as Item[]) {
    const n = raw.bag[id],
      slot = info(id).slot;
    if (n && Number.isSafeInteger(n) && n > 0) life.bag[id] = slot ? 1 : n;
    if (slot && raw.gear?.[slot] === id && life.bag[id]) life.gear[slot] = id;
    const station = info(id).station;
    if (station) {
      const p = raw.stations?.[station];
      if (p && [p.x, p.y, p.z].every(Number.isFinite)) {
        life.stations[station] = { x: p.x, y: p.y, z: p.z };
        delete life.bag[id];
      } else if (life.bag[id]) life.bag[id] = 1;
    }
  }
  for (const k of ["hp", "food", "energy", "chill"] as const)
    if (Number.isFinite(raw[k])) life[k] = clamp(raw[k]);
  if (Number.isSafeInteger(raw.harvests) && raw.harvests >= 0)
    life.harvests = raw.harvests;
  return life;
}
export function give(l: Survival, stacks: Stacks) {
  for (const [id, n] of Object.entries(stacks) as [Item, number][]) {
    const count = (l.bag[id] ?? 0) + n;
    if (count > 0) l.bag[id] = count;
    else delete l.bag[id];
  }
}
export const distance = (a: Position, b: Position) =>
  Math.hypot(a.x - b.x, a.z - b.z, a.y - b.y);
export type Craft =
  "Fieldcraft" | "Smithing" | "Cooking" | "Alchemy" | "Fletching";
export type Recipe = {
  out: Item;
  inputs: Stacks;
  craft: Craft;
  at?: Station;
  amount: number;
};
function make(
  craft: Craft,
  out: Item,
  inputs: Stacks,
  at?: Station,
  amount = 1,
): Recipe {
  return { craft, out, inputs, at, amount };
}
export const recipes: Recipe[] = [
  make("Fieldcraft", "fire", { log: 2, stone: 2 }),
  make("Fieldcraft", "bench", { log: 4, fiber: 2 }),
  make("Fieldcraft", "forge", { stone: 5, log: 3 }, "bench"),
  make("Fieldcraft", "still", { stone: 2, log: 2, quartz: 1 }, "bench"),
  make("Fieldcraft", "coat", { hide: 2, fiber: 3 }, "bench"),
  make("Fieldcraft", "reel", { copper: 2, fiber: 2, log: 1 }, "bench"),
  make("Cooking", "grilled", { fish: 1 }, "fire"),
  make("Cooking", "roast", { meat: 1 }, "fire"),
  make("Cooking", "stew", { cap: 1, leaf: 2 }, "fire"),
  make("Cooking", "ration", { fish: 1, salt: 1 }, "fire"),
  make("Fletching", "arrow", { log: 1, stone: 1 }, undefined, 8),
  make("Fletching", "arrow", { log: 1, shell: 1 }, undefined, 12),
  make("Fletching", "bow", { log: 3, fiber: 3 }, "bench"),
  make(
    "Fletching",
    "longbow",
    { log: 4, fiber: 4, hide: 1, ingot: 1 },
    "bench",
  ),
  make("Smithing", "ingot", { iron: 2, log: 1 }, "forge"),
  make("Smithing", "sword", { ingot: 2, log: 1 }, "forge"),
  make("Smithing", "steelaxe", { ingot: 1, log: 2 }, "forge"),
  make("Smithing", "steelpick", { ingot: 2, log: 1 }, "forge"),
  make("Smithing", "mail", { ingot: 3, hide: 2 }, "forge"),
  make("Alchemy", "tonic", { leaf: 3, berry: 1 }, "still"),
  make("Alchemy", "cordial", { leaf: 2, quartz: 1 }, "still"),
  make("Alchemy", "elixir", { leaf: 3, crystal: 1 }, "still"),
];
export function near(l: Survival, p: Position, kind: Station) {
  const spot = l.stations[kind];
  return (
    (!!spot && distance(p, spot) <= 4) ||
    local(l.home, p.x, p.z).some((q) => q.kind === kind && distance(p, q) <= 4)
  );
}
export function requirement(
  l: Survival,
  r: Recipe,
  p: Position,
  land: boolean,
) {
  const def = info(r.out);
  if (def.slot && l.bag[r.out]) return "Owned";
  if (def.station && (l.bag[r.out] || l.stations[def.station]))
    return l.stations[def.station] ? "Placed" : "Packed";
  if (r.at && (!land || !near(l, p, r.at)))
    return "Near " + items[r.at].name.toLowerCase();
  if (!land) return "Find dry ground";
  for (const [id, n] of Object.entries(r.inputs) as [Item, number][])
    if ((l.bag[id] ?? 0) < n) return "Need " + items[id].name.toLowerCase();
  return "";
}
export function craft(l: Survival, r: Recipe, p: Position, land: boolean) {
  if (requirement(l, r, p, land)) return false;
  for (const [id, n] of Object.entries(r.inputs)) give(l, { [id]: -n });
  give(l, { [r.out]: r.amount });
  const slot = info(r.out).slot;
  if (slot) l.gear[slot] = r.out;
  return true;
}
export function use(l: Survival, id: Item) {
  if (!l.bag[id]) return false;
  const { slot, use } = info(id);
  if (slot) {
    l.gear[slot] = id;
    return true;
  }
  if (!use) return false;
  const [food, hp, energy] = use;
  if (!(
    (food && l.food < 100) ||
    (hp && l.hp < 100) ||
    (energy && l.energy < 100)
  ))
    return false;
  give(l, { [id]: -1 });
  l.food = clamp(l.food + food);
  l.hp = clamp(l.hp + hp);
  l.energy = clamp(l.energy + energy);
  return true;
}
export function endure(
  l: Survival,
  dt: number,
  env: {
    zone: Zone;
    rain: number;
    night: boolean;
    swimming: boolean;
    sheltered: boolean;
    fire: boolean;
    busy: boolean;
    moving: boolean;
  },
) {
  if (!l.hp) return;
  const cold = env.sheltered
    ? 0
    : (env.zone === "Mountains" ? 1.5 : 0) +
      (env.night ? 0.46 : 0) +
      env.rain * 0.98 +
      (env.swimming ? 0.32 : 0);
  const loss = cold - (l.gear.coat ? 2.45 : 0.83);
  l.chill = clamp(l.chill + dt * (env.fire ? -9 : loss > 0 ? loss : -1.6));
  l.food = clamp(l.food - dt * (env.moving ? 0.21 : 0.115));
  if (!env.busy)
    l.energy = clamp(
      l.energy + dt * (l.food < 15 ? 4 : 13) * (l.chill > 70 ? 0.55 : 1),
    );
  const harm = (l.food <= 0 ? 1 : 0) + (l.chill >= 90 ? 1.8 : 0);
  l.hp = clamp(
    l.hp +
      dt *
        (harm
          ? -harm
          : !env.busy && l.food > 45 && l.chill < 70
            ? env.fire
              ? 1.7
              : 0.34
            : 0),
  );
}
export function revive(l: Survival) {
  l.hp = 85;
  l.food = 54;
  l.energy = 100;
  l.chill = 0;
}
