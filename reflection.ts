import * as T from "three";

export const mirrorZoom = 0.86;

// Aim for a steady cadence while allowing a faster response during turns.
// Frame zero, orientation changes and water re-entry need a valid texture now.
export function reflectionSchedule() {
  let last = -Infinity,
    aspect = 0,
    low = false;
  const eye = new T.Vector3(),
    heading = new T.Quaternion();
  const confidence = { value: 0 };
  function due(
    camera: T.PerspectiveCamera,
    frame: number,
    compact: boolean,
    visible: boolean,
  ) {
    if (!visible) {
      last = -Infinity;
      confidence.value = 0;
      return false;
    }
    const age = frame - last;
    const turn = camera.quaternion.angleTo(heading);
    const shift = camera.position.distanceToSquared(eye);
    const aperture = Math.min(1, camera.aspect);
    const fast = turn > 0.09 * aperture || shift > 1;
    const moving = turn > 0.005 || shift > 0.01;
    const interval = (compact ? 2 : 1) * (fast ? 2 : moving ? 4 : 6);
    const fresh =
      !Number.isFinite(last) || aspect !== camera.aspect || low !== compact;
    if (fresh || (frame % 2 === 1 && age >= Math.max(2, interval - 1))) {
      last = frame;
      aspect = camera.aspect;
      low = compact;
      heading.copy(camera.quaternion);
      eye.copy(camera.position);
      confidence.value = 1;
      return true;
    }
    // Fade to the sky on extreme turns while waiting for the next update.
    confidence.value =
      (1 - T.MathUtils.smoothstep(turn / aperture, 0.18, 0.55)) *
      (1 - T.MathUtils.smoothstep(shift, 4, 16));
    return false;
  }
  return { due, confidence };
}

// Reproject the last mirrored view in world space between updates.
export function reflection() {
  const target = new T.WebGLRenderTarget(320, 180, { generateMipmaps: false });
  const mirror = new T.PerspectiveCamera(),
    vp = new T.Matrix4(),
    dir = new T.Vector3(),
    clip = new T.Plane(),
    v = new T.Vector4(),
    q = new T.Vector4();
  const schedule = reflectionSchedule();
  let renders = 0,
    triangles = 0,
    draws = 0;
  const skyPosition = new T.Vector3();
  function render(
    renderer: T.WebGLRenderer,
    scene: T.Scene,
    camera: T.PerspectiveCamera,
    omit: T.Object3D[],
    compact: boolean,
    sky: T.Mesh,
    proxies: [T.Mesh, T.BufferGeometry][],
  ) {
    camera.updateMatrixWorld();
    const w = compact ? 192 : 320;
    target.setSize(
      Math.max(1, Math.round(w * Math.min(1, camera.aspect))),
      Math.max(1, Math.round(w / Math.max(1, camera.aspect))),
    );
    mirror.copy(camera);
    // Leave room around the image for reprojection and wave distortion.
    mirror.zoom *= mirrorZoom;
    mirror.updateProjectionMatrix();
    mirror.position.y *= -1;
    camera.getWorldDirection(dir);
    dir.y *= -1;
    mirror.up.set(0, -1, 0);
    mirror.lookAt(dir.add(mirror.position));
    mirror.updateMatrixWorld();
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
    mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();
    vp.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse);
    const old = renderer.getRenderTarget();
    const visible = omit.map((o) => o.visible);
    const original = proxies.map(([o]) => o.geometry);
    skyPosition.copy(sky.position);
    try {
      for (const o of omit) o.visible = false;
      for (const [o, g] of proxies) o.geometry = g;
      sky.position.copy(mirror.position);
      renderer.setRenderTarget(target);
      renderer.render(scene, mirror);
      renders++;
      triangles = renderer.info.render.triangles;
      draws = renderer.info.render.calls;
    } finally {
      sky.position.copy(skyPosition);
      proxies.forEach(([o], i) => {
        o.geometry = original[i];
      });
      omit.forEach((o, i) => {
        o.visible = visible[i];
      });
      renderer.setRenderTarget(old);
    }
  }
  return {
    render,
    due: schedule.due,
    uniforms: {
      mirrorVP: { value: vp },
      lake: { value: target.texture },
      confidence: schedule.confidence,
    },
    stats: () => ({
      renders,
      triangles,
      draws,
      confidence: schedule.confidence.value,
      width: target.width,
      height: target.height,
    }),
  };
}
