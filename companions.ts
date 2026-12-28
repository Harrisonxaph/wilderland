import type { World } from "./world.ts";
import type { Point } from "./depth.ts";
import type { Beast } from "./encounters.ts";
import {
  give,
  items,
  type Survival,
  type Item,
  type Position,
} from "./provisions.ts";
import { range } from "./marine.ts";
import { local } from "./settlement.ts";

export const pets = ["hound", "horse", "ewe"] as const;
export type Pet = (typeof pets)[number];
export type Order = "follow" | "stay" | "home" | "defend" | "passive" | "ride";
export type Friend = Position & {
  kind: Pet;
  name: string;
  hp: number;
  food: number;
  home: Position;
  order: Order;
  yaw: number;
  recovery: number;
  wool: number;
};
export type Stable = Partial<Record<Pet, Friend>>;
const foods: Record<Pet, Item[]> = {
  hound: ["meat", "roast", "grilled", "fish"],
  horse: ["apple", "root", "berry"],
  ewe: ["berry", "apple", "leaf"],
};
export const names = {
  hound: "Ash hound",
  horse: "Dun horse",
  ewe: "Hill ewe",
};
export const active = (l: Survival) =>
  Object.values(l.stable ?? {}).find(
    (f) => f.order !== "stay" && f.order !== "home",
  );
