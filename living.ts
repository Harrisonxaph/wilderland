import * as T from "three";
import { roadStones } from "./roads.ts";
import { pocket, type Pocket, type calendar } from "./calendar.ts";
import { pocketArt } from "./pocketArt.ts";
import { model } from "./fieldArt.ts";
import { local, occupies } from "./settlement.ts";
import { regen, type World, type NodeData, type Changes } from "./world.ts";
import type { Position, Survival } from "./provisions.ts";
import type { Beast } from "./encounters.ts";
import type { Patch } from "./resources.ts";
const { sin, cos, hypot } = Math;
export function hull(boat: boolean, sail = false) {
  const { block, shape, rod, tri, finish } = model();
  const oak = 0xae6839,
    dark = 0x5b3826;
  if (boat) {
    for (let i = 0; i < 3; i++)
      shape(
        [
          [-0.01, 0.22 + i * 0.099, -1.89, 0.06, 0.085],
          [0, -0.055 + i * 0.12, -1, 0.71 + i * 0.07, 0.134],
          [0, -0.09 + i * 0.12, 0.72, 0.74 + i * 0.07, 0.143],
          [0, 0.09 + i * 0.132, 1.42, 0.51 + i * 0.082, 0.118],
        ],
        i === 2 ? dark : oak,
        8,
        "z",
      );
    for (const z of [-0.87, 0.01, 0.88])
      block(0, 0.27, z, 1.43, 0.106, 0.23, 0xcb9059);
    for (const x of [-1, 1]) {
      block(
        x * 0.46,
        0.264,
        0.14,
        0.403,
        0.095,
        2.31,
        x === 1 ? 0x9a5735 : 0x985133,
      );
      rod([x * 0.83, 0.24, 0.34], [x * 0.048, 0.58, -1.68], 0.026, 0xe5cc8d);
      rod([x * 0.16, 0.73, -0.37], [x * 1.52, -0.088, 0.38], 0.039, oak);
      rod([x * 1.52, -0.088, 0.38], [x * 1.88, -0.28, 0.6], 0.11, dark);
    }
  } else {
    for (let i = -3; i <= 3; i++)
      rod(
        [i * 0.267, 0, -1.39],
        [i * 0.267, 0, 1.41],
        0.148,
        i % 2 ? dark : oak,
        0.144,
        7,
      );
    for (const z of [-1, 1]) {
      block(0, 0.15, z, 2, 0.13, 0.14, 0xb5774a);
      for (let i = -3; i <= 3; i++)
        block(i * 0.267, 0.11, z, 0.067, 0.25, 0.17, 0xeac88e);
    }
  }
  if (sail) {
    rod([0, 0.1, -0.66], [0, 3.96, -0.66], 0.079, dark, 0.049);
    for (const side of [-1, 1]) {
      rod([0, 3.63, -0.66], [side * 0.78, 0.31, 0.43], 0.017, 0xd1b982);
      block(side * 0.63, 0.45, 0.86, 0.16, 0.22, 0.55, dark);
    }
    // Shared seams, sewn border and central copper sun on a bowed canvas.
    function cloth(x: number, r: number): [number, number, number] {
      return [
        0.1 + x * (1.04 - 0.9 * r),
        1.415 + r * 2.29,
        -0.73 - 0.33 * Math.sin(r * Math.PI) * (1 - 0.61 * x * x),
      ];
    }
    for (let i = 0; i < 10; i++)
      for (let j = 0; j < 10; j++) {
        const x = i * 0.2 - 1,
          t = j / 10;
        const a = cloth(x, t),
          b = cloth(x + 0.2, t),
          c = cloth(x + 0.2, t + 0.1),
          d = cloth(x, t + 0.1);
        const sun = Math.hypot((x + 0.1) * 0.63, t + 0.05 - 0.45) < 0.16;
        const shade = sun
          ? 0xdc8f2c
          : i === 0 || i === 9 || j === 1 || j === 8
            ? 0x922f25
            : i % 2
              ? 0xf2dca6
              : 0xe9cd94;
        tri(a, b, c, shade);
        tri(a, c, d, shade);
        if (i === 0 || i === 9)
          rod(i === 0 ? a : b, i === 0 ? d : c, 0.014, 0x6b4834, 0.014, 4);
      }
    rod([0, 3.89, -0.66], [0.1, 3.71, -0.73], 0.023, oak);
    rod([-0.96, 1.39, -0.72], [1.18, 1.39, -0.72], 0.045, oak);
  }
  return finish();
}
type Season = ReturnType<typeof calendar>;
export function living(
  scene: T.Scene,
  w: World,
  life: Survival,
  changes: Changes,
  hero: T.Group,
) {
  const material = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });
  const glow = material.clone();
  const worldLayer = new T.Group();
  scene.add(worldLayer);
  const cells = new Map<string, { site: Pocket; mesh: T.Mesh } | null>();
  const lights = new T.PointLight(0xffbf62, 0, 10, 1.7);
  const lantern = model();
  lantern.block(0.34, 0.85, 0.23, 0.17, 0.22, 0.15, 0xffcb54);
  for (const y of [0.7, 1])
    lantern.block(0.34, y, 0.23, 0.21, 0.062, 0.18, 0x51352a);
  const lamp = new T.Mesh(
    lantern.finish(),
    new T.MeshBasicMaterial({ vertexColors: true }),
  );
  const boat = new T.Mesh(hull(true), material),
    raft = new T.Mesh(hull(false), material);
  hero.add(boat, raft, lamp);
  boat.visible = raft.visible = lamp.visible = false;
  scene.add(lights);
  let key = "",
    near: Pocket | undefined;
  let road: T.Mesh | undefined,
    roadKey = "";
  function resolve(p: T.Vector3, oldX: number, oldZ: number) {
    if (!near || (p.x === oldX && p.z === oldZ)) return;
    const layer = cells.get(
      Math.floor(near.x / 32) + "," + Math.floor(near.z / 32),
    );
    if (!layer?.mesh.visible) return;
    for (const a of layer.mesh.geometry.userData.solids) {
      const dx = p.x - a.x,
        dz = p.z - a.z,
        d = hypot(dx, dz);
      if (d >= a.r || d >= hypot(oldX - a.x, oldZ - a.z)) continue;
      if (d < a.r - 0.12) {
        p.x = oldX;
        p.z = oldZ;
        return;
      }
      if (d) {
        p.x = a.x + (dx * a.r) / d;
        p.z = a.z + (dz * a.r) / d;
      }
    }
  }
  function locate(p: Position, compact: boolean, inside: boolean) {
    if (inside) return;
    const i = Math.floor(p.x / 32),
      j = Math.floor(p.z / 32),
      r = compact ? 1 : 2;
    const name = [i, j, r, life.home?.serial, life.home?.pieces.length].join(
      "/",
    );
    if (key !== name) {
      key = name;
      if (roadKey !== i + "," + j) {
        roadKey = i + "," + j;
        if (road) {
          worldLayer.remove(road);
          road.geometry.dispose();
          road = undefined;
        }
        const g = roadStones(w, 32 * i + 16, 32 * j + 16);
        if (g) {
          road = new T.Mesh(g, material);
          road.receiveShadow = true;
          worldLayer.add(road);
        }
      }
      const wanted = new Set<string>();
      for (let a = i - r; a <= i + r; a++)
        for (let b = j - r; b <= j + r; b++) {
          const id = a + "," + b;
          wanted.add(id);
          if (!cells.has(id)) {
            const site = pocket(w, a, b);
            if (!site) {
              cells.set(id, null);
              continue;
            }
            const mesh = new T.Mesh(
              pocketArt(w, site),
              site.kind === "glow" ? glow : material,
            );
            mesh.position.set(site.x, site.y, site.z);
            mesh.receiveShadow = true;
            worldLayer.add(mesh);
            cells.set(id, { site, mesh });
          }
          const c = cells.get(id);
          if (c)
            c.mesh.visible = !local(life.home, c.site.x, c.site.z).some(
              (q) => hypot(q.x - c.site.x, q.z - c.site.z) < 7,
            );
        }
      for (const [id, c] of cells)
        if (!wanted.has(id)) {
          if (c) {
            worldLayer.remove(c.mesh);
            c.mesh.geometry.dispose();
          }
          cells.delete(id);
        }
    }
    near = undefined;
    for (const c of cells.values())
      if (c?.mesh.visible) {
        const { x, z, y } = c.site,
          d = hypot(x - p.x, z - p.z);
        c.mesh.castShadow = !compact && d < 26;
        if (d < 9 && Math.abs(p.y - y) < 7) near = c.site;
      }
    return near;
  }
  // Spatially bounded visual clues. Regrowth reads existing cooldowns and
  // never makes a depleted node available before its usual expiry.
  const signalMaterial = new T.MeshLambertMaterial({ vertexColors: true });
  let signs: T.Mesh | undefined;
  function rebuild(p: Position, nodes: NodeData[], patches: Patch[]) {
    const { rod, shape, finish } = model();
    let count = 0;
    const now = Date.now();
    for (const n of nodes) {
      const { x, z, id } = n;
      if (
        hypot(x - p.x, z - p.z) > 19 ||
        occupies(life.home, x, z, n.tree ? 0.6 : 0.17)
      )
        continue;
      const y = n.y + (n.tree ? 0.48 : 0.2);
      if (changes[id]) {
        if (n.tree) {
          const h = Math.min(
            1,
            Math.max(0, 1 - (changes[id] - now) / (regen.tree * 1000)),
          );
          if (!changes["stump:" + id]) {
            rod([x, y - 0.16, z], [x, y + 0.39, z], 0.41, 0x65402d, 0.34, 7);
            rod([x, y + 0.4, z], [x, y + 0.41, z], 0.286, 0xc79962, 0.283, 7);
          }
          if (h > 0.1) {
            const height = h * 3.86;
            rod([x, y, z], [x, y + height, z], 0.069, 0x563519, 0.02);
            for (let j = 0; j < 3; j++)
              shape(
                [
                  [x, y + height * (0.35 + 0.19 * j), z, h * 0.66, h * 0.72],
                  [x, y + height * (0.75 + 0.19 * j), z, 0.024, 0.024],
                ],
                j % 2 ? 0x62803b : 0x43642c,
                6,
              );
          }
        } else
          shape(
            [
              [x, y - 0.24, z, 0.79, 0.68],
              [x, y + 0.18, z, 0.54, 0.35],
              [x, y + 0.13, z, 0.27, 0.25],
            ],
            0x62584f,
            7,
          );
        count++;
      } else if (!n.tree || w.hash(Math.floor(x), Math.floor(z)) < 0.17) {
        const c = n.tree
          ? 0x7d4927
          : n.region === "Woodland"
            ? 0x4ab589
            : n.region === "Mountains" || n.region === "Marshlands"
              ? 0xc36438
              : 0xffe6d4;
        for (let j = 0; j < 3; j++) {
          const u = x + cos(x + j) * 1.13,
            v = z + sin(x + j) * 1.13,
            t = w.floorAt(u, v);
          if (n.tree)
            rod([u, t, v], [u + 0.56, t + 0.09, v - 0.23], 0.055, c, 0.025, 4);
          else
            shape(
              [
                [u, t - 0.06, v, 0.16, 0.17],
                [u + 0.1, t + 0.19, v, 0.043, 0.031],
              ],
              c,
              5,
            );
          count++;
        }
      }
    }
    for (const q of patches) {
      if (
        ![
          "seam",
          "shellstone",
          "amethyst",
          "tangle",
          "windfall",
          "morel",
        ].includes(q.kind)
      )
        continue;
      const [x, y, z] = q.point;
      if (hypot(x - p.x, z - p.z) > 13) continue;
      if (q.kind === "morel")
        rod(
          [x + 0.34, y - 0.022, z],
          [x + 0.42, y + 0.106, z + 0.47],
          0.13,
          0x6a4432,
          0.101,
        );
      else
        for (let j = 0; j < 2; j++) {
          const a = x + 0.49 * cos(j * 3),
            b = z + 0.56 * sin(x + j);
          shape(
            [
              [a, y - 0.04, b, 0.062, 0.062],
              [a, y + 0.18, b, 0.022, 0.038],
            ],
            q.kind === "seam"
              ? 0x40b381
              : q.kind === "amethyst"
                ? 0xbd83e8
                : q.kind === "shellstone"
                  ? 0xf9d9a8
                  : 0xeb9848,
            5,
          );
        }
      count++;
    }
    if (signs) {
      worldLayer.remove(signs);
      signs.geometry.dispose();
      signs = undefined;
    }
    if (count) {
      signs = new T.Mesh(finish(), signalMaterial);
      worldLayer.add(signs);
    }
  }
  const trail = new T.InstancedMesh(
    new T.IcosahedronGeometry(),
    new T.MeshBasicMaterial({
      color: 0x392920,
      transparent: true,
      opacity: 0.43,
      depthWrite: false,
    }),
    64,
  );
  trail.frustumCulled = false;
  trail.count = 0;
  worldLayer.add(trail);
  const dummy = new T.Object3D(),
    marks: Array<{ time: number; matrix: T.Matrix4 }> = [];
  let lastX = 0,
    lastZ = 0,
    side = 1,
    lastHoof = 0;
  function foot(
    x: number,
    y: number,
    z: number,
    yaw: number,
    animal: boolean,
    seconds: number,
  ) {
    dummy.position.set(x, y + 0.009, z);
    dummy.scale.set(animal ? 0.052 : 0.096, 0.012, animal ? 0.088 : 0.19);
    dummy.rotation.set(0, yaw, 0);
    dummy.updateMatrix();
    if (marks.length >= 64) marks.shift();
    marks.push({ time: seconds, matrix: dummy.matrix.clone() });
  }
  const flecks = new T.InstancedMesh(
    new T.OctahedronGeometry(),
    new T.MeshBasicMaterial(),
    112,
  );
  flecks.frustumCulled = false;
  flecks.count = 0;
  scene.add(flecks);
  const color = new T.Color();
  function update(
    p: T.Vector3,
    t: number,
    year: Season,
    day: number,
    compact: boolean,
    inside: boolean,
    deep: boolean,
    onFoot: boolean,
    motion: boolean,
    herd: Iterable<Beast>,
    sailing: boolean,
    reduce: boolean,
  ) {
    const gear = life.gear,
      flame = life.effects?.light || life.effects?.torchlight;
    boat.visible = sailing && !life.fleet && gear.vessel === "boat";
    raft.visible = sailing && !life.fleet && !boat.visible;
    for (const m of [boat, raft])
      if (m.visible) {
        m.position.y = -0.19 + 0.037 * sin(t * 2.7);
        m.rotation.z = 0.036 * sin(t * 1.7);
        m.rotation.x = 0.025 * cos(t * 2);
      }
    worldLayer.visible = !inside;
    lamp.visible = !!flame && !deep;
    glow.emissive.set(0x29845e).multiplyScalar(1 - day);
    lights.color.set(inside ? 0xffae59 : 0xffbf62);
    lights.intensity = 0;
    if (flame && !deep) {
      lights.intensity =
        (life.effects?.light ? 11 : 6) +
        0.28 * sin(t * 13) +
        0.18 * sin(t * 17.4);
      lights.position.set(p.x + 0.32, p.y + 1.23, p.z + 0.22);
    } else if (!inside && day < 0.89) {
      const source = local(life.home, p.x, p.z).find(
        (q) =>
          ["lamp", "hearth", "beacon", "fire", "sconce", "forge"].includes(
            q.kind,
          ) && hypot(q.x - p.x, q.z - p.z) < 7,
      );
      if (source) {
        lights.position.set(source.x, source.y + 1.34, source.z);
        lights.intensity = (9 + 0.48 * sin(t * 13)) * (1 - day);
      }
    }
    if (onFoot && motion && hypot(p.x - lastX, p.z - lastZ) > 0.67 && !inside) {
      side *= -1;
      lastX = p.x;
      lastZ = p.z;
      const x = p.x + 0.13 * side * cos(hero.rotation.y),
        z = p.z - 0.13 * side * sin(hero.rotation.y);
      if (!occupies(life.home, x, z))
        foot(x, w.floorAt(x, z), z, hero.rotation.y, false, t);
    }
    if (!inside && t - lastHoof > 0.76) {
      lastHoof = t;
      for (const c of herd)
        if (c.moving && hypot(c.x - p.x, c.z - p.z) < 13)
          for (const d of [-0.089, 0.089])
            foot(c.x + d, c.y, c.z, c.angle, true, t);
    }
    while (marks.length && t - marks[0].time > 18) marks.shift();
    if (trail.count !== marks.length || motion || t - lastHoof < 0.1) {
      trail.count = marks.length;
      marks.forEach((v, i) => trail.setMatrixAt(i, v.matrix));
      trail.instanceMatrix.needsUpdate = true;
    }
    let index = 0;
    function add(
      x: number,
      y: number,
      z: number,
      a: number,
      h: number,
      d: number,
      tone: number,
    ) {
      if (index >= 112) return;
      dummy.scale.set(a, h, d);
      dummy.position.set(x, y, z);
      dummy.rotation.set(0.11 * sin(t + x), t + x, 0);
      dummy.updateMatrix();
      flecks.setMatrixAt(index, dummy.matrix);
      flecks.setColorAt(index++, color.set(tone));
    }
    if (!reduce) {
      const s = near;
      if (!inside && !deep && motion && !sailing) {
        const surface = w.surfaceAt(p.x, p.z);
        if (p.y < surface + 0.07 && p.y > surface - 1.12)
          for (let i = 0; i < (compact ? 5 : 10); i++) {
            const dt = (3.6 * t + i * 0.37) % 1,
              a = i * 2.39,
              r = 0.21 + 0.57 * dt;
            add(
              p.x + r * sin(a),
              surface + 0.06 + dt * (1 - dt) * 0.89,
              p.z + r * cos(a),
              0.021,
              0.043,
              0.021,
              0xc4edf3,
            );
          }
      }
      for (let j = 0; j < (compact ? 29 : 61); j++) {
        const u = sin(345 * j + 0.2) * 413.14,
          v = cos(7.36 * j) * 651.18;
        const x = p.x + ((((u - p.x + t * 0.27) % 16) + 24) % 16) - 8,
          z = p.z + ((((v - p.z) % 16) + 24) % 16) - 8;
        const h =
          (((v - t * (inside ? 5.4 : year.autumn > 0.5 ? 0.85 : 0.22)) % 6) +
            6) %
          6;
        if (inside) {
          if (h > 1.92 && j % 6 === 0)
            add(x, p.y + h - 1.9, z, 0.018, 0.13, 0.018, 0xa9d9e3);
          continue;
        }
        if (deep) {
          add(x, p.y + 6 - h - 2, z, 0.022, 0.033, 0.021, 0xb7e1ef);
          continue;
        }
        if (day < 0.36 && j % 3 === 0) {
          add(
            x,
            p.y + 1.14 + 0.66 * sin(t + u),
            z,
            0.038,
            0.049,
            0.036,
            0xe5ff6e,
          );
          continue;
        }
        if (year.autumn > 0.18 && j % 2 === 0)
          add(
            x + sin(t + v) * 0.6,
            p.y + h - 0.12,
            z,
            0.086,
            0.029,
            0.052,
            j % 4 ? 0xcb5626 : 0xf09831,
          );
        else
          add(
            x,
            p.y + h,
            z,
            0.019,
            0.022,
            0.02,
            year.winter > 0.35 ? 0xe7f4fb : 0xffedb5,
          );
      }
      if (
        s &&
        ["steam", "mist", "spring", "tide", "glow"].includes(s.kind) &&
        !inside
      )
        for (let i = 0; i < 24; i++) {
          const h = (i * 0.373 + t * 0.52) % 1.3,
            a = i * 4.3,
            d = s.kind === "glow" ? 3.2 : 1.55;
          add(
            s.x + d * sin(a) + 0.21 * h,
            s.y + h + 0.19,
            s.z + d * cos(a),
            0.045,
            0.066,
            0.044,
            s.kind === "glow" ? 0x70ffde : 0xd9f4f2,
          );
        }
    }
    flecks.count = index;
    flecks.visible = index > 0;
    if (index) {
      flecks.instanceMatrix.needsUpdate = true;
      flecks.instanceColor!.needsUpdate = true;
    }
  }
  return { locate, rebuild, update, resolve };
}
