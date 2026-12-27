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
  function claim(p: Position, herd: Map<string, Beast>) {
    const id = closest(p);
    if (!id) return "";
    const c = herd.get(id);
    if (c && distance(c, p) < 2.6 && !c.stagger)
      return "Guard too close · Lure it away";
    const material = beasts[sites.get(id)!.species].material;
    changes["pack:" + id] = Date.now() + 900000;
    sites.delete(id);
    give(l, { [material]: 2, bandage: 2, arrow: 6 });
    return (
      (c && !c.angry ? "Unseen · " : "") +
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
    if (c.angry || c.provoked > 0 || c.alarm > 0) {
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
  return { sites, register, trim, closest, claim, watch };
}
