import * as T from "three";
import type { World } from "./world.ts";
import { outcrop } from "./seabed.ts";

type Field = (x: number, z: number) => number;
const smooth = T.MathUtils.smoothstep;
export function landforms(hash: Field, noise: Field) {
  const shift = (i: number) => Math.round(hash(i, 723) * 4 - 2) * 2;
  const vent = {
    x: 76 + shift(1),
    z: 84 + shift(2),
    level: 26 + hash(19, 81) * 3,
  };
  const coast = { x: -82 + shift(3), z: 104 + shift(4) };
  const pit = { x: 122 + shift(5), z: 52 + shift(6) };
  const rift = { x: -14 + shift(7), z: 128 + shift(8) };
  const pools = [
    { ...vent, r: 6.4 },
    { x: vent.x - 10, z: vent.z - 7, r: 4.7, level: vent.level + 1.6 },
    { x: vent.x + 10, z: vent.z - 9, r: 5.25, level: vent.level + 2.25 },
  ];
  function edge(x: number, z: number) {
    return Math.min(...pools.map((p) => Math.hypot(p.x - x, p.z - z) - p.r));
  }
  function thermal(x: number, z: number) {
    return Math.abs(x - vent.x) < 24 && Math.abs(z - vent.z) < 24;
  }
  function hotLevel(x: number, z: number) {
    if (!thermal(x, z)) return 0;
    // Water can extend one dry vertex past the shoreline without exposing
    // the falloff through the solid bank.
    let best = 2.4,
      y = 0;
    for (const p of pools) {
      const d = Math.hypot(x - p.x, z - p.z) - p.r;
      if (d < best) {
        best = d;
        y = p.level;
      }
    }
    return y;
  }
  const axis = (x: number) =>
    rift.z + 3.6 * Math.sin((x - rift.x) * 0.158) + 1.4 * Math.cos(x * 0.33);
  function shelf(x: number, z: number) {
    return Math.abs(x - coast.x) < 19 && Math.abs(z - coast.z) < 16;
  }
  function sculpt(x: number, z: number, h: number) {
    if (thermal(x, z)) {
      let nearest = Infinity,
        level = 0;
      for (const pool of pools) {
        const dist = Math.hypot(x - pool.x, z - pool.z) - pool.r;
        if (dist < nearest) {
          nearest = dist;
          level = pool.level;
        }
      }
      const d = nearest + 0.84 * (noise(x * 0.42, z * 0.42) - 0.5);
      const y =
        level -
        0.74 +
        1.24 * smooth(d, -2.1, 1.1) +
        0.38 * smooth(d, 1.2, 2.1) +
        0.22 * noise(x, z);
      h += (y - h) * (1 - smooth(nearest, 3, 7));
    } else if (Math.abs(x - pit.x) < 21 && Math.abs(z - pit.z) < 21) {
      const d =
        Math.hypot((x - pit.x) * 0.94, z - pit.z) +
        1.4 * (noise(x / 5, z / 5) - 0.5);
      // A lower saddle in the southern rim leads down to the flooded floor.
      const path =
        (1 - smooth(Math.abs(x - pit.x), 1, 4)) * smooth(z - pit.z, 2, 8);
      const side = smooth(d, 6, 11 + path * 7);
      const y =
        -3.9 + side * (Math.max(14, h) + 4.8) + noise(x * 0.33, z * 0.33);
      h += (y - h) * (1 - smooth(d, 12, 19));
    } else if (Math.abs(x - rift.x) < 31 && Math.abs(z - rift.z) < 22) {
      const dist = Math.abs(z - axis(x)) + 0.91 * noise(x * 0.57, z * 0.61);
      // Raise the shoulders on seeds where this valley meets the sea.
      const along = 1 - smooth(Math.abs(x - rift.x), 16, 31);
      const ridge = 14.5 + 3 * noise(x * 0.16, z * 0.11);
      h += Math.max(0, ridge - h) * along * (1 - smooth(dist, 9, 16));
      const weight = (1 - smooth(dist, 2.2, 8.5)) * along;
      h += weight * (Math.max(2.8, h - 16.5) + noise(x * 0.6, z * 0.6) - h);
    } else if (shelf(x, z)) {
      const u = x - coast.x,
        v = z - coast.z;
      const d = Math.min(
        Math.hypot(u + 6, v + 2) - 3.9,
        Math.hypot(u - 3, v - 1) - 3.6,
        Math.hypot(u - 7, v + 5) - 2.4,
      );
      const y =
        -0.69 + 0.99 * smooth(d, -1.7, 0.67) + 0.24 * noise(x * 0.41, z * 0.41);
      h += (y - h) * (1 - smooth(Math.hypot(u * 0.82, v), 8.7, 15));
    }
    return h;
  }
  function cliff(x: number, z: number) {
    const pitEdge = Math.hypot(x - pit.x, z - pit.z);
    const sink = smooth(pitEdge, 5, 8) * (1 - smooth(pitEdge, 10, 14));
    const canyon =
      Math.abs(x - rift.x) < 31
        ? (1 - smooth(Math.abs(x - rift.x), 20, 31)) *
          (1 - smooth(Math.abs(z - axis(x)), 5, 9))
        : 0;
    return Math.max(sink, canyon);
  }
  function clear(x: number, z: number) {
    return (
      cliff(x, z) > 0.24 ||
      (thermal(x, z) && edge(x, z) < 3.3) ||
      (shelf(x, z) && Math.hypot(x - coast.x, z - coast.z) < 13)
    );
  }
  return {
    vent,
    pools,
    pit,
    coast,
    rift,
    axis,
    sculpt,
    thermal,
    hotLevel,
    shelf,
    cliff,
    clear,
  };
}

