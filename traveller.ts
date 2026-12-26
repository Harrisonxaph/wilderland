import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { outfit, paint } from "./art.ts";

// Rigid garments share a draw per fabric. Keep the swinging cape independent.
function clothing(body: T.Group) {
  const cloak = outfit(body);
  const groups = new Map<T.Texture, T.BufferGeometry[]>();
  for (const piece of [...body.children]) {
    if (!(piece instanceof T.Mesh) || piece === cloak) continue;
    const texture = piece.material.map;
    const g = piece.geometry.index
      ? piece.geometry.toNonIndexed()
      : piece.geometry;
    piece.updateMatrix();
    g.applyMatrix4(piece.matrix);
    const colors = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3)
      piece.material.color.toArray(colors, i);
    g.setAttribute("color", new T.BufferAttribute(colors, 3));
    if (!groups.has(texture)) groups.set(texture, []);
    groups.get(texture)!.push(g);
    body.remove(piece);
  }
  for (const [map, parts] of groups) {
    const mesh = new T.Mesh(
      mergeGeometries(parts),
      new T.MeshStandardMaterial({
        map,
        vertexColors: true,
        side: T.DoubleSide,
      }),
    );
    mesh.castShadow = true;
    body.add(mesh);
  }
  return cloak;
}

export function traveller(body: T.Group) {
  const cloak = clothing(body);
  const bones: T.Bone[] = [],
    parts: T.BufferGeometry[] = [];
  function joint(name: string, parent: T.Bone | null, x: number, y: number) {
    const b = new T.Bone();
    b.name = name;
    b.position.set(x, y, 0);
    parent?.add(b);
    bones.push(b);
    return b;
  }
  const root = joint("hips", null, 0, 0.82);
  // Each ring holds its distance below the joint, radius, colour and distal weight.
  function tube(
    bone: T.Bone,
    distal: T.Bone,
    x: number,
    y: number,
    rings: number[][],
    foot?: T.Bone,
  ) {
    const positions = [],
      indices = [],
      weights = [],
      uv = [],
      faces = [],
      colors = [];
    const n = 10;
    for (let j = 0; j < rings.length; j++) {
      const [drop, r, c, w, depth = 1, z = 0] = rings[j];
      for (let i = 0; i <= n; i++) {
        const a = (i * 2 * Math.PI) / n;
        positions.push(
          x + r * Math.cos(a),
          y - drop,
          z + r * depth * Math.sin(a),
        );
        uv.push(i / n, j / (rings.length - 1));
        colors.push(...new T.Color(c).toArray());
        if (foot && drop >= 0.675)
          indices.push(bones.indexOf(distal), bones.indexOf(foot), 0, 0);
        else indices.push(bones.indexOf(bone), bones.indexOf(distal), 0, 0);
        const weight = foot && drop === 0.675 ? 0.48 : w;
        weights.push(1 - weight, weight, 0, 0);
        const k = j * (n + 1) + i;
        if (j && i) faces.push(k - n - 2, k - n - 1, k, k - n - 2, k, k - 1);
      }
    }
    const g = new T.BufferGeometry();
    for (const [attr, data, size] of [
      ["position", positions, 3],
      ["uv", uv, 2],
      ["color", colors, 3],
      ["skinWeight", weights, 4],
    ] as const)
      g.setAttribute(attr, new T.Float32BufferAttribute(data, size));
    g.setAttribute("skinIndex", new T.Uint16BufferAttribute(indices, 4));
    g.setIndex(faces);
    g.computeVertexNormals();
    parts.push(g);
  }
  const navy = 0x304558,
    boot = 0x532c1a,
    brass = 0xc38b41;
  tube(root, root, 0, 1.42, [
    [0, 0.15, navy, 0],
    [0.09, 0.391, 0xb51d13, 0, 0.88],
    [0.15, 0.356, 0x911711, 0],
    [0.25, 0.32, navy, 0, 0.78],
    [0.46, 0.29, navy, 0],
    [0.47, 0.31, boot, 0],
    [0.55, 0.31, boot, 0],
    [0.65, 0.35, navy, 0],
  ]);
  const limbs = [-1, 1].map((s) => {
    const arm = joint("shoulder" + s, root, s * 0.35, 0.46),
      elbow = joint("elbow" + s, arm, 0, -0.32);
    const leg = joint("thigh" + s, root, s * 0.147, 0),
      shin = joint("knee" + s, leg, 0, -0.395);
    const ankle = joint("ankle" + s, shin, 0, -0.28);
    tube(arm, elbow, s * 0.35, 1.28, [
      [-0.085, 0.025, navy, 0],
      [0, 0.145, navy, 0],
      [0.11, 0.15, navy, 0],
      [0.16, 0.135, brass, 0],
      [0.19, 0.126, navy, 0],
      [0.28, 0.108, navy, 0.1],
      [0.32, 0.104, navy, 0.5],
      [0.37, 0.118, boot, 0.93],
      [0.51, 0.091, boot, 1],
      [0.525, 0.096, brass, 1],
      [0.56, 0.092, boot, 1],
      [0.655, 0.07, boot, 1],
      [0.685, 0, boot, 1],
    ]);
    tube(
      leg,
      shin,
      s * 0.147,
      0.82,
      [
        [0, 0.14, navy, 0],
        [0.25, 0.136, 0x2d2726, 0],
        [0.345, 0.115, 0x2d2726, 0.1],
        [0.395, 0.12, 0x292124, 0.5],
        [0.45, 0.14, boot, 0.95],
        [0.485, 0.145, brass, 1],
        [0.51, 0.129, boot, 1],
        [0.675, 0.104, boot, 1],
        [0.731, 0.125, boot, 1, 1.6, -0.07],
        [0.79, 0.133, 0x231813, 1, 1.62, -0.07],
        [0.82, 0.128, 0x231813, 1, 1.62, -0.07],
        [0.82, 0, 0x231813, 1],
      ],
      ankle,
    );
    return { s, arm, elbow, leg, shin, ankle };
  });
  const skin = new T.SkinnedMesh(
    mergeGeometries(parts),
    new T.MeshStandardMaterial({
      map: paint("wool"),
      vertexColors: true,
      side: T.DoubleSide,
    }),
  );
  skin.add(root);
  skin.bind(new T.Skeleton(bones));
  skin.castShadow = true;
  skin.frustumCulled = false;
  body.add(skin);
  return { cloak, limbs, skin };
}
