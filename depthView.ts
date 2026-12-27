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
  inside.fog = new T.FogExp2(0x173452, 0.034);
  const key = new T.DirectionalLight(0xffcc92, 2.05);
  key.position.set(-5, 7, 5);
  inside.add(new T.HemisphereLight(0xc0eaff, 0x93664b, 1.4), key);
  const exterior = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });
  const interior = new T.MeshBasicMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });
  const time = { value: 0 },
    span = { value: 3.52 },
    feet = { value: new T.Vector3() };
  for (const mat of [exterior, interior]) {
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, {
        grain: { value: ground },
        clock: time,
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
        "varying vec3 block;uniform sampler2D grain;uniform vec3 feet;uniform float clock,span;\n" +
        shader.fragmentShader.replace(
          "#include <color_fragment>",
          `
    #include <color_fragment>
    vec3 b=block;
    vec2 g=b.xy+b.z*vec2(.63,-.57);
    float patina=0.62+0.76*texture2D(grain,g*.34).r+0.46*texture2D(grain,g*1.3).g;
    vec3 tint=diffuseColor.rgb;
    float flame=step(1.28,max(tint.r,max(tint.g,tint.b)));
    float pulse=1.+.054*sin(clock*3.1+b.x)+.043*sin(clock*5.);
    diffuseColor.rgb*=patina;
    ${
      mat === exterior
        ? `
      diffuseColor.rgb*=.72+.28*smoothstep(0.,1.4,b.y);
      totalEmissiveRadiance+=tint*flame*pulse;
    `
        : `
      // Evaluate a few light pools analytically, without per-lamp draw passes.
      float base=clamp(b.z, -8.,0.)*.25+clamp(b.z+20.,-8.,0.)*.22;
      vec3 q=vec3(abs(b.x),b.y-base,b.z);
      vec3 n=normalize(cross(dFdx(b),dFdy(b)));
      float endRoom=step(24.,-q.z);
      vec3 lamp=q-vec3(mix(3.86,span,endRoom),2.13, mix(-14.,-34.,endRoom)+.74);
      lamp.z=abs(lamp.z)-mix(3.93,3.61,endRoom);
      vec3 side=vec3(mod(q.x,4.)-2.,q.y-2.1,mod(q.z+2.,8.)-4.);
      float fire=max(5.2/(1.+dot(lamp,lamp)),2.3/(1.+dot(side,side)));
      vec3 gem=q-vec3(0.,3.6,-37.);
      vec3 seal=q-vec3(26.,2.8,-11.6);
      float halo=13./(1.+dot(gem,gem))+8./(1.+dot(seal,seal));
      float sky=smoothstep(-8.,4.,q.z);
      vec3 light=vec3(.17,.28,.45)+vec3(1.,.47,.16)*fire*pulse+vec3(.33,.86,1.)*(halo+sky);
      vec3 foot=b-feet;
      light*=1.-.73*exp(-4.1*dot(foot,foot));
      light*=.66+.34*abs(dot(n,normalize(vec3(.39,.8,.21))));
      light*=.57+.43*abs(n.y)+.4*smoothstep(.03,1.32,q.y);
      diffuseColor.rgb=mix(diffuseColor.rgb*light,tint*pulse*1.64,flame);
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
    const mesh = new T.Mesh(geometry, plan ? interior : exterior);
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
      if (hall) {
        if (prepared) prepared.geometry?.dispose();
        hall.removeFromParent();
        prepared = { id: hall.userData.id, geometry: hall.geometry };
      }
      hall = undefined;
      (plan ? inside : scene).add(hero);
      if (plan) {
        span.value = plan.hall * 4 - 0.48;
        if (prepared?.id === plan.site.id) {
          while (!prepared.geometry) prepare(plan.site);
          hall = build(plan.site, true, prepared.geometry, plan);
          prepared = undefined;
        } else
          hall = build(plan.site, true, architecture(plan.site, plan), plan);
        hall.userData.id = plan.site.id;
      }
    }
    if (plan) {
      hall!.worldToLocal(feet.value.copy(p));
      return;
    }
    const site = w.ruins.at(p.x, p.z);
    if (site && Math.hypot(p.x - site.x, p.z - site.z) < 24) prepare(site);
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
  return { inside, update };
}
