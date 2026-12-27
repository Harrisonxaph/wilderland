import {
  distance,
  give,
  type Position,
  type Survival,
  type Item,
} from "./provisions.ts";
import type { World, Changes, NodeData } from "./world.ts";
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
  id === "bow" || id === "longbow";
export function creature(w: World, i: number, j: number): Beast | undefined {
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
      w.history.clear(x, z)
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
    };
  }
}
export function encounters(
  w: World,
  l: Survival,
  changes: Changes,
  notice: (msg: string) => void,
  save: () => void,
) {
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
        const c = herd.get(id) ?? creature(w, i, j);
        if (c && distance(c.home, p) < 43) next.push(c);
      }
    herd.clear();
    for (const c of next
      .sort((a, b) => distance(p, a) - distance(p, b))
      .slice(0, 9))
      herd.set(c.id, c);
  }
  function hit(c: Beast, damage: number) {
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
    let best: Beast | undefined,
      score = Infinity;
    for (const c of herd.values()) {
      const d = distance(c, p);
      if (d > (bow ? 24 : l.gear.weapon === "sword" ? 3.15 : 2.55)) continue;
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
      cost = bow ? 12 : weapon === "sword" ? 14 : 8;
    if (bow && !l.bag.arrow) {
      notice("Out of arrows · Open Fletching");
      return;
    }
    if (l.energy < cost) {
      notice("Catch your breath");
      return;
    }
    l.energy -= cost;
    cooldown = bow ? 0.76 : weapon === "sword" ? 0.59 : 0.39;
    const c = target(p, yaw, bow);
    const angle = c ? Math.atan2(p.x - c.x, p.z - c.z) : yaw;
    if (bow) {
      give(l, { arrow: -1 });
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
        life: 1.04,
        damage: weapon === "longbow" ? 44 : 26,
      });
    } else if (c) hit(c, weapon === "sword" ? 33 : 14);
    return angle;
  }
  function step(
    p: Position,
    dt: number,
    night: boolean,
    safe: boolean,
    nearby: NodeData[],
  ) {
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
      c.bite -= dt;
      c.flee -= dt;
      const fire = l.stations.fire;
      const repel = !!fire && distance(c, fire) < 5.4;
      c.angry =
        c.wolf &&
        !safe &&
        !repel &&
        Math.hypot(p.x, p.z) > 13 &&
        d < (c.angry ? 18 : night ? 12 : 8.6);
      c.moving = false;
      if (c.windup > 0) {
        c.windup = Math.max(0, c.windup - dt);
        if (!c.windup && c.angry && d < 2.1 && hurt === 0) {
          const damage =
            l.gear.coat === "mail" ? 7 : l.gear.coat === "coat" ? 10 : 14;
          l.hp = Math.max(0, l.hp - damage);
          hurt = 0.78;
          notice("Wolf bite · −" + damage);
        }
        continue;
      }
      if (c.angry && d < 1.6) {
        if (c.bite <= 0) {
          c.windup = 0.52;
          c.bite = 2.2;
        }
        continue;
      }
      const panicked = !c.wolf && (d < 5 || c.flee > 0) && !safe;
      const goal = c.angry || panicked ? p : repel ? fire! : c.home;
      const home = goal === c.home;
      const yaw =
        home && distance(c, c.home) < 4
          ? Math.sin(c.home.x + c.stride * 0.19) * 3
          : Math.atan2(goal.x - c.x, goal.z - c.z) +
            (panicked || repel ? Math.PI : 0);
      const turn = yaw - c.angle;
      c.angle +=
        Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 10);
      const pace = panicked ? 4.8 : c.angry ? 3.5 : repel ? 2 : 0.64;
      const x = c.x + Math.sin(c.angle) * dt * pace,
        z = c.z + Math.cos(c.angle) * dt * pace;
      const y = w.floorAt(x, z);
      if (
        Math.abs(y - c.y) > 0.38 ||
        y < w.surfaceAt(x, z) + 0.05 ||
        w.history.clear(x, z) ||
        w.formations.opening(x, z) ||
        nearby.some(
          (n) =>
            !changes[n.id] &&
            (x - n.x) ** 2 + (z - n.z) ** 2 <
              (0.34 + n.s * (n.tree ? 0.18 : 0.7)) ** 2,
        )
      ) {
        c.angle += 1.2;
        continue;
      }
      Object.assign(c, { x, y, z, moving: true });
      c.stride += dt * (4 + pace * 2);
    }
    for (let k = arrows.length - 1; k >= 0; k--) {
      const a = arrows[k];
      a.life -= dt;
      for (let i = 0; i < 4; i++) {
        a.x += (a.vx * dt) / 4;
        a.z += (a.vz * dt) / 4;
        a.y += (a.vy * dt) / 4;
        a.vy -= (5.2 * dt) / 4;
        if (
          a.y < w.floorAt(a.x, a.z) ||
          nearby.some(
            (n) =>
              !changes[n.id] &&
              a.y < n.y + (n.tree ? 3.8 : n.s * 0.82) &&
              (a.x - n.x) ** 2 + (a.z - n.z) ** 2 <
                (n.s * (n.tree ? 0.15 : 0.59)) ** 2,
          )
        ) {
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
