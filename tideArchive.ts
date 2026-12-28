import { absolute, type Point } from "./depth.ts";
import { bend, caveBed, span, type Site } from "./geology.ts";
import { give, items, type Survival, type Position } from "./provisions.ts";
import type { Changes, World } from "./world.ts";
import { range } from "./marine.ts";
import { occupies } from "./settlement.ts";
export const annals = [
  [
    "Sun reader",
    "tideLens",
    "The surveyors marked high water on the old statues. At the citadels, the same line cuts through the doors.",
  ],
  [
    "Bell court",
    "tideBell",
    "The bells were silenced before the gates flooded. The last sound came from a stone arch.",
  ],
  [
    "Sounding arch",
    "tideKey",
    "The ferrymen hung brass keys here to measure the flood. The final notch points to a dry cave.",
  ],
  [
    "Echo vault",
    "tideCrown",
    "Under a veil of salt the boatwrights kept the passenger rolls. The missing names were cut into statues on the hills.",
  ],
] as const;
export const runes = ["Reed", "Wave", "Sun"];
export type Dial = Position & {
  kind: number;
  key: string;
  order: number[];
  width: number;
};
const forever = Number.MAX_SAFE_INTEGER;
export function dials(w: World, p: Point, cave?: Site) {
  const out: Dial[] = [];
  function add(
    site: Point,
    kind: number,
    at: Point,
    width = 0,
    y = w.floorAt(at.x, at.z),
  ) {
    if (
      w.hash(site.x + 491, site.z - 66) >= 0.27 ||
      y < 0.1 ||
      (!width && y < w.surfaceAt(at.x, at.z)) ||
      range(p, at) > 44
    )
      return;
    const a = Math.floor(w.hash(site.x - 21, site.z + 38) * 3),
      b = w.hash(site.x, site.z + 221) < 0.5 ? 1 : 2;
    out.push({
      ...at,
      y,
      width,
      kind,
      key: "dial" + kind + ":" + site.x + "," + site.z,
      order: [a, (a + b) % 3, (a + 2 * b) % 3],
    });
  }
  if (cave) {
    const d = cave.length - 7,
      x = cave.x + bend(cave, d);
    if (d >= 6 && cave.kind !== "Sea cave")
      add(
        cave,
        3,
        { x, z: cave.z + d * cave.dir },
        span(cave, d),
        caveBed(cave, d, x, w.floorAt),
      );
  } else {
    for (const s of w.history.nearby(p.x, p.z, 51))
      if (!s.piers?.length) add(s, 0, { x: s.x + 1.95, z: s.z - .12 });
    for (const s of w.ruins.nearby(p.x, p.z, 65))
      add(s, 1, absolute(s, 2.8, 13));
    for (const s of w.formations.nearby(p.x, p.z, 48))
      if (!s.length) add(s, 2, { x: s.x + 1, z: s.z + 1 });
  }
  return out.sort((a, b) => range(p, a) - range(p, b)).slice(0, 4);
}
export const learned = (c: Changes, i: number) => !!c["annal:" + i];
export const tideBonus = (hour: number, rain: number) =>
  rain > 0.25 || hour % 24 < 6 || hour % 24 > 18;
export function sound(
  l: Survival,
  p: Position,
  c: Changes,
  s: Dial,
  n: number,
  time: number,
  rain: number,
) {
  if (
    !l.hp ||
    c[s.key] ||
    range(p, s) > 4.8 ||
    Math.abs(p.y - s.y) > 3 ||
    occupies(l.home, s.x, s.z, 0.5)
  )
    return "";
  const k = s.key + "/step",
    i = c[k] ? forever - c[k] : 0;
  if (s.order[i] !== n) {
    delete c[k];
    return "The brass falls silent. Start again.";
  }
  if (i < 2) {
    c[k] = forever - i - 1;
    return "A clear note · " + (i + 1) + " of 3";
  }
  delete c[k];
  c[s.key] = forever;
  const [name, item, text] = annals[s.kind];
  c["annal:" + s.kind] = forever;
  const rare = s.kind === 3 || s.kind === 1 ? "lampSalt" : "tideAmber";
  give(l, {
    [item]: 1,
    [rare]: 2,
    ...(tideBonus(time, rain)
      ? { [rare === "lampSalt" ? "tideAmber" : "lampSalt"]: 1 }
      : {}),
  });
  return (
    name + " · " + items[item].name + " · " + items[rare].name + " · " + text
  );
}
