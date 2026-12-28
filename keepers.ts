import { lit, setting, turnDial, wingOf } from "./wings.ts";
import {
  absolute,
  local,
  threshold,
  stepY,
  fort,
  type District,
  type Layout,
  type Point,
} from "./depth.ts";
import {
  beasts,
  ranges,
  type Species,
  type Pattern,
  type Weakness,
} from "./bestiary.ts";
import {
  items,
  give,
  distance,
  type Survival,
  type Recipe,
  type Position,
  type Stacks,
  type Item,
} from "./provisions.ts";
import type { World, Changes, Zone } from "./world.ts";
import type { Beast } from "./encounters.ts";

// Species is a fallback for existing combat effects, never the keeper's model.
export const keepers = {
  hart: {
    name: "The Orchard Widower",
    body: "briar",
    weak: "axe",
    hp: 312,
    colour: 0xffba54,
    first: ["rush", "rake"],
    late: ["sweep", "rush", "rush"],
    clue: "An axe splits the grafts. Bait its charge into a pillar to catch the antlers.",
  },
  kiln: {
    name: "Kiln of the Ninth Bell",
    body: "cairn",
    weak: "magic",
    hp: 295,
    colour: 0xff7035,
    first: ["sweep", "spit"],
    late: ["rush", "sweep", "spit"],
    clue: "Magic finds the cracks. Hit hard during a wind-up or wait for the vents to open after a sweep.",
  },
  veil: {
    name: "The Salt Bride",
    body: "brine",
    weak: "spear",
    hp: 278,
    colour: 0x5bffe6,
    first: ["spit", "sweep"],
    late: ["spit", "spit", "rake"],
    clue: "Sidestep the salt jets. The veils quench fire. Interrupt a jet with a spear or leave the glowing salt pool.",
  },
  wing: {
    name: "Vesperwing",
    body: "shade",
    weak: "arrow",
    hp: 310,
    colour: 0xcdabff,
    first: ["rake", "rush"],
    late: ["spit", "rake", "rake"],
    clue: "Watch the pale eyes on its wings. Arrows strike hardest with wings open. Close in when it lands.",
  },
  reef: {
    name: "The Walking Shoal",
    body: "reef",
    weak: "blade",
    hp: 345,
    colour: 0x6be5fb,
    first: ["sweep", "rush"],
    late: ["sweep", "spit", "sweep"],
    clue: "Blades cut the weed holding its plates. Its shell turns arrows. Cross to the unmarked side to expose its flank.",
  },
} as const satisfies Record<
  string,
  {
    name: string;
    body: Species;
    weak: Weakness;
    hp: number;
    colour: number;
    first: readonly Pattern[];
    late: readonly Pattern[];
    clue: string;
  }
>;
export type Keeper = keyof typeof keepers;
export const relics = {
  Meadows: {
    mat: "sunFlax",
    name: "Threshing teeth",
    ink: 0xe7ac4f,
    sigil: "Ear",
    risk: 6,
  },
  Woodland: {
    mat: "blackYew",
    name: "Root snare",
    ink: 0x9adb6e,
    sigil: "Thorn",
    risk: 5,
  },
  Mountains: {
    mat: "starOre",
    name: "Kiln vent",
    ink: 0xff6928,
    sigil: "Peak",
    risk: 10,
  },
  Marshlands: {
    mat: "mirePearl",
    name: "Fume grate",
    ink: 0x8bd69b,
    sigil: "Reed",
    risk: 7,
  },
  Coastlands: {
    mat: "brineGlass",
    name: "Brine surge",
    ink: 0x59cfec,
    sigil: "Wave",
    risk: 8,
  },
} as const;
export const relicPlans: Recipe[] = [
  {
    craft: "Cooking",
    out: "goldenWafer",
    amount: 3,
    inputs: { sunFlax: 1, berry: 2 },
    at: "fire",
  },
  {
    craft: "Fletching",
    out: "hornGrip",
    amount: 1,
    inputs: { blackYew: 1, cord: 1 },
    at: "bench",
  },
  {
    craft: "Smithing",
    out: "quarrySeal",
    amount: 1,
    inputs: { starOre: 1, ingot: 1 },
    at: "forge",
  },
  {
    craft: "Alchemy",
    out: "marshTonic",
    amount: 3,
    inputs: { mirePearl: 1, leaf: 2 },
    at: "still",
  },
  {
    craft: "Fishing",
    out: "shoreHook",
    amount: 1,
    inputs: { brineGlass: 1, fiber: 2 },
    at: "bench",
  },
  {
    craft: "Fieldcraft",
    out: "threadCharm",
    amount: 1,
    inputs: { votive: 1, leaf: 2 },
    at: "bench",
  },
  {
    craft: "Smithing",
    out: "ashEdge",
    amount: 1,
    inputs: { emberCore: 1, ingot: 1 },
    at: "forge",
  },
  {
    craft: "Alchemy",
    out: "dawnDraught",
    amount: 2,
    inputs: { emberCore: 1, cap: 1 },
    at: "still",
  },
];
export const guardianOf = (s: District): Keeper =>
  s.style === "Meridian" || s.style === "Mountains"
    ? "kiln"
    : s.style === "Coastlands" || s.style === "Marshlands"
      ? "veil"
      : "hart";
