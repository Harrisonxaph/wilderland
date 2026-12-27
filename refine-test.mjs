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
  give(l, { [weapon]: 1, buckler: 1, arrow: 5 });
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
