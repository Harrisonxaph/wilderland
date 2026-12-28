import * as T from "three";
import { model } from "./fieldArt.ts";
import {
  happenings,
  type Flare,
  falling,
  type Happening,
} from "./happenings.ts";
import type { Changes } from "./world.ts";
function shape(kind: Happening) {
  const { rod, shape, block, tri, finish } = model();
  const col = happenings[kind][3];
  if (kind === "drift") {
    for (let i = 0; i < 5; i++)
      rod(
        [-1, 0.14, i * 0.27],
        [0.94 - i * 0.14, 0.21, i * 0.31],
        0.126,
        i % 2 ? 0x945037 : 0x64402a,
      );
    rod([0, 0, 0], [0.31, 2.65, 0.2], 0.086, 0x79543a);
    for (let i = 0; i < 6; i++)
      tri(
        [0.27, 2.46, 0.21],
        [0.17, 1.2 + i * 0.21, 0.15],
        [1.4 - i * 0.11, 1.64 + i * 0.14, 0.06],
        i % 2 ? col : 0x94392f,
      );
  } else if (kind === "bloom") {
    for (let i = 0; i < 20; i++) {
      const x = Math.cos(i * 2.4) * i * 0.085,
        z = Math.sin(i * 2.4) * i * 0.085,
        y = 0.45 + 0.15 * Math.cos(i) + 0.28;
      rod([x, -0.35, z], [x, y, z], 0.031, 0x397969);
      for (let a = 0; a < 6; a++)
        rod(
          [x, y, z],
          [x + 0.22 * Math.sin(a), y + 0.16, z + 0.22 * Math.cos(a)],
          0.089,
          a % 2 ? 0xf2d9ff : col,
          0.012,
          4,
        );
    }
  } else if (kind === "meteor" || kind === "echo") {
    for (let i = -2; i <= 2; i++) {
      const h =
        kind === "echo" ? 2.09 + Math.cos(i * 2) : 0.87 + Math.cos(i) * 0.41;
      shape(
        [
          [i * 0.51, -0.32, 0, 0.48, 0.58],
          [i * 0.49, h - 0.3, 0, 0.36, 0.42],
          [i * 0.56, h, 0, 0.19, 0.28],
        ],
        0x44424a,
        5,
      );
      for (const a of [-1, 1])
        rod(
          [i * 0.49, h - 0.76, a * 0.49],
          [i * 0.49 + 0.19, h - 0.41, a * 0.43],
          0.04,
          col,
        );
    }
  } else if (kind === "veil") {
    for (let i = 0; i < 38; i++)
      rod(
        [Math.cos(i * 0.48), i * 0.12, Math.sin(i * 0.48)],
        [Math.cos((i + 1) * 0.48), (i + 1) * 0.12, Math.sin((i + 1) * 0.48)],
        0.019,
        col,
      );
  } else
    for (let i = 0; i < 8; i++)
      block(
        i % 2 ? 0.22 : -0.22,
        0.07,
        i * 0.49 - 1.7,
        0.17,
        0.055,
        0.31,
        0xb48953,
      );
  return finish();
}
export function signs(scene: T.Scene) {
  const layers = [0, 1].map(() => {
    const m = new T.Mesh(
      new T.BufferGeometry(),
      new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true }),
    );
    const dust = new T.Points(
      new T.BufferGeometry().setAttribute(
        "position",
        new T.Float32BufferAttribute(
          Array.from({ length: 126 }, (_, i) =>
            i % 3 === 1 ? i * 0.055 : 1.6 * Math.sin(i * 4.55),
          ),
          3,
        ),
      ),
      new T.PointsMaterial({
        size: 0.105,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
      }),
    );
    scene.add(m, dust);
    return { m, dust };
  });
  const shapes = new Map<Happening, T.BufferGeometry>();
  return (events: Flare[], time: number, t: number, c: Changes) => {
    layers.forEach(({ m, dust }, i) => {
      const a = events[i];
      m.visible = dust.visible = !!a && !c[a.id];
      if (!m.visible) return;
      if (!shapes.has(a.kind)) shapes.set(a.kind, shape(a.kind));
      m.geometry = shapes.get(a.kind)!;
      const fall = falling(a, time) ? (a.start + 0.22 - time) * 140 : 0;
      m.position.set(a.x + fall * 0.5, a.y + fall, a.z);
      m.rotation.y = a.kind === "veil" ? t : 0;
      dust.position.copy(m.position);
      dust.position.y += 0.25 * Math.sin(t * 1.8);
      dust.rotation.y = 0.51 * t;
      dust.material.color.setHex(happenings[a.kind][3]);
      m.material.emissive
        .copy(dust.material.color)
        .multiplyScalar(fall ? 1 : 0.11 + 0.07 * Math.sin(t * 2));
    });
  };
}
