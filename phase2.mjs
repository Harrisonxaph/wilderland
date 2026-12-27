import assert from "node:assert/strict";
import { generate, recover } from "./world.ts";
import { resourceWindow } from "./resources.ts";
import { floraWindow } from "./flora.ts";
import { animal, workstation, implement } from "./fieldArt.ts";
import {
  restore,
  give,
  near,
  recipes,
  use,
  craft,
  info,
  endure,
  revive,
} from "./provisions.ts";
import {
  catchSpot,
  begin,
  advance,
  yieldFor,
  deploy,
  pack,
} from "./activities.ts";
import { creature, encounters } from "./encounters.ts";

const world = generate(732),
  ground = (x, z) => ({ x, z, y: world.floorAt(x, z) });
const origin = ground(0, 0),
  nodes = [...world.populate(0, 0), ...world.populate(-1, -1)];
const reload = (l) => restore(JSON.parse(JSON.stringify(l)));
const l = restore();
assert.equal(l.bag.bread, 2);
assert(use(l, "bread"));
assert(!use(l, "bread"));
l.hp = 60;
assert(use(l, "bread"));
assert.deepEqual(reload(l), l);
assert(!use(l, "bread"));
const damaged = restore({
  bag: { rod: 3, arrow: 0.1, iron: -9 },
  gear: { weapon: "bow" },
  stations: { fire: { x: 1, y: null, z: 2 } },
  energy: -2,
  hp: 202,
});
assert.equal(damaged.bag.rod, 1);
assert.deepEqual(damaged.stations, {});
assert.equal(damaged.gear.weapon, "knife");
assert(
  !damaged.bag.arrow &&
    !damaged.bag.iron &&
    damaged.hp === 100 &&
    damaged.energy === 0,
);

const field = floraWindow(world),
  changes = {};
function harvest(p, tag) {
  const a = Math.round(p.x / 8),
    b = Math.round(p.z / 8);
  const win = resourceWindow(nodes, field(a, b, changes), a * 8, b * 8);
  const site = win.nearby(p, 2.95, changes).find((t) => t.tag === tag);
  assert(site, tag);
  const job = begin(site, l, p, 0);
  assert(job);
  assert.equal(advance(job, 0.12, l, p, changes, true), undefined);
  assert(
    advance(job, job.duration, l, p, changes, true, false, 1000).includes("×"),
  );
  assert(!win.nearby(p, 2.95, changes).some((t) => t.id === site.id));
  assert.equal(advance(job, 1, l, p, changes, true), "Interrupted");
  return site;
}
harvest(origin, "herb");
const oak = harvest(ground(8, 20.6), "wood");
const ore = harvest(ground(-6.6, -0.8), "ore");
assert.equal(l.bag.log, 4);
assert.equal(l.bag.stone, 3);
assert.equal(l.bag.leaf, 2);
assert.equal(l.bag.quartz, 2);
assert.equal(changes[oak.id], 7201000);
assert.equal(changes[ore.id], 14401000);
assert.equal(begin(oak, damaged, oak, 0), undefined);
assert.equal(
  advance(begin(oak, l, oak, 0), 4, l, { ...oak, x: oak.x + 1.5 }, {}, true),
  "Interrupted",
);
assert.equal(l.bag.log, 4);
assert.equal(yieldFor(oak, { gear: { axe: "steelaxe" } }).log, 7);
assert.equal(yieldFor(ore, { gear: { pick: "steelpick" } }).quartz, 4);
for (const [label, key] of [
  ["Bog iron", "iron"],
  ["Copper", "copper"],
  ["Salt", "salt"],
])
  assert.equal(yieldFor({ ...ore, label }, l)[key], 2);
for (const [tag, key] of Object.entries({
  fruit: "berry",
  fungus: "cap",
  fibre: "fiber",
  shell: "shell",
  crystal: "crystal",
}))
  assert(yieldFor({ ...ore, tag }, l)[key] > 0);

const bank = ground(15, -5.7);
assert(!catchSpot(world, origin, 0, changes));
const shoal = catchSpot(world, bank, 0, changes);
assert(shoal);
const cast = () => begin(shoal, l, bank, 0);
assert.equal(advance(cast(), 0.5, l, bank, changes, true, true), "Too soon");
assert.equal(
  advance(cast(), 5, l, bank, changes, true, true),
  "The fish got away",
);
assert.equal(advance(cast(), 2, l, bank, changes, false, true), "Interrupted");
assert(!l.bag.fish);
const line = cast();
assert.equal(advance(line, 1.9, l, bank, changes, true), undefined);
assert.match(advance(line, 0, l, bank, changes, true, true, 1000), /fish/i);
assert.equal(l.bag.fish, 1);
assert.equal(changes[shoal.id], 46000);
assert(!recover(changes, 45999));
assert(recover(changes, 46000));
assert(!changes[shoal.id] && changes[oak.id]);
assert.equal(l.harvests, 4);
const make = (id) =>
  craft(
    l,
    recipes.find((r) => r.out === id),
    origin,
    true,
  );
