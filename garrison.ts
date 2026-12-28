import { distance, give, type Position, type Survival } from "./provisions.ts";
import { local, type Piece } from "./settlement.ts";
import type { Beast } from "./encounters.ts";
import { arm, beasts } from "./bestiary.ts";
import { bowStats, quiver } from "./equipment.ts";
import { physical } from "./outfit.ts";

export function drill(l: Survival, heavy = false) {
  const id = l.gear.weapon,
    bow = id === "bow" || id === "recurve" || id === "longbow",
    ammo = quiver(l);
  const stats = bow ? bowStats(id, ammo) : arm(id),
    profile = physical(l, id);
  const cost = stats.energy + profile.energy + (heavy ? 6 : 0);
  if (bow && !ammo) return "Bring arrows";
  if (l.energy < cost) return "Rest to recover stamina";
  l.energy -= cost;
  return (
    "Practice · " +
    Math.round(stats.damage * profile.impact * (heavy ? 1.52 : 1)) +
    " impact · " +
    cost +
    " stamina · " +
    (stats.delay * profile.delay + (heavy ? 0.21 : 0)).toFixed(2) +
    " s"
  );
}

export function care(
  l: Survival,
  q: Piece,
  herd: Map<string, Beast>,
  changes: Record<string, number>,
  now = Date.now(),
) {
  if (q.kind !== "pen") return "Use a grazing pen";
  const food = l.bag.apple ? "apple" : "berry";
  if (!l.bag[food]) return "Need an apple or berries";
  if (!q.animal) {
    const b = [...herd.values()].find(
      (c) =>
        !c.wolf &&
        distance(c, q) < 10 &&
        ["hare", "hart"].includes(beasts[c.species].form),
    );
    if (!b) return "Use a reed call near a hare or deer";
    q.animal = beasts[b.species].form === "hare" ? "hare" : "hart";
    changes[b.id] = now + 240000;
    herd.delete(b.id);
  } else {
    if (now - (q.fed ?? 0) < 120000) return "Still full · try later";
    const home = local(l.home, q.x, q.z);
    const fiber =
      2 +
      Number(home.some((t) => t.kind === "trough" && distance(t, q) < 5)) +
      Number(home.some((t) => t.kind === "roof" && distance(t, q) < 6));
    give(l, q.animal === "hare" ? { fur: 1, fiber } : { horn: 1, fiber });
  }
  q.fed = now;
  give(l, { [food]: -1 });
  return "Fed " + q.animal;
}

export function defences(l: Survival, sound: () => void) {
  const delay = new WeakMap<Beast, number>();
  let next = 0,
    ring = 0;
  function tick(dt: number, p: Position, herd: Map<string, Beast>) {
    ring = Math.max(0, ring - dt);
    if (!l.home?.pieces.length || (next -= dt) > 0) return;
    next = 0.18;
    const sentries = local(l.home, p.x, p.z).filter(
      (q) => q.kind === "bell" && distance(p, q) < 12,
    );
    for (const c of herd.values()) {
      if (!c.wolf || distance(c, p) > 25) continue;
      if (!ring && sentries.some((q) => distance(q, c) < 15)) {
        sound();
        ring = 15;
      }
      const wait = Math.max(0, (delay.get(c) || 0) - 0.18);
      delay.set(c, wait);
      for (const q of local(l.home, c.x, c.z)) {
        if (Math.abs(q.y - c.y) > 2) continue;
        const d = distance(c, q);
        if (q.kind === "beacon" && d < 4.5) c.retreat = 1.8;
        if ((q.kind === "trench" || q.kind === "berm") && d < 1.45)
          c.chill = 1.25;
        if (
          !wait &&
          d < 1.62 &&
          (q.kind === "spikes" || q.kind === "tripwire" || q.kind === "ward")
        ) {
          c.stagger =
            q.kind === "ward" ? 2.25 : q.kind === "spikes" ? 0.96 : 1.8;
          c.exposed = c.stagger;
          c.windup = 0;
          if (q.kind === "spikes") c.hp = Math.max(1, c.hp - 7);
          delay.set(c, 6);
          break;
        }
      }
    }
  }
  return {
    tick,
    get warning() {
      return ring > 10;
    },
  };
}
