import { devotional } from "./sanctuary.ts";
import { place } from "./traces.ts";
import assert from "node:assert/strict";
import { generate } from "./world.ts";
import { catchSpot, sites } from "./activities.ts";
import { restore } from "./provisions.ts";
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
