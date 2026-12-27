import assert from "node:assert/strict";
import { generate, biomes, recover } from "./world.ts";
import { patchAt, resourceWindow, candidates } from "./resources.ts";
import { floraCell } from "./flora.ts";
import { obstacles } from "./obstacles.ts";
import { encounters, creature } from "./encounters.ts";
import { begin, advance, catchSpot, requirementFor } from "./activities.ts";
import {
  restore,
  craft,
  use,
  fit,
  recipes,
  endure,
  near,
  give,
} from "./provisions.ts";
import { flies, fittings } from "./equipment.ts";
import { build, demolish, occupies, tend, grow } from "./settlement.ts";
import { designs, fabricate } from "./craftwork.ts";
import { readWorld, exportWorld } from "./backups.ts";
import { hazard, localRisk } from "./habitats.ts";
const zones = Object.keys(biomes);
const state = (life, seed, changes = {}) =>
  readWorld(
    exportWorld({
      seed,
      life,
      changes,
      x: 0,
      z: 0,
      yaw: 0,
      hour: 12,
      seen: [],
      pins: [],
    }),
  ).life;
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

// Survey settlement ground, materials and cast lines once per seed. The test
// moves between sites, including disconnected parts of the same biome.
function survey(seed) {
  const w = generate(seed),
    nodes = [];
  const point = (x, z) => ({ x, z, y: w.floorAt(x, z) });
  const zone = (p) => w.zone(p.x, p.z, p.y);
  for (let i = -8; i < 8; i++)
    for (let j = -8; j < 8; j++) nodes.push(...w.populate(i, j));
  const geo = obstacles(w, restore(), {});
  geo.index(nodes);
  const dry = (p) =>
    p.y > w.surfaceAt(p.x, p.z) + 0.09 &&
    !w.history.clear(p.x, p.z) &&
    !w.formations.clear(p.x, p.z) &&
    !geo.blocked(p.x, p.y, p.z, true);
  const supplies = Object.fromEntries(
    zones.map((z) => [z, { spots: {}, banks: [], fields: [] }]),
  );
  const limits = {
    Windfall: 20,
    "Resin tangle": 16,
    "Mixed seam": 19,
    Shellstone: 10,
    "Field poppy": 3,
    "Honey morel": 3,
    "Copper cap": 3,
    "Sea holly": 3,
    "Golden saxifrage": 3,
    "Water iris": 3,
    Bilberry: 3,
    Blackberry: 3,
  };
  // Walk outward. Only sample ground cover fully for selected harvests.
  for (let r = 0; r <= 44; r++)
    for (let a = -r; a <= r; a++)
      for (let b = -r; b <= r; b++) {
        if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue;
        const c = point(8 * a, 8 * b),
          region = zone(c);
        if (dry(c)) supplies[region].fields.push(c);
        const patches = [];
        for (let k = 0; k < candidates; k++) {
          const patch = patchAt(w, a, b, k, w.height);
          if (patch) patches.push(patch);
        }
        if (!patches.length) continue;
        const nearby = nodes.filter(
          (n) => Math.abs(n.x - c.x) < 7 && Math.abs(n.z - c.z) < 7,
        );
        const win = resourceWindow(nearby, { plants: [], patches }, c.x, c.z);
        for (const t of win.nearby(c, 12, {})) {
          const spots = supplies[t.region].spots;
          if (
            !limits[t.label] ||
            (spots[t.label]?.length ?? 0) >= limits[t.label]
          )
            continue;
          for (let k = 0; k < 8; k++) {
            const p = point(
              t.x + Math.sin(k * 0.785) * 1.28,
              t.z + Math.cos(k * 0.785) * 1.28,
            );
            if (
              zone(p) !== t.region ||
              !dry(p) ||
              !win.nearby(p, 2.95, {}).includes(t) ||
              geo.obscured(p, t, false, t.id)
            )
              continue;
            (spots[t.label] ??= []).push({ p, t, a, b });
            break;
          }
        }
      }
  for (let x = -144; x <= 144; x += 2)
    for (let z = -144; z <= 144; z += 2) {
      const p = point(x, z),
        banks = supplies[zone(p)].banks;
      if (banks.length || p.y - w.surfaceAt(x, z) > 2.6 || !dry(p)) continue;
      for (const yaw of [0, Math.PI, Math.PI / 2, -Math.PI / 2]) {
        const t = catchSpot(w, p, yaw, {}, geo.impact);
        if (t) {
          banks.push({ t, p, yaw });
          break;
        }
      }
    }
  return { w, nodes, point, zone, dry, supplies };
}
function run(seed, region, { w, nodes, point, zone, dry, supplies }) {
  const { spots, banks, fields } = supplies[region],
    life = restore(),
    changes = {},
    done = new Set();
  const geo = obstacles(w, life, changes);
  geo.index(nodes);
  const context = seed + " " + region + " ";
  const bank = banks[0];
  assert(bank, context + "bank");
  let time = Date.now();
  function rest() {
    if (life.energy < 20) endure(life, 7, quiet);
  }
  function take(label, n = 1) {
    for (let i = 0; i < n; i++) {
      rest();
      let entry = label === "water" ? bank : spots[label]?.shift();
      // The new workshop may have covered one of the surveyed plants.
      while (
        entry &&
        label !== "water" &&
        (geo.blocked(entry.p.x, entry.p.y, entry.p.z, true) ||
          occupies(life.home, entry.t.x, entry.t.z, 0.1) ||
          geo.obscured(entry.p, entry.t, false, entry.t.id))
      )
        entry = spots[label].shift();
      assert(entry, context + "missing " + label + " " + i);
      const { p, t, a, b } = entry;
      assert.equal(zone(p), region);
      assert.equal(t.region, region);
      if (t.tag === "water") {
        time += 46000;
        recover(changes, time);
        assert.equal(catchSpot(w, p, entry.yaw, changes, geo.impact)?.id, t.id);
      } else {
        assert(
          floraCell(w, a, b).some((q) => q.patches.some((v) => v.id === t.id)),
        );
        assert(!geo.obscured(p, t, false, t.id));
      }
      assert(!changes[t.id]);
      const work = begin(t, life, p, 0.5);
      assert(work, context + label + requirementFor(t, life));
      assert.match(
        advance(
          work,
          work.duration + 0.1,
          life,
          p,
          changes,
          true,
          t.tag === "water",
          time,
        ),
        /×/,
      );
    }
  }
  // Enough for four permanent stations and the first smelt, even above
  // the spruce line. No metal tool or inherited inventory is required.
  take("Windfall", 5);
  take("Resin tangle", 5);
  take("Mixed seam", 4);
  take("Shellstone", 2);
  const stations = ["bench", "forge", "still", "fire"];
  let camp;
  for (const p of fields) {
    if (Math.hypot(p.x - bank.p.x, p.z - bank.p.z) < 12) continue;
    const local = nodes.filter(
      (n) => Math.abs(n.x - p.x) < 7 && Math.abs(n.z - p.z) < 7,
    );
    for (const kind of stations) {
      for (let x = -3; x <= 3 && !near(life, p, kind); x++)
        for (let z = -3; z <= 3; z++) {
          if (Math.hypot(x, z) > 3.5 || Math.hypot(x, z) < 1.5) continue;
          const q = point(p.x + x, p.z + z);
          if (zone(q) !== region) continue;
          if (!build(life, w, changes, local, p, q, kind, "timber", 0).reason)
            break;
        }
      if (!near(life, p, kind)) break;
    }
    if (stations.every((kind) => near(life, p, kind))) {
      camp = p;
      break;
    }
    for (const q of [...(life.home?.pieces ?? [])]) assert(!demolish(life, q));
  }
  assert(camp, context + "workshop");
  function make(id, count = 1) {
    const r = recipes.find((r) => r.out === id);
    for (let i = 0; i < count; i++) {
      assert(
        craft(life, r, camp, true),
        context + id + " " + JSON.stringify(life.bag),
      );
      done.add(id);
    }
  }
  make("copperBar");
  make("fireBow");
  make("flyRod");
  use(life, "rod");
  take("water");
  make("fishOil");
  for (const plant of [
    "Water iris",
    "Golden saxifrage",
    "Field poppy",
    "Sea holly",
    "Honey morel",
    "Copper cap",
  ])
    take(plant);
  make("incense");
  assert(use(life, "incense"));
  assert.equal(life.effects.incense, 240);
  assert(use(life, "flyRod"));
  for (const species of flies) {
    life.fly = species;
    take("water");
    assert.equal(life.bag[species], 1);
  }
  assert(use(life, "rod"));
  take("water", 5);
  make("ingot", 3);
  make("steelpick");
  make("steelaxe");
  take("Mixed seam", 9);
  take("Shellstone", 7);
  take("Windfall", 13);
  take("Copper cap");
  take("Resin tangle", 10);
  take(spots.Blackberry?.length >= 2 ? "Blackberry" : "Bilberry", 2);
  for (const c of fields) {
    if (life.bag.leaf >= 20) break;
    if (geo.blocked(c.x, c.y, c.z, true)) continue;
    const plants = floraCell(w, c.x / 8, c.z / 8).flatMap((q) => q.plants);
    const candidates = resourceWindow(
      [],
      { plants, patches: [] },
      c.x,
      c.z,
    ).nearby(c, 2.95, changes);
    for (const t of candidates) {
      if (
        t.region !== region ||
        occupies(life.home, t.x, t.z, 0.1) ||
        geo.obscured(c, t, false, t.id)
      )
        continue;
      rest();
      const job = begin(t, life, c, 0.5);
      assert.match(
        advance(job, job.duration + 0.01, life, c, changes, true, false, time),
        /×/,
      );
      if (life.bag.leaf >= 20) break;
    }
  }
  make("ingot", 12);
  make("sword");
  make("copperBar", 5);
  make("bronze", 5);
  make("fishOil");
  // Fork the pre-hunt save. Two hours of nutrition at a working homestead,
  // including a full 16-day seasonal cycle. No enemies, loot or gifted items.
  const resident = state(life, seed, changes);
  assert(!resident.bag.hide && !resident.bag.meat);
  for (const out of ["cord", "oil", "lantern", "roll", "pack"]) {
    assert(
      craft(
        resident,
        recipes.find((r) => r.out === out),
        camp,
        true,
      ),
      context + out,
    );
  }
  assert(use(resident, "lantern"));
  const crops = ["root", "berry", "root"],
    beds = [];
  for (const origin of [camp, ...fields]) {
    if (beds.length === crops.length) break;
    const adjacent = nodes.filter(
      (n) => Math.abs(n.x - origin.x) < 12 && Math.abs(n.z - origin.z) < 12,
    );
    for (let dx = -6; dx <= 6 && beds.length < crops.length; dx++)
      for (let dz = -6; dz <= 6 && beds.length < crops.length; dz++) {
        const site = point(origin.x + dx, origin.z + dz);
        if (zone(site) !== region || !dry(site)) continue;
        const result = build(
          resident,
          w,
          changes,
          adjacent,
          origin,
          site,
          "plot",
          "timber",
          0,
        );
        if (result.reason) continue;
        assert(tend(resident, result.piece, crops[beds.length], time, region));
        beds.push(result.piece);
      }
  }
  assert.equal(beds.length, 3, context + "plantable beds");
  let meals = 0;
  for (let sec = 1; sec <= 7200; sec++) {
    const now = time + sec * 1000;
    for (const q of beds)
      if (grow(q, now) === 1) {
        const id = q.crop;
        assert(tend(resident, q, id, now, region));
        assert(tend(resident, q, id, now, region));
      }
    if (resident.food < 47) {
      const id = ["root", "berry", "bread"].find((id) => resident.bag[id]);
      if (id) {
        assert(use(resident, id));
        meals++;
      }
    }
    endure(resident, 1, {
      ...quiet,
      zone: region,
      night: sec % 360 < 180,
      rain: sec % 600 < 200,
      moving: true,
    });
    assert(resident.food > 0, context + "food ran out at " + sec);
  }
  assert(meals > 55);
  assert.deepEqual(state(resident, seed, changes), resident);
  // Only after testing the survival kit do we hunt for the hide recipes.
  for (let i = -16; i < 16 && (life.bag.hide ?? 0) < 7; i++)
    for (let j = -16; j < 16 && (life.bag.hide ?? 0) < 7; j++) {
      const c = creature(w, i, j, geo.blocked);
      if (!c || c.wolf || zone(c) !== region) continue;
      const p = point(c.x, c.z + 1.4);
      if (!dry(p) || zone(p) !== region || geo.obscured(p, c)) continue;
      rest();
      const hunt = encounters(
        w,
        life,
        changes,
        () => {},
        () => {},
      );
      hunt.step(
        p,
        0,
        false,
        false,
        nodes.filter((n) => Math.hypot(n.x - p.x, n.z - p.z) < 50),
      );
      if (hunt.target(p, 0, false)?.id === c.id) {
        hunt.strike(p, 0);
        if (!hunt.herd.has(c.id)) hunt.trail.action(p, "read");
      }
    }
  assert.equal(life.bag.hide, 7, context + "hides");
  for (const id of Object.values(fittings)) {
    make(id);
    assert(fit(life, id, camp, true));
  }
  // Branch at the workshop so each path uses real resources and stations.
  const mainBag = { ...life.bag },
    core = [...done];
  take("water", 2);
  make("flint", 4);
  make("cord", 2);
  make("oil");
  make("charcoal");
  make("carbonSteel");
  make("whetstone");
  make("fishOil");
  take("Water iris");
  for (const [i, d] of designs.entries()) {
    const branch = state(life, seed, changes);
    assert.match(
      fabricate(branch, camp, i),
      /Made/,
      context + d.out + " " + JSON.stringify(life.bag),
    );
    assert(state(branch, seed, changes).bag[d.out]);
  }
  life.bag = mainBag;
  done.clear();
  core.forEach((id) => done.add(id));
  for (const r of recipes) if (!done.has(r.out)) make(r.out);
  assert.equal(done.size, recipes.length);
  assert.deepEqual(state(life, seed, changes), life);
  console.log(
    context,
    done.size,
    "recipes + 28 expeditions",
    meals,
    "meals in 2 h",
    life.harvests,
    "harvests · camp",
    camp.x,
    camp.z,
    "bank",
    bank.p.x,
    bank.p.z,
  );
}
for (const seed of [732, 31, -505]) {
  const area = survey(seed);
  for (const z of zones) run(seed, z, area);
}

