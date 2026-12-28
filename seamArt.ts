import * as T from "three";
import { model } from "./fieldArt.ts";
import { special } from "./activities.ts";
import type { ResourceSite } from "./resources.ts";
import type { NodeData } from "./world.ts";
// One local batch. Match the radius of the source rock or trunk.
export function seams(scene: T.Scene) {
  const m = new T.Mesh(
    new T.BufferGeometry(),
    new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
  );
  m.castShadow = m.receiveShadow = true;
  scene.add(m);
  return (sites: ResourceSite[], nodes: NodeData[]) => {
    const { rod, shape, finish } = model();
    let count = 0;
    for (const a of sites) {
      const kind = special(a);
      if (!kind) continue;
      if (++count > 36) break;
      const { x, y, z } = a;
      const s =
        kind === "moonleaf" ? 1 : (nodes.find((n) => n.id === a.id)?.s ?? 0.7);
      for (let j = 0; j < 5; j++) {
        const dx = Math.sin(j * 2.4) * s,
          dz = Math.cos(j * 2.4) * s;
        if (kind === "argent") {
          const u = x + dx * 0.47,
            v = z + dz * 0.47;
          shape(
            [
              [u, y - 0.19, v, 0.13 * s, 0.16 * s],
              [u + dx * 0.11, y + 0.48 * s, v + dz * 0.11, 0.116 * s, 0.13 * s],
              [
                u + dx * 0.24,
                y + (0.72 + 0.14 * Math.sin(j)) * s,
                v + dz * 0.24,
                0.007,
                0.02,
              ],
            ],
            j % 2 ? 0x72abb4 : 0xc5e4dc,
            5,
          );
        } else if (kind === "heartwood") {
          const h = y + 0.48 + j * 0.17;
          rod(
            [x, h, z],
            [x + dx * 0.27, h + 0.06, z + dz * 0.27],
            0.03,
            0xe4bd79,
            0.084,
            6,
          );
        } else {
          rod(
            [x, y - 0.12, z],
            [x + dx * 0.19, y + 0.44, z + dz * 0.19],
            0.034,
            0x497661,
            0.012,
            4,
          );
          rod(
            [x + dx * 0.19, y + 0.44, z + dz * 0.19],
            [x + dx * 0.24, y + 0.55, z + dz * 0.24],
            0.059,
            0xc0c8ff,
            0.003,
            5,
          );
        }
      }
    }
    m.visible = count > 0;
    m.geometry.dispose();
    m.geometry = count ? finish() : new T.BufferGeometry();
  };
}
