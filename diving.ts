import * as T from "three";
import { shoals } from "./seabed.ts";
import type { World } from "./world.ts";

export function submersion(
  depth: number,
  input: number,
  dt: number,
  x: number,
  z: number,
  heading: number,
  world: Pick<World, "floorAt"> & Partial<Pick<World["history"], "diveBed">>,
) {
  const bed = world.floorAt(x, z);
  if (bed >= -0.92) return 0;
  let limit = -(world.diveBed?.(x, z, bed) ?? bed) - 0.76;
  // Allow for a prone swimmer’s head and kicking boots.
  for (const d of [-0.88, 0.8]) {
    limit = Math.min(
      limit,
      -world.floorAt(x - d * Math.sin(heading), z - d * Math.cos(heading)) -
        0.52,
    );
  }
  if (limit < 0.72) return 0;
  return T.MathUtils.clamp(depth + dt * input * 1.72, 0, limit);
}

export function followDiver(
  camera: T.PerspectiveCamera,
  p: T.Vector3,
  depth: number,
  yaw: number,
  pitch: number,
  world: Pick<World, "floorAt">,
) {
  const aim = -depth + 0.31,
    tilt = T.MathUtils.clamp(pitch + 0.18, -0.87, 0.8);
  const reach = (camera.aspect < 1 ? 4.7 : 3.85) * Math.cos(tilt);
  const ax = Math.sin(yaw) * reach,
    az = Math.cos(yaw) * reach;
  // Raise the eye or shorten the boom where it would emerge through a bank.
  let height = T.MathUtils.clamp(
    aim + reach * Math.tan(tilt),
    -depth - 2.26,
    -0.19,
  );
  let length = 1;
  for (let i = 1; i <= 16; i++) {
    const t = i / 16;
    const minY = world.floorAt(p.x + ax * t, p.z + az * t) + 0.21;
    const needed = aim + (minY - aim) / t;
    if (needed > -0.15) {
      length = (i - 1) / 16;
      break;
    }
    height = Math.max(height, needed);
  }
  camera.position.set(
    p.x + ax * length,
    aim + (height - aim) * length,
    p.z + az * length,
  );
  // Let an upward drag reveal the surface even when the seabed limits
  // how far the camera can descend behind the swimmer.
  const lift =
    T.MathUtils.smoothstep(-pitch, 0.18, 1.05) *
    Math.min(0.62, reach * length * 0.18);
  camera.lookAt(p.x, aim + lift, p.z);
}

