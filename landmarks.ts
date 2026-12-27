import * as T from "three";
import { wind } from "./art.ts";
import type { World } from "./world.ts";

// Build a single flowering crown, its fluted roots and its hanging racemes.
// Keep the two vertex buffers shared by the younger trees on the banks.
function elder(w: World) {
  let n = 0;
  const rand = () => w.hash(n++, 605);
  const V = T.Vector3,
    bark: number[] = [],
    wood: number[] = [],
    flowers: number[] = [],
    blush: number[] = [];
  const low = new T.Color(0x63185b),
    mid = new T.Color(0xe4598a),
    high = new T.Color(0xffcc98);
  const bud = new T.IcosahedronGeometry(1).attributes.position;
  function limb(points: T.Vector3[], r: number) {
    const curve = new T.CatmullRomCurve3(points);
    const length = points.length * 2,
      sides = r > 0.38 ? 8 : 5;
    const frames = curve.computeFrenetFrames(length, false);
    const ring: T.Vector3[] = [];
    for (let j = 0; j <= length; j++) {
      const u = j / length,
        origin = curve.getPointAt(u);
      for (let i = 0; i < sides; i++) {
        const a = (i * 2 * Math.PI) / sides;
        const radius =
          r * (0.08 + (1 - u) ** 1.35) * (1 + 0.18 * Math.cos(3 * a));
        ring.push(
          origin
            .clone()
            .addScaledVector(frames.normals[j], radius * Math.cos(a))
            .addScaledVector(frames.binormals[j], radius * Math.sin(a)),
        );
      }
    }
    for (let j = 0; j < length; j++)
      for (let i = 0; i < sides; i++) {
        const a = j * sides + i,
          b = j * sides + ((i + 1) % sides);
        for (const k of [a, b, a + sides, b, b + sides, a + sides]) {
          const v = ring[k],
            shade =
              0.8 + 0.36 * Math.sin(((22 * k) / sides) * Math.PI) + 0.08 * v.y;
          bark.push(v.x, v.y, v.z);
          wood.push(0.175 * shade, 0.077 * shade, 0.086 * shade);
        }
      }
  }
  function petal(v: T.Vector3, col: T.Color) {
    flowers.push(v.x, v.y, v.z);
    blush.push(col.r, col.g, col.b);
  }
  function crown(o: T.Vector3, scale: number) {
    for (let k = 0; k < 12; k++) {
      const angle = k * 2.4,
        r = scale * Math.sqrt(k) * 0.57;
      const center = o
        .clone()
        .add(
          new V(
            Math.sin(angle) * r,
            (0.68 - r * 0.48 + rand() * 0.63) * scale,
            Math.cos(angle) * r,
          ),
        );
      const width = scale * (0.86 + rand() * 0.86);
      const tone = rand() * 0.31;
      for (let i = 0; i < bud.count; i++) {
        const v = new V().fromBufferAttribute(bud, i);
        const tint = low
          .clone()
          .lerp(mid, Math.min(1, 0.69 + v.y * 0.47 + tone))
          .lerp(high, Math.max(0, 0.54 * v.y + tone - 0.12));
        petal(
          v.multiply(new V(width, width * 0.56, width * 0.82)).add(center),
          tint.multiplyScalar(0.83 + 0.25 * rand()),
        );
      }
      if (k < 4) continue;
      // Stagger the hanging sprays and break their edges into small florets.
      for (let j = 0; j < 3; j++) {
        const h = scale * (0.76 + rand() * 2.75);
        const start = center
          .clone()
          .add(
            new V(
              Math.cos(j * 2.4) * width * 0.62,
              -0.09,
              Math.sin(j * 2.4) * width * 0.62,
            ),
          );
        const d = new V(rand() - 0.5, -h, rand() - 0.5),
          axis = new V(Math.cos(j * 1.7), 0, Math.sin(j * 1.7));
        for (let m = 0; m < 8; m++) {
          const t = m / 8,
            tip = start.clone().addScaledVector(d, t);
          const tint = mid
            .clone()
            .lerp(high, t * rand())
            .multiplyScalar(0.55 + rand() * 0.81);
          const spread = scale * (0.19 - 0.145 * t);
          petal(tip.clone().addScaledVector(axis, -spread), tint);
          petal(tip.clone().addScaledVector(axis, spread), tint);
          petal(tip.addScaledVector(d, 0.23), tint.lerp(high, 0.36));
        }
      }
    }
  }
  limb(
    [
      new V(0, -0.52, 0),
      new V(-0.45, 1.3, 0),
      new V(0.66, 3.8, 0.33),
      new V(0.04, 6.1, -0.28),
      new V(0.7, 8, 0),
    ],
    1.56,
  );
  for (let i = 0; i < 10; i++) {
    const a = 2.4 * i;
    const at = (d: number, y: number, offset = 0) =>
      new V(Math.cos(a + offset) * d, y, Math.sin(a + offset) * d);
    limb(
      [
        at(0.26, 1.73),
        at(1.31, 0.38, 0.16),
        at(3, 0.09),
        at(4 + rand(), -1.6, 0.38),
      ],
      0.64,
    );
    const r = 3 + rand() * 3,
      y = 8.4 - r * 0.65 + rand() * 1.34;
    const end = at(r, y);
    const fork = at(r * 0.54, y - 0.98, 0.25);
    limb(
      [
        new V(0.1, 2.1, 0),
        at(1.74, 3.74, 0.4),
        fork,
        at(r * 0.9, y - 0.65, -0.08),
        end,
      ],
      0.58,
    );
    const tip = at(r * 0.87, y + 0.42, 0.71);
    limb([fork, at(r * 0.76, y, 0.62), tip], 0.25);
    crown(end, 0.78 + rand() * 0.44);
    crown(tip, 0.63);
  }
  crown(new V(0, 8, 0), 1.28);
  function mesh(pos: number[], col: number[], bloom: boolean) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    const mat = new T.MeshLambertMaterial({
      vertexColors: true,
      side: T.DoubleSide,
    });
    if (bloom)
      mat.onBeforeCompile = (s) => {
        s.uniforms.sway = wind;
        s.vertexShader =
          "uniform float sway;\n" +
          s.vertexShader.replace(
            "#include <begin_vertex>",
            `#include <begin_vertex>
       transformed.x+=.073*sin(1.6*sway+position.y*.91+position.z*.56);`,
          );
        s.fragmentShader = s.fragmentShader.replace(
          "#include <emissivemap_fragment>",
          "totalEmissiveRadiance+=vColor.rgb*.52;",
        );
      };
    const obj = new T.Mesh(g, mat);
    obj.castShadow = true;
    obj.receiveShadow = !bloom;
    return obj;
  }
  return [mesh(bark, wood, false), mesh(flowers, blush, true)];
}

