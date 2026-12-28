import { colossi } from "./colossi.ts";
import { remains } from "./remains.ts";
import { districts } from "./depth.ts";
import { traces } from "./traces.ts";
import { archipelago } from "./archipelago.ts";
import { landforms } from "./landforms.ts";
import { geology } from "./geology.ts";
import { watershed } from "./rivers.ts";
export const size = 48;
export const biomes = {
  Meadows: {
    height: 0.89,
    grass: [0x97b446, 0x679333],
    land: 0x9ca747,
    tree: "Field oak",
    leaf: 0x487039,
    density: 0.24,
    plant: "Buttercup",
    flower: 0xffbd30,
    mineral: "Quartz",
    ore: 0xdbcdac,
    habitat: "Hare grassland",
    scale: 1,
  },
  Woodland: {
    height: 1.04,
    grass: [0x547734, 0x3e6938],
    land: 0x517334,
    tree: "Fir and oak",
    leaf: 0x214f40,
    density: 0.75,
    plant: "Bluebell",
    flower: 0x939aff,
    mineral: "Copper",
    ore: 0xb76e47,
    habitat: "Deer cover",
    scale: 1.55,
  },
  Mountains: {
    height: 0.83,
    grass: [0x939551, 0x6a8148],
    land: 0x858688,
    tree: "Dwarf spruce",
    leaf: 0x426263,
    density: 0.13,
    plant: "Edelweiss",
    flower: 0xffffff,
    mineral: "Iron",
    ore: 0x544850,
    habitat: "Ibex ledge",
    scale: 0.72,
  },
  Marshlands: {
    height: 1.16,
    grass: [0x718639, 0x50661e],
    land: 0x667744,
    tree: "Willow",
    leaf: 0x656e2c,
    density: 0.35,
    plant: "Cattail",
    flower: 0x713720,
    mineral: "Bog iron",
    ore: 0x834c30,
    habitat: "Heron shallows",
    scale: 1.17,
  },
  Coastlands: {
    height: 0.71,
    grass: [0xd7b665, 0x9ca464],
    land: 0xd9b87f,
    tree: "Shore pine",
    leaf: 0x557657,
    density: 0.14,
    plant: "Sea thrift",
    flower: 0xf098ad,
    mineral: "Salt",
    ore: 0xffeee0,
    habitat: "Gull nesting ground",
    scale: 0.81,
  },
};
export type Zone = keyof typeof biomes;
export const regen = { plant: 300, tree: 7200, mineral: 14400 };
export type Changes = Record<string, number>;
export function disturb(
  changes: Changes,
  id: string,
  kind: keyof typeof regen,
  now = Date.now(),
) {
  changes[id] = now + regen[kind] * 1000;
}
export function recover(
  changes: Changes,
  now = Date.now(),
  held?: Set<string>,
) {
  let dirty = false;
  for (const id in changes)
    if (changes[id] <= now && !held?.has(id)) {
      delete changes[id];
      dirty = true;
    }
  return dirty;
}
export function generate(
  seed: number,
  camp: readonly { x: number; z: number }[] = [],
) {
  function hash(i: number, j: number) {
    let h =
      Math.imul(i, 374761393) ^
      Math.imul(j, 668265263) ^
      Math.imul(seed, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function noise(x: number, z: number) {
    const a = Math.floor(x),
      b = Math.floor(z);
    x -= a;
    z -= b;
    x *= x * (3 - 2 * x);
    z *= z * (3 - 2 * z);
    return (
      (1 - z) * ((1 - x) * hash(a, b) + x * hash(a + 1, b)) +
      z * ((1 - x) * hash(a, b + 1) + x * hash(a + 1, b + 1))
    );
  }
  function raw(x: number, z: number) {
    const r = Math.hypot(x, z),
      k = Math.max(0, Math.min(1, (r - 35) / 46));
    const lake =
      3.7 -
      0.25 * Math.max(-18, Math.min(32, x - 0.52 * z)) +
      1.1 * Math.sin(z * 0.14 + x * 0.08) -
      1.65 * Math.exp(-(x * x + (z - 5) ** 2) / 14);
    const n = noise(x / 94 + 12, z / 94 + 8);
    const wild =
      (n - 0.43) * 32 +
      Math.max(0, n - 0.57) * 65 +
      noise(x / 26, z / 26) * 5 -
      2 +
      32 * Math.exp(-((x + 44) ** 2 + (z + 110) ** 2) / 1550);
    return (
      lake * (1 - k) +
      wild * k +
      1.85 * noise(x * 0.11, z * 0.11) +
      0.34 * noise(x * 0.5, z * 0.5)
    );
  }
  const rivers = watershed(raw, hash, noise);
  const land = landforms(hash, noise);
  const formations = geology(rivers, hash);
  const grove = {
    x: -72 + Math.round(8 * (hash(241, 89) - 0.5)),
    z: 53 + Math.round(8 * (hash(53, 217) - 0.5)),
  };
  // Shelter a small sea-level spring inside a ring of woodland.
  function height(x: number, z: number) {
    const h = land.sculpt(x, z, formations.sculpt(x, z, rivers.height(x, z)));
    const dx = x - grove.x,
      dz = z - grove.z - 6;
    if (Math.abs(dx) >= 24 || Math.abs(dz) >= 24) return h;
    const r = Math.hypot(dx * 0.86, dz);
    const edge = Math.min(1, Math.max(0, (r - 11) / 8));
    const rise = Math.min(1, Math.max(0, (r - 2) / 4.3));
    const pool =
      -1.52 +
      rise * rise * (3 - 2 * rise) * 2.65 +
      0.65 * noise(x * 0.22, z * 0.22) +
      Math.max(r - 8, 0) * 0.24;
    return pool + (h - pool) * edge * edge * (3 - 2 * edge);
  }
  const level = (x: number, z: number) =>
    land.hotLevel(x, z) || rivers.level(x, z);
  function surfaceAt(x: number, z: number) {
    return floorAt(x, z, level);
  }
  function zone(x: number, z: number, y = height(x, z)): Zone {
    if (
      Math.abs(x - grove.x) < 22 &&
      Math.hypot(x - grove.x, z - grove.z - 6) < 19
    )
      return "Woodland";
    if (land.shelf(x, z) && Math.hypot(x - land.coast.x, z - land.coast.z) < 13)
      return "Coastlands";
    if (y > 16) return "Mountains";
    if (y < 2)
      return y > -0.55 && noise(x / 60 + 9, z / 60) > 0.5
        ? "Marshlands"
        : "Coastlands";
    if (Math.hypot(x, z) < 13) return "Meadows";
    return noise(x / 54 + 5, z / 54 + 17) > 0.47 ? "Woodland" : "Meadows";
  }
  function floorAt(x: number, z: number, sample = height) {
    const i = 2 * Math.floor(x / 2),
      j = 2 * Math.floor(z / 2),
      a = (x - i) / 2,
      b = (z - j) / 2,
      l = sample(i + 2, j),
      r = sample(i, j + 2);
    return a + b <= 1
      ? sample(i, j) * (1 - a - b) + l * a + r * b
      : sample(i + 2, j + 2) * (a + b - 1) + l * (1 - b) + r * (1 - a);
  }
  // The main view, mirror and distant shade share the same tree form.
  function treeForm(x: number, z: number, region: Zone) {
    const i = Math.floor(x),
      j = Math.floor(z);
    const kind =
      region === "Marshlands"
        ? "willow"
        : region === "Meadows" || (region === "Woodland" && hash(i, j) > 0.68)
          ? "oak"
          : "fir";
    return {
      kind,
      width: 0.81 + 0.46 * hash(i + 27, j),
      depth: 0.84 + 0.36 * hash(i, j + 92),
      height: (0.83 + 0.35 * hash(i - 134, j)) * biomes[region].height,
    };
  }
  const original = traces(
    hash,
    floorAt,
    surfaceAt,
    (x, z) =>
      land.clear(x, z) ||
      land.thermal(x, z) ||
      land.shelf(x, z) ||
      Math.hypot(x - grove.x, z - grove.z - 6) < 24 ||
      Math.hypot(x - land.pit.x, z - land.pit.z) < 23 ||
      (Math.abs(x - land.rift.x) < 35 && Math.abs(z - land.rift.z) < 22) ||
      formations.nearby(x, z, 36).length > 0 ||
      !!rivers.section(x, z),
    camp,
    naturalNode,
    zone,
  );
  const ruins = districts(
    hash,
    height,
    surfaceAt,
    zone,
    (x, z) =>
      Math.hypot(x, z) < 148 ||
      formations.nearby(x, z, 57).length > 0 ||
      original.nearby(x, z, 37, true).length > 0 ||
      Math.hypot(x - grove.x, z - grove.z - 6) < 56 ||
      Math.hypot(x - land.vent.x, z - land.vent.z) < 51 ||
      Math.hypot(x - land.pit.x, z - land.pit.z) < 49 ||
      Math.hypot(x - land.rift.x, z - land.rift.z) < 59 ||
      Math.hypot(x - land.coast.x, z - land.coast.z) < 48 ||
      rivers
        .nearby(x, z, 36)
        .some((r) =>
          r.rows.some(
            (row) =>
              Math.abs(row.z - z) <= 22 &&
              Math.abs(row.x - x) <= row.width + 26,
          ),
        ),
    camp,
  );
  const bones = remains(
    hash,
    floorAt,
    surfaceAt,
    zone,
    (x, z) =>
      ruins.clear(x, z, false, 26) ||
      original.nearby(x, z, 12, true).length > 0 ||
      land.clear(x, z) ||
      land.thermal(x, z) ||
      land.shelf(x, z) ||
      Math.hypot(x - grove.x, z - grove.z - 6) < 27 ||
      formations.nearby(x, z, 36).length > 0 ||
      !!rivers.section(x, z),
    naturalNode,
    camp,
  );
  const giants = colossi(
    hash,
    floorAt,
    surfaceAt,
    (x, z) =>
      ruins.nearby(x, z, 76).length > 0 ||
      original.nearby(x, z, 54, true).length > 0 ||
      bones.nearby(x, z, 52, true).length > 0 ||
      formations.nearby(x, z, 76).length > 0 ||
      land.clear(x, z) ||
      !!rivers.section(x, z),
    naturalNode,
    camp,
  );
  const history = {
    ...original,
    clear: (x: number, z: number, grass = false) =>
      ruins.clear(x, z, grass) ||
      original.clear(x, z, grass) ||
      bones.clear(x, z, grass) ||
      giants.clear(x, z, grass),
    diveBed: (x: number, z: number, h: number) =>
      bones.diveBed(x, z, original.diveBed(x, z, h)),
    avoid: (p: Parameters<typeof original.avoid>[0], depth = 0) => {
      original.avoid(p, depth);
      ruins.collide(p);
      bones.separate(p, depth);
      giants.collide(p);
    },
  };
  const islands = archipelago(
    hash,
    height,
    level,
    (x, z) =>
      formations.nearby(x, z, 42).length > 0 ||
      bones.nearby(x, z, 26, true).length > 0 ||
      giants.nearby(x, z, 54).length > 0 ||
      original.nearby(x, z, 27, true).length > 0 ||
      ruins.clear(x, z, false, 29) ||
      land.clear(x, z),
  );
  const settled = (x: number, z: number) =>
    islands.sculpt(x, z, ruins.grade(x, z, height(x, z)));
  const settledFloor = (x: number, z: number, sample = settled) =>
    floorAt(x, z, sample);
  // Check sites against the same seeded resources used by the chunk builder.
  // This layer deliberately has no dependency on historical sites.
  function naturalNode(a: number, b: number) {
    const x = (a + hash(a, b)) * 4.8,
      z = (b + hash(a + 177, b)) * 4.8;
    const y = floorAt(x, z),
      region = zone(x, z, y),
      profile = biomes[region];
    if (
      y < 0.08 ||
      formations.clear(x, z) ||
      land.clear(x, z) ||
      Math.hypot(x - grove.x, z - grove.z - 6) < 15.4 ||
      // Leave an opening on the downslope side of the great pool.
      (Math.abs(x - rivers.greatFalls.pool.x) < 4 &&
        Math.abs(z - rivers.greatFalls.pool.z + 18) < 6) ||
      (rivers.section(x, z) && y < surfaceAt(x, z) + 0.24) ||
      Math.hypot(x, z) < 6 ||
      (Math.abs(x) < 4 && z > -18 && z < 10)
    )
      return;
    let young = false;
    let tree =
      hash(a, b + 142) < profile.density * (0.52 + noise(x / 17, z / 17));
    if (!tree && hash(a, b - 74) > (region === "Mountains" ? 0.56 : 0.19)) {
      // Add saplings in vacant woodland cells without replacing deposits.
      if (
        region !== "Woodland" ||
        hash(a + 66, b - 39) > 0.33 + 0.63 * noise(x / 14 + 57, z / 14)
      )
        return;
      young = true;
      tree = true;
    }
    const s =
      (0.55 + hash(a - 48, b) ** 2 * 1.14) *
      (tree ? profile.scale : 1) *
      (young ? 0.57 : 1);
    return {
      x,
      y: y - (tree ? 0.48 : 0.2),
      z,
      s,
      tree,
      region,
      color: tree
        ? profile.leaf
        : region === "Mountains" && s > 1.04
          ? 0x304657
          : profile.ore,
      young,
      slot: 0,
      form: tree ? treeForm(x, z, region) : null,
    };
  }
  function populate(cx: number, cz: number) {
    const out = [];
    for (let i = 0; i < 100; i++) {
      const n = naturalNode(cx * 10 + (i % 10), cz * 10 + Math.floor(i / 10));
      if (n && !history.clear(n.x, n.z)) {
        const r = ruins.at(n.x, n.z);
        if (r && Math.max(Math.abs(n.x - r.x), Math.abs(n.z - r.z)) < 24)
          n.y = settledFloor(n.x, n.z) - (n.tree ? 0.48 : 0.2);
        out.push({ id: cx + "," + cz + ":" + i, ...n });
      }
    }
    return out;
  }
  function habitat(x: number, z: number) {
    const y = floorAt(x, z),
      region = zone(x, z, y);
    if (y < surfaceAt(x, z) - 0.4 || noise(x / 16 + 1, z / 16 - 12) < 0.48)
      return null;
    const slope = Math.hypot(floorAt(x + 1, z) - y, floorAt(x, z + 1) - y);
    if (region === "Mountains" ? slope > 1.3 : slope > 0.6) return null;
    return biomes[region].habitat;
  }
  return {
    hash,
    noise,
    islands,
    height: settled,
    zone,
    floorAt: settledFloor,
    ruins,
    bones,
    giants,
    surfaceAt,
    rivers,
    formations,
    history,
    land,
    level,
    grove,
    populate,
    habitat,
  };
}
export type World = ReturnType<typeof generate>;
export type NodeData = ReturnType<World["populate"]>[number];
export function windowKeys(x: number, z: number) {
  const keys = new Map<string, [number, number]>();
  for (let a = -3; a <= 3; a++)
    for (let b = -3; b <= 3; b++) {
      const i = Math.floor(x / size) + a,
        j = Math.floor(z / size) + b;
      keys.set(i + "," + j, [i, j]);
    }
  return keys;
}
