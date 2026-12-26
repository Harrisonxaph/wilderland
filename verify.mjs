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
          ["color", "getY"],
          ["color", "getZ"],
          ["cover", "getX"],
          ["cover", "getY"],
          ["cover", "getZ"],
          ["cover", "getW"],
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

import { solveLeg, foothold, cadence } from "./gait.ts";
for (const slope of [-0.5, 0, 0.4]) {
  for (const side of [-1, 1])
    for (let i = 0; i < 64; i++) {
      const f = foothold(
        0,
        0,
        0,
        side,
        (i * Math.PI) / 32,
        1,
        (x, z) => -z * slope,
      );
      assert(Math.abs(f.grade - slope) < 1e-6);
      const drop = f.hipLimit - 0.145 - f.ground - f.lift;
      const { hip, knee, ankle } = solveLeg(f.reach, drop, f.grade);
      const end = (fn) => 0.395 * fn(hip) + 0.28 * fn(hip + knee);
      assert(Math.abs(end(Math.sin) - f.reach) < 1e-6);
      assert(Math.abs(end(Math.cos) - drop) < 1e-6);
      assert(Math.abs(hip + knee + ankle - Math.atan(slope)) < 1e-6);
    }
}
// Follow the boot through the entire support interval. Use world coordinates
// reconstructed from the joint angles, rather than only testing the target.
let planted = 0,
  peakDrift = 0;
for (const speed of [0.4, 1.3, 3, 5]) {
  for (const slope of [-0.3, 0, 0.3]) {
    for (const side of [-1, 1]) {
      const mid = side === 1 ? 0 : Math.PI;
      let contacts = 0;
      for (let j = -128; j <= 128; j++) {
        const phase = (j * Math.PI) / 128;
        const distance = (speed * phase) / cadence(speed);
        const f = foothold(
          0,
          -distance,
          0,
          side,
          mid + phase,
          speed,
          (_, z) => -z * slope,
        );
        assert(Number.isFinite(f.hipLimit));
        if (f.lift > 0) continue;
        const drop = f.hipLimit - 0.145 - f.ground - 0.03;
        const { hip, knee } = solveLeg(f.reach, drop, f.grade);
        const toe =
          distance + 0.395 * Math.sin(hip) + 0.28 * Math.sin(hip + knee);
        peakDrift = Math.max(peakDrift, Math.abs(toe));
        assert(Math.abs(f.ground) < 1e-8);
        contacts++;
      }
      assert(contacts > 40);
      planted += contacts;
    }
  }
}
assert(peakDrift < 1e-7);
assert.equal(cadence(0), 0);
console.log(
  "Steady planted samples",
  planted,
  "maximum drift in metres",
  peakDrift,
);
import { shoreline } from "./shore.ts";
const shore = shoreline();
s.load(0, 0);
shore.rebuild(s.tiles.values());
const camera = new T.PerspectiveCamera(60, 1, 0.1, 80);
camera.position.set(0, 8, 0);
camera.lookAt(0, 60, -10);
assert.equal(shore.select(camera), false);
camera.lookAt(30, 0, -12);
assert.equal(shore.select(camera), true);
const partial = shore.geometry.drawRange.count;
assert(partial > 0 && partial < 3 * shore.total);
const version = shore.geometry.index.version;
shore.select(camera);
assert.equal(shore.geometry.index.version, version);
camera.lookAt(0, 60, -10);
assert.equal(shore.select(camera), false);
assert.equal(shore.geometry.drawRange.count, 0);
camera.lookAt(30, 0, -12);
assert(shore.select(camera));
assert.equal(shore.geometry.drawRange.count, partial);
console.log("384 ankle and knee targets, water culling passed");

