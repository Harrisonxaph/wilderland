import {
  items,
  info,
  give,
  type Survival,
  type Item,
  type Stacks,
} from "./provisions.ts";
import type { World } from "./world.ts";
import type { Point } from "./depth.ts";
import { local, transferable } from "./settlement.ts";

export const ships = {
  raft: { hp: 45, slots: 12, speed: 4.7, turn: 3.7 },
  boat: { hp: 80, slots: 32, speed: 7.2, turn: 2.75 },
  cutter: { hp: 120, slots: 64, speed: 5.3, turn: 1.55 },
};
export type Ship = keyof typeof ships;
export const kinds = Object.keys(ships) as Ship[];
export type Hull = Point & {
  hp: number;
  yaw: number;
  hold: Stacks;
  state: "packed" | "anchored" | "moored" | "underway";
  reef?: boolean;
  wear?: number; // weighted metres accumulated towards the next point of damage
  cool?: number; // active seconds of collision grace
};
export type Fleet = Partial<Record<Ship, Hull>>;
export function validFleet(l: Survival) {
  if (l.fleet === undefined) return true;
  if (!l.fleet || Array.isArray(l.fleet) || typeof l.fleet !== "object")
    return false;
  return Object.entries(l.fleet).every(([key, h]) => {
    const k = key as Ship;
    return (
      kinds.includes(k) &&
      l.bag[k] === 1 &&
      h &&
      [h.x, h.z, h.yaw].every((v) => Number.isFinite(v) && Math.abs(v) < 1e7) &&
      Number.isInteger(h.hp) &&
      h.hp >= 0 &&
      h.hp <= ships[k].hp &&
      (h.wear === undefined ||
        (Number.isFinite(h.wear) && h.wear >= 0 && h.wear < 90)) &&
      (h.cool === undefined ||
        (Number.isFinite(h.cool) && h.cool >= 0 && h.cool <= 2)) &&
      ["packed", "anchored", "moored", "underway"].includes(h.state) &&
      (h.reef === undefined || typeof h.reef === "boolean") &&
      h.hold &&
      typeof h.hold === "object" &&
      !Array.isArray(h.hold) &&
      Object.entries(h.hold).every(
        ([id, n]) =>
          Object.hasOwn(items, id) &&
          transferable(id as Item) &&
          Number.isSafeInteger(n) &&
          n > 0,
      ) &&
      load(h) <= ships[k].slots
    );
  });
}
export const load = (h: Hull) =>
  Object.values(h.hold).reduce((a, n) => a + n, 0);