export function lagoon(
  scene: T.Scene,
  world: World,
  ripples: T.Texture,
  direction: { value: T.Vector3 },
) {
  const time = { value: 0 },
    light = { value: 1 };
  const ceiling = new T.Mesh(
    new T.PlaneGeometry(90, 90).rotateX(Math.PI / 2),
    new T.ShaderMaterial({
      uniforms: {
        time,
        light,
        ripples: { value: ripples },
        sunDir: direction,
        haze: { value: scene.fog!.color },
      },
      vertexShader: `
    varying vec3 v;
    void main(){
      v=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);
    }`,
      fragmentShader: `
    varying vec3 v;
    uniform sampler2D ripples; uniform vec3 sunDir,haze;
    uniform float time,light;
    void main(){
      vec3 a=texture2D(ripples,v.xz*vec2(.115,.083)+time*vec2(.012,-.038)).rgb;
      vec3 b=texture2D(ripples,mat2(.8,.6,-.6,.8)*v.xz*.267+time*vec2(-.025,.049)).rgb;
      vec3 ray=normalize(v-cameraPosition);
      vec2 slope=.23*(a.rg-.5)+.13*(b.rg-.5);
      vec3 n=normalize(vec3(slope.x,1.,slope.y));
      float angle=dot(n,ray);
      // The sky is brightest inside Snell's window. Outside the cone the
      // surface reflects light from the lakebed.
      float window=smoothstep(.606,.72,angle);
      vec3 lightDir=normalize(vec3(sunDir.x*.75,.67+.33*sunDir.y,sunDir.z*.75));
      float glow=max(0.,dot(ray,lightDir)+.16*dot(slope,sunDir.xz));
      vec3 colour=mix(vec3(.012,.153,.164)*(.6+.75*a.g+.65*b.g),vec3(.39,.85,.98)*(.75+.46*b.g),window);
      colour+=vec3(.68,.89,.92)*pow(glow,18.)*(.46+a.g)*window;
      colour+=vec3(.08,.26,.25)*a.b*max(0.,angle);
      float rays=pow(max(0.,.54+.22*sin(v.x*1.4+v.z*.8+a.r*2.)+.24*cos(v.z*2.8+b.g*3.)),4.);
      colour+=rays*vec3(.23,.36,.27)*smoothstep(.07,.84,glow)*window;
      float range=smoothstep(3.,21.,distance(v,cameraPosition));
      gl_FragColor=vec4(mix(colour*(.074+light*.926),haze,range),1.);
      #include <colorspace_fragment>
    }`,
    }),
  );
  const group = new T.Group();
  scene.add(group);
  group.add(ceiling);
  const wake = { value: new T.Vector3() },
    silt = { value: 0 },
    last = new T.Vector3();
  const coords = [];
  for (let i = 1; i <= 280; i++)
    coords.push((i * 0.618) % 1, (i * 0.75487) % 1, (i * 0.417) % 1);
  const points = new T.BufferGeometry();
  points.setAttribute("position", new T.Float32BufferAttribute(coords, 3));
  const motes = new T.Points(
    points,
    new T.ShaderMaterial({
      uniforms: { time, light, wake, silt },
      transparent: true,
      depthWrite: false,
      vertexShader: `
    uniform float time,silt; uniform vec3 wake;
    varying float alpha;
    void main(){
      vec3 drift=vec3(.09*sin(time+position.z*19.),time*(.21+.53*position.z),time*.073);
      vec3 d=mod(position*12.+drift-cameraPosition+6.,12.)-6.;
      bool dust=position.x<.21;
      if(dust){
       vec3 driftBed=vec3(sin(position.z*120.),position.y*.46,cos(position.z*120.))*(.38+position.z*1.8);
       d=wake-cameraPosition+driftBed+vec3(.04*sin(time+position.z*90.),(1.-silt)*.8,0.);
      }
      vec4 eye=viewMatrix*vec4(cameraPosition+d,1.);
      gl_Position=projectionMatrix*eye;
      gl_PointSize=clamp(7./max(.65,-eye.z),1.,7.);
      alpha=(1.-smoothstep(3.,6.,length(d)))*smoothstep(.3,1.3,-eye.z);
      if(dust){alpha*=silt*.75;gl_PointSize*=2.;}
    }`,
      fragmentShader: `
    uniform float light;
    varying float alpha;
    void main(){
      float r=length(gl_PointCoord-.5);
      gl_FragColor=vec4(.59,.87,.95,alpha*(.18+.28*light)*(1.-smoothstep(.39,.5,r))*(.3+.7*smoothstep(.22,.39,r)));
    }`,
    }),
  );
  motes.frustumCulled = false;
  group.add(motes);
  const bed = shoals(scene, world, time);
  function update(p: T.Vector3, under: boolean, seconds: number, day: number) {
    if (under) {
      const dt = Math.max(0, seconds - time.value),
        floor = world.floorAt(p.x, p.z);
      silt.value = Math.max(0, silt.value - dt * 0.53);
      if (p.y < floor + 1.25 && last.distanceToSquared(p) > 0.0225) {
        wake.value.set(p.x, floor + 0.16, p.z);
        silt.value = 1;
        last.copy(p);
      }
    } else silt.value = 0;
    group.visible = under;
    ceiling.position.set(p.x, 0, p.z);
    time.value = seconds;
    light.value = day;
  }
  return { update, bed };
}
