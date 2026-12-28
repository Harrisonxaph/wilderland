// Continuous field simulation, no teleports, stock injection or clock skips.
// Search dry walkable ground, replay each step and retrace to the origin.
import assert from "node:assert/strict";
import { encounters } from "./encounters.ts";
import { build } from "./settlement.ts";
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
  const foes = encounters(
    w,
    l,
    changes,
    () => {},
    () => {},
  );
  let elapsed = 0,
    defended = 0;
  function tick(q, moving = true) {
    elapsed += 0.05;
    endure(l, 0.05, { ...env, moving, zone: w.zone(q.x, q.z, q.y) });
    foes.step(q, 0.05, false, false, nodes);
    assert(l.hp > 0);
  }
  function walk(to) {
    assert(pass(p, to));
    for (let i = 1; i <= 5; i++) {
      const q = at(p.x + ((to.x - p.x) * i) / 5, p.z + ((to.z - p.z) * i) / 5);
      tick(q);
      const threat = [...foes.herd.values()].find(
        (c) => c.wolf && c.hp > 0 && Math.hypot(c.x - q.x, c.z - q.z) < 2.9,
      );
      if (!threat) continue;
      for (let j = 0; j < 64 && threat.hp > 0; j++) {
        const yaw = Math.atan2(q.x - threat.x, q.z - threat.z);
        if (!foes.cooldown) foes.strike(q, yaw);
        tick(q, false);
      }
      if (threat.hp <= 0) defended++;
    }
    p = to;
    steps++;
    visited.add(Math.floor(p.x / 4) + "," + Math.floor(p.z / 4));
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
    while ((l.bag[id] ?? 0) < (id === "log" ? 8 : 3)) {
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
      for (
        let t = 0;
        t < job.duration + 0.05 && !changes[job.target.id];
        t += 0.05
      ) {
        tick(p, false);
        advance(job, 0.05, l, p, changes, true);
      }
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
  assert(
    craft(
      l,
      recipes.find((r) => r.out === "spear"),
      p,
      true,
    ),
  );
  route(
    (q) =>
      Math.hypot(q.x, q.z) > 40 && (seed === 31 ? q.z > 36 && q.x < -11 : true),
  );
  path.pop();
  for (const q of path.reverse()) walk(q);
  assert.equal(p.x, 0);
  assert.equal(p.z, 0);
  let base;
  for (let z = -5; z <= 5 && !base; z++)
    for (let x = -5; x <= 5 && !base; x++) {
      const result = build(
        l,
        w,
        changes,
        nodes,
        p,
        { x, z },
        "foundation",
        "timber",
        0,
      );
      if (!result.reason) base = result.piece;
    }
  assert(base);
  const saved = readWorld(
    exportWorld({
      seed,
      ...p,
      hour: 7.05 + elapsed / 15,
      yaw: 0,
      pins: [],
      seen: [...visited],
      life: l,
      changes,
    }),
  );
  if (seed !== 732) assert(defended >= 1);
  assert.equal(saved.life.gear.weapon, "spear");
  assert.deepEqual(saved.life.home.pieces[0], base);
  assert.equal(saved.life.bag.fire, 1);
  assert.deepEqual(saved.changes, changes);
  assert(saved.life.food > 0);
  console.log(
    "PASS continuous starter trip",
    seed,
    steps,
    "m, gathered wood and ore, crafted fire and spear, returned, built foundation, restored. Enemies defeated",
    defended,
    l.hp,
  );
}
