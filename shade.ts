import * as T from "three";
import { size, type NodeData, type Changes } from "./world.ts";

const side = 256;
type Tiles = Map<string, { mesh: T.Mesh }>;

// Read the exact triangles already resident in the terrain meshes. Each
// 2 m quad contains four 1 m texel centres, two on the shared diagonal.
export function sampleReceivers(
  tiles: Tiles,
  x: number,
  z: number,
  heights: Float32Array,
) {
  const stride = size / 2 + 1;
  for (const { mesh } of tiles.values()) {
    const ox = mesh.position.x - size / 2 - x,
      oz = mesh.position.z - size / 2 - z;
    const points = mesh.geometry.attributes.position;
    for (let j = Math.max(0, -oz); j < Math.min(size, side - oz); j += 2) {
      const out = (oz + j) * side + ox;
      for (let i = Math.max(0, -ox); i < Math.min(size, side - ox); i += 2) {
        const k = (i + j * stride) / 2;
        const a = points.getY(k),
          b = points.getY(k + 1),
          c = points.getY(k + stride),
          d = points.getY(k + stride + 1);
        const q = out + i;
        heights[q] = 0.5 * a + 0.25 * (b + c);
        heights[q + 1] = 0.75 * b + 0.25 * c;
        heights[q + side] = 0.25 * b + 0.75 * c;
        heights[q + side + 1] = 0.5 * d + 0.25 * (b + c);
      }
    }
  }
}

