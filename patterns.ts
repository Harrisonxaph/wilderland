import type { Item, Station, Stacks } from "./provisions.ts";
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
