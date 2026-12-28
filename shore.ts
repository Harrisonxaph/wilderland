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
  const flow = new T.BufferAttribute(
    new Float32Array(4 * capacity),
    4,
  ).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute("flow", flow);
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
      const point = new T.Vector3();
      const source = mesh.geometry.attributes.position;
      const triangles = mesh.geometry.index!.array;
      const river = mesh.geometry.attributes.flow;
      flow.array.set(river.array, offset * 4);
      for (let i = 0; i < source.count; i++) {
        position.setXYZ(
          offset + i,
          mesh.position.x + source.getX(i),
          source.getY(i),
          mesh.position.z + source.getZ(i),
        );
      }
      // The source is a regular 24 x 24 grid. Pack 6 x 6 cell spans so
      // glimpsing a corner of one tile does not submit its whole lake.
      for (let row = 0; row < 24; row += 6)
        for (let col = 0; col < 24; col += 6) {
          const start = used;
          const bounds = new T.Box3();
          for (let j = row; j < row + 6; j++)
            for (
              let i = 6 * (24 * j + col);
              i < 6 * (24 * j + col + 6);
              i += 3
            ) {
              const a = triangles[i],
                b = triangles[i + 1],
                c = triangles[i + 2];
              if (
                source.getY(a) > river.getX(a) &&
                source.getY(b) > river.getX(b) &&
                source.getY(c) > river.getX(c)
              )
                continue;
              for (let k = i; k < i + 3; k++) {
                const index = triangles[k] + offset;
                faces[used++] = index;
                bounds.expandByPoint(
                  point.set(
                    position.getX(index),
                    flow.getX(index),
                    position.getZ(index),
                  ),
                );
              }
            }
          if (used > start)
            patches.push({
              water: bounds.expandByScalar(0.45),
              faces: faces.subarray(start, used),
              visible: false,
            });
        }
      offset += source.count;
    }
    total = used / 3;
    position.clearUpdateRanges();
    if (offset) {
      flow.clearUpdateRanges();
      flow.addUpdateRange(0, offset * 4);
      flow.needsUpdate = true;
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
attribute vec4 flow;
uniform float time;uniform vec3 swimmer;
varying vec3 v;
varying float depth;
varying vec3 channel, swellData;
uniform vec4 weather;
void main(){
 v=vec3(position.x,flow.x,position.z);
 channel=flow.yzw;
 depth=flow.x-position.y;
 // Two crossing trains. Keep the swimming surface stable by the player and
 // attenuate at the far mesh seam, in the shallows and around elevated pools.
 float range=length(v.xz-swimmer.xz);
 float ocean=(1.-smoothstep(.0,.1,flow.x))*smoothstep(.68,3.,depth)*smoothstep(1.3,5.,range)*(1.-smoothstep(125.,143.,range));
 vec2 a=vec2(.124,.393),b=vec2(-.52,.245);
 vec2 phase=vec2(dot(a,v.xz),dot(b,v.xz))-time*vec2(1.83,2.2);
 vec2 amp=vec2(.16,.085)*ocean*(1.+.66*weather.z);
 vec2 slope=amp*cos(phase);
 float rise=dot(amp,sin(phase));
 v.y+=rise;
 swellData=vec3(-a*slope.x-b*slope.y,smoothstep(.15,.295,rise));
 gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);
}`;

// Fixed-length trail of expanding rings. Keep emissions in world space so
// that the wake remains behind the swimmer on a turn or after stopping.
export function wakeTrail() {
  const rings = Array.from({ length: 5 }, () => new T.Vector4(0, 0, 2, 0));
  let head = 0,
    elapsed = 1;
  function update(
    x: number,
    z: number,
    wet: boolean,
    speed: number,
    dt: number,
  ) {
    elapsed += dt;
    for (const ring of rings) {
      ring.z += dt;
      if (ring.z >= 1.55) ring.w = 0;
    }
    if (!wet || elapsed < (speed > 0.1 ? 0.31 : 0.81)) return;
    rings[head].set(x, z, 0, 0.24 + 0.76 * speed);
    head = (head + 1) % rings.length;
    elapsed = 0;
  }
  return { rings, update };
}

export const shoreFragment = `
varying vec3 v;
varying float depth;
varying vec3 channel, swellData;
uniform vec4 weather;
uniform float time,light,confidence,runoff;
uniform vec3 h,sunDir,moonDir,swimmer,keel;
uniform sampler2D ripples,lake;
uniform vec4 rings[5],pools;
uniform mat4 mirrorVP;
void main(){
 vec3 toEye=cameraPosition-v;
 float distanceToEye=length(toEye);
 vec3 eye=toEye/distanceToEye;
 vec2 q=v.xz;
 float stream=abs(channel.y);
 float rapids=channel.z*stream;
 // Along-channel coordinates carry ripples down slopes and over the lip.
 vec2 run=vec2(channel.x,v.z*sign(channel.y)-v.y-time*1.82);
 vec2 uvWater=q;
 vec3 swell=texture2D(ripples,uvWater*vec2(.115,.083)+time*vec2(.012,-.038)).rgb;
 mat2 wind=mat2(.8,.6,-.6,.8);
 vec3 chop=texture2D(ripples,wind*uvWater*.267+time*vec2(-.025,.049)).rgb;
 vec2 slope=(swell.rg-.5)*vec2(.19,.27)+(chop.rg-.5)*wind*.124;
 float shallows=1.-smoothstep(.0,1.56,depth);
 slope=slope*(1.+.52*weather.z)+swellData.xy;
 float froth=swellData.z*smoothstep(.4,.8,chop.b+.28*swell.g);
 // Short lived raindrop rings, shaded only in the foreground.
 if(weather.z>.02&&distanceToEye<22.){
   vec2 cell=q*1.67;
   float id=fract(52.982*fract(dot(floor(cell),vec2(.06711,.005837))));
   float t=fract(time*1.76+id*17.);
   vec2 d=fract(cell)-.5;
   float wave=length(d)-.44*t;
   float spray=(1.-smoothstep(.015,.095,abs(wave)))*(1.-t)*weather.z*(1.-smoothstep(12.,22.,distanceToEye));
   froth+=spray*.65;slope+=d*spray*.58;
 }
 vec2 local=q-swimmer.xz;
 float closeBody=1.-smoothstep(.25,1.32,dot(local,local));
 if(dot(local,local)<49.){
   for(int i=0;i<5;i++){
      vec4 ring=rings[i];
      vec2 d=q-ring.xy;
      float r=length(d);
      float wave=r-(.17+ring.z*1.04)+slope.y*.52;
      float amp=ring.w*(1.-smoothstep(.08,1.55,ring.z));
      float ripple=amp*(1.-smoothstep(.03,.34,abs(wave)));
      slope+=d/max(.035,r)*ripple*wave*1.37;
      froth+=ripple*(.25+chop.b)*.72;
   }
 }
 vec3 n=normalize(vec3(slope.x,1.,slope.y));
 vec3 refl=reflect(-eye,n);
 float fres=pow(1.-clamp(dot(eye,n),0.,1.),4.);
 float glint=max(0.,dot(refl,mix(moonDir,sunDir,light)));
 float flash=pow(glint,350.)+.12*pow(glint,48.);
 vec4 image=mirrorVP*vec4(v,1.);
 vec2 uv=image.xy/max(.01,image.w)*.5+.5+n.xz*vec2(.101,.162);
 float edge=confidence*step(.01,image.w)*smoothstep(.0,.065,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)));
 vec3 reflected=texture2D(lake,clamp(uv,.001,.999)).rgb;
 edge*=1.-stream;
 vec3 body=mix(vec3(.004,.069,.119),vec3(.024,.319,.267),exp(-max(depth,0.)*.63));
 float daylight=.063+light;
 float visibility=(.28+.65*fres)*(1.-.41*shallows);
 vec3 col=mix(body*daylight*(.89+.24*swell.g),mix(h*.74,reflected,edge),visibility);
 col+=mix(vec3(.38,.49,.79),vec3(2.,1.53,.81),light)*flash;
 // Break advancing shoreline foam into cells instead of a continuous stripe.
 float band=depth+.076*sin(dot(q,vec2(.24,.45))-time*1.95)*(1.-stream)+.23*slope.y+.095*(swell.r-.5)+.045*sin(time*1.73+swell.g*2.7);
 float lace=(1.-smoothstep(.012,.091,abs(band-.072)))*(.17+.85*chop.b+.36*swell.b);
 lace+=.56*(1.-smoothstep(.0,.095,abs(band-.21)))*chop.b*swell.g;
 if(keel.z>.01){
   float aft=dot(local,keel.xy);
   float across=abs(dot(local,vec2(keel.y,-keel.x)));
   float dist=abs(across-.56-.32*aft+.13*(chop.r-.5));
   lace+=keel.z*(1.-smoothstep(.025,.26,dist))*smoothstep(-.92,.47,aft)*(1.-smoothstep(1.,6.,aft))*(.24+.78*chop.b);
 }
 lace+=froth+smoothstep(.118,.18,slope.y)*chop.b*.63;
 // Breaking wave fronts move from deeper water up the beach.
 float front=fract(.72*depth+time*.29+.08*(chop.g-.5)+.12*swell.r);
 float breaker=(1.-smoothstep(.0,.13,abs(front-.63)))*smoothstep(.09,.28,depth)*(1.-smoothstep(.32,1.1,depth));
 lace+=(1.-stream)*breaker*(.18+.85*chop.b+.26*swell.g);
 col+=vec3(.013,.072,.062)*daylight*breaker;
 float slopeUp=abs(normalize(cross(dFdx(v),dFdy(v))).y);
 if(stream>.01){
   vec3 riffle=texture2D(ripples,run*vec2(.57,.18)+swell.rg*.09).rgb;
   float streak=smoothstep(.35,.76,riffle.g+.28*chop.b);
   float strings=smoothstep(.61,.83,riffle.r*.65+riffle.b*.35+.09*sin(run.x*24.+run.y*1.7));
   lace+=stream*(.24*strings+.25*chop.b*(1.-smoothstep(.04,.45,depth)));
   float plunge=1.-smoothstep(.0,.64,slopeUp);
   lace+=stream*(.16*riffle.b+.09*streak+.08*strings*plunge)+rapids*(.15+.41*streak+.28*swell.b)*(1.-.77*plunge);
   col=mix(col,daylight*vec3(.045,.36,.33),stream*(.23+.46*streak));
   float turquoise=1.-smoothstep(4.,15.,distance(pools.xy,q));
   col=mix(col,vec3(.001,.39,.39)*(.23+.81*light)*(.72+.42*swell.g),.76*turquoise);
 }else{
   float glow=1.-smoothstep(1.,6.,distance(pools.zw,q));
   col+=vec3(.006,.21,.23)*glow*(.66+.6*chop.b)*(1.-.6*light);
 }
 col=mix(col,vec3(.81,.94,.87)*daylight,clamp(lace,0.,.94));
 col+=vec3(.006,.17,.17)*smoothstep(.5,.8,swell.r+chop.g*.28)*(1.-stream)*(1.-smoothstep(.03,.25,light));
 col+=vec3(.11,.18,.16)*stream*runoff*(.4+lace);
 col+=vec3(.008,.44,.47)*min(lace,1.)*(1.-smoothstep(.04,.45,light))*(1.-stream);
 if(channel.z<-.1)col=mix(col,vec3(.016,.65,.56)*(.18+.82*light)*(.72+.42*swell.g),.67);
 float haze=max(smoothstep(35.,160.,distanceToEye),weather.y*smoothstep(5.,46.,distanceToEye)+weather.z*.65*smoothstep(15.,87.,distanceToEye));
 float path=max(0.,depth)/max(.29,eye.y);
 float clear=exp(-.51*path)*(1.-.92*fres);
 clear=max(clear,closeBody*swimmer.y*.59);
 float alpha=1.-(channel.z<-.1?.38:.83)*clear*(1.-haze)*(1.-clamp(lace+flash,0.,1.));
 gl_FragColor=vec4(mix(col,h,haze),mix(alpha,1.,rapids*.68));
 #include <colorspace_fragment>
}`;
