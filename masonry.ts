import { wingOf } from "./wings.ts";
import * as T from "three";
import { fort, stepY, type District, type Layout, type Wall } from "./depth.ts";
type P = [number, number, number];
const { sin, cos, PI } = Math;
const gold = 0xb69155,
  limestone = 0xb3a789,
  dark = 0x32353b,
  iron = 0x48545a,
  bark = 0x42352d,
  cedar = 0x705038,
  copper = 0x608c87;
const palettes = {
  Meadows: [0x918674, 0x8e4633, 0x788337],
  Woodland: [0x807d62, 0x366254, 0x567439],
  Mountains: [0x787e85, 0x9b333d, 0x778451],
  Coastlands: [0xb6b099, 0x27758c, 0x638456],
  Marshlands: [0x738378, 0x724275, 0x88a73d],
  Meridian: [0x777384, 0x524660, 0x527b48],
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
  // Silhouettes must agree across the near and distant mesh. Keep major
  // damage independent of the order in which small details are emitted.
  const exposed = site.wear < 0.5 ? -1 : 1;
  function damage(x: number, z: number, part = 0) {
    let h =
      Math.imul(Math.round(x * 100), 374761393) ^
      Math.imul(Math.round(z * 100), 668265263) ^
      Math.imul(part + 1, 1274126177) ^
      Math.floor(site.wear * 1e8);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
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
  // Split hems and broken cords. The faded device is dyed into the cloth.
  function banner(x: number, y: number, z: number, w: number, h: number) {
    const slope = (rand() - 0.5) * 0.49;
    beam(
      [x - w * 0.59, y - slope * 0.5, z],
      [x + w * 0.59, y + slope * 0.5, z],
      0.04,
      bark,
    );
    const hem = Array.from({ length: 13 }, () => 0.48 + 0.49 * rand());
    const pt = (i: number, t: number): P => {
      const u = i / 12 - 0.5;
      return [
        x + w * (u + 0.067 * t * sin(i * 0.43)),
        y + slope * u - h * t,
        z + 0.069 * sin(i * 1.6) + 0.19 * t,
      ];
    };
    for (let i = 0; i < 12; i++) {
      const end = hem[i],
        next = hem[i + 1];
      if (i === 2 || i === 8) continue;
      quad(
        pt(i, 0),
        pt(i + 1, 0),
        pt(i + 1, 0.37),
        pt(i, 0.37),
        cloth,
        0.45 + 0.37 * rand(),
      );
      tri(
        pt(i, 0.37),
        pt(i + 1, 0.37),
        pt(i + 0.58, (end + next) * 0.5),
        cloth,
        0.33 + 0.38 * rand(),
      );
      if (i === 0 || i === 11)
        quad(
          pt(i, 0),
          pt(i + 0.35, 0),
          pt(i + 0.35, 0.36),
          pt(i, 0.36),
          gold,
          0.52,
        );
    }
    for (let i = 0; i < 10; i++) {
      const mark = (j: number, r: number) =>
        pt(6 + cos((j * PI) / 5) * r, 0.21 + 0.042 * r * sin((j * PI) / 5));
      if (i !== 5)
        quad(
          mark(i, 2.1),
          mark(i, 2.55),
          mark(i + 1, 2.55),
          mark(i + 1, 2.1),
          gold,
          0.48,
        );
    }
  }
  function vines(x: number, y: number, z: number, w: number, length = 2.1) {
    if (!detail || mount) return;
    const hanging = plan ? 0x4c6034 : leaf;
    for (let j = 0; j < Math.ceil(w * (plan ? 1.9 : 2.55)) + 1; j++) {
      let u = x + (rand() - 0.5) * w,
        v = y;
      const n = 2 + Math.floor(length * 4.7 * rand()),
        drift = (rand() - 0.5) * 0.114;
      for (let k = 0; k < n; k++) {
        const a = (0.135 + rand() * 0.176) * (1 - (k / n) * 0.62),
          b = k % 2 ? -1 : 1;
        const t = u + drift + 0.067 * sin(k * 0.82 + j),
          h = v - 0.178;
        quad(
          [u - 0.018, v, z],
          [u + 0.023, v, z],
          [t + 0.014, h, z + 0.016],
          [t - 0.012, h, z + 0.016],
          bark,
          0.6,
        );
        const mid: P = [u + b * a * 0.65, v - 0.088, z + 0.115],
          tip: P = [u + b * a * 0.88, v - 0.26, z + 0.054];
        tri(
          [u, v, z],
          [u + b * a * 1.28, v + 0.017, z + 0.04],
          mid,
          hanging,
          0.58 + 0.49 * rand(),
        );
        tri([u, v, z], mid, tip, hanging, 0.4 + 0.49 * rand());
        tri(
          [u + b * a * 1.28, v + 0.017, z + 0.04],
          tip,
          mid,
          hanging,
          0.57 + 0.88 * rand(),
        );
        u = t;
        v = h;
      }
    }
  }
  // Faceted, tipped fragments, sunk at the base so no flat discs float
  // over the stairs.
  function shard(
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    col: number,
  ) {
    const a = rand() * 6.28,
      dx = rand() * 0.36,
      dz = rand() * 0.26;
    const foot: P[] = [],
      top: P[] = [];
    for (let i = 0; i < 5; i++) {
      const t = a + 1.257 * i,
        k = 0.75 + rand() * 0.35,
        u = r * k * cos(t),
        v = r * k * sin(t) * 0.83;
      foot.push([x + u, y - 0.027, z + v]);
      top.push([
        x + u * 0.71 + dx * r,
        y + h * (0.6 + 0.53 * rand()),
        z + v * 0.76 + dz * r,
      ]);
    }
    band(foot, top, col, 0.45 + 0.34 * rand());
    cap(top, mount && !plan ? 0xc1cfce : col, 0.64 + 0.44 * rand());
  }
  function spill(x: number, y: number, z: number, r: number, n: number) {
    for (let j = 0; j < (plan ? n * 0.66 : n); j++) {
      const t = rand() * 6.28,
        k = Math.sqrt(rand()),
        d = (0.11 + 0.45 * (1 - k)) * r;
      const u = x + cos(t) * k * r,
        v = z + sin(t) * k * r;
      shard(u, y, v, d, d * (0.41 + rand() * 0.72), j % 4 ? stone : limestone);
    }
  }
  function weeds(x: number, z: number, h: number) {
    for (let j = 0; j < 14; j++) {
      const a = j * 2.39,
        b = 0.24 + rand() * 0.33,
        r = 0.027 + 0.066 * rand(),
        l = h * (0.25 + 0.75 * rand());
      tri(
        [x - r, 0, z - r],
        [x + r, 0, z + r],
        [x + cos(a) * b, l, z + sin(a) * b],
        j % 4 ? leaf : 0xb39a54,
        0.42 + 0.91 * rand(),
      );
    }
  }
  // Dark branching fissure in the exposed face of a slab.
  function crack(x: number, y: number, z: number, h: number) {
    for (let j = 0; j < 8; j++) {
      const a = x + (rand() - 0.52) * h * 0.29,
        b = y - h * 0.125;
      quad(
        [x - 0.024, y, z],
        [x + 0.024, y, z],
        [a + 0.014, b, z],
        [a - 0.014, b, z],
        dark,
        0.4,
      );
      if (j === 3 || j === 6)
        tri(
          [x - 0.038, y, z],
          [x + 0.038, y, z],
          [x + (j === 3 ? 0.28 : -0.24), b - 0.22, z],
          dark,
          0.5,
        );
      x = a;
      y = b;
    }
  }
  function pier(
    x: number,
    y: number,
    z: number,
    h: number,
    r: number,
    broken = false,
  ) {
    taper(x, y - 0.07, z, r * 1.14, r * 1.14, 0.47, iron);
    const count = Math.max(1, Math.round((h - 0.4) / 0.87));
    for (let k = 0; k < count; k++) {
      const a = k / count,
        b = (k + 1) / count;
      const cx = x + 0.09 * sin(11 * k + z),
        cz = z + 0.055 * cos(k * 6 + x);
      taper(
        cx,
        y + 0.4 + (h - 0.4) * a,
        cz,
        r * (1.04 - 0.23 * a),
        r * (0.99 - 0.23 * b),
        (h - 0.4) / count - 0.019,
        stone,
        8,
        0.6 + 0.42 * damage(x, z, k),
      );
      if (k === count - 1 && broken) {
        for (let i = 0; i < 4; i++)
          shard(
            cx + ((i % 2) - 0.5) * r * 0.65,
            y + h - 0.04,
            cz + (i < 2 ? -0.32 : 0.32) * r,
            r * 0.53,
            r * (0.36 + damage(x, z, i) * 0.75),
            stone,
          );
      }
    }
    if (!broken) {
      taper(x, y + h - 0.52, z, r * 0.9, r * 1.12, 0.19, limestone);
      taper(x, y + h - 0.28, z, r * 1.11, r * 1.22, 0.28, iron);
    }
    if (detail && h > 2.2) {
      crack(x, y + h - 0.25, z + r * 0.88, 1.45);
      if (!mount && damage(x, z) > 0.38)
        vines(x, y + h - 0.22, z + r * 0.95, r * 1.4, 2.6);
    }
  }
  function lamp(x: number, y: number, z: number, lit = false) {
    taper(x, y, z, 0.129, 0.251, 0.26, iron);
    if (!lit) return;
    taper(x, y + 0.24, z, 0.135, 0.028, 0.27, accent, 6, 1.68);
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
    // Keep an intact low foundation over the collision footprint. Build the
    // exposed upper courses in irregular steps, with deep V-shaped breaches.
    const ruin = !inside && w.kind === "keep";
    const gate = ruin && Math.abs(w.x) < 4;
    const back = ruin && w.z < -1.6 && Math.sign(w.x) !== exposed;
    const capHeight = ruin && !back ? Math.min(h, gate ? 3.29 : 2.37) : h;
    put(0, y, 0, l, capHeight, thick, dark);
    const rows = Math.max(2, Math.round(h / (inside ? 0.84 : 0.62))),
      dh = h / rows;
    const columns = Math.max(2, Math.round(l / 1.29));
    const breach = damage(w.x, w.z, 9) * 0.58 + 0.21;
    if (ruin)
      for (let i = 0; i < columns; i++) {
        const u = (i + 0.5) / columns;
        const fraction = back
          ? 1
          : gate
            ? 0.95 + 0.06 * damage(w.x, w.z, i)
            : 0.35 + 0.76 * Math.abs(u - breach) + 0.21 * damage(w.x, w.z, i);
        const n = Math.max(
          Math.ceil(capHeight / dh),
          Math.round(rows * fraction),
        );
        if (!detail) {
          if (n * dh > capHeight)
            put(
              (u - 0.5) * l,
              y + capHeight,
              0,
              l / columns,
              n * dh - capHeight,
              thick,
              stone,
            );
          continue;
        }
        for (let j = 0; j < n; j++) {
          const chipped = j >= n - 2;
          const d = thick + 0.064 + rand() * 0.115;
          const k = ((i + 0.5) * l) / columns - l / 2;
          const shift = chipped ? (rand() - 0.5) * 0.14 : 0;
          const course = dh * (j === n - 1 ? 0.5 + 0.54 * rand() : 0.976);
          put(
            k + shift,
            y + j * dh,
            shift,
            l / columns - 0.017,
            course,
            d,
            stone,
            0.42 + 0.62 * rand(),
          );
          if (j === n - 1) {
            if (mount)
              put(
                k + shift,
                y + j * dh + course - 0.024,
                shift,
                l / columns + 0.02,
                0.14,
                d + 0.047,
                0xd4e1e2,
              );
            else if (wide && rand() < 0.35)
              vines(
                w.x + k,
                y + j * dh + course - 0.09,
                w.z + d * 0.5 + 0.03,
                0.61,
                2.85,
              );
          }
        }
      }
    if (ruin || !detail) return;
    for (let j = 0; j < rows; j++) {
      let a = -l / 2;
      while (a < l / 2 - 0.02) {
        let len = Math.min(
          l / 2 - a,
          (a === -l / 2 && j % 2 ? 0.65 : 1.39) * (0.79 + rand() * 0.41),
        );
        if (l / 2 - a - len < 0.46) len = l / 2 - a;
        const d = thick + 0.064 + 0.079 * rand(),
          t = j === 0 || j === rows - 1 ? iron : stone,
          gain = 0.45 + 0.59 * rand();
        if (sign) {
          const pt = (u: number, b: number): P => [
            w.x + (wide ? u : d * 0.5 * sign),
            y + dh * j + b,
            w.z + (wide ? d * 0.5 * sign : u),
          ];
          const chip = rand() < 0.24 ? rand() * 0.31 + 0.063 : 0.041;
          if (rand() > 0.064) {
            const rim = [
              pt(a + 0.019, 0.015),
              pt(a + len - 0.019, 0.015),
              pt(a + len - 0.019, dh - chip),
              pt(a + len - chip, dh - 0.019),
              pt(a + 0.019, dh - 0.02),
            ];
            cap(rim, t, gain);
          }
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
  }
  function portal(x: number, y: number, z: number, r: number, col: number) {
    for (const a of [-1, 1]) {
      const u = x + a * (r + 0.3);
      for (let i = 0; i < 6; i++)
        box(
          u + 0.047 * sin(i * 3.3 + z),
          y + 0.45 * i,
          z,
          0.59 + 0.14 * rand(),
          0.443,
          0.84 + 0.059 * rand(),
          col,
          0.52 + 0.48 * rand(),
        );
    }
    arc(x, y + 2.67, z, r, 0.62, 0.44, 0, PI, 13, col);
    if (detail) {
      vines(x - 0.77, y + 2.55 + r, z + 0.49, 1.54, 1.54);
      spill(x + 1.99, y, z + 0.67, 0.71, 10);
      spill(x - 2, y, z + 0.67, 0.85, 12);
    }
  }
  function instrument(x: number, y: number, z: number, r: number) {
    arc(x, y, z, r, 0.1 * r, 0.07 * r, -0.92, 1.38, 11, copper);
    arc(x, y, z, r, 0.1 * r, 0.07 * r, 1.94, PI + 1.02, 10, copper);
    for (const a of [-1, 1])
      beam(
        [x + 0.63 * a * r, y - 0.6 * r, z],
        [x + 0.71 * a * r, y - 1.42 * r, z],
        0.066 * r,
        copper,
      );
    arc(
      x,
      y,
      z,
      r * 0.827,
      0.045 * r,
      0.07 * r,
      0.37,
      PI * 1.83,
      24,
      gold,
      0.84,
    );
    for (let i = 0; i < 16; i++) {
      if (i === 4 || i === 9 || i === 12 || i === 14) continue;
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
    const razed = side === (z > 0 ? exposed : -exposed);
    const height = 3.35,
      pitch = forest ? 3.13 : marsh ? 2.36 : 2.08;
    const tile = forest ? 0x42514b : marsh ? 0x96855e : 0x815145;
    // The lee roof sags across its ridge. Opposite it the entire ridge
    // has fallen, leaving exposed gable timbers and splintered eaves.
    const ridge = (u: number) => height + pitch - 0.56 * (1 - (u * u) / 9);
    for (const a of [-1, 1]) {
      const end = x + 3 * a;
      for (const k of [-1, 1])
        beam([end, 0, z + k * 2.99], [end, height, z + k * 3.1], 0.13, bark);
      beam([end, height, z - 3.42], [end, height, z + 3.42], 0.166, bark);
      if (!razed) beam([end, height, z], [end, ridge(3), z], 0.126, cedar);
      else {
        beam(
          [end, height, z - 3.36],
          [end + 0.34, height + 1.57, z - 0.59],
          0.13,
          bark,
        );
        beam(
          [end, height, z + 2.94],
          [end - 0.2, height + 0.52, z + 2.18],
          0.115,
          bark,
        );
      }
    }
    for (let i = -3; i <= 3; i++) {
      if (!razed && i < 3)
        beam([x + i, ridge(i), z], [x + i + 1, ridge(i + 1), z], 0.145, bark);
      for (const a of [-1, 1]) {
        const loss = damage(x + i, z, a);
        if (razed) {
          if (loss < 0.23) continue;
          beam(
            [x + i, height - 0.24, z + 3.59 * a],
            [
              x + i + 0.35 * side,
              height + 0.19 + loss * 1.53,
              z + (3.05 - 2.67 * loss) * a,
            ],
            0.119,
            cedar,
          );
          continue;
        }
        beam(
          [x + i, ridge(i), z],
          [x + i, height - 0.22, z + 3.76 * a],
          0.101,
          cedar,
        );
        if (i === 3 || loss < 0.29) continue;
        for (let j = 0; j < 7; j++) {
          if (damage(x + i, z + a, j) < 0.33) continue;
          const pt = (u: number, t: number): P => [
            x + i + u,
            ridge(i + u) * (1 - t) + (height - 0.29) * t + 0.12,
            z + 3.82 * a * t,
          ];
          quad(
            pt(-0.03, j / 7),
            pt(1.02, j / 7),
            pt(1.02, (j + 1.08) / 7),
            pt(-0.03, (j + 1.03) / 7),
            tile,
            0.56 + 0.42 * rand(),
          );
        }
      }
    }
    if (!detail) return;
    for (const a of [-1, 1]) {
      const v = z + a * 3.51;
      for (let j = -2; j <= 2; j += 2) {
        const h = razed ? 1.69 + rand() * 1.4 : height;
        beam([x + j, 0, v], [x + j + 0.24 * side, h, v], 0.104, bark);
        if (rand() < 0.49)
          beam([x + j - 0.88, 1.28, v], [x + j + 0.89, 2.79, v], 0.068, bark);
      }
      beam([x - 3, 1.18, v], [x + 3, razed ? 0.65 : 1.18, v], 0.09, cedar);
      if (a > 0) {
        if (!razed) vines(x, 3.18, v + 0.14, 4.24, 2.76);
        crack(x + side * 1.33, 2.28, v + 0.003, 1.46);
        spill(x - side * 2.39, 0, v + 0.36, 1.32, 24);
        beam(
          [x - side * 2.56, 0.09, v + 1.11],
          [x - side * 0.36, 2.15, v + 0.15],
          0.137,
          bark,
        );
        if (razed)
          beam(
            [x - side * 3.09, 3.19, v],
            [x + side * 0.78, 0.15, v + 0.71],
            0.152,
            cedar,
          );
      }
    }
    // A single survivor and terracotta fragments at the foot of the shelf.
    const u = x + side * 2.44;
    box(u, 1.04, z, 0.52, 0.14, 3.15, bark);
    taper(u, 1.17, z, 0.14, 0.28, 0.31, 0x985e43);
    taper(u, 1.48, z, 0.28, 0.13, 0.15, 0xc08661);
    taper(u, 1.63, z, 0.14, 0.148, 0.073, dark);
    for (let j = 0; j < 7; j++)
      shard(u - side * rand(), 0, z + rand(), 0.14, 0.09, 0xb36a48);
  }
  function* surface() {
    for (const w of site.walls) {
      yield;
      if (w.kind === "post") {
        const snapped = rare
          ? damage(w.x, w.z) < 0.72
          : Math.sign(w.x) === exposed;
        const h = snapped ? 0.79 + damage(w.x, w.z, 2) * 1.52 : w.h;
        pier(w.x, 0, w.z, h, w.w * 0.51, snapped);
        if (detail && snapped) spill(w.x, 0, w.z, 0.95, 10);
        continue;
      }
      if (w.kind === "house") {
        stoneWall(w, -0.12, 1.4);
        const horizontal = w.w > w.d;
        const razed = Math.sign(w.x) === (w.z > 0 ? exposed : -exposed);
        const plaster = marsh ? 0x786146 : forest ? 0x786653 : 0xc2aa85;
        const n = Math.ceil(Math.max(w.w, w.d) / 0.68);
        for (let i = 0; i < n; i++) {
          const length = Math.max(w.w, w.d) / n,
            off = (i + 0.5 - n * 0.5) * length;
          const h = razed ? 0.11 + damage(w.x, w.z, i) * 1.42 : w.h - 1.22;
          box(
            w.x + (horizontal ? off : 0),
            1.24,
            w.z + (horizontal ? 0 : off),
            horizontal ? length : w.w,
            h,
            horizontal ? w.d : length,
            plaster,
            0.66 + 0.24 * damage(w.x, w.z, 17 + i),
          );
        }
        if (!razed && (marsh || forest))
          for (let k = 0; k < 4; k++)
            box(
              w.x,
              1.24 + k * 0.37,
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
        // Sections of the colonnade lie half buried where the shafts snapped.
        for (const z of [-5.5, 4.7]) {
          beam(
            [s * 6.37, 0.11, z + 0.94],
            [s * 9.39, 0.24, z - 0.44],
            0.39,
            stone,
          );
          if (detail) spill(s * 6.48, 0, z + 0.87, 1.04, 18);
        }
      } else if (strong) {
        const x = 7.9 * s,
          h = 8.9 + (site.wear - 0.5) * s * 2;
        if (s !== exposed) {
          box(x, h - 0.23, -5.5, 6.85, 0.44, 7.19, mount ? 0xd4e1e2 : stone);
          for (let j = -3; j <= 3; j += 1.5)
            if (damage(x + j, 0) > 0.38)
              box(x + j, h + 0.2, -2.26, 0.78, 0.62, 0.75, stone);
          if (detail) banner(x, h - 0.24, -1.77, 1.4, 3.77);
        }
        for (const z of [-5.5, 4.7]) {
          const u = x - s * 2.99;
          beam([u, 2.98, z - 1.76], [u, 3.11, z + 1.7], 0.31, bark);
          if (detail) {
            spill(x, 0, z + 2.24, 1.18, 19);
            crack(x - s * 1.61, 2.3, z + 3.57, 2.24);
          }
        }
        if (detail && s !== exposed) banner(s * 3.45, 3.87, 8.36, 1.27, 2.98);
        if (detail) spill(s * 3.86, 0, 8.37, 1.57, 28);
      } else {
        cottage(s * 7.9, 4.7, s);
        cottage(s * 7.9, -5.5, s);
      }
      if (detail) {
        if (s !== exposed) banner(s * 2.86, 4.36, -4.05, 0.95, 2.7);
        vines(s * 2.86, 4.59, -4.01, 1.77, 3.35);
      }
    }
    if (strong) {
      // A broken springing on either side of the fallen gate arch.
      arc(
        0,
        4.04,
        7.88,
        2.52,
        0.62,
        0.46,
        0,
        exposed > 0 ? 0.27 : 0.84,
        4,
        stone,
      );
      arc(
        0,
        4.04,
        7.88,
        2.52,
        0.62,
        0.46,
        PI - (exposed > 0 ? 0.82 : 0.33),
        PI,
        4,
        stone,
      );
    }
    portal(0, 0, -4.19, 1.65, limestone);
    box(0, 0.01, -5.16, 3.48, 4.53, 0.1, 0x110f1c);
    if (detail) {
      for (const side of [-1, 1]) lamp(side * 1.91, 1.37, -3.65);
      for (let j = 0; j < 13; j++)
        for (let i = -1; i <= 1; i++) {
          if (rand() < 0.14 + j * 0.043) continue;
          const x = i * 1.13 + (rand() - 0.5) * 0.24,
            z = -4.05 + j * 1.21 + rand() * 0.16;
          const rim: P[] = [
            [-0.55, -0.56],
            [0.28, -0.58],
            [0.54, -0.27],
            [0.51, 0.5],
            [-0.42, 0.55],
            [-0.53, 0.39],
          ].map(([u, v]) => [
            x + u * (0.87 + 0.16 * rand()),
            0.017 + 0.044 * rand(),
            z + v,
          ]);
          cap(rim, stone, 0.42 + 0.45 * rand());
          if (!mount && j > 2 && rand() < 0.44) weeds(x + 0.49, z, 0.31);
        }
    }
    // Ruined lookouts above the salt road once bore signal fires.
    if (site.style === "Coastlands") {
      for (const k of [-1, 1]) {
        if (k === exposed) continue;
        const h = 9.11 + (site.wear - 0.5) * k * 2;
        taper(7.9 * k, h, -5.5, 2.4, 1.42, 3.54, limestone, 10);
        taper(7.9 * k, h + 3.54, -5.5, 1.66, 1.8, 0.47, copper, 10);
        taper(7.9 * k, h + 4, -5.5, 1.04, 0.91, 0.35, iron);
      }
    }
    if (mount) {
      for (const k of [-1, 1]) {
        if (k === exposed) continue;
        const h = 9.11 + (site.wear - 0.5) * k * 2;
        taper(k * 7.9, h, -5.5, 3.33, 0.16, 4.24, iron, 4);
        taper(k * 7.9, h + 2.49, -5.5, 1.43, 0.04, 1.97, 0xe1e6e7, 4);
      }
    }
    if (rare) instrument(0, 8.23, -5, 2.42);
    else sun(0, 4.82, -4.17, 0.54, copper);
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
      for (let j = 0; j < 8; j++) {
        yield;
        const x = side * (2.31 + rand() * 2.13),
          z = j * 2.12 - 3.88;
        spill(x, 0, z, 0.64 + rand() * 0.74, 9);
        if (!mount)
          for (let k = 0; k < 7; k++) {
            const u = x - side * rand() * 1.87;
            weeds(
              u,
              z + rand() * 1.61,
              (marsh ? 1.32 : 0.78) * (0.35 + rand()),
            );
          }
      }
      if (!strong && !rare) {
        beam([side * 3.78, 0.11, 9.37], [side * 2.23, 0.26, 6.16], 0.14, bark);
        beam([side * 3.16, 0.13, 7.93], [side * 4.52, 0.38, 8.63], 0.12, cedar);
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
        // A continuous subfloor seals the seams between chipped slabs.
        // On stairs keep the original closed risers.
        for (const a of [-1, 1]) {
          const gain = 0.64 + rand() * 0.29;
          if (steps)
            box(
              x + a,
              stepY(t) - 0.31,
              t,
              1.99,
              0.306,
              4 / n - 0.008,
              tileColor,
              gain,
            );
          else {
            const y = stepY(t) - 0.004;
            quad(
              [x + a - 0.987, y, t - 0.984],
              [x + a + 0.987, y, t - 0.984],
              [x + a + 0.987, y, t + 0.984],
              [x + a - 0.987, y, t + 0.984],
              tileColor,
              gain,
            );
          }
        }
        if (!steps && rand() < 0.43) {
          const side = rand() < 0.5 ? 1 : -1;
          let u = x + side * 2,
            v = t;
          for (let l = 0; l < 6; l++) {
            const du = u - side * (0.14 + 0.27 * rand()),
              dv = v + (rand() - 0.5) * 0.49;
            const y = stepY(t) + 0.003;
            quad(
              [u, y, v - 0.017],
              [u, y, v + 0.017],
              [du, y, dv + 0.018],
              [du, y, dv - 0.018],
              dark,
              0.26,
            );
            u = du;
            v = dv;
          }
        }
        if (steps)
          box(x, stepY(t), t + 1.86 / n, 3.96, 0.014, 0.036, limestone);
      }
      if (!steps) box(x, stepY(z) - 0.31, z, 4, 0.28, 4, iron, 0.53);
      // Worn brass arrowheads point uphill at the main junctions.
      if (i === 0 && (j === 1 || j === 3 || j === 7))
        for (const side of [-1, 1])
          beam(
            [side * 0.48, stepY(z - 0.2) + 0.045, z - 0.2],
            [0, stepY(z + 0.35) + 0.045, z + 0.35],
            0.066,
            gold,
          );
      if (i === 0 || room === "gallery") {
        for (const k of [-1, 1])
          if (damage(x + k, z) > 0.21)
            beam(
              [x + k * 1.31, stepY(z - 2) + 0.016, z - 2],
              [x + k * 1.31, stepY(z + 2) + 0.016, z + 2],
              0.035,
              gold,
            );
      }
      const breach = room === "annex" && i * v.hand === 4 && j === 3;
      const ha = stepY(z) + 6.52;
      if (breach) {
        // A broken shaft opens into the daylight. Hang roots away from the walking surface.
        for (const side of [-1, 1]) {
          box(x + side * 1.61, ha, z, 0.84, 0.45, 4.04, dark);
          box(x, ha, z + side * 1.61, 2.42, 0.45, 0.84, dark);
          beam(
            [x + side, ha, z],
            [x + 0.78 * side, ha - 1.8, z + 0.3],
            0.091,
            bark,
          );
          beam(
            [x + 0.78 * side, ha - 1.8, z + 0.3],
            [x + side * 0.6, ha - 2.6, z + 0.72],
            0.033,
            bark,
          );
        }
        for (let k = 1; k <= 3; k++) {
          for (const side of [-1, 1])
            box(x + side * 1.32, ha + k, z, 0.26, 1, 2.7, stone);
          for (const side of [-1, 1])
            box(x, ha + k, z + side * 1.32, 2.45, 1, 0.26, stone);
        }
        box(x, ha + 3.5, z, 2.6, 0.14, 2.6, 0xa3e7ff, 2.2);
      } else box(x, ha, z, 4.04, 0.45, 4.04, dark);
      // Three tide cuts point to the concealed turn.
      if (room === "secret" || breach)
        for (let k = 0; k < 3; k++)
          box(
            x,
            stepY(z) + 0.02,
            z + 0.26 * k,
            1.24 - k * 0.19,
            0.026,
            0.058,
            gold,
          );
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
      if (w.kind === "keep" && w.w > w.d && v.cell(w.x, w.z + 0.5)) {
        const front = w.z + 0.295;
        if (rand() < 0.69) crack(w.x, y + 3.46, front, 2.87);
        if (rand() < 0.53) vines(w.x, y + 6.53, front, 3.51, 3.75);
        spill(w.x, y, w.z + 0.65, 0.96, 10);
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
    // The inlaid compass on the landing links both interiors in a district.
    const hue = wingOf(site).ink;
    for (let k = 0; k < 12; k++) {
      const p = (i: number): P => {
        const a = (PI * i) / 6,
          z = -4.4 + cos(a) * (i % 2 ? 0.55 : 1.34);
        return [sin(a) * (i % 2 ? 0.55 : 1.34), stepY(z) + 0.11, z];
      };
      beam(p(k), p(k + 1), 0.055, hue, 2.2);
    }
    if (v.theme) {
      const { ink, emblem } = v.theme;
      const bx = v.anchors.boss.x;
      for (const t of [0, 8]) portal(0, stepY(-t), -t, 1.66, stone);
      for (const x of [-3.86, 3.86, bx - 3.52, bx + 3.52]) {
        const z = Math.abs(x) === 3.86 ? -10.07 : -30.39;
        lamp(x, stepY(z) + 1.7, z + 0.72);
      }
      box(bx, stepY(-37), -37.4, 3.1, 1.92, 1.68, stone);
      for (const i of [-1, 0, 1])
        shard(
          bx + i * 0.81,
          stepY(-37) + 1.92,
          -37.4,
          0.39,
          i ? 1.2 : 2.1,
          ink,
        );
      // Suspended relics, repeated in the chapter house and the lower shrine.
      for (const [x, z] of [
        [0, -12],
        [bx, -32],
        [-4 * v.far * v.hand, -14],
        [16 * v.hand, -16],
      ]) {
        yield;
        const y = stepY(z);
        for (const side of [-1, 1]) {
          beam([x + side * 2.96, y + 4.4, z], [x, y + 5.94, z], 0.21, bark);
          beam([x + side * 2.96, y + 4.16, z], [x, y + 5.7, z], 0.046, ink, 2);
        }
        function icon(u: number, h: number, r: number) {
          const a = x + u,
            b = y + h;
          beam([a, b, z], [a, y + 6.6, z], 0.039, gold);
          switch (emblem) {
            case "flue":
              taper(a, b, z, r * 0.72, r, 2, iron);
              taper(a, b - 0.12, z, r * 0.71, r * 0.75, 0.15, ink, 2 * 6, 2.7);
              for (let i = -1; i <= 1; i++)
                beam(
                  [a + i * 0.23, b + 0.2, z + 0.4],
                  [a + i * 0.23, b + 1.6, z + 0.56],
                  0.043,
                  ink,
                  2,
                );
              break;
            case "bell":
              taper(a, b, z, r, r * 0.54, r * 1.3, gold);
              taper(a, b, z, r * 1.1, r * 1.07, 0.11, ink, 12, 2.1);
              taper(a, b - 0.26, z, 0.11, 0.16, 0.32, cedar);
              break;
            case "vial":
              taper(a, b, z, r * 0.45, r, r, ink, 8, 2);
              taper(a, b + r, z, r, 0.12, r * 0.73, copper);
              taper(a, b + r * 1.73, z, 0.12, 0.12, 0.32, gold);
              break;
            case "book":
              for (let i = 0; i < 3; i++)
                box(a, b + i * 0.37, z, 1.23, 0.056, 0.82, cedar);
              for (let i = 0; i < 7; i++)
                box(
                  a - 0.52 + i * 0.17,
                  b + 0.06,
                  z,
                  0.145,
                  0.47 + rand() * 0.2,
                  0.37,
                  i % 3 ? bark : ink,
                  i % 3 ? 1 : 2,
                );
              break;
            case "root":
              for (let i = -2; i <= 2; i++) {
                beam(
                  [a, b + 2.4, z],
                  [a + i * 0.19, b + 0.56, z + i * 0.18],
                  0.125,
                  bark,
                );
                vines(a + i * 0.19, b + 0.6, z + i * 0.18, 0.9);
                taper(
                  a + i * 0.19,
                  b + 0.39,
                  z + i * 0.18,
                  0.045,
                  0.12,
                  0.23,
                  ink,
                  5,
                  2,
                );
              }
              break;
            case "ear":
              for (let i = 0; i < 7; i++)
                beam(
                  [a, b + i * 0.14, z],
                  [a + (i % 2 ? 1 : -1) * 0.36, b + 0.54 + i * 0.14, z],
                  0.117,
                  ink,
                  1.65,
                );
              break;
            case "prism":
              for (let i = -1; i <= 1; i++)
                taper(
                  a + i * 0.34,
                  b + 0.35 * Math.abs(i),
                  z,
                  0.015,
                  0.24,
                  1.42,
                  ink,
                  5,
                  2.2,
                );
              break;
            case "bone":
              for (const side of [-1, 1])
                for (let k = 0; k < 6; k++) {
                  const arc = (i: number): P => [
                    a + side * 1.43 * sin(0.29 * i),
                    b + 0.12 + 1.36 * cos(0.29 * i),
                    z + i * 0.06,
                  ];
                  beam(arc(k), arc(k + 1), 0.163 - k * 0.016, limestone);
                }
              break;
            default: {
              const hive = emblem === "hive",
                count = hive ? 6 : 28;
              const pt = (i: number): P => {
                const angle =
                  ((2 * PI * i) / count) * (emblem === "shell" ? 2 : 1);
                const size = r * (emblem === "shell" ? i / count : 1);
                return [
                  a + size * sin(angle),
                  b + 0.69 + size * cos(angle),
                  z + size * 0.24 * sin(angle),
                ];
              };
              for (let i = 0; i < count; i++)
                beam(pt(i), pt(i + 1), hive ? 0.109 : 0.062, ink, 2.3);
              taper(a, b + 0.54, z, 0.19, 0.11, 0.3, gold);
            }
          }
        }
        for (let i = -1; i <= 1; i++)
          icon(
            i * (emblem === "bone" ? 1.38 : 1.21),
            3.35 + 0.37 * Math.abs(i),
            i ? 0.46 : 0.72,
          );
      }
      return;
    }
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
        if (z === -17.93 || z === -30.39) {
          if (j >= (exposed > 0 ? 4 : 6) && j < (exposed > 0 ? 12 : 14))
            continue;
        }
        beam(
          rib(j),
          rib(j + 1),
          0.213 + 0.074 * rand(),
          limestone,
          0.55 + 0.44 * rand(),
        );
      }
      for (const side of [-1, 1]) {
        lamp(
          side * a,
          stepY(z) + 1.68,
          z + 0.738,
          side === (z === -17.93 || z === -37.61 ? -1 : 1),
        );
        if (side === exposed)
          banner(side * a, stepY(z) + 5.11, z + 0.724, 1.05, 2.38);
        else vines(side * a, stepY(z) + 5.7, z + 0.77, 1.62, 3.55);
        if (z === -17.93 || z === -30.39) {
          spill(side * (a - 0.55), stepY(z), z + 0.78, 1.57, 32);
          const x = side * (a - 0.91);
          beam(
            [x, stepY(z) + 0.1, z + 0.23],
            [x - side * 0.43, stepY(z) + 0.29, z + 2.32],
            0.223,
            stone,
          );
        }
        // Roots descend where stone vaulted ribs have given way.
        const u = side * a * 0.62,
          h = stepY(z) + 6.62;
        for (let i = 0; i < 3; i++) {
          const dx = rand() * 1.14,
            l = rand() * 1.25 + 0.81;
          beam(
            [u + dx, h, z],
            [u + dx + 0.36 * side, h - l, z + 0.41],
            0.079,
            bark,
          );
          beam(
            [u + dx + 0.36 * side, h - l, z + 0.41],
            [u + dx, h - l - 0.51, z + 0.64],
            0.046,
            bark,
          );
        }
      }
    }
    // End shrine. The central medallion and plinth share the obstruction.
    const h = stepY(-37);
    box(0, h, -37.4, 3.1, 0.38, 1.68, stone);
    box(0, h + 0.38, -37.4, 2.71, 0.78, 1.47, iron);
    box(0, h + 1.16, -37.4, 3, 0.18, 1.61, gold);
    instrument(0, h + 3.6, -37.4, 1.68);
    for (const s of [-1, 1]) {
      if (s === exposed) banner(s * 2.18, h + 5.73, -39.55, 1.16, 4.54);
      else vines(s * 2.18, h + 6.54, -39.55, 2.37, 4.45);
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
      spill(side * 2.35, h, -37.4, 1.33, 26);
    }
    // The concealed archive has a relief of the lost sun above rising water.
    const x = 26 * v.hand,
      y = stepY(-10);
    sun(x, y + 3.27, -11.65, 1.32, gold, 1.22);
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 14; j++) {
        const p = (n: number): P => [
          x - 3.22 + n * 0.46,
          y + 0.72 + i * 0.48 + sin(1.52 * n) * 0.142,
          -11.643,
        ];
        if (j !== (3 + i * 5) % 14) beam(p(j), p(j + 1), 0.052, 0x68c5cc, 1.02);
      }
    banner(x + 2.47, y + 4.91, -11.62, 1.11, 3.57);
    vines(x - 2.37, y + 6.53, -11.62, 2.62, 4.36);
    crack(x - 1.11, y + 5.24, -11.57, 4.17);
    spill(x - 2.52, y, -10.97, 1.33, 22);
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
