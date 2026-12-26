import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
let state = 4481;
const rand = () => (state = (state * 16807) % 2147483647) / 2147483647;
const { cos, sin, PI } = Math;
export const wind = { value: 0 };
export function paint(
  style: "bark" | "wool" | "earth" | "cloak" | "hide" | "cloud",
) {
  const c = document.createElement("canvas"),
    s = (c.width = c.height = 256),
    ctx = c.getContext("2d")!;
  ctx.fillStyle = style === "cloud" ? "#777" : "#ded6c9";
  ctx.fillRect(0, 0, s, s);
  for (let i = 0; i < 12000; i++) {
    const x = rand() * s,
      y = rand() * s,
      r =
        style === "cloud"
          ? 3 + 32 * rand()
          : i < 230
            ? 5 + rand() * 22
            : rand() * 3;
    ctx.fillStyle = rand() < 0.52 ? "#342315" : "#ffffff";
    ctx.globalAlpha = style === "cloud" ? 0.04 : i < 230 ? 0.074 : 0.23;
    const w = style === "bark" ? 1 : r,
      h =
        style === "bark"
          ? r * 6
          : style === "wool"
            ? 1
            : style === "earth"
              ? r * 0.57
              : r;
    for (const a of x < w ? [x, x + s] : x > s - w ? [x, x - s] : [x])
      for (const b of y < h ? [y, y + s] : y > s - h ? [y, y - s] : [y]) {
        ctx.beginPath();
        ctx.ellipse(a, b, w, h, style === "earth" ? -0.45 : 0, 0, PI * 2);
        ctx.fill();
      }
  }
  ctx.globalAlpha = 1;
  if (style === "cloak") {
    ctx.strokeStyle = "#ffcb6a";
    ctx.lineWidth = 4;
    for (let x = 0; x < 256; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 225);
      ctx.lineTo(x + 16, 209);
      ctx.lineTo(x + 32, 225);
      ctx.lineTo(x + 16, 241);
      ctx.closePath();
      ctx.stroke();
    }
    ctx.fillStyle = "#ffce7a";
    ctx.fillRect(0, 245, 256, 7);
    ctx.fillRect(0, 198, 256, 3);
  }
  const t = new T.CanvasTexture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = 2;
  if (style === "earth") t.repeat.setScalar(9);
  return t;
}
function geometry(pos: number[], uv: number[], colors: number[]) {
  const g = new T.BufferGeometry();
  for (const [name, data, size] of [
    ["position", pos, 3],
    ["uv", uv, 2],
    ["color", colors, 3],
  ] as const)
    g.setAttribute(name, new T.Float32BufferAttribute(data, size));
  g.computeVertexNormals();
  return g;
}
// Radial whorls of folded, forked boughs, with darker undersides.
export function pine(far = false) {
  const pos: number[] = [],
    uv: number[] = [],
    colors: number[] = [];
  const count = far ? 4 : 8;
  for (let j = 0; j < count; j++) {
    const t = j / count,
      y = 1.38 + 5.25 * t,
      n = far ? 6 : 11;
    const radius = (1.68 - 1.3 * t) * (1 + rand() * 0.16);
    for (let i = 0; i < n; i++) {
      const a = (i * PI * 2) / n + j * 2.4,
        r = radius * (0.75 + rand() * 0.36),
        d = PI / n;
      const put = (angle: number, len: number, up: number, shade: number) => {
        pos.push(cos(angle) * len, y + up, sin(angle) * len);
        uv.push(angle, up);
        colors.push(shade * 0.94, shade, shade * 0.88);
      };
      const peak = far ? 2.36 - t : 1.75 - t * 0.7;
      for (const side of [-1, 1]) {
        const edge = () => put(a + d * side, r * 0.61, 0.32, 0.6 + t * 0.47);
        const tip = () => put(a, r, -0.34 + rand() * 0.1, 0.93 + t * 0.68);
        const top = () => put(a, 0, peak, 0.79 + t * 0.42);
        top();
        if (side > 0) {
          edge();
          tip();
        } else {
          tip();
          edge();
        }
        if (!far) {
          put(a, r * 0.27, 0.42, 0.49);
          tip();
          put(a + d * side * 0.67, r * 0.87, -0.09, 0.86 + t * 0.47);
        }
      }
    }
  }
  return geometry(pos, uv, colors);
}
export function tuft() {
  const pos: number[] = [],
    uv: number[] = [],
    colors: number[] = [];
  for (let i = 0; i < 5; i++) {
    const a = 2.4 * i,
      r = 0.4 + rand() * 1.6,
      h = 0.45 + rand() * 0.75;
    for (const [offset, y] of [
      [-0.35, 0],
      [0.35, 0],
      [0, h],
    ]) {
      pos.push(
        cos(a) * (r + y * 1.35) + offset * sin(a),
        y,
        sin(a) * (r + y * 1.35) - offset * cos(a),
      );
      uv.push(offset, y);
      const k = y ? 1.44 : 0.39;
      colors.push(k, k, k * 0.78);
    }
  }
  return geometry(pos, uv, colors);
}
export function breeze(m: T.MeshLambertMaterial) {
  m.onBeforeCompile = (s) => {
    s.uniforms.gust = wind;
    s.vertexShader =
      "uniform float gust;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
 vec2 origin=instanceMatrix[3].xz;
 float wave=sin(dot(origin,vec2(.73,.41))+gust*2.)+.4*sin(origin.y*2.+gust*3.);
 transformed.x+=wave*position.y*position.y*.91;`,
      );
  };
  return m;
}
export function deposit() {
  const chunks = [];
  for (let i = 0; i < 5; i++) {
    const g = new T.DodecahedronGeometry(),
      p = g.attributes.position;
    const c = [];
    for (let j = 0; j < p.count; j++) {
      const k = 0.88 + 0.16 * sin(7 * p.getX(j) + 5 * p.getY(j) + p.getZ(j));
      p.setXYZ(j, p.getX(j) * k, p.getY(j) * k, p.getZ(j) * k);
      const light = i === 0 ? 0.52 : 1.38;
      c.push(light, light, light);
    }
    g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    if (i)
      g.scale(0.22, 0.35 + i * 0.09, 0.24)
        .rotateZ(0.5 - i * 0.25)
        .translate(0.38 * cos(i * 2), 0.49, 0.42 * sin(i * 2));
    chunks.push(g);
  }
  return mergeGeometries(chunks);
}
export function outfit(body: T.Group) {
  const hide = paint("hide"),
    wool = paint("wool");
  function piece(
    parent: T.Object3D,
    g: T.BufferGeometry,
    col: number,
    x: number,
    y: number,
    z: number,
    map = hide,
  ) {
    const mesh = new T.Mesh(
      g,
      new T.MeshStandardMaterial({
        color: col,
        map,
        roughness: 0.88,
        side: T.DoubleSide,
      }),
    );
    mesh.castShadow = true;
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }
  const box = (x: number, y: number, z: number, r = 0.014) =>
    new RoundedBoxGeometry(x, y, z, 1, r);
  const hood = new T.LatheGeometry(
    [
      [0.29, 0],
      [0.305, 0.16],
      [0.27, 0.36],
      [0.16, 0.47],
      [0.04, 0.5],
      [0, 0.49],
    ].map(([x, y]) => new T.Vector2(x, y)),
    16,
  );
  const hp = hood.attributes.position;
  for (let i = 0; i < hp.count; i++)
    hp.setZ(i, hp.getZ(i) + hp.getY(i) ** 2 * 0.52);
  hood.computeVertexNormals();
  piece(body, hood, 0xc7311c, 0, 1.375, 0, wool);
  piece(
    body,
    new T.SphereGeometry(0.24, 16, 10).scale(0.92, 1, 0.6),
    0x2d1f1a,
    0,
    1.565,
    -0.166,
  );
  for (const s of [-1, 1])
    piece(
      body,
      box(0.041, 0.019, 0.012, 0.005),
      0xffda92,
      s * 0.074,
      1.58,
      -0.307,
    );
  const cloth = new T.PlaneGeometry(1, 1, 24, 10),
    p = cloth.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      v = 0.5 - p.getY(i);
    p.setXYZ(
      i,
      x * (0.66 + 0.36 * v),
      -v * (0.98 - 0.26 * x * x),
      0.09 - 0.54 * x * x + (0.016 + v * 0.025) * sin(32 * x),
    );
  }
  cloth.computeVertexNormals();
  const pattern = paint("cloak");
  const ctx = pattern.image.getContext("2d")!;
  ctx.globalCompositeOperation = "multiply";
  ctx.fillStyle = "#bd2317";
  ctx.fillRect(0, 0, 256, 195);
  ctx.fillStyle = "#611519";
  ctx.fillRect(0, 195, 256, 61);
  ctx.globalCompositeOperation = "source-over";
  ctx.strokeStyle = "#edb154";
  ctx.lineWidth = 3;
  for (let x = 0; x < 256; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 222);
    ctx.lineTo(x + 16, 207);
    ctx.lineTo(x + 32, 222);
    ctx.lineTo(x + 16, 237);
    ctx.closePath();
    ctx.stroke();
  }
  ctx.fillStyle = "#e7ae4f";
  ctx.fillRect(0, 244, 256, 5);
  ctx.fillRect(0, 198, 256, 3);
  pattern.colorSpace = T.SRGBColorSpace;
  const cloak = piece(body, cloth, 0xffffff, 0, 1.34, 0.19, pattern);
  piece(body, box(0.48, 0.39, 0.2, 0.05), 0x703419, 0, 1.075, 0.405);
  piece(body, box(0.5, 0.164, 0.21, 0.046), 0xad5424, 0, 1.163, 0.42);
  piece(
    body,
    new T.CylinderGeometry(0.088, 0.088, 0.63, 14).rotateZ(PI / 2),
    0x768781,
    0,
    1.324,
    0.421,
    wool,
  );
  for (const s of [-1, 1]) {
    piece(
      body,
      new T.CylinderGeometry(0.094, 0.094, 0.045, 12).rotateZ(PI / 2),
      0x402218,
      s * 0.164,
      1.324,
      0.421,
    );
    piece(body, box(0.045, 0.327, 0.036), 0x422112, s * 0.164, 1.086, 0.526);
    piece(body, box(0.066, 0.06, 0.021), 0xfac168, s * 0.164, 1.071, 0.55);
  }
  piece(body, box(0.076, 0.076, 0.026), 0xffcf67, 0, 1.164, 0.544).rotation.z =
    PI / 4;
  return cloak;
}

// Clustered deciduous crowns and drooping wetland foliage.
export function broadleaf(wet: boolean, far: boolean) {
  const parts: T.BufferGeometry[] = [];
  const count = far ? 3 : 8;
  for (let i = 0; i < count; i++) {
    const a = i * 2.4,
      r = i ? 1.13 : 0;
    const g = new T.IcosahedronGeometry(1, far || i % 2 ? 0 : 1),
      p = g.attributes.position;
    const c = [];
    for (let j = 0; j < p.count; j++) {
      const x = p.getX(j),
        y = p.getY(j),
        z = p.getZ(j);
      const k = 1 + 0.14 * sin(x * 9 + z * 13 + y * 6);
      const light = 0.9 + 0.34 * y + 0.11 * sin(x * 3 + z * 4 + a);
      c.push(light * (wet ? 0.91 : 1.13), light, light * 0.74);
      p.setXYZ(j, x * k, y * k, z * k);
    }
    g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    const b = far ? 1.62 : 1.24;
    g.scale(b, wet && i ? 1.54 : 1.26, b).translate(
      r * cos(a),
      i ? 4.12 + 0.62 * sin(i * 3.7) : 5.42,
      r * sin(a),
    );
    parts.push(g);
    if (far) {
      // Give distant crowns a ragged edge at six triangles per cluster.
      const pos = [],
        uv = [],
        tones = [];
      for (let j = 0; j < 6; j++) {
        const angle = a + (j * PI) / 3;
        const y =
          (i ? 4.12 + 0.62 * sin(i * 3.7) : 5.42) + 0.45 * sin(angle * 4.3);
        for (const [w, t] of [
          [-0.58, 0],
          [0.58, 0],
          [0, 1],
        ]) {
          const d = 1.13 + t * 0.64;
          pos.push(
            r * cos(a) + cos(angle) * d - w * sin(angle),
            y - t * (0.7 + 0.3 * sin(j * 4)),
            r * sin(a) + sin(angle) * d + w * cos(angle),
          );
          uv.push(w, t);
          tones.push(1.35 - 0.46 * t, 1.22 - 0.39 * t, 0.86 - 0.29 * t);
        }
      }
      parts.push(geometry(pos, uv, tones));
    }
    if (i && !far) {
      const limb = new T.CylinderGeometry(
        0.065,
        0.14,
        2.4,
        5,
        1,
        true,
      ).toNonIndexed();
      limb
        .rotateZ(-0.69)
        .rotateY(-a)
        .translate(0.68 * cos(a), 3, 0.68 * sin(a));
      const colors = [];
      for (let j = 0; j < limb.attributes.position.count; j++)
        colors.push(0.58, 0.23, 0.12);
      limb.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
      parts.push(limb);
      // Tapered leaf sprays break up the canopy outline.
      const pos = [],
        uv = [],
        tones = [];
      for (let j = 0; j < 28; j++) {
        const angle = a + (rand() - 0.5) * 2.7;
        const spread = 0.65 + rand() * 0.65;
        const x = r * cos(a) + cos(angle) * spread,
          z = r * sin(a) + sin(angle) * spread;
        const y = 4.12 + 0.62 * sin(i * 3.7) + rand() * 1.34 - 0.72;
        const length = wet ? 1.12 + rand() * 1.59 : 0.3 + rand() * 0.54;
        const width = 0.09 + rand() * 0.19;
        for (const [w, h] of [
          [-width, 0],
          [width, 0],
          [0, 1],
        ]) {
          pos.push(
            x + w * sin(angle) + cos(angle) * h * 0.33,
            y - length * h,
            z - w * cos(angle) + sin(angle) * h * 0.33,
          );
          uv.push(w, h);
          const light = 1.28 - h * 0.57 + rand() * 0.16;
          tones.push(light, light * 1.08, light * 0.74);
        }
      }
      parts.push(geometry(pos, uv, tones));
    }
  }
  return mergeGeometries(parts);
}

// Five cupped petals around a raised pollen centre, in one instanced mesh.
export function wildflower() {
  const pos: number[] = [],
    uv: number[] = [],
    tones: number[] = [];
  function vertex(a: number, r: number, h: number, t: number) {
    pos.push(r * cos(a), h, r * sin(a));
    uv.push(0.5 + 0.5 * r * cos(a), 0.5 + 0.5 * r * sin(a));
    tones.push(t, t * 0.96, t * 0.82);
  }
  for (let i = 0; i < 5; i++) {
    const a = i * PI * 0.4;
    vertex(a, 0.08, 0, 0.7);
    vertex(a - 0.51, 0.77, 0.24, 1.15);
    vertex(a, 1, 0.6, 1.5);
    vertex(a, 0.08, 0, 0.7);
    vertex(a, 1, 0.6, 1.5);
    vertex(a + 0.51, 0.77, 0.24, 1.15);
    vertex(a, 0, 0.54, 1.8);
    vertex(a, 0.32, 0.11, 1.23);
    vertex(a + PI * 0.4, 0.32, 0.11, 1.23);
  }
  return geometry(pos, uv, tones);
}

// A rosette of arched fronds. Each opposite pair of leaflets shares a root.
export function bracken() {
  const pos: number[] = [],
    uv: number[] = [],
    tones: number[] = [];
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4,
      reach = 0.47 + sin(i * 7) * 0.15,
      height = 0.7 + 0.19 * cos(i * 2);
    function put(t: number, side: number, k: number) {
      const r = t * t * reach,
        y = height * t * (1.85 - 1.11 * t);
      pos.push(
        r * cos(a) + side * sin(a),
        y + Math.abs(side) * 0.32,
        r * sin(a) - side * cos(a),
      );
      uv.push(side, t);
      tones.push(k, k * 1.07, k * 0.68);
    }
    for (let j = 0; j < 6; j++) {
      const t = j / 6,
        width = 0.142 * (1 - t * t);
      for (const s of [-1, 1]) {
        put(t, 0, 0.33 + t * 0.55);
        put(t + 0.17, 0, 0.68 + t * 0.59);
        put(t + 0.2, s * width, 0.94 + t * 0.64);
      }
    }
  }
  return geometry(pos, uv, tones);
}

export function leafLitter() {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d")!;
  canvas.width = canvas.height = 128;
  ctx.fillStyle = "#a5a08c";
  ctx.fillRect(0, 0, 128, 128);
  let seed = 942;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 1900; i++) {
    const x = next() * 128,
      y = next() * 128,
      angle = next() * PI * 2,
      r = 2 + next() * 4;
    ctx.fillStyle = [
      "#798771",
      "#b3c598",
      "#d3dda5",
      "#f8f6dd",
      "#94ac8d",
      "#575d54",
    ][i % 6];
    for (const dx of [0, x < 64 ? 128 : -128])
      for (const dy of [0, y < 64 ? 128 : -128]) {
        ctx.beginPath();
        ctx.ellipse(x + dx, y + dy, r, r * 0.49, angle, 0, PI * 2);
        ctx.fill();
      }
  }
  const map = new T.CanvasTexture(canvas);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  return map;
}
