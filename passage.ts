import {
  along,
  muralInset,
  span,
  bend,
  vault,
  caveBed,
  type Site,
} from "./geology.ts";
import type { World } from "./world.ts";
import type { Vector3, PerspectiveCamera } from "three";

export function passages(world: World, x: number, z: number, saved?: string) {
  let inside: Site | undefined;
  let playerZ = z;
  let local: Site[] = [],
    lastX = Infinity,
    lastZ = Infinity;
  function refresh(u: number, v: number) {
    const i = Math.round(u / 16),
      j = Math.round(v / 16);
    if (i !== lastX || j !== lastZ) {
      local = world.formations.nearby(16 * i, 16 * j, 60);
      lastX = i;
      lastZ = j;
    }
  }
  refresh(x, z);
  inside = local.find((s) => s.id === saved && s.length && within(s, x, z));
  function within(s: Site, u: number, v: number) {
    const t = along(s, v);
    return (
      t >= 0 && t < s.length && Math.abs(u - s.x - bend(s, t)) < span(s, t)
    );
  }
  function floorAt(u: number, v: number) {
    if (inside) {
      const t = along(inside, v);
      if (t >= 0) return caveBed(inside, t, u, world.floorAt);
    }
    // Foot, swimmer and camera probes can enter before the body centre.
    // Sample the lower layer while approaching the open side of the lip.
    if (!inside)
      for (const s of local) {
        if (
          s.length &&
          Math.abs(playerZ - s.z) < 6 &&
          along(s, playerZ) <= 0 &&
          within(s, u, v)
        )
          return caveBed(s, along(s, v), u, world.floorAt);
      }
    return world.history.ground(u, v, world.floorAt(u, v));
  }
  function move(p: Vector3, oldX: number, oldZ: number, depth = 0) {
    refresh(p.x, p.z);
    if (!inside) world.history.avoid(p, depth);
    if (!inside) {
      for (const s of local) {
        const t = along(s, p.z),
          prev = along(s, oldZ);
        if (!s.length) {
          for (const side of [-1, 1]) {
            const dx = p.x - s.x - side * 8.15,
              dz = p.z - s.z;
            const d = Math.hypot(dx, dz);
            if (d < 3.12) {
              p.x += d ? dx * (3.12 / d - 1) : 3.12;
              p.z += d ? dz * (3.12 / d - 1) : 0;
            }
          }
          continue;
        }
        if (Math.abs(p.x - s.x) > 4.55 || t < 0 || t >= 2) continue;
        // Enter from below only. Reaching the same XZ from the roof keeps the
        // high layer until the traveller steps off the edge.
        if (prev <= 0 && Math.abs(p.x - s.x) < 3.22) {
          inside = s;
          break;
        }
        if (prev <= 0) p.z = s.z - s.dir * 0.001;
        else if (prev >= 2 || Math.abs(oldX - s.x) >= 4.55) {
          p.x = oldX;
          p.z = oldZ;
        } else p.z = s.z + 2 * s.dir;
      }
    }
    if (inside) {
      const s = inside,
        t = along(s, p.z);
      if (t < 0) {
        inside = undefined;
        playerZ = p.z;
        return;
      }
      const d = Math.min(t, s.length - 2.45);
      const cx = s.x + bend(s, d);
      const limit = span(s, d) - 1.16 - Math.min(1, d / 9) * 0.69;
      p.x = Math.max(cx - limit, Math.min(cx + limit, p.x));
      p.z = s.z + s.dir * d;
    }
    playerZ = p.z;
  }
  function cameraWater(u: number, v: number) {
    for (const s of local) {
      if (
        s.kind === "Waterfall cave" &&
        along(s, playerZ) <= 0 &&
        within(s, u, v)
      )
        return s.base;
    }
    return world.surfaceAt(u, v);
  }
  function clip(camera: PerspectiveCamera, p: Vector3, aim: number) {
    const eye = camera.position;
    for (const s of local) {
      if (inside && inside.id !== s.id) continue;
      if (
        !inside &&
        s.length &&
        (along(s, p.z) > 0 || along(s, p.z) < -6 || Math.abs(p.x - s.x) > 9)
      )
        continue;
      if (!s.length && Math.hypot(p.x - s.x, p.z - s.z) > 17) continue;
      for (let i = 1; i <= 24; i++) {
        const k = i / 24,
          x = p.x + (eye.x - p.x) * k,
          y = aim + (eye.y - aim) * k,
          v = p.z + (eye.z - p.z) * k;
        const t = along(s, v),
          u = Math.abs(x - s.x - bend(s, t));
        const blocked = s.length
          ? t >= 0 &&
            (u > span(s, t) - 0.61 ||
              t > s.length - muralInset - 0.25 ||
              y > s.base + vault(s, t) + (s.kind === "Sea cave" ? 3 : 0) - 1.12)
          : Math.hypot(Math.abs(x - s.x) - 8.15, v - s.z) < 2.86;
        if (blocked) {
          const f = Math.max(0.04, (i - 1) / 24);
          eye.set(
            p.x + (eye.x - p.x) * f,
            aim + (eye.y - aim) * f,
            p.z + (eye.z - p.z) * f,
          );
          break;
        }
      }
    }
  }
  return {
    get current() {
      return inside;
    },
    move,
    clip,
    cameraWater,
    diveBed: world.history.diveBed,
    floorAt,
  };
}