export const keeperHealth = (c: Beast) =>
  c.keeper ? keepers[c.keeper].hp : undefined;
export function beat(c: Beast) {
  if (!c.keeper) return;
  const k = keepers[c.keeper],
    list = c.hp <= k.hp / 2 ? k.late : k.first;
  return list[(c.sequence ?? 0) % list.length];
}
export function roomPoint(v: Layout, x: number, z: number): Position {
  return { ...absolute(v.site, x, z + threshold), y: v.site.y + stepY(z) };
}
export function relative(v: Layout, p: Point) {
  const q = local(v.site, p);
  q.z -= threshold;
  return q;
}
export function encounter(
  id: string,
  home: Position,
  species: Species,
  keeper?: Keeper,
): Beast {
  return {
    id,
    ...home,
    home: { ...home },
    species,
    wolf: true,
    elite: false,
    keeper,
    siteUnit: true,
    stagger: 0,
    exposed: 0,
    poise: 0,
    provoked: 0,
    retreat: 0,
    alarm: 0,
    locked: 0,
    angle: 0,
    stride: 0,
    hp: keeper ? keepers[keeper].hp : beasts[species].hp,
    flash: 0,
    flee: 0,
    bite: 2.5,
    windup: 0,
    moving: false,
    angry: false,
    sidestep: 1,
    drift: 0,
    lunge: 0,
  };
}
export function residents(s: District, v?: Layout) {
  const [, a, b] = ranges[s.zone];
  if (v) {
    const k = guardianOf(s);
    const units = [
      encounter("hall:" + v.key, roomPoint(v, 2 * v.hand, -15), a),
      encounter(
        "deep:" + v.key,
        roomPoint(v, v.anchors.boss.x, -34),
        keepers[k].body,
        k,
      ),
    ];
    if (v.theme?.route === 2)
      units.push(encounter("patrol:" + v.key, roomPoint(v, 0, -34), a));
    if (fort(s) || s.style === "Meridian" || s.wear > 0.58)
      units.push(
        encounter("wing:" + v.key, roomPoint(v, -4 * v.far * v.hand, -16), b),
      );
    return units;
  }
  return (
    fort(s) || s.style === "Meridian" ? [-1, 1] : [s.wear < 0.5 ? -1 : 1]
  ).map((side) =>
    encounter(
      "yard:" + s.id + ":" + side,
      { ...absolute(s, side * 3.1, 5), y: s.y },
      side === 1 ? a : b,
    ),
  );
}
// One wilderness candidate per 176 m region. Only use dry, open ground.
export function wanderer(w: World, i: number, j: number) {
  if (w.hash(i + 9841, j - 2457) > 0.42) return;
  for (let k = 0; k < 9; k++) {
    const x = 176 * i + 46 + 84 * w.hash(i * 119 + k, j + 1791),
      z = 176 * j + 46 + 84 * w.hash(i - 3197, j * 419 + k);
    if (
      Math.hypot(x, z) < 155 ||
      w.ruins.clear(x, z, false, 52) ||
      w.history.clear(x, z) ||
      w.land.clear(x, z) ||
      w.formations.clear(x, z)
    )
      continue;
    const y = w.floorAt(x, z),
      zone = w.zone(x, z, y);
    if (y < w.surfaceAt(x, z) + 0.3) continue;
    if (
      [
        [-4, 0],
        [4, 0],
        [0, -4],
        [0, 4],
      ].some(([a, b]) => Math.abs(w.floorAt(x + a, z + b) - y) > 1.2)
    )
      continue;
    const id = zone === "Marshlands" || zone === "Coastlands" ? "reef" : "wing";
    const c = encounter(
      "roam:" + i + "," + j,
      { x, y, z },
      keepers[id].body,
      id,
    );
    c.roaming = true;
    return c;
  }
}
export type Find =
  | "tablet"
  | "cinder"
  | "coffer"
  | "dial"
  | "seal"
  | "grate"
  | "offering"
  | "cache";