// Project the crown onto the light's view plane and test the actual terrain
// height at each potential receiver. At grazing angles a downhill shadow can
// be much longer than its uphill counterpart.
export function canopyShade(tiles: Tiles) {
  const heights = new Float32Array(side * side);
  const current = new Uint8Array(side * side);
  const bytes = new Uint8Array(2 * current.length);
  const map = new T.DataTexture(bytes, side, side, T.RGFormat);
  map.magFilter = map.minFilter = T.LinearFilter;
  const origin = new T.Vector2(Infinity, Infinity);
  const blend = { value: 1 };
  const last = new T.Vector3();
  // Keep the last complete field on the GPU while successive frames
  // process interleaved sets of trees against one frozen sun direction.
  const target = new T.Vector2(Infinity, Infinity);
  const light = new T.Vector3();
  let source: NodeData[] | undefined;
  let part = 0,
    parts = 1,
    interpolate = false;
  function update(
    nodes: NodeData[],
    changes: Changes,
    p: T.Vector3,
    sun: T.Vector3,
    force = false,
    slices = 1,
  ) {
    const x = 16 * Math.round(p.x / 16) - side / 2,
      z = 16 * Math.round(p.z / 16) - side / 2;
    const shifted = x !== target.x || z !== target.y;
    const delta = light.distanceToSquared(sun);
    if (
      force ||
      shifted ||
      nodes !== source ||
      delta >= 0.04 ** 2 ||
      part === 0
    ) {
      if (!force && !shifted && nodes === source && delta < 0.012 ** 2) return;
      if (shifted) sampleReceivers(tiles, x, z, heights);
      target.set(x, z);
      source = nodes;
      light.copy(sun);
      current.fill(0);
      part = 0;
      interpolate =
        !force &&
        Math.abs(x - origin.x) <= 16 &&
        Math.abs(z - origin.y) <= 16 &&
        sun.distanceToSquared(last) < 0.04 ** 2;
      parts = interpolate ? slices : 1;
    }
    raster(nodes, changes, x, z, light);
    if (++part < parts) return;
    part = 0;
    publish(x, z, light);
  }
  function publish(x: number, z: number, sun: T.Vector3) {
    // Reuse the old world-space field across a 16 m recenter. The outer
    // uncovered strip lies beyond the terrain shader's 108 m fade.
    const shift = x - origin.x + (z - origin.y) * side;
    if (interpolate) {
      // Preserve the currently displayed shade even when a recenter falls
      // part-way through a sun transition. Read each pair before overwriting it.
      if (shift > 0) bytes.copyWithin(0, 2 * shift);
      if (shift < 0) bytes.copyWithin(-2 * shift, 0);
      for (let i = 0; i < bytes.length; i += 2) {
        bytes[i + 1] = Math.round(
          bytes[i + 1] + (bytes[i] - bytes[i + 1]) * blend.value,
        );
      }
    }
    blend.value = interpolate ? 0 : 1;
    origin.set(x, z);
    last.copy(sun);
    for (let i = 0; i < current.length; i++) bytes[2 * i] = current[i];
    map.needsUpdate = true;
  }
  function raster(
    nodes: NodeData[],
    changes: Changes,
    x: number,
    z: number,
    sun: T.Vector3,
  ) {
    const r = Math.hypot(sun.x, sun.z),
      u = r ? -sun.x / r : 1,
      v = r ? -sun.z / r : 0;
    for (let n = part; n < nodes.length; n += parts) {
      const node = nodes[n];
      const form = node.form;
      if (!form || changes[node.id]) continue;
      const cx = node.x - x - 0.5,
        cz = node.z - z - 0.5;
      const fir = form.kind === "fir",
        wet = form.kind === "willow";
      const h = node.s * form.height;
      const cy = node.y + h * (fir ? 3.48 : wet ? 3.68 : 4.29);
      const width =
        node.s * (form.width + form.depth) * 0.5 * (fir ? 1.83 : 2.55) + 0.55;
      const vertical = h * (fir ? 3.31 : wet ? 2.85 : 2.32) + 0.48;
      const across2 = 1 / (width * width);
      const along2 = 1 / ((width * sun.y) ** 2 + (vertical * r) ** 2);
      // Limit the reach to 34 m so every caster in the visible 108 m
      // disc is inside the 7x7 terrain window even at a tile boundary.
      const reach = Math.min(34, (r * 64) / Math.max(0.15, sun.y));
      const left = Math.max(0, Math.ceil(cx + Math.min(0, u * reach) - width)),
        right = Math.min(side - 1, cx + Math.max(0, u * reach) + width);
      if (left > right) continue;
      const bottom = Math.min(side - 1, cz + Math.max(0, v * reach) + width);
      for (
        let j = Math.max(0, Math.ceil(cz + Math.min(0, v * reach) - width));
        j <= bottom;
        j++
      ) {
        const b = j - cz;
        for (let i = left; i <= right; i++) {
          const a = i - cx,
            cross = b * u - a * v;
          if (Math.abs(cross) >= width) continue;
          const along = a * u + b * v;
          if (along < -width || along >= 34) continue;
          const idx = i + side * j,
            dy = cy - heights[idx];
          if (dy < -vertical) continue;
          const offset = along * sun.y - dy * r;
          // If the ray's closest point is behind the receiver, only
          // shade ground that is itself inside the crown.
          const distance =
            along * r * across2 + (dy * sun.y) / (vertical * vertical) < 0
              ? along * along * across2 + (dy * dy) / (vertical * vertical)
              : offset * offset * along2;
          const d = 1 - cross * cross * across2 - distance;
          if (d <= 0) continue;
          const fade = Math.min(1, (34 - along) / 12);
          current[idx] = Math.max(
            current[idx],
            Math.round(235 * d * d * (3 - 2 * d) * fade),
          );
        }
      }
    }
  }
  function advance(dt: number) {
    blend.value = Math.min(1, blend.value + dt / 0.36);
  }
  return { map, origin, update, current, blend, advance };
}

// Skip the filtered shadow lookup beyond its effective range. Keep the
// hemisphere contribution so that distant tree shade retains sky light.
export const canopyLights = T.ShaderChunk.lights_fragment_begin.replace(
  /directLight\.color \*= [^\n]*getShadow\( directionalShadowMap[^\n]*;/,
  `if(directLight.visible && receiveShadow){
    float rangeToPlayer=distance(landPoint,contact);
    float coverLight=1.;
    if(rangeToPlayer<33.){
      coverLight=getShadow(directionalShadowMap[ i ],directionalLightShadow.shadowMapSize,
        directionalLightShadow.shadowIntensity,directionalLightShadow.shadowBias,
        directionalLightShadow.shadowRadius,vDirectionalShadowCoord[ i ]);
    }
    if(rangeToPlayer>24. && submerged<.5){
      vec2 shadePair=texture2D(canopyMap,(landPoint.xz-canopyOrigin)/${side}.).rg;
      float crown=mix(shadePair.g,shadePair.r,canopyBlend);
      crown*=1.-smoothstep(88.,108.,rangeToPlayer);
      coverLight=mix(coverLight,1.-crown,smoothstep(24.,33.,rangeToPlayer));
    }
    directLight.color*=coverLight;
  }`,
);
