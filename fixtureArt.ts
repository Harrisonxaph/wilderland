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
  const jade = 0x215255,
    trim = 0xe2af53;
  if (k === "sunBanner" || k === "sconce") {
    const flag = k === "sunBanner",
      h = flag ? 3.2 : 1.62;
    s(
      [
        [0, -0.25, 0, 0.3, 0.3],
        [0, 0.23, 0, 0.26, 0.26],
        [0, 0.45, 0, 0.13, 0.13],
      ],
      slate,
      n,
    );
    r([0, 0.1, 0], [0, h, 0], 0.078, beam);
    for (const y of [0.46, 0.65, h - 0.31, h - 0.1])
      b(0, y, 0, 0.19, 0.062, 0.19, trim);
    if (flag) {
      r([-0.66, h, 0], [0.66, h, 0], 0.056, gold);
      for (let j = -4; j <= 4; j++) {
        const u = j * 0.125,
          v = 0.09 + 0.05 * Math.sin(j * 1.1),
          height = 1.68 - Math.abs(j) * 0.12;
        b(
          u,
          h - 0.06 - height / 2,
          v,
          0.13,
          height,
          0.038,
          Math.abs(j) === 4 ? gold : jade,
        );
        b(u, h - 0.08 - height, v, 0.13, 0.066, 0.05, trim);
        b(
          u,
          h - 0.68,
          v + 0.03,
          0.12,
          Math.abs(j) === 3 ? 0.085 : Math.max(0.04, 0.63 - 0.16 * Math.abs(j)),
          0.044,
          gold,
        );
      }
      s(
        [
          [0, h, 0, 0.12, 0.12],
          [0, h + 0.26, 0, 0.01, 0.01],
        ],
        gold,
        6,
      );
    } else {
      s(
        [
          [0, h - 0.57, 0, 0.15, 0.15],
          [0, h - 0.38, 0, 0.245, 0.245],
          [0, h, 0, 0.15, 0.15],
        ],
        0xffbe58,
        6,
      );
      for (let j = 0; j < 6; j++) {
        const x = 0.22 * Math.cos((j * Math.PI) / 3),
          z = 0.22 * Math.sin((j * Math.PI) / 3);
        r([x, h - 0.55, z], [x, h, z], 0.022, iron);
      }
      s(
        [
          [0, h, 0, 0.34, 0.34],
          [0, h + 0.29, 0, 0.04, 0.04],
        ],
        jade,
        6,
      );
    }
  } else if (k === "cellar") {
    // Partly buried barrel vault with a timber hatch and turf roof.
    b(0, 0.34, 0, 1.79, 1.18, 1.68, slate);
    s(
      [
        [0, -0.19, 0, 1, 1],
        [0, 0.92, 0, 0.99, 0.92],
        [0, 1.34, 0, 0.65, 0.83],
        [0, 1.45, 0, 0.16, 0.69],
      ],
      0x566638,
      9,
    );
    for (let j = -3; j <= 3; j++)
      b(
        0.136 * j,
        0.32,
        0.932,
        0.132,
        1.12 - j * j * 0.031,
        0.09,
        j % 2 ? beam : oak,
      );
    for (let j = -5; j <= 5; j++) {
      const a = j * 0.292;
      r(
        [0.61 * Math.sin(a - 0.14), 0.51 + 0.59 * Math.cos(a - 0.14), 0.96],
        [0.61 * Math.sin(a + 0.14), 0.51 + 0.59 * Math.cos(a + 0.14), 0.96],
        0.148,
        j % 2 ? 0xa69c87 : 0x878477,
        0.148,
        5,
      );
    }
    for (const x of [-0.62, 0.62]) b(x, 0.21, 0.94, 0.27, 0.68, 0.24, slate);
    for (const y of [0.14, 0.48]) b(0, y, 0.997, 1, 0.07, 0.04, iron);
    pot(0.19, 0.29, 1.016, 0.073, trim);
  } else if (k === "ward") {
    panel(0.18);
    for (const x of [-0.44, 0.44]) {
      b(x, 0.69, 0, 0.16, 1.63, 0.15, beam);
      r([x, 0.2, 0.37], [x, 1.16, 0], 0.064, iron);
    }
    r([-0.6, 1.35, 0], [0.6, 1.35, 0], 0.07, trim);
    for (let j = -2; j <= 2; j++)
      r([0.2 * j, 0.46, 0], [0.2 * j, 0.75, 0.61], 0.072, iron, 0.006);
    r([0, 0.2, 0], [0, 1.38, 0], 0.049, flax);
    s(
      [
        [0, 0.6, 0, 0.15, 0.15],
        [0, 0.97, 0, 0.3, 0.3],
        [0, 1.1, 0, 0.12, 0.12],
      ],
      slate,
      6,
    );
  } else if (k === "press" || k === "settle" || k === "reliquary") {
    const h = k === "settle" ? 0.47 : 0.84;
    legs(h);
    panel(h);
    if (k === "press") {
      for (const x of [-0.48, 0.48]) b(x, 1.2, 0, 0.09, 0.9, 0.16, oak);
      pot(0, h, 0.18, 0.26);
      b(0, 1.64, 0, 1.17, 0.14, 0.18, beam);
      r([0, 1.29, 0], [0, 1.91, 0], 0.073, iron);
      for (let i = 0; i < 5; i++)
        b(0, 1.38 + 0.088 * i, 0, 0.18, 0.036, 0.18, gold);
      r([-0.41, 1.89, 0], [0.41, 1.89, 0], 0.048, pine);
    } else {
      for (let i = -4; i <= 4; i++)
        b(
          i * 0.14,
          h + 0.38,
          -0.42,
          0.13,
          0.86 - Math.abs(i) * 0.057,
          0.1,
          i % 2 ? jade : beam,
        );
      b(0, h + 0.8, -0.42, 1.31, 0.072, 0.13, trim);
      if (k === "settle") {
        b(0, 0.58, 0, 1.1, 0.17, 0.78, brick);
        for (const x of [-0.57, 0.57]) b(x, 0.78, 0, 0.12, 0.16, 0.9, oak);
      } else {
        for (const x of [-0.52, 0.52]) b(x, 1.26, 0, 0.11, 0.88, 0.89, oak);
        panel(1.75);
        pot(-0.31, h, 0.1, 0.13, trim);
        if (
          q.store &&
          ["tideLens", "tideKey", "tideCrown", "tideBell"].some(
            (id) => q.store![id as keyof typeof q.store],
          )
        ) {
          for (let i = 0; i < 12; i++) {
            let a = (i * Math.PI) / 6;
            r(
              [0.12 + 0.227 * Math.cos(a), 1.24 + 0.227 * Math.sin(a), 0.18],
              [0.12 + 0.303 * Math.cos(a), 1.24 + 0.303 * Math.sin(a), 0.18],
              0.057,
              trim,
              0.01,
            );
          }
          pot(0.12, h, 0.12, 0.157, jade);
        }
      }
    }
  } else if (k === "gate" || k === "palisade") {
    for (let i = -4; i <= 4; i++) {
      if (q.open && Math.abs(i) < 4) continue;
      const x = i * 0.219,
        h = 2.44 + Math.abs(i) * 0.079;
      s(
        [
          [x, -0.23, 0, 0.119, 0.122],
          [x, h, 0, 0.117, 0.12],
          [x, h + 0.31, 0, 0.009, 0.01],
        ],
        i % 2 ? oak : beam,
        n,
      );
      if (detail)
        for (const y of [0.39, 2.19]) b(x, y, 0.153, 0.05, 0.05, 0.047, gold);
    }
    if (!q.open)
      for (const y of [0.39, 2.19])
        b(0, y, 0.108, 2, 0.13, 0.064, k === "gate" ? iron : pine);
    if (k === "gate" && !q.open)
      r([-0.87, 0.43, 0.113], [0.87, 2.12, 0.113], 0.07, iron);
  } else if (
    k === "gallery" ||
    k === "balcony" ||
    k === "tower" ||
    k === "platform"
  ) {
    const hi = k === "tower" || k === "gallery",
      h = hi ? 2.25 : 0.95,
      d = hi ? 2 : 1;
    const steps = hi ? 11 : 5;
    for (let i = 0; i < steps; i++)
      b(
        0,
        (h * (i + 0.68)) / steps - 0.043,
        -d + ((i + 0.5) * d * 1.18) / steps,
        1.81,
        0.14,
        (d * 1.18) / steps + 0.014,
        i % 2 ? oak : pine,
      );
    for (const x of [-0.84, 0.84]) {
      r([x, -0.06, -d], [x, h - 0.03, 0.18 * d], 0.101, beam);
      for (const z of [0.21 * d, d - 0.1])
        b(x, (h + 0.71) / 2, z, 0.16, h + 1.02, 0.16, beam);
      b(x, h + 0.84, d * 0.54, 0.11, 0.14, d, oak);
      if (hi) r([x, 0.2, 0.21 * d], [x, h - 0.1, d - 0.1], 0.09, pine);
    }
    for (let i = 0; i < 5; i++)
      b(
        0,
        h - 0.069,
        d * (0.257 + i * 0.16),
        1.94,
        0.135,
        d * 0.16 - 0.006,
        pine,
      );
    b(0, h + 0.65, d - 0.1, 1.76, 0.115, 0.15, oak);
    if (k === "gallery" || k === "balcony") {
      for (let i = -4; i <= 4; i++)
        b(i * 0.19, h + 0.32, d - 0.11, 0.073, 0.69, 0.09, i % 2 ? jade : trim);
      for (const x of [-0.84, 0.84])
        for (const z of [0.21 * d, d - 0.1]) {
          b(x, h + 1, z, 0.16, 0.3, 0.16, trim);
          if (hi) b(x, h + 1.19, z, 0.13, 2.44, 0.13, jade);
        }
      if (hi) {
        for (let i = 0; i < 3; i++)
          s(
            [
              [0, 4.57 + i * 0.29, 1.06, 1.61 - 0.37 * i, 1.56 - 0.37 * i],
              [0, 5.23 + i * 0.29, 1.06, 0.32, 0.29],
            ],
            i === 1 ? 0x964128 : jade,
            4,
          );
        r([0, 5.38, 1.06], [0, 6.21, 1.06], 0.12, trim, 0.007);
        for (const x of [-0.88, 0.88]) b(x, 4.53, 1, 0.16, 0.17, 2.15, trim);
        pot(0, 4.16, 1.06, 0.19, gold);
      }
    }
  } else if (k === "spikes" || k === "tripwire") {
    for (let j = -3; j <= 3; j++) {
      if (k === "tripwire" && Math.abs(j) < 3) continue;
      const x = 0.285 * j;
      s(
        [
          [x, -0.11, 0, 0.092, 0.093],
          [x, 0.5, 0.14, 0.081, 0.08],
          [x, 0.81, 0.22, 0.005, 0.005],
        ],
        j % 2 ? pine : oak,
        5,
      );
    }
    b(
      0,
      0.32,
      0.08,
      1.92,
      k === "tripwire" ? 0.026 : 0.12,
      0.071,
      k === "tripwire" ? flax : beam,
    );
  } else if (k === "trench" || k === "berm") {
    for (let j = -2; j <= 2; j++)
      b(
        0,
        k === "trench" ? 0.03 : 0.18 - 0.088 * Math.abs(j),
        j * (k === "trench" ? 0.108 : 0.366),
        1.98,
        k === "trench" ? 0.13 : 0.55 - 0.18 * Math.abs(j),
        k === "trench" ? 0.115 : 0.4,
        Math.abs(j) === 2 ? 0x866643 : 0x473724,
      );
  } else if (k === "bivvy") {
    for (const x of [-0.94, 0.94])
      for (const z of [-0.83, 0.83]) r([x, 0, z], [0, 1.84, z], 0.067, beam);
    b(0, 1.78, 0, 0.12, 0.14, 2, oak);
    for (let i = 0; i < 9; i++)
      for (const sign of [-1, 1])
        b(
          sign * (0.95 - i * 0.11),
          i * 0.207 + 0.21,
          0,
          0.18,
          0.24,
          1.86,
          i % 2 ? 0x937342 : 0x94784e,
        );
    b(0, 0.07, 0, 1.13, 0.14, 1.82, 0x774b33);
  } else if (
    k === "beacon" ||
    k === "bell" ||
    k === "dummy" ||
    k === "stand" ||
    k === "trophy"
  ) {
    panel(0.11, 0.97, 0.8);
    b(0, 0.94, 0, 0.15, 1.88, 0.15, beam);
    if (k === "beacon") {
      pot(0, 1.32, 0, 0.27, iron);
      for (let i = -1; i <= 1; i++)
        s(
          [
            [0.085 * i, 1.77, 0, 0.109, 0.11],
            [0, 2.29 - 0.16 * Math.abs(i), 0, 0.006, 0.008],
          ],
          i ? 0xff8f23 : 0xffdb81,
          6,
        );
    } else if (k === "bell") {
      b(0, 1.94, 0, 1.1, 0.129, 0.22, beam);
      s(
        [
          [0, 1.1, 0.2, 0.37, 0.36],
          [0, 1.28, 0.2, 0.25, 0.24],
          [0, 1.76, 0.2, 0.173, 0.17],
        ],
        gold,
        n,
      );
      b(0, 1.06, 0.2, 0.12, 0.18, 0.12, iron);
    } else {
      b(0, 1.31, 0, 1.15, 0.109, 0.11, pine);
      if (k === "dummy" || q.shown) {
        s(
          [
            [0, 0.77, 0, 0.27, 0.18],
            [0, 1.29, 0, 0.41, 0.23],
            [0, 1.46, 0, 0.219, 0.18],
          ],
          q.shown === "mail"
            ? iron
            : q.shown === "scale"
              ? 0x4e9383
              : q.shown
                ? oak
                : flax,
          n,
        );
        if (k === "stand" && q.shown) {
          s(
            [
              [0, 1.45, 0, 0.245, 0.24],
              [0, 1.65, 0, 0.204, 0.218],
              [0, 1.77, 0, 0.03, 0.03],
            ],
            q.shown === "mail" ? iron : jade,
            n,
          );
          b(0, 1.48, 0.18, 0.33, 0.056, 0.093, trim);
        }
        if (k === "dummy") pot(0, 1.46, 0, 0.18, flax);
        for (const y of [0.86, 1.28])
          b(0, y, 0.2, 0.53, 0.058, 0.063, k === "stand" ? gold : brick);
      }
      if (k === "trophy" && q.store && Object.keys(q.store).length) {
        pot(0, 1.15, 0.17, 0.17, flax);
        for (const side of [-1, 1])
          for (let j = 0; j < 4; j++)
            r(
              [0, 1.29, 0.19],
              [side * (0.62 - j * 0.11), 1.47 + j * 0.16, 0.19],
              0.035,
              flax,
            );
      }
    }
  } else if (k === "pen") {
    for (const x of [-0.9, 0.9])
      for (const z of [-0.9, 0.9]) b(x, 0.44, z, 0.11, 1.1, 0.11, beam);
    for (const j of [-0.9, 0.9])
      for (const y of [0.28, 0.75]) {
        b(0, y, j, 1.84, 0.104, 0.073, oak);
        b(j, y, 0, 0.08, 0.104, 1.84, oak);
      }
    if (q.animal) {
      const a = q.animal === "hare" ? 0.58 : 1;
      s(
        [
          [0, 0.44 * a, 0, 0.16 * a, 0.29 * a],
          [0, 0.66 * a, 0, 0.24 * a, 0.44 * a],
          [0, 0.87 * a, 0, 0.17 * a, 0.31 * a],
        ],
        0xa6683f,
        n,
      );
      s(
        [
          [0, 0.82 * a, 0.34 * a, 0.14 * a, 0.21 * a],
          [0, 1.18 * a, 0.36 * a, 0.168 * a, 0.164 * a],
        ],
        pine,
        n,
      );
      for (const x of [-0.109 * a, 0.109 * a]) {
        for (const z of [-0.22 * a, 0.22 * a])
          b(x, 0.25 * a, z, 0.081 * a, 0.5 * a, 0.082 * a, beam);
        r(
          [x, 1.09 * a, 0.34 * a],
          [1.8 * x, 1.48 * a, 0.31 * a],
          0.048 * a,
          pine,
        );
      }
    }
  } else if (
    ["aid", "chart", "ammoBox", "cabinet", "repairBench"].includes(k)
  ) {
    legs(0.8);
    panel(0.8);
    if (k === "chart") {
      b(0, 0.861, 0, 1.04, 0.035, 0.79, flax);
      for (let i = -2; i <= 2; i++)
        b(0.12 * i, 0.887, Math.cos(i) * 0.13, 0.127, 0.014, 0.066, 0x458887);
    }
    if (k === "aid" || k === "cabinet") {
      if (k === "cabinet") panel(1.47);
      for (let i = -2; i <= 2; i++)
        pot(0.22 * i, 0.87, 0.106, 0.112, i % 2 ? 0x52958a : 0xad4339);
    }
    if (k === "repairBench") {
      b(0, 1, 0, 0.76, 0.27, 0.39, iron);
      r([-0.34, 1.14, 0], [0.49, 1.16, 0.29], 0.05, oak);
    }
    if (k === "ammoBox") {
      b(0, 1, 0, 1.19, 0.34, 0.67, oak);
      for (let i = -2; i <= 2; i++)
        r([i * 0.135, 1, 0], [i * 0.192, 1.6, 0.14], 0.026, flax);
    }
  } else if (crossing(k)) {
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
      if (k === "parapet") {
        for (let j = -4; j <= 4; j++)
          b(
            x,
            0.28,
            j * 0.44,
            0.19,
            j % 2 ? 0.58 : 0.81,
            0.427,
            j % 2 ? slate : 0x897b69,
          );
        b(x, 0.58, 0, 0.25, 0.088, 4, trim);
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
            if (id === "votive" || id === "tideDial") {
              b(x, y + 0.045, 0, 0.28, 0.09, 0.22, iron);
              b(x, y + 0.21, 0, 0.055, 0.34, 0.07, gold);
              if (id === "tideDial") {
                s(
                  [
                    [x, y + 0.33, 0, 0.139, 0.139],
                    [x, y + 0.33, 0.05, 0.139, 0.139],
                  ],
                  gold,
                  12,
                  "z",
                );
                b(x, y + 0.33, 0.061, 0.039, 0.22, 0.022, 0x68dae9);
              } else
                for (const d of [-1, 1])
                  r(
                    [x, y + 0.23, 0],
                    [x + d * 0.124, y + 0.405, 0],
                    0.031,
                    0x7adaca,
                    0.016,
                  );
            } else if (
              id === "emberCore" ||
              id === "mirePearl" ||
              id === "brineGlass" ||
              id === "starOre"
            ) {
              const color =
                id === "emberCore"
                  ? 0xff5518
                  : id === "mirePearl"
                    ? 0x97efa3
                    : id === "brineGlass"
                      ? 0x54ecff
                      : 0xb8a7ff;
              s(
                [
                  [x, y, 0, 0.121, 0.121],
                  [x, y + 0.08, 0, 0.134, 0.134],
                  [x, y + 0.15, 0, 0.075, 0.075],
                ],
                iron,
                8,
              );
              s(
                [
                  [x, y + 0.13, 0, 0.04, 0.04],
                  [x, y + 0.28, 0, 0.15, 0.15],
                  [x, y + 0.43, 0, 0.081, 0.083],
                  [x + 0.031, y + 0.51, 0, 0.012, 0.012],
                ],
                color,
                6,
              );
              for (const d of [-1, 1])
                r(
                  [x, y + 0.09, 0],
                  [x + 0.124 * d, y + 0.28, 0.04],
                  0.027,
                  gold,
                  0.012,
                );
            } else if (id === "blackYew" || id === "sunFlax") {
              for (const d of [-1, 0, 1])
                r(
                  [x, y, 0],
                  [x + 0.1 * d, y + 0.46, 0.02],
                  0.04,
                  id === "sunFlax" ? flax : coal,
                  0.015,
                );
              b(x, y + 0.2, 0, 0.16, 0.06, 0.09, gold);
            } else if (id === "relic") {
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
