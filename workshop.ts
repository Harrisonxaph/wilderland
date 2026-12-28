import {
  craft,
  info,
  recipes,
  fieldPlans,
  requirement,
  items,
  type Recipe,
  type Stacks,
  type Item,
  type Position,
  type Survival,
} from "./provisions.ts";
import { local, canReach } from "./settlement.ts";
export type Options = {
  chests: boolean;
  components: boolean;
  equip?: boolean;
  quantity: number;
};
export function supply(l: Survival, p: Position, enabled: boolean) {
  const sources = [l.bag];
  if (enabled)
    for (const q of local(l.home, p.x, p.z))
      if (
        q.store &&
        q.kind !== "trophy" &&
        q.kind !== "display" &&
        q.kind !== "reliquary" &&
        canReach(l.home, p, q)
      )
        sources.push(q.store);
  const stock: Stacks = {};
  for (const s of sources)
    for (const [key, n] of Object.entries(s)) {
      const k = key as Item;
      stock[k] = (stock[k] ?? 0) + n;
    }
  return { stock, sources };
}
// Plan against a private bag. No chest is debited unless the entire order succeeds.
export function order(
  l: Survival,
  p: Position,
  land: boolean,
  r: Recipe,
  opt: Options,
  commit = false,
  pool = supply(l, p, opt.chests),
) {
  const sim = { ...l, gear: { ...l.gear }, bag: { ...pool.stock } };
  function run(recipe: Recipe, depth = 0): string {
    if (depth > 8) return "Recipe cycle";
    if (opt.components)
      for (const [key, n] of Object.entries(recipe.inputs)) {
        const id = key as Item,
          sub =
            recipes.find((q) => q.out === id) ??
            fieldPlans.find((q) => q.out === id && sim.recovered?.includes(id));
        if (!sub) continue;
        while ((sim.bag[id] ?? 0) < n) {
          const err = run(sub, depth + 1);
          if (err) return items[id].name + " · " + err;
        }
      }
    const reason = requirement(sim, recipe, p, land);
    if (reason) return reason;
    if (!craft(sim, recipe, p, land)) return "Unavailable";
    const amount = sim.bag[recipe.out]!;
    if (!Number.isSafeInteger(amount)) return "Stack full";
    return "";
  }
  if (!Number.isInteger(opt.quantity) || opt.quantity < 1 || opt.quantity > 10)
    return "Invalid quantity";
  const single = info(r.out).slot || info(r.out).station;
  for (let i = 0; i < (single ? 1 : opt.quantity); i++) {
    const error = run(r);
    if (error) return error;
  }
  if (commit) {
    for (const id of new Set([
      ...Object.keys(pool.stock),
      ...Object.keys(sim.bag),
    ]) as Set<Item>) {
      let used = (pool.stock[id] ?? 0) - (sim.bag[id] ?? 0);
      if (used < 0) l.bag[id] = (l.bag[id] ?? 0) - used;
      for (const s of pool.sources) {
        if (used <= 0) break;
        const n = Math.min(used, s[id] ?? 0);
        if (n) {
          s[id]! -= n;
          used -= n;
          if (!s[id]) delete s[id];
        }
      }
    }
    if (opt.equip !== false) Object.assign(l.gear, sim.gear);
    l.recent = sim.recent;
    if (sim.recovered) l.recovered = sim.recovered;
  }
  return "";
}
export const sourceHint = (id: Item) => {
  const r =
    recipes.find((r) => r.out === id) ?? fieldPlans.find((r) => r.out === id);
  if (r) return r.craft + " · " + (r.at ? items[r.at].name : "By hand");
  return (
    (
      {
        argent: "Mine a silver seam · metal picks recover two flakes",
        heartwood: "Chop pale-banded ironbark",
        moonleaf: "Harvest moon sorrel at night or in rain",
        glassfin: "Cast with silver shimmer at night",
        lampSalt: "Read the dials in caves and citadels",
        tideAmber: "Engravings at statues and arches",
        sunFlax: "Meadow halls · offerings and coffers",
        blackYew: "Woodland halls · offerings and coffers",
        starOre: "Mountain halls · offerings and coffers",
        mirePearl: "Marsh halls · offerings and coffers",
        brineGlass: "Coastal halls · offerings and coffers",
        votive: "Shrines, tablets and puzzle stones",
        emberCore: "Defeat any keeper",
        apple: "Berry bushes and orchards",
        root: "Wildflowers and gardens",
        honey: "Poppies and beehives",
        log: "Trees or fallen timber",
        leaf: "Wildflowers",
        stone: "Any deposit",
        copper: "Green mixed seams",
        tin: "Mixed seams and bog iron",
        iron: "Rust-coloured rock",
        salt: "Shellstone on damp ground",
        quartz: "Pale shellstone",
        shell: "Shellstone and beaches",
        crystal: "Shellstone with a metal pick",
        pitch: "Resin tangles or pine",
        fiber: "Trees and sedge",
        oakHeart: "Windfalls or oak",
        spruce: "Windfalls and dwarf spruce",
        willow: "Resin tangles and willow",
        berry: "Bramble patches",
        cap: "Damp ground or mushroom beds",
      } as Partial<Record<Item, string>>
    )[id] ?? items[id].hint
  );
};
