import * as T from "three";
import type { World } from "./world.ts";

export function submersion(
  depth: number,
  input: number,
  dt: number,
  x: number,
  z: number,
  heading: number,
  world: World,
) {
  const bed = world.floorAt(x, z);
  if (bed >= -0.92) return 0;
  let limit = -bed - 0.76;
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
  world: World,
) {
  const aim = -depth + 0.31,
    tilt = T.MathUtils.clamp(pitch + 0.18, -0.55, 0.8);
  const reach = (camera.aspect < 1 ? 4.7 : 3.85) * Math.cos(tilt);
  const ax = Math.sin(yaw) * reach,
    az = Math.cos(yaw) * reach;
  // Raise the eye or shorten the boom where it would emerge through a bank.
  let height = T.MathUtils.clamp(
    aim + reach * Math.tan(tilt),
    -depth - 0.62,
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
  camera.lookAt(p.x, aim, p.z);
}

export function lagoon(scene: T.Scene, world: World, foam: T.Texture) {
  const time = { value: 0 },
    light = { value: 1 };
  const ceiling = new T.Mesh(
    new T.PlaneGeometry(90, 90).rotateX(Math.PI / 2),
    new T.ShaderMaterial({
      uniforms: { time, light, foam: { value: foam } },
      vertexShader: `
    varying vec3 v;
    void main(){
      v=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);
    }`,
      fragmentShader: `
    varying vec3 v;
    uniform sampler2D foam;
    uniform float time,light;
    void main(){
      vec2 uv=v.xz*vec2(.049,.115);
      float a=texture2D(foam,uv+time*vec2(.014,.019)).r;
      float b=texture2D(foam,uv*2.35-time*vec2(.021,.017)).r;
      vec3 ray=normalize(v-cameraPosition);
      float glow=max(0.,dot(ray,normalize(vec3(.35,.68,-.58))));
      float window=smoothstep(.22,.96,ray.y+.38*(a+b-1.));
      vec3 colour=mix(vec3(.009,.17,.22),vec3(.55,.93,.91),window);
      colour+=vec3(.66,.91,.81)*pow(glow,12.)*(.46+a);
      colour*=.76+.74*a+.95*smoothstep(.48,.72,b);
      float range=smoothstep(3.,21.,distance(v,cameraPosition));
      gl_FragColor=vec4(mix(colour,vec3(.009,.145,.186),range)*(.11+light*.89),1.);
      #include <colorspace_fragment>
    }`,
    }),
  );
  const group = new T.Group();
  scene.add(group);
  group.add(ceiling);
  const coords = [];
  for (let i = 1; i <= 280; i++)
    coords.push((i * 0.618) % 1, (i * 0.75487) % 1, (i * 0.417) % 1);
  const points = new T.BufferGeometry();
  points.setAttribute("position", new T.Float32BufferAttribute(coords, 3));
  const motes = new T.Points(
    points,
    new T.ShaderMaterial({
      uniforms: { time, light },
      transparent: true,
      depthWrite: false,
      vertexShader: `
    uniform float time;
    varying float alpha;
    void main(){
      vec3 drift=vec3(.09*sin(time+position.z*19.),time*(.21+.53*position.z),time*.073);
      vec3 d=mod(position*12.+drift-cameraPosition+6.,12.)-6.;
      vec4 eye=viewMatrix*vec4(cameraPosition+d,1.);
      gl_Position=projectionMatrix*eye;
      gl_PointSize=clamp(7./max(.65,-eye.z),1.,7.);
      alpha=(1.-smoothstep(3.,6.,length(d)))*smoothstep(.3,1.3,-eye.z);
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
  const pos: number[] = [],
    col: number[] = [];
  for (let n = 0; n < 6; n++) {
    const a = 2.4 * n;
    function put(t: number, s: number) {
      const offset = t * t * 0.32 + 0.115 * Math.sin(t * 7 + n) * t;
      const w = 0.048 * (1 - t * t) * s;
      pos.push(
        Math.sin(a) * offset + w * Math.cos(a),
        t * (0.68 + 0.21 * Math.cos(n * 4)),
        Math.cos(a) * offset - w * Math.sin(a),
      );
      col.push(0.18 + t * 0.53, 0.32 + t * 0.94, 0.14 + t * 0.49);
    }
    for (let i = 0; i < 4; i++) {
      const lo = i / 4,
        hi = lo + 0.25;
      put(lo, -1);
      put(lo, 1);
      put(hi, 1);
      put(lo, -1);
      put(hi, 1);
      put(hi, -1);
    }
  }
  const kelp = new T.BufferGeometry();
  kelp.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  kelp.setAttribute("color", new T.Float32BufferAttribute(col, 3));
  kelp.computeVertexNormals();
  const leaves = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });
  leaves.onBeforeCompile = (shader) => {
    shader.uniforms.seconds = time;
    shader.vertexShader =
      "uniform float seconds;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
      transformed.x+=.2*position.y*position.y*sin(seconds*1.23+instanceMatrix[3].x+position.y*4.);
    `,
      );
  };
  const weeds = new T.InstancedMesh(kelp, leaves, 625),
    stones = new T.InstancedMesh(
      new T.DodecahedronGeometry(),
      new T.MeshLambertMaterial({ flatShading: true }),
      625,
    );
  group.add(weeds, stones);
  const matrix = new T.Matrix4(),
    scale = new T.Vector3(),
    tint = new T.Color();
  let cell = "";
  function update(p: T.Vector3, under: boolean, seconds: number, day: number) {
    group.visible = under;
    if (!under) return;
    ceiling.position.set(p.x, 0, p.z);
    time.value = seconds;
    light.value = day;
    const cx = Math.round(p.x / 4),
      cz = Math.round(p.z / 4);
    if (cell === cx + "," + cz) return;
    cell = cx + "," + cz;
    weeds.count = stones.count = 0;
    for (let i = 2 * cx - 12; i <= 2 * cx + 12; i++)
      for (let j = 2 * cz - 12; j <= 2 * cz + 12; j++) {
        const x = 2 * (i + world.hash(i, j)),
          z = 2 * (j + world.hash(j + 23, i)),
          y = world.floorAt(x, z);
        if (y > -0.76) continue;
        const k = world.hash(i - 16, j + 3),
          rock = k < 0.25;
        if (!rock && world.noise(x / 6, z / 6) < 0.42) continue;
        const batch = rock ? stones : weeds;
        const r = rock ? 0.11 + 1.77 * k : 0.52 + k * 0.68;
        scale.set(r, rock ? r * 0.73 : Math.min(-y * 0.82, r * 1.17), r * 0.79);
        matrix
          .makeRotationY(71 * k)
          .scale(scale)
          .setPosition(x, y - 0.05, z);
        batch.setMatrixAt(batch.count, matrix);
        batch.setColorAt(
          batch.count++,
          tint.set(rock ? 0x788780 : k > 0.64 ? 0x80b152 : 0x469553),
        );
      }
    for (const batch of [weeds, stones]) {
      batch.instanceMatrix.needsUpdate = true;
      if (batch.instanceColor) batch.instanceColor.needsUpdate = true;
      batch.computeBoundingSphere();
    }
  }
  return { update, weeds, stones };
}
