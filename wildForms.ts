import type { model } from "./fieldArt.ts";
import { beasts, type Species } from "./bestiary.ts";
import { risks } from "./danger.ts";
import type { Zone } from "./world.ts";
type Sculpt = ReturnType<typeof model>;
type V = [number, number, number];
const dark = 0x29222a,
  ivory = 0xffdfa5;
export function wildForm({ shape, rod, tri, finish }: Sculpt, id: Species) {
  const { form, fur, trim } = beasts[id];
  const hare = form === "hare",
    ram = form === "ram",
    boar = form === "boar",
    reptile = form === "drake",
    crab = form === "crab";
  const h = hare ? 0.47 : ram ? 0.94 : reptile ? 0.58 : crab ? 0.46 : 0.75;
  const r = hare
    ? 0.23
    : crab
      ? 0.72
      : ram || boar
        ? 0.44
        : reptile
          ? 0.34
          : 0.292;
  const len = hare ? 0.51 : crab ? 0.68 : reptile ? 0.91 : 0.78;
  const face = hare ? 0.77 : ram ? 1.27 : reptile ? 0.73 : boar ? 0.82 : 1.1;
  const a = hare ? 0.43 : reptile ? 0.91 : 0.77;
  const depth = crab ? 0.34 : boar || ram ? 0.47 : r * 1.08;
  const stripe = id === "ember" ? 0x482130 : reptile ? 0x15323d : dark;
  shape(
    [
      [0, h, -len, r * 0.42, depth * 0.44],
      [0, h, -len * 0.58, r, depth],
      [0, h - 0.03, 0, r * 0.88, depth * 0.85],
      [0, h, len * 0.52, r * 1.04, depth],
      [0, h, len * 0.9, r * 0.54, depth * 0.56],
    ],
    fur,
    10,
    "z",
  );
  if (!crab) {
    shape(
      [
        [0, h - 0.14, len * 0.53, r * 0.85, r * 0.74],
        [0, h + 0.16, len * 0.57, r * 0.93, r * 0.73],
        [0, face + 0.05, a, r * 0.59, r * 0.51],
      ],
      fur,
      8,
    );
    const mouth = reptile ? 0.55 : boar ? 0.43 : ram ? 0.34 : 0.25;
    shape(
      [
        [0, face, a - 0.2, r * 0.55, 0.16],
        [0, face, a, r * 0.86, hare ? 0.18 : 0.245],
        [0, face - 0.042, a + 0.17, r * 0.65, 0.16],
        [0, face - 0.1, a + mouth, r * 0.42, 0.089],
      ],
      fur,
      8,
      "z",
    );
    shape(
      [
        [0, face - 0.15, a, r * 0.54, 0.11],
        [0, face - 0.18, a + mouth, r * 0.4, 0.037],
      ],
      ivory,
      6,
      "z",
    );
    rod(
      [0, face - 0.09, a + mouth - 0.04],
      [0, face - 0.08, a + mouth + 0.033],
      boar ? 0.126 : 0.068,
      dark,
    );
    if (reptile) {
      shape(
        [
          [0, 0.29, -2.12, 0.012, 0.012],
          [0, 0.22, -1.48, 0.088, 0.07],
          [0, 0.36, -0.84, 0.205, 0.21],
          [0, h, -0.4, 0.23, 0.24],
        ],
        fur,
        7,
        "z",
      );
    } else if (hare)
      rod([0, h, -0.4], [0, h + 0.06, -0.59], 0.128, ivory, 0.07);
    else {
      rod([0, h, -0.61], [0.1, h - 0.29, -0.96], 0.08, fur, 0.071);
      rod([0.1, h - 0.29, -0.96], [0.18, h - 0.21, -1.3], 0.087, trim, 0.025);
    }
  }
  for (const s of [-1, 1]) {
    if (crab) {
      for (let j = 0; j < 4; j++) {
        const z = -0.52 + j * 0.24,
          knee: V = [s * (0.95 + 0.08 * Math.sin(j)), 0.53, z];
        rod([s * 0.42, h, z * 0.8], knee, 0.118, fur, 0.069);
        rod(knee, [s * 1.17, 0.015, z * 1.43], 0.09, trim, 0.012);
      }
      rod([s * 0.19, 0.58, 0.22], [s * 0.25, 0.83, 0.49], 0.063, fur);
      rod([s * 0.25, 0.83, 0.49], [s * 0.26, 0.85, 0.54], 0.091, dark);
      rod([s * 0.26, 0.86, 0.582], [s * 0.26, 0.86, 0.633], 0.035, ivory);
      rod([s * 0.36, 0.41, 0.28], [s * 0.81, 0.59, 0.87], 0.132, fur, 0.188);
      for (const side of [-1, 1]) {
        rod(
          [s * 0.8, 0.59, 0.83],
          [s * 0.71, 0.59 + side * 0.15, 1.06],
          0.154,
          trim,
          0.11,
        );
        rod(
          [s * 0.71, 0.59 + side * 0.15, 1.06],
          [s * 0.55, 0.59 + side * 0.065, 1.33],
          0.112,
          trim,
          0.009,
        );
      }
      for (let j = 0; j < 5; j++)
        rod(
          [s * 0.5, h + 0.13, 0.45 - j * 0.2],
          [s * 0.86, h + 0.27, 0.28 - j * 0.2],
          0.11,
          trim,
          0.001,
          5,
        );
      continue;
    }
    for (const k of [-1, 1]) {
      const z = k * len * 0.57,
        x = s * r * 0.63,
        knee = z - k * 0.134,
        w = hare && k < 0 ? 0.158 : r * 0.4;
      shape(
        [
          [x, 0.06, z, 0.06, 0.069],
          [x, 0.22, z - 0.067, 0.053, 0.065],
          [x * 1.16, h * 0.51, knee, w * 0.69, w * 0.78],
          [x * 1.1, h * 0.85, z, w, w * 1.08],
          [x, h + 0.085, z, w * 0.76, w * 0.92],
        ],
        fur,
        6,
      );
      shape(
        [
          [x, 0.013, z + 0.064, 0.079, 0.122],
          [x, 0.12, z, 0.064, 0.08],
        ],
        stripe,
        6,
      );
      rod([x, 0.17, z - 0.041], [x, 0.223, z - 0.064], 0.069, trim, 0.061);
    }
    const ex = r * 0.61;
    rod(
      [s * ex, face + 0.056, a + 0.108],
      [s * (ex + 0.054), face + 0.046, a + 0.146],
      0.065,
      dark,
      0.053,
    );
    rod(
      [s * (ex + 0.046), face + 0.059, a + 0.154],
      [s * (ex + 0.072), face + 0.059, a + 0.174],
      0.032,
      hare ? ivory : 0xffc154,
      0.023,
    );
    rod(
      [s * ex * 0.64, face + 0.19, a + 0.02],
      [s * ex * 1.39, face + 0.09, a + 0.16],
      0.059,
      trim,
      0.019,
    );
    if (ram) {
      let prev: V = [s * 0.16, face + 0.16, a];
      for (let j = 0; j <= 9; j++) {
        const t = j * 0.57;
        const end: V = [
          s * (0.34 + j * 0.021),
          face + 0.11 + Math.cos(t) * (0.36 - j * 0.016),
          a - 0.05 - Math.sin(t) * (0.36 - j * 0.016),
        ];
        rod(
          prev,
          end,
          0.138 - j * 0.012,
          j % 3 === 0 ? trim : ivory,
          0.126 - j * 0.012,
        );
        prev = end;
      }
      for (let j = 0; j < 3; j++)
        rod(
          [s * (0.15 + j * 0.06), h + 0.21, 0.56 - j * 0.2],
          [s * (0.54 + j * 0.057), h + 0.69 - j * 0.094, 0.33 - j * 0.24],
          0.137,
          trim,
          0.012,
          5,
        );
    } else if (boar) {
      rod([s * 0.13, 0.6, 1.01], [s * 0.325, 0.7, 1.24], 0.084, ivory, 0.052);
      rod([s * 0.325, 0.7, 1.24], [s * 0.32, 0.98, 1.26], 0.054, ivory, 0.008);
      for (let j = 0; j < 6; j++)
        rod(
          [s * 0.12, 1, 0.48 - j * 0.18],
          [s * 0.24, 1.39 - 0.036 * j, 0.27 - j * 0.2],
          0.124,
          trim,
          0.007,
          5,
        );
    } else if (reptile) {
      for (let j = 0; j < 5; j++)
        rod(
          [s * 0.16, face + 0.08, a],
          [s * (0.34 + 0.056 * j), face + 0.52 - 0.12 * j, a - 0.3],
          0.088,
          trim,
          0.004,
          5,
        );
      for (let j = 0; j < 8; j++) {
        const z = 0.67 - j * 0.23,
          t = 0.25 + 0.21 * Math.sin(j * 0.39),
          b = h + 0.22 - Math.max(0, j - 4) * 0.116;
        tri(
          [0, b, z + 0.14],
          [s * 0.08, b + t, z - 0.2],
          [0, b, z - 0.18],
          trim,
        );
        rod([0, b, z + 0.14], [s * 0.08, b + t, z - 0.2], 0.043, fur, 0.008, 4);
      }
    } else {
      const end: V = [
        s * (hare ? 0.25 : 0.31),
        face + (hare ? 0.73 : 0.51),
        a - (hare ? 0.22 : 0.12),
      ];
      rod(
        [s * 0.094, face + 0.085, a],
        [s * 0.188, face + 0.35, a - 0.063],
        0.1,
        fur,
        0.077,
      );
      rod(
        [s * 0.188, face + 0.35, a - 0.063],
        end,
        0.083,
        hare ? fur : dark,
        0.015,
      );
      tri(
        [s * 0.12, face + 0.18, a + 0.061],
        end,
        [s * 0.244, face + 0.26, a + 0.038],
        trim,
      );
      if (!hare)
        for (let j = 0; j < 3; j++) {
          rod(
            [s * 0.142, face - 0.035, a + 0.12],
            [s * (0.39 + 0.03 * j), face - 0.19 - j * 0.082, a - 0.02],
            0.122,
            trim,
            0.009,
          );
          rod(
            [s * 0.13, face - 0.146, a + 0.218],
            [s * 0.114, face - 0.33, a + 0.224],
            0.047,
            ivory,
            0.008,
          );
        }
    }
    for (let j = 0; j < 6; j++) {
      const z = -len * 0.45 + j * len * 0.16;
      const edge: V = [s * r * (0.93 + 0.14 * Math.abs(z / len)), h + 0.036, z];
      tri(
        [s * r * 0.52, h + depth * 0.82, z - 0.092],
        edge,
        [s * r * 0.56, h + depth * 0.89, z + 0.055],
        j % 2 ? trim : stripe,
      );
    }
  }
  return finish();
}