assert(make("fire"));
assert(!make("grilled"));
assert(deploy(l, "fire", world, origin, 0, nodes));
assert(!make("fire") && !near(l, bank, "fire"));
assert(make("grilled") && !l.bag.fish);
assert.deepEqual(reload(l), l);
assert(
  !pack(l, "fire", bank) && pack(l, "fire", origin) && !pack(l, "fire", origin),
);
assert.equal(l.bag.fire, 1);
assert(!deploy(l, "fire", world, ground(21, -11), 0, nodes));
console.log(
  "Save repair, real seed harvests, interrupted work, fishing, cooking, station packing and regeneration passed",
);

for (const r of recipes) {
  const life = restore();
  give(life, r.inputs);
  const snapshot = structuredClone(life);
  if (r.at) {
    assert(!craft(life, r, origin, true));
    life.stations[r.at] = { ...origin, x: 4.01 };
    assert(!craft(life, r, origin, true));
    delete life.stations[r.at];
  }
  assert(!craft(life, r, origin, false));
  assert.deepEqual(life, snapshot);
  if (r.at) life.stations[r.at] = origin;
  if (r.improved) {
    assert(!craft(life, r, origin, true));
    life.home = {
      serial: 1,
      pieces: [
        { ...origin, kind: r.at, dir: 0, id: 1, fitted: true, mat: "timber" },
      ],
    };
  }
  assert(craft(life, r, origin, true), r.out);
  assert.equal(life.bag[r.out], r.amount);
  for (const key of Object.keys(r.inputs)) assert(!life.bag[key]);
  const slot = info(r.out).slot;
  if (slot) assert.equal(life.gear[slot], r.out);
  assert.deepEqual(reload(life), life);
  const before = structuredClone(life);
  assert(!craft(life, r, origin, true));
  assert.deepEqual(life, before);
  give(life, r.inputs);
  if (slot || info(r.out).station) assert(!craft(life, r, origin, true));
  else {
    assert(craft(life, r, origin, true));
    assert.equal(life.bag[r.out], r.amount * 2);
  }
}
const weather = {
  zone: "Mountains",
  rain: 0,
  night: true,
  swimming: false,
  sheltered: false,
  fire: false,
  busy: false,
  moving: true,
};
const trek = restore();
trek.energy = 0;
for (let i = 0; i < 1800; i++) endure(trek, 0.05, weather);
assert(
  trek.chill >= 90 && trek.hp === 100 && trek.food < 90 && trek.energy > 0,
);
endure(trek, 12, { ...weather, fire: true });
assert.equal(trek.chill, 0);
give(trek, { coat: 1 });
use(trek, "coat");
endure(trek, 10, weather);
assert.equal(trek.chill, 0);
endure(trek, 10, { ...weather, rain: 1, swimming: true });
assert(trek.chill > 0);
endure(trek, 10, { ...weather, sheltered: true });
assert(!trek.chill);
trek.food = 0;
endure(trek, 110, weather);
assert.equal(trek.hp, 0);
trek.food = 100;
endure(trek, 5, { ...weather, fire: true });
assert.equal(trek.hp, 0);
revive(trek);
assert(trek.hp > 0 && trek.gear.coat === "coat" && !trek.chill);
console.log(
  recipes.length,
  "recipe transactions, equipment, stacks, exposure, insulation, hunger, rescue passed",
);
const flat = {
  ...world,
  floorAt: () => 1,
  surfaceAt: () => 0,
  history: { clear: () => false, avoid: () => {} },
  formations: { clear: () => false, opening: () => false },
};
const p = { x: 40, y: 1, z: 0 };
const wolf = creature(world, 1, -1);
assert(wolf.wolf);
assert.deepEqual(wolf, creature(world, 1, -1));
function encounter(hostile, range) {
  const life = restore(),
    saved = {},
    alerts = [];
  let saves = 0;
  const e = encounters(
    flat,
    life,
    saved,
    (msg) => alerts.push(msg),
    () => saves++,
  );
  e.step(p, 0, false, false, []);
  assert(e.herd.size <= 9);
  e.herd.clear();
  const home = { ...p, z: -range };
  const beast = {
    ...wolf,
    ...home,
    home,
    wolf: hostile,
    species: hostile ? "wolf" : "stag",
    elite: false,
    hp: hostile ? 52 : 24,
  };
  e.herd.set(beast.id, beast);
  const step = (seconds, safe = false, nodes = []) => {
    for (let i = 0; i < Math.round(seconds * 40); i++)
      e.step(p, 0.025, false, safe, nodes);
  };
  return { e, life, saved, alerts, beast, step, saves: () => saves };
}
for (const [coat, damage] of [
  [undefined, 14],
  ["coat", 10],
  ["mail", 7],
]) {
  const { step, life, beast } = encounter(true, 1.3);
  life.gear.coat = coat;
  step(0.2);
  assert(beast.windup > 0 && life.hp === 100);
  step(0.5);
  assert.equal(life.hp, 100 - damage);
}
{
  const { step, life, beast } = encounter(true, 1.3);
  life.home = {
    serial: 1,
    pieces: [{ ...p, kind: "fire", dir: 0, id: 1, mat: "timber" }],
  };
  step(0.6);
  assert(!beast.angry && beast.z < -2 && life.hp === 100);
}
for (const trial of ["camp", "evade", "swim"]) {
  const { step, life, beast } = encounter(true, 1.3);
  step(0.1);
  if (trial === "camp") life.stations.fire = p;
  if (trial === "evade") beast.z = -3;
  step(0.55, trial === "swim");
  assert.equal(life.hp, 100);
}
{
  const { e, life, saved, beast, step, saves } = encounter(true, 1.3);
  assert.equal(e.strike(p, 0), 0);
  assert.equal(beast.hp, 38);
  assert.equal(e.strike(p, 0), undefined);
  assert.equal(life.energy, 92);
  step(0.4);
  give(life, { sword: 1 });
  assert(use(life, "sword"));
  e.strike(p, 0);
  assert.equal(beast.hp, 5);
  step(0.6);
  e.strike(p, 0);
  assert(!e.herd.size && saved[wolf.id] > Date.now());
  assert.equal(life.bag.meat, 1);
  assert.equal(life.bag.hide, 1);
  assert.equal(saves(), 1);
  step(1);
  assert(!e.herd.has(wolf.id));
}
{
  const { beast, step } = encounter(false, 3);
  step(0.35);
  assert(beast.moving && beast.z < -3);
}
for (const blocked of [true, false]) {
  const { e, life, step, beast } = encounter(false, 10);
  give(life, { bow: 1 });
  use(life, "bow");
  assert(!e.target(p, Math.PI, true));
  assert.equal(e.strike(p, 0), undefined);
  assert(!e.arrows.length && life.energy === 100);
  give(life, { arrow: 2 });
  e.strike(p, 0);
  assert.equal(e.arrows.length, 1);
  assert.equal(life.bag.arrow, 1);
  step(
    0.65,
    false,
    blocked ? [{ ...p, z: -4, s: 2, tree: true, id: "oak" }] : [],
  );
  assert.equal(e.arrows.length, 0);
  assert.equal(e.herd.has(beast.id), blocked);
  assert.equal(life.bag.meat, blocked ? undefined : 2);
}
console.log(
  "Melee and projectile hits, terrain props, evasion, wolf bites, stag flight, fire, armour, cooldown and loot passed",
);
const models = [
  animal(true),
  animal(false),
  ...["bench", "forge", "fire", "still"].map(workstation),
  ...[
    "axe",
    "pick",
    "steelaxe",
    "steelpick",
    "rod",
    "reel",
    "arrow",
    "bow",
    "longbow",
    "knife",
    "sword",
  ].map(implement),
];
for (const g of models) {
  assert(g.attributes.position.count > 30);
  for (const k of ["position", "color", "normal"]) {
    assert.equal(g.attributes[k].count, g.attributes.position.count);
    assert(g.attributes[k].array.every(Number.isFinite));
  }
}
console.log(
  models.length,
  "field meshes passed",
  models.map((g) => g.attributes.position.count / 3),
);

