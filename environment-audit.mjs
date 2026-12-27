import { absolute, layout, threshold } from "./depth.ts";
import { devotional } from "./sanctuary.ts";
import { place } from "./traces.ts";
import assert from "node:assert/strict";
import { generate } from "./world.ts";
import { catchSpot, sites } from "./activities.ts";
import { restore } from "./provisions.ts";
import { beasts } from "./bestiary.ts";
import { creature } from "./encounters.ts";
import { obstacles } from "./obstacles.ts";
const life = restore();
life.bag.fire = 1;
const counts = {
  spawn: 0,
  inside: 0,
  fish: 0,
  bank: 0,
  camp: 0,
  damp: 0,
  conflict: 0,
};
for (const seed of [0, 1, -505, 31, 42, 354, 732, 9031]) {
  const w = generate(seed),
    nodes = [];
  for (let a = -3; a <= 2; a++)
    for (let b = -3; b <= 2; b++) nodes.push(...w.populate(a, b));
  const geom = obstacles(w, life, {});
  geom.index(nodes);
  for (let i = -6; i < 6; i++)
    for (let j = -6; j < 6; j++) {
      const c = creature(w, i, j, geom.blocked);
      if (!c) continue;
      counts.spawn++;
      if (geom.blocked(c.x, c.y, c.z, true)) counts.inside++;
    }
  for (let x = -110; x <= 110; x += 5)
    for (let z = -110; z <= 110; z += 5) {
      const y = w.floorAt(x, z),
        p = { x, y, z };
      if (y < w.surfaceAt(x, z)) continue;
      if (y < 3) {
        const q = catchSpot(w, p, 0, {}, geom.impact);
        if (q) {
          counts.fish++;
          for (let k = 1; k < 16; k++) {
            const t = k / 16,
              a = x + t * (q.x - x),
              b = z + t * (q.z - z);
            const h = y + 1.6 + t * (q.y - y - 1.6);
            if (w.floorAt(a, b) >= h || geom.impact(a, h, b)) {
              counts.bank++;
              break;
            }
          }
        }
      }
      if (x % 10 || z % 10) continue;
      const local = nodes.filter((n) => Math.hypot(n.x - x, n.z - z) < 7);
      for (let q of sites(life, "fire", w, p, 0, local)) {
        counts.camp++;
        for (let i = 0; i < 16; i++) {
          const a = q.x + 0.75 * Math.cos((i * Math.PI) / 8),
            b = q.z + 0.75 * Math.sin((i * Math.PI) / 8);
          if (w.floorAt(a, b) < w.surfaceAt(a, b)) {
            counts.damp++;
            break;
          }
        }
        if (
          local.some(
            (n) =>
              Math.hypot(q.x - n.x, q.z - n.z) <
              0.75 + n.s * (n.tree ? 0.18 : 0.79),
          )
        )
          counts.conflict++;
      }
    }
}
assert(
  counts.spawn > 750 && counts.fish > 200 && counts.camp > 15000,
  "Survey lost coverage",
);
for (const error of ["inside", "bank", "damp", "conflict"])
  assert.equal(counts[error], 0, error);
console.log("Eight-seed environment survey passed", counts);

// A camp already present in an old save takes precedence over stonework.
// Check the actual site selector and attack probe, including rotated bases.
const w = generate(732);
for (const s of w.history.nearby(0, 0, 180).filter((s) => devotional(s.kind))) {
  const geom = obstacles(w, life, {});
  const p = { ...place(s, 0, 2.15), y: s.y };
  const q = { ...place(s, 0, -2.15), y: s.y };
  assert(geom.obscured(p, q));
  assert(geom.obscured(p, q, true));
  assert(
    sites(life, "fire", w, p, s.yaw, []).every(
      (t) => Math.hypot(s.x - t.x, s.z - t.z) >= 2.65,
    ),
  );
  const relocated = generate(732, [p]);
  assert(!relocated.history.nearby(s.x, s.z, 5).length);
}
// Place a station over an actual animal's seed location before streaming it.
const first = creature(w, 1, -1);
life.stations.fire = { ...first.home };
const geom = obstacles(w, life, {});
const next = creature(w, 1, -1, geom.blocked);
assert(!next || !geom.blocked(next.x, next.y, next.z, true));
assert.equal(
  catchSpot(w, { x: 15, y: w.floorAt(15, -5.7), z: -5.7 }, 0, {}, () => true),
  undefined,
);
console.log(
  "Relic cover, camp precedence, animal clearance and blocked casts passed",
);

