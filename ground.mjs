// Bake three independent repeating material fields into one lossless RGB PNG.
// No browser canvas, art package or third-party assets are needed at build time.
import { crc32, deflateSync } from "node:zlib";
import { writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
const N = 256,
  mask = N - 1;
export function random(i, j, band) {
  let n =
    Math.imul(i, 3101779) ^ Math.imul(j, 16566787) ^ Math.imul(band, 7689763);
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
const smooth = (x) => x * x * (3 - 2 * x);
export function noise(u, v, count) {
  const x = u * count,
    y = v * count,
    i = Math.floor(x),
    j = Math.floor(y);
  const a = smooth(x - i),
    b = smooth(y - j);
  function row(k) {
    return (
      random(i & (count - 1), k & (count - 1), count) * (1 - a) +
      random((i + 1) & (count - 1), k & (count - 1), count) * a
    );
  }
  return row(j) * (1 - b) + row(j + 1) * b - 0.5;
}
function slate(u, v) {
  // Use jittered plates with bevels along their shared fractures.
  const x = u * 12,
    y = v * 16;
  let d1 = 9,
    d2 = 9,
    tint = 0;
  for (let i = Math.floor(x) - 1; i <= Math.floor(x) + 1; i++)
    for (let j = Math.floor(y) - 1; j <= Math.floor(y) + 1; j++) {
      const a = (i + 12) % 12,
        b = (j + 16) % 16;
      const dx = x - i - 0.12 - 0.76 * random(a, b, 13);
      const dy = y - j - 0.12 - 0.76 * random(a, b, 19);
      const d = dx * dx + dy * dy;
      if (d < d1) {
        d2 = d1;
        d1 = d;
        tint = random(a, b, 37);
      } else if (d < d2) d2 = d;
    }
  const edge = Math.sqrt(d2) - Math.sqrt(d1);
  return (
    0.49 +
    0.22 * tint -
    0.32 * Math.exp(-edge * 24) +
    0.17 * Math.exp(-Math.abs(edge - 0.074) * 25)
  );
}
export function fields(x, y) {
  const u = x / N,
    v = y / N;
  const hill = noise(u, v, 4),
    tuft = noise(u, v, 16),
    gravel = noise(u, v, 64);
  const grit = random(x & mask, y & mask, 91) - 0.5;
  const ripple = Math.sin(2 * Math.PI * (18 * v + hill * 1.35 + 0.23 * tuft));
  const fracture = slate(
    u + hill * 0.037 + 0.014 * tuft,
    v + tuft * 0.023 + 0.008 * gravel,
  );
  return [
    0.55 + 0.24 * hill + 0.19 * tuft + 0.25 * gravel + 0.14 * grit,
    fracture + 0.16 * gravel + 0.11 * grit + 0.18 * hill,
    0.56 +
      0.08 * ripple +
      0.055 * Math.max(0, ripple) ** 6 +
      0.17 * grit +
      0.14 * gravel +
      0.16 * hill,
  ];
}
export function pixels() {
  const data = new Uint8ClampedArray(N * N * 3);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const channels = fields(x, y);
      for (let c = 0; c < 3; c++) data[3 * (N * y + x) + c] = 255 * channels[c];
    }
  // Wrap thin blades and small leaf impressions across the image boundary.
  for (let i = 0; i < 5600; i++) {
    const x = random(i, 1, 1) * N,
      y = random(i, 2, 1) * N;
    const angle = 5 * noise(x / N, y / N, 8) + random(i, 3, 1) * 2.7;
    const length = 2 + random(i, 4, 1) * 6,
      shade = random(i, 5, 1) > 0.48 ? 58 : -57;
    for (let step = 0; step < length; step++) {
      const a = Math.round(x + Math.sin(angle) * step) & mask;
      const b = Math.round(y + Math.cos(angle) * step) & mask;
      data[(b * N + a) * 3] += shade * (1 - (0.63 * step) / length);
    }
  }
  return data;
}
const uint = (n) => {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
};
function chunk(tag, bytes) {
  const block = Buffer.concat([Buffer.from(tag), bytes]);
  return Buffer.concat([uint(bytes.length), block, uint(crc32(block))]);
}
export async function writeRgb(url, data, N) {
  const scan = Buffer.alloc((1 + 3 * N) * N);
  for (let y = 0; y < N; y++)
    scan.set(data.subarray(y * N * 3, (y + 1) * N * 3), y * (1 + N * 3) + 1);
  await writeFile(
    url,
    Buffer.concat([
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      chunk(
        "IHDR",
        Buffer.concat([uint(N), uint(N), Buffer.from([8, 2, 0, 0, 0])]),
      ),
      chunk("IDAT", deflateSync(scan, { level: 9 })),
      chunk("IEND", Buffer.alloc(0)),
    ]),
  );
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  await writeRgb(new URL("./ground.png", import.meta.url), pixels(), N);
}
