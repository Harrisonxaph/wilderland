import assert from "node:assert/strict";
import { calendar } from "./calendar.ts";
import { farm } from "./living-scene.mjs";
import { generate, disturb, regen } from "./world.ts";
import { structure } from "./buildingArt.ts";
import {
  restore,
  give,
  use,
  endure,
  capacity,
  recipes,
  repair,
  craft,
} from "./provisions.ts";
import { begin, advance } from "./activities.ts";
import { readWorld, exportWorld } from "./backups.ts";
import {
  fixtureCost,
  heritage,
  furnishings,
  processes,
  processStock,
  collect,
  produce,
  comfort,
  rest,
  passive,
  crossing,
} from "./homestead.ts";
import {
  build,
  demolish,
  tend,
  cropSeconds,
  cropYield,
  surface,
  obstructs,
  local,
  transfer,
  validHome,
} from "./settlement.ts";
import { supply, order } from "./workshop.ts";

for (let i = 0; i < 16; i++) {
  const a = calendar(i, 23.999999),
    b = calendar(i + 1, 0);
  for (const key of ["summer", "winter", "autumn", "spring"])
    assert(Math.abs(a[key] - b[key]) < 0.00001);
}
assert(calendar(5, 5).solar > calendar(13, 5).solar);
const w = generate(732);
const camp = farm(),
  roundtrip = (s) => readWorld(exportWorld(s));
const { life } = camp;
const find = (k) => life.home.pieces.find((q) => q.kind === k);
assert.deepEqual(roundtrip(camp).life, life);
const p = { x: -17, z: 16.8, y: w.floorAt(-17, 16.8) };
const batch = { quantity: 3, components: true, chests: true },
  bronze = recipes.find((q) => q.out === "bronze");
assert.equal(supply(life, p, true).stock.copper, 6);
for (const options of [
  { ...batch, quantity: 4 },
  { ...batch, chests: false },
  { ...batch, components: false },
  { ...batch, quantity: 0 },
]) {
  const before = structuredClone(life);
  assert(order(life, p, true, bronze, options, true));
  assert.deepEqual(life, before);
}
assert(!order(life, p, true, bronze, batch, true));
assert.equal(life.bag.bronze, 7);
assert.equal(life.bag.copperBar, 1);
assert.deepEqual(find("barrel").store, { copper: 2 });
life.pinned = "bronze";
life.favourites = ["bronze", "tea"];
assert.deepEqual(roundtrip(camp).life, life);
for (const invalid of [
  { pinned: "foo" },
  { favourites: ["bronze", "bronze"] },
  { energy: 125 },
]) {
  assert.throws(() => roundtrip({ ...camp, life: { ...life, ...invalid } }));
}
console.log(
  "Linked storage, batch recipes, atomic rollback, selections and version 1 transfer passed",
);
const glass = find("glass");
assert(glass.watered);
glass.rich = true;
assert.equal(cropYield(glass), 8);
assert.equal(cropSeconds(glass), 144);
assert(!tend(life, glass, "root", 144000));
assert(tend(life, glass, "root", 144001));
assert(!glass.rich && !glass.watered);
for (const id of ["orchard", "hive"]) {
  const q = find(id);
  const list = local(life.home, q.x, q.z);
  const { item, quantity } = produce(q, list, 333000);
  assert(quantity > 1);
  const initial = life.bag[item] ?? 0;
  assert(collect(life, q, list, 333000));
  assert.equal(life.bag[item], initial + quantity);
  assert(!collect(life, q, list, 333001));
}
const score = comfort(life.home.pieces, find("bed"));
assert(score >= 3);
const l = restore();
give(l, { feast: 1, lantern: 1, oil: 1 });
assert(use(l, "feast") && use(l, "lantern"));
assert(!l.bag.oil && l.bag.lantern === 1 && !use(l, "lantern"));
rest(l, score);
assert.equal(l.energy, 125);
assert.deepEqual(roundtrip({ ...camp, life: l }).life, l);
const plain = restore();
const storm = {
  moving: true,
  rain: 1,
  night: true,
  zone: "Mountains",
  swimming: true,
  busy: false,
};
for (const v of [l, plain]) {
  v.hp = 44;
  v.chill = 100;
  v.food = 90;
  v.energy = 0;
  endure(v, 3, storm);
}
assert.equal(l.hp, plain.hp);
assert(l.energy > plain.energy && l.food > plain.food);
endure(l, 358, storm);
assert.equal(capacity(l), 100);
assert(l.energy <= 100);
for (const actions of Object.values(processes))
  for (const step of actions) {
    const x = restore();
    assert(!processStock(x, step));
    give(x, step.need);
    assert(processStock(x, step));
    for (const [id, n] of Object.entries(step.out)) assert.equal(x.bag[id], n);
  }
