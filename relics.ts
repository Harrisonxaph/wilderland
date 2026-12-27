import * as T from "three";
import { stride, type Trace } from "./traces.ts";
import type { World } from "./world.ts";

type P = [number, number, number];
type XY = [number, number];
type Ring = [number, number, number, number?, number?]; // height, radii, centre X/Z
const { cos, sin, PI } = Math;
const ash = 0x8e9082,
  lichen = 0x79824a,
  shale = 0x636962,
  light = 0xb9b59c,
  dark = 0x343e38;

// Carve each site into a single static mesh. The relief strokes, chips and
// moss share its surface grain, shadow and fog response.
export function relicGeometry(site: Trace) {
  const pos: number[] = [],
    tint: number[] = [];
  const color = new T.Color();
  let seed = 1 + Math.floor(site.wear * 1e8);
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function face(a: P, b: P, c: P, tone: number, strength = 1) {
    pos.push(...a, ...b, ...c);
    color.set(tone).multiplyScalar(strength * (0.94 + 0.12 * rand()));
    for (let i = 0; i < 3; i++) tint.push(color.r, color.g, color.b);
  }
  function join(a: P[], b: P[], tone: number, variation = 0) {
    for (let j = 0; j < a.length; j++) {
      const k = (j + 1) % a.length;
      const shade = 1 - variation * rand();
      face(a[j], a[k], b[j], tone, shade);
      face(a[k], b[k], b[j], tone, shade);
    }
  }
  function close(r: P[], tone: number) {
    for (let i = 2; i < r.length; i++) face(r[0], r[i - 1], r[i], tone);
  }
  function form(rows: Ring[], tone = ash, n = 10, fold = 0, cap = tone) {
    let last: P[] = [];
    for (const [y, w, d, x = 0, z = 0] of rows) {
      const ring: P[] = Array.from({ length: n }, (_, i) => {
        const a = (2 * PI * i) / n,
          k = 1 + (i % 2 ? 0 : fold) + 0.036 * (rand() - 0.5);
        return [x + w * k * sin(a), y, z + d * k * cos(a)];
      });
      if (last.length) join(last, ring, tone, 0.22);
      else close([...ring].reverse(), tone);
      last = ring;
    }
    close(last, cap);
  }
  // Pecked grooves use a narrow dark cut on a paler, chipped lip.
  function groove(path: XY[], z: number, width: number, ink = dark) {
    for (let i = 1; i < path.length; i++) {
      const [a, b] = path[i - 1],
        [x, y] = path[i],
        d = Math.hypot(x - a, y - b);
      for (const edge of [true, false]) {
        const w = width * (edge ? 0.84 : 0.49),
          dx = ((y - b) * w) / d,
          dy = ((a - x) * w) / d;
        const t = z + (edge ? 0 : 0.004),
          c = edge ? light : ink;
        const p: P = [a - dx, b - dy, t],
          q: P = [a + dx, b + dy, t],
          r: P = [x - dx, y - dy, t],
          s: P = [x + dx, y + dy, t];
        face(p, q, r, c);
        face(r, q, s, c);
      }
    }
  }
  function sun(x: number, y: number, z: number, r: number) {
    const path: XY[] = [];
    for (let i = 0; i <= 15; i++) {
      const a = 0.43 + (5.42 * i) / 15;
      path.push([x + r * sin(a), y - r * cos(a)]);
    }
    groove(path, z, r * 0.17);
    for (const i of [-1, 0, 1])
      groove(
        [
          [x + i * r * 0.43, y - r * 0.12],
          [x + i * r * 0.87, y - r * (i ? 1.38 : 1.88)],
        ],
        z,
        r * 0.16,
      );
  }
  // Asymmetric, bevelled stone courses with a broken corner on each end.
  function slab(
    left: number,
    right: number,
    z: number,
    depth: number,
    y: number,
    h: number,
    tone: number,
  ) {
    const d = depth * 0.5;
    const corners: XY[] = [
      [left + 0.14, z + d - 0.045 * rand()],
      [right - 0.06 - rand() * 0.13, z + d],
      [right, z + d - 0.14],
      [right - 0.06, z - d + 0.06],
      [right - 0.19, z - d],
      [left + 0.09, z - d],
      [left, z - d + 0.12],
      [left + 0.025, z + d - 0.12],
    ];
    const rim = (k: number, t: number): P[] =>
      corners.map(([x, v]) => [
        (left + right) * 0.5 * (1 - k) + x * k,
        t,
        v * k + z * (1 - k),
      ]);
    const a = rim(1, y - 0.057),
      b = rim(0.94, y);
    join(rim(0.96, y - h), a, shale, 0.28);
    join(a, b, tone, 0.14);
    close(b, tone);
  }
  function fragment(x: number, y: number, z: number, r: number) {
    form(
      [
        [y - r * 0.44, r, r * 0.75, x, z],
        [y + r * 0.22, r * 0.91, r * 0.65, x + 0.04, z],
        [y + r * 0.41, r * 0.48, r * 0.52, x, z + 0.03],
      ],
      shale,
      6,
      0,
      rand() < 0.52 ? lichen : ash,
    );
  }
  if (site.kind === "steps") {
    site.treads.forEach(({ height, left, right }, i) => {
      const v = (4.5 - i) * stride,
        y = height - site.y;
      const crack = (i % 2 ? 1 : -1) * (0.22 + 0.16 * rand());

      slab(
        left,
        crack - 0.009,
        v,
        stride - 0.001,
        y,
        0.61,
        i % 3 ? ash : 0x858472,
      );
      slab(
        crack + 0.009,
        right,
        v - 0.014,
        stride,
        y - 0.013,
        0.64,
        i % 2 ? 0x838579 : 0x969586,
      );
      for (const x of [left, right])
        if (rand() < 0.74) fragment(x, y - 0.05, v, 0.13 + 0.14 * rand());
    });
    // The short remnant of a carved end post is almost buried in the bank.
    const y = site.treads[1].height - site.y,
      z = 3.5 * stride;
    slab(-1.39, -0.88, z, 0.54, y + 0.54, 1.3, ash);
    sun(-1.13, y + 0.36, z + 0.276, 0.111);
    fragment(-1.16, y + 0.5, z, 0.23);
  } else if (site.kind === "carving") {
    // The face is a single cleavage plane surrounded by fractured stone.
    const rim: XY[] = [
      [-1.11, -0.66],
      [0.89, -0.57],
      [1.29, 0.15],
      [0.94, 1.12],
      [0.69, 1.445],
      [-0.32, 1.78],
      [-0.89, 1.67],
      [-1.13, 1.31],
      [-1.23, 0.32],
    ];
    const a: P[] = rim.map(([x, y]) => [x, y, 0.51]);
    const b: P[] = rim.map(([x, y]) => [
      x * 1.14,
      y * 1.15,
      0.12 - 0.25 * rand(),
    ]);
    const c: P[] = rim.map(([x, y]) => [
      x * 0.79 + 0.12,
      y * 0.94,
      -0.66 - 0.13 * rand(),
    ]);
    close(a, 0x73776a);
    join(b, a, ash, 0.36);
    join(c, b, shale, 0.26);
    close(c.reverse(), shale);
    const line = (path: XY[], w = 0.031) => groove(path, 0.517, w);
    // Leaping stag with branching antlers and a worn track below the hooves.
    line(
      [
        [-0.84, 0.94],
        [-0.63, 0.88],
        [-0.22, 0.91],
        [0.08, 0.88],
        [0.38, 1.14],
        [0.57, 1.11],
        [0.71, 1.01],
        [0.55, 0.97],
        [0.39, 0.99],
        [0.23, 0.65],
        [-0.04, 0.59],
        [-0.42, 0.66],
        [-0.62, 0.59],
        [-0.7, 0.78],
        [-0.84, 0.94],
      ],
      0.038,
    );
    line([
      [-0.61, 0.71],
      [-0.79, 0.49],
      [-0.73, 0.27],
    ]);
    line([
      [-0.39, 0.65],
      [-0.54, 0.48],
      [-0.37, 0.32],
    ]);
    line([
      [0.08, 0.62],
      [0.32, 0.42],
      [0.6, 0.37],
    ]);
    line([
      [0.22, 0.67],
      [0.51, 0.64],
      [0.76, 0.49],
    ]);
    line([
      [0.39, 1.12],
      [0.2, 1.3],
      [0.13, 1.53],
    ]);
    line(
      [
        [0.24, 1.31],
        [-0.01, 1.34],
        [-0.13, 1.49],
      ],
      0.023,
    );
    line([
      [0.43, 1.12],
      [0.47, 1.38],
      [0.38, 1.49],
    ]);
    line(
      [
        [0.46, 1.25],
        [0.64, 1.38],
      ],
      0.021,
    );
    line(
      [
        [-0.61, 0.82],
        [-0.43, 0.67],
        [-0.26, 0.88],
        [-0.08, 0.62],
        [0.07, 0.87],
      ],
      0.018,
    );
    sun(-0.53, 1.27, 0.517, 0.15);
    line(
      [
        [-0.97, 0.28],
        [-0.67, 0.17],
        [-0.26, 0.24],
        [-0.14, 0.18],
      ],
      0.019,
    );
    line(
      [
        [0.11, 0.16],
        [0.28, 0.21],
        [0.81, 0.18],
      ],
      0.019,
    );
    groove(
      [
        [0.77, 1.31],
        [0.82, 1.03],
        [0.66, 0.82],
        [0.72, 0.75],
        [0.56, 0.57],
      ],
      0.526,
      0.015,
    );
    for (let i = 0; i < 9; i++)
      fragment(
        (i % 2 ? -1 : 1) * (0.79 + rand() * 0.45),
        0.02,
        0.37 + rand() * 0.27,
        0.15 + rand() * 0.31,
      );
    for (let i = 0; i < 5; i++)
      fragment(-0.82 + i * 0.13, 1.81 + 0.05 * sin(i), 0.18, 0.18);
    fragment(-1.15, 0.22, 0.21, 0.56);
    fragment(1.13, 0.13, 0.31, 0.43);
  } else {
    // A worn figure holding a shallow, empty basin. The folds run through
    // the entire mantle, down to a plinth partly swallowed by the slope.
    slab(-0.66, 0.67, 0, 1.11, 0.21, 0.97, ash);
    slab(-0.56, 0.55, 0, 0.98, 0.34, 0.19, light);
    form(
      [
        [0.31, 0.45, 0.36],
        [0.48, 0.426, 0.34],
        [1.11, 0.297, 0.243],
        [1.47, 0.36, 0.25],
        [1.78, 0.44, 0.24],
        [1.94, 0.26, 0.23],
      ],
      0x81877c,
      24,
      0.176,
    );
    form(
      [
        [1.18, 0.44, 0.27, 0, -0.045],
        [1.65, 0.51, 0.31, 0, -0.02],
        [1.83, 0.44, 0.31],
        [2.02, 0.26, 0.21],
      ],
      0x9d9f8c,
      14,
      0.058,
    );
    form(
      [
        [1.73, 0.39, 0.28, 0, -0.1],
        [2.1, 0.358, 0.32, 0, -0.046],
        [2.37, 0.308, 0.32],
        [2.56, 0.19, 0.236, -0.02],
        [2.61, 0.098, 0.159, -0.035],
      ],
      ash,
      13,
      0.056,
      lichen,
    );
    form(
      [
        [2.26, 0.24, 0.135, 0, 0.235],
        [2.334, 0.237, 0.17, 0, 0.206],
        [2.484, 0.167, 0.122, -0.015, 0.169],
      ],
      ash,
      11,
      0.018,
    );
    // Sculpted brow, recessed eyes, tapered cheeks, bridge and chin.
    form(
      [
        [1.881, 0.062, 0.1, 0, 0.215],
        [2.045, 0.187, 0.158, 0, 0.19],
        [2.23, 0.194, 0.162, 0, 0.185],
        [2.35, 0.143, 0.111, 0, 0.16],
      ],
      light,
      10,
    );
    for (const k of [-1, 1]) {
      form(
        [
          [1.78, 0.078, 0.115, 0.32 * k, 0.24],
          [2.05, 0.097, 0.118, 0.254 * k, 0.2],
          [2.32, 0.077, 0.136, 0.217 * k, 0.19],
          [2.49, 0.082, 0.14, 0.123 * k, 0.119],
          [2.55, 0.032, 0.078, 0.033 * k, 0.067],
        ],
        0x868c7b,
        7,
      );
      face(
        [k * 0.023, 2.185, 0.361],
        [k * 0.159, 2.202, 0.298],
        [k * 0.094, 2.138, 0.344],
        dark,
      );
      form(
        [
          [1.19, 0.137, 0.163, k * 0.393, 0.07],
          [1.32, 0.18, 0.181, k * 0.4, 0.043],
          [1.62, 0.138, 0.17, k * 0.405, 0.008],
          [1.79, 0.1, 0.132, k * 0.378, 0],
        ],
        ash,
        10,
        0.065,
      );
      form(
        [
          [1.213, 0.097, 0.164, k * 0.377, 0.167],
          [1.354, 0.134, 0.206, k * 0.32, 0.24],
          [1.436, 0.112, 0.156, k * 0.198, 0.332],
        ],
        light,
        9,
      );
      form(
        [
          [1.354, 0.086, 0.102, k * 0.196, 0.398],
          [1.48, 0.077, 0.108, k * 0.172, 0.437],
          [1.516, 0.044, 0.061, k * 0.166, 0.434],
        ],
        0xb4b29e,
        7,
      );
    }
    face([0, 2.235, 0.359], [-0.061, 2.071, 0.351], [0, 2.079, 0.417], light);
    face([0, 2.235, 0.359], [0, 2.079, 0.417], [0.061, 2.071, 0.351], ash);
    groove(
      [
        [-0.055, 2.013],
        [0, 2.021],
        [0.055, 2.013],
      ],
      0.349,
      0.012,
    );
    form(
      [
        [1.405, 0.128, 0.116, 0, 0.45],
        [1.565, 0.304, 0.278, 0, 0.45],
        [1.604, 0.29, 0.269, 0, 0.45],
        [1.608, 0.237, 0.207, 0, 0.45],
      ],
      ash,
      14,
      0,
      dark,
    );
    // Chiselled pendant echoes the same sun as the rock and step post.
    slab(-0.138, 0.138, 0.282, 0.146, 1.9, 0.252, light);
    sun(0, 1.799, 0.362, 0.069);
    for (let i = 0; i < 10; i++)
      fragment(
        (i % 2 ? -1 : 1) * (0.4 + 0.27 * rand()),
        0.09,
        0.5 * rand(),
        0.12 + 0.22 * rand(),
      );
    for (let i = 0; i < 5; i++)
      fragment(
        0.09 + rand() * 0.21,
        2.567 - i * 0.045,
        -0.055,
        0.084 + 0.039 * rand(),
      );
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(tint, 3));
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

export function relics(w: World, ground: T.Texture) {
  const group = new T.Group();
  const focus = { value: new T.Vector3() };
  const stone = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });
  stone.onBeforeCompile = (shader) => {
    shader.uniforms.grain = { value: ground };
    shader.uniforms.focus = focus;
    shader.vertexShader =
      "varying vec3 cut,rockN,stonePoint;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
   cut=position;rockN=normal;
   stonePoint=(modelMatrix*vec4(position,1.)).xyz;`,
      );
    shader.fragmentShader =
      "varying vec3 cut,rockN,stonePoint;uniform sampler2D grain;uniform vec3 focus;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
   vec3 path=focus-cameraPosition;
   float t=clamp(dot(stonePoint-cameraPosition,path)/max(.01,dot(path,path)),0.,1.);
   float d=distance(stonePoint,cameraPosition+t*path);
   if(t<.98&&d<.82&&smoothstep(.19,.82,d)<fract(dot(gl_FragCoord.xy,vec2(.75488,.56984)))) discard;
   vec2 uv=vec2(cut.x+.57*cut.z,cut.y+.16*cut.x+.82*cut.z);
   vec3 patchA=texture2D(grain,uv*.32).rgb;
   vec3 chip=texture2D(grain,uv*1.41).rgb;
   float patina=patchA.r*.44+patchA.g*.23+chip.g*.33;
   float moss=smoothstep(.57,.74,patina+.075*abs(rockN.y)+.035*sin(cut.y*4.+cut.x));
   vec3 base=diffuseColor.rgb;
   diffuseColor.rgb=mix(base,vec3(.118,.157,.038),moss*.87);
   diffuseColor.rgb*=clamp(.17+.86*patchA.g+.71*chip.g,.31,1.56);
   diffuseColor.rgb+=vec3(.13,.135,.074)*smoothstep(.71,.81,chip.r*.61+patchA.b*.39);
   `,
      );
  };
  const active = new Map<string, T.Mesh>();
  let a = Infinity,
    b = Infinity;
  function update(p: T.Vector3, hidden: boolean) {
    group.visible = !hidden;
    focus.value.copy(p);
    focus.value.y += 1.04;
    const i = Math.round(p.x / 12),
      j = Math.round(p.z / 12);
    if (i !== a || j !== b) {
      a = i;
      b = j;
      const near = w.history.nearby(12 * i, 12 * j, 68);
      for (const [id, m] of active)
        if (!near.some((s) => s.id === id)) {
          group.remove(m);
          m.geometry.dispose();
          active.delete(id);
        }
      for (const s of near)
        if (!active.has(s.id)) {
          const m = new T.Mesh(relicGeometry(s), stone);
          m.position.set(s.x, s.y, s.z);
          m.rotation.y = s.yaw;
          m.name = s.kind;
          m.receiveShadow = true;
          m.castShadow = true;
          group.add(m);
          active.set(s.id, m);
        }
    }
    for (const m of active.values()) {
      const d = m.position.distanceToSquared(p);
      m.visible = d < 54 * 54;
      m.castShadow = d < 32 * 32;
    }
  }
  return { group, update };
}
