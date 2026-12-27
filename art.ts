import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
let state = 4481;
const rand = () => (state = (state * 16807) % 2147483647) / 2147483647;
const { cos, sin, PI } = Math;
export const wind = { value: 0 };
export function paint(style: "bark" | "wool" | "earth" | "cloak" | "cloud") {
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
export function tuft() {
  const pos: number[] = [],
    uv: number[] = [],
    colors: number[] = [];
  for (let i = 0; i < 5; i++) {
    const a = 2.4 * i,
      r = 0.18 + rand() * 0.83,
      h = 0.59 + rand() * 0.6;
    const spread = 0.32 + 0.12 * sin(2 * i);
    for (const [offset, y] of [
      [-spread, 0],
      [spread, 0],
      [0, h],
    ]) {
      const reach = r + y * (0.93 + 0.49 * cos(i * 3));
      pos.push(
        cos(a) * reach + offset * sin(a),
        y,
        sin(a) * reach - offset * cos(a),
      );
      uv.push(offset, y);
      const k = y ? 1.56 + 0.3 * cos(i * 2.7) : 0.42;
      colors.push(k * (y ? 1.12 : 0.84), k, k * 0.56);
    }
  }
  const g = geometry(pos, uv, colors);
  // A soft upward bias keeps the shaded sides of thin blades legible.
  const n = g.attributes.normal;
  for (let i = 0; i < n.count; i++)
    n.setXYZ(i, n.getX(i) * 0.12, 0.97, n.getZ(i) * 0.12);
  return g;
}
export function breeze(m: T.MeshLambertMaterial) {
  m.onBeforeCompile = (s) => {
    s.uniforms.gust = wind;
    s.fragmentShader = s.fragmentShader.replace(
      "#include <normal_fragment_begin>",
      `
      float faceDirection=1.;
      vec3 normal=normalize(vNormal);
    `,
    );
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
// The negative UV flag keeps the stalk and pollen colours independent of
// the biome tint on the petals or reed head.
export function flowerMaterial() {
  const m = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    emissive: 0x151204,
  });
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      "#include <color_vertex>",
      `#include <color_vertex>
      if(uv.y < 0.) vColor.rgb=color;
    `,
    );
  };
  return m;
}

export function wildflower(reed = false) {
  const pos: number[] = [],
    uv: number[] = [],
    tones: number[] = [];
  function vertex(
    a: number,
    r: number,
    h: number,
    t: number,
    fixed?: number[],
  ) {
    pos.push(r * cos(a), h, r * sin(a));
    uv.push(0, fixed ? -1 : 0);
    if (fixed) tones.push(...fixed);
    else tones.push(t, t * 0.96, t * 0.82);
  }
  const dark = [0.043, 0.108, 0.013],
    leaf = [0.225, 0.38, 0.07],
    gold = [1, 0.52, 0.064];
  for (const a of [0, PI / 2]) {
    // Crossed ribbons support each bloom without a separate stem draw.
    for (const [x, y] of [
      [-1, 0],
      [1, 0],
      [1, 1],
      [1, 1],
      [-1, 1],
      [-1, 0],
    ])
      vertex(
        a,
        x * (reed ? 0.108 : 0.078),
        y * 3.23 - 0.13,
        1,
        y ? leaf : dark,
      );
    const side = a ? 1 : -1;
    vertex(a, 0, 0.28, 1, dark);
    vertex(a + 0.39, side * 0.62, 1.05, 1, leaf);
    vertex(a, side * (reed ? 1.54 : 1), reed ? 2.97 : 1.75, 1, leaf);
  }
  if (reed) {
    for (let i = 0; i < 5; i++) {
      const a = i * 0.4 * PI,
        b = a + 0.4 * PI;
      vertex(a, 0, 2.88, 0.5);
      vertex(a, 0.32, 3.06, 1);
      vertex(b, 0.32, 3.06, 1);
      vertex(a, 0.32, 3.06, 1);
      vertex(a, 0.29, 4.14, 1.62);
      vertex(b, 0.32, 3.06, 1);
      vertex(a, 0.29, 4.14, 1.62);
      vertex(b, 0.29, 4.14, 1.62);
      vertex(b, 0.32, 3.06, 1);
      vertex(a, 0.29, 4.14, 1.62);
      vertex(a, 0, 4.4, 1.9);
      vertex(b, 0.29, 4.14, 1.62);
    }
  } else {
    for (let i = 0; i < 5; i++) {
      const a = i * 0.4 * PI;
      vertex(a, 0.06, 3, 0.85);
      vertex(a - 0.51, 0.77, 3.2, 1.26);
      vertex(a, 1, 3.53, 1.56);
      vertex(a, 0.06, 3, 0.85);
      vertex(a, 1, 3.53, 1.56);
      vertex(a + 0.51, 0.77, 3.2, 1.26);
      vertex(a, 0, 3.44, 1, gold);
      vertex(a, 0.32, 3.09, 1, gold);
      vertex(a + 0.4 * PI, 0.32, 3.09, 1, gold);
    }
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
