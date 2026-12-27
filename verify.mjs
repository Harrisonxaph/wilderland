import { dampness, habitats as localHabitats } from "./habitats.ts";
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
          ["flow", "getX"],
          ["flow", "getY"],
          ["flow", "getZ"],
          ["flow", "getW"],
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
assert.deepEqual(Object.keys(biomes), [
  "Meadows",
  "Woodland",
  "Mountains",
  "Marshlands",
  "Coastlands",
]);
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
// Sample actual generated flora, including alpine and beach cover away from spawn.
const flowers = {},
  palette = new Set();
for (let a = -16; a <= 16; a += 2)
  for (let b = -16; b <= 16; b += 2) {
    for (const q of floraCell(w, a, b))
      for (const plant of q.plants) {
        const profile = biomes[plant.region];
        const wet = dampness(w, plant.bloom[0], plant.bloom[2]);
        const site = localHabitats[plant.region][wet >= 0.5 ? 1 : 0];
        assert.equal(
          plant.bloom[7],
          Math.abs(wet - 0.5) > 0.14 ? site.bloom : profile.flower,
        );
        if (plant.bloom[7] === site.bloom) palette.add(site.name);
        flowers[profile.plant] = (flowers[profile.plant] ?? 0) + 1;
      }
  }
for (const profile of Object.values(biomes)) assert(flowers[profile.plant] > 0);
assert.equal(palette.size, 10);
console.log("Flowers across ten habitats in 289 cells", flowers);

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
    { ...fixture, saveMs: 2.1 },
    {
      ...fixture,
      saveMs: 3.4,
      renderMs: 1.3,
      seconds: 4,
      frames: 100,
      fps: 25,
      biome: "Woodland",
    },
  ],
});
assert.equal(metrics.weightedFPS, 30);
assert.equal(metrics.secondsInWindowsBelow30, 4);
assert.equal(metrics.byBiome.length, 2);
assert.deepEqual(metrics.peakCPU, { saveMs: 3.4, renderMs: 1.3 });
assert.throws(() => summarize({ windows: [{ ...fixture, streamMs: -1 }] }));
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
          pos.getY(idx[i]) - mesh.geometry.attributes.flow.getX(idx[i]),
          pos.getY(idx[i + 1]) - mesh.geometry.attributes.flow.getX(idx[i + 1]),
          pos.getY(idx[i + 2]) - mesh.geometry.attributes.flow.getX(idx[i + 2]),
        ) <= 0
      )
        expected += 3;
  }
  assert.equal(drawRange.count, expected);
  for (let i = 0; i < drawRange.count; i += 3) {
    let u = 0,
      v = 0,
      h = 0,
      level = 0;
    for (let k = i; k < i + 3; k++) {
      const j = index.getX(k);
      u += position.getX(j);
      v += position.getZ(j);
      h += position.getY(j);
      level += shore.geometry.attributes.flow.getX(j);
    }
    assert(Math.abs(w.surfaceAt(u / 3, v / 3) - level / 3) < 1e-5);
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
      new T.Vector3(
        waterPosition.getX(j),
        shore.geometry.attributes.flow.getX(j),
        waterPosition.getZ(j),
      ),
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
// Sweep the conservative wind and contact envelope. Every visible tip or root must
// have its matrix and colour in the compacted buffer, even after turning.
const blades = new T.InstancedMesh(tuft(), new T.MeshLambertMaterial(), 625);
const patch = coverBatch(blades, 2.5, true);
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
  project(orbit);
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
      for (const gust of [-1, 0, 1])
        for (let v = 0; v < bladePos.count; v++) {
          point.fromBufferAttribute(bladePos, v);
          point.x += gust * point.y * point.y * 1.71;
          point.z -= gust * point.y * point.y * 1.71;
          if (bladeView.containsPoint(point.applyMatrix4(bladeMatrix))) {
            assert(drawn.has(id));
            visibleTips++;
          }
        }
    }
  }
}
assert(visibleTips > 0);
// A generous frustum isolates the distance test from camera culling.
{
  const everywhere = new T.Frustum(
    ...Array.from(
      { length: 6 },
      () => new T.Plane(new T.Vector3(1, 0, 0), 100),
    ),
  );
  const walker = new T.Vector3(1, 0, -1);
  let previous = stands.length;
  for (const radius of [16, 13.5, 11]) {
    patch.select(everywhere, walker, radius);
    assert(blades.count < previous);
    previous = blades.count;
    const ids = new Set();
    for (let b = 0; b < blades.count; b++) {
      blades.getColorAt(b, swatch);
      ids.add(swatch.getHex() - 0x405000);
    }
    stands.forEach(([x, , z], i) => {
      if (Math.hypot(x - walker.x, z - walker.z) < radius) assert(ids.has(i));
    });
  }
}
patch.rebuild([]);
patch.select(bladeView);
assert.equal(blades.count, 0);
console.log("Visible grass vertices retained across 48 views:", visibleTips);

import { distantTerrain } from "./horizon.ts";
const vista = distantTerrain(w, new T.Texture());
const distant = vista.mesh.geometry;
const samples = distant.attributes.position;
const topology = distant.index;
let joins = 0;
for (const [x, z] of [
  [0, 0],
  [48, -1],
  [-49, 106],
  [3072, -2304],
  [-749, 2501],
  [0, 0],
]) {
  s.load(x, z);
  assert(vista.follow(x, z));
  const rev = samples.version;
  assert.equal(vista.follow(x + 0.1, z + 0.1), false);
  assert.equal(samples.version, rev);
  const border = new Map();
  for (let i = 0; i < vista.landCount; i++) {
    const a = samples.getX(i),
      b = samples.getZ(i);
    const u = a + vista.mesh.position.x,
      v = b + vista.mesh.position.z;
    assert.equal(samples.getY(i), Math.fround(w.height(u, v)));
    if (Math.max(Math.abs(a), Math.abs(b)) === 168)
      border.set(u + "," + v, samples.getY(i));
  }
  assert.equal(border.size, 672);
  for (const { mesh } of s.tiles.values()) {
    const points = mesh.geometry.attributes.position;
    for (let i = 0; i < points.count; i++) {
      const key =
        points.getX(i) +
        mesh.position.x +
        "," +
        (points.getZ(i) + mesh.position.z);
      if (!border.has(key)) continue;
      assert.equal(border.get(key), points.getY(i));
      border.delete(key);
      joins++;
    }
  }
  assert.equal(border.size, 0);
}
let area = 0,
  seaArea = 0;
for (let i = 0; i < topology.count; i += 3) {
  const [a, b, c] = topology.array.subarray(i, i + 3);
  const projected =
    ((samples.getX(c) - samples.getX(a)) * (samples.getZ(b) - samples.getZ(a)) -
      (samples.getX(b) - samples.getX(a)) *
        (samples.getZ(c) - samples.getZ(a))) /
    2;
  assert(projected > 0);
  if (a < vista.landCount) area += projected;
  else seaArea += projected;
}
assert.equal(area, 960 ** 2 - 336 ** 2);
assert.equal(seaArea, area);
console.log(
  "Distant terrain retained",
  joins,
  "border samples across six windows,",
  topology.count / 3,
  "triangles",
);

