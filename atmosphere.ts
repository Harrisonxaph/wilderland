import * as T from "three";

export const skyFragment = `
varying vec3 v;
uniform vec3 h,zen,dir,moon;
uniform float night,drift;
uniform sampler2D mist;
void main(){
 vec3 p=normalize(v);
 float d=max(dot(p,dir),0.);
 float m=max(dot(p,moon),0.);
 vec2 q=p.xz/max(.015,p.y);
 vec2 cell=p.xz/(p.y+1.05)*315.;
 float mag=fract(sin(dot(floor(cell),vec2(12.99,78.23)))*43758.54);
 float star=step(.992,mag)*(1.-smoothstep(.0,.32,length(fract(cell)-.5)))*smoothstep(.015,.31,p.y)*night;
 vec2 uv=q*.063+drift*vec2(.00068,.0002);
 float base=texture2D(mist,uv).r;
 float detail=texture2D(mist,uv*3.1-drift*.0007).r;
 float veil=smoothstep(.417,.595,base*.69+detail*.31)*smoothstep(.0,.18,p.y);
 vec3 air=mix(h,zen,smoothstep(-.02,.52,p.y));
 vec3 vapour=mix(h*1.21,h*vec3(.62,.69,.79),smoothstep(.42,.64,base));
 float disc=smoothstep(.99934,.99951,d);
 vec3 sunlight=vec3(1.,.51,.19)*(.56*pow(d,16.)+.63*pow(d,254.))+vec3(1.,.89,.59)*disc*1.8;
 vec3 moonlight=night*(vec3(.13,.21,.38)*pow(m,53.)+vec3(.76,.87,1.)*smoothstep(.9987,.9991,m)*(.48+detail));
 gl_FragColor=vec4(mix(air+star+moonlight,vapour,veil*.88)+sunlight*(1.-veil*.44),1.);
 #include <colorspace_fragment>
}`;

// Keep summits visible above the denser valley haze.
export function ridgeHaze(material: T.MeshStandardMaterial) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying float ridgeHeight;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
 ridgeHeight=position.y;`,
      );
    shader.fragmentShader =
      "varying float ridgeHeight;\n" +
      shader.fragmentShader.replace(
        "#include <fog_fragment>",
        `
 float layer=mix(.92,.44,smoothstep(3.,58.,ridgeHeight));
 gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,layer);`,
      );
  };
}

// A fixed-size point field wraps around the camera. No per-particle CPU updates.
export function airborne() {
  const coords = [];
  for (let i = 1; i <= 360; i++)
    coords.push((i * 0.75487766) % 1, (i * 0.56984029) % 1, (i * 0.438578) % 1);
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(coords, 3));
  const uniforms = {
    time: { value: 0 },
    alpine: { value: 0 },
    day: { value: 1 },
    scale: { value: 1 },
  };
  const points = new T.Points(
    g,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `
 uniform float time,alpine,day,scale;
 varying float alpha;
 void main(){
  vec3 drift=vec3(.22*time+sin(time*.67+position.z*60.)*.42, time*mix(.048,-.92,alpine)+sin(time+position.x*23.)*.28,.07*time);
  vec3 r=mod(position*20.+drift-cameraPosition+10.,20.)-10.;
  vec4 eye=viewMatrix*vec4(r+cameraPosition,1.);
  gl_Position=projectionMatrix*eye;
  gl_PointSize=scale*clamp((8.+alpine*4.)/max(-eye.z,1.),1.3,4.2);
  alpha=(1.-smoothstep(6.,10.,length(r)))*smoothstep(.5,2.,-eye.z)*(.43+.28*sin(time*1.9+position.z*16.));
  alpha*=mix(step(.6,position.x),1.,alpine);
 }`,
      fragmentShader: `
 uniform float alpine,day;
 varying float alpha;
 void main(){
  float opacity=1.-smoothstep(.19,.5,length(gl_PointCoord-.5));
  gl_FragColor=vec4(mix(vec3(1.,.78,.26),vec3(.95,.98,1.)*(.46+.54*day),alpine),alpha*opacity);
  #include <colorspace_fragment>
 }`,
    }),
  );
  points.frustumCulled = false;
  return { points, uniforms };
}
