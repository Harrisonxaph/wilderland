import * as T from "three";
// Reproject the last mirrored view in world space between updates.
export function reflection() {
  const target = new T.WebGLRenderTarget(320, 180, { generateMipmaps: false });
  const mirror = new T.PerspectiveCamera(),
    vp = new T.Matrix4(),
    dir = new T.Vector3(),
    clip = new T.Plane(),
    v = new T.Vector4(),
    q = new T.Vector4();
  let renders = 0,
    triangles = 0,
    draws = 0;
  function render(
    renderer: T.WebGLRenderer,
    scene: T.Scene,
    camera: T.PerspectiveCamera,
    omit: T.Object3D[],
    compact: boolean,
  ) {
    camera.updateMatrixWorld();
    const w = compact ? 192 : 320;
    target.setSize(
      Math.round(w * Math.min(1, camera.aspect)),
      Math.round(w / Math.max(1, camera.aspect)),
    );
    mirror.copy(camera);
    mirror.position.y *= -1;
    camera.getWorldDirection(dir);
    dir.y *= -1;
    mirror.up.set(0, -1, 0);
    mirror.lookAt(dir.add(mirror.position));
    mirror.updateMatrixWorld();
    // Replace near plane with the surface to reject submerged geometry.
    clip.normal.set(0, 1, 0);
    clip.constant = 0;
    clip.applyMatrix4(mirror.matrixWorldInverse);
    v.set(clip.normal.x, clip.normal.y, clip.normal.z, clip.constant);
    const m = mirror.projectionMatrix.elements;
    q.set(
      Math.sign(v.x) / m[0],
      Math.sign(v.y) / m[5],
      -1,
      (1 + m[10]) / m[14],
    );
    v.multiplyScalar(2 / v.dot(q));
    m[2] = v.x;
    m[6] = v.y;
    m[10] = v.z + 1;
    m[14] = v.w;
    vp.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse);
    const old = renderer.getRenderTarget();
    for (const o of omit) o.visible = false;
    renderer.setRenderTarget(target);
    try {
      renderer.render(scene, mirror);
      renders++;
      triangles = renderer.info.render.triangles;
      draws = renderer.info.render.calls;
    } finally {
      renderer.setRenderTarget(old);
      for (const o of omit) o.visible = true;
    }
  }
  return {
    render,
    uniforms: { mirrorVP: { value: vp }, lake: { value: target.texture } },
    stats: () => ({ renders, triangles, draws }),
  };
}
