import * as T from './assets/three.module.min.js'
import {sin,cos} from './arena.js'

const legHeight=model=>model.limbs.children[0].name==='hip'?.096:.107
const toeRotation=new T.Quaternion(),angles=new T.Euler()
const upper=.358,lower=.37,limit=upper+lower-.001
const acos=x=>Math.acos(Math.min(1,Math.max(-1,x)))
const diff=(a,b)=>Math.atan2(sin(b-a),cos(b-a))

// Resolve the two legs against a common pelvis. Lower the pelvis if either
// support foot would require a straight knee, then orient the boot independently.
export function poseRanger(model,a,t){
 const {root,limbs,body,head,arms,tail,emitter}=model
 const m=a.motion,{breath,weight,sprint,slide,crouch,aim,landing,bank}=m
 const dash=a.rush,recoil=a.kick,brace=m.impact,phase=a.step
 const cycle=a.run*(1-slide)*(1-dash)
 const beat=sin(phase-.18)*cycle
 const bob=-cos(2*phase-1.48)*cycle
 const load=.036*weight-.025*cycle*cos(phase-.81)-.027*m.leanX
 const hipZ=-.052*crouch-.039*m.brake
 let hipY=.785-.064*cycle+.029*bob-.202*crouch-.392*slide*(1-.51*crouch)
 hipY-=.112*dash+.065*landing+.038*m.brake+.025*m.launch+.036*brace+.02*m.thrust
 hipY+=.004*breath-.009*Math.abs(weight)
 root.position.set(a.x,0,a.z);root.rotation.y=m.facing;root.scale.setScalar(a.s)
 limbs.rotation.y=m.hips-m.facing
 const c=cos(m.hips),s=sin(m.hips)
 for(const f of m.feet){
  const x=f.x-a.x,z=f.z-a.z
  f.hipX=f.side*.126+load
  f.dx=c*x-s*z-f.hipX
  f.dz=s*x+c*z-hipZ
  f.ankle=(legHeight(model))+f.y+Math.max(.18*f.pitch,-.095*f.pitch)
  hipY=Math.min(hipY,f.ankle+Math.sqrt(Math.max(.001,limit**2-f.dx**2-f.dz**2)))
 }
 for(let i=0;i<2;i++){
  const leg=limbs.children[i],knee=leg.children[0],foot=knee.children[0],f=m.feet[i]
  const {dx,dz}=f,dy=hipY-f.ankle
  const d=Math.max(.02,Math.min(limit,Math.hypot(dx,dy,dz)))
  const bend=acos((upper**2+d*d-lower**2)/(2*upper*d))
  leg.position.set(f.hipX,hipY,hipZ)
  leg.rotation.set(Math.atan2(-dz,Math.hypot(dx,dy))-bend,0,Math.atan2(dx,dy),'ZXY')
  knee.rotation.x=Math.PI-acos((upper**2+lower**2-d*d)/(2*upper*lower))
  toeRotation.setFromEuler(angles.set(f.pitch,f.yaw-m.hips,0,'YXZ'))
  foot.quaternion.copy(leg.quaternion).multiply(knee.quaternion).invert().multiply(toeRotation)
 }
 // The pelvis leads, the rib cage counter-rotates and the gaze stabilizes.
 const freedom=1-.82*aim,idle=weight*freedom
 const pitch=.047+.09*m.localZ+.14*sprint+.127*crouch+.115*m.leanZ+.075*m.launch
  +.275*dash-.314*slide+.103*landing-.125*brace-.061*recoil+.018*breath-.023*bob
 const roll=-.112*m.localX-.112*m.leanX-.11*bank+.049*beat+.045*idle
  -.185*slide*(m.lead||1)+.12*brace-.065*m.thrust
 const twist=(.093*beat-.16*m.twist+.065*idle-.087*m.brake+.2*m.thrust)*freedom
 body.position.set(cos(a.stride)*load+sin(a.stride)*hipZ,hipY+.044+.007*breath-.01*bob,
  cos(a.stride)*hipZ-sin(a.stride)*load-.037*recoil+.049*m.thrust)
 body.rotation.set(pitch,twist,roll,'YXZ')
 head.rotation.set(.067-.73*pitch+.014*sin(3*t-.4)-.045*recoil+.11*brace,
  -.75*twist+.47*Math.tanh(diff(m.facing,m.head)*2)+.09*idle*sin(1.61*t),
  -.63*roll-.024*idle,'YXZ')
 const carry=(.143+.084*cycle+.21*sprint+.058*beat+.019*sin(t*2.47))*(1-aim)
 arms.rotation.set(carry-.91*pitch-.07*recoil-.24*m.thrust,
  -twist*.72+(.085*beat-.22*sprint-.08*idle)*freedom,
  -.62*roll+(.064*beat-.154*sprint)*freedom,'YXZ')
 arms.position.y=.39+.026*aim-.014*bob+.007*breath
 arms.position.z=.02-.044*recoil+.047*m.thrust
 emitter.position.z=.57-.032*recoil
 let seg=tail
 for(let i=0;i<6;i++){
  const wave=t*6.2+.62*sin(t*2.1)-.89*i
  seg.rotation.y=(i===0?-.44+.62*m.wind:.077)+(.096+.077*cycle)*sin(wave)
  seg.rotation.x=(i===0?-.32+.22*cycle+.09*sprint+.18*dash-.78*pitch:-.066+.043*cycle)+.091*sin(wave*1.31)+.026*breath
  seg.rotation.z=.126*cos(wave-.57*i)+.06*m.wind
  seg=seg.children[0]
 }
 for(const o of body.children)if(o.material?.emissive)o.material.emissive.setRGB(1,.29,.19).multiplyScalar(Math.max(0,a.flash)*8)
}
