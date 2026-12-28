import assert from "node:assert/strict";
import { generate, biomes } from "./world.ts";
import { floraWindow } from "./flora.ts";
import { resourceWindow } from "./resources.ts";
import { obstacles } from "./obstacles.ts";
import { encounters, creature } from "./encounters.ts";
import {
  begin,
  advance,
  requirementFor,
  catchSpot,
  shoals,
  yieldFor,
} from "./activities.ts";
import {
  restore,
  craft,
  fit,
  give,
  near,
  use,
  info,
  items,
  recipes,
  endure,
  repair,
  repairCost,
} from "./provisions.ts";
import {
  ammunition,
  bowStats,
  serviceLife,
  remaining,
  wear,
  quiver,
  grant,
  fittings,
} from "./equipment.ts";
import {
  build,
  demolish,
  tend,
  crops,
  habitat,
  cropYield,
} from "./settlement.ts";
import { readWorld, exportWorld } from "./backups.ts";
import { implement, workstation } from "./fieldArt.ts";
const quiet = {
  zone: "Meadows",
  rain: 0,
  night: false,
  swimming: false,
  sheltered: false,
  fire: false,
  busy: false,
  moving: false,
};
const byProduct = (id) => recipes.find((r) => r.out === id);
const file = (life, seed) => ({
  seed,
  x: 0,
  z: 0,
  yaw: 0,
  hour: 9,
  changes: {},
  seen: [],
  pins: [],
  life,
});
const roundtrip = (l, seed = 732) => readWorld(exportWorld(file(l, seed))).life;
// Economy proof. Warp between actual outdoor interaction positions, simulating
// rests. All items here must come from harvesting, encounters or transactions.
function expedition(seed) {
  const world = generate(seed),
    life = restore(),
    changes = {},
    nodes = [],
    sites = new Map(),
    banks = new Map();
  const at = (x, z) => ({ x, z, y: world.floorAt(x, z) });
  const camp = at(0, 0),
    field = floraWindow(world),
    geo = obstacles(world, life, changes);
  for (let i = -4; i < 4; i++)
    for (let j = -4; j < 4; j++) nodes.push(...world.populate(i, j));
  geo.index(nodes);
  function dry(p) {
    return (
      p.y >= world.surfaceAt(p.x, p.z) + 0.1 &&
      !geo.blocked(p.x, p.y, p.z, true) &&
      !world.history.clear(p.x, p.z) &&
      !world.formations.clear(p.x, p.z)
    );
  }
  for (let i = -15; i <= 15; i += 5)
    for (let j = -15; j <= 15; j += 5) {
      const win = resourceWindow(nodes, field(i, j, changes), i * 8, j * 8);
      for (const t of win.nearby(at(i * 8, j * 8), 32, changes)) {
        const list = sites.get(t.label) ?? [];
        if (list.length > 24 || list.some((s) => s.t.id === t.id)) continue;
        for (let k = 0; k < 8; k++) {
          const p = at(
            t.x + Math.sin(k * 0.785) * 1.8,
            t.z + Math.cos(k * 0.785) * 1.8,
          );
          if (
            !dry(p) ||
            !win.nearby(p, 2.95, changes).includes(t) ||
            geo.obscured(p, t, false, t.id)
          )
            continue;
          list.push({ p, t });
          sites.set(t.label, list);
          break;
        }
      }
    }
  const wolves = [];
  for (let i = -7; i <= 6; i++)
    for (let j = -7; j <= 6; j++) {
      const animal = creature(world, i, j, geo.blocked);
      if (animal?.wolf) wolves.push(animal);
    }
  for (let x = -134; x <= 134 && banks.size < 5; x += 2)
    for (let z = -134; z <= 134; z += 2) {
      const p = at(x, z),
        zone = world.zone(x, z, p.y);
      if (
        banks.has(zone) ||
        !dry(p) ||
        p.y - world.surfaceAt(x, z) > 2.6 ||
        wolves.some((c) => Math.hypot(x - c.x, z - c.z) < 15)
      )
        continue;
      for (const yaw of [0, Math.PI, Math.PI / 2, -Math.PI / 2]) {
        const t = catchSpot(world, p, yaw, changes, geo.impact);
        if (t && ![...banks.values()].some((b) => b.t.id === t.id)) {
          banks.set(zone, { t, p });
          break;
        }
      }
    }
  assert.deepEqual(new Set(banks.keys()), new Set(Object.keys(biomes)));
  const done = new Set(),
    labels = [];
  function gather(label, source = sites.get(label)?.pop()) {
    assert(source, seed + " missing " + label);
    const { t, p } = source;
    assert(!changes[t.id]);
    if (life.energy < 20) endure(life, 7, quiet);
    const job = begin(t, life, p, 0.5);
    assert(job, label + " " + requirementFor(t, life));
    const result = advance(
      job,
      job.duration + 0.01,
      life,
      p,
      changes,
      true,
      t.tag === "water",
    );
    assert.match(result, /×/);
    labels.push(label);
  }
  function make(id, n = 1) {
    const r = byProduct(id);
    for (let j = 0; j < n; j++) {
      assert(
        craft(life, r, camp, true),
        seed + " cannot craft " + id + " " + JSON.stringify(life.bag),
      );
      done.add(r);
    }
  }
  // Collect just enough common stock to establish the four permanent stations.
  for (let i = 0; i < 6; i++) gather("Field oak");
  for (const name of [
    "Quartz",
    "Quartz",
    "Bog iron",
    "Bog iron",
    "Bog iron",
    "Copper",
    "Copper",
  ])
    gather(name);
  const stations = ["bench", "forge", "still", "fire"];
  for (let r = 0; r <= 12; r++) {
    Object.assign(
      camp,
      at(r % 2 ? -Math.ceil(r / 2) : Math.ceil(r / 2), Math.floor(r / 3)),
    );
    if (!dry(camp)) continue;
    for (const kind of stations) {
      for (let x = -3; x <= 3 && !near(life, camp, kind); x++)
        for (let z = -3; z <= 3; z++) {
          if (Math.hypot(x, z) > 3.6 || Math.hypot(x, z) < 1.6) continue;
          const result = build(
            life,
            world,
            changes,
            nodes,
            camp,
            { x: x + camp.x, z: z + camp.z },
            kind,
            "timber",
            0,
          );
          if (!result.reason) break;
        }
      if (!near(life, camp, kind)) break;
    }
    if (stations.every((kind) => near(life, camp, kind))) break;
    for (const q of [...(life.home?.pieces ?? [])]) assert(!demolish(life, q));
  }
  assert(
    stations.every((kind) => near(life, camp, kind)),
    seed + " camp",
  );
  for (const label of ["Amethyst", "Magnetite", "Dwarf spruce", "Oak"]) {
    const s = sites.get(label)?.[0];
    assert(s, seed + " missing " + label);
    assert(!begin(s.t, life, s.p, 0.3));
  }
  make("ingot", 3);
  make("steelaxe");
  make("steelpick");
  for (const label of [
    "Oak",
    "Fir",
    "Willow",
    "Willow",
    "Willow",
    "Shore pine",
    "Dwarf spruce",
    "Dwarf spruce",
    "Field oak",
    "Windfall",
    "Resin tangle",
    "Copper",
    "Iron",
    "Magnetite",
    "Bog iron",
    "Copper",
    "Quartz",
    "Salt",
    "Amethyst",
  ])
    gather(label);
  for (const label of [
    "Honey morel",
    "Copper cap",
    "Blackberry",
    "Bilberry",
    "Field poppy",
    "Water iris",
    "Golden saxifrage",
    "Scallop shell",
    "Sea holly",
    "Cotton sedge",
    "Cattail",
    "Buttercup",
    "Bluebell",
    "Edelweiss",
    "Sea thrift",
  ])
    gather(label);
  assert(life.effects?.poison);
  make("charcoal");
  make("antidote");
  assert(use(life, "antidote") && !life.effects.poison);
  for (const name of [
    "Bog iron",
    "Magnetite",
    "Iron",
    "Copper",
    "Copper",
    "Quartz",
    "Salt",
    "Windfall",
    "Windfall",
    "Resin tangle",
    "Resin tangle",
    "Resin tangle",
    "Resin tangle",
    "Resin tangle",
    "Shore pine",
    "Fir",
    "Dwarf spruce",
    "Copper cap",
    "Cotton sedge",
    "Cotton sedge",
    "Buttercup",
    "Bluebell",
    "Sea thrift",
  ])
    gather(name);
  make("copperBar", 6);
  make("bronze", 5);
  for (const id of [
    "Iron",
    "Quartz",
    "Windfall",
    "Windfall",
    "Cotton sedge",
    "Buttercup",
  ])
    gather(id);
  make("ingot", 12);
  make("sword");
  // A sword brings down a stag in one hit. Use seeded wildlife and actual drops.
  let hides = 0;
  for (let i = -5; i < 6 && hides < 7; i++)
    for (let j = -5; j < 6 && hides < 7; j++) {
      const beast = creature(world, i, j, geo.blocked);
      if (!beast || beast.wolf) continue;
      const p = at(beast.x, beast.z + 1.4);
      if (!dry(p) || geo.obscured(p, beast)) continue;
      if (life.energy < 20) endure(life, 7, quiet);
      const hunt = encounters(
        world,
        life,
        changes,
        () => {},
        () => {},
      );
      hunt.step(p, 0, false, false, nodes);
      if (hunt.target(p, 0, false)?.id !== beast.id) continue;
      hunt.strike(p, 0);
      assert(changes[beast.id]);
      hides++;
    }
  assert.equal(life.bag.hide, 7);
  assert(repair(life, "sword", camp, true));
  for (const [station, id] of Object.entries(fittings)) {
    make(id);
    assert(fit(life, id, camp, true));
    assert(life.home.pieces.find((q) => q.kind === station).fitted);
  }
  make("carbonSteel");
  make("bait");
  assert(use(life, "bait"));
  for (const [zone, source] of banks) {
    gather(zone, source);
    assert(life.bag[shoals[zone].id]);
  }
  assert(use(life, "bait"));
  for (let i = 0; i < 6; i++) {
    let found = false;
    for (let x = -90; x < 90 && !found; x += 3)
      for (let z = -90; z < 90 && !found; z += 3) {
        const p = at(x, z);
        if (!dry(p)) continue;
        const t = catchSpot(world, p, 0, changes, geo.impact);
        if (t) {
          gather("common", { t, p });
          found = true;
        }
      }
    assert(found);
  }
  make("fishOil", 2);
  for (const r of recipes) if (!done.has(r)) make(r.out);
  assert.equal(done.size, recipes.length);
  assert.deepEqual(roundtrip(life, seed), life);
  for (const q of [...life.home.pieces]) {
    assert.equal(demolish(life, q), "");
    if (q.fitted) assert(life.bag[fittings[q.kind]]);
  }
  console.log(
    "Starter expedition",
    seed,
    done.size,
    "recipes",
    labels.length,
    "harvests",
    hides,
    "hunts",
    Object.fromEntries([...banks].map(([k, { p }]) => [k, [p.x, p.z]])),
  );
}
for (const seed of [732, 31, -505]) expedition(seed);

