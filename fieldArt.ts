import { keeperArt } from "./keeperArt.ts";
import { palette } from "./outfit.ts";
import { quiver as loadedAmmo } from "./equipment.ts";
import { beasts, attacks, oneHand, type Species } from "./bestiary.ts";
import { wildForm, terrainRisk } from "./wildForms.ts";
import { risks } from "./danger.ts";
import type { Zone } from "./world.ts";
import { ranged, fullHealth } from "./encounters.ts";
import * as T from "three";
import {
  distance,
  type Item,
  type Position,
  type Station,
  type Survival,
} from "./provisions.ts";
import type { Encounters, Beast } from "./encounters.ts";
import { fishing, type Work } from "./activities.ts";

type P = [number, number, number];
const { sin, cos, PI } = Math;
const iron = 0x78949a,
  edge = 0xd4e3d6,
  wood = 0x754126,
  oak = 0xb47c47,
  band = 0x443329,
  brass = 0xe6b55b,
  charcoal = 0x27262b;
export function model() {
  const pos: number[] = [],
    colors: number[] = [],
    v = new T.Color();
  function tri(a: P, b: P, c: P, tone: number) {
    pos.push(...a, ...b, ...c);
    v.set(tone);
    for (let i = 0; i < 3; i++) colors.push(v.r, v.g, v.b);
  }
  // Oval sections following a centreline. The section normal selects the
  // long axis, so the same builder can taper a muzzle, a hock or a tool.
  function shape(
    rows: [number, number, number, number, number][],
    tone: number,
    n = 7,
    axis: "y" | "z" = "y",
  ) {
    let prev: P[] = [];
    for (const [x, y, z, rx, ry] of rows) {
      const ring = Array.from({ length: n }, (_, i): P => {
        const a = (2 * PI * (i + 0.5)) / n,
          u = x + rx * sin(a),
          d = ry * cos(a);
        return axis === "y" ? [u, y, z + d] : [u, y + d, z];
      });
      if (prev.length)
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n;
          tri(prev[i], prev[j], ring[i], tone);
          tri(prev[j], ring[j], ring[i], tone);
        }
      else for (let i = 2; i < n; i++) tri(ring[0], ring[i], ring[i - 1], tone);
      prev = ring;
    }
    for (let i = 2; i < n; i++) tri(prev[0], prev[i - 1], prev[i], tone);
  }
  function rod(a: P, b: P, r: number, tone: number, t = r, n = 6) {
    const axis = new T.Vector3(...b).sub(new T.Vector3(...a)).normalize();
    const u = axis
      .clone()
      .cross(
        Math.abs(axis.y) > 0.94
          ? new T.Vector3(1, 0, 0)
          : new T.Vector3(0, 1, 0),
      )
      .normalize();
    const v = axis.clone().cross(u);
    function at(p: P, k: number, i: number): P {
      const angle = (i * 2 * PI) / n;
      return new T.Vector3(...p)
        .addScaledVector(u, k * cos(angle))
        .addScaledVector(v, k * sin(angle))
        .toArray();
    }
    for (let i = 0; i < n; i++) {
      const p = at(a, r, i),
        q = at(a, r, i + 1),
        s = at(b, t, i),
        f = at(b, t, i + 1);
      tri(p, q, s, tone);
      tri(q, f, s, tone);
      tri(a, q, p, tone);
      tri(b, s, f, tone);
    }
  }
  function block(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    tone: number,
  ) {
    shape(
      [
        [x, y - h / 2, z, w * 0.707, d * 0.707],
        [x, y + h / 2, z, w * 0.707, d * 0.707],
      ],
      tone,
      4,
    );
  }
  function finish() {
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }
  return { shape, rod, block, tri, finish };
}
export function animal(wolf: boolean, domestic?: "horse" | "ewe" | "hound") {
  const { shape, rod, tri, finish } = model();
  const fur =
      domestic === "ewe"
        ? 0xe6dac4
        : domestic === "horse"
          ? 0xb77b46
          : wolf
            ? 0x524f50
            : 0xa65d2e,
    pale = wolf ? 0xada599 : 0xe6bd80,
    shade = wolf ? 0x35323b : 0x66371e;
  const h = wolf ? 0.71 : 0.97;
  shape(
    [
      [0, h, -0.69, 0.13, 0.18],
      [0, h, -0.46, 0.27, 0.32],
      [0, h - 0.05, 0, 0.24, 0.27],
      [0, h, 0.38, 0.28, 0.36],
      [0, h + 0.07, 0.56, 0.18, 0.23],
    ],
    fur,
    9,
    "z",
  );
  shape(
    [
      [0, h - 0.14, 0.39, 0.2, 0.17],
      [0, h + 0.15, 0.52, 0.245, 0.24],
      [0, h + (wolf ? 0.38 : 0.62), 0.65, 0.16, 0.14],
    ],
    fur,
  );
  const y = h + (wolf ? 0.38 : 0.62);
  shape(
    [
      [0, y, 0.49, 0.11, 0.13],
      [0, y + 0.04, 0.7, 0.21, 0.21],
      [0, y, 0.84, 0.16, 0.15],
      [0, y - 0.078, 1.065, 0.086, 0.07],
    ],
    fur,
    8,
    "z",
  );
  shape(
    [
      [0, y - 0.077, 1.04, 0.09, 0.07],
      [0, y - 0.068, 1.101, 0.061, 0.053],
    ],
    charcoal,
    6,
    "z",
  );
  shape(
    [
      [0, h - 0.2, 0.59, 0.056, 0.04],
      [0, h + 0.12, 0.7, 0.18, 0.085],
      [0, y - 0.085, 0.8, 0.084, 0.05],
    ],
    pale,
  );
  for (const s of [-1, 1]) {
    const x = s * 0.175;
    for (const z of [-0.42, 0.37]) {
      const knee = z + (z < 0 ? 0.08 : -0.035);
      shape(
        [
          [x, 0.042, z, 0.055, 0.064],
          [x, 0.22, z, 0.047, 0.048],
          [x, h * 0.49, knee, 0.071, 0.074],
          [x, h * 0.71, z - 0.038, 0.12, 0.128],
          [x, h, z, 0.122, 0.16],
        ],
        fur,
        5,
      );
      shape(
        [
          [x, 0.015, z + 0.032, 0.068, 0.099],
          [x, 0.105, z, 0.052, 0.059],
        ],
        shade,
        5,
      );
    }
    const ear: P = [
      s * (wolf ? 0.218 : 0.32),
      y + (wolf ? 0.395 : 0.294),
      0.624,
    ];
    tri([s * 0.04, y + 0.15, 0.72], [s * 0.188, y + 0.093, 0.69], ear, shade);
    tri([s * 0.05, y + 0.095, 0.55], ear, [s * 0.19, y + 0.094, 0.694], fur);
    rod(
      [s * 0.12, y + 0.062, 0.84],
      [s * 0.153, y + 0.061, 0.864],
      0.033,
      wolf ? 0xffba39 : charcoal,
      0.025,
      5,
    );
    if (wolf) {
      for (let j = 0; j < 4; j++)
        tri(
          [s * 0.189, h + 0.31, 0.61],
          [s * 0.21, h + 0.03, 0.53 - j * 0.07],
          [s * 0.31, h + 0.13, 0.34 - j * 0.084],
          shade,
        );
    } else if (!domestic) {
      rod(
        [s * 0.11, y + 0.17, 0.61],
        [s * 0.24, y + 0.5, 0.43],
        0.04,
        oak,
        0.029,
      );
      rod(
        [s * 0.24, y + 0.5, 0.43],
        [s * 0.31, y + 0.78, 0.54],
        0.029,
        pale,
        0.007,
      );
      rod(
        [s * 0.211, y + 0.426, 0.47],
        [s * 0.28, y + 0.634, 0.75],
        0.027,
        pale,
        0.004,
      );
      rod(
        [s * 0.23, y + 0.49, 0.43],
        [s * 0.43, y + 0.626, 0.32],
        0.023,
        oak,
        0.006,
      );
    }
  }
  rod(
    [0, h + 0.12, -0.55],
    [0, h - (wolf ? 0.23 : 0.09), wolf ? -1.17 : -0.84],
    0.107,
    wolf ? shade : pale,
    wolf ? 0.072 : 0.022,
  );
  if (domestic === "horse") {
    for (let j = 0; j < 9; j++)
      rod(
        [0, 1.57 - j * 0.064, 0.57 - j * 0.031],
        [0.05, 1.67 - j * 0.07, 0.37 - j * 0.052],
        0.09,
        shade,
        0.04,
      );
    rod([0, h + 0.09, -0.54], [0, h - 0.52, -0.89], 0.13, shade, 0.065);
    for (const a of [-1, 1])
      rod([a * 0.25, 1.14, 0], [a * 0.25, 0.76, 0], 0.052, 0x54382b);
    shape(
      [
        [0, 1.15, 0, 0.32, 0.38],
        [0, 1.32, 0, 0.28, 0.31],
      ],
      0x5e3822,
    );
  } else if (domestic === "ewe") {
    for (let i = -2; i <= 2; i++)
      shape(
        [
          [0, 0.57, i * 0.17, 0.22, 0.17],
          [0, 1, i * 0.17, 0.42, 0.36],
          [0, 1.34, i * 0.17, 0.23, 0.23],
        ],
        i % 2 ? 0xdbceae : 0xe8dbbe,
      );
  } else if (domestic === "hound")
    rod([0, 1, 0.58], [0, 1.08, 0.61], 0.215, 0x99402a);
  if (wolf)
    rod([0, h - 0.23, -1.17], [0.04, h - 0.23, -1.38], 0.072, pale, 0.012);
  return finish();
}
export function workstation(id: Station, fitted = false) {
  const { rod, block, shape, finish } = model();
  if (fitted) {
    if (id === "forge") {
      for (const i of [0, 1, 2])
        block(
          0.43,
          0.97 + i * 0.092,
          0.18,
          0.33,
          0.09,
          0.55,
          i === 1 ? band : oak,
        );
      rod([0.43, 1.12, 0.1], [0.54, 1.34, 0.61], 0.04, brass);
    } else if (id === "bench") {
      for (const side of [-1, 1])
        rod([side * 0.65, 0.84, 0.16], [side * 0.65, 1.32, 0.16], 0.06, brass);
      rod([-0.65, 1.27, 0.16], [0.65, 1.27, 0.16], 0.035, iron);
    } else if (id === "still") {
      for (let i = 0; i < 32; i++) {
        const point = (j: number): P => [
          0.33 + 0.14 * cos(j * 0.69),
          1.28 + j * 0.014,
          0.14 * sin(j * 0.69),
        ];
        rod(point(i), point(i + 1), 0.027, 0xe68c47, 0.027, 4);
      }
    }
  }
  if (id === "fire" || id === "forge") {
    const forge = id === "forge",
      courses = forge ? 4 : 1;
    for (let j = 0; j < courses; j++)
      for (let i = 0; i < 10; i++) {
        const a = (2 * PI * (i + 0.5 * j)) / 10,
          x = 0.49 * sin(a),
          z = 0.49 * cos(a),
          y = j * 0.22;
        shape(
          [
            [x, y - 0.21, z, 0.21, 0.212],
            [x, y + 0.14, z, 0.226, 0.223],
            [x, y + 0.23, z, 0.17, 0.16],
          ],
          (i + j) % 2 ? 0x76706a : 0x565960,
          6,
        );
      }
    const y = forge ? 0.88 : 0.2;
    for (let i = 0; i < 6; i++) {
      const a = (PI * i) / 3;
      if (!forge)
        rod([sin(a) * 0.5, 0.13, cos(a) * 0.5], [0, 0.37, 0], 0.09, wood);
      const x = sin(a) * 0.17,
        z = cos(a) * 0.17;
      shape(
        [
          [x, y, z, 0.135, 0.13],
          [x, y + 0.13, z, 0.127, 0.144],
          [x + 0.09, y + 0.25 + 0.15 * sin(i * 7), z, 0.008, 0.01],
        ],
        i % 2 ? 0xff6722 : 0xffcb43,
        5,
      );
    }
    if (forge) {
      block(-0.36, 1.035, 0, 0.34, 0.23, 0.69, charcoal);
      block(-0.36, 1.19, 0, 0.49, 0.106, 0.84, iron);
      rod([-0.36, 1.11, 0.31], [-0.36, 1.18, 0.74], 0.145, iron, 0.015);
    } else {
      for (const s of [-1, 1])
        rod([s * 0.61, -0.19, 0], [s * 0.44, 1, 0], 0.042, band);
      rod([-0.54, 0.94, 0], [0.54, 0.94, 0], 0.032, iron);
      shape(
        [
          [0, 0.51, 0, 0.15, 0.15],
          [0, 0.69, 0, 0.316, 0.316],
          [0, 0.79, 0, 0.26, 0.26],
        ],
        charcoal,
        10,
      );
      rod([0, 0.78, 0], [0, 0.95, 0], 0.023, iron);
    }
  } else {
    for (const s of [-1, 1]) {
      for (const k of [-1, 1])
        rod(
          [s * 0.62, -0.28, k * 0.34],
          [s * 0.53, 0.85, k * 0.28],
          0.083,
          wood,
          0.095,
        );
      block(0, 0.35, s * 0.28, 1.22, 0.11, 0.071, band);
    }
    for (let i = -1; i <= 1; i++)
      block(0, 0.87, i * 0.31, 1.53, 0.125, 0.297, i ? oak : wood);
    if (id === "bench") {
      for (let i = -2; i <= 2; i++)
        rod([-0.58, 0.98, i * 0.068], [0.41, 0.98, i * 0.068], 0.022, oak);
      block(0.49, 1.04, 0, 0.24, 0.226, 0.38, iron);
      rod([0.51, 1.16, 0.06], [-0.18, 0.98, 0.38], 0.037, band);
    } else {
      shape(
        [
          [-0.21, 0.93, 0, 0.24, 0.24],
          [-0.21, 1.12, 0, 0.34, 0.34],
          [-0.21, 1.3, 0, 0.23, 0.23],
          [-0.21, 1.42, 0, 0.089, 0.089],
        ],
        0xb65f32,
        10,
      );
      rod([-0.21, 1.41, 0], [-0.21, 1.69, 0], 0.064, brass);
      rod([-0.21, 1.68, 0], [0.42, 1.36, 0], 0.04, brass);
      for (const h of [1.035, 1.23]) {
        const r = h < 1.1 ? 0.315 : 0.3;
        shape(
          [
            [-0.21, h, 0, r, r],
            [-0.21, h + 0.034, 0, r, r],
          ],
          brass,
          10,
        );
      }
      for (let j = -1; j < 2; j++)
        shape(
          [
            [0.45, 0.94, j * 0.24, 0.09, 0.09],
            [0.45, 1.1, j * 0.24, 0.116, 0.116],
            [0.45, 1.17, j * 0.24, 0.046, 0.046],
            [0.45, 1.24, j * 0.24, 0.042, 0.042],
          ],
          j ? 0x619881 : 0xb275ca,
          7,
        );
    }
  }
  return finish();
}
// Mantle, layered pauldrons and quiver use spine-local coordinates.
export function protection(mail: boolean, bronze = false) {
  const { shape, rod, block, finish } = model();
  for (const side of [-1, 1]) {
    const x = side * 0.37;
    if (mail) {
      for (let i = 0; i < 3; i++) {
        const y = 0.12 + i * 0.092,
          rx = 0.19 - i * 0.017;
        shape(
          [
            [x, y, 0, rx, 0.213],
            [x, y + 0.033, 0, rx + 0.005, 0.218],
            [x, y + 0.11, 0, rx - 0.01, 0.198],
          ],
          bronze
            ? i === 1
              ? 0x755032
              : 0xb8834e
            : i === 1
              ? 0x43576d
              : 0x627893,
          10,
        );
        shape(
          [
            [x, y, 0, rx + 0.003, 0.219],
            [x, y + 0.019, 0, rx + 0.007, 0.221],
          ],
          brass,
          10,
        );
        for (const z of [-0.21, 0.21])
          rod([x, y + 0.067, z], [x, y + 0.067, z * 1.1], 0.023, brass);
      }
      shape(
        [
          [x, 0.396, 0, 0.165, 0.199],
          [x, 0.454, 0, 0.09, 0.13],
          [x, 0.468, 0, 0.037, 0.052],
        ],
        0x93afba,
        9,
      );
      for (let i = 0; i < 4; i++)
        block(
          side * 0.157,
          0.2 - 0.084 * i,
          -0.192,
          0.293,
          0.077,
          0.061,
          i % 2 ? 0x49616d : iron,
        );
    } else {
      shape(
        [
          [x, 0.141, 0, 0.184, 0.198],
          [x, 0.28, 0, 0.195, 0.226],
          [x, 0.406, 0, 0.115, 0.141],
        ],
        band,
        9,
      );
      for (let i = 0; i < 12; i++) {
        const a = (i * PI) / 6;
        rod(
          [x + 0.11 * sin(a), 0.34, 0.138 * cos(a)],
          [x + 0.204 * sin(a), 0.11 + 0.056 * cos(a * 3), 0.246 * cos(a)],
          0.074,
          i % 2 ? 0xd7b47a : 0xaa7646,
          0.007,
        );
      }
      shape(
        [
          [x, 0.343, 0, 0.18, 0.194],
          [x, 0.417, 0, 0.122, 0.132],
        ],
        0xc29a61,
        9,
      );
      rod(
        [side * 0.307, 0.322, -0.157],
        [side * 0.12, -0.12, -0.226],
        0.044,
        wood,
      );
    }
    rod(
      [side * 0.245, 0.273, -0.175],
      [side * 0.245, 0.273, -0.242],
      0.047,
      brass,
    );
  }
  return finish();
}
export function backQuiver() {
  const { rod, block, finish } = model();
  const point = (t: number): P => [
    -0.265 - 0.171 * t,
    -0.244 + 0.63 * t,
    0.308,
  ];
  rod(point(0), point(1), 0.072, wood, 0.107, 9);
  for (const t of [0.06, 0.78, 0.96])
    rod(point(t), point(t + 0.044), 0.08 + t * 0.035, brass);
  for (let i = -1; i <= 1; i++) {
    const [x, y, z] = point(1.35 + 0.1 * cos(i * 2));
    rod(point(0.98), [x + i * 0.081, y, z + i * 0.042], 0.012, oak);
    block(
      x + i * 0.078,
      y - 0.034,
      z + i * 0.042,
      0.038,
      0.102,
      0.018,
      i ? 0xf9cb79 : 0xe76746,
    );
  }
  return finish();
}
export function implement(id: Item) {
  return fittedTool(id);
}
function fittedTool(id: Item, load?: Survival) {
  const { rod, block, shape, finish } = model();
  const metal = id.startsWith("bronze")
    ? 0xc88641
    : id.startsWith("steel")
      ? iron
      : 0x736962;
  if (id === "greatblade" || id === "paired") {
    const big = id === "greatblade",
      h = big ? 1.38 : 0.69,
      grip = big ? 0.49 : 0.19;
    rod([0, -grip, 0], [0, 0.12, 0], 0.044, wood);
    for (let j = 0; j < 7; j++)
      rod(
        [0, -grip + (j * grip) / 7, 0],
        [0, -grip + 0.022 + (j * grip) / 7, 0],
        0.049,
        j % 3 ? band : brass,
      );
    rod([0, -grip - 0.068, 0], [0, -grip, 0], 0.067, brass);
    for (const a of [-1, 1]) {
      rod(
        [0, 0.12, 0],
        [0, 0.16, a * (big ? 0.24 : 0.145)],
        0.067,
        brass,
        0.034,
      );
      rod(
        [0, 0.16, a * (big ? 0.24 : 0.145)],
        [0, 0.224, a * (big ? 0.26 : 0.17)],
        0.034,
        0x63d9ce,
        0.006,
      );
    }
    shape(
      [
        [0, 0.15, 0, 0.035, 0.07],
        [0, h * 0.7, 0, 0.036, big ? 0.094 : 0.06],
        [0, h * 0.88, 0.029, 0.032, big ? 0.121 : 0.064],
        [0, h, 0.092, 0.004, 0.006],
      ],
      big ? 0x85b9c7 : edge,
      6,
    );
    for (const a of [-1, 1])
      for (let i = 0; i < 3; i++)
        rod(
          [0.039 * a, 0.19 + i * 0.084, 0],
          [0.039 * a, 0.242 + i * 0.084, 0.027],
          0.014,
          0xf4d37e,
        );
  } else if (id === "buckler") {
    shape(
      [
        [0, 0, -0.075, 0.35, 0.35],
        [0, 0, -0.045, 0.419, 0.419],
        [0, 0, 0.026, 0.416, 0.416],
        [0, 0, 0.102, 0.14, 0.14],
      ],
      brass,
      16,
      "z",
    );
    shape(
      [
        [0, 0, 0.04, 0.385, 0.385],
        [0, 0, 0.105, 0.18, 0.18],
      ],
      0x265150,
      16,
      "z",
    );
    for (let j = 0; j < 12; j++) {
      const a = (j * PI) / 6,
        x = sin(a),
        y = cos(a);
      rod([x * 0.35, y * 0.35, 0.06], [x * 0.35, y * 0.35, 0.082], 0.018, edge);
      if (j % 3 === 0)
        rod([0, 0, 0.136], [x * 0.32, y * 0.32, 0.08], 0.041, brass, 0.009);
    }
    rod([0, 0, 0.105], [0, 0, 0.184], 0.11, iron, 0.066, 10);
  } else if (id === "spear" || id === "wand") {
    const staff = id === "wand",
      h = staff ? 0.92 : 1.32;
    rod([0, -0.64, 0], [0, h, 0], 0.038, oak, 0.031, 8);
    rod([0, -0.72, 0], [0, -0.58, 0], 0.02, brass, 0.052);
    for (let j = 0; j < 5; j++)
      rod(
        [0, h - j * 0.066, 0],
        [0, h + 0.042 - j * 0.066, 0],
        0.051,
        j % 2 ? band : brass,
      );
    if (staff) {
      for (const k of [-1, 1]) {
        rod([0, h, 0], [k * 0.144, h + 0.18, 0], 0.054, wood, 0.032);
        rod(
          [k * 0.144, h + 0.18, 0],
          [k * 0.098, h + 0.36, 0],
          0.032,
          brass,
          0.006,
        );
      }
      shape(
        [
          [0, h + 0.08, 0, 0.01, 0.01],
          [0, h + 0.24, 0, 0.082, 0.082],
          [0, h + 0.412, 0, 0.001, 0.001],
        ],
        0x57f6ee,
        5,
      );
    } else
      shape(
        [
          [0, h, 0, 0.032, 0.026],
          [0, h + 0.12, 0, 0.097, 0.039],
          [0, h + 0.48, 0, 0.002, 0.004],
        ],
        edge,
        5,
      );
  } else if (id === "waraxe") {
    rod([0, -0.23, 0], [0, 0.87, 0], 0.045, wood, 0.053);
    shape(
      [
        [0, 0.78, -0.164, 0.053, 0.048],
        [0, 0.746, 0.04, 0.09, 0.115],
        [0, 0.71, 0.23, 0.058, 0.154],
        [0, 0.61, 0.36, 0.047, 0.318],
      ],
      iron,
      7,
      "z",
    );
    shape(
      [
        [0, 0.61, 0.35, 0.048, 0.32],
        [0, 0.61, 0.434, 0.007, 0.297],
      ],
      edge,
      7,
      "z",
    );
    for (const y of [-0.21, 0.42, 0.53, 0.88])
      rod([0, y, 0], [0, y + 0.06, 0], 0.061, brass);
    rod([-0.092, 0.75, 0], [0.092, 0.75, 0], 0.056, brass);
  } else if (id === "arrow") {
    rod([0, 0, -0.52], [0, 0, 0.18], 0.019, oak);
    rod([0, 0, 0.14], [0, 0, 0.32], 0.055, iron, 0.001);
    block(0, 0, -0.46, 0.016, 0.105, 0.15, 0xecc675);
  } else if (ranged(id)) {
    const s = id === "recurve" ? 0.57 : id === "bow" ? 0.7 : 0.93;
    for (const k of [-s, s]) {
      rod([0, 0, 0], [0, k * 0.46, 0.05], 0.046, wood, 0.04);
      rod([0, k * 0.46, 0.05], [0, k * 0.9, 0.27], 0.041, oak, 0.025);
      if (id === "recurve")
        rod([0, k, 0.25], [0, k * 1.22, 0.075], 0.037, 0x68b4ae, 0.017);
      rod([0, k * 0.9, 0.27], [0, k, 0.25], 0.03, brass, 0.012);
    }
    rod([0, s, 0.25], [0, -s, 0.25], 0.006, edge);
  } else if (id === "knife" || id === "sword") {
    rod([0, -0.2, 0], [0, 0.11, 0], 0.042, band);
    block(0, 0.106, 0, 0.061, 0.054, 0.34, brass);
    shape(
      [
        [0, 0.13, 0, 0.035, 0.092],
        [0, id === "knife" ? 0.34 : 0.86, 0, 0.026, 0.067],
        [0, id === "knife" ? 0.49 : 1.04, 0, 0.006, 0.003],
      ],
      edge,
      5,
    );
  } else if (
    id === "flyRod" ||
    id === "rod" ||
    id === "reel" ||
    id === "spinner"
  ) {
    if (id === "flyRod") {
      for (let i = 0; i < 4; i++)
        rod(
          [0, 0.31 + i * 0.11, 0.02],
          [0, 0.35 + i * 0.11, 0.02],
          0.041,
          i % 2 ? brass : 0x5ba993,
        );
      rod([-0.046, 0.14, 0], [0.046, 0.14, 0], 0.115, brass);
      rod([-0.061, 0.14, 0], [0.061, 0.14, 0], 0.072, 0x459e93);
    }
    rod([0, -0.23, 0], [0, 2.4, 0.11], 0.036, oak, 0.008);
    rod(
      [-0.05, 0.14, 0],
      [0.05, 0.14, 0],
      0.082,
      id === "spinner" ? 0x68b4ae : id === "reel" ? brass : band,
    );
  } else {
    rod([0, -0.24, 0], [0, 0.77, 0], 0.035, wood, 0.044);
    block(0, 0.69, 0, 0.13, 0.14, 0.192, metal);
    if (id === "axe" || id === "steelaxe" || id === "bronzeAxe")
      shape(
        [
          [0, 0.697, 0.07, 0.065, 0.09],
          [0, 0.67, 0.26, 0.046, 0.19],
          [0, 0.67, 0.33, 0.012, 0.22],
        ],
        metal,
        6,
        "z",
      );
    else
      for (const s of [-1, 1])
        rod([0, 0.698, 0], [0, 0.55, s * 0.42], 0.084, metal, 0.012);
  }
  if (id === "sword" || id === "knife") {
    rod([0, -0.235, 0], [0, -0.174, 0], 0.065, brass, 0.05);
    for (let i = 0; i < 4; i++)
      rod([0, -0.155 + i * 0.067, 0], [0, -0.143 + i * 0.067, 0], 0.048, oak);
    if (id === "sword") {
      for (const s of [-1, 1]) {
        rod([0, 0.1, 0.132 * s], [0, 0.18, 0.26 * s], 0.044, brass, 0.017);
        rod([0.032 * s, 0.17, 0], [0.025 * s, 0.79, 0], 0.011, iron, 0.006);
      }
      rod([-0.063, 0.119, 0], [0.063, 0.119, 0], 0.049, 0x33b6a1);
    }
  }
  if (ranged(id)) {
    for (const side of [-1, 1])
      for (let i = 0; i < 3; i++)
        rod(
          [0, side * (0.06 + i * 0.05), 0.012],
          [0, side * (0.083 + i * 0.05), 0.016],
          0.053,
          id === "longbow" ? brass : band,
        );
  }
  if (load && (oneHand(id) || id === "greatblade" || id === "paired")) {
    const g = load.gear;
    if (g.grip === "counterGrip")
      for (let i = 0; i < 5; i++)
        rod(
          [0, -0.16 + i * 0.042, 0],
          [0, -0.13 + i * 0.042, 0],
          0.057,
          i % 2 ? 0xe1b75c : 0x93452a,
        );
    if (g.guard === "splitGuard")
      for (const a of [-1, 1])
        rod([0, 0.08, 0], [0, 0.21, 0.21 * a], 0.052, 0x73b6c7, 0.009);
    if (g.edge === "stormEdge" || load.effects?.rime) {
      const hue = load.effects?.rime ? 0x8dfcff : 0xe0a2ff;
      for (const a of [-1, 1])
        for (let j = 0; j < 5; j++)
          rod(
            [a * 0.034, 0.16 + j * 0.043, 0],
            [a * 0.034, 0.191 + j * 0.043, 0.04 * (j % 2 ? 1 : -1)],
            0.019,
            hue,
          );
    }
  }
  if (id.startsWith("steel")) {
    for (let i = 0; i < 3; i++)
      rod([0, 0.33 + 0.072 * i, 0], [0, 0.363 + 0.072 * i, 0], 0.052, brass);
  }
  return finish();
}
export function fieldArt(
  scene: T.Scene,
  hand: T.Bone,
  spine: T.Bone,
  l: Survival,
  offhand: T.Bone,
) {
  const group = new T.Group();
  scene.add(group);
  const updateKeepers = keeperArt(group, model);
  const ground = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });
  // Dither only props crossing the camera ray, keeping opaque depth and
  // a single draw per station. Use vertex colours to identify the flames.
  const heat = { value: 0 };
  function campMaterial() {
    const mat = ground.clone();
    const coverage = { value: 1 };
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uHeat = heat;
      shader.uniforms.uCoverage = coverage;
      shader.vertexShader =
        "uniform float uHeat; varying float ember;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
          ember = step(0.99, color.r) * (1.-step(0.09,color.b));
          transformed.y += ember * (0.03 + 0.045*sin(position.x*19.+uHeat*8.0) + 0.025*sin(uHeat*13.+position.z*16.));
        `,
        );
      shader.fragmentShader =
        "uniform float uCoverage; varying float ember;\n" +
        shader.fragmentShader
          .replace(
            "#include <color_fragment>",
            `#include <color_fragment>
          if(uCoverage < 1. && fract(52.982 * fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))>uCoverage) discard;
        `,
          )
          .replace(
            "#include <emissivemap_fragment>",
            `#include <emissivemap_fragment>
          totalEmissiveRadiance += ember * diffuseColor.rgb * 2.4;
        `,
          );
    };
    return { mat, coverage };
  }
  const camp = new Map<Station, { m: T.Mesh; coverage: { value: number } }>();
  let socket = "";
  const gear = new Map<Item, T.Mesh>();
  const shield = new T.Mesh(implement("buckler"), ground);
  const twin = new T.Mesh(implement("paired"), ground);
  const upAxis = new T.Vector3(0, 1, 0),
    gripDir = new T.Vector3();
  twin.position.set(0, -0.294, 0);
  twin.rotation.set(-2.06, 0, 0.26);
  offhand.add(shield, twin);
  shield.position.set(-0.125, -0.185, -0.09);
  const animals = (Object.keys(beasts) as Species[]).map((id) => {
    const geo =
      id === "wolf" || id === "stag"
        ? animal(id === "wolf")
        : wildForm(model(), id);
    const step = new T.InstancedBufferAttribute(new Float32Array(12), 1);
    geo.setAttribute("gait", step);
    const mat = ground.clone();
    mat.onBeforeCompile = (s) => {
      s.vertexShader =
        "attribute float gait;\n" +
        s.vertexShader.replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
       float swing=sin(gait)*sign(position.x*position.z);
       float blend=1.-smoothstep(.06,.68,position.y);
       transformed.z+=.24*swing*blend;
       transformed.y+=.14*max(0.,cos(gait)*sign(position.x*position.z))*blend;`,
        );
    };
    const mesh = new T.InstancedMesh(geo, mat, 12);
    // Expand the local bind pose by the maximum leg displacement so the
    // camera and directional light can reject whole off-axis herds safely.
    geo.computeBoundingSphere();
    geo.boundingSphere!.radius += 0.3;
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    group.add(mesh);
    return { id, mesh, step };
  });
  const marker = new T.Mesh(
    new T.OctahedronGeometry(0.082),
    new T.MeshBasicMaterial({ color: 0xffe6a8 }),
  );
  group.add(marker);
  const arrows = new T.InstancedMesh(implement("arrow"), ground, 3);
  arrows.frustumCulled = false;
  group.add(arrows);
  const stones = (Object.keys(risks) as Zone[]).map((zone) => {
    const mesh = new T.InstancedMesh(terrainRisk(model(), zone), ground, 9);
    mesh.receiveShadow = true;
    group.add(mesh);
    return { mesh, zone };
  });
  const sigil = new T.MeshBasicMaterial({
    color: 0xff773e,
    transparent: true,
    depthWrite: false,
    opacity: 0.76,
    side: T.DoubleSide,
  });
  const bandMesh = new T.Mesh(
    new T.RingGeometry(0.961, 1, 40).rotateX(-PI / 2),
    sigil,
  );
  const lane = new T.Mesh(
    new T.PlaneGeometry(1, 1).rotateX(-PI / 2),
    sigil.clone(),
  );
  lane.material.opacity = 0.32;
  const claw = new T.Mesh(
    new T.RingGeometry(0.04, 1, 32, 1, 0, PI).rotateX(-PI / 2).rotateY(PI),
    lane.material.clone(),
  );
  group.add(claw);
  const rim = new T.Mesh(bandMesh.geometry, sigil);
  const stars = model();
  for (let i = -1; i <= 1; i++)
    stars.shape(
      [
        [i * 0.124, 0, 0, 0.008, 0.008],
        [i * 0.124, 0.102, 0, 0.067, 0.067],
        [i * 0.17, i ? 0.261 : 0.365, 0, 0.002, 0.002],
      ],
      0xffbd48,
      5,
    );
  const crowns = new T.InstancedMesh(
    stars.finish(),
    new T.MeshBasicMaterial({ vertexColors: true }),
    9,
  );
  crowns.frustumCulled = false;
  const spark = model();
  spark.shape(
    [
      [0, 0, -1.28, 0.007, 0.007],
      [0, 0, -0.1, 0.16, 0.16],
      [0, 0, 0.17, 0.008, 0.008],
    ],
    0x84ffef,
    6,
    "z",
  );
  for (let j = 0; j < 6; j++)
    spark.rod(
      [0, 0, 0.083],
      [0.29 * sin((j * PI) / 3), 0.29 * cos((j * PI) / 3), -0.82],
      0.051,
      0x25bdd9,
      0.004,
      4,
    );
  const bolts = new T.InstancedMesh(
    spark.finish(),
    new T.MeshBasicMaterial({ vertexColors: true }),
    3,
  );
  bolts.frustumCulled = false;
  group.add(bandMesh, lane, rim, crowns, bolts);
  const dot = new T.Object3D(),
    color = new T.Color();
  const bob = new T.Mesh(
    new T.SphereGeometry(0.094, 8, 6),
    new T.MeshBasicMaterial({ color: 0xffae45 }),
  );
  const line = new T.Line(
    new T.BufferGeometry().setAttribute(
      "position",
      new T.BufferAttribute(new Float32Array(6), 3),
    ),
    new T.LineBasicMaterial({
      color: 0xffecb2,
      transparent: true,
      opacity: 0.76,
    }),
  );
  line.frustumCulled = false;
  group.add(bob, line);
  const armour = new Map<Item, T.Mesh>();
  const quiver = new T.Mesh(backQuiver(), ground);
  spine.add(quiver);
  const tip = new T.Vector3();
  function syncCamp(p: Position, yaw: number, placing = false) {
    for (const [id, entry] of camp)
      if (!l.stations[id]) entry.m.visible = false;
    for (const [key, q] of Object.entries(l.stations)) {
      const id = key as Station;
      let entry = camp.get(id);
      if (!entry) {
        const { mat, coverage } = campMaterial();
        const m = new T.Mesh(workstation(id), mat);
        m.receiveShadow = m.castShadow = true;
        group.add(m);
        entry = { m, coverage };
        camp.set(id, entry);
      }
      const { m, coverage } = entry;
      m.position.copy(q);
      m.visible = distance(p, q) < 56;
      const dx = q.x - p.x,
        dz = q.z - p.z,
        along = dx * sin(yaw) + dz * cos(yaw);
      const side = Math.abs(dx * cos(yaw) - dz * sin(yaw));
      coverage.value =
        !placing && along > 0 && along < 5.4
          ? T.MathUtils.smoothstep(side, 0.68, 1.26)
          : 1;
      if (coverage.value === 0) m.visible = false;
    }
  }
  // The full-size hologram is rendered only when the chosen spot changes.
  const ghost = new T.Group();
  scene.add(ghost);
  const ring = new T.Mesh(
    new T.RingGeometry(0.95, 1, 48),
    new T.MeshBasicMaterial({
      color: 0xbaffd0,
      side: T.DoubleSide,
      depthTest: false,
      transparent: true,
      opacity: 0.8,
    }),
  );
  ring.rotation.x = -Math.PI * 0.5;
  ring.position.y = 0.12;
  ghost.add(ring);
  ghost.visible = false;
  const sample = new T.Mesh(
    new T.BufferGeometry(),
    new T.MeshLambertMaterial({
      vertexColors: true,
      emissive: 0x155345,
      color: 0xd5ffeb,
      transparent: true,
      opacity: 0.88,
      side: T.DoubleSide,
    }),
  );
  ghost.add(sample);
  let sampleId: Station | undefined,
    dirty = 0;
  function preview(id?: Station, q?: Position) {
    ghost.visible = !!(id && q);
    dirty = 2;
    if (!id || !q) return;
    if (sampleId !== id) {
      sample.geometry.dispose();
      sample.geometry = workstation(id);
      sampleId = id;
    }
    ghost.position.copy(q);
    syncCamp(q, 0, true);
  }
  function placement() {
    if (!ghost.visible) return;
    const changed = dirty > 0;
    if (changed) dirty--;
    return { point: ghost.position, changed };
  }
  const flecks = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial(),
    52,
  );
  flecks.frustumCulled = false;
  const trailPos = new T.BufferAttribute(new Float32Array(36), 3);
  const trail = new T.Line(
    new T.BufferGeometry().setAttribute("position", trailPos),
    new T.LineBasicMaterial({
      color: 0xffebbd,
      opacity: 0.71,
      transparent: true,
    }),
  );
  trail.frustumCulled = false;
  group.add(trail, flecks);
  const shelf = new T.InstancedMesh(
    new T.CylinderGeometry(1.45, 1.26, 0.14, 8),
    new T.MeshStandardMaterial({
      color: 0xb5edff,
      roughness: 0.22,
      transparent: true,
      opacity: 0.81,
    }),
    12,
  );
  shelf.frustumCulled = false;
  group.add(shelf);
  const signs = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshStandardMaterial({ roughness: 1 }),
    240,
  );
  signs.frustumCulled = false;
  group.add(signs);
  function mark(
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
    a: number,
    col: number,
  ) {
    if (signs.count >= 240) return;
    dot.position.set(x, y, z);
    dot.scale.set(sx, sy, sz);
    dot.rotation.set(0, a, 0.05);
    dot.updateMatrix();
    signs.setMatrixAt(signs.count, dot.matrix);
    signs.setColorAt(signs.count++, color.setHex(col));
  }
  const edgePoint = new T.Vector3();
  let samples = 0;
  function update(
    p: Position,
    foes: Encounters,
    held: Item | undefined,
    job: Work | undefined,
    time: number,
    hidden: boolean,
    yaw: number,
    victim?: Beast,
    blocked = false,
  ) {
    group.visible = !hidden;
    if (!hidden) updateKeepers(foes, p, time);
    shelf.count = 0;
    if (!foes.depths.vault)
      for (const q of foes.ice) {
        dot.position.set(q.x, q.y - 0.058, q.z);
        dot.rotation.set(0, q.x, 0);
        dot.scale.set(1, 1, 1);
        dot.updateMatrix();
        shelf.setMatrixAt(shelf.count++, dot.matrix);
      }
    if (shelf.count) shelf.instanceMatrix.needsUpdate = true;
    signs.count = 0;
    for (const { x, y, z } of foes.watch.sites.values()) {
      mark(x, y + 0.22, z, 0.51, 0.29, 0.32, 0, 0x66351d);
      for (const side of [-1, 1]) {
        mark(x + side * 0.23, y + 0.22, z, 0.066, 0.32, 0.34, 0, 0xe7b754);
        mark(x + side * 0.36, y + 0.28, z, 0.16, 0.18, 0.21, 0, 0x975b33);
      }
      mark(x, y + 0.47, z, 0.48, 0.12, 0.19, 0, 0x44655c);
      mark(
        x,
        y + 0.67 + sin(time * 3) * 0.055,
        z,
        0.05,
        0.1,
        0.05,
        0,
        0xffe59c,
      );
    }
    if (!foes.depths.vault)
      for (const t of foes.trail.signs) {
        if (distance(p, t) > 19 || t.type === "call") continue;
        const { x, y, z, angle: a, type: k } = t;
        if (k === "blood") {
          mark(x, y + 0.044, z, 0.105, 0.017, 0.08, a, 0x8a291a);
          mark(x + 0.1, y + 0.045, z + 0.12, 0.049, 0.018, 0.063, a, 0x812516);
        } else if (k === "spoor" || k === "scrape" || k === "grazing") {
          for (const side of [-1, 1])
            mark(
              x + side * 0.075 * cos(a),
              y + 0.037,
              z - side * 0.075 * sin(a),
              0.046,
              0.025,
              k === "scrape" ? 0.24 : 0.11,
              a + 0.22 * side,
              k === "grazing" ? 0xc19e45 : 0x473426,
            );
        } else if (k === "nest" || k === "snare" || k === "den") {
          const r = k === "den" ? 0.65 : 0.28;
          for (let i = 0; i < 8; i++) {
            const b = i * Math.PI * 0.25;
            mark(
              x + sin(b) * r,
              y + 0.05,
              z + cos(b) * r,
              r * 0.56,
              k === "den" ? 0.45 : k === "nest" ? 0.11 : 0.04,
              r * 0.21,
              b,
              k === "snare" ? 0xeedc98 : 0x846943,
            );
          }
          if (k !== "snare")
            mark(
              x,
              y + 0.07,
              z,
              r,
              0.07,
              r,
              0,
              k === "den" ? 0x211917 : 0xf2e9c2,
            );
        } else {
          if (k !== "antler")
            mark(
              x,
              y + 0.12,
              z,
              0.25,
              0.2,
              k === "carcass" ? 0.49 : 0.18,
              a,
              0x883f32,
            );
          if (k !== "bait")
            for (let j = 0; j < 4; j++)
              mark(
                x + 0.09 * j,
                y + 0.14,
                z,
                0.044,
                0.07,
                0.29,
                a + j * 0.3,
                0xe6dbad,
              );
        }
      }
    signs.instanceMatrix.needsUpdate = true;
    if (signs.instanceColor) signs.instanceColor.needsUpdate = true;
    const coat = l.gear.coat;
    if (coat && !armour.has(coat)) {
      const mesh = new T.Mesh(
        protection(coat !== "coat", coat === "scale"),
        ground,
      );
      armour.set(coat, mesh);
      spine.add(mesh);
    }
    for (const [id, m] of armour) m.visible = id === coat;
    twin.visible = held === "paired" && !job;
    shield.visible = !job && !!held && !!l.gear.shield && oneHand(held);
    shield.rotation.set(
      foes.guarding ? -0.65 : 0.13,
      foes.guarding ? -0.13 : -1.42,
      0,
    );
    quiver.visible = ranged(l.gear.weapon) && !!loadedAmmo(l);
    const next = [
      l.gear.grip,
      l.gear.guard,
      l.gear.edge,
      !!l.effects?.rime,
    ].join("/");
    if (socket !== next) {
      socket = next;
      for (const m of gear.values()) {
        m.removeFromParent();
        m.geometry.dispose();
      }
      gear.clear();
    }
    for (const [id, m] of gear) m.visible = id === held;
    if (held && !gear.has(held)) {
      const m = new T.Mesh(fittedTool(held, l), ground);
      gear.set(held, m);
      hand.add(m);
      m.position.set(0, -0.294, 0);
      m.rotation.x = ranged(held)
        ? -1.42
        : held === "flyRod" ||
            held === "rod" ||
            held === "reel" ||
            held === "spinner"
          ? -1.57
          : -2.02;
      m.rotation.z = -0.22;
    }
    if (held === "greatblade") {
      // Fit the hilt to both moving wrists instead of attaching a second sword.
      const blade = gear.get(held)!;
      offhand.localToWorld(gripDir.set(0, -0.294, 0));
      hand.worldToLocal(gripDir);
      gripDir.subVectors(blade.position, gripDir).normalize();
      blade.quaternion.setFromUnitVectors(upAxis, gripDir);
    }
    heat.value = time;
    if (!foes.depths.vault) syncCamp(p, yaw);
    else for (const entry of camp.values()) entry.m.visible = false;
    if (hidden) return;
    flecks.count = 0;
    for (const x of foes.bursts)
      for (let i = 0; i < 8; i++) {
        const a = i * 2.4,
          r = x.age * (2 + i * 0.18);
        dot.position.set(
          x.x + sin(a) * r,
          x.y + r * 0.84 - 5 * x.age * x.age,
          x.z + cos(a) * r,
        );
        dot.scale.set(0.022, 0.061, 0.022).multiplyScalar(1 - x.age * 2);
        dot.rotation.set(a, a, 0);
        dot.updateMatrix();
        flecks.setColorAt(
          flecks.count,
          color.setHex(x.metal ? 0xffdb69 : i % 2 ? 0xffedbe : 0xcf9665),
        );
        flecks.setMatrixAt(flecks.count++, dot.matrix);
      }
    if (foes.dodging)
      for (let i = 0; i < 10; i++) {
        const a = 2.4 * i,
          r = 0.3 + foes.dodging * 1.8;
        dot.position.set(
          p.x + sin(a) * r,
          p.y + 0.05 + i * 0.022,
          p.z + cos(a) * r,
        );
        dot.scale.setScalar(0.04 + (i % 3) * 0.02);
        dot.updateMatrix();
        flecks.setColorAt(flecks.count, color.setHex(0xb8a17f));
        flecks.setMatrixAt(flecks.count++, dot.matrix);
      }
    flecks.visible = !!flecks.count;
    if (flecks.count)
      flecks.instanceMatrix.needsUpdate =
        flecks.instanceColor!.needsUpdate = true;
    if (
      held &&
      oneHand(held) &&
      foes.cooldown > 0 &&
      foes.cooldown / foes.duration > 0.19 &&
      !job
    ) {
      gear
        .get(held)!
        .localToWorld(
          edgePoint.set(
            0,
            held === "knife" ? 0.45 : held === "spear" ? 1.75 : 1,
            0,
          ),
        );
      const a = trailPos.array;
      a.copyWithin(3, 0, 33);
      trailPos.setXYZ(0, edgePoint.x, edgePoint.y, edgePoint.z);
      samples = Math.min(12, samples + 1);
      trail.geometry.setDrawRange(0, samples);
      trailPos.needsUpdate = true;
    } else samples = 0;
    trail.visible = samples > 1;
    marker.visible = !!victim;
    if (victim) {
      marker.position.set(
        victim.x,
        victim.y +
          (victim.keeper
            ? 3.55
            : (beasts[victim.species].form === "hart"
                ? 2.5
                : beasts[victim.species].form === "ram"
                  ? 2.01
                  : 1.75) *
              beasts[victim.species].size *
              (victim.elite ? 1.18 : 1)) +
          Math.sin(time * 4) * 0.045,
        victim.z,
      );
      marker.rotation.y = time * 2;
      marker.material.color.setHex(
        blocked ? 0x8795a3 : victim.windup ? 0xff6548 : 0xffe6a8,
      );
    }
    for (const { id, mesh, step } of animals) {
      mesh.count = 0;
      for (const c of foes.herd.values()) {
        if (c.keeper || c.species !== id || distance(p, c) > 33) continue;
        const size = beasts[id].size * (c.elite ? 1.18 : c.young ? 0.69 : 1),
          move = attacks[beasts[id].pattern];
        const daze = c.stagger > 0 ? Math.sin(time * 23) * 0.12 : 0;
        dot.scale.setScalar(size);
        const snap = sin((Math.PI * c.lunge) / 0.27),
          crouch = sin((PI * c.windup) / move.tell);
        const charge =
          beasts[id].pattern === "rush"
            ? 1.12
            : beasts[id].pattern === "rake"
              ? 0.75
              : 0.3;
        const recoil = Math.max(0, c.flash) * 0.56;
        const resting = !c.angry && !c.moving && c.idle === "sleep";
        if (resting) dot.scale.y *= 0.57;
        const grazing =
          !c.angry &&
          !c.moving &&
          ["graze", "drink", "feeding"].includes(c.idle || "");
        const bracing = c.windup > 0 ? 1 - c.windup / move.tell : 0;
        dot.scale.y *= 1 - 0.09 * crouch + 0.055 * snap;
        dot.scale.z *= 1 + 0.075 * crouch;
        const forward =
          charge * snap - (c.moon ? 0.27 : 0.16) * crouch - recoil;
        dot.rotation.set(
          (beasts[id].pattern === "spit" ? -0.29 : 0.21) * crouch -
            0.14 * snap +
            (grazing ? 0.17 + 0.06 * sin(time * 4) : 0) -
            recoil,
          c.angle +
            (beasts[id].pattern === "sweep" ? snap * 2.7 - crouch * 0.68 : 0),
          daze +
            (beasts[id].pattern === "rake" ? Math.sin(bracing * PI) * 0.22 : 0),
          "YXZ",
        );
        dot.position.set(
          c.x + sin(c.angle) * forward,
          c.y +
            0.04 +
            (c.moving ? 0.03 * Math.cos(c.stride * 2) : 0) +
            snap * (beasts[id].pattern === "rake" ? 0.51 : 0.08) -
            crouch * 0.045,
          c.z + cos(c.angle) * forward,
        );
        dot.updateMatrix();
        const i = mesh.count++;
        mesh.setMatrixAt(i, dot.matrix);
        mesh.setColorAt(
          i,
          color
            .setHex(
              c.flash > 0
                ? 0xff7350
                : c.windup
                  ? 0xffbf8c
                  : c.stagger
                    ? 0xace9ff
                    : c.moon
                      ? 0x88d9ff
                      : c.elite
                        ? 0xffdf8a
                        : c.burn
                          ? palette.fire
                          : c.chill
                            ? palette.frost
                            : c.rooted
                              ? palette.nature
                              : c.hp < 0.4 * fullHealth(id, c.elite)
                                ? 0xebbbad
                                : 0xffffff,
            )
            .multiplyScalar(
              c.flash > 0 ? 3 : c.windup || c.elite || c.stagger ? 2 : 1,
            ),
        );
        step.setX(i, c.moving ? c.stride : 0);
      }
      for (const { c, left } of foes.falls) {
        if (c.species !== id) continue;
        const t = Math.min(1, (1.6 - left) * 2.75);
        dot.rotation.set(0.09, c.angle, t * 1.52, "YXZ");
        dot.position.set(c.x, c.y + 0.22 * t - Math.max(0, 0.58 - left), c.z);
        dot.scale.setScalar(beasts[id].size * (c.elite ? 1.18 : 1));
        dot.updateMatrix();
        step.setX(mesh.count, 0);
        mesh.setColorAt(mesh.count, color.setHex(0xc9bdab));
        mesh.setMatrixAt(mesh.count++, dot.matrix);
      }
      mesh.visible = mesh.count > 0;
      if (mesh.count) {
        mesh.computeBoundingSphere();
        mesh.instanceMatrix.needsUpdate = step.needsUpdate = true;
        mesh.instanceColor!.needsUpdate = true;
      }
    }
    dot.scale.setScalar(1);
    dot.rotation.set(0, 0, 0);
    for (const { mesh, zone } of stones) {
      mesh.count = 0;
      if (!foes.depths.vault)
        for (const q of foes.hazards.patches)
          if (q.zone === zone) {
            dot.position.copy(q);
            dot.updateMatrix();
            mesh.setMatrixAt(mesh.count++, dot.matrix);
          }
      mesh.visible = !!mesh.count;
      if (mesh.visible) {
        mesh.computeBoundingSphere();
        mesh.instanceMatrix.needsUpdate = true;
      }
    }
    const contact = !foes.depths.vault && foes.hazards.active;
    rim.visible = !!contact;
    if (contact) {
      rim.position.set(contact.x, contact.y + 0.13, contact.z);
      rim.scale.setScalar(1.65);
    }
    claw.visible = lane.visible = bandMesh.visible = false;
    crowns.count = 0;
    for (const c of foes.herd.values()) {
      if (c.elite) {
        dot.rotation.y = time;
        dot.position.set(c.x, c.y + 1.92, c.z);
        dot.updateMatrix();
        crowns.setMatrixAt(crowns.count++, dot.matrix);
      }
      if (!c.windup) continue;
      const kind = c.pattern ?? beasts[c.species].pattern,
        attack = attacks[kind];
      const round = kind === "sweep" || kind === "bite";
      const mark =
        c.keeper === "reef" && round ? claw : round ? bandMesh : lane;
      mark.visible = true;
      const d = round ? 0 : attack.reach / 2;
      mark.position.set(
        c.x + sin(c.locked) * d,
        c.y + 0.13,
        c.z + cos(c.locked) * d,
      );
      mark.rotation.y =
        c.locked + (mark === claw ? ((c.claw ?? 1) * PI) / 3 : 0);
      if (round) mark.scale.setScalar(attack.reach);
      else
        mark.scale.set(
          kind === "spit" ? 1.56 : kind === "rush" ? 1.92 : 2.76,
          1,
          attack.reach,
        );
      mark.material.opacity =
        (round && mark !== claw ? 0.65 : 0.17) +
        0.29 * (1 - c.windup / attack.tell);
      mark.material.color.setHex(
        c.windup < 0.19 ? 0xffca74 : c.moon ? 0x75daff : 0xff5635,
      );
    }
    if (crowns.count) crowns.instanceMatrix.needsUpdate = true;
    crowns.visible = !!crowns.count;
    dot.rotation.set(0, 0, 0);
    arrows.count = bolts.count = 0;
    for (const a of foes.arrows) {
      dot.position.copy(a);
      dot.lookAt(a.x + a.vx, a.y + a.vy, a.z + a.vz);
      dot.updateMatrix();
      const pool = a.kind === "magic" ? bolts : arrows;
      if (a.element)
        bolts.setColorAt(
          pool.count,
          color.setHex(palette[a.element]).multiplyScalar(2),
        );
      pool.setMatrixAt(pool.count++, dot.matrix);
    }
    if (arrows.count) arrows.instanceMatrix.needsUpdate = true;
    arrows.visible = !!arrows.count;
    bolts.visible = !!bolts.count;
    if (bolts.count) {
      bolts.instanceMatrix.needsUpdate = true;
      if (bolts.instanceColor) bolts.instanceColor.needsUpdate = true;
    }
    bob.visible = line.visible = !!job && fishing(job.target);
    if (job && bob.visible && held) {
      const m = gear.get(held)!;
      m.localToWorld(tip.set(0, 2.4, 0.11));
      bob.position.copy(job.target);
      bob.position.y +=
        0.075 +
        Math.sin(time * 10) * (job.elapsed >= job.duration ? 0.19 : 0.04);
      const pos = line.geometry.attributes.position;
      pos.setXYZ(0, tip.x, tip.y, tip.z);
      pos.setXYZ(1, bob.position.x, bob.position.y, bob.position.z);
      pos.needsUpdate = true;
    }
  }
  return { group, update, preview, placement, syncCamp };
}
