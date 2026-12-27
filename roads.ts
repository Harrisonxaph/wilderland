import type { World } from "./world.ts";
import { model } from "./fieldArt.ts";
// The same pair always owns the same line of paving, including after a
// stream boundary. Missing and submerged slabs leave a broken trail.
export function roadStones(w: World, x: number, z: number) {
  const range = 265,
    radius = 66;
  const candidates = w.ruins.nearby(x, z, range + radius);
  let stones = 0;
  const { block, finish } = model();
  for (let i = 0; i < candidates.length; i++)
    for (let j = 0; j < i; j++) {
      const a = candidates[i],
        b = candidates[j];
      const dx = b.x - a.x,
        dz = b.z - a.z,
        d = Math.hypot(dx, dz);
      if (d > range || d < 44) continue;
      const ux = dx / d,
        uz = dz / d;
      const t = (x - a.x) * ux + (z - a.z) * uz;
      if (
        t < -radius ||
        t > d + radius ||
        Math.abs((x - a.x) * uz - (z - a.z) * ux) > radius
      )
        continue;
      for (
        let k = Math.max(16, Math.floor(t - radius));
        k < Math.min(d - 16, t + radius);
        k++
      ) {
        const bend = Math.sin(k * 0.056) * 3.2;
        const u = a.x + k * ux - uz * bend,
          v = a.z + k * uz + ux * bend;
        if ((u - x) ** 2 + (v - z) ** 2 > radius ** 2) continue;
        const hash = w.hash(Math.floor(u), Math.floor(v));
        if (
          hash < 0.38 ||
          w.history.clear(u, v) ||
          w.formations.clear(u, v) ||
          w.land.clear(u, v)
        )
          continue;
        const y = w.floorAt(u, v);
        if (
          y < w.surfaceAt(u, v) + 0.08 ||
          Math.abs(y - w.floorAt(u + ux, v + uz)) > 0.43
        )
          continue;
        for (const side of [-0.42, 0.42]) {
          const X = u - uz * side,
            Z = v + ux * side;
          block(
            X,
            w.floorAt(X, Z) - 0.164,
            Z,
            0.62 + 0.18 * hash,
            0.41,
            0.69,
            hash > 0.7 ? 0x887f73 : 0x70695a,
          );
          stones++;
        }
      }
    }
  if (stones) return finish();
}
