import * as T from "three";

// Placement is generated in 8 m cell order. Keep the corresponding spans of
// each instance buffer together, including when a cell straddles the camera.
export function coverBatch(mesh: T.InstancedMesh, sway = 0) {
  const max = mesh.instanceMatrix.count;
  const transforms = new Float32Array(max * 16),
    colors = new Float32Array(max * 3);
  mesh.instanceColor = new T.InstancedBufferAttribute(
    new Float32Array(max * 3),
    3,
  );
  mesh.instanceColor.setUsage(T.DynamicDrawUsage);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.count = 0;
  const spans: {
    bounds: T.Box3;
    visible: boolean;
    first: number;
    end: number;
  }[] = [];
  const transform = new T.Matrix4(),
    scale = new T.Vector3(),
    color = new T.Color(),
    point = new T.Vector3();
  mesh.geometry.computeBoundingBox();
  const box = mesh.geometry.boundingBox!;
  const halfX = Math.max(Math.abs(box.min.x), Math.abs(box.max.x)) + sway;
  const halfZ = Math.max(Math.abs(box.min.z), Math.abs(box.max.z));
  let total = 0;
  function rebuild(points: number[][]) {
    if (points.length > max)
      throw new RangeError("Ground cover exceeds the instance buffer");
    spans.length = 0;
    total = points.length;
    mesh.count = 0;
    let lastX = Infinity,
      lastZ = Infinity;
    for (let i = 0; i < points.length; i++) {
      const [x, y, z, w, h, d, r, c] = points[i];
      const a = Math.round(x / 8),
        b = Math.round(z / 8);
      if (a !== lastX || b !== lastZ) {
        spans.push({ bounds: new T.Box3(), visible: false, first: i, end: i });
        lastX = a;
        lastZ = b;
      }
      const span = spans[spans.length - 1];
      span.end = i + 1;
      const radius = Math.hypot(w * halfX, d * halfZ) + 0.02;
      span.bounds.expandByPoint(
        point.set(x - radius, y + h * box.min.y - 0.02, z - radius),
      );
      span.bounds.expandByPoint(
        point.set(x + radius, y + h * box.max.y + 0.02, z + radius),
      );
      transform
        .makeRotationY(r)
        .scale(scale.set(w, h, d))
        .setPosition(x, y, z)
        .toArray(transforms, i * 16);
      color.set(c).toArray(colors, i * 3);
    }
  }
  function select(view: T.Frustum) {
    let dirty = false;
    for (const span of spans) {
      const visible = view.intersectsBox(span.bounds);
      if (visible !== span.visible) dirty = true;
      span.visible = visible;
    }
    if (!dirty) return;
    let count = 0;
    for (const { first, end, visible } of spans) {
      if (!visible) continue;
      mesh.instanceMatrix.array.set(
        transforms.subarray(first * 16, end * 16),
        count * 16,
      );
      mesh.instanceColor!.array.set(
        colors.subarray(first * 3, end * 3),
        count * 3,
      );
      count += end - first;
    }
    mesh.count = count;
    for (const attr of [mesh.instanceMatrix, mesh.instanceColor!]) {
      attr.clearUpdateRanges();
      if (count) {
        attr.addUpdateRange(0, count * attr.itemSize);
        attr.needsUpdate = true;
      }
    }
  }
  return {
    rebuild,
    select,
    get total() {
      return total;
    },
  };
}
