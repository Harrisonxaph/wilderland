import assert from "node:assert/strict";
import * as T from "three";
import { generate } from "./world.ts";
import { distantInstances } from "./distant.ts";
import { stream } from "./stream.ts";
import { depthView } from "./depthView.ts";
import { layout } from "./depth.ts";
const land = generate(732),
  scene = new T.Scene(),
  tex = new T.Texture();
const s = stream(scene, land, tex);
s.load(0, 0);
const initial = new Set([...s.tiles.values()].map((t) => t.mesh.geometry));
const clean = stream(new T.Scene(), generate(732), tex);
clean.load(0, 0);
for (let i = 0; i < 6; i++) {
  for (const [x, z] of [
    [48, 48],
    [144, -96],
    [-240, 96],
    [0, 0],
  ]) {
    s.load(x, z);
    assert.equal(s.tiles.size, 49);
    for (const t of s.tiles.values()) assert(initial.has(t.mesh.geometry));
  }
  for (const [id, t] of s.tiles) {
    const a = t.mesh.geometry,
      b = clean.tiles.get(id).mesh.geometry;
    for (const k of Object.keys(a.attributes))
      assert.deepEqual(a.attributes[k].array, b.attributes[k].array, k);
    assert.deepEqual(a.index.array, b.index.array);
  }
}
console.log(
  "PASS 24 streaming handovers, 49 reused geometries and byte-identical return including water, caves and normals",
);
const crown = new T.InstancedMesh(new T.BoxGeometry(), undefined, 4),
  wood = new T.InstancedMesh(new T.BoxGeometry(), undefined, 4);
wood.castShadow = crown.castShadow = true;
const forest = distantInstances([crown], wood);
for (const z of [-6, 7, 10])
  forest.add(crown, new T.Matrix4().makeTranslation(0, 0, z), new T.Color());
const camera = new T.PerspectiveCamera(60, 1, 0.01, 100),
  frustum = new T.Frustum();
const turn = (yaw) => {
  camera.rotation.y = yaw;
  camera.updateMatrixWorld();
  frustum.setFromProjectionMatrix(
    new T.Matrix4().multiplyMatrices(
      camera.projectionMatrix,
      camera.matrixWorldInverse,
    ),
  );
  forest.select(frustum);
};
turn(0);
for (const g of [crown, wood]) {
  assert.equal(g.count, 1);
  g.onBeforeShadow();
  assert.equal(g.count, 3);
  g.onAfterShadow();
  assert.equal(g.count, 1);
}
turn(Math.PI);
assert.equal(wood.count, 2);
assert.equal(crown.count, 2);
console.log("PASS culled forest, complete shadow suffix and camera rotation");
const halls = depthView(land, scene, tex),
  hero = new T.Group(),
  site = land.ruins.nearby(0, 0, 900)[0];
hero.position.set(site.x, site.y, site.z);
const plans = [layout(site), layout(site, true)],
  shared = new Set();
for (let i = 0; i < 60; i++) {
  halls.update(hero, camera, plans[i % 2], i);
  const hall = halls.inside.children.find((o) => o.isMesh);
  shared.add(hall.geometry);
  assert.equal(hall.userData.id, plans[i % 2].key);
}
assert.equal(shared.size, 2);
let disposed = 0;
for (const g of shared) g.addEventListener("dispose", () => disposed++);
hero.position.x += 160;
halls.update(hero, camera, undefined, 61);
assert.equal(disposed, 2);
console.log(
  "PASS 60 repeated dungeon crossings, two live interior geometries, both released on departure",
);
import { longGrip } from "./grip.ts";
const hands = [1, -1].map((s) => {
  const arm = new T.Bone(),
    elbow = new T.Bone();
  arm.position.set(s * 0.35, 0.24, 0);
  elbow.position.y = -0.32;
  arm.add(elbow);
  return { arm, elbow, s };
});
let worst = 0;
for (let i = 0; i < 120; i++) {
  longGrip(...hands, Math.max(0, 1 - i / 40), Math.sin((Math.PI * i) / 120));
  const [a, b] = hands.map((h) =>
    h.elbow.localToWorld(new T.Vector3(0, -0.294, 0)),
  );
  worst = Math.max(worst, Math.abs(a.distanceTo(b) - 0.317));
}
assert(worst < 0.003, worst);
console.log(
  "PASS 120 greatblade poses, maximum simulated grip spacing error in metres",
  worst,
);
import { summarize } from "./performance7.mjs";
const windows = [
  { frames: 25, seconds: 2, p95ms: 95 },
  { frames: 160, seconds: 4, p95ms: 33 },
];
const report = summarize(windows);
assert.equal(report.fps, 30.83);
assert.equal(report.lowSeconds, 2);
assert.equal(report.early, 12.5);
assert.equal(report.late, 40);
assert.equal(report.worstP95ms, 95);
console.log("PASS duration weighted exported report summary");