export function validStable(l: Survival) {
  const s = l.stable;
  if (s === undefined) return true;
  if (!s || typeof s !== "object" || Array.isArray(s)) return false;
  let n = 0;
  return Object.entries(s).every(
    ([id, f]) =>
      f &&
      pets.includes(f.kind) &&
      f.kind === id &&
      typeof f.name === "string" &&
      f.name.length > 0 &&
      f.name.length <= 24 &&
      f.home &&
      [f.home.x, f.home.y, f.home.z, f.x, f.z, f.y, f.yaw].every(
        (v) => Number.isFinite(v) && Math.abs(v) < 1e7,
      ) &&
      [f.hp, f.food, f.recovery, f.wool].every(
        (v) => Number.isFinite(v) && v >= 0 && v <= 180,
      ) &&
      f.hp <= 100 &&
      f.food <= 100 &&
      (["home", "stay"].includes(f.order) ||
        ((["follow", "defend", "passive"].includes(f.order) ||
          (f.order === "ride" && id === "horse")) &&
          ++n === 1)),
  );
}
export function pasture(
  w: World,
  p: Point,
  clear: (x: number, z: number) => boolean,
) {
  const out: (Position & { kind: Pet })[] = [];
  const a = Math.floor(p.x / 46),
    b = Math.floor(p.z / 46);
  for (let i = a - 1; i <= a + 1; i++)
    for (let j = b - 1; j <= b + 1; j++) {
      const kind = pets[(((i + 2 * j) % 3) + 3) % 3];
      for (let k = 0; k < 6; k++) {
        const x = i * 46 + 4 + 38 * w.hash(i + 39 * k, j + 51),
          z = j * 46 + 4 + 38 * w.hash(i - 331, j + k * 7);
        const y = w.floorAt(x, z);
        if (
          y < w.surfaceAt(x, z) + 0.13 ||
          Math.abs(y - w.floorAt(x + 1, z)) > 0.6 ||
          w.history.clear(x, z) ||
          !clear(x, z)
        )
          continue;
        if (range(p, { x, z }) < 35) out.push({ kind, x, y, z });
        break;
      }
    }
  return out.sort((a, b) => range(a, p) - range(b, p)).slice(0, 4);
}
export function friends(
  w: World,
  l: Survival,
  p: Position,
  blocked: (x: number, z: number) => boolean,
) {
  let timer = 0,
    stuck = 0,
    bite = 0,
    injury = 0,
    previous = Infinity,
    search = 0;
  let wild: ReturnType<typeof pasture> = [];
  function viable(x: number, z: number) {
    return (
      w.floorAt(x, z) >= w.surfaceAt(x, z) - 0.12 &&
      !w.history.clear(x, z) &&
      !blocked(x, z)
    );
  }
  function place(f: Friend, goal: Point) {
    for (let i = 0; i < 24; i++) {
      const x = goal.x + (1.6 + i * 0.14) * Math.cos(i * 2.4),
        z = goal.z + (1.6 + i * 0.14) * Math.sin(i * 2.4);
      if (viable(x, z)) {
        Object.assign(f, { x, z, y: w.floorAt(x, z) });
        return true;
      }
    }
    return false;
  }
  function home(f: Friend) {
    f.order = "home";
    if (!place(f, f.home))
      Object.assign(f, {
        x: f.home.x,
        z: f.home.z,
        y: w.floorAt(f.home.x, f.home.z),
      });
  }
  function order(f: Friend, cmd: Order) {
    if (cmd === "home") {
      home(f);
      return "Returned home";
    }
    if (cmd === "stay") {
      if (w.floorAt(f.x, f.z) < w.surfaceAt(f.x, f.z) - 0.12)
        return "Choose dry land or send home";
      f.order = cmd;
      return "Waiting here";
    }
    if (f.recovery > 0 || !f.hp) return "Resting · Feed to recover";
    if (
      cmd === "ride" &&
      (f.kind !== "horse" || range(f, p) > 3 || !f.food || !viable(p.x, p.z))
    )
      return "Bring a fed horse close on clear ground";
    const old = active(l);
    if (old && old !== f) home(old);
    f.order = cmd;
    stuck = 0;
    previous = Infinity;
    if (cmd !== "ride" && range(f, p) > 8) place(f, p);
    return f.name + " · " + cmd;
  }
  function feed(kind: Pet) {
    const f = l.stable?.[kind] ?? wild.find((a) => a.kind === kind);
    if (!f || range(p, f) > 4.6) return "Approach within four paces";
    const food = foods[kind].find((id) => l.bag[id]);
    if (!food)
      return "Offer " + foods[kind].map((id) => items[id].name).join(" or ");
    const pet = l.stable?.[kind];
    if (!pet) {
      const friend: Friend = {
        kind,
        x: f.x,
        y: f.y,
        z: f.z,
        home: { x: f.x, y: f.y, z: f.z },
        order: "stay",
        hp: 100,
        food: 100,
        recovery: 0,
        name: names[kind],
        yaw: 0,
        wool: 0,
      };
      (l.stable ??= {})[kind] = friend;
      give(l, { [food]: -1 });
      return order(friend, "follow");
    }
    if (pet.food >= 100 && pet.hp >= 100 && !(kind === "ewe" && pet.wool <= 0))
      return "Already content";
    give(l, { [food]: -1 });
    pet.food = Math.min(100, pet.food + 46);
    pet.hp = Math.min(100, pet.hp + 38);
    pet.recovery = 0;
    if (kind === "ewe" && pet.wool <= 0) {
      const pen = local(l.home, f.x, f.z).some(
        (q) => q.kind === "pen" && range(f, q) < 6,
      );
      pet.wool = 120;
      give(l, { fiber: pen ? 4 : 2 });
      return "Collected fleece";
    }
    return "Fed " + pet.name;
  }
  function tick(
    dt: number,
    yaw: number,
    inside: boolean,
    ship: boolean,
    herd: Iterable<Beast>,
    strike: (c: Beast) => void,
  ) {
    let f = active(l);
    if (f && !l.hp) {
      home(f);
      f = undefined;
    }
    if (f?.order === "ride") {
      if (inside || ship || p.y < -0.45 || !f.food) f.order = "follow";
      else Object.assign(f, { x: p.x, z: p.z, y: p.y, yaw: yaw + Math.PI });
    }
    if (ship && f) {
      const side = f.kind === "horse" ? -0.46 : 0.45,
        stern = f.kind === "horse" ? 0.16 : 0.33;
      Object.assign(f, {
        x: p.x + Math.sin(yaw) * stern + Math.cos(yaw) * side,
        z: p.z + Math.cos(yaw) * stern - Math.sin(yaw) * side,
        y: p.y,
        yaw: yaw + Math.PI,
      });
    }
    timer += dt;
    if (timer < 0.1) return;
    const t = Math.min(0.2, timer);
    timer = 0;
    search -= t;
    bite -= t;
    injury -= t;
    if (search <= 0 && !inside) {
      search = 0.85;
      wild = pasture(w, p, (x, z) => !blocked(x, z));
    }
    for (const a of Object.values(l.stable ?? {})) {
      a.wool = Math.max(0, a.wool - t);
      if (a.recovery > 0) {
        a.recovery = Math.max(0, a.recovery - t);
        if (!a.recovery) a.hp = 50;
      } else if (a !== f && a.food > 0) a.hp = Math.min(100, a.hp + t * 0.8);
    }
    if (!f || inside) return;
    f.food = Math.max(0, f.food - t * (f.order === "ride" ? 0.13 : 0.055));
    if (ship) return;
    if (f.order === "ride") return;
    let enemy: Beast | undefined;
    if (f.order === "defend" && f.food && f.kind !== "ewe")
      for (const c of herd) {
        if (
          c.angry &&
          c.wolf &&
          c.hp > 0 &&
          range(p, c) < 7 &&
          (!enemy || range(f, c) < range(f, enemy))
        )
          enemy = c;
      }
    const goal = enemy ?? p,
      d = range(f, goal);
    if (enemy && d < 1.94) {
      if (enemy.windup > 0 && enemy.windup <= 0.23 && injury <= 0) {
        injury = 1.1;
        f.hp = Math.max(0, f.hp - (enemy.keeper ? 45 : 20));
        if (!f.hp) {
          f.recovery = 45;
          home(f);
          return;
        }
      }
      if (bite <= 0) {
        bite = 1.7;
        strike(enemy);
      }
      return;
    }
    if (d < 1.72) {
      previous = Infinity;
      stuck = 0;
      return;
    }
    if (d >= previous - 0.04) stuck += t;
    else stuck = Math.max(0, stuck - t * 0.4);
    previous = d;
    if (d > 22 || stuck > 3) {
      if (place(f, p)) stuck = 0;
      return;
    }
    const a = Math.atan2(goal.x - f.x, goal.z - f.z);
    const speed = t * Math.min(7.3, d * 1.9);
    for (const da of [0, 0.56, -0.56, 1.1, -1.1, 1.69, -1.69]) {
      const x = f.x + Math.sin(a + da) * speed,
        z = f.z + Math.cos(a + da) * speed,
        y = w.floorAt(x, z);
      if (
        !viable(x, z) ||
        Math.abs(y - f.y) > 0.86 ||
        blocked((f.x + x) / 2, (f.z + z) / 2)
      )
        continue;
      Object.assign(f, { x, z, y, yaw: a + da });
      break;
    }
  }
  return {
    order,
    feed,
    tick,
    home,
    get wild() {
      return wild.filter((a) => !l.stable?.[a.kind]);
    },
    get riding() {
      return active(l)?.order === "ride";
    },
  };
}
