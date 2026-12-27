import type { World, Zone } from "./world.ts";
import { local } from "./settlement.ts";
import { distance, type Survival, type Position } from "./provisions.ts";

// Ground hazards are fixed geographical features. Neither weather nor
// time of day can arm them. Every contact gives time to walk clear.
export const risks = {
  Meadows: {
    name: "Hookthorn",
    tone: 0xe57341,
    defence: "Hide mantle",
    safe: (l: Survival) => !!l.gear.coat,
  },
  Woodland: {
    name: "Puffcap",
    tone: 0xe5c14c,
    defence: "Antidote",
    safe: (l: Survival) => !!l.effects?.immunity,
  },
  Mountains: {
    name: "Razor shale",
    tone: 0xacd6ff,
    defence: "Climbing harness",
    safe: (l: Survival) => l.gear.travel === "rope",
  },
  Marshlands: {
    name: "Blister reed",
    tone: 0xcc75bb,
    defence: "Waders",
    safe: (l: Survival) => !!l.gear.feet,
  },
  Coastlands: {
    name: "Spine shell",
    tone: 0xff8753,
    defence: "Waders",
    safe: (l: Survival) => !!l.gear.feet,
  },
} as const;
export type Patch = Position & { zone: Zone; id: string };
export function hazardAt(w: World, i: number, j: number): Patch | undefined {
  if (w.hash(i + 717, j - 215) > 0.36) return;
  const x = 16 * (i + 0.21 + 0.58 * w.hash(i + 718, j - 715)),
    z = 16 * (j + 0.21 + 0.58 * w.hash(i - 941, j + 120));
  if (Math.hypot(x, z) < 28) return;
  const y = w.floorAt(x, z);
  if (
    y < w.surfaceAt(x, z) + 0.14 ||
    w.land.clear(x, z) ||
    w.formations.clear(x, z) ||
    w.history.clear(x, z) ||
    Math.abs(y - w.floorAt(x + 1, z)) > 0.65 ||
    Math.abs(y - w.floorAt(x, z - 1)) > 0.65
  )
    return;
  return { x, y, z, zone: w.zone(x, z, y), id: i + "," + j };
}
export function hazards(w: World, l: Survival) {
  const patches: Patch[] = [];
  let cell = "",
    cooldown = 0,
    active: Patch | undefined,
    elapsed = 0;
  function step(
    p: Position,
    dt: number,
    safe: boolean,
    dodging: boolean,
    blocked: (x: number, y: number, z: number, feet: boolean) => boolean,
  ) {
    const a = Math.floor(p.x / 16),
      b = Math.floor(p.z / 16),
      key = [a, b, l.home?.serial, l.home?.pieces.length].join("/");
    if (key !== cell) {
      cell = key;
      patches.length = 0;
      for (let i = a - 1; i <= a + 1; i++)
        for (let j = b - 1; j <= b + 1; j++) {
          const q = hazardAt(w, i, j);
          if (
            q &&
            !blocked(q.x, q.y, q.z, true) &&
            !local(l.home, q.x, q.z).some((s) => distance(s, q) < 6)
          )
            patches.push(q);
        }
    }
    cooldown = Math.max(0, cooldown - dt);
    const q =
      safe || cooldown > 0
        ? undefined
        : patches.find((x) => distance(x, p) < 1.65);
    if (!q || q.id !== active?.id) elapsed = 0;
    active = q;
    if (!q) return;
    const risk = risks[q.zone];
    if (risk.safe(l) || l.effects?.guard || l.effects?.incense) {
      elapsed = 0;
      return "Protected · " + risk.name;
    }
    if (dodging) {
      elapsed = 0;
      return;
    }
    elapsed += dt;
    if (elapsed < 1.55) return risk.name + " · Move clear";
    l.hp = Math.max(Math.min(1, l.hp), l.hp - 6);
    l.energy = Math.max(0, l.energy - 12);
    cooldown = 14;
    elapsed = 0;
    return "Hurt by " + risk.name;
  }
  return {
    patches,
    step,
    get active() {
      return active;
    },
    get elapsed() {
      return elapsed;
    },
  };
}

// A small patrol recruits an already resident hunter. It never summons
// units inside a base, damages buildings or repeats during recovery.
export function perimeter(l: Survival) {
  let scout: string | undefined,
    remaining = 0,
    dusk = 0;
  function reset() {
    remaining = dusk = 0;
    scout = undefined;
  }
  function step(
    p: Position,
    dt: number,
    night: boolean,
    hidden: boolean,
    herd: Map<
      string,
      Position & { wolf: boolean; angry: boolean; elite?: boolean }
    >,
  ) {
    if (l.patrolRest) {
      l.patrolRest -= dt;
      if (l.patrolRest <= 0) delete l.patrolRest;
    }
    if (!night || hidden) {
      reset();
      return;
    }
    if (scout) {
      remaining -= dt;
      const q = herd.get(scout);
      if (!q || remaining <= 0 || distance(q, p) > 35) reset();
      return;
    }
    if (l.patrolRest || l.hp < 50 || Math.hypot(p.x, p.z) < 18) return;
    dusk += dt;
    if (dusk < 24) return;
    dusk = 19;
    const camp = local(l.home, p.x, p.z).some(
      (q) =>
        (q.kind === "bed" || q.kind === "foundation") && distance(q, p) < 9,
    );
    if (!camp) return;
    for (const [key, c] of herd) {
      if (
        !c.wolf ||
        c.elite ||
        c.angry ||
        distance(c, p) < 14 ||
        distance(c, p) > 28
      )
        continue;
      scout = key;
      remaining = 42;
      l.patrolRest = 480;
      return;
    }
  }
  return {
    step,
    reset,
    get scout() {
      return scout;
    },
    get warning() {
      return Math.max(0, remaining - 30);
    },
    get leaving() {
      return !!scout && remaining < 7;
    },
  };
}
