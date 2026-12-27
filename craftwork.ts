import { order, sourceHint, supply } from "./workshop.ts";
import {
  items,
  info,
  type Item,
  type Position,
  type Stacks,
  type Survival,
  type Recipe,
} from "./provisions.ts";
import { choices, designs, type Design } from "./patterns.ts";
export { choices, designs, type Design };
export function patternRecipe(
  plan: Design,
  stock: Stacks,
  batches = 1,
): Recipe {
  const { out, at, n } = plan;
  const inputs =
    choices(plan).find((o) =>
      Object.entries(o).every(
        ([id, q]) => (stock[id as Item] ?? 0) >= q * batches,
      ),
    ) ?? plan.cost;
  return { craft: "Fieldcraft", out, at, inputs, amount: n ?? 1 };
}
export function fabricate(
  l: Survival,
  p: Position,
  i: number,
  storage = false,
  batches = 1,
  equip = true,
  components = false,
) {
  const plan = designs[i];
  if (!plan) return "Unknown pattern";
  const pool = supply(l, p, storage);
  const r = patternRecipe(plan, pool.stock, info(plan.out).slot ? 1 : batches);
  const opt = { chests: storage, components, quantity: batches, equip };
  const reason = order(l, p, true, r, opt, true, pool);
  if (reason && components) {
    for (const inputs of choices(plan))
      if (
        inputs !== r.inputs &&
        !order(l, p, true, { ...r, inputs }, opt, true, pool)
      )
        return "Made " + items[r.out].name;
  }
  return reason || "Made " + items[r.out].name;
}
export function designList(
  l: Survival,
  stock: Stacks = l.bag,
  batches = 1,
  controls = false,
  starred = false,
) {
  return designs
    .map(({ out, cost, at, n }, i) =>
      starred && !l.favourites?.includes(out)
        ? ""
        : `<div><button data-make="${i}"><b>${items[out].name} ${info(out).slot ? "" : "×" + (n ?? 1) * batches}</b> · ${at ? items[at].name : "Hand"}<small>${items[out].hint}</small><small>${choices(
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
                    ((stock[id as Item] ?? 0) <
                    q * (info(out).slot ? 1 : batches)
                      ? " · " + sourceHint(id as Item)
                      : ""),
                )
                .join(" · "),
            )
            .join(
              " <br>or ",
            )}</small></button>${controls ? `<div class="recipeFoot" data-pattern-pin="${out}"><button data-star="${out}" aria-pressed="${!!l.favourites?.includes(out)}" aria-label="Save ${items[out].name}">★</button><button data-pattern="${out}">${l.pattern === out ? "Unpin" : "Pin"}</button></div>` : ""}</div>`,
    )
    .join("");
}