import { summarize } from "./performance.mjs";
const fixture = {
  seconds: 2,
  frames: 80,
  fps: 40,
  p95ms: 30,
  biome: "Meadows",
  ratio: 1,
  detailRange: 38,
};
const metrics = summarize({
  windows: [
    fixture,
    { ...fixture, seconds: 4, frames: 100, fps: 25, biome: "Woodland" },
  ],
});
assert.equal(metrics.weightedFPS, 30);
assert.equal(metrics.secondsInWindowsBelow30, 4);
assert.equal(metrics.byBiome.length, 2);
assert.throws(() => summarize({ windows: [{ ...fixture, frames: 300 }] }));
assert.throws(() => summarize({ windows: [] }));

for (const x of [0, 48, -49, 3072]) {
  s.load(x, 0);
  shore.rebuild(s.tiles.values());
  shore.select();
  const {
    attributes: { position },
    index,
    drawRange,
  } = shore.geometry;
  let expected = 0;
  for (const { mesh } of s.tiles.values()) {
    const idx = mesh.geometry.index.array,
      pos = mesh.geometry.attributes.position;
    for (let i = 0; i < idx.length; i += 3)
      if (
        Math.min(
          pos.getY(idx[i]),
          pos.getY(idx[i + 1]),
          pos.getY(idx[i + 2]),
        ) <= 0
      )
        expected += 3;
  }
  assert.equal(drawRange.count, expected);
  for (let i = 0; i < drawRange.count; i += 3) {
    let u = 0,
      v = 0,
      h = 0;
    for (let k = i; k < i + 3; k++) {
      const j = index.getX(k);
      u += position.getX(j);
      v += position.getZ(j);
      h += position.getY(j);
    }
    assert(Math.abs(w.floorAt(u / 3, v / 3) - h / 3) < 1e-5);
  }
  console.log("Verified", expected / 3, "wet triangles at", x);
}
shore.rebuild([]);
assert.equal(shore.geometry.drawRange.count, 0);

// A conservative tile test must never drop an in-view triangle. Compare with
// individual triangle bounds through a full orbit in both orientations.
s.load(0, 0);
shore.rebuild(s.tiles.values());
shore.select();
const waterPosition = shore.geometry.attributes.position;
const waterIndex = shore.geometry.index;
const faces = [];
for (let i = 0; i < shore.geometry.drawRange.count; i += 3) {
  const bounds = new T.Box3();
  for (let k = i; k < i + 3; k++) {
    const j = waterIndex.getX(k);
    bounds.expandByPoint(
      new T.Vector3(waterPosition.getX(j), 0, waterPosition.getZ(j)),
    );
  }
  faces.push({
    bounds,
    key: waterIndex.getX(i) * 65536 + waterIndex.getX(i + 1),
  });
}
let retained = 0;
for (const aspect of [390 / 844, 844 / 390]) {
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12;
    camera.lookAt(Math.sin(a) * 24, 0, Math.cos(a) * 24);
    shore.select(camera);
    const frustum = new T.Frustum().setFromProjectionMatrix(
      new T.Matrix4().multiplyMatrices(
        camera.projectionMatrix,
        camera.matrixWorldInverse,
      ),
    );
    const selected = new Set();
    for (let k = 0; k < shore.geometry.drawRange.count; k += 3)
      selected.add(waterIndex.getX(k) * 65536 + waterIndex.getX(k + 1));
    for (const face of faces)
      if (frustum.intersectsBox(face.bounds)) {
        assert(selected.has(face.key));
        retained++;
      }
  }
}
assert(retained > 0);
console.log("In-frustum water bounds retained across 48 views:", retained);

