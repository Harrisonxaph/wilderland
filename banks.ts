import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { World } from "./world.ts";
import type { Drop } from "./rivers.ts";
import { outcrop } from "./seabed.ts";
import { wind } from "./art.ts";

// Bleached heartwood, stripped bark and broken side branches. Each battered
// limb tapers between irregular cross sections, including both cut ends.
function snag() {
  const parts: T.BufferGeometry[] = [];
  function branch(
    x: number,
    y: number,
    length: number,
    r: number,
    tilt: number,
    turn: number,
  ) {
    const sides = r > 0.1 ? 7 : 5,
      levels = r > 0.1 ? 3 : 1;
    const limb = new T.CylinderGeometry(r * 0.56, r, length, sides, levels);
    const p = limb.attributes.position,
      c = [];
    for (let i = 0; i < p.count; i++) {
      const a = p.getX(i),
        b = p.getZ(i),
        h = p.getY(i);
      const k = 1 + 0.13 * Math.cos(23 * a + 7 * h);
      p.setXYZ(i, a * k + 0.047 * Math.sin(h * 2.7), h + 0.22 * b, b * k);
      const grain =
        (i >= (sides + 1) * (levels + 1)
          ? 1.38
          : 0.77 + 0.23 * Math.cos(17 * a + 29 * b)) *
        (0.84 + (0.21 * b) / r);
      c.push(grain, grain * 0.89, grain * 0.77);
    }
    limb.computeVertexNormals();
    limb.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    limb
      .translate(0, length * 0.5, 0)
      .rotateZ(tilt)
      .rotateX(turn)
      .translate(x, y, 0);
    parts.push(limb);
  }
  branch(-1.32, 0.08, 2.64, 0.177, -1.52, 0);
  branch(-0.66, 0.08, 0.74, 0.082, -0.65, 0.94);
  branch(0.21, 0.14, 0.56, 0.056, -0.91, -0.52);
  branch(-1.18, 0.09, 0.43, 0.085, 0.79, -1.21);
  return mergeGeometries(parts);
}

