import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { paint } from "./art.ts";
const { PI, sin, cos } = Math;

// Pieces are modelled in bind space. Use the same skin buffer as the limbs.
type Attach = (g: T.BufferGeometry, color: number, bone: T.Bone) => void;
export function outfit(spine: T.Bone, neck: T.Bone, attach: Attach) {
  function piece(
    g: T.BufferGeometry,
    color: number,
    x: number,
    y: number,
    z: number,
    bone = spine,
  ) {
    attach(g.translate(x, y, z), color, bone);
  }
  const leather = 0x5e2e1b,
    brass = 0xffc460,
    wine = 0x751622;
  const box = (x: number, y: number, z: number, r = 0.014) =>
    r < 0.015
      ? new T.BoxGeometry(x, y, z)
      : new RoundedBoxGeometry(x, y, z, 1, r);
  const line = (
    path: number[][],
    radius: number,
    color: number,
    bone = spine,
  ) => {
    const curve = new T.CatmullRomCurve3(
      path.map(([x, y, z]) => new T.Vector3(x, y, z)),
    );
    attach(
      new T.TubeGeometry(curve, path.length * 2, radius, 5, false),
      color,
      bone,
    );
  };
  // Gathered hood with a trailing peak, folded brim and a shadowed face.
  const rings = [
    [0.255, 1.34, 0.011],
    [0.288, 1.43, 0.01],
    [0.272, 1.61, 0.0],
    [0.26, 1.731, 0.006],
    [0.226, 1.807, 0.052],
    [0.165, 1.865, 0.129],
    [0.098, 1.891, 0.203],
    [0.019, 1.859, 0.342],
    [0, 1.844, 0.356],
  ];
  const hood = new T.LatheGeometry(
    rings.map(([r, y]) => new T.Vector2(r, y)),
    24,
  );
  const hp = hood.attributes.position;
  for (let i = 0; i < hp.count; i++) {
    const [r, y, z] = rings[i % rings.length],
      angle = (2 * PI * Math.floor(i / rings.length)) / 24;
    const gather =
      1 + 0.056 * sin(6 * angle + 0.9 * y) + 0.033 * sin(9 * angle + 12 * y);
    hp.setXYZ(
      i,
      r * gather * sin(angle),
      y + (0.013 * cos(angle * 3) * r) / 0.29,
      z + r * gather * cos(angle),
    );
  }
  hood.computeVertexNormals();
  attach(hood, 0xc33620, neck);
  // Trace the centre seam on the actual gathered surface.
  const seam = rings
    .slice(1, 7)
    .map((_, i) => [0, hp.getY(i + 1), hp.getZ(i + 1)]);
  line(seam, 0.013, wine, neck);
  for (const s of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const y = 1.53 + 0.066 * j;
      const z = hp.getZ(2) + 0.004;
      line(
        [
          [s * 0.013, y, z],
          [s * 0.049, y + 0.036, z - 0.008],
        ],
        0.0065,
        0xe29b49,
        neck,
      );
    }
  }
  piece(
    new T.SphereGeometry(1, 16, 10).scale(0.202, 0.208, 0.107),
    0x24171d,
    0,
    1.557,
    -0.213,
    neck,
  );
  const brim = [
    [0, 1.765, -0.224],
    [0.128, 1.709, -0.248],
    [0.19, 1.595, -0.22],
    [0.199, 1.485, -0.207],
    [0.15, 1.39, -0.205],
  ];
  for (const s of [-1, 1]) {
    const edge = brim.map(([x, y, z]) => [s * x, y, z]);
    line(edge, 0.034, wine, neck);
    line(
      edge.map(([x, y, z]) => [x, y, z - 0.03]),
      0.009,
      brass,
      neck,
    );
    piece(
      new T.SphereGeometry(1, 8, 6).scale(0.023, 0.037, 0.012),
      0xffdd85,
      s * 0.072,
      1.572,
      -0.313,
      neck,
    );
    line(
      [
        [s * 0.04, 1.66, -0.304],
        [s * 0.105, 1.679, -0.281],
        [s * 0.14, 1.67, -0.267],
      ],
      0.013,
      0x170f0c,
      neck,
    );
    line(
      [
        [0, 1.43, -0.361],
        [s * 0.21, 1.39, -0.3],
        [s * 0.35, 1.361, -0.14],
        [s * 0.36, 1.36, 0.102],
        [s * 0.214, 1.402, 0.27],
        [0, 1.437, 0.321],
      ],
      0.061,
      0x931c18,
    );
    piece(
      new T.SphereGeometry(1, 8, 5).scale(0.045, 0.045, 0.02),
      brass,
      s * 0.27,
      1.359,
      -0.314,
    );
  }
  line(
    [
      [0, 1.426, -0.388],
      [-0.046, 1.331, -0.37],
      [-0.196, 1.233, -0.331],
      [-0.291, 1.213, -0.242],
    ],
    0.025,
    leather,
  );
  piece(box(0.12, 0.085, 0.027), brass, 0, 0.91, -0.321);
  piece(box(0.075, 0.046, 0.026), leather, 0, 0.91, -0.328);

  // Overhanging flap, brass catches, wood toggle and a bound wool roll.
  piece(box(0.45, 0.376, 0.2, 0.05), 0x73361e, 0, 1.091, 0.405);
  piece(box(0.476, 0.165, 0.21, 0.046), 0xb76132, 0, 1.17, 0.423);
  line(
    [
      [-0.214, 1.122, 0.515],
      [0, 1.089, 0.535],
      [0.214, 1.122, 0.515],
    ],
    0.011,
    leather,
  );
  const band = (x: number, width: number, r: number, col: number) =>
    piece(
      new T.CylinderGeometry(r, r, width, 14).rotateZ(PI / 2),
      col,
      x,
      1.328,
      0.421,
    );
  band(0, 0.667, 0.091, 0x62918a);
  for (const s of [-1, 1]) {
    band(s * 0.288, 0.018, 0.093, 0xe5bd73);
    band(s * 0.313, 0.009, 0.093, 0xe5bd73);
    band(s * 0.159, 0.043, 0.098, 0x422112);
    band(s * 0.334, 0.009, 0.066, 0x304856);
    band(s * 0.34, 0.006, 0.04, 0x96a6a2);
    piece(box(0.044, 0.336, 0.034), 0x422112, s * 0.159, 1.092, 0.528);
    piece(box(0.065, 0.057, 0.022), brass, s * 0.159, 1.073, 0.552);
    piece(box(0.038, 0.03, 0.021), leather, s * 0.159, 1.073, 0.556);
    piece(box(0.089, 0.176, 0.144, 0.027), leather, s * 0.247, 1.016, 0.402);
    piece(box(0.095, 0.062, 0.157), 0xac582a, s * 0.249, 1.078, 0.403);
  }
  piece(box(0.082, 0.082, 0.026).rotateZ(PI / 4), brass, 0, 1.168, 0.542);
  piece(box(0.041, 0.041, 0.02).rotateZ(PI / 4), wine, 0, 1.168, 0.552);
  return mantle(spine);
}

