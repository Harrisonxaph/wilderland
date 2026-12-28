import assert from "node:assert/strict";
import { generate, recover } from "./world.ts";
import { layout, absolute, threshold, separate } from "./depth.ts";
import { descent } from "./descent.ts";
import {
  fixtures,
  residents,
  expedition,
  roomPoint,
  relative,
  glyphs,
} from "./keepers.ts";
import { restore } from "./provisions.ts";
import { obstacles } from "./obstacles.ts";
import { readWorld, exportWorld } from "./backups.ts";
import { turnDial, setting } from "./wings.ts";
const no = () => {},
  themes = new Set(),
  lengths = new Set();
let total = 0;
for (const seed of [732, 16, 309, 565, 1526, 22, 3, 89]) {
  const w = generate(seed);
  for (const s of w.ruins.nearby(0, 0, 1200)) {
    const v = layout(s, true),
      life = restore(),
      changes = {},
      g = obstacles(w, life, changes);
    total++;
    themes.add(v.theme.title);
    g.enter(v);
    const landing = absolute(s, 0, threshold + 0.65);
    const p = { ...landing },
      d = descent(w, p, { id: s.id, u: 0, v: -4 });
    assert(!d.current.theme);
    d.transfer(true);
    assert.deepEqual(v.walls, d.current.walls);
    const run = expedition(life, changes, g.obscured, no, no);
    run.enter(v);
    assert(run.passage(roomPoint(v, 0, -4)).swap);
    // Flood the actual walkable clearance at half-metre intervals, including pillar detours.
    const walk = [[0, -2]],
      reachable = new Set([0 - 2]);
    for (const [x, z] of walk)
      for (const [a, b] of [
        [x + 0.5, z],
        [x - 0.5, z],
        [x, z + 0.5],
        [x, z - 0.5],
      ]) {
        const key = a * 100 + b;
        if (
          reachable.has(key) ||
          !v.cell(a, b) ||
          separate({ x: a, z: b }, v.walls)
        )
          continue;
        walk.push([a, b]);
        reachable.add(key);
      }
    const accessible = (q) =>
      walk.some(([x, z]) => Math.hypot(q.x - x, q.z - z) < 0.71);
    assert(accessible({ x: v.anchors.boss.x, z: -36.2 }));
    const at = (i, j) => v.cell(i * 4, -2 - 4 * j);
    const queue = [at(0, 0)],
      steps = new Map([[queue[0], 0]]);
    for (const c of queue) {
      for (const [di, dj] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const b = at(c.i + di, c.j + dj);
        if (!b) continue;
        if (!steps.has(b)) {
          queue.push(b);
          steps.set(b, 1 + steps.get(c));
        }
      }
    }
    assert.equal(steps.size, v.cells.size, v.theme.title);
    lengths.add(steps.get(v.cell(v.anchors.boss.x, -34)));
    for (const f of [...fixtures(v), ...residents(s, v)]) {
      const q = relative(v, f);
      assert(steps.has(v.cell(q.x, q.z)) && accessible(q), f.id);
      assert(!separate(q, v.walls) && !g.blocked(f.x, f.y, f.z, true), f.id);
      if (f.kind) assert.equal(run.nearest(f)?.kind, f.kind);
    }
    const get = (k, code) =>
      run.props.find((f) => f.kind === k && f.code === code);
    const clue = run.claim(get("seal"));
    let sequence = [];
    if (v.theme.puzzle === "echo") {
      sequence = clue
        .split(" · ")[1]
        .split(" → ")
        .map((x) => glyphs.indexOf(x));
      if (clue.startsWith("Read backwards")) sequence.reverse();
    } else {
      for (let bits = 1; bits < 8; bits++) {
        const trial = [0, 1, 2].filter((i) => bits & (1 << i));
        if (
          trial.reduce(
            (n, i) => turnDial(n, i, v.theme.puzzle === "stars"),
            0,
          ) === setting(s)
        )
          sequence = trial;
      }
    }
    for (const i of sequence) run.claim(get("dial", i));
    assert(life.bag.tideDial, clue);
    const chest = get("coffer");
    assert(run.claim(chest));
    assert(!run.claim(chest));
    assert(run.claim(get("tablet")));
    assert(run.passage(get("tablet")));
    assert(run.passage(roomPoint(v, v.anchors.boss.x, -36.2)));
    Object.assign(p, chest);
    const save = readWorld(
      exportWorld({
        seed,
        life,
        changes,
        ...d.save(p),
        seen: [],
        pins: [],
        hour: 10,
        yaw: 0,
      }),
    );
    const q = { x: save.x, z: save.z },
      again = descent(w, q, save.vault);
    assert.equal(again.current.theme.title, v.theme.title);
    recover(save.changes, Date.now() + 1e9);
    const fresh = expedition(save.life, save.changes, g.obscured, no, no);
    fresh.enter(again.current);
    assert(!fresh.claim(chest));
    assert(!fresh.claim(get("dial", 1)));
    again.transfer(false);
    assert(again.current.theme);
    again.transfer(true);
    assert(!again.current.theme);
    assert(fresh.known(chest) && !fresh.known(fixtures(again.current)[0]));
    for (let j = 0; j < 20 && again.current; j++) {
      const prev = { ...q };
      Object.assign(q, absolute(s, 0, threshold - 3.6 + 0.25 * j));
      again.move(q, prev.x, prev.z);
    }
    assert(!again.current);
  }
}
console.log("Wings, themes and distinct shortest routes", total, themes.size, [
  ...lengths,
]);
assert.equal(themes.size, 11);
assert(lengths.size >= 3);
