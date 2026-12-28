import { dampness } from "./habitats.ts";
import {
  biomes,
  regen,
  type Zone,
  type World,
  type Changes,
  type NodeData,
} from "./world.ts";
import type { floraWindow } from "./flora.ts";

// Stable save IDs are independent of mesh names, translated labels and LOD.
export const varieties = {
  windfall: { label: "Windfall", tag: "wood", size: 1.04 },
  tangle: { label: "Resin tangle", tag: "wood", size: 1 },
  seam: { label: "Mixed seam", tag: "ore", size: 1.06 },
  shellstone: { label: "Shellstone", tag: "ore", size: 1 },
  poppy: { label: "Field poppy", tag: "herb", size: 1 },
  bramble: { label: "Blackberry", tag: "fruit", size: 1.15 },
  morel: { label: "Honey morel", tag: "fungus", size: 0.92 },
  bolete: { label: "Copper cap", tag: "fungus", size: 0.83 },
  bilberry: { label: "Bilberry", tag: "fruit", size: 0.98 },
  amethyst: { label: "Amethyst", tag: "crystal", size: 1 },
  saxifrage: { label: "Golden saxifrage", tag: "herb", size: 0.85 },
  iris: { label: "Water iris", tag: "herb", size: 1.18 },
  cotton: { label: "Cotton sedge", tag: "fibre", size: 1.12 },
  shell: { label: "Scallop shell", tag: "shell", size: 0.8 },
  holly: { label: "Sea holly", tag: "herb", size: 0.99 },
} as const;
export type Variety = keyof typeof varieties;
const pairs: Record<Zone, [Variety, Variety]> = {
  Meadows: ["poppy", "bramble"],
  Woodland: ["bolete", "bilberry"],
  Mountains: ["amethyst", "saxifrage"],
  Marshlands: ["iris", "cotton"],
  Coastlands: ["shell", "holly"],
};
export type Patch = {
  id: string;
  region: Zone;
  kind: Variety;
  point: number[];
};
export const candidates = 7;
const dryPlants = ["poppy", "saxifrage", "holly", "bramble"] as const;
const wetPlants = ["morel", "bolete", "iris", "bilberry"] as const;

// Three independent positions between the original four stands. Rock and
// wood favour opposite sides of the moisture gradient but overlap at edges.
function secondary(
  w: World,
  a: number,
  b: number,
  k: number,
  sample: (x: number, z: number) => number,
): Patch | undefined {
  const rand = (n: number) => w.hash(a * 131 + k * 17 + n, b * 317 - 8332);
  if (rand(0) > (k === 6 ? 0.86 : 0.52)) return;
  const x = a * 8 + (k === 5 ? -3.4 : 0) + (rand(1) - 0.5) * 0.84;
  const z = b * 8 + (k === 6 ? -3.4 : 0) + (rand(2) - 0.5) * 0.84;
  const y = w.floorAt(x, z, sample);
  if (
    y < 0.08 ||
    y > 30 ||
    y < w.surfaceAt(x, z) + 0.04 ||
    Math.hypot(x, z) < 5 ||
    w.history.clear(x, z) ||
    w.islands?.reserved(x, z) ||
    w.land.clear(x, z) ||
    w.formations.clear(x, z) ||
    Math.hypot(x - w.grove.x, z - w.grove.z - 6) < 15.4
  )
    return;
  // Sample inward at the negative edges of our cached 8 m cell.
  const slope =
    Math.hypot(
      w.floorAt(x + 0.44, z, sample) - y,
      w.floorAt(x, z + 0.44, sample) - y,
    ) / 0.44;
  if (slope > (k === 4 ? 0.42 : 0.66)) return;
  const region = w.zone(x, z, y);
  const damp = dampness(w, x, z);
  const wet = rand(3) < 0.12 + 0.76 * damp;
  const kind: Variety =
    k === 4
      ? wet
        ? "tangle"
        : "windfall"
      : k === 5
        ? wet
          ? "shellstone"
          : "seam"
        : (wet ? wetPlants : dryPlants)[Math.floor(rand(4) * 4)];
  const scale = varieties[kind].size * (0.84 + 0.26 * rand(5));
  return {
    id: "patch:" + a + "," + b + "/" + k,
    region,
    kind,
    point: [
      x,
      y - 0.025,
      z,
      scale,
      scale,
      scale,
      6.283 * rand(6),
      damp > 0.5 ? 0xdfefed : 0xffe6c6,
    ],
  };
}

