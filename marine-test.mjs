import { yieldFor } from "./activities.ts";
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
  if (k === "boat")
    assert.equal(
      yieldFor({ ...p, tag: "water", region: "Coastlands" }, l).fish,
      2,
    );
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
{
  const sea = { ...w, floorAt: () => -6, surfaceAt: () => 0 },
    p = { x: 0, z: 0 },
    l = restore(),
    n = navigation(sea, l, p),
    yaw = wind(w, 4);
  give(l, { cutter: 1 });
  assert(n.board("cutter", yaw));
  function run() {
    for (let i = 0; i < 50; i++)
      n.step(-Math.sin(yaw), -Math.cos(yaw), yaw, 0.04, 4, 0);
    return n.speed;
  }
  assert(run() > 11);
  n.command("cutter", "reef");
  assert(run() < 6 && n.speed > 5);
  n.hull.hp = 0;
  assert(run() < 2 && n.speed > 1.7);
  n.step(-Math.cos(yaw), Math.sin(yaw), yaw, 0.04, 4, 0);
  assert(n.hull.yaw > yaw);
  assert(!n.command("cutter", "moored"));
  l.home = { pieces: [{ kind: "dock", x: p.x + 3, z: p.z }] };
  assert(n.command("cutter", "moored") && !n.active);
  assert.equal(l.fleet.cutter.state, "moored");
}
console.log(
  "PASS three hulls, shore collision, cargo, repairs, death, recall and",
  list.length,
  "islands",
);

// Export from 6.4 (af90afa), including a timber foundation and equipped raft.
{
  const legacy = `{"format":"wilderland.world","version":1,"world":{"seed":732,"x":518,"z":212,"hour":13,"dayIndex":3,"life":{"bag":{"knife":1,"axe":1,"pick":1,"rod":1,"bread":2,"raft":1,"log":6,"stone":3},"gear":{"weapon":"knife","axe":"axe","pick":"pick","rod":"rod","vessel":"raft"},"hp":100,"energy":100,"food":90,"chill":0,"stations":{},"harvests":0,"recent":["stone","log","raft"],"home":{"serial":1,"pieces":[{"x":0,"z":-4,"y":4.493278442978329,"kind":"foundation","mat":"timber","dir":0,"id":1,"drop":2.0752871948797265}]}},"yaw":0,"changes":{},"pins":[{"name":"Camp","x":0,"z":0}],"seen":["0,0"]}}`;
  const original = JSON.parse(legacy).world;
  const s = readWorld(legacy);
  assert(!s.life.fleet && !s.life.stable);
  const n = navigation(w, s.life, s);
  assert(n.step(0, 0, 0, 0.04, 85, 0));
  assert.equal(n.active, "raft");
  assert.equal(n.hull.hp, ships.raft.hp);
  const updated = readWorld(exportWorld(s));
  for (const key of ["seed", "dayIndex", "pins", "seen", "changes"])
    assert.deepEqual(updated[key], original[key]);
  assert.deepEqual(updated.life.home, original.life.home);
  assert.deepEqual(updated.life.bag, original.life.bag);
  assert.deepEqual(updated.life.fleet.raft, n.hull);
  console.log(
    "PASS 6.4 exported foundation, raft migration, day and map continuity",
  );
}
{
  const sea = { ...w, floorAt: () => -8, surfaceAt: () => 0 },
    p = { x: 0, z: 0 },
    l = restore(),
    n = navigation(sea, l, p);
  give(l, { raft: 1, boat: 1 });
  assert(n.board("raft", 0));
  for (let i = 0; i < 200; i++) n.step(0, -1, 0, 0.04, 1, 0);
  const distance = -p.z;
  assert(distance > 30 && Math.abs(n.hull.wear - distance) < 1e-6);
  n.leave();
  assert(n.board("boat", 0));
  n.step(0, -1, 0, 0.04, 1, 0);
  assert(n.hull.wear < 1);
  n.leave();
  const copy = restore(JSON.parse(JSON.stringify(l)));
  const next = navigation(sea, copy, p);
  assert(next.board("raft", 0));
  for (let i = 0; i < 340; i++) next.step(0, -1, 0, 0.04, 1, 0);
  assert.equal(next.hull.hp, ships.raft.hp - 1);
  assert(next.hull.wear > 3 && next.hull.wear < 15);
  next.hull.wear = 90;
  assert(!validFleet(copy));
  assert(Math.cos(wind({ hash: (i) => (i ? 0.01 : 0.99) }, 1.5)) > 0.999);
  console.log(
    "PASS independent vessel fatigue, carry after restore and northerly wind",
  );
}
