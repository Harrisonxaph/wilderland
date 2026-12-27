import * as T from "three";
import { local, type Home } from "./settlement.ts";
import type { Position } from "./provisions.ts";

// A single small transparent pass for hearth smoke, sparks, garden lights
// and water falling from the thatch. Never allocate a light per house.
export function settlementWeather(scene: T.Scene) {
  const capacity = 112,
    geom = new T.BufferGeometry();
  const pos = new T.BufferAttribute(new Float32Array(capacity * 3), 3).setUsage(
    T.DynamicDrawUsage,
  );
  const rgba = new T.BufferAttribute(
    new Float32Array(capacity * 4),
    4,
  ).setUsage(T.DynamicDrawUsage);
  geom.setAttribute("position", pos);
  geom.setAttribute("mist", rgba);
  const cloud = new T.Points(
    geom,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `attribute vec4 mist; varying vec4 tint;
   void main(){vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;
   gl_PointSize=clamp(375.*mist.a/max(1.,-v.z),1.,52.);
   tint=vec4(mist.rgb,(mist.a>.25?.20:.89)*smoothstep(.7,2.,-v.z)*(1.-smoothstep(12.,23.,-v.z)));}`,
      fragmentShader: `varying vec4 tint;
   void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(tint.rgb,tint.a*(1.-smoothstep(.06,.5,r)));
   #include <colorspace_fragment>
   }`,
    }),
  );
  cloud.frustumCulled = false;
  scene.add(cloud);
  let count = 0,
    wet = 0;
  function dot(
    x: number,
    y: number,
    z: number,
    r: number,
    g: number,
    b: number,
    width: number,
  ) {
    if (count === capacity) return;
    pos.setXYZ(count, x, y, z);
    rgba.setXYZW(count++, r, g, b, width);
  }
  return (
    home: Home | undefined,
    p: Position,
    day: number,
    rain: number,
    t: number,
    dt: number,
    low: boolean,
    hidden: boolean,
  ) => {
    wet = Math.max(rain, wet - dt * 0.045);
    const limit = low ? 48 : 96;
    count = 0;
    cloud.visible = false;
    if (hidden || !home) return;
    for (const q of local(home, p.x, p.z)) {
      if (count >= limit) break;
      const { x, y, z, kind: k, id } = q;
      if ((x - p.x) ** 2 + (z - p.z) ** 2 > 240) continue;
      const phase = t + id * 6.27;
      if (
        k === "fire" ||
        k === "hearth" ||
        k === "smoker" ||
        k === "forge" ||
        k === "beacon"
      ) {
        const base =
          y +
          (k === "fire"
            ? 0.54
            : k === "forge"
              ? 0.88
              : k === "beacon"
                ? 2
                : 1.6);
        for (let i = 0; i < 10; i++) {
          const s = (phase * 0.24 + i / 10) % 1;
          dot(
            x + s * s * 1.4 + 0.14 * Math.sin(12 * s + t),
            base + s * 3.5,
            z + 0.24 * s * Math.cos(t + 5 * s),
            0.33,
            0.35,
            0.34,
            0.27 + 0.58 * s,
          );
          if (i % 2 === 0)
            dot(
              x + Math.sin(i + t) * 0.2,
              base + ((phase + i * 0.24) % 1),
              z + 0.14 * Math.cos(i * 2 + t),
              1,
              0.32,
              0.04,
              0.038,
            );
        }
      } else if (k === "roof" && wet > 0.1) {
        for (let i = 0; i < 8 * wet; i++) {
          const a = i % 2 ? 2.04 : -2.04,
            b = Math.sin(id * 3 + i * 113) * 1.95;
          dot(
            x + (q.dir % 2 ? b : a),
            y + 2.56 - ((t * 1.32 + i * 0.431) % 1) * 2.55,
            z + (q.dir % 2 ? a : b),
            0.54,
            0.71,
            0.76,
            0.044,
          );
        }
      } else if (
        (k === "plot" || k === "orchard" || k === "hive") &&
        day < 0.4 &&
        rain < 0.26
      ) {
        for (let i = 0; i < 6; i++) {
          const a = i * 3.1 + phase * 0.83;
          dot(
            x + Math.sin(a),
            y + 0.73 + 0.3 * Math.sin(2.1 * a),
            z + 0.83 * Math.cos(a * 0.69),
            0.95,
            1,
            0.17,
            0.05 + 0.046 * Math.sin(a * 4),
          );
        }
      }
    }
    geom.setDrawRange(0, Math.min(count, limit));
    if (count) {
      pos.needsUpdate = rgba.needsUpdate = true;
      cloud.visible = true;
    }
  };
}
