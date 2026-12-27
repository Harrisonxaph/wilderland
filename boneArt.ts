import { Vector3 } from "three";
import type { BoneSite } from "./remains.ts";
type P = [number, number, number];
type Section = [number, number, number, number];
type Face = (a: P, b: P, c: P, tone: number, gain?: number) => void;
const bone = 0xd0c29c,
  chip = 0xf0dfb8,
  silt = 0x8e8169,
  crack = 0x554634,
  cavity = 0x1d1b19;
const { sin, cos, PI } = Math;

// Local +Z points along the muzzle. Sweep the shafts through a moving
// cross-section so antlers, hooked teeth and ribs have rounded silhouettes.
export function carveBones(
  site: BoneSite,
  face: Face,
  rand: () => number,
  floor?: (x: number, z: number) => number,
) {
  const hart = site.kind === "elderhart",
    ox = site.kind === "longhorn",
    ram = site.kind === "torhorn",
    cat = site.kind === "bogfang",
    sea = site.deep || site.kind === "strandjaw";
  const stain = site.deep ? 0x859e88 : cat ? 0x9a8b61 : silt;
  const hand = site.wear < 0.5 ? -1 : 1;
  function bridge(a: P[], b: P[], tone: number) {
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length,
        g = 0.78 + 0.22 * rand();
      face(a[i], a[j], b[j], tone, g);
      face(a[i], b[j], b[i], tone, g);
    }
  }
  function close(loop: P[], tone: number) {
    for (let i = 2; i < loop.length; i++)
      face(loop[0], loop[i - 1], loop[i], tone);
  }
  function tube(path: Section[], tone = bone, n = 6, grounded = false) {
    // Drape only loose bones and the bottom of the jaw over the terrain.
    if (grounded && floor)
      path = path.map(([x, y, z, r]) => {
        const h =
          floor(
            site.x + x * site.cos + z * site.sin,
            site.z - x * site.sin + z * site.cos,
          ) - site.y;
        return [
          x,
          y + (h - 0.024) * Math.max(0, Math.min(1, (0.53 - y) * 2.6)),
          z,
          r,
        ];
      });
    let prev: P[] = [];
    const normal = new Vector3(),
      across = new Vector3(),
      dir = new Vector3();
    for (let j = 0; j < path.length; j++) {
      const [x, y, z, r] = path[j],
        a = path[Math.max(0, j - 1)],
        b = path[Math.min(j + 1, path.length - 1)];
      dir.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
      if (!j || Math.abs(dir.dot(normal)) > 0.98)
        normal.set(
          0,
          Number(Math.abs(dir.y) < 0.9),
          Number(Math.abs(dir.y) >= 0.9),
        );
      across.crossVectors(dir, normal).normalize();
      normal.crossVectors(across, dir);
      const loop: P[] = Array.from({ length: n }, (_, i) => {
        const t = (2 * PI * i) / n,
          u = r * cos(t),
          v = r * sin(t);
        return [
          x + normal.x * u + across.x * v,
          y + normal.y * u + across.y * v,
          z + normal.z * u + across.z * v,
        ];
      });
      if (j) bridge(prev, loop, tone);
      else close(loop, stain);
      prev = loop;
    }
    close(prev, chip);
  }
  const w = hart ? 0.83 : sea ? 0.88 : ox ? 1.12 : 1,
    length = sea ? 1.32 : cat ? 0.83 : 1;
  // Build the braincase, brow, nasal bridge and upper jaw as a single shell.
  const rows = [
    [-0.78, 0.76, 0.35, 0.39],
    [-0.41, 0.84, 0.69, 0.66],
    [0.03, 0.96, 0.79, 0.67],
    [0.38, 0.9, 0.72, 0.56],
    [0.61, 0.77, 0.45, 0.45],
    [0.93, 0.61, 0.36, 0.33],
    [1.18, 0.54, 0.32, 0.28],
    [1.24, 0.54, 0.23, 0.22],
  ];
  let prev: P[] = [];
  for (const [z, y, r, h] of rows) {
    const loop: P[] = Array.from({ length: 14 }, (_, i) => {
      const t = (2 * PI * i) / 14,
        k = 1 + 0.07 * (rand() - 0.5);
      return [r * w * cos(t) * k, y + h * sin(t) * k, z * length];
    });
    if (prev.length) bridge(prev, loop, bone);
    else close(loop, stain);
    prev = loop;
  }
  close(prev, stain);
  function socket(
    side: number,
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    angle: number,
  ) {
    const loop = (scale: number, depth: number): P[] =>
      Array.from({ length: 11 }, (_, i) => {
        const t = (2 * PI * i) / 11,
          u = cos(t) * r * scale,
          v = sin(t) * h * scale;
        return [
          side * (x + u * cos(angle) + depth * sin(angle)),
          y + v + 0.19 * u,
          z + depth * cos(angle) - u * sin(angle),
        ];
      });
    const lift = r > 0.14 ? 0.153 : 0;
    const rim = loop(1.19, 0.075 + lift),
      inner = loop(0.87, 0.133 + lift),
      pit = loop(0.69, 0.026 + lift);
    bridge(loop(1.33, -0.166), rim, bone);
    bridge(rim, inner, chip);
    bridge(inner, pit, crack);
    close(pit, r > 0.14 && site.kind === "strandjaw" ? silt : cavity);
  }
  const teeth = sea ? 8 : cat ? 5 : 3;
  for (const s of [-1, 1]) {
    socket(s, 0.477 * w, 1.034, 0.499 * length, 0.249 * w, 0.237, 0.56);
    socket(s, 0.106 * w, 0.574, 1.25 * length, 0.087 * w, 0.142, 0.08);
    tube(
      [
        [0.59 * w * s, 0.93, 0.12 * length, 0.15],
        [0.77 * w * s, 0.68, 0.36 * length, 0.095],
        [0.61 * w * s, 0.52, 0.62 * length, 0.11],
        [0.31 * w * s, 0.51, 0.89 * length, 0.1],
      ],
      bone,
    );
    tube(
      [
        [s * 0.55 * w, 0.53, 0.06, 0.145],
        [s * 0.52 * w, 0.13, 0.35 * length, 0.112],
        [s * 0.29 * w, 0.088, 0.95 * length, 0.09],
        [s * 0.09, 0.14, 1.27 * length, 0.045],
      ],
      stain,
      6,
      true,
    );
    for (let j = 0; j < teeth; j++) {
      if (j === 1 && s === hand) continue;
      const t = j / teeth,
        x = s * w * (0.41 - 0.19 * t),
        z = (0.55 + 0.72 * t) * length,
        y = 0.51 - t * 0.188;
      const fang = cat && j === teeth - 1;
      tube(
        [
          [x, y, z, fang ? 0.098 : 0.079],
          [x, y - 0.13, z + 0.032, 0.064],
          [
            x * 1.1,
            y - (fang ? 0.49 : 0.19 + rand() * 0.106),
            z + (fang ? 0.21 : 0.006),
            sea || cat ? 0.009 : 0.049,
          ],
        ],
        chip,
        5,
      );
    }
    // The highland horns curl forward, the woodland rack branches like roots.
    const root = s * 0.51 * w;
    if (hart) {
      const t = s === hand ? 0.68 : 1;
      tube(
        [
          [root, 1.31, 0, 0.187],
          [s * 0.81, 1.8, -0.25, 0.148],
          [s * 1.21, 2.01, -0.36, 0.117],
          [s * 1.73, 2.4, -0.54, 0.087],
          [s * 1.87, 2.4 + 0.84 * t, -0.52, 0.012],
        ],
        stain,
        8,
      );
      tube(
        [
          [s * 0.79, 1.72, -0.21, 0.11],
          [s * 0.72, 2.32, 0.19, 0.073],
          [s * 0.53, 2.79, 0.32, 0.01],
        ],
        bone,
      );
      tube(
        [
          [s * 1.21, 2.01, -0.36, 0.102],
          [s * 1.14, 2.53, -0.42, 0.082],
          [s * 1.39, 2.92, -0.53, 0.014],
        ],
        bone,
      );
      if (s !== hand)
        tube(
          [
            [s * 1.17, 2.52, -0.41, 0.056],
            [s * 0.94, 2.86, -0.33, 0.01],
          ],
          bone,
        );
      tube(
        [
          [s * 1.69, 2.37, -0.5, 0.077],
          [s * 2.08, 2.59, -0.41, 0.052],
          [s * 2.24, 2.83, -0.4, 0.01],
        ],
        stain,
      );
    } else if (ram) {
      const horn: Section[] = [];
      for (let i = 0; i <= (s === hand ? 12 : 15); i++) {
        const t = i * 0.38 - 0.69;
        horn.push([
          s * (1.17 - 0.58 * cos(t)),
          1.03 + 0.72 * sin(t),
          -0.42 + 0.103 * i,
          0.323 - 0.019 * i,
        ]);
      }
      tube(horn, stain, 9);
      for (let i = 1; i < 10; i += 2) {
        const [x, y, z, r] = horn[i],
          [a, b, c] = horn[i + 1];
        tube(
          [
            [x, y, z, r * 1.06],
            [
              x + 0.28 * (a - x),
              y + 0.28 * (b - y),
              z + 0.28 * (c - z),
              r * 1.08,
            ],
          ],
          bone,
          9,
        );
      }
    } else if (ox) {
      tube(
        [
          [root, 1.24, 0, 0.257],
          [s * 1.14, 1.33, -0.16, 0.228],
          [s * 1.84, 1.54, -0.27, 0.163],
          [s * 2.17, 1.87, -0.25, 0.117],
          [
            s * (s === hand ? 2.19 : 2.24),
            s === hand ? 1.95 : 2.42,
            -0.22,
            s === hand ? 0.106 : 0.011,
          ],
        ],
        stain,
        9,
      );
    } else if (sea) {
      tube(
        [
          [root, 1.28, -0.04, 0.159],
          [s * 0.77, 1.51, -0.56, 0.126],
          [s * 0.79, 1.44, -1.19, 0.024],
        ],
        bone,
      );
    }
  }
  // The dorsal column curves away from the head. Some ribs have broken
  // above the sediment, others continue down into the ground.
  const pairs = site.deep ? 10 : sea ? 7 : cat ? 3 : 5;
  for (let i = 0; i < pairs; i++) {
    const t = i / pairs,
      x = 0.52 * hand * t * t,
      z = -0.65 - (site.deep ? 3.35 : 1.97) * t,
      y = 0.96 + 0.39 * sin(t * PI) - t * (site.deep ? 1.38 : 0.66);
    tube(
      [
        [x, y, z + 0.082, 0.168],
        [x, y + 0.035, z, 0.221],
        [x, y - 0.05, z - 0.144, 0.155],
      ],
      stain,
    );
    tube(
      [
        [x, y, z, 0.144],
        [x, y + 0.32 + rand() * 0.28, z - 0.14, 0.03],
      ],
      bone,
    );
    for (const s of [-1, 1]) {
      if (rand() < 0.15) continue;
      const span = (0.64 + 0.47 * sin(t * PI)) * (sea ? 1.31 : 1),
        u = x + s * span;
      const rib: Section[] = [
        [x, y, z, 0.102],
        [x + s * span * 0.61, y + 0.24, z - 0.06, 0.083],
        [u, y + 0.04, z, 0.079],
        [u + 0.11 * s, y - 0.32, z + 0.17, 0.061],
      ];
      if (rand() > 0.36) rib.push([u - s * 0.18, -0.22, z + 0.45, 0.036]);
      tube(rib, bone);
    }
  }
  // Loose limb bones partly buried in the soil.
  for (let i = 0; i < 3; i++) {
    const s = i === 1 ? hand : -hand,
      x = s * (1.04 + rand() * 0.42),
      z = rand() * 1.08 - 0.42;
    tube(
      [
        [x, -0.016, z, 0.154],
        [x + s * 0.08, 0.084, z + 0.16, 0.094],
        [x + s * 0.34, 0.066, z + 0.84, 0.068],
        [x + s * 0.41, -0.083, z + 1, 0.165],
      ],
      stain,
      6,
      true,
    );
  }
}
