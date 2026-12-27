import assert from "node:assert/strict";
import { generate, recover } from "./world.ts";
import { layout, threshold, absolute, separate, local } from "./depth.ts";
import {
  keepers,
  guardianOf,
  beat,
  fixtures,
  residents,
  roomPoint,
  relative,
  relics,
  expedition,
  glyphs,
  relicPlans,
  wanderer,
} from "./keepers.ts";
import { obstacles } from "./obstacles.ts";
import { encounters } from "./encounters.ts";
import { give, use, restore } from "./provisions.ts";
import { order } from "./workshop.ts";
import { rollCost, physical } from "./outfit.ts";
import { exportWorld, readWorld } from "./backups.ts";
import { attacks } from "./bestiary.ts";
import { keeperArt } from "./keeperArt.ts";
import { model } from "./fieldArt.ts";
import { Group } from "three";

const noop = () => {},
  w = generate(732),
  sites = w.ruins.nearby(0, 0, 1200);
const copy = (s, life, changes, notes = []) =>
  readWorld(
    exportWorld({
      seed: 732,
      ...absolute(s, 0, threshold + 0.65),
      vault: { id: s.id, u: 0, v: -5 },
      life,
      changes,
      notes: notes.map((id) => ({
        id: "echo-" + id,
        x: s.x,
        z: s.z,
        day: 1,
        region: s.zone,
      })),
      seen: [],
      pins: [],
      hour: 10,
      yaw: 0,
    }),
  );
const zones = new Set(),
  chants = new Set(),
  earned = restore();
let yards = 0;
for (const s of sites) {
  const plan = layout(s),
    l = restore(),
    changes = {},
    seen = new Set();
  const g = obstacles(w, l, changes);
  g.enter(plan);
  // Compare the accelerated collision grid against the original wall list.
  for (const wall of plan.walls)
    for (const x of [
      wall.x,
      wall.x + wall.w / 2 + 0.33,
      wall.x - wall.w / 2 - 0.37,
    ]) {
      const p = roomPoint(plan, x, wall.z),
        q = relative(plan, p);
      assert.equal(
        g.blocked(p.x, p.y, p.z, true),
        !plan.cell(q.x, q.z) || separate(q, plan.walls),
      );
    }
  const run = expedition(l, changes, g.obscured, noop, (x) => seen.add(x));
  run.enter(plan);
  const units = residents(s, plan);
  assert.deepEqual(units, residents(s, layout(s)));
  for (const c of residents(s)) {
    assert(!separate(local(s, c), s.walls));
    yards++;
  }
  for (const f of [...fixtures(plan), ...units]) {
    const q = relative(plan, f);
    assert(plan.cell(q.x, q.z));
    assert(!separate(q, plan.walls), f.id);
    assert(!g.blocked(f.x, f.y, f.z, true), f.id);
    if (f.kind) assert.equal(run.nearest(f)?.kind, f.kind);
  }
  const pick = (kind, code) =>
    run.props.find((q) => q.kind === kind && q.code === code);
  assert(
    g.obscured(
      roomPoint(plan, 15 * plan.hand, -8),
      roomPoint(plan, 15 * plan.hand, -11),
    ),
  );
  const leak = run.seep;
  assert(!g.blocked(leak.x, leak.y, leak.z, true));
  const air = restore(),
    vent = expedition(air, {}, g.obscured, noop, noop);
  vent.enter(plan);
  vent.hazard(roomPoint(plan, 0, -3), 2, false, false);
  assert.match(vent.hazard(leak, 1, false, false), /Move clear/);
  assert.match(vent.hazard(leak, 0.3, false, false), /Losing stamina/);
  assert(air.energy < 100 && air.hp === 100);
  air.gear.head = "mask";
  assert.equal(vent.hazard(leak, 1, false, false), "");
  const trap = pick("grate");
  run.hazard(roomPoint(plan, 0, -3), 2, false, false);
  run.hazard(trap, 1.25, false, true);
  assert.equal(l.hp, 100);
  assert.match(run.hazard(trap, 1, false, false), /Step clear/);
  assert.match(run.hazard(trap, 0.6, false, false), /Hurt by/);
  assert.equal(l.hp, 100 - relics[s.zone].risk);
  assert(run.claim(roomPoint(plan, 1.48, -22)));
  assert.equal(run.hazard(trap, 15, false, false), "");
  for (const kind of ["offering", "coffer", "cache", "tablet"]) {
    const q = pick(kind);
    assert(run.claim(q));
    assert(!run.claim(q));
  }
  const mat = relics[s.zone].mat;
  zones.add(mat);
  assert.equal(l.bag[mat], 6);
  give(earned, { [mat]: 1 });
  const hint = run.claim(pick("seal")),
    clue = hint.split(" · ")[1];
  chants.add(clue);
  const steps = clue
    .split(" → ")
    .map((note) => pick("dial", glyphs.indexOf(note)));
  if (hint.startsWith("Read backwards")) steps.reverse();
  assert.match(run.claim(steps[2]), /Silent/);
  assert.match(run.claim(steps[0]), /1\/3/);
  const saved = copy(s, l, changes, [...seen]);
  const next = expedition(saved.life, saved.changes, g.obscured, noop, noop);
  next.enter(plan);
  assert(!next.claim(pick("coffer")));
  assert(!next.claim(trap));
  assert.match(next.claim(steps[1]), /2\/3/);
  assert(next.claim(steps[2]));
  assert.equal(saved.life.bag.tideDial, 1);
  recover(saved.changes, Date.now() + 1e9);
  for (const q of next.props) if (q.kind !== "seal") assert(next.known(q));
  assert(!Object.keys(saved.changes).some((k) => /^(chord|note):/.test(k)));
}
assert.equal(chants.size, 6);
assert.equal(zones.size, 5);
console.log(
  "PASS layouts, collision, guard homes, traps, puzzle, persistence and 6 local materials per floor",
  { sites: sites.length, yards, chants: chants.size, materials: zones.size },
);