import {
  observations,
  catalogue,
  validNotes,
  recordEcho,
} from "./observations.ts";
import { exportWorld, readWorld } from "./backups.ts";
import { bend } from "./geology.ts";
import { varieties } from "./resources.ts";

const notes = [];
const visit = observations(w, notes);
const subjects = () => notes.map((n) => n.id);
for (const s of w.history.nearby(0, 0, 180)) {
  const region = w.zone(s.x, s.z, s.y);
  const p = { ...place(s, 0, 2.4), y: s.y + 1 };
  if (s.piers) {
    visit({ ...p, y: -0.92 }, region, 0, false, undefined, []);
    assert(!subjects().includes(s.kind));
  }
  visit(p, region, 0, !!s.piers, undefined, []);
  assert(subjects().includes(s.kind));
  const prior = structuredClone(notes);
  visit(p, region, 17, !!s.piers, undefined, []);
  assert.deepEqual(notes, prior);
}
for (const s of w.formations.nearby(0, 0, 180)) {
  if (!s.length) {
    visit({ ...s, y: s.base }, "Coastlands", 1, false, undefined, []);
    continue;
  }
  const sea = s.kind === "Sea cave";
  for (const t of [3, s.length - 5]) {
    const p = { x: s.x + bend(s, t), y: s.base, z: s.z + s.dir * t };
    visit(p, "Mountains", 1, false, undefined, []);
    assert(!subjects().includes(s.kind));
    if (sea) visit(p, "Coastlands", 1, false, s, []);
    assert(!subjects().includes(s.kind));
    visit(p, sea ? "Coastlands" : "Mountains", 1, sea, s, []);
    assert.equal(subjects().includes(s.kind), t > 3);
  }
}
for (const p of [
  { x: w.grove.x, z: w.grove.z + 6 },
  w.rivers.greatFalls.pool,
  w.land.vent,
  w.land.coast,
  w.land.rift,
  w.land.pit,
]) {
  const y = w.floorAt(p.x, p.z);
  visit({ ...p, y }, w.zone(p.x, p.z, y), 1, false, undefined, []);
}
const start = { x: 0, z: 0, y: w.floorAt(0, 0) };
const specimens = Object.keys(varieties).map((kind) => ({
  kind,
  point: [0, start.y, 0],
}));
visit(
  start,
  "Meadows",
  1,
  false,
  undefined,
  [
    ...Object.keys(beasts).map((species) => ({
      ...start,
      species,
      wolf: beasts[species].temper !== "shy",
    })),
  ],
  specimens,
  0.85,
);
for (const s of w.ruins.nearby(0, 0, 500)) {
  visit(s, s.zone, 1, false, undefined, []);
  const v = layout(s);
  visit(
    { ...absolute(s, 26 * v.hand, threshold - 8), y: s.y - 2 },
    s.zone,
    1,
    false,
    undefined,
    [],
    [],
    0,
    v,
  );
}
import { species } from "./remains.ts";
import { relicGeometry } from "./relics.ts";
let surveyed = 0,
  heaviest = 0;
