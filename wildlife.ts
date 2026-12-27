import * as T from "three";
import type { World } from "./world.ts";

const { sin, cos, hypot } = Math;
type Site = {
  x: number;
  z: number;
  y: number;
  phase: number;
  kind: "fish" | "dragonflies" | "butterflies" | "birds";
  pale: boolean;
};

// One reusable triangle batch. Articulate wings and tails around local hinges
// before applying the path tangent, banking angle and world-space translation.
export function wildlife(w: World) {
  const group = new T.Group(),
    geo = new T.BufferGeometry();
  function attribute(name: string) {
    const buffer = new T.BufferAttribute(
      new Float32Array(2400 * 9),
      3,
    ).setUsage(T.DynamicDrawUsage);
    geo.setAttribute(name, buffer);
    return buffer;
  }
  const points = attribute("position"),
    colors = attribute("color");
  const material = new T.MeshBasicMaterial({
    side: T.DoubleSide,
    vertexColors: true,
  });
  const mesh = new T.Mesh(geo, material);
  mesh.frustumCulled = false;
  group.add(mesh);
  const palette = [
    0x243043, 0xf3f1df, 0x939fae, 0x533429, 0xd78b40, 0xffcb45, 0xf37923,
    0x48adee, 0x55eee5, 0xabdae5, 0x0c5d73, 0x41b8b8, 0xffba70, 0xfbf0c4,
  ].map((v) => new T.Color(v));
  let n = 0,
    x = 0,
    y = 0,
    z = 0,
    dx = 0,
    dz = 0,
    scale = 1,
    lean = 0;
  function pose(
    u: number,
    v: number,
    h: number,
    heading: number,
    s: number,
    bank: number,
  ) {
    x = u;
    y = h;
    z = v;
    dx = cos(heading) * s;
    dz = sin(heading) * s;
    scale = s;
    lean = bank;
  }
  function point(f: number, b: number, h: number, c: number) {
    points.setXYZ(
      n,
      x + f * dx - b * dz,
      y + (h + b * lean) * scale,
      z + f * dz + b * dx,
    );
    const p = palette[c];
    colors.setXYZ(n++, p.r, p.g, p.b);
  }
  function bird(t: number, gull: boolean) {
    const wing = gull ? 1 : 3,
      tip = 0,
      breast = gull ? 2 : 4;
    const beat =
      sin(t * 12) * T.MathUtils.smoothstep(sin(t * 1.6), -0.21, 0.73);
    for (const k of [-1, 1]) {
      point(0.48, 0, 0, wing);
      point(0.04, 0.115 * k, 0.1, wing);
      point(-0.49, 0, 0, breast);
      point(0.48, 0, 0, wing);
      point(0.04, 0.115 * k, 0.1, wing);
      point(0.03, 0, -0.116, breast);
      point(-0.49, 0, 0, breast);
      point(0.04, 0.115 * k, 0.1, wing);
      point(0.03, 0, -0.116, breast);
      point(0.44, 0.037 * k, 0.035, 4);
      point(0.44, 0, -0.035, 5);
      point(0.61, 0, -0.018, 5);
      point(-0.26, 0.043 * k, 0.02, wing);
      point(-0.71, 0.19 * k, 0.024, tip);
      point(-0.52, 0, 0.03, wing);
      const elbow = 0.17 + beat * 0.31,
        end = 0.09 + beat * 0.66;
      point(0.21, 0, 0.06, wing);
      point(0.23, 0.56 * k, elbow, wing);
      point(-0.26, 0, 0.04, wing);
      point(-0.21, 0.56 * k, elbow, breast);
      point(0.23, 0.56 * k, elbow, wing);
      point(-0.26, 0, 0.04, wing);
      point(-0.21, 0.56 * k, elbow, breast);
      point(0.23, 0.56 * k, elbow, wing);
      point(-0.16, 0.93 * k, end, wing);
      point(-0.21, 0.56 * k, elbow, breast);
      point(-0.16, 0.93 * k, end, tip);
      point(-0.39, 1.14 * k, end - 0.075, tip);
    }
  }
  function insect(t: number, long: boolean, c: number) {
    const flap = sin(t * (long ? 49 : 29)),
      h = long ? flap * 0.38 : 0.5 + flap * 0.46,
      r = Math.sqrt(1 - h * h);
    for (const k of [-1, 1]) {
      point(0.5, 0, 0.05, 0);
      point(0, k * 0.105, 0, long ? 8 : 0);
      point(long ? -1.42 : -0.54, 0, 0, 0);
      for (const j of [-1, 1]) {
        const f = j * (long ? 0.21 : 0.44);
        point(0, 0, 0.03, c);
        point(f * 1.64, k * r, h, long ? 9 : 0);
        point(f * 0.34, k * r * 0.81, h * 0.82, c);
        point(0, 0, 0.03, c);
        point(f * 1.64, k * r, h, long ? 9 : 0);
        point(f * 1.35, k * r * 0.51, h * 0.47, c);
      }
    }
  }
  function fish(t: number, warm: boolean) {
    const back = warm ? 4 : 10,
      side = warm ? 12 : 11,
      tail = sin(t * 8) * 0.21;
    for (const k of [-1, 1]) {
      for (const a of [-1, 1]) {
        const c = a > 0 ? back : 13;
        point(0.56, 0, 0, side);
        point(0.11, 0.132 * k, 0, side);
        point(0.09, 0, a * 0.205, c);
        point(-0.47, tail * 0.45, 0, back);
        point(0.11, 0.132 * k, 0, side);
        point(0.09, 0, a * 0.205, c);
      }
      point(0.24, 0.119 * k, 0.057, 0);
      point(0.31, 0.1 * k, 0.073, 0);
      point(0.28, 0.11 * k, 0.012, 0);
      point(-0.36, tail * 0.33, 0, back);
      point(-0.76, tail, k * 0.204, side);
      point(-0.66, tail, 0, back);
      point(0.08, k * 0.12, 0, back);
      point(-0.18, k * 0.24, -0.11, side);
      point(-0.09, k * 0.1, -0.05, side);
    }
    point(0.12, 0, 0.16, back);
    point(-0.19, 0, 0.297, side);
    point(-0.26, 0, 0.06, back);
  }
  let cellX = Infinity,
    cellZ = Infinity;
  const sites: Site[] = [];
  function locate(p: T.Vector3) {
    const a = Math.round(p.x / 8),
      b = Math.round(p.z / 8);
    if (a === cellX && b === cellZ) return;
    cellX = a;
    cellZ = b;
    sites.length = 0;
    for (let i = a - 3; i <= a + 3; i++)
      for (let j = b - 3; j <= b + 3; j++) {
        const x = i * 8 + 2 * Math.round(w.hash(i, j) * 3 - 1.5),
          z = j * 8 + 2 * Math.round(w.hash(i + 421, j) * 3 - 1.5);
        const y = w.height(x, z),
          zone = w.zone(x, z, y);
        const phase = w.hash(i, j - 433) * 6.28;
        if (w.land.clear(x, z) || w.formations.opening(x, z)) continue;
        if (y < -1.6 && !w.level(x, z)) {
          // Require clearance over the entire school orbit, including diagonals.
          let floor = y;
          for (let u = -2; u <= 2; u += 2)
            for (let v = -2; v <= 2; v += 2)
              floor = Math.max(floor, w.height(x + u, z + v));
          if (floor < -1.27)
            sites.push({
              x,
              z,
              y: Math.max(-2.87, floor * 0.62),
              phase,
              kind: "fish",
              pale: phase > 4,
            });
        } else if (
          zone !== "Mountains" &&
          zone !== "Coastlands" &&
          Math.abs(w.height(x + 2, z) - y) < 1.1
        ) {
          sites.push({
            x,
            z,
            y: Math.max(y, w.level(x, z)),
            phase,
            kind: zone === "Marshlands" ? "dragonflies" : "butterflies",
            pale: phase > 3,
          });
        }
      }
    for (let i = Math.round(p.x / 48) - 1; i <= Math.round(p.x / 48) + 1; i++)
      for (
        let j = Math.round(p.z / 48) - 1;
        j <= Math.round(p.z / 48) + 1;
        j++
      ) {
        const x = i * 48 - 8,
          z = j * 48 - 11;
        let top = 0;
        for (let k = 0; k < 8; k++)
          top = Math.max(
            top,
            w.height(x + cos(k * 0.785) * 14, z + sin(k * 0.785) * 14),
          );
        sites.push({
          x,
          z,
          y: top + 10,
          phase: w.hash(i, j + 782) * 6.28,
          kind: "birds",
          pale: w.height(x, z) < 2,
        });
      }
    // Keep membership stable between grid crossings, including while orbiting.
    sites.sort(
      (a, b) =>
        (a.x - p.x) ** 2 +
        (a.z - p.z) ** 2 -
        ((b.x - p.x) ** 2 + (b.z - p.z) ** 2),
    );
  }
  let alarm = 0,
    previous = 0;
  function update(
    p: T.Vector3,
    time: number,
    day: number,
    rain: number,
    deep: boolean,
    cave: boolean,
    compact: boolean,
    noise = 0,
  ) {
    const dt = Math.min(0.1, Math.max(0, time - previous));
    previous = time;
    alarm = Math.min(1, Math.max(0, alarm + (noise > 9 ? 2.3 : -0.46) * dt));
    const count = { birds: 0, fish: 0, butterflies: 0, dragonflies: 0 };
    group.visible = !cave;
    if (cave) return count;
    locate(p);
    n = 0;
    material.color.setScalar((0.19 + 0.81 * day) * (1 - 0.32 * rain));
    for (const site of sites) {
      const { x, z, y, phase, kind, pale } = site;
      const d = hypot(x - p.x, z - p.z);
      if (kind === "fish") {
        if (d > (compact ? 12 : 19) || count.fish >= (compact ? 12 : 24))
          continue;
        for (let j = 0; j < 4; j++) {
          const a =
              time * 0.53 + phase + j * 0.32 + sin(time * 0.62 + phase) * 0.7,
            r = 1.1 + 0.23 * sin(j * 4);
          pose(
            x + r * cos(a) + (deep && d < 4 ? (x - p.x) * 0.14 * (4 - d) : 0),
            z + r * sin(a) + (deep && d < 4 ? (z - p.z) * 0.14 * (4 - d) : 0),
            y +
              0.21 * sin(a * 2 + j * 5) +
              (deep && d < 4
                ? -0.24
                : !deep && d > 3 && j === 0
                  ? (-y + 0.49) *
                    Math.pow(Math.max(0, cos(time * 1.65 + phase)), 20)
                  : 0),
            a + Math.PI * 0.5,
            0.41 + 0.16 * cos(j * 2),
            0.12,
          );
          fish(time + phase + j, pale);
          count.fish++;
        }
      } else if (!deep && day > 0.24 && rain < 0.75) {
        if (kind === "birds") {
          if (count.birds >= (compact ? 8 : 16) || d > 65) continue;
          for (let j = 0; j < 4; j++) {
            const a = 0.27 * time + phase - j * 0.176,
              r =
                (pale ? 7 : 13) +
                j * 1.04 +
                Math.max(0, 1 - d / 26) * alarm * (5 + j);
            pose(
              x + cos(a) * r,
              z + sin(a) * r,
              y + 1.24 * sin(a * 2 + j) + Math.max(0, 1 - d / 26) * alarm * 6,
              a + Math.PI * 0.5,
              pale ? 0.77 : 0.99,
              0.25,
            );
            bird(time + phase + j * 7.7, pale);
            count.birds++;
          }
        } else if (
          rain < 0.28 &&
          d < (compact ? 10 : 17) &&
          count.butterflies + count.dragonflies < (compact ? 8 : 16)
        ) {
          for (let j = 0; j < 2; j++) {
            const a =
              time * (kind === "dragonflies" ? 2 : 0.92) + phase + j * 2.6;
            pose(
              x + cos(a) * 0.95,
              z + sin(2 * a) * 0.71,
              y + 0.93 + 0.29 * sin(a * 3.1),
              Math.atan2(1.42 * cos(2 * a), -0.95 * sin(a)),
              0.135,
              0.19 * sin(a),
            );
            insect(
              time + phase + j,
              kind === "dragonflies",
              kind === "dragonflies" ? 8 : pale ? 7 : 5 + j,
            );
            count[kind]++;
          }
        }
      }
    }
    geo.setDrawRange(0, n);
    for (const buffer of [points, colors]) {
      buffer.clearUpdateRanges();
      buffer.addUpdateRange(0, n * 3);
      buffer.needsUpdate = true;
    }
    mesh.visible = n > 0;
    return count;
  }
  return { group, update };
}