console.log(
  "All specialist processes, irrigation, fertiliser, orchard, apiary, comfort and weather-safe effects passed",
);
const outdoors = restore();
give(outdoors, { steelaxe: 1, mending: 1, stove: 1, pot: 1, leaf: 4, cap: 2 });
outdoors.wear = { steelaxe: 36 };
assert(!use(outdoors, "steelaxe"));
assert(!repair(outdoors, "steelaxe", p, false));
assert.equal(outdoors.bag.mending, 1);
assert(repair(outdoors, "steelaxe", p, true));
assert(!outdoors.bag.mending && use(outdoors, "steelaxe"));
assert(!repair(outdoors, "steelaxe", p, true));
const stew = recipes.find((r) => r.out === "stew");
assert(use(outdoors, "stove"));
assert(!craft(outdoors, stew, p, false));
assert(craft(outdoors, stew, p, true));
assert.equal(outdoors.bag.stew, 1);
assert(use(outdoors, "pot"));
assert(!craft(outdoors, stew, p, true));
outdoors.stations.fire = p;
assert(craft(outdoors, stew, p, true));
assert.equal(outdoors.bag.stew, 3);
console.log("Field repairs and portable versus hearth cooking passed");
const built = new Set();
for (const kind of Object.keys(furnishings)) {
  const state = restore(),
    stock = fixtureCost[kind];
  give(state, stock);
  const before = structuredClone(state.bag);
  for (let i = 0; i < 4400 && !built.has(kind); i++) {
    const x = (i % 65) - 32,
      z = Math.floor(i / 65) - 32;
    const y = w.floorAt(x, z);
    if (kind === "trap" && y >= w.surfaceAt(x, z)) continue;
    if (crossing(kind) && w.floorAt(x, z + 2) >= w.surfaceAt(x, z + 2))
      continue;
    const hero = { x: x + 2, z: z + 2, y: w.floorAt(x + 2, z + 2) };
    if (hero.y <= w.surfaceAt(hero.x, hero.z)) continue;
    const nodes = w.populate(Math.floor(x / 48), Math.floor(z / 48));
    const result = build(
      state,
      w,
      heritage[kind] === undefined
        ? {}
        : { ["annal:" + heritage[kind]]: Number.MAX_SAFE_INTEGER },
      nodes,
      hero,
      { x, z },
      kind,
      "timber",
      0,
    );
    if (result.reason) continue;
    const q = result.piece;
    built.add(kind);
    assert(validHome(state.home));
    const g = structure(q, true);
    assert(g.attributes.position.count > 0);
    for (const attr of Object.values(g.attributes))
      assert(attr.array.every(Number.isFinite));
    g.dispose();
    if (crossing(kind)) {
      assert(surface(state.home, x, z + 1.98, -1) >= q.y);
      assert(!obstructs(state.home, x, q.y, z, true));
    }
    if (passive(kind)) {
      assert(!collect(state, q, [q], q.since));
      assert(collect(state, q, [q], q.since + 240001));
      delete state.bag[produce(q, [q]).item];
    }
    if (q.store) {
      give(state, { stone: 1 });
      assert(transfer(state, q, "stone", 1));
      assert(demolish(state, q));
      assert(transfer(state, q, "stone", -1));
      give(state, { stone: -1 });
    }
    assert(!demolish(state, q));
    assert.deepEqual(state.bag, before);
  }
  assert(built.has(kind), kind);
}
console.log(
  built.size,
  "new build pieces placed, rendered and reclaimed, including crossings and shallows",
);
const changes = {},
  player = restore(),
  root = "1,2:3";
disturb(changes, root, "tree", 1);
const stump = {
  ...p,
  tag: "wood",
  timer: "tree",
  id: "stump:" + root,
  label: "Stump",
  region: "Woodland",
};
const chop = begin(stump, player, p, 0.5);
assert.match(advance(chop, 2, player, p, changes, true, false, 120000), /×/);
assert.equal(changes[stump.id], changes[root]);
assert.equal(changes[root], regen.tree * 1000 + 1);
assert.equal(player.bag.log, 1);
const fruit = { ...stump, tag: "fruit", label: "Bilberry" };
assert.equal(
  begin(fruit, player, p, 0.5, { season: "Summer", rain: 0, night: false }).loot
    .berry,
  4,
);
const cap = { ...fruit, tag: "fungus", label: "Honey morel" };
assert.equal(
  begin(cap, player, p, 0.5, { season: "Spring", rain: 0.6, night: false }).loot
    .morel,
  3,
);
console.log("Seasons, rain-dependent mushrooms and single stump timers passed");
