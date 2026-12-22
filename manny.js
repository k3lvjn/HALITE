import {ink} from './ink.js'
import {compact,mobile} from './mobile.js'
import {twilight,originalTwilight,heroCel} from './twilight.js'
import {advanceCape,drape} from './cape.js'
import {loadout} from './ammo.js'
// SKM_Manny_Simple. Bone transforms are in metres in the FBX importer's Z-up basis.
// Skin all original influences once per pose. Shadow, mirror, GL and CPU share the result.
import * as T from './assets/three.module.min.js'
const base='./assets/manny/'
const V=T.Vector3,Q=T.Quaternion,M=T.Matrix4
const rad=Math.PI/4
const directions=['Fwd','Fwd_Left','Left','Bwd_Left','Bwd','Bwd_Right','Right','Fwd_Right']
const clamp=x=>Math.min(1,Math.max(0,x))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
export const manny={lods:[],clips:{}}
export async function loadManny(read=async path=>{
 const r=await fetch(path);if(!r.ok)throw Error(path)
 return r.arrayBuffer()
}){
 const [json,bin,...files]=await Promise.all(['manny.json','motion.bin','lod0.bin','lod1.bin','lod2.bin'].map(k=>compact&&k==='lod0.bin'?null:read(base+k)))
 const rig=JSON.parse(new TextDecoder().decode(json)),B=rig.names.length
 manny.rig=rig
 for(const [key,c] of Object.entries(rig.clips)){
  const q=new Int16Array(bin,c.offset,c.frames*B*4)
  const pos=new Float32Array(bin,c.offset+q.byteLength,c.frames*c.move.length*3)
  const root=new Float32Array(bin,c.offset+q.byteLength+pos.byteLength,c.frames*7)
  const tracks=new Map(c.move.map((j,i)=>[j,i]))
  manny.clips[key]={...c,q,pos,root,tracks,duration:(c.frames-1)/c.fps}
  measureClip(key,manny.clips[key])
 }
 files.forEach((file,i)=>{
  if(!file)return
  const [N,F]=rig.lods[i]
  manny.lods[i]=decodeSkin(file,N,F)
 })
}
export function decodeSkin(file,N,F,main=false){
  let o=0
  function get(type,n){const a=new type(file,o,N*n);o+=a.byteLength;return a}
  const p=get(Float32Array,3),n=get(Int16Array,3),tex=get(Uint16Array,2),ids=get(Uint8Array,8),weights=get(Uint16Array,8),rgba=get(Uint8Array,4)
  const index=new Uint32Array(file,(o+3)&~3,F)
  const normal=Float32Array.from(n,a=>a/32767),uv=Float32Array.from(tex,(a,j)=>j%2?1-a/65535:a/65535)
  const color=new Float32Array(N*3),w=new Float32Array(N*8)
  for(let j=0;j<N;j++){
   let total=0
   for(let i=0;i<8;i++)total+=weights[j*8+i]
   for(let i=0;i<8;i++)w[j*8+i]=weights[j*8+i]/total
   for(let k=0;k<3;k++)color[j*3+k]=(rgba[j*4+k]/255)**2.2*(main?1:1+rgba[j*4+3]/127)
  }
  const cape=main?Float32Array.from({length:N},(_,j)=>rgba[j*4+3]?smooth((1.408-p[3*j+2])/.325):0):null
  const clothVertices=main?Uint16Array.from(cape.keys()).filter(i=>cape[i]>0):null
  return {N,p,normal,uv,color,w,ids,index,cape,clothVertices}
}
export function installMain(file){
 const skin=decodeSkin(file,28403,93597,true)
 if(skin.index.some(i=>i>=skin.N)||!skin.w.every(Number.isFinite))throw Error('Invalid Main Topdown mesh')
 manny.main=skin
}
// Compact only the vertices referenced in the phone combat mesh. The full
// source stays available for the model gallery and photo mode.
export function compactSkin(src){
 if(!src.phoneIndices)return src
 if(src.phoneSkin)return src.phoneSkin
 const lookup=new Map(),index=new Uint16Array(src.phoneIndices.length)
 for(let i=0;i<index.length;i++){
  const id=src.phoneIndices[i]
  if(!lookup.has(id))lookup.set(id,lookup.size)
  index[i]=lookup.get(id)
 }
 const skin={index,N:lookup.size}
 if(src.shadowIndices?.every(i=>lookup.has(i))){
  skin.shadowIndices=Uint16Array.from(src.shadowIndices,i=>lookup.get(i))
 }
 for(const [name,size] of Object.entries({p:3,normal:3,color:3,uv:2,ids:8,w:8})){
  const original=src[name],values=skin[name]=new original.constructor(size*skin.N)
  for(const [from,to] of lookup)for(let k=0;k<size;k++)values[size*to+k]=original[size*from+k]
 }
 src.phoneSkin=skin
 return skin
}
export const phoneCombatLOD=3
export function makeManny(lod,prop,main=false,hero=null){
 const {names,bind,parents}=manny.rig
 const ice=hero?.model==='bangthanh'&&manny.bangThanh
 const chusa=hero?.model==='chusa'&&manny.chuSa
 const jade=hero?.model==='ngocbich'&&manny.ngocBich
 const violet=hero?.model==='tutinh'&&manny.tuTinh
 const bachkim=hero?.model==='bachkim'&&manny.bachKim
 const phone=lod===phoneCombatLOD
 const baseSkin=bachkim||violet||ice||chusa||jade||(main?manny.main:manny.lods[phone||compact&&lod===0?1:lod])
 const src=phone?compactSkin(baseSkin):baseSkin
 const root=new T.Group(),body=new T.Group(),rig=new T.Bone()
 root.name=bachkim?'BachKim':violet?'TuTinh':ice?'BangThanh':chusa?'ChuSa':jade?'NgocBich':main?'SKM_MainTopdown':'SKM_Manny_Simple';rig.name='root';root.add(body)
 const nodes=names.map((name,i)=>{
  const b=new T.Bone();b.name=name;b.position.fromArray(bind[i]);b.quaternion.fromArray(bind[i],3).normalize()
  return b
 })
 nodes.forEach((b,i)=>(parents[i]===-1?rig:nodes[parents[i]]).add(b))
 rig.updateMatrixWorld(true)
 const skeleton=new T.Skeleton([rig,...nodes])
 const byName=Object.fromEntries(nodes.map(b=>[b.name,b]))
 const g=new T.BufferGeometry()
 for(const key of ['position','normal','color','uv']){
  const a=key==='normal'||key==='position'?new Float32Array(src.p.length):src[key]
  g.setAttribute(key,new T.BufferAttribute(a,key==='uv'?2:3))
 }
 g.setIndex(new T.BufferAttribute(src.index,1))
 g.userData.dynamic=true
 const mat=new T.MeshStandardMaterial({vertexColors:true,metalness:.37,roughness:.34})
 const tint=hero?.tint
 const tintVec=tint?'vec3('+tint.map(v=>Math.pow(v,1.8).toFixed(3)).join(',')+')':null
 if(bachkim){
  mat.map=manny.goldArmor;mat.vertexColors=false
  mat.roughnessMap=mat.metalnessMap=manny.goldMetal
  mat.normalMap=manny.goldDetail;mat.normalScale.set(.55,.55)
  mat.roughness=.95;mat.metalness=.85;mat.side=T.DoubleSide
 }else if(violet){
  mat.map=manny.voidArmor;mat.vertexColors=false
  mat.roughnessMap=mat.metalnessMap=manny.voidMetal
  mat.normalMap=manny.voidDetail;mat.normalScale.set(.44,.44)
  mat.roughness=.92;mat.metalness=.42;mat.side=T.DoubleSide
 }else if(ice){
  mat.map=manny.iceArmor;mat.vertexColors=false
  mat.roughnessMap=mat.metalnessMap=manny.iceMetal
  mat.normalMap=manny.iceDetail;mat.normalScale.set(.55,.55)
  mat.roughness=.94;mat.metalness=.36
 }else if(chusa){
  mat.map=manny.chusaArmor;mat.vertexColors=false
  mat.roughnessMap=mat.metalnessMap=manny.chusaMetal
  mat.normalMap=manny.chusaDetail;mat.normalScale.set(.55,.55)
  mat.roughness=.95;mat.metalness=.85
  mat.side=T.DoubleSide
 }else if(jade){
  mat.map=manny.jadeArmor;mat.vertexColors=false
  mat.roughnessMap=mat.metalnessMap=manny.jadeMetal
  mat.normalMap=manny.jadeDetail;mat.normalScale.set(.55,.55)
  mat.roughness=.95;mat.metalness=.85
  mat.side=T.DoubleSide
 }else if(main&&manny.armor){
  mat.map=manny.armor;mat.vertexColors=false;mat.roughnessMap=mat.metalnessMap=manny.metal
  mat.normalMap=manny.detail;mat.normalScale.set(.16,.16);mat.roughness=1;mat.metalness=0
  const isOriginal=!hero||hero.id==='main'
  mat.customProgramCacheKey=()=>'hero-main-'+(hero?.id||'main')
  mat.onBeforeCompile=shader=>{
   if(tintVec)shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.rgb *= '+tintVec+';')
   if(isOriginal)originalTwilight(shader)
   else twilight(shader)
  }
  mat.side=T.DoubleSide
 }else if(manny.texture){
  mat.map=manny.texture;mat.vertexColors=false;mat.roughnessMap=manny.surface;mat.metalnessMap=manny.surface;mat.roughness=1;mat.metalness=1
  const glow=new T.Color(hero?.glow||'#17c8ff')
  const glowVec='vec3('+(glow.r*2.1).toFixed(3)+','+(glow.g*2.1).toFixed(3)+','+(glow.b*2.1).toFixed(3)+')'
  mat.customProgramCacheKey=()=>'hero-manny-'+(hero?.id||'manny')
  mat.onBeforeCompile=shader=>{
   if(tintVec)shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.rgb *= '+tintVec+';')
   shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance += '+glowVec+'*texture2D(roughnessMap,vRoughnessMapUv).r;')
  }
 }
 // In the model viewer the studio lights show the original material.
 if(prop&&(bachkim||violet||ice||chusa||jade)){
  mat.onBeforeCompile=heroCel
  mat.customProgramCacheKey=()=>'halite-hero-cel'
 }
 const mesh=new T.Mesh(g,mat);mesh.rotation.x=-Math.PI/2
 mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false
 body.add(mesh)
 const outline=ink(mesh,mobile?1.25:1.75)
 body.add(outline)
 if(prop){prop.name='HALITE';body.add(prop)}
 return {main,hero,root,body,mesh,outline,prop,rig,skeleton,nodes,byName,src,baseSkin,lod,head:byName.head,
  armMask:names.map((n,i)=>i>=names.indexOf("clavicle_l")&&i<names.indexOf("thigh_r")||n.startsWith("ik_hand")),
  matrices:new Float32Array(nodes.length*16),last:-1,upper:names.map((n,i)=>i>=1&&i<names.indexOf('thigh_r')||n.startsWith('ik_hand'))}
}
const q0=new Q(),q1=new Q(),v0=new V(),v1=new V(),mat=new M()
function readQ(q,arr,i){
 return q.set(arr[i]/32767,arr[i+1]/32767,arr[i+2]/32767,arr[i+3]/32767).normalize()
}
// Time-normalized, shortest-arc quaternion interpolation with left/right contact phase alignment.
function layer(m,key,t,weight=1,mask=false,loop=false,alignSpine=false){
 if(weight<=.00001)return
 const clip=manny.clips[key]
 const {q,frames,tracks,move,pos}=clip
 const u=t/clip.duration
 const f=(loop?u-Math.floor(u):clamp(u))*(frames-1)
 const a=Math.floor(f),b=Math.min(frames-1,a+1),w=f-a,B=m.nodes.length
 // Rebase the shot at spine_01. The moving pelvis stays on the locomotion
 // track, including the rotation authored into each directional take.
 const basis=alignSpine?m.byName.pelvis.quaternion.clone().invert().multiply(
  readQ(q0,q,a*B*4).slerp(readQ(q1,q,b*B*4),w)):null
 for(let i=0;i<B;i++){
  if(mask&&!(mask==='arms'?m.armMask[i]:m.upper[i]))continue
  const node=m.nodes[i]
  readQ(q0,q,(a*B+i)*4).slerp(readQ(q1,q,(b*B+i)*4),w)
  if(basis&&i===1)q0.premultiply(basis)
  node.quaternion.slerp(q0,weight)
  // MF animation has a different limb length. Preserve Manny's reference lengths.
  if(i===0||i>=B-9){
   const k=tracks.get(i)
   if(k==null)continue
   v0.fromArray(pos,(a*move.length+k)*3).lerp(v1.fromArray(pos,(b*move.length+k)*3),w)
   node.position.lerp(v0,weight)
  }
 }
}
// Authoring data stays untouched. The FBX export contains a duplicate end
// sample. Skip its zero-distance hold, keeping the time between keys at 1/fps.
function measureClip(key,c){
 if(!c.cycles)return
 const r=c.root,span=c.frames-1,dist=new Float64Array(c.frames)
 for(let i=1;i<=span;i++){
  const j=i*7
  dist[i]=dist[i-1]+Math.hypot(r[j]-r[j-7],r[j+1]-r[j-6])
 }
 let end=span
 while(end>1&&dist[end]-dist[end-1]<1e-5)end--
 const speed=dist[end]*c.fps/end
 // One diagonal is exported at twice the distance of its two neighbors.
 if(key==='MF_Rifle_Jog_Fwd_Right'&&speed>10)for(let i=0;i<=span;i++)dist[i]*=.5
 c.path=dist;c.end=end;c.hz=c.cycles*c.fps/end
 c.offset=c.peak-(key.includes('_Walk_')?.47:.5)
}
function clipTime(c,phase){
 const cycle=(phase+c.offset)/c.cycles
 return (cycle-Math.floor(cycle))*c.end/c.fps
}
function distanceAt(c,phase){
 const cycle=(phase+c.offset)/c.cycles,loops=Math.floor(cycle)
 const f=(cycle-loops)*c.end,i=Math.min(c.end-1,Math.floor(f))
 return loops*c.path[c.end]+c.path[i]+(f-i)*(c.path[i+1]-c.path[i])
}
function idleClip(style){
 return style==='Unarmed'?'MM_Idle':style==='Pistol'?'MF_Pistol_Idle_ADS1':'MF_Rifle_Idle_ADS'
}
// A short history of blend weights crossfades switches, never filters bones.
// Once a direction has settled its source contributes exactly 100%.
export function planMotion(s,input,dt,strength,free,sprint){
 if(!manny.rig)return null
 const walk=input.walk||input.crouch||strength<.61
 const turn=free?0:Math.atan2(input.x,input.z)-(input.yaw??s.lower)
 const index=(((turn/rad)%8+8)%8),i=Math.floor(index),k=index-i
 const prefix='MF_'+s.style+(walk?'_Walk_':'_Jog_')
 const a=prefix+directions[i],b=prefix+directions[(i+1)%8]
 const ca=manny.clips[a],cb=manny.clips[b]
 // Match the shorter crouched stride to the existing movement speed.
 const metres=c=>c.path[c.end]/c.cycles
 const lowRate=2.18/(.68*((1-k)*metres(ca)+k*metres(cb)))
 const rate=walk?Math.min(1,strength/.46):sprint?1.13:strength
 const step=dt*(input.crouch?lowRate:rate*((1-k)*ca.hz+k*cb.hz))
 const velocity=c=>(distanceAt(c,s.phase+step)-distanceAt(c,s.phase))/dt
 const target=(1-k)*velocity(ca)+k*velocity(cb)
 const active=strength>.04&&!s.blocked
 const clips=active?[[a,1-k],[b,k]]:[[input.crouch?'MM_Idle':idleClip(s.style),1]]
 const history=s.history??=[{clips:[[idleClip(s.style),1]],duration:1}]
 // Walk and crouch share source clips. Keep their carry weights distinct
 // throughout the blend, so tapping Shift never drops the prop.
 const carrying=active&&!input.crouch&&!input.aim&&!input.fire&&!s.aimHold&&!s.death&&
  !s.inDash&&!s.inSlide
 const variant=carrying&&s.style==='Rifle'&&s.runPose>=3?s.runPose:0
 // The default slot also uses carry weight for prop visibility. Keep it
 // present under the aim overlay, just as for jogging, until motion stops.
 const walkStyle=active&&walk&&!input.crouch&&(carrying||s.style==='Unarmed')?s.style:null
 history.unshift({clips,duration:dt,variant,walkStyle})
 let age=0,walkCarry=0,pistolWalk=0
 const weights=new Map(),runs=new Map()
 for(let j=0;j<history.length;j++){
  const r=history[j],next=age+r.duration/.145
  const w=smooth(next)-smooth(age)
  for(const [key,v] of r.clips)if(v*w>1e-8)weights.set(key,(weights.get(key)||0)+v*w)
  if(r.walkStyle==='Pistol')pistolWalk+=w
  else if(r.walkStyle)walkCarry+=w
  if(r.variant)runs.set(r.variant,(runs.get(r.variant)||0)+w)
  age=next
  if(age>=1){history.length=j+1;break}
 }
 s.layers=weights;s.runBlend=runs;s.walkCarry=walkCarry;s.pistolWalk=pistolWalk
 if(active)s.cadence=step/dt
 return {speed:input.crouch?2.18:sprint?6.65:target,walk,step:active?step:dt*(s.cadence||0)}
}
const point=b=>new V().setFromMatrixPosition(b.matrixWorld)
function align(b,child,target){
 const from=point(b)
 const turn=new Q().setFromUnitVectors(point(child).sub(from).normalize(),target.clone().sub(from).normalize())
 const p=b.parent.getWorldQuaternion(new Q())
 b.quaternion.premultiply(p.clone().invert().multiply(turn).multiply(p));b.updateMatrixWorld(true)
}
function legIK(m,leg,target,duck){
 const thigh=m.byName['thigh_'+leg],calf=m.byName['calf_'+leg],foot=m.byName['foot_'+leg]
 const ankle=foot.getWorldQuaternion(new Q()),hip=point(thigh)
 const A=calf.position.length(),B=foot.position.length()
 const offset=target.clone().sub(hip),d=Math.max(.09,Math.min(A+B-.002,offset.length()))
 const line=offset.normalize(),s=(d*d+A*A-B*B)/(2*d)
 const pole=point(calf).sub(hip).normalize().lerp(new V((leg==='l'?1:-1)*(.14+.30*duck),-1,0),.66+.21*duck)
 pole.addScaledVector(line,-pole.dot(line)).normalize()
 const knee=hip.clone().addScaledVector(line,s).addScaledVector(pole,Math.sqrt(Math.max(0,A*A-s*s)))
 align(thigh,calf,knee);align(calf,foot,hip.addScaledVector(line,d))
 foot.quaternion.copy(calf.getWorldQuaternion(new Q()).invert().multiply(ankle));foot.updateMatrixWorld(true)
}
// Distribute the forward fold around the rig's lateral axis. A local X
// rotation would roll several of Manny's differently oriented joints.
function pitchJoint(b,angle){
 const p=b.parent.getWorldQuaternion(new Q())
 const turn=new Q().setFromAxisAngle(new V(1,0,0),angle)
 b.quaternion.premultiply(p.clone().invert().multiply(turn).multiply(p))
 b.updateMatrixWorld(true)
}
function lowPose(m,s,weight){
 const b=m.byName,slide=s.slide*weight,duck=s.crouch*weight*(1-s.slide)
 if(duck+slide<.0001)return
 const feet=[point(b.foot_l),point(b.foot_r)]
 const still=1-s.gait,breath=s.breath*still
 // Transfer the weight back first. Leave both animated ankles in rig space.
 const hips=b.pelvis.position
 // Different takes have different hip heights. Keep their small vertical
 // accents, without dipping twice on the already low Rifle walk.
 const low=.59+.044*s.gait+.006*breath+.36*(hips.z-.94)
 hips.z+=(low-hips.z)*duck-.34*slide
 b.pelvis.position.y+=(.042+.092*still)*duck
 b.pelvis.position.x+=(.016*still+.012*s.gait*Math.sin(2*Math.PI*s.phase))*duck
 m.rig.updateMatrixWorld(true)
 if(duck>.0001){
  const fold=duck*(.43+.025*s.gait+.009*breath)
  pitchJoint(b.spine_01,.52*fold)
  pitchJoint(b.spine_02,.35*fold)
  pitchJoint(b.spine_03,.22*fold)
  pitchJoint(b.spine_04,-.09*fold)
  // Move shoulders with the trunk, leaving the recorded arm line level.
  for(const side of ['l','r'])pitchJoint(b['clavicle_'+side],-fold)
  pitchJoint(b.neck_01,-.60*fold)
  pitchJoint(b.head,-.32*fold)
 }
 for(const [i,id] of ['l','r'].entries()){
  const dst=feet[i],side=i?-1:1
  const stride=duck*s.gait
  dst.y+=(-.32*dst.y+.03)*stride
  dst.x+=(-.32*dst.x+side*.062)*stride
  dst.z-=Math.max(0,dst.z-.12)*.22*stride
  dst.x+=(side*.202-dst.x)*duck*still
  dst.y+=((i?.236:-.189)-dst.y)*duck*still
  dst.lerp(new V(side*.14,side*(s.lead||1)*.47,.09),slide)
  legIK(m,id,dst,duck)
  // A short step needs less toe lift at heel contact. Preserve the push-off.
  if(stride>.001){
   const foot=b['foot_'+id],toe=point(b['ball_'+id]).sub(point(foot))
   const lift=Math.max(0,Math.atan2(toe.z,Math.hypot(toe.x,toe.y))+.47)
   pitchJoint(foot,.58*stride*lift)
  }
 }
}
const states=new WeakMap()
function controller(a){
 const m=makeManny(2,new T.Group())
 m.motion=a.motion
 states.set(a,m)
 return m
}
function basePose(m,s,t){
 let sum=0,ground=0,dominant=0
 m.pistolCarry=s.pistolWalk||0
 for(const [key,w] of s.layers||[[idleClip(s.style),1]]){
  const c=manny.clips[key],time=c.cycles?clipTime(c,s.phase):t
  sum+=w
  if(key.startsWith("MF_Pistol_Jog_"))m.pistolCarry+=w
  layer(m,key,time,w/sum,false,true)
  if(w>dominant){s.source=key;s.sourceTime=time;dominant=w}
  // Constant bind-height compensation per gait preserves airborne frames.
  ground+=w*(c.cycles?(key.includes('_Walk_')?-.013:-.017):.006)
 }
 m.ground=ground
}
function footfalls(m,a,dt,emit){
 const s=a.motion,cs=Math.cos(m.root.rotation.y),sn=Math.sin(m.root.rotation.y)
 for(const f of s.feet){
  const toe=m.byName[f.side===1?'ball_l':'ball_r'].matrixWorld.elements
  const x=a.x+cs*toe[12]-sn*toe[13],z=a.z-sn*toe[12]-cs*toe[13]
  const height=toe[14]+m.ground
  f.age+=dt
  const hit=!f.ground&&height<.047
  f.ground=height<(f.ground?.071:.047)||s.speed<.1
  f.x=x;f.z=z;f.y=height;f.yaw=m.root.rotation.y
  if(hit&&emit&&f.age>.21&&s.speed>.6&&!s.inSlide&&s.dashAge>.4&&!s.death){
   f.age=0;emit(f)
  }
 }
}
// Borrow the original carry take only on the two clavicle branches. The
// base pose still owns the spine, neck, pelvis and all locomotion timing.
function carryArms(m,s){
 // Pistol walk clips have a raised pose. Sample only the relaxed arm
 // branches at the foot phase of the original directional walk.
 if(s.pistolWalk>0){
  const key='MF_Pistol_Jog_Fwd'
  layer(m,key,clipTime(manny.clips[key],s.phase),clamp(s.pistolWalk),'arms')
 }
 let weight=s.walkCarry||0
 for(const [key,w] of s.layers||[]){
  if(key.startsWith('MF_Rifle_Jog_')||key.startsWith('MF_Unarmed_Jog_'))weight+=w
 }
 m.carry=clamp(weight)
 if(weight<.00001)return
 const key='MF_Rifle_Jog_Fwd',clip=manny.clips[key]
 // Lock to the same support phase, regardless of direction or playback rate.
 layer(m,key,clipTime(clip,s.phase),m.carry,'arms')
}
// Local poses are defined in the animated shoulder frame (FBX Z up).
// Each variation has its own silhouette, elbow arc and amount of follow-through.
// The recording still supplies torso rotation, cadence and finger curls.
const poses={
 3:{center:[-.024,-.283,.135],axis:[.36,-.46,-.82],span:.235,elbow:.43,sway:.023,lag:.18},
 4:{center:[.026,-.306,-.034],axis:[.89,-.44,-.08],span:.411,elbow:.63,sway:.016,lag:.64},
 5:{center:[.012,-.300,.103],axis:[.70,-.26,.66],span:.361,elbow:.49,sway:.011,lag:.39},
 6:{center:[-.027,-.312,-.018],axis:[.31,-.91,-.29],span:.346,elbow:.78,sway:.009,lag:.96}
}
function palmPoint(b,id){
 return point(b['middle_01_'+id]).lerp(point(b['thumb_03_'+id]),.36)
}
// Keep bone lengths fixed. Solve the elbow on the bend plane of the take
// and transport the wrist orientation with the two animated palm markers.
function poseArm(b,id,pos,rotation,pole){
 const upper=b['upperarm_'+id],lower=b['lowerarm_'+id],hand=b['hand_'+id]
 const start=point(upper),delta=pos.sub(start)
 const A=lower.position.length(),B=hand.position.length()
 const d=Math.max(.09,Math.min(delta.length(),A+B-.008)),dir=delta.normalize()
 const h=(A*A-B*B+d*d)/(2*d)
 const bend=point(lower).sub(start).normalize().lerp(pole,.72)
 bend.addScaledVector(dir,-bend.dot(dir)).normalize()
 const p=start.clone().addScaledVector(dir,h).addScaledVector(bend,Math.sqrt(Math.max(0,A*A-h*h)))
 align(upper,lower,p)
 align(lower,hand,start.addScaledVector(dir,d))
 hand.quaternion.copy(lower.getWorldQuaternion(new Q()).invert().multiply(rotation))
 hand.updateMatrixWorld(true)
}
function variantArms(m,s){
 m.variant=0
 if(!s.runBlend||m.carry<.00001||s.death||s.inSlide||s.inDash)return
 const b=m.byName,center=new V(),axis=new V()
 let width=0,elbow=0,sum=0
 for(const [key,w] of s.runBlend){
  const p=poses[key]
  if(!p||w<.00001)continue
  const sway=p.sway*(1-.55*s.walkCarry)
  const k=s.phase*2*Math.PI-p.lag,drift=sway*Math.sin(k)
  const v=new V().fromArray(p.center)
  v.x+=drift;v.z+=sway*.80*Math.cos(2*k);v.y+=sway*.42*Math.sin(k+.45)
  center.addScaledVector(v,w)
  const u=new V().fromArray(p.axis)
  u.z+=drift*3.5;u.y+=sway*2.3*Math.cos(k)
  axis.addScaledVector(u.normalize(),w)
  width+=p.span*w;elbow+=p.elbow*w;sum+=w
 }
 if(sum<.00001)return
 m.rig.updateMatrixWorld(true)
 const r=point(b.upperarm_r),l=point(b.upperarm_l),across=l.clone().sub(r)
 // A fraction of shoulder sway is enough. Keeping the rest in the clip
 // avoids over-rotating the wrists in the lateral jog takes.
 const yaw=.82*Math.atan2(across.y,across.x),up=new V(0,0,1)
 const origin=r.lerp(l,.5);origin.z=point(b.spine_04).z
 center.multiplyScalar(1/sum).applyAxisAngle(up,yaw).add(origin)
 axis.normalize().applyAxisAngle(up,yaw)
 const pr=palmPoint(b,'r'),pl=palmPoint(b,'l')
 const turn=new Q().setFromUnitVectors(pl.clone().sub(pr).normalize(),axis)
 const w=m.variant=clamp(sum)*m.carry
 const change=new Q().slerp(turn,w)
 for(const [id,side,palm] of [['r',-1,pr],['l',1,pl]]){
  const hand=b['hand_'+id],wrist=point(hand)
  const dst=center.clone().addScaledVector(axis,.5*side*width/sum)
  const pos=palm.clone().lerp(dst,w).add(wrist.clone().sub(palm).applyQuaternion(change))
  const rotation=change.clone().multiply(hand.getWorldQuaternion(new Q()))
  const pole=new V(side*elbow/sum,.28,-.86).normalize().applyAxisAngle(up,yaw)
  const joints=[b['upperarm_'+id],b['lowerarm_'+id],hand]
  const start=joints.map(n=>n.quaternion.clone())
  poseArm(b,id,pos,rotation,pole)
  const fade=smooth(w/.5)
  if(fade<1)joints.forEach((n,i)=>n.quaternion.slerp(start[i],1-fade))
  joints[0].updateMatrixWorld(true)
 }
}
function carryTransform(m,weight,variant){
 if(weight<.00001)return
 const b=m.byName
 // Use the two palms to fit the rigid prop. Convert FBX Z-up into model Y-up.
 const palm=id=>{
  const p=palmPoint(b,id)
  return new V(p.x,p.z,-p.y)
 }
 const r=palm('r'),l=palm('l'),axis=l.clone().sub(r).normalize()
 axis.y-=.22*(1-variant);axis.normalize()
 const center=r.lerp(l,.23+.14*variant)
 center.y+=.036-.024*variant
 center.z-=.016-.009*variant
 const right=new V(0,1,0).cross(axis).normalize()
 const up=axis.clone().cross(right)
 const q=new Q().setFromRotationMatrix(new M().makeBasis(right,up,axis))
 m.prop.position.lerp(center,weight)
 m.prop.quaternion.slerp(q,weight)
}
export function advanceManny(a,t,dt,emit){
 if(!manny.rig)return
 const m=states.get(a)?.motion===a.motion?states.get(a):controller(a)
 const s=a.motion,b=m.byName,carry=s.style==='Unarmed'?'Rifle':s.style
 basePose(m,s,t)
 carryArms(m,s)
 variantArms(m,s)
 const dash=clamp(s.dashAge/.395),roll=smooth(dash*6)*(1-smooth((dash-.61)*2.57))
 // Crossfade the previous take for the first two frames on a repeat
 // shot. The firing mask excludes pelvis, legs, and both foot IK tracks.
 const fire='MM_'+carry+'_Fire'
 // The crouched silhouette keeps the original high upper-body pose,
 // independently of input. Only actual shots play the firing animation.
 const hold=Math.max(smooth((s.aim-.015)/.985),s.crouch*(1-s.slide)),shot=smooth((.43-s.fireAge)/.19)
 if(hold>.00001){
  const repeat=s.previousFireAge<.42,weight=s.calm?.36:1
  const incoming=smooth(s.fireAge/.062)
  if(s.calm||shot<1||!repeat)layer(m,idleClip(carry),t,hold,true,true,true)
  if(repeat&&incoming<1)layer(m,fire,s.previousFireAge+s.fireAge,hold*weight,true,false,true)
  layer(m,fire,s.fireAge,shot*hold*incoming*weight,true,false,true)
 }
 layer(m,'MM_HitReact_Front_Lgt_01',s.hitAge,.57*(1-smooth(s.hitAge/.36)),true)
 layer(m,'MM_Attack_01',s.pulseAge*1.8,.85*smooth(s.pulseAge/.06)*(1-smooth((s.pulseAge-.22)/.29)),true)
 layer(m,'MM_Dash',dash,roll)
 if(s.death>0)layer(m,'MM_Death_Front_01',s.death,smooth(s.death/.13))
 m.root.rotation.y=s.lower+roll*Math.atan2(Math.sin(s.dashYaw-s.lower),Math.cos(s.dashYaw-s.lower))
 m.rig.updateMatrixWorld(true)
 lowPose(m,s,(1-roll)*(1-smooth(s.death/.13)))
 // Rotate only the upper layer during quick changes of cursor direction.
 // Feet and hip rotation remain on the original locomotion track.
 if(s.aim>.015&&!s.death&&roll<1){
  const yaw=Math.atan2(Math.sin(a.yaw-s.lower),Math.cos(a.yaw-s.lower))
  const parent=b.pelvis.getWorldQuaternion(new Q())
  const turn=new Q().setFromAxisAngle(new V(0,0,1),yaw*smooth((s.aim-.015)/.985)*(1-roll))
  b.spine_01.quaternion.premultiply(parent.clone().invert().multiply(turn).multiply(parent))
  b.spine_01.updateMatrixWorld(true)
 }
 m.time=t;m.roll=roll
 if(manny.active)advanceCape(m,t)
 // Compute the attachment once per simulation tick, even between renders.
 attach(m,a)
 const tip=new V().fromArray(loadout(s).tip).multiply(m.prop.scale)
 tip.applyQuaternion(m.prop.quaternion).add(m.prop.position)
 tip.y+=m.ground
 tip.applyQuaternion(m.root.quaternion).multiplyScalar(a.s)
 m.tipCorrection=0
 a.tip=tip.add(new V(a.x,0,a.z))
 footfalls(m,a,dt,emit)
}
// One palm-local attachment follows the animated hand across both gaits.
const rigToModel=new Q().setFromAxisAngle(new V(1,0,0),-Math.PI/2)
const pistolBasis=new Q().setFromRotationMatrix(new M().makeBasis(
 new V(0,-1,0),new V(0,0,1),new V(-1,0,0)))
