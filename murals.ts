import { Color, Vector3 as V } from "three";
import { bend, muralInset, type Site } from "./geology.ts";

// The final 2.45 metres of the chamber are beyond the walkable floor.
// Paint a split slab here, leaving the passage and camera corridor open.
type Quad = (
  a: V,
  b: V,
  c: V,
  d: V,
  tint: Color,
  shine?: number,
  gain?: number,
) => void;
type Point = [number, number];
export function mural(s: Site, bed: number, quad: Quad) {
  const sea = s.kind === "Sea cave";
  const z = s.length - muralInset,
    cx = bend(s, z),
    cy = sea ? -2 - s.base : bed + 1.79;
  const pos = (x: number, y: number, d = 0) =>
    new V(cx - x * s.dir, cy + y, z + d);
  const gold = new Color(0xffbf6c),
    chalk = new Color(0xffefd2),
    water = new Color(0x5edcde);
  const rock = new Color(0x595366),
    bevel = new Color(0x948579);
  for (let i = 0; i < 5; i++) {
    const x = -2.15 + 0.86 * i,
      h =
        1.27 + 0.11 * (2 - Math.abs(i - 2)) + 0.106 * Math.sin(7 * i + s.phase);
    const a = pos(x, -2),
      b = pos(x + 0.856, -2),
      c = pos(x + 0.856, h),
      d = pos(x, h + 0.09);
    quad(a, b, c, d, rock, 0, 1.56);
    quad(
      d,
      c,
      pos(x + 0.73, h + 0.21, 0.16),
      pos(x + 0.06, h + 0.24, 0.16),
      bevel,
    );
    quad(d, a, pos(x, -2, 0.78), pos(x, h, 0.78), bevel);
    quad(c, b, pos(x + 0.856, -2, 0.78), pos(x + 0.856, h, 0.78), bevel);
  }
  function mark(points: Point[], tint = gold, w = 0.028) {
    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i - 1],
        [u, v] = points[i],
        k = w / Math.hypot(u - x, v - y);
      const a = k * (y - v),
        b = k * (u - x);
      quad(
        pos(x + a, y + b, -0.024),
        pos(x - a, y - b, -0.024),
        pos(u - a, v - b, -0.024),
        pos(u + a, v + b, -0.024),
        tint,
        1,
        0.62,
      );
    }
  }
  function circle(x: number, y: number, r: number, open = false, tone = gold) {
    const points: Point[] = [];
    for (let i = 0; i <= 18; i++) {
      const a = (open ? 0.42 : 0) + (i * (open ? 5.44 : 2 * Math.PI)) / 18;
      points.push([x + r * Math.sin(a), y - r * Math.cos(a)]);
    }
    mark(points, tone, r > 0.2 ? 0.041 : 0.026);
    if (open)
      for (let k = -1; k <= 1; k++)
        mark(
          [
            [x + k * 0.41 * r, y - 0.12 * r],
            [x + 0.83 * k * r, y - (k ? 1.31 : 1.75) * r],
          ],
          tone,
        );
  }
  for (const y of [-0.88, -1.097]) {
    mark(
      Array.from({ length: 25 }, (_, k) => [
        -1.9 + k * 0.158,
        y + 0.074 * Math.sin(k * 1.57),
      ]),
      water,
    );
  }
  if (sea) {
    circle(0, 0.35, 0.427, true);
    for (const side of [-1, 1])
      for (const y of [-0.42, 0.24, 0.9]) {
        const x = side * 1.28;
        mark(
          [
            [x - side * 0.49, y],
            [x, y + 0.18],
            [x + side * 0.56, y - 0.17],
            [x + side * 0.56, y + 0.17],
            [x, y - 0.18],
            [x - side * 0.49, y],
          ],
          chalk,
        );
      }
  } else if (s.kind === "Mountain cave") {
    circle(1.38, 0.789, 0.263, true);
    mark(
      [
        [-1.94, -0.666],
        [-0.83, -0.63],
        [0.21, -0.19],
        [1.14, 0.033],
        [1.91, 0.083],
      ],
      gold,
    );
    for (let j = 0; j < 4; j++) {
      const x = -1.52 + 0.734 * j,
        y = -0.51 + 0.205 * j;
      circle(x, y + 0.791, 0.095, false, chalk);
      mark(
        [
          [x - 0.187, y],
          [x, y + 0.29],
          [x + 0.202, y],
        ],
        chalk,
      );
      mark(
        [
          [x, y + 0.29],
          [x, y + 0.68],
        ],
        chalk,
      );
      mark(
        [
          [x - 0.219, y + 0.36],
          [x, y + 0.531],
          [x + 0.28, y + 0.636],
        ],
        chalk,
      );
    }
  } else if (s.kind === "Waterfall cave") {
    for (let i = -3; i <= 3; i++) {
      const x = i * 0.538;
      const h = 0.216 - 0.085 * Math.abs(i);
      mark(
        [
          [x - 0.207, -0.749],
          [x - 0.207, h],
          [x + 0.209, h],
          [x + 0.209, -0.749],
        ],
        chalk,
      );
      mark(
        [
          [x - 0.25, h],
          [x, h + 0.29],
          [x + 0.25, h],
        ],
        gold,
      );
    }
    circle(0, 0.984, 0.199, true);
    mark(
      [
        [-1.96, -0.278],
        [1.96, -0.278],
      ],
      water,
      0.05,
    );
  } else {
    circle(0, 0.25, 0.49, true);
    for (const side of [-1, 1]) {
      const stars: Point[] = [
        [0.726, 0.638],
        [1.087, 1.073],
        [1.6, 0.546],
        [1.185, 0.151],
        [1.733, -0.319],
      ].map(([x, y]) => [x * side, y]);
      mark(stars, chalk, 0.013);
      for (const [x, y] of stars) {
        mark(
          [
            [x - 0.108, y],
            [x + 0.108, y],
          ],
          water,
        );
        mark(
          [
            [x, y + 0.134],
            [x, y - 0.134],
          ],
          water,
        );
      }
    }
  }
}