// Audit material availability independently of the single-recipe fixtures.
// Sample untouched ground and apply actual yields, costs and placement rules.
// This checks the economy, without assuming that a route was walked by hand.
{
  const fresh = restore(),
    collected = {},
    region = new Set(),
    tiles = [];
  for (let i = -3; i <= 2; i++)
    for (let j = -3; j <= 2; j++) tiles.push(...world.populate(i, j));
  for (let i = -15; i <= 15; i += 5)
    for (let j = -15; j <= 15; j += 5) {
      const window = resourceWindow(tiles, field(i, j, {}), i * 8, j * 8);
      for (const t of window.nearby(ground(i * 8, j * 8), 50, collected)) {
        region.add(t.region);
        if (
          t.tag === "wood" ||
          t.tag === "ore" ||
          t.tag === "crystal" ||
          t.tag === "herb" ||
          t.tag === "fruit" ||
          t.tag === "fungus" ||
          t.tag === "shell" ||
          t.tag === "fibre"
        ) {
          collected[t.id] = 1;
          give(fresh, yieldFor(t, fresh));
        }
      }
    }
  assert.equal(region.size, 5);
  for (const [x, z] of [
    [15, -5.7],
    [5, -15],
  ]) {
    const t = catchSpot(world, ground(x, z), 0, collected);
    assert(t);
    give(fresh, yieldFor(t, fresh));
    collected[t.id] = 1;
  }
  for (let i = 0; i < 5; i++) {
    const { e, life, step } = encounter(true, 1.3);
    for (let k = 0; k < 4; k++) {
      e.strike(p, 0);
      step(0.4);
    }
    give(fresh, { hide: life.bag.hide, meat: life.bag.meat });
  }
  // Preserve the original portable-station route. The broader expedition
  // test in professions.mjs covers the fitted and specialty recipes.
  const classic = recipes.slice(
    0,
    recipes.findIndex((r) => r.out === "copperBar"),
  );
  assert.equal(classic.length, 22);
  const tally = classic.reduce((n, r) => n + (r.inputs.ingot || 0), 0);
  const ingot = recipes.find((r) => r.out === "ingot");
  const order = [
    ...classic.filter((r) => info(r.out).station),
    ...Array(tally).fill(ingot),
    ...classic.filter((r) => !info(r.out).station && r !== ingot),
  ];
  for (const r of order) {
    assert(craft(fresh, r, origin, true), r.out);
    if (info(r.out).station)
      assert(deploy(fresh, r.out, world, origin, 0, tiles));
  }
  assert.deepEqual(reload(fresh), fresh);
  console.log(
    "Seed 732 supports the 22 original routes, starting tools through forged gear across",
    region.size,
    "biomes",
  );
}

