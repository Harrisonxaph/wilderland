import * as T from "three";
import {
  annals,
  dials,
  learned,
  runes,
  sound,
  tideBonus,
  type Dial,
} from "./tideArchive.ts";
import type { Changes, World } from "./world.ts";
import { items, type Survival, type Position } from "./provisions.ts";
import type { Site } from "./geology.ts";
import { range } from "./marine.ts";
import { occupies } from "./settlement.ts";
import { model as base } from "./fieldArt.ts";
function carve(kind: number, opened: boolean) {
  const { shape, rod, block, finish } = base(),
    gold = 0xc0904d,
    deep = 0x254343,
    light = [0xffcc73, 0xea8d68, 0x64dedd, 0xb39dff][kind];
  const size = kind === 3 ? 1.44 : 1;
  for (const d of [-1, 1]) {
    let x = d * size * 0.86;
    shape(
      [
        [x, -0.72, 0, 0.42, 0.37],
        [x, 0.26, 0, 0.34, 0.31],
        [x, 1.26, 0, 0.18, 0.23],
        [x, 1.51 + d * 0.13, 0, 0.05, 0.08],
      ],
      deep,
      7,
    );
    for (let j = 0; j < 3; j++)
      block(
        x,
        0.52 + 0.19 * j,
        0,
        0.52 - 0.046 * j,
        0.058,
        0.57 - 0.05 * j,
        gold,
      );
    rod([x, 0.42, 0], [x * 0.52, 1.6, 0], 0.063, gold);
  }
  if (kind === 1)
    shape(
      [
        [0, 1.16, 0, 0.32, 0.32],
        [0, 1.28, 0, 0.22, 0.22],
        [0, 1.74, 0, 0.16, 0.16],
        [0, 1.8, 0, 0.03, 0.03],
      ],
      gold,
      10,
    );
  if (kind === 2)
    for (let i = -2; i <= 2; i++)
      rod(
        [i * 0.21, 0.1, 0],
        [i * 0.21, 1.27 - 0.17 * Math.abs(i), 0],
        0.054,
        gold,
      );
  for (let i = 0; i < 20; i++) {
    const pt = (j: number, r: number): [number, number, number] => [
      r * Math.sin((j * Math.PI) / 10),
      1.87 + r * Math.cos((j * Math.PI) / 10),
      0,
    ];
    rod(pt(i, 0.69), pt(i + 1, 0.69), 0.066, i % 2 ? gold : deep);
    if (i % 2 === 0)
      rod(
        pt(i, 0.73),
        pt(i, 0.95 + (i % 4) * 0.07),
        0.09,
        opened ? deep : light,
        0.008,
      );
  }
  for (const d of [-1, 1]) rod([0, 2.34, 0], [d * 0.28, 1.86, 0], 0.036, gold);
  shape(
    [
      [0, 1.57, 0, 0.01, 0.01],
      [0, 1.92, 0, 0.2, 0.15],
      [0, 2.25, 0, 0.01, 0.01],
    ],
    opened ? deep : light,
    6,
  );
  return finish();
}
export function archive(
  w: World,
  p: Position,
  l: Survival,
  c: Changes,
  scene: T.Scene,
  stone: T.Material,
) {
  const pool = new Map<string, T.BufferGeometry>(),
    meshes: T.Mesh[] = [];
  const veil = new T.Mesh(
    new T.PlaneGeometry(2, 9),
    new T.ShaderMaterial({
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      uniforms: { clock: { value: 0 }, alpha: { value: 1 } },
      vertexShader:
        "varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec2 st;uniform float clock,alpha;void main(){
 float f=st.x*95.+sin(st.y*6.+clock)*1.4;
 float rays=pow(abs(sin(f)*cos(f*.46+clock*.3)),4.);
 float arc=abs(length((st-vec2(.5,.36))*vec2(1.6,1.))-.28);
 gl_FragColor=vec4(vec3(.022,.074,.147)+vec3(.1,.53,.56)*rays+vec3(.31,.23,.09)*(1.-smoothstep(.002,.008,arc)),alpha*(.8+.17*rays));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
    }),
  );
  veil.visible = false;
  scene.add(veil);
  let sites: Dial[] = [],
    key = "",
    clock = 0,
    rain = 0;
  function update(
    hidden: boolean,
    cave: Site | undefined,
    hours: number,
    wet: number,
    t: number,
  ) {
    clock = hours;
    rain = wet;
    const cell =
      hidden && !cave
        ? "inside"
        : (cave?.id ?? [Math.floor(p.x / 9), Math.floor(p.z / 9)].join());
    if (cell !== key) {
      key = cell;
      sites = cell === "inside" ? [] : dials(w, p, cave);
    }
    veil.visible = false;
    for (const m of meshes) m.visible = false;
    sites.forEach((s, i) => {
      if (occupies(l.home, s.x, s.z, 0.5)) return;
      const id = s.kind + "-" + !!c[s.key];
      if (!pool.has(id)) pool.set(id, carve(s.kind, !!c[s.key]));
      if (!meshes[i]) {
        const m = new T.Mesh(pool.get(id), stone);
        m.castShadow = m.receiveShadow = true;
        meshes.push(m);
        scene.add(m);
      }
      const m = meshes[i];
      m.geometry = pool.get(id)!;
      m.visible = true;
      m.position.set(s.x, s.y, s.z);
      if (s.width && !c[s.key]) {
        veil.visible = true;
        veil.position.set(s.x, s.y + 3.6, s.z - (cave?.dir ?? 1) * -0.32);
        veil.scale.x = s.width * 1.12;
        veil.material.uniforms.clock.value = t;
        veil.material.uniforms.alpha.value = Math.min(
          1,
          Math.abs(p.z - s.z) / 2,
        );
      }
    });
  }
  function page(
    line: (s: string) => void,
    button: (s: string, f: () => void) => void,
    say: (s: string) => void,
  ) {
    const s = sites.find(
      (a) =>
        range(a, p) < 4.8 &&
        Math.abs(p.y - a.y) < 3 &&
        !occupies(l.home, a.x, a.z, 0.5),
    );
    if (s && !c[s.key]) {
      line(annals[s.kind][0] + " · Follow the engraving from base to rim.");
      line(
        s.order
          .map(
            (i) =>
              ["a stalk by the bank", "a crest of water", "a burning disc"][i],
          )
          .join(" → "),
      );
      line(
        tideBonus(clock, rain)
          ? "A second mineral gleams in the cuts."
          : "Rain or night draws more from the cuts.",
      );
      runes.forEach((r, i) =>
        button(r, () => say(sound(l, p, c, s, i, clock, rain))),
      );
    } else if (!s)
      line(
        "Look for circles of brass on monuments, at arches and deep in caves. Stand within four paces to read one.",
      );
    annals.forEach(([, id, text], i) => {
      if (learned(c, i))
        line(items[id].name + " · " + text + " " + items[id].hint);
    });
  }
  function collide(avoid:(x:number,z:number,r:number)=>void){
    sites.forEach((s,i)=>{
      if(!meshes[i]?.visible||Math.abs(p.y-s.y)>2.6)return
      for(const d of [-1,1])avoid(s.x+d*(s.width?1.44:1)*.86,s.z,.45)
      if(!s.width)avoid(s.x,s.z,.36)
    })
  }
  return { update, page,collide };
}