const worldBosses = new Map();
let count = 0;
for (let i = -8; i <= 8; i++)
  for (let j = -8; j <= 8; j++) {
    const c = wanderer(w, i, j);
    if (!c) continue;
    assert.deepEqual(c, wanderer(w, i, j));
    assert(Math.hypot(c.x, c.z) > 155);
    assert(c.y > w.surfaceAt(c.x, c.z));
    assert.equal(
      c.keeper,
      ["Marshlands", "Coastlands"].includes(w.zone(c.x, c.z, c.y))
        ? "reef"
        : "wing",
    );
    count++;
    worldBosses.set(c.keeper, c);
  }
assert.equal(worldBosses.size, 2);
console.log(
  "PASS roaming candidates on dry ground",
  count,
  "of 289 wilderness regions",
);
const art = new Group(),
  draw = keeperArt(art, model);
for (const [id, k] of Object.entries(keepers)) {
  const l = restore(),
    changes = {},
    records = new Set();
  const s = sites.find((t) => guardianOf(t) === id),
    plan = s && layout(s);
  const a = worldBosses.get(id);
  const p = plan
    ? roomPoint(plan, 0, -32.65)
    : { x: a.x, y: a.y, z: a.z + 1.35 };
  const e = encounters(w, l, changes, noop, noop, noop, (x) => records.add(x));
  const frame = (n = 1, q = p) => {
    for (let j = 0; j < n; j++) e.step(q, 0.02, false, false, []);
  };
  e.enter(plan);
  if (plan) {
    frame(250, roomPoint(plan, 0, -4));
    assert.equal(l.hp, 100);
    assert(![...e.herd.values()].some((c) => c.angry));
    e.enter();
    e.enter(plan);
  }
  frame();
  const c = [...e.herd.values()].find((x) => x.keeper === id);
  assert(c, id);
  assert(records.has(id));
  assert.equal(c.hp, k.hp);
  draw(e, p, 0);
  const n = art.children.length;
  draw(e, p, 1);
  assert.equal(art.children.length, n);
  let calls = 0,
    triangles = 0;
  art.traverseVisible((mesh) => {
    if (mesh.geometry) {
      calls++;
      const g = mesh.geometry;
      triangles += (g.index ?? g.attributes.position).count / 3;
      assert(g.attributes.position.array.every(Number.isFinite));
    }
  });
  assert(calls <= 17 && triangles < 7000);
  frame(110);
  assert(!c.windup);
  assert.equal(l.hp, 100);
  function tell(pattern) {
    for (let j = 0; j < 220 && !c.windup; j++) frame();
    assert.equal(c.pattern, pattern, id);
    assert.equal(c.windup, attacks[pattern].tell, id);
  }
  tell(k.first[0]);
  assert.equal(l.hp, 100);
  frame(Math.floor(c.windup / 0.02) - 2);
  assert.equal(l.hp, 100);
  assert(e.dodge());
  frame(4);
  assert.equal(l.hp, 100);
  assert(c.stagger > 0);
  c.hp = k.hp / 2;
  frame();
  assert(c.awakened);
  assert(!c.windup);
  assert.equal(beat(c), k.late[0]);
  tell(k.late[0]);
  frame(Math.ceil(c.windup / 0.02) + 1);
  assert.equal(l.hp, 100 - attacks[k.late[0]].hit - 5, id);
  // Finish through the actual weapon release, then reload before and after expiry.
  give(l, { sword: 1 });
  use(l, "sword");
  frame(18);
  c.hp = 1;
  assert.notEqual(e.strike(p, Math.atan2(p.x - c.x, p.z - c.z)), undefined);
  frame(14);
  assert(!e.herd.has(c.id));
  assert(changes[c.id] > Date.now() + 2600000);
  assert.equal(l.bag.emberCore, 2);
  assert(records.has("cinder"));
  const again = copy(s ?? sites[0], l, changes, [...records]);
  assert.equal(again.life.bag.emberCore, 2);
  const restored = encounters(w, again.life, again.changes, noop, noop);
  restored.enter(plan);
  restored.step(p, 0.04, false, false, []);
  assert(!restored.herd.has(c.id));
  recover(again.changes, Date.now() + 2800000);
  restored.step(p, 2, false, false, []);
  assert(!restored.herd.has(c.id));
  if (plan) {
    restored.enter();
    restored.enter(plan);
  } else restored.step({ x: p.x + 30, y: p.y, z: p.z }, 2, false, false, []);
  restored.step(p, 2, false, false, []);
  assert(restored.herd.has(c.id));
  console.log(
    "PASS",
    id,
    "warning, dodge, stage change, damage, loot and safe return. Visible encounter meshes / triangles",
    calls,
    Math.round(triangles),
  );
}
const p = { x: 0, y: 1, z: 0 };
give(earned, {
  votive: 1,
  emberCore: 2,
  ingot: 2,
  berry: 2,
  cap: 1,
  fiber: 2,
  leaf: 4,
  cord: 1,
});
for (const r of relicPlans) {
  earned.stations[r.at] = p;
  const opt = { quantity: 1, equip: true, chests: false, components: false };
  assert.equal(order(earned, p, true, r, opt, true), "", r.out);
  assert.equal(earned.bag[r.out], r.amount);
}
assert.equal(physical(earned, "bow").energy, -3);
assert.equal(physical(earned, "sword").delay, 1.12);
use(earned, "quarrySeal");
assert.equal(rollCost(earned), 19);
const saved = copy(sites[0], earned, {});
assert.deepEqual(saved.life.gear, earned.gear);
assert.equal(saved.life.bag.dawnDraught, 2);
console.log(
  "PASS eight recovered designs, equipment choices and export/import",
);

