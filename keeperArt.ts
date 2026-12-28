import * as T from "three";
import type { model } from "./fieldArt.ts";
import type { Beast, Encounters } from "./encounters.ts";
import { keepers, relics, type Fixture, type Keeper } from "./keepers.ts";
import { attacks } from "./bestiary.ts";
import { distance, type Position } from "./provisions.ts";

type Builder = typeof model;
type Point = [number, number, number];
const { cos, sin, PI } = Math;
const basalt = 0x29243b,
  copper = 0xad5838,
  gold = 0xefad48,
  bone = 0xffebbd,
  iron = 0x4c5866,
  jade = 0x328785;
const sides = [-1, 1];

// Articulated sections share a pivot at the shoulder. Each is a single
// vertex-coloured mesh, including all inlay, veins and shell fragments.
function effigy(id: Keeper, build: Builder) {
  const root = new T.Group(),
    shell = new T.Group();
  root.add(shell);
  const skin = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    flatShading: true,
  });
  const flame = new T.MeshBasicMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });
  const tint = keepers[id].colour;
  const body = build(),
    fire = build(),
    { rod, shape, block } = body;
  const joints: T.Mesh[] = [];
  const lift = { hart: 1.08, kiln: 1.83, veil: 1.96, wing: 1.6, reef: 1.08 }[
    id
  ];
  function joint(m: ReturnType<Builder>, x: number, y: number, z: number) {
    const limb = new T.Mesh(m.finish(), skin);
    limb.position.set(x, y, z);
    shell.add(limb);
    joints.push(limb);
  }
  if (id === "hart") {
    shape(
      [
        [0, 1.26, -1, 0.16, 0.25],
        [0, 1.24, -0.56, 0.44, 0.47],
        [0, 1.18, 0.15, 0.37, 0.43],
        [0, 1.3, 0.63, 0.5, 0.59],
        [0, 1.43, 0.9, 0.15, 0.16],
      ],
      0x784132,
      9,
      "z",
    );
    rod([0, 1.27, 0.55], [0, 2.01, 0.98], 0.45, 0x492737, 0.28, 9);
    shape(
      [
        [0, 2.1, 0.76, 0.2, 0.23],
        [0, 2.02, 1.08, 0.36, 0.39],
        [0, 1.74, 1.53, 0.14, 0.16],
      ],
      bone,
      8,
      "z",
    );
    rod([0, 1.75, 1.51], [0, 1.73, 1.59], 0.13, basalt);
    for (const s of sides) {
      rod([s * 0.18, 2, 0.94], [s * 0.65, 2.28, 0.73], 0.142, copper, 0.01);
      rod([s * 0.21, 2.22, 0.95], [s * 0.68, 2.6, 0.78], 0.1, gold, 0.074);
      rod([s * 0.68, 2.6, 0.78], [s * 1.28, 2.92, 0.37], 0.084, gold, 0.01);
      for (let j = 0; j < 4; j++) {
        const x = s * (0.36 + j * 0.231),
          y = 2.33 + j * 0.153;
        rod(
          [x, y, 0.91 - 0.108 * j],
          [x + s * 0.09, y + 0.57, 0.86 - 0.12 * j],
          0.056,
          bone,
          0.001,
        );
        fire.rod(
          [x, y + 0.25, 0.9 - 0.12 * j],
          [x + s * 0.19, y + 0.4, 1.02 - 0.12 * j],
          0.065,
          tint,
          0.002,
          4,
        );
        rod(
          [s * 0.3, 1.88 - j * 0.114, 0.84 - j * 0.068],
          [s * (0.55 + j * 0.04), 1.56 - j * 0.16, 0.47 - j * 0.13],
          0.14,
          j % 2 ? jade : 0x425940,
          0.012,
          5,
        );
      }
      rod([s * 0.21, 2.04, 1.26], [s * 0.3, 2.14, 1.11], 0.1, basalt);
      fire.rod(
        [s * 0.21, 2.04, 1.33],
        [s * 0.31, 2.12, 1.18],
        0.052,
        tint,
        0.019,
      );
      for (const t of sides) {
        const leg = build();
        leg.rod([0, 0.29, 0], [0, -0.49, -t * 0.15], 0.173, copper, 0.085);
        leg.rod([0, -0.46, -t * 0.15], [0, -0.97, 0.05], 0.082, basalt, 0.058);
        leg.block(0, -0.999, 0.08, 0.17, 0.16, 0.25, iron);
        leg.block(0, -0.79, 0.003, 0.15, 0.1, 0.155, gold);
        joint(leg, 0.275 * s, lift, t * 0.56);
      }
    }
  } else if (id === "kiln") {
    shape(
      [
        [0, 0.51, 0, 0.43, 0.42],
        [0, 0.97, 0, 0.57, 0.46],
        [0, 1.88, 0, 0.92, 0.56],
        [0, 2.25, 0, 0.62, 0.42],
      ],
      iron,
      8,
    );
    for (let i = 0; i < 4; i++)
      rod(
        [0, 0.74 + i * 0.18, 0],
        [0, 0.83 + i * 0.18, 0],
        0.63 + i * 0.043,
        i === 0 ? gold : basalt,
        0.65 + i * 0.043,
        8,
      );
    for (let i = 0; i < 3; i++)
      rod(
        [0, 2.07 + i * 0.22, 0],
        [0, 2.29 + i * 0.22, 0],
        0.49 - i * 0.032,
        i === 1 ? basalt : copper,
        0.44,
        8,
      );
    rod([0, 1.71, 0.44], [0, 1.71, 0.69], 0.42, gold, 0.36, 10);
    fire.rod([0, 1.71, 0.7], [0, 1.71, 0.72], 0.31, tint, 0.31, 10);
    for (let i = -1; i <= 1; i++)
      block(i * 0.147, 1.71, 0.74, 0.065, 0.61, 0.05, basalt);
    fire.block(0, 2.4, 0.426, 0.57, 0.076, 0.06, tint);
    for (const s of sides) {
      rod([0.32 * s, 2.49, 0], [s * 0.71, 2.99, -0.11], 0.116, gold, 0.013, 4);
      const arm = build();
      arm.shape(
        [
          [0, -1.23, 0.27, 0.33, 0.36],
          [0, -0.69, 0.18, 0.4, 0.4],
          [0, -0.5, 0.03, 0.21, 0.26],
          [0, 0.17, 0, 0.39, 0.47],
          [0, 0.38, 0, 0.19, 0.21],
        ],
        basalt,
        7,
      );
      for (const y of [-1.11, -0.77, 0.02])
        arm.rod(
          [0, y, y < 0 ? 0.24 : 0],
          [0, y + 0.13, y < 0 ? 0.21 : 0],
          0.44,
          y > 0 ? copper : gold,
          0.427,
          8,
        );
      for (let i = -1; i <= 1; i++)
        arm.block(i * 0.19, -1.25, 0.51, 0.172, 0.38, 0.26, iron);
      joint(arm, 0.975 * s, lift, 0);
      const foot = build();
      foot.block(0, -0.29, 0, 0.45, 0.57, 0.52, basalt);
      foot.block(0, -0.62, 0.07, 0.54, 0.29, 0.74, copper);
      joint(foot, 0.32 * s, 0.77, 0);
    }
  } else if (id === "veil") {
    shape(
      [
        [0, 1.73, 0, 0.87, 0.84],
        [0, 2.18, 0, 0.73, 0.69],
        [0, 2.47, 0, 0.41, 0.35],
        [0, 2.5, 0, 0.09, 0.1],
      ],
      0x346385,
      12,
    );
    for (let i = 0; i < 12; i++) {
      const x = sin((i * PI) / 6),
        z = cos((i * PI) / 6);
      rod(
        [x * 0.34, 2.49, z * 0.34],
        [x * 0.89, 1.76, z * 0.89],
        0.025,
        gold,
        0.05,
      );
      fire.rod(
        [x * 0.87, 1.77, z * 0.87],
        [x * 0.89, 1.48, z * 0.89],
        0.095,
        tint,
        0.005,
        5,
      );
      const veil = build(),
        h = 0.65 + (i % 4) * 0.121;
      veil.shape(
        [
          [x * 0.53, -1.44 * h, z * 0.46, 0.02, 0.015],
          [x * 0.37, -1.22 * h, z * 0.31, 0.12, 0.057],
          [-x * 0.17, -0.7 * h, -z * 0.09, 0.19, 0.111],
          [0, 0, 0, 0.2, 0.14],
        ],
        i % 2 ? jade : 0x6fe1c0,
        5,
      );
      // Only the four inner ribbons need articulated pivots.
      if (i < 4) joint(veil, x * 0.51, 1.74, z * 0.52);
      else
        rod(
          [x * 0.56, 1.68, z * 0.57],
          [x * 0.86, 0.67 + (i % 3) * 0.18, z * 0.88],
          0.113,
          i % 2 ? jade : gold,
          0.005,
        );
    }
    shape(
      [
        [0, 1.38, 0.89, 0.02, 0.01],
        [0, 1.99, 0.8, 0.37, 0.16],
        [0, 2.36, 0.64, 0.12, 0.08],
      ],
      bone,
      6,
    );
    for (const s of sides) {
      rod(
        [0.06 * s, 1.92, 0.953],
        [0.24 * s, 2.03, 0.905],
        0.037,
        basalt,
        0.063,
      );
      rod(
        [0.21 * s, 2.32, 0.53],
        [0.53 * s, 2.96, 0.39],
        0.109,
        gold,
        0.003,
        5,
      );
    }
  } else if (id === "wing") {
    rod([0, 1.66, 0.42], [0, 1.35, -0.94], 0.28, 0x402656, 0.04);
    rod([0, 1.63, 0.21], [0, 1.73, 0.56], 0.31, bone, 0.23);
    for (const s of sides) {
      fire.rod([s * 0.15, 1.77, 0.52], [s * 0.18, 1.79, 0.611], 0.096, tint);
      rod([s * 0.16, 1.91, 0.33], [s * 0.61, 2.45, 0.18], 0.031, gold, 0.006);
      const wing = build();
      const points: Point[] = [
        [0.09, 0.19, 0],
        [0.84, 1.15, -0.27],
        [2.11, 1.32, -0.48],
        [1.72, 0.45, -0.33],
        [1.21, 0.05, -0.35],
        [1.48, -0.45, -0.42],
        [1.11, -1.23, -0.65],
        [0.47, -0.61, -0.22],
        [0.09, -0.16, 0],
      ];
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1],
          b = points[i];
        a[0] = Math.abs(a[0]) * s;
        b[0] = Math.abs(b[0]) * s;
        wing.tri(
          [0.37 * s, 0, 0],
          a,
          b,
          [0x39264d, 0xbe86cc, 0x554381, 0x7977bb][i % 4],
        );
        wing.rod(a, b, 0.043, basalt);
        wing.rod([0.37 * s, 0, 0], b, 0.022, gold, 0.011);
      }
      for (const [x, y, r] of [
        [1.17, 0.56, 0.335],
        [0.89, -0.44, 0.19],
      ])
        for (let i = 0; i < 3; i++)
          wing.rod(
            [x * s, y, -0.145 + i * 0.05],
            [x * s, y, -0.1 + i * 0.05],
            r * (1 - i * 0.31),
            [gold, basalt, tint][i],
            r * (1 - i * 0.31),
            9,
          );
      joint(wing, 0, lift, 0);
    }
  } else {
    shape(
      [
        [0, 0.46, 0, 0.7, 0.69],
        [0, 1.07, 0, 1.08, 0.89],
        [0, 1.51, 0, 0.79, 0.52],
        [0, 1.61, 0, 0.41, 0.32],
      ],
      0x235772,
      10,
    );
    rod([0, 1.05, 0], [0, 1.15, 0], 1.11, jade, 1.074, 10);
    for (const s of sides) {
      for (let i = 0; i < 4; i++) {
        const z = -0.79 + i * 0.393,
          x = s * (1.28 + 0.18 * sin(i));
        rod([s * 0.46, 0.66, z], [x, 0.79, z], 0.172, copper, 0.112);
        rod([x, 0.79, z], [1.21 * x, 0.026, z * 1.2], 0.118, bone, 0.03);
        const y = 1.97 + 0.36 * sin(i * 4);
        rod(
          [s * 0.45, 1.31, z * 0.62],
          [s * 0.55, y, z * 0.6],
          0.103,
          0xff7357,
          0.045,
        );
        rod(
          [s * 0.5, 1.61, z * 0.6],
          [s * 0.9, y + 0.13, z * 0.65],
          0.068,
          0xf89668,
          0.021,
        );
      }
      fire.rod([s * 0.34, 1.23, 0.86], [s * 0.37, 1.37, 0.95], 0.105, tint);
      const claw = build();
      claw.rod([0, 0, 0], [s * 0.62, -0.23, 0.64], 0.19, copper, 0.28);
      claw.rod(
        [s * 0.62, -0.23, 0.64],
        [s * 0.51, 0.02, 1.18],
        0.31,
        0xff7357,
        0.332,
      );
      for (const t of sides)
        claw.rod(
          [s * 0.51, t * 0.215, 1.11],
          [s * 0.33, t * 0.151, 1.67],
          0.201,
          bone,
          0.008,
        );
      joint(claw, s * 0.86, lift, 0.41);
    }
  }
  shell.add(new T.Mesh(body.finish(), skin), new T.Mesh(fire.finish(), flame));
  const shade = new T.Mesh(
    new T.CircleGeometry(1, 12),
    new T.MeshBasicMaterial({
      color: 0x130d21,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    }),
  );
  shade.rotation.x = -PI / 2;
  shade.position.y = 0.036;
  root.add(shade);
  function animate(c: Beast, time: number) {
    const t = time * 3,
      wind = c.windup && c.pattern ? 1 - c.windup / attacks[c.pattern].tell : 0,
      strike = Math.min(1, c.lunge * 5);
    root.position.copy(c);
    root.rotation.y = c.angle;
    skin.emissive
      .setHex(c.flash ? 0xff906a : tint)
      .multiplyScalar(
        c.flash
          ? 0.62
          : c.exposed
            ? 0.5
            : c.windup > 0
              ? 0.27 + 0.09 * Math.sin(time * 9)
              : c.awakened
                ? 0.17
                : 0.045,
      );
    flame.color.setScalar(1.6 + wind * 2 + (c.awakened ? 0.75 : 0));
    shell.position.y =
      (id === "wing" || id === "veil" ? 0.16 : 0.035) * sin(t) +
      0.34 * wind * (id === "wing" ? 1 : 0);
    shell.position.z = 0.43 * strike - 0.23 * wind;
    shell.rotation.x = c.stagger ? 0.29 : 0.22 * strike - 0.19 * wind;
    shell.rotation.y = c.pattern === "sweep" ? wind * -0.78 + strike * 1.68 : 0;
    joints.forEach((limb, i) => {
      const gait = c.moving ? 0.35 * sin(c.stride * 3 + t) : 0;
      if (id === "hart" || (id === "kiln" && i % 2))
        limb.rotation.x = gait * (i === 0 || i === 3 ? 1 : -1);
      else if (id === "wing")
        limb.rotation.y =
          (i ? 1 : -1) * (c.stagger ? 1.35 : 0.74 * sin(t * 3) + wind);
      else if (id === "veil")
        limb.rotation.z = 0.32 * sin(t + i * 1.5) + (i % 2 ? 1 : -1) * wind;
      else
        limb.rotation.x =
          (id === "reef"
            ? c.pattern === "sweep" && (i % 2 ? 1 : -1) === c.claw
              ? -1.15
              : -0.22
            : -1.25) *
            (wind + strike * 0.42) +
          0.12 * sin(t + i * 2);
    });
  }
  return { root, animate };
}
function furnishing(q: Fixture, build: Builder) {
  const { block, rod, shape, finish } = build(),
    ink = relics[q.zone].ink;
  if (q.kind === "tablet") {
    block(0, 0.69, 0, 1.03, 1.36, 0.43, basalt);
    for (const y of [0.12, 1.33]) block(0, y, 0, 1.21, 0.16, 0.59, copper);
    for (const s of sides) {
      const z = s * 0.23;
      for (const y of [0.41, 0.52, 0.63])
        block(0, y, z, 0.31 + y * 0.7, 0.042, 0.06, ink);
      rod([0, 0.68, z], [0, 1.17, z], 0.026, gold);
      rod([0, 1.16, z], [-0.26, 0.77, z], 0.024, gold);
    }
  } else if (q.kind === "grate") {
    for (let i = -3; i <= 3; i++) {
      block(0.29 * i, 0.059, 0, 0.241, 0.083, 1.89, basalt);
      for (let j = -1; j <= 1; j++)
        rod(
          [i * 0.29, 0.09, j * 0.56],
          [i * 0.29, 0.21, j * 0.56],
          0.066,
          ink,
          0.01,
          5,
        );
    }
    for (const s of sides) block(0, 0.1, s * 0.93, 2.18, 0.12, 0.095, gold);
  } else if (q.kind === "coffer") {
    block(0, 0.33, 0, 1.42, 0.58, 0.78, 0x874833);
    rod([-0.7, 0.61, 0], [0.7, 0.61, 0], 0.414, 0x632d29, 0.414, 10);
    for (const s of sides) {
      rod([s * 0.45, 0.61, 0], [s * 0.56, 0.61, 0], 0.451, gold, 0.451, 10);
      block(0.51 * s, 0.34, 0, 0.117, 0.62, 0.86, copper);
      for (const y of [0.12, 0.63])
        block(0, y, 0.4 * s, 1.52, 0.092, 0.09, gold);
      block(0, 0.55, 0.47 * s, 0.24, 0.26, 0.074, basalt);
      block(0, 0.56, 0.52 * s, 0.128, 0.142, 0.06, ink);
    }
  } else if (q.kind === "offering" || q.kind === "cache") {
    shape(
      [
        [0, 0, 0, 0.29, 0.28],
        [0, 0.41, 0, 0.39, 0.38],
        [0, 0.66, 0, 0.21, 0.22],
        [0, 0.77, 0, 0.25, 0.25],
      ],
      q.kind === "cache" ? copper : jade,
      9,
    );
    for (const y of [0.14, 0.42, 0.74])
      rod([0, y, 0], [0, y + 0.054, 0], y > 0.6 ? 0.28 : 0.393, gold);
    for (const s of sides)
      rod([s * 0.2, 0.62, 0], [s * 0.29, 1.13, -0.09], 0.108, ink, 0.004, 5);
  } else {
    shape(
      [
        [0, 0, 0, 0.54, 0.44],
        [0, 0.21, 0, 0.53, 0.43],
        [0, 0.26, 0, 0.37, 0.27],
        [0, 1.3, 0, 0.35, 0.27],
        [0, 1.57, 0, 0.09, 0.11],
      ],
      iron,
      7,
    );
    rod([0, 0.43, 0], [0, 0.51, 0], 0.392, gold);
    for (const s of sides) {
      const z = s * 0.31;
      if (q.code === 0 || q.code === 1) {
        rod(
          [0, 1, z],
          [0, 1, z + s * 0.033],
          0.23,
          q.code === 0 ? gold : bone,
          0.23,
          12,
        );
        if (q.code === 1)
          rod(
            [0.09, 1.08, z + s * 0.04],
            [0.09, 1.08, z + s * 0.063],
            0.187,
            basalt,
            0.187,
            10,
          );
        else
          for (let i = 0; i < 8; i++)
            rod(
              [0.26 * cos(i * 0.785), 1 + 0.26 * sin(i * 0.785), z],
              [0.34 * cos(i * 0.785), 1 + 0.34 * sin(i * 0.785), z],
              0.027,
              gold,
              0.012,
            );
      } else if (q.code === 2) {
        for (const y of [0.86, 1.05])
          for (let i = -2; i < 2; i++)
            rod(
              [i * 0.14, y + 0.06 * sin(i * 2), z],
              [(i + 1) * 0.14, y + 0.06 * sin((i + 1) * 2), z],
              0.037,
              0x4cffff,
            );
      } else
        for (const y of [0.8, 1, 1.2]) block(0, y, z, 0.41, 0.048, 0.046, gold);
    }
  }
  const mesh = new T.Mesh(
    finish(),
    new T.MeshLambertMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      flatShading: true,
    }),
  );
  if (q.kind === "grate") mesh.rotation.x = -Math.atan(0.22);
  return mesh;
}
export function keeperArt(group: T.Group, build: Builder) {
  const bosses = new Map<Keeper, ReturnType<typeof effigy>>(),
    props = new Map<string, ReturnType<typeof furnishing>>();
  // The leak uses one animated mesh for the entire drifting cloud.
  const mist = build();
  for (let i = 0; i < 48; i++) {
    const r = 0.19 + (1.3 * ((i * 17) % 48)) / 48,
      a = i * 2.4;
    const x = cos(a) * r,
      z = sin(a) * r,
      y = 0.1 + (1.35 * ((i * 13) % 48)) / 48;
    mist.rod(
      [x, y, z],
      [x + 0.05, y + 0.13, z + 0.03],
      0.029 + 0.047 * (i % 3),
      0xffffff,
      0.002,
      4,
    );
  }
  const leak = new T.Mesh(
    mist.finish(),
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    }),
  );
  const brine = new T.Mesh(
    new T.RingGeometry(0.13, 1.29, 36).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      color: 0x4dffe2,
      transparent: true,
      depthWrite: false,
    }),
  );
  group.add(leak, brine);
  return (foes: Encounters, p: Position, time: number) => {
    const { vault, seep } = foes.depths;
    leak.visible = !!(vault && seep && distance(p, seep) < 18);
    if (leak.visible && vault && seep) {
      leak.position.copy(seep);
      leak.rotation.y = 0.38 * time;
      leak.material.color.setHex(relics[vault.site.zone].ink);
      leak.scale.y = 0.86 + 0.16 * sin(time * 2);
    }
    brine.visible = false;
    for (const b of bosses.values()) b.root.visible = false;
    for (const m of props.values()) m.visible = false;
    for (const c of foes.herd.values()) {
      if (!c.keeper || distance(c, p) > 34) continue;
      let b = bosses.get(c.keeper);
      if (!b) {
        b = effigy(c.keeper, build);
        bosses.set(c.keeper, b);
        group.add(b.root);
      }
      if (c.pool) {
        brine.visible = true;
        brine.position.copy(c.pool);
        brine.position.y += 0.09;
        brine.material.opacity =
          c.pool.left > 1.8 ? 0.16 + 0.12 * sin(time * 17) : 0.56;
      }
      b.root.visible = true;
      b.animate(c, time);
    }
    for (const f of foes.depths.props) {
      if (foes.depths.known(f) || distance(f, p) > 29) continue;
      const key = f.zone + f.kind + f.code;
      let m = props.get(key);
      if (!m) {
        m = furnishing(f, build);
        props.set(key, m);
        group.add(m);
      }
      m.visible = true;
      m.position.copy(f);
      m.rotation.order = "YXZ";
      m.rotation.y = f.angle;
      m.material.emissive
        .setHex(f.kind === "grate" ? 0xff4713 : relics[f.zone].ink)
        .multiplyScalar(
          f.kind === "grate" && foes.depths.heat
            ? 0.5 + 0.36 * sin(time * 19)
            : 0.095 + 0.055 * sin(time * 2),
        );
    }
  };
}
