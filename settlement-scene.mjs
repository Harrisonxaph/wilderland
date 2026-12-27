// Isolated review fixture. Output is a save, never bundled into the game.
import { generate, disturb } from "./world.ts";
import { restore, give } from "./provisions.ts";
import { build, tend } from "./settlement.ts";
import assert from "node:assert/strict";
const w = generate(732),
  life = restore(),
  changes = {},
  nodes = w.populate(-1, 0);
give(life, {
  log: 400,
  stone: 300,
  fiber: 140,
  quartz: 30,
  berry: 9,
  leaf: 9,
  iron: 7,
  meat: 2,
});
for (const n of nodes)
  if (n.x >= -30 && n.x <= -8 && n.z >= 10 && n.z <= 33)
    disturb(changes, n.id, n.tree ? "tree" : "mineral");
function place(kind, x, z, dir = 0, mat = "timber") {
  const px = kind === "forge" || kind === "still" ? -18 : x + 3;
  const p = { x: px, z: z + 1.5, y: w.floorAt(px, z + 1.5) };
  const result = build(life, w, changes, nodes, p, { x, z }, kind, mat, dir);
  assert(!result.reason, [kind, x, z, result.reason].join(" "));
  return result.piece;
}
for (const [x, z, mat] of [
  [-13, 16, "timber"],
  [-22, 14, "stone"],
]) {
  place("foundation", x, z, 0, mat);
  place("floor", x, z, 0, mat);
  place("door", x, z, 0, mat);
  place("window", x, z, 1, mat);
  place("wall", x, z, 2, mat);
  place("window", x, z, 3, mat);
  place("roof", x, z, 0, mat);
  if (mat === "timber") place("stairs", x, z, 0, mat);
  place("chest", x + 1, z - 1);
  const bed = place("bed", x - 1, z);
  if (mat === "timber") life.home.spawn = bed.id;
}
place("bench", -18, 16);
place("forge", -18, 14);
place("still", -18, 18);
place("fire", -16, 20);
place("bench", -25, 18);
for (const [i, id] of ["berry", "fiber", "leaf"].entries()) {
  for (const z of [20, 22]) {
    const plot = place("plot", -21 - i * 2, z);
    assert(tend(life, plot, id, Date.now() - 400000));
  }
}
for (let x = -26; x <= -20; x += 2) place("fence", x, 24);
for (let z = 19; z < 24; z += 2) place("fence", -27, z, 1);
for (let z = 17; z <= 23; z += 2) place("fence", -9, z, 1, "stone");
export const fixtureSave = JSON.stringify({
  seed: 732,
  x: -17,
  z: 27,
  yaw: 0,
  hour: 10,
  changes,
  seen: [],
  pins: [],
  life,
});
if (import.meta.main) console.log(fixtureSave);
