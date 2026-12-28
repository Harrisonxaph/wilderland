import * as T from "three";
import {
  layout,
  absolute,
  threshold,
  type Layout,
  type District,
} from "./depth.ts";
import { architecture, assemble } from "./masonry.ts";
import type { World } from "./world.ts";

export function depthView(w: World, scene: T.Scene, ground: T.Texture) {
  const inside = new T.Scene();
  inside.background = new T.Color(0x102239);
  inside.fog = new T.FogExp2(0x1d3036, 0.041);
  const key = new T.DirectionalLight(0xffce98, 1.59);
  key.position.set(-5, 7, 5);
  inside.add(new T.HemisphereLight(0xc0eaff, 0x93664b, 1.4), key);
  const exterior = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });
  const frost = exterior.clone();
  frost.defines = { FROZEN_STONE: 1 };
  const interior = new T.MeshBasicMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });
  const lamplight = { value: 0 },
    time = { value: 0 },
    cistern = { value: 0 },
    axis = { value: 0 },
    span = { value: 3.52 },
    feet = { value: new T.Vector3() };
  for (const mat of [exterior, frost, interior]) {
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, {
        grain: { value: ground },
        clock: time,
        lamplight,
        cistern,
        axis,
        span,
        feet,
      });
      shader.vertexShader =
        "varying vec3 block;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nblock=position;",
        );
      shader.fragmentShader =
        "varying vec3 block;uniform sampler2D grain;uniform vec3 feet;uniform float clock,axis,span,lamplight,cistern;\n" +
        shader.fragmentShader.replace(
          "#include <color_fragment>",
          `
    #include <color_fragment>
    vec3 b=block;
    vec2 g=b.xy+b.z*vec2(.63,-.57);
    // Packed fields reveal slate cracks and broad patches of damp, with
    // gravity-aligned mineral stains beneath worn stone and timber.
    vec3 chips=texture2D(grain,g*.139).rgb;
    vec3 streaks=texture2D(grain,vec2(b.x+.62*b.z,.13*b.y-.05*b.z)*.26).rgb;
    float grit=texture2D(grain,g*.81).r;
    float split=smoothstep(.22,.51,chips.g);
    float patina=clamp(.91+(grit-.55)*1.18+(chips.g-.52)*.82+(streaks.r-.55)*1.17,.37,1.33);
    float damp=smoothstep(.46,.69,streaks.r*.58+chips.r*.42);
    float age=smoothstep(.54,.72,chips.r+(grit-.51)*.52);

    vec3 tint=diffuseColor.rgb;
    float flame=step(1.28,max(tint.r,max(tint.g,tint.b)));
    float pulse=1.+.054*sin(clock*3.1+b.x)+.043*sin(clock*5.);
    diffuseColor.rgb*=patina*mix(.55,1.,split);
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.39,.48,.42),damp);
    #ifdef FROZEN_STONE
      vec3 lichen=vec3(.19,.225,.24);
    #else
      vec3 lichen=vec3(.09,.117,.044);
    #endif
    // Keep dark openings readable. Frost and lichen cling to stone,
    // leaving the black recess behind the portal and torn fabric clear.
    float stoneMask=smoothstep(.03,.13,min(tint.r,min(tint.g,tint.b)));
    diffuseColor.rgb=mix(diffuseColor.rgb,lichen*patina,age*.54*stoneMask*(1.-flame));
    ${
      mat !== interior
        ? `
      diffuseColor.rgb*=.63+.37*smoothstep(.01,1.73,b.y+grit*.42);
      totalEmissiveRadiance+=tint*flame*pulse;
    `
        : `
      // Evaluate a few light pools analytically, without per-lamp draw passes.
      float base=clamp(b.z, -8.,0.)*.25+clamp(b.z+20.,-8.,0.)*.22;
      vec3 q=vec3(abs(b.x),b.y-base,b.z);
      vec3 n=normalize(cross(dFdx(b),dFdy(b)));
      float endRoom=step(24.,-q.z);
      // Only the two surviving sconces in each hall still throw light.
      vec3 lamp=vec3(b.x-axis*endRoom,q.y,q.z)-vec3(mix(3.86,span,endRoom),2.06,mix(-9.33,-29.65,endRoom));
      vec3 other=vec3(b.x-axis*endRoom,q.y,q.z)-vec3(-mix(3.86,span,endRoom),2.06,mix(-17.19,-36.87,endRoom));
      float fire=5.56/(1.+min(dot(lamp,lamp),dot(other,other)));
      vec3 gem=q-vec3(abs(axis),3.6,-37.);
      vec3 seal=q-vec3(26.,2.8,-11.6);
      float halo=13./(1.+dot(gem,gem))+8./(1.+dot(seal,seal));
      float sky=smoothstep(-8.,4.,q.z);
      vec3 light=vec3(.20,.29,.45)+vec3(1.,.46,.17)*fire*pulse+vec3(.31,.77,.78)*(.87*halo+sky);
      vec2 breakAbove=vec2(b.x-.31*q.y+1.3,b.z+16.-.42*q.y);
      light+=vec3(.47,.74,.87)*exp(-.124*dot(breakAbove,breakAbove))*(.85+.3*chips.g);
      float shaft=length(vec2(q.x-16.+.16*q.y,q.z+14.));
      light+=vec3(.66,.97,.99)*exp(-shaft*shaft*.35);
      // Shallow channels in the eastern spillway have an uninterrupted stone walking edge.
      float channel=abs(q.x-16.+.19*sin(q.z*1.4));
      if(channel<.72&&q.z< -16.&&q.y<.16&&n.y*n.y>.65){
        float wave=.5+.5*sin(q.z*6.+clock*3.+chips.g*5.);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.12,.68,.77)*(.86+.3*wave),1.-smoothstep(.41,.72,channel));
      }
      vec3 foot=b-feet;light+=lamplight*vec3(1.,.61,.27)/(1.+dot(foot,foot)*.21);
      light*=1.-.73*exp(-4.1*dot(foot,foot));
      light*=.66+.34*abs(dot(n,normalize(vec3(.39,.8,.21))));
      light*=.57+.43*abs(n.y)+.4*smoothstep(.03,1.32,q.y);
      diffuseColor.rgb=mix(diffuseColor.rgb*light,tint*pulse*1.08,flame);
 // The floor of the return gallery is worn into a shallow reservoir.
 float r=distance(b.xz,vec2(cistern,-14.));
 if(r<3.36&&q.y<.46&&n.y*n.y>.48){
 float ripple=.5+.5*sin(r*14.-clock*1.7+chips.g*6.);
 float cap=1.-smoothstep(2.78,2.88,r);
 vec3 water=vec3(.03,.38,.45)*(.36+.51*ripple)*(.45+chips.r);
 vec3 basin=mix(vec3(.29,.25,.17)*patina,water,cap);
 diffuseColor.rgb=mix(diffuseColor.rgb,basin,.83);
 }
    `
    }
   `,
        );
    };
  }
  const active = new Map<string, T.Mesh>();
  let bucket = "",
    vault: Layout | undefined,
    hall: T.Mesh | undefined;
  // Keep the previous LOD visible while its replacement is built.
  const queue = new Map<
    string,
    { site: District; detail: boolean; work: ReturnType<typeof assemble> }
  >();
  function advance(work: ReturnType<typeof assemble>) {
    const until = performance.now() + 1.2;
    do {
      const next = work.next();
      if (next.done) return next.value;
    } while (performance.now() < until);
  }
  // Keep only the neighbouring interior across repeated first/second stair crossings.
  let previous: { id: string; geometry: T.BufferGeometry } | undefined;
  let prepared:
    | {
        id: string;
        work?: ReturnType<typeof assemble>;
        geometry?: T.BufferGeometry;
      }
    | undefined;
  function prepare(s: District) {
    if (prepared?.id !== s.id) {
      prepared?.geometry?.dispose();
      prepared = { id: s.id, work: assemble(s, layout(s)) };
    }
    if (prepared.geometry) return;
    prepared.geometry = advance(prepared.work!);
    if (prepared.geometry) prepared.work = undefined;
  }
  function build(
    s: District,
    detail: boolean,
    geometry: T.BufferGeometry,
    plan?: Layout,
  ) {
    const mesh = new T.Mesh(
      geometry,
      plan ? interior : s.zone === "Mountains" ? frost : exterior,
    );
    const a = absolute(s, 0, plan ? threshold : 0);
    mesh.position.set(a.x, s.y, a.z);
    mesh.rotation.y = (s.turn * Math.PI) / 2;
    mesh.userData.detail = detail;
    mesh.receiveShadow = !plan;
    (plan ? inside : scene).add(mesh);
    return mesh;
  }
  function remove(mesh: T.Mesh) {
    mesh.removeFromParent();
    mesh.geometry.dispose();
  }
  function update(
    hero: T.Group,
    camera: T.Camera,
    plan: Layout | undefined,
    t: number,
  ) {
    const p = hero.position;
    time.value = t;
    hero.visible =
      (!plan && !w.ruins.clear(p.x, p.z)) ||
      Math.hypot(p.x - camera.position.x, p.z - camera.position.z) > 0.64;
    if (vault !== plan) {
      vault = plan;
      const reuse =
        previous && previous.id === plan?.key ? previous.geometry : undefined;
      if (reuse) previous = undefined;
      if (hall) {
        previous?.geometry.dispose();
        previous = { id: hall.userData.id, geometry: hall.geometry };
        hall.removeFromParent();
      }
      hall = undefined;
      (plan ? inside : scene).add(hero);
      if (plan) {
        const style = plan.site.style;
        const wash =
          plan.theme?.ink ??
          (style === "Meridian"
            ? 0xc997ff
            : style === "Mountains"
              ? 0xff9e59
              : style === "Woodland"
                ? 0xc8ed98
                : style === "Marshlands"
                  ? 0x89ffd3
                  : style === "Coastlands"
                    ? 0x88dbff
                    : 0xffce98);
        key.color.setHex(wash);
        inside.fog!.color.setHex(wash).multiplyScalar(0.041);
        cistern.value = -4 * plan.far * plan.hand;
        axis.value = plan.anchors.boss.x;
        span.value = plan.hall * 4 - 0.48;
        if (reuse) hall = build(plan.site, true, reuse, plan);
        else if (prepared?.id === plan.key) {
          while (!prepared.geometry) prepare(plan.site);
          hall = build(plan.site, true, prepared.geometry, plan);
          prepared = undefined;
        } else
          hall = build(plan.site, true, architecture(plan.site, plan), plan);
        hall.userData.id = plan.key;
      }
    }
    if (plan) {
      hall!.worldToLocal(feet.value.copy(p));
      return;
    }
    const site = w.ruins.at(p.x, p.z);
    if (previous && (!site || Math.hypot(p.x - site.x, p.z - site.z) > 32)) {
      previous.geometry.dispose();
      previous = undefined;
    }
    if (
      site &&
      previous?.id !== site.id &&
      Math.hypot(p.x - site.x, p.z - site.z) < 24
    )
      prepare(site);
    else if (
      prepared &&
      (!site || Math.hypot(p.x - site.x, p.z - site.z) > 32)
    ) {
      prepared.geometry?.dispose();
      prepared = undefined;
    }
    const x = Math.round(p.x / 10) * 10,
      z = Math.round(p.z / 10) * 10;
    const k = x + "," + z;
    if (k !== bucket) {
      bucket = k;
      for (const [id, m] of active)
        if (Math.hypot(m.position.x - x, m.position.z - z) > 123) {
          remove(m);
          active.delete(id);
        }
      for (const [id, job] of queue)
        if (Math.hypot(job.site.x - x, job.site.z - z) > 123) queue.delete(id);
      for (const s of w.ruins.nearby(x, z, 123)) {
        const d = Math.hypot(s.x - x, s.z - z);
        let mesh = active.get(s.id);
        const detail = d < (mesh?.userData.detail ? 70 : 55);
        if (mesh?.userData.detail === detail) queue.delete(s.id);
        else if (d < 34) {
          // Cold load in the street or at the exit. Never show invisible walls.
          queue.delete(s.id);
          if (mesh) remove(mesh);
          mesh = build(s, true, architecture(s));
          active.set(s.id, mesh);
        } else if (queue.get(s.id)?.detail !== detail) {
          queue.set(s.id, {
            site: s,
            detail,
            work: assemble(s, undefined, detail),
          });
        }
        if (mesh) mesh.castShadow = d < 42;
      }
    }
    const job = queue.values().next().value;
    if (job) {
      const geometry = advance(job.work);
      if (!geometry) return;
      const s = job.site;
      queue.delete(s.id);
      const old = active.get(s.id);
      if (old) remove(old);
      const m = build(s, job.detail, geometry);
      m.castShadow = Math.hypot(s.x - x, s.z - z) < 42;
      active.set(s.id, m);
    }
  }
  return { inside, update, lamplight };
}
