// Held movement keys, latched run/crouch and one-shot actions have separate lifetimes.
export function controls(){
 const held=new Set(),actions=new Set()
 let crouch=false,running=false
 function toggleCrouch(touch=false){
  crouch=!crouch
  if(touch&&crouch)actions.add('slide')
  return crouch
 }
 function toggleRun(){
  running=crouch||!running
  crouch=false
  return running
 }
 function down(code,repeat=false){
  if(repeat||held.has(code))return
  held.add(code)
  if(code==='ShiftLeft'||code==='ShiftRight')toggleRun()
  if(code==='ControlLeft'||code==='ControlRight')return toggleCrouch()
  if(code==='Space')actions.add('dash')
  if(code==='KeyC')actions.add('slide')
  if(code==='KeyE')actions.add('pulse')
 if(code==='KeyX')actions.add('heroSkill')
 }
 function sample(stick,mobile=false){
  const key=(a,b)=>Number(held.has(a)||held.has(b))
  const length=stick?Math.hypot(stick.u,stick.v):0
  const gain=Math.max(0,Math.min(1,(length-.105)/.79))/(length||1)
  let x=key('KeyD','ArrowRight')-key('KeyA','ArrowLeft')+(stick?.u||0)*gain
  let z=key('KeyS','ArrowDown')-key('KeyW','ArrowUp')+(stick?.v||0)*gain
  const sprint=!crouch&&(running||mobile)
  if(mobile&&!crouch){
   const d=Math.hypot(x,z)
   if(d>.04){x/=d;z/=d}
  }
  const walk=!sprint&&!crouch&&!mobile
  if(walk){
   const scale=.46/Math.max(1,Math.hypot(x,z))
   x*=scale;z*=scale
  }
  return {x,z,walk,sprint,mobile,crouch,dash:actions.delete('dash'),slide:actions.delete('slide'),pulse:actions.delete('pulse'),heroSkill:actions.delete('heroSkill')}
 }
 return {get running(){return running&&!crouch},get crouching(){return crouch},toggleRun,down,up:code=>held.delete(code),action:name=>actions.add(name),toggleCrouch,sample,
  clear(){held.clear();actions.clear()},
  restart(){this.clear();crouch=false;running=false}}
}