export function banks(
  world: World,
  grain: T.Texture,
  ripples: T.Texture,
  haze: T.Color,
) {
  const group = new T.Group();
  const light = { value: 1 };
  const rock = new T.InstancedMesh(
    outcrop(),
    new T.MeshLambertMaterial({
      vertexColors: true,
      flatShading: true,
      map: grain,
      color: 0x8e8982,
    }),
    512,
  );
  const logs = new T.InstancedMesh(
    snag(),
    new T.MeshLambertMaterial({
      vertexColors: true,
      flatShading: true,
      map: grain,
      color: 0xb89c76,
    }),
    256,
  );
  group.add(rock, logs);
  const matrix = new T.Object3D();
  for (const mesh of [rock, logs]) {
    mesh.receiveShadow = true;
    mesh.count = 0;
  }
  let lastX = Infinity,
    lastZ = Infinity;
  const falls = new Map<Drop, T.Group>();
  function waterfall(drop: Drop) {
    const { pool, top } = drop;
    const tall = drop === world.rivers.greatFalls;
    const sheet = new T.PlaneGeometry(1, 1, 25, 10);
    const p = sheet.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        t = 0.5 - p.getY(i);
      // A near-horizontal launch followed by acceleration under gravity.
      const y = t * t;
      const reach =
        t * (tall ? 3.9 : 2.18) + 0.39 * Math.sin(x * 27 + top.z) * t;
      const width = top.width + (pool.width - top.width) * y;
      p.setXYZ(
        i,
        top.x + (pool.x - top.x) * y + 1.79 * width * x,
        top.level +
          0.055 +
          0.042 * Math.cos(x * 31 + pool.x) -
          y * (top.level - pool.level + 0.14),
        top.z - reach * pool.dir,
      );
    }
    const curtain = new T.Mesh(
      sheet,
      new T.ShaderMaterial({
        uniforms: {
          time: wind,
          ripples: { value: ripples },
          light,
          haze: { value: haze },
        },
        side: T.DoubleSide,
        transparent: true,
        depthWrite: false,
        forceSinglePass: true,
        vertexShader: `varying vec2 coord;varying float dist;
     void main(){coord=uv;vec4 eye=modelViewMatrix*vec4(position,1.); dist=-eye.z;gl_Position=projectionMatrix*eye;}`,
        fragmentShader: `uniform float time,light; uniform vec3 haze;uniform sampler2D ripples;
     varying vec2 coord; varying float dist;
     void main(){
       vec2 uv=vec2(coord.x*4.3+.021*sin(coord.y*13.+coord.x*31.+time*1.72),coord.y*1.2+time*.58);
       vec3 a=texture2D(ripples,uv).rgb;
       vec3 b=texture2D(ripples,uv*vec2(2.6,.65)+vec2(.01*time,.33*time)).rgb;
       float curtain=smoothstep(.22,.87,.61*a.r+.42*b.g+.28*b.b);
       float veins=.5+.24*sin(coord.x*37.+a.r)+.19*sin(coord.x*81.+b.r)+.06*cos(coord.x*174.);
       float foam=.054+veins*(.17+.69*curtain)+.11*(1.-coord.y)+.19*a.b;
       float rim=smoothstep(0.,.11,min(coord.x,1.-coord.x)+.055*(a.g-.5));
       vec3 color=mix(vec3(.008,.123,.16),vec3(.72,.93,.95),min(1.,foam));
       gl_FragColor=vec4(mix(color*(.08+light),haze,smoothstep(37.,113.,dist)),rim*(.52+.46*curtain));
       #include <colorspace_fragment>
     }`,
      }),
    );
    curtain.renderOrder = 1;
    const spray = new T.BufferGeometry(),
      starts = [],
      params = [];
    for (let i = 0; i < (tall ? 265 : 94); i++) {
      const k = world.hash(i, pool.z),
        h = world.hash(i + 11, pool.x);
      starts.push(
        pool.x + pool.width * (k - 0.5) * 1.78,
        pool.level + 0.12,
        pool.z - pool.dir * (h * 0.95 + (tall ? 1.66 : 0)),
      );
      params.push(h, world.hash(i - 4, pool.z), world.hash(i + 18, pool.z));
    }
    spray.setAttribute("position", new T.Float32BufferAttribute(starts, 3));
    spray.setAttribute("drift", new T.Float32BufferAttribute(params, 3));
    spray.computeBoundingSphere();
    spray.boundingSphere!.radius += tall ? 5 : 2;
    const mist = new T.Points(
      spray,
      new T.ShaderMaterial({
        uniforms: {
          time: wind,
          light,
          scale: { value: tall ? 2.36 : 1 },
          dir: { value: -pool.dir },
        },
        transparent: true,
        depthWrite: false,
        vertexShader: `uniform float time,dir,scale;attribute vec3 drift; varying float alpha;
    void main(){
      float t=fract(drift.x+time*(.54+drift.z*.67)/sqrt(scale));
      vec3 pos=position+scale*vec3((drift.y-.5)*t*2.,t*(1.-t)*(2.3+4.4*drift.y),dir*t*1.72);
      vec4 eye=modelViewMatrix*vec4(pos,1.);
      gl_PointSize=clamp(scale*(132.+drift.z*217.)*(.46+t)/max(1.,-eye.z),1.,66.);
      alpha=(1.-t)*(.55+drift.z*.39)*(1.-smoothstep(27.,48.,-eye.z));
      gl_Position=projectionMatrix*eye;
    }`,
        fragmentShader: `uniform float light;varying float alpha;
    void main(){
      float a=1.-smoothstep(.0,.5,length(gl_PointCoord-.5));
      gl_FragColor=vec4(vec3(.74,.96,1.)*(light+.08),a*alpha);
      #include <colorspace_fragment>
    }`,
      }),
    );
    mist.renderOrder = 2;
    const cascade = new T.Group();
    cascade.add(curtain, mist);
    if (tall) {
      // A translucent bow suspended in the spray, strongest from downstream.
      const bow = new T.Mesh(
        new T.PlaneGeometry(30, 16),
        new T.ShaderMaterial({
          uniforms: { light, time: wind },
          side: T.DoubleSide,
          transparent: true,
          depthWrite: false,
          forceSinglePass: true,
          vertexShader: `varying vec2 arc;varying float facing;
       void main(){
         arc=position.xy+vec2(0.,8.);
         vec3 eye=cameraPosition-modelMatrix[3].xyz;
         facing=smoothstep(.22,.91,-normalize(eye).z)*smoothstep(2.,11.,length(eye))*(1.-smoothstep(36.,63.,length(eye)));
         gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
       }`,
          fragmentShader: `varying vec2 arc;varying float facing;uniform float light,time;
       void main(){
         float radius=length(arc)-10.;
         float fade=1.-smoothstep(.31,1.76,abs(radius));
         vec3 pigment=.58+.42*cos(radius*2.+vec3(-1.65,.32,2.1));
         float haze=.30+.068*sin(arc.x*.89+time*.53);
         gl_FragColor=vec4(pigment*pigment,haze*light*facing*fade*smoothstep(.0,4.,arc.y));
         #include <colorspace_fragment>
       }`,
        }),
      );
      bow.position.set(pool.x, pool.level + 7, pool.z - 5.8);
      bow.renderOrder = 3;
      cascade.add(bow);
    }
    return cascade;
  }
  const spans: {
    x: number;
    z: number;
    y: number;
    half: number;
    slope: number;
  }[] = [];
  function crossing(x: number, z: number, bed: number) {
    for (const b of spans) {
      if (Math.abs(z - b.z) < 0.46 && Math.abs(x - b.x) < b.half + 0.2)
        return Math.max(bed, b.y + 0.36 + (x - b.x) * b.slope);
    }
    return bed;
  }
  function rebuild(mx: number, mz: number) {
    lastX = mx;
    lastZ = mz;
    rock.count = logs.count = 0;
    spans.length = 0;
    const place = (
      mesh: T.InstancedMesh,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      angle: number,
      tilt = 0,
    ) => {
      if (mesh.count >= mesh.instanceMatrix.count) return;
      matrix.position.set(x, y, z);
      matrix.scale.set(w, h, d);
      matrix.rotation.set(0, angle, tilt, "YXZ");
      matrix.updateMatrix();
      if (mesh === rock)
        mesh.setColorAt(
          mesh.count,
          new T.Color(
            world.zone(x, z, y) === "Woodland" ||
              world.zone(x, z, y) === "Marshlands"
              ? 0x9fbd74
              : 0xe4e2da,
          ),
        );
      mesh.setMatrixAt(mesh.count++, matrix.matrix);
    };
    const wanted = new Set<Drop>();
    for (const river of world.rivers.nearby(mx, mz, 128)) {
      for (const row of river.rows) {
        if (
          row.lip ||
          row.white > 0.1 ||
          row.width > 5.8 ||
          Math.hypot(row.x - mx, row.z - mz) > 85 ||
          world.hash(row.z + 111, Math.floor(row.x)) > 0.038
        )
          continue;
        let half = row.width;
        while (
          half < 8 &&
          (world.floorAt(row.x - half, row.z) < row.level + 0.08 ||
            world.floorAt(row.x + half, row.z) < row.level + 0.08)
        )
          half += 0.4;
        const a = world.floorAt(row.x - half, row.z),
          b = world.floorAt(row.x + half, row.z);
        if (
          half >= 8 ||
          Math.abs(a - b) > 1.1 ||
          Math.max(a, b) > row.level + 1.2
        )
          continue;
        spans.push({
          x: row.x,
          z: row.z,
          y: (a + b) * 0.5,
          half,
          slope: (b - a) / (2 * half),
        });
        place(
          logs,
          row.x,
          (a + b) * 0.5,
          row.z,
          half / 1.29,
          1.4,
          1.95,
          0,
          Math.atan2(b - a, 2 * half),
        );
        for (let i = 0; i < 3; i++)
          place(
            logs,
            row.x - half + 0.25,
            a + 0.06,
            row.z + (i - 1) * 0.31,
            0.62,
            0.68,
            0.66,
            i - 1,
            0.08,
          );
      }
      for (const drop of river.drops) {
        const { pool, top } = drop;
        if (Math.hypot(pool.x - mx, pool.z - mz) > 118) continue;
        wanted.add(drop);
        let cascade = falls.get(drop);
        if (!cascade) {
          cascade = waterfall(drop);
          falls.set(drop, cascade);
          group.add(cascade);
        }
        // A stepped rock shelf interrupts the crest. Tuck two basalt
        // buttresses into the sides so the spill has an uneven outline.
        const split = world.hash(top.z, 71) > 0.5 ? -1 : 1;
        const splitX = top.x + split * top.width * 0.26;
        place(rock, splitX, top.level - 0.3, top.z, 1.18, 1.56, 1.24, 0.8);
        place(
          rock,
          splitX + 0.39,
          top.level - 1.42,
          top.z - pool.dir * 0.66,
          1.04,
          1.88,
          1.05,
          2.1,
        );
        for (const side of [-1, 1]) {
          if (drop === world.rivers.greatFalls) {
            for (let i = 0; i < 9; i++) {
              const k = world.hash(side * 51, i);
              place(
                rock,
                top.x + side * (8.6 + 2.32 * i),
                pool.level + 6 + 4 * k,
                top.z - 1 + 2.7 * Math.cos(i * 1.6),
                3.18 + k,
                15 + 6 * k,
                3.8,
                side * i * 0.91,
                0.15 * (k - 0.5),
              );
            }
            place(
              rock,
              top.x + side * 5.7,
              top.level - 1.6,
              top.z - 0.68,
              1.61,
              4.2,
              1.83,
              side * 0.73,
            );
          }
          const radius = 1.1 + world.hash(top.z, side) * 0.98;
          const height = top.level - pool.level;
          place(
            rock,
            top.x + side * top.width * 0.94,
            top.level - 0.4,
            top.z,
            radius,
            2.36,
            1.69,
            side * 1.8,
          );
          place(
            rock,
            (pool.x + top.x) * 0.5 + side * pool.width * 0.94,
            pool.level + 0.45 * height,
            pool.z + pool.dir * 0.96,
            radius,
            height * 0.92,
            radius,
            side * 2.9,
          );
          place(
            rock,
            pool.x + side * pool.width * 0.85,
            pool.level - 0.24,
            pool.z - pool.dir * 0.98,
            radius,
            2.06,
            1.52,
            side * 0.4,
          );
        }
        for (const side of [-1, 1])
          for (let i = 0; i < 10; i++) {
            const k = world.hash(pool.z + i, side),
              z = top.z + pool.dir * (i * 0.93 - 5);
            const row = world.rivers.section(pool.x, z)!;
            const x = row.x + side * (row.width + 0.34 + k * 1.53);
            const h = world.floorAt(x, z),
              r = 0.62 + k * 1.52;
            place(
              rock,
              x,
              h - 0.14,
              z,
              r,
              r * (1.16 + 0.86 * k),
              r * 0.92,
              4 * i,
            );
          }
      }
    }
    for (const [key, cascade] of falls)
      if (!wanted.has(key)) {
        group.remove(cascade);
        for (const o of cascade.children)
          if (o instanceof T.Mesh || o instanceof T.Points) {
            o.geometry.dispose();
            o.material.dispose();
          }
        falls.delete(key);
      }
    // Patchy rock shelves, broken trunks and flotsam. Evaluate only nearby
    // lattice candidates and orient trunks along contours.
    for (let i = Math.floor((mx - 56) / 4); i <= (mx + 56) / 4; i++)
      for (let j = Math.floor((mz - 56) / 4); j <= (mz + 56) / 4; j++) {
        const k = world.hash(i + 451, j);
        if (k > 0.48) continue;
        const x = (i + world.hash(i, j + 223)) * 4,
          z = (j + world.hash(i + 337, j)) * 4;
        if (world.formations.clear(x, z) || world.land.clear(x, z)) continue;
        const y = world.floorAt(x, z);
        const zone = world.zone(x, z, y);
        const river = world.rivers.section(x, z);
        const offset = y - (river ? world.surfaceAt(x, z) : 0);
        if (offset < -0.46) continue;
        if (offset < 0.68 && (river || zone === "Coastlands") && k < 0.32) {
          const size = 0.38 + world.hash(i, j - 106) ** 2 * 1.13;
          place(rock, x, y - 0.08, z, size, 0.78 * size, size * 0.82, 4.7 * k);
        } else if (
          (offset > 0.08 && offset < 1.38 && k < 0.45) ||
          (zone === "Woodland" && k < 0.068)
        ) {
          const dx = world.floorAt(x + 0.75, z) - world.floorAt(x - 0.75, z);
          const dz = world.floorAt(x, z + 0.75) - world.floorAt(x, z - 0.75);
          const a = Math.atan2(dx, dz) + 0.35 * (world.hash(j, i) - 0.5);
          const r = 0.59 + world.hash(i - 233, j) * 0.62;
          place(
            logs,
            x,
            y,
            z,
            r,
            r,
            r,
            a,
            Math.atan((dx * Math.cos(a) - dz * Math.sin(a)) / 1.5),
          );
        }
      }
    for (const mesh of [rock, logs]) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
  }
  function update(p: T.Vector3, day: number, submerged: boolean) {
    light.value = day;
    group.visible = !submerged;
    const x = Math.round(p.x / 16) * 16,
      z = Math.round(p.z / 16) * 16;
    if (!submerged && (x !== lastX || z !== lastZ)) rebuild(x, z);
    let nearest = Infinity;
    for (const [drop, obj] of falls) {
      const d = Math.hypot(p.x - drop.pool.x, p.z - drop.pool.z);
      obj.children[1].visible = d < 50;
      nearest = Math.min(nearest, d);
    }
    return nearest;
  }
  return { group, update, rock, logs, falls, crossing, spans };
}
