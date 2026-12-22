import {ink} from './ink.js'
import * as T from './assets/three.module.min.js'
import {makeCreep} from './creeps.js'
import {twilight,scorpionPaint} from './twilight.js'
import {pixels,width,height,matrixFor,sample,species} from './vat.js'
const vertex=`
uniform highp sampler2D poseAtlas;
attribute vec3 poseRows;
varying float vatFlash;
vec3 atlasValue(int n,float row){
 int idx=2*gl_VertexID+n;
 vec4 p=floor(texelFetch(poseAtlas,ivec2(idx%2048,int(row)+idx/2048),0)*255.+.5);
 if(n==1)return (p.xyz-128.)/127.;
 vec3 hi=mod(floor(vec3(p.w)/vec3(1.,4.,16.)),4.);
 return (p.xyz+hi*256.)*.005-2.5;
}
vec3 readVAT(int n){
 return mix(atlasValue(n,poseRows.x),atlasValue(n,poseRows.y),fract(poseRows.x));
}
`
export function glCrowd(world){
 const atlas=new T.DataTexture(pixels,width,height,T.RGBAFormat,T.UnsignedByteType)
 atlas.needsUpdate=true
 const sets={},all=[],mat=new T.Matrix4()
 function buildBatch(id,mesh,index){
  const g=mesh.geometry
  if(index)g.setIndex(new T.BufferAttribute(index,1))
  const batch=new T.InstancedMesh(g,mesh.material,1000)
  const rows=new T.InstancedBufferAttribute(new Float32Array(1000*3),3)
  g.setAttribute('poseRows',rows)
  batch.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})
  for(const material of [mesh.material,batch.customDepthMaterial]){
   const isMain=material===mesh.material
   const isSimple=id==='hound'
   material.customProgramCacheKey=()=>isMain?(isSimple?'vat-painted-hound':'vat-twilight'):'vat-depth'
   material.onBeforeCompile=s=>{
    s.uniforms.poseAtlas={value:atlas}
    if(isMain){
     if(isSimple)scorpionPaint(s)
     else twilight(s)
    }
    s.vertexShader=vertex+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=readVAT(0);vatFlash=poseRows.z;').replace('#include <beginnormal_vertex>','vec3 objectNormal=normalize(readVAT(1));')
    if(isMain)s.fragmentShader='varying float vatFlash;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=vec3(1.,.24,.08)*vatFlash;')
   }
  }
  batch.count=0;batch.frustumCulled=false;batch.castShadow=batch.receiveShadow=true
  const outline=ink(batch,id==='boss'?2.8:2.4,vertex,atlas)
  const set={batch,rows,outline}
  world.add(batch,outline);all.push(set)
  return set
 }
 for(const id of species){
  const {mesh,creep}=makeCreep(id)
  sets[id]=[buildBatch(id,mesh)]
  for(const index of creep.levels||[])sets[id].push(buildBatch(id,makeCreep(id).mesh,index))
 }
 return {
  clear(){for(const set of all)set.batch.count=0},
  warm(){
   // Force texture uploads and shader linking outside combat. No visible pixels.
   mat.makeTranslation(0,-1000,0)
   for(const {batch} of all){batch.count=1;batch.setMatrixAt(0,mat)}
   this.commit()
  },
  add(a,t,lod=0){
   const options=sets[a.type],{batch,rows}=options[Math.min(lod,options.length-1)],j=batch.count++
   batch.setMatrixAt(j,matrixFor(a,mat));rows.setXYZ(j,...sample(a,t))
  },
  commit(){for(const {batch,rows,outline} of all){
   outline.count=batch.count;outline.visible=batch.count>0
   batch.visible=batch.count>0
   if(!batch.visible)continue
   // Each species reserves 1,000 slots, but only the visible prefix changed.
   for(const attr of [rows,batch.instanceMatrix]){
    attr.clearUpdateRanges()
    attr.addUpdateRange(0,batch.count*attr.itemSize)
    attr.needsUpdate=true
   }
  }}
 }
}
