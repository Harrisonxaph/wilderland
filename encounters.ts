import {
  encounter,
  expedition,
  keepers,
  beat,
  residents,
  wanderer,
  relative,
  type Keeper,
  type Find,
} from "./keepers.ts";
import type { Layout } from "./depth.ts";
import { guardians } from "./guardians.ts";
import {
  ranges,
  beasts,
  attacks,
  population,
  arm,
  elemental,
  damageFor,
  oneHand,
  type Weakness,
  type Species,
} from "./bestiary.ts";
import { defences } from "./garrison.ts";
import { physical, guardValue, rollCost, type Element } from "./outfit.ts";
import { grant } from "./equipment.ts";
import { hunt } from "./hunt.ts";
import { hazards, perimeter } from "./danger.ts";
import { bowStats, quiver, wear } from "./equipment.ts";
import { local as settlementPieces } from "./settlement.ts";
import { obstacles } from "./obstacles.ts";
import type { Cue } from "./ambience.ts";
import {
  capacity,
  distance,
  near,
  items,
  give,
  type Position,
  type Survival,
  type Item,
} from "./provisions.ts";
import type { World, Changes, NodeData } from "./world.ts";
const bearings = [
  0,
  0.58,
  1.08,
  1.56,
  1.97,
  -0.58,
  -1.08,
  -1.56,
  -1.97,
  Math.PI,
];
export type Beast = Position & {
  id: string;
  siteUnit?: boolean;
  keeper?: Keeper;
  roaming?: boolean;
  pattern?: import("./bestiary.ts").Pattern;
  sequence?: number;
  claw?: number;
  pool?: Position & { left: number };
  bank?: number;
  lure?: Position & { left: number };
  awakened?: boolean;
  spotted?: boolean;
  grace?: number;
  wolf: boolean;
  species: Species;
  moon?: boolean;
  elite: boolean;
  suspicion?: number;
  cue?: string;
  lastSeen?: Position;
  searchTime?: number;
  stagger: number;
  exposed: number;
  poise: number;
  provoked: number;
  retreat: number;
  alarm: number;
  locked: number;
  home: Position;
  angle: number;
  stride: number;
  hp: number;
  flash: number;
  flee: number;
  bite: number;
  windup: number;
  moving: boolean;
  angry: boolean;
  sidestep: number;
  drift: number;
  lunge: number;
  burn?: number;
  pulse?: number;
  chill?: number;
  rooted?: number;
  goal?: Position;
  idle?: string;
  avoid?: boolean;
  young?: boolean;
};
export const maximum = (wolf: boolean) => (wolf ? 52 : 24);
export const fullHealth = (s: Species, elite = false) =>
  Math.round(beasts[s].hp * (elite ? 1.35 : 1));
export const title = (c: Beast) =>
  c.keeper
    ? keepers[c.keeper].name
    : (c.moon ? "Moon-marked " : c.elite ? "Gilded " : "") +
      beasts[c.species].name;
