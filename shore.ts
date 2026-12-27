import * as T from "three";

// Keep the same triangle diagonal and elevations as the collision surface.
// Packing only wet faces also bounds the amount of expensive water shading.
export function shoreline() {
  const capacity = 49 * 25 * 25;
  const geometry = new T.BufferGeometry();
  const position = new T.BufferAttribute(
    new Float32Array(3 * capacity),
    3,
  ).setUsage(T.DynamicDrawUsage);
  const index = new T.BufferAttribute(
    new Uint16Array(49 * 24 * 24 * 6),
    1,
  ).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute("position", position);
  geometry.setIndex(index);
  // Keep the full set on the CPU. Only submit patches inside the view.
  const faces = new Uint16Array(index.count);
  const patches: { water: T.Box3; faces: Uint16Array; visible: boolean }[] = [];
  const view = new T.Frustum(),
    vp = new T.Matrix4();
  let total = 0;
  function rebuild(tiles: Iterable<{ mesh: T.Mesh; water: T.Box3 }>) {
    patches.length = 0;
    geometry.setDrawRange(0, 0);
    let offset = 0,
      used = 0;
    for (const { mesh, water } of tiles) {
      if (water.isEmpty()) continue;
      const start = used;
      const source = mesh.geometry.attributes.position;
      const triangles = mesh.geometry.index!.array;
      for (let i = 0; i < source.count; i++) {
        position.setXYZ(
          offset + i,
          mesh.position.x + source.getX(i),
          source.getY(i),
          mesh.position.z + source.getZ(i),
        );
      }
      for (let i = 0; i < triangles.length; i += 3) {
        const a = triangles[i],
          b = triangles[i + 1],
          c = triangles[i + 2];
        if (source.getY(a) > 0 && source.getY(b) > 0 && source.getY(c) > 0)
          continue;
        faces[used++] = a + offset;
        faces[used++] = b + offset;
        faces[used++] = c + offset;
      }
      patches.push({
        water,
        faces: faces.subarray(start, used),
        visible: false,
      });
      offset += source.count;
    }
    total = used / 3;
    position.clearUpdateRanges();
    if (offset) {
      position.addUpdateRange(0, offset * 3);
      position.needsUpdate = true;
    }
  }
  function select(camera?: T.PerspectiveCamera) {
    if (camera) {
      camera.updateMatrixWorld();
      view.setFromProjectionMatrix(
        vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
      );
    }
    let changed = false;
    for (const patch of patches) {
      const visible = !camera || view.intersectsBox(patch.water);
      if (visible !== patch.visible) changed = true;
      patch.visible = visible;
    }
    if (changed) {
      let count = 0;
      for (const patch of patches) {
        if (!patch.visible) continue;
        index.array.set(patch.faces, count);
        count += patch.faces.length;
      }
      geometry.setDrawRange(0, count);
      index.clearUpdateRanges();
      if (count) {
        index.addUpdateRange(0, count);
        index.needsUpdate = true;
      }
    }
    return geometry.drawRange.count > 0;
  }
  return {
    geometry,
    rebuild,
    select,
    get total() {
      return total;
    },
  };
}

export const shoreVertex = `
varying vec3 v;
varying float depth;
void main(){
 v=vec3(position.x,0.,position.z);
 depth=-position.y;
 gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);
}`;

export const shoreFragment = `
varying vec3 v;
varying float depth;
uniform float time,light,confidence;
uniform vec3 h,sunDir,moonDir,swimmer;
uniform sampler2D foam,lake;
uniform mat4 mirrorVP;
void main(){
 vec3 eye=normalize(cameraPosition-v);
 vec2 q=v.xz;
 vec2 drift=time*vec2(.007,-.014);
 float swirl=texture2D(foam,q*vec2(.044,.094)+drift).r;
 float chop=texture2D(foam,q*vec2(.121,.3)-drift*.8).r;
 float shore=clamp(1.-depth*.94,0.,1.);
 vec2 radial=q-swimmer.xz;
 float distanceToBody=length(radial);
 float wake=swimmer.y*(1.-smoothstep(.2,2.4,distanceToBody))*sin(16.*distanceToBody-time*6.);
 q+=.34*swirl;
 float waves=sin(q.y*9.+time*2.+sin(q.x*2.+q.y*.25))+sin(q.y*17.-time*1.6+q.x*1.5)*.49;
 waves+=.45*sin(q.y*4.+time+q.x*.64+swirl*6.);
 vec3 n=normalize(vec3(.045*sin(q.x*3.2+q.y*1.3+time+swirl*9.),1.,waves*.058+(swirl-.5)*.23));
 n.xz+=radial/max(distanceToBody,.05)*wake*.17;
 n=normalize(n);
 vec3 refl=reflect(-eye,n);
 float fres=pow(1.-clamp(dot(eye,n),0.,1.),4.);
 float flash=pow(max(0.,dot(refl,mix(moonDir,sunDir,light))),230.);
 vec4 image=mirrorVP*vec4(v,1.);
 vec2 uv=image.xy/max(.01,image.w)*.5+.5+n.xz*vec2(.055,.105);
 float edge=confidence*step(.01,image.w)*smoothstep(.0,.065,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)));
 vec3 reflected=texture2D(lake,clamp(uv,.001,.999)).rgb;
 vec3 body=mix(vec3(.004,.092,.146),vec3(.034,.32,.294),exp(-max(depth,0.)*.83));
 body=mix(body,vec3(.38,.47,.29),shore*shore*.72);
 vec3 col=mix(body*(.6+swirl*.78)*(.11+light),mix(h*.74,reflected,edge),(.26+.6*fres)*(1.-.56*shore));
 col+=mix(vec3(.32,.44,.68),vec3(2.,1.5,.8),light)*flash;
 float band=depth+.19*(swirl-.5)+.095*(chop-.5)+.031*sin(time*1.64+swirl*15.);
 float lace=(1.-smoothstep(.009,.056,abs(band-.065)))*smoothstep(.37,.67,chop);
 lace+=.48*(1.-smoothstep(.01,.05,abs(band-.18)))*smoothstep(.44,.62,swirl);
 lace+=smoothstep(.65,.94,wake)*.69;
 col=mix(col,vec3(.83,.94,.87)*(.075+light),clamp(lace,0.,.9));
 col+=light*vec3(.48,.74,.71)*smoothstep(.64,.74,swirl)*smoothstep(.9,1.42,waves);
 gl_FragColor=vec4(mix(col,h,smoothstep(35.,160.,distance(cameraPosition,v))),1.);
 #include <colorspace_fragment>
}`;
