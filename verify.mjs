import assert from "node:assert/strict";
import * as T from "three";
import { generate, biomes, regen, disturb, recover } from "./world.ts";
import { stream } from "./stream.ts";
const w = generate(732);
assert.notEqual(generate(999).height(12, 9), w.height(12, 9));
const scene = new T.Scene(),
  s = stream(scene, w, new T.Texture());
const nodes = s.load(0, 0);
assert.equal(scene.children.length, 49);
assert.equal(s.load(0, 0), undefined);
const get = (x, z) => s.tiles.get(x + "," + z).mesh.geometry.attributes;
let edges = 0;
for (let a = -3; a <= 3; a++)
  for (let b = -3; b <= 3; b++) {
    const tile = get(a, b);
    for (let i = 0; i < 25; i++) {
      const check = (other, j, k) => {
        for (const [attr, component] of [
          ["position", "getY"],
          ["normal", "getX"],
          ["normal", "getY"],
          ["normal", "getZ"],
          ["color", "getR"],
        ]) {
          const read = component === "getR" ? "getX" : component;
          assert.equal(tile[attr][read](j), other[attr][read](k));
        }
        edges++;
      };
      if (a < 3) check(get(a + 1, b), i * 25 + 24, i * 25);
      if (b < 3) check(get(a, b + 1), 600 + i, i);
    }
  }
const ray = new T.Raycaster(new T.Vector3(), new T.Vector3(0, -1, 0));
scene.updateMatrixWorld();
for (let i = 0; i < 90; i++) {
  const x = Math.sin(i) * 117 + 0.31,
    z = Math.cos(i) * 128 + 0.29;
  ray.ray.origin.set(x, 100, z);
  const hit = ray.intersectObjects(scene.children)[0];
  assert(Math.abs(hit.point.y - w.floorAt(x, z)) < 0.00001);
}
const sample = {};
for (const n of nodes) {
  const k = n.region;
  sample[k] ??= { trees: 0, deposits: 0 };
  sample[k][n.tree ? "trees" : "deposits"]++;
}
for (const k in biomes) assert(sample[k]?.trees && sample[k]?.deposits, k);
for (const [x, z] of [
  [48, 0],
  [-49, 100],
  [3048, -2300],
  [-500, 32],
]) {
  s.load(x, z);
  assert.equal(scene.children.length, 49);
}
assert.deepEqual(s.load(0, 0), nodes);
for (const kind in regen) {
  const changes = {};
  disturb(changes, "unit", kind, 1000);
  const expiry = 1000 + regen[kind] * 1000;
  assert.equal(recover(changes, expiry - 1), false);
  assert.equal(recover(changes, expiry), true);
  assert.deepEqual(changes, {});
}
console.log({ edges, sample, raycasts: 90, tiles: s.tiles.size });
const habitats = new Set();
for (let x = -144; x < 144; x += 4)
  for (let z = -144; z < 144; z += 4) habitats.add(w.habitat(x, z));
for (const b of Object.values(biomes)) assert(habitats.has(b.habitat));
console.log(habitats);
