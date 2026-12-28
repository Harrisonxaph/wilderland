import * as T from "three";
import { mirrorZoom } from "./reflection.ts";

// The mirror sees the same scene upside down, with a wider projection.
// Keep its full frustum before oblique clipping for a conservative test.
export function mirroredView() {
  const vp = new T.Matrix4(),
    flip = new T.Matrix4().makeScale(1, -1, 1),
    view = new T.Frustum();
  return (camera: T.PerspectiveCamera) => {
    vp.copy(camera.projectionMatrix);
    // Scale both screen axes, including the portrait projection's cross terms.
    vp.elements[0] *= mirrorZoom;
    vp.elements[1] *= mirrorZoom;
    vp.elements[4] *= mirrorZoom;
    vp.elements[5] *= mirrorZoom;
    vp.multiply(camera.matrixWorldInverse).multiply(flip);
    return view.setFromProjectionMatrix(vp);
  };
}

// Cache world bounds on regroup. Camera rotation changes only the visible
// prefix. Keep the trunk and crown as a single visibility unit.
export function distantInstances(
  groups: T.InstancedMesh[],
  wood: T.InstancedMesh,
  rocks?: T.InstancedMesh,
) {
  const entries: {
    mesh: T.InstancedMesh;
    matrix: T.Matrix4;
    color: T.Color;
    box: T.Box3;
    visible: boolean;
  }[] = [];
  const batches = rocks ? [...groups, wood, rocks] : [...groups, wood];
  const cast = wood.castShadow;
  // The hidden suffix is still needed by the directional light. Three submits
  // the full instance buffer but draws the visible prefix outside shadow passes.
  const sizes = batches.map((g) => {
    const counts = { total: 0, view: 0 };
    if (cast) {
      g.onBeforeShadow = () => {
        g.count = counts.total;
      };
      g.onAfterShadow = () => {
        g.count = counts.view;
      };
    }
    return counts;
  });
  for (const g of batches) {
    g.frustumCulled = false;
    g.geometry.computeBoundingBox();
    g.instanceMatrix.setUsage(T.DynamicDrawUsage);
    if (g !== wood) {
      g.instanceColor = new T.InstancedBufferAttribute(
        new Float32Array(g.instanceMatrix.count * 3),
        3,
      ).setUsage(T.DynamicDrawUsage);
    }
  }
  let total = 0,
    dirty = true;
  function reset() {
    total = 0;
    dirty = true;
  }
  function add(mesh: T.InstancedMesh, matrix: T.Matrix4, color: T.Color) {
    const row = (entries[total++] ??= {
      mesh,
      matrix: new T.Matrix4(),
      color: new T.Color(),
      box: new T.Box3(),
      visible: false,
    });
    row.mesh = mesh;
    row.matrix.copy(matrix);
    row.color.copy(color);
    row.box.copy(mesh.geometry.boundingBox!);
    if (mesh !== rocks) {
      row.box.union(wood.geometry.boundingBox!);
      // Include the full wind envelope from the leaf vertex shader.
      const bend = 0.0024 * row.box.max.y ** 2;
      row.box.min.x -= bend;
      row.box.max.x += bend;
    }
    row.box.applyMatrix4(matrix).expandByScalar(0.04);
  }
  function select(view: T.Frustum, water?: T.Frustum) {
    for (let i = 0; i < total; i++) {
      const row = entries[i];
      const show =
        view.intersectsBox(row.box) ||
        !!(water && row.mesh !== rocks && water.intersectsBox(row.box));
      if (show !== row.visible) dirty = true;
      row.visible = show;
    }
    if (!dirty) return;
    dirty = false;
    for (const g of batches) g.count = 0;
    for (let pass = 0; pass < (cast ? 2 : 1); pass++) {
      for (let i = 0; i < total; i++) {
        const { mesh, matrix, color, visible } = entries[i];
        if (visible !== (pass === 0)) continue;
        mesh.setColorAt(mesh.count, color);
        mesh.setMatrixAt(mesh.count++, matrix);
        if (mesh !== rocks) wood.setMatrixAt(wood.count++, matrix);
      }
      if (!pass)
        for (let k = 0; k < batches.length; k++)
          sizes[k].view = batches[k].count;
    }
    for (let k = 0; k < batches.length; k++) {
      const g = batches[k];
      sizes[k].total = g.count;
      if (!g.count) continue;
      for (const attr of [g.instanceMatrix, g.instanceColor]) {
        if (!attr) continue;
        attr.clearUpdateRanges();
        attr.addUpdateRange(0, g.count * attr.itemSize);
        attr.needsUpdate = true;
      }
      g.count = sizes[k].view;
    }
  }
  return {
    reset,
    add,
    select,
    get total() {
      return total;
    },
  };
}
