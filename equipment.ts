// Equipment state is optional on old worlds. Only used metal pieces have wear.
// Durations are remaining simulation seconds, so opening the pack is safe.
import type { Item, Survival } from "./provisions.ts";
export const ranged = (id: Item | undefined) =>
  id === "bow" || id === "longbow" || id === "recurve";
export const ammunition = [
  "arrow",
  "shellArrow",
  "bodkin",
  "rimeArrow",
] as const;
export type Ammo = (typeof ammunition)[number];
export const flies = ["dace", "trout", "char", "eel", "bass"] as const;
export type Fly = (typeof flies)[number];
export const effects = {
  clarity: "Clarity · cheaper casts and shots",
  rime: "Chill varnish",
  savoury: "Game · recovery",
  fresh: "Greens · stamina",
  sea: "Catch · footing",
  emberOil: "Ember edge",
  spineOil: "Spine arrows",
  respite: "Safe return",
  rested: "Well rested",
  hearty: "Second wind",
  light: "Lamplight",
  torchlight: "Torchlight",
  scent: "Fish lure",
  incense: "Trail incense",
  warmth: "Hearth warmth",
  endurance: "Steady breath",
  thrift: "Well fed",
  focus: "Sure hands",
  resistance: "Frost ward",
  guard: "Barkskin",
  immunity: "Sap immunity",
  poison: "Iris sap",
};
export type Effect = keyof typeof effects;
export type TradeState = {
  fly?: Fly;
  pinned?: Item;
  favourites?: Item[];
  ammo?: Ammo;
  baited?: boolean;
  wear?: Partial<Record<Item, number>>;
  effects?: Partial<Record<Effect, number>>;
};
export const fittings = {
  forge: "bellows",
  bench: "jig",
  still: "coilKit",
} as const;
export type Improved = keyof typeof fittings;
export function fitting(id: Item) {
  return (Object.keys(fittings) as Improved[]).find((k) => fittings[k] === id);
}
export const serviceLife: Partial<Record<Item, number>> = {
  steelpick: 36,
  steelaxe: 36,
  bronzePick: 48,
  bronzeAxe: 48,
  paired: 86,
  greatblade: 48,
  sword: 75,
  waraxe: 38,
  mail: 48,
  scale: 56,
};
export const remaining = (l: Survival, id: Item) =>
  (serviceLife[id] ?? Infinity) - (l.wear?.[id] ?? 0);
const fallback = { axe: "axe", pick: "pick", weapon: "knife" } as const;
export function wear(l: Survival, id: Item | undefined) {
  if (!id || !serviceLife[id]) return false;
  (l.wear ??= {})[id] = Math.min(serviceLife[id], (l.wear[id] ?? 0) + 1);
  if (remaining(l, id) > 0) return false;
  for (const slot of ["axe", "pick", "weapon", "coat"] as const)
    if (l.gear[slot] === id) {
      if (slot === "coat") delete l.gear.coat;
      else l.gear[slot] = fallback[slot];
    }
  return true;
}
export function quiver(l: Survival): Ammo | undefined {
  return l.ammo && l.bag[l.ammo] ? l.ammo : ammunition.find((a) => l.bag[a]);
}
export function bowStats(id: Item | undefined, ammo: Ammo | undefined) {
  const [damage, energy, delay, range] =
    id === "longbow"
      ? [44, 19, 0.99, 28]
      : id === "recurve"
        ? [22, 8, 0.49, 17]
        : [26, 12, 0.76, 24];
  return {
    damage:
      damage +
      (ammo === "rimeArrow"
        ? -5
        : ammo === "bodkin"
          ? 10
          : ammo === "shellArrow"
            ? -2
            : 0),
    energy: energy + (ammo === "bodkin" ? 3 : ammo === "shellArrow" ? -3 : 0),
    delay,
    range: range - (ammo === "rimeArrow" ? 3 : ammo === "bodkin" ? 4 : 0),
  };
}
export function grant(l: Survival, key: Effect, seconds: number) {
  if (key === "poison" && (l.effects?.immunity || l.gear.coat === "scale"))
    return;
  const active = (l.effects ??= {});
  if (key === "immunity") delete active.poison;
  active[key] = Math.max(active[key] ?? 0, seconds);
}
export function tickEffects(l: Survival, dt: number) {
  const active = l.effects;
  if (!active) return;
  for (const key of Object.keys(active) as Effect[]) {
    const left = active[key]! - dt;
    if (left <= 0) delete active[key];
    else active[key] = left;
  }
  if (!Object.keys(active).length) delete l.effects;
}
function dictionary(v: unknown) {
  return !!v && typeof v === "object" && !Array.isArray(v);
}
export function validTrades(l: Survival) {
  if (l.baited !== undefined && typeof l.baited !== "boolean") return false;
  if (l.fly !== undefined && (!flies.includes(l.fly) || !l.bag?.flyRod))
    return false;
  if (l.ammo !== undefined && !ammunition.includes(l.ammo)) return false;
  if (
    l.effects !== undefined &&
    (!dictionary(l.effects) ||
      Object.entries(l.effects).some(
        ([k, n]) =>
          !Object.hasOwn(effects, k) ||
          !Number.isFinite(n) ||
          n <= 0 ||
          n > 600,
      ))
  )
    return false;
  if (
    l.wear !== undefined &&
    (!dictionary(l.wear) ||
      Object.entries(l.wear).some(([k, n]) => {
        const id = k as Item;
        return (
          !Object.hasOwn(serviceLife, k) ||
          !l.bag?.[id] ||
          !Number.isSafeInteger(n) ||
          n <= 0 ||
          n > serviceLife[id]! ||
          (n === serviceLife[id] && Object.values(l.gear ?? {}).includes(id))
        );
      }))
  )
    return false;
  return true;
}
