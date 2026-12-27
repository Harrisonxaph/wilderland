import {
  distance,
  give,
  items,
  type Position,
  type Survival,
} from "./provisions.ts";
import type { Changes } from "./world.ts";
import type { Beast } from "./encounters.ts";
import { beasts } from "./bestiary.ts";

// A watch belongs to an existing spawn cell. No extra monsters, level checks
// or rolls. The pack's clock is independent of its keeper's death.
export function guardians(
  l: Survival,
  changes: Changes,
  blocked: (a: Position, b: Position) => boolean,
) {
  const sites = new Map<string, Position & { species: Beast["species"] }>();
  function register(c: Beast) {
    if (c.elite && !changes["pack:" + c.id])
      sites.set(c.id, { ...c.home, species: c.species });
  }
  function trim(p: Position) {
    for (const [id, v] of sites)
      if (distance(v, p) > 45 || changes["pack:" + id]) sites.delete(id);
  }
  function closest(p: Position, r = 2.2) {
    let best: string | undefined;
    for (const [id, q] of sites) {
      const d = distance(q, p);
      if (d <= r && !blocked(p, q)) {
        best = id;
        r = d;
      }
    }
    return best;
  }
  let search: { id: string; left: number } | undefined;
  function cancel() {
    search = undefined;
  }
  function claim(p: Position, herd: Map<string, Beast>, dt = 0) {
    const id = closest(p);
    if (!id || (search && search.id !== id)) {
      const was = search;
      cancel();
      return was ? "Search interrupted" : "";
    }
    const c = herd.get(id);
    if (!c && !changes[id]) {
      cancel();
      return "Keeper nearby · Wait";
    }
    if (c && c.stagger <= 0) {
      const alert =
        c.angry || (c.suspicion ?? 0) >= 1 || c.alarm > 0 || c.provoked > 0;
      if (alert || distance(c, p) < 2.6) {
        cancel();
        return alert
          ? "Spotted · Break sight or stagger"
          : "Guard too close · Lure it away";
      }
      if (!search) {
        search = { id, left: 0.75 };
        return "Searching · Stay still";
      }
      if ((search.left -= dt) > 0) return "";
    }
    cancel();
    const material = beasts[sites.get(id)!.species].material;
    changes["pack:" + id] = Date.now() + 900000;
    sites.delete(id);
    give(l, { [material]: 2, bandage: 2, arrow: 6 });
    return (
      (c && !c.angry && c.stagger <= 0 ? "Unseen · " : "") +
      "2 " +
      items[material].name +
      " · 2 bandages · 6 arrows"
    );
  }
  function watch(
    c: Beast,
    p: Position,
    dt: number,
    noise: number,
    sneak: boolean,
    cover: boolean,
    night: boolean,
  ) {
    const d = distance(c, p);
    if (c.angry && d < 18 && !blocked(c, p)) {
      c.lastSeen = { x: p.x, y: p.y, z: p.z };
      c.searchTime = 3;
      return true;
    }
    if (c.angry && c.lastSeen && d < 18) {
      c.suspicion = 0.72;
      c.alarm = c.provoked = 0;
      return false;
    }
    if (c.provoked > 0 || c.alarm > 0) {
      c.cue = c.alarm > 0 ? "Alarm" : "Hit";
      c.suspicion = 1;
      return true;
    }
    const forward =
      (p.x - c.x) * Math.sin(c.angle) + (p.z - c.z) * Math.cos(c.angle);
    const sees =
      d < (night ? 14 : 11) * (cover ? 0.65 : 1) &&
      forward > d * 0.36 &&
      !blocked(c, p);
    const heard = d < Math.max(1.45, noise * 0.84);
    const attention = heard || sees;
    if (attention) {
      c.cue = sees ? "Sight" : "Noise";
      c.lastSeen = { x: p.x, y: p.y, z: p.z };
      c.searchTime = 3;
    }
    const old = c.suspicion ?? 0;
    c.suspicion = Math.min(
      1,
      Math.max(
        0,
        old + dt * (attention ? (d < 1.5 ? 2 : sneak ? 0.66 : 1.25) : -0.65),
      ),
    );
    return c.suspicion >= 1;
  }
  return {
    cancel,
    get searching() {
      return !!search;
    },
    sites,
    register,
    trim,
    closest,
    claim,
    watch,
  };
}