for (const seed of [0, 1, -505, 31, 42, 354, 732, 9031]) {
  const terrain = generate(seed);
  const records = terrain.bones.nearby(0, 0, 900);
  // More than 24 cells, so the repeat also exercises cache eviction.
  assert.deepEqual(terrain.bones.nearby(0, 0, 900), records);
  for (const s of records) {
    surveyed++;
    assert(!terrain.ruins.clear(s.x, s.z, false, 26));
    assert(!terrain.history.nearby(s.x, s.z, 12, true).length);
    assert(terrain.history.clear(s.x, s.z));
    const p = { x: s.x, z: s.z };
    terrain.history.avoid(p);
    if (s.deep) {
      assert(s.y < -5.3 && s.kind === "abyssal");
      assert.deepEqual(p, { x: s.x, z: s.z });
      assert(terrain.history.diveBed(p.x, p.z, s.y) > s.y + 2);
      terrain.history.avoid(p, -s.y - 1);
    } else assert.equal(s.kind, species[terrain.zone(s.x, s.z, s.y)]);
    assert(Math.hypot(p.x - s.x, p.z - s.z) > 1);
    const mesh = relicGeometry(s, terrain.floorAt);
    mesh.computeBoundingSphere();
    assert(mesh.boundingSphere.radius < 6);
    heaviest = Math.max(heaviest, mesh.attributes.position.count / 3);
    mesh.dispose();
  }
}
assert(heaviest < 3000 && surveyed > 50);
console.log(
  "Ancient animal placements and maximum triangles",
  surveyed,
  heaviest,
);
const finds = w.bones.nearby(0, 0, 420);
for (const s of finds) {
  if (subjects().includes(s.kind)) continue;
  const p = {
    x: s.x + 2 * s.cos,
    y: s.deep ? s.y + 2.6 : s.y,
    z: s.z - 2 * s.sin,
  };
  const region = w.zone(s.x, s.z, s.y);
  if (s.deep) {
    visit({ ...p, y: -0.92 }, region, 0, false, undefined, []);
    assert(!subjects().includes(s.kind));
  }
  visit(p, region, 0, s.deep, undefined, []);
  assert(subjects().includes(s.kind));
  const first = relicGeometry(s, w.floorAt),
    second = relicGeometry(s, w.floorAt);
  for (const key of ["position", "color", "normal"]) {
    assert(first.attributes[key].array.every(Number.isFinite));
    assert.deepEqual(first.attributes[key].array, second.attributes[key].array);
  }
  first.dispose();
  second.dispose();
  const shifted = generate(732, [s]);
  assert.deepEqual(
    shifted.bones.nearby(0, 0, 420),
    finds.filter((other) => other.id !== s.id),
  );
}
import { worldPoint } from "./colossi.ts";
let giants = 0,
  probes = 0,
  maxTriangles = 0;
