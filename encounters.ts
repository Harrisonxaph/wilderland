import { bowStats, quiver, wear } from "./equipment.ts";
import { local as settlementPieces } from "./settlement.ts";
import { obstacles } from "./obstacles.ts";
import type { Cue } from "./ambience.ts";
import {
  distance,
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
  wolf: boolean;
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
};
export const maximum = (wolf: boolean) => (wolf ? 52 : 24);
export type Arrow = Position & {
  vx: number;
  vy: number;
  vz: number;
  life: number;
  damage: number;
};
export const ranged = (id: Item | undefined) =>
  id === "bow" || id === "longbow" || id === "recurve";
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
    return {
      x,
      z,
      y,
      home: { x, z, y },
      id: "game:" + i + "," + j,
      wolf,
      angle: 0,
      stride: 0,
      hp: maximum(wolf),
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
  play: (cue: Cue) => void = () => {},
) {
  const geometry = obstacles(w, l, changes);
  const herd = new Map<string, Beast>(),
    arrows: Arrow[] = [];
  let tick = 0,
    cooldown = 0,
    hurt = 0;
  function load(p: Position) {
    const next: Beast[] = [];
    const a = Math.floor(p.x / 22),
      b = Math.floor(p.z / 22);
    for (let i = a - 2; i <= a + 2; i++)
      for (let j = b - 2; j <= b + 2; j++) {
        const id = "game:" + i + "," + j;
        if (changes[id]) continue;
        const resident = herd.get(id);
        const c =
          resident &&
          !geometry.blocked(resident.x, resident.y, resident.z, true)
            ? resident
            : creature(w, i, j, geometry.blocked);
        // Regrowth or a newly placed station can force a different home.
        // Moving the animal must not restore its health.
        if (c && resident && c !== resident) c.hp = resident.hp;
        if (c && distance(c.home, p) < 43) next.push(c);
      }
    herd.clear();
    for (const c of next
      .sort((a, b) => distance(p, a) - distance(p, b))
      .slice(0, 9))
      herd.set(c.id, c);
  }
  function hit(c: Beast, damage: number) {
    play("hit");
    c.hp -= damage;
    c.flash = 0.21;
    c.flee = 5;
    c.angry = c.wolf;
    if (c.hp > 0) {
      notice((c.wolf ? "Wolf" : "Stag") + " · −" + damage);
      return;
    }
    changes[c.id] = Date.now() + 240000;
    herd.delete(c.id);
    give(l, { hide: 1, meat: c.wolf ? 1 : 2 });
    save();
    notice("Hide +1 · Game meat +" + (c.wolf ? 1 : 2));
  }
  function target(p: Position, yaw: number, bow: boolean) {
    const reach = bow
      ? bowStats(l.gear.weapon, quiver(l)).range
      : l.gear.weapon === "sword"
        ? 3.15
        : 2.55;
    let best: Beast | undefined,
      score = Infinity;
    for (const c of herd.values()) {
      const d = distance(c, p);
      if (d > reach) continue;
      const dot =
        ((p.x - c.x) * Math.sin(yaw) + (p.z - c.z) * Math.cos(yaw)) /
        Math.max(0.001, Math.hypot(c.x - p.x, c.z - p.z));
      if (bow && dot < 0.8 && d > 3) continue;
      const priority =
        d * (bow ? 1 + 3 * (1 - dot) : 1) + (c.wolf && c.angry ? -2 : 0);
      if (priority < score) {
        score = priority;
        best = c;
      }
    }
    return best;
  }
  function strike(p: Position, yaw: number) {
    if (cooldown > 0) return;
    const weapon = l.gear.weapon,
      bow = ranged(weapon),
      ammo = quiver(l),
      stats = bowStats(weapon, ammo),
      cost = bow ? stats.energy : weapon === "sword" ? 14 : 8;
    if (bow && !ammo) {
      notice("Out of arrows · Open Fletching");
      return;
    }
    if (l.energy < cost) {
      notice("Catch your breath");
      return;
    }
    const c = target(p, yaw, bow);
    if (c && geometry.obscured(p, c, bow)) {
      notice(
        bow ? "Shot blocked · Move sideways" : "Out of reach · Clear the path",
      );
      return;
    }
    play(bow ? "bow" : "swipe");
    l.energy -= cost;
    cooldown = bow ? stats.delay : weapon === "sword" ? 0.59 : 0.39;
    const angle = c ? Math.atan2(p.x - c.x, p.z - c.z) : yaw;
    if (bow) {
      give(l, { [ammo!]: -1 });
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
        life: (stats.range + 0.2) / 28,
        damage: stats.damage,
      });
    } else if (c) {
      const worn = wear(l, weapon);
      hit(c, weapon === "sword" ? 33 : 14);
      if (worn) notice("Sword worn · Repair at a forge");
    }
    return angle;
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
  ) {
    geometry.index(nearby);
    tick -= dt;
    cooldown = Math.max(0, cooldown - dt);
    hurt = Math.max(0, hurt - dt);
    if (tick <= 0) {
      load(p);
      tick = 1.75;
    }
    for (const c of herd.values()) {
      const d = distance(c, p);
      c.flash = Math.max(0, c.flash - dt);
      c.lunge = Math.max(0, c.lunge - dt);
      // Passive distant animals do not need a path update every frame.
      c.drift += dt;
      if (d > 25 && !c.angry && c.drift < 0.1) continue;
      const delta = Math.min(0.14, c.drift);
      c.drift = 0;
      c.bite -= delta;
      c.flee -= delta;
      const portable = l.stations.fire;
      const repel =
        portable && distance(c, portable) < 5.4
          ? portable
          : settlementPieces(l.home, c.x, c.z).find(
              (q) =>
                (q.kind === "fire" || q.kind === "hearth") &&
                distance(c, q) < 5.4,
            );
      c.angry =
        c.wolf &&
        !safe &&
        !repel &&
        Math.hypot(p.x, p.z) > 13 &&
        d < (c.angry ? 18 : night ? 12 : 8.6);
      c.moving = false;
      if (c.windup > 0) {
        c.windup = Math.max(0, c.windup - dt);
        if (!c.windup && c.angry) c.lunge = 0.27;
        if (
          !c.windup &&
          c.angry &&
          d < 2.1 &&
          hurt === 0 &&
          !geometry.obscured(p, c)
        ) {
          play("bite");
          const damage =
            (l.gear.coat === "mail"
              ? 7
              : l.gear.coat === "scale"
                ? 9
                : l.gear.coat === "coat"
                  ? 10
                  : 14) - (l.effects?.guard ? 4 : 0);
          const worn = wear(l, l.gear.coat);
          l.hp = Math.max(0, l.hp - damage);
          hurt = 0.78;
          notice("Wolf bite · −" + damage + (worn ? " · Armour worn" : ""));
        }
        continue;
      }
      if (c.angry && d < 1.6 && !geometry.obscured(p, c)) {
        c.angle = Math.atan2(p.x - c.x, p.z - c.z);
        if (c.bite <= 0) {
          c.windup = 0.52;
          c.bite = 2.2;
        }
        continue;
      }
      const audible = noise * (concealed ? 0.77 : 1);
      const visible =
        d < (concealed ? 2.45 : night ? 3.5 : 5) && !geometry.obscured(c, p);
      const panicked =
        !c.wolf && (d < audible || visible || c.flee > 0) && !safe;
      if (!c.wolf && !safe && !panicked && noise > 0 && d < audible + 3) {
        c.angle = Math.atan2(p.x - c.x, p.z - c.z);
        c.moving = false;
        continue;
      }
      const goal = c.angry || panicked ? p : (repel ?? c.home);
      const home = goal === c.home;
      const yaw =
        home && distance(c, c.home) < 4
          ? Math.sin(c.home.x + c.stride * 0.19 + clock * 0.065) * 3
          : Math.atan2(goal.x - c.x, goal.z - c.z) +
            (panicked || repel ? Math.PI : 0);
      const pace = panicked ? 4.8 : c.angry ? 3.5 : repel ? 2 : 0.64;
      // Try the preferred tangent first when following a rock or trunk.
      // Keep that handedness until another obstacle forces a change.
      const stride = pace * delta;
      for (const offset of bearings) {
        const heading = yaw + offset * c.sidestep;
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
          play("thud");
          a.life = 0;
          break;
        }
        let victim: Beast | undefined;
        for (const c of herd.values())
          if (
            (c.x - a.x) ** 2 + (c.z - a.z) ** 2 + (c.y + 0.72 - a.y) ** 2 <
            0.82 ** 2
          ) {
            victim = c;
            break;
          }
        if (victim) {
          hit(victim, a.damage);
          a.life = 0;
          break;
        }
      }
      if (a.life <= 0) arrows.splice(k, 1);
    }
  }
  return {
    step,
    obscured: geometry.obscured,
    impact: geometry.impact,
    strike,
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
