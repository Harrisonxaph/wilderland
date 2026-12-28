import { dampness, habitats } from "./habitats.ts";
import { canopyShade, canopyLights } from "./shade.ts";
import * as T from "three";
import {
  biomes,
  size,
  windowKeys,
  type World,
  type NodeData,
} from "./world.ts";
export function stream(
  scene: T.Object3D,
  world: World,
  map: T.Texture,
  ripples: T.Texture = map,
  bed?: { shade: T.Texture; origin: T.Vector2 },
) {
  const material = new T.MeshLambertMaterial({ vertexColors: true, map });
  const tiles = new Map<
    string,
    { mesh: T.Mesh; water: T.Box3; nodes: NodeData[] }
  >();
  // Use one extra ring of resource data to shade both sides of tile seams.
  const neighborhood = new Map<string, NodeData[]>();
  function resources(i: number, j: number) {
    const key = i + "," + j;
    if (!neighborhood.has(key)) neighborhood.set(key, world.populate(i, j));
    return neighborhood.get(key)!;
  }
  function shade(a: number, b: number) {
    const ao = new Float32Array(625).fill(1);
    for (let i = a - 1; i <= a + 1; i++)
      for (let j = b - 1; j <= b + 1; j++) {
        for (const node of resources(i, j)) {
          const radius = node.tree ? 2.45 * node.s + 1.6 : node.s + 1.35;
          const u = (node.x - size * a) / 2,
            v = (node.z - size * b) / 2;
          for (
            let l = Math.max(0, Math.ceil(v - radius / 2));
            l <= Math.min(24, v + radius / 2);
            l++
          )
            for (
              let k = Math.max(0, Math.ceil(u - radius / 2));
              k <= Math.min(24, u + radius / 2);
              k++
            ) {
              const t = Math.max(
                0,
                1 - (4 * ((k - u) ** 2 + (l - v) ** 2)) / (radius * radius),
              );
              const id = k + 25 * l;
              ao[id] = Math.max(
                0.32,
                ao[id] * (1 - t * t * (node.tree ? 0.55 : 0.49)),
              );
            }
        }
      }
    return ao;
  }
  const submerged = { value: 0 },
    seconds = { value: 0 };
  const canopy = canopyShade(tiles);
  const wetness = { value: 0 };
  const seasons = { value: new T.Vector3() };
  const contact = { value: new T.Vector3() };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.canopyBlend = canopy.blend;
    shader.uniforms.canopyMap = { value: canopy.map };
    shader.uniforms.canopyOrigin = { value: canopy.origin };
    shader.uniforms.bedShade = { value: bed?.shade ?? map };
    shader.uniforms.bedOrigin = { value: bed?.origin ?? new T.Vector2() };
    shader.uniforms.ripples = { value: ripples };
    shader.uniforms.contact = contact;
    shader.uniforms.seasons = seasons;
    shader.uniforms.wetness = wetness;
    shader.uniforms.spring = {
      value: new T.Vector2(world.grove.x, world.grove.z + 6),
    };
    shader.uniforms.submerged = submerged;
    shader.uniforms.seconds = seconds;
    shader.vertexShader =
      "attribute vec4 cover; varying vec4 weights; varying vec3 landPoint;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
    weights=cover;
    landPoint=(modelMatrix*vec4(position,1.)).xyz;`,
      );
    shader.fragmentShader =
      "uniform sampler2D canopyMap,bedShade,ripples; uniform vec2 canopyOrigin,bedOrigin,spring; varying vec4 weights; varying vec3 landPoint; uniform vec3 contact,seasons; uniform float wetness,submerged,seconds,canopyBlend;\n" +
      shader.fragmentShader
        .replace("#include <lights_fragment_begin>", canopyLights)
        .replace(
          "#include <map_fragment>",
          `
        // Tile boundaries offset the second sample by integer UVs.
        vec3 fine=texture2D(map,vMapUv).rgb;
        vec3 broad=texture2D(map,mat2(.375,.25,-.25,.375)*vMapUv).rgb;
        float turf=.83+1.07*(fine.r-.55)+.47*(broad.r-.55);
        float shale=.82+1.1*(fine.g-.55)+.79*(broad.g-.55);
        float dunes=.83+.94*(fine.b-.56)+.37*(broad.b-.56);
        float mineral=mix(dunes,shale,weights.x);
        float relief=mix(turf,mineral,max(weights.x,weights.y));
        if(weights.x>.62){
          float cliff=1.-abs(normalize(cross(dFdx(landPoint),dFdy(landPoint))).y);
          float seam=sin(5.*landPoint.y+.38*landPoint.x+4.*broad.g+1.6*fine.g);
          relief*=1.+.21*seam*cliff;
        }
        // Drifts soften stone edges except on patches of wind-scoured rock.
        float drift=smoothstep(.22,.58,broad.g+.44*(fine.b-.55));
        float snow=.81+.45*(fine.b-.55)+.34*(broad.b-.55);
        relief=mix(relief,mix(.32*shale,snow,drift),weights.z);
        vec3 grainTint=mix(vec3(1.),vec3(1.33,.81,.55),
            weights.w*smoothstep(.6,.81,broad.r+.28*(fine.r-.5)));
        vec3 dp=landPoint-contact;
        float shadow=1.-smoothstep(0.,.48,dot(dp.xz,dp.xz)+.41*dp.y*dp.y);
        if(landPoint.y<.03 && dot(dp.xz,dp.xz)<900.){
          vec2 uv=landPoint.xz*.169;
          vec3 a=texture2D(ripples,uv+vec2(.01,-.018)*seconds).rgb;
          vec3 b=texture2D(ripples,mat2(.91,.42,-.42,.91)*uv*1.3+(a.rg-.5)*.069+vec2(-.024,.016)*seconds).rgb;
          float lit=smoothstep(.04,.69,-landPoint.y)*(1.-smoothstep(8.,26.,length(dp.xz)));
          float glimmer=(a.b*b.b*1.47+.58*b.b+.36*a.b)*lit;
          float occlusion=texture2D(bedShade,clamp((landPoint.xz-bedOrigin)/64.,.0,1.)).r;
          vec3 sand=mix(vec3(1.05,.94,.71),vec3(.36,.6,.54),smoothstep(.42,.74,broad.r+.31*(fine.g-.5)));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.77,.7,.53)*sand,lit*.83);
          diffuseColor.rgb+=vec3(.54,.77,.71)*glimmer*(.61+fine.x);
          diffuseColor.rgb*=mix(vec3(1.),vec3(.51,1.04,1.19),lit)* (1.-.84*occlusion);
        }
        float grassCover=(1.-max(weights.x,weights.y))*smoothstep(.06,.68,landPoint.y);