// Compare like-for-like loadouts, including the actual strike and bite paths.
const pos = { x: 40, y: 1, z: 0 };
const flat = {
  ...generate(732),
  floorAt: () => 1,
  surfaceAt: () => 0,
  history: { clear: () => false, avoid: () => {} },
  formations: { clear: () => false, opening: () => false },
};
const site = (tag, label) => ({
  ...pos,
  tag,
  label,
  region: "Woodland",
  id: "0,0:4",
  timer: tag === "wood" ? "tree" : "mineral",
});
const ore = site("ore", "Copper"),
  gem = site("crystal", "Amethyst"),
  oak = site("wood", "Oak");
const iron = restore(),
  bronze = restore();
function equip(l, id) {
  give(l, { [id]: 1 });
  assert(use(l, id));
}
equip(iron, "steelaxe");
equip(iron, "steelpick");
equip(bronze, "bronzeAxe");
equip(bronze, "bronzePick");
assert(yieldFor(gem, bronze).crystal > yieldFor(gem, iron).crystal);
assert(yieldFor(ore, iron).copper > yieldFor(ore, bronze).copper);
assert(yieldFor(oak, iron).log > yieldFor(oak, bronze).log);
assert(yieldFor(oak, bronze).oakHeart > yieldFor(oak, iron).oakHeart);
assert(begin(oak, iron, pos, 0).duration < begin(oak, bronze, pos, 0).duration);
assert(bronze.energy > iron.energy);
const first = begin(gem, bronze, pos, 0);
assert.equal(advance(first, 2, bronze, pos, {}, false), "Interrupted");
assert(!bronze.wear);
assert(
  advance(begin(gem, bronze, pos, 0), 2, bronze, pos, {}, true).includes(
    "Amethyst",
  ),
);
assert.equal(bronze.wear.bronzePick, 1);
for (const [id, max] of Object.entries(serviceLife)) {
  const l = restore(),
    slot = info(id).slot;
  equip(l, id);
  for (let i = 1; i < max; i++) assert(!wear(l, id));
  assert.equal(remaining(l, id), 1);
  assert(wear(l, id));
  assert.notEqual(l.gear[slot], id);
  assert(!use(l, id));
  assert.deepEqual(roundtrip(l), l);
  give(l, { [repairCost(id)]: 1 });
  assert(!repair(l, id, pos, true));
  l.stations.forge = pos;
  assert(!repair(l, id, pos, false));
  assert(repair(l, id, pos, true) && use(l, id));
  assert(!l.bag[repairCost(id)]);
  assert(!repair(l, id, pos, true));
  assert.equal(remaining(l, id), max);
}
for (const weapon of ["bow", "longbow", "recurve"])
  for (const ammo of ammunition) {
    const l = restore();
    equip(l, weapon);
    give(l, Object.fromEntries(ammunition.map((k) => [k, 2])));
    assert(use(l, ammo));
    assert.equal(quiver(l), ammo);
    assert.deepEqual(roundtrip(l), l);
    const e = encounters(
      flat,
      l,
      {},
      () => {},
      () => {},
    );
    const stats = bowStats(weapon, ammo);
    assert.equal(e.strike(pos, 0), 0);
    assert.equal(e.arrows[0].damage, stats.damage);
    assert.equal(l.energy, 100 - stats.energy);
    assert.equal(l.bag[ammo], 1);
    assert.equal(e.cooldown, stats.delay);
  }