import { reflectionSchedule, reflection } from "./reflection.ts";
const lakeCam = new T.PerspectiveCamera(58, 16 / 9, 0.08, 550);
const refreshCounts = [];
for (const compact of [false, true]) {
  for (const speed of [0, 0.013, 0.26]) {
    const plan = reflectionSchedule();
    let count = 0;
    for (let i = 0; i < 240; i++) {
      lakeCam.rotation.y = speed * i;
      if (plan.due(lakeCam, i, compact, true)) {
        assert(i === 0 || i % 2 === 1);
        count++;
      }
    }
    refreshCounts.push(count);
  }
}
assert.deepEqual(refreshCounts, [41, 61, 120, 21, 31, 61]);
console.log(
  "Reflection updates in 240 frames, full then compact",
  refreshCounts,
);
const schedule = reflectionSchedule();
assert(schedule.due(lakeCam, 0, false, true));
lakeCam.rotation.y += 1;
assert(!schedule.due(lakeCam, 1, false, true));
assert.equal(schedule.confidence.value, 0);
assert(schedule.due(lakeCam, 3, false, true));
assert.equal(schedule.confidence.value, 1);
lakeCam.aspect = 390 / 844;
assert(schedule.due(lakeCam, 4, false, true));
assert(schedule.due(lakeCam, 5, true, true));
assert(!schedule.due(lakeCam, 6, true, false));
assert(schedule.due(lakeCam, 7, true, true));

// Exercise clipping and restoration without requiring a second GPU context.
const lake = reflection(),
  high = new T.BoxGeometry(),
  proxy = new T.TetrahedronGeometry();
const tree = new T.Mesh(high),
  sky = new T.Mesh(),
  hidden = new T.Mesh();
hidden.visible = false;
sky.position.set(1, 2, 3);
let currentTarget = null,
  fail = false;
const fakeRenderer = {
  info: { render: { triangles: 4, calls: 1 } },
  getRenderTarget() {
    return currentTarget;
  },
  setRenderTarget(t) {
    currentTarget = t;
  },
  render(scene, view) {
    assert(currentTarget);
    assert.equal(tree.geometry, proxy);
    assert(sky.position.equals(view.position));
    assert(!hidden.visible);
    assert(view.projectionMatrix.elements.every(Number.isFinite));
    assert(new T.Vector3(0, 1, -7).project(view).z >= -1);
    assert(new T.Vector3(0, -1, -7).project(view).z < -1);
    if (fail) throw Error("interrupted");
  },
};
for (const y of [0.18, 1, 7]) {
  lakeCam.position.set(0, y, 5);
  lakeCam.lookAt(0, 0, -7);
  lakeCam.updateProjectionMatrix();
  const draw = () =>
    lake.render(fakeRenderer, scene, lakeCam, [hidden], true, sky, [
      [tree, proxy],
    ]);
  draw();
  fail = true;
  assert.throws(draw, /interrupted/);
  fail = false;
  assert.equal(currentTarget, null);
  assert.equal(tree.geometry, high);
  assert.equal(hidden.visible, false);
  assert(sky.position.equals(new T.Vector3(1, 2, 3)));
}
assert.equal(lake.stats().height, 192);
console.log("Reflection plane and pass restoration checked");

import { submersion, followDiver } from "./diving.ts";
const bath = generate(732);
let descent = 0;
for (let frame = 0; frame < 300; frame++) {
  descent = submersion(descent, 1, 1 / 60, 21, -23, 0, bath);
  assert(descent >= 0 && descent <= -bath.floorAt(21, -23) - 0.76);
}
assert(descent > 2);
assert.equal(submersion(descent, 0, 0.065, 21, -23, 0, bath), descent);
const diveEye = new T.PerspectiveCamera();
let checks = 0;
for (let i = 0; i < 32; i++)
  for (const pitch of [-1.05, -0.5, 0.1, 0.4, 0.75]) {
    followDiver(
      diveEye,
      new T.Vector3(21, 0, -23),
      descent,
      (i * Math.PI) / 16,
      pitch,
      bath,
    );
    const { x, y, z } = diveEye.position;
    assert(y < 0 && y > bath.floorAt(x, z));
    checks++;
  }
assert.equal(submersion(descent, 0, 1 / 30, 0, 0, 0, bath), 0);
for (let frame = 0; frame < 300; frame++)
  descent = submersion(descent, -1, 1 / 60, 21, -23, 0, bath);
assert.equal(descent, 0);
console.log(
  "Dive, hover, seabed, shore and rise passed with",
  checks,
  "camera samples",
);

import { pine, broadleaf, bole } from "./forest.ts";
import { canopyShade, canopyLights, sampleReceivers } from "./shade.ts";
import { distantInstances, mirroredView } from "./distant.ts";

// Keep opaque proxies inside the dense tile and near foliage in the atlas.
{
  const geo = [pine(true), broadleaf(false, true), broadleaf(true, true)];
  for (const g of [
    ...geo,
    pine(),
    broadleaf(false, false),
    broadleaf(true, false),
    bole(),
  ]) {
    for (const attr of Object.values(g.attributes))
      assert(attr.array.every(Number.isFinite));
    assert(g.attributes.uv.array.every((v) => v >= -1e-7 && v <= 1 + 1e-7));
    if (geo.includes(g)) {
      assert(g.attributes.uv.array.every((v) => v < 0.5));
      assert(g.attributes.position.count <= 300);
    }
  }
  assert(
    !geo[1].attributes.position.array.every(
      (v, i) => v === geo[2].attributes.position.array[i],
    ),
  );
  const group = geo.map((g) => new T.InstancedMesh(g, undefined, 48));
  const trunk = new T.InstancedMesh(bole(), undefined, 48);
  const rock = new T.InstancedMesh(new T.IcosahedronGeometry(), undefined, 48);
  const batch = distantInstances(group, trunk, rock);
  const place = new T.Matrix4(),
    rgb = new T.Color(),
    samples = [];
  const point = new T.Vector3(),
    vp = new T.Matrix4(),
    mainView = new T.Frustum();
  const eye = new T.PerspectiveCamera(58, 1, 0.08, 550),
    reflected = mirroredView();
  for (let i = 0; i < 48; i++) {
    const angle = (Math.PI * i) / 24;
    const obj = i % 4 === 3 ? rock : group[i % 4];
    place
      .makeRotationY(i)
      .scale(new T.Vector3(0.7 + i / 64, 1 + i / 48, 0.89))
      .setPosition(
        67 * Math.cos(angle),
        0.1 + 3 * (i % 4),
        67 * Math.sin(angle),
      );
    batch.add(obj, place, rgb.setRGB(i / 64, 0.5, 0.75));
    const positions = [];
    for (const geometry of obj === rock
      ? [obj.geometry]
      : [obj.geometry, trunk.geometry]) {
      const p = geometry.attributes.position;
      for (let k = 0; k < p.count; k += 4) {
        for (const wind of [-1, 1]) {
          point.fromBufferAttribute(p, k);
          if (geometry !== trunk.geometry && obj !== rock)
            point.x += wind * 0.0024 * point.y ** 2;
          positions.push(point.clone().applyMatrix4(place));
        }
      }
    }
    samples.push({ positions, obj });
  }
  let visible = 0,
    mirrorOnly = 0,
    skipped = 0;
  const waterVP = new T.Matrix4();
  const capture = {
    ...fakeRenderer,
    render(scene, cam) {
      waterVP.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    },
  };
  for (const aspect of [390 / 844, 960 / 540]) {
    eye.aspect = aspect;
    project(eye);
    for (let j = 0; j < 24; j++) {
      const a = (j * Math.PI) / 12;
      eye.position.set(4 * Math.sin(a), 1 + (j % 6), 4 * Math.cos(a));
      eye.lookAt(0, 1.3, 0);
      lake.render(capture, scene, eye, [], false, sky, []);
      mainView.setFromProjectionMatrix(
        vp.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse),
      );
      const mirror = reflected(eye);
      batch.select(mainView, mirror);
      const version = trunk.instanceMatrix.version;
      batch.select(mainView, mirror);
      assert.equal(version, trunk.instanceMatrix.version);
      assert.equal(
        trunk.count,
        group.reduce((n, g) => n + g.count, 0),
      );
      const shown = new Set();
      for (const g of [...group, rock]) {
        for (let n = 0; n < g.count; n++) {
          const id = g.instanceColor.getX(n) * 64;
          assert.equal(samples[id].obj, g);
          g.getMatrixAt(n, place);
          assert(
            Math.abs(place.elements[12] - 67 * Math.cos((id * Math.PI) / 24)) <
              1e-5,
          );
          shown.add(id);
        }
      }
      skipped += 48 - shown.size;
      for (const [id, { positions, obj }] of samples.entries()) {
        const seen = positions.some((v) => mainView.containsPoint(v));
        const reflectedOnly =
          !seen &&
          obj !== rock &&
          positions.some((v) => {
            point.copy(v).applyMatrix4(waterVP);
            return (
              Math.max(
                Math.abs(point.x),
                Math.abs(point.y),
                Math.abs(point.z),
              ) <= 1
            );
          });
        if (seen || reflectedOnly) {
          assert(shown.has(id), "lost distant object " + id);
          visible++;
          if (reflectedOnly) mirrorOnly++;
        }
      }
    }
  }
  assert(mirrorOnly > 0 && skipped > 0);
  batch.reset();
  batch.select(mainView);
  assert(!trunk.count && !rock.count);
  console.log({ visible, mirrorOnly, skipped });
}

