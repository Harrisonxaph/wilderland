import {
  distance,
  give,
  items,
  type Position,
  type Survival,
  type Item,
} from "./provisions.ts";
import { affinity, beasts, type Shape, type Species } from "./bestiary.ts";
import type { World } from "./world.ts";
import type { Beast } from "./encounters.ts";
export const parts: Record<Shape, Item> = {
  hart: "horn",
  hare: "fur",
  boar: "tusk",
  lynx: "claw",
  ram: "horn",
  wolf: "tooth",
  crab: "scutes",
  drake: "venom",
};
type Sign = Position & {
  type:
    | "snare"
    | "bait"
    | "call"
    | "carcass"
    | "spoor"
    | "antler"
    | "nest"
    | "den"
    | "blood"
    | "scrape"
    | "grazing";
  ttl: number;
  angle: number;
  species?: Species;
  key?: string;
  until?: number;
};
export function hunt(
  w: World,
  l: Survival,
  changes: Record<string, number> = {},
) {
  const signs: Sign[] = [];
  for (const t of l.snares ?? [])
    if (t.until > Date.now())
      signs.push({ ...t, type: "snare", angle: 0, ttl: Infinity });
  for (const t of l.carcasses ?? [])
    if (t.until > Date.now())
      signs.push({ ...t, type: "carcass", ttl: (t.until - Date.now()) / 1000 });
  function remember() {
    const bodies = signs
      .filter((t) => t.type === "carcass")
      .map(({ x, y, z, until, species, angle }) => ({
        x,
        y,
        z,
        until: until!,
        species: species!,
        angle,
      }));
    if (bodies.length) l.carcasses = bodies;
    else delete l.carcasses;
    const snares = signs
      .filter((t) => t.type === "snare")
      .map(({ x, y, z, until }) => ({ x, y, z, until: until! }));
    if (snares.length) l.snares = snares;
    else delete l.snares;
  }
  remember();
  const visits = new Set<string>();
  const state = {
    rain: 0,
    season: "Spring",
    zoom: false,
    wind: 0,
    noise: 0,
    cover: false,
    rustle: 0,
  };
  // Advance the sentry route on simulation time. Leaving Safari or
  // pausing the game must not rotate its patrol behind the player.
  let timer = 0,
    patrolTime = 0;
  function add(p: Position, type: Sign["type"], ttl: number, c?: Beast) {
    if (signs.length >= 60) {
      const at = signs.findIndex(
        (t) => t.type !== "snare" && t.type !== "carcass",
      );
      if (at < 0) return;
      signs.splice(at, 1);
    }
    const key =
      c && (type === "nest" || type === "antler") ? "sign:" + c.id : undefined;
    if (key && changes[key]) return;
    signs.push({
      x: p.x,
      y: p.y,
      z: p.z,
      ttl,
      type,
      key,
      until:
        type === "snare"
          ? Date.now() + 180000
          : type === "carcass"
            ? Date.now() + 90000
            : undefined,
      angle: c?.angle || 0,
      species: c?.species,
    });
  }
  function remains(c: Beast) {
    if ((l.carcasses?.length ?? 0) >= 12)
      signs.splice(
        signs.findIndex((t) => t.type === "carcass"),
        1,
      );
    add(c, "carcass", 90, c);
    remember();
  }
  function action(p: Position, cmd: string) {
    if (cmd === "scope") {
      if (!l.gear.optic) return "Equip a far glass";
      state.zoom = !state.zoom;
      return state.zoom ? "Glass raised" : "Glass lowered";
    }
    if (cmd === "read") {
      const t = signs
        .filter(
          (s) => (!s.until || s.until > Date.now()) && distance(s, p) <= 3.8,
        )
        .sort(
          (a, b) =>
            Number(b.type === "carcass") - Number(a.type === "carcass") ||
            distance(p, a) - distance(p, b),
        )[0];
      if (!t) return "No marks within four paces";
      const who = t.species ? beasts[t.species].name : "";
      if (t.type === "carcass" && t.species) {
        const part = parts[beasts[t.species].form],
          fine = !!l.gear.blade;
        give(l, {
          bone: 1,
          sinew: 1,
          [part]: fine ? 2 : 1,
          ...(fine ? { hide: 1 } : {}),
        });
        signs.splice(signs.indexOf(t), 1);
        remember();
        return (
          who +
          " · Bone, sinew, " +
          items[part].name +
          (fine ? " ×2 and hide" : "")
        );
      }
      if (t.type === "antler" || t.type === "nest" || t.type === "snare") {
        const id =
          t.type === "antler"
            ? "horn"
            : t.type === "nest"
              ? "feather"
              : "snare";
        give(l, { [id]: 1 });
        signs.splice(signs.indexOf(t), 1);
        if (t.key) changes[t.key] = Date.now() + 600000;
        remember();
        return items[id].name;
      }
      return (
        who +
        " · " +
        t.type +
        (t.type === "spoor" ? " · " + (t.ttl > 16 ? "fresh" : "fading") : "") +
        (t.species && affinity[t.species]
          ? " · Weak to " +
            affinity[t.species]![0] +
            " · Resists " +
            affinity[t.species]![1]
          : "")
      );
    }
    if (cmd !== "call" && cmd !== "bait" && cmd !== "snare")
      return "Choose a field tool";
    if (signs.filter((s) => s.type === cmd).length >= 2)
      return "Two already active";
    if (cmd === "call" ? !l.gear.call : !l.bag[cmd])
      return cmd === "call" ? "Equip a reed call" : "Need " + items[cmd].name;
    if (cmd !== "call") give(l, { [cmd]: -1 });
    add(p, cmd, cmd === "snare" ? 180 : cmd === "bait" ? 65 : 14);
    remember();
    return cmd + " active";
  }
  function cycle(
    herd: Map<string, Beast>,
    p: Position,
    clock: number,
    dt: number,
    night: boolean,
    noise: number,
    cover: boolean,
    stance: number,
  ) {
    patrolTime += dt;
    state.wind = Math.sin(clock * 0.019) * 3 + Math.PI / 2;
    state.cover = cover;
    state.noise =
      noise *
      (stance === 2 ? 0.43 : stance === 1 ? 1.45 : 1) *
      (l.gear.coat === "mail" ? 1.35 : 1) *
      (l.gear.cloak === "mantle" ? 0.73 : 1) *
      (cover ? 0.76 : 1);
    state.rustle = Math.max(0, state.rustle - dt);
    if (!l.gear.optic || stance === 1) state.zoom = false;
    for (let i = signs.length - 1; i >= 0; i--)
      if (
        signs[i].until !== undefined
          ? signs[i].until! <= Date.now()
          : (signs[i].ttl -= dt) <= 0 || distance(signs[i], p) > 65
      ) {
        signs.splice(i, 1);
        remember();
      }
    if ((timer -= dt) > 0) return;
    timer = 0.55;
    for (const c of herd.values()) {
      if (c.siteUnit) continue;
      const type = beasts[c.species];
      if (!visits.has(c.id)) {
        visits.add(c.id);
        if (visits.size > 180) visits.delete(visits.values().next().value!);
        const r = w.hash(Math.floor(c.home.x), Math.floor(c.home.z));
        c.young = !c.wolf && r < 0.25;
        if (r < 0.52)
          add(
            c.home,
            c.wolf
              ? "den"
              : r < 0.18
                ? "nest"
                : type.form === "hart"
                  ? "antler"
                  : "grazing",
            220,
            c,
          );
      }
      if (
        c.moving &&
        distance(c, p) < 23 &&
        signs.filter((t) => t.type === "spoor" || t.type === "scrape").length <
          34
      )
        add(
          c,
          c.hp < type.hp * 0.6 ? "blood" : c.wolf ? "scrape" : "spoor",
          c.hp < type.hp * 0.6 ? 42 : 24,
          c,
        );
      if (
        !c.wolf &&
        c.flee <= 0 &&
        distance(c, p) < state.noise &&
        state.rustle === 0
      )
        state.rustle = 3;
      c.goal = undefined;
      c.avoid = false;
      c.idle = "roam";
      const lure = signs.find(
        (t) =>
          distance(t, c) < (t.type === "call" ? 22 : 15) &&
          (t.type === "bait" ||
            (!c.wolf && t.type === "call") ||
            (c.wolf && t.type === "carcass")),
      );
      const trap = signs.find(
        (t) => t.type === "snare" && distance(t, c) < 1.15,
      );
      if (trap) {
        signs.splice(signs.indexOf(trap), 1);
        remember();
        c.stagger = 2.8;
        c.exposed = 2.8;
        c.windup = 0;
      }
      if (c.angry || c.flee > 0 || distance(c, c.home) > 17) continue;
      if (lure) {
        c.goal = lure;
        c.idle = "tracking";
        if (distance(c, lure) < 1.2) {
          c.idle = "feeding";
          lure.ttl = Math.min(lure.ttl, 6);
        }
        continue;
      }
      if (c.elite) {
        if (c.lastSeen && c.searchTime) {
          c.goal = c.lastSeen;
          c.idle = "search";
          if (distance(c, c.goal) < 0.8) {
            c.idle = "lookout";
            c.angle += 0.8;
          }
          continue;
        }
        const zone = w.zone(c.home.x, c.home.z, c.home.y);
        const phase = (patrolTime + Math.abs(c.home.z)) % 22;
        if (phase < 3 && distance(c, c.home) > 3) {
          if (zone === "Coastlands") {
            c.idle = "feeding";
            continue;
          }
          if (zone === "Mountains") {
            c.idle = "lookout";
            c.angle += 0.45;
            continue;
          }
          if (zone === "Marshlands") {
            c.idle = "lurking";
            continue;
          }
        }
        const angle =
          zone === "Woodland" && phase < 2 && patrolTime > 8
            ? state.wind
            : patrolTime * 0.24 + c.home.x;
        c.goal = {
          x: c.home.x + 6 * Math.sin(angle),
          z: c.home.z + 6 * Math.cos(angle),
          y: c.home.y,
        };
        c.idle = "patrol";
        continue;
      }
      const others = [...herd.values()].filter(
        (b) => b !== c && distance(b, c) < 13,
      );
      const predator = others.find(
        (b) => beasts[b.species].temper === "hunter",
      );
      const prey = others.find((b) => !b.wolf);
      const rival = others.find(
        (b) => b.wolf && b.species !== c.species && distance(b, c) < 4,
      );
      if (!c.wolf && predator) {
        c.goal = predator;
        c.avoid = true;
        c.idle = "flee";
        continue;
      }
      if (c.wolf && rival && type.temper === "territorial") {
        c.goal = rival;
        c.avoid = true;
        c.idle = "display";
        continue;
      }
      if (type.temper === "hunter" && prey) {
        c.goal = prey;
        c.idle = "stalk";
        if (distance(prey, c) < 1.3) {
          prey.flee = 5;
          c.retreat = 1.4;
        }
        continue;
      }
      if (state.rain > 0.55) {
        c.goal = c.home;
        c.idle = distance(c, c.home) < 1.5 ? "sleep" : "den";
        continue;
      }
      const parent = others.find(
        (b) => !b.wolf && !b.young && beasts[b.species].form === type.form,
      );
      if (
        !c.wolf &&
        parent &&
        distance(c, parent) > 5 &&
        (c.young || c.id > parent.id)
      ) {
        c.goal = parent;
        c.idle = "herd";
        continue;
      }
      const phase = (clock + Math.abs(c.home.x)) % 36;
      if (night !== c.wolf && phase < 16) {
        c.idle = "sleep";
        continue;
      }
      if (!c.wolf && phase >= 16 && phase < 23) {
        // Sample a short route to drink during a herd tick, never per frame.
        let low = c.y - w.surfaceAt(c.x, c.z);
        for (let i = 0; i < 5 && low > 0.53; i++) {
          const x = c.x + 4 * Math.sin(i * 1.257),
            z = c.z + 4 * Math.cos(i * 1.257);
          if (Math.hypot(x - c.home.x, z - c.home.z) > 13) continue;
          const y = w.floorAt(x, z),
            height = y - w.surfaceAt(x, z);
          if (height > 0.12 && height < low) {
            low = height;
            c.goal = { x, y, z };
            c.idle = "to water";
          }
        }
        if (c.goal) continue;
        if (low <= 0.53) {
          c.idle = "drink";
          continue;
        }
      }
      if (phase < 9 && !c.wolf) {
        c.idle = c.y - w.surfaceAt(c.x, c.z) < 0.65 ? "drink" : "graze";
        continue;
      }
      if (phase > 23) {
        const dir = state.season === "Winter" ? -1 : 1;
        c.goal = {
          ...c.home,
          x: c.home.x + dir * 7,
          z: c.home.z + (state.season === "Autumn" ? -6 : 5),
        };
        c.idle = "migrate";
      }
    }
  }
  function scent(c: Beast, p: Position, stance: number) {
    const downwind =
      ((c.x - p.x) * Math.sin(state.wind) +
        (c.z - p.z) * Math.cos(state.wind)) /
      Math.max(1, distance(c, p));
    return (
      (stance === 2 ? 0.65 : 1) *
      (l.gear.cloak === "mantle" ? 0.84 : 1) *
      (c.idle === "sleep" ? 0.7 : 1) *
      (1 + downwind * 0.17)
    );
  }
  return { signs, state, action, cycle, remains, scent };
}
