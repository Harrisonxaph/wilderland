import type { Colossus } from "./colossi.ts";
import { carveColossus } from "./titanArt.ts";
import { carveBones } from "./boneArt.ts";
import type { BoneSite } from "./remains.ts";
import { carveWonder } from "./wonderArt.ts";
import { isWonder } from "./discoveries.ts";
import { devotional } from "./sanctuary.ts";
import * as T from "three";
import { stride, type Trace } from "./traces.ts";
import type { World } from "./world.ts";

type P = [number, number, number];
type XY = [number, number];
type Ring = [number, number, number, number?, number?]; // height, radii, centre X/Z
const { cos, sin, PI } = Math;
const ash = 0x8e9082,
  lichen = 0x79824a,
  shale = 0x636962,
  light = 0xb9b59c,
  dark = 0x343e38;

// Carve each site into a single static mesh. The relief strokes, chips and
// moss share its surface grain, shadow and fog response.
export function relicGeometry(
  site: Trace | BoneSite | Colossus,
  floor?: (x: number, z: number) => number,
) {
  const pos: number[] = [],
    tint: number[] = [];
  const color = new T.Color();
  let seed = 1 + Math.floor(site.wear * 1e8);
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function face(a: P, b: P, c: P, tone: number, strength = 1) {
    pos.push(...a, ...b, ...c);
    color.set(tone).multiplyScalar(strength * (0.94 + 0.12 * rand()));
    for (let i = 0; i < 3; i++) tint.push(color.r, color.g, color.b);
  }
  function join(a: P[], b: P[], tone: number, variation = 0) {
    for (let j = 0; j < a.length; j++) {
      const k = (j + 1) % a.length;
      const shade = 1 - variation * rand();
      face(a[j], a[k], b[j], tone, shade);
      face(a[k], b[k], b[j], tone, shade);
    }
  }
  function close(r: P[], tone: number) {
    for (let i = 2; i < r.length; i++) face(r[0], r[i - 1], r[i], tone);
  }
  function form(rows: Ring[], tone = ash, n = 10, fold = 0, cap = tone) {
    let last: P[] = [];
    for (const [y, w, d, x = 0, z = 0] of rows) {
      const ring: P[] = Array.from({ length: n }, (_, i) => {
        const a = (2 * PI * i) / n,
          k = 1 + (i % 2 ? 0 : fold) + 0.036 * (rand() - 0.5);
        return [x + w * k * sin(a), y, z + d * k * cos(a)];
      });
      if (last.length) join(last, ring, tone, 0.22);
      else close([...ring].reverse(), tone);
      last = ring;
    }
    close(last, cap);
  }
  // Pecked grooves use a narrow dark cut on a paler, chipped lip.
  function groove(path: XY[], z: number, width: number, ink = dark) {
    for (let i = 1; i < path.length; i++) {
      const [a, b] = path[i - 1],
        [x, y] = path[i],
        d = Math.hypot(x - a, y - b);
      for (const edge of [true, false]) {
        const w = width * (edge ? 0.84 : 0.49),
          dx = ((y - b) * w) / d,
          dy = ((a - x) * w) / d;
        const t = z + (edge ? 0 : 0.004),
          c = edge ? light : ink;
        const p: P = [a - dx, b - dy, t],
          q: P = [a + dx, b + dy, t],
          r: P = [x - dx, y - dy, t],
          s: P = [x + dx, y + dy, t];
        face(p, q, r, c);
        face(r, q, s, c);
      }
    }
  }
  function sun(x: number, y: number, z: number, r: number) {
    const path: XY[] = [];
    for (let i = 0; i <= 15; i++) {
      const a = 0.43 + (5.42 * i) / 15;
      path.push([x + r * sin(a), y - r * cos(a)]);
    }
    groove(path, z, r * 0.17);
    for (const i of [-1, 0, 1])
      groove(
        [
          [x + i * r * 0.43, y - r * 0.12],
          [x + i * r * 0.87, y - r * (i ? 1.38 : 1.88)],
        ],
        z,
        r * 0.16,
      );
  }
  // Asymmetric, bevelled stone courses with a broken corner on each end.
  function slab(
    left: number,
    right: number,
    z: number,
    depth: number,
    y: number,
    h: number,
    tone: number,
  ) {
    const d = depth * 0.5;
    const corners: XY[] = [
      [left + 0.14, z + d - 0.045 * rand()],
      [right - 0.06 - rand() * 0.13, z + d],
      [right, z + d - 0.14],
      [right - 0.06, z - d + 0.06],
      [right - 0.19, z - d],
      [left + 0.09, z - d],
      [left, z - d + 0.12],
      [left + 0.025, z + d - 0.12],
    ];
    const rim = (k: number, t: number): P[] =>
      corners.map(([x, v]) => [
        (left + right) * 0.5 * (1 - k) + x * k,
        t,
        v * k + z * (1 - k),
      ]);
    const a = rim(1, y - 0.057),
      b = rim(0.94, y);
    join(rim(0.96, y - h), a, shale, 0.28);
    join(a, b, tone, 0.14);
    close(b, tone);
  }
  function fragment(x: number, y: number, z: number, r: number) {
    form(
      [
        [y - r * 0.44, r, r * 0.75, x, z],
        [y + r * 0.22, r * 0.91, r * 0.65, x + 0.04, z],
        [y + r * 0.41, r * 0.48, r * 0.52, x, z + 0.03],
      ],
      shale,
      6,
      0,
      rand() < 0.52 ? lichen : ash,
    );
  }
  if ("ribs" in site) {
    if (!floor) throw new Error("Colossal skeletons require a terrain sampler");
    carveColossus(site, face, rand, floor);
  } else if ("deep" in site) {
    carveBones(site, face, rand, floor);
  } else if (isWonder(site.kind)) {
    carveWonder(site.kind, { form, join, face, sun, groove, rand });
  } else if (devotional(site.kind)) {
    const bronze = 0x50877a,
      brass = 0xe6b563,
      rust = 0x926334,
      cinnabar = 0xaf4132;
    // Cast arcs in the plane of the carving, with a bright worn front edge.
    function arc(
      x: number,
      y: number,
      z: number,
      r: number,
      w: number,
      d: number,
      start: number,
      end: number,
      count: number,
      tone: number,
    ) {
      let last: P[] = [];
      for (let i = 0; i <= count; i++) {
        const a = start + ((end - start) * i) / count;
        const ring: P[] = [
          [r - w, z - d],
          [r + w, z - d],
          [r + w, z + d * 0.68],
          [r + w * 0.65, z + d],
          [r - w, z + d],
        ].map(([h, v]) => [x + cos(a) * h, y + sin(a) * h, v]);
        if (i) join(last, ring, tone, 0.16);
        else close([...ring].reverse(), tone);
        last = ring;
      }
      close(last, tone);
    }
    // A knotted strip of faded cloth, torn at the foot.
    function votive(x: number, y: number, z: number, len: number) {
      const k = (rand() - 0.5) * 0.24;
      form(
        [
          [y - 0.05, 0.055, 0.05, x, z],
          [y, 0.075, 0.068, x, z],
          [y + 0.068, 0.04, 0.04, x, z],
        ],
        brass,
        6,
      );
      const points: P[] = [
        [x - 0.05, y, z],
        [x + 0.05, y, z],
        [x + k - 0.048, y - len * 0.54, z + 0.04],
        [x + k + 0.045, y - len * 0.57, z + 0.06],
        [x + 0.6 * k - 0.034, y - len, z],
        [x + 0.6 * k, y - len * 0.83, z + 0.04],
        [x + 0.6 * k + 0.05, y - len * 0.96, z + 0.04],
      ];
      for (const [a, b, c] of [
        [0, 2, 1],
        [1, 2, 3],
        [2, 4, 5],
        [2, 5, 3],
        [3, 5, 6],
      ])
        face(points[a], points[b], points[c], cinnabar);
    }
    if (site.kind === "shrine") {
      // A miniature Keeper in a hooded recess, gathering the sun in its hands.
      slab(-0.87, 0.87, 0, 1.22, 0.19, 0.68, lichen);
      slab(-0.77, 0.76, 0, 1.02, 0.37, 0.2, light);
      slab(-0.62, 0.62, -0.28, 0.4, 1.69, 1.35, dark);
      form(
        [
          [1.65, 0.63, 0.24, 0, -0.27],
          [2.12, 0.58, 0.21, 0, -0.27],
          [2.46, 0.22, 0.21, 0, -0.27],
          [2.56, 0.04, 0.16, 0, -0.27],
        ],
        shale,
        8,
      );
      for (const s of [-1, 1]) {
        const x = s * 0.585;
        form(
          [
            [0.32, 0.19, 0.26, x],
            [0.54, 0.21, 0.23, x],
            [0.61, 0.126, 0.17, x],
            [1.68, 0.145, 0.16, x],
            [1.74, 0.19, 0.23, x],
            [1.86, 0.19, 0.23, x],
          ],
          light,
          8,
        );
        groove(
          [
            [x, 0.71],
            [x, 1.47],
            [x - 0.065 * s, 1.57],
            [x, 1.65],
            [x + 0.065 * s, 1.57],
            [x, 1.47],
          ],
          0.181,
          0.022,
        );
        votive(x, 1.79, 0.235, 0.43 + 0.25 * rand());
      }
      for (let i = 0; i < 9; i++) {
        const a = (i * PI) / 9;
        arc(
          0,
          1.79,
          0,
          0.604,
          0.148,
          0.26,
          a + 0.005,
          a + PI / 9 - 0.005,
          2,
          i === 4 ? light : i % 3 === 0 ? shale : ash,
        );
      }
      arc(0, 1.79, 0.262, 0.527, 0.021, 0.022, 0, PI, 16, brass);
      sun(0, 2.411, 0.27, 0.078);
      arc(0, 1.63, 0.012, 0.346, 0.045, 0.04, -0.96, PI + 0.96, 22, brass);
      form(
        [
          [0.35, 0.392, 0.25, 0, 0.1],
          [0.55, 0.309, 0.22, 0, 0.1],
          [1.12, 0.194, 0.15, 0, 0.09],
          [1.29, 0.29, 0.166, 0, 0.08],
          [1.44, 0.103, 0.119, 0, 0.075],
        ],
        ash,
        14,
        0.18,
      );
      form(
        [
          [1.32, 0.201, 0.18, 0, 0.1],
          [1.59, 0.23, 0.198, 0, 0.109],
          [1.79, 0.147, 0.162, 0, 0.11],
          [1.885, 0.027, 0.04, 0, 0.097],
        ],
        light,
        10,
      );
      form(
        [
          [1.415, 0.046, 0.053, 0, 0.236],
          [1.604, 0.133, 0.066, 0, 0.25],
          [1.713, 0.033, 0.026, 0, 0.239],
        ],
        dark,
        8,
      );
      for (const s of [-1, 1]) {
        form(
          [
            [0.777, 0.064, 0.06, s * 0.189, 0.218],
            [1.01, 0.123, 0.119, s * 0.152, 0.242],
            [1.122, 0.086, 0.092, s * 0.084, 0.31],
            [1.31, 0.087, 0.063, s * 0.213, 0.14],
          ],
          light,
          8,
        );
      }
      form(
        [
          [1.076, 0.049, 0.049, 0, 0.347],
          [1.19, 0.101, 0.1, 0, 0.347],
          [1.274, 0.022, 0.023, 0, 0.342],
        ],
        brass,
        8,
      );
      form(
        [
          [0.36, 0.127, 0.1, 0, 0.43],
          [0.43, 0.105, 0.1, 0, 0.43],
          [0.58, 0.261, 0.183, 0, 0.431],
          [0.568, 0.21, 0.145, 0, 0.43],
          [0.457, 0.093, 0.076, 0, 0.43],
        ],
        bronze,
        12,
        0,
        dark,
      );
    } else if (site.kind === "bell") {
      slab(-1.22, 1.22, 0, 1.12, 0.15, 0.65, ash);
      for (const s of [-1, 1]) {
        const x = s * 0.892;
        form(
          [
            [0.12, 0.361, 0.397, x],
            [0.44, 0.334, 0.36, x],
            [0.53, 0.252, 0.26, x],
            [2.24, 0.222, 0.23, x],
            [2.36, 0.31, 0.32, x],
            [2.51, 0.313, 0.32, x],
          ],
          ash,
          8,
        );
        sun(x, 1.905, 0.251, 0.119);
        groove(
          [
            [x, 1.606],
            [x, 1.04],
            [x - s * 0.112, 0.89],
            [x, 0.687],
            [x + s * 0.112, 0.89],
            [x, 1.04],
          ],
          0.266,
          0.034,
        );
        votive(x, 2.415, 0.335, 0.47 + rand() * 0.32);
      }
      slab(-1.36, 1.33, 0, 0.84, 2.77, 0.29, lichen);
      slab(-0.429, 0.416, 0, 0.675, 2.903, 0.15, light);
      arc(0, 2.308, 0, 0.185, 0.049, 0.063, 0, 2 * PI, 12, rust);
      // A dark hollow under the lip, clapper, cast bosses and rubbed bands.
      form(
        [
          [0.94, 0.377, 0.377],
          [0.782, 0.488, 0.488],
          [0.74, 0.562, 0.562],
          [0.824, 0.56, 0.56],
          [0.997, 0.441, 0.441],
          [1.32, 0.381, 0.381],
          [1.871, 0.328, 0.328],
          [1.998, 0.268, 0.268],
          [2.097, 0.108, 0.108],
          [2.195, 0.089, 0.089],
        ],
        bronze,
        16,
      );
      form(
        [
          [0.463, 0.058, 0.058],
          [0.591, 0.125, 0.125],
          [0.708, 0.047, 0.047],
          [1, 0.048, 0.048],
        ],
        rust,
        8,
      );
      for (const [y, r] of [
        [0.803, 0.573],
        [0.963, 0.469],
        [1.314, 0.394],
        [1.756, 0.356],
        [1.901, 0.337],
      ]) {
        form(
          [
            [y - 0.022, r, r],
            [y + 0.021, r, r],
          ],
          brass,
          16,
        );
      }
      for (let i = 0; i < 12; i++) {
        const x = 0.358 * sin((PI * i) / 6),
          z = 0.358 * cos((PI * i) / 6);
        form(
          [
            [1.483, 0.01, 0.01, x, z],
            [1.555, 0.049, 0.049, x, z],
            [1.63, 0.01, 0.01, x, z],
          ],
          brass,
          6,
        );
      }
    } else {
      // The broken-sun sign survives as a split bronze aureole over a font.
      form(
        [
          [-0.48, 0.76, 0.689],
          [0.196, 0.725, 0.68],
          [0.286, 0.56, 0.536],
          [0.397, 0.549, 0.522],
          [0.478, 0.354, 0.35],
          [0.896, 0.297, 0.28],
          [0.98, 0.464, 0.42],
        ],
        ash,
        16,
        0.061,
      );
      for (const s of [-1, 1]) {
        form(
          [
            [0.09, 0.212, 0.21, s * 0.382, -0.36],
            [0.389, 0.155, 0.143, s * 0.371, -0.367],
            [1.323, 0.107, 0.099, s * 0.375, -0.39],
            [1.49, 0.082, 0.08, s * 0.407, -0.39],
          ],
          bronze,
          8,
        );
        votive(s * 0.704, 1.916, -0.279, 0.56 + rand() * 0.34);
      }
      arc(0, 1.803, -0.39, 0.71, 0.084, 0.093, -1.099, PI + 1.099, 30, bronze);
      arc(0, 1.803, -0.29, 0.709, 0.023, 0.013, -1.099, PI + 1.099, 30, brass);
      for (let i = -4; i <= 4; i++) {
        const a = PI * 0.5 + i * 0.38;
        const point = (r: number, da: number, z: number): P => [
          r * cos(a + da),
          1.803 + r * sin(a + da),
          z,
        ];
        const tip = point(i % 2 ? 0.91 : 1.04, 0, -0.383);
        const ring = [
          point(0.764, -0.084, -0.39),
          point(0.764, 0, -0.318),
          point(0.764, 0.084, -0.39),
          point(0.764, 0, -0.466),
        ];
        for (let k = 0; k < 4; k++)
          face(ring[k], ring[(k + 1) % 4], tip, brass);
      }
      form(
        [
          [0.879, 0.342, 0.34, 0, 0.091],
          [0.987, 0.557, 0.51, 0, 0.091],
          [1.184, 0.736, 0.688, 0, 0.091],
          [1.281, 0.75, 0.689, 0, 0.091],
          [1.278, 0.656, 0.625, 0, 0.091],
          [1.176, 0.607, 0.582, 0, 0.091],
        ],
        bronze,
        24,
        0.035,
        0x29666a,
      );
      form(
        [
          [1.19, 0.764, 0.72, 0, 0.091],
          [1.227, 0.769, 0.72, 0, 0.091],
          [1.233, 0.734, 0.673, 0, 0.091],
        ],
        brass,
        24,
        0.029,
        0x397674,
      );
      for (let i = 0; i < 14; i++) {
        const a = rand() * 6.28,
          r = 0.46 * rand();
        const x = r * cos(a),
          z = 0.09 + r * sin(a);
        face(
          [x - 0.034, 1.24, z],
          [x, 1.247, z + 0.036],
          [x + 0.054, 1.24, z - 0.034],
          i % 3 ? brass : light,
        );
      }
      sun(0, 0.68, 0.338, 0.145);
    }
  } else if (site.piers) {
    // Two rows of paving, split and partly reclaimed by silt.
    site.levels.forEach((h, i) => {
      if (i === 1 || (i === 7 && site.wear < 0.5)) return;
      const seam = (rand() - 0.5) * 0.51;
      if (i !== 6)
        slab(
          -1.32 + rand() * 0.21,
          seam - 0.02,
          (i - 3) * 0.96,
          0.94,
          h + 0.14,
          0.56,
          ash,
        );
      if (i !== 0)
        slab(
          seam + 0.01,
          1.28 - rand() * 0.12,
          (i - 3) * 0.96,
          0.92,
          h + 0.105,
          0.55,
          i === 3 ? light : ash,
        );
    });
    function panel(x: number, y: number, z: number, r: number, h: number) {
      const shape: XY[] = [
        [-r, 0],
        [r, 0],
        [r, h * 0.8],
        [r * 0.75, h * 0.98],
        [-r * 0.67, h],
        [-r, h * 0.88],
      ];
      const ring = (d: number, k: number): P[] =>
        shape.map(([u, v]) => [x + u * k, y + v * k, z - d]);
      const front = ring(0, 1),
        lip = ring(0.067, 1.075),
        back = ring(0.68, 1.05);
      close(front, 0xb7b19a);
      join(front, lip, light);
      join(lip, back, shale, 0.28);
      close(back, ash);
    }
    const rust = 0x9c492c;
    function waves(x: number, y: number, z: number, w: number, n: number) {
      const line: XY[] = [];
      for (let i = 0; i <= n * 2; i++)
        line.push([x + (w * i) / (2 * n), y + (i % 2 ? 0.052 : 0)]);
      groove(line, z, 0.041);
    }
    // A lost crown leaves the space between the springers open to the sky.
    function arch(side: number) {
      for (let i = 0; i < (side < 0 ? 4 : 3); i++) {
        const angle = i * 0.291;
        function ring(z: number): P[] {
          const point = (r: number, a: number): P => [
            side * (0.6 + r * cos(a)),
            2.12 + r * sin(a),
            z,
          ];
          return [
            point(1.02, angle),
            point(1.97, angle),
            point(1.94, angle + 0.278),
            point(1.01, angle + 0.278),
          ];
        }
        const a = ring(0.49 - 0.052 * rand()),
          b = ring(-0.5);
        close(a, i % 2 ? ash : light);
        close(b, ash);
        join(a, b, i === 2 ? lichen : shale, 0.25);
      }
    }
    for (const { x, z, base, top, r } of site.piers) {
      const side = Math.sign(x);
      if (z === 0) {
        slab(x - 0.82, x + 0.82, z, 1.36, base + 0.25, 1.1, ash);
        slab(x - 0.71, x + 0.71, z, 1.27, base + 0.41, 0.18, light);
        slab(x - 0.54, x + 0.54, z, 0.94, 1.86, 1.6 - base, shale);
        slab(x - 0.65, x + 0.65, z, 1.21, 2.13, 0.29, lichen);
        panel(x, 0.38, 0.53, 0.45, 1.36);
        sun(x, 1.39, 0.54, 0.245);
        for (let i = 0; i < 3; i++)
          waves(x - 0.34, 0.54 + 0.155 * i, 0.54, 0.68, 3);
        groove(
          [
            [x - 0.43, 1.19],
            [x + 0.43, 1.2],
          ],
          0.56,
          0.058,
          rust,
        );
        arch(side);
        // Fractured wall wings.
        for (let j = 0; j < 2; j++) {
          const u = x + side * (1.13 + j * 0.97);
          slab(u - 0.49, u + 0.49, 0, 0.72, base + 0.49 - 0.24 * j, 1.4, ash);
          if (!j)
            slab(u - 0.47, u + 0.45, 0.07, 0.68, base + 0.83, 0.36, lichen);
        }
      } else if (x === 0) {
        // A village under the same high mark as the tally stone on land.
        slab(-1.38, 1.38, z, 1.06, base + 0.31, 1, ash);
        panel(0, base + 0.23, z + 0.37, 1.15, 2.11 - base);
        const d = z + 0.38;
        sun(0.47, 1.76, d, 0.22);
        for (const [u, h] of [
          [-0.67, 1.17],
          [-0.12, 1.34],
          [0.54, 1.09],
        ]) {
          groove(
            [
              [u - 0.18, 0.56],
              [u - 0.18, h],
              [u + 0.18, h],
              [u + 0.18, 0.56],
            ],
            d,
            0.046,
          );
          groove(
            [
              [u - 0.27, h - 0.016],
              [u, h + 0.237],
              [u + 0.27, h - 0.016],
            ],
            d,
            0.065,
          );
          groove(
            [
              [u - 0.046, 0.59],
              [u - 0.046, 0.86],
              [u + 0.046, 0.86],
              [u + 0.046, 0.59],
            ],
            d,
            0.038,
          );
        }
        for (let i = 0; i < 3; i++) waves(-1, 0.52 + i * 0.18, d + 0.014, 2, 8);
        groove(
          [
            [-1.09, 1.55],
            [1.09, 1.6],
          ],
          d + 0.03,
          0.062,
          rust,
        );
        // Broken courses of the back wall. A few stones lie in the silt.
        for (let i = 0; i < 7; i++) {
          const u = (i - 3) * 0.91,
            h = base + 0.32;
          slab(u - 0.46, u + 0.45, z - 0.84, 0.66, h, 1.3, shale);
          if (i !== 6)
            slab(u - 0.57, u + 0.34, z - 0.84, 0.66, h + 0.34, 0.37, ash);
          if (i === 1 || i === 2 || i === 4)
            slab(u - 0.42, u + 0.46, z - 0.84, 0.65, h + 0.66, 0.35, lichen);
        }
        fragment(-2.51, base + 0.1, z, 0.46);
        fragment(2.42, base + 0.07, z + 0.13, 0.53);
        // Storage jars set up on the last surviving ledge.
        for (const side of [-1, 1]) {
          const u = side * 1.72;
          slab(u - 0.4, u + 0.39, z, 0.84, base + 0.61, 1.46, ash);
          const jar: Ring[] = [
            [0, 0.14],
            [0.34, 0.31],
            [0.48, 0.29],
            [0.59, 0.16],
            [0.73, 0.14],
            [0.76, 0.18],
            [0.8, 0.18],
            [0.8, 0.12],
            [0.59, 0.12],
          ].map(([h, r]) => [
            base + 0.61 + h * (side < 0 ? 1 : 0.73),
            r,
            r,
            u,
            z,
          ]);
          form(jar.slice(0, 3), 0xbc6442, 12);
          form(jar.slice(2, 4), 0xe2bb85, 12);
          form(jar.slice(3), 0xaf5939, 12, 0, dark);
        }
      } else {
        slab(x - r - 0.15, x + r + 0.15, z, 1.26, base + 0.2, 0.94, shale);
        // Fluting continues into the broken tops.
        form(
          [
            [base + 0.18, r, r, x, z],
            [base + 0.32, r * 0.91, r * 0.91, x, z],
            [top - 0.12, r * 0.75, r * 0.75, x + 0.065, z],
            [top, r * 0.67, r * 0.67, x + 0.11, z - 0.04],
          ],
          ash,
          16,
          0.14,
          lichen,
        );
        if (top - base > 1.3)
          slab(x - 0.53, x + 0.61, z, 1.05, top, 0.18, light);
      }
      for (let k = 0; k < 3; k++)
        fragment(
          x + rand() - 0.5,
          base + 0.09,
          z + 0.64 + 0.26 * rand(),
          0.13 + 0.28 * rand(),
        );
    }
  } else if (site.kind === "quern") {
    // The broken boundary follows the contour, with each surviving course
    // narrower than the one underneath. A few tiles have slipped downhill.
    for (let i = 0; i < 7; i++) {
      const x = (i - 3) * 0.78,
        z = -0.91 + rand() * 0.1,
        h = site.levels[i];
      const courses = [1, 2, 3, 2, 1, 1, 2][i];
      for (let j = 0; j < courses; j++) {
        const stagger = j === 1 ? -0.14 : 0;
        slab(
          x - 0.402 + stagger,
          x + 0.38 + stagger,
          z - 0.05 * j,
          0.53 - 0.03 * j,
          h + 0.26 + j * 0.256,
          j ? 0.27 : 0.81,
          rand() > 0.72 ? lichen : ash,
        );
      }
      if (i !== 3) fragment(x, h + 0.03, z + 0.36, 0.18 + 0.12 * rand());
    }
    // A hollow feed eye, a cut-away rim and radial dressing grooves.
    form(
      [
        [-0.48, 0.61, 0.6],
        [0.179, 0.63, 0.604],
        [0.23, 0.592, 0.584],
      ],
      shale,
      19,
    );
    const broken = site.wear * 1.35 + 0.76;
    const disk = (r: number, h: number, a: number): P => [
      r * sin(a) + 0.045,
      h + 0.036 * cos(a),
      r * cos(a) + 0.051,
    ];
    for (let i = 0; i < 30; i++) {
      const a = (i * PI) / 15,
        b = ((i + 1) * PI) / 15;
      const radius = (t: number) =>
        0.569 - 0.184 * Math.max(0, 1 - 4 * Math.abs(t - broken));
      const outer = (t: number, h: number) => disk(radius(t), h, t);
      const ring = (r: number, h: number) => [disk(r, h, a), disk(r, h, b)];
      const profile = [
        ring(0.112, 0.238),
        ring(0.112, 0.46),
        ring(0.145, 0.492),
        [outer(a, 0.476), outer(b, 0.476)],
        [outer(a, 0.242), outer(b, 0.242)],
      ];
      for (let j = 1; j < profile.length; j++) {
        const [p, q] = profile[j - 1],
          [r, s] = profile[j];
        const shade = j === 1 ? dark : j === 4 ? shale : light;
        face(p, r, q, shade);
        face(r, s, q, shade);
      }
      if (i % 2 === 0 && Math.abs(a - broken) > 0.41) {
        const p = disk(0.188, 0.502, a),
          q = disk(0.188, 0.502, a + 0.075),
          r = disk(0.52, 0.492, a + 0.182),
          s = disk(0.52, 0.492, a + 0.218);
        face(p, q, r, shale);
        face(q, s, r, shale);
      }
    }
    // Remains of a fired storage jar. The rim is missing one side.
    const clay = 0x9c5e3b;
    const jar = (a: number, r: number, h: number): P => [
      -0.93 + sin(a) * r,
      h,
      0.04 + cos(a) * r,
    ];
    for (let i = 0; i < 15; i++) {
      const a = (2 * PI * i) / 15,
        b = (2 * PI * (i + 1)) / 15;
      const profile: XY[] = [
        [0.128, -0.32],
        [0.197, 0.05],
        [0.314, 0.32],
        [0.31, 0.42],
        [0.286, 0.47],
        [0.194, 0.56],
        [0.19, 0.608],
        [0.161, 0.61],
        [0.143, 0.44],
      ];
      for (let j = 1; j < profile.length; j++) {
        if (j > 3 && i >= 9 && i < 14) continue;
        const [r, h] = profile[j - 1],
          [u, v] = profile[j];
        const tone = j === 4 ? 0xdbc598 : j === 8 ? dark : clay;
        face(jar(a, r, h), jar(b, r, h), jar(a, u, v), tone);
        face(jar(b, r, h), jar(b, u, v), jar(a, u, v), tone);
      }
    }
    form(
      [
        [0.29, 0.21, 0.21, -0.93, 0.04],
        [0.327, 0.271, 0.271, -0.93, 0.04],
      ],
      dark,
      10,
    );
    for (let i = 0; i < 4; i++)
      fragment(0.62 + 0.16 * i, 0.05, 0.22 * i, 0.18 + 0.19 * rand());
  } else if (site.kind === "channel") {
    // A narrow dry leat made of six socketed blocks. Fluting and pale mineral
    // lines continue through the broken section, then stop in open ground.
    site.levels.forEach((y, i) => {
      const z = (i - 2.5) * 0.8;
      const outline: XY[] = [
        [-0.5, -0.51],
        [0.5, -0.51],
        [0.52, 0.118],
        [0.46, 0.163],
        [0.308, 0.165],
        [0.225, 0.061],
        [0.119, 0.012],
        [0, 0],
        [-0.119, 0.012],
        [-0.225, 0.061],
        [-0.308, 0.165],
        [-0.46, 0.163],
        [-0.52, 0.118],
      ];
      if (i === 4) {
        outline.splice(9, 4, [-0.212, 0.022], [-0.234, -0.07]);
        outline[0][0] = -0.24;
      }
      const wall = (k: number): P[] =>
        outline.map(([x, h]) => [x, y + h + 0.035 * k, z - 0.395 * k]);
      const a = wall(1),
        b = wall(-1);
      for (let j = 0; j < a.length; j++) {
        const n = (j + 1) % a.length;
        const c = j === 4 || j === 9 ? light : j >= 5 && j < 9 ? 0x5c7063 : ash;
        face(a[j], a[n], b[j], c);
        face(a[n], b[n], b[j], c);
      }
      // Split the end into a base and two lips to leave a real open trough.
      for (const row of [a, b]) {
        for (let j = 2; j < 7; j++) face(row[1], row[j + 1], row[j], shale);
        for (let j = 7; j < row.length - 1; j++)
          face(row[0], row[j], row[j + 1], shale);
        face(row[0], row[1], row[7], shale);
      }
      if (i === 4 || i === 0 || i === 2) fragment(-0.59, y - 0.18, z, 0.28);
      if (i === 1 || i === 3) fragment(0.58, y - 0.15, z, 0.23);
    });
    const h = site.levels[0];
    slab(-0.78, 0.78, -2.61, 0.62, h + 0.89, 1.66, shale);
    slab(-0.82, 0.82, -2.61, 0.67, h + 1.0, 0.157, lichen);
    // The round outlet is dark and dry.
    const ring = (r: number, d: number): P[] =>
      Array.from({ length: 14 }, (_, i) => [
        r * cos((i * PI) / 7),
        h + 0.265 + r * sin((i * PI) / 7),
        d,
      ]);
    const socket = ring(0.24, -2.342),
      rim = ring(0.215, -2.176),
      bore = ring(0.149, -2.174),
      hole = ring(0.145, -2.27);
    join(socket, rim, ash);
    join(rim, bore, light);
    join(bore, hole, shale);
    close(hole, 0x1a211e);
    sun(0, h + 0.668, -2.297, 0.113);
  } else if (site.kind === "gauge") {
    // The lower marks resemble ripples. The last line cuts through the sun.
    const rim: XY[] = [
      [-0.47, -0.74],
      [0.51, -0.74],
      [0.465, 1.24],
      [0.213, 1.682],
      [-0.178, 1.71],
      [-0.424, 1.56],
    ];
    const a: P[] = rim.map(([x, y]) => [x, y, 0.253]);
    const b: P[] = rim.map(([x, y]) => [x * 1.11, y + 0.064, 0.128]);
    const c: P[] = rim.map(([x, y]) => [x + 0.042, y - 0.04, -0.296]);
    close(a, 0x86867a);
    join(a, b, light, 0.17);
    join(b, c, shale, 0.28);
    close(c, ash);
    sun(-0.07, 1.326, 0.26, 0.187);
    for (let i = 0; i < 5; i++) {
      const y = 0.16 + i * 0.184;
      groove(
        [
          [-0.364, y],
          [-0.268, y + 0.024],
          [-0.18, y - 0.016],
          [-0.093, y + 0.021],
          [-0.022, y],
        ],
        0.26,
        0.025,
      );
      for (let j = 0; j <= i; j++)
        groove(
          [
            [0.055 + j * 0.066, y - 0.036],
            [0.088 + j * 0.066, y + 0.051],
          ],
          0.26,
          0.017,
        );
    }
    groove(
      [
        [-0.404, 1.19],
        [0.385, 1.198],
      ],
      0.272,
      0.03,
      0x7d492e,
    );
    // A later hand has cut a procession carrying jars above the high mark.
    for (const [x, y] of [
      [0.128, 1.263],
      [0.264, 1.308],
    ]) {
      groove(
        [
          [x - 0.04, y],
          [x, y + 0.063],
          [x + 0.038, y + 0.004],
        ],
        0.263,
        0.016,
      );
      groove(
        [
          [x, y + 0.063],
          [x, y + 0.148],
        ],
        0.263,
        0.024,
      );
      groove(
        [
          [x - 0.045, y + 0.062],
          [x - 0.025, y + 0.119],
          [x + 0.043, y + 0.074],
        ],
        0.263,
        0.014,
      );
      groove(
        [
          [x - 0.032, y + 0.159],
          [x + 0.028, y + 0.159],
          [x + 0.016, y + 0.19],
          [x - 0.019, y + 0.19],
          [x - 0.032, y + 0.159],
        ],
        0.264,
        0.015,
      );
    }
    for (let i = 0; i < 5; i++)
      fragment(
        -0.54 + 0.241 * i,
        0.023,
        0.255 + 0.12 * rand(),
        0.21 + 0.18 * rand(),
      );
    fragment(0.47, -0.07, -0.127, 0.376);
  } else if (site.kind === "steps") {
    site.treads.forEach(({ height, left, right }, i) => {
      const v = (4.5 - i) * stride,
        y = height - site.y;
      const crack = (i % 2 ? 1 : -1) * (0.22 + 0.16 * rand());

      slab(
        left,
        crack - 0.009,
        v,
        stride - 0.001,
        y,
        0.61,
        i % 3 ? ash : 0x858472,
      );
      slab(
        crack + 0.009,
        right,
        v - 0.014,
        stride,
        y - 0.013,
        0.64,
        i % 2 ? 0x838579 : 0x969586,
      );
      for (const x of [left, right])
        if (rand() < 0.74) fragment(x, y - 0.05, v, 0.13 + 0.14 * rand());
    });
    // The short remnant of a carved end post is almost buried in the bank.
    const y = site.treads[1].height - site.y,
      z = 3.5 * stride;
    slab(-1.39, -0.88, z, 0.54, y + 0.54, 1.3, ash);
    sun(-1.13, y + 0.36, z + 0.276, 0.111);
    fragment(-1.16, y + 0.5, z, 0.23);
  } else if (site.kind === "carving") {
    // The face is a single cleavage plane surrounded by fractured stone.
    const rim: XY[] = [
      [-1.11, -0.66],
      [0.89, -0.57],
      [1.29, 0.15],
      [0.94, 1.12],
      [0.69, 1.445],
      [-0.32, 1.78],
      [-0.89, 1.67],
      [-1.13, 1.31],
      [-1.23, 0.32],
    ];
    const a: P[] = rim.map(([x, y]) => [x, y, 0.51]);
    const b: P[] = rim.map(([x, y]) => [
      x * 1.14,
      y * 1.15,
      0.12 - 0.25 * rand(),
    ]);
    const c: P[] = rim.map(([x, y]) => [
      x * 0.79 + 0.12,
      y * 0.94,
      -0.66 - 0.13 * rand(),
    ]);
    close(a, 0x73776a);
    join(b, a, ash, 0.36);
    join(c, b, shale, 0.26);
    close(c.reverse(), shale);
    const line = (path: XY[], w = 0.031) => groove(path, 0.517, w);
    // Leaping stag with branching antlers and a worn track below the hooves.
    line(
      [
        [-0.84, 0.94],
        [-0.63, 0.88],
        [-0.22, 0.91],
        [0.08, 0.88],
        [0.38, 1.14],
        [0.57, 1.11],
        [0.71, 1.01],
        [0.55, 0.97],
        [0.39, 0.99],
        [0.23, 0.65],
        [-0.04, 0.59],
        [-0.42, 0.66],
        [-0.62, 0.59],
        [-0.7, 0.78],
        [-0.84, 0.94],
      ],
      0.038,
    );
    line([
      [-0.61, 0.71],
      [-0.79, 0.49],
      [-0.73, 0.27],
    ]);
    line([
      [-0.39, 0.65],
      [-0.54, 0.48],
      [-0.37, 0.32],
    ]);
    line([
      [0.08, 0.62],
      [0.32, 0.42],
      [0.6, 0.37],
    ]);
    line([
      [0.22, 0.67],
      [0.51, 0.64],
      [0.76, 0.49],
    ]);
    line([
      [0.39, 1.12],
      [0.2, 1.3],
      [0.13, 1.53],
    ]);
    line(
      [
        [0.24, 1.31],
        [-0.01, 1.34],
        [-0.13, 1.49],
      ],
      0.023,
    );
    line([
      [0.43, 1.12],
      [0.47, 1.38],
      [0.38, 1.49],
    ]);
    line(
      [
        [0.46, 1.25],
        [0.64, 1.38],
      ],
      0.021,
    );
    line(
      [
        [-0.61, 0.82],
        [-0.43, 0.67],
        [-0.26, 0.88],
        [-0.08, 0.62],
        [0.07, 0.87],
      ],
      0.018,
    );
    sun(-0.53, 1.27, 0.517, 0.15);
    line(
      [
        [-0.97, 0.28],
        [-0.67, 0.17],
        [-0.26, 0.24],
        [-0.14, 0.18],
      ],
      0.019,
    );
    line(
      [
        [0.11, 0.16],
        [0.28, 0.21],
        [0.81, 0.18],
      ],
      0.019,
    );
    groove(
      [
        [0.77, 1.31],
        [0.82, 1.03],
        [0.66, 0.82],
        [0.72, 0.75],
        [0.56, 0.57],
      ],
      0.526,
      0.015,
    );
    for (let i = 0; i < 9; i++)
      fragment(
        (i % 2 ? -1 : 1) * (0.79 + rand() * 0.45),
        0.02,
        0.37 + rand() * 0.27,
        0.15 + rand() * 0.31,
      );
    for (let i = 0; i < 5; i++)
      fragment(-0.82 + i * 0.13, 1.81 + 0.05 * sin(i), 0.18, 0.18);
    fragment(-1.15, 0.22, 0.21, 0.56);
    fragment(1.13, 0.13, 0.31, 0.43);
  } else {
    // A worn figure holding a shallow, empty basin. The folds run through
    // the entire mantle, down to a plinth partly swallowed by the slope.
    slab(-0.66, 0.67, 0, 1.11, 0.21, 0.97, ash);
    slab(-0.56, 0.55, 0, 0.98, 0.34, 0.19, light);
    form(
      [
        [0.31, 0.45, 0.36],
        [0.48, 0.426, 0.34],
        [1.11, 0.297, 0.243],
        [1.47, 0.36, 0.25],
        [1.78, 0.44, 0.24],
        [1.94, 0.26, 0.23],
      ],
      0x81877c,
      24,
      0.176,
    );
    form(
      [
        [1.18, 0.44, 0.27, 0, -0.045],
        [1.65, 0.51, 0.31, 0, -0.02],
        [1.83, 0.44, 0.31],
        [2.02, 0.26, 0.21],
      ],
      0x9d9f8c,
      14,
      0.058,
    );
    form(
      [
        [1.73, 0.39, 0.28, 0, -0.1],
        [2.1, 0.358, 0.32, 0, -0.046],
        [2.37, 0.308, 0.32],
        [2.56, 0.19, 0.236, -0.02],
        [2.61, 0.098, 0.159, -0.035],
      ],
      ash,
      13,
      0.056,
      lichen,
    );
    form(
      [
        [2.26, 0.24, 0.135, 0, 0.235],
        [2.334, 0.237, 0.17, 0, 0.206],
        [2.484, 0.167, 0.122, -0.015, 0.169],
      ],
      ash,
      11,
      0.018,
    );
    // Sculpted brow, recessed eyes, tapered cheeks, bridge and chin.
    form(
      [
        [1.881, 0.062, 0.1, 0, 0.215],
        [2.045, 0.187, 0.158, 0, 0.19],
        [2.23, 0.194, 0.162, 0, 0.185],
        [2.35, 0.143, 0.111, 0, 0.16],
      ],
      light,
      10,
    );
    for (const k of [-1, 1]) {
      form(
        [
          [1.78, 0.078, 0.115, 0.32 * k, 0.24],
          [2.05, 0.097, 0.118, 0.254 * k, 0.2],
          [2.32, 0.077, 0.136, 0.217 * k, 0.19],
          [2.49, 0.082, 0.14, 0.123 * k, 0.119],
          [2.55, 0.032, 0.078, 0.033 * k, 0.067],
        ],
        0x868c7b,
        7,
      );
      face(
        [k * 0.023, 2.185, 0.361],
        [k * 0.159, 2.202, 0.298],
        [k * 0.094, 2.138, 0.344],
        dark,
      );
      form(
        [
          [1.19, 0.137, 0.163, k * 0.393, 0.07],
          [1.32, 0.18, 0.181, k * 0.4, 0.043],
          [1.62, 0.138, 0.17, k * 0.405, 0.008],
          [1.79, 0.1, 0.132, k * 0.378, 0],
        ],
        ash,
        10,
        0.065,
      );
      form(
        [
          [1.213, 0.097, 0.164, k * 0.377, 0.167],
          [1.354, 0.134, 0.206, k * 0.32, 0.24],
          [1.436, 0.112, 0.156, k * 0.198, 0.332],
        ],
        light,
        9,
      );
      form(
        [
          [1.354, 0.086, 0.102, k * 0.196, 0.398],
          [1.48, 0.077, 0.108, k * 0.172, 0.437],
          [1.516, 0.044, 0.061, k * 0.166, 0.434],
        ],
        0xb4b29e,
        7,
      );
    }
    face([0, 2.235, 0.359], [-0.061, 2.071, 0.351], [0, 2.079, 0.417], light);
    face([0, 2.235, 0.359], [0, 2.079, 0.417], [0.061, 2.071, 0.351], ash);
    groove(
      [
        [-0.055, 2.013],
        [0, 2.021],
        [0.055, 2.013],
      ],
      0.349,
      0.012,
    );
    form(
      [
        [1.405, 0.128, 0.116, 0, 0.45],
        [1.565, 0.304, 0.278, 0, 0.45],
        [1.604, 0.29, 0.269, 0, 0.45],
        [1.608, 0.237, 0.207, 0, 0.45],
      ],
      ash,
      14,
      0,
      dark,
    );
    // Chiselled pendant echoes the same sun as the rock and step post.
    slab(-0.138, 0.138, 0.282, 0.146, 1.9, 0.252, light);
    sun(0, 1.799, 0.362, 0.069);
    for (let i = 0; i < 10; i++)
      fragment(
        (i % 2 ? -1 : 1) * (0.4 + 0.27 * rand()),
        0.09,
        0.5 * rand(),
        0.12 + 0.22 * rand(),
      );
    for (let i = 0; i < 5; i++)
      fragment(
        0.09 + rand() * 0.21,
        2.567 - i * 0.045,
        -0.055,
        0.084 + 0.039 * rand(),
      );
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(tint, 3));
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

export function relics(w: World, ground: T.Texture, ripples = ground) {
  const group = new T.Group();
  const clock = { value: 0 };
  const focus = { value: new T.Vector3() };
  const stone = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });
  stone.onBeforeCompile = (shader) => {
    shader.uniforms.grain = { value: ground };
    shader.uniforms.focus = focus;
    shader.uniforms.seconds = clock;
    shader.uniforms.ripples = { value: ripples };
    shader.vertexShader =
      "varying vec3 cut,rockN,stonePoint;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
   cut=position;rockN=normal;
   stonePoint=(modelMatrix*vec4(position,1.)).xyz;`,
      );
    shader.fragmentShader =
      "varying vec3 cut,rockN,stonePoint;uniform sampler2D grain,ripples;uniform float seconds;uniform vec3 focus;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
   vec3 path=focus-cameraPosition;
   float t=clamp(dot(stonePoint-cameraPosition,path)/max(.01,dot(path,path)),0.,1.);
   float d=distance(stonePoint,cameraPosition+t*path);
   if(t<.98&&d<.82&&smoothstep(.19,.82,d)<fract(dot(gl_FragCoord.xy,vec2(.75488,.56984)))) discard;
   vec2 uv=vec2(cut.x+.57*cut.z,cut.y+.16*cut.x+.82*cut.z);
   vec3 patchA=texture2D(grain,uv*.32).rgb;
   vec3 chip=texture2D(grain,uv*1.41).rgb;
   float patina=patchA.r*.44+patchA.g*.23+chip.g*.33;
   float moss=smoothstep(.57,.74,patina+.075*abs(rockN.y)+.035*sin(cut.y*4.+cut.x));
   vec3 base=diffuseColor.rgb;
   float glow=smoothstep(1.13,1.36,max(base.r,max(base.g,base.b)));
   totalEmissiveRadiance+=glow*base*(.53+.15*sin(seconds*1.6+cut.y*2.+cut.x));
   diffuseColor.rgb=mix(base,vec3(.118,.157,.038),moss*.87);
   diffuseColor.rgb*=clamp(.17+.86*patchA.g+.71*chip.g,.31,1.56);
   diffuseColor.rgb+=vec3(.13,.135,.074)*smoothstep(.71,.81,chip.r*.61+patchA.b*.39);
   if(stonePoint.y < -1.){
     vec2 uvWater=(stonePoint.xz+stonePoint.y*vec2(.23,.41))*.169;
     vec3 a=texture2D(ripples,uvWater+seconds*vec2(.01,-.018)).rgb;
     float b=texture2D(ripples,mat2(.91,.42,-.42,.91)*uvWater*1.3+(a.rg-.5)*.069+seconds*vec2(-.024,.016)).b;
     diffuseColor.rgb*=vec3(.8,1.1,1.12)*(1.+a.b*b*1.55+.47*b+.34*a.b);
   }
   `,
      );
  };
  const active = new Map<string, T.Mesh>();
  let a = Infinity,
    b = Infinity;
  function update(
    p: T.Vector3,
    hidden: boolean,
    submerged = false,
    seconds = 0,
  ) {
    clock.value = seconds;
    group.visible = !hidden;
    focus.value.copy(p);
    focus.value.y += 1.04;
    const i = Math.round(p.x / 12),
      j = Math.round(p.z / 12);
    if (i !== a || j !== b) {
      a = i;
      b = j;
      const near = [
        ...w.history.nearby(12 * i, 12 * j, 68),
        ...w.giants.nearby(12 * i, 12 * j, 190),
        ...w.bones.nearby(12 * i, 12 * j, 53),
      ];
      for (const [id, m] of active)
        if (!near.some((s) => s.id === id)) {
          group.remove(m);
          m.geometry.dispose();
          active.delete(id);
        }
      for (const s of near)
        if (!active.has(s.id)) {
          const m = new T.Mesh(relicGeometry(s, w.floorAt), stone);
          m.position.set(s.x, s.y, s.z);
          m.rotation.y = s.yaw;
          m.name = s.kind;
          m.userData.giant = "ribs" in s;
          m.userData.remain = "deep" in s || m.userData.giant;
          m.userData.drowned = "deep" in s ? s.deep : "piers" in s && !!s.piers;
          m.receiveShadow = true;
          m.castShadow = true;
          group.add(m);
          active.set(s.id, m);
        }
    }
    for (const m of active.values()) {
      const d = m.position.distanceToSquared(p);
      m.visible =
        submerged === m.userData.drowned &&
        d <
          (submerged
            ? 32 * 32
            : m.userData.giant
              ? 178 * 178
              : m.userData.remain
                ? 42 * 42
                : 54 * 54);
      m.castShadow = d < (m.userData.giant ? 68 * 68 : 32 * 32);
    }
  }
  return { group, update };
}
