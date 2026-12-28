import type { World } from "./world.ts";
import type { Vector3, PerspectiveCamera } from "three";
import {
  absolute,
  local,
  threshold,
  layout,
  stepY,
  separate,
  type Point,
  type Layout,
  type VaultSave,
} from "./depth.ts";

export function descent(w: World, p: Point, saved?: VaultSave) {
  let vault: Layout | undefined;
  function qAt(x: number, z: number) {
    const q = local(vault!.site, { x, z });
    q.z -= threshold;
    return q;
  }
  function position(q: Point) {
    return absolute(vault!.site, q.x, q.z + threshold);
  }
  if (saved) {
    const s = w.ruins.at(p.x, p.z);
    if (
      s &&
      s.id === saved.id &&
      Number.isFinite(saved.u) &&
      Number.isFinite(saved.v)
    ) {
      const plan = layout(s, saved.wing === true),
        q = { x: saved.u, z: saved.v };
      if (plan.cell(q.x, q.z) && !separate(q, plan.walls)) {
        vault = plan;
        Object.assign(p, position(q));
      }
    }
  }
  function move(p: Point, x: number, z: number) {
    if (!vault) {
      const s = w.ruins.at(p.x, p.z);
      if (!s || Math.abs(s.x - p.x) > 13 || Math.abs(s.z - p.z) > 13) return;
      const q = local(s, p);
      // A short recessed landing behind the outer arch. Walking past
      // the lintel from the front is the only surface transition.
      if (
        Math.abs(q.x) < 1.45 &&
        q.z <= threshold &&
        local(s, { x, z }).z > threshold
      ) {
        vault = layout(s);
      }
      return;
    }
    const q = qAt(p.x, p.z);
    separate(q, vault.walls);
    if (q.z > 0 && Math.abs(q.x) < 1.51) {
      Object.assign(p, absolute(vault.site, q.x, threshold + 0.32));
      vault = undefined;
    } else if (vault.cell(q.x, q.z)) Object.assign(p, position(q));
    else Object.assign(p, { x, z });
  }
  function save(p: Point) {
    if (!vault) return;
    const q = qAt(p.x, p.z);
    const landing = absolute(vault.site, 0, threshold + 0.65);
    return {
      ...landing,
      vault: {
        id: vault.site.id,
        ...(vault.theme ? { wing: true } : {}),
        u: q.x,
        v: q.z,
      },
    };
  }
  function floor(x: number, z: number) {
    return vault!.site.y + stepY(qAt(x, z).z);
  }
  function clip(camera: PerspectiveCamera, p: Vector3) {
    const s = vault?.site ?? w.ruins.at(p.x, p.z);
    if (
      !s ||
      (!vault && Math.max(Math.abs(s.x - p.x), Math.abs(s.z - p.z)) > 19)
    )
      return;
    const eye = camera.position,
      a = local(s, p),
      b = local(s, eye);
    if (vault) {
      a.z -= threshold;
      b.z -= threshold;
    }
    const walls = vault?.walls ?? s.walls;
    let stop = 1;
    // Segment vs expanded slabs, including camera swings across a corner.
    for (const wall of walls) {
      const dx = b.x - a.x,
        dz = b.z - a.z;
      const x = a.x - wall.x,
        z = a.z - wall.z,
        hw = wall.w / 2 + 0.16,
        hd = wall.d / 2 + 0.16;
      const nearX = (-Math.sign(dx) * hw - x) / (dx || 1e-10);
      const farX = (Math.sign(dx) * hw - x) / (dx || 1e-10);
      const nearZ = (-Math.sign(dz) * hd - z) / (dz || 1e-10);
      const farZ = (Math.sign(dz) * hd - z) / (dz || 1e-10);
      if ((!dx && Math.abs(x) > hw) || (!dz && Math.abs(z) > hd)) continue;
      const near = Math.max(dx ? nearX : -Infinity, dz ? nearZ : -Infinity, 0);
      if (
        near >= stop ||
        near > Math.min(dx ? farX : Infinity, dz ? farZ : Infinity)
      )
        continue;
      if (
        !vault &&
        wall.kind === "rock" &&
        Math.min(eye.y, p.y + 1.6) > s.y + wall.h + 0.1
      )
        continue;
      stop = near;
    }
    // Do not swing the camera up through the lintels in the chase view.
    const dz = b.z - a.z;
    if (dz)
      for (const z of vault ? [0, -8, -20, -28] : [threshold + 0.81]) {
        const t = (z - a.z) / dz;
        if (t <= 0 || t >= stop) continue;
        const x = Math.abs(a.x + (b.x - a.x) * t);
        const y =
          p.y + 1.6 + (eye.y - p.y - 1.6) * t - s.y - (vault ? stepY(z) : 0);
        if (x <= 2.4 && y > 2.45 + Math.sqrt(Math.max(0, 2.4 - x * x)))
          stop = Math.max(0.02, t - 0.56 / Math.abs(dz));
      }
    if (vault) {
      // The short entrance vestibule also gives the camera space to follow.
      if (b.z > 4.4) stop = Math.min(stop, (4.4 - a.z) / (b.z - a.z));
      for (let i = 1; i <= 16; i++) {
        const t = i / 16,
          z = a.z + (b.z - a.z) * t;
        const h = p.y + 1.6 + (eye.y - p.y - 1.6) * t;
        if (
          h > s.y + stepY(z) + 5.42 ||
          (z > 0 && Math.abs(a.x + (b.x - a.x) * t) > 1.77)
        ) {
          stop = Math.min(stop, (i - 1) / 16);
          break;
        }
      }
    }
    if (stop < 1) {
      const t = Math.max(0.015, stop - 0.012);
      eye.set(
        p.x + (eye.x - p.x) * t,
        p.y + 1.6 + (eye.y - p.y - 1.6) * t,
        p.z + (eye.z - p.z) * t,
      );
      camera.lookAt(p.x, p.y + 1.6, p.z);
    }
  }
  return {
    get current() {
      return vault;
    },
    transfer(switchHall: boolean) {
      if (!vault) return;
      if (switchHall) vault = layout(vault.site, !vault.theme);
      Object.assign(p, position({ x: 0, z: -3.6 }));
    },
    move,
    floor,
    clip,
    save,
    local: qAt,
  };
}