// Unmodified HP, wear and stamina. One stationary fighter engaging at close range
// with one appropriate crafted weapon and no external supply of healing.
import { endure } from "./provisions.ts";
for (const [id, k] of Object.entries(keepers)) {
  const s = sites.find((t) => guardianOf(t) === id),
    plan = s && layout(s),
    a = worldBosses.get(id);
  const p = plan ? roomPoint(plan, 0, -32.4) : { x: a.x, y: a.y, z: a.z + 1.6 };
  const l = restore(),
    changes = {},
    weapon = {
      axe: "waraxe",
      spear: "spear",
      magic: "wand",
      arrow: "longbow",
      blade: "sword",
    }[k.weak];
  give(l, { [weapon]: 1, arrow: 25, mail: 1 });
  use(l, weapon);
  use(l, "mail");
  const e = encounters(w, l, changes, noop, noop);
  e.enter(plan);
  e.step(p, 0.02, false, false, []);
  const c = [...e.herd.values()].find((c) => c.keeper === id);
  let ticks = 0,
    swings = 0,
    telegraphs = 0,
    last = 0;
  for (; ticks < 2500 && l.hp && e.herd.has(c.id); ticks++) {
    if (c.windup && !last) telegraphs++;
    last = c.windup;
    if (c.windup && c.windup < 0.18) e.dodge();
    else if (l.energy >= 36 && !e.cooldown && !e.dodging) {
      if (e.strike(p, Math.atan2(p.x - c.x, p.z - c.z)) !== undefined) swings++;
    }
    e.step(p, 0.02, false, false, []);
    endure(l, 0.02, {
      zone: w.zone(p.x, p.z),
      night: false,
      rain: 0,
      fire: false,
      swimming: false,
      sheltered: !!plan,
      busy: !!(e.cooldown || e.dodging || e.hurt),
      moving: false,
    });
  }
  console.log(
    "Duel",
    id,
    weapon,
    ticks / 50,
    "seconds",
    swings,
    "attacks",
    telegraphs,
    "warnings",
    Math.round(l.hp),
    "health remaining",
    c.hp,
    "boss HP",
  );
  assert(
    telegraphs >= 2,
    "prepared player should have to answer more than one tell",
  );
  assert(l.hp > 0 && l.bag.emberCore === 2 && c.awakened);
}
import { begin } from "./activities.ts";
for (const [tag, label, gear, item] of [
  ["wood", "Fir", "quarrySeal", "log"],
  ["ore", "Quartz", "quarrySeal", "stone"],
  ["herb", "Wild herbs", "threadCharm", "root"],
  ["fungus", "Copper cap", "threadCharm", "cap"],
  ["water", "Fishing spot", "shoreHook", "fish"],
]) {
  const t = { ...p, id: "sample", region: "Meadows", tag, label };
  const ordinary = restore(),
    improved = restore();
  give(improved, { [gear]: 1 });
  use(improved, gear);
  const a = begin(t, ordinary, p, 0.5),
    b = begin(t, improved, p, 0.5);
  assert.equal(b.loot[item], a.loot[item] + 1, tag);
  if (tag === "water") assert(b.window < a.window);
}
console.log("PASS resource bonuses and hook timing tradeoff");

