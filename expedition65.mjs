import assert from "node:assert/strict";
import { generate } from "./world.ts";
import { navigation, range, hold } from "./marine.ts";
import { restore, craft, recipes, give } from "./provisions.ts";
import { active, friends } from "./companions.ts";
import { trace, salvage, seaMap, charts } from "./cartography.ts";
import { signals, collect, schedule, happenings } from "./happenings.ts";
import { readWorld, exportWorld } from "./backups.ts";
import { encounters } from "./encounters.ts";
const w = generate(732),
  other = generate(732),
  life = restore(),
  changes = {},
  all = new Set(),
  no = () => {};
const e = encounters(w, restore(), {}, no, no);
let count = 0;
for (let i = -5; i < 5; i++)
  for (let j = -5; j < 5; j++) {
    let last = -1,
      id = "";
    for (let t = 0; t < 72; t += 0.5) {
      const a = schedule(w, i, j, t);
      assert.deepEqual(a, schedule(other, i, j, t));
      if (!a) continue;
      assert(t >= a.start && t < a.end);
      if (id === a.id) continue;
      assert(last < 0 || a.start - last > 1);
      id = a.id;
      last = a.end;
      count++;
      if (!all.has(a.kind)) {
        const c = {},
          l = restore();
        assert(!collect(a, l, a, a.end, c));
        assert(collect(a, l, a, a.start + 0.5, c));
        assert(!collect(a, l, a, a.start + 0.6, c));
        assert(signals(w, a, t).length <= 2);
        e.signs([a]);
        const near = { ...a, z: a.z + 10 };
        for (let n = 0; n < 120; n++) e.step(near, 0.02, false, false, []);
        assert(e.herd.size <= 9);
        all.add(a.kind);
      }
    }
  }
assert.equal(all.size, Object.keys(happenings).length);
console.log(
  "PASS",
  count,
  "event windows, all seven families, cooldowns, cap and expiry",
);
const home = { x: 518, y: w.floorAt(518, 269), z: 269 },
  p = { ...home },
  s = w.islands.cell(4, 1),
  dog = friends(w, life, p, () => false);
const nav = navigation(w, life, p);
let time = 9.27;
function frame() {
  time += 0.04 / 15;
  p.y = nav.active ? 0.22 : Math.max(-0.92, w.floorAt(p.x, p.z));
  dog.tick(0.04, nav.hull?.yaw ?? 0, false, !!nav.active, [], no);
}
function walk(q) {
  for (let i = 0; i < 800 && range(p, q) > 0.18; i++) {
    const d = range(p, q);
    p.x += (0.16 * (q.x - p.x)) / d;
    p.z += (0.16 * (q.z - p.z)) / d;
    frame();
  }
  assert(range(p, q) < 0.2);
}
function sail(q) {
  for (let i = 0; i < 1800 && range(p, q) > 1.25; i++) {
    const d = range(p, q);
    nav.step((q.x - p.x) / d, (q.z - p.z) / d, 0, 0.04, time, 0.3);
    frame();
  }
  assert(range(p, q) < 1.3, JSON.stringify([p, q]));
  assert(nav.command("cutter", "anchored"));
  assert(range(active(life), p) < 1);
}
const r = recipes.find((r) => r.out === "cutter");
life.stations.bench = { ...home, x: home.x + 2 };
give(life, { ...r.inputs, meat: 1 });
assert(craft(life, r, p, true));
for (let i = 0; i < 10; i++) frame();
dog.feed("hound");
assert.equal(active(life).kind, "hound");
walk({ x: 518, z: 263 });
assert(nav.board("cutter", 0));
sail({ x: 518, z: 209 });
const berth = { ...p };
nav.leave();
walk(s);
assert(range(s, p) < 1);
assert(salvage(w, life, p, changes, s).includes("Field notes"));
assert(!salvage(w, life, p, changes, s));
const m = seaMap(w, s);
walk(m.inscription);
assert.equal(trace(w, life, p, changes, s), m.clue);
walk(m.cache);
assert(trace(w, life, p, changes, s).includes("Unearthed"));
const event = signals(w, s, time).find((a) => a.kind === "drift");
assert(event, "expedition time " + time);
walk(event);
assert(collect(event, life, p, time, changes));
walk(berth);
assert(nav.board("cutter", Math.PI));
assert(hold(life, "cutter", "mirePearl", 1, p));
sail({ x: 518, z: 263 });
assert(hold(life, "cutter", "mirePearl", -1, p));
nav.leave();
walk(home);
for (let i = 0; i < 120; i++) frame();
const backup = readWorld(
  exportWorld({
    seed: 732,
    life,
    ...p,
    hour: time,
    changes,
    seen: [],
    pins: [],
    yaw: 0,
  }),
);
assert(range(active(backup.life), home) < 4);
assert(charts(w, backup.changes)[0].done);
assert.equal(backup.life.bag.mirePearl, 2);
assert(!collect(event, backup.life, event, event.start + 0.5, backup.changes));
console.log(
  "PASS crafted cutter, fed hound, sailed to",
  s.name,
  "recovered treasure, salvaged event, returned to shore and restored",
  Math.round(time * 100) / 100,
);