export type Arrow = Position & {
  vx: number;
  vy: number;
  vz: number;
  life: number;
  damage: number;
  kind: Weakness;
  element?: Element;
  charged?: boolean;
  slow?: boolean;
  returnable?: Item;
  aimed?: boolean;
};
import { ranged } from "./equipment.ts";
export { ranged };
export function creature(
  w: World,
  i: number,
  j: number,
  blocked?: (x: number, y: number, z: number, feet: boolean) => boolean,
): Beast | undefined {
  const wolf = w.hash(i + 401, j - 807) < 0.46;
  for (let k = 0; k < 6; k++) {
    const x = (i + 0.13 + 0.74 * w.hash(i * 8 + k, j + 1278)) * 22;
    const z = (j + 0.13 + 0.74 * w.hash(i * 8 + k, j - 870)) * 22;
    if (Math.hypot(x, z) < (wolf ? 32 : 10)) continue;
    const y = w.floorAt(x, z),
      zone = w.zone(x, z, y);
    if (
      y < w.surfaceAt(x, z) + 0.2 ||
      w.formations.clear(x, z) ||
      w.land.clear(x, z) ||
      w.history.clear(x, z) ||
      blocked?.(x, y, z, true)
    )
      continue;
    if (!w.habitat(x, z) && k < 5) continue;
    if (zone === "Mountains" && !wolf && k < 4) continue;
    const species = population(zone, wolf, w.hash(i - 1822, j + 731));
    const elite =
      wolf && Math.hypot(x, z) > 65 && w.hash(i + 931, j - 411) < 0.065;
    return {
      species,
      moon:
        wolf &&
        !elite &&
        Math.hypot(x, z) > 68 &&
        w.hash(i + 623, j - 93) < 0.068,
      elite,
      stagger: 0,
      exposed: 0,
      poise: 0,
      provoked: 0,
      retreat: 0,
      alarm: 0,
      locked: 0,
      x,
      z,
      y,
      home: { x, z, y },
      id: "game:" + i + "," + j,
      wolf,
      angle: 0,
      stride: 0,
      hp: fullHealth(species, elite),
      flash: 0,
      flee: 0,
      bite: 0,
      windup: 0,
      moving: false,
      angry: false,
      sidestep: 1,
      drift: 0,
      lunge: 0,
    };
  }
}
export function encounters(
  w: World,
  l: Survival,
  changes: Changes,
  notice: (msg: string) => void,
  save: () => void,
  play: (cue: Cue, pan?: number) => void = () => {},
  record: (id: Find | Keeper) => void = () => {},
) {
  const sentry = defences(l, () => play("bell"));
  const trail = hunt(w, l, changes);
  const geometry = obstacles(w, l, changes);
  const depths = expedition(l, changes, geometry.obscured, save, record);
  const watch = guardians(l, changes, geometry.obscured);
  const herd = new Map<string, Beast>(),
    arrows: Arrow[] = [];
  let locked = false,
    focus: Beast | undefined,
    threat: number | undefined,
    chain = 0,
    comboTime = 0,
    heavy = false,
    power = 1;
  const controls = { numbers: true, auto: true, stance: 0 };
  const falls: { c: Beast; left: number }[] = [];
  const bursts: {
    x: number;
    y: number;
    z: number;
    age: number;
    metal: boolean;
  }[] = [];
  function burst(q: Position, metal = false) {
    if (bursts.length === 5) bursts.shift();
    bursts.push({ x: q.x, y: q.y + 0.82, z: q.z, age: 0, metal });
  }
  function shove(c: Beast, p: Position) {
    const a = Math.atan2(c.x - p.x, c.z - p.z);
    for (let i = 0; i < 4; i++) {
      const x = c.x + 0.18 * Math.sin(a),
        z = c.z + 0.18 * Math.cos(a),
        y = geometry.floor(x, z);
      if (
        geometry.blocked(x, y, z, true) ||
        Math.abs(y - c.y) > 0.24 ||
        (!vault && (y < w.surfaceAt(x, z) + 0.1 || w.history.clear(x, z)))
      )
        break;
      Object.assign(c, { x, y, z });
    }
  }
  let tick = 0,
    cooldown = 0,
    hurt = 0,
    swing = 0,
    rolling = 0,
    fatigue = 0,
    guardAge = 0,
    facing = 0,
    recoil = 0,
    opening = 0,
    nextTell = 0,
    alert = "",
    guarded = false;
  let impactPulse = 0;
  let pending:
    | { id?: string; weapon: Item; angle: number; time: number; cost: number }
    | undefined;
  const hazardsHere = hazards(w, l),
    patrol = perimeter(l);
  const ice: (Position & { left: number })[] = [];
  function iceFloor(x: number, z: number, ground: number) {
    for (const patch of ice)
      if ((patch.x - x) ** 2 + (patch.z - z) ** 2 <= 1.38 ** 2)
        return Math.max(ground, patch.y);
    return ground;
  }
  function fieldMagic(p: Position) {
    if (l.gear.weapon !== "wand") return "Equip a Dawn staff";
    if (l.energy < 24 || pending || cooldown > 0)
      return "Need a free hand and 24 stamina";
    const type = l.element ?? "fire";
    let msg = "";
    if (type === "fire") {
      grant(l, "torchlight", 55);
      msg = "Firelight · 55s";
    } else if (type === "frost") {
      for (let i = 1; i <= 6; i++) {
        const x = p.x - i * Math.sin(facing),
          z = p.z - i * Math.cos(facing),
          y = w.surfaceAt(x, z) + 0.07;
        if (geometry.blocked(x, y, z, true)) break;
        const depth = y - w.floorAt(x, z);
        if (depth < 0.14) continue;
        if (depth > 3.6) break;
        ice.push({ x, y, z, left: 15 });
        if (ice.length > 12) ice.shift();
        msg = "Ice crossing · 15s";
      }
      if (!msg) return "Face shallow water";
    } else if (type === "nature") {
      const beds = settlementPieces(l.home, p.x, p.z).filter(
        (b) => b.crop && b.planted && !b.watered && distance(p, b) < 6,
      );
      if (!beds.length) return "Find a dry planted bed";
      for (const bed of beds) {
        bed.watered = true;
        bed.planted = Math.max(0, bed.planted! - 30000);
      }
      msg = "Watered " + beds.length + " beds";
    } else return "Lightning arcs between opponents in battle";
    l.energy -= 24;
    cooldown = swing = 0.8;
    play("arc");
    burst(p);
    return msg;
  }
  function enchant(p: Position, b: Beast, el: Element, charged: boolean) {
    const wet =
      !vault && (trail.state.rain > 0.55 || b.y - w.surfaceAt(b.x, b.z) < 0.32);
    if (el === "fire") {
      b.burn = wet || b.keeper === "veil" ? 1 : 3;
      b.pulse = 1;
      if (charged)
        for (const c of herd.values())
          if (
            c.wolf &&
            c !== b &&
            accessible(p, c) &&
            distance(b, c) < 3 &&
            !geometry.obscured(b, c, true)
          ) {
            c.burn = 2;
            c.pulse = 1;
          }
    } else if (el === "frost") {
      b.chill = charged ? 5 : 3;
      if (charged && !b.poise) stagger(b, 1.25);
    } else if (el === "lightning") {
      let n = charged || trail.state.rain > 0.4 ? 2 : 1;
      for (const c of [...herd.values()].sort(
        (a, d) => distance(a, b) - distance(d, b),
      )) {
        if (
          c === b ||
          !accessible(p, c) ||
          !c.wolf ||
          distance(b, c) > (wet ? 7 : 5.5) ||
          geometry.obscured(b, c, true)
        )
          continue;
        hit(c, (charged ? 17 : 11) + (wet ? 3 : 0), "magic", false);
        if (--n === 0) break;
      }
    } else {
      if (b.wolf) l.hp = Math.min(100, l.hp + (charged ? 8 : 4));
      if (charged) b.rooted = 1.65;
    }
  }
  function guard(yes: boolean, yaw = facing) {
    facing = yaw;
    if (!guarded) guardAge = 0;
    guarded = yes && rolling <= 0 && !pending && l.hp > 0;
  }
  function dodge() {
    if (fatigue > 0 || !l.hp) return false;
    if (l.energy < rollCost(l)) {
      notice("Dodge needs " + rollCost(l) + " stamina");
      return false;
    }
    guarded = false;
    pending = undefined;
    rolling = 0.34;
    fatigue = 1.12;
    l.energy -= rollCost(l);
    play("swipe");
    return true;
  }
  function revive() {
    patrol.reset();
    pending = undefined;
    herd.clear();
    arrows.length = 0;
    tick = hurt = cooldown = rolling = fatigue = opening = 0;
    recoil = 0;
    l.effects = { ...l.effects, respite: 10 };
    guarded = false;
  }
  let vault: Layout | undefined;
  const absent = new Set<string>();
  let routeClock = 0;
  function enter(v?: Layout) {
    if (v === vault) return;
    vault = v;
    geometry.enter(v);
    depths.enter(v);
    pending = undefined;
    focus = undefined;
    locked = guarded = false;
    herd.clear();
    watch.sites.clear();
    watch.cancel();
    falls.length = arrows.length = bursts.length = 0;
    patrol.reset();
    absent.clear();
    tick = nextTell = 0;
    threat = undefined;
  }
  function reserve(c: Beast, p: Position, next: Beast[]) {
    if (changes[c.id]) {
      absent.add(c.id);
      return;
    }
    // An expiring timer cannot respawn an actor in an occupied room.
    if (absent.has(c.id) && (vault || distance(p, c.home) < 18)) return;
    absent.delete(c.id);
    const prior = herd.get(c.id);
    if (!prior) c.grace = 2.5;
    next.push(prior ?? c);
  }
  let flares: import("./happenings.ts").Flare[] = [];
  function eventAnimals(p: Position, next: Beast[]) {
    for (const a of flares) {
      if (
        distance(p, a) > 38 ||
        !(a.kind === "elite" || a.kind === "migration")
      )
        continue;
      const elite = a.kind === "elite";
      if (
        elite &&
        settlementPieces(l.home, a.x, a.z).some(
          (piece) => distance(piece, a) < 20,
        )
      )
        continue;
      for (let i = 0; i < (elite ? 1 : 3); i++) {
        const id = "wander:" + a.id + ":" + i;
        if (changes[id]) continue;
        const prior = herd.get(id);
        if (prior) {
          next.push(prior);
          continue;
        }
        const x = a.x + i * 1.8,
          z = a.z - i,
          y = w.floorAt(x, z);
        if (
          y < w.surfaceAt(x, z) + 0.1 ||
          geometry.blocked(x, y, z, true) ||
          (elite && Math.hypot(p.x - x, p.z - z) < 8)
        )
          continue;
        const c = encounter(id, { x, z, y }, ranges[a.zone][elite ? 2 : 0]);
        c.wolf = elite;
        c.elite = elite;
        c.siteUnit = elite;
        c.grace = 3;
        if (elite) {
          c.hp = Math.round(c.hp * 1.45);
          c.roaming = true;
        } else c.goal = { x: x + 7, y, z: z - 4 };
        next.push(c);
      }
    }
  }
  function load(p: Position) {
    watch.trim(p);
    const next: Beast[] = [];
    if (vault) {
      for (const c of residents(vault.site, vault)) reserve(c, p, next);
      herd.clear();
      for (const c of next) herd.set(c.id, c);
      return;
    }
    eventAnimals(p, next);
    const site = w.ruins.at(p.x, p.z);
    if (site && distance(site, p) < 42)
      for (const c of residents(site)) {
        if (!geometry.blocked(c.x, c.y, c.z, true)) reserve(c, p, next);
      }
    const i0 = Math.floor(p.x / 176),
      j0 = Math.floor(p.z / 176);
    // Candidate homes sit at least 46 m inside each cell, beyond the load radius.
    const roaming = wanderer(w, i0, j0);
    if (
      roaming &&
      distance(roaming, p) < 42 &&
      !geometry.blocked(roaming.x, roaming.y, roaming.z, true) &&
      !settlementPieces(l.home, roaming.x, roaming.z).length
    )
      reserve(roaming, p, next);
    const a = Math.floor(p.x / 22),
      b = Math.floor(p.z / 22);
    for (let i = a - 2; i <= a + 2; i++)
      for (let j = b - 2; j <= b + 2; j++) {
        const id = "game:" + i + "," + j;
        if (changes[id]) {
          if (!changes["pack:" + id]) {
            const former = creature(w, i, j, geometry.blocked);
            if (former && distance(former, p) < 22) watch.register(former);
          }
          continue;
        }
        const resident = herd.get(id);
        const c =
          resident &&
          !geometry.blocked(resident.x, resident.y, resident.z, true)
            ? resident
            : creature(w, i, j, geometry.blocked);
        // Regrowth or a newly placed station can force a different home.
        // Moving the animal must not restore its health.
        if (c && resident && c !== resident) {
          c.species = resident.species;
          c.elite = resident.elite;
          c.moon = resident.moon;
          c.hp = resident.hp;
          c.bite = 1.5;
        }
        if (
          c &&
          (distance(c.home, p) < 43 || (resident && distance(c, p) < 25))
        )
          next.push(c);
      }
    herd.clear();
    for (const c of next
      .sort(
        (a, b) =>
          Number(!!b.siteUnit) - Number(!!a.siteUnit) ||
          distance(p, a) - distance(p, b),
      )
      .slice(0, 9)) {
      herd.set(c.id, c);
      watch.register(c);
    }
  }
  function stagger(c: Beast, seconds: number) {
    c.windup = 0;
    c.stagger = seconds;
    c.bite = Math.max(c.bite, seconds + 0.48);
    c.poise = c.keeper ? 4.2 : 2.25;
  }
  function accessible(p: Position, c: Beast) {
    if (vault) return relative(vault, p).z <= (c.keeper ? -25 : -8);
    return (
      !c.keeper ||
      (!near(l, p, "fire") && distance(c.home, p) < 25 && distance(p, c) < 22)
    );
  }
  function hit(
    c: Beast,
    base: number,
    kind: Weakness,
    direct = true,
    charged = false,
  ) {
    if (c.hp <= 0) return;
    if (c.keeper === "kiln" && kind !== "magic" && !c.exposed)
      base = Math.round(base * 0.65);
    if (c.keeper === "reef" && kind !== "magic" && !c.exposed && !c.stagger)
      base = Math.round(base * 0.55);
    if (c.keeper === "wing" && c.windup && kind === "arrow")
      base = Math.round(base * 1.4);
    const data = beasts[c.species];
    const weak = c.keeper ? keepers[c.keeper].weak : data.weak;
    if (
      c.keeper &&
      direct &&
      kind !== "magic" &&
      kind !== "arrow" &&
      l.gear.edge === "ashEdge"
    )
      base = Math.round(base * 1.25);
    const counter = direct && c.exposed > 0;
    if (c.keeper && direct && !counter && !c.stagger) {
      // A quick string into a closed guard is less effective than a timed reply.
      if (kind !== weak) base = Math.max(1, Math.round(base * 0.58));
      if (
        c.windup &&
        c.keeper === "veil" &&
        c.pattern === "spit" &&
        kind === "spear" &&
        !c.poise
      ) {
        stagger(c, 1.15);
        c.exposed = 1.55;
        notice("Veil pierced · Jet interrupted");
      } else if (c.keeper === "kiln" && charged && c.windup && !c.poise) {
        stagger(c, 1.35);
        c.exposed = 1.75;
        notice("Plate cracked · Furnace venting");
      } else if (c.windup && kind !== weak) base = Math.ceil(base * 0.55);
    }
    const damage = damageFor(
      counter && l.gear.guard === "boneGuard" ? Math.round(base * 1.2) : base,
      kind,
      weak,
      counter,
    );
    const plated = ["crab", "ram"].includes(data.form);
    play(plated ? "parry" : kind === "axe" ? "chop" : "hit");
    burst(c, plated);
    if (direct) trail.state.rustle = 3;
    if (direct && (counter || kind === "axe" || charged)) impactPulse = 0.085;
    c.hp -= damage;
    c.flash = 0.21;
    // Voluntarily engaging ends landing grace, but never skips an attack tell.
    if (c.siteUnit && direct && c.grace) {
      c.grace = 0;
      c.bite = Math.min(0.32, c.bite);
    }
    c.flee = 5;
    c.provoked = 7;
    c.angry = c.wolf;
    if (counter) {
      c.exposed = 0;
      opening = 0;
    }
    if (
      c.wolf &&
      !c.poise &&
      (kind === "axe" || (kind === "magic" && weak === kind) || counter)
    )
      stagger(c, 0.74);
    if (c.hp > 0) {
      if (controls.numbers)
        notice(
          (counter ? "Counter" : weak === kind ? "Weak point" : title(c)) +
            " · −" +
            damage,
        );
      return;
    }
    changes[c.id] =
      Date.now() +
      (c.keeper ? 2700000 : c.siteUnit ? 480000 : c.elite ? 600000 : 240000);
    if (c.siteUnit) absent.add(c.id);
    if (c.keeper) {
      herd.delete(c.id);
      give(l, { emberCore: 2, crystal: 1, [data.material]: 3 });
      record(c.keeper);
      record("cinder");
      play("bell");
      save();
      notice(title(c) + " · 2 living cinders · Amethyst");
      return;
    }
    herd.delete(c.id);
    if (!vault) trail.remains(c);
    if (falls.length >= 3) falls.shift();
    falls.push({ c, left: 1.6 });
    if (l.gear.neck === "charm") l.energy = Math.min(capacity(l), l.energy + 5);
    const n = c.elite ? 3 : 1;
    give(l, {
      hide: 1,
      meat: c.wolf ? 1 : 2,
      [data.material]: n,
      ...(c.elite ? { crystal: 1 } : {}),
      ...(c.moon ? { moonleaf: 2, argent: 1 } : {}),
    });
    save();
    notice(
      "Hide · Meat · " +
        items[data.material].name +
        " ×" +
        n +
        (c.moon
          ? " · White silver and moon sorrel"
          : c.elite
            ? " · Amethyst"
            : ""),
    );
  }
  function target(p: Position, yaw: number, bow: boolean, extra = 0) {
    const reach =
      bow && ranged(l.gear.weapon)
        ? bowStats(l.gear.weapon, quiver(l)).range
        : arm(l.gear.weapon).range;
    let best: Beast | undefined,
      score = Infinity;
    let blocked: Beast | undefined;
    for (const c of herd.values()) {
      const d = distance(c, p);
      if (d > Math.max(extra, reach)) continue;
      if (!accessible(p, c)) continue;
      const dot =
        ((p.x - c.x) * Math.sin(yaw) + (p.z - c.z) * Math.cos(yaw)) /
        Math.max(0.001, Math.hypot(c.x - p.x, c.z - p.z));
      if (bow && dot < 0.8 && d > 3) continue;
      if (!bow && dot < -0.35 && d > 1.7) continue;
      const priority =
        d * (bow ? 1 + 3 * (1 - dot) : 1) +
        (c.exposed > 0 ? -4 : c.wolf && c.angry ? -2 : 0);
      if (geometry.obscured(p, c, bow)) {
        blocked ??= c;
        continue;
      }
      if (locked && focus === c) return c;
      if (priority < score) {
        score = priority;
        best = c;
      }
    }
    return best ?? blocked;
  }
  function release(p: Position, weapon: Item, angle: number, c?: Beast) {
    const stats = arm(weapon),
      bow = ranged(weapon),
      magic = weapon === "wand";
    const throwSpear = weapon === "spear" && heavy;
    if (bow || magic || throwSpear) {
      const ammo = quiver(l),
        shot = bowStats(weapon, ammo);
      if (bow) give(l, { [ammo!]: -1 });
      play(magic ? "arc" : "bow");
      const seconds = c
        ? Math.max(0.06, Math.hypot(p.x - c.x, p.z - c.z) / 28)
        : 1;
      arrows.push({
        x: p.x,
        y: p.y + 1.24,
        z: p.z,
        vx: -Math.sin(angle) * 28,
        vz: -Math.cos(angle) * 28,
        vy: c ? (c.y - p.y - 0.51) / seconds + 2.6 * seconds : 0,
        life: ((throwSpear ? 13 : bow ? shot.range : stats.range) + 0.2) / 28,
        damage: Math.round((bow ? shot.damage : stats.damage) * power),
        element: magic ? (l.element ?? "fire") : undefined,
        charged: heavy,
        slow: bow && (!!l.effects?.spineOil || ammo === "rimeArrow"),
        returnable: bow ? ammo : undefined,
        aimed: bow && heavy && !!c && Math.abs(Math.sin(angle - facing)) < 0.14,
        kind: throwSpear ? "spear" : bow ? "arrow" : "magic",
      });
    } else {
      play(
        weapon === "paired"
          ? "twin"
          : weapon === "greatblade"
            ? "cleave"
            : "swipe",
      );
      if (
        !c ||
        !accessible(p, c) ||
        distance(p, c) > stats.range ||
        geometry.obscured(p, c)
      )
        return;
      if (
        stats.draw &&
        (p.x - c.x) * Math.sin(angle) + (p.z - c.z) * Math.cos(angle) <
          0.46 * Math.hypot(c.x - p.x, c.z - p.z)
      )
        return;
      const worn = wear(l, weapon);
      const bash = guarded && l.gear.shield && oneHand(weapon);
      if (!bash && l.effects?.rime) c.chill = 2;
      // A riposte can borrow the equipped staff element if the traveller packed a wand.
      if (!bash && c.exposed > 0 && l.bag.wand && l.gear.edge === "stormEdge")
        enchant(p, c, l.element ?? "fire", false);
      else if (!bash && heavy && l.gear.edge === "stormEdge")
        enchant(p, c, "lightning", false);
      if (l.effects?.emberOil) {
        c.burn = 2;
        c.pulse = 1;
      }
      if (
        l.gear.edge === "hookBit" &&
        ["crab", "ram"].includes(beasts[c.species].form)
      ) {
        if (!c.poise) c.exposed = 0.75;
      }
      hit(
        c,
        bash ? 9 : Math.round(stats.damage * power),
        stats.kind,
        true,
        heavy,
      );
      if (
        (bash || heavy || chain === 3) &&
        (!c.keeper || c.exposed || c.stagger)
      ) {
        if (!c.poise) stagger(c, 0.72);
        shove(c, p);
      }
      if (c.hp > 0 && !c.keeper && weapon === "greatblade" && heavy && !c.poise)
        c.exposed = 1.48;
      if (
        c.hp > 0 &&
        !c.keeper &&
        weapon === "spear" &&
        c.windup &&
        distance(c, p) > 3.1 &&
        !c.poise
      ) {
        stagger(c, 0.48);
        c.exposed = 0.95;
        notice("Intercept · Keep your distance");
      }
      if (weapon === "waraxe" && heavy) {
        for (const b of herd.values())
          if (
            b !== c &&
            accessible(p, b) &&
            b.wolf &&
            distance(b, p) < 3.2 &&
            !geometry.obscured(p, b) &&
            (p.x - b.x) * Math.sin(angle) + (p.z - b.z) * Math.cos(angle) > 0
          )
            hit(b, 24, "axe");
      }
      if (worn) notice("Weapon worn · Repair at a forge");
    }
  }
  function strike(p: Position, yaw: number, draw = 0, sprint = false) {
    if (cooldown > 0 || recoil > 0 || pending || rolling > 0 || !l.hp) return;
    if (
      controls.auto &&
      ranged(l.gear.weapon) &&
      !quiver(l) &&
      l.bag.knife &&
      draw > 0
    ) {
      l.gear.weapon = "knife";
      notice("Drawing knife");
    }
    const weapon = l.gear.weapon ?? "knife",
      bow = ranged(weapon),
      ammo = quiver(l);
    const stats = bow ? bowStats(weapon, ammo) : arm(weapon),
      projectile = bow || weapon === "wand";
    if (bow && !ammo) {
      notice("Out of arrows · Open Fletching");
      return;
    }
    const charged = draw >= 0.46;
    const mod = physical(l, weapon);
    const cost =
      stats.energy +
      mod.energy +
      (charged ? 6 : 0) -
      (charged && weapon === "spear" && l.gear.grip === "hornGrip" ? 5 : 0);
    if (l.energy < cost) {
      notice("Catch your breath");
      return;
    }
    const throwing = charged && weapon === "spear";
    const c = target(p, yaw, projectile || throwing, throwing ? 13 : 0);
    if (
      !c &&
      !vault &&
      near(l, p, "fire") &&
      [...herd.values()].some((b) => b.keeper && distance(p, b) < 24)
    ) {
      notice("Leave the firelight to challenge a keeper");
      return;
    }
    if (c && geometry.obscured(p, c, projectile || throwing)) {
      notice(
        projectile
          ? "Shot blocked · Move sideways"
          : "Out of reach · Clear the path",
      );
      return;
    }
    const bash = guarded && l.gear.shield && oneHand(weapon);
    heavy = charged && !bash;
    chain =
      (weapon === "sword" || weapon === "paired") && !heavy && !bash
        ? comboTime > 0
          ? (chain % 3) + 1
          : 1
        : 0;
    comboTime = weapon === "paired" ? 0.67 : 1.04;
    power =
      mod.impact *
      (controls.stance === 2 && c && !c.angry && c.flee <= 0
        ? weapon === "knife"
          ? 2.5
          : bow
            ? 1.34
            : 1
        : 1) *
      (heavy ? 1.52 : chain === 3 ? 1.32 : 1) *
      (sprint && !projectile ? 1.16 : 1) *
      (c && p.y - c.y > 0.7 ? 1.11 : 1);
    l.energy -= cost;
    if (l.effects?.respite) {
      delete l.effects.respite;
      if (!Object.keys(l.effects).length) delete l.effects;
    }
    cooldown = swing = stats.delay * mod.delay + (heavy ? 0.21 : 0);
    const angle = c ? Math.atan2(p.x - c.x, p.z - c.z) : yaw;
    if (arm(weapon).draw && !bash)
      pending = { weapon, angle, id: c?.id, time: arm(weapon).draw, cost };
    else release(p, weapon, angle, c);
    guarded = false;
    return angle;
  }
  function counter(c: Beast) {
    c.exposed = 1.25;
    opening = 1.25;
    if (l.gear.weapon === "paired")
      l.energy = Math.min(capacity(l), l.energy + 5);
    guarded = false;
    stagger(c, 0.88);
    play("parry");
    impactPulse = 0.095;
    notice("Perfect timing · Counter now");
  }
  function resolveBlow(p: Position, c: Beast, d: number) {
    const pattern = c.pattern ?? beasts[c.species].pattern,
      attack = attacks[pattern];
    const dx = p.x - c.x,
      dz = p.z - c.z,
      side = Math.abs(dx * Math.cos(c.locked) - dz * Math.sin(c.locked)),
      along = dx * Math.sin(c.locked) + dz * Math.cos(c.locked);
    if (d > attack.reach || geometry.obscured(p, c)) return;
    if (
      c.keeper === "reef" &&
      pattern === "sweep" &&
      along * 0.5 +
        (c.claw ?? 1) *
          0.866 *
          (dx * Math.cos(c.locked) - dz * Math.sin(c.locked)) <
        0
    )
      return;
    if (
      pattern !== "sweep" &&
      (along < 0 ||
        side > (pattern === "spit" ? 0.78 : pattern === "rush" ? 0.96 : 1.38))
    )
      return;
    if (rolling > 0) {
      counter(c);
      return;
    }
    const shield = l.gear.shield && oneHand(l.gear.weapon);
    const front =
      dx * Math.sin(facing) + dz * Math.cos(facing) >=
      0.12 * Math.hypot(dx, dz);
    const cost = (shield ? 7 : 13) - (l.gear.hands === "gauntlet" ? 3 : 0);
    const blocked = guarded && front && l.energy >= cost;
    if (blocked) {
      burst(p, true);
      l.energy -= cost;
      if (shield && pattern === "spit" && guardAge <= 0.35) hit(c, 12, "magic");
      if (l.gear.weapon === "spear" && pattern === "rush") {
        hit(c, 22, "spear");
        counter(c);
        return;
      }
      if (
        guardAge <=
        (shield
          ? 0.35
          : l.gear.weapon === "paired"
            ? 0.255
            : l.gear.weapon === "greatblade"
              ? 0.145
              : 0.19) +
          (l.gear.guard === "ironGuard" ? 0.08 : 0)
      ) {
        counter(c);
        return;
      }
      if (shield) {
        play("parry");
        notice("Blocked");
        return;
      }
    }
    if (guarded && !blocked && front) {
      guarded = false;
      recoil = 0.41;
      notice("Guard broken");
    }
    const defence =
      l.gear.coat === "mail"
        ? 7
        : l.gear.coat === "scale"
          ? 5
          : l.gear.coat === "coat"
            ? 4
            : 0;
    const damage = Math.max(
      1,
      Math.round(
        (attack.hit +
          (c.keeper ? (c.awakened ? 5 : 3) : c.elite ? 2 : 0) -
          defence -
          guardValue(l, pattern) -
          (l.effects?.guard ? 4 : 0)) *
          (blocked ? 0.35 : 1),
      ),
    );
    const worn = wear(l, l.gear.coat);
    play("bite");
    burst(p, !!l.gear.coat);
    l.hp = Math.max(0, l.hp - damage);
    hurt = 1.1;
    if (
      !blocked &&
      (pattern === "rush" || pattern === "sweep") &&
      !l.effects?.guard
    ) {
      recoil = 0.28;
      pending = undefined;
    }
    notice(
      (blocked ? "Deflected" : title(c)) +
        " · −" +
        damage +
        (worn ? " · Armour worn" : ""),
    );
  }
  function step(
    p: Position,
    dt: number,
    night: boolean,
    safe: boolean,
    nearby: NodeData[],
    noise = 0,
    concealed = false,
    clock = 0,
    yaw = facing,
  ) {
    geometry.index(nearby);
    impactPulse = Math.max(0, impactPulse - dt);
    for (let i = ice.length - 1; i >= 0; i--)
      if ((ice[i].left -= dt) <= 0) ice.splice(i, 1);
    comboTime = Math.max(0, comboTime - dt);
    for (let i = falls.length - 1; i >= 0; i--)
      if ((falls[i].left -= dt) <= 0) falls.splice(i, 1);
    for (let i = bursts.length - 1; i >= 0; i--)
      if ((bursts[i].age += dt) > 0.33) bursts.splice(i, 1);
    if (locked) {
      if (
        !focus ||
        !herd.has(focus.id) ||
        distance(p, focus) > 20 ||
        geometry.obscured(p, focus, true)
      )
        focus = [...herd.values()]
          .filter(
            (c) =>
              c.wolf && distance(c, p) < 16 && !geometry.obscured(p, c, true),
          )
          .sort((a, b) => distance(a, p) - distance(b, p))[0];
    } else focus = undefined;
    threat = undefined;
    facing = yaw;
    if (guarded) guardAge += dt;
    {
      // Integrate defensive windows before evaluating a strike.
      rolling = Math.max(0, rolling - dt);
      fatigue = Math.max(0, fatigue - dt);
      opening = Math.max(0, opening - dt);
      nextTell = Math.max(0, nextTell - dt);
      recoil = Math.max(0, recoil - dt);
    }
    if (safe || !l.hp) {
      if (safe && pending)
        l.energy = Math.min(capacity(l), l.energy + pending.cost);
      pending = undefined;
      guarded = false;
      rolling = 0;
    }
    if (pending && (pending.time -= dt) <= 0) {
      const a = pending;
      pending = undefined;
      if (l.gear.weapon === a.weapon)
        release(p, a.weapon, a.angle, a.id ? herd.get(a.id) : undefined);
    }
    safe = safe || !!l.effects?.respite || !l.hp;
    const risk = vault
      ? depths.hazard(p, dt, safe || hurt > 0, rolling > 0)
      : hazardsHere.step(
          p,
          dt,
          safe || hurt > 0,
          rolling > 0,
          geometry.blocked,
        );
    if (risk?.startsWith("Hurt")) {
      hurt = 1.1;
      notice(risk);
      play("thud");
    }
    const melting = ice.find((q) => q.left < 5 && distance(p, q) < 3);
    alert =
      risk ||
      (melting ? "Ice breaking · " + Math.ceil(melting.left) + "s" : "");
    tick -= dt;
    cooldown = Math.max(0, cooldown - dt);
    hurt = Math.max(0, hurt - dt);
    if (tick <= 0) {
      load(p);
      tick = 1.75;
    }
    routeClock += dt;
    if (!vault) {
      const was = patrol.scout;
      patrol.step(p, dt, night, safe, herd);
      if (!was && patrol.scout) {
        play("bellow");
        save();
      }
      if (patrol.warning)
        alert =
          "Prowler outside · " + Math.ceil(patrol.warning) + "s · Light a fire";
      else if (patrol.scout)
        alert = patrol.leaving
          ? "Prowler withdrawing"
          : "Prowler outside · Shelter or fight";
      sentry.tick(dt, p, herd);
      if (sentry.warning && !alert) alert = "Bell · Creatures at the perimeter";
      const wasQuiet = !trail.state.rustle;
      trail.cycle(herd, p, clock, dt, night, noise, concealed, controls.stance);
      if (wasQuiet && trail.state.rustle) play("flurry");
    }
    const refuge = !vault && near(l, p, "fire");
    let pursuing = 0;
    for (const c of herd.values()) {
      const d = distance(c, p);
      const data = beasts[c.species],
        pattern = data.pattern,
        move = attacks[pattern],
        scout = c.id === patrol.scout;
      if (c.burn) {
        c.pulse = (c.pulse ?? 1) - dt;
        if (c.pulse <= 0) {
          c.burn--;
          c.pulse = 1;
          hit(c, 3, "magic", false);
          if (c.hp <= 0) continue;
        }
      }
      if (c.chill) c.chill = Math.max(0, c.chill - dt);
      if (c.rooted) c.rooted = Math.max(0, c.rooted - dt);
      c.flash = Math.max(0, c.flash - dt);
      c.lunge = Math.max(0, c.lunge - dt);
      // Passive distant animals do not need a path update every frame.
      c.drift += dt;
      if (d > 25 && !c.angry && c.drift < 0.1) continue;
      const delta = Math.min(0.14, c.drift);
      c.drift = 0;
      if (c.searchTime && (c.searchTime -= delta) <= 0) {
        c.lastSeen = undefined;
        c.searchTime = 0;
      }
      c.bite -= delta;
      c.flee -= delta;
      const portable = vault ? undefined : l.stations.fire;
      const repel =
        portable && distance(c, portable) < 5.4
          ? portable
          : vault
            ? undefined
            : settlementPieces(l.home, c.x, c.z).find(
                (q) =>
                  (q.kind === "fire" || q.kind === "hearth") &&
                  distance(c, q) < 5.4,
              );
      c.exposed = Math.max(0, c.exposed - delta);
      c.poise = Math.max(0, c.poise - delta);
      c.stagger = Math.max(0, c.stagger - delta);
      c.retreat = Math.max(0, c.retreat - delta);
      c.provoked = Math.max(0, c.provoked - delta);
      c.alarm = Math.max(0, c.alarm - delta);
      if (c.siteUnit) {
        c.moving = false;
        c.grace = Math.max(0, (c.grace ?? 0) - delta);
        const k = c.keeper ? keepers[c.keeper] : undefined;
        const boundary = !accessible(p, c);
        const leash = c.roaming ? 22 : k ? 8 : vault ? 6 : 9;
        const seen = d < (c.roaming ? 22 : 15) && !geometry.obscured(c, p);
        if (k && seen && !c.spotted && d < 14 && !boundary) {
          c.spotted = true;
          record(c.keeper!);
          notice(k.name + " · Weak to " + k.weak);
        }
        if (k && !c.awakened && c.hp <= k.hp / 2) {
          c.awakened = true;
          c.sequence = 0;
          c.windup = 0;
          c.bite = 1.15;
          play("bell");
          notice(k.name + " · Second wind · " + k.weak);
        }
        if (c.lure) {
          c.lure.left -= delta;
          if (c.provoked > 0 || d < 2.35 || c.lure.left <= 0)
            c.lure = undefined;
        }
        const interested =
          !c.lure &&
          d <
            (c.provoked || c.angry
              ? c.roaming
                ? 22
                : 18
              : k
                ? 10
                : controls.stance === 2
                  ? 3.3
                  : 6.6);
        c.angry = !!(
          seen &&
          interested &&
          !safe &&
          !boundary &&
          !refuge &&
          (!repel || !!k) &&
          pursuing < 2 &&
          distance(c.home, p) < leash + 3
        );
        if (c.angry) {
          pursuing++;
          if (c.grace) c.angle = Math.atan2(p.x - c.x, p.z - c.z);
        }
        if (c.pool) {
          c.pool.left -= delta;
          if (c.pool.left <= 0 || !c.angry) c.pool = undefined;
          else if (
            c.pool.left < 1.8 &&
            distance(c.pool, p) < 1.29 &&
            !rolling &&
            !hurt
          ) {
            l.energy = Math.max(0, l.energy - 12);
            l.hp = Math.max(0, l.hp - 8);
            hurt = 1.1;
            notice("Scalding brine · Leave the circle");
            play("bite");
          }
        }
        if (c.bank) c.bank = Math.max(0, c.bank - delta);
        if (!c.angry || c.stagger > 0) c.windup = 0;
        if (c.stagger > 0) continue;
        if (c.angry && (!c.grace || c.windup)) {
          if (c.windup || threat === undefined)
            threat = Math.atan2(p.x - c.x, p.z - c.z);
          if (c.windup > 0) {
            c.windup = Math.max(0, c.windup - delta);
            if (!c.windup) {
              c.lunge = 0.27;
              if (!hurt) resolveBlow(p, c, d);
              // The stag carries through on its committed line, never steering into a dodge.
              if (
                c.keeper === "hart" &&
                !c.stagger &&
                !c.rooted &&
                c.pattern === "rush"
              ) {
                for (let i = 0; i < 25; i++) {
                  const x = c.x + Math.sin(c.locked) * 0.18,
                    z = c.z + Math.cos(c.locked) * 0.18;
                  if (geometry.blocked(x, 0, z, true)) {
                    stagger(c, 1.95);
                    c.exposed = 2.35;
                    notice("Antlers caught · Strike now");
                    play("parry");
                    break;
                  }
                  if (
                    Math.hypot(x - p.x, z - p.z) < 1.2 ||
                    Math.hypot(x - c.home.x, z - c.home.z) > leash
                  )
                    break;
                  Object.assign(c, { x, z, y: geometry.floor(x, z) });
                }
              }
              if (k) {
                c.sequence = (c.sequence ?? 0) + 1;
                if (c.keeper === "veil" && c.pattern === "spit" && !c.stagger) {
                  const r = Math.min(d, attacks.spit.reach);
                  const x = c.x + r * Math.sin(c.locked),
                    z = c.z + r * Math.cos(c.locked);
                  if (!geometry.blocked(x, 0, z, true))
                    c.pool = { x, z, y: geometry.floor(x, z), left: 2.85 };
                }
                if (c.keeper === "kiln" && c.pattern === "sweep") {
                  c.exposed = 1.65;
                  c.bite = Math.max(1.75, c.bite);
                  notice("Vents open · Strike the furnace");
                } else if (c.keeper === "wing") {
                  if (c.pattern !== "spit") {
                    stagger(c, 1.06);
                    c.exposed = 1.42;
                    notice("Grounded · Strike the wing");
                  }
                  c.bank = 2;
                } else if (c.keeper === "reef" && c.pattern === "sweep") {
                  if (
                    c.stagger ||
                    d > attacks.sweep.reach ||
                    Math.cos(
                      Math.atan2(p.x - c.x, p.z - c.z) -
                        c.locked -
                        ((c.claw ?? 1) * Math.PI) / 3,
                    ) < 0
                  ) {
                    c.exposed = 1.7;
                    c.bite = Math.max(c.bite, 1.7);
                    notice("Soft flank exposed");
                  }
                } else if (c.pattern === "rush")
                  c.exposed = Math.max(c.exposed, 0.86);
              }
            }
            continue;
          }
          const kind = beat(c) ?? data.pattern,
            attack = attacks[kind];
          if (d < attack.reach - 0.23 && !(c.bank && d > 1.95)) {
            c.angle = Math.atan2(p.x - c.x, p.z - c.z);
            if (c.bite <= 0 && nextTell <= 0) {
              if (c.keeper === "reef" && kind === "sweep")
                c.claw = -(c.claw ?? 1);
              c.pattern = kind;
              c.locked = c.angle;
              c.windup = attack.tell;
              c.bite = attack.tell + attack.rest * (c.awakened ? 0.76 : 1);
              nextTell = attack.tell + 1;
              play(attack.cue, Math.sin(facing - c.angle));
            }
            continue;
          }
        }
        if (c.rooted || c.grace) continue;
        // Independent patrols never leave their site or follow through a portal.
        const a = routeClock * (c.roaming ? 0.19 : 0.36) + c.home.z;
        const radius = c.roaming ? 8 : k ? 1.35 : 1.95;
        const goal = c.angry
          ? p
          : (c.lure ??
            (distance(c, c.home) > radius + 2
              ? c.home
              : {
                  x: c.home.x + radius * Math.sin(a),
                  z: c.home.z + radius * Math.cos(a),
                }));
        if (Math.hypot(goal.x - c.x, goal.z - c.z) < 0.55) continue;
        const yaw =
          Math.atan2(goal.x - c.x, goal.z - c.z) +
          (c.bank && c.angry ? ((c.sequence ?? 0) % 2 ? 1 : -1) * 1.2 : 0);
        const stride =
          (c.angry
            ? c.keeper === "wing"
              ? 3.8
              : c.keeper === "kiln"
                ? 1.85
                : 2.72
            : 1.15) *
          delta *
          (c.chill ? 0.46 : 1);
        for (const offset of bearings) {
          const dir = yaw + offset,
            dx = Math.sin(dir),
            dz = Math.cos(dir);
          const x = c.x + dx * stride,
            z = c.z + dz * stride;
          if (
            Math.hypot(x - c.home.x, z - c.home.z) > leash ||
            geometry.blocked(x, 0, z, true) ||
            geometry.blocked(x + 0.24 * dx, 0, z + 0.24 * dz, true)
          )
            continue;
          const y = geometry.floor(x, z);
          if (
            Math.abs(y - c.y) > 0.08 + stride ||
            (!vault &&
              (y < w.surfaceAt(x, z) + 0.14 ||
                w.history.clear(x, z) ||
                w.formations.opening(x, z)))
          )
            continue;
          c.x = x;
          c.y = y;
          c.z = z;
          c.angle = dir;
          c.moving = true;
          c.stride += stride * 3.5;
          break;
        }
        continue;
      }
      const territory = data.temper === "territorial";
      const fleeing = (scout && patrol.leaving) || c.retreat > 0;
      const hunting = scout && !patrol.warning && !patrol.leaving;
      const sense = trail.scent(c, p, controls.stance);
      const defending =
        territory &&
        d < 7 &&
        [...herd.values()].some((b) => b.young && distance(b, c) < 7);
      const radius = Math.max(
        (territory ? (night ? 6 : 4) : night ? 13 : 8.6) * sense,
        defending ? 6 : trail.state.noise * 0.7,
      );
      if (!c.angry && data.form === "lynx" && l.effects?.light && d < 7)
        c.retreat = 1.1;
      if (
        territory &&
        !safe &&
        !c.angry &&
        d < radius + 3 &&
        d > radius &&
        !alert &&
        !c.elite
      ) {
        alert = defending
          ? "Young nearby · Give them room"
          : "Territory · Keep your distance";
        c.angle = Math.atan2(p.x - c.x, p.z - c.z);
      }
      // Unprovoked territorial adults return to their range when given space.
      if (
        territory &&
        !c.elite &&
        !c.provoked &&
        !c.alarm &&
        !c.windup &&
        d > radius + 2 &&
        distance(c, c.home) > 6
      ) {
        c.angry = false;
        c.goal = c.home;
        c.retreat = Math.max(c.retreat, 0.45);
      }
      const alerted = c.provoked > 0 || c.alarm > 0;
      const detects =
        c.elite && !scout
          ? watch.watch(
              c,
              p,
              delta,
              trail.state.noise,
              controls.stance === 2,
              concealed,
              night,
            )
          : d <
              (hunting
                ? 34
                : alerted
                  ? 15
                  : c.angry
                    ? territory
                      ? 9
                      : 18
                    : radius * (concealed ? 0.78 : 1)) &&
            (c.angry ||
              hunting ||
              alerted ||
              (!concealed && d < 5.6) ||
              !geometry.obscured(p, c));
      if (
        c.elite &&
        !safe &&
        !alert &&
        d < 16 &&
        !c.angry &&
        watch.sites.has(c.id)
      ) {
        const amount = Math.floor((c.suspicion ?? 0) * 10) * 10;
        const range = Math.ceil(distance(p, c.home)) + " m";
        alert = amount
          ? amount >= 100
            ? "Spotted · Break sight"
            : (c.cue ?? "Watching") + " · " + amount + "% · Break sight"
          : c.idle === "search"
            ? "Searching · Stay out of sight"
            : c.idle === "feeding" || c.idle === "tracking"
              ? "Distracted · Pack " + range
              : controls.stance === 2
                ? "Unseen · Pack " + range
                : "Guarded pack · Sneak behind or bait";
      }
      const prior = c.angry;
      c.angry =
        c.wolf &&
        !safe &&
        !repel &&
        !fleeing &&
        !refuge &&
        !patrol.warning &&
        Math.hypot(p.x, p.z) > 13 &&
        detects &&
        pursuing < 2 &&
        (hunting || distance(c, c.home) < (territory ? 12 : 23));
      if (c.angry) {
        pursuing++;
        if (!prior && d > move.reach)
          play(
            territory ? "rattle" : "snarl",
            Math.sin(facing - Math.atan2(p.x - c.x, p.z - c.z)),
          );
        if (!prior && !territory)
          for (const ally of herd.values()) {
            if (
              ally !== c &&
              ally.wolf &&
              !ally.angry &&
              beasts[ally.species].temper === "hunter" &&
              distance(ally, c) < (night ? 15 : 10)
            ) {
              ally.alarm = 3;
              break;
            }
          }
      }
      c.moving = false;
      if (!c.angry || c.stagger > 0) c.windup = 0;
      if (c.stagger > 0) continue;
      if (c.angry && (c.windup > 0 || threat === undefined))
        threat = Math.atan2(p.x - c.x, p.z - c.z);
      if (c.windup > 0) {
        c.windup = Math.max(0, c.windup - delta);
        if (!c.windup) {
          c.lunge = 0.27;
          if (!hurt) resolveBlow(p, c, d);
          if (c.hp <= fullHealth(c.species, c.elite) * 0.36) c.retreat = 2.8;
        }
        continue;
      }
      if (c.angry && d < move.reach - 0.42 && !geometry.obscured(p, c)) {
        c.angle = Math.atan2(p.x - c.x, p.z - c.z);
        if (c.bite <= 0 && nextTell <= 0) {
          c.locked = c.angle;
          c.windup = move.tell;
          c.bite = move.tell + move.rest;
          nextTell = move.tell + 1.05;
          play(move.cue, Math.sin(facing - c.angle));
        }
        continue;
      }
      const audible = trail.state.noise;
      const alarmed = !c.wolf && trail.state.rustle > 1.7 && d < 10;
      const visible =
        alarmed ||
        (d < sense * (concealed ? 2.45 : night ? 3.5 : 5) &&
          !geometry.obscured(c, p));
      const panicked =
        fleeing || (!c.wolf && (d < audible || visible || c.flee > 0) && !safe);
      if (!c.wolf && !safe && !panicked && noise > 0 && d < audible + 3) {
        c.angle = Math.atan2(p.x - c.x, p.z - c.z);
        c.moving = false;
        continue;
      }
      if (
        !panicked &&
        !c.angry &&
        !repel &&
        ["sleep", "graze", "drink", "feeding", "lookout", "lurking"].includes(
          c.idle || "",
        )
      )
        continue;
      const goal = c.angry || panicked ? p : (repel ?? c.goal ?? c.home);
      const home = goal === c.home;
      const yaw =
        home && distance(c, c.home) < 4
          ? Math.sin(c.home.x + c.stride * 0.19 + clock * 0.065) * 3
          : Math.atan2(goal.x - c.x, goal.z - c.z) +
            (panicked || repel || (!c.angry && c.avoid) ? Math.PI : 0);
      const pace = panicked
        ? c.wolf
          ? 2.45
          : 4.8
        : c.angry
          ? pattern === "sweep"
            ? 2.7
            : 3.5
          : repel
            ? 2
            : c.idle === "patrol" || c.idle === "tracking"
              ? 1.72
              : c.idle === "flee"
                ? 4
                : c.idle === "stalk"
                  ? 2.35
                  : c.idle === "herd"
                    ? 1.35
                    : 0.64;
      // A second hunter circles while the leader commits. Never start a parallel tell.
      const circling = c.angry && pursuing === 2 && d > 3;
      const flank = circling
        ? (nextTell > 0 ? 0.91 : 0.52) * c.sidestep
        : c.moon && c.angry && d > 3 && night
          ? 0.63 * Math.sin(clock * 2)
          : 0;
      // Try the preferred tangent first when following a rock or trunk.
      // Keep that handedness until another obstacle forces a change.
      if (c.rooted) continue;
      const stride = pace * delta * (c.chill ? 0.48 : 1);
      for (const offset of bearings) {
        const heading = yaw + flank + offset * c.sidestep;
        const vx = Math.sin(heading),
          vz = Math.cos(heading);
        const x = c.x + vx * stride,
          z = c.z + vz * stride;
        if (
          geometry.blocked(x, 0, z, true) ||
          geometry.blocked(x + vx * 0.29, 0, z + vz * 0.29, true)
        )
          continue;
        const y = w.floorAt(x, z);
        if (
          Math.abs(y - c.y) > 0.035 + stride * 0.94 ||
          y < w.surfaceAt(x, z) + 0.05 ||
          w.history.clear(x, z) ||
          w.formations.opening(x, z)
        )
          continue;
        if (offset < 0) c.sidestep *= -1;
        const turn = heading - c.angle;
        c.angle +=
          Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, delta * 12);
        c.x = x;
        c.z = z;
        c.y = y;
        c.moving = true;
        c.stride += delta * (4 + pace * 2);
        break;
      }
    }
    for (let k = arrows.length - 1; k >= 0; k--) {
      const a = arrows[k];
      a.life -= dt;
      const steps = Math.max(1, Math.ceil((dt * 28) / 0.16));
      const slice = dt / steps;
      for (let i = 0; i < steps; i++) {
        a.x += a.vx * slice;
        a.z += a.vz * slice;
        a.y += a.vy * slice - 2.6 * slice * slice;
        a.vy -= 5.2 * slice;
        if (geometry.impact(a.x, a.y, a.z)) {
          if (vault && a.returnable === "shellArrow") {
            const sentry = [...herd.values()]
              .filter(
                (c) =>
                  c.siteUnit &&
                  !c.keeper &&
                  !c.angry &&
                  !c.lure &&
                  distance(c, a) < 8,
              )
              .sort((b, c) => distance(b, a) - distance(c, a))[0];
            if (sentry) {
              sentry.lure = { x: a.x, y: a.y, z: a.z, left: 5 };
              notice("Shell chime · Sentry distracted");
            }
          }
          play("thud");
          a.life = 0;
          break;
        }
        let victim: Beast | undefined;
        for (const c of herd.values()) {
          if (!accessible(p, c)) continue;
          if (
            (c.x - a.x) ** 2 + (c.z - a.z) ** 2 + (c.y + 0.72 - a.y) ** 2 <
            0.82 ** 2
          ) {
            victim = c;
            break;
          }
        }
        if (victim) {
          const weakPoint =
            a.aimed &&
            Math.abs((victim.x - a.x) * a.vz - (victim.z - a.z) * a.vx) <
              0.26 * 28 &&
            Math.abs(a.y - victim.y - 0.82) < 0.27;
          if (weakPoint) play("pluck");
          const scale =
            a.element && !victim.keeper
              ? elemental(victim.species, a.element)
              : 1;
          if (a.element && scale >= 1)
            enchant(p, victim, a.element, !!a.charged);
          if (a.element && scale !== 1)
            notice((scale > 1 ? "Vulnerable · " : "Resists · ") + a.element);
          if (a.slow) victim.chill = 2.6;
          hit(
            victim,
            Math.round(a.damage * scale * (weakPoint ? 1.17 : 1)),
            a.kind,
            true,
            !!a.charged,
          );
          if (
            a.returnable &&
            victim.hp <= 0 &&
            w.hash(Math.floor(victim.x), Math.floor(victim.z)) < 0.56
          )
            give(l, { [a.returnable]: 1 });
          a.life = 0;
          break;
        }
      }
      if (a.life <= 0) arrows.splice(k, 1);
    }
  }
  return {
    step,
    enter,
    depths,
    obscured: geometry.obscured,
    signs: (events: typeof flares) => {
      flares = events;
    },
    impact: geometry.impact,
    companionBlock: (x: number, z: number) => geometry.blocked(x, 0, z, true),
    assist(c: Beast) {
      if (!herd.has(c.id) || !c.angry || !c.wolf) return;
      hit(c, 7, "blade", false);
    },
    strike,
    guard,
    dodge,
    revive,
    fieldMagic,
    iceFloor,
    ice,
    trail,
    falls,
    bursts,
    controls,
    watch,
    get impactPulse() {
      return impactPulse;
    },
    toggleLock(p?: Position) {
      if (locked && p && focus) {
        const choices = [...herd.values()]
          .filter(
            (c) =>
              c.wolf && distance(c, p) < 16 && !geometry.obscured(p, c, true),
          )
          .sort((a, b) => distance(a, p) - distance(b, p));
        const next = choices[choices.indexOf(focus) + 1];
        if (next) {
          focus = next;
          return;
        }
      }
      locked = !locked;
    },
    get focus() {
      return focus;
    },
    get locked() {
      return locked;
    },
    get threat() {
      return threat;
    },
    get combo() {
      return chain;
    },
    hazards: hazardsHere,
    patrol,
    get alert() {
      return alert;
    },
    get duration() {
      return swing;
    },
    get recoil() {
      return recoil;
    },
    get guarding() {
      return guarded;
    },
    get dodging() {
      return rolling;
    },
    get fatigue() {
      return fatigue;
    },
    get opening() {
      return opening;
    },
    get winding() {
      return !!pending;
    },
    herd,
    arrows,
    target,
    get cooldown() {
      return cooldown;
    },
    get hurt() {
      return hurt;
    },
  };
}
export type Encounters = ReturnType<typeof encounters>;
