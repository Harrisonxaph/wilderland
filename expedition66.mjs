import assert from "node:assert/strict";
import { generate } from "./world.ts";
import { dials, sound } from "./tideArchive.ts";
import { restore, give, endure, use, recipeBook } from "./provisions.ts";
import { order } from "./workshop.ts";
import { resourceWindow } from "./resources.ts";
import { special, begin, advance } from "./activities.ts";
import { build } from "./settlement.ts";
import { find } from "./combat-seed.mjs";
import { encounters } from "./encounters.ts";
import { exportWorld, readWorld } from "./backups.ts";
import { pathToFileURL } from "node:url";

// Coordinate hops between genuine seeded sites. Supply common expedition stock only.
export function voyage() {
  const w = generate(732),
    l = restore(),
    changes = {},
    at = (x, z) => ({ x, z, y: w.floorAt(x, z) });
  const site = w.formations.nearby(80, -736, 35)[0],
    vault = dials(w, site, site)[0];
  assert.equal(vault.kind, 3);
  for (const glyph of vault.order)
    assert(sound(l, vault, changes, vault, glyph, 22, 0));
  assert.equal(l.bag.tideAmber, 1);
  give(l, { iron: 2, hide: 1, quartz: 1, cord: 1, log: 5 });
  const nodes = [];
  for (let i = -3; i <= 1; i++)
    for (let j = -3; j <= 1; j++) nodes.push(...w.populate(i, j));
  const wanted = { heartwood: 3, argent: 2 };
  function gather(n) {
    const p = at(n.x + 1.1, n.z);
    const t = resourceWindow([n], { plants: [], patches: [] }, n.x, n.z).nearby(
      p,
      3,
      changes,
    )[0];
    if (!t) return;
    const grade = special(t);
    if (!(
      (l.bag[grade] ?? 0) < wanted[grade] ||
      Math.hypot(-64 - n.x, -60 - n.z) < 3
    ))
      return;
    const job = begin(t, l, p, 0.2, { rain: 0, night: true });
    if (!job) return;
    advance(job, job.duration, l, p, changes, true, true);
    assert(changes[n.id]);
  }
  for (const n of nodes) gather(n);
  for (const [k, n] of Object.entries(wanted)) assert(l.bag[k] >= n, k);
  const camp = at(-62, -58);
  l.stations.forge = at(-61, -58);
  for (const out of ["rainsteel", "rainsteel", "greatblade", "stormEdge"]) {
    assert(
      l.recovered?.includes(out),
      "Missing from Workshop before reload: " + out,
    );
    const plan = recipeBook.find((r) => r.out === out),
      opt = { chests: true, components: true, quantity: 1 };
    const before = structuredClone(l);
    assert.equal(order(l, camp, true, plan, opt, false), "");
    assert.deepEqual(l, before);
    assert.equal(order(l, camp, true, plan, opt, true), "");
  }
  for (const weapon of ["greatblade", "stormEdge"]) assert(use(l, weapon));
  assert(!l.bag.tideAmber);
  const frame = build(
    l,
    w,
    changes,
    nodes,
    camp,
    { x: -64, z: -60 },
    "gallery",
    "timber",
    0,
  );
  assert(!frame.reason, frame.reason);
  for (let n = 0; n < 80; n++)
    endure(l, 0.1, {
      zone: "Meadows",
      night: false,
      rain: 0,
      swimming: false,
      sheltered: false,
      fire: false,
      busy: false,
      moving: false,
    });
  assert.equal(l.energy, 100);
  const f = find("briar", "sword", 2.68, 10),
    p = at(f.x, f.z);
  const quiet = () => {},
    e = encounters(w, l, changes, quiet, quiet);
  const local = [-1, 0, 1].flatMap((i) =>
    [-1, 0, 1].flatMap((j) =>
      w.populate(Math.floor(p.x / 48) + i, Math.floor(p.z / 48) + j),
    ),
  );
  e.step(p, 0, false, false, local);
  const c = [...e.herd.values()].find(
    (c) => c.species === "briar" && Math.hypot(c.x - p.x, c.z - p.z) < 3,
  );
  assert(c);
  const start = c.hp;
  for (let i = 0; i < 480 && c.hp > 0; i++) {
    const yaw = Math.atan2(p.x - c.x, p.z - c.z);
    if (i % 10 === 0) e.strike(p, yaw, 0.6);
    e.step(p, 0.01, false, false, local);
  }
  assert(
    c.hp <= 0 && l.hp > 0 && changes[c.id],
    JSON.stringify({ hp: l.hp, target: c.hp, energy: l.energy }),
  );
  const save = readWorld(
    exportWorld({ ...f, ...camp, yaw: 0, changes, life: l }),
  );
  assert(save.changes[c.id] && save.changes[vault.key]);
  assert.equal(save.life.home.pieces[0].kind, "gallery");
  assert.equal(save.life.gear.edge, "stormEdge");
  assert.equal(save.life.gear.weapon, "greatblade");
  assert(!sound(save.life, vault, save.changes, vault, vault.order[0], 22, 0));
  console.log(
    "PASS 732 Echo vault → silver and ironbark → Tide cleaver with Galvanic edge → Bell watchtower → Briarback",
    start,
    "to",
    Math.max(0, c.hp),
    "HP, survivor",
    l.hp,
    "HP, export and reimport",
  );
  return save;
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) voyage();