// A nave guard killed with ordinary sword strikes stays dead for the current
// visit even if the player spends the entire recovery interval below ground.
{
  const s = sites[0],
    v = layout(s),
    l = restore(),
    changes = {};
  give(l, { sword: 1 });
  use(l, "sword");
  const e = encounters(w, l, changes, noop, noop);
  const yard = roomPoint(v, 0, 10);
  e.step(yard, 0.02, false, false, []);
  assert([...e.herd.values()].some((c) => c.id.startsWith("yard:")));
  e.enter(v);
  assert.equal(e.herd.size, 0);
  const p = roomPoint(v, 2 * v.hand, -13.5);
  e.step(p, 0.02, false, false, []);
  assert(
    [...e.herd.values()].every((c) => c.siteUnit && !c.id.startsWith("yard:")),
  );
  const id = "hall:" + s.id;
  for (let i = 0; i < 200 && e.herd.has(id); i++) {
    const guard = e.herd.get(id);
    if (!e.cooldown) e.strike(p, Math.atan2(p.x - guard.x, p.z - guard.z));
    e.step(p, 0.02, false, false, []);
  }
  assert(changes[id] > Date.now() + 470000);
  recover(changes, Date.now() + 490000);
  e.step(p, 2, false, false, []);
  assert(!e.herd.has(id));
  e.enter();
  e.enter(v);
  e.step(p, 0.02, false, false, []);
  assert(e.herd.has(id));
  const q = e.depths.props.find((f) => f.kind === "grate");
  give(l, { tideDial: 1 });
  use(l, "tideDial");
  e.depths.hazard(p, 3, false, false);
  const hp = l.hp;
  assert.match(e.depths.hazard(q, 2, false, false), /Step clear/);
  assert.equal(l.hp, hp);
  assert.match(e.depths.hazard(q, 0.6, false, false), /Hurt/);
  console.log(
    "PASS scene isolation, guard expiry, occupancy protection and dial warning",
  );
}
