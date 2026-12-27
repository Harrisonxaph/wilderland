import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
const { cos, sin, PI } = Math;

// The four tiles hold dense leaf litter, oak sprays, trailing willow and fir.
// Draw in local coordinates from the base of each twig to its tip.
export function foliageAtlas() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const c = canvas.getContext("2d")!;
  let seed = 942;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function twig(x: number, y: number, u: number, v: number, w: number) {
    c.strokeStyle = "#807751";
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(u, v);
    c.stroke();
  }
  function leaf(
    x: number,
    y: number,
    a: number,
    length: number,
    width: number,
    light: number,
  ) {
    const value = Math.min(255, Math.round((135 + 120 * next()) * light));
    c.fillStyle =
      "rgb(" +
      value +
      "," +
      Math.min(255, value + 9) +
      "," +
      Math.round(value * 0.83) +
      ")";
    c.beginPath();
    c.ellipse(x, y, length, width, a, 0, 2 * PI);
    c.fill();
  }
  c.fillStyle = "#989d82";
  c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2200; i++)
    leaf(
      256 * next(),
      256 * next(),
      PI * next(),
      4 + next() * 11,
      2 + next() * 5,
      0.68 + next() * 0.41,
    );
  c.save();
  c.translate(256, 0);
  twig(128, 0, 128, 209, 6);
  for (let i = 0; i < 22; i++) {
    const t = i / 22,
      y = t * 180,
      s = i % 2 ? 1 : -1;
    const dx = s * (57 + next() * 43) * (1 - 0.61 * t * t),
      dy = 32 + next() * 26;
    twig(128, y, 128 + dx, y + dy, 3);
    for (let j = 0; j < 16; j++) {
      const u = next();
      leaf(
        128 + dx * u + next() * 27 - 14,
        y + u * dy + next() * 31 - 16,
        s * (0.42 + next() * 0.82),
        10 + next() * 10,
        5 + next() * 5,
        0.67 + 0.38 * u + 0.17 * t,
      );
    }
  }
  c.restore();
  c.save();
  c.translate(0, 256);
  for (let j = 0; j < 9; j++) {
    const dx = 23 * j - 92,
      length = j === 4 ? 232 : 104 + 114 * next();
    const wave = next() * 9;
    let x = 128 + dx * 0.44;
    for (let i = 1; i <= 26; i++) {
      const t = i / 26,
        y = t * length;
      const u =
        128 + dx * (0.44 + 0.56 * Math.min(1, 3 * t)) + 7 * sin(t * 5 + wave);
      twig(x, y - length / 26, u, y, 2);
      const side = i % 2 ? 1 : -1;
      leaf(
        u + side * 7,
        y,
        PI / 2 - side * (0.34 + next() * 0.4),
        12 + next() * 9,
        3 + next() * 4,
        0.79 + t * 0.32,
      );
      x = u;
    }
  }
  c.restore();
  c.translate(256, 256);
  twig(128, 0, 128, 238, 5);
  for (let i = 0; i < 44; i++) {
    const t = i / 44,
      y = t * 212,
      s = i % 2 ? 1 : -1;
    const dx = s * (69 + 39 * next()) * (1 - 0.83 * t * t),
      dy = (48 + 30 * next()) * (1 - 0.64 * t * t);
    twig(128, y, 128 + dx, y + dy, 2.5);
    for (let j = 0; j < 23; j++) {
      const u = j / 23;
      leaf(
        128 + dx * u,
        y + u * dy + 6 * next(),
        s * (j % 2 ? 0.46 : 1.04),
        12 + next() * 9,
        2 + next() * 3,
        0.62 + 0.42 * u + 0.23 * t,
      );
    }
  }
  const map = new T.CanvasTexture(canvas);
  map.flipY = false;
  return map;
}

function tile(out: number[], n: number, u: number, v: number) {
  out.push(
    (n % 2) * 0.5 + 0.009 + 0.482 * u,
    Math.floor(n / 2) * 0.5 + 0.009 + 0.482 * v,
  );
}

