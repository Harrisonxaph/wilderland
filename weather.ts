import * as T from "three";
import type { World } from "./world.ts";

const ease = T.MathUtils.smoothstep;
function bank(t: number, a: number, b: number, fade: number) {
  return ease(t, a, a + fade) * (1 - ease(t, b - fade, b));
}

// Game time advances only while playing. Front edges travel from west to
// east. The bounded local offset also keeps the midnight handover continuous.
export function weatherAt(
  w: World,
  elapsed: number,
  x: number,
  z: number,
  y: number,
  reduce: boolean,
  fixture = "",
) {
  const date = Math.floor(elapsed / 24),
    h = elapsed - date * 24;
  const local =
    Math.sin(x * 0.012) * 0.49 + (w.noise(x / 180, z / 180) - 0.5) * 0.8;
  const time = h - local;
  const midday = 10.6 + 3.4 * w.hash(date, 785);
  // Guarantee a storm in the first cycle, then allow quieter days.
  const intensity = date === 0 ? 1 : ease(w.hash(date, 298), 0.17, 0.54);
  const squall = intensity * bank(time, midday - 1.6, midday + 2.55, 1.14);
  const shower =
    bank(time, 16.9, 20.5, 1.22) * (0.22 + 0.53 * w.hash(date, 192));
  const dawn = bank(time, 3.8, 8.35, 1.75) * (0.32 + 0.68 * w.hash(date, 69));
  const high = ease(y, 14, 39);
  let rain = Math.max(squall, shower);
  let mist =
    (0.21 + 0.79 * (1 - high)) *
    Math.max(dawn, bank(time, 17.4, 21.2, 1.35) * 0.48);
  let cloud = Math.max(
    rain,
    intensity * bank(time, midday - 2.8, midday + 3.3, 1.6),
    0.66 * mist,
  );
  // Use the same night index on the two sides of midnight.
  let aurora =
    (1 - ease(h, 3, 5.6) + ease(h, 20, 22.2)) *
    (0.36 + 0.64 * w.hash(Math.floor((elapsed + 6) / 24), 444));
  const seconds = elapsed * 15;
  const strike = Math.floor(seconds / 11);
  const age = seconds - strike * 11 - 1.4 - w.hash(strike, 100) * 4;
  let angle = w.hash(strike, 543) * Math.PI * 2;
  const strength = ease(squall, 0.77, 1);
  let flash =
    strength *
    bank(age, 0, 0.83, 0.14) *
    Math.exp(-Math.max(0, age - 0.14) * 3.3);
  let thunder =
    strength *
    bank(age, 1.25, 5.52, 0.38) *
    Math.exp(-Math.max(0, age - 1.65) * 0.78);
  if (["clear", "geyser", "fog", "storm", "rain", "aurora"].includes(fixture)) {
    rain = fixture === "storm" ? 1 : fixture === "rain" ? 0.79 : 0;
    mist = fixture === "fog" ? 1 : 0;
    cloud = Math.max(rain, 0.58 * mist);
    flash = fixture === "storm" ? 1 : 0;
    thunder = 0;
    angle = -0.49;
    aurora = fixture === "aurora" ? 1 : 0;
  }
  if (reduce) flash = 0;
  return { cloud, mist, rain, flash, thunder, angle, aurora, strike, seconds };
}
export type Weather = ReturnType<typeof weatherAt>;

