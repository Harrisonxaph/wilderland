import type { World, Changes } from "./world.ts";
import type { Isle } from "./archipelago.ts";
import type { Point } from "./depth.ts";
import {
  give,
  type Survival,
  type Stacks,
  items,
  type Item,
} from "./provisions.ts";
import { range } from "./marine.ts";
const forever = Number.MAX_SAFE_INTEGER;
export function fragment(changes: Changes, id: string) {
  const k = "scrap:" + id;
  if (changes[k]) return false;
  changes[k] = forever;
  return true;
}
export function scraps(changes: Changes) {
  return Object.keys(changes).filter(
    (k) => k.startsWith("scrap:") && !changes["used:" + k],
  );
}
export function seaMap(w: World, s: Isle) {
  const east = s.hand,
    z = s.kind === "wreck" ? -5 : s.kind === "grotto" ? 4 : -4;
  const inscription = { x: s.x + 1, z: s.z + 2 };
  const cache = { x: s.x + (s.kind === "grotto" ? 1 : 5) * east, z: s.z + z };
  // One signed 112 m chart square. The point shown on the atlas is its centre.
  const x = Math.floor(s.x / 112) * 112 + 56,
    cz = Math.floor(s.z / 112) * 112 + 56;
  const caption =
    s.kind === "wreck"
      ? "Only the mast rose above the tide. We dragged the chest ashore."
      : s.kind === "grotto"
        ? "Green lamps burned under the rock, even as the waters rose."
        : "Count the three pairs of broken pillars above the drowned houses.";
  const clue =
    s.kind === "grotto"
      ? "At the southern cave mouth, search the " +
        (east > 0 ? "eastern" : "western") +
        " edge."
      : "From the sea chest go five paces " +
        (east > 0 ? "east" : "west") +
        ", then " +
        Math.abs(z) +
        " north.";
  return {
    id: s.id,
    name: s.name,
    x,
    z: cz,
    cache,
    inscription,
    caption,
    clue,
  };
}
export function reachable(w: World, s: Isle) {
  const route = seaMap(w, s);
  // The cove, its inscription and the burial site must share a walkable line.
  for (const target of [
    route.inscription,
    route.cache,
    { x: s.x, z: s.z + 18 },
  ]) {
    let y = w.floorAt(s.x, s.z);
    for (let i = 1; i <= 36; i++) {
      const x = s.x + ((target.x - s.x) * i) / 36,
        z = s.z + ((target.z - s.z) * i) / 36,
        h = w.floorAt(x, z);
      if (w.islands.blocked(x, z, 0.14)) return false;
      if (y > -0.92 && h > -0.92 && Math.abs(h - y) > 0.8) return false;
      if (target === route.cache || target === route.inscription) {
        if (h < 0.05) return false;
      }
      y = h;
    }
  }
  return true;
}
export function charts(w: World, c: Changes) {
  return Object.keys(c)
    .filter((k) => /^seaMap:-?\d+,-?\d+$/.test(k))
    .reverse()
    .flatMap((k) => {
      const id = k.slice(7),
        [i, j] = id.split(",").map(Number),
        s = w.islands.cell(i, j);
      if (!s || s.id !== id) return [];
      const map = seaMap(w, s),
        read = !!c["rubbing:" + id],
        done = !!c["buried:" + id];
      return [
        {
          ...map,
          read,
          done,
          hint: done
            ? "Cache recovered"
            : read
              ? map.clue
              : map.caption + " Read the carved post beside the sea chest.",
        },
      ];
    });
}
export function decipher(
  w: World,
  p: Point,
  c: Changes,
  source: "scraps" | "desk" | "journal",
  site?: Isle,
) {
  const parts = scraps(c);
  if (
    (source === "scraps" && parts.length < 2) ||
    (source === "journal" &&
      (!site ||
        range(site, p) > 2.6 ||
        !c["salvage:" + site.id] ||
        c["journal:" + site.id]))
  )
    return "";
  const target = (
    site
      ? [site]
      : w.islands
          .nearby(p.x, p.z, 650)
          .sort((a, b) => range(a, p) - range(b, p))
  ).find((s) => !c["seaMap:" + s.id] && reachable(w, s));
  if (!target) return "No new chart here";
  if (source === "scraps")
    for (const k of parts.slice(0, 2)) c["used:" + k] = forever;
  if (source === "journal" && site) c["journal:" + site.id] = forever;
  c["seaMap:" + target.id] = forever;
  return target.name + " · Chart added to Field notes";
}
export function salvage(w: World, l: Survival, p: Point, c: Changes, s: Isle) {
  if (!l.hp || range(p, s) >= 2.6 || c["salvage:" + s.id]) return "";
  c["salvage:" + s.id] = forever;
  give(l, { brineGlass: 1, cord: 2 });
  fragment(c, "drift:" + s.id);
  return decipher(w, p, c, "journal", s);
}
export function trace(w: World, l: Survival, p: Point, c: Changes, s: Isle) {
  const id = s.id,
    m = seaMap(w, s);
  if (!l.hp || !c["seaMap:" + id] || c["buried:" + id]) return "";
  if (!c["rubbing:" + id]) {
    if (range(m.inscription, p) > 2.2)
      return "Find the carved post beside the sea chest";
    c["rubbing:" + id] = forever;
    return m.clue;
  }
  if (range(m.cache, p) > 1.85) return "Only sand and shell";
  const loot: Stacks =
    s.kind === "wreck"
      ? { blackYew: 2, brineGlass: 1 }
      : s.kind === "temple"
        ? { starOre: 2, votive: 1 }
        : { mirePearl: 2, sunFlax: 1 };
  give(l, loot);
  c["buried:" + id] = forever;
  return (
    "Unearthed · " +
    Object.keys(loot)
      .map((id) => items[id as Item].name)
      .join(" and ")
  );
}
