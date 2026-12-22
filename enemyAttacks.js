// The wind-up and the shot use the same immutable directions. No tracking
// after charge begins. Later lanes launch from the same cast position.
const tau=2*Math.PI
export function prepareAttack(e){
 const style=e.type==='spitter'?'spitter':e.variant||'boss'
 const cycle=e.castIndex||0,alt=cycle%2,sign=cycle%4<2?1:-1
 const rage=!!e.enraged,lanes=[]
 function add(angle,at,speed,damage,size=1){
  const yaw=e.yaw+angle
  lanes.push({dx:Math.sin(yaw),dz:Math.cos(yaw),at,speed,damage,size})
 }
 if(style==='spitter'){
  // The dart is followed by two slower barbs. The next cast leaves the middle open.
  if(!alt)add(0,0,6.35,10,1.12)
  for(const s of [-1,1])add(s*(alt?.145:.265),alt?0:.14,alt?6.3:5.25,9,.86)
 }else if(style==='dragon'){
  // Sweep, then a split fan with a delayed lance down the centre.
  if(!alt){
   const n=rage?5:4
   for(let i=-n;i<=n;i++)add(i*sign*.196,(i+n)*.063,6.65,13,i===0?1.28:.87)
  }else{
   for(let i=1;i<=(rage?5:4);i++)for(const s of [-1,1])add(s*.24*i,0,5.65,12,.88)
   add(0,.43,8.15,15,1.45)
  }
 }else if(style==='worm'){
  // Four arms curl away from the initial cross. Alternate with an opening pincer.
  if(!alt){
   for(let i=0;i<(rage?5:4);i++)for(let j=0;j<4;j++)
    add(j*tau/4+i*.235*sign,i*.17,4.55,12,i===0?1.15:.85)
  }else{
   for(let i=0;i<(rage?4:3);i++)for(const s of [-1,1]){
    add(s*(.86-i*.24),i*.18,5.4,12)
    add(Math.PI+s*(.25+i*.34),i*.18,4.15,11,.8)
   }
  }
 }else{
  // A crown of paired crystal spears alternates with two interleaved stars.
  const n=rage?8:6
  for(let i=0;i<n;i++){
   const angle=i*tau/n
   if(alt){
    add(angle,0,5.95,14,1.14)
    add(angle+Math.PI/n,.41,5.15,12,.91)
   }else{
    add(angle,0,5.6,14,1.1)
    add(angle+sign*.21,.2,4.7,12,.85)
   }
  }
 }
 lanes.sort((a,b)=>a.at-b.at)
 e.salvo={style,lanes,next:0,age:0}
}
export function releaseAttack(g,e,dt){
 const p=e.salvo
 if(!p.next){
  e.castIndex=(e.castIndex||0)+1
  p.x=e.x;p.z=e.z
 }
 p.age+=dt
 while(p.next<p.lanes.length&&p.lanes[p.next].at<=p.age){
  const {dx,dz,speed,damage,size}=p.lanes[p.next++]
  g.bolts.push({originType:e.type,style:p.style,size,height:.83,own:false,age:0,
   x:p.x+dx*e.r,z:p.z+dz*e.r,vx:dx*speed,vz:dz*speed,
   life:(p.style==='spitter'?16:20)/speed,damage:damage*(e.strength||1)})
 }
 if(p.next===p.lanes.length)e.salvo=null
}