// Use the existing flora lattice and a separate hash stream. Changing this
// layer cannot reroll the trees, ore, flowers, or older save entries.
export function patchAt(
  w: World,
  a: number,
  b: number,
  k: number,
  sample: (x: number, z: number) => number,
): Patch | undefined {
  if (k >= 4) return secondary(w, a, b, k, sample);
  const roll = (n: number) => w.hash(a * 97 + k * 11 + n, b * 281 + 31983);
  const x = a * 8 + (k % 2 ? 2 : -2) + (roll(1) - 0.5) * 2.65;
  const z = b * 8 + (k < 2 ? -2 : 2) + (roll(2) - 0.5) * 2.65;
  const y = w.floorAt(x, z, sample);
  if (
    y < 0.052 ||
    y > 30 ||
    y < w.surfaceAt(x, z) + 0.02 ||
    w.history.clear(x, z) ||
    w.islands?.reserved(x, z) ||
    w.land.clear(x, z) ||
    w.formations.clear(x, z) ||
    Math.hypot(x - w.grove.x, z - w.grove.z - 6) < 15.4
  )
    return;
  const region = w.zone(x, z, y);
  const moisture = w.noise(x / 13 + 71, z / 13 - 84);
  const slope =
    Math.hypot(
      w.floorAt(x + 0.44, z, sample) - y,
      w.floorAt(x, z + 0.44, sample) - y,
    ) / 0.44;
  if (slope > (region === "Mountains" ? 0.68 : 0.39)) return;
  const patch = w.noise(x / 9 - 38, z / 9 + 63);
  if (roll(3) > 0.17 + 0.78 * patch) return;
  const first =
    region === "Coastlands"
      ? y < 0.88
      : region === "Mountains"
        ? slope > 0.31 || y > 23
        : region === "Marshlands"
          ? y < 0.75 || moisture > 0.68
          : region === "Woodland"
            ? moisture > 0.48
            : moisture < 0.61;
  const kind =
    region === "Woodland" && first && moisture > 0.6
      ? "morel"
      : pairs[region][first ? 0 : 1];
  if (kind === "amethyst" && roll(7) > 0.24) return;
  const scale = varieties[kind].size * (0.84 + 0.42 * roll(4));
  return {
    id: "patch:" + a + "," + b + "/" + k,
    region,
    kind,
    point: [
      x,
      y - 0.025,
      z,
      scale,
      scale,
      scale,
      roll(5) * 6.283,
      roll(6) < 0.5 ? 0xffffff : 0xffe6ca,
    ],
  };
}

type Field = Omit<ReturnType<ReturnType<typeof floraWindow>>, "sprouts">;
export type ResourceSite = {
  id: string;
  region: Zone;
  x: number;
  y: number;
  z: number;
  label: string;
  tag: (typeof varieties)[Variety]["tag"] | "wood" | "ore";
  timer: keyof typeof regen;
};

// Resolve resources around the player independently of view direction and
// render distance. Only the active ground-cover window is queried.
export function resourceWindow(
  nodes: NodeData[],
  field: Field,
  x: number,
  z: number,
) {
  const sites: ResourceSite[] = [];
  const blockers = nodes.filter(
    (n) => Math.abs(n.x - x) < 23 && Math.abs(n.z - z) < 23,
  );
  for (const n of blockers) {
    const b = biomes[n.region];
    sites.push({
      id: n.id,
      region: n.region,
      x: n.x,
      y: n.y + (n.tree ? 0.48 : 0.2),
      z: n.z,
      label: n.tree
        ? n.region === "Woodland"
          ? n.form?.kind === "oak"
            ? "Oak"
            : "Fir"
          : b.tree
        : n.region === "Mountains" && n.s > 1.04
          ? "Magnetite"
          : b.mineral,
      tag: n.tree ? "wood" : "ore",
      timer: n.tree ? "tree" : "mineral",
    });
  }
  for (const f of field.plants) {
    const [x, y, z] = f.bloom;
    sites.push({
      id: f.id,
      x,
      y,
      z,
      region: f.region,
      label: biomes[f.region].plant,
      tag: "herb",
      timer: "plant",
    });
  }
  const patches = field.patches.filter((p) => {
    const [x, , z] = p.point;
    return !blockers.some(
      (n) =>
        (x - n.x) ** 2 + (z - n.z) ** 2 <
        (0.58 + n.s * (n.tree ? 0.24 : 0.74)) ** 2,
    );
  });
  for (const p of patches) {
    const [x, y, z] = p.point,
      { label, tag } = varieties[p.kind];
    sites.push({
      id: p.id,
      x,
      y: y + 0.025,
      z,
      region: p.region,
      label,
      tag,
      timer:
        tag === "wood"
          ? "tree"
          : tag === "ore" || tag === "crystal" || tag === "shell"
            ? "mineral"
            : "plant",
    });
  }
  function nearby(
    at: { x: number; y: number; z: number },
    radius: number,
    changes: Changes,
  ) {
    const distance = (s: ResourceSite) =>
      (at.x - s.x) ** 2 + (at.y - s.y) ** 2 + (at.z - s.z) ** 2;
    return sites
      .filter((s) => !changes[s.id] && distance(s) <= radius * radius)
      .sort((a, b) => distance(a) - distance(b) || a.id.localeCompare(b.id));
  }
  return { patches, nearby };
}
