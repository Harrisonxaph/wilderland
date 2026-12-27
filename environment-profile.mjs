// CPU time for the local weather, landform and wildlife frame updates.
// Excludes the rest of the game, driver uploads, audio, shading and drawing.
import { Vector3, Texture } from "three";
import { generate } from "./world.ts";
import { weatherAt, weatherFX } from "./weather.ts";
import { wildlife } from "./wildlife.ts";
import { springs } from "./landforms.ts";

const world = generate(732),
  p = new Vector3(),
  fauna = wildlife(world),
  sky = weatherFX(world),
  sites = springs(world, new Texture());
const frames = 1800;
const table = [];
for (const [name, x, z, deep] of [
  ["Inlet", 19, -4, false],
  ["Dive", 21, -23, true],
  ["Meadow", 0, 0, false],
  ["Springs", 74, 91, false],
]) {
  for (const compact of [false, true]) {
    const times = [];
    let peak = 0;
    for (let i = -240; i < frames; i++) {
      const t = i / 30;
      p.set(
        x + Math.sin(t * 0.41) * 9,
        deep ? -2 : 2,
        z + 9 * Math.cos(t * 0.41),
      );
      const begin = performance.now();
      const f = weatherAt(world, 9 + t / 15, p.x, p.z, p.y, false);
      sky.update(f, p, deep, compact);
      sites.update(p, 1, f.seconds, deep, compact);
      const n = fauna.update(p, f.seconds, 1, f.rain, deep, false, compact);
      const elapsed = performance.now() - begin;
      if (i >= 0) {
        times.push(elapsed);
        peak = Math.max(peak, n.birds + n.fish + n.butterflies + n.dragonflies);
      }
    }
    times.sort((a, b) => a - b);
    table.push({
      name,
      compact,
      frames,
      peakAnimals: peak,
      medianMs: times[frames / 2].toFixed(3),
      p95Ms: times[Math.floor(0.95 * frames)].toFixed(3),
    });
  }
}
console.table(table);