assert(bowStats("longbow").range > bowStats("bow").range);
assert(bowStats("recurve").delay < bowStats("bow").delay);
assert(bowStats("bow", "bodkin").damage > bowStats("bow", "arrow").damage);
assert(bowStats("bow", "shellArrow").energy < bowStats("bow", "arrow").energy);
for (const [coat, guard, damage] of [
  ["scale", false, 9],
  ["scale", true, 5],
  ["mail", true, 3],
]) {
  const l = restore();
  equip(l, coat);
  if (guard) {
    give(l, { barkskin: 1 });
    assert(use(l, "barkskin"));
  }
  const battle = encounters(
    flat,
    l,
    {},
    () => {},
    () => {},
  );
  battle.step(pos, 0, false, false, []);
  battle.herd.clear();
  const wolf = {
    ...creature(flat, 1, -1),
    ...pos,
    z: -1,
    wolf: true,
    species: "wolf",
    elite: false,
    home: pos,
    windup: 0.01,
  };
  battle.herd.set("wolf", wolf);
  battle.step(pos, 0.05, false, false, []);
  assert.equal(l.hp, 100 - damage);
  assert.equal(l.wear[coat], 1);
}
for (const [region, { id, best }] of Object.entries(shoals)) {
  const t = {
    ...pos,
    id: "shoal:1,1",
    region,
    tag: "water",
    label: "Fishing spot",
  };
  const peak = { rain: 1, night: best === "night" },
    slow = { rain: 0, night: best === "day" };
  const l = restore();
  give(l, { bait: 2 });
  assert(use(l, "bait"));
  const missed = begin(t, l, pos, 0.8, slow);
  assert.equal(advance(missed, 0.1, l, pos, {}, true, true), "Too soon");
  assert.equal(l.bag.bait, 1);
  const success = begin(t, l, pos, 0.8, peak);
  assert(success.duration < missed.duration);
  assert.equal(success.loot[id], 2);
  advance(success, success.duration + 0.1, l, pos, {}, true, true);
  assert.equal(l.bag[id], 2);
  assert(!l.bag.bait);
  assert.equal(yieldFor(t, l).fish, 1);
  equip(l, "spinner");
  assert.equal(yieldFor(t, l, slow)[id], 1);
  const quick = begin(t, l, pos, 0.2, peak);
  equip(l, "reel");
  assert.equal(yieldFor(t, l).fish, 2);
  assert(quick.window < begin(t, l, pos, 0.2).window);
}
for (const [id, native] of Object.entries(habitat)) {
  const l = restore(),
    q = { ...pos, mat: "timber", id: 1, dir: 0, kind: "plot" };
  l.home = { serial: 1, pieces: [q] };
  give(l, { [id]: 1 });
  assert(tend(l, q, id, 1000, native));
  assert.equal(cropYield(q), crops[id].yield + 1);
  assert.deepEqual(roundtrip(l), l);
  assert(tend(l, q, id, 400000, native));
  assert.equal(l.bag[id], crops[id].yield + 1);
  assert(!l.effects?.poison && !q.native);
}
const buff = restore(),
  base = restore();
