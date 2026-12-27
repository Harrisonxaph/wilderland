import * as T from "three";
import { size, type World } from "./world.ts";

// The 7x7 terrain window has 2 m edges. Outside it, stitch each six edge
// segments to one 12 m quad. Only the far skyline receives extra relief.
const step = 12,
  inner = 3.5 * size,
  outer = 480;
const width = (2 * outer) / step + 1;
function layout() {
  const coords: number[] = [],
    indices: number[] = [];
  const id = new Map<number, number>();
  function point(x: number, z: number) {
    const key = x * 1024 + z;
    const prev = id.get(key);
    if (prev !== undefined) return prev;
    const i = coords.length / 2;
    coords.push(x, z);
    id.set(key, i);
    return i;
  }
  for (let z = -outer; z < outer; z += step)
    for (let x = -outer; x < outer; x += step) {
      if (x >= -inner && x < inner && z >= -inner && z < inner) continue;
      // Order the boundary edge first, with the opposite corner as fan root.
      const corners: [number, number][] = [
        [x, z],
        [x, z + step],
        [x + step, z + step],
        [x + step, z],
      ];
      const side = corners.findIndex(([a, b], i) => {
        const [c, d] = corners[(i + 1) % 4];
        return (
          Math.max(Math.abs(a), Math.abs(b), Math.abs(c), Math.abs(d)) === inner
        );
      });
      if (side < 0) {
        const [a, b, c, d] = corners.map(([u, v]) => point(u, v));
        indices.push(a, b, d, b, c, d);
      } else {
        const [a, b] = corners[side],
          [c, d] = corners[(side + 1) % 4];
        const e = point(...corners[(side + 2) % 4]);
        const f = point(...corners[(side + 3) % 4]);
        let prev = point(a, b);
        for (let i = 1; i <= 6; i++) {
          const next = point(a + (i * (c - a)) / 6, b + (i * (d - b)) / 6);
          indices.push(prev, next, f);
          prev = next;
        }
        indices.push(prev, e, f);
      }
    }
  const landCount = coords.length / 2;
  // Continue the sea surface behind the animated water, only outside its rim.
  for (let i = 0; i < 4; i++) {
    const j = coords.length / 2;
    for (const [x, z] of [
      [-inner, -inner],
      [inner, -inner],
      [outer, -outer],
      [-outer, -outer],
    ]) {
      const a = [x, -z, -x, z];
      coords.push(a[i], a[(i + 3) % 4]);
    }
    indices.push(j, j + 1, j + 2, j, j + 2, j + 3);
  }
  return { coords, indices, landCount };
}