export const range = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
export function hold(l: Survival, k: Ship, id: Item, n: number, p: Point) {
  const h = l.fleet?.[k];
  if (
    !h ||
    range(p, h) > 4 ||
    h.state === "packed" ||
    !transferable(id) ||
    !Number.isSafeInteger(n) ||
    !n
  )
    return false;
  const qty = (h.hold[id] ?? 0) + n,
    bag = (l.bag[id] ?? 0) - n;
  if (
    !Number.isSafeInteger(bag) ||
    bag < 0 ||
    qty < 0 ||
    load(h) + n > ships[k].slots
  )
    return false;
  if (qty) h.hold[id] = qty;
  else delete h.hold[id];
  give(l, { [id]: -n });
  return true;
}
export function berth(l: Survival, k: Ship) {
  if (!l.bag[k]) return;
  return ((l.fleet ??= {})[k] ??= {
    x: 0,
    z: 0,
    yaw: 0,
    hp: ships[k].hp,
    state: "packed",
    hold: {},
  });
}
export function wind(w: World, time: number) {
  const a = time / 3,
    i = Math.floor(a),
    f = a - i;
  // Interpolate across north without swinging the sail through a headwind.
  const start = w.hash(i, 951),
    delta = w.hash(i + 1, 951) - start;
  return 2 * Math.PI * ((1 + start + (delta - Math.round(delta)) * f) % 1);
}
export function navigation(w: World, l: Survival, p: Point) {
  let speed = 0,
    aboard: Ship | undefined;
  function afloat(x: number, z: number) {
    return w.floorAt(x, z) < -1 && w.surfaceAt(x, z) < 0.2;
  }
  function leave() {
    if (aboard) {
      const h = berth(l, aboard);
      if (h && h.state === "underway") h.state = "anchored";
    }
    aboard = undefined;
    delete l.gear.vessel;
    speed = 0;
  }
  function board(k: Ship, yaw: number, recall = false) {
    const h = berth(l, k);
    if (!h || !l.hp) return false;
    if (h.state !== "packed" && !recall && range(p, h) > 4) return false;
    if (h.state === "packed" || recall) {
      if (!afloat(p.x, p.z)) return false;
      Object.assign(h, { x: p.x, z: p.z, yaw });
    } else {
      if (!afloat(h.x, h.z)) return false;
      p.x = h.x;
      p.z = h.z;
    }
    if (aboard && aboard !== k) leave();
    l.gear.vessel = aboard = k;
    h.state = "underway";
    speed = 0;
    return true;
  }
  function command(k: Ship, act: string) {
    const h = berth(l, k);
    if (!h) return false;
    if (act === "recover") {
      if (aboard === k) leave();
      // A stranded hull can always be hauled back. Cargo stays sealed until launch.
      h.state = "packed";
      if (l.gear.vessel === k) delete l.gear.vessel;
      return true;
    }
    if (h.state !== "packed" && range(p, h) > 4) return false;
    if (act === "repair" && h.hp < ships[k].hp && l.bag.log) {
      give(l, { log: -1 });
      h.hp = Math.min(h.hp + 35, ships[k].hp);
      return true;
    }
    if (aboard !== k) return false;
    if (
      act === "moored" &&
      !local(l.home, p.x, p.z).some((t) => t.kind === "dock" && range(t, p) < 5)
    )
      return false;
    if (act === "leave") leave();
    else if (act === "reef") h.reef = !h.reef;
    else if (act === "anchored" || act === "moored" || act === "underway") {
      speed = 0;
      h.state = act;
      if (act === "moored") leave();
    } else return false;
    return true;
  }
  function step(
    dx: number,
    dz: number,
    yaw: number,
    dt: number,
    time: number,
    rain: number,
    disabled = false,
  ) {
    const k = l.gear.vessel as Ship | undefined;
    if (aboard && k !== aboard) {
      const old = berth(l, aboard);
      if (old?.state === "underway") old.state = "anchored";
      aboard = undefined;
      speed = 0;
    }
    if (!k || disabled || !l.hp || !afloat(p.x, p.z)) {
      if (aboard) leave();
      return false;
    }
    const h = berth(l, k);
    if (!h) return false;
    if (!aboard) {
      if (h.state === "packed") board(k, yaw);
      else if (range(h, p) < 1) aboard = k;
      else return false;
    }
    if (h.state !== "underway") return true;
    const spec = ships[k],
      input = Math.min(1, Math.hypot(dx, dz));
    const turn = Math.atan2(-dx, -dz) - h.yaw;
    if (input)
      h.yaw +=
        Math.min(1, dt * spec.turn) *
        Math.atan2(Math.sin(turn), Math.cos(turn));
    const canvas = k === "cutter" && !h.reef;
    const push = canvas
      ? (1 + Math.cos(h.yaw - wind(w, time))) * 3.3 * (1 + rain * 0.3)
      : 0;
    const goal =
      input *
      (h.hp ? (spec.speed + push) * (1 - (0.12 * load(h)) / spec.slots) : 1.8);
    speed += (goal - speed) * Math.min(1, dt * (input ? 2.6 : 5));
    const x = p.x - Math.sin(h.yaw) * speed * dt,
      z = p.z - Math.cos(h.yaw) * speed * dt;
    h.cool = Math.max(0, (h.cool ?? 0) - dt);
    if (
      !afloat(x, z) ||
      local(l.home, x, z).some(
        (a) => a.kind === "dock" && range(a, { x, z }) < 1.45,
      )
    ) {
      if (speed > 3.6 && !h.cool) {
        h.hp = Math.max(0, h.hp - 6);
        h.cool = 2;
      }
      speed = 0;
    } else {
      p.x = h.x = x;
      p.z = h.z = z;
    }
    const wear = (h.wear ?? 0) + speed * dt * (1 + rain * (canvas ? 4 : 1));
    h.hp = Math.max(0, h.hp - Math.floor(wear / 90));
    h.wear = wear % 90;
    return true;
  }
  return {
    board,
    leave,
    step,
    command,
    get active() {
      return aboard;
    },
    get hull() {
      return aboard && l.fleet?.[aboard];
    },
    get speed() {
      return speed;
    },
  };
}
