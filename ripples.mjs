// Bake a seamless wind-driven slope field and a refracted-light pattern.
// Integer wave vectors and wrapped jitter cells keep all four edges continuous.
import { noise, random, writeRgb } from "./ground.mjs";
import { pathToFileURL } from "node:url";
export const resolution = 128;
function height(x, y) {
  const u = x + 0.073 * noise(x, y, 4),
    v = y + 0.069 * noise(x + 0.24, y - 0.13, 8);
  const w = (a, b) => Math.sin(Math.PI * 2 * (a * u + b * v));
  return (
    0.54 * w(2, 7) +
    0.33 * w(4, -11) +
    0.24 * w(-8, 5) +
    0.2 * w(11, 14) +
    0.13 * w(2, 19) +
    0.12 * w(-15, 8) +
    0.39 * noise(u, v, 16)
  );
}
export function rippleFields(x, y) {
  const n = resolution,
    h = 1 / n;
  const dx = (height(x + h, y) - height(x - h, y)) * 0.62;
  const dy = (height(x, y + h) - height(x, y - h)) * 0.52;
  const u = x * 8 + 0.88 * noise(x, y, 4),
    v = y * 8 + 0.88 * noise(x + 0.4, y + 0.2, 4);
  let closest = 10,
    second = 10;
  for (let i = Math.floor(u) - 1; i <= Math.floor(u) + 1; i++)
    for (let j = Math.floor(v) - 1; j <= Math.floor(v) + 1; j++) {
      const a = u - i - 0.17 - 0.66 * random(i & 7, j & 7, 144);
      const b = v - j - 0.17 - 0.66 * random(i & 7, j & 7, 313);
      const d = a * a + b * b;
      if (d < closest) {
        second = closest;
        closest = d;
      } else if (d < second) second = d;
    }
  const edge = Math.sqrt(second) - Math.sqrt(closest);
  const rim = Math.exp(-10 * edge);
  return [0.5 + dx, 0.5 + dy, rim];
}
export function ripplePixels() {
  const pixels = new Uint8ClampedArray(resolution * resolution * 3);
  for (let y = 0; y < resolution; y++)
    for (let x = 0; x < resolution; x++) {
      const channels = rippleFields(x / resolution, y / resolution);
      for (let c = 0; c < 3; c++)
        pixels[3 * (y * resolution + x) + c] = 255 * channels[c];
    }
  return pixels;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await writeRgb(
    new URL("./ripples.png", import.meta.url),
    ripplePixels(),
    resolution,
  );