{
  assert(canopyLights.includes("texture2D(canopyMap"));
  const shade = canopyShade(new Map()),
    eye = new T.Vector3(),
    sun = new T.Vector3(1, 0.5, 0).normalize();
  const trees = [
    {
      id: "fir",
      tree: true,
      x: 48,
      y: 0,
      z: 3,
      s: 1.75,
      form: { kind: "fir", height: 1, width: 1, depth: 1 },
    },
    { id: "rock", tree: false, x: -20, z: 0, s: 1 },
  ];
  shade.update(trees, {}, eye, sun);
  const pixels = shade.current;
  function at(x, z) {
    return pixels[(z - shade.origin.y) * 256 + x - shade.origin.x];
  }
  assert(at(36, 3) > 210 && at(60, 3) === 0);
  const version = shade.map.version;
  shade.update(trees, {}, eye, sun);
  assert.equal(version, shade.map.version);
  const old = pixels.slice();
  eye.set(17, 0, -13);
  shade.update(trees, {}, eye, sun);
  for (let z = -100; z < 100; z++)
    for (let x = -100; x < 100; x++)
      assert.equal(at(x, z), old[(z + 128) * 256 + x + 128]);
  sun.x *= -1;
  shade.update(trees, {}, eye, sun);
  assert(at(36, 3) === 0 && at(60, 3) > 210);
  shade.update(trees, { fir: Infinity }, eye, sun, true);
  assert(pixels.every((v) => !v));
  console.log(
    "40,000 shade texels stable after recentering, sun reversal and tree removal passed",
  );
}

// Cross an actual streaming boundary. The inner 180 metres are covered on
// both sides even with crowns that cast long sunrise shadows.
{
  const tiles = stream(new T.Scene(), w, new T.Texture()),
    shade = tiles.canopy;
  const eye = new T.Vector3(47.8, 0, -12),
    light = new T.Vector3(0.22, 0.15, -0.91).normalize();
  const first = tiles.load(eye.x, eye.z);
  shade.update(first, {}, eye, light);
  const before = shade.current.slice();
  eye.x = 48.2;
  const second = tiles.load(eye.x, eye.z);
  assert.notEqual(first, second);
  shade.update(second, {}, eye, light);
  let dark = 0;
  for (let j = 38; j < 218; j++)
    for (let i = 38; i < 218; i++) {
      const index = j * 256 + i;
      assert.equal(shade.current[index], before[index]);
      if (before[index] > 0) dark++;
    }
  assert(dark > 500);
  console.log(
    "32,400 shade texels unchanged crossing x=48 with",
    dark,
    "nonzero",
  );
}

import { rippleFields, ripplePixels, resolution } from "./ripples.mjs";
import { wakeTrail } from "./shore.ts";
import { shoals } from "./seabed.ts";

{
  const n = resolution;
  const pixels = ripplePixels();
  const png = await readFile(new URL("./ripples.png", import.meta.url));
  const raw = inflateSync(png.subarray(41, 41 + png.readUInt32BE(33)));
  for (let j = 0; j < n; j++) {
    const k = j / n;
    for (const [a, b] of [
      [rippleFields(k, 0), rippleFields(k, 1)],
      [rippleFields(0, k), rippleFields(1, k)],
    ])
      assert(a.every((v, i) => Math.abs(v - b[i]) < 1e-10));
    const width = 3 * n + 1;
    assert.equal(raw[j * width], 0);
    assert.deepEqual(
      raw.subarray(j * width + 1, (j + 1) * width),
      Buffer.from(pixels.subarray(j * n * 3, (j + 1) * n * 3)),
    );
  }
  console.log("Both periodic axes and", n * n, "baked ripple texels verified");
}
{
  const wake = wakeTrail();
  wake.update(4, 5, false, 1, 0.05);
  assert(wake.rings.every((r) => !r.w));
  wake.update(4, 5, true, 1, 0.05);
  for (let i = 1; i <= 8; i++) wake.update(4 + 0.1 * i, 5, true, 1, 0.05);
  const old = wake.rings[0];
  assert.equal(old.x, 4);
  assert(old.z > 0.39 && old.z < 0.41 && old.w > 0);
  assert.equal(wake.rings.filter((r) => r.w > 0).length, 2);
  for (let i = 1; i <= 80; i++) wake.update(5, 5 - 0.1 * i, true, 1, 0.05);
  assert.equal(wake.rings.length, 5);
  assert(wake.rings.every((r) => r.x === 5 && r.y < 1));
  for (let i = 1; i <= 35; i++) wake.update(5, -3, false, 0, 0.05);
  assert(wake.rings.every((r) => !r.w));
  console.log("Wake placement, turn, fixed capacity and decay passed");
}
{
  const bed = shoals(new T.Scene(), w, { value: 0 });
  const eye = new T.Vector3(21, 0, -11);
  // The default all-positive, parallel planes would cull negative coordinates.
  const all = new T.Frustum();
  for (const plane of all.planes) plane.constant = 10000;
  function sample() {
    const out = new Map(),
      transform = new T.Matrix4(),
      tint = new T.Color();
    for (const mesh of [bed.weeds, bed.stones]) {
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, transform);
        mesh.getColorAt(i, tint);
        const e = transform.elements;
        const floor = w.floorAt(e[12], e[14]);
        assert(Math.abs(floor - 0.035 - e[13]) < 0.0001);
        assert(e[13] + e[5] < 0);
        out.set([e[12], e[14]].join(), [
          mesh === bed.weeds,
          ...e,
          tint.getHex(),
        ]);
      }
    }
    assert.equal(out.size, bed.loaded);
    return out;
  }
  bed.update(eye, true, false, all);
  const shallow = sample(),
    version = bed.shade.version;
  assert(shallow.size > 0);
  bed.update(eye, true, false, all);
  assert.equal(bed.shade.version, version);
  bed.update(eye, true, true, all);
  const deep = sample();
  assert(deep.size > shallow.size);
  for (const [k, v] of shallow) assert.deepEqual(deep.get(k), v);
  const saved = bed.shade.image.data.slice();
  assert(saved.some((v) => v > 100));
  bed.update(eye.set(-63, 0, 9), true, true, all);
  bed.update(eye.set(21, 0, -11), true, true, all);
  assert.deepEqual(sample(), deep);
  assert.deepEqual(bed.shade.image.data, saved);
  bed.update(eye, false, false, all);
  assert(!bed.weeds.visible && !bed.stones.visible);
  console.log(
    "Matched",
    shallow.size,
    "shallow objects across descent and",
    deep.size,
    "after returning to the site",
  );
}

