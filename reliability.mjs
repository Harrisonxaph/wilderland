import assert from "node:assert/strict";
import { recordKit, dressKit } from "./packing.ts";
import {
  restore,
  give,
  use,
  near,
  fit,
  craft,
  recipes,
  repair,
} from "./provisions.ts";
import { validHome, canReach } from "./settlement.ts";
import { hunt } from "./hunt.ts";
import { generate } from "./world.ts";
import { creature } from "./encounters.ts";
import { exportWorld, readWorld } from "./backups.ts";
import { hazards, hazardAt } from "./danger.ts";
import { survey, maxPages, maxCells } from "./survey.ts";
import { journal } from "./journal.ts";
const l = restore();
give(l, { sword: 1, arrow: 1 });
use(l, "sword");
recordKit(l, 0, "Sword");
assert(!l.outfits[0].ammo);
l.outfits[0].ammo = "arrow";
use(l, "knife");
give(l, { arrow: -1 });
const old = restore(l);
assert(!old.outfits[0].ammo);
assert(dressKit(old, old.outfits[0]));
assert.equal(old.gear.weapon, "sword");
const w = generate(732);
let q;
for (let i = -25; i < 25 && !q; i++)
  for (let j = -25; j < 25 && !q; j++) q = hazardAt(w, i, j);
const h = hazards(w, l);
const step = (t) => h.step(q, t, false, false, () => false);
for (let i = 0; i < 30; i++) step(0.05);
l.effects = { guard: 5 };
for (let i = 0; i < 100; i++) step(0.05);
delete l.effects;
step(0.06);
assert.equal(l.hp, 100);
step(1.48);
assert.equal(l.hp, 100);
step(0.02);
assert.equal(l.hp, 94);
{
  const p = { x: 0, y: 1, z: 3 },
    q = { x: 0, y: 1, z: 0, dir: 0, mat: "timber" };
  const forge = { ...q, kind: "forge", id: 3, z: 1 };
  l.home = {
    pieces: [
      { ...q, kind: "foundation", id: 1, drop: 1 },
      { ...q, kind: "wall", id: 2 },
      forge,
    ],
    serial: 3,
  };
  give(l, { bellows: 1, log: 1, ingot: 1, iron: 1 });
  l.wear = { sword: 2 };
  assert(validHome(l.home));
  assert(!canReach(l.home, p, forge));
  assert(!near(l, p, "forge"));
  assert(!fit(l, "bellows", p, true));
  assert(
    !craft(
      l,
      recipes.find((r) => r.out === "waraxe"),
      p,
      true,
    ),
  );
  assert(!repair(l, "sword", p, true));
  p.z = -2.9;
  assert(near(l, p, "forge"));
  assert(fit(l, "bellows", p, true));
  assert(repair(l, "sword", p, true));
}
const c = creature(w, 19, 3),
  trail = hunt(w, l);
const transfer = (life) =>
  readWorld(
    exportWorld({
      seed: 732,
      x: c.x,
      z: c.z,
      hour: 9,
      yaw: 0,
      life,
      seen: [],
      changes: {},
      pins: [],
    }),
  ).life;
trail.remains(c);
const loaded = transfer(l);
assert.match(hunt(w, loaded).action(c, "read"), /Bone/);
assert.equal(loaded.bag.bone, 1);
assert.doesNotMatch(hunt(w, transfer(loaded)).action(c, "read"), /Bone/);
l.carcasses[0].until = 1;
assert.doesNotMatch(hunt(w, transfer(l)).action(c, "read"), /Bone/);
const sparse = survey([]);
for (let i = 0; i <= maxPages; i++) sparse.add(i * 16, 0);
assert(sparse.full);
assert.equal(sparse.keys().length, maxPages);
const db = new Map(),
  nodes = new Map();
globalThis.document = {
  getElementById(id) {
    if (!nodes.has(id)) nodes.set(id, { click() {}, showModal() {} });
    return nodes.get(id);
  },
};
globalThis.localStorage = {
  getItem: (k) => db.get(k) ?? null,
  setItem: (k, v) => db.set(k, v),
};
const key = "wild.1.732",
  bits = btoa(String.fromCharCode(...Array(32).fill(255)));
const pages = Array.from(
  { length: 7812 },
  (_, i) => [Math.trunc(i / 84), i % 84].join(",") + ":" + bits,
);
const raw = JSON.stringify({
  seed: 732,
  hour: 6,
  x: 0,
  z: 0,
  yaw: 0,
  changes: {},
  seen: [],
  pins: [],
  pages,
});
db.set(key, raw);
const j = journal(new URLSearchParams());
j.discover(-168, 0);
j.discover(-226, 0);
assert.equal(j.seen.size, maxCells);
j.data.hour = 9;
j.save();
assert.match(nodes.get("warning").textContent, /Map full/);
assert.equal(db.get(key + ".prior"), raw);
const result = readWorld(db.get(key));
assert.equal(result.seen.length, maxCells);
assert.equal(result.hour, 9);
j.data.hour = 25;
j.save();
assert.equal(JSON.parse(db.get(key)).hour, 9);
console.log(
  "PASS 5.11 melee migration, hazard grace, station reach, carcasses, map limits and invalid write",
);
