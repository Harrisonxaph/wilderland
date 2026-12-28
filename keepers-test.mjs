import { generate } from "./world.ts";
import { layout } from "./depth.ts";
import {
  roomPoint,
  relative,
  fixtures,
  residents,
  wanderer,
  guardianOf,
} from "./keepers.ts";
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
