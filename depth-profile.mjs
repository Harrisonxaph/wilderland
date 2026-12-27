// CPU microbenchmark. Excludes GPU, terrain, the animation rig and all other game systems.
import { Vector3, PerspectiveCamera, Group, Scene, Texture } from "three";
import { generate } from "./world.ts";
import { absolute, threshold } from "./depth.ts";
import { depthView } from "./depthView.ts";
import { descent } from "./descent.ts";

const world = generate(732),
  scene = new Scene(),
  hero = new Group(),
  camera = new PerspectiveCamera();
const view = depthView(world, scene, new Texture());
const site = world.ruins.at(-186, 54);
const p = hero.position;
let d = descent(world, p);
const timing = { approach: [], inside: [] };
for (let i = 0; i < 2400; i++) {
  const before = performance.now();
  const { x, z } = p;
  if (i < 200) {
    Object.assign(p, absolute(site, 0, 26 - i * 0.16));
  } else {
    p.z = Math.max(site.z + threshold - 34, p.z - 0.16);
    if (i >= 380)
      p.z = site.z + threshold - 23 - 11 * Math.cos((i - 380) * 0.014);
  }
  if (!d.current) world.history.avoid(p);
  d.move(p, x, z);
  p.y = d.current ? d.floor(p.x, p.z) : world.floorAt(p.x, p.z);
  camera.position.set(
    p.x + 4 * Math.sin(i / 41),
    p.y + 2.4,
    p.z + 4 * Math.cos(i / 41),
  );
  d.clip(camera, p);
  view.update(hero, camera, d.current, i / 30);
  timing[d.current ? "inside" : "approach"].push(performance.now() - before);
}
for (const [name, v] of Object.entries(timing)) {
  v.sort((a, b) => a - b);
  console.log(
    name,
    v.length,
    "median, p95 and max milliseconds",
    ...[0.5, 0.95, 1].map((q) => v[Math.ceil(q * v.length) - 1].toFixed(3)),
  );
}