export function weatherFX(w: World) {
  const group = new T.Group();
  const state = { value: new T.Vector4() },
    time = { value: 0 },
    strikeDir = { value: new T.Vector2() };
  const precipitation = new T.BufferGeometry();
  const coords = [];
  // Pairs of identical seeds keep the two ends of a drop together on wrap.
  for (let i = 0; i < 2000; i++) {
    const a = w.hash(i, 109),
      b = w.hash(i, 121),
      c = w.hash(i, 133);
    coords.push(a, b, c, a, b, c);
  }
  precipitation.setAttribute(
    "position",
    new T.Float32BufferAttribute(coords, 3),
  );
  const snow = { value: 0 };
  const rain = new T.LineSegments(
    precipitation,
    new T.ShaderMaterial({
      uniforms: { time, weather: state, snow },
      transparent: true,
      depthWrite: false,
      vertexShader: `uniform float time,snow;uniform vec4 weather;varying float opacity;
  void main(){
   float k=mod(float(gl_VertexID),2.);
   vec3 speed=vec3(2.+weather.z*2.,-16.-4.*position.x,1.4);
   float flake=smoothstep(position.z*.9,position.z*.9+.10,snow);
   vec3 drift=vec3(.75,-1.-position.x, .3)*time+vec3(.48*sin(time*1.6+position.x*80.),0.,.36*cos(time+position.y*42.));
   vec3 r=mod((position-.5)*vec3(20.,15.,20.)+mix(speed*time,drift,flake)-cameraPosition+vec3(10.,7.5,10.),vec3(20.,15.,20.))-vec3(10.,7.5,10.);
   vec4 eye=viewMatrix*vec4(cameraPosition+r-k*mix(speed*.026,vec3(.013,-.045,.004),flake),1.);
   opacity=mix(.56-.39*k,.96,flake)*smoothstep(1.,3.,-eye.z)*(1.-smoothstep(6.,10.,length(r)))*weather.z;
   gl_Position=projectionMatrix*eye;
  }`,
      fragmentShader: `varying float opacity;
  void main(){gl_FragColor=vec4(.71,.86,.98,opacity);}`,
    }),
  );
  rain.frustumCulled = false;
  rain.renderOrder = 5;
  const points: number[] = [],
    brightness: number[] = [];
  // A thin core and a translucent wider halo along each fork.
  function fork(
    a: number,
    b: number,
    slope: number,
    steps: number,
    size: number,
  ) {
    for (let i = 0; i < steps; i++) {
      const x = a + slope + size * 1.25 * (w.hash(steps, i) - 0.5),
        y = b - size;
      for (const width of [0.075, 0.36]) {
        const r = width * (0.4 + size * 0.6) * (1 - (0.68 * i) / steps);
        points.push(
          a - r,
          b,
          0,
          a + r,
          b,
          0,
          x - r,
          y,
          0,
          x - r,
          y,
          0,
          a + r,
          b,
          0,
          x + r,
          y,
          0,
        );
        for (let n = 0; n < 6; n++) brightness.push(width < 0.1 ? 1 : 0.13);
      }
      if (steps > 24 && i % 7 === 4)
        fork(a, b, i % 2 ? 0.54 : -0.5, 10 + (i % 6), 0.81);
      a = x;
      b = y;
    }
  }
  fork(0, 51, -0.14, 41, 1.32);
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geo.setAttribute("intensity", new T.Float32BufferAttribute(brightness, 1));
  const bolt = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      uniforms: { weather: state },
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      blending: T.AdditiveBlending,
      vertexShader: `attribute float intensity;varying float beam;void main(){beam=intensity;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying float beam;uniform vec4 weather;void main(){gl_FragColor=vec4(.72,.86,1.,beam*weather.w);}`,
    }),
  );
  group.add(rain, bolt);
  function update(
    f: Weather,
    eye: T.Vector3,
    covered: boolean,
    compact: boolean,
    frozen = 0,
  ) {
    snow.value = frozen;
    state.value.set(f.cloud, f.mist, f.rain, f.flash);
    time.value = f.seconds % 9600;
    strikeDir.value.set(Math.sin(f.angle), -Math.cos(f.angle));
    const drops = covered ? 0 : Math.floor(f.rain * (compact ? 1000 : 2000));
    rain.visible = drops > 0;
    precipitation.setDrawRange(0, drops * 2);
    bolt.visible = f.flash > 0.025 && !covered;
    if (bolt.visible) {
      bolt.position.set(
        eye.x + strikeDir.value.x * 69,
        eye.y - 3,
        eye.z + strikeDir.value.y * 69,
      );
      bolt.rotation.y = -f.angle;
      bolt.scale.x = f.strike % 2 ? 1 : -1;
    }
    return drops;
  }
  return { group, state, strikeDir, update };
}