diffuseColor.rgb*=mix(vec3(1.),vec3(1.38,.78,.61),seasons.y*grassCover);
diffuseColor.rgb*=1.+grassCover*.19*(broad.g-.5);
diffuseColor.rgb+=vec3(.026,.014,.004)*weights.y*smoothstep(.54,.83,fine.g);
float frost=(.26+.66*smoothstep(3.,16.,landPoint.y))*smoothstep(.06,.68,landPoint.y)*seasons.z;
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.69,.78,.88)*snow,frost*drift);
float wet=1.-smoothstep(.0,.48,landPoint.y+.35*(fine.b-.55));
        diffuseColor.rgb*=max(.15,relief)*grainTint*mix(vec3(1.),vec3(.39,.42,.5),shadow)*(1.-wet*.33);
        float sheen=wetness*smoothstep(.32,.68,fine.b);
        diffuseColor.rgb*=1.-.17*wetness;
        diffuseColor.rgb+=vec3(.05,.068,.076)*sheen;
      `,
        )
        .replace(
          "#include <emissivemap_fragment>",
          `#include <emissivemap_fragment>
           vec2 toSpring=landPoint.xz-spring;
           float r2=dot(toSpring,toSpring);
           vec3 spill=mix(vec3(.006,.19,.16),vec3(.11,.014,.066),smoothstep(8.,49.,r2));
           totalEmissiveRadiance+=spill*(1.-smoothstep(10.,167.,r2))*(.2+.67*fine.r);
          `,
        )
        .replace(
          "#include <fog_fragment>",
          `
        float haze=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);
        haze*=1.-.32*smoothstep(12.,40.,landPoint.y)*(1.-smoothstep(.01,.026,fogDensity));
        gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,haze);
      `,
        );
  };
  // Recycle only tiles leaving this same fixed window. Restore the index
  // before cutting cave mouths and clear flow so rivers cannot follow a tile.
  const grid = new T.PlaneGeometry(size, size, 24, 24).rotateX(-Math.PI / 2);
  const heights = new Float64Array(27 * 27);
  let current = "";
  function load(x: number, z: number) {
    const id = Math.floor(x / size) + "," + Math.floor(z / size);
    if (current === id) return;
    current = id;
    const wanted = windowKeys(x, z);
    for (const key of neighborhood.keys()) {
      const [a, b] = key.split(",").map(Number);
      if (
        Math.abs(a - Math.floor(x / size)) > 4 ||
        Math.abs(b - Math.floor(z / size)) > 4
      )
        neighborhood.delete(key);
    }
    const spare: T.BufferGeometry[] = [];
    for (const [key, tile] of tiles)
      if (!wanted.has(key)) {
        scene.remove(tile.mesh);
        spare.push(tile.mesh.geometry);
        tiles.delete(key);
      }
    for (const [key, [a, b]] of wanted)
      if (!tiles.has(key)) {
        const g = spare.pop() ?? grid.clone(),
          reused = !!g.attributes.flow,
          p = g.attributes.position,
          n = g.attributes.normal,
          cover = reused
            ? (g.attributes.cover.array as Uint8Array)
            : new Uint8Array(4 * p.count),
          flow = reused
            ? (g.attributes.flow.array as Float32Array).fill(0)
            : new Float32Array(4 * p.count),
          c = reused
            ? (g.attributes.color.array as Float32Array)
            : new Float32Array(3 * p.count);
        if (reused) g.index!.array.set(grid.index!.array);
        const water = new T.Box3(),
          point = new T.Vector3();
        const occlusion = shade(a, b);
        // Each grid height is needed at up to five vertices.

        for (let i = 0; i < heights.length; i++)
          heights[i] = world.height(
            a * size + 2 * ((i % 27) - 1),
            b * size + 2 * (Math.floor(i / 27) - 1),
          );
        const normal = new T.Vector3(),
          color = new T.Color(),
          blend = new T.Color();
        for (let i = 0; i < p.count; i++) {
          const u = (a + 0.5) * size + p.getX(i),
            v = (b + 0.5) * size + p.getZ(i),
            id = (i % 25) + 1 + (1 + Math.floor(i / 25)) * 27,
            h = heights[id];
          p.setY(i, h);
          const section = world.rivers.section(u, v);
          const level = world.level(u, v);
          const hot = world.land.thermal(u, v) && level > 0;
          if (hot) flow.set([level, 0, 0, -1], 4 * i);
          if (!hot && section && Math.abs(u - section.x) < section.width + 3)
            flow.set(
              [
                level,
                u - section.x,
                -section.dir * T.MathUtils.smoothstep(section.t, -4, 4),
                section.white,
              ],
              4 * i,
            );
          if (h <= level) water.expandByPoint(point.set(u, level, v));
          normal
            .set(
              heights[id - 1] - heights[id + 1],
              4,
              heights[id - 27] - heights[id + 27],
            )
            .normalize();
          n.setXYZ(i, normal.x, normal.y, normal.z);
          const smooth = T.MathUtils.smoothstep;
          const coat = (value: number, amount: number) =>
            color.lerp(blend.set(value), amount);
          const jitter = world.noise(u * 0.18, v * 0.18);
          color.set(biomes.Meadows.land);
          const forest =
            smooth(world.noise(u / 54 + 5, v / 54 + 17), 0.32, 0.62) *
            smooth(Math.hypot(u, v), 8, 20);
          const beach = 1 - smooth(h, 0.9, 3.3);
          const marsh =
            smooth(world.noise(u / 60 + 9, v / 60), 0.39, 0.61) *
            (1 - smooth(h, 0.6, 3.2)) *
            smooth(h, -1, 0);
          const stone = Math.max(
            smooth(h, 12, 20),
            1 - smooth(normal.y, 0.62, 0.85),
          );
          const bank = section ? 1 - smooth(Math.abs(h - level), 0.55, 1.8) : 0;
          const snow =
            smooth(h + jitter * 5, 25, 32) * smooth(normal.y, 0.48, 0.87);
          coat(biomes.Woodland.land, forest);
          coat(biomes.Coastlands.land, beach);
          coat(biomes.Marshlands.land, marsh);
          coat(biomes.Mountains.land, stone);
          if (h > 0) {
            const damp = dampness(world, u, v);
            const local = habitats[world.zone(u, v, h)][damp >= 0.5 ? 1 : 0];
            coat(
              local.ground,
              0.5 *
                smooth(Math.abs(damp - 0.5), 0, 0.42) *
                smooth(h, 0, 0.7) *
                smooth(normal.y, 0.65, 0.95),
            );
          }
          coat(0xfaf8f1, snow);
          coat(0x706957, bank * 0.89);
          const wall = world.land.cliff(u, v);
          if (wall) coat(jitter > 0.47 ? 0x9e7052 : 0xb09272, wall * 0.86);
          if (hot)
            coat(
              h < level ? 0x24adad : jitter > 0.55 ? 0xf9dfaa : 0xce8744,
              0.92,
            );
          if (world.land.shelf(u, v) && Math.abs(h) < 0.65)
            coat(0x667370, 0.84);
          cover[i * 4] = Math.round(255 * Math.max(bank, stone));
          cover[i * 4 + 1] = Math.round(255 * beach * (1 - marsh));
          cover[i * 4 + 2] = Math.round(255 * snow);
          cover[i * 4 + 3] = Math.round(
            255 * Math.max(forest * (1 - beach), marsh) * (1 - stone),
          );
          const meadow = world.noise(u * 0.055, v * 0.055);
          color.multiplyScalar((0.69 + jitter * 0.56) * occlusion[i]);
          if (h > 1 && h < 19) {
            color.r *= 0.76 + 0.59 * meadow;
            color.g *= 0.94 + 0.16 * meadow;
            color.b *= 1.22 - 0.38 * meadow;
          }
          color.toArray(c, 3 * i);
        }
        // Keep the 24 x 24 index layout for shoreline patch culling. Collapse
        // just the four cliff quads at each entrance, shared by land and water.
        for (const site of world.formations.nearby(
          (a + 0.5) * size,
          (b + 0.5) * size,
          44,
        )) {
          if (!site.length) continue;
          const row = (site.z + (site.dir < 0 ? -2 : 0) - b * size) / 2;
          if (row < 0 || row >= 24) continue;
          for (let offset = -4; offset < 4; offset += 2) {
            const col = (site.x + offset - a * size) / 2;
            if (col < 0 || col >= 24) continue;
            const start = (row * 24 + col) * 6;
            const vertex = (row + (site.dir > 0 ? 1 : 0)) * 25 + col;
            g.index!.array.fill(vertex, start, start + 6);
          }
        }
        if (!reused) {
          g.setAttribute("flow", new T.BufferAttribute(flow, 4));
          g.setAttribute("cover", new T.BufferAttribute(cover, 4, true));
          g.setAttribute("color", new T.BufferAttribute(c, 3));
        } else {
          for (const key of ["flow", "cover", "color", "position", "normal"])
            g.attributes[key].needsUpdate = true;
          g.index!.needsUpdate = true;
        }
        g.computeBoundingBox();
        g.boundingSphere = null;
        const mesh = new T.Mesh(g, material);
        mesh.receiveShadow = true;
        mesh.position.set((a + 0.5) * size, 0, (b + 0.5) * size);
        mesh.updateMatrix();
        mesh.matrixAutoUpdate = false;
        const bounds = g
          .boundingBox!.clone()
          .translate(mesh.position)
          .expandByScalar(0.1);
        mesh.intersectsFrustum = (f) => f.intersectsBox(bounds);
        scene.add(mesh);
        tiles.set(key, {
          mesh,
          water: water.expandByScalar(2),
          nodes: resources(a, b),
        });
      }
    for (const unused of spare) unused.dispose();
    return Array.from(tiles.values()).flatMap((t) => t.nodes);
  }
  return { load, tiles, wetness, seasons, contact, submerged, seconds, canopy };
}