export function distantTerrain(world: World, stone: T.Texture) {
  const { coords, indices, landCount } = layout();
  const g = new T.BufferGeometry();
  const pos = new T.Float32BufferAttribute(
    new Float32Array((coords.length / 2) * 3),
    3,
  ).setUsage(T.DynamicDrawUsage);
  const relief = new T.Float32BufferAttribute(
    new Float32Array(pos.count),
    1,
  ).setUsage(T.DynamicDrawUsage);
  g.setAttribute("position", pos);
  g.setAttribute("peak", relief);
  g.setIndex(indices);
  const observer = { value: new T.Vector2() };
  const material = new T.MeshLambertMaterial({ flatShading: true });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.observer = observer;
    shader.uniforms.stoneMap = { value: stone };
    const varyings =
      "varying vec3 ridgeUV; varying float ridgeHeight,sea,rangeFade;\n";
    shader.vertexShader =
      varyings +
      "attribute float peak; uniform vec2 observer;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
      #include <begin_vertex>
      vec2 worldXZ=position.xz+modelMatrix[3].xz;
      float r=distance(worldXZ,observer);
      // Even at a corner the near grid ends before the relief begins.
      float lift=smoothstep(273.,342.,r)*(1.-smoothstep(393.,445.,r));
      transformed.y+=max(0.,peak)*lift;
      sea=1.-step(0.,peak);
      rangeFade=smoothstep(399.,445.,r);
      ridgeHeight=transformed.y;
      ridgeUV=vec3(worldXZ.x,transformed.y,worldXZ.y)*.007;
    `,
      );
    shader.fragmentShader =
      varyings +
      "uniform sampler2D stoneMap;\n" +
      shader.fragmentShader
        .replace(
          "#include <normal_fragment_maps>",
          `
        #include <normal_fragment_maps>
        // Triplanar texture projection keeps detail on steep walls.
        vec3 face=normal*mat3(viewMatrix);
        float slope=face.y;
        vec3 weights=face*face;
        weights*=weights;
        weights/=dot(weights,vec3(1.));
        vec2 fleck=texture2D(stoneMap,ridgeUV.zy).rg*weights.x
                  +texture2D(stoneMap,ridgeUV.xz).rg*weights.y
                  +texture2D(stoneMap,ridgeUV.xy).rg*weights.z-.56;
        float snow=smoothstep(26.,44.,ridgeHeight+fleck.x*44.)*smoothstep(.37,.84,slope+fleck.y*.92);
        vec3 rock=mix(vec3(.084,.158,.104),vec3(.069,.1,.152),smoothstep(8.,23.,ridgeHeight));
        diffuseColor.rgb=mix(mix(rock*(1.+fleck.x*.61),vec3(.86,.917,1.)*(1.+fleck.y*.74),snow),vec3(.029,.17,.22),sea);
      `,
        )
        .replace(
          "#include <fog_fragment>",
          `
        float layer=mix(.92,.39,smoothstep(7.,83.,ridgeHeight));
        float haze=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);
        haze*=1.-.32*smoothstep(12.,40.,ridgeHeight);
        float depthHaze=mix(haze,layer,smoothstep(172.,303.,vFogDepth));
        depthHaze=mix(depthHaze,1.,smoothstep(.01,.032,fogDensity)*.91);
        gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,mix(depthHaze,1.,rangeFade));
      `,
        );
  };
  const mesh = new T.Mesh(g, material);
  mesh.frustumCulled = false;
  // Rolling cache for overlapping coarse samples. Width exceeds the maximum
  // grid separation so no two live grid vertices share a slot.
  const length = width * width;
  const keysX = new Float64Array(length).fill(NaN),
    keysZ = new Float64Array(length);
  const heights = new Float32Array(length),
    peaks = new Float32Array(length);
  let cx = Infinity,
    cz = Infinity;
  function follow(x: number, z: number) {
    observer.value.set(x, z);
    const a = size * (Math.floor(x / size) + 0.5),
      b = size * (Math.floor(z / size) + 0.5);
    if (a === cx && b === cz) return false;
    cx = a;
    cz = b;
    mesh.position.set(a, 0, b);
    for (let i = 0; i < pos.count; i++) {
      const dx = coords[2 * i],
        dz = coords[2 * i + 1],
        u = a + dx,
        v = b + dz;
      if (i >= landCount) {
        pos.setXYZ(i, dx, 0, dz);
        relief.setX(i, -1);
      } else if (dx % step || dz % step) {
        pos.setXYZ(i, dx, world.height(u, v), dz);
        relief.setX(i, 0);
      } else {
        const k =
          T.MathUtils.euclideanModulo(u / step, width) +
          width * T.MathUtils.euclideanModulo(v / step, width);
        if (keysX[k] !== u || keysZ[k] !== v) {
          keysX[k] = u;
          keysZ[k] = v;
          heights[k] = world.height(u, v);
          const fold = 1 - Math.abs(2 * world.noise(u / 119, v / 119) - 1);
          const crag =
            1 - Math.abs(2 * world.noise(u / 41 + 3, v / 41 - 12) - 1);
          peaks[k] =
            15 +
            fold * fold * 49 +
            crag * 23 +
            world.noise(u / 21, v / 21) * 15;
        }
        pos.setXYZ(i, dx, heights[k], dz);
        relief.setX(i, peaks[k]);
      }
    }
    pos.needsUpdate = relief.needsUpdate = true;
    return true;
  }
  return { mesh, follow, landCount };
}
