import { generate } from "./world.ts";
import { layout } from "./depth.ts";
import { roomPoint, wanderer, guardianOf } from "./keepers.ts";
import { encounters } from "./encounters.ts";
import { restore, use, give, endure } from "./provisions.ts";
import { size } from "./world.ts";
import { deploy } from "./activities.ts";
import assert from "node:assert/strict";
let camps = 0,
  escapes = 0,
  defeats = 0;
const no = () => {};
const w = generate(732),
  slist = w.ruins.nearby(0, 0, 1200);
function duel(id, weapon, range, fire = false, defend = false) {
  const s = slist.find((s) => guardianOf(s) === id),
    plan = s && layout(s);
  let a;
  if (!plan)
    for (let i = -8; i <= 8; i++)
      for (let j = -8; j <= 8; j++) {
        const b = wanderer(w, i, j);
        if (b?.keeper === id) a = b;
      }
  const p = plan
    ? roomPoint(plan, 0, -34 + range)
    : { x: a.x, y: w.floorAt(a.x, a.z + range), z: a.z + range };
  const l = restore();
  give(l, { [weapon]: 1, mail: 1, arrow: 80 });
  use(l, weapon);
  use(l, "mail");
  const nodes = [];
  if (a) {
    for (let i = -2; i <= 2; i++)
      for (let j = -2; j <= 2; j++)
        nodes.push(
          ...w.populate(Math.floor(p.x / size) + i, Math.floor(p.z / size) + j),
        );
    if (p.y <= w.surfaceAt(p.x, p.z) + 0.1) return;
  }
  if (fire) {
    give(l, { fire: 1 });
    if (!deploy(l, "fire", w, p, -Math.PI / 2, nodes)) return;
  }
  const e = encounters(w, l, {}, no, no);
  e.enter(plan);
  e.step(p, 0.02, false, false, nodes);
  const c = [...e.herd.values()].find((c) => c.keeper === id);
  if (!c) return;
  const initial = c.hp;
  let hits = 0,
    attacks = 0,
    prev = 0,
    n = 0,
    loss = 0;
  for (; n < 3000 && l.hp && e.herd.has(c.id); n++) {
    if (c.windup && !prev) attacks++;
    prev = c.windup;
    if (defend && c.windup > 0 && c.windup < 0.18) e.dodge();
    else if (!e.cooldown && !e.dodging && l.energy >= (defend ? 36 : 14)) {
      if (e.strike(p, Math.atan2(p.x - c.x, p.z - c.z)) !== undefined) hits++;
    }
    const hp = l.hp;
    e.step(p, 0.02, false, false, nodes);
    loss += hp - l.hp;
    endure(l, 0.02, {
      zone: w.zone(p.x, p.z),
      night: false,
      rain: 0,
      fire,
      swimming: false,
      sheltered: !!plan,
      busy: !!(e.cooldown || e.dodging || e.hurt),
      moving: false,
    });
  }
  if (fire) {
    assert(c.hp === initial && !attacks && !l.bag.emberCore);
    camps++;
  }
  if (weapon === "sword" && !l.hp) defeats++;
  console.log(
    [
      id,
      weapon,
      range,
      fire ? "fire" : "none",
      defend ? "dodge" : "stand",
      n / 50,
      hits,
      attacks,
      loss,
      Math.round(l.hp),
      l.bag.emberCore || 0,
    ].join(" "),
  );
}
console.log(
  "boss weapon metres fire defence seconds swings tells damage hp cinders",
);

for (const id of ["wing", "reef"]) {
  duel(id, "longbow", 6, true);
  duel(id, "longbow", 6);
}
for (const id of ["hart", "kiln", "veil", "wing", "reef"])
  duel(id, "sword", 1.6);