function mantle(spine: T.Bone) {
  const pattern = paint("cloak");
  const ctx = pattern.image.getContext("2d")!;
  ctx.globalCompositeOperation = "multiply";
  const shade = ctx.createLinearGradient(0, 0, 0, 256);
  shade.addColorStop(0, "#640b15");
  shade.addColorStop(0.55, "#b42218");
  shade.addColorStop(0.76, "#db4425");
  shade.addColorStop(0.765, "#651321");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 256, 256);
  ctx.globalCompositeOperation = "source-over";
  ctx.strokeStyle = "#f1b458";
  ctx.lineWidth = 3;
  for (let x = 0; x < 256; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 221);
    ctx.lineTo(x + 16, 207);
    ctx.lineTo(x + 32, 221);
    ctx.lineTo(x + 16, 235);
    ctx.closePath();
    ctx.stroke();
  }
  ctx.fillStyle = "#f8c46a";
  ctx.fillRect(0, 194, 256, 3);
  ctx.fillRect(0, 245, 256, 4);
  // A spruce embroidered below the pack with smaller sprigs along the sides.
  for (const [x, y, k] of [
    [128, 181, 1],
    [50, 183, 0.55],
    [206, 183, 0.55],
  ]) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(k, k);
    ctx.strokeStyle = "#f4b65d";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.lineTo(0, -54);
    for (const s of [-1, 1])
      for (let j = 0; j < 3; j++) {
        ctx.moveTo(0, -52 + 12 * j);
        ctx.lineTo(s * (13 + j * 6), -34 + 14 * j);
      }
    ctx.stroke();
    ctx.restore();
  }
  for (const x of [6, 246]) ctx.fillRect(x, 0, 4, 195);
  pattern.colorSpace = T.SRGBColorSpace;
  const cloth = new T.PlaneGeometry(1, 1, 24, 10);
  const pos = cloth.attributes.position;
  (pos as T.BufferAttribute).setUsage(T.DynamicDrawUsage);
  (cloth.attributes.normal as T.BufferAttribute).setUsage(T.DynamicDrawUsage);
  const cloak = new T.Mesh(
    cloth,
    new T.MeshStandardMaterial({ map: pattern, side: T.DoubleSide }),
  );
  cloak.castShadow = true;
  cloak.position.set(0, 1.34 - 1.04, 0.207);
  spine.add(cloak);
  cloak.frustumCulled = false;
  // The collar stays anchored. Delay the hem relative to the upper folds.
  function drape(
    t: number,
    stride: number,
    speed: number,
    jump: number,
    swimming: boolean,
  ) {
    for (let row = 0; row <= 10; row++) {
      const v = row / 10;
      const sweep =
        0.203 +
        speed * 0.32 +
        0.054 * sin(t * 3.1 - v * 4) +
        0.092 * speed * sin(stride * 2 - v * 4) +
        0.24 * jump +
        (swimming ? 0.19 : 0);
      const side =
        v *
        v *
        (0.025 * sin(t * 2 - v * 2) + speed * 0.065 * sin(stride - 3 * v));
      for (let col = 0; col <= 24; col++) {
        const x = col / 24 - 0.5;
        const r = v * (0.909 - 0.39 * x * x);
        const fold = sin(x * 32 + side * 7 + 0.32 * sin(4 * v + t * 2));
        pos.setXYZ(
          row * 25 + col,
          x * (0.655 + 0.312 * v) + side,
          -r * cos(sweep) + v * v * 0.018 * fold,
          0.085 - 0.52 * x * x + (0.014 + v * 0.035) * fold + r * sin(sweep),
        );
      }
    }
    pos.needsUpdate = true;
    cloth.computeVertexNormals();
  }
  return drape;
}
