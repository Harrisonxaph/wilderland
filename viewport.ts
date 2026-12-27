import * as T from "three";

// Keep the long side of the WebGL buffer horizontal, even in portrait.
// Rotating the projection and canvas in opposite directions keeps the HUD,
// camera controls and water reflection in screen coordinates.
const quarterTurn = new T.Matrix4().makeRotationZ(Math.PI / 2);
export function project(camera: T.PerspectiveCamera) {
  camera.updateProjectionMatrix();
  if (camera.aspect < 1) {
    camera.projectionMatrix.premultiply(quarterTurn);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }
}

export function viewport(
  renderer: T.WebGLRenderer,
  camera: T.PerspectiveCamera,
) {
  const canvas = renderer.domElement;
  let allocated = false;
  canvas.style.transformOrigin = "top left";
  canvas.style.position = "fixed";
  canvas.style.left = canvas.style.top = "0";
  return (width: number, height: number, ratio: number) => {
    if (width <= 0 || height <= 0) return ratio;
    const w = Math.max(width, height),
      h = Math.min(width, height);
    camera.aspect = width / height;
    project(camera);
    const scale = Math.min(ratio, Math.sqrt(1500000 / (w * h)));
    const x = Math.max(1, Math.floor(w * scale)),
      y = Math.max(1, Math.floor(h * scale));
    // Keep an allocation at the high-water mark. During adaptive resolution
    // drops, draw into its upper left corner and scale only that area to fit.
    // Avoid reallocation on ordinary rotations and small browser chrome changes.
    if (!allocated || x > canvas.width || y > canvas.height) {
      renderer.setDrawingBufferSize(x, y, 1);
      allocated = true;
    }
    const offset = canvas.height - y;
    renderer.setViewport(0, offset, x, y);
    renderer.setScissor(0, offset, x, y);
    renderer.setScissorTest(true);
    canvas.style.width = (w * canvas.width) / x + "px";
    canvas.style.height = (h * canvas.height) / y + "px";
    canvas.style.transform =
      width < height ? "translateX(" + width + "px) rotate(90deg)" : "none";
    return scale;
  };
}
