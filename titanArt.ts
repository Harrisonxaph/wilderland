import { Vector3 } from "three";
import { worldPoint, tailX, type Colossus } from "./colossi.ts";
type P = [number, number, number];
type Joint = [number, number, number, number];
type Face = (a: P, b: P, c: P, tone: number, gain?: number) => void;
const bone = 0xd6c6a5,
  sun = 0xefe1ba,
  root = 0x92805f,
  shade = 0x705e45,
  black = 0x241e1a;
const { sin, cos, PI } = Math;

// Local +Z points toward the snout. The vertebrae are supported by the
// rib arches. Their feet and the lower jaw follow the actual terrain.
export function carveColossus(
  s: Colossus,
  face: Face,
  rand: () => number,
  floor: (x: number, z: number) => number,
) {
  const crown = s.kind === "skyhorn",
    hand = s.wear > 0.5 ? 1 : -1;
  function soil(x: number, z: number) {
    const p = worldPoint(s, x, z);
    return floor(p.x, p.z) - s.y;
  }
  function join(a: P[], b: P[], tone: number) {
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length,
        t = 0.87 + 0.13 * rand();
      face(a[i], a[j], b[j], tone, t);
      face(a[i], b[j], b[i], tone, t);
    }
  }
  function cap(a: P[], tone: number) {
    for (let i = 2; i < a.length; i++) face(a[0], a[i - 1], a[i], tone);
  }
  // Carry the previous normal along the shaft, retaining facets at bends.
  function shaft(path: Joint[], tone = bone, n = 7, fluted = false) {
    let last: P[] = [];
    const axis = new Vector3(),
      u = new Vector3(0, 1, 0),
      v = new Vector3();
    for (let j = 0; j < path.length; j++) {
      const [x, y, z, r] = path[j],
        a = path[Math.max(0, j - 1)],
        b = path[Math.min(path.length - 1, j + 1)];
      axis.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
      if (Math.abs(axis.dot(u)) > 0.98)
        u.set(
          Math.abs(axis.x) < 0.8 ? 1 : 0,
          0,
          Math.abs(axis.x) < 0.8 ? 0 : 1,
        );
      v.crossVectors(axis, u).normalize();
      u.crossVectors(v, axis);
      const loop: P[] = Array.from({ length: n }, (_, i) => {
        const t = (2 * PI * i) / n,
          k = r * (0.96 + rand() * 0.08) * (fluted && i % 2 ? 0.76 : 1);
        return [
          x + k * (u.x * cos(t) + v.x * sin(t)),
          y + k * (u.y * cos(t) + v.y * sin(t)),
          z + k * (u.z * cos(t) + v.z * sin(t)),
        ];
      });
      if (!j) cap(loop, root);
      else join(last, loop, tone);
      last = loop;
    }
    cap(last, sun);
  }
  const h = soil(0, 16) - 0.28;
  // Large bony plates above the eyes, broad cheeks, tapered nasal cavity.
  const rows = [
    [10, 4.7, 2.4, 2.9],
    [12, 5.3, 4.9, 4.5],
    [15, 5.8, 5.9, 5.35],
    [17, 5.8, 5.65, 5.02],
    [19, 5.3, 4.47, 4],
    [20.7, 4.6, 3.35, 3.1],
    [23, 4, 2.78, 2.48],
    [25.5, 3.6, 2.36, 2.2],
    [26, 3.55, 1.88, 1.8],
  ];
  let prev: P[] = [];
  for (const [z, y, w, r] of rows) {
    const loop: P[] = Array.from({ length: 20 }, (_, i) => {
      const t = (PI * i) / 10,
        k = 0.96 + 0.08 * rand();
      return [w * cos(t) * k, h + y + r * sin(t) * k, z + 0.24 * rand()];
    });
    if (prev.length) join(prev, loop, bone);
    else cap(loop, root);
    prev = loop;
  }
  cap(prev, root);
  function socket(
    side: number,
    x: number,
    y: number,
    z: number,
    w: number,
    r: number,
    angle: number,
  ) {
    const ring = (size: number, d: number): P[] =>
      Array.from({ length: 16 }, (_, i) => {
        const t = (i * PI) / 8,
          u = w * size * cos(t);
        return [
          side * (x + u * cos(angle) + d * sin(angle)),
          h + y + r * size * sin(t) + u * 0.21,
          z - u * sin(angle) + d * cos(angle),
        ];
      });
    const inset = w > 1 ? 0.86 : 0.22;
    const a = ring(1.38, -1.45),
      b = ring(1.17, 0.54 + inset),
      c = ring(0.94, 0.82 + inset),
      d = ring(0.76, 0.11 + inset);
    join(a, b, bone);
    join(b, c, sun);
    join(c, d, shade);
    cap(d, black);
  }
  for (const side of [-1, 1]) {
    shaft(
      [
        [side * 3.1, h + 3.9, 12.4, 1.1],
        [side * 2.7, h + 5, 9.7, 0.93],
        [side * 1.7, h + 6.6, 9.3, 0.81],
        [side * 0.64, h + 7.82, 10.4, 0.75],
      ],
      root,
      8,
    );
    socket(side, 3.93, 6.65, 19.37, 1.91, 1.66, 0.81);
    socket(side, 0.84, 3.58, 26.26, 0.66, 1.27, 0.1);
    shaft(
      [
        [side * 5.2, h + 6.6, 15, 1],
        [side * 6.32, h + 4.4, 17.4, 0.85],
        [side * 4.92, h + 3.3, 20, 1],
        [side * 2.7, h + 3.2, 22, 0.86],
      ],
      bone,
      9,
    );
    shaft(
      [
        [side * 4.8, h + 4, 15, 1.1],
        [side * 4.3, soil(side * 4.3, 17) + 0.77, 17, 1.25],
        [side * 2.9, soil(side * 2.9, 22) + 0.4, 22, 0.76],
        [side * 1.6, soil(side * 1.6, 25) + 0.38, 25, 0.72],
        [0, soil(0, 26) + 0.2, 26, 0.61],
      ],
      root,
      8,
    );
    for (let i = 0; i < 8; i++) {
      if (rand() < 0.18) continue;
      const z = 20 + i * 0.75,
        x = side * (3.25 - i * 0.23),
        y = h + 3.4 - 0.15 * i;
      shaft(
        [
          [x, y, z, 0.54],
          [x + 0.09 * side, y - 1.42, z, 0.4],
          [
            x - 0.22 * side,
            y - 1.93 - rand() * 0.72,
            z + 0.22,
            crown ? 0.05 : 0.28,
          ],
        ],
        sun,
        6,
      );
    }
    if (crown) {
      // An asymmetric fan of weather-split horns, repeated in the dorsal spines.
      for (let i = 0; i < 3; i++) {
        const scale = side === hand && i === 1 ? 0.59 : 1,
          x = side * (4.5 - i * 1.65),
          z = 15.8 - i;
        shaft(
          [
            [x, h + 7, z, 1.57],
            [x + side * 2, h + 10, z - 0.7, 1.35],
            [x + side * (4.7 - i), h + 12.6, z - 1.7, 0.94],
            [
              x + side * (6.3 - i * 1.45),
              h + 12.6 + (3 + i) * scale,
              z - 3.1,
              0.64,
            ],
            [
              x + side * (7.1 - i * 1.94),
              h + 12.6 + (5.2 + 1.5 * i) * scale,
              z - 4.9,
              scale < 1 ? 0.56 : 0.06,
            ],
          ],
          i % 2 ? root : bone,
          12,
          true,
        );
      }
      if (side === 1)
        shaft(
          [
            [0, h + 7, 20.8, 1.21],
            [0, h + 9.4, 21.3, 0.96],
            [0, h + 12.6, 20.8, 0.47],
            [0, h + 14, 19.8, 0.04],
          ],
          sun,
          9,
        );
    } else {
      // One tusk broke before the tip curved back toward the sky.
      const tusk: Joint[] = [
        [side * 3, h + 4.7, 20.8, 1.36],
        [side * 4.3, h + 3.75, 23.4, 1.22],
        [side * 6.4, h + 2.86, 26.5, 1.04],
        [side * 9.24, h + 2.73, 29.3, 0.88],
        [side * 11.7, h + 3.68, 31, 0.74],
      ];
      if (side !== hand)
        tusk.push(
          [side * 13.1, h + 6.1, 32, 0.67],
          [side * 13.5, h + 9.2, 31.7, 0.49],
          [side * 12.3, h + 12.3, 30, 0.28],
          [side * 10.1, h + 14.4, 27.8, 0.033],
        );
      for (const joint of tusk) {
        joint[1] = Math.max(
          joint[1],
          soil(joint[0], joint[2]) + joint[3] + 2.35,
        );
      }
      shaft(tusk, sun, 11);
      shaft(
        [
          [side * 4.5, h + 7.86, 16, 1.62],
          [side * 7.7, h + 8.66, 14, 1.23],
          [side * 9.33, h + 9.4, 11, 0.83],
          [side * 9.6, h + 9.77, 7, 0.06],
        ],
        root,
        10,
        true,
      );
    }
  }
  // The highest point sits over the shoulders, then the back slopes down.
  const rear = soil(0, -19);
  const back = (v: number) =>
    h +
    (rear - h) * Math.max(0, (10 - v) / 29) +
    10.55 +
    2.62 * cos((v - 3) * 0.153) -
    Math.max(0, -v - 10) * 0.46;
  for (const { side, v, span, broken } of s.ribs) {
    const y = back(v),
      x = side * span,
      z = v - 1.1;
    const arc: Joint[] = [
      [0, y, v, 1.08],
      [0.35 * x, y + 0.24, v - 0.28, 0.93],
      [0.7 * x, y - 0.79, v - 0.67, 0.82],
      [0.95 * x, y - 3.18, v - 1, 0.71],
    ];
    if (!broken) {
      const g = soil(x, z);
      arc.push(
        [x * 1.035, (y + g) * 0.5, z, 0.63],
        [x, g + 1.52, z, 0.58],
        [0.946 * x, g - 1.42, z + 0.23, 0.49],
      );
    } else arc.push([x, y - 4.2 - rand() * 1.28, z, 0.67]);
    shaft(arc, bone, 8);
  }
  // Interlocking neck and spine cores keep the joints connected on slopes.
  shaft(
    [
      [0, h + 5, 12.5, 2.4],
      [0, h + 7.8, 11, 2.15],
      [0, back(11), 11, 1.77],
    ],
    bone,
    10,
  );
  const core: Joint[] = [];
  for (let i = 0; i <= 10; i++) {
    const v = 11.6 - i * 3.1;
    core.push([0, back(v), v, 1.25]);
  }
  for (let i = 0; i < 9; i++) {
    const v = -19 - i * 2.6,
      x = tailX(s, i),
      r = 2 - i * 0.19;
    core.push([
      x,
      soil(x, v) + r * 0.53 + (i === 0 ? 1.76 : i === 1 ? 0.67 : 0),
      v,
      0.64 * r,
    ]);
  }
  shaft(core, shade, 7);
  for (let i = 0; i < 11; i++) {
    const v = 11.6 - i * 3.1,
      y = back(v);
    shaft(
      [
        [0, y, v + 1.82, 1.52],
        [0, y + 0.13, v + 0.7, 1.9],
        [0, y, v - 0.85, 1.46],
        [0, back(v - 1.7), v - 1.7, 1.74],
      ],
      bone,
      9,
    );
    shaft(
      [
        [0, y + 0.3, v, 1.16],
        [0, y + 2.2, v - 0.45, 0.85],
        [hand * 0.31, y + (crown ? 5.3 : 2.9) + rand() * 1.23, v - 1.48, 0.13],
      ],
      root,
      8,
      true,
    );
  }
  for (let i = 0; i < 9; i++) {
    const v = -19 - i * 2.6,
      x = tailX(s, i),
      r = 2 - i * 0.19;
    const y = soil(x, v) + r * 0.53 + (i === 0 ? 1.76 : i === 1 ? 0.67 : 0);
    shaft(
      [
        [x, y + 0.56, v + 1.44, r * 0.69],
        [x, y, v + 0.3, r],
        [x, y - 0.45, v - 1.32, r * 0.75],
      ],
      root,
      8,
    );
    shaft(
      [
        [x, y, v, r * 0.62],
        [x, y + r * 1.52, v - 0.7, r * 0.27],
      ],
      bone,
      6,
    );
  }
  // Long bones and a scattering of worn digits on the flanks.
  for (const side of [-1, 1]) {
    const x = side * 12.6,
      z = side === hand ? 6 : -9;
    const limb: Joint[] = [
      [x, soil(x, z), z, 1.16],
      [x + side, soil(x + side, z - 1), z - 1, 0.68],
      [x + side * 4, soil(x + side * 4, z - 6), z - 6, 0.58],
      [x + side * 5, soil(x + side * 5, z - 7), z - 7, 1.12],
    ];
    shaft(limb, root, 7);
    for (let j = 0; j < 3; j++) {
      const a = x + side * (5 + j),
        b = z - 8;
      shaft(
        [
          [a, soil(a, b), b, 0.43],
          [a + side * 0.35, soil(a + side * 0.35, b - 1.85), b - 1.85, 0.29],
          [a + side * 0.22, soil(a + side * 0.22, b - 2.27), b - 2.27, 0.42],
        ],
        bone,
        6,
      );
    }
  }
}
