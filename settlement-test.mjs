import { fixture } from "./homestead.ts";
import assert from "node:assert/strict";
import * as T from "three";
import { generate, recover, disturb, biomes } from "./world.ts";
import { restore, craft, recipes, near, endure, give } from "./provisions.ts";
import { sites } from "./activities.ts";
import { exportWorld, readWorld } from "./backups.ts";
import { obstacles } from "./obstacles.ts";
import { structure, settlementView } from "./buildingArt.ts";
import {
  plan,
  build,
  demolish,
  removal,
  toggleDoor,
  parts,
  local,
  sheltered,
  spawnPoint,
  surface,
  moveHome,
  transfer,
  tend,
  grow,
  canReach,
  heldNodes,
  validHome,
  crops,
  obstructs,
} from "./settlement.ts";

const w = generate(732),
  p = { x: 0, z: 0, y: w.floorAt(0, 0) };
function provision() {
  const l = restore();
  give(l, {
    log: 400,
    stone: 300,
    fiber: 100,
    quartz: 30,
    berry: 9,
    leaf: 9,
    iron: 7,
    meat: 2,
  });
  return l;
}
function nodesAt(x, z) {
  const nodes = [];
  for (let i = Math.floor((x - 16) / 48); i <= Math.floor((x + 16) / 48); i++)
    for (let j = Math.floor((z - 16) / 48); j <= Math.floor((z + 16) / 48); j++)
      nodes.push(...w.populate(i, j));
  return nodes;
}
const nodes = nodesAt(0, 0);
const changes = {},
  l = provision();
const raw = {
  seed: 732,
  x: 0,
  z: 0,
  yaw: 0,
  hour: 9,
  changes,
  seen: [],
  pins: [{ name: "Camp", x: 0, z: 0 }],
  notes: [],
  life: restore(),
};
const roundtrip = (s) => readWorld(exportWorld(s));
assert.deepEqual(roundtrip(raw).life, raw.life);
const args = (k, x = 0, z = -4, dir = 0, mat = "timber") => [
  w,
  changes,
  nodes,
  p,
  { x, z },
  k,
  mat,
  dir,
];
function add(...a) {
  const result = build(l, ...args(...a));
  assert.equal(result.reason, "", a.join() + " " + result.reason);
  return result.piece;
}
function reject(...a) {
  const snapshot = structuredClone(l);
  const result = build(l, ...args(...a));
  assert(result.reason, a.join());
  assert.deepEqual(l, snapshot);
}
reject("wall");
reject("roof");
reject("stairs");
reject("foundation", 16, 1);
assert(build(restore(), ...args("foundation")).reason.includes("Need"));
const stoneWorker = provision();
delete stoneWorker.gear.pick;
assert.match(
  build(stoneWorker, ...args("foundation", 0, -4, 0, "stone")).reason,
  /pick/,
);
const timberBefore = l.bag.log;
const deck = add("foundation");
assert.equal(l.bag.log, timberBefore - 4);
reject("foundation");
reject("foundation", 1, -4);
const floor = add("floor"),
  door = add("door"),
  glass = add("window", 0, -4, 1, "stone");
reject("roof");
reject("door");
reject("stairs", 0, -4, 1);
const back = add("wall", 0, -4, 2, "stone");
const roof = add("roof");
assert(removal(l, back));
assert(removal(l, deck));
const inside = { x: 0, z: -4, y: deck.y };
assert(!sheltered(l.home, inside));
const side = add("window", 0, -4, 3);
assert(sheltered(l.home, inside));
const stairs = add("stairs");
assert(Math.abs(surface(l.home, 0, -1, p.y) - 0.5 * (p.y + deck.y)) < 1e-6);
assert.equal(surface(l.home, 0, -4, -1), deck.y + 0.046);
reject("chest", 0, -3);
assert(obstructs(l.home, 0, deck.y + 1, -2, true));
const blocked = { x: 0, y: deck.y, z: -1.85 };
moveHome(l.home, blocked, 0, -1.55);
assert.equal(blocked.z, -1.55);
assert(toggleDoor(l.home, door, p));
assert(!toggleDoor(l.home, door, { x: 0, z: -2 }));
assert(!sheltered(l.home, inside));
assert(!obstructs(l.home, 0, deck.y + 1, -2, true));
assert(obstructs(l.home, 1.3, deck.y + 1, -2, true));
assert(toggleDoor(l.home, door, p));
assert(obstacles(w, l, changes).obscured(inside, p));
const climate = {
  zone: "Mountains",
  rain: 1,
  night: true,
  swimming: false,
  sheltered: false,
  fire: false,
  busy: false,
  moving: false,
};
endure(l, 10, climate);
assert(l.chill > 15);
endure(l, 20, { ...climate, sheltered: sheltered(l.home, inside) });
assert.equal(l.chill, 0);
const bed = add("bed", -1, -4),
  chest = add("chest", 1, -5);