export type Fixture = Position & {
  kind: Find;
  id: string;
  angle: number;
  zone: Zone;
  code?: number;
};
export function fixtures(v: Layout) {
  const s = v.site,
    h = v.hand;
  const at = (kind: Find, u: number, z: number, code?: number): Fixture => ({
    ...roomPoint(v, u * h, z),
    angle: (s.turn * Math.PI) / 2,
    zone: s.zone,
    id: kind + ":" + v.key,
    kind,
    code,
  });
  return [
    at("coffer", v.anchors.treasure.x * h, v.anchors.treasure.z),
    at("offering", -4 * v.far, -14),
    at("grate", v.theme ? [-4, -12, 12][v.theme.route] : 0, -22),
    at("dial", 11, -14, 0),
    at("dial", 15, -17, 1),
    at("dial", 17, -13, 2),
    at("seal", 13, -10),
    at("cache", -2.4, -17),
    at(
      "tablet",
      32,
      v.theme ? (v.branch === 1 ? -10 : -18) : v.niche === 1 ? -2 : -14,
    ),
  ];
}
const orders = [
  [0, 1, 2],
  [2, 0, 1],
  [1, 2, 0],
  [1, 0, 2],
  [0, 2, 1],
  [2, 1, 0],
];
export const glyphs = ["Sun", "Moon", "Tide"];
const forever = Number.MAX_SAFE_INTEGER;
export const seeps = {
  Meadows: "Pollen cloud",
  Woodland: "Spores",
  Mountains: "Sulphur vents",
  Marshlands: "Bog gas",
  Coastlands: "Salt mist",
};
export function expedition(
  l: Survival,
  changes: Changes,
  blocked: (a: Position, b: Position) => boolean,
  save: () => void,
  record: (id: Find | Keeper) => void,
) {
  let vault: Layout | undefined,
    props: Fixture[] = [],
    seep: Position | undefined,
    breath = 0,
    heat = 0,
    cooling = 0,
    pulse = 0,
    rest = 0;
  const known = (q: Fixture) => !!changes[q.id];
  function enter(v?: Layout) {
    if (v === vault) return;
    vault = v;
    props = v ? fixtures(v) : [];
    // An open leak in the outer annex can be skirted on either side.
    seep = v ? roomPoint(v, (-4 * v.far + 2.55) * v.hand, -13.5) : undefined;
    breath = heat = cooling = 0;
    rest = 2;
    pulse = 0;
    if (v) changes["visit:" + v.key] = forever;
  }
  function passage(p: Position) {
    if (!vault) return;
    const q = relative(vault, p);
    if (Math.abs(q.z + 4.4) < 1.95)
      return {
        swap: true,
        label: vault.theme
          ? "Return to the old halls"
          : "Enter " + wingOf(vault.site).title,
      };
    if (vault.theme) {
      if (Math.hypot(q.x - vault.anchors.boss.x, q.z + 36.2) < 1.8)
        return { swap: false, label: "Ascend to landing" };
      if (
        Math.hypot(
          q.x - 32 * vault.hand,
          q.z + (vault.branch === 1 ? 10 : 18),
        ) < 1.9 &&
        changes["tablet:" + vault.key] &&
        l.gear.pick
      )
        return { swap: false, label: "Mine through to landing" };
    }
  }
  function label(f: Fixture) {
    if (f.kind === "tablet") return "Lift the memorial tile";
    if (f.kind === "seal") return "Read the lintel";
    if (f.kind === "dial") {
      if (vault?.theme && vault.theme.puzzle !== "echo")
        return (
          (vault.theme.puzzle === "stars" ? "Align " : "Weigh ") +
          glyphs[f.code!]
        );
      const progress =
        vault &&
        (changes["chord:" + vault.key]
          ? 2
          : changes["note:" + vault.key]
            ? 1
            : 0);
      return (
        "Sound " + glyphs[f.code!] + (progress ? " · " + progress + "/3" : "")
      );
    }
    if (f.kind === "grate") return "Disarm " + relics[f.zone].name;
    if (f.kind === "offering") return "Recover offering";
    if (f.kind === "cache") return "Search broken urn";
    return "Open hidden coffer";
  }
  function nearest(p: Position) {
    let answer: Fixture | undefined,
      best = 2.15;
    for (const q of props)
      if (!known(q) && distance(p, q) < best && !blocked(p, q)) {
        answer = q;
        best = distance(p, q);
      }
    return answer;
  }
  function claim(p: Position) {
    const f = nearest(p);
    if (!f || !vault || !l.hp) return "";
    const key = vault.key,
      mat = relics[f.zone].mat;
    const sequence = orders[
      Math.floor(vault.site.wear * orders.length) % orders.length
    ].map((i) => glyphs[i]);
    if (f.kind === "seal") {
      record("seal");
      save();
      if (vault.theme && vault.theme.puzzle !== "echo")
        return (
          (vault.theme.puzzle === "stars"
            ? "Shift adjacent stars · Light "
            : "Balance only · ") + lit(setting(vault.site))
        );
      const reverse = vault.site.style === "Meridian" || fort(vault.site);
      return (
        (reverse ? "Read backwards · " : "Carved in order · ") +
        (reverse ? [...sequence].reverse() : sequence).join(" → ")
      );
    }
    let loot: Stacks;
    if (f.kind === "dial") {
      if (vault.theme && vault.theme.puzzle !== "echo") {
        const id = "lenses:" + key;
        const n = turnDial(
          forever - (changes[id] ?? forever),
          f.code!,
          vault.theme.puzzle === "stars",
        );
        if (n !== setting(vault.site)) {
          changes[id] = forever - n;
          save();
          return "Lit · " + lit(n) + " / Need " + lit(setting(vault.site));
        }
        delete changes[id];
      } else {
        const n =
          changes["chord:" + key] === forever
            ? 2
            : changes["note:" + key] === forever
              ? 1
              : 0;
        const picked = f.code!;
        if (glyphs[picked] !== sequence[n]) {
          delete changes["note:" + key];
          delete changes["chord:" + key];
          save();
          return "Silent · Read the lintel and begin again";
        }
        if (n < 2) {
          changes[(n ? "chord:" : "note:") + key] = forever;
          save();
          return "Chime " + (n + 1) + "/3 · " + sequence[n];
        }
        for (const prefix of ["chord:", "note:"]) delete changes[prefix + key];
      }
      loot = l.bag.tideDial
        ? { votive: 2, [mat]: 1 }
        : { tideDial: 1, votive: 1 };
    } else if (f.kind === "grate") loot = { flint: 1 };
    else if (f.kind === "offering") loot = { [mat]: 2, votive: 1 };
    else if (f.kind === "tablet") loot = { votive: 1, [mat]: 1, ingot: 1 };
    else if (f.kind === "cache") loot = { bandage: 1, arrow: 6 };
    else loot = { [mat]: 3, votive: 1, crystal: 1 };
    give(l, loot);
    changes[f.id] = forever;
    record(f.kind);
    save();
    return Object.entries(loot)
      .map(([id, n]) => items[id as Item].name + " ×" + n)
      .join(" · ");
  }
  function hazard(p: Position, dt: number, safe: boolean, dodge: boolean) {
    rest = Math.max(0, rest - dt);
    pulse = (pulse + dt) % 5;
    cooling = Math.max(0, cooling - dt);
    if (vault && seep && !safe && !rest && !dodge && distance(p, seep) < 1.54) {
      heat = 0;
      const zone = vault.site.zone;
      const warded =
        l.gear.head === "mask" ||
        (zone === "Coastlands" ? l.effects?.sea : l.effects?.immunity);
      if (!warded) {
        breath += dt;
        if (breath > 1.2) l.energy = Math.max(0, l.energy - 28 * dt);
        return (
          seeps[zone] + (breath > 1.2 ? " · Losing stamina" : " · Move clear")
        );
      }
    } else breath = 0;
    const q = props.find((t) => t.kind === "grate");
    if (
      vault?.theme &&
      q &&
      !known(q) &&
      !rest &&
      !cooling &&
      !safe &&
      !dodge
    ) {
      const d = distance(q, p);
      heat = pulse >= 2.4 ? 1 : 0;
      if (d < 5) {
        const name = relics[q.zone].name;
        if (pulse < 3.6 || d > 1.58) {
          if (l.gear.neck === "tideDial")
            return (
              name +
              (pulse < 3.6
                ? " · Pulse in " + (3.6 - pulse).toFixed(1) + "s"
                : " · Clear in " + (5 - pulse).toFixed(1) + "s")
            );
          return (
            name +
            (pulse < 2.4
              ? " · Cross now"
              : pulse < 3.6
                ? " · Flaring"
                : " · Wait")
          );
        }
      } else return "";
    }
    if (
      !q ||
      known(q) ||
      rest ||
      cooling ||
      safe ||
      dodge ||
      distance(q, p) > (vault?.theme ? 1.58 : 1.22)
    ) {
      heat = 0;
      return "";
    }
    const r = relics[q.zone];
    if (q.zone === "Marshlands" && l.effects?.immunity) {
      heat = 0;
      return "Fume grate · Immune";
    }
    heat += dt;
    if (!vault?.theme && heat < (l.gear.neck === "tideDial" ? 2.55 : 1.55))
      return r.name + " · Step clear or disarm";
    heat = 0;
    cooling = 8;
    l.hp = Math.max(1, l.hp - (l.effects?.guard ? 2 : r.risk));
    l.energy = Math.max(
      0,
      l.energy -
        (q.zone === "Woodland"
          ? 22
          : q.zone === "Coastlands" && !l.effects?.sea
            ? 18
            : 9),
    );
    return "Hurt by " + r.name;
  }
  return {
    enter,
    nearest,
    passage,
    claim,
    hazard,
    label,
    known,
    get vault() {
      return vault;
    },
    get props() {
      return props;
    },
    get seep() {
      return seep;
    },
    get heat() {
      return heat;
    },
  };
}
