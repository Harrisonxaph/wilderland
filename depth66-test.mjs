import assert from "node:assert/strict";
import { generate, recover } from "./world.ts";
import { sound, dials, annals, learned } from "./tideArchive.ts";
import { give, use, restore, items, recipeBook, craft } from "./provisions.ts";
import { exportWorld, readWorld } from "./backups.ts";
const w = generate(732),
  l = restore(),
  changes = {},
  origin = { x: 0, y: w.floorAt(0, 0), z: 0 };
function reload(life = l) {
  return readWorld(
    exportWorld({
      seed: 732,
      life,
      changes,
      x: 0,
      z: 0,
      yaw: 0,
      hour: 9,
      pins: [],
      seen: [],
    }),
  );
}
let types = new Set();
for (const seed of [732, -505, 31]) {
  const a = generate(seed),
    b = generate(seed);
  let found = 0;
  for (const group of ["formations", "ruins", "history"]) {
    for (const s of a[group].nearby(0, 0, 800)) {
      const sites = dials(a, s, s.length ? s : undefined);
      assert.deepEqual(sites, dials(b, s, s.length ? s : undefined));
      for (const site of sites) {
        found++;
        if (seed !== 732 || types.has(site.kind)) continue;
        types.add(site.kind);
        const [x, y, z] = site.order;
        assert(!sound(l, origin, changes, site, x, 22, 0));
        assert.match(sound(l, site, changes, site, y, 22, 0), /silent/);
        sound(l, site, changes, site, x, 22, 0);
        assert.deepEqual(reload().changes, changes);
        sound(l, site, changes, site, y, 22, 0);
        assert.match(sound(l, site, changes, site, z, 22, 0), /·/);
        assert(learned(changes, site.kind));
        const copy = reload();
        recover(copy.changes, Date.now() + 9e9);
        assert(!sound(copy.life, site, copy.changes, site, z, 22, 0));
        assert.equal(copy.life.bag[annals[site.kind][1]], 1);
      }
    }
  }
  assert(found > 5);
}
assert.equal(types.size, 4);
assert(l.recovered.includes("saltBread") && l.recovered.includes("afterlight"));
console.log(
  "PASS four archive types, three seeds, ordered puzzle, night finds, recipes and reimport",
);
import { begin, advance, special } from "./activities.ts";
import { physical } from "./outfit.ts";
import { wear, bowStats } from "./equipment.ts";
import { reforge, portions } from "./provisions.ts";
const weather = { night: true, rain: 0.8 };
function harvest(tag) {
  for (let i = 0; i < 100; i++) {
    const t = {
      ...origin,
      id: tag + i,
      region: "Meadows",
      timer: "plant",
      label: "Field oak",
      tag,
    };
    if (tag !== "water" && !special(t)) continue;
    l.energy = 100;
    const job = begin(t, l, origin, 0.1, weather);
    assert(job);
    const before = structuredClone(l.bag);
    assert.equal(
      advance(job, 0.02, l, { ...origin, x: 9 }, {}, true),
      "Interrupted",
    );
    assert.deepEqual(l.bag, before);
    advance(job, job.duration, l, origin, {}, true, true);
    return;
  }
  assert.fail(tag);
}
harvest("ore");
harvest("wood");
harvest("herb");
give(l, {
  iron: 1,
  cord: 1,
  quartz: 1,
  fiber: 2,
  hide: 1,
  root: 1,
  berry: 2,
  willow: 1,
  flint: 1,
  fishOil: 1,
  sword: 1,
});
l.home = {
  serial: 1,
  pieces: [
    {
      ...origin,
      x: 2,
      id: 1,
      kind: "forge",
      mat: "timber",
      dir: 0,
      fitted: true,
    },
  ],
};
for (const id of ["bench", "still", "fire"])
  l.stations[id] = { ...origin, x: 1 };
function make(out) {
  const r = recipeBook.find((q) => q.out === out);
  assert(craft(l, r, origin, true), out);
}
assert(!reforge(l, origin, "sword"));
make("rainsteel");
assert.equal(l.bag.rainsteel, 3);
harvest("ore");
make("silverFly");
harvest("water");
assert(l.bag.glassfin);
make("glassPie");
make("stormEdge");
make("splitGuard");
make("counterGrip");
make("rimeArrow");
make("nightTonic");
harvest("herb");
make("brumeOil");
assert(use(l, "brumeOil") && l.effects.rime);
assert(physical(l, "sword").delay > 1);
assert(bowStats("bow", "rimeArrow").damage < bowStats("bow", "arrow").damage);
wear(l, "sword");
assert(!reforge(l, { ...origin, x: 40 }, "sword"));
assert(reforge(l, origin, "sword") && !l.wear && !l.bag.rainsteel);
console.log(
  "PASS eight trades, interruption, matched line, alloy, fitted bellows, sockets, ammunition and reforge",
);
import { court } from "./court66.mjs";
import { processStock, processes, produce, fixtureCost } from "./homestead.ts";
import { build, validHome, transfer, surface } from "./settlement.ts";
const estate = court(w, -62, -60);
assert(!estate.reason && validHome(estate.life.home));
assert.deepEqual(reload(estate.life).life.home, estate.life.home);
const cellar = estate.life.home.pieces.find((q) => q.kind === "cellar");
assert(surface(estate.life.home, -64, -59, 0) > cellar.y + 1.8);
const before = restore();
give(before, fixtureCost.cellar);
assert.match(
  build(
    before,
    w,
    {},
    [],
    { x: -62, z: -56, y: cellar.y },
    cellar,
    "cellar",
    "timber",
    0,
  ).reason,
  /dial/,
);
const fruit = { kind: "orchard", ...origin },
  apiary = { kind: "hive", ...origin };
assert(produce(fruit, [apiary]).quantity > produce(fruit, []).quantity);
assert(produce(apiary, [fruit]).quantity > produce(apiary, []).quantity);
give(estate.life, { apple: 2, honey: 1 });
assert(!processStock(estate.life, processes.cellar[0]));
assert(processStock(estate.life, processes.press[0]));
assert(processStock(estate.life, processes.cellar[0]));
assert(transfer(estate.life, cellar, "confit", 3));
assert.equal(
  reload(estate.life).life.home.pieces.find((q) => q.kind === "cellar").store
    .confit,
  3,
);
assert(!transfer(estate.life, cellar, "confit", -4));
console.log(
  "PASS archive designs, twelve-piece court, tower support, pollination, press, preservation, cold storage and backup",
);
import { encounters, creature } from "./encounters.ts";
import { arms, affinity, elemental } from "./bestiary.ts";
import { moveFactor } from "./outfit.ts";
import { implement } from "./fieldArt.ts";
import { find } from "./combat-seed.mjs";
for (const [species, [weak, resist]] of Object.entries(affinity)) {
  assert(elemental(species, weak) > 1 && elemental(species, resist) < 1);
}
const d = restore();
give(d, { greatblade: 1, paired: 1, mail: 1 });
use(d, "paired");
const quick = moveFactor(d, false);
use(d, "greatblade");
use(d, "mail");
assert(quick > moveFactor(d, false));
for (const k of ["greatblade", "paired"]) {
  assert(implement(k).attributes.position.array.every(Number.isFinite));
}
assert(
  arms.greatblade.range > arms.paired.range &&
    arms.greatblade.delay > arms.paired.delay,
);
const moon = find("ember", "spear", 3.1, 22, false, true);
assert(moon);
console.log(
  "PASS two fighting styles, ten elemental pairings, weight tradeoff, mesh positions and seeded Moon-marked territory",
);
