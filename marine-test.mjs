import assert from "node:assert/strict";
import { generate } from "./world.ts";
import {
  kinds,
  navigation,
  ships,
  hold,
  validFleet,
  range,
  wind,
} from "./marine.ts";
import { restore, give, use, revive, recipes, craft } from "./provisions.ts";
import { readWorld, exportWorld } from "./backups.ts";
const w = generate(732),
  other = generate(732);
const list = w.islands.nearby(0, 0, 820);
assert.deepEqual(list, other.islands.nearby(0, 0, 820));
assert.equal(new Set(list.map((s) => s.kind)).size, 3);
for (const s of list) {
  assert(w.floorAt(s.x, s.z) > 0.5);
  assert(w.floorAt(s.x, s.z + 19) < -1);
  let last = w.floorAt(s.x, s.z);
  for (let t = 1; t <= 16; t++) {
    const y = w.floorAt(s.x, s.z + t);
    if (last > -0.92 && y > -0.92) assert(Math.abs(y - last) < 1.15);
    last = y;
  }
}
for (const k of kinds) {
  const l = restore(),
    s = list[0],
    p = { x: s.x, y: 0, z: s.z + 20 },
    n = navigation(w, l, p);
  const r = recipes.find((q) => q.out === k);
  give(l, { ...r.inputs });
  l.stations.bench = { ...p };
  craft(l, r, p, true);
  assert(l.bag[k]);
  use(l, k);
  assert(n.step(0, -1, 0, 0.04, 1, 0));
  const h = n.hull;
  give(l, { stone: 90, log: 1 });
  assert(!hold(l, k, "stone", 90, p) && hold(l, k, "stone", 2, p));
  assert.equal(l.bag.stone, 88);
  for (let j = 0; j < 150; j++) n.step(0, -1, 0, 0.04, 1, 0.7);
  assert(w.floorAt(p.x, p.z) < -1 && h.hp < ships[k].hp);
  n.command(k, "anchored");
  const before = { ...p };
  n.step(1, 0, 0, 0.04, 1, 1);
  assert.deepEqual(p, before);
  const restored = readWorld(
    exportWorld({
      life: l,
      seed: 732,
      ...p,
      yaw: 0,
      hour: 10,
      pins: [],
      seen: [],
      changes: {},
    }),
  );
  const life = restored.life;
  assert(validFleet(life) && life.fleet[k].hold.stone === 2);
  const again = navigation(w, life, p);
  again.step(0, 0, 0, 0.04, 1, 0.7);
  assert.equal(again.active, k);
  assert(again.command(k, "repair"));
  again.leave();
  revive(life);
  assert(!life.gear.vessel);
  p.z += 100;
  assert(!hold(life, k, "stone", -2, p));
  again.command(k, "recover");
  Object.assign(p, before);
  assert(again.board(k, 0));
  assert(hold(life, k, "stone", -2, p));
  assert.equal(life.bag.stone, 90);
  life.fleet[k].hold.stone = -1;
  assert(!validFleet(life));
}
console.log(
  "PASS three hulls, shore collision, cargo, repairs, death, recall and",
  list.length,
  "islands",
);