for (const id of ["hart", "kiln", "veil"]) {
  const v = layout(slist.find((s) => guardianOf(s) === id)),
    p = roomPoint(v, 0, -30),
    l = restore(),
    e = encounters(w, l, {}, no, no);
  e.enter(v);
  e.step(p, 0.02, false, false, []);
  const c = [...e.herd.values()].find((c) => c.keeper === id);
  for (let i = 0; i < 300 && !c.windup; i++) e.step(p, 0.02, false, false, []);
  if (c.pattern === "sweep") continue;
  for (let i = 0; i < 100 && c.windup > 0.15; i++)
    e.step(p, 0.02, false, false, []);
  const q = roomPoint(v, 1.55, -31);
  e.dodge();
  for (let i = 0; i < 9; i++) e.step(q, 0.02, false, false, []);
  assert(!c.stagger && !e.opening);
  escapes++;
  console.log(
    "dodge already outside lane",
    id,
    "stagger remaining",
    c.stagger,
    "counter duration",
    e.opening,
  );
}

assert(camps === 2 && escapes === 2 && defeats >= 3);

// Exercise the individual openings through real strike and simulation ticks.
for (const [id, weapon, held] of [
  ["kiln", "sword", 0.65],
  ["veil", "spear", 0],
  ["veil", null, 0],
  ["hart", null, 0],
]) {
  const v = layout(slist.find((s) => guardianOf(s) === id));
  const l = restore(),
    e = encounters(w, l, {}, no, no);
  const p = roomPoint(
    v,
    id === "hart" ? 1.6 : 0,
    id === "hart" ? -32.25 : -32.4,
  );
  e.enter(v);
  const tick = (q = p) => e.step(q, 0.02, false, false, []);
  tick();
  const c = [...e.herd.values()].find((c) => c.keeper === id);
  for (let i = 0; i < 300 && !c.windup; i++) tick();
  assert(c.windup);
  if (weapon) {
    give(l, { [weapon]: 1 });
    use(l, weapon);
    e.strike(p, Math.atan2(p.x - c.x, p.z - c.z), held);
    for (let i = 0; i < 22; i++) tick();
    assert(!c.windup && c.stagger && c.exposed && !c.pool, id);
  } else {
    const beside = roomPoint(v, -1.6, -32);
    for (let i = 0; i < 65; i++) tick(beside);
    assert.equal(l.hp, 100);
    if (id === "hart") assert(c.stagger && c.exposed);
    else {
      assert(c.pool);
      for (let i = 0; i < 65; i++) tick(p);
      assert(l.hp < 100);
    }
  }
}
console.log(
  "PASS kiln vent, jet interruption, delayed brine and antler collision",
);

// Check sanctuary for every staff element, plus unarmoured close counters.
for (const id of ["wing", "reef"]) {
  let a;
  for (let i = -8; i <= 8; i++)
    for (let j = -8; j <= 8; j++) {
      const b = wanderer(w, i, j);
      if (b?.keeper === id) a = b;
    }
  for (const element of ["fire", "nature", "frost", "lightning", null]) {
    const l = restore(),
      p = { x: a.x, z: a.z + (element ? 6 : 1.6) };
    p.y = w.floorAt(p.x, p.z);
    const e = encounters(w, l, {}, no, no);
    if (element) {
      give(l, { wand: 1, fire: 1 });
      use(l, "wand");
      l.element = element;
      assert(deploy(l, "fire", w, p, -Math.PI / 2, []));
    }
    const step = (q = p) => e.step(q, 0.02, false, false, []);
    step();
    const c = e.herd.get(a.id);
    if (element) {
      const hp = c.hp;
      e.strike(p, 0, 1);
      for (let i = 0; i < 90; i++) step();
      assert(c.hp === hp && !c.burn && !c.chill && !c.rooted);
      continue;
    }
    for (let i = 0; i < 250 && !c.windup; i++) step();
    assert(c.windup);
    const side = c.claw || 1;
    const q = { x: c.x - side * 1.7, y: p.y, z: c.z };
    for (let i = 0; i < 90 && c.windup; i++) step(q);
    assert.equal(l.hp, 100);
    assert(c.exposed);
    if (id === "wing") assert(c.stagger && c.bank);
    else {
      for (let i = 0; i < 650; i++) {
        step();
        if (c.pattern === "sweep" && c.windup) break;
      }
      assert.equal(c.claw, -side);
    }
  }
}
console.log(
  "PASS four-element firelight boundary, grounding and alternate claws",
);
