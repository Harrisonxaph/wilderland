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
  let current = "";
  function load(x: number, z: number) {
    const id = Math.floor(x / size) + "," + Math.floor(z / size);
    if (current === id) return;
    current = id;
    const wanted = windowKeys(x, z);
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
        const normal = new T.Vector3(),
          color = new T.Color(),
          blend = new T.Color();
        for (let i = 0; i < p.count; i++) {
          const u = (a + 0.5) * size + p.getX(i),
            v = (b + 0.5) * size + p.getZ(i),
            h = world.height(u, v);
          p.setY(i, h);
          if (h <= 0) water.expandByPoint(point.set(u, 0, v));
          normal
            .set(
              world.height(u - 2, v) - world.height(u + 2, v),
              4,
              world.height(u, v - 2) - world.height(u, v + 2),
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
          color.multiplyScalar(0.72 + jitter * 0.58);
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
          nodes: world.populate(a, b),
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
  return { load, tiles, seesWater };
}