export function terrainRisk({ rod, tri, shape, finish }: Sculpt, region: Zone) {
  const tone = risks[region].tone;
  for (let j = 0; j < 27; j++) {
    const t = j * 2.4,
      r = 0.26 + Math.sqrt(j / 27) * 1.1,
      x = r * Math.sin(t),
      z = r * Math.cos(t);
    const y = 0.25 + 0.17 * Math.sin(j * 0.76) ** 2;
    if (region === "Woodland") {
      rod([x, -0.18, z], [x, y, z], 0.043, 0xd7b696);
      shape(
        [
          [x, y - 0.09, z, 0.18, 0.18],
          [x, y, z, 0.17, 0.17],
          [x, y + 0.108, z, 0.061, 0.061],
        ],
        j % 3 ? tone : 0x92292a,
        6,
      );
    } else if (region === "Marshlands") {
      rod([x, -0.18, z], [x + 0.07, y + 0.28, z], 0.024, 0x717238);
      rod([x + 0.05, y + 0.126, z], [x + 0.1, y + 0.34, z], 0.061, tone, 0.026);
    } else {
      rod(
        [x, -0.16, z],
        [x * 1.12, y, z * 1.1],
        region === "Mountains" ? 0.157 : 0.079,
        region === "Meadows" ? 0x49331d : 0x45415b,
        0.02,
        5,
      );
      rod(
        [x * 1.1, y * 0.72, z * 1.07],
        [x * 1.18, y + 0.123, z * 1.16],
        0.048,
        tone,
        0.003,
        5,
      );
      if (region === "Meadows")
        tri([x, 0, z], [x + 0.18, 0.26, z - 0.1], [x, y, z], 0x718340);
    }
  }
  return finish();
}
