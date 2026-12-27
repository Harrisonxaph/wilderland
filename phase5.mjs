import assert from "node:assert/strict";
import { generate } from "./world.ts";
import { give, restore, use } from "./provisions.ts";
import { creature, encounters, fullHealth } from "./encounters.ts";
import { arms, attacks, beasts, ranges, damageFor } from "./bestiary.ts";
import { hazards, hazardAt, perimeter, risks } from "./danger.ts";
import { wildForm, terrainRisk } from "./wildForms.ts";
import { model, implement, animal } from "./fieldArt.ts";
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
const sample = creature(w, 1, -1);
const quiet = () => {};
function make(id = "wolf", range = 1.25, elite = false) {
  const home = { ...p, z: -range };
  return {
    ...sample,
    ...home,
    home,
    id: "game:2,-1",
    species: id,
    elite,
    hp: fullHealth(id, elite),
    wolf: beasts[id].temper !== "shy",
  };
}
function setup(id = "wolf", range = 1.25, elite = false) {
  const l = restore(),
    changes = {},
    sounds = [],
    events = [];
  const e = encounters(
    flat,
    l,
    changes,
    (v) => events.push(v),
    quiet,
    (k) => sounds.push(k),
  );
  e.step(p, 0, false, false, []);
  e.herd.clear();
  const c = make(id, range, elite);
  e.herd.set(c.id, c);
  function step(seconds, pos = p, night = false, safe = false, nodes = []) {
    for (let n = 0; n < Math.round(seconds * 100); n++)
      e.step(pos, 0.01, night, safe, nodes);
  }
  function equip(id) {
    give(l, { [id]: 1 });
    assert(use(l, id));
  }
  return { l, c, e, changes, step, equip, sounds, events };
}
const save = (life, changes = {}) =>
  readWorld(
    exportWorld({
      seed: 732,
      x: 48,
      z: 0,
      yaw: 0,
      hour: 13,
      seen: [],
      pins: [],
      changes,
      life,
    }),
  );
