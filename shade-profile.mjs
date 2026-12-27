import { generate } from "./world.ts";
import { stream } from "./stream.ts";
import * as T from "three";
const scene = new T.Scene(),
  w = generate(732),
  world = stream(scene, w, new T.Texture());
const shade = world.canopy;
const sun = new T.Vector3(),
  eye = new T.Vector3();
for (const [x, z] of [
  [0, 0],
  [-107, 59],
]) {
  eye.set(x, 0, z);
  const nodes = world.load(x, z);
  for (const slices of [1, 6]) {
    const refresh = [];
    for (let frame = 0; frame < 162; frame++) {
      const a = (frame * Math.PI) / 162;
      sun
        .set(
          0.22 * Math.cos(a),
          Math.max(0.15, Math.sin(a)),
          -0.91 * Math.cos(a),
        )
        .normalize();
      let rev = shade.map.version;
      const costs = [];
      for (let i = 0; i < slices; i++) {
        const start = performance.now();
        shade.update(nodes, {}, eye, sun, false, slices);
        costs.push(performance.now() - start);
        shade.advance(1 / 30);
      }
      if (rev !== shade.map.version && frame > 10) refresh.push(...costs);
      shade.advance(0.65);
    }
    refresh.sort((a, b) => a - b);
    console.log(w.zone(x, z), {
      slices,
      count: refresh.length,
      medianMs: refresh[Math.floor(refresh.length * 0.5)],
      p95Ms: refresh[Math.floor(refresh.length * 0.95)],
    });
  }
}
