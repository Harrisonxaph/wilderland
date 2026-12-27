import assert from "node:assert/strict";
import { restore, give, use, validPlans } from "./provisions.ts";
import { project, shopping, departure, restock } from "./expedition.ts";
import { fabricate, designs } from "./craftwork.ts";
import { recordKit } from "./packing.ts";
import { begin, advance } from "./activities.ts";
const l = restore(),
  p = { x: 0, y: 1, z: 0 };
l.pattern = "skinner";
l.favourites = ["skinner", "arrow"];
assert(validPlans(l));
assert(!validPlans({ ...l, pattern: "bad" }));
assert.equal(project(restore(l)).out, "skinner");
give(l, { fiber: 2, flint: 2 });
assert.equal(shopping(project(l), l.bag).short.pitch, 1);
const make = () =>
  fabricate(
    l,
    p,
    designs.findIndex((d) => d.out === "skinner"),
    false,
    1,
    false,
    true,
  );
const stock = { ...l.bag };
assert.match(make(), /Need/);
assert.deepEqual(l.bag, stock);
give(l, { pitch: 1 });
assert.match(make(), /Made/);
assert.equal(l.bag.cord, 5);
assert.equal(l.bag.skinner, 1);
assert(!l.gear.blade);
give(l, { arrow: 75, bandage: 9 });
recordKit(l, 0, "<wood>");
give(l, { arrow: -60, bandage: -8 });
const q = {
  kind: "chest",
  id: 1,
  ...p,
  x: 1,
  dir: 0,
  mat: "timber",
  store: { arrow: 27, bandage: 3 },
  label: "<b>",
};
l.home = { pieces: [q], serial: 1 };
assert.equal(restock(l, p, 0).length, 2);
assert(!departure(l, p).includes("<wood>"));
assert(departure(l, p).includes("&lt;b&gt;"));
assert.equal(l.bag.arrow, 15);
restock(l, p, 0, true);
assert.equal(l.bag.arrow, 40);
assert.equal(l.bag.bandage, 4);
assert.equal(q.store.arrow, 2);
assert(!restock(l, p, 0, true).length);
give(l, { spinner: 1 });
use(l, "spinner");
const t = {
  ...p,
  tag: "water",
  region: "Woodland",
  label: "Fishing spot",
  id: "test",
};
const job = begin(t, l, p, 0.3, { rain: 1, night: true });
advance(job, job.duration + 0.1, l, p, {}, true, true);
assert.equal(restore(l).catches[0].fish, "trout");
assert(l.catches[0].night && l.catches[0].rain);
assert(!validPlans({ ...l, catches: [{ ...l.catches[0], rod: "fake" }] }));
console.log(
  "PASS 5.13 pattern tracking, shortages, auto parts, atomic debit, restock limits, escaped labels and angler notes",
);
import { generate } from "./world.ts";
import { observations, validNotes } from "./observations.ts";
import { shelterGap } from "./settlement.ts";
const notes = [],
  w = generate(732),
  visit = observations(w, notes);
const record = (x) =>
  visit(
    { x, y: w.floorAt(x, 0), z: 0 },
    "Meadows",
    4,
    false,
    undefined,
    [],
    [],
    0,
    undefined,
    "cistern",
  );
record(0);
record(1);
const entry = notes.find((t) => t.id === "site-cistern");
assert(!entry.second);
record(121);
record(415);
assert.equal(entry.x, 0);
assert.equal(entry.second.x, 121);
assert(validNotes(notes));
assert(!validNotes([{ ...entry, second: {} }]));
const foundation = { ...p, kind: "foundation", id: 1, dir: 0 };
assert.match(shelterGap({ pieces: [foundation] }, p), /roof/);
assert.match(
  shelterGap(
    { pieces: [foundation, { ...foundation, id: 2, kind: "roof" }] },
    p,
  ),
  /south/,
);
console.log(
  "PASS 5.14 shelter diagnostics and stable first and second sightings",
);
