import assert from "node:assert/strict";
import { generate } from "./world.ts";
import { restore, give, use, endure, craft, recipes } from "./provisions.ts";
import { encounters, creature } from "./encounters.ts";
import { exportWorld, readWorld } from "./backups.ts";
const w = generate(732);
const flat = {
  ...w,
  floorAt: () => 1,
  surfaceAt: () => 0,
  land: { clear: () => false },
  history: { clear: () => false, avoid() {} },
  formations: { clear: () => false, opening: () => false },
};
const p = { x: 48, y: 1, z: 0 };
const transfer = (life) =>
  readWorld(
    exportWorld({
      seed: 732,
      ...p,
      yaw: 0,
      hour: 12,
      seen: [],
      pins: [],
      changes: {},
      life,
    }),
  ).life;
const quiet = () => {};
function duel(weapon = "sword", z = -1.4) {
  const l = restore();
  give(l, { [weapon]: weapon === "knife" ? 0 : 1, buckler: 1, arrow: 5 });
  use(l, weapon);
  use(l, "buckler");
  const e = encounters(flat, l, {}, quiet, quiet);
  e.step(p, 0, false, false, []);
  e.herd.clear();
  const c = {
    ...creature(w, 1, -1),
    ...p,
    z,
    home: { ...p, z },
    species: "wolf",
    hp: 300,
    elite: false,
    wolf: true,
  };
  e.herd.set(c.id, c);
  const step = (n) => {
    for (let i = 0; i < n; i++) e.step(p, 0.01, false, false, []);
  };
  return { e, l, c, step };
}
{
  const { e, l, c, step } = duel();
  for (let i = 0; i < 3; i++) {
    e.strike(p, 0);
    step(61);
  }
  assert.equal(e.combo, 3);
  assert(c.hp < 201);
  assert.equal(l.energy, 58);
  const bash = duel();
  bash.e.guard(true);
  bash.e.strike(p, 0);
  assert(bash.c.stagger > 0 && bash.c.z < -1.4);
  const spear = duel("spear", -8);
  spear.e.strike(p, 0, 0.7);
  spear.step(52);
  assert(spear.c.hp < 260);
  assert.equal(spear.l.energy, 82);
  const heavy = duel("waraxe");
  heavy.e.strike(p, 0, 0.7);
  heavy.step(35);
  assert(heavy.c.hp <= 237);
  const bow = duel("bow", -7);
  bow.e.toggleLock();
  bow.step(5);
  assert.equal(bow.e.focus, bow.c);
  bow.e.strike(p, 0, 0.8);
  bow.step(40);
  assert(bow.c.hp < 260);
  console.log("PASS 5.1 combos, bash, throw, focus and charged hits");
}

import { designs, fabricate } from "./craftwork.ts";
{
  const { l, e, c } = duel("knife");
  let hunt = e.trail;
  give(l, { log: 1, fiber: 3 });
  assert.match(fabricate(l, p, 0), /Made/);
  assert.match(hunt.action(c, "snare"), /active/);
  hunt.cycle(e.herd, p, 1, 0.6, false, 6, true, 2);
  assert(c.stagger > 2 && hunt.state.noise < 3);
  hunt.remains(c);
  assert.match(hunt.action(c, "read"), /Tooth/i);
  assert(l.bag.tooth === 1 && l.bag.bone === 1);
  assert.equal(transfer(l).bag.tooth, 1);
  const prey = { ...c, id: "other", species: "stag", wolf: false, x: c.x + 4 };
  e.herd.set(prey.id, prey);
  c.angry = false;
  c.flee = 0;
  hunt.cycle(e.herd, p, 1, 1, false, 0, false, 0);
  assert.equal(prey.idle, "flee");
  assert.equal(c.idle, "stalk");
  console.log("PASS 5.2 stalking, flight, tracks, snare and skinning");
}
for (const [i, d] of designs.entries()) {
  const l = restore();
  give(l, d.cost);
  if (d.at) l.stations[d.at] = p;
  assert.match(fabricate(l, p, i), /Made/, d.out);
  assert(transfer(l).bag[d.out]);
}
