import * as T from './assets/three.module.min.js'

// One opaque ink silhouette per mesh or species. Share both the skinned geometry
// and the animation atlas, including the per-instance transform and pose rows.
export function ink(mesh,px,vat='',atlas=null){
 const step=new T.Vector2()
 const material=new T.ShaderMaterial({
  uniforms:{uStep:{value:step},...(atlas?{poseAtlas:{value:atlas}}:{})},
  vertexShader:vat+`
   uniform vec2 uStep;
   void main(){
    #ifdef USE_INSTANCING
     vec4 p=instanceMatrix*vec4(readVAT(0),1.);
     vec3 n=normalMatrix*mat3(instanceMatrix)*readVAT(1);
    #else
     vec4 p=vec4(position,1.);
     vec3 n=normalMatrix*normal;
    #endif
    vec4 clip=projectionMatrix*modelViewMatrix*p;
    vec2 dir=n.xy*inversesqrt(max(dot(n,n),.000001));
    clip.xy+=clip.w*uStep*dir;
    gl_Position=clip;
   }`,
  fragmentShader:'void main(){gl_FragColor=vec4(.016,.013,.027,1.);}',
  side:T.BackSide,depthWrite:false
 })
 const shell=atlas?new T.InstancedMesh(mesh.geometry,material,0):new T.Mesh(mesh.geometry,material)
 if(atlas)shell.instanceMatrix=mesh.instanceMatrix
 shell.quaternion.copy(mesh.quaternion)
 shell.frustumCulled=false;shell.renderOrder=-3;shell.userData.outline=true
 shell.onBeforeRender=renderer=>{
  const canvas=renderer.domElement,size=shell.userData.preview?3.4:px
  step.set(2*size/(canvas.clientWidth||canvas.width),2*size/(canvas.clientHeight||canvas.height))
 }
 return shell
}
