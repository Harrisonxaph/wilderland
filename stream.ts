import * as T from "three";
import {
  biomes,
  size,
  windowKeys,
  type World,
  type NodeData,
} from "./world.ts";
export function stream(scene: T.Scene, world: World, map: T.Texture) {
  const material = new T.MeshLambertMaterial({ vertexColors: true, map });
  const tiles = new Map<
    string,
    { mesh: T.Mesh; water: T.Box3; nodes: NodeData[] }
  >();
  // Use one extra ring of resource data to shade both sides of tile seams.
  const neighborhood = new Map<string, NodeData[]>();
  function resources(i: number, j: number) {
    const key = i + "," + j;
    if (!neighborhood.has(key)) neighborhood.set(key, world.populate(i, j));
    return neighborhood.get(key)!;
  }
  function shade(a: number, b: number) {
    const ao = new Float32Array(625).fill(1);
    for (let i = a - 1; i <= a + 1; i++)
      for (let j = b - 1; j <= b + 1; j++) {
        for (const node of resources(i, j)) {
          const radius = node.tree ? 2.45 * node.s + 1.6 : node.s + 1.35;
          const u = (node.x - size * a) / 2,
            v = (node.z - size * b) / 2;
          for (
            let l = Math.max(0, Math.ceil(v - radius / 2));
            l <= Math.min(24, v + radius / 2);
            l++
          )
            for (
              let k = Math.max(0, Math.ceil(u - radius / 2));
              k <= Math.min(24, u + radius / 2);
              k++
            ) {
              const t = Math.max(
                0,
                1 - (4 * ((k - u) ** 2 + (l - v) ** 2)) / (radius * radius),
              );
              const id = k + 25 * l;
              ao[id] = Math.max(
                0.32,
                ao[id] * (1 - t * t * (node.tree ? 0.55 : 0.49)),
              );
            }
        }
      }
    return ao;
  }
  const contact = { value: new T.Vector3() };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.contact = contact;
    shader.vertexShader =
      "varying vec3 landPoint;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
    landPoint=(modelMatrix*vec4(position,1.)).xyz;`,
      );
    shader.fragmentShader =
      "varying vec3 landPoint; uniform vec3 contact;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
    vec3 dp=landPoint-contact;
    float shadow=1.-smoothstep(0.,.48,dot(dp.xz,dp.xz)+.41*dp.y*dp.y);
    float wet=1.-smoothstep(.0,.35,landPoint.y);
    float grain=texture2D(map, vMapUv*3.).r;
    diffuseColor.rgb*=mix(vec3(1.),vec3(.39,.42,.5),shadow)*(.72+grain*.38)*(1.-wet*.29);`,
      );
  };
  let current = "";
  function load(x: number, z: number) {
    const id = Math.floor(x / size) + "," + Math.floor(z / size);
    if (current === id) return;
    current = id;
    const wanted = windowKeys(x, z);
    for (const key of neighborhood.keys()) {
      const [a, b] = key.split(",").map(Number);
      if (
        Math.abs(a - Math.floor(x / size)) > 4 ||
        Math.abs(b - Math.floor(z / size)) > 4
      )
        neighborhood.delete(key);
    }
    for (const [key, tile] of tiles)
      if (!wanted.has(key)) {
        scene.remove(tile.mesh);
        tile.mesh.geometry.dispose();
        tiles.delete(key);
      }
    for (const [key, [a, b]] of wanted)
      if (!tiles.has(key)) {
        const g = new T.PlaneGeometry(size, size, 24, 24).rotateX(-Math.PI / 2),
          p = g.attributes.position,
          n = g.attributes.normal,
          c = [];
        const water = new T.Box3(),
          point = new T.Vector3();
        const occlusion = shade(a, b);
        // Each grid height is needed at up to five vertices.
        const heights = new Float64Array(27 * 27);
        for (let i = 0; i < heights.length; i++)
          heights[i] = world.height(
            a * size + 2 * ((i % 27) - 1),
            b * size + 2 * (Math.floor(i / 27) - 1),
          );
        const normal = new T.Vector3(),
          color = new T.Color(),
          blend = new T.Color();
        for (let i = 0; i < p.count; i++) {
          const u = (a + 0.5) * size + p.getX(i),
            v = (b + 0.5) * size + p.getZ(i),
            id = (i % 25) + 1 + (1 + Math.floor(i / 25)) * 27,
            h = heights[id];
          p.setY(i, h);
          if (h <= 0) water.expandByPoint(point.set(u, 0, v));
          normal
            .set(
              heights[id - 1] - heights[id + 1],
              4,
              heights[id - 27] - heights[id + 27],
            )
            .normalize();
          n.setXYZ(i, normal.x, normal.y, normal.z);
          const smooth = T.MathUtils.smoothstep;
          const coat = (value: number, amount: number) =>
            color.lerp(blend.set(value), amount);
          const jitter = world.noise(u * 0.18, v * 0.18);
          color.set(biomes.Meadows.land);
          coat(
            biomes.Woodland.land,
            smooth(world.noise(u / 54 + 5, v / 54 + 17), 0.32, 0.62) *
              smooth(Math.hypot(u, v), 8, 20),
          );
          coat(biomes.Coastlands.land, 1 - smooth(h, 0.9, 3.3));
          coat(
            biomes.Marshlands.land,
            smooth(world.noise(u / 60 + 9, v / 60), 0.39, 0.61) *
              (1 - smooth(h, 0.6, 3.2)) *
              smooth(h, -1, 0),
          );
          coat(
            biomes.Mountains.land,
            Math.max(smooth(h, 12, 20), 1 - smooth(normal.y, 0.62, 0.85)),
          );
          coat(
            0xfaf8f1,
            smooth(h + jitter * 5, 25, 32) * smooth(normal.y, 0.48, 0.87),
          );
          const meadow = world.noise(u * 0.055, v * 0.055);
          color.multiplyScalar((0.69 + jitter * 0.56) * occlusion[i]);
          if (h > 1 && h < 19) {
            color.r *= 0.76 + 0.59 * meadow;
            color.g *= 0.94 + 0.16 * meadow;
            color.b *= 1.22 - 0.38 * meadow;
          }
          c.push(color.r, color.g, color.b);
        }
        g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
        const mesh = new T.Mesh(g, material);
        mesh.receiveShadow = true;
        mesh.position.set((a + 0.5) * size, 0, (b + 0.5) * size);
        scene.add(mesh);
        tiles.set(key, {
          mesh,
          water: water.expandByScalar(2),
          nodes: resources(a, b),
        });
      }
    return Array.from(tiles.values()).flatMap((t) => t.nodes);
  }
  const view = new T.Frustum(),
    vp = new T.Matrix4();
  function seesWater(camera: T.PerspectiveCamera) {
    camera.updateMatrixWorld();
    view.setFromProjectionMatrix(
      vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    );
    for (const tile of tiles.values())
      if (!tile.water.isEmpty() && view.intersectsBox(tile.water)) return true;
    return false;
  }
  return { load, tiles, seesWater, contact };
}
