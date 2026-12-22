// One selection drives the visible prop, carry animation and ammo profile.
export const runPoses=['Tự do','Pistol','Rifle','SMG','Shotgun','Sniper','LMG']
export function selectRunPose(s,index){
 if(s.loadoutLocked)return
 if(!Number.isInteger(index)||!runPoses[index])return
 const style=index===0?'Unarmed':index===1?'Pistol':'Rifle'
 if(style!==s.style){s.styleAge=0;s.style=style}
 s.runPose=index
}