import { project, viewport } from "./viewport.ts";

// Verify the CSS rotation and GL projection cancel exactly in screen space.
// Adaptive drops must keep drawing into the same allocation after rotation.
{
  const canvas = { style: {}, width: 0, height: 0 };
  let allocations = 0,
    area,
    scissor;
  const renderer = {
    domElement: canvas,
    setViewport(...args) {
      area = args;
    },
    setScissor(...args) {
      scissor = args;
    },
    setScissorTest(enabled) {
      assert(enabled);
    },
    setDrawingBufferSize(x, y, scale) {
      allocations++;
      assert.equal(scale, 1);
      assert(x * y <= 1500000);
      canvas.width = x;
      canvas.height = y;
    },
  };
  const actual = new T.PerspectiveCamera(58, 1, 0.08, 550);
  const size = viewport(renderer, actual);
  let samples = 0;
  for (const [w, h, ratio] of [
    [844, 390, 1.5],
    [390, 844, 1.5],
    [390, 844, 1.1],
    [844, 390, 0.9],
    [390, 844, 0.7],
    [390, 844, 0.7],
    [2048, 1536, 2],
    [1536, 2048, 2],
  ]) {
    const scale = size(w, h, ratio);
    const [x, y, width, height] = area;
    assert.deepEqual(scissor, area);
    assert.equal(x, 0);
    assert.equal(y + height, canvas.height);
    assert.equal(width, Math.floor(Math.max(w, h) * scale));
    assert.equal(height, Math.floor(Math.min(w, h) * scale));
    assert(width <= canvas.width && height <= canvas.height);
    const portrait = canvas.style.transform.includes("rotate(90deg)");
    assert.equal(portrait, w < h);
    for (const far of [39, 550]) {
      actual.far = far;
      project(actual);
      const reference = new T.PerspectiveCamera(58, w / h, 0.08, far);
      for (const a of [-0.85, -0.41, 0.2, 0.91])
        for (const b of [-0.91, -0.52, 0.1, 0.76]) {
          const screen = new T.Vector3(a, b, 0.8);
          const world = screen.clone().unproject(reference);
          const projected = world.clone().project(actual);
          assert(projected.clone().unproject(actual).distanceTo(world) < 1e-8);
          const u =
            ((projected.x + 1) * 0.5 * width * parseFloat(canvas.style.width)) /
            canvas.width;
          const v =
            ((1 - projected.y) *
              0.5 *
              height *
              parseFloat(canvas.style.height)) /
            canvas.height;
          assert(Math.abs((portrait ? w - v : u) - ((a + 1) * w) / 2) < 1e-6);
          assert(Math.abs((portrait ? u : v) - ((1 - b) * h) / 2) < 1e-6);
          samples++;
        }
    }
    assert.equal(allocations, w > 1500 ? 2 : 1);
  }
  console.log(
    samples,
    "camera-to-screen samples, orientation changes, resolution drops and pixel cap passed",
  );
}

import {
  floraWindow,
  floraCell,
  coverRadius,
  fullRadius,
  compactRadius,
  regions,
} from "./flora.ts";
import { wildflower } from "./art.ts";
{
  const forms = new Set();
  for (const region of regions) {
    const geo = wildflower(region);
    for (const attr of Object.values(geo.attributes))
      assert(attr.array.every(Number.isFinite));
    forms.add(JSON.stringify(geo.attributes.position.array));
    geo.dispose();
  }
  assert.equal(forms.size, 5);
  let heights = 0;
  const counted = {
    ...w,
    height(x, z) {
      heights++;
      return w.height(x, z);
    },
  };
  const field = floraWindow(counted);
  const before = field(0, 0, {});
  assert.equal(heights, 25 * 25);
  const changes = {};
  const { id, blade } = before.plants[0];
  disturb(changes, id, "plant", 0);
  const bent = field(0, 0, changes, 0);
  assert(!bent.plants.some((p) => p.id === id));
  assert.equal(
    bent.grass.find((g) => g[0] === blade[0] && g[2] === blade[2])[4],
    0.065,
  );
  for (const [time, factor] of [
    [150000, 0.5],
    [300000, 1],
    [9e11, 1],
  ]) {
    const regrowing = field(0, 0, changes, time);
    const shoot = regrowing.grass.find(
      (g) => g[0] === blade[0] && g[2] === blade[2],
    );
    assert.equal(shoot[4], Math.max(0.065, blade[4] * factor));
  }
  assert(recover(changes, 300000));
  assert.deepEqual(field(0, 0, changes), before);
  assert.equal(heights, 625);
  const east = field(1, 0, changes);
  assert.equal(heights, 750);
  // Crossing x = 4 leaves all roots inside the maximum fade distance intact.
  const shared = (side) =>
    [
      ...side.grass,
      ...side.ferns,
      ...side.gravel,
      ...side.plants.map((f) => f.bloom),
    ].filter(([x, , z]) => Math.hypot(x - 4, z) < fullRadius);
  assert.deepEqual(shared(before), shared(east));
  field(-7, 9, changes);
  assert.deepEqual(field(0, 0, changes), before);
  let radius = fullRadius;
  for (const compact of [true, false]) {
    for (let step = 0; step < 60; step++) {
      const next = coverRadius(radius, compact, 1 / 60);
      assert(Math.abs(next - radius) <= 0.100001);
      assert(next >= compactRadius && next <= fullRadius);
      radius = next;
    }
    assert.equal(radius, compact ? compactRadius : fullRadius);
  }
  let checked = 0;
  for (const seed of [732, 999]) {
    const world = generate(seed);
    for (let a = -4; a <= 4; a++)
      for (let b = -4; b <= 4; b++) {
        const quarters = floraCell(world, a, b);
        const legacy = [];
        let state = 1 + Math.floor(world.hash(a + 39, b + 7) * 2147483645);
        const rand = () => (state = (state * 16807) % 2147483647) / 2147483647;
        for (let i = 0; i < 320; i++) {
          const x = (a + rand() - 0.5) * 8,
            z = (b + rand() - 0.5) * 8;
          const y = world.floorAt(x, z);
          rand();
          if (y < 0 || y > 29 || world.noise(x * 0.45, z * 0.45) < 0.27)
            continue;
          rand();
          if (
            rand() < 0.045 &&
            y >= world.surfaceAt(x, z) &&
            !world.formations.opening(x, z)
          )
            legacy.push([a + "," + b + "/" + i, x, y, z]);
        }
        const plants = quarters
          .flatMap((q) => q.plants)
          .sort((a, b) => a.bloom[6] - b.bloom[6]);
        assert.deepEqual(
          plants.map((p) => [p.id, ...p.bloom.slice(0, 3)]),
          legacy,
        );
        checked += plants.length;
      }
  }
  console.log(
    "Seeded flora matched prior IDs and positions:",
    checked,
    ". Stable roots across handover:",
    shared(before).length,
  );
}