for (const [id, spec] of Object.entries(arms)) {
  const { l, e, c, step, equip } = setup("wolf", spec.range - 0.4);
  if (id !== "knife") equip(id);
  assert.equal(e.strike(p, 0), 0);
  assert.equal(l.energy, 100 - spec.energy);
  assert.equal(e.cooldown, spec.delay);
  assert.equal(e.strike(p, 0), undefined);
  if (spec.draw) assert.equal(c.hp, 52);
  if (id === "wand") {
    step(0.26);
    assert.equal(e.arrows.length, 1);
    assert.equal(e.arrows[0].kind, "magic");
    step(0.65);
  } else if (spec.draw) step(spec.draw + 0.03);
  assert.equal(
    c.hp,
    52 - damageFor(spec.damage, spec.kind, "spear", false),
    id,
  );
  if (id === "waraxe") assert(c.stagger > 0 && !c.windup);
  const other = setup("wolf", spec.range + 0.3);
  if (id !== "knife") other.equip(id);
  assert.equal(other.e.target(p, 0, id === "wand"), undefined);
  other.l.energy = 1;
  assert.equal(other.e.strike(p, 0), undefined);
  assert.deepEqual(save(l).life, l);
}
{
  const { e, equip, step, l } = setup("wolf", 8);
  equip("wand");
  step(0.01, p, false, false, [
    { id: "t", x: p.x, z: -3, y: 1, tree: true, s: 2 },
  ]);
  assert.equal(e.strike(p, 0), undefined);
  assert.equal(l.energy, 100);
}
for (const [id, range] of [
  ["wolf", 1.2],
  ["briar", 3.2],
  ["ember", 2.5],
  ["oak", 2.3],
  ["fen", 6],
]) {
  const move = attacks[beasts[id].pattern];
  const run = setup(id, range);
  run.step(move.tell - 0.06);
  assert(
    run.c.windup > 0 && run.l.hp === 100 && run.sounds.includes(move.cue),
    id,
  );
  run.step(0.1);
  assert.equal(run.l.hp, 100 - move.hit, id);
  const sidestep = setup(id, range);
  sidestep.step(0.2);
  sidestep.step(move.tell, { ...p, x: p.x + 4 });
  assert.equal(sidestep.l.hp, 100);
}
for (const [shield, expected] of [
  [true, 0],
  [false, 5],
]) {
  const { e, l, equip, step } = setup();
  if (shield) equip("buckler");
  e.guard(true, 0);
  step(0.64);
  assert.equal(l.hp, 100 - expected);
  assert.equal(l.energy, shield ? 93 : 87);
}
{
  const { e, l, equip, step } = setup();
  equip("buckler");
  e.guard(true, Math.PI);
  step(0.7);
  assert.equal(l.hp, 86);
}
for (const roll of [true, false]) {
  const { e, l, c, step, equip } = setup();
  equip("buckler");
  step(0.39);
  if (roll) {
    assert(e.dodge());
    assert(!e.dodge());
  } else e.guard(true);
  step(0.36);
  assert.equal(l.hp, 100);
  assert(c.stagger > 0 && c.exposed > 0 && e.opening > 0);
  e.strike(p, 0);
  assert.equal(c.hp, 31);
  step(0.4);
  e.strike(p, 0);
  assert.equal(c.hp, 17);
}
console.log(
  "Attack windows, impact geometry, energy, damage, deflection, parry, step and single counters passed",
);
{
  const { e, l, c, equip, changes, step } = setup("wolf", 1, true);
  equip("sword");
  equip("buckler");
  for (let i = 0; i < 3; i++) {
    e.strike(p, 0);
    step(0.61);
  }
  assert(!e.herd.has(c.id) && changes[c.id] > Date.now() + 500000);
  assert.equal(l.bag.iron, 3);
  assert(l.bag.crystal === 1 && l.bag.hide === 1 && l.bag.meat === 1);
  const restored = save(l, changes);
  assert.deepEqual(restored.life, l);
  assert.deepEqual(restored.changes, changes);
  const after = encounters(flat, restored.life, restored.changes, quiet, quiet);
  after.step(p, 0.02, true, false, []);
  assert(!after.herd.has(c.id));
}
{
  const shy = setup("clover", 2);
  shy.step(0.5);
  assert(!shy.c.angry && shy.c.z < -2);
  const sentry = setup("briar", 5);
  sentry.step(0.1);
  assert(!sentry.c.angry);
  sentry.step(0.1, { ...p, z: -2 });
  assert(sentry.c.angry);
  const day = setup("ember", 11);
  day.step(0.1);
  assert(!day.c.angry);
  const night = setup("ember", 11);
  night.step(0.1, p, true);
  assert(night.c.angry);
  const hurt = setup();
  hurt.c.hp = 10;
  hurt.step(0.95);
  assert(hurt.c.retreat > 0 && hurt.c.z < -1.25);
  const group = setup("wolf", 4);
  const mate = make("ember", 11);
  mate.id = "ally";
  group.e.herd.set(mate.id, mate);
  group.step(0.14);
  assert(mate.alarm > 0 && mate.angry && mate.x !== 48);
  for (let i = 0; i < 4; i++) group.e.herd.set("near" + i, make("wolf", 1.2));
  group.step(0.13);
  const units = [...group.e.herd.values()];
  assert(
    units.filter((q) => q.angry).length <= 2 &&
      units.filter((q) => q.windup).length <= 1,
  );
}
{
  const l = restore(),
    patrol = perimeter(l);
  const home = { ...p, id: 1, kind: "bed", mat: "timber", dir: 0 };
  l.home = { pieces: [home], serial: 1 };
  const enemy = make("wolf", 18);
  const herd = new Map([[enemy.id, enemy]]);
  patrol.step(p, 30, false, false, herd);
  assert(!patrol.scout);
  patrol.step(p, 24, true, false, herd);
  assert.equal(patrol.warning, 12);
  assert.equal(patrol.scout, enemy.id);
  assert(l.patrolRest === 480);
  assert.equal(save(l).life.patrolRest, 480);
  assert.throws(() => save({ ...l, patrolRest: -2 }));
  patrol.step(p, 12, true, false, herd);
  assert(!patrol.warning && patrol.scout);
  patrol.step(p, 24, true, false, herd);
  assert(patrol.leaving);
  patrol.step(p, 7, true, false, herd);
  assert(!patrol.scout);
  patrol.step(p, 60, true, false, herd);
  assert(!patrol.scout);
  const shelter = setup();
  shelter.step(0.25);
  shelter.step(0.6, p, true, true);
  assert(!shelter.c.angry && shelter.l.hp === 100);
  shelter.e.revive();
  assert.equal(save(shelter.l).life.effects.respite, 10);
  shelter.step(2);
  assert.equal(shelter.l.hp, 100);
}
console.log(
  "Temperaments, pursuit, pack limits, retreat, patrol warning, recovery, saved cooldown and elite loot passed",
);
{
  const watch = setup("fen", 6);
  watch.l.stations.fire = { ...p, x: p.x - 2 };
  watch.step(1.5);
  assert.equal(watch.l.hp, 100);
  const rush = setup("briar", 2);
  rush.step(1.15);
  assert(rush.e.recoil > 0);
  assert.equal(rush.e.strike(p, 0), undefined);
  assert(rush.e.dodge(), "recoil must not lock out an escape");
  const fresh = setup();
  fresh.e.revive();
  const l = save(fresh.l).life;
  const respawn = encounters(flat, l, {}, quiet, quiet);
  respawn.step(p, 0, false, false, []);
  respawn.herd.clear();
  const c = make();
  respawn.herd.set(c.id, c);
  for (let i = 0; i < 40; i++) respawn.step(p, 0.03, true, false, []);
  assert(l.hp === 100 && !c.angry);
  respawn.strike(p, 0);
  assert(!l.effects?.respite);
}
const wildlife = new Set(),
  patches = new Map();
