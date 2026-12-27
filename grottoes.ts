import { mural } from "./murals.ts";
import * as T from "three";
import {
  bend,
  muralInset,
  span,
  vault,
  caveBed,
  type Site,
} from "./geology.ts";
import type { World } from "./world.ts";
import { wind } from "./art.ts";

const V = T.Vector3,
  C = T.Color;
type Pt = T.Vector3;
const { sin, cos, PI } = Math;

// Local X is across the mouth, Z is distance into the rock. Use one opaque
// batch, including mineral faces. The fourth colour channel selects emission.
function carve(w: World, s: Site, detail: boolean) {
  let counter = 0;
  const rnd = () => w.hash(s.x + counter++, s.z);
  let distant = 0;
  const xyz: number[] = [],
    rgb: number[] = [],
    lights: number[] = [];
  const ice = s.kind === "Mountain cave" && (s.base >= 20 || s.phase < 2.8);
  const salt = s.kind === "Sea cave",
    fall = s.kind === "Waterfall cave",
    gem = s.kind === "Crystal cavern",
    arch = !s.length;
  const base = s.base,
    L = s.length;
  const rock = new C(
    arch
      ? 0x937d66
      : gem
        ? 0x554773
        : salt
          ? 0x486878
          : fall
            ? 0x415656
            : ice
              ? 0x6199bc
              : 0x6a594d,
  );
  const floor = new C(
    gem
      ? 0x564578
      : salt
        ? 0x517f80
        : fall
          ? 0x4d736a
          : ice
            ? 0xa8c9da
            : 0x886650,
  );
  const accent = new C(
    gem
      ? 0x54faff
      : salt
        ? 0x26ffdb
        : fall
          ? 0xa9ff74
          : ice
            ? 0x90f4ff
            : 0xffb74c,
  );
  const stone = new T.IcosahedronGeometry(1).attributes.position;
  function tri(a: Pt, b: Pt, c: Pt, col: T.Color, shine = 0, gain = 1) {
    const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    const face =
      0.39 +
      0.53 * Math.abs(n.y * 0.9 + n.x * 0.47 + n.z * 0.21) +
      rnd() * 0.18;
    for (const p of [a, b, c]) {
      xyz.push(p.x, p.y, p.z);
      const exposed = arch ? 1 : 1 - T.MathUtils.smoothstep(p.z, -1, 6);
      const strength =
        shine > 0
          ? gain
          : face *
            (0.225 + 0.72 * exposed) *
            (0.88 + 0.12 * sin(p.y * 3.2 + p.x * 0.72 + p.z * 0.55));
      const pool =
        shine || arch
          ? 0
          : Math.exp(-Math.abs(p.y - (salt ? 3.5 : 0)) * 0.62) *
            (0.35 + 0.28 * sin(p.z * 1.14)) *
            (gem ? 0.19 : salt ? 0.17 : 0.035);
      rgb.push(
        col.r * strength + accent.r * pool,
        col.g * strength + accent.g * pool,
        col.b * strength + accent.b * pool,
        shine,
      );
    }
  }
  function quad(a: Pt, b: Pt, c: Pt, d: Pt, col: T.Color, shine = 0, gain = 1) {
    tri(a, b, c, col, shine, gain);
    tri(a, c, d, col, shine, gain);
  }
  function lump(
    x: number,
    y: number,
    t: number,
    rx: number,
    ry: number,
    rz: number,
    tint = rock,
  ) {
    const turn = rnd() * 6,
      skew = (rnd() - 0.5) * 0.51;
    function pt(i: number) {
      const p = new V()
        .fromBufferAttribute(stone, i)
        .applyAxisAngle(new V(0, 1, 0), turn);
      const jag = 1 + 0.14 * sin(16 * p.x + 11 * p.z + 8 * p.y);
      return new V(
        x + rx * (p.x * jag + p.y * skew),
        y + ry * Math.min(0.78, p.y) * jag,
        t + rz * p.z * jag,
      );
    }
    for (let i = 0; i < stone.count; i += 3)
      tri(pt(i), pt(i + 1), pt(i + 2), tint);
  }
  // Cleaved, six-sided crystals with independently tilted tips. A rougher
  // tapered variant builds limestone straws and talus spires.
  function spire(
    p: Pt,
    h: number,
    r: number,
    lean: number,
    col: T.Color,
    lit: boolean,
  ) {
    const turn = rnd() * PI;
    const tip = p.clone().add(new V(lean, h, (rnd() - 0.5) * r));
    const ring = (i: number, u: number) => {
      const a = turn + (i * PI) / 3;
      const radius = r * (1 - (lit ? 0.19 : 0.68) * u);
      return p
        .clone()
        .lerp(tip, u)
        .add(new V(radius * cos(a), 0, radius * sin(a)));
    };
    for (let i = 0; i < 6; i++) {
      const a = ring(i, 0),
        b = ring(i + 1, 0),
        c = ring(i + 1, 0.74),
        d = ring(i, 0.74);
      const k = 0.3 + rnd() * 0.7;
      quad(a, b, c, d, col, lit ? 1 : 0, k);
      tri(
        c,
        d,
        tip,
        lit ? col.clone().lerp(new C(0xf1ffff), 0.48) : col,
        lit ? 1 : 0,
        k + 0.46,
      );
    }
    if (lit && Math.abs(h) > 0.67) lights.push(tip.x, tip.y, tip.z);
  }
  if (arch) {
    // Concentric eroded bands follow an asymmetric elliptical span. Each
    // cross-section is a closed irregular ring, continuing below grade.
    const rows: Pt[][] = [];
    for (let i = 0; i <= 26; i++) {
      const a = (PI * i) / 26,
        row: Pt[] = [];
      const thick = 1.82 + 1.05 * cos(a) ** 2 + 0.36 * sin(a * 7 + s.phase);
      for (let j = 0; j < 12; j++) {
        const b = (j * PI) / 6,
          r = thick * (0.89 + 0.24 * rnd());
        row.push(
          new V(
            (8.12 + r * cos(b)) * cos(a) + 0.73 * sin(2 * a),
            -1 + (11.1 + r * cos(b)) * sin(a) + 0.71 * sin(4 * a),
            r * sin(b) * 1.21 + 0.53 * cos(3 * a),
          ),
        );
      }
      if (i)
        for (let j = 0; j < 12; j++) {
          const k = (j + 1) % 12;
          const c = j === 1 || j === 10 ? new C(0x877456) : rock;
          quad(rows[i - 1][j], row[j], row[k], rows[i - 1][k], c);
        }
      rows.push(row);
      if (i > 1 && i < 25) {
        const p = row[0];
        lump(
          p.x,
          p.y - 0.15,
          p.z,
          1.52,
          0.46 + rnd() * 0.79,
          1.57,
          i % 4 ? rock : new C(0x748445),
        );
      }
    }
    for (const side of [-1, 1])
      for (let i = 0; i < 28; i++) {
        const r = 1.52 + rnd() * 1.32;
        lump(
          side * (8.4 + rnd() * 2.2),
          rnd() * 4.7 - 0.64,
          rnd() * 4.8 - 2.4,
          r,
          1.73 + rnd() * 1.72,
          r,
          rock,
        );
      }
  } else {
    const bed = (t: number, u: number) =>
      caveBed(s, t, u + s.x, w.floorAt) - base;
    const roof = (t: number) => vault(s, t);
    // One continuous strip connects the threshold, walls and arched ceiling.
    // Align the opening with four omitted terrain quads across tile boundaries.
    let previous: Pt[] = [];
    for (let t = 0; t <= L; t++) {
      const width = span(s, t),
        x = bend(s, t);
      const ring: Pt[] = [];
      for (let i = 0; i <= 12; i++) {
        const u = x + width * (i / 6 - 1);
        ring.push(new V(u, bed(t, u), t));
      }
      const spring = salt ? 6.6 : 3.26;
      for (let i = 0; i <= 18; i++) {
        const a = (i / 18) * PI;
        const shape = width + (rnd() - 0.45) * 0.55;
        const crest = roof(t) + (salt ? 3 : 0);
        ring.push(
          new V(
            x + shape * cos(a),
            spring + (crest - spring) * sin(a) + 0.54 * (rnd() - 0.5),
            t,
          ),
        );
      }
      if (t)
        for (let j = 0; j < ring.length; j++) {
          const k = (j + 1) % ring.length;
          quad(
            previous[j],
            previous[k],
            ring[k],
            ring[j],
            j < 12 ? floor : rock,
          );
        }
      if (t === 0) {
        for (let j = 13; j < 31; j++) {
          const right = ring[j],
            left = ring[j + 1];
          if (!left) break;
          const top = (v: Pt) =>
            new V(
              v.x,
              w.floorAt(s.x + v.x, s.z + 2 * s.dir) - base + 0.35,
              2.1,
            );
          quad(right, left, top(left), top(right), rock);
        }
      }
      if (t === L) {
        const center = new V(x, 3, L + 0.56);
        for (let j = 0; j < ring.length; j++)
          tri(ring[j], ring[(j + 1) % ring.length], center, rock);
      }
      previous = ring;
    }
    // Fractured lintel and sloping shoulders frame the mouth.
    const opening = salt ? 9 : 5.9;
    for (const side of [-1, 1]) {
      for (let i = 0; i < 24; i++) {
        const y = rnd() * (opening + 4);
        const r = 1.1 + 1.8 * rnd();
        lump(
          side * (4 + r * 0.75 + rnd() * (fall ? 0.66 : 3.45)),
          y,
          0.68 - rnd() * 1.32,
          r,
          1.52 + rnd() * 2.62,
          r,
          rock,
        );
      }
      for (let i = 0; i < 9; i++) {
        const x = side * i * 0.58;
        lump(
          x,
          opening + 0.8 + 0.83 * rnd() - 0.12 * x * x,
          0.82,
          1.37,
          1.12 + rnd(),
          1.72,
          rock,
        );
      }
    }
    // Seat the jambs against the steep face and layer broken ledges into
    // both shoulders. Keep the centre of the passage clear.
    for (const side of [-1, 1]) {
      for (let i = 0; i < 8; i++) {
        const r = 1.36 + rnd() * 0.82;
        lump(side * (4 + r * 0.54), i * 1.41 - 0.42, 0.55, r, 2.25, r + 0.24);
      }
    }
    distant = xyz.length / 3;
    if (detail) {
      for (let i = 0; i < 3 * L; i++) {
        const t = 2 + rnd() * (L - 2),
          side = i % 2 ? 1 : -1;
        const x = bend(s, t) + side * (span(s, t) + 0.34);
        const y = bed(t, x);
        const stoneLevel = salt ? 3.14 : y + 1;
        const at = stoneLevel + rnd() * 3;
        lump(
          x,
          at,
          t,
          1.56,
          0.31 + rnd() * 0.68,
          1.74,
          rock.clone().multiplyScalar(0.52 + rnd() * 0.71),
        );
        const px = x - side * (1 + 1.6 * rnd());
        const size = 0.08 + rnd() ** 2 * 0.49;
        lump(
          px,
          bed(t, px),
          t,
          size,
          size * 0.71,
          size * 1.17,
          floor.clone().multiplyScalar(0.38 + rnd() * 0.56),
        );
        if (!gem && !salt && !fall && i % 3 === 0) {
          spire(
            new V(x - side * 0.87, y - 0.2, t),
            0.91 + rnd() * 2.9,
            0.45,
            0.21,
            rock,
            false,
          );
        }
      }
      // Mineral grit and fragments along the trail.
      for (let i = 0; i < L * 12; i++) {
        const t = 0.74 + rnd() * (L - 1.6);
        const x = bend(s, t) + (rnd() - 0.5) * span(s, t) * 1.74;
        const r = 0.024 + 0.14 * rnd() ** 3,
          y = bed(t, x) + 0.018;
        const a = new V(x - r, y, t - r),
          b = new V(x + r, y, t - 0.62 * r),
          c = new V(x, y, t + r);
        const top = new V(x + 0.3 * r, y + 0.66 * r, t + 0.1 * r);
        const tint = floor.clone().multiplyScalar(0.32 + rnd() * 1.7);
        tri(a, b, top, tint);
        tri(b, c, top, tint);
        tri(c, a, top, tint);
      }
      for (let i = 0; i < 5 * L; i++) {
        const t = 0.42 + rnd() * (L - 0.78),
          side = (i + Math.floor(i / 4)) % 2 ? 1 : -1;
        const x = bend(s, t) + side * (span(s, t) - 0.21);
        const y = bed(t, x);
        const radius = 0.26 + rnd() * 0.68;
        lump(
          x,
          y + rnd() * 0.4,
          t,
          radius,
          radius * (0.68 + 2.7 * rnd()),
          radius * 1.35,
        );
        const dx = bend(s, t) + (rnd() - 0.5) * span(s, t) * 1.55;
        const length = 0.81 + rnd() ** 2 * (gem ? 3.5 : 2.5);
        const spring = salt ? 6.6 : 3.26;
        const cling =
          spring +
          (roof(t) + (salt ? 3 : 0) - spring) *
            Math.sqrt(1 - ((dx - bend(s, t)) / span(s, t)) ** 2) +
          0.55;
        spire(
          new V(dx, cling, t),
          -length,
          0.09 + length * 0.16,
          0.18 * rnd(),
          ice ? new C(i % 3 ? 0x99deea : 0x71bacd) : rock,
          false,
        );
        if ((gem || fall) && i % 4 === 0) {
          const color = gem ? new C(0x9a80ff) : new C(0x71bc77);
          spire(new V(dx, cling, t), -length - 0.54, 0.14, 0.12, color, true);
        }
        if (i % 4 === 0) {
          const hue = gem
            ? new C([0x7d55ff, 0x1ce8ff, 0xff65d9, 0x54faff][(i / 4) % 4])
            : accent;
          const height = gem ? 1 + rnd() * 3.8 : 0.36 + rnd() * 0.95;
          const foot = salt ? 3.33 + rnd() * 0.93 : y - 0.28;
          if (salt) {
            lump(x, foot - 1.04, t, 1.48, 1.56, 1.68);
            lump(x, foot - 2.67, t, 1.67, 3.54, 1.64);
            // Short branching sea fans grow from the submerged ledge.
            for (let k = 0; k < 8; k++) {
              const base = new V(x - side * 1.08, y, t);
              const tip = new V(
                base.x + cos(k) * 0.76,
                y + 0.56 + rnd() * 1.06,
                t + sin(k) * 0.75,
              );
              tri(
                base,
                tip,
                tip.clone().add(new V(0.16, -0.3, 0.16)),
                new C(0xe57965),
                1,
                0.41,
              );
            }
          }
          for (let k = 0; k < (gem ? 5 : 3); k++) {
            const h = height * (1 - k * 0.13);
            spire(
              new V(x - side * 0.52, foot, t + 0.14 * k),
              h,
              h * (gem ? 0.13 : 0.16),
              side * (rnd() - 0.84) * h * 0.42,
              hue,
              true,
            );
          }
        }
      }
      for (let i = 0; i < 23; i++) {
        const offset = (rnd() - 0.5) * span(s, L) * 1.73;
        const x =
          bend(s, L - muralInset) +
          Math.sign(offset) * Math.max(2.77, Math.abs(offset));
        const y = bed(L, x);
        const h = (gem ? 6 : 3.5) * (0.31 + rnd());
        if (gem)
          spire(
            new V(x, y - 0.51, L - 1.11),
            h,
            h * 0.128,
            (rnd() - 0.5) * 2,
            new C([0xb260ff, 0x438cff, 0x49fffe][i % 3]),
            true,
          );
        else lump(x, y + 1, L - 0.18, 1.47, h, 1.28);
      }
      mural(s, bed(L - muralInset, bend(s, L - muralInset)), quad);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  geometry.setAttribute("pigment", new T.Float32BufferAttribute(rgb, 4));
  geometry.userData.limit = distant || xyz.length / 3;
  return { geometry, lights };
}

export function grottoes(world: World, ground: T.Texture, ripples: T.Texture) {
  const group = new T.Group(),
    day = { value: 1 };
  const active = new Map<string, T.Group>();
  const uniforms = {
    time: wind,
    day,
    lamp: { value: 0 },
    foot: { value: new V() },
    grain: { value: ground },
    ripples: { value: ripples },
  };
  const rock = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms,
    vertexShader: `attribute vec4 pigment; varying vec3 relative;uniform vec3 foot; varying vec4 tint;varying vec3 local;varying float dist;
 void main(){tint=pigment;relative=(modelMatrix*vec4(position,1.)).xyz-foot;local=position;vec4 eye=modelViewMatrix*vec4(position,1.);dist=-eye.z;gl_Position=projectionMatrix*eye;}`,
    fragmentShader: `uniform float day,time,lamp;uniform sampler2D grain,ripples;varying vec3 relative;
 varying vec3 local;varying float dist;varying vec4 tint;
 void main(){
   vec2 uv=vec2(local.x+.76*local.z,local.y+.35*local.z+.14*local.x);
   uv+=vec2(.21*local.y, .49*local.x);
   float mass=texture2D(grain,uv*.163).g;
   float chip=texture2D(grain,uv*.55).g;
   float band=sin(5.*local.y+.86*local.x+1.4*mass+2.*sin(.49*local.z));
   vec3 col=tint.rgb*(.18+.82*day)*max(.2, (.26+mass*.88+chip*.68+.21*band));
   if(tint.w>.5){
     float flicker=.84+.16*sin(1.34*time+local.z+local.y*.72);
     col=tint.rgb*flicker*(.66+.38*pow(.5+.5*band,6.));
   }else{
     float contact=1.-smoothstep(.0,.56,dot(relative,relative));
     vec3 offset=relative-vec3(.3,1.3,0.);
 col+=tint.rgb*vec3(1.,.55,.18)*lamp*2.7/(1.+.23*dot(offset,offset));
 col*=1.-.86*contact;
   }
   gl_FragColor=vec4(mix(col,vec3(.47,.63,.77)*(.035+day),smoothstep(42.,122.,dist)),1.);
   #include <colorspace_fragment>
 }`,
  });
  const glow = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `uniform float time;varying float alpha;
 void main(){vec4 eye=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*eye;
 gl_PointSize=clamp(770./max(1.,-eye.z),5.,92.);
 alpha=(.28+.13*sin(time*1.4+position.z+position.x))*(1.-smoothstep(19.,48.,-eye.z));}`,
    fragmentShader: `varying float alpha;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(.35,.76,1.,alpha*pow(max(0.,1.-2.*d),3.));}`,
  });
  const pool = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float time,day;uniform sampler2D ripples;varying vec3 v;
 void main(){vec3 a=texture2D(ripples,v.xz*.19+vec2(.02,-.06)*time).rgb;
 vec3 b=texture2D(ripples,v.xz*.31+a.rg*.06+vec2(-.04,.02)*time).rgb;
 float crest=smoothstep(.72,1.21,a.b*.71+b.b+a.r*.22);
 vec3 c=mix(vec3(.006,.12,.19),vec3(.015,.66,.54),a.g*b.g+.45*crest);
 gl_FragColor=vec4(c*(.5+.54*day),.66+crest*.31);
 #include <colorspace_fragment>
 }`,
  });
  function build(s: Site, detail: boolean) {
    const obj = new T.Group();
    obj.position.set(s.x, s.base, s.z);
    obj.scale.z = s.dir;
    const { geometry, lights } = carve(world, s, detail);
    obj.userData.detailed = detail || !s.length;
    const mesh = new T.Mesh(geometry, rock);
    mesh.castShadow = !s.length;
    obj.add(mesh);
    if (lights.length) {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(lights, 3));
      const points = new T.Points(g, glow);
      points.renderOrder = 3;
      obj.add(points);
    }
    if (s.kind === "Sea cave" || s.kind === "Waterfall cave") {
      const water = new T.PlaneGeometry(22, s.length)
        .rotateX(-PI / 2)
        .translate(0, s.kind === "Sea cave" ? -s.base : 0, s.length / 2);
      const surface = new T.Mesh(water, pool);
      surface.name = "pool";
      obj.add(surface);
    }
    group.add(obj);
    return obj;
  }
  let lastX = Infinity,
    lastZ = Infinity;
  function update(p: Pt, light: number, submerged: boolean, current?: Site) {
    day.value = light;
    uniforms.foot.value.copy(p);
    const x = Math.round(p.x / 16) * 16,
      z = Math.round(p.z / 16) * 16;
    if (x !== lastX || z !== lastZ) {
      const nearby = world.formations.nearby(x, z, 135);
      for (const [id, obj] of active)
        if (
          !nearby.some((s) => s.id === id) ||
          (!obj.userData.detailed &&
            Math.hypot(x - obj.position.x, z - obj.position.z) < 72)
        ) {
          group.remove(obj);
          for (const child of obj.children)
            (child as T.Mesh).geometry.dispose();
          active.delete(id);
        }
      for (const s of nearby)
        if (!active.has(s.id))
          active.set(s.id, build(s, Math.hypot(x - s.x, z - s.z) < 72));
      lastX = x;
      lastZ = z;
    }
    for (const [id, obj] of active) {
      const d = Math.hypot(p.x - obj.position.x, p.z - obj.position.z);
      obj.visible = (!current || current.id === id) && (!submerged || d < 54);
      for (const child of obj.children)
        if (child instanceof T.Points) child.visible = d < 54;
        else if (child.name === "pool") child.visible = !submerged;
        else if (child instanceof T.Mesh)
          child.geometry.setDrawRange(
            0,
            d > 57 ? child.geometry.userData.limit : Infinity,
          );
    }
  }
  return { group, update, lamp: uniforms.lamp, count: () => active.size };
}
