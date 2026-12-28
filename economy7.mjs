import assert from "node:assert/strict";
import { recipeBook as recipes, items, repairCost } from "./provisions.ts";
import { designs, choices } from "./patterns.ts";
import { processes, fixtureCost, heritage } from "./homestead.ts";
import { cost, parts } from "./settlement.ts";
import { fittings, serviceLife } from "./equipment.ts";
const steps = Object.values(processes).flat(),
  builds = Object.keys(parts).flatMap((k) =>
    ["timber", "stone"].map((m) => cost(k, m)),
  );
const bills = [
  ...recipes.map((q) => q.inputs),
  ...designs.flatMap(choices),
  ...steps.map((s) => s.need),
  ...Object.values(fixtureCost),
  ...builds,
];
// External sources are contracts, not free items. The expeditions and content
// suites independently exercise actual harvest, fight, find and grow paths.
const ready = new Set(
  (
    "knife pick axe rod bread apple log fiber flint clay " +
    "argent bass berry blackYew bone brineGlass cap char claw copper crystal dace eel emberCore feather fish frostleaf fur glassfin heartwood holly horn iris iron lampSalt leaf meat mirePearl moonleaf morel oakHeart pitch poppy quartz root salt scutes shell sinew spruce starOre stone sunFlax tideAmber tin tooth trout tusk venom votive willow"
  ).split(" "),
);
const available = (b) => Object.keys(b).every((k) => ready.has(k));
const can = (r) =>
  (!r.at || ready.has(r.at)) && (!r.improved || ready.has(fittings[r.at]));
for (const bill of bills.concat(steps.map((p) => p.out)))
  for (const [id, n] of Object.entries(bill))
    assert(Object.hasOwn(items, id) && Number.isSafeInteger(n) && n > 0, id);
const built = new Set();
for (;;) {
  const count = ready.size + built.size;
  for (const r of recipes) if (available(r.inputs) && can(r)) ready.add(r.out);
  for (const d of designs)
    if (can(d) && choices(d).some(available)) ready.add(d.out);
  for (const [fixture, c] of Object.entries(fixtureCost))
    if (available(c)) {
      built.add(fixture);
      if (fixture === "hive") ready.add("honey");
      for (const p of processes[fixture] ?? [])
        if (available(p.need)) for (const k of Object.keys(p.out)) ready.add(k);
    }
  if (count === ready.size + built.size) break;
}
assert.deepEqual(
  [...new Set(bills.flatMap(Object.keys).filter((k) => !ready.has(k)))],
  [],
);
assert.equal(recipes.length, 108);
assert.equal(designs.length, 28);
for (const r of recipes.concat(designs))
  assert(can(r) && ready.has(r.out) && Object.hasOwn(items, r.out), r.out);
for (const k of Object.keys(heritage)) assert(built.has(k));
for (const id of Object.keys(serviceLife))
  assert(ready.has(repairCost(id)) && ready.has("mending"));
console.log(
  "PASS 108 recipes, 28 patterns including alternatives,",
  Object.keys(parts).length,
  "parts,",
  built.size,
  "fixtures,",
  steps.length,
  "workshop processes,",
  Object.keys(serviceLife).length,
  "repairable items",
);
