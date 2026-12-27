// CPU costs only. No WebGL context, terrain rendering, browser or GPU.
import { execFileSync } from "node:child_process";
import * as T from "three";
import { settlementView } from "./buildingArt.ts";
import { surface, sheltered, moveHome } from "./settlement.ts";
const { life } = JSON.parse(
  execFileSync(process.execPath, ["settlement-scene.mjs"]),
);
const view = settlementView(new T.Scene(), new T.Texture(), life);
const bed = life.home.pieces.find((q) => q.id === life.home.spawn);
const p = { x: bed.x, y: bed.y, z: bed.z };
const clock = Date.now();
const time = (fn) => {
  const t = performance.now();
  fn();
  return performance.now() - t;
};
const count = () =>
  view.group.children.reduce(
    (sum, m) => sum + m.geometry.attributes.position.count / 3,
    0,
  );
const first = time(() => view.update(p, false, false, clock));
const near = count(),
  tiles = view.group.children.length;
let shelteredSamples = 0;
const times = [];
for (let i = 0; i < 3300; i++) {
  const ms = time(() => {
    const x = p.x;
    p.x = bed.x + 1 + 0.21 * Math.sin(i / 15);
    moveHome(life.home, p, x, p.z);
    p.y = surface(life.home, p.x, p.z, bed.y - 1);
    view.update(p, false, false, clock + 33 * i);
    if (i % 4 === 0 && sheltered(life.home, p)) shelteredSamples++;
  });
  if (i >= 300) times.push(ms);
}
times.sort((a, b) => a - b);
const door = life.home.pieces.find((q) => q.kind === "door");
const doorMs = time(() => {
  door.open = true;
  view.refresh();
  view.update(p, false, false, clock + 119000);
});
for (let i = 0; i < tiles; i++)
  view.update({ ...p, x: p.x + 70 }, false, false, clock + 120000 + i);
console.log({
  tiles,
  near,
  far: count(),
  shelteredSamples,
  initialMeshMs: first,
  doorMs,
  medianMs: times[1500],
  p95Ms: times[2850],
});
