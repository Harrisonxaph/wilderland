// Use the same definitions as the pack and crafting transactions.
import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { items, recipes as standard, repairCost } from "./provisions.ts";
import { relicPlans } from "./provisions.ts";
const recipes = [...standard, ...relicPlans];
import { ammunition, bowStats, fittings, serviceLife } from "./equipment.ts";
import { fixtureCost, furnishings, processes } from "./homestead.ts";
import { niches } from "./calendar.ts";
import { parts, cost, crops, habitat } from "./settlement.ts";
import { shoals, requirementFor, yieldFor } from "./activities.ts";
const rows = [
  "# Wilderland · Field catalogue",
  "",
  "Generated from the game definitions by `node catalogue.mjs`. See [release verification](RELEASE7.md) and [the profession guide](PHASE4.md) for routes, mechanics and verification.",
  "",
];
function table(title, columns, lines) {
  rows.push("## " + title, "");
  const row = (cells) => "| " + cells.join(" | ") + " |";
  rows.push(row(columns), row(columns.map(() => "---")), ...lines.map(row), "");
}
const name = (id) => items[id].name;
const stock = (bag) =>
  Object.entries(bag)
    .map(([id, n]) => n + " × " + name(id))
    .join(", ");
for (const [title, slot, labels] of [
  [
    "Mining",
    "pick",
    [
      "Quartz",
      "Copper",
      "Salt",
      "Bog iron",
      "Iron",
      "Magnetite",
      "Amethyst",
      "Mixed seam",
      "Shellstone",
    ],
  ],
  [
    "Woodcutting",
    "axe",
    [
      "Field oak",
      "Oak",
      "Fir",
      "Willow",
      "Shore pine",
      "Dwarf spruce",
      "Windfall",
      "Resin tangle",
    ],
  ],
]) {
  table(
    title,
    ["Source", "Starter", "Iron", "Bronze"],
    labels.map((label) => {
      const t = {
        label,
        tag: slot === "axe" ? "wood" : label === "Amethyst" ? "crystal" : "ore",
      };
      return [
        label,
        ...[
          slot,
          slot === "axe" ? "steelaxe" : "steelpick",
          slot === "axe" ? "bronzeAxe" : "bronzePick",
        ].map((id) => {
          const l = { gear: { [slot]: id } };
          return requirementFor(t, l)
            ? "Metal required"
            : stock(yieldFor(t, l));
        }),
      ];
    }),
  );
}
table(
  "Fishing",
  ["Bank", "Regional fish", "Best conditions"],
  Object.entries(shoals).map(([area, { id, best }]) => [area, name(id), best]),
);
rows.push(
  "Select a tied fly in Inventory while the fly rod is equipped to catch any one of these species at any fishable bank. The native bonus applies to bait and spinners.",
  "",
);
table(
  "Garden",
  ["Plant one", "Real minutes", "Base yield", "One extra in"],
  Object.entries(crops).map(([id, c]) => [
    c.name,
    c.minutes,
    c.yield,
    habitat[id] ?? "—",
  ]),
);
table(
  "Equipment maintenance",
  ["Gear", "Uses", "Repair at forge"],
  Object.entries(serviceLife).map(([id, n]) => [
    name(id),
    n,
    "1 × " + name(repairCost(id)),
  ]),
);
table(
  "Bow combinations",
  ["Bow", "Arrow", "Damage", "Stamina", "Range (m)", "Delay (s)"],
  ["bow", "longbow", "recurve"].flatMap((id) =>
    ammunition.map((ammo) => {
      const a = bowStats(id, ammo);
      return [name(id), name(ammo), a.damage, a.energy, a.range, a.delay];
    }),
  ),
);
rows.push(
  "## All " + recipes.length + " recipes",
  "",
  "Recovered designs appear with their rare ingredient or finished item. See the [keeper guide](PHASE6.md) for sources. Station recipes make portable equipment. Building the permanent version uses the same inputs. A plus sign in the station column indicates a fitted upgrade.",
  "",
);
for (const craft of new Set(recipes.map((r) => r.craft))) {
  table(
    craft + " recipes",
    ["Output", "Ingredients", "Station", "Use"],
    recipes
      .filter((r) => r.craft === craft)
      .map((r) => [
        stock({ [r.out]: r.amount }) +
          (relicPlans.includes(r) ? " (recovered)" : ""),
        stock(r.inputs),
        r.at
          ? name(r.at) + (r.improved ? " + " + name(fittings[r.at]) : "")
          : "By hand",
        items[r.out].hint,
      ]),
  );
}
table(
  "Gathered supplies and starting items",
  ["Item", "Source or property", "Recipe uses"],
  Object.keys(items)
    .filter((id) => !recipes.some((r) => r.out === id))
    .sort((a, b) => name(a).localeCompare(name(b)))
    .map((id) => [
      name(id),
      items[id].hint,
      recipes
        .filter((r) => r.inputs[id])
        .map((r) => name(r.out))
        .join(", ") || "—",
    ]),
);
table(
  "Additional buildings and furnishings",
  ["Piece", "Construction materials"],
  Object.entries(furnishings).map(([k, name]) => [name, stock(fixtureCost[k])]),
);
table(
  "Specialist processes",
  ["Workplace", "Action", "Materials", "Result"],
  Object.entries(processes).flatMap(([k, jobs]) =>
    jobs.map((q) => [furnishings[k], q.name, stock(q.need), stock(q.out)]),
  ),
);
table(
  "Local finds",
  ["Place", "Extra yield"],
  Object.values(niches).map(([name, tag]) => [
    name,
    tag === "water" ? "Fish" : tag,
  ]),
);
import { designs, choices } from "./craftwork.ts";
import { ships } from "./marine.ts";
table(
  "Settlement core",
  ["Piece", "Timber selection", "Stone selection"],
  Object.entries(parts)
    .filter(([id]) => !Object.hasOwn(furnishings, id))
    .map(([id, label]) => [
      label,
      stock(cost(id, "timber")),
      stock(cost(id, "stone")),
    ]),
);
table(
  "Vessels",
  ["Hull", "Durability", "Cargo units", "Base speed (m/s)"],
  Object.entries(ships).map(([id, h]) => [name(id), h.hp, h.slots, h.speed]),
);
rows.push(
  "Cargo reduces speed by up to 12%. A cutter with its sail set gains speed downwind. Rain increases wear, especially under sail. A log restores up to 35 hull points. Each vessel saves its own accumulated wear.",
  "",
);

table(
  "Expedition belt patterns",
  ["Result", "Location", "Materials", "Use"],
  designs.map(({ out, at, n }, i) => [
    (n || 1) + " × " + name(out),
    at ? name(at) : "Hand",
    choices(designs[i]).map(stock).join(" or "),
    items[out].hint,
  ]),
);
const md = rows.join("\n");
if (process.argv.includes("--check"))
  assert.equal(
    readFileSync("CATALOGUE.md", "utf8"),
    md,
    "Regenerate CATALOGUE.md",
  );
else writeFileSync("CATALOGUE.md", md);
