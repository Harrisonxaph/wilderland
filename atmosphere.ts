import * as T from "three";

export const skyFragment = `
varying vec3 v;
uniform vec3 h,zen,dir,moon;
uniform float night,drift,aurora;uniform vec4 weather;uniform vec2 strikeDir;
uniform sampler2D mist;
void main(){
 vec3 p=normalize(v);
 float d=max(dot(p,dir),0.);
 float m=max(dot(p,moon),0.);
 vec2 q=p.xz/max(.015,p.y);
 vec2 cell=p.xz/(p.y+1.05)*315.;
 float mag=fract(sin(dot(floor(cell),vec2(12.99,78.23)))*43758.54);
 float star=step(.992,mag)*(1.-smoothstep(.0,.32,length(fract(cell)-.5)))*smoothstep(.015,.31,p.y)*night;
 vec2 uv=q*.063+drift*vec2(.00068,.0002)*(1.+2.6*weather.x);
 float base=texture2D(mist,uv).r;
 float detail=texture2D(mist,uv*3.1-drift*.0007).r;
 float veil=smoothstep(.417,.595,base*.69+detail*.31)*smoothstep(.0,.18,p.y);
 vec3 air=mix(h,zen,smoothstep(-.02,.52,p.y));
 vec3 vapour=mix(h*1.21,h*vec3(.62,.69,.79),smoothstep(.42,.64,base));
 float disc=smoothstep(.99934,.99951,d);
 vec3 sunlight=vec3(1.,.51,.19)*(.56*pow(d,16.)+.63*pow(d,254.))+vec3(1.,.89,.59)*disc*1.8;
 vec3 moonlight=night*(vec3(.13,.21,.38)*pow(m,53.)+vec3(.76,.87,1.)*smoothstep(.9987,.9991,m)*(.48+detail));
 // Warm rim facing the sun, dark billows under the rain front.
 float storm=weather.x;
 float anvil=smoothstep(.22,.62,base*.67+detail*.33)*smoothstep(.0,.13,p.y);
 veil=mix(veil,anvil,storm);
 float silver=4.*veil*(1.-veil)*pow(d,6.);
 vapour+=vec3(.95,.58,.26)*silver*.62;
 vapour=mix(vapour,h*mix(vec3(1.,1.05,1.15),vec3(.19,.28,.46),anvil),storm);
 vec3 heavens=air+star*(.74+.26*sin(drift*2.+mag*471.))+moonlight;
 if(night>.01 && p.y>.01){
   // Folded auroral curtains, with fine rays tied to azimuth.
   float u=atan(p.x,-p.z);
   float fold=sin(u*4.+drift*.066)+.47*sin(u*9.-drift*.09)+.18*sin(u*18.+drift*.1);
   float above=p.y-(.28+.087*fold);
   float ray=.8+.14*sin(113.*u+fold*5.)+.06*sin(311.*u+drift);
   float curtain=smoothstep(-.044,.023,above)*exp(-max(0.,above)*6.4)*ray;
   vec3 glow=mix(vec3(.016,.68,.39),vec3(.37,.073,.74),smoothstep(.01,.26,above));
   heavens+=glow*curtain*aurora*night*smoothstep(.04,.18,p.y);
   // One short-lived trail on each pass across the northern sky.
   float cycle=fract(drift/16.);
   vec2 track=vec2(p.x+.5-cycle*6.,p.y-.57+.29*(p.x+.5));
   if(p.z<0.)heavens+=night*vec3(.81,.91,1.)*smoothstep(-.28,0.,track.x)*(1.-smoothstep(-.004,.003,track.x))*(1.-smoothstep(.0007,.003,abs(track.y)))*(1.-smoothstep(.13,.21,cycle));
 }
 vec3 result=mix(heavens,vapour,veil*(.76+.23*storm))+sunlight*(1.-veil*.62)*(1.-.94*storm);
 result=mix(result,h,weather.y*.58+storm*.16);
 float vicinity=max(0.,dot(p,normalize(vec3(strikeDir.x,.48,strikeDir.y))));
 result+=weather.w*vec3(.27,.38,.53)*pow(vicinity,12.)*(.44+detail);
 gl_FragColor=vec4(result,1.);
 #include <colorspace_fragment>
}`;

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
