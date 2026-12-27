import * as T from "three";

// Remove only fragments between the eye and the traveller. Keeping the
// instance transform intact preserves the caster and the mirrored silhouette.
export function sightLine() {
  const focus = { value: new T.Vector3() };
  function aim(eye: T.Camera, player: T.Vector3) {
    focus.value.copy(player);
    focus.value.y += 1;
    focus.value.applyMatrix4(eye.matrixWorldInverse).negate();
  }
  function attach(material: T.Material) {
    const previous = material.onBeforeCompile;
    const key = material.customProgramCacheKey();
    material.customProgramCacheKey = () => key + "-sight";
    material.onBeforeCompile = (shader, renderer) => {
      previous.call(material, shader, renderer);
      shader.uniforms.sight = focus;
      shader.fragmentShader =
        "uniform vec3 sight;\n" +
        shader.fragmentShader.replace(
          "#include <clipping_planes_fragment>",
          `#include <clipping_planes_fragment>
       // The reflection camera is below the water plane. Shadow materials
       // use Three's separate depth program and never see this discard.
       if(cameraPosition.y>0. && vViewPosition.z<sight.z){
         float t=vViewPosition.z/sight.z;
         vec2 delta=vViewPosition.xy-t*sight.xy;
         float r2=dot(delta,delta);
         if(r2<1.96){
          float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
          if(r2<1.12+.84*noise)discard;
         }
       }`,
        );
    };
  }
  return { aim, attach };
}
