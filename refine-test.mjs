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

import { elements, physical, guardValue, rollCost } from "./outfit.ts";
assert.equal(elements.length, 4);
for (const element of elements) {
  const { e, l, c, step } = duel("wand", -6);
  l.element = element;
  l.hp = 68;
  const mate = { ...c, id: "mate", x: c.x + 3 };
  e.herd.set(mate.id, mate);
  assert.equal(e.strike(p, 0, 0.7), 0);
  step(65);
  assert(c.hp < 300);
  if (element === "nature") assert(l.hp > 68 && c.rooted > 0);
  if (element === "fire") assert(c.burn > 0);
  if (element === "lightning") assert(mate.hp < 300);
  if (element === "frost") assert(c.chill > 0 && c.stagger > 0);
  assert.equal(transfer(l).element, element);
}
{
  const { l, e } = duel();
  give(l, { steelBit: 1, helm: 1, greaves: 1 });
  for (const id of ["steelBit", "helm", "greaves"]) use(l, id);
  assert(
    physical(l, "sword").impact > 1 &&
      rollCost(l) > 16 &&
      guardValue(l, "rush") > 0,
  );
  e.dodge();
  assert.equal(l.energy, 100 - rollCost(l));
  assert.equal(transfer(l).gear.legs, "greaves");
  assert.throws(() => transfer({ ...l, element: "fifth" }));
  console.log(
    "PASS 5.3 equipment, costs, four staff elements and backup validation",
  );
}

import { defences, drill, care } from "./garrison.ts";
import { surface, toggleDoor, obstructs, sheltered } from "./settlement.ts";
{
  const { e, l, c } = duel();
  const [gate, tower, bivvy, pen, wire, bell] = [
    "gate",
    "tower",
    "bivvy",
    "pen",
    "tripwire",
    "bell",
  ].map((kind, i) => ({
    ...p,
    id: i + 1,
    kind,
    mat: "timber",
    dir: 0,
    x: i < 4 ? p.x + i * 5 : i === 5 ? p.x - 3 : p.x,
    z: i === 4 ? -1 : 0,
  }));
  const h = (l.home = {
    serial: 6,
    pieces: [gate, tower, bivvy, pen, wire, bell],
  });
  assert(obstructs(h, gate.x, 1, gate.z, true));
  assert(toggleDoor(h, gate, { x: 0, z: 1 }));
  assert(!obstructs(h, gate.x, 1, gate.z, true));
  assert(surface(h, tower.x, tower.z + 1, 1) > 3);
  assert(sheltered(h, bivvy));
  let rang = 0;
  const patrol = defences(l, () => rang++);
  patrol.tick(0.2, p, e.herd);
  assert(c.stagger >= 1 && rang === 1);
  assert.match(drill(l), /Practice/);
  e.herd.clear();
  const prey = { ...c, ...pen, id: c.id, wolf: false, species: "stag" };
  e.herd.set(c.id, prey);
  give(l, { berry: 2, roll: 1, roast: 1, grilled: 1 });
  l.bedroll = { x: 1, z: 4 };
  assert.match(care(l, pen, e.herd, {}), /Fed/);
  assert(!e.herd.size);
  care(l, pen, e.herd, {}, Date.now() + 130000);
  assert(l.bag.horn);
  for (const id of ["bread", "roast", "grilled"]) {
    l.food = 15;
    assert(use(l, id));
  }
  const saved = transfer(l);
  assert(saved.effects.fresh && saved.effects.savoury && saved.effects.sea);
  assert(saved.home.pieces[3].animal === "hart" && saved.bedroll.z === 4);
  console.log(
    "PASS 5.4 gate, elevation, shelter, early warning, trap, taming, practice, camp return and meals",
  );
}

import { notes, weaponLine } from "./comparison.ts";
import { beasts } from "./bestiary.ts";
{
  const l = restore();
  assert.match(weaponLine(l, "sword"), /33 impact/);
  const store = { log: 1, fiber: 2 };
  const chest = {
    ...p,
    z: 2,
    id: 1,
    kind: "chest",
    mat: "timber",
    dir: 0,
    store,
  };
  l.home = { pieces: [chest], serial: 1 };
  assert.match(fabricate(l, p, 0, true), /Need/);
  assert.equal(store.log, 1);
  give(l, { fiber: 1 });
  assert.match(fabricate(l, p, 0, true), /Made/);
  assert.deepEqual(store, {});
  assert.equal(transfer(l).bag.snare, 1);
  for (const id in beasts) assert(notes(id).includes(beasts[id].weak));
  console.log("PASS 5.5 storage transaction, gear comparison and species tips");
}