reject("chest", 1, -5);
assert.equal(surface(l.home, -1, -4, -1), deck.y + 0.65);
assert(!canReach(l.home, p, chest));
assert(canReach(l.home, inside, chest));
l.home.spawn = bed.id;
assert.deepEqual(spawnPoint(l.home), { x: -1, z: -4, yaw: 0 });
const count = l.bag.log;
assert(transfer(l, chest, "log", 10));
assert(!transfer(l, chest, "log", -11));
assert(!transfer(l, chest, "axe", 1));
assert(!transfer(l, chest, "log", 10000));
assert(transfer(l, chest, "log", -3));
assert.equal(l.bag.log, count - 7);
assert(demolish(l, chest));
assert.equal(chest.store.log, 7);
const plot = add("plot", 2, 1);
for (const id of Object.keys(crops)) {
  if (!l.bag[id]) give(l, { [id]: 1 });
  const start = Date.now(),
    before = l.bag[id];
  assert(tend(l, plot, id, start));
  assert(!tend(l, plot, id, start + 1000));
  assert(demolish(l, plot));
  const when = start + crops[id].minutes * 60000;
  assert.equal(grow(plot, when), 1);
  assert(tend(l, plot, id, when));
  assert.equal(l.bag[id], before + crops[id].yield - 1);
}
assert(tend(l, plot, "berry"));
reject("forge", -2, 1);
add("bench", -2, 1);
const bench = add("bench", 4, 0);
assert(near(l, { ...bench, x: 6 }, "bench"));
const fire = add("fire", 2, 3);
const still = add("still", 1, -3);
const forge = add("forge", 0, 3);
for (const [spot, key] of [
  [bench, "bow"],
  [fire, "roast"],
  [forge, "ingot"],
  [still, "tonic"],
]) {
  assert(
    craft(
      l,
      recipes.find((r) => r.out === key),
      spot,
      true,
    ),
    key,
  );
}
l.bag.fire = 1;
assert(
  sites(l, "fire", w, p, 0, nodes).every(
    (q) => Math.hypot(q.x + 2, q.z - 1) > 1,
  ),
);
const fence = add("fence", -2, -1);
assert(obstructs(l.home, -2, p.y, -1, true));
const worldFile = { ...raw, life: l };
const restored = roundtrip(worldFile).life;
assert.deepEqual(restored, l);
assert.deepEqual(spawnPoint(restored.home), spawnPoint(l.home));
assert.equal(restored.home.pieces.find((q) => q.id === plot.id).crop, "berry");
assert.equal(restored.home.pieces.find((q) => q.id === chest.id).store.log, 7);
for (const bad of [
  { kind: "palace" },
  { dir: 5 },
  { x: NaN },
  { id: bed.id },
  { store: { log: -1 } },
  { store: { axe: 1 } },
  { crop: "unknown" },
]) {
  const copy = structuredClone(worldFile);
  Object.assign(
    copy.life.home.pieces.find((q) => q.kind === "chest"),
    bad,
  );
  assert.throws(() => roundtrip(copy));
}
assert.deepEqual(
  new Set(l.home.pieces.map((q) => q.kind)),
  new Set(Object.keys(parts).filter((k) => !fixture(k))),
);
const scene = new T.Scene(),
  view = settlementView(scene, new T.Texture(), l);
view.update(p, false);
const batches = view.group.children.length;
assert(batches > 0 && batches <= 4);
const totals = [0, 0];
for (const q of l.home.pieces)
  for (const detail of [false, true]) {
    const g = structure(q, detail);
    for (const a of Object.values(g.attributes))
      assert(a.array.every(Number.isFinite));
    g.computeBoundingSphere();
    assert(g.boundingSphere.radius < 10);
    totals[Number(detail)] += g.attributes.position.count / 3;
    g.dispose();
  }
let disposed = 0;
for (const mesh of view.group.children)
  mesh.geometry.addEventListener("dispose", () => disposed++);
view.update({ ...p, x: 4096 }, false);
assert.equal(disposed, batches);
assert.equal(view.group.children.length, 0);
assert(!local(l.home, 4096, 0).length);
view.update(p, false);
assert.equal(view.group.children.length, batches);
view.preview(floor);
view.preview();
assert(validHome(l.home));
assert.equal(demolish(l, bed), "");
assert(!spawnPoint(l.home));
assert.equal(demolish(l, roof), "");
assert(!sheltered(l.home, inside));
assert.equal(demolish(l, fence), "");
assert(!obstructs(l.home, -2, p.y, -1, true));
console.log("Settlement systems, save transfer, legacy worlds, streaming", {
  batches,
  triangles: totals,
});