give(buff, { antidote: 1, ward: 2, bake: 1, parcel: 1, focus: 1 });
grant(buff, "poison", 40);
endure(buff, 10, quiet);
assert(buff.hp < 100);
assert(use(buff, "antidote"));
grant(buff, "poison", 40);
assert(!buff.effects.poison);
for (const id of ["ward", "bake", "parcel", "focus"]) assert(use(buff, id));
assert(!use(buff, "ward"));
assert.equal(buff.bag.ward, 1);
assert(begin(ore, buff, pos, 0).duration < begin(ore, base, pos, 0).duration);
buff.energy = base.energy = 0;
buff.food = base.food = 70;
const cold = { ...quiet, night: true, zone: "Mountains", rain: 1 };
endure(buff, 3, cold);
endure(base, 3, cold);
assert(
  !buff.chill &&
    base.chill > 0 &&
    buff.food > base.food &&
    buff.energy > base.energy,
);
assert.deepEqual(roundtrip(buff), buff);
for (let i = 0; i < 301; i++) endure(buff, 1, quiet);
assert(!buff.effects);
for (const bad of [
  { wear: { rod: 1 } },
  { wear: { sword: 99 } },
  { effects: { guard: 1e6 } },
  { effects: { invincible: 1 } },
  { ammo: "iron" },
  { baited: 1 },
]) {
  assert.throws(() => roundtrip({ ...base, ...bad }));
}
for (const g of [
  implement("bronzePick"),
  implement("bronzeAxe"),
  implement("spinner"),
  implement("recurve"),
  ...Object.keys(fittings).map((k) => workstation(k, true)),
]) {
  assert(g.attributes.position.array.every(Number.isFinite));
  g.dispose();
}
console.log(
  "Tool tradeoffs, repair, twelve bow and arrow combinations, bites, five fisheries, native cultivation, temporary effects and save checks passed",
);
