// Isolated review saves. Use ordinary construction checks for a farm at an
// existing workshop, and the same seeded field survey as the runtime.
import { generate } from "./world.ts";
import { build, tend } from "./settlement.ts";
import { restore, give } from "./provisions.ts";
import { pocket } from "./calendar.ts";
import { fixtureSave } from "./settlement-scene.mjs";
import assert from "node:assert/strict";
const w = generate(732);
export function farm() {
  const s = JSON.parse(fixtureSave);
  const { life, changes } = s;
  give(life, {
    apple: 8,
    root: 2,
    oil: 2,
    copperBar: 2,
    clay: 6,
    leaf: 12,
    cord: 6,
    willow: 6,
    spruce: 3,
    flint: 3,
    quartz: 4,
    bronze: 1,
    pitch: 2,
    fish: 2,
    fishOil: 1,
    lantern: 1,
  });
  const nodes = w.populate(-1, 0);
  function put(kind, x, z, dir = 0) {
    const q = build(
      life,
      w,
      changes,
      nodes,
      { x: x + 2, z: z + 1, y: w.floorAt(x + 2, z + 1) },
      { x, z },
      kind,
      "timber",
      dir,
    );
    assert(!q.reason, [kind, x, z, q.reason].join(" "));
    return q.piece;
  }
  put("orchard", -12, 22).since = 1;
  put("hive", -11, 20).since = 1;
  put("border", -11, 19);
  put("glass", -18, 22);
  put("channel", -18, 24);
  put("lamp", -15, 22);
  put("lamp", -20, 17);
  put("drying", -14, 24);
  put("kiln", -16, 24);
  const c = put("barrel", -16, 16);
  c.label = "Foundry";
  c.store = { copper: 6, tin: 3 };
  put("seat", -18, 20);
  put("well", -12, 24);
  const plot = life.home.pieces.find((q) => q.kind === "glass");
  assert(
    tend(life, plot, "poppy", 1, "Meadows") ||
      (!life.bag.poppy && tend(life, plot, "root", 1, "Meadows")),
  );
  return s;
}
export function review(kind) {
  if (kind === "farm") return farm();
  let life = restore(),
    s = {
      seed: 732,
      x: 0,
      z: 0,
      yaw: 0,
      hour: 12,
      changes: {},
      pins: [],
      seen: [],
      life,
    };
  if (kind === "boat") {
    s.x = -72;
    s.z = 59;
    life.bag.boat = 1;
    life.gear.vessel = "boat";
    return s;
  }
  for (let r = 0; r < 23; r++)
    for (let i = -r; i <= r; i++)
      for (let j = -r; j <= r; j++) {
        if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue;
        const q = pocket(w, i, j);
        if (!q || q.kind !== kind) continue;
        const x = q.x,
          z = q.z + 5;
        if (w.floorAt(x, z) < 0 || Math.abs(q.y - w.floorAt(x, z)) > 1.5)
          continue;
        if (
          w
            .populate(Math.floor(x / 48), Math.floor(z / 48))
            .some((n) => Math.hypot(n.x - x, n.z - z) < 1.1)
        )
          continue;
        s.x = x;
        s.z = z;
        give(life, { clay: 2, torch: 1, lantern: 1 });
        return s;
      }
  throw Error(kind);
}
if (import.meta.main)
  console.log(JSON.stringify(review(process.argv[2] ?? "farm")));