const available = new Set(),
  covered = new Set();
for (let i = -3; i <= 3 && available.size < 5; i++)
  for (let j = -3; j <= 3 && available.size < 5; j++) {
    const nodes = w.populate(i, j);
    for (let x = i * 48 + 5; x < i * 48 + 44; x += 3)
      for (let z = j * 48 + 5; z < j * 48 + 44; z += 3) {
        const y = w.floorAt(x, z),
          region = w.zone(x, z, y);
        if (available.has(region)) continue;
        const state = provision(),
          player = { x, y, z: z + 4 },
          at = { x, z };
        const touched = {};
        const before = plan(
          state,
          w,
          touched,
          nodes,
          player,
          at,
          "foundation",
          "stone",
          0,
        );
        if (before.reason && !/tree|deposit/.test(before.reason)) continue;
        for (const n of nodes)
          if (Math.hypot(n.x - x, n.z - z) < 5)
            disturb(touched, n.id, n.tree ? "tree" : "mineral", 1000);
        const a = build(
          state,
          w,
          touched,
          nodes,
          player,
          at,
          "foundation",
          "stone",
          0,
        );
        if (a.reason) continue;
        available.add(region);
        if (before.reason) {
          assert(a.piece.cleared?.length);
          covered.add(region);
          recover(touched, 1e9, heldNodes(state.home));
          assert(touched[a.piece.cleared[0]]);
          assert(!demolish(state, a.piece));
          recover(touched, 1e9, heldNodes(state.home));
          assert(!Object.keys(touched).length);
        }
      }
  }
assert.deepEqual(available, new Set(Object.keys(biomes)));
assert(covered.size);
for (const site of w.ruins.nearby(0, 0, 700)) {
  assert(
    plan(provision(), w, {}, [], site, site, "foundation", "timber", 0).reason,
  );
}
assert(
  plan(
    provision(),
    w,
    {},
    [],
    { x: -72, z: 59, y: 0 },
    { x: -72, z: 59 },
    "foundation",
    "timber",
    0,
  ).reason,
);
console.log(
  "All five biomes, site protection and held regrowth",
  [...available],
  covered.size,
);

// A shared opening should propagate shelter and an open exterior door
// across both rooms, including across the spatial index boundary.
const hall = provision(),
  flat = { ...w, floorAt: () => 3, surfaceAt: () => 0 };
function room(k, x, dir = 0) {
  const result = build(
    hall,
    flat,
    {},
    [],
    { x: 0, z: 5, y: 3 },
    { x, z: 0 },
    k,
    "timber",
    dir,
  );
  assert.equal(result.reason, "");
  return result.piece;
}
const west = room("foundation", -2),
  east = room("foundation", 3);
assert.equal(east.x, 2);
assert.equal(east.y, west.y);
for (const x of [-2, 2]) {
  room("wall", x, 0);
  room("window", x, 2);
  room("roof", x);
}
room("wall", -2, 3);
const exit = room("door", 2, 1);
assert(sheltered(hall.home, west));
assert(sheltered(hall.home, east));
assert(toggleDoor(hall.home, exit, p));
assert(!sheltered(hall.home, west));
room("wall", -2, 1);
assert(sheltered(hall.home, west));
assert(!sheltered(hall.home, east));
const orphan = structuredClone(hall.home);
orphan.pieces.shift();
assert(!validHome(orphan));
const repeated = structuredClone(hall.home);
repeated.pieces.push({
  ...exit,
  id: ++repeated.serial,
  kind: "wall",
  open: undefined,
});
assert(!validHome(repeated));
console.log(
  "Joined rooms, snapped heights, door clearance and structural restore checks passed",
);

// The first cabin described in the player guide uses only starter gear.
for (const material of ["timber", "stone"]) {
  const player = restore(),
    stock =
      material === "timber"
        ? { log: 20, fiber: 3 }
        : { stone: 25, log: 2, fiber: 3 };
  give(player, stock);
  const start = structuredClone(player.bag);
  for (const [kind, dir] of [
    ["foundation", 0],
    ["door", 0],
    ["wall", 1],
    ["wall", 2],
    ["wall", 3],
    ["roof", 0],
  ]) {
    const proposal = build(player, ...args(kind, 0, -4, dir, material));
    assert.equal(proposal.reason, "");
  }
  for (const id of Object.keys(stock)) assert(!player.bag[id], id);
  assert(sheltered(player.home, inside));
  for (const q of [...player.home.pieces].reverse())
    assert.equal(demolish(player, q), "");
  assert.deepEqual(player.bag, start);
}
console.log(
  "Starter tools, first cabin and full salvage passed in both materials",
);
