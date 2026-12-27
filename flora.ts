import { dampness, habitats } from "./habitats.ts";
import { patchAt, candidates, type Patch } from "./resources.ts";
import { regen, biomes, type World, type Zone, type Changes } from "./world.ts";

export const regions = Object.keys(biomes) as Zone[];
export const bloomLimit = 32;
export const fullRadius = 16,
  compactRadius = 11;
export function coverRadius(current: number, compact: boolean, dt: number) {
  const target = compact ? compactRadius : fullRadius;
  return current + Math.max(-6 * dt, Math.min(6 * dt, target - current));
}

type Plant = { id: string; region: Zone; bloom: number[]; blade: number[] };
function patch() {
  return {
    grass: [] as number[][],
    plants: [] as Plant[],
    patches: [] as Patch[],
    ferns: [] as number[][],
    gravel: [] as number[][],
  };
}

// The two-metre collision lattice covers all 320 candidates with 25 samples.
// Keep the original PRNG order and candidate indices for existing plant saves.
export function floraCell(world: World, a: number, b: number) {
  const quarters = Array.from({ length: 4 }, patch);
  const left = a * 8 - 4,
    top = b * 8 - 4;
  const heights = Array.from({ length: 25 }, (_, i) =>
    world.height(left + 2 * (i % 5), top + 2 * Math.floor(i / 5)),
  );
  const sample = (x: number, z: number) =>
    heights[(x - left + 5 * (z - top)) / 2];
  let seed = 1 + Math.floor(world.hash(a + 39, b + 7) * 2147483645),
    blooms = 0;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 320; i++) {
    const x = (a + rand() - 0.5) * 8,
      z = (b + rand() - 0.5) * 8,
      y = world.floorAt(x, z, sample),
      s = 0.13 + rand() * 0.28;
    const sheltered =
      world.land.clear(x, z) ||
      world.history.clear(x, z, true) ||
      world.formations.opening(x, z) ||
      (world.rivers.section(x, z) && y < world.surfaceAt(x, z));
    const part = quarters[(x >= a * 8 ? 1 : 0) + (z >= b * 8 ? 2 : 0)];
    if (i % 13 === 0 && y > -0.11 && !sheltered) {
      const k = world.hash(a * 320 + i, b),
        zone = world.zone(x, z, y);
      if (zone === "Coastlands" || zone === "Mountains" || k < 0.095) {
        const r = (0.035 + 0.23 * k * k) * (zone === "Mountains" ? 2 : 1);
        part.gravel.push([
          x,
          y - 0.024,
          z,
          r,
          r * (0.39 + k * 0.41),
          r * 0.68,
          i,
          zone === "Mountains" ? 0x777e89 : 0x907c63,
        ]);
      } else if (
        y > 0 &&
        k < (zone === "Woodland" ? 0.92 : zone === "Marshlands" ? 0.31 : 0.21)
      ) {
        const r = 0.48 + s * 1.62;
        part.ferns.push([
          x,
          y - 0.039,
          z,
          r,
          r,
          r,
          i,
          zone === "Marshlands"
            ? 0x809637
            : zone === "Woodland"
              ? 0x669442
              : 0x93aa38,
        ]);
      }
    }
    if (y < 0 || y > 29) continue;
    const density = world.noise(x * 0.45, z * 0.45);
    if (density < 0.27) continue;
    const region = world.zone(x, z, y),
      profile = biomes[region],
      marsh = region === "Marshlands";
    const damp = dampness(world, x, z);
    const local = habitats[region][damp >= 0.5 ? 1 : 0];
    const h =
      (0.85 + 0.3 * damp) *
      s *
      (marsh ? 2.4 : region === "Mountains" ? 0.56 : 0.78 + 0.83 * density);
    const hue = rand();
    const blade = [
      x,
      y - 0.048,
      z,
      s * (marsh ? 0.27 : 0.455),
      h,
      s * (marsh ? 0.235 : 0.39),
      i,
      hue < Math.abs(damp - 0.5) * 1.8
        ? local.grass
        : profile.grass[hue < 0.65 ? 0 : 1],
    ];
    const flower = rand() < 0.045;
    if (sheltered) continue;
    if (flower && blooms < bloomLimit) {
      blooms++;
      const width = marsh ? 0.085 : region === "Woodland" ? 0.082 : 0.095;
      const bloom = [
        x,
        y,
        z,
        width,
        (h * 0.88 + (marsh ? 0.14 : 0.112)) / 3,
        width,
        i,
        Math.abs(damp - 0.5) > 0.14 ? local.bloom : profile.flower,
      ];
      part.plants.push({ id: a + "," + b + "/" + i, region, bloom, blade });
    } else part.grass.push(blade);
  }
  for (let i = 0; i < candidates; i++) {
    const patch = patchAt(world, a, b, i, sample);
    if (patch) quarters[i % 4].patches.push(patch);
  }
  return quarters;
}

// Changes are overlaid on immutable cell data. Adjacent steps replace only
// the entering row or column. The closest edge is always at least 16 m away.
export function floraWindow(world: World) {
  const cache = new Map<string, ReturnType<typeof floraCell>>();
  return (mx: number, mz: number, changes: Changes, now = Date.now()) => {
    const progress = (id: string) =>
      Math.min(1, Math.max(0, 1 - (changes[id] - now) / (regen.plant * 1000)));
    const retained = new Set<string>(),
      field = patch(),
      sprouts: Patch[] = [];
    for (let a = mx - 2; a <= mx + 2; a++)
      for (let b = mz - 2; b <= mz + 2; b++) {
        const key = a + "," + b;
        retained.add(key);
        let cell = cache.get(key);
        if (!cell) cache.set(key, (cell = floraCell(world, a, b)));
        for (const part of cell) {
          field.grass.push(...part.grass);
          for (const p of part.patches)
            if (!changes[p.id]) field.patches.push(p);
            else if (
              ![
                "windfall",
                "tangle",
                "seam",
                "shellstone",
                "amethyst",
                "shell",
              ].includes(p.kind)
            ) {
              const scale = Math.max(0.08, progress(p.id));
              const point = p.point.slice();
              point[4] *= scale;
              point[3] *= 0.4 + scale * 0.6;
              point[5] *= 0.4 + scale * 0.6;
              sprouts.push({ ...p, point });
            }
          field.ferns.push(...part.ferns);
          field.gravel.push(...part.gravel);
          for (const plant of part.plants) {
            if (changes[plant.id]) {
              const flat = plant.blade.slice();
              flat[4] = Math.max(0.065, flat[4] * progress(plant.id));
              field.grass.push(flat);
            } else {
              field.grass.push(plant.blade);
              field.plants.push(plant);
            }
          }
        }
      }
    for (const key of cache.keys()) if (!retained.has(key)) cache.delete(key);
    return Object.assign(field, { sprouts });
  };
}