import { protection, backQuiver } from "./fieldArt.ts";
import { governor, frameMeter } from "./meter.ts";
import { summarize } from "./performance.mjs";
import { readWorld, exportWorld, replaceWorld } from "./backups.ts";
import { camps } from "./journal.ts";
import { sites } from "./activities.ts";
import { obstacles } from "./obstacles.ts";

{
  const fresh = restore();
  give(fresh, { bench: 1, fire: 1 });
  const preview = sites(fresh, "bench", world, origin, 0, nodes);
  assert(preview.length > 2 && fresh.bag.bench && !fresh.stations.bench);
  assert(!deploy(fresh, "bench", world, origin, 0, nodes, preview.length));
  assert(deploy(fresh, "bench", world, origin, 0, nodes, 1));
  assert.deepEqual(fresh.stations.bench, preview[1]);
  assert(deploy(fresh, "fire", world, origin, 0, nodes));
  assert.equal(camps(fresh.stations, 4).length, 1);
  assert.equal(
    camps({ ...fresh.stations, still: { x: 120, z: 40, y: 8 } }, 4).length,
    2,
  );
  const legacy = {
    seed: 732,
    x: 1,
    z: 2,
    yaw: -2,
    hour: 15,
    seen: ["1,2", "-75,0"],
    changes: { "game:-4,1": Date.now() + 5000, "patch:2,2/2": 100 },
    pins: [{ name: "Ford", x: 1, z: 2 }],
  };
  const current = { ...legacy, life: fresh, cave: "-1,4/0", depth: 1.04 };
  const roundtrip = JSON.parse(JSON.stringify(readWorld(exportWorld(current))));
  assert.deepEqual(roundtrip, current);
  assert.deepEqual(
    JSON.parse(JSON.stringify(readWorld(JSON.stringify(legacy)))),
    legacy,
  );
  for (const bad of [
    { seed: 1.1 },
    { seen: [{}] },
    { depth: -1 },
    { pins: [{ name: "x", x: "7" }] },
    { cave: "bad" },
    { life: { ...fresh, bag: { bad: 1 } } },
    { life: { ...fresh, gear: { weapon: "bow" } } },
    { life: { ...fresh, stations: { bag: 1 } } },
    { changes: { constructor: 1 } },
  ]) {
    assert.throws(() => readWorld(JSON.stringify({ ...current, ...bad })));
  }
  assert.throws(() => readWorld('{"format":"wilderland.world","version":2}'));
  assert.throws(() => readWorld('{"bad":'));
  const key = "wild.1.732",
    db = new Map([[key, JSON.stringify(legacy)]]);
  const storage = {
    getItem: (k) => db.get(k) ?? null,
    setItem: (k, v) => db.set(k, v),
  };
  assert.throws(() =>
    replaceWorld(
      {
        ...storage,
        setItem: () => {
          throw Error("quota");
        },
      },
      current,
    ),
  );
  assert.equal(db.get(key), JSON.stringify(legacy));
  replaceWorld(storage, current);
  assert.deepEqual(JSON.parse(db.get("wild.restore.previous")), legacy);
  const full = {
    ...storage,
    setItem(k, v) {
      if (k === key) throw Error("quota");
      storage.setItem(k, v);
    },
  };
  assert.throws(() => replaceWorld(full, legacy));
  assert.deepEqual(JSON.parse(db.get("wild.restore.previous")), legacy);
  assert.deepEqual(JSON.parse(db.get(key)), current);
  assert.deepEqual(JSON.parse(db.get(key)), current);
  console.log(
    "Site selection, grouping, old and new world transfers, invalid data, quota and recovery passed",
  );
}
{
  const trunk = { id: "tree", tree: true, x: p.x, z: -1.16, y: 1, s: 2 };
  for (const bow of [true, false]) {
    const { e, life, step, beast, alerts } = encounter(false, bow ? 9 : 2.4);
    if (bow) {
      give(life, { bow: 1, arrow: 1 });
      use(life, "bow");
    }
    step(0.025, false, [trunk]);
    assert(e.obscured(p, beast, bow));
    assert.equal(e.strike(p, 0), undefined);
    assert.equal(beast.hp, 24);
    assert.equal(life.energy, 100);
    if (bow) assert.equal(life.bag.arrow, 1);
    assert(alerts.length);
  }
  const { beast, step } = encounter(true, 5);
  const blocker = { ...trunk, z: -3 };
  let sidestep = false;
  for (let i = 0; i < 62; i++) {
    step(0.025, false, [blocker]);
    if (Math.abs(beast.x - p.x) > 0.6) sidestep = true;
    assert(Math.hypot(beast.x - blocker.x, beast.z - blocker.z) > 0.69);
  }
  assert(sidestep && beast.z > -2.2);
  const obs = obstacles(
    { ...flat, floorAt: (x, z) => (z < -1.5 && z > -2 ? 6 : 1) },
    restore(),
    {},
  );
  assert(obs.obscured(p, { ...p, z: -4 }, true));
  const clear = obstacles(flat, restore(), { [trunk.id]: 123 });
  clear.index([trunk]);
  assert(!clear.obscured(p, { ...p, z: -4 }, true));
  for (const geo of [protection(true), protection(false), backQuiver()]) {
    assert(geo.getAttribute("position").array.every(Number.isFinite));
    assert(geo.getAttribute("normal").array.every(Number.isFinite));
  }
  console.log(
    "Blocked shots, melee, ridge and harvested trunk checks, wolf detour, armour and quiver passed",
  );
}
{
  const adapt = governor();
  const low = adapt(33, 65, 38, 1.5, 1.5);
  assert.equal(low.detail, 31);
  assert(low.ratio < 1.5);
  for (let i = 0; i < 3; i++)
    assert.deepEqual(adapt(60, 18, 31, low.ratio, 1.5), low);
  assert.equal(adapt(60, 18, 31, low.ratio, 1.5).detail, 38);
  for (let i = 0; i < 3; i++) adapt(60, 18, 38, low.ratio, 1.5);
  assert.equal(adapt(60, 18, 38, low.ratio, 1.5).ratio, 1.5);
  assert.equal(adapt(23, 40, 24, 0.7, 0.62).ratio, 0.62);
  const meter = frameMeter();
  for (let i = 0; i < 64; i++)
    meter.record(
      1 / 32,
      "Meadows",
      1,
      38,
      i < 10 ? "Combat" : "Camp",
      "portrait",
    );
  const report = summarize(meter);
  assert.equal(report.byActivity[0].activity, "Camp");
  assert.equal(report.byOrientation[0].orientation, "portrait");
  console.log(
    "P95-driven reduction, stable recovery, pixel cap and report grouping passed",
  );
}
