import {compact,mapUrl,mobile} from './mobile.js'
import {twilight,scorpionPaint} from './twilight.js'
import * as T from './assets/three.module.min.js'
import {poseVariant} from './variants.js'
import {rigBoss,animateBoss} from './boss.js'
const models={}, {sin,cos,abs,max}=Math
const sat=v=>Math.min(1,max(0,v)),ease=v=>sat(v)**2*(3-2*sat(v))
export function installCreep(id,buf,images={}){
 const [count,size]=new Uint32Array(buf,0,2)
 if(8+count*20+size*2!==buf.byteLength)throw Error(id)
 const parts=new Int16Array(buf,8,count*8),meta=new Uint8Array(buf,8+count*16,4*count)
 const index=Uint32Array.from(new Uint16Array(buf,8+count*20,size))
 const p=new Float32Array(count*3),n=p.slice(),color=p.slice(),uv=new Float32Array(count*2)
 const tag=new Uint8Array(count),weight=new Float32Array(count),offset=weight.slice()
 for(let i=0;i<count;i++){
  for(let j=0;j<3;j++){
   p[i*3+j]=parts[i*8+j]/8192
   n[i*3+j]=parts[i*8+j+3]/32767
   color[i*3+j]=(meta[4*i+j]/255)**2.2
  }
  uv[2*i]=parts[i*8+6]/16384;uv[2*i+1]=1-parts[i*8+7]/16384
  const x=p[3*i],y=p[3*i+1],z=p[3*i+2],k=tag[i]=meta[4*i+3]
  if(id==='hound'){
   weight[i]=k===4?ease(max((-z-.4)/.36,(y-.66)/.24)):k?ease((abs(x)-.278)/.156):0
   offset[i]=k===4?ease((y-.74)/.31):ease((.34-y)/.232)
  }else{
   weight[i]=ease((.745-y)/.74)
   offset[i]=Math.atan2(z,x)
  }
 }
 const maps={}
 for(const suffix of ['','Normal']){
  const img=images[id+suffix]
  if(!img)continue
  const t=maps[suffix]=new T.Texture(img)
  if(!suffix)t.colorSpace=T.SRGBColorSpace
  t.needsUpdate=true
 }
 models[id]={p,n,uv,color,index,weight,offset,tag,maps,id}
}
// Optional index-only detail levels. Both use the same vertex/UV data and
// pose atlas as the original mesh, so switching never resets an animation.
export function crowdIndices(buf,vertexCount){
 if(!buf||buf.byteLength<14||buf.byteLength%2)return []
 const a=new Uint16Array(buf),split=1+a[0]
 if(!a[0]||a[0]%3||split>=a.length||(a.length-split)%3)return []
 for(let i=1;i<a.length;i++)if(a[i]>=vertexCount)return []
 return [a.subarray(1,split),a.subarray(split)]
}
export async function loadCreeps(data){
 await Promise.all(['hound','spitter','boss','dragon','worm'].map(async id=>{
  const [file,lod,swarm]=await Promise.all([fetch('./assets/creeps/'+id+'.bin').then(r=>{if(!r.ok)throw Error(id);return r.arrayBuffer()}),
   (id==='hound'||id==='spitter')?
    fetch('./assets/creeps/'+id+'.lod.bin').then(r=>r.ok?r.arrayBuffer():null).catch(()=>null):null,
   mobile&&(id==='hound'||id==='spitter')?
    fetch('./assets/creeps/'+id+'.swarm.bin').then(r=>r.ok?r.arrayBuffer():null).catch(()=>null):null,
   ...['','Normal'].map(async suffix=>{
    const im=new Image();im.src=mapUrl('creeps/',id+suffix);await im.decode()
    data[id+suffix]=im
   })])
  installCreep(id,file,data)
  const m=models[id]
  m.levels=crowdIndices(lod,m.tag.length)
  if(m.levels.length===2&&swarm?.byteLength&&swarm.byteLength%6===0){
   const index=new Uint16Array(swarm)
   if(index.every(v=>v<m.tag.length))m.levels.push(index)
  }
 }))
}
export function makeCreep(id){
 const src=models[id]
 if(!src)return
 const {p,n,uv,color,index,maps}=src,g=new T.BufferGeometry()
 for(const [key,a] of Object.entries({position:p.slice(),normal:n.slice(),uv,color}))
  g.setAttribute(key,new T.BufferAttribute(a,key==='uv'?2:3))
 g.setIndex(new T.BufferAttribute(index,1));g.userData.dynamic=true
 const mat=new T.MeshLambertMaterial({side:T.DoubleSide})
 if(maps['']){
  mat.map=maps[''];mat.normalMap=maps.Normal
  const scorpion=id==='hound'
  mat.normalScale.setScalar(scorpion?.38:.24)
  mat.customProgramCacheKey=()=>scorpion?'painted-hound':'twilight-default'
  mat.onBeforeCompile=scorpion?scorpionPaint:twilight
 }else mat.vertexColors=true
 const mesh=new T.Mesh(g,mat),root=new T.Group(),body=new T.Group()
 root.name=id==='worm'?'ConSau_Boss':id==='dragon'?'RongBay_boss':id==='boss'?'Boss_Creep':id==='hound'?'Bocap_Creep':'Sua_Creep'
 mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true
 root.add(body);body.add(mesh)
 const model={root,body,mesh,creep:src}
 if(id==='boss')rigBoss(model)
 return model
}
export function poseCreep(m,a,t){
 const {root,body,mesh,creep}=m
 const {p,n,weight,offset,tag,id}=creep
 root.position.set(a.x,0,a.z);root.rotation.y=a.yaw;root.scale.setScalar(a.s)
 // Update translation every frame. Limit deformation frequency between attacks.
 if(compact&&id!=='boss'&&a.delay!==undefined&&!a.kick&&a.flash<=0&&a.wind<=0&&m.time!==undefined&&t>=m.time&&t-m.time<.032&&!m.hot)return
 m.hot=a.kick>0||a.flash>0||a.wind>0
 const phase=t+(m.start??=a.x*.31+a.z*.27)
 const dt=Math.min(.14,max(0,t-(m.time??t)))
 const run=m.run=(m.run??a.run)+(a.run-(m.run??a.run))*(1-Math.exp(-13*dt))
 const charge=a.wind>0?ease(1-a.wind/a.maxWind):0,hit=a.kick||0
 m.time=t
 if(id==='dragon'||id==='worm')return poseVariant(m,a,t,run,charge)
 if(m.bossRig)return animateBoss(m,a,t,run,charge)
 const {position,normal}=mesh.geometry.attributes,P=position.array,N=normal.array
 if(id==='hound'){
  const step=1.66*a.step,pace=sin(step),bob=.009*sin(phase*3.7)+.024*run*abs(pace)-.04*charge+.036*hit
  body.position.z=.18*hit-.064*charge
  const flex=.075*sin(phase*3.54)+.065*run*pace-.265*charge+.58*hit
  const sway=.145*sin(phase*2.44)+.065*run*sin(step-.85)
  const cf=cos(flex),sf=sin(flex),cs=cos(sway),ss=sin(sway)
  for(let i=0,j=0;i<tag.length;i++,j+=3){
   const x=p[j],y=p[j+1],z=p[j+2],k=tag[i],w=weight[i],f=offset[i],side=x>0?1:-1
   let X=x,Y=y+bob,Z=z,U=n[j],V=n[j+1],W=n[j+2]
   if(k===4){
    const h=y-.4,d=z+.61,H=cf*h-sf*d
    X+=w*(x*(cs-1)+ss*H)
    Y+=w*(cs*H-ss*x-h)
    Z+=w*(sf*h+cf*d-d+.056*f*hit)
    const A=cf*V-sf*W
    N[j]=U+w*(cs*U+ss*A-U);N[j+1]=V+w*(cs*A-ss*U-V);N[j+2]=W+w*(sf*V+cf*W-W)
   }else{
    N[j]=U;N[j+1]=V;N[j+2]=W
    if(k===1){
     const open=.022*sin(phase*2.57+side)+.095*charge-.088*hit
     X+=side*w*open
     Y+=w*(.036+.095*charge+.027*run*(1+side*pace))
     Z+=w*(.115*hit-.05*charge-.045*side*pace*run)
    }else if(k===2||k===3){
     const diagonal=side*(k===2?1:-1),swing=diagonal*pace
     Y+=w*f*(run*.107*max(0,swing)-bob)
     Z+=w*(.21+.79*f)*run*diagonal*.128*cos(step)
     X+=w*side*.028*run*max(0,swing)
    }
   }
   P[j]=X;P[j+1]=max(0,Y);P[j+2]=Z
  }
 }else{
  const beat=phase*3.83,air=sin(beat)
  body.position.y=.193+.069*air+.024*sin(phase*1.95)-.055*hit
  body.rotation.x=.14*run+.08*charge-.19*hit+.027*cos(beat)
  body.rotation.z=.052*sin(phase*2.13)
  for(let i=0,j=0;i<tag.length;i++,j+=3){
   const x=p[j],y=p[j+1],z=p[j+2],w=weight[i],delay=beat-w*3.7
   const wave=sin(delay+offset[i]*2),bell=1+(.042*cos(delay)+.084*charge-.087*hit)*(1-w)
   const spread=bell+w*(.18*wave+.09*cos(delay))
   P[j]=x*spread+w*(.059*sin(delay+.6)+.027*wave)
   P[j+1]=.85+(y-.85)*(2-bell)+w*(.036*wave-.018*air)
   P[j+2]=z*spread+w*(.054*cos(delay)-.241*run+.029*wave)
   N[j]=n[j]/bell;N[j+1]=n[j+1]*bell;N[j+2]=n[j+2]/bell
  }
 }
 mesh.material.emissive.setRGB(1,.25,.1).multiplyScalar(max(0,a.flash)*8+charge*.15)
 position.needsUpdate=normal.needsUpdate=true
}

export function refreshCreepMaps(images){
 for(const [id,src] of Object.entries(models)){
  for(const [suffix,map] of Object.entries(src.maps)){
   map.dispose();map.image=images[id+suffix];map.needsUpdate=true
  }
 }
}