export function glade(world: World) {
  const group = new T.Group();
  const { x, z } = world.grove;
  const trees = elder(world);
  // A carpet of fallen blossom follows the actual bank instead of a flat decal.
  const scatter: number[] = [],
    colors: number[] = [];
  for (let i = 0; i < 2400; i++) {
    const k = world.hash(i, 130);
    const a = world.hash(i, 131) * 6.283;
    const d = world.hash(i, 132) * 4.7 + 4.8;
    const u = x + d * Math.cos(a) * 1.12,
      v = z + 6 + d * Math.sin(a);
    const y = world.floorAt(u, v);
    if (y < 0.03 || world.noise(u * 0.5, v * 0.5) < 0.39) continue;
    const size = 0.034 + 0.083 * k;
    scatter.push(
      u - size,
      y + 0.024,
      v - size * 0.47,
      u + size,
      y + 0.048,
      v - size * 0.6,
      u + 0.53 * size,
      y + 0.024,
      v + size,
    );
    for (let j = 0; j < 3; j++)
      colors.push(0.54 + k * 0.36, 0.086 + k * k * 0.34, 0.16 + k * 0.29);
  }
  const petals = new T.BufferGeometry();
  petals.setAttribute("position", new T.Float32BufferAttribute(scatter, 3));
  petals.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  const drift = new T.Mesh(
    petals,
    new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
  );
  group.add(drift);
  const roots = [
    { x, z, r: 1.26 },
    { x: x - 10, z: z + 5, r: 0.65 },
    { x: x + 10, z: z + 1, r: 0.77 },
  ];
  for (const root of roots) {
    for (const mesh of trees) {
      const tree = mesh.clone();
      tree.position.set(root.x, world.floorAt(root.x, root.z), root.z);
      tree.scale.setScalar(root.r / 1.26);
      tree.rotation.y = (x - root.x) * 0.11;
      group.add(tree);
    }
  }
  const points = new T.BufferGeometry(),
    pos = [];
  for (let i = 0; i < 154; i++) {
    const h = world.hash(i, 323);
    pos.push(
      x + 19 * (world.hash(i, 324) - 0.5),
      0.3 + 6 * h * h,
      z + 13 * world.hash(i, 325) - 1,
    );
  }
  points.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  const light = { value: 1 };
  const lights = new T.Points(
    points,
    new T.ShaderMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      uniforms: { time: wind, light },
      vertexShader: `uniform float time,light; varying vec3 tint; varying float intensity;
    void main(){
      float seed=position.x*27.+position.z;
      float t=time*.55+seed;
      vec3 p=position+vec3(sin(t),.51*sin(1.76*t),cos(.75*t));
      vec4 view=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*view;
      gl_PointSize=clamp(470./max(1.,-view.z),2.,58.);
      intensity=(1.-light*.8)*(.65+.35*sin(t*3.2))*(1.-smoothstep(24.,46.,-view.z));
      tint=mix(vec3(.1,1.,.92),vec3(1.,.57,.14),step(.35,fract(seed)));
    }`,
      fragmentShader: `varying vec3 tint;varying float intensity;
    void main(){
      float d=length(gl_PointCoord-.5);
      float halo=pow(max(0.,1.-2.*d),3.);
      gl_FragColor=vec4(tint+vec3(1.-smoothstep(.0,.08,d)),intensity*(.65*halo+1.-smoothstep(.03,.092,d)));
    }`,
    }),
  );
  lights.renderOrder = 3;
  group.add(lights);
  function update(p: T.Vector3, day: number, submerged: boolean) {
    const d = Math.hypot(p.x - x, p.z - z);
    group.visible = !submerged && d < 76;
    drift.visible = d < 31;
    lights.visible = d < 54;
    light.value = day;
  }
  return { group, update, roots };
}