import { fields, pixels } from "./ground.mjs";
import { readFile } from "node:fs/promises";
import { inflateSync } from "node:zlib";
// Confirm periodic source fields in both axes and compare every baked pixel.
// The emitter uses a single IDAT chunk with no row filters.
for (let i = 0; i < 256; i++) {
  assert(fields(i, 0).every((n, c) => Math.abs(n - fields(i, 256)[c]) < 1e-10));
  assert(fields(0, i).every((n, c) => Math.abs(n - fields(256, i)[c]) < 1e-10));
}
const png = await readFile(new URL("./ground.png", import.meta.url));
const raw = inflateSync(png.subarray(41, 41 + png.readUInt32BE(33)));
const reference = Buffer.from(pixels());
for (let i = 0; i < 256; i++) {
  assert.equal(raw[769 * i], 0);
  assert.deepEqual(
    raw.subarray(i * 769 + 1, (i + 1) * 769),
    reference.subarray(i * 768, (i + 1) * 768),
  );
}
console.log("Packed ground fields repeat and agree with 65,536 baked pixels");

import { coverBatch } from "./cover.ts";
import { tuft } from "./art.ts";
// Test at the two wind extrema and at rest. Every visible tip or root must
// have its matrix and colour in the compacted buffer, even after turning.
const blades = new T.InstancedMesh(tuft(), new T.MeshLambertMaterial(), 625);
const patch = coverBatch(blades, 1.9);
const stands = [];
for (let i = -2; i <= 2; i++)
  for (let j = -2; j <= 2; j++)
    for (let k = 0; k < 25; k++) {
      stands.push([
        i * 8 + 1.6 * ((k % 5) - 2),
        0.43 * Math.sin(k),
        j * 8 + 1.6 * (Math.floor(k / 5) - 2),
        0.16,
        1,
        0.14,
        k * 0.68,
        0x405000 + stands.length,
      ]);
    }
patch.rebuild(stands);
const bladeMatrix = new T.Matrix4(),
  point = new T.Vector3(),
  bladePos = blades.geometry.attributes.position;
const swatch = new T.Color(),
  bladeView = new T.Frustum();
const orbit = new T.PerspectiveCamera(58, 1, 0.08, 550);
let visibleTips = 0;
for (const aspect of [390 / 844, 844 / 390]) {
  orbit.aspect = aspect;
  orbit.updateProjectionMatrix();
  for (let i = 0; i < 24; i++) {
    const yaw = (i * Math.PI) / 12;
    orbit.position.set(5 * Math.sin(yaw), 2, 5 * Math.cos(yaw));
    orbit.lookAt(0, 1.6, 0);
    orbit.updateMatrixWorld();
    bladeView.setFromProjectionMatrix(
      new T.Matrix4().multiplyMatrices(
        orbit.projectionMatrix,
        orbit.matrixWorldInverse,
      ),
    );
    patch.select(bladeView);
    const rev = blades.instanceMatrix.version;
    patch.select(bladeView);
    assert.equal(blades.instanceMatrix.version, rev);
    assert(blades.count > 0 && blades.count < stands.length);
    const drawn = new Set();
    for (let b = 0; b < blades.count; b++) {
      blades.getMatrixAt(b, bladeMatrix);
      blades.getColorAt(b, swatch);
      const id = swatch.getHex() - 0x405000;
      const [x, y, z] = stands[id];
      assert(
        point
          .setFromMatrixPosition(bladeMatrix)
          .distanceTo(new T.Vector3(x, y, z)) < 1e-5,
      );
      drawn.add(id);
    }
    for (const [id, [x, y, z, w, h, d, r]] of stands.entries()) {
      bladeMatrix
        .makeRotationY(r)
        .scale(point.set(w, h, d))
        .setPosition(x, y, z);
      for (const gust of [-1.4, 0, 1.4])
        for (let v = 0; v < bladePos.count; v++) {
          point.fromBufferAttribute(bladePos, v);
          point.x += gust * point.y * point.y * 0.91;
          if (bladeView.containsPoint(point.applyMatrix4(bladeMatrix))) {
            assert(drawn.has(id));
            visibleTips++;
          }
        }
    }
  }
}
assert(visibleTips > 0);
patch.rebuild([]);
patch.select(bladeView);
assert.equal(blades.count, 0);
console.log("Visible grass vertices retained across 48 views:", visibleTips);