let hostiles = 0,
  elite = 0;
for (let i = -27; i <= 27; i++)
  for (let j = -27; j <= 27; j++) {
    const c = creature(w, i, j);
    if (c) {
      assert.deepEqual(c, creature(w, i, j));
      if (c.wolf) {
        hostiles++;
        if (c.elite) elite++;
        assert(Math.hypot(c.x, c.z) >= 32);
      } else assert(!c.elite);
      const region = w.zone(c.x, c.z, c.y);
      assert(["stag", "wolf", ...ranges[region]].includes(c.species));
      wildlife.add(c.species);
    }
    const q = hazardAt(w, i, j);
    if (q && !patches.has(q.zone)) patches.set(q.zone, q);
  }
assert.deepEqual(wildlife, new Set(Object.keys(beasts)));
assert(elite > 0 && elite / hostiles < 0.11);
assert.equal(patches.size, 5);
for (const [zone, q] of patches) {
  const l = restore(),
    h = hazards(w, l);
  for (let n = 0; n < 14; n++) h.step(q, 0.1, false, false, () => false);
  assert.equal(l.hp, 100);
  h.step(q, 0.2, false, false, () => false);
  assert.equal(l.hp, 94);
  assert.equal(l.energy, 88);
  h.step(q, 0.2, false, false, () => false);
  assert.equal(l.hp, 94);
  const guarded = restore();
  guarded.effects = { incense: 120 };
  const shield = hazards(w, guarded);
  for (let n = 0; n < 30; n++) shield.step(q, 0.1, false, false, () => false);
  assert.equal(guarded.hp, 100);
}
for (const geo of [
  ...Object.keys(beasts).map((id) =>
    ["wolf", "stag"].includes(id)
      ? animal(id === "wolf")
      : wildForm(model(), id),
  ),
  ...Object.keys(risks).map((zone) => terrainRisk(model(), zone)),
  ...["waraxe", "wand", "buckler", "spear"].map(implement),
]) {
  for (const a of Object.values(geo.attributes))
    assert(a.array.every(Number.isFinite));
  assert(
    geo.attributes.position.count > 0 && geo.attributes.position.count < 10000,
  );
  geo.dispose();
}
const life = restore(),
  game = encounters(w, life, {}, quiet, quiet);
