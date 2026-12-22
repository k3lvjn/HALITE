// Critically damped tracking, integrated exactly for a target moving linearly
// between frames. Camera offsets never feed back into player movement.
export function cameraRig(){
 let actor,x,z,vx=0,vz=0,px,pz
 return function track(cam,hero,dt,soft,focusX,focusZ){
  if(cam.clean){cam.x=hero.x+focusX;cam.z=hero.z-.73+focusZ;return}
  if(actor!==hero||!soft||Math.abs(hero.x-px)+Math.abs(hero.z-pz)>6){
   actor=hero;x=px=hero.x;z=pz=hero.z;vx=vz=0
  }else if(dt>0){
   const t=Math.min(dt,.04),omega=28,decay=Math.exp(-omega*t)
   const ux=(hero.x-px)/t,uz=(hero.z-pz)/t
   const ax=x-px+2*ux/omega,az=z-pz+2*uz/omega
   const bx=vx-ux+omega*ax,bz=vz-uz+omega*az
   x=hero.x-2*ux/omega+(ax+bx*t)*decay
   z=hero.z-2*uz/omega+(az+bz*t)*decay
   vx=ux+(vx-ux-bx*omega*t)*decay
   vz=uz+(vz-uz-bz*omega*t)*decay
   px=hero.x;pz=hero.z
  }
  cam.x=x;cam.z=z-.73
 }
}