{
  const l = restore();
  give(l, { wand: 1 });
  use(l, "wand");
  l.element = "frost";
  const bank = { ...flat, floorAt: (x, z) => (z < -1.1 ? -1.25 : 1) };
  const e = encounters(bank, l, {}, quiet, quiet);
  assert.match(e.fieldMagic(p), /Ice/);
  assert(e.ice.length > 0 && e.ice.length <= 12);
  assert(e.iceFloor(48, -3, -1.25) > 0);
  e.step(p, 16, false, true, []);
  assert.equal(e.iceFloor(48, -3, -1.25), -1.25);
  l.element = "fire";
  assert.match(e.fieldMagic(p), /Fire/);
  assert(l.effects.torchlight);
  const bed = {
    ...p,
    kind: "plot",
    id: 1,
    mat: "timber",
    dir: 0,
    crop: "berry",
    planted: Date.now(),
  };
  l.home = { pieces: [bed], serial: 1 };
  l.element = "nature";
  const stamp = bed.planted;
  const second = encounters(flat, l, {}, quiet, quiet);
  assert.match(second.fieldMagic(p), /Watered/);
  assert(bed.watered && stamp - bed.planted === 30000);
  console.log("PASS 5.3 temporary ice, torchlight and crop watering");
}
{
  const { c, step, e, l } = duel();
  c.exposed = 1;
  c.burn = 1;
  c.pulse = 0.001;
  step(1);
  assert(c.exposed > 0);
  assert.equal(c.hp, 297);
  e.strike(p, 0);
  assert.equal(c.exposed, 0);
  assert.equal(c.hp, 247);
  console.log("PASS periodic damage preserves counter");
}
import { recordKit, dressKit, unavailable } from "./packing.ts";
import { relocate, build, transfer as stash, demolish } from "./settlement.ts";
{
  const l = restore();
  give(l, { bow: 1, arrow: 5, helm: 1, log: 20, fiber: 20 });
  l.element = "frost";
  use(l, "bow");
  use(l, "arrow");
  recordKit(l, 1, "Night hunt");
  const s = transfer(l);
  use(s, "helm");
  use(s, "knife");
  s.element = "fire";
  delete s.ammo;
  assert(dressKit(s, s.outfits[1]));
  assert.equal(s.element, "frost");
  assert(!s.gear.head);
  assert.equal(s.gear.weapon, "bow");
  assert.equal(s.ammo, "arrow");
  delete s.bag.bow;
  use(s, "knife");
  assert(!dressKit(s, s.outfits[1]));
  assert.deepEqual(unavailable(s, s.outfits[1]), ["bow"]);
  assert.equal(s.gear.weapon, "knife");
  const plan = (x, z) => [l, flat, {}, [], p, { x, z }, "chest", "timber", 0];
  const r = build(...plan(50, 0));
  assert.equal(r.reason, "");
  const q = r.piece;
  assert(stash(l, q, "log", 2));
  const before = JSON.stringify(l);
  assert(relocate(q, true, ...plan(118, 0)).reason);
  assert.equal(JSON.stringify(l), before);
  assert.equal(relocate(q, true, ...plan(50, 2)).reason, "");
  assert.equal(q.z, 2);
  assert.equal(q.store.log, 2);
  assert.equal(transfer(l).home.pieces[0].id, q.id);
  assert(demolish(l, q));
  assert.match(fabricate(l, p, 0, false, 3), /Made/);
  assert.equal(l.bag.snare, 3);
  const saved = JSON.stringify(l);
  assert.match(fabricate(l, p, 0, false, 10), /Need/);
  assert.equal(JSON.stringify(l), saved);
  assert.match(fabricate(l, p, 11, false, 1, false), /Made/);
  assert(!l.gear.legs);
  l.food = l.hp = l.energy = 100;
  assert(use(l, "bread"));
  assert(l.effects.fresh);
  l.energy = 43;
  endure(l, 0.5, {
    zone: "Meadows",
    busy: false,
    sprinting: true,
    moving: true,
    rain: 0,
  });
  assert.equal(l.energy, 43);
  console.log(
    "PASS 5.9 kits, missing gear, relocation, batches, meals and sprint recovery",
  );
}
// Same target and armour. Spend up to one dodge less than full stamina.
// Hold it still so range, hit delay and recovery can be compared independently.
{
  const results = [];
  for (const [weapon, ranges] of Object.entries({
    sword: [1.4],
    waraxe: [1.4],
    spear: [1.4],
    longbow: [5, 12, 22],
    recurve: [5, 12, 22],
  })) {
    for (const range of ranges) {
      const { e, l, c, step } = duel(weapon, -range);
      c.rooted = 5;
      c.hp = 88;
      give(l, { bodkin: 8 });
      use(l, "bodkin");
      for (let i = 0; i < 350 && c.hp > 0; i++) {
        if (!e.cooldown && !e.winding && e.target(p, 0, range >= 5))
          e.strike(p, 0);
        step(1);
        if (c.hp <= 0)
          results.push([
            weapon,
            range,
            (i + 1) / 100,
            l.energy - rollCost(l),
            100 - l.hp,
          ]);
      }
      if (weapon === "recurve" && range === 22) assert.equal(c.hp, 88);
      else
        assert(
          c.hp <= 0 && l.energy >= rollCost(l),
          weapon + " " + range + " " + c.hp,
        );
    }
  }
  console.log(
    "Controlled strikes [weapon, metres, seconds, stamina after reserving dodge, health lost]",
    results,
  );
}
{
  const { e, l, c, step } = duel("wand", -5);
  c.wolf = false;
  c.species = "stag";
  c.rooted = 1;
  l.element = "nature";
  l.hp = 50;
  e.strike(p, 0, 0.7);
  step(60);
  assert(c.hp < 300);
  assert.equal(l.hp, 50);
}
