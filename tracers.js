import * as T from './assets/three.module.min.js'
import {compact} from './mobile.js'
import {elevation} from './ammo.js'
const profiles=[null,
 [0x1178ff,0xbaffff,1.9,.126,1.3],
 [0x2027ec,0x65eeff,2.62,.078,1.7],
 [0x008c82,0x76ffec,1.38,.056,1.2],
 [0xe72c05,0xffdc69,1.46,.06,1.32],
 [0x7616ee,0xff83ff,5.7,.092,3.2],
 [0xf04500,0xffee62,2.36,.115,2.1]]
// Local +Z follows the flight vector. Solid spindle and two tapered helical tubes.
export function tracerGeometry(id){
 const [dark,bright,,,turns]=profiles[id],base=new T.Color(dark),hot=new T.Color(bright)
 const p=[],colors=[],uv=[],indices=[],color=new T.Color()
 const N=compact?20:40
 for(let j=0;j<3;j++){
  const sides=j?5:10,start=p.length/3
  for(let i=0;i<=N;i++){
   const f=i/N,phase=f*turns*2*Math.PI+j*Math.PI
   const amp=j?(id===5?1.75:1.29)*Math.min(1,7*f)*(1-f**2):0
   const r=(j?.145:Math.sqrt(Math.min(1,f*26))*(.31+.73*Math.exp(-12*f)))*(1-f)**.76
   for(let h=0;h<sides;h++){
    const a=h*2*Math.PI/sides
    p.push(amp*Math.cos(phase)+r*Math.cos(a),amp*Math.sin(phase)+r*Math.sin(a),-f)
    const t=.5+.5*Math.cos(a*2+phase*.4)
    color.copy(base).lerp(hot,j?.78:.09+.86*t*t).multiplyScalar((1-.89*f)*(j?1.32:1))
    colors.push(color.r,color.g,color.b);uv.push(f,h/sides)
    if(i<N){
     const b=start+i*sides+h,c=start+i*sides+(h+1)%sides
     indices.push(b,b+sides,c,c,b+sides,c+sides)
    }
   }
  }
 }
 const g=new T.BufferGeometry()
 for(const [name,data] of Object.entries({position:p,color:colors,uv}))g.setAttribute(name,new T.Float32BufferAttribute(data,name==='uv'?2:3))
 g.setIndex(indices);g.computeVertexNormals()
 return g
}
const dir=new T.Vector3(),origin=new T.Vector3(),unit=new T.Vector3(0,0,1),q=new T.Quaternion(),roll=new T.Quaternion(),size=new T.Vector3()
export function transformShot(a,m){
 const [,,length,r]=profiles[a.kind.id],span=Math.min(a.age,length/a.kind.speed)
 dir.set(-a.vx*span,elevation(a,a.age-span)-a.height,-a.vz*span)
 const l=dir.length()
 if(l<.001)return false
 q.setFromUnitVectors(unit,dir.normalize().negate()).multiply(roll.setFromAxisAngle(unit,a.age*17+(a.seed||0)))
 const radius=r*(a.kind.scale||1)*Math.min(1,.35+l*2)
 m.compose(origin.set(a.x,a.height,a.z),q,size.set(radius,radius,l))
 return true
}
export function tracers(){
 return profiles.slice(1).map((_,i)=>({id:i+1,g:tracerGeometry(i+1)}))
}
export function lights(game,cam,count,write){
 let n=0
 for(let i=game.bolts.length-1;i>=0&&n<count;i--){
  const a=game.bolts[i]
  if(!a.own||a.age<.008||Math.abs(a.x-cam.x)*cam.k>cam.w*.5+80||Math.abs(a.z-cam.z)*cam.k>cam.h*.73+80)continue
  if(a.kind.id===4&&n)continue
  write(n++,a,a.kind.color,[0,1.3,1,.69,1,1.65,1.54][a.kind.id]*Math.min(1,a.age*24,a.life*8))
 }
}
