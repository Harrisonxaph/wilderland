// Fixed Cloud CPU workload, independent of GPU or browser frame times.
import assert from "node:assert/strict";
import { generate } from "./world.ts";
import { obstacles } from "./obstacles.ts";
import { restore } from "./provisions.ts";
const world = generate(732);
const nodes = [];
for (let i = -3; i <= 0; i++)
  for (let j = -1; j < 3; j++)
    for (const n of world.populate(i, j))
      if (Math.abs(n.x + 75) < 35 && Math.abs(n.z - 70) < 35) nodes.push(n);
const grid = obstacles(world, restore(), {});
grid.index(nodes);
const queries = Array.from({ length: 20000 }, (_, i) => [
  -110 + 70 * world.hash(i, 1),
  35 + 70 * world.hash(i, 2),
]);
function linear(x, z) {
  return nodes.some(
    (n) =>
      (x - n.x) ** 2 + (z - n.z) ** 2 <
      (n.s * (n.tree ? 0.18 : 0.71) + 0.34) ** 2,
  );
}
const indexed = (x, z) => grid.blocked(x, 0, z, true);
for (const [x, z] of queries) assert.equal(indexed(x, z), linear(x, z));
function run(fn) {
  let hits = 0;
  const start = performance.now();
  for (const [x, z] of queries) if (fn(x, z)) hits++;
  return { ms: performance.now() - start, hits };
}
function median(fn) {
  run(fn);
  return Array.from({ length: 7 }, () => run(fn)).sort(
    (a, b) => a.ms - b.ms,
  )[3];
}
console.log({
  nodes: nodes.length,
  queries: queries.length,
  linear: median(linear),
  indexed: median(indexed),
});
