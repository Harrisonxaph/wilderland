import { disturb } from "./world.ts";
import { build } from "./settlement.ts";
import { restore, give } from "./provisions.ts";
import { fixtureCost } from "./homestead.ts";
export function court(w, x, z) {
  const life = restore(),
    changes = {};
  for (let j = 0; j < 4; j++) changes["annal:" + j] = Number.MAX_SAFE_INTEGER;
  const nodes = [-1, 0, 1].flatMap((i) =>
    [-1, 0, 1].flatMap((j) =>
      w.populate(Math.floor(x / 48) + i, Math.floor(z / 48) + j),
    ),
  );
  for (const n of nodes)
    if (Math.hypot(n.x - x, n.z - z) < 10) {
      disturb(changes, n.id, n.tree ? "tree" : "mineral");
      if (n.tree) changes["stump:" + n.id] = changes[n.id];
    }
  for (const [kind, u, v] of [
    ["gallery", -2, 0],
    ["sunBanner", 0, 0],
    ["cellar", 2, 0],
    ["sconce", -1, 3],
    ["sconce", 2, 3],
    ["settle", 4, 2],
    ["balcony", -4, 0],
    ["reliquary", 0, -3],
    ["press", -4, 3],
    ["stand", 4, 0],
    ["trophy", 4, -2],
    ["ward", -6, 0],
  ]) {
    give(life, fixtureCost[kind]);
    const q = build(
      life,
      w,
      changes,
      nodes,
      { x: x + u + 2, z: z + v + 2, y: w.floorAt(x + u + 2, z + v + 2) },
      { x: x + u, z: z + v },
      kind,
      "timber",
      0,
    );
    if (q.reason) return { life, changes, reason: kind + " " + q.reason };
    if (kind === "reliquary") q.piece.store.tideLens = 1;
    if (kind === "trophy") q.piece.store.horn = 1;
    if (kind === "stand") q.piece.shown = "scale";
  }
  return { life, changes };
}
