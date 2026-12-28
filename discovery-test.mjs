import assert from "node:assert/strict";
import { generate } from "./world.ts";
import { layout } from "./depth.ts";
import { restore, give, use, validPlans, relicPlans } from "./provisions.ts";
import { order } from "./workshop.ts";
import { project, shopping } from "./expedition.ts";
import { readWorld, exportWorld } from "./backups.ts";
import { expedition, roomPoint } from "./keepers.ts";
import { ruinsLog } from "./ruinsLog.ts";
import { fixtureArt } from "./fixtureArt.ts";
import { encounters } from "./encounters.ts";
const w = generate(732),
  s = w.ruins.nearby(0, 0, 1200)[0],
  v = layout(s, true),
  no = () => {},
  changes = {},
  p = { x: 0, y: 0, z: 0 };
function backup(life) {
  return readWorld(
    exportWorld({
      seed: 732,
      ...p,
      life,
      changes,
      seen: [],
      pins: [],
      hour: 10,
      yaw: 0,
    }),
  );
}
for (const r of relicPlans) {
  const l = restore();
  give(l, r.inputs);
  l.stations[r.at] = p;
  assert.equal(
    order(
      l,
      p,
      true,
      r,
      { quantity: 1, equip: false, chests: false, components: false },
      true,
    ),
    "",
  );
  give(l, { [r.out]: -r.amount });
  l.pinned = r.out;
  l.favourites = [r.out];
  const after = backup(l).life;
  assert(!after.bag[r.out] && !after.bag[Object.keys(r.inputs)[0]]);
  assert(after.recovered.includes(r.out) && after.favourites.includes(r.out));
  assert.equal(project(after), r);
  const list = shopping(r, after.bag);
  assert(
    list.short[
      Object.keys(r.inputs)[0] === "rainsteel"
        ? "argent"
        : Object.keys(r.inputs)[0]
    ] && list.stations.length > 0,
  );
  assert(!validPlans({ ...after, recovered: ["log"] }));
  const legacy = restore({ ...l, recovered: undefined, bag: { ...r.inputs } });
  assert(legacy.recovered.includes(r.out));
}
const l = restore(),
  run = expedition(l, changes, () => false, no, no);
run.enter(layout(s));
run.enter(v);
const find = (kind) => run.props.find((f) => f.kind === kind);
run.claim(find("coffer"));
changes["deep:" + v.key] = Date.now() + 100000;
const logs = ruinsLog(w, backup(l).changes);
assert.equal(logs.length, 2);
assert.match(logs.find((q) => q.key === v.key).status, /opened/);
assert.match(logs.find((q) => q.key === s.id).status, /hidden/);
assert.match(logs.find((q) => q.key === v.key).watch, /Returns/);
const grate = find("grate");
for (let i = 0; i < 32; i++) run.hazard(grate, 0.1, false, false);
assert.equal(l.hp, 100);
for (let i = 0; i < 9; i++) run.hazard(grate, 0.1, false, false);
assert(l.hp < 100);
const ward = restore(),
  a = expedition(ward, {}, () => false, no, no);
a.enter(v);
const meal = s.zone === "Coastlands" ? "grilled" : "antidote";
give(ward, { [meal]: 1, tideDial: 1 });
use(ward, meal);
use(ward, "tideDial");
let dial = false;
for (let i = 0; i < 43; i++)
  if (a.hazard(grate, 0.1, false, false)?.includes("Pulse in")) dial = true;
assert(dial && ward.hp === 100);
for (const id of [
  "votive",
  "tideDial",
  "emberCore",
  "starOre",
  "mirePearl",
  "brineGlass",
  "sunFlax",
  "blackYew",
]) {
  const mesh = fixtureArt({ kind: "display", store: { [id]: 1 } }, true, 0);
  assert(mesh.attributes.position.array.every(Number.isFinite));
  mesh.dispose();
}
const arch = restore();
give(arch, { bow: 1, shellArrow: 5 });
use(arch, "bow");
use(arch, "shellArrow");
const e = encounters(w, arch, {}, no, no),
  q = roomPoint(v, 0, -11);
e.enter(v);
e.step(q, 0.02, false, false, []);
const unit = e.herd.get("hall:" + v.key);
unit.angry = false;
// A shell cracks against a solid wall near a sentry, off the player's direct line.
const wall = v.walls.find(
  (t) => t.kind === "keep" && Math.hypot(t.x - 2 * v.hand, t.z + 15) < 7,
);
const impact = roomPoint(v, wall.x, wall.z);
e.arrows.push({
  ...impact,
  y: impact.y + 1,
  vx: 0,
  vy: 0,
  vz: 0,
  life: 0.5,
  kind: "arrow",
  returnable: "shellArrow",
});
const stair = roomPoint(v, 0, -4);
e.step(stair, 0.02, false, false, []);
assert(unit.lure);
for (let i = 0; i < 260; i++) e.step(stair, 0.02, false, false, []);
assert(!unit.lure);
console.log(
  "PASS exhausted designs, pins, old inventories, district log, trap timing, preparations, displays and shell lure",
);