// The same textured, fractured rock mesh is reused for mineral lips, tide
// pools, rift walls and the collapsed rim. Each site is culled independently.
export function springs(world: World, ground: T.Texture) {
  const { vent, pools, coast, rift, pit, axis } = world.land;
  const group = new T.Group();
  const grain = outcrop(),
    stone = new T.MeshLambertMaterial({
      vertexColors: true,
      flatShading: true,
    });
  // Use world-space grain so the scale of the sediment layers is independent
  // of the size and orientation of the individual rocks.
  const focus = { value: new T.Vector3() };
  stone.onBeforeCompile = (shader) => {
    shader.uniforms.focus = focus;
    shader.uniforms.strata = { value: ground };
    shader.vertexShader =
      "varying vec3 site;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
      site=(instanceMatrix*vec4(position,1.)).xyz;`,
      );
    shader.fragmentShader =
      "uniform vec3 focus;uniform sampler2D strata;varying vec3 site;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
      vec3 ray=focus-cameraPosition;
      float t=clamp(dot(site-cameraPosition,ray)/max(.001,dot(ray,ray)),0.,1.);
      float d=distance(site,cameraPosition+t*ray);
      if(d<1.38 && smoothstep(.62,1.38,d)<fract(dot(gl_FragCoord.xy,vec2(.75488,.56984))))discard;
      vec2 uv=vec2(site.x+.76*site.z,site.y+.35*site.z+.17*site.x);
      float mass=texture2D(strata,uv*.163).g;
      float chip=texture2D(strata,uv*.64).g;
      float band=sin(5.*site.y+.56*site.x+2.6*mass+2.*sin(.49*site.z));
      diffuseColor.rgb*=max(.21,.21+mass*.79+chip*.65+.16*band);`,
      );
  };
  // Broad jointed blocks with worn shoulders for the steep walls.
  const ledge = new T.CylinderGeometry(
    0.76,
    1,
    1.52,
    7,
    3,
    false,
  ).toNonIndexed();
  const vertices = ledge.attributes.position,
    tints = [];
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i),
      z = vertices.getZ(i),
      y = vertices.getY(i);
    const k =
      1 + 0.14 * Math.sin(x * 5.2 + z * 2.7 + y * 1.1) - (y > 0.7 ? 0.23 : 0);
    vertices.setXYZ(
      i,
      x * k + 0.13 * y,
      y + 0.09 * x + 0.047 * Math.sin(z * 8),
      z * k,
    );
    const light = 0.84 + 0.27 * y;
    tints.push(light, light, light);
  }
  ledge.computeVertexNormals();
  ledge.setAttribute("color", new T.Float32BufferAttribute(tints, 3));
  const matrix = new T.Object3D();
  const color = new T.Color();
  function field(count: number, put: (i: number) => number[], wall = false) {
    const mesh = new T.InstancedMesh(wall ? ledge : grain, stone, count);
    for (let i = 0; i < count; i++) {
      const [x, z, r, h, c, burial] = put(i);
      matrix.position.set(x, world.floorAt(x, z) - burial, z);
      matrix.scale.set(r, h, r * 0.84);
      matrix.rotation.y = i * 2.39;
      matrix.updateMatrix();
      mesh.setMatrixAt(i, matrix.matrix);
      mesh.setColorAt(i, color.set(c));
    }
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }
  const colors = [0xffd18e, 0xf3ebc6, 0xc96a32, 0xfae0b0];
  const lip = field(177, (i) => {
    const a = 2.4 * i,
      p = pools[i % 3],
      k = world.hash(i, 32),
      r = p.r + k * 1.41;
    return [
      p.x + Math.cos(a) * r,
      p.z + Math.sin(a) * r,
      0.47 + 0.74 * k,
      0.22 + k * 0.56,
      colors[i % 4],
      0.04,
    ];
  });
  const basalt = field(104, (i) => {
    const a = 2.4 * i,
      k = world.hash(i, 67),
      r = 9.4 + 3.9 * k;
    return [
      coast.x + Math.sin(a) * r,
      coast.z + Math.cos(a) * r * 0.9,
      0.59 + k * 0.79,
      0.28 + 1.05 * k,
      0x596069,
      0.13,
    ];
  });
  const cliffs = field(
    94,
    (i) => {
      const a = i * 2.4,
        k = world.hash(i, 18),
        r = 9 + 0.76 * k;
      return [
        pit.x + Math.sin(a) * r,
        pit.z + Math.cos(a) * r,
        1.12 + k,
        2.4 + 2.86 * k,
        i % 5 ? 0x756256 : 0x789354,
        1.6,
      ];
    },
    true,
  );
  const gorge = field(
    104,
    (i) => {
      const k = world.hash(17, i),
        x = rift.x + ((i % 52) - 26) * 0.96;
      return [
        x,
        axis(x) + (i < 52 ? 1 : -1) * (5.6 + 1.22 * k),
        1.25 + k,
        1.8 + 2.63 * k,
        i % 3 ? 0xab7450 : 0xc39869,
        1.73,
      ];
    },
    true,
  );
  const data = [];
  for (let i = 0; i < 420; i++)
    data.push(world.hash(i, 214), world.hash(i, 258), world.hash(i, 713));
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(data, 3));
  const u = { clock: { value: 0 }, jet: { value: 0 }, day: { value: 1 } };
  const plume = new T.Points(
    g,
    new T.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      vertexShader: `uniform float clock,jet;varying float alpha;
  void main(){
   float a=position.x*6.2832;
   float spray=step(.39,position.z);
   float t=fract(position.y+clock*mix(.17,.61,spray)*(.88+.21*position.z));
   float r=mix(position.z*14.+t*.73,.15+t*t*(2.5+position.y),spray);
   float y=mix(t*3.2,t*(1.-t)*(2.2+jet*(21.+26.*position.z)),spray);
   vec3 p=vec3(cos(a)*r+t*.81,y,sin(a)*r);
   vec4 eye=modelViewMatrix*vec4(p,1.);
   gl_Position=projectionMatrix*eye;
   gl_PointSize=clamp(mix(890.*(.6+t),mix(88.,495.,position.x*position.x),spray)/max(1.,-eye.z),2.,89.);
   alpha=mix(.26*sin(t*3.14159),(.36+.51*jet)*(1.-t*.79)*(1.-.56*position.x),spray);
  }`,
      fragmentShader: `uniform float day;varying float alpha;
  void main(){
    gl_FragColor=vec4(vec3(.77,.94,1.)*(.25+.75*day),alpha*(1.-smoothstep(.08,.5,length(gl_PointCoord-.5))));
    #include <colorspace_fragment>
  }`,
    }),
  );
  plume.position.set(vent.x, vent.level, vent.z);
  plume.renderOrder = 2;
  g.computeBoundingSphere();
  g.boundingSphere!.radius = 15;
  group.add(plume);
  function update(
    p: T.Vector3,
    day: number,
    clock: number,
    hidden: boolean,
    compact: boolean,
  ) {
    group.visible = !hidden;
    focus.value.copy(p);
    focus.value.y += 0.87;
    const near = (s: { x: number; z: number }, d: number) =>
      Math.hypot(p.x - s.x, p.z - s.z) < d;
    lip.visible = near(vent, 84);
    basalt.visible = near(coast, 84);
    gorge.visible = near(rift, 116);
    cliffs.visible = near(pit, 102);
    plume.visible = near(vent, 80);
    g.setDrawRange(0, compact ? 260 : 420);
    const phase = clock % 21;
    u.day.value = day;
    u.clock.value = clock % 420;
    u.jet.value = smooth(phase, 1, 3) * (1 - smooth(phase, 6, 9));
    return group.visible && plume.visible ? u.jet.value : 0;
  }
  return { group, update };
}
