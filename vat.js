import * as T from './assets/three.module.min.js'
import {makeCreep,poseCreep} from './creeps.js'
export const species=['hound','spitter','boss'],width=2048
const frames=64,rows={},starts={},seeds=new WeakMap()
export let pixels,height
const tau=Math.PI*2
// One atlas for all species. Two RGBA texels per indexed vertex: absolute
// local position (10 bits per component) followed by the normal.
export function bakeVAT(){
 if(pixels)return
 const models=species.map(makeCreep)
 height=0
 for(const m of models){
  const {id,tag}=m.creep
  starts[id]=height;rows[id]=Math.ceil(tag.length*2/width);height+=frames*rows[id]
 }
 const out=new Uint8Array(width*height*4)
 for(const m of models){
  const {id}=m.creep,{position,normal}=m.mesh.geometry.attributes
  const p=position.array,n=normal.array
  const a={type:id,x:0,z:0,yaw:0,s:1,flash:0,maxWind:1}
  const point=new T.Vector3(),norm=new T.Vector3()
  for(let i=0;i<frames;i++){
   const run=i>=16&&i<40,u=run?(i-16)/24:i<16?i/16:0
   const period=id==='spitter'?tau/3.83:id==='hound'?tau/2.44:tau/2.65
   Object.assign(a,{run:+run,step:run?u*tau/(id==='hound'?1.66:.89):0,
    wind:i>=40&&i<52?Math.max(.00001,1-(i-40)/11):0,kick:i>=52?(63-i)/11:0})
   m.run=a.run;m.time=undefined
   poseCreep(m,a,u*period)
   m.body.updateMatrix()
   let ptr=(starts[id]+rows[id]*i)*width*4
   for(let j=0;j<p.length;j+=3,ptr+=8){
    point.fromArray(p,j).applyMatrix4(m.body.matrix)
    norm.fromArray(n,j).transformDirection(m.body.matrix)
    const x=Math.round((point.x+2.5)*200),y=Math.round((point.y+2.5)*200),z=Math.round((point.z+2.5)*200)
    if(Math.min(x,y,z)<0||Math.max(x,y,z)>1023)throw Error('VAT bounds '+id)
    out[ptr]=x;out[ptr+1]=y;out[ptr+2]=z;out[ptr+3]=(x>>8)|((y>>8)<<2)|((z>>8)<<4)
    out[ptr+4]=128+127*norm.x;out[ptr+5]=128+127*norm.y;out[ptr+6]=128+127*norm.z;out[ptr+7]=255
   }
  }
 }
 pixels=out
}
// Row A plus interpolation fraction, row B and emission. Stable phase per spawn.
export function sample(a,t){
 const id=a.type
 if(!seeds.has(a))seeds.set(a,((a.x*.37+a.z*.61)%1+1)%1)
 const phase=seeds.get(a)
 let f,b
 if(a.wind>0){f=40+11*(1-a.wind/a.maxWind);b=Math.min(51,Math.floor(f)+1)}
 else if(a.kick>.8){f=51+(1-a.kick)*5;b=52}
 else if(a.kick>0){f=52+11*(1-a.kick/.8);b=Math.min(63,Math.floor(f)+1)}
 else if(a.run>.1){f=16+24*((phase+a.step*(id==='hound'?1.66:id==='boss'?.89:.46)/tau)%1);b=16+(Math.floor(f)-15)%24}
 else{f=16*((phase+t*(id==='spitter'?3.83:id==='hound'?2.44:2.65)/tau)%1);b=(Math.floor(f)+1)%16}
 const row=starts[id],stride=rows[id]
 return [row+stride*Math.floor(f)+Math.min(.999,f%1),row+stride*b,Math.max(0,a.flash)*9+(a.enraged?.095:0)+(a.wind>0?.24*(1-a.wind/a.maxWind):0)]
}
export function matrixFor(a,m){
 m.makeRotationY(a.yaw)
 const e=m.elements
 for(const j of [0,2,5,8,10])e[j]*=a.s
 return m.setPosition(a.x,0,a.z)
}
// The software renderer reads the same atlas without allocating a skeleton per actor.
export function readPose(m,a,t){
 const [r,b,flash]=sample(a,t),f=r%1
 let i=Math.floor(r)*width*4,k=b*width*4
 const {position,normal}=m.mesh.geometry.attributes
 const P=position.array,D=normal.array
 for(let j=0;j<P.length;j+=3,i+=8,k+=8){
  for(let c=0;c<3;c++){
   const x=pixels[i+c]+256*((pixels[i+3]>>(2*c))&3),y=pixels[k+c]+256*((pixels[k+3]>>(2*c))&3)
   P[j+c]=(x+(y-x)*f)/200-2.5
   D[j+c]=(pixels[i+4+c]*(1-f)+pixels[k+4+c]*f-128)/127
  }
 }
 m.root.rotation.y=a.yaw;m.body.scale.setScalar(1)
 m.mesh.material.emissive.setRGB(flash,.2*flash,.08*flash)
}