import { frameMeter } from "./meter.ts";
{
  const meter = frameMeter();
  assert.equal(meter.record(0, "Meadows", 1, 38), undefined);
  let stats;
  for (const fps of [64, 32, 16]) {
    for (let i = 0; i < 2 * fps; i++)
      stats = meter.record(1 / fps, "Meadows", 1, 38);
    assert.equal(stats.fps, fps);
    assert.equal(stats.worst, fps);
  }
  assert.equal(stats.measured, 6);
  assert.equal(stats.average, 224 / 6);
  assert.equal(meter.windows[2].p95ms, 62.5);
  for (let i = 0; i < 900; i++) meter.record(2, "Woodland", 0.9, 31);
  assert.equal(meter.omitted, 3);
  assert.equal(meter.windows.length, 900);
  assert.equal(meter.windows[0].biome, "Woodland");
  console.log(
    "Live FPS, weighted average, worst window, P95 and bounded history passed",
  );
}
{
  const terrain = stream(new T.Scene(), w, new T.Texture());
  const heights = new Float32Array(65536);
  let error = 0;
  for (const [x, z] of [
    [0, 0],
    [-208, 96],
    [144, -160],
  ]) {
    terrain.load(x, z);
    heights.fill(NaN);
    sampleReceivers(terrain.tiles, x - 128, z - 128, heights);
    for (let i = 0; i < heights.length; i++) {
      const expected = w.floorAt(
        x - 127.5 + (i % 256),
        z - 127.5 + Math.floor(i / 256),
      );
      error = Math.max(error, Math.abs(expected - heights[i]));
    }
  }
  assert(error < 1e-5);
  console.log(
    "196,608 receiver heights checked. Maximum error in metres",
    error,
  );
}
{
  const scene = new T.Scene();
  const tile = new T.Mesh(
    new T.PlaneGeometry(48, 48, 24, 24).rotateX(-Math.PI / 2),
  );
  tile.position.set(24, 0, 24);
  scene.add(tile);
  const vertices = tile.geometry.attributes.position;
  const tree = {
    id: "test",
    tree: true,
    x: 24.5,
    z: 16.5,
    y: 0.52,
    s: 1,
    form: { height: 1, width: 1, depth: 1, kind: "fir" },
  };
  const light = new T.Vector3(-1, 0.5, 0).normalize();
  const peaks = [];
  for (const slope of [0.25, 0, -0.25]) {
    for (let i = 0; i < vertices.count; i++)
      vertices.setY(i, slope * (vertices.getX(i) - 0.5));
    const shade = canopyShade(new Map([["0,0", { mesh: tile }]])),
      eye = new T.Vector3(),
      stand = [tree];
    shade.update(stand, {}, eye, light);
    const start = (128 + 16) * 256 + 128 + 24;
    const row = shade.current.slice(start, start + 23);
    // Quantization can give several adjacent pixels the same peak value.
    const maxShade = Math.max(...row);
    assert(maxShade === 235);
    const peak = (row.indexOf(maxShade) + row.lastIndexOf(maxShade)) / 2;
    assert(Math.abs(peak - 4 / (0.5 + slope)) < 0.51);
    peaks.push(peak);
    const before = shade.current.slice();
    shade.update(stand, {}, eye, new T.Vector3(-1, 0.53, 0).normalize());
    assert.equal(shade.blend.value, 0);
    const pair = shade.map.image.data;
    for (let i = 0; i < before.length; i++) {
      assert.equal(pair[i * 2], shade.current[i]);
      assert.equal(pair[i * 2 + 1], before[i]);
    }
    shade.advance(0.18);
    assert.equal(shade.blend.value, 0.5);
    const half = before.map((v, i) => Math.round((v + shade.current[i]) / 2));
    eye.set(16, 0, 16);
    shade.update(stand, {}, eye, light);
    for (let i = 0; i < 22; i++)
      assert.equal(pair[2 * (start - 16 * 257 + i) + 1], half[start + i]);
    shade.advance(0.36);
    assert.equal(shade.blend.value, 1);
  }
  assert.deepEqual(peaks, [5.5, 8, 16]);
  console.log("Uphill, level and downhill shade peak distances", peaks);
}

{
  // Match every published channel, even after an interrupted recenter.
  const land = stream(new T.Scene(), w, new T.Texture());
  const ref = canopyShade(land.tiles),
    work = land.canopy;
  const eye = new T.Vector3(0, 0, 0),
    light = new T.Vector3(0.2, 0.6, -0.9).normalize();
  const trees = land.load(0, 0);
  const compare = () => {
    assert.deepEqual(work.map.image.data, ref.map.image.data);
    assert.deepEqual(work.origin, ref.origin);
  };
  ref.update(trees, {}, eye, light);
  work.update(trees, {}, eye, light, false, 6);
  compare();
  for (const x of [0, 16, 32, 16, 0, -16, 0]) {
    eye.x = x;
    light.y += 0.023;
    light.normalize();
    const rev = work.map.version;
    const prior = work.map.image.data.slice();
    ref.update(trees, {}, eye, light);
    for (let i = 0; i < 6; i++) {
      work.update(trees, {}, eye, light, false, 6);
      if (i < 5) {
        assert.equal(work.map.version, rev);
        assert.deepEqual(work.map.image.data, prior);
      }
    }
    assert.equal(work.map.version, rev + 1);
    compare();
    ref.advance(0.4);
    work.advance(0.4);
  }
  eye.x = 16;
  work.update(trees, {}, eye, light, false, 6);
  eye.x = 0;
  ref.update(trees, {}, eye, light, true);
  work.update(trees, {}, eye, light, true, 6);
  compare();
  console.log(
    "Six-frame crown updates match single-pass shade at seven handovers and after interruption",
  );
}

import { banks } from "./banks.ts";
import { glade } from "./landmarks.ts";
{
  let rows = 0,
    courses = 0;
  for (const seed of [732, 812, 999, -412, 0, 2147483647]) {
    const field = generate(seed),
      r = field.rivers;
    const home = r.nearby(0, 0, 128);
    assert.equal(home.length, 2);
    assert(r.greatFalls.top.level - r.greatFalls.pool.level > 18);
    assert(field.floorAt(field.grove.x, field.grove.z + 6) < -0.65);
    assert(field.floorAt(field.grove.x, field.grove.z) > 0.1);
    const area = r.nearby(0, 0, 1140);
    for (const river of area) {
      courses++;
      assert.equal(river.drops.length, 2);
      let previous = 0;
      for (const row of river.rows) {
        if (row.t < 0 || row.cap > 0) continue;
        assert(row.level >= previous);
        const depth =
          field.surfaceAt(row.x, row.z) - field.floorAt(row.x, row.z);
        assert(
          depth > 0.28 && depth < 0.89,
          JSON.stringify({ seed, row, depth }),
        );
        if (!row.t) assert.equal(row.level, 0);
        previous = row.level;
        rows++;
      }
    }
    assert.deepEqual(r.nearby(0, 0, 1140), area);
    assert.equal(r.nearby(0, 0, 128)[1].drops[1], r.greatFalls);
  }
  const saplings = nodes.filter((n) => n.young);
  assert(
    saplings.length > 0 &&
      saplings.every((n) => n.tree && n.region === "Woodland"),
  );
  const scene = banks(w, new T.Texture(), new T.Texture(), new T.Color());
  const p = new T.Vector3();
  scene.update(p, 1, false);
  assert.equal(scene.falls.size, 4);
  assert(scene.rock.count > 0 && scene.logs.count > 0);
  const large = scene.falls.get(w.rivers.greatFalls);
  assert.equal(large.children.length, 3);
  let disposed = 0;
  for (const o of large.children)
    o.geometry.addEventListener("dispose", () => disposed++);
  scene.update(p.set(3000, 0, -3000), 1, false);
  assert.equal(disposed, 3);
  const grove = glade(w);
  grove.update(p, 1, false);
  assert(!grove.group.visible);
  p.set(w.grove.x, 0, w.grove.z);
  grove.update(p, 0, false);
  assert(grove.group.visible);
  for (const child of grove.group.children)
    assert(child.geometry.attributes.position.array.every(Number.isFinite));
  grove.update(p, 0, true);
  assert(!grove.group.visible);
  console.log({ courses, rows, saplings: saplings.length });
}