for (const [zone, wet, night, rain, counter] of [
  ["Meadows", false, false, 0, "parcel"],
  ["Woodland", true, false, 0.6, "antidote"],
  ["Mountains", true, true, 0, "coat"],
  ["Marshlands", true, true, 0.1, "barkskin"],
  ["Coastlands", true, false, 0.7, "scale"],
]) {
  const exposure = hazard(zone, wet, { night, rain }, false);
  assert.equal(exposure, localRisk[zone]);
  assert(!hazard(zone, !wet, { night, rain }, false));
  const env = { ...quiet, zone, night, rain, exposure };
  const exposed = restore(),
    base = restore();
  for (const l of [base, exposed]) {
    l.energy = 0;
    l.hp = 50;
  }
  endure(base, 4, { ...env, exposure: undefined });
  assert.equal(endure(exposed, 4, env), exposure);
  assert(exposed.chill > base.chill || exposed.energy < base.energy);
  assert.equal(exposed.hp, base.hp);
  assert.equal(exposed.food, base.food);
  // Compare identical activity in a storm and in fair weather. Start hurt
  // to make sure ordinary healing still works, even at 100% cold.
  for (const busy of [false, true]) {
    const storm = restore(),
      calm = restore();
    storm.hp = calm.hp = 17;
    storm.chill = 100;
    storm.energy = calm.energy = 0;
    const extreme = {
      ...env,
      night: true,
      rain: 1,
      swimming: true,
      moving: true,
      busy,
      exposure: hazard(zone, wet, { night: true, rain: 1 }, true),
    };
    const control = { ...quiet, moving: true, busy };
    for (let i = 0; i < 1800; i++) {
      endure(storm, 1 / 30, extreme);
      endure(calm, 1 / 30, control);
      assert.equal(storm.hp, calm.hp);
      assert.equal(storm.food, calm.food);
      if (!busy && i === 60) assert(storm.energy < calm.energy);
    }
    assert.equal(storm.chill, 100);
    assert(busy ? storm.hp === 17 : storm.hp > 17);
    storm.food = calm.food = 0;
    endure(storm, 1, extreme);
    endure(calm, 1, control);
    assert.equal(storm.hp, calm.hp);
  }
  assert(!endure(exposed, 4, { ...env, fire: true }));
  assert(!endure(exposed, 4, { ...env, sheltered: true }));
  give(exposed, { [counter]: 1 });
  assert(use(exposed, counter));
  assert(!endure(exposed, 1, env));
  const prepared = restore();
  give(prepared, { incense: 2 });
  assert(!use(prepared, "incense"));
  assert.equal(prepared.bag.incense, 2);
  give(prepared, { fireBow: 1 });
  assert(use(prepared, "fireBow") && use(prepared, "incense"));
  assert(!use(prepared, "incense"));
  assert(!endure(prepared, 1, env));
  const saved = state(prepared, 732);
  assert.equal(saved.effects.incense, 239);
  for (let i = 0; i < 239; i++) endure(saved, 1, quiet);
  assert.equal(endure(saved, 1, env), exposure);
}
assert.equal(hazard("Coastlands", true, quiet, true), "Sea spray");
assert.throws(() => state({ ...restore(), fly: "eel" }, 732));
assert.throws(() =>
  state({ ...restore(), fly: "unknown", bag: { flyRod: 1 } }, 732),
);
console.log(
  "Five habitat penalties, weather-safe health and healing, remedies, shelter, timed protection and save checks passed",
);