for (const seed of [732, 0, 1, -505, 31, 42, 354, 9031]) {
  const terrain = generate(seed);
  const group = terrain.giants.nearby(0, 0, 5100);
  assert.deepEqual(terrain.giants.nearby(0, 0, 5100), group);
  assert(!terrain.giants.nearby(0, 0, 900).length);
  const cells = new Set();
  for (const s of group) {
    assert(!cells.has(s.id));
    cells.add(s.id);
    giants++;
    assert.equal(terrain.giants.nearby(s.x, s.z, 1)[0].id, s.id);
    assert(!terrain.ruins.nearby(s.x, s.z, 76).length);
    assert(!terrain.history.nearby(s.x, s.z, 54, true).length);
    assert(!terrain.bones.nearby(s.x, s.z, 52).length);
    for (let i = -16; i <= 8; i += 0.5) {
      const p = worldPoint(s, 0, i),
        q = { ...p };
      assert(terrain.floorAt(p.x, p.z) > terrain.surfaceAt(p.x, p.z) + 0.1);
      terrain.history.avoid(q);
      assert.deepEqual(q, p);
      assert.equal(terrain.giants.sight(p).kind, s.kind);
    }
    for (const b of s.solids) {
      const p = worldPoint(s, b.u, b.v);
      assert(terrain.history.clear(p.x, p.z));
      terrain.history.avoid(p);
      const q = { ...p };
      terrain.history.avoid(q);
      assert(Math.hypot(p.x - q.x, p.z - q.z) < 1e-5);
      assert(
        !s.solids.some((other) => {
          const c = worldPoint(s, other.u, other.v);
          return Math.hypot(c.x - q.x, c.z - q.z) < other.r - 1e-5;
        }),
      );
      probes++;
    }
    const mesh = relicGeometry(s, terrain.floorAt);
    mesh.computeBoundingBox();
    assert(mesh.boundingBox.max.z - mesh.boundingBox.min.z > 65);
    assert(mesh.boundingBox.max.y - mesh.boundingBox.min.y > 14);
    for (const attr of Object.values(mesh.attributes))
      assert(attr.array.every(Number.isFinite));
    maxTriangles = Math.max(maxTriangles, mesh.attributes.position.count / 3);
    if (seed === 732 && !subjects().includes(s.kind)) {
      const far = worldPoint(s, 0, 42);
      const p = { x: s.x, y: s.y, z: s.z };
      const region = w.zone(s.x, s.z, s.y);
      visit(
        { ...far, y: w.floorAt(far.x, far.z) },
        region,
        0,
        false,
        undefined,
        [],
      );
      visit(p, region, 0, true, undefined, []);
      assert(!subjects().includes(s.kind));
      visit(p, region, 0, false, undefined, []);
      assert(subjects().includes(s.kind));
      assert(!generate(seed, [p]).giants.nearby(s.x, s.z, 1).length);
      const outside = worldPoint(s, 0, 44);
      const reloaded = generate(seed, [outside]).giants.nearby(s.x, s.z, 1)[0];
      assert.deepEqual(reloaded, s);
      const again = relicGeometry(reloaded, terrain.floorAt);
      for (const key of ["position", "color"])
        assert.deepEqual(
          mesh.attributes[key].array,
          again.attributes[key].array,
        );
      again.dispose();
    }
    mesh.dispose();
  }
}
assert(giants > 10 && giants < 130 && maxTriangles < 7200);
console.log(
  "Colossi, collision probes, largest mesh",
  giants,
  probes,
  maxTriangles,
);
import { niches, pocket } from "./calendar.ts";
import { pocketArt } from "./pocketArt.ts";
import { specimens as recordSamples } from "./observations.ts";
const visited = new Set();
for (let r = 0; r <= 22 && visited.size < Object.keys(niches).length; r++)
  for (let i = -r; i <= r; i++)
    for (let j = -r; j <= r; j++) {
      if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue;
      const q = pocket(w, i, j);
      if (!q || visited.has(q.kind)) continue;
      visited.add(q.kind);
      assert.deepEqual(pocket(w, i, j), q);
      const g = pocketArt(w, q);
      assert(
        g.attributes.position.count > 0 && g.attributes.position.count < 14000,
      );
      for (const a of Object.values(g.attributes))
        assert(a.array.every(Number.isFinite));
      g.dispose();
      visit(
        q,
        q.region,
        2,
        q.y < -0.4,
        undefined,
        [],
        [],
        0,
        undefined,
        q.kind,
      );
    }
assert.equal(visited.size, 33);
recordSamples(
  notes,
  {
    dace: 1,
    trout: 1,
    bass: 1,
    eel: 1,
    char: 1,
    fish: 1,
    iron: 2,
    tin: 1,
    copper: 1,
    quartz: 1,
    salt: 1,
  },
  start,
  "Meadows",
  1,
);
for (const subject of [
  "hart",
  "veil",
  "kiln",
  "reef",
  "wing",
  "cinder",
  "cache",
  "tablet",
  "coffer",
  "dial",
  "seal",
  "offering",
  "grate",
]) {
  assert(recordEcho(notes, subject, start, "Meadows", 1));
  assert(!recordEcho(notes, subject, start, "Meadows", 2));
}
assert.deepEqual(subjects().sort(), Object.keys(catalogue).sort());
assert(validNotes(notes));
const worldFile = {
  ...start,
  seed: 732,
  yaw: 0,
  hour: 12,
  changes: {},
  pins: [],
  seen: [],
  notes,
};
assert.deepEqual(readWorld(exportWorld(worldFile)).notes, notes);
for (const bad of [
  { id: "__proto__" },
  { day: -1 },
  { x: "0" },
  { region: "Bog" },
  { id: notes[1].id },
]) {
  const copy = structuredClone(worldFile);
  Object.assign(copy.notes[0], bad);
  assert.throws(() => readWorld(exportWorld(copy)));
}
console.log(
  "First sightings, immersion, cave interiors, notes and backup validation passed",
  notes.length,
);
