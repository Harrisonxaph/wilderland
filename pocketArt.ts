import { model } from "./fieldArt.ts";
import type { World } from "./world.ts";
import type { Pocket } from "./calendar.ts";
const { sin, cos } = Math;
const bark = 0x613f29,
  bronze = 0xb38349,
  ash = 0x6a6862,
  base = 0x787263,
  white = 0xe6dbad,
  gilt = 0xe2b342;
type V = [number, number, number];
// One immutable mesh per locality. Anchor every off-centre object to its
// own soil sample so the ring follows slopes and survives stream handovers.
export function pocketArt(w: World, p: Pocket) {
  const { kind: k } = p,
    { shape: s, rod: r, block: b, tri, finish } = model();
  const obstacles: { x: number; z: number; r: number }[] = [];
  const solid = (x: number, z: number, r: number) =>
    obstacles.push({ x: p.x + x, z: p.z + z, r: r + 0.21 });
  const floor = (x: number, z: number) => w.floorAt(p.x + x, p.z + z) - p.y;
  const rand = (i: number) =>
    w.hash(Math.floor(p.x) + i, Math.floor(p.z) - i * 97);
  const rock = (
    x: number,
    z: number,
    d: number,
    h: number,
    c: number,
    y = floor(x, z),
  ) => {
    if (h > 1.12 && k !== "snow") solid(x, z, d * 0.73);
    s(
      [
        [x, y - 0.45 * d, z, d * 0.8, d * 0.78],
        [x + 0.11 * d, y + h * 0.68, z, d, d * 0.83],
        [x - 0.08 * d, y + h, z, d * 0.58, d * 0.42],
      ],
      c,
      6,
    );
  };
  const leaf = (x: number, y: number, z: number, a: number, c: number) =>
    s(
      [
        [x, y - a * 0.62, z, a * 0.45, a * 0.48],
        [x, y, z, a, a],
        [x + 0.21 * a, y + a * 0.76, z, a * 0.23, a * 0.34],
      ],
      c,
      6,
    );
  const wild = (x: number, z: number, c: number, i: number) => {
    const y = floor(x, z),
      h = 0.35 + rand(i) * 0.56;
    const dx = (rand(i + 474) - 0.5) * 0.49;
    r([x, y - 0.06, z], [x + dx, y + h + 0.11, z], 0.014, 0x546d33, 0.009, 3);
    for (const d of [-1, 1]) {
      const root: V = [x + dx * 0.5, y + h * 0.38, z],
        tip: V = [x + 0.24 * d, y + 0.67 * h, z - 0.047 * d];
      tri(root, [x + 0.13 * d, y + 0.52 * h, z + 0.071], tip, 0x6a8a43);
    }
    if (k === "lavender") {
      for (let j = 0; j < 4; j++) {
        const v = y + h + j * 0.063,
          u = x + dx * (1 + j * 0.077);
        const radius = 0.073 - j * 0.009;
        for (let face = 0; face < 4; face++) {
          const a = ((face + j * 0.51) * Math.PI) / 2;
          const left: V = [u + radius * cos(a), v + 0.043, z + radius * sin(a)];
          const right: V = [
            u - radius * sin(a),
            v + 0.043,
            z + radius * cos(a),
          ];
          tri(left, right, [u, v, z], 0x75439e);
          tri(
            right,
            left,
            [u + 0.009, v + 0.092, z],
            j === 3 ? 0xe8c5fa : j % 2 ? 0xa476d1 : 0x9861c8,
          );
        }
      }
    } else {
      for (let j = 0; j < 5; j++) {
        const a = j * 1.257,
          u = x + dx + 0.125 * sin(a),
          v = z + 0.125 * cos(a);
        tri(
          [x + dx, y + h, z],
          [u + 0.07 * cos(a), y + h + 0.067, v - 0.07 * sin(a)],
          [u - 0.07 * cos(a), y + h + 0.067, v + 0.07 * sin(a)],
          c,
        );
      }
      r([x + dx, y + h, z], [x + dx, y + h + 0.05, z], 0.047, gilt, 0.035, 4);
    }
  };
  const plinth = (x: number, z: number, h: number, y = floor(x, z)) => {
    solid(x, z, 0.38);
    b(x, y + 0.12, z, 0.92, 0.4, 0.88, ash);
    s(
      [
        [x, y + 0.24, z, 0.48, 0.48],
        [x - 0.04, y + h, z, 0.32, 0.32],
      ],
      base,
      6,
    );
    b(x - 0.04, y + h, z, 0.62, 0.094, 0.62, 0x979376);
    if (h > 1.3) {
      for (let j = 0; j < 4; j++) {
        const t = ((j + 1) * h) / 6;
        b(x - 0.056, y + t, z, 0.65, 0.025, 0.66, 0x535347);
      }
      crest(x, y + h * 0.56, z + 0.364);
    }
    if (h > 1.3) b(x - 0.04, y + h - 0.24, z, 0.58, 0.051, 0.58, bronze);
  };
  const crest = (x: number, y: number, z: number) => {
    for (const side of [-1, 1]) {
      r([x, y, z], [x + side * 0.52, y + 0.36, z], 0.059, gilt, 0.037, 5);
      r(
        [x + 0.23 * side, y + 0.18, z],
        [x + side * 0.18, y + 0.57, z],
        0.047,
        gilt,
        0.03,
        4,
      );
    }
    r([x, y - 0.43, z], [x, y, z], 0.055, gilt);
  };
  switch (k) {
    case "spring":
    case "tarn":
    case "steam":
    case "peat":
    case "tide":
    case "cistern": {
      const d = k === "tarn" ? 3.7 : k === "cistern" ? 1.5 : 2.1;
      const cap = k === "cistern" ? 0.51 : 0.23;
      s(
        [
          [0, -0.24, 0, d, d * 0.78],
          [0, cap, 0, d * 0.95, d * 0.71],
        ],
        k === "peat" ? 0x664327 : k === "cistern" ? 0x183744 : 0x50c2c8,
        16,
      );
      for (let i = 0; i < 22; i++) {
        const a = i * 0.2856,
          x = sin(a) * d,
          z = cos(a) * d * 0.76;
        if (k === "cistern")
          b(x, 0.3 + rand(i) * 0.14, z, 0.56, 0.98, 0.46, i % 2 ? ash : base);
        else
          rock(
            x,
            z,
            0.24 + d * 0.12,
            cap + 0.07 + rand(i) * 0.33,
            k === "peat"
              ? 0x493828
              : k === "steam"
                ? 0xa97541
                : k === "spring"
                  ? 0xdfd5ad
                  : 0x647977,
            Math.min(0, floor(x, z)),
          );
      }
      if (k === "cistern")
        for (let i = 0; i < 5; i++)
          b(0.16, -0.02, 1.42 + i * 0.67, 0.73, 0.22, 0.64, ash);
      else
        for (let i = 0; i < 11; i++)
          wild(
            sin(1.7 * i) * (d + 0.72),
            cos(1.7 * i) * (d * 0.76 + 0.74),
            k === "peat" ? 0xbb884a : 0xebfbb9,
            i,
          );
      break;
    }
    case "hollow":
    case "apples":
    case "flood":
    case "terrace": {
      for (let i = 0; i < (k === "hollow" ? 1 : 5); i++) {
        const x = k === "hollow" ? 0 : sin(i * 4.92) * 3.9,
          z = k === "hollow" ? 0 : cos(i * 4.92) * 3.9,
          y = floor(x, z);
        if (k === "hollow") {
          for (let j = 0; j < 14; j++) {
            const a = 0.8 + j * 0.36,
              h = 3 + rand(j) * 1.3;
            solid(sin(a) * 1.34, cos(a) * 1.34, 0.3);
            r(
              [sin(a) * 1.45, y - 0.36, cos(a) * 1.45],
              [sin(a) * 1.06, y + h, cos(a) * 1.06],
              0.38,
              j % 2 ? bark : 0x805436,
              0.256,
              5,
            );
            r(
              [sin(a) * 1.2, y + 0.91, cos(a) * 1.2],
              [sin(a) * 2.8, y - 0.31, cos(a) * 2.8],
              0.31,
              bark,
              0.05,
              5,
            );
            if (j % 3 === 0)
              leaf(sin(a) * 1.11, y + h, cos(a) * 1.11, 0.8, 0x547433);
          }
        } else {
          solid(x, z, 0.25);
          const h = k === "flood" ? 3.9 : 2.37;
          r([x, y - 0.33, z], [x + 0.2, y + h, z], 0.29, bark, 0.11);
          for (let j = 0; j < 3; j++) {
            const u = x + sin(j * 2.08) * 0.98,
              v = z + cos(j * 2.08) * 0.95,
              t = y + h + 0.47 * sin(j + 2 * i);
            r([x + 0.1, y + h * 0.53, z], [u, t, v], 0.136, bark, 0.046);
            if (k === "flood") {
              r(
                [u, t, v],
                [u + 0.7, t + 0.46, v - 0.16],
                0.06,
                0x96806a,
                0.025,
              );
              continue;
            }
            leaf(u, t + 0.32, v, 1.19, j % 2 ? 0x7d992e : 0x527235);
            for (const d of [-0.54, 0.54])
              leaf(u + d, t - 0.32, v + 0.38, 0.16, 0xd64428);
          }
        }
      }
      if (k === "terrace")
        for (let i = -5; i < 6; i++)
          for (const z of [-2, 1.5])
            b(
              i * 0.83,
              floor(i * 0.83, z),
              z,
              0.8,
              0.67 + rand(i) * 0.43,
              0.57,
              base,
            );
      break;
    }
    case "ravine":
    case "ice":
    case "cliffs":
    case "vein":
    case "snow":
    case "stacks":
    case "cove": {
      for (let i = -4; i <= 4; i++) {
        const a = i * 0.28,
          x = i * 1.1,
          z = k === "cove" ? 3.6 * Math.cos(a) : sin(i * 3);
        if (k === "ice") {
          const t = Math.cos(i * 0.32) * 4;
          rock(x, z, 1.26, t * 0.38, 0x96cadb, t - 0.52);
          if (Math.abs(i) > 2) rock(x, z, 1.42, t, 0x759cae);
          continue;
        }
        if (k === "ravine") {
          for (const d of [-1, 1]) {
            const v = 2.3 * d + z * 0.6;
            rock(x, v, 1.35, 1.2 + rand(i), 0x526035);
            leaf(x, floor(x, v) + 1.4, v, 0.94, 0x728a34);
          }
          continue;
        }
        if (k === "vein") {
          rock(x, z, 0.79, 0.64, 0x755543);
          rock(x + 0.04, z + 0.02, 0.32, 0.95, i % 2 ? 0x548871 : 0xc57942);
          continue;
        }
        if (k === "snow") {
          rock(x, z, 2.1, 0.38 + rand(i) * 0.34, 0xdde8fd);
          continue;
        }
        if (k === "stacks" && i % 3 !== 0) continue;
        const h =
          (k === "stacks" ? 7 : k === "cliffs" ? 3.7 : 1.55) * (rand(i) + 0.69);
        rock(
          x,
          z,
          1.09 + rand(i),
          h,
          k === "cliffs" ? (i % 2 ? 0xeee4cc : 0xcac8b5) : 0x555452,
        );
      }
      break;
    }
    case "glow":
    case "circle":
    case "fallen":
    case "coral": {
      if (k === "fallen")
        for (const z of [-2, 1.6]) {
          r(
            [-4, floor(-4, z) + 0.23, z],
            [4, floor(4, z) + 0.26, z + 0.65],
            0.47,
            bark,
            0.28,
            8,
          );
          for (let i = -3; i < 4; i++)
            r(
              [i, floor(i, z), z + 0.22],
              [i + 0.45, floor(i, z) + 0.78, z + rand(i)],
              0.12,
              bark,
              0.046,
            );
        }
      for (let i = 0; i < 23; i++) {
        const a = (i * 6.28) / 23,
          d = k === "circle" ? 3.1 : 1 + 3.1 * rand(i),
          x = d * sin(a),
          z = d * cos(a),
          y = floor(x, z);
        if (k === "coral") {
          const c = [0xf27742, 0xe29b37, 0xe65a6d, 0xaf69b1][i % 4];
          for (const j of [-1, 0, 1]) {
            const u = x + 0.35 * j;
            r([x, y - 0.13, z], [u, y + 0.57, z + 0.15], 0.097, c, 0.055, 4);
            r(
              [u, y + 0.56, z + 0.15],
              [u + 0.09, y + 0.97 + rand(j) * 0.34, z],
              0.056,
              c,
              0.018,
              4,
            );
          }
        } else {
          const h = 0.2 + rand(i) * (k === "glow" ? 0.72 : 0.29);
          r([x, y - 0.04, z], [x, y + h, z], 0.07, white, 0.04, 5);
          s(
            [
              [x, y + h, z, 0.274, 0.25],
              [x, y + h + 0.1, z, 0.216, 0.2],
              [x, y + h + 0.21, z, 0.051, 0.052],
            ],
            k === "glow" ? 0x5ff0c3 : i % 2 ? 0xd66425 : 0xeab963,
            6,
          );
        }
      }
      break;
    }
    case "smithy": {
      for (let i = 0; i < 12; i++)
        rock(
          2.1 + sin(i * 0.524),
          cos(i * 0.524),
          0.51,
          0.44 + rand(i) * 0.4,
          i % 2 ? ash : 0x894327,
        );
      plinth(-1, 0, 0.7);
      b(-1, 1.02, 0, 1.39, 0.24, 0.64, 0x40393a);
      for (const z of [-0.14, 0.14]) b(-1, 1.15, z, 1, 0.026, 0.045, 0x92643c);
      for (let i = -3; i <= 3; i++)
        b(i, floor(i, -2), -2, 0.98, 1 + rand(i) * 1.2, 0.7, ash);
      break;
    }
    case "temple":
    case "dial":
    case "effigy": {
      const dial = k === "dial";
      for (let i = 0; i < (dial ? 12 : 6); i++) {
        const a = i * (dial ? 0.524 : 1.047),
          x = sin(a) * 4,
          z = cos(a) * 4;
        if (k === "effigy" && i % 2 === 0) continue;
        plinth(
          x,
          z,
          dial ? (i === 3 || i === 9 ? 2.54 : 0.51) : 1 + rand(i) * 3.7,
        );
      }
      if (k === "effigy") {
        for (const x of [-0.8, 0, 0.8]) solid(x, 0, 0.47);
        b(0, 1.68, 0, 2.14, 3.8, 0.74, ash);
        crest(0, 2.7, 0.392);
        for (let i = 0; i < 5; i++)
          for (const d of [-1, 1])
            r(
              [0, 2 - i * 0.31, 0.398],
              [d * (0.85 - i * 0.064), 1.63 - i * 0.31, 0.398],
              0.043,
              white,
            );
      } else {
        plinth(0, 0, 0.91);
        if (dial)
          for (let j = 0; j < 32; j++) {
            const x = sin(j * 0.19635) * 2.65,
              z = cos(j * 0.19635) * 2.65,
              h = floor(x, z);
            b(x, h, z, 0.42, 0.185, 0.42, j % 4 ? 0x817662 : 0xcdad68);
            if (j % 4 === 0)
              r(
                [x, h + 0.14, z],
                [x * 0.5, floor(x * 0.5, z * 0.5) + 0.1, z * 0.5],
                0.034,
                gilt,
              );
          }
        if (dial) r([0, 1, 0], [0, 2.9, -0.35], 0.115, bronze, 0.013);
        else {
          s(
            [
              [0, 1, 0, 0.33, 0.33],
              [0, 1.35, 0, 0.79, 0.79],
            ],
            bronze,
            8,
          );
          for (const y of [1.71, 2.18])
            for (const x of [-3.46, 3.46]) b(x, y, 2, 0.75, 0.046, 0.83, white);
        }
      }
      break;
    }
    case "road": {
      for (let i = -7; i < 8; i++)
        for (const x of [-0.53, 0.53]) {
          const z = i * 0.83;
          b(
            x,
            floor(x, z) - 0.13,
            z,
            0.96,
            0.35 + rand(i) * 0.12,
            0.8,
            rand(i) > 0.4 ? base : ash,
          );
        }
      plinth(2, 0, 1.65);
      b(2, 1.57, 0, 1.42, 0.19, 0.28, bronze);
      break;
    }
    default:
      for (let i = 0; i < (k === "reeds" ? 95 : 73); i++) {
        const a = i * 2.4,
          d = Math.sqrt(i + 1) * 0.7,
          x = sin(a) * d,
          z = cos(a) * d;
        if (k === "reeds" || k === "grazing") {
          if (k === "reeds" && Math.abs(z - 2 * sin(x)) < 0.89) continue;
          const y = floor(x, z),
            h = (k === "reeds" ? 1.75 : 0.66) * (0.66 + rand(i) * 0.59);
          for (const u of [-0.16, 0.16])
            r(
              [x, y - 0.1, z],
              [x + u, y + h, z],
              0.058,
              i % 2 ? 0xc2a849 : 0x919530,
              0.013,
              3,
            );
        } else if (k === "clearing" || k === "mist") {
          const y = floor(x, z);
          for (const u of [-0.39, 0.39])
            r(
              [x, y, z],
              [x + u, y + 0.44, z + 0.1],
              0.083,
              k === "mist" ? 0x83a789 : 0x5e9229,
              0.004,
              3,
            );
        } else
          wild(
            x,
            z,
            k === "lavender" ? 0xac79dd : [0xffcb29, 0xf39786, 0xe7d9fa][i % 3],
            i,
          );
        if (k === "garden" && i % 3 === 0)
          rock(sin(i) * d, cos(i) * d, 0.31, 0.32, white);
      }
  }
  const geometry = finish();
  geometry.userData.solids = obstacles;
  return geometry;
}
