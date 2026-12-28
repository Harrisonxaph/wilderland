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