const pistolOffset=new V(.026,.043,.068)
function pistolCarrySocket(m,weight){
 if(weight<.00001)return
 const b=m.byName
 const orientation=b.hand_r.getWorldQuaternion(q0).premultiply(rigToModel).multiply(pistolBasis)
 const target=palmPoint(b,'r').applyQuaternion(rigToModel)
 target.add(v0.copy(pistolOffset).applyQuaternion(orientation))
 m.prop.position.lerp(target,weight)
 m.prop.quaternion.slerp(orientation,weight)
}
// Local grip landmarks in metres on the six props (right and left middle knuckles).
// Apply only to the rendered gloves. The simulation still owns aim and muzzle placement.
const weaponGrips=[null,
 [[-.002,-.079,-.062],[.022,-.092,-.05]],
 [[-.004,-.071,-.149],[-.029,-.041,.295]],
 [[-.004,-.073,-.121],[-.028,-.054,.21]],
 [[-.004,-.072,-.146],[-.04,-.074,.281]],
 [[-.004,-.069,-.158],[-.026,-.035,.29]],
 [[-.004,-.073,-.153],[-.039,-.071,.349]]
]
function fitGloves(m,s){
 const prop=m.prop,grips=weaponGrips[prop.userData.slot]
 if(!grips||!prop.visible||s.death||s.inSlide||s.inDash)return
 const ready=smooth((s.pulseAge-.3)/.25)*smooth((prop.scale.x-.7)/.3)
 if(ready<.001)return
 const b=m.byName
 // A holstered or lowered pistol leaves the support hand free to swing.
 const twoHands=s.style==='Pistol'?smooth(Math.max(s.aim,s.crouch,s.layers?.get('MF_Pistol_Idle_ADS1')||0)):1
 for(const [i,id] of ['r','l'].entries()){
  const w=i?ready*twoHands:ready
  if(w<.001)continue
  const hand=b['hand_'+id],joint=b['middle_02_'+id]
  const target=new V().fromArray(grips[i]).applyQuaternion(prop.quaternion).add(prop.position)
  const shift=new V(target.x,-target.z,target.y).sub(point(joint)).clampLength(0,.145)
  const pole=point(b['lowerarm_'+id]).sub(point(b['upperarm_'+id])).normalize()
  poseArm(b,id,point(hand).addScaledVector(shift,w),hand.getWorldQuaternion(new Q()),pole)
 }
}
function gameplay(m,a,t){
 let state=states.get(a)
 if(!state||state.motion!==a.motion||state.time!==t){
  advanceManny(a,t,1/120);state=states.get(a)
 }
 m.root.rotation.y=state.root.rotation.y
 for(let i=0;i<m.nodes.length;i++){
  m.nodes[i].position.copy(state.nodes[i].position)
  m.nodes[i].quaternion.copy(state.nodes[i].quaternion)
 }
 m.rig.updateMatrixWorld(true)
 if(m.prop){
  m.prop.equip?.(state.prop.userData.slot)
  m.prop.position.copy(state.prop.position)
  m.prop.quaternion.copy(state.prop.quaternion)
  m.prop.scale.copy(state.prop.scale)
  m.prop.visible=state.prop.visible
  if(m.baseSkin===manny.bangThanh||m.baseSkin===manny.tuTinh)fitGloves(m,a.motion)
 }
}
function attach(m,a){
 const b=m.byName,s=a.motion,aim=Math.max(s.aim,s.crouch*(1-s.slide)),ready=s.style==='Unarmed'?Math.max(aim,smooth((m.carry-.44)/.56)):1,carry=s.style==='Unarmed'?'Rifle':s.style,roll=m.roll
 if(m.prop){
  m.prop.userData.slot=loadout(s).id
  const hand=point(b.hand_r),other=point(b.hand_l),dir=other.sub(hand)
  const axis=new V(dir.x,dir.z,-dir.y).normalize()
  axis.lerp(new V(0,0,1),carry==='Pistol'?1:.34+.45*aim).normalize()
  m.prop.position.set(hand.x,hand.z+.084,-hand.y)
  m.prop.position.addScaledVector(axis,.17-(s.calm?.009:.035)*a.kick)
  // Keep the stock clear of Tử Tinh's raised breastplate. The muzzle follows this socket.
  if(manny.hero?.model==='tutinh'&&manny.tuTinh&&carry==='Rifle')m.prop.position.addScaledVector(axis,.056)
  m.prop.quaternion.setFromUnitVectors(new V(0,0,1),axis)
  const relax=1-Math.max(smooth((aim-.015)/.985),roll,smooth(s.death/.13),1-smooth(s.pulseAge/.5))
  carryTransform(m,m.carry*relax,m.variant)
  if(carry==='Pistol')pistolCarrySocket(m,clamp(m.pistolCarry)*relax*(1-s.slide))
  m.prop.scale.setScalar(smooth(Math.max(s.styleAge/.2,s.aim))*smooth(ready)*(1-roll)*(1-smooth(s.death/.25)))
  m.prop.visible=m.prop.scale.x>.01
 }
}
// Portrait poses in the rig's Z-up space (metres). Only the studio uses this layer.
// The first frame supplies the finger and twist rest transforms, never a looping game clip.
const studioStances={
 // shoulder turn, gaze, weight shift, left ankle, right ankle
 bachkim: [.14,.24,-.034,[.235,-.14],[-.207,.104]],
 bangthanh:[.55,.39,-.045,[.204,-.15],[-.136,.157]],
 chusa:[-.08,.38,.048,[.195,-.17],[-.249,.102]],
 ngocbich:[.66,-.11,.062,[.153,-.07],[-.223,.128]],
 tutinh:[.08,-.12,.039,[.217,-.102],[-.232,.166]]
}
const upAxis=new V(0,0,1)
function jointTurn(b,axis,angle){
 const local=axis.clone().applyQuaternion(b.parent.getWorldQuaternion(new Q()).invert())
 b.quaternion.premultiply(new Q().setFromAxisAngle(local,angle))
 b.updateMatrixWorld(true)
}
function portraitArm(b,side,wrist,pole,grip=0,palmUp=false){
 const bone=name=>b[name+'_'+side]
 const upper=bone('upperarm'),lower=bone('lowerarm'),hand=bone('hand')
 const start=point(upper),line=wrist.clone().sub(start)
 const a=lower.position.length(),c=hand.position.length()
 const d=Math.min(a+c-.002,line.length()),along=(d*d+a*a-c*c)/(2*d)
 line.normalize()
 pole.addScaledVector(line,-line.dot(pole)).normalize()
 const elbow=start.clone().addScaledVector(line,along).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-along*along)))
 align(upper,lower,elbow)
 align(lower,hand,start.addScaledVector(line,d))
 const dir=point(hand).sub(point(lower)).normalize()
 const fingers=point(bone('middle_01')).sub(point(hand)).normalize()
 const knuckles=point(bone('index_01')).sub(point(bone('pinky_01'))).normalize()
 const palm=fingers.clone().cross(knuckles).normalize().multiplyScalar(side==='l'?1:-1)
 if(palmUp){
  // Supination travels through the forearm. Leave the elbow armour aligned with the upper arm.
  const transverse=palm.addScaledVector(dir,-palm.dot(dir)).normalize()
  const roll=Math.atan2(dir.dot(transverse.clone().cross(upAxis)),transverse.dot(upAxis))
  jointTurn(lower,dir,roll*.36)
  jointTurn(hand,dir,roll*.64)
  jointTurn(bone('lowerarm_twist_01'),dir,.26*roll)
  jointTurn(bone('lowerarm_twist_02'),dir,.49*roll)
  const aim=dir.clone();aim.z=-.08;aim.normalize()
  align(hand,bone('middle_01'),point(hand).add(aim))
 }else if(grip){
  const bend=fingers.cross(palm).normalize()
  for(const digit of ['index','middle','ring','pinky']){
   jointTurn(bone(digit+'_01'),bend,grip*.83)
   jointTurn(bone(digit+'_02'),bend,grip*.74)
   jointTurn(bone(digit+'_03'),bend,grip*.39)
  }
 }
}
function portraitPose(m,t){
 const b=m.byName,id=m.hero.model
 const [chest,gaze,weight,left,right]=studioStances[id]||studioStances.bachkim
 layer(m,'MM_Idle',0,1,false,false)
 const breathe=Math.sin(1.56*t),sway=Math.sin(.78*t+.52)
 const lift=.5-.5*Math.cos(1.56*t)
 b.pelvis.position.set(weight+.006*sway,.015,.917+.004*breathe)
 m.rig.updateMatrixWorld(true)
 for(const [side,xy] of [['l',left],['r',right]]){
  legIK(m,side,new V(...xy,side==='l'?.085:.081),0)
  jointTurn(b['foot_'+side],upAxis,side==='l'?.29:.18)
 }
 jointTurn(b.spine_01,upAxis,chest*.46)
 jointTurn(b.spine_03,upAxis,chest*.54+.022*sway)
 pitchJoint(b.spine_02,-.077-.018*breathe)
 pitchJoint(b.spine_04,-.035-.012*breathe)
 jointTurn(b.neck_01,upAxis,gaze-chest+.066*Math.sin(.78*t-.5))
 pitchJoint(b.head,.044+.024*lift)
 const restL=()=>portraitArm(b,'l',new V(.32,-.145,.944+.007*breathe),new V(.45,1,-.2),.39)
 const restR=()=>portraitArm(b,'r',new V(-.316,-.073,.935+.007*breathe),new V(-.65,1,-.2),.55)
 const hipL=()=>portraitArm(b,'l',new V(.233,-.113,1.029+.008*breathe),new V(1,.52,-.28),.2)
 switch(id){
  case 'bangthanh':
   // Raise an ice shard, then let the wrist settle back into its rest.
   restR()
   portraitArm(b,'l',new V(.43+.019*sway,-.275,1.237+.05*lift),new V(.5,.44,-1),0,true)
   break
  case 'chusa':
   // Sight the next shot with a two-finger gesture near the monocle.
   portraitArm(b,'l',new V(.173,-.234,1.52+.012*breathe),new V(1,-.6,-1),.21)
   align(b.hand_l,b.middle_01_l,point(b.head).add(new V(.083,-.118,.038)))
   restR()
   break
  case 'ngocbich':
   hipL()
   portraitArm(b,'r',new V(-.402,-.245,1.01+.035*lift),new V(-.92,.27,-1),0,true)
   break
  case 'tutinh':
   restL()
   portraitArm(b,'r',new V(-.464-.014*sway,-.221,1.322+.045*lift),new V(-.28,.65,-1),0,true)
   break
  default:
   // Gauntlet over the heart.
   restL()
   portraitArm(b,'r',new V(-.045,-.243,1.282+.012*breathe),new V(-.86,.17,-1),.65)
   align(b.hand_r,b.middle_01_r,point(b.spine_05).add(new V(.095,-.153,-.045)))
 }
}
export function poseManny(m,a,t){
 m.root.position.set(a.x,0,a.z);m.root.scale.setScalar(a.s);m.root.rotation.y=a.yaw
 if(a.motion)gameplay(m,a,t)
 else{
  if(a.studioIdle)portraitPose(m,t)
  else layer(m,a.clip||'MM_Idle',t,1,false,true)
  if(m.prop)m.prop.visible=false
 }
 m.rig.updateMatrixWorld(true)
 const palette=m.matrices
 for(let i=0;i<m.nodes.length;i++)mat.multiplyMatrices(m.nodes[i].matrixWorld,m.skeleton.boneInverses[i+1]).toArray(palette,16*i)
 const g=m.mesh.geometry,{p,normal,ids,w,N,cape}=m.src
 const P=g.attributes.position.array,D=g.attributes.normal.array
 let floor=5
 for(let i=0,j=0;i<N;i++,j+=3){
  const x=p[j],y=p[j+1],z=p[j+2],u=normal[j],v=normal[j+1],r=normal[j+2]
  let X=0,Y=0,Z=0,U=0,V=0,W=0
  for(let l=i*8,end=l+8;l<end&&w[l];l++){
   const k=ids[l]*16,h=w[l],a=palette[k],b=palette[k+1],c=palette[k+2],d=palette[k+4],e=palette[k+5],f=palette[k+6],q=palette[k+8],s=palette[k+9],t=palette[k+10]
   X+=h*(a*x+d*y+q*z+palette[k+12]);Y+=h*(b*x+e*y+s*z+palette[k+13]);Z+=h*(c*x+f*y+t*z+palette[k+14])
   U+=h*(a*u+d*v+q*r);V+=h*(b*u+e*v+s*r);W+=h*(c*u+f*v+t*r)
  }
  P[j]=X;P[j+1]=Y;P[j+2]=Z;D[j]=U;D[j+1]=V;D[j+2]=W
  if(!cape||!cape[i])floor=Math.min(floor,Z)
 }
 const lift=-floor
 const state=a.motion&&states.get(a)
 const gallery=manny.clips[a.clip]
 if(state)m.body.position.y=Math.max(lift,state.ground+(-.085-state.ground)*Math.max(state.roll,smooth(a.motion.death/.18)))
 else m.body.position.y=gallery?.cycles?Math.max(lift,a.clip.includes('_Walk_')?-.013:-.017):lift
 if(cape){
  const owner=state||m
  if(!state||!owner.drape)advanceCape(owner,t,a.clip)
  drape(m,owner.drape,a.motion?.death||0)
 }
 if(state&&a.tip){
  // Share the final LOD-specific floor correction with screen-space FX.
  const correction=(m.body.position.y-state.ground)*a.s
  a.tip.y+=correction-(state.tipCorrection||0)
  state.tipCorrection=correction
 }
 g.attributes.position.needsUpdate=g.attributes.normal.needsUpdate=true
 m.mesh.material.emissive.setRGB(1,.26,.11).multiplyScalar(Math.max(0,a.flash)*8)
}
