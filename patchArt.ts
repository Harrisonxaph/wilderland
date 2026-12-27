import * as T from "three";
import type { Variety } from "./resources.ts";

type P = [number, number, number];
const { sin, cos, PI } = Math;

// A whole clump is a single low-poly instance. The two sides of each folded
// leaf and the different courses of a cap carry their own colours.
export function patchGeometry(kind: Variety) {
  const pos: number[] = [],
    tint: number[] = [],
    color = new T.Color();
  function tri(a: P, b: P, c: P, tone: number, k = 1) {
    pos.push(...a, ...b, ...c);
    color.set(tone).multiplyScalar(k);
    for (let i = 0; i < 3; i++) tint.push(color.r, color.g, color.b);
  }
  function offset(p: P, angle: number, r: number, h: number): P {
    return [p[0] + cos(angle) * r, p[1] + h, p[2] + sin(angle) * r];
  }
  function band(a: P, r: number, b: P, s: number, n: number, tone: number) {
    for (let i = 0; i < n; i++) {
      const v = (i * 2 * PI) / n,
        w = ((i + 1) * 2 * PI) / n;
      const l = offset(a, v, r, 0),
        m = offset(a, w, r, 0),
        u = offset(b, v, s, 0),
        t = offset(b, w, s, 0);
      if (r) tri(l, u, m, tone, 0.83 + 0.17 * (i % 2));
      if (s) tri(m, u, t, tone);
    }
  }
  function bud(p: P, r: number, h: number, tone: number, n = 5) {
    band(offset(p, 0, 0, -h), 0, p, r, n, tone);
    band(p, r, offset(p, 0, 0, h), 0, n, tone);
  }
  function leaf(
    p: P,
    a: number,
    r: number,
    h: number,
    w: number,
    tone: number,
  ) {
    const tip = offset(p, a, r, h),
      mid = offset(p, a, 0.5 * r, h * 0.55 + 0.05);
    const l = offset(mid, a + PI / 2, w, -0.035),
      m = offset(mid, a - PI / 2, w, -0.035);
    tri(p, l, mid, tone, 0.61);
    tri(p, mid, m, tone, 0.78);
    tri(mid, l, tip, tone);
    tri(mid, tip, m, tone, 1.18);
  }
  const origin: P = [0, -0.08, 0];
  if (kind === "windfall" || kind === "tangle") {
    // Bark facets, paired heartwood rings and snapped limbs. Rotate each
    // branch's section out of the horizontal plane to keep the end grain round.
    const tangled = kind === "tangle";
    function branch(
      p: P,
      a: number,
      len: number,
      r: number,
      rise: number,
      tone: number,
    ) {
      // Only the large logs need end-grain rings. Branch bases are inside the log.
      const sides = len < 0.5 ? 4 : 6;
      const ring = (t: number, i: number, k: number): P => {
        const angle = (i * 2 * PI) / sides,
          radius = k * r * (1 - 0.46 * t);
        const q = offset(p, a, t * len, t * rise + sin(angle) * radius);
        return offset(q, a + PI / 2, cos(angle) * radius, 0);
      };
      for (let i = 0; i < sides; i++) {
        const l = ring(0, i, 1),
          m = ring(0, i + 1, 1),
          u = ring(1, i, 1),
          v = ring(1, i + 1, 1);
        tri(l, m, u, tone, i % 2 ? 0.74 : 1);
        tri(m, u, v, tone, 0.94);
        if (sides === 4) {
          tri(u, v, ring(1, i, 0), 0xe9ba77);
          continue;
        }
        for (const t of [0, 1]) {
          const x = ring(t, i, 0.76),
            y = ring(t, i + 1, 0.76);
          tri(t ? u : l, x, y, 0xe9ba77);
          tri(t ? u : l, t ? v : m, y, 0xc58954);
          tri(x, y, ring(t, i, 0), 0xab5b31);
        }
      }
    }
    for (let i = 0; i < (tangled ? 4 : 3); i++) {
      const a = i * (tangled ? 1.31 : 2.86),
        r = (tangled ? 0.096 : 0.18) - 0.014 * i;
      const p = offset(origin, a, -0.57, 0.14 + 0.072 * i);
      branch(p, a, 1.22, r, 0.06 * i, i % 2 ? 0x66412c : 0x815133);
      const knot = offset(p, a, 0.31 + 0.11 * i, 0.025 * i);
      branch(knot, a + 1.6, 0.24, r * 0.54, 0.32, 0x68472c);
      if (tangled) {
        bud(offset(knot, a + 1.6, 0.21, 0.29), 0.076, 0.105, 0xffac32);
        for (let j = 0; j < 4; j++)
          leaf(
            offset(knot, a + 1.6, 0.24, 0.31),
            a + 1.2 * j,
            0.21,
            0.13,
            0.048,
            0x87a34a,
          );
      } else {
        for (let j = 0; j < 3; j++)
          bud(offset(knot, a + 1.5, 0.1 * j, r), 0.115, 0.08, 0x87964e);
      }
    }
  } else if (kind === "seam" || kind === "shellstone") {
    const pale = kind === "shellstone";
    for (let i = 0; i < 6; i++) {
      const a = i * 2.4,
        p = offset(origin, a, i ? 0.37 : 0, 0.14);
      const shoulder = offset(p, a, 0.055, i ? 0.09 + 0.05 * (i % 3) : 0.32);
      const r = i ? 0.18 : 0.31;
      band(
        offset(p, 0, 0, -0.18),
        r * 1.27,
        shoulder,
        r,
        6,
        pale ? 0xad9b8a : 0x51474a,
      );
      const lip = offset(shoulder, a, -0.03, 0.057);
      band(
        shoulder,
        r,
        lip,
        r * 0.91,
        6,
        pale ? 0xffefcf : i % 2 ? 0xd07942 : 0x50ac91,
      );
      band(
        lip,
        r * 0.91,
        offset(lip, a, -0.02, 0.13),
        0,
        6,
        pale ? 0xcbbfa6 : 0x776057,
      );
      bud(
        offset(lip, a, r * 0.8, 0.02),
        0.085,
        0.14,
        pale ? (i % 2 ? 0xf9f3ff : 0xb391e8) : i % 2 ? 0x79c4a4 : 0xf09952,
      );
    }
    if (pale) {
      const hinge: P = [0, 0.17, 0.35];
      for (let i = -5; i < 5; i++) {
        const edge = (j: number): P => [
          0.185 * sin(j * 0.26),
          0.31 + 0.18 * cos(j * 0.26),
          0.37 + 0.024 * (j % 2),
        ];
        tri(hinge, edge(i), edge(i + 1), i % 2 ? 0xffecd4 : 0xd08b64);
      }
    }
  } else if (kind === "amethyst") {
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4,
        p = offset(origin, a, i === 0 ? 0 : 0.28, 0.14);
      const q = offset(p, a, 0.11, i === 0 ? 0.52 : 0.16 + 0.12 * (i % 3));
      const r = i === 0 ? 0.168 : 0.11;
      const stone = i % 2 ? 0x9379b7 : 0x73588e;
      band(offset(p, a, 0, -0.2), r * 1.17, q, r, 5, stone);
      band(q, r, offset(q, a, 0.045, 0.18), 0, 5, i % 2 ? 0xe8c5ff : 0xbe9ae6);
      bud(offset(origin, a, 0.37, 0.11), 0.19, 0.18, 0x64606c);
    }
  } else if (kind === "shell") {
    // Fan ribs and scalloped lips, half sunk into a shingle bed.
    for (let i = 0; i < 5; i++) {
      const a = 2.4 * i,
        p = offset(origin, a, 0.138, 0.14 + 0.03 * (i % 2));
      const r = 0.27 + 0.058 * (i % 3);
      const point = (n: number, k: number) =>
        offset(
          p,
          a + (n - 7) * 0.135,
          r * k,
          0.072 * sin(k * PI) + 0.086 * k + (n % 2 ? 0.02 : 0),
        );
      for (let j = 0; j < 14; j++) {
        const u = point(j, 0.74),
          v = point(j + 1, 0.74),
          l = point(j, 1),
          m = point(j + 1, 1);
        tri(p, u, v, j % 2 ? 0xe7a475 : 0xffe6c6);
        tri(u, l, m, 0xffeee0);
        tri(v, u, m, 0xffd5a5);
        tri(l, m, offset(p, 0, 0, -0.11), 0xad6951);
      }
    }
  } else if (kind === "morel") {
    for (let i = 0; i < 4; i++) {
      const a = i * 2.4,
        k = 1 - i * 0.09,
        p = offset(origin, a, i ? 0.29 : 0, 0);
      let ring = offset(p, a, 0.015, 0.24 * k);
      band(offset(p, 0, 0, -0.12), 0.08 * k, ring, 0.06 * k, 6, 0xffe6ae);
      for (const [h, r, s, tone] of [
        [0.28, 0.06, 0.148, 0x855425],
        [0.38, 0.148, 0.154, 0xedb442],
        [0.415, 0.154, 0.132, 0x9c5e1a],
        [0.51, 0.132, 0.102, 0xffca61],
        [0.55, 0.102, 0.085, 0x976327],
        [0.66, 0.085, 0, 0xe9a33b],
      ]) {
        const end = offset(p, a, 0.08 * h, h * k);
        band(ring, r * k, end, s * k, 7, tone);
        ring = end;
      }
    }
  } else if (kind === "bolete") {
    for (let i = 0; i < 5; i++) {
      const a = i * 2.4,
        k = 1 - 0.12 * i,
        p = offset(origin, a, i ? 0.37 : 0, 0.04);
      const cap = offset(p, a, 0.053, 0.39 * k);
      const rim = offset(cap, a, 0, 0.058 * k);
      const top = offset(rim, a, -0.024, 0.119 * k);
      band(offset(p, 0, 0, -0.17), 0.09 * k, cap, 0.05 * k, 6, 0xf5dfad);
      band(cap, 0.05 * k, rim, 0.24 * k, 8, 0xf2bc69);
      band(rim, 0.24 * k, top, 0.18 * k, 8, i % 2 ? 0xbc5723 : 0x9e391c);
      band(top, 0.18 * k, offset(top, a, 0.01, 0.054 * k), 0, 8, 0xed8933);
    }
  } else if (kind === "bramble" || kind === "bilberry") {
    const berry = kind === "bilberry";
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4,
        p = offset(origin, a, 0.16, 0),
        q = offset(
          p,
          a,
          berry ? 0.18 : 0.3,
          0.52 + (berry ? 0.17 : 0.22) * (i % 3),
        );
      band(p, 0.026, q, 0.014, 3, 0x633824);
      for (let j = 0; j < 6; j++) {
        const base = offset(
          p,
          a,
          (berry ? 0.18 : 0.3) * (1 - j * 0.15),
          (q[1] - p[1]) * (1 - j * 0.15),
        );
        leaf(
          base,
          a + 2.42 * j,
          berry ? 0.22 : 0.29,
          0.12,
          berry ? 0.11 : 0.13,
          berry ? 0x568040 : 0x75943a,
        );
      }
      for (let j = 0; j < 4; j++)
        bud(
          offset(q, a + 2.4 * j, 0.097, -0.06 * (j % 3)),
          0.069,
          0.08,
          berry ? (j % 3 ? 0x6566bb : 0x34295e) : j % 3 ? 0x432536 : 0xc83648,
        );
    }
  } else {
    const iris = kind === "iris",
      cotton = kind === "cotton",
      holly = kind === "holly",
      gold = kind === "saxifrage";
    const green = holly ? 0x69948a : gold ? 0x78914b : 0x789939;
    const petals = iris ? 0xad84f8 : gold ? 0xffbd19 : 0xfb4924;
    for (let i = 0; i < 15; i++)
      leaf(
        origin,
        i * 2.4,
        0.31 + (i % 3) * 0.1,
        iris || cotton ? 0.45 + 0.13 * (i % 4) : 0.25 + 0.06 * (i % 2),
        iris || cotton ? 0.039 : 0.094,
        green,
      );
    for (let i = 0; i < (iris ? 4 : 6); i++) {
      const a = i * 2.4,
        p = offset(origin, a, 0.16, 0),
        h = (gold ? 0.53 : holly ? 0.58 : 0.77) + 0.12 * (i % 3);
      const head = offset(p, a, 0.16, h);
      band(p, 0.021, head, 0.012, 3, green);
      if (cotton) {
        bud(head, 0.084, 0.12, 0xfff8d3, 7);
      } else if (holly) {
        for (let j = 0; j < 7; j++)
          leaf(head, a + j * 0.9, 0.166, -0.05, 0.045, 0x91bfc1);
        bud(offset(head, a, 0, 0.06), 0.099, 0.153, 0x667cc9, 7);
      } else {
        const n = iris ? 3 : gold ? 5 : 6;
        for (let j = 0; j < n; j++) {
          const angle = a + (j * PI * 2) / n;
          const l = offset(head, angle - 0.59, 0.134, 0.083),
            m = offset(head, angle + 0.59, 0.134, 0.083);
          const t = offset(
            head,
            angle,
            iris ? 0.205 : 0.171,
            iris ? -0.045 : 0.109,
          );
          tri(head, l, m, petals, 0.88);
          tri(l, t, m, petals, 1.18);
          if (iris) leaf(head, angle + 0.7, 0.043, 0.19, 0.05, 0x855bd4);
        }
        bud(
          offset(head, a, 0, 0.057),
          0.053,
          0.052,
          gold ? 0xd46411 : iris ? 0xffcb47 : 0x411429,
        );
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(tint, 3));
  geo.computeVertexNormals();
  return geo;
}
