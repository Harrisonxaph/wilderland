import { obstructs } from "./settlement.ts";
import { Vector3 } from "three";
import type { NodeData, World, Changes } from "./world.ts";
import type { Survival, Position, Station } from "./provisions.ts";

const heights = { bench: 1.04, forge: 1.25, still: 1.57, fire: 0.78 };
type Solid = Position & { id: string; radius: number; top: number };
const cell = (x: number, z: number) => x * 65536 + z;
// A local 4 m grid. Insert every overlapped cell so a footstep or arrow
// sample needs only one lookup, including on negative tile boundaries.
export function obstacles(w: World, l: Survival, changes: Changes) {
  let last: NodeData[] | undefined;
  const cells = new Map<number, Solid[]>();
  function index(nodes: NodeData[]) {
    if (nodes === last) return;
    last = nodes;
    cells.clear();
    for (const n of nodes) {
      const radius = n.s * (n.tree ? 0.18 : 0.71);
      const o = {
        x: n.x,
        z: n.z,
        y: n.y,
        id: n.id,
        radius,
        top: n.y + (n.tree ? 4.6 : n.s * 0.91),
      };
      const r = radius + 0.35;
      for (
        let x = Math.floor((n.x - r) / 4);
        x <= Math.floor((n.x + r) / 4);
        x++
      )
        for (
          let z = Math.floor((n.z - r) / 4);
          z <= Math.floor((n.z + r) / 4);
          z++
        ) {
          const k = cell(x, z);
          const list = cells.get(k);
          if (list) list.push(o);
          else cells.set(k, [o]);
        }
    }
  }
  function blocked(
    x: number,
    y: number,
    z: number,
    feet = false,
    ignore?: string,
  ) {
    if (obstructs(l.home, x, y, z, feet)) return true;
    const local = cells.get(cell(Math.floor(x / 4), Math.floor(z / 4)));
    if (local)
      for (const o of local) {
        if (o.id === ignore || changes[o.id] || (!feet && y > o.top)) continue;
        if (
          (x - o.x) ** 2 + (z - o.z) ** 2 <
          (o.radius + (feet ? 0.34 : 0.045)) ** 2
        )
          return true;
      }
    for (const k in l.stations) {
      const id = k as Station;
      const q = l.stations[id];
      if (
        q &&
        (feet || y < q.y + heights[id]) &&
        (x - q.x) ** 2 + (z - q.z) ** 2 < (feet ? 1 : 0.64) ** 2
      )
        return true;
    }
    return false;
  }
  const probe = new Vector3();
  function impact(x: number, y: number, z: number, ignore?: string) {
    const floor = w.floorAt(x, z);
    if (y < floor || blocked(x, y, z, false, ignore)) return true;
    if (y - floor > 2.2) return false;
    // Reuse the walk collision envelopes of carved stones and field walls.
    probe.set(x, y, z);
    w.history.avoid(probe);
    return probe.x !== x || probe.z !== z;
  }
  // Sample the same ballistic arc and launch height as the flying arrow.
  // Non-projectile actions follow a straight line to the contact point.
  function obscured(p: Position, q: Position, arrow = false, ignore?: string) {
    const dx = q.x - p.x,
      dz = q.z - p.z,
      range = Math.hypot(dx, dz);
    const steps = Math.ceil(range / 0.22),
      flight = range / 28;
    const start = p.y + 1.24,
      dy = q.y + (ignore ? 0.35 : 0.73) - start;
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const y =
        start + t * dy + (arrow ? 2.6 * flight * flight * t * (1 - t) : 0);
      if (impact(p.x + dx * t, y, p.z + dz * t, ignore)) return true;
    }
    return false;
  }
  return { index, blocked, impact, obscured };
}