// A continuous pointed core anchors the crown at all distances. Its
// notched outline also serves as the inexpensive, opaque reflection mesh.
function evergreen(scale: number) {
  const pos: number[] = [],
    uv: number[] = [],
    tones: number[] = [];
  for (let j = 0; j < 5; j++) {
    const t = j / 4,
      y = 2.91 + t * 4.32;
    for (let i = 0; i < 12; i++) {
      function point(index: number, top: boolean) {
        const a = (index * PI) / 6 + 2.4 * j;
        const tip = index % 2 === 0;
        const r = top
          ? 0
          : scale *
            (1.79 - 1.25 * t) *
            (tip ? 1 : 0.71) *
            (1 + 0.12 * sin(5 * a));
        const light = (top ? 0.68 : tip ? 1.14 : 0.82) * (0.93 + 0.52 * t);
        pos.push(
          r * cos(a),
          top ? y : y - 2.03 + (tip ? 0.16 * sin(7 * a) : 0.45),
          r * sin(a),
        );
        tile(
          uv,
          0,
          top ? 0.5 : 0.48 + 0.38 * cos(a),
          top ? 0.04 : 0.64 + 0.22 * sin(a),
        );
        tones.push(light, light, light * 0.87);
      }
      point(i, true);
      point(i + 1, false);
      point(i, false);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(tones, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

// Fold the near sprays along each midrib.
function sprays() {
  const p: number[] = [],
    uv: number[] = [],
    color: number[] = [];
  function add(
    kind: number,
    a: number,
    x: number,
    y: number,
    z: number,
    reach: number,
    drop: number,
    width: number,
    light: number,
    flat: boolean,
  ) {
    function put(side: number, t: number) {
      const offset = side * width * (1 - 0.23 * t);
      const shade = light * (0.67 + t * 0.67) * (1 + side * 0.09);
      p.push(
        x + cos(a) * reach * t - sin(a) * offset,
        y - t * drop - (flat ? 0 : Math.abs(offset) * 0.43),
        z + sin(a) * reach * t + cos(a) * offset,
      );
      tile(uv, kind, 0.5 + 0.5 * side, t);
      color.push(shade, shade, shade * 0.87);
    }
    const step = flat ? 2 : 1;
    for (let i = -1; i < 1; i += step) {
      put(i, 0);
      put(i + step, 0);
      put(i, 1);
      put(i, 1);
      put(i + step, 0);
      put(i + step, 1);
    }
  }
  function finish() {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(color, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    return g;
  }
  return { add, finish };
}

export function pine(far = false) {
  if (far) return evergreen(1);
  const cards = sprays();
  for (let j = 0; j < 7; j++) {
    const t = j / 6,
      n = 7;
    for (let i = 0; i < n; i++) {
      const a = (i * PI * 2) / n + j * 2.4;
      const r = (1.98 - 1.66 * t) * (0.93 + 0.15 * sin(32 * a + 7 * j));
      cards.add(
        3,
        a,
        0,
        2.74 + t * 4.44,
        0,
        r,
        1.95 - 0.38 * t + 0.16 * cos(a * 7),
        r * 0.61 + 0.09,
        1.03 + t * 0.71,
        false,
      );
    }
  }
  return mergeGeometries([evergreen(0.69), cards.finish()]);
}

export function broadleaf(wet: boolean, far: boolean) {
  const parts: T.BufferGeometry[] = [],
    cards = sprays();
  // Keep the same crown centres at either level. The lower tier of
  // sprigs carries the species silhouette even in the water reflection.
  for (let i = 0; i < 8; i++) {
    const a = 2.4 * i,
      r = i ? 1.18 : 0,
      x = r * cos(a),
      z = r * sin(a),
      y = i ? 4.12 + 0.62 * sin(i * 3.7) : 5.42;
    if (!far || i < 5) {
      const g = far
          ? new T.OctahedronGeometry()
          : new T.IcosahedronGeometry(1, 0),
        p = g.attributes.position;
      const c: number[] = [],
        uv: number[] = [];
      for (let j = 0; j < p.count; j++) {
        const u = p.getX(j),
          v = p.getY(j),
          w = p.getZ(j);
        const variation = 1 + 0.14 * sin(u * 9 + w * 13 + v * 6);
        const l = 0.81 + 0.44 * v + 0.12 * sin(u * 3 + w * 4 + a);
        c.push(l * (wet ? 0.91 : 1.13), l, l * 0.76);
        tile(uv, 0, 0.5 + 0.34 * (u + 0.49 * w), 0.5 + 0.34 * (v - 0.47 * w));
        p.setXYZ(j, u * variation, v * variation, w * variation);
      }
      g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
      g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
      const b = far ? 1.57 : 1.03;
      parts.push(g.scale(b, far ? 1.32 : 1.08, b).translate(x, y, z));
    }
    if (i && !far) {
      const limb = new T.CylinderGeometry(
        0.065,
        0.14,
        2.4,
        5,
        1,
        true,
      ).toNonIndexed();
      limb
        .rotateZ(-0.69)
        .rotateY(-a)
        .translate(0.68 * cos(a), 3, 0.68 * sin(a));
      const c: number[] = [];
      for (let j = 0; j < limb.attributes.position.count; j++) {
        c.push(0.85, 0.37, 0.16);
        limb.attributes.uv.setXY(j, 0.24, 0.24);
      }
      limb.setAttribute("color", new T.Float32BufferAttribute(c, 3));
      parts.push(limb);
    }
    if (far) {
      const p = [],
        uv: number[] = [],
        c = [];
      // Broad sprays for oaks, narrow trailing curtains for willows.
      const count = i ? 6 : 9;
      for (let j = 0; j < count; j++) {
        const d = a + (i ? 3.1 * (j / count - 0.5) : (2 * PI * j) / count),
          hang = wet && i > 0;
        const h = 0.52 + 0.44 * sin(17 * j + i);
        for (const [side, t] of [
          [-1, 0],
          [1, 0],
          [0, 1],
        ]) {
          const len = 0.66 + t * (hang ? 0.69 : 1.01);
          const shade = (1.07 + h * 0.38 - t * 0.33) * (i ? 1 : 1.19);
          p.push(
            x + len * cos(d) - side * 0.74 * sin(d),
            y + h - t * ((hang ? 2.36 : 0.73) + 0.5 * sin(j * 4 + i)),
            z + len * sin(d) + side * 0.74 * cos(d),
          );
          tile(uv, 0, 0.5 + 0.42 * side, 0.13 + 0.74 * t);
          c.push(shade, shade, shade * 0.82);
        }
      }
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
      g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
      g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
      g.computeVertexNormals();
      parts.push(g);
      continue;
    }
    const n = i ? 8 : 13;
    for (let j = 0; j < n; j++) {
      const angle = a + (i ? 3.9 * (j / n - 0.5) : (2 * PI * j) / n);
      const wave = sin(21 * i + 12 * j);
      const hang = wet && i > 0;
      const root = 0.54;
      const rise = 0.46 + 0.64 * wave;
      cards.add(
        hang ? 2 : 1,
        angle,
        x + root * cos(angle),
        y + rise,
        z + root * sin(angle),
        (hang ? 0.9 : 1.14) + 0.18 * cos(j * 32 + i),
        hang ? 2.54 + 0.62 * wave : 0.61 + 0.7 * sin(17 * j + i),
        0.84,
        1.06 + 0.33 * rise + (i ? 0 : 0.24),
        hang,
      );
    }
  }
  if (!far) parts.push(cards.finish());
  return mergeGeometries(parts);
}

export function bole() {
  const trunk = new T.CylinderGeometry(0.08, 0.22, 6, 7, 1, true).translate(
    0,
    3,
    0,
  );
  const roots = new T.CylinderGeometry(0.19, 0.42, 1.12, 12, 2, true).translate(
    0,
    0.56,
    0,
  );
  const p = roots.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const height = p.getY(i) / 1.12;
    const r = (1 - height) ** 2;
    const factor = (i % 13) % 2 === 0 ? 1 + 0.57 * r : 1 - 0.49 * r;
    p.setXYZ(i, p.getX(i) * factor, p.getY(i), p.getZ(i) * factor);
    roots.attributes.uv.setY(i, height * 0.21);
  }
  roots.computeVertexNormals();
  const g = mergeGeometries([trunk, roots]),
    v = g.attributes.position;
  const c = [];
  for (let i = 0; i < v.count; i++) {
    const base =
      1 - T.MathUtils.smoothstep(v.getY(i) + 0.33 * sin(i * 3.1), 0.21, 1.24);
    c.push(1 - base * 0.61, 1 + base * 0.32, 1 - base * 0.38);
  }
  g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
  return g;
}
