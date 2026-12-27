import { model } from "./fieldArt.ts";
import type { Piece } from "./settlement.ts";
import { crossing } from "./homestead.ts";
const beam = 0x66391e,
  oak = 0xa46334,
  pine = 0xbd874e,
  flax = 0xefd498,
  iron = 0x384343,
  gold = 0xf1ad37,
  slate = 0x595b53,
  brick = 0x984631,
  coal = 0x33262b;
export function fixtureArt(q: Piece, detail: boolean, now: number) {
  const k = q.kind,
    { block: b, shape: s, rod: r, finish } = model();
  const n = detail ? 9 : 5;
  const pot = (x: number, y: number, z: number, a: number, c = brick) => {
    s(
      [
        [x, y, z, 0.63 * a, 0.63 * a],
        [x, y + a, z, a, a],
        [x, y + 1.65 * a, z, 0.54 * a, 0.54 * a],
        [x, y + 2 * a, z, 0.68 * a, 0.68 * a],
      ],
      c,
      n,
    );
    b(x, y + 1.5 * a, z, a * 1.52, 0.16 * a, a * 1.52, gold);
  };
  const panel = (y: number, w = 1.27, d = 1.1) => {
    for (let i = -1; i < 2; i++)
      b(0, y, (i * d) / 3, w, 0.09, d / 3 - 0.01, [oak, pine, oak][i + 1]);
  };
  const legs = (y: number) => {
    for (const x of [-0.51, 0.51])
      for (const z of [-0.42, 0.42])
        b(x, y / 2 - 0.06, z, 0.13, y + 0.1, 0.13, beam);
  };
  const roof = (y: number) => {
    s(
      [
        [0, y, 0, 0.98, 0.98],
        [0, y + 0.54, 0, 0.01, 0.01],
      ],
      0xb47b36,
      4,
    );
    b(0, y - 0.06, 0, 1.35, 0.13, 1.35, beam);
  };
  if (crossing(k)) {
    const count = detail ? 14 : 7;
    for (let i = 0; i < count; i++)
      b(
        0,
        -0.077,
        -2 + ((i + 0.5) * 4) / count,
        1.99,
        0.15,
        4 / count - 0.012,
        [oak, pine, 0x95623c][i % 3],
      );
    for (const x of [-0.88, 0.88]) {
      b(x, -0.25, 0, 0.16, 0.22, 4, beam);
      for (const z of [-1.76, 1.76]) {
        b(
          x,
          -(q.drop ?? 2) / 2 + 0.14,
          z,
          0.17,
          (q.drop ?? 2) + 0.84,
          0.17,
          beam,
        );
        if (detail)
          for (const y of [0.23, 0.34, 0.45])
            b(x, y, z, 0.202, 0.065, 0.202, flax);
      }
      if (k === "bridge") r([x, 0.44, -1.82], [x, 0.44, 1.82], 0.05, pine);
    }
  } else if (k === "path" || k === "channel" || k === "border" || k === "rug") {
    if (k === "path")
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++)
          b(
            i * 0.655,
            -0.15,
            j * 0.655,
            0.64,
            0.41,
            0.64,
            [0x948b78, 0x7d7a67, 0x918679][(i + j + 3) % 3],
          );
    else if (k === "rug") {
      b(0, 0.068, 0, 1.21, 0.026, 1.26, 0x8c3932);
      for (const d of [-1, 1]) {
        b(0, 0.085, d * 0.51, 1.21, 0.016, 0.06, flax);
        b(0.48 * d, 0.085, 0, 0.04, 0.016, 1.19, gold);
      }
      s(
        [
          [0, 0.09, 0, 0.37, 0.37],
          [0, 0.1, 0, 0.37, 0.37],
        ],
        gold,
        4,
      );
    } else {
      for (const z of [-0.19, 0.19])
        b(0, 0.04, z, 2, 0.22, 0.07, k === "border" ? beam : slate);
      b(0, 0.065, 0, 2, 0.1, 0.33, k === "border" ? 0x472e1a : 0x5da6b6);
      if (k === "border")
        for (let i = -4; i <= 4; i++) {
          const y = 0.37 + 0.11 * Math.cos(23 * i);
          b(i * 0.2, y / 2, 0, 0.034, y, 0.034, 0x59712b);
          s(
            [
              [i * 0.2, y, 0, 0.026, 0.026],
              [i * 0.2, y + 0.09, 0, 0.115, 0.115],
            ],
            i % 2 ? 0xf3794c : 0xedbfff,
            5,
          );
        }
    }
  } else if (k === "orchard") {
    const f = Math.min(1, Math.max(0, (now - (q.since ?? 0)) / 240000));
    const size = 0.67 + 0.33 * f;
    r([0, -0.14, 0], [0.12, 1.6 * size, 0], 0.17, beam, 0.08);
    for (let i = 0; i < 5; i++) {
      const x = 0.56 * Math.sin(5 * i) * size,
        z = 0.56 * Math.cos(5 * i) * size,
        y = (1.68 + 0.21 * i) * size;
      r([0.06, 1 * size, 0], [x, y, z], 0.086, oak, 0.045);
      s(
        [
          [x, y - 0.35, z, 0.29, 0.26],
          [x, y + 0.09, z, 0.7 * size, 0.68 * size],
          [x, y + 0.58 * size, z, 0.16, 0.24],
        ],
        [0x557430, 0x799432, 0x5c852a][i % 3],
        n,
      );
      if (f === 1)
        for (const h of [-0.38, 0.38])
          r(
            [x + h, y - 0.29, z],
            [x + h, y - 0.115, z],
            0.102,
            0xd54725,
            0.094,
          );
    }
  } else if (k === "lamp" || k === "vase") {
    if (k === "vase") pot(0, 0, 0, 0.32, 0x468f94);
    else {
      b(0, 0.73, 0, 0.106, 1.6, 0.106, beam);
      b(0, 1.56, 0, 0.28, 0.42, 0.28, 0xffdb69);
      for (const u of [1.32, 1.79]) b(0, u, 0, 0.4, 0.09, 0.4, iron);
      s(
        [
          [0, 1.83, 0, 0.32, 0.32],
          [0, 2.1, 0, 0.04, 0.04],
        ],
        0x625448,
        4,
      );
    }
  } else if (
    k === "barrel" ||
    k === "hive" ||
    k === "jar" ||
    k === "kiln" ||
    k === "well"
  ) {
    if (k === "jar") pot(0, 0.01, 0, 0.58, slate);
    else {
      const tone =
        k === "barrel"
          ? oak
          : k === "hive"
            ? gold
            : k === "kiln"
              ? brick
              : slate;
      s(
        [
          [0, -0.11, 0, 0.51, 0.51],
          [0, 0.47, 0, 0.64, 0.64],
          [0, 1.03, 0, 0.55, 0.55],
        ],
        tone,
        n,
      );
      for (const y of [0.14, 0.87])
        s(
          [
            [0, y, 0, 0.596, 0.596],
            [0, y + 0.08, 0, 0.615, 0.615],
          ],
          k === "hive" ? oak : iron,
          n,
        );
      if (k === "well") {
        s(
          [
            [0, 1.03, 0, 0.44, 0.44],
            [0, 1.045, 0, 0.44, 0.44],
          ],
          0x284959,
          n,
        );
        for (const i of [-0.56, 0.56]) b(i, 1, 0, 0.12, 2.12, 0.12, beam);
        roof(2.07);
        b(0, 1.75, 0, 1.3, 0.07, 0.07, oak);
        b(0, 1.4, 0, 0.03, 0.69, 0.03, flax);
      } else if (k !== "barrel") {
        s(
          [
            [0, 1.02, 0, 0.56, 0.56],
            [0, 1.39, 0, 0.16, 0.16],
          ],
          tone,
          n,
        );
        b(0, 0.4, 0.596, 0.46, k === "kiln" ? 0.49 : 0.1, 0.084, coal);
        if (k === "kiln") b(0, 0.31, 0.65, 0.34, 0.09, 0.05, 0xff8a26);
      }
    }
  } else if (k === "smoker" || k === "hearth") {
    for (let i = 0; i < 7; i++)
      for (const x of [-0.49, 0.49])
        b(
          x,
          0.12 + i * 0.24,
          0,
          0.31,
          0.226,
          1.06,
          k === "hearth" ? slate : oak,
        );
    b(0, 0.84, -0.43, 0.93, 1.69, 0.13, coal);
    panel(1.63);
    if (k === "smoker") {
      roof(1.75);
      for (const x of [-0.21, 0, 0.21])
        s(
          [
            [x, 0.74, 0, 0.056, 0.03],
            [x, 1.09, 0, 0.1, 0.05],
            [x, 1.55, 0, 0.026, 0.024],
          ],
          0xda7c49,
          6,
        );
    } else {
      b(0, 1.88, -0.14, 0.65, 0.74, 0.66, slate);
      b(0, 1.36, 0.1, 1.28, 0.4, 1.04, 0x968974);
    }
    for (let i = -1; i < 2; i++) {
      b(0.22 * i, 0.11, 0, 0.19, 0.19, 0.74, beam);
      s(
        [
          [0.22 * i, 0.15, 0.07, 0.16, 0.24],
          [0.24 * i, 0.55 + 0.23 * Math.cos(i * 3), 0.06, 0.02, 0.02],
        ],
        i ? 0xf58120 : 0xffcd48,
        5,
      );
    }
  } else if (k === "board" || k === "sign" || k === "drying") {
    for (const x of [-0.52, 0.52]) b(x, 0.74, 0, 0.1, 1.72, 0.1, beam);
    b(0, 1.5, 0, 1.33, 0.16, 0.14, pine);
    if (k === "drying")
      for (let i = -2; i <= 2; i++) {
        r([i * 0.19, 1.5, 0], [i * 0.19, 0.68, 0], 0.016, flax);
        r(
          [i * 0.19, 0.56, 0],
          [i * 0.19, 1.16, 0],
          0.085,
          i % 2 ? 0x8d983f : 0xbd7655,
          0.035,
        );
      }
    else {
      b(0, 1.18, 0, 1.3, 0.55, 0.11, oak);
      for (let i = -1; i <= 1; i++)
        b(i * 0.32, 1.23, 0.07, 0.24, k === "board" ? 0.37 : 0.057, 0.02, flax);
    }
  } else if (k === "compost" || k === "trough" || k === "trap") {
    for (let i = 0; i < 4; i++)
      for (const d of [-1, 1]) {
        b(0, 0.07 + i * 0.15, 0.49 * d, 1.21, 0.12, 0.08, oak);
        b(0.56 * d, 0.07 + i * 0.15, 0, 0.08, 0.12, 0.94, i % 2 ? oak : pine);
      }
    b(0, 0.42, 0, 1.09, 0.05, 0.92, k === "compost" ? 0x543228 : 0x648e98);
    if (k === "trap")
      for (let i = -3; i <= 3; i++)
        b(0.15 * i, 0.565, 0, 0.044, 0.05, 0.94, flax);
  } else {
    const y = k === "seat" ? 0.46 : 0.84;
    legs(y);
    panel(y);
    if (k === "table" || k === "brewer") {
      pot(-0.3, y + 0.05, 0, 0.16, k === "table" ? brick : 0x469890);
      pot(0.24, y + 0.05, 0.16, 0.1);
      if (k === "brewer")
        s(
          [
            [0.29, 0.89, -0.21, 0.19, 0.19],
            [0.29, 1.44, -0.21, 0.09, 0.09],
          ],
          gold,
          8,
        );
    } else if (k === "mill" || k === "grinder") {
      s(
        [
          [0, y, -0.089, 0.45, 0.45],
          [0, y, 0.09, 0.45, 0.45],
        ],
        k === "mill" ? 0xacbdc0 : slate,
        n + 3,
        "z",
      );
      b(0, y, 0.12, 0.15, 0.16, 0.23, iron);
      if (k === "mill")
        for (let i = 0; i < 10; i++)
          b(
            0.455 * Math.cos(0.3 * i),
            y + 0.455 * Math.sin(0.3 * i),
            0,
            0.136,
            0.134,
            0.09,
            iron,
          );
    } else if (k !== "seat") {
      panel(0.19);
      panel(1.58);
      for (const x of [-0.56, 0.56]) b(x, 0.84, 0, 0.09, 1.53, 1.06, beam);
      b(0, 0.88, -0.49, 1.1, 1.43, 0.07, oak);
      if (k === "rack") {
        for (const x of [-0.33, 0, 0.33]) {
          b(x, 1.01, 0, 0.054, 0.95, 0.07, pine);
          b(x + 0.05, 1.38, 0, 0.24, 0.14, 0.12, iron);
        }
      } else if (k === "cupboard")
        for (const x of [-0.27, 0.27]) {
          b(x, 0.876, 0.47, 0.51, 1.33, 0.1, pine);
          b(0.38 * x, 0.88, 0.55, 0.066, 0.099, 0.063, gold);
        }
      else if (q.store)
        Object.keys(q.store)
          .slice(0, 6)
          .forEach((id, i) => {
            const x = ((i % 3) - 1) * 0.32,
              y = i > 2 ? 0.24 : 0.9;
            if (id === "relic") {
              b(x, y + 0.24, 0, 0.27, 0.46, 0.12, slate);
              b(x, y + 0.28, 0.069, 0.17, 0.036, 0.03, gold);
              b(x, y + 0.2, 0.069, 0.034, 0.28, 0.03, gold);
            } else
              s(
                [
                  [x, y, 0, 0.094, 0.1],
                  [x, y + 0.25, 0, 0.145, 0.143],
                  [x, y + 0.42, 0, 0.013, 0.012],
                ],
                id === "crystal" ? 0xa981db : id === "quartz" ? 0xd4e7ef : gold,
                5,
              );
          });
    }
  }
  return finish();
}
