import assert from "node:assert/strict";
import { friends, pets, active, validStable } from "./companions.ts";
import { generate } from "./world.ts";
import { restore, give, revive } from "./provisions.ts";
import { readWorld, exportWorld } from "./backups.ts";
const w = generate(732),
  l = restore(),
  p = { x: 0, y: 2, z: 0 };
let jam = false;
const a = friends(w, l, p, () => jam),
  tick = (herd = [], strike = () => {}, ship = false) =>
    a.tick(0.12, 0, false, ship, herd, strike);
for (const kind of pets) {
  let b;
  for (let i = 0; i < 40 && !b; i++) {
    p.x = (i % 5) * 25;
    p.z = Math.floor(i / 5) * 25;
    for (let j = 0; j < 10; j++) tick();
    b = a.wild.find((v) => v.kind === kind);
  }
  assert(b);
  Object.assign(p, { x: b.x, y: b.y, z: b.z });
  assert.match(a.feed(kind), /Offer/);
  give(l, kind === "hound" ? { meat: 1 } : { apple: 1 });
  a.feed(kind);
  const f = l.stable[kind];
  assert.equal(active(l), f);
  assert(validStable(l));
  assert.equal(
    Object.values(l.stable).filter((f) => f.order === "follow").length,
    1,
  );
  if (kind === "horse") {
    a.order(f, "ride");
    assert(a.riding);
    tick([], () => {}, true);
    assert(!a.riding);
  }
  if (kind === "hound") {
    a.order(f, "defend");
    const enemy = { ...p, wolf: true, hp: 50, angry: true, windup: 0.14 };
    let hits = 0;
    for (let i = 0; i < 65; i++) tick([enemy], () => hits++);
    assert(hits > 0 && f.hp === 0 && f.recovery > 0 && !active(l));
    for (let i = 0; i < 390; i++) tick();
    assert(f.hp > 0);
    a.order(f, "passive");
    tick([enemy], () => assert.fail("passive bite"));
  }
}
const ewe = l.stable.ewe;
jam = true;
p.x += 6;
const before = ewe.x;
for (let i = 0; i < 40; i++) tick();
assert.equal(ewe.x, before);
jam = false;
for (let i = 0; i < 70; i++) tick();
assert.notEqual(ewe.x, before);
ewe.name = "Pip";
const q = readWorld(
  exportWorld({
    seed: 732,
    changes: {},
    seen: [],
    pins: [],
    life: l,
    ...p,
    hour: 9,
    yaw: 0,
  }),
);
assert.deepEqual(q.life.stable, l.stable);
ewe.y = 0.3;
revive(l);
assert.deepEqual([ewe.x, ewe.y, ewe.z], [ewe.home.x, ewe.home.y, ewe.home.z]);
assert(!active(l) && l.stable.ewe.name === "Pip");
l.stable.ewe.order = "ride";
assert(!validStable(l));
console.log(
  "PASS three pet species, food, one active, commands, boat transition, blocked recovery, injury, save and death",
);
