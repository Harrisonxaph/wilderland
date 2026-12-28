// Continuous field simulation, no teleports, stock injection or clock skips.
// Search dry walkable ground, replay each step and retrace to the origin.
import assert from "node:assert/strict";
import { generate } from "./world.ts";
import { restore, craft, recipes, endure } from "./provisions.ts";
import { begin, advance, requirementFor } from "./activities.ts";
import { obstacles } from "./obstacles.ts";
import { resourceWindow } from "./resources.ts";
import { readWorld, exportWorld } from "./backups.ts";
for (const seed of [732, 31, -505]) {
  const w = generate(seed),
    l = restore(),
    changes = {},
    g = obstacles(w, l, changes),
    nodes = [];
  for (let i = -2; i <= 2; i++)
    for (let j = -2; j <= 2; j++) nodes.push(...w.populate(i, j));
  g.index(nodes);
  const at = (x, z) => ({ x, z, y: w.floorAt(x, z) });
  let p = at(0, 0),
    steps = 0;
  const free = (q) =>
    q.y > w.surfaceAt(q.x, q.z) + 0.09 &&
    !g.blocked(q.x, q.y, q.z, true) &&
    !w.history.clear(q.x, q.z) &&
    !w.formations.clear(q.x, q.z);
  function pass(a, b) {
    if (!free(b) || Math.abs(a.y - b.y) > 0.51) return false;
    return [0.25, 0.5, 0.75].every((t) =>
      free(at(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t)),
    );
  }
  const path = [p],
    visited = new Set();
  const env = {
    zone: "Meadows",
    night: false,
    rain: 0,
    fire: false,
    sheltered: false,
    swimming: false,
    moving: true,
    busy: false,
  };
  function walk(to) {
    assert(pass(p, to));
    p = to;
    steps++;
    visited.add(Math.floor(p.x / 4) + "," + Math.floor(p.z / 4));
    endure(l, 0.25, { ...env, zone: w.zone(p.x, p.z, p.y) });
  }
  function route(test) {
    const todo = [[p, []]],
      seen = new Set([p.x + "," + p.z]);
    for (const [pos, way] of todo) {
      const result = test(pos);
      if (result) {
        for (const a of way) {
          walk(a);
          path.push(a);
        }
        return result;
      }
      for (const [i, j] of [
        [1, 0],
        [0, -1],
        [-1, 0],
        [0, 1],
      ]) {
        const x = pos.x + i,
          z = pos.z + j,
          key = x + "," + z;
        if (seen.has(key) || Math.hypot(x, z) > 55) continue;
        const q = at(x, z);
        if (pass(pos, q)) {
          seen.add(key);
          todo.push([q, [...way, q]]);
        }
      }
    }
    assert.fail("No path");
  }
  for (const [id, tag] of [
    ["log", "wood"],
    ["stone", "ore"],
  ]) {
    while ((l.bag[id] ?? 0) < 2) {
      const t = route((q) =>
        resourceWindow(nodes, { plants: [], patches: [] }, q.x, q.z)
          .nearby(q, 2.95, changes)
          .find(
            (s) =>
              s.tag === tag &&
              !requirementFor(s, l) &&
              !g.obscured(q, s, false, s.id),
          ),
      );
      const job = begin(t, l, p, 0.5);
      assert(job);
      advance(job, job.duration + 0.1, l, p, changes, true);
      assert(changes[t.id]);
      assert(l.bag[id]);
    }
  }
  assert(
    craft(
      l,
      recipes.find((r) => r.out === "fire"),
      p,
      true,
    ),
  );
  route((q) => Math.hypot(q.x, q.z) > 40);
  path.pop();
  for (const q of path.reverse()) walk(q);
  assert.equal(p.x, 0);
  assert.equal(p.z, 0);
  const saved = readWorld(
    exportWorld({
      seed,
      ...p,
      hour: 8,
      yaw: 0,
      pins: [],
      seen: [...visited],
      life: l,
      changes,
    }),
  );
  assert.equal(saved.life.bag.fire, 1);
  assert.deepEqual(saved.changes, changes);
  assert(saved.life.food > 0);
  console.log(
    "PASS continuous starter trip",
    seed,
    steps,
    "m, gathered wood and ore, crafted fire, returned, restored",
  );
}
