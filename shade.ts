import * as T from "three";
import type { NodeData, Changes } from "./world.ts";

// One texel per metre. Integer recentering preserves the sampling lattice
// as the player travels. Only distant terrain needs this soft approximation.
const side = 256;
export function canopyShade() {
  const bytes = new Uint8Array(side * side);
  const map = new T.DataTexture(bytes, side, side, T.RedFormat);
  map.magFilter = map.minFilter = T.LinearFilter;
  const origin = new T.Vector2(Infinity, Infinity);
  let lastX = Infinity,
    lastZ = Infinity,
    previous: NodeData[] | undefined;
  function update(
    nodes: NodeData[],
    changes: Changes,
    p: T.Vector3,
    sun: T.Vector3,
    force = false,
  ) {
    const x = 16 * Math.round(p.x / 16) - side / 2,
      z = 16 * Math.round(p.z / 16) - side / 2;
    // Limit long dawn shadows on steep banks. The soft footprint is projected
    // onto a local horizontal plane, independent of the receiving slope.
    const ratio = 1 / Math.max(0.4, sun.y);
    const dx = -sun.x * ratio,
      dz = -sun.z * ratio;
    if (
      !force &&
      nodes === previous &&
      x === origin.x &&
      z === origin.y &&
      (dx - lastX) ** 2 + (dz - lastZ) ** 2 < 0.028 ** 2
    )
      return;
    previous = nodes;
    lastX = dx;
    lastZ = dz;
    origin.set(x, z);
    bytes.fill(0);
    const r = Math.hypot(dx, dz),
      u = r ? dx / r : 1,
      v = r ? dz / r : 0;
    for (const node of nodes) {
      if (!node.tree || changes[node.id]) continue;
      const s = node.s;
      const cx = node.x - x + dx * 3.48 * s - 0.5,
        cz = node.z - z + dz * 3.48 * s - 0.5;
      const width = 1.92 * s + 0.75,
        length = width + 2.18 * r * s;
      const ex = Math.abs(u) * length + Math.abs(v) * width;
      const ez = Math.abs(v) * length + Math.abs(u) * width;
      const left = Math.max(0, Math.ceil(cx - ex)),
        right = Math.min(side - 1, cx + ex);
      if (left > right) continue;
      const bottom = Math.min(side - 1, cz + ez);
      for (let j = Math.max(0, Math.ceil(cz - ez)); j <= bottom; j++) {
        for (let i = left; i <= right; i++) {
          const a = i - cx,
            b = j - cz;
          const along = (a * u + b * v) / length,
            across = (b * u - a * v) / width;
          const d = 1 - along * along - across * across;
          if (d > 0) {
            const idx = i + side * j;
            bytes[idx] = Math.max(
              bytes[idx],
              Math.round(222 * d * d * (3 - 2 * d)),
            );
          }
        }
      }
    }
    map.needsUpdate = true;
  }
  return { update, map, origin };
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
      float crown=texture2D(canopyMap,(landPoint.xz-canopyOrigin)/${side}.).r;
      crown*=1.-smoothstep(88.,108.,rangeToPlayer);
      coverLight=mix(coverLight,1.-crown,smoothstep(24.,33.,rangeToPlayer));
    }
    directLight.color*=coverLight;
  }`,
);
