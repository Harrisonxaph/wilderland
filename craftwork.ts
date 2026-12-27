import {
  distance,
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
  { out: "whistle", cost: { log: 1, flint: 1 } },
  { out: "skinner", cost: { flint: 2, cord: 1 } },
  { out: "optic", cost: { quartz: 2, copperBar: 1 }, at: "bench" },
  { out: "mantle", cost: { leaf: 4, fiber: 2, hide: 1 }, at: "bench" },
  { out: "arrow", cost: { bone: 1, log: 1, feather: 1 }, n: 8 },
  { out: "cord", cost: { sinew: 1 }, n: 2 },
  { out: "fertiliser", cost: { bone: 2 }, n: 3 },
  { out: "bait", cost: { meat: 1 }, n: 3 },
];
export function fabricate(l: Survival, p: Position, i: number) {
  const plan = designs[i];
  if (!plan) return "Unknown pattern";
  const { out, cost, at, n } = plan;
  if (at && !near(l, p, at)) return "Work beside a " + items[at].name;
  if (info(out).slot && l.bag[out]) return "Already owned";
  const input = Object.entries(cost) as [Item, number][];
  for (const [id, need] of input)
    if ((l.bag[id] || 0) < need) return "Need " + items[id].name;
  for (const [id, need] of input) give(l, { [id]: -need });
  give(l, { [out]: n || 1 });
  if (info(out).slot) use(l, out);
  return "Made " + items[out].name;
}
export function designList(l: Survival) {
  return designs
    .map(
      ({ out, cost, at, n }, i) =>
        `<button data-make="${i}"><b>${items[out].name} ${n ? "×" + n : ""}</b> · ${at ? items[at].name : "Hand"}<small>${items[out].hint}</small><small>${Object.entries(
          cost,
        )
          .map(
            ([id, q]) =>
              items[id as Item].name + " " + (l.bag[id as Item] || 0) + "/" + q,
          )
          .join(" · ")}</small></button>`,
    )
    .join("");
}
