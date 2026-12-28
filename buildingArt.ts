import { fixtureArt } from "./fixtureArt.ts";
import { fixture } from "./homestead.ts";
import * as T from "three";
import { model, workstation } from "./fieldArt.ts";
import { local, grow, station, wall, type Piece } from "./settlement.ts";
import type { Position, Survival } from "./provisions.ts";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
const oak = 0x985e35,
  pine = 0xb8814e,
  heart = 0x543122,
  beam = 0x633922,
  iron = 0x384343,
  gold = 0xe6b35a,
  flax = 0xdfc79a;
const timbers = [0xa7683a, 0xb57947, 0x985e31, 0xb47744, 0x84512e];
const stones = [0x7f8177, 0x928e7d, 0x777d78, 0xaaa590, 0x92978b];
const straw = [0xc2904a, 0xd4a357, 0xb58342, 0xe0b05a, 0xa17634];
const slate = [0x546771, 0x4b5c62, 0x596566, 0x606f70];
type V = [number, number, number];
export function structure(q: Piece, detail = true, now = Date.now()) {
  const k = q.kind,
    rock = q.mat === "stone",
    drop = q.drop ?? 0.45;
  if (fixture(k) && k !== "glass") return fixtureArt(q, detail, now);
  if (station(k)) return workstation(k, q.fitted);
  const { block, shape, rod, tri, finish } = model();
  const wood = (i: number) => timbers[(i + q.id) % 5];
  const stone = (i: number) => stones[(i * 3 + q.id) % 5];
  const post = (x: number, z: number, y: number, h: number, w: number) => {
    block(x, y + h / 2, z, w, h, w, beam);
    if (detail)
      for (const t of [0.09, 0.9])
        block(x, y + t * h, z, w + 0.036, 0.11, w + 0.036, iron);
  };
  const board = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    tone: number,
  ) => block(x, y, z, w, h, d, tone);
  if (k === "foundation") {
    const h = drop + 0.16;
    block(0, -h / 2 - 0.05, 0, 3.91, h, 3.91, rock ? 0x51534d : heart);
    block(0, -0.074, 0, 4, 0.146, 4, rock ? stone(3) : oak);
    if (detail) {
      const layers = Math.max(1, Math.ceil(h / 0.36));
      for (let i = 0; i < layers; i++)
        for (const side of [-1, 1]) {
          const y = -0.12 - ((i + 0.5) * h) / layers;
          if (rock) {
            for (let j = 0; j < 5; j++) {
              const t = -1.6 + j * 0.8;
              block(
                t,
                y,
                1.94 * side,
                0.78,
                h / layers - 0.022,
                0.15,
                stone(i + j),
              );
              block(
                1.94 * side,
                y,
                t,
                0.15,
                h / layers - 0.022,
                0.78,
                stone(i + j + 1),
              );
            }
          } else {
            block(0, y, 1.95 * side, 3.95, h / layers - 0.024, 0.13, wood(i));
            block(
              1.95 * side,
              y,
              0,
              0.13,
              h / layers - 0.024,
              3.95,
              wood(i + 1),
            );
          }
        }
      if (!rock)
        for (const a of [-1, 1])
          for (const b of [-1, 1])
            post(a * 1.91, b * 1.91, -h - 0.16, h + 0.13, 0.26);
    }
  } else if (k === "floor") {
    const n = detail ? (rock ? 5 : 12) : 1;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < (rock ? n : 1); j++)
        block(
          ((i + 0.5) * 4) / n - 2,
          0.022,
          rock ? ((j + 0.5) * 4) / n - 2 : 0,
          4 / n - 0.017,
          0.048,
          rock ? 4 / n - 0.017 : 3.98,
          rock ? stone(i + j) : wood(i),
        );
    if (detail && !rock)
      for (let i = 0; i < n; i++)
        for (const z of [-1.72, 1.72])
          block(((i + 0.5) * 4) / n - 2, 0.047, z, 0.034, 0.01, 0.034, iron);
  } else if (wall(k)) {
    const fill = (x: number, y: number, w: number, h: number) => {
      const rows = detail ? Math.ceil(h / (rock ? 0.37 : 0.25)) : 1;
      block(x, y + h / 2, 2, w, h, 0.14, rock ? 0x464843 : heart);
      for (let i = 0; i < rows; i++) {
        let l = x - w / 2;
        const end = x + w / 2;
        while (l < end - 0.03) {
          const width =
            detail && rock
              ? Math.min(end - l, l === x - w / 2 && i % 2 ? 0.44 : 0.91)
              : end - l;
          block(
            l + width / 2,
            y + ((i + 0.5) * h) / rows,
            2,
            width - 0.017,
            h / rows - 0.016,
            rock ? 0.26 : 0.182,
            rock ? stone(i + Math.round(l + 2)) : wood(i),
          );
          l += width;
        }
      }
    };
    if (k === "wall") fill(0, 0, 3.86, 2.88);
    else {
      for (const side of [-1, 1]) {
        fill(side * 1.43, 0, 1.05, 2.88);
        post(side * 0.893, 2, 0, 2.43, 0.17);
      }
      fill(0, 2.4, 1.86, 0.48);
      board(0, 2.39, 2, 2.24, 0.19, 0.38, oak);
      if (k === "window") {
        fill(0, 0, 1.82, 1.05);
        block(0, 1.08, 2, 2, 0.15, 0.41, pine);
        for (const x of [-0.42, 0, 0.42])
          block(x, 1.7, 2, 0.046, 1.2, 0.09, heart);
        block(0, 1.75, 2, 1.65, 0.052, 0.09, heart);
        if (detail)
          for (const s of [-1, 1]) {
            for (let i = 0; i < 4; i++)
              block(
                s * (1.09 + i * 0.19),
                1.71,
                2.18,
                0.18,
                1.24,
                0.09,
                0x365957,
              );
            for (const y of [1.29, 2.1])
              block(s * 1.37, y, 2.24, 0.79, 0.073, 0.06, ochre);
          }
      } else if (!q.open) {
        for (let i = 0; i < 8; i++)
          block((i - 3.5) * 0.208, 1.16, 2, 0.203, 2.3, 0.14, wood(i + 1));
        for (const y of [0.35, 1.95]) block(0, y, 2, 1.65, 0.139, 0.199, iron);
        for (const side of [-1, 1]) {
          const z = 2 + side * 0.112;
          rod([-0.72, 0.46, z], [0.68, 1.86, z], 0.081, beam, 0.081, 4);
          block(0.56, 1.08, z, 0.14, 0.24, 0.14, gold);
        }
      } else {
        for (let i = 0; i < 6; i++)
          block(-1.38 + i * 0.16, 1.15, 2.26, 0.15, 2.25, 0.12, wood(i));
        for (const y of [0.36, 1.97])
          block(-0.98, y, 2.32, 1, 0.13, 0.09, iron);
      }
    }
    for (const s of [-1, 1]) {
      post(s * 1.9, 2, 0, 3, 0.233);
      if (detail) {
        rod([s * 1.85, 2.26, 2.17], [s * 1.24, 2.86, 2.17], 0.11, oak, 0.11, 4);
        block(s * 1.9, 2.83, 2.19, 0.084, 0.085, 0.054, gold);
      }
    }
    block(0, 2.93, 2, 4.09, 0.21, 0.33, beam);
  } else if (k === "roof") {
    for (const s of [-1, 1]) {
      const apex: V = [0, 4.7, 2 * s];
      tri([-2, 3, 2 * s], [2, 3, 2 * s], apex, oak);
      if (detail)
        for (let i = -5; i <= 5; i++) {
          const h = 1.65 - Math.abs(i) * 0.27;
          block(i * 0.326, 3 + h / 2, 2.028 * s, 0.31, h, 0.085, wood(i + 5));
        }
      rod([0, 4.7, 2 * s], [0, 2.96, 2 * s], 0.11, heart, 0.11, 5);
      for (const a of [-1, 1])
        rod(
          [a * 2.35, 2.73, s * 2.29],
          [-a * 0.4, 5.08, s * 2.29],
          0.14,
          beam,
          0.11,
          5,
        );
      if (detail) {
        shape(
          [
            [0, 3.39, 2.11 * s, 0.14, 0.08],
            [0, 3.64, 2.11 * s, 0.34, 0.08],
            [0, 3.98, 2.11 * s, 0.02, 0.08],
          ],
          gold,
          4,
        );
        block(0, 3.69, 2.175 * s, 0.09, 0.22, 0.07, heart);
      }
      const courses = detail ? 7 : 1,
        n = detail ? (rock ? 8 : 12) : 1;
      for (let i = 0; i < courses; i++) {
        const a = i / courses,
          b = (i + 1) / courses;
        for (let j = 0; j < n; j++) {
          const x0 = s * a * 2.39,
            x1 = s * b * 2.39,
            y0 = 4.83 - 2.06 * a,
            y1 = 4.83 - 2.06 * b + 0.04 * ((i + j) % 3) - 0.045,
            z0 = -2.3 + (j * 4.6) / n,
            z1 = z0 + 4.6 / n,
            tone = rock ? slate[(i + j * 3) % 4] : straw[(i + 3 * j) % 5];
          const p: V = [x0, y0, z0],
            r: V = [x1, y1, z0],
            t: V = [x1, y1, z1],
            u: V = [x0, y0, z1];
          tri(p, r, t, tone);
          tri(p, t, u, tone);
          const bottom: V = [x1, y1 - 0.19, z0],
            other: V = [x1, y1 - 0.19, z1];
          tri(r, t, bottom, rock ? iron : ochre);
          tri(t, bottom, other, rock ? iron : ochre);
        }
      }
      tri([0, 4.65, -2.31], [0, 4.65, 2.31], [s * 2.39, 2.58, -2.31], heart);
      tri(
        [s * 2.39, 2.58, -2.31],
        [0, 4.65, 2.31],
        [s * 2.39, 2.58, 2.31],
        heart,
      );
    }
    rod([0, 4.86, -2.56], [0, 4.86, 2.56], 0.16, oak, 0.16, 7);
  } else if (k === "stairs") {
    for (let i = 0; i < 7; i++) {
      block(
        0,
        (-(i + 0.5) * drop) / 7 - 0.05,
        2 + ((i + 0.5) * 2) / 7,
        1.9,
        0.13 + drop / 7,
        0.307,
        rock ? stone(i) : wood(i),
      );
    }
    for (const s of [-1, 1])
      rod([s * 0.8, -0.19, 2], [s * 0.8, -drop - 0.19, 4], 0.13, beam, 0.13, 4);
  } else if (k === "fence") {
    if (rock) {
      block(0, 0.39, 0, 2, 1.19, 0.23, 0x50534f);
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 3; j++)
          block(
            (j - 1) * 0.66,
            0.08 + i * 0.285,
            0,
            0.647,
            0.27,
            0.3,
            stone(i + j),
          );
    } else {
      for (const y of [0.39, 0.94]) block(0, y, 0, 2, 0.164, 0.124, oak);
      rod([-0.89, 0.38, 0.07], [0.89, 0.94, 0.07], 0.063, pine, 0.063, 4);
    }
    for (let x of [-0.9, 0.9]) post(x, 0, -0.44, 1.74, 0.19);
  } else if (k === "chest") {
    for (let i = 0; i < 4; i++)
      block(0, 0.12 + i * 0.14, 0, 1.24, 0.13, 0.76, wood(i));
    block(0, 0.68, 0, 1.31, 0.18, 0.83, oak);
    for (const x of [-0.47, 0.47])
      block(x, 0.437, 0, 0.092, 0.742, 0.851, iron);
    block(0, 0.57, 0.45, 0.21, 0.24, 0.082, gold);
    block(0, 0.57, 0.494, 0.05, 0.11, 0.015, heart);
  } else if (k === "bed") {
    for (const x of [-0.53, 0.53])
      for (const z of [-0.85, 0.85]) post(x, z, -0.11, z < 0 ? 1 : 0.64, 0.123);
    block(0, 0.29, 0, 1.24, 0.24, 1.93, oak);
    block(0, 0.48, 0, 1.12, 0.18, 1.87, flax);
    block(0, 0.59, 0.28, 1.155, 0.112, 1.36, 0x8c3932);
    for (const z of [0.68, 0.76, -0.22])
      block(0, 0.65, z, 1.162, 0.018, 0.036, gold);
    block(0, 0.635, -0.69, 0.86, 0.16, 0.359, 0xffe6bb);
  } else if (k === "plot" || k === "glass") {
    if (k === "glass") {
      for (const x of [-0.89, 0.89]) {
        for (const z of [-0.89, 0.89]) {
          post(x, z, 0, 1.21, 0.067);
          rod([x, 1.2, z], [0, 1.8, z], 0.05, pine);
        }
        for (const z of [-0.86, 0, 0.86]) {
          const a: V = [x, 1.16, z],
            b: V = [0, 1.77, z],
            c: V = [0, 1.77, z + 0.16],
            d: V = [x, 1.16, z + 0.16];
          tri(a, b, c, 0x83bac1);
          tri(a, c, d, 0x8dbdc7);
        }
        block(x, 1.18, 0, 0.09, 0.08, 1.9, oak);
      }
      block(0, 1.81, 0, 0.11, 0.08, 2, oak);
    }

    for (let i = -1; i < 2; i++)
      block(i * 0.56, 0.03, 0, 0.51, 0.28, 1.7, 0x51331f);
    for (const s of [-1, 1]) {
      block(0, 0.04, s * 0.9, 1.9, 0.45, 0.11, oak);
      block(s * 0.9, 0.04, 0, 0.11, 0.45, 1.72, pine);
    }
    if (q.crop) {
      const t = grow(q, now),
        h = 0.14 + Math.floor(t * 4) * 0.154;
      if (!detail) {
        const color = q.crop === "fiber" ? 0xbaaf56 : 0x699736;
        for (const z of [-0.54, 0, 0.54]) {
          tri(
            [-0.83, 0.14, z],
            [0.83, 0.14, z],
            [0, 0.32 + h, z + 0.21],
            color,
          );
          tri(
            [-0.81, 0.29 + h, z],
            [0.81, 0.29 + h, z],
            [0, 0.12, z + 0.2],
            color,
          );
        }
        return finish();
      }
      for (const x of [-0.56, 0, 0.56])
        for (const z of [-0.55, 0, 0.55]) {
          if (q.crop === "cap" || q.crop === "morel") {
            const y = 0.18 + 0.4 * h;
            rod([x, 0.11, z], [x, y, z], 0.05, flax, 0.04, 5);
            shape(
              [
                [x, y, z, 0.17, 0.17],
                [x, y + 0.06, z, 0.15, 0.15],
                [x, y + (q.crop === "cap" ? 0.13 : 0.32), z, 0.02, 0.02],
              ],
              q.crop === "cap" ? 0xa43e20 : 0xe9a33b,
              6,
            );
            continue;
          }
          rod([x, 0.11, z], [x, 0.16 + h, z], 0.036, 0x688034, 0.017, 4);
          for (let j = 0; j < 5; j++) {
            const a = j * 2.36 + x * 2 + z,
              b = 0.19 + 0.12 * h;
            const end: V = [
              x + Math.cos(a) * b,
              0.13 + 0.75 * h + 0.055 * j,
              z + Math.sin(a) * b,
            ];
            tri(
              [x, 0.15 + h * 0.28, z],
              [x + 0.11 * Math.sin(a), 0.21 + h * 0.56, z - 0.12 * Math.cos(a)],
              end,
              q.crop === "fiber" ? 0xbaaf56 : 0x699736,
            );
            if (t >= 1 && j % 2)
              shape(
                [
                  [end[0], end[1] - 0.08, end[2], 0.023, 0.023],
                  [end[0], end[1], end[2], 0.081, 0.081],
                  [end[0], end[1] + 0.09, end[2], 0.017, 0.017],
                ],
                q.crop === "moonleaf"
                  ? 0xa898ff
                  : q.crop === "iris"
                    ? 0x7046dd
                    : q.crop === "poppy"
                      ? 0xe44621
                      : q.crop === "holly"
                        ? 0x69adc2
                        : q.crop === "frostleaf"
                          ? 0xf6b519
                          : q.crop === "berry"
                            ? 0xb22d36
                            : q.crop === "leaf"
                              ? 0xae8ee0
                              : flax,
                5,
              );
          }
        }
    }
  }
  return finish();
}
const ochre = 0x89612e;
function positioned(q: Piece, detail: boolean, now: number) {
  const g = structure(q, detail, now);
  g.applyMatrix4(
    new T.Matrix4()
      .makeRotationY((q.dir * Math.PI) / 2)
      .setPosition(q.x, q.y, q.z),
  );
  return g;
}
export function settlementView(
  scene: T.Scene,
  ground: T.Texture,
  life: Survival,
) {
  const group = new T.Group();
  scene.add(group);
  const ember = new T.Vector4();
  const cutaway = { value: 0 },
    focus = new T.Vector3(),
    mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.ember = { value: ember };
    shader.uniforms.cutaway = cutaway;
    shader.uniforms.grain = { value: ground };
    shader.uniforms.focus = { value: focus };
    shader.vertexShader =
      "varying vec3 surfacePoint;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nsurfacePoint=position;",
      );
    shader.fragmentShader =
      "varying vec3 surfacePoint; uniform sampler2D grain;uniform vec4 ember; uniform float cutaway; uniform vec3 focus;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
    vec3 path=focus-cameraPosition;
    float t=clamp(dot(surfacePoint-cameraPosition,path)/max(.001,dot(path,path)),0.,1.);
    float d=distance(surfacePoint,cameraPosition+t*path);
    if(cutaway>.5&&length(surfacePoint.xz-focus.xz)<5.5){
     vec2 eye=cameraPosition.xz-focus.xz;
     float front=dot(surfacePoint.xz-focus.xz,normalize(eye));
     if(surfacePoint.y>focus.y+1.79 || (front>.34&&surfacePoint.y>focus.y-.96&&d<3.25))discard;
    }
    if(t<.97&&d<1.38&&smoothstep(.76,1.38,d)<fract(dot(gl_FragCoord.xy,vec2(.75488,.56984))))discard;
    vec2 uv=vec2(surfacePoint.x+.63*surfacePoint.z,surfacePoint.y+.29*surfacePoint.x+.57*surfacePoint.z);
    float grainValue=texture2D(grain,uv*.56).g;
    float fine=texture2D(grain,uv*2.6).r;
    diffuseColor.rgb*=clamp(.53+.7*grainValue+.36*fine,.58,1.38);
    vec3 glow=surfacePoint-ember.xyz;
    totalEmissiveRadiance+=vec3(.52,.18,.039)*ember.w/(1.+dot(glow,glow)*1.5);
   `,
      );
  };
  const batches = new Map<string, { mesh: T.Mesh; signature: string }>();
  // Retain CPU geometry only for pieces in active tiles. Reopening a door
  // or changing one crop shouldn't regenerate every plank in that tile.
  const source = new Map<
    Piece,
    { state: string; geometry: T.BufferGeometry }
  >();
  let dirty = true,
    last = "",
    next = 0;
  function update(
    p: Position,
    hidden: boolean,
    design = false,
    now = Date.now(),
  ) {
    group.visible = !hidden;
    focus.set(p.x, p.y + (design ? -3 : 1.04), p.z);
    if (hidden) return;
    let dist = 256;
    ember.w = 0;
    const neighbours = local(life.home, p.x, p.z);
    for (const q of neighbours) {
      if (
        q.kind !== "fire" &&
        q.kind !== "lamp" &&
        q.kind !== "sconce" &&
        q.kind !== "hearth" &&
        q.kind !== "forge"
      )
        continue;
      const d = (q.x - p.x) ** 2 + (q.z - p.z) ** 2;
      if (d < dist) {
        dist = d;
        ember.set(q.x, q.y + 1, q.z, 1.1 + 0.11 * Math.sin(now * 0.007));
      }
    }
    cutaway.value =
      !design &&
      neighbours.some(
        (q) =>
          q.kind === "foundation" &&
          Math.abs(q.x - p.x) < 2.06 &&
          Math.abs(q.z - p.z) < 2.06,
      )
        ? 1
        : 0;
    const cell = Math.floor(p.x / 8) + "," + Math.floor(p.z / 8) + "/" + design;
    if (!dirty && last === cell && next > now) return;
    next = now + 2000;
    last = cell;
    dirty = false;
    const tiles = new Map<string, Piece[]>();
    for (const q of life.home?.pieces ?? []) {
      if (Math.hypot(q.x - p.x, q.z - p.z) > 105) continue;
      if (design && q.kind === "roof") continue;
      const k = Math.floor(q.x / 16) + "," + Math.floor(q.z / 16);
      let list = tiles.get(k);
      if (!list) tiles.set(k, (list = []));
      list.push(q);
    }
    for (const [k, b] of batches)
      if (!tiles.has(k)) {
        group.remove(b.mesh);
        b.mesh.geometry.dispose();
        batches.delete(k);
      }
    const active = new Set<Piece>();
    let distantUpdated = false;
    for (const [k, list] of tiles) {
      for (const q of list) active.add(q);
      const detail = list.some((q) => Math.hypot(p.x - q.x, p.z - q.z) < 46);
      const states = list.map(
        (q) =>
          (detail ? "near" : "far") +
          (q.fitted ? 2 : q.open ? 1 : 0) +
          (q.animal ?? "") +
          (q.shown ?? "") +
          (q.kind === "display" || q.kind === "trophy"
            ? Object.keys(q.store ?? {}).join(",")
            : q.kind === "orchard"
              ? Math.min(4, Math.floor((now - (q.since ?? 0)) / 60000))
              : "") +
          (q.crop ?? "") +
          Math.floor(grow(q, now) * 4),
      );
      const signature = list.map((q, i) => q.id + "/" + states[i]).join(",");
      const old = batches.get(k);
      if (old?.signature === signature) continue;
      // Stagger streaming work outside interaction range. Existing meshes
      // remain visible until replaced, including at the detail transition.
      if (!design && !list.some((q) => Math.hypot(p.x - q.x, p.z - q.z) < 15)) {
        if (distantUpdated) {
          dirty = true;
          continue;
        }
        distantUpdated = true;
      }
      const parts = list.map((q, i) => {
        const cached = source.get(q);
        if (cached?.state === states[i]) return cached.geometry;
        cached?.geometry.dispose();
        const geometry = positioned(q, detail, now);
        source.set(q, { state: states[i], geometry });
        return geometry;
      });
      const geometry = mergeGeometries(parts);
      if (old) {
        group.remove(old.mesh);
        old.mesh.geometry.dispose();
      }
      const mesh = new T.Mesh(geometry, mat);
      mesh.castShadow = detail;
      mesh.receiveShadow = true;
      group.add(mesh);
      batches.set(k, { mesh, signature });
    }
    for (const [q, entry] of source)
      if (!active.has(q)) {
        entry.geometry.dispose();
        source.delete(q);
      }
  }
  const ghost = new T.Mesh(
    new T.BufferGeometry(),
    new T.MeshLambertMaterial({
      side: T.DoubleSide,
      transparent: true,
      opacity: 0.78,
      depthWrite: true,
      depthTest: true,
    }),
  );
  ghost.material.emissive.set(0x22423a);
  const outline = new T.LineSegments(
    new T.BufferGeometry(),
    new T.LineBasicMaterial({
      transparent: true,
      opacity: 0.76,
      depthTest: false,
      depthWrite: false,
    }),
  );
  outline.renderOrder = 81;
  ghost.add(outline);
  ghost.visible = false;
  ghost.renderOrder = 80;
  scene.add(ghost);
  function preview(q?: Piece, error = false) {
    ghost.visible = !!q;
    ghost.geometry.dispose();
    outline.geometry.dispose();
    if (q) {
      ghost.geometry = positioned(q, true, Date.now());
      ghost.material.color.set(error ? 0xef7058 : 0x7fe6ba);
      outline.geometry = new T.EdgesGeometry(ghost.geometry, 32);
      outline.material.color.set(error ? 0xffba98 : 0xc9ffea);
    }
  }
  return {
    group,
    update,
    preview,
    refresh() {
      dirty = true;
    },
  };
}
