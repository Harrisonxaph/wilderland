import { sourceHint, supply } from "./workshop.ts";
import {
  give,
  items,
  near,
  use,
  info,
  type Item,
  type Position,
  type Stacks,
  type Station,
  type Survival,
} from "./provisions.ts";
export type Design = { out: Item; cost: Stacks; at?: Station; n?: number };
export const designs: Design[] = [
  { out: "snare", cost: { fiber: 3, log: 1 } },
  { out: "bandage", cost: { leaf: 2, fiber: 2 } },
  { out: "whistle", cost: { log: 1, flint: 1 } },
  { out: "skinner", cost: { flint: 2, cord: 1 } },
  { out: "optic", cost: { quartz: 2, copperBar: 1 }, at: "bench" },
  { out: "mantle", cost: { leaf: 4, fiber: 2, hide: 1 }, at: "bench" },
  { out: "arrow", cost: { bone: 1, log: 1, feather: 1 }, n: 8 },
  { out: "cord", cost: { sinew: 1 }, n: 2 },
  { out: "fertiliser", cost: { bone: 2 }, n: 3 },
  { out: "bait", cost: { meat: 1 }, n: 3 },
  { out: "greaves", cost: { bronze: 1, hide: 1 }, at: "forge" },
  { out: "wraps", cost: { fiber: 4 } },
  { out: "helm", cost: { ingot: 1, hide: 1 }, at: "forge" },
  { out: "gauntlet", cost: { ingot: 1, fiber: 1 }, at: "forge" },
  { out: "bracer", cost: { hide: 1, cord: 1 }, at: "bench" },
  { out: "furCape", cost: { fur: 1, horn: 1, fiber: 1 }, at: "bench" },
  { out: "shellCape", cost: { scutes: 1, shell: 2 }, at: "bench" },
  { out: "charm", cost: { tooth: 1, cord: 1 } },
  { out: "loop", cost: { copperBar: 1, feather: 1 }, at: "forge" },
  { out: "signet", cost: { bronze: 1, quartz: 1 }, at: "forge" },
  { out: "steelBit", cost: { carbonSteel: 1, whetstone: 1 }, at: "forge" },
  { out: "hookBit", cost: { tusk: 1, flint: 1 }, at: "bench" },
  { out: "ironGuard", cost: { claw: 1, copperBar: 1 }, at: "forge" },
  { out: "boneGuard", cost: { bone: 2, flint: 1 }, at: "bench" },
  { out: "willowGrip", cost: { willow: 1, cord: 1 }, at: "bench" },
  { out: "oakGrip", cost: { oakHeart: 1, cord: 1 }, at: "bench" },
  { out: "resinOil", cost: { pitch: 1, oil: 1 }, at: "still" },
  { out: "biteOil", cost: { venom: 1, fishOil: 1 }, at: "still" },
];
// Heavier substitutes can be gathered locally even outside a species' range.
const substitutes: Partial<Record<Item, Stacks>> = {
  furCape: { hide: 2, fiber: 3 },
  shellCape: { shell: 4, pitch: 1 },
  hookBit: { bone: 2, flint: 1 },
  ironGuard: { bone: 2, copperBar: 1 },
  biteOil: { iris: 1, pitch: 1, fishOil: 1 },
  charm: { bone: 2, cord: 1 },
  loop: { copperBar: 1, quartz: 2 },
  arrow: { bone: 1, log: 1, fiber: 2 },
};
export function choices(plan: Design) {
  const other = substitutes[plan.out];
  return other ? [plan.cost, other] : [plan.cost];
}
export function fabricate(
  l: Survival,
  p: Position,
  i: number,
  storage = false,
  batches = 1,
  equip = true,
) {
  const plan = designs[i];
  if (!plan) return "Unknown pattern";
  const { out, at, n } = plan;
  if (at && !near(l, p, at)) return "Work beside a " + items[at].name;
  if (info(out).slot && l.bag[out]) return "Already owned";
  if (!Number.isSafeInteger(batches) || batches < 1 || batches > 10)
    return "Invalid quantity";
  if (info(out).slot) batches = 1;
  const pool = supply(l, p, storage);
  const cost =
    choices(plan).find((o) =>
      Object.entries(o).every(
        ([id, n]) => (pool.stock[id as Item] ?? 0) >= n * batches,
      ),
    ) ?? plan.cost;
  const input = Object.entries(cost).map(([id, q]) => [id, q * batches]) as [
    Item,
    number,
  ][];
  for (const [id, need] of input)
    if ((pool.stock[id] || 0) < need) return "Need " + items[id].name;
  for (const [id, need] of input) {
    let left = need;
    for (const bag of pool.sources) {
      const count = bag[id] || 0;
      if (!count) continue;
      const n = Math.min(left, count);
      if (n === count) delete bag[id];
      else bag[id] = count - n;
      left -= n;
      if (!left) break;
    }
  }
  give(l, { [out]: (n || 1) * batches });
  if (equip && info(out).slot) use(l, out);
  return "Made " + items[out].name;
}
export function designList(l: Survival, stock: Stacks = l.bag, batches = 1) {
  return designs
    .map(
      ({ out, cost, at, n }, i) =>
        `<button data-make="${i}"><b>${items[out].name} ${info(out).slot ? "" : "×" + (n ?? 1) * batches}</b> · ${at ? items[at].name : "Hand"}<small>${items[out].hint}</small><small>${choices(
          designs[i],
        )
          .map((material) =>
            Object.entries(material)
              .map(
                ([id, q]) =>
                  items[id as Item].name +
                  " " +
                  (stock[id as Item] || 0) +
                  "/" +
                  q * (info(out).slot ? 1 : batches) +
                  ((stock[id as Item] ?? 0) < q * (info(out).slot ? 1 : batches)
                    ? " · " + sourceHint(id as Item)
                    : ""),
              )
              .join(" · "),
          )
          .join(" <br>or ")}</small></button>`,
    )
    .join("");
}