import { passages } from "./passage.ts";
import { bend, span, vault } from "./geology.ts";
import { grottoes } from "./grottoes.ts";
{
  const counts = {};
  let routes = 0;
  for (const seed of [0, 732, -412, 812, 999, 2147483647]) {
    const world = generate(seed);
    const nearby = world.formations.nearby(0, 0, 1230);
    assert.deepEqual(world.formations.nearby(0, 0, 1230), nearby);
    const home = world.formations.nearby(0, 0, 156);
    assert.equal(new Set(home.map((s) => s.kind)).size, 5);
    for (const site of nearby) {
      const { kind, x, z, dir, length, id } = site;
      counts[kind] = (counts[kind] ?? 0) + 1;
      const p = new T.Vector3(x, 0, z - dir * 3);
      let layer = passages(world, p.x, p.z);
      function step(x, z) {
        const a = p.x,
          b = p.z;
        p.set(x, 0, z);
        layer.move(p, a, b);
        p.y = layer.floorAt(p.x, p.z);
        assert(Number.isFinite(p.y));
      }
      if (!length) {
        for (let i = -12; i <= 12; i++) step(x, z + i * 0.25);
        assert.equal(p.x, x);
        step(x + 8.15, z);
        assert(Math.abs(p.x - (x + 8.15)) > 3);
        continue;
      }
      if (kind === "Sea cave") {
        step(x, z - dir * 0.2);
        for (const yaw of [0, Math.PI])
          assert.equal(submersion(1.1, 0, 0.033, p.x, p.z, yaw, layer), 1.1);
      }
      for (let i = -11; i <= (length - 3) * 4; i++) {
        const t = i * 0.25;
        step(x + bend(site, t), z + dir * t);
        if (t < 0) continue;
        assert.equal(layer.current?.id, id);
        assert.equal(p.z, z + dir * t);
        assert(site.base + vault(site, t) - p.y > 4.1);
        // When the player looks out, the eye must not pass through the
        // carved stone tablet (1.72 m forward of the back of the gallery).
        if (t >= length - 7 && Number.isInteger(t)) {
          const eye = p.clone().add(new T.Vector3(0, 1.98, dir * 5.3));
          layer.clip({ position: eye }, p, p.y + 1.6);
          assert((eye.z - z) * dir <= length - 1.9, "Camera behind cave mural");
        }
        if (kind === "Sea cave") assert(p.y < -2.5);
        if (t >= 3) assert(world.floorAt(p.x, p.z) > p.y + 5);
        if (t === 6) {
          const surface = passages(world, p.x, p.z);
          assert(!surface.current);
          assert.equal(surface.floorAt(p.x, p.z), world.floorAt(p.x, p.z));
          layer = passages(
            world,
            p.x,
            p.z,
            JSON.parse(JSON.stringify({ cave: id })).cave,
          );
          assert.equal(layer.current?.id, id);
          assert.equal(layer.floorAt(p.x, p.z), p.y);
        }
      }
      for (let i = 0; i < 45; i++) step(p.x + 0.3, p.z + 0.16 * dir);
      const t = (p.z - z) * dir;
      assert(
        t < length - 2 && Math.abs(p.x - x - bend(site, t)) < span(site, t) - 1,
      );
      for (let i = (length - 3) * 4; i >= -5; i--) {
        step(x + bend(site, i * 0.25), z + dir * i * 0.25);
        assert.equal(layer.current?.id, i >= 0 ? id : undefined);
      }
      routes++;
    }
  }
  const system = grottoes(w, new T.Texture(), new T.Texture());
  const p = new T.Vector3();
  system.update(p, 1, false);
  assert(system.count() >= 4);
  let removed = 0;
  for (const g of system.group.children) {
    const mesh = g.children[0];
    for (const a of Object.values(mesh.geometry.attributes))
      assert(a.array.every(Number.isFinite));
    mesh.geometry.addEventListener("dispose", () => removed++);
  }
  const loaded = system.count();
  system.update(p.set(5100, 0, -4100), 1, false);
  assert.equal(removed, loaded);
  system.update(p.set(0, 0, 0), 1, false);
  assert.equal(system.count(), loaded);
  console.log(
    "Passage routes, interior saves, arch supports, distant eviction",
    routes,
    counts,
  );
}

// Environmental regression checks use real game time unless testing a
// specific rendering budget. Do not rely on clock overrides for storm timing.
{
  const { weatherAt, weatherFX } = await import("./weather.ts");
  const { wildlife } = await import("./wildlife.ts");
  const { springs } = await import("./landforms.ts");
  const { mixFor } = await import("./ambience.ts");
  const eye = new T.Vector3();
  const seeds = [0, 1, -505, 31, 42, 354, 732, 9031];
  for (const seed of seeds) {
    const world = generate(seed),
      { pit, vent, coast, rift, axis, pools } = world.land;
    assert.deepEqual(generate(seed).land.pools, pools);
    for (const pool of pools) {
      const h = world.floorAt(pool.x, pool.z);
      const surface = world.surfaceAt(pool.x, pool.z);
      assert(
        Math.abs(surface - pool.level) < 0.001 &&
          surface - h > 0.46 &&
          surface - h < 0.8,
      );
    }
    for (let i = -22; i <= 22; i += 2)
      for (let j = -22; j <= 22; j += 2) {
        const x = vent.x + i,
          z = vent.z + j,
          level = world.land.hotLevel(x, z);
        if (level > 0 && world.height(x, z) < level)
          assert(pools.some((p) => Math.hypot(p.x - x, p.z - z) <= p.r + 0.25));
      }
    assert(world.floorAt(pit.x, pit.z) < -2.8);
    assert(world.floorAt(pit.x, pit.z + 11) > world.floorAt(pit.x, pit.z + 8));
    assert(
      world.floorAt(coast.x + 3, coast.z + 1) < -0.3 &&
        world.floorAt(coast.x, coast.z + 5) > 0,
    );
    const mid = axis(rift.x);
    assert(world.floorAt(rift.x, mid) + 5 < world.floorAt(rift.x, mid + 9));
    const at = (hour, high = 0) => weatherAt(world, hour, -27, 34, high, false);
    assert(at(6).mist > at(6, 42).mist);
    for (const k of ["rain", "mist", "cloud", "aurora", "thunder", "flash"])
      assert(Math.abs(at(24 - 1e-6)[k] - at(24)[k]) < 0.001);
    let rain = 0,
      flash = 0,
      delayed = false;
    for (let i = 8 * 300; i <= 18 * 300; i++) {
      const front = at(i / 300);
      rain = Math.max(front.rain, rain);
      if (front.flash > 0.25) {
        flash++;
        assert.equal(front.thunder, 0);
        const quiet = weatherAt(world, i / 300, -27, 34, 0, true);
        assert.equal(quiet.flash, 0);
        assert.equal(quiet.rain, front.rain);
        if (at(i / 300 + 0.1).thunder > 0.1) delayed = true;
      }
    }
    assert(rain === 1 && flash > 0 && delayed);
    assert(at(23).aurora > 0);
  }
  const fx = weatherFX(w),
    storm = weatherAt(w, 12, 0, 0, 0, false, "storm");
  assert.equal(fx.update(storm, eye, false, false), 2000);
  assert(fx.group.children.every((c) => c.visible));
  assert.equal(fx.update(storm, eye, false, true), 1000);
  assert.equal(fx.update(storm, eye, true, true), 0);
  assert(fx.group.children.every((c) => !c.visible));
  const underwater = mixFor("Coastlands", 1, true, 1, 0, 100, 1, 1);
  assert.equal(underwater.thunder + underwater.rain, 0);
  const vent = w.land.vent,
    geyser = springs(w, new T.Texture());
  eye.set(vent.x, vent.level, vent.z);
  assert.equal(geyser.update(eye, 1, 4, false, false), 1);
  assert.equal(geyser.update(eye, 1, 25, false, true), 1);
  assert.equal(geyser.update(eye, 1, 14, false, false), 0);
  assert.equal(geyser.update(eye, 1, 4, true, false), 0);
  assert.equal(geyser.update(eye.set(0, 0, 0), 1, 4, false, false), 0);
  const fauna = wildlife(w);
  const animals = (
    x,
    z,
    compact = true,
    deep = false,
    cave = false,
    rain = 0,
    t = 104,
  ) => fauna.update(eye.set(x, 0, z), t, 1, rain, deep, cave, compact);
  assert(animals(0, 0).butterflies > 0 && animals(4, -43).dragonflies > 0);
  assert(animals(21, -23, true, true).fish > 0);
  assert.equal(animals(21, -23, true, true).birds, 0);
  assert.equal(animals(0, 0, false, false, false, 1).birds, 0);
  assert(Object.values(animals(0, 0, true, false, true)).every((n) => !n));
  const geo = fauna.group.children[0].geometry;
  const frame = (t) => {
    animals(21, -23, false, true, false, 0, t);
    return geo.attributes.position.array.slice(0, geo.drawRange.count * 3);
  };
  const still = frame(5);
  assert.notDeepEqual(still, frame(5.5));
  animals(-1039, 2700);
  assert.deepEqual(still, frame(5));
  for (let i = -12; i <= 12; i++)
    for (let j = -12; j <= 12; j++)
      for (const compact of [false, true]) {
        const { birds, fish, dragonflies, butterflies } = animals(
          i * 9,
          j * 9,
          compact,
        );
        const k = compact ? 1 : 2;
        assert(
          birds <= 8 * k &&
            fish <= 12 * k &&
            dragonflies + butterflies <= 8 * k,
        );
        assert(geo.drawRange.count <= geo.attributes.position.count);
      }
  console.log(
    "Landforms and natural storm cycles on eight seeds, shelter, wildlife motion and 1,250 budget samples passed",
  );
}

