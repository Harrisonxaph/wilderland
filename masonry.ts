import * as T from "three";
import { fort, stepY, type District, type Layout, type Wall } from "./depth.ts";
type P = [number, number, number];
const { sin, cos, PI } = Math;
const gold = 0xe6b45e,
  limestone = 0xcfbd94,
  dark = 0x32353b,
  iron = 0x48545a,
  bark = 0x573931,
  cedar = 0x90623e,
  copper = 0x608c87;
const palettes = {
  Meadows: [0xa78a69, 0xb5472b, 0x899341],
  Woodland: [0x807d62, 0x366254, 0x567439],
  Mountains: [0x787e85, 0x9b333d, 0x778451],
  Coastlands: [0xb6b099, 0x27758c, 0x638456],
  Marshlands: [0x738378, 0x724275, 0x88a73d],
  Meridian: [0x93849c, 0x514787, 0x42886b],
};
export function architecture(s: District, v?: Layout, detail = true) {
  const builder = assemble(s, v, detail);
  let part = builder.next();
  while (!part.done) part = builder.next();
  return part.value;
}
// One builder per mesh. Pauses between sections let the approach to a
// doorway pay for the next interior over multiple animation frames.
export function* assemble(site: District, plan?: Layout, detail = true) {
  const size = (plan ? 48000 : detail ? 23000 : 7500) * 9;
  let pos = new Float32Array(size),
    tint = new Float32Array(size),
    cursor = 0;
  const c = new T.Color();
  let seed = 1 + Math.floor(site.wear * 1e8);
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const [stone, cloth, leaf] = palettes[site.style],
    mount = site.style === "Mountains",
    marsh = site.style === "Marshlands",
    forest = site.style === "Woodland",
    rare = site.style === "Meridian",
    strong = fort(site);
  const accent = marsh
    ? 0x50ffd3
    : rare
      ? 0xab9fff
      : mount
        ? 0x7fdaff
        : forest
          ? 0xa9fc87
          : 0xffbc53;
  function tri(a: P, b: P, d: P, col: number, gain = 1) {
    if (cursor + 9 > pos.length) {
      const expand = (v: Float32Array) => {
        const a = new Float32Array(v.length * 2);
        a.set(v);
        return a;
      };
      pos = expand(pos);
      tint = expand(tint);
    }
    pos.set(a, cursor);
    pos.set(b, cursor + 3);
    pos.set(d, cursor + 6);
    c.set(col).multiplyScalar(gain);
    for (let i = 0; i < 3; i++) {
      tint[cursor++] = c.r;
      tint[cursor++] = c.g;
      tint[cursor++] = c.b;
    }
  }
  function quad(a: P, b: P, d: P, e: P, col: number, gain = 1) {
    tri(a, b, d, col, gain);
    tri(a, d, e, col, gain);
  }
  function band(a: P[], b: P[], col: number, gain = 1) {
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length;
      quad(a[i], a[j], b[j], b[i], col, gain);
    }
  }
  function cap(points: P[], col: number, gain = 1) {
    for (let i = 2; i < points.length; i++)
      tri(points[0], points[i - 1], points[i], col, gain);
  }
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    col: number,
    gain = 1,
  ) {
    const ring = (t: number): P[] => [
      [x - w / 2, t, z + d / 2],
      [x + w / 2, t, z + d / 2],
      [x + w / 2, t, z - d / 2],
      [x - w / 2, t, z - d / 2],
    ];
    const a = ring(y),
      b = ring(y + h);
    band(a, b, col, gain);
    cap(b, col, gain);
    cap(a.reverse(), col, gain);
  }
  function taper(
    x: number,
    y: number,
    z: number,
    r: number,
    end: number,
    h: number,
    col: number,
    n = 8,
    gain = 1,
  ) {
    const rim = (k: number, t: number): P[] =>
      Array.from({ length: n }, (_, i) => [
        x + k * sin((i * 2 * PI) / n),
        t,
        z + k * cos((i * 2 * PI) / n),
      ]);
    const a = rim(r, y),
      b = rim(end, y + h);
    band(a, b, col, gain);
    cap(b, col, gain);
    cap(a.reverse(), col, gain);
  }
  function beam(a: P, b: P, r: number, col: number, gain = 1) {
    const u = new T.Vector3(...a),
      v = new T.Vector3(...b),
      dir = v.clone().sub(u).normalize();
    const n = new T.Vector3()
      .crossVectors(
        dir,
        Math.abs(dir.y) > 0.94
          ? new T.Vector3(1, 0, 0)
          : new T.Vector3(0, 1, 0),
      )
      .normalize()
      .multiplyScalar(r);
    const m = dir.clone().cross(n);
    const pts = (o: T.Vector3) =>
      [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([i, j]) =>
        o.clone().addScaledVector(n, i).addScaledVector(m, j).toArray(),
      );
    const low = pts(u),
      high = pts(v);
    band(low, high, col, gain);
    cap(high, col, gain);
    cap(low.reverse(), col, gain);
  }
  function arc(
    x: number,
    y: number,
    z: number,
    r: number,
    width: number,
    depth: number,
    from: number,
    to: number,
    n: number,
    col: number,
    gain = 1,
  ) {
    const ring = (a: number): P[] =>
      [
        [r, -depth],
        [r + width, -depth],
        [r + width, depth],
        [r, depth],
      ].map(([k, d]) => [x + cos(a) * k, y + sin(a) * k, z + d]);
    for (let i = 0; i < n; i++) {
      const a = from + ((to - from) * i) / n,
        b = from + ((to - from) * (i + 1)) / n;
      const lo = ring(a),
        hi = ring(b - 0.004);
      band(lo, hi, col, gain * (0.81 + 0.24 * rand()));
      cap(lo, col, gain);
      cap(hi.reverse(), col, gain);
    }
  }
  function sun(
    x: number,
    y: number,
    z: number,
    r: number,
    col: number,
    gain = 1,
  ) {
    arc(x, y, z, r, 0.092 * r, 0.045 * r, -1.13, PI + 1.13, 22, col, gain);
    for (let i = -1; i <= 1; i++)
      beam(
        [x + 0.41 * i * r, y - 0.12 * r, z],
        [x + 0.83 * i * r, y - (i ? 1.31 : 1.75) * r, z],
        0.05 * r,
        col,
        gain,
      );
  }
  function banner(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    col = cloth,
  ) {
    beam([x - w * 0.68, y, z], [x + w * 0.68, y, z], 0.049, cedar);
    for (let i = 0; i < 8; i++) {
      const pt = (j: number, k: number): P => [
        x + w * (j / 8 - 0.5),
        y - k * h * (0.8 + 0.2 * sin((j * PI) / 8)),
        z + 0.052 * sin(2.4 * j) + k * 0.08,
      ];
      quad(
        pt(i, 0),
        pt(i + 1, 0),
        pt(i + 1, 1),
        pt(i, 1),
        col,
        0.7 + 0.3 * rand(),
      );
      quad(pt(i, 0.82), pt(i + 1, 0.82), pt(i + 1, 0.86), pt(i, 0.86), gold);
    }
    sun(x, y - h * 0.352, z + 0.146, w * 0.248, gold);
  }
  function vines(x: number, y: number, z: number, w: number) {
    if (!detail) return;
    for (let j = 0; j < 5; j++) {
      let u = x + (rand() - 0.5) * w,
        v = y;
      for (let k = 0; k < 4 + 6 * rand(); k++) {
        const a = 0.063 + rand() * 0.133,
          b = k % 2 ? -1 : 1;
        tri(
          [u, v, z],
          [u + b * a, v - 0.043, z + 0.09],
          [u + b * a * 0.56, v - 0.236, z + 0.045],
          leaf,
          0.52 + 0.65 * rand(),
        );
        v -= 0.121;
        u += (rand() - 0.52) * 0.1;
      }
    }
  }
  function pier(
    x: number,
    y: number,
    z: number,
    h: number,
    r: number,
    roof = false,
  ) {
    taper(x, y - 0.07, z, r * 1.14, r * 1.14, 0.47, iron);
    taper(x, y + 0.4, z, r * 1.01, r * 0.75, h - 0.7, stone, 10);
    for (const a of [0.49, h - 0.67, h - 0.33])
      taper(x, y + a, z, r, r * 1.07, 0.15, a === h - 0.67 ? gold : limestone);
    taper(x, y + h - 0.24, z, r * 1.1, r * 1.25, 0.25, iron);
    if (roof) {
      taper(x, y + h, z, r * 0.82, 0.06, 1.52, stone, 6);
      taper(x, y + h + 1.45, z, 0.17, 0.01, 0.58, gold, 6);
    }
  }
  function lamp(x: number, y: number, z: number) {
    taper(x, y, z, 0.129, 0.251, 0.26, iron);
    taper(x, y + 0.23, z, 0.24, 0.14, 0.37, accent, 7, 2.24);
    taper(x, y + 0.6, z, 0.15, 0.02, 0.28, accent, 6, 2.6);
  }
  function stoneWall(w: Wall, y: number, h: number, inside = false) {
    const wide = w.w > w.d,
      l = wide ? w.w : w.d;
    const put = (
      u: number,
      a: number,
      v: number,
      length: number,
      size: number,
      d: number,
      col: number,
      gain = 1,
    ) =>
      box(
        w.x + (wide ? u : v),
        a,
        w.z + (wide ? v : u),
        wide ? length : d,
        size,
        wide ? d : length,
        col,
        gain,
      );
    const thick = wide ? w.d : w.w;
    // Vault walls face one accessible cell. The mortar is solid behind
    // these facing stones, so omit the five invisible faces per brick.
    const sign =
      inside && w.kind === "keep"
        ? plan!.cell(w.x + (wide ? 0 : 0.5), w.z + (wide ? 0.5 : 0))
          ? 1
          : -1
        : 0;
    put(0, y, 0, l, h, thick, dark);
    if (!detail) return;
    // Recessed mortar bed, staggered paving and projecting string courses.
    const rows = Math.max(2, Math.round(h / (inside ? 0.85 : 0.65))),
      dh = h / rows;
    for (let j = 0; j < rows; j++) {
      let a = -l / 2;
      while (a < l / 2 - 0.02) {
        let len = Math.min(
          l / 2 - a,
          (a === -l / 2 && j % 2 ? 0.65 : 1.49) * (0.86 + rand() * 0.33),
        );
        if (l / 2 - a - len < 0.46) len = l / 2 - a;
        const d = thick + 0.064 + 0.079 * rand(),
          t = j === 0 || j === rows - 1 ? iron : stone,
          gain = 0.62 + 0.51 * rand();
        if (sign) {
          const pt = (u: number, b: number): P => [
            w.x + (wide ? u : d * 0.5 * sign),
            y + dh * j + b,
            w.z + (wide ? d * 0.5 * sign : u),
          ];
          quad(
            pt(a + 0.014, 0.014),
            pt(a + len - 0.014, 0.014),
            pt(a + len - 0.014, dh - 0.014),
            pt(a + 0.014, dh - 0.014),
            t,
            gain,
          );
        } else
          put(
            a + len / 2,
            y + dh * j + 0.014,
            0,
            len - 0.027,
            dh - 0.027,
            d,
            t,
            gain,
          );
        a += len;
      }
    }
    put(
      0,
      y + h - 0.24,
      0,
      l + 0.12,
      0.26,
      thick + 0.203,
      mount && !inside ? 0xe1e5e3 : limestone,
    );
  }
  function portal(x: number, y: number, z: number, r: number, col: number) {
    for (const a of [-1, 1]) {
      const u = x + a * (r + 0.3);
      box(u, y, z, 0.62, 2.84, 0.77, col);
      for (let i = 0; i < 5; i++)
        box(u, y + 0.57 * i, z, 0.74, 0.13, 0.86, iron);
    }
    arc(x, y + 2.67, z, r, 0.62, 0.44, 0, PI, 13, col);
    box(x, y + 2.53 + r, z, 0.45, 0.86, 1.02, limestone);
  }
  function instrument(x: number, y: number, z: number, r: number) {
    sun(x, y, z, r, copper);
    arc(x, y, z, r * 0.827, 0.045 * r, 0.07 * r, 0, PI * 2, 30, gold, 1.55);
    for (let i = 0; i < 16; i++) {
      const a = (PI * i) / 8;
      const u = x + r * cos(a),
        v = y + r * sin(a);
      beam(
        [u, v, z],
        [
          x + cos(a) * r * (i % 2 ? 1.17 : 1.43),
          y + sin(a) * r * (i % 2 ? 1.17 : 1.43),
          z,
        ],
        0.052 * r,
        limestone,
      );
    }
    taper(x, y - 0.41 * r, z, 0.04, r * 0.34, 0.41 * r, accent, 9, 2.7);
    taper(x, y, z, 0.34 * r, 0.04, 0.48 * r, accent, 9, 2.25);
  }
  function cottage(x: number, z: number, side: number) {
    const height = 3.35;
    const pitch = forest ? 3.13 : marsh ? 2.36 : 2.08;
    const tint = forest ? 0x3c5451 : marsh ? 0xa69257 : 0x9c5035;
    // Front and rear gables face the lane. Missing roof panels expose rafters.
    for (const a of [-1, 1]) {
      const end = x + 3 * a;
      beam([end, height, z - 3.42], [end, height, z + 3.42], 0.166, bark);
      for (const k of [-1, 1]) {
        box(end - 0.14, 0, z + k * 1.43, 0.31, height, 0.3, cedar);
        beam(
          [end, height, z + k * 2.15],
          [end, 2.32, z + k * 1.46],
          0.112,
          bark,
        );
      }
      beam([end, height, z], [end, height + pitch, z], 0.103, cedar);
    }
    beam(
      [x - 3.4, height + pitch, z],
      [x + 3.4, height + pitch, z],
      0.15,
      bark,
    );
    for (let i = -3; i <= 3; i++)
      for (const a of [-1, 1]) {
        beam(
          [x + i, height + pitch, z],
          [x + i, height - 0.17, z + 3.73 * a],
          0.09,
          cedar,
        );
        if (i === 3 || ((i === 0 || i === 1) && a === side)) continue;
        for (let j = 0; j < 7; j++) {
          if (rand() < (z > 0 ? 0.23 : 0.08)) continue;
          const pt = (u: number, t: number): P => [
            x + i + u,
            height + pitch + 0.14 - t * (pitch + 0.24),
            z + 3.82 * a * t,
          ];
          quad(
            pt(-0.02, j / 7),
            pt(1.02, j / 7),
            pt(1.02, (j + 1.06) / 7),
            pt(-0.02, (j + 1.06) / 7),
            tint,
            0.74 + 0.33 * rand(),
          );
        }
      }
    if (!detail) return;
    for (const a of [-1, 1]) {
      const v = z + a * 3.51;
      for (let j = -2; j <= 2; j += 2) {
        box(x + j - 0.083, 0, v, 0.167, height, 0.164, bark);
        beam([x + j - 0.88, 1.28, v], [x + j + 0.89, 2.79, v], 0.068, bark);
      }
      box(x, 1.18, v, 6.11, 0.16, 0.17, cedar);
      if (a > 0) vines(x, 3.3, v + 0.14, 4.24);
    }
    // The cups remain on a broken wall shelf. The house itself is empty.
    box(x + side * 2.44, 1.04, z, 0.52, 0.14, 3.15, bark);
    for (let j = -1; j < 2; j++) {
      const u = x + side * 2.44;
      taper(u, 1.17, z + j, 0.14, 0.28, 0.31, 0xb16a46);
      taper(u, 1.48, z + j, 0.28, 0.13, 0.15, 0xc08661);
      taper(u, 1.63, z + j, 0.14, 0.148, 0.073, dark);
    }
  }
  function* surface() {
    for (const w of site.walls) {
      yield;
      if (w.kind === "post") {
        pier(w.x, 0, w.z, w.h, w.w * 0.51, rare);
        continue;
      }
      if (w.kind === "house") {
        stoneWall(w, -0.12, 1.37);
        box(
          w.x,
          1.22,
          w.z,
          w.w,
          w.h - 1.21,
          w.d,
          marsh ? 0x957047 : forest ? 0x907656 : 0xe1c48b,
        );
        if (marsh || forest)
          for (let k = 0; k < 5; k++)
            box(
              w.x,
              1.24 + k * 0.42,
              w.z,
              w.w + 0.071,
              0.091,
              w.d + 0.071,
              bark,
            );
      } else stoneWall(w, -0.1, w.h + 0.1);
    }
    for (const s of [-1, 1]) {
      yield;
      if (rare) {
        for (const k of [-1, 1])
          for (const j of [-1, 1]) {
            const x = 7.9 * s + 2 * k,
              z = j < 0 ? -5.5 : 4.7;
            beam([x, 4.27, z - 2], [x, 4.27, z + 2], 0.18, copper);
          }
      } else if (strong) {
        for (const z of [-5.5, 4.7]) {
          const x = 7.9 * s,
            h = (z > 0 ? 6.6 : 8.9) + (site.wear - 0.5) * s * 2;
          box(x, h, z, 6.85, 0.32, 7.19, mount ? 0xe1e6e7 : stone);
          box(x - s * 2.99, 2.95, z, 0.56, h - 2.95, 3, stone);
          for (let j = -3; j <= 3; j += 1.51) {
            for (const k of [-1, 1]) {
              if (rand() > 0.16)
                box(x + j, h + 0.26, z + 3.24 * k, 0.82, 0.92, 0.72, stone);
              if (Math.abs(j) < 2)
                box(x + 3.03 * k, h + 0.27, z + j, 0.72, 0.92, 0.9, stone);
            }
          }
          if (detail) {
            banner(x, h - 0.16, z + 3.72, 1.38, 3.51);
            for (const k of [-1, 1])
              box(x + k * 1.83, h - 2.67, z + 3.575, 0.26, 1.24, 0.104, dark);
            if (!mount) vines(x, h, z + 3.79, 4);
          }
        }
        banner(s * 3.45, 4.41, 8.33, 1.08, 2.52);
      } else {
        cottage(s * 7.9, 4.7, s);
        cottage(s * 7.9, -5.5, s);
      }
      if (detail) {
        lamp(s * 3.6, 2.67, 1.1);
        banner(s * 2.86, 4.36, -4.05, 0.95, 2.7);
        if (!strong) vines(s * 2.86, 4.59, -4.01, 1.77);
      }
    }
    if (strong) arc(0, 4.37, 7.88, 2.52, 0.62, 0.46, 0, PI, 15, stone);
    portal(0, 0, -4.19, 1.65, limestone);
    box(0, 0.01, -5.16, 3.48, 4.53, 0.1, 0x110f1c);
    if (detail) {
      for (const side of [-1, 1]) lamp(side * 1.91, 1.37, -3.65);
      for (let j = 0; j < 12; j++)
        for (let i = -1; i <= 1; i++) {
          if (j > 2 && rand() < 0.26) continue;
          box(
            i * 1.094,
            -0.074,
            -4.09 + j * 1.32,
            1.042,
            0.089 + rand() * 0.026,
            1.26,
            stone,
            0.83 + 0.17 * rand(),
          );
        }
      for (let j = 0; j < 8; j++) {
        const side = j % 2 ? 1 : -1;
        box(
          side * 1.62,
          0.064,
          -4.93 + j * 0.184,
          0.04,
          0.022,
          0.12,
          accent,
          2,
        );
      }
    }
    // Ruined lookouts above the salt road once bore signal fires.
    if (site.style === "Coastlands") {
      for (const k of [-1, 1]) {
        const h = 9.18 + (site.wear - 0.5) * k * 2;
        taper(7.9 * k, h, -5.5, 2.4, 1.42, 3.54, limestone, 10);
        taper(7.9 * k, h + 3.54, -5.5, 1.66, 1.8, 0.47, copper, 10);
        if (k > 0)
          taper(7.9 * k, h + 4, -5.5, 0.84, 0.42, 1.24, accent, 7, 2.22);
      }
    }
    if (mount) {
      for (const k of [-1, 1]) {
        const h = 9.16 + (site.wear - 0.5) * k * 2;
        taper(k * 7.9, h, -5.5, 3.33, 0.16, 4.24, iron, 4);
        taper(k * 7.9, h + 2.49, -5.5, 1.43, 0.04, 1.97, 0xe1e6e7, 4);
      }
    }
    if (rare) instrument(0, 8.23, -5, 2.42);
    else sun(0, 5.63, -4.17, 0.77, gold);
    if (!detail) return;
    // Worn jambs, the outline of a stair and a pair of receding lights.
    for (let i = 0; i < 5; i++) {
      const l = 1.41 - 0.134 * i,
        t = -5.069 - 0.006 * i;
      box(0, 0.01 + i * 0.087, t, l * 2, 0.056, 0.012, 0x354153);
      for (const side of [-1, 1])
        box(
          l * side,
          0.06 + i * 0.087,
          t,
          0.054,
          2.09 - i * 0.201,
          0.014,
          0x354153,
        );
    }
    for (const side of [-1, 1]) {
      taper(side * 0.75, 1.32, -5.07, 0.064, 0.02, 0.23, accent, 6, 2.2);
      if (!strong && !rare) {
        for (const z of [-5.5, 4.7]) {
          const x = side * 4.53;
          for (const k of [-1, 1]) {
            box(x, 0, z + k * 1.52, 0.23, 3.4, 0.21, bark);
            beam([x, 2.36, z + k * 1.49], [x, 3.24, z + k * 0.62], 0.082, bark);
            box(x, 2.98, z, 0.22, 0.21, 3.34, bark);
          }
          if (marsh) {
            for (let j = 0; j < 4; j++)
              box(
                side * (3.28 + j * 0.36),
                0.015,
                z,
                0.33,
                0.06,
                2.75,
                cedar,
                0.74 + 0.21 * rand(),
              );
          }
          if (forest)
            for (let k = 0; k < 15; k++) {
              const v = z - 3.1 + rand() * 6.2;
              beam(
                [x, 3.5, v],
                [x - side * 0.4, 2.7 - rand(), v + 0.22],
                0.083,
                leaf,
                0.48 + rand() * 0.63,
              );
            }
        }
      }
      for (let i = 0; i < 46; i++) {
        if (i % 10 === 0) yield;
        const x = side * (2.37 + rand() * 2.13),
          z = rand() * 15.9 - 4.23;
        if (rand() < 0.43 || mount) {
          const r = 0.076 + rand() * 0.196;
          taper(
            x,
            -0.06,
            z,
            r,
            r * 0.75,
            0.1 + rand() * 0.12,
            mount ? 0xd4e2eb : stone,
            5,
            0.65 + rand() * 0.25,
          );
        } else
          for (let j = 0; j < 9; j++) {
            const a = j * 2.39,
              b = 0.12 + rand() * 0.26,
              h = 0.16 + rand() * (marsh ? 0.85 : 0.36);
            tri(
              [x - 0.08, -0.03, z],
              [x + 0.09, -0.03, z + 0.11],
              [x + cos(a) * b, h, z + sin(a) * b],
              leaf,
              0.64 + rand() * 0.71,
            );
          }
      }
    }
  }
  function* interior(v: Layout) {
    const tileColor = rare ? 0x70709b : marsh ? 0x617f76 : 0x898681;
    for (const { i, j, room } of v.cells.values()) {
      yield;
      const x = i * 4,
        z = -j * 4 - 2,
        steps = j < 2 || j === 5 || j === 6;
      const n = steps ? 8 : 2;
      for (let k = 0; k < n; k++) {
        const t = z + 2 - ((k + 0.5) * 4) / n;
        for (const a of [-1, 1])
          box(
            x + a,
            stepY(t) - 0.31,
            t,
            1.99,
            0.306,
            4 / n - 0.008,
            tileColor,
            0.64 + rand() * 0.29,
          );
        if (steps)
          box(x, stepY(t), t + 1.86 / n, 3.96, 0.014, 0.036, limestone);
      }
      if (i === 0 || room === "gallery") {
        for (const k of [-1, 1])
          beam(
            [x + k * 1.31, stepY(z - 2) + 0.016, z - 2],
            [x + k * 1.31, stepY(z + 2) + 0.016, z + 2],
            0.035,
            gold,
          );
      }
      box(x, stepY(z) + 6.52, z, 4.04, 0.45, 4.04, dark);
    }
    for (const w of v.walls) {
      yield;
      const y = stepY(w.z);
      if (w.kind === "post") {
        pier(w.x, y, w.z, 6.57, 0.607);
        continue;
      }
      if (w.kind === "apse") continue;
      stoneWall(w, y - 0.64, w.h + 0.86, true);
      if (w.kind === "screen") {
        banner(w.x, y + 3.87, w.z + 0.402, 2.48, 3.43);
        vines(w.x + 1.14 * v.hand, y + 4.72, w.z + 0.57, 1.8);
      }
      if (w.d > w.w && Math.abs(w.z % 8) === 6) {
        const sign = v.cell(w.x + 0.5, w.z) ? 1 : -1;
        lamp(w.x + sign * 0.363, y + 1.63, w.z);
      }
    }
    // South vestibule beyond the transition plane gives the chase camera room.
    box(0, -0.27, 2.5, 4, 0.27, 5, iron);
    box(0, 0, 5, 4.32, 7, 0.38, 0x90d6f1, 2.27);
    for (const s of [-1, 1]) box(2 * s, 0, 2.5, 0.4, 7, 5, stone);
    for (const t of [0, 8, 20, 28]) portal(0, stepY(-t), -t, 1.66, stone);
    for (const z of [-10.07, -17.93, -30.39, -37.61]) {
      yield;
      const a = z < -24 ? v.hall * 4 - 0.48 : 3.86;
      const r = a - 0.46;
      const rise = Math.min(r, 2.41);
      for (let j = 0; j < 18; j++) {
        const rib = (k: number): P => [
          cos((k * PI) / 18) * r,
          stepY(z) + 3.62 + sin((k * PI) / 18) * rise,
          z,
        ];
        beam(rib(j), rib(j + 1), 0.264, limestone);
      }
      for (const side of [-1, 1]) {
        lamp(side * a, stepY(z) + 1.68, z + 0.738);
        banner(side * a, stepY(z) + 5.11, z + 0.724, 1.05, 2.13);
        if (forest || marsh) vines(side * a, stepY(z) + 5.74, z + 0.77, 1.62);
      }
    }
    // End shrine. The central medallion and plinth share the obstruction.
    const h = stepY(-37);
    box(0, h, -37.4, 3.1, 0.38, 1.68, stone);
    box(0, h + 0.38, -37.4, 2.71, 0.78, 1.47, iron);
    box(0, h + 1.16, -37.4, 3, 0.18, 1.61, gold);
    instrument(0, h + 3.6, -37.4, 1.68);
    for (const s of [-1, 1]) {
      banner(s * 2.18, h + 5.73, -39.55, 1.16, 4.54);
      lamp(s * 1.24, h + 1.36, -37.01);
    }
    // The long gallery remembers what each district lost. A hall of
    // grave slabs, a broken water gauge or roots through the foundations.
    yield;
    for (const side of [-1, 1]) {
      for (let j = 0; j < 4; j++) {
        const x = -v.far * 4 * v.hand + side * (1.9 + rand() * 1.7),
          z = -9.5 - j * 2.84;
        if (strong) {
          box(x, -2, z, 1.22, 0.066, 2.45, iron);
          box(x, -1.934, z, 0.13, 0.023, 1.67, gold);
          box(x, -1.934, z - 0.42, 0.62, 0.023, 0.12, gold);
        } else if (marsh || rare) {
          for (let i = 0; i < 6; i++)
            box(
              x,
              -1.996,
              z + i * 0.27,
              0.2 + 0.43 * (i % 2),
              0.016,
              0.082,
              rare ? gold : copper,
              1.72,
            );
        } else {
          const r = 0.44 + rand() * 0.74;
          beam([x, 4.6, z], [x + side * 0.7, 4.3 - r, z + 0.32], 0.173, bark);
          beam(
            [x + side * 0.7, 4.3 - r, z + 0.32],
            [x, 3.4 - r, z + 0.48],
            0.073,
            cedar,
          );
          vines(x, 4.12 - r, z + 0.42, 1.42);
        }
      }
      // Fragments of the collapsed frieze lie at the foot of the piers.
      for (let j = 0; j < 24; j++) {
        const u =
          (j % 2 ? 3.86 : v.hall * 4 - 0.48) * side + (rand() - 0.5) * 2.5;
        const z = (j % 2 ? -17.93 : -37.61) + rand() * 1.7;
        const r = 0.054 + rand() * 0.214;
        taper(
          u,
          stepY(z) - 0.02,
          z,
          r,
          r * 0.77,
          0.05 + 0.34 * r,
          limestone,
          5,
          0.51 + 0.33 * rand(),
        );
      }
    }
    // The concealed archive has a relief of the lost sun above rising water.
    const x = 26 * v.hand,
      y = stepY(-10);
    sun(x, y + 3.27, -11.65, 1.32, accent, 2.2);
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 14; j++) {
        const p = (n: number): P => [
          x - 3.22 + n * 0.46,
          y + 0.72 + i * 0.48 + sin(1.52 * n) * 0.142,
          -11.643,
        ];
        beam(p(j), p(j + 1), 0.052, 0x66e8f1, 1.88);
      }
    for (const a of [-1, 1]) banner(x + 2.47 * a, y + 4.91, -11.62, 1.11, 3.57);
  }
  if (plan) yield* interior(plan);
  else yield* surface();
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.BufferAttribute(pos.slice(0, cursor), 3));
  g.setAttribute("color", new T.BufferAttribute(tint.slice(0, cursor), 3));
  if (!plan) g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}