let max = 0;
for (let i = -40; i < 40; i++) {
  const x = i * 12,
    z = 12 * Math.sin(i);
  const pos = { x, z, y: w.floorAt(x, z) };
  for (let tick = 0; tick < 30; tick++) {
    game.step(pos, 0.06, true, false, []);
    max = Math.max(max, game.herd.size);
    assert(
      game.herd.size <= 9 &&
        [...game.herd.values()].filter((c) => c.windup > 0).length <= 1,
    );
  }
}
console.log("Seeded biome survey and streaming limits passed", {
  hostiles,
  elite,
  species: wildlife.size,
  regions: patches.size,
  max,
});
{
  const { l, c, e, step, changes } = setup("wolf", 6, true);
  c.home = { ...p };
  c.angle = Math.PI;
  c.rooted = 0.5;
  e.watch.register(c);
  e.controls.stance = 2;
  step(0.25);
  assert(!c.angry && c.suspicion === 0);
  assert.match(e.watch.claim(p, e.herd), /Searching/);
  assert.match(e.watch.claim(p, e.herd, 0.76), /Unseen/);
  assert.equal(l.bag.bandage, 2);
  assert.equal(l.bag.arrow, 6);
  assert(c.hp === fullHealth("wolf", true));
  e.watch.register(c);
  assert(!e.watch.closest(p));
  const data = readWorld(
    exportWorld({
      life: l,
      seed: 732,
      ...p,
      yaw: 0,
      hour: 6,
      pins: [],
      seen: [],
      changes,
    }),
  );
  assert(data.changes["pack:" + c.id] > Date.now());
  const front = setup("wolf", 5, true);
  front.c.rooted = 1.5;
  front.e.watch.register(front.c);
  front.step(0.23);
  assert(!front.c.angry && front.c.suspicion > 0);
  front.step(0.8);
  assert(front.c.angry);
  assert.equal(front.e.watch.claim(p, front.e.herd), "");
  const trap = setup();
  give(trap.l, { snare: 1 });
  trap.e.trail.action(p, "snare");
  const loaded = restore(trap.l);
  const e2 = encounters(flat, loaded, {}, quiet, quiet);
  e2.trail.cycle(new Map(), { ...p, x: 350 }, 0, 1, false, 0, false, 0);
  assert.match(e2.trail.action(p, "read"), /snare/i);
  assert(!loaded.snares && loaded.bag.snare === 1);
  console.log(
    "PASS 5.7 elite sight, stealth loot, cooldown, distance, snare streaming and restore",
  );
}
// Follow a continuous walking route at the live sneak speed. No guard
// status effects, teleporting to the cache, invisibility or combat.
{
  const { l, c, e } = setup("wolf", 0, true);
  e.controls.stance = 2;
  c.angle = -Math.PI / 2;
  e.watch.register(c);
  assert.match(e.watch.claim(p, e.herd), /Guard too close/);
  const actor = { ...p, x: p.x + 14 };
  give(l, { bait: 1 });
  assert.match(e.trail.action(actor, "bait"), /active/);
  let time = 0,
    feeding = false;
  const dt = 1 / 30;
  for (const [x, z] of [
    [14, 10],
    [0, 10],
    [0, 1.8],
  ]) {
    const dx = p.x + x - actor.x,
      dz = p.z + z - actor.z;
    const count = Math.ceil(Math.hypot(dx, dz) / (2.25 * dt));
    for (let i = 0; i < count; i++) {
      actor.x += dx / count;
      actor.z += dz / count;
      time += dt;
      e.step(actor, dt, false, false, [], 6, false, time);
      feeding ||= c.idle === "feeding";
      assert(!c.angry && l.hp === 100);
    }
  }
  assert(feeding && e.herd.get(c.id) === c);
  assert.match(e.watch.claim(actor, e.herd), /Searching/);
  let outcome = "";
  for (let i = 0; i < 24 && !outcome; i++) {
    time += dt;
    e.step(actor, dt, false, false, [], 0, false, time);
    outcome = e.watch.claim(actor, e.herd, dt);
  }
  assert.match(outcome, /Unseen/);
  assert.equal(l.bag.arrow, 6);
  assert(!l.bag.bait);
  console.log(
    "PASS bait, sneak around moving guard, open pack with no damage",
    time.toFixed(1),
    "s",
  );
}
{
  const { l, c, e, changes } = setup("wolf", 3, true);
  c.home = { ...p };
  e.watch.register(c);
  c.angry = true;
  c.suspicion = 1;
  assert.match(e.watch.claim(p, e.herd), /Spotted/);
  c.angry = false;
  c.suspicion = 0;
  assert.match(e.watch.claim(p, e.herd), /Searching/);
  assert.equal(e.watch.claim(p, e.herd, 0.3), "");
  c.angry = true;
  assert.match(e.watch.claim(p, e.herd, 0.6), /Spotted/);
  assert(!l.bag.arrow);
  c.stagger = 1;
  assert.match(e.watch.claim(p, e.herd), /bandages/);
  assert.equal(l.bag.arrow, 6);
  assert.equal(e.watch.claim(p, e.herd), "");
  assert(changes["pack:" + c.id]);
  const dead = setup("wolf", 0, true);
  dead.e.watch.register(dead.c);
  dead.e.herd.clear();
  assert(!dead.l.bag.arrow);
  dead.changes[dead.c.id] = Date.now() + 90000;
  assert.match(dead.e.watch.claim(p, dead.e.herd), /arrows/);
  console.log(
    "PASS 5.12 alert blocks loot, search interrupted, stagger and defeated routes",
  );
}
