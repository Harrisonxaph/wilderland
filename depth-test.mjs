import assert from "node:assert/strict";
import { PerspectiveCamera, Vector3 } from "three";
import { generate } from "./world.ts";
import {
  absolute,
  local,
  threshold,
  layout,
  stepY,
  separate,
  names,
} from "./depth.ts";
import { descent } from "./descent.ts";
import { architecture } from "./masonry.ts";
import { exportWorld, readWorld } from "./backups.ts";
import { passages } from "./passage.ts";

const seeds = [732, 0, 1, -505, 31, 42, 354, 9031];
let count = 0,
  steps = 0,
  legacySamples = 0,
  corrected = 0,
  peak = 0,
  peakFar = 0,
  peakNear = 0;
const patterns = new Set(),
  styles = new Set();
for (const seed of seeds) {
  const w = generate(seed);
  const nearby = w.ruins.nearby(0, 0, 1200);
  assert.deepEqual(
    new Set(nearby.map((s) => s.style)),
    new Set(Object.keys(names)),
  );
  // Travel beyond the cache and reproduce both location and architecture.
  w.ruins.nearby(4096, 4096, 1200);
  assert.deepEqual(w.ruins.nearby(0, 0, 1200), nearby);
  for (const s of nearby) {
    count++;
    const v = layout(s),
      hand = v.hand;
    patterns.add([...v.cells.keys()].join(","));
    assert.equal(w.zone(s.x, s.z), s.zone);
    assert(!w.history.nearby(s.x, s.z, 37).length);
    assert(!w.formations.nearby(s.x, s.z, 57).length);
    for (const x of [-12, 0, 12])
      for (const z of [-12, 0, 12]) {
        assert.equal(w.floorAt(s.x + x, s.z + z), s.y);
        assert(w.surfaceAt(s.x + x, s.z + z) < s.y);
      }
    for (const a of Object.values(v.anchors)) {
      assert(v.cell(a.x, a.z));
      assert(!separate({ ...a }, v.walls));
    }
    // Connectivity of every tile, including the side loop.
    const reached = new Set(),
      queue = [v.cell(0, -2)];
    for (const tile of queue) {
      if (!tile || reached.has(tile)) continue;
      reached.add(tile);
      for (const [x, z] of [
        [4, 0],
        [0, 4],
        [-4, 0],
        [0, -4],
      ])
        queue.push(v.cell(tile.i * 4 + x, -tile.j * 4 - 2 + z));
    }
    assert.equal(reached.size, v.cells.size);
    if (!styles.has(s.style)) {
      styles.add(s.style);
      // A prior-format save may occupy any point of a new building. One
      // correction must land outside all walls, including narrow corners.
      for (let i = -48; i <= 48; i++)
        for (let j = -48; j <= 48; j++) {
          legacySamples++;
          const p = absolute(s, i / 4, j / 4);
          w.ruins.collide(p);
          const q = local(s, p);
          if (q.x !== i / 4 || q.z !== j / 4) corrected++;
          assert(!separate(q, s.walls));
          assert(Math.hypot(q.x - i / 4, q.z - j / 4) < 2);
        }
      for (const [plan, detail] of [
        [v, true],
        [undefined, false],
        [undefined, true],
      ]) {
        const mesh = architecture(s, plan, detail);
        // Regenerate every style independently. Decorative wear should be
        // identical after an unload, including all chipped edges and colours.
        const again = architecture(s, plan, detail);
        for (const key of ["position", "color"]) {
          const data = mesh.attributes[key].array;
          assert(data.every(Number.isFinite));
          assert.deepEqual(data, again.attributes[key].array);
        }
        again.dispose();
        const n = mesh.attributes.position.count / 3;
        assert(Number.isFinite(mesh.boundingSphere.radius));
        assert(n > 0 && n < (plan ? 56000 : 24000));
        if (plan) peak = Math.max(peak, n);
        else if (detail) peakNear = Math.max(peakNear, n);
        else peakFar = Math.max(peakFar, n);
        mesh.dispose();
      }
    }
    const p = new Vector3();
    Object.assign(p, absolute(s, 0, 12));
    p.y = s.y;
    let d = descent(w, p);
    const surface = passages(w, p.x, p.z);
    function walk(x, z) {
      const dest = absolute(s, x, z + threshold);
      const start = p.clone(),
        n = Math.ceil(Math.hypot(dest.x - start.x, dest.z - start.z) / 0.31);
      for (let i = 1; i <= n; i++) {
        const { x: ox, z: oz } = p;
        p.x = start.x + ((dest.x - start.x) * i) / n;
        p.z = start.z + ((dest.z - start.z) * i) / n;
        if (!d.current) surface.move(p, ox, oz);
        d.move(p, ox, oz);
        const y = d.current ? d.floor(p.x, p.z) : surface.floorAt(p.x, p.z);
        assert(Math.abs(y - p.y) < 0.13);
        p.y = y;
        steps++;
      }
      assert(
        Math.hypot(p.x - dest.x, p.z - dest.z) < 0.001,
        JSON.stringify({ seed, id: s.id, x, z, pos: local(s, p) }),
      );
    }
    // Both rows of doorways, from the public lane.
    if (s.style !== "Meridian")
      for (const z of [4.7, -5.5]) {
        walk(0, Math.max(1, z - threshold));
        for (const i of [-1, 1]) {
          walk(i * 4.22, Math.max(1, z - threshold));
          walk(i * 4.22, z - threshold);
          walk(i * 8, z - threshold);
          walk(i * 4.22, z - threshold);
          walk(i * 4.22, Math.max(1, z - threshold));
          walk(0, Math.max(1, z - threshold));
        }
      }
    walk(0, -3);
    assert.equal(d.current?.site.id, s.id);
    // Try to walk and pan through a solid wall.
    const eye = new PerspectiveCamera();
    const point = absolute(s, 5, threshold - 3);
    eye.position.set(point.x, p.y + 2, point.z);
    d.clip(eye, p);
    assert(local(s, eye.position).x < 1.8);
    for (let i = 0; i < 14; i++) {
      const { x, z } = p;
      p.x += 0.325 * s.cs;
      p.z -= 0.325 * s.sn;
      d.move(p, x, z);
    }
    assert(d.local(p.x, p.z).x < 1.5);
    walk(0, -3);
    walk(0, -14);
    walk(hand * 17, -14);
    walk(hand * 17, -6);
    walk(hand * 26, -6);
    assert.equal(d.current.cell(hand * 26, -6).room, "secret");
    const save = {
      seed,
      ...d.save(p),
      changes: {},
      yaw: 0,
      hour: 11,
      seen: [],
      pins: [],
    };
    const restored = readWorld(exportWorld(save));
    const landing = { x: restored.x, z: restored.z };
    d = descent(w, landing, restored.vault);
    assert.equal(d.current?.site.id, s.id);
    assert.equal(landing.x, p.x);
    assert.equal(landing.z, p.z);
    assert(!descent(w, { ...save }, { ...save.vault, u: 39 }).current);
    assert.throws(() => readWorld(exportWorld({ ...save, depth: 3 })));
    walk(hand * 17, -6);
    walk(hand * 17, -14);
    walk(0, -14);
    walk(0, -34);
    assert.equal(p.y, s.y + stepY(-34));
    const a = -hand * v.far * 4;
    walk(a, -34);
    const cross = v.cell(-hand * 8, -10) ? -10 : -18;
    walk(a, cross);
    walk(-hand * 7, cross);
    // The posts at the edge of the nave leave a path through the middle.
    walk(-hand * 5.4, cross);
    walk(-hand * 5.4, -14);
    walk(0, -14);
    walk(0, -0.1);
    walk(0, 0.32);
    assert(!d.current && !d.save(p));
  }
  const first = nearby[0];
  assert(!generate(seed, [first]).ruins.at(first.x, first.z));
}
assert(patterns.size >= 120);
console.log("World depth", {
  count,
  steps,
  legacySamples,
  corrected,
  patterns: patterns.size,
  peak,
  peakNear,
  peakFar,
});
