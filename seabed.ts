import { place } from "./traces.ts";
import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { coverBatch } from "./cover.ts";
import type { World } from "./world.ts";

// Build a single current-swept rosette. Lateral leaves use the same bend
// as their parent blades so the stems stay anchored during the animation.
function ribbonGrass() {
  const pos: number[] = [],
    col: number[] = [];
  for (let n = 0; n < 7; n++) {
    const a = 2.4 * n,
      height = 0.76 + 0.24 * Math.cos(n * 4);
    function put(t: number, s: number, leaf = false) {
      const offset = 0.08 + 0.32 * t * t + 0.115 * Math.sin(t * 7 + n) * t;
      const w = leaf ? s * 0.21 : s * 0.061 * (1 - t * t);
      pos.push(
        Math.sin(a) * offset + w * Math.cos(a),
        t * height,
        Math.cos(a) * offset - w * Math.sin(a),
      );
      const l = 0.34 + 0.72 * t + (leaf ? 0.23 : 0);
      col.push(l * (0.52 + t * 0.53), l, l * 0.71);
    }
    for (let i = 0; i < 4; i++) {
      const lo = i / 4,
        hi = lo + 0.25;
      put(lo, -1);
      put(lo, 1);
      put(hi, 1);
      if (i < 3) {
        put(lo, -1);
        put(hi, 1);
        put(hi, -1);
        const s = (n + i) % 2 ? 1 : -1;
        put(lo, 0);
        put(hi, s, true);
        put(hi - 0.09, s);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

export function outcrop() {
  const pieces = [];
  for (let i = 0; i < 3; i++) {
    const g = i ? new T.OctahedronGeometry() : new T.IcosahedronGeometry();
    const p = g.attributes.position,
      c = [];
    for (let j = 0; j < p.count; j++) {
      const x = p.getX(j),
        y = p.getY(j),
        z = p.getZ(j);
      const k = 0.95 + 0.2 * Math.cos(x * 7 + y * 13 + z * 4 + i);
      const shade = (0.73 + 0.54 * y + 0.13 * i) * k;
      c.push(shade, shade, shade * (1 - 0.12 * y));
      p.setXYZ(j, x * k + 0.18 * y, Math.min(0.66, y) * k, z * k);
    }
    g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    if (i)
      g.scale(0.51, 0.68, 0.61)
        .rotateY(i * 2)
        .translate(i === 1 ? 0.79 : -0.51, 0, i === 1 ? 0.31 : -0.86);
    pieces.push(g);
  }
  return mergeGeometries(pieces);
}

export function shoals(scene: T.Scene, world: World, time: { value: number }) {
  const leaves = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });
  leaves.onBeforeCompile = (shader) => {
    shader.uniforms.seconds = time;
    shader.vertexShader =
      "uniform float seconds;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
      transformed.x+=.26*position.y*position.y*sin(seconds*1.23+instanceMatrix[3].x+position.y*4.);
    `,
      );
  };
  const weeds = new T.InstancedMesh(ribbonGrass(), leaves, 625);
  const stones = new T.InstancedMesh(
    outcrop(),
    new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }),
    625,
  );
  const vegetation = coverBatch(weeds, 0.26),
    gravel = coverBatch(stones);
  scene.add(weeds, stones);
  const pixels = new Uint8Array(128 * 128);
  const shade = new T.DataTexture(pixels, 128, 128, T.RedFormat);
  shade.magFilter = shade.minFilter = T.LinearFilter;
  const origin = new T.Vector2();
  // Local contact shading also works through shallow, transparent water.
  function shadow(x: number, z: number, r: number) {
    const u = (x - origin.x) * 2 - 0.5,
      v = (z - origin.y) * 2 - 0.5;
    const spread = 2 * r + 0.86;
    for (let j = Math.ceil(v - spread); j <= v + spread; j++)
      for (let i = Math.ceil(u - spread); i <= u + spread; i++) {
        const d = Math.max(
          0,
          1 - ((u - i) ** 2 + (v - j) ** 2) / (spread * spread),
        );
        pixels[128 * j + i] = Math.max(
          pixels[128 * j + i],
          Math.round(d * d * 240),
        );
      }
  }
  let cell = "";
  function update(
    p: T.Vector3,
    visible: boolean,
    under: boolean,
    view: T.Frustum,
  ) {
    weeds.visible = stones.visible = visible;
    if (!visible) return;
    const cx = Math.round(p.x / 4),
      cz = Math.round(p.z / 4);
    const key = cx + "," + cz + "," + under;
    if (key !== cell) {
      cell = key;
      origin.set(cx * 4 - 32, cz * 4 - 32);
      pixels.fill(0);
      const plants: number[][] = [],
        rocks: number[][] = [];
      const span = under ? 12 : 6;
      for (let i = 2 * cx - span; i <= 2 * cx + span; i++)
        for (let j = 2 * cz - span; j <= 2 * cz + span; j++) {
          const x = 2 * (i + world.hash(i, j)),
            z = 2 * (j + world.hash(j + 23, i));
          const y = world.floorAt(x, z);
          if (y > -0.19 || (!under && y < -2.35)) continue;
          if (world.history.clear(x, z)) continue;
          const k = world.hash(i - 16, j + 3),
            rock = k < 0.28;
          const meadow = world.noise(x / 6, z / 6);
          if (!rock && meadow < 0.39) continue;
          const r = rock ? 0.11 + 6.84 * k * k : 0.54 + k * 0.73;
          const size = rock
            ? Math.min(r * 0.8, -y * 0.81)
            : Math.min(-y * 0.84, r * (0.79 + 0.86 * meadow));
          const tint = rock
            ? meadow > 0.55
              ? 0x94826d
              : 0x70858b
            : k > 0.69
              ? 0x98b83b
              : 0x428052;
          (rock ? rocks : plants).push([
            x,
            y - 0.035,
            z,
            r,
            size,
            r * 0.79,
            71 * k,
            tint,
          ]);
          shadow(x, z, rock ? r * 1.46 : r * 0.84);
        }
      if (under)
        for (const site of world.history.nearby(4 * cx, 4 * cz, 24)) {
          if (!site.piers) continue;
          for (const pier of site.piers) {
            const q = place(site, pier.x, pier.z);
            shadow(q.x, q.z, pier.r + 0.55);
          }
        }
      vegetation.rebuild(plants);
      gravel.rebuild(rocks);
      shade.needsUpdate = true;
    }
    vegetation.select(view);
    gravel.select(view);
  }
  return {
    update,
    weeds,
    stones,
    shade,
    origin,
    get loaded() {
      return vegetation.total + gravel.total;
    },
  };
}
