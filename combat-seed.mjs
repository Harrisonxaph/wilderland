import assert from "node:assert/strict";
import { pocket } from "./calendar.ts";
import { generate } from "./world.ts";
import { restore, give, use } from "./provisions.ts";
import { creature } from "./encounters.ts";
import { obstacles } from "./obstacles.ts";

const w = generate(732);
export function find(id, weapon, d, hour, elite = false, moon = false) {
  const life = restore();
  give(life, { [weapon]: 1, buckler: 1, scale: 1, arrow: 20 });
  for (const gear of [weapon, "scale", "buckler"]) assert(use(life, gear));
  const geo = obstacles(w, life, {});
  for (let r = 2; r < 56; r++)
    for (let i = -r; i <= r; i++)
      for (let j = -r; j <= r; j++) {
        if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue;
        const c = creature(w, i, j);
        if (!c || (moon && !c.moon) || c.species !== id || c.elite !== elite)
          continue;
        const site = pocket(w, Math.floor(c.x / 32), Math.floor(c.z / 32));
        if (site && Math.hypot(site.x - c.x, site.z - c.z) < 12) continue;
        const nodes = [];
        for (
          let a = Math.floor((c.x - 12) / 48);
          a <= Math.floor((c.x + 12) / 48);
          a++
        )
          for (
            let b = Math.floor((c.z - 12) / 48);
            b <= Math.floor((c.z + 12) / 48);
            b++
          )
            nodes.push(...w.populate(a, b));
        geo.index(nodes);
        if (
          geo.blocked(c.x, c.y, c.z, true) ||
          nodes.some((n) => Math.hypot(n.x - c.x, n.z - c.z) < 2.3)
        )
          continue;
        for (let k = 0; k < 16; k++) {
          const heading = (k * Math.PI) / 8,
            yaw = heading - (weapon === "waraxe" ? 0.78 : 0.57);
          const x = c.x + Math.sin(heading) * d,
            z = c.z + Math.cos(heading) * d,
            y = w.floorAt(x, z);
          if (
            Math.abs(y - c.y) > 0.48 ||
            w.surfaceAt(x, z) > y - 0.3 ||
            geo.obscured({ x, y, z }, c)
          )
            continue;
          if (nodes.some((n) => Math.hypot(n.x - x, n.z - z) < 2.3)) continue;
          let clear = true;
          for (let h = 0; h < 7; h += 0.4) {
            const u = x + Math.sin(yaw) * h,
              v = z + Math.cos(yaw) * h;
            if (
              w.floorAt(u, v) > y + 0.66 ||
              w.history.clear(u, v) ||
              w.land.clear(u, v) ||
              w.formations.clear(u, v) ||
              nodes.some(
                (n) => Math.hypot(n.x - u, n.z - v) < (n.tree ? 3.4 : 1.75),
              )
            ) {
              clear = false;
              break;
            }
          }
          if (clear)
            return {
              x,
              z,
              life,
              seed: 732,
              dayIndex: 1,
              pins: [],
              seen: [],
              hour,
              yaw,
              changes: {},
            };
        }
      }
  throw Error("No viewpoint for " + id);
}