// Relics should be rare, stable across streaming and absent from the spawn view.
{
  const { wonders, isWonder } = await import("./discoveries.ts");
  const { sacred, devotional } = await import("./sanctuary.ts");
  const { place, stride } = await import("./traces.ts");
  const { relicGeometry, relics } = await import("./relics.ts");
  const { passages } = await import("./passage.ts");
  const sites = w.history.nearby(0, 0, 180);
  assert.deepEqual(
    sites.map((s) => s.kind),
    [
      "steps",
      "statue",
      "carving",
      "gauge",
      "quern",
      "channel",
      "gate",
      "court",
      ...sacred,
      "hind",
      "lanterns",
      "lotus",
      "crown",
      "fossil",
      "orrery",
    ],
  );
  const counts = {
    steps: 0,
    carving: 0,
    statue: 0,
    channel: 0,
    gauge: 0,
    quern: 0,
    gate: 0,
    court: 0,
    shrine: 0,
    bell: 0,
    font: 0,
    ...Object.fromEntries(
      [...Object.values(wonders), "crown"].map((k) => [k, 0]),
    ),
  };
  for (const s of sites.filter((s) => devotional(s.kind) || isWonder(s.kind))) {
    const oldCamp = generate(732, [{ x: s.x + 0.7, z: s.z }]);
    assert.deepEqual(
      oldCamp.history.nearby(0, 0, 180),
      sites.filter((t) => s.id !== t.id),
    );
  }
  let treads = 0,
    basins = 0;
  for (const seed of [0, 1, -505, 31, 42, 354, 732, 9031]) {
    const world = generate(seed);
    const initial = world.history.nearby(0, 0, 180);
    const seen = new Set();
    for (let i = -3; i <= 3; i++)
      for (let j = -3; j <= 3; j++) {
        basins++;
        const entries = world.history.nearby(i * 320, j * 320, 180);
        assert(
          entries.filter(
            (s) => !s.piers && !devotional(s.kind) && !isWonder(s.kind),
          ).length <= (!i && !j ? 6 : 1),
        );
        assert(
          entries.filter((s) => devotional(s.kind)).length <=
            (!i && !j ? 3 : 1),
        );
        assert(
          entries.filter((s) => s.piers && s.kind !== "crown").length <=
            (!i && !j ? 2 : 1),
        );
        assert(
          entries.filter((s) => isWonder(s.kind)).length <= (!i && !j ? 6 : 1),
        );
        for (const s of entries) {
          if (isWonder(s.kind)) {
            if (!s.piers)
              assert.equal(s.kind, wonders[world.zone(s.x, s.z, s.y)]);
            assert(
              entries.every(
                (t) => s === t || Math.hypot(s.x - t.x, s.z - t.z) >= 22,
              ),
            );
          }
          counts[s.kind]++;
          assert(!seen.has(s.id));
          seen.add(s.id);
          if (s.piers) {
            assert(Math.hypot(s.x, s.z) > 50 && world.history.clear(s.x, s.z));
            assert.equal(world.formations.nearby(s.x, s.z, 36).length, 0);
            assert.equal(world.surfaceAt(s.x, s.z), 0);
            const layer = passages(world, s.x, s.z);
            const mesh = relicGeometry(s);
            mesh.computeBoundingBox();
            assert(s.y + mesh.boundingBox.max.y < -1.5);
            mesh.dispose();
            for (const pier of s.piers) {
              const { x, z } = place(s, pier.x, pier.z);
              assert(Math.abs(world.floorAt(x, z) - s.y - pier.base) < 1e-6);
              const over = new T.Vector3(x, -0.92, z);
              layer.move(over, x, z, 0);
              assert.equal(over.x, x);
              assert.equal(over.z, z);
              const limit = -s.y - pier.top - 0.76;
              assert(
                submersion(30, 0, 0.033, x, z, s.yaw, layer) <= limit + 1e-6,
              );
              layer.move(over, x, z, limit + 0.1);
              assert(Math.hypot(over.x - x, over.z - z) > pier.r + 0.7);
            }
            if (s.kind === "gate") {
              const depth = -s.y - 2.1;
              const p = new T.Vector3();
              for (let k = 45; k >= -30; k--) {
                const q = place(s, 0, k / 10);
                const x = p.x,
                  z = p.z;
                p.set(q.x, -depth - 0.92, q.z);
                layer.move(p, x, z, depth);
                assert(Math.hypot(p.x - q.x, p.z - q.z) < 1e-5);
                assert.equal(
                  submersion(depth, 0, 0.033, p.x, p.z, s.yaw, layer),
                  depth,
                );
              }
            }
            continue;
          }
          assert(Math.hypot(s.x, s.z) > 50 && world.history.clear(s.x, s.z));
          assert(s.y > world.surfaceAt(s.x, s.z));
          assert.equal(world.formations.nearby(s.x, s.z, 36).length, 0);
          const travel = passages(world, s.x, s.z);
          const p = new T.Vector3(s.x, s.y, s.z);
          if (s.kind === "steps") {
            assert(s.treads.length >= 8 && s.treads.length <= 10);
            const post = place(s, -1.13, 3.5 * stride);
            p.set(post.x, s.y, post.z);
            travel.move(p, p.x, p.z);
            assert(Math.hypot(p.x - post.x, p.z - post.z) > 0.46);
            for (const [k, step] of s.treads.entries()) {
              const q = place(s, 0, (4.5 - k) * stride);
              assert(
                Math.abs(travel.floorAt(q.x, q.z) - step.height) < 0.00001,
              );
              p.set(q.x, step.height, q.z);
              travel.move(p, p.x, p.z);
              assert.equal(p.x, q.x);
              assert.equal(p.z, q.z);
              if (k)
                assert(
                  step.height > s.treads[k - 1].height &&
                    step.height - s.treads[k - 1].height < 0.3,
                );
              treads++;
            }
          } else if (s.kind === "channel") {
            assert.equal(s.levels.length, 6);
            for (const [k, h] of s.levels.entries()) {
              if (k) {
                assert(h < s.levels[k - 1]);
                const joint = place(s, 0, (k - 3) * 0.8);
                const mid = s.y + (s.levels[k - 1] + h) * 0.5;
                assert(Math.abs(travel.floorAt(joint.x, joint.z) - mid) < 1e-5);
              }
              const q = place(s, 0, (k - 2.5) * 0.8);
              assert(Math.abs(travel.floorAt(q.x, q.z) - h - s.y) < 0.00001);
            }
            const head = place(s, 0, -2.61);
            p.set(head.x, s.y, head.z);
            travel.move(p, p.x, p.z);
            assert(Math.hypot(p.x - head.x, p.z - head.z) > 0.57);
          } else {
            travel.move(p, s.x, s.z);
            assert(
              Math.hypot(p.x - s.x, p.z - s.z) >
                (s.kind === "gauge" ? 0.6 : 0.8),
            );
            if (s.kind === "gauge") {
              const offshore = place(s, 0, 3.8);
              assert(world.floorAt(offshore.x, offshore.z) < 0);
            }
            if (s.kind === "quern") {
              assert.equal(s.levels.length, 7);
              for (const side of [-1, 1]) {
                const gap = place(s, side * 0.83, -0.32);
                p.set(gap.x, s.y, gap.z);
                travel.move(p, p.x, p.z);
                assert(Math.hypot(p.x - gap.x, p.z - gap.z) < 0.05);
                const { x, z } = p;
                travel.move(p, x, z);
                assert(Math.hypot(p.x - x, p.z - z) < 1e-5);
              }
              const wall = place(s, 2, -0.91);
              p.set(wall.x, s.y, wall.z);
              travel.move(p, p.x, p.z);
              assert(Math.hypot(p.x - wall.x, p.z - wall.z) > 0.57);
            }
          }
        }
      }
    assert.deepEqual(world.history.nearby(0, 0, 180), initial);
  }
  assert(Object.values(counts).every((n) => n > 0));
  const models = relics(w, new T.Texture()),
    p = new T.Vector3();
  const triangles = {};
  for (const s of sites) {
    models.update(p.set(s.x, s.y, s.z), false);
    const mesh = models.group.children.find((m) => m.name === s.kind);
    assert.equal(mesh.visible, !s.piers);
    models.update(p, false, !!s.piers);
    assert(mesh.visible);
    const geo = mesh.geometry,
      copy = relicGeometry(s);
    for (const key of ["position", "color", "normal"]) {
      const attr = geo.attributes[key].array;
      assert(attr.every(Number.isFinite));
      assert.deepEqual(attr, copy.attributes[key].array);
    }
    triangles[s.kind] = geo.attributes.position.count / 3;
    assert(triangles[s.kind] < (s.piers ? 3000 : 2200));
    copy.dispose();
    models.update(p, true);
    assert(!models.group.visible);
    let freed = 0;
    geo.addEventListener("dispose", () => freed++);
    models.update(p.set(7000, 0, -4100), false);
    assert.equal(freed, 1);
  }
  console.log(
    "Trace sites, footing, solid bases, deterministic meshes and eviction passed",
    { basins, counts, treads, triangles },
  );
}

