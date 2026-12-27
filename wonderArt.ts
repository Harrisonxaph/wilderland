import * as T from "three";
import type { Wonder } from "./discoveries.ts";

type P = [number, number, number];
type Ring = [number, number, number, number?, number?];
type Tools = {
  form: (
    rows: Ring[],
    tone?: number,
    n?: number,
    fold?: number,
    cap?: number,
  ) => void;
  face: (a: P, b: P, c: P, tone: number, gain?: number) => void;
  join: (a: P[], b: P[], tone: number, variation?: number) => void;
  sun: (x: number, y: number, z: number, r: number) => void;
  groove: (
    points: [number, number][],
    z: number,
    width: number,
    ink?: number,
  ) => void;
  rand: () => number;
};
const { sin, cos, PI } = Math;
const brass = 0xedb863,
  patina = 0x50857c,
  stone = 0x777e70,
  moss = 0x78844c,
  ivory = 0xefdaab,
  ink = 0x243239,
  ochre = 0xad6235;
const V = T.Vector3;

// Loft along a bent centreline. Project the previous cross-section axis
// onto the next normal plane to prevent sudden twists in the rings.
export function carveWonder(
  kind: Wonder,
  { face, form, join, sun, groove, rand }: Tools,
) {
  function branch(rows: [...P, number][], tone: number, sides = 6) {
    let axis = new V(0, 0, 1),
      prev: P[] = [];
    const points = rows.map(([x, y, z]) => new V(x, y, z));
    points.forEach((v, i) => {
      const dir = points[Math.min(points.length - 1, i + 1)]
        .clone()
        .sub(points[Math.max(0, i - 1)])
        .normalize();
      if (Math.abs(axis.dot(dir)) > 0.996) axis.set(0, 1, 0);
      axis.addScaledVector(dir, -axis.dot(dir)).normalize();
      const across = new V().crossVectors(dir, axis);
      const ring: P[] = Array.from({ length: sides }, (_, j) => {
        const a = (2 * PI * j) / sides,
          r = rows[i][3];
        return v
          .clone()
          .addScaledVector(axis, r * cos(a))
          .addScaledVector(across, r * sin(a))
          .toArray();
      });
      if (i) join(prev, ring, tone, 0.14);
      prev = ring;
    });
  }
  function bead(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    tone: number,
    n = 7,
  ) {
    form(
      [
        [y - h, 0.24 * w, 0.24 * w, x, z],
        [y - h * 0.31, w, w, x, z],
        [y + h * 0.52, 0.88 * w, 0.88 * w, x, z],
        [y + h, 0.2 * w, 0.2 * w, x, z],
      ],
      tone,
      n,
    );
  }
  // Values above one identify the luminous facets to the shared shader.
  function gleam(x: number, y: number, z: number, r: number, tone: number) {
    const p: P = [x, y + r, z],
      q: P = [x, y - r, z];
    for (let i = 0; i < 5; i++) {
      const point = (k: number): P => [
        x + cos(k * PI * 0.4) * r * 0.64,
        y,
        z + sin(k * PI * 0.4) * r * 0.64,
      ];
      face(p, point(i), point(i + 1), tone, 2.2);
      face(q, point(i + 1), point(i), tone, 1.88);
    }
  }
  if (kind === "orrery") {
    // A hollow armillary with a suspended sun and an off-axis moon.
    form(
      [
        [-0.52, 0.98, 0.98],
        [0.19, 0.93, 0.93],
        [0.27, 0.79, 0.79],
        [0.43, 0.78, 0.78],
        [0.51, 0.49, 0.49],
        [0.71, 0.413, 0.413],
        [0.84, 0.584, 0.584],
      ],
      stone,
      14,
      0.04,
    );
    form(
      [
        [0.8, 0.61, 0.61],
        [0.9, 0.61, 0.61],
        [1.06, 0.21, 0.21],
      ],
      patina,
      16,
    );
    for (let j = 0; j < 12; j++) {
      const a = (PI * j) / 6;
      bead(0.54 * cos(a), 0.911, 0.54 * sin(a), 0.032, 0.053, brass, 4);
    }
    const y = 2.025;
    for (const [j, tilt] of [0, 0.83, 1.96].entries()) {
      const point = (a: number, r: number): [...P, number] => {
        const w = j === 0 ? 1.048 : j === 1 ? 0.937 : 0.795;
        return [
          w * (cos(a) * cos(j * 0.48) - sin(a) * cos(tilt) * sin(j * 0.48)),
          y + w * (sin(a) * cos(tilt) * cos(j * 0.48) + cos(a) * sin(j * 0.48)),
          w * sin(a) * sin(tilt),
          r,
        ];
      };
      branch(
        Array.from({ length: 29 }, (_, i) =>
          point((i * PI) / 14, j === 0 ? 0.077 : 0.042),
        ),
        j === 1 ? brass : patina,
        5,
      );
      if (!j)
        for (let k = 0; k < 16; k++) {
          const [x, h] = point((k * PI) / 8, 0);
          bead(
            x,
            h,
            0.066,
            k % 4 ? 0.035 : 0.078,
            k % 4 ? 0.035 : 0.078,
            brass,
            4,
          );
        }
    }
    branch(
      [
        [0, 0.95, 0, 0.033],
        [0, 3.16, 0, 0.024],
      ],
      brass,
    );
    bead(0, y, 0, 0.235, 0.245, brass, 12);
    bead(-0.73, y + 0.25, 0.32, 0.115, 0.108, ivory);
    gleam(0, 3.19, 0, 0.123, 0xffcb70);
    sun(0, 0.343, 0.81, 0.065);
  } else if (kind === "lanterns") {
    // A storm-split stump with fluted, luminous gills and hanging spores.
    form(
      [
        [-0.62, 0.92, 0.79],
        [0.21, 0.69, 0.65],
        [0.84, 0.44, 0.49],
        [1.81, 0.39, 0.33, 0.15, -0.06],
        [2.5, 0.15, 0.22, 0.33, -0.13],
        [2.94, 0.035, 0.04, 0.5, -0.05],
      ],
      0x594638,
      12,
      0.19,
      moss,
    );
    for (let j = 0; j < 7; j++) {
      const a = j * 2.4;
      branch(
        [
          [0.29 * cos(a), 0.78, 0.29 * sin(a), 0.216],
          [0.63 * cos(a), 0.226, 0.62 * sin(a), 0.173],
          [1.17 * cos(a), -0.4, 1.18 * sin(a), 0.06],
        ],
        0x64513c,
      );
    }
    for (const [j, [x, h, z, r]] of [
      [0.33, 2.87, -0.08, 0.96],
      [-0.6, 2.06, 0, 0.71],
      [0.75, 1.45, 0.09, 0.58],
      [-0.24, 1.26, 0.59, 0.495],
      [0.32, 0.81, 0.72, 0.36],
      [-0.78, 0.63, 0.37, 0.31],
      [0.05, 1.79, -0.64, 0.52],
    ].entries()) {
      branch(
        [
          [x * 0.45, h - r * 1.41, z * 0.36, 0.19 * r],
          [x, h - r * 0.45, z, 0.142 * r],
          [x, h, z, 0.19 * r],
        ],
        0xc8bc97,
      );
      const count = 16;
      const ring = (scale: number, y: number): P[] =>
        Array.from({ length: count }, (_, i) => {
          const a = (i * PI) / 8,
            v = scale * r * (1 + 0.064 * sin(a * 3));
          return [
            x + v * cos(a),
            h + r * (y + 0.047 * sin(a * 4 + j)),
            z + v * sin(a),
          ];
        });
      const edge = ring(1, 0),
        lip = ring(0.976, 0.083),
        shoulder = ring(0.64, 0.361),
        tip = ring(0.19, 0.488);
      join(edge, lip, 0xffbd62);
      join(lip, shoulder, j % 2 ? 0xa64e65 : 0xde5e38, 0.29);
      join(shoulder, tip, 0xff9f50);
      for (let i = 0; i < count; i++) {
        const k = (i + 1) % count;
        face(
          edge[k],
          edge[i],
          [x, h - 0.074 * r, z],
          0xffb451,
          i % 2 ? 1.91 : 1.55,
        );
        face(tip[i], tip[k], [x, h + 0.52 * r, z], 0xfed776);
        if (i % 3 === 0) {
          const [a, b, c] = edge[i],
            d = r * (0.23 + rand() * 0.32);
          branch(
            [
              [a, b, c, 0.011],
              [a, b - d, c, 0.008],
            ],
            ivory,
            3,
          );
          gleam(a, b - d, c, 0.069 * r, 0xffc15e);
        }
      }
    }
  } else if (kind === "lotus") {
    form(
      [
        [-0.51, 0.94, 0.87],
        [0.23, 0.84, 0.71],
        [0.46, 0.33, 0.36],
      ],
      0x536e3c,
      10,
      0.12,
    );
    for (let j = 0; j < 10; j++) {
      const a = j * 2.4,
        r = 0.92 + rand() * 0.47,
        h = 0.4 + 0.47 * rand();
      const base: P = [0, 0.21, 0],
        fold: P = [0.67 * cos(a), h, 0.67 * sin(a)];
      for (const s of [-1, 1]) {
        const edge: P = [
          0.93 * cos(a + s * 0.426),
          h - 0.145,
          0.93 * sin(a + s * 0.426),
        ];
        face(base, edge, fold, j % 2 ? 0x49895c : 0x376f60);
        face(fold, edge, [r * cos(a), h - 0.27, r * sin(a)], 0x60a572);
      }
    }
    for (const [x, h, z, r] of [
      [0, 1.38, 0, 1],
      [-0.748, 0.959, 0.22, 0.355],
      [0.66, 0.787, 0.551, 0.3],
    ]) {
      branch(
        [
          [x * 0.5, 0.16, z * 0.5, 0.104],
          [x, h, z, 0.067],
        ],
        0x5d9260,
      );
      for (let k = 0; k < 3; k++) {
        const n = 10 - k * 2;
        for (let i = 0; i < n; i++) {
          const a = (2 * PI * i) / n + 0.48 * k;
          const p = (u: number, v: number, t: number): P => [
            x + r * (cos(a) * u - sin(a) * v),
            h + r * t,
            z + r * (sin(a) * u + cos(a) * v),
          ];
          const w = 1.25 - 0.35 * k,
            base = p(0.095, 0, -0.17),
            mid = p(0.59 * w, 0, -0.04 + 0.095 * k),
            tip = p(w, 0, 0.32 + 0.271 * k);
          const shoulder = p(0.88 * w, 0, 0.122 + 0.18 * k);
          for (const s of [-1, 1]) {
            const edge = p(0.534 * w, 0.267 * s, 0.089 + k * 0.137);
            const rim = p(0.845 * w, 0.172 * s, 0.184 + k * 0.17);
            face(base, mid, edge, k === 0 ? 0x7552a6 : 0xd368ad);
            face(edge, mid, shoulder, k ? 0xd6649a : 0x9c6ccc);
            face(
              shoulder,
              rim,
              edge,
              k ? 0xff94d0 : 0xc787fe,
              i % 2 ? 1.31 : 1.13,
            );
            face(rim, shoulder, tip, k ? 0xffc7e9 : 0xecafff, 1.445);
          }
        }
      }
      for (let i = 0; i < 9; i++)
        gleam(
          x + r * 0.27 * cos(i * 0.698),
          h + 0.476 * r,
          z + r * 0.27 * sin(i * 0.698),
          0.14 * r,
          0xffda73,
        );
      gleam(x, h + 0.728 * r, z, 0.184 * r, 0xffead0);
    }
  } else if (kind === "hind") {
    // Carved elk mask, inlaid brow, hammered copper antlers and ear pendants.
    form(
      [
        [-0.54, 0.862, 0.768],
        [0.27, 0.876, 0.74],
        [0.43, 0.69, 0.608],
        [0.52, 0.735, 0.64],
        [0.647, 0.49, 0.37],
        [1.73, 0.411, 0.367],
        [1.893, 0.6, 0.474],
      ],
      stone,
      9,
      0.12,
    );
    form(
      [
        [0.61, 0.62, 0.49],
        [0.706, 0.56, 0.45],
      ],
      patina,
      12,
    );
    sun(0, 1.03, 0.473, 0.167);
    form(
      [
        [1.28, 0.129, 0.15, 0, 0.659],
        [1.49, 0.195, 0.213, 0, 0.671],
        [1.81, 0.26, 0.294, 0, 0.394],
        [2.097, 0.471, 0.41, 0, 0.212],
        [2.396, 0.389, 0.325, 0, 0.102],
        [2.522, 0.194, 0.165, 0, 0.109],
      ],
      ivory,
      10,
    );
    form(
      [
        [1.32, 0.141, 0.129, 0, 0.748],
        [1.444, 0.183, 0.148, 0, 0.764],
        [1.493, 0.126, 0.112, 0, 0.747],
      ],
      ink,
      8,
    );
    for (const s of [-1, 1]) {
      branch(
        [
          [s * 0.25, 2.26, 0.072, 0.135],
          [s * 0.55, 2.64, 0.032, 0.136],
          [s * 0.93, 2.91, -0.127, 0.106],
          [s * 1.22, 3.26, -0.04, 0.063],
          [s * 1.26, 3.76, 0.21, 0.009],
        ],
        patina,
      );
      for (const [x, y, z, l] of [
        [0.52, 2.583, 0.05, 0.684],
        [0.845, 2.86, -0.11, 0.921],
        [1.03, 3.04, -0.125, 0.61],
        [1.16, 3.18, 0.01, 0.46],
      ]) {
        const d = x > 1.1 ? 1 : -1;
        branch(
          [
            [s * x, y, z, 0.082],
            [s * (x + 0.175 * d), y + l * 0.446, z + 0.046, 0.053],
            [s * (x + 0.237 * d), y + l, z + 0.147, 0.006],
          ],
          brass,
        );
      }
      branch(
        [
          [s * 0.269, 2.238, 0.131, 0.066],
          [s * 0.63, 2.309, 0.145, 0.131],
          [s * 0.917, 2.51, 0.006, 0.014],
        ],
        ochre,
      );
      bead(s * 0.299, 2.046, 0.522, 0.08, 0.063, ink);
      gleam(s * 0.314, 2.05, 0.588, 0.029, 0xffcc88);
      branch(
        [
          [s * 0.659, 2.291, 0.145, 0.016],
          [s * 0.648, 1.74, 0.19, 0.014],
        ],
        brass,
        4,
      );
      gleam(s * 0.648, 1.7, 0.19, 0.139, 0x56e5bf);
      groove(
        [
          [s * 0.06, 1.698],
          [s * 0.194, 2.149],
          [s * 0.068, 2.258],
        ],
        0.651,
        0.029,
        patina,
      );
    }
  } else if (kind === "fossil") {
    form(
      [
        [-0.625, 1.33, 0.692],
        [0.39, 1.28, 0.627],
        [1.5, 1.151, 0.537],
        [2.05, 0.841, 0.364, 0.13, -0.04],
        [2.28, 0.392, 0.261, 0.24, -0.09],
      ],
      0x6a7280,
      9,
      0.117,
    );
    // Expanding spiral whorls with individual chamber ribs.
    const point = (a: number): [...P, number] => {
      const r = 0.061 * Math.exp(0.203 * a);
      return [cos(a) * r, 1.21 + sin(a) * r, 0.621 - 0.052 * r, r * 0.55];
    };
    const tube = Array.from({ length: 75 }, (_, i) => point(0.169 * i));
    branch(tube, 0xdec297, 7);
    for (let i = 22; i < tube.length; i += 2) {
      const [x, y, z, r] = tube[i],
        a = 0.169 * i;
      branch(
        Array.from({ length: 5 }, (_, k) => {
          const u = (k / 4 - 0.5) * PI;
          return [
            x + cos(a) * sin(u) * r,
            y + sin(a) * sin(u) * r,
            z + cos(u) * r,
            r * 0.092,
          ];
        }),
        0x986842,
        4,
      );
    }
    const [x, y, z, r] = tube.at(-1)!;
    bead(x, y, z, r * 0.895, r * 0.926, 0x714434);
  } else {
    // A colossal crowned head sunk to its chin. The closed eyes and sun
    // are still legible from the shallower side of the drowned road.
    form(
      [
        [-1.02, 1.04, 0.86],
        [0.13, 0.77, 0.784],
        [0.74, 0.905, 0.874],
        [1.52, 0.971, 0.826],
        [1.992, 0.89, 0.787],
        [2.27, 0.728, 0.624],
      ],
      0x8c9693,
      12,
      0.04,
    );
    for (const s of [-1, 1]) {
      const x = s * 0.48;
      branch(
        [
          [s * 0.144, 1.528, 0.823, 0.096],
          [x, 1.589, 0.699, 0.139],
          [s * 0.784, 1.523, 0.475, 0.071],
        ],
        stone,
      );
      branch(
        [
          [s * 0.171, 1.317, 0.826, 0.027],
          [s * 0.41, 1.237, 0.796, 0.048],
          [s * 0.73, 1.354, 0.599, 0.028],
        ],
        ink,
      );
      bead(s * 0.918, 0.945, 0.138, 0.185, 0.468, patina);
      bead(s * 0.952, 0.492, 0.214, 0.106, 0.157, brass);
    }
    form(
      [
        [0.743, 0.164, 0.09, 0, 0.872],
        [0.892, 0.202, 0.192, 0, 0.89],
        [1.67, 0.074, 0.133, 0, 0.739],
      ],
      stone,
      7,
    );
    groove(
      [
        [-0.383, 0.471],
        [0, 0.514],
        [0.353, 0.451],
      ],
      0.941,
      0.046,
      ink,
    );
    form(
      [
        [1.88, 0.973, 0.89],
        [2.144, 0.958, 0.88],
        [2.224, 0.826, 0.759],
      ],
      patina,
      14,
    );
    form(
      [
        [1.954, 0.985, 0.91],
        [2, 0.98, 0.913],
      ],
      brass,
      14,
    );
    for (let j = 0; j < 11; j++) {
      const a = (2 * PI * j) / 11,
        x = sin(a) * 0.789,
        z = cos(a) * 0.76;
      const h = j === 0 ? 3.18 : 2.33 + 0.614 * rand();
      form(
        [
          [2.07, 0.227, 0.157, x, z],
          [2.32, 0.174, 0.142, x, z],
          [h, 0.02, 0.018, x * 1.11, z * 1.11],
        ],
        j % 3 ? patina : brass,
        6,
      );
      bead(x * 1.155, 2.107, z * 1.15, 0.064, 0.071, ivory, 5);
    }
    sun(0, 2.385, 0.924, 0.117);
  }
}