// Query gameplay data independently of culling, a player's camera or a mesh slot.
import { resourceWindow, varieties, candidates } from "./resources.ts";
import { patchGeometry } from "./patchArt.ts";
{
  const counts = {},
    ids = new Set(),
    shapes = new Set(),
    field = floraWindow(w);
  const scan = (a, b, changes = {}) =>
    resourceWindow(nodes, field(a, b, changes), a * 8, b * 8);
  const origin = scan(0, 0);
  const atSpawn = origin.nearby({ x: 0, y: w.floorAt(0, 0), z: 0 }, 12, {});
  for (const timer of ["plant", "tree", "mineral"]) {
    const target = nodes.find(
      (o) => o.tree === (timer === "tree") && Math.hypot(o.x, o.z) < 32,
    );
    const local = scan(Math.round(target.x / 8), Math.round(target.z / 8));
    const n = local.nearby(target, 10, {}).find((p) => p.timer === timer);
    assert(n, timer);
    assert.equal(local.nearby(n, 0.02, {})[0].id, n.id);
    assert(!local.nearby(n, 0.02, { [n.id]: 1 }).some((p) => p.id === n.id));
  }
  const examples = {};
  for (let a = -15; a <= 15; a += 5)
    for (let b = -15; b <= 15; b += 5) {
      const window = scan(a, b);
      assert(window.patches.length <= 25 * candidates);
      for (const p of window.patches) {
        assert(!ids.has(p.id));
        ids.add(p.id);
        counts[p.kind] = (counts[p.kind] ?? 0) + 1;
        const [x, y, z] = p.point;
        assert(Math.abs(w.floorAt(x, z) - y - 0.025) < 1e-6);
        assert(y + 0.025 > w.surfaceAt(x, z));
        assert.equal(w.zone(x, z, y + 0.025), p.region);
        assert(!w.history.clear(x, z));
        const site = window
          .nearby({ x, y, z }, 0.03, {})
          .find((s) => s.id === p.id);
        assert.equal(site.label, varieties[p.kind].label);
        assert.deepEqual(
          window
            .nearby({ x, y: y + 4, z }, 0.1, {})
            .filter((s) => s.id === p.id),
          [],
        );
        examples[p.kind] ??= { site, a, b };
      }
    }
  assert.deepEqual(
    scan(0, 0).nearby({ x: 0, y: w.floorAt(0, 0), z: 0 }, 12, {}),
    atSpawn,
  );
  for (const kind of Object.keys(varieties)) {
    const g = patchGeometry(kind);
    for (const attr of Object.values(g.attributes))
      assert(attr.array.every(Number.isFinite));
    assert(g.attributes.position.count / 3 <= 500);
    shapes.add(JSON.stringify(g.attributes.position.array));
    g.dispose();
    const { site, a, b } = examples[kind];
    const changes = {};
    disturb(changes, site.id, site.timer, 100);
    const saved = JSON.parse(JSON.stringify(changes));
    assert(!scan(a, b, saved).patches.some((p) => p.id === site.id));
    assert(!recover(saved, 100 + regen[site.timer] * 1000 - 1));
    assert(recover(saved, 100 + regen[site.timer] * 1000));
    assert.deepEqual(
      scan(a, b, saved)
        .nearby(site, 0.01, saved)
        .find((s) => s.id === site.id),
      site,
    );
  }
  assert.equal(shapes.size, Object.keys(varieties).length);
  console.log(
    "New patches, identity after streaming and expiry, 3D resource queries passed",
    counts,
  );
}
